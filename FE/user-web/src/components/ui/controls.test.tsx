import { act, useRef, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Button } from "./button";
import { Field } from "./field";
import { SelectField } from "./select-field";
import { TextareaField } from "./textarea-field";
import { Form } from "./form";
import { LanguageSelector } from "./language-selector";
import { LocaleProvider } from "@/lib/i18n/locale-provider";
import type { Message } from "@/lib/i18n/translate";

let host: HTMLDivElement, root: Root;
const storage = { getItem: () => null, setItem: () => {} };
// 기능 : 독립 DOM에서 공통 입력의 실제 React 이벤트를 준비한다.
beforeEach(() => { host = document.createElement("div"); document.body.append(host); root = createRoot(host); });
// 기능 : 렌더·조합 상태·언어의 테스트 수명을 정리한다.
afterEach(async () => { await act(async () => root.unmount()); host.remove(); document.documentElement.lang = "en"; });
// 기능 : 메시지를 상태에 저장해 언어 전환 중 재검증 없이 문구만 바뀌는 입력을 구성한다.
function Fields() {
  const [error] = useState<Message>({ key: "validation.email" });
  const ref = useRef<HTMLInputElement>(null);
  return <><LanguageSelector /><p id="external">External description</p>
    <Field ref={ref} label="Email" error={error} hint="Keep the entered address" aria-describedby="external" defaultValue="typed@" required />
    <Field label="Amount" type="number" defaultValue={0} step="0.01" />
    <Field label="Date" type="date" defaultValue="2026-12-10" />
    <Field label="Read only" readOnly defaultValue="원문 原文" aria-invalid="grammar" />
    <SelectField label="Choice" defaultValue="stable"><option value="stable">사용자 原文</option></SelectField>
    <TextareaField label="Notes" defaultValue={"한글\n日本語\nEnglish"} />
    <Button onClick={() => ref.current?.focus()}>Focus email</Button></>;
}
describe("TG03 shared controls", () => {
  // 기능 : 설명과 오류를 함께 연결하고 언어 전환에서 값·필드 ID·외부 ARIA·ref를 유지한다.
  it("preserves field semantics and values across three languages", async () => {
    await act(async () => root.render(<LocaleProvider storage={storage}><Fields /></LocaleProvider>));
    const inputs = host.querySelectorAll("input"), email = inputs[0]!, amount = inputs[1]!, date = inputs[2]!, readonly = inputs[3]!;
    const id = email.id;
    expect(email.required).toBe(true); expect(email.getAttribute("aria-invalid")).toBe("true");
    expect(email.getAttribute("aria-describedby")).toBe(`external ${id}-hint ${id}-error`);
    expect(readonly.readOnly).toBe(true); expect(readonly.getAttribute("aria-invalid")).toBe("grammar");
    expect(host.querySelector(`label[for="${id}"]`)?.textContent).toContain("Email");
    const texts = { ko: "이메일 주소를 확인해 주세요.", ja: "メールアドレスを確認してください。", en: "Check the email address." };
    for (const language of ["ko", "ja", "en"] as const) {
      await act(async () => { const select = host.querySelector("select")!; select.value = language; select.dispatchEvent(new Event("change", { bubbles: true })); });
      expect(host.querySelector(".field__error")?.textContent).toBe(texts[language]);
      expect(email.id).toBe(id); expect(email.value).toBe("typed@"); expect(amount.value).toBe("0"); expect(date.value).toBe("2026-12-10");
      expect(host.querySelector("textarea")?.value).toBe("한글\n日本語\nEnglish");
    }
    await act(async () => host.querySelector("button")!.click()); expect(document.activeElement).toBe(email);
  });
  // 기능 : 대기 상태는 클릭을 차단하고 현재 언어로 상태를 전달하되 버튼 DOM과 원래 행동 이름을 유지한다.
  it("blocks pending/disabled actions and keeps a stable accessible button", async () => {
    const click = vi.fn();
    // 기능 : 같은 위치의 버튼에만 대기 상태를 반영한다.
    function screen(pending: boolean) { return <LocaleProvider storage={storage}><Button pending={pending} onClick={click}>Save draft</Button></LocaleProvider>; }
    await act(async () => root.render(screen(false))); const button = host.querySelector("button")!;
    await act(async () => button.click()); expect(click).toHaveBeenCalledTimes(1);
    await act(async () => root.render(screen(true)));
    expect(host.querySelector("button")).toBe(button); expect(button.disabled).toBe(true); expect(button.getAttribute("aria-busy")).toBe("true");
    expect(button.textContent).toContain("Save draft"); expect(button.textContent).toContain("불러오는 중");
    await act(async () => { button.click(); button.click(); }); expect(click).toHaveBeenCalledTimes(1);
    await act(async () => root.render(screen(false))); expect(button.disabled).toBe(false);
    await act(async () => button.click()); expect(click).toHaveBeenCalledTimes(2);
  });
  // 기능 : 조합 시작/종료 확정/229 키와 저장 중 제출을 막고 다음 정상 Enter 제출은 허용한다.
  it("protects IME confirmation and pending submission without changing validation", async () => {
    const submitted = vi.fn((event: React.FormEvent<HTMLFormElement>) => event.preventDefault());
    // 기능 : 제출 규칙은 호출자에 두고 공통 폼의 조합/대기 경계만 바꾼다.
    function screen(pending = false) { return <Form pending={pending} onSubmit={submitted}><Field label="Name" /><Button type="submit">Submit</Button></Form>; }
    await act(async () => root.render(screen()));
    const form = host.querySelector("form")!, input = host.querySelector("input")!;
    const composingEnter = new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, isComposing: true });
    await act(async () => input.dispatchEvent(composingEnter)); expect(composingEnter.defaultPrevented).toBe(true);
    await act(async () => {
      input.dispatchEvent(new CompositionEvent("compositionstart", { bubbles: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
      input.dispatchEvent(new CompositionEvent("compositionend", { bubbles: true }));
      form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
    });
    expect(submitted).not.toHaveBeenCalled();
    const key229 = new KeyboardEvent("keydown", { key: "Enter", keyCode: 229, bubbles: true, cancelable: true });
    await act(async () => input.dispatchEvent(key229)); expect(key229.defaultPrevented).toBe(true);
    await act(async () => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(submitted).toHaveBeenCalledTimes(1);
    await act(async () => root.render(screen(true)));
    await act(async () => form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(submitted).toHaveBeenCalledTimes(1);
  });
});
