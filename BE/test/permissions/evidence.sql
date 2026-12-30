-- 역할 : 일회성 격리 DB에서만 이미 승인한 합성 명령과 원본의 판 변경을 검증한다.
\set ON_ERROR_STOP on
DO $guard$
BEGIN
  IF current_setting('oh_b02.bootstrap', true) IS DISTINCT FROM current_database()
    OR session_user !~ '^fixture_[0-9a-f]{16}$'
    OR current_database() <> 'oh_b02_' || substr(session_user,9)
    OR inet_server_addr() IS DISTINCT FROM inet '127.0.0.1'
  THEN RAISE EXCEPTION USING ERRCODE = 'P7003', MESSAGE = 'Missing fixture bootstrap'; END IF;
END
$guard$;

-- 1. 실제 migration은 닫혀 있다. 소유 역할로도 미등록 영역이 거절됨을 먼저 검사한다.
SET LOCAL ROLE oh_ddl;
DO $closed$
DECLARE rejected text;
BEGIN
  BEGIN
    INSERT INTO public."TransitionEvidence" (domain,"sourceKey",phase,step,"evidenceKind","position",
      size,operation,outcome,"workspaceId","subjectKind","occurredAt")
    VALUES ('SAMPLE',uuid_send(gen_random_uuid()),'APPLIED',0,'BUSINESS',0,0,'APPLY','DONE',
      gen_random_uuid(),'COMMAND',clock_timestamp());
    RAISE EXCEPTION 'Unexpected open domain';
  EXCEPTION WHEN check_violation THEN
    GET STACKED DIAGNOSTICS rejected = CONSTRAINT_NAME;
    IF rejected <> 'TransitionEvidence_no_domain' THEN RAISE; END IF;
  END;
END
$closed$;
RESET ROLE;

-- 2. 시험용으로만 원천 키 하나와 변경할 순서·판본을 미리 확정한다. 가격·본문·자격은 없다.
GRANT USAGE ON SCHEMA public TO oh_change_owner, oh_cleanup_owner;
SET LOCAL ROLE oh_ddl;
ALTER TABLE public."TransitionEvidence" DROP CONSTRAINT "TransitionEvidence_no_domain",
  ADD CONSTRAINT sample_only CHECK ((
    domain = 'SAMPLE' AND octet_length("sourceKey") = 16 AND phase = 'APPLIED' AND step = 0
    AND operation = 'APPLY' AND outcome = 'DONE' AND "subjectId" IS NOT NULL
    AND "roleAtEvent" = 'OWNER' AND "userId" IS NOT NULL AND "cutoffOrder" IS NULL
    AND "reason" IS NULL AND "relatedId" IS NULL
    AND (("position" = 0 AND "subjectKind" = 'COMMAND' AND "beforeVersion" IS NULL AND "afterVersion" IS NULL)
      OR ("position" > 0 AND "evidenceKind" = 'BUSINESS' AND "subjectKind" = 'ITEM'
        AND "afterVersion" - 1 = "beforeVersion"))
  ) IS TRUE);
CREATE TABLE protected_data.sample_command (
  id uuid PRIMARY KEY, space uuid NOT NULL, member uuid NOT NULL, actor uuid NOT NULL, account uuid NOT NULL,
  targets uuid[] NOT NULL, versions bigint[] NOT NULL, dedicated boolean NOT NULL,
  expires_at timestamptz NOT NULL, applied_at timestamptz(3), applied_xid xid8 UNIQUE,
  gate bigint CONSTRAINT sample_gate REFERENCES protected_data.parent(id) DEFERRABLE INITIALLY DEFERRED,
  purge_after timestamptz, retired_xid xid8 UNIQUE,
  CHECK (cardinality(targets) = cardinality(versions) AND (NOT dedicated OR cardinality(targets) = 0)),
  CHECK ((num_nonnulls(applied_at,applied_xid,gate) IN (0,3)) AND
         (retired_xid IS NULL OR (purge_after IS NOT NULL AND applied_at IS NOT NULL)))
);
-- 전용 사건은 공통 업무 머리를 대신하는 독립 자료다. 합성 명령의 보안 머리는 여전히 필수다.
CREATE TABLE protected_data.sample_event (
  command_id uuid PRIMARY KEY REFERENCES protected_data.sample_command(id),
  space uuid NOT NULL, actor uuid NOT NULL, applied_at timestamptz(3) NOT NULL
);
COMMENT ON TABLE protected_data.sample_event IS '시험용 독립 업무 사건';
GRANT SELECT, INSERT ON protected_data.sample_event TO oh_change_owner;
GRANT SELECT ON protected_data.sample_event TO oh_cleanup_owner;
CREATE TABLE protected_data.sample_item (
  id uuid PRIMARY KEY, space uuid NOT NULL, revision bigint NOT NULL CHECK (revision >= 0),
  command_id uuid REFERENCES protected_data.sample_command(id), pos integer,
  UNIQUE (command_id,pos), CHECK ((command_id IS NULL) = (pos IS NULL))
);
COMMENT ON TABLE protected_data.sample_command IS '시험용 일회 명령과 전용 확정·재실행 차단 기록';
COMMENT ON TABLE protected_data.sample_item IS '시험용 원본과 최초 효과의 순서';
GRANT EXECUTE ON FUNCTION public.assert_transition_evidence(public."TransitionEvidence"[], public."TransitionEvidence"[])
  TO oh_change_owner, oh_cleanup_owner;
-- 잠금에 필요한 쓰기 권한은 NOLOGIN 소유자의 시각 열 한 개로 제한한다.
GRANT SELECT (id,status), UPDATE ("updatedAt") ON public."User" TO oh_change_owner;
GRANT SELECT (id), UPDATE ("updatedAt") ON public."Workspace" TO oh_change_owner;
GRANT SELECT (id,"workspaceId","userId",role), UPDATE ("updatedAt") ON public."WorkspaceMember" TO oh_change_owner;
GRANT SELECT (id,"workspaceId","workspaceMemberId",type), UPDATE ("updatedAt") ON public."Actor" TO oh_change_owner;
GRANT SELECT, INSERT ON public."TransitionEvidence" TO oh_change_owner;
GRANT SELECT, DELETE ON public."TransitionEvidence" TO oh_cleanup_owner;
GRANT SELECT, UPDATE (applied_at,applied_xid,gate) ON protected_data.sample_command TO oh_change_owner;
GRANT SELECT, UPDATE (retired_xid) ON protected_data.sample_command TO oh_cleanup_owner;
GRANT SELECT, UPDATE (revision,command_id,pos) ON protected_data.sample_item TO oh_change_owner;
GRANT SELECT ON protected_data.sample_item TO oh_cleanup_owner;

-- 기능 : 원 명령의 고정 입력에서만 기대 행을 만든다. 실제 변경이나 저장한 증거를 다시 읽어 대체하지 않는다.
CREATE FUNCTION protected_internal.sample_expected(c protected_data.sample_command)
RETURNS SETOF public."TransitionEvidence" LANGUAGE sql STABLE SECURITY INVOKER
SET search_path = pg_catalog, pg_temp AS $expected$
  WITH rows(kind,pos,n) AS (
    SELECT 'SECURITY',0,0
    UNION ALL
    SELECT 'BUSINESS',i,cardinality(c.targets)
      FROM generate_series(0,cardinality(c.targets)) i WHERE NOT c.dedicated
  )
  SELECT 'SAMPLE'::varchar,uuid_send(c.id),'APPLIED'::varchar,0::bigint,kind::varchar,pos,n,
    'APPLY'::varchar,'DONE'::varchar,c.space,c.member,c.actor,c.account,NULL::uuid,
    'OWNER'::varchar,NULL::varchar,(CASE WHEN pos = 0 THEN 'COMMAND' ELSE 'ITEM' END)::varchar,
    CASE WHEN pos = 0 THEN c.id ELSE c.targets[pos] END,NULL::uuid,c.versions[pos],c.versions[pos]+1,
    NULL::bigint,NULL::integer,NULL::integer,c.applied_at,NULL::varchar,NULL::bytea,NULL::bytea,
    NULL::timestamptz,NULL::integer,NULL::bigint,NULL::bytea
  FROM rows
$expected$;

-- 기능 : 원 결과 확인·정리·지연 검사에서 명령과 원본, 증거 중 어느 한쪽의 유실도 거절한다.
CREATE FUNCTION protected_internal.check_sample(k uuid) RETURNS void LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, pg_temp AS $check$
DECLARE
  c protected_data.sample_command;
  stored public."TransitionEvidence"[];
BEGIN
  SELECT * INTO STRICT c FROM protected_data.sample_command WHERE id = k;
  IF EXISTS (
    SELECT FROM protected_data.sample_event e WHERE e.command_id = k AND
      (NOT c.dedicated OR (e.space,e.actor,e.applied_at) IS DISTINCT FROM (c.space,c.actor,c.applied_at))
  ) OR (c.dedicated AND c.applied_at IS NOT NULL AND
        NOT EXISTS (SELECT FROM protected_data.sample_event WHERE command_id = k))
  THEN RAISE EXCEPTION USING ERRCODE = 'P7048', MESSAGE = 'Unexpected dedicated event'; END IF;
  SELECT array_agg(e) INTO stored FROM public."TransitionEvidence" e
    WHERE e.domain = 'SAMPLE' AND e."sourceKey" = uuid_send(k);
  IF c.applied_at IS NULL THEN
    IF stored IS NOT NULL OR EXISTS (SELECT FROM protected_data.sample_item WHERE command_id = k)
    THEN RAISE EXCEPTION 'Unexpected effect'; END IF;
    RETURN;
  END IF;
  IF (SELECT count(*) FROM protected_data.sample_item WHERE command_id = k) <> cardinality(c.targets)
     OR EXISTS (SELECT FROM protected_data.sample_item i WHERE i.command_id = k AND
       (i.space,i.id,i.revision) IS DISTINCT FROM (c.space,c.targets[i.pos],c.versions[i.pos]+1))
  THEN RAISE EXCEPTION USING ERRCODE = 'P7044', MESSAGE = 'Unexpected source'; END IF;
  IF c.retired_xid IS NULL THEN
    PERFORM public.assert_transition_evidence(ARRAY(SELECT e FROM protected_internal.sample_expected(c) e),stored);
  ELSIF stored IS NOT NULL THEN RAISE EXCEPTION 'Retired evidence'; END IF;
END
$check$;

-- 기능 : 명령에서 전체를 한 번 검산하고 원본·증거 쪽은 이번 적용 또는 정리의 실제 소속을 검사한다.
CREATE FUNCTION protected_internal.sample_pair() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, pg_temp AS $pair$
DECLARE k uuid;
BEGIN
  IF TG_TABLE_NAME = 'sample_command' THEN
    IF TG_OP = 'DELETE' THEN RAISE EXCEPTION 'Missing command'; END IF;
    PERFORM protected_internal.check_sample(NEW.id);
    RETURN NULL;
  ELSIF TG_TABLE_NAME = 'sample_event' THEN
    IF TG_OP <> 'INSERT' THEN RAISE EXCEPTION 'Fixed event'; END IF;
    IF NOT EXISTS (SELECT FROM protected_data.sample_command c WHERE c.id = NEW.command_id
                    AND c.dedicated AND c.applied_xid = pg_current_xact_id()
                    AND (c.space,c.actor,c.applied_at) = (NEW.space,NEW.actor,NEW.applied_at))
    THEN RAISE EXCEPTION USING ERRCODE = 'P7048', MESSAGE = 'Unpaired event'; END IF;
    RETURN NULL;
  ELSIF TG_TABLE_NAME = 'sample_item' THEN
    IF TG_OP <> 'INSERT' AND OLD.command_id IS NOT NULL THEN RAISE EXCEPTION 'Fixed source'; END IF;
    IF TG_OP = 'DELETE' OR (TG_OP = 'INSERT' AND NEW.command_id IS NULL) THEN RETURN NULL; END IF;
    IF NEW.command_id IS NULL THEN RAISE EXCEPTION USING ERRCODE = 'P7045', MESSAGE = 'Unbound change'; END IF;
    -- 전체 검사가 먼저 끝나도 같은 T 번호만으로 추가 효과를 허용하지 않는다.
    IF NOT EXISTS (SELECT FROM protected_data.sample_command c WHERE c.id = NEW.command_id
      AND NEW.pos BETWEEN 1 AND cardinality(c.targets)
      AND (NEW.space,NEW.id,NEW.revision) = (c.space,c.targets[NEW.pos],c.versions[NEW.pos]+1))
    THEN RAISE EXCEPTION USING ERRCODE = 'P7044', MESSAGE = 'Unplanned source'; END IF;
    k := NEW.command_id;
  ELSIF TG_OP = 'DELETE' THEN
    k := encode(OLD."sourceKey",'hex')::uuid;
  ELSE
    k := encode(NEW."sourceKey",'hex')::uuid;
    IF NEW."evidenceKind" = 'BUSINESS' AND EXISTS (
      SELECT FROM protected_data.sample_command WHERE id = k AND dedicated
    ) THEN RAISE EXCEPTION USING ERRCODE = 'P7048', MESSAGE = 'Duplicate business event'; END IF;
  END IF;
  IF NOT EXISTS (SELECT FROM protected_data.sample_command c WHERE c.id = k
      AND CASE WHEN TG_OP = 'DELETE' THEN c.retired_xid ELSE c.applied_xid END = pg_current_xact_id())
  THEN RAISE EXCEPTION USING ERRCODE = 'P7045', MESSAGE = 'Missing paired transition'; END IF;
  RETURN NULL;
END
$pair$;
CREATE CONSTRAINT TRIGGER sample_command_pair AFTER INSERT OR UPDATE OR DELETE ON protected_data.sample_command
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_internal.sample_pair();
CREATE CONSTRAINT TRIGGER sample_event_pair AFTER INSERT OR UPDATE OR DELETE ON protected_data.sample_event
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_internal.sample_pair();
CREATE CONSTRAINT TRIGGER sample_item_pair AFTER INSERT OR UPDATE OR DELETE ON protected_data.sample_item
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_internal.sample_pair();
CREATE CONSTRAINT TRIGGER sample_evidence_pair AFTER INSERT OR DELETE ON public."TransitionEvidence"
  DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_internal.sample_pair();

-- 기능 : 원천이 가리키는 부모를 항상 같은 순서로 보호하고 실제 동일인과 역할을 검사한다.
CREATE FUNCTION protected_internal.sample_actor(c protected_data.sample_command) RETURNS void
LANGUAGE plpgsql SECURITY INVOKER SET search_path = pg_catalog, pg_temp AS $actor$
BEGIN
  PERFORM FROM public."User" WHERE id = c.account AND status = 'ACTIVE' FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Account unavailable'; END IF;
  PERFORM FROM public."Workspace" WHERE id = c.space FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Space unavailable'; END IF;
  -- 현재 schema에는 사람 Actor의 별도 유일 키가 없다. 소속 FK 진입도 막은 뒤 전체 후보를 확인한다.
  PERFORM FROM public."WorkspaceMember" WHERE id = c.member AND "workspaceId" = c.space
    AND "userId" = c.account AND role = 'OWNER' FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Member unavailable'; END IF;
  -- 기존 비사람 행은 FK 변경 없이 사람으로 바뀔 수 있다. 모든 후보를 잠근 뒤 새 문장으로 판정한다.
  PERFORM FROM public."Actor" WHERE "workspaceId" = c.space AND "workspaceMemberId" = c.member
    ORDER BY id FOR SHARE;
  IF ARRAY(SELECT id FROM public."Actor" WHERE "workspaceId" = c.space
      AND "workspaceMemberId" = c.member AND type = 'WORKSPACE_MEMBER' ORDER BY id)
      IS DISTINCT FROM ARRAY[c.actor]
  THEN RAISE EXCEPTION 'Actor unavailable'; END IF;
END
$actor$;
GRANT EXECUTE ON FUNCTION protected_internal.sample_actor(protected_data.sample_command) TO oh_change_owner;
GRANT EXECUTE ON FUNCTION protected_internal.sample_expected(protected_data.sample_command),
  protected_internal.check_sample(uuid) TO oh_change_owner, oh_cleanup_owner;
GRANT CREATE ON SCHEMA protected_api TO oh_change_owner, oh_cleanup_owner;
RESET ROLE;

-- 3. 03의 runner는 명령 키만 전달한다. 허용 업무·기대 대상·이력 값은 클라이언트가 지정하지 않는다.
SET LOCAL ROLE oh_change_owner;
-- 기능 : 단일 변경에서 기존 명령, 실제 변경, 필수 이력 양쪽을 비교하고 최종 자격까지 검사한다.
CREATE FUNCTION protected_api.apply_sample(command_key text) RETURNS bigint LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp AS $apply$
DECLARE
  c protected_data.sample_command;
  saved protected_data.sample_command;
  expected public."TransitionEvidence"[];
  inserted public."TransitionEvidence"[];
  mismatch boolean;
BEGIN
  -- 1. 고정 부모와 대상 PK를 먼저 잠근 뒤 명령을 다시 읽는다. 대기 중 입력이 바뀌면 새로 계획한다.
  IF current_setting('transaction_isolation') <> 'read committed' THEN RAISE EXCEPTION 'Expected RC'; END IF;
  SELECT * INTO STRICT c FROM protected_data.sample_command WHERE id = command_key::uuid;
  PERFORM protected_internal.sample_actor(c);
  PERFORM FROM protected_data.sample_item WHERE id = ANY(c.targets) ORDER BY id FOR UPDATE;
  SELECT * INTO STRICT saved FROM protected_data.sample_command WHERE id = c.id FOR UPDATE;
  IF saved IS DISTINCT FROM c OR c.applied_at IS NOT NULL OR c.expires_at <= clock_timestamp()
    OR NOT protected_internal.login_allowed('oh_writer','protected_api.apply_sample(text)')
  THEN RAISE EXCEPTION USING ERRCODE = 'P7046', MESSAGE = 'Unavailable command'; END IF;
  PERFORM protected_internal.check_sample(c.id);

  -- 2. 실제 원본 변경의 RETURNING을 입력 순번·원본·공간·명령·새 판과 양방향 대조한다.
  WITH wanted AS (
    SELECT c.targets[i] AS id,c.space AS space,c.id AS command_id,i AS pos,c.versions[i]+1 AS revision
    FROM generate_subscripts(c.targets,1) i
  ), changed AS (
    UPDATE protected_data.sample_item t SET command_id = c.id,pos = w.pos,revision = t.revision+1
    FROM wanted w WHERE t.id = w.id AND t.space = w.space AND t.command_id IS NULL AND t.revision = w.revision-1
    RETURNING t.id,t.space,t.command_id,t.pos,t.revision
  )
  SELECT EXISTS (
    (TABLE wanted EXCEPT ALL TABLE changed) UNION ALL (TABLE changed EXCEPT ALL TABLE wanted)
  ) INTO mismatch;
  IF mismatch THEN RAISE EXCEPTION USING ERRCODE = 'P7044', MESSAGE = 'Unexpected change set'; END IF;
  c.applied_at := clock_timestamp();
  c.applied_xid := pg_current_xact_id();
  c.gate := 1;
  UPDATE protected_data.sample_command SET applied_at = c.applied_at,applied_xid = c.applied_xid,gate = c.gate
    WHERE id = c.id AND applied_at IS NULL RETURNING * INTO STRICT saved;
  IF saved IS DISTINCT FROM c THEN RAISE EXCEPTION 'Unexpected command'; END IF;

  -- 3. 실제 추가한 행도 별도로 비교한다. 전용 근거가 충분한 경우에는 보안 행만 생성한다.
  IF c.dedicated THEN
    INSERT INTO protected_data.sample_event VALUES (c.id,c.space,c.actor,c.applied_at);
    IF NOT FOUND THEN RAISE EXCEPTION USING ERRCODE = 'P7048', MESSAGE = 'Missing dedicated event'; END IF;
  END IF;
  expected := ARRAY(SELECT e FROM protected_internal.sample_expected(c) e);
  WITH added AS (INSERT INTO public."TransitionEvidence" SELECT * FROM unnest(expected) RETURNING *)
    SELECT array_agg(a::public."TransitionEvidence") INTO inserted FROM added a;
  PERFORM public.assert_transition_evidence(expected,inserted);

  -- 4. 지연 부모와 양방향 검사까지 마친 뒤 새 SQL에서 자기 판과 현재 로그인·기한을 본다.
  SET CONSTRAINTS protected_data.sample_gate, protected_data.sample_command_pair, protected_data.sample_item_pair,
    protected_data.sample_event_pair, public."TransitionEvidence_group", public.sample_evidence_pair IMMEDIATE;
  IF NOT protected_internal.login_allowed('oh_writer','protected_api.apply_sample(text)')
    OR NOT EXISTS (SELECT FROM protected_data.sample_command s WHERE s.id = c.id
      AND s IS NOT DISTINCT FROM c AND s.expires_at > clock_timestamp())
  THEN RAISE EXCEPTION USING ERRCODE = 'P7002', MESSAGE = 'Final authorization failed'; END IF;
  RETURN cardinality(c.targets);
END
$apply$;

-- 기능 : 현 권한과 보존 근거를 확인하고 명령에 남은 원 결과만 돌려준다. 변경을 재개하지 않는다.
CREATE FUNCTION protected_api.sample_result(command_key text) RETURNS bigint LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp AS $result$
DECLARE c protected_data.sample_command;
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' THEN RAISE EXCEPTION 'Expected RC'; END IF;
  SELECT * INTO STRICT c FROM protected_data.sample_command WHERE id = command_key::uuid;
  PERFORM protected_internal.sample_actor(c);
  PERFORM FROM protected_data.sample_command s WHERE s.id = c.id AND s IS NOT DISTINCT FROM c
    AND s.applied_at IS NOT NULL AND s.retired_xid IS NULL FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'No retained result'; END IF;
  PERFORM protected_internal.check_sample(c.id);
  IF NOT protected_internal.login_allowed('oh_writer','protected_api.sample_result(text)')
  THEN RAISE EXCEPTION 'Invalid reader'; END IF;
  RETURN cardinality(c.targets);
END
$result$;
GRANT EXECUTE ON FUNCTION protected_api.apply_sample(text),protected_api.sample_result(text) TO oh_writer;
RESET ROLE;

-- 4. 승인 기한과 영구 차단 근거를 갖춘 종료 명령만 전체 정리한다. 원본과 명령은 보존한다.
SET LOCAL ROLE oh_cleanup_owner;
-- 기능 : 보존 중인 명령 자체를 재실행 차단선으로 유지하고 부분 정리를 거절한다.
CREATE FUNCTION protected_api.purge_sample(command_key text) RETURNS bigint LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, pg_temp AS $purge$
DECLARE
  c protected_data.sample_command;
  removed public."TransitionEvidence"[];
BEGIN
  IF current_setting('transaction_isolation') <> 'read committed' THEN RAISE EXCEPTION 'Expected RC'; END IF;
  SELECT * INTO STRICT c FROM protected_data.sample_command WHERE id = command_key::uuid FOR UPDATE;
  IF c.applied_at IS NULL OR c.retired_xid IS NOT NULL OR c.purge_after IS NULL OR c.purge_after > clock_timestamp()
  THEN RAISE EXCEPTION 'Retention required'; END IF;
  PERFORM protected_internal.check_sample(c.id);
  UPDATE protected_data.sample_command SET retired_xid = pg_current_xact_id() WHERE id = c.id;
  WITH gone AS (DELETE FROM public."TransitionEvidence"
    WHERE domain = 'SAMPLE' AND "sourceKey" = uuid_send(c.id) RETURNING *)
    SELECT array_agg(g::public."TransitionEvidence") INTO removed FROM gone g;
  PERFORM public.assert_transition_evidence(ARRAY(SELECT e FROM protected_internal.sample_expected(c) e),removed);
  SET CONSTRAINTS protected_data.sample_command_pair, public."TransitionEvidence_group",
    public.sample_evidence_pair IMMEDIATE;
  IF NOT protected_internal.login_allowed('oh_cleaner','protected_api.purge_sample(text)')
    OR NOT EXISTS (SELECT FROM protected_data.sample_command WHERE id = c.id AND retired_xid = pg_current_xact_id())
  THEN RAISE EXCEPTION 'Invalid cleanup'; END IF;
  RETURN cardinality(removed);
END
$purge$;
GRANT EXECUTE ON FUNCTION protected_api.purge_sample(text) TO oh_cleaner;
RESET ROLE;
REVOKE CREATE ON SCHEMA protected_api FROM oh_change_owner, oh_cleanup_owner;

-- 5. 관리자만 선택할 수 있는 결함을 실제 RETURNING 이전에 주입한다. 실행 함수의 인자가 아니다.
SET LOCAL ROLE oh_ddl;
CREATE TABLE protected_data.sample_fault (id uuid PRIMARY KEY, fault text NOT NULL);
GRANT SELECT ON protected_data.sample_fault TO oh_change_owner, oh_cleanup_owner;
-- 기능 : 동일 수 교체·누락·판본 혼입·부분 삭제가 전체 변경과 함께 취소되는지 확인한다.
CREATE FUNCTION protected_internal.inject_sample_fault() RETURNS trigger LANGUAGE plpgsql SECURITY INVOKER
SET search_path = pg_catalog, pg_temp AS $inject$
DECLARE f text;
BEGIN
  IF TG_TABLE_NAME = 'sample_event' THEN
    SELECT fault INTO f FROM protected_data.sample_fault WHERE id = NEW.command_id;
    IF f = 'missing_event' THEN RETURN NULL; END IF;
    IF f = 'wrong_event' THEN NEW.actor := gen_random_uuid(); END IF;
    RETURN NEW;
  END IF;
  IF TG_TABLE_NAME = 'sample_item' THEN
    SELECT fault INTO f FROM protected_data.sample_fault WHERE id = NEW.command_id;
    IF f = 'no_change' THEN RETURN NULL; END IF;
    IF f = 'changed_id' AND NEW.pos = 2 THEN NEW.id := gen_random_uuid(); END IF;
    RETURN NEW;
  END IF;
  IF TG_OP = 'DELETE' THEN
    SELECT fault INTO f FROM protected_data.sample_fault WHERE id = encode(OLD."sourceKey",'hex')::uuid;
    IF f = 'keep_one' AND OLD."position" = 2 THEN RETURN NULL; END IF;
    RETURN OLD;
  END IF;
  IF NEW.domain <> 'SAMPLE' THEN RETURN NEW; END IF;
  SELECT fault INTO f FROM protected_data.sample_fault WHERE id = encode(NEW."sourceKey",'hex')::uuid;
  IF NEW."evidenceKind" = 'SECURITY' THEN
    IF f = 'no_security' THEN RETURN NULL; END IF;
    -- 본문 UPDATE RETURNING을 대조한 뒤 별도 원본 한 건을 바꿔 최종 저장 집합의 역검사를 시험한다.
    IF f = 'extra_write' THEN
      UPDATE protected_data.sample_item SET revision=revision+1,command_id=NEW."subjectId",pos=4
        WHERE space=NEW."workspaceId" AND command_id IS NULL;
    END IF;
  ELSIF f = 'no_business' OR f = 'missing_' || NEW."position" THEN RETURN NULL;
  ELSIF f = 'swap' AND NEW."position" IN (1,2) THEN
    SELECT targets[3-NEW."position"] INTO NEW."subjectId" FROM protected_data.sample_command
      WHERE id = encode(NEW."sourceKey",'hex')::uuid;
  ELSIF NEW."position" = 2 THEN
    CASE f
      WHEN 'other_id' THEN NEW."subjectId" := gen_random_uuid();
      WHEN 'other_key' THEN NEW."sourceKey" := uuid_send(gen_random_uuid());
      WHEN 'other_step' THEN NEW.step := 1;
      WHEN 'other_space' THEN NEW."workspaceId" := gen_random_uuid();
      WHEN 'other_domain' THEN NEW.domain := 'UNKNOWN';
      WHEN 'other_phase' THEN NEW.phase := 'BOUND';
      WHEN 'other_operation' THEN NEW.operation := 'REPLACE';
      WHEN 'other_outcome' THEN NEW.outcome := 'FAILED';
      WHEN 'other_version' THEN NEW."beforeVersion" := 8; NEW."afterVersion" := 9;
      WHEN 'duplicate_id' THEN
        SELECT targets[1] INTO NEW."subjectId" FROM protected_data.sample_command
          WHERE id = encode(NEW."sourceKey",'hex')::uuid;
      WHEN 'duplicate_pos' THEN NEW."position" := 1;
      WHEN 'extra' THEN NEW."position" := 4;
      ELSE NULL;
    END CASE;
  END IF;
  RETURN NEW;
END
$inject$;
CREATE TRIGGER sample_fault_event BEFORE INSERT ON protected_data.sample_event
  FOR EACH ROW EXECUTE FUNCTION protected_internal.inject_sample_fault();
CREATE TRIGGER sample_fault_item BEFORE UPDATE ON protected_data.sample_item
  FOR EACH ROW EXECUTE FUNCTION protected_internal.inject_sample_fault();
CREATE TRIGGER sample_fault_evidence BEFORE INSERT OR DELETE ON public."TransitionEvidence"
  FOR EACH ROW EXECUTE FUNCTION protected_internal.inject_sample_fault();
RESET ROLE;
