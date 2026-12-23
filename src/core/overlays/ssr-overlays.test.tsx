import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AlertDialog } from "./alert-dialog.js";
import { Dialog } from "./dialog.js";
import { Drawer } from "./drawer.js";

describe("Overlay SSR / non-portal fallback", () => {
  it("renders semantic Dialog, Drawer, and AlertDialog markup when portal=false", () => {
    const dialogHtml = renderToStaticMarkup(
      <Dialog
        open
        portal={false}
        onOpenChange={vi.fn()}
        title="Inspect telemetry"
        description="Live payload"
        data-testid="ssr-dialog"
      >
        <p>Dialog body</p>
      </Dialog>,
    );
    expect(dialogHtml).toContain('role="dialog"');
    expect(dialogHtml).toContain('aria-modal="true"');
    expect(dialogHtml).toContain('data-testid="ssr-dialog"');
    expect(dialogHtml).toContain("Inspect telemetry");
    expect(dialogHtml).toContain("Dialog body");

    expect(
      renderToStaticMarkup(
        <Dialog open={false} portal={false} onOpenChange={vi.fn()} title="Hidden">
          <p>None</p>
        </Dialog>,
      ),
    ).toBe("");

    const drawerHtml = renderToStaticMarkup(
      <Drawer open portal={false} onOpenChange={vi.fn()} title="Details drawer" data-testid="ssr-drawer">
        <p>Drawer content</p>
      </Drawer>,
    );
    expect(drawerHtml).toContain('role="dialog"');
    expect(drawerHtml).toContain('data-testid="ssr-drawer"');
    expect(drawerHtml).toContain("Drawer content");

    const alertHtml = renderToStaticMarkup(
      <AlertDialog
        open
        portal={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
        title="Revoke lease"
        confirmLabel="Revoke"
        cancelLabel="Cancel"
        danger
      />,
    );
    expect(alertHtml).toContain('role="alertdialog"');
    expect(alertHtml).toContain("Revoke lease");
  });
});
