import { useQuery, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import {
  PageShell,
  FormActionBar,
  backToListAction,
} from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import { notify, notifyApiError } from '@/components/ui/notifications';
import { accessApi } from '@/features/access/api/access';
import {
  PermissionPicker,
  QueryState,
} from '@/features/access/components/access-common';
import { PropertyPicker } from '@/features/access/components/property-picker';
import { localCapabilityMetadata } from '@/features/access/lib/access-policy';
import type { Assignment, AccessRole } from '@/lib/api-contracts';
import type { ApiError } from '@/lib/api-error';
import { useOperationFeedback } from '@/lib/operation-feedback';
import { actorQueryKey } from '@/lib/property-context';
import {
  invalidateQueriesAndWait,
  withQueryFeedbackOwner,
} from '@/lib/react-query';
import { useSession } from '@/lib/session/session-provider';
import { useDirtyForm, useOptionalUnsavedChanges } from '@/lib/unsaved-changes';

import { createUserAccountSchema, usersApi } from '../api/users';
import { usersListHref } from '../lib/user-navigation';

import { UserField, useUserCommand, validateInput } from './user-form';

type DraftAssignment = Assignment & {
  propertyLabel?: string;
  roleLabel?: string;
};
const eligible = (role: AccessRole, propertyId: string) =>
  role.isActive &&
  !role.isProtected &&
  (role.propertyId === null || role.propertyId === propertyId);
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
      withQueryFeedbackOwner(
        client,
        (query) => query.queryKey[0] === 'actor',
        () =>
          invalidateQueriesAndWait(
            client,
            (query) => query.queryKey[0] === 'actor',
          ),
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
                accessApi.roles(row.propertyId),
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
          {step === 0 && (
            <>
              <UserField
                label="Email đăng nhập"
                name="profile.loginIdentifier"
                errors={command.errors}
                type="email"
                autoComplete="off"
                maxLength={256}
                value={login}
                onChange={(event) => setLogin(event.target.value)}
              />
              <UserField
                label="Tên hiển thị"
                name="profile.displayName"
                errors={command.errors}
                maxLength={200}
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </>
          )}
          {step === 1 && (
            <>
              <UserField
                label="Mật khẩu ban đầu"
                name="credentials.initialPassword"
                errors={command.errors}
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
              <UserField
                label="Xác nhận mật khẩu"
                name="confirmation"
                errors={command.errors}
                type="password"
                autoComplete="new-password"
                value={confirmation}
                onChange={(event) => setConfirmation(event.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Máy chủ kiểm tra chính sách mật khẩu. Mật khẩu không được hiển
                thị ở bước xem lại.
              </p>
            </>
          )}
          {step === 2 && (
            <>
              <label className="flex min-h-11 items-center gap-3 text-sm">
                <input
                  type="checkbox"
                  checked={owner}
                  onChange={(event) => {
                    setOwner(event.target.checked);
                    setAssignments([]);
                  }}
                />
                Owner toàn hệ thống
              </label>
              {owner ? (
                <p className="text-sm">
                  Owner không có phân quyền vận hành ban đầu.
                </p>
              ) : (
                <>
                  <p className="text-sm text-muted-foreground">
                    Mỗi khu trọ cần một vai trò hoạt động và quyền hiệu lực có
                    property.read.
                  </p>
                  {assignments.map((row, index) => (
                    <AssignmentRow
                      key={index}
                      index={index}
                      row={row}
                      disabled={command.busy}
                      change={(next) =>
                        setAssignments(
                          assignments.map((current, position) =>
                            position === index ? next : current,
                          ),
                        )
                      }
                      remove={() =>
                        setAssignments(
                          assignments.filter(
                            (_, position) => position !== index,
                          ),
                        )
                      }
                    />
                  ))}
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() =>
                      setAssignments([
                        ...assignments,
                        { propertyId: '', roleId: '', extraCapabilities: [] },
                      ])
                    }
                  >
                    Thêm khu trọ
                  </Button>
                </>
              )}
            </>
          )}
          {step === 3 && (
            <>
              <h2 className="text-section-title">Xác nhận tài khoản mới</h2>
              <dl className="grid gap-2 break-words text-sm">
                <dt>Email</dt>
                <dd>{login.trim()}</dd>
                <dt>Tên hiển thị</dt>
                <dd>{name.trim()}</dd>
                <dt>Quyền ban đầu</dt>
                <dd>
                  {owner
                    ? 'Owner toàn hệ thống'
                    : `${assignments.length} khu trọ`}
                </dd>
              </dl>
              {!owner && (
                <ul className="space-y-3 text-sm">
                  {assignments.map((row) => (
                    <li
                      key={row.propertyId}
                      className="break-all rounded-control bg-muted p-3"
                    >
                      Khu trọ: {row.propertyLabel ?? row.propertyId} · Vai trò:{' '}
                      {row.roleLabel ?? row.roleId}
                      <p>
                        Quyền bổ sung:{' '}
                        {row.extraCapabilities.join(', ') || 'Không có'}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
              <UserField
                label="Lý do tạo tài khoản"
                name="reason"
                errors={command.errors}
                value={reason}
                maxLength={500}
                onChange={(event) => setReason(event.target.value)}
              />
              <p className="text-sm text-muted-foreground">
                Tạo tài khoản hoạt động và quyền ban đầu bằng một yêu cầu duy
                nhất.
              </p>
            </>
          )}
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

const AssignmentRow = ({
  row,
  index,
  disabled,
  change,
  remove,
}: {
  row: DraftAssignment;
  index: number;
  disabled: boolean;
  change: (row: DraftAssignment) => void;
  remove: () => void;
}) => {
  const roleInputId = React.useId();
  const { actor } = useSession();
  const roles = useQuery({
    queryKey: actorQueryKey(actor, 'onboarding-roles', row.propertyId),
    queryFn: ({ signal }) => accessApi.roles(row.propertyId, signal),
    enabled: Boolean(row.propertyId),
  });
  const options =
    roles.data?.filter((role) => eligible(role, row.propertyId)) ?? [];
  const selected = options.find((role) => role.id === row.roleId);
  return (
    <div className="min-w-0 space-y-3 rounded-card border p-4">
      <label
        htmlFor={`onboarding-property-${index}`}
        className="block text-sm font-medium"
      >
        Khu trọ {index + 1}
      </label>
      <PropertyPicker
        id={`onboarding-property-${index}`}
        value={row.propertyId}
        disabled={disabled}
        onChange={(propertyId, propertyLabel) =>
          change({
            propertyId,
            propertyLabel,
            roleId: '',
            extraCapabilities: [],
          })
        }
      />
      {row.propertyId && (
        <>
          <QueryState
            pending={roles.isPending}
            error={roles.error}
            retry={() => void roles.refetch()}
          />
          <div className="grid gap-2 text-sm">
            <label htmlFor={roleInputId}>Vai trò tại khu trọ {index + 1}</label>
            <select
              id={roleInputId}
              className="min-h-11 w-full min-w-0 rounded-control border bg-background px-3"
              value={row.roleId}
              disabled={disabled || roles.isFetching || roles.isError}
              onChange={(event) => {
                const role = options.find(
                  (item) => item.id === event.target.value,
                );
                change({
                  ...row,
                  roleId: event.target.value,
                  roleLabel: role?.name,
                });
              }}
            >
              <option value="">Chọn vai trò</option>
              {options.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </div>
          {roles.isSuccess && options.length === 0 && (
            <div className="text-sm">
              <p>
                Không có vai trò hoạt động phù hợp. Cần chuẩn bị vai trò trước
                khi tạo tài khoản.
              </p>
              {actor?.globalCapabilities.includes('access.roles.manage') && (
                <Button asChild variant="link">
                  <Link
                    to={`/app/access?propertyId=${row.propertyId}&tab=roles`}
                  >
                    Quản lý vai trò
                  </Link>
                </Button>
              )}
            </div>
          )}
          {selected && (
            <>
              <PermissionPicker
                metadata={localCapabilityMetadata.filter(
                  (item) => item.propertyEligible,
                )}
                value={row.extraCapabilities}
                baseline={selected.capabilities}
                ceiling={localCapabilityMetadata
                  .filter((item) => item.propertyEligible)
                  .map((item) => item.key)}
                disabled={disabled}
                onChange={(extraCapabilities) =>
                  change({ ...row, extraCapabilities })
                }
              />
              {![...selected.capabilities, ...row.extraCapabilities].includes(
                'property.read',
              ) && (
                <p role="alert" className="text-sm text-destructive-text">
                  Cần bổ sung property.read để tài khoản có quyền đọc khu trọ.
                </p>
              )}
            </>
          )}
        </>
      )}
      <Button
        type="button"
        variant="secondary"
        disabled={disabled}
        onClick={remove}
      >
        Gỡ khu trọ {index + 1}
      </Button>
    </div>
  );
};
