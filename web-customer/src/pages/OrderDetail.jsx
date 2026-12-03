import { useCallback, useEffect, useState } from "react";
import { Alert, Button, Descriptions, Input, Modal, Skeleton, App as AntApp } from "antd";
import { ArrowLeftOutlined } from "@ant-design/icons";
import Journey from "../components/Journey";
import { orderApi } from "../api";
import { useCatalog } from "../catalog";
import { navigate } from "../router";
import { StatusTag, dt, vnd } from "../status";

export default function OrderDetail({ id, socket }) {
  const { stations } = useCatalog();
  const { message } = AntApp.useApp();
  const [state, setState] = useState({ loading: true });
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [order, tracking] = await Promise.all([orderApi.get(id), orderApi.tracking(id)]);
      setState({ order, tracking });
    } catch (e) {
      setState({ error: e.message });
    }
  }, [id]);

  useEffect(() => {
    setState({ loading: true });
    load();
  }, [load]);

  // Realtime: vào room của đơn, tải lại khi trạng thái đổi
  useEffect(() => {
    if (!socket) return undefined;
    const join = () => socket.emit("room:join", { resourceType: "order", resourceId: id });
    const onChange = (evt) => {
      if (evt.data?.orderId === id) {
        load();
        message.info("Trạng thái đơn vừa được cập nhật");
      }
    };
    if (socket.connected) join();
    socket.on("connect", join);
    socket.on("order:status_changed", onChange);
    return () => {
      socket.emit("room:leave", { resourceType: "order", resourceId: id });
      socket.off("connect", join);
      socket.off("order:status_changed", onChange);
    };
  }, [socket, id, load, message]);

  const cancel = async () => {
    if (!reason.trim()) return message.warning("Nhập lý do hủy");
    setBusy(true);
    try {
      await orderApi.cancel(id, reason.trim());
      message.success("Đã hủy đơn");
      setCancelOpen(false);
      load();
    } catch (e) {
      message.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const { loading, order, tracking, error } = state;
  const st = (sid) => stations.find((s) => s.id === sid);
  return (
    <div className="wrap page" style={{ maxWidth: 860 }}>
      <Button type="link" icon={<ArrowLeftOutlined />} style={{ paddingLeft: 0 }} onClick={() => navigate("/don-hang")}>Đơn của tôi</Button>
      {loading && <Skeleton active />}
      {error && <Alert type="error" message={error} />}
      {order && (
        <div className="grid2">
          <div className="card">
            <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
              <span className="code-badge">{order.trackingCode}</span>
              <StatusTag value={order.status} />
            </div>
            {order.status === "PENDING_RECEIPT" && (
              <Alert style={{ marginTop: 16 }} type="info" showIcon message={`Mang hàng tới ${st(order.originStationId)?.name ?? "bến gửi"}`} description={st(order.originStationId)?.address} />
            )}
            {order.status === "AT_DESTINATION" && (
              <Alert style={{ marginTop: 16 }} type="success" showIcon message="Hàng đã tới bến nhận" description={`Báo người nhận (${order.recipientPhone}) tới ${st(order.destinationStationId)?.name ?? "bến nhận"} để lấy hàng bằng mã OTP.`} />
            )}
            <Journey status={order.status} events={tracking?.events ?? []} />
            {order.status === "PENDING_RECEIPT" && <Button danger onClick={() => setCancelOpen(true)}>Hủy đơn</Button>}
          </div>
          <div className="card">
            <Descriptions column={1} size="small" title="Thông tin đơn">
              <Descriptions.Item label="Bến gửi">{st(order.originStationId)?.name ?? "…"}</Descriptions.Item>
              <Descriptions.Item label="Bến nhận">{st(order.destinationStationId)?.name ?? "…"}</Descriptions.Item>
              <Descriptions.Item label="Người gửi">{order.senderName} · {order.senderPhone}</Descriptions.Item>
              <Descriptions.Item label="Người nhận">{order.recipientName} · {order.recipientPhone}</Descriptions.Item>
              <Descriptions.Item label="Hàng hóa">{order.description}</Descriptions.Item>
              <Descriptions.Item label="Số kiện">{order.packageCount}</Descriptions.Item>
              <Descriptions.Item label="Cân nặng">{(order.weightGrams / 1000).toLocaleString("vi-VN")} kg</Descriptions.Item>
              <Descriptions.Item label="Dịch vụ">{order.serviceLevel === "EXPRESS" ? "Hỏa tốc" : "Tiêu chuẩn"}</Descriptions.Item>
              <Descriptions.Item label="Cước">{vnd(order.shippingFeeVnd)}</Descriptions.Item>
              <Descriptions.Item label="Thu hộ COD">{order.codAmountVnd ? vnd(order.codAmountVnd) : "Không"}</Descriptions.Item>
              <Descriptions.Item label="Ngày tạo">{dt(order.createdAt)}</Descriptions.Item>
            </Descriptions>
          </div>
        </div>
      )}
      <Modal open={cancelOpen} title="Hủy đơn" okText="Hủy đơn" okButtonProps={{ danger: true, loading: busy }} cancelText="Đóng" onOk={cancel} onCancel={() => setCancelOpen(false)}>
        <p>Chỉ hủy được khi chưa mang hàng ra bến gửi.</p>
        <Input.TextArea rows={3} maxLength={500} placeholder="Lý do hủy" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Modal>
    </div>
  );
}
