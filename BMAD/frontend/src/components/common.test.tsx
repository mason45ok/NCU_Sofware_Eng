import { MantineProvider } from '@mantine/core';
import { act, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { Empty, ErrorAlert, QueryState, StatusBadge, useCountdown } from './common';

const wrap = (ui: React.ReactNode) => render(<MantineProvider>{ui}</MantineProvider>);

describe('共用元件', () => {
  it('QueryState：載入中不顯示內容', () => {
    wrap(
      <QueryState loading error={null}>
        內容
      </QueryState>,
    );
    expect(screen.queryByText('內容')).toBeNull();
  });

  it('QueryState：錯誤時顯示錯誤訊息（告知下一步）', () => {
    wrap(
      <QueryState loading={false} error={new ApiError('X', '請重新登入', 401)}>
        內容
      </QueryState>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('請重新登入');
  });

  it('QueryState：正常時顯示內容', () => {
    wrap(
      <QueryState loading={false} error={null}>
        內容
      </QueryState>,
    );
    expect(screen.getByText('內容')).toBeInTheDocument();
  });

  it('ErrorAlert：沒有錯誤不顯示；未知錯誤用預設訊息', () => {
    const { rerender } = wrap(<ErrorAlert error={null} />);
    expect(screen.queryByRole('alert')).toBeNull();
    rerender(
      <MantineProvider>
        <ErrorAlert error={new Error('boom')} />
      </MantineProvider>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('稍後再試');
  });

  it('Empty 顯示文字', () => {
    wrap(<Empty text="目前沒有訂單" />);
    expect(screen.getByText('目前沒有訂單')).toBeInTheDocument();
  });

  it('StatusBadge：已知狀態顯示中文，未知狀態顯示原文', () => {
    wrap(
      <>
        <StatusBadge status="CONFIRMED" />
        <StatusBadge status="WEIRD" />
      </>,
    );
    expect(screen.getByText('已確認')).toBeInTheDocument();
    expect(screen.getByText('WEIRD')).toBeInTheDocument();
  });
});

describe('useCountdown（BR-08：付款倒數）', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-20T00:00:00Z'));
  });
  afterEach(() => vi.useRealTimers());

  it('回傳剩餘秒數並每秒遞減，到 0 為止', () => {
    const { result } = renderHook(() => useCountdown('2026-11-20T00:00:03Z'));
    expect(result.current).toBe(3);
    act(() => void vi.advanceTimersByTime(1000));
    expect(result.current).toBe(2);
    act(() => void vi.advanceTimersByTime(5000));
    expect(result.current).toBe(0);
  });

  it('目標已過去或未提供時為 0', () => {
    expect(renderHook(() => useCountdown('2026-11-19T00:00:00Z')).result.current).toBe(0);
    expect(renderHook(() => useCountdown(undefined)).result.current).toBe(0);
  });
});
