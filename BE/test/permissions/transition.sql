-- 역할 : 지연 외래 키 대기와 자기 판 증가·일회 자격 소모를 검증하는 합성 자료만 둔다.
\set ON_ERROR_STOP on
-- 역할 스크립트와 같은 초기화 트랜잭션에서만 시험용 원표와 함수를 만든다.
DO $guard$
BEGIN
  IF current_setting('oh_b02.bootstrap', true) IS DISTINCT FROM current_database() THEN
    RAISE EXCEPTION USING ERRCODE = 'P7003', MESSAGE = 'Missing fixture bootstrap';
  END IF;
END
$guard$;

-- 1. 참조 부모를 다른 연결에서 잠그면 지연 제약의 즉시 검사에서 대기한다.
SET LOCAL ROLE oh_ddl;
CREATE TABLE protected_data.parent (id bigint PRIMARY KEY);
CREATE TABLE protected_data.permit (
  id bigint PRIMARY KEY,
  principal name NOT NULL DEFAULT 'oh_writer',
  revision bigint NOT NULL DEFAULT 0 CHECK (revision >= 0),
  active boolean NOT NULL DEFAULT true,
  consumed boolean NOT NULL DEFAULT false,
  expires_at timestamptz NOT NULL,
  parent_id bigint NOT NULL
);
CREATE TABLE protected_data.effect (
  permit_id bigint PRIMARY KEY REFERENCES protected_data.permit(id) ON DELETE RESTRICT,
  revision bigint NOT NULL,
  parent_id bigint NOT NULL,
  transaction_id xid8 NOT NULL UNIQUE DEFAULT pg_catalog.pg_current_xact_id(),
  CONSTRAINT effect_parent FOREIGN KEY (parent_id) REFERENCES protected_data.parent(id)
    DEFERRABLE INITIALLY DEFERRED
);
COMMENT ON TABLE protected_data.parent IS '지연 검사 때 잠그는 시험 부모';
COMMENT ON TABLE protected_data.permit IS '만료와 소모를 확인하는 시험 자격';
COMMENT ON TABLE protected_data.effect IS '동일 변경과 함께 확정되어야 하는 시험 결과';
COMMENT ON COLUMN protected_data.parent.id IS '참조 부모 번호';
COMMENT ON COLUMN protected_data.permit.id IS '시험 자격 번호';
COMMENT ON COLUMN protected_data.permit.principal IS '허용 로그인 역할';
COMMENT ON COLUMN protected_data.permit.revision IS '현재 자격 판본';
COMMENT ON COLUMN protected_data.permit.active IS '현재 허용 여부';
COMMENT ON COLUMN protected_data.permit.consumed IS '이번 전이에서 소모한 일회 자격';
COMMENT ON COLUMN protected_data.permit.expires_at IS 'DB 현재 시각과 대조할 만료 시각';
COMMENT ON COLUMN protected_data.permit.parent_id IS '확정할 때 검증할 부모 번호';
COMMENT ON COLUMN protected_data.effect.permit_id IS '소모한 자격 번호';
COMMENT ON COLUMN protected_data.effect.revision IS '자기 변경 직후 판본';
COMMENT ON COLUMN protected_data.effect.parent_id IS '확정된 부모 번호';
COMMENT ON COLUMN protected_data.effect.transaction_id IS '시험 전이의 트랜잭션별 단일 성공 확인용 번호';
INSERT INTO protected_data.parent VALUES (1);
GRANT SELECT, UPDATE (revision, consumed) ON protected_data.permit TO oh_change_owner;
GRANT INSERT (permit_id, revision, parent_id), SELECT (permit_id, revision, parent_id)
  ON protected_data.effect TO oh_change_owner;
GRANT DELETE, SELECT (id, active, expires_at) ON protected_data.permit TO oh_cleanup_owner;
GRANT CREATE ON SCHEMA protected_internal, protected_api TO oh_change_owner;
GRANT CREATE ON SCHEMA protected_api TO oh_cleanup_owner;
RESET ROLE;

-- 기능 : 잠근 자격의 판본을 한 번 증가시키고 해당 부모와 소모 결과를 함께 기록한다.
SET LOCAL ROLE oh_change_owner;
CREATE FUNCTION protected_internal.consume(p_id bigint, p_revision bigint, p_parent bigint)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = pg_catalog, protected_internal, pg_temp AS $consume$
BEGIN
  UPDATE protected_data.permit SET revision = revision + 1, consumed = true
    WHERE id = p_id AND revision = p_revision AND NOT consumed;
  IF NOT FOUND THEN RAISE EXCEPTION 'Unexpected precondition'; END IF;
  INSERT INTO protected_data.effect (permit_id, revision, parent_id)
    VALUES (p_id, p_revision + 1, p_parent);
END
$consume$;

-- 기능 : 대기 이후 새 명령으로 현재 자격과 예상한 자기 변경·결과 대응을 함께 검사한다.
CREATE FUNCTION protected_internal.check_final(p_id bigint, p_revision bigint, p_parent bigint)
RETURNS void LANGUAGE plpgsql VOLATILE SECURITY INVOKER
SET search_path = pg_catalog, protected_internal, pg_temp AS $check$
BEGIN
  IF NOT protected_internal.login_allowed('oh_writer', 'protected_api.apply_probe(bigint,bigint)') OR NOT EXISTS (
    SELECT FROM protected_data.permit p JOIN protected_data.effect e ON e.permit_id = p.id
    WHERE p.id = p_id AND p.principal = session_user AND p.active AND p.consumed
      AND p.revision = p_revision + 1 AND p.parent_id = p_parent
      AND e.revision = p.revision AND e.parent_id = p.parent_id
      AND p.expires_at > pg_catalog.clock_timestamp()
  ) THEN RAISE EXCEPTION USING ERRCODE = 'P7002', MESSAGE = 'Final authorization failed'; END IF;
END
$check$;

-- 기능 : 실행자가 최종 검사를 생략할 수 없도록 한 전이의 모든 단계를 묶는다.
CREATE FUNCTION protected_api.apply_probe(p_id bigint, p_revision bigint)
RETURNS bigint LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, protected_internal, pg_temp AS $apply$
DECLARE prior protected_data.permit%ROWTYPE;
BEGIN
  -- 1. 잠금 대기 후 실제 판과 로그인 주체·현재 자격을 확인한다.
  IF pg_catalog.current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION 'Expected read committed';
  END IF;
  SELECT * INTO STRICT prior FROM protected_data.permit WHERE id = p_id FOR UPDATE;
  IF prior.principal <> session_user OR NOT prior.active OR prior.consumed
     OR prior.revision IS DISTINCT FROM p_revision OR prior.expires_at <= pg_catalog.clock_timestamp()
  THEN RAISE EXCEPTION USING ERRCODE = 'P7001', MESSAGE = 'Invalid authorization'; END IF;

  -- 2. 변경 후 지연 검사까지 끝낸 다음 별도 문장에서 현재 시각을 다시 읽는다.
  PERFORM protected_internal.consume(prior.id, prior.revision, prior.parent_id);
  SET CONSTRAINTS protected_data.effect_parent IMMEDIATE;
  PERFORM protected_internal.check_final(prior.id, prior.revision, prior.parent_id);
  RETURN prior.revision + 1;
END
$apply$;
REVOKE ALL ON FUNCTION protected_internal.consume(bigint, bigint, bigint),
  protected_internal.check_final(bigint, bigint, bigint) FROM PUBLIC, oh_writer, oh_cleaner;
REVOKE ALL ON FUNCTION protected_api.apply_probe(bigint, bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION protected_api.apply_probe(bigint, bigint) TO oh_writer;
RESET ROLE;

-- 기능 : 비활성·만료·미참조 시험 자격에만 정리 권한을 사용한다.
SET LOCAL ROLE oh_cleanup_owner;
CREATE FUNCTION protected_api.purge_probe(p_id bigint)
RETURNS boolean LANGUAGE plpgsql VOLATILE SECURITY DEFINER
SET search_path = pg_catalog, protected_api, pg_temp AS $purge$
DECLARE removed boolean;
BEGIN
  -- 1. 현재 상태와 기한이 허용하는 대상만 지우고 참조 제약을 적용한다.
  IF pg_catalog.current_setting('transaction_isolation') <> 'read committed' THEN
    RAISE EXCEPTION 'Expected read committed';
  END IF;
  DELETE FROM protected_data.permit
    WHERE id = p_id AND NOT active AND expires_at <= pg_catalog.clock_timestamp();
  removed := FOUND;
  -- 2. 대기 중 실행 자격이 바뀌면 정리 결과도 확정할 수 없다.
  IF NOT protected_internal.login_allowed('oh_cleaner', 'protected_api.purge_probe(bigint)') THEN
    RAISE EXCEPTION USING ERRCODE = 'P7002', MESSAGE = 'Final authorization failed';
  END IF;
  RETURN removed;
END
$purge$;
REVOKE ALL ON FUNCTION protected_api.purge_probe(bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION protected_api.purge_probe(bigint) TO oh_cleaner;
RESET ROLE;
REVOKE CREATE ON SCHEMA protected_internal, protected_api FROM oh_change_owner;
REVOKE CREATE ON SCHEMA protected_api FROM oh_cleanup_owner;
