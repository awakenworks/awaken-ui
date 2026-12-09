import {
  forwardRef,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { cx } from "../internal/cx.js";
import { Button, type ButtonProps, type ButtonSize, type ButtonVariant } from "../primitives/button.js";

export type InlineConfirmButtonProps = Omit<ButtonProps, "children" | "onClick"> & {
  readonly label: ReactNode;
  readonly confirmLabel?: ReactNode;
  readonly armedAnnouncement?: string;
  readonly timeoutMs?: number;
  readonly variant?: ButtonVariant;
  readonly confirmVariant?: ButtonVariant;
  readonly size?: ButtonSize;
  readonly onConfirm: () => void | Promise<void>;
  readonly onCancel?: () => void;
  readonly onClick?: (event: MouseEvent<HTMLButtonElement>) => void;
};

/**
 * Product-neutral two-step inline confirmation button that replaces blocking
 * browser `window.confirm` dialogs. Arms on first click, auto-disarms after
 * `timeoutMs` (default 4000ms) or `Escape`, protects asynchronous `onConfirm`
 * calls from duplicate activation, and composes shared `Button`.
 */
export const InlineConfirmButton = forwardRef<HTMLButtonElement, InlineConfirmButtonProps>(
  function InlineConfirmButton(
    {
      label,
      confirmLabel = "Confirm",
      armedAnnouncement,
      timeoutMs = 4000,
      variant = "secondary",
      confirmVariant = "danger",
      size = "sm",
      disabled = false,
      loading = false,
      loadingLabel,
      icon,
      onConfirm,
      onCancel,
      onClick,
      onKeyDown,
      className,
      type = "button",
      ...props
    },
    ref,
  ) {
    const [armed, setArmed] = useState(false);
    const [inFlight, setInFlight] = useState(false);
    const mountedRef = useRef(true);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const onCancelRef = useRef(onCancel);
    onCancelRef.current = onCancel;

    const isLoading = loading || inFlight;
    const isDisabled = disabled || isLoading;
    const isArmed = armed && !isDisabled;

    const clearTimer = () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };

    useEffect(() => {
      mountedRef.current = true;
      return () => {
        mountedRef.current = false;
        clearTimer();
      };
    }, []);

    useEffect(() => {
      if (!isArmed) {
        clearTimer();
        return;
      }
      timerRef.current = setTimeout(() => {
        setArmed(false);
        onCancelRef.current?.();
      }, timeoutMs);
      return clearTimer;
    }, [isArmed, timeoutMs]);

    const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
      onClick?.(event);
      if (event.defaultPrevented || isDisabled) return;
      if (!isArmed) {
        setArmed(true);
        return;
      }
      clearTimer();
      setArmed(false);
      let result: void | Promise<void>;
      try {
        result = onConfirm();
      } catch (error) {
        throw error;
      }
      if (result && typeof (result as Promise<void>).then === "function") {
        setInFlight(true);
        const finish = () => {
          if (mountedRef.current) {
            setInFlight(false);
          }
        };
        void Promise.resolve(result).then(finish, finish);
      }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
      if (event.key === "Escape" && isArmed) {
        event.stopPropagation();
        clearTimer();
        setArmed(false);
        onCancelRef.current?.();
      }
      onKeyDown?.(event);
    };

    const activeVariant = isArmed ? confirmVariant : variant;
    const liveAnnouncement =
      armedAnnouncement ?? (typeof confirmLabel === "string" ? confirmLabel : undefined);

    return (
      <>
        <Button
          {...props}
          ref={ref}
          type={type}
          disabled={disabled}
          loading={isLoading}
          {...(loadingLabel !== undefined ? { loadingLabel } : {})}
          {...(icon !== undefined ? { icon } : {})}
          onClick={handleClick}
          onKeyDown={handleKeyDown}
          className={cx("ui-inline-confirm", className)}
          variant={activeVariant}
          size={size}
          data-armed={isArmed ? "true" : "false"}
        >
          {isArmed ? confirmLabel : label}
        </Button>
        <span aria-live="polite" className="ui-visually-hidden" role="status">
          {isArmed ? liveAnnouncement : ""}
        </span>
      </>
    );
  },
);
