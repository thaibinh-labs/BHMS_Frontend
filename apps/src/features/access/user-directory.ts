import type { ListInput } from '@/lib/api-contracts';
import type { QueryActor } from '@/lib/query-keys';

import { accessApi } from './api/access';
import { accessKeys } from './api/access-keys';

// Narrow contract and adapter surface for the shared global directory.
export { accessPageSchema, accessUserSchema } from './api/access-contracts';
export type { AccessPage, AccessUser } from './api/access-contracts';

/** A01 global account directory adapter shared by Users and Access. */
export const listGlobalUsers = (input: ListInput, signal?: AbortSignal) =>
  accessApi.users(null, input, signal);

/** Query key for the shared global directory. */
export const userDirectoryKey = (
  actor: QueryActor,
  input: Readonly<ListInput>,
) => accessKeys.users(actor, null, input);
