import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '../types/session-schema';
import { createSessionStore } from './sessionStore';

const user = { id: 'user-a', name: 'Алексей', surname: 'Иванов', email: 'a@example.com' };
const first: Session = { token: 'token-a', user };
const renewed: Session = { token: 'token-renewed', user };
const other: Session = {
    token: 'token-b',
    user: { ...user, id: 'user-b', email: 'b@example.com' },
};
let storage: Map<string, string>;
beforeEach(() => {
    storage = new Map();
    vi.stubGlobal('sessionStorage', {
        setItem: (key: string, value: string) => storage.set(key, value),
        removeItem: (key: string) => storage.delete(key),
    });
});
afterEach(() => vi.unstubAllGlobals());

describe('защита от устаревших ответов сессии', () => {
    it('игнорирует успешный refresh и 401 старого аккаунта после входа другого', () => {
        const store = createSessionStore();
        store.getState().setSession(first);
        store.getState().setSession(other);
        storage.set('rental-session-token', other.token);
        expect(store.getState().setSessionIfCurrent(first, renewed)).toBe(false);
        expect(store.getState().logoutIfCurrent(first)).toBe(false);
        expect(store.getState().session).toBe(other);
        expect(storage.get('rental-session-token')).toBe(other.token);
    });
    it('не восстанавливает сессию после явного выхода', () => {
        const store = createSessionStore();
        store.getState().setSession(first);
        store.getState().logout();
        expect(store.getState().setSessionIfCurrent(first, renewed)).toBe(false);
        expect(store.getState().status).toBe('guest');
        expect(storage.has('rental-session-token')).toBe(false);
    });
    it('обновляет и завершает только актуальную сессию', () => {
        const store = createSessionStore();
        store.getState().setSession(first);
        expect(store.getState().setSessionIfCurrent(first, renewed)).toBe(true);
        expect(storage.get('rental-session-token')).toBe(renewed.token);
        expect(store.getState().logoutIfCurrent(renewed)).toBe(true);
        expect(store.getState().session).toBeNull();
    });
});
