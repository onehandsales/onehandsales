import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { useTaskComposition } from "../hooks/use-task-composition";
import { useEffect, useId, useRef, useState } from "react";
import { useTasks } from "../hooks/use-tasks";
import { useTaskMutation } from "../hooks/use-task-mutation";

// 기능 : Save 이전의 새 하위 입력을 원본과 분리하고 실패·취소·중복 제출을 처리한다.
export function SubtaskCreate({ taskId, onClose }: { taskId: string; onClose: () => void }) {
  const { t, locale } = useLocale();
  const query = useTasks(); const action = useTaskMutation(); const [title, setTitle] = useState(""); const input = useRef<HTMLInputElement>(null); const submissionId = useRef(crypto.randomUUID()); const composition = useTaskComposition(action.entry.key, action.entry.isCurrent);
  const errorId = useId(); const invalid = !!action.error && !title.trim();
  const closed = useRef(false);
  const draft = useRef("");
  // 기능 : 현재 입력행의 마지막 제목을 제출 시점까지 동기적으로 보관한다.
  function change(value: string) { if (!action.entry.isCurrent() || closed.current || action.isPending()) return; draft.current = value; setTitle(value); }
  // 기능 : 검증 오류 뒤 제목을 바로 수정할 수 있게 초점을 복귀한다.
  useEffect(function focusInvalid() { if (invalid && action.entry.isCurrent() && (document.activeElement === document.body || input.current?.closest('.subtask-create')?.contains(document.activeElement))) input.current?.focus(); }, [invalid, action.entry]);
  // 기능 : 새 행 진입 시 제목 입력으로 키보드 초점을 옮긴다.
  useEffect(function focusInput() { input.current?.focus(); }, []);
  // 기능 : 명시적 Save 성공 뒤에만 새 입력행을 닫고 같은 부모 목록에 반영한다.
  async function save() { if (!action.entry.isCurrent() || closed.current || composition.blocked()) return; const child = await action.run(signal => query.store.addSubtask(query.scope, taskId, draft.current, submissionId.current, signal)); if (child && !closed.current && action.entry.isCurrent()) { closed.current = true; onClose(); } }
  // 기능 : 새 입력 취소는 진행 요청과 미저장 제목만 폐기한다.
  function cancel() { if (!action.entry.isCurrent() || closed.current) return; closed.current = true; action.cancel(); onClose(); }
  return <div className="subtask-create" onKeyDown={event => { if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); return; } if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); cancel(); } }}>
    <form className="subtask-input-row" onSubmit={event => { event.preventDefault(); void save(); }}><span className="subtask-empty-check" aria-hidden="true" /><input ref={input} aria-invalid={invalid || undefined} aria-describedby={action.error ? errorId : undefined} aria-label={t({ key: "taskDetail.newSubtask" })} placeholder={t({ key: "taskDetail.subtaskHint" })} maxLength={200} value={title} disabled={action.pending} onChange={event => change(event.currentTarget.value)} onBlur={() => { composition.clear(); }} onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onKeyDown={event => { if (event.key === "Enter" && (event.nativeEvent.isComposing || composition.blocked() || event.keyCode === 229)) event.preventDefault(); }} /><Button type="submit" pending={action.pending} pendingLabel={{ key: "taskDetail.subtaskSaving" }}>{t({ key: "common.save" })}</Button></form>
    <button type="button" className="subtask-cancel" onClick={cancel}>{t({ key: "taskDetail.cancelSubtask" })}</button>{action.error && <p id={errorId} role="alert" className="subtask-error">{locale === "en" ? action.error : t({ key: invalid ? "taskDetail.subtaskBlank" : "taskDetail.subtaskError" })}</p>}
  </div>;
}
