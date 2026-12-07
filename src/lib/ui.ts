import { browser } from 'wxt/browser';
import type { Category, KeyboardLayout, Shortcut, ShortcutData } from '../types';
import { isModifierKey, labelForKey } from './keyboard';
import { pickRandomShortcut } from './random';
import { createShortcutSearch } from './search';
import {
  getKeyboardLayout,
  getLastRandomId,
  setKeyboardLayout,
  setLastRandomId,
} from './storage';

interface MountOptions {
  mode: 'popup' | 'reference';
  initialQuery?: string;
}

function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function keycaps(keys: string[], layout: KeyboardLayout): DocumentFragment {
  const fragment = document.createDocumentFragment();
  for (const key of keys) {
    fragment.append(
      element('kbd', isModifierKey(key) ? 'kbd kbd-mod' : 'kbd', labelForKey(key, layout)),
    );
  }
  return fragment;
}

async function copyText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
    return;
  } catch {
    // Fall back for contexts where the async Clipboard API is unavailable.
    const textarea = element('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.append(textarea);
    textarea.select();
    document.execCommand('copy');
    textarea.remove();
  }
}

export function mountApp(root: HTMLElement, data: ShortcutData, options: MountOptions): void {
  const search = createShortcutSearch(data);
  let query = options.initialQuery ?? '';
  let category: Category | 'all' = 'all';
  let results: Shortcut[] = [];
  let activeIndex = -1;
  let currentRandom: Shortcut | undefined;
  let layout: KeyboardLayout = 'mac';

  root.innerHTML = `
    <div class="app">
      <header class="app-header">
        <div class="brand">
          <span class="brand-mark" aria-hidden="true">⌘</span>
          <div>
            <h1>Mac Keys</h1>
            <p id="app-subtitle"></p>
          </div>
        </div>
        <div class="header-actions">
          <div class="keyboard-toggle" role="group" aria-label="Keyboard label style" title="Keyboard label style">
            <span class="keyboard-icon" aria-hidden="true">⌨</span>
            <button class="layout-btn" type="button" data-layout="mac" title="Show Mac key labels">Mac</button>
            <button class="layout-btn" type="button" data-layout="windows" title="Show Windows keyboard labels">Windows</button>
          </div>
        </div>
      </header>

      <section class="random-card" id="random-card" aria-live="polite">
        <div class="random-label"><span class="spark" aria-hidden="true">✦</span> Shortcut of the moment</div>
        <div class="random-main">
          <div class="random-keys" id="random-keys"></div>
          <div class="random-text">
            <div class="random-action" id="random-action"></div>
            <div class="random-desc" id="random-desc"></div>
          </div>
          <button class="reroll-btn" id="reroll" type="button" title="Show another shortcut" aria-label="Show another shortcut">↻</button>
        </div>
      </section>

      <div class="search-wrap">
        <span class="search-glyph" aria-hidden="true">⌕</span>
        <input id="search" type="search" placeholder="Search shortcuts or keys…" autocomplete="off" spellcheck="false" aria-label="Search shortcuts" />
        <kbd class="search-hint" aria-hidden="true">/</kbd>
        <button class="clear-btn" id="clear" type="button" title="Clear search" aria-label="Clear search" hidden>✕</button>
      </div>

      <div class="chips" id="chips" role="tablist" aria-label="Shortcut categories"></div>
      <div class="result-meta" id="result-meta"></div>
      <div class="results" id="results" role="listbox" aria-label="Shortcuts"></div>
      <footer class="app-footer">
        <span id="app-footer-count"></span>
        <a id="app-footer-link" target="_blank" rel="noreferrer">Apple reference ↗</a>
      </footer>
      <div class="toast" id="toast" role="status"></div>
    </div>
  `;

  const app = root.querySelector<HTMLElement>('.app');
  const subtitle = root.querySelector<HTMLElement>('#app-subtitle');
  const headerActions = root.querySelector<HTMLElement>('.header-actions');
  const footerCount = root.querySelector<HTMLElement>('#app-footer-count');
  const footerLink = root.querySelector<HTMLAnchorElement>('#app-footer-link');
  if (!app || !subtitle || !headerActions || !footerCount || !footerLink) {
    throw new Error('App shell failed to render');
  }
  app.classList.add(options.mode);
  subtitle.textContent = `macOS ${data.meta.macOS} shortcuts`;
  footerCount.textContent = `${data.shortcuts.length} shortcuts · macOS ${data.meta.macOS}`;
  footerLink.href = data.meta.source;
  if (options.mode === 'popup') {
    const expand = element('button', 'expand-btn', 'Expand ⤢');
    expand.type = 'button';
    expand.title = 'Open the full reference in a new tab';
    headerActions.append(expand);
  }

  const byId = <T extends HTMLElement>(id: string): T => {
    const node = root.querySelector<T>(`#${id}`);
    if (!node) throw new Error(`Missing element #${id}`);
    return node;
  };

  const input = byId<HTMLInputElement>('search');
  const clear = byId<HTMLButtonElement>('clear');
  const chips = byId<HTMLDivElement>('chips');
  const meta = byId<HTMLDivElement>('result-meta');
  const resultsEl = byId<HTMLDivElement>('results');
  const randomCard = byId<HTMLElement>('random-card');
  const randomKeys = byId<HTMLDivElement>('random-keys');
  const randomAction = byId<HTMLDivElement>('random-action');
  const randomDesc = byId<HTMLDivElement>('random-desc');
  const reroll = byId<HTMLButtonElement>('reroll');
  const toast = byId<HTMLDivElement>('toast');
  input.value = query;
  clear.hidden = query.length === 0;

  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  function showToast(message: string): void {
    toast.textContent = message;
    toast.classList.add('visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('visible'), 1300);
  }

  function renderRandom(): void {
    if (!currentRandom) return;
    randomKeys.replaceChildren(keycaps(currentRandom.keys, layout));
    randomAction.replaceChildren(
      document.createTextNode(currentRandom.action),
      ...(currentRandom.since
        ? [element('span', 'badge', `macOS ${currentRandom.since}`)]
        : []),
    );
    randomAction.classList.toggle('with-badge', Boolean(currentRandom.since));
    randomDesc.replaceChildren(
      element('span', 'context-label', `${currentRandom.context} · `),
      document.createTextNode(currentRandom.description),
    );
  }

  async function chooseRandom(previousId?: string): Promise<void> {
    const chosen = pickRandomShortcut(data.shortcuts, previousId);
    if (!chosen) return;
    currentRandom = chosen;
    renderRandom();
    await setLastRandomId(chosen.id);
  }

  function createResultRow(shortcut: Shortcut, index: number): HTMLElement {
    const row = element('div', 'result');
    row.dataset.id = shortcut.id;
    row.dataset.index = String(index);
    row.setAttribute('role', 'option');
    row.setAttribute('aria-selected', 'false');

    const keys = element('div', 'result-keys');
    keys.append(keycaps(shortcut.keys, layout));
    if (shortcut.also) keys.append(element('span', 'also', labelForKey(shortcut.also, layout)));

    const copy = element('div', 'result-copy');
    const action = element('div', 'result-action', shortcut.action);
    if (shortcut.since) {
      action.classList.add('with-badge');
      action.append(element('span', 'badge', `macOS ${shortcut.since}`));
    }
    const description = element('div', 'result-desc');
    description.append(
      element('span', 'context-label', `${shortcut.context} · `),
      document.createTextNode(shortcut.description),
    );
    copy.append(action, description);

    row.append(keys, copy, element('span', 'copy-icon', '⧉'));
    return row;
  }

  function updateActive(): void {
    const rows = resultsEl.querySelectorAll<HTMLElement>('.result');
    rows.forEach((row, index) => {
      const active = index === activeIndex;
      row.classList.toggle('is-active', active);
      row.setAttribute('aria-selected', String(active));
      if (active) row.scrollIntoView({ block: 'nearest' });
    });
  }

  function renderResults(): void {
    const matched = search.search(query, category).map((result) => result.shortcut);
    results = matched;
    activeIndex = matched.length > 0 ? 0 : -1;

    clear.hidden = query.length === 0;
    meta.textContent = query
      ? `${matched.length} result${matched.length === 1 ? '' : 's'} for “${query}”`
      : '';

    resultsEl.replaceChildren();
    if (matched.length === 0) {
      const empty = element('div', 'empty');
      empty.append(
        element('div', 'empty-icon', '⌕'),
        element('div', 'empty-title', 'No shortcuts found'),
        element('div', 'empty-desc', 'Try an action, a key like ⌘, or a category.'),
      );
      resultsEl.append(empty);
      return;
    }

    const fragment = document.createDocumentFragment();
    matched.forEach((shortcut, index) => fragment.append(createResultRow(shortcut, index)));
    resultsEl.append(fragment);
    updateActive();
  }

  function setQuery(next: string): void {
    query = next;
    input.value = next;
    renderResults();
  }

  function renderChips(): void {
    chips.replaceChildren();
    const all = element('button', 'chip', 'All');
    all.type = 'button';
    all.dataset.category = 'all';
    chips.append(all);
    for (const info of data.categories) {
      const chip = element('button', 'chip', info.label);
      chip.type = 'button';
      chip.dataset.category = info.id;
      chips.append(chip);
    }
    updateChips();
  }

  function updateChips(): void {
    chips.querySelectorAll<HTMLButtonElement>('.chip').forEach((chip) => {
      const active = chip.dataset.category === category;
      chip.classList.toggle('is-active', active);
      chip.setAttribute('aria-selected', String(active));
    });
  }

  function updateLayoutButtons(): void {
    root.querySelectorAll<HTMLButtonElement>('.layout-btn').forEach((button) => {
      const active = button.dataset.layout === layout;
      button.classList.toggle('is-active', active);
      button.setAttribute('aria-pressed', String(active));
    });
  }

  async function copyShortcut(shortcut: Shortcut): Promise<void> {
    const text = shortcut.keys.map((key) => labelForKey(key, layout)).join(' ');
    await copyText(text);
    showToast(`Copied ${text}`);
  }

  input.addEventListener('input', () => setQuery(input.value));
  clear.addEventListener('click', () => {
    setQuery('');
    input.focus();
  });
  chips.addEventListener('click', (event) => {
    const chip = (event.target as HTMLElement).closest<HTMLButtonElement>('.chip');
    if (!chip?.dataset.category) return;
    category = chip.dataset.category as Category | 'all';
    updateChips();
    renderResults();
  });
  root.querySelector<HTMLElement>('.keyboard-toggle')?.addEventListener('click', (event) => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>('.layout-btn');
    if (!button?.dataset.layout) return;
    layout = button.dataset.layout as KeyboardLayout;
    updateLayoutButtons();
    renderRandom();
    renderResults();
    void setKeyboardLayout(layout);
  });
  resultsEl.addEventListener('click', (event) => {
    const row = (event.target as HTMLElement).closest<HTMLElement>('.result');
    if (!row?.dataset.id) return;
    const shortcut = results.find((item) => item.id === row.dataset.id);
    if (shortcut) void copyShortcut(shortcut);
  });
  reroll.addEventListener('click', () => void chooseRandom(currentRandom?.id));
  randomCard.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('button')) return;
    if (currentRandom) void copyShortcut(currentRandom);
  });
  root.querySelector<HTMLButtonElement>('.expand-btn')?.addEventListener('click', async () => {
    const url = browser.runtime.getURL('/reference.html');
    try {
      await browser.tabs.create({ url });
    } catch {
      window.open(url, '_blank');
    }
    if (options.mode === 'popup') window.close();
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === '/' && document.activeElement !== input) {
      event.preventDefault();
      input.focus();
      input.select();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (activeIndex < results.length - 1) activeIndex += 1;
      updateActive();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (activeIndex > 0) activeIndex -= 1;
      updateActive();
    } else if (event.key === 'Enter') {
      const active = results[activeIndex];
      if (active) {
        event.preventDefault();
        void copyShortcut(active);
      }
    } else if (event.key === 'Escape') {
      if (query) {
        setQuery('');
      } else if (options.mode === 'popup') {
        window.close();
      }
    }
  });

  renderChips();
  updateLayoutButtons();
  renderResults();
  void (async () => {
    try {
      layout = await getKeyboardLayout();
    } catch {
      layout = 'mac';
    }
    updateLayoutButtons();
    renderResults();
    const previousId = await getLastRandomId();
    await chooseRandom(previousId);
  })();

  if (options.mode === 'popup') {
    requestAnimationFrame(() => input.focus());
  }
}
