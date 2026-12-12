import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const app = setupPreviewApp("/app/clients/studio-a%3Aclient-doe?keep=client#details", true);
const clientPath = "/app/clients/studio-a%3Aclient-doe?keep=client#details";
// 기능 : 조회 완료 후 사용 가능한 실제 업무 버튼으로만 다음 단계를 실행한다.
async function clickText(text: string, within = "main") {
  let target: HTMLButtonElement | undefined;
  await app.waitFor(() => {
    target = [...document.querySelectorAll<HTMLButtonElement>(`${within} button`)].find(button => button.textContent?.trim() === text);
    expect(target).toBeDefined(); expect(target!.disabled).toBe(false);
  });
  await act(async () => target!.click());
}
// 기능 : 고객 진입의 기본 선택·취소 복귀·동일 청구서 저장과 다른 고객 격리를 검증한다.
it("connects a client invoice and returns cancellation without losing origin", async () => {
  const alias = "/APP/CLIENTS/studio-a%3Aclient-doe/?section=invoices&keep=client#details";
  await app.navigate(alias);
  await app.waitFor(() => expect(app.element('.client-invoices [aria-label="Add invoice"]').getAttribute('aria-disabled')).toBe('false')); await app.click('.client-invoices [aria-label="Add invoice"]');
  await app.waitFor(() => expect(app.element<HTMLSelectElement>('[aria-label="Invoice client"]').value).toBe("studio-a:client-doe"));
  await app.click('.invoice-create-dialog [aria-label="Close dialog"]');
  expect(location.pathname + location.search + location.hash).toBe(alias);
  await app.waitFor(() => expect(app.element('.client-invoices [aria-label="Add invoice"]').getAttribute('aria-disabled')).toBe('false')); await app.click('.client-invoices [aria-label="Add invoice"]'); await clickText("Create Invoice", "dialog");
  await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull());
  const invoiceId = app.element('.invoice-document').dataset.invoiceId!;
  await clickText("Item name");
  await app.input('[aria-label="Item 1 name"]', "Cleaning service");
  await app.input('[aria-label="Item 1 quantity"]', "2"); await app.input('[aria-label="Item 1 price"]', "100");
  await clickText("Save Changes"); await app.waitFor(() => expect(app.element('.invoice-document-layout > aside').textContent).toContain("$200.00"));
  await clickText("Back to client");
  expect(location.pathname + location.search + location.hash).toBe(alias);
  await app.waitFor(() => expect(app.element('.client-invoices').textContent).toContain("$200.00"));
  expect(app.element(`[data-client-invoice="${invoiceId}"] a`).getAttribute('href')).toContain(encodeURIComponent(invoiceId));
  await app.navigate('/app/clients/studio-a%3Aclient-sample'); await app.settle();
  expect(document.querySelector(`[data-client-invoice="${invoiceId}"]`)).toBeNull();
});
// 기능 : 프로젝트에서 만든 청구서에 저장한 시간표가 같은 프로젝트와 고객에 연결되는지 검증한다.
it("connects project unbilled time to the saved invoice and timesheet", async () => {
  const projectPath = "/app/projects/studio-a%3Ateam-project-2?tab=Time+Tracking&keep=project#hours";
  await app.navigate(projectPath); await app.settle();
  await app.click('.project-time-layout a.client-primary');
  await app.waitFor(() => expect(app.element<HTMLSelectElement>('[aria-label="Invoice project"]').value).toBe("studio-a:team-project-2"));
  await clickText("Create Invoice", "dialog"); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull());
  const id = app.element('.invoice-document').dataset.invoiceId!;
  await clickText("Add Unbilled Time"); await clickText("Add My Hours", "dialog"); await clickText("Add Unbilled Time", "dialog");
  await app.waitFor(() => expect(document.querySelector('.invoice-time-dialog')).toBeNull()); await clickText("Save Changes");
  await app.waitFor(() => expect(app.element('.invoice-document').textContent).toContain("Invoice changes saved"));
  await clickText("Back to project", ".invoice-document-toolbar");
  expect(location.pathname + location.search + location.hash).toBe(projectPath);
  await app.waitFor(() => expect(app.element('.project-timesheets a').getAttribute('href')).toContain(encodeURIComponent(id)));
  expect(app.element('.project-timesheets').textContent).toContain('1.00 Hours');
  await clickText('Overview');
  await app.waitFor(() => expect(app.element('[aria-label="Project invoice summary"]').textContent).toContain('$20.04'));
  await app.navigate('/app/projects?view=list');
  await app.waitFor(() => expect(app.element('[data-project-id="studio-a:team-project-2"]').textContent).toContain('$20.04'));
}, 10000);
// 기능 : 프로젝트 비용 생성의 기본 대상·취소·저장·복귀와 통화별 요약 연결을 검증한다.
it("keeps project expense selection and returns the saved amount to its overview", async () => {
  const origin = '/app/projects/studio-a%3Ateam-project-2?tab=Overview&keep=expense#summary';
  await app.navigate(origin); await app.settle(); await app.click('[aria-label="Add Expenses"]');
  await app.waitFor(() => expect(app.element<HTMLSelectElement>('[aria-label="Expense project"]').value).toBe('studio-a:team-project-2'));
  await app.click('[aria-label="Close dialog"]'); expect(location.pathname + location.search + location.hash).toBe(origin);
  await app.click('[aria-label="Add Expenses"]');
  await app.input('[aria-label="Expense name"]', 'Cleaning supplies'); await app.input('[aria-label="Expense amount"]', '35');
  await clickText('Create Expense', 'dialog');
  await app.waitFor(() => expect(app.element('[data-saved-expense-id]').textContent).toContain('$35.00'));
  expect(app.element('[data-saved-expense-id]').textContent).not.toContain('studio-a:');
  await clickText('Back to expenses', 'dialog'); await clickText('Back to project');
  expect(location.pathname + location.search + location.hash).toBe(origin);
  await app.waitFor(() => expect(app.element('[aria-label="Project expense summary"]').textContent).toContain('$35.00'));
});
// 기능 : 발송 링크로 제출한 응답만 선택 고객에 표시하고 새 창 취소·재열기 상태를 분리한다.
it("links a shared form response only to its recipient client", async () => {
  await app.navigate('/app/forms'); await app.settle();
  await clickText('Load recorded 0 / 2 response samples', '[data-test-workbench]'); await app.settle();
  await app.navigate(clientPath); await app.settle();
  await clickText('Send Form'); await clickText('Cancel', 'dialog');
  expect(document.activeElement?.textContent).toBe('Send Form');
  await clickText('Send Form');
  const select = app.element<HTMLSelectElement>('[aria-label="Select form to send"]');
  await app.choose('[aria-label="Select form to send"]', select.options[1]!.value); await clickText('Continue', 'dialog');
  await app.waitFor(() => expect(app.element<HTMLSelectElement>('#form-share-contact').options.length).toBeGreaterThan(1));
  expect(app.element<HTMLSelectElement>('.form-share-dialog label select').value).toBe('studio-a:client-doe');
  await app.choose('#form-share-contact', app.element<HTMLSelectElement>('#form-share-contact').options[1]!.value);
  await clickText('Send form', 'dialog'); await clickText('Send form', 'dialog');
  await app.waitFor(() => expect(document.querySelector('.client-forms p a')).not.toBeNull()); await app.click('.client-forms p a');
  await app.waitFor(() => expect(document.querySelector('[name="firstName"]')).not.toBeNull());
  await app.input('[name="firstName"]', 'Client'); await app.input('[name="lastName"]', 'Response'); await app.input('[name="email"]', 'client@example.test');
  for (const label of ['PDF', 'Credit card']) {
    const option = [...document.querySelectorAll<HTMLLabelElement>('.form-answer label')].find(row => row.textContent?.trim() === label)!;
    await act(async () => option.click());
  }
  await app.input('.form-answer input[placeholder="0"]', '200'); await clickText('Submit');
  await app.waitFor(() => expect(document.querySelector('[data-receipt-id]')).not.toBeNull());
  const responseId = app.element('[data-receipt-id]').getAttribute('data-receipt-id')!;
  await app.navigate(clientPath); await app.waitFor(() => expect(app.element('.client-forms').textContent).toContain('Client Response'));
  await app.click('.client-forms .client-related-list a');
  await app.waitFor(() => expect(router.state.location.search).toContain(encodeURIComponent(responseId)));
  await app.waitFor(() => expect(app.element('[data-detail-response-id]').getAttribute('data-detail-response-id')).toBe(responseId));
  await app.navigate('/app/clients/studio-a%3Aclient-sample'); await app.settle();
  expect(app.element('.client-forms').textContent).not.toContain('Client Response');
}, 15000);

// 기능 : 정상 작성·게시·공유·응답 사건이 같은 프로젝트 문서와 활동에 연결되고 왕복 상태를 유지한다.
it("review-20261210: connects a project form card, sent email and submitted response", async () => {
  const project = "/app/projects/studio-a%3Ateam-project-2?tab=Overview&keep=form#documents", state = { retained: "project form" };
  await app.navigate("/app/forms"); await clickText("New Form");
  await app.waitFor(() => expect(app.element<HTMLButtonElement>(".form-new-options button:first-child").disabled).toBe(false)); await app.click(".form-new-options button:first-child");
  await app.waitFor(() => expect(document.querySelector("#form-title")).not.toBeNull());
  await app.input("#form-title", "Cleaning requirements"); await clickText("Save form");
  await clickText("Publish form"); await clickText("Confirm publication", "dialog");
  await app.waitFor(() => expect(document.querySelector(".form-publish-dialog")).toBeNull());
  const formId = app.element("[data-form-editor]").dataset.formId!;
  await clickText("Share Your Form"); await clickText("Send Email", "dialog");
  await app.waitFor(() => expect(app.element<HTMLSelectElement>(".form-share-dialog fieldset select").options.length).toBeGreaterThan(1));
  await app.choose(".form-share-dialog fieldset select", "studio-a:client-doe");
  await app.choose(".form-share-dialog fieldset label:nth-child(2) select", "studio-a:team-project-2");
  await app.choose("#form-share-contact", app.element<HTMLSelectElement>("#form-share-contact").options[1]!.value);
  await act(async () => { const node = app.element<HTMLTextAreaElement>("#form-share-message"); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(node, "Please describe the cleaning zones."); node.dispatchEvent(new Event("input", { bubbles: true })); });
  await clickText("Send form", "dialog"); await clickText("Send form", "dialog");
  await app.waitFor(() => expect(document.querySelector("[data-share-id] a")).not.toBeNull());
  const shareId = app.element("[data-share-id]").dataset.shareId!, sharePath = app.element<HTMLAnchorElement>("[data-share-id] a").getAttribute("href")!;
  await act(async () => router.navigate(project, { state }));
  await app.waitFor(() => expect(app.element(`.project-forms [data-form-id="${formId}"]`).textContent).toContain("Incomplete"));
  await app.waitFor(() => expect(document.querySelector(`[data-activity-id="share:${shareId}"]`)).not.toBeNull());
  await app.click(`[data-activity-id="share:${shareId}"] button`); expect(app.element("dialog").textContent).toContain("Please describe the cleaning zones."); await app.click('[aria-label="Close dialog"]');
  await app.click(`.project-forms [data-form-id="${formId}"] a`);
  await app.waitFor(() => expect(document.querySelector(".form-editor-toolbar")).not.toBeNull());
  await app.click(".form-editor-toolbar a"); expect(location.pathname + location.search + location.hash).toBe(project); expect(router.state.location.state).toEqual(state);
  await app.navigate(sharePath); await app.waitFor(() => expect(document.querySelector('[name="firstName"]')).not.toBeNull());
  await app.input('[name="firstName"]', "Project"); await app.input('[name="lastName"]', "Client"); await app.input('[name="email"]', "client@company.com"); await clickText("Submit");
  await app.waitFor(() => expect(document.querySelector("[data-receipt-id]")).not.toBeNull()); const responseId = app.element("[data-receipt-id]").dataset.receiptId!;
  await app.navigate(project);
  await app.waitFor(() => expect(app.element(`.project-forms [data-form-id="${formId}"]`).textContent).toContain("1 Response"));
  await app.waitFor(() => expect(document.querySelector(`[data-activity-id="response:${responseId}"]`)).not.toBeNull());
  await app.navigate("/app/projects/studio-a%3Ateam-project-1");
  await app.waitFor(() => expect(app.element("[aria-label=\"Project activity\"]").textContent).toContain("created project"));
  expect(document.querySelector(`.project-forms [data-form-id="${formId}"]`)).toBeNull(); expect(document.querySelector(`[data-activity-id="share:${shareId}"]`)).toBeNull(); expect(document.querySelector(`[data-activity-id="response:${responseId}"]`)).toBeNull();
}, 20000);
