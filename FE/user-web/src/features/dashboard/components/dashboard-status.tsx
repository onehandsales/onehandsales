import { PreviewError } from "@/features/preview";
import { useRef } from "react";
import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { useDashboard } from "../hooks/use-dashboard";
import { dashboardSource } from "../model/dashboard-display";
// 기능 : 영역별 실패를 빈 데이터와 구분하고 명시적인 재시도에서만 조회한다.
export function DashboardStatus({ sources, retryLabel }: { sources: string[]; retryLabel?: string }) {
  const { t, locale } = useLocale();
  const query = useDashboard(), host = useRef<HTMLDivElement>(null), errors = query.data?.errors.filter(error => sources.includes(error.source)) ?? [];
  const names = sources.map(source => dashboardSource(locale, source)).join(", ");
  // 기능 : 현재 실패 조회만 재시도하며 외부로 옮겨진 초점은 보존한다.
  function retry() { if (!query.isCurrent() || !(query.error || errors.length)) return; if (host.current?.contains(document.activeElement)) host.current.focus(); void query.retry(); }
  return <div ref={host} tabIndex={-1} aria-label={t({ key: "dash.status", values: { sources: names } })}>
    {query.isFetching ? <p role="status">{t({ key: "dash.loading", values: { sources: names } })}</p> : query.error ? <p role="alert">{t({ key: query.error instanceof PreviewError && query.error.kind === "denied" ? "dash.denied" : "dash.loadError", values: { sources: names } })}<Button variant="secondary" onClick={retry}>{retryLabel ?? t({ key: "dash.retryDashboard" })}</Button></p> : errors.map(error => <p key={error.source} role="alert">{t({ key: error.kind === "denied" ? "dash.denied" : "dash.loadError", values: { sources: dashboardSource(locale, error.source) } })}<Button variant="secondary" onClick={retry}>{t({ key: "dash.retry", values: { sources: dashboardSource(locale, error.source) } })}</Button></p>)}
  </div>;
}
