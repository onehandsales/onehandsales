import { expect, it } from "vitest";
import { formSetup, formSignal } from "./form-test-setup";
import { copySettings } from "../model/form-values";

// 기능 : 설정 저장·게시·재게시·편집의 버전과 응답 수를 서로 독립적으로 검증한다.
it("G46 publishes saved snapshots once and preserves them across later edits", async () => {
  const { store, scope } = formSetup(); const row = await store.create(scope, "form-template:graphic", "form", formSignal());
  expect(row.published).toBeNull(); const settings = { ...copySettings(row.settings), titleAlignment: "right" as const, submitColor: "#11223300", captcha: true };
  const styled = await store.saveSettings(scope, row.id, settings, 0, "settings", formSignal()); expect(styled.revision).toBe(0); expect(styled.settingsRevision).toBe(1); expect(styled.published).toBeNull();
  const [published, replay] = await Promise.all([store.publishForm(scope, row.id, 0, 1, "publish", formSignal()), store.publishForm(scope, row.id, 0, 1, "publish", formSignal())]); expect(published.published?.version).toBe(1); expect(replay.published?.version).toBe(1); expect(published.published?.settings.submitColor).toBe("#11223300");
  expect((await store.publishForm(scope, row.id, 0, 1, "same-content", formSignal())).published?.version).toBe(1);
  await store.saveContent(scope, row.id, { ...row.content, title: "Changed title" }, 0, "content", formSignal()); const next = await store.saveSettings(scope, row.id, { ...settings, captcha: false }, 1, "settings-2", formSignal()); expect(next.published?.content.title).toBe("Graphic Design Brief"); expect(next.published?.settings.captcha).toBe(true);
  await expect(store.publishForm(scope, row.id, 0, 1, "old", formSignal())).rejects.toThrow("changed"); const updated = await store.publishForm(scope, row.id, 1, 2, "republish", formSignal()); expect(updated.published?.version).toBe(2); expect(updated.published?.content.title).toBe("Changed title"); expect((await store.read(scope, formSignal())).responses).toEqual([]);
  updated.published!.settings.submitColor = "bad"; expect(store.current(scope, row.id)?.published?.settings.submitColor).toBe("#11223300");
});
// 기능 : 잘못된 설정·취소·쓰기 실패가 기존 저장본이나 게시 상태를 바꾸지 않게 한다.
it("G46 rejects invalid settings and retries without duplicate publication", async () => {
  const { store, scope } = formSetup(); const row = await store.create(scope, null, "form", formSignal());
  await expect(store.saveSettings(scope, row.id, { ...row.settings, textColor: "url(https://invalid)" }, 0, "bad", formSignal())).rejects.toThrow("HEX"); expect(store.current(scope, row.id)).toEqual(row);
  store.setScenario("write-error"); await expect(store.publishForm(scope, row.id, 0, 0, "retry", formSignal())).rejects.toThrow("preserved"); expect(store.current(scope, row.id)?.published).toBeNull();
  const cancel = new AbortController(); const pending = store.publishForm(scope, row.id, 0, 0, "cancel", cancel.signal); cancel.abort(); await expect(pending).rejects.toMatchObject({ name: "AbortError" });
  const published = await store.publishForm(scope, row.id, 0, 0, "retry", formSignal()); expect(published.published?.version).toBe(1);
  const other = await store.create(scope, null, "other", formSignal()); await expect(store.publishForm(scope, other.id, 0, 0, "retry", formSignal())).rejects.toThrow("original form");
  store.setScenario("denied"); await expect(store.saveSettings(scope, row.id, row.settings, 0, "denied", formSignal())).rejects.toThrow("unavailable");
});
// 기능 : 0건·2건 표본은 독립 ID와 실제 응답 snapshot을 가지며 중복 불러오기가 데이터를 덮지 않는다.
it("G46 loads distinct response samples and preserves their snapshots after form changes", async () => {
  const { store, scope } = formSetup(); await Promise.all([store.loadSamples(scope, formSignal()), store.loadSamples(scope, formSignal())]);
  const data = await store.read(scope, formSignal()); expect(data.forms).toHaveLength(2); expect(data.responses).toHaveLength(2);
  const zero = data.forms.find(row => row.id.endsWith("sample-0"))!; const two = data.forms.find(row => row.id.endsWith("sample-2"))!; expect(data.responses.filter(row => row.formId === zero.id)).toHaveLength(0); expect(data.responses.every(row => row.formId === two.id && row.clientId === null)).toBe(true);
  expect(two.content.questions).toHaveLength(10); const before = data.responses; await store.saveContent(scope, two.id, { ...two.content, questions: two.content.questions.slice(1).reverse() }, 0, "edit", formSignal()); await store.publishForm(scope, two.id, 1, 0, "publish", formSignal()); await store.loadSamples(scope, formSignal());
  const after = await store.read(scope, formSignal()); expect(after.forms).toHaveLength(2); expect(after.responses).toEqual(before); expect(after.forms.find(row => row.id === two.id)?.content.questions).toHaveLength(9);
  data.responses[0]!.snapshot.content.questions[0]!.title = "Mutated"; expect((await store.read(scope, formSignal())).responses[0]!.snapshot.content.questions[0]!.title).not.toBe("Mutated");
});

// 기능 : 설정·게시 실패의 첫 snapshot과 취소의 일회 장애 보존을 검증한다.
it("G46 pins settings and publication retry inputs without consuming cancelled failure", async () => {
  const {store,scope}=formSetup(); const row=await store.create(scope,null,"form",formSignal());
  const image={id:"cover",name:"cover.png",file:new Blob(["image"],{type:"image/png"})};
  const settings={...copySettings(row.settings),background:image,textColor:"#11223300",captcha:true};
  store.setScenario("write-error"); const cancel=new AbortController(); const pending=store.saveSettings(scope,row.id,settings,0,"settings",cancel.signal);cancel.abort();await expect(pending).rejects.toMatchObject({name:"AbortError"});
  await expect(store.saveSettings(scope,row.id,settings,0,"settings",formSignal())).rejects.toThrow("preserved");
  image.name="mutated.png";const saved=await store.saveSettings(scope,row.id,{...settings,captcha:false},99,"settings",formSignal());
  expect(saved.settings.captcha).toBe(true);expect(saved.settings.background?.name).toBe("cover.png");expect(saved.settings.background?.file).toBe(image.file);expect(saved.settingsRevision).toBe(1);
  store.setScenario("write-error"); await expect(store.publishForm(scope,row.id,0,1,"publish",formSignal())).rejects.toThrow("preserved");
  const published=await store.publishForm(scope,row.id,77,88,"publish",formSignal());expect(published.published).toMatchObject({version:1,sourceRevision:0,sourceSettingsRevision:1});
  expect((await store.publishForm(scope,row.id,0,1,"same",formSignal())).published?.version).toBe(1);
});
