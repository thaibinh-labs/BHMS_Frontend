import { Check, Save, Trash2, X } from 'lucide-react';

/** One icon per kind of footer action, so every dialog and page footer reads the same. */
export const buttonIcons = {
  cancel: <X aria-hidden="true" className="size-4" />,
  save: <Save aria-hidden="true" className="size-4" />,
  confirm: <Check aria-hidden="true" className="size-4" />,
  remove: <Trash2 aria-hidden="true" className="size-4" />,
};
