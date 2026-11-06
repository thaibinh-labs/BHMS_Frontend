import * as React from 'react';

import type { Floor } from '@/features/properties/api/hierarchy-contracts';
import { FloorCreateDialog } from '@/features/properties/hierarchy/components/floor-form';
import {
  useRoomForm,
  type RoomFormProps,
} from '@/features/properties/rooms/hooks/use-room-form';
import { HierarchyFormDialog } from '@/features/properties/shared/components/hierarchy-form-dialog';

import { RoomEditorBody } from './room-editor-body';

export const RoomForm = (props: RoomFormProps) => {
  const { mode, close, onNestedCreateChange } = props;
  const presentation = props.embedded ? 'embedded' : close ? 'dialog' : 'page';

  const [creatingFloor, setCreatingFloor] = React.useState(false);

  const restoreFloor = () => {
    window.requestAnimationFrame(() =>
      window.requestAnimationFrame(() =>
        document.getElementById('field-floorId')?.focus(),
      ),
    );
  };

  React.useEffect(() => {
    onNestedCreateChange?.(creatingFloor);

    return () => onNestedCreateChange?.(false);
  }, [creatingFloor, onNestedCreateChange]);

  const childOpen = React.useRef(false);
  const roomOpener = React.useRef(
    document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null,
  );
  const [createdFloor, setCreatedFloor] = React.useState<Floor>();

  const controller = useRoomForm(props);

  const { values, busy, title, leave, formRef } = controller;

  React.useEffect(() => {
    if (props.embedded)
      formRef.current
        ?.querySelector<HTMLInputElement>('input:not([readonly])')
        ?.focus();
  }, [props.embedded, formRef]);

  const form = (
    <RoomEditorBody
      props={props}
      controller={controller}
      createdFloor={createdFloor}
      onCreateFloor={() => {
        childOpen.current = true;
        setCreatingFloor(true);
      }}
    />
  );
  if (creatingFloor)
    return (
      <FloorCreateDialog
        propertyId={props.propertyId}
        buildingId={values.buildingId}
        embedded={props.embedded}
        onBusyChange={props.onBusyChange}
        close={() => {
          childOpen.current = false;
          setCreatingFloor(false);
          if (props.embedded) restoreFloor();
        }}
        onCreated={setCreatedFloor}
        restoreFocus={restoreFloor}
      />
    );

  return presentation === 'dialog' ? (
    <HierarchyFormDialog
      title={title}
      busy={busy}
      className={
        mode === 'create'
          ? 'max-w-5xl'
          : mode === 'lifecycle'
            ? 'max-w-lg'
            : undefined
      }
      onEscapeKeyDown={(event) => {
        // A picker can receive focus before its portal registers its dismissal
        // layer. Let the input handle Escape without closing the parent form.
        if (
          event.target instanceof HTMLElement &&
          event.target.matches('input[role="combobox"][aria-expanded="true"]')
        )
          event.preventDefault();
      }}
      close={leave}
      restoreFocus={() => {
        if (childOpen.current) return;
        if (props.restoreFocus) props.restoreFocus();
        else if (roomOpener.current?.isConnected) roomOpener.current.focus();
      }}
    >
      {form}
    </HierarchyFormDialog>
  ) : (
    form
  );
};
