-- Sprint 3 (PB-34, PB-35): bỏ xác nhận người nhận bằng OTP và bỏ vai trò tài xế.
-- Tài xế chỉ còn là dữ liệu danh mục (không có tài khoản); trả hàng do nhân viên quầy xác nhận.
-- Migration giữ lại dữ liệu đang có: chép họ tên/SĐT tài xế từ users, gán người thu COD theo lần trả hàng.

-- 1. drivers: lưu họ tên, SĐT trực tiếp, bỏ liên kết tài khoản
ALTER TABLE "drivers" ADD COLUMN "full_name" TEXT, ADD COLUMN "phone" TEXT;

UPDATE "drivers" d
SET "full_name" = u."full_name", "phone" = u."phone"
FROM "users" u
WHERE u."id" = d."user_id";

ALTER TABLE "drivers" ALTER COLUMN "full_name" SET NOT NULL, ALTER COLUMN "phone" SET NOT NULL;

ALTER TABLE "drivers" DROP CONSTRAINT "drivers_user_id_fkey";
DROP INDEX "drivers_user_id_key";
ALTER TABLE "drivers" DROP COLUMN "user_id";
CREATE UNIQUE INDEX "drivers_phone_key" ON "drivers"("phone");

-- 2. cod_transactions: người thu COD là nhân viên quầy (users), không phải tài xế
ALTER TABLE "cod_transactions" ADD COLUMN "collected_by_id" UUID;

UPDATE "cod_transactions" c
SET "collected_by_id" = a."actor_id"
FROM (
  SELECT DISTINCT ON ("order_id") "order_id", "actor_id"
  FROM "delivery_attempts"
  WHERE "status" = 'DELIVERED'
  ORDER BY "order_id", "created_at" DESC
) a
WHERE a."order_id" = c."order_id";

ALTER TABLE "cod_transactions" DROP CONSTRAINT "cod_transactions_driver_id_fkey";
ALTER TABLE "cod_transactions" DROP COLUMN "driver_id";
ALTER TABLE "cod_transactions" ADD CONSTRAINT "cod_transactions_collected_by_id_fkey"
  FOREIGN KEY ("collected_by_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- 3. delivery_attempts: người thực hiện đã có ở actor_id
ALTER TABLE "delivery_attempts" DROP CONSTRAINT "delivery_attempts_driver_id_fkey";
ALTER TABLE "delivery_attempts" DROP COLUMN "driver_id";

-- 4. Bỏ bảng OTP
DROP TABLE "delivery_otps";

-- 5. Tài khoản DRIVER cũ: không xóa (còn được tham chiếu trong lịch sử), khóa lại,
--    xóa mềm, thu hồi phiên và hạ về vai trò ít quyền nhất trước khi bỏ giá trị DRIVER.
UPDATE "refresh_tokens" SET "revoked_at" = CURRENT_TIMESTAMP
WHERE "revoked_at" IS NULL AND "user_id" IN (SELECT "id" FROM "users" WHERE "role" = 'DRIVER');

UPDATE "users"
SET "status" = 'LOCKED',
    "deleted_at" = COALESCE("deleted_at", CURRENT_TIMESTAMP),
    "role" = 'CUSTOMER'
WHERE "role" = 'DRIVER';

BEGIN;
CREATE TYPE "Role_new" AS ENUM ('CUSTOMER', 'STAFF', 'MANAGER', 'ADMIN');
ALTER TABLE "users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
ALTER TABLE "users" ALTER COLUMN "role" SET DEFAULT 'CUSTOMER';
COMMIT;
