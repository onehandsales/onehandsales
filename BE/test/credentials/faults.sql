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
-- 역할 : 검증 전용 사본에만 설치한다. 코드 목록에 없는 파생 쓰기는 허용하지 않는다.
SET LOCAL search_path=pg_catalog,protected_internal,pg_temp;
DO $$
BEGIN
  IF EXISTS (SELECT FROM protected_data.b05_gate) OR NOT EXISTS (
    SELECT FROM protected_data.b05_install JOIN protected_data.b05_triggers USING(items)
      JOIN protected_data.b05_boundary USING(digest))
  THEN RAISE EXCEPTION SQLSTATE 'P7522' USING MESSAGE='Unexpected fixture installation'; END IF;
END $$;
CREATE TABLE protected_data.b05_injection(mode text NOT NULL);
INSERT INTO protected_data.b05_injection VALUES ('none');
CREATE TABLE protected_data.b05_parent(id integer PRIMARY KEY);
CREATE TABLE protected_data.b05_child(id integer REFERENCES protected_data.b05_parent(id) DEFERRABLE INITIALLY DEFERRED);
GRANT SELECT ON protected_data.b05_injection TO oh_baseline_owner;
GRANT INSERT ON protected_data.b05_child TO oh_baseline_owner;
-- 기능 : 이행 도중의 실패·누락·추가 쓰기를 관찰한다. 권한은 이행 함수의 실제 권한을 넘지 않는다.
CREATE FUNCTION protected_internal.inject() RETURNS trigger LANGUAGE plpgsql
SET search_path=pg_catalog,protected_internal,pg_temp AS $$
DECLARE fault text;
BEGIN
  SELECT mode INTO STRICT fault FROM protected_data.b05_injection;
  IF TG_NAME='wait_after' THEN
    IF fault IN ('wait','fk') THEN PERFORM pg_advisory_xact_lock(705,-1); END IF;
    IF fault='fk' THEN INSERT INTO protected_data.b05_child VALUES (-1); END IF;
  ELSIF TG_TABLE_NAME='AuthSessionEvent' THEN
    IF fault='missing' THEN RETURN NULL; END IF;
    IF fault='rewrite_after' THEN
      UPDATE public."AuthSession" SET "eventRevision"=0 WHERE id=NEW."sessionId";
    END IF;
    IF fault='duplicate' THEN
      INSERT INTO public."AuthSessionEvent" SELECT NEW.*;
    END IF;
    IF fault='second' AND right(NEW."sessionId"::text,1)='5' THEN
      RAISE EXCEPTION SQLSTATE 'P7599' USING MESSAGE='Injected second event failure';
    END IF;
    IF fault='swap' THEN NEW."sessionId":='00000000-0000-4000-8000-400000000001'; END IF;
  ELSIF pg_trigger_depth()=1 THEN
    IF fault='foreign' THEN
      UPDATE public."User" SET "updatedAt"=NEW."updatedAt" WHERE id<>NEW.id;
    ELSIF fault='rewrite' THEN
      UPDATE public."AuthDevice" SET "updatedAt"="updatedAt"+interval '1 second' WHERE "userId"=NEW.id;
      UPDATE public."AuthDevice" SET "updatedAt"="updatedAt"-interval '1 second' WHERE "userId"=NEW.id;
    ELSIF fault='forbidden' THEN NEW."displayName":='unexpected';
    ELSIF fault='skip' THEN RETURN NULL;
    END IF;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION protected_internal.inject() FROM PUBLIC;
CREATE TRIGGER a_before BEFORE UPDATE ON public."User" FOR EACH ROW EXECUTE FUNCTION protected_internal.inject();
CREATE TRIGGER a_before BEFORE INSERT ON public."AuthSessionEvent" FOR EACH ROW
  WHEN (pg_trigger_depth()=0) EXECUTE FUNCTION protected_internal.inject();
CREATE CONSTRAINT TRIGGER wait_after AFTER INSERT ON public."AuthSessionEvent" DEFERRABLE INITIALLY DEFERRED
 FOR EACH ROW EXECUTE FUNCTION protected_internal.inject();

-- 기존 설치본을 대조한 이 시험 T에서만 고정 주입기 세 개를 추가한다.
UPDATE protected_data.b05_install SET items=(SELECT items FROM protected_data.b05_triggers);
