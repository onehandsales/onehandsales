-- 역할 : 업무 검증기 설치 전에는 모든 영역의 기록을 닫아 둔다. 과거 사건을 추정하여 채우지 않는다.
BEGIN;
SET LOCAL search_path = pg_catalog, pg_temp;

-- 1. 실제 비부분 부모 키만 참조하고 원천과 대상은 역조사를 위해 독립적으로 보존한다.
CREATE TABLE public."TransitionEvidence" (
  "domain" varchar(64) COLLATE "C" NOT NULL,
  "sourceKey" bytea NOT NULL,
  "phase" varchar(64) COLLATE "C" NOT NULL,
  "step" bigint NOT NULL,
  "evidenceKind" varchar(64) COLLATE "C" NOT NULL,
  "position" integer NOT NULL,
  "size" integer NOT NULL,
  "operation" varchar(64) COLLATE "C" NOT NULL,
  "outcome" varchar(64) COLLATE "C" NOT NULL,
  "workspaceId" uuid,
  "membershipId" uuid,
  "actorId" uuid,
  "userId" uuid,
  "requestId" uuid,
  "roleAtEvent" varchar(64) COLLATE "C",
  "reason" varchar(64) COLLATE "C",
  "subjectKind" varchar(64) COLLATE "C" NOT NULL,
  "subjectId" uuid,
  "relatedId" uuid,
  "beforeVersion" bigint,
  "afterVersion" bigint,
  "cutoffOrder" bigint,
  "memberRevision" integer,
  "accessRevision" integer,
  "occurredAt" timestamptz(3) NOT NULL,
  "observationSource" varchar(64) COLLATE "C",
  "observationKey" bytea,
  "observationValueHash" bytea,
  "observedAt" timestamptz(3),
  "verificationCount" integer,
  "verificationBytes" bigint,
  "verificationHash" bytea,
  CONSTRAINT "TransitionEvidence_pkey" PRIMARY KEY ("domain", "sourceKey", "phase", "step", "evidenceKind", "position"),
  CONSTRAINT "TransitionEvidence_workspaceId_fkey" FOREIGN KEY ("workspaceId")
    REFERENCES public."Workspace" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT "TransitionEvidence_userId_fkey" FOREIGN KEY ("userId")
    REFERENCES public."User" ("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT "TransitionEvidence_membershipId_workspaceId_fkey" FOREIGN KEY ("membershipId", "workspaceId")
    REFERENCES public."WorkspaceMember" ("id", "workspaceId") ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT "TransitionEvidence_actorId_workspaceId_fkey" FOREIGN KEY ("actorId", "workspaceId")
    REFERENCES public."Actor" ("id", "workspaceId") ON DELETE RESTRICT ON UPDATE RESTRICT,
  CONSTRAINT "TransitionEvidence_codes" CHECK ((
    "domain" ~ '^[A-Z0-9_]{1,64}$' AND
    "phase" ~ '^[A-Z0-9_]{1,64}$' AND
    "evidenceKind" ~ '^[A-Z0-9_]{1,64}$' AND
    "operation" ~ '^[A-Z0-9_]{1,64}$' AND
    "outcome" ~ '^[A-Z0-9_]{1,64}$' AND
    ("roleAtEvent" IS NULL OR "roleAtEvent" ~ '^[A-Z0-9_]{1,64}$') AND
    ("reason" IS NULL OR "reason" ~ '^[A-Z0-9_]{1,64}$') AND
    "subjectKind" ~ '^[A-Z0-9_]{1,64}$' AND
    ("observationSource" IS NULL OR "observationSource" ~ '^[A-Z0-9_]{1,64}$')
  ) IS TRUE),
  CONSTRAINT "TransitionEvidence_shape" CHECK ((
    octet_length("sourceKey") BETWEEN 1 AND 128 AND "step" >= 0 AND
    "evidenceKind" IN ('BUSINESS','SECURITY','VERIFICATION') AND
    "position" BETWEEN 0 AND "size" AND ("position" = 0 OR "subjectId" IS NOT NULL) AND
    ("beforeVersion" IS NULL OR "beforeVersion" >= 0) AND
    ("afterVersion" IS NULL OR "afterVersion" >= 0) AND isfinite("occurredAt")
  ) IS TRUE),
  -- MATCH SIMPLE에서 복합 키 일부가 NULL이면 FK 자체가 검사되지 않는다.
  CONSTRAINT "TransitionEvidence_scope" CHECK ((
    ("workspaceId" IS NOT NULL OR "userId" IS NOT NULL) AND
    (("membershipId" IS NULL AND "actorId" IS NULL AND "roleAtEvent" IS NULL) OR
     ("membershipId" IS NOT NULL AND "actorId" IS NOT NULL AND "workspaceId" IS NOT NULL AND
      ("position" > 0 OR "roleAtEvent" IS NOT NULL))) AND
    (num_nonnulls("cutoffOrder","memberRevision","accessRevision") = 0 OR
     ("position" = 0 AND "membershipId" IS NOT NULL AND "userId" IS NOT NULL AND "requestId" IS NULL AND
      "domain" NOT IN ('LEDGER','SUBSCRIPTION') AND "cutoffOrder" >= 0 AND
      "memberRevision" >= 0 AND "accessRevision" >= 0))
  ) IS TRUE),
  CONSTRAINT "TransitionEvidence_request" CHECK ((
    ("requestId" IS NOT NULL) = (
      ("domain","operation") IN (('PROPOSAL','SET_REMINDER'),('PROPOSAL','ADD_RULE'),
                                 ('INVOICE','CREATE'),('INVOICE','EDIT')) AND
      "phase" = 'APPLIED' AND "step" = 0 AND "position" = 0 AND "evidenceKind" = 'SECURITY'
    ) AND ("requestId" IS NULL OR ("userId" IS NOT NULL AND "membershipId" IS NOT NULL
      AND octet_length("sourceKey") = 64 AND
      substr("sourceKey",1,32) = uuid_send("workspaceId") || uuid_send("membershipId")))
  ) IS TRUE),
  -- 시스템 마감의 실행자와 원 명령 소속은 다를 수 있다. 원 키의 소속은 업무 검증기가 대조한다.
  CONSTRAINT "TransitionEvidence_ledger" CHECK ((
    "domain" <> 'LEDGER' OR ("step" = 0 AND "workspaceId" IS NOT NULL AND octet_length("sourceKey") = 64
      AND substr("sourceKey",1,16) = uuid_send("workspaceId")
      AND ("membershipId" IS NULL OR substr("sourceKey",17,16) = uuid_send("membershipId")))
  ) IS TRUE),
  CONSTRAINT "TransitionEvidence_observation" CHECK ((
    CASE WHEN "domain" = 'SUBSCRIPTION' AND "operation" = 'BUY' AND "phase" IN ('OBSERVED','CONFLICT')
    THEN "step" > 0 AND "size" = 0 AND "subjectKind" = 'PURCHASE' AND "sourceKey" = uuid_send("subjectId")
      AND "workspaceId" IS NOT NULL AND "evidenceKind" IN ('BUSINESS','SECURITY')
      AND num_nonnulls("membershipId","userId","reason","relatedId","beforeVersion","afterVersion") = 0
      AND (("phase" = 'OBSERVED' AND "outcome" IN ('APPROVED','DECLINED','UNUSED','NONFINAL'))
        OR ("phase" = 'CONFLICT' AND "outcome" = 'MISMATCH'))
      AND "observationSource" IN ('ORDER','SETTLEMENT') AND octet_length("observationKey") = 32
      AND octet_length("observationValueHash") = 32 AND isfinite("observedAt")
    ELSE num_nonnulls("observationSource","observationKey","observationValueHash","observedAt") = 0 END
  ) IS TRUE),
  CONSTRAINT "TransitionEvidence_verification" CHECK ((
    CASE WHEN "evidenceKind" = 'VERIFICATION'
    THEN "domain" = 'LEDGER' AND "step" = 0 AND "size" = 0 AND "subjectId" IS NOT NULL
      AND octet_length("verificationHash") = 32 AND "verificationCount" >= 0
      AND (("operation" = 'CSV_EXPORT' AND "phase" = 'BOUND' AND "verificationBytes" IS NULL)
        OR ("operation" = 'CSV_EXPORT' AND "phase" = 'APPLIED' AND "verificationBytes" >= 49)
        OR ("operation" = 'CSV_IMPORT' AND "phase" = 'APPLIED' AND "verificationBytes" IS NULL
            AND "verificationCount" BETWEEN 1 AND 1000))
    ELSE num_nonnulls("verificationCount","verificationBytes","verificationHash") = 0 END
  ) IS TRUE),
  -- 2. 첫 소유 업무가 제한 함수·양방향 검사·권한을 함께 이행할 때만 닫힌 허용 목록으로 교체한다.
  CONSTRAINT "TransitionEvidence_no_domain" CHECK (false)
);
REVOKE ALL ON public."TransitionEvidence" FROM PUBLIC;
CREATE INDEX "TransitionEvidence_subject_idx" ON public."TransitionEvidence"
  ("workspaceId","subjectKind","subjectId","afterVersion") WHERE "subjectId" IS NOT NULL;
CREATE UNIQUE INDEX "TransitionEvidence_observation_key" ON public."TransitionEvidence"
  ("domain","sourceKey","phase","evidenceKind","observationKey") WHERE "observationKey" IS NOT NULL;

-- 3. 업무가 고정한 기대 집합과 같은 T에서 RETURNING으로 얻은 실집합을 중복까지 양방향 대조한다.
-- 역할 : 제한 함수 내부의 검산 전용 경계다. 입력 행으로 직접 쓰거나 성공을 재구성하지 않는다.
CREATE FUNCTION public.assert_transition_evidence(
  expected public."TransitionEvidence"[], actual public."TransitionEvidence"[]
) RETURNS void LANGUAGE plpgsql IMMUTABLE SECURITY INVOKER
SET search_path = pg_catalog, pg_temp AS $compare$
BEGIN
  IF coalesce(cardinality(expected), 0) = 0 OR cardinality(expected) IS DISTINCT FROM cardinality(actual)
     OR EXISTS (
       (SELECT * FROM unnest(expected) EXCEPT ALL SELECT * FROM unnest(actual))
       UNION ALL
       (SELECT * FROM unnest(actual) EXCEPT ALL SELECT * FROM unnest(expected))
     )
  THEN RAISE EXCEPTION USING ERRCODE = 'P7041', MESSAGE = 'Transition evidence mismatch'; END IF;
END
$compare$;
REVOKE ALL ON FUNCTION public.assert_transition_evidence(public."TransitionEvidence"[], public."TransitionEvidence"[]) FROM PUBLIC;

-- 기능 : 일반 수정과 삭제를 금지한다. 정리 소유자의 제한 함수가 승인한 대응 집합만 지운다.
CREATE FUNCTION public.protect_transition_evidence() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, pg_temp AS $guard$
BEGIN
  IF TG_OP = 'DELETE' AND current_user = 'oh_cleanup_owner' THEN RETURN OLD; END IF;
  RAISE EXCEPTION USING ERRCODE = 'P7042', MESSAGE = 'Immutable transition evidence';
END
$guard$;
REVOKE ALL ON FUNCTION public.protect_transition_evidence() FROM PUBLIC;
CREATE TRIGGER "TransitionEvidence_immutable" BEFORE UPDATE OR DELETE ON public."TransitionEvidence"
  FOR EACH ROW EXECUTE FUNCTION public.protect_transition_evidence();

-- 기능 : 한 종류의 머리에서만 전체 수를 세고 각 대상은 PK로 공통 값과 머리 존재를 검사한다.
-- 전이 간 필수 쌍과 실제 대상 ID·판본은 업무 양쪽의 지연 검사에서 별도로 대조한다.
CREATE FUNCTION public.check_transition_group() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, pg_temp AS $group$
DECLARE
  r public."TransitionEvidence";
  n bigint;
BEGIN
  IF TG_OP = 'DELETE' THEN r := OLD; ELSE r := NEW; END IF;
  IF r."position" = 0 THEN
    SELECT count(*) INTO n FROM public."TransitionEvidence" e
      WHERE (e.domain,e."sourceKey",e.phase,e.step,e."evidenceKind") =
            (r.domain,r."sourceKey",r.phase,r.step,r."evidenceKind");
    IF n = (CASE WHEN TG_OP = 'DELETE' THEN 0 ELSE r.size::bigint + 1 END) THEN RETURN NULL; END IF;
  ELSIF TG_OP = 'DELETE' THEN
    IF NOT EXISTS (SELECT FROM public."TransitionEvidence" e
      WHERE (e.domain,e."sourceKey",e.phase,e.step,e."evidenceKind",e."position") =
            (r.domain,r."sourceKey",r.phase,r.step,r."evidenceKind",0)) THEN RETURN NULL; END IF;
  ELSIF EXISTS (SELECT FROM public."TransitionEvidence" h
    WHERE (h.domain,h."sourceKey",h.phase,h.step,h."evidenceKind",h."position") =
          (r.domain,r."sourceKey",r.phase,r.step,r."evidenceKind",0)
      AND (r."roleAtEvent" IS NULL OR r."roleAtEvent" = h."roleAtEvent")
      AND (h.size,h.operation,h.outcome,h."workspaceId",h."membershipId",h."actorId",h."userId",h."occurredAt")
        IS NOT DISTINCT FROM
          (r.size,r.operation,r.outcome,r."workspaceId",r."membershipId",r."actorId",r."userId",r."occurredAt")
  ) THEN RETURN NULL; END IF;
  RAISE EXCEPTION USING ERRCODE = 'P7043', MESSAGE = 'Incomplete transition group';
END
$group$;
REVOKE ALL ON FUNCTION public.check_transition_group() FROM PUBLIC;
CREATE CONSTRAINT TRIGGER "TransitionEvidence_group" AFTER INSERT OR DELETE ON public."TransitionEvidence"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION public.check_transition_group();

-- 4. PUBLIC 회수만으로는 명시된 기본 수혜자의 권한이 남는다. 타 역할의 정책은 바꾸지 않고 이행을 중단한다.
DO $acl$
BEGIN
  IF EXISTS (
    SELECT FROM pg_class t, aclexplode(coalesce(t.relacl,acldefault('r',t.relowner))) a
    WHERE t.oid = 'public."TransitionEvidence"'::regclass AND a.grantee <> t.relowner
  ) OR EXISTS (
    SELECT FROM pg_proc p, aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
    WHERE p.oid IN (
      'public.assert_transition_evidence(public."TransitionEvidence"[],public."TransitionEvidence"[])'::regprocedure,
      'public.protect_transition_evidence()'::regprocedure, 'public.check_transition_group()'::regprocedure
    ) AND a.grantee <> p.proowner
  ) THEN RAISE EXCEPTION USING ERRCODE = 'P7047', MESSAGE = 'Unexpected transition privileges'; END IF;
END
$acl$;

COMMENT ON TABLE public."TransitionEvidence" IS '전이별 업무·보안·검산의 독립 대조 근거';
COMMENT ON COLUMN public."TransitionEvidence"."domain" IS '업무 검증기가 소유하는 고정 영역 코드';
COMMENT ON COLUMN public."TransitionEvidence"."sourceKey" IS '회전하는 자격과 구분한 업무별 원천 대응 키';
COMMENT ON COLUMN public."TransitionEvidence"."phase" IS '접수·효과·관찰 등을 구분하는 전이 단계';
COMMENT ON COLUMN public."TransitionEvidence"."step" IS '같은 단계에서의 사건 순번이며 단일 사건은 0';
COMMENT ON COLUMN public."TransitionEvidence"."evidenceKind" IS '업무·보안·독립 검산 근거의 구분';
COMMENT ON COLUMN public."TransitionEvidence"."position" IS '머리 0과 해당 대상의 1부터 시작하는 순번';
COMMENT ON COLUMN public."TransitionEvidence"."size" IS '머리를 제외한 이 근거의 필수 대상 수';
COMMENT ON COLUMN public."TransitionEvidence"."operation" IS '원천이 허용한 동작 코드';
COMMENT ON COLUMN public."TransitionEvidence"."outcome" IS '해당 단계의 확정 판정 코드';
COMMENT ON COLUMN public."TransitionEvidence"."workspaceId" IS '사건의 원 작업공간';
COMMENT ON COLUMN public."TransitionEvidence"."membershipId" IS '사건을 실행한 소속';
COMMENT ON COLUMN public."TransitionEvidence"."actorId" IS '같은 공간에서 실행한 사람';
COMMENT ON COLUMN public."TransitionEvidence"."userId" IS '사건의 처리 계정';
COMMENT ON COLUMN public."TransitionEvidence"."requestId" IS '지정된 최초 적용 보안 머리의 신뢰 요청 식별자';
COMMENT ON COLUMN public."TransitionEvidence"."roleAtEvent" IS '실행 시점에 서버가 확인한 역할';
COMMENT ON COLUMN public."TransitionEvidence"."reason" IS '업무별로 승인한 보류·종료 사유 코드';
COMMENT ON COLUMN public."TransitionEvidence"."subjectKind" IS '해당 효과의 원본 종류';
COMMENT ON COLUMN public."TransitionEvidence"."subjectId" IS '효과에 대응하는 영속 원본 식별자';
COMMENT ON COLUMN public."TransitionEvidence"."relatedId" IS '복합 대상의 추가 연결 식별자';
COMMENT ON COLUMN public."TransitionEvidence"."beforeVersion" IS '효과 적용 전 판본 또는 순번';
COMMENT ON COLUMN public."TransitionEvidence"."afterVersion" IS '효과 적용 후 판본 또는 순번';
COMMENT ON COLUMN public."TransitionEvidence"."cutoffOrder" IS '위임 접수 때의 원 자격 차단선';
COMMENT ON COLUMN public."TransitionEvidence"."memberRevision" IS '위임 접수 때의 소속 판본';
COMMENT ON COLUMN public."TransitionEvidence"."accessRevision" IS '위임 접수 때의 공간 접근 판본';
COMMENT ON COLUMN public."TransitionEvidence"."occurredAt" IS '같은 전이를 확정한 서버 시각';
COMMENT ON COLUMN public."TransitionEvidence"."observationSource" IS '구독 관찰의 승인된 확인 경로';
COMMENT ON COLUMN public."TransitionEvidence"."observationKey" IS '구독 관찰 사건의 고정 비교값';
COMMENT ON COLUMN public."TransitionEvidence"."observationValueHash" IS '구독 관찰 판정 내용의 고정 비교값';
COMMENT ON COLUMN public."TransitionEvidence"."observedAt" IS '공급자 증거를 실제 관찰한 시각';
COMMENT ON COLUMN public."TransitionEvidence"."verificationCount" IS '비용 CSV 독립 검산의 논리 행 수';
COMMENT ON COLUMN public."TransitionEvidence"."verificationBytes" IS '비용 CSV 완성 본문의 UTF-8 바이트 수';
COMMENT ON COLUMN public."TransitionEvidence"."verificationHash" IS '비용 CSV 단계별 독립 검산값';
COMMIT;
