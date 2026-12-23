import { useCallback, useRef, useState } from "react";
import type { FrozenCommandStatus } from "../pure/frozen-command.js";

export type { FrozenCommandStatus };

export type FrozenCommandRecovery = "same-command" | "read-only";

export type FrozenCommandRecord<Input, Output> = {
  readonly input: Input;
  readonly key: string;
  readonly recovery: FrozenCommandRecovery;
  readonly accept?: ((receipt: Output) => void) | undefined;
  known?: { readonly value: Output };
};

export type UseFrozenCommandOptions<Input, Output> = {
  /** Execute the domain write using the frozen input and stable idempotency key. */
  readonly execute: (input: Input, idempotencyKey: string) => Promise<Output>;
  /** Called once when the execution resolves. */
  readonly onSuccess?: (receipt: Output, input: Input) => void;
  /**
   * Distinguish definite refusals (e.g. HTTP 4xx validation/permission denial)
   * from indeterminate failures (network drop, timeout, 5xx).
   * Returning `false` locks submission into `indeterminate` so retries replay
   * the exact original command & key rather than creating a second mutation.
   */
  readonly isDefiniteRefusal?: (error: unknown) => boolean;
  /**
   * Whether an indeterminate command may safely replay with its original key
   * (`"same-command"`) or requires read-only reconciliation (`"read-only"`).
   */
  readonly unknownOutcomeRecovery?:
    | FrozenCommandRecovery
    | ((input: Input) => FrozenCommandRecovery);
  /** Custom key generator (defaults to `crypto.randomUUID()`). */
  readonly generateKey?: () => string;
};

export type UseFrozenCommandResult<Input, Output> = {
  readonly status: FrozenCommandStatus;
  readonly data: Output | undefined;
  readonly hasKnownReceipt: boolean;
  readonly error: unknown;
  readonly isPending: boolean;
  readonly isSuccess: boolean;
  readonly indeterminate: boolean;
  readonly locked: boolean;
  readonly currentCommand: FrozenCommandRecord<Input, Output> | null;
  /** Synchronous re-entry check unaffected by batched React renders. */
  readonly isInFlight: () => boolean;
  readonly isLocked: () => boolean;
  readonly submit: (input: Input, accept?: (receipt: Output) => void) => Promise<Output>;
  readonly replay: () => Promise<Output>;
  readonly reset: () => void;
};

type InternalCommandState<Input, Output> = {
  readonly command: FrozenCommandRecord<Input, Output>;
  operation: Promise<Output> | null;
  uncertain: boolean;
};

function defaultGenerateKey(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `cmd-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

function cloneFrozen<T>(value: T): T {
  if (typeof structuredClone === "function") {
    return structuredClone(value);
  }
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Product-neutral, framework-independent headless command hook:
 * - Freezes input + stable idempotency key on first submission
 * - Guards against concurrent double-submits via a synchronous ref fence
 * - Locks indeterminate outcomes so callers replay the exact original command
 *   rather than issuing a duplicate write
 */
export function useFrozenCommand<Input, Output>(
  options: UseFrozenCommandOptions<Input, Output>,
): UseFrozenCommandResult<Input, Output> {
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const current = useRef<InternalCommandState<Input, Output> | null>(null);
  const [status, setStatus] = useState<FrozenCommandStatus>("idle");
  const [data, setData] = useState<Output | undefined>(undefined);
  const [error, setError] = useState<unknown>(undefined);
  const [indeterminate, setIndeterminate] = useState(false);
  const [currentCommand, setCurrentCommand] = useState<FrozenCommandRecord<Input, Output> | null>(null);

  const runState = useCallback((state: InternalCommandState<Input, Output>): Promise<Output> => {
    setStatus("pending");
    setError(undefined);
    setCurrentCommand(state.command);

    const operation = optionsRef.current
      .execute(state.command.input, state.command.key)
      .then((receipt) => {
        optionsRef.current.onSuccess?.(receipt, state.command.input);
        if (current.current === state) {
          if (!state.command.known) {
            state.command.accept?.(receipt);
            state.command.known = { value: receipt };
          }
          state.uncertain = false;
          setData(state.command.known.value);
          setStatus("succeeded");
          setIndeterminate(false);
        }
        return receipt;
      })
      .catch((cause: unknown) => {
        if (current.current === state) {
          const definite = optionsRef.current.isDefiniteRefusal?.(cause) ?? false;
          if (state.uncertain || !definite) {
            state.uncertain = true;
            setIndeterminate(true);
            setStatus("unknown");
          } else {
            setStatus("refused");
          }
          setError(cause);
        }
        throw cause;
      })
      .finally(() => {
        if (current.current === state && state.operation === operation) {
          state.operation = null;
        }
      });

    state.operation = operation;
    return operation;
  }, []);

  const submit = useCallback(
    (input: Input, accept?: (receipt: Output) => void): Promise<Output> => {
      if (current.current?.operation) return current.current.operation;
      const retained = current.current?.uncertain ? current.current : null;
      if (retained?.command.recovery === "read-only") {
        return Promise.reject(
          new Error("This command requires read-only reconciliation before another submission"),
        );
      }
      let state = retained;
      if (!state) {
        const frozen = cloneFrozen(input);
        const policy = optionsRef.current.unknownOutcomeRecovery;
        const recovery =
          typeof policy === "function" ? policy(frozen) : (policy ?? "same-command");
        const key = (optionsRef.current.generateKey ?? defaultGenerateKey)();
        const created: InternalCommandState<Input, Output> = {
          command: { input: frozen, key, recovery, accept },
          operation: null,
          uncertain: false,
        };
        current.current = created;
        return runState(created);
      }
      return runState(state);
    },
    [runState],
  );

  const replay = useCallback((): Promise<Output> => {
    if (current.current?.operation) return current.current.operation;
    const state = current.current;
    if (!state) {
      return Promise.reject(new Error("There is no original command to replay"));
    }
    if (state.command.recovery === "read-only") {
      return Promise.reject(
        new Error("This command requires read-only reconciliation before another submission"),
      );
    }
    return runState(state);
  }, [runState]);

  const reset = useCallback(() => {
    if (current.current?.operation || current.current?.uncertain) return;
    current.current = null;
    setCurrentCommand(null);
    setData(undefined);
    setError(undefined);
    setIndeterminate(false);
    setStatus("idle");
  }, []);

  const isInFlight = useCallback(() => Boolean(current.current?.operation), []);
  const isLocked = useCallback(
    () => Boolean(current.current?.operation) || current.current?.uncertain === true,
    [],
  );

  return {
    status,
    data,
    hasKnownReceipt: Boolean(currentCommand?.known),
    error,
    isPending: status === "pending",
    isSuccess: status === "succeeded",
    indeterminate,
    locked: status === "pending" || indeterminate,
    currentCommand,
    isInFlight,
    isLocked,
    submit,
    replay,
    reset,
  };
}
