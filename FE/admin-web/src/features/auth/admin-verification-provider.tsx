import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { useLocation, useNavigate, useNavigationType, type Location } from "react-router-dom";
import { AdminFailure, verifyAdmin, type AdminTransport, type VerifiedAdmin } from "./api/verify-admin";
import { VerificationContext } from "./verification-context";

// 역할 : 검증된 자격과 표시값은 최초 홈 방문 하나에만 귀속합니다.
type Session = { token: string; user: VerifiedAdmin; home: Location | null };

// 기능 : 인스턴스마다 요청·자격·방문을 분리하고 현재 제출에서 홈으로 한 번만 인계합니다.
export function AdminVerificationProvider({ config, children }: {
  config: AdminTransport;
  children: ReactNode;
}) {
  const location = useLocation();
  const action = useNavigationType();
  const navigate = useNavigate();
  const visit = useRef(location);
  const current = useRef<AbortController | null>(null);
  const session = useRef<Session | null>(null);
  const [formVersion, resetForm] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [home, setHome] = useState<{ visit: Location; user: VerifiedAdmin } | null>(null);

  // 기능 : 지연된 성공과 예외가 채택되지 않도록 취소 신호보다 먼저 표지를 제거한다.
  const invalidate = useCallback(() => {
    const request = current.current;
    current.current = null;
    session.current = null;
    request?.abort();
  }, []);

  // 기능 : 새 입력을 편집할 때만 입력 필드의 수명을 유지한다.
  const clear = useCallback((editing = false) => {
    invalidate();
    setPending(false);
    setHome(null);
    setError(null);
    if (!editing) resetForm(v => v + 1);
  }, [invalidate]);

  // 1. 렌더 시에는 방문이 같은 홈만 공개하고, 새 방문은 표시 직전에 별도로 판정한다.
  // 기능 : 성공한 제출에서 이어진 최초 홈만 허용하고 그 외의 방문을 정리한다.
  useLayoutEffect(function enterVisit() {
    if (visit.current === location) return;
    visit.current = location;
    const verified = session.current;
    if (verified && !verified.home && action === "REPLACE" && location.pathname === "/" &&
        !location.search && !location.hash && location.state === null) {
      verified.home = location;
      setHome({ visit: location, user: verified.user });
      setPending(false);
      resetForm(v => v + 1);
    } else clear();
  }, [location, action, clear]);

  // 2. 브라우저가 이전 DOM을 보관하기 전과 기록을 복구할 때 보호 표시와 입력을 닫는다.
  // 기능 : 기록 이동과 페이지 복원에 필요한 구독을 현재 앱에 한정한다.
  useLayoutEffect(function watchVisit() {
    // 기능 : 복원 직전의 자격이나 이전 방문의 비밀 입력을 남기지 않는다.
    const leave = () => flushSync(() => clear());
    // 기능 : 최초 로드와 저장된 페이지 복원을 구분한다.
    const restore = (event: PageTransitionEvent) => { if (event.persisted) leave(); };
    window.addEventListener("pagehide", leave);
    window.addEventListener("pageshow", restore);
    window.addEventListener("popstate", leave, true);
    // 기능 : 이전 구독과 시도를 정리하고 새 구독과 분리한다.
    return function releaseVisit() {
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", restore);
      window.removeEventListener("popstate", leave, true);
      invalidate();
    };
  }, [clear, invalidate]);

  // 기능 : 첫 제출의 동기 잠금부터 성공 이동 요청까지 같은 방문과 시도만 허용한다.
  async function submit(input: string) {
    if (visit.current !== location || location.pathname !== "/login" || current.current || session.current) return;
    // 1. 렌더 전 연속 제출을 막는다. 같은 문자열을 다시 제출해도 별도 시도다.
    const request = new AbortController();
    current.current = request;
    setError(null);
    setPending(true);
    try {
      // 2. 검증된 값만 메모리에 채택하고 복귀 경로는 외부 상태에서 읽지 않는다.
      const user = await verifyAdmin(config, input, request.signal);
      if (request !== current.current || visit.current !== location) return;
      session.current = { token: input.trim(), user, home: null };
      resetForm(v => v + 1);
      void navigate("/", { replace: true });
      if (current.current === request) current.current = null;
    } catch (failure) {
      // 3. 이전 finally로 새 대기를 해제하지 않는다. 현재 실패에서만 재입력을 안내한다.
      if (request !== current.current || visit.current !== location) return;
      clear();
      setError(failure instanceof AdminFailure ? failure.message : new AdminFailure("protocol").message);
    }
  }

  // 기능 : 현재 세션과 입력만 지우고 고정 로그인 화면으로 돌아간다.
  function logout() {
    clear();
    void navigate("/login", { replace: true });
  }

  // 기능 : 편집한 새 입력은 남기고 이전 시도의 판정과 대기만 폐기한다.
  function edit() {
    clear(true);
  }

  const user = home?.visit === location ? home.user : null;
  return (
    <VerificationContext.Provider value={{
      user, pending, moving: pending && location.pathname === "/",
      error, formVersion, edit, submit, logout,
    }}>
      {children}
    </VerificationContext.Provider>
  );
}
