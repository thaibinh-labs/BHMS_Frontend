import { Check, Copy, Info, Pencil, X } from 'lucide-react';
import * as React from 'react';

import { Button, IconHoverUnderline } from '@/components/ui/button';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useTranslate } from '@/lib/i18n/instance';

import {
  type AuditResourceSelection,
  shortAuditResourceId,
} from '../lib/audit-resource-selection';

export const AuditResourceIdentity = ({
  selection,
  typeLabel,
  onEdit,
  onRemove,
}: {
  selection: AuditResourceSelection;
  typeLabel: string;
  onEdit: () => void;
  onRemove?: () => void;
}) => {
  const t = useTranslate();

  const [open, setOpen] = React.useState(false);
  const [copyStatus, setCopyStatus] = React.useState<
    'idle' | 'copied' | 'failed'
  >('idle');

  const copyMessage =
    copyStatus === 'copied'
      ? t('audit:resourceIDCopied')
      : copyStatus === 'failed'
        ? t('audit:couldNotCopyIDTryAgain')
        : '';

  const [copyAttempt, setCopyAttempt] = React.useState(0);
  const [identityHelpOpen, setIdentityHelpOpen] = React.useState(false);

  React.useEffect(() => {
    if (!copyAttempt) return;
    const timer = setTimeout(() => setCopyStatus('idle'), 2000);

    return () => clearTimeout(timer);
  }, [copyAttempt]);

  const editOnClose = React.useRef(false);
  const titleId = React.useId();

  const display =
    selection.currentLabel ?? `ID ${shortAuditResourceId(selection.id)}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(selection.id);
      setCopyStatus('copied');
    } catch {
      setCopyStatus('failed');
    } finally {
      setCopyAttempt((value) => value + 1);
    }
  };

  const copyButton = (
    <TooltipProvider delayDuration={250}>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            type="button"
            variant="tertiary"
            size="icon"
            className="group shrink-0 text-primary hover:bg-transparent"
            aria-label={t('audit:copyResourceID')}
            onClick={() => void copy()}
          >
            <IconHoverUnderline>
              {copyStatus === 'copied' ? (
                <Check
                  aria-hidden="true"
                  className="size-4 text-success motion-safe:animate-in motion-safe:fade-in motion-safe:zoom-in-95"
                />
              ) : (
                <Copy
                  aria-hidden="true"
                  className="size-4 motion-safe:animate-in motion-safe:fade-in"
                />
              )}
            </IconHoverUnderline>
          </Button>
        </TooltipTrigger>
        <TooltipContent>
          {copyMessage || t('audit:copyResourceID')}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
  const status = (
    <p
      role="status"
      aria-label={t('audit:iDCopyStatus')}
      className="text-xs text-muted-foreground"
    >
      {copyMessage}
    </p>
  );
  if (!onRemove)
    return (
      <div className="grid min-w-0 content-start gap-2 text-sm">
        <span className="font-medium">{t('audit:resource')}</span>
        <div
          role="group"
          aria-label={t('audit:selectedResource')}
          className="flex h-11 min-w-0 items-center gap-1"
        >
          <TooltipProvider delayDuration={250}>
            <Tooltip open={identityHelpOpen} onOpenChange={setIdentityHelpOpen}>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  onClick={() => setIdentityHelpOpen((value) => !value)}
                  className="min-w-0 flex-1 truncate rounded-control text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {selection.currentLabel ?? typeLabel}
                </button>
              </TooltipTrigger>
              <TooltipContent>
                {selection.currentLabel
                  ? t('audit:valueCurrentNameAtLookup', {
                      v0: selection.currentLabel,
                    })
                  : typeLabel}
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <code className="shrink-0 text-xs text-muted-foreground">
            ID: {shortAuditResourceId(selection.id)}
          </code>
          {copyButton}
          <TooltipProvider delayDuration={250}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="tertiary"
                  size="icon"
                  className="group shrink-0 text-primary hover:bg-transparent"
                  aria-label={t('audit:editID')}
                  onClick={onEdit}
                >
                  <IconHoverUnderline>
                    <Pencil aria-hidden="true" className="size-4" />
                  </IconHoverUnderline>
                </Button>
              </TooltipTrigger>
              <TooltipContent>{t('audit:editID')}</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
        <p
          role="status"
          aria-label={t('audit:iDCopyStatus')}
          className="sr-only"
        >
          {copyMessage}
        </p>
      </div>
    );

  return (
    <div className="inline-flex min-w-0 max-w-full items-center rounded-control bg-secondary">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="tertiary"
            className="h-auto min-h-11 min-w-0 max-w-full px-2 py-1 text-xs sm:min-h-8"
            aria-label={t('audit:resourceInformationValueValue', {
              v0: typeLabel,
              v1: display,
            })}
          >
            <span className="min-w-0 truncate">
              {typeLabel}: {display}
            </span>
            <Info aria-hidden="true" className="size-3 shrink-0" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-labelledby={titleId}
          className="w-80 max-w-[calc(100vw-2rem)] space-y-3"
          onCloseAutoFocus={(event) => {
            if (editOnClose.current) {
              event.preventDefault();
              editOnClose.current = false;
              onEdit();
            }
          }}
        >
          <p id={titleId} className="break-words text-sm font-medium">
            {typeLabel}:{' '}
            {selection.currentLabel ?? t('audit:resourceInformation')}
          </p>
          {selection.currentLabel && (
            <p className="text-xs text-muted-foreground">
              {t('audit:currentNameAtLookupNotTheNameAtEventTime')}
            </p>
          )}
          <div className="flex min-w-0 items-start gap-1">
            <div className="min-w-0 flex-1 text-sm">
              <span className="text-muted-foreground">
                {t('audit:resourceID')}
              </span>
              <code className="mt-1 block break-all text-xs">
                {selection.id}
              </code>
            </div>
            {copyButton}
          </div>
          {status}
          <Button
            type="button"
            variant="secondary"
            className="min-h-11"
            icon={<Pencil aria-hidden="true" className="size-4" />}
            onClick={() => {
              editOnClose.current = true;
              setOpen(false);
            }}
          >
            {t('audit:editID')}
          </Button>
        </PopoverContent>
      </Popover>
      <Button
        type="button"
        variant="tertiary"
        className="h-auto min-h-11 min-w-11 shrink-0 px-2 py-1 text-xs sm:min-h-8 sm:min-w-8"
        aria-label={t('audit:clearResourceID')}
        data-audit-chip="resourceId"
        onClick={onRemove}
      >
        <X aria-hidden="true" className="size-3" />
      </Button>
    </div>
  );
};
