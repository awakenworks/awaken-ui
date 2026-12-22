import { act, fireEvent, render, renderHook, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it, vi } from "vitest";
import {
  AttachmentTray,
  Button,
  ChatComposer,
  CopilotDock,
  MessageAttachments,
  VoiceInputControl,
  formatAttachmentDuration,
  formatAttachmentSize,
  inferAttachmentKind,
  useCopilotConversations,
  useVoiceRecorder,
  type ChatAttachmentItem,
} from "../index.js";

class MockMediaRecorder {
  static isTypeSupported = vi.fn(() => true);
  state: "inactive" | "recording" | "paused" = "inactive";
  mimeType: string;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: (() => void) | null = null;

  constructor(_stream: MediaStream, options?: MediaRecorderOptions) {
    this.mimeType = options?.mimeType ?? "audio/webm";
  }

  start() {
    this.state = "recording";
  }

  stop() {
    if (this.state === "inactive") return;
    this.state = "inactive";
    this.ondataavailable?.({ data: new Blob(["voice-bytes"], { type: this.mimeType }) });
    this.onstop?.();
  }
}

describe("useVoiceRecorder headless hook", () => {
  it("reports unsupported when MediaRecorder API is missing", async () => {
    const origRecorder = globalThis.MediaRecorder;
    const onError = vi.fn();
    // @ts-expect-error testing missing browser API
    delete globalThis.MediaRecorder;
    try {
      const { result } = renderHook(() => useVoiceRecorder({ onError }));
      expect(result.current.isSupported).toBe(false);
      let started = true;
      await act(async () => {
        started = await result.current.start();
      });
      expect(started).toBe(false);
      expect(result.current.status).toBe("error");
      expect(result.current.error?.code).toBe("unsupported");
      expect(onError).toHaveBeenCalledOnce();
    } finally {
      globalThis.MediaRecorder = origRecorder;
    }
  });

  it("handles permission denial, records and returns Blob + durationMs, and supports cancel", async () => {
    const origRecorder = globalThis.MediaRecorder;
    const origMediaDevices = navigator.mediaDevices;
    const stopTrack = vi.fn();
    const fakeStream = { getTracks: () => [{ stop: stopTrack }] } as unknown as MediaStream;
    const getUserMedia = vi.fn<() => Promise<MediaStream>>();

    globalThis.MediaRecorder = MockMediaRecorder as unknown as typeof MediaRecorder;
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: { getUserMedia },
    });

    try {
      const denied = new Error("User denied");
      denied.name = "NotAllowedError";
      getUserMedia.mockRejectedValueOnce(denied);

      const { result } = renderHook(() => useVoiceRecorder());
      await act(async () => {
        expect(await result.current.start()).toBe(false);
      });
      expect(result.current.error?.code).toBe("permission-denied");

      getUserMedia.mockResolvedValueOnce(fakeStream);
      await act(async () => {
        expect(await result.current.start()).toBe(true);
      });
      expect(result.current.isRecording).toBe(true);

      let recorded: { blob: Blob; durationMs: number; mimeType: string } | null = null;
      await act(async () => {
        recorded = await result.current.stop();
      });
      expect(recorded).not.toBeNull();
      expect(recorded!.blob.size).toBeGreaterThan(0);
      expect(recorded!.mimeType).toBe("audio/webm");
      expect(stopTrack).toHaveBeenCalledTimes(1);

      const onComplete = vi.fn();
      getUserMedia.mockResolvedValueOnce(fakeStream);
      const cancelHook = renderHook(() => useVoiceRecorder({ onComplete }));
      await act(async () => {
        await cancelHook.result.current.start();
      });
      act(() => {
        cancelHook.result.current.cancel();
      });
      expect(cancelHook.result.current.status).toBe("idle");
      expect(onComplete).not.toHaveBeenCalled();
    } finally {
      globalThis.MediaRecorder = origRecorder;
      Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: origMediaDevices,
      });
    }
  });
});

describe("useCopilotConversations headless hook", () => {
  it("creates, selects, renames, removes, and hydrates without clobbering in-session drafts", () => {
    const { result } = renderHook(() =>
      useCopilotConversations({
        initialConversations: [{ id: "remote-1", title: "Existing thread", messageCount: 2 }],
        createId: () => "local-draft-1",
      }),
    );

    expect(result.current.activeId).toBe("remote-1");

    act(() => {
      result.current.createConversation({ title: "Unsaved local thread" });
    });
    expect(result.current.activeId).toBe("local-draft-1");
    expect(result.current.conversations).toHaveLength(2);

    act(() => {
      result.current.renameConversation("remote-1", "Pinned title");
    });

    // Hydrate remote list that does NOT yet include local-draft-1 and has stale title for remote-1
    act(() => {
      result.current.hydrateConversations([
        { id: "remote-1", title: "Stale server title", messageCount: 4 },
        { id: "remote-2", title: "Another thread", messageCount: 1 },
      ]);
    });

    expect(result.current.activeId).toBe("local-draft-1");
    expect(result.current.conversations.map((c) => c.id)).toEqual([
      "local-draft-1",
      "remote-1",
      "remote-2",
    ]);
    expect(result.current.conversations.find((c) => c.id === "remote-1")?.title).toBe("Pinned title");
    expect(result.current.conversations.find((c) => c.id === "remote-1")?.messageCount).toBe(4);

    act(() => {
      result.current.removeConversation("local-draft-1");
    });
    expect(result.current.activeId).toBe("remote-1");
  });
});

describe("Multimodal attachments, VoiceInputControl, and ChatComposer integration", () => {
  it("formats attachment helpers and renders AttachmentTray and MessageAttachments", async () => {
    const user = userEvent.setup();
    const onRemove = vi.fn();
    const onRetry = vi.fn();
    const onPreviewImage = vi.fn();

    expect(inferAttachmentKind({ mimeType: "image/png" })).toBe("image");
    expect(inferAttachmentKind({ mimeType: "audio/webm" })).toBe("audio");
    expect(inferAttachmentKind({ mimeType: "application/pdf" })).toBe("file");
    expect(formatAttachmentDuration(65_000)).toBe("1:05");
    expect(formatAttachmentSize(2048)).toBe("2.0 KB");

    const items: ChatAttachmentItem[] = [
      { id: "img-1", name: "shot.png", mimeType: "image/png", status: "ready", previewUrl: "blob:shot" },
      { id: "aud-1", name: "note.webm", mimeType: "audio/webm", status: "ready", durationMs: 12_000, previewUrl: "blob:aud" },
      { id: "err-1", name: "data.csv", mimeType: "text/csv", status: "error", error: "Too large" },
    ];

    render(
      <div>
        <AttachmentTray attachments={items} onRemove={onRemove} onRetry={onRetry} />
        <MessageAttachments attachments={items.slice(0, 2)} onPreviewImage={onPreviewImage} />
        <VoiceInputControl mode="off" />
      </div>,
    );

    expect(screen.getByText("Too large")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Retry data.csv" }));
    expect(onRetry).toHaveBeenCalledWith("err-1");
    await user.click(screen.getByRole("button", { name: "Remove shot.png" }));
    expect(onRemove).toHaveBeenCalledWith("img-1");

    await user.click(screen.getByRole("button", { name: "Preview image: shot.png" }));
    expect(onPreviewImage).toHaveBeenCalledWith(items[0]);
  });

  it("supports opt-in drop, paste, file size guard, and attachment-only submit in ChatComposer", () => {
    const onAttachFiles = vi.fn();
    const onReject = vi.fn();
    const onSubmit = vi.fn();

    const { rerender } = render(
      <ChatComposer
        value=""
        onChange={vi.fn()}
        onSubmit={onSubmit}
        placeholder="Ask..."
        ariaLabel="Ask"
        sendLabel="Send"
        onAttachFiles={onAttachFiles}
        maxFileSize={100}
        onAttachmentReject={onReject}
        attachments={[{ id: "a1", name: "report.pdf", status: "ready" }]}
      />,
    );

    expect(screen.getByRole("button", { name: "Attach files" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Send" })).toBeEnabled();

    const small = new File(["ok"], "ok.txt", { type: "text/plain" });
    const huge = new File([new Uint8Array(200)], "huge.bin", { type: "application/octet-stream" });
    fireEvent.paste(screen.getByRole("textbox"), {
      clipboardData: { files: [small, huge], items: [] },
    });
    expect(onAttachFiles).toHaveBeenCalledWith([small]);
    expect(onReject).toHaveBeenCalledWith(huge, "size");

    rerender(
      <ChatComposer
        value="Hello"
        onChange={vi.fn()}
        onSubmit={onSubmit}
        placeholder="Ask..."
        ariaLabel="Ask"
        sendLabel="Send"
        attachments={[{ id: "a2", name: "uploading.pdf", status: "uploading" }]}
      />,
    );
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });
});

describe("CopilotDock Focus Mode & headerActions", () => {
  it("renders headerActions, toggles Focus Mode, and lets Escape exit Focus Mode before closing dock", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onFocusModeChange = vi.fn();

    function FocusHarness() {
      const [open, setOpen] = useState(true);
      return (
        <CopilotDock
          open={open}
          onOpenChange={(next) => {
            onOpenChange(next);
            setOpen(next);
          }}
          title="Copilot"
          forcePresentation="overlay"
          allowFocusMode
          defaultFocusMode={false}
          onFocusModeChange={onFocusModeChange}
          headerActions={<Button size="sm" variant="ghost">New thread</Button>}
        >
          <p>Conversation body</p>
        </CopilotDock>
      );
    }

    render(<FocusHarness />);
    expect(screen.getByRole("button", { name: "New thread" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Enter focus mode" }));
    expect(onFocusModeChange).toHaveBeenCalledWith(true);
    expect(screen.getByRole("button", { name: "Exit focus mode" })).toHaveAttribute("aria-pressed", "true");

    // First Escape exits Focus Mode without closing the dock
    await user.keyboard("{Escape}");
    expect(onFocusModeChange).toHaveBeenLastCalledWith(false);
    expect(onOpenChange).not.toHaveBeenCalled();
    expect(screen.getByText("Conversation body")).toBeVisible();

    // Second Escape closes the overlay dock
    await user.keyboard("{Escape}");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
