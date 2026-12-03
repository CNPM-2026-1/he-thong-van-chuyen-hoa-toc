import { Tag } from "antd";

// Nhãn trạng thái theo góc nhìn khách hàng (mô hình bến → bến)
export const STATUS = {
  PENDING_RECEIPT: { label: "Chờ mang hàng ra bến", color: "default", step: 0 },
  RECEIVED: { label: "Bến gửi đã nhận hàng", color: "cyan", step: 1 },
  WAITING_FOR_DISPATCH: { label: "Đã xếp lên chuyến", color: "geekblue", step: 1 },
  IN_TRANSIT: { label: "Đang vận chuyển", color: "blue", step: 2 },
  AT_DESTINATION: { label: "Đã đến bến nhận", color: "purple", step: 3 },
  OUT_FOR_DELIVERY: { label: "Đang trả hàng tại quầy", color: "processing", step: 3 },
  DELIVERY_FAILED: { label: "Chưa trả được hàng", color: "orange", step: 3 },
  INCIDENT_HOLD: { label: "Tạm giữ để kiểm tra", color: "red", step: 2 },
  RETURNING: { label: "Đang hoàn về bến gửi", color: "gold", step: 3 },
  DELIVERED: { label: "Người nhận đã lấy hàng", color: "green", step: 4 },
  RETURNED: { label: "Đã hoàn về bến gửi", color: "volcano", step: 4 },
  CANCELLED: { label: "Đã hủy", color: "default", step: 0 },
};

export const StatusTag = ({ value }) => <Tag color={STATUS[value]?.color}>{STATUS[value]?.label ?? value}</Tag>;

export const JOURNEY = ["Tạo đơn", "Gửi tại bến", "Vận chuyển", "Tới bến nhận", "Đã lấy hàng"];

export const vnd = (n) => `${Number(n ?? 0).toLocaleString("vi-VN")} đ`;
export const dt = (v) => (v ? new Date(v).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit", year: "numeric" }) : "—");
