'use client';

import { requestMock } from '@/shared/api';
import type { Session } from '../store/sessionStore';
import { sessionSchema } from '../types/session-schema';
import { withSessionRecovery } from '../utils/with-session-recovery';
import { useSessionStoreApi } from './use-session-store';

export function useSessionRecovery() {
    const store = useSessionStoreApi();

    return function run<T>(
        session: Session,
        request: (token: string) => Promise<T>,
        options: {
            signal?: AbortSignal;
            onUnauthorized?: () => void;
            afterRefresh?: (token: string) => Promise<T>;
        } = {},
    ) {
        const { signal, onUnauthorized, afterRefresh } = options;
        let current = session;

        return withSessionRecovery(session.token, request, {
            onUnauthorized,
            afterRefresh,
            onRejected: () => {
                if (!signal?.aborted) store.getState().logoutIfCurrent(current);
            },
            refresh: async () => {
                const response = await requestMock('/session/refresh', {
                    method: 'POST',
                    headers: { Authorization: `Bearer ${current.token}` },
                    signal,
                });
                const renewed = sessionSchema.parse(await response.json());
                signal?.throwIfAborted();
                if (store.getState().session !== current)
                    throw new DOMException('Session changed', 'AbortError');
                if (renewed.user.id !== current.user.id) {
                    store.getState().logoutIfCurrent(current);
                    throw new DOMException('Session owner changed', 'AbortError');
                }
                if (renewed.token !== current.token) {
                    store.getState().setSessionIfCurrent(current, renewed);
                    current = renewed;
                }
                return current.token;
            },
        });
    };
}
