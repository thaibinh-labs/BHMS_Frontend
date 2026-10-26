import { Eye, EyeOff } from 'lucide-react';
import { useState, type ComponentProps } from 'react';

import { Button, IconHoverUnderline } from '@/components/ui/button';

import { InputField } from './input-field';

export const PasswordField = (
  props: Omit<ComponentProps<typeof InputField>, 'type' | 'trailingAction'>,
) => {
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;
  return (
    <InputField
      {...props}
      type={visible ? 'text' : 'password'}
      trailingAction={
        <Button
          type="button"
          size="icon"
          variant="ghost"
          className="group text-primary hover:bg-transparent active:text-primary-active"
          aria-label={`${visible ? 'Ẩn' : 'Hiện'} ${props.label.toLocaleLowerCase('vi')}`}
          aria-pressed={visible}
          disabled={props.disabled}
          onClick={() => setVisible((old) => !old)}
        >
          <IconHoverUnderline>
            <Icon aria-hidden="true" className="size-4" />
          </IconHoverUnderline>
        </Button>
      }
    />
  );
};
