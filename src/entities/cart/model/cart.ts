import { z } from 'zod';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { periodDays, type DateRange } from '@/shared/lib';

const storedCart = z
    .object({
        period: z.object({ start: z.iso.date(), end: z.iso.date() }).nullable(),
        items: z.array(
            z.object({
                productId: z.string().min(1),
                quantity: z.number().int().positive().safe(),
            }),
        ),
        serviceIds: z.array(z.enum(['insurance', 'cleaning'])).default([]),
    })
    .refine(({ period, items }) =>
        period
            ? period.start < period.end &&
              items.length > 0 &&
              new Set(items.map((item) => item.productId)).size === items.length
            : items.length === 0,
    );

type CartData = z.infer<typeof storedCart>;
export function parseStoredCart(value: unknown): CartData | null {
    const result = storedCart.safeParse(value);
    return result.success ? result.data : null;
}

type CartState = CartData & {
    add: (productId: string, period: DateRange) => boolean;
    setPeriod: (period: DateRange) => void;
    setQuantity: (productId: string, quantity: number) => void;
    remove: (productId: string) => void;
    setService: (id: 'insurance' | 'cleaning', selected: boolean) => void;
    clear: () => void;
};

export function rentalCost(dailyRate: number, period: DateRange) {
    return dailyRate * periodDays(period);
}

export const useCart = create<CartState>()(
    persist(
        (set, get) => ({
            period: null,
            items: [],
            serviceIds: [],
            add: (productId, period) => {
                const cart = get();
                if (
                    cart.period &&
                    (cart.period.start !== period.start || cart.period.end !== period.end)
                )
                    return false;
                const exists = cart.items.some((item) => item.productId === productId);
                set({
                    period,
                    items: exists
                        ? cart.items.map((item) =>
                              item.productId === productId
                                  ? { ...item, quantity: item.quantity + 1 }
                                  : item,
                          )
                        : [...cart.items, { productId, quantity: 1 }],
                });
                return true;
            },
            setPeriod: (period) => {
                if (period.start < period.end && get().items.length) set({ period });
            },
            setQuantity: (productId, quantity) => {
                if (!Number.isSafeInteger(quantity) || quantity < 1) return;
                set({
                    items: get().items.map((item) =>
                        item.productId === productId ? { ...item, quantity } : item,
                    ),
                });
            },
            remove: (productId) => {
                const items = get().items.filter((item) => item.productId !== productId);
                set(items.length ? { items } : { items: [], period: null, serviceIds: [] });
            },
            setService: (id, selected) =>
                set({
                    serviceIds: selected
                        ? [...new Set([...get().serviceIds, id])]
                        : get().serviceIds.filter((service) => service !== id),
                }),
            clear: () => set({ period: null, items: [], serviceIds: [] }),
        }),
        {
            name: 'rental-cart',
            storage: createJSONStorage(() => sessionStorage),
            skipHydration: true,
            partialize: ({ period, items, serviceIds }) => ({ period, items, serviceIds }),
            merge: (persisted, current) => {
                const data = parseStoredCart(persisted);
                return data ? { ...current, ...data } : current;
            },
        },
    ),
);
