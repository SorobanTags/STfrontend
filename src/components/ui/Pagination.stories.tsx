import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react';
import { Pagination } from './Pagination';

const meta = {
  title: 'UI/Pagination',
  component: Pagination,
  parameters: {
    layout: 'centered',
  },
  tags: ['autodocs'],
  args: {
    currentPage: 1,
    totalPages: 10,
    updateUrl: false,
    onPageChange: () => {},
  },
  argTypes: {
    currentPage: { control: { type: 'number', min: 1 } },
    totalPages: { control: { type: 'number', min: 0 } },
    totalItems: { control: 'number' },
    itemsPerPage: { control: 'number' },
    updateUrl: {
      control: 'boolean',
      description: 'Sync the active page with the URL search params.',
    },
  },
} satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const FirstPage: Story = {
  args: {
    currentPage: 1,
    totalPages: 3,
  },
};

export const MiddlePage: Story = {
  args: {
    currentPage: 5,
    totalPages: 12,
  },
};

export const LastPage: Story = {
  args: {
    currentPage: 12,
    totalPages: 12,
  },
};

export const FromTotalItems: Story = {
  args: {
    currentPage: 2,
    totalPages: undefined,
    totalItems: 245,
    itemsPerPage: 20,
  },
};

export const Interactive: Story = {
  render: function InteractivePagination(args) {
    const [page, setPage] = useState(1);
    return (
      <Pagination
        {...args}
        currentPage={page}
        totalPages={20}
        onPageChange={setPage}
      />
    );
  },
};
