// API sự cố và tiền thu hộ (COD) cho quản lý / admin. Thao tác tạo mới gửi kèm Idempotency-Key.
import api, { call, newIdempotencyKey, USE_MOCK } from '../api';

const withKey = () => ({ headers: { 'Idempotency-Key': newIdempotencyKey() } });
const needBackend = () =>
  Promise.reject(Object.assign(new Error('Chức năng này cần kết nối backend (VITE_USE_MOCK=false)'), { code: 'MOCK' }));
const clean = (params) => Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''));
const empty = (page) => Promise.resolve({ items: [], page, total: 0 });

export const incidentsApi = {
  list: ({ page, pageSize, q, status, type, severity }) =>
    USE_MOCK ? empty(page) : call(api.get('/incidents', { params: clean({ page, pageSize, search: q, status, type, severity }) })),
  create: (body) => (USE_MOCK ? needBackend() : call(api.post('/incidents', body, withKey()))),
  update: (id, body) => (USE_MOCK ? needBackend() : call(api.patch(`/incidents/${id}`, body))),
};

export const codApi = {
  transactions: ({ page, pageSize, q, status, tripId }) =>
    USE_MOCK ? empty(page) : call(api.get('/cod/transactions', { params: clean({ page, pageSize, search: q, status, tripId }) })),
  reconciliations: ({ page, pageSize, tripId, status }) =>
    USE_MOCK ? empty(page) : call(api.get('/cod/reconciliations', { params: clean({ page, pageSize, tripId, status }) })),
  reconcile: (body) => (USE_MOCK ? needBackend() : call(api.post('/cod/reconciliations', body, withKey()))),
};
