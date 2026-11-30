'use client';
import { createContext, useContext, useRef, useState, type ReactNode, type RefObject } from 'react';
import type { RentalContact } from '@/shared/contracts';

type DraftContext = {
    draft: RentalContact;
    setDraft: (draft: RentalContact) => void;
    unavailable: string[];
    setUnavailable: (ids: string[]) => void;
    isPending: boolean;
    setPending: (pending: boolean) => void;
    busyRef: RefObject<boolean>;
};
const Context = createContext<DraftContext | null>(null);
export function CheckoutDraftProvider({ children }: { children: ReactNode }) {
    const [draft, setDraft] = useState<RentalContact>({ name: '', phone: '' });
    const [unavailable, setUnavailable] = useState<string[]>([]);
    const [isPending, setPending] = useState(false);
    const busyRef = useRef(false);
    return (
        <Context.Provider
            value={{ draft, setDraft, unavailable, setUnavailable, isPending, setPending, busyRef }}
        >
            {children}
        </Context.Provider>
    );
}
export function useCheckoutDraft() {
    const value = useContext(Context);
    if (!value) throw new Error('CheckoutDraftProvider is missing');
    return value;
}
