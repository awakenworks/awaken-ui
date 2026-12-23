import { Info } from "../../icons/index.js";
import {
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type Ref,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { cx } from "../../internal/cx.js";

export type FieldControlSize = "sm" | "md" | "lg";

export type FieldContext = {
  readonly describedBy: string | undefined;
  readonly id: string;
  readonly invalid: boolean;
};

export type FieldProps = {
  readonly children: (context: FieldContext) => ReactNode;
  readonly label?: ReactNode;
  readonly action?: ReactNode;
  readonly error?: ReactNode;
  readonly help?: ReactNode;
  readonly info?: string | undefined;
  readonly required?: boolean | undefined;
  readonly inline?: boolean | undefined;
  readonly className?: string | undefined;
  readonly labelClassName?: string | undefined;
  readonly helpClassName?: string | undefined;
  readonly errorClassName?: string | undefined;
  readonly labelAs?: "label" | "div";
  readonly controlId?: string | undefined;
};

export function Field({
  children,
  label,
  action,
  error,
  help,
  info,
  required,
  inline,
  className,
  labelClassName,
  helpClassName,
  errorClassName,
  labelAs = "label",
  controlId,
}: FieldProps) {
  const generatedId = useId();
  const id = controlId ?? generatedId;
  const helpId = help ? `${id}-help` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [helpId, errorId].filter(Boolean).join(" ") || undefined;
  const labelContent = (
    <>
      <span>{label}{info ? <span className="ui-field__info" title={info}><Info label={info} /></span> : null}</span>
      {action}
    </>
  );
  return (
    <div className={cx("ui-field", inline && "ui-field--inline", error !== undefined && "ui-field--invalid", className)}>
      {label === undefined ? null : labelAs === "label" ? (
        <label className={cx("ui-field__label", labelClassName)} data-required={required || undefined} htmlFor={id}>{labelContent}</label>
      ) : <div className={cx("ui-field__label", labelClassName)} data-required={required || undefined}>{labelContent}</div>}
      {children({ describedBy, id, invalid: error !== undefined })}
      {help === undefined ? null : <span className={cx("ui-field__help", helpClassName)} id={helpId}>{help}</span>}
      {error === undefined ? null : <span className={cx("ui-field__error", errorClassName)} id={errorId}>{error}</span>}
    </div>
  );
}

type CommonFieldProps = {
  readonly label?: ReactNode;
  readonly action?: ReactNode;
  readonly error?: ReactNode;
  readonly help?: ReactNode;
  readonly info?: string | undefined;
  readonly inline?: boolean | undefined;
  readonly controlSize?: FieldControlSize | undefined;
  readonly fieldClassName?: string | undefined;
  readonly labelClassName?: string | undefined;
  readonly helpClassName?: string | undefined;
};

export function TextField({
  label,
  action,
  error,
  help,
  info,
  inline,
  controlSize,
  fieldClassName,
  labelClassName,
  helpClassName,
  className,
  id,
  ref,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & CommonFieldProps & { readonly ref?: Ref<HTMLInputElement> | undefined }) {
  return (
    <Field className={fieldClassName} labelClassName={labelClassName} helpClassName={helpClassName} label={label} action={action} error={error} help={help} info={info} inline={inline} required={props.required} controlId={id}>
      {({ describedBy, id, invalid }) => <input {...props} ref={ref} id={id} data-size={controlSize} className={cx("ui-input", className)} aria-describedby={describedBy} aria-invalid={invalid} />}
    </Field>
  );
}

export function TextAreaField({
  label,
  action,
  error,
  help,
  info,
  inline,
  controlSize,
  fieldClassName,
  labelClassName,
  helpClassName,
  className,
  id,
  ref,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & CommonFieldProps & { readonly ref?: Ref<HTMLTextAreaElement> | undefined }) {
  return (
    <Field className={fieldClassName} labelClassName={labelClassName} helpClassName={helpClassName} label={label} action={action} error={error} help={help} info={info} inline={inline} required={props.required} controlId={id}>
      {({ describedBy, id, invalid }) => <textarea {...props} ref={ref} id={id} data-size={controlSize} className={cx("ui-input", "ui-input--area", className)} aria-describedby={describedBy} aria-invalid={invalid} />}
    </Field>
  );
}

export function SelectField({
  label,
  action,
  error,
  help,
  info,
  inline,
  controlSize,
  fieldClassName,
  labelClassName,
  helpClassName,
  className,
  children,
  id,
  ref,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & CommonFieldProps & { readonly ref?: Ref<HTMLSelectElement> | undefined }) {
  return (
    <Field className={fieldClassName} labelClassName={labelClassName} helpClassName={helpClassName} label={label} action={action} error={error} help={help} info={info} inline={inline} required={props.required} controlId={id}>
      {({ describedBy, id, invalid }) => <select {...props} ref={ref} id={id} data-size={controlSize} className={cx("ui-input", className)} aria-describedby={describedBy} aria-invalid={invalid}>{children}</select>}
    </Field>
  );
}

export function CheckboxField({
  label,
  help,
  className,
  ref,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  readonly label: ReactNode;
  readonly help?: ReactNode;
  readonly ref?: Ref<HTMLInputElement> | undefined;
}) {
  const id = useId();
  const helpId = help ? `${id}-help` : undefined;
  return (
    <div className={cx("ui-checkbox", className)}>
      <label className="ui-checkbox__row" htmlFor={id}>
        <input {...props} ref={ref} type="checkbox" id={id} aria-describedby={helpId} className="ui-checkbox__box" />
        <span className="ui-checkbox__label">{label}</span>
      </label>
      {help === undefined ? null : <span className="ui-field__help" id={helpId}>{help}</span>}
    </div>
  );
}
