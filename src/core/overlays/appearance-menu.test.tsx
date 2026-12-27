import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { useUiAppearance } from "./appearance-menu.js";

function AppearanceHarness() {
  const ap = useUiAppearance({
    brand: "demo-brand",
    defaultTheme: "dark",
    defaultDensity: "compact",
    themeStorageKey: "test.theme",
    densityStorageKey: "test.density",
    themeAttrMap: { light: "daylight", dark: "dark" },
  });
  return (
    <div>
      <span data-testid="resolved">{ap.resolvedTheme}</span>
      <span data-testid="density">{ap.density}</span>
      <button type="button" onClick={() => ap.setTheme("light")}>
        to-light
      </button>
      <button type="button" onClick={() => ap.setDensity("comfortable")}>
        to-comfortable
      </button>
    </div>
  );
}

describe("useUiAppearance", () => {
  afterEach(() => {
    window.localStorage.clear();
    delete document.documentElement.dataset.brand;
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.density;
  });

  it("applies brand, custom themeAttrMap, density, and synchronizes cross-tab storage updates", () => {
    render(<AppearanceHarness />);
    expect(document.documentElement.dataset.brand).toBe("demo-brand");
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(document.documentElement.dataset.density).toBe("compact");

    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "test.theme", newValue: "light" }),
      );
      window.dispatchEvent(
        new StorageEvent("storage", { key: "test.density", newValue: "comfortable" }),
      );
    });

    expect(screen.getByTestId("resolved")).toHaveTextContent("light");
    expect(screen.getByTestId("density")).toHaveTextContent("comfortable");
    expect(document.documentElement.dataset.theme).toBe("daylight");
    expect(document.documentElement.dataset.density).toBeUndefined();

    // Invalid storage values are ignored safely
    act(() => {
      window.dispatchEvent(
        new StorageEvent("storage", { key: "test.theme", newValue: "malicious" }),
      );
    });
    expect(screen.getByTestId("resolved")).toHaveTextContent("light");
  });
});
