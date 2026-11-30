import { CrudPage, RefLabel, RemoteSelect, activeField, statusColumn } from '../../components/crud';

const columns = [
  { title: 'Họ tên', dataIndex: 'fullName' },
  { title: 'Điện thoại', dataIndex: 'phone', width: 130 },
  { title: 'Số GPLX', dataIndex: 'licenseNumber', width: 150 },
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
    extra: 'Cần có tài khoản vai trò DRIVER trước (tạo qua POST /users; trang quản lý tài khoản chưa làm).',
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
  {
    name: 'defaultVehicleId',
    label: 'Xe mặc định',
    extra: 'Có thể để trống và gán sau.',
    input: <RemoteSelect resource="vehicles" getLabel={(v) => v.plateNumber} placeholder="Chọn xe" allowClear />,
  },
  activeField,
];

// Bỏ chọn xe => gửi null để backend bỏ gán
const toApi = (v) => ({ ...v, defaultVehicleId: v.defaultVehicleId ?? null });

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
