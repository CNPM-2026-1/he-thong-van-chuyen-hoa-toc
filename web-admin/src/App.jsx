import { useEffect, useState } from "react";
import Login from "./Login";
import Dashboard from "./Dashboard";
import { logoutApi } from "./api";

// STAFF dùng web-admin để tiếp nhận hàng, quét phiếu kê và trả hàng tại quầy
const ALLOWED_ROLES = ["ADMIN", "MANAGER", "STAFF"];

export default function App() {
  const [user, setUser] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("user"));
      return saved && ALLOWED_ROLES.includes(saved.role) ? saved : null;
    } catch {
      return null;
    }
  });

  // api.js phát sự kiện này khi refresh token hết hạn/bị thu hồi
  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  function handleLogin(userData) {
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  }

  async function handleLogout() {
    await logoutApi();
    setUser(null);
  }

  if (!user) return <Login onLogin={handleLogin} />;
  return <Dashboard user={user} onLogout={handleLogout} />;
}
