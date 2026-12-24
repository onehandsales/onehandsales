# TIME API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: TimeTracking application; Projects·Membership·Tasks 공개 port. 데이터 객체: [D06](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 전용 시간 controller 없음. 현재 FE 원본 Project.timeEntries의 서버 소유 책임을 TimeTracking 후보로 분리. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-TIME-01](#api-time-01) | 시간 목록·보고·연결 합계 | `GET /api/workspaces/:workspaceId/time-entries` | 신규 |
| [API-TIME-02](#api-time-02) | 수동 시간 또는 멈춘 타이머 기록 확정 | `POST /api/workspaces/:workspaceId/time-entries` | 신규 |

<a id="api-time-01"></a>
## API-TIME-01 — 시간 목록·보고·연결 합계

- **연결 요구·관계:** [REQ-TIM-003](../../FUNCTIONAL_SPEC.md#fn-req-tim-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-TSK-007](../../FUNCTIONAL_SPEC.md#fn-req-tsk-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-007) · [REQ-TIM-002](../../FUNCTIONAL_SPEC.md#fn-req-tim-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-002) · [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002)
- **호출 화면·소비자:** User Web — 시간 기록 목록/보고, 프로젝트 개요·시간 탭과 타이머 대기, 작업 상세의 저장 시간·누적 초 및 Owner의 정리 전 확인. 화면별 허용 범위는 아래 인가 조건을 따른다.
- **담당·목적:** TimeTracking application; Projects·Membership·Tasks 공개 port. 시간 목록·보고·연결 합계; D06 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/time-entries` · J+팀원 조회범위. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TimeEntriesRequest`:** query from?:date,to?:date,projectId?:id,taskId?:id,memberId?:id,billing?:unbilled/billed/nonbillable,q?:string + C04. billing은 화면의 분류 필터이며 저장된 billingStatus와 다르다. 누락/공란은 전체, nonbillable은 billable=false를 뜻한다. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TimeEntriesResponse`:** 200 entries:{id,projectId,projectName,clientName,taskId:id|null,taskName:string,taskTitle:string,taskAvailable:boolean,memberId,memberName,day,seconds,rateMinor:int|null,rateMissing:boolean,amountMinor,currency,note,source:manual/timer|null,billable:boolean,billingStatus:unbilled/billed}[],totals:{seconds,amountMinor,unpriced},report,historicalSummary:boolean. taskName은 기록 당시 이름, taskTitle은 현재 표시명, taskAvailable은 현재 작업을 열 수 있는지이며 존재/접근 오류를 숨기는 범용 플래그가 아니다. source=null은 출처가 없는 과거 기록만, rateMinor=null/rateMissing=true는 미입력이며 명시0과 구분한다. 합계는 같은 권한/필터의 전체 기록을 통화별로 계산하고 unpriced는 요율 미입력 건수다. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/계산합계는 서버가 결정. [협업 프로젝트의 제한 시간 표시](NAV_API.md#work-rights)는 [프로젝트 시간 탭](../../../../FE/user-web/src/features/projects/components/project-time-panel.tsx)에 필요한 해당 프로젝트의 일자·초·작업 표시/열기 가능 여부·메모·청구 대상 및 청구 여부 표시·소속별 표시와 시간 요약만 제공한다. 작업·기록별 접근 범위도 적용한다. 요율·금액·재무 합계와 전체 보고 필드를 동일하게 전송하지 않는다. 일반 기록 DTO와 프로젝트 협업 요약은 노출 범위를 구분한다. 제한 패널에는 현재 P에서 허용된 시간·상태·표시값만 제공하고 단가·금액·청구 링크를 제외한다. 타이머 대기 행도 아래 최소 범위로 좁힌다.
- **처리·데이터 연결:** Time query가 접근 가능한 프로젝트의 시간 원본을 읽고 Projects·Tasks·Membership 공개 query port로 표시값을 연결한다. 현재 접근 가능한 작업 제목을 우선 표시하고, 작업 보관/삭제 후에는 저장된 taskId/taskName을 보존하되 taskAvailable=false로 링크를 닫는다. 팀 소속 회수 뒤에도 memberId/원기록은 보존하고 전역 목록은 Former member, 프로젝트 아바타는 —, [작업 상세](../../../../FE/user-web/src/features/tasks/components/task-time-details.tsx)는 taskDetail.member로 대체한다. 새 소속·초대 주소로 과거 표시를 채우지 않는다. 분류는 billable=false 우선, 나머지는 billingStatus(과거 누락은 unbilled)로 해석한다. 검색은 taskTitle/note/projectName/clientName/memberName에 적용한다. historicalSummary는 행 필터 적용 전 접근 가능한 프로젝트 원본 집합에 recordedOverview가 있음을 알리는 표시이며 그 과거 요약을 상세 시간 행이나 이번 보고 합계로 합성하지 않는다. 타이머 대기 화면의 미청구 기록은 권한 있는 동일 원본에서 청구 가능·미편입 행의 ID·업무일·프로젝트명·고객명·허용 메모·초를 표시한다. 매초 호출하거나 프로젝트 선택 응답에 전체 시간 행을 싣지 않는다. 5-12에서 정렬·범위와 표시 권한을 재확인한다. 프로젝트 패널의 일별 행·소속별 합계와 이번 주 월~일 업무일 합계는 같은 인가 범위로 조합한다. 전체 초와 청구 가능 분류를 구별하고 목 기준일을 운영 기준일로 고정하지 않는다. [5-10 작업 상세](TASK_API.md#api-task-02)는 같은 P+작업으로 직접 조회한다. 이 분기는 현재 J·활성 부모와 허용한 시간만 검사하고 기록 ID·일자·초·팀원 표시/대체값과 전체 누적 초만 필요하다. 일반 보고·요율·금액을 전송하지 않는다. 5-12에서 목적 분기와 기록별 권한을 확인한다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 원본 rateMissing과0구분. 전체조건 합계, 통화별집계. 살아있는 timer 미포함. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [time-report.ts](<../../../../FE/user-web/src/features/time-tracking/model/time-report.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [시간 행과 작업 링크](<../../../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [보고 화면과 과거 합계 안내](<../../../../FE/user-web/src/features/time-tracking/components/time-workspace.tsx>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>) · [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>). event key `onehand.time.entries.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-time-02"></a>
## API-TIME-02 — 수동 시간 또는 멈춘 타이머 기록 확정

- **연결 요구·관계:** [REQ-TIM-001](../../FUNCTIONAL_SPEC.md#fn-req-tim-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-001) · [REQ-TIM-002](../../FUNCTIONAL_SPEC.md#fn-req-tim-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-002)
- **호출 화면·소비자:** User Web — `/app/time-tracking` 시간 추가·작업 시간 영역, 자기 팀원 자격; 대리 지정은 Owner / 전역 타이머·작업 시간 영역, 가입한 자기 프로젝트 팀원 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** TimeTracking application; Projects·Membership·Tasks 공개 port. 수동 시간 또는 멈춘 타이머 기록 확정; D06 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/time-entries` · J; 본인팀원, 대리지정은 O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TimeSaveRequest`:** body source:manual/timer,projectId:id,taskId:id|null,memberId?:id(manual 필수,timer 서버결정),day:date(1900~9999),seconds:int≥1,note:string(≤4000),rate:decimal|null(2자리0~9999999.99); manual withoutTimer:true; source=manual은seconds≤35,999,999, timer는안전한양의정수초다. 타이머 seconds는 브라우저가 실행 구간을 합산·floor한 제출값이며 서버가 실제 경과 시간을 독립 입증한 값은 아니다. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TimeSaveResponse`:** 201 TimeEntry; amountMinor는 서버 원시초/요율 계산. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** FE는 manual의0~9999시/0~59분초를 검증·합산하고, timer의 단조 시계 실행 구간을 합산·floor한 초와 저장 의도를 고정한다. 서버는 프로젝트/작업/팀원 관계·날짜·입력 초 범위·요율을 검증하고 amountMinor를 계산해 시간 원본과 의도 결과를 함께 확정한다. 서버 시작/일시정지 이력이 없으므로 실제 실행 구간을 검증한다고 주장하거나 별도 추적 기능을 추가하지 않는다. 프로젝트수동요율 자동채움 없음. [PROJECT-01](PROJECT_API.md#api-project-01)의 manual은 프로젝트 기본 단가 없이 시작하고 timer는 허용된 초기 단가를 선택 시점에 사용한다. 이후 편집·미입력·0을 유지한다. 협업 제한 조회와 타이머 입력의 노출 범위는 Q-003 및 5-12에서 다시 확인한다.
- **저장·rollback·이력:** T: 프로젝트 시간원본+기록의도. 실행중 별도timer/작업원본은 변경 안함. 같은 timer저장의도 중복 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TIME-02+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 duration/assignee/rate,409 대상소멸/중복내용. 저장실패는 멈춘timer초안 보존. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. start/pause/resume/discard는 브라우저·단조시계로 유지. 서버 매초tick/타이머영속 API 신설 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [time-types.ts](<../../../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [수동 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [프로젝트 변경/요율](<../../../../FE/user-web/src/features/time-tracking/components/manual-time-form.tsx>) · [project-settings.ts](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>) · [timer-fields.tsx](<../../../../FE/user-web/src/features/time-tracking/components/timer-fields.tsx>). event key `onehand.time.save.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
