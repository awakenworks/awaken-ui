import { useEffect, useRef, useState } from "react";
import { Button, Drawer, TextAreaField, TextField, useConfirm } from "../src/index.js";

declare global { interface Window { drawerDetailLifecycle?: { mounts: number; unmounts: number } } }

function RetainedContent() {
  const confirm = useConfirm();
  useEffect(() => {
    const lifecycle = window.drawerDetailLifecycle ??= { mounts: 0, unmounts: 0 };
    lifecycle.mounts += 1;
    return () => { lifecycle.unmounts += 1; };
  }, []);
  return <><TextAreaField label="Retained detail draft" defaultValue="Unsent" />
    <Button onClick={() => void confirm({ title: "Review detail change?", description: "This is a UI-only confirmation.",
      confirmLabel: "Confirm change", cancelLabel: "Keep editing" })}>Review change</Button></>;
}

/** The caller chooses a placement; Drawer alone owns the popup and focus. */
export function DrawerDetailsGallery() {
  const [wide, setWide] = useState(window.innerWidth >= 1000);
  const [open, setOpen] = useState(false);
  const [hasRow, setHasRow] = useState(true);
  const [inScope, setInScope] = useState(true);
  const opener = useRef<HTMLButtonElement>(null);
  const fallback = useRef<HTMLHeadingElement>(null);
  const dock = useRef<HTMLElement | null>(null);
  const target = { get current() { return opener.current?.isConnected ? opener.current : fallback.current; } };
  useEffect(() => {
    const resize = () => setWide(window.innerWidth >= 1000);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);
  return <main style={{ padding: "var(--ui-space-4)", display: "grid", gap: "var(--ui-space-4)", gridTemplateColumns: wide ? "minmax(0,1fr) minmax(20rem,24rem)" : "minmax(0,1fr)" }}>
    <section><h1 ref={fallback} tabIndex={-1}>Original detail list</h1>
      {hasRow ? <Button ref={opener} onClick={() => setOpen(true)}>Open retained detail</Button> : null}
      <TextField label="Other page input" />
      <Button onClick={() => setHasRow(false)}>Remove original row</Button>
      <Button onClick={() => setInScope(false)}>End detail scope</Button>
    </section>
    <aside ref={dock} aria-label="Detail dock" hidden={!wide} />
    {inScope ? <Drawer open={open} onOpenChange={setOpen} keepMounted presentation={wide ? "inline" : "overlay"}
      inlineBehavior="dismissible" inlineContainer={dock} restoreFocusTo={target} title="Retained details" closeLabel="Close retained details">
      <RetainedContent />
    </Drawer> : null}
  </main>;
}
