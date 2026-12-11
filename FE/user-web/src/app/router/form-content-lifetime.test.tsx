import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as forms from "@/features/forms";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const factory = forms.createFormStore;
let store: ReturnType<typeof factory>;
let runtime: Parameters<typeof factory>[0];
// 기능 : 실제 저장소와 실행 범위를 관찰하고 메모리 조회만 실패시킨다.
beforeEach(function observeStore() { vi.spyOn(forms, "createFormStore").mockImplementation((source, clients, projects, now) => { const instance = factory(source, clients, projects, now); const read = instance.read; vi.spyOn(instance,"read").mockImplementation((...args) => { runtime = source; store = instance; return read(...args); }); return instance; }); });
const app = setupPreviewApp("/app/forms", true);
// 기능 : 이전 렌더의 제어를 보관해 React 정리 전 경합을 재현한다.
function handler(node: HTMLElement, name = "onClick") { const key = Object.keys(node).find(value => value.startsWith("__reactProps"))!; return (node as unknown as Record<string, Record<string, (event?: unknown) => void>>)[key]![name]!; }
// 기능 : 현재 화면 문구로 조작 대상을 구분한다.
function button(text: string) { const node = Array.from(app.element(".forms-workspace").querySelectorAll("button")).find(value => value.textContent?.trim() === text); if (!node) throw new Error(text); return node; }
// 기능 : 현재 범위의 원본 폼 수를 UI 조회와 독립적으로 확인한다.
async function rows() { const state = runtime.getSnapshot(); return (await store.read({actorId:state.session!.id, workspaceId:state.workspaceId!, revision:state.revision},new AbortController().signal)).forms; }


// 기능 : 현재 방문의 템플릿 생성과 편집 가능한 첫 조회를 기다린다.
async function create() { await app.navigate("/app/forms?create=template&template=form-template%3Agraphic"); await app.settle(); await app.click(".form-preview-toolbar .form-primary"); await app.waitFor(() => expect(document.querySelector("#form-title")).not.toBeNull()); }
// 기능 : 연속 부분 입력과 순서 변경 직후 제출이 마지막 전체 초안을 저장한다.
it("G45 saves consecutive fields and question edits with their original IDs", async () => {
  await create(); const title = handler(app.element("#form-title"),"onChange"), description = handler(app.element('[aria-label="Form description"]'),"onChange");
  const q = app.element(".form-question-title"), id = q.id, qt = handler(q,"onChange");
  const option = app.element(".form-option-editor input"), oid = option.parentElement!.getAttribute("data-option-id"), changeOption = handler(option,"onChange");
  const submit = handler(app.element("#form-content-editor"),"onSubmit"); const command = vi.spyOn(store,"saveContent");
  await act(async () => { title({target:{value:"연속 제목"}}); description({target:{value:"설명\n두 줄"}}); qt({target:{value:"질문 변경"}}); changeOption({target:{value:"선택 변경"}}); submit({preventDefault(){}}); submit({preventDefault(){}}); title({target:{value:"locked"}}); }); await app.settle();
  const saved = (await rows())[0]!; expect(saved.content.title).toBe("연속 제목"); expect(saved.content.description).toBe("설명\n두 줄"); expect(saved.content.questions[0]!.id+":title").toBe(id); expect(saved.content.questions[0]!.title).toBe("질문 변경"); expect(saved.content.questions.flatMap(q=>q.options).find(o=>o.id===oid)?.label).toBe("선택 변경"); expect(command).toHaveBeenCalledTimes(1);
});
// 기능 : 실제 이력 변경 직후 이전 입력·저장·취소·순서 제어는 무효가 된다.
it("G45 blocks old content controls before route cleanup and after cancel", async () => {
  await create(); await app.input("#form-title","unsaved"); const cancel = handler(button("Cancel edits"));
  await act(async () => cancel()); await app.input("#form-title","new draft"); await act(async () => cancel()); expect(app.element<HTMLInputElement>("#form-title").value).toBe("new draft");
  const edit = handler(app.element("#form-title"),"onChange"), submit=handler(app.element("#form-content-editor"),"onSubmit"), move=handler(app.element('[aria-label^="Move down:"]'));
  await act(async () => { void router.navigate(router.state.location.pathname+"?visit=next#kept",{state:{origin:"test"}}); edit({target:{value:"stale"}}); submit({preventDefault(){}}); move(); }); await app.settle();
  expect((await rows())[0]!.content.title).toBe("Graphic Design Brief"); expect(router.state.location.hash).toBe("#kept");
});
// 기능 : 확정 후 조회 오류에서는 같은 ID 조회만 반복하고 두 번째 저장은 실행하지 않는다.
it("G45 separates committed save from lookup failure", async () => {
  await create(); await app.input("#form-title","committed"); const save = vi.spyOn(store,"saveContent"); vi.spyOn(store,"current").mockImplementationOnce(()=>{throw new Error("lookup failed");});
  await act(async () => button("Save form").click()); await app.settle(); expect(document.body.textContent).toContain("Form content is saved"); expect((await rows())[0]!.revision).toBe(1);
  await act(async () => { app.element(".app-track").focus(); button("Retry saved content lookup").click(); }); await app.settle(); expect(save).toHaveBeenCalledTimes(1); expect(document.activeElement).toBe(app.element(".app-track")); expect(app.element<HTMLInputElement>("#form-title").value).toBe("committed");
});
// 기능 : 조합 종료 직후 확정 키와 중복 저장은 초안을 저장하지 않는다.
it("G45 guards compositionend and keyCode229 on toolbar submits", async () => {
  await create(); await app.input("#form-title","한글"); const root=app.element("[data-form-editor]"), submit=handler(app.element("#form-content-editor"),"onSubmit");
  await act(async () => { handler(root,"onCompositionStart")(); handler(root,"onCompositionEnd")(); root.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",keyCode:229,bubbles:true,cancelable:true})); submit({preventDefault(){}}); }); expect((await rows())[0]!.revision).toBe(0);
  await act(async () => button("Save form").click()); await app.settle(); expect((await rows())[0]!.content.title).toBe("한글");
});
// 기능 : 파일 교체 뒤 이전 Remove와 취소 전 파일 선택은 최신 파일을 훼손하지 않는다.
it("G45 rejects old file controls while preserving replacement and cancelled bytes", async () => {
  await create(); await app.click('.form-element-buttons button:nth-child(8)'); await app.input('.form-question-editor:last-of-type .form-question-title',"File");
  const input=app.element('.form-question-editor:last-of-type input[type="file"]'); const choose=handler(input,"onChange");
  await act(async () => choose({target:{files:[new File(["one"],"one.txt",{type:"text/plain"})],value:""}})); const remove=handler(button("Remove file"));
  await act(async () => { choose({target:{files:[new File(["two"],"two.txt",{type:"text/plain"})],value:""}}); remove(); }); expect(document.body.textContent).toContain("two.txt");
  await act(async () => button("Cancel edits").click()); await act(async () => choose({target:{files:[new File(["old"],"old.txt",{type:"text/plain"})],value:""}})); expect(document.body.textContent).not.toContain("old.txt");
});

// 기능 : 미리보기를 다시 연 뒤 이전 닫기와 다른 방문의 링크는 무효다.
it("G45 isolates reopened preview and the first invalid input focus", async () => {
  await create(); await act(async () => button("◉ Preview").click()); const close=handler(app.element(".dialog__close")); await app.click(".dialog__close"); await act(async () => button("◉ Preview").click()); await act(async () => close()); expect(document.querySelector(".form-preview-dialog")).not.toBeNull(); await app.click(".dialog__close");
  await app.input("#form-title",""); await act(async () => button("Save form").click()); expect(document.activeElement).toBe(app.element("#form-title"));
  const option=app.element<HTMLInputElement>(".form-option-editor input"); await app.input("#form-title","Valid"); await app.input(".form-option-editor input",""); await act(async () => button("Save form").click()); expect(document.activeElement?.id).toBe(option.id);
});

// 기능 : 첨부 누락과 접힌 설명의 오류가 저장 없이 각 입력으로 초점을 돌리는지 확인한다.
it("TG22 focuses missing attachments and opens invalid question descriptions", async () => {
  await create();
  await act(async () => button("♧Files Download").click());
  const question = app.element<HTMLElement>(".form-question-editor:last-of-type");
  await app.input(".form-question-editor:last-of-type .form-question-title", "참고 파일");
  await act(async () => button("Save form").click());
  const file = question.querySelector<HTMLInputElement>('input[type="file"]')!;
  expect(document.activeElement).toBe(file);
  expect(file.getAttribute("aria-describedby")).toBe("form-content-error");
  expect((await rows())[0]!.revision).toBe(0);

  await act(async () => handler(file, "onChange")({ target: { files: [new File(["안내"], "파일.txt", { type: "text/plain" })], value: "" } }));
  const toggle = question.querySelector<HTMLButtonElement>('[aria-label^="Settings for"]')!;
  await act(async () => toggle.click());
  const description = question.querySelector<HTMLTextAreaElement>("textarea")!;
  await act(async () => handler(description, "onChange")({ target: { value: "長".repeat(4001) } }));
  await act(async () => toggle.click());
  expect(question.querySelector("textarea")).toBeNull();

  await act(async () => button("Save form").click());
  const revealed = question.querySelector<HTMLTextAreaElement>("textarea")!;
  expect(document.activeElement).toBe(revealed);
  expect(revealed.getAttribute("aria-describedby")).toBe("form-content-error");
  await act(async () => handler(revealed, "onChange")({ target: { value: "원문 유지" } }));
  expect(document.activeElement).toBe(revealed);
  await act(async () => button("Save form").click());
  await app.waitFor(() => expect(app.element(".form-save-status").textContent).toBe("Saved draft"));
  const saved = (await rows())[0]!.content.questions.at(-1)!;
  expect(saved.description).toBe("원문 유지");
  expect(saved.attachment?.name).toBe("파일.txt");
});

// 기능 : 타입 전환 직전 파일 제어는 같은 질문 ID의 새 타입을 오염시키지 않는다.
it("G45 review rejects previous file controls after question type changes",async()=>{
  await create();await app.click('.form-element-buttons button:nth-child(8)');await app.input('.form-question-editor:last-of-type .form-question-title',"Reference");
  const question=app.element('.form-question-editor:last-of-type'),id=question.getAttribute('data-question-id');
  const file=handler(question.querySelector<HTMLInputElement>('input[type="file"]')!,"onChange");
  await act(async()=>question.querySelector<HTMLButtonElement>('[aria-label^="Settings for"]')!.click());
  const type=handler(question.querySelector('select')!,"onChange");
  await act(async()=>{type({target:{value:"short"}});file({target:{files:[new File(["late"],"late.txt",{type:"text/plain"})],value:""}});});
  await act(async()=>button("Save form").click());await app.settle();const saved=(await rows())[0]!.content.questions.find(value=>value.id===id)!;expect(saved).toMatchObject({type:"short",attachment:null});
});
// 기능 : 선택형을 떠났다가 돌아와도 이전 Add Option은 새 타입의 선택지 배열을 바꾸지 않는다.
it("G45 review rejects options from a previous question type generation",async()=>{
  await create();const question=app.element('.form-option-editor').closest<HTMLElement>('.form-question-editor')!,id=question.getAttribute('data-question-id');
  const add=handler(question.querySelector<HTMLButtonElement>('.form-text-action')!);
  await act(async()=>question.querySelector<HTMLButtonElement>('[aria-label^="Settings for"]')!.click());
  await act(async()=>handler(question.querySelector('select')!,"onChange")({target:{value:"short"}}));
  await act(async()=>handler(question.querySelector('select')!,"onChange")({target:{value:"single"}}));
  await act(async()=>add());expect(question.querySelectorAll('[data-option-id]')).toHaveLength(1);
  const input=question.querySelector<HTMLInputElement>('[aria-label="Option label"]')!;await act(async()=>handler(input,"onChange")({target:{value:"Current choice"}}));
  await act(async()=>button("Save form").click());await app.settle();expect((await rows())[0]!.content.questions.find(value=>value.id===id)?.options.map(value=>value.label)).toEqual(["Current choice"]);
});
