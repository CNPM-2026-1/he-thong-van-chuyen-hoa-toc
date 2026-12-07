import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Button, Card, Form, Input, Modal, Radio, Select, Space, Table, Typography, message } from 'antd';
import { PlusOutlined, ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { RemoteSelect, formatDateTime } from '../../components/crud';
import { incidentsApi } from '../../services/opsApi';
import { INCIDENT_SEVERITY, INCIDENT_STATUS, INCIDENT_TYPE, LabelTag, toOptions } from './incidentLabels';

// QT-13 – Sự cố (PB-42, US-35..37). Chỉ quản lý / admin: báo sự cố của chuyến hoặc đơn, cập nhật xử lý.
// Báo sự cố gắn với đơn thì đơn chuyển sang "Tạm giữ do sự cố"; xử lý xong sự cố cuối cùng của đơn
// phải chọn tiếp tục vận chuyển hoặc hoàn hàng.
export default function IncidentsPage() {
  const [query, setQuery] = useState({ page: 1, pageSize: 10, q: '', status: undefined, type: undefined, severity: undefined });
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState('');
  const [reporting, setReporting] = useState(false);
  const [editing, setEditing] = useState(null);
  const reqId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    try {
      const res = await incidentsApi.list(query);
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

  const setFilter = (key) => (value) => setQuery((s) => ({ ...s, [key]: value, page: 1 }));

  const columns = [
    { title: 'Thời gian báo', dataIndex: 'createdAt', width: 170, render: formatDateTime },
    { title: 'Loại', dataIndex: 'type', width: 150, render: (v) => INCIDENT_TYPE[v]?.label ?? v },
    { title: 'Mức độ', dataIndex: 'severity', width: 120, render: (v) => <LabelTag map={INCIDENT_SEVERITY} value={v} /> },
    { title: 'Trạng thái', dataIndex: 'status', width: 120, render: (v) => <LabelTag map={INCIDENT_STATUS} value={v} /> },
    { title: 'Chuyến', dataIndex: 'tripCode', width: 130, render: (v) => v || '—' },
    { title: 'Đơn', dataIndex: 'trackingCode', width: 170, render: (v) => v || '—' },
    { title: 'Mô tả', dataIndex: 'description', width: 240, ellipsis: true },
    { title: 'Cách xử lý', dataIndex: 'resolution', width: 200, ellipsis: true, render: (v) => v || '—' },
    {
      title: 'Thao tác',
      fixed: 'right',
      width: 140,
      render: (_, r) =>
        !NEXT_STATUSES[r.status] ? null : (
          <Button type="link" style={{ padding: 0 }} onClick={() => setEditing(r)}>
            Cập nhật xử lý
          </Button>
        ),
    },
  ];

  return (
    <>
      <Typography.Title level={3} style={{ marginTop: 0 }}>Sự cố</Typography.Title>
      <Card>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
          <Space wrap>
            <Input allowClear style={{ width: 240 }} prefix={<SearchOutlined />} placeholder="Tìm trong mô tả" value={text} onChange={(e) => setText(e.target.value)} />
            <Select allowClear style={{ width: 150 }} placeholder="Trạng thái" options={toOptions(INCIDENT_STATUS)} value={query.status} onChange={setFilter('status')} />
            <Select allowClear style={{ width: 170 }} placeholder="Loại sự cố" options={toOptions(INCIDENT_TYPE)} value={query.type} onChange={setFilter('type')} />
            <Select allowClear style={{ width: 150 }} placeholder="Mức độ" options={toOptions(INCIDENT_SEVERITY)} value={query.severity} onChange={setFilter('severity')} />
            <Button icon={<ReloadOutlined />} onClick={reload}>Tải lại</Button>
          </Space>
          <Button type="primary" danger icon={<PlusOutlined />} onClick={() => setReporting(true)}>Báo sự cố</Button>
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
            showTotal: (t) => `${t} sự cố`,
            onChange: (page, pageSize) => setQuery((s) => ({ ...s, page, pageSize })),
          }}
        />
      </Card>

      <ReportModal open={reporting} onClose={() => setReporting(false)} onDone={reload} />
      <UpdateModal incident={editing} onClose={() => setEditing(null)} onDone={reload} />
    </>
  );
}

function ReportModal({ open, onClose, onDone }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setSaving(true);
    try {
      await incidentsApi.create({
        type: v.type,
        severity: v.severity,
        description: v.description.trim(),
        ...(v.tripId ? { tripId: v.tripId } : {}),
        ...(v.orderId ? { orderId: v.orderId } : {}),
      });
      message.success(v.orderId ? 'Đã báo sự cố, đơn chuyển sang "Tạm giữ do sự cố"' : 'Đã báo sự cố');
      onClose();
      onDone();
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} title="Báo sự cố" okText="Báo sự cố" okButtonProps={{ danger: true }} cancelText="Hủy" confirmLoading={saving} onOk={submit} onCancel={onClose} destroyOnHidden>
      <Form form={form} layout="vertical" preserve={false} initialValues={{ type: 'DELAY', severity: 'MEDIUM' }}>
        <Space style={{ display: 'flex' }} align="start">
          <Form.Item name="type" label="Loại sự cố" rules={[{ required: true }]} style={{ width: 220 }}>
            <Select options={toOptions(INCIDENT_TYPE)} />
          </Form.Item>
          <Form.Item name="severity" label="Mức độ" rules={[{ required: true }]} style={{ width: 200 }}>
            <Select options={toOptions(INCIDENT_SEVERITY)} />
          </Form.Item>
        </Space>
        <Form.Item name="tripId" label="Chuyến xe" extra="Chọn chuyến, đơn liên quan, hoặc cả hai.">
          <RemoteSelect resource="trips" allowClear getLabel={(t) => t.code} placeholder="Chọn chuyến" />
        </Form.Item>
        <Form.Item
          name="orderId"
          label="Đơn liên quan"
          dependencies={['tripId']}
          rules={[
            ({ getFieldValue }) => ({
              validator: (_, v) => (v || getFieldValue('tripId') ? Promise.resolve() : Promise.reject(new Error('Chọn chuyến xe hoặc đơn hàng'))),
            }),
          ]}
        >
          <RemoteSelect resource="orders" allowClear getLabel={(o) => `${o.trackingCode} – ${o.recipientName}`} placeholder="Chọn đơn (nếu sự cố gắn với một đơn)" />
        </Form.Item>
        <Form.Item name="description" label="Mô tả" rules={[{ required: true, whitespace: true, message: 'Nhập mô tả sự cố' }, { max: 2000 }]}>
          <Input.TextArea rows={4} placeholder="Chuyện gì xảy ra, ở đâu, ảnh hưởng tới kiện nào" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

// Khớp incidents.service: sự cố đã RESOLVED/CLOSED thì không cập nhật được nữa
const NEXT_STATUSES = {
  OPEN: ['IN_PROGRESS', 'RESOLVED', 'CLOSED'],
  IN_PROGRESS: ['RESOLVED', 'CLOSED'],
};

function UpdateModal({ incident, onClose, onDone }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const status = Form.useWatch('status', form);
  if (!incident) return null;

  const allowed = NEXT_STATUSES[incident.status] ?? [];
  const finishing = ['RESOLVED', 'CLOSED'].includes(status);

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setSaving(true);
    try {
      await incidentsApi.update(incident.id, {
        status: v.status,
        ...(v.resolution?.trim() ? { resolution: v.resolution.trim() } : {}),
        ...(incident.orderId && finishing && v.orderResolution ? { orderResolution: v.orderResolution } : {}),
      });
      message.success(`Sự cố: ${INCIDENT_STATUS[v.status].label}`);
      onClose();
      onDone();
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title="Cập nhật xử lý sự cố" okText="Lưu" cancelText="Đóng" confirmLoading={saving} onOk={submit} onCancel={onClose} destroyOnHidden>
      <Typography.Paragraph type="secondary">
        {INCIDENT_TYPE[incident.type]?.label} · {incident.tripCode ? `chuyến ${incident.tripCode}` : ''}
        {incident.tripCode && incident.trackingCode ? ' · ' : ''}
        {incident.trackingCode ? `đơn ${incident.trackingCode}` : ''}
        <br />
        {incident.description}
      </Typography.Paragraph>
      <Form form={form} layout="vertical" preserve={false} initialValues={{ status: allowed[0], resolution: incident.resolution ?? '' }}>
        <Form.Item name="status" label="Trạng thái mới" rules={[{ required: true }]}>
          <Radio.Group options={toOptions(INCIDENT_STATUS, allowed)} optionType="button" />
        </Form.Item>
        <Form.Item
          name="resolution"
          label="Cách xử lý"
          rules={finishing ? [{ required: true, whitespace: true, message: 'Ghi cách đã xử lý' }, { max: 1000 }] : [{ max: 1000 }]}
        >
          <Input.TextArea rows={3} />
        </Form.Item>
        {incident.orderId && finishing && (
          <>
            <Alert
              style={{ marginBottom: 12 }}
              type="info"
              showIcon
              message="Nếu đây là sự cố cuối cùng của đơn, cần chọn hướng xử lý đơn đang tạm giữ."
            />
            <Form.Item name="orderResolution" label="Với đơn hàng">
              <Radio.Group
                options={[
                  { value: 'RESUME', label: 'Tiếp tục vận chuyển' },
                  { value: 'RETURN', label: 'Hoàn hàng về bến gửi' },
                ]}
              />
            </Form.Item>
          </>
        )}
      </Form>
    </Modal>
  );
}
