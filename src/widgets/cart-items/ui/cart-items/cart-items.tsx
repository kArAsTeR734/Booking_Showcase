'use client';
import { CalendarCheck } from 'lucide-react';
import { CartItem } from '@/entities/cart';
import { categories } from '@/entities/catalog';
import type { ProductDetail } from '@/entities/product';
import type { CheckoutOptions } from '@/entities/booking';
import { periodDays, periodLabels, rubles, type DateRange } from '@/shared/lib';
import { Button, DateRangePicker, OptionCheckbox, QuantityStepper } from '@/shared/ui';
import styles from './cart-items.module.css';

type Line = {
    productId: string;
    quantity: number;
    product?: ProductDetail;
    unavailable: boolean;
    loading: boolean;
};
export function CartItems({
    period,
    lines,
    options,
    serviceIds,
    disabled,
    onPeriod,
    onQuantity,
    onRemove,
    onService,
}: {
    period: DateRange;
    lines: Line[];
    options?: CheckoutOptions;
    serviceIds: ('insurance' | 'cleaning')[];
    disabled: boolean;
    onPeriod: (value: DateRange) => void;
    onQuantity: (id: string, quantity: number) => void;
    onRemove: (id: string) => void;
    onService: (id: 'insurance' | 'cleaning', selected: boolean) => void;
}) {
    const { range, duration } = periodLabels(period);
    return (
        <div className={styles.blocks}>
            <section aria-label="Период аренды">
                <DateRangePicker
                    value={period}
                    onValueChange={onPeriod}
                    allowSameDay={false}
                    disabled={disabled}
                    trigger={
                        <Button
                            variant="ghost"
                            className={styles.periodButton}
                            disabled={disabled}
                            aria-label={`Изменить период аренды: ${range}, ${duration}`}
                        >
                            <CalendarCheck aria-hidden />
                            <span className={styles.periodText}>
                                <strong>
                                    {range} · {duration}
                                </strong>
                                <span>Изменение периода пересчитает все позиции.</span>
                            </span>
                            <span className={styles.periodAction} aria-hidden>
                                Изменить
                            </span>
                        </Button>
                    }
                />
            </section>
            <section className={styles.panel}>
                <h2>Снаряжение</h2>
                {lines.map(({ productId, product, quantity, unavailable, loading }) => (
                    <div key={productId} className={styles.line}>
                        {product ? (
                            <CartItem
                                name={product.name}
                                category={categories[product.category]}
                                details={`${rubles(product.dailyRate)} / день · ${periodDays(period)} дн.`}
                                imageSrc={product.imageSrc}
                                total={rubles(product.dailyRate * periodDays(period) * quantity)}
                                quantityControl={
                                    <QuantityStepper
                                        label={`Количество: ${product.name}`}
                                        value={quantity}
                                        disabled={disabled}
                                        onValueChange={(value) => onQuantity(productId, value)}
                                    />
                                }
                            />
                        ) : (
                            <p>
                                {loading
                                    ? 'Загружаем товар'
                                    : unavailable
                                      ? 'Товар недоступен'
                                      : 'Не удалось загрузить товар'}
                                : {productId}
                            </p>
                        )}
                        {unavailable && (
                            <p role="alert">
                                Позиция недоступна. Удалите её или пересчитайте заказ.
                            </p>
                        )}
                        <Button
                            variant="ghost"
                            disabled={disabled}
                            onClick={() => onRemove(productId)}
                            aria-label={`Удалить ${product?.name ?? productId}`}
                        >
                            Удалить
                        </Button>
                    </div>
                ))}
            </section>
            <section className={styles.panel}>
                <h2>Дополнительно</h2>
                <div className={styles.services}>
                    {options?.services.map((service) => (
                        <OptionCheckbox
                            key={service.id}
                            title={`${service.name} · ${rubles(service.price)}`}
                            checked={serviceIds.includes(service.id)}
                            disabled={disabled}
                            onCheckedChange={(value) => onService(service.id, value)}
                        />
                    ))}
                </div>
            </section>
        </div>
    );
}
