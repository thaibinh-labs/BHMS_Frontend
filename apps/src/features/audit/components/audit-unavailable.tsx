import { UnavailableState } from '@/components/states';
import { usePropertyContext } from '@/lib/property-context';

export const AuditUnavailable = () => {
  const { property } = usePropertyContext();

  return (
    <>
      <p aria-label="Phạm vi nhật ký" className="text-sm text-muted-foreground">
        {property
          ? `${property.code} · ${property.name}`
          : 'Quản trị toàn hệ thống'}
      </p>
      <UnavailableState
        title="Nhật ký chưa khả dụng"
        description="Chưa hỗ trợ tra cứu lịch sử thao tác. Các thay đổi vẫn được hệ thống ghi nhận."
      />
    </>
  );
};
