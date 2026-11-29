import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  capabilityLabel,
  localCapabilityMetadata,
  permissionModuleLabel,
} from '@/features/access/permission-presentation';
import { translate, useTranslate } from '@/lib/i18n/instance';
import type { Translate } from '@/lib/i18n/resources';

import type { AuditDetail } from '../api/audit-contracts';

const metadataFor = (key: string) =>
  localCapabilityMetadata.find((item) => item.key === key);

const labelFor = (key: string, t: Translate = translate) => {
  const metadata = metadataFor(key);

  return metadata ? capabilityLabel(metadata, t) : key;
};

const roleLabel = (role: string, t: Translate = translate) => {
  const labels: Record<string, string> = {
    Owner: t('common:systemOwner'),
    Manager: t('common:roleManager'),
    CashierAccountant: t('common:roleCashierAccountant'),
  };

  return role ? labels[role] ?? role : t('audit:roleNameHidden');
};

export const AuditAccessSnapshot = ({ detail }: { detail: AuditDetail }) => {
  const t = useTranslate();

  const snapshot = detail.actorAccessSnapshot;
  const modules = [
    ...new Set(snapshot.capabilities.map((key) => metadataFor(key)?.module)),
  ];
  const required = detail.requiredCapability;
  const requiredModule = required ? metadataFor(required)?.module : undefined;

  return (
    <div className="inline-flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
      <Sheet key={detail.event.id}>
        <SheetTrigger asChild>
          <Button variant="link" size="sm" className="h-auto min-h-11 px-0">
            {t('audit:permissionDetails')}
          </Button>
        </SheetTrigger>
        <SheetContent
          closeLabel={t('audit:close')}
          className="flex w-full flex-col gap-0 p-0 sm:max-w-[35rem]"
        >
          <SheetHeader className="shrink-0 border-b p-card pr-14">
            <SheetTitle>{t('audit:actorPermissionsAtEventTime')}</SheetTitle>
            <SheetDescription>
              {t(
                'audit:historicalInformationDoNotUseItToDetermineCurrentPermissions',
              )}
            </SheetDescription>
          </SheetHeader>
          {/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- Keyboard users must be able to focus and scroll the evidence region. */}
          <div
            role="region"
            aria-label={t('audit:recordedPermissionData')}
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {snapshot.isRedacted && (
              <p className="mb-4 text-sm">
                {t('audit:somePermissionInformationIsHidden')}
              </p>
            )}
            <dl className="divide-y rounded-control border px-4 text-sm">
              <div className="grid min-w-0 gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-muted-foreground">
                  {t('audit:requiredCapability')}
                </dt>
                <dd className="min-w-0 font-semibold [overflow-wrap:anywhere]">
                  {requiredModule &&
                    `${permissionModuleLabel(requiredModule, t)} · `}
                  {required === null
                    ? t('audit:notRecorded')
                    : labelFor(required, t)}
                </dd>
              </div>
              <div className="grid min-w-0 gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-muted-foreground">{t('common:role')}</dt>
                <dd className="min-w-0">
                  {snapshot.roles.length ? (
                    <ul className="flex flex-wrap gap-x-3 gap-y-1">
                      {snapshot.roles.map((role, index) => (
                        <li
                          key={`${role}-${index}`}
                          className="[overflow-wrap:anywhere]"
                        >
                          {roleLabel(role, t)}
                        </li>
                      ))}
                    </ul>
                  ) : snapshot.isRedacted ? (
                    t('audit:noRolesMayBeDisplayed')
                  ) : (
                    t('audit:noRolesRecorded')
                  )}
                </dd>
              </div>
            </dl>
            <section
              aria-label={t('audit:recordedCapabilities')}
              className="mt-6 space-y-3"
            >
              <h3 className="text-section-title">{t('common:capabilities')}</h3>
              {modules.length ? (
                <dl className="divide-y border-t text-sm">
                  {modules.map((module) => (
                    <div
                      key={module ?? 'unknown'}
                      className="grid min-w-0 gap-2 py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4"
                    >
                      <dt
                        className={
                          module
                            ? 'min-w-0 font-medium [overflow-wrap:anywhere]'
                            : 'sr-only'
                        }
                      >
                        {module
                          ? permissionModuleLabel(module, t)
                          : t('common:capabilities')}
                      </dt>
                      <dd className="min-w-0">
                        <ul className="flex flex-wrap gap-2">
                          {snapshot.capabilities
                            .filter(
                              (key) => metadataFor(key)?.module === module,
                            )
                            .map((key) => (
                              <li
                                key={key}
                                className={
                                  key === required
                                    ? 'max-w-full rounded-control border border-primary/20 bg-primary/10 px-2 py-1 font-semibold text-primary [overflow-wrap:anywhere]'
                                    : 'max-w-full rounded-control border bg-secondary/50 px-2 py-1 [overflow-wrap:anywhere]'
                                }
                              >
                                {labelFor(key, t)}
                              </li>
                            ))}
                        </ul>
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="text-sm">
                  {snapshot.isRedacted
                    ? t('audit:noCapabilitiesMayBeDisplayed')
                    : t('audit:noCapabilitiesRecorded')}
                </p>
              )}
            </section>
          </div>
          {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
        </SheetContent>
      </Sheet>
      {snapshot.isRedacted && (
        <p className="text-xs font-normal text-muted-foreground">
          {t('audit:somePermissionInformationIsHidden')}
        </p>
      )}
    </div>
  );
};
