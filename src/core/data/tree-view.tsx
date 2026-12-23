import {
  useCallback,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
  type ReactNode,
  type Ref,
} from "react";
import { ChevronDown, ChevronRight } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import {
  flattenVisibleTree,
  type FlattenedTreeNode,
  type TreeNodeData,
} from "../../pure/tree-view.js";

export interface TreeViewNode extends TreeNodeData {
  readonly icon?: ReactNode | undefined;
  readonly meta?: ReactNode | undefined;
  readonly children?: readonly TreeViewNode[] | undefined;
}

export interface TreeViewProps<Node extends TreeViewNode = TreeViewNode>
  extends Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  readonly nodes: readonly Node[];
  readonly label: string;
  readonly selectedIds?: readonly string[] | undefined;
  readonly defaultSelectedIds?: readonly string[] | undefined;
  readonly onSelectedIdsChange?: ((ids: string[]) => void) | undefined;
  readonly selectionMode?: "single" | "multiple" | "none" | undefined;
  readonly expandedIds?: readonly string[] | undefined;
  readonly defaultExpandedIds?: readonly string[] | undefined;
  readonly onExpandedIdsChange?: ((ids: string[]) => void) | undefined;
  readonly onActivate?: ((node: Node) => void) | undefined;
  readonly query?: string | undefined;
  readonly emptyMessage?: ReactNode | undefined;
  readonly renderNode?:
    | ((node: Node, state: { readonly expanded: boolean; readonly selected: boolean; readonly depth: number }) => ReactNode)
    | undefined;
  readonly ref?: Ref<HTMLDivElement> | undefined;
}

function isRtlElement(element: HTMLElement): boolean {
  const dir = element.closest<HTMLElement>("[dir]")?.getAttribute("dir")?.toLowerCase();
  if (dir === "rtl") return true;
  if (dir === "ltr") return false;
  return typeof getComputedStyle === "function" && getComputedStyle(element).direction === "rtl";
}

/**
 * Product-neutral WAI-ARIA `tree` primitive for hierarchies, asset trees,
 * skill bundles, and execution traces.
 *
 * Implements WAI-ARIA APG keyboard traversal (roving tabindex, ArrowUp/ArrowDown,
 * RTL-aware ArrowRight/ArrowLeft expand/collapse/descend/ascend, Home/End,
 * Enter/Space selection, and character typeahead) plus ancestor-preserving search filtering.
 */
export function TreeView<Node extends TreeViewNode = TreeViewNode>({
  nodes,
  label,
  selectedIds: controlledSelected,
  defaultSelectedIds = [],
  onSelectedIdsChange,
  selectionMode = "single",
  expandedIds: controlledExpanded,
  defaultExpandedIds = [],
  onExpandedIdsChange,
  onActivate,
  query = "",
  emptyMessage,
  renderNode,
  className,
  ref,
  ...props
}: TreeViewProps<Node>) {
  const [uncontrolledSelected, setUncontrolledSelected] = useState<string[]>([...defaultSelectedIds]);
  const [uncontrolledExpanded, setUncontrolledExpanded] = useState<string[]>([...defaultExpandedIds]);
  const itemRefs = useRef(new Map<string, HTMLDivElement>());

  const selectedList = controlledSelected ?? uncontrolledSelected;
  const expandedList = controlledExpanded ?? uncontrolledExpanded;
  const selectedSet = useMemo(() => new Set(selectedList), [selectedList]);
  const expandedSet = useMemo(() => new Set(expandedList), [expandedList]);

  const flat = useMemo(
    () => flattenVisibleTree(nodes, expandedSet, query),
    [nodes, expandedSet, query],
  );

  const [activeId, setActiveId] = useState<string | null>(() => flat[0]?.id ?? null);
  const resolvedActiveId = useMemo(() => {
    if (activeId && flat.some((item) => item.id === activeId)) return activeId;
    return flat.find((item) => !item.node.disabled)?.id ?? flat[0]?.id ?? null;
  }, [activeId, flat]);

  const focusNode = useCallback((id: string) => {
    setActiveId(id);
    itemRefs.current.get(id)?.focus();
  }, []);

  const setExpanded = useCallback(
    (next: Set<string>) => {
      const arr = [...next];
      if (controlledExpanded === undefined) setUncontrolledExpanded(arr);
      onExpandedIdsChange?.(arr);
    },
    [controlledExpanded, onExpandedIdsChange],
  );

  const toggleExpand = useCallback(
    (id: string, force?: boolean) => {
      const next = new Set(expandedSet);
      const shouldExpand = force ?? !next.has(id);
      if (shouldExpand) next.add(id);
      else next.delete(id);
      setExpanded(next);
    },
    [expandedSet, setExpanded],
  );

  const selectNode = useCallback(
    (node: Node) => {
      if (node.disabled) return;
      if (selectionMode === "none") {
        onActivate?.(node);
        return;
      }
      let next: string[];
      if (selectionMode === "multiple") {
        const set = new Set(selectedSet);
        if (set.has(node.id)) set.delete(node.id);
        else set.add(node.id);
        next = [...set];
      } else {
        next = [node.id];
      }
      if (controlledSelected === undefined) setUncontrolledSelected(next);
      onSelectedIdsChange?.(next);
      onActivate?.(node);
    },
    [controlledSelected, onActivate, onSelectedIdsChange, selectedSet, selectionMode],
  );

  const handleKeyDown = (entry: FlattenedTreeNode<Node>, index: number) => (event: KeyboardEvent<HTMLDivElement>) => {
    const rtl = isRtlElement(event.currentTarget);
    const expandKey = rtl ? "ArrowLeft" : "ArrowRight";
    const collapseKey = rtl ? "ArrowRight" : "ArrowLeft";

    if (event.key === "ArrowDown") {
      event.preventDefault();
      for (let i = index + 1; i < flat.length; i += 1) {
        if (!flat[i]!.node.disabled) { focusNode(flat[i]!.id); return; }
      }
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      for (let i = index - 1; i >= 0; i -= 1) {
        if (!flat[i]!.node.disabled) { focusNode(flat[i]!.id); return; }
      }
      return;
    }
    if (event.key === "Home") {
      event.preventDefault();
      const first = flat.find((item) => !item.node.disabled);
      if (first) focusNode(first.id);
      return;
    }
    if (event.key === "End") {
      event.preventDefault();
      for (let i = flat.length - 1; i >= 0; i -= 1) {
        if (!flat[i]!.node.disabled) { focusNode(flat[i]!.id); return; }
      }
      return;
    }
    if (event.key === expandKey) {
      event.preventDefault();
      if (entry.hasChildren && !entry.isExpanded) {
        toggleExpand(entry.id, true);
      } else if (entry.hasChildren && entry.isExpanded) {
        const nextChild = flat[index + 1];
        if (nextChild && nextChild.parentId === entry.id && !nextChild.node.disabled) {
          focusNode(nextChild.id);
        }
      }
      return;
    }
    if (event.key === collapseKey) {
      event.preventDefault();
      if (entry.hasChildren && entry.isExpanded) {
        toggleExpand(entry.id, false);
      } else if (entry.parentId) {
        focusNode(entry.parentId);
      }
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectNode(entry.node);
      return;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      const char = event.key.toLowerCase();
      for (let offset = 1; offset <= flat.length; offset += 1) {
        const candidate = flat[(index + offset) % flat.length]!;
        if (!candidate.node.disabled && candidate.node.label.toLowerCase().startsWith(char)) {
          event.preventDefault();
          focusNode(candidate.id);
          return;
        }
      }
    }
  };

  if (flat.length === 0) {
    return (
      <div
        {...props}
        ref={ref}
        className={cx("ui-tree", "ui-tree--empty", className)}
        role="tree"
        aria-label={label}
      >
        {emptyMessage ?? null}
      </div>
    );
  }

  return (
    <div
      {...props}
      ref={ref}
      className={cx("ui-tree", className)}
      role="tree"
      aria-label={label}
      aria-multiselectable={selectionMode === "multiple" || undefined}
    >
      {flat.map((entry, index) => {
        const isSelected = selectedSet.has(entry.id);
        const isFocusable = entry.id === resolvedActiveId;
        return (
          <div
            key={entry.id}
            ref={(el) => {
              if (el) itemRefs.current.set(entry.id, el);
              else itemRefs.current.delete(entry.id);
            }}
            role="treeitem"
            tabIndex={isFocusable ? 0 : -1}
            aria-level={entry.depth}
            aria-setsize={entry.siblingCount}
            aria-posinset={entry.indexInParent + 1}
            aria-expanded={entry.hasChildren ? entry.isExpanded : undefined}
            aria-selected={selectionMode === "none" ? undefined : isSelected}
            aria-disabled={entry.node.disabled || undefined}
            className="ui-tree__item"
            data-selected={isSelected ? "true" : undefined}
            data-disabled={entry.node.disabled ? "true" : undefined}
            style={{ paddingInlineStart: `calc(${entry.depth - 1} * var(--ui-space-4) + var(--ui-space-2))` }}
            onFocus={() => setActiveId(entry.id)}
            onClick={() => {
              setActiveId(entry.id);
              selectNode(entry.node);
            }}
            onKeyDown={handleKeyDown(entry, index)}
          >
            {entry.hasChildren ? (
              <span
                className="ui-tree__toggle"
                aria-hidden="true"
                onClick={(event) => {
                  event.stopPropagation();
                  toggleExpand(entry.id);
                }}
              >
                {entry.isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
              </span>
            ) : (
              <span className="ui-tree__spacer" aria-hidden="true" />
            )}
            {renderNode ? (
              <span className="ui-tree__custom">
                {renderNode(entry.node, {
                  expanded: entry.isExpanded,
                  selected: isSelected,
                  depth: entry.depth,
                })}
              </span>
            ) : (
              <>
                {entry.node.icon !== undefined ? (
                  <span className="ui-tree__icon" aria-hidden="true">{entry.node.icon}</span>
                ) : null}
                <span className="ui-tree__label">{entry.node.label}</span>
                {entry.node.meta !== undefined ? (
                  <span className="ui-tree__meta">{entry.node.meta}</span>
                ) : null}
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
