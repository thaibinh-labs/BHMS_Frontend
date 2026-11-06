import type { PageAction } from './page-types';

/** Keep declared order; priority selects placement, never authorization. */
export const resolveActionLayout = (
  actions: readonly PageAction[],
  available: number,
  widths: readonly number[],
  menuWidth: number,
  gap: number,
) => {
  const visible = actions.filter((action) => action.visible !== false);
  if (new Set(visible.map((action) => action.id)).size !== visible.length)
    throw new Error('Action IDs must be unique within a group.');
  if (visible.filter((action) => action.priority === 'primary').length > 1)
    throw new Error('An action group supports at most one primary action.');
  const eligible = visible.filter((action) => action.placement !== 'overflow');
  const anchor =
    eligible.find((action) => action.priority === 'primary') ?? eligible[0];
  const direct = new Set<string>();
  if (anchor) direct.add(anchor.id);
  const second = eligible.find((action) => action.id !== anchor?.id);

  if (anchor && second) {
    const needsMenu = visible.length > 2;
    const required =
      (widths[visible.indexOf(anchor)] ?? Infinity) +
      (widths[visible.indexOf(second)] ?? Infinity) +
      gap +
      (needsMenu ? menuWidth + gap : 0);
    if (available > 0 && available >= required) direct.add(second.id);
  }

  return {
    direct: visible.filter((action) => direct.has(action.id)),
    overflow: visible.filter((action) => !direct.has(action.id)),
  };
};
