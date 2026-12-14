import { useRef, useState } from "react";
import {
  AdaptiveDetailPanel,
  Button,
  ChatDraftHandoffBanner,
  ConfirmCard,
  CopilotDock,
  Dialog,
  TaskTrayProvider,
  useDraftHandoff,
  useTaskTray,
  VerifiedCitationBar,
  type ConfirmCardState,
  type IncomingDraftPrompt,
} from "../src/index.js";

function Tier1Harness() {
  const tray = useTaskTray();
  const [confirmState, setConfirmState] = useState<ConfirmCardState>("preview");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [dockOpen, setDockOpen] = useState(false);
  const [contextLabel, setContextLabel] = useState("Issues");
  const [draft, setDraft] = useState("Initial unsent user draft");
  const [incoming, setIncoming] = useState<IncomingDraftPrompt | null>(null);
  const [detailNote, setDetailNote] = useState("");
  const detailOpener = useRef<HTMLButtonElement | null>(null);

  const handoff = useDraftHandoff({
    draft,
    setDraft,
    incomingDraft: incoming,
    onResolved: () => setIncoming(null),
  });

  return (
    <main className="gallery" style={{ display: "grid", gap: "1.5rem", padding: "1.5rem" }}>
      <h1>Tier 1 Shared Primitives</h1>

      <section aria-label="ConfirmCard demo">
        <ConfirmCard
          state={confirmState}
          headline="Publish workspace policy"
          summary="Switch visibility from private to public read-only."
          irreversible
          riskNotice="Verify no confidential records remain visible."
          actorLabel="Alice"
          baselineRevision="v7"
          changes={[
            { key: "vis", label: "Visibility", before: "Private", after: "Public read", source: "Scope policy" },
          ]}
          receiptSummary="Committed revision v8"
          onConfirm={() => setConfirmState("applied")}
          onCancel={() => setConfirmState("cancelled")}
          onRefresh={() => setConfirmState("preview")}
          onRetryOriginal={() => setConfirmState("applied")}
        />
      </section>

      <section aria-label="Citations demo">
        <VerifiedCitationBar
          items={[
            { id: "ok", label: "awf:invoice/inv-42", verified: true, href: "#inv-42" },
            { id: "bad", label: "#999", verified: false, href: "#blocked" },
            { id: "xss", label: "#777", verified: true, href: "javascript:alert(1)" },
          ]}
        />
      </section>

      <section aria-label="Overlay and TaskTray controls" style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem" }}>
        <Button
          type="button"
          onClick={() => tray.startTask({ id: "t1", label: "Publishing bundle", originHref: "#origin" })}
        >
          Start slow task
        </Button>
        <Button
          type="button"
          onClick={() => tray.failTask("t1", "Policy check failed")}
        >
          Fail task
        </Button>
        <Button type="button" onClick={() => setDialogOpen(true)}>
          Open modal dialog
        </Button>
        <Button ref={detailOpener} type="button" onClick={() => setDetailOpen(true)}>
          Open detail panel
        </Button>
        <Button type="button" onClick={() => setDockOpen((v) => !v)}>
          Toggle copilot dock
        </Button>
        <Button type="button" onClick={() => setContextLabel("Runs")}>
          Switch dock context
        </Button>
        <Button
          type="button"
          onClick={() => setIncoming({ id: `handoff-${Date.now()}`, text: "Cmd+K prompt" })}
        >
          Trigger draft handoff
        </Button>
      </section>

      <section aria-label="Draft handoff demo">
        <ChatDraftHandoffBanner
          conflict={handoff.conflict}
          onReplace={handoff.replaceWithIncoming}
          onKeep={handoff.keepCurrentDraft}
        />
        <textarea
          aria-label="Composer draft"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
        />
      </section>

      <AdaptiveDetailPanel
        open={detailOpen}
        onOpenChange={setDetailOpen}
        title="Execution detail"
        closeLabel="Close detail"
        restoreFocusTo={detailOpener}
      >
        <label>
          Detail note
          <input
            aria-label="Detail note"
            value={detailNote}
            onChange={(e) => setDetailNote(e.target.value)}
          />
        </label>
      </AdaptiveDetailPanel>

      <CopilotDock
        open={dockOpen}
        onOpenChange={setDockOpen}
        title="Copilot assistant"
        activeContextLabel={contextLabel}
      >
        <p>Persistent assistant thread</p>
      </CopilotDock>

      <Dialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title="Confirm action"
        closeLabel="Close dialog"
      >
        <Button type="button" onClick={() => setDialogOpen(false)}>
          Save modal
        </Button>
      </Dialog>
    </main>
  );
}

export function Tier1Gallery() {
  return (
    <TaskTrayProvider timings={{ revealDelayMs: 50, reassuranceDelayMs: 5_000, autoDismissMs: 0 }}>
      <Tier1Harness />
    </TaskTrayProvider>
  );
}
