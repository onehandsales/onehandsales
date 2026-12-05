import { act } from "react";
import { beforeEach, expect, it, vi } from "vitest";
import * as services from "@/features/services";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const factory = services.createServiceStore;
let store: ReturnType<typeof factory>, runtime: Parameters<typeof factory>[0];
// 기능 : 실제 화면이 읽는 서비스 공급자의 원본과 실행 범위만 관찰한다.
beforeEach(function observe() { vi.spyOn(services,'createServiceStore').mockImplementation(source => { const instance = factory(source), read = instance.read; vi.spyOn(instance,'read').mockImplementation((...args) => { store = instance; runtime = source; return read(...args); }); return instance; }); });
const app = setupPreviewApp('/app/services?q=Flyer&external=keep#origin', true);
// 기능 : 실제 표시된 버튼을 준비 상태에서 실행하고 목 작업 완료를 기다린다.
async function clickText(text: string) {
  let node: HTMLButtonElement | undefined;
  await app.waitFor(() => { node = [...document.querySelectorAll<HTMLButtonElement>('button')].find(item => (item.getAttribute('aria-label') ?? item.textContent?.trim()) === text); expect(node, text).toBeDefined(); expect(node!.disabled, text).toBe(false); });
  await act(async () => node!.click()); await app.settle();
}
// 기능 : 현재 서비스 원본의 명시적 범위를 반환한다.
function scope() { const state = runtime.getSnapshot(); return { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision }; }
// 기능 : 템플릿→라이브러리→청구서 값 복사·수정/삭제·재로그인/Reset의 저장 경계를 연결한다.
it('G35 final connects template retry, filtered ID, invoice snapshots and session lifetime', async () => {
  const baseline = await store.read(scope(),new AbortController().signal); const flyer = baseline.services.find(row => row.id === 'studio-a:service-seed-4')!;
  expect(flyer.priceMinor).toBe(5000); expect(flyer.unit).toBe('item');
  await app.choose('[aria-label="Service scenario"]','write-error'); await app.settle(); await clickText('View Templates');
  await act(async () => { [...app.element('.service-template-layout nav').querySelectorAll('button')].find(node => node.textContent?.startsWith('Product'))!.click(); });
  await app.click('[aria-label="Add Product feature prioritization and backlog management to library"]'); await app.settle(); await clickText('Retry addition');
  const serviceId = app.element('.service-toast').dataset.serviceId!; await clickText('Click to edit');
  await app.input('[aria-label="Service Name"]','Journey service'); await app.input('[aria-label="Service Price"]','88'); await clickText('Save Service'); await app.settle();
  expect(router.state.location.search).toContain('q=Flyer'); expect(router.state.location.hash).toBe('#origin'); expect(app.element('.service-saved').textContent).toContain('outside');
  await clickText('View saved service'); expect(app.element<HTMLInputElement>('[aria-label="Service Name"]').value).toBe('Journey service'); await clickText('Cancel');
  await app.input('[aria-label="Search services"]','Journey'); await app.settle(); expect(app.element(`tr[data-service-id="${serviceId}"]`).textContent).toContain('$88.00 / hour');
  const copied = store.current(scope(),serviceId)!; expect(copied.categoryId).not.toBeNull();
  await app.navigate('/app/invoices?external=keep#invoice'); await app.settle(); await clickText('New Invoice'); await app.choose('[aria-label="Invoice client"]','studio-a:client-doe'); await app.choose('[aria-label="Invoice project"]','studio-a:team-project-2'); await clickText('Create Invoice');
  await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull()); const invoiceId = app.element('.invoice-document').dataset.invoiceId!;
  await clickText('+ Add New Row'); await app.input('[aria-label="Item 1 name"]','Journey'); await clickText('Use Journey service — $88.00'); await clickText('Save Changes');
  const itemId = app.element('[data-item-id]').dataset.itemId;
  await app.navigate(`/app/services?edit=${encodeURIComponent(serviceId)}`); await app.settle(); await app.input('[aria-label="Service Name"]','Renamed source'); await app.input('[aria-label="Service Price"]','77'); await clickText('Save Service'); await app.settle();
  expect(store.current(scope(),serviceId)?.priceMinor).toBe(7700);
  await app.navigate(`/app/invoices/${encodeURIComponent(invoiceId)}`); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull());
  expect(app.element('[data-item-id]').dataset.itemId).toBe(itemId); expect(app.element<HTMLInputElement>('[aria-label="Item 1 name"]').value).toBe('Journey service'); expect(app.element<HTMLInputElement>('[aria-label="Item 1 price"]').value).toBe('88.00');
  await clickText('+ Add New Row'); await app.input('[aria-label="Item 2 name"]','Renamed'); await clickText('Use Renamed source — $77.00'); expect(app.element<HTMLInputElement>('[aria-label="Item 2 price"]').value).toBe('77.00'); await clickText('Cancel changes');
  await app.navigate(`/app/services?delete=${encodeURIComponent(serviceId)}`); await app.settle(); await clickText('Delete Service'); await app.settle(); expect(store.current(scope(),serviceId)).toBeNull();
  expect((await store.read(scope(),new AbortController().signal)).services).toEqual(baseline.services);
  await app.navigate(`/app/invoices/${encodeURIComponent(invoiceId)}`); await app.waitFor(() => expect(document.querySelector('.invoice-document')).not.toBeNull()); expect(app.element('[data-item-id]').dataset.itemId).toBe(itemId); expect(app.element<HTMLInputElement>('[aria-label="Item 1 price"]').value).toBe('88.00'); expect(document.querySelectorAll('[data-item-id]')).toHaveLength(1);
  await act(async () => { runtime.setSession(null); runtime.setSession('preview-a'); }); await app.navigate('/app/services'); await app.settle();
  expect((await store.read(scope(),new AbortController().signal)).categories).toHaveLength(5); expect(store.current(scope(),flyer.id)).toEqual(flyer);
  await act(async () => { runtime.reset(); runtime.setSession('preview-a'); }); await app.navigate('/app/services'); await app.settle();
  expect(await store.read(scope(),new AbortController().signal)).toEqual(baseline);
}, 30000);
