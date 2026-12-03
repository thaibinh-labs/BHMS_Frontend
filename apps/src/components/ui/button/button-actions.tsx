import {
  Check,
  ChevronsLeft,
  FilterX,
  ListPlus,
  Pencil,
  Plus,
  RefreshCw,
  RotateCw,
  Save,
  Search,
  SkipForward,
  Trash2,
  Unlink,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { ReactNode } from 'react';

import type { Translate } from '@/lib/i18n/resources';

type Key = Parameters<Translate>[0];

type ActionDefinition = {
  icon: LucideIcon;
  label: Key;
  variant: 'primary' | 'secondary';
  tone?: 'danger';
};

/**
 * The one list of button actions: each verb has one icon, one label and one default weight, so
 * a "Save" or "Cancel" reads and looks the same in every dialog, form and page. Use it through
 * `<Button action="save" />`. Add a verb here only when a screen needs a new kind of action;
 * a domain step such as "Sign and activate" keeps its own label and picks an icon from here.
 *
 * Verbs: create a standalone record, add a child to a parent, edit, save, remove a link
 * (the record stays), delete data for good, cancel or close a dialog.
 */
export const actionDefinitions = {
  create: { icon: Plus, label: 'common:create', variant: 'primary' },
  add: { icon: Plus, label: 'common:add', variant: 'secondary' },
  edit: { icon: Pencil, label: 'common:edit', variant: 'secondary' },
  save: { icon: Save, label: 'common:save', variant: 'primary' },
  saveAndCreateAnother: {
    icon: ListPlus,
    label: 'common:saveAndCreateAnother',
    variant: 'secondary',
  },
  saveAndNext: {
    icon: SkipForward,
    label: 'common:saveAndNext',
    variant: 'secondary',
  },
  confirm: { icon: Check, label: 'common:confirm', variant: 'primary' },
  done: { icon: Check, label: 'common:done', variant: 'primary' },
  cancel: { icon: X, label: 'common:cancel', variant: 'secondary' },
  close: { icon: X, label: 'common:close', variant: 'secondary' },
  remove: { icon: Unlink, label: 'common:remove', variant: 'secondary' },
  delete: {
    icon: Trash2,
    label: 'common:delete',
    variant: 'secondary',
    tone: 'danger',
  },
  retry: { icon: RotateCw, label: 'common:tryAgain', variant: 'secondary' },
  reload: { icon: RefreshCw, label: 'common:reload', variant: 'secondary' },
  clearFilters: {
    icon: FilterX,
    label: 'common:clearFilters2',
    variant: 'secondary',
  },
  firstPage: {
    icon: ChevronsLeft,
    label: 'common:goToFirstPage',
    variant: 'secondary',
  },
  search: { icon: Search, label: 'common:search', variant: 'primary' },
} as const satisfies Record<string, ActionDefinition>;

export type ButtonAction = keyof typeof actionDefinitions;

export const actionIcon = (action: ButtonAction): ReactNode => {
  const Icon: LucideIcon = actionDefinitions[action].icon;

  return <Icon aria-hidden="true" className="size-4" />;
};

/** The icons of the actions, for footers that still pass an `icon` of their own. */
export const buttonIcons = {
  cancel: actionIcon('cancel'),
  save: actionIcon('save'),
  confirm: actionIcon('confirm'),
  remove: actionIcon('delete'),
  add: actionIcon('add'),
  saveAndNext: actionIcon('saveAndCreateAnother'),
  retry: actionIcon('retry'),
};

/** While one footer button is busy, its siblings dim and stop taking clicks. */
export const footerBusy =
  'has-[[aria-busy=true]]:[&_button:not([aria-busy=true])]:pointer-events-none has-[[aria-busy=true]]:[&_button:not([aria-busy=true])]:opacity-50';
