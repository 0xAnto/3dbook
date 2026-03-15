export interface OrderLevel {
  price: number;
  size: number;
  count: number;
}

export interface OrderSnapshot {
  coin: string;
  time: number;
  bids: OrderLevel[];
  asks: OrderLevel[];
}

export interface Book3DOptions {
  wsUrl?: string;           // default 'wss://api.hyperliquid.xyz/ws'
  coin?: string;            // default 'BTC'
  width?: number;           // default 800
  height?: number;          // default 600
  bidColor?: string;        // default '#00ff88'
  askColor?: string;        // default '#ff4444'
  maxRows?: number;         // default 60
  maxLevels?: number;       // default 20
  heightScale?: number;     // default 1.0
  backgroundColor?: string; // default '#111118'
}

export interface Book3DController {
  pause(): void;
  resume(): void;
  destroy(): void;
  resetView(): void;
}
