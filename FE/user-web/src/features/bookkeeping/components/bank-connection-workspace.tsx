import { useLocale } from "@/lib/i18n/use-locale";
import type { PreviewScope } from "@/features/preview";
import { ChevronLeft, CloudUpload, Landmark } from "lucide-react";
import { useEffect,useRef,type MouseEvent } from "react";
import { Link,type Location } from "react-router-dom";
import { useBankConnection } from "../hooks/use-bank-connection";
import { ledgerError } from "../model/ledger-presentation";
import { BankConnectionDialog } from "./bank-connection-dialog";

// 기능 : 읽기 가능한 사용자의 은행 소개·미연결 상태를 표시하고 비용 조회 문맥을 보존해 복귀한다.
export function BankConnectionWorkspace({ scope, location }: { scope: PreviewScope; location: Location }) {
  const { t, locale } = useLocale();
  const form = useBankConnection(scope);  const heading = useRef<HTMLHeadingElement>(null);
  const connect = useRef<HTMLButtonElement>(null); const retry = useRef<HTMLButtonElement>(null); const readArea = useRef<HTMLDivElement>(null);
  const closeOwner = useRef<Element | null>(null);
  const search = new URLSearchParams(location.search); search.delete("bank");
  // 기능 : 소개 직접 진입·이력 이동 시 새 페이지 제목으로 초점을 이동한다.
  useEffect(function entryFocus() { if (form.entry.isCurrent() && (document.activeElement === document.body || document.activeElement?.closest(".ledger-bank-page"))) heading.current?.focus(); }, [form.entry]);
  // 기능 : 닫기·조회 재시도 중 상태 영역에 남은 초점만 실제 결과 제어로 돌린다.
  useEffect(function retryFocus() {
    if (!form.entry.isCurrent() || form.phase !== "closed") return;
    const owner = closeOwner.current; closeOwner.current = null;
    const active = document.activeElement;
    const closed = !!owner && (active === owner || active === document.body || active === connect.current);
    if (closed || (active === readArea.current && !form.query.isFetching)) (form.query.isFetching ? readArea : form.query.error ? retry : connect).current?.focus();
  }, [form.query.isFetching, form.query.error, form.phase, form.entry]);
  // 기능 : 실패 주입은 개발 도구에서만 변경하며 실제 은행 권한을 변경하지 않는다.
  // 기능 : 소개 진입점 초점을 먼저 고정하여 닫기·취소 때 같은 버튼으로 돌아온다.
  function open() { if (form.open()) connect.current?.focus(); }
  // 기능 : 수락한 조회 재시도에서 소유한 초점만 유지되는 상태 영역으로 옮긴다.
  function retryRead() { const owner = document.activeElement; if (form.retryRead() && (owner === retry.current || owner === document.body) && (document.activeElement === owner || document.activeElement === document.body)) readArea.current?.focus(); }
  // 기능 : 수락된 소개 닫기의 소유자만 기록하여 모달 제거 뒤 재조회 초점을 이어 준다.
  function close() { const owner = document.activeElement; const owned = owner === document.body || owner === connect.current || !!owner?.closest(".ledger-plaid-dialog"); if (form.close()) closeOwner.current = owned ? owner : null; }
  // 기능 : 이전 방문의 복귀 링크는 새 URL과 문맥을 덮어쓰지 않는다.
  function back(event: MouseEvent<HTMLAnchorElement>) { if (!form.entry.isCurrent()) event.preventDefault(); }
  return <section className="ledger-bank-page">
    <nav className="ledger-bank-nav" aria-label={t({ key: "ledger.bankNav" })}>
      <Link onClick={back} to={{ pathname: location.pathname, search: search.toString(), hash: location.hash }} state={location.state}>
        <ChevronLeft size={17} aria-hidden="true" />{t({ key: "ledger.backBankExpenses" })}
      </Link>
      <Link onClick={back} to={{ pathname: "/app/settings/integrations", search: search.toString(), hash: "#expense-import" }}
        state={{ ...location.state, ledgerImportOrigin: { workspaceId: scope.workspaceId, actorId: scope.actorId, hash: location.hash } }}>
        <CloudUpload size={16} aria-hidden="true" />{t({ key: "ledger.bulkImportCsv" })}
      </Link>
    </nav>
    <div className="ledger-bank-card">
      <Landmark className="ledger-bank-icon" size={44} aria-hidden="true" />
      <h1 ref={heading} tabIndex={-1}>{t({ key: "ledger.bankHeading" })}</h1>
      <p>{t({ key: "ledger.bankNotice" })}</p>
      <button ref={connect} className="ledger-primary" onClick={open} aria-disabled={form.query.isFetching || undefined} disabled={!form.canInspect}>{t({ key: "ledger.connectAccount" })}</button>
    </div>
    <div className="ledger-bank-status" ref={readArea} tabIndex={-1} aria-label={t({ key: "ledger.bankStatus" })} data-bank-workspace={scope.workspaceId} data-bank-actor={scope.actorId} data-bank-last-attempt={form.query.data?.lastAttempt?.id}>
      {form.query.isFetching ? <p role="status">{t({ key: "ledger.loadBank" })}</p> : form.query.error ? <p role="alert">{ledgerError(locale, form.query.error.message)}<button ref={retry} onClick={retryRead}>{t({ key: "ledger.retryBankRead" })}</button></p> : <p role="status">{form.cancelled && <>{t({ key: "ledger.bankCancelled" })} </>}{t({ key: "ledger.noBank" })}{form.query.data?.lastAttempt?.phase === "failed" && <> {t({ key: "ledger.bankLastFailed" })}</>}{form.query.data?.lastAttempt?.phase === "cancelled" && <> {t({ key: "ledger.bankLastCancelled" })}</>}</p>}
      {!form.canContinue && <p>{t({ key: "ledger.bankOwner" })}</p>}
    </div>

    {form.phase !== "closed" && <BankConnectionDialog form={form} onClose={close} />}
  </section>;
}
