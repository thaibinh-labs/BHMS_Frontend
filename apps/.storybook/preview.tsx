import type { Preview } from '@storybook/react';
import { useEffect, useState } from 'react';
import { I18nextProvider } from 'react-i18next';
import { MemoryRouter } from 'react-router';

import { createAppI18n } from '../src/lib/i18n/instance';
import { normalizeLanguage } from '../src/lib/i18n/language';
import '@fontsource-variable/inter';
import '../src/index.css';

export const globalTypes = {
  language: {
    description: 'Language',
    toolbar: {
      icon: 'globe',
      items: [
        { value: 'vi', title: 'Tiếng Việt' },
        { value: 'en', title: 'English' },
      ],
    },
  },
};

export const initialGlobals = { language: 'vi' };

export const parameters = {
  actions: { argTypesRegex: '^on[A-Z].*' },
};

export const decorators: NonNullable<Preview['decorators']> = [
  function LanguageStory(Story, context) {
    const [i18n] = useState(() =>
      createAppI18n(normalizeLanguage(context.globals.language) ?? 'vi'),
    );

    useEffect(() => {
      void i18n.changeLanguage(
        normalizeLanguage(context.globals.language) ?? 'vi',
      );
    }, [i18n, context.globals.language]);

    return (
      <I18nextProvider i18n={i18n}>
        <MemoryRouter>
          <div className="min-h-screen rounded-overlay bg-background p-4 text-foreground">
            <Story />
          </div>
        </MemoryRouter>
      </I18nextProvider>
    );
  },
];
