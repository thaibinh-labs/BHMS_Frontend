import {
  localCapabilityMetadata,
  PermissionDetails,
} from '@/features/access/onboarding';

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
