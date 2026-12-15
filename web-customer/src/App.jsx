import { useEffect, useState } from "react";
import { App as AntApp } from "antd";
import Layout, { RequireLogin } from "./components/Layout";
import { useAuth } from "./auth";
import { connectRealtime, notificationApi } from "./api";
import { match, useRoute } from "./router";
import Home from "./pages/Home";
import TrackPage from "./pages/TrackPage";
import { LoginPage, RegisterPage } from "./pages/AuthPages";
import CreateOrder from "./pages/CreateOrder";
import MyOrders from "./pages/MyOrders";
import OrderDetail from "./pages/OrderDetail";
import Notifications from "./pages/Notifications";
import SupportContact, { SupportFooterLine } from "./components/SupportContact";

export default function App() {
  const path = useRoute();
  const { user } = useAuth();
  const { notification } = AntApp.useApp();
  const [unread, setUnread] = useState(0);
  const [socket, setSocket] = useState(null);

  // Đếm thông báo chưa đọc + nhận thông báo mới qua realtime
  useEffect(() => {
    if (!user) {
      setUnread(0);
      return undefined;
    }
    notificationApi.list({ pageSize: 1, unreadOnly: true }).then((r) => setUnread(r.total)).catch(() => {});
    const s = connectRealtime();
    setSocket(s);
    s?.on("notification:new", (evt) => {
      setUnread((n) => n + 1);
      notification.info({ message: evt.data?.title, description: evt.data?.body, placement: "bottomRight" });
    });
    return () => s?.disconnect();
  }, [user, notification]);

  let page;
  let m;
  if (path === "/") page = <Home />;
  else if ((m = match("/tra-cuu/:code", path))) page = <TrackPage code={m.code} />;
  else if (path.startsWith("/dang-nhap")) page = <LoginPage />;
  else if (path.startsWith("/dang-ky")) page = <RegisterPage />;
  else if (path === "/dat-hang") page = <RequireLogin path={path}><CreateOrder /></RequireLogin>;
  else if (path === "/don-hang") page = <RequireLogin path={path}><MyOrders /></RequireLogin>;
  else if ((m = match("/don-hang/:id", path))) page = <RequireLogin path={path}><OrderDetail id={m.id} socket={socket} /></RequireLogin>;
  else if (path === "/thong-bao") page = <RequireLogin path={path}><Notifications onRead={() => setUnread((n) => Math.max(0, n - 1))} onReadAll={() => setUnread(0)} /></RequireLogin>;
  else page = <div className="wrap page"><h1>Không tìm thấy trang</h1><a href="#/">Về trang chủ</a></div>;

  return (
    <Layout path={path} unread={unread}>
      {page}
      <footer className="wrap footer">Hỏa Tốc – gửi hàng nhanh giữa các bến xe. Đồ án môn Công nghệ phần mềm.<SupportFooterLine /></footer>
      <SupportContact />
    </Layout>
  );
}
