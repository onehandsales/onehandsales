import { useLocale } from "@/lib/i18n/use-locale";
import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { readFormProjectOrigin } from "../model/form-project-origin";
import { useForms } from "../hooks/use-forms";

// 기능 : 실제 공유·응답 관계가 있는 프로젝트에서 연 폼만 원래 프로젝트 방문으로 복귀시킨다.
export function FormReturn({ formId, search, disabled, guard }: { formId: string; search: string; disabled?: boolean; guard(event: MouseEvent<HTMLAnchorElement>): void }) {
  const { t } = useLocale();
  const query = useForms(), location = useLocation();
  const origin = readFormProjectOrigin(location.state, query.scope, formId, query.data ?? query.retained);
  return <Link onClick={guard} aria-disabled={disabled || undefined} to={origin ?? { pathname: "/app/forms", search, hash: location.hash }} state={origin ? origin.state : location.state}>{origin ? t({ key: "formEditor.backProject" }) : t({ key: "formEditor.backForms" })}</Link>;
}
