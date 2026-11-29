import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createBooking, payBooking, type Booking } from '@/entities/booking';
import { saveAttempt, type Attempt } from './attempt';
import { completeBookingAttempt } from './complete-booking-attempt';

vi.mock('@/entities/booking', () => ({ createBooking: vi.fn(), payBooking: vi.fn() }));
vi.mock('./attempt', () => ({ saveAttempt: vi.fn() }));

const attempt: Attempt = {
    owner: 'owner',
    key: 'attempt-key',
    paid: false,
    body: {
        items: [{ productId: 'tent', quantity: 1 }],
        period: { start: '2026-09-14', end: '2026-09-17' },
        contacts: { name: 'Иван', phone: '1234567' },
        serviceIds: [],
    },
};
const booking: Booking = {
    id: 'booking-id',
    number: 'NR-123',
    status: 'pending-payment',
    items: [],
    period: attempt.body.period,
    contacts: attempt.body.contacts,
    pickup: { address: 'ул. Лесная, 18', pickupTime: '10:00', returnTime: '18:00' },
    services: [],
    totals: { days: 3, rental: 0, deposit: 0, services: 0, total: 0 },
};
const paidBooking: Booking = { ...booking, status: 'paid' };

beforeEach(() => vi.resetAllMocks());

describe('completeBookingAttempt', () => {
    it('сохраняет ключ до создания, затем id и оплату', async () => {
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
        expect(result).toEqual({ ...attempt, id: 'booking-id', paid: true });
    });

    it('после ошибки оплаты сохраняет id для повтора без создания новой брони', async () => {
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

    it('при потере ответа на создание сохраняет тот же ключ и тело для явного повтора', async () => {
        vi.mocked(createBooking).mockRejectedValueOnce(new TypeError('network'));
        await expect(completeBookingAttempt('token', attempt)).rejects.toThrow('network');
        expect(saveAttempt).toHaveBeenCalledOnce();
        expect(saveAttempt).toHaveBeenCalledWith(attempt);
        expect(payBooking).not.toHaveBeenCalled();
    });

    it('не отправляет оплату повторно, если создание вернуло оплаченный снимок', async () => {
        vi.mocked(createBooking).mockResolvedValue(paidBooking);
        const result = await completeBookingAttempt('token', attempt);
        expect(payBooking).not.toHaveBeenCalled();
        expect(result).toMatchObject({ id: 'booking-id', paid: true });
    });

    it('не помечает попытку оплаченной при неподтверждённом ответе оплаты', async () => {
        vi.mocked(payBooking).mockResolvedValue(booking);

        await expect(
            completeBookingAttempt('token', { ...attempt, id: 'booking-id' }),
        ).rejects.toThrow('Payment not confirmed');
        expect(saveAttempt).toHaveBeenCalledOnce();
        expect(saveAttempt).toHaveBeenCalledWith({ ...attempt, id: 'booking-id' });
    });
});
