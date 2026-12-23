export interface VirtualWindowInput {
  readonly totalCount: number;
  readonly rowHeight: number;
  readonly viewportHeight: number;
  readonly scrollTop: number;
  readonly overscan?: number | undefined;
}

export interface VirtualWindow {
  readonly startIndex: number;
  readonly endIndex: number;
  readonly topPadding: number;
  readonly bottomPadding: number;
}

/**
 * Pure row-window calculation for virtualized tables and lists.
 * Returns inclusive `startIndex`, exclusive `endIndex`, and exact top/bottom spacer heights.
 */
export function computeVirtualWindow({
  totalCount,
  rowHeight,
  viewportHeight,
  scrollTop,
  overscan = 5,
}: VirtualWindowInput): VirtualWindow {
  if (totalCount <= 0 || rowHeight <= 0 || viewportHeight <= 0) {
    return { startIndex: 0, endIndex: Math.max(0, totalCount), topPadding: 0, bottomPadding: 0 };
  }
  const safeScroll = Math.max(0, scrollTop);
  const rawStart = Math.floor(safeScroll / rowHeight);
  const visibleCount = Math.ceil(viewportHeight / rowHeight);
  const startIndex = Math.max(0, rawStart - overscan);
  const endIndex = Math.min(totalCount, rawStart + visibleCount + overscan);
  return {
    startIndex,
    endIndex,
    topPadding: startIndex * rowHeight,
    bottomPadding: Math.max(0, (totalCount - endIndex) * rowHeight),
  };
}

export function toggleSelectionKey(selected: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(selected);
  if (next.has(key)) next.delete(key);
  else next.add(key);
  return next;
}

export function toggleAllSelectionKeys(
  selected: ReadonlySet<string>,
  visibleKeys: readonly string[],
): Set<string> {
  const next = new Set(selected);
  const allSelected = visibleKeys.length > 0 && visibleKeys.every((key) => next.has(key));
  for (const key of visibleKeys) {
    if (allSelected) next.delete(key);
    else next.add(key);
  }
  return next;
}
