import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronDown, Mail } from "lucide-react";
import type { ClientData } from "@/features/clients";
// 기능 : 고객 이름과 기본 연락처를 같은 ID로 선택하고 신규 고객 폼 진입을 분리한다.
export function ProjectClientPicker({ data, value, disabled, errorId, onChange, onNew, isCurrent }: { data: ClientData; value: string; disabled: boolean; errorId?: string; onChange: (id: string) => void; onNew: () => void; isCurrent: () => boolean }) {
  const listId = useId(); const { t } = useLocale();
  const [open, setOpen] = useState<number | null>(null); const generation = useRef(0); const root = useRef<HTMLDivElement>(null); const trigger = useRef<HTMLButtonElement>(null); const menu = useRef<HTMLDivElement>(null); const client = data.clients.find(item => item.id === value);
  // 기능 : 닫기·재열기 전의 선택 이벤트를 현재 고객 선택에서 거부한다.
  function isOpen() { return isCurrent() && !disabled && open !== null && generation.current === open; }
  // 기능 : 고객 선택을 즉시 종료하고 현재 목록 안에 남은 초점만 호출 요소로 돌린다.
  function close(restore = false) { if (!isOpen()) return; generation.current++; setOpen(null); if (restore && menu.current?.contains(document.activeElement)) trigger.current?.focus(); }
  // 기능 : 현재 폼에서만 고객 선택을 새 수명으로 열거나 닫는다.
  function toggle() { if (!isCurrent() || disabled) return; if (open !== null) close(); else setOpen(++generation.current); }
  // 기능 : 현재 열린 고객 목록의 화살표 탐색과 닫기 키를 처리한다.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!isOpen()) return;
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(true); }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) { event.preventDefault(); const items = Array.from(menu.current?.querySelectorAll<HTMLButtonElement>("button") ?? []); const index = items.findIndex(item => item === document.activeElement); items[event.key === "Home" ? 0 : event.key === "End" ? items.length - 1 : (index + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length]?.focus(); }
  }
  // 기능 : 현재 선택 목록을 닫은 뒤 하위 고객 생성으로 전환한다.
  function createClient() { if (!isOpen()) return; close(); onNew(); }
  // 기능 : 현재 열린 목록의 고객 ID만 확정하고 외부로 이동한 초점을 보존한다.
  function selectClient(id: string) { if (!isOpen()) return; close(true); onChange(id); }
  // 기능 : 목록이 열렸을 때 초점을 주고 외부 클릭으로 안전하게 닫는다.
  useEffect(function followOpen() { if (open === null || generation.current !== open || !isCurrent()) return; menu.current?.querySelector<HTMLButtonElement>("button")?.focus();
    // 기능 : 고객 선택 영역 밖 클릭에서는 선택값을 바꾸지 않고 닫는다.
    function outside(event: PointerEvent) { if (isCurrent() && generation.current === open && event.target instanceof Node && !root.current?.contains(event.target)) { generation.current++; setOpen(null); } }
    document.addEventListener("pointerdown", outside); return function dispose() { document.removeEventListener("pointerdown", outside); };
  }, [open, isCurrent]);
  return <div className="project-client-picker" ref={root} onKeyDown={handleKeyDown}><span id="project-client-label">{t({ key: "project.client" })}</span><button ref={trigger} type="button" className="project-client-trigger" aria-label={t({ key: "project.selectClient" })} aria-expanded={open !== null} aria-controls={open !== null ? listId : undefined} aria-invalid={!!errorId || undefined} aria-describedby={errorId} data-empty={!client} aria-haspopup="listbox" disabled={disabled} onClick={toggle}>{client?.displayName ?? t({ key: "project.select" })}<ChevronDown size={14} aria-hidden="true" /></button>{open !== null && <div className="project-client-menu" ref={menu}><button type="button" className="project-new-client" onClick={createClient}>+ {t({ key: "project.newClient" })}</button><div id={listId} role="listbox" aria-labelledby="project-client-label">{data.clients.map(item => <button role="option" aria-selected={item.id === value} type="button" key={item.id} onClick={() => selectClient(item.id)}><span>{item.displayName}</span><small><Mail size={10} aria-hidden="true" /> {data.contacts.find(contact => contact.id === item.defaultContactId)?.email}</small></button>)}</div></div>}</div>;
}
