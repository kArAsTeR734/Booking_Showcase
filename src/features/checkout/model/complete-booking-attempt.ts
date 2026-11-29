import { createBooking, payBooking } from '@/entities/booking';
import { saveAttempt, type Attempt } from './attempt';

export async function completeBookingAttempt(
    token: string,
    initialAttempt: Attempt,
): Promise<Attempt & { id: string; paid: true }> {
    let attempt = initialAttempt;
    saveAttempt(attempt);

    if (!attempt.id) {
        const booking = await createBooking(token, attempt.key, attempt.body);
        attempt = { ...attempt, id: booking.id };
        saveAttempt(attempt);

        if (booking.status === 'paid') {
            const paidAttempt = { ...attempt, id: booking.id, paid: true as const };
            saveAttempt(paidAttempt);
            return paidAttempt;
        }
    }

    if (!attempt.id) throw new Error('Booking ID is missing');
    const booking = await payBooking(token, attempt.id);
    if (booking.status !== 'paid') throw new Error('Payment not confirmed');

    const paidAttempt = { ...attempt, id: booking.id, paid: true as const };
    saveAttempt(paidAttempt);
    return paidAttempt;
}
