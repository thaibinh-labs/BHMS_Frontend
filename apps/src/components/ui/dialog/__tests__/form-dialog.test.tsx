import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { dialogSizes, FormDialog, type DialogSize } from '../form-dialog';

describe('FormDialog size', () => {
  it('is a medium dialog unless the content asks for another width', () => {
    render(
      <FormDialog title="Default" close={() => undefined}>
        <p>Body</p>
      </FormDialog>,
    );

    expect(screen.getByRole('dialog')).toHaveClass(dialogSizes.md);
  });

  it.each(Object.keys(dialogSizes) as DialogSize[])(
    'gives a %s dialog its own width',
    (size) => {
      render(
        <FormDialog title="Sized" size={size} close={() => undefined}>
          <p>Body</p>
        </FormDialog>,
      );

      expect(screen.getByRole('dialog')).toHaveClass(dialogSizes[size]);
    },
  );
});
