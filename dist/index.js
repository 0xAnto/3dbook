// src/scene/scene-manager.ts
import { Renderer, Camera, Transform, Orbit, Plane, Program, Mesh, Vec3 } from "ogl";

// src/scene/shaders.ts
var vertexShader = (
  /* glsl */
  `
  attribute vec3 position;
  attribute vec3 normal;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;
  uniform mat3 normalMatrix;

  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vPosition = mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`
);
var fragmentShader = (
  /* glsl */
  `
  precision highp float;

  uniform vec3 uColor;
  uniform vec3 uLightDir1;
  uniform vec3 uLightDir2;
  uniform vec3 uAmbient;

  varying vec3 vNormal;
  varying vec3 vPosition;

  void main() {
    vec3 normal = normalize(vNormal);

    // Two directional lights + ambient
    float diff1 = max(dot(normal, normalize(uLightDir1)), 0.0);
    float diff2 = max(dot(normal, normalize(uLightDir2)), 0.0);

    // Subtle AO: darken based on how much normal faces down
    float ao = 0.5 + 0.5 * vNormal.y;  // 0.5 when facing down, 1.0 when facing up
    vec3 color = uColor * (uAmbient + diff1 * 0.8 + diff2 * 0.4) * ao;
    gl_FragColor = vec4(color, 1.0);
  }
`
);
var groundVertexShader = (
  /* glsl */
  `
  attribute vec3 position;

  uniform mat4 modelViewMatrix;
  uniform mat4 projectionMatrix;

  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
);
var groundFragmentShader = (
  /* glsl */
  `
  precision highp float;

  uniform vec3 uColor;
  uniform float uOpacity;

  void main() {
    gl_FragColor = vec4(uColor, uOpacity);
  }
`
);

// src/utils/color.ts
function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return [r, g, b];
}

// src/scene/scene-manager.ts
var SceneManager = class {
  constructor(container, options) {
    this.rafId = null;
    this.container = container;
    this.renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio, 2) });
    this.gl = this.renderer.gl;
    const [r, g, b] = hexToRgb(options.backgroundColor);
    this.gl.clearColor(r, g, b, 1);
    container.appendChild(this.renderer.gl.canvas);
    this.renderer.setSize(options.width, options.height);
    this.camera = new Camera(this.gl, { fov: 45 });
    this.camera.position.set(0, 8, 12);
    this.camera.lookAt([0, 0, -5]);
    this.scene = new Transform();
    this.orbit = new Orbit(this.camera, {
      element: this.renderer.gl.canvas,
      enablePan: false,
      minPolarAngle: 0.15,
      // near overhead
      maxPolarAngle: Math.PI / 2 - 0.05
      // just above horizontal, can't go below ground
    });
    this.resizeObserver = new ResizeObserver(() => {
      const rect = container.getBoundingClientRect();
      this.renderer.setSize(rect.width, rect.height);
      this.camera.perspective({ aspect: rect.width / rect.height });
    });
    this.resizeObserver.observe(container);
    this.addGroundPlane();
  }
  addGroundPlane() {
    const geometry = new Plane(this.gl, { width: 40, height: 60 });
    const program = new Program(this.gl, {
      vertex: groundVertexShader,
      fragment: groundFragmentShader,
      uniforms: {
        uColor: { value: new Vec3(0.1, 0.1, 0.15) },
        uOpacity: { value: 0.8 }
      },
      transparent: true,
      depthWrite: false
    });
    const ground = new Mesh(this.gl, { geometry, program });
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.01;
    ground.setParent(this.scene);
  }
  start(onFrame) {
    this.stop();
    const loop = () => {
      this.rafId = requestAnimationFrame(loop);
      this.orbit.update();
      onFrame?.();
      this.renderer.render({ scene: this.scene, camera: this.camera });
    };
    loop();
  }
  stop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
  resetCamera() {
    this.camera.position.set(0, 8, 12);
    this.camera.lookAt([0, 0, -5]);
    if ("target" in this.orbit) {
      this.orbit.target.set(0, 0, -5);
    }
  }
  destroy() {
    this.stop();
    this.resizeObserver.disconnect();
    this.renderer.gl.canvas.remove();
    const ext = this.gl.getExtension("WEBGL_lose_context");
    ext?.loseContext();
  }
};

// src/scene/block-builder.ts
import { Transform as Transform2, Mesh as Mesh2, Box, Program as Program2, Vec3 as Vec32 } from "ogl";
var BLOCK_WIDTH = 0.4;
var BLOCK_GAP = 0.05;
var BLOCK_DEPTH = 0.35;
var CENTER_GAP = 0.2;
var BlockBuilder = class {
  constructor(gl, options) {
    this.gl = gl;
    this.sharedGeometry = new Box(gl, { width: 1, height: 1, depth: 1 });
    const bidColor = hexToRgb(options.bidColor);
    const askColor = hexToRgb(options.askColor);
    this.bidProgram = new Program2(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uColor: { value: new Vec32(...bidColor) },
        uLightDir1: { value: new Vec32(1, 2, 3) },
        uLightDir2: { value: new Vec32(-1, 1, -1) },
        uAmbient: { value: new Vec32(0.3, 0.3, 0.3) }
      }
    });
    this.askProgram = new Program2(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uColor: { value: new Vec32(...askColor) },
        uLightDir1: { value: new Vec32(1, 2, 3) },
        uLightDir2: { value: new Vec32(-1, 1, -1) },
        uAmbient: { value: new Vec32(0.3, 0.3, 0.3) }
      }
    });
  }
  /**
   * Build one row of blocks from bids and asks.
   * Bids go in negative X direction (B0 nearest center, Bn farthest).
   * Asks go in positive X direction (A0 nearest center, An farthest).
   *
   * @param pooledMeshes - Optional pool of reusable meshes. Meshes returned from the pool
   *   must have been detached from their previous parent before being returned (RowManager is
   *   responsible for detaching before pooling).
   */
  buildRow(bids, asks, heightScale, maxLevels, zPosition = 0, pooledMeshes) {
    const group = new Transform2();
    group.position.z = zPosition;
    const meshes = [];
    const targetHeights = [];
    const step = BLOCK_WIDTH + BLOCK_GAP;
    const MAX_DISPLAY_HEIGHT = 4;
    const allLevels = [
      ...bids.slice(0, maxLevels),
      ...asks.slice(0, maxLevels)
    ];
    const maxValue = Math.max(...allLevels.map((l) => l.size * l.price), 1e-6);
    const bidLevels = bids.slice(0, maxLevels);
    bidLevels.forEach((level, i) => {
      const value = level.size * level.price;
      const height = Math.max(value / maxValue * MAX_DISPLAY_HEIGHT * heightScale, 0.05);
      const mesh = pooledMeshes?.pop() ?? new Mesh2(this.gl, {
        geometry: this.sharedGeometry,
        program: this.bidProgram
      });
      const x = -(CENTER_GAP / 2 + BLOCK_WIDTH / 2 + i * step);
      mesh.scale.set(BLOCK_WIDTH, height, BLOCK_DEPTH);
      mesh.position.set(x, height / 2, 0);
      mesh.program = this.bidProgram;
      mesh.setParent(group);
      meshes.push(mesh);
      targetHeights.push(height);
    });
    const askLevels = asks.slice(0, maxLevels);
    askLevels.forEach((level, i) => {
      const value = level.size * level.price;
      const height = Math.max(value / maxValue * MAX_DISPLAY_HEIGHT * heightScale, 0.05);
      const mesh = pooledMeshes?.pop() ?? new Mesh2(this.gl, {
        geometry: this.sharedGeometry,
        program: this.askProgram
      });
      const x = CENTER_GAP / 2 + BLOCK_WIDTH / 2 + i * step;
      mesh.scale.set(BLOCK_WIDTH, height, BLOCK_DEPTH);
      mesh.position.set(x, height / 2, 0);
      mesh.program = this.askProgram;
      mesh.setParent(group);
      meshes.push(mesh);
      targetHeights.push(height);
    });
    return { group, meshes, targetHeights };
  }
};

// src/utils/pool.ts
var MeshPool = class {
  constructor() {
    this.available = [];
  }
  /** Return a mesh from the pool, or undefined if pool is empty */
  acquire() {
    return this.available.pop();
  }
  /** Return a mesh to the pool (caller must detach from scene first) */
  release(mesh) {
    this.available.push(mesh);
  }
  /** Release many meshes at once */
  releaseAll(meshes) {
    for (const mesh of meshes) {
      this.available.push(mesh);
    }
  }
  get size() {
    return this.available.length;
  }
};

// src/scene/row-manager.ts
var ROW_SPACING = 0.5;
var RowManager = class {
  constructor(gl, scene, options) {
    this.rows = [];
    this.scene = scene;
    this.maxRows = options.maxRows;
    this.heightScale = options.heightScale;
    this.maxLevels = options.maxLevels;
    this.pool = new MeshPool();
    this.builder = new BlockBuilder(gl, options);
  }
  /**
   * Add a new snapshot row at the front (Z=0).
   * Existing rows shift back by ROW_SPACING.
   * Excess rows are recycled.
   */
  addRow(snapshot) {
    if (!snapshot.bids.length && !snapshot.asks.length) return;
    for (const row of this.rows) {
      row.targetZ -= ROW_SPACING;
    }
    const pooledMeshes = [];
    const needed = this.maxLevels * 2;
    for (let i = 0; i < needed; i++) {
      const m = this.pool.acquire();
      if (m) pooledMeshes.push(m);
      else break;
    }
    const { group, meshes, targetHeights } = this.builder.buildRow(
      snapshot.bids,
      snapshot.asks,
      this.heightScale,
      this.maxLevels,
      0,
      // starts at Z=0
      pooledMeshes
    );
    group.setParent(this.scene);
    for (let i = 0; i < meshes.length; i++) {
      meshes[i].scale.y = 1e-3;
      meshes[i].position.y = 0;
    }
    this.rows.unshift({ snapshot, group, meshes, targetZ: 0, targetHeights, birthTime: Date.now() });
    while (this.rows.length > this.maxRows) {
      this.removeOldestRow();
    }
  }
  /**
   * Call each frame to lerp rows toward their target Z positions.
   * @param alpha - lerp factor (0.1 = smooth, 1.0 = instant)
   */
  update(alpha = 0.1) {
    const GROW_DURATION = 350;
    const now = Date.now();
    for (const row of this.rows) {
      row.group.position.z += (row.targetZ - row.group.position.z) * alpha;
      const age = now - row.birthTime;
      if (age < GROW_DURATION) {
        const t = Math.min(age / GROW_DURATION, 1);
        const eased = 1 - Math.pow(1 - t, 3);
        for (let i = 0; i < row.meshes.length; i++) {
          const targetH = row.targetHeights[i];
          row.meshes[i].scale.y = Math.max(targetH * eased, 1e-3);
          row.meshes[i].position.y = targetH * eased / 2;
        }
      }
    }
  }
  removeOldestRow() {
    const oldest = this.rows.pop();
    if (!oldest) return;
    for (const mesh of oldest.meshes) {
      mesh.setParent(null);
    }
    this.pool.releaseAll(oldest.meshes);
    oldest.group.setParent(null);
  }
  /** Remove all rows and clear pool */
  clear() {
    while (this.rows.length > 0) {
      this.removeOldestRow();
    }
  }
  get rowCount() {
    return this.rows.length;
  }
};

// src/data/orderbook-parser.ts
function parseLevel(raw) {
  return {
    price: parseFloat(raw.px),
    size: parseFloat(raw.sz),
    count: raw.n
  };
}
function parseL2Book(raw) {
  try {
    const msg = raw;
    if (msg?.channel !== "l2Book") return null;
    const data = msg?.data;
    if (!data?.levels || !Array.isArray(data.levels) || data.levels.length < 2) return null;
    return {
      coin: data.coin,
      time: data.time,
      bids: (data.levels[0] ?? []).map(parseLevel),
      asks: (data.levels[1] ?? []).map(parseLevel)
    };
  } catch {
    return null;
  }
}

// src/data/ws-client.ts
var BASE_DELAY = 1e3;
var MAX_DELAY = 3e4;
var WsClient = class {
  constructor(options) {
    this.ws = null;
    this.reconnectDelay = BASE_DELAY;
    this.reconnectTimer = null;
    this.destroyed = false;
    this.options = options;
  }
  connect() {
    if (this.destroyed || this.ws !== null) return;
    this.ws = new WebSocket(this.options.url);
    this.ws.onopen = () => {
      if (this.reconnectTimer !== null) {
        clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.reconnectDelay = BASE_DELAY;
      this.subscribe();
    };
    this.ws.onmessage = (event) => {
      let parsed;
      try {
        parsed = JSON.parse(event.data);
      } catch {
        return;
      }
      const snapshot = parseL2Book(parsed);
      if (snapshot) {
        this.options.onSnapshot(snapshot);
      }
    };
    this.ws.onerror = (err) => {
      this.options.onError?.(err);
    };
    this.ws.onclose = () => {
      this.ws = null;
      if (this.destroyed) return;
      this.scheduleReconnect();
    };
  }
  subscribe() {
    const msg = JSON.stringify({
      method: "subscribe",
      subscription: { type: "l2Book", coin: this.options.coin }
    });
    this.ws?.send(msg);
  }
  scheduleReconnect() {
    this.reconnectTimer = setTimeout(() => {
      this.reconnectDelay = Math.min(this.reconnectDelay * 2, MAX_DELAY);
      this.connect();
    }, this.reconnectDelay);
  }
  destroy() {
    this.destroyed = true;
    if (this.reconnectTimer !== null) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.onclose = null;
      this.ws.close();
      this.ws = null;
    }
  }
};

// src/book-widget.ts
var DEFAULTS = {
  wsUrl: "wss://api.hyperliquid.xyz/ws",
  coin: "BTC",
  width: 800,
  height: 600,
  bidColor: "#00ff88",
  askColor: "#ff4444",
  maxRows: 60,
  maxLevels: 20,
  heightScale: 1,
  backgroundColor: "#111118"
};
var BookWidget = class {
  constructor(container, options = {}) {
    this.paused = false;
    const opts = { ...DEFAULTS, ...options };
    this.scene = new SceneManager(container, {
      width: opts.width,
      height: opts.height,
      backgroundColor: opts.backgroundColor
    });
    this.rows = new RowManager(this.scene.gl, this.scene.scene, {
      bidColor: opts.bidColor,
      askColor: opts.askColor,
      heightScale: opts.heightScale,
      maxRows: opts.maxRows,
      maxLevels: opts.maxLevels
    });
    this.ws = new WsClient({
      url: opts.wsUrl,
      coin: opts.coin,
      onSnapshot: (snapshot) => {
        if (!this.paused) {
          this.rows.addRow(snapshot);
        }
      }
    });
    this.scene.start(() => {
      if (!this.paused) {
        this.rows.update(0.1);
      }
    });
    this.ws.connect();
  }
  pause() {
    this.paused = true;
    this.scene.stop();
  }
  resume() {
    this.paused = false;
    this.scene.start(() => {
      if (!this.paused) {
        this.rows.update(0.1);
      }
    });
    this.ws.connect();
  }
  resetView() {
    this.scene.resetCamera();
  }
  destroy() {
    this.ws.destroy();
    this.scene.destroy();
    this.rows.clear();
  }
};

// src/index.ts
function create3DBook(container, options = {}) {
  return new BookWidget(container, options);
}
export {
  create3DBook
};
//# sourceMappingURL=index.js.map