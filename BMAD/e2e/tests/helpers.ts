import { expect, type Page } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(__dirname, '../..');
const compose = (...args: string[]) =>
  execFileSync('docker', ['compose', 'exec', '-T', ...args], { cwd: ROOT, encoding: 'utf8' });

/** 測試全部來自同一 IP，開始前清掉登入限流計數（NFR-02 本身由後端測試驗證）。 */
export const resetRateLimit = () => void compose('redis', 'redis-cli', 'flushall');

/** 只用於準備測試情境（例如讓訂單變成已完成），不用來取代畫面操作。 */
export const sql = (statement: string) =>
  compose('db', 'psql', '-U', 'app', '-d', 'judian', '-v', 'ON_ERROR_STOP=1', '-tAc', statement);

export async function login(page: Page, email: string, password = 'Passw0rd!') {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('密碼').fill(password);
  await page.getByRole('button', { name: '登入' }).click();
  await expect(page.getByRole('link', { name: '登入', exact: true })).toHaveCount(0);
}

/** 從 Mailpit 取得寄給指定信箱的最新一封信中的連結。 */
export async function linkFromMail(page: Page, to: string, pathPart: string): Promise<string> {
  let link = '';
  await expect
    .poll(
      async () => {
        const found = await page.request.get(
          `http://localhost:8025/api/v1/search?query=${encodeURIComponent('to:' + to)}`,
        );
        const list = (await found.json()) as { messages: { ID: string }[] };
        for (const m of list.messages) {
          const res = await page.request.get(`http://localhost:8025/api/v1/message/${m.ID}`);
          const text = ((await res.json()) as { Text: string }).Text;
          const match = text.match(new RegExp(`https?://\\S*${pathPart}\\?token=[\\w-]+`));
          if (match) {
            link = match[0];
            return true;
          }
        }
        return false;
      },
      { timeout: 15_000 },
    )
    .toBe(true);
  return link;
}

export const dateAfter = (days: number) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(
    new Date(Date.now() + days * 86_400_000),
  );
