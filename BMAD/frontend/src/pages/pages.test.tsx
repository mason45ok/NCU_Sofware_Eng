import { MantineProvider } from '@mantine/core';
import { Notifications } from '@mantine/notifications';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetCsrf } from '../api/client';
import { LoginPage, RegisterPage } from './auth';
import { BookPage } from './BookPage';
import { BookingDetailPage } from './BookingDetailPage';
import { HomePage } from './HomePage';
import { PayPage } from './PayPage';
import { ProfilePage } from './ProfilePage';

type Reply = { status?: number; body: unknown };
let routes: Record<string, Reply>;
let calls: string[];

const json = (r: Reply) =>
  new Response(JSON.stringify(r.body), {
    status: r.status ?? 200,
    headers: { 'Content-Type': 'application/json' },
  });

beforeEach(() => {
  resetCsrf();
  calls = [];
  routes = { 'GET /auth/csrf': { body: { csrf_token: 't' } } };
  vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
    const key = `${init?.method ?? 'GET'} ${url.replace('/api/v1', '').split('?')[0]}`;
    calls.push(key);
    return json(routes[key] ?? { body: {} });
  });
});
afterEach(() => vi.unstubAllGlobals());

function show(element: React.ReactNode, path = '/', url = path) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <MantineProvider>
      <Notifications />
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={[url]}>
          <Routes>
            <Route path={path} element={element} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </MantineProvider>,
  );
}

const me = (extra: object = {}) => ({
  body: {
    user: {
      user_id: 1,
      email: 'a@test.local',
      name: '會員',
      phone: null,
      role: 'USER',
      status: 'ACTIVE',
      email_verified: true,
      has_password: true,
      ...extra,
    },
  },
});

const booking = (extra: object = {}) => ({
  body: {
    booking_id: 1,
    booking_no: 'B1',
    status: 'PENDING_PAYMENT',
    space_id: 1,
    space_name: '會議室',
    branch_name: '場館',
    branch_address: '地址',
    branch_phone: '03',
    entry_guide: '輸入密碼',
    start_at: '2030-01-01T02:00:00Z',
    end_at: '2030-01-01T04:00:00Z',
    hours: 2,
    attendees: 2,
    note: null,
    total_amount: 600,
    net_paid: 0,
    expires_at: new Date(Date.now() + 600_000).toISOString(),
    reschedule_count: 0,
    payments: [],
    access_code: null,
    can_cancel: false,
    can_reschedule: false,
    can_review: false,
    reviewed: false,
    cancel_reason: null,
    ...extra,
  },
});

describe('表單驗證（FR-01、FR-03、BR-22）', () => {
  it('註冊：空白與弱密碼顯示欄位錯誤，且不送出請求', async () => {
    show(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('密碼'), 'abc');
    await user.click(screen.getByRole('button', { name: '註冊' }));
    expect(await screen.findByText('請輸入 email')).toBeInTheDocument();
    expect(screen.getByText('請輸入姓名')).toBeInTheDocument();
    expect(screen.getByText('密碼至少 8 碼')).toBeInTheDocument();
    expect(calls).not.toContain('POST /auth/register');
  });

  it('註冊：資料正確時送出並顯示「請查收信件」', async () => {
    routes['POST /auth/register'] = { status: 201, body: { message: 'ok' } };
    show(<RegisterPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email'), 'a@test.local');
    await user.type(screen.getByLabelText('姓名'), '會員');
    await user.type(screen.getByLabelText('密碼'), 'Passw0rd!');
    await user.click(screen.getByRole('button', { name: '註冊' }));
    expect(await screen.findByRole('heading', { name: '請查收信件' })).toBeInTheDocument();
  });

  it('登入：帳號鎖定時顯示錯誤與剩餘時間（FR-03）', async () => {
    routes['POST /auth/login'] = {
      status: 423,
      body: {
        error: {
          code: 'ACCOUNT_LOCKED',
          message: '帳號暫時鎖定',
          details: { locked_until: new Date(Date.now() + 14 * 60_000 + 30_000).toISOString() },
        },
      },
    };
    show(<LoginPage />);
    const user = userEvent.setup();
    await user.type(screen.getByLabelText('Email'), 'a@test.local');
    await user.type(screen.getByLabelText('密碼'), 'x');
    await user.click(screen.getByRole('button', { name: '登入' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/帳號暫時鎖定.*剩餘 14 分/);
  });
});

describe('預約與付款頁（FR-02、FR-20～22）', () => {
  it('未驗證 email 的會員在預約頁看到提示', async () => {
    routes['GET /auth/me'] = me({ email_verified: false });
    routes['GET /spaces/1'] = { body: { name: '會議室', capacity: 8, branch: { name: '場館' } } };
    show(<BookPage />, '/book/:spaceId', '/book/1');
    expect(await screen.findByText('尚未驗證 email')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '送出預約並前往付款' })).toBeDisabled();
  });

  it('付款遭拒時顯示「卡片遭拒」並可重付（BR-09）', async () => {
    routes['GET /bookings/1'] = booking();
    routes['POST /bookings/1/pay'] = { body: { status: 'FAILED', reason: 'CARD_DECLINED' } };
    show(<PayPage />, '/bookings/:id/pay', '/bookings/1/pay');
    const user = userEvent.setup();
    await user.click(await screen.findByRole('button', { name: /確認付款/ }));
    expect(await screen.findByText('卡片遭拒')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /確認付款/ })).toBeEnabled();
  });

  it('超過付款期限顯示「訂單已失效」，沒有付款按鈕（BR-08）', async () => {
    routes['GET /bookings/1'] = booking({ status: 'EXPIRED' });
    show(<PayPage />, '/bookings/:id/pay', '/bookings/1/pay');
    expect(await screen.findByText('訂單已失效')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /確認付款/ })).toBeNull();
  });
});

describe('訂單詳細與個人資料（FR-31、FR-08）', () => {
  it.each([
    ['NOT_YET_VALID', /尚未生效（將於 .* 生效）/],
    ['EXPIRED', /已失效/],
    ['REVOKED', /已撤銷/],
  ])('房間密碼狀態 %s 顯示中文且不顯示密碼（BR-11）', async (state, text) => {
    routes['GET /bookings/1'] = booking({
      status: 'CONFIRMED',
      access_code: {
        state,
        code: null,
        valid_from: '2030-01-01T01:50:00Z',
        valid_until: '2030-01-01T04:00:00Z',
      },
    });
    show(<BookingDetailPage />, '/me/bookings/:id', '/me/bookings/1');
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('房間密碼有效時顯示密碼', async () => {
    routes['GET /bookings/1'] = booking({
      status: 'CONFIRMED',
      access_code: {
        state: 'VALID',
        code: '123456',
        valid_from: '2030-01-01T01:50:00Z',
        valid_until: '2030-01-01T04:00:00Z',
      },
    });
    show(<BookingDetailPage />, '/me/bookings/:id', '/me/bookings/1');
    expect(await screen.findByText('123456')).toBeInTheDocument();
  });

  it('只用 Google 登入者顯示「設定密碼」，而不是變更密碼', async () => {
    routes['GET /auth/me'] = me({ has_password: false });
    show(<ProfilePage />);
    expect(await screen.findByRole('button', { name: '寄送設定密碼信' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: '變更密碼' })).toBeNull();
  });
});

describe('定位搜尋（FR-11）', () => {
  it('拒絕定位時提示改用手動搜尋，搜尋表單仍在', async () => {
    routes['GET /spaces'] = { body: { items: [], total: 0, page: 1, page_size: 12 } };
    routes['GET /catalog/filters'] = { body: { cities: {}, equipment: [] } };
    Object.defineProperty(navigator, 'geolocation', {
      configurable: true,
      value: { getCurrentPosition: (_ok: unknown, fail: () => void) => fail() },
    });
    show(<HomePage />);
    await userEvent.setup().click(screen.getByRole('button', { name: '附近的空間' }));
    await waitFor(() => expect(screen.getByText(/無法取得定位/)).toBeInTheDocument());
    expect(screen.getByRole('button', { name: '搜尋' })).toBeEnabled();
  });
});
