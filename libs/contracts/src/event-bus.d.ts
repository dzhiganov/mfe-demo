import type { AppEvents } from './events';
export declare function emit<K extends keyof AppEvents>(type: K, detail: AppEvents[K]): void;
export declare function on<K extends keyof AppEvents>(
  type: K,
  handler: (detail: AppEvents[K]) => void,
): () => void;
