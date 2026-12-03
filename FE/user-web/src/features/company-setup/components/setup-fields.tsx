import { BadgeDollarSign, Users, Clock3, CircleDollarSign, SquareCheck, FileText, HelpCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import type { SetupDraft, SetupStep } from "../model/company-types";
import { invalidInviteIndexes, purposes } from "../model/company-types";
import { IndustryPicker } from "./industry-picker";
import type { SetupEdit } from "../hooks/use-onboarding";
const purposeIcons = [BadgeDollarSign, Users, Clock3, CircleDollarSign, SquareCheck, FileText, HelpCircle];
// 기능 : 현재 원본 단계의 질문만 표시하며 누락된 세 번째 설문을 명시한다.
export function SetupFields({ draft, step, name, error, edit, isCurrent }: { draft: SetupDraft; step: SetupStep; name: string; error: string; edit: (patch: SetupEdit) => void; isCurrent: () => boolean }) {
  const previousIndustry = useRef(draft.industry);
  // 기능 : 업종 확정으로 드러난 회사명 입력에 원본의 다음 입력 초점을 연결한다.
  useEffect(function focusBusinessName() {
    const active = document.activeElement;
    if (isCurrent() && step === 0 && draft.industry && previousIndustry.current !== draft.industry && (active === document.body || active?.closest(".setup-picker"))) document.getElementById("business-name")?.focus();
    previousIndustry.current = draft.industry;
  }, [draft.industry, step, isCurrent]);
  // 기능 : 렌더 전 연속 이메일 편집을 최신 세 칸의 값에 합친다.
  function editInvite(index: number, email: string) { edit(latest => ({ invites: latest.invites.map((value, i) => i === index ? email : value) })); }
  // 기능 : 렌더 전 연속 목적 선택도 최신 집합에 반영하여 누락과 중복을 막는다.
  function editPurpose(purpose: string, checked: boolean) { edit(latest => ({ purposes: checked ? [...new Set([...latest.purposes, purpose])] : latest.purposes.filter(value => value !== purpose) })); }
  const invalidInvites = invalidInviteIndexes(draft.invites);
  const invalidIndexes = invalidInvites.malformed.length ? invalidInvites.malformed : invalidInvites.duplicate;
  // 이유 : Joe Doe → Welcome, Joe 관찰을 반영한 표시 전용 목 규칙이며 계정의 전체 이름은 바꾸지 않는다.
  const greetingName = name.trim().split(/\s+/u)[0] ?? name;
  if (step === 0) return <><h1 tabIndex={-1}>Welcome, {greetingName}.</h1><p className="setup-subtitle">Tell us about your business so we can tailor the product to your needs.</p><IndustryPicker isCurrent={isCurrent} value={draft.industry} onChange={industry => edit({ industry })} />{draft.industry && <><div className="setup-field"><label htmlFor="business-name">What is your business called?</label><input id="business-name" value={draft.name} placeholder="Type your business name here" maxLength={120} onChange={event => edit({ name: event.target.value })} /></div><div className="setup-field"><label htmlFor="business-country">Where is your business based?</label><select id="business-country" value={draft.country} onChange={event => edit({ country: event.target.value })}><option>Malaysia</option></select><small>This should be where your business legally operates.</small></div></>}</>;
  if (step === 1) return <><h1 className="sr-only" tabIndex={-1}>Business details</h1><div className="setup-field"><label htmlFor="business-type">What type of business do you have?</label><select id="business-type" value={draft.businessType} onChange={event => edit({ businessType: event.target.value })}><option value="">Select an option</option><option>Registered / Incorporated Business</option><option>Unregistered Business</option></select></div><div className="setup-field"><label htmlFor="business-currency">Which currency do you bill your clients in?</label><select id="business-currency" value={draft.currency} onChange={event => edit({ currency: event.target.value })}><option>MYR</option></select></div><div className="setup-field"><label htmlFor="business-revenue">What is your estimated yearly revenue?</label><select id="business-revenue" value={draft.revenue} onChange={event => edit({ revenue: event.target.value })}><option value="">Select an option</option><option>RM0 - RM50,000</option></select></div></>;
  if (step === 2) return <section className="setup-missing"><h1 tabIndex={-1}>One setup step is not recorded</h1><p>The source contains five progress markers, but no questions for the third step. No answer is collected here.</p><p>Continue to the recorded team step. Your existing answers are preserved.</p></section>;
  if (step === 3) return <><h1 tabIndex={-1}>Get started with your team</h1><p className="setup-subtitle">Invite your teammates and start working together in Bonsai.</p><div className="setup-invites">{draft.invites.map((email, index) => <input key={index} type="email" aria-invalid={!!error && invalidIndexes.includes(index) || undefined} aria-describedby={error && invalidIndexes.includes(index) ? "setup-error" : undefined} aria-label={"Teammate email " + (index + 1)} placeholder="Email" autoComplete="off" value={email} maxLength={256} onChange={event => editInvite(index, event.target.value)} />)}</div></>;
  return <><h1 tabIndex={-1}>How can Bonsai help your business?</h1><p className="setup-subtitle">Select all that apply:</p><div className="setup-purposes">{purposes.map((purpose, index) => { const Icon = purposeIcons[index] ?? HelpCircle; return <label key={purpose}><input type="checkbox" checked={draft.purposes.includes(purpose)} onChange={event => editPurpose(purpose, event.target.checked)} /><Icon size={18} aria-hidden="true" /><span>{purpose}</span></label>; })}</div></>;
}
