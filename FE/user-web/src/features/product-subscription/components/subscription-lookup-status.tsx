import { useLocale } from "@/lib/i18n/use-locale";
import { subscriptionError } from "../model/subscription-copy";
import { useEffect, useRef, type MouseEvent } from "react";
import { Button } from "@/components/ui/button";
import type { useSubscription } from "../hooks/use-subscription";

type Lookup = Pick<ReturnType<typeof useSubscription>, "entry" | "isCurrent" | "query" | "retry">;

// 기능 : 현재 모달 안에서 구독 조회만 복구하고 입력·저장 명령과 소유 초점을 분리한다.
export function SubscriptionLookupStatus({ flow }: { flow: Lookup }) {
  const { t } = useLocale();
  const root = useRef<HTMLDivElement>(null), restore = useRef(false);
  const loading = flow.query.isPending || flow.query.isFetching, error = flow.query.error;
  // 기능 : 현재 조회를 다시 시도할 때만 사라질 Retry 버튼의 소유 초점을 기록한다.
  function retry(event: MouseEvent<HTMLButtonElement>) { if (!flow.isCurrent() || !flow.retry()) return; event.currentTarget.focus(); restore.current = true; }
  // 기능 : 재실패는 Retry로 복구는 현재 모달 제목으로 유실된 소유 초점만 돌린다.
  useEffect(function restoreLookupFocus() {
    if (loading || !restore.current) return; restore.current = false;
    if (!flow.isCurrent() || (document.activeElement !== document.body && document.activeElement?.isConnected)) return;
    const target = error ? root.current?.querySelector<HTMLElement>("[data-retry-current-subscription]") : root.current?.closest("dialog")?.querySelector<HTMLElement>("[data-dialog-heading]"); target?.focus();
  }, [loading, error, flow]);
  // 기능 : 방문 종료나 모달 정리에서 이전 조회의 초점 복귀 의도를 폐기한다.
  useEffect(function lookupLifetime() { return function dispose() { restore.current = false; }; }, [flow.entry.key]);
  return <div ref={root} data-subscription-lookup-status>
    {loading ? <p role="status">{t({ key: "subscription.refreshing" })}</p> : error ? <div role="alert"><p>{subscriptionError(error.message, t)}</p><Button data-retry-current-subscription onClick={retry}>{t({ key: "subscription.readRetry" })}</Button></div> : null}
  </div>;
}
