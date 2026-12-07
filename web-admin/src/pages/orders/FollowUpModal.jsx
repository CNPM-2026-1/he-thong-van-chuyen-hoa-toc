import { useState } from 'react';
import { Form, Input, Modal, message } from 'antd';
import { deliveryApi } from '../../services/ordersApi';

// Thao tác của quản lý sau khi trả hàng thất bại: cho trả lại, hoàn hàng, xác nhận đã hoàn về bến gửi
export const FOLLOW_UPS = {
  retry: {
    title: 'Cho trả hàng lại',
    ok: 'Cho trả lại',
    field: { name: 'note', label: 'Ghi chú (không bắt buộc)', required: false },
    call: (id, v) => deliveryApi.retry(id, v),
    done: 'Đơn đã chuyển về "Đang trả tại quầy", nhân viên trả hàng khi người nhận đến quầy.',
  },
  return: {
    title: 'Hoàn hàng về bến gửi',
    ok: 'Hoàn hàng',
    danger: true,
    field: { name: 'reason', label: 'Lý do hoàn hàng', required: true },
    call: (id, v) => deliveryApi.startReturn(id, v),
    done: 'Đơn chuyển sang "Đang hoàn".',
  },
  complete: {
    title: 'Xác nhận đã hoàn về bến gửi',
    ok: 'Xác nhận',
    field: { name: 'confirmationNote', label: 'Ghi chú xác nhận (người gửi đã nhận lại hàng...)', required: true },
    call: (id, v) => deliveryApi.completeReturn(id, v),
    done: 'Đơn đã hoàn tất hoàn hàng.',
  },
};

export default function FollowUpModal({ action, order, onClose, onDone }) {
  const [form] = Form.useForm();
  const [saving, setSaving] = useState(false);
  const cfg = action && FOLLOW_UPS[action];
  if (!cfg || !order) return null;

  const submit = async () => {
    const v = await form.validateFields().catch(() => null);
    if (!v) return;
    setSaving(true);
    try {
      await cfg.call(order.id, v[cfg.field.name]?.trim() || undefined);
      message.success(cfg.done);
      onClose();
      onDone();
    } catch (e) {
      message.error(e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open title={`${cfg.title} – ${order.trackingCode}`} okText={cfg.ok} okButtonProps={{ danger: cfg.danger }} cancelText="Đóng" confirmLoading={saving} onOk={submit} onCancel={onClose} destroyOnHidden>
      <Form form={form} layout="vertical" preserve={false}>
        <Form.Item name={cfg.field.name} label={cfg.field.label} rules={cfg.field.required ? [{ required: true, whitespace: true, message: 'Bắt buộc nhập' }] : []}>
          <Input.TextArea rows={3} maxLength={500} />
        </Form.Item>
      </Form>
    </Modal>
  );
}
