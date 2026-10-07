import { useQueryClient } from '@tanstack/react-query';
import { Plus, Save } from 'lucide-react';
import * as React from 'react';
import type {
  FieldErrors,
  FieldValues,
  Path,
  UseFormReturn,
} from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { notifyApiError } from '@/components/ui/notifications';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { getPropertyAccess } from '@/features/properties/api/properties';
import type { ApiError } from '@/lib/api-error';
import { collectFormErrors } from '@/lib/form-feedback';
import { actorQueryKey } from '@/lib/property-context';

import { useAccessScope, BackToAccess } from './access-common';

export const useEditorAuthority = (
  target: string,
  capability: string,
  enabled = true,
) => {
  const scope = useAccessScope();
  const client = useQueryClient();
  const [checked, setChecked] = React.useState(false);
  const [error, setError] = React.useState<ApiError | null>(null);
  const latest = React.useRef(scope);
  latest.current = scope;
  const verify = React.useCallback(async () => {
    const currentScope = latest.current;
    const actor = await currentScope.revalidateActor();
    const deny = () => {
      throw {
        kind: 'forbidden',
        status: 403,
        title: 'Không có quyền thực hiện',
        fieldErrors: {},
      } satisfies ApiError;
    };
    if (!actor || actor.id !== currentScope.actor?.id) return deny();
    if (currentScope.global) {
      if (
        !actor.hasGlobalPropertyAccess ||
        !actor.globalCapabilities.includes(capability)
      )
        return deny();
      return { global: true, capabilities: actor.globalCapabilities };
    }
    if (!currentScope.propertyId) return deny();
    const access = await getPropertyAccess(currentScope.propertyId);
    client.setQueryData(
      actorQueryKey(actor, 'property-access', currentScope.propertyId),
      access,
    );
    if (
      latest.current.propertyId !== currentScope.propertyId ||
      access.accessVersion !== actor.accessVersion ||
      !access.effectiveCapabilities.includes(capability)
    )
      return deny();
    return {
      global: actor.hasGlobalPropertyAccess,
      capabilities: access.effectiveCapabilities,
    };
  }, [capability, client]);
  React.useEffect(() => {
    let active = true;
    setChecked(false);
    setError(null);
    if (!enabled) return undefined;
    void verify()
      .then(() => {
        if (active) setChecked(true);
      })
      .catch((cause) => {
        if (active) {
          setError(cause as ApiError);
          notifyApiError(cause, {
            actorId: scope.actor?.id,
            resource: `authority:${target}:${scope.propertyId ?? 'global'}`,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [
    target,
    scope.actor?.id,
    scope.actor?.accessVersion,
    scope.propertyId,
    scope.global,
    verify,
    enabled,
  ]);
  return { checked, error, verify };
};

export const ValidationSummary = ({
  errors,
  showInlineError = true,
}: {
  errors: FieldErrors;
  showInlineError?: boolean;
}) => {
  const ref = React.useRef<HTMLDivElement>(null);
  const items = collectFormErrors(errors);
  if (!items.length || !showInlineError) return null;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      className="space-y-2 rounded-card border border-destructive bg-destructive-surface p-4 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <h2 className="font-medium">Kiểm tra thông tin trước khi lưu</h2>
      <ul className="list-inside list-disc text-sm">
        {items.map((item) => (
          <li key={item.field}>
            <a
              href={`#field-${item.field}`}
              onClick={(event) => {
                event.preventDefault();
                document.getElementById(`field-${item.field}`)?.focus();
              }}
            >
              {item.message}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
};
export const applyServerErrors = <T extends FieldValues>(
  form: UseFormReturn<T>,
  error: ApiError,
) => {
  for (const [key, messages] of Object.entries(error.fieldErrors ?? {})) {
    const field = key.charAt(0).toLowerCase() + key.slice(1);
    form.setError(field as Path<T>, {
      type: 'server',
      message: messages.join(' '),
    });
  }
};
export const FieldError = ({
  message,
  id,
}: {
  message?: string;
  id: string;
}) =>
  message ? (
    <p id={id} className="text-sm text-destructive-text" role="alert">
      {message}
    </p>
  ) : null;
export const EditorActions = ({
  disabled,
  busy,
  primaryLabel = 'Lưu thay đổi',
  presentation = 'footer',
}: {
  disabled: boolean;
  busy: boolean;
  primaryLabel?: string;
  presentation?: 'footer' | 'toolbar';
}) => (
  <div
    className={
      presentation === 'toolbar'
        ? 'ml-auto flex shrink-0 items-center gap-2'
        : 'flex flex-wrap justify-end gap-3 border-t bg-background pt-5 max-sm:[&>*]:w-full'
    }
  >
    <BackToAccess compact={presentation === 'toolbar'} />
    {presentation === 'toolbar' ? (
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="submit"
              disabled={disabled || busy}
              isLoading={busy}
              aria-label={busy ? 'Đang lưu…' : primaryLabel}
              className="size-11 shrink-0 gap-0 p-0 md:w-auto md:gap-2 md:px-3.5"
              icon={
                primaryLabel === 'Tạo vai trò' ? (
                  <Plus className="size-4" aria-hidden="true" />
                ) : (
                  <Save className="size-4" aria-hidden="true" />
                )
              }
            >
              <span className="hidden md:inline">
                {busy
                  ? 'Đang lưu…'
                  : primaryLabel === 'Tạo vai trò'
                    ? 'Tạo'
                    : 'Lưu'}
              </span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>{busy ? 'Đang lưu…' : primaryLabel}</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    ) : (
      <Button type="submit" disabled={disabled || busy}>
        {busy ? 'Đang lưu…' : primaryLabel}
      </Button>
    )}
  </div>
);
