import { useEffect, useRef, useState, type ButtonHTMLAttributes, type KeyboardEvent, type ReactNode } from "react";
import { cx } from "../internal/cx.js";
import type { ButtonSize, ButtonVariant } from "../primitives/button.js";

export type InlineConfirmButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  readonly label: ReactNode;
  readonly confirmLabel?: ReactNode;
  readonly timeoutMs?: number;
  readonly variant?: ButtonVariant;
  readonly confirmVariant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly onConfirm: () => void | Promise<void>;
  readonly onCancel?: () => void;
};

/**
 * Product-neutral two-step inline confirmation button that replaces blocking
 * browser `window.confirm` dialogs. Arms on first click, auto-disarms after
 * `timeoutMs` (default 4000ms) or `Escape`, and invokes `onConfirm` on second click.
 */
export function InlineConfirmButton({
  label,
  confirmLabel = "Confirm",
  timeoutMs = 4000,
  variant = "secondary",
  confirmVariant = "danger",
  size = "sm",
  disabled = false,
  onConfirm,
  onCancel,
  onKeyDown,
  className,
  type = "button",
  ...props
}: InlineConfirmButtonProps) {
  const [armed, setArmed] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (!armed) return;
    timerRef.current = setTimeout(() => {
      setArmed(false);
      onCancel?.();
    }, timeoutMs);
    return clearTimer;
  }, [armed, timeoutMs, onCancel]);

  useEffect(() => {
    if (disabled && armed) {
      clearTimer();
      setArmed(false);
    }
  }, [disabled, armed]);

  const handleClick = () => {
    if (disabled) return;
    if (!armed) {
      setArmed(true);
      return;
    }
    clearTimer();
    setArmed(false);
    void onConfirm();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key === "Escape" && armed) {
      event.stopPropagation();
      clearTimer();
      setArmed(false);
      onCancel?.();
    }
    onKeyDown?.(event);
  };

  const activeVariant = armed ? confirmVariant : variant;

  return (
    <button
      {...props}
      type={type}
      disabled={disabled}
      onClick={handleClick}
      onKeyDown={handleKeyDown}
      className={cx("ui-button", "ui-inline-confirm", className)}
      data-variant={activeVariant}
      data-size={size}
      data-armed={armed ? "true" : "false"}
    >
      {armed ? confirmLabel : label}
    </button>
  );
}
