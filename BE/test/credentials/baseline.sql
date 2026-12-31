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
-- 역할 : D에서 닫은 쓰기 중 단일 계정의 기준점만 E에서 공동 확정한다.
SET LOCAL ROLE oh_ddl;
-- 기능 : D의 신뢰한 설치 T에서 정의와 접근 범위를 고정한다. 권한의 부여 순서는 비교하지 않는다.
CREATE VIEW protected_data.b05_boundary AS
  WITH objects AS (
    SELECT c.* FROM pg_class c WHERE
      (c.relnamespace='public'::regnamespace AND c.relname IN
        ('User','UserOAuthAccount','AuthDevice','AuthSession','AuthSessionEvent','AuthIssueOrderSeq'))
      OR (c.relnamespace='protected_data'::regnamespace AND c.relname IN
        ('b05_gate','b05_plan','b05_source','b05_triggers','b05_install','b05_boundary'))
  ), routines AS (
    SELECT p.* FROM pg_proc p WHERE p.pronamespace IN ('protected_internal'::regnamespace,'protected_api'::regnamespace)
      AND (left(p.proname,4)='b05_' OR p.proname IN ('baseline','login_allowed'))
  ), grants AS (
    SELECT 'relation' AS kind,oid,0 AS col,relacl AS acl FROM objects
    UNION ALL SELECT 'column',attrelid,attnum,attacl FROM pg_attribute WHERE attrelid IN (SELECT oid FROM objects)
    UNION ALL SELECT 'routine',oid,0,coalesce(proacl,acldefault('f',proowner)) FROM routines
    UNION ALL SELECT 'schema',oid,0,nspacl FROM pg_namespace WHERE nspname IN
      ('public','protected_api','protected_data','protected_internal')
    UNION ALL SELECT 'database',oid,0,datacl FROM pg_database WHERE datname=current_database()
    UNION ALL SELECT 'default',oid,0,defaclacl FROM pg_default_acl
      WHERE defaclrole IN (SELECT oid FROM pg_roles WHERE rolname IN ('oh_ddl','oh_baseline_owner'))
  ), records AS (
    SELECT jsonb_build_array(kind,oid,col,a.*) AS record FROM grants CROSS JOIN LATERAL aclexplode(acl) a
    UNION ALL SELECT jsonb_build_array('function',oid,proowner,pg_get_functiondef(oid)) FROM routines
    UNION ALL SELECT jsonb_build_array('object',oid,relowner,relrowsecurity,relforcerowsecurity,
      CASE WHEN relkind='v' THEN pg_get_viewdef(oid) END) FROM objects
    UNION ALL SELECT jsonb_build_array('trigger',oid,tgenabled,pg_get_triggerdef(oid)) FROM pg_trigger
      WHERE tgrelid IN (SELECT oid FROM objects) AND (tgisinternal OR tgrelid IN
        ('protected_data.b05_gate'::regclass,'protected_data.b05_plan'::regclass))
    UNION ALL SELECT jsonb_build_array('rule',oid,ev_enabled,pg_get_ruledef(oid)) FROM pg_rewrite
      WHERE ev_class IN (SELECT oid FROM objects) AND rulename<>'_RETURN'
  )
  SELECT sha256(convert_to(jsonb_agg(record ORDER BY record)::text,'UTF8')) AS digest FROM records;

CREATE TABLE protected_data.b05_install (digest bytea NOT NULL,items jsonb NOT NULL);
GRANT SELECT ON protected_data.b05_install,protected_data.b05_boundary TO oh_baseline_owner;

-- 기능 : 명시적 ACL, 실제 로그인·실행자, 동결 지점, 트리거, 허가 기한을 최종 대기 뒤에도 재확인한다.
CREATE FUNCTION protected_internal.b05_authorized(batch uuid) RETURNS boolean LANGUAGE sql VOLATILE
SET search_path=pg_catalog,protected_internal,pg_temp AS $$
  SELECT current_user='oh_baseline_owner' AND current_setting('role')='none'
    AND protected_internal.login_allowed('oh_migrator',to_regprocedure('protected_api.baseline(uuid,uuid)'))
    AND EXISTS (SELECT FROM protected_data.b05_gate g, protected_data.b05_triggers t
      WHERE g.run=batch AND g.target=current_database() AND g.frozen AND g.rules=1
        AND g.triggers=t.items AND g.deadline>clock_timestamp())
    AND EXISTS (SELECT FROM protected_data.b05_boundary b JOIN protected_data.b05_install i USING(digest))
    AND NOT EXISTS (SELECT FROM pg_roles WHERE rolname IN ('oh_legacy','oh_baseline_owner','oh_ddl')
      AND (rolcanlogin OR rolsuper OR rolinherit OR rolcreatedb OR rolcreaterole OR rolreplication OR rolbypassrls))
    AND NOT EXISTS (SELECT FROM pg_auth_members WHERE roleid IN
        ('oh_migrator'::regrole,'oh_baseline_owner'::regrole,'oh_ddl'::regrole))
    AND NOT EXISTS (SELECT FROM pg_class c WHERE c.relnamespace='public'::regnamespace
       AND c.relname IN ('User','UserOAuthAccount','AuthDevice','AuthSession','AuthSessionEvent')
       AND (c.relowner<>'oh_ddl'::regrole OR EXISTS (SELECT FROM pg_roles r
        WHERE r.rolname IN ('oh_migrator','oh_writer','oh_cleaner','oh_denied','oh_legacy')
          AND (has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE')
            OR has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE')))))
    AND NOT EXISTS (SELECT FROM pg_roles r WHERE r.rolname IN ('oh_migrator','oh_baseline_owner','oh_writer','oh_cleaner')
      AND has_sequence_privilege(r.oid,'public."AuthIssueOrderSeq"','USAGE,SELECT,UPDATE'))
    AND NOT EXISTS (SELECT FROM pg_auth_members WHERE member='oh_baseline_owner'::regrole)
    AND NOT EXISTS (
      SELECT FROM (
        SELECT datacl AS acl,'CONNECT' AS required FROM pg_database WHERE datname=current_database()
        UNION ALL SELECT nspacl,'USAGE' FROM pg_namespace WHERE nspname='protected_api'
        UNION ALL SELECT proacl,'EXECUTE' FROM pg_proc WHERE oid=to_regprocedure('protected_api.baseline(uuid,uuid)')
      ) x WHERE NOT EXISTS (SELECT FROM aclexplode(x.acl) a WHERE a.grantee='oh_migrator'::regrole
                 AND a.privilege_type=x.required AND NOT a.is_grantable)
        OR EXISTS (SELECT FROM aclexplode(x.acl) a WHERE a.grantee=0
          OR (a.grantee='oh_migrator'::regrole AND (a.is_grantable OR a.privilege_type<>x.required))))
    AND NOT EXISTS (SELECT FROM pg_proc p, LATERAL aclexplode(coalesce(p.proacl,acldefault('f',p.proowner))) a
      WHERE p.oid=to_regprocedure('protected_api.baseline(uuid,uuid)') AND a.grantee NOT IN (p.proowner,'oh_migrator'::regrole))
$$;

-- 기능 : 최초 분류와 계정별 전체 원행의 비교값을 보존한다. 대사 권한 밖으로 원문을 내보내지 않는다.
CREATE FUNCTION protected_internal.b05_reference(who uuid) RETURNS text LANGUAGE sql STABLE
SET search_path=pg_catalog,protected_internal,pg_temp SET timezone='UTC' SET bytea_output='hex' AS $$
  SELECT encode(sha256(convert_to(jsonb_agg(to_jsonb(p) ORDER BY rel,id)::text,'UTF8')),'hex')
    FROM protected_data.b05_plan p WHERE account=who
$$;

-- 기능 : 동결 사전값 또는 최초 결과 전부를 대조한다. 집합의 누락·치환·중복은 모두 실패다.
CREATE FUNCTION protected_internal.b05_match(who uuid, at_time timestamptz) RETURNS boolean LANGUAGE sql VOLATILE
SET search_path=pg_catalog,protected_internal,pg_temp SET timezone='UTC' SET datestyle='ISO, YMD' AS $$
  WITH p AS MATERIALIZED (SELECT * FROM protected_data.b05_plan WHERE account=who),
  expected AS (
    SELECT account,rel,id,parent,fingerprint,
      CASE WHEN rel='UserOAuthAccount' OR at_time IS NULL THEN original ELSE at_time END AS original,state,
      CASE WHEN rel<>'UserOAuthAccount' AND at_time IS NOT NULL THEN 0::bigint END AS revision,
      CASE WHEN rel='AuthSession' AND at_time IS NOT NULL THEN 0 END AS generation FROM p
  ), observed AS (SELECT * FROM protected_data.b05_source WHERE account=who),
  events AS (SELECT e.* FROM public."AuthSessionEvent" e JOIN public."AuthSession" s ON s.id=e."sessionId" WHERE s."userId"=who),
  wanted AS (SELECT id,0::bigint,0,'BASELINE'::public."AuthSessionEventKind",state::public."AuthSessionStatus",at_time
             FROM p WHERE rel='AuthSession' AND at_time IS NOT NULL)
  SELECT EXISTS (SELECT FROM p WHERE rel='User' AND id=who)
    AND NOT EXISTS (SELECT FROM p WHERE decision<>'include')
    AND NOT EXISTS ((TABLE expected EXCEPT ALL TABLE observed) UNION ALL (TABLE observed EXCEPT ALL TABLE expected))
    AND NOT EXISTS ((TABLE events EXCEPT ALL TABLE wanted) UNION ALL (TABLE wanted EXCEPT ALL TABLE events))
    AND NOT EXISTS (SELECT FROM public."AuthSession" s
      JOIN public."AuthDevice" d ON d.id=s."authDeviceId" JOIN public."User" u ON u.id=s."userId"
      WHERE s."userId"=who AND (s."userId"<>d."userId" OR
        (s.status='ACTIVE' AND (s."expiresAt"<=clock_timestamp() OR d.status<>'ACTIVE' OR u.status<>'ACTIVE' OR u."deletedAt" IS NOT NULL))))
    AND NOT EXISTS (SELECT FROM public."AuthDevice" d JOIN public."AuthSession" s ON s."authDeviceId"=d.id
      WHERE d."userId"=who AND s."userId"<>who)
$$;
GRANT EXECUTE ON FUNCTION protected_internal.b05_match(uuid,timestamptz),
  protected_internal.b05_authorized(uuid) TO oh_baseline_owner;
RESET ROLE;

-- 기능 : 실행 번호와 계정만 받는다. 비교 시각·상태·판을 호출자에게서 받지 않는다.
CREATE FUNCTION protected_api.baseline(batch uuid, who uuid) RETURNS integer LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path=pg_catalog,protected_internal,pg_temp SET timezone='UTC' SET datestyle='ISO, YMD' AS $$
DECLARE stamp timestamptz(3); expected jsonb; changed jsonb; count_events integer;
BEGIN
  IF current_setting('transaction_isolation')<>'read committed' OR current_setting('transaction_read_only')<>'off' THEN
    RAISE EXCEPTION SQLSTATE 'P7511' USING MESSAGE='Expected read committed write';
  END IF;
  IF protected_internal.b05_authorized(batch) IS NOT TRUE THEN
    RAISE EXCEPTION SQLSTATE 'P7512' USING MESSAGE='Migration unavailable';
  END IF;
  -- 1. 같은 연결의 한 변경 T에 두 번째 계정을 섞지 않는다. 예약 잠금은 commit/rollback에 해제한다.
  IF EXISTS (SELECT FROM pg_locks WHERE pid=pg_backend_pid() AND locktype='advisory'
      AND classid=705 AND objid=pg_backend_pid() AND objsubid=2) THEN
    RAISE EXCEPTION SQLSTATE 'P7513' USING MESSAGE='One entry per transaction';
  END IF;
  IF NOT pg_try_advisory_xact_lock(705,pg_backend_pid()) THEN
    RAISE EXCEPTION SQLSTATE 'P7513' USING MESSAGE='Entry busy';
  END IF;
  SET CONSTRAINTS ALL DEFERRED;
  PERFORM id FROM public."User" WHERE id=who FOR UPDATE;
  PERFORM id FROM protected_data.b05_source WHERE account=who AND rel='UserOAuthAccount' ORDER BY id;
  PERFORM id FROM public."AuthDevice" WHERE "userId"=who ORDER BY id FOR UPDATE;
  PERFORM id FROM public."AuthSession" WHERE "userId"=who ORDER BY id FOR UPDATE;
  IF NOT protected_internal.b05_match(who,NULL) THEN
    RAISE EXCEPTION SQLSTATE 'P7514' USING MESSAGE='Origin mismatch';
  END IF;
  -- 2. 쓰기 전 원 명세에서 대상별 기대값을 계산한다. 사건 시각도 동일한 한 값을 쓴다.
  stamp:=clock_timestamp();
  PERFORM set_config('oh_b05.account',who::text,true),set_config('oh_b05.observed',stamp::text,true);
  SELECT jsonb_agg(row_data ORDER BY row_data) INTO expected FROM (
    SELECT jsonb_build_array(rel,id,account,parent,0,CASE WHEN rel='AuthSession' THEN 0 END,state,stamp) AS row_data
    FROM protected_data.b05_plan WHERE account=who AND rel<>'UserOAuthAccount'
    UNION ALL SELECT jsonb_build_array('BASELINE',id,0,0,state,stamp)
    FROM protected_data.b05_plan WHERE account=who AND rel='AuthSession') x;

  -- 3. 각 고정 문장의 실제 반환값을 합쳐 다중도까지 비교한다.
  WITH u AS (UPDATE public."User" SET "authCutoffOrder"=0,"updatedAt"=stamp WHERE id=who
       RETURNING jsonb_build_array('User',id,id,id,"authCutoffOrder",NULL,status,"updatedAt") AS r),
  d AS (UPDATE public."AuthDevice" SET "lastAuthOrder"=0,"updatedAt"=stamp WHERE "userId"=who
       RETURNING jsonb_build_array('AuthDevice',id,"userId","userId","lastAuthOrder",NULL,status,"updatedAt") AS r),
  s AS (UPDATE public."AuthSession" SET "loginVersion"=0,"eventRevision"=0,"updatedAt"=stamp WHERE "userId"=who
       RETURNING jsonb_build_array('AuthSession',id,"userId","authDeviceId","eventRevision","loginVersion",status,"updatedAt") AS r)
  SELECT jsonb_agg(r ORDER BY r) INTO changed FROM (TABLE u UNION ALL TABLE d UNION ALL TABLE s) x;
  WITH e AS (INSERT INTO public."AuthSessionEvent"
    SELECT id,0,0,'BASELINE',status,stamp FROM public."AuthSession" WHERE "userId"=who ORDER BY id
    RETURNING jsonb_build_array(kind,"sessionId","eventRevision","loginVersion","resultStatus","occurredAt") AS r)
  SELECT jsonb_agg(r ORDER BY r),count(*) FILTER (WHERE r->>0='BASELINE') INTO changed,count_events
    FROM (TABLE e UNION ALL SELECT value FROM jsonb_array_elements(changed)) x;
  IF expected IS DISTINCT FROM changed THEN
    RAISE EXCEPTION SQLSTATE 'P7515' USING MESSAGE='Returning mismatch';
  END IF;

  -- 4. 지연 FK·양쪽 판 검사와 대기를 끝낸 뒤 새 SQL에서 로그인·동결·현재 기한까지 다시 본다.
  SET CONSTRAINTS ALL IMMEDIATE;
  IF protected_internal.b05_match(who,stamp) IS NOT TRUE OR protected_internal.b05_authorized(batch) IS NOT TRUE THEN
    RAISE EXCEPTION SQLSTATE 'P7516' USING MESSAGE='Final verification failed';
  END IF;
  -- 비교와 카탈로그 검사 자체가 길어져도 시한을 검사 시작 시각으로 판단하지 않는다.
  IF NOT EXISTS (SELECT FROM protected_data.b05_gate WHERE run=batch AND frozen AND deadline>clock_timestamp())
    OR EXISTS (SELECT FROM public."AuthSession" WHERE "userId"=who AND status='ACTIVE' AND "expiresAt"<=clock_timestamp()) THEN
    RAISE EXCEPTION SQLSTATE 'P7516' USING MESSAGE='Final verification failed';
  END IF;
  RETURN count_events;
END $$;
ALTER FUNCTION protected_api.baseline(uuid,uuid) OWNER TO oh_baseline_owner;
REVOKE ALL ON FUNCTION protected_api.baseline(uuid,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION protected_api.baseline(uuid,uuid) TO oh_migrator;

-- 5. 설치 직전부터 열려 있던 기본 권한과 예상 밖의 함수 실행권도 거절한다.
SET LOCAL search_path=pg_catalog,protected_internal,pg_temp;
SET LOCAL ROLE oh_ddl;
DO $$
BEGIN
  IF EXISTS (SELECT FROM pg_roles r CROSS JOIN pg_class c
      WHERE r.rolname IN ('oh_legacy','oh_writer','oh_cleaner','oh_migrator','oh_denied')
      AND c.relnamespace IN ('public'::regnamespace,'protected_data'::regnamespace)
      AND c.relname IN ('User','UserOAuthAccount','AuthDevice','AuthSession','AuthSessionEvent',
        'b05_gate','b05_plan','b05_source','b05_triggers','b05_boundary','b05_install')
      AND (has_table_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,TRIGGER,REFERENCES,MAINTAIN')
        OR has_any_column_privilege(r.oid,c.oid,'SELECT,INSERT,UPDATE,REFERENCES')))
    OR EXISTS (SELECT FROM pg_roles r JOIN pg_proc p ON p.pronamespace='protected_internal'::regnamespace
      WHERE r.rolname IN ('oh_legacy','oh_writer','oh_cleaner','oh_migrator','oh_denied')
      AND (left(p.proname,4)='b05_' OR p.proname='login_allowed') AND has_function_privilege(r.oid,p.oid,'EXECUTE'))
  THEN RAISE EXCEPTION SQLSTATE 'P7522' USING MESSAGE='Unexpected migration privilege'; END IF;
END $$;
INSERT INTO protected_data.b05_install
  SELECT digest,items FROM protected_data.b05_boundary,protected_data.b05_triggers;
RESET ROLE;
