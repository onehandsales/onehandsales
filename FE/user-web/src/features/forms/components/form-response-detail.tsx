import { useLocale } from "@/lib/i18n/use-locale";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { ChevronLeft,ChevronRight,Printer } from "lucide-react";
import { useState } from "react";
import { useFormEntry } from "../hooks/use-form-entry";
import { useResponseDeletion } from "../hooks/use-response-deletion";
import { isChoice } from "../model/form-editing";
import { responseDate } from "../model/form-response";
import type { FormAnswer,FormQuestion,FormResponse } from "../model/form-types";
import { FormLocalFile } from "./form-answer-input";
// 기능 : 제출 당시 선택지 라벨과 실제 빈 값·미수록 값을 구분해 응답을 읽기 전용으로 표시한다.
function AnswerValue({ question, answer, recorded, canUse }: { question: FormQuestion; answer: FormAnswer | undefined; recorded: boolean; canUse:()=>boolean }) {
  const { t } = useLocale();
  if (answer === undefined || answer === null || answer === "" || Array.isArray(answer) && !answer.length) return <p>{answer === undefined && recorded ? t({ key: "formDelivery.responseMissingAnswer" }) : "-"}</p>;
  if (isChoice(question.type)) { const ids = Array.isArray(answer) ? answer : typeof answer === "string" ? [answer] : []; return <ul>{ids.map(id => <li key={id}>{question.options.find(value => value.id === id)?.label ?? t({ key: "formDelivery.responseMissingOption" })}</li>)}</ul>; }
  if (typeof answer === "object" && !Array.isArray(answer)) return <p><FormLocalFile canUse={canUse} attachment={answer} /></p>;
  return <p className="form-response-text">{typeof answer === "string" ? answer : t({ key: "formDelivery.responseMissingAnswer" })}</p>;
}
// 기능 : 응답 snapshot 상세·이전/다음·인쇄용 표시를 구성하고 실제 인쇄 명령은 실행하지 않는다.
export function FormResponseDetail({ response, previousId, nextId, onMove, onClose, canRead }: { response: FormResponse; previousId?: string; nextId?: string; onMove: (id: string) => void; canRead:()=>boolean; onClose: () => void }) {
  const { t, locale } = useLocale();
  const [print, setPrint] = useState(false); const entry=useFormEntry();
  // 기능 : 조회와 실제 방문이 일치하는 상세 제어만 사용한다.
  function current(){return entry.isCurrent()&&canRead();}
  // 기능 : 조회 중에도 현재 상세를 닫되 이전 방문의 닫기는 거부한다.
  function close(){if(entry.isCurrent())onClose();}
  return <Dialog className={`form-response-dialog${print ? " form-response-print" : ""}`} title={response.displayName} canRestoreFocus={entry.isCurrent} onClose={close} footer={<button type="button" disabled={!current()} onClick={() => {if(current())setPrint(!print);}}><Printer size={18} aria-hidden="true" />{t({ key: print ? "formDelivery.responsePrintBack" : "formDelivery.responsePrint" })}</button>}><nav aria-label={t({ key: "formDelivery.responseNav" })}><button type="button" aria-label={t({ key: "formDelivery.responsePrevious" })} disabled={!previousId||!current()} onClick={() => current() && previousId && onMove(previousId)}><ChevronLeft aria-hidden="true" size={18} /></button><button type="button" aria-label={t({ key: "formDelivery.responseNext" })} disabled={!nextId||!current()} onClick={() => current() && nextId && onMove(nextId)}><ChevronRight aria-hidden="true" size={18} /></button></nav>{print && <p role="status">{t({ key: "formDelivery.responsePrintMode" })}</p>}<section data-detail-response-id={response.id}><h3>{t({ key: "formDelivery.responseSubmittedAt" })}</h3><p>{responseDate(response.createdAt, locale)}</p><h3>{t({ key: "formEditor.email" })}</h3><p>{response.email}</p>{response.source === "submitted" && <><h3>{t({ key: "formDelivery.responseSubmittedName" })}</h3><p>{response.firstName} {response.lastName}</p></>}{response.snapshot.content.questions.filter(question => !["content", "download"].includes(question.type)).map(question => <div key={question.id} data-answer-id={question.id}><h3>{question.title}</h3><AnswerValue canUse={current} question={question} answer={response.answers[question.id]} recorded={response.source === "recorded-sample"} /></div>)}</section></Dialog>;
}
// 기능 : 삭제 확인과 확정 결과 조회를 현재 방문에 한정하고 닫기는 해당 요청만 취소한다.
export function FormResponseDelete({response,scope,onClose,canWrite}:{response:FormResponse;scope:PreviewScope;onClose:()=>void;canWrite:()=>boolean}){
 const { t, locale } = useLocale();
 const mutation=useResponseDeletion(response,scope,canWrite,onClose);
 // 기능 : 이전 확인창의 닫기는 새 대상이나 새 요청을 취소하지 않는다.
 function close(){if(!mutation.isCurrent())return;mutation.cancel();onClose();}
 return <Dialog title={t({ key: "formDelivery.responseDelete" })} className="form-delete-response" canRestoreFocus={mutation.isCurrent} onClose={close}><p>{t({ key: "formDelivery.responseDeleteConfirm", values: { name: response.displayName } })}</p><div ref={mutation.status} tabIndex={-1} aria-live="polite">{mutation.saved&&<p>{t({ key: "formDelivery.responseDeleted" })} {t({ key: mutation.pending ? "formDelivery.responseDeleteCheck" : "formDelivery.responseDeleteLookup" })}</p>}{mutation.error&&<p role="alert">{locale === "en" ? mutation.error : t({ key: "formDelivery.responseDeleteError" })}</p>}{mutation.saved&&<button type="button" disabled={mutation.pending} onClick={()=>void mutation.lookup()}>{t({ key: "formDelivery.responseDeleteRetry" })}</button>}</div><button type="button" onClick={close}>{t({ key: "formDelivery.responseDeleteCancel" })}</button>{!mutation.saved&&<button type="button" className="form-primary" disabled={mutation.pending||!canWrite()} onClick={()=>void mutation.remove()}>{t({ key: mutation.pending ? "formDelivery.responseDeleting" : "formDelivery.responseDeleteSubmit" })}</button>}</Dialog>;
}
