import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, api, newKey, resetCsrf } from './client';

type Reply = { status: number; body: unknown };

function mockFetch(replies: Reply[]) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fn = vi.fn(async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init });
    const r = replies.shift() ?? { status: 200, body: {} };
    return { ok: r.status < 400, status: r.status, json: async () => r.body } as Response;
  });
  vi.stubGlobal('fetch', fn);
  return calls;
}

const header = (call: { init: RequestInit }, name: string) =>
  (call.init.headers as Record<string, string>)[name];

beforeEach(() => resetCsrf());
afterEach(() => vi.unstubAllGlobals());

describe('API 用戶端（E1-S3：統一錯誤格式與 CSRF）', () => {
  it('GET 不帶 CSRF，查詢參數略過空值並把陣列用逗號串接', async () => {
    const calls = mockFetch([{ status: 200, body: { ok: 1 } }]);
    await api.get('/spaces', { city: '桃園市', q: '', people: undefined, eq: [1, 2], none: [] });
    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(`/api/v1/spaces?city=${encodeURIComponent('桃園市')}&eq=1%2C2`);
    expect(header(calls[0], 'X-CSRFToken')).toBeUndefined();
  });

  it('修改請求先取得 CSRF token 並帶上 X-CSRFToken，之後沿用', async () => {
    const calls = mockFetch([
      { status: 200, body: { csrf_token: 'tok' } },
      { status: 200, body: {} },
      { status: 200, body: {} },
    ]);
    await api.post('/bookings', { a: 1 });
    await api.post('/bookings', { a: 2 });
    expect(calls.map((c) => c.url)).toEqual([
      '/api/v1/auth/csrf',
      '/api/v1/bookings',
      '/api/v1/bookings',
    ]);
    expect(header(calls[1], 'X-CSRFToken')).toBe('tok');
    expect(header(calls[2], 'X-CSRFToken')).toBe('tok');
  });

  it('錯誤回應轉為 ApiError，帶錯誤碼、訊息與狀態碼', async () => {
    mockFetch([
      { status: 200, body: { csrf_token: 't' } },
      { status: 409, body: { error: { code: 'SLOT_TAKEN', message: '時段已被預約', details: {} } } },
    ]);
    const err = await api.post('/bookings', {}).catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ code: 'SLOT_TAKEN', message: '時段已被預約', status: 409 });
  });

  it('非預期的錯誤格式：UNKNOWN 與預設訊息', async () => {
    mockFetch([{ status: 500, body: 'oops' }]);
    const err = (await api.get('/spaces').catch((e) => e)) as Error;
    expect(err).toMatchObject({ code: 'UNKNOWN', status: 500 });
    expect(err.message).toContain('稍後再試');
  });

  it('403 FORBIDDEN 時重新取得 CSRF 並重試一次', async () => {
    const calls = mockFetch([
      { status: 200, body: { csrf_token: 'old' } },
      { status: 403, body: { error: { code: 'FORBIDDEN', message: 'x', details: {} } } },
      { status: 200, body: { csrf_token: 'new' } },
      { status: 200, body: { done: true } },
    ]);
    const res = await api.post<{ done: boolean }>('/bookings', {});
    expect(res.done).toBe(true);
    expect(header(calls[3], 'X-CSRFToken')).toBe('new');
  });

  it('重試仍失敗就丟出錯誤，不無限重試', async () => {
    mockFetch([
      { status: 200, body: { csrf_token: 'a' } },
      { status: 403, body: { error: { code: 'FORBIDDEN', message: 'no', details: {} } } },
      { status: 200, body: { csrf_token: 'b' } },
      { status: 403, body: { error: { code: 'FORBIDDEN', message: 'no', details: {} } } },
    ]);
    await expect(api.post('/bookings', {})).rejects.toMatchObject({ code: 'FORBIDDEN' });
  });

  it('newKey 每次不同（BR-09：每個操作一個冪等鍵）', () => {
    expect(newKey()).not.toBe(newKey());
  });
});
