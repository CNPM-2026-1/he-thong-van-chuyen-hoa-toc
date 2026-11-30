import { InputNumber, Select, Tag } from 'antd';
import { CrudPage, activeField, statusColumn } from '../../components/crud';

const TYPES = [
  { value: 'TRUCK', label: 'Xe tải' },
  { value: 'VAN', label: 'Xe van' },
  { value: 'BUS', label: 'Xe khách' },
];
const STATUSES = [
  { value: 'AVAILABLE', label: 'Sẵn sàng', color: 'green' },
  { value: 'IN_USE', label: 'Đang chạy', color: 'blue' },
  { value: 'MAINTENANCE', label: 'Bảo trì', color: 'orange' },
];

const columns = [
  { title: 'Biển số', dataIndex: 'plateNumber', width: 140 },
  { title: 'Loại xe', dataIndex: 'vehicleType', width: 130, render: (v) => TYPES.find((t) => t.value === v)?.label ?? v },
  { title: 'Tải trọng (kg)', dataIndex: 'capacityKg', width: 140, align: 'right', render: (v) => v?.toLocaleString('vi-VN') },
  { title: 'Thể tích (m³)', dataIndex: 'capacityVolumeM3', width: 130, align: 'right' },
  {
    title: 'Tình trạng',
    dataIndex: 'status',
    width: 130,
    render: (v) => {
      const s = STATUSES.find((x) => x.value === v);
      return <Tag color={s?.color}>{s?.label ?? v}</Tag>;
    },
  },
  statusColumn,
];

const fields = [
  {
    name: 'plateNumber',
    label: 'Biển số',
    rules: [
      { required: true, message: 'Nhập biển số' },
      { pattern: /^[0-9]{2}[A-Z]{1,2}[0-9]?-[0-9]{3}\.?[0-9]{2}$/, message: 'Ví dụ: 29H-123.45' },
    ],
  },
  { name: 'vehicleType', label: 'Loại xe', initialValue: 'TRUCK', rules: [{ required: true }], input: <Select options={TYPES} /> },
  { name: 'capacityKg', label: 'Tải trọng (kg)', rules: [{ required: true, message: 'Nhập tải trọng' }], input: <InputNumber min={0} style={{ width: '100%' }} /> },
  { name: 'capacityVolumeM3', label: 'Thể tích (m³)', input: <InputNumber min={0} step={0.5} style={{ width: '100%' }} /> },
  { name: 'status', label: 'Tình trạng', initialValue: 'AVAILABLE', input: <Select options={STATUSES} /> },
  activeField,
];

const toApi = (v) => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== null));

export default function VehiclesPage() {
  return (
    <CrudPage
      title="Xe"
      resource="vehicles"
      entityLabel="xe"
      columns={columns}
      fields={fields}
      toApi={toApi}
      searchPlaceholder="Tìm theo biển số"
    />
  );
}
