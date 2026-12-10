import type { ComponentPropsWithRef } from "react";
import { clsx } from "clsx";
import { FieldFrame } from "./field-frame";
import { useFieldPresentation, type FieldPresentation } from "./use-field-presentation";
type FieldProps = ComponentPropsWithRef<"input"> & FieldPresentation;
// 기능 : 텍스트·숫자·날짜의 원본 값과 외부 ARIA 연결을 보존하는 공통 입력을 제공한다.
export function Field({ label, error, hint, labelHidden = false, id, className, ...props }: FieldProps) {
  const presentation = useFieldPresentation({ label, hint, error, id, describedBy: props["aria-describedby"], invalid: props["aria-invalid"] });
  return <FieldFrame presentation={presentation} required={props.required} labelHidden={labelHidden}>
    <input {...props} {...presentation.control} className={clsx("field__input", className)} />
  </FieldFrame>;
}
