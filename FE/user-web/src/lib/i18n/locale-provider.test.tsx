import { act, useEffect, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { useQuery, useQueryClient, type QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AppProviders } from "@/app/providers/app-providers";
import { QueryScope } from "@/app/providers/query-scope";
import { usePreviewEnvironment, type PreviewRuntime } from "@/features/preview";
import { LanguageSelector } from "@/components/ui/language-selector";
import { LocaleProvider } from "./locale-provider";
import { useLocale } from "./use-locale";
import type { Locale, LocaleStorage } from "./locale";

let host: HTMLDivElement, root: Root;
let runtime: PreviewRuntime, client: QueryClient;
let mounts = 0;
const request = vi.fn(async () => { throw new Error("Internal diagnostic stays private"); });
const storage: LocaleStorage = { getItem: () => null, setItem: () => {} };
// 기능 : 실제 업무/조회 공급자 안에서 입력·캐시 오류·세션의 언어 전환 수명을 관찰한다.
function Screen() {
  const { t } = useLocale();
  const preview = usePreviewEnvironment();
  runtime = preview.runtime; client = useQueryClient();
  const query = useQuery({ queryKey: ["tg02-error"], queryFn: request, retry: false });
  const [draft, setDraft] = useState("한손 山田 Client");
  useEffect(function observeMount() { mounts++; }, []);
  return <><LanguageSelector /><input aria-label="Draft" value={draft} onChange={event => setDraft(event.target.value)} />
    {query.error && <p role="alert">{t({ key: "common.errorMessage" })}</p>}
    <p>{preview.state.session?.name}</p></>;
}
// 기능 : 테스트마다 브라우저 문서와 렌더 상태를 독립 생성한다.
beforeEach(() => { host = document.createElement("div"); document.body.append(host); root = createRoot(host); mounts = 0; request.mockClear(); });
// 기능 : 테스트용 렌더와 저장소 구독을 해제한다.
afterEach(async () => { await act(async () => root.unmount()); host.remove(); document.documentElement.lang = "en"; });
// 기능 : 실제 선택기의 변경 이벤트로 언어를 바꾼다.
async function select(locale: Locale) {
  const element = host.querySelector("select")!;
  await act(async () => { element.value = locale; element.dispatchEvent(new Event("change", { bubbles: true })); });
}
describe("TG02 language lifetime", () => {
  // 기능 : 실패한 조회를 다시 실행하지 않고 오류 문구만 바꾸며 기존 입력/초점/세션/캐시를 보존한다.
  it("keeps real providers, cached errors and focus while changing language", async () => {
    await act(async () => root.render(<LocaleProvider storage={storage}><AppProviders><QueryScope><Screen /></QueryScope></AppProviders></LocaleProvider>));
    await act(async () => { await new Promise(resolve => setTimeout(resolve, 20)); });
    await act(async () => runtime.setSession("preview-a"));
    const savedRuntime = runtime, savedClient = client, snapshot = runtime.getSnapshot();
    client.setQueryData(["tg02-saved"], { id: "stable-id", amount: 1234.5, currency: "USD" });
    const input = host.querySelector("input")!; input.focus();
    expect(host.querySelector('[role="alert"]')?.textContent).toBe("잠시 후 다시 시도해 주세요.");
    for (const locale of ["ja", "en", "ko"] as const) {
      await select(locale);
      expect(document.documentElement.lang).toBe(locale);
      expect(document.activeElement).toBe(input);
      expect(input.value).toBe("한손 山田 Client");
      expect(runtime).toBe(savedRuntime); expect(client).toBe(savedClient);
      expect(runtime.getSnapshot()).toBe(snapshot);
      expect(client.getQueryData(["tg02-saved"])).toEqual({ id: "stable-id", amount: 1234.5, currency: "USD" });
      expect(host.querySelector('[role="alert"]')?.textContent).toBe(locale === "ja" ? "しばらくしてからもう一度お試しください。" : locale === "en" ? "Please try again in a moment." : "잠시 후 다시 시도해 주세요.");
    }
    expect(request).toHaveBeenCalledTimes(1); expect(mounts).toBe(1);
  });
  // 기능 : 선호 쓰기가 거부돼도 현재 문서에서 선택과 한국어 기본 진입이 동작한다.
  it("changes language when storage is blocked", async () => {
    const blocked: LocaleStorage = { getItem() { throw new Error("Denied"); }, setItem() { throw new Error("Denied"); } };
    await act(async () => root.render(<LocaleProvider storage={blocked}><LanguageSelector /></LocaleProvider>));
    expect(document.documentElement.lang).toBe("ko");
    await select("ja"); expect(document.documentElement.lang).toBe("ja");
    expect(host.querySelector("select")?.value).toBe("ja");
  });
});
