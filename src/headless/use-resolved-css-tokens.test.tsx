import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { readCssCustomProperties, useResolvedCssTokens } from "./use-resolved-css-tokens.js";

function TokenProbe() {
  const tokens = useResolvedCssTokens(
    ["--ui-viz-1", "--ui-color-surface"] as const,
    { "--ui-viz-1": "#0f6f7b", "--ui-color-surface": "#ffffff" },
  );
  return (
    <div>
      <span data-testid="viz-1">{tokens["--ui-viz-1"]}</span>
      <span data-testid="surface">{tokens["--ui-color-surface"]}</span>
    </div>
  );
}

describe("useResolvedCssTokens", () => {
  afterEach(() => {
    cleanup();
    document.documentElement.removeAttribute("data-theme");
    document.documentElement.style.cssText = "";
  });

  it("falls back when custom properties are unset and reads live computed tokens when present", () => {
    expect(
      readCssCustomProperties(["--ui-viz-1", "--ui-viz-2"] as const, {
        "--ui-viz-1": "#111111",
        "--ui-viz-2": "#222222",
      }),
    ).toEqual({
      "--ui-viz-1": "#111111",
      "--ui-viz-2": "#222222",
    });

    document.documentElement.style.setProperty("--ui-viz-1", "#38bdf8");
    expect(
      readCssCustomProperties(["--ui-viz-1"] as const, { "--ui-viz-1": "#111111" }),
    ).toEqual({
      "--ui-viz-1": "#38bdf8",
    });
  });

  it("re-resolves tokens reactively when data-theme or inline style attributes mutate", async () => {
    render(<TokenProbe />);
    expect(screen.getByTestId("viz-1")).toHaveTextContent("#0f6f7b");

    await act(async () => {
      document.documentElement.style.setProperty("--ui-viz-1", "#60a5fa");
      document.documentElement.setAttribute("data-theme", "dark");
      await Promise.resolve();
    });

    expect(screen.getByTestId("viz-1")).toHaveTextContent("#60a5fa");
  });
});
