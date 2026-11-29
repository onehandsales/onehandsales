export type BankAttempt = {
  id: string;
  workspaceId: string;
  actorId: string;
  provider: "plaid";
  phase: "pending" | "failed" | "cancelled" | "unsupported";
  // 의미 : Continue 의도만 기록하며 실제 금융 정보 공유 동의를 뜻하지 않는다.
  continueRequested: true;
};
export type BankStatus = {
  workspaceId: string;
  actorId: string;
  provider: "plaid";
  connectionId: null;
  accountIds: [];
  connected: false;
  lastAttempt: BankAttempt | null;
};
