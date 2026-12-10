// API giả lập trong bộ nhớ: cùng giao diện với crudApi thật, trả về { items, page, total }
import { seed } from './seed';

const db = structuredClone(seed);
const wait = (ms = 250) => new Promise((r) => setTimeout(r, ms));

// Trường không được trùng (giống ràng buộc unique ở backend)
const UNIQUE = {
  stations: { field: 'code', message: 'Mã bến đã tồn tại' },
  routes: { field: 'code', message: 'Mã tuyến đã tồn tại' },
  vehicles: { field: 'plateNumber', message: 'Biển số đã tồn tại' },
  drivers: { field: 'licenseNumber', message: 'Số GPLX đã tồn tại' },
  };

const norm = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').toLowerCase();
const live = (resource) => db[resource].filter((r) => !r.deletedAt);

function assertUnique(resource, values, selfId) {
  const rule = UNIQUE[resource];
  if (!rule) return;
  const dup = live(resource).some((r) => r.id !== selfId && norm(r[rule.field]) === norm(values[rule.field]));
  if (dup) throw Object.assign(new Error(rule.message), { code: 'DUPLICATE' });
}

export const mockApi = {
  async list(resource, { page = 1, pageSize = 10, q = '', filters = {} } = {}) {
    await wait();
    const keyword = norm(q).trim();
    const rows = live(resource)
      .filter((r) => Object.entries(filters).every(([k, v]) => v === undefined || r[k] === v))
      .filter((r) => !keyword || norm(JSON.stringify(Object.values(r))).includes(keyword));
    const start = (page - 1) * pageSize;
    return { items: rows.slice(start, start + pageSize), page, total: rows.length };
  },

  async create(resource, values) {
    await wait();
    assertUnique(resource, values);
    const row = { id: crypto.randomUUID(), isActive: true, ...values };
    db[resource].push(row);
    return row;
  },

  async update(resource, id, values) {
    await wait();
    const row = live(resource).find((r) => r.id === id);
    if (!row) throw Object.assign(new Error('Không tìm thấy bản ghi'), { code: 'NOT_FOUND' });
    assertUnique(resource, { ...row, ...values }, id);
    Object.assign(row, values);
    return row;
  },

  async action(resource, id, _subPath, body) {
    return this.update(resource, id, body);
  },

  // Xóa mềm
  async remove(resource, id) {
    await wait();
    const row = live(resource).find((r) => r.id === id);
    if (!row) throw Object.assign(new Error('Không tìm thấy bản ghi'), { code: 'NOT_FOUND' });
    row.deletedAt = new Date().toISOString();
    return null;
  },
};
