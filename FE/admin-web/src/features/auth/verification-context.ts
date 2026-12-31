import { createContext, useContext } from "react";
import type { VerifiedAdmin } from "./api/verify-admin";

// 역할 : 현재 방문의 표시 상태와 명시 동작만 제공하고 세션 자격은 노출하지 않습니다.
type Verification = {
  readonly user: VerifiedAdmin | null;
  readonly pending: boolean;
  readonly moving: boolean;
  readonly error: string | null;
  readonly formVersion: number;
  edit: () => void;
  submit: (input: string) => Promise<void>;
  logout: () => void;
};

export const VerificationContext = createContext<Verification | null>(null);

// 기능 : 구 Admin 또는 User provider로 대체하지 않고 격리된 검증 문맥을 요구합니다.
export function useVerification() {
  const value = useContext(VerificationContext);
  if (!value) throw new Error("Admin verification provider required");
  return value;
}
