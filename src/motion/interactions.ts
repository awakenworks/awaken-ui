/**
 * Framework-independent motion & craft interaction helpers.
 * Zero React, zero DOM assumptions on import; respects prefers-reduced-motion
 * and returns deterministic cleanup callbacks.
 */

export interface MotionTimingConstants {
  readonly easeDetent: string;
  readonly easeDetentPoints: readonly [number, number, number, number];
  readonly durationMicro: number;
  readonly durationPanel: number;
  readonly durationReveal: number;
}

/** Product-neutral motion timing constants aligned with `styles/contract.css`. */
export const MOTION_TOKENS: Readonly<MotionTimingConstants> = Object.freeze({
  easeDetent: "cubic-bezier(0.22, 1, 0.36, 1)",
  easeDetentPoints: Object.freeze([0.22, 1, 0.36, 1] as const),
  durationMicro: 160,
  durationPanel: 240,
  durationReveal: 500,
});

const SHORTCUT_KEY_LABELS: Readonly<Record<string, string>> = Object.freeze({
  control: "Ctrl",
  ctrl: "Ctrl",
  meta: "⌘",
  cmd: "⌘",
  command: "⌘",
  alt: "Alt",
  option: "⌥",
  shift: "⇧",
  enter: "↵ Enter",
  return: "↵ Enter",
  escape: "Esc",
  esc: "Esc",
  backspace: "⌫",
  delete: "Del",
  tab: "⇥ Tab",
  space: "Space",
  " ": "Space",
  arrowup: "↑",
  arrowdown: "↓",
  arrowleft: "←",
  arrowright: "→",
});

/**
 * Formats shortcut strings (e.g. `Control+Shift+K`) or key lists into
 * normalized display tokens for `.ui-kbd` keycaps, command palettes, and HUDs.
 */
export function formatShortcutKeys(comboOrKeys: string | readonly string[]): string[] {
  const parts: readonly string[] =
    typeof comboOrKeys === "string"
      ? comboOrKeys
          .split("+")
          .map((part) => part.trim())
          .filter(Boolean)
      : comboOrKeys;
  return parts.map((raw) => {
    const mapped = SHORTCUT_KEY_LABELS[raw.toLowerCase()];
    if (mapped) return mapped;
    return raw.length === 1 ? raw.toUpperCase() : raw;
  });
}

export interface PointerSpotlightOptions {
  /** CSS selector for spotlight-enabled surfaces. Defaults to `[data-ui-spotlight]`. */
  readonly selector?: string;
  /** Window host override for testing or iframe contexts. */
  readonly host?: Window;
}

export interface RevealOptions {
  /** CSS selector for reveal targets. Defaults to `[data-ui-reveal]`. */
  readonly selector?: string;
  /** IntersectionObserver rootMargin. Defaults to `0px 0px -8% 0px`. */
  readonly rootMargin?: string;
  /** IntersectionObserver threshold. Defaults to `0.06`. */
  readonly threshold?: number;
  /** Window host override for testing or iframe contexts. */
  readonly host?: Window;
}

export interface ScrollChaptersOptions {
  /** Selector for scroll/click chapter articles. Defaults to `[data-ui-chapter]`. */
  readonly chapterSelector?: string;
  /** Selector for explicit tab/dot controls. Defaults to `[data-ui-chapter-control]`. */
  readonly controlSelector?: string;
  /** IntersectionObserver rootMargin. Defaults to `-32% 0px -48% 0px`. */
  readonly rootMargin?: string;
  /** IntersectionObserver threshold. Defaults to `0.1`. */
  readonly threshold?: number;
  /** Initial active chapter index. Defaults to `0`. */
  readonly initialIndex?: number;
  /** Window host override for testing or iframe contexts. */
  readonly host?: Window;
}

export interface ScrollChaptersHandle {
  readonly select: (index: number, animate?: boolean) => void;
  readonly getActiveIndex: () => number;
  readonly destroy: () => void;
}

type MotionHost = Window & { readonly IntersectionObserver?: typeof IntersectionObserver };

function getIntersectionObserver(host?: Window): typeof IntersectionObserver | undefined {
  const fromHost = (host as MotionHost | undefined)?.IntersectionObserver;
  if (fromHost) return fromHost;
  return typeof IntersectionObserver !== "undefined" ? IntersectionObserver : undefined;
}

/** Reports whether the host currently prefers reduced motion. */
export function prefersReducedMotion(host?: Window): boolean {
  const win = host ?? (typeof window !== "undefined" ? window : undefined);
  return Boolean(win?.matchMedia?.("(prefers-reduced-motion: reduce)").matches);
}

/**
 * Delegated pointer-spotlight binder. Tracks pointer coordinates into
 * `--ui-mx` / `--ui-my` on the nearest matching spotlight surface, coalesced
 * to one update per animation frame. Returns a cleanup function.
 */
export function bindPointerSpotlight(
  root: Document | HTMLElement,
  options: PointerSpotlightOptions = {},
): () => void {
  const host = options.host ?? (typeof window !== "undefined" ? window : undefined);
  if (prefersReducedMotion(host)) return () => {};

  const selector = options.selector ?? "[data-ui-spotlight]";
  let pendingRaf = 0;
  let pendingTarget: HTMLElement | null = null;
  let pendingX = 0;
  let pendingY = 0;

  const flush = () => {
    pendingRaf = 0;
    if (!pendingTarget) return;
    const rect = pendingTarget.getBoundingClientRect();
    pendingTarget.style.setProperty("--ui-mx", `${pendingX - rect.left}px`);
    pendingTarget.style.setProperty("--ui-my", `${pendingY - rect.top}px`);
    pendingTarget = null;
  };

  const onPointerMove = (event: Event) => {
    const pointer = event as PointerEvent;
    const raw = pointer.target as Element | null;
    const surface = raw?.closest?.<HTMLElement>(selector) ?? null;
    if (!surface) return;
    pendingTarget = surface;
    pendingX = pointer.clientX;
    pendingY = pointer.clientY;
    if (!pendingRaf) {
      pendingRaf = host?.requestAnimationFrame
        ? host.requestAnimationFrame(flush)
        : (flush(), 0);
    }
  };

  root.addEventListener("pointermove", onPointerMove, { passive: true });
  return () => {
    root.removeEventListener("pointermove", onPointerMove);
    if (pendingRaf && host?.cancelAnimationFrame) {
      host.cancelAnimationFrame(pendingRaf);
      pendingRaf = 0;
    }
    pendingTarget = null;
  };
}

/**
 * Measures an active tab or option inside a `.ui-pill-rail` and positions the
 * `.ui-pill-thumb` indicator across both single-row and wrapped multi-row
 * rails. Hides the thumb cleanly when no active element is measurable.
 */
export function positionSlidingPill(
  rail: HTMLElement | null,
  activeEl: HTMLElement | null,
  thumb: HTMLElement | null,
): void {
  if (!rail || !thumb) return;
  if (!activeEl) {
    thumb.style.opacity = "0";
    return;
  }
  const railRect = rail.getBoundingClientRect();
  const activeRect = activeEl.getBoundingClientRect();
  if (activeRect.width <= 0) {
    thumb.style.opacity = "0";
    return;
  }
  const offsetX = activeRect.left - railRect.left + rail.scrollLeft;
  const offsetY = activeRect.top - railRect.top + rail.scrollTop;
  thumb.style.inlineSize = `${activeRect.width}px`;
  thumb.style.blockSize = `${activeRect.height}px`;
  thumb.style.transform = `translate(${offsetX}px, ${offsetY}px)`;
  thumb.style.opacity = "1";
}

/**
 * Triggers a single-pass top-edge specular sweep on a `.ui-specular-sweep`
 * element. Skips cleanly when `prefers-reduced-motion` is enabled and clears
 * `data-firing` on `animationend`.
 */
export function triggerSpecularSweep(
  el: HTMLElement | null,
  host?: Window,
): void {
  if (!el || prefersReducedMotion(host)) return;
  const win = host ?? (typeof window !== "undefined" ? window : undefined);
  delete el.dataset.firing;
  const start = () => {
    el.dataset.firing = "true";
    el.addEventListener(
      "animationend",
      () => {
        delete el.dataset.firing;
      },
      { once: true },
    );
  };
  if (win?.requestAnimationFrame) {
    win.requestAnimationFrame(start);
  } else {
    start();
  }
}

/**
 * Progressive-enhancement scroll reveal observer for `[data-ui-reveal]`
 * elements. Immediately reveals targets already in the viewport and degrades
 * cleanly when `prefers-reduced-motion` is active or IntersectionObserver is
 * unavailable. Returns a cleanup function.
 */
export function observeReveal(
  root: Document | HTMLElement,
  options: RevealOptions = {},
): () => void {
  const host = options.host ?? (typeof window !== "undefined" ? window : undefined);
  const selector = options.selector ?? "[data-ui-reveal]";
  const doc = "documentElement" in root ? root : root.ownerDocument;
  const targets = Array.from(root.querySelectorAll<HTMLElement>(selector));
  if (targets.length === 0) return () => {};

  const revealAll = () => {
    for (const el of targets) el.dataset.revealed = "true";
  };

  const ObserverCtor = getIntersectionObserver(host);
  if (prefersReducedMotion(host) || !ObserverCtor) {
    revealAll();
    return () => {};
  }

  if (doc?.documentElement) {
    doc.documentElement.dataset.uiMotionReady = "true";
  }

  const remaining = new Set<HTMLElement>();
  const markVisible = (el: HTMLElement, io?: IntersectionObserver) => {
    el.dataset.revealed = "true";
    remaining.delete(el);
    io?.unobserve(el);
  };

  const viewportH = () => host?.innerHeight ?? doc?.documentElement?.clientHeight ?? 0;
  for (const el of targets) {
    const h = viewportH();
    const rect = el.getBoundingClientRect();
    if (h > 0 && rect.top < h * 0.96) {
      el.dataset.revealed = "true";
    } else {
      remaining.add(el);
    }
  }

  if (remaining.size === 0) return () => {};

  const io = new ObserverCtor(
    (entries: IntersectionObserverEntry[]) => {
      const h = viewportH();
      for (const entry of entries) {
        const target = entry.target as HTMLElement;
        if (entry.isIntersecting || (h > 0 && entry.boundingClientRect.top < h)) {
          markVisible(target, io);
        }
      }
    },
    {
      rootMargin: options.rootMargin ?? "0px 0px -8% 0px",
      threshold: options.threshold ?? 0.06,
    },
  );

  for (const el of remaining) io.observe(el);

  // Fallback sweep prevents fast wheel jumps or #anchor navigation from leaving
  // skipped elements hidden above the current viewport.
  let sweepRaf = 0;
  const sweep = () => {
    sweepRaf = 0;
    const h = viewportH();
    if (h <= 0) return;
    for (const el of [...remaining]) {
      if (el.getBoundingClientRect().top < h * 0.98) {
        markVisible(el, io);
      }
    }
    if (remaining.size === 0) detachFallback();
  };
  const scheduleSweep = () => {
    if (sweepRaf || remaining.size === 0) return;
    sweepRaf = host?.requestAnimationFrame
      ? host.requestAnimationFrame(sweep)
      : (sweep(), 0);
  };
  const detachFallback = () => {
    host?.removeEventListener?.("scroll", scheduleSweep);
    host?.removeEventListener?.("hashchange", scheduleSweep);
    if (sweepRaf && host?.cancelAnimationFrame) {
      host.cancelAnimationFrame(sweepRaf);
      sweepRaf = 0;
    }
  };

  host?.addEventListener?.("scroll", scheduleSweep, { passive: true });
  host?.addEventListener?.("hashchange", scheduleSweep, { passive: true });

  return () => {
    io.disconnect();
    detachFallback();
    remaining.clear();
  };
}

/**
 * Sticky scrollytelling chapter controller. Synchronizes `[data-ui-chapter]`
 * sections and `[data-ui-chapter-control]` controls via click, focus, and
 * IntersectionObserver, updating `data-active` and `aria-selected` before
 * notifying `onChange`. Returns an imperative handle with `destroy()`.
 */
export function bindScrollChapters(
  root: HTMLElement,
  onChange: (index: number, animate: boolean) => void,
  options: ScrollChaptersOptions = {},
): ScrollChaptersHandle {
  const host = options.host ?? (typeof window !== "undefined" ? window : undefined);
  const chapters = Array.from(
    root.querySelectorAll<HTMLElement>(options.chapterSelector ?? "[data-ui-chapter]"),
  );
  const controls = Array.from(
    root.querySelectorAll<HTMLElement>(options.controlSelector ?? "[data-ui-chapter-control]"),
  );

  let activeIndex = Math.max(0, Math.min(options.initialIndex ?? 0, Math.max(0, chapters.length - 1)));
  const cleanups: Array<() => void> = [];

  const applyState = (index: number) => {
    root.dataset.activeChapter = String(index);
    chapters.forEach((el, idx) => {
      el.dataset.active = idx === index ? "true" : "false";
    });
    controls.forEach((el, idx) => {
      const on = idx === index;
      el.dataset.active = on ? "true" : "false";
      if (el.getAttribute("role") === "tab" || el.hasAttribute("aria-selected")) {
        el.setAttribute("aria-selected", on ? "true" : "false");
      }
    });
  };

  const select = (index: number, animate = true) => {
    if (index < 0 || index >= chapters.length) return;
    if (index === activeIndex && animate) return;
    activeIndex = index;
    applyState(index);
    onChange(index, animate);
  };

  applyState(activeIndex);

  chapters.forEach((el, idx) => {
    const onActivate = () => select(idx, true);
    el.addEventListener("click", onActivate);
    el.addEventListener("focus", onActivate);
    cleanups.push(() => {
      el.removeEventListener("click", onActivate);
      el.removeEventListener("focus", onActivate);
    });
  });

  controls.forEach((el, idx) => {
    const onActivate = () => select(idx, true);
    el.addEventListener("click", onActivate);
    cleanups.push(() => {
      el.removeEventListener("click", onActivate);
    });
  });

  const ObserverCtor = getIntersectionObserver(host);
  if (ObserverCtor && chapters.length > 0) {
    const io = new ObserverCtor(
      (entries: IntersectionObserverEntry[]) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const idx = chapters.indexOf(entry.target as HTMLElement);
          if (idx >= 0) select(idx, true);
        }
      },
      {
        rootMargin: options.rootMargin ?? "-32% 0px -48% 0px",
        threshold: options.threshold ?? 0.1,
      },
    );
    for (const ch of chapters) io.observe(ch);
    cleanups.push(() => io.disconnect());
  }

  return {
    select,
    getActiveIndex: () => activeIndex,
    destroy: () => {
      while (cleanups.length > 0) cleanups.pop()?.();
    },
  };
}
