import { createContext, useContext, useEffect, useState } from "react";
import { authApi, clearSession, saveTokens } from "./api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("c_user"));
    } catch {
      return null;
    }
  });

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener("auth:logout", onLogout);
    return () => window.removeEventListener("auth:logout", onLogout);
  }, []);

  const login = async (identifier, password) => {
    const res = await authApi.login(identifier, password);
    if (res.user.role !== "CUSTOMER") {
      // Tài khoản nội bộ không dùng web khách; không giữ token của họ ở đây
      throw new Error("Đây là tài khoản nhân viên/quản lý. Vui lòng đăng nhập ở trang quản trị.");
    }
    saveTokens(res);
    localStorage.setItem("c_user", JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    await authApi.logout();
    clearSession();
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
