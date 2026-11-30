import { z } from 'zod';
import type {
    Booking,
    BookingHistoryItem,
    BookingHistoryStatus,
    CheckoutOptions,
} from '@/entities/booking';
import { calculateCart } from '@/entities/cart/index.server';
import { calendarDate } from '@/shared/lib';
import { getProduct, listProducts } from './catalog';

type RouteContext = { params: Promise<{ path: string[] }> };
const options = {
    pickup: { address: 'ул. Лесная, 18', pickupTime: '10:00' },
    services: [
        { id: 'insurance', name: 'Страховка', price: 390 },
        { id: 'cleaning', name: 'Финальная чистка', price: 250 },
    ],
} satisfies CheckoutOptions;
const pickupTimeZone = 'Europe/Volgograd';
const bookingInput = z
    .object({
        items: z
            .array(
                z.object({
                    productId: z.string().min(1),
                    quantity: z.number().int().positive().safe(),
                }),
            )
            .min(1),
        period: z
            .object({ start: z.iso.date(), end: z.iso.date() })
            .refine(({ start, end }) => start < end),
        contacts: z.object({
            name: z.string().trim().min(1),
            phone: z
                .string()
                .regex(/^\+?[\d ()-]+$/)
                .refine((v) => {
                    const n = v.replace(/\D/g, '').length;
                    return n >= 7 && n <= 15;
                }),
        }),
        serviceIds: z
            .array(z.enum(['insurance', 'cleaning']))
            .refine((ids) => new Set(ids).size === ids.length),
    })
    .refine(({ items }) => new Set(items.map((item) => item.productId)).size === items.length);
type User = { id: string; name: string; surname: string; email: string };
type StoredBooking = Booking &
    (
        | { status: 'pending-payment'; historyStatus?: never }
        | { status: 'paid'; historyStatus: BookingHistoryStatus }
    );
type Account = {
    user: User;
    password: string;
    bookings: Map<string, { body: string; booking: StoredBooking }>;
};
const accounts = new Map<string, Account>();
const sessions = new Map<string, Account>();
function privateJson(body: unknown, status = 200) {
    return Response.json(body, { status, headers: { 'Cache-Control': 'private, no-store' } });
}
function error(status: number, code: string, details: Record<string, unknown> = {}) {
    return privateJson({ code, ...details }, status);
}
function getSession(request: Request) {
    const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    const account = token ? sessions.get(token) : undefined;
    return token && account ? { token, account } : undefined;
}

function updateHistoryStatus(booking: StoredBooking, today: string) {
    if (booking.historyStatus === 'confirmed' && booking.period.end < today) {
        booking.historyStatus = 'completed';
    }
}

export async function GET(request: Request, context: RouteContext) {
    const [resource, id, ...rest] = (await context.params).path;
    if (rest.length) return error(404, 'NOT_FOUND');
    if (resource === 'products' && !id)
        return Response.json(listProducts(new URL(request.url).searchParams));
    if (resource === 'products' && id) {
        const product = getProduct(id);
        return product ? Response.json(product) : error(404, 'NOT_FOUND');
    }
    if (resource === 'checkout-options' && !id) return Response.json(options);
    if (process.env.NODE_ENV === 'production') return error(404, 'NOT_FOUND');
    if (resource === 'bookings') {
        const session = getSession(request);
        if (!session || request.headers.get('x-mock-scenario') === 'expired-session')
            return error(401, 'SESSION_EXPIRED');
        const bookings = [...session.account.bookings.values()].map(({ booking }) => booking);
        const today = calendarDate(new Date(), pickupTimeZone);
        if (id) {
            const booking = bookings.find((entry) => entry.id === id);
            if (!booking) return error(404, 'NOT_FOUND');
            updateHistoryStatus(booking, today);
            return privateJson(booking);
        }
        const items: BookingHistoryItem[] = bookings
            .filter((booking) => booking.status === 'paid')
            .map((booking) => {
                updateHistoryStatus(booking, today);
                const { id, number, createdAt, period, historyStatus, totals, items } = booking;
                return {
                    id,
                    number,
                    createdAt,
                    period,
                    historyStatus,
                    items: items.map(({ name, imageSrc }) => ({ name, imageSrc })),
                    totals: { total: totals.total },
                };
            });
        return privateJson({ items });
    }
    return error(404, 'NOT_FOUND');
}
export async function POST(request: Request, context: RouteContext) {
    if (process.env.NODE_ENV === 'production') return error(404, 'NOT_FOUND');
    const [resource, id, action, ...rest] = (await context.params).path;
    if (rest.length) return error(404, 'NOT_FOUND');
    if (resource === 'session' && id === 'login' && !action) {
        const body: unknown = await request.json().catch(() => null);
        const parsed = z.object({ email: z.email(), password: z.string().min(1) }).safeParse(body);
        if (!parsed.success) return error(400, 'INVALID_CREDENTIALS');
        const email = parsed.data.email.toLowerCase();
        let account = accounts.get(email);
        if (account && account.password !== parsed.data.password)
            return error(401, 'INVALID_CREDENTIALS');
        if (!account) {
            account = {
                user: { id: crypto.randomUUID(), name: 'Алексей', surname: 'Иванов', email },
                password: parsed.data.password,
                bookings: new Map(),
            };
            accounts.set(email, account);
        }
        const token = crypto.randomUUID();
        sessions.set(token, account);
        return privateJson({ token, user: account.user });
    }
    const session = getSession(request);
    if (resource === 'session' && id === 'refresh' && !action)
        return session && request.headers.get('x-mock-scenario') !== 'expired-session'
            ? privateJson({ token: session.token, user: session.account.user })
            : error(401, 'SESSION_EXPIRED');
    if (
        resource !== 'bookings' ||
        (id && action !== 'payment' && action !== 'cancel') ||
        (!id && action)
    )
        return error(404, 'NOT_FOUND');
    const scenario = request.headers.get('x-mock-scenario');
    if (!session || scenario === 'expired-session') return error(401, 'SESSION_EXPIRED');
    const bookings = session.account.bookings;
    if (id) {
        const entry = [...bookings.values()].find(({ booking }) => booking.id === id);
        if (!entry) return error(404, 'NOT_FOUND');
        const { booking } = entry;
        if (action === 'cancel') {
            updateHistoryStatus(booking, calendarDate(new Date(), pickupTimeZone));
            if (booking.historyStatus === 'cancelled') return privateJson(booking);
            if (booking.historyStatus !== 'confirmed') return error(409, 'BOOKING_NOT_CANCELLABLE');
            booking.historyStatus = 'cancelled';
            return privateJson(booking);
        }
        if (booking.status === 'paid') return privateJson(booking);
        if (scenario === 'payment-failed') return error(402, 'PAYMENT_FAILED');
        entry.booking = { ...booking, status: 'paid', historyStatus: 'confirmed' };
        return privateJson(entry.booking);
    }
    const key = request.headers.get('idempotency-key')?.trim();
    if (!key) return error(400, 'IDEMPOTENCY_KEY_REQUIRED');
    const raw: unknown = await request.json().catch(() => null);
    const parsed = bookingInput.safeParse(raw);
    if (!parsed.success)
        return error(400, 'INVALID_BOOKING', { fields: z.treeifyError(parsed.error) });
    const body = JSON.stringify(parsed.data);
    const existing = bookings.get(key);
    if (existing)
        return existing.body === body
            ? privateJson(existing.booking)
            : error(409, 'IDEMPOTENCY_KEY_REUSED');
    const unavailableProductIds = parsed.data.items
        .filter(
            ({ productId }, index) =>
                !getProduct(productId)?.available ||
                (index === 0 && scenario === 'availability-conflict'),
        )
        .map(({ productId }) => productId);
    if (unavailableProductIds.length)
        return error(409, 'AVAILABILITY_CONFLICT', { unavailableProductIds });
    const items = parsed.data.items.map(({ productId, quantity }) => ({
        ...getProduct(productId)!,
        quantity,
    }));
    const services = options.services.filter(({ id: serviceId }) =>
        parsed.data.serviceIds.includes(serviceId),
    );
    const booking: StoredBooking = {
        id: crypto.randomUUID(),
        number: `NR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        createdAt: new Date().toISOString(),
        status: 'pending-payment',
        items,
        period: parsed.data.period,
        contacts: parsed.data.contacts,
        pickup: options.pickup,
        services,
        totals: calculateCart(parsed.data.period, items, services),
    };
    bookings.set(key, { body, booking });
    return privateJson(booking, 201);
}
