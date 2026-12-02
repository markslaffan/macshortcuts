import { browser } from 'wxt/browser';
import type { KeyboardLayout } from '../types';

const LAST_RANDOM_KEY = 'lastRandomId';
const KEYBOARD_LAYOUT_KEY = 'keyboardLayout';

export async function getLastRandomId(): Promise<string | undefined> {
  const stored = await browser.storage.local.get(LAST_RANDOM_KEY);
  return stored[LAST_RANDOM_KEY] as string | undefined;
}

export async function setLastRandomId(id: string): Promise<void> {
  await browser.storage.local.set({ [LAST_RANDOM_KEY]: id });
}

export async function getKeyboardLayout(): Promise<KeyboardLayout> {
  const stored = await browser.storage.local.get(KEYBOARD_LAYOUT_KEY);
  return stored[KEYBOARD_LAYOUT_KEY] === 'windows' ? 'windows' : 'mac';
}

export async function setKeyboardLayout(layout: KeyboardLayout): Promise<void> {
  await browser.storage.local.set({ [KEYBOARD_LAYOUT_KEY]: layout });
}
