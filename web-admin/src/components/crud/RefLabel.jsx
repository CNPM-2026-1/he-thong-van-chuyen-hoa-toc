import { useEffect, useState } from 'react';
import { crudApi } from '../../services/crudApi';

// Backend chỉ trả về khóa ngoại (originStationId, routeId...). Component này nạp danh mục
// liên quan một lần (cache dùng chung cho cả trang) rồi hiển thị nhãn thay cho UUID.
const cache = new Map();

export function loadLookup(resource) {
  if (!cache.has(resource)) {
    const p = crudApi
      .list(resource, { page: 1, pageSize: 100 })
      .then((res) => new Map(res.items.map((i) => [i.id, i])))
      .catch((e) => {
        cache.delete(resource);
        throw e;
      });
    cache.set(resource, p);
  }
  return cache.get(resource);
}

export const invalidateLookup = (resource) => cache.delete(resource);

export default function RefLabel({ resource, id, render }) {
  const [row, setRow] = useState(null);
  useEffect(() => {
    let alive = true;
    if (id == null) return undefined;
    loadLookup(resource)
      .then((map) => alive && setRow(map.get(id) ?? null))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [resource, id]);
  if (id == null) return '—';
  return row ? render(row) : <span style={{ color: '#999' }}>…</span>;
}
