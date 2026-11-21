import { Lock, Mail } from 'lucide-react';
import * as React from 'react';
import * as z from 'zod';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { PasswordField } from '@/components/ui/form/password-field';
import { Input } from '@/components/ui/input';
import {
  normalizeFeedbackError,
  notify,
  notifyApiError,
} from '@/components/ui/notifications';
import { env } from '@/config/env';
import { paths } from '@/config/paths';
import { useTranslate } from '@/lib/i18n/instance';
import { parseAppPath } from '@/lib/safe-url';
import { useSession } from '@/lib/session/session-provider';

export const loginInputSchema = z.object({
  email: z
    .string()
    .trim()
    .regex(/^[^\s@]+@[^\s@]+$/),
  password: z.string().min(1),
});

type LoginInput = z.infer<typeof loginInputSchema>;

export const getSafeRedirectTo = (redirectTo: string | null) =>
  parseAppPath(
    redirectTo,
    (pathname) => pathname === '/app' || pathname.startsWith('/app/'),
  ) ?? paths.app.root.getHref();

export const LoginForm = () => {
  const t = useTranslate();
  const { signIn } = useSession();

  const [isPending, setIsPending] = React.useState(false);
  const [isRateLimited, setIsRateLimited] = React.useState(false);
  const retryAfterMs = React.useRef(0);

  React.useEffect(() => {
    if (!isRateLimited) return undefined;
    // Re-enable sign-in once the server's Retry-After window has passed.
    const timer = window.setTimeout(
      () => setIsRateLimited(false),
      retryAfterMs.current,
    );

    return () => window.clearTimeout(timer);
  }, [isRateLimited]);

  const onSubmit = async (values: LoginInput) => {
    setIsPending(true);

    try {
      // The login route redirects once the session has an actor.
      await signIn(values);
    } catch (cause) {
      const error = normalizeFeedbackError(cause, t);
      if (error.kind === 'rate-limited') {
        notifyApiError(error, { resource: 'auth:login' }, t);
        retryAfterMs.current = (error.retryAfterSeconds ?? 0) * 1000;
        setIsRateLimited(retryAfterMs.current > 0);
      } else
        notify({
          type: 'error',
          title: t('auth:signInFailed'),
          resource: 'auth:login',
          message:
            error.status === 400 || error.status === 401
              ? t('auth:signInFailedCheckYourCredentialsAndRetry')
              : t('auth:signInIsUnavailableTryAgainInAMoment'),
        });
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
          {import.meta.env.DEV && env.ENABLE_API_MOCKING && (
            <Alert variant="warning">
              <AlertTitle>
                Dữ liệu mô phỏng - chỉ dùng để xem giao diện.
              </AlertTitle>
              <AlertDescription>
                Demo: owner@local, manager@local hoặc cashier@local. Mật khẩu:
                demo.
              </AlertDescription>
            </Alert>
          )}
          <FormField
            control={control}
            name="email"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('common:email')}</FormLabel>
                <span className="relative block">
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                  />
                  <FormControl>
                    <Input
                      autoComplete="email"
                      className="pl-9"
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                </span>
                <FormMessage className="min-h-0" />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name="password"
            render={({ field, fieldState }) => (
              <PasswordField
                label={t('common:password')}
                error={fieldState.error?.message}
                autoComplete="current-password"
                leadingIcon={<Lock aria-hidden="true" className="size-4" />}
                disabled={isPending}
                {...field}
              />
            )}
          />
          <Button
            className="h-touch w-full"
            disabled={isPending || isRateLimited}
            isLoading={isPending}
            type="submit"
          >
            {t('common:signIn')}
          </Button>
        </>
      )}
    </Form>
  );
};
