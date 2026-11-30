import { useEffect, useState } from 'react';
import { Alert, Card, Col, Row, Statistic, Typography } from 'antd';
import { formatVND } from '../components/crud';
import { statisticsApi } from '../services/ordersApi';

const pad = (n) => String(n).padStart(2, '0');
const ymd = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export default function DashboardHome({ user }) {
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
    ['Giao thành công', stats?.deliveredOrders],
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
