import { parseL2Book } from './orderbook-parser.js';
import type { OrderSnapshot } from '../types.js';

export interface WsClientOptions {
  url: string;
  coin: string;
  onSnapshot: (snapshot: OrderSnapshot) => void;
  onError?: (err: Event) => void;
}

const BASE_DELAY = 1000;    // ms
const MAX_DELAY = 30_000;   // ms

export class WsClient {
  private ws: WebSocket | null = null;
  private options: WsClientOptions;
  private reconnectDelay = BASE_DELAY;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private destroyed = false;

  constructor(options: WsClientOptions) {
    this.options = options;
  }

  connect(): void {
    if (this.destroyed || this.ws !== null) return;
    this.ws = new WebSocket(this.options.url);

    this.ws.onopen = () => {
      if (this.reconnectTimer !== null) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.reconnectDelay = BASE_DELAY; // reset on successful connect
      this.subscribe();
    };

    this.ws.onmessage = (event: MessageEvent) => {
      let parsed: unknown;
      try {
        parsed = JSON.parse(event.data as string);
      } catch {
        return;
      }
      const snapshot = parseL2Book(parsed);
      if (snapshot) {
        this.options.onSnapshot(snapshot);
      }
    };

    this.ws.onerror = (err: Event) => {
      this.options.onError?.(err);
    };

    this.ws.onclose = () => {
      this.ws = null;  // clear reference so connect() can create a new one
      if (this.destroyed) return;
      this.scheduleReconnect();
    };
  }

  private subscribe(): void {
    const msg = JSON.stringify({
      method: 'subscribe',
      subscription: { type: 'l2Book', coin: this.options.coin },
    });
    this.ws?.send(msg);
  }

  private scheduleReconnect(): void {
    this.reconnectTimer = setTimeout(() => {
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, MAX_DELAY);
      this.connect();
    }, this.reconnectDelay);
  }

  destroy(): void {
    this.destroyed = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null; // prevent reconnect on intentional close
      this.ws.close();
      this.ws = null;
    }
  }
}
