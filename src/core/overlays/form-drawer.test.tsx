import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UiLabelsProvider } from "../primitives/ui-labels.js";
import { FormDrawer, useDirtyOverlayGuard } from "./form-drawer.js";

/**
 * Cause/Effect Decision Table for FormDrawer & useDirtyOverlayGuard:
 * - FD-1: Headless guard closes when !dirty, arms discard when dirty, blocks when locked
 * - FD-2: Pristine FormDrawer closes immediately on Cancel or Close
 * - FD-3: Dirty FormDrawer intercepts Cancel/Close and reveals inline discard alert without losing inputs
 * - FD-4: Keep editing cancels alert; Discard changes closes drawer
 * - FD-5: Submitting state locks dismissal and disables Save/Cancel
 * - FD-6: Auto-generated formId connects footer submit button to body form onSubmit & supports i18n labels
 */
describe("FormDrawer & useDirtyOverlayGuard", () => {
  it("FD-1: headless guard transitions deterministically across pristine, dirty, and locked states", () => {
    const onClose = vi.fn();
    const { result, rerender } = renderHook(
      ({ dirty, locked }) => useDirtyOverlayGuard({ dirty, locked, onClose }),
      { initialProps: { dirty: false, locked: false } },
    );

    act(() => {
      expect(result.current.requestClose()).toBe(true);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(result.current.confirmingDiscard).toBe(false);

    rerender({ dirty: true, locked: false });
    act(() => {
      expect(result.current.requestClose()).toBe(false);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(result.current.confirmingDiscard).toBe(true);

    act(() => {
      result.current.cancelDiscard();
    });
    expect(result.current.confirmingDiscard).toBe(false);

    rerender({ dirty: true, locked: true });
    act(() => {
      expect(result.current.requestClose()).toBe(false);
      result.current.confirmDiscard();
    });
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender({ dirty: true, locked: false });
    act(() => {
      result.current.confirmDiscard();
    });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it("FD-2: closes immediately when pristine", () => {
    const onOpenChange = vi.fn();
    render(
      <FormDrawer open onOpenChange={onOpenChange} title="Edit item" dirty={false}>
        <input aria-label="Item name" defaultValue="Alpha" />
      </FormDrawer>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("FD-3 & FD-4: intercepts dirty dismissal, retains input on Keep editing, and closes on Discard", () => {
    const onOpenChange = vi.fn();
    render(
      <FormDrawer open onOpenChange={onOpenChange} title="Edit policy" dirty>
        <input aria-label="Policy name" defaultValue="Unsaved draft" />
      </FormDrawer>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByRole("alert")).toHaveTextContent("You have unsaved changes. Discard them?");
    expect(screen.getByLabelText("Policy name")).toHaveValue("Unsaved draft");

    fireEvent.click(screen.getByRole("button", { name: "Keep editing" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(onOpenChange).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Close form" }));
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Discard changes" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("FD-5 & FD-6: wires footer submit to form, locks close while submitting, and supports custom labels", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const onOpenChange = vi.fn();
    const { rerender } = render(
      <FormDrawer
        open
        onOpenChange={onOpenChange}
        title="配置连接器"
        dirty
        onSubmit={onSubmit}
        footerStart={<span>自动保存已关闭</span>}
        labels={{
          close: "关闭表单",
          submit: "保存配置",
          cancel: "取消",
          discardPrompt: "有未保存更改，确认放弃？",
          confirmDiscard: "放弃更改",
          keepEditing: "继续编辑",
        }}
      >
        <input aria-label="Endpoint" defaultValue="https://api.example.com" />
      </FormDrawer>,
    );

    expect(screen.getByText("自动保存已关闭")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "保存配置" }));
    expect(onSubmit).toHaveBeenCalledTimes(1);

    rerender(
      <FormDrawer
        open
        onOpenChange={onOpenChange}
        title="配置连接器"
        dirty
        submitting
        onSubmit={onSubmit}
        labels={{ close: "关闭表单", submit: "保存配置", cancel: "取消" }}
      >
        <input aria-label="Endpoint" defaultValue="https://api.example.com" />
      </FormDrawer>,
    );
    expect(screen.getByRole("button", { name: "取消" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "关闭表单" }));
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("FD-7: inherits discard prompt and button labels from UiLabelsProvider.formDrawer", () => {
    const onOpenChange = vi.fn();
    render(
      <UiLabelsProvider
        labels={{
          cancel: "Abort",
          formDrawer: {
            discardPrompt: "Unsaved edits exist. Drop them?",
            confirmDiscard: "Drop edits",
            keepEditing: "Continue",
          },
        }}
      >
        <FormDrawer open onOpenChange={onOpenChange} title="Edit" dirty>
          <input aria-label="Field" defaultValue="x" />
        </FormDrawer>
      </UiLabelsProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Abort" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Unsaved edits exist. Drop them?");
    expect(screen.getByRole("button", { name: "Continue" })).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "Drop edits" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("FD-8: forwards submitButtonProps, cancelButtonProps, and stable data-slot hooks", () => {
    const onSubmit = vi.fn((event: React.FormEvent) => event.preventDefault());
    const onCancelClick = vi.fn();
    const onOpenChange = vi.fn();
    render(
      <FormDrawer
        open
        onOpenChange={onOpenChange}
        title="Configure rule"
        onSubmit={onSubmit}
        submitButtonProps={{ "data-testid": "btn-save-rule" } as Record<string, unknown>}
        cancelButtonProps={{ onClick: onCancelClick }}
      >
        <input aria-label="Rule name" defaultValue="Rule A" />
      </FormDrawer>,
    );

    const submitBtn = screen.getByTestId("btn-save-rule");
    expect(submitBtn).toHaveAttribute("data-slot", "form-drawer-submit");
    fireEvent.click(submitBtn);
    expect(onSubmit).toHaveBeenCalledTimes(1);

    const cancelBtn = screen.getByRole("button", { name: "Cancel" });
    expect(cancelBtn).toHaveAttribute("data-slot", "form-drawer-cancel");
    fireEvent.click(cancelBtn);
    expect(onCancelClick).toHaveBeenCalledTimes(1);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
