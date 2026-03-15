import type { OrderSnapshot, OrderLevel } from '../types.js';

interface HyperliquidLevel {
  px: string;
  sz: string;
  n: number;
}

interface HyperliquidL2Book {
  channel: string;
  data: {
    coin: string;
    time: number;
    levels: [HyperliquidLevel[], HyperliquidLevel[]];
  };
}

function parseLevel(raw: HyperliquidLevel): OrderLevel {
  return {
    price: parseFloat(raw.px),
    size: parseFloat(raw.sz),
    count: raw.n,
  };
}

/**
 * Parse a raw Hyperliquid l2Book WebSocket message.
 * Returns null if the message is not a valid l2Book snapshot.
 */
export function parseL2Book(raw: unknown): OrderSnapshot | null {
  try {
    const msg = raw as HyperliquidL2Book;
    if (msg?.channel !== 'l2Book') return null;
    const data = msg?.data;
    if (!data?.levels || !Array.isArray(data.levels) || data.levels.length < 2) return null;

    return {
      coin: data.coin,
      time: data.time,
      bids: (data.levels[0] ?? []).map(parseLevel),
      asks: (data.levels[1] ?? []).map(parseLevel),
    };
  } catch {
    return null;
  }
}
