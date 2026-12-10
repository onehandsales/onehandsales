import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createAuthStore } from "@/features/mock-auth";
import { createCompanyStore } from "@/features/company-setup/data/create-company-store";
import { createPortalStore } from "./create-portal-store";
import type { PortalIntent, PortalPatch } from "../model/portal-types";
// 기능 : 기존 회사·인증과 연결한 독립 포털 저장소를 준비한다.
function setup() {
  const runtime = createPreviewRuntime(); const auth = createAuthStore(runtime); auth.connect(); const company = createCompanyStore(runtime, auth); company.connect(); const portal = createPortalStore(runtime, company); portal.connect(); runtime.setSession("preview-a");
  // 기능 : 현재 가상 세션의 정확한 요청 문맥을 만든다.
  function scope() { const current = runtime.getSnapshot(); return { actorId: current.session!.id, workspaceId: current.workspaceId!, revision: current.revision }; }
  // 기능 : 테스트 변경 의도를 명시한 revision과 요청 ID에 고정한다.
  function intent(patch: PortalPatch, revision = 0, requestId = "first"): PortalIntent { return { patch, revision, requestId, settingsId: `${scope().workspaceId}:portal-settings` }; }
  return { runtime, company, portal, scope, intent };
}
// 기능 : 실패도 즉시 처리기를 붙인 뒤 목 시계를 진행해 미처리 rejection을 방지한다.
async function finish<T>(promise: Promise<T>) { const handled = promise.then(value => ({ value }), error => ({ error })); await vi.runAllTimersAsync(); const result = await handled; if ("error" in result) throw result.error; return result.value; }
// 기능 : 각 요청의 독립 취소 신호를 만든다.
function signal() { return new AbortController().signal; }
beforeEach(() => vi.useFakeTimers()); afterEach(() => vi.useRealTimers());
describe("G73 workspace portal settings", () => {
  // 기능 : 재시도·중복 요청·동일 값 재선택이 revision이나 파일을 중복 생성하지 않는지 검증한다.
  it("retries the fixed intent once, deduplicates concurrent requests and preserves unrelated branding", async () => {
    const f = setup(); const before = f.company.company("studio-a"); f.portal.setScenario("save-error"); const intent = f.intent({ enabled: true });
    await expect(finish(f.portal.save(f.scope(), intent, signal()))).rejects.toThrow("Retry keeps");
    await expect(finish(f.portal.save(f.scope(), { ...intent, patch: { enabled: false } }, signal()))).rejects.toThrow("original retry");
    expect((await finish(f.portal.read(f.scope(), signal()))).settings.enabled).toBe(false);
    const repeated = await finish(Promise.all([f.portal.save(f.scope(), intent, signal()), f.portal.save(f.scope(), intent, signal())]));
    expect(repeated[0]).toEqual(repeated[1]); expect(repeated[0]).toMatchObject({ id: "studio-a:portal-settings", enabled: true, revision: 1, bonsaiBranding: true, header: null });
    await finish(f.portal.save(f.scope(), f.intent({ enabled: true }, 1, "same-value"), signal()));
    expect((await finish(f.portal.read(f.scope(), signal()))).settings.revision).toBe(1);
    expect(f.company.company("studio-a")).toEqual(before);
    await expect(finish(f.portal.save(f.scope(), { ...intent, patch: { enabled: false } }, signal()))).rejects.toThrow("different settings");
  });
  // 기능 : 파일·접근·화이트라벨 저장을 분리하고 회사/기존 문서 snapshot을 보존한다.
  it("keeps file IDs through toggles, rejects stale edits and reads live company defaults without changing snapshots", async () => {
    const f = setup(); const old = f.company.snapshotDocumentBranding(f.scope()); const file = new File(["local"], "한글 헤더.png", { type: "image/png" });
    const saved = await finish(f.portal.save(f.scope(), f.intent({ header: file }), signal()));
    await finish(f.portal.save(f.scope(), f.intent({ enabled: true }, 1, "enable"), signal()));
    await finish(f.portal.save(f.scope(), f.intent({ bonsaiBranding: false }, 2, "brand"), signal()));
    await finish(f.portal.save(f.scope(), f.intent({ enabled: false }, 3, "disable"), signal()));
    const read = await finish(f.portal.read(f.scope(), signal())); expect(read.settings.header?.id).toBe(saved.header?.id); expect(read.settings.header?.file).toBe(file); expect(read.settings.bonsaiBranding).toBe(false);
    await expect(finish(f.portal.save(f.scope(), f.intent({ header: null }, 0, "stale"), signal()))).rejects.toThrow("changed");
    const company = f.company.company("studio-a")!;
    await finish(f.company.saveBranding(f.scope(), { defaults: { ...company.branding, header: "plant" }, logo: null, logoChanged: false, brandRevision: 0, companyRevision: 0 }, signal()));
    expect((await finish(f.portal.read(f.scope(), signal()))).brand.revision).toBe(1); expect(old.defaults.header).toBe("none"); expect(read.settings.header?.id).toBe(saved.header?.id);
  });
  // 기능 : 신호 취소·작업공간 전환·새 시나리오의 늦은 저장을 차단하고 데이터 수명을 확인한다.
  it("aborts late writes across cancellation, workspace and scenario changes; logout retains and Reset clears", async () => {
    const f = setup(); f.portal.setScenario("slow"); const controller = new AbortController(); const cancelled = f.portal.save(f.scope(), f.intent({ enabled: true }), controller.signal); controller.abort();
    await expect(finish(cancelled)).rejects.toMatchObject({ name: "AbortError" });
    const late = f.portal.save(f.scope(), f.intent({ enabled: true }), signal()); f.runtime.setWorkspace("studio-a-two"); await expect(finish(late)).rejects.toMatchObject({ name: "AbortError" });
    expect((await finish(f.portal.read(f.scope(), signal()))).settings.enabled).toBe(false);
    f.runtime.setWorkspace("studio-a"); const older = f.portal.save(f.scope(), f.intent({ enabled: true }), signal()); f.portal.setScenario("normal"); await expect(finish(older)).rejects.toMatchObject({ name: "AbortError" });
    await finish(f.portal.save(f.scope(), f.intent({ enabled: true }), signal())); f.runtime.setSession(null); f.runtime.setSession("preview-a"); expect((await finish(f.portal.read(f.scope(), signal()))).settings.enabled).toBe(true);
    f.runtime.reset(); f.runtime.setSession("preview-a"); expect((await finish(f.portal.read(f.scope(), signal()))).settings.enabled).toBe(false);
  });
  // 기능 : 쓰기 권한과 설정 대상 ID를 저장소에서도 확인한다.
  it("separates member reads, denied reads, missing state and foreign setting IDs", async () => {
    const f = setup(); await expect(finish(f.portal.save(f.scope(), { ...f.intent({ enabled: true }), settingsId: "studio-a-two:portal-settings" }, signal()))).rejects.toThrow("changed");
    f.runtime.setSession("preview-b"); expect((await finish(f.portal.read(f.scope(), signal()))).settings.workspaceId).toBe("studio-b"); await expect(finish(f.portal.save(f.scope(), f.intent({ enabled: true }), signal()))).rejects.toThrow("permission");
    f.portal.setScenario("denied"); await expect(finish(f.portal.read(f.scope(), signal()))).rejects.toThrow("permission"); f.portal.setScenario("missing"); await expect(finish(f.portal.read(f.scope(), signal()))).rejects.toThrow("not found");
    f.portal.setScenario("read-error"); await expect(finish(f.portal.read(f.scope(), signal()))).rejects.toThrow("Unable to load"); expect((await finish(f.portal.read(f.scope(), signal()))).settings.revision).toBe(0);
  });
});

// 기능 : 취소된 저장은 일회 실패를 소비하지 않으며 반환 메타데이터 변경은 저장된 헤더를 오염시키지 않는다.
it("preserves one-shot failure and stored metadata across cancellation and returned mutations", async () => {
  const f = setup(); f.portal.setScenario("save-error"); const controller = new AbortController(), input = f.intent({ enabled: true }); const cancelled = f.portal.save(f.scope(), input, controller.signal); controller.abort();
  await expect(finish(cancelled)).rejects.toMatchObject({ name: "AbortError" }); await expect(finish(f.portal.save(f.scope(), input, signal()))).rejects.toThrow("Retry keeps");
  await finish(f.portal.save(f.scope(), input, signal())); const file = new File(["immutable"], "saved.png", { type: "image/png" });
  const saved = await finish(f.portal.save(f.scope(), f.intent({ header: file }, 1, "header"), signal())); const id = saved.header!.id; saved.header!.id = "tampered"; saved.enabled = false;
  const read = await finish(f.portal.read(f.scope(), signal())); expect(read.settings.enabled).toBe(true); expect(read.settings.header!.id).toBe(id); expect(read.settings.header!.file).toBe(file);
});
