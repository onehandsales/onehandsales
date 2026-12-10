import type { ComponentPropsWithRef } from "react";
import { LoaderCircle } from "lucide-react";
import { clsx } from "clsx";
import { useLocale } from "@/lib/i18n/use-locale";
import type { FieldText } from "./use-field-presentation";
type ButtonProps = ComponentPropsWithRef<"button"> & { variant?: "primary" | "secondary" | "quiet" | "danger"; pending?: boolean; pendingLabel?: FieldText };
// 기능 : 버튼의 의미·초점·로딩 이름을 유지하고 저장 중 추가 조작을 차단한다.
export function Button({ variant = "primary", pending = false, pendingLabel, disabled, className, type = "button", children, ...props }: ButtonProps) {
  const { t } = useLocale();
  const busyLabel = typeof pendingLabel === "string" ? pendingLabel : pendingLabel ? t(pendingLabel) : undefined;
  return <button {...props} type={type} className={clsx("button", "button--" + variant, className)}
    disabled={disabled || pending} aria-busy={pending || props["aria-busy"]}>
    {pending && <LoaderCircle size={20} strokeWidth={1.75} className="ui-icon button__spinner" aria-hidden="true" />}
    <span className="button__label">{pending && busyLabel ? busyLabel : children}</span>
    {pending && !busyLabel && <span className="sr-only">{t({ key: "common.loading" })}</span>}
  </button>;
}
