import { StrictMode, act, useState } from "react";
import { createRoot } from "react-dom/client";
import { focusManager, onlineManager, QueryObserver } from "@tanstack/react-query";
import { afterEach, expect, it, vi } from "vitest";
import { createUserQueryClient } from "@/app/providers/user-runtime";
import { createRequestSlot, createSourceLifetime } from "@/lib/http/request-lifetime";
import { sendUserRequest } from "@/lib/http/user-http";
import { useInteractionComposition } from "@/lib/use-interaction-composition";
import { useTransportVisit } from "./use-transport-visit";

afterEach(() => {
  vi.restoreAllMocks();
  onlineManager.setOnline(true);
  focusManager.setFocused(undefined);
});

// 기능 : 완료 순서를 시험이 직접 제어한다.
function deferred() {
  let done: (value: string) => void = () => undefined;
  let fail: () => void = () => undefined;
  const promise = new Promise<string>((resolve, reject) => {
    done = resolve;
    fail = () => reject(new Error());
  });
  return { promise, done, fail };
}

it("StrictMode 재구독과 이력 복귀·모달 재진입·세대 변경을 구분한다", async () => {
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  let context = new AbortController();
  let signal = AbortSignal.abort();
  const discard = vi.fn();
  const submit = vi.fn();
  // 기능 : 업무 UI를 바꾸지 않고 편집과 조합·초점·폐기 수명을 관찰한다.
  function Probe({ route, language }: { route: string; language: string }) {
    const [draft, setDraft] = useState("초안");
    const visit = useTransportVisit(route, context.signal, () => { discard(); setDraft(""); });
    const ime = useInteractionComposition(route, () => !visit.signal().aborted);
    // 기능 : 조합 확정과 일반 제출을 구분한다.
    function handleKey(event: React.KeyboardEvent<HTMLInputElement>) {
      ime.guard(event);
      if (!event.defaultPrevented && event.key === "Enter") submit();
    }
    return <input key={route} aria-label={language} disabled={visit.blocked} value={draft} readOnly
      onFocus={() => { signal = visit.signal(); }}
      onCompositionStart={ime.start} onCompositionEnd={ime.end} onKeyDown={handleKey} />;
  }
  // 기능 : 같은 이력 key를 다시 사용해도 이전 방문과 구별한다.
  function render(route: string, language = "ko") {
    act(() => root.render(<StrictMode><Probe route={route} language={language} /></StrictMode>));
    const input = host.querySelector("input");
    if (!input) throw new Error();
    act(() => input.focus());
    return input;
  }
  try {
    const entry = render("a");
    const first = signal;
    expect(first.aborted).toBe(false);
    for (const locale of ["ja", "en", "ko"]) {
      expect(render("a", locale).value).toBe("초안");
      expect(document.activeElement).toBe(entry);
      expect(first.aborted).toBe(false);
    }
    // 기능 : 동일 입력에 취소 가능한 Enter를 전송한다.
    const enter = () => entry.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    entry.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
    enter();
    entry.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
    enter();
    await Promise.resolve();
    entry.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true }));
    expect(submit).not.toHaveBeenCalled();
    enter();
    expect(submit).toHaveBeenCalledOnce();
    render("b");
    expect(first.aborted).toBe(true);
    render("a");
    expect(signal).not.toBe(first);
    const back = signal;
    render("modal");
    const modal = signal;
    render("a");
    render("modal");
    expect(back.aborted && modal.aborted).toBe(true);
    expect(signal).not.toBe(modal);
    act(() => { window.dispatchEvent(new PageTransitionEvent("pagehide")); });
    act(() => { window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })); });
    expect(signal.aborted).toBe(true);
    expect(render("modal").disabled).toBe(true);
    expect(discard).toHaveBeenCalledOnce();
    context = new AbortController();
    expect(render("a").disabled).toBe(false);
    act(() => context.abort());
    expect(signal.aborted).toBe(true);
    expect(render("a").value).toBe("");
  } finally {
    act(() => root.unmount());
    host.remove();
  }
});

it.each([true, false])("조회 A → 송신 → B → 확정 → C → B/A 역순, 이전 성공 여부 %s", async success => {
  const source = createSourceLifetime();
  const client = createUserQueryClient("live");
  const updates: string[] = [];
  let busy = "";
  // 기능 : 독립된 세 화면이 같은 원본을 관찰할 때 채택·실패·알림·종료를 모두 대조한다.
  async function observe(name: string, read: ReturnType<typeof deferred>) {
    const original = source.capture();
    const watch = createRequestSlot().start(original.signal);
    busy = name;
    try {
      const value = await read.promise;
      if (watch.current()) {
        client.setQueryData(["resource"], value);
        updates.push("success:" + value);
      }
    } catch {
      if (watch.current()) updates.push("alert:" + name);
    } finally {
      if (watch.current()) { updates.push("end:" + name); busy = ""; }
    }
  }
  const a = deferred(), b = deferred(), c = deferred();
  const first = observe("A", a);
  source.invalidate();
  client.clear();
  const second = observe("B", b);
  source.invalidate();
  const third = observe("C", c);
  c.done("C");
  await third;
  if (success) b.done("B"); else b.fail();
  await second;
  a.done("A");
  await first;
  expect(client.getQueryData(["resource"])).toBe("C");
  expect(updates).toEqual(["success:C", "end:C"]);
  expect(busy).toBe("");
  expect(source.capture().sequence).toBe(2);
  client.clear();
});

it("같은 방문의 이전 제어와 현재 시도도 구분한다", () => {
  const slot = createRequestSlot();
  const before = slot.start();
  const after = slot.start();
  expect(before.current()).toBe(false);
  expect(after.current()).toBe(true);
  slot.cancel();
  expect(after.current()).toBe(false);
});

it("공유 Query에서 한 구독만 닫으면 전송이 유지되고 마지막 해제는 취소한다", async () => {
  const client = createUserQueryClient("live");
  const read = deferred();
  const abort = vi.fn();
  const queryFn = vi.fn(({ signal }: { signal: AbortSignal }) => {
    signal.addEventListener("abort", abort);
    return read.promise;
  });
  const options = { queryKey: ["public", 1], queryFn };
  const first = new QueryObserver(client, options).subscribe(() => undefined);
  const second = new QueryObserver(client, options).subscribe(() => undefined);
  first();
  expect(abort).not.toHaveBeenCalled();
  read.done("accepted");
  await vi.waitFor(() => expect(client.getQueryData(options.queryKey)).toBe("accepted"));
  expect(queryFn).toHaveBeenCalledOnce();
  second();
  const last = new QueryObserver(client, { ...options, queryKey: ["public", 2] }).subscribe(() => undefined);
  last();
  expect(abort).toHaveBeenCalledOnce();
  client.clear();
});

it("오프라인 제출과 송신 직후 이탈은 reconnect·focus 뒤에도 추가 실행하지 않는다", async () => {
  const client = createUserQueryClient("live");
  const preview = createUserQueryClient("mock");
  const visit = new AbortController();
  const send = vi.fn(async () => { onlineManager.setOnline(false); return new Response(null, { status: 204 }); });
  const online = vi.spyOn(navigator, "onLine", "get");
  const origin = "https://test.example";
  // 기능 : 실제 TanStack mutation의 첫 호출과 전송 횟수를 독립적으로 센다.
  function submit(controller: AbortController) {
    return sendUserRequest({ origin, allowedOrigins: [origin], base: "/api", send },
      { confirmed: true, method: "DELETE", path: "/probe", request: "empty", credentials: "omit", effect: "change",
        timeoutMs: 500, responseBytes: 100, requiredHeaders: [], errors: [], success: { 204: { format: "empty", decode: () => true } } },
      { signals: [controller.signal], current: () => !controller.signal.aborted });
  }
  const mutationFn = vi.fn(() => submit(visit));
  client.mount();
  try {
    preview.setQueryData(["mode"], "mock");
    expect(client.getQueryData(["mode"])).toBeUndefined();
    onlineManager.setOnline(false);
    online.mockReturnValue(false);
    const first = client.getMutationCache().build(client, { mutationFn });
    await expect(first.execute(undefined)).resolves.toMatchObject({ failure: { commitState: "미확정" } });
    visit.abort();
    online.mockReturnValue(true);
    onlineManager.setOnline(true);
    await client.resumePausedMutations();
    expect(send).not.toHaveBeenCalled();
    const current = new AbortController();
    const second = client.getMutationCache().build(client, { mutationFn: () => submit(current) });
    await expect(second.execute(undefined)).resolves.toMatchObject({ ok: true });
    current.abort();
    onlineManager.setOnline(true);
    focusManager.setFocused(true);
    await client.resumePausedMutations();
    expect(send).toHaveBeenCalledOnce();
    expect(mutationFn).toHaveBeenCalledOnce();
  } finally {
    client.unmount();
    client.clear();
    preview.clear();
  }
});
