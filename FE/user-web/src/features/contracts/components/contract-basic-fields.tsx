import { contractBusinessTypes, contractFileError, selectContractCountry } from "../model/contract-basics";
import type { ContractBasics } from "../model/contract-types";
type Props = { draft: ContractBasics; onChange(value: (current: ContractBasics) => ContractBasics): void; onHint(value: string): void; onError(value: string): void };
export const contractLocationHint = "Select your location by clicking the bold text. Each country and state / province has different laws regarding work.";
const companyHint = "If you do business through a legal entity, such as an LLC or C Corp (e.g., Smith LLC.), then enter it here. If you don't or are not sure, leave this section unchecked.";
export const contractScopeHint = 'Refer to yourself as the "Designer" and your client as the "Client". The clearer you define your work, the better. Spell out what you’ll do, including deliverables and dates. If necessary, you can attach a more detailed Statement of Work.';

// 기능 : 기본 정보의 문장형 입력과 회사 형태별 직함을 같은 초안에 연결한다.
export function ContractBasicFields({ draft, onChange, onHint }: Props) {
  // 기능 : 입력값 하나만 갱신하며 다른 단계 초안을 보존한다.
  function change<K extends keyof ContractBasics>(key: K, value: ContractBasics[K]) { onChange(current => ({ ...current, [key]: value })); }
  return <div className="contract-sentences">
    <p onFocus={() => onHint(contractLocationHint)}>I am <strong>a contractor</strong> and I'm in <select aria-label="Contract country" value={draft.country} onChange={event => onChange(current => selectContractCountry(current, event.target.value))}><option value="">Select…</option><option value="US">the United States</option></select> in <select aria-label="Contract state" value={draft.region} disabled={!draft.country} onChange={event => change("region", event.target.value)}><option value="">Select…</option><option value="CA">California</option></select>.</p>
    <div onFocus={() => onHint(companyHint)}>
      <label className="contract-company-toggle"><input type="checkbox" aria-label="I work through a company" checked={draft.throughCompany} onChange={event => change("throughCompany", event.target.checked)} /> I work through a company (e.g., Smith Corp).</label>
      {draft.throughCompany ? <><p>My company's name is <input aria-label="Contract company name" value={draft.companyName} maxLength={200} onChange={event => change("companyName", event.target.value)} />, a <select aria-label="Contract business type" value={draft.businessType} onChange={event => change("businessType", event.target.value)}><option value="">Select…</option>{contractBusinessTypes.map(name => <option key={name}>{name}</option>)}</select>.</p>{draft.businessType !== "sole proprietorship" && <p>My title at my company is <input aria-label="Contract representative title" placeholder="Owner" value={draft.title} maxLength={200} onChange={event => change("title", event.target.value)} />.</p>}</> : <p>My name is <input aria-label="Contract representative name" value={draft.representative} maxLength={200} onChange={event => change("representative", event.target.value)} />.</p>}
    </div>
    <p>My Client is a <select aria-label="Contract client type" value={draft.clientKind} onChange={event => change("clientKind", event.target.value)}><option value="company">company</option><option value="individual">individual</option></select> named <input aria-label="Contract client name" value={draft.clientName} maxLength={200} onChange={event => change("clientName", event.target.value)} />.</p>
  </div>;
}
// 기능 : 업무 범위와 선택 첨부를 로컬 초안으로 보관하고 실제 업로드와 구분한다.
export function ContractScopeFields({ draft, onChange, onHint, onError }: Props) {
  return <div className="contract-scope-fields"><label>What am I, the "Designer", being hired to do?<textarea aria-label="Contract scope of work" placeholder="The Designer will assist the Client to develop a company logo, brand and product messaging for marketing purposes." value={draft.scopeText} maxLength={4000} onFocus={() => onHint(contractScopeHint)} onChange={event => onChange(current => ({ ...current, scopeText: event.target.value }))} /></label>
    <label className="contract-attach"><strong>OPTIONAL</strong><span>Click to attach an additional statement of work file</span><input type="file" aria-label="Attach statement of work" accept="application/pdf,text/plain,image/png,image/jpeg,image/webp" onChange={event => { const file = event.target.files?.[0]; event.target.value = ""; if (!file) return; const error = contractFileError(file); onError(error); if (!error) onChange(current => ({ ...current, attachment: { id: crypto.randomUUID(), name: file.name, file } })); }} /></label>
    {draft.attachment && <div className="contract-local-file" data-attachment-id={draft.attachment.id}>{draft.attachment.name} · Local file only <button type="button" aria-label="Remove statement of work" onClick={() => onChange(current => current.attachment?.id === draft.attachment?.id ? { ...current, attachment: null } : current)}>Remove</button></div>}
  </div>;
}
