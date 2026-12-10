import { intlLocales, type Locale } from "./locale";
import { messages, ko, type MessageKey } from "./messages";

type Variables<S extends string> = S extends `${string}{${infer P}}${infer Rest}` ? P | Variables<Rest> : never;
type TextOf<K extends MessageKey> = typeof ko[K] extends string ? typeof ko[K] : typeof ko[K] extends { other: infer S extends string } ? S : never;
type PlainKey = { [K in MessageKey]: Variables<TextOf<K>> extends never ? K : never }[MessageKey];
type ParameterKey = Exclude<MessageKey, PlainKey>;
export type Message = { key: PlainKey } | { [K in ParameterKey]:
  { key: K; values: { [P in Variables<TextOf<K>>]: P extends "count" ? number : string | number } }
}[ParameterKey];

// 기능 : 저장된 메시지 종류와 변수를 현재 언어로 표시하고 사용자 입력을 HTML로 해석하지 않는다.
export function translate(locale: Locale, message: Message): string {
  const resource = messages[locale][message.key];
  const values: Readonly<Record<string, string | number>> = "values" in message ? message.values : {};
  const text = typeof resource === "string" ? resource : resource[new Intl.PluralRules(intlLocales[locale]).select(Number(values.count ?? 0)) === "one" ? "one" : "other"];
  return text.replace(/\{(\w+)\}/g, (_match, name: string) => String(values[name] ?? ""));
}
