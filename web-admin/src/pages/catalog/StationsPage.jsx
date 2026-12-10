import { Input, InputNumber, Select } from 'antd';
import { CrudPage, PHONE_RULE, activeField, statusColumn } from '../../components/crud';

const TYPES = [
  { value: 'BUS_STATION', label: 'Bến xe' },
  { value: 'WAREHOUSE', label: 'Kho trung chuyển' },
  { value: 'OFFICE', label: 'Văn phòng' },
];
const typeLabel = (v) => TYPES.find((t) => t.value === v)?.label ?? v;

const columns = [
  { title: 'Mã', dataIndex: 'code', width: 100 },
  { title: 'Tên', dataIndex: 'name' },
  { title: 'Loại', dataIndex: 'type', width: 150, render: typeLabel },
  { title: 'Tỉnh/thành', dataIndex: 'province', width: 160 },
  { title: 'Địa chỉ', dataIndex: 'address' },
  { title: 'Điện thoại', dataIndex: 'phone', width: 130 },
  statusColumn,
];

const fields = [
  {
    name: 'code',
    label: 'Mã bến',
    rules: [
      { required: true, message: 'Nhập mã bến' },
      { pattern: /^[A-Z0-9-]{2,20}$/, message: 'Chữ IN HOA, số, dấu gạch ngang (2–20 ký tự)' },
    ],
  },
  { name: 'name', label: 'Tên bến / văn phòng', rules: [{ required: true, message: 'Nhập tên' }, { max: 150 }] },
  { name: 'type', label: 'Loại', initialValue: 'BUS_STATION', rules: [{ required: true }], input: <Select options={TYPES} /> },
  { name: 'province', label: 'Tỉnh/thành', rules: [{ required: true, message: 'Nhập tỉnh/thành' }] },
  { name: 'address', label: 'Địa chỉ', rules: [{ required: true, message: 'Nhập địa chỉ' }], input: <Input.TextArea rows={2} /> },
  { name: 'latitude', label: 'Vĩ độ', input: <InputNumber min={-90} max={90} step={0.0001} style={{ width: '100%' }} /> },
  { name: 'longitude', label: 'Kinh độ', input: <InputNumber min={-180} max={180} step={0.0001} style={{ width: '100%' }} /> },
  { name: 'phone', label: 'Điện thoại', rules: [PHONE_RULE] },
  activeField,
];

// Bỏ các ô để trống (backend từ chối null cho field không cho phép null)
const toApi = (v) => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== null && x !== ''));

export default function StationsPage() {
  return (
    <CrudPage
      title="Bến / Văn phòng"
      resource="stations"
      entityLabel="bến"
      columns={columns}
      fields={fields}
      toApi={toApi}
      searchPlaceholder="Tìm theo mã, tên, địa chỉ"
    />
  );
}
