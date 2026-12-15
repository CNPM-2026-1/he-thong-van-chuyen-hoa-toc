import { useState } from "react";
import { Layout, Menu, Typography, Button, Space } from "antd";
import { DashboardOutlined, LogoutOutlined, ContainerOutlined, CarOutlined, TeamOutlined, WarningOutlined, DollarOutlined } from "@ant-design/icons";

import { catalogPages, catalogMenuItems } from "./pages/catalog";
import OrdersPage from "./pages/orders/OrdersPage";
import TripsPage from "./pages/trips/TripsPage";
import AccountsPage, { ROLES } from "./pages/accounts/AccountsPage";
import IncidentsPage from "./pages/incidents/IncidentsPage";
import CodPage from "./pages/cod/CodPage";
import DashboardHome from "./pages/DashboardHome";
import { ThemeToggle } from "./theme";

const { Header, Sider, Content } = Layout;
const { Title, Text } = Typography;

export default function Dashboard({ user, onLogout }) {
  const [selectedKey, setSelectedKey] = useState("dashboard");

  const isManager = ["MANAGER", "ADMIN"].includes(user.role);
  const menuItems = [
    { key: "dashboard", icon: <DashboardOutlined />, label: isManager ? "Dashboard" : "Trang chủ" },
    {
      type: "group",
      label: "Vận hành",
      children: [
        { key: "orders", icon: <ContainerOutlined />, label: "Quản lý đơn hàng" },
        { key: "trips", icon: <CarOutlined />, label: "Chuyến xe" },
        // Sự cố và COD chỉ dành cho quản lý / admin (QT-13, QT-14)
        ...(isManager
          ? [
              { key: "incidents", icon: <WarningOutlined />, label: "Sự cố" },
              { key: "cod", icon: <DollarOutlined />, label: "Tiền thu hộ (COD)" }
            ]
          : [])
      ]
    },
    // Danh mục và tài khoản chỉ dành cho quản lý
    ...(isManager
      ? [
          { type: "group", label: "Danh mục", children: catalogMenuItems },
          { type: "group", label: "Hệ thống", children: [{ key: "accounts", icon: <TeamOutlined />, label: "Quản lý tài khoản" }] }
        ]
      : [])
  ];

  let page;
  if (selectedKey === "orders") page = <OrdersPage user={user} />;
  else if (selectedKey === "trips") page = <TripsPage user={user} />;
  else if (isManager && selectedKey === "incidents") page = <IncidentsPage />;
  else if (isManager && selectedKey === "cod") page = <CodPage />;
  else if (isManager && selectedKey === "accounts") page = <AccountsPage user={user} />;
  else if (isManager && catalogPages[selectedKey]) page = catalogPages[selectedKey].element;
  else page = <DashboardHome user={user} />;

  return (
    <Layout className="admin-layout">
      <Sider width={230} theme="light" breakpoint="lg" collapsedWidth={0}>
        <div className="sidebar-title">
          <Title level={4}>WEB ADMIN</Title>
        </div>
        <Menu mode="inline" selectedKeys={[selectedKey]} onClick={({ key }) => setSelectedKey(key)} items={menuItems} />
      </Sider>

      <Layout>
        <Header className="admin-header">
          <Title level={4}>Hệ thống vận chuyển hỏa tốc</Title>
          <Space>
            <Text>{user.fullName}</Text>
            <Text type="secondary">({ROLES[user.role]?.label ?? user.role})</Text>
            <ThemeToggle />
            <Button icon={<LogoutOutlined />} onClick={onLogout}>Đăng xuất</Button>
          </Space>
        </Header>
        <Content className="dashboard-content">{page}</Content>
      </Layout>
    </Layout>
  );
}
