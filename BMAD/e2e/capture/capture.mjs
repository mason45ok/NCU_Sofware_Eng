// 文件 (f) 單元測試個案的畫面擷取：實際操作系統並截圖，同時記錄各步驟是否符合預期。
// 執行：node capture/capture.mjs（系統需已啟動並 seed；會建立 1 個測試會員，並預約後取消）
import { chromium } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('../docs/test-evidence/screens');
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:8080';
const results = [];
const browser = await chromium.launch();

async function newPage() {
  const ctx = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    locale: 'zh-TW',
    timezoneId: 'Asia/Taipei',
  });
  const page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  return page;
}

async function login(page, email, password = 'Passw0rd!') {
  await page.goto(BASE + '/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('密碼').fill(password);
  await page.getByRole('button', { name: '登入' }).click();
  await page.getByRole('link', { name: '登入', exact: true }).waitFor({ state: 'detached' });
}

async function shot(page, id) {
  await page.screenshot({ path: path.join(OUT, id + '.png') });
}

async function tc(id, name, fn) {
  // 所有個案來自同一 IP，清掉登入限流計數
  execFileSync('docker', ['compose', 'exec', '-T', 'redis', 'redis-cli', 'flushall'], { cwd: '..' });
  const page = await newPage();
  try {
    await fn(page);
    results.push({ id, name, ok: true });
    console.log('OK  ', id, name);
  } catch (e) {
    try { await shot(page, id + '_FAIL'); } catch {}
    results.push({ id, name, ok: false, error: String(e).split('\n')[0] });
    console.log('FAIL', id, name, String(e).split('\n')[0]);
  }
  await page.context().close();
}

const uniq = Date.now().toString(36);
const newEmail = `qa-${uniq}@judian.local`;

// ---------------- TC_1.0 帳號 ----------------
await tc('TC_1.0-1', '註冊成功', async (p) => {
  await p.goto(BASE + '/register');
  await p.getByLabel('Email').fill(newEmail);
  await p.getByLabel('姓名').fill('測試會員');
  await p.getByLabel('密碼').fill('Passw0rd!x');
  await p.getByRole('button', { name: '註冊' }).click();
  await p.getByRole('heading', { name: '請查收信件' }).waitFor();
  await shot(p, 'TC_1.0-1');
});

await tc('TC_1.0-2', '註冊：密碼不符規則', async (p) => {
  await p.goto(BASE + '/register');
  await p.getByLabel('Email').fill(`weak-${uniq}@judian.local`);
  await p.getByLabel('姓名').fill('弱密碼');
  await p.getByLabel('密碼').fill('abc');
  await p.getByRole('button', { name: '註冊' }).click();
  await p.getByText(/密碼|8/).first().waitFor();
  await shot(p, 'TC_1.0-2');
});

await tc('TC_1.0-3', '登入：錯誤密碼', async (p) => {
  await p.goto(BASE + '/login');
  await p.getByLabel('Email').fill('user1@judian.local');
  await p.getByLabel('密碼').fill('WrongPass1');
  await p.getByRole('button', { name: '登入' }).click();
  await p.getByText('帳號或密碼錯誤').waitFor();
  await shot(p, 'TC_1.0-3');
});

await tc('TC_1.0-4', '登入：正確帳密', async (p) => {
  await login(p, 'user1@judian.local');
  await p.waitForTimeout(500);
  await shot(p, 'TC_1.0-4');
});

await tc('TC_1.0-5', '修改個人資料', async (p) => {
  await login(p, 'user2@judian.local');
  await p.goto(BASE + '/me/profile');
  await p.getByLabel('姓名').fill('使用者二號');
  await p.getByRole('button', { name: /儲存|更新/ }).first().click();
  await p.waitForTimeout(800);
  await shot(p, 'TC_1.0-5');
});

// ---------------- TC_2.0 搜尋與空間 ----------------
await tc('TC_2.0-1', '搜尋：依縣市篩選', async (p) => {
  await p.goto(BASE + '/spaces?city=' + encodeURIComponent('台北市'));
  const cards = p.locator('a[href^="/spaces/"]');
  await cards.first().waitFor();
  const n = Math.min(await cards.count(), 12);
  for (let i = 0; i < n; i++) {
    const t = await cards.nth(i).innerText();
    if (!t.includes('台北市')) throw new Error('結果含非台北市空間：' + t.slice(0, 40));
  }
  await shot(p, 'TC_2.0-1');
});

await tc('TC_2.0-2', '空間詳細頁與可預約時段', async (p) => {
  await p.goto(BASE + '/spaces');
  await p.locator('a[href^="/spaces/"]').first().click();
  await p.getByRole('button', { name: /可預約/ }).first().waitFor();
  await shot(p, 'TC_2.0-2');
});

await tc('TC_2.0-3', '收藏與取消收藏', async (p) => {
  await login(p, 'user2@judian.local');
  await p.goto(BASE + '/spaces');
  await p.locator('a[href^="/spaces/"]').first().click();
  const add = p.getByRole('button', { name: '加入收藏' });
  const remove = p.getByRole('button', { name: '取消收藏' });
  if (await remove.count()) await remove.first().click();
  await add.first().click();
  await remove.first().waitFor();
  await shot(p, 'TC_2.0-3');
  await remove.first().click();
  await add.first().waitFor();
});

// ---------------- TC_3.0 預約與付款 + TC_4.0 我的訂單（同一條流程）----------------
{
  const page = await newPage();
  let spaceUrl = '';
  const flow = async (id, name, fn) => {
    try { await fn(); results.push({ id, name, ok: true }); console.log('OK  ', id, name); }
    catch (e) {
      try { await shot(page, id + '_FAIL'); } catch {}
      results.push({ id, name, ok: false, error: String(e).split('\n')[0] });
      console.log('FAIL', id, name, String(e).split('\n')[0]);
    }
  };
  await login(page, 'user1@judian.local');
  await flow('TC_3.0-1', '建立預約：顯示時數、金額與付款期限', async () => {
    await page.goto(BASE + '/spaces');
    await page.locator('a[href^="/spaces/"]').first().click();
    spaceUrl = page.url();
    await page.getByRole('button', { name: /可預約/ }).first().click();
    await page.getByText(/NT\$/).first().waitFor();
    await shot(page, 'TC_3.0-1');
    await page.getByRole('button', { name: '預約', exact: true }).click();
    await page.getByRole('button', { name: '送出預約並前往付款' }).waitFor();
    await shot(page, 'TC_3.0-1b');
    await page.getByRole('button', { name: '送出預約並前往付款' }).click();
  });
  await flow('TC_3.0-2', '付款：測試卡號被拒，訂單仍待付款', async () => {
    await page.getByLabel('卡號').fill('4000 0000 0000 0002');
    await page.getByRole('button', { name: /確認付款/ }).click();
    await page.getByText('卡片遭拒').waitFor();
    await shot(page, 'TC_3.0-2');
  });
  await flow('TC_3.0-3', '付款：重付成功並顯示房間密碼', async () => {
    await page.getByLabel('卡號').fill('4242 4242 4242 4242');
    await page.getByRole('button', { name: /確認付款/ }).click();
    await page.getByRole('heading', { name: '房間密碼' }).waitFor();
    await shot(page, 'TC_3.0-3');
  });
  await flow('TC_3.0-4', '同一時段已被預約：他人看到該時段不可選', async () => {
    const other = await newPage();
    await login(other, 'user2@judian.local');
    await other.goto(spaceUrl);
    await other.getByText(/已被預約|BOOKED|已預約/).first().waitFor();
    await shot(other, 'TC_3.0-4');
    await other.context().close();
  });
  await flow('TC_4.0-1', '我的訂單：分頁籤與訂單列表', async () => {
    await page.goto(BASE + '/me/bookings');
    await page.waitForTimeout(800);
    await shot(page, 'TC_4.0-1');
  });
  await flow('TC_4.0-2', '取消訂單：顯示預計退款，確認後轉為已取消', async () => {
    await page.goto(BASE + '/me/bookings');
    await page.locator('a[href^="/me/bookings/"], a[href*="/bookings/"]').first().click();
    await page.getByRole('button', { name: '取消訂單' }).click();
    await page.getByText(/將退款|不會退款/).waitFor();
    await shot(page, 'TC_4.0-2');
    await page.getByRole('button', { name: '確認取消' }).click();
    await page.getByText('已取消').first().waitFor();
    await shot(page, 'TC_4.0-2b');
  });
  await page.context().close();
}

// ---------------- TC_5.0 管理後台 ----------------
await tc('TC_5.0-1', '後台：訂單查詢', async (p) => {
  await login(p, 'admin@judian.local');
  await p.goto(BASE + '/admin/bookings');
  await p.waitForTimeout(1000);
  await shot(p, 'TC_5.0-1');
});

await tc('TC_5.0-2', '後台：凍結會員需填原因，解除後恢復', async (p) => {
  await login(p, 'admin@judian.local');
  await p.goto(BASE + '/admin/users');
  await p.getByLabel('Email').fill('user2@judian.local');
  await p.getByRole('button', { name: '查詢' }).click();
  const row = p.getByRole('row', { name: /user2@judian.local/ });
  await row.getByRole('button', { name: '變更狀態' }).click();
  await p.getByLabel('新狀態').selectOption({ label: '凍結' });
  await p.getByLabel('原因（必填）').fill('違反使用規定');
  await shot(p, 'TC_5.0-2');
  await p.getByRole('button', { name: '確認', exact: true }).click();
  await row.getByText('違反使用規定').waitFor();
  await shot(p, 'TC_5.0-2b');
  await row.getByRole('button', { name: '變更狀態' }).click();
  await p.getByLabel('新狀態').selectOption({ label: '正常' });
  await p.getByRole('button', { name: '確認', exact: true }).click();
});

await tc('TC_5.0-3', '權限：一般會員不能進入後台', async (p) => {
  await login(p, 'user1@judian.local');
  await p.goto(BASE + '/admin/users');
  await p.waitForTimeout(800);
  if (/\/admin\/users$/.test(p.url())) throw new Error('未被導離後台');
  await shot(p, 'TC_5.0-3');
});

// ---------------- TC_6.0 通知 ----------------
await tc('TC_6.0-1', '確認信：Mailpit 收到預約成功信', async (p) => {
  await p.goto('http://localhost:8025');
  await p.getByText(/預約成功/).first().waitFor();
  await p.getByText(/預約成功/).first().click();
  await p.waitForTimeout(800);
  await shot(p, 'TC_6.0-1');
});

await browser.close();
fs.writeFileSync(path.join(OUT, 'results.json'), JSON.stringify(results, null, 2));
console.log(results.filter((r) => r.ok).length + '/' + results.length + ' 通過');
