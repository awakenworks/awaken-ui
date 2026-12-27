import {
  useEffect, useId, useMemo, useRef, useState,
  type KeyboardEvent, type ReactNode, type RefObject,
} from "react";
import { Search } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { Dialog } from "./dialog.js";

export type CommandPaletteItem = Readonly<{
  id: string;
  label: string;
  description?: string | undefined;
  keywords?: readonly string[] | undefined;
  group?: string | undefined;
  shortcut?: string | readonly string[] | undefined;
  icon?: ReactNode | undefined;
  disabled?: boolean | undefined;
  meta?: ReactNode | undefined;
}>;

export type CommandPaletteLabels = Readonly<{
  title?: string | undefined;
  placeholder?: string | undefined;
  empty?: string | undefined;
  loading?: string | undefined;
  footerHint?: ReactNode | undefined;
  close?: string | undefined;
  resultsLabel?: string | undefined;
}>;

export type CommandPaletteTestIds = Readonly<{
  dialog?: string | undefined;
  input?: string | undefined;
  list?: string | undefined;
}>;

export interface CommandPaletteProps<Item extends CommandPaletteItem = CommandPaletteItem> {
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly items: readonly Item[];
  readonly filterItems?: ((items: readonly Item[], query: string) => readonly Item[]) | undefined;
  readonly onSelect: (item: Item) => void | Promise<void>;
  readonly query?: string | undefined;
  readonly onQueryChange?: ((query: string) => void) | undefined;
  readonly loading?: boolean | undefined;
  /** Optional label overrides; defaults inherit from `UiLabelsProvider.commandPalette` and neutral English fallbacks. */
  readonly labels?: CommandPaletteLabels | undefined;
  readonly renderItem?:
    | ((item: Item, state: { readonly active: boolean; readonly disabled: boolean }) => ReactNode)
    | undefined;
  readonly emptyAction?: ReactNode | undefined;
  readonly restoreFocusTo?: RefObject<HTMLElement | null> | undefined;
  readonly "data-testid"?: string | undefined;
  readonly testIds?: CommandPaletteTestIds | undefined;
  readonly className?: string | undefined;
}

type GroupBucket<Item> = {
  readonly group: string | undefined;
  readonly items: Array<{ readonly item: Item; readonly flatIndex: number }>;
};

export function defaultFilterCommandPaletteItems<Item extends CommandPaletteItem>(
  items: readonly Item[],
  query: string,
): readonly Item[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return items;
  const terms = trimmed.split(/\s+/);
  return items.filter((item) => {
    const haystack = [item.label, item.description ?? "", item.group ?? "", ...(item.keywords ?? [])]
      .join(" ")
      .toLowerCase();
    return terms.every((term) => haystack.includes(term));
  });
}

function findFirstEnabledIndex<Item extends CommandPaletteItem>(items: readonly Item[]): number {
  return items.findIndex((item) => !item.disabled);
}

function findLastEnabledIndex<Item extends CommandPaletteItem>(items: readonly Item[]): number {
  for (let i = items.length - 1; i >= 0; i -= 1) if (!items[i]?.disabled) return i;
  return -1;
}

function findNextEnabledIndex<Item extends CommandPaletteItem>(
  items: readonly Item[],
  currentIndex: number,
  step: 1 | -1,
): number {
  const len = items.length;
  if (len === 0) return -1;
  const start = currentIndex < 0 || currentIndex >= len ? (step === 1 ? -1 : 0) : currentIndex;
  for (let offset = 1; offset <= len; offset += 1) {
    const candidate = (((start + offset * step) % len) + len) % len;
    if (!items[candidate]?.disabled) return candidate;
  }
  return -1;
}

function groupFilteredItems<Item extends CommandPaletteItem>(filteredItems: readonly Item[]) {
  const ungrouped: Item[] = [];
  const grouped = new Map<string, Item[]>();
  for (const item of filteredItems) {
    if (!item.group) {
      ungrouped.push(item);
    } else {
      const list = grouped.get(item.group);
      if (list) list.push(item);
      else grouped.set(item.group, [item]);
    }
  }
  const buckets: GroupBucket<Item>[] = [];
  const orderedItems: Item[] = [];
  const append = (group: string | undefined, list: readonly Item[]) => {
    if (list.length === 0) return;
    buckets.push({
      group,
      items: list.map((item) => {
        const flatIndex = orderedItems.length;
        orderedItems.push(item);
        return { item, flatIndex };
      }),
    });
  };
  append(undefined, ungrouped);
  for (const [group, list] of grouped.entries()) append(group, list);
  return { buckets, orderedItems };
}

function renderDefaultItemContent(item: CommandPaletteItem): ReactNode {
  const keys = item.shortcut
    ? Array.isArray(item.shortcut)
      ? item.shortcut
      : [item.shortcut]
    : [];
  return (
    <>
      {item.icon ? (
        <span className="ui-command-palette__item-icon" aria-hidden="true">{item.icon}</span>
      ) : null}
      <span className="ui-command-palette__item-copy">
        <span className="ui-command-palette__item-label">{item.label}</span>
        {item.description ? (
          <span className="ui-command-palette__item-description">{item.description}</span>
        ) : null}
      </span>
      {item.meta ? <span className="ui-command-palette__item-meta">{item.meta}</span> : null}
      {keys.length > 0 ? (
        <span className="ui-command-palette__shortcut" aria-hidden="true">
          {keys.map((key, index) => (
            <kbd className="ui-kbd" key={`${key}-${index}`}>{key}</kbd>
          ))}
        </span>
      ) : null}
    </>
  );
}

/**
 * Product-neutral L2 visual command palette. Composes shared `Dialog` for modal
 * focus, portal, and dismissal while owning ARIA combobox/listbox navigation,
 * grouping, CJK IME safety, and controlled/async query support.
 */
export function CommandPalette<Item extends CommandPaletteItem = CommandPaletteItem>({
  open, onOpenChange, items, filterItems = defaultFilterCommandPaletteItems, onSelect,
  query: controlledQuery, onQueryChange, loading = false, labels, renderItem,
  emptyAction, restoreFocusTo, "data-testid": testId, testIds, className,
}: CommandPaletteProps<Item>) {
  const uiLabels = useUiLabels();
  const baseId = useId();
  const listId = `${baseId}-listbox`;
  const inputRef = useRef<HTMLInputElement>(null);
  const optionRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const isControlled = controlledQuery !== undefined;
  const [uncontrolledQuery, setUncontrolledQuery] = useState("");
  const query = isControlled ? controlledQuery : uncontrolledQuery;

  const filteredItems = useMemo(() => filterItems(items, query), [filterItems, items, query]);
  const { buckets, orderedItems } = useMemo(() => groupFilteredItems(filteredItems), [filteredItems]);
  const [activeIndex, setActiveIndex] = useState<number>(() => findFirstEnabledIndex(orderedItems));

  const orderedItemsRef = useRef(orderedItems);
  orderedItemsRef.current = orderedItems;
  const isControlledRef = useRef(isControlled);
  isControlledRef.current = isControlled;

  useEffect(() => {
    if (!open) return;
    if (!isControlledRef.current) setUncontrolledQuery("");
    setActiveIndex(findFirstEnabledIndex(orderedItemsRef.current));
    const timer = window.setTimeout(() => inputRef.current?.focus(), 0);
    return () => window.clearTimeout(timer);
  }, [open]);

  useEffect(() => {
    void query;
    setActiveIndex(findFirstEnabledIndex(orderedItemsRef.current));
  }, [query]);

  useEffect(() => {
    if (orderedItems.length === 0) {
      if (activeIndex !== -1) setActiveIndex(-1);
      return;
    }
    if (activeIndex < 0 || activeIndex >= orderedItems.length || orderedItems[activeIndex]?.disabled) {
      setActiveIndex(findFirstEnabledIndex(orderedItems));
    }
  }, [activeIndex, orderedItems]);

  useEffect(() => {
    if (!open || activeIndex < 0) return;
    optionRefs.current.get(activeIndex)?.scrollIntoView?.({ block: "nearest" });
  }, [open, activeIndex]);

  const activeItem =
    activeIndex >= 0 && !orderedItems[activeIndex]?.disabled ? orderedItems[activeIndex] : undefined;
  const activeOptionId = activeItem !== undefined ? `${baseId}-option-${activeIndex}` : undefined;

  const activate = (item: Item) => {
    if (item.disabled) return;
    void onSelect(item);
    onOpenChange(false);
  };

  const handleQueryChange = (nextQuery: string) => {
    if (!isControlled) setUncontrolledQuery(nextQuery);
    onQueryChange?.(nextQuery);
  };

  const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActiveIndex((prev) => findNextEnabledIndex(orderedItems, prev, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((prev) => findNextEnabledIndex(orderedItems, prev, -1));
    } else if (event.key === "Home") {
      event.preventDefault();
      setActiveIndex(findFirstEnabledIndex(orderedItems));
    } else if (event.key === "End") {
      event.preventDefault();
      setActiveIndex(findLastEnabledIndex(orderedItems));
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeItem) activate(activeItem);
    }
  };

  const cpLabels = uiLabels.commandPalette;
  const resolvedTitle = labels?.title ?? cpLabels?.title ?? "Command palette";
  const resolvedPlaceholder = labels?.placeholder ?? cpLabels?.placeholder ?? uiLabels.search ?? "Search commands...";
  const resolvedEmpty = labels?.empty ?? cpLabels?.empty ?? uiLabels.noMatches ?? uiLabels.empty ?? "No matching commands";
  const resolvedLoading = labels?.loading ?? cpLabels?.loading ?? uiLabels.loading ?? "Loading...";
  const resolvedClose = labels?.close ?? cpLabels?.close ?? uiLabels.close ?? resolvedTitle;
  const resolvedResultsLabel = labels?.resultsLabel ?? cpLabels?.resultsLabel ?? resolvedTitle;

  const footerContent = (
    <div className="ui-command-palette__footer">
      {labels?.footerHint ?? (
        <span className="ui-command-palette__hints" aria-hidden="true">
          <kbd className="ui-kbd">↑</kbd>
          <kbd className="ui-kbd">↓</kbd>
          <kbd className="ui-kbd">↵</kbd>
          <kbd className="ui-kbd">Esc</kbd>
        </span>
      )}
    </div>
  );

  const dialogTestId = testId ?? testIds?.dialog;

  return (
    <Dialog
      className={cx("ui-command-palette", className)}
      classes={{ body: "ui-command-palette__body", footer: "ui-command-palette__dialog-footer" }}
      closeLabel={resolvedClose}
      data-testid={dialogTestId}
      footer={footerContent}
      initialFocus={false}
      onOpenChange={onOpenChange}
      open={open}
      title={resolvedTitle}
      {...(restoreFocusTo ? { restoreFocusTo } : {})}
    >
      <div className="ui-command-palette__search">
        <span className="ui-command-palette__search-icon" aria-hidden="true">
          <Search />
        </span>
        <input
          aria-activedescendant={activeOptionId}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-expanded={open}
          aria-label={resolvedPlaceholder}
          autoComplete="off"
          autoFocus
          className="ui-command-palette__input"
          data-testid={testIds?.input}
          onChange={(event) => handleQueryChange(event.target.value)}
          onKeyDown={handleInputKeyDown}
          placeholder={resolvedPlaceholder}
          ref={inputRef}
          role="combobox"
          spellCheck={false}
          type="text"
          value={query}
        />
      </div>

      <div
        aria-busy={loading || undefined}
        aria-label={resolvedResultsLabel}
        className="ui-command-palette__list"
        data-testid={testIds?.list}
        id={listId}
        role="listbox"
      >
        {loading ? (
          <div className="ui-command-palette__status" role="status">{resolvedLoading}</div>
        ) : orderedItems.length === 0 ? (
          <div className="ui-command-palette__empty">
            <p className="ui-command-palette__empty-text">{resolvedEmpty}</p>
            {emptyAction ? <div className="ui-command-palette__empty-action">{emptyAction}</div> : null}
          </div>
        ) : (
          buckets.map((bucket, bucketIndex) => {
            const groupHeadingId = bucket.group ? `${baseId}-group-${bucketIndex}` : undefined;
            const renderedOptions = bucket.items.map(({ item, flatIndex }) => {
              const isDisabled = Boolean(item.disabled);
              const isActive = !isDisabled && flatIndex === activeIndex;
              return (
                <div
                  aria-disabled={isDisabled || undefined}
                  aria-selected={isActive}
                  className="ui-command-palette__item"
                  data-active={isActive ? "true" : undefined}
                  data-disabled={isDisabled ? "true" : undefined}
                  id={`${baseId}-option-${flatIndex}`}
                  key={item.id}
                  onClick={() => activate(item)}
                  onMouseDown={(event) => event.preventDefault()}
                  onMouseEnter={() => { if (!isDisabled) setActiveIndex(flatIndex); }}
                  ref={(node) => {
                    if (node) optionRefs.current.set(flatIndex, node);
                    else optionRefs.current.delete(flatIndex);
                  }}
                  role="option"
                >
                  {renderItem
                    ? renderItem(item, { active: isActive, disabled: isDisabled })
                    : renderDefaultItemContent(item)}
                </div>
              );
            });

            return bucket.group ? (
              <div aria-labelledby={groupHeadingId} className="ui-command-palette__group" key={bucket.group} role="group">
                <div className="ui-command-palette__group-label" id={groupHeadingId}>{bucket.group}</div>
                {renderedOptions}
              </div>
            ) : (
              <div className="ui-command-palette__group" key="__ungrouped">{renderedOptions}</div>
            );
          })
        )}
      </div>
    </Dialog>
  );
}
