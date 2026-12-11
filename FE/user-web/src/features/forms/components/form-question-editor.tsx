import { formErrorLabel, questionLabel } from "../model/form-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { ChevronDown,ChevronUp,Settings,Trash2 } from "lucide-react";
import { useEffect,useRef,useState,type KeyboardEvent } from "react";
import { formFileError,isChoice,questionTypes } from "../model/form-editing";
import type { FormQuestion,QuestionType } from "../model/form-types";
import { FormQuestionPreview } from "./form-document";

type Props = { question: FormQuestion; invalidField?: string | null; first: boolean; last: boolean; isCurrent(): boolean; onChange(patch: Partial<FormQuestion> | ((question: FormQuestion) => FormQuestion)): void; onMove(direction: -1 | 1): void; onDelete(): void };
// 기능 : 질문 정의·선택지·필수 설정의 입력과 이동·삭제 의도만 부모 초안에 전달한다.
export function FormQuestionEditor({ question, invalidField, first, last, isCurrent, onChange, onMove, onDelete }: Props) {
  const { t, locale } = useLocale();
  const alive = useRef(true); const generation = useRef(0); const renderedGeneration = generation.current;
  // 기능 : 질문 해제 뒤 남은 입력 제어를 폐기하고 StrictMode 재구독은 허용한다.
  useEffect(function bindQuestion() { alive.current = true; return function dispose() { alive.current = false; }; }, []);
  // 기능 : 제거·취소·방문·타입 변경 뒤 남은 질문 제어를 폐기한다.
  function current() { return alive.current && generation.current === renderedGeneration && isCurrent(); }
  const [settings, setSettings] = useState(false); const [fileError, setFileError] = useState("");
  const descriptionId = `${question.id}:description`;
  const showSettings = settings || invalidField === descriptionId;
  // 기능 : 숨겨진 설명의 오류를 바로 표시하고 설명을 수정하는 동안 열린 상태를 유지한다.
  useEffect(function revealInvalidDescription() { if (invalidField === descriptionId) setSettings(true); }, [descriptionId, invalidField]);
  // 기능 : 저장을 막은 입력과 공통 오류 설명을 현재 질문 ID로 연결한다.
  function invalidInput(id: string) {
    const invalid = invalidField === id;
    return { id, "aria-invalid": invalid || undefined, "aria-describedby": invalid ? "form-content-error" : undefined };
  }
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
  return <section className="form-question-editor" data-question-id={question.id} aria-label={question.title || t({ key: "formEditor.unnamedQuestion" })} onKeyDown={reorderWithKeyboard}>
    <div className="form-question-actions"><button type="button" aria-label={t({ key: "formEditor.choiceSettings", values: { title: question.title || t({ key: "formEditor.unnamedQuestion" }) } })} aria-expanded={showSettings} aria-controls={`${question.id}:settings`} onClick={() => { if (current()) setSettings(value => !value); }}><Settings size={18} aria-hidden="true" /></button><button type="button" aria-label={t({ key: "formEditor.moveUp", values: { title: question.title || t({ key: "formEditor.unnamedQuestion" }) } })} disabled={first} onClick={() => { if (current()) onMove(-1); }}><ChevronUp size={18} aria-hidden="true" /></button><button type="button" aria-label={t({ key: "formEditor.moveDown", values: { title: question.title || t({ key: "formEditor.unnamedQuestion" }) } })} disabled={last} onClick={() => { if (current()) onMove(1); }}><ChevronDown size={18} aria-hidden="true" /></button><button type="button" className="form-delete" aria-label={t({ key: "formEditor.removeQuestion", values: { title: question.title || t({ key: "formEditor.unnamedQuestion" }) } })} onClick={() => { if (current()) { generation.current++; onDelete(); } }}><Trash2 size={18} aria-hidden="true" /></button></div>
    <input {...invalidInput(`${question.id}:title`)} className="form-question-title" aria-label={t({ key: "formEditor.questionTitle" })} placeholder={t({ key: "formEditor.questionPlaceholder" })} value={question.title} onChange={event => current() && onChange({ title: event.target.value })} />{question.required && <span aria-label={t({ key: "formEditor.required" })}>*</span>}
    {showSettings && <div className="form-question-settings" id={`${question.id}:settings`}><label>{t({ key: "formEditor.categoryType" })}<select value={question.type} onChange={event => changeType(event.target.value as QuestionType)}>{questionTypes.map(value => <option key={value.type} value={value.type}>{t({ key: questionLabel[value.type] })}</option>)}</select></label><label>{t({ key: "formEditor.description" })}<textarea {...invalidInput(descriptionId)} value={question.description} onChange={event => current() && onChange({ description: event.target.value })} /></label><label className="form-check"><input type="checkbox" checked={question.required} disabled={["content", "download"].includes(question.type)} onChange={event => current() && onChange({ required: event.target.checked })} />{t({ key: "formEditor.required" })}</label></div>}
    {isChoice(question.type) ? <div className="form-option-editor">{question.options.map(option => <div key={option.id} data-option-id={option.id}><span aria-hidden="true">{question.type === "single" ? "○" : question.type === "multiple" ? "□" : "▾"}</span><input {...invalidInput(`${option.id}:label`)} aria-label={t({ key: "formEditor.optionLabel" })} placeholder={t({ key: "formEditor.optionPlaceholder" })} value={option.label} onChange={event => current() && onChange(question => ({ ...question, options: question.options.map(value => value.id === option.id ? { ...value, label: event.target.value } : value) }))} /><button type="button" aria-label={t({ key: "formEditor.removeOption", values: { title: option.label || t({ key: "formEditor.unnamedOption" }) } })} onClick={() => current() && onChange(question => ({ ...question, options: question.options.filter(value => value.id !== option.id) }))}>×</button></div>)}<button type="button" id={`${question.id}:add-option`} aria-describedby={invalidField === `${question.id}:add-option` ? "form-content-error" : undefined} className="form-text-action" onClick={() => current() && onChange(question => ({ ...question, options: [...question.options, { id: `${question.id}:option-${crypto.randomUUID()}`, label: "" }] }))}>{t({ key: "formEditor.addOption" })}</button></div> : question.type === "download" ? <div><label>{t({ key: "formEditor.file" })}<input type="file" {...invalidInput(`${question.id}:file`)} accept=".pdf,.txt,.png,.jpg,.jpeg,.webp" onChange={event => { selectFile(event.target.files?.[0]); event.target.value = ""; }} /></label>{question.attachment && <p>{question.attachment.name} <button type="button" onClick={() => { if (current()) onChange(value => value.attachment?.id === question.attachment?.id ? {...value, attachment:null} : value); }}>{t({ key: "formEditor.removeFile" })}</button></p>}{fileError && <p role="alert">{locale === "en" ? fileError : t({ key: formErrorLabel(fileError) })}</p>}</div> : <FormQuestionPreview question={question} hideTitle />}
  </section>;
}
