import type { ComponentPropsWithRef } from "react";
import { clsx } from "clsx";
import { FieldFrame } from "./field-frame";
import { useFieldPresentation, type FieldPresentation } from "./use-field-presentation";
type SelectFieldProps = ComponentPropsWithRef<"select"> & FieldPresentation;
// 기능 : 네이티브 선택·키보드·값을 유지하면서 공통 label·도움말·오류를 연결한다.
export function SelectField({ label, hint, error, labelHidden, id, className, children, ...props }: SelectFieldProps) {
  const presentation = useFieldPresentation({ label, hint, error, id, describedBy: props["aria-describedby"], invalid: props["aria-invalid"] });
  return <FieldFrame presentation={presentation} required={props.required} labelHidden={labelHidden}>
    <select {...props} {...presentation.control} className={clsx("field__input", "field__select", className)}>{children}</select>
  </FieldFrame>;
}
