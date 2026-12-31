import type { PrismaService } from "@/shared/infrastructure/prisma/prisma.service";

// 역할 : 복원 대사자는 독립 보존된 사건과 원 세션의 마지막 판을 대조한다.
export interface History {
  sid: string;
  revision: bigint;
  generation: number;
  state: string;
  kind: string;
  occurred: Date;
}

// 기능 : PK가 온전해 보여도 기준점·중간·마지막 사건과 부모 중 하나라도 누락되면 사용을 보류한다.
export function intact(expected: History[], actual: History[], parent?: Omit<History, "kind" | "occurred">) {
  if (!parent || !actual.length || actual.length !== expected.length || BigInt(actual.length) !== parent.revision + 1n) return false;
  return actual.every((event, i) => {
    const prior = actual[i - 1];
    const original = expected[i];
    if (!original || !["ACTIVE","EXPIRED","REVOKED"].includes(event.state) ||
        !Number.isInteger(event.generation) || event.generation<0 || event.generation>2147483647 ||
        original.sid !== event.sid || original.state !== event.state ||
        original.revision !== event.revision || original.generation !== event.generation ||
        original.kind !== event.kind || original.occurred.getTime() !== event.occurred.getTime() ||
        event.sid !== parent.sid || event.revision !== BigInt(i)) return false;
    if (i === actual.length - 1 && (event.generation !== parent.generation || event.state !== parent.state)) return false;
    if (!prior) return (event.kind === "BASELINE" && event.generation === 0) ||
      (event.kind === "ISSUE" && event.generation === 1 && event.state === "ACTIVE");
    return prior.state === "ACTIVE" && prior.generation > 0 && event.generation === prior.generation + Number(event.kind === "LOGIN") &&
      ((event.kind === "REVOKE" && event.state === "REVOKED") || (event.kind === "EXPIRE" && event.state === "EXPIRED") ||
       (["ROTATE", "LOGIN"].includes(event.kind) && event.state === "ACTIVE" && prior.generation > 0));
  });
}

// 기능 : 이행 연결 종료 후 별도 연결로 원 명세와 세 표·기준 사건을 대조한다. 기한 경과도 재개를 막는다.
export async function reconcile(db: PrismaService, run: string, account: string, issued: Date | null,
  reference: ReadonlyMap<string,string>) {
  const expected = reference.get(account);
  if (!expected || !/^[0-9a-f]{64}$/.test(expected)) return false;
  const [row] = await db.$queryRaw<{ matches: boolean }[]>`
    SELECT protected_internal.b05_match(${account}::uuid,${issued}::timestamptz)
      AND protected_internal.b05_reference(${account}::uuid)=${expected}
      AND EXISTS (SELECT FROM protected_data.b05_gate WHERE run=${run}::uuid AND target=current_database()
        AND frozen AND deadline>clock_timestamp())
      AS matches`;
  return row?.matches === true;
}
