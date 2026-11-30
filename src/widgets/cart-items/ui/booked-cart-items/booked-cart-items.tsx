import type { Booking } from '@/entities/booking';
import { CartItem } from '@/entities/cart';
import { categories, type Category } from '@/entities/catalog';
import { rentalServiceIdSchema, rentalServiceNames } from '@/shared/contracts';
import { rubles } from '@/shared/lib';
import { PriceBreakdownRow } from '@/shared/ui';
import { RentalOrderSections } from '../rental-order-sections/rental-order-sections';

export function BookedCartItems({
    items,
    services,
    totals,
}: Pick<Booking, 'items' | 'services' | 'totals'>) {
    return (
        <RentalOrderSections
            services={
                <dl>
                    {rentalServiceIdSchema.options.map((id) => {
                        const service = services.find((entry) => entry.id === id);
                        return (
                            <PriceBreakdownRow
                                key={id}
                                label={service?.name ?? rentalServiceNames[id]}
                                value={
                                    service ? `Включена · ${rubles(service.price)}` : 'Не включена'
                                }
                            />
                        );
                    })}
                </dl>
            }
        >
            {items.map(({ id, name, category, imageSrc, dailyRate, quantity }) => (
                <div key={id}>
                    <CartItem
                        name={name}
                        category={
                            Object.hasOwn(categories, category)
                                ? categories[category as Category]
                                : category
                        }
                        details={`${rubles(dailyRate)} / день`}
                        imageSrc={imageSrc}
                        total={rubles(dailyRate * totals.days * quantity)}
                        quantityControl={<span>{quantity} шт.</span>}
                    />
                </div>
            ))}
        </RentalOrderSections>
    );
}
