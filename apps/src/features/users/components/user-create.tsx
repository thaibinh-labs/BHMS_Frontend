import { useQueries } from '@tanstack/react-query';
import { ArrowLeft, ArrowRight, UserPlus } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import { FormActionBar, PageShell } from '@/components/layouts';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { getOnboardingRoles } from '@/features/access/onboarding';
import { focusInvalidField } from '@/lib/form-feedback';
import { usersKeys } from '@/lib/query-keys';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { createUserAccountSchema } from '../api/users';
import { useUserCreateCommand } from '../hooks/use-user-create-command';
import { useUserCreateDraft } from '../hooks/use-user-create-draft';
import {
  accountErrors,
  accessErrors,
  resolveAssignment,
  type FormErrors,
} from '../lib/user-create-model';
import { usersListHref } from '../lib/user-navigation';

import { UserCreateAccess } from './user-create-access';
import { UserCreateAccount } from './user-create-account';
import { UserCreateReview } from './user-create-review';
import { UserCreateStepper, userCreateSteps } from './user-create-stepper';

export const UserCreate = () => {
  const draft = useUserCreateDraft();
  const command = useUserCreateCommand();
  const { actor } = useSession();
  const navigate = useNavigate();
  const { search } = useLocation();
  const guard = useOptionalUnsavedChanges();
  const content = useRef<HTMLFieldSetElement>(null);
  const roles = useQueries({
    queries: draft.assignments.map((row) => ({
      queryKey: row.propertyId
        ? usersKeys.onboardingRoles(actor, row.propertyId)
        : [...usersKeys.onboardingRoles(actor, ''), row.draftId],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getOnboardingRoles(row.propertyId, signal),
      enabled: Boolean(row.propertyId) && !draft.owner,
    })),
  });
  const assignments = draft.assignments.map((row, index) =>
    resolveAssignment(
      row,
      roles[index].data,
      roles[index].isPending || roles[index].isFetching,
      roles[index].isError,
    ),
  );
  const accountInvalid = accountErrors(draft.account);
  const accessInvalid = accessErrors(draft.owner, assignments);
  const { focus } = draft;
  useEffect(() => {
    if (!focus.sequence) return;

    if (focus.field) focusInvalidField(focus.field);
    else {
      const heading = content.current?.querySelector('h2');

      if (heading) {
        heading.tabIndex = -1;
        heading.focus();
      }
    }
  }, [focus]);
  useDirtyForm(draft.dirty, command.busy);

  const showErrors = (errors: FormErrors, step: number) => {
    draft.go(step);
    draft.showErrors(errors);
  };

  const validateBefore = (target: number) => {
    if (target >= 1) {
      const invalid = draft.validateAccount();

      if (Object.keys(invalid).length) {
        showErrors(invalid, 0);

        return false;
      }
    }

    if (target >= 2 && Object.keys(accessInvalid).length) {
      showErrors(accessInvalid, 1);

      return false;
    }

    return true;
  };

  const navigateStep = (target: number) => {
    if (command.busy || command.locked) return;
    if (target > draft.step && !validateBefore(target)) return;
    draft.setReturnToReview(false);
    draft.go(target);
  };

  const submit = async () => {
    if (command.busy || command.blocked) return;

    if (draft.step < 2) {
      const target = draft.returnToReview ? 2 : draft.step + 1;
      if (!validateBefore(target)) return;
      draft.setErrors({});
      draft.setReturnToReview(false);
      draft.go(target);

      return;
    }

    if (!validateBefore(2)) return;
    const invalidReason = draft.validateReason();

    if (Object.keys(invalidReason).length) {
      draft.showErrors(invalidReason);

      return;
    }

    const parsed = createUserAccountSchema.safeParse({
      profile: {
        loginIdentifier: draft.account.login,
        displayName: draft.account.name,
      },
      credentials: { initialPassword: draft.account.password },
      access: {
        isGlobalOwner: draft.owner,
        assignments: draft.owner
          ? []
          : draft.assignments.map(
              ({ propertyId, roleId, extraCapabilities }) => ({
                propertyId,
                roleId,
                extraCapabilities,
              }),
            ),
      },
      reason: draft.reason,
    });

    if (!parsed.success) {
      showErrors(
        {
          'access.assignments':
            'Kiểm tra lại mã khu trọ, vai trò và quyền bổ sung.',
        },
        1,
      );

      return;
    }

    const result = await command.submit(
      parsed.data,
      draft.assignments,
      draft.clearSecrets,
    );

    if (result?.account) {
      const go = () =>
        navigate(
          `/app/users/${result.account.id}?${new URLSearchParams({ scope: 'all', returnTo: usersListHref(search) })}`,
          { replace: true },
        );
      if (guard) guard.approved(go);
      else go();
    } else if (
      result?.failure &&
      Object.keys(result.failure.fields).length &&
      result.failure.error.kind !== 'forbidden'
    ) {
      const fields = result.failure.fields;
      const target = Object.keys(fields).some((key) =>
        /profile|credentials|confirmation/.test(key),
      )
        ? 0
        : Object.keys(fields).some((key) => /access|assignments/.test(key))
          ? 1
          : 2;
      showErrors(fields, target);
    }
  };

  const disabledReason =
    command.retrySeconds > 0
      ? `Chờ ${command.retrySeconds} giây trước khi thử lại.`
      : command.phase === 'uncertain'
        ? 'Kiểm tra kết quả trước khi tạo tài khoản khác.'
        : command.locked
          ? 'Không thể tiếp tục. Kiểm tra quyền hoặc tải lại trang.'
          : undefined;

  return (
    <PageShell
      title="Thiết lập tài khoản"
      contentWidth="wide"
      headingPresentation="hidden"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Người dùng', href: usersListHref(search) },
        { label: 'Tài khoản mới' },
      ]}
      actions={[
        {
          id: 'cancel-create',
          kind: 'command',
          label: 'Hủy',
          priority: 'secondary',
          disabledReason: command.busy ? 'Đang xử lý yêu cầu.' : undefined,
          onSelect: () => navigate(usersListHref(search)),
        },
      ]}
    >
      <form
        noValidate
        aria-label="Thiết lập tài khoản"
        className="mx-auto w-full max-w-page-wide"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <UserCreateStepper
          step={draft.step}
          visited={draft.visited}
          completed={[
            draft.visited > 0 &&
              !Object.keys(accountInvalid).length &&
              !Object.keys(draft.errors).some((key) =>
                /profile|credentials|confirmation/.test(key),
              ),
            draft.visited > 1 &&
              !Object.keys(accessInvalid).length &&
              !Object.keys(draft.errors).some((key) =>
                /access|assignments/.test(key),
              ),
            false,
          ]}
          disabled={command.busy || command.locked}
          onStepChange={navigateStep}
        >
          <div className="min-w-0 space-y-6">
            <CreateFeedback command={command} login={draft.account.login} />
            <fieldset
              ref={content}
              disabled={command.busy || command.locked}
              className="min-w-0 border-0 p-0"
            >
              <legend className="sr-only">
                {userCreateSteps[draft.step].title}
              </legend>
              {draft.step === 0 && <UserCreateAccount draft={draft} />}
              {draft.step === 1 && (
                <UserCreateAccess
                  draft={draft}
                  assignments={assignments}
                  retry={(index) => {
                    void roles[index].refetch();
                  }}
                />
              )}
              {draft.step === 2 && (
                <UserCreateReview draft={draft} assignments={assignments} />
              )}
            </fieldset>
            {command.busy && (
              <p role="status" className="text-sm text-muted-foreground">
                {command.phase === 'checking'
                  ? 'Đang kiểm tra quyền và dữ liệu trước khi gửi…'
                  : 'Đang tạo tài khoản…'}
              </p>
            )}
            <FormActionBar
              placement="sticky"
              pending={command.busy}
              submitLabel={
                draft.step === 2
                  ? 'Tạo tài khoản'
                  : draft.returnToReview
                    ? 'Trở lại xác nhận'
                    : 'Tiếp tục'
              }
              submitIcon={
                draft.step === 2 ? (
                  <UserPlus aria-hidden="true" className="size-4" />
                ) : (
                  <ArrowRight aria-hidden="true" className="size-4" />
                )
              }
              disabledReason={disabledReason}
              leading={
                draft.step > 0 && (
                  <Button
                    type="button"
                    size="lg"
                    variant="secondary"
                    icon={<ArrowLeft aria-hidden="true" className="size-4" />}
                    disabled={command.busy || command.locked}
                    onClick={() => navigateStep(draft.step - 1)}
                  >
                    Bước trước
                  </Button>
                )
              }
            />
          </div>
        </UserCreateStepper>
      </form>
    </PageShell>
  );
};

const CreateFeedback = ({
  command,
  login,
}: {
  command: ReturnType<typeof useUserCreateCommand>;
  login: string;
}) => {
  if (command.phase === 'uncertain')
    return (
      <Alert variant="warning">
        <AlertTitle>Kết quả tạo tài khoản chưa xác định</AlertTitle>
        <AlertDescription>
          <p>
            Yêu cầu tạo đã được gửi nhưng chưa xác nhận được kết quả. Không gửi
            lại để tránh tạo trùng. Mật khẩu đã được xóa; các thông tin khác
            được giữ.
          </p>
          <Button asChild variant="link">
            <Link
              to={`/app/users?${new URLSearchParams({ scope: 'all', q: login.trim() })}`}
              target="_blank"
              rel="noreferrer"
            >
              Kiểm tra tài khoản bằng email (tab mới)
            </Link>
          </Button>
        </AlertDescription>
      </Alert>
    );
  if (!command.failure) return null;

  return (
    <Alert variant={command.phase === 'forbidden' ? 'destructive' : 'warning'}>
      <AlertTitle>
        {command.failure.stage === 'preflight'
          ? 'Chưa gửi yêu cầu tạo tài khoản'
          : 'Tài khoản chưa được tạo'}
      </AlertTitle>
      <AlertDescription>
        <p>
          {command.phase === 'forbidden'
            ? 'Bạn không còn quyền tạo tài khoản. Kiểm tra quyền truy cập trước khi tiếp tục.'
            : command.retrySeconds > 0
              ? `Chờ ${command.retrySeconds} giây trước khi thử lại.`
              : command.failure.stage === 'preflight'
                ? 'Không hoàn tất kiểm tra dữ liệu hoặc vai trò đã thay đổi. Bản nháp và mật khẩu vẫn được giữ. Kiểm tra quyền truy cập hoặc thử tạo lại sau.'
                : 'Kiểm tra lỗi tại các trường liên quan. Mật khẩu đã được xóa sau lần gửi; nhập lại ở bước Tài khoản trước khi thử lại.'}
        </p>
      </AlertDescription>
    </Alert>
  );
};
