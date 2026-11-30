import { useState } from "react";
import { useLocation } from "react-router-dom";
import { usePreviewEnvironment } from "@/features/preview";
import { DashboardLink } from "./dashboard-navigation";
// 기능 : 관찰된 두 홍보 표시만 수동 전환하고 업무 상태·체험·은행 연결을 생성하지 않는다.
export function DashboardPromotion() {
  const [visible, setVisible] = useState(true), [index, setIndex] = useState(1); const location = useLocation(); const { state } = usePreviewEnvironment();
  if (!visible) return <button className="dashboard-promo-restore" onClick={() => setVisible(true)}>Show promotions</button>;
  const ledgerParams = new URLSearchParams(location.search); const query = new URLSearchParams({ tab: "expenses", bank: "connect", from: ledgerParams.get("ledgerFrom") ?? "2024-01-01", to: ledgerParams.get("ledgerTo") ?? "2024-02-06", currency: ledgerParams.get("ledgerCurrency") ?? "USD" });
  return <section className={`dashboard-promo promo-${index}`} aria-label="Dashboard promotion"><button className="dashboard-promo-close" aria-label="Dismiss promotion" onClick={() => setVisible(false)}>×</button><h2>{index === 1 ? "Supercharge your workflow" : "Automate your expense tracking"}</h2><p>{index === 1 ? "Grow your business with Bonsai's advanced features. Automate your workflow and work with your team." : "Connect your bank account to automatically track expenses and keep your finances organized."}</p>{index === 1 ? <><button disabled>Start 14-day trial</button><small>Trial activation is outside this local preview.</small></> : <DashboardLink to={`/app/bookkeeping?${query}`} state={{ dashboardReturn: { workspaceId: state.workspaceId, pathname: location.pathname, search: location.search, hash: location.hash, state: location.state } }}>Connect Account</DashboardLink>}<div className="dashboard-promo-dots"><button disabled aria-label="Unrecorded promotion unavailable" />{[1, 2].map(value => <button key={value} aria-label={value === 1 ? "Workflow promotion" : "Expense promotion"} aria-pressed={value === index} onClick={() => setIndex(value)} />)}</div></section>;
}
