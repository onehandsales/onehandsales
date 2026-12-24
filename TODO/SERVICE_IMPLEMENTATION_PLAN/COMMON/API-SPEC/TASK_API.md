# TASK API · 5-10 상세와 5-11 윤곽

2026-12-24 KST · **5-10 작성 완료 / 별도 검토 대기** · 계약 상태: draft · [Task DB](../DB-SCHEMA/TASK.md) · 2026-12-17의 별도 검토 완료는 4단계 윤곽 기준이다.

책임 후보: Tasks / TaskTemplates application; Projects·Membership query. 데이터 객체: [D05](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-TASK-01](#api-task-01) | 할 일 보드·목록 투영 | `GET /api/workspaces/:workspaceId/tasks` | 신규 |
| [API-TASK-02](#api-task-02) | 할 일 상세·하위·활동 | `GET /api/workspaces/:workspaceId/tasks/:taskId` | 신규 |
| [API-TASK-03](#api-task-03) | 할 일 생성 | `POST /api/workspaces/:workspaceId/tasks` | 신규 |
| [API-TASK-04](#api-task-04) | 기존 할 일 필드 저장 | `PATCH /api/workspaces/:workspaceId/tasks/:taskId` | 신규 |
| [API-TASK-05](#api-task-05) | 할 일 완료·해제 | `PUT /api/workspaces/:workspaceId/tasks/:taskId/completion` | 신규 |
| [API-TASK-06](#api-task-06) | 하위 작업 추가 | `POST /api/workspaces/:workspaceId/tasks/:taskId/subtasks` | 신규 |
| [API-TASK-07](#api-task-07) | 하위 작업 필드 저장 | `PATCH /api/workspaces/:workspaceId/tasks/:taskId/subtasks/:subtaskId` | 신규 |
| [API-TASK-08](#api-task-08) | 댓글 등록 | `POST /api/workspaces/:workspaceId/tasks/:taskId/comments` | 신규 |
| [API-TASK-09](#api-task-09) | 공간 할 일 상태 표시 설정 | `GET /api/workspaces/:workspaceId/task-status-settings` | 신규 |
| [API-TASK-10](#api-task-10) | 상태 표시 설정 저장 | `PUT /api/workspaces/:workspaceId/task-status-settings` | 신규 |
| [API-TASK-11](#api-task-11) | 할 일 보관·삭제 | `POST /api/workspaces/:workspaceId/tasks/:taskId/lifecycle` | 신규 |
| [API-TASK-12](#api-task-12) | 작업 템플릿 조회 | `GET /api/workspaces/:workspaceId/task-templates` | 신규 |
| [API-TASK-13](#api-task-13) | 작업 템플릿 생성 | `POST /api/workspaces/:workspaceId/task-templates` | 신규 |
| [API-TASK-14](#api-task-14) | 작업 템플릿 이름 저장 | `PATCH /api/workspaces/:workspaceId/task-templates/:templateId` | 신규 |
| [API-TASK-15](#api-task-15) | 템플릿 항목 편집 명령 | `POST /api/workspaces/:workspaceId/task-templates/:templateId/item-commands` | 신규 |
| [API-TASK-16](#api-task-16) | 템플릿을 프로젝트에 일괄 복사 | `POST /api/workspaces/:workspaceId/projects/:projectId/task-template-applications` | 신규 |

<a id="task-http"></a>
## 5-10 공통 입력과 인가

아래는 **01~08 각각**의 필수 계약이다. 09~16은 5-11 소유의 기존 윤곽만 유지한다. User Web → Tasks application → [업무 원본과 참여 port](../DB-SCHEMA/TASK.md#task-ports). 신규 HTTP 8개다. 4단계 전체 draft PUT을 04 필드 PATCH로 바꾼 근거는 [작성 점검](../../EXECUTION_PLAN.md#stage5-10-draft-20261224)에 남긴다. 분기별 전송값을 서로 섞지 않는다. 예시의 ID·판본은 각 요청/응답 쌍을 설명하는 독립 표본이다.

| 모든 요청의 위치·필드 | wire 타입·필수·예 | 확인 순서와 의미 |
| --- | --- | --- |
| path workspaceId, taskId, subtaskId | 경로에 나온 ID 각각 필수. 하이픈 UUID 문자열 | W·작업·해당 부모의 하위. 누락 세그먼트는 route 불일치, 형식 오류는 400. 프로젝트 ID를 작업 ID로 대체 불가 |
| header Authorization | `Bearer <App access>` 필수 | [5-2](AUTH_API.md)의 실제 User·세션·기기·loginVersion 확인. refresh·제한 자격·초대 proof·Admin 자격 불가 |
| header X-Workspace-Membership, X-Membership-Revision | [NAV-01](NAV_API.md#api-nav-01)의 M ID 한 개, R 십진 문자열 한 개(예 `0`) 필수 | 현재 계정·W·JOINED M과 비교한다. W.accessRevision은 조회 범위와 FE 무효화에 사용하며 쓰기 헤더로 보내지 않는다 |
| header Idempotency-Key | 03~08에만 필수. 새 의도마다 무작위 UUID v4 | 예 `90000000-0000-4000-8000-000000000009`. 동일 명령 확인·재시도만 재사용 |
| header X-Task-Result | 01·02의 view=result에만 필수. 원 키 한 개 | 실행·인가 효력 없음. GET에 Idempotency-Key 금지 |
| header Origin, X-Request-Id, Content-Type | 허용 User Origin, 추적 UUID 선택, 변경은 application/json | 변경 Origin 필수, 조회 생략은 동일 출처 입증 때만. 추적값 누락/불신 시 서버 재생성 |
| cookie, query, body | 쿠키 사용·변경 없음. GET Body: 없음. 변경 query 없음, body는 단일 JSON 객체 | TLS, credentials omit. X-Auth-Context·CSRF용 쿠키·Set-Cookie 없음. 인증 회전은 AUTH에서만 수행 |

- C03 적용. 허용 User 출처·Vary: Origin·OPTIONS에 실제 GET/POST/PATCH/PUT과 위 전송 헤더를 명시한다. Origin/위조 요청 방어와 인증·인가를 CORS로 대체하지 않는다. 모든 성공·오류는 application/json, Cache-Control: no-store, X-Request-Id이며 교차 출처 노출에 Access-Control-Expose-Headers: X-Request-Id가 필요하다. 읽지 못해도 저장은 재시도하지 않는다. 현재 BE main.ts의 User/Admin 출처와 credentials 설정만으로 새 조합을 검증하지 않았다.
- 병합·변환 전에 중복 업무 header/query/JSON 키, 잘못된 JSON·열거값·숫자 원형을 검사한다. request ID middleware → AuthGuard·resolver → 전역 ValidationPipe(whitelist·forbidNonWhitelisted·transform), ParseUUIDPipe·중복/빈 입력 검사 → controller → application. body/query가 없는 곳은 EmptyRequestPipe 등으로 빈 객체 본문까지 차단한다. guard 거절이면 업무를 실행하지 않는다. 기존 키의 변환 전 구조는 원 규격 대조까지 요청 수명 안에서만 유지한다.
- 표에서 ?만 생략 가능하다. 필수값 누락·null·공란은 명시 허용 외 400. 배열·중첩 객체·추가/숨은 필드·중복 키·빈 PATCH 금지. JSON 정수·불리언 자리에 문자열을 넣지 않는다. 헤더 판본은 해당 범위의 0 또는 선행 0 없는 십진 문자열이다. ID는 위 형식, R은 0~2147483647 JSON 정수(소수·지수·음수 금지), bool은 true/false. D는 YYYY-MM-DD 달력일, T는 UTC ISO 밀리초. FE와 서버 모두 문자열은 유효 Unicode, NUL·짝 없는 surrogate 거절, JS trim과 UTF-16 단위로 검증한다. 임의 번역·정규화·절단 금지. DB text의 길이와 차이가 있어 동일 검사기를 모든 입력·이관에 적용한다. 현행 제목·하위 제목 입력의 maxLength 200과 설명·댓글 입력의 4000은 편집 중 원문 한도다. 서버는 전송된 제목·댓글을 trim한 뒤 표의 길이를 검사하고 설명 공백은 보존한다. IME 조합 중간 문자열을 잘라 저장하지 않는다.
- W·M·권한 원본은 [5-4](../DB-SCHEMA/WORKSPACE_TEAM.md), P는 [5-9](PROJECT_API.md) 기준이다. 활성 계정·현재 세대·같은 W의 유효 M → 기능 → 해당 P 접근(J) → ACTIVE 작업 → 요청한 모든 하위·배정 대상 검사가 원칙이다. Owner·초대 Partner는 전체 J, 초대 Collaborator는 유효 SELECTED의 P만, 비초대 일반 소속은 확인된 역할·접근 범위만 허용한다. 전체 보드도 각 J 합집합만 보인다. 활성 J의 멤버는 해당 작업 조회·생성·수정·완료·하위·댓글이 가능하다. 본인이 담당자일 필요는 없다. 대시보드는 추가로 일반 진입 N, 시간은 해당 입력 권한이 필요하다. 고객·재무·파일·관리 권한은 별도이며 상태 설정 변경·보관·삭제·템플릿 적용은 O 조건을 유지한다.
- **담당자**. [TEAM-01](TEAM_API.md#api-team-01) view=assignee와 같은 W·P의 가입·활성 후보만 허용한다. 5-4의 전체 참여(Owner·초대 Partner), 수락한 초대 Collaborator의 살아 있는 SELECTED, 비초대 소속의 검증된 DIRECT를 합치고 M 기준으로 중복을 제거한다. 최초 Owner의 DIRECT와 전체 범위가 겹쳐도 한 명이다. 그 외 소속에 프로젝트 열람만으로 배정을 허용하지 않는다. pending·expired·회수·정지·미연결·다른 공간/프로젝트는 새 배정에서 제외한다. 현행 선택기는 허용한 name과 표시 email(null은 빈 검색값)을 공백으로 이어 trim한 검색어와 소문자 부분 일치로 로컬 검색한다. 초대·로그인 주소 보충 금지. 수행자는 현 M의 유일한 사람 Actor로 서버가 결정한다. 담당자는 M이며 계정·Actor·TeamMember ID를 받지 않는다.
- **읽기·저장**. 각 조회는 [DB 3절 R](../DB-SCHEMA/TASK.md#task-atomic)에서 권한 필터 후 건수·요약까지 읽고 최신 권한·활성 부모를 다시 검사한다. 변경은 모두 같은 절의 T1·T2가 필요하다. 07도 하위와 부모 상세 판본·결과를 묶어 기존 단일 U 후보에서 T로 정정한다. ID·시각·판본·정렬·현재 표시명·시점값·작성자는 서버 결정이다. 외부 처리는 01~08에 없다. 파일과 시간 요청은 별도다.

<a id="task-result"></a>
## 5-10 변경 응답과 결과 확인

[TaskCommand](../DB-SCHEMA/TASK.md#task-schema)의 적용 당시 최소 결과만 돌려준다. 현재 상세와 판본은 따로 읽는다. 복구 GET에서 원문·댓글·이름이나 원 자격을 재생하지 않는다.

| DTO 필드 | 타입·조건·표시 의미 |
| --- | --- |
| TaskWriteResponse.operation, effect | 각각 DB 2절의 여섯 동작 문자열과 CREATED/UPDATED/UNCHANGED. 03·06·08은 CREATED, 04·05·07은 뒤 두 값 |
| taskId, taskRevision, detailRevision | ID, R, R. 모든 성공에서 필수. 생성은 0·0, 실제 부모 변경은 둘 다 +1. 하위·댓글 실변경은 상세만 +1 |
| subtaskId, subtaskRevision | ID/null, R/null. 06·07만 둘 다 값 필수, 나머지 둘 다 null |
| activityId | ID/null. 08 및 04의 실제 상태·담당 변경, 05의 실제 전환만 ID. 나머지 null |
| TaskResultResponse.state, operation | `unobserved/bound/applied/closed`, 원 동작 또는 null(미관측만). 기한 경과는 410 |
| canResume, result | bool, TaskWriteResponse/null. bound 중 같은 실행 문맥·비교 가능·실행 기한 내만 true, 원 입력 보유나 성공 보장은 아님. applied에만 result 필수 |

1. 03은 01 `?view=result`, 04~08은 02의 원 taskId와 `?view=result`다. TaskResultRequest는 해당 path·단일 query view·공통 헤더와 X-Task-Result만 받는다. W·같은 M과 사람 Actor, 원 동작·P의 현재 권한을 확인한다. 02는 경로 부모의 현재 J·활성, 07은 하위 귀속까지, 01 적용 건은 생성된 작업의 현재 J·활성도 검사한다. 다른 경로/명령군·접근 불가 대상은 404. 같은 키라도 다른 M은 그 M의 원장을 볼 수 없다. 01 미관측은 유효한 W와 작업 생성 기능 범위만 검사하고 대상을 추정하지 않는다. 01에서 결합한 생성의 P는 명령에서 얻는다. 작업 ID가 아직 없는 BOUND·CLOSED에도 현재 P 접근이 필요하다. 조회 권한과 실행 가능 여부를 별도로 계산한다.
2. 변경은 원 키·원 target·명시 필드·기대 판본·정규 입력을 결합한다. 현재 조회/동작 권한과 기한, 같은 입력을 확인한 뒤 APPLIED이면 **원 status와 결과**, CLOSED이면 409 COMMAND_CLOSED. 새 실행에서만 변경 전 판본·배정 가능 조건을 검사한다. 다른 명령·대상·입력은 권한 확인 후 409 IDEMPOTENCY_MISMATCH다. T1에서 독립 결합하고 T2에서 대조하는 실행 지문은 최초 로그인 세대·M 판본에 고정한다. 같은 세대 refresh는 허용한다. 재로그인이나 같은 M 판본 변경 뒤 최신 헤더로 확정 결과를 확인할 수 있지만 과거 BOUND는 실행할 수 없다. 재가입한 새 M에 이전 키를 전달하지 않는다.
3. 200 예시는 `{"state":"unobserved","operation":null,"canResume":false,"result":null}`, `{"state":"bound","operation":"EDIT","canResume":true,"result":null}`, `{"state":"closed","operation":"EDIT","canResume":false,"result":null}`이다. 진행 중에는 간격을 두고 재확인한다. 미관측·통신 단절·파싱 실패·진행 중은 미적용 증명이 아니다. 같은 방문 문맥·세대와 원 요청이 보존된 경우에만 원 키·원 입력으로 재시도한다. 다른 입력은 선행 결과와 최신 저장본 확인 후 새 의도로 분리한다. 서버가 결합을 보지 못한 키의 이전 실행 세대를 추정할 수 없어 재로그인 후 미관측 요청은 재전송하지 않는다. 동일 키의 applied·closed를 관측하면 뒤늦은 bound·미관측은 무시한다. 실행 기한이 지나도 종료 판정 전에는 bound/false다. 같은 주체가 실행 문맥만 바뀐 경우도 bound/false다. 필요한 지문 키가 없어 실행 가능 여부 자체를 판정할 수 없으면 503으로 차단한다.
4. 결과 기한이 지난 행과 RETIRED는 현재 주체·기능·경로 및 명령군 검사 후 410 RESULT_EXPIRED, 대상/결과 노출 없음. 키를 잃으면 목록·상세·이력으로 대조하되 동명 작업·같은 댓글로 확정하지 않는다. 입력을 잃어도 키와 필요한 경로가 있으면 조회만 가능하다. 판정 불가 시 새 생성·재입력 자동 실행을 중단한다. 실연동에서 문서 내 비공개 메모리에 W/M·세대·경로·키·불변 제출본을 분리한다. 창을 닫아도 같은 문서에서 미확정 결과를 확인할 수 있게 한다. 새 탭·새로고침·로그아웃 뒤 유지 수단은 승인 전 가정하지 않는다. 증거 보전·안전한 대사 불가 경로는 확정 보류다.

<a id="api-task-01"></a>
## API-TASK-01 — 할 일 보드·목록 투영

- **연결 요구·관계:** [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003) · [REQ-TIM-001](../../FUNCTIONAL_SPEC.md#fn-req-tim-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-001) · [REQ-TIM-002](../../FUNCTIONAL_SPEC.md#fn-req-tim-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-002) · [REQ-TSK-001](../../FUNCTIONAL_SPEC.md#fn-req-tsk-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-001) · [REQ-TSK-007](../../FUNCTIONAL_SPEC.md#fn-req-tsk-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-007)

**신규 GET /api/workspaces/:workspaceId/tasks** · Tasks query · `onehand.task.list`. 전체/프로젝트 보드, 개요, 대시보드, 시간 선택, 신규 저장 확인. GET 공통 헤더, Body: 없음. R, 저장·키 생성 없음.

| TaskListRequest query | 필수 조건과 의미 |
| --- | --- |
| view? | 생략 board. board, summary, dashboard, choice, result 중 하나 |
| projectId? | board 선택(경로 고정 보드는 필수로 전송), summary·choice 필수 ID. 생략한 board는 허용 P 전체. dashboard·result에는 금지 |
| purpose? | choice에만 manual 또는 timer 필수, 해당 시간 입력 권한을 추가 검사 |

| 200 TaskListResponse | 필수 필드·노출 |
| --- | --- |
| result 외 공통 | view:요청 분기, accessRevision:R(W 범위), projectId:ID/null(전체), total:안전한 0 이상 정수(조건에 맞는 전체). board·summary·dashboard에만 referenceDay:D, timeZone:IANA 문자열 |
| board | statusRevision:R, definitions:Definition[3], items:Card[]. Definition = id:S, name:string, color:팔레트 문자열, order:0~2 정수로 오름차순. Card = id:ID, projectId:ID, projectName:string, title:string, status:S, dueDate:D/null, assigneeName:string/null, revision:R, detailRevision:R. TaskActions 확인용 두 판본을 함께 보낸다 |
| summary | buckets:{upcoming,today,overdue,completed} 각 0 이상 안전 정수. 합=total. 개요는 작업 개별 행과 본문을 받지 않는다 |
| dashboard | items:{id:ID,title:string,status:S,dueDate:D/null,assigneeName:string/null,revision:R}[]. N과 각 J. 완료 후에도 행 유지 |
| choice | purpose:요청값, statusRevision:R, items:{id:ID,title:string,status:S,statusName:string,dueDate:D/null}[]. 해당 P 전체 활성 작업, Done 포함. 담당·활동·요율·금액 제외 |
| result | 위 TaskResultResponse만. CREATE 전용, projectId를 잃어도 키로 조회 |

- S는 정확히 `To Do`, `In Progress`, `Done`(각 TODO, IN_PROGRESS, DONE)이다. 정의는 [5-11 인계](#api-task-09)의 현재 이름·색상·순서로 읽고 Done은 마지막이다. 기본은 task-status-values의 세 항목 순서·색과 판본 0이다. `id === name`만 화면 언어로 번역한다. 이름은 trim 후 1~40, 버튼의 바뀐 색이나 이름으로 완료 의미를 추론하지 않는다. 담당 표시명은 미지정 또는 현재 표시 불가 시 null이다.
- board·choice는 listOrder 오름차순, dashboard는 dueDate 오름차순 NULLS LAST·동률 ID 바이트순이다. 목의 `"9999"` 대체 정렬은 9999년 유효일보다 먼저 올 수 있어 명시적으로 기한 없음을 뒤로 둔다. 활성 집합만 조합한 뒤 빈 배열·합계 0을 허용한다. q·status·dueBucket·sort·page·export는 받지 않는다. 반환한 전량이 끝이다. FE의 상태별 카드 수는 **검색 후** 길이, summary는 **검색 전** 같은 P 전체다. 전체 전송·조립·마지막 인가의 규모와 시간 목표는 Q-026. 한도 초과 시 503 READ_FAILED로 분리하고 부분 목록을 전체로 보이지 않는다. 규모 검증이 실패하면 계약 확정 전에 페이지·전체 집계와 검색을 함께 재설계한다.
- 기준일은 서버가 한 snapshot의 instant를 승인된 업무 IANA 시간대로 변환한다. 시간대 출처·기본값은 Q-002·026 확인 전 운영 적용 보류. 목 `2024-02-07`만 고정한다. 자정·복귀 때 기준일과 요약을 함께 갱신한다. Done이면 기한과 무관하게 Completed, 미완료이고 기한 없음/미래는 Upcoming, 같으면 Due Today, 과거는 Overdue다. 실제 기한은 UTC 변환하지 않는다. 일반 보드와 대시보드의 오늘·어제, 초대 보드의 절대 일자와 완료 카드도 과거일을 강조하는 시각 조건을 집계 의미와 분리한다.
- `TaskBoard`는 원본의 첫 등장 순으로 프로젝트 후보를 중복 제거한다. `taskStage`·`taskProjectFilter`(고정 P 일치 범위)·`taskBucket`과 제목/프로젝트명/현재 담당 표시명을 공백으로 이은 문자열에 대한 trim·소문자 부분 일치를 AND로 적용한다. 정의별 원본 순서, 빈 열과 추가 버튼 유지. 개요 버킷을 누르면 같은 P의 Tasks 탭으로 이동해 이전 검색·단계·프로젝트 조건을 정리한다. 잘못된 상태/버킷은 무시하고 사라진 필터는 해제 가능하게 한다. 고정 P 접근 실패를 전역 조회로 대체하지 않는다. 조회 실패 503·다른 P 404는 재조회 또는 허용 화면 복귀다.
- 예시 순서는 `?view=board&projectId=20000000-0000-4000-8000-000000000002`, `?view=summary&projectId=20000000-0000-4000-8000-000000000002`, `?view=dashboard`, `?view=choice&projectId=20000000-0000-4000-8000-000000000002&purpose=timer`, `?view=result`이다. 기준일·시간대는 예시다.

```json
{"view":"board","accessRevision":4,"projectId":"20000000-0000-4000-8000-000000000002","total":1,"referenceDay":"2026-12-24","timeZone":"Asia/Seoul","statusRevision":0,"definitions":[{"id":"To Do","name":"To Do","color":"#4c16ad","order":0},{"id":"In Progress","name":"In Progress","color":"#78a3ed","order":1},{"id":"Done","name":"Done","color":"#55aa2d","order":2}],"items":[{"id":"30000000-0000-4000-8000-000000000003","projectId":"20000000-0000-4000-8000-000000000002","projectName":"시안","title":"확인","status":"To Do","dueDate":null,"assigneeName":null,"revision":0,"detailRevision":0}]}
```

`{"view":"summary","accessRevision":4,"projectId":"20000000-0000-4000-8000-000000000002","total":1,"referenceDay":"2026-12-24","timeZone":"Asia/Seoul","buckets":{"upcoming":1,"today":0,"overdue":0,"completed":0}}`

`{"view":"dashboard","accessRevision":4,"projectId":null,"total":1,"referenceDay":"2026-12-24","timeZone":"Asia/Seoul","items":[{"id":"30000000-0000-4000-8000-000000000003","title":"확인","status":"To Do","dueDate":null,"assigneeName":null,"revision":0}]}`

`{"view":"choice","accessRevision":4,"projectId":"20000000-0000-4000-8000-000000000002","total":1,"purpose":"timer","statusRevision":0,"items":[{"id":"30000000-0000-4000-8000-000000000003","title":"확인","status":"To Do","statusName":"To Do","dueDate":null}]}`

`{"state":"applied","operation":"CREATE","canResume":false,"result":{"operation":"CREATE","effect":"CREATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":0,"detailRevision":0,"subtaskId":null,"subtaskRevision":null,"activityId":null}}`

<a id="api-task-02"></a>
## API-TASK-02 — 할 일 상세·하위·활동

- **연결 요구·관계:** [REQ-TSK-003](../../FUNCTIONAL_SPEC.md#fn-req-tsk-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-003) · [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004) · [REQ-TSK-005](../../FUNCTIONAL_SPEC.md#fn-req-tsk-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-005) · [REQ-TSK-007](../../FUNCTIONAL_SPEC.md#fn-req-tsk-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-007) · [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-TSK-010](../../FUNCTIONAL_SPEC.md#fn-req-tsk-010) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-010) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)

**신규 GET /api/workspaces/:workspaceId/tasks/:taskId** · Tasks query · `onehand.task.detail`. TaskHost, 상세·하위·댓글·정리 확인, 복사 작업, 04~08 결과 복구. Body: 없음. R.

| 요청/200 응답 | wire와 사용처 |
| --- | --- |
| TaskDetailRequest query view? | 생략 detail. detail 또는 result. 후자는 X-Task-Result와 위 TaskResultResponse 전용 |
| TaskDetailResponse | view:detail, accessRevision:R, task:Card와 description:string, assigneeId:ID/null 추가. 현재 담당이 회수되면 기존 M은 유지하고 assigneeName은 null. 미지정은 둘 다 null |
| statusRevision, definitions | R과 01의 Definition[3]. 현재 상태 선택용. 프로젝트는 읽기 전용 |
| subtasks | {id:ID,parentTaskId:ID,title:string,completed:bool,assigneeId:ID/null,assigneeName:string/null,revision:R}[] 위치순. 부모와 같은 표시 제한 |
| activities | Activity[] 사건 sequence 오름차순. 공통 id:ID, kind:comment/status/assignment, actorName:string, at:T. comment는 body:string, status는 status:S·statusName:string, assignment는 assigneeName:string/null(해제만 null)만 추가. 이전·새 담당 ID, 내부 Actor와 사건별 작업 제목은 이 패널에 전송하지 않는다. 당시 제목은 허용된 별도 활동 투영에서만 사용한다 |
| files | [5-5 AssetRef](ASSET_API.md#api-asset-02)[] = assetId:ID, refId:ID, displayName:string/null, mediaType:허용 MIME, sizeBytes:양의 정수. TASK.IMAGE 연결 순서. 원본 템플릿 ID·URL·바이트 없음 |

- 예 `GET /api/workspaces/10000000-0000-4000-8000-000000000001/tasks/30000000-0000-4000-8000-000000000003`. 작업과 P를 역조회해 W·J·활성을 확인하고 하위·현재 표시·활동과 참조를 독립 집합으로 읽는다. 조건·페이지 없이 전체 반환, 각 건수는 배열 길이다. `task-activity-section`처럼 자동 활동만 역순으로 먼저, 댓글은 등록순으로 뒤에 보인다. 같은 시각은 서버 순서를 유지한다. 상태는 당시 이름이 ID일 때만 번역한다. 표시명 변경·회수 후에도 인가된 과거 문구는 당시 이름이다. `Just now` 고정 목 시각을 운영 규칙으로 쓰지 않는다.

```json
{"view":"detail","accessRevision":4,"task":{"id":"30000000-0000-4000-8000-000000000003","projectId":"20000000-0000-4000-8000-000000000002","projectName":"시안","title":"확인","description":"","status":"Done","dueDate":null,"assigneeId":null,"assigneeName":null,"revision":1,"detailRevision":3},"statusRevision":0,"definitions":[{"id":"To Do","name":"To Do","color":"#4c16ad","order":0},{"id":"In Progress","name":"In Progress","color":"#78a3ed","order":1},{"id":"Done","name":"Done","color":"#55aa2d","order":2}],"subtasks":[{"id":"40000000-0000-4000-8000-000000000004","parentTaskId":"30000000-0000-4000-8000-000000000003","title":"대조","completed":false,"assigneeId":null,"assigneeName":null,"revision":0}],"activities":[{"id":"60000000-0000-4000-8000-000000000006","kind":"status","actorName":"작업자","at":"2026-12-24T01:00:00.000Z","status":"Done","statusName":"Done"},{"id":"70000000-0000-4000-8000-000000000007","kind":"comment","actorName":"작업자","at":"2026-12-24T01:00:00.000Z","body":"확인했습니다."}],"files":[]}
```

- `?view=result` 예 `{"state":"applied","operation":"COMMENT","canResume":false,"result":{"operation":"COMMENT","effect":"CREATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":1,"detailRevision":3,"subtaskId":null,"subtaskRevision":null,"activityId":"70000000-0000-4000-8000-000000000007"}}`. 부모를 열 수 없으면 404, 원본 합성 실패 503은 기존 방문의 상세만 재시도한다. 시간·실제 파일 읽기 실패가 댓글이나 작업을 지우지 않는다.

<a id="api-task-03"></a>
## API-TASK-03 — 할 일 생성

- **연결 요구·관계:** [REQ-TSK-001](../../FUNCTIONAL_SPEC.md#fn-req-tsk-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-001)

**신규 POST /api/workspaces/:workspaceId/tasks** · `onehand.task.create` · 전체·고정 P 보드/열·프로젝트 개요, 대시보드 추가 링크를 통한 신규 패널. Tasks가 03 생성 T를 조정한다.

| TaskCreateRequest body 전부 필수 | 타입·허용값 |
| --- | --- |
| title | 문자열 trim 후 1~200, 동명 허용 |
| description | 문자열 원문 0~4000, 빈 값은 `""` |
| projectId | ID. [PROJECT-01](PROJECT_API.md#api-project-01) choice/task 후보 또는 검증한 고정 P |
| status | S. 유효 열이면 그 ID, 기본 To Do. 알 수 없는 생성 화면용 URL 상태는 FE 기본, 잘못된 wire 값은 거절 |
| assigneeId | 후보 M ID 또는 null. P를 바꾸면 담당·후보 탐색을 초기화한다 |
| dueDate | D 또는 null. 1900-01-01~9999-12-31, 윤년·월말 왕복 검증. 폼 `""`만 adapter가 null로 변환 |

- `{"title":"확인","description":"","projectId":"20000000-0000-4000-8000-000000000002","status":"To Do","assigneeId":null,"dueDate":null}`
- 201 TaskWriteResponse `{"operation":"CREATE","effect":"CREATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":0,"detailRevision":0,"subtaskId":null,"subtaskRevision":null,"activityId":null}`
- `task=new`에서 열기·타이핑·신규 blur만으로 생성하지 않는다. 현재 `TaskPanel.select → useTaskEditor.commit`은 제목과 P가 모두 있으면 **선택도 첫 저장**이다. 프로젝트를 마지막으로 고른 경우도 포함한다. 제목 Enter/저장 버튼은 필수 오류까지 표시한다. 강제 전송도 IME를 존중한다. P 없는 선택은 초안만 바꾼다. 새 패널의 표시 설정은 TASK-09 읽기만 소비한다. author·완료 사건·하위·파일·프로젝트 이동 입력을 받지 않는다.
- 서버는 현재 P·W·J 및 지정 M을 검사하고 Task와 CREATE 결과를 공동 저장한다. 누락 제목·잘못된 날짜 400, 무권한 P 404, 새 담당 부적합 400 INVALID_RELATION, 최초 결합 뒤 자격 변경 409 STATE_CONFLICT. 실패는 기존 폼에서 수정한다. 저장 전 취소는 미생성, 제출 뒤 취소는 01 결과 확인이다. 성공하면 같은 ID로 `task=new`를 replace하고 taskProject/taskStatus만 제거해 02 상세로 인계한다. 현재 필터 밖이어도 생성 실패로 판단하지 않는다. 첫 전송 중에는 두 번째 생성과 P 변경을 막는다. 후행 편집은 부여된 ID와 저장 기준을 확인할 때까지 보류한다. 확정 전 미관측은 새 양식을 자동 생성할 근거가 되지 않는다.

<a id="api-task-04"></a>
## API-TASK-04 — 기존 할 일 필드 저장

- **연결 요구·관계:** [REQ-TSK-003](../../FUNCTIONAL_SPEC.md#fn-req-tsk-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-003)

**신규 PATCH /api/workspaces/:workspaceId/tasks/:taskId** · `onehand.task.edit` · 기존 패널의 실제 확정 필드. 4단계의 PUT은 목 store의 전체 병합에 맞춘 안이었다. 실연동에서 다른 dirty 입력과 회수된 M까지 재제출하지 않도록 바꾼다. 구형 PUT을 같은 API로 수용하지 않는다.

| TaskEditRequest body | 타입·검증 |
| --- | --- |
| expectedRevision 필수 | R, 편집 기준 부모 revision. detailRevision이나 M 판본과 다름 |
| title?, description?, status?, assigneeId?, dueDate? | 03의 동일 타입과 검증을 쓰되 정확히 하나만 존재. 누락은 유지, 설명 `""`은 비우기, 담당·기한 null만 해제. projectId는 기존 값과 같아도 금지 |

- `{"expectedRevision":0,"assigneeId":"50000000-0000-4000-8000-000000000005"}` → 200 TaskWriteResponse `{"operation":"EDIT","effect":"UPDATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":1,"detailRevision":1,"subtaskId":null,"subtaskRevision":null,"activityId":"60000000-0000-4000-8000-000000000006"}`
- 제목·설명은 기존 작업의 해당 blur, 제목 Enter, 상태·담당·기한은 선택 또는 명시 해제 시 각각 한 의도다. `{"expectedRevision":1,"description":""}`은 담당자 명령이 아니다. 다른 작업·프로젝트·하위·활동·server 필드 혼입과 복수 필드는 400이다.
- Tasks는 부모와 P 확인 → 현재 판본 비교 → 지정한 새 M만 후보 대조 → 실제 변경과 필요한 활동 및 결과를 T로 확정한다. 담당을 생략하면 회수된 기존 참조도 그대로 둔다. 이미 회수된 ID를 명시하면 기존값과 같아도 400 INVALID_RELATION 또는 결합 뒤 변경이면 409 STATE_CONFLICT. null 명시 해제나 유효한 새 M 선택은 가능하다. 담당 변경 전후 ID와 새 이름(해제 시 null), 상태 전후 ID와 당시 새 원명은 각각 해당 변경에만 기록한다. 409 판본 충돌은 최신 02와 로컬 편집을 비교한다. 빈 제목은 저장하지 않고 해당 입력만 보존한다.

<a id="api-task-05"></a>
## API-TASK-05 — 할 일 완료·해제

- **연결 요구·관계:** [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)

**신규 PUT /api/workspaces/:workspaceId/tasks/:taskId/completion** · `onehand.task.complete` · DashboardTaskRow의 체크/해제. 이 리소스에는 목표값 전체를 준다. 보드 열 표시와 상세의 04 상태 선택을 구분한다.

| TaskCompleteRequest body | 타입·검증 |
| --- | --- |
| expectedRevision, completed | 필수 R, 필수 bool. true는 Done, false는 To Do. false를 누락으로 처리하거나 현재 상태를 토글하지 않는다 |

- `{"expectedRevision":1,"completed":false}` → 200 TaskWriteResponse `{"operation":"COMPLETE","effect":"UPDATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":2,"detailRevision":2,"subtaskId":null,"subtaskRevision":null,"activityId":"60000000-0000-4000-8000-000000000006"}`
- Tasks가 현재 J·부모·기대 판본을 확인한다. In Progress에 false를 보내도 To Do다. 다른 필드·담당·하위를 재검증 대상으로 다시 제출하지 않는다. 실제 전환이면 04와 같은 상태 사건을 같은 T에 한 번만 저장한다. 목표가 이미 같으면 UNCHANGED와 원 판본·null activityId다. 400 타입 오류, 경합 409, 미적용 시 이전 체크 표시, 완료 후에도 행·담당·기존 시간 유지. 보드·요약·상세·대시보드 활동을 같은 ID로 갱신한다. 대시보드의 같은 행만 pending 처리한다. 충돌 때 반대 동작을 보내지 않고 01을 갱신한다. 응답 유실은 02 result부터 확인한다. 무권한이면 해당 행과 열린 상세를 함께 격리한다.

<a id="api-task-06"></a>
## API-TASK-06 — 하위 작업 추가

- **연결 요구·관계:** [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004)

**신규 POST /api/workspaces/:workspaceId/tasks/:taskId/subtasks** · `onehand.task.subCreate` · 저장된 부모에서 SubtaskCreate 저장/Enter. 추가를 열거나 blur·취소·Escape만으로는 생성하지 않는다.

| TaskSubcreateRequest body | 타입·검증 |
| --- | --- |
| title | 필수 문자열 trim 후 1~200. 담당·완료·위치·부모 판본 입력 금지 |

- `{"title":"대조"}` → 201 TaskWriteResponse `{"operation":"ADD_SUBTASK","effect":"CREATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":1,"detailRevision":2,"subtaskId":"40000000-0000-4000-8000-000000000004","subtaskRevision":0,"activityId":null}`
- Tasks가 동일 W·P와 활성 부모를 잠가 마지막 위치 뒤 미완료·무담당 하위 한 건, 상세 판본과 결과를 함께 확정한다. 형제·부모 필드는 유지한다. 공백 400은 입력에 복귀, 부모 제거 404는 닫고 새 추가 금지. 저장 유실은 02 결과의 하위 ID, 성공은 02 최신 하위로 확인하고 추가 입력만 닫는다.

<a id="api-task-07"></a>
## API-TASK-07 — 하위 작업 필드 저장

- **연결 요구·관계:** [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004)

**신규 PATCH /api/workspaces/:workspaceId/tasks/:taskId/subtasks/:subtaskId** · `onehand.task.subEdit` · SubtaskRow 이름/체크/담당 확정.

| TaskSubeditRequest body | 타입·검증 |
| --- | --- |
| expectedRevision | 필수 R. 제목 편집 시작 때의 하위 판본 또는 현재 표시 중인 해당 행 판본 |
| title?, completed?, assigneeId? | 하나 이상. 06 제목, bool, 후보 M ID/null. 단일 항목 또는 dirty 제목과 한 선택의 동시 확정만 허용. 완료와 담당 동시 제출 금지. 누락은 유지 |

- `{"expectedRevision":0,"title":"최종 대조","completed":true}` → 200 TaskWriteResponse `{"operation":"EDIT_SUBTASK","effect":"UPDATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":1,"detailRevision":3,"subtaskId":"40000000-0000-4000-8000-000000000004","subtaskRevision":1,"activityId":null}`
- 같은 행 안 포커스 이동은 제목을 단독 저장하지 않는다. 행 이탈·Enter는 dirty 제목만, 체크·담당은 해당 선택에 미확정 제목을 합친다. 언어·창 닫기로 이동은 제외한다. Tasks는 활성 부모·정확한 하위·하위 판본·새 담당을 04와 같이 대조하고 해당 하위와 부모 상세 판본·결과를 같은 T에 쓴다. false와 null을 보존한다. 다른 부모 404, 무효 제목/담당 400, 낡은 행 409. 일부 성공 없이 실패한 patch와 기준을 함께 유지한다. Escape·다시 읽기는 행의 미확정 입력만 폐기하며 제출 중이면 원 결과부터 확인한다. 하위 삭제 메뉴는 안내다.

<a id="api-task-08"></a>
## API-TASK-08 — 댓글 등록

- **연결 요구·관계:** [REQ-TSK-005](../../FUNCTIONAL_SPEC.md#fn-req-tsk-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-005)

**신규 POST /api/workspaces/:workspaceId/tasks/:taskId/comments** · `onehand.task.comment` · TaskCommentForm의 등록. 저장 전 부모에서는 입력 안내만 보인다.

| TaskCommentRequest body | 타입·검증 |
| --- | --- |
| body | 필수 문자열 trim 후 1~4000. 내부 공백·개행·이모지·언어 원문 보존. HTML로 해석하지 않는다. 작성자·시각·제목·활동 ID·revision 입력 금지 |

- `{"body":"대조 완료\n확인했습니다."}` → 201 TaskWriteResponse `{"operation":"COMMENT","effect":"CREATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":1,"detailRevision":4,"subtaskId":null,"subtaskRevision":null,"activityId":"70000000-0000-4000-8000-000000000007"}`
- Enter는 줄바꿈, 명시 등록만 전송한다. Tasks가 현재 수행자와 활성 부모를 다시 읽어 서버 시각·작업명·작성자명을 고정하고 COMMENT 한 건, 상세 판본과 결과를 T로 저장한다. 400 공란·초과, 404 부모 상실, 409 실행 문맥 변경을 구분한다. 미적용이면 현재 방문의 초안·포커스를 유지한다. 대기 중 취소는 자동 재등록하지 않는다. 성공이 확인된 동일 입력만 비우고 다음 키로 교체한다. 재조회 오류면 activityId로 확인하고 가짜 성공 행을 더하지 않는다. 편집·삭제·알림 발송은 없다.

<a id="task-consumer"></a>
## 소비자 전환과 실패 후 복귀 · 01~08

**목과 live의 차이**. `features/tasks/data/create-task-store.ts`의 read/current는 전체 객체 복사, submit Map은 일부 생성의 ID 재사용, edit는 draft 병합과 전체 담당 검사, editSubtask는 같은 값에도 판본을 올린다. 목의 고정 시각·시나리오·문서 초기화와 서버 영속성을 구분한다. 01/02의 제한 DTO를 완전한 Task로 가장하지 않는다. Tasks 공개 adapter에서 DTO와 UI 타입을 분리하고 taskId·subtaskId·refId로 합친다. 03~08은 최소 영수증 뒤 별도 조회로 바뀐다. 신규/이전 method 혼용·목 fallback·이중 쓰기를 금지한다.

1. AppShell의 TaskHost는 `task`가 있고 applyTemplate/create가 없을 때 연다. `TaskLink`, 대시보드의 `/app/tasks?task=new`, 프로젝트 개요/보드 고정 P, 시간 기록의 현재 작업 링크, 검색·최근 방문·직접 주소를 구별한다. 고정 생성은 허용 P만, 전역은 PROJECT-01 choice/task 전체를 사용한다. 기존은 taskId로 02를 읽어 P를 결정한다. 다른 부모 힌트나 허용되지 않은 P·주소는 대체 저장 없이 거절한다. 최근 방문은 읽기 성공한 기존 작업만 남긴다. `taskPanelEntry` 내부 진입은 검증된 이전 화면, 직접 진입은 task/taskProject/taskStatus만 제거하고 허용된 경로·탭·필터·스크롤·포커스를 복구한다. TaskActions의 링크 복사는 현재 URL 전체 대신 허용된 경로와 작업 ID만 복사한다. 링크는 공개 자격이 아니다.
2. 실제 `useTaskDirectory`는 taskQ를 URL에 넣는다. live에서는 개인정보·작업명이 브라우저 기록·referrer에 남지 않도록 검색어를 현재 문서 메모리에 두고 비민감 방문 키로 복원한다. 새 문서에서 복원 불가하면 검색만 비운다. 필터 편집과 적용·취소, 적용 상태와 새 작업 초기 상태를 분리한다. 저장 뒤 기존 조건을 지키며 검색에 안 맞는 행을 억지로 넣지 않는다.
3. **즉시 저장**. `useTaskEditor`의 saved·draftRef·pending과 별도로 adapter/hook은 확정 기준본, 필드별 dirty/편집 시작값, 전송 의도와 제출 snapshot을 둔다. 제목 blur 중 담당 선택처럼 이미 들어온 별개 확정은 같은 부모의 한 직렬 대기열에서 순서대로 처리한다. 제출한 필드는 중복 클릭을 막고 아직 전송하지 않은 다른 입력은 유지한다. blur로 pending이 된 순간 두 번째 선택을 조용히 잃지 않도록 이벤트를 포착하거나 입력 전까지 명시적으로 비활성화한다. 하위는 각 행별 큐이고 댓글·추가는 각 폼별이다. 중복 Enter/blur는 같은 확정 한 건으로 묶는다.
4. 예를 들어 부모 판본 4의 제목 확정 뒤 기한 선택이 대기하면 첫 성공 5를 확인한 후 이전 기준과 자기 확정값을 대조한다. 02가 5이고 외부 수정이 없으며 다음 입력의 기준값도 같을 때만 다음 제출을 5로 잇는다. 6이 보이거나 기준값이 다르면 자동으로 최신 판본을 붙이지 않는다. 새로 읽은 값은 편집하지 않은 필드만 채운다. 성공한 snapshot과 같은 편집 세대만 dirty를 해제하고, 최신 입력을 과거 전체 응답으로 대체하지 않는다. 상세 판본은 묶음의 신선도, 하위 판본은 그 행의 편집 기준이다. 다른 하위·댓글만 바뀌어도 본문을 다시 쓰지 않는다. 409는 충돌한 기준·저장본·초안을 구분하고 사용자가 다시 확정한다.
5. 저장 실패·불명은 다음 의존 제출을 멈춘다. 동일 입력의 재시도, 명시 재조회/초안 폐기, 확인된 미적용 뒤 수정한 새 의도를 구분한다. 성공 시 결과 판본보다 낮은 조회를 적용하지 않는다. 02 및 관련 01·활동·요약·시간 후보·최근 방문 표시를 영향별로 무효화한다. 저장 후 조회 실패는 저장됨과 갱신 실패를 분리하고 조회만 재시도한다. 닫기·Escape·뒤로/앞으로·다른 작업 진입은 미제출 의도만 폐기한다. FE Abort는 서버 rollback을 보장하지 않는다. 지연 성공도 이전 계정이나 현재 다른 작업을 열지 않는다.
6. app/provider가 네트워크 모드와 권한 문맥을 주입한다. page는 공개 feature로 route 조합, hook은 조회·명령·재시도, component는 제어 입력·표시·callback, 공통 User client는 bearer와 갱신을 맡는다. TanStack Query의 서버 상태·복잡한 폼의 React Hook Form/Zod 적용 기준과 현행 ref/local state를 구분한다. Admin은 별도 보호 경로와 client이며 task 호출이 없다. 목에는 업무 HTTP가 없어야 한다.
7. query key를 모드·계정·세대·W/M·접근 판본·P·작업·목적별로 분리한다. 토큰·의도 키·검색 원문은 제외한다. `useTaskEntry`·`useTaskMutation`의 방문 키와 요청 객체에 편집/제출 세대를 더해 성공·오류·finally·재시도 버튼·포커스의 유효성을 각각 확인한다. 인증/권한 상실 시 예전 캐시·초안·선택·미리보기·이전 방문을 격리하고 정상 권한이 확인될 때까지 표시하지 않는다. 언마운트 때 AbortSignal을 실제 호출과 목 지연까지 전파하고 타이머·구독·스크롤·listener를 해제한다. 실패/제한/빈 원본/일치 없음/재조회 중을 따로 표시한다.
8. ko·ja·en 전환은 초안·오류 위치·실행 타이머·등록 원문을 유지한다. 조합 중·종료 직후 Enter/Escape, keyCode 229와 중단된 composition을 구분한다. 언어 메뉴·닫기 버튼의 blur는 저장하지 않는다. 키보드·터치 선택, 아이콘 이름·label·aria-invalid/describedby, pending/status·alert, 조합 종료·오류/취소 후 현재 방문의 유효한 초점만 복원한다. 좁은 폭·확대·동작 줄이기와 보드 스크롤을 검증한다.

### 후속 소비와 권한

- 5-11 인계. 보드/상세 TaskActions는 Owner의 보관 선택과 별도 삭제 확인을 구분한다. 11이 작업·상세 판본을 다시 검증한다. 16은 별도 O+J와 원본 판본으로 **새** 작업·하위·이미지 슬롯·COPY 참조를 일괄 확정한다. 기존 작업의 상태·담당·댓글·시간을 복제하지 않는다. 이후 원본 템플릿 변경/삭제로 새 작업의 파일을 해제하지 않는다. 반복·하위 삭제·댓글 메뉴와 일반 작업의 직접 첨부는 안내만 제공한다. 사용자 정의 상태 추가·작업 이동·일반 파일 업로드는 지원하지 않는다.
- [5-5](ASSET_API.md#api-asset-02). ASSET-01은 템플릿 편집 시 검증된 PNG/JPEG/WebP 한 파일마다 1~2,097,152바이트, 실제 판독·봉인·수명 조건을 적용한다. 작업의 파일 0..N개에는 새 TaskImage가 가리키는 `GET /api/assets/:assetId?use=member&workspaceId=…&refId=…`를 쓴다. 원본이 아닌 현재 작업의 W·J·ACTIVE·슬롯과 AssetLink.ACTIVE·파일 버전을 외부 읽기 뒤 다시 확인한다. 보관·삭제·회수 후 차단한다. 부분 실패는 해당 파일만 재조회하며 저장소 결과 불명·미사용 정리와 복사 경합은 Assets가 대사한다. LocalImageCard의 Blob을 refId·문맥·방문별로 분리하고 교체·닫기·해제·권한 변경 때 Object URL을 revoke한다. 늦게 받은 Blob은 폐기하며 이미 전달한 바이트를 회수했다고 보지 않는다.
- [5-12 인계](TIME_API.md#api-time-01). 상세 02를 읽고 시간 표시 자격으로 TIME-01에 P+작업을 함께 지정한다. 허용 기록만 일자·초·소속 표시와 전체 누적 초를 받아 TaskTimeToggle/Records를 조립한다. 팀원 부재는 대체 표시, 오류는 0초가 아니다. 처음에는 기록이 없거나 펼친 경우의 시작 경로와 수동 입력·추가 경로를 구분한다. 이탈 시 열린 시간 패널만 닫고 현재 실행 타이머는 보존한다. 시간 창·작업 링크의 복귀는 권한과 실제 경로를 다시 확인한다.
- P 변경 시 수동·타이머의 선택 작업을 지우고 01 choice를 갱신한다. 수동 입력의 본인/Owner 대리와 타이머 본인·P별 최초 요율을 구분한다. TIME-02에서 현재 같은 P의 ACTIVE 작업을 재검사해 저장 당시 taskName을 남긴다. 조회는 현재 제목 우선, 보관/삭제 후 저장한 이름과 시간·금액을 유지하고 링크를 닫는다. 미저장 해당 타이머만 종료·폐기한다. 권한 오류를 과거 이름 공개 허가로 쓰지 않는다. 정리와 시간 저장은 같은 작업 잠금을 따른다. 저장 선행은 보존, 정리 선행은 새 연결 거절이다. 서버에서 타이머를 저장·공동 폐기할 범위와 다중 기기 복구는 Q-009·5-11/12 확인 대기다.
- [5-29 인계](NAV_API.md). NAV-02 검색, NAV-03의 대시보드 활동은 Tasks 공개 query에 현재 보이는 P·활성 작업만 요청한다. `dashboard-values`의 사건 ID·당시 작업명·작성자·시각·유형·상태 원명을 쓰고 댓글 본문·이메일은 집계로 넘기지 않는다. 계정별 필터는 M·Actor의 실제 계정 연결로 검증한다. 프로젝트 개요의 기존 recordedOverview 활동과 실시간 Task 사건을 중복 합치지 않는다. 일반 활동 합성 범위·기간·대체 표시와 부분 실패는 5-29에서 확인한다. 대시보드 체크 행은 01/05의 직접 소비다. 같은 작업의 동일 시각은 sequence, 여러 작업의 동일 시각은 작업 ID와 sequence로 안정화한 후 타 영역과의 최종 정렬은 소비자가 소유한다.

### 오류·관측·구현 인계

모든 API에 [C05·C09·C10](COMMON.md)을 아래와 같이 적용한다. HTTP status와 `statusCode` 일치, error는 아래 문자열, 선택 message는 안전 문구, field는 허용한 DTO 키, retryable은 bool이다. 예 `{"statusCode":409,"error":"REVISION_CONFLICT","retryable":false}`. 실제 HttpExceptionFilter의 Nest/Domain/일반 오류 차이를 adapter에서 처리하고 새 오류가 기본 500으로 떨어지지 않게 매핑한다.

| HTTP와 error | 적용·사용자 복구 | 수준 |
| --- | --- | --- |
| 400 VALIDATION_FAILED / INVALID_RELATION | 전 API 형식·금지 필드, 새 담당 부적합은 관계 오류. 현재 입력 유지·재선택, 타인 여부 은닉 | debug/warn |
| 401 AUTH_REQUIRED / SESSION_EXPIRED | 갱신 가능 여부를 공통 client에서 확인, 불가하면 안전한 재로그인. 변경은 원 결과 우선 | warn |
| 403 FORBIDDEN / 404 NOT_FOUND | 공간·기능 제한 / 타 공간·누락·비활성·다른 부모·은닉 대상. 화면 정리 후 허용 목록 재조회 | warn/info |
| 409 REVISION_CONFLICT / STATE_CONFLICT | 낡은 M은 NAV부터, 변경 판본·관계·정의 변경·불명확한 Actor·실행 마감은 최신 대상 재확인 | warn |
| 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING / COMMAND_CLOSED | 03~08의 다른 입력·진행 대기·미적용 종결. 자동 새 키 금지 | warn/info |
| 410 RESULT_EXPIRED / 429 RATE_LIMITED | 결과 기한 이후 대사 / 제한 적용 시 대기 후 확인 | info/warn |
| 503 READ_FAILED / WRITE_FAILED / RESULT_UNKNOWN, 500 INTERNAL_ERROR | 읽기만 재시도 / rollback 확인 / 결과 조회부터 / 안전한 진단번호 안내. 원 parser·지문 키 미지원이면 변경 차단, 원장만으로 적용·종료 판정 가능할 때만 GET 허용 | error |

각 절의 event key 뒤 `.succeeded`·`.failed`·`.replayed`(변경 재생만)를 붙인다. application logger port에서 정상 조회 debug, 확정·재생 info, 실패는 표 기준으로 정규화한 request ID·소유 모듈·동작·단계·결과 코드·소요 시간·commit/rollback/불명·재시도 가능 여부만 허용한다. 예상 취소는 장애가 아니다. 업무 ID 원문·의도 키·지문·자격·이름·댓글·본문·파일명·검색어·외부 오류·stack은 일반 로그·분석·영속 캐시에서 제외한다. 업무 저장과 진단을 분리하며 임시 console을 남기지 않는다.

[공통 작성 규칙 8절](../../DESIGN_WORK_RULES.md#implementation) 적용. 후속 BE class/interface 위 `// 역할 : ...`, controller method `// API : ...`, 내부 메서드·mapper `// 기능 : ...`, 주요 인가·잠금·확정·복구 단계 `// 1. ...`·`// 2. ...`. FE component·hook·handler·adapter와 이름 있는 함수 위 `// 기능 : ...`, 의미 있는 단계 번호와 필요 시 `// 이유 : ...`·`// 의미 : ...`를 한국어로 적는다. 복잡한 callback을 명명하고 코드 단순 번역은 피한다. 구현 전 confirmed와 별도 승인, 후속 HTTP·DB 통합·소비자 회귀·브라우저 확인은 [수용 사례](../../EXECUTION_PLAN.md#stage5-10-draft-20261224)를 따른다.

## 5-11 공유 정본 · 아래 09~16은 4단계 윤곽만 유지

상태 조회의 신규 폼 소비와 정리 시 상세 판본 필요성만 연결한다. 5-11 상세 설계는 미착수이며 아래 후보는 확정 계약이 아니다.

<a id="api-task-09"></a>
## API-TASK-09 — 공간 할 일 상태 표시 설정

- **연결 요구·관계:** [REQ-TSK-006](../../FUNCTIONAL_SPEC.md#fn-req-tsk-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-006) · [REQ-TSK-001](../../FUNCTIONAL_SPEC.md#fn-req-tsk-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-001)
- **호출 화면·소비자:** User Web — 신규 작업 패널의 현재 상태 표시와 공간 상태 설정 화면. 표시 조회는 변경 권한을 주지 않는다.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/task-status-settings` · W. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskStatusesRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskStatusesResponse`:** 200 revision,items:{id,name,color,order}[]. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 고정3개 상태 ID/완료 의미 유지. 현재표시 설정 조회.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>) · [task-status-settings.tsx](<../../../../FE/user-web/src/features/tasks/components/task-status-settings.tsx>) · [task-status-values.ts](<../../../../FE/user-web/src/features/tasks/model/task-status-values.ts>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>). event key `onehand.task.statuses.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-10"></a>
## API-TASK-10 — 상태 표시 설정 저장

- **연결 요구·관계:** [REQ-TSK-006](../../FUNCTIONAL_SPEC.md#fn-req-tsk-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-006)
- **호출 화면·소비자:** User Web — 할 일 상태 설정, Owner만 변경 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/task-status-settings` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskStatusessaveRequest`:** body expectedRevision:int,items:{id,name:string(1~40),color:8색 enum,order:int}[]. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskStatusessaveResponse`:** 200 상태설정+revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 3고정ID·이름대소문자무시중복금지·Done마지막·앞2개순서 검증.
- **저장·rollback·이력:** T: 상태설정 전체+revision. 작업 status ID 변경/새상태 생성/삭제 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-10+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>) · [task-status-settings.tsx](<../../../../FE/user-web/src/features/tasks/components/task-status-settings.tsx>) · [task-status-values.ts](<../../../../FE/user-web/src/features/tasks/model/task-status-values.ts>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>). event key `onehand.task.statusesSave.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-11"></a>
## API-TASK-11 — 할 일 보관·삭제

- **연결 요구·관계:** [REQ-TSK-007](../../FUNCTIONAL_SPEC.md#fn-req-tsk-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-007)
- **호출 화면·소비자:** User Web — 보드 카드 또는 작업 상세 메뉴에서 Owner가 보관을 선택하거나 삭제를 확인할 때 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/tasks/:taskId/lifecycle` · O+프로젝트. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskLifecycleRequest`:** body expectedRevision:int,action:archive/delete. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskLifecycleResponse`:** 200 id,lifecycle:archived/deleted,revision?. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 작업 보관/삭제→해당 연결 조회 갱신. 저장된 프로젝트 시간은 유지; FE 미저장 해당 타이머 종료/폐기. 5-10의 보드/상세가 주는 부모·상세 판본을 확인 시점에 함께 고정해야 한다. 부모 판본만 받는 4단계 후보는 하위·댓글 변경을 놓치므로 5-11에서 확인 입력을 보완하고 전송·처리 조건을 검증한다.
- **저장·rollback·이력:** T: 작업·소유 하위·활동과 [복사 첨부](ASSET_API.md#consumers)의 노출/보존 처리+의도. 원본 템플릿과 저장한 시간은 삭제 대상에서 제외한다. 세부 삭제 보존은 관계 초안과5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-11+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 상태/revision,403 비Owner; 확인취소는 호출 없음. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>). event key `onehand.task.lifecycle.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-12"></a>
## API-TASK-12 — 작업 템플릿 조회

- **연결 요구·관계:** [REQ-TSK-008](../../FUNCTIONAL_SPEC.md#fn-req-tsk-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-008) · [REQ-TSK-009](../../FUNCTIONAL_SPEC.md#fn-req-tsk-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-009) · [REQ-TSK-010](../../FUNCTIONAL_SPEC.md#fn-req-tsk-010) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-010)
- **호출 화면·소비자:** User Web — `/app/tasks?tab=Templates`, 같은 작업공간의 템플릿 목록/상세. 생성·이름 변경은 Owner / 템플릿 내부 할 일 생성/편집/삭제, 같은 작업공간 Owner / 프로젝트 할 일의 템플릿 적용 창 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** TaskTemplates application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/task-templates` · W+현행 템플릿 접근. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskTemplatesRequest`:** query templateId?:id + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskTemplatesResponse`:** 200 items:{id,name,revision,itemCount}[] 또는 templateId가 있으면 {id,name,revision,items:{id,title,description,revision,subtasks:{id,title,completed}[],assetRefs}[]}. 파일은 인가된 AssetRef이며 원본/복사본 식별을 구분한다.
- **처리·데이터 연결:** 원본 템플릿과 복사 작업은 독립. 상세 없는 ID를 다른 템플릿으로 대체하지 않음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [template-types.ts](<../../../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../../../FE/user-web/src/features/task-template/model/template-values.ts>) · [task-panel.tsx](<../../../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>). event key `onehand.task.templates.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-13"></a>
## API-TASK-13 — 작업 템플릿 생성

- **연결 요구·관계:** [REQ-TSK-008](../../FUNCTIONAL_SPEC.md#fn-req-tsk-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-008)
- **호출 화면·소비자:** User Web — `/app/tasks?tab=Templates`, 같은 작업공간의 템플릿 목록/상세. 생성·이름 변경은 Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** TaskTemplates application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/task-templates` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskTemplatecreateRequest`:** body name:string(trim1~120). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskTemplatecreateResponse`:** 201 template{id,name,items:[],revision}. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 명시 저장→빈 템플릿 생성.
- **저장·rollback·이력:** T: 템플릿+의도. 삭제템플릿 API를 신설하지 않음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-13+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [template-types.ts](<../../../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../../../FE/user-web/src/features/task-template/model/template-values.ts>). event key `onehand.task.templateCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-14"></a>
## API-TASK-14 — 작업 템플릿 이름 저장

- **연결 요구·관계:** [REQ-TSK-008](../../FUNCTIONAL_SPEC.md#fn-req-tsk-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-008)
- **호출 화면·소비자:** User Web — `/app/tasks?tab=Templates`, 같은 작업공간의 템플릿 목록/상세. 생성·이름 변경은 Owner 행동 중 `PATCH`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** TaskTemplates application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/task-templates/:templateId` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskTemplaterenameRequest`:** body name:string(1~120),expectedRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskTemplaterenameResponse`:** 200 template+revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 해당 이름만 변경.
- **저장·rollback·이력:** U: 템플릿 이름+revision. 취소는 미저장초안만 폐기. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-14+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [template-types.ts](<../../../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../../../FE/user-web/src/features/task-template/model/template-values.ts>). event key `onehand.task.templateRename.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-15"></a>
## API-TASK-15 — 템플릿 항목 편집 명령

- **연결 요구·관계:** [REQ-TSK-009](../../FUNCTIONAL_SPEC.md#fn-req-tsk-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-009)
- **호출 화면·소비자:** User Web — 템플릿 내부 할 일 생성/편집/삭제, 같은 작업공간 Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** TaskTemplates application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/task-templates/:templateId/item-commands` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskTemplateitemsRequest`:** body action:create/update/delete,itemId?:id(update/delete 필수),expectedItemRevision?:int(update/delete 필수),item?:{title:string1~200,description:string≤4000,subtasks:{id?:id,title:string,completed:boolean}[],assetIds:id[]}(create/update 필수). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskTemplateitemsResponse`:** 201(created) 또는200(updated/deleted),templateRevision:int,item:null|{id,title,description,revision,subtasks:{id,title,completed}[],assetRefs}. 삭제는 item=null, 생성/수정은 저장 ID·항목 revision을 반환한다.
- **처리·데이터 연결:** 명시 전체 저장에서 하위/이미지 파일을 함께 검증. update/delete는 대상 항목 revision, rename/apply는 부모 template revision을 검사. 생성은 부모 버전 충돌을 새 필수 조건으로 만들지 않음.
- **저장·rollback·이력:** T: 해당 항목/하위/파일 참조+항목 revision(생성0)+부모 template revision 증가+의도. 다른 항목/복사된 작업 불변. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-15+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 소속/파일,409 revision. 미저장 하위 확정은 브라우저 초안만. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [template-types.ts](<../../../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../../../FE/user-web/src/features/task-template/model/template-values.ts>). event key `onehand.task.templateItems.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-16"></a>
## API-TASK-16 — 템플릿을 프로젝트에 일괄 복사

- **연결 요구·관계:** [REQ-TSK-010](../../FUNCTIONAL_SPEC.md#fn-req-tsk-010) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-010)
- **호출 화면·소비자:** User Web — 프로젝트 할 일의 템플릿 적용 창 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/projects/:projectId/task-template-applications` · O+프로젝트. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용. [PROJECT-01 template](PROJECT_API.md#api-project-01)의 적용 대상과 저장 시점의 O+J를 다시 대조한다.
- **요청 DTO 후보 `TaskApplyRequest`:** body templateId:id,sourceRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskApplyResponse`:** 201 taskIds:id[],tasks:TaskSummary[],operationId. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Tasks application이 template 공개 query로 원본확인→새 작업/하위/파일 식별자로 복사.
- **저장·rollback·이력:** T: 전체 새 작업/하위/파일참조+의도 signature. 하나라도 실패하면 전체 rollback. 동일키/동일선택은 같은 taskIds; 새 의도는 추가복사. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-16+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 sourceRevision/IDEMPOTENCY_MISMATCH,400 빈템플릿. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. sourceId/revision은 명령·의도기록이며 Task에 영구 provenance FK를 요구하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [template-types.ts](<../../../../FE/user-web/src/features/task-template/model/template-types.ts>) · [task-panel.tsx](<../../../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>). event key `onehand.task.apply.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
