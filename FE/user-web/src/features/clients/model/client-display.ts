import { ClientEditError, type ClientField } from "./client-edits";
import { PreviewError } from "@/features/preview";
import { translate, type Message } from "@/lib/i18n/translate";
import type { Locale } from "@/lib/i18n/locale";
import type { ClientTag } from "./client-types";
// 기능 : 기본 제공 태그만 번역하고 사용자 이름과 저장된 태그 ID는 유지한다.
export function clientTagLabel(tag: ClientTag, locale: Locale) {
  return tag.builtIn ? translate(locale, { key: tag.builtIn === "client" ? "clients.builtInClient" : "clients.builtInLead" }) : tag.name;
}
// 기능 : 실패 종류를 표시 메시지로 대응시키며 영어 오류 문장은 파싱하지 않는다.
export function clientFailureMessage(reason: unknown, operation: "read" | "create" = "read"): Message {
  if (reason instanceof PreviewError && reason.kind === "denied") return { key: "clients.denied" };
  if (operation === "create" && reason instanceof PreviewError && reason.kind === "invalid") return { key: "clients.invalidCreate" };
  return { key: operation === "read" ? "clients.loadError" : "clients.createError" };
}
// 기능 : 기본 필드만 표시 언어를 적용하고 사용자가 추가·수정한 필드 이름은 그대로 표시한다.
export function clientFieldLabel(field: ClientField, locale: Locale) { return field.builtIn ? translate(locale, { key: `clientField.${field.builtIn}` }) : field.name; }
// 기능 : 편집 검증 종류를 현재 언어로 표시할 메시지에 대응한다.
export function clientEditMessage(reason: unknown): Message {
  if (reason instanceof ClientEditError) return { key: reason.code === "imageInvalid" ? "clientImage.help" : `clientEdit.${reason.code}` };
  if (reason instanceof PreviewError && reason.kind === "denied") return { key: "clients.denied" };
  return { key: "clientEdit.saveFailed" };
}
