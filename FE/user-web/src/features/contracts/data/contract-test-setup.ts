import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createProjectStore } from "@/features/projects";
import { createTeamStore } from "@/features/team";
import { createAuthStore } from "@/features/mock-auth";
import { createCompanyStore } from "@/features/company-setup/data/create-company-store";
import { createContractStore } from "./create-contract-store";
// 기능 : 계약 검증에 기존 도메인과 동일한 가상 사용자·작업공간을 제공한다.
export function contractSetup(now: () => number = () => Date.UTC(2026,10,28,23,30)) { const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); const auth = createAuthStore(runtime); const company = createCompanyStore(runtime, auth); const store = createContractStore(runtime, clients, projects, company, auth, now); clients.connect(); team.connect(); projects.connect(); company.connect(); store.connect(); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); return { runtime, clients, projects, company, team, auth, store, scope: { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision } }; }
// 기능 : 각 조회에 독립적인 취소 신호를 제공한다.
export function contractSignal() { return new AbortController().signal; }
