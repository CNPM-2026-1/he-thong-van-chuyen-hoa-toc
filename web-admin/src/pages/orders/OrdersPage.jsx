import { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Card, Form, Input, InputNumber, Modal, Select, Space, Table, Tag, Typography, message } from 'antd';
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { RefLabel, formatDateTime, formatVND } from '../../components/crud';
import { ordersApi } from '../../services/ordersApi';
import { OrderStatusTag, orderStatusOptions } from './orderStatus';
import OrderDetailDrawer from './OrderDetailDrawer';
import DeliverModal from './DeliverModal';
import FollowUpModal from './FollowUpModal';

// Quyền theo backend: tiếp nhận cho STAFF/MANAGER; trả hàng tại quầy cho STAFF/MANAGER/ADMIN;
// hủy, cho trả lại, hoàn hàng cho MANAGER/ADMIN.
const isManager = (user) => ['MANAGER', 'ADMIN'].includes(user.role);
const canReceive = (user, o) => ['STAFF', 'MANAGER'].includes(user.role) && o.status === 'PENDING_RECEIPT';
const canDeliver = (user, o) => ['AT_DESTINATION', 'OUT_FOR_DELIVERY'].includes(o.status);
const canCancel = (user, o) => isManager(user) && ['PENDING_RECEIPT', 'RECEIVED'].includes(o.status);
const followUps = (user, o) =>
  !isManager(user) ? [] : o.status === 'DELIVERY_FAILED' ? ['retry', 'return'] : o.status === 'RETURNING' ? ['complete'] : [];
const FOLLOW_UP_LABEL = { retry: 'Cho trả lại', return: 'Hoàn hàng', complete: 'Đã hoàn về' };

export default function OrdersPage({ user }) {
  const [query, setQuery] = useState({ page: 1, pageSize: 10, q: '', status: undefined });
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [detailId, setDetailId] = useState(null);
  const [receiving, setReceiving] = useState(null);
  const [cancelling, setCancelling] = useState(null);
  const [delivering, setDelivering] = useState(null);
  const [followUp, setFollowUp] = useState({ action: null, order: null });
  const reqId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    try {
      const res = await ordersApi.list(query);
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

  const stationCode = (id) => <RefLabel resource="stations" id={id} render={(s) => s.code} />;

  const columns = [
    {
      title: 'Mã vận đơn',
      dataIndex: 'trackingCode',
      width: 170,
      render: (v, r) => <Button type="link" style={{ padding: 0 }} onClick={() => setDetailId(r.id)}>{v}</Button>,
    },
    { title: 'Người nhận', render: (_, r) => <>{r.recipientName}<br /><Typography.Text type="secondary">{r.recipientPhone}</Typography.Text></> },
    { title: 'Tuyến', width: 150, render: (_, r) => <>{stationCode(r.originStationId)} → {stationCode(r.destinationStationId)}</> },
    { title: 'Dịch vụ', dataIndex: 'serviceLevel', width: 100, render: (v) => (v === 'EXPRESS' ? <Tag color="red">Hỏa tốc</Tag> : <Tag>Thường</Tag>) },
    { title: 'Kiện / kg', width: 100, align: 'right', render: (_, r) => `${r.packageCount} / ${(r.weightGrams / 1000).toLocaleString('vi-VN')}` },
    { title: 'Cước', dataIndex: 'shippingFeeVnd', width: 120, align: 'right', render: formatVND },
    { title: 'COD', dataIndex: 'codAmountVnd', width: 120, align: 'right', render: (v) => (v ? formatVND(v) : '—') },
    { title: 'Trạng thái', dataIndex: 'status', width: 160, render: (v) => <OrderStatusTag value={v} /> },
    { title: 'Tạo lúc', dataIndex: 'createdAt', width: 170, render: formatDateTime },
    {
      title: 'Thao tác',
      key: 'actions',
      fixed: 'right',
      width: 260,
      render: (_, r) => (
        <Space size={0}>
          <Button type="link" onClick={() => setDetailId(r.id)}>Chi tiết</Button>
          {canReceive(user, r) && <Button type="link" onClick={() => setReceiving(r)}>Tiếp nhận</Button>}
          {canDeliver(user, r) && <Button type="link" onClick={() => setDelivering(r)}>Trả hàng</Button>}
          {followUps(user, r).map((a) => (
            <Button key={a} type="link" danger={a === 'return'} onClick={() => setFollowUp({ action: a, order: r })}>{FOLLOW_UP_LABEL[a]}</Button>
          ))}
          {canCancel(user, r) && <Button type="link" danger onClick={() => setCancelling(r)}>Hủy</Button>}
        </Space>
      ),
    },
  ];

  return (
    <>
      <Typography.Title level={3} style={{ marginTop: 0 }}>Đơn hàng</Typography.Title>
      <Card>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input
            allowClear
            style={{ width: 300 }}
            prefix={<SearchOutlined />}
            placeholder="Mã vận đơn, tên/SĐT người nhận"
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Select
            allowClear
            style={{ width: 200 }}
            placeholder="Tất cả trạng thái"
            options={orderStatusOptions}
            value={query.status}
            onChange={(status) => setQuery((s) => ({ ...s, status, page: 1 }))}
          />
          <Button icon={<ReloadOutlined />} onClick={reload}>Tải lại</Button>
        </Space>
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
            showTotal: (t) => `${t} đơn`,
            onChange: (page, pageSize) => setQuery((s) => ({ ...s, page, pageSize })),
          }}
        />
      </Card>

      <OrderDetailDrawer orderId={detailId} onClose={() => setDetailId(null)} />
      <ReceiveModal order={receiving} onClose={() => setReceiving(null)} onDone={reload} />
      <CancelModal order={cancelling} onClose={() => setCancelling(null)} onDone={reload} />
      <DeliverModal order={delivering} onClose={() => setDelivering(null)} onDone={reload} />
      <FollowUpModal action={followUp.action} order={followUp.order} onClose={() => setFollowUp({ action: null, order: null })} onDone={reload} />
    </>
  );
}

function ReceiveModal({ order, onClose, onDone }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setSaving(true);
    try {
      const res = await ordersApi.receive(order.id, {
        actualWeightGrams: Math.round(v.actualWeightKg * 1000),
        receivedAtStationId: order.originStationId,
        ...(v.note ? { note: v.note } : {}),
      });
      message.success(`Đã tiếp nhận. Cước chính thức: ${formatVND(res.shippingFeeVnd)}`);
      onClose();
      onDone();
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open={!!order}
      title={order && `Tiếp nhận đơn ${order.trackingCode}`}
      okText="Xác nhận tiếp nhận"
      cancelText="Đóng"
      confirmLoading={saving}
      onOk={submit}
      onCancel={onClose}
      destroyOnHidden
    >
      {order && (
        <Form form={form} layout="vertical" preserve={false} initialValues={{ actualWeightKg: order.weightGrams / 1000 }}>
          <Typography.Paragraph type="secondary">
            Cân lại hàng tại bến gửi. Cước sẽ được tính lại theo khối lượng thực tế.
          </Typography.Paragraph>
          <Form.Item name="actualWeightKg" label="Khối lượng thực tế (kg)" rules={[{ required: true, message: 'Nhập khối lượng' }]}>
            <InputNumber min={0.001} step={0.1} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú">
            <Input.TextArea rows={2} maxLength={500} />
          </Form.Item>
        </Form>
      )}
    </Modal>
  );
}

function CancelModal({ order, onClose, onDone }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setSaving(true);
    try {
      await ordersApi.cancel(order.id, v.reason.trim());
      message.success('Đã hủy đơn');
      onClose();
      onDone();
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      open={!!order}
      title={order && `Hủy đơn ${order.trackingCode}`}
      okText="Hủy đơn"
      okButtonProps={{ danger: true }}
      cancelText="Đóng"
      confirmLoading={saving}
      onOk={submit}
      onCancel={onClose}
      destroyOnHidden
    >
      <Form form={form} layout="vertical" preserve={false}>
        <Form.Item name="reason" label="Lý do hủy" rules={[{ required: true, whitespace: true, message: 'Nhập lý do' }]}>
          <Input.TextArea rows={3} maxLength={500} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
