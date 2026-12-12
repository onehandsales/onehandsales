import { useLocale } from "@/lib/i18n/use-locale";
import { Crown, ChevronDown } from "lucide-react";
import { BrandLogoPicker } from "./brand-logo-picker";
import { HeaderSelect } from "./header-select";
import type { BrandDraft, BrandOptionMessage, HeaderPreset } from "../model/branding-types";
// 기능 : 관찰된 브랜드 입력과 미수록 옵션을 구분하고 사용자 선택을 초안 소유자에게 전달한다.
export function BrandFields({ draft, disabled, onLogo, onBusy, onStart, onHeader, onUnavailable }: { draft: BrandDraft; disabled: boolean; onLogo: (logo: File | null) => void; onBusy: (busy: boolean) => void; onStart: () => void; onHeader: (header: HeaderPreset) => void; onUnavailable: (name: BrandOptionMessage) => void }) {
  const { t } = useLocale();
  return <div className="brand-fields"><section className="workspace-settings-section"><h3>{t({ key: "company.brandDefaults" })}</h3><BrandLogoPicker file={draft.logo} disabled={disabled} onChange={onLogo} onBusy={onBusy} onStart={onStart} />
    <button type="button" className="brand-select-look brand-logo-size" aria-label={t({ key: "company.logoSizeName" })} disabled={disabled} onClick={() => onUnavailable("company.logoSize")}>{t({ key: "company.logoSizeValue" })}<ChevronDown size={16} aria-hidden="true" /></button>
    <HeaderSelect value={draft.defaults.header} disabled={disabled} onChange={onHeader} onUnavailable={onUnavailable} />
    </section><section className="workspace-settings-section"><h3>{t({ key: "company.brandOther" })}</h3><div className="brand-field"><h4>{t({ key: "company.font" })} <Crown size={15} aria-hidden="true" /></h4><p>{t({ key: "company.fontHint" })}</p><button type="button" className="brand-select-look is-unrecorded" aria-label={t({ key: "company.fontChoiceName" })} disabled={disabled} onClick={() => onUnavailable("company.font")}>{t({ key: "company.fontChoice" })}<ChevronDown size={16} aria-hidden="true" /></button></div>
    <div className="brand-field"><h4>{t({ key: "company.color" })} <Crown size={15} aria-hidden="true" /></h4><p>{t({ key: "company.colorHint" })}</p><button type="button" className="brand-color" aria-label={t({ key: "company.colorName", values: { color: draft.defaults.color } })} disabled={disabled} onClick={() => onUnavailable("company.color")}><span />{draft.defaults.color}</button></div>
    <fieldset className="brand-white-label" disabled={disabled}><legend>{t({ key: "company.label" })}</legend><p>{t({ key: "company.labelHint" })}</p><label><input type="radio" name="white-label" checked readOnly />{t({ key: "company.labelShow" })}</label>{(["company.labelOwn", "company.labelNone"] as const).map(name => <label key={name}><input type="radio" name="white-label" checked={false} onChange={() => onUnavailable(name)} />{t({ key: name })}<Crown size={15} aria-hidden="true" /></label>)}</fieldset></section>
  </div>;
}
