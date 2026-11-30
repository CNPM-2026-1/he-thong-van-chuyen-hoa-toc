import { useEffect, useState } from "react";
import { catalogApi } from "./api";

// Nạp danh sách bến + tuyến đang hoạt động một lần, dùng chung cho mọi trang
let cache = null;
export function useCatalog() {
  const [data, setData] = useState({ stations: [], routes: [], loading: true, error: null });
  useEffect(() => {
    cache = cache || Promise.all([catalogApi.stations(), catalogApi.routes()]).catch((e) => { cache = null; throw e; });
    let alive = true;
    cache
      .then(([s, r]) => alive && setData({ stations: s.items.filter((x) => x.isActive), routes: r.items.filter((x) => x.isActive), loading: false, error: null }))
      .catch((e) => alive && setData((d) => ({ ...d, loading: false, error: e.message })));
    return () => { alive = false; };
  }, []);
  return data;
}

export const findRoute = (routes, from, to) => routes.find((r) => r.originStationId === from && r.destinationStationId === to);
export const stationLabel = (s) => `${s.name} (${s.province})`;
/** Bến đến có tuyến từ bến đi đã chọn */
export const destinationsFrom = (routes, stations, from) => {
  const ids = new Set(routes.filter((r) => r.originStationId === from).map((r) => r.destinationStationId));
  return stations.filter((s) => ids.has(s.id));
};
export const originStations = (routes, stations) => {
  const ids = new Set(routes.map((r) => r.originStationId));
  return stations.filter((s) => ids.has(s.id));
};
