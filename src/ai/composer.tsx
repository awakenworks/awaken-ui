import { ArrowUp, Paperclip, Square } from "../icons/index.js";
import {
  useCallback,
  useLayoutEffect,
  useRef,
  useState,
  type ChangeEvent,
  type ClipboardEvent,
  type CSSProperties,
  type DragEvent,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from "react";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import {
  AttachmentTray,
  VoiceInputControl,
  type AttachmentTrayLabels,
  type ChatAttachmentItem,
  type VoiceInputControlLabels,
  type VoiceInputMode,
} from "./attachments.js";
import type {
  VoiceRecorderError,
  VoiceRecordingResult,
} from "../headless/voice-recorder.js";

export type ChatComposerSendMode = "modifier-enter" | "enter";
export type ChatComposerContainerTag = "form" | "div";
export type ChatComposerDensity = "comfortable" | "compact";

export function resizeComposerToContent(textarea: HTMLTextAreaElement | null): void {
  if (!textarea) return;
  textarea.style.height = "auto";
  const height = textarea.scrollHeight;
  // A mounted hidden pane has no layout. Keep native rows until it is visible.
  if (height > 0) textarea.style.height = `${height}px`;
}

export function useAutoGrowingComposer(value: string): {
  readonly ref: RefObject<HTMLTextAreaElement | null>;
  readonly resize: () => void;
} {
  const ref = useRef<HTMLTextAreaElement>(null);
  const resize = useCallback(() => resizeComposerToContent(ref.current), []);
  useLayoutEffect(() => resize(), [resize, value]);
  useLayoutEffect(() => {
    const textarea = ref.current;
    if (!textarea || typeof ResizeObserver === "undefined") return;
    let inlineSize: number | undefined;
    let frame: number | undefined;
    const observer = new ResizeObserver((entries) => {
      const entry = entries.find(entry => entry.target === textarea);
      if (!entry || entry.contentRect.width === inlineSize) return;
      inlineSize = entry.contentRect.width;
      // Record zero too: reveal at the old width must re-measure a draft that
      // changed while hidden. Ignore height changes caused by our own resize.
      if (frame !== undefined) cancelAnimationFrame(frame);
      frame = inlineSize > 0 ? requestAnimationFrame(() => { frame = undefined; resize(); }) : undefined;
    });
    observer.observe(textarea);
    return () => {
      observer.disconnect();
      if (frame !== undefined) cancelAnimationFrame(frame);
    };
  }, [resize]);
  return { ref, resize };
}

export function isComposerSubmitShortcut(
  event: KeyboardEvent<HTMLTextAreaElement>,
  mode: ChatComposerSendMode,
): boolean {
  if (event.key !== "Enter" || event.nativeEvent.isComposing) return false;
  return mode === "modifier-enter"
    ? event.ctrlKey || event.metaKey
    : !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey;
}

export type ChatComposerTestIds = Readonly<{
  readonly input?: string | undefined;
  readonly send?: string | undefined;
  readonly stop?: string | undefined;
}>;

export type ChatComposerProps = {
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly onSubmit: () => void;
  readonly onStop?: () => void;
  readonly busy?: boolean;
  readonly disabled?: boolean;
  readonly sendMode?: ChatComposerSendMode;
  readonly placeholder: string;
  readonly ariaLabel: string;
  readonly sendLabel: string;
  readonly stopLabel?: string;
  readonly hint?: ReactNode;
  readonly leadingActions?: ReactNode;
  /** Optional custom trailing controls rendered inside the action cluster before stop/send buttons (e.g. product-specific voice input). */
  readonly trailingActions?: ReactNode;
  /** Explicit send button content (e.g. text label or icon+text); takes precedence over `sendIcon`. */
  readonly sendContent?: ReactNode;
  readonly sendIcon?: ReactNode;
  readonly stopIcon?: ReactNode;
  /** Render wrapper as `"form"` (default) or `"div"` when embedded inside an outer `<form>`. */
  readonly as?: ChatComposerContainerTag | undefined;
  /** Composer padding and control density (`"comfortable"` default or `"compact"` for tight panes). */
  readonly density?: ChatComposerDensity | undefined;
  /** Optional inline styles forwarded to the `<textarea>` input element. */
  readonly inputStyle?: CSSProperties | undefined;
  readonly attachments?: readonly ChatAttachmentItem[] | undefined;
  readonly onAttachFiles?: ((files: readonly File[]) => void) | undefined;
  readonly onRemoveAttachment?: ((id: string) => void) | undefined;
  readonly onRetryAttachment?: ((id: string) => void) | undefined;
  readonly accept?: string | undefined;
  readonly multipleAttachments?: boolean | undefined;
  readonly maxFileSize?: number | undefined;
  readonly onAttachmentReject?: ((file: File, reason: "size" | "type") => void) | undefined;
  readonly voiceMode?: VoiceInputMode | undefined;
  readonly onVoiceComplete?: ((result: VoiceRecordingResult) => void) | undefined;
  readonly onVoiceError?: ((error: VoiceRecorderError) => void) | undefined;
  readonly allowSubmitWithAttachmentsOnly?: boolean | undefined;
  readonly attachLabel?: string | undefined;
  readonly dropZoneLabel?: string | undefined;
  readonly attachmentLabels?: AttachmentTrayLabels | undefined;
  readonly voiceLabels?: VoiceInputControlLabels | undefined;
  readonly className?: string;
  readonly testIds?: ChatComposerTestIds | undefined;
  readonly classes?: {
    readonly inputWrapper?: string;
    readonly input?: string;
    readonly controls?: string;
    readonly leading?: string;
    readonly actions?: string;
    readonly send?: string;
    readonly stop?: string;
    readonly hint?: string;
  };
};

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  busy = false,
  disabled = false,
  sendMode = "modifier-enter",
  placeholder,
  ariaLabel,
  sendLabel,
  stopLabel,
  hint,
  leadingActions,
  trailingActions,
  sendContent,
  sendIcon,
  stopIcon,
  as = "form",
  density = "comfortable",
  inputStyle,
  attachments,
  onAttachFiles,
  onRemoveAttachment,
  onRetryAttachment,
  accept,
  multipleAttachments = true,
  maxFileSize,
  onAttachmentReject,
  voiceMode = "off",
  onVoiceComplete,
  onVoiceError,
  allowSubmitWithAttachmentsOnly = true,
  attachLabel,
  dropZoneLabel,
  attachmentLabels,
  voiceLabels,
  className,
  testIds,
  classes,
}: ChatComposerProps) {
  const uiLabels = useUiLabels();
  const { ref } = useAutoGrowingComposer(value);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragDepthRef = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const hasUploadingAttachment = Boolean(
    attachments?.some((item) => item.status === "uploading" || item.status === "queued"),
  );
  const hasReadyAttachment = Boolean(
    attachments?.some((item) => (item.status ?? "ready") === "ready"),
  );

  const canSubmit =
    !disabled
    && !busy
    && !hasUploadingAttachment
    && (value.trim().length > 0 || (allowSubmitWithAttachmentsOnly && hasReadyAttachment));

  const submit = () => {
    if (canSubmit) onSubmit();
  };
  const onFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    submit();
  };
  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (!isComposerSubmitShortcut(event, sendMode)) return;
    event.preventDefault();
    submit();
  };

  const acceptFiles = useCallback(
    (rawFiles: readonly File[]) => {
      if (!onAttachFiles || disabled || rawFiles.length === 0) return;
      const accepted: File[] = [];
      for (const file of rawFiles) {
        if (maxFileSize !== undefined && file.size > maxFileSize) {
          onAttachmentReject?.(file, "size");
          continue;
        }
        accepted.push(file);
      }
      if (accepted.length > 0) {
        onAttachFiles(accepted);
      }
    },
    [disabled, maxFileSize, onAttachFiles, onAttachmentReject],
  );

  const onFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files ? Array.from(event.target.files) : [];
    acceptFiles(files);
    event.target.value = "";
  };

  const onDragEnter = (event: DragEvent<HTMLElement>) => {
    if (!onAttachFiles || disabled) return;
    event.preventDefault();
    dragDepthRef.current += 1;
    setIsDragging(true);
  };

  const onDragOver = (event: DragEvent<HTMLElement>) => {
    if (!onAttachFiles || disabled) return;
    event.preventDefault();
  };

  const onDragLeave = (event: DragEvent<HTMLElement>) => {
    if (!onAttachFiles || disabled) return;
    event.preventDefault();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDragging(false);
    }
  };

  const onDrop = (event: DragEvent<HTMLElement>) => {
    if (!onAttachFiles || disabled) return;
    event.preventDefault();
    dragDepthRef.current = 0;
    setIsDragging(false);
    const files = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
    acceptFiles(files);
  };

  const onPaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!onAttachFiles || disabled) return;
    const files: File[] = [];
    if (event.clipboardData?.files && event.clipboardData.files.length > 0) {
      files.push(...Array.from(event.clipboardData.files));
    } else if (event.clipboardData?.items) {
      for (const item of Array.from(event.clipboardData.items)) {
        if (item.kind === "file") {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
    }
    if (files.length > 0) {
      acceptFiles(files);
    }
  };

  const resolvedAttachLabel =
    attachLabel ?? uiLabels.attachments?.attachFiles ?? "Attach files";
  const resolvedDropLabel =
    dropZoneLabel ?? uiLabels.attachments?.dropFiles ?? "Drop files to attach";

  const resolvedSendBody = sendContent ?? sendIcon ?? <ArrowUp />;
  const hasExplicitContent = sendContent !== undefined;
  const body = (
    <>
      {isDragging ? (
        <div className="ui-chat-composer__dropzone" role="status">
          {resolvedDropLabel}
        </div>
      ) : null}
      {attachments && attachments.length > 0 ? (
        <AttachmentTray
          attachments={attachments}
          labels={attachmentLabels}
          onRemove={onRemoveAttachment}
          onRetry={onRetryAttachment}
        />
      ) : null}
      <div className={cx("ui-chat-composer__input-wrap", classes?.inputWrapper)}>
        <textarea
          ref={ref}
          data-testid={testIds?.input}
          className={cx("ui-chat-composer__input", classes?.input)}
          style={inputStyle}
          rows={1}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={ariaLabel}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={onKeyDown}
          onPaste={onAttachFiles ? onPaste : undefined}
        />
      </div>
      <div className={cx("ui-chat-composer__controls", classes?.controls)}>
        <div className={cx("ui-chat-composer__leading", classes?.leading)}>
          {onAttachFiles ? (
            <>
              <input
                ref={fileInputRef}
                accept={accept}
                className="ui-visually-hidden"
                disabled={disabled}
                multiple={multipleAttachments}
                onChange={onFileInputChange}
                tabIndex={-1}
                type="file"
              />
              <Button
                aria-label={resolvedAttachLabel}
                disabled={disabled}
                icon={<Paperclip size={14} />}
                onClick={() => fileInputRef.current?.click()}
                size="sm"
                title={resolvedAttachLabel}
                variant="icon"
              />
            </>
          ) : null}
          {voiceMode !== "off" ? (
            <VoiceInputControl
              disabled={disabled || busy}
              labels={voiceLabels}
              mode={voiceMode}
              onComplete={onVoiceComplete}
              onError={onVoiceError}
            />
          ) : null}
          {leadingActions}
          {hint === undefined ? null : <div className={cx("ui-chat-composer__hint", classes?.hint)}>{hint}</div>}
        </div>
        <div className={cx("ui-chat-composer__actions", classes?.actions)}>
          {trailingActions}
          {onStop && stopLabel ? (
            <button data-testid={testIds?.stop} className={classes?.stop} type="button" disabled={!busy} onClick={onStop} aria-label={stopLabel} title={stopLabel}>
              {stopIcon ?? <Square />}
            </button>
          ) : null}
          <button
            data-testid={testIds?.send}
            data-has-label={hasExplicitContent ? "true" : undefined}
            className={classes?.send}
            type={as === "div" ? "button" : "submit"}
            onClick={as === "div" ? submit : undefined}
            disabled={!canSubmit}
            aria-label={sendLabel}
            title={sendLabel}
          >
            {resolvedSendBody}
          </button>
        </div>
      </div>
    </>
  );

  const sharedWrapperProps = {
    className: cx("ui-chat-composer", className),
    "data-dragging": isDragging ? "true" : undefined,
    "data-density": density === "compact" ? "compact" : undefined,
    onDragEnter: onAttachFiles ? onDragEnter : undefined,
    onDragLeave: onAttachFiles ? onDragLeave : undefined,
    onDragOver: onAttachFiles ? onDragOver : undefined,
    onDrop: onAttachFiles ? onDrop : undefined,
  };

  if (as === "div") {
    return <div {...sharedWrapperProps}>{body}</div>;
  }

  return (
    <form {...sharedWrapperProps} onSubmit={onFormSubmit}>
      {body}
    </form>
  );
}
