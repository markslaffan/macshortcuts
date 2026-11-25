import { browser } from 'wxt/browser';

const LAST_RANDOM_KEY = 'lastRandomId';

export async function getLastRandomId(): Promise<string | undefined> {
  const stored = await browser.storage.local.get(LAST_RANDOM_KEY);
  return stored[LAST_RANDOM_KEY] as string | undefined;
}

export async function setLastRandomId(id: string): Promise<void> {
  await browser.storage.local.set({ [LAST_RANDOM_KEY]: id });
}
