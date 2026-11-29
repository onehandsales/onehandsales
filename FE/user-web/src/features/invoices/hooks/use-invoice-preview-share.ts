import { useEffect, useRef, useState } from "react";
// 기능 : 보호된 로컬 미리보기 URL의 실제 클립보드 결과만 표시하고 늦은 응답을 폐기한다.
export function useInvoicePreviewShare(url: string) {
  const [notice, setNotice] = useState(""); const [error, setError] = useState(""); const [pending, setPending] = useState(false); const generation = useRef(0); const lock = useRef(false);
  // 기능 : 링크 변경·닫기는 이전 복사 결과 수명을 끝낸다.
  useEffect(function lifetime() { const current = ++generation.current; return function discard() { generation.current = current + 1; lock.current = false; }; }, [url]);
  // 기능 : 복사 성공과 권한 거부를 분리하고 중복 요청을 제한한다.
  async function copy() { if (lock.current) return; lock.current = true; const expected = generation.current; setPending(true); setNotice(""); setError(""); try { if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable"); await navigator.clipboard.writeText(url); if (expected === generation.current) setNotice("Local preview link copied."); } catch { if (expected === generation.current) setError("Copy failed or permission was denied. Select and copy the link manually."); } finally { if (expected === generation.current) { setPending(false); lock.current = false; } } }
  return { copy, notice, error, pending };
}
