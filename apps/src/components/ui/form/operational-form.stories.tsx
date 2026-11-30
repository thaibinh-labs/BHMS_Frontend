import type { Meta, StoryObj } from '@storybook/react';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from './form';
import { FormFieldLabel, FormSheet } from './operational-form';

const schema = z.object({ code: z.string().min(1, 'Mã phòng là bắt buộc.') });
const meta: Meta = { title: 'UI/Operational form' };
export default meta;

type Story = StoryObj;

export const ValidationAndPending: Story = {
  render: () => (
    <Form
      schema={schema}
      onSubmit={async () => new Promise((resolve) => setTimeout(resolve, 500))}
    >
      {({ formState }) => (
        <>
          <FormField
            name="code"
            render={({ field }) => (
              <FormItem>
                <FormLabel>
                  <FormFieldLabel required>Mã phòng</FormFieldLabel>
                </FormLabel>
                <FormControl>
                  <Input placeholder="P-101" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="submit" isLoading={formState.isSubmitting}>
            Lưu
          </Button>
        </>
      )}
    </Form>
  ),
};

export const BoundedEditSheet: Story = {
  render: () => (
    <FormSheet
      open
      onOpenChange={() => undefined}
      title="Cập nhật phòng"
      description="Chỉnh sửa một bản ghi có ngữ cảnh giới hạn."
    >
      <p className="text-sm text-muted-foreground">
        Nội dung form do feature sở hữu.
      </p>
    </FormSheet>
  ),
};
