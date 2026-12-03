// Lớp gọi API cho các trang danh mục (TV4).
// Dùng axios instance chung (src/api.js): tự gắn token, tự refresh, baseURL lấy từ VITE_API_BASE_URL.
// Chỉ dùng dữ liệu giả khi VITE_USE_MOCK=true.
import api, { call, USE_MOCK } from '../api';
import { mockApi } from '../mock/mockApi';

const real = {
  // Backend nhận tham số tìm kiếm tên "search" (gửi field lạ sẽ bị 400)
  list: (resource, { page, pageSize, q, filters } = {}) =>
    call(api.get(`/${resource}`, { params: { page, pageSize, search: q || undefined, ...filters } })),
  create: (resource, values) => call(api.post(`/${resource}`, values)),
  update: (resource, id, values) => call(api.patch(`/${resource}/${id}`, values)),
  remove: (resource, id) => call(api.delete(`/${resource}/${id}`)),
  // Thao tác phụ, ví dụ PATCH /users/:id/status
  action: (resource, id, subPath, body) => call(api.patch(`/${resource}/${id}/${subPath}`, body)),
};

export const crudApi = USE_MOCK ? mockApi : real;
