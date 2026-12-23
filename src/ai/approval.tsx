import type { ReactNode } from "react";
import { Button } from "../core/primitives/button.js";

export type ChatApprovalProps = {
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly note?: string;
  readonly onNoteChange?: (note: string) => void;
  readonly noteLabel?: string;
  readonly notePlaceholder?: string;
  readonly approveLabel: string;
  readonly rejectLabel: string;
  readonly onApprove: () => void;
  readonly onReject: () => void;
  readonly pending?: boolean;
  /** Withhold approval while leaving rejection and notes available unless pending. */
  readonly approveDisabled?: boolean;
};

/**
 * Lightweight human-in-the-loop approve/reject (+ optional note) decision embedded in a chat transcript.
 *
 * - **When to use**: inline tool-call or action approvals inside a conversational stream.
 * - **Instead use `ConfirmCard`** (`@awaken/ui/glassbox`) when approval requires Before→After diff, provenance, and idempotent retry.
 * - **Instead use `GlassBoxProposalCard`** (`@awaken/ui/glassbox`) for multi-branch proposals with settled receipt collapse.
 */
export function ChatApproval({
  title,
  description,
  note,
  onNoteChange,
  noteLabel,
  notePlaceholder,
  approveLabel,
  rejectLabel,
  onApprove,
  onReject,
  pending = false,
  approveDisabled = false,
}: ChatApprovalProps) {
  return (
    <section className="ui-chat-approval">
      <strong>{title}</strong>
      {description === undefined ? null : <div>{description}</div>}
      {note !== undefined && onNoteChange && noteLabel ? (
        <label>
          <span>{noteLabel}</span>
          <textarea
            value={note}
            placeholder={notePlaceholder}
            disabled={pending}
            onChange={(event) => onNoteChange(event.target.value)}
          />
        </label>
      ) : null}
      <div className="ui-chat-approval__actions">
        <Button variant="ghost" disabled={pending} onClick={onReject}>{rejectLabel}</Button>
        <Button variant="primary" disabled={approveDisabled} loading={pending} onClick={onApprove}>{approveLabel}</Button>
      </div>
    </section>
  );
}
