import { useLocale } from "@/lib/i18n/use-locale";
import type { MouseEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import { readProjectDocumentOrigin } from "@/features/projects/data-access";
import { useForms } from "../hooks/use-forms";

// 기능 : 실제 공유·응답 관계가 있는 프로젝트에서 연 폼만 원래 프로젝트 방문으로 복귀시킨다.
export function FormReturn({ formId, search, disabled, guard }: { formId: string; search: string; disabled?: boolean; guard(event: MouseEvent<HTMLAnchorElement>): void }) {
  const { t } = useLocale();
  const query = useForms(), location = useLocation();
  const projectId = location.state?.projectDocumentOrigin?.projectId;
  const related = typeof projectId === "string" && [query.data?.shares ?? [], query.data?.responses ?? []].some(rows => rows.some(row => row.formId === formId && row.projectId === projectId));
  const origin = related ? readProjectDocumentOrigin(location.state, query.scope, projectId) : null;
  return <Link onClick={guard} aria-disabled={disabled || undefined} to={origin ?? { pathname: "/app/forms", search, hash: location.hash }} state={origin ? origin.state : location.state}>{origin ? t({ key: "formEditor.backProject" }) : t({ key: "formEditor.backForms" })}</Link>;
}
