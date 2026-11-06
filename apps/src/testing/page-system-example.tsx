import { useState } from 'react';

import {
  ContentActionBar,
  EntitySummary,
  FormActionBar,
  PageContent,
  PageSection,
  PageShell,
  type PageAction,
} from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useFormChanges } from '@/lib/form-changes';

const trail = [
  { label: 'BHMS', href: '/app' },
  { label: 'Quản trị', href: '/app/access' },
  { label: 'Người dùng', href: '/app/users' },
  { label: 'Nguyễn An — tài khoản vận hành khu trọ có tên dài' },
];

export const PageSystemExample = ({
  pending = false,
  noPrimary = false,
  empty = false,
}: {
  pending?: boolean;
  noPrimary?: boolean;
  empty?: boolean;
}) => {
  const [width, setWidth] = useState('100%');
  const [count, setCount] = useState(0);
  const [name, setName] = useState('Nguyễn An');

  const changes = useFormChanges({
    values: { name },
    initialValues: { name: 'Nguyễn An' },
    project: (values) => ({ name: values.name.trim() }),
  });

  const actions: PageAction[] = empty
    ? []
    : [
        {
          id: 'create',
          kind: 'command',
          label: 'Tạo người dùng',
          priority: noPrimary ? 'secondary' : 'primary',
          pending,
          onSelect: () => setCount((value) => value + 1),
        },
        {
          id: 'related',
          kind: 'link',
          label: 'Danh sách thành viên được phân quyền',
          to: '/app/access',
        },
        {
          id: 'blocked',
          kind: 'command',
          label: 'Thao tác cần điều kiện',
          disabledReason: 'Cần chọn khu trọ trước khi tiếp tục.',
          onSelect: () => setCount((value) => value + 1),
        },
        {
          id: 'remove',
          kind: 'command',
          label: 'Thao tác có ảnh hưởng',
          tone: 'destructive',
          placement: 'overflow',
          onSelect: () => setCount((value) => value + 1),
        },
      ];

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-3">
        <Button
          type="button"
          variant="outline"
          onClick={() => setWidth(width === '100%' ? '320px' : '100%')}
        >
          Đổi chiều rộng vùng chứa
        </Button>
        <output aria-label="Số lần ghi">{count}</output>
      </div>
      <div
        data-testid="foundation-container"
        style={{ width, maxWidth: '100%' }}
      >
        <PageShell
          title="Nguyễn An"
          breadcrumbs={trail}
          actions={actions}
          contentWidth="wide"
          headingPresentation="compact"
        >
          <EntitySummary
            status={<span>Đang hoạt động</span>}
            metadata="Phạm vi toàn hệ thống · Dữ liệu minh họa"
          />
          <PageContent
            toolbar={
              <ContentActionBar
                controls={
                  <label className="block" htmlFor="foundation-search">
                    Tìm trong nội dung
                    <Input
                      id="foundation-search"
                      placeholder="Nhập nội dung tìm kiếm"
                    />
                  </label>
                }
              />
            }
          >
            <form
              id="foundation-form"
              onSubmit={(event) => {
                event.preventDefault();
                changes.guardSubmit((values) => {
                  setCount((value) => value + 1);
                  changes.acceptCommitted(values);
                })({ name });
              }}
            >
              <PageSection
                title="Thông tin tài khoản"
                description="Biểu mẫu minh họa; không gọi API hay thay đổi dữ liệu hệ thống."
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <label key={index} className="mb-4 block">
                    {index === 0
                      ? 'Tên hiển thị'
                      : `Thông tin minh họa ${index}`}
                    <Input
                      name={`example-${index}`}
                      value={index === 0 ? name : undefined}
                      onChange={
                        index === 0
                          ? (event) => setName(event.target.value)
                          : undefined
                      }
                    />
                  </label>
                ))}
              </PageSection>
            </form>
            <FormActionBar
              form="foundation-form"
              placement="sticky"
              unchanged={!changes.changed}
              pending={pending}
              onCancel={() => {
                setName('Nguyễn An');
                changes.acceptReload({ name: 'Nguyễn An' });
              }}
            />
          </PageContent>
        </PageShell>
      </div>
    </>
  );
};
