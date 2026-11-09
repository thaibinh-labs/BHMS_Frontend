import { Checkbox } from '@/components/ui/checkbox';
import {
  ConfirmationFieldGroup,
  confirmationLabelClassName,
} from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/form/field-error';
import { InputField } from '@/components/ui/form/input-field';
import { useRoomForm } from '@/features/properties/rooms/hooks/use-room-form';
import { useTranslate } from '@/lib/i18n/instance';

export const RoomLifecycleFields = ({
  controller,
}: {
  controller: ReturnType<typeof useRoomForm>;
}) => {
  const t = useTranslate();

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
      <p>
        {t('properties:confirmRoomStatusChangeValue', {
          v0: snapshot?.code ?? '',
        })}
      </p>
      <InputField
        name="reason"
        reserveErrorSpace={false}
        label={t('common:reason')}
        value={reason}
        error={command.errors.reason}
        maxLength={500}
        onChange={(e) => setReason(e.target.value)}
      />
      <ConfirmationFieldGroup>
        <label
          htmlFor="field-confirmation"
          className={`${confirmationLabelClassName} cursor-pointer`}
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
          {t('properties:iConfirmThisAction')}
        </label>
        {command.errors.confirmation && (
          <FieldError
            id="error-confirmation"
            message={command.errors.confirmation}
          />
        )}
      </ConfirmationFieldGroup>
    </>
  );
};
