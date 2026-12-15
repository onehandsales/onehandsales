import { Check, ChevronDown } from "lucide-react";
import { useId, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";
import { Popover } from "./popover";
import { locales, localeNames, type Locale } from "@/lib/i18n/locale";
import { useLocale } from "@/lib/i18n/use-locale";
import { useInteractionComposition } from "@/lib/use-interaction-composition";
import "@/styles/language-menu.css";

// 기능 : 공개·인증 헤더의 언어를 같은 메뉴에서 선택하고 기존 입력과 화면 수명을 유지한다.
export function LanguageMenu() {
  const { locale, setLocale, t } = useLocale();
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  const surface = useRef<HTMLDivElement>(null);
  const id = useId();
  const composition = useInteractionComposition(id, () => Boolean(anchor.current?.isConnected));

  // 기능 : 메뉴가 열리면 현재 언어에 초점을 두고 선택 전 방향키 탐색은 언어를 바꾸지 않는다.
  useLayoutEffect(function focusSelectedLanguage() {
    if (open) surface.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus({ preventScroll: true });
  }, [open]);

  // 기능 : 선택을 확정한 뒤 메뉴만 닫고 헤더 버튼으로 초점을 돌린다.
  function selectLanguage(language: Locale) {
    setLocale(language);
    setOpen(false);
    anchor.current?.focus({ preventScroll: true });
  }

  // 기능 : 버튼의 방향키로 메뉴를 열되 입력 조합 확정 키는 소비한다.
  function triggerKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    composition.guard(event);
    if (event.defaultPrevented || event.nativeEvent.isComposing || composition.blocked()) return;
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setOpen(true);
    }
  }

  // 기능 : 방향키와 Home·End로 언어 후보를 탐색하고 Escape·Tab 처리는 공통 팝오버에 맡긴다.
  function navigate(event: KeyboardEvent<HTMLDivElement>) {
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    const items = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]'));
    const current = items.findIndex(item => item === document.activeElement);
    const next = event.key === "Home" ? 0 : event.key === "End" ? items.length - 1
      : (current + (event.key === "ArrowUp" ? -1 : 1) + items.length) % items.length;
    items[next]?.focus({ preventScroll: true });
  }

  return <div className="language-selector language-selector--menu">
    <button ref={anchor} type="button" className="language-menu-trigger"
      aria-label={`${t({ key: "language.label" })}: ${localeNames[locale]}`} aria-haspopup="menu"
      aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(value => !value)}
      onKeyDown={triggerKeyDown} onCompositionStart={composition.start} onCompositionEnd={composition.end}>
      <span lang={locale}>{localeNames[locale]}</span><ChevronDown size={14} strokeWidth={1.8} aria-hidden="true" />
    </button>
    {open && <Popover id={id} anchorRef={anchor} surfaceRef={surface} role="menu"
      label={t({ key: "language.label" })} className="language-menu" onClose={() => setOpen(false)} onKeyDown={navigate}>
      {locales.map(language => <button key={language} type="button" role="menuitemradio"
        lang={language} aria-checked={locale === language} tabIndex={-1} onClick={() => selectLanguage(language)}>
        <span>{localeNames[language]}</span>{locale === language && <Check size={18} strokeWidth={2} aria-hidden="true" />}
      </button>)}
    </Popover>}
  </div>;
}
