import { useEffect, useState } from 'react';
import { Alert, Descriptions, Drawer, Spin, Tag, Timeline, Typography } from 'antd';
import { RefLabel, formatDateTime, formatVND } from '../../components/crud';
import { ordersApi } from '../../services/ordersApi';
import { OrderStatusTag } from './orderStatus';

export default function OrderDetailDrawer({ orderId, onClose }) {
  const [state, setState] = useState({ loading: false, order: null, tracking: null, error: null });

  useEffect(() => {
    if (!orderId) return undefined;
    let alive = true;
    setState({ loading: true, order: null, tracking: null, error: null });
    Promise.all([ordersApi.get(orderId), ordersApi.tracking(orderId)])
      .then(([order, tracking]) => alive && setState({ loading: false, order, tracking, error: null }))
      .catch((e) => alive && setState({ loading: false, order: null, tracking: null, error: e.message }));
    return () => {
      alive = false;
    };
  }, [orderId]);

  const { loading, order, tracking, error } = state;
  const station = (id) => <RefLabel resource="stations" id={id} render={(s) => `${s.code} – ${s.name}`} />;

  return (
    <Drawer open={!!orderId} onClose={onClose} width={560} title={order ? `Đơn ${order.trackingCode}` : 'Chi tiết đơn'}>
      {loading && <Spin />}
      {error && <Alert type="error" message={error} />}
      {order && (
        <>
          <Descriptions column={1} size="small" bordered>
            <Descriptions.Item label="Trạng thái"><OrderStatusTag value={order.status} /></Descriptions.Item>
            <Descriptions.Item label="Người gửi">
              {order.senderName} – {order.senderPhone}
              {order.senderAddress && <div><Typography.Text type="secondary">{order.senderAddress}</Typography.Text></div>}
            </Descriptions.Item>
            <Descriptions.Item label="Người nhận">
              {order.recipientName} – {order.recipientPhone}
              {order.recipientAddress && <div><Typography.Text type="secondary">{order.recipientAddress}</Typography.Text></div>}
            </Descriptions.Item>
            <Descriptions.Item label="Tuyến">
              <RefLabel resource="routes" id={order.routeId} render={(r) => `${r.code}: ${r.name}`} />
            </Descriptions.Item>
            <Descriptions.Item label="Bến gửi">{station(order.originStationId)}</Descriptions.Item>
            <Descriptions.Item label="Bến nhận">{station(order.destinationStationId)}</Descriptions.Item>
            <Descriptions.Item label="Hàng hóa">{order.description}</Descriptions.Item>
            <Descriptions.Item label="Số kiện / khối lượng">
              {order.packageCount} kiện – {(order.weightGrams / 1000).toLocaleString('vi-VN')} kg
            </Descriptions.Item>
            <Descriptions.Item label="Dịch vụ">
              {order.serviceLevel === 'EXPRESS' ? <Tag color="red">Hỏa tốc</Tag> : <Tag>Tiêu chuẩn</Tag>}
            </Descriptions.Item>
            <Descriptions.Item label="Cước vận chuyển">{formatVND(order.shippingFeeVnd)}</Descriptions.Item>
            <Descriptions.Item label="Thu hộ (COD)">{order.codAmountVnd ? formatVND(order.codAmountVnd) : '—'}</Descriptions.Item>
            <Descriptions.Item label="Tạo lúc">{formatDateTime(order.createdAt)}</Descriptions.Item>
          </Descriptions>

          <Typography.Title level={5} style={{ marginTop: 24 }}>Hành trình</Typography.Title>
          {tracking?.latestLocation && (
            <Alert
              style={{ marginBottom: 16 }}
              type="info"
              message={`Vị trí xe: ${tracking.latestLocation.latitude.toFixed(4)}, ${tracking.latestLocation.longitude.toFixed(4)} (${formatDateTime(tracking.latestLocation.recordedAt)})`}
            />
          )}
          <Timeline
            items={(tracking?.events ?? [])
              .slice()
              .reverse()
              .map((e) => ({
                children: (
                  <>
                    <OrderStatusTag value={e.status} /> <Typography.Text type="secondary">{formatDateTime(e.occurredAt)}</Typography.Text>
                    <div>{e.stationName}</div>
                    {e.note && <Typography.Text type="secondary">{e.note}</Typography.Text>}
                  </>
                ),
              }))}
          />
        </>
      )}
    </Drawer>
  );
}
