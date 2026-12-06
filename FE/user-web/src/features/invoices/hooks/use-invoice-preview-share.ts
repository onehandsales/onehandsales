import { useEffect, useRef, useState } from "react";
import { useInvoiceEntry } from "./use-invoice-entry";
// 기능 : 현재 보호된 문서의 복사 요청만 실행하고 이전 방문의 완료/정리를 무시한다.
export function useInvoicePreviewShare(url: string, available: () => boolean) {
  const entry = useInvoiceEntry(); const [notice, setNotice] = useState(""); const [error, setError] = useState(""); const [pending, setPending] = useState(false); const request = useRef<object | null>(null); const alive = useRef(true);
  // 기능 : 닫힌 공유 창의 결과를 폐기하고 StrictMode의 다음 정상 열기를 허용한다.
  useEffect(function lifetime() { alive.current = true; return () => { alive.current = false; request.current = null; }; }, [entry, url]);
  // 기능 : 실제 이력/권한/조회 변경 직후 이전 복사를 거부한다.
  function current() { return alive.current && entry.isCurrent() && available(); }
  // 기능 : 첫 요청만 복사하고 성공/거부를 분리하며 새 요청의 잠금을 해제하지 않는다.
  async function copy() {
    if (!current() || request.current) return; const token = {}; request.current = token; setPending(true); setNotice(""); setError("");
    try { if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable"); await navigator.clipboard.writeText(url); if (current() && request.current === token) setNotice("Local preview link copied."); }
    catch { if (current() && request.current === token) setError("Copy failed or permission was denied. Select and copy the link manually."); }
    finally { if (request.current === token) { request.current = null; if (alive.current && entry.isCurrent()) setPending(false); } }
  }
  return { copy, notice, error, pending, current };
}
