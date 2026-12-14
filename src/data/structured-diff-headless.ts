import { redactSensitive, type RedactionOptions } from "../data/redact-sensitive.js";

export type StructuredChangeKind = "added" | "removed" | "changed";

export interface StructuredChange {
  readonly path: string;
  readonly kind: StructuredChangeKind;
  readonly before: unknown;
  readonly after: unknown;
}

export interface DiffStructuredOptions {
  /** Automatically redact sensitive keys before diffing (default: `true`). */
  readonly redact?: boolean | undefined;
  readonly redactionOptions?: RedactionOptions | undefined;
  readonly maxDepth?: number | undefined;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== typeof b || a === null || b === null) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, idx) => deepEqual(item, b[idx]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    return aKeys.length === bKeys.length && aKeys.every((key) => Object.prototype.hasOwnProperty.call(b, key) && deepEqual(a[key], b[key]));
  }
  return false;
}

/**
 * Pure headless leaf-level structured object diff with automatic `redactSensitive`
 * sanitization so credentials/tokens inside configuration objects can never leak.
 */
export function diffStructuredObjects(
  beforeInput: unknown,
  afterInput: unknown,
  options: DiffStructuredOptions = {},
): readonly StructuredChange[] {
  const { redact = true, redactionOptions, maxDepth = 10 } = options;
  const before = redact ? redactSensitive(beforeInput, redactionOptions) : beforeInput;
  const after = redact ? redactSensitive(afterInput, redactionOptions) : afterInput;
  const changes: StructuredChange[] = [];

  const visit = (prev: unknown, next: unknown, path: string, depth: number) => {
    if (deepEqual(prev, next)) return;

    if (prev === undefined) {
      changes.push({ path: path || "(root)", kind: "added", before: undefined, after: next });
      return;
    }
    if (next === undefined) {
      changes.push({ path: path || "(root)", kind: "removed", before: prev, after: undefined });
      return;
    }
    if (depth < maxDepth && isPlainObject(prev) && isPlainObject(next)) {
      const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
      for (const key of keys) {
        const nextPath = path ? `${path}.${key}` : key;
        visit(prev[key], next[key], nextPath, depth + 1);
      }
      return;
    }
    changes.push({ path: path || "(root)", kind: "changed", before: prev, after: next });
  };

  visit(before, after, "", 0);
  return changes;
}
