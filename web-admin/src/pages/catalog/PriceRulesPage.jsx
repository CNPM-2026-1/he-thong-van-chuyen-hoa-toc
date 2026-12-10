import { DatePicker, InputNumber } from 'antd';
import dayjs from 'dayjs';
import {
  CrudPage,
  MoneyInput,
  RefLabel,
  RemoteSelect,
  activeField,
  formatVND,
  statusColumn,
} from '../../components/crud';

const fmtDate = (v) => (v ? dayjs(v).format('DD/MM/YYYY') : 'Không thời hạn');

const columns = [
  { title: 'Tuyến', render: (_, r) => <RefLabel resource="routes" id={r.routeId} render={(x) => x.code} /> },
  { title: 'Phí cơ bản', dataIndex: 'baseFeeVnd', align: 'right', render: formatVND },
  { title: 'Đơn giá/kg', dataIndex: 'pricePerKgVnd', align: 'right', render: formatVND },
  { title: 'Hệ số hỏa tốc', dataIndex: 'expressMultiplier', width: 130, align: 'right', render: (v) => `× ${v}` },
  { title: 'Phí COD', dataIndex: 'codFeeVnd', align: 'right', render: formatVND },
  { title: 'Hiệu lực', render: (_, r) => `${fmtDate(r.effectiveFrom)} → ${fmtDate(r.effectiveTo)}` },
  statusColumn,
];

const afterFrom = ({ getFieldValue }) => ({
  validator: (_, value) => {
    const from = getFieldValue('effectiveFrom');
    return value && from && !value.isAfter(from)
      ? Promise.reject(new Error('Ngày kết thúc phải sau ngày bắt đầu'))
      : Promise.resolve();
  },
});

const fields = [
  {
    name: 'routeId',
    label: 'Tuyến',
    rules: [{ required: true, message: 'Chọn tuyến' }],
    input: <RemoteSelect resource="routes" getLabel={(r) => `${r.code}: ${r.name}`} placeholder="Chọn tuyến" />,
  },
  { name: 'baseFeeVnd', label: 'Phí cơ bản (đ)', rules: [{ required: true, message: 'Nhập phí cơ bản' }], input: <MoneyInput /> },
  { name: 'pricePerKgVnd', label: 'Đơn giá theo kg (đ/kg)', rules: [{ required: true, message: 'Nhập đơn giá' }], input: <MoneyInput /> },
  {
    name: 'expressMultiplier',
    label: 'Hệ số hỏa tốc',
    initialValue: 1.5,
    extra: 'Phụ phí hỏa tốc = (phí cơ bản + phí cân nặng) × (hệ số − 1). Tối thiểu 1.',
    rules: [{ required: true, message: 'Nhập hệ số' }],
    input: <InputNumber min={1} step={0.1} style={{ width: '100%' }} />,
  },
  { name: 'codFeeVnd', label: 'Phí COD (đ)', initialValue: 0, rules: [{ required: true, message: 'Nhập phí COD' }], input: <MoneyInput /> },
  {
    name: 'effectiveFrom',
    label: 'Áp dụng từ',
    rules: [{ required: true, message: 'Chọn ngày bắt đầu' }],
    input: <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />,
  },
  {
    name: 'effectiveTo',
    label: 'Áp dụng đến',
    extra: 'Để trống nếu không có thời hạn.',
    rules: [afterFrom],
    input: <DatePicker showTime format="DD/MM/YYYY HH:mm" style={{ width: '100%' }} />,
  },
  activeField,
];

const toForm = (r) => ({
  ...r,
  effectiveFrom: r.effectiveFrom ? dayjs(r.effectiveFrom) : undefined,
  effectiveTo: r.effectiveTo ? dayjs(r.effectiveTo) : undefined,
});
const toApi = (v) => ({
  ...v,
  effectiveFrom: v.effectiveFrom.toISOString(),
  effectiveTo: v.effectiveTo ? v.effectiveTo.toISOString() : null,
});

export default function PriceRulesPage() {
  return (
    <CrudPage
      title="Bảng giá"
      resource="price-rules"
      entityLabel="bảng giá"
      columns={columns}
      fields={fields}
      toForm={toForm}
      toApi={toApi}
      searchPlaceholder="Tìm theo mã/tên tuyến"
    />
  );
}
