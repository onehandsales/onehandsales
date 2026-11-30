import { useDashboard } from "../hooks/use-dashboard";
// 기능 : 영역별 조회 오류를 실제 빈 결과와 구분하고 권한 오류도 성공으로 바꾸지 않는다.
export function DashboardStatus({ sources }: { sources: string[] }) {
  const query = useDashboard(); const errors = query.data?.errors.filter(error => sources.includes(error.source)) ?? [];
  if (query.isFetching) return <p role="status">Loading {sources.join(", ")}…</p>;
  if (query.error) return <p role="alert">{query.error.message}<button onClick={() => void query.refetch()}>Retry dashboard</button></p>;
  return <>{errors.map(error => <p key={error.source} role="alert">{error.source}: {error.message}<button onClick={() => void query.refetch()}>Retry {error.source}</button></p>)}</>;
}
