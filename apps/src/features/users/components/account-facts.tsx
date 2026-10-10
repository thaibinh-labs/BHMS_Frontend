import type { UserAccount } from '../api/users';

export const AccountFacts = ({
  account,
}: {
  account: Pick<
    UserAccount,
    'loginIdentifier' | 'displayName' | 'isGlobalOwner' | 'assignments'
  >;
}) => (
  <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2">
    <div className="min-w-0">
      <dt className="text-muted-foreground">Email đăng nhập</dt>
      <dd className="break-words">{account.loginIdentifier}</dd>
    </div>
    <div className="min-w-0">
      <dt className="text-muted-foreground">Tên hiển thị</dt>
      <dd className="break-words">{account.displayName}</dd>
    </div>
    <div>
      <dt className="text-muted-foreground">Quyền truy cập</dt>
      <dd>
        {account.isGlobalOwner
          ? 'Owner toàn hệ thống'
          : `${account.assignments.length} khu trọ được phân quyền`}
      </dd>
    </div>
  </dl>
);
