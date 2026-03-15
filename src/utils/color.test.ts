import { describe, it, expect } from 'vitest';
import { hexToRgb } from './color.js';

describe('hexToRgb', () => {
  it('converts black (#000000) to [0, 0, 0]', () => {
    expect(hexToRgb('#000000')).toEqual([0, 0, 0]);
  });

  it('converts white (#ffffff) to [1, 1, 1]', () => {
    const [r, g, b] = hexToRgb('#ffffff');
    expect(r).toBeCloseTo(1);
    expect(g).toBeCloseTo(1);
    expect(b).toBeCloseTo(1);
  });

  it('converts #00ff88 correctly', () => {
    const [r, g, b] = hexToRgb('#00ff88');
    expect(r).toBe(0);
    expect(g).toBeCloseTo(1);
    expect(b).toBeCloseTo(136 / 255);
  });

  it('converts #ff4444 correctly', () => {
    const [r, g, b] = hexToRgb('#ff4444');
    expect(r).toBeCloseTo(1);
    expect(g).toBeCloseTo(68 / 255);
    expect(b).toBeCloseTo(68 / 255);
  });

  it('returns a tuple of 3 numbers', () => {
    const result = hexToRgb('#112233');
    expect(result).toHaveLength(3);
    result.forEach(v => expect(typeof v).toBe('number'));
  });
});
