import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Trash2, Upload } from 'lucide-react';
import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { DialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { useSession } from '@/lib/session/session-provider';

import {
  attachmentFileProblem,
  attachmentSideValues,
  isPreviewable,
  type AttachmentFileProblem,
  type AttachmentSide,
  type Tenant,
  type TenantAttachment,
} from '../api/tenant-contracts';
import { tenantKeys } from '../api/tenant-keys';
import { tenantsApi } from '../api/tenants';
import { useTenantAttachmentCommand } from '../hooks/use-tenant-attachment-command';
import {
  downloadName,
  fileKindLabel,
  formatFileSize,
  sideLabel,
} from '../lib/attachment-labels';
import {
  AttachmentConversionError,
  needsConversion,
  prepareAttachmentFile,
} from '../lib/convert-attachment';

const accept = '.jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff,.heic,.heif,.pdf';

/** A data URL, because the page's CSP allows `data:` images but not `blob:` ones. */
const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

const saveAs = (blob: Blob, name: string) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
};

const Preview = ({
  propertyId,
  tenantId,
  version,
  side,
}: {
  propertyId: string;
  tenantId: string;
  version: number;
  side: AttachmentSide;
}) => {
  const t = useTranslate();
  const { actor } = useSession();
  const query = useQuery({
    queryKey: tenantKeys.attachment(actor, propertyId, tenantId, side, version),
    queryFn: async ({ signal }) =>
      toDataUrl(
        await tenantsApi.downloadAttachment(propertyId, tenantId, side, signal),
      ),
    // Personal images: keep them in memory only while the panel is open.
    gcTime: 60_000,
    staleTime: Infinity,
  });

  return query.data ? (
    <img
      src={query.data}
      alt={t('tenants:previewOfValue', { v0: sideLabel(side, t) })}
      className="max-h-64 w-full rounded-md border bg-muted object-contain"
    />
  ) : (
    <div
      aria-hidden="true"
      className="h-32 w-full animate-pulse rounded-md border bg-muted"
    />
  );
};

const Slot = ({
  propertyId,
  tenant,
  side,
  attachment,
  canWrite,
  onReload,
}: {
  propertyId: string;
  tenant: Tenant;
  side: AttachmentSide;
  attachment: TenantAttachment | undefined;
  canWrite: boolean;
  onReload: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const command = useTenantAttachmentCommand(propertyId, tenant.id);
  const input = React.useRef<HTMLInputElement>(null);
  const [working, setWorking] = React.useState<'converting' | 'uploading'>();
  const [problem, setProblem] = React.useState<string>();
  const [stale, setStale] = React.useState(false);
  const [removing, setRemoving] = React.useState(false);

  const problemText = (kind: AttachmentFileProblem) =>
    kind === 'empty'
      ? t('tenants:fileIsEmpty')
      : kind === 'tooLarge'
        ? t('tenants:fileIsTooLarge')
        : t('tenants:fileTypeIsNotSupported');

  const fail = (error: NonNullable<typeof command.error>) => {
    if (error.kind === 'concurrency-conflict') setStale(true);
    else
      setProblem(
        error.kind === 'lifecycle-conflict'
          ? t('tenants:addAnIdentityDocumentFirst')
          : error.kind === 'validation'
            ? Object.values(error.fieldErrors)[0]?.[0] ??
              t('tenants:fileTypeIsNotSupported')
            : error.title,
      );
  };

  const choose = async (file: File) => {
    setProblem(undefined);
    // A HEIC or TIFF original may be large; its JPEG is what must fit.
    const first = needsConversion(file)
      ? file.size <= 0
        ? 'empty'
        : null
      : attachmentFileProblem(file);
    if (first) return setProblem(problemText(first));

    let ready = file;

    if (needsConversion(file)) {
      setWorking('converting');

      try {
        ready = await prepareAttachmentFile(file);
      } catch (cause) {
        setWorking(undefined);
        if (!(cause instanceof AttachmentConversionError)) throw cause;

        return setProblem(t('tenants:couldNotConvertTheImage'));
      }

      const converted = attachmentFileProblem(ready);

      if (converted) {
        setWorking(undefined);

        return setProblem(problemText(converted));
      }
    }

    setWorking('uploading');
    const outcome = await command.upload(side, ready, tenant.version);
    setWorking(undefined);
    command.settle();
    if (outcome?.error) fail(outcome.error);
  };

  const remove = async () => {
    const outcome = await command.remove(side, tenant.version);
    command.settle();
    if (outcome?.error) fail(outcome.error);
    setRemoving(false);
  };

  const download = async () => {
    saveAs(
      await tenantsApi.downloadAttachment(propertyId, tenant.id, side),
      downloadName(side, attachment?.contentType ?? ''),
    );
  };

  const busy = working !== undefined || command.busy;

  return (
    <li className="min-w-0 rounded-md border p-3">
      <div
        role="group"
        aria-label={sideLabel(side, t)}
        className="min-w-0 space-y-2"
      >
        <h4 className="text-body font-medium">{sideLabel(side, t)}</h4>

        {attachment ? (
          <>
            {isPreviewable(attachment.contentType) ? (
              <Preview
                propertyId={propertyId}
                tenantId={tenant.id}
                version={tenant.version}
                side={side}
              />
            ) : (
              <div className="flex items-center gap-2 rounded-md border bg-muted p-3 text-muted-foreground">
                <FileText aria-hidden="true" className="size-5 shrink-0" />
                <span className="text-metadata">
                  {t('tenants:previewNotAvailable')}
                </span>
              </div>
            )}
            <p className="text-metadata text-muted-foreground">
              {t('tenants:fileSummaryValueValue', {
                v0: fileKindLabel(attachment.contentType, t),
                v1: formatFileSize(attachment.size, language),
              })}
            </p>
          </>
        ) : (
          <p className="text-body text-muted-foreground">
            {t('tenants:noFileYet')}
          </p>
        )}

        {working && (
          <p role="status" className="text-metadata text-muted-foreground">
            {working === 'converting'
              ? t('tenants:convertingToJpeg')
              : t('tenants:uploadingFile')}
          </p>
        )}
        {problem && (
          <p role="alert" className="text-metadata text-destructive">
            {problem}
          </p>
        )}
        {stale && (
          <Alert variant="warning">
            <AlertTitle>{t('tenants:tenantChangedElsewhereTitle')}</AlertTitle>
            <AlertDescription>
              <p>{t('tenants:tenantChangedElsewhereDescription')}</p>
              <Button
                type="button"
                variant="outline"
                className="mt-2"
                onClick={() => {
                  setStale(false);
                  onReload();
                }}
              >
                {t('tenants:reloadTenant')}
              </Button>
            </AlertDescription>
          </Alert>
        )}

        <div className="flex flex-wrap gap-toolbar">
          {attachment && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy}
              onClick={() => void download()}
            >
              <Download aria-hidden="true" className="size-4" />
              {t('tenants:downloadFile')}
            </Button>
          )}
          {canWrite && (
            <>
              <input
                ref={input}
                type="file"
                hidden
                accept={accept}
                data-testid={`attachment-input-${side}`}
                aria-label={sideLabel(side, t)}
                onChange={(event) => {
                  const [file] = event.target.files ?? [];
                  // The same file may be chosen again after a failure.
                  event.target.value = '';
                  if (file) void choose(file);
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy || stale}
                onClick={() => input.current?.click()}
              >
                <Upload aria-hidden="true" className="size-4" />
                {attachment ? t('tenants:replaceFile') : t('tenants:addFile')}
              </Button>
              {attachment && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy || stale}
                  onClick={() => setRemoving(true)}
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                  {t('tenants:removeFile')}
                </Button>
              )}
            </>
          )}
        </div>

        {removing && (
          <FormDialog
            title={t('tenants:removeFileTitle')}
            description={t('tenants:removeFileHelp')}
            busy={command.busy}
            close={() => setRemoving(false)}
          >
            <div className="px-card pb-card">
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  disabled={command.busy}
                  onClick={() => setRemoving(false)}
                >
                  {t('common:cancel')}
                </Button>
                <Button
                  type="button"
                  variant="destructive"
                  isLoading={command.busy}
                  disabled={command.busy}
                  onClick={() => void remove()}
                >
                  {t('tenants:removeFile')}
                </Button>
              </DialogFooter>
            </div>
          </FormDialog>
        )}
      </div>
    </li>
  );
};

/**
 * The front and back files of the identity document. Reading needs `tenant.sensitive.read`,
 * which is why the server leaves `attachments` out otherwise; writing is offered by `canWrite`.
 */
export const TenantAttachments = ({
  propertyId,
  tenant,
  canWrite,
  onReload,
}: {
  propertyId: string;
  tenant: Tenant;
  canWrite: boolean;
  onReload: () => void;
}) => {
  const t = useTranslate();
  const files = tenant.attachments ?? [];

  return (
    <div className="space-y-form">
      <p className="text-metadata text-muted-foreground">
        {t('tenants:attachmentsHelp')}
      </p>
      <ul className="grid gap-form sm:grid-cols-2">
        {attachmentSideValues.map((side) => (
          <Slot
            key={side}
            propertyId={propertyId}
            tenant={tenant}
            side={side}
            attachment={files.find((file) => file.side === side)}
            canWrite={canWrite}
            onReload={onReload}
          />
        ))}
      </ul>
      {canWrite && (
        <p className="text-metadata text-muted-foreground">
          {t('tenants:identityFilesAreRemovedWithTheDocument')}
        </p>
      )}
    </div>
  );
};
