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
-- C. 구 쓰기와 충돌하는 제약·기본값은 동결할 때까지 설치하지 않는다.
CREATE ROLE oh_baseline_owner NOLOGIN NOINHERIT;
ALTER DEFAULT PRIVILEGES FOR ROLE oh_baseline_owner REVOKE EXECUTE ON FUNCTIONS FROM PUBLIC;
GRANT CREATE ON SCHEMA public TO oh_ddl;
SET LOCAL ROLE oh_ddl;
ALTER TABLE public."User" ADD COLUMN "authCutoffOrder" bigint;
ALTER TABLE public."AuthDevice" ADD COLUMN "lastAuthOrder" bigint;
ALTER TABLE public."AuthSession" ADD COLUMN "loginVersion" integer, ADD COLUMN "eventRevision" bigint;
CREATE SEQUENCE public."AuthIssueOrderSeq" AS bigint MINVALUE 1 CACHE 1 NO CYCLE;
CREATE TYPE public."AuthSessionEventKind" AS ENUM ('BASELINE','ISSUE','LOGIN','ROTATE','REVOKE','EXPIRE');
CREATE TABLE public."AuthSessionEvent" (
  "sessionId" uuid NOT NULL REFERENCES public."AuthSession"(id) ON UPDATE RESTRICT ON DELETE RESTRICT,
  "eventRevision" bigint NOT NULL CHECK ("eventRevision" >= 0),
  "loginVersion" integer NOT NULL CHECK ("loginVersion" >= 0),
  kind public."AuthSessionEventKind" NOT NULL,
  "resultStatus" public."AuthSessionStatus" NOT NULL,
  "occurredAt" timestamptz(3) NOT NULL,
  PRIMARY KEY ("sessionId","eventRevision"),
  CONSTRAINT event_kind CHECK ((
    ("eventRevision"=0) = (kind IN ('BASELINE','ISSUE')) AND
    CASE kind WHEN 'BASELINE' THEN "loginVersion"=0
      WHEN 'ISSUE' THEN "loginVersion"=1 AND "resultStatus"='ACTIVE'
      WHEN 'LOGIN' THEN "loginVersion">1 AND "resultStatus"='ACTIVE'
      WHEN 'ROTATE' THEN "loginVersion">0 AND "resultStatus"='ACTIVE'
      WHEN 'REVOKE' THEN "resultStatus"='REVOKED'
      WHEN 'EXPIRE' THEN "resultStatus"='EXPIRED' END) IS TRUE)
);
COMMENT ON COLUMN public."User"."authCutoffOrder" IS '이전 인증 접수 차단선. 미판정은 NULL';
COMMENT ON COLUMN public."AuthDevice"."lastAuthOrder" IS '종료한 기기를 포함한 슬롯의 마지막 처리 순번';
COMMENT ON COLUMN public."AuthSession"."loginVersion" IS '로그인 세대. 관찰한 기존 자격은 0으로 사용 금지';
COMMENT ON COLUMN public."AuthSession"."eventRevision" IS '공동 확정한 보안 사건 판';
COMMENT ON SEQUENCE public."AuthIssueOrderSeq" IS '인증 요청 접수 순번. 복원 전 독립 상한 대조 필수';
COMMENT ON TYPE public."AuthSessionEventKind" IS '이행 관찰과 실제 보안 사건의 구분';
COMMENT ON TABLE public."AuthSessionEvent" IS '세션별 보안 전이의 독립 대조 근거';
COMMENT ON COLUMN public."AuthSessionEvent"."sessionId" IS '귀속이 고정된 원 세션';
COMMENT ON COLUMN public."AuthSessionEvent"."eventRevision" IS '세션별 연속 순번';
COMMENT ON COLUMN public."AuthSessionEvent"."loginVersion" IS '결과 로그인 세대';
COMMENT ON COLUMN public."AuthSessionEvent".kind IS '관찰 또는 전이 원인';
COMMENT ON COLUMN public."AuthSessionEvent"."resultStatus" IS '해당 판의 결과 상태';
COMMENT ON COLUMN public."AuthSessionEvent"."occurredAt" IS '관찰 또는 전이 결정의 DB 시각';
RESET ROLE;
REVOKE CREATE ON SCHEMA public FROM oh_ddl;
