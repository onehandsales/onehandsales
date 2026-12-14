import { CheckCircle2, CircleAlert, Info, X } from "lucide-react";
import { clsx } from "clsx";
import { useLocale } from "@/lib/i18n/use-locale";
import type { FieldText } from "./use-field-presentation";
// 기능 : 업무가 소유한 결과를 초점 이동/자동 소멸 없이 알리고 명시적으로 닫게 한다.
export function Toast({ message, tone = "success", onDismiss, className }: { message: FieldText; tone?: "success" | "error" | "info"; onDismiss?: () => void; className?: string }) {
  const { t } = useLocale(), Icon = tone === "error" ? CircleAlert : tone === "success" ? CheckCircle2 : Info;
  return <div className={clsx("toast", "toast--" + tone, className)} role={tone === "error" ? "alert" : "status"}>
    <Icon size={20} strokeWidth={1.75} className="ui-icon" aria-hidden="true" /><p>{typeof message === "string" ? message : t(message)}</p>
    {onDismiss && <button type="button" className="toast__close" aria-label={t({ key: "common.dismiss" })} onClick={onDismiss}><X size={20} strokeWidth={1.75} className="ui-icon" aria-hidden="true" /></button>}
  </div>;
}
