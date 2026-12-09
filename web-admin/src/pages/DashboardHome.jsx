import { useEffect, useState } from 'react';
import { Alert, Card, Col, Row, Statistic, Typography } from 'antd';
import { formatVND } from '../components/crud';
import { statisticsApi } from '../services/ordersApi';

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function DashboardHome({ user }) {
  if (!['MANAGER', 'ADMIN'].includes(user.role)) return <StaffHome user={user} />;
  return <ManagerHome user={user} />;
}

// Nhân viên bến không có quyền xem thống kê: hiện hướng dẫn công việc tại quầy
function StaffHome({ user }) {
  const steps = [
    ['Nhận hàng gửi', 'Mở "Quản lý đơn hàng", lọc "Chờ gửi tại bến", bấm Tiếp nhận và nhập cân nặng thực tế.'],
    ['Xếp hàng lên xe', 'Mở "Chuyến xe" → Phiếu kê, bấm "Xếp lên xe" cho từng kiện khi đưa lên xe.'],
    ['Dỡ hàng ở bến nhận', 'Khi chuyến đã đến bến, mở Phiếu kê và bấm "Dỡ xuống" từng kiện.'],
    ['Trả hàng cho người nhận', 'Lọc "Chờ người nhận lấy", bấm Trả hàng → Bắt đầu trả hàng → giao kiện, nhập tên người nhận và số tiền COD đã thu.'],
  ];
  return (
    <>
      <Typography.Title level={3} style={{ marginTop: 0 }}>Xin chào, {user.fullName}</Typography.Title>
      <Typography.Text type="secondary">Công việc tại quầy bến</Typography.Text>
      <Row gutter={[16, 16]} className="stats-row">
        {steps.map(([title, text], i) => (
          <Col key={title} xs={24} sm={12} lg={6}>
            <Card title={`${i + 1}. ${title}`}>{text}</Card>
          </Col>
        ))}
      </Row>
    </>
  );
}

function ManagerHome({ user }) {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState(null);
  const now = new Date();
  const from = ymd(new Date(now.getFullYear(), now.getMonth(), 1));
  const to = ymd(now);

  useEffect(() => {
    statisticsApi.overview(from, to).then(setStats).catch((e) => setError(e.message));
  }, [from, to]);

  const cards = [
    ['Tổng đơn trong tháng', stats?.totalOrders],
    ['Đang vận chuyển', stats?.ordersInTransit],
    ['Người nhận đã lấy hàng', stats?.deliveredOrders],
    ['Đang hoàn / đã hoàn', stats && `${stats.returnsInProgress} / ${stats.returnedOrders}`],
    ['Sự cố đang mở', stats?.openIncidents],
    ['COD đã thu', stats && formatVND(stats.totalCodVnd)],
  ];

  return (
    <>
      <Typography.Title level={3} style={{ marginTop: 0 }}>Dashboard</Typography.Title>
      <Typography.Text type="secondary">Tổng quan từ {from} đến {to}</Typography.Text>
      {error && <Alert style={{ marginTop: 16 }} type="error" message={error} />}
      <Row gutter={[16, 16]} className="stats-row">
        {cards.map(([title, value]) => (
          <Col key={title} xs={24} sm={12} lg={8}>
            <Card>
              <Statistic title={title} value={value ?? '—'} loading={!stats && !error} />
            </Card>
          </Col>
        ))}
      </Row>
      <Card title="Tài khoản" className="system-card">
        <p>Họ tên: {user.fullName}</p>
        <p>Email: {user.email}</p>
        <p>Vai trò: {user.role}</p>
      </Card>
    </>
  );
}
