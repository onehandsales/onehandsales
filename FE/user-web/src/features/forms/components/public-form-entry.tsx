import { Button } from "@/components/ui/button";
import { useLocale } from "@/lib/i18n/use-locale";
import { formDeliveryIssue } from "../model/form-copy";
import { usePublicExperience } from "@/features/public-web";
import { CheckCircle2 } from "lucide-react";
import { useRef,useState } from "react";
import { useLocation,useNavigate } from "react-router-dom";
import { useFormAppearance } from "../hooks/use-form-appearance";
import { useFormResponse } from "../hooks/use-form-response";
import type { PublicForm } from "../model/form-types";
import { FormAnswerInput } from "./form-answer-input";
import { FormLogo } from "./form-logo";
// 기능 : 공개 연락처·질문·검증·완료 표시를 게시 snapshot 하나로 조합한다.
export function PublicFormEntry({ form, hideHeader, shareId, onReload, canUse, ready }: { form: PublicForm; hideHeader: boolean; shareId: string | null; onReload: () => void; canUse:()=>boolean; ready:()=>boolean }) {
  const { t, locale } = useLocale();
  const entry = useFormResponse(form, shareId, canUse, ready); const settings = entry.snapshot.settings; const appearance = useFormAppearance(hideHeader ? { ...settings, background: null, coverPreset: false } : settings, 230); const [signupEmail, setSignupEmail] = useState<string | null>(null);
  const signupLatest=useRef<string|null>(null); const signupLocked=useRef(false); const location = useLocation(); const navigate = useNavigate(); const publicExperience = usePublicExperience(); const [signupError, setSignupError] = useState(false);
  // 기능 : 완료 화면의 가입 의도만 기존 목 가입 경계에 전달하고 응답을 다시 제출하지 않는다.
  function continueSignup() { if (!entry.current() || !entry.saved || signupLocked.current || entry.composition.blocked()) return; const email = (signupLatest.current ?? entry.draft.email).trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) { setSignupError(true); document.getElementById("form-signup-email")?.focus(); return; } signupLocked.current=true; const publicIntentId = publicExperience.restore({ source: "form-response", sourcePath: location.pathname, returnTo: location.pathname + location.search + location.hash, returnState:{...location.state,formSubmissionIntent:entry.submissionIntent}, email }); void navigate("/signup", { state: { publicIntentId } }); }
  // 기능 : 자동 입력 확정과 IME 조합을 제출 동작에서 보호한다.
  function preventCompositionSubmit(event: React.KeyboardEvent<HTMLFormElement>) {
    if (event.key !== "Enter" || !(entry.composition.blocked() || event.nativeEvent.isComposing || event.nativeEvent.keyCode === 229)) return;
    entry.composition.confirm();
    event.preventDefault();
  }
  // 기능 : 흐름의 기존 유효성 결과를 선택한 화면 언어로 표시한다.
  function issue(error: string) { return locale === "en" ? error : t({ key: formDeliveryIssue(error) }); }
  return <div ref={entry.status} tabIndex={-1} className="form-document-background form-styled-document" style={appearance} data-public-form-id={form.id}>
    {entry.saved ? <article className="form-document form-response-success" data-receipt-id={entry.saved.id}>
      <CheckCircle2 size={40} aria-hidden="true" />
      <h1>{t({ key: "formDelivery.thanks" })}</h1><p>{t({ key: "formDelivery.submitted" })}</p>
      <Button variant="secondary" onClick={entry.startAnother}>{t({ key: "formDelivery.another" })}</Button>
      <div className="form-signup-prompt">
        <h2>{t({ key: "formDelivery.signupTitle" })}</h2>
        <form noValidate onSubmit={event => { event.preventDefault(); continueSignup(); }} onCompositionStart={entry.composition.start}
          onCompositionEnd={entry.composition.end} onKeyDown={preventCompositionSubmit}>
          <label className="sr-only" htmlFor="form-signup-email">{t({ key: "formDelivery.signupEmail" })}</label>
          <input id="form-signup-email" type="email" aria-invalid={signupError} aria-describedby={signupError ? "form-signup-error" : undefined}
            placeholder={entry.draft.email || "hello@example.com"} value={signupEmail ?? entry.draft.email}
            onChange={event => { if (!entry.current() || signupLocked.current) return; signupLatest.current = event.target.value; setSignupEmail(event.target.value); setSignupError(false); }} />
          <Button type="submit" className="form-primary">{t({ key: "formDelivery.signupContinue" })}</Button>
          {signupError && <p id="form-signup-error" role="alert">{t({ key: "formDelivery.errorEmail" })}</p>}
        </form>
      </div>
    </article> : <form className="form-document form-public-entry" noValidate onSubmit={event => { event.preventDefault(); void entry.submit(); }}
      onCompositionStart={entry.composition.start} onCompositionEnd={entry.composition.end} onKeyDown={preventCompositionSubmit}>
      <fieldset disabled={entry.blocked}>
        {!hideHeader && <header className="form-public-intro">
          <FormLogo settings={settings} /><h1>{entry.snapshot.content.title}</h1>
          {entry.snapshot.content.description && <p className="form-description">{entry.snapshot.content.description}</p>}
        </header>}
        <h2 className="form-public-section-title">{t({ key: "formDelivery.contactHeading" })}</h2>
        <div className="form-contact-fields">
          {([{ key: "firstName", label: "formEditor.first", placeholder: "Jane" }, { key: "lastName", label: "formEditor.last", placeholder: "Smith" },
            { key: "email", label: "formEditor.email", placeholder: "hello@example.com" }] as const).map(field => <div key={field.key}>
            <label htmlFor={`answer-${field.key}`}>{t({ key: field.label })}<span aria-hidden="true"> *</span></label>
            <input id={`answer-${field.key}`} name={field.key} type={field.key === "email" ? "email" : "text"}
              autoComplete={field.key === "email" ? "email" : field.key === "firstName" ? "given-name" : "family-name"}
              aria-required="true" aria-invalid={!!entry.errors[field.key]} aria-describedby={entry.errors[field.key] ? `error-${field.key}` : undefined}
              placeholder={field.placeholder} value={entry.draft[field.key]} onChange={event => entry.change({ [field.key]: event.target.value })} />
            {entry.errors[field.key] && <span className="form-answer-error" id={`error-${field.key}`}>{issue(entry.errors[field.key] ?? "")}</span>}
          </div>)}
        </div>
        {entry.snapshot.content.questions.map(question => <FormAnswerInput key={`${question.id}:${entry.generation}`}
          canUse={() => entry.current() && !entry.isBusy() && !entry.committed && entry.checked}
          onFileError={error => entry.fileIssue(question.id, error)} question={question} value={entry.draft.answers[question.id]}
          error={entry.errors[question.id]} onChange={value => entry.answer(question.id, value)} />)}
        {settings.captcha && <label className="form-captcha-preview">
          <input id="answer-captcha" aria-invalid={!!entry.errors.captcha} aria-describedby={entry.errors.captcha ? "error-captcha" : undefined}
            type="checkbox" checked={entry.draft.captcha} onChange={event => entry.change({ captcha: event.target.checked })} />
          {t({ key: "formDelivery.captcha" })}
          {entry.errors.captcha && <span id="error-captcha" className="form-answer-error">{issue(entry.errors.captcha)}</span>}
        </label>}
        <Button className="form-primary form-preview-submit" type="submit" pending={entry.pending}
          pendingLabel={{ key: "formDelivery.submitPending" }}>{t({ key: "formEditor.submit" })}</Button>
      </fieldset>
      {Object.keys(entry.errors).length > 0 && <p role="alert" className="form-submit-error">{entry.errors.form ? issue(entry.errors.form) : t({ key: "formDelivery.fixErrors" })}</p>}
      {entry.error && !entry.lookupError && <p role="alert" className="form-submit-error">{issue(entry.error)}</p>}
      {entry.lookupError && <div role="alert" className="form-submit-error">
        <p>{issue(entry.lookupError)}</p>
        <Button variant="secondary" disabled={entry.pending} onClick={() => void entry.lookup()}>{t({ key: "formDelivery.retryReceipt" })}</Button>
      </div>}
      {form.published.version !== entry.snapshot.version && !entry.committed && <div role="alert" className="form-submit-error">
        <p>{t({ key: "formDelivery.newVersion" })}</p>
        <Button variant="secondary" disabled={!ready() || entry.pending} onClick={onReload}>{t({ key: "formDelivery.reloadVersion" })}</Button>
      </div>}
      <Button variant="quiet" className="form-cancel-response" disabled={entry.committed || !entry.checked} onClick={entry.cancel}>
        {t({ key: entry.pending ? "formDelivery.cancelSubmission" : "formDelivery.clearAnswers" })}
      </Button>
    </form>}
  </div>;
}
