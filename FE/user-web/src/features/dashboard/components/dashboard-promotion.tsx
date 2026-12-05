import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { DashboardLink } from "./dashboard-navigation";
import { useDashboardEntry } from "../hooks/use-dashboard-entry";
// 기능 : 관찰된 두 홍보 표시만 수동 전환하고 업무 상태·체험·은행 연결을 생성하지 않는다.
export function DashboardPromotion() { const entry = useDashboardEntry(); return <Promotion key={entry.key} />; }
// 기능 : 홍보 표시 주기별 제어를 분리하고 닫기·복원 초점은 현재 소유자에게만 돌린다.
function Promotion() {
  const entry = useDashboardEntry(), generation = useRef(0), cycle = generation.current, host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true), [index, setIndex] = useState(1); const location = useLocation(); const { state } = usePreviewEnvironment();
  // 기능 : 이전 표시의 전환·닫기는 재열린 카드를 변경하지 않는다.
  function change(next: boolean, value = index) { if (!entry.isCurrent() || cycle !== generation.current || next === visible && value === index) return; generation.current++; const owned = document.activeElement === document.body || host.current?.contains(document.activeElement); setVisible(next); setIndex(value); if (owned) host.current?.focus(); }
  // 기능 : 이전 카드의 은행 링크가 새 표시나 숨김 상태에서 실행되지 않게 한다.
  function current() { return entry.isCurrent() && cycle === generation.current; }
  // 기능 : 현 표시만 닫고 업무 원본은 변경하지 않는다.
  function dismiss() { change(false); }
  // 기능 : 현재 숨김 표시에서만 카드를 복원한다.
  function restore() { change(true); }
  if (!visible) return <div ref={host} tabIndex={-1}><button className="dashboard-promo-restore" onClick={restore}>Show promotions</button></div>;
  const ledgerParams = new URLSearchParams(location.search); const query = new URLSearchParams({ tab: "expenses", bank: "connect", from: ledgerParams.get("ledgerFrom") ?? "2024-01-01", to: ledgerParams.get("ledgerTo") ?? "2024-02-06", currency: ledgerParams.get("ledgerCurrency") ?? "USD" });
  return <div ref={host} tabIndex={-1}><section className={`dashboard-promo promo-${index}`} aria-label="Dashboard promotion"><button className="dashboard-promo-close" aria-label="Dismiss promotion" onClick={dismiss}>×</button><h2>{index === 1 ? "Workflow Plus" : "Automate your business expense tracking."}</h2><p>{index === 1 ? "Try out automations, white labeling, forms, client portal, and much more." : "Connect an account to automatically import and categorize your expenses."}</p>{index === 1 ? <><button disabled>Start 14-day trial</button><small>Trial activation is outside this local preview.</small></> : <DashboardLink current={current} to={`/app/bookkeeping?${query}`} state={{ dashboardReturn: { workspaceId: state.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>Connect Account</DashboardLink>}<div className="dashboard-promo-dots"><button disabled aria-label="Unrecorded promotion unavailable" />{[1, 2].map(value => <button key={value} aria-label={value === 1 ? "Workflow promotion" : "Expense promotion"} aria-pressed={value === index} onClick={() => change(true, value)} />)}</div></section></div>;
}
