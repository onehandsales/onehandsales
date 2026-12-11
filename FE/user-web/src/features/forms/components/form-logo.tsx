import { useLocale } from "@/lib/i18n/use-locale";
import { useObjectUrl } from "@/lib/use-object-url";
import type { FormSettings } from "../model/form-types";
// 기능 : 로컬 로고의 표시·정렬만 담당하고 파일 업로드나 회사 로고 변경을 하지 않는다.
export function FormLogo({ settings, placeholder = false }: { settings: FormSettings; placeholder?: boolean }) {
  const { t } = useLocale();
  const url = useObjectUrl(settings.logo?.file ?? null);
  if (!settings.displayLogo || (!url && !placeholder)) return null;
  return <div className="form-logo-placeholder" style={{ marginLeft: settings.logoAlignment === "left" ? 0 : "auto", marginRight: settings.logoAlignment === "right" ? 0 : "auto" }}>{url ? <img src={url} alt={t({ key: "formEditor.logo" })} /> : t({ key: "formEditor.addLogo" })}</div>;
}
