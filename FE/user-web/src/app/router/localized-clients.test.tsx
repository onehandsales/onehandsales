import { act } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as clients from "@/features/clients";
import { setupPreviewApp } from "@/test/preview-app";
import { clientTagLabel } from "@/features/clients/model/client-display";

const factory = clients.createClientStore;
let reads = 0, writes = 0;
// 기능 : 실제 앱의 고객 조회·생성 횟수를 관찰하여 언어 전환의 부수 효과를 구분한다.
beforeEach(function observeClientRequests() {
  reads = 0; writes = 0;
  vi.spyOn(clients, "createClientStore").mockImplementation((...args) => {
    const store = factory(...args), read = store.read, create = store.create;
    vi.spyOn(store, "read").mockImplementation((...input) => { reads++; return read(...input); });
    vi.spyOn(store, "create").mockImplementation((...input) => { writes++; return create(...input); });
    return store;
  });
});
describe("TG07 localized client entry", () => {
  const app = setupPreviewApp("/app/clients?keep=TG07#rows", true, "ko");
  // 기능 : 검증/저장 실패를 현재 언어로 표시하고 같은 초안·태그·재시도 ID를 목록과 검색에 유지한다.
  it("retains draft and failure across language changes, then creates one searchable client", async () => {
    await app.choose(".client-tools select", "write-error"); await app.click(".clients-heading-actions a");
    await app.waitFor(() => expect(document.querySelector("#new-client-form")).not.toBeNull());
    await app.click('[form="new-client-form"]'); const form = app.element("#new-client-form");
    expect(form.textContent).toContain("담당자 이름을 입력해 주세요");
    const count = reads;
    await app.choose("dialog .language-selector select", "ja");
    expect(form.textContent).toContain("担当者名を入力してください");
    await app.input('input[name="companyName"]', "한손 清掃 Company");
    await app.input('input[name="contactName"]', "고객 山田 Alex");
    await app.input('input[name="email"]', "tg07@example.test");
    await app.click(".client-tag-selection button"); await app.click('.client-tag-popover input');
    await app.click('.client-tag-popover > button');
    await app.choose("dialog .language-selector select", "en");
    expect(app.element("#new-client-form")).toBe(form);
    expect(app.element<HTMLInputElement>('input[name="companyName"]').value).toBe("한손 清掃 Company");
    expect(app.element('.client-tag-selection .client-tag').textContent).toBe('Client');
    expect(reads).toBe(count); expect(writes).toBe(0);
    await app.click('[form="new-client-form"]');
    await app.waitFor(() => expect(app.element('#new-client-form [role=alert]').textContent).toContain('inputs are preserved'));
    await app.choose("dialog .language-selector select", "ko");
    expect(app.element('#new-client-form [role=alert]').textContent).toContain('입력 내용은 유지돼요');
    expect(writes).toBe(1); expect(reads).toBe(count);
    await app.click('[form="new-client-form"]'); await app.click('[form="new-client-form"]');
    await app.waitFor(() => expect(app.element('h1').textContent).toBe('한손 清掃 Company'));
    expect(writes).toBe(2);
    await app.navigate('/app/clients?keep=TG07#rows');
    await app.waitFor(() => expect(document.querySelectorAll('[data-client-id="studio-a:client-new-1"]')).toHaveLength(1));
    await app.click('.global-search-trigger'); await app.input('.global-search-input input', '한손 清掃 Company');
    await app.waitFor(() => expect(app.element('[data-search-kind="Client"]').getAttribute('data-search-id')).toBe('studio-a:client-new-1'));
    await app.click('[data-search-kind="Client"]'); await app.waitFor(() => expect(app.element('h1').textContent).toBe('한손 清掃 Company'));
    await app.click('.search-return'); await app.waitFor(() => expect(window.location.search + window.location.hash).toBe('?keep=TG07#rows'));
    expect(clientTagLabel({ id: 'custom', name: 'Client' }, 'ko')).toBe('Client');
  });
  // 기능 : 저장 중 언어 변경은 제출을 다시 실행하지 않으며 명시적 취소는 저장을 중단한다.
  it("preserves pending form identity through locales and cancels without a saved row", async () => {
    await app.choose('.client-tools select', 'slow'); await app.click('.clients-heading-actions a');
    await app.waitFor(() => expect(document.querySelector('#new-client-form')).not.toBeNull());
    await app.input('input[name="contactName"]', '취소 Cancel 取消'); await app.input('input[name="email"]', 'cancel@example.test');
    await app.click('[form="new-client-form"]'); const form = app.element('#new-client-form'); const count = reads;
    for (const locale of ['ja', 'en', 'ko']) {
      await app.choose('dialog .language-selector select', locale);
      expect(app.element('#new-client-form')).toBe(form);
      expect(app.element<HTMLInputElement>('input[name="contactName"]').value).toBe('취소 Cancel 取消');
      expect(app.element<HTMLButtonElement>('[form="new-client-form"]').disabled).toBe(true);
    }
    expect(writes).toBe(1); expect(reads).toBe(count);
    await act(async () => app.element('dialog .dialog__close').click()); await app.settle(1700);
    expect(document.querySelectorAll('.client-table tbody tr')).toHaveLength(2);
    expect(window.location.search + window.location.hash).toBe('?keep=TG07#rows');
  }, 10000);
});

// 기능 : 새 상세의 업무별 URL과 목록 검색·정렬·이력 상태가 연결 업무에서 돌아와도 유지된다.
describe("TG01 representative client navigation", () => {
  const app = setupPreviewApp("/app/clients?q=Doe&sort=name-desc&keep=TG01#rows", true, "ko");
  // 기능 : 청구서 취소와 명시적 목록 복귀는 출발 목록의 조건을 되살린다.
  it("returns from invoice cancellation to the selected client view and filtered list", async () => {
    await app.click('.client-table tbody a');
    await app.click('.client-work-tabs a[href*="section=invoices"]');
    const origin = window.location.pathname + window.location.search + window.location.hash;
    await app.waitFor(() => expect(app.element('.client-invoices .client-round').getAttribute('aria-disabled')).not.toBe('true'));
    await app.click('.client-invoices .client-round'); await app.waitFor(() => expect(document.querySelector('dialog')).not.toBeNull());
    await app.click('dialog .dialog__close');
    await app.waitFor(() => expect(window.location.pathname + window.location.search + window.location.hash).toBe(origin));
    await app.waitFor(() => expect(app.element('.client-work-tabs a[aria-current="page"]').textContent).toBe('청구서'));
    await app.click('.client-back');
    expect(window.location.search + window.location.hash).toBe('?q=Doe&sort=name-desc&keep=TG01#rows');
    await app.waitFor(() => expect(document.querySelectorAll('.client-table tbody tr')).toHaveLength(1));
  });
  // 기능 : 기존 프로젝트와 폼 목록을 열고 같은 고객 보기로 돌아오며 다른 업무 원본은 바꾸지 않는다.
  it("round-trips project details and the form list to the originating client view", async () => {
    await app.click('.client-table tbody a'); await app.waitFor(() => expect(document.querySelector('.client-project-list a')).not.toBeNull());
    const detail = window.location.pathname;
    await app.click('.client-project-list a'); await app.click('.client-business-return');
    expect(window.location.pathname).toBe(detail);
    await app.click('.client-work-tabs a[href*="section=forms"]');
    await app.waitFor(() => expect(app.element<HTMLButtonElement>('.client-forms .client-pill').disabled).toBe(false));
    await app.click('.client-forms .client-pill');
    await app.waitFor(() => expect(document.querySelector('dialog a[href="/app/forms"]')).not.toBeNull());
    await app.click('dialog a[href="/app/forms"]'); await app.click('.client-business-return');
    expect(window.location.pathname).toBe(detail); expect(window.location.search).toBe('?section=forms');
    await app.waitFor(() => expect(app.element('.client-work-tabs a[aria-current="page"]').textContent).toBe('폼'));
  });
});
