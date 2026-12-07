import { Select } from 'antd';
import { CrudPage, PHONE_RULE, RefLabel, RemoteSelect, activeField, statusColumn } from '../../components/crud';

// Tài xế là dữ liệu danh mục để gán cho chuyến xe, không có tài khoản đăng nhập.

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
  { name: 'fullName', label: 'Họ tên tài xế', rules: [{ required: true, whitespace: true, message: 'Nhập họ tên' }, { max: 100 }] },
  { name: 'phone', label: 'Điện thoại liên hệ', rules: [{ required: true, message: 'Nhập số điện thoại' }, PHONE_RULE] },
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
const toApi = ({ licenseClass, ...v }) => ({
  ...v,
  fullName: v.fullName?.trim(),
  ...(licenseClass ? { licenseClass } : {}),
  defaultVehicleId: v.defaultVehicleId ?? null,
});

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
