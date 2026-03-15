import { SceneManager } from './scene/scene-manager.js';
import { RowManager } from './scene/row-manager.js';
import { WsClient } from './data/ws-client.js';
import type { Book3DOptions, Book3DController, OrderSnapshot } from './types.js';

const DEFAULTS = {
  wsUrl: 'wss://api.hyperliquid.xyz/ws',
  coin: 'BTC',
  width: 800,
  height: 600,
  bidColor: '#00ff88',
  askColor: '#ff4444',
  maxRows: 60,
  maxLevels: 20,
  heightScale: 1.0,
  backgroundColor: '#111118',
} satisfies Required<Book3DOptions>;

export class BookWidget implements Book3DController {
  private scene: SceneManager;
  private rows: RowManager;
  private ws: WsClient;
  private paused = false;

  constructor(container: HTMLElement, options: Book3DOptions = {}) {
    const opts = { ...DEFAULTS, ...options };

    // Set up 3D scene
    this.scene = new SceneManager(container, {
      width: opts.width,
      height: opts.height,
      backgroundColor: opts.backgroundColor,
    });

    // Set up row manager
    this.rows = new RowManager(this.scene.gl, this.scene.scene, {
      bidColor: opts.bidColor,
      askColor: opts.askColor,
      heightScale: opts.heightScale,
      maxRows: opts.maxRows,
      maxLevels: opts.maxLevels,
    });

    // Set up WebSocket
    this.ws = new WsClient({
      url: opts.wsUrl,
      coin: opts.coin,
      onSnapshot: (snapshot: OrderSnapshot) => {
        if (!this.paused) {
          this.rows.addRow(snapshot);
        }
      },
    });

    // Start render loop (rows.update runs each frame)
    this.scene.start(() => {
      if (!this.paused) {
        this.rows.update(0.1);
      }
    });

    // Connect WebSocket
    this.ws.connect();
  }

  pause(): void {
    this.paused = true;
    this.scene.stop();
  }

  resume(): void {
    this.paused = false;
    this.scene.start(() => {
      if (!this.paused) {
        this.rows.update(0.1);
      }
    });
    this.ws.connect(); // reconnect if needed (guard in WsClient handles if already connected)
  }

  resetView(): void {
    this.scene.resetCamera();
  }

  destroy(): void {
    this.ws.destroy();
    this.scene.destroy();
    this.rows.clear();
  }
}
