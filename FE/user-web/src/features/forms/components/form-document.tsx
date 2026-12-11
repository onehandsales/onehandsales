import { useLocale } from "@/lib/i18n/use-locale";
import { CalendarDays } from "lucide-react";
import { useFormAppearance } from "../hooks/use-form-appearance";
import { defaultFormSettings } from "../model/form-settings";
import type { FormContent,FormQuestion,FormSettings } from "../model/form-types";
import { FormLogo } from "./form-logo";

// 기능 : 미리보기의 질문 정의만 표시하고 제출 데이터나 저장 명령을 만들지 않는다.
export function FormQuestionPreview({ question, required = question.required, hideTitle = false }: { question: FormQuestion; required?: boolean; hideTitle?: boolean }) {
  const { t } = useLocale();
  return <div className="form-question-preview" data-question-id={hideTitle ? undefined : question.id}>{!hideTitle && <p>{question.title}{required && "*"}</p>}{question.description && <small>{question.description}</small>}
    {question.type === "content" ? null : question.type === "download" ? <button type="button" disabled>{question.attachment?.name ?? t({ key: "formEditor.noFile" })}</button> : question.type === "rating" ? <span aria-label={t({ key: "formEditor.rating" })}>☆ ☆ ☆ ☆ ☆</span> : question.type === "dropdown" ? <select aria-label={question.title || t({ key: "formEditor.questionPreview" })} disabled><option>{t({ key: "formEditor.select" })}</option>{question.options.map(option => <option key={option.id}>{option.label}</option>)}</select> : question.type === "long" ? <textarea aria-label={question.title || t({ key: "formEditor.questionPreview" })} placeholder={t({ key: "formEditor.answer" })} readOnly /> : ["single", "multiple"].includes(question.type) ? <div>{question.options.map(option => <label key={option.id}><input type={question.type === "single" ? "radio" : "checkbox"} disabled />{option.label}</label>)}</div> : question.type === "date" ? <span className="form-date-preview"><input aria-label={question.title || t({ key: "formEditor.datePreview" })} placeholder="YYYY-MM-DD" readOnly /><CalendarDays size={20} aria-hidden="true" /></span> : question.type === "upload" ? <button type="button" disabled>{t({ key: "formEditor.addFile" })}</button> : <input aria-label={question.title || t({ key: "formEditor.questionPreview" })} placeholder={question.type === "number" ? "0" : question.type === "website" ? "https://" : question.type === "phone" ? t({ key: "formEditor.phone" }) : t({ key: "formEditor.answer" })} readOnly />}
  </div>;
}
// 기능 : 템플릿·저장 폼의 내용을 같은 표시 구성으로 읽고 Submit을 미리보기로 한정한다.
export function FormDocument({ content, previewRequired = [], editor = false, settings = defaultFormSettings(), hideHeader = false }: { content: FormContent; previewRequired?: string[]; editor?: boolean; settings?: FormSettings; hideHeader?: boolean }) {
  const { t } = useLocale();
  const appearance = useFormAppearance(hideHeader ? { ...settings, background: null, coverPreset: false } : settings);
  return <div className="form-document-background form-styled-document" style={appearance}><article className="form-document">
    {!hideHeader && <><FormLogo settings={settings} placeholder={editor} /><h1>{content.title}</h1><p className="form-description">{content.description}</p></>}
    <div className="form-contact-fields"><label>{t({ key: "formEditor.first" })} <span title={t({ key: "formEditor.contact" })}>ⓘ</span><input placeholder="Jane" readOnly /></label><label>{t({ key: "formEditor.last" })}<input placeholder="Smith" readOnly /></label><label>{t({ key: "formEditor.email" })}<input placeholder="hello@example.com" readOnly /></label></div>
    {content.questions.map(question => <FormQuestionPreview key={question.id} question={question} required={question.required || previewRequired.includes(question.id)} />)}
    {settings.captcha && <p className="form-captcha-preview">{t({ key: "formEditor.captcha" })}</p>}<button className="form-primary form-preview-submit" type="button" disabled title={t({ key: "formEditor.previewNotice" })}>{t({ key: "formEditor.submit" })}</button>
  </article></div>;
}
