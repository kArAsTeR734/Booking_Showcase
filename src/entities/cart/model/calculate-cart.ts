import type { RentalService, RentalTotals } from '@/shared/contracts';
import { periodDays, type DateRange } from '@/shared/lib';

export type PricedCartItem = { dailyRate: number; deposit: number; quantity: number };
export type PricedService = Pick<RentalService, 'price'>;

export function calculateCart(
    period: DateRange,
    items: PricedCartItem[],
    services: PricedService[],
): RentalTotals {
    const days = periodDays(period);
    const rental = items.reduce((sum, item) => sum + item.dailyRate * days * item.quantity, 0);
    const deposit = items.reduce((sum, item) => sum + item.deposit * item.quantity, 0);
    const serviceTotal = services.reduce((sum, service) => sum + service.price, 0);
    return {
        days,
        rental,
        deposit,
        services: serviceTotal,
        total: rental + deposit + serviceTotal,
    };
}
