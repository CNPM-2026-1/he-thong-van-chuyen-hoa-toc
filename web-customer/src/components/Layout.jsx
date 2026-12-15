import { useEffect } from "react";
import { Badge, Button, Dropdown } from "antd";
import { BellOutlined, FileTextOutlined, HomeOutlined, LogoutOutlined, PlusCircleOutlined, UserOutlined } from "@ant-design/icons";
import { useAuth } from "../auth";
import { navigate } from "../router";
import { ThemeToggle } from "../theme";

const NAV = [
  { to: "/", label: "Trang chủ", icon: <HomeOutlined /> },
  { to: "/dat-hang", label: "Gửi hàng", icon: <PlusCircleOutlined /> },
  { to: "/don-hang", label: "Đơn của tôi", icon: <FileTextOutlined /> },
  { to: "/thong-bao", label: "Thông báo", icon: <BellOutlined /> },
];

export default function Layout({ path, unread, children }) {
  const { user, logout } = useAuth();
  const active = (to) => (to === "/" ? path === "/" : path.startsWith(to));

  return (
    <>
      <header className="topbar">
        <div className="wrap">
          <a className="brand" href="#/">
            <span className="brand-mark">⚡</span> Hỏa Tốc
          </a>
          <nav className="nav">
            {NAV.map((n) => (
              <a key={n.to} href={`#${n.to}`} className={active(n.to) ? "on" : ""}>
                {n.to === "/thong-bao" ? <Badge count={unread} size="small" offset={[8, -2]}>{n.label}</Badge> : n.label}
              </a>
            ))}
          </nav>
          <div className="top-actions">
            <ThemeToggle className="theme-toggle" />
            {user ? (
              <Dropdown
                menu={{
                  items: [
                    { key: "who", label: <b>{user.fullName}</b>, disabled: true },
                    { key: "phone", label: user.phone, disabled: true },
                    { type: "divider" },
                    { key: "logout", icon: <LogoutOutlined />, label: "Đăng xuất", onClick: async () => { await logout(); navigate("/"); } },
                  ],
                }}
              >
                <Button icon={<UserOutlined />}><span className="hide-sm">{user.fullName}</span></Button>
              </Dropdown>
            ) : (
              <>
                <Button type="text" onClick={() => navigate("/dang-nhap")}>Đăng nhập</Button>
                <Button type="primary" onClick={() => navigate("/dang-ky")}>Đăng ký</Button>
              </>
            )}
          </div>
        </div>
      </header>
      <main>{children}</main>
      <nav className="bottomnav">
        {NAV.map((n) => (
          <a key={n.to} href={`#${n.to}`} className={active(n.to) ? "on" : ""}>
            {n.to === "/thong-bao" ? <Badge count={unread} size="small">{n.icon}</Badge> : n.icon}
            {n.label}
          </a>
        ))}
      </nav>
    </>
  );
}

/** Bọc trang cần đăng nhập: chuyển tới trang đăng nhập, kèm đường dẫn để quay lại */
export function RequireLogin({ path, children }) {
  const { user } = useAuth();
  useEffect(() => {
    if (!user) navigate(`/dang-nhap?next=${encodeURIComponent(path)}`);
  }, [user, path]);
  return user ? children : null;
}
