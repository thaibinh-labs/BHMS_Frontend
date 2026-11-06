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

import type { AuditDetail } from '../api/audit-contracts';

const metadataFor = (key: string) =>
  localCapabilityMetadata.find((item) => item.key === key);

const labelFor = (key: string) => {
  const metadata = metadataFor(key);

  return metadata ? capabilityLabel(metadata) : key;
};

export const AuditAccessSnapshot = ({ detail }: { detail: AuditDetail }) => {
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
            Chi tiết quyền
          </Button>
        </SheetTrigger>
        <SheetContent
          closeLabel="Đóng"
          className="flex w-full flex-col gap-0 p-0 sm:max-w-[35rem]"
        >
          <SheetHeader className="shrink-0 border-b p-card pr-14">
            <SheetTitle>Quyền tác nhân tại thời điểm sự kiện</SheetTitle>
            <SheetDescription>
              Thông tin lịch sử, không dùng để xác định quyền hiện tại.
            </SheetDescription>
          </SheetHeader>
          {/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- Keyboard users must be able to focus and scroll the evidence region. */}
          <div
            role="region"
            aria-label="Nội dung quyền đã ghi nhận"
            tabIndex={0}
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
          >
            {snapshot.isRedacted && (
              <p className="mb-4 text-sm">
                Một phần thông tin quyền đã được ẩn.
              </p>
            )}
            <dl className="divide-y rounded-control border px-4 text-sm">
              <div className="grid min-w-0 gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-muted-foreground">Quyền yêu cầu</dt>
                <dd className="min-w-0 font-semibold [overflow-wrap:anywhere]">
                  {requiredModule &&
                    `${permissionModuleLabel(requiredModule)} · `}
                  {required === null ? 'Không ghi nhận' : labelFor(required)}
                </dd>
              </div>
              <div className="grid min-w-0 gap-1 py-3 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-muted-foreground">Vai trò</dt>
                <dd className="min-w-0">
                  {snapshot.roles.length ? (
                    <ul className="flex flex-wrap gap-x-3 gap-y-1">
                      {snapshot.roles.map((role) => (
                        <li key={role.id} className="[overflow-wrap:anywhere]">
                          {role.name || 'Tên vai trò được ẩn'}
                        </li>
                      ))}
                    </ul>
                  ) : snapshot.isRedacted ? (
                    'Không có vai trò được phép hiển thị.'
                  ) : (
                    'Không ghi nhận vai trò.'
                  )}
                </dd>
              </div>
            </dl>
            <section aria-label="Quyền đã ghi nhận" className="mt-6 space-y-3">
              <h3 className="text-section-title">Quyền</h3>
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
                        {module ? permissionModuleLabel(module) : 'Quyền'}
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
                                {labelFor(key)}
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
                    ? 'Không có quyền được phép hiển thị.'
                    : 'Không ghi nhận quyền.'}
                </p>
              )}
            </section>
          </div>
          {/* eslint-enable jsx-a11y/no-noninteractive-tabindex */}
        </SheetContent>
      </Sheet>
      {snapshot.isRedacted && (
        <p className="text-xs font-normal text-muted-foreground">
          Một phần thông tin quyền đã được ẩn.
        </p>
      )}
    </div>
  );
};
