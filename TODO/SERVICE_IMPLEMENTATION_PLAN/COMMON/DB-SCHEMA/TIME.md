# TIME · 시간 기록·타이머 저장·보고

2026-12-26 KST · **5-12 별도 검토·보완 완료** · draft · [작업 단위](../../DETAILED_DESIGN_PLAN.md#unit-5-12) · [TIME 01·02](../API-SPEC/TIME_API.md#time-wire) · [작성 근거](../../EXECUTION_PLAN.md#stage5-12-draft-20261226) · [차단 조건](../../OPEN_QUESTIONS.md#time-5-12) · [별도 검토](../../EXECUTION_PLAN.md#stage5-12-review-20261226)

<a id="time-ownership"></a>
## 1. D06의 원본과 소유권

[DB01~08](COMMON.md#identity)과 [D06](../../DATA_RELATIONSHIPS.md#objects)에 따른 신규 후보 2개다. 기존 BE에 전용 모델·시간 controller는 없다. Project.timeEntries는 현재 FE의 동일 문서 내 원본이다. 한 프로젝트에서 보던 행을 전역·작업·보고가 같은 ID로 다시 읽는다.

| 대상 | 소유·판단 | 계약과 경계 |
| --- | --- | --- |
| TimeEntry | TimeTracking의 저장 시간 원본. 수동/타이머 공용, append 전용 | 02 최초 저장 → 01과 청구 원본 조회. 수행자·입력자 구분, 원시 초·요율·금액·업무일·선택 작업 당시 이름을 고정한다 |
| TimeSaveCommand | TimeTracking의 한 의도 결합·적용 증거와 재실행 차단 | 업무 생성 전부터 존재하고 기한·파기·조회권이 시간과 다르다. TaskCommand에는 작업 필수 분기·여러 동작·작업 정리 결과가 있고 작업 없는 시간도 있다. 5-6~11의 규칙을 재사용하고 원장은 분리한다 |
| 실행·보고·과거 요약 | 기기 실행은 [FE](../API-SPEC/TIME_API.md#time-fe), 보고는 인가한 원본의 투영 | 시작·tick·pause·편집·폐기 행, 합계 캐시, 보고별 복제나 청구 시점값 테이블을 추가하지 않는다. recordedOverview는 5절의 목 자료다 |
| 소비하는 선행 객체 | [Auth](AUTH.md) → [Workspace](WORKSPACE_TEAM.md#access)의 W·현재 소속 M·사람 Actor → [Project](PROJECT.md#dictionary) P와 접근 관계 → [Task](TASK.md#task-schema) | 각 공개 port가 판정한다. [공간 변경 순번](TASK.md#apply-generation)은 Workspace 소유 그대로다. 시간에서 같은 원본을 다시 소유하지 않는다 |

기호 W=workspaceId, P=projectId. Prisma 모델명·필드명이 PostgreSQL의 인용 테이블명·컬럼명이다. 표 제목과 의미 열은 한글 주석 초안이다. `?`만 NULL 허용·기본 NULL, 나머지는 NOT NULL이며 별도 표시가 없으면 기본값 없이 서버가 넣는다. ID=String @db.Uuid / uuid, 문=String / text, 참=Boolean / boolean, 수=Int / integer, 긴수=BigInt / bigint, 일=DateTime @db.Date / date, 시=DateTime @db.Timestamptz(3) / timestamptz(3), 지문=String @db.VarChar(64) / varchar(64) 소문자 16진 64자리 CHECK. enum은 같은 이름의 Prisma·PG 열거형. 모든 신규 FK는 ON DELETE·ON UPDATE 모두 RESTRICT다. 서버가 잠금 후 DB 실제 시각을 ms로 고정하며 사건은 UTC ISO로 보낸다. 사용자 입력 현지 시각은 없다.

<a id="time-entry"></a>
## 2. TimeEntry · 수행 시간을 하나의 프로젝트에 확정한 불변 기록

| 열 | 타입·기본 | 한국어 의미·입력 근거 |
| --- | --- | --- |
| id | ID PK, DB gen_random_uuid() | 영속 시간 ID. FE 방문·timerRunId·제출 키와 독립 |
| workspaceId, projectId | ID, ID | 원 공간과 소속 프로젝트. 고객은 P.clientId로 확인하며 별도 고객 ID를 받지 않는다 |
| memberId | ID | 수행 당시의 가입 소속. 수동은 검증한 선택, 타이머는 현재 요청 M. 과거 회수 후에도 같은 ID |
| enteredByActorId | ID? | 실제 입력한 사람 Actor. live 필수. 이행 원본에 입력자가 없을 때만 NULL. 수행 M을 임의로 입력자로 만들지 않는다 |
| taskId, taskName | ID?, 문? | 선택한 작업과 확정 당시 잠근 제목. 미선택이면 둘 다 NULL. 현재 제목·활성 여부는 조회할 때만 판정 |
| day, seconds | 일, 긴수 | 사용자 선택 업무일, 확정한 양의 정수초. 시각으로 역산하지 않는다 |
| rateMinor, amountMinor | 수?, 긴수? | 한 시간당 USD 센트와 기록별 반올림 센트. 요율 공란이면 둘 다 NULL, 명시 0이면 둘 다 0 |
| currency | TimeCurrency 기본 USD | USD=미국 달러, 1달러 100센트. 현재 시간 계약 유일 통화. 회사·사용자 통화 변경으로 바꾸지 않는다 |
| note | 문 | 메모 원문. 빈 문자열 허용, 최대 4000 UTF-16 단위. 미제출을 빈 값으로 변환하지 않는다 |
| source | TimeSource? | MANUAL=직접 합산, TIMER=멈춘 실행 저장. 원자료에 출처가 없을 때만 NULL |
| timerRunHash | 지문? | 현재 TIMER의 실행 식별 지문. 같은 실행을 다른 의도로 재저장하지 못하게 한다. 수동·과거 이행은 NULL |
| billable, billingStatus | 참 기본 true, TimeBillingStatus 기본 UNBILLED | 청구 대상 여부와 원본 분류. UNBILLED=원본 미청구, BILLED=원본 청구됨. false면 분류 표시에서는 비청구 우선. 02에서는 두 기본값만 허용 |
| entryOrder | 긴수 UNIQUE, 전용 DB 시퀀스 | TimeEntryOrderSeq의 양수 nextval. 목록·동일 날짜·같은 P에서 추가 순서를 안정화한다. 노출·금액·시간 측정에 사용 금지 |
| imported, createdAt | 참 기본 false, 시 | 검증된 이전 자료의 이행 여부와 이 DB에 넣은 사건 시각. 이행 일시를 과거 수행/입력 시각으로 표시하지 않는다 |

**관계와 제약**

- W → Workspace.id, (P,W) → Project(id,workspaceId), (memberId,W) → WorkspaceMember(id,workspaceId), (enteredByActorId,W) → Actor(id,workspaceId), (taskId,P,W) → Task(id,projectId,workspaceId). 모두 기존 또는 선행 후보의 비부분 UNIQUE를 참조한다. 각 부모에서 시간 0..N, 시간에서 W·P·수행 M 각 1, 작업 0..1, 입력자 1(이행 예외). 선택 FK는 MATCH SIMPLE이며 P·W는 항상 필수다. 시점별 J, Actor.type·본인, 과거 소속 재사용 금지는 FK만으로 보장할 수 없어 4절에서 대조한다.
- CHECK는 분기 전체를 `IS TRUE`로 감싸고 각 NULL 조합을 명시한다. taskId·taskName은 둘 다 NULL 또는 둘 다 NOT NULL이고 제목은 비공란·1~200 UTF-16 단위다. 서버는 [Task 제목 원 규격](../API-SPEC/TASK_API.md#api-task-03)을 그대로 사용한다. DB는 text의 char_length로 제목 1~200·메모 0~4000의 외곽 범위만 보장한다. UTF-16·NUL·단독 surrogate·공백은 모든 쓰기/이행 adapter에서 재검사한다.
- imported=false이면 enteredByActorId·source 필수, billable=true, billingStatus=UNBILLED이며 TIMER에만 timerRunHash 필수다. imported=true이면 timerRunHash는 NULL, 출처·입력자는 근거가 있을 때만 넣는다. 구 기록에 없는 billable·billingStatus는 기존 FE 기본 해석을 입증한 자료에만 true·UNBILLED로 채운다. 청구서 존재로 역산하지 않는다. 이행도 청구 두 값은 명시 입력한다. 비청구인 과거 행의 원 분류는 보존하되 합계는 비청구로만 센다. DB 제약은 `(NOT imported AND enteredByActorId IS NOT NULL AND source IS NOT NULL AND billable AND billingStatus='UNBILLED' AND ((source='TIMER')=(timerRunHash IS NOT NULL))) OR (imported AND timerRunHash IS NULL)` 전체가 TRUE일 때만 허용한다. 이행 플래그를 요청 DTO나 일반 쓰기 권한으로 선택하지 못하게 한다.
- day는 1900-01-01~9999-12-31 양끝, seconds는 1~9007199254740991, MANUAL은 35999999 이하, entryOrder>0. `source IS DISTINCT FROM 'MANUAL' OR seconds <= 35999999`로 과거 NULL도 구별한다. rateMinor·amountMinor는 둘 다 NULL 또는 둘 다 NOT NULL이고 각각 0~999999999와 0~9007199254740991 범위. 명시 요율은 아래 계산과 일치해야 한다. DB 식은 곱하기 **전에** seconds를 numeric으로 올린다.
- UNIQUE(id,projectId,workspaceId)는 결과 FK용이다. UNIQUE(workspaceId,enteredByActorId,timerRunHash) WHERE timerRunHash IS NOT NULL은 실행당 한 저장의 최종 방어다. 기기 입력이 같은 업무임을 증명하지는 못한다. 프로젝트별 append 정렬용 (W,P,entryOrder DESC), 기간 목록 (W,day DESC,P,entryOrder DESC), 작업 상세 (W,P,taskId,entryOrder DESC) WHERE taskId IS NOT NULL, 수행자·과거 참조 (W,memberId,day), 입력자 참조 (W,enteredByActorId)를 둔다. 대기의 청구 대상·미청구 부분 인덱스는 실제 분포와 실행계획을 본 뒤 결정한다. 보고마다 복제 인덱스를 만들지 않는다.
- TimeEntryOrderSeq는 bigint START 1 INCREMENT 1 CACHE 1 NO CYCLE, entryOrder 기본값으로 연결한다. 같은 P는 4절에서 직렬 배정하고, 이행은 기존 배열 역순으로 부여한다. 서로 다른 P 간 commit 순서를 주장하지 않는다. rollback 공백을 허용한다. DB 생성 값은 사용자에게 전달하지 않는다. 원본에 갱신·종료 시각이나 수정 판본은 없다. 시퀀스는 TimeTracking 소유로 열 기본 nextval과 소유 열을 연결한다. P 내의 원래 배열 순서를 잃는 날짜·UUID 정렬이나 MAX+1을 쓰지 않는다. 다른 P는 같은 시퀀스에서 번호만 발급받고 서로의 확정을 기다리지 않는다.

**계산 불변식**. FE의 manualSeconds, timerSeconds, projectRate, timeAmount를 [입력 계약](../API-SPEC/TIME_API.md#api-time-02)과 대조한다. 저장마다 `floor((seconds::numeric * rateMinor + 1800) / 3600)`의 정수 몫을 쓴다. 서버는 BigInt 정수 나눗셈, DB 제약은 `div(seconds::numeric * rateMinor + 1800,3600)`로 검산한다. 음수가 없으므로 정확한 half-up이다. 시간·금액의 JSON 정수는 안전 범위를 넘기 전에 거절한다. 35999999초×999999999센트의 중간 곱은 JS 안전 범위를 넘지만 결과 9999999712222센트는 저장된다. 1초×1800센트는 1센트, 두 행 합 2센트와 2초 한 행 1센트는 다르다. 7초·3600초×2000센트는 각각 4·2000센트, 합 3607초·2004센트다. 합계는 반올림한 각 행을 통화별로 더하고 미입력은 금액에서 빼되 초와 미입력 건수는 센다. 개별 안전값의 합도 넘칠 수 있어 합계는 DB numeric 또는 BigInt로 끝까지 보존하고 API의 십진 정수 문자열로 전송한다. 타이머에서 양수 요율의 허용 초 상한은 `min(9007199254740991, div(3600×(9007199254740991+1)−1801,rateMinor))`다. 요율 0·미입력은 초 상한만 적용한다. SUM 전에 숫자형을 올리고 빈 입력은 0을 명시한다. 곱셈 전 승격과 정확한 정수 몫으로 overflow와 경계 오차를 피한다.

<a id="time-command"></a>
## 3. TimeSaveCommand · 시간 저장 의도와 최소 확정 결과

| 열 | 타입·기본 | 한국어 의미·입력 근거 |
| --- | --- | --- |
| workspaceId, membershipId, actorId | ID, ID, ID | 요청 당시 공간, 입력자 소속, 그 소속의 유일한 사람 Actor. 수행 소속과 분리 |
| intentHash | 지문 | 고정 TIME-02 구분자와 무작위 의도 UUID 바이트의 SHA-256. PK(workspaceId,membershipId,intentHash). source와 P가 달라도 같은 키 공간 |
| source, state | TimeSource, TimeSaveState 기본 BOUND | 수동/타이머와 아래 처리 상태. 조회가 상태를 바꾸지 않는다 |
| bindingVersion, keyVersion, bindingHash | 수?, 수?, 지문? | 보존 중 사용한 양수 규격·서버 키 버전과 정규 입력 HMAC-SHA256. RETIRED만 셋 다 NULL |
| executionHash | 지문? | BOUND 전용. 별도 용도의 HMAC으로 PK·현재 User·사람 Actor·최초 M 판본·세션 ID·loginVersion 결합 |
| projectId, taskId, memberId | ID?, ID?, ID? | 원 프로젝트·선택 작업·확정 예정 수행 M. 재개 검사와 현재 결과 노출 인가용. RETIRED 전에 P·수행 M 필수 |
| timerRunHash | 지문? | TIMER의 BOUND에서만 고정 TIME-RUN 구분자와 기기 발급 실행 UUID 바이트의 SHA-256. 실행 중인 타이머 행이 아니다 |
| entryId | ID? | APPLIED에만 필수인 시간 ID. 기한 안의 201과 결과 GET은 해당 ID 한 건만 재현한다 |
| createdAt, executeBefore, replayUntil | 시, 시, 시 | T1 결합 시각과 배타적 실행·결과 마감. createdAt < executeBefore < replayUntil. 결정될 서버 기간 정책으로 결합 시 고정한다 |
| endedAt, retiredAt | 시?, 시? | 적용 또는 미적용을 종결한 시각, 결과·지문 파기 시각 |

- W·(membershipId,W)·(actorId,W)는 각각 Workspace·WorkspaceMember·Actor에, 수행자·P·작업은 2절과 같은 복합 키로 연결한다. (entryId,P,W) → TimeEntry(id,projectId,workspaceId), entryId 비NULL 부분 UNIQUE. 한 입력자에 여러 의도, 한 의도에 시간 0..1, 결과가 남은 동안 새 live 시간당 APPLIED 1개다. 구 자료나 결과 파기 뒤 원장 연결은 0개다. Actor의 동일 M·type과 실행 결과의 source·입력자·수행자·작업(둘 다 NULL 포함)·시점값은 T2로 검증한다. FK만으로 동일 요청 본문을 입증하지 않는다.
- INDEX(W,actorId), (W,P,taskId), (W,memberId)로 관련 이력·참조를 찾는다. UNIQUE(W,actorId,timerRunHash) WHERE timerRunHash IS NOT NULL로 같은 실행의 미확정 의도 하나만 허용한다. 기한 처리용 부분 인덱스 (executeBefore) WHERE state=BOUND, (replayUntil) WHERE state IN (APPLIED,CLOSED). 원장·시간 양쪽 고유키는 서로 다른 표의 경합을 막지 못하므로 4절의 공통 실행 잠금과 새 조회를 적용한다.
- 상태 CHECK는 아래 각 분기의 필수·금지 열을 `IS [NOT] NULL`로 명시하고 전체가 TRUE여야 한다. BOUND 외에 endedAt ≥ createdAt 필수, APPLIED는 endedAt < executeBefore, 시작과 마감 열 createdAt·executeBefore·replayUntil은 모든 상태에 남는다. RETIRED에만 retiredAt NOT NULL이고 endedAt과 replayUntil 이상이다. 다른 상태의 retiredAt과 BOUND의 endedAt은 NULL이다. TIMER의 수행 M은 보존 중 요청 M과 같다. taskId가 있으면 P 필수다. RETIRED에는 PK·actorId·source·state·시각만 남긴다. 보존 중 P·memberId·bindingHash·양수 두 버전 필수다. `(state='BOUND')=(executionHash IS NOT NULL)`, `(state='BOUND' AND source='TIMER')=(timerRunHash IS NOT NULL)`, `(state='APPLIED')=(entryId IS NOT NULL)`을 각각 강제한다. 파기 때 선택 FK의 일부 NULL에 기대지 않고 P·작업·수행·시간·세 지문(binding/execution/run)·두 버전 전부 NULL을 검사한다. actorId와 요청 M의 FK는 남는다. 상태를 되돌리는 UPDATE는 소유 port에서 허용하지 않는다.

| 현재 → 다음 | 주체·전제·변경 | 중단과 재시도 |
| --- | --- | --- |
| 없음 → BOUND(입력 결합) | 02 T1, 최신 인가·입력·관계·실행 중복 확인. 실행/입력 지문과 대상·기한만 먼저 commit. entryId·종료 시각 없음 | 실패 전부 rollback. 경합 패자는 승자의 행을 다시 읽는다. 미관측은 미적용 확증이 아니다 |
| BOUND → APPLIED(한 건 확정) | 02 T2, 같은 키·입력·실행 세대·대상, 기한 전. 시간 INSERT 후 entryId와 endedAt 기록, 실행 지문·실행 ID 지문을 원장에서 제거. 시간의 실행 지문이 중복 방지를 이어받는다 | T2 실패 시 BOUND와 기기 초안 보존. 원 응답 소실은 01 result로 판정 |
| BOUND → CLOSED(미적용 종결) | 원 실행자 또는 내부 마감자. 같은 잠금 아래 BOUND·무결한 미적용과 실행 기한 경과 또는 최종 작업 종료처럼 되돌릴 수 없는 거절을 입증한 때만 endedAt 기록, 실행·실행 ID 지문 제거. entryId 없음 | 일시 오류·기기 취소·다른 입력·계정 변경·timeout만으로 종결 금지. 새 시도는 명시한 새 의도 |
| APPLIED 또는 CLOSED → RETIRED(재사용 차단) | 내부 정리자가 같은 잠금으로 기한과 종결 재확인, 대상·결과·bindingHash·비교 버전 제거(두 실행 지문은 종결 때 이미 제거) 후 retiredAt 기록. 시간 원본 불변 | 정리 지연도 결과 수명 연장 없음. 재생·복구를 위한 활성화 금지. 다른 전이 없음 |

**결합과 복구**. 시간은 append이므로 업무 revision이 없다. 입력을 바꾸거나 권한이 달라진 뒤 같은 키로 다른 저장을 시작하지 않기 위해 T1을 분리한다. 기존 한 번의 저장 경로에 회전 토큰·외부 작업·처리권을 더하지 않는다.

- 비교 규격 v1은 정해진 순서의 UTF-8 JSON 배열을 공백 없이 직렬화한다. TIME-02, W, 요청 M, source, P, taskId 또는 null, 수행 M, day, 정수 seconds, rate 원 문자열 또는 null, 원문 note, 수동 true/타이머 null, 타이머 실행 UUID/수동 null. UUID는 소문자, 문자열은 JSON.stringify 이스케이프, 메모의 공백·개행·결합문자를 보존한다. 요율의 다른 표기도 다른 제출이다. FE는 재시도에 최초 wire를 고정한다. 서버가 조회한 이름·금액·변경 순번·요청 추적 ID는 입력이 아니다. 고정된 키별 지문과 버전별 비밀키 HMAC을 구별한다. 토큰·키 원문·초안 복사본을 원장에 넣지 않는다. intent와 run은 각각 ASCII `TIME-02`, `TIME-RUN` 뒤 0바이트 하나와 UUID의 네트워크 순서 16바이트로 고정한다. HMAC 입력은 용도별 UTF-8 JSON 배열로 분리한다. binding은 위 배열, execution은 `["TIME-EXEC",bindingVersion,W,M,intentHash,userId,actorId,최초 membershipRevision,sessionId,loginVersion]` 순이다. 판본은 선행 0 없는 십진 문자열, ID는 정규 소문자다. access token 원문·회전 refresh 값·다른 소속 변경을 나타내는 W 판본은 결합하지 않는다. 기존 키의 원 실행은 보존 버전으로만 비교한다.
- 첫 읽기에서 원장 규격을 찾아 실제 입력을 그 버전으로 검증하고 잠금 뒤 일치 여부를 다시 본다. 이전 parser·키·응답 매핑은 해당 비교/재생 기한까지 보존한다. 구 지문을 새 규격으로 임의 재생성하지 않는다. 증거가 손상되거나 키 지원을 잃으면 재실행·성공 추정 없이 대사한다. 시간 원본의 timerRunHash와 RETIRED의 PK는 서로 다른 재사용을 차단한다. 보존 종료·복원 후 차단 근거 없이 재개방하지 않는다(Q-005·026). 원본의 실행 지문은 이 시간의 중복 방지 근거로만 접근을 제한한다. 원장 파기는 결과 재생 종료와 구별한다. RETIRED 표지 자체 또는 시간 원본까지 제거하려면 과거 요청이 다시 승인될 수 없도록 구 접수 경로를 닫거나 보존 가능한 차단 증거를 먼저 확보해야 한다. 기한·정리 책임 확정 전 임의 일괄 삭제를 하지 않는다. 유효 원장이 있는데 구 parser나 키를 잃은 경우는 기한 경과와 다르다. 허용된 요청에 한해 503 READ_FAILED, 파기·마감 뒤에는 본문을 재해석하지 않고 기본 확인 후 410이다.
- 두 키로 같은 수동 내용은 각기 허용한 독립 의도다. 같은 실행의 다른 키는 앞 BOUND가 있으면 진행 중, 시간 원본이 있으면 충돌이다. 새 키에 기존 ID를 넘겨주지 않는다. 키를 바꾸고 같은 실행 ID로 수정 제출하는 경우는 이전 결합이 없다고 확정됐거나 CLOSED를 확인한 때로 한정한다. 같은 키의 같은 입력 재시도는 기존 실행 ID를 그대로 쓴다. 임의로 바꾼 실행 ID나 다른 기기의 두 실행이 실제로 같은 노동인지는 판별할 수 없다.

<a id="time-atomic"></a>
## 4. 잠금과 원자성

[공통 C06](../API-SPEC/COMMON.md#atomicity)과 [작업 잠금 순서](TASK.md#task-atomic)를 따른다. NestJS 단일 modular monolith에서 TimeTracking application이 변경과 권한의 조정자다. presentation은 DTO·guard·pipe·오류 매핑, domain은 초·금액·불변식, infrastructure는 repository·DB 잠금과 Prisma 매핑이다. 공개 port로 전달한 하나의 TransactionContext를 끝까지 사용한다. domain에는 context를 넘기지 않는다. application과 domain에 Prisma·HTTP·Supabase 구현 타입, 다른 모듈의 저장소를 노출하지 않는다.

1. **R**. 01 업무 조회는 read-only REPEATABLE READ 한 snapshot에서 현재 허용 P·기록과 표시·분류·합계를 읽는다. 이후 짧은 READ COMMITTED T에서 관련 계정·W/M·사람·P·접근·현재 작업·표시 대상·세션을 공유 잠금하고 새 문장으로 노출 자격과 표시 출처를 재검사한다. 비활성 전환·소속 회수·표시 변경이면 이전 결과를 버린다. 같은 시점의 표시권과 값이 모두 일치해야 반환한다. 원 문맥과 자격이 유효할 때만 R을 1회 다시 구성하며 재변경은 409 STATE_CONFLICT, 자격 상실은 401/403/은닉 404로 종료한다. 새 추가 행은 다음 조회에 포함한다. 고객 표시 원본은 [프로젝트 조회](PROJECT.md#atomic)의 선행 순서와 허용값만 사용한다. 권한 변경·이행 이외 시간 원본 수정 경로가 없다. 조회 실패 시 변경·보상 없음. 과거 요약의 존재만 노출해도 그 범위의 열람권이 필요하다. 인가한 시간 행 집합과 작업 제목·수행자명·메모의 표시권을 별도로 기록한다. 최종 T는 노출에 참여한 서로 다른 부모·권한·표시 키만 정렬해 묶어서 검사한다. 불변 시간 전체에 행 잠금을 걸지 않는다. 현재 이름·관계의 부재가 근거면 해당 변경자와 공유하는 안정된 부모 잠금도 필요하다. 신규 원본이 생겨도 앞 snapshot의 건수·필터·합계를 섞어 갱신하지 않는다. calendar에는 시간·P·작업 잠금, overview에는 메모·사람 이름 조회가 필요 없다. 각 view가 실제 사용한 자격·표시만 재검사한다.
2. **결과 R**. 01 result는 쓰기 없는 짧은 READ COMMITTED 잠금 T다. 예비 원장으로 원 P·대상 집합을 계획한 뒤 필요한 권한 부모·사람 Actor·세션을 4항 순서로 공유 잠금한다. 공개 port의 현재 인가를 유지한 채 시간 모듈이 원장과 결과·DB 실제 시각을 마지막 한 문장으로 읽고 현재 자격의 만료 경계도 대조한다. 미관측→결합, BOUND→APPLIED 등 잠글 집합이 바뀌면 앞 단계부터 1회 다시 읽고 다시 바뀌면 409 STATE_CONFLICT로 재조회한다. 명령을 잡아 실행·연장·종결하지 않는다. 처리 중에는 직전 commit 상태만 보인다. 원장 행은 잠금으로 진행자를 기다리게 하지 않는다. 시간 원본과 같은 권한으로 재생 가능한지 판단하며 GET과 POST 모두 기한 경과는 기본 문맥만 검사해 410으로 닫는다. 유효 기간의 최신 P·대리 자격을 확인하지 못하면 원 결과를 노출하지 않는다. 미관측도 경로 W·요청자·M·Actor·세션을 먼저 검증한다. 기한 내 APPLIED는 entryId 하나와 W·P·입력자·수행자·source·작업(NULL 포함)을 함께 대조한다. BOUND에서만 신규 실행 전제와 원 실행 지문, 동 실행의 시간 부재를 확인한다. 충돌하는 두 증거·끊긴 참조·누락된 구 규격을 unobserved나 closed로 내리지 않는다. 권한 확인 뒤 503으로 격리한다.
3. **T1과 T2 각각 READ COMMITTED**. transaction 단위 advisory 키는 TIME 의도 PK와 타이머일 때 W·Actor·실행 ID 지문을 별도 목적별로 계산해 공통 키순 정렬·중복 제거한다. T2·마감자는 예비 읽기로 키를 찾고 잠금 후 다시 읽는다. 다르면 풀고 재계획한다. 해시 충돌은 대기만 늘리며 판단은 전체 키·행으로 한다. 잠금 이후 새 문장에서 원 의도를 먼저 판정한다. 타이머의 타 의도·시간 중복 검사는 아래 우선순위를 따른다. 최초 부재는 존재하지 않는 행 잠금에 기대지 않는다. 신규 복합 PK·부분 UNIQUE도 검사한다. 실행 ID 지문은 commit 경계에서 미확정 원장 또는 확정 시간 중 한 곳에만 있다. T2 안에서는 두 행에 잠시 공존한다. T2가 BOUND에서 읽어 잠금을 기다린 사이 APPLIED로 바뀌면 실행을 다시 예약하지 않고 재생 검사로 전환한다. 같은 키에 다른 실행 ID가 오면 보존된 bindingHash 비교 불일치로 거절하고 다른 실행의 종결을 시도하지 않는다.
4. **행 순서**. 관련 User·자격·표시 → W → M·사람 Actor → P → WorkspaceMemberProject → 표시용 Client(필요한 R) → Task → 기존 시간 → 기기·세션 → 기존 명령 → 신규 시간·증거 → 공간 변경 순번이다. 같은 종류 UUID 바이트순, 필요한 부모와 대리 대상 계정까지 미리 수집한다. 현재 참조는 FOR SHARE, 명령 상태 변경은 FOR UPDATE, 대상이 바뀌면 잠금 승격·역순 추가 없이 다시 시작한다. W 공유와 권한 변경자의 W 배타로 없는 접근 관계까지 보호한다. T1·완료 재생은 업무 변경 잠금이 없다. T2의 새 append만 같은 P의 추가 순서 보호용 transaction advisory 키를 3항의 최초 키 집합에 포함한다. 다른 P·읽기와 기존 Task 편집을 일괄 직렬화하지 않는다. T1의 신규 FK 부모도 선확보한다. 결과 R·APPLIED 재생은 선택 작업 활성·현재 대리 대상 참여를 실행 전제처럼 잠그지 않는다. 인증·W·M·사람·원 P와 결과 열람에 필요한 부모만 사용한다. 행을 먼저 잡고 advisory 잠금을 뒤늦게 추가하지 않는다.
5. **T1**. 원 결과 권한과 입력 동일성부터 확인하고 재생과 신규를 가른다. 새 의도만 현재 W·M·P·J·기록 자격·수행 M·선택 작업·입력을 확인한다. DB 실제 시각과 세션·판본 조건을 반영한 BOUND INSERT 1행을 확정한다. 같은 제출이 결합돼 있다면 실행 가능할 때만 T2로 간다. 같은 키 다른 동작·대상·입력은 409다. 유효한 원 결과가 있으면 02 재생에도 01과 같은 현재 결과 권한을 검사한다. 원장 첫 검사와 충돌 시 처리 순서는 아래와 같다.
6. **T2**. 3~4항부터 다시 검사하고 선택한 작업이 있을 때만 잠근 Task.title을 고정한다. 초·요율로 재계산해 기한 내 같은 BOUND와 executionHash·bindingHash 및 타이머의 timerRunHash를 확인하고, 타이머는 실행 잠금 후 새 문장에서 같은 실행을 확정한 시간이 없음을 재확인한 뒤 시간 한 건을 INSERT한다. 생성한 ID·실행 ID 지문·입력자·수행자·명령의 관계를 확인하고 필요한 보안 증거도 이때 준비한다. 같은 context의 Workspace 공개 port가 **해당 W의 WorkspaceTaskSourceRevision.generation만 +1**한다. 공간 생성 또는 이행에서 선채운 양수 행과 다음 값의 bigint 범위를 조건으로 정확히 1행을 요구한다. 공간 생성 T에서만 1로 만들고 여기서 누락분을 재생성하지 않는다. 마지막 조건부 BOUND→APPLIED UPDATE에서 실행 지문·원장 PK·시간 귀속·실효 권한·현재 로그인 세대·마감 미만을 대기 후의 같은 DB 시각으로 확인해 1행이어야 한다. 이때 새 잠금을 역순으로 잡지 않는다. 마지막 CAS에는 선확보한 행과 자기 INSERT만 사용하고 기기·세션 만료와 실행 기한의 경계(같으면 마감)를 함께 검사한다. 어느 한 조건 실패, 순번 누락·초과, 보안 증거 실패는 시간·결과·증가 전체 rollback이다. T1만 남는다. 원본과 원장이 감사 근거이며 일반 활동·메일·청구·알림을 생성하지 않는다. 추가 필수 보안 이력이 결정되면 동일 T에 포함한다.
7. **교착·장애**. 미확정이 증명된 DB 구간만 동일 입력·키로 최대 1회 재시도 후보, 이후 일시 실패다. commit 불명은 새 연결로 결과 R부터 확인한다. 마감 후 미적용 종결도 T2 rollback 확인 뒤 같은 잠금·새 T에서만 한다. GET은 보존 기한이 지나면 물리 파기 전이라도 결과를 반환하지 않는다. 외부 처리 없음, outbox 불필요. 성공 안내·진단 실패가 저장 결과를 바꾸지 않는다. 마감자는 executeBefore가 지난 BOUND, replayUntil이 지난 종결 행을 해당 부분 인덱스로 짧게 나누어 찾는다. 후보를 읽은 뒤에는 의도 잠금부터 다시 시작하고, T2 대기 후 상태·기한을 검사한다. 파기가 늦어도 실행·재생 마감은 바뀌지 않는다. 실행 시각에는 DB 실제 시각을 사용하고 기기 시각이나 transaction 시작 시각은 쓰지 않는다. 두 종류의 최신 권한 잠금 T는 데이터 쓰기가 없는 경우도 행 잠금이 가능한 모드로 연다. T1·T2 내부에서 새 TransactionManager를 시작하지 않는다. 마감은 사용자 재실행과 독립된 내부 권한으로 수행한다. 원 사용자 세션 종료·소속 회수가 청소를 막지 않는다. 무잠금 후보 → 의도 및 BOUND 실행 키 잠금 → 원장 배타와 새 문장의 상태·기한·적용 증거 재검사 순이다. 먼저 행을 잠그고 실행 키를 기다리지 않는다. 작업의 불가역 종료를 이유로 기한 전에 닫는 경로는 같은 의도·실행 잠금 뒤 4항 순서로 W·P·Task의 최신 종료 상태를 잠금 확인하고 원장을 갱신한다. 단순 권한 오류·미관측은 사유가 아니다. 실패한 T2가 아직 열려 있거나 저장 증거가 모순이면 미적용으로 닫지 않는다. CLOSED의 실행 키 해제 직후 새 의도가 와도 이전 T2는 기존 PK와 BOUND 조건 때문에 확정할 수 없다.

| 경합 | 먼저 확정되는 쪽과 후속 처리 |
| --- | --- |
| TASK-04/05·11과 시간 | 제목 변경 선행이면 새 제목, 시간 공유 잠금 선행이면 당시 제목. Done도 ACTIVE면 가능. TASK-11 배타가 먼저면 02 신규 연결 차단, 시간 선행이면 11이 나중에 성공해도 시간·미청구·금액·명령 보존. T1만 성공한 경우에는 T2에서 재검사한다. 시간 추가는 Task 두 판본을 올리지 않으며 삭제 확인의 변경 대상으로 만들지 않는다 |
| 계정 정지·로그아웃·회수·재가입 | User·W/M·P·세션 변경이 먼저면 저장 거절, 저장 선행이면 시간 유지 및 노출 권한 재검사. 재가입 M과 이전 M을 대체하지 않는다. 요청자와 수행자가 다를 때 양쪽 자격을 확인한다 |
| TASK-16과 같은 W 저장 | [순번 협력](TASK.md#apply-generation)의 T1 첫 관찰 이후 시간 증가 선행이면 적용 비교 실패로 복사 전체 rollback. 16의 마지막 공유 잠금 선행이면 시간 증가는 그 뒤에 확정한다. TASK-16은 시간 행·목록·HTTP를 소비하지 않는다. 시간 경로에서는 새 수동/타이머 확정에만 1회 증가한다. 시간 T1·실행·조회·재생·실패·다른 W에는 증가 없음. Project.revision·보드·작업·소속 판본 불변 |
| 다른 기기·닫기·늦은 응답 | 서버는 미저장 실행을 알지 못한다. 11이 저장 시간을 지우거나 다른 기기의 중단을 확정하지 않는다. 결과 불명과 미저장 실행 종료는 [기기 복구](../API-SPEC/TIME_API.md#time-fe)에서 따로 처리한다 |

### 키와 실행이 동시에 경합할 때

- TX advisory 키는 각 목적(의도, 실행, P 추가)별 고정 구분자·전체 식별 튜플에서 같은 방식으로 도출한 64비트 값의 **실제 부호 있는 정수 오름차순**이다. 바인딩 비밀키 회전과 무관하게 혼용 버전의 모든 작성자·마감자에 공통이다. 예비 읽기로 대상이 바뀌면 T를 버리고 처음부터 다시 계획한다. 같은 실행을 서로 다른 P로 제출해도 실행 잠금 범위는 W·원 Actor·run으로 같다. 새 실행을 대표하는 키를 제출마다 재생성하지 않는다.
- 현재 원 M·Actor와 접근을 검증하고 기한 내 원 키를 찾았다면 **다른 실행의 존재 검사보다 원 입력 비교가 우선**이다. 다른 source·P·수행자·작업·요율·메모·실행 ID이면 409 IDEMPOTENCY_MISMATCH. APPLIED는 자기 시간과 귀속을 확인해 원 ID(타이머 POST는 제출 run의 지문도 시간 원본과 비교), CLOSED는 원 명령의 미적용만 알려 준다. 동일 run이 후속 의도로 저장됐어도 앞선 CLOSED의 결과를 APPLIED로 바꾸지 않는다. 자기 BOUND는 진행 중인 타 의도가 아니다. 기한·실행 세대·현재 관계와 입력이 맞을 때만 T2로 간다. 실행 지문이 없는 수동도 원 키 검사를 생략하지 않는다.
- 원 키 부재 시 새 인가·입력 검증 뒤 타이머만 다른 BOUND와 확정 시간을 검사한다. A가 결합하고 B가 다른 키로 같은 run을 내면 409 OPERATION_PENDING, A가 먼저 확정했으면 409 STATE_CONFLICT다. B에게 A의 ID·P·결과를 주지 않는다. 두 표에서 함께 발견되면 정상 중복으로 넘기지 않고 대사한다. 결합 실패 시 B의 원장도 만들지 않는다. A가 CLOSED 뒤에는 같은 run의 명시적 재제출 한 건이 가능하고 A의 늦은 원 요청은 CLOSED로 끝난다. 같은 의도의 동시 T2는 첫 확정만 시간·순번을 남기고 나머지는 원 결과를 확인한다.
- T2 시간 INSERT 직후 중단, 순번 증가 뒤 최종 확인 실패는 모두 T2만 rollback한다. commit 응답 유실은 의도 조회로 전환한다. BOUND가 보이더라도 다른 T2가 아직 진행 중일 수 있다. 마감자가 먼저 닫으면 후행 T2 0건, T2가 먼저 확정하면 마감자는 APPLIED를 닫지 않는다. 보존 마감 이상이면 정리가 밀려도 410이다. 파기할 때도 기한이 지난 BOUND를 바로 RETIRED로 넘기지 않는다. 같은 실행의 확정 시간이 남아 있으면 다른 제출 키도 여전히 충돌한다.


<a id="time-ports"></a>
## 5. 조회·청구 협력과 과거 표시

| 조정자 → 소유 공개 port | 입력과 반환·실패 경계 |
| --- | --- |
| TimeTracking → Auth·Workspace | 인증 문맥·W·M·Actor·행동·요청 대상·context → 유효 세대/판본, 현재 소속·사람·역할·표시 가능성. project 접근 후보는 Workspace의 관계로 판정한다. 표시 이름은 User 공개 표시 계약으로만 받는다. 실행 중 계정 원문·로그인 이메일을 반환하지 않는다 |
| TimeTracking → Projects의 ProjectScope, Tasks의 작업 검사 | W·M·인가 목적·P 집합·작업 ID·context → 허용 P·표시 순서·이름·고객 귀속과 허용 표시값, 같은 P의 작업 ID·활성·표시 가능 제목. J와 모든 하위 ID를 확인한다. 원본 조회 오류를 삭제·보관으로 대체하지 않는다. Projects가 시간 목록을 포함한 객체를 재조회하지 않는다 |
| TimeTracking → Workspace 변경 순번 | 인가된 W·프로젝트 시간 최초 추가·T2 context → 1행 증가 또는 실패. 원본 소유자가 Tasks나 Projects를 역호출하지 않는다 |
| Invoices → TimeTracking의 편입 후보·검증 query | W·O·P·고객·후보 전부 또는 지정 기간 양끝·선택 ID 집합과 호출자의 context → 같은 W/P의 허용한 원본 시간 ID·수행 M·표시 허용 taskId/당시 이름·업무일·초·요율·금액·USD·허용 메모. 고객은 P와 대조한다. 한 건이라도 관계/권한 불일치, 누락, 범위 밖이면 선택 전체 실패. 인가·조회 오류와 실제 후보 0개를 분리한다 |
| NAV-03 → TimeTracking 기간 합계 | 인가된 W·N·기록/금액 권한·허용 P·기간 양끝·읽기 context → 동일 조건 records의 일별 및 전체 청구 분류별 초·통화별 센트·미입력 건수와 기간 내 건수·기간 필터 전 전체 기록 존재 여부. 노출 전 최신 권한 재검사. 행 ID·메모·실행·과거 요약 불필요 |

- 같은 Nest 앱 안에서 각 소유 모듈은 자기 데이터의 좁은 조회·잠금·변경 port만 공개한다. 상위 조정자에서 auth·공간·프로젝트·작업·시간을 순서대로 조합한다. Invoices가 시간 조회를 쓸 때 해당 조회 구현은 승인한 P·현재 context에서 시간 원본만 읽고 다시 청구나 프로젝트 상세 조정을 호출하지 않는다. 읽기 전용 port와 application 조정 provider를 분리해 등록·주입 순환을 막는다. 다른 모듈 repository나 Prisma client를 직접 공유하지 않는다.
- ProjectStore의 실제 timeEntries를 전역·프로젝트·작업에서 다시 쓴다. 새 모델의 원본은 하나다. 전역은 현재 표시 가능한 가입 이름, 프로젝트·작업은 현재 참여자 이름을 해당 ID로만 연결한다. 없으면 [화면별 대체 표시](../API-SPEC/TIME_API.md#time-read)다. 작업은 저장 당시 제목이 있는 반면 프로젝트·고객·팀원은 당시 이름의 저장 근거가 없다. 조회일 표시를 과거 snapshot으로 만들거나 재가입 ID로 바꾸지 않는다.
- DashboardTime·dashboardTime은 dashboardDay의 UTC 오늘−14일~오늘 기본, 1900~2100년 실제 날짜와 양끝 포함 최장 366일, 표시 없는 날짜도 0으로 채운다. 이 범위는 대시보드 소비 조건이다. 전체 시간 목록·보고의 최대일과 차트 묶음에 옮기지 않는다. 동일 from/to로 연결한 목록에서 같은 원본 시점과 자격이면 합이 일치해야 한다. 조회 실패·권한 없음·전체 없음·선택 기간 없음은 구분한다. 5-29는 UTC 기본 기간과 저장 day를 분리하며 업무일 정책 확정은 Q-002에 남긴다.
- **과거 요약**. create-project-store의 일반 예시는 서로 다른 Initial Chat 두 ID와 7초·3600초의 실제 행이다. 초대 예시의 invitationRecordedOverview(미청구 76초·청구 3607초)는 기간·팀원·행 ID가 없는 별도 표시다. [5-9](../API-SPEC/PROJECT_API.md#api-project-02)처럼 live의 검증된 원본이 없을 때 historicalSummary=false, 프로젝트 과거 요약=null이다. 목은 필터 전 허용 프로젝트 중 recordedOverview 존재 여부와 P별 별도 초를 유지한다. 신규 기록으로 합성하거나 서버에 seed를 이행하지 않는다. 실제 이관 요약이 발견되면 기간·원본 중복 배제·표시권·소유 출처를 확정할 때까지 해당 이관을 중단한다.
- **청구 경계**. REQ-TIM-004·INV-004/007. 프로젝트 시간 탭은 P로만 진입한다. 청구 편집의 [INVOICE-05·06](../API-SPEC/INVOICE_API.md#api-invoice-05)이 원본 후보를 읽고 선택을 준비한다. billable=true, UNBILLED, rateMinor 비NULL(0 포함)과 W/P/고객·요청한 경우의 기간·O·J가 필요하다. 선택 기간은 편집 준비에서 양끝이 필수다. 전체 후보 읽기에는 기간이 없어도 된다. 같은 문서의 기존 snapshot을 편집할 때는 그 문서의 검증된 이전 행과 새 후보를 구분한다. prepareTime의 한 선택 안에서는 같은 ID를 최초 순서로 한 번만 취하고, 기존 같은 항목의 검증된 사본이 우선이다. 다른 항목과 최종 문서에서 겹치면 거절한다. 신규 선택은 한 건도 남지 않으면 준비할 수 없다. 기간·귀속·사본 증거를 확인하고 동일 준비 의도의 최초 선택과 결과를 결합한다. 시간 ID만으로 다른 문서의 사본을 승인하지 않는다. 요율별 원시 초 합/3600의 소수 세 자리 표시와 기록별 amountMinor 합을 구분한다. 목 validateTimeItem의 W 접두사 검사는 UUID에서 성립하지 않으므로 5-17은 W/P/고객/ID의 실제 귀속과 준비 증거로 교체해야 한다. 원시 1초는 표시 수량 0.000이어도 금액을 0으로 만들지 않는다. 청구 준비·취소는 원본과 저장 문서 불변, 문서 저장에서만 청구 항목과 검증된 복사본을 공동 확정한다. 준비와 저장에서 매번 원 문서/대상 접근·고객/공간·사본 무결성을 확인한다. 청구서가 원본 열람을 우회해 과거 작업·메모를 노출하지 않게 표시 가능 값만 넘긴다. 준비 후 추가된 다른 시간은 자동 포함하지 않는다. 06의 recover는 최초 준비 키로 이미 검증한 묶음만 찾는다. 빈 선택을 새로 승인하지 않으며 04에서 수행 소속·작업의 과거 참조와 원본의 실제 귀속을 다시 맞춘다.
- **소비자 한도**. invoiceDay는 1900~9998년, invoice-content.safeMoney는 항목·소계·최종 합 각각 99999999999센트까지다. 9999년 기록은 원본 조회·보고에 남지만 청구 기간/사본 검증은 통과하지 못한다. 시간 최대 수동 예도 단독으로 청구 한도를 넘는다. 기간 밖·수량/금액 초과·USD 불일치를 숨겨 부분 편입하거나 날짜·단가를 바꾸지 않는다. 시간은 보존하고 해당 편입·문서 저장만 거절한다. invoiceTimeAmount의 Number 합 후 BigInt 변환은 큰 합에서 이미 손실될 수 있어 5-17에서는 첫 항부터 정수 정밀도를 유지하고 사본과 편집 합계를 재검산한다. 미승인 다른 통화 처리·한도 변경은 Q-002·013 확인 전 보류한다.
- 같은 청구서 내 중복은 거절한다. 다른 초안의 독립 복사 가능성과 다른 문서의 취소되지 않은 발송/예약 snapshot 충돌 검사는 다르다. 후자는 Invoices가 시간 ID 집합 전체를 기준으로 동시 전달 중복을 막고 문서·전달 증거를 같은 로컬 T에서 확정해야 한다. 그 수단과 취소·재발송·정책은 [5-17 인계](INVOICE.md#invoice-assets) 후 [5-19](INVOICE.md#invoice-effects)에서 전달별 관계와 시간 ID 잠금으로 구체화했다. 확정 실패도 접수된 전달이면 타 문서 충돌을 유지한다. Q-009·013·027의 잔여는 유지한다. 현재 저장·발송·입금으로 TimeEntry 원본을 BILLED로 바꾸거나 금액을 다시 계산하지 않는다. 기존 업무 금액과 시간 원본의 외부 처리·이력 수명을 분리한다. INV-007의 다른 문서 검사는 invoice-delivery-adapter에서 전달본끼리 비교한다. 시간 원본을 새로 확정하거나 재조회할 필요가 없어 이 업무의 소유 배정·직접 HTTP를 늘리지 않는다.

<a id="time-migration"></a>
## 6. 기존 DB와 도입·복구

1. 기존 WorkspaceMember의 User·Workspace FK와 Actor의 Workspace·(workspaceMemberId,workspaceId) FK는 CASCADE다. [선행 이행](WORKSPACE_TEAM.md#migration) 전에는 소속 존재나 첫 Actor만으로 승인할 수 없다. Actor와 M의 비부분 UNIQUE, User 활성·JOINED·유일 사람 Actor·초대/직접 참여 이행, Project와 Task 복합 키, 공간 변경 순번 선채움을 먼저 확인한다. 새 RESTRICT가 User/W 물리 삭제를 막을 수 있다. 소속 회수·계정 삭제 요청·작업 정리는 이 FK를 따라 삭제하지 않는다. 이력·메모·실행 지문·백업의 파기/익명화와 실제 부모 삭제 순서는 Q-005 전까지 보류한다.
2. [기존 조사](../../EXISTING_BACKEND.md#time-backend) 기준 범용 ObjectDefinition·AttributeDefinition·RecordDefinition·값·StatusOption은 사용자 정의 속성 관계다. TeamType.PROJECT는 조직 분류다. 전용 수행자·정수 초·금액·확정 키·독립 이력의 제약이 없어 그대로 재사용하지 않는다. 과거 DealActivity·ImportTemplate도 현행 시간 원본이 아니다. 구형 범용 소비자를 변환하지 않고 전용 read/write adapter로 분리한다.
3. 이행 전 실제 자료·타입·기존 write 경로와 충돌을 조사한다. 이중 쓰기를 닫고 복구점 확보 → 부모 비부분 UNIQUE 검사 → enum·시퀀스·시간 원본과 결과 FK 대상 UNIQUE → 명령 → 이행 대조 → CHECK·FK 검증·인덱스와 COMMENT → 읽기와 모든 순번 참여자 동시 전환 순이다. 기존 자료가 있으면 임시 대응으로 W/P/작업/M/Actor/ID를 대조하고 필수·부분 유일을 부여하기 전에 중복·고아·실행 지문·금액·원시 일자·합계·원본 순서를 검사한다. 원본 작업이 없는 과거 ID는 이력을 복원하기 전 격리한다. 임의 ID 생성으로 관계를 지우지 않는다. 출처 불명과 미입력 0 구별 불가·연결 타 W·금액 불일치도 별도 판정한다. 전환 뒤 임의 imported 쓰기는 금지한다. 명시한 rateMissing=true와 0 자리표시의 조합은 두 NULL로 옮긴다. false와 두 0은 기록된 0이다. rateMissing 생략 시에는 원 시스템 의미가 증명된 경우에만 변환한다. source가 진짜 미기록인 행은 imported=true와 NULL로 남긴다. 임의 값을 미기록으로 완화하지 않는다.
4. 개방 전 실패는 쓰기 중단·기존 읽기 유지·검증한 복구점으로 되돌린다. 첫 live 확정 뒤에는 구 목/구 구조로 덮어쓰지 않는다. 새 쓰기와 16 적용을 멈추고 원장↔시간↔공간 순번·실행 중복·참조·복원 시퀀스의 다음 값과 마감 상태를 대사한 뒤 전진 복구한다. 순번에 다른 원본 확정도 포함되므로 시간 건수로 재계산하지 않는다. 중복 방지 기록 유실 구간의 자동 재전송을 막는다. 복원 중에는 접수·재생·마감과 적용을 함께 닫는다. 원장별 결과·timerRunHash·기존 백업 이후 성공 증거, P별 배열 순서와 시퀀스의 복원 전 상한을 비교한다. 다음 번호는 검증된 발급 상한보다 커야 한다. nextval은 rollback되지 않으므로 행 번호 공백으로 실패를 추정하지 않는다. 동일 W의 적용 기준이 과거 값으로 돌아갔으면 5-11 복원 조건도 충족해야 한다.
5. 구현 때 표별 한국어 설명과 Prisma `/// 기능 : ...`, migration `COMMENT ON TABLE`·`COMMENT ON COLUMN`을 맞춘다. enum 의미·단위·NULL·기본값·보존·인덱스 목적을 포함하고 복합 관계의 공유 열, 부분 UNIQUE·CHECK·시퀀스 기본값·공백 검사 등 별도 SQL과 ORM 표현·drift를 실제 카탈로그·복원 자료에서 검증한다. 이번에는 SQL·스키마·DB를 변경하거나 실행하지 않았다.

### 2차 보완 · 실행 식별 인계와 이력

- 두 표의 부분 UNIQUE는 각각의 중복만 차단한다. BOUND인 A와 다른 명령 B의 TimeEntry가 같은 W·입력 Actor·실행 지문을 동시 점유하지 못하도록 원장·시간 양쪽 변경에서 OLD와 NEW의 실행 키도 검사한다. 예약 때 원본이 없고, 적용 때 같은 잠금 아래 기존 BOUND의 지문을 새 시간에 그대로 인계하며, 최종 상태에서 두 집합의 교집합이 비어야 한다. 실행을 해제하는 마감은 기존 실제 키를 먼저 찾고 재계획한다. 실행 점유를 바꾸지 않는 재생·종결 결과 정리에는 사라진 실행 ID의 잠금을 요구하지 않는다. 이행 시 같은 교집합을 전수 대조한다. 이 검사는 두 기기의 실제 근무 중첩을 판정하지 않는다.
- 신규 T2의 예상 1행과 RETURNING을 W/P·원 작업 또는 NULL·입력 M/A와 수행 M·source·실행 해시·업무일·초·요율/통화·결과 금액·ID·추가 순번까지 대조한다. Task 이름은 선택한 경우만 잠근 시점값이다. 시간 단독·의도 단독 성공을 금지한다. [필수 이력](COMMON.md#work-commit)과 W 적용 순번 +1까지 포함하며 재생·실패는 +0이다. 입력자와 수행자가 다른 MANUAL도 입력 주체의 원 결과를 다른 수행자에게 주지 않는다. RETIRED 후에도 활성 원본·최소 대응·실행 차단 증거를 확인하며 원장 지문을 다시 채우지 않는다.
- 보고의 최초 관찰에서 인가한 원본을 entryId로 한 번만 세고 일별·상태별·통화별 합계를 같은 집합에서 만든다. RC에서 표시할 수행자·작업·메모/금액 권한이 바뀌면 원본과 합계를 함께 버린다. 인가된 제외와 일부 집계 질의 실패를 구분한다. 실제 시간의 현재 청구 상태를 바꾸거나 청구서 사본을 시간 원본에 다시 더하지 않는다.
