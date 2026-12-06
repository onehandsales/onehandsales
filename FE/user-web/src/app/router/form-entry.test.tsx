import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";
const app = setupPreviewApp("/app/forms");
// 기능 : 대화상자의 실제 버튼을 표시 텍스트로 찾아 사용자 클릭을 전달한다.
async function button(text: string) { const node = Array.from(document.querySelectorAll<HTMLButtonElement>("button")).find(value => value.textContent?.trim() === text); if (!node) throw new Error(`Button missing: ${text}`); await act(async () => node.click()); }
// 기능 : 미리보기는 생성하지 않고 확정만 같은 ID의 상세와 목록으로 연결한다.
it("G44 previews without creating and preserves query/hash/state after one double-click creation", async () => {
  await act(async () => router.navigate("/app/forms?create=template&template=form-template%3Agraphic&external=keep#anchor", { state: { origin: "retained" } })); await app.settle();
  expect(document.querySelector(".form-preview-submit")?.hasAttribute("disabled")).toBe(true);
  await app.click(".dialog__close"); expect(document.querySelectorAll(".forms-list article")).toHaveLength(0);
  await act(async () => router.navigate("/app/forms?create=template&template=form-template%3Agraphic&external=keep#anchor", { state: { origin: "retained" } })); await app.settle();
  await act(async () => { const node = app.element<HTMLButtonElement>(".form-preview-toolbar .form-primary"); node.click(); node.click(); });
  await app.waitFor(() => expect(document.querySelector(".form-editor-toolbar")).not.toBeNull());
  const id = document.querySelector("[data-form-id]")?.getAttribute("data-form-id"); expect(id).toContain("studio-a:form-"); expect(window.location.search).toContain("external=keep"); expect(window.location.hash).toBe("#anchor"); expect(router.state.location.state).toEqual({ origin: "retained" });
  await app.click(".form-editor-toolbar a"); await app.settle(); expect(document.querySelectorAll(".forms-list article")).toHaveLength(1); expect(document.querySelector(".forms-list article")?.getAttribute("data-form-id")).toBe(id);
});
// 기능 : 검색 개수·빈 폼·탭 표시·검색 해제와 늦은 이력 복귀를 대조한다.
it("G44 keeps Blank Form outside search counts and retains actual industry across tab display", async () => {
  await app.navigate("/app/forms?create=template&templateTab=Industry&templateIndustry=Design"); await app.settle(); expect(document.querySelectorAll(".form-template-card")).toHaveLength(11);
  await button("Type"); expect(document.querySelector(".form-template-layout aside")?.textContent).toContain("Industry filter: Design");
  await app.input('[aria-label="Search form templates"]', "application"); expect(document.querySelectorAll(".form-template-card")).toHaveLength(2); expect(document.querySelector(".form-template-layout aside nav")?.textContent).toContain("All Templates 1");
  await app.input('[aria-label="Search form templates"]', "없음".repeat(50)); expect(document.querySelectorAll(".form-template-card")).toHaveLength(1); expect(document.body.textContent).toContain("No templates match");
  await app.click('[aria-label="Clear template search"]'); expect(document.querySelectorAll(".form-template-card")).toHaveLength(12);
  await app.navigate("/app/forms"); await act(async () => router.navigate(-1)); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="Search form templates"]').value).toBe("");
});
// 기능 : 조회 실패·시나리오 전환·잘못된 URL은 실제 복구 동작으로 확인한다.
it("G44 recovers invalid URLs and discards prior rows across empty and denied scenarios", async () => {
  await button("New Form"); await app.settle(); await button("Start from scratchDive in and create your own with our builder"); await app.waitFor(() => expect(document.querySelector(".form-editor-toolbar")).not.toBeNull());
  await app.choose('[aria-label="Form scenario"]', "empty"); expect(document.querySelector(".form-editor-toolbar")).toBeNull(); await app.settle(); expect(document.body.textContent).toContain("Form unavailable");
  await app.choose('[aria-label="Form scenario"]', "normal"); await app.navigate("/app/forms?create=template&templateTab=Bad&templatePage=0"); await app.settle(); await button("Reset template view"); expect(window.location.search).not.toContain("templatePage"); expect(window.location.search).not.toContain("Bad");
  await app.click(".dialog__close"); await app.choose('[aria-label="Form scenario"]', "read-error"); await app.settle(); await button("Retry loading forms"); await app.settle(); expect(document.querySelectorAll(".forms-list article")).toHaveLength(1);
  await app.choose('[aria-label="Form scenario"]', "denied"); expect(document.querySelectorAll(".forms-list article")).toHaveLength(0);
});
// 기능 : 실패 후 재시도와 닫기를 저장 성공과 구분한다.
it("G44 retries the original selection and cancels pending creation on route departure", async () => {
  await app.choose('[aria-label="Form scenario"]', "write-error"); await app.settle(); await app.navigate("/app/forms?create=template&template=form-template%3Agraphic"); await app.settle(); await app.click(".form-preview-toolbar .form-primary"); await app.settle(); expect(document.body.textContent).toContain("Your selection is preserved"); await button("Retry creation"); await app.waitFor(() => expect(document.querySelector(".form-editor-toolbar")).not.toBeNull());
  await app.navigate("/app/forms"); await app.choose('[aria-label="Form scenario"]', "slow"); await app.settle(1600); await button("New Form"); await app.settle(1600); await button("Start from scratchDive in and create your own with our builder"); await app.click(".dialog__close"); await app.settle(1600); expect(document.querySelectorAll(".forms-list article")).toHaveLength(1);
}, 10000);
// 기능 : 이미지 실패 안내와 키보드 분류 이동을 생성 성공으로 오인하지 않는다.
it("G44 exposes thumbnail retry and keyboard tabs without creating a form", async () => {
  await app.navigate("/app/forms?create=template"); await app.settle();
  await act(async () => app.element<HTMLImageElement>(".form-template-preview img").dispatchEvent(new Event("error")));
  expect(document.body.textContent).toContain("Preview image unavailable"); await button("Retry image"); expect(document.querySelectorAll(".form-template-preview img").length).toBeGreaterThan(0);
  await act(async () => app.element('[role="tablist"]').dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true })));
  expect(app.element('[data-tab="Industry"]').getAttribute("aria-selected")).toBe("true"); expect(document.activeElement).toBe(app.element('[data-tab="Industry"]'));
  await app.click(".dialog__close"); expect(document.querySelectorAll(".forms-list article")).toHaveLength(0);
});

// 기능 : 전체 빈 카탈로그와 검색 무결과를 다른 안내로 보여 주고 생성은 차단한다.
it("G44 renders an empty catalog independently from unmatched search", async () => {
  await app.choose('[aria-label="Form scenario"]', "empty"); await app.settle();
  await app.navigate("/app/forms?create=template"); await app.settle();
  expect(document.body.textContent).toContain("No template samples are available.");
  expect(app.element<HTMLButtonElement>(".form-blank-card button").disabled).toBe(true);
});

// 기능 : 대시보드·전역 New의 실제 폼 진입과 생성 ID·복귀 문맥을 함께 보존하는지 확인한다.
it("B12 connects dashboard and global New without replaying form creation", async () => {
  const origin="/app?timelineFrom=2024-02-01&timelineTo=2024-02-29&external=keep#origin";
  await act(async()=>router.navigate(origin,{state:{retained:"dashboard"}}));await app.settle();
  await app.click('.setup-shortcuts a[href="/app/forms?create=form"]');
  await app.waitFor(()=>expect(document.querySelector<HTMLButtonElement>('.form-new-options button')?.disabled).toBe(false));
  await app.click('.form-new-options button');await app.waitFor(()=>expect(document.querySelector('[data-form-editor]')).not.toBeNull());
  const id=document.querySelector('[data-form-id]')!.getAttribute('data-form-id');expect(id).toBeTruthy();
  await button("Back to dashboard");await app.settle();expect(router.state.location.pathname+router.state.location.search+router.state.location.hash).toBe(origin);expect(router.state.location.state).toEqual({retained:"dashboard"});
  await app.click('.app-create-menu .app-new');await app.click('.app-create-menu a[href="/app/forms?create=form"]');
  await app.waitFor(()=>expect(document.querySelector('.form-new-dialog')).not.toBeNull());await app.click('.form-new-dialog .dialog__close');
  await app.waitFor(()=>expect(document.querySelectorAll('.forms-list article')).toHaveLength(1));expect(document.querySelector('.forms-list article')!.getAttribute('data-form-id')).toBe(id);
});
