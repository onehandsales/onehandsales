import type { CSSProperties } from "react";
import { useObjectUrl } from "@/lib/use-object-url";
import type { FormSettings } from "../model/form-types";
import { defaultFormSettings, validFormColor } from "../model/form-settings";
// 기능 : 편집기·미리보기·게시 소비 화면에 같은 유효 스타일과 로컬 이미지 수명을 제공한다.
export function useFormAppearance(settings: FormSettings) {
  const background = useObjectUrl(settings.background?.file ?? null); const defaults = defaultFormSettings();
  // 기능 : 잘못된 색 입력은 CSS에 주입하지 않고 기본 표시를 사용한다.
  function color(key: "textColor" | "formColor" | "pageColor" | "submitColor" | "submitTextColor") { return validFormColor(settings[key]) ? settings[key] : defaults[key]; }
  const style = { "--form-text": color("textColor"), "--form-card": color("formColor"), "--form-page": color("pageColor"), "--form-submit": color("submitColor"), "--form-submit-text": color("submitTextColor"), "--form-title-align": settings.titleAlignment, "--form-submit-left": settings.submitAlignment === "left" ? "0" : "auto", "--form-submit-right": settings.submitAlignment === "right" ? "0" : "auto", "--form-font": settings.font,
    background: background ? `linear-gradient(transparent 160px, ${color("pageColor")} 160px), url("${background}") center top / cover no-repeat` : settings.coverPreset ? `linear-gradient(160deg,#c8987c 0,#dab59d 160px,${color("pageColor")} 160px)` : color("pageColor") } as CSSProperties;
  return style;
}
