import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ProductThumbnail } from './product-thumbnail';

const meta = {
    title: 'Shared UI/ProductThumbnail',
    component: ProductThumbnail,
    args: { sizes: '104px' },
} satisfies Meta<typeof ProductThumbnail>;

export default meta;
type Story = StoryObj<typeof meta>;

export const WithImage: Story = { args: { src: '/images/rental-equipment.png' } };
export const Placeholder: Story = {};
