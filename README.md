# 3DBook

A 3D orderbook visualization widget powered by WebGL (OGL). Connects to a Hyperliquid-style L2 orderbook WebSocket and renders bids/asks as 3D buildings scrolling through time.

## Installation

```bash
npm install 3dbook ogl
```

## Quick Start

```typescript
import { create3DBook } from '3dbook';

const book = create3DBook(document.getElementById('container'), {
  wsUrl: 'wss://api.hyperliquid.xyz/ws',
  coin: 'BTC',
  bidColor: '#00ff88',
  askColor: '#ff4444',
  maxRows: 60,
  maxLevels: 20,
  heightScale: 1.0,
  backgroundColor: '#111118',
});

// Control playback
book.pause();
book.resume();
book.destroy();
```

## Options

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `wsUrl` | `string` | `'wss://api.hyperliquid.xyz/ws'` | WebSocket endpoint |
| `coin` | `string` | `'BTC'` | Trading pair to visualize |
| `width` | `number` | `800` | Canvas width (px) |
| `height` | `number` | `600` | Canvas height (px) |
| `bidColor` | `string` | `'#00ff88'` | Bid blocks color (hex) |
| `askColor` | `string` | `'#ff4444'` | Ask blocks color (hex) |
| `maxRows` | `number` | `60` | Max historical snapshots to show |
| `maxLevels` | `number` | `20` | Price levels per side |
| `heightScale` | `number` | `1.0` | Block height multiplier |
| `backgroundColor` | `string` | `'#111118'` | Scene background color |

## Controller API

```typescript
book.pause();    // Stop animation and data updates
book.resume();   // Resume animation and reconnect WebSocket
book.destroy();  // Tear down everything (canvas, WebSocket, WebGL context)
```

## Scene

- Camera at position (0, 8, 12) looking toward (0, 0, -5)
- Orbit controls: rotate, zoom, pan
- New orderbook snapshots appear at front, history scrolls back
- Green blocks = bids (negative X), red blocks = asks (positive X)
- Best bid/ask closest to center

## Peer Dependencies

`ogl` is a peer dependency (~20KB gzipped). Install it alongside 3dbook:

```bash
npm install ogl
```

## Demo

```bash
git clone <repo>
cd 3dbook
npm install
npm run dev
```
