import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { BookingHistoryLayout } from './booking-history-layout';

const meta = {
    title: 'Pages/BookingHistory/Layout',
    component: BookingHistoryLayout,
} satisfies Meta<typeof BookingHistoryLayout>;

export default meta;
type Story = StoryObj<typeof meta>;

export const History: Story = {
    args: {
        name: 'Алексей Иванов',
        onLogout: () => {},
        children: <h1>История бронирований</h1>,
    },
};
