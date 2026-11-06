import { Eye } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router';

import { IconHoverUnderline } from '@/components/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { useTranslate } from '@/lib/i18n/instance';

/** Compact, accessible detail navigation for DataTable action columns. */
export const TableDetailLink = ({
  to,
  label,
  focusIdentity,
}: {
  to: string;
  label: string;
  focusIdentity?: string;
}) => {
  const t = useTranslate();

  const [open, setOpen] = useState(false);
  const keyboardFocused = useRef(false);
  const pointerFocus = useRef(false);

  const dismiss = () => {
    keyboardFocused.current = false;
    pointerFocus.current = false;
    setOpen(false);
  };

  return (
    <TooltipProvider delayDuration={250}>
      <Tooltip
        open={open}
        onOpenChange={(next) => {
          // Keep keyboard help visible when focus scrolls an ancestor.
          if (next || !keyboardFocused.current) setOpen(next);
        }}
      >
        <TooltipTrigger asChild>
          <Link
            data-audit-focus={focusIdentity}
            className="group inline-flex size-touch shrink-0 items-center justify-center rounded-control text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            to={to}
            aria-label={label}
            onPointerDown={() => {
              pointerFocus.current = true;
            }}
            onFocus={() => {
              keyboardFocused.current = !pointerFocus.current;
              if (keyboardFocused.current) setOpen(true);
            }}
            onBlur={dismiss}
            onClick={dismiss}
            onKeyDown={(event) => {
              if (event.key === 'Escape') dismiss();
            }}
          >
            <IconHoverUnderline>
              <Eye className="size-4" aria-hidden="true" />
            </IconHoverUnderline>
          </Link>
        </TooltipTrigger>
        <TooltipContent>{t('common:viewDetails')}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
};
