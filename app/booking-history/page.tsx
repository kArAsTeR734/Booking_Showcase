import { BookingHistoryPage } from '@/pages/booking-history';

export default async function Page({
    searchParams,
}: {
    searchParams: Promise<{
        status?: string | string[];
        period?: string | string[];
    }>;
}) {
    const { status, period } = await searchParams;
    return (
        <BookingHistoryPage
            initialView={status === 'cancelled' && period === 'all' ? 'cancelled' : 'recent'}
        />
    );
}
