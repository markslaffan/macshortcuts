import { describe, expect, it } from 'vitest';
import { isModifierKey, labelForKey } from '../src/lib/keyboard';

describe('keyboard labels', () => {
  it('keeps canonical Mac labels in Mac mode', () => {
    expect(labelForKey('⌘', 'mac')).toBe('⌘');
    expect(labelForKey('⌥', 'mac')).toBe('⌥');
    expect(labelForKey('fn', 'mac')).toBe('fn');
  });

  it('relabels keys for Windows keyboards', () => {
    expect(labelForKey('⌘', 'windows')).toBe('Win');
    expect(labelForKey('⌥', 'windows')).toBe('Alt');
    expect(labelForKey('⌃', 'windows')).toBe('Ctrl');
    expect(labelForKey('⌫', 'windows')).toBe('Backspace');
    expect(labelForKey('⏎', 'windows')).toBe('Enter');
    expect(labelForKey('⏻', 'windows')).toBe('Power');
    expect(labelForKey('⌥ ⇧ Brightness Up / Down', 'windows')).toBe(
      'Alt Shift Brightness Up / Down',
    );
    expect(labelForKey('fn ⌃ F3', 'windows')).toBe('Fn Ctrl F3');
  });

  it('detects modifier keys and compound modifier labels', () => {
    expect(isModifierKey('⌘')).toBe(true);
    expect(isModifierKey('⌘ / ⇧')).toBe(true);
    expect(isModifierKey('Click')).toBe(false);
  });
});
