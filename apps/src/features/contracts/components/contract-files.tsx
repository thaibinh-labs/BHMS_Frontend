import { useQuery } from '@tanstack/react-query';
import { Download, FileText, Trash2, Upload } from 'lucide-react';
import * as React from 'react';

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { DialogFooter } from '@/components/ui/dialog';
import { FormDialog } from '@/components/ui/dialog/form-dialog';
import { readAsDataUrl, saveFile } from '@/lib/files/file-io';
import { isPreviewableImage, type FileProblem } from '@/lib/files/file-rules';
import { formatFileSize } from '@/lib/files/format-file-size';
import { formatDateTime } from '@/lib/i18n/format';
import { useLanguage, useTranslate } from '@/lib/i18n/instance';
import { usePropertyContext } from '@/lib/property-context';
import { useSession } from '@/lib/session/session-provider';
import { cn } from '@/utils/cn';

import {
  attachmentFileProblem,
  attachmentLimit,
  type Contract,
  type ContractAttachment,
} from '../api/contract-contracts';
import { contractKeys } from '../api/contract-keys';
import { contractsApi } from '../api/contracts';
import { useContractWriteCommand } from '../hooks/use-contract-command';
import {
  attachmentDownloadName,
  attachmentKindLabel,
} from '../lib/contract-labels';

const accept = '.jpg,.jpeg,.png,.webp,.gif,.bmp,.tif,.tiff,.heic,.heif,.pdf';

/** Files can change until the Contract ends or is cancelled. */
const writableStatuses: readonly Contract['status'][] = [
  'draft',
  'pending_signature',
  'active',
];

const Preview = ({
  propertyId,
  contractId,
  attachment,
  label,
}: {
  propertyId: string;
  contractId: string;
  attachment: ContractAttachment;
  label: string;
}) => {
  const { actor } = useSession();
  const query = useQuery({
    queryKey: contractKeys.attachment(
      actor,
      propertyId,
      contractId,
      attachment.id,
    ),
    queryFn: async ({ signal }) =>
      readAsDataUrl(
        await contractsApi.downloadAttachment(
          propertyId,
          contractId,
          attachment.id,
          signal,
        ),
      ),
    // Scans of a signed paper: keep them in memory only while the panel is open.
    gcTime: 60_000,
    staleTime: Infinity,
  });

  return query.data ? (
    <img
      src={query.data}
      alt={label}
      className="max-h-64 w-full rounded-md border bg-muted object-contain"
    />
  ) : (
    <div
      aria-hidden="true"
      className="h-32 w-full animate-pulse rounded-md border bg-muted"
    />
  );
};

/**
 * The scans or photos of the signed paper, up to five. Download goes through an
 * authenticated request, never a public link. Adding and removing need
 * `contract.manage` and a Contract that has not ended or been cancelled; every reader
 * can open them, a Cashier included. The server judges the real bytes.
 */
export const ContractFiles = ({
  propertyId,
  contract,
  reload,
}: {
  propertyId: string;
  contract: Contract;
  reload: () => void;
}) => {
  const t = useTranslate();
  const language = useLanguage();
  const context = usePropertyContext();
  const command = useContractWriteCommand(propertyId, contract.id);
  const input = React.useRef<HTMLInputElement>(null);
  const [problem, setProblem] = React.useState<string>();
  const [dragging, setDragging] = React.useState(false);
  const [removing, setRemoving] = React.useState<ContractAttachment>();

  const files = contract.attachments;
  const canWrite =
    context.can('contract.manage') &&
    writableStatuses.includes(contract.status);
  const full = files.length >= attachmentLimit;

  const problemText = (kind: FileProblem) =>
    kind === 'empty'
      ? t('contracts:fileIsEmpty')
      : kind === 'tooLarge'
        ? t('contracts:fileIsTooLarge')
        : t('contracts:fileTypeIsNotSupported');

  const fail = (error: NonNullable<typeof command.error>) => {
    if (error.kind === 'not-found') reload();
    setProblem(
      error.kind === 'validation'
        ? error.fieldErrors.File?.[0] ?? t('contracts:fileTypeIsNotSupported')
        : error.kind === 'lifecycle-conflict'
          ? full
            ? t('contracts:removeAFileFirst')
            : error.detail ?? error.title
          : error.title,
    );
    if (error.kind === 'lifecycle-conflict') reload();
  };

  const choose = async (file: File) => {
    setProblem(undefined);
    const first = attachmentFileProblem(file);
    if (first) return setProblem(problemText(first));
    if (full) return setProblem(t('contracts:removeAFileFirst'));

    const outcome = await command.exec('contract.manage', () =>
      contractsApi.addAttachment(propertyId, contract.id, file),
    );
    if (outcome?.error) fail(outcome.error);
  };

  const remove = async (file: ContractAttachment) => {
    const outcome = await command.exec('contract.manage', () =>
      contractsApi.removeAttachment(propertyId, contract.id, file.id),
    );
    setRemoving(undefined);
    if (outcome?.error) fail(outcome.error);
  };

  const download = async (file: ContractAttachment, index: number) => {
    saveFile(
      await contractsApi.downloadAttachment(propertyId, contract.id, file.id),
      attachmentDownloadName(index + 1, file.contentType),
    );
  };

  return (
    <div className="space-y-section">
      <Card className="min-w-0 space-y-form p-card">
        <div className="flex min-w-0 flex-wrap items-center justify-between gap-form">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <h2 className="text-section-title">{t('contracts:files')}</h2>
            <p role="status" className="text-body tabular-nums">
              {t('contracts:fileCountValueOfValue', {
                v0: files.length,
                v1: attachmentLimit,
              })}
            </p>
            <div
              aria-hidden="true"
              className="h-2 w-24 overflow-hidden rounded-full bg-muted"
            >
              <div
                className="h-full bg-primary"
                style={{ width: `${(files.length / attachmentLimit) * 100}%` }}
              />
            </div>
          </div>
          <p className="text-metadata text-muted-foreground">
            {t('contracts:filesHelp')}
          </p>
        </div>

        <input
          ref={input}
          type="file"
          hidden
          accept={accept}
          aria-label={t('contracts:chooseAFile')}
          data-testid="contract-file-input"
          onChange={(event) => {
            const [file] = event.target.files ?? [];
            // The same file may be chosen again after a failure.
            event.target.value = '';
            if (file) void choose(file);
          }}
        />
        {!canWrite && contract.status !== 'draft' && (
          <p className="text-body text-muted-foreground">
            {context.can('contract.manage')
              ? t('contracts:filesAreReadOnly')
              : t('contracts:youCanOpenTheFilesButNotChangeThem')}
          </p>
        )}
        {problem && (
          <p role="alert" className="text-body text-destructive">
            {problem}
          </p>
        )}
        {files.length === 0 && !canWrite && (
          <p className="text-body text-muted-foreground">
            {t('contracts:noFilesYet')}
          </p>
        )}
        {canWrite && full && (
          <p className="text-body text-muted-foreground">
            {t('contracts:filesFullValue', { v0: attachmentLimit })}
          </p>
        )}

        <ul className="grid gap-form sm:grid-cols-2 xl:grid-cols-3">
          {files.map((file, index) => {
            const name = t('contracts:fileValueSummary', {
              v0: index + 1,
              v1: attachmentKindLabel(file.contentType),
              v2: formatFileSize(file.size, language),
            });

            return (
              <li key={file.id} className="min-w-0 rounded-md border p-3">
                <div className="min-w-0 space-y-2">
                  <h4 className="text-body font-medium">{name}</h4>
                  {isPreviewableImage(file.contentType) ? (
                    <Preview
                      propertyId={propertyId}
                      contractId={contract.id}
                      attachment={file}
                      label={t('contracts:previewOfValue', { v0: index + 1 })}
                    />
                  ) : (
                    <div className="flex items-center gap-2 rounded-md border bg-muted p-3 text-muted-foreground">
                      <FileText
                        aria-hidden="true"
                        className="size-5 shrink-0"
                      />
                      <span className="text-metadata">
                        {t('contracts:previewNotAvailable')}
                      </span>
                    </div>
                  )}
                  <p className="text-metadata text-muted-foreground">
                    {t('contracts:uploadedAtValue', {
                      v0: formatDateTime(file.uploadedAt, language, {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                        timeZone: 'Asia/Ho_Chi_Minh',
                      }),
                    })}
                  </p>
                  <div className="flex flex-wrap gap-toolbar">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      aria-label={t('contracts:downloadFileValue', {
                        v0: index + 1,
                      })}
                      onClick={() => void download(file, index)}
                    >
                      <Download aria-hidden="true" className="size-4" />
                      {t('contracts:download')}
                    </Button>
                    {canWrite && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        aria-label={t('contracts:removeFileValue', {
                          v0: index + 1,
                        })}
                        disabled={command.busy}
                        onClick={() => setRemoving(file)}
                      >
                        <Trash2 aria-hidden="true" className="size-4" />
                        {t('contracts:remove')}
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
          {canWrite && !full && (
            <li
              className={cn(
                'flex min-h-40 min-w-0 flex-col items-center justify-center gap-2 rounded-md border-2 border-dashed p-3 text-center',
                dragging && 'border-primary bg-muted',
              )}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                const [file] = event.dataTransfer.files;
                if (file) void choose(file);
              }}
            >
              <Button
                type="button"
                variant="outline"
                disabled={command.busy}
                isLoading={command.busy}
                onClick={() => input.current?.click()}
              >
                <Upload aria-hidden="true" className="size-4" />
                {t('contracts:addAFile')}
              </Button>
              <span className="text-metadata text-muted-foreground">
                {t('contracts:dropAFileHere')}
              </span>
            </li>
          )}
        </ul>
      </Card>

      {command.error?.kind === 'forbidden' && (
        <Alert variant="destructive">
          <AlertTitle>{t('contracts:actionNotCompleted')}</AlertTitle>
          <AlertDescription>
            {t('contracts:noLongerAllowedToChangeFiles')}
          </AlertDescription>
        </Alert>
      )}

      {removing && (
        <FormDialog
          title={t('contracts:removeThisFile')}
          description={t('contracts:removeFileHelp')}
          busy={command.busy}
          close={() => setRemoving(undefined)}
        >
          <div className="px-card pb-card">
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={command.busy}
                onClick={() => setRemoving(undefined)}
              >
                {t('common:cancel')}
              </Button>
              <Button
                type="button"
                variant="destructive"
                isLoading={command.busy}
                disabled={command.busy}
                onClick={() => void remove(removing)}
              >
                {t('contracts:remove')}
              </Button>
            </DialogFooter>
          </div>
        </FormDialog>
      )}
    </div>
  );
};
