import { expect, test } from '@playwright/test';
import { resetRateLimit } from './helpers';

// 管理員流程（FR-44、FR-46、BR-20）：登入後台 → 查詢會員 → 凍結（需原因）→ 解除。
// 黑箱 E2E：只從畫面操作與觀察結果，不依賴內部實作。
test.beforeEach(() => resetRateLimit());

async function login(page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('密碼').fill('Passw0rd!');
  await page.getByRole('button', { name: '登入' }).click();
  await expect(page.getByRole('link', { name: '登入' })).toHaveCount(0);
}

test('管理員查詢會員、凍結需填原因、解除後恢復', async ({ page }) => {
  await login(page, 'admin@judian.local');
  await page.goto('/admin/users');
  await page.getByLabel('Email').fill('user2@judian.local');
  await page.getByRole('button', { name: '查詢' }).click();
  const row = page.getByRole('row', { name: /user2@judian.local/ });
  await expect(row).toBeVisible();

  await row.getByRole('button', { name: '變更狀態' }).click();
  await page.getByLabel('新狀態').selectOption({ label: '凍結' });
  // BR-20：未填原因不可送出
  await expect(page.getByRole('button', { name: '確認', exact: true })).toBeDisabled();
  await page.getByLabel('原因（必填）').fill('E2E 測試：違規');
  await page.getByRole('button', { name: '確認', exact: true }).click();
  await expect(row.getByText('E2E 測試：違規')).toBeVisible();

  // 還原，避免影響其他測試
  await row.getByRole('button', { name: '變更狀態' }).click();
  await page.getByLabel('新狀態').selectOption({ label: '正常' });
  await page.getByRole('button', { name: '確認', exact: true }).click();
  await expect(row.getByText('E2E 測試：違規')).toHaveCount(0);
});

test('一般會員不能進入後台（權限）', async ({ page }) => {
  await login(page, 'user1@judian.local');
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: /會員/ })).toHaveCount(0);
  await expect(page).not.toHaveURL(/\/admin\/users$/);
});
