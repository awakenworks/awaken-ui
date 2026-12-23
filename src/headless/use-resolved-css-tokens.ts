import { useEffect, useRef, useState } from "react";

const THEME_OBSERVED_ATTRIBUTES = ["data-theme", "data-brand", "class", "style"] as const;

export interface ResolveCssTokensOptions {
  /** Element whose computed style is read. Defaults to `document.documentElement`. */
  readonly element?: Element | null | undefined;
}

/**
 * Pure runtime helper that reads CSS custom properties from computed styles with
 * caller-supplied fallbacks. Designed for canvas/WebGL/SVG renderers that require
 * concrete color strings rather than `var(--ui-*)` references.
 */
export function readCssCustomProperties<K extends string>(
  names: readonly K[],
  fallbacks?: Readonly<Partial<Record<K, string>>>,
  options?: ResolveCssTokensOptions,
): Record<K, string> {
  const target = options?.element ?? (typeof document !== "undefined" ? document.documentElement : null);
  const styles = target && typeof window !== "undefined" ? window.getComputedStyle(target) : null;
  const result = {} as Record<K, string>;
  for (const name of names) {
    const raw = styles ? styles.getPropertyValue(name).trim() : "";
    result[name] = raw || fallbacks?.[name] || "";
  }
  return result;
}

function shallowEqualRecord<K extends string>(a: Record<K, string>, b: Record<K, string>): boolean {
  const keys = Object.keys(a) as K[];
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys) {
    if (a[key] !== b[key]) return false;
  }
  return true;
}

/**
 * Renderer-agnostic React hook that resolves CSS custom properties (such as
 * `--ui-viz-1..8` or `--ui-color-*`) and reactively refreshes whenever theme or
 * brand attributes change on the target element.
 */
export function useResolvedCssTokens<K extends string>(
  names: readonly K[],
  fallbacks?: Readonly<Partial<Record<K, string>>>,
  options?: ResolveCssTokensOptions,
): Record<K, string> {
  const namesKey = names.join("\0");
  const fallbacksKey = fallbacks
    ? names.map((n) => `${n}=${fallbacks[n] ?? ""}`).join("\0")
    : "";
  const element = options?.element;
  const inputsRef = useRef({ names, fallbacks });
  inputsRef.current = { names, fallbacks };

  const [resolved, setResolved] = useState<Record<K, string>>(() =>
    readCssCustomProperties(names, fallbacks, { element }),
  );

  useEffect(() => {
    void namesKey;
    void fallbacksKey;
    const refresh = () => {
      const next = readCssCustomProperties(inputsRef.current.names, inputsRef.current.fallbacks, {
        element,
      });
      setResolved((prev) => (shallowEqualRecord(prev, next) ? prev : next));
    };

    refresh();

    const target = element ?? (typeof document !== "undefined" ? document.documentElement : null);
    if (!target || typeof MutationObserver === "undefined") return;

    const observer = new MutationObserver(refresh);
    observer.observe(target, {
      attributes: true,
      attributeFilter: [...THEME_OBSERVED_ATTRIBUTES],
    });
    return () => observer.disconnect();
  }, [namesKey, fallbacksKey, element]);

  return resolved;
}
