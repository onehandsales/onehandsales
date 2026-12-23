# TASK API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Tasks / TaskTemplates application; Projects·Membership query. 데이터 객체: [D05](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-TASK-01](#api-task-01) | 할 일 보드·목록 투영 | `GET /api/workspaces/:workspaceId/tasks` | 신규 |
| [API-TASK-02](#api-task-02) | 할 일 상세·하위·활동 | `GET /api/workspaces/:workspaceId/tasks/:taskId` | 신규 |
| [API-TASK-03](#api-task-03) | 할 일 생성 | `POST /api/workspaces/:workspaceId/tasks` | 신규 |
| [API-TASK-04](#api-task-04) | 기존 할 일 필드 저장 | `PUT /api/workspaces/:workspaceId/tasks/:taskId` | 신규 |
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

<a id="api-task-01"></a>
## API-TASK-01 — 할 일 보드·목록 투영

- **연결 요구·관계:** [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)
- **호출 화면·소비자:** User Web — 전체/프로젝트 보드·대시보드/프로젝트 요약 / 프로젝트 개요 및 할 일/문서/시간/파일·팀 등 탭 / `/app` 대시보드, 현재 접근 범위 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/tasks` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskListRequest`:** query projectId?:id,q?:string,status?:고정ID,dueBucket?:enum + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskListResponse`:** 200 TaskSummary[]:id,title,projectId,assigneeId/name|null,status,dueDate|null,revision + C04. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Tasks query가 접근 가능한 프로젝트 범위와 archive 제외 조건을 적용. 전체/프로젝트/대시보드가 같은 원본 사용.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [dashboard-tasks.tsx](<../../../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>) · [task-board.tsx](<../../../../FE/user-web/src/features/tasks/components/task-board.tsx>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>) · [index.tsx](<../../../../FE/user-web/src/pages/setup-dashboard/index.tsx>). event key `onehand.task.list.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-02"></a>
## API-TASK-02 — 할 일 상세·하위·활동

- **연결 요구·관계:** [REQ-TSK-003](../../FUNCTIONAL_SPEC.md#fn-req-tsk-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-003) · [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004) · [REQ-TSK-005](../../FUNCTIONAL_SPEC.md#fn-req-tsk-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-005) · [REQ-TSK-007](../../FUNCTIONAL_SPEC.md#fn-req-tsk-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-007) · [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-TSK-010](../../FUNCTIONAL_SPEC.md#fn-req-tsk-010) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-010)
- **호출 화면·소비자:** User Web — 생성된 할 일 상세, 접근 가능한 프로젝트 / 같은 작업의 하위 작업 / 할 일 활동/댓글 / 작업 상세의 보관/삭제 확인, Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/tasks/:taskId` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskDetailRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskDetailResponse`:** 200 TaskDetail{id,title,description,projectId,projectName,assigneeId:id|null,assigneeName:string|null,status,dueDate:date|null,archived,revision,subtasks:{id,parentTaskId,title,completed,assigneeId,revision}[],activities:{id,kind,actorId,actorName,at:UTC,taskTitle,body?:string,status?:고정ID,statusName?:string,assigneeId?:id|null,assigneeName?:string|null}[],assetRefs[]([복사 첨부](ASSET_API.md#consumers)는 현재 작업 권한으로 읽음),timeSummary}. 현재 표시명과 과거 활동 snapshot을 구분하며 제거된 소속 ID를 null로 일괄 덮어쓰지 않는다.
- **처리·데이터 연결:** 현재 담당자 없으면 name=null; 과거 활동의 actorName snapshot 유지. 시간 합계는 TIME query를 재사용. 일반 작업 직접 첨부 추가는 안내 유지.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-panel.tsx](<../../../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [수정/이동 제한](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>). event key `onehand.task.detail.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-03"></a>
## API-TASK-03 — 할 일 생성

- **연결 요구·관계:** [REQ-TSK-001](../../FUNCTIONAL_SPEC.md#fn-req-tsk-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-001)
- **호출 화면·소비자:** User Web — 전체/프로젝트 할 일의 생성, 접근 가능한 프로젝트 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/tasks` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskCreateRequest`:** body title:string(1~200),description:string(≤4000),projectId:id,status:고정3종,assigneeId:id|null,dueDate:date|null. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskCreateResponse`:** 201 TaskDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 프로젝트 접근·joined 팀원 관계→한 작업 생성.
- **저장·rollback·이력:** T: 작업+의도 결과. 저장 전 닫기는 HTTP 없음, 서버 확정 후 닫기는 삭제 아님. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>). event key `onehand.task.create.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-04"></a>
## API-TASK-04 — 기존 할 일 필드 저장

- **연결 요구·관계:** [REQ-TSK-003](../../FUNCTIONAL_SPEC.md#fn-req-tsk-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-003)
- **호출 화면·소비자:** User Web — 생성된 할 일 상세, 접근 가능한 프로젝트 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/tasks/:taskId` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskEditRequest`:** body expectedRevision:int,title:string,description:string,status:고정3종,assigneeId:id|null,dueDate:date|null,projectId:id(현재와 같아야 함). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskEditResponse`:** 200 TaskDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** blur/선택 시 full draft 검증→작업 갱신→상태/담당 변경 활동 snapshot. 기존 task의 project 이동 불가.
- **저장·rollback·이력:** T: 작업+revision+변경 활동. 제거된 assigneeId를 무시하지 않고 해제/재선택 요구. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 revision,400 INVALID_ASSIGNEE/PROJECT_MOVE_UNSUPPORTED; 원본/실패초안 보존. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 빈 description은 지움; 빈 title 거절. UI dirty 값을 다른 상세로 재사용하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-panel.tsx](<../../../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [수정/이동 제한](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>). event key `onehand.task.edit.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-05"></a>
## API-TASK-05 — 할 일 완료·해제

- **연결 요구·관계:** [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)
- **호출 화면·소비자:** User Web — 전체/프로젝트 보드·대시보드/프로젝트 요약 / `/app` 대시보드, 현재 접근 범위 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/tasks/:taskId/completion` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskCompleteRequest`:** body expectedRevision:int,completed:boolean. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskCompleteResponse`:** 200 id,status,revision,activity. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** true→Done,false→To Do. 일반 edit와 별도 현재 complete 흐름 보존.
- **저장·rollback·이력:** T: 상태+완료 활동+revision+의도. false를 원래 In Progress 복원으로 바꾸지 않음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [dashboard-tasks.tsx](<../../../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>) · [task-board.tsx](<../../../../FE/user-web/src/features/tasks/components/task-board.tsx>) · [index.tsx](<../../../../FE/user-web/src/pages/setup-dashboard/index.tsx>). event key `onehand.task.complete.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-06"></a>
## API-TASK-06 — 하위 작업 추가

- **연결 요구·관계:** [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004)
- **호출 화면·소비자:** User Web — 같은 작업의 하위 작업 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/tasks/:taskId/subtasks` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskSubcreateRequest`:** body title:string(trim1~200). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskSubcreateResponse`:** 201 Subtask{id,title,completed:false,assigneeId:null,revision}. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 부모 접근/존재→하위 한 건 추가.
- **저장·rollback·이력:** T: 하위+부모 연결+의도. 다른 하위/부모 제목·상태는 유지. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>). event key `onehand.task.subCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-07"></a>
## API-TASK-07 — 하위 작업 필드 저장

- **연결 요구·관계:** [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004)
- **호출 화면·소비자:** User Web — 같은 작업의 하위 작업 행동 중 `PATCH`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/tasks/:taskId/subtasks/:subtaskId` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskSubeditRequest`:** body expectedRevision:int,title?:string(1~200),completed?:boolean,assigneeId?:id|null. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskSubeditResponse`:** 200 Subtask. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 하위 소속/하위revision/담당 프로젝트팀원 검증→지정 필드만 변경.
- **저장·rollback·이력:** U: 해당 하위+revision. 누락 필드 유지, null 담당해제. 부모 전체 덮어쓰기 금지. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-07+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>). event key `onehand.task.subEdit.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-08"></a>
## API-TASK-08 — 댓글 등록

- **연결 요구·관계:** [REQ-TSK-005](../../FUNCTIONAL_SPEC.md#fn-req-tsk-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-005)
- **호출 화면·소비자:** User Web — 할 일 활동/댓글 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/tasks/:taskId/comments` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskCommentRequest`:** body body:string(trim1~4000). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskCommentResponse`:** 201 Activity{id,kind:comment,body,actorName,createdAt}. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 현재 사용자/서버시각을 붙여 활동 한 건 저장. 원문 한국어는 locale에 따라 번역하지 않음.
- **저장·rollback·이력:** T: 댓글활동+의도. 같은 의도중복 한 건, 언어전환은 새 제출 아님. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-08+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 작업/템플릿 전용 controller 없음. 본문·하위·활동·복사 확정 단위를 새 업무 계약으로 제안. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>) · [댓글 저장](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>). event key `onehand.task.comment.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-task-09"></a>
## API-TASK-09 — 공간 할 일 상태 표시 설정

- **연결 요구·관계:** [REQ-TSK-006](../../FUNCTIONAL_SPEC.md#fn-req-tsk-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-006)
- **호출 화면·소비자:** User Web — 할 일 상태 설정, Owner만 변경 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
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
- **호출 화면·소비자:** User Web — 작업 상세의 보관/삭제 확인, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Tasks application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/tasks/:taskId/lifecycle` · O+프로젝트. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskLifecycleRequest`:** body expectedRevision:int,action:archive/delete. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskLifecycleResponse`:** 200 id,lifecycle:archived/deleted,revision?. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 작업 보관/삭제→해당 연결 조회 갱신. 저장된 프로젝트 시간은 유지; FE 미저장 해당 타이머 종료/폐기.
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
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/projects/:projectId/task-template-applications` · O+프로젝트. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TaskApplyRequest`:** body templateId:id,sourceRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TaskApplyResponse`:** 201 taskIds:id[],tasks:TaskSummary[],operationId. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Tasks application이 template 공개 query로 원본확인→새 작업/하위/파일 식별자로 복사.
- **저장·rollback·이력:** T: 전체 새 작업/하위/파일참조+의도 signature. 하나라도 실패하면 전체 rollback. 동일키/동일선택은 같은 taskIds; 새 의도는 추가복사. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TASK-16+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 sourceRevision/IDEMPOTENCY_MISMATCH,400 빈템플릿. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. sourceId/revision은 명령·의도기록이며 Task에 영구 provenance FK를 요구하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [template-types.ts](<../../../../FE/user-web/src/features/task-template/model/template-types.ts>) · [task-panel.tsx](<../../../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>). event key `onehand.task.apply.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
