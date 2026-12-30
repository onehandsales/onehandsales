# D04 프로젝트·태그·업무 조건

2026-12-24 KST · 5-9 별도 검토·보완 완료 · **draft** · [단위](../../DETAILED_DESIGN_PLAN.md#unit-5-9) · [HTTP 정본](../API-SPEC/PROJECT_API.md) · [DB01~08](COMMON.md) · [근거와 자체 점검](../../EXECUTION_PLAN.md#stage5-9-draft-20261224) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-9-review-20261224)

## 1. 소유 경계와 저장할 사실

Projects가 아래 다섯 모델을 신규 후보로 소유한다. [기존 기반과 이행 차이](../../EXISTING_BACKEND.md#projects-5-9)를 전제로 한 설계이며 아직 생성한 테이블은 없다.

| 업무와 기준 원본 | 쓰기·독립성 | 조회와 보존 |
| --- | --- | --- |
| Project · 고객 한 명에 속하는 한 업무 | 03 생성, 04 이름·위치·연결, 05 연결, 07 명시 설정. 이름을 공유하는 헤더와 설정에 한 프로젝트 판본 | 01/02 및 소비 port. 단계·업무 조건은 한 행으로 충분하다. 고객·청구·시간을 복제하지 않는다 |
| ProjectBoard · 한 공간의 저장 순서 판본 | 03 추가와 04 이동의 공통 잠금 대상. 빈 열·첫 추가·다른 카드 이동도 검사 | 목 배열의 전체 순서에서 열·고객별 순서를 얻는다. 사용자별 보기/정렬은 저장 대상에서 제외 |
| ProjectTag / ProjectTagAssignment · 공간 사전과 현재 연결 | 05 사전 재사용/추가와 연결, 06 사전 개명, 04 연결 제거. 미사용 정의도 독립 존속 | 프로젝트별 복제와 고객 ClientTag 혼용 방지. 현재 정의를 읽으므로 개명 전파에 대량 갱신 불필요 |
| ProjectCommand · 의도별 결합·확정 증거 | 03~07 공통. 사용자 입력을 저장하지 않고 최초 의도에 결합된 실행과 과거 결과 확인을 구별 | 01/02 결과 조회. 현재 프로젝트나 변경 가능한 태그명에서 원 요청 성공을 추측할 수 없다 |
| [D02](WORKSPACE_TEAM.md) · W = Workspace, M = WorkspaceMember, Actor, WorkspaceMemberProject | Workspace가 원본을 소유한다. 03의 초기 참여만 같은 확정에 참여. 권한·소속 회수는 Workspace 책임 | 현재 접근과 과거 작성자 분리. Team·TeamMember, 플랫폼 ADMIN, 로그인 User.id를 프로젝트 팀 ID로 사용하지 않는다 |
| [D03](CLIENT.md) · Client / ClientContact | 고객 1명당 프로젝트 0..N. 필요하면 CLIENT-03 독립 확정 뒤 이미 존재하는 고객만 연결 | 프로젝트 고객은 현재 참조. 회사 contactId·사용자 프로필·기본 담당자 ID를 받지 않는다. 연락처는 권한이 있는 별도 소비만 |

<a id="dictionary"></a>
## 2. 물리 사전과 제약

Prisma 모델명·필드명과 PostgreSQL 인용 테이블·열 이름은 동일하다. 표의 한글 명사와 설명을 테이블·컬럼 주석으로 사용한다. `?`만 nullable 및 기본 NULL, 별도 표시가 없으면 필수·기본 없음이다. 단일 `id`는 서버 UUID 생성(`dbgenerated("gen_random_uuid()")`) PK다.

- ID = String @db.Uuid / uuid, W = 작업공간 ID(아래 명시한 부모 경로로 Workspace.id 참조), 문 = String / text, 수 = Int / integer, 순 = BigInt / bigint, 참 = Boolean / boolean, 일 = DateTime @db.Date / date, 시 = DateTime @db.Timestamptz(3) / timestamptz(3). 열거형은 동명 Prisma·PG enum. 지문 = String @db.VarChar(64) / varchar(64) 및 소문자 hex 64자 CHECK. `(열,W)`의 W는 `workspaceId`다.
- 전 FK ON UPDATE RESTRICT / ON DELETE RESTRICT. 물리 식별자 불변, 보존 중인 자식이 있으면 삭제 차단. 원본 판본은 수, 기본 0, CHECK ≥0. 명령의 결과 판본은 적용 전 NULL이다. +1 전 상한 검사, 초과 시 전체 취소·이행 후 재개. 순환하지 않는다. `createdAt`은 서버 최초 저장, `updatedAt`은 같은 값에서 시작해 해당 변경 시 갱신, CHECK updatedAt ≥ createdAt. 서버 DB 실제 시각을 쓰고 사건은 UTC ISO로 반환한다. 대기 전 transaction 시작 시각으로 기한을 판정하지 않는다. ProjectBoard·ProjectTag는 workspaceId가 Workspace 직접 FK다. Project는 Board를 경유하고 Assignment는 P와 G, Command는 M과 Actor의 필수 복합 FK를 통해 공간을 보장한다. 선택 FK는 ID가 NULL인 동안만 관계가 없고 W는 항상 NOT NULL이다. 지정한 직접·복합 FK 외에 같은 W 단일 FK를 자동 추가하지 않는다. 밀리초 단위로 대조하며 과거 최초 생성 시각은 증빙된 값만 이행한다.
- 텍스트는 유효한 Unicode, NUL·고립 surrogate 거절. 길이는 현재 JS의 UTF-16 코드 단위다. 제목·정의명은 정제해 넣고 설명은 공백·줄바꿈을 포함한 원문을 보존한다. SQL CHECK로 공란·길이·정규형을 보장할 때 ECMAScript trim/공백 집합과 보조 문자 2단위 계산을 명시한 고정 버전 함수가 필요하다. 단순 char_length·DB 기본 lower로 같은 검증이라 가정하지 않는다. 해당 함수·CHECK·부분 인덱스·기존 SQL 제약은 migration과 이행 검증 대상이다.

### ProjectBoard · 공간 안에서 카드가 놓이는 순서의 변경 기준

| 열 | 타입·기본 | 설명 |
| --- | --- | --- |
| workspaceId | W PK | 공간당 0..1. 첫 생성 전 행 없음은 빈 보드 판본 0이다 |
| revision | 판본 | 보드에 추가·이동할 때마다 1 증가. 태그·설정·권한 변경은 제외 |
| createdAt, updatedAt | 시, 시 | 최초 보드 준비, 마지막 순서 명령 시각 |

첫 03에서 W 배타 잠금 후 없는 행만 생성하고 같은 T에서 첫 추가까지 확정한다. 읽기가 초기화를 수행하지 않는다. PK로 직렬화하며 다른 공간에는 영향이 없다. 기존 자료의 이행은 카드 적재 전에 판본과 행을 준비한다. 행 없는 비어 있지 않은 보드는 무결성 오류다. 이행 시 n건에 중복·공백 없는 0..n−1과 충분한 판본 여유를 검증한다. 빈 보드와 달리 자료가 있는데 보드 행을 즉석 복원하지 않는다. 첫 추가는 준비한 판본 0의 보드가 1로 끝난다. 이미 있는 보드에 현재 카드가 없을 때도 행을 재생성하거나 판본을 0으로 되돌리지 않는다.

### Project · 고객 연결, 단계와 업무 조건

| 열 | 타입·기본 | 설명 |
| --- | --- | --- |
| id, workspaceId | ID PK, ID | 프로젝트 영속 ID와 공간. workspaceId → ProjectBoard.workspaceId → Workspace.id로 보장하며 Workspace에 중복 FK를 만들지 않는다 |
| clientId | ID | 필수 고객. (clientId,W) → Client(id,W). 생성 후 불변. 비용의 고객은 여기서 파생 |
| name, description | 문, 문 기본 빈 문자열 | 제목 trim 후 1~200, 설명 원문 0~4000. 빈 설명은 지우기 |
| origin, stage | ProjectOrigin, ProjectStage | 생성 문맥은 불변. 현재 단계는 03/04에서만 결정 |
| position | 순 | 공간 안 0부터의 전역 위치. CHECK ≥0. 순서 전용 내부값 |
| startDate, endDate | 일?, 일? | 미지정 가능. 양쪽 각각 1900-01-01~9999-12-31, 양쪽이 있으면 종료≥시작 CHECK |
| paymentType, currency | ProjectPaymentType 기본 HOURLY, String @db.VarChar(3) / varchar(3) 기본 USD | 시간제만, CHECK currency='USD'. 회사 통화·입금 상태와 분리 |
| rateMinor, reminders | 수 기본 2000, 참 기본 true | 시간당 센트 0~999999999 CHECK. 현재 초기 20.00 USD. 명시 0 허용, 미설정 없음. 리마인더 설정만 저장 |
| createdByActorId | ID | (createdByActorId,W) → Actor(id,W). 실제 명령자 M의 사람 Actor. 초기 참여 Owner와 다를 수 있음 |
| createdName, createdActorName | 문, 문? | 생성 당시 정제한 제목과 수행자의 허용 표시 이름. T2에서 5-7의 현재 표시 port로 읽고 표시 불가면 NULL. 참여자나 담당 고객 이름으로 채우지 않음. 최초 제목은 name과 같은 길이 조건. 이름 미제공·보존 정책에 따른 비식별화는 NULL과 안전한 대체 표시. 이후 이름·프로필 변경으로 수정하지 않음 |
| revision, createdAt, updatedAt | 판본, 시, 시 | 내용·단계 이동·연결 명령의 기대값과 생성 활동 시각, 마지막 대상 변경. 다른 카드의 밀림은 위치만 변경 |

- UNIQUE(id,workspaceId)는 프로젝트별 FK의 **비부분** 참조 대상이다. UNIQUE(workspaceId,position)는 중복 위치 방지와 순차 조회, INDEX(workspaceId,stage,position)는 열·기준 카드 탐색, INDEX(workspaceId,clientId,position)는 고객 탭을 지원한다. INDEX(createdByActorId,workspaceId)는 과거 참조 조사에 쓴다. 이름·고객 조합에는 중복 정책이 없다. 같은 제목의 다른 수행 건을 막지 않는다. [5-14](PROPOSAL.md#proposal-rows)와 [5-16](CONTRACT.md), [5-17](INVOICE.md#invoice-row)의 고객 귀속을 위해 비부분 UNIQUE(id,clientId,workspaceId)를 추가한다. 기존 두 열 키와 고객 탭 인덱스로 이 세 열 FK를 대체할 수 없다. PK로 중복은 이미 배제되며 추가 인덱스의 쓰기 비용과 이행 잠금을 확인한다. 연결된 프로젝트의 고객·공간을 변경하지 않는다. 5-26의 Expense는 (id,W)만 참조한다. 세 열 UNIQUE나 편집 화면의 부재만으로 고객 대체를 막을 수 없다. 이행 대사 후 Project BEFORE UPDATE에서 OLD와 NEW의 (id,workspaceId,clientId)가 IS DISTINCT FROM이면 참조 유무와 관계없이 거절한다. 이름·보드 위치 변경은 허용한다. 고객 변경을 허용할 때는 과거 비용 귀속과 접근 이전부터 다시 설계한다.
- W → 카드 0..N, Actor → 작성 프로젝트 0..N. WorkspaceMemberProject(projectId,workspaceId) → Project(id,workspaceId). 키는 모두 uuid 쌍이다. 새 카드 1건 뒤 초기 Owner의 DIRECT(position NULL) 1건을 같은 T에서 쓴다. **Project에 역방향 필수 참여 FK를 두지 않는다.** 현재 참여 0..N, 멤버 한 명당 한 프로젝트에 최대 한 근거. 가입 전 SELECTED는 제안일 뿐이다. 사용 완료 초대·JOINED·활성·미회수 조건을 만족해야 선택 권한이 생긴다. Partner 전체 범위는 미래 카드까지 포함하고 행을 전개하지 않는다. 역할 판정과 선택/직접 근거의 합집합을 구분한다.
- ProjectOrigin GLOBAL 전역·제안 안 선저장, CLIENT 고객 진입, COLUMN 열 진입. ProjectStage NEW_LEAD 새 문의 ↔ `New Lead`, PROPOSAL_SENT 제안 전달 단계 ↔ `Proposal Sent`, CONTRACT_SIGNED 계약 단계 ↔ `Contract Signed`, IN_PROGRESS 진행 ↔ `In Progress`, IN_REVIEW 검토 ↔ `In Review`. 영문은 wire 값, 번역명은 FE 전용. HOURLY ↔ `hourly`. 실제 제안 전달·서명·청구·입금은 각 원본만 증명한다.
- 날짜는 실제 달력 왕복 검증 후 date로 매핑하고 UTC 자정 매개 객체를 현지 시각으로 재해석하지 않는다. 현지 시분 입력이 없어 이 행에 timeZone은 없다. 업무 일시가 도입될 경우 같은 행 IANA ID·DST 정책 재확인. 요율은 문자열의 정수부×100+소수부 우측 0 채움, `"0.05"` → 5, `"9999999.99"` → 999999999. 셋째 자리는 반올림 없이 거절한다. 시간 저장 시 선택한 당시 요율을 쓴다. 예를 들어 1800초×5센트/3600은 `floor((1800×5+1800)/3600)=3`센트다. 정수 확장 연산 후 행마다 한 번 반올림해 합산하고 표시용 소수 시간으로 재계산하지 않는다. JSON 정수는 안전 범위 이내만 반환한다. 시간 미입력 요율과 0, 명시 금액과 통화별 합계는 [Time](../API-SPEC/TIME_API.md)·청구 소유다.

### ProjectTag · 현재 프로젝트 분류 사전

| 열 | 타입·기본 | 설명 |
| --- | --- | --- |
| id, workspaceId | ID PK, W | 공간당 0..N개. UNIQUE(id,workspaceId)는 연결의 부모 |
| name, nameKey | 문, 문 | 사용자 표시 원명과 중복 비교 전용 키. 서버 정규화 후 생성·개명 때 같이 갱신 |
| color | ProjectTagColor 기본 PURPLE | 현재 신규 표시색 보라(`purple`). 입력 불가, CSS 임의값 금지 |
| revision, createdAt, updatedAt | 판본, 시, 시 | 정의 개명 기대값, 정의 생성·최종 개명 시각 |

정의명은 trim → ECMAScript `\s+`를 ASCII 공백 하나로 축약 → 1~60단위 검사. 비교안은 locale 비종속 Unicode 소문자 변환(버전 고정, 정규화 합성·악센트 제거 없음) 후 바이트 동일성이다. `" A  B "`와 `"a b"`는 같다. 조합형과 완성형을 임의 합치지 않는다. `İ`처럼 변환 시 길이가 늘 수 있어 key에 원명 상한을 재적용하지 않는다. UNIQUE(workspaceId,nameKey)에서 nameKey는 결정적 C collation. 대소문자만 고친 자기 이름은 허용, 다른 ID와 중복은 거절한다. 언어 미지정 `toLocaleLowerCase()`와 다른 환경은 사전 충돌·FE 검색 및 exact 분기를 검증한 뒤 공통 규격으로 전환한다. INDEX(workspaceId,createdAt,id)로 사전·표시 순서를 안정화한다. 목 Sample은 운영 초기 자료로 자동 생성하지 않는다. 표시명과 nameKey는 동일 함수 버전에서 함께 산출해 CHECK로 대조한다. 함수/Unicode 버전 변경 전 전수 재계산·충돌 격리·구 키 동시 쓰기 차단 후 제약을 다시 검증한다. 사전 순서는 동시 생성의 commit 순서를 보증하지 않는다.

### ProjectTagAssignment · 프로젝트와 태그 사이의 현재 연결

| 열 | 타입·기본 | 설명 |
| --- | --- | --- |
| workspaceId, projectId, tagId | W, ID, ID | (projectId,W) → Project(id,W), (tagId,W) → ProjectTag(id,W). 양쪽 0..N, PK(projectId,tagId) |
| createdAt | 시 | 연결 시각. 제거 시 이 행만 물리 삭제. 재연결은 새 확정 |

INDEX(workspaceId,tagId,projectId)로 개명 대상 참조를 역조회한다. 기존 연결 확인은 PK. 사전 순서의 부분집합을 반환하며 별도 색·태그명·연결 순서를 복사하지 않는다. 삭제된 연결이 남지 않으므로 활성 부분 UNIQUE 불필요. 사전 삭제·프로젝트 삭제·CASCADE는 없다.

<a id="command"></a>
### ProjectCommand · 재실행과 결과 확인을 구분하는 명령 기록

| 열 | 타입·기본 | 의미·출처·참조 |
| --- | --- | --- |
| workspaceId, membershipId, actorId | W, ID, ID | (membershipId,W) → WorkspaceMember(id,W), (actorId,W) → Actor(id,W). 해당 M에 속하는 사람인지 매번 검사. 원 요청자의 소속·수행자 증거 |
| intentHash | 지문 | 서비스의 고정 Projects 구분자와 무작위 UUID v4 키 바이트의 SHA-256. PK(workspaceId,membershipId,intentHash). operation/대상 변경도 같은 PK에서 검출 |
| operation, state | ProjectOperation, ProjectCommandState 기본 BOUND | 동작과 진행 상태. 아래 허용 전이만 가능 |
| creationEntry | ProjectCreationEntry? | CREATE의 원 경로 DIALOG(프로젝트 창)·PROPOSAL(제안 선저장). 적용·미적용·진행 결과 조회 시 O 재검사를 위해 서버가 검증한 entry를 보존한다. CREATE이면서 RETIRED 전일 때만 필수, 그 외 NULL CHECK |
| bindingVersion, keyVersion, bindingHash | 수?, 수?, 지문? | 양수 비교 규격·키 버전, 서버 HMAC-SHA256 입력 결합값. RETIRED 외 필수 |
| executionHash | 지문? | BOUND만 필수. 별도 용도 HMAC으로 의도 PK·검증된 계정·M과 당시 소속 판본·Actor·세션 ID·loginVersion을 결합 |
| projectId, tagId | ID?, ID? | (projectId,W), (tagId,W)는 위 두 원본 각각의 (id,W) 참조. 요청 대상 또는 서버 생성 결과. 아래 시점 제약 적용 |
| projectRevision, tagRevision | 수?, 수? | 적용 당시의 0 이상 판본. 기본 NULL, 현재값으로 보정하지 않음 |
| effect | ProjectEffect? | 적용 종류. 05의 HTTP status 복원에도 사용 |
| createdAt, executeBefore, replayUntil | 시 각각 | T1 최초 결합, 새 실행 상한, 결과 확인 상한. 정책으로 계산, createdAt < executeBefore < replayUntil, 재시도 연장 금지 |
| endedAt, retiredAt | 시?, 시? | 적용 또는 미적용 종결, 결과·비교값 파기 시각. 발생 전 NULL |

- ProjectOperation CREATE 생성, RENAME 제목 변경, MOVE 이동, UNLINK 연결 제거, ATTACH 연결, RENAME_TAG 정의 개명, SETTINGS 조건 교체. ProjectEffect CREATED 프로젝트 생성, UPDATED 변경 확정, TAG_CREATED 사전 생성·연결, LINKED 기존 정의 연결, ALREADY_LINKED 기존 연결 유지. 같은 키의 최초 결정은 불변이다.
- CHECK는 NULL 통과를 피하도록 상태·동작별 IS NULL/IS NOT NULL을 명시한다. RETIRED 전 CREATE는 APPLIED일 때만 projectId를 가지고 나머지 동작은 처음부터 필수다. UNLINK·RENAME_TAG의 tagId는 처음부터 필수다. ATTACH의 요청 대상은 지문에 결합하며 tagId 열은 적용 성공 시에만 필수이고 미적용 시 NULL이다. 그 외 tagId는 NULL이다. APPLIED만 projectRevision과 effect 필수, CREATE는 CREATED·판본 0, ATTACH는 세 태그 효과 중 하나, 나머지는 UPDATED. tagRevision은 APPLIED 중 태그 세 동작만 필수(UNLINK는 제거 직전 사전 판본). 그 밖의 결과 열은 NULL이다. creationEntry·입력 버전·지문과 대상·결과는 RETIRED에서 모두 NULL. 수행자·PK·operation·시각·상태만 남긴다. APPLIED에서 TAG_CREATED는 tagRevision=0, TAG_CREATED·LINKED는 projectRevision≥1, ALREADY_LINKED는 0도 가능하다. RENAME_TAG는 tagRevision≥1이고 P는 0도 가능하다. 나머지 UPDATED는 projectRevision≥1이다. 지문은 원문을 남기지 않고 UUID를 바이트로 통일한다.
- T1에서 원본 ID 존재·관계를 확인해 FK를 채운다. 삭제될 연결 행은 참조하지 않는다. HMAC은 버전별 고정 순서·타입·길이로 PK·동작·path와 검증한 body 전부(기대 판본, 진입·열, beforeId NULL, 초기 Owner 기대 ID·표시명, 태그 입력 방식과 대소문자를 보존한 정제명, 정확한 설명·날짜·불리언, 센트로 변환한 요율 포함)를 결합한다. 공통 헤더의 갱신된 인증값·현재 소속 판본은 binding에서 제외한다. 최초 실행 문맥은 별도로 검사한다. 비밀·원문·HTTP 응답·검색어·request ID를 보관하지 않는다. 변환 전 구조를 보존해 기존 키면 당시 버전으로 비교한다. 구 parser·키 보존 불가/비교 불가 시 새 실행 금지, 503 RESULT_UNKNOWN. 원 결과 읽기가 가능한 경우에만 읽기로 확인한다. 기한 내 BOUND의 실행 문맥 확인에 필요한 키가 없으면 canResume 자체를 추측하지 않는다. 원 결과 GET의 APPLIED·CLOSED는 입력을 다시 비교하지 않으므로 현재 권한과 원장만으로 확인한다. RETIRED와 보존 기한을 넘긴 키에는 규격이나 보안키의 부재로 503을 먼저 내지 않는다.
- INDEX(workspaceId,tagId) WHERE tagId IS NOT NULL은 사전 참조 확인, INDEX(workspaceId,actorId,createdAt) 수행자 대조, INDEX(workspaceId,projectId,endedAt) 프로젝트별 조사, BOUND의 executeBefore와 APPLIED/CLOSED의 replayUntil별 부분 인덱스로 정리 대상을 찾는다. 원장은 최소 변경·보안 근거다. 생성 활동은 Project의 당시 값, 권한 추가는 D02의 DIRECT·M/W 판본에 남는다. 별도 필수 감사 보존이 결정되면 같은 T에서 보존용 증거를 분리한 뒤 단기 결과를 파기한다. 결과 보관을 무기한 감사 정책으로 간주하지 않는다.

| 현재 → 다음 | 승인·변경·실패 후 상태 |
| --- | --- |
| 없음 → BOUND 결합 | 권한·대상 확인 후 T1 입력·실행 지문과 기한 저장. endedAt·retiredAt 없음. 유일 충돌은 원 키 재판정. T1 미확정은 업무 변경 없음 |
| BOUND → APPLIED 적용 | 같은 주체·문맥, 잠금 뒤 DB 실제 시각 < executeBefore에서 최종 조건부 갱신. 업무와 결과·endedAt을 T2에 함께 기록, 실행 지문 제거. 재시도는 확정값만 |
| BOUND → CLOSED 미적용 종료 | 기한 도달 또는 최종 업무 충돌로 미적용 입증 시 endedAt 기록, 실행 지문 제거. 비교 실패·일시 장애·사용자 화면 취소만으로 닫지 않는다 |
| APPLIED 또는 CLOSED → RETIRED 비교·결과 폐기 | replayUntil 이상, 의도 잠금 후 상태 재확인·파기·retiredAt 기록. 종결 후에만 가능. 보존 중인 종료 결과는 재실행 금지 |
| 상태 유지 | 종료 시간은 createdAt 이상, 적용은 executeBefore 미만. retiredAt은 endedAt과 replayUntil 이상. rollback이면 직전 commit 유지. 지연 BOUND는 기한 후 독립 종료부터 하고 절대 재활성화하지 않는다 |

만료한 키는 보존 행 유무와 무관하게 재사용을 허용하면 안 된다. PK 차단 행도 개인 연계 정보다. 기한·키 교체·연계정보 파기와 차단 행 제거 이후 구 키를 거절할 대안은 Q-005·026의 전환 조건이다. 종료되기 전인 BOUND가 정리 지연으로 남아도 상한은 효력이 있다.

<a id="atomic"></a>
## 3. 읽기·공동 확정과 경합

[공통 C06](../API-SPEC/COMMON.md#atomicity)과 [소속 잠금 순서](WORKSPACE_TEAM.md)를 따른다. 조정자는 Projects application. TransactionManager의 동일 TransactionContext를 저장·조회·Workspace 참여 port에 넘긴다. context 없는 대체 저장·독립 commit은 금지한다.

1. **R**. 01/02는 같은 read-only REPEATABLE READ snapshot에서 권한·원본·고객명·보드·연결·사전·건수를 조합한다. ID별 일괄 조회 후 매핑한다. 다대다 join 증폭과 N+1을 피한다. 첫 R 종료 후 쓰기 없이 행 잠금이 가능한 별도 짧은 READ COMMITTED T(READ ONLY를 설정하지 않음)에서 아래 공유 잠금으로 계정·W/M·접근 판본·해당 J와 실제 기기·세션·세대·만료·표시 허용 범위를 다시 읽는다. 권한 관련 변경이면 첫 결과를 버린다. 내 현재 M 판본과 권한이 계속 유효한 경우에만 새 R과 최종 확인을 한 번 반복한다. 같은 M의 낡은 판본·재변경은 409, 권한 상실은 403/은닉 404다. 업무값은 첫 R 시점이다. 이미 전달한 응답은 다음 접근에서 갱신한다. 결과 R은 아래 최종 권한 확인용 최신 T만 사용하고 마지막 문장에서 원장·기한·문맥을 다시 읽는다. 데이터 변경·키 점유 없음. 허용 집합을 정한 뒤 전체 결과를 조립한다. 회수와 별개인 단순 값 변경은 snapshot 기준이다. 최종 확인 뒤 응답 전 취소까지 막는다고 가정하지 않는다. 결과는 동일 시점의 확정본만 읽는다. 잠금 없는 명령 행을 여러 문장으로 나눠 판정하지 않는다. 권한 잠금 전 예비 조회와 마지막 문장의 동작·대상·경로가 달라지면 원장 내용을 내보내지 않고 필요한 잠금 집합으로 처음부터 다시 확인한다. T1 미commit은 미관측, T2 미commit은 직전 BOUND가 보일 수 있다.
2. **T1과 T2**. 각각 READ COMMITTED. 5-8과 같은 의도 PK 잠금 규약을 사용한다. 05 이름 입력·06 개명은 별도 구분자의 (W,목적 nameKey) 잠금도 포함한다. transaction advisory lock 중복 제거·공통 잠금 키순 확보 → User·자격·관련 표시 원본 → W → M·사람 Actor → 필요한 초대 → ProjectBoard → Project → WorkspaceMemberProject → ProjectTag → 연결 → 회사 설정 → Client → 후속 업무·파일 → 기기·세션 → 명령 행·필수 이력 순으로 필요한 것만 잠근다. 그룹 내 UUID 바이트순, 복합 키는 열 순서다. 결합 전 키도 같은 잠금과 PK로 보호하며 잠금 해시 충돌 시 전체 PK를 비교한다. 앞 그룹 ID 집합이 선조회와 다르면 역순 추가 대신 rollback 후 재획득한다. 초기 Owner·수행자 중복은 합쳐 처음부터 필요한 가장 강한 잠금을 쓴다.
3. 대상 원본을 바꾸면 배타, 검사만 하면 공유다. 03의 T2 참여 추가 및 5-4의 접근 변경은 W 배타, 나머지는 같은 W 공유다. 03의 T2는 대상 Owner M도 배타다. 결합만 하는 T1·읽기·확정 결과 확인에서는 권한·FK 확인 행에 공유 잠금만 잡는다. 이하 변경 잠금은 T2의 새 실행에만 적용한다. 04 이동은 보드와 이동·밀림 대상 행을 배타, 다른 수정은 해당 프로젝트만 배타(06은 프로젝트 공유). 05·06은 사전 쓰기 대상에 변경 잠금, 04 해제는 사전 공유. 05 이름 조회는 잠금 대기 후 새 문장에서 nameKey·ID를 다시 대조한다. 개명으로 대상 집합이 바뀌면 T를 취소하고 다시 찾는다. 없는 이름은 UNIQUE가 최종 직렬화한다. 여러 명령에서 같은 행을 안전하게 잠그려면 확인용 공유 잠금부터 잡아 승격하지 않는다. 신규 카드의 FK 부모는 미리 정한 순서로 전부 확보한 뒤 INSERT한다. 없는 자식에 SELECT만 하지 않는다. 이동 시 보드 잠금 뒤 위치와 구간을 다시 읽고 잠글 행을 ID순으로 확보한다. 아래 두 집합 갱신은 잠근 전체 구간에서만 수행한다. 이름의 최초 경쟁은 동일 규격의 목적 이름 잠금과 UNIQUE로 막고, 기존 ID 선택은 정의 자체를 잠그고 판본을 본다. 시작 이전의 키 결합 유무가 바뀌면 해당 버전·잠금 집합으로 다시 시작한다. 암묵적인 FK 부모 키 잠금 때문에 역순이 되지 않게 새 부모를 제외한 참조 키는 먼저 확보한다.
4. **결합·복구 판정**. T1·T2 모두 의도 잠금 뒤 원장 일반 읽기 → 현재 인증·공간·같은 M/Actor·기능과 원 대상 조회권 확인 → 최종 원장 재확인 → 결과 보존 기한 경과 410 → 기존 입력 불일치 409 → APPLIED 원 결과, CLOSED 거절 → BOUND만 원 실행 세대·기한·전제 재검사. 신규 키는 T1에서 유효한 하위 대상과 입력을 묶고 독립 commit한다. T1과 T2 사이에는 잠금을 놓는다. 실행 전 T2가 다시 직렬화하며 다른 실행자가 먼저 확정했으면 그 결과가 우선이다. 현재 동작 권한(제안 경유 생성은 O, 사전 변경은 공간 범위 포함)과 원본 조회권은 재생에도 필요하다. 이미 해제한 연결·이동 전 위치·이전 판본을 재생 조건으로 요구하지 않는다. 재로그인 후 동일한 현재 M은 결과만 볼 수 있고 새 M으로는 이전 키를 조회·재개할 수 없다. 결과 GET의 CREATE는 보존 중인 creationEntry로 제안 O를 검사한다. RETIRED는 경로·기능·동일 주체·명령군만 확인한 후 어떤 대상도 반환하지 않는다. T1 미관측 상태에서 지문과 결합할 수 없는 요청은 입력/권한 오류로 끝내며 업무를 실행하지 않는다. 결과 확인에서 보존 기한이 지난 미정리 행은 RETIRED와 같은 노출 범위를 쓴다. 원장 검토 전에는 공통 형식·현재 문맥만 검사한다. 이전 규격의 요청을 최신 DTO로 먼저 변환·거절하지 않는다. W와 Actor의 FK만으로 수행자 일치를 증명할 수 없어 각 T에서 현재 M에 귀속된 유일한 사람 Actor와 원 actorId를 대조한다. 없거나 중복이면 실행·노출을 닫는다. 이동은 전체 순서, 05·06은 공간 사전, 해제는 현재 P 편집 범위를 다시 검사한다. 처음부터 없는 대상의 FK를 만들거나 해제 이전 관계를 복구하지 않는다.
5. 모든 변경은 잠금 대기 뒤 새 문장으로 실제 시각·현재 계정·공간·역할·모든 관계·판본·기기·세션 유효성을 검사한다. 03의 자체 판본 증가는 변경 전 M/W로 승인하고 정확한 변경 후 값까지 검증한다. 마지막 기한·자격·BOUND 조건부 확정이 0행이면 **전체 T2**를 취소한다. 정지·세대 교체·로그아웃·삭제 요청에 의한 해당 세션 회수·소속 회수가 먼저면 이전 자격으로 확정할 수 없다. 저장이 먼저면 이후 접근만 차단한다. refresh 회전은 같은 로그인 세대인지 구분한다. 만료·기한 기준은 최종 조건문 시점이며 응답 도착 시각이 아니다. 기대 판본은 변경 직전 조건에, 마지막 문장에서는 이 T에서 증가시킨 판본과 변경 후 관계에 대조한다. 해제한 연결의 부재와 새 DIRECT 존재까지 포함한다. CREATE에서 현재 요청자와 최초 참여자가 다르면 참여자 M만 +1이고 요청자의 M은 불변이다. 요청자가 새 P까지 볼 수 있는 생성 범위를 독립적으로 검증할 수 없으면 생성 전에 거절한다. 본인의 DIRECT로 M이 증가하는 경우에도 실행 지문 대조는 변경 전 값으로 한 번, 마지막 검사는 예상한 변경 후 값으로 한다. 동일 M의 최신 헤더로 결과만 읽을 때에는 과거 실행 지문을 요구하지 않는다.
6. 확정 전 업무 충돌이면 변경 없이 종료만 commit한다. 중간 SQL 실패는 T2 전체 rollback을 확인하고 새 T에서 같은 순서로 원 키·권한·세대와 BOUND를 재확인해 미적용이 입증된 최종 충돌만 CLOSED로 바꾼다. 최초에는 구체적 충돌을 반환한다. 동시 APPLIED 우선, 늦은 실행자·불일치 입력은 원 결합을 닫지 않는다. 교착·직렬화 중단 또는 재사용 가능한 동명 경합은 rollback이 입증된 순수 DB T만 원 키로 최대 한 번 재시도 후보. 일시 장애는 BOUND 유지, commit 불명은 새 연결에서 결과부터 확인한다. 절대 키를 자동 교체하지 않는다. 응답은 commit 뒤에만 보낸다. 장기 BOUND 정리는 같은 의도 잠금 → 원장 행 순으로 기한과 상태만 다시 확인해 미적용 종료한다. 이미 선점된 T2를 추월할 수 없고, 종료·파기 작업이 뒤늦게 업무 잠금을 잡지 않는다. 실행 마감만 넘긴 BOUND의 변경 재요청은 미종료 중 409 STATE_CONFLICT, 정리 확정 후 409 COMMAND_CLOSED다. 결과 상한 도달은 정리 전이어도 410이다. 실행 지문을 잃은 요청자의 임의 종료는 허용하지 않는다.

### 각 명령이 바꾸는 행과 불변식

| 시작 → 행동 | 한 T2의 조건·결과 | 경합·실패 시 보존 |
| --- | --- | --- |
| 없음 → 03 | 고객·생성 권한·초기 Owner 재검사 → 보드 준비 → 마지막 위치에 Project(판본 0) → DIRECT 1건 → Owner M·W.accessRevision 각각 +1, 보드 +1, 결과. GLOBAL/CLIENT는 새 문의, COLUMN만 요청 단계 | 어느 한 단계 실패도 전부 취소. CLIENT-03과 기존 가입·소속은 유지. 다른 키의 동일 제목은 새 업무. 동시 최초 생성은 W 직렬화, 바뀐 M은 재확인 |
| 현재 → 04 rename / 07 | expectedRevision 일치 시 이름만 / 이름을 포함한 설정 전부 교체. 목과 같이 동일 값 명시 저장도 대상 revision +1. 누락 설정을 기본값으로 재생성하지 않음 | 먼저 확정한 헤더·조건·이동·연결 변경이 다음 낡은 저장을 거절. 설정 독립 판본을 두고 같은 이름을 덮지 않음 |
| 다섯 단계 각각 → 04 move | 같은 열 포함 모든 5×5 허용. 대상 revision과 보드 기대 판본 모두 검사. 아래 순서 변경과 대상·보드 각각 +1. 같은 자리의 유효한 명령도 동일 | 다른 카드의 이동·생성 후 낡은 기준이면 409. 위치만 밀린 카드의 내용 판본은 그대로. 다른 문서 상태 변경 없음 |
| 없음/연결 → 05 | 기대 프로젝트 판본, ID 선택 시 기대 정의 판본도 검사. 이름이면 사전 일치 행을 잠금 후 재비교, 없으면 생성 0. 연결이 없을 때만 INSERT·프로젝트 +1 | 동명 동시 생성은 충돌 rollback 뒤 최신 원명으로 재판정. 이미 연결은 그대로 성공, 판본 증가 없음. 연결 실패면 새 정의도 남지 않음 |
| 연결 → 04 unlink-tag | 현재 프로젝트·연결·정의 판본 일치 시 해당 한 쌍만 제거, 프로젝트 +1 | 먼저 해제한 다른 의도·개명 후 낡은 표시는 409. 과거 성공 재생으로 재연결을 삭제하지 않음 |
| 연결 → 06 | 프로젝트 판본·현재 연결·정의 판본을 확인하고 사전 이름과 key만 변경. 같은 이름 저장도 정의 +1, 프로젝트 판본 불변 | 다른 프로젝트 경유 동시 개명은 한 건만 성공. 다른 ID의 같은 이름과 병합 금지. 연결 제거가 먼저면 해당 경로 개명 불가 |

**순서 예시**. 위치 0..n−1의 전체 배열에서 이동자를 빼고 같은 공간·허용·목표 단계의 beforeId 직전으로 넣는다. null이면 남은 목표 단계의 마지막 바로 뒤, 비었으면 전체 끝이다. 이동 전 `[A(신규), X(진행), B(신규), C(검토)]`에서 A를 신규 끝으로 보내면 `[X,B,A,C]`다. 필터로 B가 숨겨져도 같다. 다른 카드 상호 순서는 유지한다. 기준 없는 자기 참조, 잘못된 열, 누락된 기준은 거절한다. 비인가 카드를 위치 단서로 쓰지 않는다. 전체 순서 편집은 현재 전체 J가 검증된 N만 가능하며 일부 범위만 증명된 경우 순서 변경을 닫는다(Q-003). 협업 화면은 읽기만 한다.

**실제 갱신안**. 같은 W의 03·move만 보드 변경을 직렬화한다. 03은 부모 준비 뒤 count와 양 끝을 확인해 n에 추가한다. 빈 보드는 n=0, min/max는 NULL이다. 아래 연속성 전제 위반 시 03과 move 모두 변경을 중단하고 내부 무결성 오류로 기록한다. move는 보드 잠금 뒤 새 문장에서 n·최솟값·최댓값과 대상 i·기준 위치를 읽는다. n>0에서 유일·비음수·min=0·max=n−1이면 빈 위치가 없다. 기준의 원래 위치가 b면 제거 후 위치는 b−1(i<b), 그 외 b다. null은 이동자를 뺀 마지막 목표 카드의 제거 후 위치+1, 없으면 n−1이다. 이 삽입 위치 j는 0..n−1이다. 같은 자리도 단계·대상 판본·보드 판본은 위 규칙대로 바꾼다.

- i≠j이면 [min(i,j),max(i,j)]의 k=|i−j|+1행을 ID순으로 잠가 재확인한다. 첫 집합 UPDATE에서 **구간 전체**를 `position+n`으로 올린다. n..2n−1은 비어 있고 원래 위치와 겹치지 않는다. 두 번째는 이 W의 해당 임시 구간만 대상으로 p=임시값−n에서 이동자(i)는 j, 나머지는 i<j일 때 p−1, i>j일 때 p+1로 복원한다. 원래 구간이 비었고 각 결과도 달라 즉시 UNIQUE 검사 순서와 무관하다. 예에서 n=4, i=0, j=2이면 0,1,2 → 4,5,6 → 2,0,1이다. bigint 연산 전 범위 확인, 음수·제약 해제·행별 왕복 불필요.
- 단계·revision·updatedAt은 이동자만 최종 갱신한다. 밀린 행의 내용 시각을 자동 변경하지 않는 명시 SQL과 영향 행 수 검사가 필요하다. i=j는 임시 단계 없이 대상 한 건만 갱신한다. 대상 조건·해당 분기의 갱신 수·보드 1건·최종 연속성과 임시 영역 부재 중 하나라도 실패하면 T2 전체 rollback. 중간 위치는 외부 응답과 이력에 남기지 않는다.
- 열별 위치만으로는 고객 탭·선택지의 전역 순서를 복구할 수 없다. 전체 검산은 최대 O(n) 읽기, i≠j 구간은 2k행 쓰기·인덱스 변경과 k개 행 잠금이 남는다. 왕복 횟수 감소가 처리량 보장은 아니다. Q-026에서 전체 R 크기, 양 끝 이동·행 대기·W 회수 지연·WAL 비용을 검증하고 한계 초과 시 순서 표현과 전체 수신 계약을 함께 재검토한다. 중간 commit으로 구간을 나누지 않는다.

성공한 T2는 업무 변경과 APPLIED, 필수 보안 이력을 함께 확정한다. 이미 연결된 태그처럼 값이 그대로면 결과만 기록한다. 명령 결과의 내부 효과와 공개 동작 코드는 같은 enum 값을 사용한다. 외부 E·별도 발송·worker·처리권 없음. outbox 불필요. 잠금 소멸 후에는 원장과 실제 commit을 대조한다. 후속 파일·발송·청구의 외부 효과는 소유 모듈의 별도 기록 대상이며 이 명령 재생으로 실행하지 않는다.

<a id="ports"></a>
## 4. 공개 port와 후속 업무 경계

NestJS 단일 modular monolith 안에서 presentation(controller·DTO·mapper) → application(명령/조회별 인가·트랜잭션) → domain(단계·이름·금액·순서 불변식)으로 분리한다. infrastructure가 공개 계약을 구현하고 DI 조립점에서 연결한다. domain은 Nest 의존 없음, application은 최소 DI 외에 HTTP·Prisma·Supabase·구체 logger를 노출하지 않는다. 아래 조정자는 소유 모듈의 공개 application/query port만 쓰며 repository·내부 서비스 공유, 서로의 상위 use case 호출을 금지한다. 상호 참조가 필요한 곳은 의존 없는 조회/쓰기 제공 모듈을 분리한다.

| 호출자 → 제공자 | 입력 → 출력·거절 및 이후 재확인 |
| --- | --- |
| Projects → Auth 현재 자격, Workspace 접근·초기 참여, Profile 표시 | W·본인·M 판본·동작·대상 집합·T → 유효 주체/사람 Actor, 범위·접근 판본, 단일 활성 Owner·표시 이름. 03만 W/M 변경 잠금과 새 P를 전달해 DIRECT와 변경 후 판본을 확정. Workspace의 참여 쓰기 port는 해당 T의 새 원본을 확인하고 Projects 명령을 역호출하지 않음 |
| Workspace·업무 조정자 → Projects의 ProjectScope | W·검증한 접근 범위/허용 목적·요청 ID 집합·필요시 clientId·R/T → 같은 공간의 실재·참여 가능 여부와 허용 ID·표시명·고객 일치 결과. TEAM-02의 전 선택, 수락, 작업 배정과 시간 저장은 하나라도 불일치하면 거절. 이 port는 Workspace를 다시 호출하지 않고 호출자가 권한 교차·소속 확정을 담당 |
| Projects → Clients의 ClientReferenceQuery | W·허용 목적·고객 ID 집합·R/T → 실재 ID와 필요한 displayName. 제한 프로젝트에서는 승인된 고객명만. 고객 직접 탭은 별도 N·고객 확인. 담당자·표시 이메일을 활동 작성자 이름으로 대체하지 않음 |
| 5-10/11 작업·댓글·템플릿, 5-12 시간 → ProjectScope와 Workspace 후보 | 부모 P·작업·팀 행·기록 목적 → 각 J와 현재 후보 확인, 본인/대리 검사. 기록 표시용 현재 참여자와 신규 배정 후보는 서로 대체하지 않는다. 작업과 하위 작업을 같은 P에 한정. 템플릿은 P 판본과 J를 제공하고 적용 시 같은 context에서 공유 잠금·재대조한다. 복사 자체로 P 판본을 올리지 않는다. [5-11 적용 비교](TASK.md#db-5-11)를 위해 PROJECT-03~07의 새 확정만 같은 T2 마지막 CAS 직전에 [Workspace 변경 순번](TASK.md#apply-generation)을 올린다. 동일값 성공을 포함하되 재생은 제외한다. 자체 원본 판본 규칙을 바꾸지 않고 다른 P·태그 목록은 제공하지 않는다. 기존 기록의 과거 M·Actor와 현재 배정 가능 권한 분리. 타이머에 필요한 최초 요율만 허용 목적에 제공. 작업·시간 원본/합계는 각 모듈 소유 |
| 5-5 자산과 후속 업무 → 부모 접근 port | 링크·원부모·P·W·세션 → 실제 바이트 직전에도 새 인가. 템플릿 첨부 복사, 문서 snapshot, 공개 링크와 내부 응답은 [자산 원칙](ASSET.md). D04에 파일·공유 CRUD 없음 |
| 5-14/16/17/19/21/25/26 문서·입금·폼·비용 조정자 → ProjectScope | W·목적·P·선택 고객·T → 현재 조합과 허용 표시. 후속 대상과 모든 하위 ID를 같은 T에서 원본과 재대조. 고객/프로젝트 선저장은 별도 T. 참조 표시명은 최신, 문서·서비스·발송·공유·장부에 고정한 당사자·단가·화폐·브랜드·항목·수신자는 각 소유 시점값 유지. 원본 개명이나 단계 이동으로 소급 재산정하지 않음. [비용](EXPENSE.md#expense)은 선택 P에서 고정 귀속 고객을 파생한다. 일괄 처리 후 P가 남아도 개인은 프로젝트 합계에서 제외 |
| 5-29 검색·대시보드·활동 → 프로젝트 표시 query | 현재 W/M·허용 검색/기간·R → 접근 가능한 ID·표시·일자·N의 단계·허용 생성 활동만. 초대 J의 검색·최근은 제한 directory의 고객 표시명만 관계명으로 허용하고 고객 ID·단계나 문서 검색권을 넘기지 않음. 원본별 권한 교차 후 집계. 대시보드/연결 패널이 원본 query를 조합하고 Projects가 상위 집계 명령을 호출하지 않음 |

[5-1 공통](COMMON.md)의 언어·시간·보존 원칙과 5-2 로그인 세대, 5-3 제한 자격/삭제 요청을 적용한다. 5-6 회사 통화, 5-7 프로필·표시 이름은 프로젝트 단가나 생성 당시 이름을 갱신하지 않는다. 원 계정·M 회수로 고객·프로젝트·접근 이력·태그·시간·문서를 지우지 않는다. 회수된 관계는 종료 시각을 남기고 재가입은 새 M·Actor·새 접근 근거다. 이전 M의 명령 재생, 과거 DIRECT 자동 승계, Actor snapshot을 이용한 현재 개인정보 복원은 금지한다.

<a id="migration"></a>
## 5. 전환·복구와 한글 설명

1. [현재 기반](../../EXISTING_BACKEND.md#projects-5-9)과 실제 이행 대상의 차이를 후속 확인한다. Prisma의 DATABASE_URL(실행 연결)·DIRECT_URL(직접 연결) 대상과 적용 이력을 확인하되 비밀값은 기록하지 않는다. 기존 Workspace·User 삭제 → WorkspaceMember → Actor·TeamMember 등 CASCADE와 기존 업무 FK를 끝까지 조사한다. 새 RESTRICT가 과거 연쇄 삭제를 중단시키므로 기존 삭제 경로부터 보호한다. 검증한 보존·익명화·복원 정책 없이는 물리 삭제하지 않는다. 정리 순서는 이력·연결·하위 참조를 조사하고 보존 처리 후 자식부터다. 이 제약으로 영구 보존 기간을 확정하지 않는다.
2. 적용 migration, UUID와 (id,W) 유일성, 구 자료의 공간·고객·실제 Owner·Actor·날짜·통화·태그 정규형·순서·과거 참조·누락과 중복을 조사한다. TeamType.PROJECT, 범용 Record, 목 프로젝트·표본 시간/활동을 자동 변환하지 않는다. 입증된 이관 건만 원본↔영속 ID 대응과 업무 사실·생성 당시 이름/시각을 보존한다. 증거 없는 값에 현재 기본값을 일괄 보충하지 말고 그 자료 이행을 격리한다.
3. 기존 동일 자료의 비호환 쓰기를 보정 전부터 막는다. 5-4 W/M/Actor와 5-8 고객 키 검증 → Board·Project와 사전의 PK 및 참조 대상 비부분 UNIQUE 생성 → 부모 적재·검증 → 연결·명령·D02 접근 관계 적재 → 모든 FK/UNIQUE/CHECK와 부분 인덱스 검증 → W별 권한/순서/태그/금액·건수·참조 비교 → 읽기 전환 → 단일 쓰기 전환. D02는 부모 준비 전 프로젝트 관계를 쓰지 않는다. 프로젝트 팀 없이 먼저 카드만 공개하지 않는다.
4. 검증 전 실패는 원자료와 진단 근거를 보존하고 격리본만 제외한 뒤 기존 원본·소비자 유지. 첫 신규 확정 뒤에는 구형 쓰기 복귀를 차단한다. 변경 중지 후 같은 기준점의 권한·자료·원장·연결을 함께 복원/대사하고 이후 확정분 보전 및 재개 전 무결성 확인이 필요하다. 이전 백업으로 폐기한 키·회수 권한을 살리지 않는다. Q-005·026 검증 전 운영 전환 보류.
5. 위 표와 전이·제약·참조·인덱스 이유를 한글로 Prisma `/// 기능 : ...` 및 migration `COMMENT ON TABLE`·`COMMENT ON COLUMN`과 일치시킨다. 구현 때 enum·관계·기본값·NULL·단위, 별도 SQL과 실제 카탈로그/설명·제약을 왕복 확인한다. 이번에는 설계와 정적 검토만 수행했다.

### 2차 보완 · 생성의 자기 판본 변경과 이동

- 복합 FK는 같은 W의 **다른 고객으로 교체**하는 UPDATE를 막지 못한다. Project의 UPDATE 전 OLD와 NEW의 (id,W,clientId,생성자,생성시각,생성 문맥)가 IS DISTINCT FROM이면 거절한다. 태그·설정·구간 이동을 포함한 모든 경로가 적용 대상이다. 기존 귀속 정정은 이행 동결·연결 업무 전체 대조 전 금지다.
- 03의 T2는 잠근 실행자와 실제 초기 참여 Owner를 구별한다. 신규 P 1개·그 P의 DIRECT 정확한 1쌍·보드와 W 및 참여 M의 이전→다음 판·명령 결과와 필수 이력을 [공동 대조](COMMON.md#work-commit)한다. M7/W12에서 본인이 참여하면 M8/W13, 다른 Owner가 참여하면 실행자 M7 유지·참여 M만 +1·W13이다. 원 세대·기대 M 검사는 변경 전, 최종 검사는 이번 RETURNING이 입증한 자체 증가만 반영한다. 기존 활성·권한과 동일인 확인은 생략하지 않는다. 나중에 DIRECT가 회수돼도 생성 당시 증거는 남긴다. 5-4의 [접근 사건](WORKSPACE_TEAM.md#access-events)에 directProjectId·대상 M·처리 M·결과 M/W 판을 한 번 기록한다. ProjectCommand에는 같은 판 이력을 복제하지 않는다. 사건 대조 실패도 03 전체 rollback이다.
- 04 이동의 i≠j는 첫 UPDATE와 두 번째 UPDATE의 (id,위치) 양방향 대조가 각각 k다. 일시 위치는 중간 상태이며 단일 행 판 검사가 무조건 +1을 요구하면 밀림 행까지 거절한다. i=j는 중간 UPDATE 없이 (대상 ID,유지 위치,최종 단계,판)을 1회 대조한다. 같은 단계·위치의 명시 이동도 대상과 보드만 +1, 밀림 행은 위치 외 불변이다. 04 해제·05 연결·06 개명은 정의와 링크를 구별한다. 05가 이미 연결된 경우도 새 성공이면 TASK의 W 적용 비교 순번은 +1, P와 링크 변화는 0이다. 07은 제목을 포함한 기대 판 전부를 확인한다. 최종 순번 행을 잡은 뒤 FK 검사로 앞 순서 행을 새로 잠그지 않는다.
