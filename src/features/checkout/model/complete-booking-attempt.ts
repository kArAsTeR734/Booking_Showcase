import { createBooking, getBooking, payBooking } from '@/entities/booking';
import { saveAttempt, type Attempt } from './attempt';
import { quoteFromBooking, quoteTotalsMatch } from './booking-quote';

export class CheckoutSessionChangedError extends Error {}

type CheckoutResult =
    | { status: 'paid'; attempt: Attempt & { id: string; paid: true } }
    | { status: 'review'; attempt: Attempt & { id: string } };

export async function completeBookingAttempt(
    token: string,
    initialAttempt: Attempt,
    isSessionCurrent: () => boolean = () => true,
): Promise<CheckoutResult> {
    let attempt = initialAttempt;
    saveAttempt(attempt);
    if (!isSessionCurrent()) throw new CheckoutSessionChangedError();

    if (!attempt.id || !attempt.quote) {
        const booking = attempt.id
            ? await getBooking(token, attempt.id)
            : await createBooking(token, attempt.key, attempt.body);
        const quote = quoteFromBooking(booking);
        const needsReview = !attempt.quote || !quoteTotalsMatch(attempt.quote, quote);
        attempt = { ...attempt, id: booking.id, quote };
        saveAttempt(attempt);

        if (booking.status === 'paid') {
            const paidAttempt = { ...attempt, id: booking.id, paid: true as const };
            saveAttempt(paidAttempt);
            return { status: 'paid', attempt: paidAttempt };
        }
        if (!isSessionCurrent()) throw new CheckoutSessionChangedError();
        if (needsReview) return { status: 'review', attempt: { ...attempt, id: booking.id } };
    }

    if (!attempt.id) throw new Error('Booking ID is missing');
    if (!isSessionCurrent()) throw new CheckoutSessionChangedError();
    const booking = await payBooking(token, attempt.id);
    if (booking.status !== 'paid') throw new Error('Payment not confirmed');

    const paidAttempt = { ...attempt, id: booking.id, paid: true as const };
    saveAttempt(paidAttempt);
    return { status: 'paid', attempt: paidAttempt };
}
