export type KeyboardLayout = 'mac' | 'windows';

export type Category =
  | 'common'
  | 'finder'
  | 'system'
  | 'screenshots-siri'
  | 'text'
  | 'session'
  | 'accessibility'
  | 'symbols';

export interface Shortcut {
  id: string;
  action: string;
  keys: string[];
  category: Category;
  description: string;
  /** Where the shortcut applies, such as Finder, Text fields, or System-wide. */
  context: string;
  keywords?: string[];
  /** Alternate key combination shown as a small hint. */
  also?: string;
  /** First macOS version where this shortcut or behavior is available. */
  since?: '26' | '27';
  notes?: string;
  /** Source URLs supporting this shortcut or behavior. */
  sources?: string[];
}

export interface CategoryInfo {
  id: Category;
  label: string;
}

export interface ShortcutData {
  meta: {
    macOS: string;
    source: string;
    published: string;
    note: string;
    sources?: string[];
  };
  categories: CategoryInfo[];
  shortcuts: Shortcut[];
}
