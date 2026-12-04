import { describe, expect, it } from "vitest";
import { contractSetup, contractSignal as signal } from "@/features/contracts/data/contract-test-setup";
import { initialContractBasics } from "@/features/contracts/model/contract-basics";
import { initialContractPayment } from "@/features/contracts/model/contract-payment";
import { createTaskStore } from "@/features/tasks";
import { createInvoiceStore } from "@/features/invoices";
import { createProposalStore } from "@/features/proposals";
import { createSearchStore } from "./create-search-store";
import { searchSources } from "./search-sources";

// 기능 : 기존 여섯 업무 저장소를 검색 어댑터와 같은 메모리 범위에 연결한다.
function setup() {
  const base = contractSetup();
  const tasks = createTaskStore(base.runtime, base.projects, base.team);
  const invoices = createInvoiceStore(base.runtime, base.projects, base.clients);
  const proposals = createProposalStore(base.runtime, base.clients, base.projects, base.company, base.auth);
  const stores = { clients: base.clients, projects: base.projects, tasks, invoices, proposals, contracts: base.store };
  const search = createSearchStore(base.runtime, searchSources(stores));
  const disconnects = [tasks.connect(), invoices.connect(), proposals.connect(), search.connect()];
  return { ...base, ...stores, search, disconnect: () => disconnects.forEach(disconnect => disconnect()) };
}

describe("G71 real source adapters", () => {
  it("rejects a replaced contract read before consuming the next failure", async () => {
    const s = setup();
    try {
      const old = s.contracts.read(s.scope, signal()); s.contracts.setScenario("read-error");
      await expect(old).rejects.toMatchObject({ name: "AbortError" });
      await expect(s.contracts.read(s.scope, signal())).rejects.toThrow("Unable to load contracts");
      expect((await s.contracts.read(s.scope, signal())).contracts).toEqual([]);
    } finally { s.disconnect(); }
  });
  it("reads all six kinds with encoded IDs without mutating business records", async () => {
    const s = setup();
    try {
      const data = await s.contracts.read(s.scope, signal());
      const contract = await s.contracts.create(s.scope, { ...initialContractBasics(data, "studio-a:team-project-2"), templateId: "contract-template:design", region: "CA", businessType: "corporation", scopeText: "Scope" }, { ...initialContractPayment(), deposit: "0" }, "search-contract", signal());
      const proposal = await s.proposals.create(s.scope, { templateId: "proposal-template:creative-design", clientId: "studio-a:client-doe", clientName: "", clientEmail: "", projectId: "studio-a:team-project-2", projectName: "" }, "search-proposal", signal());
      const before = await Promise.all([s.clients.read(s.scope, signal()), s.projects.read(s.scope, signal()), s.tasks.read(s.scope, signal()), s.invoices.read(s.scope, signal())]);
      const rows = await s.search.catalog(s.scope, signal());
      expect(new Set(rows.map(row => row.kind))).toEqual(new Set(["Client", "Project", "Task", "Invoice", "Contract", "Proposal"]));
      for (const row of rows) expect(row.path).toContain(encodeURIComponent(row.id));
      expect(rows.find(row => row.id === contract.id)?.kind).toBe("Contract");
      expect(rows.find(row => row.id === proposal.id)?.kind).toBe("Proposal");
      expect(await s.search.read(s.scope, "", signal())).toEqual([]);
      expect(await Promise.all([s.clients.read(s.scope, signal()), s.projects.read(s.scope, signal()), s.tasks.read(s.scope, signal()), s.invoices.read(s.scope, signal())])).toEqual(before);
      expect(s.contracts.current(s.scope, contract.id)).toEqual(contract); expect(s.proposals.current(s.scope, proposal.id)).toEqual(proposal);
      const project = before[1][1]!; s.search.viewed(s.scope, "Project", project.id, "detail");
      const context = s.search.getContextKey();
      await s.projects.edit(s.scope, { type: "rename", projectId: project.id, revision: project.revision, name: "Current search name" }, signal());
      expect(s.search.getContextKey()).toBe(context);
      expect((await s.search.read(s.scope, "", signal()))[0]?.title).toBe("Current search name");
    } finally { s.disconnect(); }
  });
  it("does not consume a canceled read failure and excludes only denied domains", async () => {
    const s = setup();
    try {
      s.clients.setScenario("read-error"); const abort = new AbortController();
      const pending = s.search.read(s.scope, "design", abort.signal); abort.abort();
      await expect(pending).rejects.toMatchObject({ name: "AbortError" });
      await expect(s.search.read(s.scope, "design", signal())).rejects.toThrow("Unable to load clients");
      expect((await s.search.read(s.scope, "design", signal())).length).toBeGreaterThan(0);
      s.clients.setScenario("denied"); const rows = await s.search.catalog(s.scope, signal());
      expect(rows.every(row => row.kind !== "Client")).toBe(true); expect(rows.some(row => row.kind === "Project")).toBe(true);
    } finally { s.disconnect(); }
  });
});
