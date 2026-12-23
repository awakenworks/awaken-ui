import type { ReactNode } from "react";
import { ToastProvider, type ToastProviderProps } from "../feedback/toast.js";
import { ConfirmProvider } from "../overlays/confirm-provider.js";
import { TooltipProvider, type TooltipProviderProps } from "../overlays/tooltip.js";
import { UiLabelsProvider, type UiLabels } from "./ui-labels.js";

export interface AwakenUiProviderProps {
  readonly children: ReactNode;
  /** Optional global UI labels supplied to `UiLabelsProvider`. */
  readonly labels?: UiLabels | undefined;
  /** Pass `false` to omit `ToastProvider`, or pass `ToastProviderProps` options. */
  readonly toast?: Omit<ToastProviderProps, "children"> | false | undefined;
  /** Pass `false` to omit `TooltipProvider`, or pass `TooltipProviderProps` options. */
  readonly tooltip?: Omit<TooltipProviderProps, "children"> | false | undefined;
  /** Pass `false` to omit `ConfirmProvider` (enabled by default). */
  readonly confirm?: boolean | undefined;
}

/**
 * Single-wrapper root provider composing `UiLabelsProvider`, `TooltipProvider`,
 * `ToastProvider`, and `ConfirmProvider` in canonical nesting order so apps do
 * not need to wire 4 separate providers in their entrypoint.
 */
export function AwakenUiProvider({
  children,
  labels,
  toast,
  tooltip,
  confirm = true,
}: AwakenUiProviderProps) {
  let tree = children;
  if (confirm) {
    tree = <ConfirmProvider>{tree}</ConfirmProvider>;
  }
  if (toast !== false) {
    tree = <ToastProvider {...(toast ?? {})}>{tree}</ToastProvider>;
  }
  if (tooltip !== false) {
    tree = <TooltipProvider {...(tooltip ?? {})}>{tree}</TooltipProvider>;
  }
  if (labels !== undefined) {
    tree = <UiLabelsProvider labels={labels}>{tree}</UiLabelsProvider>;
  }
  return <>{tree}</>;
}
