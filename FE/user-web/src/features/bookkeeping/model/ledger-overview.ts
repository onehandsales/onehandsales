import type { LedgerData, LedgerPeriod } from './bookkeeping-types';
import { ledgerView } from './bookkeeping-values';
// 이유 : 원본에 보인 0원 그룹도 표시하되 거래 분류나 ID를 새로 만들지는 않는다.
const observedGroups = ['Ads & Marketing','Personal','Contract Labor','Employee Benefits','Meals & Entertainment','Office Expenses','Other Expenses','Commissions & Fees','Services','Rent & Equipment','Travel','Vehicle','COGS','Uncategorized'];
export type LedgerGroup = {id:string;name:string;minor:number;percent:number;percentLabel:number;categories:{id:string;name:string;color:string;minor:number;percent:number}[]};
// 기능 : 같은 기간의 원시 정수 금액만 분류·평균·비율로 표시하며 거래는 변경하지 않는다.
export function ledgerOverview(data:LedgerData,period:LedgerPeriod) {
 // 1. 검증된 기간 원본에서만 집계하고 관찰된 0원 그룹을 먼저 준비한다.
 const view=ledgerView(data,period), groups=new Map<string,LedgerGroup>();
 for(const name of observedGroups) groups.set(name.toUpperCase(),{id:name.toUpperCase(),name,minor:0,percent:0,percentLabel:0,categories:[]});
 // 2. 분류 ID로 금액을 연결하며 알려지지 않은 ID는 미분류로 남긴다.
 for(const category of data.categories){let group=groups.get(category.group);if(!group){group={id:category.group,name:category.group,minor:0,percent:0,percentLabel:0,categories:[]};groups.set(category.group,group);}const minor=view.expenses.filter(row=>row.categoryId===category.id).reduce((sum,row)=>sum+row.amountMinor,0);group.categories.push({id:category.id,name:category.name,color:category.color,minor,percent:view.expenseMinor?minor/view.expenseMinor*100:0});group.minor+=minor;}
 const uncategorized=groups.get('UNCATEGORIZED')!;uncategorized.minor+=view.expenses.filter(row=>!data.categories.some(c=>c.id===row.categoryId)).reduce((sum,row)=>sum+row.amountMinor,0);
 for(const group of groups.values()) { group.percent=view.expenseMinor?group.minor/view.expenseMinor*100:0; group.percentLabel=view.expenseMinor?Number(BigInt(group.minor)*100n/BigInt(view.expenseMinor)):0; }
 // 3. 비율과 평균은 표시용 값으로 계산하고 저장된 거래를 덮어쓰지 않는다.
 const months=(Number(period.to.slice(0,4))-Number(period.from.slice(0,4)))*12+Number(period.to.slice(5,7))-Number(period.from.slice(5,7))+1;
 const billableMinor=view.expenses.filter(row=>row.billable).reduce((sum,row)=>sum+row.amountMinor,0);
 return {...view,groups:[...groups.values()].sort((a,b)=>b.minor-a.minor),months,averageMinor:view.expenseMinor/months,billableMinor,nonBillableMinor:view.expenseMinor-billableMinor};
}
// 기능 : 연도 축의 월을 만들되 확정 기간 밖 거래는 툴팁과 곡선에 포함하지 않는다.
export function ledgerMonths(data:LedgerData,period:LedgerPeriod) {
 const view=ledgerView(data,period), firstYear=Number(period.from.slice(0,4)),lastYear=Number(period.to.slice(0,4));
 return Array.from({length:(lastYear-firstYear+1)*12},(_,index)=>{
  const month=`${firstYear+Math.floor(index/12)}-${String(index%12+1).padStart(2,'0')}`, incomes=view.incomes.filter(row=>row.day.startsWith(month)),expenses=view.expenses.filter(row=>row.day.startsWith(month));
  const paidMinor=incomes.filter(row=>row.source==='invoice').reduce((sum,row)=>sum+row.amountMinor,0),manualMinor=incomes.filter(row=>row.source==='manual').reduce((sum,row)=>sum+row.amountMinor,0),expenseMinor=expenses.reduce((sum,row)=>sum+row.amountMinor,0);
  return {month,paidMinor,manualMinor,expenseMinor,profitMinor:paidMinor+manualMinor-expenseMinor,inPeriod:month>=period.from.slice(0,7)&&month<=period.to.slice(0,7),incomeIds:incomes.map(r=>r.id),expenseIds:expenses.map(r=>r.id)};
 });
}
