import { Languages } from "lucide-react";
import type { ChangeEvent } from "react";
import { SelectField } from "./select-field";
import { isLocale, locales, localeNames } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/use-locale";

// 기능 : 세 언어의 고유 이름을 네이티브 선택기로 제공하고 현재 업무 화면을 유지한다.
export function LanguageSelector() {
  const { locale, setLocale, t } = useLocale();
  // 기능 : 언어 선택은 URL·업무 상태를 변경하지 않고 언어 공급자에만 전달한다.
  function changeLanguage(event: ChangeEvent<HTMLSelectElement>) {
    if (isLocale(event.currentTarget.value)) setLocale(event.currentTarget.value);
  }
  return <div className="language-selector">
    <Languages size={20} strokeWidth={1.75} className="ui-icon" aria-hidden="true" />
    <SelectField label={t({ key: "language.label" })} labelHidden value={locale} onChange={changeLanguage}>{locales.map(language => <option key={language} value={language} lang={language}>{localeNames[language]}</option>)}</SelectField>
  </div>;
}
