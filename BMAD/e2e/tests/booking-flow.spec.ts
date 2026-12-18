import { expect, test } from '@playwright/test';
import { dateAfter, resetRateLimit } from './helpers';

// 主流程（FR-03、FR-10、FR-13、FR-14、FR-20～22、FR-32）：登入 → 搜尋 → 預約 → 付款失敗 → 重付成功 → 取消。
// 種子資料有 50 筆空間且分頁，不依賴特定空間名稱，改點第一張空間卡片。
test.beforeEach(() => resetRateLimit());

test('會員從搜尋到預約、付款、取消', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill('user1@judian.local');
  await page.getByLabel('密碼').fill('Passw0rd!');
  await page.getByRole('button', { name: '登入' }).click();
  await expect(page.getByRole('link', { name: '登入' })).toHaveCount(0);

  await page.goto('/spaces');
  await page.locator('a[href^="/spaces/"]').first().click();
  // 不用預設的今天：晚上執行時今天的時段已全部過去
  await page.getByLabel('日期').fill(dateAfter(5));
  await page.getByRole('button', { name: /，可預約/ }).first().click();
  await expect(page.getByText(/NT\$/)).toBeVisible();
  await page.getByRole('button', { name: '預約', exact: true }).click();
  await page.getByRole('button', { name: '送出預約並前往付款' }).click();

  await page.getByLabel('卡號').fill('4000 0000 0000 0002');
  await page.getByRole('button', { name: /確認付款/ }).click();
  await expect(page.getByText('卡片遭拒')).toBeVisible();

  await page.getByLabel('卡號').fill('4242 4242 4242 4242');
  await page.getByRole('button', { name: /確認付款/ }).click();
  await expect(page.getByRole('heading', { name: '房間密碼' })).toBeVisible();

  await page.getByRole('button', { name: '取消訂單' }).click();
  await expect(page.getByText(/將退款|不會退款/)).toBeVisible();
  await page.getByRole('button', { name: '確認取消' }).click();
  await expect(page.getByText('已取消').first()).toBeVisible();
});
