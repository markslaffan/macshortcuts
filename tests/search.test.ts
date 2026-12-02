import { describe, expect, it } from 'vitest';
import shortcutData from '../src/data/shortcuts.json';
import { createShortcutSearch, tokenize } from '../src/lib/search';
import type { ShortcutData } from '../src/types';

const data: ShortcutData = {
  meta: { macOS: '27', source: 'test', published: '2026', note: '' },
  categories: [
    { id: 'common', label: 'Common' },
    { id: 'finder', label: 'Finder & Files' },
  ],
  shortcuts: [
    {
      id: 'copy',
      action: 'Copy',
      keys: ['⌘', 'C'],
      category: 'common',
      description: 'Copy the selection to the Clipboard.',
      context: 'System-wide',
      keywords: ['duplicate', 'clipboard'],
    },
    {
      id: 'screenshot',
      action: 'Screenshot Full Screen',
      keys: ['⇧', '⌘', '3'],
      category: 'common',
      description: 'Capture the entire screen.',
      context: 'Screenshots',
      keywords: ['capture', 'image'],
      since: '27',
    },
    {
      id: 'get-info',
      action: 'Get Info',
      keys: ['⌘', 'I'],
      category: 'finder',
      description: 'Show information about the selected file.',
      context: 'Finder',
    },
  ],
};

const search = createShortcutSearch(data);
const ids = (query: string, category?: 'common' | 'finder' | 'all') =>
  search.search(query, category).map((result) => result.shortcut.id);

describe('tokenize', () => {
  it('maps symbols and aliases to canonical words', () => {
    expect(tokenize('⌘ ⇧ ⌥ ⌃ ⌫ Esc fn')).toEqual([
      'command',
      'shift',
      'option',
      'control',
      'delete',
      'escape',
      'fn',
    ]);
    expect(tokenize('cmd alt ctrl enter space arrowup')).toEqual([
      'command',
      'option',
      'control',
      'return',
      'space',
      'up',
    ]);
  });
});

describe('createShortcutSearch', () => {
  it('returns every shortcut for an empty query', () => {
    expect(ids('')).toEqual(['copy', 'screenshot', 'get-info']);
  });

  it('finds shortcuts by action, description, keyword, and category', () => {
    expect(ids('copy')).toContain('copy');
    expect(ids('capture')).toContain('screenshot');
    expect(ids('clipboard')).toContain('copy');
    expect(ids('finder')).toEqual(['get-info']);
  });

  it('finds shortcuts by key symbol and by key name', () => {
    expect(ids('⌘ 3')).toEqual(['screenshot']);
    expect(ids('command 3')).toEqual(['screenshot']);
    expect(ids('shift command 3')).toEqual(['screenshot']);
  });

  it('requires every token to match somewhere', () => {
    expect(ids('copy zebra')).toEqual([]);
  });

  it('ranks an exact action match first', () => {
    expect(ids('get info')[0]).toBe('get-info');
  });

  it('filters by category', () => {
    expect(ids('', 'finder')).toEqual(['get-info']);
    expect(ids('command', 'finder')).toEqual(['get-info']);
  });
});

const fullData = shortcutData as ShortcutData;
const fullSearch = createShortcutSearch(fullData);
const fullIds = (query: string) => fullSearch.search(query).map((result) => result.shortcut.id);

describe('curated dataset search', () => {
  it('finds hidden-file and tiling shortcuts by their common names', () => {
    expect(fullIds('hidden files')).toContain('show-hidden-files');
    expect(fullIds('dot')).toContain('show-hidden-files');
    expect(fullIds('.')).toContain('show-hidden-files');
    expect(fullIds('⌘⇧.')).toContain('show-hidden-files');
    expect(fullIds('⌃⇧⌘T')).toContain('add-to-dock');
    expect(fullIds('window tiling')).toContain('tile-left-half');
    expect(fullIds('snap')).toContain('tile-right-half');
  });

  it('finds symbol shortcuts by glyph and by name', () => {
    expect(fullIds('–')).toContain('en-dash');
    expect(fullIds('en dash')).toContain('en-dash');
    expect(fullIds('…')).toContain('ellipsis');
    expect(fullIds('©')).toContain('copyright');
    expect(fullIds('smart quote')).toContain('left-double-quote');
  });

  it('uses context to narrow app-specific matches', () => {
    expect(fullIds('finder select')).toContain('open-selected');
    expect(fullIds('text fields select')).toContain('select-word-right');
    expect(fullIds('system-wide copy')).toContain('copy');
  });

  it('includes source and context metadata for every shortcut', () => {
    expect(fullData.categories).toContainEqual({ id: 'symbols', label: 'Symbols & Punctuation' });
    for (const shortcut of fullData.shortcuts) {
      expect(shortcut.sources?.length).toBeGreaterThan(0);
      expect(shortcut.context).toBeTruthy();
    }
  });
});
