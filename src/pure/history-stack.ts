export interface HistoryStack<T> {
  readonly past: readonly T[];
  readonly present: T;
  readonly future: readonly T[];
  readonly maxDepth: number;
}

export interface CreateHistoryStackOptions {
  /** Maximum number of past snapshots retained for undo. Defaults to `50`. */
  readonly maxDepth?: number | undefined;
}

export interface PushHistoryOptions<T> {
  /** Optional equality check; when `true`, the push is treated as a no-op. Defaults to `Object.is`. */
  readonly equals?: ((a: T, b: T) => boolean) | undefined;
}

const DEFAULT_MAX_DEPTH = 50;

function normalizeMaxDepth(value: number | undefined): number {
  if (value === undefined || !Number.isFinite(value)) return DEFAULT_MAX_DEPTH;
  return Math.max(1, Math.trunc(value));
}

/** Create an immutable undo/redo history stack rooted at `initial`. */
export function createHistoryStack<T>(
  initial: T,
  options?: CreateHistoryStackOptions,
): HistoryStack<T> {
  return {
    past: [],
    present: initial,
    future: [],
    maxDepth: normalizeMaxDepth(options?.maxDepth),
  };
}

/** Return `true` when at least one previous snapshot is available to undo. */
export function canUndoHistory<T>(stack: HistoryStack<T>): boolean {
  return stack.past.length > 0;
}

/** Return `true` when at least one undone snapshot is available to redo. */
export function canRedoHistory<T>(stack: HistoryStack<T>): boolean {
  return stack.future.length > 0;
}

/**
 * Push a new committed snapshot onto `stack`, clearing any redo branch and
 * capping `past` to `stack.maxDepth`. No-op when `equals(present, next)` is true.
 */
export function pushHistory<T>(
  stack: HistoryStack<T>,
  next: T,
  options?: PushHistoryOptions<T>,
): HistoryStack<T> {
  const equals = options?.equals ?? Object.is;
  if (equals(stack.present, next)) return stack;
  const nextPast =
    stack.past.length >= stack.maxDepth
      ? [...stack.past.slice(stack.past.length - stack.maxDepth + 1), stack.present]
      : [...stack.past, stack.present];
  return {
    past: nextPast,
    present: next,
    future: [],
    maxDepth: stack.maxDepth,
  };
}

/**
 * Replace `present` in place without recording an undo entry or clearing `past`.
 * Useful for high-frequency live drag/scrub previews before committing a final snapshot.
 */
export function replacePresentHistory<T>(
  stack: HistoryStack<T>,
  next: T,
): HistoryStack<T> {
  if (Object.is(stack.present, next)) return stack;
  return {
    past: stack.past,
    present: next,
    future: stack.future,
    maxDepth: stack.maxDepth,
  };
}

/** Step one snapshot backward if available; otherwise return `stack` unchanged. */
export function undoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.past.length === 0) return stack;
  const previous = stack.past[stack.past.length - 1] as T;
  return {
    past: stack.past.slice(0, -1),
    present: previous,
    future: [stack.present, ...stack.future],
    maxDepth: stack.maxDepth,
  };
}

/** Step one snapshot forward if available; otherwise return `stack` unchanged. */
export function redoHistory<T>(stack: HistoryStack<T>): HistoryStack<T> {
  if (stack.future.length === 0) return stack;
  const [next, ...restFuture] = stack.future;
  return {
    past: [...stack.past, stack.present],
    present: next as T,
    future: restFuture,
    maxDepth: stack.maxDepth,
  };
}

/** Clear both undo and redo branches and reset `present` to `next`. */
export function resetHistory<T>(
  stack: HistoryStack<T>,
  next: T,
): HistoryStack<T> {
  return {
    past: [],
    present: next,
    future: [],
    maxDepth: stack.maxDepth,
  };
}
