import { useCallback, useContext } from "react";
import { LocaleContext } from "./locale-context";
import { translate, type Message } from "./translate";

// 기능 : 현재 언어와 의미 기반 번역 함수를 UI에 제공한다.
export function useLocale() {
  const { locale, setLocale } = useContext(LocaleContext);
  // 기능 : 같은 의미/변수를 현재 언어의 완성된 문장으로 표현한다.
  const t = useCallback(function translateMessage(message: Message) { return translate(locale, message); }, [locale]);
  return { locale, setLocale, t };
}
