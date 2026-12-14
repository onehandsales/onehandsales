import { useLocale } from "@/lib/i18n/use-locale";
import { contractBusinessTypes, contractFileError, selectContractCountry } from "../model/contract-basics";
import type { ContractBasics } from "../model/contract-types";

type Props = {
  draft: ContractBasics;
  onChange(value: (current: ContractBasics) => ContractBasics): void;
  onHint(value: "contract.locationHint" | "contract.companyHint" | "contract.scopeHint"): void;
  onError(value: string): void;
};
const businessLabels = ["contract.businessLlc", "contract.businessCorporation", "contract.businessSole", "contract.businessPartnership"] as const;

// 기능 : 기본 정보와 당사자를 명시적 필드로 입력하고 회사 유형별 필수값을 보존한다.
export function ContractBasicFields({ draft, onChange, onHint }: Props) {
  const { t } = useLocale();

  // 기능 : 입력값 하나만 갱신하며 다른 단계 초안을 보존한다.
  function change<K extends keyof ContractBasics>(key: K, value: ContractBasics[K]) {
    onChange(current => ({ ...current, [key]: value }));
  }

  return <div className="contract-field-grid">
    <label>{t({ key: "contract.country" })}<select name="Contract country" value={draft.country}
      onFocus={() => onHint("contract.locationHint")} onChange={event => onChange(current => selectContractCountry(current, event.target.value))}>
      <option value="">{t({ key: "contract.select" })}</option><option value="US">{t({ key: "contract.us" })}</option>
    </select></label>
    <label>{t({ key: "contract.state" })}<select name="Contract state" value={draft.region} disabled={!draft.country}
      onFocus={() => onHint("contract.locationHint")} onChange={event => change("region", event.target.value)}>
      <option value="">{t({ key: "contract.select" })}</option><option value="CA">{t({ key: "contract.california" })}</option>
    </select></label>
    <label className="contract-toggle"><input type="checkbox" checked={draft.throughCompany}
      onFocus={() => onHint("contract.companyHint")} onChange={event => change("throughCompany", event.target.checked)} />
      {t({ key: "contract.companyToggle" })}</label>
    {draft.throughCompany ? <>
      <label>{t({ key: "contract.company" })}<input name="Contract company name" value={draft.companyName} maxLength={200}
        onChange={event => change("companyName", event.target.value)} /></label>
      <label>{t({ key: "contract.businessType" })}<select name="Contract business type" value={draft.businessType}
        onChange={event => change("businessType", event.target.value)}>
        <option value="">{t({ key: "contract.select" })}</option>
        {contractBusinessTypes.map((name, index) => <option key={name} value={name}>{t({ key: businessLabels[index]! })}</option>)}
      </select></label>
      {draft.businessType !== "sole proprietorship" && <label>{t({ key: "contract.representativeTitle" })}
        <input name="Contract representative title" value={draft.title} maxLength={200} onChange={event => change("title", event.target.value)} />
      </label>}
    </> : <label>{t({ key: "contract.representative" })}<input name="Contract representative name" value={draft.representative}
      maxLength={200} onChange={event => change("representative", event.target.value)} /></label>}
    <label>{t({ key: "contract.clientKind" })}<select name="Contract client type" value={draft.clientKind}
      onChange={event => change("clientKind", event.target.value)}>
      <option value="company">{t({ key: "contract.companyKind" })}</option>
      <option value="individual">{t({ key: "contract.individualKind" })}</option>
    </select></label>
    <label>{t({ key: "contract.partyName" })}<input name="Contract client name" value={draft.clientName} maxLength={200}
      onChange={event => change("clientName", event.target.value)} /></label>
  </div>;
}

// 기능 : 업무 범위와 선택 첨부를 계약 초안에서 함께 관리한다.
export function ContractScopeFields({ draft, onChange, onHint, onError }: Props) {
  const { t } = useLocale();

  // 기능 : 빈 선택이나 잘못된 파일은 유지 중인 첨부를 교체하지 않는다.
  function attach(input: HTMLInputElement) {
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    const error = contractFileError(file);
    onError(error);
    if (!error) onChange(current => ({ ...current, attachment: { id: crypto.randomUUID(), name: file.name, file } }));
  }

  return <div className="contract-scope-fields">
    <label>{t({ key: "contract.scopeText" })}<textarea name="Contract scope of work" value={draft.scopeText} maxLength={4000}
      placeholder={t({ key: "contract.scopePlaceholder" })} onFocus={() => onHint("contract.scopeHint")}
      onChange={event => onChange(current => ({ ...current, scopeText: event.target.value }))} /></label>
    <label className="contract-attach">{t({ key: "contract.attach" })}<input type="file" name="Attach statement of work"
      accept="application/pdf,text/plain,image/png,image/jpeg,image/webp" onChange={event => attach(event.target)} /></label>
    {draft.attachment && <div className="contract-local-file" data-attachment-id={draft.attachment.id}>{draft.attachment.name}
      <button type="button" className="button button--quiet" aria-label={t({ key: "contract.remove" })}
        onClick={() => onChange(current => current.attachment?.id === draft.attachment?.id ? { ...current, attachment: null } : current)}>
        {t({ key: "contract.removeAction" })}
      </button>
    </div>}
  </div>;
}
