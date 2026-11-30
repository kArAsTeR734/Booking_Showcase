import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createBooking, getBooking, payBooking, type Booking } from '@/entities/booking';
import { saveAttempt, type Attempt } from './attempt';
import { quoteFromBooking } from './booking-quote';
import { CheckoutSessionChangedError, completeBookingAttempt } from './complete-booking-attempt';

vi.mock('@/entities/booking', () => ({
    createBooking: vi.fn(),
    getBooking: vi.fn(),
    payBooking: vi.fn(),
}));
vi.mock('./attempt', () => ({ saveAttempt: vi.fn() }));

const booking: Booking = {
    createdAt: '2026-09-01T12:00:00Z',
    id: 'booking-id',
    number: 'NR-123',
    status: 'pending-payment',
    items: [
        {
            id: 'tent',
            name: 'Палатка',
            category: 'tents',
            imageSrc: '/image.png',
            dailyRate: 900,
            deposit: 3000,
            quantity: 1,
        },
    ],
    period: { start: '2026-09-14', end: '2026-09-17' },
    contacts: { name: 'Иван', phone: '1234567' },
    pickup: { address: 'ул. Лесная, 18', pickupTime: '10:00' },
    services: [],
    totals: { days: 3, rental: 2700, deposit: 3000, services: 0, total: 5700 },
};
const attempt: Attempt = {
    owner: 'owner',
    key: 'attempt-key',
    paid: false,
    body: {
        items: [{ productId: 'tent', quantity: 1 }],
        period: booking.period,
        contacts: booking.contacts,
        serviceIds: [],
    },
    quote: quoteFromBooking(booking),
};
const paidBooking: Booking = { ...booking, status: 'paid' };
beforeEach(() => vi.resetAllMocks());

describe('completeBookingAttempt', () => {
    it('сохраняет ключ до создания, затем серверный снимок и оплату', async () => {
        vi.mocked(createBooking).mockResolvedValue(booking);
        vi.mocked(payBooking).mockResolvedValue(paidBooking);
        const result = await completeBookingAttempt('token', attempt);
        expect(createBooking).toHaveBeenCalledWith('token', attempt.key, attempt.body);
        expect(payBooking).toHaveBeenCalledWith('token', 'booking-id');
        expect(vi.mocked(saveAttempt).mock.calls.map(([value]) => value)).toEqual([
            attempt,
            { ...attempt, id: 'booking-id' },
            { ...attempt, id: 'booking-id', paid: true },
        ]);
        expect(result).toEqual({
            status: 'paid',
            attempt: { ...attempt, id: 'booking-id', paid: true },
        });
    });
    it('после ошибки оплаты сохраняет id и повторяет только оплату', async () => {
        vi.mocked(createBooking).mockResolvedValue(booking);
        vi.mocked(payBooking).mockRejectedValueOnce(new Error('payment failed'));
        await expect(completeBookingAttempt('token', attempt)).rejects.toThrow('payment failed');
        expect(saveAttempt).toHaveBeenLastCalledWith({ ...attempt, id: 'booking-id' });
        vi.mocked(createBooking).mockClear();
        vi.mocked(payBooking).mockResolvedValueOnce(paidBooking);
        await completeBookingAttempt('token', { ...attempt, id: 'booking-id' });
        expect(createBooking).not.toHaveBeenCalled();
        expect(payBooking).toHaveBeenLastCalledWith('token', 'booking-id');
    });
    it('при потере ответа на создание сохраняет ключ и тело', async () => {
        vi.mocked(createBooking).mockRejectedValueOnce(new TypeError('network'));
        await expect(completeBookingAttempt('token', attempt)).rejects.toThrow('network');
        expect(saveAttempt).toHaveBeenCalledOnce();
        expect(saveAttempt).toHaveBeenCalledWith(attempt);
        expect(payBooking).not.toHaveBeenCalled();
    });
    it('восстанавливает старую попытку без суммы и ждёт подтверждения', async () => {
        vi.mocked(getBooking).mockResolvedValue(booking);
        const oldAttempt = { ...attempt, id: 'booking-id', quote: undefined };
        const result = await completeBookingAttempt('token', oldAttempt);
        expect(result).toEqual({ status: 'review', attempt: { ...attempt, id: 'booking-id' } });
        expect(payBooking).not.toHaveBeenCalled();
    });
    it('не оплачивает заказ, если сумма API отличается от показанной', async () => {
        vi.mocked(createBooking).mockResolvedValue({
            ...booking,
            totals: { ...booking.totals, total: 6000 },
        });
        const result = await completeBookingAttempt('token', attempt);
        expect(result.status).toBe('review');
        expect(payBooking).not.toHaveBeenCalled();
    });
    it('после смены сессии сохраняет id, но не отправляет оплату', async () => {
        vi.mocked(createBooking).mockResolvedValue(booking);
        const current = vi.fn().mockReturnValueOnce(true).mockReturnValue(false);
        await expect(completeBookingAttempt('token', attempt, current)).rejects.toBeInstanceOf(
            CheckoutSessionChangedError,
        );
        expect(saveAttempt).toHaveBeenLastCalledWith({ ...attempt, id: 'booking-id' });
        expect(payBooking).not.toHaveBeenCalled();
    });
    it('сохраняет результат уже проведённой оплаты даже после смены сессии', async () => {
        let finishPayment: (value: Booking) => void = () => {};
        const payment = new Promise<Booking>((resolve) => {
            finishPayment = resolve;
        });
        vi.mocked(payBooking).mockReturnValue(payment);
        let sessionCurrent = true;
        const operation = completeBookingAttempt(
            'token',
            { ...attempt, id: 'booking-id' },
            () => sessionCurrent,
        );
        expect(payBooking).toHaveBeenCalledWith('token', 'booking-id');
        sessionCurrent = false;
        finishPayment(paidBooking);
        const result = await operation;
        expect(result).toMatchObject({ status: 'paid', attempt: { id: 'booking-id', paid: true } });
        expect(saveAttempt).toHaveBeenLastCalledWith({ ...attempt, id: 'booking-id', paid: true });
    });
    it('не оплачивает повторно снимок, уже оплаченный API', async () => {
        vi.mocked(createBooking).mockResolvedValue(paidBooking);
        const result = await completeBookingAttempt('token', attempt);
        expect(payBooking).not.toHaveBeenCalled();
        expect(result).toMatchObject({ status: 'paid', attempt: { id: 'booking-id', paid: true } });
    });
    it('не помечает попытку оплаченной при неподтверждённом ответе', async () => {
        vi.mocked(payBooking).mockResolvedValue(booking);
        await expect(
            completeBookingAttempt('token', { ...attempt, id: 'booking-id' }),
        ).rejects.toThrow('Payment not confirmed');
        expect(saveAttempt).toHaveBeenCalledOnce();
    });
});
