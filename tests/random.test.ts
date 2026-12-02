import { describe, expect, it } from 'vitest';
import { pickRandomShortcut } from '../src/lib/random';
import type { Shortcut } from '../src/types';

const make = (id: string): Shortcut => ({
  id,
  action: id,
  keys: ['⌘', id.toUpperCase()],
  category: 'common',
  description: id,
  context: 'System-wide',
});

const [first, second, third] = [make('a'), make('b'), make('c')];
const items = [first, second, third];

describe('pickRandomShortcut', () => {
  it('returns undefined for an empty list', () => {
    expect(pickRandomShortcut([])).toBeUndefined();
  });

  it('returns the only item when there is just one', () => {
    expect(pickRandomShortcut([first], 'a')?.id).toBe('a');
  });

  it('never repeats the immediately previous shortcut', () => {
    for (let seed = 0; seed < 20; seed += 1) {
      expect(pickRandomShortcut(items, 'b', () => seed / 20)?.id).not.toBe('b');
    }
  });

  it('uses the injected random value to choose an index', () => {
    expect(pickRandomShortcut(items, undefined, () => 0)?.id).toBe('a');
    expect(pickRandomShortcut(items, undefined, () => 0.99)?.id).toBe('c');
  });
});
