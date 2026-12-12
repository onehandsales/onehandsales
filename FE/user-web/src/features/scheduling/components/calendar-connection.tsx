import { useLocale } from "@/lib/i18n/use-locale";
import { OneHandBrand } from "@/components/ui/onehand-brand";
import { Dialog } from "@/components/ui/dialog";
import type { PreviewScope } from "@/features/preview";
import { Apple,Mail,Square } from "lucide-react";
import { useCalendarConnection } from "../hooks/use-calendar-connection";
// 기능 : 제공자 선택·목 동의·연결 실패를 표시하고 외부 인증 없이 연결 의도를 전달한다.
export function CalendarConnection({ scope, onClose, onConnected, canWrite }: { scope: PreviewScope; onClose: () => void; onConnected: () => void; canWrite: () => boolean }) {
  const { t, locale } = useLocale();
  const state = useCalendarConnection(scope, onConnected, onClose, canWrite);
  return <Dialog className={`calendar-dialog ${state.provider === "Google" ? "calendar-consent" : ""}`} title={state.provider === "Google" ? t({ key: "schedule.googleTitle" }) : t({ key: "schedule.chooseProvider" })} onClose={state.close} canRestoreFocus={state.canRestoreFocus}>
    <div onKeyDownCapture={state.keyDown} onCompositionStart={state.composition.start} onCompositionEnd={state.composition.end}>
    {!state.provider || state.provider !== "Google" ? <><div className="calendar-providers">{["Google", "Apple", "Office 365", "Exchange", "Outlook.com"].map(provider => <button type="button" key={provider} aria-pressed={state.provider === provider} onClick={() => state.chooseProvider(provider)}>{provider === "Google" ? <img src="/bonsai-auth/google.png" alt="" /> : provider === "Apple" ? <Apple aria-hidden="true" /> : provider === "Office 365" ? <Square aria-hidden="true" /> : <Mail aria-hidden="true" />}<span>{provider}</span></button>)}</div>{state.provider && <p role="status">{t({ key: "schedule.providerUnavailable" })}</p>}</> : <div className="calendar-consent-body"><OneHandBrand /><p>{t({ key: "schedule.calendarHelp" })}</p><img src="/bonsai-auth/google.png" alt="Google" /><label><input type="checkbox" checked={state.consent} disabled={state.pending || state.attempted || !canWrite()} onChange={event => state.setConsent(event.target.checked)} /> {t({ key: "schedule.consent" })}</label>{state.error && <p role="alert">{locale === "en" ? state.error : t({ key: "schedule.error" })}</p>}<button type="button" className="scheduling-primary" disabled={!state.consent || state.pending || !canWrite()} onClick={() => void state.submit()}>{state.pending ? t({ key: "schedule.connecting" }) : t({ key: "schedule.linkGoogle" })}</button></div>}
  </div></Dialog>;
}
