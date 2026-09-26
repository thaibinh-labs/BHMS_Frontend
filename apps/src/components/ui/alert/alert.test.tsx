import { screen, view } from '@/testing/test-utils';

import { Alert, AlertDescription, AlertTitle } from './alert';

test('exposes safe operational feedback as an alert', () => {
  view(
    <Alert variant="destructive">
      <AlertTitle>Không thể hoàn tất yêu cầu</AlertTitle>
      <AlertDescription>Hãy thử lại sau.</AlertDescription>
    </Alert>,
  );

  expect(screen.getByRole('alert')).toHaveTextContent(
    'Không thể hoàn tất yêu cầu',
  );
  expect(screen.getByRole('alert')).toHaveTextContent('Hãy thử lại sau.');
});
