import { Pencil, ShieldCheck } from 'lucide-react';

import { PageSection } from '@/components/layouts';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { InputField } from '@/components/ui/form/input-field';
import { messageText } from '@/lib/i18n/controlled-errors';
import { useTranslate } from '@/lib/i18n/instance';

import type { useUserCreateDraft } from '../hooks/use-user-create-draft';
import type { AssignmentState } from '../lib/user-create-model';

import { EffectiveAccess } from './user-create-permissions';

export const UserCreateReview = ({
  draft,
  assignments,
}: {
  draft: ReturnType<typeof useUserCreateDraft>;
  assignments: AssignmentState[];
}) => {
  const t = useTranslate();

  return (
    <PageSection
      title={t('users:confirmNewAccount')}
      description={t(
        'users:reviewTheInformationAndAccessScopeBeforeCreatingAnActive',
      )}
    >
      <div className="space-y-6">
        <section
          className="space-y-4"
          aria-label={t('users:confirmedAccountInformation')}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-section-title">
              {t('users:accountInformation')}
            </h3>
            <Button
              type="button"
              variant="ghost"
              className="text-primary underline-offset-4 hover:bg-transparent hover:underline focus-visible:underline active:text-primary-active"
              icon={<Pencil aria-hidden="true" className="size-4" />}
              onClick={() => draft.edit(0)}
            >
              {t('users:editAccount')}
            </Button>
          </div>
          <dl className="grid gap-4 rounded-control bg-muted p-4 text-sm sm:grid-cols-2">
            <div className="min-w-0 space-y-1">
              <dt className="text-muted-foreground">
                {t('common:displayName')}
              </dt>
              <dd className="font-medium [overflow-wrap:anywhere]">
                {draft.account.name.trim()}
              </dd>
            </div>
            <div className="min-w-0 space-y-1">
              <dt className="text-muted-foreground">{t('users:loginEmail')}</dt>
              <dd className="font-medium [overflow-wrap:anywhere]">
                {draft.account.login.trim()}
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="text-muted-foreground">{t('common:password')}</dt>
              <dd>
                {draft.account.password
                  ? t('users:set')
                  : t('users:mustBeReEnteredAfterThePreviousSubmission')}
              </dd>
            </div>
            <div className="space-y-1">
              <dt className="text-muted-foreground">
                {t('users:statusAfterCreation')}
              </dt>
              <dd>{t('common:active')}</dd>
            </div>
          </dl>
        </section>
        <section
          className="space-y-4 border-t pt-5"
          aria-label={t('users:confirmedAccessPermissions')}
        >
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-section-title">{t('users:accessScope')}</h3>
            <Button
              type="button"
              variant="ghost"
              className="text-primary underline-offset-4 hover:bg-transparent hover:underline focus-visible:underline active:text-primary-active"
              icon={<Pencil aria-hidden="true" className="size-4" />}
              onClick={() => draft.edit(1)}
            >
              {t('users:editAccessPermissions')}
            </Button>
          </div>
          {draft.owner ? (
            <Alert role="note" variant="warning">
              <ShieldCheck aria-hidden="true" />
              <AlertDescription>
                <p className="font-medium">{t('common:systemWideOwner')}</p>
                <p className="mt-1">
                  {t(
                    'users:theAccountHasSystemAdministrationAccessNoIndividualPropertyAssignments',
                  )}
                </p>
              </AlertDescription>
            </Alert>
          ) : (
            <>
              <ul
                aria-label={t('users:assignedProperties')}
                className="space-y-4"
              >
                {assignments.map((state) => (
                  <li
                    key={state.row.draftId}
                    className="min-w-0 space-y-3 rounded-control border p-4"
                  >
                    <h4 className="text-sm font-semibold [overflow-wrap:anywhere]">
                      {state.row.propertyLabel ?? state.row.propertyId}
                    </h4>
                    <p className="text-sm [overflow-wrap:anywhere]">
                      <span className="text-muted-foreground">
                        {t('users:role') + ' '}
                      </span>
                      {state.row.role?.name ?? state.row.roleId}
                    </p>
                    {state.problem && (
                      <p role="status" className="text-sm text-warning">
                        {messageText(state.problem, t)}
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
          aria-label={t('users:reasonAndAccountCreationConfirmation')}
        >
          <InputField
            label={t('users:reasonForAccountCreation')}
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
};
