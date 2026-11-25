import type { Category, Shortcut, ShortcutData } from '../types';

/** Map the many ways of writing a key to one canonical search word. */
const ALIASES: Record<string, string> = {
  '⌘': 'command',
  cmd: 'command',
  command: 'command',
  '⌥': 'option',
  alt: 'option',
  option: 'option',
  '⌃': 'control',
  ctrl: 'control',
  control: 'control',
  '⇧': 'shift',
  shift: 'shift',
  fn: 'fn',
  globe: 'fn',
  function: 'fn',
  '⌫': 'delete',
  backspace: 'delete',
  del: 'delete',
  delete: 'delete',
  '⏎': 'return',
  enter: 'return',
  return: 'return',
  '⎋': 'escape',
  esc: 'escape',
  escape: 'escape',
  '⇥': 'tab',
  tab: 'tab',
  ' ': 'space',
  spacebar: 'space',
  space: 'space',
  '↑': 'up',
  arrowup: 'up',
  up: 'up',
  '↓': 'down',
  arrowdown: 'down',
  down: 'down',
  '←': 'left',
  arrowleft: 'left',
  left: 'left',
  '→': 'right',
  arrowright: 'right',
  right: 'right',
  '⇪': 'caps',
  caps: 'caps',
  '`': 'grave',
  backtick: 'grave',
  grave: 'grave',
  ',': 'comma',
  comma: 'comma',
  '.': 'period',
  period: 'period',
  ':': 'colon',
  colon: 'colon',
  ';': 'semicolon',
  semicolon: 'semicolon',
  '/': 'slash',
  slash: 'slash',
  '-': 'minus',
  minus: 'minus',
  '=': 'equal',
  equal: 'equal',
  '+': 'plus',
  plus: 'plus',
  '[': 'bracket',
  ']': 'bracket',
  bracket: 'bracket',
  '{': 'brace',
  '}': 'brace',
  brace: 'brace',
  '|': 'pipe',
  pipe: 'pipe',
  '?': 'question',
  question: 'question',
  drag: 'drag',
  click: 'click',
  'double-click': 'doubleclick',
  doubleclick: 'doubleclick',
  'mission control': 'missioncontrol',
  missioncontrol: 'missioncontrol',
  'brightness up': 'brightnessup',
  brightnessup: 'brightnessup',
  'brightness down': 'brightnessdown',
  brightnessdown: 'brightnessdown',
  'volume up': 'volumeup',
  volumeup: 'volumeup',
  'volume down': 'volumedown',
  volumedown: 'volumedown',
};

export function normalizeToken(raw: string): string {
  const token = raw.trim().toLowerCase();
  return ALIASES[token] ?? token;
}

export function tokenize(input: string): string[] {
  return input
    .split(/[^\p{L}\p{N}⌘⌥⌃⇧⌫⏎⎋⇥⏻↑↓←→]+/u)
    .map(normalizeToken)
    .filter(Boolean);
}

interface SearchDoc {
  shortcut: Shortcut;
  action: string;
  actionTokens: string[];
  keywordTokens: string[];
  keyTokens: string[];
  keyText: string;
  description: string;
  descriptionTokens: string[];
  categoryToken: string;
  categoryLabel: string;
}

export interface SearchResult {
  shortcut: Shortcut;
  score: number;
}

function uniqueTokens(values: string[]): string[] {
  return [...new Set(values.flatMap(tokenize))];
}

function buildDoc(shortcut: Shortcut, categoryLabel: string): SearchDoc {
  const keys = shortcut.keys.join(' ');
  return {
    shortcut,
    action: shortcut.action.toLowerCase(),
    actionTokens: uniqueTokens([shortcut.action]),
    keywordTokens: uniqueTokens(shortcut.keywords ?? []),
    keyTokens: uniqueTokens([keys, shortcut.also ?? '']),
    keyText: `${keys} ${shortcut.also ?? ''}`.toLowerCase(),
    description: shortcut.description.toLowerCase(),
    descriptionTokens: uniqueTokens([shortcut.description]),
    categoryToken: normalizeToken(shortcut.category),
    categoryLabel: categoryLabel.toLowerCase(),
  };
}

function bestTokenScore(token: string, doc: SearchDoc): number {
  let score = 0;
  const startsWith = (value: string) => value.startsWith(token);
  const exact = (values: string[]) => values.includes(token);

  if (exact(doc.actionTokens)) score = Math.max(score, 12);
  else if (doc.actionTokens.some(startsWith)) score = Math.max(score, 8);
  else if (token.length > 1 && doc.action.includes(token)) score = Math.max(score, 5);

  if (exact(doc.keywordTokens)) score = Math.max(score, 10);
  else if (doc.keywordTokens.some(startsWith)) score = Math.max(score, 6);

  if (exact(doc.keyTokens)) score = Math.max(score, 9);
  else if (doc.keyTokens.some(startsWith)) score = Math.max(score, 5);
  else if (token.length > 1 && doc.keyText.includes(token)) score = Math.max(score, 3);

  if (exact(doc.descriptionTokens)) score = Math.max(score, 4);
  else if (doc.descriptionTokens.some(startsWith)) score = Math.max(score, 2);
  else if (token.length > 2 && doc.description.includes(token)) score = Math.max(score, 1);

  if (token === doc.categoryToken || doc.categoryLabel.includes(token)) {
    score = Math.max(score, 3);
  }

  return score;
}

export function createShortcutSearch(data: ShortcutData) {
  const labels = new Map(data.categories.map((category) => [category.id, category.label]));
  const docs = data.shortcuts.map((shortcut) =>
    buildDoc(shortcut, labels.get(shortcut.category) ?? shortcut.category),
  );
  const order = new Map(data.shortcuts.map((shortcut, index) => [shortcut.id, index]));

  return {
    search(query: string, category?: Category | 'all'): SearchResult[] {
      const tokens = tokenize(query);
      const inCategory = docs.filter(
        (doc) => !category || category === 'all' || doc.shortcut.category === category,
      );

      if (tokens.length === 0) {
        return inCategory.map((doc) => ({ shortcut: doc.shortcut, score: 0 }));
      }

      const results: SearchResult[] = [];
      for (const doc of inCategory) {
        let score = 0;
        let matchesAll = true;
        for (const token of tokens) {
          const tokenScore = bestTokenScore(token, doc);
          if (tokenScore === 0) {
            matchesAll = false;
            break;
          }
          score += tokenScore;
        }
        if (!matchesAll) continue;

        if (tokens.every((token) => doc.actionTokens.includes(token))) score += 10;
        const phrase = tokens.join(' ');
        if (doc.action.includes(phrase)) score += 15;

        results.push({ shortcut: doc.shortcut, score });
      }

      return results.sort(
        (a, b) =>
          b.score - a.score ||
          a.shortcut.action.length - b.shortcut.action.length ||
          (order.get(a.shortcut.id) ?? 0) - (order.get(b.shortcut.id) ?? 0),
      );
    },
  };
}
