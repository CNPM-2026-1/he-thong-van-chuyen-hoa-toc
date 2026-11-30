// Gọi API đơn hàng / thống kê. Các thao tác ghi gửi kèm Idempotency-Key (bắt buộc ở backend).
import api, { call, newIdempotencyKey, USE_MOCK } from '../api';

const withKey = () => ({ headers: { 'Idempotency-Key': newIdempotencyKey() } });
const mockOnly = () =>
  Promise.reject(Object.assign(new Error('Chức năng này cần kết nối backend (VITE_USE_MOCK=false)'), { code: 'MOCK' }));

export const ordersApi = {
  list: ({ page, pageSize, q, status, routeId }) =>
    USE_MOCK
      ? Promise.resolve({ items: [], page, total: 0 })
      : call(
          api.get('/orders', {
            params: { page, pageSize, search: q || undefined, status: status || undefined, routeId: routeId || undefined },
          }),
        ),
  get: (id) => (USE_MOCK ? mockOnly() : call(api.get(`/orders/${id}`))),
  tracking: (id) => (USE_MOCK ? mockOnly() : call(api.get(`/orders/${id}/tracking`))),
  receive: (id, body) => (USE_MOCK ? mockOnly() : call(api.post(`/orders/${id}/receipt`, body, withKey()))),
  cancel: (id, reason) => (USE_MOCK ? mockOnly() : call(api.post(`/orders/${id}/cancel`, { reason }, withKey()))),
};

export const statisticsApi = {
  overview: (from, to) =>
    USE_MOCK
      ? Promise.resolve({ totalOrders: 0, ordersInTransit: 0, deliveredOrders: 0, returnedOrders: 0, returnsInProgress: 0, totalCodVnd: 0, openIncidents: 0 })
      : call(api.get('/statistics/overview', { params: { from, to } })),
};
