# 비용·분류·일괄 변경 DB 상세 설계

2026-12-28 KST · **draft · 5-26 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. [작업 배정](../../DETAILED_DESIGN_PLAN.md#unit-5-26) · [D12 관계](../../DATA_RELATIONSHIPS.md#data-req-led-003) · [전송·사례](../API-SPEC/LEDGER_API.md#expense-write) · [작성 근거](../../EXECUTION_PLAN.md#stage5-26-write) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-26-review) · [결정과 잔여](../../OPEN_QUESTIONS.md#stage5-26-open). 아래 구조는 신규 후보이며 현행 DB에 적용하지 않았다.

<a id="expense-domain"></a>
## 1. 장부에서 무엇을 기록하는가

| 업무와 경계 | 단일 원본·작성자 | 보존할 결과와 파생값 |
| --- | --- | --- |
| LED-003, 05·06 | Bookkeeping의 Expense X. 현재 Owner O가 한 공간 W의 비용을 추가·전체 편집 | 개인은 W 비용의 분류다. 최초 소속 M과 사람 Actor A는 생성 사실, 다른 현재 O도 수정 가능. 다른 O·최초 작성자 탈퇴·재가입에도 ID, 생성자, 최초 순서 유지 |
| LED-004, 07 | 같은 모듈의 ExpenseCategory G. O가 추가한 분류와 검증된 기존 잠금 사전 | W별 0..N. 비용 없이 추가 가능, 한 G를 X 0..N이 사용한다. 표시 언어와 무관한 그룹 키로 묶는다 |
| LED-005, 08 | 각 X의 개인 여부와 분류를 한 명령으로 대입 | 일괄 행위자와 전후 판은 독립 업무 이력이다. 선택·필터·화면 번호·혼합 표시·편집 원문은 브라우저 수명 |
| 01 result와 05~08 | [5-25 LedgerCommand K](LEDGER.md) 확장과 ExpenseCommandTarget Tgt | K 한 건이 접수·성공·마감을 대표한다. 대상별 판 대응만 Tgt로 보존한다. 과거 비용 내용·파일을 결과에 복사하지 않는다 |
| 01 읽기 | [프로젝트 P](PROJECT.md)의 필수 고객 C, [Assets](ASSET.md)의 증빙, W의 LedgerDisplaySetting S, 5-19 입금 및 수동 수입 | P·C 이름은 최신 인가 후 조회. 개인 비용도 생성자가 개인 소유한 파일이 아니다. 입금 receipt와 영수증 이미지 사이에 FK가 없다. S는 02에서만 쓴다 |
| 11 반입 | X는 같은 비용 원본. 5-27의 일괄 반입 접수와 행 대응은 별도 소유 | 파일·원천 행과 비용 ID 대응을 반입 측에서 보존한다. 다른 입력 통로로 같은 이름·거래일·금액이 들어와도 임의 병합하지 않는다 |

목 LedgerData의 Map은 저장 경계로 채택하지 않는다. 수입 I·입금 B와 달리 X는 금액·P·개인·증빙·잠금과 판본을 함께 검증한다. 조회용 LedgerEntry 사본, generic Record/JSON은 이 귀속·유일성과 변경 제한을 보장하지 못하고 재처리 비용이 생긴다. 금액·날짜·상태·단일 반복은 X 열, 독립 선택·생성하는 G만 관계로 둔다. 그룹은 그룹 편집·독립 수명이 없어 안정된 코드로 충분하다. 원문 바이트·영수증 이력은 5-5, 필수 업무/보안 이력은 공통 저장 경계다. 별도 첨부·반복 실행·청구·상환 처리·대시보드·집계 행은 만들지 않는다.

## 2. 공통 물리 규약

- [DB01~08](COMMON.md)와 [장부 2절](LEDGER.md) 적용. 아래 표기 그대로 Prisma 모델·필드와 PostgreSQL 인용 테이블·컬럼명을 일치시킨다. ID=String @db.Uuid / uuid, 문=String @db.Text / text, F=Boolean / boolean, R=Int / integer 0..2147483647, L=BigInt / bigint, T=DateTime @db.Timestamptz(3) / timestamptz(3), H=Bytes @db.ByteA / bytea CHECK 32옥텟. enum은 동명 Prisma·PG enum. ?만 NULL 허용(초기 NULL), 그 외 NOT NULL. 명시한 생성값은 저장 함수가 대입하며 암묵 기본값 없음. ID는 서버 난수 UUID. UTC 시각은 잠금 뒤 DB clock_timestamp()를 밀리초로 절삭해 T2에서 공유하고 역행하면 중단한다.
- W=workspaceId → Workspace.id, M=membershipId, A=actorId. (M,W) → WorkspaceMember(id,workspaceId), (A,W) → Actor(id,workspaceId), 변경자도 같은 쌍이다. [5-4](WORKSPACE_TEAM.md)의 동일 M.userId=주체, A.type=WORKSPACE_MEMBER, A.workspaceMemberId=M, W 일치와 유일한 사람 행을 잠근다. 누락·복수 거절. 이력의 사람·공간·계정 재귀속 금지. 회원 회수와 물리 삭제를 분리한다. 작성자나 수신자의 현재 권한은 타 O의 사용 조건이 아니다.
- FK 전부 MATCH SIMPLE, ON UPDATE/DELETE RESTRICT, 즉시 검사. 부모 키는 **비부분·비지연** PK 또는 UNIQUE를 먼저 설치한다. W 필수, 선택 ID가 NULL이면 그 FK만 면제된다. 쌍의 한쪽만 NULL인 자료는 별도 CHECK로 거절한다. nullable 열을 포함한 각 논리는 분기별 IS NULL/IS NOT NULL과 전체 IS TRUE를 써서 UNKNOWN을 막는다. 부분 UNIQUE는 FK 참조 대상에서 제외한다.
- 표 마지막 칸이 필드 순서별 한글 설명이다. 모델의 첫 문장을 테이블 설명으로 두고 Prisma `/// 기능 : ...`와 migration의 COMMENT ON TABLE/COLUMN/TYPE, enum 값별 설명·SQL 전용 제약·색인의 이유를 대응한다. 예를 들어 X.day는 ‘지출을 기록한 달력 날짜, 시간대 이동 없음’, Tgt.resultRevision은 ‘해당 명령이 실제로 확정한 비용 판, 성공 전에는 비어 있음’이다. 후속 이행에서 pg_catalog의 키·설명·trigger·권한을 introspection 전후로 대조한다.

<a id="category"></a>
## 3. ExpenseCategory G

공간 안에서 비용의 분류명과 색, 그룹 및 기존 잠금 여부를 보존한다.

| 컬럼 | 타입 | 의미·출처·제약 |
| --- | --- | --- |
| id, workspaceId | ID, ID | 분류 PK, 소유 공간. UNIQUE(id,workspaceId) |
| ordinal, createdAt | L, T | W 내 최초 추가 순번 1..9223372036854775807, 서버 등록 시각. UNIQUE(W,ordinal) |
| name, color | 문, 문 | 분류명 trim 후 UTF-16 1..200, 표시색 ASCII #와 6자리 16진. 신규는 [07 팔레트](../API-SPEC/LEDGER_API.md#api-ledger-07)의 소문자 60값만 |
| groupKey, locked | 문, F | API group에 대응하는 내부 그룹 코드, 기존 잠금 여부. 사용자 생성은 OTHER EXPENSES와 false |
| membershipId, actorId | ID?, ID? | 사용자 생성 소속과 사람. 사용자 행은 둘 필수, 승인한 기존 잠금 사전은 둘 NULL, 별도 이행 출처·검수 기록 필수 |

1. locked=false이면 groupKey='OTHER EXPENSES'와 두 주체·팔레트 검사. true이면 두 주체 NULL, 이행 전용 허용 그룹과 검증한 색. 잠금 사전의 확인 가능한 코드 후보는 목의 ADS & MARKETING, COGS, COMMISSIONS & FEES, MEALS & ENTERTAINMENT, OFFICE EXPENSES, OTHER EXPENSES, PERSONAL로 닫은 CHECK다. 잠긴 기존 일반 분류도 사업 비용에 **선택 가능**하다. 사용자 생성으로 locked·그룹 변경 금지. OTHER EXPENSES의 잠금·사용자 행 공존 가능. 원천에 다른 코드·출처가 있으면 매핑 승인 전 격리한다.
2. `UNIQUE(workspaceId) WHERE groupKey='PERSONAL'`, PERSONAL이면 locked=true. 같은 W의 다른 잠금 행 개수에는 제한이 없다. 시스템 개인 분류는 코드와 잠금으로만 판별한다. 이름 Personal, 번역명, 같은 색상, 대소문자·NFC 차이·공백 차이에 UNIQUE 없음. 사용자 명칭이 Personal이어도 일반 분류다. 전역 공용 사전이나 표시명 비교는 W별 ID와 번역·동명이름을 보존할 수 없다. 분류의 이름 검사는 4절의 단일행 비용명과 같고, 사용자 색은 [07의 60개](../API-SPEC/LEDGER_API.md#api-ledger-07)를 명시한 CHECK다. 그룹은 텍스트와 닫힌 허용 목록으로 관리한다. 시스템 키를 가진 잠금 사전이 추가된다면 이행 시에만 변경하고 그룹별 실행·관리 테이블은 두지 않는다.
3. bookkeeping-seed의 7그룹 20개 잠금 분류·표본 거래, ledger-overview의 14개 표시 그룹(미분류 포함)은 서로 다르다. 표시 그룹은 빈 합계를 그리는 브라우저 목록이다. 미분류는 G 없는 NULL이다. 신규 W 0행도 유효하며 GET이 seed를 쓰지 않는다. 초기 사전의 실제 공급·색·번역·출처와 PERSONAL 보장이 필요한 배포 범위는 Q-018에서 확인한다. 임의 이행·일괄 개인 전환의 무조건 성공을 막는다. 사용자 분류 추가만으로 PERSONAL 부재를 해소하지 못한다. 최초 설치 0건은 유효하지만 이 상태를 유지하면 08 개인은 계속 409다. 공급 약속이 있는 공간은 출처와 W별 정확히 한 건을 검증하기 전 해당 경로의 제공을 차단한다. 설치 이력상 존재해야 할 Hₚ의 유실은 정상 0건으로 처리하지 않는다.
4. 07은 새 G 1행만 허용한다. 기존 G UPDATE/DELETE·잠금 해제·이동·병합이 없어 revision 없음. 동시 추가에도 이전 ID를 그대로 선택한다. id/W FK와 W/ordinal 순서 색인으로 사전 전체 및 개별 조회, 작은 사전의 반복 필터는 한 번 매핑한다. 색·이름·그룹별 별도 검색 색인 없음. 과거 데이터가 있다면 이름 중복으로 삭제하지 않는다.

<a id="expense"></a>
## 4. Expense X

한 공간의 지출 한 건과 현재 편집 가능한 설정, 변경을 막는 업무 상태를 보관한다.

| 컬럼 | 타입 | 의미·출처·제약 |
| --- | --- | --- |
| id, workspaceId | ID, ID | 불변 비용 PK, 공간. UNIQUE(id,workspaceId) |
| ordinal, revision | L, R | W별 추가 순서 1..bigint 최대, UNIQUE(W,ordinal). 최초 0부터 명시 저장마다 증가 |
| origin | ExpenseOrigin | MANUAL 수동 05, IMPORT 승인된 반입 11. 불변. IMPORT는 5-27 원천 검사 설치 전 쓰기 금지 |
| membershipId, actorId, createdAt | ID, ID, T | 최초 생성 소속·사람·생성 시각 |
| changedMembershipId, changedActorId, changedAt | ID, ID, T | 마지막 확정 소속·사람·시각. 판 0은 생성 묶음과 동일. createdAt≤changedAt |
| name, note | 문, 문 | 비어 있지 않은 비용명, 메모는 빈 문자열 허용. 각각 아래 문자 규칙 |
| amountMinor, currency | L, LedgerCurrency | 1..99999999999 최소 단위. USD 미국 달러·EUR 유로·GBP 파운드, 각 100분의 1 |
| day | DateTime @db.Date / date | 거래일 1900-01-01..2100-12-31 양끝 포함. 미래 허용 |
| projectId, categoryId | ID?, ID? | 연결 프로젝트, 분류. 각각 (ID,W) → Project·ExpenseCategory의 (id,workspaceId). NULL은 미연결·미분류 |
| personal, billable | F, F | 개인 분류와 청구 가능. CHECK(NOT personal OR NOT billable). 고객 없는 사업 비용의 청구 가능도 허용 |
| billingStatus, reimbursed, questionableDeduction | ExpenseBillingStatus, F, F | unbilled 미청구/billed 청구 완료, 상환 완료, 공제 검토 표시. 최초 unbilled,false,false. 사용자 명령이 변경할 수 없음 |
| repeatCount, repeatUnit | Int? @db.SmallInt / smallint, ExpenseRepeatUnit? | 반복 간격과 단위 days 일·weeks 주·months 월·years 년. 함께 NULL 또는 둘 필수이고 1..9999 |
| hasReceipt | F | 현재 영수증 링크 존재의 무결성 대조값. 저장/교체 함수만 실제 최종 링크에 맞춰 기록. 열람 판정은 7절의 양방향 확인 후에만 가능 |

- 이름은 03의 단일행 제어문자 차단·ECMAScript trim·UTF-16 길이 1..200, 내부 공백·결합문자 원형을 보존한다. note는 trim 없이 UTF-16 0..5000, 탭·LF·CR 허용, 나머지 C0·DEL·C1 금지. 금지 문자와 고립 surrogate·NUL은 변환 전 검출한다. UI textarea의 줄바꿈은 LF, 전송된 CRLF는 2단위로 그대로 왕복한다. DB는 불변 함수에 trim 코드포인트와 보충문자 2단위 규칙을 고정한다. btrim·char_length만으로 처리하지 않는다. CHECK 안에서 다른 행·시계·locale 변경에 의존하지 않는다. 반입 이름만 [5-27의 원천별 예외](EXPENSE_IMPORT_EXPORT.md#csv-import-db)를 적용한다. 11은 파싱한 내부 LF를 보존하며, 06의 기존 IMPORT 이름은 바꾸지 않을 때, 08은 항상 그대로 보존한다. 이름 변경 시에는 이 절의 단일행 규칙을 따른다. IMPORT의 정적 허용 집합은 정상 단일행과 11 허용 이름의 합집합이다. 11에만 있는 U+FFFD 거절을 이후 정상 단일행 개명에 전파하지 않는다.
- X에는 P만 저장한다. Project.clientId는 필수인 같은 W의 고정 C다. P 변경 시 새 C가 결정된다. 별도 고객 선택·청구 당사자 snapshot이 없어 독립 FK·중복 clientId·당시 명칭을 두지 않는다. 프로젝트 고객 재지정은 5-9에 없다. 재지정 도입 전에는 [Project의 갱신 제약](PROJECT.md)으로 모든 P의 C 변경을 차단한다. 추후 허용하려면 과거 비용 귀속·권한·판본·통계 이전을 먼저 합의한다. P/C 개명은 현재 표시만 바뀐다. 다른 P 선택은 이전·새 P 및 각 C와 실제 J를 검사한다.
- 단일 반복은 둘 중 한 열만 있으면 거절한다. boolean을 중복 저장하면 꺼진 값이 남고 JSON·하위 행은 검색·제약 비용만 늘어난다. 입력의 recurrence.count ↔ repeatCount ↔ 읽기의 recurring.interval이다. 실행일·회차·기준 시각·timeZone이 없다. @db.Date는 adapter에서 UTC 자정과 UTC getter로만 달력일을 왕복한다. SQL은 `CHECK ((repeatCount IS NULL AND repeatUnit IS NULL) OR (repeatCount IS NOT NULL AND repeatUnit IS NOT NULL AND repeatCount BETWEEN 1 AND 9999))`와 단위 enum을 함께 쓴다.
- X의 불변 열은 id/W/origin/ordinal/최초 세 열, 위 서버 상태 세 열이다. 일반 DELETE 금지. OLD가 billed 또는 reimbursed면 06·08은 이름·메모·파일·분류만 바꿔도 금지한다. 둘 다 true, 한쪽만 true도 동일하다. 승인된 과거 상태만 이행 대사하며 미청구·미상환이 청구 가능을 뜻하지 않는다. 잠긴 거래도 권한 안에서 조회·집계·내보낼 수 있다. 공제 표지는 필터에만 쓰고 잠금·세금 계산에 쓰지 않는다. 신규 상태 부여자나 Invoice/InvoiceReceipt 연동은 없다. 향후 상태 작성자가 생기면 같은 X 잠금·판 증가와 별도 성공 근거부터 필요하다. 목 생성은 billingStatus·questionableDeduction이 생략될 수 있다. 편집 허용과 필터 의미에 맞춰 신규 live는 unbilled·false로 명시한다. 검증되지 않은 과거 상태를 이 기본값으로 치환하지 않는다. bookkeeping-seed의 Lunch·Prints는 개인·청구 불가, Travel expenses는 사업·청구 가능·미상환이고 실제 attachment 없이 hasReceipt만 true다. bulk-expense-store.test 31~36은 billed·reimbursed를 직접 바꿔 거절을 확인한다. 둘 다 완료인 조합은 같은 잠금식의 경계 사례이며 생성 화면의 선택지가 아니다.

<a id="personal-transitions"></a>
## 5. 명령별 전이와 Q-018

공통으로 현재 O, 동일 W, 기존·목표 P의 J와 C, 적격 G, 미청구·미상환, 06·08은 기대 판 일치와 증가 여유가 필요하다. 아래의 g는 사업 G 또는 명시 미분류, p는 선택 P 또는 없음, Hₚ는 이 공간의 잠긴 PERSONAL 한 건이다. 개인이고 일반 G가 붙었거나 사업인데 PERSONAL이 붙은 기존 행은 먼저 격리·대사한다. NULL 개인 분류는 정상일 수 있다. PERSONAL이 뒤에 설치돼도 과거 행을 소급 변경하지 않는다.

| 현재 → 명시 동작 | 확정 personal / billable | P와 파생 C / G | 판·효과 |
| --- | --- | --- | --- |
| 없음 → 05 사업 | false / 입력 | p와 그 고객 / g | 0, 신규 한 건 |
| 없음 → 05 개인 | true / false | 없음 / Hₚ 없으면 NULL | 0, 신규 한 건 |
| 사업·개인 → 06 개인 | true / false | **항상 해제** / Hₚ 없으면 NULL | r+1. 08 뒤 이름·메모만 수정해도 동일 |
| 사업·개인 → 06 사업 | false / 명시 입력 | 선택 p와 그 고객 / g | r+1. 미변경도 증가, 숨겨졌던 과거 관계 자동 복원 없음 |
| 사업·개인 → 08 개인 | true / false | **행마다 이전 P 유지** / Hₚ 필수 | 전부 r+1. 한 건이라도 불가하면 0건 확정 |
| 사업·개인 → 08 사업 | false / 각 행 이전 값 | 각 이전 P 유지 / 지정 g | 전부 r+1. 개인에서 돌아오면 청구 불가 유지 |
| 기존 → 06·08 대상 오류·판 소진·잠금·이력 실패 | 전부 그대로 | 관계·금액·반복·파일 그대로 | 해당 T 전부 취소. 최초 결합이 있으면 같은 입력 확인 |
| 신규 → 07 | X 무변경 | G 하나 추가 | G·기존 X 자동 수정 없음 |

개별은 expenseDraftFromRow가 개인의 categoryId를 빈 값으로 놓되 P는 초안에 남긴다. 개인으로 **저장**하면 expense-commands가 P까지 지운다. 저장 전 종류만 왕복하면 숨긴 값이 다시 보일 수 있고, 이미 개별 저장해 버린 P는 재선택해야 한다. 일괄은 bulk-expense-commands가 P를 대입하지 않는다. 숨은 P가 남은 개인의 개별 저장은 실제 관계 유실 가능성이 있어 저장 전 해제 대상 안내·취소와 최신 상세 재확인이 필요하다. 개인 상태에서 새 P·일반 G를 강제로 보내는 요청은 거절한다. 분류 없음과 분류 원본 손상을 구별한다. Hₚ 2건은 임의 첫 행 선택 없이 손상, 0건일 때 08만 상태 충돌이다. 사전 설치·이행은 일반 쓰기와 동시 진행하지 않는다. Q-018에서 둘의 통일을 별도 결정하기 전에는 공통 NULL 제약을 두지 않는다.

<a id="expense-command"></a>
## 6. 한 번의 제출과 대상별 결과

### K의 비용 확장

[장부 4~5절](LEDGER.md)의 같은 PK(W,M,intentHash), A, 상태·키·기한·접수 이력, 결과 확인과 재생 제한을 그대로 사용한다. LedgerOperation에 EXPENSE_CREATE(05 추가), EXPENSE_UPDATE(06 전체 대입), CATEGORY_CREATE(07 분류 추가), EXPENSE_BULK(08 일괄 대입)를 추가한다. 기존 CREATE는 수동 수입 전용이다. 기존 세 operation의 값 제한과 부분 UNIQUE를 보존하고 새 네 분기는 기존 expectedRevision·includePersonal·targetId·resultId를 **전부 NULL**로 명시한다. 특히 수입 FK에 X를 넣지 않는다.

| LedgerCommand 추가 컬럼 | 타입 | 의미와 조합 |
| --- | --- | --- |
| expenseCount | R? | T1에서 고정한 최종 비용 수. 05·06=1, 08=1..R최대, 그 외 NULL. 08은 전송 자원 제한을 추가 적용 |
| categoryResultId | ID? | 07 성공에서만 필수인 G 식별자. (categoryResultId,W) → G(id,W). RETIRED 성공에도 유지 |

`UNIQUE(categoryResultId) WHERE operation='CATEGORY_CREATE' AND appliedAt IS NOT NULL`. 07 이외에는 항상 NULL이다. 나머지 세부 입력은 K 지문과 아래 판 대응에만 결합한다. 별도 입력 사본·메모·원래 영수증·P 명칭을 보존하지 않는다. 과거 02~04에서 두 추가 열은 모두 NULL이다. FK 대상은 G의 비부분 키다. K.expenseCount는 결합 이후 불변, categoryResultId는 07의 BOUND→APPLIED 한 번만 NULL에서 값으로 바꾼다. 공통 상태·시각 검사는 전역에 두고 기존 세 operation만 열거하던 값 조합 CHECK는 비용까지 일곱 분기, CSV까지 아홉 분기의 배타 OR로 교체한다. 기존 조건을 전역에 그대로 AND하여 신규 작업이 막히거나, ELSE TRUE로 미지정 작업이 통과하지 않도록 한다.

<a id="expense-matrix"></a>
### 공통 상태와 명령별 열을 합친 검사

[CSV의 E/D/U/L 제약](EXPENSE_IMPORT_EXPORT.md#csv-command)을 함께 적용한다. 각 행과 각 상태 열의 교차점이 허용하는 전부다. K는 항상 W/M/A·intentHash·operation·state·bindingVersion·양수 keyVersion·boundAt/executeUntil/replayUntil 필수다. 아래에는 K의 (expectedRevision,includePersonal,targetId,resultId,expenseCount,categoryResultId) 중 **NULL이 아닌 열만** 적었다. —는 여섯 열 전부 NULL이다. e는 0..2147483646, f는 false도 포함한 boolean, i는 같은 W의 I, g는 같은 W의 사용자 G, n은 중복 없는 대상 수 1..2147483647이다. Tgt 수와 실행 예산은 별도 검사한다.

| operation / bindingVersion | BOUND | APPLIED | CLOSED | RETIRED |
| --- | --- | --- | --- | --- |
| DISPLAY / 1 | e,f | e,f | e,f | e,f |
| CREATE / 1 | — | resultId=i | — | 성공만 resultId=i, 미적용 — |
| DELETE / 1 | targetId=i | targetId=i | targetId=i | targetId=i |
| EXPENSE_CREATE / 2 | expenseCount=1 | expenseCount=1 | expenseCount=1 | expenseCount=1 |
| EXPENSE_UPDATE / 2 | expenseCount=1 | expenseCount=1 | expenseCount=1 | expenseCount=1 |
| CATEGORY_CREATE / 2 | — | categoryResultId=g | — | 성공만 categoryResultId=g, 미적용 — |
| EXPENSE_BULK / 2 | expenseCount=n | expenseCount=n | expenseCount=n | expenseCount=n |
| CSV_EXPORT / 3 | — | — | — | — |
| CSV_IMPORT / 3 | — | — | — | — |

- BOUND는 appliedAt/closedAt/retiredAt 모두 NULL, APPLIED는 appliedAt만, CLOSED는 closedAt만 필수다. RETIRED는 retiredAt과 앞 두 시각 중 정확히 하나가 필수다. appliedAt 존재가 성공이다. bindingHash·executionHash는 RETIRED에서만 둘 다 NULL, 나머지는 둘 다 32바이트다. 장부 4절의 기한 순서와 종결 시각 제약까지 AND한다. 각 상태·operation 조합은 명시적 IS NULL/IS NOT NULL과 전체 식 IS TRUE로 강제한다. CHECK UNKNOWN과 MATCH SIMPLE이 필수값 검사를 대신하지 않는다.
- 결과 최소화는 성공 FK·부분 UNIQUE·Tgt·판 대응을 해제하지 않는다. 버전 1 기존 행은 바꿔 쓰지 않는다. 공통 PK로 같은 W/M/키의 다른 종류도 충돌한다. 독립 비용 원장도 공통 키 선점과 두 원장의 마감·결과 라우팅을 추가하면 같은 보장이 가능하지만, 기존 K의 기한·주체·재생과 중복된다. 통합 비용은 nullable 두 열과 새 분기·제약 교체·동시 배포다. 달라진 enum을 읽지 못하는 reader와 정리자까지 차단하고 비용까지 28조합, CSV 포함 시 36조합과 금지 조합을 대사하기 전 새 쓰기를 열지 않는다.

### ExpenseCommandTarget Tgt

비용 한 건에 대해 한 명령이 기대한 판과 실제 확정한 판을 대응한다.

| 컬럼 | 타입 | 의미와 제약 |
| --- | --- | --- |
| workspaceId, membershipId, intentHash | ID, ID, H | W와 최초 요청 소속·키 지문. 세 열로 K PK 참조, 사람은 K에서만 결정 |
| expenseId | ID | 작업 대상 또는 생성된 비용. (expenseId,W) → X(id,W) |
| expectedRevision | R? | 06·08의 접수 시 기대판, 05만 NULL. 존재하면 최대 미만 |
| resultRevision | R? | 미적용 NULL. 05 성공 0, 06·08 성공 기대+1. 계산은 bigint로 넓혀 검사 |

PK(W,M,intentHash,expenseId). UNIQUE(expenseId,resultRevision) WHERE resultRevision IS NOT NULL로 같은 판에 두 성공을 막고 RETIRED에도 유지한다. (expenseId,W) 역방향 색인은 실패 접수 포함 보존·대사용이다. PK의 부모 FK로만 참조한다. Tgt의 W·M·키·대상·기대판은 불변, 결과 NULL→정확한 성공 판 한 번만 허용, 개별 DELETE 금지다. K PK가 공통 W·M 귀속을 증명한다. Tgt를 별도 업무나 실행 대기열로 사용하지 않는다.

| operation | BOUND 접수 직후 | APPLIED 및 RETIRED 성공 | CLOSED 및 RETIRED 미적용 |
| --- | --- | --- | --- |
| 05 | X·Tgt 0 | X 한 건과 기대 NULL·결과 0의 Tgt 1 | 신규 X·Tgt 없음 |
| 06 | 기존 X와 기대판 한 행 | 해당 Tgt 한 행 결과+1 | 원 Tgt 결과 NULL |
| 07 | G 결과 없음, Tgt 없음 | 새 사용자 G 한 건·categoryResultId 일치, Tgt 없음 | G 결과·Tgt 없음 |
| 08 | 각각 기대판인 중복 없는 Tgt n개 | 같은 n개 모두 결과+1 | 같은 n개 모두 결과 NULL |
| 02~04 | Tgt 없음 | 없음 | 없음 |

1. T1은 BOUND만 INSERT, boundAt<executeUntil<replayUntil. T2는 허용 시간 안 BOUND→APPLIED(appliedAt만 설정), 마감자는 기한 도래·대상 판 소진 등 **다시 검증한 불가**에만 BOUND→CLOSED(closedAt만 설정). 두 종결 상태는 재개 금지. 정리자는 replayUntil 및 종료 시각 이후에만 →RETIRED(retiredAt 추가, appliedAt/closedAt 중 정확히 하나 유지, bindingHash·executionHash만 NULL). 5-25의 각 시각 제약·판·이력·키 표지를 유지한다. 소속 변경이나 타 세션 요청 하나로 자동 마감하지 않는다. GET은 상태를 변경하지 않는다. 전용 마감자는 K와 기록한 모든 대상의 현재 판·시한을 같은 순서로 잠가 재확인하고 조건부 1행과 이력을 남긴다. 변경 불가능한 판 충돌과 달리 지문만으로 임시 파일·세션 소멸을 추측하지 않는다. 입증되지 않으면 시한까지 BOUND다. 파일만 만료됐어도 원 결과부터 확인한다.
2. intentHash와 executionHash는 장부 4절의 동일 규격이다. bindingVersion=2는 **네 신규 operation 전용**이다. 기존 1의 실행 배열·입력 배열 외곽에서 버전 자리에 2를 쓴다. `[LEDGER-BIND,2,W,M,A,intentHashHex,operation,입력]` 및 `[LEDGER-EXEC,2,W,M,A,intentHashHex,userId,소속판,sessionId,loginVersion]`. 문자열 태그·UUID 소문자, 고정 순서 UTF-8 무공백 JSON 배열, 따옴표·역슬래시와 메모의 CR/LF/탭 및 보존한 반입 이름의 LF는 각각 JSON의 짧은 escape로 한 번만, 기타 scalar 그대로, NFC 변환 없음. 정수는 십진, true/false/null 리터럴. HMAC·비교 키 교체·규격별 비교·보안은 K 공통이다. 버전 1의 과거 키 조회를 중단하지 않는다.
3. 입력은 공통 V=`[formatVersion,trim명,minor십진문자열,통화,거래일,personal,billable,projectId,categoryId,recurring,count또는null,unit또는null,note,[action,refId또는null,assetId또는null]]`. 05=[V,X-Asset-Draft 또는 null], 06=[X ID,기대판,V], 07=[trim명,color], 08=[UUID 바이트 오름차순의 [X ID,기대판] 배열,personal,categoryId]. personal=true의 분류는 입력 null과 서버 결정 Hₚ를 구별한다. T1~T2 사이 일반 요청으로 시스템 사전이 바뀌지 않는다. 이행 시 BOUND를 먼저 해소하거나 마감한다. 같은 대상 순열과 001.20/1.2는 동일 의미, 08 대상 중복은 정렬 전 거절한다. 키 원문·token·원본 파일·추적 ID는 입력에 넣지 않는다. 06에서 단일행 밖 이름은 **이미 trim된** 11 허용 문자열만 비교 후보로 두고 V의 이름 자리에 정확한 원문을 넣는다. 앞뒤 제어문자를 지워 기존 지문에 맞추지 않는다. 현재 주체·대상 인가 후 기존 K와 원 입력·판을 먼저 비교한다. APPLIED는 지금의 이름과 달라도 최초 성공으로만 재생한다. 신규 T1 및 실행 T2는 X를 잠가 기대판 일치와 OLD.origin=IMPORT 및 OLD.name과의 바이트 일치를 검사한다. 판이 낡으면 충돌, 변경한 다중행은 입력 오류다. 08은 이름을 쓰지 않는다.
4. 원 키와 현재 O+원 M/A가 있으면 입력 없이도 01 result로 당시 결과를 확인한다. X를 가리키는 결과는 현재 각 X와 P·C, G 결과는 현재 G까지 재인가한다. 원 결과는 당시 판/ID 또는 전체 건수뿐이다. **재개 후보**는 실행 세대·M 판·기한·기록된 대상별 판/잠금·현재 접근으로 판단한다. 저장하지 않은 목적 P·새 분류·파일 등은 GET에서 증명할 수 없다. 원문이 없으면 실행 금지, 완전한 원문을 가진 같은 실행 자격만 원 경로에서 지문·현재 전제 전부를 재검증한다. 재로그인 후 원 결과 확인과 사업 변경은 다르다. 정상 refresh로 동일 로그인·소속 판이 유지되면 재개할 수 있다. M 판 변경·역할 회수 후 복귀·새 로그인은 실행 자격이 달라진다. 새 M이면 과거 결과도 조회할 수 없다. 비교 규격/키 유실은 503이고 과거 성공에 새 키판을 덮어쓰지 않는다.
5. 단일 T·X/G에 마지막 키만 두면 실패 후 첫 입력, 겹치는 08 이전 성공과 07 성공이 유실된다. 별개 원장은 02~04와 키가 충돌할 때 이중 선점을 초래한다. T1에서 모두 유효한 요청을 먼저 고정하고 T2를 업무 전체의 한 확정 단위로 둔다. 05·07은 첫 입력, 06·08은 기대판이 같아도 바꿀 수 있는 내용·대상 집합을 고정하기 위해 필요하다. Tgt 비용은 대상 수에 비례한다. 단순 건수나 ID JSON만으로 같은 비용 판의 이중 적용과 마지막 행 누락을 강제하기 어렵다. 사용자는 대상별 결과를 편집하지 않으므로 08 결과에는 count만 내보낸다.
6. 현재 세 초안 hook은 유효 제출 뒤 편집을 닫는다. T1 전 지연/rollback이면 서버 결합은 없다. 유효한 동일 키의 선착 내용만 결합된다. 보정본이 무효거나 T1이 rollback하면 원본이 뒤늦게 실행될 수 있다. BOUND 이후 변경 입력은 충돌, 늦은 원 T2와 재시도는 K 한 번만 적용한다. 별개 키 06·08은 한 행이라도 선확정되면 옛 판 전체가 거절되지만, 새 키 05·07은 독립 생성 두 건일 수 있다. unobserved·닫기·Abort·파일 선택 변경·대기 시간은 미접수 증거가 아니다. 미확정 중 새 키로 보정 전송 금지. 실제 미송신, 원 마감 또는 서버에서 원 요청의 실행 불능이 확인된 뒤에만 새 제출로 보정한다. 별개 거래를 사용자가 명시하는 경우는 구분한다. 원 키 자체를 잃으면 거래 유사도로 복구할 수 없다. 5-24 교체 세대나 5-23 순번·서버 편집 문맥은 제출 후 같은 초안을 대체하는 동작이 없어 채택하지 않는다. 파일의 draftId는 05의 최초 연결용이며 중복 방지 키가 아니다.

<a id="expense-asset"></a>
## 7. 현재 영수증과 보존 참조

- [ASSET-01·02](../API-SPEC/ASSET_API.md#api-asset-01)와 [Assets 저장 규칙](ASSET.md)을 사용한다. 파일은 W 범위이며 목적 EXPENSE_RECEIPT다. 원 업로더·M, W, 05의 draftId 또는 06의 targetId=X, 최초 연결할 **최종 P** 또는 미연결을 수신 시 고정한다. T1과 T2에서 신규 수신의 STAGED, PRESENT·검증 증거, 미소모 여부와 원 수신자·M 일치, now<expiresAt을 검사한다. 수신 뒤 P 변경이나 개인 저장으로 목적지가 달라지면 이전 staging을 연결하지 않는다. 송신 전 다시 선택·수신하거나 이미 결합한 의도의 불가/마감을 먼저 확인한다. 05는 헤더·지문·AssetObject.draftId 일치와 targetId 없음, 06은 draftId 없음과 같은 X를 요구한다. 미연결도 IS NOT DISTINCT FROM으로 비교한다. ownerId는 AssetLink의 부모 ID다.
- 현재 슬롯은 scopeKind=WORKSPACE, scopeId=W, ownerKind=EXPENSE, ownerId=slotId=X.id, slot=RECEIPT, bindingKind=CURRENT다. 기존 AssetLink의 부분 UNIQUE와 객체 최초 CURRENT 유일성을 재사용한다. X당 ACTIVE 0..1과 `X.hasReceipt = (정상 ACTIVE 수=1)`을 양방향 검사한다. ACTIVE는 해당 AssetObject LINKED·같은 scope·목적·유효 원본, boundRevision≤현재 판이고 **연결을 만든 바로 그 판**의 업무 이력과 일치한다. 존재 표지와 실제 개수 또는 마지막 슬롯 이력의 refId·객체가 다르거나 마지막 링크가 사라지면 거짓 미첨부로 바꾸지 않는다. 보존 링크만 있으면 false다. X에 별도 파일 ID FK와 순환 삽입은 필요 없다.
- 수신은 Assets의 독립 의도·외부 쓰기·증거 확정이다. 비용 T 안에서 공급자 호출 없음. X가 신규면 ID·판 0으로 INSERT 후 연결, 기존이면 기대 판과 이전 refId를 잠가 비교한다. **none**은 이전 활성 없음, **keep**은 현재 refId 그대로, **add**는 빈 슬롯에 새 STAGED만, **replace**는 동일 이전 refId를 RETAINED로 전환하고 새 객체를 LINKED·새 ACTIVE로, **remove**는 해당 이전 참조만 RETAINED로 보낸다. 교체·제거 시 업무 이력에 전후 refId를 남긴다. 보존 사유가 끝나야 전용 절차로 RELEASED다. 변경 없음은 boundRevision과 refId를 갱신하지 않는다. 08·설정 저장은 슬롯을 쓰지 않는다.
- keep과 일괄 개인 전환에서는 보존된 원 수신 P를 현재 권한으로 사용하지 않는다. 06으로 P를 바꿀 때는 이전과 새 범위 모두 확인 후 같은 현재 참조를 유지할 수 있다. 최신 X·P로 이후 02 읽기를 재인가한다. 연결 후 업로더 탈퇴는 다른 O의 정상 읽기와 무관하다. 원 결과와 과거 refId는 열람권을 주지 않는다.
- Assets가 호출하는 Bookkeeping의 FileAccessQuery 구현은 기존 X에 대한 신규 수신이면 현재 편집권과 새 P, 조회면 O·현재 X·실제 J로 허용 슬롯을 결정한다. Assets에서 실제 ACTIVE·LINKED 일치를 확인한다. 이 구현은 AssetReferenceQuery를 재호출하지 않는다. 최초 읽기 후 T 밖에서 제한 버퍼에 받아 길이·버전·digest를 대조한다. 반환 직전 새 T에서 같은 순서로 재인가한다. 교체/권한 회수가 먼저면 버퍼 폐기, 최종 판정 뒤 보낸 바이트 회수는 보장하지 않는다. 전송 장애로 금액·메타를 지우지 않는다. 원문 저장소 장애는 02 실패, 참조 무결성 손상은 01의 증빙 의존 응답과 수정 중단이다.
- 05·06 rollback이면 이전 ACTIVE와 X 판 유지, 이미 수신한 파일은 최초 만료까지만 STAGED다. 정리와 연결은 같은 객체 배타 잠금으로 직렬화한다. 정리 선행 DELETING이면 연결 거절, 연결 선행이면 정리는 링크를 다시 세어 중단한다. 과거 링크는 보존 해제 전 삭제 금지다. 상위 판단이 필요한 해제는 X부터, 바이트 정리는 객체부터 시작해 상위로 역잠금하지 않는다. 미사용/참조 종료 후에도 Q-005의 보존·법적 보류, Q-027의 정확한 버전 삭제·지연 쓰기 배제·UNKNOWN 대사 전 실제 파기 완료로 표시하지 않는다. T2의 STAGED·기존 refId 검사는 변경 전 조건이다. 변경 직전 소모할 객체의 원 expiresAt을 잡고, 변경 후에는 최초 기한 내 적용·확정 전 검사와 LINKED/새 ACTIVE, 이전 RETAINED, X.hasReceipt·boundRevision·전후 이력으로 대조한다. keep은 최초 P를 다시 요구하지 않는다. 연결 후 STAGED나 교체 전 ACTIVE를 다시 요구하면 정상 교체도 실패한다.

<a id="expense-tx"></a>
## 8. 원자 저장과 잠금

### 8.1 참여자와 순서

Bookkeeping application → 인증·Workspaces 현재 자격 port, Projects.ProjectScope → 필요한 고객 범위, Bookkeeping 내부 X/G·장부 명령 저장 port, Assets.AssetBinding과 공통 필수 이력 port. [프로젝트 잠금](PROJECT.md)·[장부 5절](LEDGER.md)·[파일 잠금](ASSET.md)의 상대 순서다. TransactionManager가 T마다 하나의 TransactionContext를 전부에 넘긴다. infrastructure만 실제 client를 해석한다. 참가자가 별도 commit하거나 context 누락 시 기본 연결로 대체하지 않는다. domain은 순수 값·전이·대상 집합만 검사한다.

1. T1, T2, 마감·파기, result 판정은 각각 짧은 READ COMMITTED다. 먼저 무잠금으로 operation·현재 참조·이전/목적 P·C와 파일을 계획한다. W/M/K는 [장부 4~5절](LEDGER.md)의 `["LEDGER-KEY",W,M,intentHashHex]`, 추가 순번은 05 또는 반입 T2의 `["EXPENSE-ORDER",W]`, 07 T2의 `["CATEGORY-ORDER",W]`만 사용한다. 정규 소문자 UUID 문자열과 소문자 hex, UTF-8 무공백 JSON 배열 SHA-256 선두 8바이트를 signed big-endian int64로 해석한다. 실제 키값 정렬·중복 제거, 가장 강한 모드로 pg_advisory_xact_lock(변경) 또는 shared(결과 읽기)를 **모든 행보다 먼저** 획득한다. 충돌은 대기만 늘리며 원래 PK 검증은 필수다. LEDGER-SETTING은 02와 S 의존 조회만이다. 파일 수신 키는 수신 T만, 비용 명령은 이미 수신한 객체 잠금으로 소모를 보호한다.
2. User와 자격 → W → M·사람 A → 필요한 ProjectBoard·P·참여 → C → 해당 업무 부모(조회 시 S·I 순서 뒤) → **대상 X 집합 → 관련 G 집합 → 관련 AssetObject → 관련 AssetLink** → AuthDevice·AuthSession → K → Tgt → 필수 이력 순이다. 각 종류 UUID 바이트순, 복합키는 열순, 이전·목적 합집합을 한 번에 잡는다. 권한/원본·T1 대상·유지 링크·result는 FOR SHARE, 실제 변경할 X·객체·참조·K·Tgt는 처음부터 FOR UPDATE다. T1은 대상 X를 변경하지 않는다. 역할·참여 회수는 같은 인가 부모의 배타 잠금이 필요하다. 변경하지 않는 S·입금·청구·무관한 P나 전체 W를 배타로 잡지 않는다.
3. 대기 후 **새 SQL**로 권한, X·P·C·G와 링크 계획 및 K 존재/operation을 다시 확인한다. 필요한 선행 키가 달라지면 해제하고 전부 재계획한다. 뒤늦은 역순 보강·공유 승격 금지다. 신규 X/G는 외부에서 지정할 수 없는 UUID와 PK, 추가 순번은 해당 W의 종류별 배타 키 아래 마지막 ordinal+1(없으면 1)과 UNIQUE로 보호한다. 이행·복구에서 최고 순번과 독립 이력 대사 전 신규 할당 중지, 고갈 시 409다. 삭제·재사용 금지와 연속 순번 대사가 전제다. 신규 ID 충돌은 해당 T 취소다. 05·07의 추가 순번 잠금은 실제 신규 적용 때만 잡는다. 중복/결과 경로는 K 선조회로 대상을 계획하고 원 K·Tgt에서 얻은 현재 X/G와 현재 P·C만 인가한다. 지연 도착한 본문의 옛 P·파일을 먼저 잠그거나 다시 읽지 않는다. K가 새로 생기거나 적용 상태가 달라져 필요한 대상이 바뀌면 재계획한다.
4. 정상 구조·원 주체·현재 접근 → K와 독립 이력 검증 → 만료·지문·상태 → 기존 성공 우선 재생 → 새 실행일 때만 판·잠금·신규 파일·사전 조건을 확인한다. 미관찰이면 T1에 K, 06/08 Tgt 전부, 접수 이력을 확정한다. T1 rollback은 아무것도 남기지 않는다. T2가 같은 검사를 반복하고 원 bindingHash·executionHash, 수신·기한·최신 업무 조건을 확인한다. 05는 X와 Tgt, 06·08은 X와 Tgt 결과, 07은 G와 K 결과 ID를 쓴다. 필요한 파일 전이와 K 전이 한 건·대상별 필수 업무 및 보안 이력을 같은 T에 묶는다. 신규 행은 필요한 기존 부모를 먼저 잡고 FK를 만족하는 순서로 삽입한다. 다른 미확정 신규 행과의 의존을 허용하지 않는다.
5. 08은 대상별 `(id,expectedRevision)` 고유 집합을 만들고 W로 제한해 X를 id ASC FOR UPDATE한다. 요청 수 n, 고유 수, Tgt 집합, 실제 잠근 인가 행 수가 모두 같아야 한다. 전체를 먼저 검증한 뒤 해당 K의 유일한 Tgt만 UPDATE FROM으로 결합한다. 조건은 같은 W/id, 기대판 일치·최대 미만, unbilled, 미상환, 미적용이다. 갱신 전 잠긴 행으로 각 최종 personal·categoryId·billable을 계산하고 RETURNING의 (id,새 판,세 최종값)을 순서와 무관하게 기대 집합과 NULL 안전하게 양방향 비교하고 X·Tgt 각각 n건, 새 판=기대+1을 확인한다. 06은 같은 조건 1건이다. 어느 행이 선택될지 보장할 수 없는 다중 조인은 [PostgreSQL UPDATE](https://www.postgresql.org/docs/current/sql-update.html)의 비결정성 때문에 금지한다. 영향 수만 세면 대상 대체를 놓친다. 개별 반복도 한 T면 가능하지만 왕복이 많고, CTE 실행 순서에 잠금 순서를 의존하지 않는다. 별도 임시/비동기 작업 대신 고유 Tgt를 재사용한다.
6. constraint를 IMMEDIATE로 강제하고 실제 기록과 필수 이력 수, 확정 직전 새 문장의 권한·현재 로그인 세대·소속판·대상 새 판·상태·시계·원 마감과 신규 파일의 최초 기한을 다시 확인한다. **확정 전 최종 인가 지점** 이후 네트워크 도착까지 불변을 약속하지 않는다. 실패하면 T2 모두 rollback, 결합 T1만 유지한다. lock_timeout < transaction timeout < 남은 HTTP 한도, 수치는 Q-026. 재계획·40P01/40001처럼 rollback이 확실한 경우에만 외부 효과 없는 동일 T를 한 번 처음부터 재시도한다. 경합 지속 409, 자원·저장 실패 503, commit 불명은 원 결과 확인부터 한다. [잠금 순서](https://www.postgresql.org/docs/current/explicit-locking.html)·[격리 수준](https://www.postgresql.org/docs/current/transaction-iso.html) 기준이다.
7. 05~08은 로컬 T형, outbox 없음. 확인 메일·반복 실행·청구 편입·상환·외부 전송 없음. 장부 관찰은 읽을 때 계산한다. 비동기 자동 업무 재실행 정책 없음. 접수 마감·최소화와 파일 정리는 소유 모듈의 독립 절차다.

### 8.2 실제 변경과 성공 표지의 일치

- [장부 4절](LEDGER.md)의 NOLOGIN 소유자, 고정 신뢰 search_path·마지막 pg_temp, 한정 객체명과 전용 SECURITY DEFINER 함수, PUBLIC·일반 앱 DML/CREATE/기본 EXECUTE 및 trigger 우회 권한 회수 규칙을 X/G/Tgt와 K 확장에도 적용한다. 원문 정규화와 지문 비교는 신뢰한 application에서 수행한다. T2 저장 함수는 전달받은 동일 정규 인수·비교 완료 지문과 잠근 K·Tgt를 맞추고 **실제 RETURNING 집합**만 성공 전이에 쓴다. 임의 성공 주입용 별도 함수는 노출하지 않는다. Assets의 슬롯 전이는 같은 context의 제한 port로 수행한다. 각 소유 저장 경계의 지연 검사에 필요한 최소 대응만 DB 제약용 함수로 조회한다. 각 port의 잠금 호출도 [DB04의 실행 권한](COMMON.md#constraints)을 따른다. READ ONLY 관찰에서 잠금 함수를 호출하지 않는다. RC의 잠금과 대기 후 재판정은 별도 문장으로 실행한다.
- BEFORE로 불변 열과 허용 전이를 검사한다. 06은 편집 열과 변경자·판, 08은 personal·categoryId·필요한 billable 및 변경자·판만 허용한다. 변경마다 OLD.revision+1, OLD·NEW의 시각 비감소, 삭제 금지다. 각 명령의 해당 조건을 함수에서 검사한다. AFTER ROW DEFERRABLE INITIALLY DEFERRED constraint trigger는 X·G·K·Tgt 및 해당 현재 슬롯 변경 양쪽에서 PK로 최종 행을 다시 읽는다. 과거 시각 일치만으로 동일 T를 주장하지 않는다. 사전 잠근 부모와 해당 키만 확인하고 새로운 역순 잠금을 만들지 않는다.
- 수동 X 판 0 ↔ 성공 05 Tgt 정확히 하나, 사용자 G ↔ 성공 07 K 하나. W·주체·시각 일치. 잠금 G는 승인 사전 출처, IMPORT 판 0은 확인된 단일 반입 원천 대응만 가능하다. 모든 X의 r>0 ↔ 06 또는 08의 성공 대상 판 한 건, r−1의 선행 판과 현재 마지막 변경자·시각, 대상 이력 일치. 과거 성공은 현재 판 이하이며 과거 원문과 현재 값을 비교하지 않는다. Tgt 전체 수·결과 수·기대판, 해당 단계에 존재하는 대상 이력의 (W,K,X,전후 판)과 양방향 차집합을 검사한다. 전체 집합 검사는 K 전이 때 한 번, 행별 검사는 해당 키와 판으로 제한한다. X와 G의 W·개인 분류 조합도 검사한다. 05·06 개인의 G와 08 개인의 G는 5절의 명령별 Hₚ 조건, 사업의 G는 NULL 또는 비PERSONAL이다. 과거 개인 미분류 행을 현재 사전만으로 손상으로 바꾸지 않는다.
- 현재 링크 전이 ↔ 같은 T에서 해당 X 판의 05·06 성공과 슬롯 전후 이력. X만 변경, 현재 참조만 변경, K만 성공, 마지막 대상 누락, 같은 수의 다른 대상 대체도 거절한다. RETAINED→RELEASED 같은 후속 보존 종료는 현재 슬롯을 바꾸지 않는다. K의 독립 접수·마감·최소화는 업무 적용과 분리한다. 지연 검사는 이력 존재와 귀속을 확인하고, 동일 호출에서 변경했다는 보장은 제한 함수·권한·하나의 업무 T와 함께 성립한다.
- 필수 이력에는 W/M/A·operation·키 내부 참조·단계·대상·이전/새 판·승인 근거·시각, 필요 시 슬롯 전후 ID와 관계 전환 종류만 남긴다. 이름·금액·메모·파일 본문이나 무제한 편집 snapshot을 저장하지 않는다. 키별 접수·적용·마감·종료 이력 및 적용 단계의 대상별 유일성을 검사한다. 업무 이력 실패는 rollback, 부가 로그 실패는 별도다.

**어디까지 증명하는가**

1. 접수 증거는 (W,M,intentHash,단계) 유일, A·operation·접수판·시각과 당시 존재하는 대상의 대응을 고정한다. 05는 예정 수 1, 07은 종류만 있고 둘 다 대상 ID가 없다. 06·08만 (X,기대판) 전집합을 독립 접수 증거에 남긴다. 적용 증거에는 05의 새 X/0, 07의 새 G, 06·08은 (X,기대판,확정판)과 실제 변경자를 기록한다. 슬롯 변경은 전후 참조와 최초 연결 P도 남긴다. 접수·적용 단계별 대상 중복 금지다. 결과 읽기·재생·정리 전에도 해당 집합과 K/Tgt를 양방향 차집합으로 대사한다. n이 같은 다른 ID 교체는 count로 검출되지 않는다.
2. T2 한 호출은 하나의 K만 처리한다. 제한 함수가 잠근 BOUND와 실제 UPDATE/INSERT RETURNING의 대응으로만 K·Tgt를 전이한다. 임의 대상·과거 이력을 인자로 성공만 기록하는 진입점은 없다. 파일 하위 변경도 그 T에 참여해 X 판과 전후 슬롯 증거를 강제한다. 신규 ACTIVE는 해당 X의 새 판에서만, 이전 ACTIVE 종료는 OLD refId를 그 판에서 소비할 때만 허용한다. 이전 판의 이미 완결된 전후 대응을 재사용하거나 같은 T에서 X를 두 번 갱신할 수 없다. T1·마감·최소화 함수에는 해당 성공 전이가 없다.
3. [지연 제약](https://www.postgresql.org/docs/current/sql-createtrigger.html)은 AFTER ROW에서 OLD/NEW의 해당 전이와 **최종** PK 대상을 확인한다. WHEN에 최종 집합 검사를 넣거나 지연 trigger의 문장 전이표를 가정하지 않는다. K 한 건에서 전체 차집합, X·G·Tgt·링크·이력에서는 해당 대응만 확인하고 추가 행 잠금은 잡지 않는다. 지연 검사만으로 과거부터 같은 최종 모양이던 행의 작성 T까지 증명할 수 없다. 최초 깨끗한 대사, 허용된 쓰기 통로의 실제 반환 집합과 역할 분리, 필수 이력과 제약을 함께 전제한다. 앱의 거짓 지문 계산·특권 우회·원본과 증거의 동시 유실은 별도 신뢰 경계다. 독립 복구 계보가 불확실하면 결과와 변경을 모두 닫는다.

### 8.3 경합 순서

| 선행 → 후행 | 직렬화 결과와 재진입 |
| --- | --- |
| 05/05, 07/07 | 동일 키면 하나의 적용, 다른 유효 키면 같은 내용도 서로 다른 추가 순번. 순번 잠금은 종류와 W가 같은 신규 할당에만 걸린다 |
| 07과 05·06·08 | commit 전 G는 선택 불가, 확정 후 W로 재확인. 무관한 G 추가로 열린 비용 입력·판 무효화 없음 |
| 05·06과 수신·정리 | STAGED 확정 전 연결 금지. 먼저 만료·소모되면 전부 거절. 동일 파일 두 명령은 원 수신 자격과 객체 잠금·CURRENT 유일성이 보호 |
| 06/06, 06/08, 08/08 | 겹친 첫 행의 선확정이 있으면 후발의 낡은 대상 한 건으로 전부 거절. 요청 순서와 무관한 같은 잠금 순서. 두 O가 다른 새 파일을 보낸 경우 패자의 임시 파일은 독립 만료 |
| 06·08과 권한/상태 회수 | P·참여·M 변경자가 먼저면 새 SQL에서 거절, 변경자가 뒤면 이번 적용 후 다음 조회 차단. 후속 상태 변경자도 X를 먼저 잡고 판을 올려야 한다 |
| 02와 06·08, 01 집계와 전환 | S와 X는 서로 쓰지 않는다. 각각 먼저 확정 가능. 조회가 둘을 함께 사용하면 9절에 따라 다시 검사한다 |
| 09 준비와 06·08, 11과 05 | 준비한 값은 당시 값, 최신 권한을 잃으면 전달 중단. 신규 반입과 05는 같은 W의 X 순번만 공유하고 원천 키로 구별한다 |
| 마감/파기와 지연 T2·결과 | 같은 키 보호 뒤 새 시각으로 판정. 마감 선행이면 적용 불가, 적용 선행이면 마감 금지. 결과 조회 중 기한이 지나면 410, 정리된 성공을 다시 실행하지 않는다 |

<a id="expense-read"></a>
## 9. 01 관찰·조회 비용과 후행 협력

1. [장부 6~7절](LEDGER.md)의 ReadExpenses와 ListCategories는 Bookkeeping 내부 query port다. 입력은 동일 TransactionContext·인증된 현재 주체/W 및 J·고객 허용 범위·용도·S 유효값·확정 조건·대상 또는 페이지다. G는 추가순의 ID·이름·색·그룹·잠금, X는 [01](../API-SPEC/LEDGER_API.md#api-ledger-01)의 purpose별 최소 행·전체 합계만 제공한다. O의 메모·파일은 단건만, 원본 손상과 가려진 필드를 분리한다. P·고객은 유일 부모, 참여·파일은 EXISTS/semijoin으로 제한한다. 사용하지 않는 상태·명칭을 JOIN하지 않는다. 별도 원본 I/B와 곱하거나 금액 DISTINCT로 정상 동액을 없애지 않는다.
2. 최초 REPEATABLE READ READ ONLY에서 W·권한→hasAny→S·필터→전체 집계·total→정렬·25행을 읽는다. 개요·dashboard는 기간·통화·S, 비용 목록은 독립 확정 필터와 S, project는 전 기간 해당 P의 !personal만 통화 최초 등장순 및 상환 여부별이다. 단건은 검색 밖도 인가하고 S로 쓰기나 직접 읽기를 거절하지 않는다. 해당 W의 수입·입금·비용과 G 결과는 동일 snapshot이다. 일반 조회에 X 전체 잠금 없음.
3. 반환 전 별도 짧은 READ COMMITTED에서 인가 부모·의존 S·반환할 민감 행과 현재 파일을 8절 순서로 공유 보호한다. 비용 판, 귀속 P·C, 개인·분류·증빙의 현재 판정과 사용 중인 허용 범위를 검사한다. 마지막 **한 문장**에서 현재 predicate로 X의 반환 허용값을 다시 계산한다. 개요·dashboard·project는 허용된 월·통화·분류·미분류·청구 가능·상환·존재와 순서 중 응답하는 것 전부, 목록은 hasAny·전체 수와 반환 ID의 같은 판·조건, 상세는 해당 X와 G·슬롯이다. 페이지 위치 자체는 RR 관찰이다. G 사전도 해당 view의 전체 ID·값·순서를 비교한다. 바뀐 새 G나 P를 뒤늦게 역잠금하지 않는다. 05·06·08의 판 증가는 반환 행의 동일 금액 개인 전환도 잡는다. 합계만 내보낼 때 다른 기여자가 **동일한 허용 투영**을 만들 수 있다. 모든 기여 ID가 유지됨을 보장하지 않는다. 인가 축소는 차단, 관찰 변경은 전체를 한 번 새로 읽고 지속 시 409, 판독 불명은 503이다. 마지막 문장 snapshot 이후 변경 및 서로 다른 HTTP 시점은 별개다. S가 없을 때도 장부 6절의 선행 LEDGER-SETTING 공유 잠금으로 최초 02와 경쟁한다. 현재 슬롯에 의존하는 후보는 hasReceipt 필터·페이지 절단 전에 Assets.AssetReferenceQuery로 양방향 대조한다. 잘못된 false와 링크 유실이 빈 검색으로 숨지 않게 한다. 최종 RC에서는 X와 함께 변경되는 표지·판을 한 SQL로 재투영한다. 반환 증빙의 실제 일치는 앞서 보호한 X·객체·링크에서 확인한다. 다른 port의 연속 SELECT가 같은 시점이라는 전제는 없다.

| 조회와 후보 색인 | 비용·선택 근거 |
| --- | --- |
| W 기본순·단건·일괄 | X의 UNIQUE(W,ordinal)와 PK·UNIQUE(id,W). 순번 유일, 동률 방어용 id. 08은 명시 ID 집합만 잠그며 X를 먼저 정렬한다 |
| 기간·통화·월·분류 | INDEX(W,currency,day,id), INDEX(W,categoryId,day,id). 통화 없는 기간은 W 후보에서 잔여 검사, 미분류는 IS NULL. G 사전과 집계는 G별 선합산 후 한 번 연결 |
| 프로젝트·고객·상환 | INDEX(W,projectId,ordinal) WHERE projectId IS NOT NULL. P의 고객 색인과 허용 P로 좁힌다. 개인 연결을 찾을 때도 필요해 !personal 부분 색인만 두지 않는다. 상환·통화 GROUP BY와 MIN(ordinal) |
| 검색·정렬·증빙 | ACTIVE 슬롯 부분 UNIQUE·소유자 색인 재사용. 금액 범위·반복·개인·청구·상환·공제·파일 유무는 후보 이후 검사한다. 이름·G명·day·통화/금액 정렬은 조건과 ID 동률순을 적용한다. 빈도·선택도 측정 전 boolean별 색인, 부분 일치 trigram, 조합별 정렬용 복제 색인 보류 |
| 원장과 보존 | K PK와 마감·결과 부분 색인, 07 성공 부분 UNIQUE, Tgt PK와 대상 역조회·성공 판 색인. 변경마다 새 대상 기록과 판 색인·파일 변경 시 객체/slot 갱신 비용을 낸다 |

예산 추정(실측 아님). X 50,000, G 100, P 200, 12개월이면 허용 집합과 1차 집계 O(P+X+G), 마지막 재집계까지 단순 후보 약 100,000회다. I 10,000·B 20,000을 처음만 더하는 개요는 약 130,000회다. 별도 존재/COUNT, 활성 링크 확인 최대 50,000회/관찰, 손상·권한 검사·이력 참조와 문자열 비용이 더 든다. 2,000페이지 끝 offset은 49,975행을 지나 25행을 반환한다. 정렬 한 번은 50,000×log₂50,000≈780,482 비교, 키 96B 가정 4.8MB, 동시 20개 96MB다. 집계 112개×128B=14KiB는 단순 월+분류 한 벌, page 25×400B≈10kB는 표시 행 가정이다. 이름 200 UTF-16·JSON escape·객체·실행계획·spill·pool 대기는 별도다. 동시 20개가 위 X를 두 번 읽으면 약 200만 후보이며 한 T에서 일괄 n건은 정렬 O(n log n), X n개와 고유 부모·슬롯을 보호한다. 25건씩 20개면 최대 500개 대상 요청, 같은 집합에는 대기가 생긴다. 신규 수동 x회·개별 e회·일괄 b회(평균 n)면 성공 Tgt x+e+bn행에 미적용 06·08 접수 행이 더해진다. K·단계 이력·WAL·색인 실물 크기와 보존 비용을 따로 측정한다. 브라우저 전량 계산, 완료 응답 공유 캐시, 집계 사본은 사용하지 않는다. 25건씩 20개가 전부 분리되면 성공 K 20·Tgt 500, 동일 25건의 같은 판에 T1이 모두 선행하면 최대 접수 K 20·Tgt 500 중 성공 1·결과 판 25개다. 나머지 475개는 미적용이며 재확인/마감 비용도 든다. 대기 없는 처리량으로 환산하지 않는다.

### 5-27 CSV 인계와 5-29 대시보드

- 09는 01과 같은 권한·S·당시 확정한 **전체 조건**을 적용한다. 내부 대사에 ID·판을 사용하고 CSV에는 비용명·일자·분류명 또는 미지정·해당 정수액의 두 자리 십진 표시·통화만 제공한다. 페이지·선택·파일명·메모·바이트 제외. 잠긴 행도 열람 범위면 포함한다. 10은 보존한 당시 내용만 현재 주체와 각 X의 현재 접근, 개인 전환·J 축소까지 재검사해 제공한다. 변경 후 기존 준비본을 새 원본으로 덮지 않는다. S 표시 변경과 접근 회수는 구분한다. 당시 필터 부모와 기여 X의 옛 P 및 현재 P 양쪽을 보호한다. 다른 P로 옮겨 지금 X만 허용되거나 새로 개인으로 바뀌어 열람권을 잃었으면 전체 전달을 막는다. 빈 준비본도 원 조건의 권한을 검사한다. 허용된 O의 단순 S 변경으로 당시 행을 다시 구성하지 않는다.
- 11 조정자 → 내부 `Bookkeeping.CreateExpensesFromImport`에 같은 쓰기 context, 검증된 O·W/M/A, 반입의 고유 접수 및 원천 행 식별·순서, 전체 검증한 정규 비용 행을 전달한다. 05와 금액·날짜·X 삽입·순번·감사 규칙을 공유한다. 실제 validateExpenseCsv의 Name/Amount/Date와 Billable·Currency만 사용한다. 개인=false, 분류·P·반복·첨부 없음, 메모 공란, 미청구·미상환·공제 표지 false. 분류명 자동 대응 금지. 행별 HTTP 05는 부분 commit·중복 키 문제가 있어 호출하지 않는다.
- 같은 T에서 반입 소유자가 (W,반입 ID,원천 record ID)당 X 하나 및 (W,X) 역방향 하나와 원천·승인 결과를 고정해야 한다. X의 IMPORT 판 0에는 05 성공을 중복 요구하지 않는다. 내부 port 반환은 원천 순서의 X ID와 판 0, 하나라도 실패하면 전부 rollback, 동일 반입 재전송은 같은 결과다. 파일명·금액 유사성은 키가 아니다. 12는 그 ID들을 현재 재인가한다. [5-27 원천 FK·결과 수명](EXPENSE_IMPORT_EXPORT.md#csv-import-db)을 따른다. 11 HTTP는 ID 집합과 건수, 12는 현재 허용한 최소 표시값까지 반환한다. 계약 확정·이행 대사 전 이 경로를 열지 않는다.
- dashboard는 01의 기간·통화·허용 비용·월과 수입, 조건 전 허용 거래 존재값만 사용한다. NAV-03의 발행/미수·연체를 실입금에 더하지 않는다. 실패한 카드만 실패로 남긴다. 비용 변경 후 개요·비용 상세/검색·현재와 이전 P·재무 카드·새 CSV 준비를 갱신하고 기존 준비본과 수입 원본은 유지한다. [5-29](../API-SPEC/NAV_API.md#api-nav-03)는 미수·연체만 조합하며 비용을 재합산하지 않는다. 협력 범위는 [배정표](../../DETAILED_DESIGN_PLAN.md#cross-unit-review)다.

## 10. 이행·파기·복구

1. 현행 BE·Prisma에 X/G/K가 없다. generic Decimal(30,10), 과거 Deal 통화·FollowUp 전달과 목 seed는 이행 원천이 아니다. [기존 조사](../../EXISTING_BACKEND.md#expense-baseline)와 [장부 8절](LEDGER.md)을 적용한다. 먼저 W/M/A·P/C와 Assets의 복합 키·상태, K와 독립 이력을 준비한다. enum 추가를 먼저 commit한 후 G → X → K 선택 열/제약 → Tgt → 전체 지연 검사와 제한 role 순으로 설치한다. 02~04 기존 행의 새 열 NULL, 구 K 판독과 공통 키 비교를 양쪽 adapter에서 확인한다.
2. 구 writer·worker를 보정 전에 막고 W별 출처, P·C, M/A, G 잠금·색·중복 PERSONAL, 날짜·액수·상태·순번, ACTIVE와 이력, 수동/반입 원천을 대사한다. 이행 근거 없는 거래·명령·첨부, 이중 원천, 판 간격, 고아와 부분 유실은 격리한다. 목 파일 표시로 실물·성공 키를 합성하지 않는다. 기존 거래의 정당한 과거 판·성공 이력이 없으면 승인한 별도 이행 규칙 전 전환 금지다. 열람·저장·결과·마스킹·클라이언트를 같이 전환한다.
3. 신규 RESTRICT와 기존 User→M/A·W 하위 CASCADE의 실제 충돌 경로를 먼저 조사한다. 소속 회수는 즉시 접근 차단, 물리 제거와 익명화는 별도다. 사용자용 삭제·복원 없음. Q-005에서 업무·법적 보류·감사·파일·백업·키 표지별 기간과 실제 파기 방식을 승인하기 전에는 임의 NULL·부모 삭제 금지다. 최소 성공·마감 표지까지 지워야 한다면 오래된 요청 재진입 방지와 FK 대체가 선행된다.
4. 최초·복원·경보·주기 대사에서 W별 순번 MIN=1, COUNT=MAX(빈 경우 별도), 판 0의 배타 원천과 r>0 성공판 수=r·범위 1..r, 중복 없음, 대상/결과·이력 양방향 차집합, 마지막 변경자·시각, 통화/월/개인/P별 금액, 링크와 저장소 증거를 확인한다. 정상 읽기는 관찰한 마지막 판과 현재 참조를 대조한다. 중간 성공 유실을 매번 검출하지 못한다. K와 독립 이력 중 하나만 없으면 RESULT_UNKNOWN, 둘과 원본이 함께 사라지면 내부 판별 불가다. IMPORT는 U와 L 양방향·K/이력·순번 구간과 승인 근거를 포함한다.
5. 부분 전환·백업 복원 시 신규 쓰기·정리·재생과 불완전한 합계를 차단한다. 동일 복구점의 X/G/K/Tgt·I/S·반입·링크·파일 버전·세대 회수·이력을 백업 밖 성공/폐기 증거와 대조하고 파기·회수를 먼저 재적용한다. 구 키판·업무 판 역행과 조용한 누락을 해소한 뒤에만 재개한다. 새 확정 뒤 구 스키마로 쓰기를 되돌리지 않는다. 호환 읽기나 점검 상태로 전환한다. Q-003·004·005·018·026·027 조건과 미실행 실환경 검증은 남는다.

## 11. 4차 재검토 · 변경 전후의 실제 대조

- 06의 불변 열에는 W·생성자·생성 시각·ordinal·원천, 11의 L, billingStatus·reimbursed·questionableDeduction이 포함된다. 08은 06의 갱신 함수를 그대로 쓰지 않는다. 특히 OLD.personal=true이고 프로젝트가 남은 X를 08로 다시 개인 지정하면 프로젝트는 남는다. 같은 X를 06으로 메모만 바꾸면 연결은 지워진다. 둘 다 Hₚ 적용·청구 불가이며 Hₚ 부재 시 06만 미분류로 가능하다. 신규 사전 공급이 승인되지 않으면 개인 일괄 전환의 서비스 제공은 막혀 있다.
- 요청 배열·접수 Tgt·잠근 OLD 집합·실제 RETURNING·적용 Tgt·대상별 이력은 각각 키 유일성을 먼저 검사한다. 08의 기대 행은 각 OLD에서 개인/분류와 필요한 청구 가능 값만 대입하고 판·변경자·시각을 갱신해 만든다. **nullable 열까지 IS NOT DISTINCT FROM**으로 전체 예상값과 실제값을 맞춘다. 비용 X₁과 X₂가 같은 판이어도 X₁ 대신 X₃가 바뀌거나 P·note가 바뀐 행은 실패다. UPDATE FROM의 중복 입력을 DISTINCT로 감추지 않는다. 실제 집합 양방향 차집합이 비고 K 1행과 이력 전부가 맞을 때만 확정한다. 건수·최종 상태 trigger만으로 이 검사를 대신할 수 없다.
- X의 파일은 명령과 독립된 실행 지문을 갖는 수신 단계에서만 5-5의 미결 실행을 검사한다. **STAGED에서는 그 실행 지문을 요구하지 않는다.** 수신자가 현재의 원 M/A인지와 7절의 미소모·목적·기한·연결 대상은 다시 검사한다. keep 시에는 현재 허용된 X·슬롯·원 refId·실제 최초 연결 판과 그 이력을 대조한다. 일괄 변경이나 P를 바꾸는 keep은 원 수신 시각·참조 판을 다시 쓰지 않는다. 교체 후 보존된 옛 refId, 원 명령 성공과 이전 P 접근으로 바이트를 재발급하지 않는다. ASSET-02 바이트 반환 직전 현재 X와 새 귀속 인가가 필요하다.
