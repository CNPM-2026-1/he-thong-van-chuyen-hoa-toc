import { InputNumber } from 'antd';
import { CrudPage, RefLabel, RemoteSelect, activeField, statusColumn } from '../../components/crud';

const stationLabel = (s) => `${s.code} – ${s.name}`;
const StationName = ({ id }) => <RefLabel resource="stations" id={id} render={(s) => s.name} />;

const columns = [
  { title: 'Mã tuyến', dataIndex: 'code', width: 120 },
  { title: 'Tên tuyến', dataIndex: 'name' },
  { title: 'Bến đi', render: (_, r) => <StationName id={r.originStationId} /> },
  { title: 'Bến đến', render: (_, r) => <StationName id={r.destinationStationId} /> },
  { title: 'Quãng đường (km)', dataIndex: 'distanceKm', width: 150, align: 'right' },
  {
    title: 'Thời gian (giờ)',
    dataIndex: 'estimatedDurationMinutes',
    width: 130,
    align: 'right',
    render: (m) => (m == null ? '' : Math.round((m / 60) * 10) / 10),
  },
  statusColumn,
];

// Bến đi và bến đến không được trùng nhau
const differentFrom = (other, message) => ({ getFieldValue }) => ({
  validator: (_, value) =>
    value && value === getFieldValue(other) ? Promise.reject(new Error(message)) : Promise.resolve(),
});

const fields = [
  {
    name: 'code',
    label: 'Mã tuyến',
    rules: [
      { required: true, message: 'Nhập mã tuyến' },
      { pattern: /^[A-Z0-9-]{2,20}$/, message: 'Chữ IN HOA, số, dấu gạch ngang (2–20 ký tự)' },
    ],
  },
  { name: 'name', label: 'Tên tuyến', rules: [{ required: true, message: 'Nhập tên tuyến' }, { max: 150 }] },
  {
    name: 'originStationId',
    label: 'Bến đi',
    rules: [{ required: true, message: 'Chọn bến đi' }, differentFrom('destinationStationId', 'Bến đi phải khác bến đến')],
    input: <RemoteSelect resource="stations" getLabel={stationLabel} placeholder="Chọn bến đi" />,
  },
  {
    name: 'destinationStationId',
    label: 'Bến đến',
    rules: [{ required: true, message: 'Chọn bến đến' }, differentFrom('originStationId', 'Bến đến phải khác bến đi')],
    input: <RemoteSelect resource="stations" getLabel={stationLabel} placeholder="Chọn bến đến" />,
  },
  { name: 'distanceKm', label: 'Quãng đường (km)', rules: [{ required: true, message: 'Nhập quãng đường' }], input: <InputNumber min={0} style={{ width: '100%' }} /> },
  { name: 'estimatedHours', label: 'Thời gian dự kiến (giờ)', rules: [{ required: true, message: 'Nhập thời gian' }], input: <InputNumber min={0.5} step={0.5} style={{ width: '100%' }} /> },
  activeField,
];

// Form nhập giờ, API lưu phút
const toForm = (r) => ({ ...r, estimatedHours: r.estimatedDurationMinutes / 60 });
const toApi = ({ estimatedHours, ...v }) => ({ ...v, estimatedDurationMinutes: Math.round(estimatedHours * 60) });

export default function RoutesPage() {
  return (
    <CrudPage
      title="Tuyến"
      resource="routes"
      entityLabel="tuyến"
      columns={columns}
      fields={fields}
      toForm={toForm}
      toApi={toApi}
      searchPlaceholder="Tìm theo mã hoặc tên tuyến"
    />
  );
}
