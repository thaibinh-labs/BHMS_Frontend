import type { Meta, StoryObj } from '@storybook/react';
import { useState } from 'react';

import { SearchableSelect } from './searchable-select';

const options = [
  { value: 'property', label: 'Khu trọ', keywords: ['Property'] },
  { value: 'building', label: 'Tòa nhà', keywords: ['Building'] },
  { value: 'floor', label: 'Tầng', keywords: ['Floor'] },
  { value: 'unavailable', label: 'Chưa khả dụng', disabled: true },
];

const SingleExample = () => {
  const [value, setValue] = useState<string | null>(null);

  return (
    <SearchableSelect
      mode="single"
      label="Loại tài nguyên"
      value={value}
      onValueChange={setValue}
      options={options}
    />
  );
};

const MultipleExample = () => {
  const [value, setValue] = useState<string[]>(['property']);

  return (
    <SearchableSelect
      mode="multiple"
      label="Phạm vi hiển thị"
      value={value}
      onValueChange={setValue}
      options={options}
      helperText="Ví dụ thành phần; Audit hiện chọn một giá trị mỗi bộ lọc."
    />
  );
};

const meta: Meta = {
  title: 'UI/SearchableSelect',
  decorators: [
    (Story) => (
      <div className="max-w-sm">
        <Story />
      </div>
    ),
  ],
};

export default meta;

type Story = StoryObj;

export const SingleSelection: Story = { render: () => <SingleExample /> };
export const MultipleSelection: Story = { render: () => <MultipleExample /> };

export const Loading: Story = {
  render: () => (
    <SearchableSelect
      mode="single"
      label="Loại tài nguyên"
      value={null}
      onValueChange={() => undefined}
      options={[]}
      loading
    />
  ),
};

export const Empty: Story = {
  render: () => (
    <SearchableSelect
      mode="single"
      label="Loại tài nguyên"
      value={null}
      onValueChange={() => undefined}
      options={[]}
    />
  ),
};

export const ErrorAndDisabled: Story = {
  render: () => (
    <div className="grid gap-4">
      <SearchableSelect
        mode="single"
        label="Gợi ý chưa tải được"
        value={null}
        onValueChange={() => undefined}
        options={[]}
        loadError="Chưa tải được lựa chọn."
        onRetry={() => undefined}
      />
      <SearchableSelect
        mode="single"
        label="Không khả dụng"
        value={null}
        onValueChange={() => undefined}
        options={options}
        disabled
      />
    </div>
  ),
};
