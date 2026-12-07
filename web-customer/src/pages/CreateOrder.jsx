import { useEffect, useState } from "react";
import { Alert, Button, Divider, Form, Input, InputNumber, Radio, Result, Select, Spin } from "antd";
import QuoteBreakdown from "../components/QuoteBreakdown";
import { useAuth } from "../auth";
import { orderApi, publicApi } from "../api";
import { destinationsFrom, findRoute, originStations, stationLabel, useCatalog } from "../catalog";
import { navigate } from "../router";
import { vnd } from "../status";

const PHONE = { pattern: /^(0|\+84)\d{9,10}$/, message: "Số điện thoại gồm 10 số, bắt đầu bằng 0" };
const money = { formatter: (v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, "."), parser: (v) => v?.replace(/\./g, "") };

export default function CreateOrder() {
  const { user } = useAuth();
  const { stations, routes, loading, error } = useCatalog();
  const [form] = Form.useForm();
  const v = Form.useWatch([], form) ?? {};
  const [quote, setQuote] = useState(null);
  const [quoteErr, setQuoteErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const [created, setCreated] = useState(null);
  const route = findRoute(routes, v.originStationId, v.destinationStationId);
  const origin = stations.find((s) => s.id === v.originStationId);

  useEffect(() => {
    setQuote(null);
    setQuoteErr(null);
    if (!route || !v.weightKg) return undefined;
    const t = setTimeout(() => {
      publicApi
        .quote({ routeId: route.id, weightGrams: Math.round(v.weightKg * 1000), serviceLevel: v.serviceLevel, codAmountVnd: v.codAmountVnd || 0 })
        .then(setQuote)
        .catch((e) => setQuoteErr(e.message));
    }, 300);
    return () => clearTimeout(t);
  }, [route?.id, v.weightKg, v.serviceLevel, v.codAmountVnd]);

  const submit = async (vals) => {
    setSaving(true);
    try {
      const trim = (x) => (typeof x === "string" ? x.trim() || undefined : x);
      const order = await orderApi.create({
        senderName: trim(vals.senderName),
        senderPhone: trim(vals.senderPhone),
        senderAddress: trim(vals.senderAddress),
        recipientName: vals.recipientName.trim(),
        recipientPhone: vals.recipientPhone.trim(),
        recipientAddress: trim(vals.recipientAddress),
        originStationId: vals.originStationId,
        destinationStationId: vals.destinationStationId,
        description: vals.description.trim(),
        packageCount: vals.packageCount,
        weightGrams: Math.round(vals.weightKg * 1000),
        serviceLevel: vals.serviceLevel,
        codAmountVnd: vals.codAmountVnd || 0,
        note: trim(vals.note),
      });
      setCreated({ order, origin });
    } catch (e) {
      form.setFields([]);
      setQuoteErr(e.message);
    } finally {
      setSaving(false);
    }
  };

  if (created) {
    const { order, origin: o } = created;
    return (
      <div className="wrap page" style={{ maxWidth: 640 }}>
        <div className="card">
          <Result
            status="success"
            title="Đã tạo đơn"
            subTitle={<>Mã vận đơn <div className="code-badge">{order.trackingCode}</div></>}
            extra={[
              <Button type="primary" key="d" onClick={() => navigate(`/don-hang/${order.id}`)}>Xem đơn</Button>,
              <Button key="n" onClick={() => { setCreated(null); form.resetFields(); }}>Tạo đơn khác</Button>,
            ]}
          />
          <Alert
            type="info"
            showIcon
            message={`Mang hàng tới ${o?.name ?? "bến gửi"}`}
            description={<>{o?.address}{o?.phone ? ` · ☎ ${o.phone}` : ""}. Đọc mã vận đơn cho nhân viên quầy; hàng sẽ được cân lại và chốt cước (dự kiến {vnd(order.shippingFeeVnd)}).</>}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="wrap page">
      <h1>Gửi hàng</h1>
      <p className="sub">Điền thông tin, cước hiện ngay bên cạnh. Bạn mang hàng tới bến gửi sau khi tạo đơn.</p>
      {error && <Alert type="error" message={error} style={{ marginBottom: 16 }} />}
      <Spin spinning={loading}>
        <Form
          form={form}
          layout="vertical"
          requiredMark="optional"
          onFinish={submit}
          initialValues={{ senderName: user?.fullName, senderPhone: user?.phone, packageCount: 1, weightKg: 1, serviceLevel: "EXPRESS", codAmountVnd: 0 }}
          onValuesChange={(c) => c.originStationId && form.setFieldValue("destinationStationId", undefined)}
        >
          <div className="grid2">
            <div className="card">
              <Divider orientation="left" style={{ marginTop: 0 }}>Tuyến gửi</Divider>
              <div className="grid3" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
                <Form.Item name="originStationId" label="Bến gửi" rules={[{ required: true, message: "Chọn bến gửi" }]}>
                  <Select showSearch optionFilterProp="label" placeholder="Chọn bến" options={originStations(routes, stations).map((s) => ({ value: s.id, label: stationLabel(s) }))} />
                </Form.Item>
                <Form.Item name="destinationStationId" label="Bến nhận" rules={[{ required: true, message: "Chọn bến nhận" }]}>
                  <Select showSearch optionFilterProp="label" disabled={!v.originStationId} placeholder={v.originStationId ? "Chọn bến" : "Chọn bến gửi trước"} options={destinationsFrom(routes, stations, v.originStationId).map((s) => ({ value: s.id, label: stationLabel(s) }))} />
                </Form.Item>
              </div>

              <Divider orientation="left">Người gửi</Divider>
              <div className="grid3" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
                <Form.Item name="senderName" label="Họ tên" rules={[{ required: true, whitespace: true, message: "Nhập họ tên" }]}><Input maxLength={120} /></Form.Item>
                <Form.Item name="senderPhone" label="Số điện thoại" rules={[{ required: true, message: "Nhập SĐT" }, PHONE]}><Input inputMode="tel" /></Form.Item>
              </div>
              <Form.Item name="senderAddress" label="Địa chỉ"><Input maxLength={255} /></Form.Item>

              <Divider orientation="left">Người nhận</Divider>
              <div className="grid3" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
                <Form.Item name="recipientName" label="Họ tên" rules={[{ required: true, whitespace: true, message: "Nhập họ tên người nhận" }]}><Input maxLength={120} /></Form.Item>
                <Form.Item name="recipientPhone" label="Số điện thoại" extra="Nhân viên bến nhận liên hệ số này khi hàng tới" rules={[{ required: true, message: "Nhập SĐT người nhận" }, PHONE]}><Input inputMode="tel" /></Form.Item>
              </div>
              <Form.Item name="recipientAddress" label="Địa chỉ"><Input maxLength={255} /></Form.Item>

              <Divider orientation="left">Hàng hóa</Divider>
              <Form.Item name="description" label="Mô tả hàng" rules={[{ required: true, whitespace: true, message: "Mô tả hàng hóa" }]}><Input maxLength={500} placeholder="Ví dụ: tài liệu, linh kiện điện tử" /></Form.Item>
              <div className="grid3">
                <Form.Item name="packageCount" label="Số kiện" rules={[{ required: true }]}><InputNumber min={1} max={50} style={{ width: "100%" }} /></Form.Item>
                <Form.Item name="weightKg" label="Tổng cân nặng (kg)" rules={[{ required: true, message: "Nhập cân nặng" }]}><InputNumber min={0.1} max={1000} step={0.5} style={{ width: "100%" }} /></Form.Item>
                <Form.Item name="codAmountVnd" label="Thu hộ COD (đ)"><InputNumber min={0} step={10000} style={{ width: "100%" }} {...money} /></Form.Item>
              </div>
              <Form.Item name="serviceLevel" label="Dịch vụ">
                <Radio.Group optionType="button" buttonStyle="solid" options={[{ value: "EXPRESS", label: "Hỏa tốc" }, { value: "STANDARD", label: "Tiêu chuẩn" }]} />
              </Form.Item>
              <Form.Item name="note" label="Ghi chú"><Input.TextArea rows={2} maxLength={500} /></Form.Item>
            </div>

            <div className="card sticky">
              <div style={{ color: "var(--muted)" }}>Cước dự kiến</div>
              <div className="price-big">{quote ? vnd(quote.totalVnd) : "—"}</div>
              {quote ? <QuoteBreakdown quote={quote} /> : <p style={{ color: "var(--muted)" }}>Chọn bến gửi, bến nhận và cân nặng.</p>}
              {route && <p style={{ color: "var(--muted)", fontSize: 14 }}>Tuyến {route.name} · khoảng {(route.estimatedDurationMinutes / 60).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} giờ</p>}
              {quoteErr && <Alert type="error" message={quoteErr} style={{ margin: "12px 0" }} />}
              <Button type="primary" htmlType="submit" size="large" block loading={saving} style={{ marginTop: 12 }}>Tạo đơn</Button>
              <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 0, marginTop: 8 }}>Cước chính thức chốt khi bến gửi cân lại hàng. Có thể hủy đơn trước khi mang hàng ra bến.</p>
            </div>
          </div>
        </Form>
      </Spin>
    </div>
  );
}
