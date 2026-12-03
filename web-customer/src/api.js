import axios from "axios";
import { io } from "socket.io-client";

export const API_BASE = import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api/v1";

const api = axios.create({ baseURL: API_BASE, timeout: 10000, headers: { "Content-Type": "application/json" } });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("c_accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Access token sống 15 phút: gặp 401 thì refresh 1 lần (các request đồng thời chờ chung)
let refreshing = null;
async function refreshTokens() {
  const refreshToken = localStorage.getItem("c_refreshToken");
  if (!refreshToken) throw new Error("NO_REFRESH_TOKEN");
  const { data } = await axios.post(`${API_BASE}/auth/refresh`, { refreshToken });
  saveTokens(data);
  return data.accessToken;
}
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isAuthCall = original?.url?.startsWith("/auth/");
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall && localStorage.getItem("c_refreshToken")) {
      original._retry = true;
      try {
        refreshing = refreshing || refreshTokens().finally(() => (refreshing = null));
        original.headers.Authorization = `Bearer ${await refreshing}`;
        return api(original);
      } catch {
        clearSession();
        window.dispatchEvent(new Event("auth:logout"));
      }
    }
    return Promise.reject(error);
  }
);

export function saveTokens({ accessToken, refreshToken }) {
  localStorage.setItem("c_accessToken", accessToken);
  if (refreshToken) localStorage.setItem("c_refreshToken", refreshToken);
}
export function clearSession() {
  ["c_accessToken", "c_refreshToken", "c_user"].forEach((k) => localStorage.removeItem(k));
}

const newKey = () => crypto.randomUUID?.() ?? `${Date.now().toString(16)}-0000-4000-8000-${Math.random().toString(16).slice(2, 14).padEnd(12, "0")}`;
const withKey = () => ({ headers: { "Idempotency-Key": newKey() } });

/** Chuẩn hóa lỗi theo hợp đồng { code, message } */
async function call(promise) {
  try {
    return (await promise).data;
  } catch (e) {
    const data = e.response?.data;
    throw Object.assign(new Error(data?.message || (e.code === "ERR_NETWORK" ? "Không kết nối được máy chủ" : e.message)), { code: data?.code, status: e.response?.status });
  }
}

export const authApi = {
  login: (identifier, password) => call(api.post("/auth/login", { identifier, password })),
  register: (body) => call(api.post("/auth/register", body)),
  logout: () => call(api.post("/auth/logout", { refreshToken: localStorage.getItem("c_refreshToken") })).catch(() => {}),
};

export const catalogApi = {
  stations: () => call(api.get("/stations", { params: { pageSize: 100, isActive: true } })),
  routes: () => call(api.get("/routes", { params: { pageSize: 100, isActive: true } })),
};

export const publicApi = {
  quote: (body) => call(api.post("/pricing/quotes", body)),
  track: (code) => call(api.get(`/public/tracking/${encodeURIComponent(code.trim())}`)),
};

export const orderApi = {
  list: ({ page = 1, pageSize = 10, status, search } = {}) =>
    call(api.get("/orders", { params: { page, pageSize, status: status || undefined, search: search || undefined } })),
  get: (id) => call(api.get(`/orders/${id}`)),
  tracking: (id) => call(api.get(`/orders/${id}/tracking`)),
  create: (body) => call(api.post("/orders", body, withKey())),
  cancel: (id, reason) => call(api.post(`/orders/${id}/cancel`, { reason }, withKey())),
};

export const notificationApi = {
  list: ({ page = 1, pageSize = 20, unreadOnly } = {}) =>
    call(api.get("/notifications", { params: { page, pageSize, unreadOnly: unreadOnly ? "true" : undefined } })),
  markRead: (id) => call(api.patch(`/notifications/${id}/read`)),
};

/** Kết nối realtime (Socket.IO) để nhận order:status_changed và notification:new */
export function connectRealtime() {
  const token = localStorage.getItem("c_accessToken");
  if (!token) return null;
  return io(new URL(API_BASE).origin, { auth: { token }, transports: ["websocket", "polling"] });
}

export default api;
