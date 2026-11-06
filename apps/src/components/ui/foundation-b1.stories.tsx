/* eslint-disable react/display-name, jsx-a11y/heading-has-content, jsx-a11y/label-has-associated-control */
import type { Meta, StoryObj } from '@storybook/react';

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from './alert-dialog';
import { Badge } from './badge';
import { Button, buttonVariants } from './button';
import { Card, CardContent, CardHeader, CardTitle } from './card';
import { Checkbox } from './checkbox';
import { Input } from './input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from './select';
import { Skeleton } from './skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './tabs';
import { Textarea } from './textarea';

const meta: Meta = { title: 'UI/Operational states' };
export default meta;

type Story = StoryObj;

export const VietnameseOperationalStates: Story = {
  render: () => (
    <div className="grid max-w-xl gap-6 p-6">
      <Card>
        <CardHeader>
          <CardTitle>Thông tin phòng</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-3">
          <Input aria-label="Mã phòng" placeholder="Mã phòng" />
          <Textarea aria-label="Ghi chú" placeholder="Ghi chú vận hành" />
          <Select>
            <SelectTrigger>
              <SelectValue placeholder="Chọn trạng thái" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="available">Sẵn sàng</SelectItem>
            </SelectContent>
          </Select>
          <label className="flex items-center gap-2">
            <Checkbox />
            Đã xác nhận
          </label>
          <div className="flex flex-wrap gap-2">
            <Button>Thêm phòng</Button>
            <Button variant="destructive">Xóa phòng</Button>
            <Button disabled>Đang lưu</Button>
            <Badge variant="success">Hoạt động</Badge>
            <Badge variant="warning">Chờ xử lý</Badge>
          </div>
        </CardContent>
      </Card>
      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Tổng quan</TabsTrigger>
          <TabsTrigger value="history">Lịch sử</TabsTrigger>
        </TabsList>
        <TabsContent value="overview">Dữ liệu phòng</TabsContent>
        <TabsContent value="history">Chưa có lịch sử</TabsContent>
      </Tabs>
      <Skeleton className="h-8 w-full" />
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="outline">Xác nhận</Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Xóa phòng?</AlertDialogTitle>
            <AlertDialogDescription>
              Thao tác này không thể hoàn tác.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Hủy</AlertDialogCancel>
            <AlertDialogAction
              className={buttonVariants({ variant: 'destructive' })}
            >
              Xóa
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  ),
};
