import { expect, test } from '@playwright/test';
import { resetRateLimit } from './helpers';

// 會員功能（FR-10、FR-15）與未登入行為。黑箱 E2E：只從畫面操作並觀察結果。
test.beforeEach(() => resetRateLimit());

async function login(page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('密碼').fill('Passw0rd!');
  await page.getByRole('button', { name: '登入' }).click();
  await expect(page.getByRole('link', { name: '登入' })).toHaveCount(0);
}

test('未登入者可瀏覽空間，但看不到收藏按鈕', async ({ page }) => {
  await page.goto('/spaces');
  await page.locator('a[href^="/spaces/"]').first().click();
  await expect(page.getByRole('button', { name: /加入收藏|取消收藏/ })).toHaveCount(0);
});

test('搜尋：依縣市篩選後，結果都屬於該縣市', async ({ page }) => {
  await page.goto('/spaces?city=' + encodeURIComponent('台北市'));
  const cards = page.locator('a[href^="/spaces/"]');
  await expect(cards.first()).toBeVisible();
  const n = await cards.count();
  for (let i = 0; i < Math.min(n, 12); i++) {
    await expect(cards.nth(i)).toContainText('台北市');
  }
});

test('收藏與取消收藏（FR-15）', async ({ page }) => {
  await login(page, 'user2@judian.local');
  await page.goto('/spaces');
  await page.locator('a[href^="/spaces/"]').first().click();
  const add = page.getByRole('button', { name: '加入收藏' });
  const remove = page.getByRole('button', { name: '取消收藏' });
  // 若先前測試已收藏，先取消，確保從固定狀態開始
  if (await remove.count()) await remove.first().click();
  await expect(add.first()).toBeVisible();
  await add.first().click();
  await expect(remove.first()).toBeVisible();
  await remove.first().click();
  await expect(add.first()).toBeVisible();
});
