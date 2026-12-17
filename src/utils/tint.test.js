import { describe, it, expect } from 'vitest';
import { tint } from './tint';

describe('tint', () => {
  it('turns a hex color into rgba', () => {
    expect(tint('#dc2626', 0.14)).toBe('rgba(220, 38, 38, 0.14)');
    expect(tint('#00ff0a', 1)).toBe('rgba(0, 255, 10, 1)');
  });
});
