import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { describe, expect, it } from "vitest";
import {
  DEFAULT_SESSION_DRAFT_TTL_MS,
  DEFAULT_TASK_TRAY_TIMINGS,
  buildPatchUndoSnapshot,
  canOverwriteField,
  clearSessionDraft,
  collectCitationTokens,
  computeDeadlineStatus,
  computeInlineDiffSegments,
  deriveConfirmCardState,
  diffStructuredObjects,
  filterEffectiveDiffRows,
  filterProtectedAiPatch,
  formatDeadlineDuration,
  isSensitiveKey,
  orderContextRows,
  peekSessionDraft,
  redactSensitive,
  resolveInitialPatchSelection,
  sanitizeCitationHref,
  saveSessionDraft,
  selectVisibleTasks,
  stripBoundedContextBlock,
  summarizeContextPanel,
  takeSessionDraft,
  toneForConfirmState,
  verifyCitationsInText,
} from "../src/pure/index.js";

const pkgRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");

describe("@awaken/ui/pure — framework-agnostic pure runtime", () => {
  it("runs session draft, redaction, structured diff, deadline, context, citation, protection, confirm, and task-tray utilities cleanly", () => {
    expect(DEFAULT_SESSION_DRAFT_TTL_MS).toBe(3_600_000);
    saveSessionDraft("pure-test", "Draft body");
    expect(peekSessionDraft("pure-test")).toBe("Draft body");
    expect(takeSessionDraft("pure-test")).toBe("Draft body");
    expect(peekSessionDraft("pure-test")).toBeNull();
    clearSessionDraft("pure-test");

    expect(isSensitiveKey("api_token")).toBe(true);
    expect(isSensitiveKey("user_id")).toBe(false);
    expect(redactSensitive({ api_token: "secret-123", name: "Alice" })).toEqual({
      api_token: "[redacted]",
      name: "Alice",
    });

    const diff = diffStructuredObjects(
      { role: "viewer", secret: "old-secret" },
      { role: "admin", secret: "new-secret" },
    );
    expect(diff).toEqual([
      { path: "role", kind: "changed", before: "viewer", after: "admin" },
    ]);

    const deadline = computeDeadlineStatus({
      startedAtMs: 1_000,
      dueAtMs: 1_000 + 60_000,
      nowMs: 1_000 + 45_000,
      warnThresholdMs: 20_000,
    });
    expect(deadline.state).toBe("warning");
    expect(formatDeadlineDuration(90_000)).toBe("1m");
    expect(formatDeadlineDuration(135 * 60_000)).toBe("2h 15m");

    const rows = orderContextRows([
      { id: "ok", label: "Primary", status: "connected" },
      { id: "warn", label: "Webhook", status: "attention" },
    ]);
    expect(rows.map((r) => r.id)).toEqual(["warn", "ok"]);
    expect(summarizeContextPanel({ groups: [{ id: "g1", title: "Infra", rows }] }).attentionCount).toBe(1);

    const tokens = collectCitationTokens([{ id: "inv-42" }]);
    const citations = verifyCitationsInText("See inv-42 and inv-99", tokens, [
      {
        kind: "invoice",
        pattern: /inv-\d+/g,
        resolveHref: (id) => `/invoices/${id}`,
      },
    ]);
    expect(citations).toEqual([
      { id: "inv-42", label: "inv-42", verified: true, href: "/invoices/inv-42", kind: "invoice" },
      { id: "inv-99", label: "inv-99", verified: false, href: undefined, kind: "invoice" },
    ]);
    expect(sanitizeCitationHref("javascript:alert(1)")).toBeUndefined();
    expect(sanitizeCitationHref("https://awakenworks.com/docs")).toBe("https://awakenworks.com/docs");

    expect(
      canOverwriteField({ allowAiOverwrite: true, humanEdited: false, boundValue: "v1" }, "v2"),
    ).toBe(false);
    expect(
      filterProtectedAiPatch(
        { title: "AI title", body: "AI body" },
        { title: "Human title", body: "Initial" },
        {
          title: { allowAiOverwrite: false, humanEdited: true, boundValue: "Human title" },
          body: { allowAiOverwrite: true, humanEdited: false, boundValue: "Initial" },
        },
      ),
    ).toEqual({
      applied: { body: "AI body" },
      protectedKeys: ["title"],
    });

    expect(deriveConfirmCardState({ commandStatus: "refused", refusalKind: "stale" })).toBe("stale");
    expect(toneForConfirmState("stale")).toBe("warning");
    expect(
      filterEffectiveDiffRows([
        { key: "same", label: "Same", before: "1", after: "1" },
        { key: "changed", label: "Changed", before: "1", after: "0" },
      ]),
    ).toHaveLength(1);

    const visible = selectVisibleTasks(
      [{ id: "t1", label: "Build", status: "running", startedAt: 0 }],
      DEFAULT_TASK_TRAY_TIMINGS.reassuranceDelayMs + 500,
    );
    expect(visible).toHaveLength(1);
    expect(visible[0]?.showReassurance).toBe(true);

    expect(
      resolveInitialPatchSelection([
        { field: "title", label: "Title", before: "a", after: "b" },
      ]),
    ).toEqual(["title"]);
    expect(
      buildPatchUndoSnapshot({ title: "orig" }, [
        { field: "title", label: "Title", before: "a", after: "b" },
      ]),
    ).toEqual({ title: "orig" });
    expect(computeInlineDiffSegments("a b", "a c")).toHaveLength(3);
    expect(stripBoundedContextBlock("hi [S]meta[E]", "[S]", "[E]")).toBe("hi");
  });

  it("declares react and react-dom as optional peerDependencies in package.json", () => {
    const pkg = JSON.parse(readFileSync(resolve(pkgRoot, "package.json"), "utf8")) as {
      peerDependenciesMeta?: Record<string, { optional?: boolean }>;
    };
    expect(pkg.peerDependenciesMeta?.react?.optional).toBe(true);
    expect(pkg.peerDependenciesMeta?.["react-dom"]?.optional).toBe(true);
  });

  it("loads dist/pure/index.js in pure Node.js without importing react, react-dom, or @base-ui/react", () => {
    const distPure = resolve(pkgRoot, "dist/pure/index.js");
    if (!existsSync(distPure)) return;

    const loaderHook = `
      export async function resolve(specifier, context, nextResolve) {
        if (
          specifier === "react"
          || specifier.startsWith("react/")
          || specifier === "react-dom"
          || specifier.startsWith("react-dom/")
          || specifier.startsWith("@base-ui/react")
        ) {
          throw new Error("Forbidden runtime import in @awaken/ui/pure: " + specifier);
        }
        return nextResolve(specifier, context);
      }
    `;
    const hookUrl = `data:text/javascript;base64,${Buffer.from(loaderHook).toString("base64")}`;
    const entryUrl = pathToFileURL(distPure).href;
    const script = `
      import { register } from "node:module";
      register(${JSON.stringify(hookUrl)});
      const pure = await import(${JSON.stringify(entryUrl)});
      const keys = Object.keys(pure).sort();
      if (!keys.includes("redactSensitive") || !keys.includes("diffStructuredObjects")) {
        throw new Error("Missing expected pure exports: " + keys.join(","));
      }
      const redacted = pure.redactSensitive({ secretKey: "abc", ok: 1 });
      if (redacted.secretKey !== "[redacted]" || redacted.ok !== 1) {
        throw new Error("Unexpected redaction output");
      }
      console.log(JSON.stringify({ count: keys.length }));
    `;
    const stdout = execFileSync(process.execPath, ["--input-type=module", "-e", script], {
      encoding: "utf8",
    });
    const parsed = JSON.parse(stdout.trim()) as { count: number };
    expect(parsed.count).toBeGreaterThanOrEqual(19);
  });
});
