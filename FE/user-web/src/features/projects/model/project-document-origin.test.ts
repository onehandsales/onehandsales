import { expect, it } from "vitest";
import { readProjectDocumentOrigin } from "./project-document-origin";

const scope = { actorId: "alex", workspaceId: "studio-a" };
const projectId = "studio-a:project-1";
const origin = { ...scope, projectId, pathname: "/app/projects/studio-a%3Aproject-1", search: "?tab=Overview&keep=yes", hash: "#documents", state: { retained: true } };

// 기능 : 같은 사용자와 프로젝트에서 시작한 방문만 query·hash·원래 이력 상태로 복구한다.
it("restores the complete project document origin", () => {
  expect(readProjectDocumentOrigin({ projectDocumentOrigin: origin }, scope, projectId)).toEqual(origin);
});

// 기능 : 다른 사용자·작업공간·프로젝트와 잘못된 목적지를 복귀 이력으로 채택하지 않는다.
it.each([
  { actorId: "blair" }, { workspaceId: "studio-b" }, { projectId: "other" },
  { pathname: "https://example.test" }, { pathname: "/app/settings" },
  { search: "invalid" }, { hash: "invalid" }, { search: null },
])("rejects a mismatched or malformed project origin %j", patch => {
  expect(readProjectDocumentOrigin({ projectDocumentOrigin: { ...origin, ...patch } }, scope, projectId)).toBeNull();
});

// 기능 : 직접 문서 진입이나 과거 경로 문자열만 있을 때는 정상 문서 목록 복귀를 유지한다.
it("does not infer a project origin from an unrelated history value", () => {
  for (const state of [null, {}, "/app/projects/studio-a%3Aproject-1", { proposalReturnTo: origin.pathname }, { projectDocumentOrigin: true }]) {
    expect(readProjectDocumentOrigin(state, scope, projectId)).toBeNull();
  }
});

// 기능 : 라우터가 허용하는 인코딩·대소문자·끝 슬래시를 보존하고 잘못된 인코딩은 거부한다.
it.each(["/app/projects/studio-a:project-1", "/APP/PROJECTS/studio-a%3aproject-1/"])("accepts a matching route spelling %s", pathname => {
  expect(readProjectDocumentOrigin({ projectDocumentOrigin: { ...origin, pathname } }, scope, projectId)?.pathname).toBe(pathname);
});
it("rejects a malformed encoded project path", () => {
  expect(readProjectDocumentOrigin({ projectDocumentOrigin: { ...origin, pathname: "/app/projects/%E0%A4" } }, scope, projectId)).toBeNull();
});
