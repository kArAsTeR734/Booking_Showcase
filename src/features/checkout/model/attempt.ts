import { z } from 'zod';
import { contactSchema } from './contact-schema';
const attemptSchema = z.object({
  owner: z.string().min(1),
  key: z.string().min(1),
  id: z.string().optional(),
  paid: z.boolean().default(false),
  body: z.object({
    items: z
      .array(z.object({ productId: z.string(), quantity: z.number().int().positive() }))
      .min(1),
    period: z
      .object({ start: z.iso.date(), end: z.iso.date() })
      .refine(({ start, end }) => start < end),
    contacts: contactSchema,
    serviceIds: z.array(z.enum(['insurance', 'cleaning'])),
  }),
});
export type Attempt = z.infer<typeof attemptSchema>;
const key = 'rental-checkout-attempt';
export function getAttemptSnapshot(): string | null {
  try {
    return sessionStorage.getItem(key);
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
export function readAttempt(): Attempt | null {
  return parseAttempt(getAttemptSnapshot());
}
export function subscribeAttempt(callback: () => void) {
  window.addEventListener('rental-attempt-change', callback);
  return () => window.removeEventListener('rental-attempt-change', callback);
}
export function saveAttempt(attempt: Attempt) {
  sessionStorage.setItem(key, JSON.stringify(attempt));
  window.dispatchEvent(new Event('rental-attempt-change'));
}
export function removeAttempt() {
  sessionStorage.removeItem(key);
  window.dispatchEvent(new Event('rental-attempt-change'));
}
export function matchesCart(
  attempt: Attempt,
  cart: {
    period: { start: string; end: string } | null;
    items: { productId: string; quantity: number }[];
    serviceIds: ('insurance' | 'cleaning')[];
  },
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
