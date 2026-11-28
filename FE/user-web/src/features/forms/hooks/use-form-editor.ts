import { useRef, useState } from "react";
import type { PreviewScope } from "@/features/preview";
import { useFormStore } from "../data/form-context";
import { contentIssue, moveQuestion, newQuestion } from "../model/form-editing";
import type { FormContent, FormQuestion, QuestionType, WorkspaceForm } from "../model/form-types";
import { copyContent } from "../model/form-values";
import { useFormMutation } from "./use-form-mutation";

// 기능 : 편집 초안·선택·명시적 저장·취소를 저장된 폼 및 미리보기 답변과 분리한다.
export function useFormEditor(row: WorkspaceForm, scope: PreviewScope) {
  const { store } = useFormStore(); const mutation = useFormMutation();
  const [draft, setDraft] = useState(() => copyContent(row.content)); const [revision, setRevision] = useState(row.revision);
  const [dirty, setDirty] = useState(false); const [message, setMessage] = useState(""); const [validation, setValidation] = useState("");
  const [resetKey, setResetKey] = useState(0);
  const intent = useRef(crypto.randomUUID()); const composing = useRef(false);
  // 기능 : 입력 변경은 새 저장 의도로 기록하되 기존 질문·선택지 ID를 유지한다.
  function change(next: FormContent) { if (mutation.pending) return; intent.current = crypto.randomUUID(); setDraft(next); setDirty(true); setValidation(""); setMessage(""); }
  // 기능 : 추가된 질문 제목으로 초점을 이동해 키보드 편집을 이어간다.
  function focusQuestion(id: string) { queueMicrotask(() => document.getElementById(`${id}:title`)?.focus()); }
  // 기능 : 새 요소는 편집 중에만 추가하고 실제 저장 전까지 목록에 반영하지 않는다.
  function add(type: QuestionType) { if (mutation.pending) return; const question = newQuestion(row.id, type); change({ ...draft, questions: [...draft.questions, question] }); focusQuestion(question.id); }
  // 기능 : 질문 하나의 정의를 ID로 갱신한다.
  function update(question: FormQuestion) { change({ ...draft, questions: draft.questions.map(value => value.id === question.id ? question : value) }); }
  // 기능 : 순서 변경 후 같은 질문에 초점을 유지한다.
  function move(id: string, direction: -1 | 1) { change(moveQuestion(draft, id, direction)); focusQuestion(id); }
  // 기능 : 삭제는 초안에서만 제거하고 인접 질문이나 제목으로 초점을 옮긴다.
  function remove(id: string) { const index = draft.questions.findIndex(value => value.id === id); const questions = draft.questions.filter(value => value.id !== id); change({ ...draft, questions }); const next = questions[Math.min(index, questions.length - 1)]; if (next) focusQuestion(next.id); else queueMicrotask(() => document.getElementById("form-title")?.focus()); }
  // 기능 : 취소는 진행 저장과 질문별 임시 오류를 폐기하고 현재 저장된 같은 폼으로 초안을 되돌린다.
  function cancel() { mutation.cancel(); const saved = store.current(scope, row.id); if (saved) { setDraft(copyContent(saved.content)); setRevision(saved.revision); } setDirty(false); setValidation(""); setMessage(""); setResetKey(value => value + 1); intent.current = crypto.randomUUID(); }
  // 기능 : IME 중 제출을 차단하고 성공 ID를 재조회한 뒤에만 저장 상태를 알린다.
  async function save() {
    if (composing.current || mutation.pending || !dirty) return;
    const issue = contentIssue(row.id, draft); setValidation(issue); if (issue) return;
    const saved = await mutation.run(signal => store.saveContent(scope, row.id, draft, revision, intent.current, signal));
    if (!saved || store.current(scope, row.id)?.revision !== saved.revision) return;
    setDraft(copyContent(saved.content)); setRevision(saved.revision); setDirty(false); setMessage("Saved draft");
  }
  return { draft, dirty, message, resetKey, error: validation || mutation.error, pending: mutation.pending, composing, change, add, update, move, remove, cancel, save };
}
