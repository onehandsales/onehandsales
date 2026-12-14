import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { ChevronDown, UserRoundPlus } from "lucide-react";
import { taskInitials } from "../model/task-values";
import { useTaskEntry } from "../hooks/use-task-entry";
import { useTaskComposition } from "../hooks/use-task-composition";
import type { TeamRow } from "@/features/team";
// 기능 : 현재 열림의 담당자 선택과 초점만 허용하고 이전 메뉴·방문·조합을 격리한다.
export function TaskAssigneePicker({ members, value, disabled, onChange, label, compact = false }: { members: TeamRow[]; value: string | null; disabled: boolean; onChange: (value: string | null) => void; label?: string; compact?: boolean }) {
  const { t, locale } = useLocale();
  const accessibleLabel = label ?? t({ key: "taskWork.assignee" });
  const entry = useTaskEntry(); const [visit, setVisit] = useState<object | null>(null); const active = useRef<object | null>(null); const frame = useRef(0);
  const [search, setSearch] = useState(""); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const input = useRef<HTMLInputElement>(null);
  const composition = useTaskComposition(entry.key, entry.isCurrent); const open = !!visit;
  const selected = members.find(member => member.id === value); const matches = members.filter(member => `${member.name} ${member.email}`.toLowerCase().includes(search.trim().toLowerCase()));
  // 기능 : 현재 메뉴의 이벤트인지 실제 방문과 열림 토큰으로 확인한다.
  function isOpen() { return entry.isCurrent() && !!visit && active.current === visit; }
  // 기능 : 닫힌 메뉴의 초점을 현재 호출 요소로만 복구하며 외부로 이동한 초점은 보존한다.
  function close(restore = false) {
    if (!isOpen()) return;
    const owned = document.activeElement === document.body || !!root.current?.contains(document.activeElement);
    active.current = null; setVisit(null); composition.clear(); cancelAnimationFrame(frame.current);
    if (restore && owned) {
      // 기능 : 재열기·이탈 뒤의 예약은 버리고 유실되거나 같은 메뉴의 초점만 되돌린다.
      frame.current = requestAnimationFrame(function restoreTrigger() { if (entry.isCurrent() && !active.current && (document.activeElement === document.body || root.current?.contains(document.activeElement))) trigger.current?.focus(); });
    }
  }
  // 기능 : 빠른 연속 토글에서도 마지막 열림 의도를 동기적으로 반영한다.
  function toggle() {
    if (!entry.isCurrent() || disabled) return;
    cancelAnimationFrame(frame.current); composition.clear(); setSearch("");
    const next = active.current ? null : {}; active.current = next; setVisit(next);
  }
  // 기능 : 메뉴가 열린 동안만 외부 포인터와 입력 초점을 관리한다.
  useEffect(function watchMenu() {
    if (!visit || active.current !== visit || !entry.isCurrent()) return;
    input.current?.focus();
    // 기능 : 다른 제어를 누르면 기존 메뉴만 닫고 포인터의 새 초점을 유지한다.
    function outside(event: PointerEvent) { if (active.current === visit && event.target instanceof Node && !root.current?.contains(event.target)) { active.current = null; setVisit(null); } }
    document.addEventListener("pointerdown", outside);
    // 기능 : 이전 메뉴의 외부 감지를 제거한다.
    return function cleanup() { document.removeEventListener("pointerdown", outside); };
  }, [visit, entry]);
  // 기능 : 새 문맥에서 메뉴·조합·예약을 정리하고 저장된 담당자는 그대로 둔다.
  useEffect(function bindVisit() {
    active.current = null; setVisit(null); setSearch("");
    // 기능 : 제거된 제어의 초점 예약을 취소한다.
    return function dispose() { cancelAnimationFrame(frame.current); active.current = null; };
  }, [entry.key]);
  // 기능 : 현재 팀에 있는 선택만 전달하고 메뉴의 중복 선택을 즉시 차단한다.
  function choose(id: string | null) { if (!isOpen() || disabled || composition.blocked() || id !== null && !members.some(member => member.id === id)) return; close(true); onChange(id); }
  // 기능 : 조합 확정 키를 차단하고 옵션 방향 탐색·Escape 복귀를 관리한다.
  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!isOpen()) return;
    if (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) { if (["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } return; }
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); return; }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const items = [...root.current!.querySelectorAll<HTMLButtonElement>('[role="option"]')]; const index = items.findIndex(item => item === document.activeElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : index < 0 ? event.key === "ArrowUp" ? items.length - 1 : 0 : (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
    items[next]?.focus();
  }
  return <div ref={root} className={`task-assignee-picker${compact ? " is-compact" : ""}`} onKeyDown={handleMenuKeyDown}><button type="button" ref={trigger} aria-label={accessibleLabel} aria-haspopup="listbox" aria-expanded={open} aria-disabled={disabled} onClick={toggle}>{selected ? <><span className="task-avatar">{taskInitials(selected.name)}</span>{!compact && selected.name}</> : compact ? <UserRoundPlus size={19} aria-hidden="true" /> : <span className="task-muted">{t({ key: "taskWork.unassigned" })}</span>}</button>{open && <div className="task-assignee-menu"><div><input ref={input} onCompositionStart={event => { event.stopPropagation(); if (isOpen()) composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); if (isOpen()) composition.end(); }} onBlur={composition.clear} aria-label={t({ key: "taskWork.searchAssignee", values: { label: locale === "en" ? accessibleLabel.toLowerCase() : accessibleLabel } })} placeholder={t({ key: "taskWork.assigneeHint" })} value={search} onChange={event => { if (isOpen()) setSearch(event.currentTarget.value); }} /><ChevronDown size={14} /></div><p>{t({ key: "taskWork.projectTeam" })}</p><div role="listbox" aria-label={accessibleLabel}>{matches.map(member => <button key={member.id} type="button" role="option" aria-selected={member.id === value} onClick={() => choose(member.id)}><span className="task-avatar">{taskInitials(member.name)}</span>{member.name}</button>)}{!matches.length && <p>{t({ key: "taskWork.noAssigneeMatch" })}</p>}{value && <button type="button" role="option" aria-selected={false} onClick={() => choose(null)}>{t({ key: "taskWork.unassigned" })}</button>}</div></div>}</div>;
}
