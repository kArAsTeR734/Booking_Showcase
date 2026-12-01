import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BookingStatusBadge } from './booking-status-badge';

const meta = {
    title: 'Entities/Booking/BookingStatusBadge',
    component: BookingStatusBadge,
} satisfies Meta<typeof BookingStatusBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Confirmed: Story = { args: { status: 'confirmed' } };
export const Completed: Story = { args: { status: 'completed' } };
export const Cancelled: Story = { args: { status: 'cancelled' } };
