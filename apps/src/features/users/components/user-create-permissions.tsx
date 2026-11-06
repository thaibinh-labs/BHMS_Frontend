import {
  localCapabilityMetadata,
  PermissionDetails,
} from '@/features/access/onboarding';
import { useTranslate } from '@/lib/i18n/instance';

export { PermissionDetails } from '@/features/access/onboarding';

const metadataFor = (key: string) =>
  localCapabilityMetadata.find((item) => item.key === key);

export const EffectiveAccess = ({
  inherited,
  additional,
}: {
  inherited: readonly string[];
  additional: readonly string[];
}) => {
  const t = useTranslate();

  const effective = [...new Set([...inherited, ...additional])].sort();
  const overlaps = additional.filter((key) => inherited.includes(key));

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="font-medium">
          {effective.length}
          {' ' + t('users:effectiveCapabilitiesAtProperty')}
        </p>
      </div>
      {overlaps.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {overlaps.length}
          {' ' +
            t(
              'users:extraCapabilitiesAlreadyGrantedByTheRoleExtraCapabilitiesRemain',
            )}
        </p>
      )}
      <PermissionDetails
        keys={inherited}
        title={t('users:viewRoleCapabilities')}
      />
      {additional.length > 0 && (
        <PermissionDetails
          keys={additional}
          title={t('users:viewExtraCapabilities')}
        />
      )}
      {effective.some((key) => !metadataFor(key)) && (
        <p className="text-sm text-warning">
          {t(
            'users:someCapabilitiesHaveNoApplicationLabelCapabilityCodesArePreserved',
          )}
        </p>
      )}
    </div>
  );
};
