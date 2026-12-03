import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authReturnQuery, usePreviewEnvironment } from "@/features/preview";
import type { PublicIntent } from "@/features/public-web";
import { useMockAuth } from "../data/auth-context";
import { validateSignup } from "../model/auth-validation";
import type { AuthAccount } from "../model/auth-types";
import { useAuthEntry, type AuthEntrySource } from "./use-auth-entry";

// 기능 : 가입 초안·검증·취소 가능한 제출을 페이지 수명에 묶고 선택한 인계만 새 세션으로 전달한다.
export function useSignup(source: AuthEntrySource, intent?: PublicIntent) {
  const { store, state: auth } = useMockAuth(); const { state, runtime } = usePreviewEnvironment(); const navigate = useNavigate(); const location = useLocation();
  const [email, setEmail] = useState(intent?.email ?? ""); const [name, setName] = useState(""); const [password, setPassword] = useState(""); const [captcha, setCaptcha] = useState(false);
  const [focusAttempt, setFocusAttempt] = useState(0);
  const [errors, setErrors] = useState<ReturnType<typeof validateSignup>>({}); const [failure, setFailure] = useState(""); const [pending, setPending] = useState(false);
  const previousRevision = useRef(state.revision);
  const entry = useAuthEntry(source);
  const request = useRef<AbortController | null>(null); const composing = useRef(false);
  // 기능 : 취소·편집·페이지 이탈에서 이전 제출의 결과를 무효화한다.
  function cancel() { if (!entry.isCurrent()) return; request.current?.abort(); request.current = null; setPending(false); }
  // 기능 : 제출 오류가 표시되면 첫 잘못된 입력으로 초점을 옮긴다.
  useEffect(function focusInvalidField() { if (focusAttempt > 0) document.querySelector<HTMLInputElement>(".auth-signup input[aria-invalid=true]")?.focus(); }, [focusAttempt]);
  // 기능 : 이전 세션의 비밀번호·진행 상태를 새 실행 범위에 노출하지 않는다.
  useEffect(function resetScope() { request.current = null; composing.current = false; setPending(false); setPassword(""); setCaptcha(false); setFailure(""); if (previousRevision.current !== state.revision) { setName(""); setEmail(""); setErrors({}); } previousRevision.current = state.revision; }, [state.revision]);
  // 기능 : 시나리오 변경과 화면 이탈 뒤 늦은 제출을 폐기한다.
  useEffect(function cancelChangedScenario() { request.current = null; setPending(false); }, [auth.scenario, entry.lifetime]);
  // 기능 : 공급자나 가입 화면 자체가 제거되면 명시적 취소와 같이 이전 완료 이동도 폐기한다.
  useEffect(function disposeSignup() { return function abortOnLeave() { request.current?.abort(); }; }, []);
  // 기능 : 입력 수정은 실패 안내를 지우고 이전 요청을 취소하되 다른 필드를 보존한다.
  function edit(field: "email" | "name" | "password", value: string) { if (!entry.isCurrent()) return; cancel(); setFailure(""); if (field === "email") setEmail(value); else if (field === "name") setName(value); else setPassword(value); setErrors(previous => ({ ...previous, [field]: undefined })); }
  // 기능 : 로컬 봇 확인을 바꾸면 이전 제출과 해당 오류를 해제하고 다른 입력은 보존한다.
  function editCaptcha(value: boolean) { if (!entry.isCurrent()) return; cancel(); setFailure(""); setCaptcha(value); setErrors(previous => ({ ...previous, captcha: undefined })); }
  // 기능 : 검증을 통과한 가상 계정만 생성하고 미수록 소셜 분기는 명시적인 샘플 선택을 사용한다.
  async function submit(method: AuthAccount["method"] = "password") {
    if (!entry.isCurrent() || request.current || composing.current) return;
    // 1. 화면 입력과 선택 인계를 제출 시점에 고정하고 중복 실행을 잠근다.
    const social = method !== "password";
    const submitted = { email: social ? "google-preview@example.test" : email, name: social ? "Google Preview" : name, password, method, intent };
    const validation = validateSignup(submitted.email, submitted.name, social ? "LocalSocial123!" : password, social || captcha);
    setErrors(validation); setFailure(""); if (Object.keys(validation).length) { setFocusAttempt(previous => previous + 1); return; }
    const controller = new AbortController(); request.current = controller; setPending(true);
    const signal = AbortSignal.any([controller.signal, entry.lifetime.controller.signal]);
    // 2. 사용자 취소와 이력·범위의 취소 신호를 합쳐 기존 목 저장소에 전달한다.
    try {
      const result = await store.register(submitted, state.revision, signal);
      // 3. 성공 commit 자체의 범위 변경만 허용하고 외부 변경·방문 이탈의 완료 이동은 버린다.
      const current = runtime.getSnapshot();
      if (controller.signal.aborted || !entry.isSameEntry() || (result.kind === "session" ? current.revision !== result.committedRevision || current.session?.id !== result.account.id : signal.aborted)) return;
      setPassword(""); void navigate((result.kind === "verify-email" ? "/verify-email" : "/onboarding") + authReturnQuery(location.search), { replace: true, state: result.kind === "verify-email" ? location.state : undefined });
    } catch (error) { if (!signal.aborted && entry.isCurrent() && !(error instanceof DOMException && error.name === "AbortError")) setFailure(error instanceof Error ? error.message : "Unable to create this local account."); }
    finally { if (request.current === controller) { request.current = null; setPending(false); } }
  }
  // 이유 : 범위 초기화 효과가 실행되기 전 렌더에도 이전 사용자의 폼을 표시하지 않는다.
  const visible = previousRevision.current === state.revision;
  return { email: visible ? email : "", name: visible ? name : "", password: visible ? password : "", captcha: visible && captcha, editCaptcha, errors: visible ? errors : {}, failure: visible ? failure : "", pending: visible && pending, composing, edit, submit, cancel, entry };
}
