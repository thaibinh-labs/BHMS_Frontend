import { act, render, renderHook, screen } from '@testing-library/react';
import { useForm } from 'react-hook-form';

import { useNotifications } from '@/components/ui/notifications';

import {
  collectFormErrors,
  normalizeFieldPath,
  handleSubmitWithFeedback,
  reportInvalidForm,
  focusInvalidField,
} from './form-feedback';

test('invalid fields reveal enclosing disclosures before receiving focus', () => {
  render(
    <details aria-label="Assignment">
      <summary>Assignment permissions</summary>
      <details aria-label="Permission group">
        <summary>Permissions</summary>
        <input id="field-assignments.0.roleId" aria-label="Role" />
      </details>
    </details>,
  );
  focusInvalidField('assignments.0.roleId');
  expect(screen.getByLabelText('Assignment')).toHaveAttribute('open');
  expect(screen.getByLabelText('Permission group')).toHaveAttribute('open');
  expect(screen.getByRole('textbox', { name: 'Role' })).toHaveFocus();
});

test('collects nested validation paths without traversing DOM references', () => {
  expect(
    collectFormErrors({
      assignments: {
        0: {
          roleId: {
            type: 'server',
            message: 'Chọn vai trò.',
            ref: { name: 'ignored' },
          },
        },
      },
    }),
  ).toEqual([
    { field: 'assignments.0.roleId', type: 'server', message: 'Chọn vai trò.' },
  ]);
});

test('invalid submission reports once; changing the field does not create notifications', async () => {
  useNotifications.getState().setSessionScope('actor-a', 'v1');
  const { result } = renderHook(() => useForm({ defaultValues: { name: '' } }));
  result.current.register('name', { required: 'Nhập tên.' });
  const save = vi.fn();
  await act(async () => {
    await handleSubmitWithFeedback(result.current, save)();
  });
  expect(save).not.toHaveBeenCalled();
  expect(useNotifications.getState().notifications).toHaveLength(1);
  expect(useNotifications.getState().notifications[0]).toMatchObject({
    type: 'error',
    message: 'Nhập tên.',
    actorId: 'actor-a',
  });
  act(() => useNotifications.getState().clearNotifications());
  await act(async () => {
    result.current.setValue('name', 'Valid', { shouldValidate: true });
  });
  expect(useNotifications.getState().notifications).toHaveLength(0);
  await act(async () => {
    await handleSubmitWithFeedback(result.current, save)();
  });
  expect(save).toHaveBeenCalledTimes(1);
});

test('an identical failed submit after dismissal produces a new notification and focuses the field', async () => {
  const { result } = renderHook(() => useForm({ defaultValues: { name: '' } }));
  result.current.register('name', { required: 'Nhập tên.' });
  const focus = vi.spyOn(result.current, 'setFocus');

  const submit = () => handleSubmitWithFeedback(result.current, vi.fn())();

  await act(async () => {
    await submit();
  });
  const first = useNotifications.getState().notifications[0];
  act(() => useNotifications.getState().dismissNotification(first.id));
  await act(async () => {
    await submit();
  });
  expect(useNotifications.getState().notifications[0].id).not.toBe(first.id);
  expect(focus).toHaveBeenCalledWith('name');
});

test('private form feedback is removed on logout and repeated messages are compact', () => {
  useNotifications.getState().setSessionScope('actor-a', 'v1');
  const { result } = renderHook(() => useForm());
  act(() =>
    reportInvalidForm(result.current, {
      first: { type: 'validate', message: 'Kiểm tra dữ liệu.' },
      second: { type: 'validate', message: 'Kiểm tra dữ liệu.' },
    }),
  );
  expect(useNotifications.getState().notifications[0].message).toBe(
    'Kiểm tra dữ liệu.',
  );
  act(() => useNotifications.getState().setSessionScope(null));
  expect(useNotifications.getState().notifications).toHaveLength(0);
});

test('inline-only validation focuses the first nested field without notifications or writes', async () => {
  const { result } = renderHook(() => useForm({ defaultValues: { name: '' } }));
  result.current.register('name', { required: 'Nhập tên.' });
  const save = vi.fn();
  const focus = vi.spyOn(result.current, 'setFocus');
  await act(async () => {
    await handleSubmitWithFeedback(result.current, save, {
      inlineOnly: true,
    })();
  });
  expect(save).not.toHaveBeenCalled();
  expect(focus).toHaveBeenCalledWith('name');
  expect(useNotifications.getState().notifications).toHaveLength(0);
});

test('normalizes bracket indices and contract property casing without changing nested field identity', () => {
  expect(normalizeFieldPath('Assignments[2].ExtraCapabilities')).toBe(
    'assignments.2.extraCapabilities',
  );
  expect(normalizeFieldPath('Profile.DisplayName')).toBe('profile.displayName');
  expect(normalizeFieldPath('displayOrder')).toBe('displayOrder');
});
