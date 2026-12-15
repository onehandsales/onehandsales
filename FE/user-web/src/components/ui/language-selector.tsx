import { Languages } from "lucide-react";
import type { ChangeEvent } from "react";
import { SelectField } from "./select-field";
import { LanguageMenu } from "./language-menu";
import { isLocale, locales, localeNames } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/use-locale";

// 기능 : 헤더에서는 언어 메뉴를 제공하고 나머지 업무 화면의 기존 선택기를 유지한다.
export function LanguageSelector({ variant = "native" }: { variant?: "native" | "menu" }) {
  const { locale, setLocale, t } = useLocale();
  // 기능 : 언어 선택은 URL·업무 상태를 변경하지 않고 언어 공급자에만 전달한다.
  function changeLanguage(event: ChangeEvent<HTMLSelectElement>) {
    if (isLocale(event.currentTarget.value)) setLocale(event.currentTarget.value);
  }
  if (variant === "menu") return <LanguageMenu />;
  return <div className="language-selector">
    <Languages size={20} strokeWidth={1.75} className="ui-icon" aria-hidden="true" />
    <SelectField label={t({ key: "language.label" })} labelHidden value={locale} onChange={changeLanguage}>{locales.map(language => <option key={language} value={language} lang={language}>{localeNames[language]}</option>)}</SelectField>
  </div>;
}
