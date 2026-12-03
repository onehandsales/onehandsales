import { describe, expect, it } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createAuthStore } from "@/features/mock-auth";
import { createCompanyStore } from "./create-company-store";
import { setupError, initialSetup } from "../model/company-types";
// 기능 : 새 가입 workspace를 사용해 회사 저장과 인증 인계의 동일 ID를 검증한다.
async function setup() { const preview = createPreviewRuntime(); const auth = createAuthStore(preview); auth.connect(); const company = createCompanyStore(preview, auth); company.connect(); await auth.register({ email: "owner@example.test", name: "Owner", password: "SampleOnly123!", method: "password" }, 0, new AbortController().signal); const state = preview.getSnapshot(); const scope = { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; company.edit(scope, { industry: "Design", name: "Sample Studio", businessType: "Unregistered Business", revenue: "RM0 - RM50,000", invites: ["sample@example.test", "", ""], step: 4, furthest: 4 }); return { preview, auth, company, scope }; }
// 기능 : 테스트별 취소 신호를 독립 생성한다.
const signal = () => new AbortController().signal;
describe("local business setup", () => {
  // 기능 : 취소된 저장은 일회 실패를 소비하지 않고 실제 재시도에 실패와 성공을 순서대로 전달한다.
  it("G13 revision preserves fail-once after cancellation and denies member writes", async () => {
    const { preview, company, scope } = await setup(); company.setScenario("fail-once");
    const controller = new AbortController(); const pending = company.finish(scope, controller.signal); controller.abort();
    await expect(pending).rejects.toMatchObject({ name: "AbortError" });
    await expect(company.finish(scope, signal())).rejects.toThrow("answers are still here"); await company.finish(scope, signal());
    const saved = company.company(scope.workspaceId); preview.setSession("preview-b");
    const current = preview.getSnapshot(); const member = { actorId: current.session!.id, workspaceId: current.workspaceId!, revision: current.revision };
    await expect(company.finish(member, signal())).rejects.toThrow("Only the local owner");
    expect(company.company(scope.workspaceId)).toEqual(saved);
  });
  // 기능 : 설정 완료 후 오래된 설문 재제출이 같은 회사의 최신 설정을 초기화하지 못하게 한다.
  it("G13 revision rejects repeating setup after saved company details change", async () => {
    const { company, scope } = await setup(); const saved = await company.finish(scope, signal());
    const updated = await company.saveSettings(scope, { ...saved, name: "Updated Studio" }, saved.settingsRevision, signal());
    company.edit(scope, { name: "Old survey" });
    await expect(company.finish(scope, signal())).rejects.toMatchObject({ name: "AbortError" });
    expect(company.company(scope.workspaceId)).toEqual(updated);
  });
  it("validates the recorded questions and treats missing step and empty invitations explicitly", () => { expect(setupError(initialSetup, 0)).toContain("industry"); expect(setupError(initialSetup, 1)).toContain("type"); expect(setupError(initialSetup, 2)).toBe(""); expect(setupError(initialSetup, 3)).toBe(""); expect(setupError({ ...initialSetup, invites: ["bad"] }, 3)).toContain("email"); expect(setupError({ ...initialSetup, invites: ["A@EXAMPLE.TEST", "a@example.test"] }, 3)).toContain("different"); expect(setupError({ ...initialSetup, purposes: [] }, 4)).toContain("purpose"); });
  it("commits the same workspace company once without changing auth revision and retains it on re-login", async () => { const { preview, auth, company, scope } = await setup(); const first = company.finish(scope, signal()); const duplicate = company.finish(scope, signal()); const saved = await first; await expect(duplicate).rejects.toMatchObject({ name: "AbortError" }); expect(saved).toMatchObject({ id: "company-" + scope.workspaceId, workspaceId: scope.workspaceId, currency: "MYR", invites: ["sample@example.test"] }); expect(preview.getSnapshot().revision).toBe(scope.revision); expect(auth.getAccount(scope.actorId)?.setupComplete).toBe(true); preview.setSession(null); await auth.login({ email: "owner@example.test", password: "SampleOnly123!", method: "password", captcha: true, returnTo: "/app" }, preview.getSnapshot().revision, signal()); expect(company.company(scope.workspaceId)?.name).toBe("Sample Studio"); expect(company.draft({ ...scope, revision: preview.getSnapshot().revision }).name).toBe(""); });
  it("preserves answers on failure and cancellation but blocks edited or switched scopes", async () => { const { preview, company, scope } = await setup(); company.setScenario("fail-once"); await expect(company.finish(scope, signal())).rejects.toThrow("answers are still here"); expect(company.draft(scope).name).toBe("Sample Studio"); const controller = new AbortController(); const cancelled = company.finish(scope, controller.signal); controller.abort(); await expect(cancelled).rejects.toMatchObject({ name: "AbortError" }); const edited = company.finish(scope, signal()); company.edit(scope, { name: "New answer" }); await expect(edited).rejects.toMatchObject({ name: "AbortError" }); const changed = company.finish(scope, signal()); preview.setSession("preview-b"); await expect(changed).rejects.toMatchObject({ name: "AbortError" }); expect(company.company(scope.workspaceId)).toBeUndefined(); const b = preview.getSnapshot(); expect(company.draft({ actorId: b.session!.id, workspaceId: b.workspaceId!, revision: b.revision }).name).toBe(""); });
  it("Reset removes new companies while ordinary scope switches cannot overwrite another workspace", async () => { const { preview, company, scope } = await setup(); await company.finish(scope, signal()); preview.setSession("preview-a"); const a = preview.getSnapshot(); expect(company.company(a.workspaceId!)?.name).toBe("Studio A"); preview.setWorkspace("studio-a-two"); expect(company.company("studio-a-two")?.name).toBe("Studio A · Second"); preview.reset(); expect(company.company(scope.workspaceId)).toBeUndefined(); expect(company.company("studio-a")?.name).toBe("Studio A"); });
});
