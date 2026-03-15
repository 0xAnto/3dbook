import { Transform, Mesh, Box, Program, Vec3 } from 'ogl';
import { vertexShader, fragmentShader } from './shaders.js';
import { hexToRgb } from '../utils/color.js';
import type { OGLRenderingContext } from 'ogl';
import type { OrderLevel } from '../types.js';

// Layout constants
const BLOCK_WIDTH = 0.4;    // X width of each block
const BLOCK_GAP = 0.05;     // gap between blocks
const BLOCK_DEPTH = 0.35;   // Z depth of each block
const CENTER_GAP = 0.2;     // gap between bids and asks at center

export interface RowMeshes {
  group: Transform;          // parent transform for the whole row
  meshes: Mesh[];            // all individual block meshes
  targetHeights: number[];   // final scale.y for each mesh
}

export interface BlockBuilderOptions {
  bidColor: string;   // e.g. '#00ff88'
  askColor: string;   // e.g. '#ff4444'
  heightScale: number;
  maxLevels: number;
}

export class BlockBuilder {
  private gl: OGLRenderingContext;
  private sharedGeometry: Box;
  private bidProgram: Program;
  private askProgram: Program;

  constructor(gl: OGLRenderingContext, options: BlockBuilderOptions) {
    this.gl = gl;

    // Shared geometry - all blocks reuse the same Box geometry
    this.sharedGeometry = new Box(gl, { width: 1, height: 1, depth: 1 });

    // One program per color (bid/ask)
    const bidColor = hexToRgb(options.bidColor);
    const askColor = hexToRgb(options.askColor);

    this.bidProgram = new Program(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uColor: { value: new Vec3(...bidColor) },
        uLightDir1: { value: new Vec3(1, 2, 3) },
        uLightDir2: { value: new Vec3(-1, 1, -1) },
        uAmbient: { value: new Vec3(0.3, 0.3, 0.3) },
      },
    });

    this.askProgram = new Program(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uColor: { value: new Vec3(...askColor) },
        uLightDir1: { value: new Vec3(1, 2, 3) },
        uLightDir2: { value: new Vec3(-1, 1, -1) },
        uAmbient: { value: new Vec3(0.3, 0.3, 0.3) },
      },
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
  buildRow(
    bids: OrderLevel[],
    asks: OrderLevel[],
    heightScale: number,
    maxLevels: number,
    zPosition: number = 0,
    pooledMeshes?: Mesh[],
  ): RowMeshes {
    const group = new Transform();
    group.position.z = zPosition;

    const meshes: Mesh[] = [];
    const targetHeights: number[] = [];

    const step = BLOCK_WIDTH + BLOCK_GAP;

    // Compute max order value across all visible levels for normalization
    const MAX_DISPLAY_HEIGHT = 4; // world units
    const allLevels = [
      ...bids.slice(0, maxLevels),
      ...asks.slice(0, maxLevels),
    ];
    const maxValue = Math.max(...allLevels.map(l => l.size * l.price), 1e-6);

    // Build bid blocks (negative X side)
    const bidLevels = bids.slice(0, maxLevels);
    bidLevels.forEach((level, i) => {
      const value = level.size * level.price;
      const height = Math.max((value / maxValue) * MAX_DISPLAY_HEIGHT * heightScale, 0.05);
      const mesh = pooledMeshes?.pop() ?? new Mesh(this.gl, {
        geometry: this.sharedGeometry,
        program: this.bidProgram,
      });
      // Position: B0 at x=-(CENTER_GAP/2 + BLOCK_WIDTH/2), going more negative
      const x = -(CENTER_GAP / 2 + BLOCK_WIDTH / 2 + i * step);
      mesh.scale.set(BLOCK_WIDTH, height, BLOCK_DEPTH);
      mesh.position.set(x, height / 2, 0);
      // Reassign program: when creating a new mesh, this is redundant, but when reusing
      // a pooled mesh that may have a different program, this ensures the correct color is used.
      mesh.program = this.bidProgram;
      mesh.setParent(group);
      meshes.push(mesh);
      targetHeights.push(height);
    });

    // Build ask blocks (positive X side)
    const askLevels = asks.slice(0, maxLevels);
    askLevels.forEach((level, i) => {
      const value = level.size * level.price;
      const height = Math.max((value / maxValue) * MAX_DISPLAY_HEIGHT * heightScale, 0.05);
      const mesh = pooledMeshes?.pop() ?? new Mesh(this.gl, {
        geometry: this.sharedGeometry,
        program: this.askProgram,
      });
      const x = CENTER_GAP / 2 + BLOCK_WIDTH / 2 + i * step;
      mesh.scale.set(BLOCK_WIDTH, height, BLOCK_DEPTH);
      mesh.position.set(x, height / 2, 0);
      // Reassign program: when creating a new mesh, this is redundant, but when reusing
      // a pooled mesh that may have a different program, this ensures the correct color is used.
      mesh.program = this.askProgram;
      mesh.setParent(group);
      meshes.push(mesh);
      targetHeights.push(height);
    });

    return { group, meshes, targetHeights };
  }
}
