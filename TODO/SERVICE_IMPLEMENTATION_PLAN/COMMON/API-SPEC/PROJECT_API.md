# PROJECT API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Projects application; Clients·Membership 공개 query. 데이터 객체: [D04](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 현재 전용 프로젝트 controller 없음. generic Record/View를 프로젝트 계약 완료로 세지 않음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-PROJECT-01](#api-project-01) | 프로젝트 목록·보드·선택지 | `GET /api/workspaces/:workspaceId/projects` | 신규 |
| [API-PROJECT-02](#api-project-02) | 프로젝트 상세·연결 업무 문맥 | `GET /api/workspaces/:workspaceId/projects/:projectId` | 신규 |
| [API-PROJECT-03](#api-project-03) | 프로젝트 생성 | `POST /api/workspaces/:workspaceId/projects` | 신규 |
| [API-PROJECT-04](#api-project-04) | 프로젝트 이름·단계·태그 연결 | `PATCH /api/workspaces/:workspaceId/projects/:projectId` | 신규 |
| [API-PROJECT-05](#api-project-05) | 태그 생성 또는 재사용 후 연결 | `POST /api/workspaces/:workspaceId/projects/:projectId/tags` | 신규 |
| [API-PROJECT-06](#api-project-06) | 공간 프로젝트 태그 이름 변경 | `PATCH /api/workspaces/:workspaceId/projects/:projectId/tags/:tagId` | 신규 |
| [API-PROJECT-07](#api-project-07) | 프로젝트 업무 조건 저장 | `PUT /api/workspaces/:workspaceId/projects/:projectId/settings` | 신규 |

<a id="api-project-01"></a>
## API-PROJECT-01 — 프로젝트 목록·보드·선택지

- **연결 요구·관계:** [REQ-PRJ-002](../../FUNCTIONAL_SPEC.md#fn-req-prj-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-002) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-TIM-001](../../FUNCTIONAL_SPEC.md#fn-req-tim-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001) · [REQ-FRM-005](../../FUNCTIONAL_SPEC.md#fn-req-frm-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-005) · [REQ-TEAM-002](../../FUNCTIONAL_SPEC.md#fn-req-team-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-002)
- **호출 화면·소비자:** User Web — `/app/projects` 보드/목록; 초대자는 허용 프로젝트만 / 고객 상세·기본 정보/프로젝트/청구서/폼/정보 탭 / `/app/time-tracking` 시간 추가·작업 시간 영역, 자기 팀원 자격; 대리 지정은 Owner / `/app/proposals`, 프로젝트 문맥의 생성, Owner / 폼 공유의 링크/임베드/메일 탭, Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출. 팀 초대 창의 허용 프로젝트 id/name 선택지도 이 원본에서 읽는다.
- **담당·목적:** Projects application; Clients·Membership 공개 query. 프로젝트 목록·보드·선택지; D04 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/projects` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ProjectListRequest`:** query q?:string,clientId?:id,stage?:enum,sort?:allowed + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ProjectListResponse`:** 200 items:ProjectSummary[]{id,name,clientId/clientName,stage,tags,startDate/endDate:null 가능,revision,boardPosition 후보},tagDefinitions:{id,name,color,revision}[] + C04. 현재 저장 순서를 보드 순서로 복원하고 사용하지 않은 태그도 선택지에 포함한다. [5-4 접근 범위](NAV_API.md#work-rights)에 맞춰 선택지는 id/name, 초대 협업자는 허용 목록 표시값만 제공한다. 전역 태그 사전과 불필요한 고객 ID는 제외한다.
- **처리·데이터 연결:** 허용 프로젝트 집합을 조회한다. 보드의 열 렌더는 FE지만 프로젝트 카드의 저장된 상대 순서는 서버 결과가 원본이다. 목록의 명시 정렬은 보드 저장 순서를 변경하지 않는다. 페이지 조회가 보드 전체처럼 보이지 않도록 C04를 적용한다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 프로젝트 controller 없음. generic Record/View를 프로젝트 계약 완료로 세지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [time-types.ts](<../../../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [수동 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [프로젝트 변경/요율](<../../../../FE/user-web/src/features/time-tracking/components/manual-time-form.tsx>) · [project-settings.ts](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../../../FE/user-web/src/features/forms/model/form-sharing.ts>). event key `onehand.project.list.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-project-02"></a>
## API-PROJECT-02 — 프로젝트 상세·연결 업무 문맥

- **연결 요구·관계:** [REQ-PRJ-005](../../FUNCTIONAL_SPEC.md#fn-req-prj-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-005) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006)
- **호출 화면·소비자:** User Web — 프로젝트 설정; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 / 프로젝트 개요 및 할 일/문서/시간/파일·팀 등 탭 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Projects application; Clients·Membership 공개 query. 프로젝트 상세·연결 업무 문맥; D04 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/projects/:projectId` · J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ProjectDetailRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `ProjectDetailResponse`:** 200 ProjectDetail{id,name,clientId,clientName,stage,tagIds,tags,memberIds,startDate:date|null,settings:{paymentType,currency,rateMinor,description,endDate:date|null,reminders},money:{dueMinor,paidMinor,currency},timeSummary,revision,created:{name,actorDisplayName,at:UTC},recordedOverview:null|{unbilledSeconds,billedSeconds,activities}}. 현재 생성 활동의 이름/작성자/시각을 보존하며 표시용 과거 표본 활동을 실제 신규 완료/보관 명령으로 만들지 않는다. 새 프로젝트는 recordedOverview=null이고 연결 업무 활동은 각 소유 query port로 투영한다. 이 전체 필드는 일반 상세 기준이다. [초대 협업 화면](NAV_API.md#work-rights)은 허용된 프로젝트·고객 표시명·팀 이름·작업·시간·활동만 투영하고 청구·결제 설정, 금액·요율, 불필요한 연락처는 제외한다. 참여 팀원은 [팀 01](TEAM_API.md#api-team-01)의 문맥별 응답을 사용한다. memberIds는 [D02](../DB-SCHEMA/WORKSPACE_TEAM.md#dictionary)의 직접 참여 소속 ID 투영이다. 현재 후보는 전체 접근과 선택 관계까지 합쳐 다시 판정하며 협업 응답에 원시 명단을 싣지 않는다.
- **처리·데이터 연결:** Project query+관련 모듈 공개 query port. 업무 탭 실제원본은 TASK/TIME/INVOICE/DOCUMENT/FORM API의 projectId로 조회. 파일/팀/예산 안내를 CRUD로 확장하지 않음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 프로젝트 controller 없음. generic Record/View를 프로젝트 계약 완료로 세지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [설정 입력](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>) · [수동 시간 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [타이머 초기값](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>). event key `onehand.project.detail.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-project-03"></a>
## API-PROJECT-03 — 프로젝트 생성

- **연결 요구·관계:** [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001)
- **호출 화면·소비자:** User Web — 전역/고객/프로젝트 보드 열의 생성; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 / `/app/proposals`, 프로젝트 문맥의 생성, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Projects application; Clients·Membership 공개 query. 프로젝트 생성; D04 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/projects` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ProjectCreateRequest`:** body name:string(trim1~200),clientId:id,origin:global/client/column,stage:New Lead/Proposal Sent/Contract Signed/In Progress/In Review. column 진입만 선택 stage를 사용하고 global/client는 서버가 New Lead로 결정한다. 저장된 고객 ID를 재사용한다. 초기 Owner를 표시한 생성 화면은 [TEAM-01](TEAM_API.md#api-team-01)의 initial-owner 소속 ID를 기대값으로 전달한다. 역할 부여 입력은 받지 않는다. 표시하지 않은 경로는 서버 판단만 사용한다.
- **응답 DTO 후보 `ProjectCreateResponse`:** 201 ProjectDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 고객 접근/관계→진입 단계(New Lead 또는 선택열) 검증→초기 Owner와 현재 공간 재확인→프로젝트 생성. 기대 소속 변경·불명확 시 409로 재확인한다.
- **저장·rollback·이력:** T: 프로젝트+초기 설정/생성 기록+초기 Owner 직접 참여와 관계 판본+의도. 선저장 고객은 rollback 밖. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-PROJECT-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 프로젝트 controller 없음. generic Record/View를 프로젝트 계약 완료로 세지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [new-project-dialog](<../../../../FE/user-web/src/features/projects/components/new-project-dialog.tsx>) · [new-client-dialog](<../../../../FE/user-web/src/features/clients/components/new-client-dialog.tsx>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>). event key `onehand.project.create.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-project-04"></a>
## API-PROJECT-04 — 프로젝트 이름·단계·태그 연결

- **연결 요구·관계:** [REQ-PRJ-003](../../FUNCTIONAL_SPEC.md#fn-req-prj-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-003) · [REQ-PRJ-004](../../FUNCTIONAL_SPEC.md#fn-req-prj-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-004)
- **호출 화면·소비자:** User Web — 프로젝트 보드/상세 단계 이동; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 / 프로젝트 상세의 이름/태그 편집; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 행동 중 `PATCH`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Projects application; Clients·Membership 공개 query. 프로젝트 이름·단계·태그 연결; D04 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/projects/:projectId` · N+프로젝트. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ProjectEditRequest`:** body expectedRevision:int,action:rename/move/unlink-tag; rename은 name:string1~200, move는 stage:고정5종과 beforeId:id|null(필수, null=대상 열 끝), unlink-tag는 tagId:id가 필수. 한 요청은 한 현재 FE 명령을 나타내며 tagIds 전체 덮어쓰기를 신설하지 않는다.
- **응답 DTO 후보 `ProjectEditResponse`:** 200 ProjectDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 프로젝트 revision과 명령별 대상을 검증한다. move는 beforeId가 같은 공간/접근 범위·목표 단계에 있고 자기 자신이 아닌지 확인한 뒤 같은 열 재정렬 또는 단계 이동을 수행한다. unlink는 현재 연결만 제거, rename은 이름만 변경한다. 실제 계약 체결/청구 실행은 없다.
- **저장·rollback·이력:** T: 해당 프로젝트 값/단계/revision+보드 상대 순서+동일 의도 결과를 함께 확정한다. 이동 대상이 사라지거나 단계가 바뀌면 원래 위치 유지. 태그 정의·다른 업무 원본은 변경하지 않는다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** 동일 의도는 `API-PROJECT-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 INVALID_STAGE/INVALID_TARGET,409 REVISION_CONFLICT/DROP_TARGET_CHANGED/TAG_LINK_CHANGED 후보. 현재 목록과 위치를 재조회하되 실패한 이동을 새 생성으로 처리하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 프로젝트 controller 없음. generic Record/View를 프로젝트 계약 완료로 세지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>). event key `onehand.project.edit.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-project-05"></a>
## API-PROJECT-05 — 태그 생성 또는 재사용 후 연결

- **연결 요구·관계:** [REQ-PRJ-004](../../FUNCTIONAL_SPEC.md#fn-req-prj-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-004)
- **호출 화면·소비자:** User Web — 프로젝트 상세의 이름/태그 편집; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Projects application; Clients·Membership 공개 query. 태그 생성 또는 재사용 후 연결; D04 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/projects/:projectId/tags` · N+프로젝트. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ProjectTagcreateRequest`:** body expectedRevision:int,tagId?:id,name?:string1~60. 기존 태그 선택은 tagId, 새 이름 입력은 name 중 하나만 전달. name은 trim/연속공백 정리·대소문자 무시로 기존 정의를 재사용한다.
- **응답 DTO 후보 `ProjectTagcreateResponse`:** 201/200 tag{id,name,revision},projectRevision(생성/기존재사용 구분). 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 공간에서 공백정리·대소문자 무시 동일명 정의 재사용 또는 생성 후 해당프로젝트 연결.
- **저장·rollback·이력:** T: 새 정의(필요시)+프로젝트 연결+의도. 같은 이름 경쟁을 중복 정의로 만들지 않음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-PROJECT-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 프로젝트 controller 없음. generic Record/View를 프로젝트 계약 완료로 세지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>). event key `onehand.project.tagCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-project-06"></a>
## API-PROJECT-06 — 공간 프로젝트 태그 이름 변경

- **연결 요구·관계:** [REQ-PRJ-004](../../FUNCTIONAL_SPEC.md#fn-req-prj-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-004)
- **호출 화면·소비자:** User Web — 프로젝트 상세의 이름/태그 편집; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 행동 중 `PATCH`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Projects application; Clients·Membership 공개 query. 공간 프로젝트 태그 이름 변경; D04 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/projects/:projectId/tags/:tagId` · N+해당 프로젝트. 이름은 공간 공통 정의를 변경하지만 현재 UI 명령의 프로젝트 연결 검증을 생략하지 않는다.
- **요청 DTO 후보 `ProjectTagrenameRequest`:** body name:string1~60,expectedProjectRevision:int,expectedTagRevision:int. path의 프로젝트·태그 ID는 모두 필수이며 현재 프로젝트에 연결된 태그만 허용한다.
- **응답 DTO 후보 `ProjectTagrenameResponse`:** 200 TagDefinition. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 프로젝트 존재/revision→연결된 태그 존재/revision→정규화 이름 중복 검증→공통 정의 이름과 tagRevision 갱신. 모든 연결 프로젝트 표시는 바뀌지만 프로젝트 revision을 일괄 증가시키지 않는다.
- **저장·rollback·이력:** U/T 후보: 프로젝트 조건과 태그 연결을 확정 시점까지 검증하며 태그 정의+tagRevision만 갱신. 의도 결과와 별도 이력을 저장하면 함께 T. 다른 프로젝트/연결을 재생성하지 않는다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** 동일 의도는 `API-PROJECT-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 프로젝트 controller 없음. generic Record/View를 프로젝트 계약 완료로 세지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>). event key `onehand.project.tagRename.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-project-07"></a>
## API-PROJECT-07 — 프로젝트 업무 조건 저장

- **연결 요구·관계:** [REQ-PRJ-005](../../FUNCTIONAL_SPEC.md#fn-req-prj-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-005)
- **호출 화면·소비자:** User Web — 프로젝트 설정; 현재 프로젝트 쓰기는 초대 소속을 차단하며 별도의 Owner 전용 검사와 동일시하지 않음 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Projects application; Clients·Membership 공개 query. 프로젝트 업무 조건 저장; D04 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/projects/:projectId/settings` · N+프로젝트. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `ProjectSettingsRequest`:** body expectedRevision:int,name:string(trim1~200),description:string≤4000,rate:decimal0~9999999.99(2자리),startDate:date|null,endDate:date|null,reminders:boolean. paymentType:hourly와 currency:USD는 서버 고정값이며 입력으로 다른 과금 방식을 지정하지 않는다.
- **응답 DTO 후보 `ProjectSettingsResponse`:** 200 ProjectSettings{paymentType:hourly,currency:USD,rateMinor,description,endDate:null 가능,reminders},name,startDate:null 가능,revision; 저장한 편집값과 서버 계산값. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 기간 순서·1900~9999·요율2자리→전체 설정 저장. 새 타이머 초기요율에만 영향, 수동 시간은 공란 시작.
- **저장·rollback·이력:** U: 프로젝트 설정+revision. 과거 시간·청구 snapshot 불변; reminder 실제발송 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-PROJECT-07+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 프로젝트 controller 없음. generic Record/View를 프로젝트 계약 완료로 세지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [설정 입력](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>) · [수동 시간 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [타이머 초기값](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>). event key `onehand.project.settings.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
