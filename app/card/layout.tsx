import { CheckoutDraftProvider } from '@/features/checkout';
import type { ReactNode } from 'react';
export default function Layout({ children }: { children: ReactNode }) {
    return <CheckoutDraftProvider>{children}</CheckoutDraftProvider>;
}
