import { useLocale } from "@/lib/i18n/use-locale";
import { taskStatusLabel } from "../model/task-status-labels";
import { Dialog } from "@/components/ui/dialog";
import { usePreviewEnvironment } from "@/features/preview";
import { CircleCheck,GripVertical,Plus } from "lucide-react";
import type { DragEvent,FocusEvent,KeyboardEvent } from "react";
import { useEffect,useId,useRef,useState } from "react";
import { useTaskComposition } from "../hooks/use-task-composition";
import { useTaskMutation } from "../hooks/use-task-mutation";
import { useTasks } from "../hooks/use-tasks";
import { taskStatusPalette,taskStatusStyle } from "../model/task-status-values";
import type { TaskStatus,TaskStatusDefinition } from "../model/task-types";
import { TaskNotice } from "./task-notice";

// 기능 : 원본 상태 정의 모달에서 이름·팔레트·순서를 저장하고 실패 초안과 취소 수명을 분리한다.
export function TaskStatusSettingsDialog({ onClose }: { onClose: () => void }) {
  const { t, locale } = useLocale();
  const query = useTasks(); const { state: preview } = usePreviewEnvironment(); const mutation = useTaskMutation();
  const [snapshot, setSnapshot] = useState(() => query.store.statuses(query.scope));
  const [draft, setDraft] = useState(snapshot.items); const [editing, setEditing] = useState<TaskStatus | null>(null);
  const [notice, setNotice] = useState(""); const [unavailable, setUnavailable] = useState(false); const dragging = useRef<TaskStatus | null>(null); const closed = useRef(false); const saving = useRef<object | null>(null); const draftRef = useRef(draft); const failed = useRef<object | null>(null); const failure = failed.current;
  const composition = useTaskComposition(mutation.entry.key, mutation.entry.isCurrent);
  // 기능 : 닫힌 설정창과 실제 이탈한 방문의 입력을 즉시 거부한다.
  function isCurrent() { return !closed.current && mutation.entry.isCurrent(); }
  // 기능 : 최신 초안 변경은 이전 실패의 실행 권한을 무효화한다.
  function update(items: TaskStatusDefinition[]) { draftRef.current = items; failed.current = null; setDraft(items); }
  // 기능 : 현재 편집 행이 소유한 초점만 저장 뒤 복원한다.
  function ownsFocus(id: TaskStatus) { const field = Array.from(root.current?.querySelectorAll<HTMLInputElement>("[data-status-name]") ?? []).find(input => input.dataset.statusName === id); return document.activeElement === document.body || !!field?.closest(".task-definition")?.contains(document.activeElement); }
  const allowed = preview.session?.role === "owner"; const locked = mutation.pending || !allowed;
  const root = useRef<HTMLDivElement>(null); const errorId = useId();
  const [focusRequest, setFocusRequest] = useState<{ id: TaskStatus } | null>(null);
  // 기능 : 이름·팔레트 저장 후 입력이 활성화된 렌더에서 편집 초점을 복원한다.
  useEffect(function restoreNameFocus() {
    if (!focusRequest) return;
    const field = Array.from(root.current?.querySelectorAll<HTMLInputElement>("[data-status-name]") ?? []).find(input => input.dataset.statusName === focusRequest.id);
    if (!closed.current && mutation.entry.isCurrent() && (document.activeElement === document.body || field?.closest(".task-definition")?.contains(document.activeElement))) field?.focus();
    setFocusRequest(null);
  }, [focusRequest, mutation.entry]);
  // 기능 : 한 정의 snapshot만 확정하고 성공 후에도 작업 자체의 상태와 과거 활동은 유지한다.
  async function save(items = draftRef.current, focusId?: TaskStatus) {
    if (!isCurrent() || locked || saving.current || composition.blocked() || JSON.stringify(items) === JSON.stringify(snapshot.items)) return;
    const token = {}; const submitted = structuredClone(items); saving.current = token; failed.current = token;
    const result = await mutation.run(signal => query.store.saveStatuses(query.scope, snapshot.revision, submitted, signal));
    if (!isCurrent() || saving.current !== token) return; saving.current = null;
    if (result) { setSnapshot(result); update(result.items); setNotice("Task status updated successfully."); }
    if (focusId && ownsFocus(focusId)) setFocusRequest({ id: focusId });
  }
  // 기능 : 입력 중인 표시명만 바꾸며 아직 저장하지 않은 이름을 원본과 분리한다.
  function rename(id: TaskStatus, name: string) { if (isCurrent() && !locked && !saving.current) update(draftRef.current.map(item => item.id === id ? { ...item, name } : item)); }
  // 기능 : 색 선택과 현재 이름을 같은 snapshot으로 저장해 서로 덮는 저장 경합을 막는다.
  function color(id: TaskStatus, value: string) { if (!isCurrent() || locked || saving.current || composition.blocked()) return; const next = draftRef.current.map(item => item.id === id ? { ...item, color: value } : item); update(next); void save(next, id); }
  // 기능 : Done을 고정한 두 일반 상태의 순서를 바꾸되 작업 ID와 완료 의미를 유지한다.
  function reorder(id: TaskStatus) { if (!isCurrent() || locked || saving.current || composition.blocked() || id === "Done") return; const next = [draftRef.current[1]!, draftRef.current[0]!, draftRef.current[2]!]; update(next); void save(next); }
  // 기능 : 드래그 대상이 다른 일반 상태일 때만 순서를 교체한다.
  function drop(event: DragEvent, target: TaskStatus) { event.preventDefault(); const id = dragging.current; dragging.current = null; if (id && id !== target && target !== "Done") reorder(id); }
  // 기능 : 키보드 순서 변경과 조합 중 Enter 무시·편집 취소를 명시적으로 처리한다.
  function keydown(event: KeyboardEvent, item: TaskStatusDefinition) {
    if (!isCurrent()) return;
    if (event.nativeEvent.isComposing || composition.blocked() || event.keyCode === 229) { if (["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } return; }
    if (event.key === "Escape" && editing) { event.preventDefault(); event.stopPropagation(); saving.current = null; mutation.cancel(); update(query.store.statuses(query.scope).items); setSnapshot(query.store.statuses(query.scope)); setEditing(null); }
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) { event.preventDefault(); void save(draftRef.current, item.id); setEditing(null); }
    if (event.altKey && ["ArrowUp", "ArrowDown"].includes(event.key) && item.id !== "Done") { event.preventDefault(); reorder(item.id); }
  }
  // 기능 : 같은 편집 행 밖으로 초점을 옮길 때만 이름을 확정하고 팔레트를 닫는다.
  function blur(event: FocusEvent<HTMLInputElement>) { composition.clear(); if (!isCurrent() || event.relatedTarget?.closest(".language-selector, .dialog__close")) return; if (!event.currentTarget.parentElement?.parentElement?.contains(event.relatedTarget)) { void save(); setEditing(null); } }
  // 기능 : 충돌 후 사용자 선택으로만 최신 정의를 불러와 편집 초안을 교체한다.
  function reload() { if (!isCurrent() || saving.current || !failure || failure !== failed.current) return; mutation.cancel(); const next = query.store.statuses(query.scope); setSnapshot(next); update(next.items); setEditing(null); }
  // 기능 : 모달 이탈은 진행 저장과 미저장 초안을 폐기하며 성공한 저장은 유지한다.
  function close() { if (!isCurrent()) return; closed.current = true; saving.current = null; mutation.cancel(); onClose(); }
  // 기능 : 현재 실패 snapshot만 재시도하고 이전 성공이나 새 입력에는 적용하지 않는다.
  function retry() { if (failure && failure === failed.current) void save(); }
  return <Dialog title={t({ key: "taskWork.statusSettings" })} className="task-status-dialog" onClose={close}><div className="task-status-definitions" ref={root}>
    {!allowed && <p role="status">{t({ key: "taskWork.statusPermission" })}</p>}
    {draft.map(item => <div key={item.id} className={`task-definition${item.id === "Done" ? " is-done" : ""}`} onDragOver={event => event.preventDefault()} onDrop={event => drop(event, item.id)} onKeyDown={event => keydown(event, item)}>
      {item.id !== "Done" && <button type="button" className="task-definition-grip" aria-label={t({ key: "taskWork.reorder", values: { name: taskStatusLabel(locale, item) } })} title={t({ key: "taskWork.reorderHint" })} draggable={!locked} disabled={locked} onDragStart={() => { dragging.current = item.id; }} onDragEnd={() => { dragging.current = null; }} onClick={() => reorder(item.id)}><GripVertical size={15} /></button>}
      <div className="task-definition-input" style={taskStatusStyle(item)}><span aria-hidden="true" /><input data-status-name={item.id} aria-label={t({ key: "taskWork.statusName", values: { name: taskStatusLabel(locale, { id: item.id, name: item.id }) } })} value={item.name} maxLength={40} disabled={locked} aria-describedby={mutation.error ? errorId : undefined} onFocus={() => { if (isCurrent()) setEditing(item.id); }} onChange={event => rename(item.id, event.currentTarget.value)} onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onBlur={blur} /></div>
      {editing === item.id && <div className="task-status-palette" role="group" aria-label={t({ key: "taskWork.statusColor", values: { name: taskStatusLabel(locale, item) } })}>{taskStatusPalette.map((value, index) => <button key={value} type="button" aria-label={t({ key: "taskWork.color", values: { value: index + 1 } })} aria-pressed={item.color === value} disabled={locked} style={{ backgroundColor: value }} onPointerDown={event => event.preventDefault()} onClick={() => color(item.id, value)} />)}</div>}
      {item.id === draft[1]?.id && <button type="button" className="task-add-status" onClick={() => { if (isCurrent()) setUnavailable(true); }}><Plus size={18} aria-hidden="true" />{t({ key: "taskWork.addStatus" })}</button>}
    </div>)}
    {mutation.pending && <p role="status">{t({ key: "taskWork.savingStatus" })}</p>}
    {mutation.error && <div role="alert" id={errorId}><p>{locale === "en" ? mutation.error : t({ key: "common.errorMessage" })}</p><button type="button" disabled={mutation.pending} onClick={retry}>{t({ key: "taskWork.retryStatus" })}</button><button type="button" onClick={reload}>{t({ key: "taskWork.reloadStatus" })}</button></div>}
  </div>{notice && <div className="task-feedback" role="status"><CircleCheck size={16} aria-hidden="true" /><span>{t({ key: "taskWork.statusSaved" })}</span><button type="button" aria-label={t({ key: "taskWork.dismissStatus" })} onClick={() => setNotice("")}>×</button></div>}
    {unavailable && <TaskNotice label={t({ key: "taskWork.returnStatus" })} title={t({ key: "taskWork.addStatus" })} onClose={() => setUnavailable(false)}><p>{t({ key: "taskWork.statusUnavailable" })}</p></TaskNotice>}
  </Dialog>;
}
