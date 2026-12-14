import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { formatInstant, formatMoney } from "@/lib/i18n/formatters";
import { useLocale } from "@/lib/i18n/use-locale";
import { useObjectUrl } from "@/lib/use-object-url";
import { ChevronLeft, Eye, Folder } from "lucide-react";
import { readProjectDocumentOrigin } from "@/features/projects/data-access";
import { Link, useLocation } from "react-router-dom";
import { useContractPanel } from "../hooks/use-contract-panel";
import { useContracts } from "../hooks/use-contracts";
import { contractStatusLabel } from "../model/contract-presentation";
import type { Contract } from "../model/contract-types";
import { ContractBody } from "./contract-body";
import { ContractConversion } from "./contract-conversion";
import { ContractSignatureDialog } from "./contract-signature";
import { ContractTour } from "./contract-tour";

// 기능 : 저장된 문서 본문과 작성자·고객 서명란을 같은 계약 ID로 표시한다.
export function ContractDocument({ row }: { row: Contract }) {
  const logo = useObjectUrl(row.branding.logo);
  const { t, locale } = useLocale();
  const signature = row.signature;
  return <article className="contract-document" data-contract-id={row.id}>
    {logo && <img className="contract-document-logo" src={logo} alt={t({ key: "contract.logo" })} />}
    <h1 tabIndex={-1}>{row.type === "Standardized" && row.status === "Drafted" ? <mark>{row.title}</mark> : row.title}</h1>
    <ContractBody row={row} />
    {row.basics.attachment && <p data-attachment-id={row.basics.attachment.id}>
      {t({ key: "contract.attachment" })} · {row.basics.attachment.name}
    </p>}
    <div className="contract-signatures">
      <section aria-label={t({ key: "contract.author" })}>
        <div className="contract-signature-line contract-sign-script" data-author-signature={signature?.id ?? ""}>{signature?.name ?? ""}</div>
        <strong>{row.basics.throughCompany ? row.basics.companyName : row.basics.representative}</strong>
        <span>{row.authorName}</span><span>{row.authorEmail}</span>
        {signature && <span>{t({ key: "contract.signedDate", values: { date: formatInstant(locale, signature.signedAt, "UTC", { dateStyle: "long" }) } })}</span>}
      </section>
      <section aria-label={t({ key: "contract.customerSignature" })}>
        <div className="contract-signature-line" data-customer-signature="empty" /><strong>{row.basics.clientName}</strong>
      </section>
    </div>
  </article>;
}

// 기능 : 계약 요약·현재 행동·문서 본문을 배치하고 기존 프로젝트 복귀 문맥을 보존한다.
export function ContractEditor({ row, projectName }: { row: Contract; projectName: string }) {
  const { t, locale } = useLocale();
  const query = useContracts();
  const panel = useContractPanel(query);
  const location = useLocation();
  const origin = readProjectDocumentOrigin(location.state, query.scope, row.basics.projectId);
  const draft = row.status === "Drafted";
  const structured = row.type === "Standardized";
  const ready = query.isCurrent() && !query.isError && !query.isFetching;
  const editable = ready && query.editable;
  const { kind, epoch } = panel.view;
  const money = (minor: number) => formatMoney(locale, minor / 100, row.payment.currency);

  // 기능 : 실제 이력이 바뀐 직후 이전 화면의 목록·프로젝트 링크를 차단한다.
  function follow(event: React.MouseEvent<HTMLAnchorElement>) {
    if (!query.entry.isCurrent()) event.preventDefault();
  }

  // 기능 : 현재 계약의 작성자만 작성 중 계약에 서명할 수 있게 한다.
  function sign() {
    if (editable && draft && row.authorId === query.scope.actorId) panel.open("signature");
  }

  return <div className="contract-editor" data-contract-id={row.id}>
    <header className="contract-toolbar">
      <Link onClick={follow} to={{ pathname: "/app/contracts", search: location.search, hash: location.hash }} state={location.state}>
        <ChevronLeft size={18} aria-hidden="true" /><span>{t({ key: "page.contracts" })}</span>
      </Link>
      <Link onClick={follow} to={origin ? { pathname: origin.pathname, search: origin.search, hash: origin.hash }
        : `/app/projects/${encodeURIComponent(row.basics.projectId)}`} state={origin ? origin.state : location.state}>
        <Folder size={18} aria-hidden="true" /><span>{projectName}</span>
      </Link>
      <div className="contract-toolbar-actions">
        <Button variant="secondary" disabled={!ready} onClick={() => panel.open("preview")}>
          <Eye size={18} aria-hidden="true" />{t({ key: "contract.preview" })}
        </Button>
        <Button className="contract-primary" disabled={!draft || !editable || row.authorId !== query.scope.actorId}
          onClick={sign} title={!draft ? t({ key: "contract.sendUnavailable" }) : undefined}>
          {t({ key: draft ? "contract.sign" : "contract.send" })}
        </Button>
      </div>
    </header>
    <div className="contract-editor-heading">
      <h2>{row.title}</h2><p className="contract-status" data-status={row.status}>{t({ key: contractStatusLabel(row.status) })}</p>
    </div>
    {kind === null && draft && <ContractTour row={row} isActive={() => panel.current() && !panel.view.kind} />}
    <div className="contract-editor-columns">
      <aside className="contract-overview">
        <section>
          <h2>{t({ key: "contract.overview" })}</h2>
          <dl>
            <dt>{t({ key: "contract.client" })}</dt><dd>{row.basics.clientName}</dd>
            <dt>{t({ key: "contract.type" })}</dt><dd data-contract-type={row.type}>{t({ key: structured ? "contract.structured" : "contract.flexible" })}</dd>
          </dl>
          {draft && structured && <Button variant="secondary" disabled={!editable}
            onClick={() => { if (editable && draft && structured) panel.open("conversion"); }}>{t({ key: "contract.convert" })}</Button>}
          {!structured && <p className="contract-local-notice">{t({ key: "contract.textUnavailable" })}</p>}
        </section>
        <section>
          <h2>{t({ key: "contract.payments" })}</h2>
          <dl>
            <dt>{t({ key: "contract.amount" })}</dt><dd>{money(row.payment.rateMinor)} · {row.payment.currency}</dd>
            <dt>{t({ key: "contract.deposit" })}</dt><dd>{money(row.payment.depositMinor)}</dd>
            <dt>{t({ key: "contract.scheduleLabel" })}</dt><dd>{t({ key: row.payment.autoSend ? "contract.on" : "contract.off" })}</dd>
          </dl>
        </section>
      </aside>
      <div className="contract-paper-area"><ContractDocument row={row} /></div>
    </div>
    {kind === "signature" && <ContractSignatureDialog row={row} key={epoch} onClose={() => panel.close()} onDone={() => panel.close()} />}
    {kind === "conversion" && <ContractConversion row={row} key={epoch} onClose={() => panel.close()} onDone={() => panel.close(true)} />}
    {panel.notice !== null && <div className="contract-toast" role="status">{t({ key: "contract.updated" })}
      <Button variant="quiet" aria-label={t({ key: "common.dismiss" })} onClick={panel.dismissNotice}>×</Button>
    </div>}
    {kind === "preview" && <Dialog title={t({ key: "contract.previewTitle" })} className="contract-preview" key={epoch}
      onClose={() => panel.close()}><ContractDocument row={row} /></Dialog>}
  </div>;
}
