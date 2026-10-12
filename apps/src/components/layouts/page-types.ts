import type { ReactNode } from 'react';

export type PagePattern =
  | 'list'
  | 'detail'
  | 'form'
  | 'wizard'
  | 'settings'
  | 'content'
  | 'dashboard'
  | 'state';
export type PageWidth = 'fluid' | 'wide' | 'narrow' | 'prose';
export type PageBreadcrumbItem = { label: string; href?: string };

type ActionPresentation = {
  id: string;
  label: string;
  /** Visible direct text; keep these words in label for voice-control matching. */
  shortLabel?: string;
  icon?: ReactNode;
  priority?: 'primary' | 'secondary';
  tone?: 'default' | 'destructive' | 'success';
  placement?: 'auto' | 'overflow';
  visible?: boolean;
  disabledReason?: string;
  pending?: boolean;
};

export type PageAction = ActionPresentation &
  (
    | { kind: 'link'; to: string; onSelect?: never }
    | { kind: 'command'; onSelect: () => void; to?: never }
  );
