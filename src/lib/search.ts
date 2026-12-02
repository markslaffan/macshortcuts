import type { Category, Shortcut, ShortcutData } from '../types';

/** Map the many ways of writing a key to one canonical search word. */
const ALIASES: Record<string, string> = {
  '⌘': 'command',
  '⊞': 'command',
  cmd: 'command',
  command: 'command',
  win: 'command',
  windows: 'command',
  super: 'command',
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
  '⏻': 'power',
  power: 'power',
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
  // Finder, window management, and symbol search terms.
  dot: 'period',
  fullstop: 'period',
  hidden: 'hidden',
  invisibles: 'hidden',
  tile: 'tile',
  tiling: 'tile',
  tiled: 'tile',
  snap: 'tile',
  arrange: 'tile',
  split: 'tile',
  en: 'endash',
  em: 'emdash',
  endash: 'endash',
  emdash: 'emdash',
  '–': 'endash',
  '—': 'emdash',
  dash: 'dash',
  dots: 'ellipsis',
  ellipsis: 'ellipsis',
  '…': 'ellipsis',
  quote: 'quote',
  quotes: 'quote',
  smartquote: 'quote',
  smartquotes: 'quote',
  '“': 'quote',
  '”': 'quote',
  '‘': 'quote',
  '’': 'quote',
  copyright: 'copyright',
  '©': 'copyright',
  registered: 'registered',
  '®': 'registered',
  trademark: 'trademark',
  '™': 'trademark',
  degree: 'degree',
  '°': 'degree',
  section: 'section',
  '§': 'section',
  paragraph: 'paragraph',
  pilcrow: 'paragraph',
  '¶': 'paragraph',
  bullet: 'bullet',
  '•': 'bullet',
};

export function normalizeToken(raw: string): string {
  const token = raw.trim().toLowerCase();
  return ALIASES[token] ?? token;
}

const SYMBOL_CHARS = /([⌘⌥⌃⇧⌫⏎⎋⇥⏻↑↓←→.,;:()\[\]\/\\\-–—…“”‘’©®™°§¶•])/gu;

export function tokenize(input: string): string[] {
  return input
    .replace(SYMBOL_CHARS, ' $1 ')
    .split(/\s+/u)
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
  context: string;
  contextTokens: string[];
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

/** Remove prose punctuation so a full stop never looks like the period key. */
function cleanProse(value: string): string {
  return value.replace(/[.,;:()\[\]\/\\\-–—…“”‘’©®™°§¶•]/gu, ' ');
}

function buildDoc(shortcut: Shortcut, categoryLabel: string): SearchDoc {
  const keys = shortcut.keys.join(' ');
  return {
    shortcut,
    action: shortcut.action.toLowerCase(),
    actionTokens: uniqueTokens([cleanProse(shortcut.action)]),
    keywordTokens: uniqueTokens(shortcut.keywords ?? []),
    keyTokens: uniqueTokens([keys, shortcut.also ?? '']),
    keyText: `${keys} ${shortcut.also ?? ''}`.toLowerCase(),
    description: shortcut.description.toLowerCase(),
    descriptionTokens: uniqueTokens([cleanProse(shortcut.description)]),
    context: shortcut.context.toLowerCase(),
    contextTokens: uniqueTokens([shortcut.context]),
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

  if (exact(doc.contextTokens)) score = Math.max(score, 9);
  else if (doc.contextTokens.some(startsWith)) score = Math.max(score, 5);
  else if (token.length > 1 && doc.context.includes(token)) score = Math.max(score, 2);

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
