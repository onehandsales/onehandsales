import type { ReactNode } from "react";
import { clsx } from "clsx";
import type { useFieldPresentation } from "./use-field-presentation";
// 기능 : 입력 종류와 무관하게 이름·필수 표시·도움말·오류의 읽기 순서를 제공한다.
export function FieldFrame({ presentation, required, labelHidden, children }: {
  presentation: ReturnType<typeof useFieldPresentation>; required?: boolean; labelHidden?: boolean; children: ReactNode;
}) {
  return <div className="field">
    <label htmlFor={presentation.inputId} className={clsx("field__label", labelHidden && "sr-only")}>
      {presentation.label}{required && <span className="field__required" aria-hidden="true"> *</span>}
    </label>
    {children}
    {presentation.hint && <p id={presentation.inputId + "-hint"} className="field__hint">{presentation.hint}</p>}
    {presentation.error && <p id={presentation.inputId + "-error"} className="field__error" aria-live="polite">{presentation.error}</p>}
  </div>;
}
