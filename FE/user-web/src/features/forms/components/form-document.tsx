import type { FormContent, FormQuestion } from "../model/form-types";

// 기능 : 미리보기의 질문 정의만 표시하고 제출 데이터나 저장 명령을 만들지 않는다.
export function FormQuestionPreview({ question, required = question.required, hideTitle = false }: { question: FormQuestion; required?: boolean; hideTitle?: boolean }) {
  return <div className="form-question-preview" data-question-id={hideTitle ? undefined : question.id}>{!hideTitle && <p>{question.title}{required && "*"}</p>}{question.description && <small>{question.description}</small>}
    {question.type === "content" ? null : question.type === "download" ? <button type="button" disabled>{question.attachment?.name ?? "No local file"}</button> : question.type === "rating" ? <span aria-label="Five-star rating preview">☆ ☆ ☆ ☆ ☆</span> : question.type === "dropdown" ? <select aria-label={question.title || "Question preview"} disabled><option>Select an option</option>{question.options.map(option => <option key={option.id}>{option.label}</option>)}</select> : question.type === "long" ? <textarea aria-label={question.title || "Question preview"} placeholder="Type your answer here..." readOnly /> : ["single", "multiple"].includes(question.type) ? <div>{question.options.map(option => <label key={option.id}><input type={question.type === "single" ? "radio" : "checkbox"} disabled />{option.label}</label>)}</div> : question.type === "upload" ? <button type="button" disabled>Add a new file</button> : <input aria-label={question.title || "Question preview"} placeholder={question.type === "number" ? "0" : question.type === "date" ? "YYYY-MM-DD" : question.type === "website" ? "https://" : question.type === "phone" ? "Phone number" : "Type your answer here..."} readOnly />}
  </div>;
}
// 기능 : 템플릿·저장 폼의 내용을 같은 표시 구성으로 읽고 Submit을 미리보기로 한정한다.
export function FormDocument({ content, previewRequired = [], editor = false }: { content: FormContent; previewRequired?: string[]; editor?: boolean }) {
  return <div className="form-document-background"><article className="form-document">
    {editor && <div className="form-logo-placeholder">Add An<br />Image</div>}
    <h1>{content.title}</h1><p className="form-description">{content.description}</p>
    <div className="form-contact-fields"><label>First Name <span title="Contact information">ⓘ</span><input placeholder="Jane" readOnly /></label><label>Last Name<input placeholder="Smith" readOnly /></label><label>Email<input placeholder="hello@example.com" readOnly /></label></div>
    {content.questions.map(question => <FormQuestionPreview key={question.id} question={question} required={question.required || previewRequired.includes(question.id)} />)}
    <button className="form-primary form-preview-submit" type="button" disabled title="Preview only; no response is submitted.">Submit</button>
  </article></div>;
}
