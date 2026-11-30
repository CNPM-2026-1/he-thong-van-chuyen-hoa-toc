import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Card, DatePicker, Form, Input, Modal, Popconfirm, Space, Table, Typography, message } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import dayjs from 'dayjs';
import { RefLabel, RemoteSelect, formatDateTime, invalidateLookup } from '../../components/crud';
import { tripsApi } from '../../services/tripsApi';
import { CANCELLABLE, NEXT_STATUS, StatusTag, TRIP_STATUS } from './tripStatus';
import ManifestDrawer from './ManifestDrawer';

export default function TripsPage({ user }) {
  // STAFF chỉ xem chuyến và xếp/dỡ kiện; tạo chuyến, đổi trạng thái là việc của quản lý
  const isManager = ['MANAGER', 'ADMIN'].includes(user.role);
  const [query, setQuery] = useState({ page: 1, pageSize: 10, q: '' });
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [creating, setCreating] = useState(false);
  const [openTripId, setOpenTripId] = useState(null);
  const reqId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    try {
      const res = await tripsApi.list(query);
      if (id === reqId.current) setData({ items: res.items, total: res.total });
    } catch (e) {
      if (id === reqId.current) message.error(e.message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
  }, [query]);

  useEffect(() => {
    reload();
  }, [reload]);

  useEffect(() => {
    const t = setTimeout(() => setQuery((s) => (s.q === text ? s : { ...s, q: text, page: 1 })), 400);
    return () => clearTimeout(t);
  }, [text]);

  const changeStatus = async (trip, status) => {
    try {
      await tripsApi.setStatus(trip.id, status);
      message.success(`${trip.code}: ${TRIP_STATUS[status].label}`);
      reload();
    } catch (e) {
      message.error(e.message);
    }
  };

  const openTrip = data.items.find((t) => t.id === openTripId) ?? null;

  const columns = [
    {
      title: 'Mã chuyến',
      dataIndex: 'code',
      render: (v, r) => <Button type="link" style={{ padding: 0 }} onClick={() => setOpenTripId(r.id)}>{v}</Button>,
    },
    { title: 'Tuyến', render: (_, r) => <RefLabel resource="routes" id={r.routeId} render={(x) => x.code} /> },
    { title: 'Xe', render: (_, r) => <RefLabel resource="vehicles" id={r.vehicleId} render={(v) => v.plateNumber} /> },
    { title: 'Tài xế', render: (_, r) => <RefLabel resource="drivers" id={r.driverId} render={(d) => d.fullName} /> },
    { title: 'Khởi hành dự kiến', dataIndex: 'plannedDepartureAt', render: formatDateTime },
    { title: 'Đến dự kiến', dataIndex: 'plannedArrivalAt', render: formatDateTime },
    { title: 'Trạng thái', dataIndex: 'status', render: (v) => <StatusTag map={TRIP_STATUS} value={v} /> },
    {
      title: 'Thao tác',
      fixed: 'right',
      render: (_, r) => {
        const next = NEXT_STATUS[r.status];
        return (
          <Space size={0}>
            <Button type="link" onClick={() => setOpenTripId(r.id)}>Manifest</Button>
            {isManager && next && (
              <Popconfirm title={`${next.label}?`} okText="Đồng ý" cancelText="Hủy" onConfirm={() => changeStatus(r, next.status)}>
                <Button type="link">{next.label}</Button>
              </Popconfirm>
            )}
            {isManager && CANCELLABLE.includes(r.status) && (
              <Popconfirm title="Hủy chuyến này?" okText="Hủy chuyến" okButtonProps={{ danger: true }} cancelText="Đóng" onConfirm={() => changeStatus(r, 'CANCELLED')}>
                <Button type="link" danger>Hủy</Button>
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <>
      <Typography.Title level={3} style={{ marginTop: 0 }}>Chuyến xe</Typography.Title>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <Space wrap>
            <Input allowClear style={{ width: 280 }} prefix={<SearchOutlined />} placeholder="Tìm theo mã chuyến" value={text} onChange={(e) => setText(e.target.value)} />
            <Button icon={<ReloadOutlined />} onClick={reload}>Tải lại</Button>
          </Space>
          {isManager && <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreating(true)}>Tạo chuyến</Button>}
        </div>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={data.items}
          loading={loading}
          scroll={{ x: 'max-content' }}
          pagination={{
            current: query.page,
            pageSize: query.pageSize,
            total: data.total,
            showSizeChanger: true,
            showTotal: (t) => `${t} chuyến`,
            onChange: (page, pageSize) => setQuery((s) => ({ ...s, page, pageSize })),
          }}
        />
      </Card>

      <CreateTripModal open={creating} onClose={() => setCreating(false)} onDone={reload} />
      <ManifestDrawer trip={openTrip} user={user} onClose={() => setOpenTripId(null)} onChanged={reload} />
    </>
  );
}

function CreateTripModal({ open, onClose, onDone }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  // Gợi ý mã chuyến: TRIP-<mã tuyến>-<yyMMddHHmm>
  const suggestCode = (routeCode) => `TRIP-${routeCode}-${dayjs().format('YYMMDDHHmm')}`;

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setSaving(true);
    try {
      await tripsApi.create({
        code: v.code,
        routeId: v.routeId,
        vehicleId: v.vehicleId,
        driverId: v.driverId,
        plannedDepartureAt: v.plannedDepartureAt.toISOString(),
        ...(v.plannedArrivalAt ? { plannedArrivalAt: v.plannedArrivalAt.toISOString() } : {}),
      });
      message.success('Đã tạo chuyến');
      invalidateLookup('vehicles');
      onClose();
      onDone();
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title="Tạo chuyến xe" okText="Tạo" cancelText="Hủy" confirmLoading={saving} onOk={submit} onCancel={onClose} destroyOnHidden maskClosable={false}>
      <Form form={form} layout="vertical" preserve={false} style={{ marginTop: 16 }}>
        <Form.Item name="routeId" label="Tuyến" rules={[{ required: true, message: 'Chọn tuyến' }]}>
          <RemoteSelect
            resource="routes"
            filters={{ isActive: true }}
            getLabel={(r) => `${r.code}: ${r.name}`}
            placeholder="Chọn tuyến"
            onChange={(id, opt) => {
              const code = opt?.label?.split(':')[0];
              if (code && !form.getFieldValue('code')) form.setFieldValue('code', suggestCode(code));
            }}
          />
        </Form.Item>
        <Form.Item
          name="code"
          label="Mã chuyến"
          rules={[{ required: true, message: 'Nhập mã chuyến' }, { pattern: /^[A-Z0-9-]{3,40}$/, message: 'Chữ IN HOA, số, dấu gạch ngang (3–40 ký tự)' }]}
        >
          <Input placeholder="TRIP-HN-HP-001" />
        </Form.Item>
        <Form.Item name="vehicleId" label="Xe" rules={[{ required: true, message: 'Chọn xe' }]} extra="Chỉ hiện xe đang sẵn sàng.">
          <RemoteSelect resource="vehicles" filters={{ status: 'AVAILABLE', isActive: true }} getLabel={(v) => `${v.plateNumber} (${v.capacityKg} kg)`} placeholder="Chọn xe" />
        </Form.Item>
        <Form.Item name="driverId" label="Tài xế" rules={[{ required: true, message: 'Chọn tài xế' }]}>
          <RemoteSelect resource="drivers" filters={{ isActive: true }} getLabel={(d) => `${d.fullName} – ${d.phone}`} placeholder="Chọn tài xế" />
        </Form.Item>
        <Form.Item name="plannedDepartureAt" label="Khởi hành dự kiến" rules={[{ required: true, message: 'Chọn giờ khởi hành' }]}>
          <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />
        </Form.Item>
        <Form.Item
          name="plannedArrivalAt"
          label="Đến dự kiến"
          dependencies={['plannedDepartureAt']}
          rules={[
            ({ getFieldValue }) => ({
              validator: (_, v) =>
                v && getFieldValue('plannedDepartureAt') && !v.isAfter(getFieldValue('plannedDepartureAt'))
                  ? Promise.reject(new Error('Phải sau giờ khởi hành'))
                  : Promise.resolve(),
            }),
          ]}
        >
          <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
