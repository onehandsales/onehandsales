import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuthEntry, useMockAuth, type AuthEntrySource } from "@/features/mock-auth";
import { usePreviewEnvironment } from "@/features/preview";
import { useTeamEntry, useTeamStore, type TeamRow } from "@/features/team";

// 기능 : 현재 초대 방문의 입력과 수락을 관리하고 정상 계정 전환만 허용한다.
export function useInvitation(target: TeamRow | null, source: AuthEntrySource) {
  const { store: auth } = useMockAuth(); const { store: team } = useTeamStore();
  const { state, runtime } = usePreviewEnvironment(); const navigate = useNavigate();
  const entry = useAuthEntry(source); const teamEntry = useTeamEntry();
  const [name, setName] = useState(""); const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false); const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null); const composing = useRef(false);
  const account = state.session ? auth.getAccount(state.session.id) : undefined;
  const matches = account?.email.toLowerCase() === target?.email.toLowerCase();
  // 기능 : 안내·링크·검증 도구도 현재 인증 및 팀 방문에서만 조작한다.
  function isCurrentEntry() { return entry.isCurrent() && teamEntry.isCurrent(); }
  // 기능 : 실제 라우터·인증·팀 문맥과 대상 행이 모두 같은 이벤트만 허용한다.
  function isCurrent() {
    if (!isCurrentEntry()) return false;
    const current = target && team.invitation(target.workspaceId, target.id);
    return !!current && current.status === "pending" && current.revision === target?.revision && current.email === target.email;
  }
  // 기능 : 새 방문·범위·초대에서는 입력과 요청 잠금을 정리하고 이전 작업은 취소한다.
  useEffect(function resetEntry() {
    request.current = null; composing.current = false;
    setName(""); setPassword(""); setPending(false); setError("");
  }, [entry.lifetime, teamEntry.lifetime, target?.id]);
  // 기능 : 화면 자체가 제거되면 남아 있는 명시 요청도 취소한다.
  useEffect(function disposeInvitation() { return function abortOnLeave() { request.current?.abort(); }; }, []);
  // 기능 : 진행 중 수락만 중단하고 현재 입력은 명시적인 페이지 취소까지 유지한다.
  function cancelRequest() { if (!isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 현재 방문의 입력 수정은 이전 제출을 취소하고 최신 초안을 보존한다.
  function edit(field: "name" | "password", value: string) { if (!isCurrent()) return; cancelRequest(); setError(""); if (field === "name") setName(value); else setPassword(value); }
  // 기능 : 현재 초대와 입력 snapshot을 저장하고 자체 성공 revision의 허용 프로젝트만 연다.
  async function accept() {
    if (!isCurrent() || !target || request.current || composing.current) return;
    const snapshot = { target: structuredClone(target), name, password };
    const controller = new AbortController(); request.current = controller; setPending(true);
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal, teamEntry.lifetime.controller.signal]);
    try {
      // 기능 : 계정 생성 직전에 같은 초대 revision만 수락한다.
      function claimInvite(acceptedName: string) { signal.throwIfAborted(); return team.accept(snapshot.target, acceptedName); }
      const result = await auth.acceptInvitation(snapshot, state.revision, signal, claimInvite); const current = runtime.getSnapshot();
      // 이유 : 정상 수락의 범위 변경은 신호를 중단하므로 저장 결과 revision과 계정을 별도로 대조한다.
      if (controller.signal.aborted || !entry.isSameEntry() || current.revision !== result.committedRevision || current.session?.id !== result.id) return;
      const projectId = snapshot.target.projectIds[0]; setPassword("");
      void navigate(projectId ? `/app/projects/${encodeURIComponent(projectId)}` : "/app/projects", { replace: true, state: { invitationAccepted: snapshot.target.id, invitationRegistration: !account } });
    } catch (failure) {
      if (!signal.aborted && isCurrent() && !(failure instanceof DOMException && failure.name === "AbortError")) setError(failure instanceof Error ? failure.message : "Unable to accept the invitation.");
    } finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 현재 다른 계정의 로그아웃만 허용하고 성공 시 초대 주소에서 새 입력 수명을 시작한다.
  async function signOut() {
    if (!isCurrent() || request.current) return;
    const controller = new AbortController(); request.current = controller; setPending(true);
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal, teamEntry.lifetime.controller.signal]);
    try {
      const revision = await auth.logout(state.revision, signal);
      if (!controller.signal.aborted && entry.isSameEntry() && runtime.getSnapshot().revision === revision && !runtime.getSnapshot().session) { setPassword(""); setError(""); }
    } catch (failure) { if (!signal.aborted && isCurrent()) setError(failure instanceof Error ? failure.message : "Unable to sign out."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 기능 : 페이지의 명시 취소는 현재 초대의 입력과 처리만 폐기한다.
  function cancel() { if (!isCurrent()) return; cancelRequest(); setName(""); setPassword(""); setError(""); }
  return { name, password, account, matches, pending, error, composing, accept, signOut, cancel, edit, isCurrent, isCurrentEntry, entry, key: `${teamEntry.key}:${entry.lifetime.epoch}:${entry.lifetime.scenario}` };
}
