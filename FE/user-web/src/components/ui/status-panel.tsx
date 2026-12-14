import { Button } from "./button";
import { useLocale } from "@/lib/i18n/use-locale";
import type { FieldText } from "./use-field-presentation";

// 기능 : 빈 화면·로딩·오류와 재시도 상태를 구분하고 현재 언어로 복구 행동을 제공한다.
export function StatusPanel({ kind = "info", title, message, onRetry, retrying = false }: {
  kind?: "info" | "empty" | "loading" | "error"; title?: FieldText; message?: FieldText; onRetry?: () => void; retrying?: boolean;
}) {
  const { t } = useLocale();
  // 기능 : 사용자 문장은 보존하고 앱 메시지만 현재 locale로 표시한다.
  function text(value?: FieldText) { return typeof value === "string" ? value : value ? t(value) : undefined; }
  const heading = text(title) ?? t({ key: kind === "loading" ? "common.loading" : kind === "error" ? "common.error" : "common.empty" });
  return <section className={"status-panel status-panel--" + kind} role={kind === "error" ? "alert" : "status"} aria-busy={kind === "loading" || retrying || undefined}>
    <h2>{heading}</h2>{message && <p>{text(message)}</p>}
    {onRetry && <Button variant="secondary" pending={retrying} onClick={onRetry}>{t({ key: "common.retry" })}</Button>}
  </section>;
}
