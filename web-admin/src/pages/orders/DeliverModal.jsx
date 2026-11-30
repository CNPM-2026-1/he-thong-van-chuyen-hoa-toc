import { useEffect, useState } from 'react';
import { Alert, Button, Form, Input, InputNumber, Modal, Radio, Space, Steps, Typography, message } from 'antd';
import { formatVND } from '../../components/crud';
import { deliveryApi } from '../../services/ordersApi';

// Lý do backend chấp nhận (enum DeliveryFailureReason), diễn đạt theo mô hình trả hàng tại quầy
const FAIL_REASONS = [
  { value: 'RECIPIENT_ABSENT', label: 'Người nhận không đến lấy / không liên lạc được' },
  { value: 'REFUSED', label: 'Người nhận từ chối nhận hàng' },
  { value: 'INVALID_ADDRESS', label: 'Sai thông tin người nhận' },
  { value: 'OTHER', label: 'Lý do khác' },
];

/**
 * Trả hàng tại quầy bến nhận:
 * 1. Bắt đầu trả hàng (AT_DESTINATION → OUT_FOR_DELIVERY)
 * 2. Gửi OTP tới SĐT người nhận (máy dev: OTP nằm trong log backend)
 * 3. Nhập OTP người nhận đọc + số tiền COD đã thu → DELIVERED
 * Hoặc ghi nhận không trả được → DELIVERY_FAILED (quản lý quyết định trả lại hay hoàn hàng).
 */
export default function DeliverModal({ order, onClose, onDone }) {
  const [form] = Form.useForm();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [otpInfo, setOtpInfo] = useState(null);
  const [failing, setFailing] = useState(false);

  useEffect(() => {
    if (!order) return;
    setStep(order.status === 'OUT_FOR_DELIVERY' ? 1 : 0);
    setOtpInfo(null);
    setFailing(false);
  }, [order]);

  const run = async (fn, ok) => {
    setBusy(true);
    try {
      const res = await fn();
      if (ok) message.success(ok);
      return res ?? true;
    } catch (e) {
      message.error(e.message);
      return null;
    } finally {
      setBusy(false);
    }
  };

  const start = async () => {
    if (await run(() => deliveryApi.start(order.id), 'Đã bắt đầu trả hàng')) {
      setStep(1);
      onDone();
    }
  };
  const sendOtp = async () => {
    const res = await run(() => deliveryApi.sendOtp(order.id), `Đã gửi OTP tới ${order.recipientPhone}`);
    if (res) {
      setOtpInfo(res);
      setStep(2);
    }
  };
  const confirm = async () => {
    const v = await form.validateFields(['otp', 'recipientName', 'codCollectedVnd']).catch(() => null);
    if (!v) return;
    const body = { otp: v.otp, codCollectedVnd: v.codCollectedVnd ?? 0, ...(v.recipientName ? { recipientName: v.recipientName.trim() } : {}) };
    if (await run(() => deliveryApi.confirm(order.id, body), 'Người nhận đã nhận hàng')) {
      onClose();
      onDone();
    }
  };
  const fail = async () => {
    const v = await form.validateFields(['reasonCode', 'note']).catch(() => null);
    if (!v) return;
    if (await run(() => deliveryApi.fail(order.id, v.reasonCode, v.note?.trim()), 'Đã ghi nhận trả hàng không thành công')) {
      onClose();
      onDone();
    }
  };

  if (!order) return null;
  return (
    <Modal open title={`Trả hàng – ${order.trackingCode}`} onCancel={onClose} footer={null} destroyOnHidden width={560}>
      <Typography.Paragraph>
        Người nhận: <b>{order.recipientName}</b> – {order.recipientPhone}
        <br />
        {order.packageCount} kiện{order.codAmountVnd > 0 && <> · Thu hộ COD: <b>{formatVND(order.codAmountVnd)}</b></>}
      </Typography.Paragraph>
      <Steps size="small" current={step} style={{ marginBottom: 20 }} items={[{ title: 'Bắt đầu' }, { title: 'Gửi OTP' }, { title: 'Xác nhận' }]} />

      <Form form={form} layout="vertical" preserve={false} initialValues={{ codCollectedVnd: order.codAmountVnd, recipientName: order.recipientName, reasonCode: 'RECIPIENT_ABSENT' }}>
        {!failing && step === 0 && (
          <>
            <Typography.Paragraph type="secondary">Kiểm tra giấy tờ người nhận, rồi bắt đầu thủ tục trả hàng.</Typography.Paragraph>
            <Button type="primary" loading={busy} onClick={start}>Bắt đầu trả hàng</Button>
          </>
        )}
        {!failing && step === 1 && (
          <>
            <Typography.Paragraph type="secondary">Hệ thống gửi mã OTP 6 số tới SĐT người nhận, hiệu lực 5 phút.</Typography.Paragraph>
            <Button type="primary" loading={busy} onClick={sendOtp}>Gửi OTP</Button>
          </>
        )}
        {!failing && step === 2 && (
          <>
            {otpInfo && (
              <Alert
                style={{ marginBottom: 16 }}
                type="info"
                message={`OTP đã gửi, hết hạn lúc ${new Date(otpInfo.expiresAt).toLocaleTimeString('vi-VN')}`}
                description="Môi trường chạy thử: mã OTP được in trong log của backend."
              />
            )}
            <Form.Item name="otp" label="Mã OTP người nhận đọc" rules={[{ required: true, message: 'Nhập OTP' }, { pattern: /^\d{6}$/, message: 'OTP gồm 6 chữ số' }]}>
              <Input maxLength={6} inputMode="numeric" autoComplete="one-time-code" style={{ letterSpacing: 4, fontSize: 18 }} />
            </Form.Item>
            <Form.Item name="recipientName" label="Tên người nhận thực tế">
              <Input maxLength={100} />
            </Form.Item>
            <Form.Item
              name="codCollectedVnd"
              label="Số tiền COD đã thu (đ)"
              extra={order.codAmountVnd > 0 ? `Phải đúng ${formatVND(order.codAmountVnd)}` : 'Đơn không thu hộ'}
              rules={[{ validator: (_, v) => ((v ?? 0) === order.codAmountVnd ? Promise.resolve() : Promise.reject(new Error(`Phải bằng ${formatVND(order.codAmountVnd)}`))) }]}
            >
              <InputNumber min={0} step={1000} style={{ width: '100%' }} disabled={order.codAmountVnd === 0} formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, '.')} parser={(v) => v?.replace(/\./g, '')} />
            </Form.Item>
            <Space>
              <Button type="primary" loading={busy} onClick={confirm}>Xác nhận đã trả hàng</Button>
              <Button onClick={sendOtp} loading={busy}>Gửi lại OTP</Button>
            </Space>
          </>
        )}

        {failing && (
          <>
            <Form.Item name="reasonCode" label="Lý do không trả được" rules={[{ required: true }]}>
              <Radio.Group options={FAIL_REASONS} style={{ display: 'grid', gap: 6 }} />
            </Form.Item>
            <Form.Item name="note" label="Ghi chú">
              <Input.TextArea rows={2} maxLength={500} />
            </Form.Item>
            <Space>
              <Button danger type="primary" loading={busy} onClick={fail}>Ghi nhận không trả được</Button>
              <Button onClick={() => setFailing(false)}>Quay lại</Button>
            </Space>
          </>
        )}
      </Form>

      {!failing && step > 0 && (
        <div style={{ marginTop: 20, borderTop: '1px solid #f0f0f0', paddingTop: 12 }}>
          <Button type="link" danger style={{ padding: 0 }} onClick={() => setFailing(true)}>Người nhận không nhận được hàng?</Button>
        </div>
      )}
    </Modal>
  );
}
