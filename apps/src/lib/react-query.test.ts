import { QueryClient } from '@tanstack/react-query';

import { queryConfig } from './react-query';

test('retries a failed query once using the shared query convention', async () => {
  const client = new QueryClient({ defaultOptions: queryConfig });
  let attempts = 0;

  await expect(
    client.fetchQuery({
      queryKey: ['retry-proof'],
      queryFn: async () => {
        attempts += 1;
        if (attempts === 1) throw new Error('temporary failure');
        return 'recovered';
      },
    }),
  ).resolves.toBe('recovered');

  expect(attempts).toBe(2);
});
