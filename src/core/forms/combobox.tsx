import { Fragment, useCallback, useId, useMemo, useRef, type ReactNode, type Ref } from "react";
import { Check, ChevronDown, X } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { HeadlessCombobox } from "../../internal/headless/combobox.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { Field } from "./field.js";

export interface ComboboxOption {
  readonly value: string;
  readonly label: string;
  readonly description?: string | undefined;
  readonly keywords?: readonly string[] | undefined;
  readonly group?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly meta?: ReactNode | undefined;
}

export interface ComboboxLabels {
  readonly placeholder?: string | undefined;
  readonly empty?: string | undefined;
  readonly loading?: string | undefined;
  readonly clear?: string | undefined;
  readonly toggle?: string | undefined;
  readonly resultsLabel?: string | undefined;
}

export interface ComboboxProps<Option extends ComboboxOption = ComboboxOption> {
  readonly options: readonly Option[];
  readonly value: string | null;
  readonly onValueChange: (value: string | null, option: Option | null) => void;
  readonly label?: ReactNode | undefined;
  readonly description?: ReactNode | undefined;
  readonly error?: ReactNode | undefined;
  readonly required?: boolean | undefined;
  readonly id?: string | undefined;
  readonly name?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly clearable?: boolean | undefined;
  readonly inputValue?: string | undefined;
  readonly onInputValueChange?: ((inputValue: string) => void) | undefined;
  readonly filterOption?: ((option: Option, query: string) => boolean) | null | undefined;
  readonly loading?: boolean | undefined;
  readonly renderOption?:
    | ((option: Option, state: { readonly selected: boolean; readonly disabled: boolean }) => ReactNode)
    | undefined;
  readonly labels?: ComboboxLabels | undefined;
  readonly placeholder?: string | undefined;
  readonly className?: string | undefined;
  readonly ref?: Ref<HTMLInputElement> | undefined;
}

type ComboboxGroupBucket<Option extends ComboboxOption> = {
  readonly value: string;
  readonly items: readonly Option[];
};

/**
 * Default multi-term case-insensitive substring matcher across `label`,
 * `description`, `group`, and `keywords`.
 */
export function defaultFilterComboboxOption<Option extends ComboboxOption>(
  option: Option,
  query: string,
): boolean {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return true;
  const terms = trimmed.split(/\s+/);
  const haystack = [
    option.label,
    option.description ?? "",
    option.group ?? "",
    ...(option.keywords ?? []),
  ]
    .join(" ")
    .toLowerCase();
  return terms.every((term) => haystack.includes(term));
}

function buildOptionGroups<Option extends ComboboxOption>(
  options: readonly Option[],
): { readonly hasGroups: boolean; readonly groups: readonly ComboboxGroupBucket<Option>[] } {
  const hasGroups = options.some((option) => Boolean(option.group));
  if (!hasGroups) {
    return { hasGroups: false, groups: [] };
  }
  const ungrouped: Option[] = [];
  const grouped = new Map<string, Option[]>();
  for (const option of options) {
    if (!option.group) {
      ungrouped.push(option);
    } else {
      const list = grouped.get(option.group);
      if (list) list.push(option);
      else grouped.set(option.group, [option]);
    }
  }
  const buckets: ComboboxGroupBucket<Option>[] = [];
  if (ungrouped.length > 0) {
    buckets.push({ value: "", items: ungrouped });
  }
  for (const [group, items] of grouped.entries()) {
    buckets.push({ value: group, items });
  }
  return { hasGroups: true, groups: buckets };
}

/**
 * Product-neutral L2 searchable select backed by Base UI Combobox.
 * Supports grouped options, multi-term filtering, controlled async search,
 * CJK IME composition safety, `Field` integration, and `UiLabelsProvider` defaults.
 */
export function Combobox<Option extends ComboboxOption = ComboboxOption>({
  options,
  value,
  onValueChange,
  label,
  description,
  error,
  required = false,
  id: suppliedId,
  name,
  disabled = false,
  clearable = false,
  inputValue,
  onInputValueChange,
  filterOption,
  loading = false,
  renderOption,
  labels,
  placeholder,
  className,
  ref,
}: ComboboxProps<Option>) {
  const uiLabels = useUiLabels();
  const generatedId = useId();
  const controlRef = useRef<HTMLDivElement>(null);
  const internalInputRef = useRef<HTMLInputElement | null>(null);
  const lastNavKeyRef = useRef<"ArrowDown" | "ArrowUp" | null>(null);
  const skipDepthRef = useRef(0);
  const isSkippingRef = useRef(false);

  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      internalInputRef.current = node;
      if (typeof ref === "function") {
        return ref(node);
      }
      if (ref) {
        ref.current = node;
      }
      return undefined;
    },
    [ref],
  );

  const hasEnabledOption = useMemo(
    () => options.some((option) => !option.disabled),
    [options],
  );

  const selectedOption = useMemo(
    () => (value === null ? null : (options.find((option) => option.value === value) ?? null)),
    [options, value],
  );
  const { hasGroups, groups } = useMemo(() => buildOptionGroups(options), [options]);

  const resolvedPlaceholder =
    placeholder ?? labels?.placeholder ?? uiLabels.selectPlaceholder ?? "Select an option…";
  const resolvedEmpty = labels?.empty ?? uiLabels.noMatches ?? uiLabels.empty ?? "No matching options";
  const resolvedLoading = labels?.loading ?? uiLabels.loading ?? "Loading…";
  const resolvedClear = labels?.clear ?? uiLabels.clear ?? "Clear";
  const resolvedToggle =
    labels?.toggle ?? (typeof label === "string" ? label : undefined) ?? resolvedPlaceholder;
  const resolvedResultsLabel =
    labels?.resultsLabel ?? (typeof label === "string" ? label : undefined) ?? resolvedPlaceholder;

  const filterProp = useMemo(() => {
    if (filterOption === null) return null;
    const matcher = filterOption ?? defaultFilterComboboxOption;
    return (item: Option, query: string) => matcher(item, query);
  }, [filterOption]);

  const renderItem = (option: Option) => {
    const isSelected = value !== null && option.value === value;
    const isDisabled = Boolean(option.disabled);
    return (
      <HeadlessCombobox.Item
        key={option.value}
        value={option}
        disabled={isDisabled}
        className="ui-combobox__item"
      >
        <span className="ui-combobox__item-check" aria-hidden="true">
          <HeadlessCombobox.ItemIndicator className="ui-combobox__item-indicator">
            <Check aria-hidden="true" />
          </HeadlessCombobox.ItemIndicator>
        </span>
        {renderOption ? (
          <span className="ui-combobox__item-custom">
            {renderOption(option, { selected: isSelected, disabled: isDisabled })}
          </span>
        ) : (
          <>
            <span className="ui-combobox__item-copy">
              <span className="ui-combobox__item-label">{option.label}</span>
              {option.description ? (
                <span className="ui-combobox__item-description">{option.description}</span>
              ) : null}
            </span>
            {option.meta !== undefined ? (
              <span className="ui-combobox__item-meta">{option.meta}</span>
            ) : null}
          </>
        )}
      </HeadlessCombobox.Item>
    );
  };

  const renderControl = (fieldContext?: {
    readonly id: string;
    readonly describedBy: string | undefined;
    readonly invalid: boolean;
  }) => {
    const controlId = fieldContext?.id ?? suppliedId ?? generatedId;
    const invalid = fieldContext?.invalid ?? error !== undefined;
    const describedBy = fieldContext?.describedBy;

    return (
      <HeadlessCombobox.Root<Option>
        items={hasGroups ? groups : options}
        value={selectedOption}
        onValueChange={(nextOption) => {
          onValueChange(nextOption ? nextOption.value : null, nextOption ?? null);
        }}
        {...(inputValue !== undefined ? { inputValue } : {})}
        {...(onInputValueChange
          ? { onInputValueChange: (nextInput: string) => onInputValueChange(nextInput) }
          : {})}
        filter={filterProp}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.value}
        isItemEqualToValue={(item, current) => item.value === current.value}
        onItemHighlighted={(highlightedOption, details) => {
          if (
            details.reason === "keyboard" &&
            highlightedOption?.disabled &&
            lastNavKeyRef.current &&
            hasEnabledOption &&
            skipDepthRef.current < options.length
          ) {
            const target = internalInputRef.current;
            if (!target) return;
            skipDepthRef.current += 1;
            const stepKey = lastNavKeyRef.current;
            isSkippingRef.current = true;
            try {
              target.dispatchEvent(
                new KeyboardEvent("keydown", { key: stepKey, bubbles: true, cancelable: true }),
              );
            } finally {
              isSkippingRef.current = false;
            }
          } else if (!highlightedOption?.disabled) {
            skipDepthRef.current = 0;
          }
        }}
        disabled={disabled}
        required={required}
        name={name}
        autoHighlight
      >
        <HeadlessCombobox.InputGroup
          ref={controlRef}
          className={cx("ui-combobox", invalid && "ui-combobox--invalid", className)}
          data-disabled={disabled ? "true" : undefined}
        >
          <HeadlessCombobox.Input
            ref={setInputRef}
            id={controlId}
            className="ui-combobox__input"
            placeholder={resolvedPlaceholder}
            aria-label={label === undefined ? resolvedResultsLabel : undefined}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            onKeyDown={(event) => {
              if (event.nativeEvent.isComposing || event.keyCode === 229 || event.which === 229) {
                event.preventBaseUIHandler();
                return;
              }
              if (!isSkippingRef.current) {
                skipDepthRef.current = 0;
              }
              if (event.key === "ArrowDown" || event.key === "Home") {
                lastNavKeyRef.current = "ArrowDown";
              } else if (event.key === "ArrowUp" || event.key === "End") {
                lastNavKeyRef.current = "ArrowUp";
              }
            }}
          />
          <span className="ui-combobox__actions">
            {clearable ? (
              <HeadlessCombobox.Clear
                type="button"
                className="ui-combobox__clear"
                aria-label={resolvedClear}
              >
                <X aria-hidden="true" />
              </HeadlessCombobox.Clear>
            ) : null}
            <HeadlessCombobox.Trigger
              type="button"
              className="ui-combobox__trigger"
              aria-label={resolvedToggle}
            >
              <ChevronDown aria-hidden="true" />
            </HeadlessCombobox.Trigger>
          </span>
        </HeadlessCombobox.InputGroup>

        <HeadlessCombobox.Portal>
          <HeadlessCombobox.Positioner
            anchor={controlRef}
            align="start"
            side="bottom"
            sideOffset={4}
            className="ui-combobox__positioner"
          >
            <HeadlessCombobox.Popup className="ui-combobox__popup">
              <HeadlessCombobox.Status className="ui-combobox__status">
                {loading ? resolvedLoading : null}
              </HeadlessCombobox.Status>
              <HeadlessCombobox.Empty className="ui-combobox__empty">
                {loading ? null : resolvedEmpty}
              </HeadlessCombobox.Empty>
              <HeadlessCombobox.List
                aria-busy={loading || undefined}
                aria-label={resolvedResultsLabel}
                className="ui-combobox__list"
              >
                {hasGroups
                  ? (bucket: ComboboxGroupBucket<Option>) =>
                      bucket.value ? (
                        <HeadlessCombobox.Group
                          key={bucket.value}
                          items={bucket.items}
                          className="ui-combobox__group"
                        >
                          <HeadlessCombobox.GroupLabel className="ui-combobox__group-label">
                            {bucket.value}
                          </HeadlessCombobox.GroupLabel>
                          <HeadlessCombobox.Collection>
                            {(option: Option) => renderItem(option)}
                          </HeadlessCombobox.Collection>
                        </HeadlessCombobox.Group>
                      ) : (
                        <Fragment key="__ungrouped">
                          {bucket.items.map((option) => renderItem(option))}
                        </Fragment>
                      )
                  : (option: Option) => renderItem(option)}
              </HeadlessCombobox.List>
            </HeadlessCombobox.Popup>
          </HeadlessCombobox.Positioner>
        </HeadlessCombobox.Portal>
      </HeadlessCombobox.Root>
    );
  };

  if (label !== undefined || description !== undefined || error !== undefined) {
    return (
      <Field
        label={label}
        help={description}
        error={error}
        required={required}
        controlId={suppliedId}
      >
        {(fieldContext) => renderControl(fieldContext)}
      </Field>
    );
  }

  return renderControl();
}
