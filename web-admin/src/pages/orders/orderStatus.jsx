import { Tag } from 'antd';

export const ORDER_STATUS = {
  PENDING_RECEIPT: { label: 'Chờ gửi tại bến', color: 'default' },
  RECEIVED: { label: 'Đã tiếp nhận', color: 'cyan' },
  WAITING_FOR_DISPATCH: { label: 'Chờ xuất bến', color: 'geekblue' },
  IN_TRANSIT: { label: 'Đang vận chuyển', color: 'blue' },
  AT_DESTINATION: { label: 'Chờ người nhận lấy', color: 'purple' },
  OUT_FOR_DELIVERY: { label: 'Đang trả tại quầy', color: 'processing' },
  DELIVERY_FAILED: { label: 'Trả hàng thất bại', color: 'orange' },
  INCIDENT_HOLD: { label: 'Tạm giữ do sự cố', color: 'red' },
  RETURNING: { label: 'Đang hoàn', color: 'gold' },
  DELIVERED: { label: 'Đã nhận hàng', color: 'green' },
  RETURNED: { label: 'Đã hoàn', color: 'volcano' },
  CANCELLED: { label: 'Đã hủy', color: 'default' },
};

export const OrderStatusTag = ({ value }) => {
  const s = ORDER_STATUS[value];
  return <Tag color={s?.color}>{s?.label ?? value}</Tag>;
};

export const orderStatusOptions = Object.entries(ORDER_STATUS).map(([value, s]) => ({ value, label: s.label }));
