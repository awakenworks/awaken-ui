import { Fragment, useCallback, useId, useMemo, useRef, type ReactNode, type Ref } from "react";
import { Check, ChevronDown, X } from "../../icons/index.js";
import { cx } from "../../internal/cx.js";
import { HeadlessCombobox } from "../../internal/headless/combobox.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { defaultFilterComboboxOption, type ComboboxLabels, type ComboboxOption } from "./combobox.js";
import { Field } from "./field.js";

export interface MultiComboboxLabels extends ComboboxLabels {
  readonly removeItem?: ((label: string) => string) | undefined;
}

export interface MultiComboboxProps<Option extends ComboboxOption = ComboboxOption> {
  readonly options: readonly Option[];
  readonly value: readonly string[];
  readonly onValueChange: (values: string[], options: Option[]) => void;
  readonly label?: ReactNode | undefined;
  readonly description?: ReactNode | undefined;
  readonly error?: ReactNode | undefined;
  readonly required?: boolean | undefined;
  readonly id?: string | undefined;
  readonly name?: string | undefined;
  readonly disabled?: boolean | undefined;
  readonly clearable?: boolean | undefined;
  readonly maxSelected?: number | undefined;
  readonly inputValue?: string | undefined;
  readonly onInputValueChange?: ((inputValue: string) => void) | undefined;
  readonly filterOption?: ((option: Option, query: string) => boolean) | null | undefined;
  readonly loading?: boolean | undefined;
  readonly renderOption?:
    | ((option: Option, state: { readonly selected: boolean; readonly disabled: boolean }) => ReactNode)
    | undefined;
  readonly labels?: MultiComboboxLabels | undefined;
  readonly placeholder?: string | undefined;
  readonly className?: string | undefined;
  readonly ref?: Ref<HTMLInputElement> | undefined;
}

type GroupBucket<Option extends ComboboxOption> = {
  readonly value: string;
  readonly items: readonly Option[];
};

function buildGroups<Option extends ComboboxOption>(
  options: readonly Option[],
): { readonly hasGroups: boolean; readonly groups: readonly GroupBucket<Option>[] } {
  const hasGroups = options.some((option) => Boolean(option.group));
  if (!hasGroups) return { hasGroups: false, groups: [] };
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
  const buckets: GroupBucket<Option>[] = [];
  if (ungrouped.length > 0) buckets.push({ value: "", items: ungrouped });
  for (const [group, items] of grouped.entries()) buckets.push({ value: group, items });
  return { hasGroups: true, groups: buckets };
}

/**
 * Product-neutral L2 searchable multi-value selector backed by Base UI Combobox (`multiple`).
 * Renders selected values as removable chips, supports Backspace-to-remove, grouped options,
 * `maxSelected`, CJK IME composition safety, and `Field` + `UiLabelsProvider` integration.
 *
 * - **When to use**: selecting multiple tags, assignees, vaults, environments, or skills.
 * - **Instead use `Combobox`** for single-value searchable selection.
 * - **Instead use `CheckPicker`** for small inline checkbox lists without a search popup.
 */
export function MultiCombobox<Option extends ComboboxOption = ComboboxOption>({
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
  maxSelected,
  inputValue,
  onInputValueChange,
  filterOption,
  loading = false,
  renderOption,
  labels,
  placeholder,
  className,
  ref,
}: MultiComboboxProps<Option>) {
  const uiLabels = useUiLabels();
  const generatedId = useId();
  const controlRef = useRef<HTMLDivElement>(null);
  const internalInputRef = useRef<HTMLInputElement | null>(null);

  const setInputRef = useCallback(
    (node: HTMLInputElement | null) => {
      internalInputRef.current = node;
      if (typeof ref === "function") return ref(node);
      if (ref) ref.current = node;
      return undefined;
    },
    [ref],
  );

  const valueSet = useMemo(() => new Set(value), [value]);
  const selectedOptions = useMemo(() => {
    const byValue = new Map(options.map((opt) => [opt.value, opt]));
    const resolved: Option[] = [];
    for (const v of value) {
      const match = byValue.get(v);
      if (match) resolved.push(match);
    }
    return resolved;
  }, [options, value]);

  const { hasGroups, groups } = useMemo(() => buildGroups(options), [options]);
  const atLimit = maxSelected !== undefined && selectedOptions.length >= maxSelected;

  const resolvedPlaceholder =
    placeholder ?? labels?.placeholder ?? uiLabels.selectPlaceholder ?? "Select options…";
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

  const commitSelection = (nextOptions: Option[]) => {
    const capped = maxSelected !== undefined ? nextOptions.slice(0, maxSelected) : nextOptions;
    onValueChange(
      capped.map((opt) => opt.value),
      capped,
    );
  };

  const renderItem = (option: Option) => {
    const isSelected = valueSet.has(option.value);
    const isDisabled = Boolean(option.disabled) || (atLimit && !isSelected);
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
      <HeadlessCombobox.Root<Option, true>
        multiple
        items={hasGroups ? groups : options}
        value={selectedOptions}
        onValueChange={(nextOptions) => commitSelection([...nextOptions])}
        {...(inputValue !== undefined ? { inputValue } : {})}
        {...(onInputValueChange
          ? { onInputValueChange: (nextInput: string) => onInputValueChange(nextInput) }
          : {})}
        filter={filterProp}
        itemToStringLabel={(item) => item.label}
        itemToStringValue={(item) => item.value}
        isItemEqualToValue={(item, current) => item.value === current.value}
        disabled={disabled}
        required={required}
        name={name}
        autoHighlight
      >
        <HeadlessCombobox.InputGroup
          ref={controlRef}
          className={cx("ui-combobox", "ui-combobox--multi", invalid && "ui-combobox--invalid", className)}
          data-disabled={disabled ? "true" : undefined}
        >
          <HeadlessCombobox.Chips className="ui-combobox__chips">
            {selectedOptions.map((option) => {
              const removeText = labels?.removeItem
                ? labels.removeItem(option.label)
                : `${uiLabels.close ?? "Remove"} ${option.label}`;
              return (
                <HeadlessCombobox.Chip key={option.value} className="ui-chip ui-combobox__chip">
                  <span>{option.label}</span>
                  <HeadlessCombobox.ChipRemove
                    type="button"
                    className="ui-chip__remove"
                    aria-label={removeText}
                    disabled={disabled}
                  >
                    <X size={12} aria-hidden="true" />
                  </HeadlessCombobox.ChipRemove>
                </HeadlessCombobox.Chip>
              );
            })}
            <HeadlessCombobox.Input
              ref={setInputRef}
              id={controlId}
              className="ui-combobox__input"
              placeholder={selectedOptions.length === 0 ? resolvedPlaceholder : ""}
              aria-label={label === undefined ? resolvedResultsLabel : undefined}
              aria-describedby={describedBy}
              aria-invalid={invalid || undefined}
              onKeyDown={(event) => {
                if (event.nativeEvent.isComposing || event.keyCode === 229 || event.which === 229) {
                  event.preventBaseUIHandler();
                  return;
                }
                if (
                  event.key === "Backspace"
                  && event.currentTarget.value === ""
                  && selectedOptions.length > 0
                  && !disabled
                ) {
                  event.preventDefault();
                  commitSelection(selectedOptions.slice(0, -1));
                }
              }}
            />
          </HeadlessCombobox.Chips>
          <span className="ui-combobox__actions">
            {clearable && selectedOptions.length > 0 ? (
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
                  ? (bucket: GroupBucket<Option>) =>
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
