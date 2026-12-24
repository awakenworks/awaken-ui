import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ChatComposer } from "../src/ai/index.js";
import {
  AppearanceMenuGroup,
  AwakenUiProvider,
  DataGrid,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  ResizableSplitPane,
  ToastProvider,
  useToast,
  useUiAppearance,
} from "../src/core/index.js";
import { zhCNUiLabels } from "../src/i18n/zh-cn.js";

describe("v0.39.0 UX & persistence primitives", () => {
  beforeEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.density;
  });

  it("persists ResizableSplitPane ratio via storageKey and restores on remount", () => {
    const key = "test-split-ratio";
    const { unmount } = render(
      <ResizableSplitPane
        storageKey={key}
        defaultRatio={60}
        step={5}
        start={<div>Start</div>}
        end={<div>End</div>}
      />,
    );
    const sep = screen.getByRole("separator");
    expect(sep).toHaveAttribute("aria-valuenow", "60");
    fireEvent.keyDown(sep, { key: "ArrowRight" });
    expect(sep).toHaveAttribute("aria-valuenow", "65");
    expect(window.localStorage.getItem(key)).toBe("65");
    unmount();

    render(
      <ResizableSplitPane
        storageKey={key}
        defaultRatio={60}
        start={<div>Start</div>}
        end={<div>End</div>}
      />,
    );
    expect(screen.getByRole("separator")).toHaveAttribute("aria-valuenow", "65");
  });

  it("persists DataGrid hidden columns via columnVisibilityStorageKey and renders idle sort cue", () => {
    const key = "test-grid-cols";
    window.localStorage.setItem(key, JSON.stringify(["owner"]));
    render(
      <DataGrid
        rows={[{ id: "1", title: "Alpha", owner: "Lin" }]}
        rowKey={(r) => r.id}
        columnVisibility
        columnVisibilityStorageKey={key}
        columns={[
          { key: "title", header: "Title", sortValue: (r) => r.title, cell: (r) => r.title },
          { key: "owner", header: "Owner", cell: (r) => r.owner },
        ]}
      />,
    );
    expect(screen.getByText("Alpha")).toBeInTheDocument();
    expect(screen.queryByText("Lin")).not.toBeInTheDocument();
    const sortBtn = screen.getByRole("button", { name: "Title" });
    expect(sortBtn.querySelector(".ui-data-grid__sort-indicator")).toHaveAttribute("data-active", "false");
  });

  it("deduplicates toasts by dedupeKey, enforces maxVisible, and applies placement + testId", () => {
    function Trigger() {
      const toast = useToast();
      return (
        <div>
          <button type="button" onClick={() => toast.push({ message: "Saved", dedupeKey: "save", testId: "toast-save" })}>
            PushDup
          </button>
          <button type="button" onClick={() => toast.push({ message: "One" })}>Push1</button>
          <button type="button" onClick={() => toast.push({ message: "Two" })}>Push2</button>
          <button type="button" onClick={() => toast.push({ message: "Three" })}>Push3</button>
        </div>
      );
    }

    render(
      <ToastProvider maxVisible={2} placement="top-end">
        <Trigger />
      </ToastProvider>,
    );

    const region = screen.getByRole("region");
    expect(region).toHaveAttribute("data-placement", "top-end");

    fireEvent.click(screen.getByText("PushDup"));
    fireEvent.click(screen.getByText("PushDup"));
    expect(screen.getAllByTestId("toast-save")).toHaveLength(1);
    expect(screen.getByTestId("toast-save")).toHaveTextContent("Saved (×2)");

    fireEvent.click(screen.getByText("Push1"));
    fireEvent.click(screen.getByText("Push2"));
    expect(screen.getAllByRole("status")).toHaveLength(2);
    expect(screen.queryByTestId("toast-save")).not.toBeInTheDocument();
  });

  it("forwards ChatComposer testIds to textarea, send button, and stop button", () => {
    const onStop = vi.fn();
    render(
      <ChatComposer
        value="hello"
        onChange={() => {}}
        onSubmit={() => {}}
        onStop={onStop}
        busy
        placeholder="Ask..."
        ariaLabel="Prompt"
        sendLabel="Send"
        stopLabel="Stop"
        testIds={{ input: "custom-input", send: "custom-send", stop: "custom-stop" }}
      />,
    );
    expect(screen.getByTestId("custom-input")).toHaveValue("hello");
    expect(screen.getByTestId("custom-send")).toBeDisabled();
    fireEvent.click(screen.getByTestId("custom-stop"));
    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it("persists theme and density via useUiAppearance and renders localized AppearanceMenuGroup", () => {
    function Demo() {
      const appearance = useUiAppearance({
        themeStorageKey: "rd-theme",
        densityStorageKey: "rd-density",
      });
      return (
        <DropdownMenu defaultOpen>
          <DropdownMenuTrigger>
            <button type="button">Menu</button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <AppearanceMenuGroup
              theme={appearance.theme}
              onThemeChange={appearance.setTheme}
              density={appearance.density}
              onDensityChange={appearance.setDensity}
            />
          </DropdownMenuContent>
        </DropdownMenu>
      );
    }

    render(
      <AwakenUiProvider labels={zhCNUiLabels}>
        <Demo />
      </AwakenUiProvider>,
    );

    expect(screen.getByText("外观主题")).toBeInTheDocument();
    expect(screen.getByText("界面密度")).toBeInTheDocument();
    fireEvent.click(screen.getByTestId("appearance-theme-dark"));
    fireEvent.click(screen.getByTestId("appearance-density-compact"));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.dataset.density).toBe("compact");
    expect(window.localStorage.getItem("rd-theme")).toBe("dark");
    expect(window.localStorage.getItem("rd-density")).toBe("compact");
  });
});
