import { OneHandBrand } from "@/components/ui/onehand-brand";
import { LanguageSelector } from "@/components/ui/language-selector";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/entry.css";
import type { SetupEntrySource,SetupStep } from "@/features/company-setup";
import { invalidInviteIndexes,setupError,SetupFields,useOnboarding } from "@/features/company-setup";
import { useMockAuth } from "@/features/mock-auth";
import { usePreviewEnvironment } from "@/features/preview";
import "@/styles/company-setup.css";
import type { CompositionEvent,FormEvent,KeyboardEvent,MouseEvent } from "react";
import { Link,Navigate } from "react-router-dom";

// 기능 : 관찰된 사업 설정과 미수록 단계를 구분하고 동일 회사의 최종 저장으로 연결한다.
export function OnboardingPage({ entrySource }: { entrySource: SetupEntrySource }) {
  const { t } = useLocale();
  const { state: preview } = usePreviewEnvironment(); const { store: authStore } = useMockAuth();  const form = useOnboarding(entrySource);
  // 기능 : 현재 방문의 조합 입력만 추적하며 오래된 입력 이벤트는 무시한다.
  function compose(event: CompositionEvent<HTMLFormElement>) { if (form.entry.isCurrent()) form.composing.current = event.type === "compositionstart"; }
  // 기능 : 조합 확정 Enter와 다음 단계 제출을 구분한다.
  function guardComposition(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (event.nativeEvent.isComposing || form.composing.current || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 네이티브 폼 제출을 현재 설문의 검증과 로컬 저장으로 전달한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void form.next(); }
  // 기능 : 이전 방문의 링크 이벤트가 현재 화면을 이탈시키지 않게 한다.
  function guardLink(event: MouseEvent<HTMLAnchorElement>) { if (!form.entry.isCurrent()) event.preventDefault(); }
  if (!preview.session || !form.draft) return <Navigate replace to={"/signup" + (form.returnTo === "/app" ? "" : "?returnTo=" + encodeURIComponent(form.returnTo))} />;
  if (!form.pending && authStore.getAccount(preview.session.id)?.setupComplete) return <Navigate replace to={form.returnTo} state={form.returnState} />;
  const steps = [{ step: 0, key: "setup.stepBusiness" }, { step: 1, key: "setup.stepDetails" }, { step: 3, key: "setup.stepTeam" }, { step: 4, key: "setup.stepPurpose" }] as const;
  const validation = setupError(form.draft, form.step);
  const errorKey = !validation ? "entry.errorRetry" : form.step === 0 ? "setup.errorBusiness" : form.step === 1 ? "setup.errorDetails" : form.step === 3 ? invalidInviteIndexes(form.draft.invites).malformed.length ? "setup.errorEmail" : "setup.errorDuplicate" : "setup.errorPurpose";
  return <div className="setup-layout onehand-setup">
    <header className="entry-header"><Link to="/" onClick={guardLink} aria-label={t({ key: "entry.home" })}><OneHandBrand /></Link><LanguageSelector /></header>
    <main id="main-content" className="setup-main" tabIndex={-1}>
      <aside className="setup-intro"><p className="entry-eyebrow">{t({ key: "setup.eyebrow" })}</p><h2>{t({ key: "setup.intro" })}</h2><p>{t({ key: "setup.description" })}</p>
        <nav className="setup-header" aria-label={t({ key: "setup.progress" })}><ol>{steps.map(({ step, key }, index) => <li key={step} aria-current={form.step === step ? "step" : undefined} className={form.step > step ? "is-complete" : undefined}><span aria-hidden="true">0{index + 1}</span>{t({ key })}</li>)}</ol></nav>
      </aside>
      <div className="setup-inner"><form className={"setup-form setup-step-" + form.step} noValidate aria-busy={form.pending} onSubmit={submit} onCompositionStart={compose} onCompositionEnd={compose} onKeyDown={guardComposition}>
        <fieldset disabled={form.pending}><SetupFields key={form.entry.key + ":" + form.step} isCurrent={form.entry.isCurrent} draft={form.draft} step={form.step} name={preview.session.name} error={form.error} edit={form.edit} />{form.error && <p role="alert" id="setup-error" tabIndex={-1}>{t({ key: errorKey })}</p>}<button className="setup-next" type="submit" disabled={form.pending || (form.step !== 3 && !!validation)}>{t({ key: form.pending ? "common.saving" : form.step === 4 ? "setup.start" : "setup.next" })}</button></fieldset>
        {form.step > 0 && <button className="setup-back" type="button" disabled={form.pending} onClick={() => form.go((form.step - 1) as SetupStep)}>{t({ key: "setup.back" })}</button>}{form.pending && <><span className="sr-only" role="status">{t({ key: "common.saving" })}</span><button className="setup-back setup-cancel" type="button" onClick={() => form.cancel(true)}>{t({ key: "setup.cancelSaving" })}</button></>}
      </form><div className="setup-exit"><Link to="/" onClick={guardLink}>{t({ key: "setup.pause" })}</Link></div></div>
    </main>
  </div>;
}
