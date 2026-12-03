import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { Link, useLocation } from 'react-router';

import { EmptyState, ForbiddenState, QueryState } from '@/components/states';
import { Button } from '@/components/ui/button';
import { standaloneLinkDecoration } from '@/components/ui/link';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { auditEntry } from '@/config/audit-entry';
import { propertyKeys } from '@/features/properties/api/property-keys';
import { roomsApi } from '@/features/properties/api/room-queries';
import { roomHref } from '@/features/properties/navigation/property-links';
import { RoomDetailContent } from '@/features/properties/rooms/components/room-detail-content';
import { RoomForm } from '@/features/properties/rooms/components/room-form';
import { useRoomEditorEntry } from '@/features/properties/rooms/hooks/use-room-editor-entry';
import { useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';

export const RoomPreviewDrawer = ({
  propertyId,
  id,
  valid,
  close,
  background,
  restoreFocus,
}: {
  propertyId: string;
  id?: string;
  valid: boolean;
  close: () => void;
  background: string;
  restoreFocus: () => void;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const context = usePropertyContext();
  const location = useLocation();

  const configurationReturn = new URLSearchParams(location.search);
  configurationReturn.delete('returnTo');

  const entry = useRoomEditorEntry(propertyId, id ?? '');

  const [busy, setBusy] = React.useState(false);
  const [creatingFloor, setCreatingFloor] = React.useState(false);

  const read = context.can('property.read');

  const query = useQuery({
    queryKey: propertyKeys.room(actor, propertyId, id ?? ''),
    queryFn: ({ signal }) => roomsApi.detail(propertyId, id!, signal),
    enabled: read && valid && Boolean(id),
  });

  const item = read && !query.isError ? query.data : undefined;

  const heading = React.useRef<HTMLHeadingElement>(null);

  const editing = Boolean(entry.editor);
  const editor = entry.editor;

  React.useEffect(() => {
    if (!editing) heading.current?.focus({ preventScroll: true });
  }, [editing]);

  return (
    <Sheet
      open
      onOpenChange={(open) => {
        if (!open && !busy) {
          if (editor) {
            // Native history traversal happens after the current microtask.
            // Release this modal's draft registration before requesting Back;
            // browser navigation itself continues to use the existing guard.
            entry.close();
            window.requestAnimationFrame(close);
          } else close();
        }
      }}
    >
      <SheetContent
        closeLabel={t('properties:closeRoomPreview')}
        closeDisabled={busy}
        className="flex h-dvh w-full min-w-0 flex-col gap-0 overflow-hidden pb-[env(safe-area-inset-bottom)] sm:max-w-xl"
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (busy) event.preventDefault();
        }}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          window.requestAnimationFrame(() =>
            window.requestAnimationFrame(restoreFocus),
          );
        }}
      >
        <SheetHeader className="shrink-0 pb-4">
          <SheetTitle
            ref={heading}
            tabIndex={-1}
            className="[overflow-wrap:anywhere]"
          >
            {creatingFloor
              ? t('common:createFloor')
              : editing
                ? editor?.mode === 'edit'
                  ? t('properties:editRoom')
                  : t('properties:changeRoomStatus')
                : t('properties:roomPreview')}
            {item && !creatingFloor ? ` ${item.code}` : ''}
          </SheetTitle>
          <SheetDescription>
            {creatingFloor
              ? t('properties:yourRoomDraftIsPreservedWhileCreatingAFloor')
              : t('properties:theRoomListKeepsItsCurrentScopeAndFilters')}
          </SheetDescription>
        </SheetHeader>
        {!valid ? (
          <div className="overflow-y-auto">
            <EmptyState title={t('properties:invalidRoomPreviewStatus')} />
            <Button action="clearFilters" variant="secondary" onClick={close}>
              {t('properties:clearPreviewStatus')}
            </Button>
          </div>
        ) : !read && context.status === 'ready' ? (
          <ForbiddenState />
        ) : (
          <>
            {!editing && (
              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto [overflow-wrap:anywhere]">
                <QueryState
                  pending={query.isPending || context.status === 'loading'}
                  error={context.error ?? query.error ?? entry.error}
                  retry={entry.error ? entry.retry : () => void query.refetch()}
                />
                {item && (
                  <>
                    <RoomDetailContent
                      item={item}
                      returnTo={`${location.pathname}?${configurationReturn}`}
                    />
                    <div className="flex flex-wrap gap-2">
                      {context.can('property.manage') && (
                        <>
                          <Button
                            disabled={entry.opening || context.isValidating}
                            onClick={() => void entry.open('edit')}
                          >
                            {t('properties:editRoom')}
                          </Button>
                          {['available', 'inactive'].includes(item.status) && (
                            <Button
                              variant="secondary"
                              disabled={entry.opening || context.isValidating}
                              onClick={() => void entry.open('lifecycle')}
                            >
                              {item.status === 'available'
                                ? t('common:inactive')
                                : t('common:reactivate')}
                            </Button>
                          )}
                        </>
                      )}
                      <Link
                        className={`inline-flex min-h-11 items-center text-primary ${standaloneLinkDecoration}`}
                        to={roomHref(propertyId, item.id, background)}
                      >
                        {t('properties:openDetailsPage')}
                      </Link>
                      {context.can('audit.read') && (
                        <Link
                          className={`inline-flex min-h-11 items-center text-primary ${standaloneLinkDecoration}`}
                          to={auditEntry(
                            propertyId,
                            'Room',
                            item.id,
                            location.pathname + location.search,
                          )}
                        >
                          {t('common:activityHistory')}
                        </Link>
                      )}
                    </div>
                  </>
                )}
              </div>
            )}
            {editing && editor && (
              <RoomForm
                embedded
                propertyId={propertyId}
                initial={editor.snapshot}
                mode={editor.mode}
                close={entry.close}
                onBusyChange={setBusy}
                onNestedCreateChange={setCreatingFloor}
                returnTo={background}
              />
            )}
          </>
        )}
      </SheetContent>
    </Sheet>
  );
};
