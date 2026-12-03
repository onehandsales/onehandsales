import { Link, Navigate } from "react-router-dom";
import type { CompositionEvent, FormEvent, KeyboardEvent, MouseEvent, ChangeEvent } from "react";
import { usePreviewEnvironment } from "@/features/preview";
import { useMockAuth, AuthIntentSummary } from "@/features/mock-auth";
import { useCompanySetup, setupError, useOnboarding, SetupFields } from "@/features/company-setup";
import type { CompanyScenario, SetupStep, SetupEntrySource } from "@/features/company-setup";
import "@/styles/company-setup.css";

// 기능 : 관찰된 사업 설정과 미수록 단계를 구분하고 동일 회사의 최종 저장으로 연결한다.
export function OnboardingPage({ entrySource }: { entrySource: SetupEntrySource }) {
  const { state: preview, runtime } = usePreviewEnvironment(); const { state: auth, store: authStore } = useMockAuth(); const { store, state } = useCompanySetup(); const form = useOnboarding(entrySource);
  // 기능 : 현재 방문의 조합 입력만 추적하며 오래된 입력 이벤트는 무시한다.
  function compose(event: CompositionEvent<HTMLFormElement>) { if (form.entry.isCurrent()) form.composing.current = event.type === "compositionstart"; }
  // 기능 : 조합 확정 Enter와 다음 단계 제출을 구분한다.
  function guardComposition(event: KeyboardEvent<HTMLFormElement>) { if (event.key === "Enter" && (event.nativeEvent.isComposing || form.composing.current || event.keyCode === 229)) event.preventDefault(); }
  // 기능 : 네이티브 폼 제출을 현재 설문의 검증과 로컬 저장으로 전달한다.
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void form.next(); }
  // 기능 : 이전 방문의 링크 이벤트가 현재 화면을 이탈시키지 않게 한다.
  function guardLink(event: MouseEvent<HTMLAnchorElement>) { if (!form.entry.isCurrent()) event.preventDefault(); }
  // 기능 : 현재 방문에서만 로컬 세션을 종료하며 다른 사용자의 새 세션은 보존한다.
  function endSession() { if (!form.entry.isCurrent()) return; form.cancel(); runtime.setSession(null); }
  // 기능 : 현재 설문의 명시적 테스트 시나리오 선택만 반영한다.
  function changeScenario(event: ChangeEvent<HTMLSelectElement>) { if (form.entry.isCurrent()) store.setScenario(event.target.value as CompanyScenario); }
  if (!preview.session || !form.draft) return <Navigate replace to={"/signup" + (form.returnTo === "/app" ? "" : "?returnTo=" + encodeURIComponent(form.returnTo))} />;
  if (!form.pending && authStore.getAccount(preview.session.id)?.setupComplete) return <Navigate replace to={form.returnTo} state={form.returnState} />;
  return <div className="setup-layout"><a className="skip-link" href="#main-content">Skip to content</a><main id="main-content" className="setup-main" tabIndex={-1}><div className="setup-inner"><header className="setup-header"><Link to="/" onClick={guardLink} aria-label="Bonsai home"><img src="/bonsai-auth/logo.png" alt="bonsai" width="152" height="30" /></Link><ol aria-label="Setup progress">{[0, 1, 2, 3, 4].map(step => <li key={step} aria-current={form.step === step ? "step" : undefined}><span className="sr-only">Step {step + 1}{step === 2 ? " · not recorded" : ""}</span></li>)}</ol></header>
    <form className={"setup-form setup-step-" + form.step} noValidate aria-busy={form.pending} onSubmit={submit} onCompositionStart={compose} onCompositionEnd={compose} onKeyDown={guardComposition}>
      <fieldset disabled={form.pending}><SetupFields key={form.entry.key + ":" + form.step} isCurrent={form.entry.isCurrent} draft={form.draft} step={form.step} name={preview.session.name} error={form.error} edit={form.edit} />{form.error && <p role="alert" id="setup-error" tabIndex={-1}>{form.error}</p>}<button className="setup-next" type="submit" disabled={form.pending || (form.step !== 3 && !!setupError(form.draft, form.step))}>{form.step === 2 ? "Continue to team" : "Next"}</button></fieldset>
      {form.step > 0 && <button className="setup-back" type="button" disabled={form.pending} onClick={() => form.go((form.step - 1) as SetupStep)}>Back</button>}{form.pending && <><span className="sr-only" role="status">Saving locally…</span><button className="setup-back setup-cancel" type="button" onClick={() => form.cancel(true)}>Cancel saving</button></>}
    </form>
    <div className="setup-local"><p>Local preview · sample details only. {form.step === 3 ? "Emails are saved as draft suggestions. No invitation is sent; empty fields may be skipped in this mock." : "Only recorded options are available. Missing questions and choices remain unconfirmed."}</p><AuthIntentSummary intent={auth.handoff?.intent} /><Link to="/" onClick={guardLink}>Pause setup and return to landing</Link><button type="button" onClick={endSession}>End local session</button><details><summary>Local setup scenarios</summary><label>Setup scenario<select value={state.scenario} onChange={changeScenario}><option value="normal">Normal</option><option value="slow">Slow local response</option><option value="fail-once">Fail once, then retry</option></select></label></details></div>
  </div></main><aside className="setup-aside"><div><img className="setup-person" src="/bonsai-auth/setup-person.png" alt="Business owner working beside plants" width="371" height="443" /><h2>Trusted by 500,000+<br /><span>Business Owners</span></h2><img className="setup-ratings" src="/bonsai-auth/setup-ratings.png" alt="Historical source badges: G2 top software and app rating 4.7" width="371" height="36" /></div></aside></div>;
}
