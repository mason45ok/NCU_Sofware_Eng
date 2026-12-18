import { expect, test, type Browser, type Page } from '@playwright/test';
import { dateAfter, linkFromMail, login, resetRateLimit, sql } from './helpers';

// 完整生命週期（黑箱）：後台建立場館與空間 → 新會員註冊驗證 → 預約付款 → 改期 → 評論 →
// 停用空間並取消受影響訂單。每次執行使用自己建立的場館，結束後停用，不影響其他測試。
test.describe.configure({ mode: 'serial' });

const run = Date.now().toString(36);
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhWpq4QAAAABJRU5ErkJggg==',
  'base64',
);

let names: { branch: string; space: string; email: string };
let admin: Page;
let member: Page;
let spaceId = '';

const newPage = async (browser: Browser, baseURL: string, viewport: object) =>
  (
    await browser.newContext({
      baseURL,
      viewport: viewport as { width: number; height: number },
      locale: 'zh-TW',
      timezoneId: 'Asia/Taipei',
    })
  ).newPage();

test.beforeAll(async ({ browser }, info) => {
  resetRateLimit();
  const tag = `${run}-${info.project.name}`;
  names = { branch: `E2E 場館 ${tag}`, space: `E2E 空間 ${tag}`, email: `e2e-${tag}@judian.local` };
  const { baseURL, viewport } = info.project.use;
  admin = await newPage(browser, baseURL!, viewport!);
  member = await newPage(browser, baseURL!, viewport!);
  await login(admin, 'admin@judian.local');
});

test.afterAll(() => {
  sql(`UPDATE branches SET status = 'DISABLED' WHERE name = '${names.branch}'`);
});

async function pickSlot(page: Page, days: number, hour: number) {
  await page.getByLabel('日期').fill(dateAfter(days));
  await page.getByRole('button', { name: `${hour}:00，可預約` }).click();
}

async function bookAndPay(page: Page, days: number, hour: number) {
  await page.goto(`/spaces/${spaceId}`);
  await pickSlot(page, days, hour);
  await page.getByRole('button', { name: '預約', exact: true }).click();
  await page.getByRole('button', { name: '送出預約並前往付款' }).click();
  await page.getByLabel('卡號').fill('4242 4242 4242 4242');
  await page.getByRole('button', { name: /確認付款/ }).click();
  await expect(page.getByRole('heading', { name: '房間密碼' })).toBeVisible();
}

test('後台建立場館與空間，上傳照片並設定設備（FR-40～43）', async () => {
  await admin.goto('/admin/branches');
  await admin.getByRole('button', { name: '新增場館' }).click();
  const dialog = admin.getByRole('dialog');
  await dialog.getByLabel('名稱').fill(names.branch);
  await dialog.getByLabel('縣市').fill('桃園市');
  await dialog.getByLabel('行政區').fill('中壢區');
  await dialog.getByLabel('地址').fill('中大路 300 號');
  await dialog.getByLabel('支援電話').fill('03-4227151');
  await dialog.getByRole('button', { name: '儲存' }).click();
  await expect(admin.getByText(names.branch)).toBeVisible();

  await admin.goto('/admin/spaces');
  await admin.getByRole('button', { name: '新增空間' }).click();
  const form = admin.getByRole('dialog');
  await form.getByLabel('場館').selectOption({ label: names.branch });
  await form.getByLabel('名稱').fill(names.space);
  await form.getByRole('button', { name: '儲存' }).click();
  await expect(admin).toHaveURL(/\/admin\/spaces\/\d+$/);
  spaceId = admin.url().split('/').pop()!;

  await admin.getByRole('tab', { name: '照片' }).click();
  await admin
    .locator('input[type="file"]')
    .setInputFiles({ name: 'room.png', mimeType: 'image/png', buffer: PNG });
  await expect(admin.getByText('封面')).toBeVisible();

  await admin.getByRole('tab', { name: '設備' }).click();
  await admin.getByRole('checkbox', { name: 'Wi-Fi' }).check();
  await admin.getByRole('button', { name: '儲存設備' }).click();
  await expect(admin.getByText('已更新設備')).toBeVisible();
});

test('新會員註冊、點驗證信、預約並付款（FR-01、02、20～23）', async () => {
  await member.goto('/register');
  await member.getByLabel('Email').fill(names.email);
  await member.getByLabel('姓名').fill('端對端會員');
  await member.getByLabel('密碼').fill('Passw0rd!');
  await member.getByRole('button', { name: '註冊' }).click();
  await expect(member.getByRole('heading', { name: '請查收信件' })).toBeVisible();

  const link = await linkFromMail(member, names.email, '/verify-email');
  await member.goto(new URL(link).pathname + new URL(link).search);
  await expect(member.getByText('驗證完成')).toBeVisible();

  await bookAndPay(member, 10, 10);
});

test('改期到另一天（FR-33、BR-14）', async () => {
  await member.getByRole('button', { name: '改期' }).click();
  const dialog = member.getByRole('dialog');
  await dialog.getByLabel('日期').fill(dateAfter(11));
  await dialog.getByRole('button', { name: '14:00，可預約' }).click();
  await expect(dialog.getByText('無價差')).toBeVisible();
  await dialog.getByRole('button', { name: '確認改期' }).click();
  await expect(member.getByText('此訂單已改期 1 次')).toBeVisible();
});

test('訂單完成後撰寫評論並顯示在空間頁（FR-34、BR-16）', async () => {
  const id = member.url().split('/').pop()!;
  sql(
    `UPDATE bookings SET status = 'COMPLETED', start_at = date_trunc('hour', now()) - interval '26 hours', ` +
      `end_at = date_trunc('hour', now()) - interval '25 hours' WHERE booking_id = ${Number(id)}`,
  );
  await member.reload();
  await member.getByLabel('評論內容（選填）').fill(`很舒適 ${run}`);
  await member.getByRole('button', { name: '送出評論' }).click();
  await expect(member.getByText('您已評論過此訂單')).toBeVisible();
  await member.goto(`/spaces/${spaceId}`);
  await expect(member.getByText(`很舒適 ${run}`)).toBeVisible();
});

test('空間改為維修中：列出受影響訂單，管理員取消並全額退款（FR-41、45、BR-13、18）', async () => {
  await bookAndPay(member, 12, 10);
  const memberOrder = member.url();

  await admin.goto(`/admin/spaces/${spaceId}`);
  await admin.getByLabel('狀態').selectOption('MAINTENANCE');
  await expect(admin.getByText('以下未來訂單受影響')).toBeVisible();
  await admin.locator('a[href^="/admin/bookings/"]').first().click();
  await admin.getByRole('button', { name: '取消訂單' }).click();
  const dialog = admin.getByRole('dialog');
  await expect(dialog.getByRole('button', { name: '確認取消' })).toBeDisabled();
  await dialog.getByLabel('取消原因（必填）').fill('場地維修');
  await dialog.getByRole('button', { name: '確認取消' }).click();
  await expect(admin.getByText(/實收 NT\$ ?0/)).toBeVisible();

  await member.goto(memberOrder);
  await expect(member.getByText('取消原因：場地維修')).toBeVisible();
});
