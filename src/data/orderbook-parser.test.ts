import { describe, it, expect } from 'vitest';
import { parseL2Book } from './orderbook-parser.js';

describe('parseL2Book', () => {
  it('parses a valid l2Book message', () => {
    const raw = {
      channel: 'l2Book',
      data: {
        coin: 'BTC',
        time: 1700000000000,
        levels: [
          [{ px: '97100', sz: '1.5', n: 3 }],
          [{ px: '97150', sz: '2.1', n: 5 }],
        ],
      },
    };
    const result = parseL2Book(raw);
    expect(result).not.toBeNull();
    expect(result!.coin).toBe('BTC');
    expect(result!.time).toBe(1700000000000);
    expect(result!.bids).toHaveLength(1);
    expect(result!.bids[0]).toEqual({ price: 97100, size: 1.5, count: 3 });
    expect(result!.asks[0]).toEqual({ price: 97150, size: 2.1, count: 5 });
  });

  it('returns null for non-l2Book channel', () => {
    const raw = { channel: 'trades', data: {} };
    expect(parseL2Book(raw)).toBeNull();
  });

  it('returns null for missing channel', () => {
    expect(parseL2Book({})).toBeNull();
  });

  it('returns null for null input', () => {
    expect(parseL2Book(null)).toBeNull();
  });

  it('returns null if levels array is missing', () => {
    const raw = { channel: 'l2Book', data: { coin: 'BTC', time: 0 } };
    expect(parseL2Book(raw)).toBeNull();
  });

  it('returns null if levels has fewer than 2 entries', () => {
    const raw = { channel: 'l2Book', data: { coin: 'BTC', time: 0, levels: [[]] } };
    expect(parseL2Book(raw)).toBeNull();
  });

  it('handles empty bid and ask arrays', () => {
    const raw = {
      channel: 'l2Book',
      data: { coin: 'ETH', time: 123, levels: [[], []] },
    };
    const result = parseL2Book(raw);
    expect(result).not.toBeNull();
    expect(result!.bids).toHaveLength(0);
    expect(result!.asks).toHaveLength(0);
  });

  it('parses multiple levels correctly', () => {
    const raw = {
      channel: 'l2Book',
      data: {
        coin: 'SOL',
        time: 999,
        levels: [
          [
            { px: '100', sz: '10', n: 1 },
            { px: '99', sz: '5', n: 2 },
          ],
          [
            { px: '101', sz: '8', n: 3 },
          ],
        ],
      },
    };
    const result = parseL2Book(raw);
    expect(result!.bids).toHaveLength(2);
    expect(result!.bids[0].price).toBe(100);
    expect(result!.bids[1].size).toBe(5);
    expect(result!.asks).toHaveLength(1);
  });
});
