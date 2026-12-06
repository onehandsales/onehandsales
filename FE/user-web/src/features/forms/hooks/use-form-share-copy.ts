import { useEffect, useRef, useState } from "react";

// 기능 : 복사 Promise를 현재 탭·코드의 수명에 연결하고 렌더 전 중복 호출을 잠근다.
export function useFormShareCopy(key: object, value: string, label: string, canUse: () => boolean) {
  const request = useRef<object | null>(null); const currentKey = useRef(key); currentKey.current = key;
  const [result, setResult] = useState({copy:"", copyError:"", copying:false});
  useEffect(function bindCopy() { request.current = null; setResult({copy:"",copyError:"",copying:false}); return function dispose(){ request.current = null; }; }, [key]);
  // 기능 : 실제 API 완료가 현재 요청과 같을 때만 결과를 표시한다.
  async function copyValue() {
    if (!canUse() || currentKey.current !== key || request.current) return;
    const token = {}; request.current = token; setResult({copy:"",copyError:"",copying:true});
    try { if (!navigator.clipboard?.writeText) throw new Error("Unavailable"); await navigator.clipboard.writeText(value); if (canUse() && currentKey.current === key && request.current === token) setResult({copy:label,copyError:"",copying:false}); }
    catch { if (canUse() && currentKey.current === key && request.current === token) setResult({copy:"",copyError:"Copy failed or permission was denied. Select and copy the text manually.",copying:false}); }
    finally { if (request.current === token) { request.current = null; if (currentKey.current === key) setResult(previous=>({...previous,copying:false})); } }
  }
  return {...result, copyValue};
}
