-- Đồng bộ bảng orders/drivers với ERD của TV5 (DonHang, TaiXe) theo mô hình bến → bến.
-- Viết tay để chạy được trên CSDL đã có đơn: thêm cột cho phép NULL, điền dữ liệu, rồi mới đặt NOT NULL.

-- TaiXe.HangBang
ALTER TABLE "drivers" ADD COLUMN "license_class" TEXT;

-- DonHang: người gửi, địa chỉ, tuyến, bảng giá
ALTER TABLE "orders"
  ADD COLUMN "sender_name" TEXT,
  ADD COLUMN "sender_phone" TEXT,
  ADD COLUMN "sender_address" TEXT,
  ADD COLUMN "recipient_address" TEXT,
  ADD COLUMN "route_id" UUID,
  ADD COLUMN "price_rule_id" UUID;

-- Đơn cũ: người gửi = tài khoản khách đã tạo đơn
UPDATE "orders" o
SET "sender_name" = u."full_name", "sender_phone" = u."phone"
FROM "users" u
WHERE u."id" = o."customer_id";

-- Đơn cũ: tuyến = tuyến nối bến gửi -> bến nhận (ưu tiên tuyến chưa xóa, tạo sớm nhất)
UPDATE "orders" o
SET "route_id" = (
  SELECT r."id" FROM "routes" r
  WHERE r."origin_station_id" = o."origin_station_id"
    AND r."destination_station_id" = o."destination_station_id"
  ORDER BY (r."deleted_at" IS NULL) DESC, r."created_at" ASC
  LIMIT 1
);

-- Đơn cũ: bảng giá có hiệu lực tại thời điểm tạo đơn (nếu có)
UPDATE "orders" o
SET "price_rule_id" = (
  SELECT p."id" FROM "price_rules" p
  WHERE p."route_id" = o."route_id"
    AND p."effective_from" <= o."created_at"
    AND (p."effective_to" IS NULL OR p."effective_to" > o."created_at")
  ORDER BY p."effective_from" DESC
  LIMIT 1
)
WHERE o."route_id" IS NOT NULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM "orders" WHERE "route_id" IS NULL) THEN
    RAISE EXCEPTION 'Có đơn hàng không tìm được tuyến nối bến gửi và bến nhận. Hãy tạo tuyến tương ứng rồi chạy lại migration.';
  END IF;
END $$;

ALTER TABLE "orders"
  ALTER COLUMN "sender_name" SET NOT NULL,
  ALTER COLUMN "sender_phone" SET NOT NULL,
  ALTER COLUMN "route_id" SET NOT NULL;

CREATE INDEX "orders_route_id_idx" ON "orders"("route_id");

ALTER TABLE "orders" ADD CONSTRAINT "orders_route_id_fkey"
  FOREIGN KEY ("route_id") REFERENCES "routes"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "orders" ADD CONSTRAINT "orders_price_rule_id_fkey"
  FOREIGN KEY ("price_rule_id") REFERENCES "price_rules"("id") ON DELETE SET NULL ON UPDATE CASCADE;
