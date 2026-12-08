import { Meta, StoryObj } from '@storybook/react';
import type { ReactNode } from 'react';

import { ImpactNote } from '@/components/data-display/impact-note';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { buttonIcons } from '@/components/ui/button/button-actions';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogButtons } from '@/components/ui/form/dialog-form';
import { InputField } from '@/components/ui/form/input-field';
import {
  TableBody,
  TableCell,
  TableElement,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

import {
  DialogAside,
  FormDialog,
  FormDialogBody,
  FormDialogColumns,
  type DialogSize,
} from './form-dialog';

/**
 * The starting point for a new dialog: copy the recipe whose structure fits, then replace the
 * content. The recipes and when to use each are in `docs/ui/operational-ui-contracts.md`.
 */
const Recipe = ({
  title,
  description,
  size,
  submit,
  children,
}: {
  title: string;
  description?: string;
  size: DialogSize;
  submit: string;
  children: ReactNode;
}) => (
  <FormDialog
    title={title}
    description={description}
    size={size}
    close={() => {}}
  >
    <form className="flex min-h-0 flex-1 flex-col">
      <FormDialogBody>{children}</FormDialogBody>
      <DialogButtons busy={false} close={() => {}}>
        <Button icon={buttonIcons.confirm} type="button">
          {submit}
        </Button>
      </DialogButtons>
    </form>
  </FormDialog>
);

const rows = [
  ['HD-TRO01-0001', 'P101', 'Nguyễn Văn A'],
  ['HD-TRO01-0002', 'P102', 'Trần Thị B'],
  ['HD-TRO01-0003', 'P201', 'Lê Văn C'],
];

const meta: Meta = { title: 'UI/Dialog recipes' };
export default meta;

type Story = StoryObj;

export const Confirm: Story = {
  render: () => (
    <Recipe
      title="Hủy nháp"
      description="Các khoản trong nháp được trả lại để lập hóa đơn khác."
      size="sm"
      submit="Hủy nháp"
    >
      <InputField label="Lý do" name="reason" />
    </Recipe>
  ),
};

export const Form: Story = {
  render: () => (
    <Recipe title="Đổi tên dịch vụ" size="md" submit="Lưu">
      <InputField label="Tên dịch vụ" name="name" defaultValue="Wifi" />
    </Recipe>
  ),
};

export const InputAndAside: Story = {
  render: () => (
    <Recipe
      title="Ghi nhận thanh toán"
      description="Tiền nhận được phân bổ vào các hóa đơn còn nợ."
      size="lg"
      submit="Ghi nhận thanh toán"
    >
      <FormDialogColumns>
        <div className="space-y-form">
          <InputField label="Số tiền" name="amount" defaultValue="2.500.000" />
          <InputField label="Ghi chú" name="note" />
        </div>
        <div className="space-y-form">
          <DialogAside title="Phân bổ" description="Theo số vừa nhập">
            <dl className="grid grid-cols-2 gap-1">
              <dt className="text-muted-foreground">Đã phân bổ</dt>
              <dd className="text-right tabular-nums">2 500 000 ₫</dd>
              <dt className="text-muted-foreground">Chưa phân bổ</dt>
              <dd className="text-right tabular-nums">0 ₫</dd>
            </dl>
          </DialogAside>
          <ImpactNote notices={['Thanh toán không sửa được sau khi ghi.']} />
        </div>
      </FormDialogColumns>
    </Recipe>
  ),
};

const ContractTable = ({ pick }: { pick?: boolean }) => (
  <TableElement aria-label="Hợp đồng">
    <TableHeader>
      <TableRow>
        {pick && (
          <TableHead className="w-10">
            <Checkbox aria-label="Chọn tất cả" checked />
          </TableHead>
        )}
        <TableHead>Mã HĐ</TableHead>
        <TableHead>Phòng</TableHead>
        <TableHead>Người đứng tên</TableHead>
      </TableRow>
    </TableHeader>
    <TableBody>
      {rows.map(([code, room, holder]) => (
        <TableRow key={code}>
          {pick && (
            <TableCell>
              <Checkbox aria-label={code} checked />
            </TableCell>
          )}
          <TableCell className="font-medium">{code}</TableCell>
          <TableCell>{room}</TableCell>
          <TableCell>{holder}</TableCell>
        </TableRow>
      ))}
    </TableBody>
  </TableElement>
);

export const Picker: Story = {
  render: () => (
    <Recipe title="Chọn hợp đồng" size="xl" submit="Chọn">
      <InputField label="Tìm hợp đồng" name="search" />
      <ContractTable />
    </Recipe>
  ),
};

export const InputAndTable: Story = {
  render: () => (
    <Recipe
      title="Lập hóa đơn tháng"
      description="Mỗi hợp đồng được chọn nhận một hóa đơn nháp cho tháng này."
      size="lg"
      submit="Lập nháp"
    >
      <div className="w-72">
        <InputField label="Tháng" name="month" defaultValue="12/2026" />
      </div>
      <Alert variant="warning" size="compact">
        <AlertDescription>
          Kỳ 11/2026 chưa chốt: điện, nước và dịch vụ thu sau chưa vào nháp.
        </AlertDescription>
      </Alert>
      <p className="text-metadata text-muted-foreground">
        Đã chọn 3/3 hợp đồng
      </p>
      <ContractTable pick />
    </Recipe>
  ),
};
