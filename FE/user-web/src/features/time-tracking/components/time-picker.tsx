import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import { ChevronDown, X } from "lucide-react";
import { useTimeEntry } from "../hooks/use-time-entry";
import { useTimeComposition } from "../hooks/use-time-composition";
type Option = { id: string; label: string; detail?: string };
// 기능 : 시간 선택기의 검색·조합·열기 의도를 분리하고 현재 목록의 ID만 확정한다.
export function TimePicker({ label, name, value, options, placeholder, onChange, disabled, clearable = false, errorId }: { label: string; name?: string; value: string; options: Option[]; placeholder: string; onChange: (id: string) => void; disabled?: boolean; clearable?: boolean; errorId?: string }) {
  const id = useId();
  const { t, locale } = useLocale(); const entry = useTimeEntry(); const composition = useTimeComposition(entry.key, entry.isCurrent);
  const [opening, setOpening] = useState<{ key: string } | null>(null); const opened = useRef<typeof opening>(null);
  const [search, setSearch] = useState(""); const [active, setActive] = useState(0); const input = useRef<HTMLInputElement>(null);
  const open = !!opening && opening.key === entry.key;
  const list = useRef<HTMLUListElement>(null);
  const selected = value ? options.find(option => option.id === value) : undefined;
  const visible = options.filter(option => (option.label + " " + (option.detail ?? "")).toLowerCase().includes(search.toLowerCase()));
  const activeId = open && visible[active] ? id + "-option-" + active : undefined;

  // 기능 : 키보드로 이동한 항목이 가려지면 시간 선택 목록만 스크롤한다.
  useEffect(function revealActiveOption() {
    const container = list.current;
    const option = activeId ? document.getElementById(activeId) : null;
    if (!container || !option || !container.contains(option)) return;
    const top = container.getBoundingClientRect().top + container.clientTop;
    const bottom = top + container.clientHeight;
    const bounds = option.getBoundingClientRect();
    if (bounds.top < top) container.scrollTop -= top - bounds.top;
    else if (bounds.bottom > bottom) container.scrollTop += bounds.bottom - bottom;
  }, [activeId]);

  // 기능 : 비활성·이전 방문의 제어를 렌더 정리 전에 거부한다.
  function enabled() { return entry.isCurrent() && !disabled && !input.current?.matches(':disabled'); }
  // 기능 : 재열기는 새 목록 의도로 시작하고 현재 선택값은 보존한다.
  function show() { if (!enabled()) return; if (!opened.current || opened.current.key !== entry.key) { const next = { key: entry.key }; opened.current = next; setOpening(next); setSearch(""); setActive(0); } }
  // 기능 : 현재 목록만 닫아 이전 옵션·닫기 이벤트를 무효화한다.
  function close() { if (!enabled() || opened.current !== opening) return; opened.current = null; setOpening(null); setSearch(""); composition.clear(); }
  // 기능 : 같은 항목 재선택은 입력을 유지하고 유효한 새 ID만 부모에게 전달한다.
  function choose(option: Option, clearing = false) { if (!enabled() || composition.blocked() || !clearing && (!open || opened.current !== opening)) return; if (option.id !== value) onChange(option.id); opened.current = null; setOpening(null); setSearch(""); input.current?.focus(); }
  return <div className="time-picker" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) close(); }}>
    <label htmlFor={id}>{label}</label><div className="time-picker-input"><input ref={input} id={id} name={name} aria-label={label} aria-invalid={!!errorId || undefined} aria-describedby={errorId} role="combobox" autoComplete="off" aria-expanded={open} aria-controls={open ? id + "-options" : undefined} aria-autocomplete="list" aria-activedescendant={activeId} disabled={disabled} placeholder={placeholder} value={open ? search : selected?.label ?? ""} onClick={show} onChange={event => { if (!enabled()) return; show(); setSearch(event.target.value); setActive(0); }} onCompositionStart={composition.start} onCompositionEnd={composition.end} onKeyDown={event => {
      if (!enabled()) return;
      if (event.nativeEvent.isComposing || composition.blocked() || event.keyCode === 229) { if (["Enter", "Escape"].includes(event.key)) { event.preventDefault(); event.stopPropagation(); } return; }
      if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) { event.preventDefault(); show(); setActive(index => event.key === "Home" ? 0 : event.key === "End" ? Math.max(0, visible.length - 1) : !open ? event.key === "ArrowDown" ? 0 : Math.max(0, visible.length - 1) : Math.max(0, Math.min(visible.length - 1, index + (event.key === "ArrowDown" ? 1 : -1)))); }
      if (event.key === "Enter") { event.preventDefault(); if (open && visible[active]) choose(visible[active]); else show(); }
      if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); close(); }
    }} /><ChevronDown size={16} aria-hidden="true" />{clearable && value && <button className="time-picker-clear" type="button" disabled={disabled} aria-label={t({ key: "projectDetail.clearDate", values: { label: locale === "en" ? label.toLowerCase() : label } })} onClick={() => choose({ id: "", label: "" }, true)}><X size={14} /></button>}</div>
    {open && <ul ref={list} id={id + "-options"} role="listbox" aria-label={label}>{visible.map((option, index) => <li key={option.id} id={id + "-option-" + index} role="option" aria-selected={option.id === value} className={index === active ? "is-active" : ""} onPointerDown={event => event.preventDefault()} onClick={() => choose(option)}>{option.label}{option.detail && <small>{option.detail}</small>}</li>)}{!visible.length && <li role="presentation">{t({ key: "taskDetail.noPickerMatches", values: { name: locale === "en" ? label.toLowerCase() : label } })}</li>}</ul>}
  </div>;
}
