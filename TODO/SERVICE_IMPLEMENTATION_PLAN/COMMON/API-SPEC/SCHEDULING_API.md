# SCHEDULING API

2026-12-28 KST · **draft · 5-23 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. [5-24 별도 검토·보완 완료](#event-wire). [5-24 검토 기록](../../EXECUTION_PLAN.md#stage5-24-review) · [5-23 검토 기록](../../EXECUTION_PLAN.md#stage5-23-review-20261228)

4단계 기록 · 2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Scheduling application; calendar provider port. 데이터 객체: [D11](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 현재 전용 예약 유형 API 없음. 설정과 공개 슬롯까지만이며 예약 확정 객체/계약 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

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

<a id="calendar-wire"></a>
## 5-23 · 캘린더 연결과 선택 전송 계약

2026-12-28 KST · **5-23 별도 검토·보완 완료** · draft. 01~03·08 신규 HTTP, [D11](../DB-SCHEMA/SCHEDULING.md#calendar-source). 아래 [04~07](#event-wire)은 5-24 소유의 별도 draft다. 위 표의 경로와 [공통 계약 C01~C14](COMMON.md#architecture)를 적용한다. [현재 BE](../../EXISTING_BACKEND.md#calendar-baseline)에 등록된 Scheduling controller는 없다.

User Web page → Scheduling feature hook → mode별 adapter → User 공통 client → Scheduling presentation → CalendarQueries/BeginConnection/FinishConnection/SelectCalendar application → [Auth.CurrentSession](../DB-SCHEMA/AUTH.md#payment-session)·[Workspace.RequireAccess](../DB-SCHEMA/WORKSPACE_TEAM.md#access)와 Scheduling 자체 port 순서다. Nest module에서 추상 port를 주입하고 요청/응답 mapper는 allowlist만 사용한다. domain은 Nest와 무관한 선택·전이 불변식, infra는 Prisma·잠금·외부 서비스 구현이다. controller의 직접 저장, application/domain의 Prisma·HTTP·SDK·구체 logger/설정 의존, 타 모듈 repository 공유·역방향 명령은 금지한다. 동일 T의 port에는 동일 TransactionContext를 전달한다. 공개 협력은 [5-24 인계](../DB-SCHEMA/SCHEDULING.md#calendar-port)에 한정한다.

### 접근과 공통 DTO

| 현재 주체 | 01 status / 예약 영역 | 01 관리·선택지, 02·03·08, 결과 |
| --- | --- | --- |
| 활성 비초대 Owner | N. 최초 안내/연결 유무 | N+O. W 안의 유효한 모든 공간 위임에 대해 최소 표시와 설정 변경, 추가 연결 가능. 03의 신규 실행·재개는 시작한 M/A와 원 로그인 세대까지 일치. result는 키의 동일 M/A와 현재 O |
| 확인된 비초대 일반 소속 | N. 예약 목록과 연결 유무까지 | 관리·계정·선택지·시도·결과·변경 금지. 현재 목의 읽기 전용 설정 모달은 live에서 계정 목록 없이 연결 유무만 표시한다 |
| Partner·Collaborator | 초대 소속은 J 범위와 무관하게 N 불가 | 프로젝트 전체·직접 참여로 우회 불가 |
| 미가입·대기·만료·회수·정지·ADMIN·익명 | 거절. 플랫폼 권한으로 App 소속을 대체할 수 없다 | 별도의 유효 App 소속으로만 재판정한다. 공개 방문은 07의 제한 투영만 사용 |
| 검증·대사 처리자 | 사용자 HTTP/조회권 없음 | [원 시도에 한정한 내부 처리](../DB-SCHEMA/SCHEDULING.md#calendar-provider). 사용자 권한 없이 성공 확정·새 동의·다른 연결 변경 불가 |

[NAV](NAV_API.md#work-rights)의 기대 문맥을 사용하되 각 요청에서 App 계정/기기·세션 → JOINED 소속과 업무 역할 → W·부모·각 ID → 업무 상태 순이다. 예상 M.revision은 W.accessRevision과 별개다. 현재 활성 소속의 기대 판본 불일치는 모든 요청에서 409 REVISION_CONFLICT로 문맥을 갱신한다. 과거 적용 결과는 최신 소속 헤더로 확인한다. 사람 Actor가 누락·복수이면 행위자·본인 시도가 필요한 관리·선택지/명령/결과를 차단한다. 계정 정지·로그아웃·회수는 먼저 확정된 쪽으로 직렬화한다. 재가입은 다른 M이다. 로그인 Google·회사 담당자·외부 계정·입력 주소는 업무 인가 근거가 없다.

| 위치 | 필드·타입 | 필수성과 검증 |
| --- | --- | --- |
| path | workspaceId:ID, 03에만 attemptId:ID, 08에만 connectionId:ID | 해당 경로 모두 필수. ID는 하이픈 포함 소문자 UUID. W·하위 실제 귀속 재검사 |
| header | Authorization: Bearer App access, X-Workspace-Membership:ID, X-Membership-Revision:십진 R | 각각 하나 필수. 현재 발급 세대 조회. query/body/쿠키 대체 금지 |
| header | Idempotency-Key:UUID v4 / X-Calendar-Result:UUID v4 | 02·03·08은 전자 필수, 01 result만 후자에 원 키 필수. 서로 혼합·타 목적·중복·쉼표 결합 금지 |
| header | X-Request-Id?:string, Content-Type:application/json | 추적 ID만 선택. C09의 신뢰 경계 UUID만 이어 받고 나머지는 서버가 새 UUID 발급. 제출 키·결과 키와 같은 값은 추적에 재사용하지 않는다. Content-Type은 JSON 쓰기에 필수 |
| query/body | 01만 아래 query, Body: 없음. 변경은 query 없음·JSON 객체 하나 | 01 필터 외 업무 query 금지. body와 query의 위치 교환 불가 |
| cookie / 응답 | 요청 credentials omit. 응답은 명시한 JSON, no-store, X-Request-Id | 모든 분기 쿠키 발급·교체 없음. refresh·제한 자격은 [Auth 전용 경계](AUTH_API.md#transport). 추적 헤더만 유실돼도 재명령 금지 |

표에서 참은 boolean 타입, ?만 누락, null 명시값만 nullable. R은 0..2147483647 정수, 양수는 1 이상, 시각은 UTC ISO 밀리초 Z. 원시 십진은 0 또는 0으로 시작하지 않는 양수, JSON의 부호·지수·소수·인용 숫자 금지. boolean은 true/false 자체, false와 누락은 다르다. 요청의 배열·객체 추가 키·공란·공백 보정·NUL·고립 surrogate·잘못된 인코딩·금지 조합·중복은 400. 파싱 전에 원시 JSON 중복 키(escape 동치 포함)·위험한 prototype 키·query 디코드 뒤 중복·병합 전 단일 헤더를 검사한다. 미정의 파라미터를 자동 제거하거나 truthy 변환하지 않는다.

요청·응답은 TLS, 상태와 표시명은 no-store로 CDN·서비스 워커와 분석 대상에서 제외한다. 허용 Origin과 App bearer를 함께 검사하고 자동 전송 쿠키 기반 권한을 받지 않는다. 현재 RequestIdMiddleware → AuthGuard/resolver → 전역 ValidationPipe(transform·whitelist·forbidNonWhitelisted)와 ParseUUIDPipe → controller를 재사용 후보로 한다. raw 검사·필드 DTO·빈 query/body의 EmptyRequestPipe와 실제 무본문 검사, [에러 매핑](#calendar-errors)이 추가 필요하다. middleware/guard 거절 뒤 업무 처리는 없다. User Web 허용 Origin 정확 일치, Origin 없는 GET은 동일 출처 근거 필요, 브라우저 쓰기는 Origin 필수다. OPTIONS는 경로별 GET/POST/PATCH와 위 필요 헤더만 허용하고 인증·명령 실행 없음. Vary: Origin, 응답 Access-Control-Expose-Headers에 X-Request-Id, 인증용 cookie를 이 경로에 쓰지 않는다. 프록시 전달과 마스킹을 함께 검증한다.

- 허용 목록 밖 Origin·null Origin은 403 AUTH_ORIGIN_DENIED, 허용하지 않은 preflight는 업무 guard 앞에서 중단한다. Origin이 없는 동일 출처 GET은 검증된 호스트와 브라우저 same-origin 근거가 있는 경로로만 허용한다. 신뢰 프록시부터 헤더 중복을 차단하고 요청 ID 반사 전에 키와의 중복·안전 문자까지 검사한다. 현재 middleware의 trim·길이 검사만으로는 부족하다. 쓰기의 빈 query와 GET의 빈 body는 unknown·EmptyRequestPipe와 raw 길이로 확인하고, GET의 금지 본문은 빈 JSON 객체도 거절한다.
- W/M/A 누락·중복 중 서버의 사람 매핑 손상은 해당 읽기 503 READ_FAILED, 확정 전 쓰기 503 WRITE_FAILED로 차단하고 로그에는 원인 분류만 남긴다. 사용자의 소속 부재·회수·역할 부족은 403, 다른 공간/부모나 타인의 시도는 404다. 409 소속 판 충돌은 NAV부터 다시 읽는다. 401은 공통 client의 같은 로그인 세대 단일 refresh 경로만 쓰고, 재인증 뒤에는 현재 헤더로 원 결과부터 조회한다. 이전 세대의 입력을 새 세대로 자동 재발행하지 않는다.

- 전송이 끊겨 status 자체를 받지 못할 수 있다. 브라우저 차단·프록시 오류·HTML 오류·빈 2xx·필수 값 없는 DTO를 성공이나 확정 실패로 캐시하지 않는다. JSON 본문/헤더의 전송 상한은 최초 파서·게이트웨이에서 정상 DTO(최대 R, ID, escape 포함)가 수용되는지 확인한 뒤 정한다. 400·413·415는 새 입력의 처리 전 거절이며 이미 보낸 키의 미적용 증명이 아니다. 404는 info, 형식·권한·경합·제한은 warn, 5xx와 검증된 상충은 error다.

<a id="api-scheduling-01"></a>
## API-SCHEDULING-01 — 캘린더 연결·선택지 조회

- **연결 요구·관계:** [REQ-SCH-001](../../FUNCTIONAL_SPEC.md#fn-req-sch-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-001) · [REQ-SCH-002](../../FUNCTIONAL_SPEC.md#fn-req-sch-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-002) · [REQ-SCH-003](../../FUNCTIONAL_SPEC.md#fn-req-sch-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-003)
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/calendar-connections` · N은 status만, 나머지는 N+O와 아래 범위. CalendarQueries의 R, [최신 인가 잠금 T](../DB-SCHEMA/SCHEDULING.md#calendar-locks)만 사용. GET은 설정·이력·판본·기한 변경, 외부 목록 확인·token 갱신·첫 선택·업무 재실행·outbox가 없다.

| CalendarReadRequest.query | 추가 허용 입력 | 직접 소비와 200 DTO |
| --- | --- | --- |
| view=status | 없음 | 예약 진입·복귀 및 비Owner 표시. CalendarStatus {view,connected:참}만. C 존재 여부이며 현재 외부 권한 보장이 아니다 |
| view=manage | page?, pageSize? | Owner의 connect·calendars 및 시도 복구. CalendarManagement {view,page,pageSize,total,items:Managed[],generation:R,activeAttempt:Attempt 또는 null,lastAttempt:Attempt 또는 null} |
| view=choices | connectionId?:ID, page?, pageSize? | 신규/편집과 Availability가 같은 선택지를 구독한다. ID 없으면 CalendarGroups {view,page,pageSize,total,items:Group[],first:Default 또는 null}. ID 있으면 CalendarChoices {view,connectionId,catalogRevision:R,usableUntil:시각,page,pageSize,total,items:Option[]} |
| view=result | query 추가 없음, X-Calendar-Result | 최초 키만 아는 본인의 02·03·08 확인. CalendarResult는 아래 합집합. 시도·연결 ID로 키를 조회하지 않는다 |

view는 필수 단일 enum. status/result는 페이지 금지. 검색·임의 정렬·집계·내보내기 없음. 페이지는 양의 십진 R, 기본 page=1, pageSize=50·최대 100(전송 단위 제안), 범위 밖은 200 items=[], total은 페이지 전 허용 집합 전체 수(R, 초과 시 503 후 규격 확장). offset은 bigint 계산. W 내 C.ordinal·id 오름차순, I는 해당 C의 id 오름차순이다. [C04](COMMON.md#lists)에 따라 count·페이지·전체 첫 행·현재 선택은 같은 시점에서 읽는다. 목 배열 순서는 C에서 보존한다. 응답에 검색어나 외부 페이지 키가 없다.

01 DTO의 view는 요청한 리터럴과 정확히 일치한다. page·pageSize는 적용한 양수, total은 R, 배열에는 null 원소가 없다. 정상 0건에는 빈 배열, 시도만 있으면 해당 M의 manage에만 시도가 남는다. 관리 화면은 **connected·ready·신규 시작 가능 여부**를 따로 판단한다. 관리 진입과 진행 중 시도 확인은 첫 연결이 없어도 가능하다. 비Owner는 status 이후 계정 설정 URL로도 추가 정보를 요청하지 않는다. 권한 미확인·손상은 미연결 안내로 대체하지 않는다.

| 200 필드 | 타입·출처·사용 |
| --- | --- |
| connected | C가 1건 이상이면 true. T만 있으면 false다. 손상/조회 실패는 오류로 구분한다 |
| Group | {id:ID,provider:"google",maskedAccount:string,status,selectedCalendarId:ID,catalogRevision:R,usableUntil:시각 또는 null}. C.id와 순번 기반 별칭, 상태, 가용성 관찰 판. 현재 선택은 비가용·페이지 밖에도 내부 ID 유지. 원격 계정·표시 주소나 이름 조회권은 주지 않는다 |
| Managed | Group + {revision:R,choiceOrder:R}. C 선택 판과 동일 M·C의 마지막 적용 순번(처음 0) |
| status | expired(관찰 기한 도달), revoked(권한 회수), hold(신뢰·위임 보류), unavailable(관찰 실패), empty(적격 대상 없음), selectionRequired(기존 선택 비가용), ready. 우선순위 hold → revoked → expired → unavailable → empty → selectionRequired → ready. 연결자 의존 위임에서 원 승인자의 자격·차단 순번 불일치도 hold. 원격 실시간 판정 아님 |
| Default | {connectionId:ID,calendarId:ID}는 **전체 첫 C**가 ready일 때만. 그 외 null, 첫 페이지로 이유를 확인. 과거 유형 초기화에 쓰지 않는다 |
| Option | {id:ID,label:string,target:참,busy:참}. I의 내부 ID와 안전한 일반 텍스트 표시다. eligibility BOTH=(true,true), TARGET=(true,false), BUSY=(false,true)로 매핑한다. BLOCKED는 둘 다 false, 같은 이름은 ID로 구분하고 필요하면 화면에 안정된 순서의 구분 번호를 붙인다. 이름을 HTML로 실행하지 않는다. 접근 상실 시 기존 항목 이름을 대체 표시한다 |
| generation | 현재 W/M의 가장 높은 시작 세대. 최초 0. 최근 종료 후에도 감소하지 않는다 |
| Attempt | {id:ID,version:R,state,deadline:시각,nextAction,canCancel:참,externalPending:참}. state는 [T 9상태](../DB-SCHEMA/SCHEDULING.md#calendar-states) 그대로. activeAttempt는 같은 M/A의 미종결 하나, lastAttempt는 같은 M/A의 최대 세대 종결 한 건, 각각 없으면 null. 다른 Owner 시도·계정·증거 미노출 |
| nextAction | 원 세대·유효 경로·해당 기한이 모두 유효한 WAITING은 consent, READY는 complete. deadline 필드는 READY에서만 approvalUntil, 나머지는 원 시도 deadline이다. 기한 뒤 종결을 약속하지 않는다. 경로 장애는 wait다. EXCHANGING·HOLD·STOPPING 및 재로그인/만료 후 정리 대기는 wait, 종결은 none. externalPending=true는 EXCHANGING·HOLD·STOPPING만. canCancel은 원 O·원 실행 세대·현재 기한을 만족하는 WAITING/EXCHANGING/READY/HOLD에서만 true다. 경로 장애 중에도 내부 중단 가능하며 03에서 재검사한다. externalPending=false도 외부 무효과의 증명이 아니다. 다른 로그인 세대에서는 같은 소속이라도 진행하지 않고 기다린다. 실제 세션·기한 확인 장애는 정상 대기로 위장하지 않는다 |

기본 목록과 관리 정보의 합본은 N에게 인증 진행을 노출한다. 관리와 유형은 선택 순번/시도, 첫 연결과 페이지가 달라 구분한다. 읽기 URI 안에서 목적을 고정하면 결과 확인·세부 달력 페이징까지 가능하며 별도 공급자 조회 HTTP는 필요 없다. 최근 관찰이 만료·보류된 계정은 choices의 그룹에서 최소 식별·판·상태만 확인하고 ID 지정 목록은 409로 막는다. ready/selectionRequired만 세부 선택 가능하다. 관리창도 해당 행을 열 때 이 목록을 사용한다. 관리자의 선택과 각 유형의 저장 ID를 **모든 페이지의 동일 catalogRevision**에서 찾아 표시한다. 임의 첫 항목 대체 금지. 현재 선택은 정확히 한 건을 찾고, 누락·중복/판본 변경 시 다시 모은다. 관찰 ID가 맞지 않거나 이전 성공 결과의 순번보다 작은 응답은 버린다. 반복 실패는 해당 연결만 차단하고 오류를 안내한다. C는 append 순서이며 열어 둔 편집기에서 새 연결을 자동 선택하지 않는다. 대량이면 페이지 단위로 순차 요청하고 완료 전 영향을 받는 제어를 막는다. 새 관찰과 응답 간 stale 여부는 쓰기에서 재검사한다.

- C 그룹에는 항상 표의 최소 필드를 쓰고 비가용 사유와 순번 별칭만 표시한다. I 페이지는 같은 C의 보존된 I 전부를 세며 BLOCKED는 무해한 대체 표기·선택 불가다. 세부 요청이 불허되면 과거 이름/목록을 숨긴다. ready는 현재 선택이 target인 경우, selectionRequired는 다른 target은 남아 있으나 현재 선택이 target이 아닌 경우다. BUSY만 남으면 empty다. 08은 두 허용 상태에서 target=true인 항목만 받는다. target만 가능해도 가용 검사까지 보장하지 않는다.
- **한 번의 화면 관찰**. 신규는 첫 페이지에서 ordinal 1의 Group과 first가 일치할 때 한 번 복사한다. 뒤 페이지의 first는 대조용이다. 개별 목록은 같은 C·catalogRevision·usableUntil·total, ID 중복 없음과 누락 없는 끝까지 확인한다. 첫 행 부재·순번 공백·itemCount 불일치는 손상이다. 유효한 첫 C가 없으면 새 초안 자동 생성 없이 원인과 설정/재확인 경로를 보여준다. 이미 연 유형은 저장 참조를 대체하지 않는다. 페이지 경계의 새 C 추가는 다음 조회에서 반영하고, C 목록 total이나 첫 대상이 달라지면 신규 복사 전 첫 페이지부터 다시 확인한다. 여러 GET에 걸친 하나의 DB snapshot을 약속하지 않는다.

- **표시 기한**. Group의 usableUntil은 ready·selectionRequired에서만 C.validUntil이고 나머지는 null이다. 허용한 CalendarChoices는 같은 상한을 돌려준다. 공급자 token 기한이나 이용 보증이 아니다. 응답 지연·기한 도달·화면 복귀·시계 이상 시 신선한 01 전까지 이름과 선택 제어를 가린다. 페이지를 모으는 중 만료되어도 동일하다. 화면 타이머는 조기 무효화에만 쓰며 서버는 매 조회·확정 직전에 현재 권한과 DB 시각을 다시 검사한다. 이미 내려간 표시를 소급 회수할 수 없다.
- 08의 제출 묶음은 먼저 받은 Managed의 C·현재 선택·판 3개와 **동일 catalogRevision·usableUntil**의 Option이다. 새로운 관리 판을 예전 옵션에 붙이지 않는다. 다른 요청이 먼저 확정되어도 기존 키의 조회와 재개에는 원 입력을 유지한다. 판이나 순번이 역행한 응답, 늦은 페이지, 승인 범위 밖의 이전 표시는 폐기한다.

예시는 같은 W·M에서 첫 연결을 진행한 독립 시점들이다. 공통 헤더는 위 표를 적용한다. `?view=status`와 최초 `?view=manage`.

```json
{"view":"status","connected":false}
```

```json
{"view":"manage","page":1,"pageSize":50,"total":0,"items":[],"generation":0,"activeAttempt":null,"lastAttempt":null}
```

02 직후 `?view=manage`. 같은 W의 다른 Owner에게는 자기 generation과 자기 시도만 보인다.

```json
{"view":"manage","page":1,"pageSize":50,"total":0,"items":[],"generation":1,"activeAttempt":{"id":"51000000-0000-4000-8000-000000000001","version":0,"state":"WAITING","deadline":"2026-12-28T02:30:00.000Z","nextAction":"consent","canCancel":true,"externalPending":false},"lastAttempt":null}
```

03 완료 후 `?view=manage`, `?view=choices` 및 `?view=choices&connectionId=52000000-0000-4000-8000-000000000001`. 기한은 계산 예시로만 쓴다.

```json
{"view":"manage","page":1,"pageSize":50,"total":1,"items":[{"id":"52000000-0000-4000-8000-000000000001","provider":"google","maskedAccount":"Google 1","status":"ready","selectedCalendarId":"53000000-0000-4000-8000-000000000001","catalogRevision":0,"usableUntil":"2026-12-28T03:00:00.000Z","revision":0,"choiceOrder":0}],"generation":1,"activeAttempt":null,"lastAttempt":{"id":"51000000-0000-4000-8000-000000000001","version":3,"state":"COMPLETED","deadline":"2026-12-28T02:30:00.000Z","nextAction":"none","canCancel":false,"externalPending":false}}
```

```json
{"view":"choices","page":1,"pageSize":50,"total":1,"items":[{"id":"52000000-0000-4000-8000-000000000001","provider":"google","maskedAccount":"Google 1","status":"ready","selectedCalendarId":"53000000-0000-4000-8000-000000000001","catalogRevision":0,"usableUntil":"2026-12-28T03:00:00.000Z"}],"first":{"connectionId":"52000000-0000-4000-8000-000000000001","calendarId":"53000000-0000-4000-8000-000000000001"}}
```

```json
{"view":"choices","connectionId":"52000000-0000-4000-8000-000000000001","catalogRevision":0,"usableUntil":"2026-12-28T03:00:00.000Z","page":1,"pageSize":50,"total":2,"items":[{"id":"53000000-0000-4000-8000-000000000001","label":"기본","target":true,"busy":true},{"id":"53000000-0000-4000-8000-000000000002","label":"Work","target":true,"busy":true}]}
```


<a id="calendar-result"></a>
### 01 result · 변경과 확인의 구분

`?view=result`, 예시 헤더 `X-Calendar-Result: 54000000-0000-4000-8000-000000000001`. [K 잠금과 판정](../DB-SCHEMA/SCHEDULING.md#calendar-command) 뒤 아래 필드만 반환한다. 공통 view="result", status 문자열. 원 명령의 HTTP 성공과 외부 효과·현재 상태를 섞지 않는다.

| status / 추가 필수 필드 | 원천과 다음 행동 |
| --- | --- |
| unobserved / 없음 | 현재 M에 관찰된 K 없음. 미접수 확증 아님. 같은 입력·키만 재확인하거나 최신 세대·순번을 다시 읽고 명시적으로 판단한다 |
| bound / operation, canResume:참 | 실행 기한·현재 원 세대·상태·판본과 명령별 실행 조건이 모두 맞아야 true. 활성 경로는 BEGIN·COMPLETE에서만 요구한다. 실제 입력과 키 보유 여부는 FE가 따로 확인한다. 진행 중이면 조회 대기, 자동 제출 없음 |
| closed / operation | 미적용 종료 또는 executeUntil 도달. 실행 불가, 최신 상태 확인. 과거 원격 효과가 없다는 의미도 아니다 |
| applied / operation, httpStatus, result | BEGIN/COMPLETE/CANCEL/SELECT, 최초 201/200/202와 해당 성공 DTO 그대로. CANCEL의 202일 때만 아래 currentState 추가 필수. 01 자체는 200. 당시 명령 성공 뒤 다시 목록이 바뀌어도 유지 |

`replayUntil` 이상 또는 최소화 이후 410 RESULT_EXPIRED. 현재 O·원 M/A가 맞아야 결과를 확인할 수 있다. 새 로그인은 읽기만 가능하고 과거 BOUND 진전 금지다. 재가입은 다른 M의 원장에 접근할 수 없다. 조회 대상/검증판 유실이 의심되면 503 RESULT_UNKNOWN, 임의 unobserved 금지. 02 이전·결합·적용·별도 미적용 사례다.

```json
{"view":"result","status":"unobserved"}
```

```json
{"view":"result","status":"bound","operation":"BEGIN","canResume":true}
```

```json
{"view":"result","status":"applied","operation":"BEGIN","httpStatus":201,"result":{"attemptId":"51000000-0000-4000-8000-000000000001","generation":1,"version":0,"state":"WAITING","nextAction":"consent"}}
```

```json
{"view":"result","status":"closed","operation":"SELECT"}
```

**202의 현재 확인**. 같은 W/M/A의 CANCEL이 202로 적용됐을 때만 원 T를 같은 조회에서 확인해 `currentState:"STOPPING"|"CANCELLED"`를 최상위에 반환한다. 중단 사유 CANCEL이 고정되므로 다른 종결값은 손상이다. 새 시도가 lastAttempt를 바꾼 뒤에도 원 K의 attemptId만 사용한다. 다음 예시는 아래 세 번째 T를 중단한 **별도 키**의 두 시점이다. 원 T 불일치·유실은 503 RESULT_UNKNOWN이며, 원 결과의 기한 뒤에는 410이다.

```json
{"view":"result","status":"applied","operation":"CANCEL","httpStatus":202,"result":{"attemptId":"51000000-0000-4000-8000-000000000003","version":2,"state":"STOPPING"},"currentState":"STOPPING"}
```

```json
{"view":"result","status":"applied","operation":"CANCEL","httpStatus":202,"result":{"attemptId":"51000000-0000-4000-8000-000000000003","version":2,"state":"STOPPING"},"currentState":"CANCELLED"}
```

`canResume`은 [명령 전제](../DB-SCHEMA/SCHEDULING.md#calendar-command)를 현재 DB에서 재판정한 값이다. true여도 외부 목록 성공·호출 허가·독점권을 보장하지 않는다. 조회가 실행을 재개하지 않는다. false와 미확인 오류를 구분한다. 원 전제 상실이 확정되면 실행 금지, 일시 장애는 원 키로만 재조회한다. 기한이 지난 BOUND의 closed는 읽기 투영이며 후속 마감이 기록한다. 처리 중 다른 실행이 확인되면 변경 요청은 409 OPERATION_PENDING이고 result는 잠금 뒤 관측한 분기만 반환한다.

<a id="api-scheduling-02"></a>
## API-SCHEDULING-02 — 캘린더 연결 시도

- **연결 요구·관계:** [REQ-SCH-001](../../FUNCTIONAL_SPEC.md#fn-req-sch-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-001)
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/calendar-connection-attempts` · N+O. 최초/추가 연결 모달에서 유효한 최초 동의를 제출한다. BeginConnection이 조정한다. T이며 외부 후속은 E/H 조건부다.

| DTO·위치 | 필드·타입 | 규칙·사용 |
| --- | --- | --- |
| CalendarBeginRequest.body | provider:"google", consent:true | 정확한 문자열과 boolean true 필수. 다른 경로·false·0·"true"·누락 거절. 외부 승인 증명이 아니다 |
| 같은 body | expectedGeneration:R | manage의 현재 M 시작 세대. 첫 시도 0. 브라우저 attemptId·계정/메일·returnPath·외부 URL 금지 |
| CalendarBeginResult 201 | attemptId:ID, generation:양수, version:0, state:"WAITING", nextAction:"consent" | 서버 T ID와 세대, 시작 시점 상태. 현재 진행은 manage에서 재확인한다 |

`Idempotency-Key`는 위 result의 예시 키다.

```json
{"provider":"google","consent":true,"expectedGeneration":0}
```

```json
{"attemptId":"51000000-0000-4000-8000-000000000001","generation":1,"version":0,"state":"WAITING","nextAction":"consent"}
```

1. 현재 O와 요청 키를 검사해 기존 결과를 우선 판정한다. 새 실행만 시작 조건과 허용 경로 준비를 확인하고 K에 최초 의도와 서버 경로를 결합한다. 외부 증거·계정 선택권이 준비되지 않은 live 환경은 503 EXTERNAL_UNAVAILABLE, 가짜 완료 금지다. 잘못된 provider는 입력 오류다.
2. T2에서 [START 잠금](../DB-SCHEMA/SCHEDULING.md#calendar-locks)과 현재 역할·세대 재검사 뒤 미종결이면 409 ATTEMPT_ACTIVE, 낡은 세대는 409 REVISION_CONFLICT. T·최초 결과·이력을 함께 확정한다. 기존 연결과 신규 유형은 건드리지 않는다.
3. 201 소실은 ID 없이 result → manage 순이다. 동일 키의 과거 성공을 재생해도 중복 이동·동의 화면을 강제하지 않는다. 모달을 다시 열면 본인 시도를 먼저 확인한다. 동의를 제출하지 않은 창 종료는 서버 취소가 필요 없다.

<a id="calendar-return"></a>
### 공급자 이동과 복귀의 한계

현재 4개 API는 **내부 시작·이미 검증된 승인에 대한 완료/취소·선택·회복**을 담당한다. 02 응답의 safeRedirect와 03의 임의 proof는 윤곽에서 제외한다. 고정 복귀 목적은 서버가 정한 내부 `/app/scheduling?scheduleView=connect`이며 임의 next/returnPath·외부 URL·기존 hash/state를 공급자에게 넘기지 않는다. `nextAction=consent`만으로 브라우저가 외부 주소를 조립할 수 없다. 실제 동의 화면 이동·callback 전달은 Q-027 전 차단된다. 현재 네 API를 완전한 OAuth 계약으로 보지 않는다.

**조건부 인계**. 경로의 설정과 검증 책임은 Scheduling의 공급자 adapter에 둔다. 사용자에게는 현재 승인 경로가 열리고 해당 시도의 consent가 허용된 경우만 이동 동작을 노출한다. 아래 경계가 비어 있는 동안 02 신규는 503, 이미 있는 연결의 권한 제한·원 결과 확인·안전 중단은 별도로 판단한다. 확인되지 않은 공급자 URL·인증 방식을 01의 읽기나 02 재생에 추가하지 않는다.

| 필요한 경우 | 선행 사실 → 제한된 처리 → 전달·실패 |
| --- | --- |
| 브라우저 이동형 | 현재 원 O·T.id·version·WAITING·잔여 기한 → 서버의 전용 시작 처리에서 원 경로와 일회 복귀 문맥을 확정 → 등록 목적지로만 이동. 브라우저는 임의 URL·권한·외부 계정을 선택값으로 제출하지 않는다. 이전 이동이 살아 있다면 교체/동시 동의 격리가 입증되기 전 중복 이동 차단 |
| 서버 복귀형 | 등록된 진입에서 발급자·경로·일회 상관값과 T·로그인 세대 대조 → 직접 검증 또는 1회 교환 허가 → 업무 URL로 정제 복귀 → 현재 세션의 manage로 원 T를 재확인한다. App bearer를 외부에 넘기지 않는다. 원 로그인 확인 수단이 없으면 진행 금지, 이미 발생한 효과만 수습한다 |
| 서버 통지·조회형 | 인증한 서비스 주체와 원 시도·사건·작업을 묶어 E를 수용한다. UI 요청으로 대체 불가. 늦은 결과도 동일하게 검증하며 T·현재 승인·중단 사유를 점검한 뒤 기록한다. 사용자 명령을 대신 실행하지 않는다 |

현재 FE는 외부 이동 없이 store에서 끝난다. 이동·복귀가 필요한 방식은 이 네 HTTP만으로 완결되지 않는다. 채택할 전송이 정해지면 필요한 제한 진입의 method/path·자격·중복·로그와 02 이후 이동 동작, 추가 ID/소유/쌍까지 먼저 정해야 한다. 신규 기능처럼 주소를 예약하거나 로그인용 callback에 합치지 않는다.

- 승인 경로가 외부 이동을 요구하면 서버가 scope·routeVersion에 고정한 https 목적지와 등록된 redirect URI만 허용한다. 일회용 이동 정보는 원 명령 재생에 넣지 않는다. 서버 복귀가 필요하면 Scheduling 소유의 별도 제한 진입(검증 후 깨끗한 내부 경로로 복귀)이 필요하다. 공급자 비동기 통지가 필수일 때만 검증 전용 webhook을 검토한다. 현재 근거로 주소·서명·scope·수명·추가 API를 확정하지 않는다. 실제 방식 결정 시 HTTP·자격·정역 대응·04~07 영향까지 다시 배정한다.
- OAuth code 방식이면 서버가 비추측 state를 목적·W/M/A·세션/세대·T·경로·만료에 묶어 1회 비교/소모한다. 해당 프로토콜의 PKCE가 필요하면 verifier는 서버 제한 저장, challenge와 원 요청을 결합한다. 서버만 code를 교환하고 발급자·앱·환경·실제 승인 범위·외부 주체를 검증한다. 로그인용 proof, 브라우저의 완료 주장, URL의 accountId나 전자우편을 신뢰하지 않는다. 원 account를 미리 지정하는 방식은 현재 미지원이다. 허용된 외부 동의에서 처음 확인한 주체와 이후 목록·위임의 주체가 일치해야 한다.
- 복귀 원문은 UI URL·query key·일반 캐시·분석·로그에 전달하지 않는다. 외부 규격상 일시적으로 code/state가 전달되는 서버 경로는 no-store/no-referrer, 프록시부터 query 제거·제3자 자원 차단·즉시 정제, 한 번 사용 후 폐기가 선행 조건이다. code·verifier·access/refresh token·client secret은 전용 서버 비밀 경계만 사용한다. 인증되지 않은 알림으로 보류나 권한 회수를 유발하지 않는다.
- 중복·역순·지연·타 T/W·취소 후 복귀는 서버의 원 시도·증거 일치·상태와 [E의 일회 판정](../DB-SCHEMA/SCHEDULING.md#calendar-evidence)을 따른다. 유효한 늦은 결과도 현재 O를 대신하지 않는다. 전달·회전·폐기 보증이 부족한 경우 해당 경로를 열지 않는다.

<a id="api-scheduling-03"></a>
## API-SCHEDULING-03 — 캘린더 연결 완료·취소

- **연결 요구·관계:** [REQ-SCH-001](../../FUNCTIONAL_SPEC.md#fn-req-sch-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-001)
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/calendar-connection-attempts/:attemptId/actions` · N+O 및 같은 시도의 원 M/A, 실행은 원 소속 판본·로그인 세대. FinishConnection이 조정한다. 원 키·다른 action은 409다.

| DTO·위치 | 필드·타입 | 조건 |
| --- | --- | --- |
| CalendarActionRequest.body | action:"complete" 또는 "cancel", expectedVersion:R | 01에서 관찰한 T 판본과 action 필수. code·proof·state·동의·계정·대상 연결·달력·세대 변경 입력 금지 |
| CalendarActionResult | attemptId:ID, version:R, state | 잠근 대상과 expectedVersion+1. complete는 200 COMPLETED와 connectionId:ID 필수. cancel은 200 CANCELLED 또는 202 STOPPING, connectionId 금지 |
| 후속 조회 | 본문에 목록·자격·공급자 URL 없음 | 01 result는 당시 결과, manage는 현재. 202는 내부 진행 차단 접수이고 외부 중단 완료는 미확인 |

**complete** · T+조건부 외부 읽기(E/H). 02의 T가 EXCHANGING v1 → 검증된 READY v2로 진행했다고 가정한다. 원 O의 복귀 화면이 최신 manage를 읽고 확인된 원 시도만 완료한다. K T1 → transaction 밖 계정·전체 목록 판정 → [T2 공동 확정](../DB-SCHEMA/SCHEDULING.md#calendar-provider). 검증 전/다른 주체·폐기된 승인·목록 일부·기한 경과에 C를 만들지 않는다. 완료 직후 응답 유실은 result로 같은 connectionId 확인, 현재 선택은 별도 manage 조회다.

재확인에서 승인된 계정과 전체 목록은 유효하나 과거 선택만 부적격이고 다른 대상이 있으면 200은 계정 확인의 확정이다. 다음 01에서 selectionRequired를 보고 이전 선택을 표시한 채 사용자가 08로 복구한다. 계정과 달력 사용 가능 안내를 분리한다. 새 연결의 기본 대상 부재·모호함이나 적격 대상 0건은 409 STATE_CONFLICT, 신규 C·완료 이력 없음. 같은 T의 유효기간 안에 바뀔 수 있는 조건은 READY/BOUND 유지 후 원 입력으로만 재확인한다. 확정된 영구 거절은 중단·마감한다. 부분 목록·오류는 502/503이며 C/I 부분 적용 금지다. 기존 C에 대해 대상 0건이 독립적으로 입증되면 D11 6절의 제한만 반영한다. 해당 C·후보 목록을 다시 읽고 empty 또는 상위 차단 사유를 표시한다. 재확인 시도의 성공으로 표시하지 않는다. 기존 위임까지 신뢰를 잃었다는 독립 증거는 [D11 수습](../DB-SCHEMA/SCHEDULING.md#calendar-provider)을 따른다.

```json
{"action":"complete","expectedVersion":2}
```

```json
{"attemptId":"51000000-0000-4000-8000-000000000001","version":3,"state":"COMPLETED","connectionId":"52000000-0000-4000-8000-000000000001"}
```

**cancel** · T, 후속 격리·대사는 E/H. 다른 키로 추가한 두 번째 T가 WAITING인 사례다. cancel 가능 상태는 WAITING·EXCHANGING·READY·HOLD다. STOPPING·종결·원 세대 상실은 사용자가 더 진행할 수 없다. K T1 뒤 T2에서 관찰한 원 시도만 중단한다. 아직 효과가 없고 늦은 진전도 막았으면 즉시 종료한다. 기한·버전 경합은 재조회 뒤 사용자가 현재 시도를 다시 확인한다. 202면 같은 키 재생은 계속 202이며 manage의 동일 ID 또는 01 result.currentState로 후속 종결을 확인한다. 다음 T에 자동 적용하지 않는다.

```json
{"action":"cancel","expectedVersion":0}
```

```json
{"attemptId":"51000000-0000-4000-8000-000000000002","version":1,"state":"CANCELLED"}
```

세 번째 T가 EXCHANGING v1에서 중단을 접수한 경우다.

```json
{"action":"cancel","expectedVersion":1}
```

```json
{"attemptId":"51000000-0000-4000-8000-000000000003","version":2,"state":"STOPPING"}
```

<a id="event-wire"></a>
## 5-24 · 예약 유형·가용 시간·공개 슬롯

2026-12-28 KST · **5-24 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · draft · [별도 검토](../../EXECUTION_PLAN.md#stage5-24-review). [DB 9~13절](../DB-SCHEMA/SCHEDULING.md#event-source) · [소유](../../DETAILED_DESIGN_PLAN.md#unit-5-24) · [자체 점검](../../EXECUTION_PLAN.md#stage5-24-write) · [잔여](../../OPEN_QUESTIONS.md#q524-review). 신규 04~07에 C01~C14와 아래 경계를 적용한다. 01~03·08은 [5-23](#calendar-wire) 계약이다. 네 경로 모두 현행 BE에 등록되지 않았다.

### 호출과 권한

| 주체와 문맥 | 허용 | 제한 |
| --- | --- | --- |
| N인 활성 비초대 일반 소속 | W 예약 메뉴, 01 status, 04 list·카드 링크·공유 복사·proposal | 비공개 상세·개별 달력·알림·제외·버퍼·내부 계정·파일 편집·명령 없음. 제안 자체는 별도 권한 |
| N+O인 Owner | 위 조회와 01 choices·04 detail·05·06, 다른 O가 만든 유형 편집. 04 result는 키의 같은 M/A | 현재 JOINED·역할·W·유일한 사람 Actor가 필요하다. 작성자가 나가도 다른 O의 업무 권한은 유지한다. 위임 의존성은 별도 검증 |
| Partner·Collaborator 등 초대 소속과 J만 있는 사용자, 미가입·대기·만료·회수·정지·익명·플랫폼 ADMIN | App 소속이 별도로 유효할 때만 해당 소속으로 재판정 | 프로젝트 참여·계정 이메일·회사 담당·Admin으로 N/O 우회 불가. Actor 누락·복수는 행위자 필요 분기 차단 |
| P 익명·로그인 방문자 모두 | 07과 공개 ASSET-02의 현재 공개 로고. S 제한 자격 발급·사용 없음 | 로그인해도 같은 공개 필드만, 예약 계정·직원·내부 설정·원격 일정·다른 파일 접근 없음 |

- 경로의 W=workspaceId, Y=eventTypeId는 하이픈 포함 소문자 UUID 문자열(ID), 실제 W/Y 쌍 필수다. 라우터 eventType과 URL slug는 업무 키의 대체값이 아니다. R=0..2147483647 정수, 양수=1 이상 R, 시=UTC 밀리초 ISO Z. query와 JSON 정수 토큰은 선행 0 없는 십진(0 허용 필드 제외), 소수·지수·부호·형 변환 금지. offset만 음수도 가능하다. 모든 DTO는 아래 필드만 필수, ?만 누락 가능, null은 명시한 경우만. boolean은 true/false, false·0·빈 배열은 해당 필드 규칙으로 판단한다.
- App 04~06은 Authorization: Bearer App access, X-Workspace-Membership:ID, X-Membership-Revision:R 각 한 개 필수. NAV 기대 문맥을 쓰며 활성 계정·현재 기기/세션과 로그인 세대·소속·역할·대상 순 재검사. 재가입 M과 이전 M은 다르다. 05·06만 Idempotency-Key:UUID v4, Content-Type:application/json 필수, query 없음. X-Asset-Draft는 아래 05 조건에서만 허용한다. 04 result만 X-Event-Result:원 UUID v4 필수. 타 목적 헤더·중복·쉼표 병합·X-Calendar-Result·body나 query 대체 금지. GET은 `Body: 없음`. 07은 업무 자격 헤더 전부 금지, Authorization을 넣거나 401 refresh를 하지 않는다.
- 공통 추적 헤더 X-Request-Id는 선택, 5-23의 C09 신뢰 경계 UUID·서버 재발급·응답 노출 규칙을 적용한다. HTTPS·credentials omit, ambient 쿠키 무시, 여기서 Set-Cookie·refresh 없음. 역프록시부터 헤더 병합 전 검사, 잘못된 URL escape·UTF-8·중복 디코드 키·같은 query 반복·객체 중복 키(escape 포함)·추가 키·prototype 오염 키·잘못된 타입·비객체 JSON·NUL·고립 surrogate 거절. Nest 전역 변환 전에 원시 검증한다. GET은 각 DTO·빈 본문 검사 후 application 호출, 변경은 공통 봉투를 검사해 손실 없는 본문을 넘기고 DB 12절의 기존 키 여부와 판에 맞는 DTO 규격으로 검증한다. 오류는 아래 공통 표.
- 예시는 5-23의 01 choices 첫 C, 두 I 모두 target/busy, catalogRevision=0, usableUntil=03:00Z와 호환되는 **2026-12-28 월요일** 한 W의 순서다. W=10000000-0000-4000-8000-000000000001, W.name=한손. 02:10Z 최초 초안이 A1을 복사한 뒤 08이 A2로 바뀌어도 A1로 02:15Z 생성, 02:18Z 수정, 02:20Z 공개 조회다. 변경 예시의 키는 각각 52400000-0000-4000-8000-000000000007과 끝 008. 다른 결과 분기는 별도 시점/시도다.

- 02:30Z는 이미 완료한 연결 **시도**의 마감이다. 03:00Z는 01의 관찰을 05/06 확정 또는 07의 응답 허가에 사용할 수 있는 배타적 상한이다. 후보 시간 자체의 상한으로 쓰지 않는다. 02:20Z에 09:00Z 이후 **설정상** 후보를 보여 줄 수 있다. 갱신 근거 없이 03:00Z에 도달하면 이후 사용은 차단한다. 월과 일 예시는 동일한 기준 시각에서 비교한 두 요청이다.

| 요청 DTO · path는 위 표의 필수 ID | 전송·성공 DTO | 상태·사용 |
| --- | --- | --- |
| EventQuery · W | GET query만, EventList / EventDetail / ProposalChoices / EventResult | 200, view에 맞는 아래 한 형태만 |
| CreateEvent · W | POST EventWrite+expectedWorkspaceName, EventSaved {eventTypeId:ID,revision:양수} | 201, 새 Y의 최초 판 |
| ReplaceEvent · W/Y | PUT EventWrite+expectedRevision·removed·removedCalendarIds·removedLogoRefId, EventSaved | 200, 같은 Y의 확정 판 |
| PublicQuery · W/Y | GET query만, PublicEventView / BookingMonthView | 200, 같은 W와 확인한 Y의 해당 판만 |

모두 JSON 성공 본문과 X-Request-Id, 쿠키 변화 없음. 요청·응답의 Content-Type과 스키마·status·반환 ID·판·키 집합을 adapter가 검증한다. 05·06 성공 body가 없거나 해석에 실패하면 원 결과 조회로 전환한다. GET 예시는 해당 query와 반환 JSON이고 JSON 요청 body가 없다. 실제 요청 예는 `GET /api/public/workspaces/10000000-0000-4000-8000-000000000001/event-types/52400000-0000-4000-8000-000000000001/slots?view=month&expectedRevision=2&timeZone=UTC&month=2026-12&date=2026-12-28`이다.

<a id="api-scheduling-04"></a>
## API-SCHEDULING-04 — 예약 유형 목록·상세

- **연결 요구·관계:** [REQ-SCH-002](../../FUNCTIONAL_SPEC.md#fn-req-sch-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-002) · [REQ-SCH-003](../../FUNCTIONAL_SPEC.md#fn-req-sch-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-003) · [REQ-SCH-004](../../FUNCTIONAL_SPEC.md#fn-req-sch-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-004) · [REQ-PRO-006](../../FUNCTIONAL_SPEC.md#fn-req-pro-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-006)

- **GET /api/workspaces/:workspaceId/event-types**. Scheduling.EventQueries. query view 필수, 허용 조합은 아래뿐이다. 한 합본 GET은 권한과 크기 차이가 크다. 동일 경로의 구별 가능한 네 응답으로 격리하여 별도 상세·결과 API를 추가하지 않는다. 외부 호출·만료 처리·기본 행 생성·판 변경·업무 이력이 없는 R이다.

| view | 추가 입력·소비자 | 200 DTO |
| --- | --- | --- |
| list · N | page?:양수, pageSize?:1..100. 또는 eventTypeId:ID 단독으로 직접 share·delete-info·완료 카드 찾기. 페이지와 ID 혼합 금지 | {view:"list",page:양수,pageSize:양수,total:R,items:Card[]}. Card={id:ID,name:문,meetingType:열거값,durationMinutes:양수,publicPath:문,revision:양수}. 같은 W에서 ID 지정은 page=pageSize=total=1 한 행 또는 404 |
| detail · O | eventTypeId:ID 필수. 기존 유형 편집과 충돌 재조회 | {view:"detail",eventTypeId:ID,revision:양수,companyName:문,formatVersion:1,catalogRevision:R,draft:StoredDraft}. **저장 당시** 관찰 판, 현재 사용 가능 여부와 이름은 최신 01로 따로 확인한다. 비가용이어도 저장 ID와 포함값을 보존한다 |
| proposal · N | 추가 없음. 제안 설정 화면의 독립 선택지 | {items:{id:ID,name:문,path:문 또는 null,available:참}[]}. 5-15 기존 모양을 보존해 view 필드 없음. 선택 가능이면 현재 path, 불가이면 null. 전체 추가 순서, 페이지/필터 없음 |
| result · O | 추가 query 없음. 원 제출 키 헤더만으로 Y를 모르더라도 복구 | 아래 status별 구분. 키 없는 전체 명령 검색 없음 |

- 목록은 page=1, pageSize=50 기본, 최대 100은 01과 맞춘 전송 제안이다. W 허용 집합의 전체 건수와 Y.ordinal,id 오름차순 페이지를 같은 문장에서 읽는다. offset은 bigint, total 초과는 503, 범위 밖은 200 빈 items와 실제 total. 같은 이름·생성 시각도 순서를 유지한다. 전체 목록이 필요하면 페이지를 순차 수집하며 중복 ID·total 변동·관찰 충돌 시 다시 읽는다. 신규 유형이 마지막 페이지라도 ID 지정으로 찾는다. 목록·상세·proposal 모두 검색·사용자 정렬·다른 집계 없음. 카드의 publicPath는 현재 저장된 동일 출처 상대 경로로 공개 가용성 보증이 아니다.
- 04의 result 이외 조회는 W·권한→필요 집합을 관찰한 뒤 [DB 12절](../DB-SCHEMA/SCHEDULING.md#event-transaction)의 계획으로 잠근다. 같은 문장의 허용 집합·판·표시 내용과 응답 직전 권한·현재 시각 재검사, 변경 시 1회 재계획하고 계속 충돌하면 409. detail의 포함 달력 수·순서 또는 로고 관계 손상은 503으로 편집·제거를 차단하고, 독립 바이트 조회 실패는 기존 참조를 유지한다. 과거 목록 판으로 PUT하지 않는다.
- proposal은 [DOCUMENT-07 settings](DOCUMENT_API.md)와 같은 방문에서 별도 병렬 GET이다. 규칙 저장 여부나 문서의 프로젝트 권한을 부여하지 않는다. 같은 W의 유형과 명시한 C/I의 적격·위임·완전 관찰을 집합으로 확인한다. 정상으로 판명된 비가용만 false, 확인 장애는 전체 503. 슬롯이 0개라도 유형 자체는 선택 가능하다. 중복 이름은 표시 순번으로 구별하고 실제 key는 ID. 현재 선택이 사라지면 이전 표시를 비활성화하고 재선택을 요구한다. 없음/모두 비가용은 관리 이동만 허용한다. 08 리마인더 설정은 별도 저장, DOCUMENT-09만 서버에서 RequireProposalEvent를 재검사한다. 설정 변경은 미보관 Owner·해당 제안 접근 등 5-15 조건을 따른다. Accepted 포함, 자동 발송 없음.

- 목록은 페이지 단위로 표시하고 마지막 ID까지 필요할 때만 순차 수집한다. 별개 GET 사이의 원자적 snapshot을 보장하지 않는다. 기존 카드가 달라질 수 있어 편집은 최신 detail, 복사·완료는 해당 ID 최신 카드로 확인한다. 04 list의 링크는 경로 안내로만 사용한다. 경로가 있다고 07 접근을 보증하지 않는다. 04 proposal은 모든 유형과 중복 이름을 비교하고 기존 규칙을 재표시하므로 현행 일괄 읽기를 유지한다. C별로 관찰을 공유하고 Y별 B를 미리 모아 건수 증식과 N+1을 피한다. 총 행·역참조·바이트 예산 초과는 페이지 일부를 전부로 보이지 않고 503 READ_FAILED다. Q-026에서 한 화면 전체 규모를 입증할 수 없으면 5-15 소비자와 완결성 검사가 있는 페이지 계약을 먼저 재논의한다.
- `?view=list` 생성 전과 `?view=list&eventTypeId=52400000-0000-4000-8000-000000000001` 생성 직후.

```json
{"view":"list","page":1,"pageSize":50,"total":0,"items":[]}
```

```json
{"view":"list","page":1,"pageSize":1,"total":1,"items":[{"id":"52400000-0000-4000-8000-000000000001","name":"상담","meetingType":"phone","durationMinutes":30,"publicPath":"/book/10000000-0000-4000-8000-000000000001/52400000-0000-4000-8000-000000000001/call","revision":1}]}
```

`?view=detail&eventTypeId=52400000-0000-4000-8000-000000000001` 편집 전. `?view=proposal`은 수정 **후** 현재 경로다.

```json
{"view":"detail","companyName":"한손","eventTypeId":"52400000-0000-4000-8000-000000000001","revision":1,"formatVersion":1,"catalogRevision":0,"draft":{"connectionId":"52000000-0000-4000-8000-000000000001","calendarId":"53000000-0000-4000-8000-000000000001","includedCalendars":["53000000-0000-4000-8000-000000000001","53000000-0000-4000-8000-000000000002"],"name":"상담","slug":"call","duration":"0.5","durationUnit":"hours","meetingType":"phone","location":"02-0000-0000","description":"30분 상담","confirmationEmail":true,"timezone":"UTC","weekly":[{"day":0,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d0r/0"}],"excluded":[]},{"day":1,"enabled":true,"ranges":[{"start":"09:00","end":"11:00","source":"52400000-0000-4000-8000-000000000001/1/d1r/0"}],"excluded":[{"start":"10:00","end":"10:30","source":"52400000-0000-4000-8000-000000000001/1/d1x/0"}]},{"day":2,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d2r/0"}],"excluded":[]},{"day":3,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d3r/0"}],"excluded":[]},{"day":4,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d4r/0"}],"excluded":[]},{"day":5,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d5r/0"}],"excluded":[]},{"day":6,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d6r/0"}],"excluded":[]}],"advanced":{"horizonDays":"0","lead":"0","leadUnit":"hours","before":{"enabled":false,"value":"","unit":"minutes"},"after":{"enabled":false,"value":"15","unit":"minutes"},"question":false,"reminders":[{"value":"1","unit":"hours","source":"52400000-0000-4000-8000-000000000001/1/m/0"}]},"branding":{"theme":"Classic","custom":{"background":"#e6ebec","accent":"#d8dfe0"},"bonsai":false,"logo":{"assetId":"52400000-0000-4000-8000-000000000010","refId":"52400000-0000-4000-8000-000000000011","displayName":"상담.png","mediaType":"image/png","sizeBytes":16842}}}}
```

```json
{"items":[{"id":"52400000-0000-4000-8000-000000000001","name":"상담","path":"/book/10000000-0000-4000-8000-000000000001/52400000-0000-4000-8000-000000000001/consult","available":true}]}
```

### 원 명령의 조회와 실행

`?view=result`, X-Event-Result에 **개별** 명령 키를 보낸다. 현재 W·M·A·O와 원장 무결성을 먼저 확인한다. operation은 CREATE 또는 UPDATE. 각 예시의 키 집합이 정확한 응답형이다. unobserved는 같은 범위에서 관찰 못 한 키(다른 M/W 결과 비공개), bound는 실행 미확정이다. canResume은 원 로그인·소속 판·최신 세대·실행 기한이 일치하는지에 한정한 boolean이다. **원 DTO와 모든 실행 전제**가 확인되어야 실제 재개된다. closed는 종료 또는 executeUntil 도달, applied는 확인 가능한 최초 업무 성공과 원 status·결과만 뜻한다. GET으로 BOUND를 닫거나 실행하지 않는다. 검증 불능은 503 RESULT_UNKNOWN, replayUntil 이상/파기 후는 인가된 동일 주체에게 410 RESULT_EXPIRED다.

```json
{"view":"result","status":"unobserved"}
```

```json
{"view":"result","status":"bound","operation":"CREATE","canResume":true}
```

```json
{"view":"result","status":"closed","operation":"UPDATE"}
```

```json
{"view":"result","status":"applied","operation":"CREATE","httpStatus":201,"result":{"eventTypeId":"52400000-0000-4000-8000-000000000001","revision":1}}
```

```json
{"view":"result","status":"applied","operation":"UPDATE","httpStatus":200,"result":{"eventTypeId":"52400000-0000-4000-8000-000000000001","revision":2}}
```

| EventResult의 status | 공통 view="result"와 status 외 필수 필드 | UI 결정 |
| --- | --- | --- |
| unobserved | 없음 | 원 요청 지연 가능. 같은 실행 문맥·키·원문을 보유하면 동일 요청 수동 Retry, 변경은 DB 12절의 보정 세대로만 한다. 자동 새 명령 금지 |
| bound | operation, canResume:참 | true와 원 DTO·키 보유 시에만 같은 명령 수동 Retry. false면 실행하지 않고 상태 재확인 |
| applied | operation, httpStatus:201/200, result:EventSaved | 해당 원 시도의 saved를 기록하고 현재 카드를 읽는다 |
| closed | operation | 새로 보정할 수 있으나 이미 더 높은 세대가 실행되었는지 먼저 확인한다 |

이전 키와 새 키가 경쟁하면 각 result를 분리한다. 옛 키의 APPLIED가 먼저면 미확정 새 입력을 보존하며 그 ID의 현재 판에서 사용자가 다시 편집하도록 한다. 더 높은 BOUND가 먼저면 낮은 세대를 다시 보내지 않는다. 보정 중 원본이 바뀌면 새 detail과 초안을 비교하고 최신 source로 명시적으로 다시 구성한다. 5-23의 K와 이 결과를 합치지 않는다.

- 04 result는 [원장](../DB-SCHEMA/SCHEDULING.md#event-transaction)의 키와 문맥을 공유 보호한 뒤 새 문장에서 원 M/A와 현재 권한·시각을 확인한다. unobserved는 그 **한 키**의 순간 관찰이다. 결과 조회에는 본문이 없어 같은 키로 어떤 입력을 의도했는지 검증할 수 없다. 브라우저는 원 시도와 보정본별로 키·세대·기대 판을 묶어 보관한다. 다른 입력이나 새 로그인에서 unobserved를 근거로 원 요청을 자동 재구성하지 않는다.
- lock 대기 중인 동일 명령을 끝내 관찰하지 못하면 409 OPERATION_PENDING, 재조회 외 실행 없음. 보유한 같은 키를 다시 쓸 때만 원 규격으로 결합값을 검증한다. 실행 기한이 지나도 확인 기한 내에는 closed 또는 이미 적용한 결과를 구별한다. canResume은 재개 허가가 아니다. 구 키판/규격 소실·원장 손상·복구 중 공백은 503이고 조회 가능 기간이 명백히 끝난 **정상 표지**만 410이다. 결과 조회는 로고 접근권이나 당시 상세를 복원하지 않는다.

<a id="api-scheduling-05"></a>
## API-SCHEDULING-05 — 예약 유형 생성

- **연결 요구·관계:** [REQ-SCH-002](../../FUNCTIONAL_SPEC.md#fn-req-sch-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-002) · [REQ-SCH-003](../../FUNCTIONAL_SPEC.md#fn-req-sch-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-003) · [REQ-SCH-004](../../FUNCTIONAL_SPEC.md#fn-req-sch-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-004)

- **POST /api/workspaces/:workspaceId/event-types** · O · CreateEventType. 최초 로딩은 01 status와 04 list, 신규 작성 시 01 choices의 그룹과 항목. 중간 단계는 로컬, Branding 단계 Finish가 전체 최초 유효 제출이다. 독립 검토/게시 API나 별도 Review 저장 단계는 없다. 성공은 201 {eventTypeId:ID,revision:1}. ID만 알고 있어도 현재 카드와 경로를 조회할 수 있다.
- 05/06 공통 JSON 객체 EventWrite={draftId:UUID v4,generation:양수,formatVersion:1,catalogRevision:R,draft:WriteDraft}. 05만 expectedWorkspaceName:비공백 문 필수, 06 전용 네 필드 금지. 06은 expectedWorkspaceName 금지. 새 로고를 05에서 연결할 때만 X-Asset-Draft 필수이며 draftId와 같아야 한다. 그 외 해당 헤더 금지. Idempotency-Key, draftId, clientKey, request ID는 각 용도에 새로 발급한다. 최초 generation=1, 보정 시 증가, 같은 명령은 그대로다.

| WriteDraft의 필수 경로 | wire 값과 저장·응답 변환 |
| --- | --- |
| connectionId, calendarId, includedCalendars | ID, ID, 문자열 "all" 또는 같은 C의 고유 ID 배열 1개 이상. 현재 전체 01 선택지와 관찰 판을 대조한다 |
| name, slug, duration, durationUnit | 문 1~160, ASCII slug 1~100, 분으로 정확히 환산 가능한 십진 문자열, minutes/hours. 단위 변경은 환산 입력을 자동 생성하지 않는다 |
| meetingType, location, description, confirmationEmail | video/phone/in-person, 문 ≤500, 문 ≤4000, 참. 빈 문자열 허용은 [DB 11절의 값 규격](../DB-SCHEMA/SCHEDULING.md#event-values) 그대로다 |
| timezone, weekly | 허용 IANA 문자열, {day:R 0..6,enabled:참,ranges:Interval[],excluded:Interval[]} 정확히 일곱 개. Interval={start:문,end:문} + 아래 행 키. 꺼진 날도 두 배열 필수 |
| advanced | {horizonDays:숫자열,lead:십진 문자열,leadUnit:단위,before:Buffer,after:Buffer,question:참,reminders:Reminder[0..5]}. Buffer={enabled:참,value:문,unit:단위}, Reminder={value:십진 문자열,unit:단위} + 행 키. 단위는 minutes/hours/days. 숨은 값도 전송 |
| branding | {theme:허용 이름,custom:{background:문,accent:문},bonsai:참,assetId:ID 또는 null}. null은 미첨부/명시 제거. 기존 로고 유지도 같은 assetId를 보낸다. branding 안에 refId·회사 로고·URL·base64 금지 |
| 행 키 | 신규는 clientKey:UUID v4, 기존은 source:문 중 정확히 하나. 05는 신규만. 06·detail은 DB 11절의 판본별 경로와 삭제 검산을 따른다 |
| StoredDraft | 위와 같은 **전체** 값에서 행 키는 source만, branding.assetId를 logo:AssetRef 또는 null로 교체. AssetRef={assetId:ID,refId:ID,displayName:문 또는 null,mediaType:이미지 MIME,sizeBytes:양수}. 선택지·작성 계정·내부 파일 주소는 없다 |

- 이름·장소·시간·수치·설정·비활성 입력 규격은 DB 11절이 양쪽의 계약이다. 검증은 화면 단계 순, 최종 시 모든 단계 재검증. eventTypeId·W·A·companyName·durationMinutes·includedCount·createdAt·ordinal·publicPath 등 서버 결정값을 받을 수 없다. 새 초안이 처음 복사한 기본값을 제출 시점의 08 선택으로 바꾸지 않는다.

- **공개 이름 확인**. 05는 이미 앱에서 읽은 NAV-01의 현재 W에 대한 workspaceName을 Finish 전에 그대로 보여 주고 그 문자열을 expectedWorkspaceName으로 보낸다. 작업공간 이름이 공개됨을 알린다. null·공백·다른 W·예전 소속 문맥이면 제출을 잠그고 문맥부터 재조회한다. 최초 결합과 적용 때 잠근 W.name과 정규화 없는 원문 비교가 다르면 409 STATE_CONFLICT, 초안 유지 후 새 이름을 확인한 보정 세대만 제출한다. 서버는 확인한 W.name에서만 복사한다. 04 detail의 companyName은 이전 공개명을 편집 중에도 확인하기 위한 읽기 전용 값으로 06 draft에 섞지 않는다. 회사 설정 조회·신규 동의 원장은 추가하지 않는다.
- **로고**. useEventImage의 MIME·크기와 createImageBitmap 성공 확인은 로컬 예비 검사다. PNG/JPEG/WebP 한 개 1..5,242,880바이트. FE에 확장자·이름 길이 독립 규칙 없음. [ASSET-01](ASSET_API.md)의 별도 키와 multipart file 1개·meta 1개, purpose=EVENT_LOGO, workspaceId, 신규 draftId/기존 targetId, displayName=비공백 안전한 원 basename. 경로·제어문자 거절, 임의 200자 제한 없음. 확장자만 신뢰하지 않고 선언 MIME·실제 디코드·바이트 한도 검증. 복호 이미지 픽셀·메모리·메타데이터 보호 정책은 Q-026·005에서 확인 전 공개 전환 차단. 다른 이름/내용을 같은 업로드 키로 덮지 않는다.
- 새 assetId를 확보한 뒤 05를 보낸다. 동일 stage의 유효 Retry, 파일 변경·소실·기한 만료 시 원 결과를 먼저 확인한 뒤 새 업로드와 보정 세대. ASSET-02 내부 로고는 use=member와 workspaceId·refId, 공개는 use=public과 refId만, 모두 path assetId 필요. 임시 미리보기는 로컬 우선. 링크·mark·바이트 책임은 [DB 13절](../DB-SCHEMA/SCHEDULING.md#event-dependencies)이다.
- 05 T1은 입력 결합만 확정한다. T2가 현재 O·원 로그인·일치하는 C/I·목록 판·파일·W명과 D 실행 권한을 다시 확인하고 최초 Y/B/로고/판/순번과 필수 이력·명령 결과를 공동 확정한다. 원 성공은 회사나 08 변경 후에도 같은 ID다. 생성과 수정 모두 4단계의 전체 상세 반환 후보를 원 결과와 현재 표시의 혼용·개인정보 재보관 위험 때문에 최소 결과로 좁힌다.
- 예시 05. 편집기에서 월요일만 켜고 월요일 구간과 제외, 기간·사전 시간·비활성 버퍼를 변경했다. `X-Asset-Draft: 52400000-0000-4000-8000-000000000002`.

```json
{"expectedWorkspaceName":"한손","draftId":"52400000-0000-4000-8000-000000000002","generation":1,"formatVersion":1,"catalogRevision":0,"draft":{"connectionId":"52000000-0000-4000-8000-000000000001","calendarId":"53000000-0000-4000-8000-000000000001","includedCalendars":["53000000-0000-4000-8000-000000000001","53000000-0000-4000-8000-000000000002"],"name":"상담","slug":"call","duration":"0.5","durationUnit":"hours","meetingType":"phone","location":"02-0000-0000","description":"30분 상담","confirmationEmail":true,"timezone":"UTC","weekly":[{"day":0,"enabled":false,"ranges":[{"clientKey":"52400000-0000-4000-8000-000000000024","start":"09:00","end":"17:00"}],"excluded":[]},{"day":1,"enabled":true,"ranges":[{"clientKey":"52400000-0000-4000-8000-000000000004","start":"09:00","end":"11:00"}],"excluded":[{"clientKey":"52400000-0000-4000-8000-000000000005","start":"10:00","end":"10:30"}]},{"day":2,"enabled":false,"ranges":[{"clientKey":"52400000-0000-4000-8000-000000000026","start":"09:00","end":"17:00"}],"excluded":[]},{"day":3,"enabled":false,"ranges":[{"clientKey":"52400000-0000-4000-8000-000000000027","start":"09:00","end":"17:00"}],"excluded":[]},{"day":4,"enabled":false,"ranges":[{"clientKey":"52400000-0000-4000-8000-000000000028","start":"09:00","end":"17:00"}],"excluded":[]},{"day":5,"enabled":false,"ranges":[{"clientKey":"52400000-0000-4000-8000-000000000029","start":"09:00","end":"17:00"}],"excluded":[]},{"day":6,"enabled":false,"ranges":[{"clientKey":"52400000-0000-4000-8000-000000000030","start":"09:00","end":"17:00"}],"excluded":[]}],"advanced":{"horizonDays":"0","lead":"0","leadUnit":"hours","before":{"enabled":false,"value":"","unit":"minutes"},"after":{"enabled":false,"value":"15","unit":"minutes"},"question":false,"reminders":[{"clientKey":"52400000-0000-4000-8000-000000000006","value":"1","unit":"hours"}]},"branding":{"theme":"Classic","custom":{"background":"#e6ebec","accent":"#d8dfe0"},"bonsai":false,"assetId":"52400000-0000-4000-8000-000000000010"}}}
```

```json
{"eventTypeId":"52400000-0000-4000-8000-000000000001","revision":1}
```

<a id="api-scheduling-06"></a>
## API-SCHEDULING-06 — 예약 유형 전체 저장

- **연결 요구·관계:** [REQ-SCH-002](../../FUNCTIONAL_SPEC.md#fn-req-sch-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-002) · [REQ-SCH-003](../../FUNCTIONAL_SPEC.md#fn-req-sch-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-003) · [REQ-SCH-004](../../FUNCTIONAL_SPEC.md#fn-req-sch-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-004)

- **PUT /api/workspaces/:workspaceId/event-types/:eventTypeId** · O · ReplaceEventType. 04 detail 기준판에서 어느 단계든 Save 때 전체 검증한다. EventWrite에 expectedRevision:양수, removed:source 문자열 배열, removedCalendarIds:ID 배열, removedLogoRefId:ID 또는 null을 모두 요구한다. 제거 없음은 각각 []·[]·null이다. JSON 일부 PATCH·기본값 보충 없음. 200 {eventTypeId:ID,revision:양수}는 기대 판+1이다.
- 05·06 모두 [DB 12절](../DB-SCHEMA/SCHEDULING.md#event-transaction)의 키·문맥 보호, T1 최초 결합과 T2 재검사·변경·복구를 적용한다. 동일 키의 원 결과가 있으면 현재 접근·입력 확인 후 먼저 반환한다. 새 쓰기만 현재 Y 판과 새 C의 전체 관찰 판을 검사한다. 목록 페이지만 읽은 소비자의 전체 저장을 허용하지 않는다. 06은 이전·목표 C와 I를 Y보다 앞에서 보호한다. 새 판 생성에 기존 제안·회사명·생성자·ID·추가 순서 불변. no-op인 08과 달리 같은 값의 명시 저장도 +1. 저장 중 새 파일·입력 잠금, 교체 실패 시 기존 ACTIVE 보존.

- 06은 detail을 보존한 adapter가 사용자의 개별 해제·마지막 항목 해제·연결 변경과 로고 제거/교체 때만 제거 정보를 만든다. 기존 개별 ID 중 남지 않는 것만 **이전 position 순**으로 removedCalendarIds에 적는다. 기존 all은 저장한 B가 없어 항상 []다. 현재 활성 로고의 assetId를 바꾸거나 null로 지울 때만 **기존 refId**를 removedLogoRefId에 넣는다. 그대로면 같은 assetId와 null을 보낸다. 파일이 없을 때의 신규 추가도 null이다. 승인 안 된 ID의 존재를 알려주지 않는다.
- 형식·중복·상호 모순은 400 INVALID_RELATION, 잠근 Y의 기대 판을 먼저 비교해 불일치하면 409 REVISION_CONFLICT, 판이 같은데 이전 집합과 불일치하면 400 INVALID_RELATION이다. 타 W/C·타 유형의 새 대상/파일은 404다. 화면 밖 항목·가려진 ID·로고 읽기 실패를 제거 동작으로 바꾸지 않는다. 기존 source를 모두 유지해도 숨은 scalar를 잘못 기본값으로 보낸 사실은 서버에서 알 수 없으므로 **완전한 detail을 읽은 adapter**만 저장 가능하게 한다.
- `PUT …/event-types/52400000-0000-4000-8000-000000000001`. 첫 판의 알림만 명시 제거하고 slug를 바꾼다. 로고 ID는 유지한다.

```json
{"draftId":"52400000-0000-4000-8000-000000000003","generation":1,"formatVersion":1,"catalogRevision":0,"draft":{"connectionId":"52000000-0000-4000-8000-000000000001","calendarId":"53000000-0000-4000-8000-000000000001","includedCalendars":["53000000-0000-4000-8000-000000000001","53000000-0000-4000-8000-000000000002"],"name":"상담","slug":"consult","duration":"0.5","durationUnit":"hours","meetingType":"phone","location":"02-0000-0000","description":"30분 상담","confirmationEmail":true,"timezone":"UTC","weekly":[{"day":0,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d0r/0"}],"excluded":[]},{"day":1,"enabled":true,"ranges":[{"start":"09:00","end":"11:00","source":"52400000-0000-4000-8000-000000000001/1/d1r/0"}],"excluded":[{"start":"10:00","end":"10:30","source":"52400000-0000-4000-8000-000000000001/1/d1x/0"}]},{"day":2,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d2r/0"}],"excluded":[]},{"day":3,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d3r/0"}],"excluded":[]},{"day":4,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d4r/0"}],"excluded":[]},{"day":5,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d5r/0"}],"excluded":[]},{"day":6,"enabled":false,"ranges":[{"start":"09:00","end":"17:00","source":"52400000-0000-4000-8000-000000000001/1/d6r/0"}],"excluded":[]}],"advanced":{"horizonDays":"0","lead":"0","leadUnit":"hours","before":{"enabled":false,"value":"","unit":"minutes"},"after":{"enabled":false,"value":"15","unit":"minutes"},"question":false,"reminders":[]},"branding":{"theme":"Classic","custom":{"background":"#e6ebec","accent":"#d8dfe0"},"bonsai":false,"assetId":"52400000-0000-4000-8000-000000000010"}},"expectedRevision":1,"removed":["52400000-0000-4000-8000-000000000001/1/m/0"],"removedCalendarIds":[],"removedLogoRefId":null}
```

```json
{"eventTypeId":"52400000-0000-4000-8000-000000000001","revision":2}
```

<a id="api-scheduling-07"></a>
## API-SCHEDULING-07 — 공개 예약 유형·슬롯 조회

- **연결 요구·관계:** [REQ-SCH-005](../../FUNCTIONAL_SPEC.md#fn-req-sch-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-005)

- **GET /api/public/workspaces/:workspaceId/event-types/:eventTypeId/slots** · P · PublicEventQueries. W+Y로 현재 저장 유형을 찾는다. `/book/:workspaceId/:eventTypeId/:slug?`는 한 segment씩 정확히 한 번 인코딩한다. slug는 식별자·인가·UNIQUE가 아니다. 누락·불일치·과거/대문자/비ASCII 단일 꼬리는 조회 성공 후 canonicalSlug로 같은 출처 replace, 추가 history 항목 없음. 다른 W에서 같은 ID를 찾아 주지 않는다. 경로 분리자·역슬래시·중복 인코딩·잘못된 escape·점 경로·여분 segment는 재해석 없이 잘못된 경로 처리. 내부 공유 URL은 connectionId를 분할해 만들지 않는다.
- 현재 readPublic와 readPublicMonth의 장애·Retry가 분리되어 있다. **view 필수**. 첫 유형과 월 계산은 분리하되 한 달 날짜와 선택 일 슬롯은 같은 계산 결과에서 얻는다. 한 합본 응답이 실패해 제목·정상 주소까지 잃거나 월 전체의 모든 슬롯을 매번 내려보내는 비용을 줄인다. 별도 일별 API나 예약 명령은 없다.

| view | 허용 query | 200 응답 |
| --- | --- | --- |
| event | 추가 없음. 직접 진입, 판 충돌, 제목/주소 갱신 | {view:"event",revision:양수,publicEvent:{id:ID,name:문,description:문,companyName:문,durationMinutes:양수,meetingType:열거값,location:문,timezone:지원 zone,canonicalSlug:문,branding:{background:적용 hex,accent:적용 hex,showOneHand:참,logo:PublicAssetRef 또는 null}}}. 공개 로고는 {assetId:ID,refId:ID,displayName:null} |
| month | expectedRevision:양수 필수, timeZone?:지원 zone, month?:YYYY-MM, date?:YYYY-MM-DD. 외부 URL의 zone만 timeZone으로 변환. slug는 보내지 않는다 | {view:"month",revision:양수,asOf:시,timeZone:지원 zone,month:문,minDate:날짜,maxDate:날짜,dates:날짜[],date:날짜 또는 null,slots:Slot[]}. Slot={startAt:시,endAt:시,startOffsetMinutes:부호 있는 정수,endOffsetMinutes:부호 있는 정수}. 두 offset은 표시 zone의 해당 순간 동쪽을 양수로 나타낸 분 |

- timeZone 생략은 Y.timeZone, month 생략은 date의 월 → 없으면 표시 zone의 서버 오늘 월. date가 있으면 해당 월과 일치해야 한다. date 없는 응답은 date=null과 slots=[], dates로 월 가용일만 제공한다. date 있으면 **해당 시작일만** UTC 순 slots, 날짜가 실제 있으나 후보가 없으면 요청 날짜 그대로와 빈 slots. dates는 항상 그 달 전체에서 한 건 이상인 날짜 오름차순·중복 없음. 페이지·추가 정렬·검색·총계 없음. 첫 표시에서 브라우저의 잘못된 현재 시각을 강제하지 않는다.
- 언어 독립 표시를 위해 UTC 양 끝과 offset으로 현지 날짜·시분을 복원한다. 이름·설명·공개 표시명과 입력한 전화/대면 장소는 PublicBookingView에서 실제 출력되므로 공개할 내용임을 편집기에 명시한다. 별도 계정 전화·이메일은 사용하지 않는다. video는 location="", 생성한 회의 주소 없음. FE의 public row 사본에서 내부 W·C·I·A·계정·비활성 색·테마명·질문·버퍼·주간표·제외·리마인더·공급자 응답을 뺀다. EventBranding의 showBrand 체크가 저장한 branding.bonsai를 showOneHand로 변환한다. PublicBookingView의 조건과 같이 true일 때만 OneHandBrand 헤더를 보인다. false도 필수이며 사용자 로고 유무와 독립이다.
- P는 유효한 같은 W/Y, 위임과 대상·포함 적격이 확인된 현재 원본만 제공한다. 부재·타 W·확정 비가용은 같은 404, 확인 불가·손상·계산 장애는 내부 이유 없는 503이다. 원격 busy는 **이 계산의 입력이 아니다**. 월 판 불일치는 409로 event부터 갱신한다. 로고의 독립 02 실패는 자리만 비우고 같은 현행 참조를 재확인한다. 알려진 정상 관계의 실물 읽기 실패와 부모 참조 무결성 오류를 구별한다.
- `?view=event`와 `?view=month&expectedRevision=2&timeZone=UTC&month=2026-12`, 같은 월에 `&date=2026-12-28`을 추가한 순서다. 02:20Z 관찰 기준 월요일 09~11시 중 10:00~10:30 제외, 선택된 두 I는 유효, lead와 실효 버퍼 0이다.

```json
{"view":"event","revision":2,"publicEvent":{"id":"52400000-0000-4000-8000-000000000001","name":"상담","description":"30분 상담","companyName":"한손","durationMinutes":30,"meetingType":"phone","location":"02-0000-0000","timezone":"UTC","canonicalSlug":"consult","branding":{"background":"#084c3b","accent":"#5c7b61","logo":{"assetId":"52400000-0000-4000-8000-000000000010","refId":"52400000-0000-4000-8000-000000000011","displayName":null},"showOneHand":false}}}
```

```json
{"view":"month","revision":2,"asOf":"2026-12-28T02:20:00.000Z","timeZone":"UTC","month":"2026-12","minDate":"2026-12-28","maxDate":"2026-12-28","dates":["2026-12-28"],"date":null,"slots":[]}
```

```json
{"view":"month","revision":2,"asOf":"2026-12-28T02:20:00.000Z","timeZone":"UTC","month":"2026-12","minDate":"2026-12-28","maxDate":"2026-12-28","dates":["2026-12-28"],"date":"2026-12-28","slots":[{"startAt":"2026-12-28T09:00:00.000Z","endAt":"2026-12-28T09:30:00.000Z","startOffsetMinutes":0,"endOffsetMinutes":0},{"startAt":"2026-12-28T09:30:00.000Z","endAt":"2026-12-28T10:00:00.000Z","startOffsetMinutes":0,"endOffsetMinutes":0},{"startAt":"2026-12-28T10:30:00.000Z","endAt":"2026-12-28T11:00:00.000Z","startOffsetMinutes":0,"endOffsetMinutes":0}]}
```

<a id="booking-calculation"></a>
### 07 계산 계약과 수기 기대값

[booking-time](../../../../FE/user-web/src/features/scheduling/model/booking-time.ts)과 [기존 경계 시험](../../../../FE/user-web/src/features/scheduling/model/booking-time.test.ts)의 기준을 읽어 계산했다. 아래는 정적 대입이며 시험 실행 결과가 아니다.

1. validBookingDate는 2000-01-01..2100-12-31의 실제 Gregorian 날짜만 ISO 자정 왕복 검사한다. 2000·2024-02-29 허용, 2025·2100-02-29와 04-31·월 00/13은 거절한다. bookingCalendar는 일요일부터 선행 빈칸 후 실제 일수다. 예로 2024-02는 목요일 시작 4칸+29일, 2025-02는 토요일 시작 6칸+28일. shiftBookingMonth는 월 첫날±1, 2026-12→2027-01, 2000-01 이전·2100-12 이후 UI 이동 금지. date 전용 산술 addBookingDays는 UTC 날짜 필드를 써 현지 달력 하루를 더한다. 24시간 경과를 다음 현지 자정으로 간주하지 않는다. 내부 탐색의 앞뒤 여유와 horizon은 입력 연도 검증 밖도 계산할 수 있어야 하고 공개 시작일만 허용 구간으로 자른다.
2. Z=Y.timeZone, V=표시 timeZone. DB에서 한 번 읽은 now=asOf, Z의 오늘 L, 마지막 날 H=L+horizonDays **포함**, U=Z의 H 다음날 00:00 최초 instant. V의 minDate=max(현지 now 일,2000-01-01), maxDate=min(현지 U−1ms 일,2100-12-31). 지원 시계·자정 근거가 없는 계산은 명시 실패, 월이 범위 밖이면 정상 빈 달이다. lead는 now부터의 실제 경과 분이고 H는 현지 날짜라 별개다.
3. V 요청 월 첫날−2일 이상, 다음 월 첫날+2일 미만의 날짜를 Z의 날짜 후보로 순회한다. 다섯 zone의 시차를 덮는 목의 여유다. L..H와 enabled를 만족한 Z 날짜에서 **자정부터 30분 간격** 00:00..23:30, 가용 시작이나 duration으로 격자를 재시작하지 않는다. bookingWall은 IANA formatter(h23·연월일·분)로 instant→현지와 offset을 얻는다. wallInstants는 현지 성분을 UTC로 놓은 n에 대해 n−24h,n,n+24h의 서로 다른 offset o를 얻고 n−o를 역변환해 날짜와 분이 정확히 일치한 instant만 정렬한다. 정상 1, gap 0, fold 2. 서버는 해당 zone 규칙의 가능한 instant 전체를 구해 같은 왕복·중복 제거를 한다.
4. s≥now+lead, e=s+durationMinutes. fits는 **UTC 경과 분**으로 [s−before,e+after)를 보호한다. 꺼진 버퍼는 0. 첫 순간과 끝−1ms가 둘 다 시작의 Z 날짜여야 한다. 같은 offset의 연속 구간은 현지 [시작 분,마지막 분+1)이 병합 가용 안에 있고 제외와 교집합이 없어야 한다. offset이 달라지면 실제 경과 1분씩 Z로 바꿔 모든 [m,m+1)을 확인한다. 존재하지 않은 분은 차감하지 않으며 반복 분은 두 번 검사한다. end 자체가 자정인 것은 가능, 마지막 분이 다음 날짜면 불가. before가 now보다 앞이어도 lead는 s에만 적용한다.
5. **V의 시작일**이 요청 월인 것만 날짜별로 모은다. 동일 UTC s만 중복 제거, 서로 다른 s는 현지 표시가 같아도 보존한다. e와 양 끝 offset은 버퍼를 빼고 계산한다. schedulingSlot은 언어별 표시, 양 끝 offset이 바뀌면 각각 표시, BookingSlots는 같은 라벨끼리도 시작 offset을 표시한다. 날짜를 넘기면 끝의 현지 날짜를 구별한다. 선택 키는 이 방문·W/Y·판·V·날짜와 startAt이다. label·슬롯 순번은 식별자가 아니다.

**계산 표**. 다음 각 행은 독립 사례다. 별도 표기 없으면 2026-01-05 월요일 00:00Z, Z=V=UTC, horizon=0, lead=before=after=0, duration=30분, 월 2026-01, 해당 요일만 활성이다. 날짜 열은 전체 dates, slots는 그 날짜 요청의 UTC 시작→끝이다. 빈칸을 생략한 시각은 같은 날이고 모든 구간은 끝 미포함이다.

| 조건 | 후보·중간 판정 | dates | slots (Z 표기는 UTC) |
| --- | --- | --- | --- |
| 09:00~10:00 | 09:00,09:30의 끝 ≤10:00. 10:00은 범위 밖 | 01-05 | 09:00→09:30, 09:30→10:00 |
| 09:10~10:00, 11:00~11:45 | 09:10 격자 없음. 11:30 끝 12:00 초과 | 01-05 | 09:30→10:00, 11:00→11:30 |
| 09~10,10~11, 길이 60 | 병합 09~11. 09:30 가능, 10:30 끝 초과 | 01-05 | 09→10, 09:30→10:30, 10→11 |
| 위 조건에서 뒤 30분, 다시 31분 | 09:30의 보호 끝 11:00은 허용, 11:01은 거절 | 둘 다 01-05 | 30분은 09→10, 09:30→10:30. 31분은 09→10 |
| 09~11, 제외 09:30~10:15 | 인접 09시 통과, 09:30·10시는 양의 겹침 | 01-05 | 09→09:30, 10:30→11 |
| 09~11, 전후 15분 | 보호 08:45~09:45,09:15~10:15,09:45~10:45,10:15~11:15 중 가운데 둘 | 01-05 | 09:30→10, 10→10:30 |
| 위에 제외 10:30~10:40 추가 | 10시 예약 본체는 인접하지만 뒤 버퍼가 겹친다 | 01-05 | 09:30→10 |
| 09~10, now=09:00, lead 30 | 09:30 정확히 허용. now가 1ms 늦으면 둘 다 제거 | 01-05 / [] | 09:30→10 / [] |
| 월·화·수 09~09:30, horizon=1 | H=06, U=07 00Z. 수요일 탈락. 0이면 월만 남는다 | 01-05,01-06 | 각 날짜 09→09:30 |
| 23:30~24:00, V=서울 | e=06 00Z, 마지막 분은 05 23:59. V=06 08:30~09. 뒤 1분이면 불가 | 01-06 | 05 23:30→06 00:00 |
| Z=서울, V=뉴욕, now=2026-01-31 15:00Z, 일 00~01 | L=02-01. UTC 01-31 15시, V 10시. V 2월은 비어 있다 | 01-31 | 15→15:30, 15:30→16 |
| Z=뉴욕, V=서울, now=2026-12-31 05Z, 목 23~24, 요청 2027-01 | L=12-31, V=01-01 13~14. UTC 날짜도 연도 변경 | 2027-01-01 | 01 04→04:30, 04:30→05 |

**DST**. [미국 전환 기준](https://www.nist.gov/pml/time-and-frequency-division/popular-links/daylight-saving-time-dst)과 [영국 전환 기준](https://www.gov.uk/when-do-the-clocks-change)을 적용한 2026년 일요일들이다. Z=V=America/New_York, 현지 자정 now, horizon 0, 해당 월·일, 사전 시간 0. 3월 8일은 05Z→다음날 04Z(23h), 11월 1일은 04Z→다음날 05Z(25h). 고정 offset이나 매주 같은 UTC 시각 하나로는 이 규칙을 나타낼 수 없다.

| 가용·길이 | 실제 중간값 | dates와 해당 일 slots UTC |
| --- | --- | --- |
| 03-08 01~04, 60분 | 01:00 EST=06Z, 01:30=06:30Z. 02:00·02:30의 두 offset 후보 모두 왕복 실패. 03:00 EDT=07Z. 03:30 종료 초과 | 03-08 · 06→07, 06:30→07:30, 07→08 |
| 위에 제외 02:00~03:00 | 실제 존재 분 없음. 06:30→07:30의 벽시계는 01:30(−300)→03:30(−240) | 03-08 · 06→07, 06:30→07:30, 07→08 |
| 위 가용, 길이 30, 뒤 30, 제외 03:00~03:15 | 06→06:30 보호 끝 07Z 정확히 허용. 06:30 본체는 07Z에서 끝나지만 보호 끝 07:30이라 버퍼만 겹친다. 07시 제외, 07:30 보호 끝 초과 | 03-08 · 06→06:30 |
| 11-01 01~02, 30분 | 01:00과 01:30이 −240,−300 두 번씩. 05:30→06은 현지 01:30→01:00, 실제 30분. 05·06의 01:00 표시는 offset으로 구별 | 11-01 · 05→05:30, 05:30→06, 06→06:30, 06:30→07 |
| 위 가용, 60분 | 05→06은 현지 양 끝이 01시, 05:30→06:30도 01:30 두 번, 06:30은 02시 초과 | 11-01 · 05→06, 05:30→06:30, 06→07 |
| 위 가용 30분, 제외 01:15~01:45 | 두 번의 01시대 각 후보가 모두 겹친다 | [] · [] |
| 11-01 01~02, 30분, 앞 30, V=Asia/Seoul | 05는 보호 시작 00:30으로 탈락. 06의 앞 30분은 EDT 01:30, 본체는 EST 01:00. 서울은 +540 하나로 14:30,15,15:30 | 11-01 · 05:30→06, 06→06:30, 06:30→07 |

London은 03-29 01:30이 없고 10-25 01:30은 00:30Z·01:30Z다. 03-08의 뉴욕 01:30→03:30은 London에서는 06:30→07:30이다. 목 Intl은 instant의 현지 성분을 읽는다. [PostgreSQL의 모호한 입력 처리](https://www.postgresql.org/docs/current/datetime-invalid-input.html)는 gap에 전환 전, fold에 전환 후 offset 하나를 배정할 수 있어 단일 변환으로 대체하지 않는다. 서버는 [IANA 규칙](https://www.iana.org/time-zones) 판을 배포와 함께 식별하고 가능한 instant 열거·왕복과 UTC 정렬을 검증한다. 브라우저가 다른 판이면 응답 offset과 UTC로 표시하고 임의 현지 보정·재분류를 금지한다. 서버 판 변경 시 캐시 무효화·기존 설정 재계산, 저장한 wall-time은 그대로다. 2024-03-10·11-03 등 기존 시험도 언어·서버·DB와 후속 비교한다.

- **London 검산**. 현지 일요일만, 전후 버퍼·lead·horizon 모두 0, Z=V=Europe/London이다. 03-29는 00Z부터 23Z 직전까지다. 00~03에서 60분이면 현지 00·00:30·02가 UTC 00→01, 00:30→01:30, 01→02로 남는다. 01:00·01:30은 역변환 불일치, 02:30은 끝 초과다. 01~02 제외도 같다. 날짜는 [03-29]다. 10-25는 전날 23Z부터 다음날 00Z 직전까지다. 01~02에서 30분은 +60과 0분 두 offset으로 UTC 00→00:30, 00:30→01, 01→01:30, 01:30→02, 날짜 [10-25]다. 60분이면 시작 00·00:30·01, 01:15~01:45 제외 시 두 반복 구간의 30분 후보 모두 사라진다.
- **짧은 길이**. 일반 표 첫 행에서 15분은 09→09:15, 09:30→09:45 두 개, 45분은 09→09:45 한 개다. 두 경우 모두 날짜 [01-05]다. lead=30분이면 09:30Z의 마지막 기준 시각은 09:00:00.000Z다. 09:00:00.001Z에는 없다. 23:30~24:00의 끝이 다음 날짜면 UTC 시작과 별개로 V의 끝 날짜도 안내한다.

### 계산 비용과 신선도

- 31일+4일=최대 35일, enabled 전부여도 35×48=1,680개 현지 격자. 분할 range 수가 격자를 늘리지 않는다. offset 후보 3개와 왕복 최대 3개로 wallInstants에 최대 10,080회 현지 변환, 허용 zone의 보수적 2배 상한 3,360 instant. fits 양끝·원점과 표시 양끝을 합쳐 최대 16,800회 추가(달력 경계 소수 호출 제외). 서로 다른 offset의 같은 현지일을 전부 검사할 때만 후보당 최대 1,500분, 전부 그 경우로 잡은 느슨한 상한은 504만 회다. 실제 측정값이 아니다.
- 매번 merged 정렬하는 목과 달리 서버는 요일별 구간·제외를 한 번 정렬하고 분 단위 가용 표와 전환일의 실제 분별 불가 누적합을 사용해 같은 포함 관계를 검사할 수 있다. 구간 수 n에 O(n log n), 주간 7×1440바이트(1분 1바이트 가정), 35×1501×4≈210KB의 누적합 상한. zone별 Intl formatter 재사용, 응답에는 날짜 31개와 한 V 날짜 최대 50개(현재 zone의 25시간·30분 격자)만 필요하다. 슬롯당 약 140바이트면 약 7KB+달력·헤더, 객체·문자열·parser 복사와 동시 요청 k배 별도다. 비활성 배열과 긴 숫자열은 업무상 무제한 실행 보장이 없어 바이트·노드 수·깊이·연산 예산이 필요하다.
- 점유·예약이 없고 lead·now·권한이 변해 월 DB 행이나 materialized 결과는 만들지 않는다. 기본은 요청별 계산, 무조건 일별 분리하면 월 표시용 반복 호출이 늘어난다. formatter·판별 전처리만 제한 캐시 후보, W/Y/revision·Z/V·월/일·tzdb·C/승인/목록/접근 판과 사용 상한으로 격리한다. 완성 응답 공유 캐시 없음. 동일 방문·같은 관찰의 진행 중 GET만 병합한다. 계산은 잠금 밖, 전달 직전 별도 짧은 T로 공개 가능성·판·참조·기한 재검사. 새 now에서 날짜/lead 경계가 바뀌면 재필터·재산정하고 반복 변경 시 결과를 내지 않는다.
- 슬롯의 표시 한계는 s−lead까지 포함이며 초과 직후 탈락한다. 브라우저는 내부 lead를 받지 않으므로 과거 결과를 현재 보증으로 쓰지 않는다. 목의 15초 tick·분 키 외에 live는 다음 UTC 분 경계와 직후, 포커스·재진입·선택 직전에 현재 월을 재확인한다. 정각 조회 결과의 등호 후보는 시간 진행 직후 낡을 수 있어 asOf 시점의 안내임을 표시한다. 확인 중·차단·실패 시 조작을 막고 사라진 선택을 해제한다. 반복 공개 조회에 연산·동시성·시간대별 병합·요청 제한을 적용하되 수치와 부하 검증은 Q-026이다.

**시계와 전송 경계**

- asOf는 실제 마지막 **후보 판정 표본**이다. 늦은 계산이 lead 경계를 넘으면 잠금 밖에서 같은 판의 후보를 새 표본으로 걸러 dates·slots·asOf를 함께 바꾼다. 자정·Z/V 현지 날짜·관찰·tzdb가 바뀌면 minDate/maxDate와 월 기본값도 다시 산출한다. 단순히 응답 시각만 새로 쓰지 않는다. 재인가에서 Y 판만 달라지면 409, 위임·참조가 확정 비가용이면 404, 확인 장애·재산정 반복은 503이다. 기한과 권한은 응답 허가 시점까지 검사하며 전송 중의 시간 경과나 그 뒤의 회수를 보증하지 않는다.
- 유효한 표시 월이 조회 범위에서 멀리 떨어져 있어도 빈 달로 연다. 예를 들어 12월만 허용하는데 8월에 진입하면 목의 다음 버튼은 켜져도 moveMonth가 9월을 거절한다. live는 버튼과 handler 양쪽에서 **이전은 현재 월>min월, 다음은 현재 월<max월**, 이동할 월은 2000-01..2100-12라는 동일 조건을 쓴다. 8→9→10→11→12와 반대쪽 복귀 모두 한 달씩 가능하고 date·선택을 해제한다. 실패한 월의 재시도와 유효한 빈 달을 구분한다. 2000-01 탐색 시작은 1999-12-30, 2100-12 탐색 마지막은 2101-01-02다. Z 오늘이 2100-12-31이라도 365일 뒤 H와 그 다음날 자정을 먼저 계산한 뒤 **표시 날짜**만 자른다. 내부 한계·시계 밖으로 minDate>maxDate이면 503으로 중단한다.
- 목의 비용 추정에서 10,080과 16,800은 bookingWall 호출분이다. 그 외 기준일·상한 4회와 다음 자정 wallInstants 최대 6회, 통과분 display.format 양끝 최대 6,720회가 있다. 5,040,000은 분 검사만의 느슨한 곱이고 매분 merged·excluded까지 다시 보면 비용이 커진다. 7일 표와 **실제 instant 순** 누적합은 gap의 빈 분을 생성하지 않고 fold 양쪽을 따로 포함해야 한다. 35×1501×4=210,140바이트에 주간 표 10,080바이트, 입력 파싱·문자열·동시 처리 등은 별도다. 현재 다섯 zone의 30분 격자와 시간 단위 offset, 한 번의 1시간 반복을 전제로 표시일 50개를 쓴다. tzdb 변경 시 재검산한다.
- 원시 JSON 바이트·깊이·키/노드·배열별 총합·정규화 뒤 원문·DB jsonb·상세 및 다음 PUT의 source/removed 확장까지 예산을 따로 검사한다. 비활성 구간·무효 버퍼도 포함한다. 예를 들어 n행을 전부 교체하면 새 n개 키와 기존 n개 source가 함께 온다. 저장은 가능한데 상세 또는 전체 교체가 불가능한 한도 조합으로 전환하지 않는다. 413은 쓰기 전 중단, 서버의 조회/계산 예산 부족은 503, 반복 요청 제한은 429다. Q-026에서 gateway·Nest parser·저장·복구 예산을 함께 정한다. 공개 조회는 내부 편집 JSON을 응답에 싣지 않는다.

<a id="event-recovery"></a>
### 04~07 공통 예외·전송과 구현 인계

원시 형식·인증은 공통 guard·resolver·pipe 경계에서, 업무 관계는 대상 접근을 확인한 application에서 거절한다. 오류 body는 C05의 필수 statusCode:int·error:코드와 허용된 field?:필드 경로·retryable?:boolean만 사용한다. [공통 판독](COMMON.md#b04-result)에 따라 생략·false는 재시도 허용 근거가 없다는 뜻이다. true도 실행 자동 재개를 허용하지 않는다. 유효성 오류는 고정 필드명과 배열 위치까지만, 원문과 타인 ID는 금지한다. 아래 별도 코드도 같은 형식이다.

| 분기·status/error | 상태와 복귀 |
| --- | --- |
| 전체 400 VALIDATION_FAILED / INVALID_RELATION | query·헤더·JSON·enum·배열·조건 관계·시각 검증 실패. 해당 단계와 필드로 복귀, 본문 echo 금지. 05/06 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE은 전송량/JSON 종류, 파일 자체는 ASSET-01 계약 적용 |
| App 401 AUTH_REQUIRED / SESSION_EXPIRED, 전체 403 FORBIDDEN / 404 NOT_FOUND | 현재 로그인 복귀와 접근 회수 분리. 외부 Origin 거절도 403. W/Y/다른 C·I/파일 혼입은 은닉. 07은 업무 로그인 유도 없음. 권한 소실 시 민감 초안·캐시 제거 |
| 04~07 409 REVISION_CONFLICT / STATE_CONFLICT | 소속·유형·목록 판/수정 충돌, 공개 계산 중 판 교체. 04의 계획 반복 변경·05/06의 공개명 변경/마감/포화/부적격은 상태 충돌. 07은 409 중 REVISION_CONFLICT만 사용한다. 01·04 또는 07만 새로 읽어 현재와 편집본 비교. 같은 값도 무음 저장 안 함 |
| 05/06 409 IDEMPOTENCY_MISMATCH / DRAFT_APPLIED, 04 result·05/06 409 OPERATION_PENDING | 키 결합 불일치, 잠긴 동시 처리, 해당 초안의 앞선 성공. 이전 개별 키로 04 결과 확인. 다른 입력의 성공을 지금 입력의 성공으로 표시하지 않는다 |
| 04 result·05/06 410 RESULT_EXPIRED, 503 RESULT_UNKNOWN | 확인 기한 종료 또는 결과·commit 불명. 현재 목록과 알려진 ID 재조회. 성공 추정·자동 새 생성 금지. 일시 불명은 원 키로만 확인 |
| 전체 429 RATE_LIMITED, 503 READ_FAILED, 500 INTERNAL_ERROR, 변경 503 WRITE_FAILED | 읽기·계산·무결성 장애와 0건을 구분한다. 확실한 rollback에서만 동일 입력 Retry. 응답 유실·파싱 오류·타임아웃은 04 result 먼저. GET만 다시 실패하면 이미 성공한 POST/PUT 재실행 금지 |

C05 봉투의 충돌 예시. 내부 판본·원문·DB 오류 상세를 반환하지 않는다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","field":"expectedRevision","retryable":false}
```

- User 허용 Origin 정확 일치, 같은 출처 GET의 Origin 생략만 허용, 쓰기는 Origin 필수. 외부 링크 유입과 외부 Origin의 API 읽기를 구별한다. OPTIONS는 인증 없이 출처·경로별 GET/POST/PUT와 해당 헤더 이름만 검사한다. 같은 04 경로에서는 결과 헤더 이름까지 허용하되 실제 GET에서 view별 값을 엄격히 대조한다. 07은 App 헤더 없는 공개 집합만 허용한다. Vary: Origin, Access-Control-Expose-Headers: X-Request-Id. 추적 누락은 재명령 사유가 아니다. TLS, no-store, CDN·프록시·서비스 워커 영속 캐시/교차 계정 병합 금지. 공개 URL은 허용 경로와 표시 조건만 사용하고 Referrer-Policy no-referrer, noindex, CSP의 스크립트·이미지 출처 제한과 frame-ancestors 차단. 문자열은 텍스트로 렌더, 색은 검증한 hex만, 파일명·location·설명을 HTML·실행 링크로 쓰지 않는다.
- 공개 날짜를 반복 비교하면 업무 시간대를 추측할 수 있다. 현재 안내용 후보 이외 일정/제외 원인·실시간 busy·사람 식별자를 숨긴다. 존재/비가용 판정은 균일하게 응답하고 잘못된 ID·월·지원 외 시간대는 계산 전 차단한다. W/Y·출처별 처리량, 동시 계산·요청/응답 크기·실패 반복을 제한한다. 로그인·영속 방문자 추적을 추가하지 않는다. 이름·전화·장소·회사명·초안·파일은 업무 저장 및 백업의 접근·암호화 범위, D의 키는 별도 관리 대상이다. 보존·파기·정책·실측은 [미결](../../OPEN_QUESTIONS.md#q524) 참조.
- event key는 04 `onehand.scheduling.events.list/detail/proposal/result` 중 해당 마지막 단어 하나, 05 `onehand.scheduling.events.create`, 06 `onehand.scheduling.events.replace`, 07 `onehand.scheduling.slots.event/month` 중 해당 하나에 .succeeded/.failed, 변경 재생만 .replayed를 붙인다. structured logger port로 조회 성공 debug, 변경 commit·재생 info, 예상 취소 debug, 검증·경합·접근 거절 info/warn, 저장·조회·계산 장애와 무결성 실패 error. requestId·operation·status·안전한 내부 상관 ID·집계량·소요·재시도 가능성만. 토큰·쿠키·명령/문맥/결과 헤더·지문·사용자 원문·이메일·슬롯·시각표·파일명·URL·stack·요청 전체를 브라우저/프록시/APM/오류에서 제거한다.
- BE presentation은 RequestIdMiddleware·guard·resolver와 원시/구조 DTO·오류 매핑, Scheduling application은 인가·시간·유형·공개 조회와 TransactionContext 조정, domain은 규칙·판정, infra만 Prisma/SQL·저장소·시계 해석을 담당한다. Auth·Workspace·Assets 공개 port를 주입하고 Proposals가 Scheduling을 호출한다. 타 모듈 DB 직접 접근·역주입·T 내부 외부 호출 금지. class/interface `// 역할 :`, controller `// API :`, mapper 포함 함수 `// 기능 :`를 선언·데코레이터 위에, 흐름은 번호 한글 주석. DB는 [10절](../DB-SCHEMA/SCHEDULING.md#event-schema)과 SQL COMMENT를 대조한다.

### 실제 방문·입력 수명과 후속 시험

목의 usePublicBooking은 date 없는 monthKey로 받아 온 days[날짜] 배열 길이로 달력·날짜 선택과 시간 버튼을 함께 제어한다. live에서는 BookingCalendar와 selectDate가 **dates의 집합**으로 활성일을 확인한다. 빈 슬롯을 임의로 채우지 않는다. 날짜를 선택하면 date를 포함한 month를 다시 읽고 BookingSlots와 canSelect는 그 응답의 slots만 사용한다. 최신 event의 expectedRevision·방문·표시 zone·월·date(없음 포함)·시계 경계·요청 순번이 맞고 asOf가 역행하지 않을 때만 dates와 선택일 결과를 함께 교체한다. 월 응답만으로 일별 결과를 덮거나 표시 시간대가 바뀌기 전 선택을 자동 이월하지 않는다.

- **최초·정규화**. event 성공 전에 retained의 이전 공개명·로고·헤더를 새 대상의 현재 값으로 쓰지 않는다. 동일 대상도 404·권한/무결성 오류이면 즉시 격리한다. 정규 경로 교체는 검증한 zone/month/date만 보존하고 외부 URL·미지 키를 그대로 반사하지 않는다. 중복·잘못된 조건은 오류와 초기화로 보내며 첫 값만 취하지 않는다. date·month 모두 없으면 서버에 생략해 첫 응답의 timeZone·month를 사용한다. 이 생략 문맥과 명시 월은 별개로 관리한다. 날짜 변경 시 date 포함 응답에서 해당 날짜가 dates에 있는지와 slots 비어 있음이 일관돼야 한다. 빈 달 안내도 Object.keys(days) 대신 dates.length로 판정한다.
- **슬롯 클릭**. 목의 context에 dataUpdatedAt이 있어 선택 직전 다시 읽으면 클릭을 낸 context 자체가 바뀐다. live는 확인 대기 중 방문·W/Y·기대 판·V·월·날짜·startAt·endAt·양 끝 원 offset과 요청 순번만 일시 고정한다. 이전 GET과 병합하지 않고 date 포함 월을 한 번 조회한다. 다른 클릭·방문·날짜·판 전환이나 새 요청에 추월되면 폐기한다. 해당 응답에 같은 UTC 시작·종료와 양끝 offset이 여전히 있을 때만 **새 관찰 문맥에서** 선택 표시한다. 재확인 결과를 다시 클릭으로 보내지 않는다. 실패하면 선택 성공을 표시하지 않고 월 재조회만 허용한다. 같은 01:30 표시라도 UTC가 다르면 대체하지 않는다. 언어별 표시는 양 끝 instant에 각각 응답 offset을 더한 뒤 UTC 성분으로 포맷해 브라우저 zone 규칙을 중복 적용하지 않는다.
- **저장 후 조회**. 05/06 응답의 대상·예상 결과 판과 일치한 최초 결과만 committed로 잠근다. 요청 전 시작된 GET과 합치지 않는다. ID가 같아도 확인한 판보다 낮은 카드·detail·늦은 placeholder는 완료 근거가 될 수 없다. 새 조회가 실패하거나 ID가 없거나 권한이 바뀌면 저장과 확인 실패를 따로 표시하고 그 화면의 이전 복사·링크·Retry를 무효화한다. 완료한 쓰기를 재호출하지 않는다. 저장 중 들어온 미확정 IME·이미지·후속 편집은 전송 snapshot에 합치지 않고 같은 유효 방문에서만 분리해 대조한다.

- **공개 화면의 선행 오류**. 07 event와 month 어느 쪽이든 404이면 제목·전화/장소·이미지·헤더와 선택을 즉시 내리고 임시 URL을 해제한다. 공개 403도 표시를 닫는다. 409이면 오래된 event와 월을 함께 비우고 event부터 한 번 새로 읽는다. 503은 내부 손상과 계산 일시 실패를 외부 코드로 식별할 수 없으므로 공개 필드를 가리고 event 재확인 뒤 같은 판일 때만 해당 월 조회를 다시 허용한다. 같은 방문에서 event를 계속 표시해도 되는 경우는 월의 입력 오류·요청 제한처럼 독립성이 명확한 경우다. 로고 바이트만 실패하면 해당 이미지부터 내리고 02의 403/404면 이전 event를 다시 확인하기 전 참조를 재사용하지 않는다. 이미 전달된 정보는 회수할 수 없다.

| 화면·트리거 | FE 상태와 전환·실패 후 조작 |
| --- | --- |
| /app/scheduling 및 /app/pending/booking·scheduling 복귀 | page가 route guard와 방문 키를 소유한다. 01 status false는 안내, 연결만 있고 유형 0이면 빈 목록. 01과 04의 실패를 미연결로 합치지 않는다. connect·calendars는 5-23, upgrade는 정적 안내다. 새 유형은 first와 O를 확인하고 한 번만 초기화한다 |
| scheduleView | 없음은 목록. connect/calendars/new/upgrade에 eventType 금지, edit/share/delete-info에는 하나 필수. 목의 params.get 첫 값·빈 값 무시 위험을 보완해 중복·미지원·공란·타 W 거절, 닫으면 두 키만 정리하고 안전한 이전 문맥으로 복귀한다. share는 N 카드, edit는 O. delete-info는 카드 버튼이 O 전용이지만 목 직접 URL은 selected만 있으면 정적 설명이 열린다. live도 이 안내로 새 권한을 만들지 않는다. 삭제·upgrade 설명에서 쓰기·결제 없음 |
| Details→Availability→Advanced→Branding | useEventEditor의 base·latest·phaseId. 신규는 현재까지, 편집은 모든 설정 검증 후 첫 오류 단계로 이동한다. useAvailabilityCalendars가 별도로 useScheduling을 구독하므로 01 choices를 직접 소비한다. 부분 로딩·목록 판 혼합은 저장 불가. 닫힌 패널·삭제된 구간·이전 단계 handler는 무시, 재조회 중 기존 초안·오류·원래 선택과 비가용 참조를 보존한다 |
| 색·로고 | CustomColors 열기와 적용/취소 분리. 파일 재선택은 이전 판독 폐기, 이미지 처리 중 단계 변경·제출 제한. 실패한 마지막 파일만 Retry. 판독 취소는 기존 로고 유지, 제거만 명시 null. bitmap.close와 Object URL 해제, 이탈·권한 회수·재선택 뒤 늦은 완료/실패/finally 폐기 |
| Finish/Save | 실제 버튼·Enter·onSubmit 모두 중복 가드. latest 복사와 대상·기대 판·명령 입력을 첫 유효 제출에서 고정한다. attempted·pending 중 추가 편집 금지. 실패 후 같은 입력 Retry와 Edit inputs를 분리한다. 보정 초안·이전 키·미확정 입력은 분리한다. 목 create 재조회가 현재 행, save 재생이 최초 사본이라는 차이를 live에서는 D의 최초 결과와 04 최신 조회로 통일한다 |
| 201/200 뒤 | saved에 ID·판을 고정하고 04 카드/목록·해당 detail·proposal 선택지와 해당 07 event/month 및 이전 로고 조회를 무효화한다. 완료창은 ID로 현재 경로 확인 뒤 표시·열기, 수정은 확인 후 목록의 해당 카드와 알림으로 복귀한다. loading·실패·저장했으나 현재 확인 불가 구분. Retry는 조회만, 더 큰 최신 판은 현재 표시로 구분한다. 규칙/개인 설정/다른 유형은 수정하지 않는다 |
| 공유·목록 | eventTypePath로 현재 origin의 절대 링크를 만든다. useEventCopy는 현재 방문에서만 Clipboard 성공을 알리고 실패는 재시도·직접 선택 가능한 읽기 전용 URL로 복귀한다. 복사 뒤 slug 변경은 예전 주소에서 replace. 새 링크 열기 후에만 07, 복사·알림 해제·공유창 닫기 자체는 HTTP 없음 |
| 공개 방문 | usePublicBooking과 BookingCalendar/Slots. event 실패는 event부터, 같은 대상의 월 계산 일시 실패는 월 Retry. 아래의 접근·판 오류가 우선한다. 중복 zone/month/date·틀린 달력일은 월 호출 차단, 초기화는 세 키만 replace 제거한다. 월±1은 date 해제, 날짜 선택은 현재 dates만, zone 변경은 month/date를 유지하고 새 결과를 검사한다. 뒤/앞·새 방문·관찰 판 교체·현재 조건 밖의 UTC 선택은 폐기한다. 선택은 조건부 로컬 표시이며 서버 변경 없음 |
| 공통 이탈·재진입 | 취소·Escape·뒤로가기·다른 ID/설정/공간으로 이동 시 요청·리스너·구독·타이머·초점 예약 정리. 미저장 편집기는 실제 방문 종료 시 폐기하고 새 방문에서 자동 제출하지 않는다. history 동일 URL도 별도 방문, 자기 slug replace만 현재 정규화 문맥으로 잇는다. 확정 여부가 불명인 키는 같은 권한의 문서 메모리에서 분리 확인, 권한 회수·종료 시 비밀·임시 입력 파기. abort가 서버 rollback은 아니다 |

- User app/provider가 모드·인증·방문·시계를 조립하고 page가 공개 feature와 경로, hook이 TanStack Query와 편집 상태, component가 제어 props와 콜백, adapter가 DTO·오류·목 변환, 공통 client가 bearer·전송을 담당한다. 현재 useState/ref 편집기다. 복잡한 입력의 RHF·Zod 적용 시에도 비활성 값 보존과 원시 문자열 검사를 검증한다. Admin 독립 앱에 새 호출 없음. 조립 실패·지원 밖 모드는 차단하고 mock은 정적 자원·개발 HMR 외 네트워크 0을 후속 확인한다. live 장애 시 표본 대체·이중 쓰기 금지.
- query key는 모드·현재 계정/세션 세대·W/M/판·대상·방문·view·페이지·관찰 판·표시 조건·분 경계를 필요별로 구분한다. result는 원 키 대신 요청별 비밀 아닌 메모리 핸들, 병합·영속 금지. gcTime=0, retry=false인 목과 같이 retained/placeholderData는 같은 문맥의 표시만 유지한다. ready는 최신 성공·fetch 종료·실제 데이터, prepared는 최초 준비 여부, editable은 현재 역할과 유효 상태까지 필요하다. 01의 선택만 바뀌면 이후 신규 기본값만 갱신, 관찰·권한 변경 때 해당 01/04/07·제안 가용성과 로고를 다시 확인한다. 다른 문서의 변경은 재방문·포커스·재조회 시 확인하며 실시간 전파를 약속하지 않는다.
- AbortSignal을 store 대기와 HTTP까지 잇고 entry.key·contextRevision·version·phase·요청 순번을 성공/실패/finally/Retry·알림마다 비교한다. normal/empty/read-error/write-error/slow/denied, callback-error는 5-23 가상 연결 실패로 분리한다. reset은 이전 작업 폐기, 유효한 publish는 초안을 덮지 않는다. 실제 세션·서버 자료를 목 초기화로 삭제하지 않는다.
- 한국어 기본·일본어·영어 전환은 입력·키·선택·시간대·시계를 유지한다. 조합 중/종료 직후 Enter·229와 중복 제출 차단, label·aria-invalid·describedby·status/alert·아이콘 이름·button type 명시. 소유한 초점만 첫 오류/저장 실패/완료 제목·삭제 후 이웃·현재 카드/트리거로 돌린다. 외부 초점을 뺏지 않는다. 키보드·터치·320/375px·200%·대비·reduced motion·실제 OS 클립보드는 후속 검증한다. FE 변경 함수에 한글 `// 기능 :`와 번호, 비자명한 제약 `// 이유 :`·모호한 소유 `// 의미 :`를 사용하고 복합 익명 처리 분리·임시 console 금지.

<a id="api-scheduling-08"></a>
## API-SCHEDULING-08 — 연결 캘린더 선택 저장

- **연결 요구·관계:** [REQ-SCH-001](../../FUNCTIONAL_SPEC.md#fn-req-sch-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-001)
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/calendar-connections/:connectionId/selection` · N+O, 현재 W에서 유효하게 위임된 해당 연결. 설정창 select 변경, SelectCalendar가 조정한다. 5-24 유형 편집은 이 API를 호출하지 않는다.

| DTO·위치 | 필드·타입 | 조건 |
| --- | --- | --- |
| CalendarSelectionRequest.body | calendarId:ID, expectedRevision:R, expectedCatalogRevision:R, expectedChoiceOrder:R | 같은 연결의 대상 I와 manage의 revision·catalogRevision·choiceOrder 필수. 서버 결정 필드·타 연결·배열·선택 해제 null 금지 |
| CalendarSelectionResult 200 | connectionId:ID, selectedCalendarId:ID, revision:R, choiceOrder:양수, changed:참 | 최초 적용한 대상·선택·판본·이 소속의 적용 순번과 변경 여부. 목록과 외부 자격 미포함 |

현재 권한과 K 결과 우선 → 새 실행의 T1에서 대상과 기대값 결합 → T2에서 잠근 C·I 귀속/적격과 **판본 3개 모두** 검사 → 값 비교 → 공동 확정. 단일 U 후보에서 K가 필요한 T로 보완했다. 새 선택은 해당 C의 선택과 변경자·시각·revision을 1회 변경하고 필수 변경 이력·K 공동 확정. 같은 값은 **C/I UPDATE 0, 변경 이력 0**, changed=false의 K와 소속별 순번만 확정한다. 외부 호출·outbox·유형 변경 없음. 선택 순간 구 판본이면 값이 같아도 409다. 다른 연결 C는 잠그거나 갱신하지 않는다.

T2의 낡은 기대값과 동일 선택을 나누는 이유는 A1→A2→A1 뒤 처음 화면의 A1 재확인이 새 뜻으로 처리되는 것을 막기 위해서다. 변경과 no-op 모두 같은 M/C의 다음 순번을 쓴다. **도착한 명령에만** 적용된다. 원래 A1을 그대로 두고 창을 닫거나 change가 발생하지 않은 클릭은 선행 A2의 실행을 취소하지 않는다. 요청 중인 행의 뒤 입력은 브라우저 초안으로 분리한다. 새 값을 제출하려면 현재 선택과 원 결과를 확인하고 판본을 다시 관찰한 뒤 사용자 확인을 받는다. 결과가 아직 unobserved이고 사용자가 새 입력을 명시하면 같은 기대값 경쟁에서 하나만 적용되며 충돌자는 최신 표시와 희망값을 함께 둔다. 옛 명령에 새 판을 대입하지 않는다.

예시 path의 connectionId는 03 결과와 같다. 서로 다른 제출 키로 변경 후 같은 값을 명시 재선택한 예시다.

```json
{"calendarId":"53000000-0000-4000-8000-000000000002","expectedRevision":0,"expectedCatalogRevision":0,"expectedChoiceOrder":0}
```

```json
{"connectionId":"52000000-0000-4000-8000-000000000001","selectedCalendarId":"53000000-0000-4000-8000-000000000002","revision":1,"choiceOrder":1,"changed":true}
```

```json
{"calendarId":"53000000-0000-4000-8000-000000000002","expectedRevision":1,"expectedCatalogRevision":0,"expectedChoiceOrder":1}
```

```json
{"connectionId":"52000000-0000-4000-8000-000000000001","selectedCalendarId":"53000000-0000-4000-8000-000000000002","revision":1,"choiceOrder":2,"changed":false}
```

다른 Owner가 이후 첫 달력으로 변경한 뒤에도 원 no-op 키의 `01?view=result`는 다음과 같다. 현재 선택은 첫 달력 revision 2다.

```json
{"view":"result","status":"applied","operation":"SELECT","httpStatus":200,"result":{"connectionId":"52000000-0000-4000-8000-000000000001","selectedCalendarId":"53000000-0000-4000-8000-000000000002","revision":1,"choiceOrder":2,"changed":false}}
```


<a id="calendar-errors"></a>
## 5-23 공통 오류와 관측

[C05](COMMON.md#errors)의 신규 응답 `{statusCode:int,error:string,field?:string,retryable?:boolean}`. field는 공개된 입력 필드명 하나만, retryable은 같은 전제에서 재시도 가능한지의 힌트다. 생략 시 자동 재시도 금지. operation이나 외부 자격의 성공 여부는 HTTP 오류만으로 확정하지 않는다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","field":"expectedRevision","retryable":false}
```

| 해당 계약 | HTTP와 error | 남는 값과 복귀 |
| --- | --- | --- |
| 전체 | 400 VALIDATION_FAILED, INVALID_RELATION(이미 허용된 범위의 모순), 401 AUTH_REQUIRED·SESSION_EXPIRED, 403 AUTH_ORIGIN_DENIED·FORBIDDEN, 404 NOT_FOUND(없는/타 W·타 C·타인의 T) | 형태 거절은 새 K 없음. 타인 결과는 현재 M의 K만 검색. 접근 상실 즉시 사용자 범위 자료·표시 제거. 같은 로그인 refresh라도 동일 키·입력·대상 확인 |
| 01 | 503 READ_FAILED(원본 손상 포함), 409 STATE_CONFLICT(세부 목록 부적격), 409 REVISION_CONFLICT(재확인 중 목록 변경 지속) | 0건이나 미연결로 표시하지 않는다. 해당 GET만 다시 시도하거나 그룹의 사유 확인 |
| 02·03·08 | 409 REVISION_CONFLICT(세대·목록·시도·선택·순번), STATE_CONFLICT(마감·종결·거절·상태·적격 변경), 02 ATTEMPT_ACTIVE | 이 요청의 신규 적용 없음. 기존 서버 결과와 초안을 분리해 최신 상태에서 재확인, 값 자동 덮어쓰기 금지 |
| 변경·result | 변경의 409 IDEMPOTENCY_MISMATCH·OPERATION_PENDING, 양쪽의 410 RESULT_EXPIRED, 503 RESULT_UNKNOWN | 원 키 결과부터 확인. 불명·마감이면 새 요청으로 대체하지 않고 최신 manage와 대조. 수동 판단/대사 불가 시 중단 |
| 02·03 | 502 EXTERNAL_UNAVAILABLE(잘못된 외부 결과), 503 EXTERNAL_UNAVAILABLE(경로 미준비·일시 장애) | 승인·달력 확인 실패는 연결 성공 아님. 03 cancel의 내부 중단에는 외부 성공을 요구하지 않는다. 외부 효과 의심 시 manage의 진행 상태 확인, 재교환 금지 |
| 02·03·08 | 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE | JSON 원시 크기·매체형 검사. 초안을 보존하고 정상화 후 사용자 제출, 이전 명령 결과는 별도로 확인한다 |
| 전체 | 429 RATE_LIMITED, 500 INTERNAL_ERROR, 변경은 503 WRITE_FAILED(로컬 미확정 확인), 503 RESULT_UNKNOWN(확정 불명) | 제한 후 조회부터. T2 실패는 K 결합 보존. 성공 body 유실·비정상 DTO·abort도 결과 확인 우선 |

[C09](COMMON.md#observability). `onehand.scheduling.` 뒤에 01 connections, 02 connect, 03 connectionAction, 08 selectCalendar, 서버 판정 connectionEvidence를 붙이고 .succeeded(조회·no-op debug, 적용 info), .failed(검증·권한·경합 warn, 내부 장애·상충·불명 error), 적용 응답 재생만 .replayed(info)를 붙인다. application의 logger port에서 요청 ID·허용 view/action·공급자 구분·안전 코드·확정 상태·재시도 가능성·소요 구간만 구조화한다. 예상 취소는 debug, 이력 ID가 필요한 대사는 권한 분리한 보안 기록을 사용한다. 인증·쿠키·원 제출/결과 키·지문·경로 변수·계정·달력명·외부 ID·본문·query·provider 응답·원 오류를 프록시·로그·metric·trace·APM·FE 진단에서 제거한다. 필수 업무/보안 이력은 [동일 T](../DB-SCHEMA/SCHEDULING.md#calendar-locks)에서 보호한다.

<a id="calendar-fe"></a>
## 화면·수명·전환

[store](<../../../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>)의 read/linkCalendar/selectCalendar를 feature adapter 경계에서 나눈다. 04의 유형 목록과 01의 연결 상태는 서로 다른 성공·오류를 유지한다. mock의 ready와 publish를 실제 서버 commit이나 공급자 확인으로 간주하지 않는다. live 미구현/오류를 표본으로 대체하지 않는다. 조립 지점에서 mock은 정적 자원·개발 HMR 외 업무망을 쓰지 않고 live는 설정된 User API만 쓴다. 미지 모드·이중 쓰기·Admin 교차·개발 제어는 차단한다. 현재 짧은 연결 입력은 useState/ref다. 복잡한 유형 편집의 React Hook Form·Zod 전환 여부는 5-24가 실제 소비 기준으로 확인한다. Admin의 폼 도구나 언어 지원을 추정하지 않는다.

| 현재 화면·동작 | live에서 호출과 보존 |
| --- | --- |
| /app/scheduling, 이전 pending 경로에서 전환 | 신선한 01 status. false는 미연결 안내, true는 04 목록으로. 유형 0건과 연결 없음 분리. O의 연결 관리 진입·미완료 복귀에는 manage를 읽는다. 기존 연결이 있어도 새 시도 실패만 표시 |
| scheduleView=connect | Owner만. 최초 provider 미선택·sample-primary·동의 해제. Google과 동의 필요. Apple·Office 365·Exchange·Outlook.com은 사용 불가 안내다. 선택 계정 setter를 화면에서 호출하지 않는다. live는 02→승인된 경로→manage→03→manage/status. 최초 유효 제출 후 원 입력 고정·중복 차단. 진행 중·실패·취소·보류를 연결 성공으로 표시하지 않는다 |
| calendars | O의 manage와 행별 choices. 선택 중 해당 행을 보호하고 이전 화면 값·미확정 희망값·성공 결과를 분리한다. 08 변경이면 manage·choices와 미사용 신규 기본값을 무효화한다. no-op은 publish 없이 성공 순번을 반영하고 원 화면 복구가 필요할 때만 GET. 다른 연결·유형을 수정하지 않는다 |
| new / edit | Owner, 연결 있음과 유효 후보 확인. 신규는 choices.first를 한 번 복사, 기존은 04 저장값. 가용 시간 제어는 별도로 같은 choices 구독. 초안의 명시적 변경만 받는다. live URL 생성은 연결 ID를 콜론 분할하는 표본 방식 대신 현재 W를 사용 |
| share / delete-info / upgrade | 기존 유형 공유·삭제 안내/업그레이드 안내만. edit·share·delete-info는 W 안의 eventType 하나 필요. 안내가 연결·예약·삭제를 실행하지 않는다. 공개 예약은 07 전용, 01과 자격을 넘기지 않는다 |
| 잘못된 직접 URL | 목은 searchParams.get 첫 값과 분기별 검사로 경고와 창이 겹칠 수 있다. live는 scheduleView 미지정이면 기본 목록, 빈 값·중복·알 수 없는 값·잘못된 eventType 조합은 보조 요청 전 차단, 안전한 목록 복귀. eventType은 위 세 분기만 허용. 정상 전환은 관계없는 안전 query·hash·state 보존 |

- 연결창과 설정창은 현재 같은 닫기 흐름으로 돌아간다. 설정 select는 모든 행이 mutation.pending 동안 비활성이고 일반적인 같은 값 클릭은 change가 없을 수 있다. 08 no-op 예시는 명시 요청이 실제 도착한 경우다. denied는 읽기부터 차단한다. 목의 실패 주입은 시나리오당 첫 해당 작업, 시나리오 교체는 원본 보존·세대 갱신, 명시 reset만 원본 초기화다.
- useCalendarConnection의 latest는 미제출 변경만 반영한다. attempted·intent·closed로 유효 제출 뒤 변경, 종료 뒤 지연 재시도를 막는다. store는 wait 전에 targets를 고정하고 성공 때 completed를 기억한다. 목 재생은 현재 연결을 찾으므로 과거 선택 재현에는 부적합하다. normal, empty(읽기만 빈 표본·연결 차단), read-error, write-error, callback-error(삽입 전 오류), slow(1500ms, 일반 120ms)의 모의 실패/지연은 운영 오류 계약과 분리한다. 같은 값은 목의 변경 실패 주입·버전 증가·publish를 거치지 않는다.
- useScheduling의 key는 현재 scope·preview 판·contextRevision·store.version·entry.key를 반영한다. retry=false, gcTime=0, refetchOnMount=false. 남아 있는 성공 데이터는 표시용이며 현재 요청 성공·placeholder 아님·fetch 종료 전 변경을 막는다. live는 사용자·세대·W/M/판·방문·view·대상·페이지별로 같은 GET만 병합한다. result는 메모리의 개별 요청으로 분리하고 원 키를 query key·영속 캐시·URL·history·분석에 두지 않는다. 서로 다른 O·판본·탭의 저장 요청 병합 금지.
- 02/03 적용 뒤 manage, 완료 뒤 status·choices·유형 표시 가능 상태를 재조회한다. 03 재확인도 다른 O의 관찰을 낡게 만들 수 있다. 편집 중인 유형은 보존한다. 변경 후 GET만 실패하면 성공 ID·당시 결과와 실패 표시를 함께 유지하고 GET만 Retry한다. 결과 불명은 result→현재 관리값 순서다. 외부 이동으로 키를 잃으면 원 시도 관리만 가능하다. 편집 초안을 외부 URL에 싣지 않는다. 동시 모달 경로를 막고 이탈 시 미저장 유실을 안내하며 문서 소멸 후 복원은 보장하지 않는다.

- 호출자 모달의 생존과 분리한 User 앱 메모리에 같은 로그인·W/M/A 내 미확인 키와 고정 입력·직전 성공을 작업별로 구분한다. 방문 종료 시 제어·알림·이전 Retry는 폐기하고 재진입 때 **조회만** 새 방문에서 시작한다. 권한이나 로그인 문맥 상실 시 비운다. 키가 없으면 manage의 본인 시도·현재 선택만 확인한다. 재로그인 결과 조회는 원 키를 안전하게 제시할 수 있을 때의 서버 권한이다. 브라우저가 유실된 키를 복구해 준다는 보장은 없다.
- 상태·목록·옵션과 초안의 수명은 다르다. C의 hold/revoked/expired/unavailable 및 접근 회수에서 이름·옵션·이전 선택 제어를 즉시 숨긴다. 일시 조회 오류는 실패 안내와 Retry를 제공한다. 허용을 재확인하지 못한 이름·선택지는 가리고 미확정 입력은 현재 권한 문맥에서만 분리 보존한다. 시도 상태가 바뀌면 해당 manage와 진행 확인만 다시 읽는다. 재확인·격리는 해당 C의 선택지와 유형 가용 여부, 필요한 경우 제안 후보 표시도 무효화한다. 08로 기존 유형·제안 설정을 쓰거나 일괄 무효화하지 않는다. no-op도 해당 M의 이전 순번 캐시를 폐기하며 적용 결과를 현재 관찰로 간주하지 않는다.
- 닫기·Escape·뒤/앞·동일 URL 재진입·다른 모달·reset은 방문 키와 epoch를 갱신하고 AbortSignal.any로 취소한다. 로그인/공간/소속 변경은 이전 자료를 폐기한다. 늦은 성공·실패·finally·알림·Retry 모두 현재 세대와 대상을 확인한다. 명시적 취소는 원 T가 확인되면 03 cancel, 요청 불명은 result부터. 창만 닫기·이탈·로그아웃은 서버 중단 보장 없음. 재진입 시 해당 O의 미종결부터 확인한다.
- 언어 변경은 입력·동의·키 보존, 메시지만 다시 번역한다. IME 조합·keyCode 229·compositionend 직후 microtask까지 Enter 확정을 막는다. 첫 오류 제어 또는 실패 alert, 모달 종료 뒤 유효한 호출자·목록 기본 버튼(.scheduling-primary)·Retry 순으로 초점을 복구한다. 외부로 옮긴 초점은 빼앗지 않는다. 한국어 기본·일본어·영어, 좁은 폭·확대·키보드·터치·reduced motion·읽기 순서·label과 오류 연결·아이콘 이름·button type·이중 확정은 [실행 인계](../../EXECUTION_PLAN.md#stage5-23-draft-20261228) 대상이다.
- [C10](COMMON.md#comments) 적용. BE는 선언·데코레이터 위에 한글 `// 역할 :`, `// API :`, 내부 함수와 단일 mapper에도 `// 기능 :`, 인가·잠금·교환·재검사·확정은 번호 순서로 설명한다. FE는 컴포넌트·hook·adapter·handler 위 `// 기능 :` 한 문장, 비자명 제약은 `// 이유 :`, 모호한 소유는 `// 의미 :`와 번호를 쓴다. 부작용 callback은 이름 있는 함수로 분리하고 console 출력은 남기지 않는다. DB 설명은 [물리 사전](../DB-SCHEMA/SCHEDULING.md#calendar-schema)을 따른다.

### 3차 재검토 · 여러 응답을 이어 보는 경우 (draft)

1. 01에서 Option 페이지끼리는 connectionId·catalogRevision·usableUntil·total과 ID 집합을 검사한다. Option에 없는 상태는 처음 읽은 Group과 수집 후 다시 읽은 해당 Group의 status·selectedCalendarId·catalogRevision·usableUntil로 대조하고, 관리 시 Managed의 revision·해당 M의 choiceOrder까지 비교한다. 최초에 복사한 사용자의 선택은 덮지 않는다. 선택 변경은 catalogRevision을 바꾸지 않을 수 있다. 응답 간 불일치·기한 경과·권한 회수 시 이전 이름과 제어를 숨기고 해당 범위를 첫 페이지부터 재조회한다. 동시 변경이 계속되면 자동 반복을 멈추고 재조회 안내를 준다. 순번은 해당 M의 명시 08에만 쓰며 다른 M으로 이어받지 않는다.
2. 04의 목록은 각 요청 시점 관찰이다. 같은 total만으로 다중 페이지의 같은 시점을 증명하지 않는다. 직접 편집은 해당 ID 상세를 새로 읽고 05·06은 전체 입력의 C/I·승인·판을 재검사한다. 07의 날짜 선택은 **그 응답의** asOf·minDate·maxDate·dates·slots를 한 번에 교체한다. 같은 Y 판이어도 lead 경과·현지 자정으로 앞서 보인 날짜가 없어질 수 있다. 이전 요청 순번·다른 월/표시 zone·다른 판의 결과를 합치지 않는다. 선택이 사라지면 기존 선택을 해제하고 현재 월로 복귀한다. 거절·조회 실패를 빈 슬롯으로 표시하지 않는다.
3. 반복 현지 시각은 UTC 시작·끝을 항목 식별에 쓰고 offset까지 읽을 수 있게 한다. 시간대·언어 전환 시 표시 문자열은 식별자가 아니다. 실제 외부 일정을 읽지 않는 현행 후보에 busy 차감·예약 확정을 추가하지 않는다. 외부 일정 실패를 빈 일정으로 대체할 근거도 없다.

**같은 벽시계 안에서의 재선택**. 2026-11-01 뉴욕 01:30 두 후보(05:30Z·06:30Z) 중 첫 후보를 가리키던 화면에서 lead 경계가 첫 후보를 지나면, 두 번째 후보의 현지 시분이 같아도 선택은 해제한다. offset·UTC를 버린 표시명으로 대체 선택하지 않는다. 종료가 00:00인 구간은 마지막 실제 분의 현지 날짜로 검사하고 표시 zone이 바뀌면 UTC 시작이 속한 표시 월·일을 다시 구한다.
