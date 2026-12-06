import { expect, it } from "vitest";
import { formSetup, formSignal } from "./form-test-setup";
import { formTemplates } from "./form-templates";
import { contentIssue, moveQuestion, newQuestion, questionTypes } from "../model/form-editing";
import { copyContent } from "../model/form-values";

// 기능 : 동명 질문·선택지의 ID를 정렬·수정·저장·독립 복사 이후에도 보존한다.
it("G45 saves independent definitions with stable IDs and replay protection", async () => {
  const { store, scope } = formSetup(); const row = await store.create(scope, "form-template:graphic", "create", formSignal()); const other = await store.create(scope, "form-template:graphic", "other", formSignal());
  const one = { ...newQuestion(row.id, "short"), title: "Same title" }; const two = { ...newQuestion(row.id, "date"), title: "Same title" };
  const draft = moveQuestion({ ...copyContent(row.content), questions: [...row.content.questions, one, two] }, two.id, -1); draft.questions[3]!.options[0]!.label = "Changed";
  expect(store.current(scope, row.id)?.revision).toBe(0);
  const [saved, replay] = await Promise.all([store.saveContent(scope, row.id, draft, 0, "save", formSignal()), store.saveContent(scope, row.id, draft, 0, "save", formSignal())]);
  expect(saved.revision).toBe(1); expect(replay.revision).toBe(1); expect(saved.content.questions.slice(-2).map(value => value.id)).toEqual([two.id, one.id]);
  expect(saved.content.questions[3]!.options[0]!.id).toBe(row.content.questions[3]!.options[0]!.id);
  expect(store.current(scope, other.id)?.content.questions[3]!.options[0]!.label).toBe("Logo"); expect(formTemplates().find(value => value.id === row.templateId)?.content?.questions[3]!.options[0]!.label).toBe("Logo");
  await expect(store.saveContent(scope, other.id, other.content, 0, "save", formSignal())).rejects.toThrow("original form");
  await expect(store.saveContent(scope, row.id, row.content, 0, "stale", formSignal())).rejects.toThrow("changed");
  saved.content.questions[0]!.title = "Mutated result"; expect(store.current(scope, row.id)?.content.questions[0]!.title).not.toBe("Mutated result");
});
// 기능 : 실패·취소·접근 변경에서는 저장본을 보존하며 재시도만 한 번 반영한다.
it("G45 preserves saved content on failed, aborted and unauthorized edits", async () => {
  const { store, scope, runtime } = formSetup(); const row = await store.create(scope, null, "create", formSignal()); const draft = { ...row.content, title: "Edited" };
  store.setScenario("write-error"); await expect(store.saveContent(scope, row.id, draft, 0, "retry", formSignal())).rejects.toThrow("draft is preserved"); expect(store.current(scope, row.id)).toEqual(row);
  const controller = new AbortController(); const pending = store.saveContent(scope, row.id, draft, 0, "abort", controller.signal); controller.abort(); await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  expect((await store.saveContent(scope, row.id, draft, 0, "retry", formSignal())).content.title).toBe("Edited");
  store.setScenario("denied"); await expect(store.saveContent(scope, row.id, draft, 1, "denied", formSignal())).rejects.toThrow("unavailable");
  store.setScenario("normal"); const leaving = store.saveContent(scope, row.id, { ...draft, title: "Not saved" }, 1, "leaving", formSignal()); runtime.setWorkspace("studio-a-two"); await expect(leaving).rejects.toMatchObject({ name: "AbortError" });
});
// 기능 : 질문 전 타입의 기본 정의와 빈 값·외부 ID·파일·이동 경계를 검사한다.
it("G45 validates the thirteen element types without inventing response values", async () => {
  const { store, scope } = formSetup(); const row = await store.create(scope, null, "create", formSignal());
  const questions = questionTypes.map(value => { const question = newQuestion(row.id, value.type); question.title = value.label; question.options.forEach(option => { option.label = "Duplicate label allowed"; }); if (value.type === "download") question.attachment = { id: `${question.id}:file`, name: "sample.txt", file: new Blob(["memory"], { type: "text/plain" }) }; return question; });
  const draft = { ...row.content, questions }; expect(contentIssue(row.id, draft)).toBe(""); expect((await store.saveContent(scope, row.id, draft, 0, "all", formSignal())).content.questions).toHaveLength(13);
  expect(moveQuestion(draft, questions[0]!.id, -1)).toBe(draft); expect(moveQuestion(draft, questions.at(-1)!.id, 1)).toBe(draft);
  const invalid = copyContent(draft); invalid.questions[0]!.title = " "; expect(contentIssue(row.id, invalid)).toContain("question title"); invalid.questions[0]!.title = "Valid"; invalid.questions[0]!.id = "foreign:question-1"; expect(contentIssue(row.id, invalid)).toContain("belong");
  const duplicate = copyContent(draft); duplicate.questions.push(duplicate.questions[0]!); expect(contentIssue(row.id, duplicate)).toContain("unique");
  const invalidFile = copyContent(draft); invalidFile.questions[7]!.attachment!.file = new Blob(["x"], { type: "text/html" }); expect(contentIssue(row.id, invalidFile)).toContain("Choose a PDF");
});

// 기능 : 같은 실패 의도는 최초 전체 내용과 revision을 유지하고 새 의도만 수정값을 반영한다.
it("G45 freezes the first valid adapter input through failure and retry", async () => {
  const {store,scope}=formSetup(); const row=await store.create(scope,null,"create",formSignal()); store.setScenario("write-error");
  const first={...row.content,title:"first"}; await expect(store.saveContent(scope,row.id,first,0,"intent",formSignal())).rejects.toThrow("draft is preserved"); first.title="mutated";
  const saved=await store.saveContent(scope,row.id,{...row.content,title:"different"},99,"intent",formSignal()); expect(saved.content.title).toBe("first"); expect(saved.revision).toBe(1);
  const next=await store.saveContent(scope,row.id,{...saved.content,title:"new intent"},1,"next",formSignal()); expect(next.content.title).toBe("new intent");
});
