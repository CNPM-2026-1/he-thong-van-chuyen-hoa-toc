import { InputNumber, Select, Tag } from 'antd';

// Danh mục backend dùng cờ isActive (true/false)
export const ActiveTag = ({ value }) =>
  value === false ? <Tag>Ngừng hoạt động</Tag> : <Tag color="green">Đang hoạt động</Tag>;

export const statusColumn = {
  title: 'Trạng thái',
  dataIndex: 'isActive',
  width: 150,
  render: (v) => <ActiveTag value={v} />,
};

export const activeField = {
  name: 'isActive',
  label: 'Trạng thái',
  initialValue: true,
  input: (
    <Select
      options={[
        { value: true, label: 'Đang hoạt động' },
        { value: false, label: 'Ngừng hoạt động' },
      ]}
    />
  ),
};

export const formatVND = (n) => (n == null ? '' : `${Number(n).toLocaleString('vi-VN')} đ`);
export const formatDateTime = (v) => (v ? new Date(v).toLocaleString('vi-VN') : '—');

// Ô nhập tiền: hiện dấu chấm phân cách nghìn, giá trị gửi đi vẫn là số
export const MoneyInput = (props) => (
  <InputNumber
    min={0}
    step={1000}
    precision={0}
    style={{ width: '100%' }}
    formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}
    parser={(v) => v?.replace(/\./g, '')}
    {...props}
  />
);

export const PHONE_RULE = {
  pattern: /^(0|\+84)\d{9,10}$/,
  message: 'Số điện thoại gồm 10–11 chữ số, bắt đầu bằng 0 hoặc +84',
};
