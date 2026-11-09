/** The remembered Property's check: unknown until both reads settle. */
export type RememberedCheck = 'none' | 'pending' | 'available' | 'revoked';

/**
 * Picks the Property to open for an actor without global access: the remembered
 * one while it is still readable, otherwise the first discovered one.
 * Returns undefined while the remembered check is pending, and null when there is none.
 */
export const resolvePropertySelection = ({
  discovered,
  remembered,
  rememberedCheck,
}: {
  discovered: readonly { id: string }[];
  remembered: string | null;
  rememberedCheck: RememberedCheck;
}): string | null | undefined => {
  if (rememberedCheck === 'pending') return undefined;
  if (remembered && rememberedCheck === 'available') return remembered;

  return discovered[0]?.id ?? null;
};
