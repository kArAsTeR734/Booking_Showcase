import { expect, it, vi } from 'vitest';
import { MockApiError } from '@/shared/api';
import { withSessionRecovery } from './with-session-recovery';

const expired = new MockApiError(401);

it('проверяет сессию и повторяет чтение один раз', async () => {
    const request = vi.fn().mockRejectedValueOnce(expired).mockResolvedValueOnce('booking');
    const refresh = vi.fn().mockResolvedValue('renewed');
    const onRejected = vi.fn();

    await expect(withSessionRecovery('old', request, { refresh, onRejected })).resolves.toBe(
        'booking',
    );
    expect(request.mock.calls).toEqual([['old'], ['renewed']]);
    expect(refresh).toHaveBeenCalledOnce();
    expect(onRejected).not.toHaveBeenCalled();
});

it.each([true, false])(
    'завершает сессию при повторном 401 (на проверке: %s)',
    async (refreshFails) => {
        const request = vi.fn().mockRejectedValue(expired);
        const refresh = vi.fn(() =>
            refreshFails ? Promise.reject(expired) : Promise.resolve('renewed'),
        );
        const onRejected = vi.fn();

        await expect(withSessionRecovery('old', request, { refresh, onRejected })).rejects.toBe(
            expired,
        );
        expect(request).toHaveBeenCalledTimes(refreshFails ? 1 : 2);
        expect(onRejected).toHaveBeenCalledOnce();
    },
);

it('после сбоя отмены позволяет проверить статус отдельным запросом', async () => {
    const request = vi.fn().mockRejectedValue(expired);
    const refresh = vi.fn().mockResolvedValue('renewed');
    const afterRefresh = vi.fn().mockResolvedValue('confirmed');
    const onUnauthorized = vi.fn();

    await expect(
        withSessionRecovery('old', request, {
            refresh,
            afterRefresh,
            onUnauthorized,
            onRejected: vi.fn(),
        }),
    ).resolves.toBe('confirmed');
    expect(request).toHaveBeenCalledOnce();
    expect(onUnauthorized).toHaveBeenCalledBefore(refresh);
    expect(afterRefresh).toHaveBeenCalledWith('renewed');
});

it('передаёт временный сбой проверки без завершения сессии', async () => {
    const networkError = new TypeError('offline');
    const request = vi.fn().mockRejectedValue(expired);
    const refresh = vi.fn().mockRejectedValue(networkError);
    const onRejected = vi.fn();

    await expect(withSessionRecovery('old', request, { refresh, onRejected })).rejects.toBe(
        networkError,
    );
    expect(request).toHaveBeenCalledOnce();
    expect(onRejected).not.toHaveBeenCalled();
});
