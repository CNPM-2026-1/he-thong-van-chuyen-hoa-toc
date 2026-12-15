import { useEffect, useState } from "react";
import { Alert, Badge, Button, Empty, List, Skeleton } from "antd";
import { notificationApi } from "../api";
import { dt } from "../status";

export default function Notifications({ onRead, onReadAll }) {
  const [state, setState] = useState({ loading: true, items: [] });

  const load = () =>
    notificationApi
      .list({ pageSize: 50 })
      .then((r) => setState({ loading: false, items: r.items }))
      .catch((e) => setState({ loading: false, items: [], error: e.message }));
  useEffect(() => { load(); }, []);

  const open = async (n) => {
    if (!n.readAt) {
      await notificationApi.markRead(n.id).catch(() => {});
      onRead();
      setState((s) => ({ ...s, items: s.items.map((x) => (x.id === n.id ? { ...x, readAt: new Date().toISOString() } : x)) }));
    }
    if (n.orderId) window.location.hash = `/don-hang/${n.orderId}`;
  };
  const readAll = async () => {
    await Promise.all(state.items.filter((n) => !n.readAt).map((n) => notificationApi.markRead(n.id).catch(() => {})));
    onReadAll();
    load();
  };

  return (
    <div className="wrap page" style={{ maxWidth: 720 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 }}>
        <h1>Thông báo</h1>
        {state.items.some((n) => !n.readAt) && <Button onClick={readAll}>Đánh dấu đã đọc hết</Button>}
      </div>
      {state.error && <Alert type="error" message={state.error} />}
      {state.loading ? <Skeleton active /> : state.items.length === 0 ? (
        <div className="card"><Empty description="Chưa có thông báo" /></div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <List
            dataSource={state.items}
            renderItem={(n) => (
              <List.Item style={{ padding: "14px 20px", cursor: "pointer", background: n.readAt ? undefined : "var(--unread-bg)" }} onClick={() => open(n)}>
                <List.Item.Meta title={<>{!n.readAt && <Badge color="#d9381e" style={{ marginRight: 8 }} />}{n.title}</>} description={<>{n.body}<div style={{ fontSize: 12, marginTop: 4 }}>{dt(n.createdAt)}</div></>} />
              </List.Item>
            )}
          />
        </div>
      )}
    </div>
  );
}
