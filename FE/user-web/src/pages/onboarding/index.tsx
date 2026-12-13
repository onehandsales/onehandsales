import { Button } from "@/components/ui/button";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { LanguageSelector } from "@/components/ui/language-selector";
import { Check } from "lucide-react";
import { useLocale } from "@/lib/i18n/use-locale";
import "@/styles/entry.css";
import type { SetupEntrySource,SetupStep } from "@/features/company-setup";
import { invalidInviteIndexes,setupError,SetupFields,useOnboarding } from "@/features/company-setup";
import { useMockAuth } from "@/features/mock-auth";
import { usePreviewEnvironment } from "@/features/preview";
import "@/styles/company-setup.css";
import type { CompositionEvent,FormEvent,KeyboardEvent,MouseEvent } from "react";
import { Link,Navigate } from "react-router-dom";

const steps = [
  { step: 0, key: "setup.stepBusiness" },
  { step: 1, key: "setup.stepDetails" },
  { step: 3, key: "setup.stepTeam" },
  { step: 4, key: "setup.stepPurpose" },
] as const;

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
  const stepNumber = steps.findIndex(step => step.step === form.step) + 1;
  const progressText = t({ key: "setup.progressStep", values: { current: stepNumber, total: steps.length } });
  const validation = setupError(form.draft, form.step);
  const errorKey = !validation ? "entry.errorRetry" : form.step === 0 ? "setup.errorBusiness" : form.step === 1 ? "setup.errorDetails" : form.step === 3 ? invalidInviteIndexes(form.draft.invites).malformed.length ? "setup.errorEmail" : "setup.errorDuplicate" : "setup.errorPurpose";
  const disabled = form.pending || (form.step !== 3 && Boolean(validation));
  const action = form.step === 4 ? "setup.start" : form.step === 3 && form.draft.invites.every(email => !email.trim()) ? "setup.skipTeam" : "setup.next";

  // 기능 : 실제 앞 단계만 열고 초기화 없이 같은 설정 초안으로 돌아간다.
  function back() { form.go((form.step - 1) as SetupStep); }

  // 기능 : 저장을 취소하고 응답이나 단계는 현재 문서에 보존한다.
  function cancelSave() { form.cancel(true); }

  return <div className="setup-layout onehand-setup">
    <header className="entry-header"><Link to="/" onClick={guardLink} aria-label={t({ key: "entry.home" })}><OneHandBrand /></Link><LanguageSelector /></header>
    <main id="main-content" className="setup-main" tabIndex={-1}>
      <aside className="setup-intro" aria-labelledby="setup-progress-title">
        <h2 id="setup-progress-title">{t({ key: "setup.progress" })}</h2>
        <p className="setup-progress-label">{progressText}</p>
        <progress className="setup-progress" max={steps.length} value={stepNumber} aria-label={t({ key: "setup.progress" })} aria-valuetext={progressText} />
        <nav className="setup-header" aria-label={t({ key: "setup.progress" })}>
          <ol>{steps.map(({ step, key }) => <li key={step}
            aria-current={form.step === step ? "step" : undefined} className={form.step > step ? "is-complete" : undefined}>
            {form.step > step && <Check size={16} aria-hidden="true" />}{t({ key })}
          </li>)}</ol>
        </nav>
      </aside>
      <div className="setup-inner">
        <form className={"setup-form setup-step-" + form.step} noValidate aria-busy={form.pending} onSubmit={submit} onCompositionStart={compose} onCompositionEnd={compose} onKeyDown={guardComposition}>
          <fieldset disabled={form.pending}>
            <SetupFields key={form.entry.key + ":" + form.step} isCurrent={form.entry.isCurrent} draft={form.draft} step={form.step} name={preview.session.name} error={form.error} edit={form.edit} />
          </fieldset>
          {form.error && <p role="alert" id="setup-error" tabIndex={-1}>{t({ key: errorKey })}</p>}
          {!form.error && disabled && !form.pending && <p id="setup-required" className="setup-required">{t({ key: errorKey })}</p>}
          <div className="setup-actions">
            {form.step > 0 && <Button className="setup-back" variant="quiet" disabled={form.pending} onClick={back}>{t({ key: "setup.back" })}</Button>}
            <Button className="setup-next" type="submit" pending={form.pending} pendingLabel={{ key: "common.saving" }}
              disabled={disabled} aria-describedby={disabled && !form.error && !form.pending ? "setup-required" : undefined}>{t({ key: action })}</Button>
          </div>
          {form.pending && <><span className="sr-only" role="status">{t({ key: "common.saving" })}</span><Button variant="quiet" className="setup-back setup-cancel" onClick={cancelSave}>{t({ key: "setup.cancelSaving" })}</Button></>}
        </form>
        <div className="setup-exit"><Link to="/" onClick={guardLink}>{t({ key: "setup.pause" })}</Link></div>
      </div>
    </main>
  </div>;
}
