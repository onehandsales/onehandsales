import { useLocale } from "@/lib/i18n/use-locale";
import { ProposalItemEditor } from "./proposal-item-editor";
import { ProposalServicePicker } from "./proposal-service-picker";
import { useAutomationStore } from "../data/proposal-automation-context";
import { Dialog } from "@/components/ui/dialog";
import { CheckCircle2,ChevronLeft,Eye,Folder,Menu } from "lucide-react";
import { useEffect,useRef,useState,type MouseEvent } from "react";
import { readProjectDocumentOrigin } from "@/features/projects/data-access";
import { Link,useLocation } from "react-router-dom";
import { useProposalMutation } from "../hooks/use-proposal-mutation";
import { useProposals } from "../hooks/use-proposals";
import { proposalDisplayDate, type ProposalNotice } from "../model/proposal-delivery-copy";
import type { ProposalStyle } from "../model/proposal-style";
import { copyProposalStyle,sameProposalStyle } from "../model/proposal-style";
import type { Proposal, ProposalPackage } from "../model/proposal-types";
import { copyProposal,proposalAmount,proposalReturnPath } from "../model/proposal-values";
import { ProposalActions } from "./proposal-actions";
import { ProposalAutomationEntry } from "./proposal-automation-settings";
import { ProposalDocument } from "./proposal-document";
import { ProposalExpiration } from "./proposal-expiration";
import { ProposalSend } from "./proposal-send";
import { ProposalStyleEditor } from "./proposal-style-editor";

// 기능 : 같은 제안서 ID를 편집·미리보기에 사용하고 목록·프로젝트 이동에 검색 복귀 문맥을 보존한다.
export function ProposalEditor({proposal:source,projectName}:{proposal:Proposal;projectName:string}){
  const { t, locale } = useLocale();
  const query=useProposals();const mutation=useProposalMutation();const [saved,setSaved]=useState<Proposal|null>(null);const proposal=saved&&saved.revision>source.revision?saved:source;const [style,setStyle]=useState<ProposalStyle|null>(null);
  const baseRevision=useRef(proposal.revision);const styleRef=useRef(style);styleRef.current=style;const styleEpoch=useRef(0);const [styleKey,setStyleKey]=useState(0);const renderedStyle=styleEpoch.current;
  const [editing,setEditing]=useState(false);const editingRef=useRef(false);const intent=useRef<{id:string;style:ProposalStyle;revision:number}|null>(null);const focus=useRef<HTMLElement|null>(null);const root=useRef<HTMLDivElement>(null);
  // 기능 : 실제 문서 revision·방문·저장 잠금을 검사하여 이전 스타일 명령을 거부한다.
  function styleCurrent(cancel=false,settle=false){if(renderedStyle!==styleEpoch.current||!mutation.current()||(!cancel&&mutation.locked()))return false;if(cancel)return true;if((!settle&&(!query.isCurrent()||query.isError))||!query.editable)return false;const row=query.store.current(query.scope,proposal.id);return row?.revision===proposal.revision&&row.status==="Drafted"&&row.archivedAt===null;}
  // 기능 : 최신 스타일을 동기 보관하여 여러 필드의 연속 변경과 즉시 저장을 보존한다.
  function changeStyle(next:ProposalStyle,settle=false){if(!styleCurrent(false,settle))return;if(!styleRef.current)baseRevision.current=proposal.revision;styleRef.current=sameProposalStyle(next,proposal.style)?null:next;intent.current=null;setStyle(styleRef.current);}
  // 기능 : 미확정 색·테마·파일 선택을 발송·자동화 명령과 분리한다.
  function editStyle(value:boolean){if(!mutation.current())return;editingRef.current=value;setEditing(value);}
  // 기능 : 첫 저장 snapshot과 재시도 의도를 고정하고 확정된 같은 문서 결과만 반영한다.
  async function saveStyle(){if(!styleCurrent())return;intent.current??={id:crypto.randomUUID(),style:copyProposalStyle(styleRef.current??proposal.style),revision:styleRef.current?baseRevision.current:proposal.revision};const request=intent.current;const active=document.activeElement;focus.current=active instanceof HTMLElement&&root.current?.querySelector('.proposal-style-editor')?.contains(active)?active:null;const result=await mutation.run(signal=>query.store.saveStyle(query.scope,proposal.id,request.revision,request.style,request.id,signal));if(result){setSaved(result);styleRef.current=null;setStyle(null);intent.current=null;editingRef.current=false;setEditing(false);}}
  // 기능 : 전체 취소는 이전 제어를 즉시 무효화하고 새 스타일 편집 수명을 연다.
  function cancelStyle(){if(!styleCurrent(true))return;styleEpoch.current++;mutation.cancel();styleRef.current=null;intent.current=null;editingRef.current=false;setStyle(null);setEditing(false);setStyleKey(styleEpoch.current);}
  useEffect(function restoreStyleFocus(){const owner=focus.current;if(!owner||mutation.pending)return;focus.current=null;const active=document.activeElement;if(!mutation.current()||(active!==owner&&active!==document.body))return;if(mutation.error)root.current?.querySelector<HTMLElement>('.proposal-style-editor [aria-invalid="true"], .proposal-style-editor [role="alert"]')?.focus();else root.current?.querySelector<HTMLButtonElement>('.proposal-style-actions button')?.focus();},[saved,mutation.pending,mutation.error,mutation]);
  const locked=proposal.status==="Accepted"||proposal.archivedAt!==null;
  const displayed=style?{...proposal,style}:proposal;
  const [servicePicker,setServicePicker]=useState<Proposal|null>(null);const [item,setItem]=useState<{proposal:Proposal; item:ProposalPackage}|null>(null);const [automation,setAutomation]=useState(false);const [preview,setPreview]=useState<Proposal|null>(null);const [expiration,setExpiration]=useState(false);const [sending,setSending]=useState(false);const [notice,setNotice]=useState<ProposalNotice | "">("");const noticeId=useRef(0);const renderedNotice=noticeId.current;const modal=useRef<string|null>(null);const location=useLocation();const from=(location.state as {proposalReturnTo?:unknown}|null)?.proposalReturnTo;const origin=readProjectDocumentOrigin(location.state,query.scope,proposal.projectId);const back=origin?origin.pathname+origin.search+origin.hash:proposalReturnPath(from);
  const { state: automationState } = useAutomationStore();
  const returnFocus = useRef<{
    target: { kind: "send" | "expiration" | "automation" | "services" } | { kind: "item"; id: string };
    owner: Element | null;
  } | null>(null);
  // 기능 : 자동화 접근 문맥이 바뀌면 이전 문맥의 저장 안내를 폐기한다.
  useEffect(function clearAutomationContextNotice() { noticeId.current++; setNotice(""); }, [automationState.accessRevision]);
  // 기능 : 실제 방문이 바뀐 직후 이전 상세의 목록·프로젝트 링크 이동을 차단한다.
  function navigateCurrent(event:MouseEvent<HTMLAnchorElement>){if(!query.entry.isCurrent())event.preventDefault();}
  // 기능 : 자동화 진입을 동기 잠그고 새 열기에서 이전 저장 안내를 폐기한다.
  function openAutomation(){if(!canOpen())return;modal.current="automation";announce("");setAutomation(true);}
  // 기능 : 실제 조회·문서·미저장 스타일과 열림 잠금이 일치하는 모달 진입만 허용한다.
  function canOpen(){return query.isCurrent()&&!query.isError&&mutation.current()&&!mutation.locked()&&!styleRef.current&&!editingRef.current&&!modal.current;}
  // 기능 : 새 만료·발송 열기를 동기 잠그고 부모의 실제 닫기에만 잠금을 해제한다.
  function openDelivery(kind:"send"|"expiration"){if(!canOpen()||!query.editable||locked)return;modal.current=kind;if(kind==="send")setSending(true);else setExpiration(true);}
  // 기능 : 작성 중인 문서에서만 서비스 추가를 열고 스타일·다른 업무 모달과 겹치지 않게 한다.
  function openServices() {
    if (!canOpen() || !query.editable || locked || proposal.status !== "Drafted") return;
    modal.current = "services";
    setServicePicker(proposal);
  }
  // 기능 : 현재 서비스 추가 열기만 닫고 독립 저장 결과가 있을 때 문서를 동기화한다.
  function closeServices(row?: Proposal) {
    if (!mutation.current() || modal.current !== "services") return;
    modal.current = null;
    rememberFocus({ kind: "services" });
    setServicePicker(null);
    if (row) setSaved(row);
  }
  // 기능 : 같은 문서에 있는 항목만 독립 편집기로 열고 다른 업무 제어와 겹치지 않게 한다.
  function openItem(selected: ProposalPackage) {
    if (!canOpen() || !query.editable || locked || proposal.status !== "Drafted" || !proposal.packages.some(row => row.id === selected.id)) return;
    modal.current = "item";
    setItem({ proposal, item: selected });
  }
  // 기능 : 현재 항목 편집기만 닫고 저장된 경우에만 본문과 합계를 갱신한다.
  function closeItem(row?: Proposal) {
    if (!mutation.current() || modal.current !== "item" || !item) return;
    rememberFocus({ kind: "item", id: item.item.id });
    modal.current = null;
    setItem(null);
    if (row) setSaved(row);
  }
  // 기능 : 성공 안내를 사건별로 구분해 이전 닫기가 다음 성공 안내를 지우지 못하게 한다.
  function announce(message:ProposalNotice | ""){if(!mutation.current())return;noticeId.current++;setNotice(message);}
  // 기능 : 닫는 모달에서 소유한 초점만 현재 제안서의 진입점으로 돌려준다.
  function rememberFocus(target: NonNullable<typeof returnFocus.current>["target"]) {
    const owner = document.activeElement;
    if (owner === document.body || owner?.closest("dialog")) returnFocus.current = { target, owner };
  }

  // 기능 : 발송·만료·자동화의 현재 열기만 종료하고 소유 초점 복귀를 예약한다.
  function closeDelivery(kind: "send" | "expiration" | "automation") {
    if (!mutation.current() || modal.current !== kind) return;
    rememberFocus({ kind });
    modal.current = null;
    if (kind === "send") setSending(false);
    else if (kind === "expiration") setExpiration(false);
    else setAutomation(false);
  }

  // 기능 : 저장 후 재조회가 끝났을 때 여전히 소유한 초점만 원래 항목이나 버튼에 복구한다.
  useEffect(function restoreEditorFocus() {
    const restoration = returnFocus.current;
    if (!restoration) return;
    const active = document.activeElement;
    if (!mutation.current() || (active !== restoration.owner && active !== document.body && active !== root.current && active?.isConnected)) {
      returnFocus.current = null;
      return;
    }
    if (!query.isCurrent() || query.isError) {
      root.current?.focus({ preventScroll: true });
      restoration.owner = root.current;
      return;
    }
    returnFocus.current = null;
    const target = restoration.target;
    const control = target.kind === "item"
      ? Array.from(root.current?.querySelectorAll<HTMLButtonElement>("[data-proposal-item-edit]") ?? []).find(button => button.dataset.proposalItemEdit === target.id)
      : root.current?.querySelector<HTMLButtonElement>(`[data-proposal-open="${target.kind}"]`);
    if (control && !control.disabled) control.focus();
    else root.current?.focus({ preventScroll: true });
  });
  const editableDraft = proposal.status === "Drafted" && !locked;
  const canEdit = editableDraft && query.editable && query.isCurrent() && !query.isError;
  const busy = mutation.pending || !!style || editing;
  const stateKey = { Drafted: "proposal.drafted", Sent: "proposal.sentStatus", Accepted: "proposal.acceptedStatus" } as const;
  return <div ref={root} tabIndex={-1} className="proposal-editor-screen" data-proposal-id={proposal.id}>
    <header className="proposal-editor-toolbar">
      <Link onClick={navigateCurrent} aria-label={t({ key: "proposal.workspace" })} to="/app/proposals" state={location.state}><Menu size={21} aria-hidden="true" /></Link>
      <Link data-proposal-return onClick={navigateCurrent} to={back} state={origin ? origin.state : location.state}><ChevronLeft size={18} aria-hidden="true" />{t({ key: origin ? "proposalDelivery.projectBack" : "proposal.title" })}</Link>
      <Link onClick={navigateCurrent} to={origin ? { pathname: origin.pathname, search: origin.search, hash: origin.hash } : `/app/projects/${encodeURIComponent(proposal.projectId)}`} state={origin ? origin.state : location.state}>
        <Folder size={20} aria-hidden="true" />{projectName}
      </Link>
      <span className="proposal-save-state" role="status"><CheckCircle2 size={16} aria-hidden="true" /> {t({ key: mutation.pending ? "common.saving" : style ? "proposal.unsaved" : "proposal.saved" })}</span>
      <div className="proposal-toolbar-spacer" />
      {editableDraft && <button type="button" className="button button--secondary" disabled={!query.isCurrent() || mutation.pending}
        onClick={() => { if (query.isCurrent() && mutation.current() && !mutation.locked()) setPreview(copyProposal(displayed)); }}>
        <Eye size={18} aria-hidden="true" />{t({ key: "proposal.preview" })}
      </button>}
      <button type="button" data-proposal-open="automation" disabled={!query.isCurrent() || query.isError || busy} onClick={openAutomation}>
        ↟ {t({ key: "proposal.automation" })}
      </button>
      {proposal.status === "Accepted" ? <button type="button" disabled title={t({ key: "proposal.pdfUnavailable" })}>{t({ key: "proposal.pdf" })}</button> :
        <button type="button" className="proposal-primary" data-proposal-open="send"
          disabled={!query.editable || !query.isCurrent() || query.isError || busy || locked} onClick={() => openDelivery("send")}>
          {t({ key: proposal.status === "Sent" ? "proposal.reminder" : "proposal.send" })}
        </button>}
      <ProposalActions proposal={proposal} canAct={canOpen} disabled={!query.editable || busy} onSaved={(row, message) => { setSaved(row); announce(message); }} />
    </header>
    {proposal.archivedAt !== null && <p className="proposal-archived" role="status">{t({ key: "proposal.archivedHint" })}</p>}
    <div className="proposal-editor-body">
      <div className="proposal-paper-scroll"><ProposalDocument proposal={displayed} onEditItem={editableDraft && query.editable ? openItem : undefined} disableItemEditing={!canEdit || busy} /></div>
      <aside className="proposal-inspector">
        <h2>{t({ key: "proposal.overview" })}</h2>
        <div className="proposal-overview">
          <p>{t({ key: "proposal.status" })} <strong className={`proposal-status${proposal.status === "Accepted" ? " is-accepted" : ""}`}>{t({ key: stateKey[proposal.status] })}</strong></p>
          <p>{t({ key: "proposal.feeStructure" })} <span>{t({ key: "proposal.single" })}</span></p>
          <p>{t({ key: "proposal.amount" })} <span>{proposalAmount(proposal, locale)}</span></p>
          {proposal.status !== "Accepted" && <p>{t({ key: "proposal.expiration" })} <button type="button" className="proposal-link" data-proposal-open="expiration"
            disabled={!query.editable || !query.isCurrent() || query.isError || busy || locked} onClick={() => openDelivery("expiration")}>
            {proposal.expirationDate ? proposalDisplayDate(proposal.expirationDate, locale) : t({ key: "proposal.setExpiration" })}
          </button></p>}
        </div>
        {proposal.status === "Drafted" ? <>
          <button type="button" className="button button--secondary proposal-add-service" data-proposal-open="services" disabled={!canEdit || busy} onClick={openServices}>
            {t({ key: "service.addToProposal" })}
          </button>
          <h2>{t({ key: "proposal.style" })}</h2>
          <ProposalStyleEditor key={`${proposal.revision}:${styleKey}`} isCurrent={styleCurrent} onEditing={editStyle} value={style ?? proposal.style}
            editable={canEdit} pending={mutation.pending} error={mutation.error} onChange={changeStyle} onSave={() => void saveStyle()} onCancel={cancelStyle} />
        </> : <>
          <h2>{t({ key: "proposal.payments" })}</h2><div className="proposal-overview">
            <p>{t({ key: "proposal.money" })} <span>{proposal.currency}</span></p>
            {proposal.status === "Accepted" && <p>{t({ key: "proposal.upfront" })} <span>{t({ key: "proposal.none" })}</span></p>}
          </div>
          <details className="proposal-activity">
            <summary>{t({ key: "proposal.activities" })}</summary>
            {proposal.acceptance && <p>{t({ key: "proposal.paymentActivity", values: { date: proposalDisplayDate(new Date(proposal.acceptance.acceptedAt).toISOString().slice(0,10), locale) } })}</p>}
            {proposal.archivedAt !== null && <p>{t({ key: "proposal.archivedActivity", values: { date: proposalDisplayDate(new Date(proposal.archivedAt).toISOString().slice(0,10), locale) } })}</p>}
            {proposal.deliveries.map(row => <p key={row.id} data-delivery-id={row.id}>{t({ key: "proposal.emailActivity", values: { date: proposalDisplayDate(new Date(row.sentAt).toISOString().slice(0,10), locale) } })}</p>)}
          </details>
        </>}
      </aside>
    </div>
    {item && <ProposalItemEditor proposal={item.proposal} item={item.item} onClose={closeItem} />}
    {servicePicker && <ProposalServicePicker proposal={servicePicker} onClose={closeServices} />}
    {automation&&<ProposalAutomationEntry proposal={proposal} onClose={()=>closeDelivery("automation")} onSaved={announce}/>}
    {notice&&<div role="status" className="proposal-toast">{t({ key: notice })}<button aria-label={t({ key: "proposal.dismiss" })} onClick={()=>{if(mutation.current()&&renderedNotice===noticeId.current)announce("");}}>×</button></div>}
    {expiration&&<ProposalExpiration proposal={proposal} onClose={()=>closeDelivery("expiration")} onSaved={row=>{setSaved(row);announce("proposalDelivery.dateSaved");}}/>}
    {sending&&<ProposalSend proposal={proposal} onClose={()=>closeDelivery("send")} onSaved={row=>{setSaved(row);announce("proposalDelivery.sentNotice");}}/>}
    {preview&&<ProposalPreview proposal={preview} onClose={()=>setPreview(null)}/>}
  </div>;
}

// 기능 : 미리보기의 닫기 의도를 열기별로 한 번만 소비하여 새 미리보기와 초점을 보존한다.
function ProposalPreview({proposal,onClose}:{proposal:Proposal;onClose():void}){const { t } = useLocale();const lifetime=useProposalMutation();return <Dialog className="proposal-preview-dialog" title={t({ key: "proposal.previewTitle" })} onClose={()=>{if(lifetime.close())onClose();}}><ProposalDocument proposal={proposal}/></Dialog>;}
