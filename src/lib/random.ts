import type { Shortcut } from '../types';

/**
 * Pick a random shortcut, avoiding an immediate repeat when there is more than
 * one candidate. `random` is injectable so the behaviour can be tested.
 */
export function pickRandomShortcut(
  shortcuts: Shortcut[],
  previousId?: string,
  random: () => number = Math.random,
): Shortcut | undefined {
  if (shortcuts.length === 0) return undefined;

  const pool =
    shortcuts.length > 1 && previousId
      ? shortcuts.filter((shortcut) => shortcut.id !== previousId)
      : shortcuts;

  const safePool = pool.length > 0 ? pool : shortcuts;
  const index = Math.min(safePool.length - 1, Math.floor(random() * safePool.length));
  return safePool[Math.max(0, index)];
}
