import { describe, expect, it, vi } from "vitest";
import {
  clearSessionDraft,
  DEFAULT_SESSION_DRAFT_TTL_MS,
  peekSessionDraft,
  saveSessionDraft,
  takeSessionDraft,
} from "./session-drafts.js";

/**
 * Cause/Effect Decision Table for session-drafts:
 * - SD-1: Save/peek/take round-trip returns draft once and clears after take
 * - SD-2: Blank/whitespace save clears existing entry; expired entry (> TTL) returns null and purges
 * - SD-3: Blocked sessionStorage fails silently without throwing
 */
describe("session-drafts", () => {
  it("SD-1: persists, peeks, and consumes drafts scoped by key", () => {
    saveSessionDraft("conv-1", "Review invoice #42");
    expect(peekSessionDraft("conv-1")).toBe("Review invoice #42");
    expect(takeSessionDraft("conv-1")).toBe("Review invoice #42");
    expect(peekSessionDraft("conv-1")).toBeNull();
  });

  it("SD-2: clears whitespace-only drafts and expires drafts past TTL", () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(5_000_000);
    try {
      saveSessionDraft("conv-2", "Unsent note");
      saveSessionDraft("conv-2", "   ");
      expect(peekSessionDraft("conv-2")).toBeNull();

      saveSessionDraft("conv-3", "Expiring draft");
      now.mockReturnValue(5_000_000 + DEFAULT_SESSION_DRAFT_TTL_MS + 1);
      expect(peekSessionDraft("conv-3")).toBeNull();
      clearSessionDraft("conv-3");
    } finally {
      now.mockRestore();
    }
  });

  it("SD-3: degrades gracefully when sessionStorage throws", () => {
    const spy = vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("QuotaExceededError");
    });
    try {
      expect(() => saveSessionDraft("conv-err", "hello")).not.toThrow();
    } finally {
      spy.mockRestore();
    }
  });
});
