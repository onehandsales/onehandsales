import { id, open, proof, run, seed, rejects, type Fixture } from "./fixture";
import { capture } from "./prisma-inventory";
import { reconcile } from "./integrity";
import { blocked, verifyPermissions } from "./permissions";
import { nextOrder } from "./migration";
import { transitions, issue } from "./simulation";

// 실제 임시 클러스터의 초기화·종료를 포함한 시험이다. 업무별 단조 예산은 따로 적용한다.
jest.setTimeout(60000);

// 기능 : 시험마다 새 클러스터를 닫고 본 시험과 정리가 함께 실패해도 두 원인을 모두 보존한다.
function isolatedTest(name: string, verify: (db: Fixture) => Promise<void>) {
  test(name, async () => {
    const db = await open();
    try {
      await verify(db);
    } catch (error) {
      try { await db.close(); }
      catch (cleanup) { throw new AggregateError([error,cleanup], "Verification and cleanup failed"); }
      throw error;
    }
    await db.close();
  });
}

isolatedTest("T01·20 구형/확장/최종 Client와 기준 사건", async db => {
  const { admin, stage, probe, apply } = db;
  await seed(admin);
  await seed(admin, 2, "empty");
  await admin.$executeRaw`UPDATE public."User" SET "platformRole"='ADMIN' WHERE id=${id("U",2)}::uuid`;
  await admin.$executeRaw`INSERT INTO public."Workspace"(id,name,kind,"updatedAt")
    VALUES (${id("W",1)}::uuid,'fixture','PERSONAL',now())`;
  await admin.$executeRaw`INSERT INTO public."WorkspaceMember"(id,"workspaceId","userId",role,"updatedAt")
    VALUES (${id("M",1)}::uuid,${id("W",1)}::uuid,${id("U",1)}::uuid,'OWNER',now())`;
  const restore = db.backup();
  const before = restore();
  expect(await before.authSession.count()).toBe(3);
  expect(await before.$queryRaw`SELECT has_database_privilege('oh_legacy',current_database(),'CONNECT') AS old`)
    .toEqual([{ old: false }]);
  probe("before");
  stage("expand");
  probe("expanded");
  await admin.$executeRaw`REVOKE ALL ON ALL TABLES IN SCHEMA public FROM oh_legacy`;
  probe("frozen");
  await admin.$executeRaw`GRANT REFERENCES(id) ON public."AuthSession" TO oh_denied`;
  expect(() => stage("freeze")).toThrow("P7522");
  await admin.$executeRaw`REVOKE REFERENCES(id) ON public."AuthSession" FROM oh_denied`;
  stage("freeze");
  await admin.$executeRaw`ALTER FUNCTION protected_internal.b05_pair() COST 200`;
  await expect(capture(admin, run, [proof(1, "full"), proof(2)])).rejects.toThrow("Unexpected credential trigger");
  await admin.$executeRaw`ALTER FUNCTION protected_internal.b05_pair() COST 100`;
  await admin.$executeRaw`ALTER TABLE public."AuthSession" DISABLE TRIGGER b05_pair`;
  await expect(capture(admin, run, [proof(1, "full"), proof(2)])).rejects.toThrow("Unexpected credential trigger");
  await admin.$executeRaw`ALTER TABLE public."AuthSession" ENABLE TRIGGER b05_pair`;
  const { decisions: plan } = await capture(admin, run, [proof(1, "full"), proof(2)]);
  expect(plan.get(id("U", 1))?.decision).toBe("include");
  await rejects(admin.$executeRaw`UPDATE protected_data.b05_plan SET decision='exclude'`, "P7520");
  await rejects(admin.$executeRaw`UPDATE protected_data.b05_gate SET run=gen_random_uuid()`, "P7520");
  expect(await apply(1)).toEqual({ applied: true, events: 3 });
  expect(await admin.$queryRaw`SELECT count(*)::int AS n, count(DISTINCT original)::int AS stamps
    FROM protected_data.b05_source WHERE account=${id("U",1)}::uuid AND revision=0`).toEqual([{ n: 6, stamps: 1 }]);
  expect(await admin.$queryRaw`SELECT "resultStatus"::text AS state FROM public."AuthSessionEvent" WHERE "eventRevision"=0
    AND kind='BASELINE' AND "loginVersion"=0 ORDER BY "sessionId"`).toEqual(["ACTIVE","REVOKED","EXPIRED"].map(state => ({ state })));
  await apply(2);
  expect(await admin.$queryRaw`SELECT count(*)::int AS usable FROM public."AuthSession"
    WHERE status='ACTIVE' AND "loginVersion">0 AND "expiresAt">clock_timestamp()`).toEqual([{ usable: 0 }]);
  await rejects(admin.$executeRaw`TRUNCATE protected_data.b05_plan`, "P7520");
  await admin.$executeRaw`GRANT SELECT ON protected_data.b05_plan TO oh_cleaner`;
  expect(() => stage("finish")).toThrow("P7517");
  await admin.$executeRaw`REVOKE SELECT ON protected_data.b05_plan FROM oh_cleaner`;
  stage("finish");
  probe("final");
  expect(await admin.workspaceMember.findMany({ select: { role: true, userId: true } }))
    .toEqual([{ role: "OWNER", userId: id("U",1) }]);
  expect(await admin.user.findMany({ where: { platformRole: "ADMIN" }, select: { id: true } })).toEqual([{ id: id("U",2) }]);
  expect(await admin.$queryRaw`SELECT is_called FROM public."AuthIssueOrderSeq"`).toEqual([{ is_called: false }]);
  await rejects(db.caller.$queryRaw`SELECT protected_api.baseline(NULL,NULL)`, "42501");
  for (const next of [0,1]) {
    await rejects(admin.$executeRaw`UPDATE public."AuthSession" SET "eventRevision"=1,"loginVersion"=${next}::int,
      "refreshTokenHash"=repeat('a',64) WHERE status='ACTIVE'`, "P7508");
  }
  await catalog(db);
});

isolatedTest("T14·16·18 부분 실패·독립 대사·한시적 ACL·지연 검사", async db => {
  const { admin, caller, stage, apply } = db;
  await seed(admin);
  await seed(admin, 2, "pair");
  stage("expand");
  stage("freeze");
  stage("faults");
  const { reference } = await capture(admin, run, [proof(1, "full"), proof(2, "pair")]);
  // 1. 한 계정만 확정한 뒤 응답이 유실돼도 대사 없이 재전송하지 않는다.
  await caller.$executeRaw`SELECT set_config('oh_b05.account','wrong',false),set_config('oh_b05.observed','invalid',false)`;
  await rejects(caller.$queryRaw`SELECT protected_api.baseline(${id("W",1)}::uuid,${id("U",1)}::uuid)`, "P7512");
  await rejects(caller.$queryRaw`SELECT protected_api.baseline(${run}::uuid,${id("U",99)}::uuid)`, "P7514");
  const before = await reconcile(admin, run, id("U", 1), null, reference);
  expect(before).toBe(true);
  // 실제 DB가 commit했지만 호출자에게 결과 전달만 실패한 경우를 모의한다.
  const acknowledgement = apply(1).then(() => { throw Error("Response lost"); });
  await expect(acknowledgement).rejects.toThrow("Response lost");
  await caller.$disconnect();
  await expect(apply(1, { outcome: "unknown" })).rejects.toThrow("reconciliation");
  const first = await admin.user.findUniqueOrThrow({ where: { id: id("U", 1) } });
  expect(await reconcile(admin,run,first.id,null,reference)).toBe(false);
  expect(await reconcile(admin,run,first.id,first.updatedAt,new Map())).toBe(false);
  expect(await reconcile(admin,run,first.id,first.updatedAt,new Map([[first.id,reference.get(id("U",2))!]]))).toBe(false);
  expect(await reconcile(admin,run,first.id,new Date(first.updatedAt.getTime()+1),reference)).toBe(false);
  expect(await reconcile(admin,id("W",1),first.id,first.updatedAt,reference)).toBe(false);
  const matches = await reconcile(admin, run, first.id, first.updatedAt, reference);
  expect(await apply(1, { outcome: "committed", matches })).toEqual({ applied: false, events: 0 });
  await rejects(apply(1), "P7514");
  await rejects(caller.$transaction(async tx => {
    await tx.$queryRaw`SELECT protected_api.baseline(${run}::uuid,${id("U",2)}::uuid)`;
    await tx.$queryRaw`SELECT protected_api.baseline(${run}::uuid,${id("U",1)}::uuid)`;
  }), "P7513");
  // 2. 반환·행 검사·두 번째 사건·지연 FK 실패를 각각 독립 주입한다.
  for (const [mode, state] of Object.entries({
    foreign: "P7506", rewrite_after: "P7506", rewrite: "P7506", forbidden: "P7506", skip: "P7515", missing: "P7515",
    swap: "P7502", duplicate: "P7502", second: "P7599",
  })) {
    await admin.$executeRaw`UPDATE protected_data.b05_injection SET mode=${mode}`;
    await rejects(apply(2), state);
    expect(await reconcile(admin, run, id("U", 2), null, reference)).toBe(true);
    expect(await reconcile(admin, run, first.id, first.updatedAt, reference)).toBe(true);
  }
  await admin.$executeRaw`UPDATE protected_data.b05_injection SET mode='fk'`;
  await blocked(db, reference, 2, async () => {}, "23503");
  // 3. 실제로 대기한 T의 로그인·멤버십·객체 권한·동결을 각기 회수한다.
  await admin.$executeRaw`UPDATE protected_data.b05_injection SET mode='wait'`;
  await verifyPermissions(db, reference);
  await admin.$executeRaw`UPDATE protected_data.b05_injection SET mode='none'`;
  expect(await apply(2)).toEqual({ applied: true, events: 2 });
  expect(await admin.$queryRaw`SELECT count(*)::int AS n FROM public."AuthSessionEvent"`).toEqual([{ n: 5 }]);
  expect(await admin.$queryRaw`SELECT count(DISTINCT "occurredAt")::int AS n FROM public."AuthSessionEvent"
    WHERE "sessionId" IN (${id("S",4)}::uuid,${id("S",5)}::uuid)`).toEqual([{ n: 1 }]);
});

isolatedTest("T02·03·04·05·06·12·15 동결 전후·양쪽 격리·종료 해시·영역 충돌", async db => {
  const { admin, legacy, stage, apply } = db;
  // 1. 데이터 유형별로 연결 집합을 분리하고 구형 단독 FK와 기존 UNIQUE를 실제로 확인한다.
  await seed(admin, 1, "linked");
  await seed(admin, 2, "linked");
  await seed(admin, 3, "pair");
  await seed(admin, 4, "pair");
  await seed(admin, 5, "pair");
  await seed(admin, 6, "pair");
  await seed(admin, 7, "pair");
  await seed(admin, 8, "empty");
  await seed(admin, 9, "pair");
  await seed(admin, 10, "pair");
  await seed(admin, 11, "pair");
  await seed(admin, 12, "pair");
  await seed(admin, 13, "empty");
  await seed(admin, 14, "empty");
  await rejects(admin.$executeRaw`UPDATE public."UserOAuthAccount" SET "providerUserId"='stored1'
    WHERE "userId"=${id("U", 2)}::uuid`, "23505");
  await rejects(admin.$executeRaw`UPDATE public."AuthSession" SET "authDeviceId"=NULL`, "23502");
  await rejects(admin.$executeRaw`UPDATE public."AuthSession" SET "authDeviceId"=${id("D", 99)}::uuid`, "23503");
  await admin.$executeRaw`UPDATE public."AuthSession" SET "userId"=${id("U", 4)}::uuid WHERE id=${id("S", 7)}::uuid`;
  await admin.$executeRaw`UPDATE public."AuthSession" SET "refreshTokenHash"=repeat('a',64)
    WHERE "userId" IN (${id("U",5)}::uuid,${id("U",6)}::uuid) AND status='ACTIVE'`;
  await admin.$executeRaw`UPDATE public."AuthSession" SET "expiresAt"=clock_timestamp()
    WHERE id=${id("S",19)}::uuid`;
  stage("expand");
  // 2. 구 writer의 미종결 변경은 동결을 멈춘다. 이후 늦게 온 기존 연결도 닫는다.
  await legacy.$transaction(async tx => {
    await tx.$executeRaw`UPDATE public."User" SET "lastLoginAt"=clock_timestamp() WHERE id=${id("U",1)}::uuid`;
    expect(() => stage("freeze")).toThrow("55P03");
  });
  await legacy.$executeRaw`UPDATE public."AuthSession" SET status='REVOKED',"revokedAt"=clock_timestamp()
    WHERE id=${id("S",25)}::uuid`;
  await legacy.$executeRaw`UPDATE public."AuthSession" SET status='REVOKED',"revokedAt"=clock_timestamp(),"refreshTokenHash"=NULL
    WHERE id=${id("S",28)}::uuid`;
  stage("freeze");
  await rejects(legacy.$executeRaw`UPDATE public."AuthSession" SET status='REVOKED'`, "42501");
  await rejects(legacy.$executeRaw`UPDATE public."User" SET "lastLoginAt"=now()`, "42501");
  await rejects(legacy.$executeRaw`UPDATE public."UserOAuthAccount" SET "updatedAt"=now()`, "42501");
  const { decisions } = await capture(admin, run, [proof(1, "linked"), proof(2, "linked"), ...[3,4,5,6,7,8,9,10].map(n => proof(n, n === 8 ? "empty" : "pair")),
    { ...proof(11, "pair"), comparisonKey: false }, { ...proof(12, "pair"), current: false }, { ...proof(13), outside: true },proof(14, "pair")]);
  for (const n of [3,4,5,6,7,9,11,12,14]) {
    expect(decisions.get(id("U", n))?.decision).toBe("quarantine");
    await rejects(apply(n), "P7514");
  }
  expect(decisions.get(id("U", 13))?.decision).toBe("exclude");
  await rejects(apply(13), "P7514");
  for (const n of [1,2,8]) expect((await apply(n)).events).toBe(0);
  expect((await apply(10)).events).toBe(2);
  await rejects(admin.$executeRaw`UPDATE protected_data.b05_plan SET decision='include'
    WHERE decision='quarantine'`, "P7520");
  expect(await admin.$queryRaw`SELECT decision,count(*)::int AS n FROM protected_data.b05_plan
    GROUP BY decision ORDER BY decision`).toEqual([
    { decision: "exclude", n: 1 }, { decision: "include", n: 9 }, { decision: "quarantine", n: 33 },
  ]);
  expect(await admin.userOAuthAccount.count()).toBe(2);
  expect(await admin.user.count({ where: { platformRole: "ADMIN" } })).toBe(0);
  expect(() => stage("finish")).toThrow("P7517");
});

isolatedTest("T05 ACTIVE 기한 직전과 같은 시각 및 지연 대기 중 만료", async db => {
  const { admin, stage } = db;
  await seed(admin);
  stage("expand");
  await admin.$executeRaw`UPDATE public."AuthSession" SET "expiresAt"=clock_timestamp()+interval '2 seconds'
     WHERE id=${id("S", 1)}::uuid`;
  stage("freeze");
  stage("faults");
  await admin.$executeRaw`UPDATE protected_data.b05_injection SET mode='wait'`;
  const { reference } = await capture(admin, run, [proof(1, "full")]);
  expect(await admin.$queryRaw`SELECT "expiresAt">"expiresAt"-interval '1 ms' AS before,
    "expiresAt">"expiresAt" AS equal FROM public."AuthSession" WHERE status='ACTIVE'`).toEqual([{ before: true, equal: false }]);
  await blocked(db, reference, 1, () => admin.$executeRaw`SELECT pg_sleep(greatest(0,extract(epoch FROM "expiresAt"-clock_timestamp()))+0.01)
    FROM public."AuthSession" WHERE status='ACTIVE'`, "P7516", true);
  expect(await admin.$queryRaw`SELECT count(*)::int AS n FROM protected_data.b05_source WHERE revision IS NOT NULL`).toEqual([{ n: 0 }]);
  expect(await admin.$queryRaw`SELECT count(*)::int AS n FROM public."AuthSessionEvent"`).toEqual([{ n: 0 }]);
});

// 기능 : ORM의 한글 설명과 별개로 실물 열·필수성·제약·인덱스·권한을 대조한다.
async function catalog({ admin }: Fixture) {
  expect(await admin.$queryRaw`SELECT c.relname AS name,count(*)::int AS n FROM pg_class c JOIN pg_attribute a ON a.attrelid=c.oid
    WHERE c.relnamespace='public'::regnamespace AND c.relname IN ('User','UserOAuthAccount','AuthDevice','AuthSession','AuthSessionEvent')
      AND a.attnum>0 AND NOT a.attisdropped GROUP BY c.relname ORDER BY c.relname`).toEqual([
    { name: "AuthDevice", n: 12 }, { name: "AuthSession", n: 14 }, { name: "AuthSessionEvent", n: 6 },
    { name: "User", n: 21 }, { name: "UserOAuthAccount", n: 10 },
  ]);
  expect(await admin.$queryRaw`SELECT count(*)::int AS n FROM pg_attribute a JOIN pg_class c ON a.attrelid=c.oid
    WHERE c.relnamespace='public'::regnamespace AND a.attnum>0 AND a.attnotnull
      AND (c.relname='AuthSessionEvent' OR (c.relname IN ('User','AuthDevice','AuthSession')
        AND a.attname IN ('authCutoffOrder','lastAuthOrder','eventRevision','loginVersion')))
      AND col_description(c.oid,a.attnum) ~ '[가-힣]'`).toEqual([{ n: 10 }]);
  expect(await admin.$queryRaw`SELECT conname FROM pg_constraint WHERE conrelid IN
    ('public."AuthSession"'::regclass,'public."AuthSessionEvent"'::regclass,'public."AuthDevice"'::regclass,
    'public."User"'::regclass,'public."UserOAuthAccount"'::regclass)
    AND (NOT convalidated OR conname='AuthSession_authDeviceId_fkey')`).toEqual([]);
  expect(await admin.$queryRaw`SELECT count(*)::int AS n FROM pg_constraint WHERE
    conname IN ('AuthSession_userId_authDeviceId_fkey','AuthSessionEvent_sessionId_fkey')
    AND NOT condeferrable AND confdeltype='r' AND confupdtype='r'`).toEqual([{ n: 2 }]);
  expect(await admin.$queryRaw`SELECT count(*)::int AS n FROM pg_index WHERE indisvalid AND indisunique AND indpred IS NOT NULL
    AND indrelid IN ('public."AuthSession"'::regclass,'public."AuthDevice"'::regclass)`).toEqual([{ n: 1 }]);
  expect(await admin.$queryRaw`SELECT obj_description('public."AuthSessionEvent"'::regclass,'pg_class') ~ '[가-힣]' AS history,
    obj_description('public."AuthIssueOrderSeq"'::regclass,'pg_class') ~ '[가-힣]' AS sequence,
    obj_description('public."AuthSessionEventKind"'::regtype,'pg_type') ~ '[가-힣]' AS kind`)
    .toEqual([{ history: true, sequence: true, kind: true }]);
  expect(await admin.$queryRaw`SELECT count(*)::int AS n FROM pg_roles WHERE rolname='oh_migrator' AND NOT rolcanlogin
    AND NOT has_function_privilege(oid,'protected_api.baseline(uuid,uuid)','EXECUTE')
    AND NOT has_database_privilege(oid,current_database(),'CONNECT')`).toEqual([{ n: 1 }]);
}

isolatedTest("T04·07·08·09·12·13·17·19 별도 최종 사본의 전이·손상·복원", async db => {
  const { admin, stage, apply } = db;
  await seed(admin, 1, "empty");
  await seed(admin, 2, "empty");
  stage("expand");
  stage("freeze");
  const { reference } = await capture(admin, run, [proof(1),proof(2)]);
  await apply(1);
  await apply(2);
  stage("finish");
  // 1. 단일 활성 키가 없는 별도 사본에서도 교차 부모와 현재 해시 중복을 거절한다.
  for (const [n,slot] of [[1,"MOBILE"],[2,"WORK_LAPTOP"],[4,"MOBILE"]] as const) {
    await admin.$executeRaw`INSERT INTO public."AuthDevice"(id,"userId","deviceSlot","deviceIdHash","updatedAt")
      VALUES (${id("D",n)}::uuid,${id("U",1)}::uuid,${slot}::public."AuthDeviceSlot",lpad(${String(n)},64,'0'),now())`;
  }
  await rejects(issue(admin, 7, 1, 2), "23503");
  await rejects(admin.$executeRaw`INSERT INTO public."AuthSession"(id,"userId","authDeviceId","loginVersion","eventRevision",
    "refreshTokenHash","expiresAt","updatedAt") VALUES (${id("S",77)}::uuid,${id("U",1)}::uuid,${id("D",1)}::uuid,
    2,1,repeat('e',64),now()+interval '1 minute',now())`,"P7507");
  await rejects(admin.$executeRaw`INSERT INTO public."AuthSessionEvent" VALUES
    (${id("S",77)}::uuid,0,1,'ISSUE','ACTIVE',now())`,"P0002");
  // 같은 해시를 다른 계정이 사용해도 이행 중 기존 기기를 변경하거나 합치지 않는다.
  await admin.$executeRaw`INSERT INTO public."AuthDevice"(id,"userId","deviceSlot","deviceIdHash","updatedAt")
    SELECT ${id("D",3)}::uuid,${id("U",2)}::uuid,'MOBILE',"deviceIdHash",now()
    FROM public."AuthDevice" WHERE id=${id("D",1)}::uuid`;
  expect(await admin.authDevice.count({ where: { deviceSlot: "MOBILE", status: "ACTIVE",
    deviceIdHash: "1".padStart(64,"0") } })).toBe(2);
  await admin.$executeRaw`UPDATE public."User" SET status='DELETED',"deletedAt"=now(),"authCutoffOrder"=1
    WHERE id=${id("U",2)}::uuid`;
  await rejects(admin.$executeRaw`UPDATE public."User" SET status='ACTIVE',"deletedAt"=NULL,"authCutoffOrder"=2
    WHERE id=${id("U",2)}::uuid`,"P7509");
  await rejects(admin.$executeRaw`UPDATE public."AuthDevice" SET "lastAuthOrder"=-1`, "P7510");
  await rejects(admin.$executeRaw`UPDATE public."AuthDevice" SET status='REVOKED'`, "23514");
  expect(await transitions(db)).toBe(1);
  await issue(admin, 9, 2);
  await rejects(admin.$executeRaw`UPDATE public."User"
    SET status='SUSPENDED',"authCutoffOrder"=46 WHERE id=${id("U",1)}::uuid`, "P7521");
  await rejects(issue(admin, 10, 4, 1, 9), "23505");
  // 2. 51은 58로 올리고 이미 더 큰 다음 값 61은 유지한다. rollback한 번호도 재사용되지 않는다.
  await admin.$executeRaw`SELECT setval('public."AuthIssueOrderSeq"',50,true)`;
  const started = performance.now();
  const restore = db.backup();
  const dumpMs = Math.round(performance.now()-started);
  await admin.$executeRaw`SELECT setval('public."AuthIssueOrderSeq"',57,true)`;
  await admin.$transaction(async tx => {
    await tx.$executeRaw`UPDATE public."AuthSession" SET status='REVOKED',"eventRevision"=1,
      "refreshTokenHash"=NULL,"revokedAt"=now(),"updatedAt"=now() WHERE id=${id("S",9)}::uuid`;
    await tx.$executeRaw`INSERT INTO public."AuthSessionEvent"
      SELECT id,1,1,'REVOKE',status,"updatedAt" FROM public."AuthSession" WHERE id=${id("S",9)}::uuid`;
  });
  expect(await admin.authSession.count({ where: { status: "ACTIVE" } })).toBe(0);
  await admin.$executeRaw`UPDATE public."AuthDevice" SET "lastAuthOrder"=55 WHERE id=${id("D",2)}::uuid`;
  const restoring = performance.now();
  const copy = restore();
  console.info({ event: "test.migration.restore", dumpMs, restoreMs: Math.round(performance.now()-restoring) });
  await expect(db.restoredCaller().$connect()).rejects.toMatchObject({ errorCode: "P1010" });
  expect(await copy.$queryRaw`SELECT rolname FROM pg_roles WHERE rolname IN ('oh_migrator','oh_writer','oh_cleaner','oh_legacy')
    AND (has_database_privilege(oid,current_database(),'CONNECT') OR
      has_function_privilege(oid,'protected_api.baseline(uuid,uuid)','EXECUTE'))`).toEqual([]);
  expect(await copy.$queryRaw`SELECT count(*)::int AS n FROM pg_database d CROSS JOIN LATERAL aclexplode(d.datacl) p
    WHERE d.datname=current_database() AND p.grantee=0`).toEqual([{ n: 0 }]);
  expect(await copy.$queryRaw`SELECT max("authCutoffOrder") AS cutoff, (SELECT max("lastAuthOrder") FROM public."AuthDevice") AS slot,
    (SELECT count(*)::int FROM public."AuthSession" WHERE status='ACTIVE') AS active FROM public."User"`)
    .toEqual([{ cutoff: 44n, slot: 50n, active: 1 }]);
  expect(await reconcile(copy,run,id("U",1),null,reference)).toBe(false);
  expect(await copy.$queryRaw`SELECT seqcache AS cache,seqcycle AS cycle FROM pg_sequence
    WHERE seqrelid='public."AuthIssueOrderSeq"'::regclass`).toEqual([{ cache: 1n,cycle: false }]);
  // 기능 : 순번을 소비하지 않고 복원 상태와 이미 예약한 값을 대조한다.
  const readSequence = async () => (await copy.$queryRaw<{ last_value: bigint; is_called: boolean }[]>`
    SELECT last_value,is_called FROM public."AuthIssueOrderSeq"`)[0]!;
  for (const expected of [58n,61n]) {
    const seq = await readSequence();
    const next = nextOrder(seq.last_value,seq.is_called,[44n,50n,55n,57n]);
    expect(next).toBe(expected);
    if (next > seq.last_value) await copy.$executeRaw`SELECT setval('public."AuthIssueOrderSeq"',${next},false)`;
    expect(await readSequence()).toEqual({ last_value: expected, is_called: false });
    if (expected===58n) await copy.$executeRaw`SELECT setval('public."AuthIssueOrderSeq"',61,false)`;
  }
  await expect(copy.$transaction(async tx => {
    await tx.$executeRaw`SELECT nextval('public."AuthIssueOrderSeq"')`;
    throw Error("rollback");
  })).rejects.toThrow("rollback");
  expect(await readSequence()).toEqual({ last_value: 61n, is_called: true });
  expect(await copy.$queryRaw`SELECT nextval('public."AuthIssueOrderSeq"') AS value`).toEqual([{ value: 62n }]);
  await copy.$executeRaw`SELECT setval('public."AuthIssueOrderSeq"',9223372036854775807,true)`;
  await rejects(copy.$executeRaw`SELECT nextval('public."AuthIssueOrderSeq"')`, "2200H");
  // 3. D4의 단일 활성 가정은 제품 원본과 분리한 사본에서만 적용한다.
  await copy.$executeRaw`CREATE UNIQUE INDEX single_slot ON public."AuthDevice" ("userId","deviceSlot") WHERE status='ACTIVE'`;
  await copy.$executeRaw`CREATE UNIQUE INDEX single_session ON public."AuthSession" ("authDeviceId") WHERE status='ACTIVE'`;
  await rejects(issue(copy,11,2),"23505");
  await rejects(copy.$executeRaw`INSERT INTO public."AuthDevice"(id,"userId","deviceSlot","deviceIdHash","updatedAt")
    VALUES (${id("D",5)}::uuid,${id("U",1)}::uuid,'WORK_LAPTOP',repeat('d',64),now())`, "23505");
});

isolatedTest("A·T19 이력 공백과 판·시퀀스 경계, 다중 세션의 비용", async db => {
  const { admin, stage, apply } = db;
  // 1. 원본 이력은 그대로 두고 첫 실행 전 전용 사본에서만 배포 도구의 부분 적용을 대조한다.
  const history = db.verifyHistory();
  expect(["P3015","absent"]).toContain(history);
  await seed(admin,1,"empty");
  await admin.$executeRaw`INSERT INTO public."AuthDevice"(id,"userId","deviceSlot","deviceIdHash","updatedAt")
    SELECT ('00000000-0000-4000-8000-30'||lpad(k::text,10,'0'))::uuid,${id("U",1)}::uuid,'MOBILE',lpad(k::text,64,'0'),now() FROM generate_series(1,10) k`;
  await admin.$executeRaw`INSERT INTO public."AuthSession"(id,"userId","authDeviceId",status,"expiresAt","createdAt","updatedAt")
    SELECT ('00000000-0000-4000-8000-40'||lpad(k::text,10,'0'))::uuid,${id("U",1)}::uuid,
      ('00000000-0000-4000-8000-30'||lpad(((k-1)/100+1)::text,10,'0'))::uuid,
      'EXPIRED',now()-interval '1 second',now()-interval '2 seconds',now() FROM generate_series(1,1000) k`;
  stage("expand");
  stage("freeze");
  for (const values of ["0,NULL","NULL,0","-1,0","1,-1"]) {
    // 별도 트랜잭션에서 전이 검사 전의 확장기 CHECK 자체도 독립 확인한다.
    await rejects(admin.$transaction(async tx => {
      await tx.$executeRaw`ALTER TABLE public."AuthSession" DISABLE TRIGGER b05_guard`;
      await tx.$executeRawUnsafe('UPDATE public."AuthSession" SET ("loginVersion","eventRevision")=(' + values + ')');
    }), "23514");
  }
  expect(await admin.$queryRaw`SELECT 2147483646::int+1 AS generation,
    9223372036854775806::bigint+1 AS revision`).toEqual([{ generation: 2147483647, revision: 9223372036854775807n }]);
  await rejects(admin.$queryRaw`SELECT 2147483647::int+1`,"22003");
  await rejects(admin.$queryRaw`SELECT 9223372036854775807::bigint+1`,"22003");
  // 2. 한 연결당 풀 크기 1, WAL은 이 격리 클러스터의 관찰 구간 전체다.
  const start = performance.now();
  await capture(admin,run,[{ ...proof(1), devices: Array.from({ length: 10 }, (_,i) => id("D",i+1)),
    sessions: Array.from({ length: 1000 }, (_,i) => ({ id: id("S",i+1), device: id("D",Math.floor(i/100)+1) })) }]);
  const captured = performance.now();
  const [before] = await admin.$queryRaw<{ pos: string }[]>`SELECT pg_current_wal_insert_lsn()::text AS pos`;
  expect(await apply(1)).toEqual({ applied: true, events: 1000 });
  const done = performance.now();
  const [after] = await admin.$queryRaw<{ bytes: bigint }[]>`
    SELECT pg_wal_lsn_diff(pg_current_wal_insert_lsn(),${before!.pos}::pg_lsn)::bigint AS bytes`;
  await admin.$executeRaw`ANALYZE public."AuthSessionEvent"`;
  const [query] = await admin.$queryRaw<{ "QUERY PLAN": unknown }[]>`
    EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) SELECT "eventRevision" FROM public."AuthSessionEvent"
      WHERE "sessionId"='00000000-0000-4000-8000-400000000001' ORDER BY "eventRevision" DESC LIMIT 1`;
  await admin.$executeRaw`ANALYZE protected_data.b05_plan`;
  const [plan] = await admin.$queryRaw<{ "QUERY PLAN": unknown }[]>`
    EXPLAIN (ANALYZE,BUFFERS,FORMAT JSON) SELECT id FROM protected_data.b05_plan
     WHERE account=${id("U",1)}::uuid AND rel='AuthDevice' ORDER BY id`;
  const [summary] = await admin.$queryRaw<{ count: number; heads: number }[]>`SELECT count(*)::int AS count,
    count(DISTINCT "sessionId")::int AS heads FROM public."AuthSessionEvent" WHERE "eventRevision"=0`;
  expect(summary).toEqual({ count: 1000, heads: 1000 });
  const finishing = performance.now();
  stage("finish");
  console.info({ event: "test.migration.measure", finishMs: Math.round(performance.now()-finishing),
    planIndex: JSON.stringify(plan).includes("b05_account"), history, sessions: 1000, captureMs: Math.round(captured-start),
    changeMs: Math.round(done-captured), walBytes: Number(after!.bytes), processRss: process.memoryUsage().rss,
    eventIndex: JSON.stringify(query).includes("AuthSessionEvent_pkey") });
});

isolatedTest("T03·04 조건부 활성 가정과 외부 주체 충돌을 원행에서 분리한다", async db => {
  const { admin, stage, apply } = db;
  await seed(admin);
  await seed(admin, 2, "pair");
  await seed(admin, 3, "linked");
  await seed(admin, 4, "linked");
  await seed(admin, 5, "empty");
  // U1은 활성 S가 한 건 더 있다. U2는 동일 슬롯의 별도 활성 기기만 더 있다.
  await admin.$executeRaw`INSERT INTO public."AuthSession"(id,"userId","authDeviceId","refreshTokenHash","expiresAt","updatedAt")
    VALUES (${id("S",6)}::uuid,${id("U",1)}::uuid,${id("D",1)}::uuid,repeat('d',64),now()+interval '60 seconds',now())`;
  await admin.$executeRaw`INSERT INTO public."AuthDevice"(id,"userId","deviceSlot","deviceIdHash","updatedAt")
    VALUES (${id("D",4)}::uuid,${id("U",2)}::uuid,'MOBILE',repeat('a',64),now())`;
  const first = proof(1,"full");
  first.sessions.push({ id: id("S",6), device: id("D",1) });
  const second = proof(2,"pair");
  second.devices.push(id("D",4));
  const third = proof(3,"linked");
  const fourth = proof(4,"linked");
  fourth.links[0]!.subject = third.links[0]!.subject;
  stage("expand");
  stage("freeze");
  const { decisions } = await capture(admin,run,[first,second,third,fourth,proof(5)],true);
  for (const n of [1,2,3,4]) {
    expect(decisions.get(id("U",n))).toEqual({ decision: "quarantine", reason: n<3 ? "source" : "subject" });
    await rejects(apply(n),"P7514");
  }
  expect(await apply(5)).toEqual({ applied: true, events: 0 });
  expect(await admin.userOAuthAccount.count()).toBe(3);
  expect(await admin.$queryRaw`SELECT count(*)::int AS n FROM public."AuthSessionEvent"`).toEqual([{ n: 0 }]);
});

isolatedTest("T06·14·18 기한 만료와 같은 계정 중복 진입, 최초 관찰 대조", async db => {
  const { admin,stage,apply,caller } = db;
  // 1. 과거 회전 근거는 비어도 동결된 현재 상태는 독립 대사 가능하다. 해시 비교 근거가 없으면 보류한다.
  await seed(admin);
  await seed(admin,2,"pair");
  await seed(admin,3,"pair");
  stage("expand");
  stage("freeze");
  stage("faults");
  const known = { ...proof(1,"full"), past: { rotation: null, suspension: null, order: null, generation: null } };
  const { reference } = await capture(admin,run,[known,proof(2,"pair"),{ ...proof(3,"pair"), comparisonKey: false }]);
  await rejects(apply(3),"P7514");
  // 2. 두 실제 연결이 같은 계정의 원 판을 선점한다. 먼저 잠근 쪽이 확정하면 다른 쪽은 0행이다.
  const other = db.credentials().caller;
  let late: Promise<unknown> | undefined;
  await caller.$transaction(async tx => {
    const [row] = await tx.$queryRaw<{ n: number; pid: number }[]>`
      SELECT protected_api.baseline(${run}::uuid,${id("U",1)}::uuid) AS n,pg_backend_pid() AS pid`;
    expect(row?.n).toBe(3);
    late = other.$queryRaw`SELECT protected_api.baseline(${run}::uuid,${id("U",1)}::uuid)`
      .then(() => "committed", error => error?.meta?.code);
    const end = performance.now()+3000;
    while (true) {
      const [wait] = await admin.$queryRaw<{ seen: boolean }[]>`SELECT EXISTS (
        SELECT FROM pg_stat_activity WHERE usename='oh_migrator' AND ${row!.pid}::int=ANY(pg_blocking_pids(pid))) AS seen`;
      if (wait?.seen) break;
      if (performance.now()>=end) throw Error("Account wait not observed");
      await new Promise(resolve => setTimeout(resolve,10));
    }
  });
  expect(await late).toBe("P7514");
  expect(await admin.$queryRaw`SELECT count(*)::int AS events FROM public."AuthSessionEvent"
    WHERE kind='BASELINE' AND "loginVersion"=0`).toEqual([{ events: 3 }]);
  // 3. 격리 관리자로만 허가 창을 짧게 만든다. 기존 세션 만료 전에도 이행 허가가 끝나면 모두 취소된다.
  await admin.$transaction(async tx => {
    await tx.$executeRaw`ALTER TABLE protected_data.b05_gate DISABLE TRIGGER seal_gate`;
    await tx.$executeRaw`UPDATE protected_data.b05_gate SET deadline=clock_timestamp()+interval '2 seconds'`;
    await tx.$executeRaw`ALTER TABLE protected_data.b05_gate ENABLE TRIGGER seal_gate`;
  });
  await admin.$executeRaw`UPDATE protected_data.b05_injection SET mode='wait'`;
  await blocked(db,reference,2,()=>admin.$executeRaw`SELECT pg_sleep(greatest(0,extract(epoch FROM deadline-clock_timestamp()))+0.01)
    FROM protected_data.b05_gate`,"P7516",true);
  await rejects(apply(2),"P7512");
  expect(await admin.$queryRaw`SELECT count(*)::int AS changes FROM protected_data.b05_source
    WHERE account=${id("U",2)}::uuid AND revision IS NOT NULL`).toEqual([{ changes: 0 }]);
  expect(await admin.$queryRaw`SELECT count(*)::int AS events FROM public."AuthSessionEvent"`).toEqual([{ events: 3 }]);
});
