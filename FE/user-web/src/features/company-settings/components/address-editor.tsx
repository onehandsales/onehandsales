import { companyCountryCopy } from "../model/settings-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useId, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { companyCountries, companyCurrencies, countryCode, emptyAddress } from "../model/settings-types";
import type { CompanyAddress } from "../model/settings-types";
import { useCompanyEntry } from "../hooks/use-company-entry";
type AddressValue = { address: CompanyAddress | null; country: string; currency: string };
// 기능 : 주소 하위 초안을 별도로 편집하고 Save Address에서만 부모 회사 초안에 전달한다.
export function AddressEditor({ value, disabled, onSave, onEditing, fullCountry = false }: { value: AddressValue; disabled: boolean; onSave: (value: AddressValue) => void; onEditing?: (open: boolean) => void; fullCountry?: boolean }) {
  const { t } = useLocale();
  const entry = useCompanyEntry(); const root = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false); const [local, setLocal] = useState({ address: value.address ?? { ...emptyAddress }, country: value.country, currency: value.currency }); const first = useRef<HTMLInputElement>(null); const trigger = useRef<HTMLButtonElement>(null); const id = useId(); const composing = useRef(false);
  const [parentSelection, setParentSelection] = useState({ country: value.country, currency: value.currency });
  const restoreTrigger = useRef(false);
  // 부모에서 바뀐 선택만 동기화해 주소·통화 초안을 보존하고 즉시 저장에서도 오래된 선택을 전달하지 않는다.
  if (parentSelection.country !== value.country || parentSelection.currency !== value.currency) {
    setParentSelection({ country: value.country, currency: value.currency });
    setLocal({ ...local, country: parentSelection.country !== value.country ? value.country : local.country, currency: parentSelection.currency !== value.currency ? value.currency : local.currency });
  }
  // 기능 : 전체 취소·재조회로 편집기가 사라져도 부모의 주소 편집 잠금을 해제한다.
  useEffect(function releaseEditingState() {
    // 기능 : 주소 편집기의 수명이 끝나면 부모 저장을 다시 허용한다.
    return function endEditing() { onEditing?.(false); };
  }, [onEditing]);
  // 기능 : 주소 확장 시 첫 입력으로 초점을 이동한다.
  useEffect(function focusAddress() { if (!entry.isCurrent()) return; if (open) first.current?.focus(); else if (restoreTrigger.current) { restoreTrigger.current = false; if (document.activeElement === document.body || root.current?.contains(document.activeElement)) trigger.current?.focus(); } }, [open, entry]);
  // 기능 : 주소 하위 변경만 취소하거나 적용한 뒤 시작 위치로 초점을 복원한다.
  function close(save: boolean) { if (!entry.isCurrent() || (save && disabled)) return; composing.current = false; if (save) onSave({ ...local, address: Object.values(local.address).some(text => text.trim()) ? local.address : null }); restoreTrigger.current = document.activeElement === document.body || !!root.current?.contains(document.activeElement); setOpen(false); onEditing?.(false); }
  // 기능 : 현재 주소의 하위 초안만 열고 첫 입력으로의 초점 의도를 등록한다.
  function openAddress() { if (!entry.isCurrent() || disabled) return; setLocal({ address: value.address ?? { ...emptyAddress }, country: value.country, currency: value.currency }); setOpen(true); onEditing?.(true); }
  // 기능 : 연속된 주소 입력을 최신 하위 초안에 합쳐 다른 칸의 값을 보존한다.
  function editAddress(key: keyof CompanyAddress, text: string) { if (entry.isCurrent() && !disabled) setLocal(previous => ({ ...previous, address: { ...previous.address, [key]: text } })); }
  // 기능 : 국가와 통화는 별개 선택으로 최신 주소 초안에 반영한다.
  function editSelection(key: "country" | "currency", text: string) { if (entry.isCurrent() && !disabled) setLocal(previous => ({ ...previous, [key]: text })); }
  // 기능 : 조합 중 Escape·Enter는 편집 취소·저장으로 처리하지 않고 조합 종료 후 주소 범위에서만 실행한다.
  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (!entry.isCurrent()) return;
    if ((event.key === "Escape" || event.key === "Enter") && (composing.current || event.nativeEvent.isComposing || event.keyCode === 229)) { event.preventDefault(); event.stopPropagation(); return; }
    if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); close(false); }
    if (event.key === "Enter" && event.target instanceof HTMLInputElement) { event.preventDefault(); close(true); }
  }
  return <div ref={root} className="company-address">{!open ? <button ref={trigger} type="button" className="company-address-summary" disabled={disabled} onClick={openAddress}>{value.address ? <><span>{value.address.line1}</span>{value.address.line2 && <span>{value.address.line2}</span>}<span>{[value.address.city, value.address.region, value.address.postal].filter(Boolean).join(", ")}</span><span>{fullCountry ? companyCountryCopy(value.country, t) : countryCode(value.country)}</span></> : t({ key: "company.addAddress" })}</button> : <div className="company-address-fields" onCompositionStart={event => { event.stopPropagation(); if (entry.isCurrent()) composing.current = true; }} onCompositionEnd={event => { event.stopPropagation(); if (entry.isCurrent()) composing.current = false; }} onKeyDown={handleKeyDown}>
    {([["line1", "company.address1"], ["line2", "company.address2"], ["city", "company.city"], ["postal", "company.postal"], ["region", "company.region"]] as const).map(([key, label], index) => <label className={key === "city" || key === "postal" ? "half" : ""} key={key} htmlFor={id + key}>{t({ key: label })}<input id={id + key} ref={index === 0 ? first : undefined} value={local.address[key]} maxLength={240} disabled={disabled} onChange={event => editAddress(key, event.target.value)} /></label>)}
    <label className="half">{t({ key: "company.country" })}<select value={local.country} disabled={disabled} onChange={event => editSelection("country", event.target.value)}>{companyCountries.map(value => <option key={value} value={value}>{companyCountryCopy(value, t)}</option>)}</select></label><label className="half">{t({ key: "company.currency" })}<select value={local.currency} disabled={disabled} onChange={event => editSelection("currency", event.target.value)}>{companyCurrencies.map(value => <option key={value}>{value}</option>)}</select></label>
    <div className="company-address-actions"><button type="button" onClick={() => close(false)}>{t({ key: "company.cancelAddress" })}</button><button type="button" disabled={disabled} onClick={() => { if (!composing.current) close(true); }}>{t({ key: "company.saveAddress" })}</button></div>
  </div>}</div>;
}
