# TASK API · 5-10 상세와 5-11 윤곽

2026-12-24 KST · **[5-10 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-10-review-20261224)** · 계약 상태: draft · [Task DB](../DB-SCHEMA/TASK.md) · 2026-12-17의 별도 검토 완료는 4단계 윤곽 기준이다.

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
| header X-Workspace-Membership, X-Membership-Revision | [NAV-01](NAV_API.md#api-nav-01)의 M ID 한 개, R 십진 문자열 한 개(예 `0`) 필수 | 모든 요청에서 현재 계정·W·JOINED M 및 최신 판본과 비교한다. 현재 헤더가 낡았으면 409 후 NAV부터 갱신한다. 실행 지문에 보존한 최초 판본을 새 헤더로 대체하지 않는다. W.accessRevision은 조회 범위와 FE 무효화에 사용하며 쓰기 헤더로 보내지 않는다 |
| header Idempotency-Key | 03~08에만 필수. 새 의도마다 무작위 UUID v4 | 예 `90000000-0000-4000-8000-000000000009`. 동일 명령 확인·재시도만 재사용 |
| header X-Task-Result | 01·02의 view=result에만 필수. 원 키 한 개 | 실행·인가 효력 없음. GET에 Idempotency-Key 금지 |
| header Origin, X-Request-Id, Content-Type | 허용 User Origin, 추적 UUID 선택, 변경은 application/json | 변경 Origin 필수, 조회 생략은 동일 출처 입증 때만. 추적값 누락/불신 시 서버 재생성 |
| cookie, query, body | 쿠키 사용·변경 없음. GET Body: 없음. 변경 query 없음, body는 단일 JSON 객체 | TLS, credentials omit. X-Auth-Context·CSRF용 쿠키·Set-Cookie 없음. 인증 회전은 AUTH에서만 수행 |

- C03 적용. 허용 User 출처·Vary: Origin·OPTIONS에 실제 GET/POST/PATCH/PUT과 위 전송 헤더를 명시한다. Origin/위조 요청 방어와 인증·인가를 CORS로 대체하지 않는다. 업무 응답의 성공·오류는 application/json, Cache-Control: no-store, X-Request-Id이며 교차 출처 노출에 Access-Control-Expose-Headers: X-Request-Id가 필요하다. 추적 헤더를 읽을 수 없어도 그것만으로 저장을 반복하지 않는다. OPTIONS·앞단 차단은 업무 JSON을 보장하지 않아 응답을 읽지 못하면 결과 확인 절차를 따른다. 현재 BE main.ts의 User/Admin 출처와 credentials 설정만으로 새 조합을 검증하지 않았다.
- **변환 경계**. 현 Nest 기본 파싱과 전역 ValidationPipe만으로는 중복 키·수 표기·탈락한 속성을 복원할 수 없다. 이 경로는 추적 ID를 먼저 부여하고 크기를 제한한 원 요청에서 단일값 헤더(원 목록)·query(디코딩 뒤)·JSON 키 중복(escape 해석 뒤)과 숫자 표기, GET 본문 금지(빈 객체 포함)을 확인한다. 앞단에서 병합·탈락하면 해당 계층에서 먼저 거절한다. 값과 키를 로그로 남기지 않는다. AuthGuard·resolver 뒤 path UUID·헤더·query와 객체 구조를 검사한다. 변경 body는 변환으로 속성이 사라지기 전에 키 존재를 보전한다. `__proto__` 등 숨은 속성도 거절한다. 전체 공통 DTO로 먼저 변환하지 않고 전용 pipe/mapper가 원장 버전에 맞는 분기에서 검증한다. 전역 whitelist·forbidNonWhitelisted와 같은 엄격성을 유지한다. 허용 속성과 타입 확인 전 암묵 숫자·불리언 변환을 금지한다. 전체 FE payload를 보내고 서버가 버리는 방식은 허용하지 않는다. 안전한 중간값만 application으로 전달하고 의도 잠금 뒤 신규/기존 규격 선택이 달라지면 요청 수명 안에서 원 표현으로 재검증한다. 인증·검증 거절 시 업무 쓰기 없음.
- 표에서 ?만 생략 가능하다. 필수값 누락·null·공란은 명시 허용 외 400. 배열·중첩 객체·추가/숨은 필드·중복 키·빈 PATCH 금지. JSON 정수·불리언 자리에 문자열을 넣지 않는다. 헤더 판본은 해당 범위의 0 또는 선행 0 없는 십진 문자열이다. ID는 위 형식, R은 0~2147483647 JSON 정수(소수·지수·음수 금지), bool은 true/false. D는 YYYY-MM-DD 달력일, T는 UTC ISO 밀리초. FE와 서버 모두 문자열은 유효 Unicode, NUL·짝 없는 surrogate 거절, JS trim과 UTF-16 단위로 검증한다. 임의 번역·정규화·절단 금지. DB text의 길이와 차이가 있어 동일 검사기를 모든 입력·이관에 적용한다. 현행 제목·하위 제목 입력의 maxLength 200과 설명·댓글 입력의 4000은 편집 중 원문 한도다. 서버는 전송된 제목·댓글을 trim한 뒤 표의 길이를 검사하고 설명 공백은 보존한다. IME 조합 중간 문자열을 잘라 저장하지 않는다. UUID는 16바이트 기준 비교, 응답·정규 path는 소문자 표준형이다. 일반 문자열의 줄바꿈·내부 공백은 임의 변환하지 않는다. 제목·댓글의 저장 길이와 wire 크기를 구분한다. 최대 허용 입력의 UTF-8 및 JSON escape를 수용할 한도는 Q-026에서 앞단과 일치시킨다.
- W·M·권한 원본은 [5-4](../DB-SCHEMA/WORKSPACE_TEAM.md), P는 [5-9](PROJECT_API.md) 기준이다. 활성 계정·현재 세대·같은 W의 유효 M → 기능 → 해당 P 접근(J) → ACTIVE 작업 → 요청한 모든 하위·배정 대상 검사가 원칙이다. Owner·초대 Partner는 전체 J, 초대 Collaborator는 유효 SELECTED의 P만, 비초대 일반 소속은 확인된 역할·접근 범위만 허용한다. 전체 보드도 각 J 합집합만 보인다. 활성 J의 멤버는 해당 작업 조회·생성·수정·완료·하위·댓글이 가능하다. 본인이 담당자일 필요는 없다. 대시보드는 추가로 일반 진입 N, 시간은 해당 입력 권한이 필요하다. 고객·재무·파일·관리 권한은 별도이며 상태 설정 변경·보관·삭제·템플릿 적용은 O 조건을 유지한다. 05도 완료 필드에 대한 J 쓰기 권한으로 검증한다. dashboard 자료 접근은 별도 N+J다. 5-4의 J가 없는 직접 URL·플랫폼 ADMIN·타 공간 과거 M은 전부 차단한다.
- **담당자**. [TEAM-01](TEAM_API.md#api-team-01) view=assignee와 같은 W·P의 가입·활성 후보만 허용한다. 5-4의 전체 참여(Owner·초대 Partner), 수락한 초대 Collaborator의 살아 있는 SELECTED, 비초대 소속의 검증된 DIRECT를 합치고 M 기준으로 중복을 제거한다. 최초 Owner의 DIRECT와 전체 범위가 겹쳐도 한 명이다. 그 외 소속에 프로젝트 열람만으로 배정을 허용하지 않는다. pending·expired·회수·정지·미연결·다른 공간/프로젝트는 새 배정에서 제외한다. 현행 선택기는 허용한 name과 표시 email(null은 빈 검색값)을 공백으로 이어 trim한 검색어와 소문자 부분 일치로 로컬 검색한다. 초대·로그인 주소 보충 금지. 수행자는 현 M의 유일한 사람 Actor로 서버가 결정한다. 담당자는 M이며 계정·Actor·TeamMember ID를 받지 않는다. TEAM-01은 `view=assignee&projectId=P`의 membershipId를 선택값으로 쓰고 name·허용 email만 검색한다. role을 배정 증거로 쓰지 않는다. 기존 표시를 위해 명단 전체를 미리 받지 않는다. 미확정 주소는 null이고 후보 조회 실패는 무담당·자동 해제가 아니다. 후보 조회는 5-4와 같이 구 역할 매핑이 불가능하면 409로 중단한다. 같은 공간이라도 다른 P의 후보를 사용하지 않는다. 제목·댓글 저장에서는 후보 목록 전체의 성공이나 종전 담당의 활성 자격을 요구하지 않는다.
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
| TaskResultResponse.state, operation | `unobserved/bound/applied/closed`, 원 동작 또는 null(미관측만). 결과 보존 기한 경과는 410 |
| canResume, result | bool, TaskWriteResponse/null. bound 중 현재 실행 문맥 일치·해당 규격과 키 지원·실행 기한 내에만 true, 원 입력 보유나 성공 보장은 아님. applied에만 result 필수 |

1. 03은 01 `?view=result`, 04~08은 02의 원 taskId와 `?view=result`다. TaskResultRequest는 해당 path·단일 query view·공통 헤더와 X-Task-Result만 받는다. W·같은 M과 사람 Actor, 원 동작·P의 현재 권한을 확인한다. 02는 경로 부모의 현재 J·활성, 07은 하위 귀속까지, 01 적용 건은 생성된 작업의 현재 J·활성도 검사한다. 보존 중에는 다른 경로/명령군·접근 불가 대상은 404. 02 미관측도 지정 부모를 검사한다. 기한 경과의 예외는 아래 4항으로 제한한다. 같은 키라도 새 M은 옛 M의 원장을 볼 수 없다. 01 미관측은 유효한 W와 작업 생성 기능 범위만 검사하고 대상을 추정하지 않는다. 01에서 결합한 생성의 P는 명령에서 얻는다. 작업 ID가 아직 없는 BOUND·CLOSED에도 현재 P 접근이 필요하다. 조회 권한과 실행 가능 여부를 별도로 계산한다.
2. 변경은 원 키·원 target·명시 필드·기대 판본·정규 입력을 결합한다. 현재 조회/동작 권한과 기한, 같은 입력을 확인한 뒤 APPLIED이면 **원 status와 결과**, CLOSED이면 409 COMMAND_CLOSED. 새 실행에서만 변경 전 판본·배정 가능 조건을 검사한다. 다른 명령·대상·입력은 권한 확인 후 409 IDEMPOTENCY_MISMATCH다. T1에서 독립 결합하고 T2에서 대조하는 실행 지문은 최초 로그인 세대·M 판본에 고정한다. 같은 세대 refresh는 허용한다. 재로그인이나 같은 M 판본 변경 뒤 최신 헤더로 확정 결과를 확인할 수 있지만 과거 BOUND는 실행할 수 없다. 재가입한 새 M에 이전 키를 전달하지 않는다. 같은 키의 기존 요청은 현재 업무 DTO의 새 기본값을 채우기 전에 원 bindingVersion으로 대조한다. 03의 projectId, 04의 단일 필드, 07의 실제 제출 조합과 원 상위·하위 경로도 비교 대상이다.
3. 200 예시는 `{"state":"unobserved","operation":null,"canResume":false,"result":null}`, `{"state":"bound","operation":"EDIT","canResume":true,"result":null}`, `{"state":"closed","operation":"EDIT","canResume":false,"result":null}`이다. 진행 중에는 간격을 두고 재확인한다. 요청 세대가 뒤처진 응답은 버리고, bound를 미관측으로 되돌리지 않는다. 계속 확인할 수 없으면 대기를 멈추고 명시 재조회로 남긴다. 미관측·통신 단절·파싱 실패·진행 중은 미적용 증명이 아니다. 같은 방문 문맥·세대와 원 요청이 보존된 경우에만 원 키·원 입력으로 재시도한다. 다른 입력은 선행 결과와 최신 저장본 확인 후 새 의도로 분리한다. 서버가 결합을 보지 못한 키의 이전 실행 세대를 추정할 수 없어 재로그인 후 미관측 요청은 재전송하지 않는다. 동일 키의 applied·closed를 관측하면 뒤늦은 bound·미관측은 무시한다. 실행 기한이 지나도 종료 판정 전에는 bound/false다. 같은 주체가 실행 문맥만 바뀐 경우도 bound/false다. 미종료 BOUND의 실행 가능 여부 판정에 필요한 키·버전이 없으면 503 READ_FAILED로 차단한다. 이미 실행 마감이 지났다면 실행 불가를 지문 없이 판정할 수 있다. canResume은 현 자격으로 **원 요청을 다시 제시할 수 있음**만 뜻한다. 지문에서 입력·후보·편집 기준을 역산할 수 없으므로 T2의 현재 판본·신규 후보·모든 접근 재검사는 필수다. T2 진행 여부를 추정해 중복 실행하지 않는다. bound/false는 확인만 가능하다. unobserved는 아직 결합되지 않았을 수 있어 앞의 동일 방문·동일 세대·원 요청 전부를 확인한 명시 재시도만 허용한다.
4. 결과 기한이 지난 행과 RETIRED는 현재 계정·원 M/Actor·기능·요청 자체의 경로(02는 현 활성 부모와 J) 및 CREATE/그 외 구분만 검사 후 410 RESULT_EXPIRED, 대상/결과 노출 없음. 키를 잃으면 목록·상세·이력으로 대조하되 동명 작업·같은 댓글로 확정하지 않는다. 입력을 잃어도 키와 필요한 경로가 있으면 조회만 가능하다. 판정 불가 시 새 생성·재입력 자동 실행을 중단한다. 실연동에서 문서 내 비공개 메모리에 W/M·세대·경로·키·불변 제출본을 분리한다. 작업 패널을 닫아도 같은 문서에서 미확정 결과를 확인할 수 있게 한다. 새 탭·새로고침·로그아웃 뒤 유지 수단은 승인 전 가정하지 않는다. 증거 보전·안전한 대사 불가 경로는 확정 보류다. 결과 조회는 명령별 독립 HTTP로 보낸다. 같은 URL이라도 요청 병합·공용 query cache·자동 refetch를 금지한다. 원 키를 query key에 넣지 않고 문서 내 요청 객체로 원 의도·목적·경로·방문을 구분하고 operation·알고 있는 부모/하위 ID·결과 모양까지 일치할 때만 귀속한다. 같은 키 충돌(409 IDEMPOTENCY_MISMATCH)이나 불일치 시 GET은 같은 내용의 성공을 증명하지 않으므로 자동 적용하지 않는다.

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
| dashboard | items:{id:ID,title:string,status:S,dueDate:D/null,assigneeName:string/null,revision:R,detailRevision:R}[]. N과 각 J. 완료 후에도 행 유지. DashboardTaskRow의 TaskActions도 정리 확인 판본을 사용 |
| choice | purpose:요청값, statusRevision:R, items:{id:ID,title:string,status:S,statusName:string,dueDate:D/null}[]. 해당 P 전체 활성 작업, Done 포함. 담당·활동·요율·금액 제외 |
| result | 위 TaskResultResponse만. CREATE 전용, projectId를 잃어도 키로 조회 |

- S는 정확히 `To Do`, `In Progress`, `Done`(각 TODO, IN_PROGRESS, DONE)이다. 정의는 [5-11 인계](#api-task-09)의 현재 이름·색상·순서로 읽고 Done은 마지막이다. 기본은 task-status-values의 세 항목 순서·색과 판본 0이다. `id === name`만 화면 언어로 번역한다. 이름은 trim 후 1~40, 버튼의 바뀐 색이나 이름으로 완료 의미를 추론하지 않는다. 담당 표시명은 미지정 또는 현재 표시 불가 시 null이다. 세 ID가 각 한 번, order가 0·1·2 각 한 번이며 원명은 trim 후 소문자 기준 중복 금지다. color는 taskStatusPalette의 `#99a49f #fac33e #78a3ed #e68850 #55aa2d #df3e68 #e83c66 #4c16ad` 중 한 값이다. 정의 없음과 깨진 정의를 구분한다. choice는 각 행의 S와 해당 원명만 소비한다.
- board·choice는 listOrder 오름차순, dashboard는 dueDate 오름차순 NULLS LAST·동률 ID 바이트순이다. 동률은 목 id.localeCompare를 표준 소문자 UUID로 옮긴 안정 순서 후보이며 실제 표시 표본과 대조한다. 목의 `"9999"` 대체 정렬은 9999년 유효일보다 먼저 올 수 있어 명시적으로 기한 없음을 뒤로 둔다. 활성 집합만 조합한 뒤 빈 배열·합계 0을 허용한다. q·status·dueBucket·sort·page·export는 받지 않는다. 반환한 전량이 끝이다. FE의 상태별 카드 수는 **검색 후** 길이, summary는 **검색 전** 같은 P 전체다. 전체 전송·조립·마지막 인가의 규모와 시간 목표는 Q-026. 한도 초과 시 503 READ_FAILED로 분리하고 부분 목록을 전체로 보이지 않는다. 규모 검증이 실패하면 계약 확정 전에 페이지·전체 집계와 검색을 함께 재설계한다.
- 기준일은 서버가 한 snapshot의 instant를 승인된 업무 IANA 시간대로 변환한다. 시간대 출처·기본값은 Q-002·026 확인 전 운영 적용 보류. 목 `2024-02-07`만 고정한다. 자정·복귀 때 기준일과 요약을 함께 갱신한다. Done이면 기한과 무관하게 Completed, 미완료이고 기한 없음/미래는 Upcoming, 같으면 Due Today, 과거는 Overdue다. 실제 기한은 UTC 변환하지 않는다. 일반 보드와 대시보드의 오늘·어제, 초대 보드의 절대 일자를 적용한다. 과거일 강조는 일반 보드에서 미완료만, 초대 보드에서는 완료 카드도 포함한다. 이 표시 조건을 집계 의미와 분리한다. 해당 시간대 달력의 전날을 사용하고 24시간 빼기나 브라우저의 UTC 자정 비교를 피한다. 같은 방문에서도 자정·시간대 변경 전에 시작한 응답으로 새 기준일을 되돌리지 않는다. 재조회 실패는 이전 기준일임을 구별한다.
- `TaskBoard`는 원본의 첫 등장 순으로 프로젝트 후보를 중복 제거한다. `taskStage`·`taskProjectFilter`(고정 P 일치 범위)·`taskBucket`과 제목/프로젝트명/현재 담당 표시명을 공백으로 이은 문자열에 대한 trim·소문자 부분 일치를 AND로 적용한다. 정의별 원본 순서, 빈 열과 추가 버튼 유지. 개요 버킷을 누르면 같은 P의 Tasks 탭으로 이동해 이전 검색·단계·프로젝트 조건을 정리한다. 잘못된 상태/버킷은 무시하고 사라진 필터는 해제 가능하게 한다. 고정 P 접근 실패를 전역 조회로 대체하지 않는다. 조회 실패 503·다른 P 404는 재조회 또는 허용 화면 복귀다. 보드 필터의 URL 값은 `Upcoming`, `Due Today`, `Overdue`, `Completed`다. summary의 키를 이 값으로 매핑한다. 시간 선택지는 응답의 projectId를 각 항목과 함께 유지하고 작업 제목과 현 상태 표시·기한을 해당 목적에만 사용한다.
- 예시 순서는 `?view=board&projectId=20000000-0000-4000-8000-000000000002`, `?view=summary&projectId=20000000-0000-4000-8000-000000000002`, `?view=dashboard`, `?view=choice&projectId=20000000-0000-4000-8000-000000000002&purpose=timer`, `?view=result`이다. 기준일·시간대는 예시다.

```json
{"view":"board","accessRevision":4,"projectId":"20000000-0000-4000-8000-000000000002","total":1,"referenceDay":"2026-12-24","timeZone":"Asia/Seoul","statusRevision":0,"definitions":[{"id":"To Do","name":"To Do","color":"#4c16ad","order":0},{"id":"In Progress","name":"In Progress","color":"#78a3ed","order":1},{"id":"Done","name":"Done","color":"#55aa2d","order":2}],"items":[{"id":"30000000-0000-4000-8000-000000000003","projectId":"20000000-0000-4000-8000-000000000002","projectName":"시안","title":"확인","status":"To Do","dueDate":null,"assigneeName":null,"revision":0,"detailRevision":0}]}
```

`{"view":"summary","accessRevision":4,"projectId":"20000000-0000-4000-8000-000000000002","total":1,"referenceDay":"2026-12-24","timeZone":"Asia/Seoul","buckets":{"upcoming":1,"today":0,"overdue":0,"completed":0}}`

`{"view":"dashboard","accessRevision":4,"projectId":null,"total":1,"referenceDay":"2026-12-24","timeZone":"Asia/Seoul","items":[{"id":"30000000-0000-4000-8000-000000000003","title":"확인","status":"To Do","dueDate":null,"assigneeName":null,"revision":0,"detailRevision":0}]}`

`{"view":"choice","accessRevision":4,"projectId":"20000000-0000-4000-8000-000000000002","total":1,"purpose":"timer","statusRevision":0,"items":[{"id":"30000000-0000-4000-8000-000000000003","title":"확인","status":"To Do","statusName":"To Do","dueDate":null}]}`

`{"state":"applied","operation":"CREATE","canResume":false,"result":{"operation":"CREATE","effect":"CREATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":0,"detailRevision":0,"subtaskId":null,"subtaskRevision":null,"activityId":null}}`

<a id="api-task-02"></a>
## API-TASK-02 — 할 일 상세·하위·활동

- **연결 요구·관계:** [REQ-TSK-003](../../FUNCTIONAL_SPEC.md#fn-req-tsk-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-003) · [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004) · [REQ-TSK-005](../../FUNCTIONAL_SPEC.md#fn-req-tsk-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-005) · [REQ-TSK-007](../../FUNCTIONAL_SPEC.md#fn-req-tsk-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-007) · [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-TSK-010](../../FUNCTIONAL_SPEC.md#fn-req-tsk-010) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-010) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)

**신규 GET /api/workspaces/:workspaceId/tasks/:taskId** · Tasks query · `onehand.task.detail`. TaskHost, 상세·하위·댓글·정리 확인, 복사 작업, 04~08 결과 복구. Body: 없음. R.

| 요청/200 응답 | wire와 사용처 |
| --- | --- |
| TaskDetailRequest query view? | 생략 detail. detail 또는 result. 후자는 X-Task-Result와 위 TaskResultResponse 전용 |
| TaskDetailResponse | view:detail, accessRevision:R, task:Card와 description:string, assigned:bool, assigneeId:ID/null 추가. 미지정은 false와 ID·이름 null. 현 후보 표시 가능이면 true와 M·이름, 과거 M만 남으면 true와 ID·이름 null. 후자는 과거 ID를 보내지 않고 해제 가능 여부를 구분한다 |
| statusRevision, definitions | R과 01의 Definition[3]. 현재 상태 선택용. 프로젝트는 읽기 전용 |
| subtasks | {id:ID,parentTaskId:ID,title:string,completed:bool,assigned:bool,assigneeId:ID/null,assigneeName:string/null,revision:R}[] 위치순. 부모와 같은 표시 제한 |
| activities | Activity[] 사건 sequence 오름차순. 공통 id:ID, kind:comment/status/assignment, actorName:string, at:T. comment는 body:string, status는 status:S·statusName:string, assignment는 assigneeName:string/null(해제만 null)만 추가. 이전·새 담당 ID, 내부 Actor와 사건별 작업 제목은 이 패널에 전송하지 않는다. 당시 제목은 허용된 별도 활동 투영에서만 사용한다 |
| files | [5-5 AssetRef](ASSET_API.md#api-asset-02)[] = assetId:ID, refId:ID, displayName:string/null, mediaType:허용 MIME, sizeBytes:양의 정수. TASK.IMAGE 연결 순서. 파일명 표시·접근성에 필요한 허용 basename만 사용하고 숨길 때에는 안전한 현지화 레이블을 쓴다. 원본 템플릿 ID·URL·바이트 없음 |

- 예 `GET /api/workspaces/10000000-0000-4000-8000-000000000001/tasks/30000000-0000-4000-8000-000000000003`. 작업과 P를 역조회해 W·J·활성을 확인하고 하위·현재 표시·활동과 참조를 독립 집합으로 읽는다. 조건·페이지 없이 전체 반환, 각 건수는 배열 길이다. `task-activity-section`처럼 자동 활동만 역순으로 먼저, 댓글은 등록순으로 뒤에 보인다. 같은 시각은 서버 순서를 유지한다. 상태는 당시 이름이 ID일 때만 번역한다. 표시명 변경·회수 후에도 인가된 과거 문구는 당시 이름이다. `Just now` 고정 목 시각을 운영 규칙으로 쓰지 않는다. TaskAssigneePicker의 기존 `value &&` 해제 조건은 assigned로 전환한다. 기존 ID를 현재 명단에서 찾지 못해도 저장된 지정 여부를 덮지 않는다. 재가입 M을 동일인 이름으로 대입하지 않는다. 명단 갱신 전에는 새 지정만 보류한다. 현재 배정·해제 허용과 과거 활동 표시는 독립이다.

```json
{"view":"detail","accessRevision":4,"task":{"id":"30000000-0000-4000-8000-000000000003","projectId":"20000000-0000-4000-8000-000000000002","projectName":"시안","title":"확인","description":"","status":"Done","dueDate":null,"assigned":false,"assigneeId":null,"assigneeName":null,"revision":1,"detailRevision":3},"statusRevision":0,"definitions":[{"id":"To Do","name":"To Do","color":"#4c16ad","order":0},{"id":"In Progress","name":"In Progress","color":"#78a3ed","order":1},{"id":"Done","name":"Done","color":"#55aa2d","order":2}],"subtasks":[{"id":"40000000-0000-4000-8000-000000000004","parentTaskId":"30000000-0000-4000-8000-000000000003","title":"대조","completed":false,"assigned":false,"assigneeId":null,"assigneeName":null,"revision":0}],"activities":[{"id":"60000000-0000-4000-8000-000000000006","kind":"status","actorName":"작업자","at":"2026-12-24T01:00:00.000Z","status":"Done","statusName":"Done"},{"id":"70000000-0000-4000-8000-000000000007","kind":"comment","actorName":"작업자","at":"2026-12-24T01:00:00.000Z","body":"확인했습니다."}],"files":[]}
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
| dueDate | D 또는 null. 1900-01-01~9999-12-31, 윤년·월말 왕복 검증. 신규의 유효한 미입력 또는 의도한 해제의 폼 `""`만 adapter가 null로 변환 |

- `{"title":"확인","description":"","projectId":"20000000-0000-4000-8000-000000000002","status":"To Do","assigneeId":null,"dueDate":null}`
- 201 TaskWriteResponse `{"operation":"CREATE","effect":"CREATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":0,"detailRevision":0,"subtaskId":null,"subtaskRevision":null,"activityId":null}`
- `task=new`에서 열기·타이핑·신규 blur만으로 생성하지 않는다. 현재 `TaskPanel.select → useTaskEditor.commit`은 제목과 P가 모두 있으면 **선택도 첫 저장**이다. 프로젝트를 마지막으로 고른 경우도 포함한다. 제목 Enter/저장 버튼은 필수 오류까지 표시한다. 강제 전송도 IME를 존중한다. P 없는 선택은 초안만 바꾼다. 새 패널의 표시 설정은 TASK-09 읽기만 소비한다. author·완료 사건·하위·파일·프로젝트 이동 입력을 받지 않는다. 프로젝트 변경은 실제 ID가 바뀔 때만 담당과 후보 요청 세대를 초기화한다. 같은 P 재선택은 담당을 지우지 않는다. 기한·상태·제목·설명은 유지한다. 이전 P의 늦은 후보·선택은 적용하지 않는다. 제목만 채운 신규의 단순 포커스 이동은 전송하지 않는다. 현재 hook은 projectId가 들어오면 무조건 해제한다. live는 실제 P 변경인 경우에만 해제한다.
- 서버는 현재 P·W·J 및 지정 M을 검사하고 Task와 CREATE 결과를 공동 저장한다. 누락 제목·잘못된 날짜 400, 무권한 P 404, 새 담당 부적합 400 INVALID_RELATION, 최초 결합 뒤에도 접근 가능하지만 실행 문맥이 달라지면 409 STATE_CONFLICT. 실제 계정·세션·권한 상실은 공통 401/403/404. 실패는 기존 폼에서 수정한다. 저장 전 취소는 미생성, 제출 뒤 취소는 01 결과 확인이다. 성공하면 같은 ID로 `task=new`를 replace하고 taskProject/taskStatus만 제거해 02 상세로 인계한다. 현재 필터 밖이어도 생성 실패로 판단하지 않는다. 첫 전송 중에는 두 번째 생성과 P 변경을 막는다. 후행 편집은 부여된 ID와 저장 기준을 확인할 때까지 보류한다. 확정 전 미관측은 새 양식을 자동 생성할 근거가 되지 않는다. 03의 첫 유효 submit에서 동기 잠금을 잡고 해당 초안 전체를 동결한다. 같은 방문의 Enter·선택·버튼 중복을 흡수하고 잠금 전 편집은 제출본에 포함한다. 뒤늦게 발생한 입력으로 제출본을 교체하지 않는다. 결과 불명 시 닫았다 돌아와도 같은 방문 계열의 미확정 생성부터 대조한다. ID 확인 뒤 02만 실패해도 신규 모드로 돌아가지 않는다.

<a id="api-task-04"></a>
## API-TASK-04 — 기존 할 일 필드 저장

- **연결 요구·관계:** [REQ-TSK-003](../../FUNCTIONAL_SPEC.md#fn-req-tsk-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-003)

**신규 PATCH /api/workspaces/:workspaceId/tasks/:taskId** · `onehand.task.edit` · 기존 패널의 실제 확정 필드. 4단계의 PUT은 목 store의 전체 병합에 맞춘 안이었다. 실연동에서 다른 dirty 입력과 회수된 M까지 재제출하지 않도록 바꾼다. 구형 PUT을 같은 API로 수용하지 않는다.

| TaskEditRequest body | 타입·검증 |
| --- | --- |
| expectedRevision 필수 | R, 편집 기준 부모 revision. detailRevision이나 M 판본과 다름 |
| title?, description?, status?, assigneeId?, dueDate? | 03의 동일 타입과 검증을 쓰되 정확히 하나만 존재. 누락은 유지, 설명 `""`은 비우기, 담당·기한 null만 해제. projectId는 기존 값과 같아도 금지 |

- `{"expectedRevision":0,"assigneeId":"50000000-0000-4000-8000-000000000005"}` → 200 TaskWriteResponse `{"operation":"EDIT","effect":"UPDATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":1,"detailRevision":1,"subtaskId":null,"subtaskRevision":null,"activityId":"60000000-0000-4000-8000-000000000006"}`
- 제목·설명은 기존 작업의 해당 blur, 제목 Enter, 상태·담당·기한은 선택 또는 명시 해제 시 각각 한 의도다. `{"expectedRevision":1,"description":""}`은 담당자 명령이 아니다. 다른 작업·프로젝트·하위·활동·server 필드 혼입과 복수 필드는 400이다. 날짜 입력이 미완성이거나 badInput·범위 오류이면 화면값이 빈 문자열로 보이더라도 null PATCH 또는 첫 저장을 하지 않는다. 이벤트만으로 비우기와 오류를 구별할 수 없으면 확정을 보류하고 같은 필드에서 다시 확인한다.
- Tasks는 부모와 P 확인 → 현재 판본 비교 → 지정한 새 M만 후보 대조 → 실제 변경과 필요한 활동 및 결과를 T로 확정한다. 담당을 생략하면 회수된 기존 참조도 그대로 둔다. 이미 회수된 ID를 명시하면 기존값과 같아도 400 INVALID_RELATION 또는 결합 뒤 변경이면 409 STATE_CONFLICT. null 명시 해제나 유효한 새 M 선택은 가능하다. 담당 변경 전후 ID와 새 이름(해제 시 null), 상태 전후 ID와 당시 새 원명은 각각 해당 변경에만 기록한다. 409 판본 충돌은 최신 02와 로컬 편집을 비교한다. 빈 제목은 저장하지 않고 해당 입력만 보존한다. dirty는 클라이언트의 편집 표지다. 전송 필드가 아니다. 서버가 기대 판본을 먼저 비교한 뒤 잠근 원본과 정규 값을 비교한다. 04·05·07 공통으로 최신 동일 값이면 UNCHANGED, 활동·시각·모든 판본은 유지한다. 낡은 동일 값은 409다.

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
- Tasks가 동일 W·P와 활성 부모를 잠가 마지막 위치 뒤 미완료·무담당 하위 한 건, 상세 판본과 결과를 함께 확정한다. 형제·부모 필드는 유지한다. 공백 400은 입력에 복귀, 부모 제거 404는 닫고 새 추가 금지. 저장 유실은 02 결과의 하위 ID, 성공은 02 최신 하위로 확인하고 추가 입력만 닫는다. 버튼·Enter로 시작한 같은 제출은 하위 폼의 동기 잠금·제출 세대로 합치고 원 키를 고정한다. 기존 하위와 같은 제목은 중복 증거가 아니다. 미확정 추가의 늦은 성공으로 다음 추가 폼을 닫지 않는다.

<a id="api-task-07"></a>
## API-TASK-07 — 하위 작업 필드 저장

- **연결 요구·관계:** [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004)

**신규 PATCH /api/workspaces/:workspaceId/tasks/:taskId/subtasks/:subtaskId** · `onehand.task.subEdit` · SubtaskRow 이름/체크/담당 확정.

| TaskSubeditRequest body | 타입·검증 |
| --- | --- |
| expectedRevision | 필수 R. 제목 편집 시작 때의 하위 판본 또는 현재 표시 중인 해당 행 판본 |
| title?, completed?, assigneeId? | 하나 이상. 06 제목, bool, 후보 M ID/null. 단일 항목 또는 dirty 제목과 한 선택의 동시 확정만 허용. 완료와 담당 동시 제출 금지. 누락은 유지 |

- `{"expectedRevision":0,"title":"최종 대조","completed":true}` → 200 TaskWriteResponse `{"operation":"EDIT_SUBTASK","effect":"UPDATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":1,"detailRevision":3,"subtaskId":"40000000-0000-4000-8000-000000000004","subtaskRevision":1,"activityId":null}`
- 같은 행 안 포커스 이동은 제목을 단독 저장하지 않는다. 행 이탈·Enter는 dirty 제목만, 체크·담당은 해당 선택에 미확정 제목을 합친다. 언어·창 닫기로 이동은 제외한다. Tasks는 활성 부모·정확한 하위·하위 판본·새 담당을 04와 같이 대조하고 해당 하위와 부모 상세 판본·결과를 같은 T에 쓴다. false와 null을 보존한다. 다른 부모 404, 무효 제목/담당 400, 낡은 행 409. 일부 성공 없이 실패한 patch와 기준을 함께 유지한다. Escape·다시 읽기는 행의 미확정 입력만 폐기하며 제출 중이면 원 결과부터 확인한다. 하위 삭제 메뉴는 안내다. 현재 SubtaskRow.save의 비편집 분기처럼 `current()?.revision`으로 직전에 바꾸지 않는다. 체크 목표는 화면에서 본 값의 반대 또는 명시 선택이다. 하위 ID·표시 판본과 편집 시작 판본의 불일치는 비교 후 재확정한다. 같은 행의 메뉴·포털로 이동하는 blur와 실제 행 이탈을 구분해 한 선택과 제목이 두 요청으로 분리되지 않게 한다.

<a id="api-task-08"></a>
## API-TASK-08 — 댓글 등록

- **연결 요구·관계:** [REQ-TSK-005](../../FUNCTIONAL_SPEC.md#fn-req-tsk-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-005)

**신규 POST /api/workspaces/:workspaceId/tasks/:taskId/comments** · `onehand.task.comment` · TaskCommentForm의 등록. 저장 전 부모에서는 입력 안내만 보인다.

| TaskCommentRequest body | 타입·검증 |
| --- | --- |
| body | 필수 문자열 trim 후 1~4000. 내부 공백·개행·이모지·언어 원문 보존. HTML로 해석하지 않는다. 작성자·시각·제목·활동 ID·revision 입력 금지 |

- `{"body":"대조 완료\n확인했습니다."}` → 201 TaskWriteResponse `{"operation":"COMMENT","effect":"CREATED","taskId":"30000000-0000-4000-8000-000000000003","taskRevision":1,"detailRevision":4,"subtaskId":null,"subtaskRevision":null,"activityId":"70000000-0000-4000-8000-000000000007"}`
- Enter는 줄바꿈, 명시 등록만 전송한다. Tasks가 현재 수행자와 활성 부모를 다시 읽어 서버 시각·작업명·작성자명을 고정하고 COMMENT 한 건, 상세 판본과 결과를 T로 저장한다. 400 공란·초과, 404 부모 상실, 409 실행 문맥 변경을 구분한다. 미적용이면 현재 방문의 초안·포커스를 유지한다. 대기 중 취소는 자동 재등록하지 않는다. 성공이 확인된 동일 입력만 비우고 다음 키로 교체한다. 재조회 오류면 activityId로 확인하고 가짜 성공 행을 더하지 않는다. 편집·삭제·알림 발송은 없다. 06·08 모두 첫 유효 제출에서 폼별 키·입력·방문을 고정한다. 현재 폼처럼 전송 중 재제출을 막고 이미 바뀐 초안을 성공 응답이 지우지 않게 한다. 새 값으로 다시 제출하면 기존 키를 재활용하지 않는다.

<a id="task-consumer"></a>
## 소비자 전환과 실패 후 복귀 · 01~08

**목과 live의 차이**. `features/tasks/data/create-task-store.ts`의 read/current는 전체 객체 복사, submit Map은 일부 생성의 ID 재사용, edit는 draft 병합과 전체 담당 검사, editSubtask는 같은 값에도 판본을 올린다. 목의 고정 시각·시나리오·문서 초기화와 서버 영속성을 구분한다. 01/02의 제한 DTO를 완전한 Task로 가장하지 않는다. Tasks 공개 adapter에서 DTO와 UI 타입을 분리하고 taskId·subtaskId·refId로 합친다. 03~08은 최소 영수증 뒤 별도 조회로 바뀐다. 신규/이전 method 혼용·목 fallback·이중 쓰기를 금지한다.

1. AppShell의 TaskHost는 `task`가 있고 applyTemplate/create가 없을 때 연다. `TaskLink`, 대시보드의 `/app/tasks?task=new`, 프로젝트 개요/보드 고정 P, 시간 기록의 현재 작업 링크, 검색·최근 방문·직접 주소를 구별한다. 고정 생성은 허용 P만, 전역은 PROJECT-01 choice/task 전체를 사용한다. 기존은 taskId로 02를 읽어 P를 결정한다. 다른 부모 힌트나 허용되지 않은 P·주소는 대체 저장 없이 거절한다. 최근 방문은 읽기 성공한 기존 작업만 남긴다. `taskPanelEntry` 내부 진입은 검증된 이전 화면, 직접 진입은 task/taskProject/taskStatus만 제거하고 허용된 경로·탭·필터·스크롤·포커스를 복구한다. TaskActions의 링크 복사는 현재 URL 전체 대신 허용된 경로와 작업 ID만 복사한다. 링크는 공개 자격이 아니다. 복사 대상은 `/app/tasks?task=<허용된 기존 ID>`로 구성하고 검색어·이전 화면 상태·다른 query를 복사하지 않는다. 전역 생성은 고정 힌트가 없을 때만 선택 가능하다. URL의 taskProject가 고정 경로와 다르거나 허용 후보에 없으면 입력을 막는다. 기존 상세는 전체 프로젝트·보드 성공을 열람 전제로 삼지 않는다.
2. 실제 `useTaskDirectory`는 taskQ를 URL에 넣는다. live에서는 개인정보·작업명이 브라우저 기록·referrer에 남지 않도록 검색어를 현재 문서 메모리에 두고 비민감 방문 키로 복원한다. 새 문서에서 복원 불가하면 검색만 비운다. 필터 편집과 적용·취소, 적용 상태와 새 작업 초기 상태를 분리한다. 저장 뒤 기존 조건을 지키며 검색에 안 맞는 행을 억지로 넣지 않는다. 구 taskQ가 있는 직접 주소는 인증/분석·최근 방문 전달 전에 지우고 검증된 같은 문서 복원값만 사용한다. 주소·referrer 필터는 과거 브라우저 기록 자체를 삭제하지 못한다. 원문을 다른 경로·query key로 옮기지 않는다.
3. **즉시 저장**. 목의 `useTaskEditor.change/commit`은 request.current 중 입력을 건너뛰고 성공 때 전체 draft를 덮는다. live는 입력 수신과 전송 잠금을 분리한다. 작업 ID별 확정본과 필드별 시작값·시작 판본·편집 세대·dirty·제출본을 별도 보관한다. 첫 편집 전의 표시값이 기준이고 재조회가 그 기준을 옮기지 않는다. 편집 자체로 저장하지 않는다. blur/Enter/실제 선택이 소비한 필드만 당시 값으로 큐에 고정한다. Enter 뒤 같은 세대 blur·같은 동작 중복 클릭은 한 번이다. 설명의 Enter는 개행이다. 필드 검증에서 막힌 미전송 공란 제목은 그 필드에서 고치게 하고, 별개 선택 저장에 공란을 섞지 않는다. 입력하지 않은 필드의 blur는 전송하지 않는다.
4. **이벤트와 판본**. 제목 blur가 먼저 발생해도 이어지는 담당 메뉴·기한 입력을 disabled 처리하거나 교체하지 않는다. pointer·키보드의 포커스 목적지를 blur 전에 식별하되, 취소한 클릭은 저장으로 세지 않는다. 선택이 확정되면 앞 요청 중에도 순서대로 기록한다. 04·05는 같은 부모 ID의 한 전송열, 07은 하위 ID별, 06·08은 폼별로 처리한다. 앞 제출 결과와 최신 읽기를 확인한 후에만 다음 건의 expectedRevision·키·불변 body를 최초 확정한다. 한 번 보낸 요청의 키·경로·업무 입력·기대 판본은 고정한다. 같은 세대의 인증 갱신과 요청별 추적 ID는 별개다.
5. **실패·이탈**. 실패·불명은 해당 열만 정지하고 미전송 선택과 입력을 보존한다. 같은 키·동일 요청 재시도, 미적용 확인 뒤 수정한 새 의도, 명시적인 미전송 폐기를 구분한다. 목의 retry처럼 현재 draft 전체를 재전송하지 않는다. 저장 후 조회 실패는 저장됨과 갱신 실패를 따로 표시하고 조회만 재시도한다. 닫기·Escape·뒤로/앞으로·다른 작업 진입은 미제출분만 폐기한다. 제출 건은 방문 밖의 결과 추적에 남긴다. FE Abort는 서버 rollback을 보장하지 않는다. 지연 성공으로 다른 계정·방문에서 작업을 다시 열지 않는다.
6. app/provider가 네트워크 모드와 권한 문맥을 주입한다. page는 공개 feature로 route 조합, hook은 조회·명령·재시도, component는 제어 입력·표시·callback, 공통 User client는 bearer와 갱신을 맡는다. TanStack Query의 서버 상태·복잡한 폼의 React Hook Form/Zod 적용 기준과 현행 ref/local state를 구분한다. Admin은 별도 보호 경로와 client이며 task 호출이 없다. 목에는 업무 HTTP가 없어야 한다.
7. query key를 모드·계정·세대·W/M·접근 판본·P·작업·목적별로 분리한다. 토큰·의도 키·검색 원문은 제외한다. `useTaskEntry`·`useTaskMutation`의 방문 키와 요청 객체에 편집/제출 세대를 더해 성공·오류·finally·재시도 버튼·포커스의 유효성을 각각 확인한다. 인증/권한 상실 시 예전 캐시·초안·선택·미리보기·이전 방문을 격리하고 정상 권한이 확인될 때까지 표시하지 않는다. 언마운트 때 AbortSignal을 실제 호출과 목 지연까지 전파하고 타이머·구독·스크롤·listener를 해제한다. 실패/제한/빈 원본/일치 없음/재조회 중을 따로 표시한다. 문맥 변경 전의 전송은 새 세대로 넘기지 않는다. 결과 추적은 일반 자료 캐시와 분리한다. 접근 판본이 달라지면 NAV와 현재 J를 다시 확인한다. 권한을 잃은 상태에서 결과나 기존 작업을 잠깐 표시하지 않는다.
8. ko·ja·en 전환은 초안·오류 위치·실행 타이머·등록 원문을 유지한다. 조합 중·종료 직후 Enter/Escape, keyCode 229와 중단된 composition을 구분한다. 언어 메뉴·닫기 버튼의 blur는 저장하지 않는다. 키보드·터치 선택, 아이콘 이름·label·aria-invalid/describedby, pending/status·alert, 조합 종료·오류/취소 후 현재 방문의 유효한 초점만 복원한다. 좁은 폭·확대·동작 줄이기와 보드 스크롤을 검증한다. 조합 중 blur에서는 capture가 clear하기 전에 조합 여부와 이동 대상을 보존한다. 같은 방문의 compositionend와 최종 input 확인 뒤 유효한 이탈 한 건만 확정한다. 중단·닫기·언어 이동은 중간 문자열이나 중복 Enter를 제출하지 않는다.

#### 필드 확정과 조회 합류 사례

| 들어온 의도 | 전송·병합·오류 처리 |
| --- | --- |
| 부모 4에서 제목 blur → 담당 선택 → 설명 입력 중 | 제목만 04(4)로 보내고 담당 선택을 대기시킨다. 설명은 자기 확정 전까지 dirty다. 제목 성공 5와 새 02의 부모 5, 제목 정규값과 담당 시작값까지 일치하면 담당만 04(5)로 보낸다. 제목이 UNCHANGED라면 새 02에서도 같은 4와 시작값을 확인하고 잇는다. 새 02에서 타인 수정 6을 발견하거나 시작값이 다르면 자동 전송을 중단하고 비교 후 새로 확정한다 |
| 같은 필드 연속 변경, 07 제목과 선택 | 전송 중 재입력도 독립 세대로 기억한다. 직전 자기 확정값을 다음 변경의 시작값으로 잇는 경우만 자동 진행한다. 예전 값으로 돌아가는 입력도 전송본과 다르면 잃지 않는다. 현재 편집 세대와 성공한 제출본이 같을 때만 dirty를 풀며 부모·해당 하위별로 시작 판본을 따로 비교한다. blur 실패나 409 뒤 최신 판본만 바꿔 재시도하지 않는다 |
| 04/05와 06/07/08의 완료 순서 역전 | 부모·하위·상세의 관측 최고 판본을 따로 둔다. 부모 5가 그대로이고 댓글로 상세만 10→11이면 04의 충돌이 아니다. 11 미만의 02는 버리고 11 이상으로 다시 조립한다. 역순 영수증도 해당 명령의 확정 근거이며 화면 전체를 갱신할 근거는 아니다. 06/08은 반환 ID와 같은 행만 대조하고 현재 입력 세대만 닫거나 비운다 |
| 미확정·재조회 실패·새 방문 | 같은 명령의 원 키로 먼저 조회한다. 결과 확인 요청 자체가 실패하면 조회만 다시 시도한다. 기존 입력을 바꾸려면 미적용을 확인하고 새 의도를 사용한다. 확정된 변경을 다시 편집할 때는 최신 기준에서 시작한다. 확정 뒤 01/02·요약·선택지·최근 방문·활동 및 연결 시간 표시를 변경 영향별로 무효화한다. 목록에 개별 판본이 없는 집계도 읽기 시작 세대로 늦은 응답을 차단한다. 확정 뒤 조회만 실패하면 다음 의존 변경은 대기한다. 닫힌 방문에서 후행 입력을 전송하거나 새 방문의 오류·포커스를 바꾸지 않는다 |

### 후속 소비와 권한

- 5-11 인계. 보드/상세/대시보드 TaskActions는 Owner의 보관 선택과 별도 삭제 확인을 구분한다. 메뉴에 표시한 ID와 두 판본을 보관 선택 또는 삭제 확인창에 고정하고 확인 도중 props가 바뀌면 교체하지 않는다. 앞선 blur·댓글 등의 결과가 미정이면 새 정리 제출을 보류한다. 11은 두 판본을 모두 대조하고 달라지면 기존 확인을 폐기한다. 정리 권한은 O+J, 대시보드는 진입 N도 필요하다. 저장 시간은 정리 명령의 입력이 아니다. 16은 별도 O+J와 원본 판본으로 제목·설명·하위 제목·이미지 순서를 가져와 **새** 작업·하위·이미지 슬롯·COPY 참조를 일괄 확정한다. 작업은 To Do·기한 없음·무담당, 하위는 미완료·무담당, 두 종류 모두 초기 판본 0이며 활동은 비어 있다. 기존 작업의 상태·담당·댓글·시간을 복제하지 않는다. 이후 원본 템플릿 변경/삭제로 새 작업의 파일을 해제하지 않는다. 반복·하위 삭제·댓글 메뉴와 일반 작업의 직접 첨부는 안내만 제공한다. 사용자 정의 상태 추가·작업 이동·일반 파일 업로드는 지원하지 않는다.
- [5-5](ASSET_API.md#api-asset-02). ASSET-01은 템플릿 편집 시 검증된 PNG/JPEG/WebP 한 파일마다 1~2,097,152바이트, 실제 판독·봉인·수명 조건을 적용한다. 작업의 파일 0..N개에는 새 TaskImage가 가리키는 `GET /api/assets/:assetId?use=member&workspaceId=…&refId=…`를 쓴다. 원본이 아닌 현재 작업의 W·J·ACTIVE·슬롯과 AssetLink.ACTIVE·파일 버전을 외부 읽기 뒤 다시 확인한다. 보관·삭제·회수 후 차단한다. 부분 실패는 해당 파일만 재조회하며 저장소 결과 불명·미사용 정리와 복사 경합은 Assets가 대사한다. LocalImageCard의 Blob을 refId·문맥·방문별로 분리하고 교체·닫기·해제·권한 변경 때 Object URL을 revoke한다. 늦게 받은 Blob은 폐기하며 이미 전달한 바이트를 회수했다고 보지 않는다. 허용 MIME은 image/png·image/jpeg·image/webp다. LocalImageCard에 파일명·Blob을 인계할 때 displayName=null이면 위치를 포함한 현지화 대체명을 제목·alt·aria-label에 일관되게 쓴다. 파일별 키에 assetId와 refId를 함께 쓰고 원본 템플릿의 Blob을 재사용하지 않는다. 5-5의 ASSET-02만 실제 바이트의 유효성·종료를 결정한다.
- [5-12 인계](TIME_API.md#api-time-01). 상세 02를 읽고 시간 표시 자격으로 TIME-01에 작업 상세 목적과 P+작업을 함께 지정한다. `view=task-detail` 분기의 허용 기록 ID·일자·초·소속 표시와 같은 집합의 전체 누적 초를 받아 TaskTimeToggle/Records를 조립한다. 표시값이 없으면 `taskDetail.member`와 —, 0건과 조회 불가는 분리, 오류는 0초가 아니다. 처음에는 기록이 없거나 펼친 경우의 시작 경로와 수동 입력·추가 경로를 구분한다. 이탈 시 열린 시간 패널만 닫고 현재 실행 타이머는 보존한다. 시간 창·작업 링크의 복귀는 권한과 실제 경로를 다시 확인한다.
- P 변경 시 수동·타이머의 선택 작업을 지우고 01 choice를 갱신한다. 수동 입력은 본인/Owner 대리와 요율 직접 입력, 타이머는 본인 및 PROJECT-01 choice/timer의 새 시작·P 변경 기본 요율이다. 작업에서 바로 시작할 때도 02의 P로 검증하고 기존 실행은 재초기화하지 않는다. 같은 작업은 해당 타이머를 사용하고 다른 실행이 있으면 임의로 바꾸지 않는다. 협업자의 최초 요율 제공 근거가 없으면 5-9처럼 해당 timer 투영을 보류한다. 목록의 choice만으로 요율을 채우지 않는다. TIME-02에서 현재 같은 P의 ACTIVE 작업을 재검사해 저장 당시 taskName을 남긴다. 조회는 현재 제목 우선, 보관/삭제 후 저장한 이름과 시간·금액을 유지하고 링크를 닫는다. 권한 오류를 과거 이름 공개 허가로 쓰지 않는다. 정리와 시간 저장은 같은 작업 잠금을 따른다. 저장 선행은 보존, 정리 선행은 새 연결 거절이다. 현행 기기 타이머는 서버 T에 속하지 않는다. 정리 확정 시 같은 작업의 미저장분만 폐기하고 불명 상태에서는 중복 저장을 막고 재확인한다. 먼저 제출한 시간의 성공 여부는 정리 성공·타이머 소멸로 판단하지 않고 시간 명령의 결과로 확인한다. 다른 기기·세션 복구와 종료 전파는 Q-009·5-11/12 확인 대기다.
- 5-29 인계. NAV-02의 Task 검색·최근 확인은 현재 J와 ACTIVE에서 ID·제목·프로젝트명·상태 ID와 현 원명·기한을 받는다. NAV-03 활동은 N과 원본 J를 모두 확인한 뒤 P와 작업 ID·사건 ID·당시 제목·작성자명·시각·유형을 받고 상태 사건에만 당시 상태 ID와 원명을 준다. 현재 DashboardActivity는 전체 또는 해당 프로젝트의 허용 사건을 20건씩 표시한다. 목의 actorId로 본인 사건만 필터링하지 않는다. 일반 개요의 projectId 조건도 같은 P의 활동만 허용한다. 사람 Actor와 현재 계정 ID를 바꿔 쓰거나 문구용으로 노출하지 않는다. 댓글 본문·이메일·과거 담당 ID는 제외한다. `activityBelongsToProject`의 P 필터와 `/app/tasks?task=ID`를 유지한다. 목 합성은 시각 내림차순 후 `task:작업ID:사건ID` 등 복합 문자열 localeCompare 오름차순이다. 02의 sequence를 전역 시각이나 타 영역 순서로 쓰지 않는다. recordedOverview의 기존 활동과 중복 합성하지 않는다. 5-29에서 동률 비교 환경·기간·참조 제한과 부분 실패를 대조한다. 체크·정리 행은 NAV-03 합성과 별도로 01을 직접 읽는다.

### 오류·관측·구현 인계

모든 API에 [C05·C09·C10](COMMON.md)을 아래와 같이 적용한다. HTTP status와 `statusCode` 일치, error는 아래 문자열, 선택 message는 안전 문구, field는 허용한 DTO 키, retryable은 bool이다. 예 `{"statusCode":409,"error":"REVISION_CONFLICT","retryable":false}`. 실제 HttpExceptionFilter의 Nest/Domain/일반 오류 차이를 adapter에서 처리하고 새 오류가 기본 500으로 떨어지지 않게 매핑한다. 필드 오류의 field는 단일 문자열이며 원 값은 제외한다. retryable=true는 일시적인 재조회 또는 원 의도 확인 후 동일 요청을 다시 시도할 수 있다는 안내다. 기한·권한·충돌을 자동 우회하지 않는다.

| HTTP와 error | 적용·사용자 복구 | 수준 |
| --- | --- | --- |
| 400 VALIDATION_FAILED / INVALID_RELATION | 전 API 형식·금지 필드, 새 담당 부적합은 관계 오류. 현재 입력 유지·재선택, 타인 여부 은닉 | debug/warn |
| 413 PAYLOAD_TOO_LARGE / 415 UNSUPPORTED_MEDIA_TYPE | 03~08의 전송 한도/JSON 형식 불일치. 본문 노출 없이 입력·전송 방식 확인. 파일 오류와 분리 | warn |
| 401 AUTH_REQUIRED / SESSION_EXPIRED | 갱신 가능 여부를 공통 client에서 확인, 불가하면 안전한 재로그인. 변경은 원 결과 우선 | warn |
| 403 FORBIDDEN / 404 NOT_FOUND | 공간·기능 제한 / 타 공간·누락·비활성·다른 부모·은닉 대상. 화면 정리 후 허용 목록 재조회 | warn/info |
| 409 REVISION_CONFLICT / STATE_CONFLICT | 낡은 M은 NAV부터, 업무 기대 판본 불일치는 REVISION_CONFLICT, 같은 M 판본 불일치·관계·정의·Actor 또는 실행 문맥 변경은 STATE_CONFLICT. 미종결 상태의 실행 마감은 STATE_CONFLICT, 미적용 종결 후에는 COMMAND_CLOSED | warn |
| 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING / COMMAND_CLOSED | 03~08의 다른 입력·진행 대기·미적용 종결. 자동 새 키 금지 | warn/info |
| 410 RESULT_EXPIRED / 429 RATE_LIMITED | 결과 기한 이후 대사 / 제한 적용 시 대기 후 확인 | info/warn |
| 503 READ_FAILED / WRITE_FAILED / RESULT_UNKNOWN, 500 INTERNAL_ERROR | 읽기만 재시도 / rollback 확인 / 결과 조회부터 / 안전한 진단번호 안내. 원 parser·지문 키 미지원이면 503 WRITE_FAILED로 변경 차단. GET은 상태·실행 가능 여부를 안전하게 판정할 수 있을 때만 허용 | error |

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

- **연결 요구·관계:** [REQ-TSK-007](../../FUNCTIONAL_SPEC.md#fn-req-tsk-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-007) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)
- **호출 화면·소비자:** User Web — 보드 카드·대시보드 행 또는 작업 상세 메뉴에서 Owner가 보관을 선택하거나 삭제를 확인할 때 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/tasks/:taskId/lifecycle` · O+프로젝트. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskLifecycleRequest`:** body expectedRevision:int,expectedDetailRevision:int,action:archive/delete. 5-10에서 필요한 확인 입력만 정정한다. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskLifecycleResponse`:** 200 id,lifecycle:archived/deleted,revision?. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 작업 보관/삭제→해당 연결 조회 갱신. 저장된 프로젝트 시간은 유지; FE 미저장 해당 타이머 종료/폐기. 5-10의 보드/대시보드/상세가 주는 부모·상세 판본을 확인 시점에 함께 고정해야 한다. 4단계의 부모 판본만으로 감지하지 못한 하위·댓글 변경도 대조한다. 5-11에서 전송·처리 조건을 재확인한다.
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
