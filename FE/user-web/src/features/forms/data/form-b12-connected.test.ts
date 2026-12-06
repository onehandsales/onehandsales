import { expect, it } from "vitest";
import { setupLedger, ledgerScope, signal } from "@/test/bookkeeping";
import { emptyExpenseFilters } from "@/features/bookkeeping/model/expense-filters";
import { ledgerOverview } from "@/features/bookkeeping/model/ledger-overview";
import { newInvoiceItem } from "@/features/invoices/model/invoice-content";
import { createFormStore } from "./create-form-store";
import { newQuestion } from "../model/form-editing";
import { dashboardActivities } from "@/features/dashboard/model/dashboard-values";
import type { DashboardData } from "@/features/dashboard/data/create-dashboard-store";
import { createInvoicePaymentStore } from "@/features/invoices/data/create-invoice-payment-store";
import { createSchedulingStore } from "@/features/scheduling";
import { emptyFormSubmission } from "../model/form-response";

// 기능 : 폼 생성·내용·설정·게시·과거 응답과 청구서/receipt/CSV가 같은 실행 문맥에서도 독립인지 확인한다.
it("B12 G44–G48 preserves invoice receipts and CSV across form revisions and session boundaries", async () => {
  const {runtime,clients,projects,invoices,store:ledger,scope}=setupLedger();
  const payments=createInvoicePaymentStore(runtime);const scheduling=createSchedulingStore(runtime);payments.connect();scheduling.connect();const paymentBefore=await payments.read(scope,signal());const scheduleBefore=await scheduling.read(scope,signal());const bankBefore=await ledger.readBankStatus(scope,signal());
  const forms=createFormStore(runtime,clients,projects,()=>Date.UTC(2024,1,8,10,15)); forms.connect();
  const invoice=await invoices.create(scope,{...invoices.initialDraft(scope),clientId:"studio-a:client-doe",projectId:"studio-a:team-project-2"},"invoice",signal());
  const priced=await invoices.updateDocument(scope,invoice.id,invoice.revision,{...invoice,content:{...invoice.content,items:[{...newInvoiceItem(invoice.id),name:"Existing work",price:"10"}]}},"invoice-content",signal());
  const paid=await invoices.recordPayment(scope,invoice.id,priced.revision,{amount:"5",method:"cash",day:"2024-02-06",note:"Existing receipt",notify:false,message:""},"receipt",signal());
  const before=await ledger.read(scope,signal());const period={from:"2024-01-01",to:"2024-02-29",currency:"USD" as const};const totals=ledgerOverview(before,period);
  const csv=await ledger.prepareExpenseExport(scope,{...emptyExpenseFilters,...period},"before-forms",signal());
  const originalClients=await clients.read(scope,signal()),originalProjects=await projects.read(scope,signal());
  const blank=await forms.create(scope,null,"blank",signal()); const row=await forms.create(scope,"form-template:graphic","graphic",signal());
  const file=new Blob(["memory only"],{type:"text/plain"}); const question={...newQuestion(row.id,"download"),title:"Reference",attachment:{id:`${row.id}:file:reference`,name:"reference.txt",file}};
  const content={...row.content,title:"Independent form",questions:[...row.content.questions,question]};
  const edited=await forms.saveContent(scope,row.id,content,0,"content",signal());
  const logo=new Blob(["mock image bytes"],{type:"image/png"}); const styled=await forms.saveSettings(scope,row.id,{...row.settings,logo:{id:"logo",name:"logo.png",file:logo},textColor:"#12345600"},0,"style",signal());
  expect(styled.revision).toBe(edited.revision); const first=await forms.publishForm(scope,row.id,1,1,"publish",signal());
  const input={...emptyFormSubmission(),firstName:"Local",lastName:"Respondent",email:"local@example.test"};
  for(const item of first.content.questions) if(item.required) input.answers[item.id]=item.type==="multiple"?[item.options[0]!.id]:item.type==="single"?item.options[0]!.id:"0";
  const share=await forms.sendForm(scope,row.id,{clientId:"studio-a:client-doe",contactId:"studio-a:contact-jane",projectId:"studio-a:team-project-2",message:"Explicit local recipient"},"share",signal());input.shareId=share.id;
  const receipt=await forms.submitResponse(scope.workspaceId,row.id,1,input,"submitted",signal());const past=forms.response(scope,row.id,receipt.id)!;expect(past.clientId).toBe("studio-a:client-doe");
  // 기능 : 같은 폼 공개 저장 사건만 대시보드 활동에 투영되고 재조회로 증식하지 않는지 검사한다.
  async function activity(){const data:DashboardData={projects:null,tasks:null,invoices:null,proposals:null,contracts:null,time:null,forms:await forms.read(scope,signal()),errors:[]};return dashboardActivities(data);}
  const events=await activity();expect(events.some(event=>event.id===`share:${share.id}`)).toBe(true);expect(events.some(event=>event.id===`response:${receipt.id}`)).toBe(true);expect(await activity()).toEqual(events);
  await forms.saveContent(scope,row.id,{...content,title:"Next draft",questions:content.questions.slice().reverse()},1,"content-2",signal());
  await forms.saveSettings(scope,row.id,{...styled.settings,displayLogo:false},1,"style-2",signal());
  expect((await forms.readPublic(scope.workspaceId,row.id,signal())).published).toEqual(first.published);
  const second=await forms.publishForm(scope,row.id,2,2,"publish-2",signal());expect(second.published?.version).toBe(2);expect(forms.response(scope,row.id,receipt.id)).toEqual(past);
  second.published!.settings.logo!.name="mutated";expect(forms.current(scope,row.id)?.published?.settings.logo?.name).toBe("logo.png");expect(forms.current(scope,row.id)?.published?.settings.logo?.file).toBe(logo);
  await forms.loadSamples(scope,signal());await forms.loadSamples(scope,signal());expect((await forms.read(scope,signal())).responses).toHaveLength(3);expect(forms.current(scope,blank.id)).toEqual(blank);
  expect((await invoices.read(scope,signal())).documents.find(value=>value.id===paid.id)).toEqual(paid);expect(await ledger.read(scope,signal())).toEqual(before);expect(await ledger.readExpenseExport(scope,"before-forms",signal())).toEqual(csv);expect(ledgerOverview(await ledger.read(scope,signal()),period)).toEqual(totals);
  expect(await clients.read(scope,signal())).toEqual(originalClients);expect(await projects.read(scope,signal())).toEqual(originalProjects);
  await forms.deleteResponse(scope,row.id,receipt.id,"delete",signal());expect(forms.response(scope,row.id,receipt.id)).toBeNull();expect(forms.receipt(scope.workspaceId,row.id,"submitted")).toEqual(receipt);expect(await forms.submitResponse(scope.workspaceId,row.id,1,input,"submitted",signal())).toEqual(receipt);expect((await activity()).some(event=>event.id===`response:${receipt.id}`)).toBe(false);expect((await activity()).some(event=>event.id===`share:${share.id}`)).toBe(true);expect((await forms.read(scope,signal())).responses).toHaveLength(2);
  expect(await ledger.read(scope,signal())).toEqual(before);expect(await ledger.readExpenseExport(scope,"before-forms",signal())).toEqual(csv);expect(await payments.read(scope,signal())).toEqual(paymentBefore);expect(await scheduling.read(scope,signal())).toEqual(scheduleBefore);expect(await ledger.readBankStatus(scope,signal())).toEqual(bankBefore);
  const retained=forms.current(scope,row.id);const pending=forms.saveSettings(scope,row.id,{...styled.settings,captcha:true},2,"leaving",signal());runtime.setSession(null);await expect(pending).rejects.toMatchObject({name:"AbortError"});expect(Object.keys(await forms.readPublic(scope.workspaceId,row.id,signal()))).toEqual(["id","workspaceId","published"]);runtime.setSession("preview-a");let current=ledgerScope(runtime);expect(forms.current(current,row.id)).toEqual(retained);expect((await invoices.read(current,signal())).documents.find(value=>value.id===paid.id)).toEqual(paid);
  runtime.openSession({id:"preview-user-99",name:"Member",role:"member",workspaces:[{id:"studio-a",name:"Studio A"}]});current=ledgerScope(runtime);expect(forms.current(current,row.id)).toEqual(retained);await expect(forms.publishForm(current,row.id,2,2,"member",signal())).rejects.toThrow("owner");
  runtime.setSession("preview-a");runtime.setWorkspace("studio-a-two");current=ledgerScope(runtime);expect(forms.current(current,row.id)).toBeNull();runtime.setWorkspace("studio-a");current=ledgerScope(runtime);expect(forms.current(current,row.id)).toEqual(retained);
  const resetPending=forms.saveContent(current,row.id,{...retained!.content,title:"Must not persist"},2,"reset",signal());runtime.reset();await expect(resetPending).rejects.toMatchObject({name:"AbortError"});runtime.setSession("preview-a");current=ledgerScope(runtime);expect((await forms.read(current,signal())).forms).toEqual([]);expect((await forms.read(current,signal())).responses).toEqual([]);
},20000);
