import { X } from "../../icons/index.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";

export type ToastTone = "success" | "danger" | "error" | "info" | "warning";
export type ToastPlacement = "bottom-end" | "bottom-start" | "top-end" | "top-start";

export type ToastAction = {
  readonly label: string;
  readonly onClick: () => void;
};

export interface ToastRequest {
  readonly message: ReactNode;
  readonly tone?: ToastTone;
  readonly duration?: number;
  readonly action?: ToastAction;
  /** Optional deduplication key: repeated pushes with the same key update in place and increment the repeat counter. */
  readonly dedupeKey?: string | undefined;
  /** Optional `data-testid` forwarded to the rendered toast element. */
  readonly testId?: string | undefined;
}

export interface ToastApi {
  readonly push: (request: ToastRequest) => number;
  readonly dismiss: (id: number) => void;
}

interface ToastEntry extends ToastRequest {
  readonly id: number;
  readonly duration: number;
  readonly count: number;
  readonly revision: number;
}

const ToastContext = createContext<ToastApi | null>(null);
const NOOP_TOAST_API: ToastApi = { push: () => 0, dismiss: () => undefined };

export function useToast({ optional = false }: { readonly optional?: boolean } = {}): ToastApi {
  const api = useContext(ToastContext);
  if (api) return api;
  if (optional) return NOOP_TOAST_API;
  throw new Error("useToast must be used within ToastProvider");
}

export type ToastProviderProps = {
  readonly children: ReactNode;
  readonly defaultDuration?: number;
  readonly errorDuration?: number;
  /** Maximum simultaneous visible toasts; oldest entries are evicted when exceeded (default `5`). */
  readonly maxVisible?: number | undefined;
  /** Screen corner anchor for the toast region (default `"bottom-end"`). */
  readonly placement?: ToastPlacement | undefined;
  readonly dismissLabel?: string | undefined;
  readonly regionLabel?: string | undefined;
  readonly renderIcon?: (tone: ToastTone) => ReactNode;
};

export function ToastProvider({
  children,
  defaultDuration = 4_000,
  errorDuration = 7_000,
  maxVisible = 5,
  placement = "bottom-end",
  dismissLabel,
  regionLabel,
  renderIcon,
}: ToastProviderProps) {
  const uiLabels = useUiLabels();
  const resolvedDismissLabel = dismissLabel ?? uiLabels.toast?.dismiss ?? uiLabels.close ?? "Dismiss notification";
  const resolvedRegionLabel = regionLabel ?? uiLabels.toast?.regionLabel ?? "Notifications";
  const sequence = useRef(0);
  const [toasts, setToasts] = useState<ToastEntry[]>([]);
  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);
  const push = useCallback((request: ToastRequest) => {
    const tone = request.tone ?? "info";
    const duration = request.duration ?? (tone === "danger" || tone === "error" ? errorDuration : defaultDuration);
    const limit = Math.max(1, maxVisible);
    let assignedId = 0;
    setToasts((current) => {
      if (request.dedupeKey) {
        const existingIndex = current.findIndex((item) => item.dedupeKey === request.dedupeKey);
        if (existingIndex >= 0) {
          const existing = current[existingIndex]!;
          assignedId = existing.id;
          const updated: ToastEntry = {
            ...existing,
            ...request,
            tone,
            duration,
            count: existing.count + 1,
            revision: existing.revision + 1,
          };
          return [...current.slice(0, existingIndex), ...current.slice(existingIndex + 1), updated];
        }
      }
      const id = ++sequence.current;
      assignedId = id;
      const next = [...current, { ...request, id, tone, duration, count: 1, revision: 1 }];
      return next.length > limit ? next.slice(next.length - limit) : next;
    });
    return assignedId;
  }, [defaultDuration, errorDuration, maxVisible]);
  const api = useMemo(() => ({ dismiss, push }), [dismiss, push]);
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-label={resolvedRegionLabel}
        aria-live="polite"
        aria-atomic="false"
        className="ui-toast-region"
        data-placement={placement}
        role="region"
      >
        {toasts.map((toast) => (
          <ToastItem
            key={toast.id}
            toast={toast}
            dismissLabel={resolvedDismissLabel}
            onDismiss={dismiss}
            icon={renderIcon?.(toast.tone ?? "info")}
          />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

function ToastItem({
  toast,
  dismissLabel,
  onDismiss,
  icon,
}: {
  readonly toast: ToastEntry;
  readonly dismissLabel: string;
  readonly onDismiss: (id: number) => void;
  readonly icon?: ReactNode;
}) {
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (toast.duration <= 0 || paused) return;
    const timer = globalThis.setTimeout(() => onDismiss(toast.id), toast.duration);
    return () => globalThis.clearTimeout(timer);
  }, [onDismiss, paused, toast.duration, toast.id, toast.revision]);
  const tone = toast.tone ?? "info";
  return (
    <div
      aria-atomic="true"
      className="ui-toast"
      data-testid={toast.testId}
      data-tone={tone}
      role={tone === "danger" || tone === "error" ? "alert" : "status"}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
    >
      {icon === undefined ? null : <span className="ui-toast__icon" aria-hidden="true">{icon}</span>}
      <div className="ui-toast__message">
        {toast.message}
        {toast.count > 1 ? <span className="ui-toast__count"> (×{toast.count})</span> : null}
      </div>
      {toast.action ? (
        <button className="ui-toast__action" type="button" onClick={() => {
          toast.action?.onClick();
          onDismiss(toast.id);
        }}>{toast.action.label}</button>
      ) : null}
      <button aria-label={dismissLabel} className="ui-toast__dismiss" onClick={() => onDismiss(toast.id)} type="button">
        <X />
      </button>
    </div>
  );
}
