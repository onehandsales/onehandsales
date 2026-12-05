import { expect, it } from "vitest";
import { contractSetup, contractSignal as signal } from "./contract-test-setup";
import { initialContractBasics } from "../model/contract-basics";
import { initialContractPayment } from "../model/contract-payment";
import { createTaskStore } from "@/features/tasks";
import { createTimeStore } from "@/features/time-tracking";
import { createInvoiceStore } from "@/features/invoices";
import { createFormStore } from "@/features/forms";
import { createServiceStore } from "@/features/services";
import { createBookkeepingStore, ledgerView } from "@/features/bookkeeping";
import { emptyExpenseFilters } from "@/features/bookkeeping/model/expense-filters";
import { createProposalStore, createProposalAutomationStore } from "@/features/proposals";
import { proposalEmailDraft } from "@/features/proposals/model/proposal-delivery";
import { createSchedulingStore } from "@/features/scheduling";
import { createDashboardStore } from "@/features/dashboard";
import { dashboardActivities, dashboardTimeline } from "@/features/dashboard/model/dashboard-values";
import { createSearchStore, searchSources } from "@/features/global-search";

// 기능 : 계약 생성·투어·전환·목 서명을 연결하고 실제 참조 사건·격리·이전 모든 업무 원본을 보존한다.
it("G40–G43 final connects one contract ID without changing proposal automation receipts CSV or time", async () => {
  const now = () => Date.UTC(2026, 11, 6), s = contractSetup(now);
  const tasks = createTaskStore(s.runtime, s.projects, s.team), time = createTimeStore(s.runtime, s.projects, tasks, s.team, now);
  const invoices = createInvoiceStore(s.runtime, s.projects, s.clients, { now }), forms = createFormStore(s.runtime, s.clients, s.projects);
  const services = createServiceStore(s.runtime), proposals = createProposalStore(s.runtime, s.clients, s.projects, s.company, s.auth, now);
  const ledger = createBookkeepingStore(s.runtime, invoices, s.projects, s.clients), scheduling = createSchedulingStore(s.runtime, now);
  const automation = createProposalAutomationStore(s.runtime, proposals, scheduling, now);
  const dashboard = createDashboardStore(s.runtime, { projects: s.projects, tasks, time, invoices, forms, proposals, contracts: s.store }, now);
  const search = createSearchStore(s.runtime, searchSources({ clients: s.clients, projects: s.projects, tasks, invoices, proposals, contracts: s.store }));
  const stops = [tasks, time, invoices, forms, services, proposals, ledger, scheduling, automation, dashboard, search].map(store => store.connect());
  try {
    const invoice = await invoices.create(s.scope, { ...invoices.initialDraft(s.scope), clientId: "studio-a:client-doe", projectId: "studio-a:team-project-2", issued: "2024-02-06", due: "2024-02-06" }, "baseline-invoice", signal());
    const priced = await invoices.updateDocument(s.scope, invoice.id, invoice.revision, { ...invoice, content: { ...invoice.content, tax: "0", discount: "0", items: [{ id: `${invoice.id}:item:work`, name: "Work", description: "", quantity: "1", price: "100", unit: "item", service: null }] } }, "baseline-content", signal());
    const payment = { amount: "20", method: "cash" as const, day: "2024-02-06", note: "", notify: false, message: "" };
    const partial = await invoices.recordPayment(s.scope, priced.id, priced.revision, payment, "receipt-one", signal());
    await invoices.recordPayment(s.scope, priced.id, partial.revision, payment, "receipt-two", signal());
    const period = { from: "2024-01-01", to: "2024-02-29", currency: "USD" as const };
    const csv = await ledger.prepareExpenseExport(s.scope, { ...emptyExpenseFilters, ...period }, "before-contract", signal());
    await scheduling.linkCalendar(s.scope, { provider: "google", accountId: "sample-primary", consent: true }, "local-calendar-fixture", signal());
    const event = await scheduling.createType(s.scope, { ...scheduling.newDraft(s.scope), name: "Existing type", slug: "existing-type" }, "event", signal());
    const proposal = await proposals.create(s.scope, { templateId: "proposal-template:creative-design", clientId: "studio-a:client-doe", clientName: "", clientEmail: "", projectId: "studio-a:team-project-2", projectName: "" }, "existing-proposal", signal());
    const sent = await proposals.send(s.scope, proposal.id, proposal.revision, proposalEmailDraft(proposal), "existing-send", signal());
    const accepted = await proposals.accept(s.scope, sent.id, sent.revision, [sent.packages[0]!.id], "existing-accept", signal());
    await automation.create(s.scope, proposal.id, { trigger: "proposal-accepted", action: "schedule-event", eventTypeId: event.id, header: "Existing header", message: "Existing message" }, "rule", signal());
    const rules = automation.current(s.scope, proposal.id);
    time.start(s.scope, "studio-a:task-initial-chat-1"); const timer = time.getSnapshot().timer;
    // 기능 : 계약 외 원본의 전체 ID·금액·날짜·설정과 첨부 메타데이터를 비교할 기준을 읽는다.
    async function sources() { return Promise.all([s.clients.read(s.scope, signal()), s.projects.read(s.scope, signal()), tasks.read(s.scope, signal()), time.read(s.scope, signal()), invoices.read(s.scope, signal()), ledger.read(s.scope, signal()), services.read(s.scope, signal()), forms.read(s.scope, signal()), scheduling.read(s.scope, signal())]); }
    const before = await sources(), totals = ledgerView(before[5], period);
    expect(totals.incomes.filter(row => row.source === "invoice")).toHaveLength(2);
    expect(before[3].entries.map(row => row.seconds).sort((a,b) => a-b)).toEqual([7,3600]);
    expect(before[3].entries.reduce((sum,row) => sum+row.amountMinor,0)).toBe(2004);
    const data = await s.store.read(s.scope, signal()), file = new Blob(["Existing SOW bytes"], { type: "text/plain" });
    const basics = { ...initialContractBasics(data, "studio-a:team-project-2"), templateId: "contract-template:design", region: "CA", businessType: "sole proprietorship", title: "Hidden title", scopeText: "Preserved scope\nsecond line", attachment: { id: "local-sow", name: "scope.txt", file } };
    const input = { ...initialContractPayment(), rate: "31.25", deposit: "0", autoSend: true };
    s.store.setScenario("write-error"); const abort = new AbortController(); const cancelled = s.store.create(s.scope, basics, input, "cancel", abort.signal); abort.abort(); await expect(cancelled).rejects.toMatchObject({ name: "AbortError" });
    await expect(s.store.create(s.scope, basics, input, "contract", signal())).rejects.toThrow("preserved");
    const [row, replay] = await Promise.all([s.store.create(s.scope, basics, input, "contract", signal()), s.store.create(s.scope, basics, input, "contract", signal())]); expect(replay).toEqual(row);
    const other = await s.store.create(s.scope, basics, input, "other-contract", signal());
    expect(row.basics.title).toBe(""); expect(row.basics.attachment!.file).toBe(file); row.basics.attachment!.name = "Caller metadata"; expect(s.store.current(s.scope,row.id)!.basics.attachment!.name).toBe("scope.txt");
    const pristine = s.store.current(s.scope,row.id)!;
    const initialEvents = dashboardActivities(await dashboard.read(s.scope,signal())).filter(item => item.targetId === row.id);
    expect(initialEvents).toHaveLength(1); s.store.moveTour(s.scope,row.id,"next");s.store.moveTour(s.scope,row.id,"next");s.store.moveTour(s.scope,row.id,"finish"); expect(s.store.current(s.scope,row.id)).toEqual(pristine);
    const converted = await s.store.convert(s.scope,row.id,row.revision,"convert",signal()); expect(converted).toEqual({...pristine,type:"Fully Editable",revision:1});
    expect(dashboardActivities(await dashboard.read(s.scope,signal())).filter(item => item.targetId === row.id)).toEqual(initialEvents);
    const signed = await s.store.sign(s.scope,row.id,converted.revision,"최종 작성자","sign",signal()); expect(await s.store.sign(s.scope,row.id,converted.revision,"최종 작성자","sign",signal())).toEqual(signed);
    expect(signed).toMatchObject({id:row.id,status:"Finalized",type:"Fully Editable",sentAt:null,customerSignature:null,signature:{actorId:s.scope.actorId,contractId:row.id,mode:"local-mock",signedAt:now()}});
    expect(signed.basics).toEqual(pristine.basics);expect(signed.body).toBe(pristine.body);expect(signed.payment).toEqual(pristine.payment);expect(signed.branding).toEqual(pristine.branding);expect(s.store.current(s.scope,other.id)).toEqual(other);
    const overview = await dashboard.read(s.scope,signal()), events = dashboardActivities(overview).filter(item => item.targetId===row.id);
    expect(events).toHaveLength(2);expect(events.some(item => item.id===`contract:${row.id}:${signed.signature!.id}`)).toBe(true);
    expect(dashboardTimeline(overview).find(item=>item.id===`contract:${row.id}`)).toMatchObject({status:"Finalized",dateLabel:"Drafted",path:`/app/contracts/${encodeURIComponent(row.id)}`});
    expect((await search.catalog(s.scope,signal())).find(item=>item.id===row.id)).toMatchObject({kind:"Contract",detail:"Finalized",path:`/app/contracts/${encodeURIComponent(row.id)}`});
    expect(dashboardActivities(await dashboard.read(s.scope,signal())).filter(item=>item.targetId===row.id)).toEqual(events);
    expect(await sources()).toEqual(before);expect(ledgerView(await ledger.read(s.scope,signal()),period)).toEqual(totals);expect(await ledger.readExpenseExport(s.scope,"before-contract",signal())).toEqual(csv);
    expect(time.getSnapshot().timer).toEqual(timer);expect(proposals.current(s.scope,proposal.id)).toEqual(accepted);expect(automation.current(s.scope,proposal.id)).toEqual(rules);
    // 기능 : 사용자·작업공간 변경 직후 현재 범위만 사용해 보존과 Reset 초기화를 확인한다.
    function scope() { const state=s.runtime.getSnapshot();return {actorId:state.session!.id,workspaceId:state.workspaceId!,revision:state.revision}; }
    s.runtime.setWorkspace("studio-a-two");expect(s.store.current(scope(),row.id)).toBeNull();await expect(s.store.sign(s.scope,row.id,1,"Old scope","stale",signal())).rejects.toThrow();
    s.runtime.setWorkspace("studio-a");expect(s.store.current(scope(),row.id)).toEqual(signed);
    s.runtime.openSession({id:"preview-a",name:"Member",role:"member",workspaces:[{id:"studio-a",name:"Studio"}]});expect(s.store.current(scope(),row.id)).toEqual(signed);await expect(s.store.sign(scope(),other.id,0,"Member","member",signal())).rejects.toThrow("owner");
    s.runtime.setSession(null);s.runtime.setSession("preview-a");expect(s.store.current(scope(),row.id)).toEqual(signed);expect(s.store.tour(scope(),row.id)).toEqual({step:2,closed:true,finished:true});expect(time.getSnapshot().timer).toBeNull();expect(automation.current(scope(),proposal.id)).toEqual(rules);
    s.runtime.reset();s.runtime.setSession("preview-a");expect((await s.store.read(scope(),signal())).contracts).toHaveLength(0);expect(()=>s.store.tour(scope(),row.id)).toThrow("unavailable");
  } finally { stops.reverse().forEach(stop=>stop()); }
},20000);
