'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useCallback, type ReactNode } from 'react';
import { bookingKeys } from '@/entities/booking';
import { UserSessionProvider, type Session } from '@/entities/user';
import { QueryProvider } from './query-provider';

export function AppProviders({ children }: { children: ReactNode }) {
    return (
        <QueryProvider>
            <SessionWithBookingCache>{children}</SessionWithBookingCache>
        </QueryProvider>
    );
}

function SessionWithBookingCache({ children }: { children: ReactNode }) {
    const queryClient = useQueryClient();
    const clearBookingCache = useCallback(
        ({ user }: Session) => {
            const filter = { queryKey: bookingKeys.owner(user.id) };
            void queryClient.cancelQueries(filter);
            queryClient.removeQueries(filter);
        },
        [queryClient],
    );

    return <UserSessionProvider onSessionEnd={clearBookingCache}>{children}</UserSessionProvider>;
}
