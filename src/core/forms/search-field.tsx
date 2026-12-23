import { useRef, type RefObject } from "react";
import { X } from "../../icons/index.js";
import { Button } from "../primitives/button.js";
import { useUiLabels } from "../primitives/ui-labels.js";
import { TextField } from "./field.js";
import { useSearchField } from "../../headless/search-field.js";

export interface SearchFieldLabels {
  readonly search?: string | undefined;
  readonly clear?: string | undefined;
}

export interface SearchFieldProps {
  readonly value: string;
  readonly onSearch: (value: string) => void;
  readonly label?: string | undefined;
  readonly ariaLabel?: string | undefined;
  readonly placeholder?: string | undefined;
  readonly name?: string | undefined;
  readonly debounceMs?: number | undefined;
  readonly className?: string | undefined;
  readonly inputRef?: RefObject<HTMLInputElement | null> | undefined;
  readonly labels?: SearchFieldLabels | undefined;
}

/**
 * Unified debounced search field with IME composition guard, Escape-to-clear,
 * and an inline clear button that restores focus to the input.
 */
export function SearchField({
  value,
  onSearch,
  label,
  ariaLabel,
  placeholder,
  name,
  debounceMs = 300,
  className,
  inputRef: externalRef,
  labels,
}: SearchFieldProps) {
  const uiLabels = useUiLabels();
  const internalRef = useRef<HTMLInputElement>(null);
  const inputRef = externalRef ?? internalRef;
  const state = useSearchField({ value, onSearch, debounceMs });

  const handleClear = () => {
    state.clear();
    inputRef.current?.focus();
  };

  const resolvedAriaLabel = ariaLabel ?? (label ? undefined : (labels?.search ?? uiLabels.search ?? "Search"));

  return (
    <div className={className ? `ui-search-field ${className}` : "ui-search-field"}>
      <TextField
        ref={inputRef}
        aria-label={resolvedAriaLabel}
        label={label}
        name={name}
        placeholder={placeholder}
        value={state.draft}
        onCompositionStart={state.handleCompositionStart}
        onCompositionEnd={(event) => state.handleCompositionEnd(event.currentTarget.value)}
        onChange={(event) => state.setDraft(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Escape" && state.draft) {
            event.preventDefault();
            handleClear();
          }
        }}
      />
      {state.draft ? (
        <Button
          className="ui-search-field__clear"
          type="button"
          variant="icon"
          size="sm"
          aria-label={labels?.clear ?? uiLabels.clearSearch ?? "Clear search"}
          icon={<X aria-hidden="true" />}
          onClick={handleClear}
        />
      ) : null}
    </div>
  );
}
