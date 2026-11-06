import { useTranslate } from '@/lib/i18n/instance';

import type { UserAccount } from '../api/users';

export const AccountFacts = ({
  account,
}: {
  account: Pick<UserAccount, 'loginIdentifier'>;
}) => {
  const t = useTranslate();

  return (
    <dl className="min-w-0 text-sm">
      <div className="min-w-0">
        <dt className="text-muted-foreground">{t('users:loginEmail')}</dt>
        <dd className="font-medium [overflow-wrap:anywhere]">
          {account.loginIdentifier}
        </dd>
      </div>
    </dl>
  );
};
