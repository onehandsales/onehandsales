import { companyErrorCopy } from "@/features/company-settings/model/settings-copy";
import { useLocale } from "@/lib/i18n/use-locale";
import { useEffect, useRef } from "react";
import type { ChangeEvent, MouseEvent } from "react";
import { useCompanyLogo } from "@/features/company-settings/hooks/use-company-logo";
import { useCompanyEntry } from "@/features/company-settings/hooks/use-company-entry";
// 기능 : G15와 같은 파일 검증을 재사용하되 브랜드 화면의 파일명·제거 표시로 편집한다.
export function BrandLogoPicker({ file, disabled, onChange, onBusy, onStart }: { file: File | null; disabled: boolean; onChange: (file: File | null) => void; onBusy: (busy: boolean) => void; onStart: () => void }) {
  const { t } = useLocale();
  const input = useRef<HTMLInputElement>(null); const logo = useCompanyLogo(onChange);
  const entry = useCompanyEntry(); const trigger = useRef<HTMLButtonElement>(null); const restore = useRef<HTMLElement | null>(null);
  // 기능 : 제거되거나 비활성 진행 제어에서 유실된 초점만 현재 파일 선택 버튼으로 복원한다.
  useEffect(function restoreFileFocus() { if (!logo.pending && restore.current) { const previous = restore.current; restore.current = null; if (entry.isCurrent() && document.activeElement === document.body && !previous.isConnected) trigger.current?.focus(); } }, [file, logo.pending, logo.error, entry]);
  // 기능 : 현재 로고 제어만 제거하거나 취소하고 실제 저장은 부모의 명시적 저장에 맡긴다.
  function remove(event: MouseEvent<HTMLButtonElement>) { if (!entry.isCurrent() || disabled) return; restore.current = event.currentTarget === document.activeElement ? event.currentTarget : null; logo.remove(); }
  // 기능 : 현재 파일 읽기의 취소 버튼이 없어질 때 초점을 소유했는지 기록한다.
  function cancel(event: MouseEvent<HTMLButtonElement>) { if (!entry.isCurrent() || !logo.cancel()) return; restore.current = event.currentTarget === document.activeElement ? event.currentTarget : null; }
  // 기능 : 이전 방문의 파일 선택창 열기 이벤트를 거부한다.
  function open() { if (entry.isCurrent() && !disabled) input.current?.click(); }
  // 기능 : 파일 읽기 수명 동안 전체 저장을 잠그고 취소·이탈 시 해제한다.
  useEffect(function notifyBusy() { onBusy(logo.pending); return function clearBusy() { onBusy(false); }; }, [logo.pending, onBusy]);
  // 기능 : 새 파일 읽기가 시작되면 이전 브랜드 저장을 취소한다.
  function choose(event: ChangeEvent<HTMLInputElement>) { if (!entry.isCurrent() || disabled) return; const selected = event.currentTarget.files?.[0]; event.currentTarget.value = ""; if (selected) { onStart(); void logo.select(selected); } }
  // 기능 : 실패한 파일을 다시 읽기 전에 진행 중인 이전 저장을 취소한다.
  function retry() { if (!entry.isCurrent() || disabled) return; restore.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; onStart(); logo.retry(); }
  return <div className="brand-logo-picker"><p>{t({ key: "company.brandLogo" })}</p><input hidden ref={input} type="file" aria-label={t({ key: "company.chooseLogo" })} accept="image/png,image/jpeg,image/webp" disabled={disabled} onChange={choose} />
    <div className="brand-file-name"><button ref={trigger} type="button" disabled={disabled} onClick={open}>{file?.name ?? t({ key: "company.addImage" })}</button>{(file || logo.pending) && <button type="button" disabled={disabled} aria-label={t({ key: "company.removeLogo" })} onClick={remove}>×</button>}</div>
    {logo.pending && <p role="status">{t({ key: "company.readingImage" })} <button type="button" onClick={cancel}>{t({ key: "company.cancelImage" })}</button></p>}
    {logo.error && <div className="company-error" role="alert"><p>{companyErrorCopy(logo.error, { key: "company.errLogoRead" }, t)}</p><button type="button" disabled={disabled} onClick={retry}>{t({ key: "company.retryImage" })}</button></div>}
  </div>;
}
