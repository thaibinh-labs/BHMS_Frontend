import { PageSection } from '@/components/layouts';
import { InputField } from '@/components/ui/form/input-field';

import type { useUserCreateDraft } from '../hooks/use-user-create-draft';

import { PasswordFields } from './password-fields';

export const UserCreateAccount = ({
  draft,
}: {
  draft: ReturnType<typeof useUserCreateDraft>;
}) => (
  <div className="space-y-8">
    <PageSection
      title="Thông tin tài khoản"
      description="Các trường đều bắt buộc."
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          label="Email đăng nhập"
          name="profile.loginIdentifier"
          type="email"
          autoComplete="off"
          required
          maxLength={256}
          value={draft.account.login}
          error={draft.errors['profile.loginIdentifier']}
          onChange={(event) => draft.updateAccount('login', event.target.value)}
        />
        <InputField
          label="Tên hiển thị"
          name="profile.displayName"
          autoComplete="off"
          required
          maxLength={200}
          value={draft.account.name}
          error={draft.errors['profile.displayName']}
          onChange={(event) => draft.updateAccount('name', event.target.value)}
        />
      </div>
    </PageSection>
    <PageSection className="border-t pt-6" title="Mật khẩu đăng nhập">
      <div className="grid gap-5 sm:grid-cols-2">
        <PasswordFields
          variant="initial"
          password={draft.account.password}
          confirmation={draft.account.confirmation}
          errors={draft.errors}
          onPasswordChange={(value) => draft.updateAccount('password', value)}
          onConfirmationChange={(value) =>
            draft.updateAccount('confirmation', value)
          }
        />
      </div>
      <p className="text-sm text-muted-foreground">
        Chính sách mật khẩu được kiểm tra khi tạo tài khoản.
      </p>
    </PageSection>
  </div>
);
