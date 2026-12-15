import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { Button, ConfigProvider, Tooltip, theme as antdTheme } from "antd";
import { MoonOutlined, SunOutlined } from "@ant-design/icons";

/**
 * Giao diện sáng / tối.
 * - Lần đầu: theo cài đặt hệ thống (prefers-color-scheme).
 * - Khi người dùng bấm nút: lưu lựa chọn vào localStorage và dùng lại ở lần sau.
 * - Gắn data-theme="light|dark" lên <html> để CSS tự đổi màu.
 */
const STORAGE_KEY = "theme-mode";
const ThemeContext = createContext({ mode: "light", toggle: () => {} });

function savedMode() {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "light" || v === "dark" ? v : null;
  } catch {
    return null;
  }
}

function systemMode() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export function ThemeProvider({ token, darkToken, children, ...configProps }) {
  const [mode, setMode] = useState(() => savedMode() ?? systemMode());

  useEffect(() => {
    document.documentElement.dataset.theme = mode;
    document.documentElement.style.colorScheme = mode;
  }, [mode]);

  // Chưa chọn thủ công thì đi theo hệ thống khi hệ thống đổi
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-color-scheme: dark)");
    if (!mq) return undefined;
    const onChange = (e) => { if (!savedMode()) setMode(e.matches ? "dark" : "light"); };
    mq.addEventListener?.("change", onChange);
    return () => mq.removeEventListener?.("change", onChange);
  }, []);

  const toggle = useCallback(() => {
    setMode((m) => {
      const next = m === "dark" ? "light" : "dark";
      try { localStorage.setItem(STORAGE_KEY, next); } catch { /* bỏ qua khi trình duyệt chặn storage */ }
      return next;
    });
  }, []);

  const value = useMemo(() => ({ mode, toggle }), [mode, toggle]);
  const isDark = mode === "dark";

  return (
    <ThemeContext.Provider value={value}>
      <ConfigProvider
        {...configProps}
        theme={{
          algorithm: isDark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
          token: isDark ? { ...token, ...darkToken } : token,
        }}
      >
        {children}
      </ConfigProvider>
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);

/** Nút chuyển sáng / tối */
export function ThemeToggle(props) {
  const { mode, toggle } = useTheme();
  const isDark = mode === "dark";
  const label = isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
  return (
    <Tooltip title={label}>
      <Button
        shape="circle"
        icon={isDark ? <SunOutlined /> : <MoonOutlined />}
        onClick={toggle}
        aria-label={label}
        aria-pressed={isDark}
        {...props}
      />
    </Tooltip>
  );
}
