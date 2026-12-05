import { act } from "react";
import { expect, it } from "vitest";
import { setupPreviewApp } from "@/test/preview-app";
import { router } from "./router";

const app=setupPreviewApp("/app/services");
// 기능 : 이름으로 버튼을 찾아 실제 사용자의 클릭을 전달한다.
async function clickText(text: string, parent=".service-workspace") { const button=Array.from(app.element(parent).querySelectorAll<HTMLButtonElement>("button")).find(row=>row.textContent?.trim()===text); if(!button) throw new Error(`Missing button ${text}`); await act(async()=>button.click()); }
// 기능 : 입력·실패·재시도·중복 제출 후 같은 저장 ID가 목록에 한 번만 생기는지 확인한다.
it("G35 saves a draft once, retries failed forms and preserves same-category selection", async()=>{
  await app.choose('[aria-label="Service scenario"]',"write-error"); await app.settle(); await clickText("New Service"); await app.input('[aria-label="Service Name"]',"New sample"); await app.input('[aria-label="Service Price"]',"12.34"); await app.choose('[aria-label="Service Category"]',"studio-a:service-category-design"); await app.choose('[aria-label="Service Category"]',"studio-a:service-category-design"); expect(app.element<HTMLInputElement>('[aria-label="Service Name"]').value).toBe("New sample");
  await clickText("Save Service"); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain("preserved"); expect(app.element<HTMLInputElement>('[aria-label="Service Price"]').value).toBe("12.34");
  await act(async()=>{ const button=app.element<HTMLButtonElement>('.service-editor button[type="submit"]'); button.click();button.click(); }); await app.settle(); await app.settle();
  const rows=app.element('.service-table tbody').querySelectorAll('tr'); expect(rows).toHaveLength(11); const saved=Array.from(rows).find(row=>row.textContent?.includes("New sample"))!; const id=saved.getAttribute("data-service-id"); expect(id).toContain("service-created");
  await app.navigate(`/app/services?edit=${encodeURIComponent(id!)}`); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="Service Price"]').value).toBe("12.34"); await app.input('[aria-label="Service Name"]',"Cancelled"); await clickText("Cancel"); expect(app.element('.service-table').textContent).toContain("New sample"); expect(app.element('.service-table').textContent).not.toContain("Cancelled");
});
// 기능 : 템플릿 추가 안내를 실제 ID 재조회와 연결하며 의도적 반복 추가는 독립 항목으로 만든다.
it("G35 connects catalog filters, success ID, independent copies, edit and delete", async()=>{
  await clickText("View Templates"); await app.click('.service-template-layout nav button:nth-last-child(2)'); const add='[aria-label="Add Product feature prioritization and backlog management to library"]';
  await app.click(add); await app.settle(); const first=app.element('.service-toast').dataset.serviceId!; await app.click(add); await app.settle(); const second=app.element('.service-toast').dataset.serviceId!; expect(second).not.toBe(first);
  await app.click('.service-toast button'); await app.settle(); expect(app.element<HTMLInputElement>('[aria-label="Service Price"]').value).toBe("100.00"); await app.input('[aria-label="Service Price"]',"88"); await clickText("Save Service"); await app.settle(); await app.settle();
  expect(app.element(`[data-service-id="${second}"]`).textContent).toContain("$88.00 / hour"); expect(app.element(`[data-service-id="${first}"]`).textContent).toContain("$100.00 / hour");
  await app.navigate(`/app/services?delete=${encodeURIComponent(second)}`); await app.settle(); await clickText("Delete Service"); await app.settle(); await app.settle(); expect(app.element('.service-table').querySelector(`[data-service-id="${second}"]`)).toBeNull(); expect(app.element(`[data-service-id="${first}"]`)).toBeTruthy();
});
// 기능 : history 이동과 잘못된 URL 복구가 필터 초안·외부 query·hash를 보존 규칙대로 처리한다.
it("G35 discards abandoned filter drafts on history travel and actually repairs invalid URLs", async()=>{
  await app.navigate('/app/services?tab=broken&category=other&external=keep#section'); await app.settle(); await clickText("Reset service view"); expect(router.state.location.search).toBe("?external=keep"); expect(router.state.location.hash).toBe("#section");
  await app.waitFor(() => expect(Array.from(app.element(".service-toolbar").querySelectorAll("button")).find(node => node.textContent?.trim() === "Filters")?.disabled).toBe(false)); await clickText("Filters"); await app.choose('[aria-label="Filter category"]',"studio-a:service-category-design"); await app.navigate('/app/services?tab=categories'); await act(async()=>router.navigate(-1)); await app.settle(); expect(app.element('.service-workspace').querySelector('[aria-label="Filter category"]')).toBeNull();
  await app.input('[aria-label="Search services"]',"missing"); expect(app.element('[role="status"]').textContent).toContain("No matching"); await clickText("Clear filters"); expect(app.element('.service-table tbody').querySelectorAll('tr')).toHaveLength(10);
});
// 기능 : 느린 저장 중 닫기·화면 이탈과 IME Enter가 의도하지 않은 객체를 만들지 않게 한다.
it("G35 cancels slow saves on close and navigation, and prevents IME Enter submission", async()=>{
  await app.choose('[aria-label="Service scenario"]',"slow"); await app.settle(1700); await clickText("New Service"); await app.input('[aria-label="Service Name"]',"Cancelled slow"); await app.input('[aria-label="Service Price"]',"1");
  await act(async()=>{ const input=app.element('[aria-label="Service Name"]'); const event=new KeyboardEvent("keydown",{key:"Enter",isComposing:true,bubbles:true,cancelable:true}); input.dispatchEvent(event); expect(event.defaultPrevented).toBe(true); });
  await clickText("Save Service"); await clickText("Cancel"); await app.settle(1700); expect(app.element('.service-table tbody').querySelectorAll('tr')).toHaveLength(10);
  await clickText("New Service"); await app.input('[aria-label="Service Name"]',"Abandoned"); await app.input('[aria-label="Service Price"]',"2"); await clickText("Save Service"); await app.navigate('/app/tasks'); await app.settle(1700); await app.navigate('/app/services'); await app.settle(1700); expect(app.element('.service-table tbody').querySelectorAll('tr')).toHaveLength(10);
},15000);
// 기능 : 실제 조회 실패·빈 표본·필터 무결과·권한 제한과 행 메뉴 키보드 닫기를 구분한다.
it("G35 distinguishes loading failure, empty and denied views and closes row menus with Escape", async()=>{
  const menu=app.element<HTMLDetailsElement>('.service-row-menu'); await act(async()=>{menu.open=true;menu.querySelector('summary')!.focus();menu.querySelector('summary')!.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));}); expect(menu.open).toBe(false); expect(document.activeElement).toBe(menu.querySelector('summary'));
  await app.choose('[aria-label="Service scenario"]','read-error'); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain('Unable to load'); await clickText('Retry loading services'); await app.settle(); expect(app.element('.service-table tbody').children).toHaveLength(10);
  await app.choose('[aria-label="Service scenario"]','empty'); await app.settle(); expect(app.element('[role="status"]').textContent).toContain('No services yet');
  await app.choose('[aria-label="Service scenario"]','denied'); await app.settle(); expect(app.element('[role="alert"]').textContent).toContain('unavailable'); expect(app.element('.service-workspace').querySelector('.service-table')).toBeNull();
  await app.choose('[aria-label="Service scenario"]','normal'); await app.settle(); expect(app.element('.service-table tbody').children).toHaveLength(10);
});

// 기능 : 서로 다른 템플릿의 빠른 클릭이 실패한 첫 요청의 재시도 대상을 바꾸지 않게 한다.
it("G35 review retains the failed template ID when competing additions arrive before rendering",async()=>{
  await app.choose('[aria-label="Service scenario"]','write-error');await app.settle();await clickText('View Templates');await act(async()=>{app.element<HTMLButtonElement>('[aria-label="Add 1:1 Coaching Session to library"]').click();app.element<HTMLButtonElement>('[aria-label="Add 3D Design to library"]').click();});await app.settle();expect(app.element('.service-templates [role="alert"]').textContent).toContain('preserved');await clickText('Retry addition');await app.settle();const id=app.element('.service-toast').dataset.serviceId!;await app.click('.service-toast button');await app.settle();expect(app.element<HTMLInputElement>('[aria-label="Service Name"]').value).toBe('1:1 Coaching Session');await clickText('Cancel');await app.settle();expect(app.element('.service-table tbody').children).toHaveLength(11);expect(app.element(`[data-service-id="${id}"]`).textContent).toContain('1:1 Coaching Session');
});
