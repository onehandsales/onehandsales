import { useLocale } from "@/lib/i18n/use-locale";
import { BadgeDollarSign, Users, Clock3, CircleDollarSign, SquareCheck, FileText, HelpCircle } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import type { SetupDraft, SetupStep } from "../model/company-types";
import { invalidInviteIndexes, purposes } from "../model/company-types";
import { IndustryPicker } from "./industry-picker";
import type { SetupEdit } from "../hooks/use-onboarding";
const purposeKeys = ["setup.purpose0", "setup.purpose1", "setup.purpose2", "setup.purpose3", "setup.purpose4", "setup.purpose5", "setup.purpose6"] as const;
const purposeIcons = [BadgeDollarSign, Users, Clock3, CircleDollarSign, SquareCheck, FileText, HelpCircle];
// 기능 : 현재 원본에서 확인된 사업 설정 질문과 입력을 표시한다.
export function SetupFields({ draft, step, name, error, edit, isCurrent }: { draft: SetupDraft; step: SetupStep; name: string; error: string; edit: (patch: SetupEdit) => void; isCurrent: () => boolean }) {
  const { t } = useLocale();
  const teamFieldId = useId();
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
  if (step === 0) return <><h1 tabIndex={-1}>{t({ key: "setup.welcome", values: { name: greetingName } })}</h1><p className="setup-subtitle">{t({ key: "setup.sub" })}</p><IndustryPicker isCurrent={isCurrent} value={draft.industry} onChange={industry => edit({ industry })} />{draft.industry && <><div className="setup-field"><label htmlFor="business-name">{t({ key: "setup.name" })}</label><input id="business-name" value={draft.name} placeholder={t({ key: "setup.namePlaceholder" })} maxLength={120} onChange={event => edit({ name: event.target.value })} /></div><div className="setup-field"><label htmlFor="business-country">{t({ key: "setup.country" })}</label><select id="business-country" value={draft.country} onChange={event => edit({ country: event.target.value })}><option value="Malaysia">{t({ key: "setup.malaysia" })}</option></select><small>{t({ key: "setup.countryHint" })}</small></div></>}</>;
  if (step === 1) return <><h1 tabIndex={-1}>{t({ key: "setup.details" })}</h1><div className="setup-field"><label htmlFor="business-type">{t({ key: "setup.type" })}</label><select id="business-type" value={draft.businessType} onChange={event => edit({ businessType: event.target.value })}><option value="">{t({ key: "setup.select" })}</option><option value="Registered / Incorporated Business">{t({ key: "setup.registered" })}</option><option value="Unregistered Business">{t({ key: "setup.unregistered" })}</option></select></div><div className="setup-field"><label htmlFor="business-currency">{t({ key: "setup.currency" })}</label><select id="business-currency" value={draft.currency} onChange={event => edit({ currency: event.target.value })}><option>MYR</option></select></div><div className="setup-field"><label htmlFor="business-revenue">{t({ key: "setup.revenue" })}</label><select id="business-revenue" value={draft.revenue} onChange={event => edit({ revenue: event.target.value })}><option value="">{t({ key: "setup.select" })}</option><option>RM0 - RM50,000</option></select></div></>;
  if (step === 3) return <><h1 tabIndex={-1}>{t({ key: "setup.team" })}</h1><p className="setup-subtitle">{t({ key: "setup.teamSub" })}</p><div className="setup-invites">{draft.invites.map((email, index) => <div className="setup-field" key={index}><label htmlFor={teamFieldId + "-" + index}>{t({ key: "setup.teamEmail", values: { count: index + 1 } })}</label><input id={teamFieldId + "-" + index} type="email" aria-invalid={!!error && invalidIndexes.includes(index) || undefined} aria-describedby={error && invalidIndexes.includes(index) ? "setup-error" : undefined} placeholder={t({ key: "entry.email" })} autoComplete="off" value={email} maxLength={256} onChange={event => editInvite(index, event.target.value)} /></div>)}</div></>;
  return <><h1 tabIndex={-1}>{t({ key: "setup.purpose" })}</h1><p className="setup-subtitle">{t({ key: "setup.purposeSub" })}</p><div className="setup-purposes">{purposes.map((purpose, index) => { const Icon = purposeIcons[index] ?? HelpCircle; return <label key={purpose}><input type="checkbox" checked={draft.purposes.includes(purpose)} onChange={event => editPurpose(purpose, event.target.checked)} /><Icon size={18} aria-hidden="true" /><span>{t({ key: purposeKeys[index] ?? "setup.purpose6" })}</span></label>; })}</div></>;
}
