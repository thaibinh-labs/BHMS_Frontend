import { Check, Plus, Save } from 'lucide-react';
import { Link } from 'react-router';

import { FormActionBar } from '@/components/layouts';
import { Button } from '@/components/ui/button';
import { confirmationFieldsClassName } from '@/components/ui/dialog';
import { standaloneLinkDecoration } from '@/components/ui/link';
import type { Floor } from '@/features/properties/api/hierarchy-contracts';
import {
  useRoomForm,
  type RoomFormProps,
} from '@/features/properties/rooms/hooks/use-room-form';
import {
  HierarchyFormBody,
  HierarchyFormFooter,
  hierarchyFormClass,
} from '@/features/properties/shared/components/hierarchy-form-dialog';
import { useTranslate } from '@/lib/i18n/instance';

import { RoomDetailFields } from './room-detail-fields';
import { RoomLifecycleFields } from './room-lifecycle-fields';

type EditorBodyProps = {
  props: RoomFormProps;
  controller: ReturnType<typeof useRoomForm>;
  createdFloor?: Floor;
  onCreateFloor: () => void;
};

export const RoomEditorBody = ({
  props,
  controller,
  createdFloor,
  onCreateFloor,
}: EditorBodyProps) => {
  const t = useTranslate();

  const { mode, close } = props;
  const {
    context,
    created,
    changes,
    busy,
    stale,
    title,
    leave,
    submit,
    command,
    committed,
    savedId,
    savedHref,
    recoverCommitted,
    formRef,
    lastCreated,
  } = controller;
  const form = (
    <form
      ref={formRef}
      noValidate
      aria-label={title}
      className={hierarchyFormClass(Boolean(close))}
      onSubmit={(event) => void submit(event)}
    >
      <HierarchyFormBody modal={Boolean(close)}>
        {lastCreated && (
          <div role="status" className="space-y-2 py-3 text-sm">
            <p>
              {t('properties:roomCreated') + ' '}
              {lastCreated.code}
              {t(
                'properties:locationTypeAreaRentCapacityAndInitialStatusArePreserved',
              )}
            </p>
          </div>
        )}
        <fieldset
          disabled={busy || committed || Boolean(created)}
          className={
            mode === 'lifecycle'
              ? confirmationFieldsClassName
              : 'grid gap-x-4 gap-y-3 sm:grid-cols-2'
          }
        >
          {mode === 'lifecycle' ? (
            <RoomLifecycleFields controller={controller} />
          ) : (
            <RoomDetailFields
              props={props}
              controller={controller}
              createdFloor={createdFloor}
              onCreateFloor={onCreateFloor}
            />
          )}
        </fieldset>
      </HierarchyFormBody>
      <HierarchyFormFooter modal={Boolean(close)}>
        {savedId && (
          <div role="status" className="space-y-2 py-3 text-sm">
            <p>{t('properties:roomSavedReloadDataBeforeContinuing')}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={busy}
                onClick={recoverCommitted}
              >
                {t('properties:reloadSavedData')}
              </Button>
              {!busy && savedHref && (
                <Link
                  className={`inline-flex min-h-11 items-center text-primary ${standaloneLinkDecoration}`}
                  to={savedHref}
                >
                  {t('properties:viewSavedRoom')}
                </Link>
              )}
            </div>
          </div>
        )}
        <FormActionBar
          submitIcon={
            mode === 'create' ? (
              <Plus aria-hidden="true" />
            ) : mode === 'edit' ? (
              <Save aria-hidden="true" />
            ) : (
              <Check aria-hidden="true" />
            )
          }
          pending={busy}
          secondarySubmit={
            mode === 'create' &&
            props.allowCreateAnother &&
            props.afterCreate === 'workspace'
              ? {
                  label: t('properties:saveAndCreateAnother'),
                  name: 'roomCompletion',
                  value: 'another',
                }
              : undefined
          }
          unchanged={mode === 'edit' && !changes.changed}
          disabledReason={
            command.blocked ||
            stale ||
            Boolean(created) ||
            committed ||
            !context.can('property.manage')
              ? t('properties:recheckDataAndPermissions')
              : undefined
          }
          submitLabel={
            mode === 'create'
              ? t('common:createRoom')
              : mode === 'edit'
                ? t('common:saveChanges')
                : t('common:confirm')
          }
          onCancel={leave}
        />
      </HierarchyFormFooter>
    </form>
  );

  return form;
};
