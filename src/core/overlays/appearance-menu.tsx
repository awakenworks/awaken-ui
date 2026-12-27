import { useCallback, useEffect, useState } from "react";
import { readStoredString, writeStoredString } from "../../internal/storage.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import {
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
} from "./menu.js";

export type UiThemePreference = "light" | "dark" | "system";
export type UiDensityPreference = "comfortable" | "compact";

export interface AppearanceMenuLabels {
  readonly themeLabel?: string | undefined;
  readonly themeLight?: string | undefined;
  readonly themeDark?: string | undefined;
  readonly themeSystem?: string | undefined;
  readonly densityLabel?: string | undefined;
  readonly densityComfortable?: string | undefined;
  readonly densityCompact?: string | undefined;
}

export interface AppearanceMenuGroupProps {
  readonly theme?: UiThemePreference | undefined;
  readonly onThemeChange?: ((theme: UiThemePreference) => void) | undefined;
  readonly density?: UiDensityPreference | undefined;
  readonly onDensityChange?: ((density: UiDensityPreference) => void) | undefined;
  readonly labels?: AppearanceMenuLabels | undefined;
}

/**
 * Reusable `DropdownMenu` section providing Light / Dark / System theme and
 * Comfortable / Compact density radio controls backed by `UiLabelsProvider`.
 */
export function AppearanceMenuGroup({
  theme,
  onThemeChange,
  density,
  onDensityChange,
  labels,
}: AppearanceMenuGroupProps) {
  const uiLabels = useUiLabels();
  const ap = uiLabels.appearance;
  const showTheme = theme !== undefined && onThemeChange !== undefined;
  const showDensity = density !== undefined && onDensityChange !== undefined;
  if (!showTheme && !showDensity) return null;

  return (
    <>
      {showTheme ? (
        <DropdownMenuGroup>
          <DropdownMenuLabel>{labels?.themeLabel ?? ap?.themeLabel ?? "Appearance"}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={theme}
            onValueChange={(next) => {
              if (next === "light" || next === "dark" || next === "system") {
                onThemeChange(next);
              }
            }}
          >
            <DropdownMenuRadioItem value="light" closeOnClick={false} data-testid="appearance-theme-light">
              {labels?.themeLight ?? ap?.themeLight ?? "Light"}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="dark" closeOnClick={false} data-testid="appearance-theme-dark">
              {labels?.themeDark ?? ap?.themeDark ?? "Dark"}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="system" closeOnClick={false} data-testid="appearance-theme-system">
              {labels?.themeSystem ?? ap?.themeSystem ?? "System"}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      ) : null}
      {showTheme && showDensity ? <DropdownMenuSeparator /> : null}
      {showDensity ? (
        <DropdownMenuGroup>
          <DropdownMenuLabel>{labels?.densityLabel ?? ap?.densityLabel ?? "Density"}</DropdownMenuLabel>
          <DropdownMenuRadioGroup
            value={density}
            onValueChange={(next) => {
              if (next === "comfortable" || next === "compact") {
                onDensityChange(next);
              }
            }}
          >
            <DropdownMenuRadioItem value="comfortable" closeOnClick={false} data-testid="appearance-density-comfortable">
              {labels?.densityComfortable ?? ap?.densityComfortable ?? "Comfortable"}
            </DropdownMenuRadioItem>
            <DropdownMenuRadioItem value="compact" closeOnClick={false} data-testid="appearance-density-compact">
              {labels?.densityCompact ?? ap?.densityCompact ?? "Compact"}
            </DropdownMenuRadioItem>
          </DropdownMenuRadioGroup>
        </DropdownMenuGroup>
      ) : null}
    </>
  );
}

export interface UiThemeAttrMap {
  readonly light?: string | undefined;
  readonly dark?: string | undefined;
}

export interface UseUiAppearanceOptions {
  readonly defaultTheme?: UiThemePreference | undefined;
  readonly defaultDensity?: UiDensityPreference | undefined;
  readonly themeStorageKey?: string | undefined;
  readonly densityStorageKey?: string | undefined;
  /** Optional custom `data-theme` attribute values (e.g. `{ light: "daylight" }`) matching `createBrandThemeCss`. */
  readonly themeAttrMap?: UiThemeAttrMap | undefined;
  /** Optional `data-brand` attribute synchronized onto `<html>` so portaled overlays retain brand token scope. */
  readonly brand?: string | undefined;
  /** Synchronize theme and density updates across same-origin browser tabs via `storage` events (defaults to `true`). */
  readonly syncCrossTab?: boolean | undefined;
}

export interface UseUiAppearanceResult {
  readonly theme: UiThemePreference;
  readonly resolvedTheme: "light" | "dark";
  readonly density: UiDensityPreference;
  readonly setTheme: (theme: UiThemePreference) => void;
  readonly setDensity: (density: UiDensityPreference) => void;
}

function resolveSystemScheme(): "light" | "dark" {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return "light";
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

/**
 * Manages persisted `data-theme` (`light` | `dark` | `system`) and
 * `data-density` (`comfortable` | `compact`) attributes on `<html>`.
 */
export function useUiAppearance(options: UseUiAppearanceOptions = {}): UseUiAppearanceResult {
  const {
    defaultTheme = "light",
    defaultDensity = "comfortable",
    themeStorageKey,
    densityStorageKey,
    themeAttrMap,
    brand,
    syncCrossTab = true,
  } = options;
  const lightAttr = themeAttrMap?.light;
  const darkAttr = themeAttrMap?.dark;

  const [theme, setThemeState] = useState<UiThemePreference>(() => {
    const saved = readStoredString(themeStorageKey);
    return saved === "light" || saved === "dark" || saved === "system" ? saved : defaultTheme;
  });
  const [density, setDensityState] = useState<UiDensityPreference>(() => {
    const saved = readStoredString(densityStorageKey);
    return saved === "comfortable" || saved === "compact" ? saved : defaultDensity;
  });
  const [systemScheme, setSystemScheme] = useState<"light" | "dark">(resolveSystemScheme);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemScheme(mq.matches ? "dark" : "light");
    onChange();
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (!syncCrossTab || typeof window === "undefined") return;
    if (!themeStorageKey && !densityStorageKey) return;
    const onStorage = (event: StorageEvent) => {
      if (themeStorageKey && event.key === themeStorageKey) {
        const next = event.newValue;
        if (next === "light" || next === "dark" || next === "system") {
          setThemeState(next);
        }
      }
      if (densityStorageKey && event.key === densityStorageKey) {
        const next = event.newValue;
        if (next === "comfortable" || next === "compact") {
          setDensityState(next);
        }
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [densityStorageKey, syncCrossTab, themeStorageKey]);

  const resolvedTheme: "light" | "dark" = theme === "system" ? systemScheme : theme;

  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    if (brand) {
      root.dataset.brand = brand;
    }
    if (resolvedTheme === "dark") {
      root.dataset.theme = darkAttr ?? "dark";
    } else if (lightAttr) {
      root.dataset.theme = lightAttr;
    } else if (theme === "light") {
      root.dataset.theme = "light";
    } else {
      delete root.dataset.theme;
    }
    if (density === "compact") {
      root.dataset.density = "compact";
    } else {
      delete root.dataset.density;
    }
  }, [brand, darkAttr, density, lightAttr, resolvedTheme, theme]);

  const setTheme = useCallback(
    (next: UiThemePreference) => {
      setThemeState(next);
      writeStoredString(themeStorageKey, next);
    },
    [themeStorageKey],
  );

  const setDensity = useCallback(
    (next: UiDensityPreference) => {
      setDensityState(next);
      writeStoredString(densityStorageKey, next);
    },
    [densityStorageKey],
  );

  return { theme, resolvedTheme, density, setTheme, setDensity };
}
