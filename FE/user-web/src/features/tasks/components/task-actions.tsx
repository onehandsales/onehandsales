import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { MoreHorizontal } from "lucide-react";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { useTasks } from "../hooks/use-tasks";
import { useTaskMutation } from "../hooks/use-task-mutation";
import type { Task, TaskLifecycleAction } from "../model/task-types";

type ActionVisit = { key: string; kind: "menu" | "delete" | "information"; title?: string };

// 기능 : 카드·패널의 같은 작업 메뉴에서 보관과 확인 후 삭제를 구분하고 열림별 요청·초점을 관리한다.
export function TaskActions({ task, label = "Task actions" }: { task: Task; label?: string }) {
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
  const closeRef = useRef(closeCurrent);
  // 기능 : 메뉴 구독에는 최신 닫기 함수를 전달한다.
  useEffect(function updateClose() { closeRef.current = closeCurrent; });
  // 기능 : 방문·범위 전환 시 안내와 이전 요청 표시를 정리한다.
  useEffect(function resetVisit() { active.current = null; saving.current = null; copying.current = null; setVisit(null); setCopied(false); }, [entry.key]);
  // 기능 : 메뉴 첫 항목과 바깥 클릭을 해당 열림에 연결하고 구독을 정리한다.
  useEffect(function bindMenu() {
    if (!open) return; root.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    // 기능 : 바깥 클릭은 새로 선택한 제어의 초점을 유지하며 메뉴만 닫는다.
    function outside(event: PointerEvent) { if (event.target instanceof Node && !root.current?.contains(event.target)) closeRef.current(); }
    document.addEventListener("pointerdown", outside);
    return function cleanup() { document.removeEventListener("pointerdown", outside); };
  }, [open, visit]);
  // 기능 : 메뉴 탐색과 Escape를 처리하되 닫힌 메뉴의 키 입력은 거부한다.
  function keydown(event: KeyboardEvent) {
    if (!open || !isCurrent()) return;
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); closeCurrent(true); }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) { event.preventDefault(); const buttons = [...root.current!.querySelectorAll<HTMLButtonElement>('[role="menuitem"]')]; const index = buttons.indexOf(document.activeElement as HTMLButtonElement); buttons[event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + buttons.length) % buttons.length]?.focus(); }
  }
  return <div className="task-actions" ref={root} onKeyDown={keydown}><button type="button" ref={trigger} aria-label={label} aria-haspopup="menu" aria-expanded={open} onClick={toggle}><MoreHorizontal size={20} /></button>
    {open && <div className="task-action-menu" role="menu" aria-label="Task actions menu">
      <button role="menuitem" type="button" onClick={() => transition("information", "Following tasks")}>Unfollow</button>
      <button role="menuitem" type="button" onClick={() => transition("information", "Copy Link")}>Copy Link</button>
      <button role="menuitem" type="button" aria-disabled={!allowed || mutation.pending} onClick={() => void perform("archive")}>{mutation.pending ? "Archiving…" : "Archive"}</button>
      <button role="menuitem" type="button" aria-disabled={!allowed || mutation.pending} onClick={() => { if (allowed) transition("delete"); }}>Delete</button>
      {!allowed && <p className="task-permission-note">Only the workspace owner can archive or delete tasks in this preview.</p>}
      {mutation.error && <p role="alert">{mutation.error}</p>}{mutation.pending && <button type="button" onClick={() => cancelPending(true)}>Cancel archive</button>}
    </div>}
    {visit?.kind === "delete" && visit.key === entry.key && <Dialog className="task-delete-dialog" title="Confirm Deletion" onClose={() => closeCurrent()}><p>Are you sure you want to permanently delete this task?</p><p className="task-delete-target sr-only">{task.title}</p>{mutation.error && <p role="alert">{mutation.error}</p>}<button className="task-delete-confirm" type="button" disabled={mutation.pending} onClick={() => void perform("delete")}>{mutation.pending ? "Deleting…" : "Delete Task"}</button>{mutation.pending && <button type="button" className="task-delete-cancel" onClick={() => cancelPending()}>Cancel deletion</button>}</Dialog>}
    {visit?.kind === "information" && visit.key === entry.key && <Dialog title={visit.title!} onClose={() => closeCurrent()}>{visit.title === "Copy Link" ? <><label>Local task URL<input readOnly value={url.href} onFocus={event => event.currentTarget.select()} /></label><button type="button" onClick={() => void copyLink()}>Copy local link</button><p role="status">{copied ? "Local link copied." : "Copy the local URL. No external link is opened."}</p></> : <p>Following and notifications are not available in this preview.</p>}<button type="button" onClick={() => closeCurrent()}>Return to task</button></Dialog>}
  </div>;
}
