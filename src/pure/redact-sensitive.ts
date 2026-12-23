/** Presentation-only redaction. Original invocation data remains caller-owned. */
export type RedactionOptions = {
  readonly replacement?: string;
  readonly sensitivePaths?: readonly (readonly (string | number)[])[];
};

/** Normalize header, snake_case and camelCase spellings at the same boundary. */
export function isSensitiveKey(key: string): boolean {
  const name = key
    .replace(/([A-Z])([A-Z][a-z])/g, "$1_$2")
    .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .toLowerCase();
  if (/(^|_)(id|ref|reference|count|present|expires_at)$/.test(name)) return false;
  return /(^|_)(password|passphrase|authorization|cookie|credentials?|secret|token)(_|$)/.test(name)
    || /(^|_)(api|private|signing|secret)_key(_|$)/.test(name);
}

export function redactSensitive(value: unknown, options: RedactionOptions = {}): unknown {
  const replacement = options.replacement ?? "[redacted]";
  const ancestors = new Set<object>();
  const paths = options.sensitivePaths ?? [];
  const explicit = (path: readonly (string | number)[]) => paths.some(candidate =>
    candidate.length === path.length && candidate.every((part, index) => part === path[index]));
  const url = (text: string): string => {
    if (!/^https?:\/\//i.test(text)) return text;
    try {
      const parsed = new URL(text);
      let changed = false;
      if (parsed.username || parsed.password) {
        parsed.username = replacement; parsed.password = replacement; changed = true;
      }
      for (const key of new Set(parsed.searchParams.keys())) {
        if (isSensitiveKey(key)) { parsed.searchParams.set(key, replacement); changed = true; }
      }
      return changed ? parsed.toString() : text;
    } catch { return text; }
  };
  const visit = (input: unknown, path: readonly (string | number)[]): unknown => {
    if (explicit(path)) return replacement;
    if (typeof input === "string") return url(input);
    if (input === null || typeof input !== "object") return input;
    // Bound malformed in-memory values without changing ordinary JSON data.
    if (ancestors.has(input) || path.length >= 64) return replacement;
    ancestors.add(input);
    const result = Array.isArray(input)
      ? input.map((item, index) => visit(item, [...path, index]))
      : Object.fromEntries(Object.entries(input).map(([key, item]) => [
        key, isSensitiveKey(key) ? replacement : visit(item, [...path, key]),
      ]));
    ancestors.delete(input);
    return result;
  };
  return visit(value, []);
}
