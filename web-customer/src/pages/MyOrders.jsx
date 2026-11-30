import { useEffect, useState } from "react";
import { Alert, Button, Empty, Input, Pagination, Segmented, Skeleton } from "antd";
import { ArrowRightOutlined, PlusOutlined } from "@ant-design/icons";
import { orderApi } from "../api";
import { useCatalog } from "../catalog";
import { navigate } from "../router";
import { StatusTag, dt, vnd } from "../status";

// Nhóm trạng thái cho bộ lọc nhanh (backend lọc theo 1 trạng thái; nhóm lọc phía client trên trang hiện tại)
const FILTERS = [
  { value: "", label: "Tất cả" },
  { value: "PENDING_RECEIPT", label: "Chờ gửi" },
  { value: "IN_TRANSIT", label: "Đang chuyển" },
  { value: "AT_DESTINATION", label: "Chờ lấy" },
  { value: "DELIVERED", label: "Đã nhận" },
  { value: "CANCELLED", label: "Đã hủy" },
];

export default function MyOrders() {
  const { stations } = useCatalog();
  const [q, setQ] = useState({ page: 1, status: "", search: "" });
  const [text, setText] = useState("");
  const [state, setState] = useState({ loading: true, items: [], total: 0 });
  const name = (id) => stations.find((s) => s.id === id)?.name ?? "…";

  useEffect(() => {
    const t = setTimeout(() => setQ((s) => (s.search === text ? s : { ...s, search: text, page: 1 })), 400);
    return () => clearTimeout(t);
  }, [text]);

  useEffect(() => {
    setState((s) => ({ ...s, loading: true }));
    orderApi
      .list({ page: q.page, pageSize: 10, status: q.status, search: q.search })
      .then((r) => setState({ loading: false, items: r.items, total: r.total }))
      .catch((e) => setState({ loading: false, items: [], total: 0, error: e.message }));
  }, [q]);

  return (
    <div className="wrap page" style={{ maxWidth: 860 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
        <h1>Đơn của tôi</h1>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => navigate("/dat-hang")}>Gửi hàng</Button>
      </div>
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", margin: "12px 0 16px" }}>
        <Segmented options={FILTERS} value={q.status} onChange={(status) => setQ((s) => ({ ...s, status, page: 1 }))} style={{ maxWidth: "100%", overflowX: "auto" }} />
        <Input.Search allowClear placeholder="Mã vận đơn, tên/SĐT người nhận" value={text} onChange={(e) => setText(e.target.value)} style={{ maxWidth: 320 }} />
      </div>
      {state.error && <Alert type="error" message={state.error} />}
      {state.loading ? (
        <Skeleton active />
      ) : state.items.length === 0 ? (
        <div className="card"><Empty description={q.status || q.search ? "Không có đơn phù hợp" : "Bạn chưa gửi đơn nào"}>{!q.status && !q.search && <Button type="primary" onClick={() => navigate("/dat-hang")}>Gửi đơn đầu tiên</Button>}</Empty></div>
      ) : (
        <div style={{ display: "grid", gap: 12 }}>
          {state.items.map((o) => (
            <a key={o.id} className="card order-card" href={`#/don-hang/${o.id}`}>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <span className="code">{o.trackingCode}</span>
                <StatusTag value={o.status} />
              </div>
              <div className="route-line">{name(o.originStationId)} <ArrowRightOutlined /> {name(o.destinationStationId)}</div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap", fontSize: 14 }}>
                <span>Gửi cho <b>{o.recipientName}</b> · {o.packageCount} kiện · {o.description}</span>
                <span style={{ whiteSpace: "nowrap" }}><b>{vnd(o.shippingFeeVnd)}</b> · {dt(o.createdAt)}</span>
              </div>
            </a>
          ))}
          {state.total > 10 && <Pagination current={q.page} total={state.total} pageSize={10} onChange={(page) => setQ((s) => ({ ...s, page }))} style={{ textAlign: "center" }} />}
        </div>
      )}
    </div>
  );
}
