import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { Settings, ChevronUp, ChevronDown, Trash2 } from "lucide-react";
import type { FormQuestion, QuestionType } from "../model/form-types";
import { formFileError, isChoice, questionTypes } from "../model/form-editing";
import { FormQuestionPreview } from "./form-document";

type Props = { question: FormQuestion; first: boolean; last: boolean; isCurrent(): boolean; onChange(patch: Partial<FormQuestion> | ((question: FormQuestion) => FormQuestion)): void; onMove(direction: -1 | 1): void; onDelete(): void };
// 기능 : 질문 정의·선택지·필수 설정의 입력과 이동·삭제 의도만 부모 초안에 전달한다.
export function FormQuestionEditor({ question, first, last, isCurrent, onChange, onMove, onDelete }: Props) {
  const alive = useRef(true); const generation = useRef(0); const renderedGeneration = generation.current;
  // 기능 : 질문 해제 뒤 남은 입력 제어를 폐기하고 StrictMode 재구독은 허용한다.
  useEffect(function bindQuestion() { alive.current = true; return function dispose() { alive.current = false; }; }, []);
  // 기능 : 제거·취소·방문·타입 변경 뒤 남은 질문 제어를 폐기한다.
  function current() { return alive.current && generation.current === renderedGeneration && isCurrent(); }
  const [settings, setSettings] = useState(false); const [fileError, setFileError] = useState("");
  // 기능 : 같은 타입은 유지하고 타입 변경에서는 호환되는 선택지와 파일만 보존한다.
  function changeType(type: QuestionType) {
    if (!current() || type === question.type) return;
    generation.current++;
    onChange(question => ({ ...question, type, required: ["content", "download"].includes(type) ? false : question.required,
      options: isChoice(type) ? question.options.length ? question.options : [{ id: `${question.id}:option-${crypto.randomUUID()}`, label: "" }] : [],
      attachment: type === "download" ? question.attachment : null })); setFileError("");
  }
  // 기능 : 로컬 파일은 검증 후 초안에만 보관하며 취소된 파일 선택은 기존 값을 보존한다.
  function selectFile(file?: File) { if (!current() || !file) return; const error = formFileError(file); setFileError(error); if (!error) onChange({ attachment: { id: `${question.id}:file-${crypto.randomUUID()}`, name: file.name, file } }); }
  // 기능 : 키보드 이동은 IME와 첫·마지막 경계를 존중하며 클릭과 같은 의도를 전달한다.
  function reorderWithKeyboard(event: KeyboardEvent<HTMLElement>) { if (!current() || !event.altKey || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229) return; if (event.key === "ArrowUp" || event.key === "ArrowDown") { event.preventDefault(); if (event.key === "ArrowUp" && !first) onMove(-1); if (event.key === "ArrowDown" && !last) onMove(1); } }
  return <section className="form-question-editor" data-question-id={question.id} aria-label={question.title || "Untitled question"} onKeyDown={reorderWithKeyboard}>
    <div className="form-question-actions"><button type="button" aria-label={`Settings for ${question.title || "untitled question"}`} aria-expanded={settings} aria-controls={`${question.id}:settings`} onClick={() => { if (current()) setSettings(value => !value); }}><Settings size={18} aria-hidden="true" /></button><button type="button" aria-label={`Move up: ${question.title || "untitled question"}`} disabled={first} onClick={() => { if (current()) onMove(-1); }}><ChevronUp size={18} aria-hidden="true" /></button><button type="button" aria-label={`Move down: ${question.title || "untitled question"}`} disabled={last} onClick={() => { if (current()) onMove(1); }}><ChevronDown size={18} aria-hidden="true" /></button><button type="button" className="form-delete" aria-label={`Delete: ${question.title || "untitled question"}`} onClick={() => { if (current()) { generation.current++; onDelete(); } }}><Trash2 size={18} aria-hidden="true" /></button></div>
    <input id={`${question.id}:title`} aria-describedby="form-content-error" className="form-question-title" aria-label="Question title" placeholder="Enter a question..." value={question.title} onChange={event => current() && onChange({ title: event.target.value })} />{question.required && <span aria-label="Required">*</span>}
    {settings && <div className="form-question-settings" id={`${question.id}:settings`}><label>Type<select value={question.type} onChange={event => changeType(event.target.value as QuestionType)}>{questionTypes.map(value => <option key={value.type} value={value.type}>{value.label}</option>)}</select></label><label>Description<textarea value={question.description} onChange={event => current() && onChange({ description: event.target.value })} /></label><label className="form-check"><input type="checkbox" checked={question.required} disabled={["content", "download"].includes(question.type)} onChange={event => current() && onChange({ required: event.target.checked })} />Required</label></div>}
    {isChoice(question.type) ? <div className="form-option-editor">{question.options.map(option => <div key={option.id} data-option-id={option.id}><span aria-hidden="true">{question.type === "single" ? "○" : question.type === "multiple" ? "□" : "▾"}</span><input id={`${option.id}:label`} aria-describedby="form-content-error" aria-label="Option label" placeholder="Enter an option..." value={option.label} onChange={event => current() && onChange(question => ({ ...question, options: question.options.map(value => value.id === option.id ? { ...value, label: event.target.value } : value) }))} /><button type="button" aria-label={`Delete option: ${option.label || "untitled option"}`} onClick={() => current() && onChange(question => ({ ...question, options: question.options.filter(value => value.id !== option.id) }))}>×</button></div>)}<button type="button" className="form-text-action" onClick={() => current() && onChange(question => ({ ...question, options: [...question.options, { id: `${question.id}:option-${crypto.randomUUID()}`, label: "" }] }))}>Add New Option</button></div> : question.type === "download" ? <div><label>Local file<input type="file" accept=".pdf,.txt,.png,.jpg,.jpeg,.webp" onChange={event => { selectFile(event.target.files?.[0]); event.target.value = ""; }} /></label>{question.attachment && <p>{question.attachment.name} <button type="button" onClick={() => { if (current()) onChange(value => value.attachment?.id === question.attachment?.id ? {...value, attachment:null} : value); }}>Remove file</button></p>}<small>Local preview only · up to 2 MB</small>{fileError && <p role="alert">{fileError}</p>}</div> : <FormQuestionPreview question={question} hideTitle />}
  </section>;
}
