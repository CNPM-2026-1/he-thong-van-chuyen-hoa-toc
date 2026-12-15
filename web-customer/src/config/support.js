/**
 * THÔNG TIN LIÊN HỆ KHẨN CẤP / HỖ TRỢ KHÁCH HÀNG
 * ------------------------------------------------
 * Chỉ cần sửa ở ĐÂY, giao diện (nút "Hỗ trợ" nổi và chân trang) sẽ tự cập nhật.
 * Các giá trị bên dưới đang là GIÁ TRỊ MẪU, cần thay bằng thông tin thật trước khi chạy thật.
 *
 * - hotline.number : số tổng đài, viết liền không dấu cách (dùng cho link gọi tel:)
 * - hotline.display: cách hiển thị cho người dùng đọc
 * - zalo.id        : số điện thoại hoặc ID Zalo OA -> link https://zalo.me/<id>
 * - messenger.page : username (hoặc ID) Fanpage Facebook -> link https://m.me/<page>
 * Để ẩn một kênh, đặt enabled: false.
 */
export const SUPPORT = {
  hotline: {
    enabled: true,
    number: "19000000", // TODO: thay bằng số tổng đài thật
    display: "1900 0000", // TODO
    hours: "24/7, kể cả ngày lễ",
  },
  zalo: {
    enabled: true,
    id: "0900000000", // TODO: số điện thoại hoặc ID Zalo Official Account
    label: "Zalo Hỏa Tốc",
  },
  messenger: {
    enabled: true,
    page: "hoatoc.page", // TODO: username Fanpage Facebook
    label: "Fanpage Hỏa Tốc",
  },
  /** Ghi chú khẩn cấp hiển thị trong bảng hỗ trợ */
  emergencyNote: "Hàng bị thất lạc, hư hỏng, giao sai hoặc cần chặn đơn gấp? Gọi tổng đài để được xử lý ngay.",
};

export const supportLinks = {
  tel: () => `tel:${SUPPORT.hotline.number}`,
  zalo: () => `https://zalo.me/${encodeURIComponent(SUPPORT.zalo.id)}`,
  messenger: () => `https://m.me/${encodeURIComponent(SUPPORT.messenger.page)}`,
};
