import { screen, view } from '@/testing/test-utils';

import { Avatar, AvatarFallback } from './avatar';

test('renders an accessible initials fallback when no actor image is available', () => {
  view(
    <Avatar aria-label="Chủ hệ thống">
      <AvatarFallback>CH</AvatarFallback>
    </Avatar>,
  );

  expect(screen.getByLabelText('Chủ hệ thống')).toHaveTextContent('CH');
});
