import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { CheckoutProgress } from './checkout-progress';
const meta = {
    title: 'Widgets/CheckoutProgress',
    component: CheckoutProgress,
    args: { current: 'cart' },
} satisfies Meta<typeof CheckoutProgress>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Cart: Story = {};
export const Contacts: Story = { args: { current: 'checkout' } };
export const Success: Story = { args: { current: 'success' } };
