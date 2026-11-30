import { Select } from 'antd';
import { CrudPage, RefLabel, RemoteSelect, activeField, statusColumn } from '../../components/crud';

const LICENSE_CLASSES = ['B2', 'C', 'D', 'E', 'FB2', 'FC', 'FD', 'FE'].map((v) => ({ value: v, label: `Hạng ${v}` }));

const columns = [
  { title: 'Họ tên', dataIndex: 'fullName' },
  { title: 'Điện thoại', dataIndex: 'phone', width: 130 },
  { title: 'Số GPLX', dataIndex: 'licenseNumber', width: 150 },
  { title: 'Hạng', dataIndex: 'licenseClass', width: 80, render: (v) => v || '—' },
  {
    title: 'Xe mặc định',
    width: 140,
    render: (_, r) => <RefLabel resource="vehicles" id={r.defaultVehicleId} render={(v) => v.plateNumber} />,
  },
  statusColumn,
];

const fields = [
  {
    name: 'userId',
    label: 'Tài khoản tài xế',
    createOnly: true,
    extra: 'Tạo tài khoản vai trò Tài xế ở mục "Quản lý tài khoản" trước, rồi chọn ở đây.',
    rules: [{ required: true, message: 'Chọn tài khoản' }],
    input: (
      <RemoteSelect
        resource="users"
        filters={{ role: 'DRIVER', status: 'ACTIVE' }}
        getLabel={(u) => `${u.fullName} – ${u.phone}`}
        placeholder="Chọn tài khoản DRIVER"
      />
    ),
  },
  { name: 'licenseNumber', label: 'Số GPLX', rules: [{ required: true, message: 'Nhập số GPLX' }, { max: 30 }] },
  { name: 'licenseClass', label: 'Hạng GPLX', input: <Select allowClear options={LICENSE_CLASSES} placeholder="Chọn hạng" /> },
  {
    name: 'defaultVehicleId',
    label: 'Xe mặc định',
    extra: 'Có thể để trống và gán sau.',
    input: <RemoteSelect resource="vehicles" getLabel={(v) => v.plateNumber} placeholder="Chọn xe" allowClear />,
  },
  activeField,
];

// Bỏ chọn xe => gửi null để backend bỏ gán
const toApi = ({ licenseClass, ...v }) => ({ ...v, ...(licenseClass ? { licenseClass } : {}), defaultVehicleId: v.defaultVehicleId ?? null });

export default function DriversPage() {
  return (
    <CrudPage
      title="Tài xế"
      resource="drivers"
      entityLabel="tài xế"
      columns={columns}
      fields={fields}
      toApi={toApi}
      searchPlaceholder="Tìm theo tên, điện thoại, số GPLX"
    />
  );
}
