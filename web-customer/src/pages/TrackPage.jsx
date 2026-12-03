import { useEffect, useState } from "react";
import { Alert, Button, Descriptions, Input, Skeleton } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import Journey from "../components/Journey";
import { publicApi } from "../api";
import { navigate } from "../router";
import { StatusTag, dt } from "../status";

export default function TrackPage({ code }) {
  const [state, setState] = useState({ loading: true });
  const [input, setInput] = useState(code);

  useEffect(() => {
    setInput(code);
    setState({ loading: true });
    publicApi.track(code).then((data) => setState({ data })).catch((e) => setState({ error: e.message }));
  }, [code]);

  const { loading, data, error } = state;
  return (
    <div className="wrap page" style={{ maxWidth: 760 }}>
      <h1>Tra cứu đơn hàng</h1>
      <div className="track-box" style={{ maxWidth: "none", boxShadow: "none", border: "1px solid var(--line)", marginBottom: 20 }}>
        <Input size="large" prefix={<SearchOutlined />} value={input} onChange={(e) => setInput(e.target.value)} onPressEnter={() => input.trim() && navigate(`/tra-cuu/${input.trim().toUpperCase()}`)} />
        <Button type="primary" size="large" onClick={() => input.trim() && navigate(`/tra-cuu/${input.trim().toUpperCase()}`)}>Tra cứu</Button>
      </div>
      {loading && <Skeleton active />}
      {error && <Alert type="warning" showIcon message={error} description="Kiểm tra lại mã vận đơn (dạng HT + 8 số ngày + số thứ tự)." />}
      {data && (
        <div className="card">
          <div style={{ display: "flex", justifyContent: "space-between", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
            <span className="code-badge">{data.trackingCode}</span>
            <StatusTag value={data.currentStatus} />
          </div>
          <Journey status={data.currentStatus} events={data.events} />
          <Descriptions column={1} size="small" bordered style={{ marginTop: 8 }}>
            <Descriptions.Item label="Người nhận">{data.recipientName}</Descriptions.Item>
            <Descriptions.Item label="Bến gửi">{data.originStation.name}<div style={{ color: "var(--muted)" }}>{data.originStation.address}</div></Descriptions.Item>
            <Descriptions.Item label="Bến nhận (nơi lấy hàng)">
              {data.destinationStation.name}
              <div style={{ color: "var(--muted)" }}>{data.destinationStation.address}{data.destinationStation.phone ? ` · ☎ ${data.destinationStation.phone}` : ""}</div>
            </Descriptions.Item>
            <Descriptions.Item label="Số kiện">{data.packageCount} · {data.serviceLevel === "EXPRESS" ? "Hỏa tốc" : "Tiêu chuẩn"}</Descriptions.Item>
            <Descriptions.Item label="Ngày tạo">{dt(data.createdAt)}</Descriptions.Item>
          </Descriptions>
          {data.currentStatus === "AT_DESTINATION" && (
            <Alert style={{ marginTop: 16 }} type="success" showIcon message="Hàng đã tới bến nhận" description="Người nhận mang theo điện thoại đến quầy bến nhận để nhận mã OTP và lấy hàng." />
          )}
        </div>
      )}
    </div>
  );
}
