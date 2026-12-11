import { useLocale } from "@/lib/i18n/use-locale";
import { ChevronDown } from "lucide-react";
import type { ChangeEvent,CompositionEvent,FocusEvent,KeyboardEvent } from "react";
import { useEffect,useId,useRef,useState } from "react";
import { industries } from "../model/company-types";

const industryKeys = ["setup.industry0", "setup.industry1", "setup.industry2", "setup.industry3", "setup.industry4", "setup.industry5", "setup.industry6", "setup.industry7", "setup.industry8", "setup.industry9", "setup.industry10", "setup.industry11"] as const;

// 기능 : 원본에 보인 업종만 검색·키보드·목록 선택으로 제공하고 미수록 자유 입력을 저장하지 않는다.
export function IndustryPicker({ value, onChange, isCurrent }: { value: string; onChange: (value: string) => void; isCurrent: () => boolean }) {
  const { t } = useLocale();
  // 기능 : 저장된 업종 값은 유지하고 목록·검색에 현재 언어의 표시명을 제공한다.
  function label(item: string) { const key = industryKeys[industries.indexOf(item)]; return key ? t({ key }) : item; }
  const [open, setOpen] = useState(false); const [query, setQuery] = useState(""); const [active, setActive] = useState(0); const id = useId(); const root = useRef<HTMLDivElement>(null); const input = useRef<HTMLInputElement>(null);
  const composing = useRef(false);
  const options = industries.filter(item => (item + " " + label(item)).toLowerCase().includes(query.toLowerCase()));
  // 기능 : 선택 목록 밖 클릭은 입력값을 저장하지 않고 목록만 닫는다.
  useEffect(function listenOutside() {
    if (!open) return;
    // 기능 : 목록 밖의 포인터 선택은 현재 업종을 바꾸지 않고 닫는다.
    function close(event: PointerEvent) { if (isCurrent() && event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false); }
    document.addEventListener("pointerdown", close);
    // 기능 : 닫힌 목록의 전역 포인터 구독을 해제한다.
    return function cleanup() { document.removeEventListener("pointerdown", close); };
  }, [open, isCurrent]);
  // 기능 : 화살표로 이동한 활성 옵션이 스크롤 영역 안에 보이도록 한다.
  useEffect(function revealActive() { if (open && isCurrent()) document.getElementById(id + "-" + active)?.scrollIntoView({ block: "nearest" }); }, [active, open, id, isCurrent]);
  // 기능 : 선택을 확정한 뒤 기존 입력으로 초점을 복귀한다.
  function choose(option: string) { if (!isCurrent() || composing.current) return; const active = document.activeElement; const restore = active === document.body || active?.id === "main-content" || active?.matches(".setup-form h1") || root.current?.contains(active); onChange(option); setOpen(false); setQuery(""); if (restore && isCurrent()) input.current?.focus(); }
  // 기능 : 현재 방문의 목록 밖으로 초점이 나가면 검색 목록만 닫는다.
  function blur(event: FocusEvent<HTMLDivElement>) { if (isCurrent() && !event.currentTarget.contains(event.relatedTarget)) setOpen(false); }
  // 기능 : 현재 업종 입력의 조합 여부를 선택 가드에 반영한다.
  function compose(event: CompositionEvent<HTMLInputElement>) { if (isCurrent()) composing.current = event.type === "compositionstart"; }
  // 기능 : 열린 입력칸의 검색과 활성 옵션은 보존하고 닫힌 목록을 다시 열 때만 초기화한다.
  function openList() { if (!isCurrent() || open) return; setOpen(true); setQuery(""); setActive(0); }
  // 기능 : 검색 초안을 바꾸되 확정된 업종은 선택 전까지 보존한다.
  function search(event: ChangeEvent<HTMLInputElement>) { if (!isCurrent()) return; setQuery(event.currentTarget.value); setActive(0); setOpen(true); }
  // 기능 : 현재 목록에서 가리킨 항목만 활성화하며 확정 선택은 변경하지 않는다.
  function highlight(index: number) { if (isCurrent()) setActive(index); }
  // 기능 : 조합 입력과 목록 탐색·닫기·확정을 구분하고 폼의 다음 단계 제출을 막는다.
  function keyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!isCurrent() || composing.current || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); if (!open) setQuery(""); setOpen(true); setActive(previous => open ? Math.max(0, Math.min(options.length - 1, previous + (event.key === "ArrowDown" ? 1 : -1))) : 0); }
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); setOpen(false); }
    if (event.key === "Enter" && open) { event.preventDefault(); if (options[active]) choose(options[active]); }
  }
  return <div className="setup-field setup-picker" ref={root} onBlur={blur}>
    <label htmlFor={id}>{t({ key: "setup.industry" })}</label><div className="setup-picker-input"><input ref={input} id={id} role="combobox" aria-autocomplete="list" aria-expanded={open} aria-controls={open ? id + "-list" : undefined} aria-activedescendant={open && options[active] ? id + "-" + active : undefined} value={open ? query : label(value)} placeholder={t({ key: "setup.industryPlaceholder" })} autoComplete="off" maxLength={80} onCompositionStart={compose} onCompositionEnd={compose} onClick={openList} onChange={search} onKeyDown={keyDown} /><ChevronDown size={14} aria-hidden="true" /></div>
    {open && <ul id={id + "-list"} role="listbox" aria-label={t({ key: "setup.industries" })}>{options.map((option, index) => <li role="option" aria-selected={value === option} className={index === active ? "is-active" : ""} id={id + "-" + index} key={option} onPointerDown={event => event.preventDefault()} onPointerMove={() => highlight(index)} onClick={() => choose(option)}>{label(option)}</li>)}{!options.length && <li role="presentation">{t({ key: "setup.noResults" })}</li>}</ul>}
  </div>;
}
