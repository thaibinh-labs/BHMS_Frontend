import { fireEvent, render, screen } from '@testing-library/react';

import { Sheet, SheetContent, SheetTitle } from '../../sheet';
import { Dialog, DialogContent, DialogTitle } from '../dialog';

test.each([
  ['dialog', Dialog, DialogContent, DialogTitle],
  ['sheet', Sheet, SheetContent, SheetTitle],
])(
  'a %s stays open when Escape comes from an open picker input',
  (_, Root, Content, Title) => {
    const onOpenChange = vi.fn();
    render(
      <Root open onOpenChange={onOpenChange}>
        <Content aria-describedby={undefined}>
          <Title>Surface</Title>
          <input
            role="combobox"
            aria-controls="options"
            aria-expanded="true"
            aria-label="picker"
          />
        </Content>
      </Root>,
    );

    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Escape' });
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  },
);
