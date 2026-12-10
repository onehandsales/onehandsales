import { describe, expect, it } from "vitest";
import { locales, localeStorageKey, readLocale, persistLocale, type LocaleStorage } from "./locale";
import { messages, ko } from "./messages";
import { translate } from "./translate";
import { formatDateOnly, formatInstant, formatMoney, formatNumber } from "./formatters";
import { routeTitleKey } from "@/app/layouts/route-title";

describe("TG02 locale boundary", () => {
  // 기능 : 브라우저 언어와 무관하게 유효한 저장값만 복원하고 손상·차단을 복구한다.
  it("defaults to Korean and tolerates unavailable storage", () => {
    for (const stored of [null, "", "fr", "ja-JP", "{broken}"]) {
      expect(readLocale({ getItem: () => stored, setItem: () => {} })).toBe("ko");
    }
    for (const locale of locales) expect(readLocale({ getItem: () => locale, setItem: () => {} })).toBe(locale);
    const blocked: LocaleStorage = { getItem() { throw new DOMException("Denied", "SecurityError"); }, setItem() { throw new DOMException("Denied", "SecurityError"); } };
    expect(readLocale(blocked)).toBe("ko");
    expect(() => persistLocale("ja", blocked)).not.toThrow();
    const writes: string[][] = [];
    persistLocale("en", { getItem: () => null, setItem: (key, value) => { writes.push([key, value]); } });
    expect(writes).toEqual([[localeStorageKey, "en"]]);
  });
  // 기능 : 번역 키·복수형 타입·삽입 변수의 누락을 공통 리소스 전체에서 확인한다.
  it("has complete resources with matching placeholders and plural branches", () => {
    for (const locale of locales) {
      expect(Object.keys(messages[locale]).sort()).toEqual(Object.keys(ko).sort());
      for (const key of Object.keys(ko) as Array<keyof typeof ko>) {
        const source = ko[key], value = messages[locale][key];
        expect(typeof value).toBe(typeof source);
        const sourceTexts = typeof source === "string" ? [source] : Object.values(source);
        const texts = typeof value === "string" ? [value] : Object.values(value);
        expect(texts).toHaveLength(sourceTexts.length);
        texts.forEach((text, index) => {
          expect(text.trim()).not.toBe("");
          // 이유 : 언어별 어순은 달라도 변수의 종류와 등장 횟수는 같아야 한다.
          expect((text.match(/\{\w+\}/g) ?? []).sort()).toEqual((sourceTexts[index]?.match(/\{\w+\}/g) ?? []).sort());
        });
      }
    }
    expect(translate("en", { key: "selection.count", values: { count: 1 } })).toBe("1 item selected");
    expect(translate("en", { key: "selection.count", values: { count: 2 } })).toBe("2 items selected");
    expect(translate("ja", { key: "selection.count", values: { count: 2 } })).toBe("2件選択");
    expect(translate("ko", { key: "validation.minLength", values: { count: 10 } })).toBe("10자 이상 입력해 주세요.");
  });
  // 기능 : 언어별 숫자 표현이 원본 금액·통화·날짜·명시 시간대 의미를 바꾸지 않는지 확인한다.
  it("formats without converting currency or shifting date-only values", () => {
    expect(formatMoney("ko", 1234.5, "USD")).toContain("1,234.50");
    expect(formatMoney("ja", 1234.5, "USD")).toContain("1,234.50");
    expect(formatMoney("en", 0, "JPY")).toContain("0");
    expect(formatNumber("en", -1234.5)).toBe("-1,234.5");
    for (const locale of locales) {
      const options = { year: "numeric", month: "2-digit", day: "2-digit" } as const;
      expect(formatDateOnly(locale, "2026-12-10", options)).toContain("2026");
      expect(formatDateOnly(locale, "2026-12-10", options)).toContain("10");
      expect(() => formatDateOnly(locale, "2026-02-30")).toThrow(RangeError);
      expect(() => formatDateOnly(locale, "12/10/2026")).toThrow(RangeError);
    }
    const midnight = new Date("2026-12-10T00:30:00Z");
    expect(formatInstant("en", midnight, "America/Los_Angeles", { day: "numeric" })).toBe("9");
    expect(formatInstant("ja", midnight, "Asia/Tokyo", { day: "numeric" })).toBe("10日");
  });
  // 기능 : 동적 ID와 검색값을 번역 대상으로 사용하지 않고 경로 의미만 선택한다.
  it("maps route titles without exposing identifiers or inherited object properties", () => {
    expect(routeTitleKey("/app/clients/UserId")).toBe("page.clients");
    expect(routeTitleKey("/app/settings/profile")).toBe("page.profile");
    expect(routeTitleKey("/signup")).toBe("page.signup");
    expect(routeTitleKey("/app/__proto__")).toBe("page.workspace");
    expect(routeTitleKey("/missing", true)).toBe("page.notFound");
  });
});
