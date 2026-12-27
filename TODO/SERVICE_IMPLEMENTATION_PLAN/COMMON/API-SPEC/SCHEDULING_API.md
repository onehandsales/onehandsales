# SCHEDULING API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Scheduling application; calendar provider port. 데이터 객체: [D11](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 현재 전용 예약 유형 API 없음. 설정과 공개 슬롯까지만이며 예약 확정 객체/계약 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-SCHEDULING-01](#api-scheduling-01) | 캘린더 연결·선택지 조회 | `GET /api/workspaces/:workspaceId/calendar-connections` | 신규 |
| [API-SCHEDULING-02](#api-scheduling-02) | 캘린더 연결 시도 | `POST /api/workspaces/:workspaceId/calendar-connection-attempts` | 신규 |
| [API-SCHEDULING-03](#api-scheduling-03) | 캘린더 연결 완료·취소 | `POST /api/workspaces/:workspaceId/calendar-connection-attempts/:attemptId/actions` | 신규 |
| [API-SCHEDULING-04](#api-scheduling-04) | 예약 유형 목록·상세 | `GET /api/workspaces/:workspaceId/event-types` | 신규 |
| [API-SCHEDULING-05](#api-scheduling-05) | 예약 유형 생성 | `POST /api/workspaces/:workspaceId/event-types` | 신규 |
| [API-SCHEDULING-06](#api-scheduling-06) | 예약 유형 전체 저장 | `PUT /api/workspaces/:workspaceId/event-types/:eventTypeId` | 신규 |
| [API-SCHEDULING-07](#api-scheduling-07) | 공개 예약 유형·슬롯 조회 | `GET /api/public/workspaces/:workspaceId/event-types/:eventTypeId/slots` | 신규 |
| [API-SCHEDULING-08](#api-scheduling-08) | 연결 캘린더 선택 저장 | `PATCH /api/workspaces/:workspaceId/calendar-connections/:connectionId/selection` | 신규 |

<a id="api-scheduling-01"></a>
## API-SCHEDULING-01 — 캘린더 연결·선택지 조회

- **연결 요구·관계:** [REQ-SCH-001](../../FUNCTIONAL_SPEC.md#fn-req-sch-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-001) · [REQ-SCH-002](../../FUNCTIONAL_SPEC.md#fn-req-sch-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-002)
- **호출 화면·소비자:** User Web — `/app/scheduling` Google 캘린더 연결·계정/캘린더 설정, Owner / 예약 유형 생성/편집, Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Scheduling application; calendar provider port. 캘린더 연결·선택지 조회; D11 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/calendar-connections` · N. 연결/유형 변경은 Owner이며 조회와 구분한다.
- **요청 DTO 후보 `SchedulingConnectionsRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SchedulingConnectionsResponse`:** 200 connections:{id,provider,maskedAccount,status,selectedCalendarId,calendars:{id,label}[]}[],activeAttempt?:{id,status,nextAction}. 연결은 여러 건일 수 있고 선택값은 연결별로 저장한다. 현행 newDraft는 반환 순서의 첫 연결과 그 selectedCalendarId를 기본값으로 사용한다. 특정 연결의 선택 변경은 API-SCHEDULING-08이며 기존 예약 유형의 저장값은 바뀌지 않는다.
- **처리·데이터 연결:** Scheduling 소유연결/캘린더만반환. 외부access/refresh token반환없음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 예약 유형 API 없음. 설정과 공개 슬롯까지만이며 예약 확정 객체/계약 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-scheduling-store.ts](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [유형/가용 시간 검증](<../../../../FE/user-web/src/features/scheduling/model/event-draft.ts>). event key `onehand.scheduling.connections.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-scheduling-02"></a>
## API-SCHEDULING-02 — 캘린더 연결 시도

- **연결 요구·관계:** [REQ-SCH-001](../../FUNCTIONAL_SPEC.md#fn-req-sch-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-001)
- **호출 화면·소비자:** User Web — `/app/scheduling` Google 캘린더 연결·계정/캘린더 설정, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Scheduling application; calendar provider port. 캘린더 연결 시도; D11 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/calendar-connection-attempts` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SchedulingConnectRequest`:** body provider:google,returnPath:허용내부경로. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SchedulingConnectResponse`:** 201 attemptId,status,nextAction/safeRedirect. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 연결의도→외부동의/콜백준비.
- **저장·rollback·이력:** E/H: 시도T→OAuth동의DB밖→연결/캘린더결과T. 취소는기존연결/유형보존. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SCHEDULING-02+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 진행시도,400 redirect,502/503. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재mock-connected를실제provider성공으로복사하지않음. 실제일정생성/예약확정범위없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-scheduling-store.ts](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>). event key `onehand.scheduling.connect.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-scheduling-03"></a>
## API-SCHEDULING-03 — 캘린더 연결 완료·취소

- **연결 요구·관계:** [REQ-SCH-001](../../FUNCTIONAL_SPEC.md#fn-req-sch-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-001)
- **호출 화면·소비자:** User Web — `/app/scheduling` Google 캘린더 연결·계정/캘린더 설정, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Scheduling application; calendar provider port. 캘린더 연결 완료·취소; D11 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/calendar-connection-attempts/:attemptId/actions` · O+해당시도. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SchedulingConnectionactionRequest`:** body action:complete/cancel,proof?:string(complete시검증된공급자증거). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SchedulingConnectionactionResponse`:** 200 connection/status,calendars[]. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 서버검증동의/상태→같은provider/account기존연결재사용, 캘린더소속저장.
- **저장·rollback·이력:** E/H: 공급자확인DB밖,연결/캘린더/의도T. cancel은해당시도만종료. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SCHEDULING-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 cancelled/expired/providerMismatch,502/503→현재연결조회. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. callback/path/signature/token보관방식은5단계. 가상계정선택값으로권한부여금지. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-scheduling-store.ts](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>). event key `onehand.scheduling.connectionAction.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-scheduling-04"></a>
## API-SCHEDULING-04 — 예약 유형 목록·상세

- **연결 요구·관계:** [REQ-SCH-002](../../FUNCTIONAL_SPEC.md#fn-req-sch-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-002) · [REQ-SCH-003](../../FUNCTIONAL_SPEC.md#fn-req-sch-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-003) · [REQ-SCH-004](../../FUNCTIONAL_SPEC.md#fn-req-sch-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-004) · [REQ-PRO-006](../../FUNCTIONAL_SPEC.md#fn-req-pro-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-006)
- **호출 화면·소비자:** User Web — 예약 유형 생성/편집, Owner / 유형의 가용 시간·고급 설정, Owner / 유형 브랜딩·공유, Owner / 제안 설정 읽기·규칙 유형 선택(변경만 Owner·미보관, Accepted 포함) 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Scheduling application; calendar provider port. 예약 유형 목록·상세; D11 중 연결 요구의 객체만 사용. 5-15 선택지 분기는 내부 저장 유형만 읽는다. 외부 캘린더·슬롯 조회를 호출하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/event-types` · N. 제안 자동화의 읽기 선택지에도 같은 범위를 적용한다.
- **요청 DTO 후보 `SchedulingEventsRequest`:** query eventTypeId?:id + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용. [5-15 협력](DOCUMENT_API.md#automation-wire)에만 query `view=proposal` 단독, 현재 W·N과 두 소속 헤더. eventTypeId·다른 query와 혼합 금지. 이 분기는 DOCUMENT-07 settings와 같은 App 인증·Origin·CORS·no-store·추적 규격을 쓰되 제안 ID나 제출·결과 헤더, body는 받지 않는다. 유형 열람 N과 문서 열람 N+J는 각자 검사한다.
- **응답 DTO 후보 `SchedulingEventsResponse`:** 200 EventTypeSummary[] 또는 EventTypeDetail:id,revision,connectionId,calendarId,name,slug,duration/durationUnit,meetingType,location,description,confirmationEmail,timezone,includedCalendars,weekly,advanced,branding(logo는 [AssetRef](ASSET_API.md#consumers) 또는 null). 영속 값과 브라우저 선택 날짜를 분리. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정. 제안용은 200 {items:{id:ID,name:string,path:string 또는 null,available:boolean}[]}만 현행 rows.push처럼 추가 순서(수정 시 유지, 동률에도 안정적인 순서)로 반환한다. 같은 W의 허용 유형 ID 중복 금지. 0개는 {items:[]}, 실패와 구분한다. available은 현재 유형 선택 가능 여부이며 실제 빈 시간·예약 성공을 뜻하지 않는다. true면 현재 같은 출처 `/book/{W}/{id}/{slug}`(각 segment 인코딩), false면 path=null로 표시한다. 캘린더·연결·브랜딩·비공개 정보 제외. event-draft의 이름은 trim 비공백·원문 UTF-16 160 이하, slug는 1~100자리 영소문자·숫자 묶음을 한 개의 하이픈으로 이은 값이다. 표시 순번이나 경로를 키로 쓰지 않는다. 제안용은 추가 검색·필터·페이지·전체 집계 없이 허용 목록만 읽는다.
- **처리·데이터 연결:** 유형·시간대·설정·브랜드의 저장본. 07과 별도 HTTP로 읽고, 09는 [공동 확정](../DB-SCHEMA/PROPOSAL.md#automation-tx) 중 Scheduling.RequireProposalEvent(ctx,W,M,eventTypeId)로 같은 W·현재 가용 ID를 잠금 확인한다. 5-24에서 부모 비부분 UNIQUE(id,W), 가용성 변경의 선행 잠금과 기존 참조 보존을 확인한다. 여기는 협력 경계만 작성했으며 04 상세는 미착수다. 유형 조회는 현재 세션·W·M과 허용 유형들의 표시·가용성 변경을 응답 직전 집합으로 재검사한다. 한 차례 다시 읽어도 경합하면 409다. 누적 규모·순서 근거와 변경자의 공통 행 잠금은 5-24에 인계한다. 가용 여부와 무관하게 반환 ID 중복이나 path 불일치는 정상 0건으로 처리하지 않는다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님. 제안용 오류는 C05의 VALIDATION_FAILED, AUTH_REQUIRED/SESSION_EXPIRED, FORBIDDEN/NOT_FOUND, REVISION_CONFLICT, RATE_LIMITED, READ_FAILED, INTERNAL_ERROR를 사용한다. 실패한 조회와 남은 응답의 방문·권한을 대조한다. 명령의 원 성공은 DOCUMENT-07로 확인한다. 유형명·path·ID·검색값은 진단에 남기지 않는다.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 예약 유형 API 없음. 설정과 공개 슬롯까지만이며 예약 확정 객체/계약 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-scheduling-store.ts](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [유형/가용 시간 검증](<../../../../FE/user-web/src/features/scheduling/model/event-draft.ts>) · [고급 시간/알림 검증](<../../../../FE/user-web/src/features/scheduling/model/event-settings.ts>) · [proposal-automation.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-automation.ts>) · [proposal-automation-settings](<../../../../FE/user-web/src/features/proposals/components/proposal-automation-settings.tsx>) · [use-proposal-automation](<../../../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts>). event key `onehand.scheduling.events.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments). 제안용 GET에는 succeeded(debug)·failed(경합 info, 인증·검증 warn, 장애 error)만 사용한다. 일반 재조회는 명령 재생이 아니다.

<a id="api-scheduling-05"></a>
## API-SCHEDULING-05 — 예약 유형 생성

- **연결 요구·관계:** [REQ-SCH-002](../../FUNCTIONAL_SPEC.md#fn-req-sch-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-002) · [REQ-SCH-003](../../FUNCTIONAL_SPEC.md#fn-req-sch-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-003) · [REQ-SCH-004](../../FUNCTIONAL_SPEC.md#fn-req-sch-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-004)
- **호출 화면·소비자:** User Web — 예약 유형 생성/편집, Owner / 유형의 가용 시간·고급 설정, Owner / 유형 브랜딩·공유, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Scheduling application; calendar provider port. 예약 유형 생성; D11 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/event-types` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SchedulingCreateRequest`:** body connectionId:id,calendarId:id,name:string1~160,slug:string1~100(소문자/숫자/단일hyphen),duration:decimal string,durationUnit:minutes/hours,meetingType:video/phone/in-person,location:string≤500,description:string≤4000,confirmationEmail:boolean,timezone:IANA 허용5종,includedCalendars:all/id[] (선택형1개이상),weekly:{day:int0~6,enabled:boolean,ranges:{id,start:wall-time,end:wall-time}[],excluded:동일구조[]}[] (정확히7요일),advanced:{horizonDays:정수문자열0~365,lead:decimal string,leadUnit:minutes/hours/days,before/after:{enabled:boolean,value:string(비활성 원값 보존; 활성 시 수치 검증),unit:동일3종},question:boolean,reminders:{id,value:decimal string,unit:동일3종}[] (≤5)},branding:{theme:지원7종,custom:{background:string,accent:string}(Custom Theme에서만 #HEX6 검증),logoAssetId:id|null,bonsai:boolean}. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SchedulingCreateResponse`:** 201 EventTypeDetail+publicPath+revision; API-SCHEDULING-04의 필드와 생성 당시 회사명 snapshot을 사용한다.
- **처리·데이터 연결:** 캘린더/포함 캘린더 소속·7요일/활성 가용·제외 구간 비겹침·24:00 종료를 검증한다. duration은 정수1~1440분, lead/reminder는0~525600분, 활성 before/after는0~1440분으로 계산하되 입력 단위와 비활성 buffer 초안값은 보존한다. video 외 장소 필수, slug 중복 허용. 사용자 지정 색은 Custom Theme에서 검증하고 로고5MB·reminder ID고유를 확인한다. 확인메일·추가질문·원본 브랜드 표시값은 저장만 하며 실제 예약/발송을 만들지 않는다.
- **저장·rollback·이력:** T: 유형+가용구간/고급설정/브랜드+revision/의도. 확인메일/리마인더는설정만, 외부일정/메일실행없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SCHEDULING-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 구간/캘린더/색/이미지5MB,409 연결 문맥 변경/같은 의도 다른 입력. 새 유형에는 기존 유형 revision 검사를 요구하지 않는다. 같은 캘린더 재선택은 초안을 유지한다. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 예약 유형 API 없음. 설정과 공개 슬롯까지만이며 예약 확정 객체/계약 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-scheduling-store.ts](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [유형/가용 시간 검증](<../../../../FE/user-web/src/features/scheduling/model/event-draft.ts>) · [고급 시간/알림 검증](<../../../../FE/user-web/src/features/scheduling/model/event-settings.ts>). event key `onehand.scheduling.create.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-scheduling-06"></a>
## API-SCHEDULING-06 — 예약 유형 전체 저장

- **연결 요구·관계:** [REQ-SCH-002](../../FUNCTIONAL_SPEC.md#fn-req-sch-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-002) · [REQ-SCH-003](../../FUNCTIONAL_SPEC.md#fn-req-sch-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-003) · [REQ-SCH-004](../../FUNCTIONAL_SPEC.md#fn-req-sch-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-004)
- **호출 화면·소비자:** User Web — 예약 유형 생성/편집, Owner / 유형의 가용 시간·고급 설정, Owner / 유형 브랜딩·공유, Owner 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Scheduling application; calendar provider port. 예약 유형 전체 저장; D11 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/event-types/:eventTypeId` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SchedulingSaveRequest`:** body expectedRevision:int, connectionId:id,calendarId:id,name:string1~160,slug:string1~100(소문자/숫자/단일hyphen),duration:decimal string,durationUnit:minutes/hours,meetingType:video/phone/in-person,location:string≤500,description:string≤4000,confirmationEmail:boolean,timezone:IANA 허용5종,includedCalendars:all/id[] (선택형1개이상),weekly:{day:int0~6,enabled:boolean,ranges:{id,start:wall-time,end:wall-time}[],excluded:동일구조[]}[] (정확히7요일),advanced:{horizonDays:정수문자열0~365,lead:decimal string,leadUnit:minutes/hours/days,before/after:{enabled:boolean,value:string(비활성 원값 보존; 활성 시 수치 검증),unit:동일3종},question:boolean,reminders:{id,value:decimal string,unit:동일3종}[] (≤5)},branding:{theme:지원7종,custom:{background:string,accent:string}(Custom Theme에서만 #HEX6 검증),logoAssetId:id|null,bonsai:boolean}. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SchedulingSaveResponse`:** 200 EventTypeDetail+publicPath+revision; 회사명 생성 snapshot을 편집 때 현재 회사명으로 소급 변경하지 않는다.
- **처리·데이터 연결:** 캘린더/포함 캘린더 소속·7요일/활성 가용·제외 구간 비겹침·24:00 종료를 검증한다. duration은 정수1~1440분, lead/reminder는0~525600분, 활성 before/after는0~1440분으로 계산하되 입력 단위와 비활성 buffer 초안값은 보존한다. video 외 장소 필수, slug 중복 허용. 사용자 지정 색은 Custom Theme에서 검증하고 로고5MB·reminder ID고유를 확인한다. 확인메일·추가질문·원본 브랜드 표시값은 저장만 하며 실제 예약/발송을 만들지 않는다.
- **저장·rollback·이력:** T: 유형+가용구간/고급설정/브랜드+revision/의도. 확인메일/리마인더는설정만, 외부일정/메일실행없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SCHEDULING-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 구간/캘린더/색/이미지5MB,409 revision. 같은캘린더재선택은초안유지. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 예약 유형 API 없음. 설정과 공개 슬롯까지만이며 예약 확정 객체/계약 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-scheduling-store.ts](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [유형/가용 시간 검증](<../../../../FE/user-web/src/features/scheduling/model/event-draft.ts>) · [고급 시간/알림 검증](<../../../../FE/user-web/src/features/scheduling/model/event-settings.ts>). event key `onehand.scheduling.save.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-scheduling-07"></a>
## API-SCHEDULING-07 — 공개 예약 유형·슬롯 조회

- **연결 요구·관계:** [REQ-SCH-005](../../FUNCTIONAL_SPEC.md#fn-req-sch-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-005)
- **호출 화면·소비자:** 공개/인증 경계 — 공개 `/book/:workspaceId/:eventTypeId/:slug?` 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Scheduling application; calendar provider port. 공개 예약 유형·슬롯 조회; D11 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/public/workspaces/:workspaceId/event-types/:eventTypeId/slots` · P. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SchedulingPublicRequest`:** query month:YYYY-MM,date?:date,timeZone?:허용IANA. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SchedulingPublicResponse`:** 200 publicEvent:{id,name,description,companyName,durationMinutes,meetingType,location,timezone:IANA,branding(logo는 [PublicAssetRef](ASSET_API.md#consumers) 또는 null),canonicalSlug},dates:date[],slots:{startAt:UTC ISO,endAt:UTC ISO,displayLocal}[]; 내부 연결계정/캘린더 목록 제외. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 저장유형의wall-time/zone/기간/버퍼/제외로계산. FEslug불일치는canonical로replace. 슬롯선택은브라우저상태.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 실제외부busy일정사용조건은provider후속확인. 예약확정/중복예약잠금/고객초대API신설없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-scheduling-store.ts](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [공개 주소 정규화](<../../../../FE/user-web/src/features/scheduling/hooks/use-public-booking.ts>). event key `onehand.scheduling.public.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-scheduling-08"></a>
## API-SCHEDULING-08 — 연결 캘린더 선택 저장

- **연결 요구·관계:** [REQ-SCH-001](../../FUNCTIONAL_SPEC.md#fn-req-sch-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-001)
- **호출 화면·소비자:** User Web 예약 설정에서 연결된 캘린더 선택. 새 예약 유형 초안 기본값에 사용하는 독립 저장이다.
- **담당·목적:** Scheduling application이 현재 작업공간의 검증된 connection과 calendar 선택을 저장한다. Calendar adapter와 다른 모듈 repository를 공유하지 않는다.
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/calendar-connections/:connectionId/selection` · O+해당 공간의 지정 연결. 그 연결에 속한 캘린더만 허용한다.
- **요청 DTO 후보 `CalendarSelectionRequest`:** path workspaceId/connectionId 필수, body calendarId:id. header Idempotency-Key 후보. 현재 FE의 selectCalendar(scope, connectionId, calendarId)와 같이 변경 대상을 고정하며 다른 연결의 선택에 적용하지 않는다. 현재 FE에 selection revision은 없으며 연결 교체·동시 선택 방지 토큰은5단계 기술 후보.
- **응답 DTO 후보 `CalendarSelectionResponse`:** 200 selectedCalendarId:id,connectionId:id. 현재 연결의 허용 선택을 반환하며 공급자 자격은 제외한다.
- **처리·데이터 연결:** 지정한 connectionId가 현재 공간에 있고 calendarId가 그 연결에 속하는지 검증→해당 연결의 selectedCalendarId만 저장. 같은 값 재선택은 값 변경 없이 반환한다. 다른 연결의 선택값과 기존 eventTypes의 calendarId/includedCalendars·설정은 보존한다. newDraft는 첫 연결의 저장된 선택값을 사용하며 두 번째 연결의 선택 변경을 전역 기본 연결 변경으로 해석하지 않는다.
- **저장·rollback·이력:** U: 선택값 단일 원자 갱신, 실패 시 이전 선택 유지. 독립 이력/중복 결과를 저장한다면 T로 함께 확정. 외부 호출/outbox 불필요. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** C06의 사용자+공간+선택 명령+connectionId+key. 같은 대상/입력의 동일 의도 결과를 복구하며 동일 의도의 다른 입력은409. 선택 시 실제 캘린더 일정 생성/동기화 없음.
- **오류·FE 복구:** 400 잘못된 캘린더,401/403,404/409 연결 제거·교체,503 저장/조회 실패. 저장 후 재조회 실패는 API-SCHEDULING-01 GET으로 복구하고 재연결을 시작하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 기존 초안의 단일 연결 경로를 연결 ID가 있는 후보로 정정했으며 구현된 HTTP의 변경은 아니다. selectCalendar의 저장을 FORM/예약 유형 Save와 묶지 않는다. 실제 연결 공급자·동시성 토큰/선택 경쟁 정책은5단계 검토.
- **근거·관측:** [예약 store](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [연결별 선택 UI](<../../../../FE/user-web/src/features/scheduling/components/scheduling-workspace.tsx>). event key `onehand.scheduling.selectCalendar.succeeded/failed/replayed`; C09 관측/C10 주석 기준 적용. [C10](COMMON.md#comments) 적용. requestId·안전한 결과 분류·민감정보 제거는 [C09](COMMON.md#observability)를 적용한다.
