import { useEffect, useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import { contentIssue, moveQuestion, newQuestion } from "../model/form-editing";
import type { FormContent, FormQuestion, QuestionType, WorkspaceForm } from "../model/form-types";
import { copyContent } from "../model/form-values";
import { useFormMutation } from "./use-form-mutation";
import { useFormComposition } from "./use-form-composition";

// 기능 : 내용 초안과 첫 저장 의도를 소유하고 확정 저장과 후속 조회를 분리한다.
export function useFormEditor(row: WorkspaceForm, scope: PreviewScope, canWrite: () => boolean) {
  const { store } = useFormStore(); const mutation = useFormMutation();
  const [draft, setDraft] = useState(() => copyContent(row.content)); const latest = useRef(draft);
  const revision = useRef(row.revision); const changed = useRef(false);
  const [dirty, setDirty] = useState(false); const [message, setMessage] = useState(""); const [validation, setValidation] = useState("");
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0); const epoch = useRef(0); const renderedEpoch = resetKey;
  const attempt = useRef<{content: FormContent; revision: number; intent: string; saved?: WorkspaceForm} | null>(null);
  const [lookup, setLookup] = useState(false); const focus = useRef<{id: string; owner: Element | null} | null>(null);
  const composition = useFormComposition(mutation.entry.key, mutation.isCurrent);
  // 기능 : 폐기된 초안과 실제 방문·조회·권한 변경 뒤의 제어를 즉시 거부한다.
  function isCurrent() { return mutation.isCurrent() && epoch.current === renderedEpoch; }
  // 기능 : 현재 쓰기와 동기 잠금으로 이전 입력·파일·순서 변경을 차단한다.
  function canChange() { return isCurrent() && canWrite() && !mutation.isBusy() && !attempt.current?.saved; }
  // 기능 : 소유 초점만 렌더 후 복귀시키고 외부로 옮긴 초점을 보존한다.
  function focusField(id: string) { const owner = document.activeElement; if (owner === document.body || owner?.closest("[data-form-editor]")) focus.current = {id, owner}; }
  useEffect(function restoreFocus() { const target = focus.current; if (!target || mutation.pending || !mutation.isCurrent()) return; const node = document.getElementById(target.id); if (!node || node.matches(":disabled")) return; focus.current = null; if (document.activeElement === target.owner || document.activeElement === document.body) node.focus(); });
  useEffect(function disposeFocus() { return function clearFocus() { focus.current = null; }; }, []);
  // 기능 : 부분 입력을 최신 초안에 합치고 수정 후에는 새 저장 의도로 전환한다.
  function change(patch: Partial<FormContent> | ((value: FormContent) => FormContent)) {
    if (!canChange()) return; const next = typeof patch === "function" ? patch(latest.current) : {...latest.current, ...patch};
    if (next === latest.current) return; mutation.cancel(); attempt.current = null; latest.current = next; changed.current = true; setDraft(next); setDirty(true); setValidation(""); setInvalidField(null); setMessage("");
  }
  // 기능 : 새 요소를 최신 질문 배열에 추가하고 제목 입력으로 이동한다.
  function add(type: QuestionType) { if (!canChange() || composition.blocked()) return; const question = newQuestion(row.id, type); change(value => ({...value, questions:[...value.questions, question]})); focusField(`${question.id}:title`); }
  // 기능 : 현재 존재하는 질문 ID의 최신 정의에만 부분 수정을 적용한다.
  function update(id: string, patch: Partial<FormQuestion> | ((value: FormQuestion) => FormQuestion)) { change(value => ({...value, questions:value.questions.map(question => question.id === id ? typeof patch === "function" ? patch(question) : {...question, ...patch} : question)})); }
  // 기능 : 최신 순서를 이동하며 경계 밖과 조합 확정 키를 무시한다.
  function move(id: string, direction: -1 | 1) { if (!canChange() || composition.blocked()) return; change(value => moveQuestion(value,id,direction)); focusField(`${id}:title`); }
  // 기능 : 삭제한 질문의 인접 제목으로 이동하고 다른 질문 ID는 유지한다.
  function remove(id: string) { if (!canChange() || composition.blocked()) return; const index = latest.current.questions.findIndex(value => value.id === id); if (index < 0) return; const questions = latest.current.questions.filter(value => value.id !== id); change({questions}); focusField(questions[Math.min(index,questions.length-1)] ? `${questions[Math.min(index,questions.length-1)]!.id}:title` : "form-title"); }
  // 기능 : 명시적 취소는 내용과 하위 임시 상태만 복원하고 이전 취소 제어를 폐기한다.
  function cancel() {
    if (!isCurrent()) return; mutation.cancel();
    try { const saved = store.current(scope,row.id); if (!saved) throw new Error("Saved form unavailable."); latest.current = copyContent(saved.content); revision.current = saved.revision; setDraft(latest.current); changed.current = false; setDirty(false); attempt.current = null; setLookup(false); setValidation(""); setInvalidField(null); setMessage(""); epoch.current++; setResetKey(epoch.current); composition.clear(); focusField("form-title"); }
    catch (reason) { setValidation(reason instanceof Error ? reason.message : "Unable to load saved form."); }
  }
  // 기능 : 확정된 저장은 재실행하지 않고 동일 ID의 현재 저장본만 확인한다.
  function verifySaved() {
    const target = attempt.current; if (!isCurrent() || !target?.saved) return;
    try { const saved = store.current(scope,row.id); if (!saved || saved.revision < target.saved.revision) throw new Error("Saved form lookup unavailable."); latest.current = copyContent(saved.content); revision.current = saved.revision; setDraft(latest.current); changed.current = false; setDirty(false); setLookup(false); setValidation(""); setInvalidField(null); setMessage("Saved draft"); attempt.current = null; epoch.current++; setResetKey(epoch.current); }
    catch (reason) { setLookup(true); setValidation(`Form content is saved. ${reason instanceof Error ? reason.message : "Retry the saved form lookup."}`); }
    focusField("form-content-status");
  }
  // 기능 : 첫 유효 전체 초안을 고정해 저장하고 오류는 첫 관련 입력에 설명한다.
  async function save() {
    if (!canChange() || composition.blocked() || !changed.current) return;
    const issue = contentIssue(row.id,latest.current); setValidation(issue);
    if (issue) { const value = latest.current; const question = value.questions.find(q => contentIssue(row.id,{title:"Valid",description:"",questions:[q]}));
      const option = question?.options.find(o => !o.label.trim() || o.label.length > 500);
      const field = !value.title.trim() || value.title.length > 200 ? "form-title"
        : value.description.length > 4000 ? "form-description"
        : option ? `${option.id}:label`
        : question ? `${question.id}:title` : null;
      setInvalidField(field);
      focusField(field ?? "form-content-status");
      return;
    }
    setInvalidField(null);
    const target = attempt.current ?? {content:copyContent(latest.current),revision:revision.current,intent:crypto.randomUUID()}; attempt.current = target;
    const saved = await mutation.run(signal => store.saveContent(scope,row.id,target.content,target.revision,target.intent,signal));
    if (!isCurrent() || attempt.current !== target) return;
    if (saved) { target.saved = saved; changed.current = false; setDirty(false); verifySaved(); } else focusField("form-content-status");
  }
  // 기능 : 렌더 전 변경도 게시 확인 경계에 즉시 알린다.
  function isDirty() { return changed.current; }
  return {isDirty,draft,dirty,message,resetKey,lookup,invalidField,error:validation || mutation.error,pending:mutation.pending,composition,change,add,update,move,remove,cancel,save,verifySaved,isCurrent,canChange};
}
