import { SubmitHandler } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { view, screen, waitFor, userEvent } from '@/testing/test-utils';

import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '../form';
import { FormActions } from '../operational-form';

const testData = {
  title: 'Hello World',
};

const schema = z.object({
  title: z.string().min(1, 'Required'),
});

test('should render and submit a basic Form component', async () => {
  const handleSubmit = vi.fn() as SubmitHandler<z.infer<typeof schema>>;

  view(
    <Form
      onSubmit={handleSubmit}
      schema={schema}
      id="my-form"
      options={{ defaultValues: { title: '' } }}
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

          <Button name="submit" type="submit" className="w-full">
            Submit
          </Button>
        </>
      )}
    </Form>,
  );

  await userEvent.type(screen.getByLabelText(/title/i), testData.title);

  await userEvent.click(screen.getByRole('button', { name: /submit/i }));

  await waitFor(() =>
    expect(handleSubmit).toHaveBeenCalledWith(testData, expect.anything()),
  );
});

test('should fail submission if validation fails', async () => {
  const handleSubmit = vi.fn() as SubmitHandler<z.infer<typeof schema>>;

  view(
    <Form
      onSubmit={handleSubmit}
      schema={schema}
      id="my-form"
      options={{ defaultValues: { title: '' } }}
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

          <Button name="submit" type="submit" className="w-full">
            Submit
          </Button>
        </>
      )}
    </Form>,
  );

  await userEvent.click(screen.getByRole('button', { name: /submit/i }));

  expect(await screen.findByRole('alert')).toHaveTextContent('Required');

  expect(handleSubmit).toHaveBeenCalledTimes(0);
});

test('FormActions keeps its submit label stable and shows the shared spinner while submitting', async () => {
  const pending = new Promise<void>(() => undefined);
  view(
    <Form
      onSubmit={() => pending}
      schema={schema}
      options={{ defaultValues: { title: 'Ready' } }}
    >
      {() => <FormActions submitLabel="Save record" onCancel={vi.fn()} />}
    </Form>,
  );

  const submit = screen.getByRole('button', { name: 'Save record' });
  await userEvent.click(submit);
  await waitFor(() => expect(submit).toHaveAttribute('aria-busy', 'true'));
  expect(submit).toBeDisabled();
  expect(submit).toHaveTextContent('Save record');
  expect(screen.queryByText('Đang lưu…')).not.toBeInTheDocument();
  // eslint-disable-next-line testing-library/no-node-access
  expect(submit.querySelector('svg.animate-spin')).not.toBeNull();
  expect(screen.getByRole('button', { name: 'Hủy' })).toBeDisabled();
});
