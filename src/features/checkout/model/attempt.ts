import { z } from 'zod';
import {
    rentalAmountsSchema,
    rentalItemSelectionSchema,
    rentalPeriodSchema,
    rentalServiceIdSchema,
    rentalServiceSchema,
    type DateRange,
} from '@/shared/contracts';
import { contactSchema } from './contact-schema';
const quoteSchema = z.object({
    items: z
        .array(
            rentalItemSelectionSchema.extend({
                name: z.string().min(1),
            }),
        )
        .min(1),
    services: z.array(rentalServiceSchema),
    totals: rentalAmountsSchema.refine((amounts) =>
        Object.values(amounts).every((value) => value >= 0),
    ),
});
const attemptSchema = z.object({
    owner: z.string().min(1),
    key: z.string().min(1),
    id: z.string().optional(),
    paid: z.boolean().default(false),
    quote: quoteSchema.optional(),
    body: z.object({
        items: z.array(rentalItemSelectionSchema.extend({ productId: z.string() })).min(1),
        period: rentalPeriodSchema,
        contacts: contactSchema,
        serviceIds: z.array(rentalServiceIdSchema),
    }),
});
export type Attempt = z.infer<typeof attemptSchema>;
export type CheckoutQuote = z.infer<typeof quoteSchema>;
const legacyKey = 'rental-checkout-attempt';
const ownerKey = (owner: string) => `${legacyKey}:${encodeURIComponent(owner)}`;
export function getAttemptSnapshot(owner: string | undefined): string | null {
    if (!owner) return null;
    try {
        const current = sessionStorage.getItem(ownerKey(owner));
        if (current !== null) return current;
        const legacy = sessionStorage.getItem(legacyKey);
        return parseAttempt(legacy)?.owner === owner ? legacy : null;
    } catch {
        return null;
    }
}
export function parseAttempt(raw: string | null): Attempt | null {
    try {
        const result = attemptSchema.safeParse(raw ? JSON.parse(raw) : null);
        return result.success ? result.data : null;
    } catch {
        return null;
    }
}
export function readAttempt(owner: string): Attempt | null {
    return parseAttempt(getAttemptSnapshot(owner));
}
export function subscribeAttempt(callback: () => void) {
    window.addEventListener('rental-attempt-change', callback);
    return () => window.removeEventListener('rental-attempt-change', callback);
}
export function saveAttempt(attempt: Attempt) {
    sessionStorage.setItem(ownerKey(attempt.owner), JSON.stringify(attempt));
    const legacy = parseAttempt(sessionStorage.getItem(legacyKey));
    if (legacy?.owner === attempt.owner) sessionStorage.removeItem(legacyKey);
    window.dispatchEvent(new Event('rental-attempt-change'));
}
export function removeAttempt(owner: string, expectedKey?: string) {
    const current = readAttempt(owner);
    if (!current || (expectedKey && current.key !== expectedKey)) return;
    sessionStorage.removeItem(ownerKey(owner));
    const legacy = parseAttempt(sessionStorage.getItem(legacyKey));
    if (legacy?.owner === owner && (!expectedKey || legacy.key === expectedKey))
        sessionStorage.removeItem(legacyKey);
    window.dispatchEvent(new Event('rental-attempt-change'));
}
export function matchesCart(
    attempt: Attempt,
    cart: Pick<Attempt['body'], 'items' | 'serviceIds'> & { period: DateRange | null },
) {
    return (
        JSON.stringify({ period: cart.period, items: cart.items, serviceIds: cart.serviceIds }) ===
        JSON.stringify({
            period: attempt.body.period,
            items: attempt.body.items,
            serviceIds: attempt.body.serviceIds,
        })
    );
}
