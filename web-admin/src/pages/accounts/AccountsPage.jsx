import { Button, Input, Popconfirm, Select, Tag, Typography, message } from 'antd';
import { LockOutlined, UnlockOutlined } from '@ant-design/icons';
import { CrudPage, PHONE_RULE, formatDateTime, invalidateLookup } from '../../components/crud';
import { crudApi } from '../../services/crudApi';

export const ROLES = {
  CUSTOMER: { label: 'Khách hàng', color: 'default' },
  STAFF: { label: 'Nhân viên bến', color: 'cyan' },
  DRIVER: { label: 'Tài xế', color: 'blue' },
  MANAGER: { label: 'Quản lý', color: 'purple' },
  ADMIN: { label: 'Quản trị', color: 'red' },
};
const STATUSES = {
  ACTIVE: { label: 'Hoạt động', color: 'green' },
  LOCKED: { label: 'Đã khóa', color: 'red' },
  INACTIVE: { label: 'Ngừng', color: 'default' },
};
const tag = (map) => (v) => <Tag color={map[v]?.color}>{map[v]?.label ?? v}</Tag>;
const options = (map, keys = Object.keys(map)) => keys.map((k) => ({ value: k, label: map[k].label }));

// Quy tắc phân quyền của backend (users.service):
// - Tạo mới chỉ được STAFF/DRIVER/MANAGER (khách tự đăng ký qua app); chỉ ADMIN tạo/đổi sang MANAGER.
// - MANAGER chỉ quản lý STAFF/DRIVER/CUSTOMER. Không ai tự khóa/xóa/đổi vai trò của chính mình.
const manageable = (me, u) =>
  u.id !== me.id && (me.role === 'ADMIN' || ['STAFF', 'DRIVER', 'CUSTOMER'].includes(u.role));

export default function AccountsPage({ user: me }) {
  const assignable = me.role === 'ADMIN' ? ['STAFF', 'DRIVER', 'MANAGER'] : ['STAFF', 'DRIVER'];

  const columns = [
    { title: 'Họ tên', dataIndex: 'fullName' },
    { title: 'Email', dataIndex: 'email', render: (v) => v || '—' },
    { title: 'Điện thoại', dataIndex: 'phone', width: 130 },
    { title: 'Vai trò', dataIndex: 'role', width: 140, render: tag(ROLES) },
    { title: 'Trạng thái', dataIndex: 'status', width: 120, render: tag(STATUSES) },
    { title: 'Ngày tạo', dataIndex: 'createdAt', width: 170, render: formatDateTime },
  ];

  const fields = [
    { name: 'fullName', label: 'Họ tên', rules: [{ required: true, whitespace: true, message: 'Nhập họ tên' }, { max: 100 }] },
    { name: 'phone', label: 'Điện thoại (dùng để đăng nhập)', rules: [{ required: true, message: 'Nhập số điện thoại' }, PHONE_RULE] },
    { name: 'email', label: 'Email', rules: [{ type: 'email', message: 'Email không hợp lệ' }] },
    {
      name: 'password',
      label: 'Mật khẩu ban đầu',
      createOnly: true,
      rules: [{ required: true, message: 'Nhập mật khẩu' }, { min: 8, message: 'Tối thiểu 8 ký tự' }],
      input: <Input.Password autoComplete="new-password" />,
    },
    {
      name: 'role',
      label: 'Vai trò',
      initialValue: 'STAFF',
      rules: [{ required: true }],
      extra: 'Sau khi tạo tài khoản Tài xế, vào "Quản lý tài xế" để thêm số GPLX và xe mặc định.',
      // Hiện đủ vai trò để khi sửa vẫn thấy vai trò hiện tại; chỉ chọn được vai trò mình có quyền gán
      input: <Select options={options(ROLES).map((o) => ({ ...o, disabled: !assignable.includes(o.value) }))} />,
    },
  ];

  // Bỏ ô để trống (backend từ chối email rỗng)
  const toApi = (v) => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && x !== ''));

  return (
    <CrudPage
      title="Tài khoản"
      resource="users"
      entityLabel="tài khoản"
      columns={columns}
      fields={fields}
      toApi={toApi}
      searchPlaceholder="Tìm theo tên, email, điện thoại"
      canEdit={(u) => manageable(me, u)}
      canDelete={(u) => manageable(me, u)}
      toolbar={(crud) => (
        <>
          <Select
            allowClear
            style={{ width: 170 }}
            placeholder="Tất cả vai trò"
            options={options(ROLES)}
            value={crud.query.filters.role}
            onChange={(v) => crud.setFilter('role', v)}
          />
          <Select
            allowClear
            style={{ width: 150 }}
            placeholder="Mọi trạng thái"
            options={options(STATUSES)}
            value={crud.query.filters.status}
            onChange={(v) => crud.setFilter('status', v)}
          />
        </>
      )}
      extraActions={(u, crud) =>
        manageable(me, u) ? (
          <Popconfirm
            title={u.status === 'LOCKED' ? 'Mở khóa tài khoản này?' : 'Khóa tài khoản này?'}
            description={u.status === 'LOCKED' ? undefined : 'Người dùng sẽ bị đăng xuất và không đăng nhập được.'}
            okText="Đồng ý"
            cancelText="Hủy"
            onConfirm={async () => {
              try {
                await crudApi.action('users', u.id, 'status', { status: u.status === 'LOCKED' ? 'ACTIVE' : 'LOCKED' });
                message.success(u.status === 'LOCKED' ? 'Đã mở khóa' : 'Đã khóa tài khoản');
                invalidateLookup('users');
                crud.reload();
              } catch (e) {
                message.error(e.message);
              }
            }}
          >
            {u.status === 'LOCKED' ? (
              <Button type="link" icon={<UnlockOutlined />}>Mở khóa</Button>
            ) : (
              <Button type="link" danger icon={<LockOutlined />}>Khóa</Button>
            )}
          </Popconfirm>
        ) : (
          <Typography.Text type="secondary" style={{ padding: '0 15px' }}>
            {u.id === me.id ? 'Tài khoản của bạn' : 'Không có quyền'}
          </Typography.Text>
        )
      }
    />
  );
}
