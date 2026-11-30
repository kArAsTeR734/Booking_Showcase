import { StatusBadge } from '@/shared/ui';
import { bookingStatusLabels, type BookingHistoryStatus } from '../../model/booking';

const variants = {
    confirmed: 'success',
    completed: 'available',
    cancelled: 'unavailable',
} as const;

export function BookingStatusBadge({ status }: { status: BookingHistoryStatus }) {
    return <StatusBadge variant={variants[status]}>{bookingStatusLabels[status]}</StatusBadge>;
}
