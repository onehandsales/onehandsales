# 5-1 공통 DB 설계 기준

2026-12-17 KST · **draft / 5-1 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [검토 기록](../../EXECUTION_PLAN.md#stage5-1-review-20261217) [5단계 재검토 1차](../../EXECUTION_PLAN.md#stage5-recheck-1) 반영 · draft.

이 파일은 5단계 각 업무의 물리 설계에 적용할 공통 기준 정본이다. 특정 업무의 테이블·컬럼 전수 명세나 실행 SQL은 이번에 작성하지 않는다. [작업 단위와 소유권](../../DETAILED_DESIGN_PLAN.md), [데이터 관계](../../DATA_RELATIONSHIPS.md), [API 공통 계약](../API-SPEC/COMMON.md)을 함께 적용한다. 현재 schema의 관찰, 새 설계 기준 제안, 후속 결정·검증을 구분한다. 이 문서의 제안은 기존 DB에 적용된 사실이 아니다.

<a id="identity"></a>
## DB01. 식별자와 소유 범위

| 구분 | 공통 기준·현재 근거 | 후속 상세 설계에서 확정할 것 |
| --- | --- | --- |
| 계정 | User.id와 외부 provider+providerUserId를 분리. 외부 자격 ID나 이메일을 업무 FK로 사용하지 않음 | [5-2](AUTH.md#commit)의 외부 귀속·로그인 세대와 [5-3 제한 자격](AUTH.md#challenge-storage)을 분리한다. 갱신·회수는 일반 업무 revision이나 결과 캐시로 대체하지 않음. [회수 당시 세대](AUTH.md#deletion-confirmation)는 같은 T에서 확인한 시점값이며 현재 권한으로 쓰지 않음 |
| 소속 | WorkspaceMember와 FE TeamRow는 자동 1:1이 아님. 초대 중에는 연결 User가 없을 수 있음 | [5-4 확장안](WORKSPACE_TEAM.md#dictionary)은 같은 행으로 pending→가입, 회수 이력 유지. 별도 초대 ID와 구분 |
| 행위자 | Actor.id, 로그인 User.id, 기록 대상 membershipId는 서로 다름. Owner 대리 시간 입력의 입력자와 기록 대상 구분 | 5-4/5-12에서 감사 주체·과거 표시 필드와 참조 |
| 업무 대상 | 신규 영속 ID는 서버/DB가 발급. 현재 신규 업무의 기본 제안은 기존 기반과 맞춘 UUID, PostgreSQL uuid / Prisma String @db.Uuid. 기존 형식 유지 대상과 예외는 개별 계약에 적음 | API ID 매핑과 응답 변환. FE 접두 문자열 ID를 DB UUID로 그대로 저장하거나 접두사로 소유권 검증하지 않음 |
| 편집 임시 ID | clientItemKey는 한 편집 의도 안의 항목 대응값. 서버 ID·소유권 증명·중복 요청 키와 다름 | 항목 저장 후 임시→영속 ID 대응. 저장된 항목 ID 재사용은 같은 부모에 속하는지 검증 |
| 공개 식별자 | slug·공유 ID·문서 표시 번호와 내부 PK 분리. 공개 URL의 존재 자체는 내부 멤버 자격이 아님 | slug 정규화·유일 범위, 공개 proof·만료·회수는 소유 단위에서 결정 |

기존 [Prisma](../../../../BE/prisma/schema.prisma)는 DB `gen_random_uuid()`와 Prisma `uuid()` PK를 함께 쓴다. [인증 모델별 기본값](AUTH.md)을 구분한다. FK에 자동 UUID 생성 기본값을 주지 않는다. UUID의 추측 난이도는 권한 검사를 대체하지 않는다. 기존 PK 재발급이나 목 계정·목 데이터 자동 이관은 승인된 작업이 아니다.

<a id="schema-template"></a>
## DB02. 영역별 스키마 명세의 필수 칸

각 후속 단위는 자신이 소유하는 객체에 대해 아래 표를 완성한다. 관계 초안의 D01~D16은 논리 묶음이며 테이블 수를 강제하지 않는다. 서버 저장이 불필요하면 테이블 대신 원본 조회·정적 콘텐츠·브라우저 수명을 명시한다.

같은 D 묶음이나 예정 DB 파일을 여러 단위가 사용하는 경우 [객체별 설계 소유표](../../DETAILED_DESIGN_PLAN.md#object-ownership)의 하위 객체 담당을 따른다. 공유 물리 row를 선택하더라도 서로 다른 모듈이 repository를 직접 공유하지 않으며, 필드별 저장 범위와 공개 port의 조정 책임을 소유 단위에서 명세한다.

| 명세 | 필수 내용 |
| --- | --- |
| 모델·테이블 | 업무 목적, 소유 모듈/작업 단위, 연결 요구/API, 기존 재사용·변경·신규와 근거, 접근 범위 |
| 컬럼 | 논리명·물리명·Prisma 타입·SQL 타입, 단위·정밀도·허용 범위, null/기본값의 업무 의미, 입력/계산/시스템 중 결정 주체 |
| 관계 | 양쪽 객체·수량·필수/선택·같은 공간/부모 조건, FK·유일키·삭제/갱신 동작, 과거 참조/표시 영향 |
| 상태 | 값별 의미·허용 전이·변경 주체, 변경 불가 조건, 단순 표시값과 영속 상태의 구분 |
| 무결성 | PK/UNIQUE/CHECK/FK, DB와 application 각각의 검증, 동시 요청에도 성립하는 이유 |
| 조회 | API의 필터·정렬·집계·페이지와 대응하는 인덱스, 선두 컬럼과 쓰기 비용·예상 조회 형태 |
| 저장·복구 | 변경 객체·transaction 조정자·잠금/revision·이력·중복 결과, rollback 및 후속 작업 연결 |
| 전환 | 기존 소비자/데이터/제약, 추가·보정·전환 순서, 검증·복구, 미확인 실제 DB 상태 |
| 설명 | Prisma 한글 설명, DB COMMENT 문구, 제약·인덱스의 의도와 검증 근거 |

기존 Prisma는 PascalCase model과 camelCase 필드를 실제 테이블/컬럼으로 사용하는 기반이다. 신규 모델도 이 기준을 기본 제안으로 하고 일괄 snake_case 전환·기존 이름 변경을 하지 않는다. `@map/@@map`이 필요하면 물리명·호환 이유를 적는다. 기존 모델의 이름만 바꿔 현재 업무 불변식을 지원한다고 판정하지 않는다.

<a id="values"></a>
## DB03. 값·정밀도·시각

| 의미 | 저장·전달 기준 | 적용 제한 |
| --- | --- | --- |
| 금액 | 통화 코드와 최소 단위 정수의 쌍. SQL bigint 후보, Prisma BigInt는 infrastructure에서 변환. 숫자 응답은 안전한 JSON 정수 범위와 업무 한도를 검사한다. 5-25는 합계와 개별 minor 모두 십진 정수 문자열로 매핑 | DB bigint 전체 범위를 JSON number로 직렬화하지 않음. 범위 확대는 문자열 계약·FE 영향까지 별도 변경 |
| 단가·수량·비율 | API 십진 문자열을 허용 정밀도로 검증. 정수 스케일 또는 numeric(p,s) 중 업무 계산·조회에 맞는 형태를 각 단위에서 선택 | float/double로 금액의 정답을 정하지 않음. 일반 수량4자리·단가2자리 등 기존 업무별 차이 보존; 모든 업무를 같은 scale로 강제하지 않음 |
| 합계 | 서버의 동일 계산 규칙으로 산출. 저장할 경우 원본 항목과 같은 확정 구간에서 일치 보장 | 표시값에서 역산·현재 페이지 합계의 전체 합계 취급 금지. snapshot 금액은 현재 원본 변경으로 재계산하지 않음. [5-14](PROPOSAL.md#proposal-rows)의 USD 행은 범위 제한 장정수, 전체/선택 합은 numeric으로 산출하고 JSON 십진 정수 문자열로 전달한다 |
| 날짜 전용 | SQL date / Prisma DateTime @db.Date 후보. API YYYY-MM-DD, 달력 유효성·업무별 연도 범위 검사 | DateTime 운반 타입이어도 업무 의미는 날짜. adapter에서 날짜를 보존하며 사용자 timezone 변환으로 하루 이동 금지 |
| 사건 시각 | SQL timestamptz(3) / Prisma DateTime @db.Timestamptz(3), API UTC ISO string | 서버 만료/확정 시각은 서버 clock. 사용자가 지정한 업무 날짜와 혼동하지 않음 |
| 현지 일정 | 현지 날짜/요일·벽시계 시간과 IANA zone을 함께 저장 | 5-23의 승인·관찰 마감은 instant, [5-24의 현지 반복과 DST](../API-SPEC/SCHEDULING_API.md#booking-calculation)는 날짜별 실제 instant를 열거한다. 사용자 프로필 timezone을 모든 업무에 일괄 적용하지 않음 |
| 경과 시간 | 정수 seconds. 브라우저 실행 타이머는 단조 시계 구간 합산 후 저장 명령으로 확정 | 서버가 제출 초만으로 실제 경과를 증명하지 않음. 원시 초·시간 금액과 표시용 시간 수량을 분리 |
| 버전 | 저장 aggregate/subresource의 비음수 정수 revision. 명령별 저장 범위·증가 조건 명시 | FE contextRevision/generation과 다름. updatedAt 대체 금지. 생성/append의 입력 revision 유무와 같은 값/no-op의 증가 여부는 API C06 예외를 보존 |
| 공란·선택 | 관계 없음은 nullable FK, 사용자 입력 공란/0/false는 해당 필드의 의미대로 보존 | 공란 외래 키, 논리 OR 기본값 처리로 0 또는 false 제거, PATCH 누락을 null로 변환 금지 |

숫자 검증은 값뿐 아니라 연산 중간값·행별 반올림·전체 합계까지 포함한다. [현행 청구 계산](../../../../FE/user-web/src/features/invoices/model/invoice-content.ts)은 bigint 계산 후 99,999,999,999 minor 한도를 검사하며, 이는 청구의 근거이지 전 업무 공통 한도는 아니다. 통화별 scale·환전·세무 적합성을 새로 확정하지 않는다. [시간 정책](../../../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/TIME_AND_TIMEZONE_POLICY.md)과 [관계 값 규칙](../../DATA_RELATIONSHIPS.md#values)을 따른다.

<a id="constraints"></a>
## DB04. 관계·제약·조회 기준

1. 작업공간 소유 업무는 application의 현재 권한과 대상 소속을 검증하고, 영속 관계는 가능한 경우 `(id, workspaceId)` 등 복합 FK로 공간 일치도 보장한다. 사용자 개인 설정은 user 소유이며 공간 컬럼을 억지로 추가하지 않는다. 공개 콘텐츠는 소속 모델이 필요하지 않을 수 있다.
2. FK는 역할·활성 소속·프로젝트 접근 권한을 검증하지 않는다. 회수와 저장의 경쟁 조건은 소유 application이 잠금/조건부 갱신/재검증으로 처리해야 한다. 한 번 조회한 권한을 확정 시점까지 무조건 유효하다고 보지 않는다. [5-4의 공간·소속·프로젝트 잠금](WORKSPACE_TEAM.md#atomic)은 권한 변경과 업무 쓰기가 동일한 잠금에 참여하는 조건이다. FE 판본과 GET snapshot만으로 쓰기를 승인하지 않는다.
3. 일반 참조 FK, 독립 복사 출처, 시점 snapshot의 목적을 구분한다. 복사본의 유효성이 원본의 생존에 의존하지 않도록 필요한 값과 삭제 전략을 정한다. 모든 출처를 필수 FK로 만들지 않는다.
4. `UNIQUE` 범위는 업무별로 정한다. 이메일·문서 번호·태그·현재 소속·게시 주소를 전역 유일로 일괄 처리하지 않는다. nullable unique의 업무 의미와 동시 생성 충돌 처리를 명세한다.
5. JSON/JSONB는 구조가 유동적인 snapshot·설정의 후보다. 권한 경계·검색/정렬·금액 무결성을 무제약 JSON으로 숨기지 않는다. JSON 구조 버전·검증 주체와 관계 컬럼의 필요성을 함께 적는다.
6. 조회 인덱스는 실제 필터/정렬과 연결하고, 공간/부모 범위·tie-breaker·부분 조건·유일성 목적을 설명한다. 화면마다 인덱스를 무조건 만들거나 PK 존재만으로 조회 성능 검증을 끝내지 않는다. 실행 계획·실데이터 성능은 후속 검증이다.

기존 [List/Entry migration](../../../../BE/prisma/migrations/20261008030000_create_list_definition_entry_and_values/migration.sql)의 XOR CHECK, 공간/부모 복합 FK, 컬럼 지정 SET NULL, DEFERRABLE은 Prisma만 읽으면 놓치는 제약이다. 기존 View의 단일 ID FK가 모든 공간 일치를 보장한다고 가정하지 않는다. 실제 PostgreSQL 버전/Prisma 지원과 생성 SQL은 구현 전 별도로 검증하며 기존 이력을 재작성하지 않는다.


**제한 함수와 잠금 권한(5-25·26에서 재확인)**. PostgreSQL의 [잠금 읽기](https://www.postgresql.org/docs/17/sql-select.html)에는 SELECT 외에 잠글 관계의 한 열 이상에 UPDATE 권한이 필요하다. 직접 DML을 금지한 앱에 이를 우회 부여하지 않는다. 각 소유 모듈의 제한된 잠금·저장 함수만 실행하도록 한다. [SECURITY DEFINER](https://www.postgresql.org/docs/current/sql-createfunction.html)의 전용 NOLOGIN 실행 소유자와 DDL·테이블 소유자를 분리하고 실행 소유자에게 필요한 열의 최소 권한만 준다. 앱에는 해당 role 멤버십·SET ROLE·DDL·TRUNCATE·트리거 비활성화·복제 우회 권한이 없다. 생성과 PUBLIC EXECUTE 회수·지정 role 부여를 같은 T에서 한다. 신뢰 스키마만 고정하고 pg_temp는 마지막, 객체명 한정, 호출자 제공 SQL·객체명 금지다. 배포 전 실제 role로 허용 함수·금지 직접 쓰기·잠금·FK·RLS 적용 여부를 각각 확인한다. 현재 운영 권한을 확인한 기록은 아니다.

<a id="retention"></a>
## DB05. 보존·삭제·독립 저장

| 경계 | 유지할 의미 | 후속 소유 단위 |
| --- | --- | --- |
| 소속 회수 | 계정 삭제와 분리. 과거 작업/시간의 ID·저장 이력 보존; 활성 팀원 신규 선택과 과거 조회 구분 | 5-4·5-10~5-12 |
| 템플릿·서비스 복사 | 원본 수정이 복사본을 바꾸지 않음. 모든 복사본에 영구 sourceRevision이 있다고 가정하지 않음 | 5-11·5-13·소비 문서 단위 |
| 청구 시간 | [5-17 기한부 준비·영속 사본](INVOICE.md#invoice-prep), 원본 불변, 청구 내 시간 ID 중복 제한. 문서 간 초안 재편입과 [발송 시 취소되지 않은 전달별 시간 충돌](INVOICE.md#invoice-effects)을 구분한다. 실패 확증만으로 점유를 풀지 않는다 | 5-12·5-17·5-19 |
| 브랜드/로고 | 저장 필드는 brandingRevision/settingsRevision. FE BrandSave의 brandRevision→brandingRevision, companyRevision→settingsRevision 비교 입력이며 별도 저장 버전 4개가 아님. 로고 변경 때만 두 저장 버전을 함께 검사/증가 | 5-6 |
| 폼 | 내용·설정 독립 저장, 마지막 게시 순번과 게시 시점 결합·처리권 발급과 증거 분리, 응답 당시 snapshot. 현재 전체 과거 게시본 보존을 자동 요구하지 않음 | [5-21](FORM.md#model)·5-22 |
| 입금/장부 | [receipt와 누적액·파생 잔액·상태 일치](INVOICE.md#invoice-payment-facts). 장부 수입은 [입금별 조회 투영](LEDGER.md)과 독립 수동 원본의 합집합. 공간 표시 설정 판·명령 결과와 거래일·UTC 시각 분리. 수입 전체 조건 합산과 정렬 경계 이후 목록을 분리한다. 명령 접수·적용 표지는 K와 별도 대사 가능해야 한다 | 5-19·5-25 |
| [온라인 수납](PAYMENT_CONNECTION.md) | 연결 시작 세대·확인 단계·명령과 계정/카드 판본 분리. W별 현재 연결 최대 하나, 미종결 시도 최대 하나. [사건별 증거](PAYMENT_CONNECTION.md#event-proof)는 수신 경로와 결정 근거를 구분한다. 구독형 조회와 변경 경합은 [공개 port](PAYMENT_CONNECTION.md#card-port)에서 확인한다 | 5-20·5-19 |
| 비용 개인 전환 | 개별은 관계 해제, 일괄은 유지. 둘 다 청구 불가 | [5-26 전이 제약](EXPENSE.md#personal-transitions), Q-018 유지. personal→모든 관계 NULL CHECK 금지 |
| [비용 CSV](EXPENSE_IMPORT_EXPORT.md) | 원본 X와 준비 당시 행 분리, IMPORT 판 0과 반입 원천 1대1, 수동 판 0과 배타 | 5-27에서 K 공용 키를 확장한다. 최초 캡처·전체 반입과 각 필수 이력을 함께 확정하며 현재 권한·독립 복구 근거를 확인한다. [캡처](EXPENSE_IMPORT_EXPORT.md#csv-tx)는 원천 단일 관찰과 한정 임시 집합, 변경 집합 대사를 사용한다 |
| 설정만 있는 기능 | 예약 확정·은행 동기화·규칙 실행을 설정 저장에서 자동 생성하지 않음 | 5-15·5-24·5-29 |
| [제품 구독](SUBSCRIPTION.md) | 구매 허가·대사와 구독/영수증 확정, 해지 준비·기간 말 예약·의견은 각기 다른 처리/확정 범위. 고객 입금·장부와 분리. [실행 및 종결](SUBSCRIPTION.md#review-invariants)은 원 허가 단일 송신과 대사 증거 수습을 분리 | 5-28 |

CASCADE는 삭제 소유 관계가 확인된 종속 행에만 제안한다. nullable 참조의 SET NULL은 필수 workspace/parent를 함께 비우지 않아야 한다. 기록의 과거 의미를 유지해야 하면 snapshot·참조 제한·논리적 회수 중 업무에 맞는 방법을 선택한다. 모든 객체에 deletedAt, 복구 UI 또는 무기한 보존을 추가하지 않는다. 감사/개인정보/백업 보존 기간과 탈퇴 후 처리는 미결을 유지하며 해당 계약 확정 전에 다룬다.

<a id="transition"></a>
## DB06. 기존 기반 전환과 검증

- 영역별 재사용 판단은 [기존 모델 B01~B08](../../DATA_RELATIONSHIPS.md#backend-candidates)에서 출발한다. 기존 32모델/25enum·로컬 SQL75개는 실제 운영 DB의 적용 확인이 아니다.
- 새 migration 추가 원칙을 유지한다. 기존 migration·checksum을 편집하거나 사라진 과거 SQL을 추정 재생성하지 않는다. 기존 generic 엔진/데이터의 삭제·리셋은 이번 설계의 기본 전제가 아니다.
- 전환안에는 변경 전후 값·ID 대응, 기존 소비자와 신버전의 공존, 필요한 backfill·제약 검사·전환 순서·복구 범위를 적는다. 실제 이전 대상이 확인되지 않으면 표본/목 데이터를 운영 데이터로 간주하지 않는다.
- 고위험 검증 항목: 다른 공간 참조, 회수와 저장 경쟁, 중복 생성/입금/발송, 동시 revision, 부모 삭제와 자식 저장, 외부 성공 뒤 로컬 실패, 저장 후 조회 실패, 재시도 후 삭제 데이터 부활 방지.
- 이번에는 정적 문서/소스 대조만 한다. 향후 관련 단위 구현 시 Prisma 검증, 격리 DB migration/제약/rollback, API 통합·동시성 검증과 FE 복귀 검증을 수행한다. 실제 DB 접속/적용은 별도 실행 범위다.

<a id="comments"></a>
## DB07. 한글 설명과 완료 조건

각 테이블 목적, 컬럼 의미·단위·null·기본값·참조 대상, enum 값별 의미, 관계·제약·삭제/보존·인덱스 근거를 설계와 Prisma 한글 `/// 기능 :` 설명에 일치시킨다. 테이블·컬럼은 후속 migration의 `COMMENT ON TABLE/COLUMN`, 필요한 제약·인덱스는 관련 설명으로 연결한다. 문구에 개인정보/비밀값·잘못된 예전 기능명을 넣지 않는다.

설계 문서 존재, Prisma 주석 존재, SQL에 COMMENT 존재, 대상 DB에 실제 COMMENT 적용 확인은 서로 다른 검증 항목이다. 이번에는 앞의 설계 기준만 작성했다. 코드의 `// 역할 :`, `// API :`, `// 기능 :`, 번호 흐름 주석은 [API 공통 C10](../API-SPEC/COMMON.md#comments)을 정본으로 따른다.

<a id="exceptions"></a>
## DB08. 미결과 별도 검토 대상

Q-018·Q-028, 외부 공급자/실가격/탈퇴·보존 조건과 기본 테스트 잔여는 [작업 단위의 잔여](../../DETAILED_DESIGN_PLAN.md#open-items)에 연결한다. 이 조건들은 공통 기준의 문서 작성 자체를 막지 않지만 영향받는 영역의 상세 계약 확정·구현/제공 판단을 제한한다. 미결을 안전해 보이는 임의 기본값으로 채우지 않는다.

5-1 별도 검토에서는 DB01~DB08 ↔ API C01~C14 ↔ 관계/기능명세 ↔ 실제 Prisma/SQL의 일치를 확인한다. 모든 업무 테이블 설계나 DB 성능·배포 검증이 끝났다는 판정은 하지 않는다.

<a id="identity-commit"></a>
### DB04·05·06 적용 보충 · D01·D02의 확정 증거와 복구

- 업무 port는 동일 연결·TransactionContext로 조정한다. 조회 role에는 허용 투영만, 쓰기 role에는 지정 스키마의 승인된 함수 서명별 EXECUTE만 준다. 외부 대사와 이행·복구는 별도 권한이다. 원표·순번·이력 직접 DML, TRUNCATE, DDL·함수 교체·트리거 해제·role 상속/SET ROLE 우회 금지. SECURITY DEFINER는 비로그인·비관리 최소 소유자, 신뢰 스키마 고정 search_path(pg_temp 마지막), 객체 정규명, PUBLIC 기본 실행권과 비신뢰 CREATE 회수, 호출자 입력으로 SQL·신원 선택 금지. 서비스 검증 자격과 저장된 소유·세대·상태를 다시 맞춘다. 실제 접속 role로 직접 쓰기·권한 상승·이력 생략 거절을 검증한다.
- 여러 port 중 일부만 commit할 수 없게 최상위 전이만 호출 가능하고 내부 함수는 해당 소유자만 부른다. 모듈별 SQL은 각 소유자가 제공한다. 고정 입력과 실제 INSERT/UPDATE RETURNING의 양쪽 차집합·중복·건수·이전/결과 판·행위자·사건을 검사하고 다르면 예외로 전체 rollback한다. 기존 확정 재생·읽기는 새 변경에 넣지 않는다. PK/FK·CHECK와 양쪽 지연 constraint trigger는 최종 상태의 누락·고아를 막는다. 같은 T의 실제 변경 사실은 제한 진입점과 변경 집합 대조가 맡는다. 지연 검사로 늦은 잠금을 얻지 않도록 부모·UNIQUE 경합 키를 선점한다. NULL 허용 FK에 존재·배타 CHECK를 별도로 쓰고 부분 UNIQUE를 FK 대상으로 쓰지 않는다.
- 주소·주체·scope·명령의 부재 경합은 서비스·종류·길이 구분한 정규 식별값의 SHA-256 앞 8바이트를 big endian signed bigint로 해석하여 실제 값 오름차순 중복 제거 후 transaction advisory lock을 얻는다. 충돌 시에도 본 식별값을 재검사한다. 기존 산식이 있으면 같은 자원의 모든 경로에서 기존 산식을 쓴다. 그 뒤 [소속 순서](WORKSPACE_TEAM.md#work-read)를 지킨다. 잠금 승격 금지. RC 대기 후 새 문장으로 재확인, 제한 시간·교착은 T 전부 중단, rollback 입증·외부 미실행 때만 유한 재시도한다.
- 이행은 중복·고아·세대·순번·사건 대조 → 제약 및 제한 진입점 검증 → 구형 쓰기 차단 → 소비자 전환 순이다. 기존 CASCADE가 RESTRICT나 회수 기록과 충돌하면 삭제를 중단한다. 부분 이행에서 구형 경로로 우회하지 않는다. 복원 시 쓰기·발급·외부 실행·세션 신뢰를 먼저 닫고 독립 보관한 확정 지점·순번 상한·철회/발급 증거와 공급자 원작업을 대조한다. 누락한 폐기·차단선을 재적용하고 이전 자격을 무효화한 뒤 재개한다. 원본과 이력이 함께 사라지면 내부 FK만으로 검출할 수 없다. 독립 근거가 없으면 해당 범위 격리, 결과 불명 유지, 신규 발송·가입으로 추정 복구 금지. Q-005는 tombstone·조회권·실제 파기(복제본·백업 포함)를 따로 정한다. Q-026·027의 실제 role·복원·대사 검증 전 운영 전환 금지.
