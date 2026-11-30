import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import type { BookingHistoryItem } from '../../model/booking';
import { BookingHistoryCard } from './booking-history-card';

const booking: BookingHistoryItem = {
    id: 'booking-id',
    number: 'NR-4821',
    historyStatus: 'confirmed',
    createdAt: '2026-08-17T12:00:00Z',
    period: { start: '2026-09-14', end: '2026-09-17' },
    items: [
        { name: 'Палатка на двоих', imageSrc: '/images/rental-equipment.png' },
        { name: 'Походный рюкзак' },
    ],
    totals: { total: 11440 },
};

const meta = {
    title: 'Entities/Booking/BookingHistoryCard',
    component: BookingHistoryCard,
    args: { booking },
    render: (args) => (
        <div style={{ width: 390, maxWidth: '100%' }}>
            <BookingHistoryCard {...args} />
        </div>
    ),
} satisfies Meta<typeof BookingHistoryCard>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Confirmed: Story = {};
export const Cancelled: Story = { args: { booking: { ...booking, historyStatus: 'cancelled' } } };
