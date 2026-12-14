import { act, renderHook } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { useFrozenCommand } from "./use-frozen-command.js";

/**
 * Cause/Effect Decision Table for useFrozenCommand:
 * - FC-1: First submit -> deep-clones input, assigns stable key, calls onSuccess & accept once
 * - FC-2: Concurrent submit while in-flight -> coalesces onto single Promise, no duplicate execute
 * - FC-3: Indeterminate failure -> locks state="unknown", replays exact frozen input & key
 * - FC-4: Read-only recovery policy (static/fn) -> blocks replay/resubmit & ignores reset while locked
 * - FC-5: Definite refusal -> state="refused", unlocked, resettable, next submit gets fresh key
 * - FC-6: Definite refusal after prior indeterminate failure -> remains "unknown" (fence never relaxes)
 * - FC-7: Replay without command rejects; replay after known receipt never double-calls accept()
 */
describe("useFrozenCommand", () => {
  it("FC-1 & FC-3: freezes payload + key, locks indeterminate failures, and replays exact original command", async () => {
    const calls: Array<{ input: { name: string }; key: string }> = [];
    let attempt = 0;
    const onSuccess = vi.fn();
    const accept = vi.fn();
    const execute = vi.fn(async (input: { name: string }, key: string) => {
      calls.push({ input, key });
      attempt += 1;
      if (attempt === 1) throw new Error("network timeout");
      return { id: "rec-1", name: input.name };
    });

    const { result } = renderHook(() =>
      useFrozenCommand({
        execute,
        onSuccess,
        isDefiniteRefusal: () => false,
        generateKey: () => "idem-fixed-1",
      }),
    );

    const payload = { name: "Original" };
    await act(async () => {
      await expect(result.current.submit(payload, accept)).rejects.toThrow("network timeout");
    });

    payload.name = "Mutated";
    expect(result.current.status).toBe("unknown");
    expect(result.current.indeterminate).toBe(true);
    expect(result.current.locked).toBe(true);
    expect(result.current.isLocked()).toBe(true);

    // Reset must be ignored while indeterminate.
    act(() => {
      result.current.reset();
    });
    expect(result.current.status).toBe("unknown");

    // Calling submit with new payload replays frozen original payload & key.
    await act(async () => {
      const receipt = await result.current.submit({ name: "ShouldBeIgnored" });
      expect(receipt).toEqual({ id: "rec-1", name: "Original" });
    });

    expect(calls).toEqual([
      { input: { name: "Original" }, key: "idem-fixed-1" },
      { input: { name: "Original" }, key: "idem-fixed-1" },
    ]);
    expect(result.current.status).toBe("succeeded");
    expect(result.current.hasKnownReceipt).toBe(true);
    expect(result.current.indeterminate).toBe(false);
    expect(onSuccess).toHaveBeenCalledTimes(1);
    expect(accept).toHaveBeenCalledTimes(1);

    // FC-7: explicit redelivery after known receipt does not invoke accept() a second time.
    await act(async () => {
      await result.current.replay();
    });
    expect(calls).toHaveLength(3);
    expect(accept).toHaveBeenCalledTimes(1);
  });

  it("FC-2: coalesces concurrent double-submits via synchronous in-flight fence", async () => {
    let resolveOp!: (value: string) => void;
    const execute = vi.fn(
      () => new Promise<string>((resolve) => { resolveOp = resolve; }),
    );
    const { result } = renderHook(() => useFrozenCommand({ execute }));

    let p1!: Promise<string>;
    let p2!: Promise<string>;
    act(() => {
      p1 = result.current.submit({ step: 1 });
      expect(result.current.isInFlight()).toBe(true);
      p2 = result.current.submit({ step: 2 });
    });

    expect(p1).toBe(p2);
    expect(execute).toHaveBeenCalledTimes(1);

    await act(async () => {
      resolveOp("ok");
      expect(await p1).toBe("ok");
    });
    expect(result.current.isInFlight()).toBe(false);
  });

  it("FC-4: rejects replay/resubmit under read-only recovery policy when uncertain", async () => {
    const execute = vi.fn(async () => {
      throw new Error("socket closed");
    });
    const { result } = renderHook(() =>
      useFrozenCommand({
        execute,
        unknownOutcomeRecovery: (input: { keyed: boolean }) => (input.keyed ? "same-command" : "read-only"),
      }),
    );

    await act(async () => {
      await expect(result.current.submit({ keyed: false })).rejects.toThrow("socket closed");
    });
    expect(result.current.status).toBe("unknown");

    await act(async () => {
      await expect(result.current.submit({ keyed: true })).rejects.toThrow(/read-only reconciliation/i);
      await expect(result.current.replay()).rejects.toThrow(/read-only reconciliation/i);
    });
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("FC-5 & FC-7: handles definite refusals cleanly, allows reset + new key, and rejects empty replay", async () => {
    let counter = 0;
    const keys: string[] = [];
    const execute = vi.fn(async (_input: { n: number }, key: string) => {
      keys.push(key);
      if (keys.length === 1) throw Object.assign(new Error("forbidden"), { definite: true });
      return "done";
    });
    const { result } = renderHook(() =>
      useFrozenCommand({
        execute,
        isDefiniteRefusal: (err) => Boolean((err as { definite?: boolean }).definite),
        generateKey: () => `k-${++counter}`,
      }),
    );

    await act(async () => {
      await expect(result.current.replay()).rejects.toThrow(/no original command/i);
    });

    await act(async () => {
      await expect(result.current.submit({ n: 1 })).rejects.toThrow("forbidden");
    });
    expect(result.current.status).toBe("refused");
    expect(result.current.locked).toBe(false);

    act(() => {
      result.current.reset();
    });
    expect(result.current.status).toBe("idle");
    expect(result.current.currentCommand).toBeNull();

    await act(async () => {
      expect(await result.current.submit({ n: 2 })).toBe("done");
    });
    expect(keys).toEqual(["k-1", "k-2"]);
  });

  it("FC-6: never downgrades an earlier unknown outcome to refused on a later definite error", async () => {
    let attempt = 0;
    const execute = vi.fn(async () => {
      attempt += 1;
      if (attempt === 1) throw new Error("timeout");
      throw Object.assign(new Error("conflict"), { definite: true });
    });
    const { result } = renderHook(() =>
      useFrozenCommand({
        execute,
        isDefiniteRefusal: (err) => Boolean((err as { definite?: boolean }).definite),
      }),
    );

    await act(async () => {
      await expect(result.current.submit({ x: 1 })).rejects.toThrow("timeout");
    });
    expect(result.current.status).toBe("unknown");

    await act(async () => {
      await expect(result.current.replay()).rejects.toThrow("conflict");
    });
    expect(result.current.status).toBe("unknown");
    expect(result.current.indeterminate).toBe(true);
  });

  it("FC-8: coalesces concurrent replay() calls and settles safely if unmounted mid-flight", async () => {
    let resolveReplay!: (val: string) => void;
    let calls = 0;
    const execute = vi.fn(
      () =>
        new Promise<string>((resolve, reject) => {
          calls += 1;
          if (calls === 1) reject(new Error("dropped"));
          else resolveReplay = resolve;
        }),
    );
    const { result, unmount } = renderHook(() => useFrozenCommand({ execute }));

    await act(async () => {
      await expect(result.current.submit({ id: 1 })).rejects.toThrow("dropped");
    });

    let r1!: Promise<string>;
    let r2!: Promise<string>;
    act(() => {
      r1 = result.current.replay();
      r2 = result.current.replay();
    });
    expect(r1).toBe(r2);
    expect(calls).toBe(2);

    unmount();
    resolveReplay("settled-after-unmount");
    await expect(r1).resolves.toBe("settled-after-unmount");
  });
});
