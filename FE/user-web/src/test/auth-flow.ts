import { act } from "react";
// 기능 : 제거한 개발 계정 바로가기 대신 실제 로그인 폼으로 테스트 계정에 진입한다.
export async function loginThroughForm(container: HTMLElement, account: "alex" | "blair" = "alex") {
  await act(async () => {
    for (const [selector, value] of [["#login-email", `${account}@example.test`], ["#login-password", "PreviewOnly123!"]]) {
      const input = container.querySelector<HTMLInputElement>(selector!); if (!input) throw new Error(`Login field missing: ${selector}`);
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value); input.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  await act(async () => { const captcha = container.querySelector<HTMLInputElement>('.auth-login input[type="checkbox"]'); if (captcha && !captcha.checked) captcha.click(); });
  await act(async () => { const submit = container.querySelector<HTMLButtonElement>('.auth-login button[type="submit"]'); if (!submit) throw new Error("Login submit missing"); submit.click(); });
}
