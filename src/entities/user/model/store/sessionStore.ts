import { createStore } from 'zustand/vanilla';
import type { User } from '../types/user.types';
import { removeSessionToken, saveSessionToken } from '../utils/session-token';

export type Session = { token: string; user: User };
export type SessionStore = {
    session: Session | null;
    status: 'checking' | 'authenticated' | 'guest' | 'error';
    setSession: (session: Session) => void;
    setSessionIfCurrent: (expected: Session, renewed: Session) => boolean;
    logoutIfCurrent: (expected: Session) => boolean;
    logout: () => void;
    retry: () => void;
};

export const createSessionStore = () =>
    createStore<SessionStore>()((set, get) => ({
        session: null,
        status: 'checking',
        retry: () => {},
        setSession: (session) => set({ session, status: 'authenticated' }),
        setSessionIfCurrent: (expected, renewed) => {
            if (get().session !== expected) return false;
            saveSessionToken(renewed.token);
            set({ session: renewed, status: 'authenticated' });
            return true;
        },
        logoutIfCurrent: (expected) => {
            if (get().session !== expected) return false;
            get().logout();
            return true;
        },
        logout: () => {
            removeSessionToken();
            set({ session: null, status: 'guest' });
        },
    }));
