import type { Book3DOptions, Book3DController } from './types.js';

export type { Book3DOptions, Book3DController, OrderLevel, OrderSnapshot } from './types.js';

export function create3DBook(
  container: HTMLElement,
  options: Book3DOptions = {}
): Book3DController {
  // Phase 6: will wire up BookWidget here
  return {
    pause() {},
    resume() {},
    destroy() {},
  };
}
