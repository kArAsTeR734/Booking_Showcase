import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { RentalNavigation } from './rental-navigation';

const meta = {
    title: 'Widgets/Navigation/RentalNavigation',
    component: RentalNavigation,
    parameters: { layout: 'padded' },
    args: {
        homeHref: '#home',
        links: [
            { href: '#catalog', label: 'Каталог', current: 'page' },
            { href: '#dates', label: 'Как получить' },
            { href: '#booking', label: 'История' },
        ],
    },
} satisfies Meta<typeof RentalNavigation>;

export default meta;
type Story = StoryObj<typeof meta>;

const catalog = {
    dates: { href: '#dates', label: '14–17 сен' },
    cartHref: '#cart',
    cartCount: 2,
    searchHref: '#catalog',
};

export const Desktop: Story = { args: catalog };
export const Mobile: Story = { args: { ...catalog, compact: true } };
export const Profile: Story = { args: { profile: { name: 'Алексей Иванов', onLogout: () => {} } } };
