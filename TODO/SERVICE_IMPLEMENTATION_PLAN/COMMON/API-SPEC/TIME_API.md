# TIME API · 시간 기록·타이머 저장·보고

2026-12-26 KST · **5-12 별도 검토·보완 완료** · 계약 draft · [작업 단위](../../DETAILED_DESIGN_PLAN.md#unit-5-12) · [DB](../DB-SCHEMA/TIME.md#time-ownership) · [작성·자체 점검](../../EXECUTION_PLAN.md#stage5-12-draft-20261226) · [별도 검토](../../EXECUTION_PLAN.md#stage5-12-review-20261226)

2026-12-17의 별도 검토·보완 완료는 4단계 윤곽 이력이다. 5-12에서 두 후보를 상세화했다. 현재 User Web은 목 프로젝트 배열·기기 실행을 사용한다. [기존 BE 대조](../../EXISTING_BACKEND.md#time-backend)에서 대응하는 전용 controller가 없어 둘 다 신규다. 단일 TimeTracking application이 조회와 저장을 각각 조정한다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-TIME-01](#api-time-01) | 시간 목록·보고·연결 합계 | `GET /api/workspaces/:workspaceId/time-entries` | 신규 |
| [API-TIME-02](#api-time-02) | 수동 시간 또는 멈춘 타이머 기록 확정 | `POST /api/workspaces/:workspaceId/time-entries` | 신규 |

<a id="time-wire"></a>
## 공통 전송·접근

[공통 C01~14](COMMON.md#architecture)와 [NAV 접근표](NAV_API.md#work-rights), [거래·재검사](../DB-SCHEMA/TIME.md#time-atomic)를 적용한다. W는 작업공간, M은 현재 요청자의 소속, P는 프로젝트다. ID는 소문자 표준 UUID, D는 1900-01-01~9999-12-31의 YYYY-MM-DD 실제 달력일, I는 0 이상 안전한 JSON 정수, Sum은 합계 오버플로를 막는 선행 0 없는 십진 **문자열**(0은 `"0"`), bool은 JSON boolean이다. 물음표만 생략 가능하며 /null만 명시 NULL 허용이다.

| 위치·필드 | 타입·필수·예 | 검증과 의미 |
| --- | --- | --- |
| path workspaceId | ID 필수 `10000000-0000-4000-8000-000000000001` | URL의 W와 현재 접근 문맥·모든 부모 및 자식의 공간 일치 |
| header Authorization | Bearer App access 필수 | 5-2의 실제 계정·정상 기기와 세션·loginVersion 검사. 관리자·refresh·초대·challenge·공개 자격 불가 |
| header X-Workspace-Membership, X-Membership-Revision | ID, 0~2147483647 십진 문자열(예 `3`) 각각 필수 | NAV-01의 M 및 판본. 단일값·선행 0 금지(0 제외). JOINED와 User 귀속을 재검사한다. 낡으면 409 후 NAV 재조회. W.accessRevision은 무효화 기준이고 클라이언트 권한 증명이 아니다 |
| header Idempotency-Key | 02만 필수 UUID v4 | 한 제출 의도. 예 `90000000-0000-4000-8000-000000000009` |
| header X-Time-Result | 01 view=result만 필수 | 02의 원 키 UUID v4. 조회권·변경권 없음 |
| header Origin, X-Request-Id?, Content-Type | 허용된 User Origin, 추적 UUID 선택, POST는 application/json | Origin은 GET에서 동일 출처 증명 시만 생략. 추적값 누락/불신이면 서버 재발급, 중복 원 헤더 거절 |
| cookie, body, query | 쿠키·X-Auth-Context 없음. GET Body: 없음. POST query 없음 | TLS·credentials omit. App refresh 쿠키·제한 쿠키를 발급/교체/삭제하지 않는다. 갱신은 Auth 경로만 사용 |

- 허용 Origin·위조 요청 방어와 CORS를 분리한다. OPTIONS에 GET/POST 및 위 사용자 지정 헤더·Authorization·Content-Type을 허용하고 Vary: Origin, Access-Control-Expose-Headers: X-Request-Id를 적용한다. 성공·업무 오류는 application/json, Cache-Control: no-store, X-Request-Id다. 헤더를 읽지 못해도 저장을 반복하지 않는다. 현재 BE의 credentials 설정만으로 preflight·노출을 보장할 수 없다.
- 추적 middleware와 제한된 원문 검사에서 헤더 병합 전, query 디코딩 후, JSON escape 해석 뒤의 중복·숨은 속성·숫자 표기·본문 유무를 확인한다. GET은 빈 객체도 금지한다. AuthGuard·resolver → 전역 ValidationPipe → path ParseUUIDPipe와 명시 DTO/전용 pipe → controller → application 순이다. HTTP 구조 오류는 guard 전에도 중단된다. Nest 기본 파싱·전역 transform/whitelist/forbidNonWhitelisted만으로 원래 타입을 복원할 수 없다. 원 표현과 키 존재를 유지한 채 unknown에서 분기별 허용 키·타입·현재 또는 보존 규격을 검사한다. 필드 없는 query는 EmptyRequestPipe로 확인한다. 업무 쓰기는 인증·검증 통과 후에만 가능하다.
- 배열·중첩 객체·중복 파라미터·미정의/금지 키·빈 ID·NULL 대체·타입 강제 변환은 모두 금지한다. 문자열은 유효 Unicode에 NUL·단독 surrogate 금지, 길이는 JS UTF-16 단위다. FE 검사를 우회해도 서버가 같은 조건을 검사한다. 원 규격을 의도 잠금 뒤 재검사하며 이전 parser가 없으면 새 실행을 중단한다. 저장은 먼저 고정 외피(W·M·자격·키·전송 형식·안전한 원문)만 확정한다. 업무 body는 키별 규격을 찾기 전 최신 DTO로 강제 변환하지 않는다. 파기된 키는 기본 인가 후 410, 기한 내 미지원 보존 규격은 503으로 중단한다. 현행/보존 버전 검증을 통과한 다른 입력은 409, 형식 자체가 잘못된 입력은 400이다.

### 역할과 기록별 범위

| 대상 | 시간 읽기·기록 조건 |
| --- | --- |
| 일반 문맥(N) | W+현재 기능 자격. 전역 기록/보고는 N, 프로젝트마다 J와 해당 기록·수행자 식별·금액 열람권이 필요하다. 메모·표시 이름은 별도 허용값만 준다. 현재 소속으로 접근 가능한 프로젝트를 J로 표기한다. Owner(O)는 허용 P의 가입 참여자를 대리 입력할 수 있다. 비초대 일반 소속에 O를 부여하지 않는다. 목의 첫 Owner 탐색이나 팀원 ID 부재를 본인 식별로 쓰지 않는다 |
| Partner·Collaborator 초대 | Partner는 전체 P, Collaborator는 현재 SELECTED P만 J다. 전역 기록/보고는 허용하지 않는다. 프로젝트 협업 시간·작업 상세·대기는 각 허용 범위의 최소 투영, 입력은 가입 참여자 본인만. 프로젝트 표시가 다른 사람의 기록·메모·기본 요율을 일괄 허용하지 않는다 |
| 신규 수행자 | W의 활성 계정·현재 가입 M 중 DIRECT 또는 유효 SELECTED 또는 전체 참여와 현재 P 허용의 교집합. 역할의 J 한도를 DIRECT가 확대하지 않는다. 수동은 [TEAM-01 time](TEAM_API.md#api-team-01)의 membershipId, 타이머는 서버가 요청 M으로 결정한다. 담당자와 시간 수행자를 일치시킬 의무는 없다 |
| 과거·회수·관리자 | 과거 담당자/시간의 M·Actor로 현재 자격을 복구하지 않는다. 미수락·만료·정지·회수·다른 W·재가입 전 M으로 신규 기록 금지. 플랫폼 ADMIN·Team MANAGER 자격만으로 허용하지 않는다 |

일반 소속의 현재 본인 확인과 시간 사용 범위, 제한 문맥의 타인 기록·메모·초기 단가 공개는 [Q-003](../../OPEN_QUESTIONS.md#time-5-12) 근거가 부족한 경로만 차단한다. 미확정 범위에 전체 데이터를 보내 화면에서 숨기거나 임의로 0원을 채우지 않는다. 단가 제공이 허용되지 않으면 해당 timer 선택·시작·저장을 열지 않는다. 내역이 있는 P를 제한 없이 전체 보고에 포함하지 않는다. 일반/제한 모두 입력 자격과 기록 조회권을 따로 확인한다. 개인별 범위만 허용되면 원본 memberId=현재 M 조건부터 적용한다. 다른 수행자의 행을 보내서 FE에서 제거하지 않는다. 소속 종료 후 전체 이력을 볼 수 있는 사람의 합계에는 과거 허용 행이 남는다. 제한 역할에 타인 합계·사람 ID를 허용한 근거가 없으면 타인의 행·집계·필터·존재 표시를 모두 제외한다. 허용 범위 자체가 미결이면 해당 분기는 닫는다. 메모·요율을 숨겨야 하는 사람이 넓은 view로 바꿔 조회할 수도 없다.

<a id="api-time-01"></a>
## API-TIME-01 — 시간 목록·보고·연결 합계

- **연결 요구·관계:** [REQ-TIM-003](../../FUNCTIONAL_SPEC.md#fn-req-tim-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-TIM-002](../../FUNCTIONAL_SPEC.md#fn-req-tim-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-002) · [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-TIM-001](../../FUNCTIONAL_SPEC.md#fn-req-tim-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-001)

**신규 GET /api/workspaces/:workspaceId/time-entries** · TimeTracking query · R · 200 · User Web. 프로젝트·작업·타이머에서 전역 보고 권한을 요구하지 않도록 목적을 분리한다.

<a id="time-read"></a>
### TimeEntriesRequest와 TimeEntriesResponse

| query view 필수 | 추가 query·권한 | 200 필수 필드와 소비자 |
| --- | --- | --- |
| records | 추가 없음. N+P별 J와 전역 기록·보고 권한 | view, calendar:ReportCalendar, entries:RecordRow[], total:I, totals:Totals, historicalSummary:bool. TimeWorkspace의 목록·세부·보고가 동일 허용 전체 집합 사용 |
| overview | projectId:ID 필수. J+해당 개요 표시 | view, projectId:ID, unbilledSeconds:Sum, billedSeconds:Sum, historical:Historical/null. ProjectOverview의 시간 카드용, 행·메모·금액 없음 |
| project | projectId:ID 필수. J+P의 시간 표시 | view, projectId:ID, projection:full 또는 restricted, entries:ProjectRow[], total:I, summary:ProjectSummary, historical:Historical/null. 서버가 투영 결정. full은 N+금액 열람권, 협업은 restricted로 제한한다. ProjectTimePanel |
| task-detail | projectId:ID, taskId:ID 모두 필수. J+같은 P의 ACTIVE 작업 표시와 시간 열람 | view, projectId:ID, taskId:ID, entries:TaskRow[], total:I, seconds:Sum. TaskTimeToggle/Records의 해당 작업 누적 초, 기록 없으면 `"0"` |
| standby | 추가 없음. W+해당 타이머 사용 및 P별 J·기록 읽기 | view, entries:StandbyRow[], total:I. TimerTracker 대기 시에만. 원본 billable=true·UNBILLED, 요율 공란도 포함. 금액·단가·수행자·청구 링크 없음 |
| result | 추가 없음. X-Time-Result 필수, 원 M·사람 Actor와 원본 결과 접근 | [TimeResultResponse](#time-result)만. 수동/타이머 공용, 조회로 실행하거나 기한을 늘리지 않는다 |
| calendar | 추가 없음. W+수동 또는 타이머 사용 자격 | view, calendar:Calendar. 목록을 볼 수 없는 수동·타이머 신규 초안도 날짜만 독립 초기화한다. 업무 행 없음 |

view는 명시한 소문자 문자열 그대로다. Idempotency-Key 및 다른 query 금지. 일반 응답 view와 요청한 경로 ID는 요청과 같다. total은 반환 전체 길이, entries는 빈 경우 []다. P 없는 records·standby도 진입 자격과 조회가 유효할 때만 빈 결과다. task-detail의 타 P·종료 부모는 404다.

| 응답 타입 | 필드·출처·사용 |
| --- | --- |
| Base | id:ID, day:D, seconds:I(1 이상). 시간 원본. 아래 행은 Base를 포함한다 |
| TaskRow | memberName:string/null. 해당 작업의 허용된 현재 참여자명 또는 대체 표시. 작업 ID는 부모에 한 번만 반환 |
| StandbyRow | projectName:string, clientName:string, note:string/null. 현재 허용 표시명, 메모 비공개면 null. 이 행에는 추가 식별자·링크 없음 |
| Work | taskId:ID/null, taskTitle:string, taskAvailable:bool, memberId:ID, memberName:string/null, note:string/null, billable:bool, billingStatus:unbilled 또는 billed. taskTitle은 열 수 있는 현재 제목 우선, 비활성일 때 허용된 당시 이름, 미연결·표시 불가는 빈 문자열 |
| Price | currency:USD, rateMinor:I/null, rateMissing:bool, amountMinor:I/null. 두 null과 true가 한 조합이다. 0은 금액·단가 모두 유효하다 |
| RecordRow | Base+Work+Price, projectId:ID, projectName:string, clientName:string. 시간 기록 상세와 보고용. 입력자 계정·Actor·이메일은 제외 |
| ProjectRow | Base+Work. full에서만 Price 필수. restricted는 Price 전체 금지, taskName·source도 양쪽 미전송. 당시에만 허용된 이름을 현재 제목과 함께 별도 노출하지 않는다 |
| Totals | seconds:Sum(전체), byCurrency:{currency:USD,amountMinor:Sum,unpriced:I}[]. 행이 없으면 빈 배열. 금액은 요율 있는 행만, unpriced는 미입력 행 수 |
| Historical | unbilledSeconds:Sum, billedSeconds:Sum. 별도 과거 표시, 근거 없으면 객체 전체 null |
| ProjectSummary | seconds:Sum(비청구 포함), unbilledSeconds:Sum, billedSeconds:Sum, asOfDay:D, weekSeconds:Sum, members:{memberId:ID,seconds:Sum,weekSeconds:Sum}[] 및 full에서만 unbilledAmountMinor:Sum, currency:USD. 전부 허용 상세 기준, 과거 요약은 제외 |
| Calendar | referenceDay:D, timeZone:string(승인된 IANA ID). 수동·타이머 입력일 초기화에만 사용 |
| ReportCalendar | Calendar + reportFrom:D, reportTo:D. from≤to, records의 보고 기본 기간. 사용자가 실제 선택한 기간과 구분 |

- [원본과 표시](../DB-SCHEMA/TIME.md#time-ports) 기준으로 taskAvailable은 같은 P의 ACTIVE 작업을 현재 열 수 있을 때만 true다. taskId=null이면 false다. 비활성이 확인되고 과거 표시가 허용되면 ID와 당시 이름만 제공하고 링크는 닫는다. 단순 권한 거절·조회 장애를 과거 제목 공개 근거로 삼지 않는다. 시간 열람이 허용되고 연결 작업만 표시할 수 없으면 미연결과 같은 taskId=null·taskTitle=""·taskAvailable=false로 내려 작업 필터와 링크에서 제외한다. 이 마스킹으로 시간 원본·목록·일별 합계·개요가 줄지 않는다. 권한 판정 자체의 실패는 행을 감추고 넘어가지 않는다. 현재 표시명이 없는 M은 null로 보내며 전역 Former member, P 아바타 —, 작업 상세 taskDetail.member/—로 대체한다. 과거 memberId는 시간 필터·집계용이며 새 배정 ID로 쓰지 않는다. 메모 공개 권한이 없으면 null, 입력하지 않은 메모는 빈 문자열이다. 기록상 고객명은 P가 허용한 최소 표시값만 사용한다. taskName은 DB에 보존한 당시 제목이다. 현재 이름과 과거 이름을 함께 쓰지 않는 소비자에 맞춰 4단계 후보의 별도 taskName·source는 records에서도 제외한다. 과거 source=null은 이행에서 보존한다. 전역 행은 taskTitle → 허용 note → 할 일 없음 순이다. 프로젝트 패널은 taskTitle 또는 작업 없음으로 표시하고 펼칠 때만 허용 메모를 붙인다. 두 화면 모두 링크는 taskAvailable=true일 때만 대상 화면에서 재인가한다.
- R은 [DB 4절](../DB-SCHEMA/TIME.md#time-atomic)의 한 snapshot에서 W·M·P·행위·행별 인가 → 원본 → 필요한 이름·관계 → 정렬·합계 → 최신 노출 권한 재검사를 거친다. 다른 workspace의 ID를 섞거나 전체 시간 조회로 제한 목적을 대체하지 않는다. 권한 조회 실패·일부 원본 실패는 성공으로 합산하지 않는다. 중복 GET은 쓰기·outbox 없음.
- 같은 P 행은 신규가 먼저인 entryOrder 내림차순, P 사이에는 허용 Project.position 오름차순과 P ID 바이트순을 사용한다. records는 이 순서에 day 내림차순을 최우선으로 적용한다. 같은 날짜의 FE stable sort, P·작업 상세의 append 앞 삽입, 대기의 프로젝트 순서를 보존한다. 대기 안내의 recent 문구만으로 상위 N건을 자르지 않는다. 프로젝트 팀원 요약은 TEAM-01 project와 같은 표시 순서의 현재 참여자 중 기록이 있는 사람만, 과거 사람도 행과 전체 초에 포함한다.
- 프로젝트 주간은 asOfDay가 속한 월~일 양끝과 원본 day 비교다. 개요와 패널은 동일한 프로젝트 시간 열람 집합에서 billable=true만 두 청구 분류에 넣는다. project의 표시 제한을 개요 합계로 우회하지 않는다. overview의 두 합계와 project.summary는 서버에서 저장 행만 합한다. historicalSummary는 표시 가능한 별도 요약의 존재 여부다. 과거 요약은 해당 범위 전체에 대한 별도 표시권이 있을 때만 내리고, 화면에서 허용된 P의 두 청구 분류·전체 초에 별도로 한 번만 더하고, 주간·개인·금액·행·전역 보고에는 더하지 않는다. 행 없이 과거만 있는 경우 별도 표시를 유지한다. 프로젝트의 실제 시간표 문서는 INVOICE-01의 독립 조회다. DashboardTime은 NAV-03의 [기간 합계](../DB-SCHEMA/TIME.md#time-ports)를 쓰며 전역 TIME 조회권을 주지 않는다. 기간 링크로 이동한 뒤에만 현재 N과 기록 권한으로 records를 읽는다. 비청구 행의 초는 project의 전체·해당 주간·해당 개인에 포함하되 청구 두 분류에서는 뺀다. 금액·사람·메모·청구 이동이 허용되는 일반 화면과 restricted의 숨김을 adapter와 서버에서 함께 확인한다. full의 unbilledAmountMinor는 허용된 청구 대상·미청구 중 가격 있는 행의 센트만 더한다. 가격 없는 행도 해당 초에는 포함한다. full 또는 청구 링크 표시만으로 문서 생성 자격이 생기지 않는다. 고객·프로젝트의 현재 O+J와 청구 생성 조건은 진입과 제출에서 각각 검사한다.

### 목록·보고·필터의 계산 경계

1. 4단계의 from/to/projectId/taskId/memberId/billing/q 일괄 query와 불명확한 report 필드를 조정했다. 실제 TimeWorkspace와 TimeFilters는 **허용 전체 행**에서 선택지와 필터 결과를 함께 만든다. records에는 별도 필터·페이지·sort·q가 없다. 서버는 해당 전체 순서·total·통화별 합계·historicalSummary를 주고, FE는 같은 응답에서 조건을 적용한 전체 F를 사용해 목록과 보고를 만든다. 원격 페이지·독립 보고 API·부분 조회를 전체처럼 쓰지 않는다. 경로의 프로젝트/작업 지정은 별도 view의 대상이다. 별도 내보내기·월 보고 명령은 현재 범위 밖이다.
2. FE TimeFilters는 search·project·task·member·billing·from·to 문자열이다. 선택지는 필터 전 행에서 ID별로 중복 제거하며 이름이 같아도 합치지 않는다. 현재 TimeFilters.choices의 Map처럼 ID 첫 출현 순서, 같은 작업의 과거 제목이 여러 개면 허용 행 중 마지막으로 본 표시명을 옵션에 쓴다. 각 행의 당시 제목과 검색은 그대로 둔다. 업무일 양끝 포함, 한쪽 공란은 그쪽 제한 없음, 비어 있거나 누락된 ID는 전체, 불일치 ID는 0건으로 유지한다. 역기간·불가능한 날짜·알 수 없는 billing/tab은 입력 오류와 초기화로 안내한다. billing은 billable=false면 nonbillable 우선, 나머지는 원본 unbilled/billed다. 시간 원본의 미청구와 다른 청구서에서 사용한 사실은 별개다. 선택 ID는 timeProjectFilter/timeTaskFilter/timeMemberFilter에 대응한다. TimeFilters는 초안 적용 때만 이 값과 billing/from/to를 교체한다. 취소 시 유지, 전체 초기화는 필터 키와 검색을 제거하고 유효 탭은 보존하므로 보고 기본 기간이 다시 적용된다. 명시적 양쪽 빈 값은 전체 기간이다. taskId 없는 행은 작업 선택지에 넣지 않는다.
3. time-report.filterTime대로 taskTitle·note·projectName·clientName·memberName을 공백 하나로 이은 문자열과 trim한 검색어에 각각 ECMAScript toLowerCase를 적용해 부분 비교한다. 비공개 메모는 빈 값, 전역의 표시 불가 수행자 이름은 Former member로 대체한 뒤 검색한다. 옵션·행·전역 검색에 숨긴 원문을 쓰지 않는다. 목 query q는 메모·이름이 URL에 남는 문제가 있다. live는 raw q를 전송하거나 URL·기록·영속 캐시·분석에 쓰지 않고 동일 문서의 방문별 메모리에 두어 상세 왕복 시 복원한다. 구 q 링크는 안전 처리 후 replace로 제거하고 외부 전달·초기 서버 로그도 차단해야 한다. 공유·새 문서의 원문 복원은 보장하지 않는다. 나머지 비밀 아닌 필터와 tab=entries/insights는 경로 상태를 유지한다. live 방문 메모리는 인증 세대·W·M과 비식별 방문 키에 묶고 목록↔보고 전환·내부 복귀에만 인계한다. 전체 초기화는 메모리 검색도 지운다. 구 URL의 최초 수신은 브라우저 replace보다 빠르므로 앞단 접근 로그의 query 제거와 referrer 차단을 먼저 적용한다. 이미 남은 브라우저 기록까지 지웠다고 보장하지 않는다.
4. entries는 업무일 내림차순 묶음·접기와 일별 초, 선택 ID의 정확한 초·요율·청구 분류를 표시한다. insights는 F 전체의 청구 분류별 초·금액, 두 청구 분류의 미입력 건수, 비청구 초 별도, 차트와 프로젝트별 소계는 비청구 포함이다. 필터 적용 후 합계와 응답 totals(필터 전)를 구별한다. 프로젝트 순서는 F 최초 출현, 그 안의 행은 day 오름차순 → seconds 내림차순 → 정규 소문자 ID 오름차순(목 localeCompare 동률을 환경 독립으로 고정)이다. 차트는 from/to 또는 F의 최소/최대일, 양끝 포함 달력 일수 n, 구간 폭 ceil(n/31)일, 첫 날짜부터 빈 구간도 0초로 채우고 마지막은 to에서 자른다. F가 비면 빈 결과다. 빈 원본·조건 불일치·권한 없음·조회 실패를 분리한다.
5. 행 금액은 [DB 2절](../DB-SCHEMA/TIME.md#time-entry)의 확정값이다. FE의 전체·필터·분류·일별 합계도 BigInt로 검산한다. 0과 미입력(—)은 구분하고 과거 합계를 차트·보고에 섞지 않는다. 통화가 다른 합계를 하나의 USD 숫자로 출력하지 않는다. 기존 projectDuration은 누적 시:분:초(24시간 순환 없음), 프로젝트 요약 시간은 합한 초/3600의 소수 둘째 자리 표시다. 표시 숫자·문구와 막대 높이의 근삿값을 저장·청구에 역사용하지 않는다. 큰 minor도 Number로 나눠 센트를 잃지 않게 자릿수 분리·현지화를 적용한다. 주간 계산은 연도 경계에서 유효 D와 교집합으로 판정한다. 9999년 말의 다음 일요일을 확장 ISO 연도에서 10자 잘라 비교하지 않는다. 초·센트·금액 합계는 문자열에서 직접 BigInt로 바꾸고 ID·건수·날짜를 숫자 합계로 변환하지 않는다. 표시 차트 비율도 큰 정수의 비를 먼저 축소한다.
6. C04 예외인 전체 읽기는 한 snapshot 단위다. 프로젝트·소속·작업을 ID 집합으로 묶고 행별 반복 조회와 곱집합을 피한다. records·project·task-detail·standby는 권한 적용 뒤 필요한 열만 같은 snapshot에서 묶음으로 읽는다. 개요·대시보드는 행 DTO를 만들지 않고 조건부 SUM/COUNT와 존재 검사로 끝낸다. 본문 materialize 전 행 수·가변 문자열 바이트와 참조 키 수를 점검하고, 직렬화 상한과 마지막 T의 잠금·시간 예산도 검사한다. 초과나 timeout은 부분 응답 전에 503 READ_FAILED로 종료한다. 무한 자동 재시도 금지. FE는 날짜·P·M별 Map을 한 번 구성하고 정렬한다. 매 그룹마다 전체 filter를 반복하지 않는다. 기간별 행 수·메모 크기·전송·집계·최신 접근 잠금 비용은 미측정이다. Q-026 한계 초과 시 일부 행을 200으로 잘라 보내지 않는다. 안전한 전체 조회가 불가능하면 해당 view 개방 전 서버 검색의 개인정보 보호, 동일 시점 페이지·선택지·합계·보고 계약을 함께 재설계한다. 한도 초과를 구분할 내부 사유와 고정 view만 남기고 초과가 지속되면 자동 재조회하지 않는다. 목 useTimeEntries의 state.version은 실행·편집·대기 변경에도 증가한다. live의 records 키는 이를 제외하고 실제 저장·표시·자격 변경만 무효화한다. 250ms tick이나 메모 입력은 네트워크 조회 원인이 아니다.

### 정상 조회 예시

아래에서는 동일한 W와 공통 헤더를 사용한다. `GET /api/workspaces/10000000-0000-4000-8000-000000000001/time-entries?view=records`의 예다.

```json
{"view":"records","calendar":{"referenceDay":"2026-12-26","timeZone":"Asia/Seoul","reportFrom":"2026-12-11","reportTo":"2026-12-25"},"entries":[{"id":"50000000-0000-4000-8000-000000000005","projectId":"20000000-0000-4000-8000-000000000002","projectName":"도안","clientName":"샘플","taskId":"30000000-0000-4000-8000-000000000003","taskTitle":"시안","taskAvailable":true,"memberId":"40000000-0000-4000-8000-000000000004","memberName":"김예시","day":"2026-12-26","seconds":7,"rateMinor":2000,"rateMissing":false,"amountMinor":4,"currency":"USD","note":"","billable":true,"billingStatus":"unbilled"}],"total":1,"totals":{"seconds":"7","byCurrency":[{"currency":"USD","amountMinor":"4","unpriced":0}]},"historicalSummary":false}
```

같은 P·작업 ID로 요청한 각 목적의 200 예시다. project의 예시는 메모가 제한된 협업자다.

- `?view=overview&projectId=20000000-0000-4000-8000-000000000002` → `{"view":"overview","projectId":"20000000-0000-4000-8000-000000000002","unbilledSeconds":"7","billedSeconds":"0","historical":null}`
- `?view=project&projectId=20000000-0000-4000-8000-000000000002` → `{"view":"project","projectId":"20000000-0000-4000-8000-000000000002","projection":"restricted","entries":[{"id":"50000000-0000-4000-8000-000000000005","day":"2026-12-26","seconds":7,"taskId":"30000000-0000-4000-8000-000000000003","taskTitle":"시안","taskAvailable":true,"memberId":"40000000-0000-4000-8000-000000000004","memberName":"김예시","note":null,"billable":true,"billingStatus":"unbilled"}],"total":1,"summary":{"seconds":"7","unbilledSeconds":"7","billedSeconds":"0","asOfDay":"2026-12-26","weekSeconds":"7","members":[{"memberId":"40000000-0000-4000-8000-000000000004","seconds":"7","weekSeconds":"7"}]},"historical":null}`
- 같은 project 요청에서 다음은 **별도 표본**이다. 수동 1800초 한 건·요율 공란·미연결 작업·full 열람을 가정한다.
  `{"view":"project","projectId":"20000000-0000-4000-8000-000000000002","projection":"full","entries":[{"id":"60000000-0000-4000-8000-000000000006","day":"2026-12-26","seconds":1800,"taskId":null,"taskTitle":"","taskAvailable":false,"memberId":"40000000-0000-4000-8000-000000000004","memberName":"김예시","note":"","billable":true,"billingStatus":"unbilled","currency":"USD","rateMinor":null,"rateMissing":true,"amountMinor":null}],"total":1,"summary":{"seconds":"1800","unbilledSeconds":"1800","billedSeconds":"0","asOfDay":"2026-12-26","weekSeconds":"1800","members":[{"memberId":"40000000-0000-4000-8000-000000000004","seconds":"1800","weekSeconds":"1800"}],"unbilledAmountMinor":"0","currency":"USD"},"historical":null}`
- `?view=task-detail&projectId=20000000-0000-4000-8000-000000000002&taskId=30000000-0000-4000-8000-000000000003` → `{"view":"task-detail","projectId":"20000000-0000-4000-8000-000000000002","taskId":"30000000-0000-4000-8000-000000000003","entries":[{"id":"50000000-0000-4000-8000-000000000005","day":"2026-12-26","seconds":7,"memberName":"김예시"}],"total":1,"seconds":"7"}`
- `?view=standby` → `{"view":"standby","entries":[{"id":"50000000-0000-4000-8000-000000000005","day":"2026-12-26","seconds":7,"projectName":"도안","clientName":"샘플","note":""}],"total":1}`
- `?view=calendar` → `{"view":"calendar","calendar":{"referenceDay":"2026-12-26","timeZone":"Asia/Seoul"}}`. 기준일·시간대는 예시용이다.

<a id="time-result"></a>
### 01 result · TimeResultResponse

`GET /api/workspaces/10000000-0000-4000-8000-000000000001/time-entries?view=result` + `X-Time-Result: 90000000-0000-4000-8000-000000000009`. 이 키는 URL·query key에 넣지 않는다. 같은 URL의 다른 의도 결과 요청을 병합하지 않는다.

| 필수 필드 | 타입·의미 |
| --- | --- |
| state | unobserved=현재 원 M에서 결합 미관측, bound=결합됐으나 적용 미확인, applied=적용 확정, closed=미적용 확정 |
| source | manual 또는 timer. 미관측만 null |
| canResume | bool. bound에서만 최초 실행 세대·M 판본·현재 저장 자격·원 P/작업/수행 M·기한·구 규격·실행 중복 조건이 모두 유효할 때 true. 현재 실행자 종료·원문 보유·재시도 성공을 보장하지 않는다 |
| result | applied만 TimeSaveResponse, 그 외 null |

- 같은 W·현재의 원 M·유일한 사람 Actor와 시간 기능 자격이 필요하다. 미관측은 이 범위에서만 반환한다. 원 명령이 있으면 P의 현재 J, 본인 또는 현재 O의 대리 처리권, 적용 후에는 **해당 시간의 결과 확인권**도 필요하다. 원 작업 비활성·수행자 회수만으로 기존 원본을 잃지 않는다. 당시 작업 열람권·현재 신규 배정 자격은 재생 조건이 아니다. 권한 상실 시 403/은닉 404, 새 M·다른 계정으로 원 M의 결과를 반환하거나 그 결합을 이어 실행할 수 없다. PK는 M별이므로 다른 M이 같은 UUID를 별도 신규 요청에 썼다는 사실까지 전역적으로 검출할 수는 없다. FE가 과거 제출을 다른 M으로 옮기지 않는다. 다른 M의 미관측을 기존 제출 실패로 해석하지 않는다. 소속 판본이 바뀌면 GET은 NAV-01의 최신 헤더로 다시 요청한다. 이전 의도의 세대나 M 판본이 다르면 BOUND를 재개하지 않는다. 이미 적용한 원 ID는 최신 인가 후 확인할 수 있다. 같은 sessionId·loginVersion을 유지하는 정상 token 회전은 재로그인과 구분한다.
- 아래는 **서로 다른 관측 예시**다. 첫 응답은 위 키로 확정한 타이머다. 같은 키가 manual과 timer 사이를 전환하지 않는다. `{"state":"applied","source":"timer","canResume":false,"result":{"id":"50000000-0000-4000-8000-000000000005","source":"timer"}}` 또는 `{"state":"bound","source":"manual","canResume":true,"result":null}`, `{"state":"unobserved","source":null,"canResume":false,"result":null}`. 미적용 종결은 `{"state":"closed","source":"timer","canResume":false,"result":null}`다. 실행 마감이 지났어도 내부 종결 전에는 bound/false다. GET은 종결시키지 않는다.
- 원장 기한 경과 시 현재 W·원 M·Actor·기능 확인 뒤 410 RESULT_EXPIRED만 반환한다. 이미 파기한 P·과거 성공 여부는 드러내지 않는다. 보존 중 결과 행이 없거나 손상되면 503 READ_FAILED로 대사한다. 410·키 유실·접근 상실은 재생성 허가가 아니다. 같은 내용·날짜·총합으로 성공을 추정하지 않는다. applied·closed는 현재 저장 가능 여부와 독립이다. bound/false는 마감 대기·세대 불일치·원 대상의 실행 불가 등을 통합해 반환한다. canResume은 서버가 현 시점에 재실행 전제를 확인할 수 있다는 뜻이다. GET이 제출 본문을 검증하거나 실행권을 예약하지 않는다. POST의 입력 비교·T2 최종 검사를 생략하지 않는다.

- **실제 근거:** [time-report.ts](<../../../../FE/user-web/src/features/time-tracking/model/time-report.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [시간 행과 작업 링크](<../../../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [보고 화면과 과거 합계 안내](<../../../../FE/user-web/src/features/time-tracking/components/time-workspace.tsx>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>) · [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>)

<a id="api-time-02"></a>
## API-TIME-02 — 수동 시간 또는 멈춘 타이머 기록 확정

- **연결 요구·관계:** [REQ-TIM-001](../../FUNCTIONAL_SPEC.md#fn-req-tim-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-001) · [REQ-TIM-002](../../FUNCTIONAL_SPEC.md#fn-req-tim-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-002)

**신규 POST /api/workspaces/:workspaceId/time-entries** · TimeTracking application · T1+T2 · User Web 수동 폼, TimerTracker·TaskTimer의 완료. 한 번 확정한 원본은 수정하지 않는다.

### TimeSaveRequest

| JSON body | 타입·존재·예 | FE 변환과 서버 재검증 |
| --- | --- | --- |
| source | 필수 manual 또는 timer | 분기 판별자. 호환 자료용 null을 쓰기로 받지 않는다 |
| projectId, taskId | 필수 ID, 필수 ID/null | P 필수, 작업 없음은 null. 프로젝트 접근과 작업 소유·ACTIVE 검사. 완료(Done)는 활성일 수 있다 |
| memberId | manual만 필수 ID | TEAM-01 time 후보 중 본인 또는 현재 O의 대리 대상. timer 입력 금지, 서버가 현재 M을 선택 |
| withoutTimer | manual만 필수 bool true | false면 다른 모드 미지원 안내, 타이머 생성 없음 |
| timerRunId | timer만 필수 UUID v4 | 기기가 실행 시작 시 한 번 생성해 일시정지·편집·재시도에서 유지한다. 실제 시간 ID·의도 키와 다르다 |
| day | 필수 D | 날짜 미선택·공란·시간 포함·없는 날짜 거절. 유효한 과거일 허용. 화면 근거 없는 미래일 금지 규칙을 추가하지 않는다 |
| seconds | 필수 양의 JSON 정수 | manual 1~35999999, timer 1~9007199254740991 및 결과 금액 안전 범위. 소수·지수·음수·문자열·0 거절. 분초 원문과 실행 시작 시각은 보내지 않는다 |
| rate | 필수 문자열/null | FE 공백 trim 후 비면 null. 그 외 ASCII 숫자 1~7자리와 선택 소수점 이하 1~2자리, 0~9999999.99. 예 `"20.00"`. 서버는 공란·외곽 공백·쉼표·기호·숫자 타입·지수 거절. 정수부×100+오른쪽 0 채운 소수부. null과 `"0"`은 다르다 |
| note | 필수 문자열 | 0~4000 UTF-16 단위. 빈 문자열·공백·줄바꿈 보존, null·누락 거절. 일반 로그·진단에 원문 금지 |

행 ID·Actor·요율 미입력 플래그·청구 분류·금액·통화·당시 이름·기기 계정·접근 판본 본문·저장 시각·작업 revision·업무 합계는 입력 금지다. 서버는 실제 경과 구간이나 FE 원본 시/분/초 각각의 입력을 재현할 수 없어 제출 초·금액·관계와 현재 자격을 검증한다. timer의 초 상한은 전송 안전 한도이며 근무 허용 시간의 증명이 아니다. 최대 요율에서는 32425917349초까지만 금액도 안전하고 그 다음 초는 400이다. 소수 ms는 기기에서 합한 뒤 한 번만 내림한다. 초를 밀리초로 되돌려 DB나 Number의 안전 한도를 판단하지 않는다.

### 처리와 성공

1. [전송 검사](#time-wire) 후 원 M·Actor를 확인하고 [원장](../DB-SCHEMA/TIME.md#time-command)의 제출 키를 조회한다. 기존 결과는 result와 같은 기본 자격 → 기한(경과 시 410) → 남은 원 대상의 현재 결과 권한 → 동일 입력 → APPLIED면 원 201, CLOSED면 409 STATE_CONFLICT, BOUND면 원 실행 조건 순이다. BOUND의 원 실행 세대나 기한이 맞지 않으면 409 STATE_CONFLICT로 거절하고 result에서 종결 여부를 확인한다. 타 의도의 run 점유와 자기 결과의 우선순위는 [DB 4절](../DB-SCHEMA/TIME.md#time-atomic)을 따른다. 확인 실패를 신규로 재해석하지 않는다.
2. 새 제출은 현재 P·모드·수행자·선택 작업과 날짜·요율·금액을 검사하고 T1으로 결합한다. T2는 같은 대상을 재검사하고 [시간·명령·공간 순번](../DB-SCHEMA/TIME.md#time-atomic)을 함께 확정한다. 신규 P 요율을 다시 읽어 사용자가 제출한 요율을 바꾸지 않는다. P 귀속 변경·작업 종료·소속 회수·실행 기한 경과는 새 쓰기를 막는다. 해당 P에서 무관한 설정이 변경돼도 입력 요율은 고정한다.
3. 201 TimeSaveResponse는 필수 `id:ID`(서버 시간 PK), `source:manual 또는 timer`만 반환한다. 기존 윤곽의 전 행 반환은 소비자가 ID·성공·재조회만 필요하고 협업자가 재무 값을 재생할 위험이 있어 줄였다. 조회 권한이 있는 목적만 01로 새로 읽는다. 외부 호출·상태 polling을 위한 별도 변경 API는 없다.

### 요청과 201 예시

수동. `Idempotency-Key: 80000000-0000-4000-8000-000000000008`. 선택 작업·요율이 없다.

```json
{"source":"manual","projectId":"20000000-0000-4000-8000-000000000002","taskId":null,"memberId":"40000000-0000-4000-8000-000000000004","day":"2026-12-26","seconds":1800,"rate":null,"note":"","withoutTimer":true}
```

`{"id":"60000000-0000-4000-8000-000000000006","source":"manual"}`

타이머. `Idempotency-Key: 90000000-0000-4000-8000-000000000009`. 7초·USD 20/시간, 저장 금액 4센트다.

```json
{"source":"timer","projectId":"20000000-0000-4000-8000-000000000002","taskId":"30000000-0000-4000-8000-000000000003","day":"2026-12-26","seconds":7,"rate":"20.00","note":"","timerRunId":"70000000-0000-4000-8000-000000000007"}
```

`{"id":"50000000-0000-4000-8000-000000000005","source":"timer"}`

- **실제 근거:** [time-types.ts](<../../../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [수동 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [프로젝트 변경/요율](<../../../../FE/user-web/src/features/time-tracking/components/manual-time-form.tsx>) · [project-settings.ts](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>) · [timer-fields.tsx](<../../../../FE/user-web/src/features/time-tracking/components/timer-fields.tsx>)

<a id="time-fe"></a>
## 화면 입력·실행·복구

### 업무일과 시간대

- 01의 calendar와 records는 Task의 기준일과 같은 정책에서 R의 한 UTC instant와 승인된 업무 IANA 시간대를 사용한다. project.asOfDay는 같은 계산이다. 기간 기본값의 정책 입력·출처와 업무 시간대 우선순위(사용자/공간/서비스)는 Q-002·026에서 확정해야 한다. 없는 경우 목 날짜·기기 offset·UTC로 대체하지 않고 관련 경로 개방을 보류한다. 사전 구성 오류는 503 READ_FAILED다. calendar는 별도 목록 권한·요율·보고 기간 정책을 요구하지 않는다. 입력을 열거나 실행을 시작할 때 현재 문맥의 기준일을 확보하지 못하면 재조회 안내 후 초기화를 보류한다. 대기 목록 실패와 분리한다.
- 목 수동·타이머의 오늘은 2024-02-07, timeFilters에서 insights 진입 시 **누락된 쪽만** 2024-01-23/02-06, entries는 무제한이다. live 보고는 records.calendar의 해당 값만 대입한다. 명시적 빈 문자열은 초기화한 값이다. 월간 자동 집계·새 기간 제한은 없다. 업무일은 date, 전송은 D, DB 매핑도 같은 연월일로 왕복한다. local midnight을 UTC로 바꿔 자르지 않는다. 달력 간격과 차트는 순수 날짜 산술을 써 DST의 23/25시간을 피한다.
- 자정·시간대 변경·화면 복귀에 다음 초기값과 주간 요약을 다시 구한다. 기존 입력·시작한 실행의 선택일·명시 필터·저장일은 유지한다. 타이머가 자정을 넘어도 최종 선택일 한 건, 시간대 변경·시각 보정으로 행을 나누거나 경과 초를 재계산하지 않는다.

### 수동 입력과 선택지

1. AppShell의 TimeEntryHost가 전체·프로젝트·작업의 `timeEntry=new` 진입을 맡는다. `timeProject`·`timeTask`는 편집 가능한 초기 힌트다. 전역은 둘 다 비고 작업 경유는 해당 P·작업으로 연다. 초기 ID가 부정합·접근 불가이면 차단하고 원 화면 또는 허용 범위로 돌아간다. 다른 업무로 대체하지 않는다. 현재 M, day=referenceDay, 시·분·초 각각 "00", rate·note 공란, withoutTimer=true다. 수동은 버튼 진입을 포함해 /app/time-tracking과 개별 업무의 보호 경로에서 연다. 초대 사용자의 /app/pending/time-tracking 별칭은 전역 records 접근 근거가 아니다. 작업 패널은 기존 작업에서만 열며 시간 기록이 있으면 펼친 뒤 추가한다. 목 TimeEntryHost가 기다리는 후보 중 하나라도 실패하면 재시도한다. live는 문맥·기준일·필요한 선택지별로 오류와 빈 목록을 분리한다.
2. PROJECT-01 choice/purpose=manual 또는 timer의 id·name·clientName과 timer의 defaultRateMinor, TASK-01 choice의 같은 purpose·projectId별 id·title·status·statusName·dueDate, 수동만 TEAM-01 time의 projectId별 membershipId·이름·역할을 소비한다. 상태 표시 판본과 기본 번역은 작업 계약을 따른다. 기한·Done은 선택 제한이 아니다. 시간의 memberId는 해당 membershipId, timer는 입력 UI 없이 본인이다. 담당자 선택 목록을 재사용하지 않는다. 선택지 조회 실패와 허용 후보 0개를 분리한다. 현재 선택이 사라지면 저장을 막고 재선택한다. 팀 후보는 현재 W·P·M에서 조회한다. 초대 행·사용자 ID를 memberId로 대입하지 않는다. 본인 후보가 없으면 첫 후보로 자동 교체하지 않는다. 타이머는 PROJECT-01 timer 후보에 현재 본인 수행 가능 조건도 적용한다. 화면 진입과 선택 직후에 확인한 관계를 저장 자격으로 쓰지 않는다.
3. 같은 P 선택은 무변경이다. 변경 시 이전 작업·후보·요율을 비우고 수동은 본인으로 돌아간다. 시분초·날짜·메모 유지, 수동 요율은 기본값을 복사하지 않는다. 시/분/초 각각 trim 후 ASCII 0~4자리, 공란=0, 0~9999/59/59. 올림·자리 넘김 없이 `3600h+60m+s`를 합쳐 1초 이상일 때만 제출한다. 명시 0 요율, 요율 공란은 둘 다 가능하다. 체크 해제는 안내 후 입력 유지다.
4. TimeEntryLink는 task/taskProject/taskStatus를 제거하고 시간 입력 이력을 연다. 저장 전 취소·Escape는 버튼 진입이면 검증된 이전 이력(작업 패널 포함), 직접 진입이면 replace로 자기 입력 키 세 개만 정리한다. 성공은 finish(true)의 replace로 해당 키와 이전 패널 열기 표지를 지우며 작업을 강제로 다시 열지 않는다. 허용 필터·초점을 보존하고 TimeFeedback은 현재 문맥·첫 방문에서만 한 번 표시한다. POP 때 재표시하지 않는다. 접근 가능한 화면은 동일 ID로 재조회하며 합계에 응답을 중복 가산하지 않는다. POST 후 닫기는 서버 취소가 아니다. 취소 시 합계 불변은 전송 전 또는 미적용이 확인된 경우다. 실제 useManualTime.cancel은 signal을 중단한다. 이미 넘긴 요청은 아래 복구 절차에서 창과 분리해 확인한다.

### 기기 내 타이머

| 상태와 행동 | 남는 값·금지 전이·실패 |
| --- | --- |
| 대기·창 열기/닫기 | TimerTracker의 대기에서 standby만 읽는다. 기존 미청구 선택으로 자동 실행하거나 청구하지 않는다. 미청구 조회 실패는 별도 재조회한다. 실행/일시정지 중 창 닫기·메뉴 이동·언어 변경은 실행을 바꾸지 않는다 |
| 시작 | 문서 내 현재 계정·공간에서 1개. 유효 본인 M 확인, 전역은 P 없이 시작 가능. TaskTimer는 현재 작업과 P·현재 참여·기본 요율로 시작한다. 같은 작업의 기존 실행을 재사용하고 다른 작업의 실행을 덮지 않는다. 시작 시 난수 timerRunId, elapsedMs=0, startedAt=단조 시계 값 |
| 실행·일시정지 중 편집 | P 변경/최초 지정 시에만 작업을 비우고 허용된 P 기본 센트로 rate 입력을 초기화한다. 작업 경유 최초는 해당 작업 유지. 이후 작업·날짜·요율·메모 변경, 수동으로 지운 요율과 0을 유지한다. TimePicker.choose는 동일 ID에서 onChange를 호출하지 않는다. 같은 P를 다시 고르거나 기본값을 재조회해도 덮지 않는다. P 없는 저장은 불가하다 |
| 일시정지·재개 | 현재 구간 `max(0,performance.now()-startedAt)`를 elapsedMs에 한 번 더하고 startedAt=null. 재개는 새 startedAt만 설정한다. 중복 정지/재개는 무변경. 표시와 최종 초는 (누적 ms+열린 구간 ms)/1000의 floor. 구간마다 자르지 않는다. TaskTimer의 시작은 기록이 없거나 펼친 경우, 이미 실행 중이면 같은 실행 제어를 공유한다 |
| 완료·저장 | 실행 중 완료 경로도 먼저 정지하고 해당 ID와 입력을 고정한다. 1초 미만·날짜/요율/자격 오류는 저장하지 않고 멈춘 실행 유지. 수정·재개·명시 재시도가 가능하다. 전역 완료 버튼은 멈춘 상태에만, TaskTimer 완료는 실행 중에도 사용한다. 송신·불명 중에는 편집·재개·중복 제출을 막는다. 저장 성공에 따른 초기화는 확정 응답 또는 applied에서만 해당 실행에 한정한다. |
| 명시 폐기 | TimerTracker·TaskTimer는 pending에도 폐기를 허용한다. 미전송이면 전송을 막고 현재 실행만 폐기한다. 이미 보냈다면 확정 가능성을 안내하고 로컬 실행과 편집 사본만 폐기한다. 진행·불명 의도는 최소 확인 키로 분리하고 자동 재전송·재개하지 않는다. 과거 확정은 취소하지 않으며 다른 실행은 유지한다. |

- 목의 약 250ms 표시 tick은 측정 원본이 아니다. 백그라운드 throttling은 다음 표시 때 단조 차이로 따라잡는다. OS 절전 때 단조 시계 진행이 환경마다 다를 수 있다. 누락 구간을 벽시계로 보충하거나 서버가 검증했다고 표시하지 않는다. 실행·일시정지·기기 간 잠금·매초 전송은 서버 계약에 없다. 여러 탭·기기는 별개 실행이다. 새로고침·브라우저 종료 뒤의 실행·키·초안 복원은 현재 보장하지 않는다(Q-009). 화면에서 분·소수 시간만 보이는 요약이 있어도 매 구간 분 단위로 반올림하지 않는다.
- TASK-11 확정 시 같은 W·P·작업에 묶인 미저장 실행만 시작 ID·세대 재확인 후 종료·폐기하고 안내한다. 다른 탭은 복귀·저장 전에 재확인한다. 삭제 알림이 새 실행을 지우지 않는다. 조회 장애/은닉 404만으로 물리 정리를 단정하지 않는다. 불명 시 실행 입력을 숨기고 저장을 막은 뒤 인가와 관계를 재조회한다. 저장 시도 중이면 실행 종료와 의도 결과 추적을 분리한다. 적용 확인이면 시간 유지, 미적용이고 정리 확정이면 종료한다. 서버가 모든 기기를 즉시 중지시킬 수 없으므로 최종 차단은 T2가 맡는다. 같은 실행과 연결의 최신 세대에서 TASK-11의 본인 확정/cleanup-result만 정리 성공 증거로 쓴다. 타 기기는 현재 NAV 문맥과 PROJECT-01 timer·해당 P의 TASK-01 choice/timer를 캐시 없이 재확인한다. 정상 전체 후보에서 해당 연결이 사라졌거나 현재 권한 상실이 확정되면 그 실행만 종료하고 사용 불가로 알린다. 다른 사용자의 삭제·보관 원인은 추론하지 않는다. 불완전 목록·갱신 중 인증 오류·일시 장애는 종료 증거가 아니다. 검사 중 실행 ID·방문·연결 판본이 달라지면 이전 응답을 폐기한다. 저장 결과를 열 수 없으면 성공·실패 어느 쪽도 추정하지 않는다.
- create-time-store.onScope의 reset·일반 로그아웃·계정 전환은 화면과 실행 문맥을 비운다. 세션 만료·권한 상실 시 이전 데이터 표시·송신·효과를 중단한다. **G76의 계정 삭제 요청 확인**은 별도다. 목 accountTimers는 account-confirmation에서만 같은 문서에 실행 사본을 두고 같은 계정·공간 재진입, 현재 본인 M·P 참여·작업 유효성 확인 뒤 한 번만 소모한다. live도 원 M·실행 ID별로 격리해 당시 멈춤/실행(단조 기준 유지)·입력 오류까지 보존한다. 다른 사용자·임시 접근 거절에는 반환하거나 소모하지 않는다. G76로 격리한 사본은 동일 소속의 적법한 재진입까지 보류한다. 이는 실행 중 접근 소멸이 확정된 타이머와 구분한다. 새 실행을 덮거나 소속 재가입·작업 종료 후 되살리지 않는다. SETTINGS-12 결과 재확인은 두 번째 보존/복원 사유가 아니다. 저장 불명은 결과 확인을 우선한다. 계정 삭제 요청이 저장 시간 삭제를 뜻하지 않는다. 저장 중인 실행은 정지 상태·원 의도와 함께 격리한다. 재로그인 후 applied면 다시 열지 않고, closed면 현재 유효한 미저장 초안만 돌려준다. bound·미관측·조회 실패면 확인 전용으로 유지한다. 이전 세대의 요청을 새 토큰으로 실행하지 않는다. 명시 폐기한 실행은 복귀 후보에서도 제거한다.

### 중복·실패·화면 전환

- app provider에서 mock/live·User/Admin을 분리한다. feature 내부 API client가 DTO를 검증하고 adapter에서 목 TimeRow에 대응하는 목적별 화면 모델·표시용 문자열·미입력 플래그로 변환한다. null을 금액 0으로 계산하지 않는다. 화면은 feature 공개 경로와 hook으로 조회·명령·컴포넌트를 조합한다. TanStack Query 키는 현재 인증 세대·W/M/판본·접근 세대·view·P·작업을 구분한다. 결과 조회는 별도 요청으로 비밀 키를 query key에 넣지 않는다. store는 문서 내 실행·제출 snapshot을 소유한다. 목의 전체 Project.timeEntries·saved Map·가상 지연을 live의 권한·중복 증거로 쓰지 않는다. 실제 TimeStore.manual/done은 ProjectTimeEntry를 돌려주지만 현재 UI는 성공 통지와 다시 읽기에 의존한다. 목 반환값을 id·source로 투영한 공통 완료 타입으로 먼저 바꾸고 01 view별 소비자를 분리한 뒤 live를 켠다. 잘못된 응답·빈 필수값을 옛 Project로 채우거나 mock에 다시 쓰지 않는다. 원래 rateMissing=true와 금액·단가 0인 목은 live의 두 null로 변환한다. 명시 0은 false와 0 두 개로 유지한다. 실제 TaskTimeRecords는 memberId로 이름을 찾는다. live task-detail은 제공된 memberName과 누적 초를 쓰도록 교체한다. TimerTracker는 대기·실행 조회를 분리하고 ProjectTimePanel의 기존 Project 배열·taskNames 결합도 해당 view의 summary·taskAvailable로 바꾼다. 다른 문맥의 목 데이터나 숨긴 필드를 재조합하지 않는다.
- 제출 시 **키·원 wire·원 로그인 세대·M·화면 방문·실행 ID**를 메모리에서 분리 보관한다. 버튼과 handler 모두 중복을 막는다. 확정 후 새 수동 폼은 새 의도다. 같은 초안의 수정 제출은 T1 미접수 확증 또는 closed가 있어야 새 키를 쓴다. 타이머 입력이 바뀌어도 실행 ID는 유지한다. 일시 실패는 멈춘 값·수동 초안과 원 키를 유지한다. timeout·네트워크·Abort·불명은 먼저 result를 확인한다. unobserved는 원 실행 세대와 원 입력이 있을 때만 동일 키로 재시도한다. bound는 canResume과 원 입력·원 세대·원 판본까지 맞아야 한다. 다른 세대는 현재 권한 아래 과거 결과 확인만 가능하다. 키·입력 유실 시 자동 새 저장 없이 대조하고 해결 불가를 알린다. 목 useManualTime은 창당 submission을 고정하고 saved는 타이머 ID로만 재생한다. live의 이전 요청 결과는 해당 의도별로만 관리한다. 원 요청이 진행 중일 수 있으면 초안 변경·재개보다 확정 여부를 먼저 확인한다. 명시 폐기는 결과 조회용 키와 실행 화면만 분리한다. BOUND 뒤 수정하려면 기존 의도의 마감·미적용 근거가 필요하다. 새 세대에서 원 의도를 신규 입력으로 자동 이관하지 않는다. 결과를 조회할 수 있는 동안 같은 문서의 원 M 전용 복구 상태는 화면 방문과 독립시킨다. 입력 없는 키로 applied는 확인해도 bound를 다시 실행할 수 없다. 재로그인 시 FE는 같은 계정·W·원 M 확인 후에만 결과를 요청하고, 서버가 원 Actor까지 확인한다. 키 원문·메모를 다른 사용자·탭·URL·브라우저 영속 저장소로 넘기지 않는다.
- applied/201은 해당 의도를 한 번 종결하고 접근 가능한 records·overview·project·task-detail·standby·미청구 후보와 관련 합계를 무효화한다. 새 조회 실패에는 저장 성공을 유지하고 실패한 읽기만 재시도한다. 미사용 화면은 다음 진입에 다시 읽는다. 뒤로가기·언어 변경·다른 방문·새 타이머에서 늦은 성공/실패/finally가 새 화면의 pending·입력·안내·초점·실행을 바꾸지 못하게 요청 세대와 대상 모두를 검사한다. 소속 변경 시 이전 화면의 캐시·초안·검색을 지우고 이전 결과를 다른 문맥에서 복원하지 않는다. 캐시 무효화는 같은 권한 범위의 NAV-03 기간 합계와 열린 청구 후보까지 포함한다. 이미 선택한 청구 사본을 덮어쓰지 않는다. 폼을 다시 열었을 때 이전 불명 의도를 현재 방문의 새 제출로 자동 변환하지 않는다. 미해결 의도 확인과 별도 신규 입력을 구별한다. 취소한 방문의 성공은 원 의도만 종결하고 원 문맥의 허용 조회를 무효화한다.
- loading·empty·성공·오류·부분 실패를 분리한다. IME 조합 중 Enter/Escape·중복 실행 차단, 키보드 picker 탐색·취소, 첫 오류와 원 진입점 초점, 제출 중 상태·오류·저장 안내의 접근 가능한 이름과 알림을 검증한다. 매 tick을 읽지 않는다. 언어 변경은 문자열·날짜·금액 표시만 바꾸고 입력과 측정을 유지한다. 진행 중인 저장을 번역 변경으로 다시 제출하지 않는다. 읽기 실패 시 0건을 표시하지 않고 현재 열림과 허용 조건을 유지해 재조회한다. 새 로딩·표시 전환에서 다른 계정·W·P의 keepPreviousData 재사용을 금지한다.

### 송신 이후 확인 순서

| 기기에서 본 상황 | 서버에서 가능한 상태와 다음 행동 |
| --- | --- |
| 저장 버튼 직후 연타·IME·닫기 | 렌더 전에 동기적으로 제출권을 한 번만 잡고 수동은 방문과 제출, 타이머는 run과 편집 판본을 고정한다. 닫기·이탈·Abort만으로 폐기하지 않는다. 같은 문서의 복구 상태는 살아 있고, 명시 폐기와 인증 문맥 종료는 위 예외를 따른다 |
| 요청이 갔는지 모름·T1 응답 전 연결 끊김 | unobserved 시점 뒤에 늦은 원 요청이 도착할 수 있다. 같은 계정·W·원 M과 그 판본·로그인 세대에서 원 키와 원 wire로만 명시 재시도한다. 새 키를 만드는 근거가 아니다. 신호가 끊긴 앞선 시도가 있다면 후속 한 요청의 400·401·404도 앞선 시도의 미접수를 증명하지 않는다 |
| T1 확정·T2 rollback 또는 진행 중 | bound/true와 원 입력이 있으면 같은 제출로 재시도한다. false는 재실행하지 않고 조건과 기한을 확인한다. 단순 실패나 경과만으로 멈춘 측정값을 지우지 않는다. closed 확인 뒤 종료 사유가 사라지고 관계도 유효하면 명시 수정·재개 후 새 키를 사용한다. 폐기하지 않은 같은 실행은 run을 유지한다 |
| T2 확정 후 응답 소실·다른 창에서 작업 정리 | 원 키로 applied와 같은 시간 ID를 확인한다. 해당 run만 완료시키고 새 실행을 건드리지 않는다. 다른 키로 같은 run을 제출해 충돌하면 원 키를 확인한다. 타 의도의 ID나 목록의 비슷한 값으로 확정을 대신하지 않는다 |
| 폐기·기한 경과·증거 유실 | 폐기 후에는 원 키와 범위·세대만 확인용으로 남기고 원문을 재전송하지 않는다. applied·closed·410 등 최종 판정을 받거나 로컬 보존 기한이 지나면 로컬 확인 정보도 지운다. 410·키 유실·원 실행 ID 유실로 결과를 특정할 수 없으면 자동 새 생성 없이 정지한다. 키만 있으면 원 입력이 없어도 자격이 유지되는 동안 결과 조회는 가능하다. 조회 실패·bound·unobserved는 확인 완료로 간주하지 않는다 |


<a id="time-errors"></a>
## 오류·관측·후속 실행 검증

공통 C05 형식으로 statusCode:int, error:string, message?:안전한 문구, field?:허용 키, retryable?:bool. 예 `{"statusCode":400,"error":"VALIDATION_FAILED","field":"seconds","retryable":false}`. 신규 code를 공통 filter에 명시 매핑하고 현행 Nest·DomainError·비정형 500도 adapter에서 분기한다. 아래 02 전용 외에는 두 API 공통이다.

| HTTP · error | 서버 조건 | FE 처리 |
| --- | --- | --- |
| 400 VALIDATION_FAILED / INVALID_RELATION | 형식·view·분기·일자·범위·금액 또는 열람 가능한 P와 하위 귀속 불일치 | 필드/기간 오류 표시, 원입력 유지. 금지 대상을 구분해 주지 않는다 |
| 401 AUTH_REQUIRED / SESSION_EXPIRED | 인증 무효·만료 | Auth의 정상 갱신/안전한 로그인, 새 세대에 저장 자동 반복 금지 |
| 403 FORBIDDEN / 404 NOT_FOUND | Origin·기능 거절 또는 대상 없음·권한 은닉·작업 종료 | 해당 문맥 노출 중단, 허용 화면 복귀. 단일 은닉 404로 실행을 폐기하지 않는다. 불명 저장은 result 자격을 별도로 확인 |
| 409 REVISION_CONFLICT / STATE_CONFLICT | 소속 판본 불일치, 관계·구형 이행 충돌, 02 미적용 종결 또는 이미 사용한 실행 | NAV-01·후보 재조회, 실행 상태와 원 키 확인. 요율·대상 무음 교체 금지 |
| 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING | 02 원 키 다른 값 또는 다른 의도가 같은 실행을 점유 중 | 원 입력과 키로만 대조하고 진행 중이면 대기 후 결과 확인 |
| 410 RESULT_EXPIRED | result·02의 기한 경과/파기 | 재생 중단, 자동 신규 저장 금지 |
| 413 PAYLOAD_TOO_LARGE / 415 UNSUPPORTED_MEDIA_TYPE | 02 공통 요청 한도 초과/JSON 외 형식 | 입력·adapter 확인, 재전송 중단. 유효 최대 UTF-16의 escape와 UTF-8 표현까지 수용하도록 한도 검증 |
| 429 RATE_LIMITED | 요청 제한 | 대기 후 읽기, 쓰기 시도는 확정 여부 먼저 확인 |
| 503 READ_FAILED / WRITE_FAILED / RESULT_UNKNOWN, 500 INTERNAL_ERROR | 조회 실패, 02 확정 전 실패/확정 불명, 예상하지 못한 오류 | 읽기 재시도, 02는 원 입력 보존·결과 조회. 기술 오류·외부 원문 미노출 |

- event key는 01 `onehand.time.entries.succeeded`·`onehand.time.entries.failed`, 02 `onehand.time.save.succeeded`·`onehand.time.save.replayed`·`onehand.time.save.failed`다. application logger port로 requestId·고정 view/source·결과 분류·소요·재시도성만 허용한다. 정상 읽기 debug, 확정·재생 info, 검증·기대 충돌 debug/info, 인증·인가·의도 불일치 warn, DB·결과 불명·내부 오류 error. 외부 공급자 호출 없음. FE 취소를 서버 실패로 기록하지 않는다. URL·헤더·키·지문·메모·이름·행·금액·자격·원 오류·stack은 일반 로그·분석·브라우저 영속 캐시에 남기지 않는다. 원본·백업의 저장 보호와 감사 접근 통제는 Q-005·026 조건이다.
- 후속 구현에서 BE는 선언·데코레이터 위 `// 역할 : ...`, controller `// API : ...`, 내부 mapper까지 `// 기능 : ...`와 권한·T1·T2·결과 처리 `// 1. ...` 순서다. FE는 컴포넌트·hook·handler·adapter와 명명 함수의 한 줄 한글 `// 기능 : ...`, 다단계 번호·필요한 `// 이유 : ...`·`// 의미 : ...`를 사용한다. 부작용 callback 분리, 임시 console 금지. 단순 번역 대신 입력 소유·기기 계측과 서버 확정의 차이·복구 이유를 적는다. DB 주석은 [도입 조건](../DB-SCHEMA/TIME.md#time-migration)을 따른다.
- **미실행**. 실제 controller에 원문·전역 pipe·Origin·preflight·필터·request ID 노출, 01 각 view의 다른 W/과거 M/제한 역할·빈 결과·오류·다량 집계, 02 수동/타이머 경계·DB 금액·복합 FK·기한, 동시 최초 키·다른 키 동일 실행·정리·적용 순번·순번 실패·commit 유실을 주입해 검증한다. 화면은 목/live 전환, 언어·키보드·자정·DST·절전·두 탭·회수·G76 복귀·저장 후 읽기 실패에서 표시·순서·입력·중복 여부를 확인한다. 청구 후보·snapshot 검증은 해당 업무와 함께 수행한다.

### 2차 보완 · 실행과 결과 판독 예

- 같은 탭에서 600ms 정지 후 재개해 600ms 더 썼으면 1초다. 0초는 저장 불가다. 02의 타이머 7초·20.00 USD는 4센트다. 같은 실행·다른 의도가 미확정 원장 대기 뒤 원본을 발견하면 새 시간도 원 결과 ID도 주지 않는다. 원 키의 01 result로 확인한다. 회전 후 원 입력을 보전한 경우와 재로그인 뒤 결과 확인만 가능한 경우를 구별한다. 계정 확인 예외 복귀도 새 실행 ID로 우회하지 않는다.
- records의 referenceDay 26일과 보고 초기 구간 11~25일은 별개다. 전 기간 7초가 이 구간에 들어가지는 않는다. 별도 수동 1,800초를 같은 날·P에 더한 경우 1,807초, 금액을 정한 행 합 4센트·미입력 1건이다. 미입력의 행 금액은 null, 0 요율이면 0이다. 01의 해당 권한·목적에만 표시한다. 후속 보고·후보 갱신 실패에는 [읽기만 재시도](COMMON.md#work-recovery)한다.
