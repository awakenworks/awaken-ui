import { createContext, useContext, type ReactNode } from "react";
import { Badge } from "../data/badge.js";
import { AlertTriangle, CheckCircle2, LoaderCircle, RefreshCw, X } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import {
  useTaskTrayController,
  type TaskTrayApi,
  type TaskTrayStatus,
  type TaskTrayTimings,
  type TaskTrayVisibleEntry,
} from "../../headless/task-tray.js";

export type {
  StartTaskInput,
  TaskTrayApi,
  TaskTrayEntry,
  TaskTrayStatus,
  TaskTrayTimings,
  TaskTrayVisibleEntry,
  UpdateTaskInput,
} from "../../headless/task-tray.js";

export type TaskTrayLabels = {
  readonly regionLabel?: string;
  readonly statuses?: Partial<Record<TaskTrayStatus, string>>;
  readonly reassuranceMessage?: string;
  readonly retryAction?: string;
  readonly locateAction?: string;
  readonly returnToSourceAction?: string;
  readonly dismissAction?: string;
};

export type TaskTrayLinkProps = {
  readonly href: string;
  readonly className: string;
  readonly children: ReactNode;
};

const DEFAULT_STATUS_LABELS: Record<TaskTrayStatus, string> = {
  running: "In progress",
  succeeded: "Completed",
  failed: "Failed",
  uncertain: "Still confirming",
};

const NOOP_TASK_TRAY_API: TaskTrayApi = {
  tasks: [],
  visibleTasks: [],
  startTask: () => undefined,
  updateTask: () => undefined,
  succeedTask: () => undefined,
  failTask: () => undefined,
  markUncertain: () => undefined,
  dismissTask: () => undefined,
};

const TaskTrayContext = createContext<TaskTrayApi | null>(null);

export function useTaskTray(
  { optional = false }: { readonly optional?: boolean } = {},
): TaskTrayApi {
  const api = useContext(TaskTrayContext);
  if (api) return api;
  if (optional) return NOOP_TASK_TRAY_API;
  throw new Error("useTaskTray must be used within TaskTrayProvider");
}

export type TaskTrayProps = {
  readonly tasks: readonly TaskTrayVisibleEntry[];
  readonly onDismiss: (id: string) => void;
  readonly labels?: TaskTrayLabels | undefined;
  readonly renderLink?: ((props: TaskTrayLinkProps) => ReactNode) | undefined;
  readonly className?: string | undefined;
};

/**
 * Styled TaskTray view backed by `useTaskTrayController` / `selectVisibleTasks`.
 * Yields beneath open modal dialogs just like `ToastProvider`.
 */
export function TaskTray({
  tasks,
  onDismiss,
  labels,
  renderLink,
  className,
}: TaskTrayProps) {
  const uiLabels = useUiLabels();
  if (!tasks.length) return null;

  const ttLabels = uiLabels.taskTray;
  const regionLabel = labels?.regionLabel ?? ttLabels?.regionLabel ?? "Background tasks";
  const reassurance =
    labels?.reassuranceMessage
    ?? ttLabels?.reassuranceMessage
    ?? "Still waiting for confirmation. Your request will not be submitted twice.";
  const retryLabel = labels?.retryAction ?? ttLabels?.retryAction ?? uiLabels.retry ?? "Retry original request";
  const locateLabel = labels?.locateAction ?? ttLabels?.locateAction ?? "View";
  const returnLabel = labels?.returnToSourceAction ?? ttLabels?.returnToSourceAction ?? "Return to source";
  const dismissLabel = labels?.dismissAction ?? ttLabels?.dismissAction ?? uiLabels.close ?? "Dismiss task";

  return (
    <aside
      className={cx("ui-task-tray", className)}
      role="region"
      aria-label={regionLabel}
      aria-live="polite"
    >
      {tasks.map((task) => {
        const statusLabel =
          labels?.statuses?.[task.status]
          ?? ttLabels?.statuses?.[task.status]
          ?? DEFAULT_STATUS_LABELS[task.status];
        const badgeTone =
          task.status === "succeeded"
            ? "success"
            : task.status === "failed"
              ? "danger"
              : task.status === "uncertain"
                ? "warning"
                : "info";

        return (
          <div key={task.id} className="ui-task-tray__card" data-status={task.status}>
            <div className="ui-task-tray__head">
              <span className="ui-task-tray__icon" aria-hidden="true">
                {task.status === "running" ? (
                  <LoaderCircle className="ui-gb-state-icon ui-gb-state-icon--spin" />
                ) : task.status === "succeeded" ? (
                  <CheckCircle2 />
                ) : (
                  <AlertTriangle />
                )}
              </span>
              <strong className="ui-task-tray__label">{task.label}</strong>
              <Badge tone={badgeTone}>{statusLabel}</Badge>
              {task.dismissible ? (
                <Button
                  type="button"
                  size="sm"
                  variant="icon"
                  aria-label={dismissLabel}
                  icon={<X aria-hidden="true" />}
                  onClick={() => onDismiss(task.id)}
                />
              ) : null}
            </div>
            {task.detail ? <p className="ui-task-tray__detail">{task.detail}</p> : null}
            {task.status === "running" && task.progressPct !== undefined ? (
              <div
                aria-label={task.label}
                aria-valuemax={100}
                aria-valuemin={0}
                aria-valuenow={task.progressPct}
                className="ui-task-tray__progress"
                role="progressbar"
              >
                <div
                  className="ui-task-tray__progress-bar"
                  style={{ width: `${task.progressPct}%` }}
                />
              </div>
            ) : null}
            {task.showReassurance ? (
              <p className="ui-task-tray__reassurance">{reassurance}</p>
            ) : null}
            {task.onRetry || task.onLocate || task.originHref ? (
              <div className="ui-task-tray__actions">
                {task.onRetry ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    icon={<RefreshCw aria-hidden="true" />}
                    onClick={task.onRetry}
                  >
                    {retryLabel}
                  </Button>
                ) : null}
                {task.onLocate ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={task.onLocate}
                  >
                    {locateLabel}
                  </Button>
                ) : null}
                {task.originHref ? (
                  renderLink ? (
                    renderLink({
                      href: task.originHref,
                      className: "ui-button ui-task-tray__link",
                      children: returnLabel,
                    })
                  ) : (
                    <a
                      className="ui-button ui-task-tray__link"
                      data-variant="ghost"
                      data-size="sm"
                      href={task.originHref}
                    >
                      {returnLabel}
                    </a>
                  )
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </aside>
  );
}

export type TaskTrayProviderProps = {
  readonly children: ReactNode;
  readonly timings?: TaskTrayTimings;
  readonly labels?: TaskTrayLabels;
  readonly renderLink?: (props: TaskTrayLinkProps) => ReactNode;
  readonly className?: string;
};

/**
 * 2-second delayed cross-page background TaskTray provider.
 * Complements `ToastProvider`: fast (<2s) operations stay quiet; long (>2s)
 * and uncertain operations stay visible across navigation with idempotent retry.
 */
export function TaskTrayProvider({
  children,
  timings,
  labels,
  renderLink,
  className,
}: TaskTrayProviderProps) {
  const controller = useTaskTrayController(timings);
  return (
    <TaskTrayContext.Provider value={controller}>
      {children}
      <TaskTray
        tasks={controller.visibleTasks}
        onDismiss={controller.dismissTask}
        labels={labels}
        renderLink={renderLink}
        className={className}
      />
    </TaskTrayContext.Provider>
  );
}
