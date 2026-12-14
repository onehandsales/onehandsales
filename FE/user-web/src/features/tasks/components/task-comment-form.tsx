import { useLocale } from "@/lib/i18n/use-locale";
import { Button } from "@/components/ui/button";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { taskInitials } from "../model/task-values";
import { useTasks } from "../hooks/use-tasks";
import { useTaskMutation } from "../hooks/use-task-mutation";
import { useTaskComposition } from "../hooks/use-task-composition";

// 기능 : 댓글 입력·제출 snapshot·요청별 취소와 조합 및 초점 수명을 분리한다.
export function TaskCommentForm({ taskId, actorName }: { taskId: string; actorName: string }) {
  const { t, locale } = useLocale();
  const { store, scope } = useTasks(); const mutation = useTaskMutation(); const [body, setBody] = useState("");
  const draft = useRef(""); const attempt = useRef<object | null>(null); const renderedAttempt = attempt.current;
  const composition = useTaskComposition(mutation.entry.key, mutation.entry.isCurrent);
  const submission = useRef(crypto.randomUUID()); const input = useRef<HTMLTextAreaElement>(null); const root = useRef<HTMLFormElement>(null);
  const [focusRequest, setFocusRequest] = useState<{ key: string } | null>(null); const errorId = useId();
  // 기능 : 현재 폼 또는 유실된 초점만 복구 대상으로 삼는다.
  function ownsFocus() { return document.activeElement === document.body || !!root.current?.contains(document.activeElement); }
  // 기능 : 진행 중인 snapshot은 잠그고 현재 방문의 입력만 초안에 반영한다.
  function change(value: string) { if (!mutation.entry.isCurrent() || attempt.current) return; draft.current = value; setBody(value); }
  // 기능 : 살아 있는 한 제출만 저장하며 해당 초안과 요청의 성공만 소비한다.
  async function submit(event: FormEvent) {
    event.preventDefault(); if (!mutation.entry.isCurrent() || composition.blocked() || !draft.current.trim() || attempt.current) return;
    const token = {}; const snapshot = draft.current; attempt.current = token;
    const result = await mutation.run(signal => store.addComment(scope, taskId, snapshot, submission.current, signal));
    if (!mutation.entry.isCurrent() || attempt.current !== token) return;
    attempt.current = null;
    if (result) { if (draft.current === snapshot) { draft.current = ""; setBody(""); } submission.current = crypto.randomUUID(); }
    if (ownsFocus()) setFocusRequest({ key: mutation.entry.key });
  }
  // 기능 : 이전 요청의 취소 버튼이 재시도나 성공 이후 입력에 적용되지 않게 한다.
  function cancel() {
    if (!mutation.entry.isCurrent() || !renderedAttempt || attempt.current !== renderedAttempt) return;
    attempt.current = null; mutation.cancel();
    if (ownsFocus()) setFocusRequest({ key: mutation.entry.key });
  }
  // 기능 : 활성화 이후 같은 방문의 폼 초점만 복원하고 요청 의도를 한 번 소비한다.
  useEffect(function restoreInputFocus() {
    if (!focusRequest || mutation.pending) return;
    if (focusRequest.key === mutation.entry.key && mutation.entry.isCurrent() && (document.activeElement === document.body || root.current?.contains(document.activeElement))) input.current?.focus();
    setFocusRequest(null);
  }, [focusRequest, mutation.pending, mutation.entry]);
  // 기능 : 시나리오 변경은 본문을 보존하면서 이전 요청과 초점 의도를 버린다.
  useEffect(function bindEntry() { attempt.current = null; setFocusRequest(null); }, [mutation.entry.key]);
  return <form ref={root} className="task-comment-form" aria-label={t({ key: "taskDetail.commentForm" })} onSubmit={submit}>
    <span className="task-avatar" aria-hidden="true">{taskInitials(actorName)}</span>
    <div><textarea ref={input} aria-label={t({ key: "taskDetail.commentBody" })} aria-describedby={mutation.error ? errorId : undefined} placeholder={t({ key: "taskDetail.commentHint" })} maxLength={4000} value={body} disabled={mutation.pending} onChange={event => change(event.currentTarget.value)} onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onBlur={composition.clear} onKeyDown={event => { if ((composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) && ["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } }} />
      <Button type="submit" disabled={!body.trim()} pending={mutation.pending} pendingLabel={{ key: "taskDetail.commentSaving" }}>{t({ key: mutation.error ? "taskDetail.retryComment" : "taskDetail.addComment" })}</Button>
      {mutation.pending && <button className="task-comment-cancel" type="button" onClick={cancel}>{t({ key: "taskDetail.commentCancel" })}</button>}
      {mutation.error && <p id={errorId} role="alert">{locale === "en" ? mutation.error : t({ key: "taskDetail.commentError" })}</p>}
    </div>
  </form>;
}
