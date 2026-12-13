import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it, vi } from "vitest";
import {
  bindPointerSpotlight,
  bindScrollChapters,
  formatShortcutKeys,
  MOTION_TOKENS,
  observeReveal,
  positionSlidingPill,
  prefersReducedMotion,
  triggerSpecularSweep,
} from "../src/motion/interactions.js";

class MockIntersectionObserver {
  static instances: MockIntersectionObserver[] = [];
  readonly observed = new Set<Element>();
  disconnected = false;
  constructor(
    readonly callback: IntersectionObserverCallback,
    readonly options?: IntersectionObserverInit,
  ) {
    MockIntersectionObserver.instances.push(this);
  }
  observe(el: Element) {
    this.observed.add(el);
  }
  unobserve(el: Element) {
    this.observed.delete(el);
  }
  disconnect() {
    this.disconnected = true;
    this.observed.clear();
  }
  trigger(target: Element, isIntersecting = true, top = 100) {
    this.callback(
      [{ target, isIntersecting, boundingClientRect: { top } } as unknown as IntersectionObserverEntry],
      this as unknown as IntersectionObserver,
    );
  }
}

function makeHost({ reduced = false, withIO = true }: { reduced?: boolean; withIO?: boolean } = {}) {
  MockIntersectionObserver.instances = [];
  const frames = new Map<number, FrameRequestCallback>();
  let nextId = 1;
  const listeners = new Map<string, Set<EventListener>>();
  const host = {
    innerHeight: 800,
    matchMedia: vi.fn(() => ({ matches: reduced })),
    requestAnimationFrame: vi.fn((cb: FrameRequestCallback) => {
      const id = nextId++;
      frames.set(id, cb);
      return id;
    }),
    cancelAnimationFrame: vi.fn((id: number) => {
      frames.delete(id);
    }),
    addEventListener: vi.fn((type: string, fn: EventListener) => {
      const set = listeners.get(type) ?? new Set();
      set.add(fn);
      listeners.set(type, set);
    }),
    removeEventListener: vi.fn((type: string, fn: EventListener) => {
      listeners.get(type)?.delete(fn);
    }),
    dispatchEvent: (event: Event) => {
      for (const fn of listeners.get(event.type) ?? []) fn(event);
      return true;
    },
    IntersectionObserver: withIO ? MockIntersectionObserver : undefined,
  } as unknown as Window;
  const flushFrames = () => {
    const queued = [...frames.entries()];
    frames.clear();
    for (const [, cb] of queued) cb(16);
  };
  return { host, flushFrames };
}

describe("shared motion & craft helpers", () => {
  it("reports reduced-motion preference accurately", () => {
    expect(prefersReducedMotion(makeHost({ reduced: false }).host)).toBe(false);
    expect(prefersReducedMotion(makeHost({ reduced: true }).host)).toBe(true);
  });

  it("binds delegated pointer spotlight with rAF coalescing and cleans up", () => {
    const doc = document.implementation.createHTMLDocument();
    const card = doc.createElement("div");
    card.setAttribute("data-ui-spotlight", "surface");
    const child = doc.createElement("span");
    card.appendChild(child);
    doc.body.appendChild(card);

    vi.spyOn(card, "getBoundingClientRect").mockReturnValue({
      left: 100, top: 40, width: 200, height: 120, right: 300, bottom: 160, x: 100, y: 40, toJSON: () => ({}),
    });

    const { host, flushFrames } = makeHost({ reduced: false });
    const stop = bindPointerSpotlight(doc, { host });

    child.dispatchEvent(Object.assign(new Event("pointermove", { bubbles: true }), { clientX: 120, clientY: 60 }));
    child.dispatchEvent(Object.assign(new Event("pointermove", { bubbles: true }), { clientX: 150, clientY: 95 }));
    expect(card.style.getPropertyValue("--ui-mx")).toBe("");
    flushFrames();
    expect(card.style.getPropertyValue("--ui-mx")).toBe("50px");
    expect(card.style.getPropertyValue("--ui-my")).toBe("55px");

    child.dispatchEvent(Object.assign(new Event("pointermove", { bubbles: true }), { clientX: 180, clientY: 110 }));
    stop();
    expect(host.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    flushFrames();
    expect(card.style.getPropertyValue("--ui-mx")).toBe("50px");
  });

  it("skips spotlight binding under prefers-reduced-motion", () => {
    const doc = document.implementation.createHTMLDocument();
    const card = doc.createElement("div");
    card.setAttribute("data-ui-spotlight", "");
    doc.body.appendChild(card);

    const { host, flushFrames } = makeHost({ reduced: true });
    const stop = bindPointerSpotlight(doc, { host });
    card.dispatchEvent(Object.assign(new Event("pointermove", { bubbles: true }), { clientX: 40, clientY: 40 }));
    flushFrames();
    expect(card.style.getPropertyValue("--ui-mx")).toBe("");
    stop();
  });

  it("positions a sliding pill thumb relative to its rail across rows and hides when unmeasurable", () => {
    const doc = document.implementation.createHTMLDocument();
    const rail = doc.createElement("div");
    const active = doc.createElement("button");
    const thumb = doc.createElement("span");
    rail.append(thumb, active);

    vi.spyOn(rail, "getBoundingClientRect").mockReturnValue({
      left: 20, top: 0, width: 300, height: 32, right: 320, bottom: 32, x: 20, y: 0, toJSON: () => ({}),
    });
    const activeRect = vi.spyOn(active, "getBoundingClientRect").mockReturnValue({
      left: 96, top: 2, width: 84, height: 28, right: 180, bottom: 30, x: 96, y: 2, toJSON: () => ({}),
    });

    positionSlidingPill(rail, active, thumb);
    expect(thumb.style.inlineSize).toBe("84px");
    expect(thumb.style.blockSize).toBe("28px");
    expect(thumb.style.transform).toBe("translate(76px, 2px)");
    expect(thumb.style.opacity).toBe("1");

    activeRect.mockReturnValue({
      left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}),
    });
    positionSlidingPill(rail, active, thumb);
    expect(thumb.style.opacity).toBe("0");

    positionSlidingPill(rail, null, thumb);
    expect(thumb.style.opacity).toBe("0");
  });

  it("fires top-edge specular sweep and clears on animationend, skipping when reduced motion", () => {
    const doc = document.implementation.createHTMLDocument();
    const sweep = doc.createElement("span");

    const reduced = makeHost({ reduced: true });
    triggerSpecularSweep(sweep, reduced.host);
    reduced.flushFrames();
    expect(sweep.dataset.firing).toBeUndefined();

    const normal = makeHost({ reduced: false });
    triggerSpecularSweep(sweep, normal.host);
    normal.flushFrames();
    expect(sweep.dataset.firing).toBe("true");
    sweep.dispatchEvent(new Event("animationend"));
    expect(sweep.dataset.firing).toBeUndefined();
  });

  it("reveals above-the-fold targets immediately, observes below-the-fold targets, and honors reduced motion", () => {
    const doc = document.implementation.createHTMLDocument();
    const above = doc.createElement("section");
    const below = doc.createElement("section");
    above.setAttribute("data-ui-reveal", "");
    below.setAttribute("data-ui-reveal", "clip");
    doc.body.append(above, below);

    vi.spyOn(above, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 100, width: 600, height: 200, right: 600, bottom: 300, x: 0, y: 100, toJSON: () => ({}),
    });
    vi.spyOn(below, "getBoundingClientRect").mockReturnValue({
      left: 0, top: 1200, width: 600, height: 200, right: 600, bottom: 1400, x: 0, y: 1200, toJSON: () => ({}),
    });

    const { host } = makeHost({ reduced: false });
    const stop = observeReveal(doc, { host });
    expect(doc.documentElement.dataset.uiMotionReady).toBe("true");
    expect(above.dataset.revealed).toBe("true");
    expect(below.dataset.revealed).toBeUndefined();

    const io = MockIntersectionObserver.instances[0]!;
    expect(io.observed.has(above)).toBe(false);
    expect(io.observed.has(below)).toBe(true);

    io.trigger(below, true);
    expect(below.dataset.revealed).toBe("true");
    expect(io.observed.has(below)).toBe(false);
    stop();
    expect(io.disconnected).toBe(true);

    // Fast-scroll / #anchor jump past an element above viewport still reveals it.
    const doc3 = document.implementation.createHTMLDocument();
    const skipped = doc3.createElement("section");
    skipped.setAttribute("data-ui-reveal", "");
    doc3.body.append(skipped);
    let skippedTop = 1800;
    vi.spyOn(skipped, "getBoundingClientRect").mockImplementation(() => ({
      left: 0, top: skippedTop, width: 600, height: 200, right: 600, bottom: skippedTop + 200, x: 0, y: skippedTop, toJSON: () => ({}),
    }));
    const fast = makeHost({ reduced: false });
    const stopFast = observeReveal(doc3, { host: fast.host });
    expect(skipped.dataset.revealed).toBeUndefined();
    skippedTop = -400;
    fast.host.dispatchEvent(new Event("scroll"));
    fast.flushFrames();
    expect(skipped.dataset.revealed).toBe("true");
    stopFast();

    // Reduced motion reveals immediately without setting uiMotionReady.
    const doc2 = document.implementation.createHTMLDocument();
    const item = doc2.createElement("div");
    item.setAttribute("data-ui-reveal", "");
    doc2.body.append(item);
    const reducedStop = observeReveal(doc2, { host: makeHost({ reduced: true }).host });
    expect(item.dataset.revealed).toBe("true");
    expect(doc2.documentElement.dataset.uiMotionReady).toBeUndefined();
    reducedStop();
  });

  it("synchronizes sticky scroll chapters across click, focus, controls, and IntersectionObserver", () => {
    const doc = document.implementation.createHTMLDocument();
    const root = doc.createElement("div");
    const ch0 = doc.createElement("article");
    const ch1 = doc.createElement("article");
    const btn0 = doc.createElement("button");
    const btn1 = doc.createElement("button");
    ch0.setAttribute("data-ui-chapter", "0");
    ch1.setAttribute("data-ui-chapter", "1");
    btn0.setAttribute("data-ui-chapter-control", "0");
    btn0.setAttribute("role", "tab");
    btn1.setAttribute("data-ui-chapter-control", "1");
    btn1.setAttribute("role", "tab");
    root.append(ch0, ch1, btn0, btn1);
    doc.body.append(root);

    const onChange = vi.fn();
    const { host } = makeHost();
    const handle = bindScrollChapters(root, onChange, { host });

    expect(root.dataset.activeChapter).toBe("0");
    expect(ch0.dataset.active).toBe("true");
    expect(btn0.getAttribute("aria-selected")).toBe("true");
    expect(btn1.getAttribute("aria-selected")).toBe("false");

    btn1.click();
    expect(handle.getActiveIndex()).toBe(1);
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenLastCalledWith(1, true);
    expect(ch1.dataset.active).toBe("true");
    expect(btn1.getAttribute("aria-selected")).toBe("true");

    // Clicking already-active control does not emit a duplicate transition.
    btn1.click();
    expect(onChange).toHaveBeenCalledTimes(1);

    // IntersectionObserver switches back to chapter 0 cleanly.
    const io = MockIntersectionObserver.instances[0]!;
    io.trigger(ch0, true);
    expect(handle.getActiveIndex()).toBe(0);
    expect(onChange).toHaveBeenCalledTimes(2);

    handle.destroy();
    expect(io.disconnected).toBe(true);
    btn1.click();
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it("formats keyboard shortcuts consistently and exports motion constants", () => {
    expect(formatShortcutKeys("Control+Shift+k")).toEqual(["Ctrl", "⇧", "K"]);
    expect(formatShortcutKeys(["Meta", "Enter", "Escape", "ArrowDown"])).toEqual([
      "⌘",
      "↵ Enter",
      "Esc",
      "↓",
    ]);
    expect(MOTION_TOKENS.easeDetent).toBe("cubic-bezier(0.22, 1, 0.36, 1)");
    expect(MOTION_TOKENS.easeDetentPoints).toEqual([0.22, 1, 0.36, 1]);
  });

  it("ships complete craft recipes with prefers-reduced-motion and forced-colors guards in motion.css", () => {
    const dir = resolve(dirname(fileURLToPath(import.meta.url)), "../src/styles");
    const css = `${readFileSync(resolve(dir, "motion.css"), "utf8")}\n${readFileSync(resolve(dir, "motion-schematics.css"), "utf8")}`;
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain("@media (forced-colors: active)");
    expect(css).toContain("--ui-ease-detent");
    expect(css).toContain('[data-ui-spotlight="surface"]');
    expect(css).toContain(".ui-focus-group");
    expect(css).toContain(".ui-blueprint-grid");
    expect(css).toContain(".ui-schematic-node");
    expect(css).toContain(".ui-underline-link");
    expect(css).toContain(".ui-disclosure-icon");
    expect(css).toContain(".ui-kbd");
    expect(css).toContain("[data-ui-reveal]");
  });
});
