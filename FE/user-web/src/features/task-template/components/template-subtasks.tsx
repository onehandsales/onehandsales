import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { useTemplateComposition } from "../hooks/use-template-composition";
import type { TemplateSubtask } from "../model/template-types";
// 기능 : 하위 Save는 상위 작업 초안에만 항목을 추가하며 실제 작업 저장과 분리한다.
export function TemplateSubtasks({ items, disabled, parentErrorId, onChange, onDraftChange, isCurrent, isLocked, entryKey }: { isCurrent: () => boolean; isLocked: () => boolean; entryKey: string; items: TemplateSubtask[]; disabled: boolean; parentErrorId?: string; onChange: (items: TemplateSubtask[]) => void; onDraftChange: (dirty: boolean) => void }) {
  const [adding, setAdding] = useState(items.length === 0);
  const { t } = useLocale(); const [title, setTitle] = useState(""); const [error, setError] = useState(""); const composition = useTemplateComposition(entryKey, isCurrent); const latest = useRef(items); latest.current = items;
  const draft = useRef(""); const cycle = useRef<object | null>(items.length === 0 ? {} : null); const renderedCycle = cycle.current;
  const input = useRef<HTMLInputElement>(null); const add = useRef<HTMLButtonElement>(null); const errorId = useId(); const submitted = useRef(false);
  // 기능 : 새 입력행마다 이전 저장·취소 이벤트와 구별되는 의도를 부여한다.
  function open() { if (!isCurrent() || isLocked() || cycle.current) return; cycle.current = {}; submitted.current = false; setAdding(true); }
  // 기능 : 현재 입력행만 동기 초안에 반영해 상위 저장과 오래된 입력의 경합을 막는다.
  function change(value: string) { if (!isCurrent() || isLocked() || !renderedCycle || cycle.current !== renderedCycle) return; draft.current = value; setTitle(value); onDraftChange(!!value); }
  // 기능 : 연속 체크가 다른 하위 항목의 최신 초안을 덮지 않게 한다.
  function toggle(id: string, completed: boolean) { if (!isCurrent() || isLocked()) return; latest.current = latest.current.map(item => item.id === id ? { ...item, completed } : item); onChange(latest.current); }
  // 기능 : 입력행 전환 후 새 입력이나 다시 추가하는 버튼으로 초점을 옮긴다.
  useEffect(function focusInput() { submitted.current = false; if (!isCurrent() || document.activeElement !== document.body && !document.activeElement?.closest(".template-subtasks")) return; if (adding) input.current?.focus(); else add.current?.focus(); }, [adding, isCurrent]);
  // 기능 : 빈 제목과 조합 중 제출을 막고 새로운 하위 ID를 초안에 한 번 추가한다.
  function save() {
    if (disabled || isLocked() || !isCurrent() || !renderedCycle || cycle.current !== renderedCycle || composition.blocked() || submitted.current) return;
    const value = draft.current.trim(); if (!value || value.length > 200) { setError("Enter a subtask title of 1–200 characters."); input.current?.focus(); return; }
    submitted.current = true;
    latest.current = [...latest.current, { id: crypto.randomUUID(), title: value, completed: false }]; onChange(latest.current); cycle.current = null; draft.current = ""; setAdding(false); setTitle(""); setError(""); onDraftChange(false);
  }
  // 기능 : 하위 입력의 취소는 저장된 상위 초안의 다른 항목을 바꾸지 않는다.
  function cancel() { if (!isCurrent() || isLocked() || !renderedCycle || cycle.current !== renderedCycle) return; cycle.current = null; draft.current = ""; composition.clear(); setAdding(false); setTitle(""); setError(""); onDraftChange(false); }
  // 기능 : 조합 중 취소·제출을 막고 하위 입력의 키가 상위 저장이나 모달 닫기로 전파되지 않게 한다.
  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (!["Enter", "Escape"].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    if (composition.blocked() || event.nativeEvent.isComposing || event.keyCode === 229) return;
    if (event.key === "Enter") save(); else cancel();
  }
  return <section className="template-subtasks"><h3>{t({ key: "taskDetail.subtasks" })}</h3>{items.map(item => <label className="template-subtask" key={item.id}><input type="checkbox" aria-label={t({ key: "taskTemplate.childRow", values: { name: item.title } })} checked={item.completed} disabled={disabled} onChange={event => toggle(item.id, event.currentTarget.checked)} /><span>{item.title}</span></label>)}
    {adding ? <div className="template-subtask-form"><span className="template-empty-check" aria-hidden="true" /><input ref={input} data-template-subtask-input aria-invalid={!!error || !!parentErrorId} aria-describedby={error ? errorId : parentErrorId} aria-label={t({ key: "taskTemplate.newChild" })} placeholder={t({ key: "taskDetail.subtaskHint" })} maxLength={200} value={title} disabled={disabled} onChange={event => change(event.currentTarget.value)} onCompositionStart={event => { event.stopPropagation(); composition.start(); }} onCompositionEnd={event => { event.stopPropagation(); composition.end(); }} onBlur={composition.clear} onKeyDown={handleKeyDown} /><button type="button" disabled={disabled} onClick={save}>{t({ key: "common.save" })}</button></div> : <button ref={add} className="template-text-button" type="button" disabled={disabled} onClick={open}>＋ {t({ key: "taskDetail.addSubtask" })}</button>}
    {error && <p id={errorId} role="alert">{t({ key: "taskDetail.subtaskBlank" })}</p>}
  </section>;
}
