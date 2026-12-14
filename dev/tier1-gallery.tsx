import { useRef, useState } from "react";
import {
  AdaptiveDetailPanel,
  Button,
  ChatDraftHandoffBanner,
  ConfirmCard,
  ContextPanel,
  CopilotDock,
  DeadlineMeter,
  Dialog,
  FormDrawer,
  ProblemNotice,
  StickyActionBar,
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
  const [formOpen, setFormOpen] = useState(false);
  const [formName, setFormName] = useState("");
  const [contextExpanded, setContextExpanded] = useState(true);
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
        <Button type="button" onClick={() => setFormOpen(true)}>
          Open form drawer
        </Button>
      </section>

      <section aria-label="ProblemNotice and DeadlineMeter demo" style={{ display: "grid", gap: "1rem" }}>
        <ProblemNotice
          severity="warning"
          title="Baseline changed before saving"
          summary="Refresh the latest version and review differences before retrying."
          primaryAction={{ label: "Refresh baseline", onClick: () => undefined }}
          secondaryAction={{ label: "Documentation", href: "#docs" }}
          diagnosticId="diag-025-ref"
        />
        <DeadlineMeter
          startedAtMs={1_000_000}
          dueAtMs={1_000_000 + 4 * 3_600_000}
          nowMs={1_000_000 + 3 * 3_600_000 + 1_200_000}
        />
      </section>

      <section aria-label="Grouped ContextPanel demo">
        <ContextPanel
          title="Environment readiness"
          collapsedSummary="1 blocker · 2 groups"
          expanded={contextExpanded}
          onExpandedChange={setContextExpanded}
          blockers={[
            {
              id: "b1",
              title: "Credentials missing",
              body: "Configure a workspace credential to resume automated runs.",
              action: { label: "Configure now", href: "#configure" },
            },
          ]}
          groups={[
            {
              id: "connections",
              title: "Connections",
              rows: [
                { id: "c1", label: "Primary provider", value: "Ready", status: "connected", href: "#provider" },
                { id: "c2", label: "Webhook relay", value: "Token expired", status: "attention", href: "#relay" },
              ],
            },
          ]}
        />
      </section>

      <StickyActionBar status={<span>Draft synchronized</span>} ariaLabel="Sticky review bar">
        <Button type="button" variant="ghost">Reset</Button>
        <Button type="button" variant="primary">Approve changes</Button>
      </StickyActionBar>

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

      <FormDrawer
        open={formOpen}
        onOpenChange={(next) => {
          setFormOpen(next);
          if (!next) setFormName("");
        }}
        title="Configure webhook"
        dirty={formName.length > 0}
        onSubmit={(event) => {
          event.preventDefault();
          setFormOpen(false);
          setFormName("");
        }}
      >
        <label>
          Webhook URL
          <input
            aria-label="Webhook URL"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
          />
        </label>
      </FormDrawer>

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
