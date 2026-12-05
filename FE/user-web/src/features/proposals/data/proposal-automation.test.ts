import { expect, it } from "vitest";
import { automationSetup, automationSignal as signal } from "./automation-test-setup";
import { automationIssue, automationLength } from "../model/proposal-automation";
import { proposalEmailDraft } from "../model/proposal-delivery";

// 기능 : 미선택·공백·줄바꿈·긴 Unicode 입력을 실제 목 문자 기준으로 검사한다.
it("G54 validates inputs without truncation or guessed source character rules", async () => {
  const { input, store, scope, proposal } = await automationSetup();
  expect(automationLength(input.message)).toBe(51);
  for (const bad of [{ ...input, eventTypeId: "" }, { ...input, header: "  " }, { ...input, message: "\n " }, { ...input, message: "😀".repeat(176) }]) {
    expect(automationIssue(bad)).not.toBe(""); await expect(store.create(scope, proposal.id, bad, "invalid", signal())).rejects.toThrow();
  }
  const text = "😀".repeat(173) + "\n한"; expect(automationLength(text)).toBe(175);
  const saved = await store.create(scope, proposal.id, { ...input, message: text }, "valid", signal());
  expect(store.current(scope, proposal.id).rules[0]).toEqual(saved); expect(saved.message).toBe(text);
});
// 기능 : 실패 재시도·중복 클릭과 의도적인 동일 이름 추가를 서로 다른 ID 정책으로 검사한다.
it("G54 pins original failed inputs and creates one rule per intent without proposal mutation", async () => {
  const { store, proposals, scheduling, scope, proposal, event, input } = await automationSetup();
  store.setScenario("write-error");
  await expect(store.create(scope, proposal.id, input, "retry", signal())).rejects.toThrow("preserved");
  expect(store.current(scope, proposal.id).rules).toHaveLength(0);
  await expect(store.create(scope, proposal.id, { ...input, message: "different" }, "retry", signal())).rejects.toThrow("original");
  const [a, b] = await Promise.all([store.create(scope, proposal.id, input, "retry", signal()), store.create(scope, proposal.id, input, "retry", signal())]);
  expect(a).toEqual(b); expect(a).toMatchObject({ proposalId: proposal.id, workspaceId: scope.workspaceId, clientId: proposal.clientId, projectId: proposal.projectId, createdAt: 1234, state: "configured-local-only" });
  const second = await store.create(scope, proposal.id, input, "new", signal()); expect(second.id).not.toBe(a.id);
  a.message = "external mutation"; expect(store.current(scope, proposal.id).rules[0]!.message).toBe(input.message);
  expect(proposals.current(scope, proposal.id)).toEqual(proposal); expect(scheduling.current(scope, event.id)).toEqual(event);
  const settings = store.current(scope, proposal.id); const upper = await store.saveReminder(scope, proposal.id, settings.revision, false, "upper", signal());
  expect(upper.rules).toEqual(settings.rules); expect(upper.reminder).toBe(false);
  expect(await store.saveReminder(scope, proposal.id, settings.revision, false, "upper", signal())).toEqual(upper);
  await expect(store.saveReminder(scope, proposal.id, settings.revision, true, "stale", signal())).rejects.toThrow("changed");
});
// 기능 : 유형 변경은 ID 참조 표시만 바꾸고 문구·다른 문서·수락/보관 상태와 독립성을 유지한다.
it("G54 references current event links, preserves Accepted, and retains rules after archive", async () => {
  const { store, proposals, scheduling, scope, proposal, event, input } = await automationSetup();
  const sent = await proposals.send(scope, proposal.id, 0, proposalEmailDraft(proposal), "send", signal());
  const accepted = await proposals.accept(scope, proposal.id, sent.revision, [sent.packages[0]!.id], "accept", signal());
  const saved = await store.create(scope, proposal.id, input, "rule", signal());
  expect(proposals.current(scope, proposal.id)).toEqual(accepted);
  await scheduling.saveType(scope, event.id, event.revision, { ...event.draft, name: "Renamed", slug: "renamed" }, "edit", signal());
  const result = await store.read(scope, proposal.id, signal()); expect(result.settings.rules).toEqual([saved]); expect(result.events[0]).toMatchObject({ id: event.id, name: "Renamed" }); expect(result.events[0]!.path).toContain("/renamed");
  expect((await scheduling.readPublic(scope.workspaceId, event.id, signal())).id).toBe(event.id);
  const archived = await proposals.archive(scope, proposal.id, accepted.revision, "archive", signal());
  expect(store.current(scope, proposal.id).rules).toEqual([saved]); await expect(store.create(scope, proposal.id, input, "archived", signal())).rejects.toThrow("unarchived");
  expect(proposals.current(scope, proposal.id)).toEqual(archived); expect(archived.status).toBe("Accepted");
});
// 기능 : 미존재/다른 workspace 유형과 목 사용 불가 참조를 저장 전에 차단한다.
it("G54 rejects missing and unavailable references without fabricating deletion behavior", async () => {
  const { store, scope, proposal, input, scheduling, event } = await automationSetup();
  await expect(store.create(scope, proposal.id, { ...input, eventTypeId: "other-workspace:event-1" }, "wrong", signal())).rejects.toThrow("unavailable");
  const saved = await store.create(scope, proposal.id, input, "saved", signal());
  store.setScenario("unavailable-event"); expect((await store.read(scope, proposal.id, signal())).events[0]!.available).toBe(false);
  await expect(store.create(scope, proposal.id, input, "unavailable", signal())).rejects.toThrow("unavailable");
  expect(store.current(scope, proposal.id).rules).toEqual([saved]); expect(scheduling.current(scope, event.id)).toEqual(event);
  store.setScenario("normal"); expect((await store.read(scope, proposal.id, signal())).events[0]!.available).toBe(true);
});
// 기능 : 취소·계정 변경·시나리오 변경과 멤버 권한에서 늦은 저장 및 이전 결과를 차단한다.
it("G54 cancels writes, isolates workspaces and preserves same-app records until reset", async () => {
  const { store, scope, proposal, input, runtime, proposals, scheduling } = await automationSetup();
  const controller = new AbortController(); const cancelled = store.create(scope, proposal.id, input, "cancel", controller.signal); controller.abort(); await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
  expect(store.current(scope, proposal.id).rules).toHaveLength(0);
  const saved = await store.create(scope, proposal.id, input, "save", signal());
  store.setScenario("slow"); const late = store.create(scope, proposal.id, input, "late", signal()); runtime.setWorkspace("studio-a-two"); await expect(late).rejects.toMatchObject({ name: "AbortError" });
  const other = { ...scope, workspaceId: "studio-a-two", revision: runtime.getSnapshot().revision };
  expect(() => store.current(other, proposal.id)).toThrow("unavailable"); runtime.setWorkspace(scope.workspaceId); const back = { ...scope, revision: runtime.getSnapshot().revision };
  expect(store.current(back, proposal.id).rules).toEqual([saved]);
  store.setScenario("slow"); const stale = store.read(back, proposal.id, signal()); store.setScenario("denied"); await expect(stale).rejects.toThrow(); expect(() => store.current(back, proposal.id)).toThrow("denied");
  store.setScenario("normal"); const owner = runtime.getSnapshot().session!; runtime.openSession({ ...owner, role: "member", memberships: { "studio-a": { role: "member" } } }); const member = { ...scope, revision: runtime.getSnapshot().revision };
  expect(store.current(member, proposal.id).rules).toEqual([saved]); await expect(store.create(member, proposal.id, input, "member", signal())).rejects.toThrow("owner");
  runtime.setSession(null); runtime.setSession("preview-a"); const signedIn = { ...scope, revision: runtime.getSnapshot().revision }; expect(store.current(signedIn, proposal.id).rules).toEqual([saved]);
  store.setScenario("slow"); const referenced = store.read(signedIn, proposal.id, signal()); scheduling.setScenario("denied"); scheduling.setScenario("normal"); await expect(referenced).rejects.toMatchObject({ name: "AbortError" });
  runtime.reset(); runtime.setSession("preview-a"); const resetScope = { ...scope, revision: runtime.getSnapshot().revision };
  expect(() => store.current(resetScope, proposal.id)).toThrow("unavailable");
  const renewed = await proposals.create(resetScope, { templateId: proposal.templateId, clientId: proposal.clientId, projectId: proposal.projectId, clientName: "", clientEmail: "", projectName: "" }, "renewed", signal()); expect(store.current(resetScope, renewed.id).rules).toHaveLength(0);
});
// 기능 : 같은 시나리오 재선택도 이전 참조 요청을 무효화하되 정상 publish는 규칙 저장을 취소하지 않는다.
it('G54 review separates reference context changes from ordinary publication', async()=>{
 const {store,proposals,scheduling,scope,proposal,event,input}=await automationSetup();
 for(const reference of [proposals,scheduling]){const before=store.getSnapshot().accessRevision;const pending=store.create(scope,proposal.id,input,crypto.randomUUID(),signal());reference.setScenario('normal');await expect(pending).rejects.toMatchObject({name:'AbortError'});expect(store.getSnapshot().accessRevision).toBeGreaterThan(before);expect(store.current(scope,proposal.id).rules).toHaveLength(0);}
 const before=store.getSnapshot().accessRevision;const pending=store.create(scope,proposal.id,input,'normal-publication',signal());await scheduling.saveType(scope,event.id,event.revision,{...event.draft,name:'Current type'},'name',signal());const saved=await pending;expect(store.getSnapshot().accessRevision).toBe(before);expect(store.current(scope,proposal.id).rules).toEqual([saved]);expect(proposals.current(scope,proposal.id)).toEqual(proposal);
});
// 기능 : 취소한 요청이 일회 실패를 소비하지 않고 확인되지 않은 규칙·설정을 남기지 않는다.
it('G54 review preserves one-shot failures after cancellation and checks both Unicode fields',async()=>{
 const {store,scope,proposal,input}=await automationSetup();store.setScenario('write-error');const controller=new AbortController();const pending=store.create(scope,proposal.id,input,'cancel',controller.signal);controller.abort();await expect(pending).rejects.toMatchObject({name:'AbortError'});await expect(store.create(scope,proposal.id,input,'first-live',signal())).rejects.toThrow('preserved');expect(store.current(scope,proposal.id)).toMatchObject({revision:0,reminder:true,rules:[]});
 for(const field of ['header','message'] as const){for(const value of ['', ' ', '😀'.repeat(176)])expect(automationIssue({...input,[field]:value})).not.toBe('');for(const value of ['한','😀'.repeat(175)])expect(automationIssue({...input,[field]:value})).toBe('');}
});
