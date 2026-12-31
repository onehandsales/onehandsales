-- 역할 : 새 격리 클러스터에서 관리자가 단일 트랜잭션으로만 적용한다.
DO $guard$
BEGIN
  IF current_setting('oh_b02.bootstrap', true) IS DISTINCT FROM current_database()
     OR session_user !~ '^fixture_[0-9a-f]{16}$'
     OR current_database() <> 'oh_b02_' || substr(session_user, 9)
     OR inet_server_addr() IS DISTINCT FROM inet '127.0.0.1' THEN
    RAISE EXCEPTION USING ERRCODE='P7003', MESSAGE='Unexpected target';
  END IF;
END $guard$;
-- D. 구 연결의 미완료 변경을 배출하고 로그인·쓰기 권한 회수 후에만 기준점을 받는다.
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM oh_legacy;
LOCK TABLE public."User",public."UserOAuthAccount",public."AuthDevice",public."AuthSession",public."AuthSessionEvent"
  IN ACCESS EXCLUSIVE MODE NOWAIT;
ALTER ROLE oh_legacy NOLOGIN;
GRANT USAGE ON SCHEMA protected_internal,protected_api,protected_data,public TO oh_baseline_owner;
GRANT EXECUTE ON FUNCTION protected_internal.login_allowed(name,regprocedure) TO oh_baseline_owner;
GRANT USAGE ON SCHEMA protected_api TO oh_migrator;
GRANT CREATE ON SCHEMA public TO oh_ddl;
SET LOCAL ROLE oh_ddl;

-- 1. 대조가 끝나기 전에도 새 쓰기에는 같은 소유자·상태·종료 조건을 강제한다.
ALTER TABLE public."User" ADD CONSTRAINT b05_user CHECK ((
  ("authCutoffOrder" IS NULL OR "authCutoffOrder" >= 0)
  AND (status='DELETED') = ("deletedAt" IS NOT NULL)) IS TRUE) NOT VALID;
ALTER TABLE public."UserOAuthAccount" ADD CONSTRAINT b05_subject CHECK (("providerUserId" ~ '[^[:space:]]') IS TRUE) NOT VALID;
ALTER TABLE public."AuthDevice" ADD UNIQUE ("userId",id),
  ADD CONSTRAINT b05_device CHECK ((
    ("lastAuthOrder" IS NULL OR "lastAuthOrder" >= 0) AND "deviceIdHash" ~ '^[0-9a-f]{64}$'
    AND (status='REPLACED') = ("replacedAt" IS NOT NULL)
    AND (status='REVOKED') = ("revokedAt" IS NOT NULL)
    AND coalesce("replacedAt","revokedAt","createdAt") >= "createdAt") IS TRUE) NOT VALID;
ALTER TABLE public."AuthSession"
  ADD FOREIGN KEY ("userId","authDeviceId") REFERENCES public."AuthDevice"("userId",id)
    ON UPDATE RESTRICT ON DELETE RESTRICT NOT VALID,
  ADD CONSTRAINT b05_session CHECK ((
    (("loginVersion" IS NULL AND "eventRevision" IS NULL)
      OR ("loginVersion" IS NOT NULL AND "eventRevision" IS NOT NULL AND "loginVersion">=0 AND "eventRevision">=0))
    AND "expiresAt">"createdAt" AND (status='REVOKED') = ("revokedAt" IS NOT NULL)
    AND ("revokedAt" IS NULL OR "revokedAt">="createdAt")
    AND CASE WHEN status='ACTIVE' THEN "refreshTokenHash" ~ '^[0-9a-f]{64}$'
             ELSE "refreshTokenHash" IS NULL END) IS TRUE) NOT VALID;

-- 2. 격리 이행 전용 명세. 원문 대신 동결한 행의 비교값과 허용 변화만 보관한다.
CREATE TABLE protected_data.b05_gate (
  run uuid PRIMARY KEY, frozen boolean NOT NULL, deadline timestamptz NOT NULL,
  target name NOT NULL DEFAULT current_database(), rules integer NOT NULL CHECK (rules=1),
  triggers jsonb NOT NULL, UNIQUE (target)
);
CREATE TABLE protected_data.b05_plan (
  account uuid NOT NULL, rel text NOT NULL, id uuid NOT NULL, parent uuid NOT NULL,
  fingerprint bytea NOT NULL, original timestamptz NOT NULL, state text NOT NULL,
  decision text NOT NULL CHECK (decision IN ('include','exclude','quarantine')), reason text NOT NULL,
  PRIMARY KEY (rel,id)
);
CREATE INDEX b05_account ON protected_data.b05_plan(account,rel,id);
COMMENT ON TABLE protected_data.b05_plan IS '격리 동결 시의 사전 대사 명세. 로그인 허용 목록이 아님';
COMMENT ON TABLE protected_data.b05_gate IS '단일 동결 지점과 한시적 실행 허가';
-- 기능 : 명세를 한 번만 고정한다. 승인된 동결 중지 외에 실행 번호·마감·근거는 바꿀 수 없다.
CREATE FUNCTION protected_internal.b05_sealed() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,protected_internal,pg_temp AS $$
BEGIN
  IF TG_TABLE_NAME='b05_plan' AND TG_OP='INSERT' AND NOT EXISTS (SELECT FROM protected_data.b05_gate) THEN
    RETURN NULL;
  END IF;
  IF TG_TABLE_NAME='b05_gate' AND TG_OP='UPDATE' AND to_jsonb(NEW)-'frozen'=to_jsonb(OLD)-'frozen' THEN
    RETURN NEW;
  END IF;
  RAISE EXCEPTION SQLSTATE 'P7520' USING MESSAGE='Frozen migration metadata';
END $$;
CREATE TRIGGER seal_plan BEFORE INSERT OR UPDATE OR DELETE OR TRUNCATE ON protected_data.b05_plan
  FOR EACH STATEMENT EXECUTE FUNCTION protected_internal.b05_sealed();
CREATE TRIGGER seal_gate BEFORE UPDATE OR DELETE ON protected_data.b05_gate
  FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_sealed();
CREATE TRIGGER seal_gate_truncate BEFORE TRUNCATE ON protected_data.b05_gate
  FOR EACH STATEMENT EXECUTE FUNCTION protected_internal.b05_sealed();

-- 기능 : 표마다 신규 열과 수정 시각 외 나머지 원행 전체를 묶어 대조한다.
CREATE FUNCTION protected_internal.b05_digest(rel text, doc jsonb) RETURNS bytea
LANGUAGE sql IMMUTABLE SET search_path=pg_catalog,pg_temp AS $$
  SELECT sha256(convert_to((doc - CASE rel
    WHEN 'User' THEN ARRAY['updatedAt','authCutoffOrder']
    WHEN 'AuthDevice' THEN ARRAY['updatedAt','lastAuthOrder']
    WHEN 'AuthSession' THEN ARRAY['updatedAt','eventRevision','loginVersion']
    ELSE ARRAY[]::text[] END)::text,'UTF8'))
$$;
CREATE VIEW protected_data.b05_source AS
  SELECT id AS account,'User' AS rel,id,id AS parent, protected_internal.b05_digest('User',to_jsonb(u)) AS fingerprint,
         "updatedAt" AS original,status::text AS state,"authCutoffOrder" AS revision,NULL::int AS generation FROM public."User" u
  UNION ALL SELECT "userId",'UserOAuthAccount',id,"userId",protected_internal.b05_digest('UserOAuthAccount',to_jsonb(o)),
         "updatedAt",'-',NULL,NULL FROM public."UserOAuthAccount" o
  UNION ALL SELECT "userId",'AuthDevice',id,"userId",protected_internal.b05_digest('AuthDevice',to_jsonb(d)),
         "updatedAt",status::text,"lastAuthOrder",NULL FROM public."AuthDevice" d
  UNION ALL SELECT "userId",'AuthSession',id,"authDeviceId",protected_internal.b05_digest('AuthSession',to_jsonb(s)),
         "updatedAt",status::text,"eventRevision","loginVersion" FROM public."AuthSession" s;

-- 기능 : 동결 뒤 파생 쓰기 추가·비활성화·함수 치환을 검사한다.
CREATE VIEW protected_data.b05_triggers AS
  SELECT coalesce(jsonb_agg(jsonb_build_array(t.oid,t.tgenabled,pg_get_triggerdef(t.oid),pg_get_functiondef(t.tgfoid))
    ORDER BY t.oid),'[]') AS items
  FROM pg_trigger t WHERE NOT t.tgisinternal AND t.tgrelid IN
    ('public."User"'::regclass,'public."UserOAuthAccount"'::regclass,'public."AuthDevice"'::regclass,
     'public."AuthSession"'::regclass,'public."AuthSessionEvent"'::regclass);
GRANT SELECT ON protected_data.b05_plan,protected_data.b05_gate,protected_data.b05_source,
  protected_data.b05_triggers, public."User",public."AuthDevice",public."AuthSession",public."AuthSessionEvent" TO oh_baseline_owner;
GRANT UPDATE ("authCutoffOrder","updatedAt") ON public."User" TO oh_baseline_owner;
GRANT UPDATE ("lastAuthOrder","updatedAt") ON public."AuthDevice" TO oh_baseline_owner;
GRANT UPDATE ("loginVersion","eventRevision","updatedAt") ON public."AuthSession" TO oh_baseline_owner;
GRANT INSERT ON public."AuthSessionEvent" TO oh_baseline_owner;
GRANT EXECUTE ON FUNCTION protected_internal.b05_digest(text,jsonb) TO oh_baseline_owner;

-- 기능 : 상위 상태를 닫을 때 같은 T에서 활성 세션도 모두 닫았는지 마지막에 검사한다.
CREATE FUNCTION protected_internal.b05_parent_closed() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,protected_internal,pg_temp AS $$
BEGIN
  IF NEW.status::text<>'ACTIVE' AND EXISTS (SELECT FROM public."AuthSession"
      WHERE status='ACTIVE' AND CASE TG_TABLE_NAME WHEN 'User' THEN "userId"=NEW.id ELSE "authDeviceId"=NEW.id END) THEN
    RAISE EXCEPTION SQLSTATE 'P7521' USING MESSAGE='Active session remains';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER b05_parent AFTER UPDATE ON public."User"
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_parent_closed();
CREATE CONSTRAINT TRIGGER b05_parent AFTER UPDATE ON public."AuthDevice"
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_parent_closed();

-- 3. 사건은 추가만 허용한다. 원행을 먼저 바꾼 경우에만 해당 판을 기록할 수 있다.
CREATE FUNCTION protected_internal.b05_event_guard() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,protected_internal,pg_temp AS $$
DECLARE s public."AuthSession"; prev public."AuthSessionEvent";
BEGIN
  IF TG_OP <> 'INSERT' THEN RAISE EXCEPTION SQLSTATE 'P7501' USING MESSAGE='Immutable event'; END IF;
  SELECT * INTO STRICT s FROM public."AuthSession" WHERE id=NEW."sessionId";
  IF (s."eventRevision",s."loginVersion",s.status,s."updatedAt") IS DISTINCT FROM
     (NEW."eventRevision",NEW."loginVersion",NEW."resultStatus",NEW."occurredAt")
     OR (NEW.kind='BASELINE') <> (current_user='oh_baseline_owner')
     OR (NEW.kind='BASELINE' AND (pg_trigger_depth()<>1 OR
          s."userId"::text IS DISTINCT FROM current_setting('oh_b05.account',true))) THEN
    RAISE EXCEPTION SQLSTATE 'P7502' USING MESSAGE='Unexpected event';
  END IF;
  IF NEW."eventRevision">0 THEN
    SELECT * INTO prev FROM public."AuthSessionEvent" WHERE "sessionId"=s.id AND "eventRevision"=NEW."eventRevision"-1;
    IF NOT FOUND OR prev."resultStatus"<>'ACTIVE' OR prev."loginVersion"=0 OR
       NEW."loginVersion"::bigint <> prev."loginVersion"::bigint + (NEW.kind='LOGIN')::int THEN
      RAISE EXCEPTION SQLSTATE 'P7503' USING MESSAGE='Broken transition';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER b05_event BEFORE INSERT OR UPDATE OR DELETE ON public."AuthSessionEvent"
 FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_event_guard();

-- 기능 : 사건·세션의 양쪽에서 같은 최종 판을 검사한다. 한 T의 중간 판도 최종 판과 다르면 거절한다.
CREATE FUNCTION protected_internal.b05_pair() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,protected_internal,pg_temp AS $$
DECLARE sid uuid;
BEGIN
  IF TG_TABLE_NAME='AuthSession' THEN sid:=NEW.id; ELSE sid:=NEW."sessionId"; END IF;
  IF NOT EXISTS (SELECT FROM public."AuthSession" s JOIN public."AuthSessionEvent" e
       ON e."sessionId"=s.id AND e."eventRevision"=s."eventRevision" AND e."loginVersion"=s."loginVersion"
       AND e."resultStatus"=s.status AND e."occurredAt"=s."updatedAt"
       WHERE s.id=sid AND s."eventRevision"=NEW."eventRevision") THEN
    RAISE EXCEPTION SQLSTATE 'P7504' USING MESSAGE='Session event mismatch';
  END IF;
  RETURN NULL;
END $$;
CREATE CONSTRAINT TRIGGER b05_pair AFTER INSERT OR UPDATE ON public."AuthSession"
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_pair();
CREATE CONSTRAINT TRIGGER b05_pair AFTER INSERT ON public."AuthSessionEvent"
 DEFERRABLE INITIALLY DEFERRED FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_pair();

-- 기능 : 명세의 최초 행에만 한 번 허용한 열 대입을 허용한다. 호출자 설정값으로 소유 권한을 얻을 수 없다.
CREATE FUNCTION protected_internal.b05_guard() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,protected_internal,pg_temp AS $$
DECLARE p protected_data.b05_plan; delta jsonb; observed timestamptz;
BEGIN
  IF TG_OP='DELETE' OR TG_TABLE_NAME='UserOAuthAccount' THEN
    RAISE EXCEPTION SQLSTATE 'P7505' USING MESSAGE='Frozen origin';
  END IF;
  IF current_user='oh_baseline_owner' THEN
    SELECT * INTO p FROM protected_data.b05_plan WHERE rel=TG_TABLE_NAME AND id=OLD.id;
    observed:=current_setting('oh_b05.observed')::timestamptz;
    delta:=CASE TG_TABLE_NAME WHEN 'User' THEN '{"authCutoffOrder":0}'::jsonb
      WHEN 'AuthDevice' THEN '{"lastAuthOrder":0}'::jsonb ELSE '{"loginVersion":0,"eventRevision":0}'::jsonb END;
    IF TG_OP<>'UPDATE' OR pg_trigger_depth()<>1 OR p.decision IS DISTINCT FROM 'include'
       OR p.account::text IS DISTINCT FROM current_setting('oh_b05.account',true)
       OR OLD."updatedAt"<>p.original OR p.fingerprint<>protected_internal.b05_digest(TG_TABLE_NAME,to_jsonb(OLD))
       OR EXISTS (SELECT FROM jsonb_object_keys(delta) k WHERE to_jsonb(OLD)->k IS DISTINCT FROM 'null'::jsonb)
       OR to_jsonb(NEW) <> (to_jsonb(OLD) || delta || jsonb_build_object('updatedAt',observed)) THEN
      RAISE EXCEPTION SQLSTATE 'P7506' USING MESSAGE='Outside frozen change';
    END IF;
  ELSIF TG_TABLE_NAME='AuthSession' THEN
    -- 활성 자격에 한해 양쪽 원본의 현재 상태도 본다. 교차 소유·누락은 즉시 FK가 판정한다.
    IF NEW.status='ACTIVE' AND EXISTS (SELECT FROM public."User" u JOIN public."AuthDevice" d ON d."userId"=u.id
      WHERE u.id=NEW."userId" AND d.id=NEW."authDeviceId"
        AND (u.status<>'ACTIVE' OR u."deletedAt" IS NOT NULL OR d.status<>'ACTIVE')) THEN
      RAISE EXCEPTION SQLSTATE 'P7518' USING MESSAGE='Inactive parent';
    END IF;
    IF (NEW.status='ACTIVE' AND (NEW."expiresAt"<=clock_timestamp() OR
        (TG_OP='UPDATE' AND OLD."loginVersion">0 AND OLD."expiresAt"<=clock_timestamp())))
       OR (NEW.status='EXPIRED' AND NEW."expiresAt">clock_timestamp()) THEN
      RAISE EXCEPTION SQLSTATE 'P7523' USING MESSAGE='Invalid expiry';
    END IF;
    IF TG_OP='INSERT' THEN
      IF (NEW."loginVersion"=1 AND NEW."eventRevision"=0 AND NEW.status='ACTIVE') IS NOT TRUE THEN
        RAISE EXCEPTION SQLSTATE 'P7507' USING MESSAGE='Invalid new session';
      END IF;
    ELSIF OLD.xmin=pg_current_xact_id()::xid OR OLD.status<>'ACTIVE' OR OLD."loginVersion" IS NULL OR OLD."loginVersion"=0
       OR (NEW.id,NEW."userId",NEW."authDeviceId",NEW."createdAt") IS DISTINCT FROM
          (OLD.id,OLD."userId",OLD."authDeviceId",OLD."createdAt")
       OR NEW."eventRevision"::numeric IS DISTINCT FROM OLD."eventRevision"::numeric+1
       OR NEW."loginVersion"::bigint NOT IN (OLD."loginVersion",OLD."loginVersion"::bigint+1)
       OR (NEW.status='ACTIVE' AND NEW."refreshTokenHash" IS NOT DISTINCT FROM OLD."refreshTokenHash")
       OR (NEW.status<>'ACTIVE' AND NEW."loginVersion"<>OLD."loginVersion") THEN
      RAISE EXCEPTION SQLSTATE 'P7508' USING MESSAGE='Invalid session transition';
    END IF;
  ELSIF TG_OP='UPDATE' THEN
    IF TG_TABLE_NAME='User' THEN
      IF OLD.id<>NEW.id OR OLD.status='DELETED' OR NEW."authCutoffOrder"<OLD."authCutoffOrder"
         OR (OLD.status<>NEW.status AND NEW."authCutoffOrder"<=OLD."authCutoffOrder") THEN
        RAISE EXCEPTION SQLSTATE 'P7509' USING MESSAGE='Invalid account';
      END IF;
    ELSIF (OLD.id,OLD."userId",OLD."deviceSlot",OLD."deviceIdHash") IS DISTINCT FROM
          (NEW.id,NEW."userId",NEW."deviceSlot",NEW."deviceIdHash")
      OR OLD.status<>'ACTIVE' OR NEW."lastAuthOrder"<OLD."lastAuthOrder" THEN
      RAISE EXCEPTION SQLSTATE 'P7510' USING MESSAGE='Invalid device';
    END IF;
  END IF;
  RETURN NEW;
END $$;
CREATE TRIGGER b05_guard BEFORE UPDATE OR DELETE ON public."User" FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_guard();
CREATE TRIGGER b05_guard BEFORE INSERT OR UPDATE OR DELETE ON public."UserOAuthAccount" FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_guard();
CREATE TRIGGER b05_guard BEFORE UPDATE OR DELETE ON public."AuthDevice" FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_guard();
CREATE TRIGGER b05_guard BEFORE INSERT OR UPDATE OR DELETE ON public."AuthSession" FOR EACH ROW EXECUTE FUNCTION protected_internal.b05_guard();
RESET ROLE;
REVOKE CREATE ON SCHEMA public FROM oh_ddl;
