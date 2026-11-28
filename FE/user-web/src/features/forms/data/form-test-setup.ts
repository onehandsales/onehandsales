import { createPreviewRuntime } from "@/mocks/create-preview-runtime";
import { createClientStore } from "@/features/clients";
import { createProjectStore } from "@/features/projects";
import { createTeamStore } from "@/features/team";
import { createFormStore } from "./create-form-store";
// 기능 : 폼 검증에 독립 메모리 원본과 고정 시계를 제공한다.
export function formSetup(now: () => number = () => Date.UTC(2024, 1, 8, 11, 15)) { const runtime = createPreviewRuntime(); const clients = createClientStore(runtime); const team = createTeamStore(runtime); const projects = createProjectStore(runtime, clients, team); clients.connect(); team.connect(); projects.connect(); const store = createFormStore(runtime, clients, projects, now); store.connect(); runtime.setSession("preview-a"); const state = runtime.getSnapshot(); return { runtime, store, clients, projects, scope: { actorId: state.session!.id, workspaceId: state.workspaceId!, revision: state.revision } }; }
// 기능 : 각 폼 명령에 독립적인 취소 신호를 제공한다.
export function formSignal() { return new AbortController().signal; }
