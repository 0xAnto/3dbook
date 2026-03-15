import { Transform } from 'ogl';
import type { OGLRenderingContext, Mesh } from 'ogl';
import type { OrderSnapshot } from '../types.js';
import { BlockBuilder, type BlockBuilderOptions } from './block-builder.js';
import { MeshPool } from '../utils/pool.js';

const ROW_SPACING = 0.5;  // Z distance between rows

export interface RowManagerOptions extends BlockBuilderOptions {
  maxRows: number;
}

interface RowEntry {
  snapshot: OrderSnapshot;
  group: Transform;
  meshes: Mesh[];
  targetZ: number;
}

export class RowManager {
  private rows: RowEntry[] = [];
  private pool: MeshPool;
  private builder: BlockBuilder;
  private scene: Transform;
  private maxRows: number;
  private heightScale: number;
  private maxLevels: number;

  constructor(gl: OGLRenderingContext, scene: Transform, options: RowManagerOptions) {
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
  addRow(snapshot: OrderSnapshot): void {
    // Skip empty snapshots
    if (!snapshot.bids.length && !snapshot.asks.length) return;

    // Shift existing rows' target Z further back
    for (const row of this.rows) {
      row.targetZ -= ROW_SPACING;
    }

    // Build new row at Z=0
    const pooledMeshes: Mesh[] = [];
    // Acquire up to maxLevels*2 meshes from pool for reuse
    const needed = this.maxLevels * 2;
    for (let i = 0; i < needed; i++) {
      const m = this.pool.acquire();
      if (m) pooledMeshes.push(m);
      else break;
    }

    const { group, meshes } = this.builder.buildRow(
      snapshot.bids,
      snapshot.asks,
      this.heightScale,
      this.maxLevels,
      0,  // starts at Z=0
      pooledMeshes,
    );
    group.setParent(this.scene);

    this.rows.unshift({ snapshot, group, meshes, targetZ: 0 });

    // Remove excess rows
    while (this.rows.length > this.maxRows) {
      this.removeOldestRow();
    }
  }

  /**
   * Call each frame to lerp rows toward their target Z positions.
   * @param alpha - lerp factor (0.1 = smooth, 1.0 = instant)
   */
  update(alpha: number = 0.1): void {
    for (const row of this.rows) {
      row.group.position.z += (row.targetZ - row.group.position.z) * alpha;
    }
  }

  private removeOldestRow(): void {
    const oldest = this.rows.pop();
    if (!oldest) return;
    // Detach meshes from parent before pooling
    for (const mesh of oldest.meshes) {
      mesh.setParent(null);
    }
    this.pool.releaseAll(oldest.meshes);
    // Remove group from scene
    oldest.group.setParent(null);
  }

  /** Remove all rows and clear pool */
  clear(): void {
    while (this.rows.length > 0) {
      this.removeOldestRow();
    }
  }

  get rowCount(): number {
    return this.rows.length;
  }
}
