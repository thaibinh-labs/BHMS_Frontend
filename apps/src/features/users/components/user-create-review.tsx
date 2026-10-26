import { Pencil, ShieldCheck } from 'lucide-react';

import { PageSection } from '@/components/layouts';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { InputField } from '@/components/ui/form/input-field';

import type { useUserCreateDraft } from '../hooks/use-user-create-draft';
import type { AssignmentState } from '../lib/user-create-model';

import { EffectiveAccess } from './user-create-permissions';

export const UserCreateReview = ({
  draft,
  assignments,
}: {
  draft: ReturnType<typeof useUserCreateDraft>;
  assignments: AssignmentState[];
}) => (
  <PageSection
    title="Xác nhận tài khoản mới"
    description="Đối chiếu thông tin và phạm vi quyền trước khi tạo tài khoản hoạt động."
  >
    <div className="space-y-6">
      <section className="space-y-4" aria-label="Thông tin tài khoản xác nhận">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-section-title">Thông tin tài khoản</h3>
          <Button
            type="button"
            variant="ghost"
            className="text-primary underline-offset-4 hover:bg-transparent hover:underline focus-visible:underline active:text-primary-active"
            icon={<Pencil aria-hidden="true" className="size-4" />}
            onClick={() => draft.edit(0)}
          >
            Sửa tài khoản
          </Button>
        </div>
        <dl className="grid gap-4 rounded-control bg-muted p-4 text-sm sm:grid-cols-2">
          <div className="min-w-0 space-y-1">
            <dt className="text-muted-foreground">Tên hiển thị</dt>
            <dd className="font-medium [overflow-wrap:anywhere]">
              {draft.account.name.trim()}
            </dd>
          </div>
          <div className="min-w-0 space-y-1">
            <dt className="text-muted-foreground">Email đăng nhập</dt>
            <dd className="font-medium [overflow-wrap:anywhere]">
              {draft.account.login.trim()}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground">Mật khẩu</dt>
            <dd>
              {draft.account.password
                ? 'Đã thiết lập'
                : 'Cần nhập lại sau lần gửi trước.'}
            </dd>
          </div>
          <div className="space-y-1">
            <dt className="text-muted-foreground">Trạng thái sau khi tạo</dt>
            <dd>Hoạt động</dd>
          </div>
        </dl>
      </section>
      <section
        className="space-y-4 border-t pt-5"
        aria-label="Quyền truy cập xác nhận"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-section-title">Phạm vi truy cập</h3>
          <Button
            type="button"
            variant="ghost"
            className="text-primary underline-offset-4 hover:bg-transparent hover:underline focus-visible:underline active:text-primary-active"
            icon={<Pencil aria-hidden="true" className="size-4" />}
            onClick={() => draft.edit(1)}
          >
            Sửa quyền truy cập
          </Button>
        </div>
        {draft.owner ? (
          <Alert role="note" variant="warning">
            <ShieldCheck aria-hidden="true" />
            <AlertDescription>
              <p className="font-medium">Owner toàn hệ thống</p>
              <p className="mt-1">
                Tài khoản có quyền quản trị toàn hệ thống. Không gửi phân quyền
                theo từng khu trọ.
              </p>
            </AlertDescription>
          </Alert>
        ) : (
          <>
            <ul aria-label="Khu trọ được phân quyền" className="space-y-4">
              {assignments.map((state) => (
                <li
                  key={state.row.draftId}
                  className="min-w-0 space-y-3 rounded-control border p-4"
                >
                  <h4 className="text-sm font-semibold [overflow-wrap:anywhere]">
                    {state.row.propertyLabel ?? state.row.propertyId}
                  </h4>
                  <p className="text-sm [overflow-wrap:anywhere]">
                    <span className="text-muted-foreground">Vai trò: </span>
                    {state.row.role?.name ?? state.row.roleId}
                  </p>
                  {state.problem && (
                    <p role="status" className="text-sm text-warning">
                      {state.problem}
                    </p>
                  )}
                  <EffectiveAccess
                    inherited={state.inherited}
                    additional={state.additional}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <section
        className="space-y-4 border-t pt-5"
        aria-label="Lý do và xác nhận tạo tài khoản"
      >
        <InputField
          label="Lý do tạo tài khoản"
          name="reason"
          required
          maxLength={500}
          value={draft.reason}
          error={draft.errors.reason}
          onChange={(event) => draft.updateReason(event.target.value)}
        />
      </section>
    </div>
  </PageSection>
);
