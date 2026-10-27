import type { UserAccount } from '../api/users';

export const AccountFacts = ({
  account,
}: {
  account: Pick<UserAccount, 'loginIdentifier'>;
}) => (
  <dl className="min-w-0 text-sm">
    <div className="min-w-0">
      <dt className="text-muted-foreground">Email đăng nhập</dt>
      <dd className="font-medium [overflow-wrap:anywhere]">
        {account.loginIdentifier}
      </dd>
    </div>
  </dl>
);
