import axios from "axios";

export const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api/v1",
  timeout: 10000,
  headers: { "Content-Type": "application/json" }
});

// Tự động thêm access token vào request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("accessToken");
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Access token sống 15 phút: khi gặp 401 thì dùng refresh token lấy cặp token mới
// (mỗi refresh token chỉ dùng được 1 lần nên các request đồng thời phải chờ chung 1 lần refresh).
let refreshing = null;

async function refreshTokens() {
  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) throw new Error("NO_REFRESH_TOKEN");
  const { data } = await axios.post(`${api.defaults.baseURL}/auth/refresh`, { refreshToken });
  localStorage.setItem("accessToken", data.accessToken);
  localStorage.setItem("refreshToken", data.refreshToken);
  return data.accessToken;
}

api.interceptors.response.use(
  (res) => res,
  async (error) => {
    const original = error.config;
    const isAuthCall = original?.url?.startsWith("/auth/");
    if (error.response?.status === 401 && original && !original._retry && !isAuthCall) {
      original._retry = true;
      try {
        refreshing = refreshing || refreshTokens().finally(() => (refreshing = null));
        const token = await refreshing;
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      } catch {
        clearSession();
        window.dispatchEvent(new Event("auth:logout"));
      }
    }
    return Promise.reject(error);
  }
);

export function clearSession() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
}

/** UUID cho header Idempotency-Key (bắt buộc với các thao tác ghi quan trọng). */
export const newIdempotencyKey = () =>
  crypto.randomUUID?.() ??
  "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (c / 4)))).toString(16)
  );

/** Gọi API và chuẩn hóa lỗi theo hợp đồng chung { code, message }. */
export async function call(promise) {
  try {
    const res = await promise;
    return res.data;
  } catch (e) {
    const data = e.response?.data;
    throw Object.assign(new Error(data?.message || e.message || "Có lỗi xảy ra"), { code: data?.code });
  }
}

// Đăng nhập bằng email hoặc số điện thoại
export async function loginApi(identifier, password) {
  if (USE_MOCK) {
    const accounts = [
      { email: "admin@example.com", role: "ADMIN", fullName: "Quản trị viên" },
      { email: "manager@example.com", role: "MANAGER", fullName: "Quản lý" },
      { email: "staff@example.com", role: "STAFF", fullName: "Nhân viên bến" }
    ];
    const account = accounts.find((a) => a.email === identifier);
    if (!account || password !== "Password123!") {
      throw new Error("Email hoặc mật khẩu không chính xác");
    }
    return { accessToken: "mock-access-token", refreshToken: "mock-refresh-token", user: account };
  }

  return call(api.post("/auth/login", { identifier, password }));
}

export async function logoutApi() {
  const refreshToken = localStorage.getItem("refreshToken");
  if (!USE_MOCK && refreshToken) {
    await api.post("/auth/logout", { refreshToken }).catch(() => {});
  }
  clearSession();
}

export default api;
