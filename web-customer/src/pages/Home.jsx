import { useEffect, useState } from "react";
import { Alert, Button, Form, Input, InputNumber, Radio, Select, Spin } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import HeroArt from "../components/HeroArt";
import QuoteBreakdown from "../components/QuoteBreakdown";
import { publicApi } from "../api";
import { destinationsFrom, findRoute, originStations, stationLabel, useCatalog } from "../catalog";
import { navigate } from "../router";
import { vnd } from "../status";

export default function Home() {
  const [code, setCode] = useState("");
  const track = () => code.trim() && navigate(`/tra-cuu/${code.trim().toUpperCase()}`);

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>Gửi hàng hỏa tốc giữa các bến xe</h1>
            <p className="lead">Mang hàng ra bến gửi, hàng lên chuyến xe gần nhất. Người nhận ra bến nhận lấy hàng bằng mã OTP gửi qua tin nhắn.</p>
            <div className="track-box">
              <Input size="large" prefix={<SearchOutlined />} placeholder="Nhập mã vận đơn, ví dụ HT202611110001" value={code} onChange={(e) => setCode(e.target.value)} onPressEnter={track} />
              <Button type="primary" size="large" onClick={track}>Tra cứu</Button>
            </div>
            <div className="hero-hint">Không cần đăng nhập để tra cứu.</div>
          </div>
          <div className="hero-art"><HeroArt /></div>
        </div>
      </section>

      <section className="wrap section">
        <div className="grid2">
          <QuoteCard />
          <div className="card">
            <h2 style={{ marginTop: 0 }}>Gửi hàng trong 4 bước</h2>
            {[
              ["Tạo đơn trên web", "Chọn bến gửi, bến nhận, cân nặng. Cước hiện ngay, không phí ẩn."],
              ["Mang hàng ra bến gửi", "Đọc mã vận đơn cho nhân viên quầy. Hàng được cân lại và chốt cước."],
              ["Theo dõi hành trình", "Trạng thái cập nhật mỗi khi hàng lên xe, rời bến, tới bến nhận."],
              ["Người nhận ra bến lấy hàng", "Nhân viên gửi OTP tới SĐT người nhận; đọc mã là nhận được hàng."],
            ].map(([t, d], i) => (
              <div key={t} style={{ display: "flex", gap: 12, marginBottom: 14 }}>
                <div className="step-num">{i + 1}</div>
                <div><b>{t}</b><div style={{ color: "var(--muted)" }}>{d}</div></div>
              </div>
            ))}
            <Button type="primary" size="large" block onClick={() => navigate("/dat-hang")}>Tạo đơn ngay</Button>
          </div>
        </div>
      </section>
      <StationList />
    </>
  );
}

function QuoteCard() {
  const { stations, routes, loading, error } = useCatalog();
  const [form] = Form.useForm();
  const values = Form.useWatch([], form) ?? {};
  const [quote, setQuote] = useState(null);
  const [err, setErr] = useState(null);
  const route = findRoute(routes, values.from, values.to);

  useEffect(() => {
    setQuote(null);
    setErr(null);
    if (!route || !values.weightKg) return undefined;
    const t = setTimeout(() => {
      publicApi
        .quote({ routeId: route.id, weightGrams: Math.round(values.weightKg * 1000), serviceLevel: values.serviceLevel, codAmountVnd: values.cod || 0 })
        .then(setQuote)
        .catch((e) => setErr(e.message));
    }, 300);
    return () => clearTimeout(t);
  }, [route?.id, values.weightKg, values.serviceLevel, values.cod]);

  return (
    <div className="card">
      <h2 style={{ marginTop: 0 }}>Tính cước</h2>
      {error && <Alert type="error" message={error} style={{ marginBottom: 12 }} />}
      <Spin spinning={loading}>
        <Form form={form} layout="vertical" initialValues={{ weightKg: 1, serviceLevel: "EXPRESS" }} onValuesChange={(c) => c.from && form.setFieldValue("to", undefined)}>
          <div className="grid3" style={{ gridTemplateColumns: "repeat(2, minmax(0,1fr))" }}>
            <Form.Item name="from" label="Bến gửi"><Select placeholder="Chọn bến" options={originStations(routes, stations).map((s) => ({ value: s.id, label: stationLabel(s) }))} /></Form.Item>
            <Form.Item name="to" label="Bến nhận"><Select placeholder={values.from ? "Chọn bến" : "Chọn bến gửi trước"} disabled={!values.from} options={destinationsFrom(routes, stations, values.from).map((s) => ({ value: s.id, label: stationLabel(s) }))} /></Form.Item>
            <Form.Item name="weightKg" label="Cân nặng (kg)"><InputNumber min={0.1} max={1000} step={0.5} style={{ width: "100%" }} /></Form.Item>
            <Form.Item name="cod" label="Thu hộ COD (đ)"><InputNumber min={0} step={10000} style={{ width: "100%" }} formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ".")} parser={(v) => v?.replace(/\./g, "")} /></Form.Item>
          </div>
          <Form.Item name="serviceLevel" label="Dịch vụ">
            <Radio.Group optionType="button" buttonStyle="solid" options={[{ value: "EXPRESS", label: "Hỏa tốc" }, { value: "STANDARD", label: "Tiêu chuẩn" }]} />
          </Form.Item>
        </Form>
      </Spin>
      {err && <Alert type="warning" message={err} />}
      {quote ? (
        <>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 12, flexWrap: "wrap" }}>
            <span style={{ color: "var(--muted)" }}>Cước dự kiến{route ? ` · ${(route.estimatedDurationMinutes / 60).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giờ` : ""}</span>
            <span className="price-big">{vnd(quote.totalVnd)}</span>
          </div>
          <QuoteBreakdown quote={quote} />
          <div style={{ fontSize: 13, color: "var(--muted)", marginTop: 8 }}>Cước chính thức chốt khi bến gửi cân lại hàng.</div>
        </>
      ) : (
        !err && <div style={{ color: "var(--muted)" }}>Chọn bến gửi, bến nhận để xem cước.</div>
      )}
    </div>
  );
}

function StationList() {
  const { stations } = useCatalog();
  if (!stations.length) return null;
  return (
    <section className="wrap section">
      <h2>Mạng lưới bến</h2>
      <div className="grid3">
        {stations.map((s) => (
          <div key={s.id} className="card">
            <b>{s.name}</b>
            <div style={{ color: "var(--muted)", fontSize: 14 }}>{s.address}</div>
            {s.phone && <div style={{ fontSize: 14, marginTop: 4 }}>☎ {s.phone}</div>}
          </div>
        ))}
      </div>
    </section>
  );
}
