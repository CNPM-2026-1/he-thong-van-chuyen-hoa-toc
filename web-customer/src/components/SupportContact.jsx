import { useEffect, useRef, useState } from "react";
import { CloseOutlined, CustomerServiceFilled, MessageFilled, PhoneFilled } from "@ant-design/icons";
import { SUPPORT, supportLinks } from "../config/support";

/** Danh sách kênh liên hệ đang bật (lấy từ src/config/support.js) */
function channels() {
  const list = [];
  if (SUPPORT.hotline.enabled)
    list.push({ key: "tel", cls: "is-tel", icon: <PhoneFilled />, title: "Gọi tổng đài", value: SUPPORT.hotline.display, hint: SUPPORT.hotline.hours, href: supportLinks.tel() });
  if (SUPPORT.zalo.enabled)
    list.push({ key: "zalo", cls: "is-zalo", icon: <span className="zalo-mark">Zalo</span>, title: "Nhắn Zalo", value: SUPPORT.zalo.label, href: supportLinks.zalo(), external: true });
  if (SUPPORT.messenger.enabled)
    list.push({ key: "messenger", cls: "is-messenger", icon: <MessageFilled />, title: "Nhắn Messenger", value: SUPPORT.messenger.label, href: supportLinks.messenger(), external: true });
  return list;
}

/** Nút "Hỗ trợ" nổi góc phải màn hình, bấm vào mở bảng liên hệ khẩn cấp */
export default function SupportContact() {
  const [open, setOpen] = useState(false);
  const panelRef = useRef(null);
  const btnRef = useRef(null);
  const items = channels();

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => e.key === "Escape" && setOpen(false);
    const onDown = (e) => {
      if (panelRef.current?.contains(e.target) || btnRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
    };
  }, [open]);

  if (!items.length) return null;

  return (
    <div className="support">
      {open && (
        <div className="support-panel" ref={panelRef} role="dialog" aria-label="Liên hệ khẩn cấp">
          <div className="support-head">
            <div>
              <b>Liên hệ khẩn cấp</b>
              <div className="support-note">{SUPPORT.emergencyNote}</div>
            </div>
            <button type="button" className="support-x" aria-label="Đóng" onClick={() => setOpen(false)}>
              <CloseOutlined />
            </button>
          </div>
          <div className="support-list">
            {items.map((c) => (
              <a
                key={c.key}
                className={`support-item ${c.cls}`}
                href={c.href}
                {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <span className="support-ico">{c.icon}</span>
                <span className="support-txt">
                  <span className="support-title">{c.title}</span>
                  <span className="support-value">{c.value}</span>
                  {c.hint && <span className="support-hint">{c.hint}</span>}
                </span>
              </a>
            ))}
          </div>
        </div>
      )}
      <button
        ref={btnRef}
        type="button"
        className={`support-fab ${open ? "on" : ""}`}
        aria-expanded={open}
        aria-label="Liên hệ hỗ trợ khẩn cấp"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? <CloseOutlined /> : <CustomerServiceFilled />}
        <span className="support-fab-label">Hỗ trợ</span>
      </button>
    </div>
  );
}

/** Dòng liên hệ gọn cho chân trang */
export function SupportFooterLine() {
  const items = channels();
  if (!items.length) return null;
  return (
    <div className="support-footer">
      <span>Liên hệ khẩn cấp:</span>
      {items.map((c) => (
        <a key={c.key} href={c.href} {...(c.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}>
          {c.key === "tel" ? `Tổng đài ${c.value}` : c.key === "zalo" ? "Zalo" : "Messenger"}
        </a>
      ))}
    </div>
  );
}
