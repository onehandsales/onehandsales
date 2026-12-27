# INVOICE API · 청구서

2026-12-27 KST · **draft · 5-17 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · 4단계 윤곽의 2026-12-17 별도 검토·보완 이력 보존 · [별도 검토](../../EXECUTION_PLAN.md#stage5-17-review-20261227)

책임 후보: Invoices application / PaymentConnection application; Time/Client/Company 공개 port. 데이터 객체: [D09·D06·D14](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-INVOICE-01](#api-invoice-01) | 청구 목록·연결 탭 | `GET /api/workspaces/:workspaceId/invoices` | 신규 |
| [API-INVOICE-02](#api-invoice-02) | 청구 편집·미리보기·전달/입금 결과 | `GET /api/workspaces/:workspaceId/invoices/:invoiceId` | 신규 |
| [API-INVOICE-03](#api-invoice-03) | 청구 초안 생성 | `POST /api/workspaces/:workspaceId/invoices` | 신규 |
| [API-INVOICE-04](#api-invoice-04) | 청구 전체 편집 확정 | `PUT /api/workspaces/:workspaceId/invoices/:invoiceId/draft` | 신규 |
| [API-INVOICE-05](#api-invoice-05) | 편입 가능한 시간 조회 | `GET /api/workspaces/:workspaceId/invoices/:invoiceId/time-options` | 신규 |
| [API-INVOICE-06](#api-invoice-06) | 시간 선택을 검증된 편집 초안으로 준비 | `POST /api/workspaces/:workspaceId/invoices/:invoiceId/time-preparations` | 신규 |
| [API-INVOICE-07](#api-invoice-07) | 청구 기본값·공간 표시 설정 조회 | `GET /api/workspaces/:workspaceId/invoice-settings` | 신규 |
| [API-INVOICE-08](#api-invoice-08) | 신규 청구 기본값 저장 | `PUT /api/workspaces/:workspaceId/invoice-settings/defaults` | 신규 |
| [API-INVOICE-09](#api-invoice-09) | 공간 청구 표시 설정 저장 | `PUT /api/workspaces/:workspaceId/invoice-settings/presentation` | 신규 |
| [API-INVOICE-10](#api-invoice-10) | 청구 즉시 전달·예약 접수 | `POST /api/workspaces/:workspaceId/invoices/:invoiceId/deliveries` | 신규 |
| [API-INVOICE-11](#api-invoice-11) | 아직 실행되지 않은 청구 예약 취소 | `POST /api/workspaces/:workspaceId/invoices/:invoiceId/deliveries/:deliveryId/cancellation` | 신규 |
| [API-INVOICE-12](#api-invoice-12) | 입금 한 건 기록 | `POST /api/workspaces/:workspaceId/invoices/:invoiceId/receipts` | 신규 |
| [API-INVOICE-13](#api-invoice-13) | 온라인 수납 연결·카드 설정 읽기 | `GET /api/workspaces/:workspaceId/payment-connection` | 신규 |
| [API-INVOICE-14](#api-invoice-14) | 수납 연결 시도 시작 | `POST /api/workspaces/:workspaceId/payment-connection-attempts` | 신규 |
| [API-INVOICE-15](#api-invoice-15) | 수납 연결 진행·재요청·취소 | `POST /api/workspaces/:workspaceId/payment-connection-attempts/:attemptId/actions` | 신규 |
| [API-INVOICE-16](#api-invoice-16) | 온라인 수납 카드 활성값 저장 | `PUT /api/workspaces/:workspaceId/payment-connection/card-setting` | 신규 |

<a id="invoice-wire"></a>
## 5-17 공통 전송·실행 기준

[5-17 DB](../DB-SCHEMA/INVOICE.md#invoice-source) · [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-17) · [자체 점검](../../EXECUTION_PLAN.md#stage5-17-draft-20261227) · [C01~14](COMMON.md). 01~06은 User Web용 신규 계약이다. 07~09(5-18), 10~12(5-19), 13~16(5-20)은 4단계 윤곽과 연결 확인만 유지한다. 공급자·이행·단위 간 조건이 남은 draft다.

| 경계 | 01~06에 공통인 닫힌 규격 |
| --- | --- |
| 호출 | 위 경로의 workspaceId=W, 있으면 invoiceId=D 모두 필수 UUID. GET body 없음, 03·04·06은 query 없이 application/json 객체 하나. JSON 응답과 X-Request-Id를 사용하며 쿠키 자격·쿠키 변경·폼·파일 바이트 없음. 목록과 후보는 전체 배열 길이가 건수다. 별도 내보내기·cursor·페이지·합계 필드는 명시된 경우만 있다. 각 필드 필수·non-null이 기본, ?는 생략 가능, nullable만 명시 null 가능. 허용 외 path/query/body·중복 키·중복 단일 헤더·잘못된 UTF-8·NUL·고립 surrogate·타입 자동 변환·배열의 빈 자리·무효 UUID·숨은 키 거절 |
| 헤더 | 현행 App Authorization Bearer 및 NAV-01의 X-Workspace-Membership(M UUID)·X-Membership-Revision(R) 각 하나 필수. X-Request-Id 선택(C09). 03·04·06만 Idempotency-Key UUID v4 하나 필수. 01 result만 X-Invoice-Result에 원 제출 UUID v4 한 개. 둘을 섞지 않는다. 변경 시 사용자 선택 교체 키 replaceIntent는 03·04 JSON에서만 선택 UUID v4. CORS 허용·게이트웨이 마스킹과 헤더 전달, 응답 Cache-Control no-store·개인 요청 병합 차단 확인. 허용된 User Web origin의 preflight에는 실제 method와 Authorization·Content-Type·위 사용자 정의 헤더를 반영하고 응답의 X-Request-Id를 노출한다. 쿠키 fallback과 Origin만으로 인가하는 경로는 없다. |
| 타입 | ID=하이픈 소문자 UUID, R=JSON 정수 0..2147483647. day=1900~9998 실제 달력 YYYY-MM-DD, at=UTC 밀리초 ISO instant(Z). money=0..99999999999 정수 cent. 누적 금액과 여러 기록의 초 합은 부호·선행 0 없는 십진 문자열(0은 "0"). 단일 시간 seconds는 1..9007199254740991 정수. 수량·가격·비율 decimal은 [DB 4절](../DB-SCHEMA/INVOICE.md#invoice-money)의 문자열. status=Drafted/Scheduled/Sent/Paid. currency="USD". enum은 대소문자까지 일치한다 |
| 접근 | AuthGuard→현재 계정·기기·세션 → W·M 판본·유효한 소속과 사람 A → N(초대 소속 차단) → 필요한 O(Owner)와 J(실제 P 허용) → W/C/P/D 및 자식·파일 귀속. [5-4](../DB-SCHEMA/WORKSPACE_TEAM.md#access) 권한 port를 사용한다. 소속 행 존재·플랫폼 ADMIN·팀 관리자만으로 불가. 미가입·초대 만료·정지·회수 거절. 사람 A가 없거나 여러 개면 임의 선택 없이 503 READ_FAILED로 중단한다. 실패 원인은 운영 진단에만 분류한다. |
| 공개 협력 | Invoices application → 접근·프로젝트·고객·회사·기본값·시간·서비스 증명·자산 공개 port. 입력은 현재 주체·W/M/P와 필요 ID·기대값·동일 transaction context, 출력은 허용 관계·원본값·검증 결과. 다른 feature의 repository·Prisma 타입·HTTP 호출을 가져오지 않는다. 접근 투영 provider와 변경 조정자를 분리 등록한다. 순수 domain은 계산·허용 상태, infrastructure는 Prisma와 SQL을 맡는다 |
| 읽기·동시성 | 01 일반·02·05는 읽기 전용 REPEATABLE READ와 현재 권한 재검사, 01 result는 별도 의도 공유 잠금, 03·04는 두 T, 06은 단일 T. [확정 순서](../DB-SCHEMA/INVOICE.md#invoice-atomic)를 전 분기에 적용한다. 마지막 검사 후 회수까지 원자적인 네트워크 전달을 보장하지 않는다. 응답 직전 자격 상실이 확인되면 차단하고 FE도 이전 세대 자료를 제거한다 |

Nest controller는 raw 단계에서 중복 JSON/쿼리와 프로토타입 키를 먼저 거르고 Guard/resolver, ParseUUIDPipe·EmptyRequestPipe, 중첩 DTO의 ValidationPipe(whitelist, forbidNonWhitelisted, transform, 원시 타입 엄격 검사)를 적용한다. 인증 헤더·본문에서 M을 주장해도 현재 User·W·M·A 관계를 대신하지 못한다. Mapper가 날짜·BigInt·enum을 아래 형식으로 명시 변환한다. 현행 BE의 빈 Pipe·오류 filter·권한 repository가 모든 검사를 구현했다고 간주하지 않는다. 현재 라이브러리가 JSON을 객체로 만들기 전에 크기·부호화·중복 키를 판정해야 한다. 공통 헤더 이름은 대소문자를 구분하지 않고 중복 병합 전 거절한다. 대소문자가 다른 enum, 숫자·bool 자리에 온 문자열이나 반대 변환도 금지한다. R과 count는 유한 정수이며 역직렬화로 소수·지수가 정수처럼 바뀌지 않게 원시 토큰을 검사한다. 응답의 일자도 UTC instant로 직렬화하지 않는다.

<a id="invoice-status"></a>
### 권한·상태·후속 협력

| 저장본 | 01 일반·02 상세/내부 미리보기 | 04 편집·05/06 시간 | 후속 허용 범위(5-19·20 확인) |
| --- | --- | --- | --- |
| Drafted, paidMinor=0 | N+J | N+O+J, 금액 0·빈 문서도 가능 | 저장된 양의 총액·항목이 있어야 전달. 잔액 있으면 비구독 수동 입금 가능 |
| Scheduled | 동일 | 불가 | 현재 예약 취소 선행. 그 예약 외 과거 발송이 있으면 Sent, 없으면 Drafted로 돌아간 뒤 재조회 |
| Sent, 미입금 | 동일 | 불가 | 명시 재전달·예약은 최초와 같은 검증 기준으로 저장 내용·선택 수신자·양수 총액과 구독형 카드 조건을 재검사한다. 비구독 입금은 잔액 내에서만 가능 |
| 일부 입금 Drafted/Sent | 동일 | 불가 | 재전달 금지, 잔액 내 추가 입금만 |
| Paid | 동일 | 불가 | 잔액 0, 추가 입금·재전달 불가 |
| 전달 의도 처리 중·결과 불명 | 마지막 확정 상태와 미결을 따로 표시 | 충돌하는 변경 보류 | 새 전달·입금으로 덮지 않는다. 외부 확인·대사 후 재조회 |

- N 일반 소속도 청구 읽기 화면에 필요한 금액·저장 본문을 본다. Partner(전체 P)·Collaborator(선택 P)는 J가 성립해도 N에서 차단한다. 소속별 실제 매핑과 민감 필드 열람 한도는 Q-003·004 확인 전 확대하지 않는다. 01 create-context/result·03은 추가 O, P가 정해진 순간 J도 필요하다. 03은 고객과 프로젝트를 만들 권한을 주지 않는다. 업무 작성자·시간 수행 M·기본 담당자·수납 A는 서로 다른 역할이다. 표의 N+J는 단건 기준이다. 모든 후속 변경도 N+O+J와 D·현재 R, 저장 확정과 미저장 입력의 분리가 전제다. 예약 취소 직후에도 새 판본·잔액·처리 상태를 02에서 다시 확인한다. 02의 editable은 내용 변경 허용값이다. 발송·예약 취소·입금 제어는 Owner 자격과 상태표로 별도 결정한다. 예컨대 Sent는 editable=false이면서 허용된 수납은 가능하다.
- 전달·예약은 저장본 D·R, 수신 담당자 집합·메일 입력·저장 첨부 refId 순서, 일정과 현재 권한을 다시 본다. 예약은 현재 UTC 기준 오늘 뒤의 발행일, 구독형은 카드 연결 조건이 있다. 처리 중은 5-19가 제공하는 차단 신호이며 별도 문서 enum으로 승격하지 않는다. 예약 취소는 대상 예약 ID와 실행 상태를 검사한다. 전달 당시 사본과 충돌 범위는 [DB 7.1](../DB-SCHEMA/INVOICE.md#invoice-assets) 참조. 메일 접수·도달·예약 실행을 목 성공에서 추측하지 않는다. 10의 scheduledIssueDate는 잠근 D.issued와 같아야 한다. 발송창에서 다른 날짜로 편집본을 우회하지 않는다. 미저장 변경은 명시 저장 또는 폐기 뒤 진행한다.
- 입금은 비구독·예약 없음·잔액 양수에서 금액·지급일·현재 R 확인, 입금 근거·누적액·상태·잔액과 장부 수입의 단일 반영 근거를 함께 확정한다. 부분 입금은 기존 상태 유지, 전액만 Paid. 5-19/25가 동일 입금 ID의 중복과 취소·오류 경계를 확인한다. 10~12의 원 요청 복구 후 02로 이력 확인, 01과 장부·프로젝트·고객 집계 갱신. 02에 특정 금액이 보인다는 사실만으로 원 제출 성공을 판정하지 않는다. 자동 수납·반복 발행·연체료 부과·고객 공개 결제 없음.

<a id="invoice-recovery"></a>
### 같은 의도·실패·실행 기한

1. 03·04 최초 유효 제출에 원 입력과 키, 대상, 화면 세대와 기대 R을 고정한다. 키는 W/M에서 두 명령이 공유한다. [DB 결합](../DB-SCHEMA/INVOICE.md#invoice-command)과 실행 지문은 요청자·의미·로그인 세대를 구분한다. 같은 키·다른 명령/대상/배열/입력은 409, 같은 입력·다른 키의 별도 생성은 허용한다. CREATE에는 원 의도에서 고정한 기본값이 필요하고 EDIT에는 판본이 바뀐 뒤에도 최초 성공인지 식별할 수 있어야 한다. 05/06 후보와 준비는 이 결과 키로 찾지 않는다. 03/04 지문에는 정규화한 ID와 정수, 배열 순서와 전송한 문자열 그대로를 넣는다. 같은 값의 1과 1.00도 decimal 원문이 다르면 다른 입력이다.
2. T1 전 실패·T1 commit 뒤 T2 전 장애·T2 rollback·성공 후 연결 소실을 구분한다. 불명일 때 잠근 제출을 새 키로 바꾸지 말고 01 result를 읽는다. unobserved도 지연 요청이 나중에 도착할 수 있다. 같은 원문·키의 재시도만 허용한다. bound는 재개 조건 일치와 원 입력·파일/증명 재확보 시 같은 키로만 진행한다. 사용자가 확인된 미적용 입력을 고치면 [대체 T1](../DB-SCHEMA/INVOICE.md#invoice-atomic)을 거친다. 오래된 R을 최신 R로 바꿔 자동 재제출하지 않는다. 대체 응답 소실은 새 키로 먼저 확인한다. 교체 a→b에서 b가 미관찰이면 a의 마감이나 불명도 확인한다. b의 결합 전 거절이 확실하면 a, b가 bound라면 b만 재개·대체한다. b의 최초 실행을 확인할 수 없으면 같은 실행 세대·키·동일 제출 외 재시도 금지다. b가 이미 결합됐다면 a의 이후 파기와 무관하게 b부터 찾는다.
3. applied는 최초 결과와 현재 02를 분리한다. 로그인 세대가 달라도 같은 원 M/A·현재 자격이면 결과만 확인할 수 있다. 이전 실행의 재개·대체는 막는다. 회수 후 재가입은 새 M이며 과거 키를 넘기지 않는다. closed는 이전 제출이 더 쓰지 못함을 확인한 후에만 별도 의도를 명시한다. 기한 만료와 결과 표식 파기는 410으로 재사용을 거절한다. 원 키 유실은 내용·번호·합계로 동일 의도를 입증할 수 없다. 원문 유실은 결과 GET만 가능하다. 목록과 확정 증거를 대조하고 불명 중 새 자동 저장을 막는다. 06은 준비 재생만 허용한다. superseded=true는 후속 키가 존재한다는 뜻이다. 후속 제출이 실패했다는 뜻은 아니다. 대체 연쇄의 마지막 키부터 확인하고 후속 키가 없으면 자동 재등록을 막는다. 최초 결합 전에 거절된 것이 확실한 입력만 미적용 결합 대체 없이 수정해 새 의도로 보낼 수 있다. unobserved·canResume=false·410·회원 세대 변경은 각각 미적용 확증이 아니다. unobserved에서 이전 세대의 원 요청을 새 세대에 신규 결합하지 않는다. 다른 소속으로 키를 복제한 요청은 과거 결과의 복구 수단이 될 수 없다.
4. [C05](COMMON.md#errors)의 statusCode·error·선택 field/message/retryable, X-Request-Id를 사용한다. 공통 400 VALIDATION_FAILED/INVALID_RELATION, 401 AUTH_REQUIRED/SESSION_EXPIRED, 403 FORBIDDEN, 404 NOT_FOUND(은닉 포함), 409 REVISION_CONFLICT/STATE_CONFLICT/IDEMPOTENCY_MISMATCH/OPERATION_PENDING, 410 RESULT_EXPIRED, 429 RATE_LIMITED, 503 READ_FAILED/WRITE_FAILED/RESULT_UNKNOWN, 500 INTERNAL_ERROR. JSON 외 형식은 415 UNSUPPORTED_MEDIA_TYPE, 실제 수신 한도 초과는 413 PAYLOAD_TOO_LARGE다. 한도는 Q-026에서 규격별 검증한다. DB 저장 실패가 확정된 경우와 결과 불명은 다른 안내다. 파일 자체의 413 FILE_TOO_LARGE/415 FILE_TYPE_UNSUPPORTED는 ASSET-01 수신 단계다. 별도 필드 오류·로그 수준과 새 코드는 각 절 및 하단 참조. 기존 Nest 오류도 안전한 공통 안내로 변환한다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","field":"expectedRevision","retryable":false}
```

<a id="api-invoice-01"></a>
## API-INVOICE-01 — 청구 목록·연결 탭

- **연결 요구·관계:** [REQ-INV-001](../../FUNCTIONAL_SPEC.md#fn-req-inv-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-001) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-PRJ-002](../../FUNCTIONAL_SPEC.md#fn-req-prj-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-002) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004) · [REQ-INV-002](../../FUNCTIONAL_SPEC.md#fn-req-inv-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-002) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004)
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>).

**GET /api/workspaces/:workspaceId/invoices** · InvoiceListQuery → 200 InvoiceListView. Invoices query가 view 하나(생략 시 list), 아래의 추가 query만 허용한다. 응답은 view와 해당 열의 필드만 가진다. 01은 D를 모르는 생성 복구에도 쓴다. 02와 합치면 201을 잃은 제출을 D로 찾을 수 없다.

| view·소비 화면 | query·접근 | 반환 필드와 빈 값 |
| --- | --- | --- |
| list · 전체 InvoiceList | 없음, N 및 행별 J | items:ListRow[] 전체. id:ID, number:양의 십진 문자열, clientName·projectName:생성 당시 문자열, projectId:ID, recurring:bool(반복·구독이면 true), status, issued·due:day, totalMinor·paidMinor:money, currency. 다른 고객 식별은 문서 id로, 동명 P는 projectId로 구분 |
| client · ClientInvoices | clientId:ID 필수, N+해당 C 및 행별 J | clientId, items:Card[], asOf:day, balances:Balance. Card={id,number,status,totalMinor,currency}. 집계 대상은 해당 C의 허용 문서 전체 |
| project · 프로젝트 개요·청구 탭 | projectId:ID 필수, N+J. summaryOnly는 생략 또는 문자열 true(개요)만 | projectId, asOf, balances. summaryOnly를 생략한 탭에서만 items:(Card+paidMinor:money+balanceMinor:정수 원차액)[] 추가. 원차액=totalMinor−paidMinor |
| project-balances · 일반 프로젝트 목록 | 없음, N+허용 P만 | asOf, items:{projectId,balances:Balance}[] 전체. 청구 없는 허용 P도 0으로 반환한다. 조회 실패·누락 P를 0으로 간주하지 않는다 |
| timesheets · ProjectTimesheets | projectId:ID 필수, N+J | projectId, items:{id,number,status,seconds:십진 문자열}[] 중 저장 시간 사본이 있는 문서만. 전달·준비 횟수와 무관하게 문서별 원시 초를 한 번 합한다. 안전 범위에서만 합을 Number로 바꾸고 3600으로 나눠 formatNumber의 최소·최대 소수 2자리로 표시한다(54초→0.02). 그 밖에는 정확한 초 합을 표시한다 |
| create-context · 생성창 초기화 | 없음, N+O | today:day, dueDays:0..3650 정수. 현재 기본값에서 빈 기한은 30. 문서·번호·명령을 만들거나 기본값 전체를 전송하지 않는다 |
| result · 생성/저장 복구 | query 추가 없음, 전용 헤더와 현재 N+O, 기록 있으면 원 M/A와 남은 대상 J | 아래 상태 합집합. 같은 W·M의 원 제출 키로만 찾는다. 전체 목록·단기 준비 결과는 섞지 않는다 |

**Balance**={currency,overdueMinor,outstandingMinor,paidMinor} 금액 셋은 십진 문자열. 문서마다 max(0,totalMinor−paidMinor)를 due<asOf(UTC 오늘)이면 overdue, 같거나 이후면 outstanding, paid에는 paidMinor 전액을 더한다. Drafted 포함, 상태 이름만으로 배제하지 않는다. USD 외 자료는 섞어 더하지 않는다. 초과 입금 이행 표본은 원차액과 0 하한 집계의 차이를 보존 대조한다. 고객·개요는 세 종류, 프로젝트 표는 미수 두 종류의 합과 입금, 청구 탭은 개별 차액을 표시한다. 예컨대 어제 만기 1000 중 300 입금, 오늘 만기 Drafted 500이면 700·500·300이다. 시간·입금·첨부 join으로 총액을 증식시키지 않고 각각 D로 먼저 집계한다.

- list는 issued DESC·id DESC, 탭은 number ASC·id ASC로 안정화하고 P 집합은 ID 순으로 보낸다. 현 FE는 목록에서만 발행·기한의 달력 문자열 또는 번호의 숫자 정렬과 같은 방향 ID 동률 해소, projectId 일치 및 number·clientName·projectName을 공백 하나로 이은 값에서 trim한 검색어를 양쪽 en-US 소문자로 부분 비교한다. Unicode 정규화·내부 공백 축약 없음. 번호 정렬은 Number 대신 문자열 길이·사전순 또는 BigInt를 쓴다. 프로젝트 옵션은 원 목록의 Map처럼 ID 첫 위치와 마지막 표기를 쓴다. 상태는 표시값, 별도 고객/상태 필터·서버 q·sort·페이지는 현재 제공하지 않는다. 목의 data-client-id·:invoice-created- 접두 판정은 식별·권한 조건이 아니다. live 목록의 영속 D는 UUID로 상세 연결하고 반복 아이콘은 recurring으로 표시한다. 기존 목 read는 seed만 현재 C/P 이름으로 덮고 실제 생성된 documents에는 생성 당시 표시를 쓴다. live는 저장본을 사용하고 현재 이름은 고객·프로젝트 선택지에서 확인한다.
- /app/invoices, /app/invoices/:invoiceId, 기존 pending 리다이렉트에서 진입한다. 검색·필터·정렬·선택은 계정/W/M과 방문 키별 휘발 상태로 보존한다. 과거 URL q는 한 번 읽은 뒤 replace로 제거하고 새 URL·referrer·분석 로그에 넣지 않는다. 이미 기록된 외부 이력까지 지울 수 없다. 빈 원 목록, 필터 불일치, GET 실패를 나눈다. 새 문서가 필터에 가려져도 조건을 지우거나 생성을 반복하지 않는다. InvoiceWorkspace의 projectIds에는 문서 없는 P도 있다. 생성 문맥은 PROJECT-01 choice로 검증한다. 목록 단독의 기존 project 필터는 list에 일치 P가 없으면 결과 없음·필터 해제를 안내한다. 임의 P의 존재를 판별하기 위해 모든 프로젝트 ID를 추가로 내주지 않는다.
- C04 전체 조회 예외다. 전체 후보·현행 브라우저 검색·선택 복원을 위해 행 투영만 묶고 서버에서 권한과 합계를 한 집합으로 구한다. 목록·05의 비용은 허용 행 수에 비례하고 정렬은 O(n log n), 집합 접근 검증과 요약은 P별 일괄 처리한다. 본문·이력·메모·파일은 목록에 싣지 않는다. Q-026에서 최대 W/P·원시 시간 수, 메모리·쿼리 계획·재인가 대기·응답 한도를 재고 수용 불가면 제공 전 검색·페이지와 전체 집계를 함께 재설계한다. 일부만 성공하거나 페이지 부분합으로 대체하지 않는다. 01 project의 summaryOnly는 개별 DTO와 본문을 구성하지 않고 필요한 금액·기한 열로만 집계한다. C/P 합계와 행은 동일 snapshot·동일 허용 집합에서 얻고 P가 많은 경우에도 행마다 인가 쿼리를 반복하지 않는다. 최종 검사는 W·M의 접근 변경 순번과 관계 집합을 일괄 대조하며 전 문서 잠금을 잡지 않는다. 실제 상한이 불명인 전체 조회는 조건부다. DB·전송·렌더 한도 위반은 503 READ_FAILED와 재조회 안내로 끝내며, 적용 전에 전체 집합과 같은 결과를 검증할 수 없는 규모는 개방하지 않는다.
- NAV-02 search-sources와 NAV-03 dashboard-values는 공개 Invoices query port(주체·W·허용 P·검색/기간·context → 허용 문서 ID·번호/표시명, 기간별 통화 집계·허용 활동)를 사용한다. 대시보드 미수의 Sent·발행일 조건, 장부 기반 입금과 전달 활동을 고객 전체 잔액과 구분한다. 직접 01 요청으로 중복 배정하지 않는다. 후행 5-25·29가 확인한다. 공통 입력은 호출자·W/M·허용 P 교집합·읽기 context다. search-sources에는 D·번호·생성 당시 clientName/projectName·issued·status·totalMinor·currency만 공급한다. dashboardFinance는 통화 일치·기간 양끝 내 issued·Sent만 D별 잔액/기한 합과 대상 ID로, 입금은 장부 수입으로 읽는다. 일정은 D/P·번호·issued·상태·총액·통화, 활동은 허용 D·번호·전달 ID·행위자 표시·발생/취소 시각·실제 결과 분류다. 메일 상세는 별도 O와 해당 전달 열람권이 있을 때만 당시 수신처·제목·메시지를 제공한다. 실패·예약·미결을 발송 성공으로 기록하지 않는다.

**ResultView**. state=unobserved는 현재 원장 미관찰만 반환한다. 네 상태 모두 view="result"와 state 필수, operation과 나머지 필드는 해당 분기만 반환한다. bound는 operation:CREATE/EDIT, executeBefore:at, canResume:bool. 권한·실행 문맥·시간·부모·해당 R·상태와 고정한 기본값을 확인할 수 있는 데까지만 true다. 입력을 보관하지 않아 원문 일치·준비·파일·서비스 증명까지 보장하지 못한다. applied는 operation과 result:WriteResult={id:ID,number:문자열,revision:R}, closed는 operation과 superseded:bool. executeBefore가 지난 미마감 bound는 canResume=false로만 읽고 마감 후 closed로 전환한다. 실행 마감은 결과 마감과 다르다. replayUntil 이상 또는 RETIRED는 410, 대상이 파기된 거부 표식은 현재 원 M/A·O까지만 보고 내용을 내지 않는다. 다른 소속의 키 존재를 탐색하지 않는다. 실패는 같은 GET만 재시도한다. GET은 T1·T2 실행, 연장, 마감을 하지 않는다. 실행 지문은 원 키·기록된 버전으로 현재 실행 문맥을 계산해 대조한다. EDIT에서는 R 증가 여유와 편집 자격도 필요하다. 검증 기반 장애는 false로 숨기지 않고 503으로 둔다.

요청 예는 공통 헤더와 GET /api/workspaces/10000000-0000-4000-8000-000000000020/invoices에 아래 query 중 하나를 붙인다. 마지막 행의 키는 헤더로만 보낸다.

| 소비 | query 예 |
| --- | --- |
| 전체·고객 | ?view=list 또는 ?view=client&clientId=10000000-0000-4000-8000-000000000003 |
| 프로젝트 탭·개요 | ?view=project&projectId=10000000-0000-4000-8000-000000000002 또는 개요에서만 뒤에 &summaryOnly=true 추가 |
| 프로젝트 목록·시간 | ?view=project-balances 또는 ?view=timesheets&projectId=10000000-0000-4000-8000-000000000002 |
| 생성 초기화·복구 | ?view=create-context 또는 ?view=result (X-Invoice-Result 헤더 예 10000000-0000-4000-8000-000000000021) |

**200 예**. 순서대로 view=list, client, project, project-balances, timesheets, create-context, result. HTTP에는 각 객체를 따로 돌려준다.

```json
{"view":"list","items":[{"id":"10000000-0000-4000-8000-000000000001","number":"1001","clientName":"North","projectName":"Atlas","projectId":"10000000-0000-4000-8000-000000000002","recurring":false,"status":"Drafted","issued":"2026-12-27","due":"2027-01-26","totalMinor":4347,"paidMinor":0,"currency":"USD"}]}
```
```json
{"view":"client","clientId":"10000000-0000-4000-8000-000000000003","items":[{"id":"10000000-0000-4000-8000-000000000001","number":"1001","status":"Drafted","totalMinor":4347,"currency":"USD"}],"asOf":"2026-12-27","balances":{"currency":"USD","overdueMinor":"0","outstandingMinor":"4347","paidMinor":"0"}}
```
```json
{"view":"project","projectId":"10000000-0000-4000-8000-000000000002","items":[{"id":"10000000-0000-4000-8000-000000000001","number":"1001","status":"Drafted","totalMinor":4347,"paidMinor":0,"balanceMinor":4347,"currency":"USD"}],"asOf":"2026-12-27","balances":{"currency":"USD","overdueMinor":"0","outstandingMinor":"4347","paidMinor":"0"}}
```
```json
{"view":"project-balances","asOf":"2026-12-27","items":[{"projectId":"10000000-0000-4000-8000-000000000002","balances":{"currency":"USD","overdueMinor":"0","outstandingMinor":"4347","paidMinor":"0"}}]}
```
```json
{"view":"timesheets","projectId":"10000000-0000-4000-8000-000000000002","items":[{"id":"10000000-0000-4000-8000-000000000001","number":"1001","status":"Drafted","seconds":"3607"}]}
```
```json
{"view":"create-context","today":"2026-12-27","dueDays":30}
```
```json
{"view":"result","state":"applied","operation":"CREATE","result":{"id":"10000000-0000-4000-8000-000000000001","number":"1001","revision":0}}
```

개요 단독과 원 요청 확인의 다른 200 분기는 각각 아래처럼 반환한다. 시각은 형식 예이며 운영 기한을 정하지 않는다.

```json
{"view":"project","projectId":"10000000-0000-4000-8000-000000000002","asOf":"2026-12-27","balances":{"currency":"USD","overdueMinor":"0","outstandingMinor":"4347","paidMinor":"0"}}
```
```json
{"view":"result","state":"unobserved"}
```
```json
{"view":"result","state":"bound","operation":"EDIT","executeBefore":"2026-12-27T03:00:00.000Z","canResume":true}
```
```json
{"view":"result","state":"closed","operation":"CREATE","superseded":true}
```

<a id="api-invoice-02"></a>
## API-INVOICE-02 — 청구 편집·미리보기·전달/입금 결과

- **연결 요구·관계:** [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004) · [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005) · [REQ-INV-007](../../FUNCTIONAL_SPEC.md#fn-req-inv-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-007) · [REQ-INV-008](../../FUNCTIONAL_SPEC.md#fn-req-inv-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-008) · [REQ-INV-006](../../FUNCTIONAL_SPEC.md#fn-req-inv-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-006) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004) · [REQ-INV-001](../../FUNCTIONAL_SPEC.md#fn-req-inv-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-001)
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [create-invoice-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [금액/항목 검증](<../../../../FE/user-web/src/features/invoices/model/invoice-content.ts>) · [invoice-time-editor.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [시간 수량/금액](<../../../../FE/user-web/src/features/invoices/model/invoice-time.ts>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>) · [invoice-values](<../../../../FE/user-web/src/features/invoices/model/invoice-values.ts>) · [invoice-workspace](<../../../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx>) · [invoice-delivery.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-delivery.ts>) · [invoice-receipt.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-receipt.ts>) · [invoice-receipt-adapter.ts](<../../../../FE/user-web/src/features/invoices/data/invoice-receipt-adapter.ts>) · [invoice-document.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-document.ts>).

**GET /api/workspaces/:workspaceId/invoices/:invoiceId** · InvoiceDetailQuery는 view=detail(기본) 또는 preview만 받는다. 200 InvoiceDetailView={view,document,currentPresentation}. N+J. 직접 URL·목록·연결 탭은 같은 D를 읽는다. Invoices가 현재 문서와 5-18 표시 투영·필요한 5-19 이력을 같은 읽기 시점에서 구성한다. 편집용 detail의 화면이 실제 사용하는 레이아웃만 적용하고 표시 설정 저장 권한은 부여하지 않는다. 편집·전달·시간·입금 제어는 현재 권한과 위 상태표를 모두 적용한다.

| 필드 | 200 형식과 소비 조건 |
| --- | --- |
| document 공통 | 01 ListRow에서 recurring을 제외(kind로 판정)하고 balanceMinor:money, revision:R, kind:single/recurring/subscription, note·taxId:string, companyName·senderName·senderEmail·senderAddress·recipientName·recipientEmail:string, branding:{logo:AssetRef 또는 null}, content, totals. 생성 당시 서식에서 문서가 쓰는 로고만 노출한다. 주소 없음은 빈 문자열이다 |
| detail 추가 | clientId:ID, repeat:null 또는 {interval:1..99 정수,unit:weeks/months,until:day 또는 null}, defaults:{sourceId:ID,sourceRevision:R}, editable:boolean, pendingDelivery:boolean. 기본값 원문은 원본 문서 필드와 중복 반환하지 않는다 |
| totals | subtotalMinor·discountMinor·taxMinor:money. totalMinor는 공통 필드다. 편집 계산 표시는 04와 같은 규격으로 확인하되 서버 결과를 우선한다 |
| content | items:ReadItem[] 순서대로, discount·tax:두 자리 비율 문자열, headerAsset·logoAsset:AssetRef 또는 null, hideLogo:bool, attachments:AssetRef[] 표시 순서. [AssetRef](ASSET_API.md#consumers)는 assetId·refId:ID, displayName:문자열 또는 null, mediaType:허용 MIME, sizeBytes:양의 정수. 첨부는 이름 필수. preview와 비편집 표시에서 숨긴 로고·가려진 회사 로고는 null. 편집에는 유지·대체할 저장본이 필요하다 |
| ReadItem | id:영속 ID, name·description·price:string, quantity:string 또는 아래 예외의 null, unit:fixed/hour/day/item, amountMinor:money, time:null 또는 {count:양의 정수,from:day,to:day,seconds:십진 문자열,entries:TimeLine[] 또는 PreviewTimeLine[] 또는 null}. 시간은 기간 최솟날~최댓날·표시 수량 세 자리(초 합이 안전 정수 초과일 때만 quantity=null, time.seconds로 표시), price 두 자리, amountMinor는 원래 금액 합. 일반은 time=null. detail에서 editable=true일 때만 service:null 또는 {id:ID,revision:R,currency:USD} 추가, 증표 없음 |
| TimeLine | id:시간 ID, day, taskName:문자열 또는 null, seconds, rateMinor:0..999999999 정수, amountMinor:money. detail의 editable=true일 때만 재선택용 TimeLine[]을 반환한다. preview에서 timesheet=true이면 PreviewTimeLine[]을 반환한다. 이 행은 TimeLine에서 id를 빼고 position:1부터의 그룹 내 순번과 note:문자열 또는 null을 더한 형태다. InvoiceTimeSnapshot.position 오름차순이며 항목 순서와 함께 고정한다. 두 경우 외 entries=null. 데이터 속성 표기를 위해 taskId·memberId·계정 정보를 내보내지 않는다. 현재 작업명이나 대체 링크를 만들지 않는다 |
| detail의 O 전용 | deliveries:{id:ID,mode:send/schedule,createdAt:at,scheduledAt·cancelledAt:at 또는 null,recipients:{email:string}[],state:pending/scheduled/sent/cancelled/failed/unknown}[], receipts:{id:ID,method:bank/cash/check/other,paidDate:day,amountMinor:money,memo:string,notify:bool}[]. 전달은 생성 시각, 수납은 기록 시각 오름차순, 동률은 id ASC다. 예약의 scheduledAt만 필수이며 즉시는 null, 실제 취소 때만 cancelledAt을 넣는다. recipients는 선택 순서, memo는 저장값, notify는 의도이며 발송 성공을 뜻하지 않는다. 이력 없음은 [], 권한 없는 투영은 키 없음. paidDate·memo는 목 day·note에 대응한다. 결과 상태·시각 대응은 5-19가 확인한다. 메시지·공급자 원문·전체 전달 사본 제외 |
| currentPresentation | 5-18 읽기 port(W,주체,context → id:ID,revision:R,layout:Studio/Foundation/Classic,paymentLayout:Side-By-Side/Single-Column, timesheet·lockAttachments·partialPayments·tipping·projectName·hideUnits·preciseRate·otherPayment 각 bool). 문서 R과 독립이다. 현재 표시 설정만 바꿔도 기존 미리보기는 새 표현을 사용한다. 원시 금액·사본 불변 |

- 청구서에 표시할 이름·연락처·금액은 InvoiceDocumentHeading과 본문에서 필요하다. 비Owner에게는 담당자 목록·이력·원본 시간 메모·편집 증표를 주지 않는다. 시간표의 원본 메모는 O에만 허용하고 N 일반은 note=null로 제한한다. 실제 비Owner 표시 범위는 Q-003·004 검증 대상이다. 권한·활성 연결·합계·이력이 깨졌으면 부분 정상 응답 대신 실패한다. 표본의 목록 전용 행은 읽기 제한 안내로 남기고 live에서 가짜 상세로 만들지 않는다. detail에서 이력 필드가 없는 경우 해당 제어와 이력 영역을 렌더하지 않는다. 목처럼 .length를 바로 읽거나 0건으로 안내하지 않는다. 5-19 확인 전에도 전달 상태는 state로 구별하고 mode나 cancelledAt만으로 성공을 만들지 않는다. pendingDelivery는 미해소 전달(결과 불명 포함)의 변경 차단 신호다. 금액·시간표를 포함한 표시 범위가 확인되지 않은 역할에는 해당 투영을 열지 않는다. preview는 모든 역할에서 원본 시간 ID를 생략한다. [invoice-preview-panels.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-preview-panels.tsx>)의 시간표는 저장 사본의 일자·당시 작업명·시분초(projectDuration)·시급·금액과 허용된 메모만 표시한다. [invoice-customer-preview.test.tsx](<../../../../FE/user-web/src/app/router/invoice-customer-preview.test.tsx>)의 언어 변경 전후 행 유지 조건은 live에서 D·문서 R·항목 id·position 조합을 key로 충족한다. 원본 식별자가 담긴 data 속성 대신 사본의 순번과 행 동일성을 검사한다. 이 표시는 원본 링크나 04·06 재선택 자격을 제공하지 않는다.
- 편집 중 preview는 저장본으로 이동할지 먼저 확인한다. 계속 편집은 입력 유지, 이동 확정은 미저장 초안을 반영하지 않는다. 전환 중 미확정 저장은 먼저 결과를 구분한다. preview의 pdf는 읽기 표현, share는 로그인과 재인가가 필요한 내부 경로, timesheet는 저장 시간표다. 표시 비활성·0건·읽기 실패를 나눈다. 첨부 잠금 안내는 결제·파일 공개 권한을 만들지 않는다. /invoice-generator와 분리한다. UI 번역과 사용자 입력을 분리해 이스케이프한 텍스트·보존 개행으로 렌더하고 HTML 삽입을 금지한다. InvoiceSharePanel은 현재 search와 hash를 이어 붙인다. live 복사 주소는 승인된 동일 origin의 `/app/invoices/{D}?view=preview`만 새로 만든다. q·panel·출발지·외부 인수·자격은 복사하지 않는다. 클립보드 실패는 복사 완료로 표시하지 않는다. preciseRate는 단가 소수 셋째 자리에 0을 보이는 설정이며 계산 단위를 바꾸지 않는다.
- 편집·미리보기 및 목록 배너의 카드 표시용 13은 연결 여부·활성 표시만 필요하다. 공급자 시도 비밀을 반환하지 않는다. 07은 설정 화면에서 직접 읽는다. 여기서 07을 다시 호출해 서로 다른 시점의 문서와 합치지 않는다. 02 실패 시 문서 재시도, 13 실패는 미연결로 판정하지 않는다. 404는 목록/허용 원 화면 복귀, 새 문서 자동 생성 없음. 구독형 수동 입금 거절 창도 13의 표시값으로 카드 미활성 안내와 수동 불가 안내만 나눈다. 카드가 활성이어도 수동 기록은 불가다. 발송 시점의 카드 판정은 10에서 내부 port로 다시 받는다. 관리용 13과 표시용 13은 서로 다른 query key와 응답 검증을 쓴다. 최소 표시의 연결 여부와 카드 활성은 별개이며 연결 없음·연결 후 off·on·읽기 실패를 나눈다. 최소 조회로 관리 cache나 활성 시도 문맥을 초기화하지 않는다.

**200 예**. 03 직후 detail과 04 후 preview다.

```json
{"view":"detail","document":{"id":"10000000-0000-4000-8000-000000000001","number":"1001","clientId":"10000000-0000-4000-8000-000000000003","projectId":"10000000-0000-4000-8000-000000000002","clientName":"North","projectName":"Atlas","status":"Drafted","kind":"single","repeat":null,"issued":"2026-12-27","due":"2027-01-26","currency":"USD","totalMinor":0,"paidMinor":0,"balanceMinor":0,"revision":0,"editable":true,"pendingDelivery":false,"note":"","taxId":"","companyName":"Studio","senderName":"Lee","senderEmail":"lee@example.test","senderAddress":"","recipientName":"Kim","recipientEmail":"kim@example.test","branding":{"logo":null},"defaults":{"sourceId":"10000000-0000-4000-8000-000000000004","sourceRevision":2},"content":{"items":[],"discount":"0.00","tax":"0.00","headerAsset":null,"logoAsset":null,"hideLogo":false,"attachments":[]},"totals":{"subtotalMinor":0,"discountMinor":0,"taxMinor":0},"deliveries":[],"receipts":[]},"currentPresentation":{"id":"10000000-0000-4000-8000-000000000012","revision":3,"layout":"Studio","paymentLayout":"Side-By-Side","timesheet":false,"lockAttachments":false,"partialPayments":false,"tipping":false,"projectName":true,"hideUnits":false,"preciseRate":false,"otherPayment":false}}
```
```json
{"view":"preview","document":{"id":"10000000-0000-4000-8000-000000000001","number":"1001","projectId":"10000000-0000-4000-8000-000000000002","clientName":"North","projectName":"Atlas","status":"Drafted","kind":"single","issued":"2026-12-27","due":"2027-01-26","currency":"USD","totalMinor":4347,"paidMinor":0,"balanceMinor":4347,"revision":1,"note":"","taxId":"","companyName":"Studio","senderName":"Lee","senderEmail":"lee@example.test","senderAddress":"","recipientName":"Kim","recipientEmail":"kim@example.test","branding":{"logo":null},"content":{"items":[{"id":"10000000-0000-4000-8000-000000000005","name":"Design","description":"","quantity":"1.25","price":"19.99","unit":"item","amountMinor":2499,"time":null},{"id":"10000000-0000-4000-8000-000000000008","name":"Project Hours Worked","description":"","quantity":"1.002","price":"20.00","unit":"hour","amountMinor":2004,"time":{"count":2,"from":"2026-12-25","to":"2026-12-26","seconds":"3607","entries":null}}],"discount":"10.00","tax":"7.25","headerAsset":null,"logoAsset":null,"hideLogo":false,"attachments":[]},"totals":{"subtotalMinor":4503,"discountMinor":450,"taxMinor":294}},"currentPresentation":{"id":"10000000-0000-4000-8000-000000000012","revision":3,"layout":"Studio","paymentLayout":"Side-By-Side","timesheet":false,"lockAttachments":false,"partialPayments":false,"tipping":false,"projectName":true,"hideUnits":false,"preciseRate":false,"otherPayment":false}}
```

<a id="api-invoice-03"></a>
## API-INVOICE-03 — 청구 초안 생성

- **연결 요구·관계:** [REQ-INV-002](../../FUNCTIONAL_SPEC.md#fn-req-inv-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-002) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004)
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-document.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-document.ts>) · [time-entries](<../../../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [project-time-panel](<../../../../FE/user-web/src/features/projects/components/project-time-panel.tsx>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>).

**POST /api/workspaces/:workspaceId/invoices** · InvoiceCreateRequest → 201 WriteResult. N+O+J. [CLIENT-01](CLIENT_API.md#api-client-01)과 [PROJECT-01](PROJECT_API.md#api-project-01)의 view=choice, purpose=invoice는 각각 id·displayName과 id·name·clientId, 01 create-context는 기준일·기한을 공급한다. 기존 후보만 가능하다.

| body | 검증과 사용 |
| --- | --- |
| clientId, projectId | 각 ID 필수. 실제 W·C·P와 현재 접근 일치. P는 필수다 |
| kind | single은 recurrence 금지, recurring·subscription은 recurrence 필수. 반복과 구독도 현재는 조건을 가진 문서 한 장만 만든다 |
| issueDate, dueDate | 필수 day, 기한≥발행. FE issued·due에 대응 |
| recurrence | {count:정수 1..99, unit:weeks/months, end:manual/date, endDate?:day}. manual은 날짜 금지, date만 필수·발행일 이상. week/month 계산 실행 없음 |
| replaceIntent? | 수정 전 미적용 키, [교체 조건](#invoice-recovery) 적용 |

1. 전체 메뉴의 생성, 고객 상세의 C, 프로젝트 상세 및 시간 탭의 P에서 진입한다. 시간 목록 체크는 선택 ID로 전달되지 않는다. 초기 single, 발행일은 01 today, 기한은 그 날에 dueDays를 더한다. P에서 C를 찾고 C가 주어지면 맞는 후보만 쓴다. 충돌·유실은 오류로 재선택한다. 문맥 없는 목의 표본 ID는 이행하지 않는다. live는 문맥이 없으면 명시한 C를 사용하고 선택 전에는 비워 둔다. C 변경은 첫 허용 P 또는 빈 값, 같은 C/P는 유지. 발행일만 바꿔도 입력 기한을 몰래 바꾸지 않는다. 반복 입력은 처음 2 weeks·manual·빈 종료일, 현재 노출 1주·2주·1개월과 검증 함수의 1~2자리 숫자(01→1) 범위를 구분한다. 숨은 값은 지역 초안에만 남긴다. 선택지·기준일 중 일부가 실패하면 해당 조회만 재시도하고 표본으로 채우지 않는다. 입력 후 갱신은 기존 선택을 검증하고 발행일·기한·반복 종료일을 보존한다.
2. 취소·닫기·Escape·이탈은 제출 전 로컬 폐기다. 어떤 입력도 임시 청구서·고객·프로젝트를 만들지 않는다. 명시 제출 T1에 최초 유효 입력과 그때의 InvoiceDefaults를 결합한다. 창을 연 뒤 기한 설정이 달라져도 확인한 dueDate가 우선이다. taxId·note는 기본값에서 복사하고 tax는 원래 세율 또는 0이다. 같은 의도 재시도는 고정한 sourceId·sourceRevision·기본값을 쓴다. T1까지 기본값이 바뀌면 최신 기본값을 복사하되 명시한 두 날짜를 재계산하지 않는다. T1 이후에는 그 결합이 끝날 때까지 사본을 고정한다. 입력을 고쳐 명시 대체하면 새 T1이 새 기본값을 읽는다.
3. [03 T2](../DB-SCHEMA/INVOICE.md#invoice-atomic)에서 작성 계정의 서버 문서용 표시 이름(개인 프로필→근거 있는 계정 이름)·실제 계정 이메일, 회사명·국가·주소와 settingsRevision·brandingRevision·로고, C 표시명·기본 담당자 이름/메일·P 이름을 당시 값으로 고정한다. 회사 contactId는 작성자가 아니다. 주소가 있으면 line1·line2·city·postal·region 중 값 있는 줄과 국가를 LF로 연결한다. 개인 표시 이메일·회사 기본 통화로 대체하지 않는다. 목의 세션명·빈 회사·누락 담당자 대체와 live의 이행 필요를 구분한다. 제안 최초 관찰이나 계약 당사자 입력과 달리 회사 원본은 실제 생성 때 읽고 고정하므로 사전 observation·observed나 무관한 설정 판본 비교를 요구하지 않는다.
4. [번호와 초기값](../DB-SCHEMA/INVOICE.md#invoice-row)을 포함해 한 번만 확정한다. 불일치 400/404, 현재 원본이 준비되지 않으면 409 SOURCE_NOT_READY, 카운터 역행·고갈은 503 WRITE_FAILED로 신규 발급 중단. 성공 즉시 D·번호·R0을 유지하고 생성창 경로를 상세로 replace한다. 02 실패는 재조회만 하고, 새 번호나 초안 생성 없음. 단일 예와 반복 조건 예를 구분한다.

```json
{"clientId":"10000000-0000-4000-8000-000000000003","projectId":"10000000-0000-4000-8000-000000000002","kind":"single","issueDate":"2026-12-27","dueDate":"2027-01-26"}
```
```json
{"id":"10000000-0000-4000-8000-000000000001","number":"1001","revision":0}
```

반복 예는 `"kind":"recurring","recurrence":{"count":2,"unit":"weeks","end":"date","endDate":"2027-03-01"}`, 구독 수동 종료는 `"kind":"subscription","recurrence":{"count":1,"unit":"months","end":"manual"}`로 single 자리를 대체한다. 새 의도별로 결과 ID·번호가 다르다.

<a id="api-invoice-04"></a>
## API-INVOICE-04 — 청구 전체 편집 확정

- **연결 요구·관계:** [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004)
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [create-invoice-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [금액/항목 검증](<../../../../FE/user-web/src/features/invoices/model/invoice-content.ts>) · [invoice-time-editor.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [시간 수량/금액](<../../../../FE/user-web/src/features/invoices/model/invoice-time.ts>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>).

**PUT /api/workspaces/:workspaceId/invoices/:invoiceId/draft** · InvoiceDraftRequest → 200 WriteResult. InvoiceDocumentEditor의 [명시 저장](../DB-SCHEMA/INVOICE.md#invoice-atomic)만 호출한다. N+O+J, 미입금 Drafted, 진행 전달 없음. R은 편집 원본을 읽은 때 고정한다. 저장 시 최신 R로 바꿔 끼우지 않는다.

| body 위치 | 필드와 허용 조합 |
| --- | --- |
| root | expectedRevision:R, issued·due:day, note·taxId:string, content?:Content, replaceIntent?:ID. 기한·고정 반복 종료일 모두 issued 이상. 원문 상한/trim은 [DB 4절](../DB-SCHEMA/INVOICE.md#invoice-money). note·taxId 빈 값은 비운다 |
| content | items:Item[0..100], discount·tax:decimal 각 0..100 소수≤2, headerAssetId·logoAssetId:ID 또는 null, hideLogo:bool, attachmentIds:ID[0..10], removedItemIds:ID[0..100], removedAttachmentIds:ID[0..10]. content 자체 누락은 기존 전부 유지·검증, null 거절. 제공하면 모든 키 필수. items·attachmentIds의 []는 명시한 제거 집합과 맞을 때만 해당 전부 제거, 단일 파일 null은 제거. false·0도 그대로 적용 |
| Item 공통 | name·description:string, service:아래 출처 또는 null. 이름 원문 1..200·trim 비공백, 설명 0..5000. 배열 순서=위치. 빈 항목과 빈 목록을 구분한다 |
| 일반 | quantity:decimal 0..999999999.9999, price:decimal 0..999999999.99, unit:fixed/hour/day/item. id:ID(기존) 또는 clientItemKey:UUID v4(새 항목) 중 하나만. timeSource 금지. service는 null 또는 {id:ID,revision:R,currency:"USD",receipt?:string} |
| 시간 | service=null, timeSource:TimeSource 필수. {savedItemId:ID} 또는 {preparationId:ID,itemId:ID} 중 하나의 정확한 객체. 일반 id·clientItemKey·quantity·price·unit·원시 시간·금액은 전송 금지. 기존 행은 영속 ID 유지, 새 준비는 별도 영속 ID 발급 |

- 전체 편집 한 번이 원자 단위다. 구조화된 저장본과 로컬 복사본을 분리한다. 이름·설명·수량·단가·단위·세율·할인·위아래 이동과 제거는 로컬이며, 시간 행은 제목·설명·위치·제거만 직접 변경한다. 시간 자체는 06에서 재선택한다. id도 새 키도 없는 일반 행은 오류다. **기존 행 누락만으로 제거하지 않는다.** 02 detail의 editable=true인 온전한 R이 기준이다. 기존 일반 id와 시간 savedItemId의 합집합, removedItemIds가 서로 겹치지 않고 합쳐서 잠근 기존 ID 전체여야 한다. 첨부는 기존 attachmentIds 유지분과 removedAttachmentIds(기존 assetId)가 같은 조건이다. 각 제거 배열 내부 중복·외부 ID·기존 행의 미분류는 400 INVALID_RELATION, 선행 판본 변경은 409다. 교체한 기존 시간 그룹도 제거에 포함하고 로컬 신규 행/파일의 취소는 넣지 않는다. 제거 ID는 실제 제거·교체 조작으로만 모아 UUID 오름차순으로 보낸다. 단일 헤더·로고는 필수 키의 null/교체가 명시 제거다. 미수신·부분 조회·preview·placeholder를 빈 값으로 직렬화하지 않는다. 구 전체 요청에 배열이 없으면 거절하고 새 편집기를 다시 연다. 기존 ID를 신규 키로 사용하거나 다른 문서의 ID·종류를 섞거나 배열에서 행/키/시간/파일을 중복 사용하면 전체 거절한다. UI에서 새로 추가한 행만 새 키를 만든다. 같은 내용도 명시 저장마다 R+1로 오래된 편집·기한부 증명과 구별한다.
- [서비스 선택](SERVICE_API.md#service-documents). InvoiceItemEditor와 useInvoiceServices는 SERVICE-01 view=invoice에 D·기대 R을 보내 현재 후보를 조회한다. 일반 행 입력을 trim하지 않고 서비스 이름만 toLowerCase 부분 검색, 다른 통화가 보여도 선택은 거절한다. SERVICE-02 invoice-copy에 D·기대 R·serviceRevision과 itemId 또는 clientItemKey 하나를 보낸다. Invoices.OnDocumentAccess가 기존 일반 행·부모·판본·편집권을 확인한다. Services가 활성·같은 W·USD를 확인하고 원본 이름·설명·단가·단위·출처와 선택 receipt를 함께 반환한다. 수량 "1"로 초기화한다. 최대 10000자 설명은 자동 절단하지 않고 5000자 이하로 직접 고칠 때까지 저장을 막는다. SERVICE-01의 InvoiceChoice에는 unit이 없다. 선택이 성공한 02 ChoiceRow에서만 unit을 얻고, 요청 당시 D·R·행 키·행 입력 세대가 달라지면 이전 선택의 성공/실패를 버린다. 실패·후보 변경은 원 행을 그대로 둔다.
- 같은 원본 반복 선택은 행마다 별도로 검증한다. 저장된 출처의 ID·R·통화 유지(동일 출처 재선택 포함)는 receipt 금지, 수기 null 유지 허용, 기존 출처 임의 해제 금지. 행 제거 후 다시 추가하면 새 키로 선택한다. 새 출처·교체는 v1.양수키판본.64소문자hex 형식과 Services.VerifyInvoiceSelection(W,M,D,R,saved/new,행 키,출처,증표,context)가 필수다. HMAC은 당시 원본·행 귀속만 입증한다. 입력·순서 독립 수정 가능, 서비스 삭제 이후에도 검증 기간 내 저장 가능. 위조·귀속 오류 400, 만료 409 SELECTION_EXPIRED, 지원 중 키 유실 503. 새 로그인은 자체로 증표의 서명을 바꾸지 않지만 FE는 폐기하고 이전 명령을 새 세대로 이어 쓰지 않는다. 재발급 불가 시 자동 수기화 없이 다른 선택·행 제거·취소를 안내한다. 결과 재생은 기존 결합이 일치하면 선택 증표가 없어도 된다. 신규/미적용 실행 중 새 출처·교체에만 검증키별 종료 시각을 적용하고, 이때 증표 누락·형식 오류는 400이다. 선택 당시와 같은 행 키·출처를 가진 채 이동하면 증표는 유효하다. 새 키가 기존 행(제거 대상 포함)이나 다른 새 키와 같으면 거절한다. 검증키 판본으로 발급 구간·종료 시각을 조회하고 동일 판본을 다른 키에 재할당하지 않는다. 원본의 통화 변경도 이미 입증한 USD 사본을 바꾸지 않는다.
- [시간 사본](../DB-SCHEMA/INVOICE.md#invoice-prep). 저장본 또는 본인 준비 행에서 서버가 시간 그룹을 읽는다. 전체 항목의 W/P/D/판본과 동일 문서 시간 ID 유일성, 금액·항목·파일 상한을 다시 검사한다. 준비를 바꾸거나 제거한 뒤 남은 시간과도 겹치면 400 INVALID_RELATION. 소계·할인·세금·총액은 서버에서 다시 계산하고 시간 원본을 변경하지 않는다. 화면은 시간 재준비 때 모든 그룹을 교체한다. 따라서 04의 시간 출처 집합은 저장본의 일부 또는 한 preparationId의 일부 중 하나다. 여러 준비를 합치거나 저장본과 준비를 섞지 않는다. 그룹 전체의 제거·이동·제목/설명 수정은 허용하고 원시 기록 일부만 바꿀 때는 06으로 돌아간다.
- [편집 파일](ASSET_API.md#stage-fields). INVOICE_HEADER·INVOICE_LOGO 각각 PNG/JPEG/WebP 한 개 이하, INVOICE_ATTACHMENT는 같은 이미지와 PDF·TXT 10개 이하. 각각 1..2097152 bytes. invoiceFileError는 확장자를 판정하지 않는다. 5-5의 안전한 basename, 선언 MIME과 실제 바이트·디코드·문서 판독을 적용한다. 확장자만으로 승인하거나 다른 업무의 이름 200자 상한을 이식하지 않는다. 형식/크기만 검사하는 FE에서 통과해도 서버가 거절할 수 있다. 신규 File은 ASSET-01에 파일별 독립 키와 meta={purpose,workspaceId,targetId:D,displayName}로 먼저 보낸다. projectId·draftId·X-Asset-Draft 없음. 잘못된 교체는 기존 선택을 유지하고 저장 전 취소는 로컬 선택만 폐기한다.
- 04는 기존과 새 **assetId**를 합쳐 보낸다. 슬롯과 refId는 서버가 [DB 7.1](../DB-SCHEMA/INVOICE.md#invoice-assets)대로 대조한다. 헤더 없을 때 회사 preset을 임의 적용하지 않는다. 로고는 숨김 우선, 문서 전용 제거 시 생성 당시 회사 로고로 돌아간다. 보이는 헤더·로고만 최신 부모 권한과 유효 refId로 ASSET-02(path assetId, use=member, workspaceId=W, refId)를 읽는다. 첨부는 파일명 표시와 10의 **refId** 선택이다. 타인·다른 용도·다른 D의 임시 파일 거절, 일부 실패 시 문서 전체 불변. 수신 성공분은 바로 제거하지 않고 유효하면 재시도, 만료 시 재수신한다. 원본 로고를 가린 편집 초안에서 숨김 해제·전용 제거를 하면 허용된 생성 당시 BRAND 참조만 다시 표시한다. 숨김은 외부 공개 동의나 파일 삭제가 아니다.
- 저장 전 명시 취소는 원본으로 복귀한다. 제출 실패는 같은 대상 초안과 참조를 유지한다. 400 금액·입력 오류에는 해당 필드, 409 R/상태는 최신 상세와 초안을 구분한다. 성공은 02를 새로 읽어 신규 ID·사본·합계·참조로 전환한 뒤에만 다음 편집을 연다. 최신 R이 이미 더 크면 그 사실을 표시한다. 01·05·연결 요약도 무효화한다. 예시는 06의 준비를 소비한다.

```json
{"expectedRevision":0,"issued":"2026-12-27","due":"2027-01-26","note":"","taxId":"","content":{"items":[{"clientItemKey":"10000000-0000-4000-8000-000000000006","name":"Design","description":"","quantity":"1.25","price":"19.99","unit":"item","service":null},{"name":"Project Hours Worked","description":"","service":null,"timeSource":{"preparationId":"10000000-0000-4000-8000-000000000015","itemId":"10000000-0000-4000-8000-000000000007"}}],"discount":"10","tax":"7.25","headerAssetId":null,"logoAssetId":null,"hideLogo":false,"attachmentIds":[],"removedItemIds":[],"removedAttachmentIds":[]}}
```
```json
{"id":"10000000-0000-4000-8000-000000000001","number":"1001","revision":1}
```

<a id="api-invoice-05"></a>
## API-INVOICE-05 — 편입 가능한 시간 조회

- **연결 요구·관계:** [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003)
- **근거·관측:** [invoice-time-editor.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [시간 수량/금액](<../../../../FE/user-web/src/features/invoices/model/invoice-time.ts>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>) · [time-entries](<../../../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [project-time-panel](<../../../../FE/user-web/src/features/projects/components/project-time-panel.tsx>).

**GET /api/workspaces/:workspaceId/invoices/:invoiceId/time-options** · InvoiceTimeQuery → 200 InvoiceTimeOptions. N+O+J와 편집 가능한 D. query의 from·to는 day 모두 생략 또는 모두 지정하고 from≤to 양끝 포함. 한쪽만·빈 값·잘못된 날은 400. 없으면 해당 P의 전 기간으로 읽는다.

- InvoiceUnbilledNotice와 InvoiceTimeEditor가 각각 같은 후보를 소비한다. 편집 진입 때 알림을 위해 읽되 읽기 전용 화면에서는 실행하지 않는다. 표시는 현재 초안에 있는 ID를 빼고, 닫기는 브라우저 상태다. 선택창 첫 열기는 기존 사본이 없으면 안내 후 선택, 있으면 바로 재편집한다. 허용 0건·해당 기간 없음·오류/새로 읽기 중을 분리한다. 실패 시 선택과 기존 행은 보존하고 합계는 미확인으로 둔다. 목의 notice는 실패 때도 사라지므로 live에서는 후보 오류·재시도를 구분하고 시간 선택과 무관한 일반 행 저장까지 막지 않는다.
- Invoices → [TimeTracking 읽기 port](../DB-SCHEMA/TIME.md#time-ports)(W,M,C,P,기간 또는 없음,선택 ID 또는 전체,context → 현재 허용된 원시 시간·시급·금액·당시 작업명·수행자와 보존 허용 메모). N+O·J와 동일 C/P를 서버에서 재검사한다. TIME-01을 HTTP로 호출하지 않는다. manual·timer·과거 imported(source=null 포함)는 출처와 무관하게 billable=true, billingStatus=UNBILLED, rateMinor 비NULL(rateMissing=false)이어야 한다. 비청구·billed·미입력 제외, 명시 0은 허용한다. 미지정 작업·작업명 변경·정리·수행자 회수 후에도 당시 입력과 원본 읽기 자격이 있으면 유지한다. 현재 작업 접근이나 입력자 권한을 새로 주지 않는다.
- InvoiceTimeOptions={invoiceId:ID,revision:R,items:TimeLine[],excluded:{day:0..9007199254740991 정수,amount:0..9007199254740991 정수}}. 02의 편집용 TimeLine만 entryOrder 내림차순·ID 순으로 제공한다. W/C/P는 D로 고정한다. 기존 저장·준비 ID의 선택 복원은 FE가 별도로 한다. 다른 문서의 초안과 전달 이력으로 후보를 제거하지 않는다. 9999년 날짜 또는 단건 금액 한도 초과는 그 순서로 한 번씩 excluded에 세고 원본 유지·제외 이유를 표시한다. 이 목록을 전체 원본으로 안내하지 않는다. 임의 ID 전송 시 06에서 다시 거절한다. 원본 파손·부분 권한은 성공한 부분 목록으로 처리하지 않는다. 기간 지정 시 그 기간만 세므로 9999년은 전 기간 요청에서만 집계한다. 정상 범위 밖 건수 외 원본 세부는 돌려주지 않는다. 후보의 entryOrder DESC 동률은 id ASC로 정한다.
- 실제 UI는 기간 생략 조회 후 기존 시간 행을 앞에 붙이고 같은 ID는 기존값 우선, 합친 집합의 최소·최대 day로 초기화한다. 기존 선택이 있으면 해당 ID만, 없으면 전부 선택한다. 날짜 변경은 새 범위 전부로 초기화한다. 개별 체크를 바꿔도 제출 순서는 화면 행 순서다. 별도 전역 체크 인계나 임의 분 올림 없음. 일자 조건별 새 요청은 이전 결과의 세대를 버린다. 후보·선택 합계는 처음부터 정수 정밀도로 계산한다. 무제한 시간 목록과 준비 payload의 수용 규모·메모리·기한은 Q-026 조건이다. 05의 revision이 편집 원본과 다르면 기존 선택을 새 R에 붙이지 않고 02 충돌 복귀로 보낸다.

```json
{"invoiceId":"10000000-0000-4000-8000-000000000001","revision":0,"items":[{"id":"10000000-0000-4000-8000-000000000009","taskName":"Review","day":"2026-12-26","seconds":7,"rateMinor":2000,"amountMinor":4},{"id":"10000000-0000-4000-8000-000000000010","taskName":null,"day":"2026-12-25","seconds":3600,"rateMinor":2000,"amountMinor":2000}],"excluded":{"day":0,"amount":0}}
```

<a id="api-invoice-06"></a>
## API-INVOICE-06 — 시간 선택을 검증된 편집 초안으로 준비

- **연결 요구·관계:** [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004)
- **근거·관측:** [invoice-time-editor.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [시간 수량/금액](<../../../../FE/user-web/src/features/invoices/model/invoice-time.ts>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>) · [time-entries](<../../../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [project-time-panel](<../../../../FE/user-web/src/features/projects/components/project-time-panel.tsx>).

**POST /api/workspaces/:workspaceId/invoices/:invoiceId/time-preparations** · InvoiceTimePrepare → 200 InvoicePrepared. N+O+J와 현재 편집 가능 D. 준비는 문서 변경이 없는 검증 결과다. [임시 행과 재사용 조건](../DB-SCHEMA/INVOICE.md#invoice-prep)을 적용한다. 같은 POST에서 일반 준비와 결과만 찾는 요청의 두 종류를 구분한다. 아래 표는 일반 준비다.

| body | 검증 |
| --- | --- |
| expectedRevision | R 필수. 현행 목 인자에 없는 값이다. 02·05에서 같은 R을 확인하고 편집 시작 R로 보낸다. 앞선 변경이 있으면 409 |
| from, to | day 양쪽 필수. from≤선택한 각 day≤to. 범위 밖을 몰래 제외하지 않는다 |
| ids | 시간 ID 배열, 1개 이상. 처음 나타난 순서로 중복만 제거. 전체 미선택은 제출 불가. 기존 시간 항목을 전부 지우려면 04에서 행을 제거한다 |
| previous | 현재 편집 중 시간 항목을 순서대로 보낸 TimeSource[0..100]. 처음은 []. 저장된 같은 D의 TIME만 savedItemId, 이전 준비는 본인의 같은 D·R의 preparationId와 그 그룹 itemId. 중복 그룹·그룹 간 시간 중복·변조된 값·다른 문서/공간/만료된 참조는 하나라도 전체 거절. 04와 같은 단일 출처 집합 규칙을 적용한다. |

1. 단일 T에서 준비 의도 잠금 → 현재 접근·D 공유와 기대 R/상태 확인 → 이미 발급한 같은 요청이면 유효한 원 그룹 우선 → 새 준비면 이전 사본 전부 검증(04와 같은 준비자·실행 세대·원본 귀속) → 선택 집합의 이전값 우선, 나머지는 같은 T에서 05와 동일한 현재 원본을 공유 잠가 대조한다. 선택하지 않은 previous의 시간은 새 결과에서 뺀다. 새로 선택한 동일 D의 저장 시간이 previous에 없으면 현재 원본으로 재검증한다. 포함 불가·기간 외·유실·변조·한도 초과는 일부 그룹도 발급하지 않는다. 기간 내 실제 후보가 새로 바뀌어도 누락 ID를 임의 보충하지 않는다.
2. 같은 시급끼리 첫 등장 순으로 묶는다. 한 그룹의 quantityDisplay=(Σseconds/3600).toFixed(3), rateMinor는 원 시급, amountMinor=Σ원본별 반올림 cent다. 04에서 표시 수량×단가로 재계산하지 않는다. 그룹 100개와 개별 행 한도, 원시 사본·문서 귀속·기한·세션을 확인하고 준비 묶음과 증거를 commit한다. 일반 행을 포함한 전체 수·소계는 04가 다시 검사한다. 이때도 TimeEntry·Invoice·문서 R·전달 점유·회계 이력 불변이다. 초 합이 안전 정수 범위를 넘을 때만 quantityDisplay=null로 두고 entries의 초를 정수 합산해 표시한다. 서버·FE 모두 표시 단위로부터 원시값을 재구성하지 않는다. 한 준비의 전체 소계가 한도를 넘더라도 각 그룹이 저장 가능하면 사용자는 초안에서 행을 제거할 수 있다. 초과 상태의 04는 할인율과 무관하게 거절한다.
3. InvoicePrepared={invoiceId:ID,revision:R,preparationId:ID,expiresAt:at,items:PreparedItem[]}. PreparedItem={itemId:임시 ID,name:"Project Hours Worked",description:"",unit:"hour",quantityDisplay:string 또는 null,rateMinor:int,amountMinor:money,entries:편집용 TimeLine[]}. adapter가 price 두 자리·service=null·초안 timeSource로 매핑한다. 편집 세대가 같을 때만 현재 시간 행 전부를 첫 시간 위치에 한 번 교체하고 없으면 끝에 추가한다. 일반 행의 상대 순서를 유지한다. 다시 준비하면 시간 제목·설명은 새 그룹 기본값이다. 선택창 닫기·실패·늦은 응답은 기존 초안 유지, 전체 편집 취소는 저장본 복귀다.
4. 응답 소실은 같은 키와 **같은 선택** 재전송으로 같은 준비 ID를 회복한다. G59의 목 attempts가 같은 키의 빈 ids에도 첫 값을 돌려주는 경우와 달리 live는 빈 입력 400, 다른 유효 선택 409다. G59의 projects.read 빈 결과는 현재 후보 부재다. 04에서는 전체 후보에 다시 들어야 한다는 조건 없이 원본 ID의 존재·실제 귀속과 현재 접근을 확인한다. 실제 원본 소실은 FK 불가로 저장 중단한다. 이미 저장한 뒤의 previous는 구 준비 ID 대신 새로 읽은 savedItemId를 쓴다. 조회 권한·현재 R·실행 세대·기한은 계속 필요하다. 만료된 준비를 신규로 조용히 교체하지 않는다. 만료 410 PREPARATION_EXPIRED, 상태·자격 변경 409/403/404, 다른 문서 참조 404, 입력·조합 400. 아직 유효한 이전 준비/저장 행으로 복귀하거나 05에서 명시 재선택한다. 원 선택을 잃어도 저장본은 그대로다. 04의 APPLIED 재생은 이 기한과 무관하다. 다른 유효 선택의 409는 IDEMPOTENCY_MISMATCH, 기한 전 이전 세대는 409 STATE_CONFLICT다. 목 폼의 hasAttempt·writable은 후보 조회 성공을 조건으로 한다. live에서 이미 결과 불명인 준비의 확인은 새 선택 검증과 구분한다. 05의 일시 오류만으로 기존 발급 결과를 지우지 않으며 실제 접근 회수·문서 판본 변경은 복구보다 먼저 차단한다.

```json
{"expectedRevision":0,"from":"2026-12-25","to":"2026-12-26","ids":["10000000-0000-4000-8000-000000000009","10000000-0000-4000-8000-000000000010"],"previous":[]}
```
```json
{"invoiceId":"10000000-0000-4000-8000-000000000001","revision":0,"preparationId":"10000000-0000-4000-8000-000000000015","expiresAt":"2026-12-27T06:30:00.000Z","items":[{"itemId":"10000000-0000-4000-8000-000000000007","name":"Project Hours Worked","description":"","unit":"hour","quantityDisplay":"1.002","rateMinor":2000,"amountMinor":2004,"entries":[{"id":"10000000-0000-4000-8000-000000000009","taskName":"Review","day":"2026-12-26","seconds":7,"rateMinor":2000,"amountMinor":4},{"id":"10000000-0000-4000-8000-000000000010","taskName":null,"day":"2026-12-25","seconds":3600,"rateMinor":2000,"amountMinor":2000}]}]}
```

예시 시각은 기간 정책이 아니다. 저장 전 재편집 예는 `"previous":[{"preparationId":"10000000-0000-4000-8000-000000000015","itemId":"10000000-0000-4000-8000-000000000007"}]`이고, 저장 후에는 R1과 `"previous":[{"savedItemId":"10000000-0000-4000-8000-000000000008"}]`를 쓴다. 04 결과를 읽은 뒤 일반 행 id와 시간 savedItemId만 사용한다. 준비 ID를 영속 행 ID로 바꾸는 응답 매핑이 없어도 전체 상세로 대체할 수 있다.

### 06 응답 소실과 원 선택 확인

- `useInvoiceTime.prepare`는 최초 from/to·ids·previous·키를 고정한다. `hasAttempt`이면 재조회한 후보가 0건이어도 최초 입력으로 재전송할 수 있다. `invoice-time-store.test`에서 ids를 비워도 목 attempts가 먼저 반환하는 사례는 **기존 발급분 확인**이다. 유효한 신규 준비의 빈 선택으로 해석하지 않는다.
- 원 키와 R만 남았거나 이전 선택 전체를 재전송할 수 없을 때 같은 경로·헤더로 아래 닫힌 body만 허용한다. recover는 리터럴 true다. false·일반 준비 필드와 혼합·빈 ids를 붙이면 400이다. 동일 W/M/D·사람 A·실행 세대·기대 R·현재 편집권을 검사하고 준비 키 공유 잠금 뒤 새 문장에서 이미 commit한 발급 행만 읽는다. 비어 있으면 409 OPERATION_PENDING(아직 관찰 못함), 만료·파기됐으면 410 PREPARATION_EXPIRED다. 이전 준비의 만료나 현재 후보 GET 실패는 발급된 원 묶음을 없애지 않는다. 결과만 읽을 때 이전 입력 지문 일치나 지금의 후보 재선택은 요구하지 않는다. 이 분기로 준비를 생성·교체·연장하거나 임의 입력을 승인하지 않는다.
- 예시의 06과 같은 Idempotency-Key로 확인하면 **동일한 200 InvoicePrepared**를 반환한다. ids가 다른 일반 제출의 409와 구분한다. W·M·D가 다른 키 공간에서는 기존 결과를 찾을 수 없다. 화면에서는 아직 같은 편집과 선택 요청일 때만 원 3607초를 복구한다. 취소·변경했다면 되살리지 않는다. 회복한 그룹도 04에서 서버가 다시 읽고 원본 존재·귀속을 확인해야 2004cent를 저장한다. 새 준비 응답이 늦어서 현재 선택과 다르면 새 그룹을 기존 초안에 합치지 않는다.

```json
{"expectedRevision":0,"recover":true}
```

### 01~06 실패 지점과 호환

| 분기 | 중단할 때의 HTTP·남는 값 | 소비자 처리 |
| --- | --- | --- |
| 01의 일반 view·02 | 허용 외 query·빈 view 400, 대상 은닉 404, 마지막 판정 불일치 409, 필수 투영·관계 파손 503 READ_FAILED | 0건과 분리하고 실패한 투영만 재조회한다. 요약 전용의 items 누락을 빈 탭으로 저장하지 않는다 |
| 01 result·03/04 재전송 | 키 범위 밖 자료는 반환하지 않는다. 접근 가능 원 키의 동작·대상·기대값·결합 불일치 409 IDEMPOTENCY_MISMATCH, 종료 후 실행 409 STATE_CONFLICT, 결과 파기 410 RESULT_EXPIRED | 원 결과 GET은 입력 검증 없이 가능한 범위만 확인한다. 03 같은 성공은 201 R0, 04는 200 최초 R로 재생한다 |
| 03·04 신규·미완료 | 관계/입력 오류 400, 현재 판본 409 REVISION_CONFLICT, 상태·실행 세대·기한 충돌 409 STATE_CONFLICT. 결합 전에 실패하면 기존 행 불변, T2 rollback은 적용 없음. 결과 불명 503 RESULT_UNKNOWN | 필드 오류 수정, 인가 회수 시 폐기, 나머지는 결과부터 확인한다. 임시 수신 성공은 문서 저장 성공이 아니다 |
| 04 출처·파일 | 하위 ID 중복·잘못된 차집합·종류·금액 상한 400, 접근할 수 없는 하위 객체 404, 준비 만료 410 PREPARATION_EXPIRED, 사용할 수 없는 임시 자산 409 STATE_CONFLICT | 실패한 항목만 빼고 저장하지 않는다. 현재 명령 결과 확인 뒤 증명·수신·준비를 다시 갖춘다. 입력 ID 변경은 새 결합이 필요하다 |
| 05·06 | 기간·입력 모순 400, 존재하지 않거나 은닉한 원본 404, 확인 중 편입 자격 변화 409 STATE_CONFLICT, R 충돌 409 REVISION_CONFLICT, 준비 저장 실패 503 WRITE_FAILED | 05만 실패하면 명시 재조회, 06 미확정은 같은 준비 키로 복구한다. 일반 행·파일·저장본·원본 시간을 보존한다 |

01~06의 실패는 [공통 오류](COMMON.md#errors)를 쓴다. 접근을 먼저 검사하고 401/403/은닉 404에 원 제출의 존재·다른 공간의 ID를 포함하지 않는다. 기한 전 원장/준비 검증키가 없으면 검증이 필요한 처리를 503으로 중단한다. 마감 뒤 기존 키를 새 의도로 넘기지 않는다. 지원할 결합 형식·폐기 기한·본문 수신 상한을 5-1의 전환 절차와 함께 확정하기 전에는 구 writer를 허용하지 않는다.

<a id="invoice-adapter"></a>
### 01~06 화면 수명·관측·후속 검증

- User Web provider에서 mock/live 중 하나만 주입한다. page는 경로·복귀, feature hook은 TanStack Query·AbortSignal·mutation·R·초안/오류, component는 표시·제어 입력, adapter는 DTO·날짜·enum·오류, 공통 client는 전송·인증을 맡는다. 새 복합 폼은 RHF/Zod와 domain validator를 맞춘다. mock의 전체 InvoiceData·File·문자 접두사나 time.previous 전체 행을 실서버 DTO로 넘기지 않는다. 목 InvoiceDocumentReadonly는 모든 time[]에서 기간과 금액을 계산한다. live의 entries=null은 비공개/생략이다. 항목 time.count·from/to로 기간을 합치고 서버의 amountMinor·totals를 사용한다. 빈 시간 배열로 변환해 0을 만들거나 숨긴 taskId·memberId를 만들어 내지 않는다. 시간표가 켜져도 현재 허용된 값만 출력한다. 표본 전용 상태와 실제 확정 상태를 혼합하지 않고 실패 시 목 전환·이중 쓰기를 하지 않는다. Admin client와 분리한다. time.count·from/to 집계는 동일 D의 그룹 전체를 기준으로 한다. 시간표 설정이 꺼지면 해당 기간 안내와 상세 표를 숨겨도 행 금액과 문서 합계는 유지한다. 일반 행의 quantity는 소수 최대 4자리, price는 두 자리다.
- query key는 모드·계정·W/M·접근 세대·D·목적·조건에 한정한다. 원 키·증표·검색 원문은 제외한다. 결과 GET은 요청별 휘발 호출이다. 같은 URL 재진입과 뒤/앞 이동도 방문 세대, 모달 열기 번호, 편집 세대, 행 키·요청 순번을 확인한다. pending 때 중복 조작 금지. 조합 중 Enter·blur로 제출하지 않고, 늦은 성공·실패·finally·Retry·초점 이동과 미리보기 Blob 모두 같은 세대에만 적용한다. 후속 입력이 이미 생기면 별도 보존하고 새 원본과 대조한다. 결제 설정 창 진입·닫기는 현재 문서 초안 유지, 상위 창 복귀는 열기 세대와 소유 초점을 검사한다. 저장 불명은 자동 폐기·재등록 금지. 닫기와 Abort가 서버 취소를 보장하지 않는다. 03·04의 제출 중·결과 불명에는 입력 변경, 전송, 새 모달의 저장을 잠근다. 미해결 상태에서 이탈하면 이전 제출 보존과 이탈을 구분한다. dirty 중 재조회로 최신 R이 오면 제출을 멈추고 기존 초안과 변경 사실을 보이며 취소 후 재열기만 새 R을 받는다. 의도한 수정·폐기 없이 원문을 초기화하지 않는다.
- 저장 전 명시 취소와 이탈의 로컬 수명을 구분한다. 미저장 편집·선택·로컬 파일은 브라우저 세션 복원을 약속하지 않는다. 재조회 실패는 확정 ID와 결과만 유지해 GET을 재시도한다. 로그아웃·접근 소실·계정 변경은 캐시·초안·증표·URL을 정리하고 늦은 응답도 무시한다. Object URL은 선택·권한 있는 Blob에만 생성하고 교체·실패·이탈 시 revoke한다. 계정·W·M별 아직 확인하지 못한 키·대체 순서·대상·잠근 제출은 허용된 앱 메모리에서 창과 분리한다. 닫은 뒤 재진입하면 재등록 전에 결과를 확인한다. 재로그인 뒤 원 키를 잃었다면 문서 목록만으로 재시도하지 않는다.
- InvoiceWorkspace의 tab=invoices/defaults와 view=create/preview/settings/payments, 생성 진입 create=invoice 및 C/P, preview 전용 panel=pdf/share/timesheet를 구별한다. 잘못 섞은 인수는 해당 view만 정리하고 잘못된 D를 다른 문서로 바꾸지 않는다. 복귀 상태 invoiceOrigin은 현재 사용자·W/M·원 C/P와 허용된 내부 상세 경로·탭·조건을 다시 확인한다. ledgerReturn은 허용 장부 경로로 한정한다. 생성 취소는 원 위치, 성공은 생성 인수를 뺀 D, 미리보기 종료는 같은 D, 이후 원 목록/허용 탭으로 간다. 권한 없으면 안전한 허용 경로로 돌아간다.
- event key는 순서대로 onehand.invoice.list, detail, create, content, timeOptions, prepareTime(모두 onehand.invoice. 접두사)에 .succeeded/.failed, 쓰기 재생에 .replayed를 붙인다. 성공 조회 debug, 확정·재생 info, 입력·인가·충돌 warn(은닉 404 info), 장애·불명 error. requestId·허용된 내부 식별·분기·시간·결과 코드·재시도/확정 분류만 남긴다. 헤더·검색값·원문·주소·금액·이름·파일명·키·receipt·지문·스택을 URL/로그/캐시/추적에 넣지 않는다. 보안·업무 증거는 진단 로그와 별도다. 06의 결과만 찾는 요청은 조회 수준, 준비 발급은 info다. 결합 전 거절·결합됨·적용됨·결과 불명은 내부 근거가 있을 때만 구별한다.
- [C10](COMMON.md#comments)의 BE 역할·API·기능과 번호 단계, FE 기능·이유·의미 및 요청 세대·금액/증표·자산 수명 주석을 구현 시 적용한다. [DB 이행](../DB-SCHEMA/INVOICE.md#invoice-migration)과 함께 확인한다. 후속 실행은 01 동명 필터·자정·집계/권한 경합, 02 다른 D·미리보기/표시 변경·이력, 03 동시 최초 번호·기본값 변경·201 소실, 04 100행 교환·증표/파일/시간 혼입·합계·저장/전달 경합, 05 비가용·범위·대량, 06 중복 ID·준비 응답 소실·만료·재선택과 공통 교체/마감·키 교체·복원·IME·접근성을 포함한다. 지금은 문서 정적 대조만 했다.

## 후행 07~16 · 4단계 윤곽 유지

5-18 신규 기본값·표현, 5-19 전달·예약 취소·입금, 5-20 수납 연결의 상세는 미작성이다. 07의 설정 읽기와 02의 현재 표시 조합을 구분한다.

<a id="api-invoice-07"></a>
## API-INVOICE-07 — 청구 기본값·공간 표시 설정 조회

- **연결 요구·관계:** [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005)
- **호출 화면·소비자:** User Web의 기본값·공간 표시 설정 화면. 미리보기는 [02](#api-invoice-02)에서 현재 설정을 내부 조회한다.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/invoice-settings` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceSettingsRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoiceSettingsResponse`:** 200 defaults:{id,revision,clientPaysFees,lateFee:decimal|null,taxRate:decimal|null,dueDays:int|null,note,taxId},presentation:{id,revision,layout,paymentLayout,timesheet,lockAttachments,partialPayments,tipping,projectName,hideUnits,preciseRate,otherPayment}. 두 revision은 독립이며 null→표시 공란/신규문서 기본 해석은 API-INVOICE-08을 따른다.
- **처리·데이터 연결:** 기본값은신규복사, 표시설정은기존문서도현재값소비; 두revision분리.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-values](<../../../../FE/user-web/src/features/invoices/model/invoice-values.ts>) · [invoice-workspace](<../../../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx>) · [create-invoice-store](<../../../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>). event key `onehand.invoice.settings.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-08"></a>
## API-INVOICE-08 — 신규 청구 기본값 저장

- **연결 요구·관계:** [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005)
- **호출 화면·소비자:** User Web — 청구 기본 설정, Owner 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/invoice-settings/defaults` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceDefaultsRequest`:** body expectedRevision:int,clientPaysFees:boolean,lateFee:decimal0~100|null(소수2자리),taxRate:decimal0~100|null(소수2자리),dueDays:int0~3650|null,note:string≤5000,taxId:string≤100. 읽기 응답과 같은 필드명을 사용하고 null은 FE의 공란 문자열로 adapter가 변환한다.
- **응답 DTO 후보 `InvoiceDefaultsResponse`:** 200 defaults+revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 공란비율null·공란기한30일해석,0유지; 새청구부터복사.
- **저장·rollback·이력:** U: defaults+revision. 기존청구금액·조건소급변경없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-08+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [기본값 검증](<../../../../FE/user-web/src/features/invoices/model/invoice-values.ts>) · [create-invoice-store](<../../../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>). event key `onehand.invoice.defaults.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-09"></a>
## API-INVOICE-09 — 공간 청구 표시 설정 저장

- **연결 요구·관계:** [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005)
- **호출 화면·소비자:** User Web — 청구 목록의 표시 설정 및 문서 미리보기; 설정 변경은 해당 작업공간 Owner 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/invoice-settings/presentation` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoicePresentationRequest`:** body expectedRevision:int,layout:Studio/Foundation/Classic,paymentLayout:Side-By-Side/Single-Column,timesheet:boolean,lockAttachments:boolean,partialPayments:boolean,tipping:boolean,projectName:boolean,hideUnits:boolean,preciseRate:boolean,otherPayment:boolean. 저장되는8개 표시값을 모두 명시한다.
- **응답 DTO 후보 `InvoicePresentationResponse`:** 200 presentation+revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 허용enum/bool검증→현재공간설정저장→기존청구미리보기도반영.
- **저장·rollback·이력:** U: 표시설정+revision. 실제팁/부분결제/첨부보안기능실행아님. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-09+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-values](<../../../../FE/user-web/src/features/invoices/model/invoice-values.ts>) · [invoice-workspace](<../../../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx>). event key `onehand.invoice.presentation.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-10"></a>
## API-INVOICE-10 — 청구 즉시 전달·예약 접수

- **연결 요구·관계:** [REQ-INV-007](../../FUNCTIONAL_SPEC.md#fn-req-inv-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-007)
- **호출 화면·소비자:** User Web — 청구 발송/예약 창 및 예약 취소, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/invoices/:invoiceId/deliveries` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceDeliverRequest`:** body expectedRevision:int,mode:send/schedule,recipientIds:id[] (해당 청구 고객의 담당자 ID 1개 이상·중복 없음, [CLIENT-01](CLIENT_API.md#api-client-01) 수신자 선택에서 FE contactIds 순서 유지),subject:string1~200,message:string≤5000,attachmentIds:id[] (해당 저장 문서의 [첨부 refId](ASSET_API.md#consumers), 중복 금지),scheduledIssueDate?:date(schedule필수). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoiceDeliverResponse`:** 202 delivery{id,status:pending/scheduled},documentId. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 문서 revision·양수 총액/항목·미수납·예약 취소 선행·UTC 오늘 이후 예약·고객/프로젝트/수신자/첨부 검증. subscription 청구는 현재 온라인 수납 카드 활성값도 PaymentConnection query port로 확인한다. 다른 청구서의 cancelledAt=null인 전달 snapshot과 시간 ID가 겹치면 발송/예약 거절: 초안 간 재편입 허용과 구분한다. 동일 문서 재발송은 이 문서 간 충돌 검사의 대상이 아니다. 수신자/문서/금액 snapshot과 전달 의도를 함께 접수한다. [전체 파일과 선택 첨부의 대응](ASSET_API.md#consumers)을 이 시점에 고정한다. 외부 전달이 허용돼도 전체 보존 목록을 첨부 선택으로 간주하지 않는다.
- **저장·rollback·이력:** E: Invoices application이 다른 문서의 활성 전달 시간 중복 검사+전달/예약 의도+snapshot+상태를 한 로컬 T로 확정한다. 경합하는 두 청구가 모두 통과하지 않도록 동일 시간 집합의 조건부 확정 필요 후보(잠금/제약 구현은5단계). 외부 호출은 DB 밖, 결과 이력은 별도 T. 실제 공급자 결과 불명 상태를 임의 취소/잠금 해제로 바꾸지 않는다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-10+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 TIME_DELIVERY_CONFLICT/이미예약/입금/문서변경,400 비양수/수신자/날짜/첨부,409 CARD_PAYMENTS_DISABLED,503 결과불명 후보. 다른 예약을 실제 취소하거나 겹치는 시간을 현재 초안에서 제거한 뒤 새 발송 의도로 재검증한다. 원본 시간 billingStatus는 변경하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 현재목즉시Sent와실제접수/수신성공분리. 반복청구자동발행/고객결제API추가없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-delivery.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-delivery.ts>). event key `onehand.invoice.deliver.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-11"></a>
## API-INVOICE-11 — 아직 실행되지 않은 청구 예약 취소

- **연결 요구·관계:** [REQ-INV-007](../../FUNCTIONAL_SPEC.md#fn-req-inv-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-007)
- **호출 화면·소비자:** User Web — 청구 발송/예약 창 및 예약 취소, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/invoices/:invoiceId/deliveries/:deliveryId/cancellation` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceCancelscheduleRequest`:** body 없음. path invoiceId/deliveryId와 Idempotency-Key로 취소 대상을 고정한다. 현행 cancelSchedule에는 expectedRevision 검사가 없으며 대상 예약의 실행/취소 상태를 서버에서 조건부 확인한다.
- **응답 DTO 후보 `InvoiceCancelscheduleResponse`:** 200 documentId,deliveryStatus:cancelled,invoiceStatus,revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 해당 schedule 전달만 취소한다. 이미 취소된 같은 결과는 재반환하고, 과거 send 이력이 있으면 Sent, 없으면 Drafted로 돌아간다. 원청구 내용/시간/입금은 보존한다. cancelledAt이 생긴 예약의 시간 중복 제한은 해제되지만 다른 활성 전달 이력의 제한은 유지한다. 실제 전송된 메일 철회는 지원한다고 표시하지 않는다.
- **저장·rollback·이력:** E/H: 로컬예약회수T, 외부예약이있으면공급자취소DB밖과결과기록. 실행경합/불명은5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-11+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 이미실행/취소경합,503 resultUnknown→상세조회. 원청구서/이력보존. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-delivery.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-delivery.ts>). event key `onehand.invoice.cancelSchedule.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-12"></a>
## API-INVOICE-12 — 입금 한 건 기록

- **연결 요구·관계:** [REQ-INV-008](../../FUNCTIONAL_SPEC.md#fn-req-inv-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-008) · [REQ-LED-002](../../FUNCTIONAL_SPEC.md#fn-req-led-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-002)
- **호출 화면·소비자:** User Web — 청구 입금 기록, Owner·잔액 있는 일반 청구 / 장부 수입 목록·수입 추가/삭제, Owner 쓰기 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/invoices/:invoiceId/receipts` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceReceiptRequest`:** body expectedRevision:int,amount:decimal>0(≤잔액·10정수자리/2소수),method:bank/cash/check/other,paidDate:date(1900~9998·UTC오늘이하),memo:string≤5000,message:string≤5000,notify:boolean. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoiceReceiptResponse`:** 201 receipt{id,amountMinor,paidDate,method},invoice{id,paidMinor,balanceMinor,status,revision}. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 잔액/문서 revision/종류/예약 상태 확인→receipt와 paidMinor/잔액/Paid 상태를 함께 확정. 부분 입금은 기존 문서 상태 유지. memo는 trim, notify=false이면 입력 중 보관한 message를 저장 시 공란으로 정규화한다. Ledger는 receipt query port로 투영하며 수동 수입을 중복 생성하지 않는다.
- **저장·rollback·이력:** T: receipt+청구 paid/remaining/status/revision+의도. 별도수동수입INSERT없음. notify의도보존만, 실제알림연동은별도조건. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-12+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 Scheduled/subscription수동입금/잔액충돌,400 초과/미래일; 동일의도1입금. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-receipt.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-receipt.ts>) · [invoice-receipt-adapter.ts](<../../../../FE/user-web/src/features/invoices/data/invoice-receipt-adapter.ts>) · [invoice-document.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-document.ts>) · [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>). event key `onehand.invoice.receipt.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-13"></a>
## API-INVOICE-13 — 온라인 수납 연결·카드 설정 읽기

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009) · [REQ-INV-006](../../FUNCTIONAL_SPEC.md#fn-req-inv-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-006) · [REQ-INV-001](../../FUNCTIONAL_SPEC.md#fn-req-inv-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-001) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-INV-008](../../FUNCTIONAL_SPEC.md#fn-req-inv-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-008)
- **호출 화면·소비자:** User Web의 청구 목록 배너, 편집기, 내부 미리보기와 구독 수동입금 거절 안내는 연결 여부와 카드 활성 표시만 직접 조회한다. Owner 연결·설정 창 외에는 activeAttempt·계정/공급자 정보를 노출하지 않는다. 5-20에서 최소 투영을 확인한다.
- **담당·목적:** PaymentConnection application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/payment-connection` · N. Owner는 연결/카드 설정 변경 조건이며 조회 조건과 구분한다.
- **요청 DTO 후보 `InvoicePaymentconnectionRequest`:** 기존 연결 관리용 윤곽은 query/body 없음. 목록·편집·미리보기·구독 입금 거절 안내용 최소 표시와 관리 요청을 서버가 구별하는 입력은 5-20에서 확정한다. 화면 경로나 referrer로 판단하지 않는다. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoicePaymentconnectionResponse`:** 청구 표시용 200에는 연결 여부·카드 활성 여부만 필요하다. 기존 관리용 후보 connection:{id,provider,status,cardEnabled,revision} 또는 null과 activeAttempt는 Owner 관리 문맥에 한정한다. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 연결현재0..1과진행시도분리. 계정/코드/외부token원문제외.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [payment-types.ts](<../../../../FE/user-web/src/features/invoices/model/payment-types.ts>) · [create-invoice-payment-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts>). event key `onehand.invoice.paymentConnection.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-14"></a>
## API-INVOICE-14 — 수납 연결 시도 시작

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009)
- **호출 화면·소비자:** User Web — 온라인 수납 연결/설정, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** PaymentConnection application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/payment-connection-attempts` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoicePaymentattemptRequest`:** body provider:string(후속허용목록),returnPath:허용내부경로; 공급자계정자격원문금지. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoicePaymentattemptResponse`:** 201 attempt{id,status,nextAction},safeRedirect?. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 유효소유공간·기존진행시도검사→연결의도준비.
- **저장·rollback·이력:** E/H: 시도기록T→공급자연결DB밖→결과T. 현재가상Bonsai/Stripe코드를실제계약으로확정안함. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-14+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 진행시도,400 returnPath,502/503. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 실제고객카드청구/결제실행API없음. Q-027공급자확인필요. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [payment-types.ts](<../../../../FE/user-web/src/features/invoices/model/payment-types.ts>) · [create-invoice-payment-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts>). event key `onehand.invoice.paymentAttempt.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-15"></a>
## API-INVOICE-15 — 수납 연결 진행·재요청·취소

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009)
- **호출 화면·소비자:** User Web — 온라인 수납 연결/설정, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** PaymentConnection application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/payment-connection-attempts/:attemptId/actions` · O+해당시도. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoicePaymentprogressRequest`:** body action:verify/resend/complete/cancel,proof?:opaque(string;실제공급자단계필요시). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoicePaymentprogressResponse`:** 200 attemptStatus,connection? 또는202 externalPending. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** server가유효시도/제공자검증결과판정. complete는현재연결/카드설정보존, cancel은기존연결미해제.
- **저장·rollback·이력:** E/H: 시도전이T→외부검증DB밖→연결+시도결과T. 하나의활성시도/중복완료제한. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-15+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 expired/replaced/state,429 resend대기,502/503. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 가상코드단계를제품실연동에그대로노출하는결정아님. 공급자callback구체경로/서명5단계. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [payment-types.ts](<../../../../FE/user-web/src/features/invoices/model/payment-types.ts>) · [create-invoice-payment-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts>). event key `onehand.invoice.paymentProgress.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-16"></a>
## API-INVOICE-16 — 온라인 수납 카드 활성값 저장

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009)
- **호출 화면·소비자:** User Web — 온라인 수납 연결/설정, Owner 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** PaymentConnection application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/payment-connection/card-setting` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceCardsettingRequest`:** body connectionId:id,expectedRevision:int,enabled:boolean. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoiceCardsettingResponse`:** 200 connectionId,cardEnabled,revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 현재연결확인→카드설정만갱신.
- **저장·rollback·이력:** U: 연결설정+revision. 비활성은연결/청구/제품구독삭제아님; 실제결제중지규약은공급자상세설계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-16+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [payment-types.ts](<../../../../FE/user-web/src/features/invoices/model/payment-types.ts>) · [create-invoice-payment-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts>). event key `onehand.invoice.cardSetting.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
