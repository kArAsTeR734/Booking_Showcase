import { MockApiError } from '@/shared/api';

export async function withSessionRecovery<T>(
    token: string,
    request: (token: string) => Promise<T>,
    {
        refresh,
        onRejected,
        onUnauthorized,
        afterRefresh = request,
    }: {
        refresh: () => Promise<string>;
        onRejected: () => void;
        onUnauthorized?: () => void;
        afterRefresh?: (token: string) => Promise<T>;
    },
) {
    try {
        return await request(token);
    } catch (error) {
        if (!(error instanceof MockApiError) || error.status !== 401) throw error;
    }

    onUnauthorized?.();
    try {
        return await afterRefresh(await refresh());
    } catch (error) {
        if (error instanceof MockApiError && error.status === 401) onRejected();
        throw error;
    }
}
