import { Checkbox } from '@/components/ui/checkbox';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import { useRoomForm } from '@/features/properties/rooms/hooks/use-room-form';
export const RoomLifecycleFields = ({
  controller,
}: {
  controller: ReturnType<typeof useRoomForm>;
}) => {
  const {
    reason,
    setReason,
    confirmed,
    setConfirmed,
    busy,
    command,
    committed,
    snapshot,
  } = controller;
  return (
    <>
      <p className="sm:col-span-2">
        Xác nhận thay đổi trạng thái phòng {snapshot?.code}.
      </p>
      <InputField
        name="reason"
        label="Lý do"
        value={reason}
        error={command.errors.reason}
        maxLength={500}
        onChange={(e) => setReason(e.target.value)}
      />
      <div>
        <label
          htmlFor="field-confirmation"
          className="flex min-h-11 cursor-pointer items-center gap-3"
        >
          <Checkbox
            id="field-confirmation"
            checked={confirmed}
            disabled={busy || committed}
            onCheckedChange={(checked) => setConfirmed(checked === true)}
            aria-invalid={Boolean(command.errors.confirmation)}
            aria-describedby={
              command.errors.confirmation ? 'error-confirmation' : undefined
            }
          />
          Tôi xác nhận thao tác.
        </label>
        <FieldError
          id="error-confirmation"
          message={command.errors.confirmation}
        />
      </div>
    </>
  );
};
