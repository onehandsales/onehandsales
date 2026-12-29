# D05 · 수행할 일과 변경 이력

2026-12-24 KST · **[5-10 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-10-review-20261224)** · draft · [단위](../../DETAILED_DESIGN_PLAN.md#unit-5-10) · [TASK 01~08](../API-SPEC/TASK_API.md) · [미결](../../OPEN_QUESTIONS.md#tasks-5-10)

2026-12-26 KST · **[5-11 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-11-review-20261226)** · draft · [단위](../../DETAILED_DESIGN_PLAN.md#unit-5-11) · [TASK 09~16](../API-SPEC/TASK_API.md#task-5-11) · [미결](../../OPEN_QUESTIONS.md#tasks-5-11)

[DB01~08](COMMON.md) 적용. 이 파일에서 **5-10**은 Tasks의 Task, TaskSubtask, TaskActivity, TaskImage, TaskCommand 및 읽기·확정 경계를 소유한다. **5-11**의 [6~9절](#db-5-11)은 상태 표시, 정리 전이, 템플릿 원본·일괄 적용 및 같은 명령의 추가 분기를 소유한다. 1~5절의 작업·하위·활동·복사 위치와 명령 공통부를 재사용한다. 물리 변경·실행 결과가 아니다.

<a id="task-ownership"></a>
## 1. 재사용과 신규 판단

- [기존 기반](../../EXISTING_BACKEND.md#tasks-5-10). User·세션은 인증, Workspace(W)·WorkspaceMember(M)·사람 Actor 및 WorkspaceMemberProject는 [공간](WORKSPACE_TEAM.md), Project(P)는 [프로젝트](PROJECT.md)에서 읽는다. 동일 W의 고객은 P에서만 도출한다. 고객·팀·사용자 이메일이나 현재 프로젝트명을 Task에 복제하지 않는다. 담당자는 부모와 하위 각각 M 하나 또는 없음이다. 역할별 다대다 담당 테이블을 만들지 않는다.
- 현행 generic ObjectDefinition·AttributeDefinition·RecordDefinition의 셀 쓰기에는 고정 완료 의미·독립 하위 판본·필수 활동·업무 복구 계약이 없다. 과거 DealActivity는 제거됐다. 전용 부모와 한 단계 하위로 저장하고, 댓글은 상태·담당과 같은 작업·가시성·순서·수명을 가진 활동 한 건으로 둔다. 원문을 이중 저장하지 않는다. 생성·연결 시점과 현재 노출은 별개다.
- 03·06·08은 제목이나 본문이 같아도 새 의도일 수 있다. 04·05·07도 적용 뒤 다른 수정이 들어오면 현재값 비교로 원 결과를 증명할 수 없다. 5-6~9의 결합·확정 분리를 따르되 명령의 수명과 조회권이 활동과 달라 TaskCommand를 따로 둔다. 명령 처리 중 폼 초안, 검색어, 시간 합계, 기한 버킷·언어별 상태명은 별도 저장하지 않는다.

<a id="task-schema"></a>
## 2. 물리 사전

Prisma 모델·필드와 인용한 PostgreSQL 테이블·컬럼 이름은 같다. 아래 제목과 열 설명이 각각 한글 COMMENT 초안이다. ?만 nullable, 기본 NULL. 나머지는 필수이며 지정하지 않으면 기본값 없음. ID = String @db.Uuid / uuid, W = workspaceId, 문 = String / text, 수 = Int / integer, 긴수 = BigInt / bigint, 참 = Boolean / boolean, 일 = DateTime @db.Date / date, 시 = DateTime @db.Timestamptz(3) / timestamptz(3). 지문 = String @db.VarChar(64) / varchar(64), 소문자 64자 hex CHECK. 열거형은 같은 이름의 Prisma·PG enum. 모든 단독 id는 DB gen_random_uuid() 기본 PK. 업무 시각은 서버가 잠금 후 DB에서 얻은 하나의 UTC instant를 변경 행과 사건에 함께 쓴다. 명령의 createdAt은 T1 결합, endedAt은 T2 최종 조건부 적용 또는 미적용 종료의 별도 판정 시각이다. 시각 순서가 역전되면 확정 중단, 판본은 0 이상이며 넘침·재순환 금지. 제목·댓글·상태 원명·사건의 작업 제목은 해당 원본의 길이·비공백 규칙을 따른다. 설명은 공백과 빈 문자열을 허용한다. SQL의 char_length 상한과 비어 있지 않음 CHECK는 보조 제약이다. DB 문자 수와 JS UTF-16 길이, SQL trim과 JS trim이 달라 모든 쓰기·일괄 복사·이행 경로에 API와 동일한 검사기를 적용한다.

모든 FK는 **ON DELETE RESTRICT / ON UPDATE RESTRICT** 후보로 키 변경과 업무 이력의 연쇄 유실을 막는다. 아래 (x,W) → Y는 Y(id,workspaceId) 비부분 UNIQUE 참조다. 선택 참조는 x만 NULL 가능(MATCH SIMPLE). 부모가 내포하는 W는 중복 FK 없이 그 경로로 검증한다. 부모·소속 귀속은 갱신하지 않는다. PK·복합 유일 외 조회 인덱스는 아래 조건을 따른다. 복합 FK는 적은 열 순서를 그대로 사용한다. FK의 어느 열이 NULL이어도 검사를 건너뛰므로 아래 명령의 상태·동작별 필수 부모 조건은 별도 CHECK로 둔다. FK는 존재와 같은 공간을 보장하고 사람 Actor의 유형·M 귀속, 유효한 프로젝트 참여와 수행 자격은 잠근 원본을 공개 port로 재확인한다. 모든 판본·위치·순번의 부호와 범위는 SQL CHECK 및 쓰기 전 검사로 보호한다. 최대값에서 증가가 필요하면 순환·잘림 없이 확정을 중단한다. 한계 도달은 409 STATE_CONFLICT와 운영 진단으로 분리하고 표현 범위 전환 전 자동 재시도하지 않는다.

### Task · 프로젝트에 실제 생성한 수행 작업

| 컬럼 | 타입·기본 | 의미·입력·검사 |
| --- | --- | --- |
| id, workspaceId, projectId | ID, ID, ID | 작업 식별자, 접근 공간, 생성 요청/적용 대상 P. (projectId,W) → Project. 저장 뒤 이동 금지 |
| createdByActorId | ID | 최초 수행자. (createdByActorId,W) → Actor. 일반 생성과 템플릿 적용 모두 현재 사람 |
| title, description | 문, 문 | 제목 trim 후 1~200, 설명 0~4000 원문. 새 폼의 빈 설명은 빈 문자열 |
| status | TaskStatus | 미착수 TODO, 진행 IN_PROGRESS, 완료 DONE. 요청의 고정 ID를 매핑. 일반 초기 선택은 TODO, 열 진입이면 그 열 |
| dueDate | 일? | 선택한 달력 기한. NULL은 기한 없음. 1900-01-01~9999-12-31 CHECK |
| assigneeId | ID? | 현재 지정한 소속, 없음은 NULL. (assigneeId,W) → WorkspaceMember. 참여 관계 종료 후에도 FK 유지 |
| availability | TaskAvailability 기본 ACTIVE | ACTIVE 조회 가능, ARCHIVED 보관 숨김, DELETED 활성 원본에서 제거된 표지. 비활성 행 보존은 Q-005 조건부 |
| listOrder | 긴수, DB 시퀀스 TaskListOrderSeq (bigint, 1부터 +1, NO CYCLE, CACHE 1, nextval 기본값) | 양수 UNIQUE. 삽입 때만 증가하는 보드 원본 순번. 목 배열 append에 대응, 동시 실행은 할당순이며 commit 순서·건수·시간을 뜻하지 않음 |
| revision, detailRevision | 수, 수 각각 0 | 부모 필드 판본과 상세 묶음 판본. detailRevision ≥ revision CHECK. 하위·댓글 저장도 두 번째만 증가 |
| createdAt, updatedAt | 시, 시 | 생성 시각과 부모 자체 최종 변경 시각. 처음 동일, updatedAt ≥ createdAt. 자식만 바뀌면 부모 변경 시각 유지 |

- UNIQUE(id,W), UNIQUE(id,projectId,W)는 하위 및 관계 확인용이다. INDEX(W,listOrder), INDEX(W,projectId,listOrder)는 각각 WHERE availability=ACTIVE인 전체/고정 P 원본 순서, INDEX(W,projectId) 전체 수명 P 참조, INDEX(W,assigneeId) WHERE assigneeId IS NOT NULL은 소속 참조, INDEX(W,createdByActorId)는 수행자 대조용이다. 상태별·기한별 집계는 허용 P의 활성 집합을 사용한다. 부분 인덱스를 FK 대상이나 누락된 전체 참조 검사에 쓰지 않는다. 전역 번호를 응답하지 않는다. 프로젝트별 번호는 전역 보드 병합 근거가 없고, UUID·시각만으로 삽입 순서를 복원할 수 없다. 같은 W의 일반 생성과 복사 묶음만 아래의 짧은 순서 잠금을 공유한다. 같은 묶음의 순번을 원 항목 순서로 명시 배정해 INSERT 반환 순서에 의존하지 않는다. 다른 W·실패로 인한 결번과 이행 직후의 다음 값은 재사용하지 않는다.
- 세 상태 모두 생성 가능하고 활성 중 04로 서로 전환 가능하다. 05는 true → DONE, false → TODO. 전환 전 진행 여부·표시명과 무관하다. 해제는 In Progress 복원이 아니다. 5-11만 ACTIVE에서 보관 또는 삭제를 조정한다. 활성 해제는 같은 부모 잠금에서 두 판본을 올린다. 01~08은 비활성 변경·복원 불가. 상세 보존·정리 시각과 실제 물리 파기 조건은 7~9절 및 Q-005를 따른다.

### TaskSubtask · 부모 한 건에 속한 독립 편집 행

| 컬럼 | 타입·기본 | 의미·입력·검사 |
| --- | --- | --- |
| id, workspaceId, parentTaskId | ID, ID, ID | 하위 ID, 공간, 필수 부모. (parentTaskId,W) → Task. P는 부모에서만 도출. 부모를 다른 하위로 지정할 수 없음 |
| title, completed | 문, 참 기본 false | trim 후 1~200인 제목, 미완료 false/완료 true 상호 변경. 생성은 미완료 |
| assigneeId | ID? | 이 하위 한 건의 담당 소속. (assigneeId,W) → WorkspaceMember. 최초 없음, 부모와 별개 |
| position | 수 | 부모별 1부터의 양수 추가 순번. 부모 배타 잠금 뒤 마지막+1, 처음은 1. 복사 시 원 항목 순서 |
| revision | 수 기본 0 | 이 하위만의 기대 판본. 부모·형제와 독립 |
| createdAt, updatedAt | 시, 시 | 최초 추가와 마지막 실제 필드 변경 시각. 처음 동일, 생성 이상 CHECK |

UNIQUE(parentTaskId,W,position)는 부모별 순회와 최초 추가 경쟁, UNIQUE(id,parentTaskId,W)는 명령의 하위 귀속 검사에 쓴다. 담당 참조용 INDEX(W,assigneeId) WHERE assigneeId IS NOT NULL. 부모 1개에 0..N행이다. 하위만 따로 이동·삭제·재정렬하지 않는다. 06/07은 활성 부모에서만 허용하고 완료가 부모 상태·진행률·활동을 바꾸지 않는다. 목록 길이와 체크는 현재 행에서 계산한다. 부모가 숨겨지면 함께 접근을 닫는다.

### TaskActivity · 작업 상세와 인가된 활동 화면의 원본 사건

| 컬럼 | 타입·기본 | 의미·입력·검사 |
| --- | --- | --- |
| id, workspaceId, taskId | ID, ID, ID | 사건 ID, 공간, 작업. (taskId,W) → Task. 작업당 0..N |
| sequence | 수 | 사건을 만든 변경 후 detailRevision 양수. 같은 작업에서 단조 증가, 다른 변경 때문에 중간 공백 허용 |
| kind, at | TaskActivityKind, 시 | COMMENT 댓글, STATUS 상태 변경, ASSIGNMENT 담당 변경과 그 사건의 발생 시각 |
| actorId, actorName, taskTitle | ID, 문, 문 | (actorId,W) → Actor. 당시 허용된 수행자 표시명(없으면 비식별 대체명), 변경 반영 후 작업 제목. 이름은 허용된 업무 표시값 또는 안전한 대체명으로 비공백, 제목은 당시 trim된 1~200 |
| body | 문? | 댓글만 trim 후 1~4000 원문. 내부 개행·대소문자 보존 |
| fromStatus, status, statusName | TaskStatus?, TaskStatus?, 문? | 상태 변경 전·후 ID, 변경 후 당시 표시 원명 1~40. 이전 표시 문자열은 화면에 쓰지 않아 보관하지 않음 |
| fromAssigneeId, assigneeId, assigneeName | ID?, ID?, 문? | 각 ID는 (해당 열,W) → WorkspaceMember. 이전·이후 NULL은 각 미지정. 새 담당이 있을 때만 당시 안전한 표시명 필수 |

- CHECK를 kind별 배타 OR로 둔다. COMMENT는 본문 필수, 나머지 두 묶음 전부 NULL. STATUS는 두 상태와 명칭 모두 필수, 두 상태가 다르고 본문·담당 묶음 전부 NULL. ASSIGNMENT는 두 ID가 IS DISTINCT FROM, 새 ID와 이름은 함께 NULL 또는 둘 다 존재하며 이름 비공백. 본문·상태 묶음 전부 NULL. 단순 부등식의 NULL 통과 금지. 최초 지정·교체·해제 모두 표현한다. 물리 조건은 `CHECK ((분기1 OR 분기2 OR 분기3) IS TRUE)`로 묶고 각 선택 문자열에 IS NOT NULL 뒤 길이·비공백을 적용한다. ASSIGNMENT의 새 ID가 없으면 새 이름도 반드시 NULL이다. 두 ID가 모두 NULL이거나 같은 경우, STATUS의 한쪽만 NULL, COMMENT의 body가 NULL인 경우는 거절한다. 담당 표시명이 없는 유효 후보는 5-4의 비식별 대체명을 쓴다. 자동 사건에 이전 이름을 추가 복제하지 않는다.
- UNIQUE(taskId,W,sequence), UNIQUE(id,taskId,W). 04 한 필드·05 한 전환·08 한 댓글에서 각각 최대 한 사건. 상태/담당 실제 변경·댓글 외에는 sequence를 쓰지 않는다. INDEX(W,at,id)는 허용 작업과 결합한 기간별 활동, INDEX(W,actorId,at)는 수행자와 기간, 이전·새 담당은 각각 INDEX(W,해당 열) WHERE 해당 열 IS NOT NULL로 이력 조사. 사건은 추가 전용이며 원 이름·제목·명칭 변경, 접근 회수로 덮지 않는다. 작성자 이메일·프로필 사진·고객·세션·댓글 복사본은 자동 활동이나 일반 로그에 넣지 않는다.

### TaskImage · 적용 작업이 소유한 이미지 위치

[AssetLink의 다중 슬롯](ASSET.md)은 순서를 소유하지 않는다. `createBatch`의 작업별 새 file.id와 원 순서, `LocalImageCard`가 여는 참조를 연결한다. 원본 템플릿 첨부나 외부 저장소 주소를 복사하지 않는다. 일반 03은 0건이다.

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId, taskId | ID, ID, ID | 새 슬롯 ID, 같은 공간, 실제 소유 작업. (taskId,W) → Task |
| position | 수 | 적용 당시 첨부 순서. 1부터 양수 CHECK, UNIQUE(taskId,W,position)로 작업당 0..N 순회 |
| scopeKind, refId | AssetScope 기본 WORKSPACE, ID | WORKSPACE 고정 CHECK. 새 첨부 참조 한 건, UNIQUE(refId), FK(refId,scopeKind,W) → AssetLink(id,scopeKind,scopeId) |
| createdAt | 시 | 작업에 독립 연결한 시각 |

적용 T에서 새 작업 생성 → 슬롯 UUID 선할당 → 5-5가 ownerKind=TASK, ownerId=taskId, slot=IMAGE, slotId=id, bindingKind=COPY, boundRevision=0인 새 링크 생성 → TaskImage 삽입·한 작업의 모든 위치와 실제 링크 일치 확인 후 함께 확정한다. 여기서 슬롯은 Task가 발급하는 논리 위치이고 TaskImage는 5-5의 링크 생성 후 기록하는 대응 행이다. 슬롯 ID는 같은 DB 생성기를 미리 호출해 명시 삽입할 수 있다. AssetLink에는 슬롯 역방향 필수 FK가 없다. 중복·다른 소유자·순서 누락·같은 자산 중복은 전체 rollback이다. 이후 위치·참조는 불변이며 가시성은 활성 작업과 링크 상태의 교집합이다. 보존 종료·참조 정리 순서는 9절과 Q-005를 따른다. 이 표는 복사 대상의 사전만 소유한다. 복합 FK만으로 슬롯 소유자는 증명되지 않는다. 복사 전 원본과 새 소유 작업을 고정하고 AssetObject → 관련 AssetLink 순으로 검증한다. 작업별 위치 집합과 그 작업의 ACTIVE IMAGE 링크를 양방향 대조한다. W·taskId·slotId·refId·COPY와 참조된 assetId·버전·허용 상태가 일치해야 한다. 현재 task.revision을 boundRevision과 같게 요구하지 않는다. 02 메타데이터도 같은 일치를 요구하고 잘못된 쌍은 원본으로 우회하지 않는다. 정리가 먼저 DELETING이거나 원본 해제가 먼저면 새 복사 전부 실패, 복사 선행이면 별도 참조가 정리를 막는다. 원본 참조 없이 복사된 링크만으로 유효성을 확인할 수 있다.

### TaskCommand · 원 요청 결합과 확정 결과의 한정 보관

PK·주체·지문·기한·상태 전이·정리 규칙은 공통이다. 아래 동작/대상/결과 조건은 03~08 분기다. 5-11은 같은 표의 8절 분기와 **택일**해 검사한다.

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| workspaceId, membershipId, actorId | ID, ID, ID | 공간과 신청 소속·사람. (membershipId,W) → WorkspaceMember, (actorId,W) → Actor. 두 FK 외에 동일 M 귀속을 application에서 재검사 |
| intentHash | 지문 | Tasks 전용 구분자와 의도 UUID 바이트의 SHA-256. PK(W,membershipId,intentHash). 동작·대상이 달라도 같은 M의 키는 한 자리 |
| operation, state | TaskOperation, TaskCommandState 기본 BOUND | 03 CREATE, 04 EDIT, 05 COMPLETE(해제 포함), 06 ADD_SUBTASK, 07 EDIT_SUBTASK, 08 COMMENT. 진행 상태는 아래 전이표 |
| editField | TaskEditField? | 04의 변경 대상 한 개. TITLE 제목, DESCRIPTION 설명, STATUS 상태, ASSIGNEE 담당, DUE_DATE 기한. RETIRED 전 EDIT에만 필수. 사건 FK 필수 조건을 입력 원문 없이 검증 |
| bindingVersion, keyVersion, bindingHash | 수?, 수?, 지문? | 양수인 규격·키 버전과 서버의 버전별 정규 입력 HMAC-SHA256. RETIRED 전까지 세 값 필수 |
| executionHash | 지문? | BOUND에만 필수. 별도 용도의 서버 HMAC으로 의도 PK·계정·M 및 최초 M 판본·사람 Actor·세션 ID·loginVersion 결합 |
| projectId, taskId | ID?, ID? | 원 P와 원 작업 또는 생성 결과. (projectId,W) → Project, (taskId,projectId,W) → Task(id,projectId,W). 해당 경로·목적의 현재 권한 확인용 |
| subtaskId, activityId | ID?, ID? | (subtaskId,taskId,W) → TaskSubtask(id,parentTaskId,W), (activityId,taskId,W) → TaskActivity(id,taskId,W). 요청 하위 또는 추가 결과, 생성된 사건 |
| taskRevision, detailRevision, subtaskRevision | 수?, 수?, 수? | 확정 직후의 부모·상세·해당 하위 판본. 현재 표시와 구분. 0 이상 |
| effect | TaskEffect? | CREATED 신규, UPDATED 실제 변경, UNCHANGED 유효한 동일 값 |
| createdAt, executeBefore, replayUntil | 시 | 최초 결합·새 실행 기한·결과 확인 기한. 서버가 최초 결정, createdAt < executeBefore < replayUntil CHECK, 연장 없음 |
| endedAt, retiredAt | 시?, 시? | 확정 또는 미적용 종료 시각, 비교·결과 파기 시각. 상태 전이 때만 기록 |

| 허용 전이 | 조건·열 변경 |
| --- | --- |
| 없음 → BOUND | T1에서 검증된 대상·입력과 실행 문맥만 독립 commit. endedAt·retiredAt 없음 |
| BOUND → APPLIED | T2 마지막 조건문 시각이 executeBefore 미만. 업무·필수 활동·결과·endedAt 공동 확정과 executionHash 제거 |
| BOUND → CLOSED | 마감 후 또는 확정 불가한 업무 충돌로 미적용을 입증한 경우에만 같은 의도 잠금에서 종료. endedAt 기록, 실행 지문 제거. 권한 일시 오류·다른 입력·다른 세대·타임아웃·닫기만으로 종료 금지 |
| APPLIED 또는 CLOSED → RETIRED | replayUntil 이상에서 결과·대상 ID·비교값·두 버전 파기, retiredAt 기록. 미정리 BOUND는 먼저 미적용을 확정한다. 재활성화·같은 키 재생성 금지 |

- SQL CHECK로 상태별 NULL 여부를 강제한다. 종료한 세 상태만 endedAt ≥ createdAt 필수, APPLIED는 endedAt < executeBefore. RETIRED만 retiredAt ≥ endedAt 및 replayUntil 이상 필수. RETIRED는 PK·actorId·operation·state·시각만 남긴다. 03~08 분기에서 RETIRED 전에는 projectId 필수, taskId는 미적용 CREATE만 NULL, subtaskId는 EDIT_SUBTASK 또는 적용된 ADD_SUBTASK에서만 필수다. 결과 열(taskRevision, detailRevision, effect)은 APPLIED일 때만 모두 필수, 상세 ≥ 부모. subtaskRevision은 적용된 두 하위 명령에서만 필수다. 그 외 전부 NULL. taskId가 있으면 projectId도, subtaskId 또는 activityId가 있으면 taskId도 반드시 있다. 상태별·동작별 분기를 IS TRUE로 강제한다. 필수 결과가 NULL이면 범위 비교가 UNKNOWN이어도 실패한다. RETIRED에는 editField를 포함한 비교·사업 대상 열이 전부 NULL이다.
- APPLIED 중 CREATE·ADD_SUBTASK·COMMENT는 CREATED, 나머지는 UPDATED/UNCHANGED. CREATE는 두 판본 0, ADD_SUBTASK는 하위 0, 추가·댓글·실제 변경은 상세 ≥1, 부모/하위 실제 변경은 각 변경 판본 ≥1. activityId는 COMMENT, UPDATED인 COMPLETE, UPDATED이면서 editField가 STATUS 또는 ASSIGNEE인 EDIT에만 반드시 존재하고 그 외에는 NULL이다. FK만으로 다른 시점 사건을 구별할 수 없다. T2에서 EDIT 필드·COMPLETE·COMMENT와 사건 종류, 사건의 taskId·actorId·sequence(적용 detailRevision)·업무 시각과 전후 값을 실제 쓰기 집합과 대조한다. 원본이 없는 FK를 BOUND가 요구하지 않는다. 모든 조건은 NULL 분기를 명시해 SQL UNKNOWN으로 우회되지 않게 한다.
- INDEX(W,actorId,createdAt), INDEX(W,projectId,taskId), subtaskId 비NULL 부분 인덱스와 activityId 비NULL 부분 UNIQUE는 보안 조사·참조 정리, BOUND의 executeBefore, APPLIED/CLOSED의 replayUntil 부분 인덱스는 기한 처리에 사용한다. 한 업무에 여러 명령 가능, 같은 사건은 한 명령만 소유한다. 명령은 W와 P 및 W와 작업을 각각 찾을 수 있도록 INDEX(W,taskId) WHERE taskId IS NOT NULL도 둔다. Task의 전역 id와 (id,W)·(id,projectId,W), 하위·사건의 (id,부모,W)는 비부분 유일키다. 결과로 신규 생성한 작업·하위는 해당 CREATE·ADD_SUBTASK의 APPLIED 한 건만 가리키도록 각각 taskId·subtaskId의 해당 조건 부분 UNIQUE를 둔다. 참조 방향은 명령에서 업무로만 둔다.
- bindingHash는 PK·동작·정규 path·제출 필드 집합·각 값의 타입/길이/내용을 고정 순서로 결합한다. 기대 판본, 하위 ID, 05 false, 명시 NULL, 설명 공란, trim한 제목·댓글과 내부 줄바꿈을 구분한다. 헤더 재발급값·request ID·현재 M 판본은 입력에서 제외한다. 실행 문맥은 최초 값으로만 검사한다. 비밀번호·자격·원 키·요청 원문·응답 복사본은 원장에 저장하지 않는다. intentHash 규격은 버전 전환에도 고정한다. 두 용도에 버전별 비밀키를 분리하고 keyVersion으로 한 쌍을 선택한다. bindingVersion은 입력 파싱·명시 여부·ID/날짜/문자열 직렬화·응답 해석 규격을 결정한다. 원 버전으로 비교할 수 없는 기존 키를 신규 등록하지 않는다. 이전 keyVersion과 parser는 해당 비교·실행 수명 종료와 결과 해석 가능성 확인 전 제거하지 않는다.
- 지문과 처리 결과는 업무 이력과 수명이 다르다. 원장에는 최소 수행 증거만 남긴다. 장기 보안 증거가 별도 필수면 T2에 함께 기록하고 단기 결과를 제때 분리 파기한다. 묘비까지 삭제할 때에는 과거 요청을 차단할 세대 구분 등 입증된 방안이 선행돼야 한다. UUID만으로 파기된 옛 키를 알아볼 수 없다. 기한·익명화·키 교체·최종 차단책은 Q-005·026 확정 전 임의 수치나 무기한 보관으로 대체하지 않는다.

<a id="task-atomic"></a>
<a id="db-task-order"></a>
## 3. 직렬화와 복구

[공통 C06](../API-SPEC/COMMON.md)과 [D02](WORKSPACE_TEAM.md), [D04](PROJECT.md)의 순서에 맞춘다. Tasks application이 TransactionManager에서 받은 동일 TransactionContext를 참여 port에 전파한다. domain에는 전달하지 않는다. 아래 R/T1/T2에서 외부 I/O 없음. Task의 후속 화면은 원본을 다시 읽으므로 외부 전달 outbox·발송 실행자 불필요. 내부 기한 정리는 별도 책임. 자산 읽기의 외부 실패는 [5-5](ASSET.md)가 처리한다.

1. 01·02 일반 **R**은 read-only REPEATABLE READ 한 snapshot에서 권한과 원본·표시·참조·집계를 일괄 조회한다. 다른 짧은 READ COMMITTED T(쓰기 없는 잠금 가능 모드)에서 관련 권한·W/M 판본·P·활성 작업·노출할 현재 소속 및 파일 참조·세션을 공유 잠금 후 새 문장으로 대조한다. 이미 포함한 대상의 권한·표시 범위가 달라지면 폐기한다. 본인 M·권한 유효 시 한 번만 R부터 재구성, 재변경은 409 STATE_CONFLICT, 인증 만료 401, 접근 상실은 403/404. 일반 업무값은 snapshot 기준, 응답 전송 후 회수는 다음 접근에서 반영한다. 전역 목록에서도 W 공유만으로 작업 비활성화를 막을 수 없다. 첫 R이 사용한 집합(요약의 기여 행 포함)을 유지하고 아래의 전역 잠금 순서를 따른 PK순 집합 질의로 실제 부모 Task까지 잠근다. 필요한 하위·표시 소속·정의·연결만 함께 대조한다. 담당·표시 판본이나 노출 근거가 달라졌다면 이전 표시를 내보내지 않는다. 잠금 중 새로 발견한 대상은 뒤늦게 추가하지 않는다. 단순 신규 행은 다음 snapshot 대상이다. 일관된 snapshot의 과거 업무값과 현재 인가 상실을 구별한다. 화면별 조립은 하위·이력·파일을 개별 집합으로 읽어 join 곱과 N+1을 막는다. 같은 부모의 이름·기한 변경만으로 이미 계산된 합계를 일부 수정하지 않는다. 시간 합계·파일 바이트는 각각 별도 인가이며 동일 snapshot을 보장하지 않는다.
2. **결과 R**은 위 최신 잠금 T만 사용한다. 원장 예비 읽기로 잠금 집합을 찾고 마지막 한 문장에서 같은 M 귀속의 유일한 사람 Actor와 현재 권한·원장·기한을 함께 판정한다. 집합이 달라지면 원 결과를 버리고 재시작한다. 명령 행에 실행 잠금을 잡거나 키 생성·연장·종료를 하지 않는다. T1 미commit이면 미관측, T2 진행이면 직전 BOUND일 수 있다. 예비 읽기와 마지막 판정 사이에 원장이 생기거나 대상·상태가 달라져 추가 잠금이 필요하면 한 번 다시 읽는다. 반복 변경은 409 STATE_CONFLICT, 잠금 시간 초과는 미관측이 아닌 503 READ_FAILED다. 의도 잠금·원장 FOR UPDATE를 읽기에서 잡지 않는다.
3. 변경 **T1·T2 각각 READ COMMITTED**. 의도 PK 기반 transaction advisory lock(03 T2·5-11 복사 실행은 같은 W의 작업 추가용 잠금도 포함, 의도와 작업 추가 목적은 별도 네임스페이스, 공통 키순 정렬·중복 제거) → User·자격·표시 원본 → W → M·사람 Actor → P → WorkspaceMemberProject → 상태 표시 원본 → 필요한 상위 템플릿/항목 → Task → TaskSubtask → 연결 시간·자산(5-5 순서) → 기기·세션 → 기존 명령 행 → 신규 행·이력. 관련된 것만, 그룹 안은 동일 종류·UUID 바이트순, 복합 키는 열순이다. 선조회로 새로 지정할 사람과 기존 담당, 하위·작업 등 FK 부모까지 확보한다. 앞선 집합이 바뀌면 역순 추가 없이 rollback 후 다시 잡는다. 같은 행은 처음부터 가장 강한 모드 한 번이다. T1과 완료 재생의 기존 업무 행은 공유, T2의 실제 변경 대상만 배타다. 의도 잠금 뒤 원장 상태를 먼저 예비 판독해 모드를 결정한다. 계획과 달라지면 승격하지 않고 다시 시작한다. FK가 암묵적으로 참조하는 기존 부모는 INSERT 전에 같은 순서로 확보한다. 새 행은 외부에 보이지 않으며 자기 T에서 생성 순서를 따른다. W 공유와 권한 변경 측 W 배타로 **없는** 참여 관계도 보호한다. 표시·정의 최초 행은 변경 측도 같은 안정된 부모(User·W 또는 합의한 사전 부모)를 먼저 잠가야 한다. 최초 의도는 해시 잠금 후 전체 PK 대조와 UNIQUE, 생성은 DB PK·순번, 첫 하위와 첫 사건은 부모 배타와 UNIQUE가 최종 방어한다. 새 배정은 후보 계정과 현재 M·참여 근거까지 잠근다. 정지·회수가 앞서면 새 지정 거절, 지정이 앞서면 그 당시 사건과 M 참조를 보존하고 이후 현재 표시만 제한한다. 기존 담당 미제출과 명시 해제에는 과거 M의 활성 조건을 붙이지 않는다.
4. T1·T2 모두 같은 키로 직렬화한 후 원장을 읽고 현재 계정·같은 M·귀속이 유일한 사람 Actor(기존이면 원 actorId와 일치)·요청 경로 및 원 동작/대상 접근을 확인한다. 보존 기한이 지난 행은 아래의 축소 검사만 한다. 보존 상한 → 기존 정규 입력 비교 → 이미 확정한 결과나 종료 → 새 실행 조건 순이다. 과거 담당 참여·이전 판본·이전 표시명은 재생 요건이 아니다. APPLIED는 현재 결과 권한이 있을 때만 동일 status·최소 결과를 반환한다. 16의 일부 사본 종료 시에는 9절의 별도 열람 제한을 적용한다. T1 신규만 현재 입력·부모·대상과 후보를 확인해 결합하고 잠금을 놓는다. T2는 새 transaction에서 잠금을 다시 잡고 BOUND·동일 실행 지문·마감·실제 권한과 필요한 판본을 재검사한다. 새 시도에서 기존 규격이 발견되면 해당 parser로 처음부터 비교한다. 단, RETIRED는 원 P·작업·하위 ID가 없으므로 현재 주체·동일 M·기능과 해당 GET/변경 경로 자체의 접근, 보존한 동작의 명령군까지만 대조하고 410으로 끝낸다. 지운 대상의 일치나 적용 여부를 추정하지 않는다. 파기 뒤에도 operation으로 결과 조회군을 구분한다. 01 result는 03, 02 result는 04~08, 02 cleanup-result는 11, 09 result는 10, 12 result는 13~16이다. 다른 조회군은 404, 변경은 현재 요청 경로 접근 뒤 파기된 키로 새 명령을 시작하지 않는다. 11 종료 대상·16 원 P를 다시 식별할 수 없는 경우의 축소 조건은 API 결과 4항을 따른다. 기한이 지난 미정리 행에도 파기 후와 같은 응답을 쓴다. 다른 M·다른 W에서는 해당 원장을 검색하지 않는다.
5. T2에서 필요한 행을 잠근 뒤 최신 값을 읽어 조건부 변경하고 아래 증거와 결과를 같은 T에서 쓴다. 실효 권한·활성 상태·세션·세대·기한은 대기 후 마지막 문장에서 DB 실제 시각과 변경 후 기대값까지 검사한다. 기대 1행이 0이면 전부 rollback. 원 실행자가 잠금 아래 영구적인 판본·관계 충돌과 미적용을 확인하면 업무 쓰기 없이 CLOSED를 확정하고 해당 409를 돌려준다. 이후 같은 요청은 COMMAND_CLOSED다. 일부 쓴 뒤 실패했다면 먼저 전부 rollback하고 별도 동일 의도 잠금 아래 미적용·종결 사유를 재확인한다. 지연 요청이 다른 확정을 닫지 못한다. 경합으로 미적용을 확정할 수 있는 예는 단조 증가한 기대 판본 불일치다. 잘못된 새 M·일시적 권한 상실처럼 변경될 수 있는 조건은 자동 종결 근거가 아니다. 실행자가 되지 못한 요청이 다른 실행자의 결과를 닫지 않는다. 새 업무를 실행하지 않는 분기(최초 결합·재생·종료)도 마지막 대기 뒤 최신 주체·귀속·세션 유효성과 해당 접근을 검사한다. 이미 커밋된 원 결과를 확인할 때는 현재 요청의 M 판본으로 접근을 검사하고 원 실행 지문 일치는 요구하지 않는다. 이미 업무를 쓴 T2에서 최종 검사가 실패하면 해당 T 안에서 종료 표지만 따로 남기지 않는다. 업무 시각과 명령 적용 시각은 createdAt ≤ 업무 시각 ≤ endedAt < executeBefore 순서로 대조한다. 사용자 요청과 무관한 내부 기한 정리에는 사용자의 현 세션을 요구하지 않는다.
6. 교착·직렬화 중단·잠금 집합 변경은 미확정이 입증된 DB 구간만 같은 키로 최대 한 번 재시도 후보, 이후 일시 실패. 일반 장애는 기존 commit까지만 남는다. commit 불명은 새 연결로 조회부터 한다. 키를 바꾸지 않는다. 실행 마감 이후에는 새 적용 금지, 보존 상한은 실행자·정리자와 무관하게 적용한다. 이전 버전 비교가 불가능하면 재실행 금지. 미확정 T2의 같은 키 후속 처리는 선행 transaction 종료를 기다리고, 조회상 미관측은 미실행 증명이 아니다. 같은 세대 재시도도 T1에서 관측한 BOUND가 T2 진입 전에 종료되면 최신 종결 상태를 따른다. 정지·로그아웃·세대 교체가 앞서면 이전 자격은 거절한다. T2 선행이면 확정 기록은 남고 다시 읽을 때 현재 권한을 검사한다. BOUND 종료 및 결과 파기는 Tasks가 다음 동일 명령 확인 또는 내부 기한 정리 시 같은 의도 잠금 아래 처리한다. GET은 기한을 계산만 한다. 장시간 대기 시 409 OPERATION_PENDING을 반환하고 현재 상태 확인을 유도한다. 마감은 잠금 전 transaction 시작 시각이 아니라 대기 뒤 최종 문장의 실제 DB 시각(예 `clock_timestamp()` 1회, 열과 같은 밀리초 정밀도)이다. 마감 직전 최종 조건을 통과한 T2가 나중에 commit할 수도 있다. 마감만 보고 미적용으로 단정하지 않는다. 기한 정리는 인덱스로 후보 PK만 찾고 행 잠금을 먼저 잡지 않는다. 각 키의 의도 잠금 → 원장 재판독·조건부 종료 → 보존 만료 시 파기를 독립 T로 수행한다. T2 진행 중이면 대기/다음 회차, 선행 확정이면 APPLIED 보존 규칙 적용이다. 장애로 BOUND만 남으면 원 입력 없는 자동 실행은 없다. 같은 원 요청의 유효한 재진입·종결 사유 확인이 없으면 기한 정리가 마감 이후 미적용으로 닫는다. 사용자에게 확정 상태를 제공하는 마지막 검사에서 replayUntil에 도달했다면 현재 경로 확인을 통과한 경우에만 410을 반환한다. 숨긴 대상은 404를 우선한다. 기한을 넘겨 도착한 응답을 막는다는 보장은 없다. 대기 적체·파기 실패는 경보와 재처리가 필요하다.

| 명령과 배타 대상 | 판본·업무 이력·rollback 경계 (모두 T2에서 명령 결과 포함) |
| --- | --- |
| 03 새 Task | P·후보 공유 검사 후 한 행과 순번. 최초 상태/담당을 변경 사건으로 만들지 않는다. 신규 키끼리 동명 허용. 실패 시 번호 공백만 허용 |
| 04·05 기존 Task | ACTIVE와 revision 일치, 실변경만 revision·detailRevision 각 +1, updatedAt. 04 제목·설명·기한은 사건 없음. 상태·담당 변경은 전값과 새 값으로 한 사건 필수. 05는 같은 상태 전이 규칙 |
| 06 Task, 새 하위 | 활성 재확인 후 위치 결정·새 행과 detailRevision +1. 07과 달리 기존 하위 판본 불필요 |
| 07 Task와 해당 하위 | 같은 부모와 하위 revision 비교. 실변경 때만 하위 revision·updatedAt, 부모 detailRevision +1. 제목과 선택을 함께 보내면 함께 확정 |
| 08 Task, 새 활동 | 당시 작업 제목·작성자와 댓글 한 건, detailRevision +1. 별도의 댓글 event나 부모 필드 저장 없음 |

부모 revision과 형제 판본은 독립이다. 같은 작업의 하위·댓글·본문은 부모 행에서 짧게 직렬화하되 각자 자기 기대 판본만 비교한다. 같은 부모 판본에 04·05가 경합하면 먼저 실제 변경한 쪽만 성공한다. 판본이 낡았으면 동일 값이어도 409, 03~08 범위에서 최신에 대한 정상적인 같은 값이면 판본·이력 변화 없이 APPLIED/UNCHANGED다. 5-11 정리도 같은 부모를 잠그고 **확인 당시 자식·댓글까지** 대조할 detailRevision을 인계한다. 정리가 먼저면 이후 확정 차단, 자식·댓글이 먼저면 낡은 파괴적 확인은 갱신한다. 5-11의 11에서 두 판본을 모두 필수로 전송한다. detailRevision은 영속 변경 묶음당 한 번이다. 초기 복사분은 하위·이미지를 포함해 0이다. 07에서 제목과 체크 동시 변경, 04/05와 필수 사건은 각각 +1 한 번이다. 표시 정의·인물 이름·후보·시간·타이머·시계·읽기·실패·재생·동일 값은 증가 사유가 아니다. 향후 첨부 구성 자체를 바꾸는 계약이 생기면 같은 부모와 상세 판본에 참여해야 한다. 독립 시간 저장·권한은 확인 판본으로 보호할 수 없어 각각 별도 최신 검사를 유지한다. 부모 잠금은 이 순서·상세 카운터와 활성 종료 경합에 한정하고 다른 부모의 추가·편집을 공간 단위로 직렬화하지 않는다.

<a id="task-ports"></a>
## 4. 협력과 후속 확인

단일 NestJS modular monolith. presentation은 DTO·HTTP, application은 인가·저장 순서, domain은 작업 상태·전이·검증, infrastructure는 Prisma·SQL·잠금 구현을 맡는다. 아래 이름은 역할 후보이며 상호 repository 공유, domain/application의 HTTP·Prisma·공급자 타입, transaction 안의 독립 commit은 금지한다. 상위 조정자가 필요한 각각의 공개 port를 같은 context로 호출한다.

| 호출자 → 제공자 | 입력 → 허용 결과와 예외 |
| --- | --- |
| Tasks → Auth, Workspace, Profile, Projects.ProjectScope | 서버 주체·W/M·판본·목적·P 및 후보 M 집합 → 현재 자격과 사람 Actor, 권한 범위와 판본, 표시 허용값, 실재 P와 이름. Workspace 참여 판정과 P의 교집합을 쓴다. P 누락·타 공간·후보 하나라도 부적격이면 새 연결 전체 거절. ProjectScope는 Tasks를 역호출하지 않는다 |
| Tasks → 상태 읽기, Assets 참조 읽기 | W와 고정 ID → 5-11 표시 정의와 판본. 정의 미저장 시 현 초기 3종을 사용하고 깨진 정의는 실패 처리. 현재 작업 ID와 W → 살아 있는 TASK.IMAGE의 AssetRef 목록. 메타 조회는 바이트 인가 port를 역호출하지 않는다 |
| 5-11 적용 조정 → Tasks 복사 쓰기, Assets | O+J, 원본 판본·대상 P·검증된 항목 순서 → 같은 T에서 새 작업·하위 ID와 파일 연결 대상으로 인계. 일반 03을 항목별 독립 commit하지 않는다. 생성 원본·순서·기본값은 [복사 인계](../API-SPEC/TASK_API.md#task-consumer)를 따른다. 원본 후속 변경과 무관. 8~9절에서 일괄 결합과 정리 판본 대조 |
| Time → Tasks 작업 검사 | W·현재 권한·P·선택 작업·context → 같은 활성 부모 ID와 현재 제목 또는 거절. 시간 저장은 이 부모의 공유 잠금을 확정까지 유지하고 보관·삭제는 배타로 접근한다. 5-12가 시간 저장 때 당시 이름을 고정한다. 과거 표시 조회에서는 보관/삭제와 접근 실패를 분리한다. Tasks는 시간 저장소를 읽지 않는다. 정리 시 Tasks가 활성 종료를 확정하고 미저장 실행 종료는 9절과 5-12 기기 검사를 따른다 |
| ASSET-02·NAV-02/03 → Tasks 접근/조회 | 주체·허용 W/P·작업·용도·참조 또는 기간 → 실제 활성 부모와 읽기 범위, 검색용 제목·프로젝트명·상태 ID/현재 원명·기한 또는 허용된 활동 투영만. 본문·참조 경로나 과거 권한으로 우회 불가. 최종 바이트는 5-5, 검색·기간·합계와 부분 실패는 5-29가 조정한다 |

모듈 의존은 독립적인 읽기 provider 또는 상위 use case 조립으로 끊는다. 예를 들어 자산 참조 목록 제공과 실제 전송 인가를 별도 adapter로 주입한다. 시간/대시보드가 쓰는 Tasks의 판정 port는 소비자 조정자를 다시 호출하지 않는다. 필수 port 오류는 읽기 실패 또는 T rollback, 독립 탭·파일 바이트 실패는 해당 자료만 재조회한다.

<a id="task-transition"></a>
## 5. 이행·보존과 구현 인계

1. 실제 이행 전 현 스키마와 migration 적용 순서, 같은 이름·제약·구 소비자를 조사한다. 목의 문자열 ID, 복제된 동명 작업, 고정 시각, 제거된 딜 활동, generic 행을 자동 생성·귀속하지 않는다. 승인된 실자료가 있으면 이중 쓰기를 막고 W·P·M·사람 Actor·기존 업무 ID/시간 참조·첨부 권한 대조표와 복구본을 먼저 확보한다. 회수 M도 같은 ID만 보존한다. 고아·중복·이전 판본/사건 순서 불명·불법 날짜·모호한 작성자·누락된 표시 근거는 격리한다.
2. 기존 User→소속 및 W→소속과 소속→Actor·TeamMember의 CASCADE, 기존 generic 참조를 실제 SQL과 재대조한다. D02·D04 비부분 복합 유일 및 참여 무결성 선행 → enum·시퀀스·Task → 하위와 활동 → AssetLink·TaskImage → 명령 → 승인 자료 부모부터 보정 → 모든 UNIQUE·FK·CHECK·인덱스와 다음 순번 검증 → 전용 읽기·쓰기 전환. Task에서 TaskCommand 역참조 없음. 현 Prisma의 일반 관계로 표현하기 어려운 중첩 복합 FK, 조건부 CHECK·부분 인덱스·순번은 별도 SQL과 schema drift 확인이 필요하다. 오염된 기존 행을 의무값의 가짜 기본값으로 채우지 않는다. 승인 데이터는 열거값과 명시 NULL, 제목·댓글·표시 길이, 당시 사건 순서와 detailRevision 하한, 슬롯별 원본·복사 식별자, 이관된 키 충돌을 사전 검사한다. 무근거 활동·과거 성공 명령을 합성하지 않는다. 구/신 쓰기를 막은 상태에서 순번 최댓값 초과로 재개(빈 테이블은 1), FK 참조 수·역방향 링크·권한·복구본을 비교한 뒤 개방한다.
3. 전환 전 실패는 구 라우팅·보존본으로 복구한다. 신규 쓰기 후에는 구형 셀·목으로 역변환할 수 없으므로 쓰기 중단, 원장·신규 변경 보전, 복원본과 증분 대조 및 순방향 수정 뒤 재개한다. 동일 키 차단·기존 시간 및 바이트 참조의 복구까지 점검한다. 구 API는 별도 유지하며 단순 alias·이중 쓰기 금지.
4. 접근 회수·정지·SETTINGS-12 확인만으로 행·시간·파일을 지우지 않는다. 신규 RESTRICT는 상위 물리 삭제도 막을 수 있다. 탈퇴·개인정보 정리와 W 삭제 전에 하위·활동·원장·표시 snapshot·시간·자산·백업까지 보존/익명화 및 해제 순서를 정해야 한다. 보존 의무가 끝나도 업무 참조와 복구 근거를 먼저 대조한다. 보관/삭제를 FK CASCADE로 실행하지 않는다.
5. [작성 규칙](../../DESIGN_WORK_RULES.md#implementation)의 Prisma `/// 기능 : ...`와 migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN`을 위 사전과 맞추고 enum별 뜻·참조와 삭제 의도·인덱스 조회 근거도 한글로 남긴다. 구현 승인 후 schema 검증·생성, 실제 카탈로그 제약·주석·영속성·잠금/동시성·실패 복원·부하를 확인한다. 이번에는 미실행이다.

<a id="db-5-11"></a>
## 6. 5-11 상태·정리·템플릿의 소유권과 물리 사전

2026-12-25 작성 · 2026-12-26 별도 검토 KST · draft · [TASK 09~16](../API-SPEC/TASK_API.md#task-5-11) · [단위 범위](../../DETAILED_DESIGN_PLAN.md#unit-5-11). 이하 2절의 실제 이름·타입 약어·null/기본값·ID 생성·CHECK 및 모든 FK의 RESTRICT/RESTRICT를 그대로 적용한다. 표의 열 묶음은 왼쪽부터 타입·의미가 대응한다. JOINED M·사람 Actor·P·J는 5-4/9 소유다. 상태·원본·업무 전이는 단일 Tasks 모듈 안의 설정/템플릿/수행 작업 application 책임이다. 같은 공간의 원본 변경 순번만 Workspace에 위임한다(9.1절).

- **Task 확장**. 11의 종료 표시로 `endedAt 시?`(업무 종료 시각), `endedByActorId ID?`(당시 사람, (endedByActorId,W) → Actor)를 추가한다. ACTIVE이면 둘 다 NULL, ARCHIVED·DELETED이면 둘 다 NOT NULL 및 createdAt ≤ endedAt AND endedAt = updatedAt AND revision ≥ 1 CHECK(종류별 조건 전체 IS TRUE). INDEX(W,endedByActorId)·INDEX(availability,endedAt) 각각 종료 행만, 참조 검사·보존 대상 분류용. 기한에 의한 자동 삭제 근거가 아니다. 하위·댓글·자동 사건·TaskImage의 원본과 기존 판본 규칙은 유지한다.
- **분리 근거**. 표시를 따로 저장한 적 없는 공간도 작업을 만들 수 있어야 한다. Task.status는 기존 enum 그대로이고 표시 정의는 공간 하나에 최대 한 세트다. 항목은 프로젝트가 없고 프로젝트 작업과 편집·수명·인가가 다르다. 일반 Task에 임의 P나 nullable 부모를 넣지 않는다. 하위와 첨부는 다른 원본에서 ID를 끼워넣지 못하게 하며 정렬·아이템 귀속과 참조 보존을 검사할 수 있게 별도 행으로 둔다. 별도 상태 사전 CRUD, 편집 세션 테이블, 첨부 바이트 복제, 영구 출처 관계는 없다.
- **공통 제약**. 아래 `id`는 모두 단독 UUID PK, W는 필수 ID. W 단독 부모는 Workspace.id를 참조한다. 그 외 같은 공간은 적은 순서 그대로의 복합 FK로 상속한다. 아래 Workspace 소유 원본 변경 순번은 생성·변경 시각을 별도로 저장하지 않는다. 각 업무 순번은 양수, 판본은 0 이상, 추가·변경용 createdAt/updatedAt은 각각 생성/마지막 저장의 시(삽입 시 동일, createdAt ≤ updatedAt). 삭제·회수 시각은 설정할 때만 값이 있다. 시간은 DB UTC instant, 날짜·IANA 변환은 사용자 표시 경계에서만 한다. 제목·원명은 정규화 뒤 비공백과 길이, 설명은 길이 CHECK 및 2절 공통 검사. 판본·순번 초과 시 rollback한다.

### TaskStatusDisplay · 공간 전체의 현재 표시 한 세트 (09·10)

| 열 | 타입·기본 | 의미·결정 주체 |
| --- | --- | --- |
| workspaceId | ID PK/FK | 현재 공간. 행 없음은 판본 0의 초기 투영 |
| todoName, progressName, doneName | 문 각 1~40 | 서버가 고정 ID별로 배치한 trim 원명. 언어별 번역 결과 저장 금지 |
| todoColor, progressColor, doneColor | 문 각 7자 | 같은 ID의 색. 각 열은 01 Definition의 여덟 소문자 코드 IN CHECK. 색 중복 허용 |
| progressFirst | 참 | 첫 ID가 In Progress면 true. false면 To Do. Done은 항상 세 번째 |
| revision | 수 | 최초 저장 1, 이후 저장마다 +1, 양수 CHECK |
| createdAt, updatedAt, updatedByActorId | 시, 시, ID | 최초·최근 저장과 현재 설정의 마지막 수행자. (updatedByActorId,W) → Actor |

PK로 읽고 INDEX(W,updatedByActorId)로 수행자 참조 확인. 비교는 `trim().toLowerCase()` 원명 세 개의 Set 크기 3이다. DB 기본 collation·lower와 동일하다고 가정하지 않는다. 원명 쌍별 이진 동일은 C collation 비교 CHECK, 대소문자·Unicode는 공통 검사기로 이행과 모든 쓰기 경로에서 재검사한다. 표시 행과 저장 근거 모두 없는 정상 최초에만 기본값을 조립한다. 기존·신규 공간 모두 읽기 중 INSERT 금지. 첫 명시 저장 뒤 기본색·기본명으로 되돌려도 행과 단조 증가 판본 유지. 상태 전이와 활동의 당시 이름은 9절. 소문자화는 원문 전체에 ECMAScript 기본 규칙을 사용한다. 서로 다른 원명의 번역 표시가 같아도 병합하지 않는다. JS·서버·이행기의 같은 Unicode 버전에서 앞뒤 NBSP, İ와 i+결합점, 조합/분해 한글, 보조 평면 20/21자, 내부 공백을 비교하고 버전 차이로 기존 중복이 생기면 쓰기 전 격리한다.

### TaskTemplate · 공간의 순서 있는 독립 작업 묶음 (12~16)

| 열 | 타입·기본 | 의미·결정 주체 |
| --- | --- | --- |
| id, workspaceId | ID, ID FK | 묶음과 소속 공간 |
| name | 문 1~120 | Owner의 trim 이름. 동명 허용, 식별은 id |
| position | 긴수 | 공간 내 추가 순서. 13에서 직렬화 후 마지막+1, 최초 1 |
| revision | 수 기본 0 | 이름과 활성 항목 전체의 단일 sourceRevision. 빈 묶음부터 시작 |
| createdAt, updatedAt | 시, 시 | 생성·마지막 이름 또는 항목 확정 시각 |

UNIQUE(id,W)는 항목·명령 참조, UNIQUE(W,position)은 중복 방지와 전체 목록 순서. 1→0..N 항목. 빈 상태도 정상 저장본. 자식 이력이 한 건이라도 있으면 부모 판본은 1 이상이어야 한다. 쓰기·이행·목록/적용 검사에서 교차 행 조건을 확인한다. 항목 수는 현재 활성 행에서 계산하며 항목을 모두 제거해도 묶음은 남는다. 이름은 유일키가 아니다. 템플릿 삭제·복원 전이 없음. 자식 존재에는 제거한 행도 포함한다. 최초 추가는 부모 0→1과 자식 0을 함께 commit한다. 판본 양수인 빈 묶음도 정상이다. 이름만 바꾼 적이 있으므로 판본에서 수량을 역산하지 않는다.

### TaskTemplateItem · 명시 저장하는 원본 한 항목 (12·15·16)

| 열 | 타입·기본 | 의미·결정 주체 |
| --- | --- | --- |
| id, templateId, workspaceId | ID, ID, ID | 항목, 묶음, 공간. (templateId,W) → TaskTemplate |
| position | 긴수 | 부모 잠금 안에서 종료 행 포함 마지막+1, 최초 1 |
| title, description | 문 1~200, 문 0~4000 | trim 제목, 공백·개행 포함 설명 원문. 빈 설명은 빈 문자열 |
| revision | 수 기본 0 | 항목 전체의 편집 판본. 하위 체크·파일 변경 포함 |
| createdAt, updatedAt, removedAt | 시, 시, 시? | 생성·최종 확정, NULL이면 활성. 제거 시 removedAt=updatedAt 및 revision ≥ 1 CHECK |

UNIQUE(id,W), UNIQUE(id,templateId,W)는 자식과 명령 참조. UNIQUE(templateId,W,position)은 추가 순서와 중복 방지, 부분 INDEX(W,templateId,position) WHERE removedAt IS NULL은 현재 목록·건수·적용 대상이다. 제거는 활성 → 종료 단방향으로 표시하고 하위·위치·결과 증거 보존. 기존 제목·순번 재사용으로 묵은 ID를 살리지 않는다.

### TaskTemplateSubtask · 항목에 저장한 하위 제목과 체크 (12·15·16)

| 열 | 타입·기본 | 의미·결정 주체 |
| --- | --- | --- |
| id, itemId, workspaceId | ID, ID, ID | 영속 하위 ID와 원본 (itemId,W) → TaskTemplateItem |
| position | 수 | 해당 항목 내 1부터 추가 순서. 새 입력 순으로 부여 |
| title, completed | 문 1~200, 참 | trim 하위 제목, 원본의 명시 체크값. 새 입력의 화면 초기값 false |
| createdAt, updatedAt | 시, 시 | 항목에 추가·마지막 실제 체크 변경 시각 |

항목 1→0..N. UNIQUE(itemId,W,position)으로 순서·부모 조회, 기존 ID는 PK 조회 후 동일 부모·공간 필수. 기존 제목·부모·순서는 불변. 추가와 체크만 현재 UI에 존재한다. 제거된 항목의 하위는 상위에서 숨기며 독립 재사용·독립 판본·직접 업무 완료 처리 없음.

### TaskTemplateImage · 원본 항목의 첨부 위치와 과거 연결 (12·15·16)

| 열 | 타입·기본 | 의미·결정 주체 |
| --- | --- | --- |
| id, itemId, workspaceId | ID, ID, ID | 영속 슬롯, 같은 공간의 (itemId,W) → TaskTemplateItem |
| position | 수 | 해당 항목 내 추가 순번, 종료 포함 마지막+1, 최초 1. 제거한 위치는 건너뜀 |
| scopeKind, refId | AssetScope 기본 WORKSPACE, ID UNIQUE | WORKSPACE 고정 CHECK. (refId,scopeKind,W) → AssetLink(id,scopeKind,scopeId). 최초 CURRENT 참조 |
| createdAt, removedAt | 시, 시? | 최초 연결과 현재 노출 종료 시각. 종료 시 createdAt ≤ removedAt CHECK |

항목 1→0..N. UNIQUE(itemId,W,position)로 부모와 위치를 검사하고 활성 부분 인덱스 (W,itemId,position) WHERE removedAt IS NULL로 순서대로 읽는다. 종료→활성 금지. AssetLink에서 assetId·버전·이름을 얻으므로 여기에는 복제하지 않는다. 템플릿 → 항목 → 슬롯 ID 선할당 → 5-5 링크 생성 → 위치 행 삽입 순서다. FK만으로 다른 부모의 슬롯 사용을 막지 못해 7절의 양방향 대조가 필수다. TaskImage는 다른 표의 새 슬롯으로, 원본 슬롯이나 항목을 참조하지 않는다.

## 7. 원본 편집·보존과 복사 불변식

1. 13은 이름만 있는 묶음을 독립 확정한다. 14는 표시했던 부모 판본 일치 때 이름만 수정한다. 15의 생성은 부모 존재·현재 O를 확인하고 항목을 추가한다. 수정·삭제는 해당 부모에 속한 활성 ID와 **항목** 판본을 검사한다. 매 성공에 부모 revision을 정확히 1 올린다. 항목은 생성 0, 수정·제거는 +1이다. 10·14·15 수정은 같은 내용을 **새 의도로 실제 저장해도** 목 saveStatuses/rename/saveTask처럼 해당 판본을 올린다. 재생에는 적용하지 않는다. 14가 먼저면 판본이 맞는 개별 15는 바뀐 이름을 덮지 않고 진행한다. 15 선행 시 낡은 14는 재확인한다. 서로 다른 항목과 동시 추가는 부모에서 순차 확정, 같은 항목의 둘째 수정·삭제는 충돌 또는 이미 제거된 대상이다.
2. 15는 기존 항목·하위·위치 전체를 잠가 제출 배열과 맞춘다. 하위는 기존 순서·제목·ID 전부와 새 꼬리만, 기존 체크는 변경 가능하다. 첨부는 현재 assetId→슬롯·참조 대응을 기준으로 유지 부분열과 신규 꼬리만 허용한다. 위치 번호가 비어도 반환은 상대순이다. 변경 없이 유지된 파일은 연결 당시 판본·링크를 보존한다. 누락으로 제거한 **기존 첨부**는 위치 종료와 해당 링크 ACTIVE→RETAINED를 함께 쓴다. 삭제 명령은 활성 위치 전부를 같은 방법으로 끊는다. 저장 전 취소에는 기존 원본을 건드리지 않는다. 기존 하위의 집합·순서·제목은 DB의 정규 저장본과 비교한다. 변경된 체크만 시각을 갱신한다. 항목 자체가 사라졌거나 기대 판본이 다르면 배열의 차이를 제거 의사로 해석하지 않는다.
3. [5-5 수명](ASSET.md)의 TEMPLATE_IMAGE 수신은 별개다. 15에서 같은 W·본인·M·목적·템플릿과 해당 childId 또는 draftId에 결합된 미소모·미만료 STAGED만 신규 허용한다. 해당 자산을 LINKED로 바꾸고 ownerKind=TEMPLATE_ITEM, ownerId=itemId, slot=IMAGE, slotId=새 위치 PK, bindingKind=CURRENT, boundRevision=이번 항목 판본으로 연결한다. 이전 활성 자산은 같은 항목의 현재 대응으로만 유지한다. 대상이 다른 활성·복사·과거 링크, 중복·잘못된 버전은 차단한다. 12·15·16에서 활성 위치 전체 ↔ 해당 소유자의 ACTIVE IMAGE 링크 전체가 1:1인지 공간·종류·ID·참조·자산의 실제 수신 버전과 가용 상태까지 대조한다. 불일치 시 표시/저장/적용을 중단한다. 이행 시도 동일하다. DB 유일성은 같은 부모의 ACTIVE IMAGE별 assetId 한 번까지다. 두 위치 표의 refId UNIQUE만으로 상호 배타가 되지 않는다. 업무 쓰기·정리·이행 모두 잠근 링크의 불변 ownerKind·ownerId·slot·slotId·bindingKind 및 역방향 대응으로 검증한다. boundRevision은 최초 연결 시점이다. 유지한 첨부에 현재 항목 판본과의 동등성을 요구하지 않는다.
4. **16**은 선택한 묶음 revision과 Project.revision을 잠금 후 비교한다. 이름·체크·첨부·제거 어느 것이든 원본이 달라졌으면 새 검토가 필요하다. 활성 항목 0건도 실패다. 활성 항목·하위·첨부를 position 순으로 읽고 전부 재검증한다. 원본의 숨은 항목을 되살리거나 깨진 항목을 건너뛰지 않는다. 03과 공통인 W 작업 추가 잠금 안에서 활성 항목마다 TaskListOrderSeq를 원본 순으로 한 번씩 배정하고 그 대응표로 삽입한다. 대량 INSERT의 반환 순서, 시각, 연속 순번에 의존하지 않는다. 다른 W·취소로 생긴 공백 허용. 같은 W에서 기존 작업 뒤에 한 묶음씩 추가한다.
5. **하나의 T2**에서 새 Task(W,P,실행자 Actor,원본 제목·설명,TODO,기한·담당 NULL,ACTIVE,두 판본 0) → 새 TaskSubtask(새 부모, 제목, 1부터 순서, completed=false, 담당 NULL, 판본 0) → 각 원본의 유효한 LINKED 바이트에 대해 새 COPY 링크와 TaskImage(2절, 항목별 1부터) → 결과 순번 행을 만든다. 작성 당시 원본 체크는 보존하고 실제 수행 상태는 초기화한다. 기존 활동·댓글·시간·원본 PK·임시 ID는 복사하지 않는다. **Task에서 원본으로의 FK 없음**. 호출자는 03을 반복하지 않는다. 새 작업 수·목표 W/P·하위와 첨부 대응·순서·활성 링크·필수 증거·결과 일치까지 한꺼번에 검증한다. 한 건 오류면 이번 T2 전부 rollback, 먼저 저장한 원본과 수신 성공은 남는다. T2가 발급한 슬롯·작업 ID 대응을 원본 position 순서로 대조한다. 두 16 또는 03과 16은 W 추가 잠금 획득순으로 분리되고 서로의 결과·판본을 변경하지 않는다. 사본은 commit 전 11에서 찾을 수 없고 commit 뒤 자체 두 판본으로만 정리한다.
6. 기존 자산은 잠금 뒤 버전이 고정된 바이트의 참조만 늘린다. 원격 읽기나 물리 복사를 T 안에서 수행하지 않는다. 원본 제거·사본 정리는 서로의 슬롯을 끊지 않는다. 5-5의 정리자가 먼저 DELETING이면 새 연결 불가, 참조 확정이 먼저면 ACTIVE/RETAINED 때문에 정리 보류. 원격 수신·검사·삭제의 불명 결과, 처리권 만료·늦은 결과와 공급자 대사는 5-5의 객체 상태와 동일 키로만 처리한다. 불명·실패 자산은 신규 연결하지 않고 공급자 성공 추정·새 업로드 반복 금지. 외부 유실 발견 시 해당 파일 접근을 차단하고 기존 참조를 보존해 대사한다. 이 단위 자체에는 발송·외부 호출·별도 outbox가 없다. 참조 보존에서 RELEASED로의 이행은 5-5 및 Q-005의 별도 해제 조건이 충족될 때만 가능하다. 남은 반대편 참조까지 따라 해제하지 않는다.

## 8. TaskCommand의 추가 분기와 적용 결과

Tasks에서 같은 W·M의 의도 한 자리를 공유한다. 03~08과 입력·기한·실행 세대·정리 절차가 같아 두 원장에 같은 키가 동시에 결합되는 구조를 피한다. 반면 단일 taskId나 검증하기 어려운 JSON 배열로는 16의 여러 결과·대상 공간·순서를 보장할 수 없어 **결과 행만 분리**한다. 아래는 2절 명령의 확장이며 기존 행에 새 필수 부모를 요구하지 않는다.

| 추가 열 | 타입·기본 | 한국어 의미·제약 |
| --- | --- | --- |
| templateId, itemId | ID?, ID? | 원본/생성 묶음 (templateId,W) → TaskTemplate, 대상/생성 항목 (itemId,templateId,W) → TaskTemplateItem(id,templateId,W). itemId가 있으면 templateId 필수 |
| statusRevision, templateRevision, itemRevision | 수? 각각 | 성공 당시 표시 판본(≥1), 묶음 판본(적용은 읽은 원본), 항목 판본(제거 포함). 뒤 둘은 ≥0 |
| resultCount | 수? | 16 확정 작업 수, 양수. 자식 누락·잘림 확인용 |
| applyGeneration | 긴수? | APPLY의 BOUND 동안에만 필수인 W 원본 변경 관찰값(양수). 9.1절에서 최초 1회 고정, APPLIED·CLOSED에서 제거 |

**TaskOperation 추가값과 상태별 CHECK**. 아래 대상은 BOUND부터 CLOSED·APPLIED까지, 추가 결과는 APPLIED에서만 필수. applyGeneration은 별도 실행 조건으로 `(operation=APPLY AND state=BOUND)`와 NOT NULL 여부가 동치며, 표에 없는 대상·결과·editField는 NULL(03~08은 위 추가 열 모두 NULL). effect는 APPLIED에서만 표의 값이다. 2절 중 taskRevision·detailRevision 쌍을 모든 APPLIED에 요구하는 조건은 03~08 안에서만 유효하다. 10·14·15의 동일값 저장도 해당 판본이 변하므로 UPDATED다. 공통 업무 주체·기한·지문·시각·전이는 2절과 같다. RETIRED는 모든 대상·결과·비교 열 제거. 동작별 분기를 `IS TRUE`로 닫고 비교 전에 필수 NOT NULL을 검사한다.

| 동작 | T1부터 보존하는 대상 | APPLIED 추가 열과 effect |
| --- | --- | --- |
| STATUS_SAVE 표시 저장 | W만 | statusRevision, UPDATED |
| ARCHIVE 보관 / DELETE 삭제 | projectId, taskId | taskRevision ≥1, detailRevision ≥ taskRevision, UPDATED. 종료 종류는 동작에서 도출 |
| TEMPLATE_CREATE 빈 묶음 | W만 | templateId, templateRevision=0, CREATED |
| TEMPLATE_RENAME 이름 | templateId | templateRevision ≥1, UPDATED |
| ITEM_CREATE 항목 추가 | templateId | itemId, templateRevision ≥1, itemRevision=0, CREATED |
| ITEM_UPDATE 항목 저장 / ITEM_DELETE 항목 제거 | templateId, itemId | templateRevision ≥1, itemRevision ≥1, UPDATED |
| APPLY 일괄 적용 | templateId, projectId | templateRevision ≥1, resultCount, CREATED |

INDEX(W,templateId,itemId) WHERE templateId IS NOT NULL은 원본 참조 확인, APPLIED인 TEMPLATE_CREATE의 templateId 및 ITEM_CREATE의 itemId 각각 부분 UNIQUE로 한 생성의 증거를 보호한다. 신규 대상이 없는 T1도 성립한다. 11은 불변 부모 P에서 projectId를 서버가 도출한다. 16 결과에 필요한 명령 FK를 위해 UNIQUE(workspaceId,membershipId,intentHash,projectId)를 **비부분**으로 추가한다. 기존 PK는 유지한다. CHECK는 공통 수명 검사 AND (03~08 분기 OR 이 절 동작 분기)로 합친다. 후자에는 subtaskId·activityId·subtaskRevision이 항상 NULL이고 11 외에는 taskId·taskRevision·detailRevision도 NULL이다. RETIRED 분기를 먼저 분리한다. MATCH SIMPLE이 대상 일부의 NULL을 허용해도 CHECK에서 itemId만 단독인 경우와 APPLY의 projectId 누락을 막는다. 단일 키 경쟁·조회·파기 단위를 보존하고 드문 결과 배열만 정규화한다. 명령마다 원장을 나누면 동일 키를 다른 동작에 동시에 결합하지 못하게 할 별도 공통 부모가 다시 필요하다.

### TaskApplyResult · 동일 적용의 원래 순서와 작업 ID 복구

| 열 | 타입 | 의미 |
| --- | --- | --- |
| workspaceId, membershipId, intentHash, projectId | ID, ID, 지문, ID | 원 명령 PK와 적용 P. 네 열 FK → TaskCommand의 위 UNIQUE. 네 열 모두 필수 |
| ordinal, taskId | 수, ID | 원본 활성 항목 순서 1부터, 새 작업. (taskId,projectId,W) → Task(id,projectId,W) |

PK(W,membershipId,intentHash,ordinal), CHECK ordinal>0, UNIQUE(taskId)로 한 복사 작업에 결과는 하나다. PK로 순차 조회·기한 정리, taskId로 역대조한다. 명령이 먼저 BOUND로 존재하고 P가 확정돼 있어 자식 삽입 가능. FK로 명령 종류·상태·완전한 집합까지 검증할 수 없다. T2에서 해당 APPLY에만 **이번에 생성된** 작업 집합과 비교하고 1..resultCount 연속·정확한 대응·다른 동작 0행을 확인한 뒤 마지막 조건으로 APPLIED 전이한다. 결과 읽기도 같은 집합을 검사하며 깨진 결과는 오류로 차단하고 재적용하지 않는다. 실패·CLOSED에는 결과 0건. 기한 정리는 의도 잠금과 같은 순서로 결과 행을 먼저 없애고 같은 T에서 명령을 RETIRED로 바꾼다. 업무 작업·순서·파일은 지우지 않는다. 결과 보존은 원본/작업 보존 정책을 결정하지 않는다. INSERT·변경·파기는 원 명령을 먼저 잠그는 단일 쓰기 경로로 제한한다. T2의 마지막 CAS에서는 전이 예정인 APPLY를 APPLIED로 놓고 이번 생성 수를 resultCount로 사용해 검사한다. commit된 결과 읽기·이행에서는 저장한 상태와 수를 쓴다. 두 경우 모두 명령별 LEFT JOIN으로 count(ordinal)·min·max를 비교한다. APPLIED APPLY만 양수 count=resultCount, min=1, max=resultCount(각각 NOT NULL), 나머지는 count=0이다. PK로 중간 중복을 배제한다. 빈 결과를 내부 JOIN으로 놓치지 않는다. 저장 중 BOUND에 자식을 먼저 넣으므로 행별 즉시 CHECK로 이 조건을 걸지 않는다. DB 단독 보장이 필요하면 양쪽 변경에 대한 지연 제약 트리거를 별도 SQL에서 검증한다. 대량 결과에 행마다 전체를 다시 세는 구현은 피한다. 복사 결과의 ordinal 순서로 본 Task.listOrder도 엄격히 증가해야 한다. 대응 행은 확정 뒤 불변이고 기한 정리 외 변경을 허용하지 않는다. 명령과 자식의 동시 정리 도중 서로 다른 snapshot의 수·ID를 조합하지 않는다.

## 9. 명령·잠금·조회·이행 조건

### 9.1 공통 절차의 구체화

- [5-10과 공유하는 3절](#db-task-order)의 업무 조회 R, 결과 R, 두 READ COMMITTED T와 마지막 조건문을 적용한다. 명령 PK와 실행 지문은 03~08과 동일하다. 10·11·13~16은 단일 행 수정도 결과와 공동 확정하므로 모두 T다. 명령·업무·보안 증거를 구별한다. 원장과 종료 행은 최소 책임 증거다. 장기 보안 이력을 요구하면 같은 T에서 별도의 승인된 증거만 기록한다. 일반 활동에 설정값·템플릿 본문·정리한 제목·이메일·파일명·키를 남기지 않는다.
- 순서는 의도들(16 T2는 03과 같은 W 작업 추가 키, 13 T2는 별도 W 묶음 추가 키를 포함해 3절처럼 정렬) → 계정·자격·표시 → W → M·Actor → P·접근 관계 → 상태 표시 → 묶음 → 항목 → 원본 하위 → 원본 위치 → Task → TaskSubtask → TaskImage → 필요한 시간 원본 → AssetObject → AssetLink → 기기·세션 → 기존 명령 → 신규 데이터·증거다. 종류 내 UUID 순과 집합 변경 재시작은 3절 기준. 기존 부모의 공유 잠금은 FOR SHARE, 변경·종료에는 FOR UPDATE. FK와 현재 표시 접근에 필요한 기존 부모까지 먼저 잡고 잠금 이후 **새 문장**에서 집합과 조건을 다시 대조한다. 새 ID·행은 자기 T 안에서만 보인다.
- T1은 동작별 최신 권한과 신규 대상·형식·관계를 확인한 뒤 원 의도를 독립 결합한다. bindingHash에 동작·path·기대 판본·입력 자료형/순서·명시 여부를 포함한다. 10의 원명·색·순서, 11 두 판본과 행동, 15의 신규 키/기존 ID·false·빈 배열·공백·assetIds 순서와 X-Asset-Draft, 16의 두 원본 판본을 생략하지 않는다. 서버의 applyGeneration은 실행 조건으로만 관리한다. 입력 자체나 비밀은 보관하지 않는다. 같은 의도 잠금에서 기존 상태를 먼저 판독하고 실행과 결과 접근을 구분한다. APPLIED 조회·재생은 원래 전제(활성/당시 판본/임시 자산)로 되돌리지 않는다. 5-10과 동작이 다르면 새 명령 생성 금지.
- T2에서 원 실행 지문·기한·현재 권한·모든 행을 다시 읽고 아래 조건부 변경을 한다. W·M·유일한 사람 Actor·필요한 P/J, 세션·loginVersion·계정 정지/회수, 생성/변경 후 판본과 집합, 명령 BOUND와 실행 기한을 최종 판정한다. 15는 새 수신 각각의 원래 기한도 **소모 전 고정**하고 마지막 DB 실제 시각이 모두 미만이어야 한다. 조건 실패 시 전부 rollback한다. 실행 직전의 판본·권한과 변경 뒤의 기대 상태를 혼동하지 않는다. 계정 정지·세션 종료·소속 변경자가 먼저 잠가 확정하면 낡은 실행 차단, 업무가 먼저면 결과 보존 후 현재 자격으로만 다시 조회한다. APPLY는 최종 CAS에서 applyGeneration도 NULL로 한다. 미적용 종결도 함께 지운다. 아직 BOUND인데 내부 순번이 바뀌어 재제시 불가라면 결과 GET은 변경하지 않는다. 원 실행자의 종결 또는 동일 의도 잠금 아래 내부 마감 처리의 CLOSED를 확인할 때까지 자동 재적용하지 않는다.
- 적용 집합이 큰 경우 사전 대상 추출 → 정렬 잠금 → 최신 건수·바이트 메타·판본 재대조 → 묶음 단위 INSERT/검사로 왕복을 줄인다. 중간 flush는 가능하지만 구간별 commit은 불가하다. 순번·기한·메모리·응답 크기·잠금 시간 한계 내 전체 성공을 입증하지 못하면 등록을 열기 전 Q-026에서 허용 범위와 거절 조건을 정한다. FE에 없는 개수 제한이나 비동기 부분 성공을 가정하지 않는다.

<a id="apply-generation"></a>
#### WorkspaceTaskSourceRevision · 같은 공간의 적용 중 원본 변경 감지

5-11에서 추가하는 **Workspace 소유**의 기술용 행이다. Workspace가 제공하는 공개 application port를 Tasks·Projects·시간 저장 조정자가 각자의 동일 TransactionContext로 호출한다. 입력은 인가한 W와 아래 동작 분류, 반환은 내부 기준값 또는 일치/증가 성공이다. Workspace는 업무 모듈을 역호출하지 않는다. 시간 행·태그·보드·보이지 않는 대상 ID를 Tasks로 넘기지 않는다.

| 열 | 타입·기본 | 한국어 의미·제약 |
| --- | --- | --- |
| workspaceId | ID PK/FK | Workspace.id → 도입 후 공간마다 1행(역방향 필수성은 생성 T·이행 대사로 검증), 두 참조 동작 RESTRICT. W 단건 비교·증가만 있어 PK 외 인덱스 없음 |
| generation | 긴수 | W 생성 또는 최초 도입 이행 시 1, 이후 원본 확정 건당 +1, 양수 CHECK. 외부 표시·업무 판본·권한이 아님 |

도입 후 새 W를 만드는 Workspace port가 같은 T에서 W 다음에 초기 행을 넣는다. 초대 수락·재로그인은 기존 값을 보존한다. 기존 W는 쓰기 동결 중 빈 공간까지 선채움한다. 신규 결합 또는 관련 저장에서 누락·초과·복원에 따른 역행을 발견하면 실행을 차단한다. 최초 저장과 표지 유실을 혼동해 1로 재생성하지 않는다. 현재 값만 필요하고 사건·시간은 각 원본과 명령이 기록한다. 재생 기간 동안 삭제·초기화·감소 금지, W 제거 전 미결 명령 대사와 보존 판단 필요. W 자체를 매번 갱신하면 소속 검사 잠금과 충돌하고 ProjectBoard를 쓰면 무관한 보드 편집과 판본·잠금 순서가 얽힌다. 별도 PK 한 행으로 분리한다. 백업 복원·누락·역행 때는 공간별 증가자와 16의 신규·재개를 모두 멈춘다. 기존 관찰값·발급 상한·미완료/확정 명령과 복원 이후 손실 구간을 대사한다. 이전 관찰값이 다시 일치할 수 있으면 그 값을 재사용하지 않는다. 이전보다 큰 검증된 값과 과거 의도 차단을 확보한 뒤 함께 열고 증거 부족·범위 소진은 전환 차단이다. 시간 건수나 마지막 entryOrder로 대체하지 않는다.

1. **관찰 시작**. applyTaskTemplate은 제출 때 현재 두 store.version을 읽는다. 미리보기부터의 타 대상 변경은 비교하지 않는다. 선택한 묶음과 P는 각각 화면에서 본 판본을 T1·T2에 검사한다. 16의 새 T1은 인증된 요청의 첫 비잠금 읽기에서 현재 계정·소속·공간으로 범위를 제한해 W 기준을 보관한다(의도 잠금 대기 전, 외부 반환 금지). 현재 O·J·대상·활성 항목과 기준 존재를 확인하고 새 BOUND에만 이를 쓴다. 기존 의도에는 다시 채우지 않는다. 같은 처리 안에서 잠금 재시도 시 처음 관찰한 값을 유지한다. T1 자체가 끝내 rollback되면 결합 전이다. 이미 APPLIED면 이 비교를 다시 하지 않는다.
2. **증가 주체**. 13~15와 PROJECT-03~07의 새 성공(이름·설정·이동·태그 등 목 edit가 publish하는 동일값 확정도 포함), 같은 W에 처음 확정한 프로젝트 시간 추가(appendTime)는 각 업무 T에서 정확히 한 번 증가한다. 사전 고객 저장, TASK-03~08·10·11·16, 이미 저장한 시간이나 명령의 재생, 실패·취소·읽기·화면 시나리오 변경은 제외한다. 권한 변경은 W·M·P·J와 세션의 실제 잠금·재검사로 통제한다. 별도 accessRevision·보드 판본·Project.revision을 이 목적만으로 올리지 않는다. [시간 T2](TIME.md#time-atomic)는 수행 방식과 무관하게 첫 확정에만 이 port를 호출한다.
3. **확정 순서**. 각 증가자는 9.1의 기존 잠금·업무 쓰기·결과 준비 뒤, 마지막 권한·시각·명령 CAS 직전에 해당 W 행을 원자적으로 +1한다. 오버플로 전제와 W를 조건으로 UPDATE 1행을 요구한다. 행 누락·범위 초과는 관련 저장까지 rollback한다. 16 T2는 같은 지점에서 이 행을 FOR SHARE 후 **새 문장**으로 BOUND 기준과 비교하고 commit까지 유지한다. 증가자가 먼저면 다르므로 복사 전체 rollback, 3절에 따라 원 의도에서 단조 변화·미적용 재확인 후 CLOSED와 409. 16이 먼저면 증가자가 기다렸다 다음 변경으로 확정한다. 롤백된 증가는 보이지 않는다. 이 순번으로 추가되는 대기는 같은 W의 마지막 구간이다. 앞선 원본·세션 잠금에 따른 대기는 별개다. 이 행 이후에는 이미 확보한 행의 검사·CAS 외 상위 잠금이나 외부 호출을 추가하지 않는다. FK 부모 W도 선확보한다.

   G31의 다른 묶음 생성과 P 판본이 움직이지 않는 시간 추가까지 감지한다. 이전의 전체 집합 해시·선두 비교용 advisory 잠금 제안은 폐기한다. 전수 정렬·직렬화·빈 집합 추정이 없고 각 단계에서 W 키 한 행만 비교·변경한다. 원본과 복사 결과 자체는 여전히 크기에 비례한다. 03/16 순서용 잠금과 의도 잠금은 유지한다. 같은 W의 다른 저장으로도 재확인이 생기는 비용과 일반 충돌 응답이 변경 유무를 암시하는 범위는 Q-003·026에서 확인한다. 모든 쓰기 경로의 참여, 기한과 잠금 대기, 5-12 추가 확정 협력(Q-009)을 입증하기 전 16 개방을 보류한다.

#### 확정 결과와 잠금 경계
10·11·13~16 결과 접근은 같은 W·M·Actor·O와 원 접근 범위를 확인한다. 16의 결과 GET과 완료 POST 재생은 모두 예비 조회에서 복사한 작업 전체를 찾아 P 다음 해당 Task들을 공유 잠금하고 마지막 문장에서 원장·정렬 결과·건수와 **각 작업의 현재 가시성**을 대조한다. 일부가 비활성이면 원 APPLIED·순서는 보존하되 새 업무 실행 없이 POST 재생은 충돌, 12는 확정 사실만 준다. 원본 항목이 없어졌다는 이유만으로 사본 결과를 잃지 않는다. 원장/대응 행 자체가 손상되면 복구 전 읽기 실패다. 11은 비활성 부모라도 원 명령과 경로가 일치하는 제한된 결과만, 03~08은 기존 활성 조건만 적용한다. 예비 읽기가 BOUND이고 최종 상태가 APPLIED로 바뀌어 새 작업 잠금이 필요하면 기존 T에서 뒤늦게 잡지 않고 3절처럼 다시 시작한다. 확정 판정은 같은 마지막 문장의 결과로 한정한다. 읽기 중 파기·접근 변경도 이 절차를 거친다. 결과 GET으로 BOUND 종료나 파기를 진행하지 않는다.

| 경로 | 최종 잠금·확정 지점 | 함께 실패하거나 독립적으로 남는 것 |
| --- | --- | --- |
| 09·12 | 읽기 전용 REPEATABLE READ의 표시·목록/원본·자산 snapshot 후 3절의 별도 최신 권한 검사. 09는 W 공유 후 표시 행 또는 부재와 판본 재대조, 12는 응답에 포함된 부모와 노출할 링크 공유, 자식 집합 변경은 부모 판본으로 감지 | 깨진/종료된 노출 대상은 재구성 또는 거절. 새로 추가된 일반 목록 행은 다음 조회. 결과 GET은 별도 결과 R, T1·T2 없음 |
| 10 | 표시 행 있으면 W 공유·표시 배타로 revision 일치 UPDATE. 최초만 처음부터 W 배타로 부재 재확인 후 expected=0 INSERT와 PK. 변경 전 조사와 다르면 역순 승격 없이 다시 계획 | 04/05의 상태 사건은 W 공유와 표시 행 공유(부재는 W로 보호) 후 당시 이름을 고정한다. 활성 전환과 사건은 같은 T에서 확정한다. 10이 먼저면 새 이름, 사건이 먼저면 옛 이름. 고정 ID 저장 자체를 이전 표시 판본만으로 거절하지 않는다 |
| 11 | P·J 공유, Task 배타 후 ACTIVE·두 판본 일치 시 한 행만 종료하고 둘 다 +1. 삭제는 위치·파일 전부 잠가 해당 COPY 링크만 RETAINED. 보관은 링크를 일괄 종료하지 않고 비활성 부모로 인가 차단 | 04~08이 실제 변경을 먼저 확정하면 이전 확인 무효. 11 선행이면 새 변경·재정리 불가. 하위·사건·위치·기존 M/Actor 보존. 다른 작업·원본과 별도 문서 snapshot 불변 |
| 13·14 | 13 T2는 W 공유와 묶음 추가 전용 transaction advisory 잠금으로 부재·동시 목록 추가 보호(일반 03·16 추가와 구분, 최신 MAX 뒤 +1 및 UNIQUE), 14는 묶음 배타와 부모 판본 조건 | 13 이후 항목 저장 실패·취소도 빈 묶음 보존. 14는 항목을 다시 저장하지 않음 |
| 15 | 묶음 배타 후 해당 항목·변경 행과 자산에 필요한 잠금. 기존은 활성 및 항목 판본 일치, 신규는 잠근 묶음의 다음 순번과 신규 ID. 원본 하위·위치·링크·부모 판본과 결과 한 T | 신규/기존 어느 한 파일만 부적합해도 이전 체크·위치·링크까지 원상태. 이미 성공한 임시 업로드는 독립 수명 |
| 16 | O+J·P·묶음과 활성 원본 전체 공유, 5-5 신규 참조용 자산 잠금. 7절 전체와 8절 결과를 공동 확정 | 14/15 선행이면 낡은 sourceRevision 거절. 복사 선행이면 이후 이름·구성 변경은 새 사본에 무관. 동일 의도는 원 결과 한 묶음, 다른 의도는 원본·대상 재검사 후 추가 |

### 9.2 업무 종료와 소비 port

- 11만 ACTIVE→ARCHIVED(보관) 또는 ACTIVE→DELETED(삭제 확인) 가능하다. 서로 전환·역전·재활성 불가. 종료 후 01~08·검색·최근·프로젝트·활동·집계·선택지·실제 파일은 비노출. 이미 발급된 명령의 처리 증명은 API의 제한된 분기만 가능하다. 11은 댓글·하위·본문 실변경마다 오르는 detailRevision과 부모 revision을 메뉴 시점에 고정하고, 서버는 두 값을 T2의 Task 배타 잠금 뒤 최신 행과 비교한다. 예컨대 (3,7) 뒤 댓글이 먼저면 (3,8)이므로 정리 0건이다. 정리가 먼저면 (4,8) 비활성으로 댓글도 실패한다. 부모를 잡은 뒤 다시 읽으므로 댓글 INSERT 자체를 사전에 셀 필요가 없다. 현 작업 첨부는 16에서만 생성해 불변이다. 향후 독립 수정 경로가 생기면 같은 잠금과 상세 증가부터 재검토한다. 표시 설정·시간·권한 변경은 이 판본으로 감지하지 않는다. 04/05 상태·담당 변경과 자동 활동은 합쳐서 두 판본 각 1회, 06/07 실변경과 08은 상세만 1회 증가한다. 03~08의 무변경·결과 재생, 다른 작업, 10·원본 15·시간 저장은 어느 쪽도 올리지 않는다. 권한 회수는 판본과 별개로 우선 검사한다. 보관도 COPY의 실제 바이트 제공을 즉시 막으며, 종료 전 마지막 표시명·과거 Actor와 사건은 노출과 별개로 남긴다.
- 5-12와의 경계는 4절 Time → Tasks port다. 시간 저장자가 W·P·작업 일치와 현재 권한을 잠금 안에서 확인하고 Task 공유를 유지한 채 당시 제목·시간·금액을 같은 T에 확정하면, 이후 11은 이를 보존한다. 정리 선행이면 새 시간 연결을 거절하고 작업 없는 기록으로 바꾸지 않는다. 완료 DONE은 ACTIVE이면 이 금지 사유가 아니다. 이미 저장된 프로젝트 누계·미청구·청구 편입과 별도 snapshot에는 영향이 없다. 시간 읽기 권한이 있을 때만 활성은 현 제목, 종료는 당시 저장명과 링크 불가를 돌려준다. 접근 상실·장애를 종료로 해석하지 않는다. Time 저장자가 Task 공유를 얻기 전에 Task 배타 정리가 끝나면 잠금 대기 뒤 최신 행을 다시 보고 전체 신규 저장을 거절한다. 먼저 확정한 시간의 응답을 잃은 경우 시간 측이 동일 의도·현재 시간 조회권으로 결과부터 확인한다. 재생을 신규 연결 조건으로 막거나 정리 요청자가 시간 확정을 추정하지 않는다. [TimeTracking의 처리 순서](TIME.md#time-atomic)에서 최초 저장과 재생을 가른다. 시간 노출과 작업 표시를 독립 검사한다. 작업만 표시 불가인 경우 원본 taskId는 보존하고 [시간 DTO](../API-SPEC/TIME_API.md#time-read)에서 숨긴다.
- 서버 추적 타이머는 현 범위에 없다. 11은 시간 행·시간 합계를 갱신하거나 미저장 초를 등록하지 않는다. 기기 실행은 commit 관찰 이후의 화면 협력이다. 같은 W·P·작업의 실행만 무효화한다. 여러 기기의 즉시 종료를 DB T로 보장하지 않는다. 다른 기기는 문맥 재진입·포커스 복귀·저장 전 최신 유효성 확인과 서버 저장 차단이 필요하다. 진행 중인 시간 저장 결과는 별개 키로 대사한다. 다중 실행·종료 전파·만료·재시작은 [시간 FE](../API-SPEC/TIME_API.md#time-fe)와 Q-009의 후속 검증을 따른다.
- Tasks의 상태 읽기(W→3종·판본), 템플릿 원본 읽기(W·묶음·판본→순서 있는 검증 집합), 복사 쓰기(W·P·수행자·집합→새 작업/슬롯), Assets 연결·보존(W·주체·위치·목적·원본→참조)을 동일 application context로 조립한다. ASSET-02는 Tasks의 원본/사본 접근 port에서 활성 소유자와 실제 슬롯을 확인한다. 4절의 역호출 금지와 마지막 바이트 검사 유지. NAV-02/03에 작업 공개 투영만 제공하고 시간·검색·Assets의 repository를 직접 공유하지 않는다.

### 9.3 도입과 복구

현 Prisma에는 이 전용 원본도 5-10 후보도 없다. 5절 경로에서 generic ObjectDefinition/AttributeDefinition/RecordDefinition·제거한 DealActivity·목 배열을 자동 이관하지 않는다. 5-4의 User/Workspace→WorkspaceMember CASCADE 및 Actor 관계는 종료 동작으로 실행하지 않는다. 새 RESTRICT는 물리 부모 삭제를 막을 수 있어 탈퇴·공간 삭제 전에 익명화·백업·참조 정책과 함께 확인한다.

1. 원본 데이터가 있으면 W·M·Actor·P·권한, 최초 설정 3종·길이·팔레트·순서, 종료 증거·판본, 항목과 하위 ID/순번·파일 버전·실제 저장 위치·고아·중복을 대조한다. 항목이 존재하는데 부모 판본이 0인 자료 등 정합성이나 기준을 입증하지 못한 자료는 격리한다. 비어 있는 공간은 표시 판본 0·빈 목록이다. 상태 초기값을 실사용자 변경으로 이관하지 않는다.
2. 5-4/5/9 부모와 비부분 참조 키·5-10 구조를 먼저 확인한다. 실제 구 규격이 있으면 쓰기·파기를 동결하고 백업한다. 기존 APPLY BOUND를 현재 순번으로 채우지 않는다. 구 처리로 종결하거나 마감 후 미적용을 입증한다. 진행 중인 구 결합이 없고 확정 결과를 구 규격으로 읽을 수 있어야 전환한다.
   - 새 enum 값은 사용 전 별도 반영·commit한다. 원장·Task의 신규 열은 우선 nullable로 추가한다. 설정·묶음 → 항목 → 하위·위치 → 원장 복합 유일키 → 적용 결과 순으로 만든다. 실제 자료 검증·보정 후 구 CHECK와 새 분기를 하나의 전환 T에서 교체하고 각 상태의 NULL·FK와 제약 검증 후에만 쓰기를 연다. 부분 유일·부분 인덱스·CHECK는 별도 SQL 대조, ORM 관계·중첩 생성·제약 이름·버전별 표현과 drift는 구현 검증 대상이다.
   - 순번 표 생성 → 신규 W 생성 경로의 초기 행 참여와 기존 W 전수 선채움 → 증가자 전 경로 전환 → 대사 순서를 지킨다. 과거 순번이 있으면 초기화하지 않는다. 전환 중 이전 쓰기 우회나 복원 누락이 있으면 16을 열지 않는다.
3. 판본·상태·순서·작업 수·현재/보존 링크와 바이트·원장 기한을 대조하고 구 parser·응답 판독·키·결과 읽기를 먼저 확보한 뒤 쓰기를 연다. 개방 전 실패는 신규 경로 중단과 백업 복원, 개방 후에는 신규 종료·사본·결과를 읽지 못하는 구 버전으로 단순 회귀하지 않는다. 쓰기 동결 후 DB·시퀀스·저장소 버전·마감·재전송 증거 대사와 전진 복구가 필요하다. 보존 종료 승인 전 자동 purge 금지. 종료 승인 후에도 결과·위치 등 자식 FK를 먼저 정리하고 별도 참조가 남으면 바이트 삭제를 막는다. 제약·주석과 실제 카탈로그 대조는 5절 기준이다.

### 2차 보완 · 5-10과 5-11의 실제 변경 단위

- [제한 진입점](COMMON.md#work-commit)은 03 부모 1, 04·05 실변경 부모 두 판 +1과 상태/담당 변경에 한한 사건 1, 06 새 하위 1, 07 실변경 하위 1과 하위 판 +1, 08 댓글 사건 1을 대조한다. 06·07 실변경·08은 부모 상세만 +1이다. 04·05·07의 동일 값은 낡지 않은 경우만 원본·사건 변화 0이다. 상태/담당 사건은 해당 작업과 실제 변경 전후를 일치시키고 같은 시각에도 sequence로 정렬한다. 필수 보안 이력과 사용자에게 노출될 활동은 독립이다. 현재 후보에서 빠진 과거 담당자의 유지와 새 지정은 구별한다.
- 09·10 가상 0은 W에 최초 10의 실재 근거도 없을 때만 가능하다. 명시 저장은 기본값 그대로여도 1이다. 최초 10의 공간·판과 마지막 성공 판을 보호된 이력에서 보존해 명령 결과 정리 후에도 확인한다. 승인한 이행 기준을 포함해 저장 행이 없거나 판이 역행하면 09·10·상태 사건에서 기본값으로 재생성하지 않는다. 이 확인은 기존 W·표시 잠금 순서를 따른다. 표시 변경으로 작업 판이나 적용 순번은 올리지 않는다.
- 11은 이전 두 판·수명과 종료 후 판을 함께 검증한다. 하위·댓글 선확정이면 이전 확인은 실패한다. 보관·삭제 뒤 업무 읽기·실행 중 타이머 저장은 금지하되 기존 시간·종료 표지·성공 사실은 남긴다. 일반 작업 일괄 정리·일괄 상태 변경 API를 추정하지 않는다.
- 13~15는 변경된 묶음·항목·배열·위치·슬롯과 W 순번의 실제 차이를 확인한다. 16은 잠근 활성 항목의 원본 순서를 1..n으로 다시 매겨 (순번,원항목,새 Task), 각 하위와 파일 위치의 원천→새 ID 대응을 쓰기 전에 정한다. INSERT RETURNING 순서를 믿지 않고 Task·하위·TaskImage·독립 ACTIVE·TaskApplyResult를 예상 집합과 각각 대조한다. 무관한 기성 행 연결·같은 수의 교체·하위 누락도 실패다. 마지막 W 순번과 권한 재검사까지 같은 T다. 결과 파기 후 대응 증거는 최소 범위로 분리한다. 항목 수 2, 하위 2+1, 파일 1+1이면 2/3/2/2/2행, 두 번째 파일 실패면 이번 확정 모두 0이다. 원본 제목·이미지 변경이나 원본 접근 회수는 사본의 현재 권한이 아니다.
