import type { FormSettings } from "./form-types";
import { formFileError } from "./form-editing";

export const formColorFields = [{ key: "textColor", label: "Text Color" }, { key: "formColor", label: "Form Background Color" }, { key: "pageColor", label: "Page Background Color" }, { key: "submitColor", label: "Submit Button Color" }, { key: "submitTextColor", label: "Submit Text Color" }] as const;
// 기능 : 관찰한 정렬·폰트·CAPTCHA 표시를 기본값으로 삼고 원본 미확인 색값은 목 근사값으로 둔다.
export function defaultFormSettings(coverPreset = true): FormSettings { return { background: null, coverPreset, logo: null, displayLogo: true, logoAlignment: "center", titleAlignment: "left", submitAlignment: "center", font: "Arial", textColor: "#071b14", formColor: "#ffffff", pageColor: "#fafafa", submitColor: "#55aa2e", submitTextColor: "#ffffff", captcha: false }; }
// 기능 : 색은 세 자리·여섯 자리·알파 포함 여덟 자리 HEX만 목 지원한다.
export function validFormColor(value: string) { return /^#(?:[\da-f]{3}|[\da-f]{6}|[\da-f]{8})$/i.test(value); }
// 기능 : 저장 가능한 로컬 설정과 이미지 범위를 검사하고 잘못된 값은 표시·게시에도 사용하지 않는다.
export function settingsIssue(settings: FormSettings): string {
  if (formColorFields.some(field => !validFormColor(settings[field.key]))) return "Enter valid HEX colors (#RGB, #RRGGBB or #RRGGBBAA).";
  if ([settings.logoAlignment, settings.titleAlignment, settings.submitAlignment].some(value => !["left", "center", "right"].includes(value))) return "Choose a valid alignment.";
  if (settings.font !== "Arial") return "Arial is the supported font in this recorded sample.";
  for (const file of [settings.background, settings.logo]) { if (!file) continue; if (!["image/png", "image/jpeg", "image/webp"].includes(file.file.type)) return "Choose a PNG, JPEG or WebP image."; const issue = formFileError(file.file); if (issue) return issue; }
  return "";
}
