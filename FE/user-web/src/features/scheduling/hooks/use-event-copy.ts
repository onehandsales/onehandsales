import { useEffect, useMemo, useState } from "react";
// 기능 : 복사 문자열·조회·방문 수명을 고정하고 현재 요청의 Promise 결과만 표시한다.
export function useEventCopy(url: string, context: string, canUse: () => boolean) {
  const lifetime = useMemo(() => ({ url, context, token: 0, busy: false, active: true }), [url, context]);
  const [result, setResult] = useState({ lifetime, pending: false, message: "", error: "" });
  const token = lifetime.token;
  // 기능 : StrictMode 재구독을 허용하고 종료된 복사 결과와 잠금을 폐기한다.
  useEffect(function bindLifetime() { lifetime.active = true; setResult({ lifetime, pending: false, message: "", error: "" }); return function cleanup() { lifetime.active = false; lifetime.token++; lifetime.busy = false; }; }, [lifetime]);
  // 기능 : 현재 링크와 조회에서 첫 복사만 실행하고 늦은 완료는 새 안내·잠금을 건드리지 않는다.
  async function copy() {
    if (!lifetime.active || !canUse() || lifetime.busy || lifetime.token !== token) return;
    lifetime.busy = true; const expected = ++lifetime.token;
    setResult({ lifetime, pending: true, message: "", error: "" });
    // 기능 : 현재 요청의 결과만 표시한다.
    function current() { return lifetime.active && lifetime.token === expected && canUse(); }
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Unavailable clipboard");
      await navigator.clipboard.writeText(url);
      if (current()) setResult({ lifetime, pending: false, message: "Booking page URL copied to clipboard", error: "" });
    } catch {
      if (current()) setResult({ lifetime, pending: false, message: "", error: "Copy failed or permission was denied. Select and copy the URL manually." });
    } finally { if (lifetime.active && lifetime.token === expected) lifetime.busy = false; }
  }
  // 기능 : 해당 결과의 닫기만 허용하고 이전 닫기가 다음 복사 안내를 지우지 않게 한다.
  function dismiss() { if (!lifetime.active || !canUse() || lifetime.token !== token) return false; lifetime.token++; setResult({ lifetime, pending: false, message: "", error: "" }); return true; }
  const visible = result.lifetime === lifetime && canUse();
  return { copy, pending: visible && result.pending, message: visible ? result.message : "", error: visible ? result.error : "", dismiss };
}
