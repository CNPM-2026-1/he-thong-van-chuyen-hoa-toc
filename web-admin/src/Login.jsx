
import React from "react";
import { Button, Card, Form, Input, Typography, message } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";
import { loginApi } from "./api";
import { ThemeToggle } from "./theme";

const { Title, Text } = Typography;

export default function Login({ onLogin }) {
  const [loading, setLoading] = React.useState(false);

  async function handleLogin(values) {
    try {
      setLoading(true);

      const result = await loginApi(values.identifier.trim(), values.password);

      if (!["ADMIN", "MANAGER", "STAFF"].includes(result.user?.role)) {
        throw new Error("Trang này dành cho nhân viên bến và quản lý. Khách hàng vui lòng dùng web đặt hàng.");
      }

      localStorage.setItem("accessToken", result.accessToken);
      localStorage.setItem("refreshToken", result.refreshToken);
      onLogin(result.user);

      message.success("Đăng nhập thành công");
    } catch (error) {
      message.error(error.message || "Đăng nhập thất bại");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <ThemeToggle className="login-theme-toggle" />
      <Card className="login-card">
        <div className="login-heading">
          <Title level={3}>WEB ADMIN</Title>
          <Text type="secondary">
            Hệ thống quản lý vận chuyển
          </Text>
        </div>

        <Form layout="vertical" onFinish={handleLogin}>
          <Form.Item
            label="Email hoặc số điện thoại"
            name="identifier"
            rules={[{ required: true, message: "Vui lòng nhập email hoặc số điện thoại" }]}
          >
            <Input
              size="large"
              prefix={<UserOutlined />}
              placeholder="admin@example.com"
            />
          </Form.Item>

          <Form.Item
            label="Mật khẩu"
            name="password"
            rules={[
              { required: true, message: "Vui lòng nhập mật khẩu" }
            ]}
          >
            <Input.Password
              size="large"
              prefix={<LockOutlined />}
              placeholder="Nhập mật khẩu"
            />
          </Form.Item>

          <Button
            type="primary"
            htmlType="submit"
            size="large"
            block
            loading={loading}
          >
            Đăng nhập
          </Button>
        </Form>

        <div className="demo-account">
          <Text type="secondary">Tài khoản chạy thử:</Text>
          <p>ADMIN: admin@example.com / Password123!</p>
          <p>MANAGER: manager@example.com / Password123!</p>
          <p>STAFF: staff@example.com / Password123!</p>
        </div>
      </Card>
    </div>
  );
}


