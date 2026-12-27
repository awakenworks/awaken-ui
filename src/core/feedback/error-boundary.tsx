import { Component, type ErrorInfo, type ReactNode } from "react";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";
import { InlineNotice } from "./inline-notice.js";

export type ErrorBoundaryVariant = "page" | "panel";

export interface ErrorBoundaryFallbackProps {
  readonly error: Error;
  readonly reset: () => void;
}

export interface ErrorBoundaryProps {
  readonly children: ReactNode;
  /** Heading displayed in the default fallback surface. */
  readonly title?: string | undefined;
  /** Label for the default retry button. */
  readonly retryLabel?: string | undefined;
  /** Optional secondary action element rendered next to retry in default fallback. */
  readonly secondaryAction?: ReactNode | undefined;
  /** Optional pure formatter/redactor for the displayed error message in the default fallback. */
  readonly formatError?: ((error: Error) => string) | undefined;
  /** Presentation variant: `"page"` (centered max-width) or `"panel"` (full-width embedded surface). Defaults to `"page"`. */
  readonly variant?: ErrorBoundaryVariant | undefined;
  /** Custom fallback renderer taking full control of error presentation. */
  readonly fallback?: ((props: ErrorBoundaryFallbackProps) => ReactNode) | undefined;
  /** When any value in `resetKeys` changes (e.g. route pathname), the boundary resets automatically. */
  readonly resetKeys?: readonly unknown[] | undefined;
  /** Called when an error is caught during rendering. */
  readonly onError?: ((error: Error, info: ErrorInfo) => void) | undefined;
  /** Called when the user triggers reset or `resetKeys` change. */
  readonly onReset?: (() => void) | undefined;
  readonly className?: string | undefined;
}

interface ErrorBoundaryState {
  readonly error: Error | null;
}

function keysChanged(prev?: readonly unknown[], next?: readonly unknown[]): boolean {
  if (prev === next) return false;
  if (!prev || !next || prev.length !== next.length) return true;
  for (let i = 0; i < prev.length; i += 1) {
    if (!Object.is(prev[i], next[i])) return true;
  }
  return false;
}

/**
 * Product-neutral React ErrorBoundary primitive that isolates render and lazy-chunk
 * failures with a declarative reset surface and automatic `resetKeys` recovery.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  override state: ErrorBoundaryState = { error: null };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { error };
  }

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  override componentDidUpdate(prevProps: ErrorBoundaryProps): void {
    if (this.state.error && keysChanged(prevProps.resetKeys, this.props.resetKeys)) {
      this.reset();
    }
  }

  private readonly reset = (): void => {
    this.setState({ error: null });
    this.props.onReset?.();
  };

  override render(): ReactNode {
    const { error } = this.state;
    if (!error) return this.props.children;
    if (this.props.fallback) {
      return this.props.fallback({ error, reset: this.reset });
    }
    const title = this.props.title ?? "Render error";
    const retryLabel = this.props.retryLabel ?? "Retry";
    const variant = this.props.variant ?? "page";
    const message = this.props.formatError ? this.props.formatError(error) : error.message;
    return (
      <div
        className={cx("ui-error-boundary", this.props.className)}
        data-variant={variant === "panel" ? "panel" : undefined}
        role="alert"
      >
        <InlineNotice tone="danger" title={title}>
          <div className="ui-error-boundary__body">
            <span>{message || title}</span>
            <div className="ui-error-boundary__actions">
              <Button size="sm" variant="primary" onClick={this.reset}>
                {retryLabel}
              </Button>
              {this.props.secondaryAction}
            </div>
          </div>
        </InlineNotice>
      </div>
    );
  }
}
