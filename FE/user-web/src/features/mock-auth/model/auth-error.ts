export type AuthFailureCode = "duplicate" | "credentials" | "unverified" | "retry" | "factor-incorrect" | "factor-expired" | "weak-password";
// 기능 : 인증 실패를 번역 가능한 코드와 기존 오류 메시지로 함께 전달한다.
export class AuthFailure extends Error {
  // 기능 : 호출자에게 실패 종류를 제공하고 기존 Error 메시지 호환성을 보존한다.
  constructor(readonly code: AuthFailureCode, message: string) { super(message); this.name = "AuthFailure"; }
}
