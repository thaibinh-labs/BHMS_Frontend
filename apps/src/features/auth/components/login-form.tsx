import * as React from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import * as z from 'zod';

import { InlineValidationState } from '@/components/states';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { env } from '@/config/env';
import { paths } from '@/config/paths';
import { useSession } from '@/lib/session/session-provider';

export const loginInputSchema = z.object({
  email: z
    .string()
    .trim()
    .regex(/^[^\s@]+@[^\s@]+$/, 'Nhập địa chỉ email hợp lệ.'),
  password: z.string().min(1, 'Nhập mật khẩu.'),
});

type LoginInput = z.infer<typeof loginInputSchema>;

export const getSafeRedirectTo = (redirectTo: string | null) => {
  if (!redirectTo || !redirectTo.startsWith('/') || redirectTo.startsWith('//'))
    return paths.app.root.getHref();

  const target = new URL(redirectTo, 'http://bhms.local');
  if (target.pathname !== '/app' && !target.pathname.startsWith('/app/'))
    return paths.app.root.getHref();

  return `${target.pathname}${target.search}${target.hash}`;
};

export const LoginForm = () => {
  const { signIn } = useSession();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [isPending, setIsPending] = React.useState(false);
  const [submissionError, setSubmissionError] = React.useState<string | null>(
    null,
  );

  const onSubmit = async (values: LoginInput) => {
    setSubmissionError(null);
    setIsPending(true);
    try {
      await signIn(values);
      navigate(getSafeRedirectTo(searchParams.get('redirectTo')), {
        replace: true,
      });
    } catch {
      setSubmissionError(
        'Đăng nhập không thành công. Hãy kiểm tra lại thông tin và thử lại.',
      );
    } finally {
      setIsPending(false);
    }
  };

  return (
    <Form<typeof loginInputSchema, LoginInput>
      schema={loginInputSchema}
      onSubmit={onSubmit}
      options={{ defaultValues: { email: '', password: '' } }}
    >
      {({ control }) => (
        <>
          {env.ENABLE_API_MOCKING && (
            <div
              className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950"
              role="status"
            >
              <p className="font-medium">
                Dữ liệu mô phỏng - chỉ dùng để xem giao diện.
              </p>
              <p className="mt-1 text-xs">
                Demo: owner@local, manager@local hoặc cashier@local. Mật khẩu:
                demo.
              </p>
            </div>
          )}
          <FormField
            control={control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Email</FormLabel>
                <FormControl>
                  <Input autoComplete="email" disabled={isPending} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="password"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Mật khẩu</FormLabel>
                <FormControl>
                  <Input
                    autoComplete="current-password"
                    disabled={isPending}
                    type="password"
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          {submissionError && (
            <InlineValidationState>{submissionError}</InlineValidationState>
          )}
          <Button
            className="w-full"
            disabled={isPending}
            isLoading={isPending}
            type="submit"
          >
            Đăng nhập
          </Button>
        </>
      )}
    </Form>
  );
};
