import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from "react";
import { LocaleContext } from "./locale-context";
import { persistLocale, readLocale, type Locale, type LocaleStorage } from "./locale";

// 기능 : 업무 공급자와 분리된 언어 선호만 소유하고 자식·세션·입력을 재마운트하지 않는다.
export function LocaleProvider({ children, storage }: { children: ReactNode; storage?: LocaleStorage }) {
  const [locale, updateLocale] = useState(() => readLocale(storage));
  // 기능 : 화면 언어를 먼저 바꾸고 선호 저장 실패가 앱 동작을 막지 않게 한다.
  const setLocale = useCallback(function selectLocale(value: Locale) { updateLocale(value); persistLocale(value, storage); }, [storage]);
  // 기능 : 현재 문서의 읽기 언어만 갱신하며 초점과 스크롤은 바꾸지 않는다.
  useLayoutEffect(function setDocumentLanguage() { document.documentElement.lang = locale; }, [locale]);
  const value = useMemo(() => ({ locale, setLocale }), [locale, setLocale]);
  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}
