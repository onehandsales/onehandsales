import { useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useFormStore } from "../data/form-context";
import { copyPublished } from "../model/form-values";
import { emptyFormSubmission, submissionIssues } from "../model/form-response";
import type { FormAnswer, FormSubmission, PublicForm } from "../model/form-types";
import { useFormMutation } from "./use-form-mutation";
// 기능 : 공개 답변 초안·검증 오류·저장 영수증을 구분하고 이력 복귀의 자동 재제출을 막는다.
export function useFormResponse(form: PublicForm, shareId: string | null) {
  const { store } = useFormStore(); const location = useLocation(); const navigate = useNavigate(); const [snapshot] = useState(() => copyPublished(form.published)); const intent = useRef(typeof location.state?.formSubmissionIntent === "string" ? location.state.formSubmissionIntent : `visit-${location.key}`); const composing = useRef(false); const [draft, setDraft] = useState<FormSubmission>(() => ({ ...emptyFormSubmission(), shareId })); const [errors, setErrors] = useState<Record<string, string>>({}); const [saved, setSaved] = useState(() => store.receipt(form.workspaceId, form.id, intent.current)); const mutation = useFormMutation();
  // 기능 : 답변 수정 중 이전 검증 메시지는 다음 제출까지 보존한다.
  function answer(id: string, value: FormAnswer) { setDraft(current => ({ ...current, answers: { ...current.answers, [id]: value } })); }
  // 기능 : 같은 게시 버전의 유효 답변만 확정하고 실제 저장 ID 영수증을 재조회한다.
  async function submit() { if (composing.current || saved || mutation.pending) return; const issues = submissionIssues(snapshot, draft); setErrors(issues); const first = Object.keys(issues)[0]; if (first) { document.getElementById(`answer-${first}`)?.focus(); return; } const result = await mutation.run(signal => store.submitResponse(form.workspaceId, form.id, snapshot.version, draft, intent.current, signal)); if (result) { const verified = store.receipt(form.workspaceId, form.id, intent.current); if (verified?.id === result.id) setSaved(verified); } }
  // 기능 : 사용자가 명시한 추가 응답만 새 제출 의도와 빈 입력으로 시작한다.
  function startAnother() { mutation.cancel(); void navigate({ pathname: location.pathname, search: location.search, hash: location.hash }, { replace: true, state: { ...location.state, formSubmissionIntent: crypto.randomUUID() } }); }
  // 기능 : 입력 취소는 진행 요청·오류·초안을 폐기하고 응답 기록을 만들지 않는다.
  function cancel() { mutation.cancel(); intent.current = crypto.randomUUID(); setDraft({ ...emptyFormSubmission(), shareId }); setErrors({}); }
  return { ...mutation, snapshot, draft, setDraft, answer, errors, saved, submit, startAnother, cancel, composing };
}
