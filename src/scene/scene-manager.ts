import { Renderer, Camera, Transform, Orbit, Plane, Program, Mesh, Vec3 } from 'ogl';
import type { OGLRenderingContext } from 'ogl';
import { vertexShader, fragmentShader, groundVertexShader, groundFragmentShader } from './shaders.js';
import { hexToRgb } from '../utils/color.js';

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
    const [r, g, b] = hexToRgb(options.backgroundColor);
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
    this.orbit = new Orbit(this.camera, {
      element: this.renderer.gl.canvas as HTMLElement,
      enablePan: false,
      minPolarAngle: 0.15,               // near overhead
      maxPolarAngle: Math.PI / 2 - 0.05, // just above horizontal, can't go below ground
    });

    // Responsive resize
    this.resizeObserver = new ResizeObserver(() => {
      const rect = container.getBoundingClientRect();
      this.renderer.setSize(rect.width, rect.height);
      this.camera.perspective({ aspect: rect.width / rect.height });
    });
    this.resizeObserver.observe(container);

    this.addGroundPlane();
  }

  private addGroundPlane(): void {
    const geometry = new Plane(this.gl, { width: 40, height: 60 });
    const program = new Program(this.gl, {
      vertex: groundVertexShader,
      fragment: groundFragmentShader,
      uniforms: {
        uColor: { value: new Vec3(0.1, 0.1, 0.15) },
        uOpacity: { value: 0.8 },
      },
      transparent: true,
      depthWrite: false,
    });
    const ground = new Mesh(this.gl, { geometry, program });
    ground.rotation.x = -Math.PI / 2; // rotate flat (Plane is vertical by default)
    ground.position.y = -0.01; // just below Y=0 to prevent z-fighting
    ground.setParent(this.scene);
  }

  start(onFrame?: () => void): void {
    this.stop(); // prevent double rAF loop if start() called while already running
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

  resetCamera(): void {
    this.orbit.target.set(0, 0, -5);
    this.camera.position.set(0, 8, 12);
    // forcePosition() recomputes Orbit's internal spherical state from the
    // current camera position, so orbit.update() won't override the reset.
    (this.orbit as unknown as { forcePosition: () => void }).forcePosition();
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
