import { useQueryClient } from '@tanstack/react-query';
import { ArrowRight, UserPlus } from 'lucide-react';
import * as React from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import {
  FormActionBar,
  PageShell,
  backToListAction,
} from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { notify, notifyApiError } from '@/components/ui/notifications';
import {
  getOnboardingRoles,
  localCapabilityMetadata,
} from '@/features/access/onboarding';
import type { ApiError } from '@/lib/api-error';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorRefreshPolicy } from '@/lib/query-keys';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { createUserAccountSchema, usersApi } from '../api/users';
import { usersListHref } from '../lib/user-navigation';

import { eligible, type DraftAssignment } from './onboarding-assignment';
import { UserCreateSteps } from './user-create-steps';
import { useUserCommand, validateInput } from './user-form';

const steps = ['Hồ sơ', 'Mật khẩu', 'Quyền ban đầu', 'Xem lại'];

export const UserCreate = () => {
  const [step, setStep] = React.useState(0);
  const [login, setLogin] = React.useState('');
  const [name, setName] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [confirmation, setConfirmation] = React.useState('');
  const [owner, setOwner] = React.useState(false);
  const [assignments, setAssignments] = React.useState<DraftAssignment[]>([]);
  const [reason, setReason] = React.useState('');
  const [unknown, setUnknown] = React.useState(false);
  const command = useUserCommand('users:create', (error, context) => {
    if (error.kind === 'unexpected')
      notify({
        type: 'warning',
        title: 'Kết quả tạo tài khoản chưa xác định',
        message:
          'Kiểm tra danh sách bằng email trước khi tạo lại. Thông tin không bí mật được giữ; nhập lại mật khẩu cho lần thử mới.',
        ...context,
      });
    else notifyApiError(error, context);
  });
  const navigate = useNavigate();
  const guard = useOptionalUnsavedChanges();
  const { search } = useLocation();
  const client = useQueryClient();
  const { actor } = useSession();
  const accessErrorId = React.useId();
  const feedback = useOperationFeedback({
    actorId: actor?.id,
    resource: 'users:create',
    refresh: () =>
      withQueryFeedbackOwner(client, actorRefreshPolicy(actor), () =>
        invalidateQueriesAndWait(client, actorRefreshPolicy(actor)),
      ),
  });
  const clearSecrets = () => {
    setPassword('');
    setConfirmation('');
  };
  useDirtyForm(
    Boolean(login || name || password || reason || assignments.length || owner),
    command.busy,
  );
  const accessValid = () => {
    if (
      owner ||
      (assignments.length > 0 &&
        assignments.every((row) => row.propertyId && row.roleId) &&
        new Set(assignments.map((row) => row.propertyId)).size ===
          assignments.length)
    )
      return true;
    command.setErrors({
      'access.assignments':
        'Chọn ít nhất một khu trọ và vai trò hợp lệ; mỗi khu trọ chỉ xuất hiện một lần.',
    });
    return false;
  };
  const advance = () => {
    if (
      step === 0 &&
      !validateInput(
        createUserAccountSchema.shape.profile,
        { loginIdentifier: login, displayName: name },
        (errors) =>
          command.setErrors(
            Object.fromEntries(
              Object.entries(errors).map(([key, message]) => [
                `profile.${key}`,
                message,
              ]),
            ),
          ),
      )
    )
      return;
    if (step === 1 && (!password || password !== confirmation)) {
      command.setErrors({
        'credentials.initialPassword': 'Nhập mật khẩu và xác nhận trùng khớp.',
      });
      return;
    }
    if (step === 2 && !accessValid()) return;
    command.setErrors({});
    setStep(step + 1);
  };
  const cancel = () => navigate(usersListHref(search));
  return (
    <PageShell
      title="Tạo người dùng"
      contentWidth="narrow"
      headingPresentation="compact"
      breadcrumbs={[
        { label: 'BHMS', href: '/app' },
        { label: 'Người dùng', href: usersListHref(search) },
        { label: 'Tạo người dùng' },
      ]}
      actions={[backToListAction(usersListHref(search))]}
    >
      <form
        noValidate
        className="space-y-5"
        onSubmit={async (event) => {
          event.preventDefault();
          if (step < 3) {
            advance();
            return;
          }
          if (unknown || command.busy || command.blocked || !accessValid())
            return;
          if (password !== confirmation) {
            setStep(1);
            command.setErrors({
              'credentials.initialPassword': 'Mật khẩu xác nhận không khớp.',
            });
            return;
          }
          const input = validateInput(
            createUserAccountSchema,
            {
              profile: { loginIdentifier: login, displayName: name },
              credentials: { initialPassword: password },
              access: {
                isGlobalOwner: owner,
                assignments: owner
                  ? []
                  : assignments.map(
                      ({ propertyId, roleId, extraCapabilities }) => ({
                        propertyId,
                        roleId,
                        extraCapabilities,
                      }),
                    ),
              },
              reason,
            },
            command.setErrors,
          );
          if (!input) {
            if (!password) setStep(1);
            return;
          }
          const result = await command.run(async () => {
            // Recheck every selected Property's role immediately before the single create.
            const lists = await Promise.all(
              input.access.assignments.map((row) =>
                getOnboardingRoles(row.propertyId),
              ),
            );
            input.access.assignments.forEach((row, index) => {
              const role = lists[index].find(
                (role) =>
                  role.id === row.roleId && eligible(role, row.propertyId),
              );
              const keys = [
                ...(role?.capabilities ?? []),
                ...row.extraCapabilities,
              ];
              if (
                !role ||
                !keys.includes('property.read') ||
                !row.extraCapabilities.every((key) =>
                  localCapabilityMetadata.some(
                    (item) => item.key === key && item.propertyEligible,
                  ),
                )
              )
                throw {
                  kind: 'validation',
                  status: 400,
                  title: 'Quyền ban đầu không hợp lệ',
                  fieldErrors: {
                    'access.assignments': [
                      'Vai trò phải hoạt động tại khu trọ và quyền hiệu lực phải có property.read.',
                    ],
                  },
                } satisfies ApiError;
            });
            const created = await usersApi.create(input);
            clearSecrets();
            await feedback.afterSave();
            return created;
          });
          clearSecrets();
          if (result) {
            const go = () =>
              navigate(
                `/app/users/${result.value.id}?${new URLSearchParams({ scope: 'all', returnTo: usersListHref(search) })}`,
                {
                  replace: true,
                },
              );
            if (guard) guard.approved(go);
            else go();
          }
        }}
      >
        <p className="text-sm font-medium" aria-live="polite">
          Bước {step + 1}/4 · {steps[step]}
        </p>
        <ol
          className="grid grid-cols-2 gap-2 sm:grid-cols-4"
          aria-label="Các bước tạo tài khoản"
        >
          {steps.map((label, index) => (
            <li
              key={label}
              aria-current={step === index ? 'step' : undefined}
              className={`rounded-control border p-3 text-sm ${step === index ? 'border-primary bg-accent font-semibold' : 'text-muted-foreground'}`}
            >
              {index + 1}. {label}
            </li>
          ))}
        </ol>
        <CreateFailure
          command={command}
          setStep={setStep}
          login={login}
          unknown={unknown}
          setUnknown={setUnknown}
        />
        <fieldset
          name={step === 2 ? 'access.assignments' : undefined}
          tabIndex={step === 2 ? -1 : undefined}
          aria-invalid={
            step === 2 && Boolean(command.errors['access.assignments'])
          }
          aria-describedby={
            step === 2 && command.errors['access.assignments']
              ? accessErrorId
              : undefined
          }
          disabled={command.busy || command.blocked || unknown}
          className="min-w-0 space-y-4 rounded-card border bg-card p-card"
        >
          <legend className="sr-only">{steps[step]}</legend>
          <UserCreateSteps
            step={step}
            login={login}
            setLogin={setLogin}
            name={name}
            setName={setName}
            password={password}
            setPassword={setPassword}
            confirmation={confirmation}
            setConfirmation={setConfirmation}
            owner={owner}
            setOwner={setOwner}
            assignments={assignments}
            setAssignments={setAssignments}
            reason={reason}
            setReason={setReason}
            command={command}
          />
          {step === 2 && (
            <FieldError
              id={accessErrorId}
              message={command.errors['access.assignments']}
            />
          )}
        </fieldset>
        <FormActionBar
          placement="sticky"
          pending={command.busy}
          submitLabel={step === 3 ? 'Tạo tài khoản' : 'Tiếp tục'}
          submitIcon={
            step === 3 ? (
              <UserPlus aria-hidden="true" className="size-4" />
            ) : (
              <ArrowRight aria-hidden="true" className="size-4" />
            )
          }
          disabledReason={
            unknown
              ? 'Kiểm tra kết quả tạo trước khi tiếp tục.'
              : command.blocked
                ? 'Cần khôi phục dữ liệu trước khi tiếp tục.'
                : undefined
          }
          onCancel={cancel}
          leading={
            step > 0 && (
              <Button
                type="button"
                variant="secondary"
                disabled={command.busy || unknown || command.blocked}
                onClick={() => {
                  command.setErrors({});
                  setStep(step - 1);
                }}
              >
                Bước trước
              </Button>
            )
          }
        />
      </form>
    </PageShell>
  );
};

const CreateFailure = ({
  command,
  setStep,
  login,
  unknown,
  setUnknown,
}: {
  command: ReturnType<typeof useUserCommand>;
  setStep: (step: number) => void;
  login: string;
  unknown: boolean;
  setUnknown: (value: boolean) => void;
}) => {
  React.useEffect(() => {
    if (!command.error) return;
    if (command.error.kind === 'unexpected') setUnknown(true);
    else if (
      command.error.kind === 'duplicate-conflict' ||
      Object.keys(command.error.fieldErrors ?? {}).some((key) =>
        key.toLowerCase().startsWith('profile'),
      )
    ) {
      setStep(0);
      if (command.error.kind === 'duplicate-conflict')
        command.setErrors({
          'profile.loginIdentifier': 'Email đăng nhập đã tồn tại.',
        });
    } else if (
      Object.keys(command.error.fieldErrors ?? {}).some((key) =>
        /password|credentials/i.test(key),
      )
    )
      setStep(1);
    else if (
      Object.keys(command.error.fieldErrors ?? {}).some((key) =>
        /access|role|property|capabilities/i.test(key),
      )
    ) {
      setStep(2);
      command.setErrors({
        'access.assignments': Object.values(command.error.fieldErrors ?? {})
          .flat()
          .join(' '),
      });
    }
    // Only react to a new command error, not the retained draft.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command.error]);
  return (
    <>
      {unknown && (
        <div className="flex flex-wrap gap-3">
          <Button asChild variant="outline">
            <Link
              target="_blank"
              rel="noopener noreferrer"
              to={`/app/users?${new URLSearchParams({ scope: 'all', q: login.trim() })}`}
            >
              Tìm tài khoản bằng email (tab mới)
            </Link>
          </Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setUnknown(false);
              command.clear();
              setStep(1);
            }}
          >
            Đã kiểm tra, chuẩn bị lần tạo mới
          </Button>
        </div>
      )}
    </>
  );
};
