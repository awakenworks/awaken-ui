import { useRef, useState } from "react";
import {
  Button,
  CommandPalette,
  FormDrawer,
  Tooltip,
  TooltipProvider,
  type CommandPaletteItem,
} from "../src/core/index.js";
import familyTheme from "../src/styles/family.css?raw";

const PALETTE_ITEMS: readonly CommandPaletteItem[] = [
  {
    id: "open-audit",
    label: "打开审计日志",
    description: "Inspect workspace audit history and policy revisions",
    group: "Navigation",
    shortcut: ["⌘", "L"],
    keywords: ["audit", "logs", "shenji"],
  },
  {
    id: "locked-action",
    label: "Archive workspace (locked)",
    description: "Disabled action skipped during keyboard navigation",
    group: "Navigation",
    disabled: true,
  },
  {
    id: "publish-policy",
    label: "发布工作区策略",
    description: "Review and publish updated delegation rules",
    group: "Actions",
    shortcut: ["G", "P"],
    keywords: ["publish", "policy", "fabu"],
  },
];

const UNLAYERED_CONSUMER_STYLES = `
/* Simulates a consuming product's unlayered stylesheet overriding @awaken/ui without !important */
.demo-layer-ghost-override {
  border-color: rgb(15, 118, 110);
}

/* Simulates a consuming product's unlayered global focus ring */
:focus-visible {
  outline: 2px solid rgb(220, 38, 38);
  outline-offset: 2px;
}
`;

export function V027Gallery() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [selectedCommand, setSelectedCommand] = useState("None");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [alias, setAlias] = useState("");
  const paletteOpener = useRef<HTMLButtonElement | null>(null);
  const drawerOpener = useRef<HTMLButtonElement | null>(null);

  return (
    <TooltipProvider delay={0} closeDelay={0}>
      <main className="gallery" style={{ display: "grid", gap: "1.5rem", padding: "1.5rem" }}>
        <style>{familyTheme}</style>
        <style>{UNLAYERED_CONSUMER_STYLES}</style>

        <header>
          <h1>v0.27 Contract Harness</h1>
          <p>
            Exercises CSS @layer cascade isolation, CommandPalette focus &amp; IME rules,
            Tooltip ARIA preservation, and FormDrawer footer geometry.
          </p>
        </header>

        <section aria-label="CSS layer cascade fixture">
          <h2>CSS @layer override</h2>
          <div className="gallery__row">
            <Button
              type="button"
              variant="ghost"
              className="demo-layer-ghost-override"
            >
              Layered ghost override
            </Button>
          </div>
        </section>

        <section aria-label="Overlay contract triggers">
          <h2>Overlays &amp; Tooltip</h2>
          <div className="gallery__row">
            <Button
              ref={paletteOpener}
              type="button"
              onClick={() => setPaletteOpen(true)}
            >
              Open command palette
            </Button>

            <Tooltip content="Synchronizes workspace status across active agents">
              <Button
                type="button"
                aria-describedby="pre-existing-desc"
              >
                Inspect tooltip
              </Button>
            </Tooltip>

            <Button
              ref={drawerOpener}
              type="button"
              onClick={() => setDrawerOpen(true)}
            >
              Open short form drawer
            </Button>
          </div>
          <p id="pre-existing-desc">Pre-existing control description</p>
          <p>
            Last command: <output aria-label="Selected command">{selectedCommand}</output>
          </p>
        </section>

        <CommandPalette
          open={paletteOpen}
          onOpenChange={setPaletteOpen}
          items={PALETTE_ITEMS}
          restoreFocusTo={paletteOpener}
          onSelect={(item) => {
            setSelectedCommand(item.label);
            setPaletteOpen(false);
          }}
          labels={{
            title: "Workspace commands",
            placeholder: "Search commands or 汉字...",
            empty: "No matching commands",
            footerHint: "Use ↑↓ and Enter",
            close: "Close command palette",
          }}
        />

        <FormDrawer
          open={drawerOpen}
          onOpenChange={(next) => {
            setDrawerOpen(next);
            if (!next) setAlias("");
          }}
          title="Short workspace form"
          description="Verifies footer pins flush to the drawer bottom even with one field."
          dirty={alias.length > 0}
          restoreFocusTo={drawerOpener}
          onSubmit={(event) => {
            event.preventDefault();
            setDrawerOpen(false);
            setAlias("");
          }}
        >
          <label className="gallery__field">
            Workspace alias
            <input
              aria-label="Workspace alias"
              value={alias}
              onChange={(event) => setAlias(event.target.value)}
            />
          </label>
          <div>
            <Tooltip content="Aliases are normalized to lowercase kebab-case">
              <Button type="button" variant="secondary" size="sm">
                Alias format help
              </Button>
            </Tooltip>
          </div>
        </FormDrawer>
      </main>
    </TooltipProvider>
  );
}
