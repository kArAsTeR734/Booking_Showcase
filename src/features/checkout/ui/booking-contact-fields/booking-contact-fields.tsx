'use client';
import type { RentalContact } from '@/shared/contracts';
import { TextField } from '@/shared/ui';
import type { UseFormRegister, FieldErrors } from 'react-hook-form';

export function BookingContactFields({
    register,
    errors,
    disabled,
}: {
    register: UseFormRegister<RentalContact>;
    errors: FieldErrors<RentalContact>;
    disabled: boolean;
}) {
    return (
        <fieldset
            disabled={disabled}
            style={{ border: 0, padding: 0, margin: 0, display: 'grid', gap: 16 }}
        >
            <TextField
                {...register('name')}
                id="checkout-name"
                label="Имя и фамилия"
                autoComplete="name"
                error={errors.name?.message}
            />
            <TextField
                {...register('phone')}
                id="checkout-phone"
                label="Телефон"
                type="tel"
                autoComplete="tel"
                error={errors.phone?.message}
            />
        </fieldset>
    );
}
