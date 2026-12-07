import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, Button, Card, Col, Form, Input, Row, Select, Space, Statistic, Table, Tabs, Tag, Typography, message } from 'antd';
import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { MoneyInput, RemoteSelect, formatDateTime, formatVND } from '../../components/crud';
import { codApi } from '../../services/opsApi';

// QT-14 – Tiền thu hộ COD (PB-43, US-33, 34). Chỉ quản lý / admin.
// Nhân viên quầy nhập số tiền COD khi trả hàng; quản lý xem giao dịch và đối soát theo chuyến.
export const COD_STATUS = {
  PENDING_REMITTANCE: { label: 'Chờ đối soát', color: 'gold' },
  REMITTED: { label: 'Đã nộp', color: 'blue' },
  RECONCILED: { label: 'Đã đối soát', color: 'green' },
};
const RECON_STATUS = {
  MATCHED: { label: 'Khớp', color: 'green' },
  MISMATCH_PENDING_REVIEW: { label: 'Lệch – chờ xem xét', color: 'red' },
};
const tagOf = (map) => (v) => <Tag color={map[v]?.color}>{map[v]?.label ?? v}</Tag>;
const options = (map) => Object.entries(map).map(([value, s]) => ({ value, label: s.label }));
const tripSelect = (props) => <RemoteSelect resource="trips" getLabel={(t) => t.code} placeholder="Chọn chuyến" {...props} />;

export default function CodPage() {
  return (
    <>
      <Typography.Title level={3} style={{ marginTop: 0 }}>Tiền thu hộ (COD)</Typography.Title>
      <Card>
        <Tabs
          destroyOnHidden
          items={[
            { key: 'transactions', label: 'Giao dịch COD', children: <TransactionsTab /> },
            { key: 'reconcile', label: 'Đối soát theo chuyến', children: <ReconcileTab /> },
          ]}
        />
      </Card>
    </>
  );
}

function usePagedList(fetcher, initial) {
  const [query, setQuery] = useState({ page: 1, pageSize: 10, ...initial });
  const [data, setData] = useState({ items: [], total: 0 });
  const [loading, setLoading] = useState(false);
  const reqId = useRef(0);

  const reload = useCallback(async () => {
    const id = ++reqId.current;
    setLoading(true);
    try {
      const res = await fetcher(query);
      if (id === reqId.current) setData({ items: res.items, total: res.total });
    } catch (e) {
      if (id === reqId.current) message.error(e.message);
    } finally {
      if (id === reqId.current) setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  useEffect(() => {
    reload();
  }, [reload]);

  const pagination = {
    current: query.page,
    pageSize: query.pageSize,
    total: data.total,
    showSizeChanger: true,
    onChange: (page, pageSize) => setQuery((s) => ({ ...s, page, pageSize })),
  };
  return { query, setQuery, data, loading, reload, pagination };
}

function TransactionsTab() {
  const list = usePagedList(codApi.transactions, { q: '', status: undefined, tripId: undefined });
  const [text, setText] = useState('');
  const { setQuery } = list;

  useEffect(() => {
    const t = setTimeout(() => setQuery((s) => (s.q === text ? s : { ...s, q: text, page: 1 })), 400);
    return () => clearTimeout(t);
  }, [text, setQuery]);

  const setFilter = (key) => (value) => setQuery((s) => ({ ...s, [key]: value, page: 1 }));

  const columns = [
    { title: 'Thời gian thu', dataIndex: 'collectedAt', width: 170, render: formatDateTime },
    { title: 'Mã vận đơn', dataIndex: 'trackingCode', width: 170 },
    { title: 'Chuyến', dataIndex: 'tripCode', width: 140, render: (v) => v || '—' },
    { title: 'Nhân viên thu', dataIndex: 'collectedByName', render: (v) => v || '—' },
    { title: 'Số tiền', dataIndex: 'amountVnd', align: 'right', width: 140, render: formatVND },
    { title: 'Trạng thái', dataIndex: 'status', width: 140, render: tagOf(COD_STATUS) },
    { title: 'Ghi chú', dataIndex: 'note', ellipsis: true, render: (v) => v || '—' },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <Input allowClear style={{ width: 260 }} prefix={<SearchOutlined />} placeholder="Mã vận đơn, tên người nhận" value={text} onChange={(e) => setText(e.target.value)} />
        {tripSelect({ allowClear: true, style: { width: 200 }, value: list.query.tripId, onChange: setFilter('tripId') })}
        <Select allowClear style={{ width: 170 }} placeholder="Trạng thái" options={options(COD_STATUS)} value={list.query.status} onChange={setFilter('status')} />
        <Button icon={<ReloadOutlined />} onClick={list.reload}>Tải lại</Button>
      </Space>
      <Table
        rowKey="id"
        columns={columns}
        dataSource={list.data.items}
        loading={list.loading}
        scroll={{ x: 'max-content' }}
        pagination={{ ...list.pagination, showTotal: (t) => `${t} giao dịch` }}
      />
    </>
  );
}

function ReconcileTab() {
  const [form] = Form.useForm();
  const [tripId, setTripId] = useState();
  const [pending, setPending] = useState([]);
  const [selected, setSelected] = useState([]);
  const [loadingPending, setLoadingPending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState(null);
  const history = usePagedList(codApi.reconciliations, { tripId: undefined });
  const { setQuery: setHistoryQuery, reload: reloadHistory } = history;

  // Giao dịch còn chờ đối soát của chuyến (tối đa 100 – đủ cho một chuyến xe)
  const loadPending = useCallback(async (id) => {
    if (!id) {
      setPending([]);
      setSelected([]);
      return;
    }
    setLoadingPending(true);
    try {
      const res = await codApi.transactions({ page: 1, pageSize: 100, tripId: id, status: 'PENDING_REMITTANCE' });
      setPending(res.items);
      setSelected(res.items.map((t) => t.id));
    } catch (e) {
      message.error(e.message);
    } finally {
      setLoadingPending(false);
    }
  }, []);

  useEffect(() => {
    loadPending(tripId);
    setResult(null);
    form.resetFields();
    setHistoryQuery((s) => ({ ...s, tripId, page: 1 }));
  }, [tripId, loadPending, form, setHistoryQuery]);

  const expected = useMemo(
    () => pending.filter((t) => selected.includes(t.id)).reduce((sum, t) => sum + t.amountVnd, 0),
    [pending, selected],
  );

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setSaving(true);
    try {
      const res = await codApi.reconcile({
        tripId,
        transactionIds: selected,
        countedAmountVnd: v.countedAmountVnd,
        ...(v.note?.trim() ? { note: v.note.trim() } : {}),
      });
      setResult(res);
      message.success(res.status === 'MATCHED' ? 'Đối soát khớp' : 'Đã ghi nhận phiếu lệch, chờ xem xét');
      form.resetFields();
      loadPending(tripId);
      reloadHistory();
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  const pendingColumns = [
    { title: 'Mã vận đơn', dataIndex: 'trackingCode' },
    { title: 'Nhân viên thu', dataIndex: 'collectedByName', render: (v) => v || '—' },
    { title: 'Thời gian thu', dataIndex: 'collectedAt', render: formatDateTime },
    { title: 'Số tiền', dataIndex: 'amountVnd', align: 'right', render: formatVND },
  ];
  const historyColumns = [
    { title: 'Thời gian', dataIndex: 'createdAt', width: 170, render: formatDateTime },
    { title: 'Chuyến', dataIndex: 'tripCode', width: 130 },
    { title: 'Người đối soát', dataIndex: 'reconciledByName' },
    { title: 'Số GD', dataIndex: 'transactionCount', width: 80, align: 'right' },
    { title: 'Dự kiến', dataIndex: 'expectedAmountVnd', align: 'right', render: formatVND },
    { title: 'Đếm được', dataIndex: 'countedAmountVnd', align: 'right', render: formatVND },
    {
      title: 'Chênh lệch',
      dataIndex: 'differenceVnd',
      align: 'right',
      render: (v) => <span style={{ color: v === 0 ? undefined : '#cf1322' }}>{v > 0 ? '+' : ''}{formatVND(v)}</span>,
    },
    { title: 'Kết quả', dataIndex: 'status', width: 170, render: tagOf(RECON_STATUS) },
    { title: 'Ghi chú', dataIndex: 'note', ellipsis: true, render: (v) => v || '—' },
  ];

  return (
    <>
      <Space wrap style={{ marginBottom: 16 }}>
        <span>Chuyến xe:</span>
        {tripSelect({ allowClear: true, style: { width: 240 }, value: tripId, onChange: setTripId })}
      </Space>

      {!tripId && <Alert type="info" showIcon message="Chọn chuyến để xem các khoản COD chờ đối soát và lịch sử đối soát của chuyến." style={{ marginBottom: 16 }} />}

      {tripId && (
        <Row gutter={24} style={{ marginBottom: 24 }}>
          <Col xs={24} lg={14}>
            <Typography.Text strong>Giao dịch chờ đối soát</Typography.Text>
            <Table
              style={{ marginTop: 8 }}
              size="small"
              rowKey="id"
              columns={pendingColumns}
              dataSource={pending}
              loading={loadingPending}
              pagination={false}
              rowSelection={{ selectedRowKeys: selected, onChange: setSelected }}
              locale={{ emptyText: 'Chuyến này không còn khoản COD chờ đối soát' }}
            />
          </Col>
          <Col xs={24} lg={10}>
            <Statistic title={`Tổng dự kiến (${selected.length} giao dịch)`} value={expected} formatter={(v) => formatVND(v)} style={{ margin: '8px 0 16px' }} />
            <Form form={form} layout="vertical" disabled={!selected.length}>
              <Form.Item name="countedAmountVnd" label="Số tiền đếm được (đ)" rules={[{ required: true, message: 'Nhập số tiền đếm được' }]}>
                <MoneyInput />
              </Form.Item>
              <Form.Item
                name="note"
                label="Ghi chú"
                dependencies={['countedAmountVnd']}
                rules={[
                  { max: 500 },
                  ({ getFieldValue }) => ({
                    validator: (_, v) => {
                      const counted = getFieldValue('countedAmountVnd');
                      return counted == null || counted === expected || v?.trim()
                        ? Promise.resolve()
                        : Promise.reject(new Error('Số tiền lệch: ghi lý do'));
                    },
                  }),
                ]}
              >
                <Input.TextArea rows={2} placeholder="Bắt buộc ghi lý do nếu số tiền lệch" />
              </Form.Item>
              <Button type="primary" loading={saving} onClick={submit}>Đối soát</Button>
            </Form>
            {result && (
              <Alert
                style={{ marginTop: 16 }}
                showIcon
                type={result.status === 'MATCHED' ? 'success' : 'warning'}
                message={result.status === 'MATCHED' ? 'Khớp: các giao dịch đã chuyển sang "Đã đối soát"' : 'Lệch: phiếu chờ quản lý xem xét, giao dịch vẫn ở "Chờ đối soát"'}
                description={`Dự kiến ${formatVND(result.expectedAmountVnd)} · Đếm được ${formatVND(result.countedAmountVnd)} · Chênh lệch ${formatVND(result.differenceVnd)}`}
              />
            )}
          </Col>
        </Row>
      )}

      <Typography.Text strong>Lịch sử đối soát{tripId ? ' của chuyến' : ''}</Typography.Text>
      <Table
        style={{ marginTop: 8 }}
        rowKey="id"
        columns={historyColumns}
        dataSource={history.data.items}
        loading={history.loading}
        scroll={{ x: 'max-content' }}
        pagination={{ ...history.pagination, showTotal: (t) => `${t} phiếu` }}
      />
    </>
  );
}
