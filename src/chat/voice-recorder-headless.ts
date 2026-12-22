import { useCallback, useEffect, useRef, useState } from "react";

export type VoiceRecorderStatus = "idle" | "requesting" | "recording" | "error";

export type VoiceRecordingResult = {
  readonly blob: Blob;
  readonly durationMs: number;
  readonly mimeType: string;
};

export type VoiceRecorderErrorCode =
  | "unsupported"
  | "permission-denied"
  | "no-device"
  | "recorder-error";

export type VoiceRecorderError = {
  readonly code: VoiceRecorderErrorCode;
  readonly message: string;
};

export type UseVoiceRecorderOptions = {
  readonly mimeType?: string | undefined;
  readonly maxDurationMs?: number | undefined;
  readonly tickIntervalMs?: number | undefined;
  readonly onComplete?: ((result: VoiceRecordingResult) => void) | undefined;
  readonly onError?: ((error: VoiceRecorderError) => void) | undefined;
};

export type UseVoiceRecorderResult = {
  readonly status: VoiceRecorderStatus;
  readonly isSupported: boolean;
  readonly isRecording: boolean;
  readonly elapsedMs: number;
  readonly error: VoiceRecorderError | null;
  readonly lastRecording: VoiceRecordingResult | null;
  readonly start: () => Promise<boolean>;
  readonly stop: () => Promise<VoiceRecordingResult | null>;
  readonly cancel: () => void;
  readonly clearError: () => void;
};

function detectVoiceSupport(): boolean {
  return (
    typeof navigator !== "undefined"
    && typeof navigator.mediaDevices?.getUserMedia === "function"
    && typeof MediaRecorder !== "undefined"
  );
}

function mapMediaError(err: unknown): VoiceRecorderError {
  if (err && typeof err === "object") {
    const name = "name" in err && typeof err.name === "string" ? err.name : "";
    const message = "message" in err && typeof err.message === "string" ? err.message : "";
    if (name === "NotAllowedError" || name === "PermissionDeniedError" || name === "SecurityError") {
      return {
        code: "permission-denied",
        message: message || "Microphone permission was denied.",
      };
    }
    if (name === "NotFoundError" || name === "DevicesNotFoundError") {
      return {
        code: "no-device",
        message: message || "No microphone device is available.",
      };
    }
    if (message) {
      return { code: "recorder-error", message };
    }
  }
  return { code: "recorder-error", message: "Unable to record audio." };
}

/**
 * Headless MediaRecorder controller for browser voice capture.
 * Handles missing APIs, permission rejections, elapsed timer, optional max duration,
 * cancel/discard, and media-track cleanup without coupling to any ASR service.
 */
export function useVoiceRecorder({
  mimeType,
  maxDurationMs,
  tickIntervalMs = 200,
  onComplete,
  onError,
}: UseVoiceRecorderOptions = {}): UseVoiceRecorderResult {
  const isSupported = detectVoiceSupport();
  const [status, setStatus] = useState<VoiceRecorderStatus>("idle");
  const [elapsedMs, setElapsedMs] = useState(0);
  const [error, setError] = useState<VoiceRecorderError | null>(null);
  const [lastRecording, setLastRecording] = useState<VoiceRecordingResult | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startedAtRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cancelledRef = useRef(false);
  const stopResolverRef = useRef<((result: VoiceRecordingResult | null) => void) | null>(null);
  const onCompleteRef = useRef(onComplete);
  const onErrorRef = useRef(onError);
  onCompleteRef.current = onComplete;
  onErrorRef.current = onError;

  const stopTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const releaseStream = useCallback(() => {
    const stream = streamRef.current;
    if (stream) {
      for (const track of stream.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
  }, []);

  const reportError = useCallback((nextError: VoiceRecorderError) => {
    setError(nextError);
    setStatus("error");
    onErrorRef.current?.(nextError);
  }, []);

  const stop = useCallback((): Promise<VoiceRecordingResult | null> => {
    const recorder = recorderRef.current;
    if (!recorder || recorder.state === "inactive") {
      stopTimer();
      releaseStream();
      setStatus("idle");
      return Promise.resolve(null);
    }
    cancelledRef.current = false;
    return new Promise((resolve) => {
      stopResolverRef.current = resolve;
      try {
        recorder.stop();
      } catch (err) {
        stopTimer();
        releaseStream();
        recorderRef.current = null;
        stopResolverRef.current = null;
        reportError(mapMediaError(err));
        resolve(null);
      }
    });
  }, [releaseStream, reportError, stopTimer]);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    stopTimer();
    chunksRef.current = [];
    const recorder = recorderRef.current;
    recorderRef.current = null;
    if (recorder && recorder.state !== "inactive") {
      try {
        recorder.stop();
      } catch {
        // Ignore stop errors during cancellation cleanup.
      }
    }
    releaseStream();
    setElapsedMs(0);
    setStatus("idle");
    if (stopResolverRef.current) {
      const resolve = stopResolverRef.current;
      stopResolverRef.current = null;
      resolve(null);
    }
  }, [releaseStream, stopTimer]);

  const start = useCallback(async (): Promise<boolean> => {
    if (!detectVoiceSupport()) {
      reportError({
        code: "unsupported",
        message: "Voice recording is not supported in this browser.",
      });
      return false;
    }
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      return false;
    }

    setError(null);
    setElapsedMs(0);
    setStatus("requesting");
    cancelledRef.current = false;
    chunksRef.current = [];

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (cancelledRef.current) {
        for (const track of stream.getTracks()) track.stop();
        setStatus("idle");
        return false;
      }

      streamRef.current = stream;
      const options: MediaRecorderOptions = {};
      if (
        mimeType
        && (typeof MediaRecorder.isTypeSupported !== "function"
          || MediaRecorder.isTypeSupported(mimeType))
      ) {
        options.mimeType = mimeType;
      }

      const recorder = new MediaRecorder(stream, options);
      recorderRef.current = recorder;

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        stopTimer();
        releaseStream();
        recorderRef.current = null;
        const nextErr: VoiceRecorderError = {
          code: "recorder-error",
          message: "Audio recording failed.",
        };
        reportError(nextErr);
        if (stopResolverRef.current) {
          const resolve = stopResolverRef.current;
          stopResolverRef.current = null;
          resolve(null);
        }
      };

      recorder.onstop = () => {
        stopTimer();
        releaseStream();
        recorderRef.current = null;
        const durationMs = Math.max(0, Date.now() - startedAtRef.current);

        if (cancelledRef.current) {
          chunksRef.current = [];
          setElapsedMs(0);
          setStatus("idle");
          if (stopResolverRef.current) {
            const resolve = stopResolverRef.current;
            stopResolverRef.current = null;
            resolve(null);
          }
          return;
        }

        const resolvedMime =
          recorder.mimeType
          || chunksRef.current[0]?.type
          || mimeType
          || "audio/webm";
        const blob = new Blob(chunksRef.current, { type: resolvedMime });
        chunksRef.current = [];
        const result: VoiceRecordingResult = {
          blob,
          durationMs,
          mimeType: resolvedMime,
        };
        setElapsedMs(durationMs);
        setLastRecording(result);
        setStatus("idle");
        onCompleteRef.current?.(result);
        if (stopResolverRef.current) {
          const resolve = stopResolverRef.current;
          stopResolverRef.current = null;
          resolve(result);
        }
      };

      startedAtRef.current = Date.now();
      recorder.start();
      setStatus("recording");

      stopTimer();
      timerRef.current = setInterval(() => {
        const nextElapsed = Math.max(0, Date.now() - startedAtRef.current);
        setElapsedMs(nextElapsed);
        if (maxDurationMs !== undefined && nextElapsed >= maxDurationMs) {
          void stop();
        }
      }, Math.max(50, tickIntervalMs));

      return true;
    } catch (err) {
      stopTimer();
      releaseStream();
      recorderRef.current = null;
      reportError(mapMediaError(err));
      return false;
    }
  }, [maxDurationMs, mimeType, releaseStream, reportError, stop, stopTimer, tickIntervalMs]);

  const clearError = useCallback(() => {
    setError(null);
    setStatus((current) => (current === "error" ? "idle" : current));
  }, []);

  useEffect(() => {
    return () => {
      cancelledRef.current = true;
      stopTimer();
      const recorder = recorderRef.current;
      recorderRef.current = null;
      if (recorder && recorder.state !== "inactive") {
        try {
          recorder.stop();
        } catch {
          // Ignore stop errors during unmount cleanup.
        }
      }
      releaseStream();
    };
  }, [releaseStream, stopTimer]);

  return {
    status,
    isSupported,
    isRecording: status === "recording",
    elapsedMs,
    error,
    lastRecording,
    start,
    stop,
    cancel,
    clearError,
  };
}
