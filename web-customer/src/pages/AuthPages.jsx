import { useState } from "react";
import { Alert, Button, Form, Input } from "antd";
import { useAuth } from "../auth";
import { authApi } from "../api";
import { navigate } from "../router";

// Trang cần quay lại sau khi đăng nhập; bỏ qua nếu là chính trang đăng nhập/đăng ký
const nextPath = () => {
  const next = new URLSearchParams(window.location.hash.split("?")[1] || "").get("next");
  return next && next.startsWith("/") && !/^\/dang-(nhap|ky)/.test(next) ? next : "/don-hang";
};
const PHONE = { pattern: /^(0|\+84)\d{9,10}$/, message: "Số điện thoại gồm 10 số, bắt đầu bằng 0" };

export function LoginPage() {
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const submit = async (v) => {
    setBusy(true);
    setErr(null);
    try {
      await login(v.identifier.trim(), v.password);
      navigate(nextPath());
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="wrap page" style={{ maxWidth: 440 }}>
      <h1>Đăng nhập</h1>
      <p className="sub">Đăng nhập để tạo đơn và xem các đơn đã gửi.</p>
      <div className="card">
        {err && <Alert type="error" message={err} style={{ marginBottom: 16 }} />}
        <Form layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item name="identifier" label="Số điện thoại hoặc email" rules={[{ required: true, message: "Nhập số điện thoại hoặc email" }]}>
            <Input size="large" autoComplete="username" placeholder="0900000001" />
          </Form.Item>
          <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: "Nhập mật khẩu" }]}>
            <Input.Password size="large" autoComplete="current-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={busy}>Đăng nhập</Button>
        </Form>
        <p className="auth-switch" style={{ marginBottom: 0, marginTop: 16 }}>Chưa có tài khoản? <a href={`#/dang-ky?next=${encodeURIComponent(nextPath())}`}>Đăng ký</a></p>
        <p style={{ fontSize: 13, color: "var(--muted)", marginBottom: 0 }}>Tài khoản chạy thử: customer@example.com / Password123!</p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { login } = useAuth();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const submit = async (v) => {
    setBusy(true);
    setErr(null);
    try {
      await authApi.register({ fullName: v.fullName.trim(), phone: v.phone.trim(), password: v.password, ...(v.email ? { email: v.email.trim() } : {}) });
      await login(v.phone.trim(), v.password);
      navigate(nextPath());
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="wrap page" style={{ maxWidth: 440 }}>
      <h1>Tạo tài khoản</h1>
      <p className="sub">Miễn phí, chỉ cần số điện thoại.</p>
      <div className="card">
        {err && <Alert type="error" message={err} style={{ marginBottom: 16 }} />}
        <Form layout="vertical" onFinish={submit} requiredMark={false}>
          <Form.Item name="fullName" label="Họ tên" rules={[{ required: true, whitespace: true, message: "Nhập họ tên" }, { max: 100 }]}>
            <Input size="large" autoComplete="name" />
          </Form.Item>
          <Form.Item name="phone" label="Số điện thoại (dùng để đăng nhập)" rules={[{ required: true, message: "Nhập số điện thoại" }, PHONE]}>
            <Input size="large" inputMode="tel" autoComplete="tel" />
          </Form.Item>
          <Form.Item name="email" label="Email (không bắt buộc)" rules={[{ type: "email", message: "Email không hợp lệ" }]}>
            <Input size="large" autoComplete="email" />
          </Form.Item>
          <Form.Item name="password" label="Mật khẩu" rules={[{ required: true, message: "Nhập mật khẩu" }, { min: 8, message: "Tối thiểu 8 ký tự" }]}>
            <Input.Password size="large" autoComplete="new-password" />
          </Form.Item>
          <Form.Item name="confirm" label="Nhập lại mật khẩu" dependencies={["password"]} rules={[{ required: true, message: "Nhập lại mật khẩu" }, ({ getFieldValue }) => ({ validator: (_, v) => (!v || v === getFieldValue("password") ? Promise.resolve() : Promise.reject(new Error("Mật khẩu không khớp"))) })]}>
            <Input.Password size="large" autoComplete="new-password" />
          </Form.Item>
          <Button type="primary" htmlType="submit" size="large" block loading={busy}>Đăng ký</Button>
        </Form>
        <p className="auth-switch" style={{ marginBottom: 0, marginTop: 16 }}>Đã có tài khoản? <a href={`#/dang-nhap?next=${encodeURIComponent(nextPath())}`}>Đăng nhập</a></p>
      </div>
    </div>
  );
}
