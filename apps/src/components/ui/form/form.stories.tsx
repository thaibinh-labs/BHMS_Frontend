import { Meta, StoryObj } from '@storybook/react';
import { z } from 'zod';

import { Button } from '../button';
import { Input } from '../input';
import { Textarea } from '../textarea';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from './form';
import { FormDrawer } from './form-drawer';

const schema = z.object({
  title: z.string().min(1, 'Required'),
  description: z.string().min(1, 'Required'),
});

const MyForm = ({ hideSubmit = false }: { hideSubmit?: boolean }) => (
  <Form
    id="my-form"
    onSubmit={async (values) => alert(JSON.stringify(values, null, 2))}
    options={{ defaultValues: { title: '', description: '' } }}
    schema={schema}
  >
    {({ control }) => (
      <>
        <FormField
          control={control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Title</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Description</FormLabel>
              <FormControl>
                <Textarea {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {!hideSubmit && (
          <Button className="w-full" type="submit">
            Submit
          </Button>
        )}
      </>
    )}
  </Form>
);

const meta: Meta = { title: 'UI/Form', component: MyForm };
export default meta;

type Story = StoryObj<typeof MyForm>;

export const Default: Story = { render: () => <MyForm /> };

export const AsFormDrawer: Story = {
  render: () => (
    <FormDrawer
      isDone={false}
      submitButton={
        <Button form="my-form" type="submit">
          Submit
        </Button>
      }
      title="My Form"
      triggerButton={<Button>Open Form</Button>}
    >
      <MyForm hideSubmit />
    </FormDrawer>
  ),
};
