import { useEffect, useRef } from "react";
import type { MouseEvent } from "react";
import { useCompanyLogo, useLogoUrl } from "../hooks/use-company-logo";
import { useCompanyEntry } from "../hooks/use-company-entry";
// 기능 : 실제 로컬 파일의 읽기·미리보기·제거·재시도를 저장 버튼과 별도로 표시한다.
export function LogoPicker({ file, disabled, onChange, onBusy }: { file: File | null; disabled: boolean; onChange: (file: File | null) => void; onBusy: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null); const url = useLogoUrl(file); const logo = useCompanyLogo(onChange);
  const entry = useCompanyEntry(); const trigger = useRef<HTMLButtonElement>(null); const restore = useRef(false);
  // 기능 : 제거된 로고 제어의 초점만 선택 버튼으로 복원하고 외부 초점은 보존한다.
  useEffect(function restoreRemovedControl() { if (!file && !logo.pending && restore.current) { restore.current = false; if (entry.isCurrent() && document.activeElement === document.body) trigger.current?.focus(); } }, [file, logo.pending, entry]);
  // 기능 : 현재 파일 제거 버튼을 사용한 경우에만 제거 후 초점 복귀를 예약한다.
  function remove(event: MouseEvent<HTMLButtonElement>) { if (!entry.isCurrent()) return; restore.current = event.currentTarget === document.activeElement; logo.remove(); }
  // 기능 : 현재 방문의 활성 파일 선택 버튼만 로컬 선택창을 연다.
  function choose() { if (entry.isCurrent() && !disabled) input.current?.click(); }
  // 기능 : 파일 읽기 중 회사 전체 저장을 막고 종료 시 잠금을 해제한다.
  useEffect(function notifyReading() { onBusy(logo.pending); return function clearReading() { onBusy(false); }; }, [logo.pending, onBusy]);
  return <div className="company-logo-picker"><p>Upload your company logo</p><input ref={input} type="file" accept="image/png,image/jpeg,image/webp" aria-label="Choose company logo" hidden disabled={disabled} onChange={event => { const selected = event.target.files?.[0]; event.target.value = ""; if (selected) void logo.select(selected); }} />
    <div className="company-logo-tile"><button ref={trigger} type="button" aria-label={logo.pending ? "Choose another company logo" : url ? "Change company logo" : undefined} disabled={disabled} onClick={choose}>{logo.pending ? null : url ? <img src={url} alt="Company logo preview" /> : <>Add An<br />Image</>}</button>{logo.pending && <span role="status" className="sr-only">Reading image…</span>}{(file || logo.pending) && <button type="button" aria-label="Remove company logo" className="company-logo-remove" disabled={disabled} onClick={remove}>×</button>}</div>
    {logo.error && <div role="alert" className="company-error"><p>{logo.error}</p><button type="button" disabled={disabled} onClick={logo.retry}>Retry image</button><button type="button" disabled={disabled} onClick={choose}>Choose another image</button></div>}
  </div>;
}
