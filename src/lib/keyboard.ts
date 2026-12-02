import type { KeyboardLayout } from '../types';

const MAC_MODIFIERS = new Set(['⌘', '⇧', '⌥', '⌃', 'fn', '⇪']);

const WINDOWS_LABELS: Array<[string, string]> = [
  ['⌘', 'Win'],
  ['⌥', 'Alt'],
  ['⌃', 'Ctrl'],
  ['⇧', 'Shift'],
  ['⌫', 'Backspace'],
  ['⏎', 'Enter'],
  ['⎋', 'Esc'],
  ['⇥', 'Tab'],
  ['⇪', 'Caps'],
  ['⏻', 'Power'],
];

export function labelForKey(key: string, layout: KeyboardLayout): string {
  if (layout === 'mac') return key;
  let label = key;
  for (const [mac, windows] of WINDOWS_LABELS) {
    label = label.split(mac).join(windows);
  }
  return label.replace(/\bfn\b/g, 'Fn');
}

export function isModifierKey(key: string): boolean {
  return MAC_MODIFIERS.has(key) || /^[⌘⇧⌥⌃]/.test(key);
}
