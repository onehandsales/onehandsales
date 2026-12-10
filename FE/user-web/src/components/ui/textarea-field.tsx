import type { ComponentPropsWithRef } from "react";
import { clsx } from "clsx";
import { FieldFrame } from "./field-frame";
import { useFieldPresentation, type FieldPresentation } from "./use-field-presentation";
type TextareaFieldProps = ComponentPropsWithRef<"textarea"> & FieldPresentation;
// 기능 : 여러 줄의 사용자 원문과 네이티브 크기 조절을 보존하는 공통 입력을 제공한다.
export function TextareaField({ label, hint, error, labelHidden, id, className, ...props }: TextareaFieldProps) {
  const presentation = useFieldPresentation({ label, hint, error, id, describedBy: props["aria-describedby"], invalid: props["aria-invalid"] });
  return <FieldFrame presentation={presentation} required={props.required} labelHidden={labelHidden}>
    <textarea {...props} {...presentation.control} className={clsx("field__input", "field__textarea", className)} />
  </FieldFrame>;
}
