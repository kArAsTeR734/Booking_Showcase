import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { RentalOrderSections } from './rental-order-sections';

const meta = {
    title: 'Widgets/CartItems/RentalOrderSections',
    component: RentalOrderSections,
} satisfies Meta<typeof RentalOrderSections>;

export default meta;
type Story = StoryObj<typeof meta>;

export const SavedBooking: Story = {
    args: {
        children: <div>Палатка на двоих · 2 шт.</div>,
        services: <p>Страховка · Включена · 390 ₽</p>,
    },
};
