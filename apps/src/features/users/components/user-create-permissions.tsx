import { Check, ChevronDown } from 'lucide-react';

import { Checkbox } from '@/components/ui/checkbox';
import {
  capabilityLabel,
  localCapabilityMetadata,
  moduleLabels,
} from '@/features/access/onboarding';

const metadataFor = (key: string) =>
  localCapabilityMetadata.find((item) => item.key === key);
const labelFor = (key: string) => {
  const item = metadataFor(key);
  return item ? capabilityLabel(item) : key;
};
const moduleFor = (key: string) => metadataFor(key)?.module ?? 'unknown';
const modulesFor = (keys: readonly string[]) => [
  ...new Set(keys.map(moduleFor)),
];

export const PermissionDetails = ({
  keys,
  title,
}: {
  keys: readonly string[];
  title: string;
}) => (
  <details className="group min-w-0 rounded-control border">
    <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control px-3 py-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:text-primary-active">
      <span>
        {title} ({new Set(keys).size})
      </span>
      <ChevronDown
        aria-hidden="true"
        className="size-4 shrink-0 group-open:rotate-180"
      />
    </summary>
    <div className="grid gap-5 border-t p-4 sm:grid-cols-2">
      {modulesFor(keys).map((module) => (
        <div key={module} className="min-w-0 space-y-2">
          <h4 className="text-sm font-medium">
            {moduleLabels[module] ?? 'Quyền chưa có nhãn'}
          </h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            {keys
              .filter((key) => moduleFor(key) === module)
              .map((key) => (
                <li
                  key={key}
                  className="flex items-start gap-2 [overflow-wrap:anywhere]"
                >
                  <Check
                    aria-hidden="true"
                    className="mt-0.5 size-4 shrink-0"
                  />
                  <span>{labelFor(key)}</span>
                </li>
              ))}
          </ul>
        </div>
      ))}
      {!keys.length && (
        <p className="text-sm text-muted-foreground">Không có quyền.</p>
      )}
    </div>
  </details>
);

export const EffectiveAccess = ({
  inherited,
  additional,
}: {
  inherited: readonly string[];
  additional: readonly string[];
}) => {
  const effective = [...new Set([...inherited, ...additional])].sort();
  const overlaps = additional.filter((key) => inherited.includes(key));
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="font-medium">
          {effective.length} quyền hiệu lực tại khu trọ
        </p>
      </div>
      {overlaps.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {overlaps.length} quyền bổ sung đã có trong vai trò. Quyền bổ sung vẫn
          được giữ riêng; tổng quyền hiệu lực không tính trùng.
        </p>
      )}
      <PermissionDetails keys={inherited} title="Xem quyền từ vai trò" />
      {additional.length > 0 && (
        <PermissionDetails keys={additional} title="Xem quyền bổ sung" />
      )}
      {effective.some((key) => !metadataFor(key)) && (
        <p className="text-sm text-warning">
          Một số quyền chưa có nhãn trong ứng dụng. Mã quyền được giữ nguyên để
          đối chiếu.
        </p>
      )}
    </div>
  );
};

export const AdditionalPermissions = ({
  id,
  inherited,
  value,
  onChange,
}: {
  id: string;
  inherited: readonly string[];
  value: string[];
  onChange: (value: string[]) => void;
}) => {
  const options = localCapabilityMetadata.filter(
    (item) =>
      item.propertyEligible &&
      (!inherited.includes(item.key) || value.includes(item.key)),
  );
  return (
    <details className="group border-t pt-4">
      <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-control text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring active:text-primary-active">
        <span>
          Bổ sung quyền ngoài vai trò{value.length ? ` (${value.length})` : ''}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="size-4 group-open:rotate-180"
        />
      </summary>
      <p className="mb-4 text-sm text-muted-foreground">
        Chỉ thêm quyền cần thiết chưa được vai trò đáp ứng. Thay đổi ở đây chỉ
        áp dụng cho tài khoản này tại khu trọ này.
      </p>
      <div className="grid gap-5 sm:grid-cols-2">
        {modulesFor(options.map((item) => item.key)).map((module) => (
          <fieldset key={module} className="min-w-0 space-y-2">
            <legend className="mb-2 text-sm font-medium">
              {moduleLabels[module] ?? module}
            </legend>
            {options
              .filter((item) => item.module === module)
              .map((item) => (
                <label
                  key={item.key}
                  htmlFor={`${id}-${item.key}`}
                  className="flex min-h-11 cursor-pointer items-start gap-3 rounded-control py-2 text-sm"
                >
                  <Checkbox
                    id={`${id}-${item.key}`}
                    checked={value.includes(item.key)}
                    onCheckedChange={(checked) =>
                      onChange(
                        checked === true
                          ? [...new Set([...value, item.key])]
                          : value.filter((key) => key !== item.key),
                      )
                    }
                  />
                  <span>
                    <span className="block">{capabilityLabel(item)}</span>
                    {inherited.includes(item.key) && (
                      <span className="text-metadata text-muted-foreground">
                        Cũng được cấp từ vai trò
                      </span>
                    )}
                  </span>
                </label>
              ))}
          </fieldset>
        ))}
      </div>
    </details>
  );
};
