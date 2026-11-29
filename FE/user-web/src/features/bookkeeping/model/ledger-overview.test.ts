import {expect,it} from 'vitest';
import {bookkeepingSeed} from '../data/bookkeeping-seed';
import {ledgerMonths,ledgerOverview} from './ledger-overview';
import {ledgerMoney} from './bookkeeping-values';
const period={from:'2024-01-01',to:'2024-02-06',currency:'USD' as const};
// 기능 : 기존165 비용·100 수입과 원본160 수입 표본을 합치지 않고 평균/비율 목 산식을 검증한다.
it('G69 derives consistent profit, billability, zero groups and explicit average/ratio policies',()=>{
 const data=bookkeepingSeed('studio-a'), before=structuredClone(data); const view=ledgerOverview(data,period);
 expect(view).toMatchObject({expenseMinor:16500,manualMinor:10000,paidMinor:0,profitMinor:-6500,billableMinor:12500,nonBillableMinor:4000,months:2,averageMinor:8250});expect(view.groups.reduce((sum,r)=>sum+r.minor,0)).toBe(16500);expect(view.groups.slice(0,2).map(r=>r.percentLabel)).toEqual([75,24]);expect(view.groups.find(r=>r.name==='Vehicle')!.minor).toBe(0);expect(view.groups.find(r=>r.name==='Uncategorized')!.minor).toBe(0);
 data.expenses[0]!.categoryId=null;const uncategorized=ledgerOverview(data,period);expect(uncategorized.groups.find(r=>r.id==='UNCATEGORIZED')!.minor).toBe(1000);expect(uncategorized.expenseMinor).toBe(view.expenseMinor);data.expenses[0]!.categoryId=before.expenses[0]!.categoryId;expect(data).toEqual(before);
 const noPersonal=ledgerOverview({...data,includePersonal:false},period);expect(noPersonal.expenseMinor).toBe(12500);expect(noPersonal.groups.find(r=>r.id==='PERSONAL')!.minor).toBe(0);expect(data).toEqual(before);
});
// 기능 : 윤년·여러 해·양끝·통화 및 빈 달을 계산하고 기간 밖 June을 수입에 넣지 않는다.
it('G69 keeps inclusive leap dates, empty/partial months and year/currency boundaries',()=>{
 const data=bookkeepingSeed('studio-a'), original=data.incomes[0]!;
 data.incomes.push({...original,id:'before',day:'2023-12-31',amountMinor:123},{...original,id:'leap',day:'2024-02-29',amountMinor:1},{...original,id:'after',day:'2024-03-01',amountMinor:50000},{...original,id:'eur',day:'2024-02-29',currency:'EUR',amountMinor:90000},{...original,id:'june',day:'2024-06-01',amountMinor:500000});
 const span={...period,from:'2023-12-31',to:'2024-02-29'},view=ledgerOverview(data,span);expect(view.manualMinor).toBe(10124);expect(view.months).toBe(3);expect(ledgerMoney(view.averageMinor,'USD')).toBe('$55.00');expect(ledgerOverview(data,{...span,from:'2024-02-29'}).manualMinor).toBe(1);
 const months=ledgerMonths(data,span);expect(months).toHaveLength(24);expect(months.filter(r=>r.inPeriod)).toHaveLength(3);expect(months.find(r=>r.month==='2024-06')).toMatchObject({paidMinor:0,manualMinor:0,profitMinor:0,inPeriod:false,incomeIds:[]});expect(months.reduce((n,r)=>n+r.manualMinor,0)).toBe(view.manualMinor);
 expect(ledgerOverview(data,{...period,from:'2025-01-01',to:'2025-12-31'})).toMatchObject({expenseMinor:0,averageMinor:0,months:12});for(const from of ['','2023-02-29','2024-03-01','1899-12-31'])expect(()=>ledgerOverview(data,{...period,from})).toThrow('valid');
});

// 기능 : 정수 비율 경계가 부동소수 오차로 29%에서 28%로 잘리지 않게 한다.
it('G69 truncates ratio labels using integer minor units',()=>{const data=bookkeepingSeed('studio-a');data.expenses[0]!.amountMinor=29;data.expenses[1]!.amountMinor=0;data.expenses[2]!.amountMinor=71;expect(ledgerOverview(data,period).groups.find(r=>r.id==='PERSONAL')!.percentLabel).toBe(29);});
