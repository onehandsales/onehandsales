-- 역할 : 신규 전용 DB의 소유권과 두 실행 경계를 분리한다. 기존 서비스 DB의 migration이 아니다.
-- 1. 빈 격리 클러스터에서만 psql의 단일 트랜잭션 안에 포함한다. 재사용·기존 계정 변경은 금지한다.
\set ON_ERROR_STOP on
DO $guard$
BEGIN
  IF current_setting('oh_b02.bootstrap', true) IS DISTINCT FROM current_database()
     OR session_user !~ '^fixture_[0-9a-f]{16}$'
     OR current_database() <> 'oh_b02_' || substr(session_user, 9)
     OR inet_server_addr() IS DISTINCT FROM inet '127.0.0.1'
     OR EXISTS (SELECT FROM pg_catalog.pg_namespace WHERE nspname NOT LIKE 'pg_%'
                AND nspname NOT IN ('public', 'information_schema'))
     OR EXISTS (SELECT FROM pg_catalog.pg_class WHERE relnamespace = 'public'::regnamespace)
  THEN
    RAISE EXCEPTION USING ERRCODE = 'P7003', MESSAGE = 'Expected an empty isolated database';
  END IF;
END
$guard$;

-- 2. 로그인은 검증 환경이 별도로 공급한다. 어떤 실행 계정도 소유 역할의 구성원이 아니다.
CREATE ROLE oh_ddl NOLOGIN NOINHERIT;
CREATE ROLE oh_change_owner NOLOGIN NOINHERIT;
CREATE ROLE oh_cleanup_owner NOLOGIN NOINHERIT;
CREATE ROLE oh_writer NOLOGIN NOINHERIT;
CREATE ROLE oh_cleaner NOLOGIN NOINHERIT;
REVOKE ALL ON DATABASE :"DBNAME" FROM PUBLIC;
GRANT CONNECT ON DATABASE :"DBNAME" TO oh_writer, oh_cleaner;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
CREATE SCHEMA protected_api AUTHORIZATION oh_ddl;
CREATE SCHEMA protected_internal AUTHORIZATION oh_ddl;
CREATE SCHEMA protected_data AUTHORIZATION oh_ddl;
REVOKE ALL ON SCHEMA protected_api, protected_internal, protected_data FROM PUBLIC;

-- 3. 기본 PUBLIC 실행권은 스키마 단위가 아닌 생성 역할 전체에서 미리 회수한다.
ALTER DEFAULT PRIVILEGES FOR ROLE oh_ddl, oh_change_owner, oh_cleanup_owner
  REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
GRANT USAGE ON SCHEMA protected_api TO oh_writer, oh_cleaner, oh_change_owner, oh_cleanup_owner;
GRANT USAGE ON SCHEMA protected_data TO oh_change_owner, oh_cleanup_owner;
GRANT USAGE ON SCHEMA protected_internal TO oh_change_owner, oh_cleanup_owner;
COMMENT ON SCHEMA protected_api IS '실행 역할별로 승인한 진입 함수';
COMMENT ON SCHEMA protected_internal IS '승인된 함수 소유자별로 실행권을 제한한 내부 단계';
COMMENT ON SCHEMA protected_data IS '실행 계정의 직접 접근을 차단한 업무 원본';

-- 4. 로그인 검사는 변경·정리 함수가 마지막 대기 뒤 각자 고정한 역할과 서명으로만 호출한다.
SET LOCAL ROLE oh_ddl;
-- 기능 : 세션 이름 변경과 기존 풀의 로그인 중단·역할 추가를 실제 접속자의 현재 권한으로 구분한다.
CREATE FUNCTION protected_internal.login_allowed(expected name, entry regprocedure)
RETURNS boolean LANGUAGE sql VOLATILE SECURITY INVOKER
SET search_path = pg_catalog, protected_internal, pg_temp AS $login$
  SELECT EXISTS (
    SELECT FROM pg_catalog.pg_roles r
    JOIN pg_catalog.pg_stat_get_activity(pg_catalog.pg_backend_pid()) a ON a.usesysid = r.oid
    WHERE r.rolname = expected AND r.rolname = session_user AND r.rolcanlogin
      AND pg_catalog.has_database_privilege(r.oid, current_database(), 'CONNECT')
      AND pg_catalog.has_schema_privilege(r.oid, 'protected_api', 'USAGE')
      AND pg_catalog.has_function_privilege(r.oid, entry, 'EXECUTE')
      AND NOT (r.rolsuper OR r.rolinherit OR r.rolcreaterole OR r.rolcreatedb OR r.rolreplication OR r.rolbypassrls)
      AND NOT EXISTS (SELECT FROM pg_catalog.pg_auth_members WHERE member = r.oid)
  )
$login$;
REVOKE ALL ON FUNCTION protected_internal.login_allowed(name, regprocedure) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION protected_internal.login_allowed(name, regprocedure) TO oh_change_owner, oh_cleanup_owner;
RESET ROLE;
