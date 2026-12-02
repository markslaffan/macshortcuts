import { defineConfig } from 'wxt';

export default defineConfig({
  srcDir: 'src',
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: 'Mac Keys — macOS 27 Shortcut Guide',
    short_name: 'Mac Keys',
    description:
      'Search macOS 27 keyboard shortcuts instantly, with a random shortcut every time you open the popup.',
    version: '1.1.0',
    permissions: ['storage', 'clipboardWrite'],
    icons: {
      16: 'icons/icon-16.png',
      32: 'icons/icon-32.png',
      48: 'icons/icon-48.png',
      128: 'icons/icon-128.png',
    },
    action: {
      default_title: 'macOS 27 Keyboard Shortcuts',
      default_icon: {
        16: 'icons/icon-16.png',
        32: 'icons/icon-32.png',
        48: 'icons/icon-48.png',
        128: 'icons/icon-128.png',
      },
    },
    ...(browser === 'firefox'
      ? {
          browser_specific_settings: {
            gecko: {
              id: 'mac-keys@marklaffan.dev',
              strict_min_version: '128.0',
              data_collection_permissions: { required: ['none'], optional: [] },
            },
          },
        }
      : {}),
  }),
});
