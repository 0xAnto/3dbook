import { Plane, Program, Mesh, Vec3, Transform } from 'ogl';
import type { OGLRenderingContext } from 'ogl';
import { highwayVertexShader, highwayFragmentShader } from './shaders.js';

const HIGHWAY_WIDTH = 0.18;  // slightly narrower than CENTER_GAP (0.2) to avoid z-fighting with blocks

export interface HighwayManagerOptions {
  maxRows: number;
  rowSpacing: number;  // should match ROW_SPACING from row-manager (0.5)
}

export class HighwayManager {
  private mesh: Mesh;
  private program: Program;

  constructor(gl: OGLRenderingContext, scene: Transform, options: HighwayManagerOptions) {
    const length = options.maxRows * options.rowSpacing + 4; // extend a bit past max rows

    // OGL Plane is in XY by default; we rotate it flat (into XZ)
    // width = along X (CENTER_GAP direction), height = along Z after rotation
    const geometry = new Plane(gl, { width: HIGHWAY_WIDTH, height: length });

    this.program = new Program(gl, {
      vertex: highwayVertexShader,
      fragment: highwayFragmentShader,
      uniforms: {
        uTime:  { value: 0 },
        uColor: { value: new Vec3(0.5, 0.75, 1.0) }, // soft blue-white
      },
      transparent: true,
      depthWrite: false,
    });

    this.mesh = new Mesh(gl, { geometry, program: this.program });
    this.mesh.rotation.x = -Math.PI / 2; // lay flat
    this.mesh.position.set(0, 0.005, -(length / 2)); // centred along Z, just above ground
    this.mesh.setParent(scene);
  }

  /** Call every frame to advance the dash animation */
  update(): void {
    this.program.uniforms['uTime'].value = performance.now() / 1000;
  }

  /** Remove from scene */
  destroy(): void {
    this.mesh.setParent(null);
  }
}
