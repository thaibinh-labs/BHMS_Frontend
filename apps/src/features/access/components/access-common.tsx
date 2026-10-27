import { ShieldAlert } from 'lucide-react';
import * as React from 'react';

import { EmptyState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { FormDialog, FormDialogFooter } from '@/components/ui/dialog';

import type { Capability } from '../api/access-contracts';
import { capabilityLabel } from '../lib/access-policy';
import {
  permissionGroupLabel,
  permissionGroups,
  permissionModuleLabel,
  permissionsInGroup,
} from '../lib/permission-groups';

export const MissingRecord = () => (
  <EmptyState
    title="Không tìm thấy dữ liệu"
    description="Dữ liệu không tồn tại hoặc không nằm trong phạm vi truy cập."
  />
);

export const PermissionPicker = ({
  metadata,
  value,
  baseline = [],
  additionalOnly = false,
  ceiling,
  locked = [],
  disabled,
  invalid,
  describedBy,
  onChange,
}: {
  metadata: readonly Capability[];
  value: readonly string[];
  baseline?: readonly string[];
  additionalOnly?: boolean;
  ceiling: readonly string[];
  locked?: readonly string[];
  disabled?: boolean;
  invalid?: boolean;
  describedBy?: string;
  onChange: (keys: string[]) => void;
}) => {
  const pickerId = React.useId();
  const options = React.useMemo(
    () =>
      additionalOnly
        ? metadata.filter(
            (item) => !baseline.includes(item.key) || value.includes(item.key),
          )
        : metadata,
    [additionalOnly, baseline, metadata, value],
  );
  const groups = React.useMemo(() => permissionGroups(options), [options]);
  const initiallyOpen = React.useMemo(
    () =>
      new Set(
        groups.filter((group) => {
          const items = permissionsInGroup(options, group);
          return (
            items.some(
              (item) => value.includes(item.key) || baseline.includes(item.key),
            ) || group === groups[0]
          );
        }),
      ),
    [baseline, groups, options, value],
  );
  const [openGroups, setOpenGroups] =
    React.useState<Set<string>>(initiallyOpen);
  const groupSignature = groups.join('|');
  const initializedGroups = React.useRef('');
  React.useEffect(() => {
    if (groupSignature && initializedGroups.current !== groupSignature) {
      initializedGroups.current = groupSignature;
      setOpenGroups(initiallyOpen);
    }
  }, [groupSignature, initiallyOpen]);
  const renderModules = (items: readonly Capability[]) => (
    <div
      className={
        additionalOnly
          ? 'grid gap-4 sm:grid-cols-2'
          : 'space-y-4 px-2 pb-2 pt-4'
      }
    >
      {[...new Set(items.map((item) => item.module))].map((module) => (
        <fieldset key={module} className="min-w-0 border-0 p-0">
          <legend className="mb-2 text-sm font-medium">
            {permissionModuleLabel(module)}
          </legend>
          <div
            className={
              additionalOnly ? 'space-y-1' : 'grid gap-2 sm:grid-cols-2'
            }
          >
            {items
              .filter((item) => item.module === module)
              .map((item) => {
                const inherited = baseline.includes(item.key);
                const blocked =
                  disabled ||
                  (inherited && !additionalOnly) ||
                  locked.includes(item.key) ||
                  (!ceiling.includes(item.key) && !value.includes(item.key));
                const label = capabilityLabel(item);
                const labelId = `${pickerId}-permission-${item.key.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
                const keyId = `${labelId}-key`;
                return (
                  <div key={item.key}>
                    <label className="flex min-h-11 items-start gap-2 rounded-control p-2 text-sm hover:bg-secondary/60">
                      <Checkbox
                        aria-invalid={invalid}
                        aria-describedby={describedBy}
                        aria-labelledby={`${labelId} ${keyId}`}
                        checked={
                          (!additionalOnly && inherited) ||
                          value.includes(item.key)
                        }
                        disabled={blocked}
                        onCheckedChange={(checked) =>
                          onChange(
                            checked
                              ? [...new Set([...value, item.key])]
                              : value.filter((key) => key !== item.key),
                          )
                        }
                      />
                      <span className="min-w-0 break-words">
                        <span
                          id={labelId}
                          className={
                            additionalOnly
                              ? 'block font-normal'
                              : 'block font-medium'
                          }
                        >
                          {label}
                        </span>
                        <code
                          id={keyId}
                          className="block break-all text-xs text-muted-foreground"
                        >
                          {item.key}
                        </code>
                        {(inherited ||
                          locked.includes(item.key) ||
                          !ceiling.includes(item.key)) && (
                          <span className="text-xs text-muted-foreground">
                            {inherited
                              ? additionalOnly
                                ? 'Đã có từ vai trò'
                                : 'Từ vai trò'
                              : 'Không thể thay đổi'}
                          </span>
                        )}
                      </span>
                    </label>
                    {!additionalOnly &&
                      inherited &&
                      value.includes(item.key) && (
                        <Button
                          type="button"
                          variant="outline"
                          disabled={disabled}
                          aria-label={`Gỡ quyền bổ sung ${item.key}`}
                          onClick={() =>
                            onChange(value.filter((key) => key !== item.key))
                          }
                        >
                          Gỡ quyền bổ sung
                        </Button>
                      )}
                  </div>
                );
              })}
          </div>
        </fieldset>
      ))}
    </div>
  );
  if (additionalOnly) return renderModules(options);
  return (
    <div className="divide-y divide-border">
      {groups.map((group) => {
        const items = permissionsInGroup(options, group);
        const selected = items.filter(
          (item) => value.includes(item.key) || baseline.includes(item.key),
        ).length;
        return (
          <details
            key={group}
            open={openGroups.has(group)}
            onToggle={(event) => {
              const next = new Set(openGroups);
              if (event.currentTarget.open) next.add(group);
              else next.delete(group);
              setOpenGroups(next);
            }}
            className="min-w-0 py-3"
          >
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-control p-2 text-section-title outline-none transition-colors hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 truncate">
                {permissionGroupLabel(group)}
              </span>
              <span className="shrink-0 rounded-supporting bg-muted px-2 py-1 text-xs font-medium text-muted-foreground">
                {selected}/{items.length}
              </span>
            </summary>
            {renderModules(items)}
          </details>
        );
      })}
    </div>
  );
};
export const UnknownPermissions = ({ keys }: { keys: readonly string[] }) =>
  keys.length ? (
    <div
      role="status"
      className="space-y-2 rounded-card border border-warning p-3 text-sm"
    >
      <p>
        Có quyền chưa được nhận diện. Chỉ được xem cho đến khi danh mục quyền
        được đồng bộ.
      </p>
      <ul className="space-y-1">
        {keys.map((key) => (
          <li key={key}>
            <code className="break-all">{key}</code>
          </li>
        ))}
      </ul>
    </div>
  ) : null;

export const PermissionPreview = ({
  keys,
  inherited = [],
  additional = [],
}: {
  keys: readonly string[];
  inherited?: readonly string[];
  additional?: readonly string[];
}) => {
  const effective = [...new Set(keys)];
  const inheritedKeys = new Set(inherited);
  const additionalKeys = new Set(additional);
  return (
    <div className="rounded-card bg-muted p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-sm font-medium">Quyền hiệu lực</h3>
        <span className="text-sm font-semibold text-foreground">
          {effective.length}
        </span>
      </div>
      {(inherited.length > 0 || additional.length > 0) && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          <span>Từ vai trò: {inheritedKeys.size}</span>
          <span>Bổ sung: {additionalKeys.size}</span>
        </div>
      )}
      <details className="mt-3">
        <summary className="inline-flex min-h-11 cursor-pointer items-center text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          Xem mã quyền
        </summary>
        <div className="mt-2 flex flex-wrap gap-2">
          {effective.sort().map((key) => (
            <code
              key={key}
              className="break-all rounded-supporting bg-card px-2 py-1 text-xs text-muted-foreground"
            >
              {key}
            </code>
          ))}
        </div>
      </details>
    </div>
  );
};

export const ConfirmChange = ({
  open,
  busy,
  title,
  description,
  onCancel,
  onConfirm,
}: {
  open: boolean;
  busy: boolean;
  title: string;
  description?: React.ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
}) => (
  <FormDialog
    role="alertdialog"
    title={title}
    description={
      description ??
      'Thay đổi có thể thu hồi quyền truy cập và yêu cầu người dùng đăng nhập lại.'
    }
    open={open}
    busy={busy}
    close={onCancel}
  >
    <FormDialogFooter>
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        onClick={onCancel}
      >
        Hủy
      </Button>
      <Button
        type="button"
        variant="destructive"
        icon={<ShieldAlert aria-hidden="true" className="size-4" />}
        disabled={busy}
        isLoading={busy}
        onClick={onConfirm}
      >
        Xác nhận
      </Button>
    </FormDialogFooter>
  </FormDialog>
);
