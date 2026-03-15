import type { Mesh } from 'ogl';

export class MeshPool {
  private available: Mesh[] = [];

  /** Return a mesh from the pool, or undefined if pool is empty */
  acquire(): Mesh | undefined {
    return this.available.pop();
  }

  /** Return a mesh to the pool (caller must detach from scene first) */
  release(mesh: Mesh): void {
    this.available.push(mesh);
  }

  /** Release many meshes at once */
  releaseAll(meshes: Mesh[]): void {
    for (const mesh of meshes) {
      this.available.push(mesh);
    }
  }

  get size(): number {
    return this.available.length;
  }
}
