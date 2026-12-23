import { useCallback, useEffect, useState } from "react";

export interface UseReplayTimelineOptions {
  readonly count: number;
  readonly initialIndex?: number | undefined;
  readonly intervalMs?: number | undefined;
}

export interface UseReplayTimelineResult {
  readonly index: number;
  readonly playing: boolean;
  readonly canStepBack: boolean;
  readonly canStepForward: boolean;
  readonly seek: (nextIndex: number) => void;
  readonly stepBack: () => void;
  readonly stepForward: () => void;
  readonly play: () => void;
  readonly pause: () => void;
  readonly togglePlay: () => void;
  readonly reset: () => void;
}

function clampIndex(value: number, count: number): number {
  if (count <= 0) return 0;
  return Math.max(0, Math.min(count - 1, Math.trunc(value)));
}

/**
 * Pure headless read-only timeline replay controller for execution traces,
 * audit trails, and multi-turn conversation playback.
 */
export function useReplayTimeline({
  count,
  initialIndex,
  intervalMs = 900,
}: UseReplayTimelineOptions): UseReplayTimelineResult {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(
    initialIndex === undefined ? null : initialIndex,
  );
  const [playing, setPlaying] = useState(false);

  const index = selectedIndex === null
    ? Math.max(0, count - 1)
    : clampIndex(selectedIndex, count);
  const canStepBack = count > 1 && index > 0;
  const canStepForward = count > 1 && index < count - 1;

  const seek = useCallback((nextIndex: number) => {
    setSelectedIndex(clampIndex(nextIndex, count));
  }, [count]);

  const stepBack = useCallback(() => {
    setPlaying(false);
    setSelectedIndex((current) => {
      const base = current === null ? Math.max(0, count - 1) : clampIndex(current, count);
      return clampIndex(base - 1, count);
    });
  }, [count]);

  const stepForward = useCallback(() => {
    setPlaying(false);
    setSelectedIndex((current) => {
      const base = current === null ? Math.max(0, count - 1) : clampIndex(current, count);
      return clampIndex(base + 1, count);
    });
  }, [count]);

  const play = useCallback(() => {
    if (count <= 1) return;
    setSelectedIndex((current) => {
      const base = current === null ? Math.max(0, count - 1) : clampIndex(current, count);
      return base >= count - 1 ? 0 : base;
    });
    setPlaying(true);
  }, [count]);

  const pause = useCallback(() => {
    setPlaying(false);
  }, []);

  const togglePlay = useCallback(() => {
    if (playing) {
      setPlaying(false);
    } else {
      play();
    }
  }, [play, playing]);

  const reset = useCallback(() => {
    setPlaying(false);
    setSelectedIndex(0);
  }, []);

  useEffect(() => {
    if (!playing || count <= 1) return;
    const timer = window.setInterval(() => {
      setSelectedIndex((current) => {
        const clamped = current === null ? 0 : clampIndex(current, count);
        if (clamped >= count - 1) {
          setPlaying(false);
          return clamped;
        }
        return clamped + 1;
      });
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [count, intervalMs, playing]);

  return {
    index,
    playing,
    canStepBack,
    canStepForward,
    seek,
    stepBack,
    stepForward,
    play,
    pause,
    togglePlay,
    reset,
  };
}
