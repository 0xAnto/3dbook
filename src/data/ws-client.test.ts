import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { WsClient } from './ws-client.js';

// Mock WebSocket
class MockWebSocket {
  static CONNECTING = 0;
  static OPEN = 1;
  static CLOSING = 2;
  static CLOSED = 3;

  url: string;
  onopen: ((e: Event) => void) | null = null;
  onmessage: ((e: MessageEvent) => void) | null = null;
  onerror: ((e: Event) => void) | null = null;
  onclose: ((e: CloseEvent) => void) | null = null;
  readyState = 0;
  sentMessages: string[] = [];

  constructor(url: string) {
    this.url = url;
  }

  send(data: string) {
    this.sentMessages.push(data);
  }

  close() {
    this.readyState = 3;
    this.onclose?.(new CloseEvent('close'));
  }
}

describe('WsClient', () => {
  let OriginalWebSocket: typeof WebSocket;

  beforeEach(() => {
    OriginalWebSocket = globalThis.WebSocket;
    globalThis.WebSocket = MockWebSocket as unknown as typeof WebSocket;
    vi.useFakeTimers();
  });

  afterEach(() => {
    globalThis.WebSocket = OriginalWebSocket;
    vi.useRealTimers();
  });

  it('sends correct subscription message on connect', () => {
    const client = new WsClient({
      url: 'wss://test.com/ws',
      coin: 'BTC',
      onSnapshot: vi.fn(),
    });
    client.connect();

    const ws = (client as unknown as { ws: MockWebSocket }).ws;
    ws.onopen?.(new Event('open'));

    expect(ws.sentMessages).toHaveLength(1);
    const msg = JSON.parse(ws.sentMessages[0]);
    expect(msg.method).toBe('subscribe');
    expect(msg.subscription.type).toBe('l2Book');
    expect(msg.subscription.coin).toBe('BTC');
  });

  it('does not double-connect when connect() called twice', () => {
    const client = new WsClient({
      url: 'wss://test.com/ws',
      coin: 'BTC',
      onSnapshot: vi.fn(),
    });
    client.connect();
    const ws1 = (client as unknown as { ws: MockWebSocket }).ws;
    client.connect(); // should be no-op (double connect guard)
    const ws2 = (client as unknown as { ws: MockWebSocket }).ws;
    expect(ws1).toBe(ws2);
  });

  it('calls onSnapshot when valid l2Book message received', () => {
    const onSnapshot = vi.fn();
    const client = new WsClient({ url: 'wss://test.com/ws', coin: 'ETH', onSnapshot });
    client.connect();

    const ws = (client as unknown as { ws: MockWebSocket }).ws;
    ws.onopen?.(new Event('open'));

    const payload = {
      channel: 'l2Book',
      data: {
        coin: 'ETH', time: 123,
        levels: [[{ px: '100', sz: '1', n: 1 }], [{ px: '101', sz: '2', n: 1 }]],
      },
    };
    ws.onmessage?.(new MessageEvent('message', { data: JSON.stringify(payload) }));

    expect(onSnapshot).toHaveBeenCalledOnce();
    expect(onSnapshot.mock.calls[0][0].coin).toBe('ETH');
  });

  it('does not call onSnapshot for non-l2Book messages', () => {
    const onSnapshot = vi.fn();
    const client = new WsClient({ url: 'wss://test.com/ws', coin: 'BTC', onSnapshot });
    client.connect();

    const ws = (client as unknown as { ws: MockWebSocket }).ws;
    ws.onmessage?.(new MessageEvent('message', { data: JSON.stringify({ channel: 'trades' }) }));

    expect(onSnapshot).not.toHaveBeenCalled();
  });

  it('schedules reconnect on close', () => {
    const client = new WsClient({ url: 'wss://test.com/ws', coin: 'BTC', onSnapshot: vi.fn() });
    client.connect();

    const ws = (client as unknown as { ws: MockWebSocket }).ws;
    // Simulate close
    ws.onclose?.(new CloseEvent('close'));

    // Should schedule reconnect (but not yet reconnected)
    expect((client as unknown as { ws: MockWebSocket | null }).ws).toBeNull();

    // Advance timers to trigger reconnect
    vi.advanceTimersByTime(1100);
    expect((client as unknown as { ws: MockWebSocket | null }).ws).not.toBeNull();
  });

  it('does not reconnect after destroy', () => {
    const client = new WsClient({ url: 'wss://test.com/ws', coin: 'BTC', onSnapshot: vi.fn() });
    client.connect();
    client.destroy();

    // Advance past reconnect delay
    vi.advanceTimersByTime(5000);
    expect((client as unknown as { ws: MockWebSocket | null }).ws).toBeNull();
  });
});
