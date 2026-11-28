import { useEffect, useRef, useState } from "react";
// 기능 : 현재 카드/공유 모달의 실제 클립보드 결과만 표시하고 이탈 후 늦은 결과를 폐기한다.
export function useEventCopy(url: string) {
  const lifetime = useRef({ token: 0, busy: false }); const [pending, setPending] = useState(false); const [message, setMessage] = useState(""); const [error, setError] = useState("");
  // 기능 : 링크·유형·화면 수명 종료 시 이전 복사 성공을 재사용하지 않는다.
  useEffect(function bindLifetime() { const current = lifetime.current; setPending(false); setMessage(""); setError(""); return function cleanup() { current.token++; current.busy = false; }; }, [url]);
  // 기능 : 브라우저 권한과 Promise 완료를 확인한 뒤에만 복사 성공을 알린다.
  async function copy() { if (lifetime.current.busy) return; lifetime.current.busy = true; const expected = ++lifetime.current.token; setPending(true); setMessage(""); setError(""); try { if (!navigator.clipboard?.writeText) throw new Error("Unavailable clipboard"); await navigator.clipboard.writeText(url); if (lifetime.current.token === expected) setMessage("Booking page URL copied to clipboard"); } catch { if (lifetime.current.token === expected) setError("Copy failed or permission was denied. Select and copy the URL manually."); } finally { if (lifetime.current.token === expected) { lifetime.current.busy = false; setPending(false); } } }
  // 기능 : 현재 작업의 복사 결과 안내를 닫는다.
  function dismiss() { setMessage(""); setError(""); }
  return { copy, pending, message, error, dismiss };
}
