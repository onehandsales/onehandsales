# D05 · 수행할 일과 변경 이력

2026-12-24 KST · **[5-10 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-10-review-20261224)** · draft · [단위](../../DETAILED_DESIGN_PLAN.md#unit-5-10) · [TASK 01~08](../API-SPEC/TASK_API.md) · [미결](../../OPEN_QUESTIONS.md#tasks-5-10)

[DB01~08](COMMON.md) 적용. 이 파일에서 **5-10**은 Tasks의 Task, TaskSubtask, TaskActivity, TaskImage, TaskCommand 및 읽기·확정 경계를 소유한다. **5-11 미작성**. 상태 표시 설정, 보관·삭제 전이와 템플릿 원본·적용은 연결 확인 대기다. 아래 활성 조건과 복사 대상 규격만 먼저 맞춘다. 물리 변경·실행 결과가 아니다.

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
- 세 상태 모두 생성 가능하고 활성 중 04로 서로 전환 가능하다. 05는 true → DONE, false → TODO. 전환 전 진행 여부·표시명과 무관하다. 해제는 In Progress 복원이 아니다. 5-11만 ACTIVE에서 보관 또는 삭제를 조정한다. 활성 해제는 같은 부모 잠금에서 두 판본을 올린다. 01~08은 비활성 변경·복원 불가. 상세 보존·정리 시각과 실제 물리 파기 조건은 5-11·Q-005에서 확인한다.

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

적용 T에서 새 작업 생성 → 슬롯 UUID 선할당 → 5-5가 ownerKind=TASK, ownerId=taskId, slot=IMAGE, slotId=id, bindingKind=COPY, boundRevision=0인 새 링크 생성 → TaskImage 삽입·한 작업의 모든 위치와 실제 링크 일치 확인 후 함께 확정한다. 여기서 슬롯은 Task가 발급하는 논리 위치이고 TaskImage는 5-5의 링크 생성 후 기록하는 대응 행이다. 슬롯 ID는 같은 DB 생성기를 미리 호출해 명시 삽입할 수 있다. AssetLink에는 슬롯 역방향 필수 FK가 없다. 중복·다른 소유자·순서 누락·같은 자산 중복은 전체 rollback이다. 이후 위치·참조는 불변이며 가시성은 활성 작업과 링크 상태의 교집합이다. 보존 종료·참조 정리 순서는 Q-005와 5-11에서 확인한다. 이 표는 복사 대상의 사전만 소유한다. 복합 FK만으로 슬롯 소유자는 증명되지 않는다. 복사 전 원본과 새 소유 작업을 고정하고 AssetObject → 관련 AssetLink 순으로 검증한다. 작업별 위치 집합과 그 작업의 ACTIVE IMAGE 링크를 양방향 대조한다. W·taskId·slotId·refId·COPY와 참조된 assetId·버전·허용 상태가 일치해야 한다. 현재 task.revision을 boundRevision과 같게 요구하지 않는다. 02 메타데이터도 같은 일치를 요구하고 잘못된 쌍은 원본으로 우회하지 않는다. 정리가 먼저 DELETING이거나 원본 해제가 먼저면 새 복사 전부 실패, 복사 선행이면 별도 참조가 정리를 막는다. 원본 참조 없이 복사된 링크만으로 유효성을 확인할 수 있다.

### TaskCommand · 원 요청 결합과 확정 결과의 한정 보관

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

- SQL CHECK로 상태별 NULL 여부를 강제한다. 종료한 세 상태만 endedAt ≥ createdAt 필수, APPLIED는 endedAt < executeBefore. RETIRED만 retiredAt ≥ endedAt 및 replayUntil 이상 필수. RETIRED는 PK·actorId·operation·state·시각만 남긴다. 그 전에는 projectId 필수, taskId는 미적용 CREATE만 NULL, subtaskId는 EDIT_SUBTASK 또는 적용된 ADD_SUBTASK에서만 필수다. 결과 열(taskRevision, detailRevision, effect)은 APPLIED일 때만 모두 필수, 상세 ≥ 부모. subtaskRevision은 적용된 두 하위 명령에서만 필수다. 그 외 전부 NULL. taskId가 있으면 projectId도, subtaskId 또는 activityId가 있으면 taskId도 반드시 있다. 상태별·동작별 분기를 IS TRUE로 강제한다. 필수 결과가 NULL이면 범위 비교가 UNKNOWN이어도 실패한다. RETIRED에는 editField를 포함한 비교·사업 대상 열이 전부 NULL이다.
- APPLIED 중 CREATE·ADD_SUBTASK·COMMENT는 CREATED, 나머지는 UPDATED/UNCHANGED. CREATE는 두 판본 0, ADD_SUBTASK는 하위 0, 추가·댓글·실제 변경은 상세 ≥1, 부모/하위 실제 변경은 각 변경 판본 ≥1. activityId는 COMMENT, UPDATED인 COMPLETE, UPDATED이면서 editField가 STATUS 또는 ASSIGNEE인 EDIT에만 반드시 존재하고 그 외에는 NULL이다. FK만으로 다른 시점 사건을 구별할 수 없다. T2에서 EDIT 필드·COMPLETE·COMMENT와 사건 종류, 사건의 taskId·actorId·sequence(적용 detailRevision)·업무 시각과 전후 값을 실제 쓰기 집합과 대조한다. 원본이 없는 FK를 BOUND가 요구하지 않는다. 모든 조건은 NULL 분기를 명시해 SQL UNKNOWN으로 우회되지 않게 한다.
- INDEX(W,actorId,createdAt), INDEX(W,projectId,taskId), subtaskId 비NULL 부분 인덱스와 activityId 비NULL 부분 UNIQUE는 보안 조사·참조 정리, BOUND의 executeBefore, APPLIED/CLOSED의 replayUntil 부분 인덱스는 기한 처리에 사용한다. 한 업무에 여러 명령 가능, 같은 사건은 한 명령만 소유한다. 명령은 W와 P 및 W와 작업을 각각 찾을 수 있도록 INDEX(W,taskId) WHERE taskId IS NOT NULL도 둔다. Task의 전역 id와 (id,W)·(id,projectId,W), 하위·사건의 (id,부모,W)는 비부분 유일키다. 결과로 신규 생성한 작업·하위는 해당 CREATE·ADD_SUBTASK의 APPLIED 한 건만 가리키도록 각각 taskId·subtaskId의 해당 조건 부분 UNIQUE를 둔다. 참조 방향은 명령에서 업무로만 둔다.
- bindingHash는 PK·동작·정규 path·제출 필드 집합·각 값의 타입/길이/내용을 고정 순서로 결합한다. 기대 판본, 하위 ID, 05 false, 명시 NULL, 설명 공란, trim한 제목·댓글과 내부 줄바꿈을 구분한다. 헤더 재발급값·request ID·현재 M 판본은 입력에서 제외한다. 실행 문맥은 최초 값으로만 검사한다. 비밀번호·자격·원 키·요청 원문·응답 복사본은 원장에 저장하지 않는다. intentHash 규격은 버전 전환에도 고정한다. 두 용도에 버전별 비밀키를 분리하고 keyVersion으로 한 쌍을 선택한다. bindingVersion은 입력 파싱·명시 여부·ID/날짜/문자열 직렬화·응답 해석 규격을 결정한다. 원 버전으로 비교할 수 없는 기존 키를 신규 등록하지 않는다. 이전 keyVersion과 parser는 해당 비교·실행 수명 종료와 결과 해석 가능성 확인 전 제거하지 않는다.
- 지문과 처리 결과는 업무 이력과 수명이 다르다. 원장에는 최소 수행 증거만 남긴다. 장기 보안 증거가 별도 필수면 T2에 함께 기록하고 단기 결과를 제때 분리 파기한다. 묘비까지 삭제할 때에는 과거 요청을 차단할 세대 구분 등 입증된 방안이 선행돼야 한다. UUID만으로 파기된 옛 키를 알아볼 수 없다. 기한·익명화·키 교체·최종 차단책은 Q-005·026 확정 전 임의 수치나 무기한 보관으로 대체하지 않는다.

<a id="task-atomic"></a>
## 3. 직렬화와 복구

[공통 C06](../API-SPEC/COMMON.md)과 [D02](WORKSPACE_TEAM.md), [D04](PROJECT.md)의 순서에 맞춘다. Tasks application이 TransactionManager에서 받은 동일 TransactionContext를 참여 port에 전파한다. domain에는 전달하지 않는다. 아래 R/T1/T2에서 외부 I/O 없음. Task의 후속 화면은 원본을 다시 읽으므로 외부 전달 outbox·발송 실행자 불필요. 내부 기한 정리는 별도 책임. 자산 읽기의 외부 실패는 [5-5](ASSET.md)가 처리한다.

1. 01·02 일반 **R**은 read-only REPEATABLE READ 한 snapshot에서 권한과 원본·표시·참조·집계를 일괄 조회한다. 다른 짧은 READ COMMITTED T(쓰기 없는 잠금 가능 모드)에서 관련 권한·W/M 판본·P·활성 작업·노출할 현재 소속 및 파일 참조·세션을 공유 잠금 후 새 문장으로 대조한다. 이미 포함한 대상의 권한·표시 범위가 달라지면 폐기한다. 본인 M·권한 유효 시 한 번만 R부터 재구성, 재변경은 409 STATE_CONFLICT, 인증 만료 401, 접근 상실은 403/404. 일반 업무값은 snapshot 기준, 응답 전송 후 회수는 다음 접근에서 반영한다. 전역 목록에서도 W 공유만으로 작업 비활성화를 막을 수 없다. 첫 R이 사용한 집합(요약의 기여 행 포함)을 유지하고 아래의 전역 잠금 순서를 따른 PK순 집합 질의로 실제 부모 Task까지 잠근다. 필요한 하위·표시 소속·정의·연결만 함께 대조한다. 담당·표시 판본이나 노출 근거가 달라졌다면 이전 표시를 내보내지 않는다. 잠금 중 새로 발견한 대상은 뒤늦게 추가하지 않는다. 단순 신규 행은 다음 snapshot 대상이다. 일관된 snapshot의 과거 업무값과 현재 인가 상실을 구별한다. 화면별 조립은 하위·이력·파일을 개별 집합으로 읽어 join 곱과 N+1을 막는다. 같은 부모의 이름·기한 변경만으로 이미 계산된 합계를 일부 수정하지 않는다. 시간 합계·파일 바이트는 각각 별도 인가이며 동일 snapshot을 보장하지 않는다.
2. **결과 R**은 위 최신 잠금 T만 사용한다. 원장 예비 읽기로 잠금 집합을 찾고 마지막 한 문장에서 같은 M 귀속의 유일한 사람 Actor와 현재 권한·원장·기한을 함께 판정한다. 집합이 달라지면 원 결과를 버리고 재시작한다. 명령 행에 실행 잠금을 잡거나 키 생성·연장·종료를 하지 않는다. T1 미commit이면 미관측, T2 진행이면 직전 BOUND일 수 있다. 예비 읽기와 마지막 판정 사이에 원장이 생기거나 대상·상태가 달라져 추가 잠금이 필요하면 한 번 다시 읽는다. 반복 변경은 409 STATE_CONFLICT, 잠금 시간 초과는 미관측이 아닌 503 READ_FAILED다. 의도 잠금·원장 FOR UPDATE를 읽기에서 잡지 않는다.
3. 변경 **T1·T2 각각 READ COMMITTED**. 의도 PK 기반 transaction advisory lock(03 T2·5-11 복사 실행은 같은 W의 작업 추가용 잠금도 포함, 의도와 작업 추가 목적은 별도 네임스페이스, 공통 키순 정렬·중복 제거) → User·자격·표시 원본 → W → M·사람 Actor → P → WorkspaceMemberProject → 상태 표시 원본 → 필요한 상위 템플릿/항목 → Task → TaskSubtask → 연결 시간·자산(5-5 순서) → 기기·세션 → 기존 명령 행 → 신규 행·이력. 관련된 것만, 그룹 안은 동일 종류·UUID 바이트순, 복합 키는 열순이다. 선조회로 새로 지정할 사람과 기존 담당, 하위·작업 등 FK 부모까지 확보한다. 앞선 집합이 바뀌면 역순 추가 없이 rollback 후 다시 잡는다. 같은 행은 처음부터 가장 강한 모드 한 번이다. T1과 완료 재생의 기존 업무 행은 공유, T2의 실제 변경 대상만 배타다. 의도 잠금 뒤 원장 상태를 먼저 예비 판독해 모드를 결정한다. 계획과 달라지면 승격하지 않고 다시 시작한다. FK가 암묵적으로 참조하는 기존 부모는 INSERT 전에 같은 순서로 확보한다. 새 행은 외부에 보이지 않으며 자기 T에서 생성 순서를 따른다. W 공유와 권한 변경 측 W 배타로 **없는** 참여 관계도 보호한다. 표시·정의 최초 행은 변경 측도 같은 안정된 부모(User·W 또는 합의한 사전 부모)를 먼저 잠가야 한다. 최초 의도는 해시 잠금 후 전체 PK 대조와 UNIQUE, 생성은 DB PK·순번, 첫 하위와 첫 사건은 부모 배타와 UNIQUE가 최종 방어한다. 새 배정은 후보 계정과 현재 M·참여 근거까지 잠근다. 정지·회수가 앞서면 새 지정 거절, 지정이 앞서면 그 당시 사건과 M 참조를 보존하고 이후 현재 표시만 제한한다. 기존 담당 미제출과 명시 해제에는 과거 M의 활성 조건을 붙이지 않는다.
4. T1·T2 모두 같은 키로 직렬화한 후 원장을 읽고 현재 계정·같은 M·귀속이 유일한 사람 Actor(기존이면 원 actorId와 일치)·요청 경로 및 원 동작/대상 접근을 확인한다. 보존 기한이 지난 행은 아래의 축소 검사만 한다. 보존 상한 → 기존 정규 입력 비교 → 이미 확정한 결과나 종료 → 새 실행 조건 순이다. 과거 담당 참여·이전 판본·이전 표시명은 재생 요건이 아니다. APPLIED는 동일 status·최소 결과만 반환한다. T1 신규만 현재 입력·부모·대상과 후보를 확인해 결합하고 잠금을 놓는다. T2는 새 transaction에서 잠금을 다시 잡고 BOUND·동일 실행 지문·마감·실제 권한과 필요한 판본을 재검사한다. 새 시도에서 기존 규격이 발견되면 해당 parser로 처음부터 비교한다. 단, RETIRED는 원 P·작업·하위 ID가 없으므로 현재 주체·동일 M·기능과 해당 GET/변경 경로 자체의 접근, 보존한 동작의 명령군까지만 대조하고 410으로 끝낸다. 지운 대상의 일치나 적용 여부를 추정하지 않는다. RETIRED의 원 동작은 남지만 02는 04~08 중 어느 것인지 요청받지 않는다. 조회는 CREATE/비CREATE 구분만, 변경은 일치하는 명령군의 현재 요청 경로까지 검사한다. 기한이 지난 미정리 행에도 파기 후와 같은 응답을 쓴다. 다른 M·다른 W에서는 해당 원장을 검색하지 않는다.
5. T2에서 필요한 행을 잠근 뒤 최신 값을 읽어 조건부 변경하고 아래 증거와 결과를 같은 T에서 쓴다. 실효 권한·활성 상태·세션·세대·기한은 대기 후 마지막 문장에서 DB 실제 시각과 변경 후 기대값까지 검사한다. 기대 1행이 0이면 전부 rollback. 원 실행자가 잠금 아래 영구적인 판본·관계 충돌과 미적용을 확인하면 업무 쓰기 없이 CLOSED를 확정하고 해당 409를 돌려준다. 이후 같은 요청은 COMMAND_CLOSED다. 일부 쓴 뒤 실패했다면 먼저 전부 rollback하고 별도 동일 의도 잠금 아래 미적용·종결 사유를 재확인한다. 지연 요청이 다른 확정을 닫지 못한다. 경합으로 미적용을 확정할 수 있는 예는 단조 증가한 기대 판본 불일치다. 잘못된 새 M·일시적 권한 상실처럼 변경될 수 있는 조건은 자동 종결 근거가 아니다. 실행자가 되지 못한 요청이 다른 실행자의 결과를 닫지 않는다. 새 업무를 실행하지 않는 분기(최초 결합·재생·종료)도 마지막 대기 뒤 최신 주체·귀속·세션 유효성과 해당 접근을 검사한다. 이미 커밋된 원 결과를 확인할 때는 현재 요청의 M 판본으로 접근을 검사하고 원 실행 지문 일치는 요구하지 않는다. 이미 업무를 쓴 T2에서 최종 검사가 실패하면 해당 T 안에서 종료 표지만 따로 남기지 않는다. 업무 시각과 명령 적용 시각은 createdAt ≤ 업무 시각 ≤ endedAt < executeBefore 순서로 대조한다. 사용자 요청과 무관한 내부 기한 정리에는 사용자의 현 세션을 요구하지 않는다.
6. 교착·직렬화 중단·잠금 집합 변경은 미확정이 입증된 DB 구간만 같은 키로 최대 한 번 재시도 후보, 이후 일시 실패. 일반 장애는 기존 commit까지만 남는다. commit 불명은 새 연결로 조회부터 한다. 키를 바꾸지 않는다. 실행 마감 이후에는 새 적용 금지, 보존 상한은 실행자·정리자와 무관하게 적용한다. 이전 버전 비교가 불가능하면 재실행 금지. 미확정 T2의 같은 키 후속 처리는 선행 transaction 종료를 기다리고, 조회상 미관측은 미실행 증명이 아니다. 같은 세대 재시도도 T1에서 관측한 BOUND가 T2 진입 전에 종료되면 최신 종결 상태를 따른다. 정지·로그아웃·세대 교체가 앞서면 이전 자격은 거절한다. T2 선행이면 확정 기록은 남고 다시 읽을 때 현재 권한을 검사한다. BOUND 종료 및 결과 파기는 Tasks가 다음 동일 명령 확인 또는 내부 기한 정리 시 같은 의도 잠금 아래 처리한다. GET은 기한을 계산만 한다. 장시간 대기 시 409 OPERATION_PENDING을 반환하고 현재 상태 확인을 유도한다. 마감은 잠금 전 transaction 시작 시각이 아니라 대기 뒤 최종 문장의 실제 DB 시각(예 `clock_timestamp()` 1회, 열과 같은 밀리초 정밀도)이다. 마감 직전 최종 조건을 통과한 T2가 나중에 commit할 수도 있다. 마감만 보고 미적용으로 단정하지 않는다. 기한 정리는 인덱스로 후보 PK만 찾고 행 잠금을 먼저 잡지 않는다. 각 키의 의도 잠금 → 원장 재판독·조건부 종료 → 보존 만료 시 파기를 독립 T로 수행한다. T2 진행 중이면 대기/다음 회차, 선행 확정이면 APPLIED 보존 규칙 적용이다. 장애로 BOUND만 남으면 원 입력 없는 자동 실행은 없다. 같은 원 요청의 유효한 재진입·종결 사유 확인이 없으면 기한 정리가 마감 이후 미적용으로 닫는다. 사용자에게 확정 상태를 제공하는 마지막 검사에서 replayUntil에 도달했다면 410만 반환한다. 기한을 넘겨 도착한 응답을 막는다는 보장은 없다. 대기 적체·파기 실패는 경보와 재처리가 필요하다.

| 명령과 배타 대상 | 판본·업무 이력·rollback 경계 (모두 T2에서 명령 결과 포함) |
| --- | --- |
| 03 새 Task | P·후보 공유 검사 후 한 행과 순번. 최초 상태/담당을 변경 사건으로 만들지 않는다. 신규 키끼리 동명 허용. 실패 시 번호 공백만 허용 |
| 04·05 기존 Task | ACTIVE와 revision 일치, 실변경만 revision·detailRevision 각 +1, updatedAt. 04 제목·설명·기한은 사건 없음. 상태·담당 변경은 전값과 새 값으로 한 사건 필수. 05는 같은 상태 전이 규칙 |
| 06 Task, 새 하위 | 활성 재확인 후 위치 결정·새 행과 detailRevision +1. 07과 달리 기존 하위 판본 불필요 |
| 07 Task와 해당 하위 | 같은 부모와 하위 revision 비교. 실변경 때만 하위 revision·updatedAt, 부모 detailRevision +1. 제목과 선택을 함께 보내면 함께 확정 |
| 08 Task, 새 활동 | 당시 작업 제목·작성자와 댓글 한 건, detailRevision +1. 별도의 댓글 event나 부모 필드 저장 없음 |

부모 revision과 형제 판본은 독립이다. 같은 작업의 하위·댓글·본문은 부모 행에서 짧게 직렬화하되 각자 자기 기대 판본만 비교한다. 같은 부모 판본에 04·05가 경합하면 먼저 실제 변경한 쪽만 성공한다. 판본이 낡았으면 동일 값이어도 409, 최신에 대한 정상적인 같은 값이면 판본·이력 변화 없이 APPLIED/UNCHANGED다. 5-11 정리도 같은 부모를 잠그고 **확인 당시 자식·댓글까지** 대조할 detailRevision을 인계한다. 정리가 먼저면 이후 확정 차단, 자식·댓글이 먼저면 낡은 파괴적 확인은 갱신한다. 5-11에서 확인 범위와 전송을 재대조한다. detailRevision은 영속 변경 묶음당 한 번이다. 초기 복사분은 하위·이미지를 포함해 0이다. 07에서 제목과 체크 동시 변경, 04/05와 필수 사건은 각각 +1 한 번이다. 표시 정의·인물 이름·후보·시간·타이머·시계·읽기·실패·재생·동일 값은 증가 사유가 아니다. 향후 첨부 구성 자체를 바꾸는 계약이 생기면 같은 부모와 상세 판본에 참여해야 한다. 독립 시간 저장·권한은 확인 판본으로 보호할 수 없어 각각 별도 최신 검사를 유지한다. 부모 잠금은 이 순서·상세 카운터와 활성 종료 경합에 한정하고 다른 부모의 추가·편집을 공간 단위로 직렬화하지 않는다.

<a id="task-ports"></a>
## 4. 협력과 후속 확인

단일 NestJS modular monolith. presentation은 DTO·HTTP, application은 인가·저장 순서, domain은 작업 상태·전이·검증, infrastructure는 Prisma·SQL·잠금 구현을 맡는다. 아래 이름은 역할 후보이며 상호 repository 공유, domain/application의 HTTP·Prisma·공급자 타입, transaction 안의 독립 commit은 금지한다. 상위 조정자가 필요한 각각의 공개 port를 같은 context로 호출한다.

| 호출자 → 제공자 | 입력 → 허용 결과와 예외 |
| --- | --- |
| Tasks → Auth, Workspace, Profile, Projects.ProjectScope | 서버 주체·W/M·판본·목적·P 및 후보 M 집합 → 현재 자격과 사람 Actor, 권한 범위와 판본, 표시 허용값, 실재 P와 이름. Workspace 참여 판정과 P의 교집합을 쓴다. P 누락·타 공간·후보 하나라도 부적격이면 새 연결 전체 거절. ProjectScope는 Tasks를 역호출하지 않는다 |
| Tasks → 상태 읽기, Assets 참조 읽기 | W와 고정 ID → 5-11 표시 정의와 판본. 정의 미저장 시 현 초기 3종을 사용하고 깨진 정의는 실패 처리. 현재 작업 ID와 W → 살아 있는 TASK.IMAGE의 AssetRef 목록. 메타 조회는 바이트 인가 port를 역호출하지 않는다 |
| 5-11 적용 조정 → Tasks 복사 쓰기, Assets | O+J, 원본 판본·대상 P·검증된 항목 순서 → 같은 T에서 새 작업·하위 ID와 파일 연결 대상으로 인계. 일반 03을 항목별 독립 commit하지 않는다. 생성 원본·순서·기본값은 [복사 인계](../API-SPEC/TASK_API.md#task-consumer)를 따른다. 원본 후속 변경과 무관. 5-11에서 일괄 결합과 정리 판본 확인 |
| Time → Tasks 작업 검사 | W·현재 권한·P·선택 작업·context → 같은 활성 부모 ID와 현재 제목 또는 거절. 시간 저장은 이 부모의 공유 잠금을 확정까지 유지하고 보관·삭제는 배타로 접근한다. 5-12가 시간 저장 때 당시 이름을 고정한다. 과거 표시 조회에서는 보관/삭제와 접근 실패를 분리한다. Tasks는 시간 저장소를 읽지 않는다. 정리 시 상위 조정자가 활성 종료와 필요한 타이머 처리를 연결하고 5-11·12에서 다중 기기 범위를 확인한다 |
| ASSET-02·NAV-02/03 → Tasks 접근/조회 | 주체·허용 W/P·작업·용도·참조 또는 기간 → 실제 활성 부모와 읽기 범위, 검색용 제목·프로젝트명·상태 ID/현재 원명·기한 또는 허용된 활동 투영만. 본문·참조 경로나 과거 권한으로 우회 불가. 최종 바이트는 5-5, 검색·기간·합계와 부분 실패는 5-29가 조정한다 |

모듈 의존은 독립적인 읽기 provider 또는 상위 use case 조립으로 끊는다. 예를 들어 자산 참조 목록 제공과 실제 전송 인가를 별도 adapter로 주입한다. 시간/대시보드가 쓰는 Tasks의 판정 port는 소비자 조정자를 다시 호출하지 않는다. 필수 port 오류는 읽기 실패 또는 T rollback, 독립 탭·파일 바이트 실패는 해당 자료만 재조회한다.

<a id="task-transition"></a>
## 5. 이행·보존과 구현 인계

1. 실제 이행 전 현 스키마와 migration 적용 순서, 같은 이름·제약·구 소비자를 조사한다. 목의 문자열 ID, 복제된 동명 작업, 고정 시각, 제거된 딜 활동, generic 행을 자동 생성·귀속하지 않는다. 승인된 실자료가 있으면 이중 쓰기를 막고 W·P·M·사람 Actor·기존 업무 ID/시간 참조·첨부 권한 대조표와 복구본을 먼저 확보한다. 회수 M도 같은 ID만 보존한다. 고아·중복·이전 판본/사건 순서 불명·불법 날짜·모호한 작성자·누락된 표시 근거는 격리한다.
2. 기존 User→소속 및 W→소속과 소속→Actor·TeamMember의 CASCADE, 기존 generic 참조를 실제 SQL과 재대조한다. D02·D04 비부분 복합 유일 및 참여 무결성 선행 → enum·시퀀스·Task → 하위와 활동 → AssetLink·TaskImage → 명령 → 승인 자료 부모부터 보정 → 모든 UNIQUE·FK·CHECK·인덱스와 다음 순번 검증 → 전용 읽기·쓰기 전환. Task에서 TaskCommand 역참조 없음. 현 Prisma의 일반 관계로 표현하기 어려운 중첩 복합 FK, 조건부 CHECK·부분 인덱스·순번은 별도 SQL과 schema drift 확인이 필요하다. 오염된 기존 행을 의무값의 가짜 기본값으로 채우지 않는다. 승인 데이터는 열거값과 명시 NULL, 제목·댓글·표시 길이, 당시 사건 순서와 detailRevision 하한, 슬롯별 원본·복사 식별자, 이관된 키 충돌을 사전 검사한다. 무근거 활동·과거 성공 명령을 합성하지 않는다. 구/신 쓰기를 막은 상태에서 순번 최댓값 초과로 재개(빈 테이블은 1), FK 참조 수·역방향 링크·권한·복구본을 비교한 뒤 개방한다.
3. 전환 전 실패는 구 라우팅·보존본으로 복구한다. 신규 쓰기 후에는 구형 셀·목으로 역변환할 수 없으므로 쓰기 중단, 원장·신규 변경 보전, 복원본과 증분 대조 및 순방향 수정 뒤 재개한다. 동일 키 차단·기존 시간 및 바이트 참조의 복구까지 점검한다. 구 API는 별도 유지하며 단순 alias·이중 쓰기 금지.
4. 접근 회수·정지·SETTINGS-12 확인만으로 행·시간·파일을 지우지 않는다. 신규 RESTRICT는 상위 물리 삭제도 막을 수 있다. 탈퇴·개인정보 정리와 W 삭제 전에 하위·활동·원장·표시 snapshot·시간·자산·백업까지 보존/익명화 및 해제 순서를 정해야 한다. 보존 의무가 끝나도 업무 참조와 복구 근거를 먼저 대조한다. 보관/삭제를 FK CASCADE로 실행하지 않는다.
5. [작성 규칙](../../DESIGN_WORK_RULES.md#implementation)의 Prisma `/// 기능 : ...`와 migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN`을 위 사전과 맞추고 enum별 뜻·참조와 삭제 의도·인덱스 조회 근거도 한글로 남긴다. 구현 승인 후 schema 검증·생성, 실제 카탈로그 제약·주석·영속성·잠금/동시성·실패 복원·부하를 확인한다. 이번에는 미실행이다.
