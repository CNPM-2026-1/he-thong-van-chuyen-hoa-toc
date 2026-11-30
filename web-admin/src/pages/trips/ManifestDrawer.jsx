import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Descriptions, Drawer, Popconfirm, Progress, Select, Space, Table, Typography, message } from 'antd';
import { EnvironmentOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { RefLabel, formatDateTime } from '../../components/crud';
import { ordersApi } from '../../services/ordersApi';
import { tripsApi } from '../../services/tripsApi';
import { ITEM_STATUS, StatusTag, TRIP_STATUS } from './tripStatus';

// Kiện chỉ được xếp khi chuyến PLANNED/BOARDING, chỉ được dỡ khi chuyến ARRIVED (quy tắc backend)
function itemActions(trip, item) {
  const loading = ['PLANNED', 'BOARDING'].includes(trip.status);
  if (item.status === 'PENDING_LOAD' && loading) return ['LOADED', 'MISSING', 'DAMAGED'];
  if (item.status === 'LOADED' && trip.status === 'ARRIVED') return ['UNLOADED', 'MISSING', 'DAMAGED'];
  return [];
}
const ACTION_LABEL = { LOADED: 'Xếp lên xe', UNLOADED: 'Dỡ xuống', MISSING: 'Thất lạc', DAMAGED: 'Hư hỏng' };

export default function ManifestDrawer({ trip, onClose, onChanged }) {
  const [manifest, setManifest] = useState(null);
  const [location, setLocation] = useState(null);
  const [loading, setLoading] = useState(false);
  const [candidates, setCandidates] = useState([]);
  const [orderId, setOrderId] = useState();
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!trip) return;
    setLoading(true);
    try {
      setManifest(await tripsApi.manifest(trip.id));
      setLocation(await tripsApi.latestLocation(trip.id).catch(() => null));
    } catch (e) {
      message.error(e.message);
    } finally {
      setLoading(false);
    }
  }, [trip]);

  // Đơn có thể xếp: cùng tuyến với chuyến, đã tiếp nhận tại bến (RECEIVED)
  const loadCandidates = useCallback(async () => {
    if (!trip || !['PLANNED', 'BOARDING'].includes(trip.status)) return setCandidates([]);
    try {
      const res = await ordersApi.list({ page: 1, pageSize: 100, status: 'RECEIVED', routeId: trip.routeId });
      setCandidates(res.items);
    } catch {
      setCandidates([]);
    }
  }, [trip]);

  useEffect(() => {
    setManifest(null);
    setLocation(null);
    setOrderId(undefined);
    load();
    loadCandidates();
  }, [load, loadCandidates]);

  const refreshAll = async () => {
    await Promise.all([load(), loadCandidates()]);
    onChanged?.();
  };

  const addOrder = async () => {
    setBusy(true);
    try {
      await tripsApi.addOrder(trip.id, orderId);
      message.success('Đã thêm đơn vào manifest');
      setOrderId(undefined);
      await refreshAll();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const setItem = async (item, status) => {
    try {
      await tripsApi.setItemStatus(item.id, status);
      message.success(`${item.packageCode}: ${ITEM_STATUS[status].label}`);
      await refreshAll();
    } catch (e) {
      message.error(e.message);
    }
  };

  const loadAll = async () => {
    const pending = manifest.items.filter((i) => i.status === 'PENDING_LOAD');
    for (const i of pending) {
      try {
        await tripsApi.setItemStatus(i.id, 'LOADED');
      } catch (e) {
        message.error(`${i.packageCode}: ${e.message}`);
        break;
      }
    }
    await refreshAll();
  };

  const columns = [
    { title: 'Mã kiện', dataIndex: 'packageCode' },
    { title: 'Đơn', dataIndex: 'trackingCode' },
    { title: 'Trạng thái', dataIndex: 'status', render: (v) => <StatusTag map={ITEM_STATUS} value={v} /> },
    { title: 'Xếp lúc', dataIndex: 'loadedAt', render: formatDateTime },
    { title: 'Dỡ lúc', dataIndex: 'unloadedAt', render: formatDateTime },
    {
      title: 'Thao tác',
      render: (_, item) => (
        <Space size={0} wrap>
          {itemActions(trip, item).map((s) =>
            s === 'MISSING' || s === 'DAMAGED' ? (
              <Popconfirm
                key={s}
                title={`Báo kiện ${ACTION_LABEL[s].toLowerCase()}?`}
                description="Hệ thống sẽ tạo sự cố và tạm giữ đơn hàng."
                okText="Xác nhận"
                cancelText="Hủy"
                onConfirm={() => setItem(item, s)}
              >
                <Button type="link" danger size="small">{ACTION_LABEL[s]}</Button>
              </Popconfirm>
            ) : (
              <Button key={s} type="link" size="small" onClick={() => setItem(item, s)}>{ACTION_LABEL[s]}</Button>
            ),
          )}
        </Space>
      ),
    },
  ];

  const total = manifest?.totalItems ?? 0;
  const canAdd = trip && ['PLANNED', 'BOARDING'].includes(trip.status);
  const pendingCount = manifest?.items.filter((i) => i.status === 'PENDING_LOAD').length ?? 0;

  return (
    <Drawer
      open={!!trip}
      onClose={onClose}
      width={880}
      title={trip && `Chuyến ${trip.code}`}
      extra={<Button icon={<ReloadOutlined />} onClick={refreshAll}>Tải lại</Button>}
    >
      {trip && (
        <>
          <Descriptions size="small" column={2} bordered>
            <Descriptions.Item label="Trạng thái"><StatusTag map={TRIP_STATUS} value={trip.status} /></Descriptions.Item>
            <Descriptions.Item label="Tuyến"><RefLabel resource="routes" id={trip.routeId} render={(r) => `${r.code}: ${r.name}`} /></Descriptions.Item>
            <Descriptions.Item label="Xe"><RefLabel resource="vehicles" id={trip.vehicleId} render={(v) => v.plateNumber} /></Descriptions.Item>
            <Descriptions.Item label="Tài xế"><RefLabel resource="drivers" id={trip.driverId} render={(d) => `${d.fullName} – ${d.phone}`} /></Descriptions.Item>
            <Descriptions.Item label="Khởi hành dự kiến">{formatDateTime(trip.plannedDepartureAt)}</Descriptions.Item>
            <Descriptions.Item label="Xuất bến thực tế">{formatDateTime(trip.actualDepartureAt)}</Descriptions.Item>
          </Descriptions>

          {location && (
            <Alert
              style={{ marginTop: 16 }}
              type="info"
              icon={<EnvironmentOutlined />}
              showIcon
              message={
                <>
                  Vị trí xe: {location.latitude.toFixed(5)}, {location.longitude.toFixed(5)}
                  {location.speedKph != null && ` – ${location.speedKph} km/h`} ({formatDateTime(location.recordedAt)}){' '}
                  <a href={`https://www.openstreetmap.org/?mlat=${location.latitude}&mlon=${location.longitude}#map=12/${location.latitude}/${location.longitude}`} target="_blank" rel="noreferrer">
                    Xem bản đồ
                  </a>
                </>
              }
            />
          )}

          <Typography.Title level={5} style={{ marginTop: 24 }}>
            Manifest {manifest?.code ? `(${manifest.code})` : ''}
          </Typography.Title>
          {manifest && total > 0 && (
            <Space size="large" style={{ marginBottom: 12 }}>
              <span>Đã xếp: <Progress type="line" style={{ width: 160 }} percent={Math.round((manifest.loadedItems / total) * 100)} format={() => `${manifest.loadedItems}/${total}`} /></span>
              <span>Đã dỡ: <Progress type="line" style={{ width: 160 }} percent={Math.round((manifest.unloadedItems / total) * 100)} format={() => `${manifest.unloadedItems}/${total}`} /></span>
            </Space>
          )}

          {canAdd && (
            <Space style={{ marginBottom: 12 }} wrap>
              <Select
                showSearch
                allowClear
                optionFilterProp="label"
                style={{ width: 420 }}
                placeholder={candidates.length ? 'Chọn đơn đã tiếp nhận, cùng tuyến' : 'Không có đơn RECEIVED cùng tuyến'}
                value={orderId}
                onChange={setOrderId}
                options={candidates.map((o) => ({
                  value: o.id,
                  label: `${o.trackingCode} – ${o.recipientName} – ${o.packageCount} kiện`,
                }))}
              />
              <Button type="primary" icon={<PlusOutlined />} disabled={!orderId} loading={busy} onClick={addOrder}>
                Thêm vào manifest
              </Button>
              {pendingCount > 0 && <Button onClick={loadAll}>Xếp tất cả ({pendingCount})</Button>}
            </Space>
          )}

          <Table
            rowKey="id"
            size="small"
            loading={loading}
            columns={columns}
            dataSource={manifest?.items ?? []}
            pagination={false}
            scroll={{ x: 'max-content' }}
            locale={{ emptyText: 'Manifest chưa có kiện nào' }}
          />
        </>
      )}
    </Drawer>
  );
}
