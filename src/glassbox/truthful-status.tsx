import { Badge } from "../core/data/badge.js";
import { AlertTriangle, CircleAlert } from "../icons/index.js";

export interface LiveActivityGlyphLabels {
  readonly active?: string | undefined;
  readonly stalled?: string | undefined;
}

export interface LiveActivityGlyphProps {
  readonly active: boolean;
  readonly stalled?: boolean | undefined;
  readonly labels?: LiveActivityGlyphLabels | undefined;
  readonly className?: string | undefined;
}

/**
 * Lease-honest live execution indicator: pulses only while actively running
 * with a healthy lease; switches immediately to a static warning indicator
 * when stalled. Respects `prefers-reduced-motion`.
 */
export function LiveActivityGlyph({
  active,
  stalled = false,
  labels,
  className,
}: LiveActivityGlyphProps) {
  if (!active && !stalled) return null;
  if (stalled) {
    const stalledLabel = labels?.stalled ?? "Stale or stalled lease";
    return (
      <span
        className={className ? `ui-live-glyph ui-live-glyph--stalled ${className}` : "ui-live-glyph ui-live-glyph--stalled"}
        role="img"
        aria-label={stalledLabel}
        title={stalledLabel}
      >
        <CircleAlert aria-hidden="true" />
      </span>
    );
  }
  const activeLabel = labels?.active ?? "Active execution";
  return (
    <span
      className={className ? `ui-live-glyph ui-live-glyph--active ${className}` : "ui-live-glyph ui-live-glyph--active"}
      role="img"
      aria-label={activeLabel}
      title={activeLabel}
    >
      <span className="ui-live-glyph__pulse" aria-hidden="true" />
    </span>
  );
}

export interface TruthfulMetricProps {
  readonly value: number | string | null | undefined;
  readonly loading?: boolean | undefined;
  readonly error?: boolean | undefined;
  readonly unit?: string | undefined;
  readonly unknownLabel?: string | undefined;
  readonly className?: string | undefined;
}

/**
 * Epistemically honest metric value ("Unknown != 0"):
 * Never fabricates a zero when data failed to load, is pending, or is absent.
 */
export function TruthfulMetric({
  value,
  loading = false,
  error = false,
  unit,
  unknownLabel = "Not yet reported",
  className,
}: TruthfulMetricProps) {
  if (loading) {
    return (
      <span
        className={className ? `ui-truthful-metric ui-truthful-metric--muted ${className}` : "ui-truthful-metric ui-truthful-metric--muted"}
        aria-busy="true"
      >
        —
      </span>
    );
  }
  if (error || value === null || value === undefined) {
    return (
      <Badge
        tone="warning"
        className={className ? `ui-truthful-metric ui-truthful-metric--unknown ${className}` : "ui-truthful-metric ui-truthful-metric--unknown"}
      >
        <AlertTriangle aria-hidden="true" /> {unknownLabel}
      </Badge>
    );
  }
  return (
    <span className={className ? `ui-truthful-metric ui-truthful-metric--value ${className}` : "ui-truthful-metric ui-truthful-metric--value"}>
      {value}{unit ? ` ${unit}` : ""}
    </span>
  );
}
