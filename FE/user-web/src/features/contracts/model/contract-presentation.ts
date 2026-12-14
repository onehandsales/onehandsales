import type { MessageKey } from "@/lib/i18n/messages";
import { contractEn } from "@/lib/i18n/contract-messages";
import type { Contract } from "./contract-types";

type ContractErrorKey = Extract<MessageKey, `contract.error${string}`>;
const contractErrorKeys = Object.keys(contractEn).filter((key): key is ContractErrorKey => key.startsWith("contract.error"));

// 기능 : 기존 목 검증 오류를 화면 표시 키로 바꾸고 알 수 없는 저장 오류는 공통 실패 문구로 처리한다.
export function contractIssueLabel(error: string): ContractErrorKey | "contract.saveError" {
  return contractErrorKeys.find(key => contractEn[key] === error) ?? "contract.saveError";
}

// 기능 : 저장된 계약 단계와 화면 언어를 분리한다.
export function contractStatusLabel(status: Contract["status"]) {
  return status === "Drafted" ? "contract.draft" : "contract.finalized";
}
