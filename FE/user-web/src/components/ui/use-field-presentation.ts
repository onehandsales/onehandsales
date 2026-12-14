import { useId, type AriaAttributes } from "react";
import { useLocale } from "@/lib/i18n/use-locale";
import type { Message } from "@/lib/i18n/translate";

export type FieldText = string | Message;
export type FieldPresentation = { label: FieldText; error?: FieldText; hint?: FieldText; labelHidden?: boolean };
// 기능 : 외부 설명·오류 연결을 보존하면서 공통 필드의 안정된 ID와 현재 언어 문구를 만든다.
export function useFieldPresentation({ id, label, hint, error, describedBy, invalid }: FieldPresentation & { id?: string; describedBy?: string; invalid?: AriaAttributes["aria-invalid"] }) {
  const generated = useId(), inputId = id ?? generated;
  const { t } = useLocale();
  // 기능 : 사용자 원문은 그대로 두고 앱 메시지만 현재 언어로 표시한다.
  function text(value?: FieldText) { return typeof value === "string" ? value : value ? t(value) : undefined; }
  const errorText = text(error), hintText = text(hint);
  const descriptions = [describedBy, hintText ? inputId + "-hint" : undefined, errorText ? inputId + "-error" : undefined].filter(Boolean).join(" ");
  return { inputId, label: text(label) ?? "", hint: hintText, error: errorText,
    control: { id: inputId, "aria-invalid": errorText ? true : invalid, "aria-describedby": descriptions || undefined } };
}
