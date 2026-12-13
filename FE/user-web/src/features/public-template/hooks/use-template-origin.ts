import { useLocation } from "react-router-dom";
import { readPublicOrigin, usePublicExperience, usePublicOriginBack } from "@/features/public-web";
import type { PublicIntentOptions } from "@/features/public-web";
import { templateSelection } from "../data/template-catalog";
import type { PublicTemplate } from "../data/template-catalog";

// 기능 : 템플릿 목록·청구서 소개·CRM에서 온 현재 메모리의 출발 정보만 사용한다.
function useTemplateEntryOrigin() {
  const { state } = useLocation();
  const { scope } = usePublicExperience();
  const candidate = readPublicOrigin(state?.templateOrigin, scope);
  return candidate && /^\/(templates(?:[/?#]|$)|invoice-template(?:[/?#]|$)|crm(?:[?#]|$))/.test(candidate.path) ? candidate : undefined;
}

// 기능 : 가입 취소 뒤에도 같은 탭의 템플릿 출발 위치로 복귀한다.
export function useTemplateOrigin() {
  const origin = useTemplateEntryOrigin();
  const goBack = usePublicOriginBack(origin);
  return { origin, path: origin?.path ?? "/templates", fromCrm: Boolean(origin && /^\/crm(?:[?#]|$)/.test(origin.path)), goBack };
}

// 기능 : 템플릿 선택과 현재 전체 URL·출발 이력을 같은 가입 snapshot에 전달한다.
export function useTemplateIntent(item: Pick<PublicTemplate, "id" | "title" | "path" | "type">): PublicIntentOptions {
  const location = useLocation();
  const origin = useTemplateEntryOrigin();
  return { template: templateSelection(item), returnTo: location.pathname + location.search + location.hash, returnOrigin: origin, returnOriginKind: "template" };
}
