import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState, type ComponentProps } from 'react';

import { Button, IconHoverUnderline } from '@/components/ui/button';
import { useTranslate } from '@/lib/i18n/instance';

import { InputField } from './input-field';

export const PasswordField = forwardRef<
  HTMLInputElement,
  Omit<ComponentProps<typeof InputField>, 'type' | 'trailingAction'>
>((props, ref) => {
  const t = useTranslate();

  const [visible, setVisible] = useState(false);

  const Icon = visible ? EyeOff : Eye;

  return (
    <InputField
      reserveErrorSpace={false}
      {...props}
      ref={ref}
      type={visible ? 'text' : 'password'}
      trailingAction={
        <Button
          type="button"
          size="icon"
          variant="tertiary"
          className="group text-primary hover:bg-transparent active:text-primary-active"
          aria-label={`${visible ? t('common:hide') : t('common:show')} ${props.label.toLocaleLowerCase('vi')}`}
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
});

PasswordField.displayName = 'PasswordField';
