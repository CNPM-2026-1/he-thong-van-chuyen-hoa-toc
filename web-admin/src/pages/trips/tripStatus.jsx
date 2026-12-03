import { Tag } from 'antd';

export const TRIP_STATUS = {
  PLANNED: { label: 'Đã lên kế hoạch', color: 'default' },
  BOARDING: { label: 'Đang xếp hàng', color: 'cyan' },
  DISPATCHED: { label: 'Đã xuất bến', color: 'geekblue' },
  IN_TRANSIT: { label: 'Đang chạy', color: 'blue' },
  ARRIVED: { label: 'Đã đến bến', color: 'purple' },
  COMPLETED: { label: 'Hoàn thành', color: 'green' },
  CANCELLED: { label: 'Đã hủy', color: 'red' },
};

// Khớp ALLOWED_TRANSITIONS trong backend/src/trips/trips.service.ts
export const NEXT_STATUS = {
  PLANNED: { status: 'BOARDING', label: 'Bắt đầu xếp hàng' },
  BOARDING: { status: 'DISPATCHED', label: 'Xuất bến' },
  DISPATCHED: { status: 'IN_TRANSIT', label: 'Bắt đầu chạy' },
  IN_TRANSIT: { status: 'ARRIVED', label: 'Xác nhận đến bến' },
  ARRIVED: { status: 'COMPLETED', label: 'Hoàn thành chuyến' },
};
export const CANCELLABLE = ['PLANNED', 'BOARDING'];

export const ITEM_STATUS = {
  PENDING_LOAD: { label: 'Chờ xếp', color: 'default' },
  LOADED: { label: 'Đã xếp', color: 'blue' },
  UNLOADED: { label: 'Đã dỡ', color: 'green' },
  MISSING: { label: 'Thất lạc', color: 'red' },
  DAMAGED: { label: 'Hư hỏng', color: 'orange' },
};

export const StatusTag = ({ map, value }) => <Tag color={map[value]?.color}>{map[value]?.label ?? value}</Tag>;
