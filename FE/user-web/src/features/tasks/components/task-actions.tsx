import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { useLocale } from "@/lib/i18n/use-locale";
import { Menu } from "@/components/ui/menu";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { MoreHorizontal } from "lucide-react";
import { useEffect,useRef,useState } from "react";
import { useTaskMutation } from "../hooks/use-task-mutation";
import { useTasks } from "../hooks/use-tasks";
import type { Task,TaskLifecycleAction } from "../model/task-types";

type ActionVisit = { key: string; kind: "menu" | "delete" | "information"; title?: string };

// 기능 : 카드·패널의 같은 작업 메뉴에서 보관과 확인 후 삭제를 구분하고 열림별 요청·초점을 관리한다.
export function TaskActions({ task, label }: { task: Task; label?: string }) {
  const { t } = useLocale();
  const query = useTasks(); const mutation = useTaskMutation(); const { entry } = mutation; const { state: preview } = usePreviewEnvironment();
  const [visit, setVisit] = useState<ActionVisit | null>(null); const active = useRef<ActionVisit | null>(null);
  const [copied, setCopied] = useState(false); const copying = useRef<object | null>(null); const saving = useRef<object | null>(null);
  const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const allowed = preview.session?.role === "owner";
  const url = new URL(window.location.href); url.searchParams.set("task", task.id);
  const open = visit?.kind === "menu" && visit.key === entry.key;
  const renderedAttempt = saving.current;
  // 기능 : 실제 방문과 현재 열림이 모두 같은 이벤트만 허용한다.
  function isCurrent() { return !!visit && active.current === visit && entry.isCurrent(); }
  // 기능 : 메뉴 소유 초점만 호출 버튼으로 복구한다.
  function restoreTrigger() { if (document.activeElement === document.body || root.current?.contains(document.activeElement)) trigger.current?.focus(); }
  // 기능 : 현재 열림을 즉시 폐기하고 그 열림의 요청과 복사 완료를 취소한다.
  function closeCurrent(restore = false) {
    if (!isCurrent()) return; mutation.cancel(); active.current = null; saving.current = null; copying.current = null; setVisit(null);
    if (restore) restoreTrigger();
  }
  // 기능 : 이전 실패나 취소의 진행 버튼이 새 저장을 취소하지 못하게 한다.
  function cancelPending(restore = false) { if (renderedAttempt && saving.current === renderedAttempt) closeCurrent(restore); }
  // 기능 : 연속 토글은 렌더 전에도 마지막 의도를 반영한다.
  function toggle() {
    if (!entry.isCurrent()) return;
    if (active.current) { mutation.cancel(); active.current = null; saving.current = null; copying.current = null; setVisit(null); restoreTrigger(); return; }
    const next: ActionVisit = { key: entry.key, kind: "menu" }; active.current = next; setVisit(next);
  }
  // 기능 : 메뉴에서 새 확인·안내로 넘어갈 때 이전 메뉴 이벤트를 폐기한다.
  function transition(kind: "delete" | "information", title?: string) {
    if (!isCurrent() || saving.current) return;
    mutation.cancel(); restoreTrigger(); const next: ActionVisit = { key: entry.key, kind, title };
    active.current = next; copying.current = null; setCopied(false); setVisit(next);
  }
  // 기능 : 제출 시점의 작업·revision을 고정하고 같은 열림의 중복 저장만 막는다.
  async function perform(action: TaskLifecycleAction) {
    if (!isCurrent() || !allowed || saving.current || (action === "delete" ? visit!.kind !== "delete" : visit!.kind !== "menu")) return;
    const attempt = {}; saving.current = attempt;
    try { await mutation.run(async signal => { await query.store.remove(query.scope, task.id, task.revision, action, signal); return true; }); }
    finally { if (saving.current === attempt) saving.current = null; }
  }
  // 기능 : 명시한 로컬 링크 복사 결과만 현재 안내에 반영하고 중복 복사를 막는다.
  async function copyLink() {
    if (!isCurrent() || visit!.title !== "Copy Link" || copying.current) return;
    const attempt = {}; copying.current = attempt;
    try { await navigator.clipboard.writeText(url.href); if (isCurrent() && copying.current === attempt) setCopied(true); }
    catch { if (isCurrent() && copying.current === attempt) setCopied(false); }
    finally { if (copying.current === attempt) copying.current = null; }
  }
  // 기능 : 방문·범위 전환 시 안내와 이전 요청 표시를 정리한다.
  useEffect(function resetVisit() { active.current = null; saving.current = null; copying.current = null; setVisit(null); setCopied(false); }, [entry.key]);
  return <div className="task-actions" ref={root}><button type="button" ref={trigger} aria-label={label ?? t({ key: "taskAction.actions" })} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><MoreHorizontal size={20} /></button>
    {open && <Menu className="task-action-menu" anchorRef={trigger} label={t({ key: "taskAction.menu" })} onClose={() => closeCurrent()}>
      <button role="menuitem" type="button" onClick={() => transition("information", "Following tasks")}>{t({ key: "taskAction.unfollow" })}</button>
      <button role="menuitem" type="button" onClick={() => transition("information", "Copy Link")}>{t({ key: "taskAction.copy" })}</button>
      <button role="menuitem" type="button" aria-disabled={!allowed || mutation.pending} onClick={() => void perform("archive")}>{t({ key: mutation.pending ? "taskAction.archiving" : "taskAction.archive" })}</button>
      <button role="menuitem" type="button" aria-disabled={!allowed || mutation.pending} onClick={() => { if (allowed) transition("delete"); }}>{t({ key: "taskAction.delete" })}</button>
      {!allowed && <p className="task-permission-note">{t({ key: "taskAction.permission" })}</p>}
      {mutation.error && <p role="alert">{t({ key: "dash.saveError" })}</p>}{mutation.pending && <button type="button" onClick={() => cancelPending(true)}>{t({ key: "taskAction.cancelArchive" })}</button>}
    </Menu>}
    {visit?.kind === "delete" && visit.key === entry.key && <Dialog className="task-delete-dialog" title={t({ key: "taskAction.confirmDelete" })} onClose={() => closeCurrent()}><p>{t({ key: "taskAction.deleteWarning" })}</p><p className="task-delete-target sr-only">{task.title}</p>{mutation.error && <p role="alert">{t({ key: "dash.saveError" })}</p>}<Button variant="danger" className="task-delete-confirm" type="button" disabled={mutation.pending} onClick={() => void perform("delete")}>{t({ key: mutation.pending ? "taskAction.deleting" : "taskAction.deleteTask" })}</Button>{mutation.pending && <Button variant="quiet" type="button" className="task-delete-cancel" onClick={() => cancelPending()}>{t({ key: "taskAction.cancelDelete" })}</Button>}</Dialog>}
    {visit?.kind === "information" && visit.key === entry.key && <Dialog title={t({ key: visit.title === "Copy Link" ? "taskAction.copy" : "taskAction.following" })} onClose={() => closeCurrent()}>{visit.title === "Copy Link" ? <><Field label={{ key: "taskAction.link" }} readOnly value={url.href} onFocus={event => event.currentTarget.select()} /><Button type="button" onClick={() => void copyLink()}>{t({ key: "taskAction.copyAction" })}</Button><p role="status">{t({ key: copied ? "taskAction.copied" : "taskAction.copyHelp" })}</p></> : <p>{t({ key: "taskAction.followingUnavailable" })}</p>}<Button variant="quiet" type="button" onClick={() => closeCurrent()}>{t({ key: "taskAction.return" })}</Button></Dialog>}
  </div>;
}
