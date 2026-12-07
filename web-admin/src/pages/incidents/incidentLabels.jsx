import { Tag } from 'antd';

export const INCIDENT_TYPE = {
  DELAY: { label: 'Trễ chuyến' },
  ACCIDENT: { label: 'Tai nạn' },
  DAMAGED_PACKAGE: { label: 'Hàng hư hỏng' },
  LOST_PACKAGE: { label: 'Thất lạc hàng' },
  VEHICLE_FAILURE: { label: 'Xe hỏng' },
  RECIPIENT_ISSUE: { label: 'Vấn đề người nhận' },
  OTHER: { label: 'Khác' },
};

export const INCIDENT_SEVERITY = {
  LOW: { label: 'Thấp', color: 'default' },
  MEDIUM: { label: 'Trung bình', color: 'gold' },
  HIGH: { label: 'Cao', color: 'orange' },
  CRITICAL: { label: 'Nghiêm trọng', color: 'red' },
};

export const INCIDENT_STATUS = {
  OPEN: { label: 'Mới báo', color: 'red' },
  IN_PROGRESS: { label: 'Đang xử lý', color: 'blue' },
  RESOLVED: { label: 'Đã xử lý', color: 'green' },
  CLOSED: { label: 'Đã đóng', color: 'default' },
};

export const toOptions = (map, keys = Object.keys(map)) => keys.map((k) => ({ value: k, label: map[k].label }));
export const LabelTag = ({ map, value }) => <Tag color={map[value]?.color}>{map[value]?.label ?? value}</Tag>;
