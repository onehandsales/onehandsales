import { createContext } from "react";
import type { Locale } from "./locale";
export type LocaleContextValue = { locale: Locale; setLocale: (locale: Locale) => void };
// 기능 : 단독 렌더되는 기존 UI는 한국어로 표시하되 앱의 언어 소유자는 LocaleProvider에 둔다.
function keepDefaultLocale() {}
export const LocaleContext = createContext<LocaleContextValue>({ locale: "ko", setLocale: keepDefaultLocale });
