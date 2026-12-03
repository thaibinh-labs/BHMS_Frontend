import { Check, ChevronDown, Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown';
import { selectLanguage, useTranslate } from '@/lib/i18n/instance';
import { normalizeLanguage } from '@/lib/i18n/language';
import { cn } from '@/utils/cn';

const languages = [
  { value: 'vi', code: 'VI', name: 'Tiếng Việt' },
  { value: 'en', code: 'EN', name: 'English' },
] as const;

// compact: the app header has no room for full language names at 320px.
export const LanguageSelector = ({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) => {
  const t = useTranslate();
  const { i18n } = useTranslation();
  const value = normalizeLanguage(i18n.resolvedLanguage) ?? 'vi';
  const current = languages.find((language) => language.value === value)!;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          className={cn('shrink-0 gap-1.5 px-2.5', className)}
          title={t('common:language')}
          type="button"
          variant="tertiary"
        >
          <Languages aria-hidden="true" className="size-4" />
          {/* Name from content so the visible code stays part of it (WCAG 2.5.3). */}
          <span className="sr-only">{t('common:language')}: </span>
          <span lang={current.value}>
            {compact ? current.code : current.name}
          </span>
          <ChevronDown aria-hidden="true" className="size-3.5 opacity-60" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuLabel>{t('common:language')}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup
          value={value}
          onValueChange={(next) => {
            const language = normalizeLanguage(next);
            if (language) void selectLanguage(language, i18n);
          }}
        >
          {languages.map((language) => (
            <DropdownMenuRadioItem
              key={language.value}
              value={language.value}
              lang={language.value}
              // Hide the radio dot; the trailing check marks the active language.
              className="pl-2.5 [&>span:first-child]:hidden"
            >
              <span className="w-6 text-metadata font-medium text-muted-foreground">
                {language.code}
              </span>
              <span className="flex-1">{language.name}</span>
              {language.value === value && (
                <Check aria-hidden="true" className="size-4 text-primary" />
              )}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
