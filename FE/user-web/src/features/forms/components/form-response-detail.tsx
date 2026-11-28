import { useState } from "react";
import { ChevronLeft, ChevronRight, Printer } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import type { FormAnswer, FormQuestion, FormResponse } from "../model/form-types";
import { responseDate } from "../model/form-response";
import { isChoice } from "../model/form-editing";
import { useResponseDeletion } from "../hooks/use-response-deletion";
import { FormLocalFile } from "./form-answer-input";
// 기능 : 제출 당시 선택지 라벨과 실제 빈 값·미수록 값을 구분해 응답을 읽기 전용으로 표시한다.
function AnswerValue({ question, answer, recorded }: { question: FormQuestion; answer: FormAnswer | undefined; recorded: boolean }) {
  if (answer === undefined || answer === null || answer === "" || Array.isArray(answer) && !answer.length) return <p>{answer === undefined && recorded ? "Not captured in the source sample" : "-"}</p>;
  if (isChoice(question.type)) { const ids = Array.isArray(answer) ? answer : typeof answer === "string" ? [answer] : []; return <ul>{ids.map(id => <li key={id}>{question.options.find(value => value.id === id)?.label ?? "Unavailable recorded option"}</li>)}</ul>; }
  if (typeof answer === "object" && !Array.isArray(answer)) return <p><FormLocalFile attachment={answer} /></p>;
  return <p className="form-response-text">{typeof answer === "string" ? answer : "Unsupported recorded answer"}</p>;
}
// 기능 : 응답 snapshot 상세·이전/다음·인쇄용 표시를 구성하고 실제 인쇄 명령은 실행하지 않는다.
export function FormResponseDetail({ response, previousId, nextId, onMove, onClose }: { response: FormResponse; previousId?: string; nextId?: string; onMove: (id: string) => void; onClose: () => void }) {
  const [print, setPrint] = useState(false);
  return <Dialog className={`form-response-dialog${print ? " form-response-print" : ""}`} title={response.displayName} onClose={onClose} footer={<button type="button" onClick={() => setPrint(!print)}><Printer size={18} aria-hidden="true" />{print ? "Back to response" : "Print"}</button>}><nav aria-label="Response navigation"><button type="button" aria-label="Previous response" disabled={!previousId} onClick={() => previousId && onMove(previousId)}><ChevronLeft aria-hidden="true" size={18} /></button><button type="button" aria-label="Next response" disabled={!nextId} onClick={() => nextId && onMove(nextId)}><ChevronRight aria-hidden="true" size={18} /></button></nav>{print && <p role="status">Local print view only. No print dialog or file was created.</p>}<section data-detail-response-id={response.id}><h3>Submission Date</h3><p>{responseDate(response.createdAt)}</p><h3>Email</h3><p>{response.email}</p>{response.source === "submitted" && <><h3>Submitted name</h3><p>{response.firstName} {response.lastName}</p></>}{response.snapshot.content.questions.filter(question => !["content", "download"].includes(question.type)).map(question => <div key={question.id} data-answer-id={question.id}><h3>{question.title}</h3><AnswerValue question={question} answer={response.answers[question.id]} recorded={response.source === "recorded-sample"} /></div>)}<p className="form-sample-note">Submitted form version {response.snapshot.version}.{response.shareId ? " Client connection comes from an explicit mock recipient link, not verified identity." : " No automatic client matching."}</p></section></Dialog>;
}
// 기능 : 삭제 확인·실패 재시도는 처음 선택한 응답 ID만 사용하고 실제 재조회 후 닫는다.
export function FormResponseDelete({ response, scope, onClose }: { response: FormResponse; scope: PreviewScope; onClose: () => void }) {
  const mutation = useResponseDeletion(response, scope, onClose);
  return <Dialog title="Delete Response" className="form-delete-response" onClose={onClose}><p>Delete the response from {response.displayName}? The form, client, project and other responses will be kept.</p>{mutation.error && <p role="alert">{mutation.error}</p>}<button type="button" onClick={onClose}>Cancel deletion</button><button type="button" className="form-primary" disabled={mutation.pending} onClick={() => void mutation.remove()}>{mutation.pending ? "Deleting…" : "Confirm response deletion"}</button></Dialog>;
}
