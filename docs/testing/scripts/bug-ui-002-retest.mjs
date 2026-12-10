// Kiểm thử lại BUG-UI-002: khách hàng không được đăng nhập web quản trị.
// Không cần backend/DB: giả lập API /auth/login trả về từng vai trò, chạy trên bản build của web-admin.
// Cần: cd web-admin && npm ci && npm run build && npx vite preview --port 4173
// Chạy: node bug-ui-002-retest.mjs [url-web-admin] [thư-mục-ảnh]
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');

const URL = process.argv[2] ?? 'http://localhost:4173/';
const OUT = process.argv[3];
if (OUT) fs.mkdirSync(OUT, { recursive: true });

// Vai trò nào được vào web quản trị
const EXPECT = { CUSTOMER: false, DRIVER: false, ADMIN: true, MANAGER: true, STAFF: true };
const json = (body) => ({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

const browser = await chromium.launch();
let failed = 0;
const check = (name, ok, detail) => {
  if (!ok) failed++;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}  ${detail}`);
};

for (const [role, allowed] of Object.entries(EXPECT)) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.route('**/api/v1/**', (r) =>
    r.request().url().endsWith('/auth/login')
      ? r.fulfill(json({ accessToken: 'a', refreshToken: 'r', user: { id: '1', fullName: `Test ${role}`, role } }))
      : r.fulfill(json([])),
  );
  await page.goto(URL);
  await page.fill('input#identifier', `${role.toLowerCase()}@example.com`);
  await page.fill('input#password', 'Password123!');
  await page.click('button[type=submit]');
  await page.waitForTimeout(1500);
  const onLogin = (await page.locator('input#password').count()) > 0;
  const token = await page.evaluate(() => localStorage.getItem('accessToken'));
  const msg = (await page.locator('.ant-message').innerText().catch(() => '')).trim();
  const ok = allowed ? !onLogin && !!token : onLogin && !token;
  check(`đăng nhập ${role}`, ok, `(ở trang đăng nhập: ${onLogin}, lưu token: ${!!token}) "${msg}"`);
  if (OUT) await page.screenshot({ path: path.join(OUT, `BUG-UI-002_${role}.png`) });
  await ctx.close();
}

// Phiên CUSTOMER cũ còn trong localStorage (do bản lỗi 08/12 để lại) phải bị loại khi tải lại
{
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.route('**/api/v1/**', (r) => r.fulfill(json([])));
  await page.goto(URL);
  await page.evaluate(() => {
    localStorage.setItem('user', JSON.stringify({ id: '1', fullName: 'Khách cũ', role: 'CUSTOMER' }));
    localStorage.setItem('accessToken', 'a');
  });
  await page.reload();
  await page.waitForTimeout(1000);
  check('phiên CUSTOMER cũ', (await page.locator('input#password').count()) > 0, '(phải quay về trang đăng nhập)');
  await ctx.close();
}

await browser.close();
console.log(failed ? `${failed} case Fail` : 'Tất cả Pass');
process.exit(failed ? 1 : 0);
