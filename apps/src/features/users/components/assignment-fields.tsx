import { Trash2 } from 'lucide-react';

import { Button, IconHoverUnderline } from '@/components/ui/button';
import { FieldError } from '@/components/ui/form/field-error';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SELECT_EMPTY_VALUE,
} from '@/components/ui/select';
import { PermissionDetails } from '@/features/access/permission-presentation';
import { useTranslate } from '@/lib/i18n/instance';

import { propertyRoles, type PropertyRole, type Role } from '../api/users';

import { PropertyPicker } from './property-picker';

export type AssignmentDraft = {
  propertyId: string;
  role: PropertyRole | '';
  propertyLabel?: string;
};

export const roleLabelKey = (role: PropertyRole) =>
  `common:role${role}` as const;

/** One (Property, role) row; the role's capabilities are fixed and shown read-only. */
export const AssignmentFields = ({
  index,
  value,
  roles,
  field,
  errors,
  excludedIds,
  disabled,
  onChange,
  onRemove,
}: {
  index: number;
  value: AssignmentDraft;
  roles: readonly Role[] | undefined;
  /** Builds the error key and element id of one field of this row. */
  field: (name: 'propertyId' | 'role') => string;
  errors: Record<string, string | undefined>;
  excludedIds: readonly string[];
  disabled: boolean;
  onChange: (next: AssignmentDraft) => void;
  onRemove: () => void;
}) => {
  const t = useTranslate();

  const propertyField = field('propertyId');
  const roleField = field('role');
  const capabilities = roles?.find(
    (role) => role.name === value.role,
  )?.capabilities;

  return (
    <fieldset
      disabled={disabled}
      className="relative min-w-0 space-y-4 rounded-card border p-card"
    >
      <legend className="max-w-full px-1 text-sm font-medium [overflow-wrap:anywhere]">
        {value.propertyLabel || t('common:propertyValue', { v0: index + 1 })}
      </legend>
      <div className="absolute right-4 top-0">
        <Button
          type="button"
          size="icon"
          variant="tertiary"
          className="group text-destructive hover:bg-transparent hover:text-destructive active:text-destructive"
          aria-label={t('common:removePropertyValue', { v0: index + 1 })}
          disabled={disabled}
          onClick={onRemove}
        >
          <IconHoverUnderline>
            <Trash2 aria-hidden="true" className="size-4" />
          </IconHoverUnderline>
        </Button>
      </div>
      <div className="grid min-w-0 gap-toolbar md:grid-cols-2">
        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`field-${propertyField}`}
            className="block text-sm font-medium"
          >
            {t('common:propertyValue', { v0: index + 1 })}
          </label>
          <PropertyPicker
            id={`field-${propertyField}`}
            disabled={disabled}
            invalid={Boolean(errors[propertyField])}
            describedBy={`${propertyField}-error`}
            excludedIds={excludedIds}
            value={value.propertyId}
            onChange={(propertyId, propertyLabel) =>
              onChange({ ...value, propertyId, propertyLabel })
            }
          />
          <FieldError
            id={`${propertyField}-error`}
            message={errors[propertyField]}
          />
        </div>
        <div className="min-w-0 space-y-2">
          <label
            htmlFor={`field-${roleField}`}
            className="block text-sm font-medium"
          >
            {t('users:roleAtPropertyValue', { v0: index + 1 })}
          </label>
          <Select
            value={value.role || SELECT_EMPTY_VALUE}
            onValueChange={(role) =>
              onChange({
                ...value,
                role: role === SELECT_EMPTY_VALUE ? '' : (role as PropertyRole),
              })
            }
            disabled={disabled}
          >
            <SelectTrigger
              id={`field-${roleField}`}
              className="w-full"
              aria-describedby={`${roleField}-error`}
              aria-invalid={Boolean(errors[roleField])}
            >
              <SelectValue placeholder={t('common:selectRole')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={SELECT_EMPTY_VALUE}>
                {t('common:selectRole')}
              </SelectItem>
              {propertyRoles.map((role) => (
                <SelectItem key={role} value={role}>
                  {t(roleLabelKey(role))}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <FieldError id={`${roleField}-error`} message={errors[roleField]} />
        </div>
      </div>
      {capabilities && (
        <PermissionDetails
          keys={capabilities}
          title={t('users:viewRoleCapabilities')}
        />
      )}
    </fieldset>
  );
};
