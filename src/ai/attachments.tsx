import type { HTMLAttributes } from "react";
import {
  FileText,
  Image,
  LoaderCircle,
  Mic,
  RefreshCw,
  Square,
  Volume2,
  X,
} from "../icons/index.js";
import { cx } from "../internal/cx.js";
import { Button } from "../core/primitives/button.js";
import { useUiLabels } from "../core/primitives/ui-labels.js";
import type {} from "./ui-labels.js";
import {
  useVoiceRecorder,
  type VoiceRecorderError,
  type VoiceRecordingResult,
} from "../headless/voice-recorder.js";

export type ChatAttachmentStatus = "queued" | "uploading" | "ready" | "error";
export type ChatAttachmentKind = "image" | "audio" | "file";

export type ChatAttachmentItem = {
  readonly id: string;
  readonly name: string;
  readonly kind?: ChatAttachmentKind | undefined;
  readonly mimeType?: string | undefined;
  readonly sizeBytes?: number | undefined;
  readonly status?: ChatAttachmentStatus | undefined;
  readonly previewUrl?: string | undefined;
  readonly durationMs?: number | undefined;
  readonly error?: string | undefined;
  readonly href?: string | undefined;
};

export function inferAttachmentKind(
  item: Pick<ChatAttachmentItem, "kind" | "mimeType">,
): ChatAttachmentKind {
  if (item.kind) return item.kind;
  const mime = item.mimeType?.toLowerCase() ?? "";
  if (mime.startsWith("image/")) return "image";
  if (mime.startsWith("audio/")) return "audio";
  return "file";
}

export function formatAttachmentDuration(durationMs: number): string {
  const totalSeconds = Math.max(0, Math.round(durationMs / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

export function formatAttachmentSize(sizeBytes: number): string {
  if (sizeBytes < 1024) return `${sizeBytes} B`;
  if (sizeBytes < 1024 * 1024) return `${(sizeBytes / 1024).toFixed(1)} KB`;
  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isSafeAttachmentUrl(url: string | undefined): string | undefined {
  if (!url) return undefined;
  const trimmed = url.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith("/") || trimmed.startsWith("blob:") || trimmed.startsWith("data:image/") || trimmed.startsWith("data:audio/")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return trimmed;
    }
  } catch {
    return undefined;
  }
  return undefined;
}

export type AttachmentTrayLabels = {
  readonly removeAttachment?: string | undefined;
  readonly retryAttachment?: string | undefined;
  readonly uploading?: string | undefined;
  readonly queued?: string | undefined;
  readonly uploadError?: string | undefined;
};

export type AttachmentTrayProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  readonly attachments: readonly ChatAttachmentItem[];
  readonly onRemove?: ((id: string) => void) | undefined;
  readonly onRetry?: ((id: string) => void) | undefined;
  readonly labels?: AttachmentTrayLabels | undefined;
};

/**
 * Composer attachment tray showing queued, uploading, ready, and error states,
 * image thumbnails, audio duration chips, and per-item remove/retry controls.
 */
export function AttachmentTray({
  attachments,
  onRemove,
  onRetry,
  labels,
  className,
  ...props
}: AttachmentTrayProps) {
  const uiLabels = useUiLabels();

  if (attachments.length === 0) return null;

  const removeBase =
    labels?.removeAttachment ?? uiLabels.attachments?.removeAttachment ?? "Remove";
  const retryLabel =
    labels?.retryAttachment ?? uiLabels.attachments?.retryAttachment ?? uiLabels.retry ?? "Retry";
  const uploadingLabel =
    labels?.uploading ?? uiLabels.attachments?.uploading ?? "Uploading...";
  const queuedLabel = labels?.queued ?? uiLabels.attachments?.queued ?? "Queued";
  const errorFallback =
    labels?.uploadError ?? uiLabels.attachments?.uploadError ?? "Upload failed";

  return (
    <div {...props} className={cx("ui-attachment-tray", className)} role="list">
      {attachments.map((item) => {
        const kind = inferAttachmentKind(item);
        const status = item.status ?? "ready";
        const previewUrl = isSafeAttachmentUrl(item.previewUrl);

        return (
          <div
            key={item.id}
            className="ui-attachment-chip"
            data-kind={kind}
            data-status={status}
            role="listitem"
          >
            <div className="ui-attachment-chip__media">
              {kind === "image" && previewUrl ? (
                <img
                  alt={item.name}
                  className="ui-attachment-chip__thumb"
                  src={previewUrl}
                />
              ) : kind === "image" ? (
                <Image size={14} />
              ) : kind === "audio" ? (
                <Volume2 size={14} />
              ) : (
                <FileText size={14} />
              )}
            </div>
            <div className="ui-attachment-chip__meta">
              <span className="ui-attachment-chip__name" title={item.name}>
                {item.name}
              </span>
              <span className="ui-attachment-chip__sub">
                {status === "uploading" ? (
                  <>
                    <LoaderCircle className="ui-chat-thinking__icon" size={12} />
                    <span>{uploadingLabel}</span>
                  </>
                ) : status === "queued" ? (
                  <span>{queuedLabel}</span>
                ) : status === "error" ? (
                  <span className="ui-attachment-chip__error">
                    {item.error ?? errorFallback}
                  </span>
                ) : kind === "audio" && item.durationMs !== undefined ? (
                  <span>{formatAttachmentDuration(item.durationMs)}</span>
                ) : item.sizeBytes !== undefined ? (
                  <span>{formatAttachmentSize(item.sizeBytes)}</span>
                ) : null}
              </span>
            </div>
            <div className="ui-attachment-chip__actions">
              {status === "error" && onRetry ? (
                <Button
                  aria-label={`${retryLabel} ${item.name}`}
                  icon={<RefreshCw size={12} />}
                  onClick={() => onRetry(item.id)}
                  size="sm"
                  variant="icon"
                />
              ) : null}
              {onRemove ? (
                <Button
                  aria-label={`${removeBase} ${item.name}`}
                  icon={<X size={12} />}
                  onClick={() => onRemove(item.id)}
                  size="sm"
                  variant="icon"
                />
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}

export type VoiceInputMode = "off" | "dictation" | "audio";

export type VoiceInputControlLabels = {
  readonly startRecording?: string | undefined;
  readonly stopRecording?: string | undefined;
  readonly cancelRecording?: string | undefined;
  readonly recording?: string | undefined;
  readonly unsupported?: string | undefined;
};

export type VoiceInputControlProps = {
  readonly mode?: VoiceInputMode | undefined;
  readonly disabled?: boolean | undefined;
  readonly mimeType?: string | undefined;
  readonly maxDurationMs?: number | undefined;
  readonly onComplete?: ((result: VoiceRecordingResult) => void) | undefined;
  readonly onError?: ((error: VoiceRecorderError) => void) | undefined;
  readonly labels?: VoiceInputControlLabels | undefined;
  readonly className?: string | undefined;
};

/**
 * Opt-in voice capture control backed by `useVoiceRecorder` (`MediaRecorder`).
 * Returns a neutral `Blob + durationMs` via `onComplete` so callers decide
 * between dictation transcription or direct audio attachment.
 */
export function VoiceInputControl({
  mode = "dictation",
  disabled = false,
  mimeType,
  maxDurationMs,
  onComplete,
  onError,
  labels,
  className,
}: VoiceInputControlProps) {
  const uiLabels = useUiLabels();
  const recorder = useVoiceRecorder({
    mimeType,
    maxDurationMs,
    onComplete,
    onError,
  });

  if (mode === "off") return null;

  const startLabel =
    labels?.startRecording ?? uiLabels.attachments?.startRecording ?? "Start voice input";
  const stopLabel =
    labels?.stopRecording ?? uiLabels.attachments?.stopRecording ?? "Stop recording";
  const cancelLabel =
    labels?.cancelRecording ?? uiLabels.attachments?.cancelRecording ?? "Cancel recording";
  const recordingLabel =
    labels?.recording ?? uiLabels.attachments?.recording ?? "Recording";
  const unsupportedLabel =
    labels?.unsupported
    ?? uiLabels.attachments?.voiceUnsupported
    ?? "Voice recording is not supported in this browser";

  return (
    <div className={cx("ui-voice-control", className)} data-mode={mode} data-status={recorder.status}>
      {recorder.isRecording ? (
        <div className="ui-voice-control__active" role="status">
          <span aria-hidden="true" className="ui-voice-control__dot" />
          <span className="ui-voice-control__timer">
            {recordingLabel} {formatAttachmentDuration(recorder.elapsedMs)}
          </span>
          <Button
            aria-label={stopLabel}
            icon={<Square size={12} />}
            onClick={() => void recorder.stop()}
            size="sm"
            title={stopLabel}
            variant="danger"
          />
          <Button
            aria-label={cancelLabel}
            icon={<X size={12} />}
            onClick={recorder.cancel}
            size="sm"
            title={cancelLabel}
            variant="ghost"
          />
        </div>
      ) : (
        <Button
          aria-label={startLabel}
          disabled={disabled || !recorder.isSupported || recorder.status === "requesting"}
          icon={<Mic size={14} />}
          loading={recorder.status === "requesting"}
          onClick={() => void recorder.start()}
          size="sm"
          title={!recorder.isSupported ? unsupportedLabel : startLabel}
          variant="icon"
        />
      )}
      {recorder.error ? (
        <span className="ui-voice-control__error" role="alert">
          {recorder.error.message}
        </span>
      ) : null}
    </div>
  );
}

export type MessageAttachmentsLabels = {
  readonly openImage?: string | undefined;
  readonly downloadFile?: string | undefined;
  readonly audioLabel?: string | undefined;
};

export type MessageAttachmentsProps = Omit<HTMLAttributes<HTMLDivElement>, "children"> & {
  readonly attachments: readonly ChatAttachmentItem[];
  readonly onPreviewImage?: ((attachment: ChatAttachmentItem) => void) | undefined;
  readonly onOpenAttachment?: ((attachment: ChatAttachmentItem) => void) | undefined;
  readonly labels?: MessageAttachmentsLabels | undefined;
};

/**
 * Renders message-level multimodal attachments inside a chat bubble:
 * clickable image thumbnails, inline audio playback, and file chips.
 */
export function MessageAttachments({
  attachments,
  onPreviewImage,
  onOpenAttachment,
  labels,
  className,
  ...props
}: MessageAttachmentsProps) {
  const uiLabels = useUiLabels();

  if (attachments.length === 0) return null;

  const openImageLabel =
    labels?.openImage ?? uiLabels.attachments?.openImage ?? "Preview image";
  const audioLabel =
    labels?.audioLabel ?? uiLabels.attachments?.audioLabel ?? "Audio attachment";

  return (
    <div {...props} className={cx("ui-message-attachments", className)} role="list">
      {attachments.map((item) => {
        const kind = inferAttachmentKind(item);
        const mediaUrl = isSafeAttachmentUrl(item.previewUrl ?? item.href);
        const linkHref = isSafeAttachmentUrl(item.href);

        if (kind === "image" && mediaUrl) {
          if (onPreviewImage) {
            return (
              <div key={item.id} role="listitem">
                <button
                  aria-label={`${openImageLabel}: ${item.name}`}
                  className="ui-message-attachment ui-message-attachment--image"
                  onClick={() => onPreviewImage(item)}
                  type="button"
                >
                  <img alt={item.name} className="ui-message-attachment__img" src={mediaUrl} />
                </button>
              </div>
            );
          }
          return (
            <div
              key={item.id}
              className="ui-message-attachment ui-message-attachment--image"
              role="listitem"
            >
              <img alt={item.name} className="ui-message-attachment__img" src={mediaUrl} />
            </div>
          );
        }

        if (kind === "audio") {
          return (
            <div
              key={item.id}
              className="ui-message-attachment ui-message-attachment--audio"
              role="listitem"
            >
              <div className="ui-message-attachment__audio-head">
                <Volume2 size={14} />
                <span className="ui-message-attachment__name">{item.name}</span>
                {item.durationMs !== undefined ? (
                  <span className="ui-message-attachment__meta">
                    {formatAttachmentDuration(item.durationMs)}
                  </span>
                ) : null}
              </div>
              {mediaUrl ? (
                <audio
                  aria-label={`${audioLabel}: ${item.name}`}
                  className="ui-message-attachment__audio"
                  controls
                  src={mediaUrl}
                />
              ) : null}
            </div>
          );
        }

        const fileContent = (
          <>
            <FileText size={14} />
            <span className="ui-message-attachment__name">{item.name}</span>
            {item.sizeBytes !== undefined ? (
              <span className="ui-message-attachment__meta">
                {formatAttachmentSize(item.sizeBytes)}
              </span>
            ) : null}
          </>
        );

        if (onOpenAttachment) {
          return (
            <div key={item.id} role="listitem">
              <button
                className="ui-message-attachment ui-message-attachment--file"
                onClick={() => onOpenAttachment(item)}
                type="button"
              >
                {fileContent}
              </button>
            </div>
          );
        }

        if (linkHref) {
          return (
            <div key={item.id} role="listitem">
              <a
                className="ui-message-attachment ui-message-attachment--file"
                href={linkHref}
                rel="noopener noreferrer"
                target="_blank"
              >
                {fileContent}
              </a>
            </div>
          );
        }

        return (
          <div
            key={item.id}
            className="ui-message-attachment ui-message-attachment--file"
            role="listitem"
          >
            {fileContent}
          </div>
        );
      })}
    </div>
  );
}
