import { Button } from '@/components/ui/button';

import { AssignmentRow, type DraftAssignment } from './onboarding-assignment';
import { UserField, useUserCommand } from './user-form';

export const UserCreateSteps = ({
  step,
  login,
  setLogin,
  name,
  setName,
  password,
  setPassword,
  confirmation,
  setConfirmation,
  owner,
  setOwner,
  assignments,
  setAssignments,
  reason,
  setReason,
  command,
}: {
  step: number;
  login: string;
  setLogin: (value: string) => void;
  name: string;
  setName: (value: string) => void;
  password: string;
  setPassword: (value: string) => void;
  confirmation: string;
  setConfirmation: (value: string) => void;
  owner: boolean;
  setOwner: (value: boolean) => void;
  assignments: DraftAssignment[];
  setAssignments: (value: DraftAssignment[]) => void;
  reason: string;
  setReason: (value: string) => void;
  command: Pick<ReturnType<typeof useUserCommand>, 'errors' | 'busy'>;
}) => (
  <>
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
          Máy chủ kiểm tra chính sách mật khẩu. Mật khẩu không được hiển thị ở
          bước xem lại.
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
          <p className="text-sm">Owner không có phân quyền vận hành ban đầu.</p>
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
                    assignments.filter((_, position) => position !== index),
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
            {owner ? 'Owner toàn hệ thống' : `${assignments.length} khu trọ`}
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
          Tạo tài khoản hoạt động và quyền ban đầu bằng một yêu cầu duy nhất.
        </p>
      </>
    )}
  </>
);
