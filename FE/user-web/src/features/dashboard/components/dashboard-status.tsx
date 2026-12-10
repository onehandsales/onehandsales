import { useRef } from "react";
import { useDashboard } from "../hooks/use-dashboard";
// 기능 : 영역별 오류·진행 상태를 구분하고 실패 버튼 제거 시 소유한 초점만 상태 영역에 유지한다.
export function DashboardStatus({ sources, retryLabel = "Retry dashboard" }: { sources: string[]; retryLabel?: string }) {
  const query = useDashboard(), host = useRef<HTMLDivElement>(null), errors = query.data?.errors.filter(error => sources.includes(error.source)) ?? [];
  // 기능 : 현재 실패 조회만 재시도하며 외부로 옮겨진 초점은 보존한다.
  function retry() { if (!query.isCurrent() || !(query.error || errors.length)) return; if (host.current?.contains(document.activeElement)) host.current.focus(); void query.retry(); }
  return <div ref={host} tabIndex={-1} aria-label={`${sources.join(", ")} query status`}>{query.isFetching ? <p role="status">Loading {sources.join(", ")}…</p> : query.error ? <p role="alert">{query.error.message}<button onClick={retry}>{retryLabel}</button></p> : errors.map(error => <p key={error.source} role="alert">{error.source}: {error.message}<button onClick={retry}>Retry {error.source}</button></p>)}</div>;
}
