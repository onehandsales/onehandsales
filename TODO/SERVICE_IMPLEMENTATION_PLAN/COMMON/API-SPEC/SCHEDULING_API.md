# SCHEDULING API

2026-12-28 KST · **draft · 5-23 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. 5-24는 윤곽 유지. [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-23-review-20261228)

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

2026-12-28 KST · **5-23 별도 검토·보완 완료** · draft. 01~03·08 신규 HTTP, [D11](../DB-SCHEMA/SCHEDULING.md#calendar-source). 아래 04~07은 5-24 소유의 기존 윤곽으로 **상세 미작성**이다. 위 표의 경로와 [공통 계약 C01~C14](COMMON.md#architecture)를 적용한다. [현재 BE](../../EXISTING_BACKEND.md#calendar-baseline)에 등록된 Scheduling controller는 없다.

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
| header | X-Request-Id?:string, Content-Type:application/json | 추적 ID만 선택. 공백 제거 후 안전한 ASCII 영숫자·점·밑줄·하이픈 1~128, 미제공/부적합 시 서버 UUID. 제출 키·결과 키와 같은 값은 추적에 재사용하지 않는다. Content-Type은 JSON 쓰기에 필수 |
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

## 5-24 · 예약 유형과 공개 슬롯 (기존 윤곽, 상세 미작성)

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
