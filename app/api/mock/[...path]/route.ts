import { z } from 'zod';
import { calculateCart } from '@/entities/cart/index.server';
import { getProduct, listProducts } from './catalog';

type RouteContext = { params: Promise<{ path: string[] }> };
const options = {
    pickup: { address: 'ул. Лесная, 18', pickupTime: '10:00' },
    services: [
        { id: 'insurance', name: 'Страховка', price: 390 },
        { id: 'cleaning', name: 'Финальная чистка', price: 250 },
    ],
};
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
type BookingInput = z.infer<typeof bookingInput>;
type User = { id: string; name: string; surname: string; email: string };
type Booking = {
    id: string;
    number: string;
    status: 'pending-payment' | 'paid';
    items: Array<ReturnType<typeof getProduct> & { quantity: number }>;
    period: BookingInput['period'];
    contacts: BookingInput['contacts'];
    pickup: typeof options.pickup;
    services: typeof options.services;
    totals: ReturnType<typeof calculateCart>;
};
type Account = {
    user: User;
    password: string;
    bookings: Map<string, { body: string; booking: Booking }>;
};
const accounts = new Map<string, Account>();
const sessions = new Map<string, Account>();
function error(status: number, code: string, details: Record<string, unknown> = {}) {
    return Response.json({ code, ...details }, { status });
}
function getSession(request: Request) {
    const token = request.headers.get('authorization')?.match(/^Bearer (\S+)$/i)?.[1];
    const account = token ? sessions.get(token) : undefined;
    return token && account ? { token, account } : undefined;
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
        if (id) {
            const booking = bookings.find((entry) => entry.id === id);
            return booking ? Response.json(booking) : error(404, 'NOT_FOUND');
        }
        return Response.json({ items: bookings.filter(({ status }) => status === 'paid') });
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
        return Response.json({ token, user: account.user });
    }
    const session = getSession(request);
    if (resource === 'session' && id === 'refresh' && !action)
        return session && request.headers.get('x-mock-scenario') !== 'expired-session'
            ? Response.json({ token: session.token, user: session.account.user })
            : error(401, 'SESSION_EXPIRED');
    if (resource !== 'bookings' || (id && action !== 'payment') || (!id && action))
        return error(404, 'NOT_FOUND');
    const scenario = request.headers.get('x-mock-scenario');
    if (!session || scenario === 'expired-session') return error(401, 'SESSION_EXPIRED');
    const bookings = session.account.bookings;
    if (id) {
        const booking = [...bookings.values()].find((entry) => entry.booking.id === id)?.booking;
        if (!booking) return error(404, 'NOT_FOUND');
        if (booking.status === 'pending-payment' && scenario === 'payment-failed')
            return error(402, 'PAYMENT_FAILED');
        booking.status = 'paid';
        return Response.json(booking);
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
            ? Response.json(existing.booking)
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
        parsed.data.serviceIds.includes(serviceId as 'insurance' | 'cleaning'),
    );
    const booking: Booking = {
        id: crypto.randomUUID(),
        number: `NR-${crypto.randomUUID().slice(0, 8).toUpperCase()}`,
        status: 'pending-payment',
        items,
        period: parsed.data.period,
        contacts: parsed.data.contacts,
        pickup: options.pickup,
        services,
        totals: calculateCart(parsed.data.period, items, services),
    };
    bookings.set(key, { body, booking });
    return Response.json(booking, { status: 201 });
}
