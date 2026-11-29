import { expect, it } from "vitest";
import { setupLedger, ledgerScope, signal } from "@/test/bookkeeping";
import { emptyExpenseFilters as filters, selectExpenses } from "../model/expense-filters";
import { expenseCsv, expenseExportRows } from "../model/expense-export";
// 기능 : CSV 계약은 메모리 바이트와 원시 금액·특수문자를 검증하며 실제 파일은 만들지 않는다.
it("G68 exports all filtered rows beyond the page and escapes Unicode, formula text, commas and quotes", async () => {
  const {store,scope}=setupLedger(); const data=await store.read(scope,signal()), choices=await store.expenseChoices(scope,signal());
  data.expenses=Array.from({length:30},(_,i)=>({...data.expenses[0]!,id:`row-${i}`,name:i===0?'한글,"긴 이름"\n다음 줄':i===1?'\t=SUM(A1)':`Row ${i}`,amountMinor:i===0?0:i===1?99999999999:100}));
  const input={...filters,page:"2"};expect(selectExpenses(data,input,choices).rows).toHaveLength(5);const rows=expenseExportRows(data,input,choices);expect(rows).toHaveLength(30);const csv=expenseCsv(rows);
  expect(csv.startsWith('\ufeff"Name","Date","Category","Amount","Currency"\r\n')).toBe(true);expect(csv).toContain('"한글,""긴 이름""\n다음 줄"');expect(csv).toContain('"\'\t=SUM(A1)"');expect(csv).toContain('"0.00"');expect(csv).toContain('"999999999.99"');expect(csv.endsWith('\r\n')).toBe(true);expect(Array.from(new TextEncoder().encode(csv).slice(0,3))).toEqual([239,187,191]);
  expect(csv).not.toContain('ledger-file');expect(csv).not.toContain('workspaceId');expect(data.expenses[1]!.name).toBe('\t=SUM(A1)');expect(()=>expenseCsv([{...rows[0]!,amountMinor:Number.MAX_SAFE_INTEGER+1}])).toThrow('safely');
  const longName='한글,"줄바꿈"\n'.repeat(1000), longCsv=expenseCsv([{...rows[0]!,name:longName}]);expect(new TextDecoder().decode(new TextEncoder().encode(longCsv))).toBe(longCsv.slice(1));expect(longCsv).toContain(longName.replaceAll('"','""'));expect(data.expenses[0]!.amountMinor).toBe(0);
});
// 기능 : 읽기 멤버의 내보내기를 거래 쓰기 권한과 분리하고 권한 교체 전 준비 결과를 차단한다.
it("G68 allows a reading member to prepare independent exports without gaining ledger write access",async()=>{
 const {store,scope,runtime}=setupLedger();const original=await store.prepareExpenseExport(scope,filters,'owner-export',signal());const owner=runtime.getSnapshot().session!;
 runtime.openSession({...owner,role:'member',memberships:{'studio-a':{role:'member'}}});const member=ledgerScope(runtime);
 await expect(store.readExpenseExport(member,'owner-export',signal())).rejects.toThrow('unavailable');const exported=await store.prepareExpenseExport(member,filters,'member-export',signal());expect(exported.rows).toEqual(original.rows);expect(exported.id).not.toBe(original.id);
 await expect(store.setIncludePersonal(member,false,'denied-write',signal())).rejects.toThrow('owner');expect((await store.read(member,signal())).includePersonal).toBe(true);
});
// 기능 : 실패 후 원본과 입력이 바뀌어도 최초 snapshot과 요청 ID를 재사용하고 새로운 요청만 새 값을 소비한다.
it("G68 pins retry IDs, inputs and values without mutating ledger or invoice records",async()=>{
 const {store,scope,invoices}=setupLedger();const before=await store.read(scope,signal()), invoiceBefore=await invoices.read(scope,signal());store.setScenario('write-error');
 await expect(store.prepareExpenseExport(scope,{...filters,search:'Lunch'},'export',signal())).rejects.toThrow('preserved');
 await store.setIncludePersonal(scope,false,'personal',signal());const [a,b]=await Promise.all([store.prepareExpenseExport(scope,{...filters,search:'Travel'},'export',signal()),store.prepareExpenseExport(scope,filters,'export',signal())]);expect(a).toEqual(b);expect(a.rows.map(r=>r.name)).toEqual(['Lunch']);expect(a.includePersonal).toBe(true);
 a.rows[0]!.name='mutated';expect((await store.readExpenseExport(scope,'export',signal())).rows[0]!.name).toBe('Lunch');const next=await store.prepareExpenseExport(scope,filters,'new',signal());expect(next.id).not.toBe(a.id);expect(next.rows.map(r=>r.name)).toEqual(['Travel expenses']);
 const after=await store.read(scope,signal());expect(after.expenses).toEqual(before.expenses);expect(after.categories).toEqual(before.categories);expect(after.incomes).toEqual(before.incomes);expect((await invoices.read(scope,signal())).documents).toEqual(invoiceBefore.documents);
});
// 기능 : 생성 취소·접근 교체·조회 실패·빈 상태를 준비 성공 및 파일 수신과 구분한다.
it("G68 isolates cancellation, stale scopes, denial, empty data and filter misses",async()=>{
 const {store,scope,runtime}=setupLedger();store.setScenario('read-error');await expect(store.prepareExpenseExport(scope,filters,'read',signal())).rejects.toThrow('load');expect((await store.prepareExpenseExport(scope,filters,'read',signal())).rows).toHaveLength(3);
 const miss=await store.prepareExpenseExport(scope,{...filters,search:'absent'},'miss',signal());expect(miss.emptyReason).toBe('filters');store.setScenario('empty');expect((await store.prepareExpenseExport(scope,filters,'empty',signal())).emptyReason).toBe('all');
 store.setScenario('slow');const controller=new AbortController(), canceled=store.prepareExpenseExport(scope,filters,'cancel',controller.signal);controller.abort();await expect(canceled).rejects.toMatchObject({name:'AbortError'});
 const late=store.prepareExpenseExport(scope,filters,'late',signal());runtime.setWorkspace('studio-a-two');await expect(late).rejects.toMatchObject({name:'AbortError'});await expect(store.readExpenseExport(ledgerScope(runtime),'read',signal())).rejects.toThrow('unavailable');store.setScenario('denied');await expect(store.prepareExpenseExport(ledgerScope(runtime),filters,'denied',signal())).rejects.toThrow('unavailable');
});
