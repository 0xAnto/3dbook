import { Renderer, Camera, Transform, Orbit } from 'ogl';
import type { OGLRenderingContext } from 'ogl';
import { vertexShader, fragmentShader } from './shaders.js';

// Re-export shaders so they are available to consumers of this module
export { vertexShader, fragmentShader };

export interface SceneManagerOptions {
  width: number;
  height: number;
  backgroundColor: string;
}

export class SceneManager {
  renderer: Renderer;
  gl: OGLRenderingContext;
  scene: Transform;
  camera: Camera;
  private orbit: Orbit;
  private rafId: number | null = null;
  private resizeObserver: ResizeObserver;
  private container: HTMLElement;

  constructor(container: HTMLElement, options: SceneManagerOptions) {
    this.container = container;

    // Create renderer
    this.renderer = new Renderer({ dpr: Math.min(window.devicePixelRatio, 2) });
    this.gl = this.renderer.gl;
    const [r, g, b] = this.hexToRGB(options.backgroundColor);
    this.gl.clearColor(r, g, b, 1);
    container.appendChild(this.renderer.gl.canvas);

    // Set initial size
    this.renderer.setSize(options.width, options.height);

    // Camera - perspective, fov 45, position (0, 8, 12), lookAt (0, 0, -5)
    this.camera = new Camera(this.gl, { fov: 45 });
    this.camera.position.set(0, 8, 12);
    this.camera.lookAt([0, 0, -5]);

    // Scene root
    this.scene = new Transform();

    // Orbit controls - element is the canvas
    this.orbit = new Orbit(this.camera, { element: this.renderer.gl.canvas as HTMLElement });

    // Responsive resize
    this.resizeObserver = new ResizeObserver(() => {
      const rect = container.getBoundingClientRect();
      this.renderer.setSize(rect.width, rect.height);
      this.camera.perspective({ aspect: rect.width / rect.height });
    });
    this.resizeObserver.observe(container);
  }

  private hexToRGB(hex: string): [number, number, number] {
    const r = parseInt(hex.slice(1, 3), 16) / 255;
    const g = parseInt(hex.slice(3, 5), 16) / 255;
    const b = parseInt(hex.slice(5, 7), 16) / 255;
    return [r, g, b];
  }

  start(onFrame?: () => void): void {
    const loop = () => {
      this.rafId = requestAnimationFrame(loop);
      this.orbit.update();
      onFrame?.();
      this.renderer.render({ scene: this.scene, camera: this.camera });
    };
    loop();
  }

  stop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  destroy(): void {
    this.stop();
    this.resizeObserver.disconnect();
    this.renderer.gl.canvas.remove();
    // Lose WebGL context
    const ext = this.gl.getExtension('WEBGL_lose_context');
    ext?.loseContext();
  }
}
