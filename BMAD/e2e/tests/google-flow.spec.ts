import { expect, test } from '@playwright/test';
import { resetRateLimit } from './helpers';

// Google 登入（開發模擬頁，FR-04、BR-24）。
test.beforeEach(() => resetRateLimit());

async function mockIdentity(page: import('@playwright/test').Page, sub: string, email: string) {
  await page.goto('/login');
  await page.getByRole('link', { name: '使用 Google 登入' }).click();
  await page.getByLabel('sub').fill(sub);
  await page.getByLabel('email', { exact: true }).fill(email);
  await page.getByLabel('name', { exact: true }).fill('Google 使用者');
  await page.getByRole('button', { name: '送出' }).click();
}

test('新的 Google 身分直接建立帳號並登入，個人資料顯示設定密碼', async ({ page }, info) => {
  const tag = `${Date.now().toString(36)}-${info.project.name}`;
  await mockIdentity(page, `sub-${tag}`, `g-${tag}@gmail.com`);
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/me/profile');
  await expect(page.getByRole('button', { name: '寄送設定密碼信' })).toBeVisible();
});

test('email 已存在時不自動合併，密碼錯誤不能綁定', async ({ page }, info) => {
  await mockIdentity(page, `other-${Date.now()}-${info.project.name}`, 'user2@judian.local');
  await expect(page).toHaveURL(/\/(auth\/google\/link|login)/);
  if (page.url().includes('/auth/google/link')) {
    await page.getByLabel('聚點帳號密碼').fill('Wrong123456');
    await page.getByRole('button', { name: '綁定並登入' }).click();
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/google\/link/);
  } else {
    await expect(page.getByText('已綁定另一個 Google 帳號')).toBeVisible();
  }
});
