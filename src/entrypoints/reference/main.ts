import data from '../../data/shortcuts.json';
import { mountApp } from '../../lib/ui';
import type { ShortcutData } from '../../types';
import '../../styles/app.css';

const query = new URLSearchParams(location.search).get('q') ?? '';
const root = document.querySelector<HTMLElement>('#app');
if (root) mountApp(root, data as ShortcutData, { mode: 'reference', initialQuery: query });
