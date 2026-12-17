# NAV API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Workspace 문맥 / Search / Dashboard query 조정. 데이터 객체: [D02·D15](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 sidebar는 generic Object/List 정보. 현재 업무검색/대시보드 전용 HTTP는 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-NAV-01](#api-nav-01) | 현재 업무 접근 문맥 | `GET /api/users/me/work-context` | 신규 |
| [API-NAV-02](#api-nav-02) | 허용 업무 전역 검색 | `GET /api/workspaces/:workspaceId/search` | 신규 |
| [API-NAV-03](#api-nav-03) | 업무·재무 요약 | `GET /api/workspaces/:workspaceId/dashboard` | 신규 |

<a id="api-nav-01"></a>
## API-NAV-01 — 현재 업무 접근 문맥

- **연결 요구·관계:** [REQ-NAV-001](../../FUNCTIONAL_SPEC.md#fn-req-nav-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-001)
- **호출 화면·소비자:** User Web — 인증된 AppShell, 사이드 메뉴·좁은 화면 메뉴·전역 생성·계정 메뉴 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** WorkspaceContext application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/users/me/work-context` · A. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `NavContextRequest`:** query workspaceId?:id(현재 허용 공간 결정용; 일반 선택 UI 추가 없음). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `NavContextResponse`:** 200 accountId,workspaceId,membershipId,role,projectScope,companySummary,onboardingState. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Workspace 공개 접근/query port로 현재 FE의 역할·초대 범위를 조합. actorId를 계정과 혼용하지 않음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 sidebar/workspaces는 generic Objects/Lists와 이름 접미사 중심; 그대로 shell DTO로 사용 불가. 신규 projection endpoint 후보. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [app-shell.tsx](<../../../../FE/user-web/src/app/layouts/app-shell.tsx>) · [account-menu.tsx](<../../../../FE/user-web/src/features/mock-auth/components/account-menu.tsx>). event key `onehand.nav.context.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-nav-02"></a>
## API-NAV-02 — 허용 업무 전역 검색

- **연결 요구·관계:** [REQ-NAV-002](../../FUNCTIONAL_SPEC.md#fn-req-nav-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-002)
- **호출 화면·소비자:** User Web — 앱 전역 검색, 로그인·공간 및 대상 접근 필요 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Search application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/search` · W+대상별 N/J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `NavSearchRequest`:** query q?:string,kind?:client/project/task/invoice/contract/proposal + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `NavSearchResponse`:** 200 items:{kind,id,title,subtitle?,destination}[],total; 최근방문은 응답 제외. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Search application이6모듈 query port에서 허용 자료를 조합한다. q가 비면 허용 카탈로그/로컬 최근 대상 확인용 projection을 조회하고 FE의 최근20개 ID 순서로만 표시한다(빈 q를 전체 결과 화면으로 바꾸지 않음). 정규화 검색은 title/relation/terms, kind+id로 중복 제거. 접근 거절 도메인은 제외하되 일반 조회 실패는 성공한 빈 결과로 숨기지 않는다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** 401 현재 인증 만료,403 모든 검색 영역 접근 불가,503 허용 원본 중 조회 실패. 이전 결과와 오류를 구분하고 최근 접근 상실 대상은 제외한다. 부분 실패 결과를 전체 검색 성공으로 단정하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 최근 방문20개는 사용자/공간 브라우저 메모리, 성공 방문시 추가·로그아웃시 제거; 최근 목록 저장 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-search-store.ts](<../../../../FE/user-web/src/features/global-search/data/create-search-store.ts>). event key `onehand.nav.search.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-nav-03"></a>
## API-NAV-03 — 업무·재무 요약

- **연결 요구·관계:** [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)
- **호출 화면·소비자:** User Web — `/app` 대시보드, 현재 접근 범위 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Dashboard application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/dashboard` · W+투영별 N/J. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `NavDashboardRequest`:** query from?:date,to?:date,currency?:enum. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `NavDashboardResponse`:** 200 sections:{projects,tasks,invoices,proposals,contracts,forms,time}의 허용 요약,activity[],finance/moneyByCurrency,timeTotals,sectionErrors:{source,code,retryable}[],appliedConditions. 실패 영역은 null+안전한 오류, 성공한 빈 영역은 빈 배열/0, 권한 없는 영역은 unavailable로 구분한다. 원시 예외 message/stack은 제외한다.
- **처리·데이터 연결:** Dashboard query가7개 업무 source의 공개 query port를 조합하고 FE의 영역별 실패 표시를 유지한다. 장부 재무 카드의 수입/비용은 API-LEDGER-01을 재사용한다. 한 영역 장애가 다른 영역을 빈 성공으로 바꾸지 않으며, 문서/폼 공유/응답 및 작업 활동은 원본 사건을 투영한다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** 401/403 현재 문맥 거절,503 전체 읽기 불가. 일부 허용 source만 실패하면200의 sectionErrors/null로 구분하고 해당 원본을 재조회한다. 0건/권한없음/실패를 혼동하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 표본 recordedOverview를 실적 원장으로 가져오지 않음. 다중 읽기 일관 snapshot/버전은5단계. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [index.tsx](<../../../../FE/user-web/src/pages/setup-dashboard/index.tsx>) · [dashboard-tasks.tsx](<../../../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>). event key `onehand.nav.dashboard.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
