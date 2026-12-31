import type { ProtectedChangeRunner, ProtectedTransactionManager } from "@/shared/application/ports/transaction-manager.port";

// 역할 : 동결 지점과 계정을 함께 지정한다. 외부 증거는 DB 자료와 별개로 대조한다.
export interface Target { run: string; account: string }
// 역할 : 합성 대사 자료에 확인된 계정과 발급자 근거만 전달한다.
export interface Proof {
  account: string;
  current: boolean;
  comparisonKey: boolean;
  oldRequestsClosed: boolean;
  outside?: boolean;
  devices: string[];
  sessions: { id: string; device: string }[];
  links: { id: string; provider: string; stored: string; issuer: string; tenant: string; subject: string }[];
}
// 역할 : 동결한 원행의 비교 결과이며 인증·개인정보를 포함하지 않는다.
export interface Origin {
  account: string;
  parent: string;
  rel: "User" | "UserOAuthAccount" | "AuthDevice" | "AuthSession";
  id: string;
  valid: boolean;
  provider: string | null;
  stored: string | null;
  otherOwner: string | null;
  collision: boolean;
}
export type Decision = { decision: "include" | "exclude" | "quarantine"; reason: string };

// 기능 : 외부 대사 입력은 타입 선언만 믿지 않는다. 불완전한 배열을 빈 자식 목록으로 바꾸지 않는다.
function validateProof(proof: Proof) {
  // 기능 : 미상이라는 빈 문자열은 영역 충돌 판정에 넘기고 형식 오류는 전체 캡처 전에 거절한다.
  const text = (value: unknown) => typeof value === "string";
  if (!proof || !text(proof.account) || !proof.account.trim() ||
      [proof.current,proof.comparisonKey,proof.oldRequestsClosed].some(v => typeof v !== "boolean") ||
      (proof.outside !== undefined && typeof proof.outside !== "boolean") ||
      !Array.isArray(proof.devices) || !Array.isArray(proof.sessions) || !Array.isArray(proof.links) ||
      [...proof.devices].some(d => !text(d) || !d.trim()) ||
      [...proof.sessions].some(s => !s || !text(s.id) || !s.id.trim() || !text(s.device) || !s.device.trim()) ||
      [...proof.links].some(l => !l || ![l.id,l.provider,l.stored,l.issuer,l.tenant,l.subject].every(text) ||
        !l.id.trim() || !l.provider.trim())) throw Error("Invalid ownership evidence");
}

// 기능 : 메일·표시명·과거 토큰 없이 독립 귀속·비교 근거와 충돌 상대 전체를 판정한다.
export function classify(rows: Origin[], proofs: Proof[]): Map<string, Decision> {
  const decisions = new Map<string, Decision>();
  const subjects = new Map<string, string>();
  const namespaces = new Map<string, string>();
  const disputed = new Set<string>();
  const byOwner = new Map<string, Origin[]>();
  const owners = new Map<string, Proof>();
  // 기능 : 관련 소유자의 나머지 원행까지 함께 격리한다.
  function hold(owner: string, reason: string) {
    decisions.set(owner, { decision: "quarantine", reason });
  }
  // 기능 : 원본·증명 중 한쪽에만 남은 동일 PK의 다른 소유자도 함께 보류한다.
  const claims = new Map<string,string>();
  function claim(rel: Origin["rel"] | "providerKey", id: string, owner: string) {
    const key = rel + ":" + id;
    const other = claims.get(key);
    if (other && other !== owner) {
      hold(owner,"ownership");
      hold(other,"ownership");
    }
    claims.set(key,owner);
  }
  const seen = new Set<string>();
  // 1. 실제 소유자가 없거나 충돌한 경우 한 계정의 다른 정상 행도 보강하지 않는다.
  for (const row of rows) {
    if (!byOwner.has(row.account)) byOwner.set(row.account, []);
    byOwner.get(row.account)!.push(row);
    const key = row.rel + ":" + row.id;
    if (row.valid !== true || row.collision !== false || seen.has(key) ||
        (row.rel !== "AuthSession" && row.parent !== row.account) ||
        (row.rel === "User" && row.id !== row.account)) hold(row.account, "source");
    seen.add(key);
    claim(row.rel,row.id,row.account);
    if (row.rel === "UserOAuthAccount") claim("providerKey",JSON.stringify([row.provider,row.stored]),row.account);
    if (row.otherOwner) {
      hold(row.account, "ownership");
      hold(row.otherOwner, "ownership");
    }
  }
  for (const proof of proofs) {
    validateProof(proof);
    for (const id of proof.devices) claim("AuthDevice",id,proof.account);
    for (const s of proof.sessions) {
      claim("AuthSession",s.id,proof.account);
      claim("AuthDevice",s.device,proof.account);
    }
    if (owners.has(proof.account) || !byOwner.has(proof.account)) throw Error("Unexpected ownership evidence");
    owners.set(proof.account, proof);
    // 2. providerUserId와 legacy 키가 달라도 같은 외부 주체일 수 있다. 대소문자를 보존한다.
    for (const link of proof.links) {
      claim("UserOAuthAccount",link.id,proof.account);
      claim("providerKey",JSON.stringify([link.provider,link.stored]),proof.account);
      if (!link.stored.trim()) hold(proof.account,"proof");
      const key = JSON.stringify([link.provider, link.issuer, link.tenant, link.subject]);
      const previous = subjects.get(key);
      if (previous) {
        hold(previous, "subject");
        hold(proof.account, "subject");
      }
      subjects.set(key, proof.account);
      const ns = JSON.stringify([link.issuer, link.tenant]);
      if (!link.issuer.trim() || !link.tenant.trim() || !link.subject.trim() ||
          (namespaces.has(link.provider) && namespaces.get(link.provider) !== ns)) disputed.add(link.provider);
      namespaces.set(link.provider, ns);
    }
  }
  for (const [account, group] of byOwner) {
    const proof = owners.get(account);
    const links = group.filter(r => r.rel === "UserOAuthAccount");
    const devices = new Set(proof?.devices);
    const sessions = new Map(proof?.sessions.map(s => [s.id, s.device]));
    const keyed = new Map(proof?.links.map(link => [link.id, link]));
    // 3. 자식이 원래 없던 계정과 전부 유실된 계정은 같은 빈 조회 결과만으로 구분할 수 없다.
    if (proof?.current !== true || proof.comparisonKey !== true || proof.oldRequestsClosed !== true ||
        keyed.size !== proof.links.length || proof.sessions.some(s => !devices.has(s.device)) ||
        devices.size !== proof.devices.length || sessions.size !== proof.sessions.length ||
        devices.size !== group.filter(r => r.rel === "AuthDevice").length ||
        sessions.size !== group.filter(r => r.rel === "AuthSession").length ||
        group.some(r => (r.rel === "AuthDevice" && !devices.has(r.id)) ||
          (r.rel === "AuthSession" && sessions.get(r.id) !== r.parent)) ||
        group.filter(r => r.rel === "User").length !== 1 || keyed.size !== links.length ||
        links.some(r => !r.provider || disputed.has(r.provider) || keyed.get(r.id)?.provider !== r.provider ||
          keyed.get(r.id)?.stored !== r.stored)) hold(account, "proof");
    if (!decisions.has(account)) decisions.set(account, proof?.outside
      ? { decision: "exclude", reason: "scope" } : { decision: "include", reason: "verified" });
  }
  return decisions;
}

// 역할 : 별도 대사자가 현재 계정·실행 번호와 동결 명세를 검산한 결과다.
export interface Confirmation extends Target {
  outcome: "original" | "committed" | "unknown";
  matches: boolean;
  previousClosed: boolean;
}

// 기능 : 미적용이 입증된 계정만 한 번 호출한다. 불명·복원 대기·부분 일치는 실행하지 않는다.
export async function migrate(target: Target, proof: Confirmation, manager: Pick<ProtectedTransactionManager, "startBudget">,
  runner: ProtectedChangeRunner<Target, number>, timeoutMs: number) {
  if (proof.matches !== true || proof.previousClosed !== true || target.account !== proof.account || target.run !== proof.run ||
      !(proof.outcome === "committed" || proof.outcome === "original")) throw Error("Independent reconciliation required");
  if (proof.outcome === "committed") return { applied: false, events: 0 };
  // 1. 독립 대사에서 최초 실행으로 판정된 대상 한 개만 같은 예산으로 넘긴다.
  const events = await runner.runChange({ subject: Symbol(), phase: "change", purpose: "baseline" },
    manager.startBudget(timeoutMs), target);
  return { applied: true, events };
}

// 기능 : 예약과 rollback 소비를 포함한 독립 상한을 넘어야 한다. 기존 다음 후보를 낮추지 않는다.
export function nextOrder(last: bigint, called: boolean, bounds: readonly (bigint | null)[]) {
  const max = 9223372036854775807n;
  if (typeof last !== "bigint" || typeof called !== "boolean" || !Array.isArray(bounds) ||
      last < 1n || !bounds.length || (called && last >= max) || last > max) throw Error("Sequence unavailable");
  let next = called ? last + 1n : last;
  for (const high of bounds) {
    if (typeof high !== "bigint" || high < 0n || high >= max) throw Error("Sequence unavailable");
    if (next <= high) next = high + 1n;
  }
  return next;
}
