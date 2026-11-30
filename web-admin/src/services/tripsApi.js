// API chuyến xe, manifest và vị trí xe. Thao tác tạo chuyến / thêm đơn vào manifest cần Idempotency-Key.
import api, { call, newIdempotencyKey, USE_MOCK } from '../api';

const withKey = () => ({ headers: { 'Idempotency-Key': newIdempotencyKey() } });
const needBackend = () =>
  Promise.reject(Object.assign(new Error('Chức năng này cần kết nối backend (VITE_USE_MOCK=false)'), { code: 'MOCK' }));

export const tripsApi = {
  list: ({ page, pageSize, q }) =>
    USE_MOCK ? Promise.resolve({ items: [], page, total: 0 }) : call(api.get('/trips', { params: { page, pageSize, search: q || undefined } })),
  create: (body) => (USE_MOCK ? needBackend() : call(api.post('/trips', body, withKey()))),
  setStatus: (id, status, note) =>
    USE_MOCK ? needBackend() : call(api.patch(`/trips/${id}/status`, { status, ...(note ? { note } : {}) })),
  manifest: (id) => (USE_MOCK ? needBackend() : call(api.get(`/trips/${id}/manifest`))),
  addOrder: (id, orderId) => (USE_MOCK ? needBackend() : call(api.post(`/trips/${id}/manifest/items`, { orderId }, withKey()))),
  setItemStatus: (itemId, status, note) =>
    USE_MOCK ? needBackend() : call(api.patch(`/manifest/items/${itemId}`, { status, ...(note ? { note } : {}) })),
  latestLocation: (id) => (USE_MOCK ? needBackend() : call(api.get(`/trips/${id}/locations/latest`))),
};
