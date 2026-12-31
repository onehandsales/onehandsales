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
-- F. 새 쓰기를 열지 않고 모든 동결 행·사건과 기존 제약까지 전부 검산한다.
SET LOCAL TIME ZONE 'UTC';
LOCK TABLE public."User",public."UserOAuthAccount",public."AuthDevice",public."AuthSession",
  public."AuthSessionEvent" IN ACCESS EXCLUSIVE MODE NOWAIT;
SET LOCAL search_path=pg_catalog,protected_internal,pg_temp;
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM protected_data.b05_gate g,protected_data.b05_triggers t
       WHERE frozen AND target=current_database() AND g.deadline>clock_timestamp() AND t.items=g.triggers)
     OR NOT EXISTS (SELECT FROM protected_data.b05_boundary JOIN protected_data.b05_install USING(digest))
     OR EXISTS (SELECT FROM protected_data.b05_plan WHERE decision<>'include')
     OR EXISTS (SELECT FROM public."User" WHERE NOT protected_internal.b05_match(id,"updatedAt"))
     OR EXISTS (SELECT FROM protected_data.b05_plan p WHERE NOT EXISTS (SELECT FROM public."User" u WHERE u.id=p.account))
     OR EXISTS (SELECT FROM public."AuthSessionEvent" e LEFT JOIN public."AuthSession" s ON s.id=e."sessionId" WHERE s.id IS NULL)
  THEN RAISE EXCEPTION SQLSTATE 'P7517' USING MESSAGE='Unreconciled source'; END IF;
END $$;
REVOKE EXECUTE ON FUNCTION protected_api.baseline(uuid,uuid) FROM oh_migrator;
REVOKE USAGE ON SCHEMA protected_api FROM oh_migrator;
REVOKE CONNECT ON DATABASE :"DBNAME" FROM oh_migrator;
ALTER ROLE oh_migrator NOLOGIN;
UPDATE protected_data.b05_gate SET frozen=false;
GRANT CREATE ON SCHEMA public TO oh_ddl;
SET LOCAL ROLE oh_ddl;
ALTER TABLE public."User" VALIDATE CONSTRAINT b05_user;
ALTER TABLE public."UserOAuthAccount" VALIDATE CONSTRAINT b05_subject;
ALTER TABLE public."AuthDevice" VALIDATE CONSTRAINT b05_device;
ALTER TABLE public."AuthSession" VALIDATE CONSTRAINT b05_session;
ALTER TABLE public."AuthSession" VALIDATE CONSTRAINT "AuthSession_userId_authDeviceId_fkey";
ALTER TABLE public."AuthSession" DROP CONSTRAINT "AuthSession_authDeviceId_fkey";
ALTER TABLE public."User" ALTER "authCutoffOrder" SET NOT NULL, ALTER "authCutoffOrder" SET DEFAULT 0;
ALTER TABLE public."AuthDevice" ALTER "lastAuthOrder" SET NOT NULL, ALTER "lastAuthOrder" SET DEFAULT 0;
ALTER TABLE public."AuthSession" ALTER "loginVersion" SET NOT NULL,
  ALTER "eventRevision" SET NOT NULL, ALTER "eventRevision" SET DEFAULT 0;
CREATE UNIQUE INDEX b05_current_refresh ON public."AuthSession" ("refreshTokenHash") WHERE "refreshTokenHash" IS NOT NULL;
RESET ROLE;
REVOKE CREATE ON SCHEMA public FROM oh_ddl;
