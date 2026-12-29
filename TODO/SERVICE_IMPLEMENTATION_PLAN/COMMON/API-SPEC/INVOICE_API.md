# INVOICE API · 청구서

2026-12-27 KST · **draft · [5-20 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](../../EXECUTION_PLAN.md#stage5-20-review-20261227)** · [5-20 작성·자체 점검](../../EXECUTION_PLAN.md#stage5-20-draft-20261227) · **draft · [5-19 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](../../EXECUTION_PLAN.md#stage5-19-review-20261227)** · [5-19 작성·자체 점검](../../EXECUTION_PLAN.md#stage5-19-draft-20261227) · **draft · [5-18 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](../../EXECUTION_PLAN.md#stage5-18-review-20261227)** · [작성·자체 점검](../../EXECUTION_PLAN.md#stage5-18-draft-20261227) · **5-17 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · 4단계 윤곽의 2026-12-17 별도 검토·보완 이력 보존 · [별도 검토](../../EXECUTION_PLAN.md#stage5-17-review-20261227)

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

[5-17 DB](../DB-SCHEMA/INVOICE.md#invoice-source) · [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-17) · [자체 점검](../../EXECUTION_PLAN.md#stage5-17-draft-20261227) · [C01~14](COMMON.md). 01~06은 User Web용 신규 계약이다. [07~09(5-18)](#invoice-settings-wire)는 별도 상세 절을 따른다. [10~12 및 02 결과](#invoice-actions)는 5-19 상세다. [13~16](#payment-wire)은 5-20의 별도 검토를 반영한 상세 계약이다. 공급자·이행·단위 간 조건이 남은 draft다.

| 경계 | 01~06에 공통인 닫힌 규격 |
| --- | --- |
| 호출 | 위 경로의 workspaceId=W, 있으면 invoiceId=D 모두 필수 UUID. GET body 없음, 03·04·06은 query 없이 application/json 객체 하나. JSON 응답과 X-Request-Id를 사용하며 쿠키 자격·쿠키 변경·폼·파일 바이트 없음. 목록과 후보는 전체 배열 길이가 건수다. 별도 내보내기·cursor·페이지·합계 필드는 명시된 경우만 있다. 각 필드 필수·non-null이 기본, ?는 생략 가능, nullable만 명시 null 가능. 허용 외 path/query/body·중복 키·중복 단일 헤더·잘못된 UTF-8·NUL·고립 surrogate·타입 자동 변환·배열의 빈 자리·무효 UUID·숨은 키 거절 |
| 헤더 | 현행 App Authorization Bearer 및 NAV-01의 X-Workspace-Membership(M UUID)·X-Membership-Revision(R) 각 하나 필수. X-Request-Id 선택(C09). 01~06 중 03·04·06만 Idempotency-Key UUID v4 하나 필수. 01 result와 5-19의 02 result만 X-Invoice-Result에 원 제출 UUID v4 한 개. 둘을 섞지 않는다. 01~06에서는 03·04 JSON만 replaceIntent 선택 UUID v4를 받는다. 10~12의 헤더·교체 범위는 [별도 표](#invoice-actions)에 따른다. CORS 허용·게이트웨이 마스킹과 헤더 전달, 응답 Cache-Control no-store·개인 요청 병합 차단 확인. 허용된 User Web origin의 preflight에는 실제 method와 Authorization·Content-Type·위 사용자 정의 헤더를 반영하고 응답의 X-Request-Id를 노출한다. 쿠키 fallback과 Origin만으로 인가하는 경로는 없다. |
| 타입 | ID=하이픈 소문자 UUID, R=JSON 정수 0..2147483647. day=1900~9998 실제 달력 YYYY-MM-DD, at=UTC 밀리초 ISO instant(Z). money=0..99999999999 정수 cent. 누적 금액과 여러 기록의 초 합은 부호·선행 0 없는 십진 문자열(0은 "0"). 단일 시간 seconds는 1..9007199254740991 정수. 수량·가격·비율 decimal은 [DB 4절](../DB-SCHEMA/INVOICE.md#invoice-money)의 문자열. status=Drafted/Scheduled/Sent/Paid. currency="USD". enum은 대소문자까지 일치한다 |
| 접근 | AuthGuard→현재 계정·기기·세션 → W·M 판본·유효한 소속과 사람 A → N(초대 소속 차단) → 필요한 O(Owner)와 J(실제 P 허용) → W/C/P/D 및 자식·파일 귀속. [5-4](../DB-SCHEMA/WORKSPACE_TEAM.md#access) 권한 port를 사용한다. 소속 행 존재·플랫폼 ADMIN·팀 관리자만으로 불가. 미가입·초대 만료·정지·회수 거절. 사람 A가 없거나 여러 개면 임의 선택 없이 조회 503 READ_FAILED, 변경 503 WRITE_FAILED로 중단한다. 실패 원인은 운영 진단에만 분류한다. |
| 공개 협력 | Invoices application → 접근·프로젝트·고객·회사·기본값·시간·서비스 증명·자산 공개 port. 입력은 현재 주체·W/M/P와 필요 ID·기대값·동일 transaction context, 출력은 허용 관계·원본값·검증 결과. 다른 feature의 repository·Prisma 타입·HTTP 호출을 가져오지 않는다. 접근 투영 provider와 변경 조정자를 분리 등록한다. 순수 domain은 계산·허용 상태, infrastructure는 Prisma와 SQL을 맡는다 |
| 읽기·동시성 | 01 일반·02 일반·05는 읽기 전용 REPEATABLE READ와 현재 권한 재검사, 01·02 result는 별도 의도 공유 잠금, 03·04는 두 T, 06은 단일 T. [확정 순서](../DB-SCHEMA/INVOICE.md#invoice-atomic)를 전 분기에 적용한다. 마지막 검사 후 회수까지 원자적인 네트워크 전달을 보장하지 않는다. 응답 직전 자격 상실이 확인되면 차단하고 FE도 이전 세대 자료를 제거한다 |

Nest controller는 raw 단계에서 중복 JSON/쿼리와 프로토타입 키를 먼저 거르고 Guard/resolver, ParseUUIDPipe·EmptyRequestPipe, 중첩 DTO의 ValidationPipe(whitelist, forbidNonWhitelisted, transform, 원시 타입 엄격 검사)를 적용한다. 인증 헤더·본문에서 M을 주장해도 현재 User·W·M·A 관계를 대신하지 못한다. Mapper가 날짜·BigInt·enum을 아래 형식으로 명시 변환한다. 현행 BE의 빈 Pipe·오류 filter·권한 repository가 모든 검사를 구현했다고 간주하지 않는다. 현재 라이브러리가 JSON을 객체로 만들기 전에 크기·부호화·중복 키를 판정해야 한다. 공통 헤더 이름은 대소문자를 구분하지 않고 중복 병합 전 거절한다. 대소문자가 다른 enum, 숫자·bool 자리에 온 문자열이나 반대 변환도 금지한다. R과 count는 유한 정수이며 역직렬화로 소수·지수가 정수처럼 바뀌지 않게 원시 토큰을 검사한다. 응답의 일자도 UTC instant로 직렬화하지 않는다.

<a id="invoice-status"></a>
### 권한·상태·후속 협력

| 저장본 | 01 일반·02 상세/내부 미리보기 | 04 편집·05/06 시간 | 후속 허용 범위(5-19 상세·20 연계) |
| --- | --- | --- | --- |
| Drafted, paidMinor=0 | N+J | N+O+J, 금액 0·빈 문서도 가능 | 저장된 양의 총액·항목이 있어야 전달. 잔액 있으면 비구독 수동 입금 가능 |
| Scheduled | 동일 | 불가 | 현재 예약 취소 선행. 그 예약 외 과거 발송이 있으면 Sent, 없으면 Drafted로 돌아간 뒤 재조회 |
| Sent, 미입금 | 동일 | 불가 | 명시 재전달·예약은 최초와 같은 검증 기준으로 저장 내용·선택 수신자·양수 총액과 구독형 카드 조건을 재검사한다. 비구독 입금은 잔액 내에서만 가능 |
| 일부 입금 Drafted/Sent | 동일 | 불가 | 재전달 금지, 잔액 내 추가 입금만 |
| Paid | 동일 | 불가 | 잔액 0, 추가 입금·재전달 불가 |
| 전달 의도 처리 중·결과 불명 | 01·preview는 저장 상태, 02 detail에서 미결을 별도 표시 | 충돌하는 변경 보류 | 새 전달·입금으로 덮지 않는다. 외부 확인·대사 후 재조회 |

- N 일반 소속도 청구 읽기 화면에 필요한 금액·저장 본문을 본다. Partner(전체 P)·Collaborator(선택 P)는 J가 성립해도 N에서 차단한다. 소속별 실제 매핑과 민감 필드 열람 한도는 Q-003·004 확인 전 확대하지 않는다. 01 create-context/result·03은 추가 O, P가 정해진 순간 J도 필요하다. 03은 고객과 프로젝트를 만들 권한을 주지 않는다. 업무 작성자·시간 수행 M·기본 담당자·수납 A는 서로 다른 역할이다. 표의 N+J는 단건 기준이다. 모든 사용자 후속 변경도 N+O+J와 D·서버의 현재 R 확인(11은 요청 R 없이 지정 L 검사), 저장 확정과 미저장 입력의 분리가 전제다. 예약 취소 직후에도 새 판본·잔액·처리 상태를 02에서 다시 확인한다. 02의 editable은 내용 변경 허용값이다. 발송·예약 취소·입금 제어는 Owner 자격과 상태표로 별도 결정한다. 예컨대 Sent는 editable=false이면서 허용된 수납은 가능하다.
- 전달·예약은 저장본 D·R, 수신 담당자 집합·메일 입력·저장 첨부 refId 순서, 일정과 현재 권한을 다시 본다. 예약은 현재 UTC 기준 오늘 뒤의 발행일, 구독형은 카드 연결 조건이 있다. 처리 중은 5-19가 제공하는 차단 신호이며 별도 문서 enum으로 승격하지 않는다. 예약 취소는 대상 예약 ID와 실행 상태를 검사한다. 전달 당시 사본과 충돌 범위는 [DB 7.1](../DB-SCHEMA/INVOICE.md#invoice-assets) 참조. 메일 접수·도달·예약 실행을 목 성공에서 추측하지 않는다. 10은 scheduledIssueDate를 받지 않고 잠근 D.issued에서 정한다. 발송창에서 다른 날짜로 편집본을 우회하지 않는다. 미저장 변경은 명시 저장 또는 폐기 뒤 진행한다.
- 입금은 비구독·예약 없음·잔액 양수에서 금액·지급일·현재 R 확인, 입금 근거·누적액·상태·잔액과 장부 수입의 단일 반영 근거를 함께 확정한다. 부분 입금은 기존 상태 유지, 전액만 Paid. 5-19는 최초 입금 결과와 이력, 5-25는 장부 투영을 담당한다. 10~12의 원 요청 복구 후 02로 이력 확인, 01과 장부·프로젝트·고객 집계 갱신. 02에 특정 금액이 보인다는 사실만으로 원 제출 성공을 판정하지 않는다. 자동 수납·반복 발행·연체료 부과·고객 공개 결제 없음.

<a id="invoice-recovery"></a>
### 같은 의도·실패·실행 기한

1. 03·04 최초 유효 제출에 원 입력과 키, 대상, 화면 세대와 기대 R을 고정한다. 키는 W/M에서 두 명령과 5-19의 10~12가 공유한다. [DB 결합](../DB-SCHEMA/INVOICE.md#invoice-command)과 실행 지문은 요청자·의미·로그인 세대를 구분한다. 같은 키·다른 명령/대상/배열/입력은 409, 같은 입력·다른 키의 별도 생성은 허용한다. CREATE에는 원 의도에서 고정한 기본값이 필요하고 EDIT에는 판본이 바뀐 뒤에도 최초 성공인지 식별할 수 있어야 한다. 05/06 후보와 준비는 이 결과 키로 찾지 않는다. 03/04 지문에는 정규화한 ID와 정수, 배열 순서와 전송한 문자열 그대로를 넣는다. 같은 값의 1과 1.00도 decimal 원문이 다르면 다른 입력이다.
2. T1 전 실패·T1 commit 뒤 T2 전 장애·T2 rollback·성공 후 연결 소실을 구분한다. 불명일 때 잠근 제출을 새 키로 바꾸지 말고 01 result를 읽는다. unobserved도 지연 요청이 나중에 도착할 수 있다. 같은 원문·키의 재시도만 허용한다. bound는 재개 조건 일치와 원 입력·파일/증명 재확보 시 같은 키로만 진행한다. 사용자가 확인된 미적용 입력을 고치면 [대체 T1](../DB-SCHEMA/INVOICE.md#invoice-atomic)을 거친다. 오래된 R을 최신 R로 바꿔 자동 재제출하지 않는다. 대체 응답 소실은 새 키로 먼저 확인한다. 교체 a→b에서 b가 미관찰이면 a의 마감이나 불명도 확인한다. b의 결합 전 거절이 확실하면 a, b가 bound라면 b만 재개·대체한다. b의 최초 실행을 확인할 수 없으면 같은 실행 세대·키·동일 제출 외 재시도 금지다. b가 이미 결합됐다면 a의 이후 파기와 무관하게 b부터 찾는다.
3. applied는 최초 결과와 현재 02를 분리한다. 로그인 세대가 달라도 같은 원 M/A·현재 자격이면 결과만 확인할 수 있다. 이전 실행의 재개·대체는 막는다. 회수 후 재가입은 새 M이며 과거 키를 넘기지 않는다. closed는 superseded=false와 최신 원본을 확인한 후에만 새 의도로 제출한다. true면 후속 키부터 조회하고 잃었다면 재제출하지 않는다. 기한 만료와 결과 표식 파기는 410으로 재사용을 거절한다. 원 키 유실은 내용·번호·합계로 동일 의도를 입증할 수 없다. 원문 유실은 결과 GET만 가능하다. 목록과 확정 증거를 대조하고 불명 중 새 자동 저장을 막는다. 06은 준비 재생만 허용한다. superseded=true는 후속 키가 존재한다는 뜻이다. 후속 제출이 실패했다는 뜻은 아니다. 대체 연쇄의 마지막 키부터 확인하고 후속 키가 없으면 자동 재등록을 막는다. 최초 결합 전에 거절된 것이 확실한 입력만 미적용 결합 대체 없이 수정해 새 의도로 보낼 수 있다. unobserved·canResume=false·410·회원 세대 변경은 각각 미적용 확증이 아니다. unobserved에서 이전 세대의 원 요청을 새 세대에 신규 결합하지 않는다. 다른 소속으로 키를 복제한 요청은 과거 결과의 복구 수단이 될 수 없다.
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
| create-context · 생성창 초기화 | 없음, N+O | today:day, dueDays:0..3650 정수. [초기 기한 조회](../DB-SCHEMA/INVOICE_SETTINGS.md#capture)에서 빈 기한은 30. 문서·번호·명령을 만들거나 기본값 전체를 전송하지 않는다 |
| result · 생성/저장 복구 | query 추가 없음, 전용 헤더와 현재 N+O, 기록 있으면 원 M/A와 남은 대상 J | 아래 상태 합집합. 같은 W·M의 원 제출 키로만 찾는다. 전체 목록·단기 준비 결과는 섞지 않는다 |

**Balance**={currency,overdueMinor,outstandingMinor,paidMinor} 금액 셋은 십진 문자열. 문서마다 max(0,totalMinor−paidMinor)를 due<asOf(UTC 오늘)이면 overdue, 같거나 이후면 outstanding, paid에는 paidMinor 전액을 더한다. Drafted 포함, 상태 이름만으로 배제하지 않는다. USD 외 자료는 섞어 더하지 않는다. 초과 입금 이행 표본은 원차액과 0 하한 집계의 차이를 보존 대조한다. 고객·개요는 세 종류, 프로젝트 표는 미수 두 종류의 합과 입금, 청구 탭은 개별 차액을 표시한다. 예컨대 어제 만기 1000 중 300 입금, 오늘 만기 Drafted 500이면 700·500·300이다. 시간·입금·첨부 join으로 총액을 증식시키지 않고 각각 D로 먼저 집계한다.

- list는 issued DESC·id DESC, 탭은 number ASC·id ASC로 안정화하고 P 집합은 ID 순으로 보낸다. 현 FE는 목록에서만 발행·기한의 달력 문자열 또는 번호의 숫자 정렬과 같은 방향 ID 동률 해소, projectId 일치 및 number·clientName·projectName을 공백 하나로 이은 값에서 trim한 검색어를 양쪽 en-US 소문자로 부분 비교한다. Unicode 정규화·내부 공백 축약 없음. 번호 정렬은 Number 대신 문자열 길이·사전순 또는 BigInt를 쓴다. 프로젝트 옵션은 원 목록의 Map처럼 ID 첫 위치와 마지막 표기를 쓴다. 상태는 표시값, 별도 고객/상태 필터·서버 q·sort·페이지는 현재 제공하지 않는다. 목의 data-client-id·:invoice-created- 접두 판정은 식별·권한 조건이 아니다. live 목록의 영속 D는 UUID로 상세 연결하고 반복 아이콘은 recurring으로 표시한다. 기존 목 read는 seed만 현재 C/P 이름으로 덮고 실제 생성된 documents에는 생성 당시 표시를 쓴다. live는 저장본을 사용하고 현재 이름은 고객·프로젝트 선택지에서 확인한다.
- /app/invoices, /app/invoices/:invoiceId, 기존 pending 리다이렉트에서 진입한다. 검색·필터·정렬·선택은 계정/W/M과 방문 키별 휘발 상태로 보존한다. 과거 URL q는 한 번 읽은 뒤 replace로 제거하고 새 URL·referrer·분석 로그에 넣지 않는다. 이미 기록된 외부 이력까지 지울 수 없다. 빈 원 목록, 필터 불일치, GET 실패를 나눈다. 새 문서가 필터에 가려져도 조건을 지우거나 생성을 반복하지 않는다. InvoiceWorkspace의 projectIds에는 문서 없는 P도 있다. 생성 문맥은 PROJECT-01 choice로 검증한다. 목록 단독의 기존 project 필터는 list에 일치 P가 없으면 결과 없음·필터 해제를 안내한다. 임의 P의 존재를 판별하기 위해 모든 프로젝트 ID를 추가로 내주지 않는다.
- C04 전체 조회 예외다. 전체 후보·현행 브라우저 검색·선택 복원을 위해 행 투영만 묶고 서버에서 권한과 합계를 한 집합으로 구한다. 목록·05의 비용은 허용 행 수에 비례하고 정렬은 O(n log n), 집합 접근 검증과 요약은 P별 일괄 처리한다. 본문·이력·메모·파일은 목록에 싣지 않는다. Q-026에서 최대 W/P·원시 시간 수, 메모리·쿼리 계획·재인가 대기·응답 한도를 재고 수용 불가면 제공 전 검색·페이지와 전체 집계를 함께 재설계한다. 일부만 성공하거나 페이지 부분합으로 대체하지 않는다. 01 project의 summaryOnly는 개별 DTO와 본문을 구성하지 않고 필요한 금액·기한 열로만 집계한다. C/P 합계와 행은 동일 snapshot·동일 허용 집합에서 얻고 P가 많은 경우에도 행마다 인가 쿼리를 반복하지 않는다. 최종 검사는 W·M의 접근 변경 순번과 관계 집합을 일괄 대조하며 전 문서 잠금을 잡지 않는다. 실제 상한이 불명인 전체 조회는 조건부다. DB·전송·렌더 한도 위반은 503 READ_FAILED와 재조회 안내로 끝내며, 적용 전에 전체 집합과 같은 결과를 검증할 수 없는 규모는 개방하지 않는다.
- NAV-02 search-sources와 NAV-03 dashboard-values는 공개 Invoices query port(주체·W·허용 P·검색/기간·context → 허용 문서 ID·번호/표시명, 기간별 통화 집계·허용 활동)를 사용한다. 대시보드 미수의 Sent·발행일 조건, 장부 기반 입금과 전달 활동을 고객 전체 잔액과 구분한다. 직접 01 요청으로 중복 배정하지 않는다. 5-25의 [dashboard](LEDGER_API.md#api-ledger-01)는 paidDate 기준 입금과 수동 수입을 분리한다. [5-29](NAV_API.md#api-nav-03)는 같은 기간·통화를 쓰고 두 응답의 실패와 관찰 시점을 독립 판정한다. 공통 입력은 호출자·W/M·허용 P 교집합·읽기 context다. search-sources에는 D·번호·생성 당시 clientName/projectName·issued·status·totalMinor·currency만 공급한다. dashboardFinance는 통화 일치·기간 양끝 내 issued·Sent만 D별 잔액/기한 합과 대상 ID로, 입금은 장부 수입으로 읽는다. 일정은 D/P·번호·issued·상태·총액·통화, 활동은 허용 D·번호·전달 ID·행위자 표시·발생/취소 시각·실제 결과 분류다. 메일 상세는 별도 O와 해당 전달 열람권이 있을 때만 당시 수신처·제목·메시지를 제공한다. 실패·예약·미결을 발송 성공으로 기록하지 않는다. 즉시 전달은 SENT의 finishedAt, 예약과 실제 취소는 각각 같은 L의 createdAt과 cancelledAt이다. 취소 사건에는 별도 메일 원문이 없다.

**ResultView**. [02 결과](#invoice-action-result)와 동작이 다르면 대상 인가와 결과 기한 검사 뒤 아직 유효한 키에만 409 IDEMPOTENCY_MISMATCH다. state=unobserved는 현재 원장 미관찰만 반환한다. 네 상태 모두 view="result"와 state 필수, operation과 나머지 필드는 해당 분기만 반환한다. bound는 operation:CREATE/EDIT, executeBefore:at, canResume:bool. 권한·실행 문맥·시간·부모·해당 R·상태와 고정한 기본값을 확인할 수 있는 데까지만 true다. 입력을 보관하지 않아 원문 일치·준비·파일·서비스 증명까지 보장하지 못한다. applied는 operation과 result:WriteResult={id:ID,number:문자열,revision:R}, closed는 operation과 superseded:bool. executeBefore가 지난 미마감 bound는 canResume=false로만 읽고 마감 후 closed로 전환한다. 실행 마감은 결과 마감과 다르다. replayUntil 이상 또는 RETIRED는 410, 대상이 파기된 거부 표식은 현재 원 M/A·O까지만 보고 내용을 내지 않는다. 다른 소속의 키 존재를 탐색하지 않는다. 실패는 같은 GET만 재시도한다. GET은 T1·T2 실행, 연장, 마감을 하지 않는다. 실행 지문은 원 키·기록된 버전으로 현재 실행 문맥을 계산해 대조한다. EDIT에서는 R 증가 여유와 편집 자격도 필요하다. 검증 기반 장애는 false로 숨기지 않고 503으로 둔다.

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

**GET /api/workspaces/:workspaceId/invoices/:invoiceId** · InvoiceDetailQuery는 view=detail(기본) 또는 preview, [5-19의 result](#invoice-action-result)를 받는다. 다음은 result 외 분기다. 200 InvoiceDetailView={view,document,currentPresentation}. N+J. 직접 URL·목록·연결 탭은 같은 D를 읽는다. Invoices가 현재 문서와 5-18 표시 투영·필요한 5-19 이력을 같은 읽기 시점에서 구성한다. 편집용 detail의 화면이 실제 사용하는 레이아웃만 적용하고 표시 설정 저장 권한은 부여하지 않는다. 편집·전달·시간·입금 제어는 현재 권한과 위 상태표를 모두 적용한다.

| 필드 | 200 형식과 소비 조건 |
| --- | --- |
| document 공통 | 01 ListRow에서 recurring을 제외(kind로 판정)하고 balanceMinor:money, revision:R, kind:single/recurring/subscription, note·taxId:string, companyName·senderName·senderEmail·senderAddress·recipientName·recipientEmail:string, branding:{logo:AssetRef 또는 null}, content, totals. 생성 당시 서식에서 문서가 쓰는 로고만 노출한다. 주소 없음은 빈 문자열이다 |
| detail 추가 | clientId:ID, repeat:null 또는 {interval:1..99 정수,unit:weeks/months,until:day 또는 null}, defaults:{sourceId:ID,sourceRevision:R}, editable:boolean, pendingDelivery:boolean. 기본값 원문은 원본 문서 필드와 중복 반환하지 않는다 |
| totals | subtotalMinor·discountMinor·taxMinor:money. totalMinor는 공통 필드다. 편집 계산 표시는 04와 같은 규격으로 확인하되 서버 결과를 우선한다 |
| content | items:ReadItem[] 순서대로, discount·tax:두 자리 비율 문자열, headerAsset·logoAsset:AssetRef 또는 null, hideLogo:bool, attachments:AssetRef[] 표시 순서. [AssetRef](ASSET_API.md#consumers)는 assetId·refId:ID, displayName:문자열 또는 null, mediaType:허용 MIME, sizeBytes:양의 정수. 첨부는 이름 필수. preview와 비편집 표시에서 숨긴 로고·가려진 회사 로고는 null. 편집에는 유지·대체할 저장본이 필요하다 |
| ReadItem | id:영속 ID, name·description·price:string, quantity:string 또는 아래 예외의 null, unit:fixed/hour/day/item, amountMinor:money, time:null 또는 {count:양의 정수,from:day,to:day,seconds:십진 문자열,entries:TimeLine[] 또는 PreviewTimeLine[] 또는 null}. 시간은 기간 최솟날~최댓날·표시 수량 세 자리(초 합이 안전 정수 초과일 때만 quantity=null, time.seconds로 표시), price 두 자리, amountMinor는 원래 금액 합. 일반은 time=null. detail에서 editable=true일 때만 service:null 또는 {id:ID,revision:R,currency:USD} 추가, 증표 없음 |
| TimeLine | id:시간 ID, day, taskName:문자열 또는 null, seconds, rateMinor:0..999999999 정수, amountMinor:money. detail의 editable=true일 때만 재선택용 TimeLine[]을 반환한다. preview에서 timesheet=true이면 PreviewTimeLine[]을 반환한다. 이 행은 TimeLine에서 id를 빼고 position:1부터의 그룹 내 순번과 note:문자열 또는 null을 더한 형태다. InvoiceTimeSnapshot.position 오름차순이며 항목 순서와 함께 고정한다. 두 경우 외 entries=null. 데이터 속성 표기를 위해 taskId·memberId·계정 정보를 내보내지 않는다. 현재 작업명이나 대체 링크를 만들지 않는다 |
| detail의 O 전용 | deliveries:{id:ID,mode:send/schedule,createdAt:at,scheduledAt·cancelledAt:at 또는 null,recipients:{email:string}[],state:pending/scheduled/processing/received/sent/cancelled/failed/unknown}[], receipts:{id:ID,method:bank/cash/check/other,paidDate:day,amountMinor:money,memo:string,notify:bool}[]. 전달은 sourceRevision, 수납은 resultRevision 오름차순이다. 두 값 모두 해당 D 안에서 유일하며 정렬에만 쓴다. 같은 밀리초의 기록·과거 입금일·무작위 ID로 업무 순서를 바꾸지 않는다. 예약의 scheduledAt만 필수이며 즉시는 null, 실제 취소 때만 cancelledAt을 넣는다. recipients는 선택 순서, memo는 저장값, notify는 의도이며 발송 성공을 뜻하지 않는다. 이력 없음은 [], 권한 없는 투영은 키 없음. paidDate·memo는 목 day·note에 대응한다. 결과 상태·시각 대응은 [5-19 상태별 제어](#invoice-actions)를 적용한다. 메시지·공급자 원문·전체 전달 사본 제외 |
| currentPresentation | [5-18 CurrentPresentation](#presentation-effects)(W,주체,view,context). detail은 {id:ID,revision:R,layout:Studio/Foundation/Classic}. preview는 여기에 paymentLayout:Side-By-Side/Single-Column, timesheet·lockAttachments·projectName·hideUnits·preciseRate·otherPayment 각 bool 필수. 미사용 키는 생략한다. 표시 R은 문서 R과 독립이고 원시 금액·사본은 불변이다 |

- 청구서에 표시할 이름·연락처·금액은 InvoiceDocumentHeading과 본문에서 필요하다. 비Owner에게는 담당자 목록·이력·원본 시간 메모·편집 증표를 주지 않는다. 시간표의 원본 메모는 O에만 허용하고 N 일반은 note=null로 제한한다. 실제 비Owner 표시 범위는 Q-003·004 검증 대상이다. 권한·활성 연결·합계·이력이 깨졌으면 부분 정상 응답 대신 실패한다. 표본의 목록 전용 행은 읽기 제한 안내로 남기고 live에서 가짜 상세로 만들지 않는다. detail에서 이력 필드가 없는 경우 해당 제어와 이력 영역을 렌더하지 않는다. 목처럼 .length를 바로 읽거나 0건으로 안내하지 않는다. 5-19 적용 시에도 전달 상태는 state로 구별하고 mode나 cancelledAt만으로 성공을 만들지 않는다. pendingDelivery는 미해소 전달(결과 불명 포함)의 변경 차단 신호다. 금액·시간표를 포함한 표시 범위가 확인되지 않은 역할에는 해당 투영을 열지 않는다. preview는 모든 역할에서 원본 시간 ID를 생략한다. [invoice-preview-panels.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-preview-panels.tsx>)의 시간표는 저장 사본의 일자·당시 작업명·시분초(projectDuration)·시급·금액과 허용된 메모만 표시한다. [invoice-customer-preview.test.tsx](<../../../../FE/user-web/src/app/router/invoice-customer-preview.test.tsx>)의 언어 변경 전후 행 유지 조건은 live에서 D·문서 R·항목 id·position 조합을 key로 충족한다. 원본 식별자가 담긴 data 속성 대신 사본의 순번과 행 동일성을 검사한다. 이 표시는 원본 링크나 04·06 재선택 자격을 제공하지 않는다.
- 편집 중 preview는 저장본으로 이동할지 먼저 확인한다. 계속 편집은 입력 유지, 이동 확정은 미저장 초안을 반영하지 않는다. 전환 중 미확정 저장은 먼저 결과를 구분한다. preview의 pdf는 읽기 표현, share는 로그인과 재인가가 필요한 내부 경로, timesheet는 저장 시간표다. 표시 비활성·0건·읽기 실패를 나눈다. 첨부 잠금 안내는 결제·파일 공개 권한을 만들지 않는다. /invoice-generator와 분리한다. UI 번역과 사용자 입력을 분리해 이스케이프한 텍스트·보존 개행으로 렌더하고 HTML 삽입을 금지한다. InvoiceSharePanel은 현재 search와 hash를 이어 붙인다. live 복사 주소는 승인된 동일 origin의 `/app/invoices/{D}?view=preview`만 새로 만든다. q·panel·출발지·외부 인수·자격은 복사하지 않는다. 클립보드 실패는 복사 완료로 표시하지 않는다. preciseRate는 단가 소수 셋째 자리에 0을 보이는 설정이며 계산 단위를 바꾸지 않는다.
- 편집·미리보기 및 목록 배너의 카드 표시용 13은 연결 여부·활성 표시만 필요하다. 공급자 시도 비밀을 반환하지 않는다. 07은 설정 화면에서 직접 읽는다. 여기서 07을 다시 호출해 서로 다른 시점의 문서와 합치지 않는다. 02 실패 시 문서 재시도, 13 실패는 미연결로 판정하지 않는다. 404는 목록/허용 원 화면 복귀, 새 문서 자동 생성 없음. 구독형 수동 입금 거절 창도 13의 표시값으로 카드 미활성 안내와 수동 불가 안내만 나눈다. 카드가 활성이어도 수동 기록은 불가다. 발송 시점의 카드 판정은 10에서 내부 port로 다시 받는다. 관리용 13과 표시용 13은 서로 다른 query key와 응답 검증을 쓴다. 최소 표시의 연결 여부와 카드 활성은 별개이며 연결 없음·연결 후 off·on·읽기 실패를 나눈다. 최소 조회로 관리 cache나 활성 시도 문맥을 초기화하지 않는다.

**200 예**. 03 직후 detail과 04 후 preview다.

```json
{"view":"detail","document":{"id":"10000000-0000-4000-8000-000000000001","number":"1001","clientId":"10000000-0000-4000-8000-000000000003","projectId":"10000000-0000-4000-8000-000000000002","clientName":"North","projectName":"Atlas","status":"Drafted","kind":"single","repeat":null,"issued":"2026-12-27","due":"2027-01-26","currency":"USD","totalMinor":0,"paidMinor":0,"balanceMinor":0,"revision":0,"editable":true,"pendingDelivery":false,"note":"","taxId":"","companyName":"Studio","senderName":"Lee","senderEmail":"lee@example.test","senderAddress":"","recipientName":"Kim","recipientEmail":"kim@example.test","branding":{"logo":null},"defaults":{"sourceId":"10000000-0000-4000-8000-000000000004","sourceRevision":2},"content":{"items":[],"discount":"0.00","tax":"0.00","headerAsset":null,"logoAsset":null,"hideLogo":false,"attachments":[]},"totals":{"subtotalMinor":0,"discountMinor":0,"taxMinor":0},"deliveries":[],"receipts":[]},"currentPresentation":{"id":"10000000-0000-4000-8000-000000000012","revision":3,"layout":"Studio"}}
```
```json
{"view":"preview","document":{"id":"10000000-0000-4000-8000-000000000001","number":"1001","projectId":"10000000-0000-4000-8000-000000000002","clientName":"North","projectName":"Atlas","status":"Drafted","kind":"single","issued":"2026-12-27","due":"2027-01-26","currency":"USD","totalMinor":4347,"paidMinor":0,"balanceMinor":4347,"revision":1,"note":"","taxId":"","companyName":"Studio","senderName":"Lee","senderEmail":"lee@example.test","senderAddress":"","recipientName":"Kim","recipientEmail":"kim@example.test","branding":{"logo":null},"content":{"items":[{"id":"10000000-0000-4000-8000-000000000005","name":"Design","description":"","quantity":"1.25","price":"19.99","unit":"item","amountMinor":2499,"time":null},{"id":"10000000-0000-4000-8000-000000000008","name":"Project Hours Worked","description":"","quantity":"1.002","price":"20.00","unit":"hour","amountMinor":2004,"time":{"count":2,"from":"2026-12-25","to":"2026-12-26","seconds":"3607","entries":null}}],"discount":"10.00","tax":"7.25","headerAsset":null,"logoAsset":null,"hideLogo":false,"attachments":[]},"totals":{"subtotalMinor":4503,"discountMinor":450,"taxMinor":294}},"currentPresentation":{"id":"10000000-0000-4000-8000-000000000012","revision":3,"layout":"Studio","paymentLayout":"Side-By-Side","timesheet":false,"lockAttachments":false,"projectName":true,"hideUnits":false,"preciseRate":false,"otherPayment":false}}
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
2. 취소·닫기·Escape·이탈은 제출 전 로컬 폐기다. 어떤 입력도 임시 청구서·고객·프로젝트를 만들지 않는다. 명시 제출 T1에 최초 유효 입력과 [그때의 InvoiceDefaults](../DB-SCHEMA/INVOICE_SETTINGS.md#capture)를 결합한다. 창을 연 뒤 기한 설정이 달라져도 확인한 dueDate가 우선이다. taxId·note는 기본값에서 복사하고 tax는 원래 세율 또는 0이다. 같은 의도 재시도는 고정한 sourceId·sourceRevision·기본값을 쓴다. T1까지 기본값이 바뀌면 최신 기본값을 복사하되 명시한 두 날짜를 재계산하지 않는다. T1 이후에는 그 결합이 끝날 때까지 사본을 고정한다. 입력을 고쳐 명시 대체하면 새 T1이 새 기본값을 읽는다.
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

## 공유 정본의 작성 범위

01~06은 5-17, 07~09는 5-18, [10~12 및 02 결과](#invoice-actions)는 5-19 상세 draft다. [13~16 온라인 수납 연결](#payment-wire)은 5-20 상세 draft다.

<a id="invoice-settings-wire"></a>
## 5-18 · 청구 기본값과 공간 표시 설정

2026-12-27 KST · draft · [5-18 배정](../../DETAILED_DESIGN_PLAN.md#unit-5-18) · [D14](../DB-SCHEMA/INVOICE_SETTINGS.md) · [점검](../../EXECUTION_PLAN.md#stage5-18-draft-20261227) · [별도 검토](../../EXECUTION_PLAN.md#stage5-18-review-20261227). 07~09 신규 계약에 [C01~14](COMMON.md#stage5-compatibility)와 다음 공통 규칙을 각각 적용한다. 앞 01~06의 문서·준비 키, 뒤에 오는 10~12 상세 및 13~16 상세와 구분한다.

### 공통 입력·인가·오류

- User Web → Invoices controller → Query/Command application → 순수 검증·접근 port·D14 repository. 경로 W=workspaceId 필수. ID는 하이픈 소문자 UUID, R은 JSON 정수 0..2147483647. 현행 App Authorization: Bearer, X-Workspace-Membership(현재 M UUID), X-Membership-Revision(정수 십진 R) 필수, X-Request-Id 선택·응답 반환. 08·09에만 Idempotency-Key(UUID v4), 07 result에만 X-Invoice-Settings-Result(원 UUID v4) 각 하나 필수. 타 명령 헤더 혼용 금지. 쿠키 인증·설정·파일 없음. GET은 body 없음, PUT은 query 없이 application/json 객체 하나. 응답 JSON, Cache-Control: no-store. 사용자·W별 프록시 캐시/공유 병합 금지. 승인 origin의 preflight에 GET·PUT과 해당 요청 헤더들을 허용하고 응답 X-Request-Id를 노출한다. 쿠키 자격을 받지 않아 설정 cookie·CSRF 토큰 교환은 없다. C03의 허용 Origin·credentials 정책을 지키고 Origin만으로 인증하지 않는다. C09의 requestId 길이 1~128 확인과 없거나 부적합할 때 서버 UUID 발급을 적용한다. 헤더를 읽지 못해도 성공을 취소하거나 재전송하지 않는다. 인증·헤더 전달·마스킹은 live 전 확인한다.
- 닫힌 DTO. 명시한 키 전부 필수, null은 열거한 곳만. 별도 언급 외 빈 문자열·공백·배열·객체·추가/중복 키·단일 query/헤더 반복·타입 변환·잘못된 UTF-8·NUL·고립 surrogate 거절. JSON 정수는 0 또는 0이 아닌 숫자로 시작하는 양의 십진 정수 토큰으로 제한한다. 부호·지수·소수·문자열 변환 없음. 수신 한도 안에서 middleware의 원시 파서가 중복과 수치 토큰을 객체화 전 검사한다. 헤더 중복은 정규화·병합 전 확인한다. 구 규격을 지원할 때는 인가 후 원 키로 버전을 식별하고 해당 DTO를 검증한다. 현재판 whitelist로 옛 필드를 먼저 버리지 않는다. 인증 Guard·현재 접근 resolver 단계에서 검증 전 body를 믿지 않는다. path ParseUUIDPipe 및 정규 표기 확인, 비어야 하는 부분 EmptyRequestPipe, DTO ValidationPipe(transform·whitelist·forbidNonWhitelisted, 암묵적 변환 차단), 업무 조합 검사와 명시적 응답 mapper 순이다.
- [5-4](../DB-SCHEMA/WORKSPACE_TEAM.md#access)의 N은 활성 계정·현재 기기/세션·현재 W·유효한 비초대 소속, O는 그 공간 Owner, J는 지정 프로젝트 허용이다. M의 계정·W·접근 판본과 유일한 사람 A 확인. 미가입·대기·만료·회수·정지, 초대 Partner/Collaborator는 프로젝트 열람 가능 여부와 무관하게 차단한다. 플랫폼 ADMIN·메뉴·목 role만으로 대체 불가. 다른 W의 ID, 계정이 같은 다른 M의 결과도 가져오지 않는다.

| 요청 DTO·위치 | 필수와 분기 | 성공 DTO·서버 결정값 |
| --- | --- | --- |
| InvoiceSettingsRequest · 07 path W, query view | W:ID와 defaults/presentation/result 중 하나. result만 원 키 헤더, 나머지에는 금지 | InvoiceSettingsResponse는 아래 view별 세 형태 중 하나. readOnly는 현재 인가, 적용 R은 원 결과에서 결정 |
| InvoiceDefaultsRequest · 08 path W, body | W:ID, id:ID, expectedRevision:R, 08의 여섯 필드 전부, 제출 헤더. 설정이 없는 상태에서 새 id를 정해 보낼 수 없음 | InvoiceDefaultsResponse · 200, kind="defaults", id:ID, revision:1..2147483647 |
| InvoicePresentationRequest · 09 path W, body | W:ID, id:ID, expectedRevision:R, 09의 변경 가능한 9개 필드와 제출 헤더. timesheet 금지 | InvoicePresentationResponse · 200, kind="presentation", id:ID, revision:1..2147483647 |
| 공통 header·cookie | 위 bearer와 M·소속 R 필수. 각 분기 지정 헤더와 추적값 외 별도 업무 입력 없음. 인증용 쿠키 입력 없음 | 공통 응답 헤더만 적용. Set-Cookie 없음. 응답 전용 필드는 요청에 금지 |

| 진입·권한 | 조건과 반환 한계 |
| --- | --- |
| 청구 메뉴·07 두 값 조회·표본 | N. [G55 권한·저장](../../../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G55.md)의 member 읽기·owner 쓰기, invoice-store.test의 member 조회/거절, INV-005의 두 양식 확인을 함께 적용한다. 명시적 기본값 탭에만 taxId·note·두 비율·일수·수수료 전체가 필요하다. 비초대 일반 소속은 신규 문서에 쓰일 식별 문구·노트와 기한·비율·부담 주체를 확인하는 읽기 전용 사용자다. 해당 N 매핑을 입증하지 못하면 403이며 disabled·메뉴 노출로 허용하지 않는다. 프로젝트 전용·목록·표현만 필요한 소비자에게 공급하지 않는다. 추가 역할 매핑 미확정은 차단(Q-003) |
| 08·09 및 07 result | N+O. 설정은 W 공통으로 P/J 입력 없음. result는 그 W·M·A의 원 키로만 가능. 현재 Owner라도 다른 제출자 결과는 조회 불가 |
| 01 create-context / 03 / 02 | 각각 N+O의 초기 일수, N+O+J의 T1 사본, N+J의 현재 표현. 02 안에 07 응답 전체·기본값 원문을 끼워 넣지 않는다. 항목 편집은 별도 04 조건 |

| 적용 분기 | status / error · FE 처리 |
| --- | --- |
| 전부 | 400 VALIDATION_FAILED/INVALID_RELATION은 허용 field로 안내. 401 AUTH_REQUIRED/SESSION_EXPIRED, 403 FORBIDDEN, 404 NOT_FOUND(다른 W·대상 은닉)는 재인증/허용 화면 복귀와 캐시 제거. 같은 활성 소속의 낡은 R은 409 REVISION_CONFLICT로 거절하고 NAV-01로 접근 재확인하고 자동 재제출하지 않는다 |
| 전부 | 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE는 수신 경계. 429 RATE_LIMITED는 대기, 500 INTERNAL_ERROR와 통신 단절은 조회 재시도·변경 결과 우선 확인. 사람 A 누락·복수 등 인가 기반 자체가 손상됐거나 필요한 원본을 일관되게 읽지 못하면 07은 503 READ_FAILED, PUT은 503 WRITE_FAILED. 빈 초기값으로 저장 금지 |
| 08·09 | 409 REVISION_CONFLICT(낡은 R)·STATE_CONFLICT(마감된 제출 또는 실행 문맥 변경)는 원 키 확인 후 최신 조회·비교. 409 IDEMPOTENCY_MISMATCH는 유효한 다른 결합이므로 최초 입력 확인. 확정 전 DB 실패·R 고갈·원본 훼손 503 WRITE_FAILED, commit 불명 503 RESULT_UNKNOWN. 무조건 새 키 발급 금지 |
| 07 result 및 PUT | 의도 잠금 대기 한도 409 OPERATION_PENDING, 확인 기한 종료 410 RESULT_EXPIRED. 07 상태 읽기 실패 503 READ_FAILED, PUT 구 입력 검증 불가 503 WRITE_FAILED. result는 입력을 받지 않아 지문 불일치 409를 내지 않는다. 통신 단절·불명은 동일 결과부터 확인한다. 07의 미준비·일관성 실패와 일반 GET 잠금 실패는 503 READ_FAILED다 |

[C05](COMMON.md#errors)의 statusCode:int, error:code, 선택 field·안전한 message·retryable. 예를 들어 다음 응답은 저장을 다시 시도하기 전에 최신 설정과 비교해야 한다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","field":"expectedRevision","retryable":false}
```

<a id="api-invoice-07"></a>
## API-INVOICE-07 — 청구 기본값·공간 표시 설정 조회

- **연결 요구·관계:** [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005)

**GET /api/workspaces/:workspaceId/invoice-settings** · InvoiceSettingsQuery. query `view` 한 개 필수. 기존 무조건 합본 윤곽에서 목적별 200으로 좁힌다. 생략·그 외 값·설정 ID·다른 query·body는 400. GET 요청 예는 아래 요청선과 공통 헤더로 완결된다. `Body: 없음`. 요청 JSON을 생성하거나 파싱하지 않는다. 단일 설정·제출 결과라 검색·정렬·집계·페이지·빈 목록·204가 모두 없다.

| 호출과 입력 | 200 응답 DTO · 후속 행동 |
| --- | --- |
| defaults · 탭 진입/재진입/Retry | {view:"defaults",readOnly:boolean,defaults:{id:ID,revision:R,아래 08의 여섯 값}}. readOnly=!O. GET 성공으로만 초안 생성 |
| presentation · 설정창 열기/재진입/Retry | {view:"presentation",readOnly:boolean,presentation:{id:ID,revision:R,09 표의 10개 값 전부(timesheet 포함)}}. readOnly=!O. 표본은 해당 초안으로 로컬 구성 |
| result · PUT 응답 유실/확인 | 원 키 헤더로 관찰하는 InvoiceSettingResult. view="result"와 state 필수. unobserved는 두 필드만, 나머지는 kind:"defaults" 또는 "presentation"과 id:ID 필수. applied는 revision:1..2147483647, bound와 closed는 expectedRevision:0..2147483646, bound만 executeBefore:UTC ISO 밀리초(Z, 배타 상한) 추가. 모두 non-null. 원문·지문·현재값 없음 |

[D14 읽기 순서](../DB-SCHEMA/INVOICE_SETTINGS.md#atomic)를 따른다. defaults/presentation은 W마다 조회한 종류가 실제로 한 행이어야 한다. 부재/훼손 시 503, 다른 종류는 별도 요청으로 계속 사용한다. result는 원본 값 실패와 독립이다. state는 unobserved(키 없음)·bound(결합됨)·applied(적용됨)·closed(적용 없이 종료됨) 중 하나다. bound로 원문 보유·실행 가능 여부까지 증명할 수 없어 canResume을 주지 않는다. 마감·만료는 D14의 잠금 후 판정이다. 아래 07~09는 앞의 01~06과 독립된 예다. W는 18000000-0000-4000-8000-000000000004다.

```http
GET /api/workspaces/18000000-0000-4000-8000-000000000004/invoice-settings?view=defaults
```
```json
{"view":"defaults","readOnly":false,"defaults":{"id":"18000000-0000-4000-8000-000000000001","revision":0,"clientPaysFees":false,"lateFee":"0.00","taxRate":"0.00","dueDays":null,"taxId":"","note":""}}
```
```http
GET /api/workspaces/18000000-0000-4000-8000-000000000004/invoice-settings?view=presentation
```
```json
{"view":"presentation","readOnly":false,"presentation":{"id":"18000000-0000-4000-8000-000000000002","revision":0,"layout":"Studio","paymentLayout":"Side-By-Side","timesheet":true,"lockAttachments":false,"partialPayments":false,"tipping":false,"projectName":true,"hideUnits":false,"preciseRate":false,"otherPayment":false}}
```
```http
GET /api/workspaces/18000000-0000-4000-8000-000000000004/invoice-settings?view=result
X-Invoice-Settings-Result: 18000000-0000-4000-8000-000000000008
```
```json
{"view":"result","state":"applied","kind":"defaults","id":"18000000-0000-4000-8000-000000000001","revision":1}
```
```json
{"view":"result","state":"unobserved"}
```

```json
{"view":"result","state":"bound","kind":"defaults","id":"18000000-0000-4000-8000-000000000001","expectedRevision":0,"executeBefore":"2026-12-27T03:10:00.000Z"}
```
```json
{"view":"result","state":"closed","kind":"defaults","id":"18000000-0000-4000-8000-000000000001","expectedRevision":0}
```

네 결과는 같은 제출의 가능한 관측 예다. applied와 closed는 양립하지 않는다. unobserved는 지연된 요청의 commit 가능성을 없애지 않는다. [복구](#settings-lifetime)에서 현재 인가와 원 제출을 비교한다.

<a id="api-invoice-08"></a>
## API-INVOICE-08 — 신규 청구 기본값 저장

- **연결 요구·관계:** [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005)

**PUT /api/workspaces/:workspaceId/invoice-settings/defaults** · SaveInvoiceDefaults. N+O가 Default Values에서 Save Changes를 명시한 경우만 호출. 공통 헤더와 평면 JSON InvoiceDefaultsRequest 전체. 07의 id와 편집 시작 revision을 id:ID·expectedRevision:R로 보낸다. W+R만으로는 원본을 바꾼 뒤 같은 R이 다시 쓰일 수 있다. id는 대상 확인용이며 신규 발급·W·revision·행위자·시각은 서버 소유다.

| 필수 값 | PUT·07 출력 타입과 처리 | 문서 적용 |
| --- | --- | --- |
| clientPaysFees | boolean만. 초기 false | 수수료 부담 선택 사본. 청구액 가산·고객 실징수 없음 |
| lateFee | decimal 문자열 또는 null. 초기 "0.00" | lateFeeBps 또는 null. 연체 자동 부과 없음 |
| taxRate | 같은 형식. 초기 "0.00" | taxBps 또는 null. 개별 문서 세율은 복사 후 편집 가능 |
| dueDays | JSON 정수 0..3650 또는 null. 초기 null | 공란은 30일, 0은 당일. 실제 날짜는 03 입력 |
| taxId, note | 각각 문자열. 초기 "". JS trim 후 UTF-16 100·5000 이하 | 조건 사본 및 최초 편집값으로 복사. 표시 가능한 일반 텍스트 |

- [목 검증](../../../../FE/user-web/src/features/invoices/model/invoice-values.ts)은 숫자 세 필드를 trim 뒤 공란 또는 ASCII 숫자로 검사한다. 비율은 정수부 한 자리 이상, 선택한 점 뒤 한두 자리 필수, 0..100. 기한은 정수부만. " 0007.25 " → "0007.25", "00030" → "00030"도 유효하다. ".", ".5", "1.", "1.000", "100.01", 부호·지수·쉼표·내부 공백·전각 숫자 거절. 04의 수량 소수 네 자리·금액 정수부 아홉 자리 규칙을 섞지 않는다. 목의 invoiceDefaultErrors는 문자열 문법 이후 Number로 상한을 비교하며 긴 0 접두사 자체는 거절하지 않는다. 현재 HTML의 숫자 20, 세금 ID 100, 노트 5000 입력 길이와 검사 함수의 trim 후 길이는 다르다.
- FE validateInvoiceDefaults는 trim한 문자열을 유지한다. live adapter는 빈 숫자를 null, 일수는 정수, 비율은 선행 0 제거·소수 두 자리로 만들어 전송한다. PUT 비율 문자열은 비공란 trim 후 같은 문법과 범위를 적용하며 GET은 정규형 두 자리다. 숫자 공란 문자열을 직접 전송하면 400. 긴 입력은 수신 한도(Q-026) 안에서 선형 검사·선행 0 제거·유효 자릿수와 사전식 상한 확인 후 변환한다. Number/parseFloat·반올림으로 범위나 형식을 판정하지 않는다. 20은 숫자 UI의 maxLength다. 문자열 검증 함수나 PUT 비율의 정수부 상한으로 재사용하지 않는다. dueDays는 전송 전에 0 접두사를 제거해 유효한 정수 토큰으로 보낸다. false는 명시적인 선택 해제다. 누락 또는 null은 400이다.
- 텍스트는 양끝 공백만 제거하고 내부 공백·한글·일본어·결합문자·이모지를 그대로 보존한다. [문자 규칙](../DB-SCHEMA/INVOICE_SETTINGS.md#models)을 적용한다. 단일행 세금 ID의 내부 CR/LF는 화면에서 재편집할 수 없어 400. note 내부 탭·LF·CRLF는 전송값대로 저장·조회한다. textarea DOM의 CRLF→LF 정규화와 구별해 미편집 원문은 보유하고 변경한 필드만 새 입력으로 교체한다. 기타 유효 제어문자를 명령·HTML·메일 헤더·로그에 삽입하지 않는다. trim 후 빈 텍스트는 ""이며 null은 거절한다. 기존 세금 ID에 줄바꿈이 있으면 단일행 DOM에 넣어 손실시키지 말고 원문을 보존한 채 이행을 중단한다. 노트는 사용자 수정 때만 DOM의 LF를 적용한다. 04에서 미수정 노트를 포함한 전체 저장도 같다.

```http
PUT /api/workspaces/18000000-0000-4000-8000-000000000004/invoice-settings/defaults
Idempotency-Key: 18000000-0000-4000-8000-000000000008
```
```json
{"id":"18000000-0000-4000-8000-000000000001","expectedRevision":0,"clientPaysFees":false,"lateFee":null,"taxRate":"7.25","dueDays":0,"taxId":"T-17","note":"확인\nお願いします"}
```
```json
{"kind":"defaults","id":"18000000-0000-4000-8000-000000000001","revision":1}
```

200 InvoiceDefaultsResponse={kind:"defaults",id:ID,revision:양의 R}. D14의 08 행 변경과 결과를 함께 확정한다. 제출 전 취소·입력 검증 실패는 미변경, 성공은 탭에 머물며 원본 새로 읽기, 다른 탭의 생성창 날짜는 바꾸지 않는다. [경합·실패](#settings-lifetime) 적용.

<a id="defaults-values"></a>
### 입력·사본·계산 검산

아래 DB 값은 현재 원본, 사본 열은 T1 capturedDefaults와 T2 Invoice.defaults 양쪽이다. 두 단계 모두 같은 sourceId·sourceRevision을 가진다. 조회와 재편집은 숫자 null만 공란으로 되돌린다. 표의 따옴표는 문자열 구분이다.

| FE 원입력 → 목 검증 후 | PUT → DB | GET → 재편집 | 두 사본 → 초기 문서 → 고객형 미리보기 |
| --- | --- | --- | --- |
| lateFee "" 또는 공백 → "" | null → NULL | null → "" | null → 미적용 → 별도 부과 없음 |
| lateFee "0"/"0.0"/"0.00" → 각각 유지 | "0.00" → 0 | "0.00" → "0.00" | 0 → 0% 조건 → 별도 부과 없음 |
| lateFee "0.01" → "0.01" | "0.01" → 1 | "0.01" → "0.01" | 1 → 0.01% 조건 → 별도 부과 없음 |
| taxRate "" → "" | null → NULL | null → "" | null → 0bp → 세액 0이면 세금 행 없음 |
| taxRate "0" → "0" | "0.00" → 0 | "0.00" → "0.00" | 0 → 0bp → 세금 행 없음 |
| taxRate " 007.25 " → "007.25" | "7.25" → 725 | "7.25" → "7.25" | 725 → 7.25% → 양의 세액과 비율 표시 |
| dueDays "" → "" | null → NULL | null → "" | 30 → 기본 +30일 → 저장한 날짜 |
| dueDays "0"/"30"/"3650" → 각각 유지 | 0/30/3650 → 같은 정수 | 같은 정수 → "0"/"30"/"3650" | 해당 일수 → 기본 +0/+30/+3650일 → 저장한 날짜 |
| taxId·note ""/공백 → "" | "" → 빈 text | "" → "" | "" → "" → 빈 항목 생략 |
| clientPaysFees false → false | false → false | false → false | false → 선택 해제 → 추가 금액 없음 |

1. 정수부×100+두 자리로 오른쪽을 0으로 채운 소수부가 bp다. 0.01·7.25·99.99·100%는 1·725·9999·10000bp. 10000cent 과세 기준이면 세액도 차례로 1·725·9999·10000cent다. 설정 Int/integer로 충분하다. 설정 저장에 Decimal이나 BigInt는 필요 없다.
2. [D09](../DB-SCHEMA/INVOICE.md)의 금액은 USD cent, 회사·개인 설정 통화와 독립. 정수 half-up H(n)=floor((n+5000)/10000). 일반 항목마다 H(수량 1만분 단위×단가 cent), 시간은 각 기록의 이미 확정한 금액 합. 예를 들어 1.25×19.99 → 2499cent, 시간당 2000cent의 7초·3600초 → 4+2000. 소계 4503, 10% 할인 H(4503000)=450, 과세 기준 4053, 세금 H(2938425)=294, 총액 4347cent. 100% 할인 때 과세 기준·세금·총액 모두 0.
3. 항목·소계·할인·세금·총액 각각 99999999999cent 이하. 상한에서 세율 0이면 허용, 0.01%면 세금 10000000으로 초과, 50000000000에 100%면 100000000000으로 초과한다. 08은 비율만 검사하고 04 등 실제 문서 저장에서 초과를 거절한다. 수량×단가 중간값은 bigint를 넘을 수 있어 PostgreSQL numeric 정수와 div, Prisma BigInt/정확한 Decimal 매핑·JS BigInt 사용. Number 안전 범위만으로 /100 표시를 보증하지 않는다. 정수 몫·나머지로 자릿수를 붙인다. 표시 3자리는 가격 입력 정밀도를 늘리지 않는다. 03은 빈 내용·합계 0으로 시작한다. 04에서 합계 초과 시 400 VALIDATION_FAILED, 문서·문서 판본 불변, 항목·할인·세율 초안을 보존해 바로잡는다.
4. invoiceDue는 유효 날짜의 UTC 자정에 days×86400000을 더해 ISO 날짜를 재검사한다. 2026-12-27 기준 0/30/3650일은 2026-12-27, 2027-01-26, 2036-12-24. 2024-02-28+1은 윤일, 2025-02-28+1은 3월 1일. 1900-02-29는 존재하지 않으며 9998-12-31+1은 9999-01-01, 9998년 어느 날이든 +3650일은 다섯 자리 연도로 지원 밖이다(1월 1일이면 10007년 12월 30일, 12월 31일이면 10008년 12월 28일). 정상 설정이라도 계산이 실패하면 잘라내거나 감싸지 않고 생성창에서 고객·발행일 등은 유지하고 기한 입력에 오류를 연결한다. 01은 일수 자체를 반환한다. 03은 기한 오류 400에서 문서를 만들지 않는다. UTC 오늘은 01 초기화 기준, 날짜 자체는 1900~9998 달력일이다. 발행일을 변경해도 사용자가 본 기한은 자동 재산출하지 않고 03에서 기한≥발행일을 검사한다. 자정·월말·DST·시간대 변경으로 저장일을 옮기지 않는다.

<a id="api-invoice-09"></a>
## API-INVOICE-09 — 공간 청구 표시 설정 저장

- **연결 요구·관계:** [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005)

**PUT /api/workspaces/:workspaceId/invoice-settings/presentation** · SaveInvoicePresentation. N+O의 설정창 명시 저장. 원본 id:ID·expectedRevision:R과 아래 두 enum 문자열·timesheet 외 일곱 boolean을 모두 평면 JSON으로 제출한다. 편집 가능한 아홉 값만 전체 교체한다. 07의 동명 필드와 타입이 같다. 전체 설정을 얻지 못한 화면은 PUT을 호출하지 않는다. 두 설정의 독립된 전체 PUT은 한쪽의 누락으로 다른 쪽을 초기화하지 않는다.

- [validateInvoicePresentation](../../../../FE/user-web/src/features/invoices/model/invoice-values.ts)의 Object.entries는 존재하는 추가 boolean과 누락 boolean을 걸러내지 못한다. live 입력·응답 adapter와 서버는 정확한 키 집합을 비교한다. 누락, 추가 boolean, null, "true", 0/1, enum 대소문자·공백·하이픈 오류는 400. timesheet는 서버 보존값이다. 같은 값이어도 09에 보내면 추가 필드로 400이다. 기존 false·true는 모두 UPDATE 대상과 입력 지문에서 제외해 유지한다. 읽기 전용 값의 echo와 별도 충돌 검사를 두지 않는다. 비활성 select의 "link"는 필드가 아니다.
- 별도 결제·파일 조회 성공이나 특정 청구서 존재는 선행 조건이 아니다. 성공하면 해당 W의 표시 원본만 +1, 설정창 닫기·현재 표현 갱신. 같은 값·닫기·실패·재전송도 [공통 처리](#settings-lifetime)를 따른다.

```http
PUT /api/workspaces/18000000-0000-4000-8000-000000000004/invoice-settings/presentation
Idempotency-Key: 18000000-0000-4000-8000-000000000009
```
```json
{"id":"18000000-0000-4000-8000-000000000002","expectedRevision":0,"layout":"Foundation","paymentLayout":"Single-Column","lockAttachments":true,"partialPayments":false,"tipping":true,"projectName":false,"hideUnits":true,"preciseRate":true,"otherPayment":true}
```
```json
{"kind":"presentation","id":"18000000-0000-4000-8000-000000000002","revision":1}
```

200 InvoicePresentationResponse={kind:"presentation",id:ID,revision:양의 R}. 최초 결과와 재생 DTO 동일. 결과에 당시 원문 또는 다른 사용자의 최신 변경값을 담지 않는다.

<a id="presentation-effects"></a>
### 표시 효과와 기존 문서

[설정창](../../../../FE/user-web/src/features/invoices/components/invoice-settings.tsx) · [설정 표본](../../../../FE/user-web/src/features/invoices/components/invoice-preview.tsx) · [저장본 표시](../../../../FE/user-web/src/features/invoices/components/invoice-document-readonly.tsx) · [고객형](../../../../FE/user-web/src/features/invoices/components/invoice-customer-preview.tsx) · [패널](../../../../FE/user-web/src/features/invoices/components/invoice-preview-panels.tsx). 초기값은 R0 목 기준·[운영 후보](../DB-SCHEMA/INVOICE_SETTINGS.md#initialization). 두 레이아웃과 일곱 체크박스는 편집 가능한 O가 대기 중이 아닐 때만 변경한다. bool은 DB 동명 boolean이며 false도 필수다.

| API 키·화면 의미 | 초기·허용값 → DB | 창 안 표본의 로컬 반응 | 상세·고객형·실제 효과 |
| --- | --- | --- | --- |
| layout · 청구서 레이아웃 | Studio / Foundation / Classic, 첫 값 기본 → 동명 enum | class 변경, Foundation 헤더 분기 | 편집기도 layout 사용. 읽기 문서 data-layout 반영. 회사 브랜드 갱신 없음 |
| paymentLayout · 결제 영역 배치 | Side-By-Side 기본 / Single-Column → SIDE_BY_SIDE / SINGLE_COLUMN | 표본 변화 없음 | 고객형 data-payment-layout에 사용. 청구 항목·결제 수단 변경 없음 |
| timesheet · 시간 기록 링크 | true, 기존 bool 유지 | 시간 기록 표시 선택기 비활성, 표본 변화 없음 | 허용 시간 내역이 있을 때 고객형 링크·읽기 범위 표시. 원본 시간 권한 없음 |
| lockAttachments · 입금 후 첨부 파일 공개 | false, bool | 켜면 안내 | 이름 표시는 유지. 첨부가 있고 paidMinor<totalMinor일 때 안내. 실제 접근 제어 없음 |
| partialPayments · 일부 금액 결제 허용 | false, bool | 선택 상태만 | 저장만 지원. 기존 비구독 수동 일부 입금 가능 여부를 바꾸지 않음 |
| tipping · 결제 후 팁 허용 | false, bool | 선택 상태만 | 저장만 지원. 팁 징수·잔액·장부 변경 없음 |
| projectName · 프로젝트 이름 표시 | true, bool | Demo Project 제목 | 저장 당시 프로젝트 별도 제목만 제어. 시간표 안의 이름·원문을 지우지 않음 |
| hideUnits · 항목 단위 숨기기 | false, bool | 수량 열 숨김 | 읽기 수량 및 fixed 이외 단위 접미사 숨김. 편집값·시간표 초·단가 유지 |
| preciseRate · 단가 소수 셋째 자리 | false, bool | 단가 최소 3/2자리 | 실제 읽기 항목 단가 3/2자리. 19.99 → 19.990, 합계·시간표 원시 요율 불변 |
| otherPayment · 기타 지급 방식 표시 | false, bool | 표본 변화 없음 | 고객형 추가 안내. 13의 카드 활성 판정·외부 연결·수납 수단 신설 없음 |

- 설정창은 문서가 0건이어도 정적 Joe Studio·1002·2024-02-07·100000cent($1,000.00) 등 표본과 초안만 사용한다. 새 레이아웃을 보고 닫으면 미확정 변경을 폐기한다. 실제 상세·내부 고객형은 [02](#api-invoice-02)의 저장본 및 currentPresentation을 사용한다. 미저장 항목·설정·임시 파일을 실제 고객형에 섞지 않는다. 고객·회사·프로젝트 당시 이름, 번호·날짜·항목·노트·세금 ID·할인 후 세금·금액·입금/잔액은 문서값이다. 사용자 문자열은 escape한 일반 텍스트와 개행으로 렌더한다.
- 02 detail은 표시 id·revision·layout만 필요하다. preview는 결제 배치·기타 안내와 읽기 문서·PDF·시간표용 여섯 boolean(기타 안내 포함)을 [02 표](#api-invoice-02)대로 받는다. partialPayments·tipping은 현재 소비처가 07 설정창뿐이므로 02에서 생략한다. live adapter는 각 화면에 맞게 타입을 좁히고 빠진 키를 false로 합성하거나 07 응답을 합치지 않는다. 04 저장 실패로 남은 초안은 표시 변경과 분리한다.
- timesheet=false면 preview 시간 항목 entries=null, true면 저장 사본만 표시한다. 전체 시간 항목 없음의 빈 집합과 비공개 null은 다르다. 상세 편집 자격의 재선택용 entries는 02 별도 규칙이다. 숨겨도 항목 금액 보존, 시간표 링크·행·기간·건수를 null에서 합성하지 않는다. PDF 패널은 읽기 전용 표현, share는 인증이 필요한 동일 D의 허용 경로만 복사한다. 목 URL 전체 복사와 달리 q·임의 query·인증값·hash를 공유하지 않는다. 외부 공개·실제 PDF 생성/다운로드·공개 청구 생성기 연결은 없다. 목은 직접 시간표 패널에서 비활성 안내 전에도 프로젝트 문구를 구성한다. live는 비활성·0건을 먼저 검사해 해당 안내 후 같은 preview로 복귀한다. projectName=false는 별도 문서 제목만 숨기며 허용된 시간표 안의 프로젝트 표시는 유지한다. 둘 다 인가 수단은 아니다. 고객형 진입 전 dirty 편집은 기존 확인을 거쳐 폐기/머물기를 구분하고, 진입 취소 시 입력을 유지한다. 패널 닫기는 같은 문서·허용 쿼리·hash와 호출 초점을 복원한다. 편집 복귀와 고객·프로젝트 복귀는 검증된 출발 경로로 한정한다.
- V517-24·25 기준 시간 항목은 (seconds/3600).toFixed(3), 프로젝트 시간 탭은 Intl 소수 2자리. 27초는 이진값의 0.007 / 0.01(정확한 유리수 half-up 0.008과 구분), 54초는 0.015 / 0.02(동일 이진값의 toFixed(2)는 0.01), 3607초는 1.002 / 1.00이다. 큰 합산 초가 Number 안전 정수를 넘으면 quantityDisplay=null과 원시 초 십진 문자열로 대체한다. 시간표는 당시 작업명·날짜·시분초·요율·금액과 허용 메모, 비Owner note=null. D·문서 R·항목 id·PreviewTimeLine.position으로 언어 전환 전후 같은 행을 유지한다. 원본 시간·작업·팀원 ID를 보내지 않는다.
- 헤더·문서 전용 로고·hideLogo·생성 브랜드 fallback과 첨부는 D09·[5-5](../DB-SCHEMA/ASSET.md) 소유. 표시 옵션이 꺼지거나 미납 안내가 있어도 AssetLink를 종료하거나 파일 권한을 부여/회수하지 않는다. 04의 assetId, 전달 대상 refId, 02의 허용 참조와 ASSET-02의 실제 바이트 인가를 분리한다. 최신 접근·활성 부모 확인, 변경 시 요청 중단·Object URL 해제·캐시 제거. 표시만으로 비밀 파일을 보호하지 않는다. 현재 ACTIVE와 별도 전달 사본을 각각 인가한다. RETAINED는 보존 근거이고 RELEASED는 종료된 참조다. 어느 쪽도 현재 읽기 권한으로 쓸 수 없다. 정리와 실제 읽기가 겹치면 5-5의 객체·참조 재검사와 읽기 보호 절차를 따르며 09는 그 잠금에 참여하지 않는다.

| 현재 D | 본문 04·시간 준비 | 공간의 08·09 / 02 현재 표현 | 협력 제한 |
| --- | --- | --- | --- |
| 미입금 Drafted | N+O+J 가능 | N+O / N+J | 미결 전달 없을 때 |
| 일부 입금 Drafted | 불가 | 동일 | 재전달 금지 |
| Scheduled | 불가 | 동일 | 이전 예약 사본 유지. 취소 후 D 상태 재조회 |
| 미입금 Sent | 불가 | 동일 | 새 전달은 별도 검증 |
| 일부 입금 Sent | 불가 | 동일 | 표시 설정으로 수납액 불변. 잔액 내 추가 입금 가능·재전달 금지 |
| Paid | 불가 | 동일 | 추가 수납·재전달 금지 |
| 진행 중 전달 | 충돌 변경 보류 | 동일 | 진행 상태 구분, 당시 사본 보존 |
| 전달 결과 불명 | 충돌 변경 보류 | 동일 | 외부 확인 전 새 실행 없음 |

- 표시 변경과 02가 겹치면 한 시점의 D·표현 조합만 응답한다. 변경 신호·복귀 시 두 판본을 비교해 새로 읽는다. 04·입금은 표현을 조건으로 삼지 않는다. D와 표현이 둘 다 바뀌면 새 02를 받고 이전 편집 초안과 대조한다. 이전 D로 강제 저장하지 않는다.
- 5-19에 인계한 조건은 저장본 판본·선택한 파일·시간 사본과 사용 표현의 동일 시점 확인이다. 목 invoice-delivery-adapter의 snapshot은 revision·issued·due·totalMinor·note·content만 복제한다. 전달창에 표시 판본 확인 절차가 없다. 따라서 표시값 동결은 다음 조건부 협력안이다. 실제 전달물에 공간 표현을 사용하면 02 preview에서 실제 확인한 동일 D·문서 R과 표시 id·R을 전달 입력에 포함하고 접수 T에서 표시 공유 → D 배타 → 시간·파일 순으로 재검사한다. detail의 layout만 보거나 확인값이 없으면 값을 추측하지 않고 확인 단계부터 다시 거친다. 선행 09로 R이 변했으면 재확인, 접수가 먼저면 해당 표현 사본과 전달 의도를 함께 확정한다. 이 경우 예약도 접수 때 고정하고 실행 때 최신 설정으로 교체하지 않는다. 이미 보낸 표현을 현재 02에서 복원하지 않는다. 표현 자체가 외부로 나가는지·실제 렌더링 범위·공급자 결과는 [5-19 조건부 계약](#invoice-actions)과 Q-027의 확정 차단 대상이다. 사용하지 않으면 표시 판본으로 전달을 막지 않는다. 예약 취소·입금·파일 읽기는 표시 잠금과 무관하고 09는 기존 전달·예약·입금 결과를 변경하지 않는다.
- 13의 최소 표시·연결 오류 Retry는 5-20 소유다. 구독형 수동 입금 제한, 5-25 장부 수입과 고객·프로젝트 잔액, 5-29 검색/대시보드 집계에 새 결제 효과나 07 직접 조회를 만들지 않는다. 이미 준비한 장부 CSV·수납별 기록을 설정 변경으로 재생성하지 않는다.

<a id="settings-lifetime"></a>
### 07~09 공통 확정·복구와 화면 수명

1. [InvoiceWorkspace](../../../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx)는 /app/invoices 진입 때 useInvoices의 목 합본과 별도 결제 연결을 사용한다. live 목록은 01, 카드 표시는 13. tab=defaults일 때만 07 defaults, view=settings로 창을 연 경우 07 presentation을 읽는다. 둘은 같은 주소에서 공존할 수 있다. 동일 사용자·W·M·접근 R·view·방문 세대의 검증된 결과만 잠시 재사용하고 재진입·접근/판본 변경 시 다시 읽는다. 최초 로딩·실패·실제 공란은 구별한다. 목의 preparedAt은 현재 entry.key에서 placeholder가 아닌 성공 데이터를 확보했다는 표시다. preparedData는 당시 데이터 ref이며 두 설정 편집기의 initial은 query.data에서 받는다. 목록 검색만 바뀌면 조회를 재사용한다. 일반 publish의 version 변경으로 편집기를 초기화하지 않으며 placeholder·조회 중·실패한 자료로 저장하지 않는다. 한쪽 실패는 해당 Retry만 표시하고 다른 쪽 값으로 보충하지 않는다. 13 실패도 미연결로 바꾸지 않는다.
2. view=payments, view=create 및 기존 create=invoice, D 상세·view=preview와 panel은 독립 경로다. 반복된 단일 제어값·잘못된 tab/view·D와 settings 조합·외부 P는 원 화면 정리 안내를 제공한다. 목은 create=invoice와 view=settings/payments에 두 조건을 모두 만족할 수 있다. live에서는 다른 모달을 가리키는 조합은 안내 후 정리하고 view=create와 같은 생성 별칭은 한 번만 연다. 잘못된 청구 조건만 제거하고 허용 출발점으로 복귀한다. 설정 id·키·입력은 URL·history.state에 넣지 않는다. 회사 브랜딩 링크는 /app/settings/branding 이동 후 해당 화면의 별도 권한과 API를 사용한다. disabled fieldset만으로 링크 인가를 대신하지 않는다.
3. [useInvoiceEditor](../../../../FE/user-web/src/features/invoices/hooks/use-invoice-editor.ts)의 draft는 렌더용, latest는 동기 입력, attempt는 최초 유효 제출의 structuredClone과 UUID다. 시작 원본의 id·R을 유지하고 조회 publish로 더 최신 R만 덧씌우지 않는다. 검증 전에는 명령 없음. pending은 동기 잠금으로 중복 클릭·추가 입력을 차단한다. 목은 저장 실패 후 그대로 Retry하면 같은 키와 값, 편집하면 attempt를 버리고 새 키를 쓴다. live에서 제출 전 검증 실패는 바로 수정한다. 전송 후에는 성공 확인 또는 적용 없이 끝난 근거가 있어야 해당 제출의 확인을 종료한다. 후행 요청의 400·403·409나 통신 실패로 선행 요청의 rollback을 추정하지 않는다. 접수 불명 중에는 새 의도를 자동 실행하지 않는다. 대기 중 취소·닫기는 현재 controller를 Abort하고 닫기 한 번만 소비한다. 목의 지연 저장은 취소돼도 서버 확정 여부는 07 결과로 확인한다. 붙여넣기·마지막 입력 직후 Enter도 latest를 읽는다. 접수 뒤 입력을 바꿔도 원 요청이 이미 실행 중일 수 있다. 결과가 불명확하면 아래 5번과 별도 수정본 충돌 절차를 따른다.
4. [D14 T1·T2](../DB-SCHEMA/INVOICE_SETTINGS.md#atomic)를 각 PUT 안에서 순서대로 수행한다. T1은 현재 인가 → 원 키 우선 확인 → 새 키일 때만 현재 원본 id·R·입력 검증 → 결합. T2는 같은 결합과 실행 문맥·기한·최신 인가 → 단일 원본 조건부 전체 대입·R+1·필수 이력·적용 결과 공동 확정이다. 동일 값도 명시 저장하면 +1이다. T1 전 거절·rollback은 결합 없음, T2 rollback은 BOUND 유지다. 낡은 R은 409, 다른 W나 현재 원본과 다른 id는 신규 대상 조회에서 404다. 목 intents의 W·actorId·종류별 무비교 재생과 달리 live는 W·M에서 두 PUT의 키를 공유한다. 접수 후 같은 키의 다른 유효 대상·종류·정규 입력은 409다. 재생은 최신 설정 R 검사를 앞세우지 않는다.
5. 응답 유실은 07 result에서 원 종류·id·기대 R+1을 확인한다. 키가 다른 입력에도 쓰였을 가능성이 있으면 결과만으로 값 일치까지 판정하지 않고 최초 **같은** 입력으로 PUT 재생해 지문 일치를 확인한다. unobserved는 미접수 확증이 아니다. bound는 결합만 됐다. 둘 다 최초 로그인 세대·소속 판본·원 입력이 유지될 때 동일 키 PUT만 명시 재시도하고, bound는 실행 상한 전이어야 한다. closed는 미적용 종료다. 410·키 유실은 성공도 실패도 증명하지 못한다. 07은 확인만 하고 늦은 PUT의 실행을 예약·취소하지 않는다. 만료·취소·이탈이 DB 취소를 보장하지 않는다. 제출 전 같은 로그인 문맥의 앱 메모리에 W·M·설정 종류·id·기대 R·키·확인 상태를 등록한다. 닫힌 폼의 ref와 분리하여 이탈 후 복귀 시에도 해당 항목의 결과부터 확인한다. 제출 원문은 허용된 편집 수명 안에서만 유지한다. 일반 저장 성공은 해당 항목만 정리하며 확정 후 조회 실패에는 적용 R과 GET 복구 표시를 남긴다. 세대가 달라지면 기존 캐시를 지우고 원 키를 안전하게 보유한 경우에만 현재 동일 M·A·O로 07 결과를 확인한다. 이전 로그인 세대의 미확정 쓰기는 재개하지 않는다. 이때 unobserved인 키의 새 접수를 막는 주체는 FE다. 서버가 원 실행 문맥의 일치를 강제할 수 있는 최초 시점은 T1 commit이다. APPLIED만 현재 동일 주체에게 입력 일치 후 PUT 재생도 가능하다. 하드 새로고침·새 탭에 메모리 키 복구를 보장하지 않는다. 재가입은 새 M이다. 키 유실 시 원 의도 특정 불가, 입력 유실 시 재구성·재실행 불가. 최신 원본을 확인하고 불확실성을 알린다. 다른 사람 저장과 값 일치만으로 성공 안내하지 않는다. 원 의도를 복구할 수 없거나 미관측이 계속되면 변경을 취소로 단정하지 않는다. 아래 별도 의도 규칙을 적용한다.
6. 목 store는 저장된 SavedSetting을 publish하고 onSaved(id)를 호출한다. live는 200 또는 확인된 applied에서 **확정과 조회 상태를 분리**한다. 성공 즉시 원 결과 기록·제출 잠금 종료 후 해당 07 최신 원본을 받기 전까지 낡은 R 재저장 금지. 후속 GET 실패는 저장됨·갱신 실패 안내와 GET Retry만 제공한다. 최신 R이 더 크면 이후 변경 표시, 새 초안이 있으면 분리해 비교한다. live에서는 허용된 07 값만 path의 W와 합쳐 SavedSetting을 구성하고, 최소 결과를 values로 전달하지 않는다. 09 성공 뒤 모달을 다시 열어 GET하지 않고 무효화한 값을 다음 소비 때 읽는다. 같은 id의 낮은 R이나 다른 id를 후속 성공으로 적용하지 않는다. 목의 동일 키 입력 무비교 재생·원본 전체 반환을 live에 요구하지 않는다. 확인 대기 중 수정 초안을 별도로 보존하되 ID·기대 판본을 뒤에서 갈아 끼우지 않는다.
7. 08은 기본값 탭 유지·성공 알림, 다음 입력에서 해제. 기본값과 다음 01 create-context만 무효화한다. 09는 창을 닫고 바로 이어지는 방문에 한 번만 pendingNotice 전달, 해당 07과 W의 02 detail·preview 무효화. 목록·입금·장부·13 전체를 다시 쓰지 않는다. 08 취소는 tab·view 해제, 09 취소·닫기·Escape는 view 해제 후 탭 유지. 일반 탭에는 모달 Escape 규칙을 붙이지 않는다. 목의 entry.key 교체로 배경 편집기가 다시 만들어질 수 있어 전환 전 미저장 폐기를 구별한다. 다른 화면으로 이동한 뒤 더 이상 초안을 적용하지 않는다. 뒤로·앞으로·같은 URL 재진입은 새 방문이다. useInvoiceEntry는 location.key·runtime revision·contextRevision·epoch를 조합한다. 현재 목은 tab=defaults에서 설정창을 열거나 닫으면 key가 바뀌어 배경 기본값 편집기를 다시 만든다. live에서는 같은 탭에서 설정창을 열기 전에 dirty 기본값을 버릴지 확인하고 취소하면 입력·초점 유지, 진행하면 폐기한다. 창 뒤 편집기는 비활성화하고 창 종료 시 최신 허용 원본으로 복귀한다. 09 성공 자체가 08을 저장하거나 다른 탭의 기본값 초안을 폐기하지 않는다.
8. AbortSignal을 adapter까지 전달한다. 요청·성공·실패·finally·Retry·focus·toast 모두 계정/로그인 세대/W/M·접근 R/방문 키/설정 종류·id/요청 controller를 대조한다. reset·publish·닫기·이탈 시 이전 요청이 새 창의 busy를 해제하거나 뒤늦게 닫지 않는다. 권한 회수 시 값·초안·결과 키·미리보기·캐시 폐기. 언어 전환은 같은 업무 방문에서 값·오류 코드·선택·초점을 유지하고 한국어/일본어/영어 안내만 다시 표시한다. IME composing·isComposing·229 및 compositionend 직후 보호 구간에는 Enter를 무시한다. 첫 오류 field, 저장 실패 alert, 성공 status, 닫기 후 유효한 호출 버튼으로 이동하되 사용자가 옮긴 외부 초점을 빼앗지 않는다. 좁은 화면·확대·키보드·동작 줄이기에서 경고·컨트롤·복귀를 확인한다. 모달 안에서 초점을 유지하고 닫기 후에는 실제 호출 버튼, 직접 진입은 유효한 제목으로 복귀한다. label·aria-invalid·오류 설명을 연결한다. 대기 중 닫기·브랜딩 이동 시 이전 요청의 완료 알림은 인계하지 않는다.
9. **수정본 충돌**. bound이면 동일 제출 복구 또는 closed·applied 확인 전까지 수정본 제출을 보류한다. unobserved가 지속되거나 원 키가 유실된 경우 무한 재시도하지 않는다. 미확정 사실과 뒤늦은 저장 가능성을 알리고 같은 원본을 다시 읽는다. 같은 R이라면 기존 입력과 새 입력 중 한쪽만 적용될 수 있음을 사용자가 확인한 별도 제출에 한해 새 키를 쓴다. R이 달라졌으면 현재값과 별도 초안을 비교한 후 다시 명시 저장한다. 원본 교체·권한 변경이면 이전 편집 문맥을 종료한다. 어느 경우에도 과거 요청을 취소했다고 표시하거나 다른 제출의 성공을 현재 입력에 붙이지 않는다.

### 관측·호환·후속 실행

- [C09](COMMON.md#observability)의 event key는 07 onehand.invoice.settings.succeeded/failed, 08 onehand.invoice.defaults.succeeded/failed/replayed, 09 onehand.invoice.presentation.succeeded/failed/replayed로 각 끝 단어를 선택한다. 읽기 debug, 변경·재생 info, 입력·권한·충돌 warn, 저장소 실패·불명 error. application logger port로 안전한 requestId·view·종류·commitState·오류 코드·지연·retryable만 구조화해 기록한다. 진단 전송 장애와 필수 업무 이력 실패를 구분한다. TLS·DB 및 백업 암호화·최소 DB 역할·키 분리/교체를 운영 전 확인하고 설정·결과를 공개 번들·referrer·분석 이벤트·영속 Query 캐시에 넣지 않는다. URL 원문·식별자 원문·세금 번호·노트·비율·설정값·본문·제출 헤더·세션·쿠키·지문은 프록시/서버/추적/FE 로그에서 제거한다.
- 현재 전용 BE 없음. 4단계의 합본 GET·id 없는 PUT·전체 값 성공 DTO에서 분기 GET·id 필수 PUT·최소 결과로 바꾼다. 구 소비자를 조사하고 adapter와 계약을 함께 전환한다. 무분기 요청·timesheet echo·부분 PUT은 의미를 추정해 저장하지 않는다. mock/live 경계를 유지하며 [한글 주석](COMMON.md#comments)과 D14 실제 DB COMMENT, CORS·오류 mapping·DTO key 일치가 전환 조건이다.
- 후속 실행은 [점검표](../../EXECUTION_PLAN.md#stage5-18-draft-20261227)의 각 시작 조건·응답·남는 값으로 수행한다. 특히 07 빈 W/한쪽 손상·권한 회수·기한 경계, 08 숫자·Unicode·기본값/T1 교차, 09 누락·추가 옵션·두 탭·표본/실문서·파일 접근, 공통 commit 단절 후 타인 저장·오래된 화면에서 새 방문으로의 지연 응답을 검증한다. 이 문서는 실행 증거가 아니다.

---

<a id="invoice-actions"></a>
## 5-19 공통 계약과 02 결과 확장

[배정](../../DETAILED_DESIGN_PLAN.md#unit-5-19) · [5-19 DB](../DB-SCHEMA/INVOICE.md#invoice-fulfilment) · [작성 근거](../../EXECUTION_PLAN.md#stage5-19-draft-20261227). 10~12는 User Web 신규 명령이다. 02에만 원 제출 조회를 더한다. 01은 생성 ID가 없는 03 및 04 결과, 02는 이미 D를 아는 10~12 결과다. 5-17의 [공통 전송 규격](#invoice-wire)·[C01~14](COMMON.md) 및 [D09 12절](../DB-SCHEMA/INVOICE.md#invoice-action-commands)이 모든 아래 행에 적용된다. [13~16](#payment-wire)은 5-20 소유다.

| 위치·책임 | 세 명령과 결과 확인의 공통 조건 |
| --- | --- |
| 소비·처리 | /app/invoices 또는 고객·프로젝트 탭에서 같은 D의 상세로 진입한 뒤 명시 확인한다. 편집기 안 제어이고 고객형 미리보기·목록·장부의 행을 누르는 것만으로 쓰지 않는다. Invoices controller가 DTO, 현재 접근 resolver와 application이 T1/T2·공개 port·결과 조립, domain이 상태·금액·입력, infrastructure가 DB와 외부 gateway를 맡는다 |
| path·query·cookie | workspaceId=W, invoiceId=D, 11만 deliveryId=L 모두 필수 ID. POST query·인증 cookie 없음. 02 결과에만 query view=result 하나, body 없음. 형태 오류 400, W 밖의 대상은 은닉 404. body로 소속·상태·합계·시각·키를 대체하지 않는다 |
| 헤더 | 실제 App의 Authorization Bearer, X-Workspace-Membership·X-Membership-Revision 필수, X-Request-Id 선택. POST마다 Idempotency-Key UUID v4 한 개 필수. 02 result에는 **대신** X-Invoice-Result UUID v4 한 개만 필수. 02의 다른 view·다중 값·쉼표 병합·둘 동시 금지. 10·12는 Content-Type application/json, 11은 빈 본문. 모든 응답 no-store. 허용 User Web origin에서 GET/POST/OPTIONS와 위 헤더 preflight·프록시 전달, 응답 X-Request-Id 노출을 검증한다. URL·referrer·브라우저 영속 저장·공유 캐시·요청 병합·분석 로그에서 원 키 제외 |
| 인가 | 목록 N+허용 P, detail/preview·금액 N+J. 비초대 일반 소속에는 저장본 투영만, O 전용 이력·제어·주소록·메모·통지 내용·시간 원본 메모 제외. CLIENT-01은 현재 O·W·C를 확인하고 P·D를 받지 않는다. FE는 02 상세 인가 뒤에만 이 후보를 요청한다. 10이 J·D·C 귀속을 독립 재검사한다. 세 POST·02 result는 현재 N+O+J와 유일한 사람 A, 같은 W/M 및 현재 판본, D→P→C 전부. Owner라도 다른 공간·소속의 결과 불가. Partner·Collaborator는 프로젝트 J만으로 N 통과 불가. 플랫폼 ADMIN 우회 없음. 대기·만료·회수·정지, 계정·세션·기기 무효 차단. 결과는 최초 M/A까지 재검사한다. O의 제출 권한은 문서 작성자와 동일인일 필요가 없다. 업무 수입 조회는 Ledger N과 허용 P 교집합, 제출 결과는 원 M/A 전용이다 |
| 요청 검증 | 원시 JSON의 중복 키·프로토타입 키·잘못된 UTF-8·고립 surrogate·NUL, 잘못된 ID/타입·누락·추가 키·명시 null은 거절한다. 모든 나열 필드는 선택이라고 표시한 경우 외 필수다. 빈 값·false는 필드 규칙대로, 자동 변환 없음. 길이는 JavaScript UTF-16 단위, 이모지 2·결합문자 각 단위·CRLF 2, 정규화하지 않는다. 텍스트는 안전한 일반 텍스트로 렌더한다 |
| 결과 | 최초 성공 HTTP status와 최소 DTO를 같은 키·같은 결합 재생에도 유지한다. 권한과 결합 검사 뒤 **현재 쓰기 전제보다 먼저** 판정한다. GET 결과는 200의 별도 합집합이다. 단일 명령과 제출 결과에는 검색·정렬·페이지·집계 없음. 02 detail은 [기존 전체 이력](#api-invoice-02) 순서로, 한 시점에서 분리 조회해 곱집합을 피한다. 긴 이력의 메모리·응답 크기·인가 비용은 Q-026 측정, 일부만 읽어 전체 성공으로 응답하지 않는다 |

### 상태별 제어

모든 행에서 허용된 N+J는 저장본 조회·내부 미리보기가 가능하다. 아래 변경은 O 추가다. 전달 두 열은 저장 항목 1개 이상·양의 총액·미입금과 모든 대상 검증, 예약은 추가로 미래 발행일, 입금은 비구독·양의 잔액이 전제다. 09는 D와 독립이다.

| D와 미해소 전달 | 편집·05/06 | 즉시 | 예약 | 11 | 12 | 표시·다음 상태 |
| --- | --- | --- | --- | --- | --- | --- |
| Drafted 미입금 | 가능 | 가능 | 가능 | 불가 | 가능 | 빈/0원도 편집·05/06 가능, 발송·입금 불가 |
| Drafted 일부 입금 | 불가 | 불가 | 불가 | 불가 | 가능 | 잔액만 추가 |
| Sent 미입금 | 불가 | 명시 재발송 | 가능 | 불가 | 가능 | 이전 발송 보존 |
| Sent 일부 입금 | 불가 | 불가 | 불가 | 불가 | 가능 | 전액 시 Paid |
| Scheduled·WAITING | 불가 | 불가 | 불가 | 해당 L | 불가 | 취소 시 이전 Drafted 또는 Sent |
| 즉시·예약 재대기 QUEUED 또는 실행 선점·IN_FLIGHT·RECEIVED | 불가 | 불가 | 불가 | 불가 | 불가 | 즉시는 이전 상태, 예약은 Scheduled. 공급자 접수와 실제 발송 구별 |
| UNKNOWN 또는 외부 취소 미확인 자료 | 불가 | 불가 | 불가 | 불가 | 불가 | 확인 중 안내. 이행 불가 자료는 격리 오류, 결과 추정 금지 |
| FAILED 확정 미발송 / CANCELLED 내부 취소 | 복귀 상태 기준 | 동일 | 동일 | 과거 취소만 재확인 | 동일 | 종결 직후 priorStatus 복귀, 이후 변경은 최신 D로 확인 |
| Paid | 불가 | 불가 | 불가 | 불가 | 불가 | 잔액 0 |

- **02 detail 보완**. pendingDelivery=true는 WAITING 포함 미해소 L이 있는 경우다. O 이력의 state는 WAITING→scheduled, QUEUED→pending, IN_FLIGHT→processing, RECEIVED→received, UNKNOWN→unknown, SENT→sent, FAILED→failed, CANCELLED→cancelled. 취소 진입은 Scheduled·pendingDelivery=true·이력 중 mode=schedule 및 state=scheduled인 유일한 L로 제한한다. 목의 mode=schedule과 cancelledAt=null만 사용하면 이미 처리한 예약까지 잡힌다. 대상이 중복되거나 이력이 누락·모순되면 현재 detail부터 다시 읽는다. 실행 도중에는 11이 없다. 로컬 취소 처리 중은 FE 잠금이고 응답 소실은 명령 결과 불명이다. 공급자 취소 상태를 만들지 않는다. 이력 createdAt은 내부 접수, scheduledAt은 하한이다. 별도 도달·반송·열람 성공을 표시하지 않는다. 상세와 preview의 최종 검사에서 D·표시 판본과 미해소 L·처리 판본을 함께 확인한다.
- **표현 경계**. 02 detail의 layout만으로 외부 문서 확인을 대체할 수 없다. 현재 목은 공간 표현을 전달에 쓰지 않으므로 preview 진입 불필요, 10에서 presentation 금지, 09와 충돌 없음. Q-027에서 실제 전달물이 공간 표현을 사용한다고 확정될 때만 서버의 승인 경로가 presentation:{id:ID,revision:R}을 필수로 받는다. 이 경우 같은 D·R의 02 preview를 확인한 뒤 해당 두 값을 보낸다. T2가 같은 W의 D14를 공유 잠그고 preview의 layout·paymentLayout·timesheet·lockAttachments·projectName·hideUnits·preciseRate·otherPayment까지 서버 값으로 동결한다. 09 선행이면 409 PRESENTATION_CHANGED 후 재확인, 접수 선행이면 즉시/예약 모두 당시본 유지다. 경로 선택은 사용자가 생략으로 우회할 수 없다. partialPayments·tipping은 현재 투영에 없고 수납을 실행하지 않는다. 숨김은 권한 변경이 아니다. 실제 전송 규격·확인 필요성 미확정 상태에서 두 경로 모두 실가동하지 않는다.
- **카드 경계**. 편집·목록·preview의 표시와 구독 입금 안내용 13 HTTP, 10/12 내부 PaymentConnection.RequireCardState(현재 주체 또는 허용 처리 자격,W,context → 연결 유효·cardPayments·현재 변경 판본)를 구분한다. 구독만 W와 존재하는 PaymentConnection을 공유 잠그며 연결 관리 행 최초 삽입은 W 배타, 이후 연결 변경은 W 공유·해당 관리 행 배타, 잠금 후 새 문장으로 읽는다. 설정 13의 화면값이나 목 전역 paymentVersion으로 업무 확정하지 않는다. 10 접수와 실행 허가 때 각각 다시 확인한다. 신규 요청에서 연결 격리 또는 조회 실패는 503 READ_FAILED, 미연결·꺼짐은 409 CARD_PAYMENTS_DISABLED, 접수 이후 비활성화는 새 제출 중지·재확인이다. 제출 허가 뒤 경합은 외부 증거로만 판정한다. 12는 구독이면 비활성 안내 우선, 활성이어도 미지원이다. 일반/반복은 카드 공급 장애와 독립이다. [5-20 공개 port](../DB-SCHEMA/PAYMENT_CONNECTION.md#card-port)에서 최초 행 부재와 변경 판본을 정의한다.

<a id="invoice-action-result"></a>
### API-INVOICE-02 GET 결과 확인

`GET /api/workspaces/:workspaceId/invoices/:invoiceId?view=result`, 예 `X-Invoice-Result: 20000000-0000-4000-8000-000000000010`. 01과 동일한 의도 공간에서 01은 CREATE/EDIT, 02는 SEND/SCHEDULE/CANCEL_SCHEDULE/RECORD_PAYMENT만 판독한다. 읽기는 READ COMMITTED 한 T, 의도 공유 잠금 → 원 대상 현재 접근 → 업무 결과와 명령 재확인. 현재 요청 경로 접근과 현재 M/A의 자격을 먼저 확인한다. 키가 관찰되면 원 M/A까지 대조한다. 원 대상이 보존된 동안은 그 접근도 요구한다. 결과 기한 이상·파기된 표식은 대상·동작 구별 없이 410만 반환하고 기한 안의 다른 동작군·다른 D의 키만 결과 노출 없이 409 IDEMPOTENCY_MISMATCH다. 다른 M 공간은 원 키 존재를 알리지 않는다. 02 일반 body·presentation을 부르지 않는다.

| 200의 필수 필드(다른 키 없음) | 의미 |
| --- | --- |
| view:"result", state:"unobserved" | 이 W/M에서 지금 결합이 안 보임. POST의 미도착·실패 증거가 아니다 |
| view, state:"bound", operation, executeBefore:at, canResume:bool | operation은 위 네 대문자 중 하나. 같은 실행 세대·기한·대상·기대 R·실행 가능 상태까지 관측한 안내다. 11은 해당 L 대기 또는 이미 취소. 원 입력·주소·파일·카드·시각·외부 가능성까지 증명하지 않는다 |
| view, state:"closed", operation, superseded:bool | 미적용 마감, true이면 후속 결합 존재만 안다. 11은 false |
| view, state:"applied", operation, result | 아래 해당 202/200/201의 원 DTO다. L.id와 priorStatus·sourceRevision, B.id와 paidAfterMinor·불변 총액·결과 상태에서 복원한다. 10은 지금 sent여도 접수 당시 응답, 11은 새 예약이 있어도 옛 취소 결과, 12는 추가 입금 후에도 당시 잔액이다 |

`view`는 모두 "result". 결과 GET은 재개·마감·공급자 조회를 실행하지 않는다. 예시는 아래 10 즉시 접수 키의 조회 시점별 대안이다. 기한은 실행 마감 미만·결과 마감 미만을 따로 적용한다. 마감 전 이미 종료된 업무의 재생에는 최초 로그인 세대나 그때의 구독 상태가 필요 없다. APPLIED가 참조하는 L/B·결과 판본·귀속이 깨졌으면 503 READ_FAILED로 격리한다.

**재개 판단과 수정**. 02 result는 01 result와 같은 W/M 키를 사용하되 02는 path D를 추가 검사한다. 기한 전 bound의 canResume은 보존한 실행 지문과 현재 User·M 판본·A·세션·로그인 세대의 일치, DB 시각<executeBefore, 유효한 부모를 먼저 본다. 10·12는 현재 D.R 일치와 판본 여유(각 2·1), 미해소 0건을 요구한다. 10은 미입금 Drafted/Sent·항목 존재·양수 합계, 예약이면 미래 발행일, 12는 비구독 Drafted/Sent·양수 잔액이다. 11은 지정 L이 현재 WAITING이거나 이미 CANCELLED인 경우다. 구 규격·키를 잃어 확인할 수 없으면 실행은 차단하고 503 READ_FAILED로 둔다. 원 입력 없이도 BOUND의 재개 가능 범위까지 판단할 수 있다. APPLIED 조회는 원문 검증 키에 의존하지 않는다.

| 기존 제출과 후속 입력 | 화면과 서버 처리 |
| --- | --- |
| 최초 확인 전 편집 또는 전송되지 않은 입력 | 이전 키를 버리고 최초 유효 제출 때 새 키다. 이미 전송했다면 400/409만 보고 T1 전 거절로 단정하지 않는다 |
| a가 bound, 같은 D·기대 R·실행 세대 | 10 안의 수신자·문구·첨부·모드 변경 또는 12 안의 금액·일자·수단·메모·알림 변경은 새 b와 replaceIntent=a로 확인한다. send↔schedule도 새 mode의 모든 검사를 거친다. a 마감과 b 결합은 같은 T1이다. 11과 명령 간 교차 대체는 없다 |
| a 또는 대체 b 응답 불명 | 제출한 마지막 키부터 확인한다. b가 unobserved일 때 a가 bound여도 지연된 b가 올 수 있다. 원 대체 요청만 같은 b로 재확인·재시도하고 a를 실행하거나 c를 발급하지 않는다. 409 OPERATION_PENDING은 원 키 대기, 503 RESULT_UNKNOWN은 POST commit 판정 불가, GET 자체 장애는 503 READ_FAILED다 |
| 옛 키만 남거나 로그인 세대가 바뀜 | superseded 연결을 추측하지 않는다. 새 세대에서 옛 결합은 조회만 한다. 해당 키·입력과 실행 문맥을 복구하지 못하면 자동 재개 금지다. 회수 후 새 M에 키·보류 입력·성공 알림을 승계하지 않는다 |

```json
{"view":"result","state":"unobserved"}
```
```json
{"view":"result","state":"bound","operation":"SEND","executeBefore":"2026-12-27T09:15:00.000Z","canResume":true}
```
```json
{"view":"result","state":"closed","operation":"SEND","superseded":true}
```
```json
{"view":"result","state":"applied","operation":"SEND","result":{"delivery":{"id":"20000000-0000-4000-8000-000000000001","status":"pending"},"documentId":"10000000-0000-4000-8000-000000000001","invoiceStatus":"Drafted","revision":2}}
```

아래 예는 각각 독립된 시나리오다. 공통 path 값은 W=10000000-0000-4000-8000-000000000020, D=10000000-0000-4000-8000-000000000001. 발행일 2026-12-27, 총액 4347, 미입금 Drafted R1에서 시작한다. 예약 예의 UTC 오늘은 2026-12-26, 입금 예는 2026-12-27이다. 헤더의 제출 키는 즉시 예만 위 키를 쓰고 다른 예는 각각 새 UUID v4다.

<a id="api-invoice-10"></a>
## API-INVOICE-10 — 청구 즉시 전달·예약 접수

- **연결 요구·관계:** [REQ-INV-007](../../FUNCTIONAL_SPEC.md#fn-req-inv-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-007)

### 10 입력·접수

**POST /api/workspaces/:workspaceId/invoices/:invoiceId/deliveries**. Send Now 또는 달력 → 예약 안내(예약만) → 작성 → 최종 확인 한 번. `InvoiceDeliverRequest`는 다음 JSON 객체다.

| 키 | 타입·검사 |
| --- | --- |
| expectedRevision, mode | 저장본 R, send/schedule. 예약도 저장 issued에서 서버가 정한다. scheduledIssueDate·scheduledAt 입력 금지 |
| recipientIds, observedRecipients | 같은 길이의 비지 않은 ID[]와 {name:string,email:string}[], 인덱스로 짝을 고정한다. 중복 ID 금지. CLIENT-01의 실제 Contact와 동일 규격, 이름 1..200·주소 1..254. 아래 비교 외 서버 저장 출처로 신뢰하지 않는다 |
| subject, message | 원문 string. subject.trim() 비공백이고 trim 전 ≤200, message 원문 ≤5000(빈 문자열·공백만 가능). 저장할 때 둘 다 자르지 않는다. 메일 제목은 CR/LF·ASCII 제어문자와 DEL 추가 차단, 주소·표시명도 헤더 안전 검사. 본문 내부 LF·CRLF·탭 보존, 안전하지 않은 전송 제어 문자는 경로에서 거절한다 |
| attachmentIds | 저장 첨부 **refId**[] 필수, 0..10, 선택 순서, 중복 불가. 업로드·새 File·assetId·다른 슬롯·다른 D는 불가 |
| presentation, replaceIntent | 위 사용 규격에서만 표현 확인 객체 필수. 대체할 때만 이전 UUID v4 선택. 둘 다 null 불가 |

1. `useInvoiceDelivery`는 미저장 편집이면 열기·제출을 막고 명시 저장 또는 폐기 후 다시 연다. 활성 예약이면 11로 보낸다. 현재 선택기는 한 사람만 선택하며 contactIds는 0/1개다. 저장소 검증과 4단계의 배열 계약은 복수도 중복 없이 받되 새 대량 발송 UI는 없다. [CLIENT-01](CLIENT_API.md#api-client-01)의 `?view=recipients&purpose=invoice&clientId=C`는 해당 고객의 기본 우선·ID 순이다. 선택을 건드리기 전만 유효 기본 한 명, 명시 해제 뒤 []를 다시 채우지 않는다. 목 0건은 선택 불가다. live Contact[]에는 defaultContactId가 정확히 한 번 있어야 하므로 0건·기본 관계 손상은 정상 빈 결과로 대체하지 않는다. 조회 실패 시 후보만 재조회한다.
2. 세 언어 모두 최초 제목은 `Invoice #{number} from {companyName 또는 senderName}`, 메시지는 "", 첨부는 []다. UI 번역 변경으로 다시 만들지 않는다. 저장된 D·R과 고객을 진입 때 묶고 최초 유효 작성→확인에서 배열·원문·키·R, 추가로 실제 표시한 이름/주소까지 고정한다. 단일 select는 이름과 주소, 목 확인창은 현재 후보에서 얻은 주소만 표시한다. live는 확인 문구를 고정된 선택 순서에서 만들고 후보 갱신으로 값이 달라지면 확인을 중단한다. 다른 담당자를 기본값으로 채우거나 관찰값만 최신으로 바꿔 보내지 않는다. 확인 Back은 초안 유지, 변경 시 이전 제출 상태부터 구별한다.
3. `Clients.RequireInvoiceRecipients`(W,C,주체,선택 ID·관찰값,context)는 C와 담당자를 잠그고 해당 C의 현재 유효한 {id,name,email}을 요청 순으로 반환한다. 이메일은 현행 공백·복수 @ 금지와 @ 뒤 점 양쪽 비공백, 추가로 단일 mailbox 안전 검증. 헤더 문자열 결합 금지. 같은 이메일의 서로 다른 담당자 ID를 합치지 않는다. 현행 검증은 ID 중복만 거절한다. 같은 주소의 서로 다른 ID 자체를 400으로 처리할 업무 근거는 없다. 중복 수신을 포함한 다중 선택은 1회 전달 범위·입력 순서·주소 일치 기준·수신자 전원 결과를 보장하는 승인 경로가 있을 때만 접수한다. 보장할 수 없으면 503 SOURCE_NOT_READY, 한 사람을 자동 선택하거나 여러 번 제출하지 않는다. 원주소를 고쳐 보내지 않으며 공급자 변환·국제화 주소의 안전한 판정이 불가능하면 해당 경로를 열지 않는다. T1과 T2에서 각각 ID별 현 이름·이메일과 관찰값을 원문 그대로 비교한다. 클라이언트가 값을 바꿔도 현재 승인된 같은 고객 주소 외에는 보낼 수 없다. 현재값에 맞춰 조작하면 사람이 실제로 보았는지는 증명하지 못한다. 단순 기본 지정 변경은 이미 명시 확인한 주소를 바꾸지 않는다. 관찰값은 5-16처럼 현재값과 동등성만 확인한다. 후보를 읽었다는 증명은 아니며 서버가 주소를 결정한다. 5-14와 같은 최초 관찰 증명까지 요구할 근거는 없다. 문서의 당시 기본 수신자·회사 contactId·작성자 표시 이메일·이번 A·공급자 승인 발신 주소는 독립이다.
4. `invoiceScheduleTime`은 최초 안내와 확인 시점, 서버는 최종 T2에서 UTC 달력일로 검사한다. 실제 날짜 1900~9998, 오늘·과거 발행일 예약 400, 내일 가능. send는 동일 미래 조건 없음. due·반복 종료일은 예약일이 아니다. 월말·윤일은 실제 달력, 자정 도중 넘어가면 확인 시 유효했던 요청도 실패한다. 목 자정 instant는 자동 실행 근거가 아니다.
5. [D09 9~12절](../DB-SCHEMA/INVOICE.md#invoice-fulfilment)대로 인가·판본·저장 항목/서버 계산·접근·주소·구독·시간·파일·승인 규격 전부 검증 후 L과 당시본·독립 링크·문서 R·업무 이력·결과를 공동 확정한다. 202 InvoiceDeliverResponse={delivery:{id:ID,status:pending/scheduled},documentId:ID,invoiceStatus:Drafted/Sent/Scheduled,revision:R}. 최초 접수이며 외부 호출은 commit 이후 별도다. 지연·불명일 때 02 detail로 현재 처리 상태만 다시 확인한다.

즉시 요청과 202 예다.

```json
{"expectedRevision":1,"mode":"send","recipientIds":["11111111-1111-4111-8111-111111111111"],"observedRecipients":[{"name":"Kim","email":"kim@example.test"}],"subject":"Invoice #1001 from Studio","message":"","attachmentIds":[]}
```
```json
{"delivery":{"id":"20000000-0000-4000-8000-000000000001","status":"pending"},"documentId":"10000000-0000-4000-8000-000000000001","invoiceStatus":"Drafted","revision":2}
```

예약 요청과 202 예다. 즉시 예와 별도이며 해당 D의 기존 저장 첨부 1개를 선택한다.

```json
{"expectedRevision":1,"mode":"schedule","recipientIds":["11111111-1111-4111-8111-111111111111"],"observedRecipients":[{"name":"Kim","email":"kim@example.test"}],"subject":"Invoice #1001 from Studio","message":"확인 부탁드립니다.","attachmentIds":["20000000-0000-4000-8000-000000000003"]}
```
```json
{"delivery":{"id":"20000000-0000-4000-8000-000000000002","status":"scheduled"},"documentId":"10000000-0000-4000-8000-000000000001","invoiceStatus":"Scheduled","revision":2}
```

**10 오류·복귀**. 400 VALIDATION_FAILED(수신자·제목·메시지·미래일), INVALID_RELATION(같은 허용 범위의 잘못된 첨부·중복 ID), 다른 W/권한 밖 대상은 404, 허용한 C 안의 선택 대상 유실·관찰값 불일치 409 RECIPIENT_CHANGED와 표현 판본 불일치 PRESENTATION_CHANGED는 후보/표현부터, REVISION_CONFLICT는 D부터 다시 확인한다. STATE_CONFLICT는 빈 항목·0원·예약·수납 등, CARD_PAYMENTS_DISABLED는 연결 확인, TIME_ALREADY_DELIVERED는 다른 문서 정보 없이 중복 안내다. 실제 취소 가능한 다른 예약을 취소하거나 허용된 초안에서 시간 변경 후 새 명시 요청만 가능하다. 503 SOURCE_NOT_READY는 경로·파일 근거 복구 전 접수 불가, 202 뒤 UNKNOWN과 다르다. 공통 실패·관측은 아래 표다. 기존 목에서는 첫 키의 저장본을 돌려줘 변경된 입력으로 재시도해도 첫 문서가 반환될 수 있다. live는 원문·대상 불일치에 409이고 원 결과 확인은 body 없는 GET이다. 기존 scheduledIssueDate나 관찰값 누락 요청은 400으로 거절한다. 이전 형식의 미완료 키는 원 판독기와 실행 가드로 복구할 수 있을 때만 처리하며, 판단 불가능하면 현재 규격으로 신규 등록하지 않는다. Q-027에서 승인한 경로가 없을 때 서버는 503 SOURCE_NOT_READY로 닫고, 현재 mock은 그 경로에 실제 요청을 보내지 않는다.

<a id="api-invoice-11"></a>
## API-INVOICE-11 — 아직 실행되지 않은 청구 예약 취소

- **연결 요구·관계:** [REQ-INV-007](../../FUNCTIONAL_SPEC.md#fn-req-inv-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-007)

**POST /api/workspaces/:workspaceId/invoices/:invoiceId/deliveries/:deliveryId/cancellation**. 현재 WAITING 예약의 비활성화 확인을 누른다. `InvoiceCancelScheduleRequest`는 path·공통 헤더뿐이다. body 0바이트, {}·null·expectedRevision·replaceIntent·다른 query 불가. 현행 EmptyRequestPipe는 {}를 허용하므로 HTTP 경계에서 파싱 전 실제 body 바이트 유무를 검사해 400 VALIDATION_FAILED로 거절한다. Content-Length나 변환된 빈 객체만으로 판정하지 않는다. 위 예약 예에 대한 요청이다.

```http
POST /api/workspaces/10000000-0000-4000-8000-000000000020/invoices/10000000-0000-4000-8000-000000000001/deliveries/20000000-0000-4000-8000-000000000002/cancellation
Idempotency-Key: 20000000-0000-4000-8000-000000000011
```

인증·소속 헤더 예시는 생략했다. 열 때 보인 L·D와 키를 고정한다. 다른 예약이 나타나면 확인을 중단하고 자동 재지정하지 않는다. [취소 T](../DB-SCHEMA/INVOICE.md#invoice-action-commands)는 해당 예약의 미착수만 CAS하여 복귀 상태와 R·취소 시각·시간 충돌 해제·이력·결과를 함께 확정한다. 내용·금액·입금·당시본·독립 참조는 불변이다. 문서 R이나 처리 version을 새 입력으로 받지 않는다. 같은 L이 이미 취소됐으면 같은 키는 재생, 새 키는 원 취소의 무변경 확인이다. 이후 예약이 있어도 옛 상태를 현재 화면에 적용하지 않는다.

200 InvoiceCancelScheduleResponse={documentId:ID,deliveryId:ID,deliveryStatus:cancelled,invoiceStatus:Drafted/Sent,revision:R}. 선행 발송이 있던 Sent의 예약이면 Sent로 돌아간다.

```json
{"documentId":"10000000-0000-4000-8000-000000000001","deliveryId":"20000000-0000-4000-8000-000000000002","deliveryStatus":"cancelled","invoiceStatus":"Drafted","revision":3}
```

**11 오류·복귀**. 다른 W/D/L 404 NOT_FOUND, 즉시 전달·실행 선점·공급자 접수·실행 완료·미확인 409 STATE_CONFLICT. 확인 중/응답 소실에는 중복 클릭 차단, 02 result로 원 취소를 확인한 뒤 현재 detail을 읽는다. 200 전 임의 상태 복귀나 해제 금지. 외부 취소/이메일 철회 성공을 표시하지 않는다.

<a id="api-invoice-12"></a>
## API-INVOICE-12 — 입금 한 건 기록

- **연결 요구·관계:** [REQ-INV-008](../../FUNCTIONAL_SPEC.md#fn-req-inv-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-008)

**POST /api/workspaces/:workspaceId/invoices/:invoiceId/receipts**. Record Payment → 입력 → 금액·일자·수단 확인 → 명시 저장한다. 목 `useInvoiceReceipt`의 Full 초기 금액은 현재 잔액을 USD 두 자리로 표시한 읽기 전용 값이다. Partial 변경은 현재 입력에서 시작하고 Full 복귀 시 잔액을 다시 제안한다. 기본 bank·UTC 오늘·빈 메모·notify=false·빈 메시지다. dirty 문서는 먼저 저장 또는 폐기한다. 날짜/잔액을 조용히 최신값으로 갈아 끼우지 않는다.

| InvoiceReceiptRequest 키 | 타입·검증·저장 |
| --- | --- |
| expectedRevision | 최초 확인한 D의 R. 저장 직전 현재 잔액·R 모두 검사 |
| amount | ASCII 십진 **문자열** 정수부 1..10자리, 소수점이 있으면 1..2자리 필수. 선행 0 허용, trim 없음. 공란·공백·.5·1.·부호·지수·쉼표·전각·0 거절. cent로 변환해 0 초과·잔액 이하. amountMinor·통화·Full 여부를 입력받지 않는다 |
| method, paidDate | bank/cash/check/other 중 하나, FE day를 day 형식으로 보낸다. UTC 오늘 이하, 실제 윤일만, 발행일 전도 가능. 기록 instant와 다르다 |
| memo, notify, message | FE note는 memo, 두 문자열 각각 **trim 전** 0..5000, notify는 boolean. false여도 숨긴 message 원문 길이·타입 검사 후 ""로 저장한다. true일 때도 공란 가능하다. memo와 활성 message는 trim하고 내부 개행·공백은 보존한다. 입력 중 체크 해제는 로컬 원문을 지우지 않는다 |
| replaceIntent | 앞서 확인한 미적용 결합 대체 시에만 이전 UUID v4 |

**처리**. 구독은 13 읽기 실패 시 안내 재시도, 비활성은 카드 활성 안내, 활성도 수동 입금 불가다. 일반/반복은 예약·미해소 전달·잔액·판본 검증 뒤 [D09 11절](../DB-SCHEMA/INVOICE.md#invoice-payment-facts)대로 B·누적액·상태·판본·이력·최초 결과를 함께 확정한다. 201 InvoiceReceiptResponse={receipt:{id:ID,amountMinor:money,paidDate:day,method:요청 enum},invoice:{id:ID,paidMinor:money,balanceMinor:money,status:Drafted/Sent/Paid,revision:R}}. 메시지·알림 전송 상태·수동 장부 ID는 없다.

```json
{"expectedRevision":1,"amount":"0010.00","method":"bank","paidDate":"2026-12-27","memo":"  1차  ","notify":false,"message":"편집 중"}
```
```json
{"receipt":{"id":"20000000-0000-4000-8000-000000000004","amountMinor":1000,"paidDate":"2026-12-27","method":"bank"},"invoice":{"id":"10000000-0000-4000-8000-000000000001","paidMinor":1000,"balanceMinor":3347,"status":"Drafted","revision":2}}
```

**12 오류·복귀**. 400 VALIDATION_FAILED의 field는 amount/method/paidDate/memo/notify/message 등 요청 경로다. 같은 R·양수 잔액에서 1cent라도 초과하면 400 amount, 미래일은 400 paidDate로 원 입력을 유지한다. 다른 입금 선행은 409 REVISION_CONFLICT로 금액을 재확인한다. 409 STATE_CONFLICT(예약·진행·잔액 0), CARD_PAYMENTS_DISABLED, SUBSCRIPTION_MANUAL_UNSUPPORTED를 구별한다. 카드·현재 원본 읽기 실패는 503 READ_FAILED, 누계 손상은 503 SOURCE_NOT_READY로 격리한다. 최초 입금 뒤 다른 입금이 있어도 최초 B를 원 키로 찾는다. notify는 의도 보존뿐이다. partialPayments·tipping·otherPayment·연체율·수수료 설정으로 수동 기록을 바꾸지 않는다.

### 10~12 오류·화면 수명·관측과 후속 검증

- [공통 오류](#invoice-recovery)의 C05 statusCode/error와 선택 field/message/retryable, 400·401·403·404·409·410·413·415·429·500·503을 전부 적용한다. 권한 없음·다른 공간은 입력 추론보다 먼저 차단한다. 사람 A 누락/복수는 쓰기 503 WRITE_FAILED, 읽기 READ_FAILED다. 409 OPERATION_PENDING은 일시 점유, 409 IDEMPOTENCY_MISMATCH는 다른 결합, 409 STATE_CONFLICT는 종료·다른 실행 세대·판본 고갈 등이다. 대체의 옛 키·새 키는 로그에서 제거한다. 410 RESULT_EXPIRED는 재발급 신호가 아니다. 503 WRITE_FAILED는 해당 T rollback 확인, RESULT_UNKNOWN은 commit 판정 불가다. DB 결과 불명과 L.state=unknown은 복구 대상이 다르다.
- **제출 복구**. 앱이 같은 방문에서 즉시 잠그고 최초 유효한 원문·R·대상·키를 휘발 보존한다. 해당 키의 다른 전송이 없고 이전 실행 가능성 없이 T1 이전 거절이 확실하면 고쳐 새 키, 불명이면 원 키 02 result 우선이다. GET이 실패하면 그 GET만 다시 한다. unobserved 직후 원 요청이 올 수 있으므로 원문·키 일치 재시도만 가능하다. bound는 canResume 및 원문을 확보한 경우만 원 실행 문맥에서 다시 확인 후 같은 키로 실행한다. 입력 수정은 D09 12절의 확인된 대체만 허용한다. 대체 응답을 잃으면 새 키부터 보고 미관찰이면 옛 키도 확인한다. closed·superseded=false와 현재 원본을 확인한 뒤에만 미적용 종료로 새 제출을 판단한다. true는 후속 결합 존재만 뜻한다. 다음 키가 없으면 자동 진행·재입력 제출을 중단한다. 여러 탭의 별도 변경은 같은 R에서 하나만 성공한다. 이미 취소된 같은 L의 결과 확인은 변경이 아니다. 첫 T1에서 유효 입력을 묶기 전 실패하면 결합은 없다. 최초 결합을 얻은 요청과 먼저 클릭한 요청이 다를 수 있다. 동시 동일 키에서 승자가 결합된 뒤 다른 입력은 409이며 같은 결합만 이어간다. 잔액·날짜가 같다는 사실만으로 다른 키의 입금을 같은 영수증으로 판단하지 않는다.
- **재진입**. applied와 성공 응답은 같은 확정이다. 02 detail 재조회·01 목록/고객/프로젝트/시간 탭 무효화, 영향받는 장부 수입·집계와 대시보드·검색 재조회만 한다. 기존 CSV·초안·목 편집본을 덮지 않는다. 202 이후 확인 중은 명시 재조회·복귀 때 02로 갱신하고 자동 재발송하지 않는다. 같은 M/A의 다른 로그인 세대는 현재 권한으로만 결과 확인, 과거 실행 재개 불가. 재가입 M은 과거 결합을 읽지 못한다. 키만 있으면 조회만, 키 유실·새로고침·다른 탭에서 내역 금액·주소만으로 결합을 증명하지 못하면 미확정 안내와 업무 대조 후 중단한다. 400/403·이탈·Abort가 과거 확정의 반증은 아니다. 상태가 나중에 바뀐 문서에 과거 202/200/201의 상태·잔액·판본을 덮어쓰지 않는다. 02가 실패해도 공급자 재시도나 입금 추가를 유도하지 않는다. 12를 호출하는 요구는 INV-008이다. LED-002에는 입금별 공개 query port만 공급하며 장부의 경계 이동·재조회에서 이 명령을 실행하지 않는다.
- **FE 전환**. route는 D와 검증한 출발지만, Provider가 mock/live와 접근 세대, hook이 query/mutation과 입력, adapter가 DTO·오류 변환을 맡는다. component에서 직접 HTTP 호출하지 않는다. 목은 copyInvoice 전체와 publish를 반환한다. live는 위 최소 결과만 기록하고 재조회 전까지 새 쓰기를 잠근다. 확정 뒤 GET 실패는 저장됨/최신 정보 조회 실패로 따로 표시한다. 이전 이력과 최신 판본이 뒤섞인 성공 행을 조립하지 않는다. 11 성공 뒤 현재 detail로만 이전 R의 편집기·초기값을 교체한다. 12의 billing.received는 세 언어 모두 당시 미입금액을 안내한다. 원 201의 invoice.balanceMinor를 사용하고 receipt.amountMinor나 이후 조회한 누계를 대입하지 않는다. 이미 더 새 R을 표시 중이면 과거 결과 알림으로 덮지 않는다. 12 실패 시 최초 입력·기존 잔액 표시를 보존하고 충돌한 낡은 잔액으로 제출하지 않는다.
- **취소·접근성**. 확인 Back은 같은 입력, 변경 없는 Retry는 같은 의도다. 닫기·Escape는 해당 로컬 초안 취소이며 서버 예약 취소는 11만 수행한다. 저장 중 추가 입력·이중 클릭은 동기 차단한다. 닫기·브라우저 뒤/앞·동일 URL 새 방문·다른 D·설정/수납 화면 전환은 controller 중단과 방문·모달·단계 세대 폐기를 함께 한다. 성공·실패·finally·이전 Retry·알림·reset/publish 모두 계정/W/M·세션·D·방문·열기·단계·시도 일치 때만 반영한다. 확정 추적과 보이는 폼을 분리하고 동일 접근 범위에서 남은 키는 재진입 때 확인한다. 회수·전환 시 민감 초안·query·미리보기·Object URL을 정리한다. IME 조합·229·compositionend 직후 Enter를 막고 언어 변경에는 원문·ID·오류 위치 유지, 첫 오류 입력→실패 alert, Back→입력, 닫기·성공→유효 진입점 순으로 내부 초점만 복귀한다. 이미 외부로 옮긴 초점을 빼앗지 않는다. 좁은 폭·확대·키보드에서 확인/오류와 재시도를 검증한다. 재조회 중 진입점이 상위 fieldset으로도 비활성이면 제목에 초점을 보관하고 실제 :disabled가 풀린 뒤 복귀한다. 구독 차단 창에서 수납 설정으로 갈 때는 두 Dialog를 겹치지 않고 부모가 계속 존재하는 Invoice actions 버튼을 복귀점으로 소유한다. 오류와 label은 aria-describedby로 연결하고 모션 축소·명시적 버튼 타입·아이콘 이름을 유지한다.

**어댑터와 보안**. 입력·확인 중인 폼과 제출 추적을 구분한다. 10·12는 열 때 D·R, 최초 유효 확인 때 원문·키를 고정한다. 11은 열 때 L까지 고정한다. 화면에서 보이는 예약과 고정 L이 다르면 닫고 새로 확인한다. 전송 뒤 실패가 불명인 동안 수정안은 이전 요청과 분리하고 전송하지 않는다. 같은 방문의 확정 실패는 입력을 유지하고, 취소한 초안은 복원하지 않는다. 다른 화면으로 이동해도 동일 인증 범위의 휘발 추적은 폼과 독립시켜 이전 응답이 새 화면의 입력·알림·초점을 바꾸지 못하게 한다.

- 연락처 경계에서 허용하는 이름·주소라도 제목과 함께 메일 헤더로 사용할 때는 C0·DEL·CR/LF를 거절한다. 전송 문자열을 덧붙여 헤더를 만들지 않는다. 본문은 원문으로 보존하고 공급자용 MIME 인코딩은 승인 규격에서만 수행한다. 문자 제한·전송 길이는 T1부터 검사한다. 현재 값이 변경된 경우 관찰 실패, 잠근 값과 같지만 헤더 부적합이면 400 VALIDATION_FAILED다. 실제 경로의 검증 근거가 없으면 503으로 닫는다.
- 12는 원문 `0010.00`·`  1차  `·false·`편집 중`을 구조 검증 후 원문 지문에 결합한다. B에는 1000cent·`1차`·false·빈 문구를 남긴다. 02 O 이력에 금액·일자·수단·메모·통지 의도만, 장부에는 입금일·금액과 출처만 보인다. 숨긴 message의 오류도 누락하지 않고 체크박스 옆에서 안내해 수정할 수 있게 한다. 지문·보호 기록에 원문을 추가로 적지 않는다.
- 02 이력의 수신 주소와 입금 메모는 현재 O 이력 표시 용도에 한정한다. 다른 O도 같은 업무 이력은 보지만 원 명령 결과는 보지 못한다. 10의 발송 제목·본문과 12의 고객 메시지는 O에게도 응답하지 않는다. 대시보드에는 이메일·메모·고객 메시지 없이 실제 사건 종류와 허용 문서만 인계한다. 예약 접수 시각·내부 취소 시각·실제 발송 확인 시각을 섞거나 대기/불명을 발송 완료로 표시하지 않는다.

| 동작 | event key 접두와 수준 | 구현 이후 검증할 실패·경합 |
| --- | --- | --- |
| 10 | onehand.invoice.deliver.accepted · INFO, onehand.invoice.dispatch.received/sent · INFO, .unknown · WARN | 주소 바뀜·중복·실제 파일 교체·카드 토글·자정·동시 최초 시간 점유·제출 허가 전후 사망·부분 접수·늦은 성공 |
| 11 | onehand.invoice.cancelSchedule.succeeded · INFO | 취소 대 실행·취소 두 번·기존 발송 후 예약 취소와 새 예약·접근 회수·옛 200 소실 |
| 12 | onehand.invoice.receipt.succeeded · INFO | 동시 동일/다른 키·막판 1cent·전액 뒤 추가·메모 경계·B/이력 INSERT 장애·첫 결과와 현재 장부 |
| 02 result | onehand.invoice.actionResult.read · INFO | 미관찰 뒤 늦은 T1·실행/조회 경계·세대 변경·키 유실·GET 실패·만료·세 동작의 원 결과 복구 |

표의 마지막 점 뒤 단어를 바꿔 명령 재생은 .replayed INFO, 각 요청 실패는 .failed로 예상 거절 WARN·내부 장애 ERROR를 남긴다. 반복 불명·증거 충돌·복원 불일치는 ERROR로 운영 확인한다. 이벤트는 requestId·동작·안전한 상태 분류·지연·오류 코드만 허용한다. 토큰·자격·헤더 값·연락처·제목·메시지·메모·금액·파일명·URL·외부 증거/키·공급자 원문을 로그·추적·예외에 넣지 않는다. 업무 이력은 본문 대신 보호된 대상·행위자·판본·결과 참조를 같은 T에 기록한다. 접속 거절 등 보안 기록과 진단 로그는 성공 이력과 구분한다. C09·10, BE/FE의 실제 기능·권한·경합·복구 이유 한글 주석과 DB01~08의 물리 설명을 적용한다. 실제 controller에는 `// 역할 :`·`// API :`, 한글 `// 기능 :` 및 번호 단계로 인가·잠금·대사 조건을 남긴다. FE hook·handler·adapter는 `// 기능 :`와 필요한 이유·의미를 기재하고 비동기 부작용에 이름 있는 함수를 쓴다. 기존 ref 폼을 새 API의 상태로 공유하지 않는다. 신규 복잡 폼의 RHF/Zod, TanStack Query 범위, 공통 HTTP client와 mock/live 독립 모드 검증을 인계한다. 공급자 경로 변경·발신 차단과 독립된 읽기/이력 복구를 검증하고, 기간별 키 유지·TLS·최소 DB 역할·보관 암호화·운영 비밀 주입 실패 시 해당 경로를 닫는다. 잘못된 실행 모드·개발 fixture 노출·mock 자동 대체·이중 저장을 금지한다.

<a id="payment-wire"></a>
## 5-20 · 온라인 수납 연결·카드 설정

2026-12-27 KST · **draft · [5-20 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](../../EXECUTION_PLAN.md#stage5-20-review-20261227)** · [5-20 작성·자체 점검](../../EXECUTION_PLAN.md#stage5-20-draft-20261227) · [D09 연결 사전](../DB-SCHEMA/PAYMENT_CONNECTION.md) · [Q-027 및 잔여](../../OPEN_QUESTIONS.md#payment-open). 01~06은 5-17, 07~09는 5-18, 10~12와 02 결과는 5-19의 기존 상세 draft다. 13~16은 PaymentConnection application이 조정하는 User Web 신규 계약이며 기존 전용 HTTP가 없다. 실제 공급자 경로는 비활성이다. 아래 예시는 허용 조건을 충족한 경우의 합성 자료다.

### 공통 요청·보안·결과 규격

[공통 C01~14](COMMON.md)와 [5-4 접근](../DB-SCHEMA/WORKSPACE_TEAM.md#access)을 적용한다. **각 요청에서 별도로 허용한 필드만** 받는다. 표의 모든 필드가 필수·non-null·기본값 없음이며 null/생략 가능은 각 행에 명시한다. Id는 소문자 표준 UUID 문자열, R은 0..2147483647 JSON 정수, at은 UTC ISO 밀리초 Z다. 요청 기대값은 해당 자원의 실제 조회값이다. R의 형식 범위를 넘으면 400, R 범위 안이지만 실제 증가 여유가 없으면 신규 확정은 503 SOURCE_NOT_READY다. ID와 enum은 trim·대소문자 변환 없음, boolean은 JSON true/false만 허용한다.

| DTO 공통 위치 | 필드와 wire 값 | 검사와 목적 |
| --- | --- | --- |
| path | workspaceId:Id(W), 15만 attemptId:Id(T) | 단일 경로 필수, 다른 W/타인 T는 404. 빈 경로는 라우팅 실패, 형식 오류 400 |
| header | Authorization Bearer, X-Workspace-Membership:Id(M), X-Membership-Revision:십진 R 한 개씩 | App 로그인과 NAV-01의 현재 소속 기대값. 누락 bearer는 401, 잘못된 업무 헤더는 400. 제한 인증·외부 token·cookie 자격 불가 |
| header | 14~16 Idempotency-Key:UUID v4, 13 result만 X-Payment-Result:원 키 UUID v4 | 서로 배타·한 개 필수. 다른 view·X-Invoice-Result·X-Invoice-Settings-Result·replaceIntent 금지. 키는 URL/본문/브라우저 기록·query key·추적에 넣지 않는다 |
| header | X-Request-Id 선택, 14~16 Content-Type:application/json | [C03](COMMON.md#wire)·[C09](COMMON.md#observability). 서버가 검증·생성한 요청 ID를 응답, 추적 실패로 명령 재실행 금지 |
| query / body / cookie | 13만 view, 14~16 query 없음·JSON 객체 하나. cookie 사용/발급/교체 없음 | 원시 UTF-8·중복 JSON 키/단일 헤더/query·prototype 키·잘못된 인코딩·NUL·고립 surrogate를 파싱/변환 전에 거절한다. 배열·숫자 문자열·부호/지수 판본·소수·공란·미지 필드·타입 강제 변환 금지 |
| response | JSON 객체, Cache-Control: no-store | 업무 성공/오류 모두 동일. 허용 User Origin만, preflight에서 GET/POST/PUT과 위 헤더를 허용하고 X-Request-Id를 expose한다. CORS 허용만으로 인증하지 않는다. cookie 없이 bearer를 쓰고 교차 출처 요청의 Origin 검사, 외부 경로로 헤더 전달 금지 |

현행 [BE 차이](../../EXISTING_BACKEND.md#payment-baseline)를 전제로 raw 처리 → AuthGuard·resolver → 전역 ValidationPipe와 ParseUUIDPipe, 빈 query/body는 EmptyRequestPipe 및 원시 무본문 검사 → controller의 닫힌 DTO → application → 명시 mapper다. 업무 상태는 순수 domain, 현재 자격과 원본·transaction·결과 순서는 application, DB·제한 공급자 검증·logger 구현은 infrastructure다. Auth.CurrentSession·Workspace.RequireAccess와 공개 query를 조립하며 controller가 직접 저장하지 않는다. domain은 Nest에, domain/application은 Prisma·HTTP·SDK·구체 logger나 설정에 의존하지 않는다.

| 현재 접근 | 13 표시와 관리 | 14~16 및 확인 |
| --- | --- | --- |
| 일반 가입 활성 Owner, N+O | 표시와 관리. 다른 Owner 진행은 점유 여부만 | 14·16 가능. 15는 원 M/A·사용자·시도·소속 판본·로그인 세대까지 일치. result는 원 M/A와 현재 O로 조회 |
| N인 비초대 일반 소속 | 목록 배너·현재 카드 표시와 읽기 전용 설정. 공급자 계정 정보·시도·관리 DTO 없음 | 변경·결과 불가 |
| 초대 Partner / Collaborator | 전체 또는 선택 프로젝트 J가 있어도 N 불충족 | 후보·기존 키·직접 URL 모두 거절 |
| 미가입·대기·만료·회수·정지·다른 W·플랫폼 ADMIN만 보유 | 업무 권한 없음 | 거절, 새 소속으로 옛 T나 K에 접근 불가 |

사람 A 누락·복수·기존 역할 매핑 불명은 임의 보충하지 않는다. 13은 공간 단위이며 D·P 입력이 없다. 문서·활동 조회에는 별도 N/J와 해당 업무 권한이 필요하다. Dashboard는 연결된 상태에서 보이는 로컬 안내뿐이다. 실제 이메일·외부 ID·자격·공급자 계정 접근 URL은 Owner에게도 반환하지 않는다. 미확인 역할은 403, 필요한 사람 A의 누락·복수는 원본 손상으로 503 READ_FAILED(기존 명령 귀속을 확인할 수 없으면 RESULT_UNKNOWN)다. status에서 현재 목의 Stripe 연결 문구는 단일 허용 경로의 정적 표시다. live는 확인된 연결 표시만 쓰며 실제 브랜드 문구는 승인 경로에 한한다. 표시용 DOM에도 내부 연결 ID를 요구하지 않는다.

모든 쓰기는 [D09 4~5절](../DB-SCHEMA/PAYMENT_CONNECTION.md#commands)의 T1 최초 결합과 T2 내부 확정이다. 키 영역은 W/M 공용이고 operation·대상·기대값·비밀이 아닌 선택을 결합한다. 원 결과 확인은 현재 접근을 먼저 확인한 후 만료 → 보존 규격·키·입력 일치 → 최초 응답 → 미완료 재개 순이다. 성공 재생에는 이미 소모된 단계·옛 R·카드값·현재 공급자 가동을 다시 요구하지 않는다. 13~16 모두 단건이며 검색·필터·정렬·페이지·합계·파일·내보내기 없음이다. 다음 HTTP 예시는 공통 bearer·소속·판본과 JSON 본문의 Content-Type을 표에서 상속하며 실제 자격은 생략한다. 모든 요청에 credentials를 보내지 않고(브라우저 credentials=omit) refresh cookie를 이 업무에서 읽거나 갱신하지 않는다. 각 새 의도는 현재 방문에서 생성한 암호학적 난수 UUID v4를 쓴다. 별도 결과 API와 공용 GET을 비교해 같은 W·현재 주체를 검증하고 원 키만으로 식별 가능한 13 result를 채택했다. 원 키를 함께 보내는 교차 view·복수 헤더와 한 요청의 복수 행동은 모두 거절한다.

<a id="api-invoice-13"></a>
## API-INVOICE-13 — 온라인 수납 연결·카드 설정 읽기

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009) · [REQ-INV-006](../../FUNCTIONAL_SPEC.md#fn-req-inv-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-006) · [REQ-INV-001](../../FUNCTIONAL_SPEC.md#fn-req-inv-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-001) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-INV-008](../../FUNCTIONAL_SPEC.md#fn-req-inv-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-008)
- `GET /api/workspaces/:workspaceId/payment-connection` · 200 · R, [짧은 공유 잠금](../DB-SCHEMA/PAYMENT_CONNECTION.md#atomic). PaymentConnection.Read가 한 목적만 조립한다. Body: 없음. GET은 인증 단계 진행·만료 확정·초기화·코드 발급·외부 확인을 실행하지 않는다.

| PaymentReadRequest 위치 | 허용값 | 직접 소비자와 필요한 최소 결과 |
| --- | --- | --- |
| query view | banner | N, /app/invoices 목록 최초 표시·복귀. 미연결 배너를 결정한다 |
| query view | status | N, 문서 상세·편집, 내부 고객형 미리보기, 구독형 Record Payment 안내, 비Owner 읽기 전용 Payment Methods. 카드 표시에만 사용한다 |
| query view | manage | N+O, 연결창 열기·복귀·14~16 확정 후 현재 상태 확인. 다른 주체의 단계 인계 금지 |
| query view + 전용 header | result + X-Payment-Result | 현재 N+O·원 M/A, ID가 없는 14·15·16 응답 소실 복구. 추가 action·대상·비밀값을 받지 않는다 |

| PaymentReadResponse 필드 | 타입·필수 조건 | 출처·의미 |
| --- | --- | --- |
| view | 요청 enum 그대로 | 분기 밖 필드 제외. 합본 또는 권한만으로 구분하면 표시용 GET에서도 인증 진행을 노출한다 |
| banner.connected | boolean | C의 확인된 연결 여부. C 부재 또는 시도만 있으면 false, Off도 true |
| status.connected, status.cardEnabled | boolean 각 하나 | C의 확인 여부와 현재 cardPayments. 미연결이면 false/false다. true/false와 true/true 구분 |
| manage.generation, serverTime (일반형) | R, at | 마지막 시작 순번(미시작 0), 잠금 후 현재 시각. 현재 연결 R과 무관하다 |
| manage.connection | null 또는 {id:Id,provider:"stripe",revision:R,cardEnabled:boolean} | 미연결은 null. 승인 범위의 표시 기호와 실제 연결만 노출한다. `id`는 내부 connectionId다 |
| manage.busy, activeAttempt | boolean, null 또는 아래 AttemptView | 일반형에서 열린 T가 있으면 busy=true. 같은 실행 문맥에서만 T를 노출한다. 타 Owner·재로그인·판본 변경이면 busy만 true. false면 반드시 null |
| manage.lastAttempt | null 또는 {id:Id,version:R,state,reason} | 활성 건이 없고 마지막 generation이 원 실행 문맥에 속할 때만 해당 종결 T 요약. COMPLETED·CANCELLED·FAILED·EXPIRED, reason은 [안전한 분류](../DB-SCHEMA/PAYMENT_CONNECTION.md#states) 또는 null. 새 시도가 시작된 뒤 옛 종결 상세를 추측하지 않는다 |
| AttemptView | id:Id, version:R, state, nextAction, externalPending:boolean, expiresAt:at 또는 null, resendAt:at 또는 null, validUntil:at 또는 null, deadline:at | state는 [미종결 T enum](../DB-SCHEMA/PAYMENT_CONNECTION.md#states) 그대로. WAITING만 도전 시각, READY만 증명 상한, 나머지는 null. 종료·기한의 효력은 서버가 판단한다 |
| nextAction | wait / verify / resend / restart / complete / reconcile | STARTING·VERIFYING·RESENDING은 wait, WAITING은 verify(만료 시 resendAt이 있으면 resend, 없으면 restart), 유효 READY는 complete. 열린 X가 UNKNOWN/LOOKUP, STOPPING·HOLD는 reconcile. verify를 선택할 수 있는 WAITING에서도 resendAt 도래 시 별도 재요청 허용. 아래 우선순위로 기한과 미결을 판정한다. 재시작은 종결 확인 뒤에만 허용 |
| externalPending | boolean | 미종결 X 또는 외부 수습 중이면 true. 기존 연결의 활성값과 별개다 |

| result 전용 PaymentResult | 반환 필드 | 복구 순서 |
| --- | --- | --- |
| unobserved | view, state | K 없음. 원 요청이 늦게 도착할 수 있다. 미접수 확증으로 사용 금지 |
| bound | view, state, operation, canResume:boolean | operation은 [K enum](../DB-SCHEMA/PAYMENT_CONNECTION.md#commands). canResume은 실행 기한 안의 같은 실행 세대·M 판본과 검증 키로 executionHash가 맞는지까지다. 원 입력 보유·현재 T·공급자 처리 가능성을 보증하지 않는다. true여도 원 요청만 재제출한다 |
| closed | view, state, operation | 이미 마감 또는 실행 기한 이상. GET에서는 투영만 하고 K 갱신 없음 |
| applied | view, state, operation, httpStatus:200/201/202, result:원 성공 객체 | 최초 내부 응답을 그대로 구성한다. 원래 202는 계속 202로 보고 현재 진행은 manage에서 확인한다. 이미 새 T가 존재해도 과거 취소를 새 T에 적용하지 않는다 |
| 확인 기한 이상 / RETIRED | 410 RESULT_EXPIRED | 기한·권한은 결과보다 먼저 본다. 미확인 규격·원장 손상은 503 RESULT_UNKNOWN. 재생과 재시작 금지 |

정상 예시는 같은 W의 서로 다른 시점 또는 대안에서 각각 `?view=banner`, `?view=status`, `?view=manage`를 조회하는 경우다. 세 번째는 시작 뒤 첫 단계가 준비된 상태다. 네 번째는 완료 후 16까지 적용한 관리 응답이다. 승인된 동일 주체 재확인 조건에서만 카드 Off와 대기 중인 시도가 공존할 수 있다. result 예시 네 가지는 각기 다른 의도다. 표시한 헤더는 첫 BEGIN에 대응한다.

```json
{"view":"banner","connected":false}
```

```json
{"view":"status","connected":true,"cardEnabled":false}
```

```json
{"view":"manage","restricted":false,"generation":1,"serverTime":"2026-12-27T08:00:10.000Z","connection":null,"busy":true,"lastAttempt":null,"activeAttempt":{"id":"a0000000-0000-4000-8000-000000000001","version":1,"state":"WAITING","nextAction":"verify","externalPending":false,"expiresAt":"2026-12-27T08:10:00.000Z","resendAt":"2026-12-27T08:01:00.000Z","validUntil":null,"deadline":"2026-12-27T08:30:00.000Z"}}
```

```json
{"view":"manage","restricted":false,"generation":1,"serverTime":"2026-12-27T08:03:00.000Z","connection":{"id":"c0000000-0000-4000-8000-000000000001","provider":"stripe","revision":1,"cardEnabled":false},"busy":false,"activeAttempt":null,"lastAttempt":{"id":"a0000000-0000-4000-8000-000000000001","version":4,"state":"COMPLETED","reason":null}}
```

```http
GET /api/workspaces/10000000-0000-4000-8000-000000000001/payment-connection?view=result
X-Payment-Result: d0000000-0000-4000-8000-000000000001
```

```json
{"view":"result","state":"applied","operation":"BEGIN","httpStatus":201,"result":{"attemptId":"a0000000-0000-4000-8000-000000000001","version":0,"state":"STARTING"}}
```

```json
{"view":"result","state":"unobserved"}
```

```json
{"view":"result","state":"bound","operation":"CARD","canResume":false}
```

```json
{"view":"result","state":"closed","operation":"VERIFY"}
```

C.holdAt에서는 banner와 status가 503 READ_FAILED다. manage는 제한 응답만 가능하며 그 귀속·시도조차 안전하게 읽을 수 없거나 자료 유실·손상으로 일관된 조회가 불가능하면 503 READ_FAILED다. 읽기 실패는 미연결 배너·Off·설정 초기화로 해석하지 않는다. 13 result는 원 요청 본문이 없어서 지문 불일치를 판정하지 않는다. 입력 불일치 409는 원 명령 재제출에서만 가능하다. 잠금 대기 중에는 409 OPERATION_PENDING으로 확인을 잠시 보류한다.

<a id="payment-limited"></a>
#### 관리 응답의 구분과 안전한 중단

`manage.restricted`는 필수 boolean이다. false면 위 일반형 모든 필드를 반환한다. true는 C.holdAt이 있고 원 공간과 시도 귀속은 정상인 경우만 가능하다. 이때 200의 필드는 아래 네 개뿐이다. 해당 연결의 유무·세대·카드값·기한·마지막 결과를 채우거나 null로 가장하지 않는다.

| 제한형 필드 | 값과 소비 조건 |
| --- | --- |
| view, restricted | "manage", true. 연결 판단 불가 안내를 표시한다. 기존 표시·관리 캐시를 폐기하고 시작·진행·완료·카드 스위치를 막는다 |
| busy | boolean, 미종결 T 존재 여부. 타 Owner나 재로그인은 이 값까지만 알 수 있다 |
| activeAttempt | busy이고 동일한 유효 원 실행 문맥이면 {id:Id,version:R,state:미종결 T,canCancel:boolean}, 그 외 null. STOPPING·HOLD이면 false로 대사 중을 표시한다. 그 외에는 본인이 해당 판본에 중단을 요청할 수 있다. 안전한 즉시 종료를 보증하지 않는다 |

예를 들어 최초 연결을 확인하는 동안 이전 외부 효과에 관한 검증된 상충 증거로 공간이 격리된 경우다. 동일 T의 일반형과 제한형을 합치지 않는다.

```json
{"view":"manage","restricted":true,"busy":true,"activeAttempt":{"id":"a0000000-0000-4000-8000-000000000001","version":2,"state":"VERIFYING","canCancel":true}}
```

- banner와 status가 같은 N이어도 목록에는 카드값이 필요 없다. 관리와 결과는 각각 현재 업무와 원 키 단건을 보며 권한·잠금·캐시가 다르다. banner/status에는 사람 A·원 실행 세대를 추가로 요구하지 않는다. manage·result와 변경은 정확한 사람 A까지 확인한다. 다른 Owner의 T를 직접 지목한 15는 404, 본인의 원 실행 세대가 바뀐 신규 진행은 403이다.
- 일반형은 잠금 뒤 **동일 serverTime**으로 계산한다. STOPPING·HOLD 또는 UNKNOWN·LOOKUP이면 reconcile이 먼저다. 다음은 deadline 도래, READY의 validUntil 도래, 재요청 불가 WAITING 만료다. 미결이면 reconcile, 그 외 restart 안내만 가능하다. 아직 T가 열려 있으면 14를 막고 명시 중단 또는 서버 마감을 기다린다. 그 뒤에만 일반 단계의 wait·verify·resend·complete를 쓴다. WAITING에서 resendAt=null이면 만료돼도 재요청하지 않는다. externalPending은 열린 X 또는 STOPPING·HOLD에만 true다. nextAction은 다음 화면 안내다. 일반·제한형 모두 STOPPING·HOLD 외 미종결 상태는 명시 중단을 별도로 요청할 수 있다.
- result는 제한형과 독립이다. ID·버전이 유실됐으면 manage로 현재 원 시도만 복원한다. 원 키로 찾은 과거 attemptId만으로 현재 버전을 추측하지 않는다. 다른 Owner·새 로그인에는 대리 취소 버튼을 노출하지 않고 [서버 마감](../DB-SCHEMA/PAYMENT_CONNECTION.md#states)으로 넘긴다. C의 격리 표시를 세우거나 해제하는 사용자 API는 없다.

- 원격 경로가 나중에 철회되거나 제한된 경우 전진 안내를 실행 권한으로 해석하지 않는다. 화면은 해당 동작의 SOURCE_NOT_READY 뒤 그 단계의 자동 재호출을 중지한다. 15 cancel은 원 실행 문맥·현재 T 판본과 중단 가능 상태를 확인하되 C 격리, 원격 경로 철회, 도전 기한 만료만으로 거절하지 않는다. 서비스가 먼저 중단했으면 최신 상태로 복귀한다. 같은 키의 이전 결정은 현재 상태보다 먼저 복원한다.
- 생성 전 실제 부재와 다른 공간의 ID를 구분하려고 타 공간을 조회하지 않는다. 16에서 현재 W가 미연결이면 어떤 형식상 유효한 ID에도 409 STATE_CONFLICT, 연결이 있되 ID가 다르면 404다. 13의 상태 표시·관리 조회는 원본 오류를 READ_FAILED, 실행 전 필수 자료 손상은 SOURCE_NOT_READY, K 자체 복구 불가는 RESULT_UNKNOWN으로 구분한다.

<a id="api-invoice-14"></a>
## API-INVOICE-14 — 수납 연결 시도 시작

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009)
- `POST /api/workspaces/:workspaceId/payment-connection-attempts` · N+O · T/E/H. PaymentConnection.Begin은 Connect의 첫 유효 클릭 한 건으로 새 T와 후속 준비를 접수한다. 기존 목의 FE 발급 attemptId와 live 제출 키는 다르다.

| PaymentBeginRequest body | 타입·허용값 | 소비·거절 |
| --- | --- | --- |
| provider | "stripe" | 현행 단일 표시 대상과 서버 허용 대상의 일치를 검사하는 기호. 실제 공급자 지명/인증 규격은 미확정이다. PayPal 비활성, 임의 이름·계정·자격 거절 |
| expectedGeneration | R | manage에서 읽은 시작 순번. 0 포함 필수, 신규 1 이상은 서버 할당. 임의 원격 URL·클라이언트 attemptId·accountId·email 금지 |

| PaymentBeginResponse 201 | 타입 | 의미 |
| --- | --- | --- |
| attemptId, version, state | Id, 0, STARTING | W당 첫 미종결 시도와 X START의 내부 접수. 공급자 인증·계정 연결 성공은 포함하지 않는다 |

1. W의 관리 접근과 결합을 확인한다. 이전 성공은 최초 T를 반환한다. 신규는 승인된 서버 경로·고정 복귀·활성 시도 부재·기대 generation을 확인해 T1에 묶는다. 현행 연결 UI는 미연결에서만 시작한다. C에 확인된 연결이 있으면 **같은 계정 재확인이 입증된 허용 경로** 외에는 STATE_CONFLICT다. 현재 그 경로의 제공 근거가 없어 연결된 공간의 직접 POST도 차단한다. 저장소 시험에서 다른 계정이 같은 ID를 쓰는 동작을 운영 계정 선택·교체로 열지 않는다.
2. T2에서 첫 부모 또는 C를 보호하고 현재 경로·주체·세대를 재검사한다. [C·T·X·K와 필수 이력](../DB-SCHEMA/PAYMENT_CONNECTION.md#atomic)을 함께 확정한다. 준비 전 실패는 접수와 구분하고 201 소실 시 원 키부터 조회한다. active 점유 409 ATTEMPT_ACTIVE, 후발 판본 409 REVISION_CONFLICT, 미승인 공급자 503 SOURCE_NOT_READY. 구성된 경로를 다른 계정이나 공급자로 자동 대체하지 않는다.
3. 13 manage에서 다음 허용 행동을 받는다. 현재 계약은 임의 safeRedirect를 반환하지 않는다. 외부 이동이 실제 필요하면 서버가 허용한 목적·정확한 origin/path·상관·만료·한 번 사용·복귀 방식을 공급자 규격과 확정한 뒤 별도 계약 변경이 필요하다.

기존 고정 returnPath는 사용자 선택이 없어 요청에서 제외했다. `/app/invoices?view=payments`는 필요할 때 쓰는 내부 허용 목적지다. 문서 위에서 연 창은 현재 방문과 로컬 진입점을 보존한다. 원 경로·returnPath·safeRedirect·URL 변형이나 추가 키는 400이다. provider는 사용자가 본 유일한 연결 대상을 서버가 다른 대상으로 해석하지 않도록 일치 검사만 한다. 기존 목 인자를 직렬화하거나 이전 합본 초안의 body를 허용하지 않는다. T1에 보존한 scope·routeVersion이 바뀌면 T2는 새 경로로 실행하지 않는다. draft로 미배포인 규격 1을 함께 정정했다. 실제 구 결합이 발견되면 구 reader와 재현 가능한 판본 매핑 없이는 전환하지 않는다.

```http
POST /api/workspaces/10000000-0000-4000-8000-000000000001/payment-connection-attempts
Idempotency-Key: d0000000-0000-4000-8000-000000000001
```

```json
{"provider":"stripe","expectedGeneration":0}
```

```json
{"attemptId":"a0000000-0000-4000-8000-000000000001","version":0,"state":"STARTING"}
```

<a id="api-invoice-15"></a>
## API-INVOICE-15 — 수납 연결 진행·재요청·취소

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009)
- `POST /api/workspaces/:workspaceId/payment-connection-attempts/:attemptId/actions` · N+O+원 실행 문맥 · PaymentConnection.Progress. 사용자가 실제 확인·재요청·복귀 완료·중단을 선택한 현재 단계 하나만 진행한다. 15는 공급자가 호출하는 callback이 아니다.

| PaymentActionRequest body | 허용값 | 규칙 |
| --- | --- | --- |
| action | "verify" / "resend" / "complete" / "cancel" | 다른 action과 조합 금지. 원문 code·proof·nonce·token·계정·단계·외부 URL·성공 flag 금지 |
| expectedVersion | R | T의 현재 version, 0 허용. 다른 T·W·소속의 동일 숫자로 대체 불가. cancel도 현재 ID와 판본을 함께 고정 |

| 사용자 행동과 transaction | 확인 순서와 저장 | PaymentActionResponse |
| --- | --- | --- |
| verify · T/E/H | WAITING·유효 단계와 제한 확인 → T1 결합 → T2 판본 재확인 후 VERIFYING + X VERIFY + K. 사용자 확인 **결과를 서버가 검증하도록 요청**한다. 사용자 클릭만으로 인증하지 않는다 | 202 {attemptId:Id,version:R,state:"VERIFYING"} |
| resend · T/E/H | 재요청 가능한 WAITING과 현재 기한·누적 제한 확인 → 같은 순서로 RESENDING + X RESEND + K. 제출 이후 확인된 새 기한만 반영한다 | 202 같은 세 필드, state="RESENDING" |
| complete · T | READY와 유효 증거 확인 → T1 → T2에서 현재 권한·대상·증거와 원 scope 및 기한을 DB에서 재검증 → C 최초 생성값 또는 같은 계정 갱신·T 종결·K. 재인증해도 당시 **최신** Off 유지 | 200 같은 세 필드, state="COMPLETED", connection:{id:Id,revision:R,cardEnabled:boolean} 필수 |
| cancel · T 또는 T/E/H | 현재 미종결 T를 확인하고 T1/T2로 중단을 기록한다. 허가 전이거나 효과 없음 확증이면 즉시 종결, 미해결이면 STOPPING과 대사. C·카드 유지. HOLD/STOPPING·종결에 새 취소 금지 | 200 같은 세 필드, state="CANCELLED" 또는 중단 의사만 202 state="STOPPING" |

모든 적용 응답의 version은 expectedVersion+1이며, complete 외에 connection 키는 없다. 외부 판정이 이후 T를 갱신해도 **원 HTTP 응답**은 바뀌지 않는다. 202 뒤에는 현재 T를 13 manage로 읽고 pending 단계에서는 verify/resend를 재실행하지 않는다. 사용자 요청과 X·E 판정의 rollback 및 남는 값은 [전이표](../DB-SCHEMA/PAYMENT_CONNECTION.md#states)와 [외부 처리](../DB-SCHEMA/PAYMENT_CONNECTION.md#external)에 따른다.

- 만료/재요청 불가/다른 단계는 409 ATTEMPT_EXPIRED / STATE_CONFLICT, 구 판본은 409 REVISION_CONFLICT, 아직 재요청 대기·시도 제한은 429 RATE_LIMITED, 완료에서 다른 공급자 대상이 확인되면 409 TARGET_MISMATCH다. 격리에는 별도 검증과 확정이 필요하다. 공급자 측 거절·지연·미확정은 이미 202를 반환한 K를 4xx로 바꾸지 않는다. 안전한 실패/종료 사유와 진행 여부는 13에서 확인한다. 한도는 공급자가 관리하는 유효 단계·오류/재발급 결과와 서버 접근 제한을 모두 확인한다. 권한·기한·발급 세대·시도 제한을 새 요청이나 새로고침으로 초기화하지 않는다. 요청 제한에 필수인 보안 집계는 비밀 없는 전용 범위·기간·오류 유형만, OneHand 직접 코드 비교/횟수 표는 두지 않는다. 공급자가 필요한 누적 제한을 보증하지 못하면 승인 전 보류한다.
- **복귀 경계**. 서버가 확인할 수 있는 승인 흐름만 후보로 두었다. 외부 증거가 없으면 complete 거절이다. 별도 callback·webhook·승인 이동과 서명/토큰 교환이 필요한지는 Q-027에서 정한다. 필요한 경우 수신자 인증·원 X 결합·중복/역순·현재 권한·비밀 폐기·대사·경로 소유를 추가하고 대응표를 다시 검토해야 한다. 현행 4개로 실제 외부 왕복까지 지원한다고 보지 않는다.

현행 네 HTTP의 확인은 사용자가 공급자 측에서 승인한 단계의 결과를 서버가 원 작업과 대조할 수 있고, 이동 URL·브라우저 비밀·자체 코드 확인을 요구하지 않는 경우에만 성립한다. 현재 가상 6칸을 live verify와 연결해 입력을 버리고 성공으로 처리하지 않는다. 확인 방법·승인 근거가 없으면 14 및 신규 외부 진행은 503 SOURCE_NOT_READY다. 별도 callback·webhook을 임의 등록하지 않는다. Q-027에서 필요성이 입증되면 PaymentConnection이 사용자 bearer와 별개인 발신자 검증·일회 상관·[E 중복과 원자적 판정](../DB-SCHEMA/PAYMENT_CONNECTION.md#event-proof)을 소유한다. 브라우저 복귀만으로 E를 만들 수 없다.

다음은 위 T의 판본 1에서 갈라지는 별도 사례다. 각 새 동작마다 다른 제출 키를 보낸다. verify의 외부 확인으로 READY 3이 되면 complete, 재요청 또는 취소는 각각 최초 WAITING에서 시작한다. 즉시 취소 사례는 이전 단계가 독립 인증으로 끝나 후속 효과가 없다고 확인된 경우다. 마지막은 VERIFYING 2에서 이미 외부 허가가 난 경우다.

```http
POST /api/workspaces/10000000-0000-4000-8000-000000000001/payment-connection-attempts/a0000000-0000-4000-8000-000000000001/actions
Idempotency-Key: d0000000-0000-4000-8000-000000000002
```

```json
{"action":"verify","expectedVersion":1}
```

```json
{"attemptId":"a0000000-0000-4000-8000-000000000001","version":2,"state":"VERIFYING"}
```

```json
{"action":"resend","expectedVersion":1}
```

```json
{"attemptId":"a0000000-0000-4000-8000-000000000001","version":2,"state":"RESENDING"}
```

```json
{"action":"complete","expectedVersion":3}
```

```json
{"attemptId":"a0000000-0000-4000-8000-000000000001","version":4,"state":"COMPLETED","connection":{"id":"c0000000-0000-4000-8000-000000000001","revision":0,"cardEnabled":true}}
```

```json
{"action":"cancel","expectedVersion":1}
```

```json
{"attemptId":"a0000000-0000-4000-8000-000000000001","version":2,"state":"CANCELLED"}
```

```json
{"action":"cancel","expectedVersion":2}
```

```json
{"attemptId":"a0000000-0000-4000-8000-000000000001","version":3,"state":"STOPPING"}
```

<a id="api-invoice-16"></a>
## API-INVOICE-16 — 온라인 수납 카드 활성값 저장

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009)
- `PUT /api/workspaces/:workspaceId/payment-connection/card-setting` · N+O · T. PaymentConnection.SetCard가 스위치를 누른 순간의 **목표값**을 대입한다. 연결을 교체하거나 서버에서 현재값을 반전하지 않는다. 외부 호출·outbox 없음.

| PaymentCardRequest body | 타입 | 검사 |
| --- | --- | --- |
| connectionId | Id | manage의 현재 내부 연결 ID. 미연결은 STATE_CONFLICT, 다른 공간·잘못된 대상은 404 |
| expectedRevision | R | 조회한 연결 revision. 같아 보이는 값도 낡으면 REVISION_CONFLICT |
| enabled | boolean | true On, false Off. 누락·null·문자열·0/1은 400 |

| PaymentCardResponse 200 | 타입 | 출처 |
| --- | --- | --- |
| id, revision, cardEnabled | Id, R, boolean | C.connectionId, 기대 R+1, 직후 cardPayments. 동일 값 명시 저장도 +1 |

T1에서 결합, T2에서 C 잠금·최신 자격·ID·R 및 현재 연결 무결성을 검사한 뒤 조건부 대입과 이력·K를 함께 확정한다. 실패하면 기존값 유지, 저장 중 동일 제어를 막는다. 재연결 시도 중이라도 유효한 C가 있으면 같은 규칙이다. 저장 직후 다른 Owner가 On으로 변경해도 아래 원 응답은 Off다. 다음 manage 조회가 완료될 때까지 스위치는 재제출 불가다.

```http
PUT /api/workspaces/10000000-0000-4000-8000-000000000001/payment-connection/card-setting
Idempotency-Key: d0000000-0000-4000-8000-000000000003
```

```json
{"connectionId":"c0000000-0000-4000-8000-000000000001","expectedRevision":0,"enabled":false}
```

```json
{"id":"c0000000-0000-4000-8000-000000000001","revision":1,"cardEnabled":false}
```

<a id="payment-recovery"></a>
### 13~16 오류·관측과 복구

[C05](COMMON.md#errors)의 신규 envelope를 쓴다. 아래 예처럼 statusCode:int와 error:enum 필수, message는 안전한 안내, field는 허용 입력명, retryable은 boolean으로 각각 필요할 때만 제공한다. 외부 원문·이메일·식별값·stack은 없다. 응답 파싱 실패도 확정 여부부터 확인한다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","field":"expectedRevision","retryable":false}
```

| 분기·로그 수준 | 화면 처리와 다시 시도할 조건 |
| --- | --- |
| 400 VALIDATION_FAILED · debug/warn | 금지 필드·누락·중복·형식·잘못된 path/query/body/헤더. 최초 실패 필드로 복귀, 유효한 비밀 아닌 선택만 보존 |
| 401 AUTH_REQUIRED / SESSION_EXPIRED, 403 FORBIDDEN · warn, 404 NOT_FOUND · info | 재인증·접근 차단·대상 유실 분리, 허용 내부 경로만 복귀. 소속 판본 변경은 409 REVISION_CONFLICT와 NAV 재확인. 다른 대상에 자동 대입 금지 |
| 409 STATE_CONFLICT / ATTEMPT_ACTIVE / ATTEMPT_EXPIRED / TARGET_MISMATCH / REVISION_CONFLICT · warn | 종료된 키·미연결·단계·점유·기한·계정·판본을 구분하고 manage부터 재확인. 다른 사람이나 외부 대상의 정보는 숨긴다 |
| 409 IDEMPOTENCY_MISMATCH · warn, OPERATION_PENDING · info, 410 RESULT_EXPIRED · info | 다른 동작·값·대상은 기존 키로 변경 불가. 진행 중이면 같은 결과 조회만, 파기 뒤에는 기존 성공의 재현·신규 제출 추정 금지 |
| 429 RATE_LIMITED · warn | 서버 기한과 제한을 확인하고 허용 단계에서만 명시 재요청. 관리 조회만으로 제한이 초기화되지 않는다 |
| 503 READ_FAILED / WRITE_FAILED / SOURCE_NOT_READY / RESULT_UNKNOWN, 500 INTERNAL_ERROR · error | 각각 읽기·확정 전 실패·승인 자료/판본 여유 없음·확정 불명·분류 불가다. 확정 여부 불명은 result부터, 읽기 실패는 해당 조회만, 실제 부재로 간주하지 않는다. 이미 접수한 외부 장애는 X의 별도 결과다 |

이 명령이 새로 접수하는 X의 원격 결과는 T2 뒤에만 발생하므로 14/15 성공을 뒤늦게 502로 치환하지 않는다. C 격리 시 중단 이외 신규 실행은 503 SOURCE_NOT_READY다. 승인 경로 미구성은 503 SOURCE_NOT_READY로 새 외부 동작을 닫고 기존 결과·안전한 취소까지 막지 않는다. 13 bound의 canResume은 입력 지문에 비밀을 넣지 않고 실행 문맥만 비교한다. 키 유실로 비교가 불가능하면 false, 원 결과조차 신뢰할 수 없으면 RESULT_UNKNOWN이다. 이전 규격의 reader·검증기는 재생 기한까지 유지하고 원 키로 재전송한 POST/PUT의 검증 자체가 불가능하면 503 WRITE_FAILED로 차단한다. 인증과 원 키·보존 기한을 확인한 뒤 원 결합을 비교할 수 있어야 409 IDEMPOTENCY_MISMATCH를 판정한다. 원 K의 CLOSED 또는 실행 기한 이상은 409 STATE_CONFLICT, 미완료 결합의 실행 세대 불일치는 403 FORBIDDEN이다. 결과 확인 기한 이상은 양쪽 모두 410이다. 제출 키를 잃었거나 원 명령을 확인할 수 없는 경우 현재값만으로 덮어쓰거나 계정 전환 후 과거 입력을 재전송하지 않는다.

| 명령과 안정 event key | 기록 시점과 후속 검사 |
| --- | --- |
| 13 `onehand.payment.read` | view별 성공 debug, 권한/오류는 위 수준. banner·status와 관리/원 결과를 분리해 캐시 오염과 이력 노출 검사 |
| 14 `onehand.payment.begin` | 접수·재생 info. 같은 generation의 두 시작·접수 뒤 worker 장애와 201 소실 검사 |
| 15 `onehand.payment.progress` | 허용 action·단계 전이·재생 info. 확인과 재요청/취소 경합, 만료 직전 대기, 지연 복귀·재로그인·완료 후 읽기 실패 검사 |
| 16 `onehand.payment.card` | 저장·재생 info. 동시 변경·후행 재확인·구독 전달 허가 경합·GET 실패와 기존 카드 보존 검사 |
| 외부 `onehand.payment.exchange` | 처리권·허가·정상 결과 info, 거절·대기 warn, 장기 불명·증거 상충·저장 실패 error. 허가 전후 중단·늦은 결과·역순·단순 미발견·중복 억제 만료 검사 |

애플리케이션 logger port에 event key·결과 분류·requestId·최소 내부 상관 ID·재시도 가능 여부만 기록한다. 응답 오류와 진단을 분리한다. 본문·원 URL·연락처·세션·키/지문·공급자 식별자/자격/이동값·증거·인증 입력은 Gateway부터 APM·로그·FE 분석 모두 제거한다. 정상 UI 취소는 장애로 기록하지 않는다. [C10](COMMON.md#comments)의 BE 역할/API/기능과 번호별 처리 주석, FE 함수·handler·hook·adapter 위 한글 기능 한 문장과 복합 단계 번호·이유/의미, DB COMMENT를 구현 때 대조한다.

<a id="payment-fe"></a>
### 화면·오류·수명과 후속 수용 기준

1. **경로**. User app/provider가 mock 또는 live를 조립한다. page는 /app/invoices와 /app/invoices/:invoiceId를 연결하고 feature hook이 명령과 조회를, component가 입력·초점·표시를 맡는다. 목록에서는 N이 도구 모음 또는 view=payments로 연다. 문서에서는 편집기의 Owner 제어와 별도 paymentOpen을 쓴다. 구독형 차단에서 설정으로 이동할 때는 입금 창을 먼저 닫고 원 Invoice actions를 복귀 대상으로 넘긴다. 문서 ID와 view=payments를 합친 URL은 현행 invalid다. tab=defaults 배경과 payments, create=invoice 별칭 동시 진입은 기존 렌더 조건을 구분하고 live에서는 중첩 제출을 막아 모호한 진입을 허용 목록으로 복구한다. 편집 중 연 설정은 같은 문서의 미저장 입력·스크롤·복귀 대상을 보존한다. 전체 페이지를 떠나야 하는 공급자 이동은 현재 지원하지 않는다. 안전한 복귀·초안 처리 근거 없이 문서를 외부로 넘기지 않는다.
2. **소비**. 현재 InvoiceWorkspace의 무조건 조회와 !!payment.data는 실패를 미연결로 오인할 수 있다. live에서는 실제 배너 소비에만 banner(배너 닫기는 로컬, 설정은 별도 도구 모음), 상세 설정 문구·내부 preview 카드·구독형 수기 안내에는 status, Owner 창에만 manage를 쓴다. 미리보기 패널·읽기 전용 본문은 부모 데이터를 사용하며 신규 외부 요청이 없다. 구독형은 미저장 안내 → 연결 읽기/오류 → 미활성 안내 또는 활성이라도 수기 미지원이다. 전달창은 13을 직접 호출하지 않는다. 10/12가 [내부 port](../DB-SCHEMA/PAYMENT_CONNECTION.md#card-port)를 호출한다. 01~04·07~09에 관리 DTO를 합치지 않는다. 표시 조회 실패 때 편집 버튼은 미연결 설정을 단정하는 문구로 바꾸지 않는다. 목록의 배너 닫기와 Dashboard 안내 닫기는 새 명령을 만들지 않는다. pending·reconcile은 허용된 명시 중단 외에 현재 상태 읽기만 제공하고 서버가 허용한 요청 빈도 안에서만 다시 읽는다.
3. **코드 화면**. 목에서 usePaymentFlow는 선택 UI 없이 처음 demo-a, 기저 계정이 있으면 해당 값을 참조한다. 첫 begin의 대상·UUID를 고정한다. 6칸은 개별 입력에서 ASCII 숫자 끝 한 자리, 붙여넣기에서 비숫자 제거 후 앞 6자리, 중간 빈칸은 공백, 끝 공백 제거다. 선행 0은 문자열로 유지한다. 방향키·빈칸 Backspace 이동, 빈 값/구멍/다른 값은 단계별 정확 일치 실패다. 앞뒤 공백이 붙은 원문을 store가 trim해 주지 않는다. 목은 첫 확인 후 연결 중 화면을 거쳐 두 번째 확인, returning에서 complete만 재시도한다. 첫 단계만 재요청, 두 번째 만료는 재시작이다.
4. **경계**. 주입 시계 t에서 목의 정상 단계 만료 t+600000ms, 재요청 t+60000ms다. 정상일 때 +59999는 대기, +60000은 허용, +599999까지 확인 가능, +600000부터 거절한다. expired 시나리오는 첫 대기 중에도 즉시 갱신 가능하다. 목은 재요청해도 표본 코드가 같고 다음 단계 재확인 일부는 멱등 처리한다. 운영 인증 근거가 아니다. 실제 기한·재요청·실패 횟수 제한·검증 주체는 승인된 공급자 근거가 필요하다. 이전 도전의 승인 무효화와 제한 누적이 불가능하면 경로를 열지 않는다. [5-3](../DB-SCHEMA/AUTH.md#auth-challenge)의 일회 검증·기한·시도 제한 원칙만 참고한다. OneHand 직접 OTP에는 별도 발급·비밀 비교·발송·제한과 폐기 책임이 필요해 도입하지 않는다. FE는 serverTime과 경과시간으로 표시하고 재진입·자정·시계 변경 시 서버를 재조회한다. 시간대·DST·기기 시계로 실행 자격을 만들지 않는다. 목 store.verify는 단계별 상수 비교를 wait보다 먼저 하므로 틀린 입력은 만료 안내보다 먼저 거절될 수 있다. 첫 성공 뒤 connecting의 300ms는 화면 전환용이고 둘째 확인 성공은 returning에서 같은 T의 complete로 이어진다. 목 complete는 새 만료 검사가 없으며 live의 READY는 별도 증명 기한을 다시 본다.
5. **수명**. usePaymentEntry의 실제 history key와 방문·contextRevision, usePaymentFlow의 phase/epoch·현재 T·최신 codeRef·최초 toggle snapshot, useInvoiceMutation의 동기 잠금과 controller 소유권을 함께 검사한다. 같은 렌더 중 중복 클릭·이전 단계 재제출·후발 finally·취소된 Retry·이전 안내 닫기가 새 방문을 바꾸지 않는다. 언어 변경은 원문·기한·초안·요청 유지, 기존 영문 목 문구를 live 오류 원문으로 노출하지 않는다. ESC·닫기·뒤/앞·다른 창·동일 URL 재진입·언마운트는 타이머/구독/초점 예약/비밀 입력 정리와 AbortSignal 전달이다. 명시 중단은 브라우저 폐기와 분리하여 현재 T를 고정해 15 cancel의 결과를 확인한다. 단순 뒤로가기·화면 이탈·로그아웃에는 취소 성공을 표시하지 않는다. 닫을 때 미종결 시도를 중단하려면 같은 대상과 현재 자격으로 15를 별도 제출하고, 요청 유실 시 원 키로 확인한다. 새 방문은 13 manage로 재판정한다.
6. **조회와 성공**. 모드·계정·로그인 세대·W/M·접근 판본·목 문맥·view·조회 세대로 캐시와 공유 요청을 분리한다. 결과 조회는 병합·캐시·영속화 금지다. 동일 범위의 정상 publish만 이전 비민감 표시를 임시 유지하고 쓰기를 잠근다. 14/15 진행·중단은 manage, complete·16은 해당 W의 manage/status/banner를 무효화하고 현재 소비자만 다시 읽는다. 01·02 금액·내용, 07, 파일·시간·장부·구독·대시보드에는 새 쓰기나 일괄 reset이 없다. 다른 방문의 늦은 성공은 그 화면에 게시하지 않는다. 제한형·조회 실패·회수 시 이전 연결을 신뢰하거나 이전 화면의 카드 제어를 계속 사용하지 않는다. 계정·소속 변경·회수 시 개인화 캐시·초안·진행 요청을 폐기한다. 재로그인/새 탭은 서버 확인부터 한다.
7. **복구**. 성공 DTO를 합성 전체 PaymentConnection으로 캐시에 쓰지 않는다. 확정 알림과 후속 GET 실패를 병존시키고 읽기만 복구한다. 원 키·대상·비밀 아닌 선택은 현재 허용 방문 메모리에서 원 응답을 확인할 때까지 유지한다. 201 소실은 13 result의 T, verify/resend는 원 version과 현재 T, complete는 당시 연결 R, cancel은 당시 T, 16은 직후 R·값을 확인한다. 원 키만 남으면 조회만, 원 입력만 남으면 자동 명령 금지다. 원격 증거 유실은 임의 재승인하지 않는다. 새 탭·새로고침에서 과거 키 재생을 보장하지 않는다. 타 탭의 변경은 기존 조회를 실시간 무효화한다고 가정하지 않는다. 관리창 재진입·포커스 복귀 때 진행 중인 요청의 세대와 화면 접근을 먼저 확인하고 최신값을 다시 읽는다. 새로고침·권한 변경 이후에는 타인의 진행 중 busy 상태를 자기 것으로 간주하지 않는다.
8. **오류 시나리오**. read-error는 해당 조회와 Retry, connect-error는 목에서 attempts 등록 뒤의 1회 실패라 live 확정 불명과 구분한다. callback-error는 returning의 동일 완료, toggle-error는 기존값과 같은 목표·키 보존이다. expired는 첫 재요청/이후 재시작, denied는 제어 차단과 민감 자료 제거, slow는 요청 잠금·중단·지연 응답 검사를 뜻한다. HTTP 실패와 공급자 거절·UNKNOWN을 이 목 시나리오로 단정하지 않는다.
9. **접근성·전환**. 단일 native Dialog의 제목·명시 닫기 버튼·6칸 이름·스위치 checked/disabled·status/alert를 구분한다. pending 종료 뒤 첫 활성 칸, 반환 Retry 중 진행 영역과 재실패 alert, 읽기 복구 뒤 기존 스위치/진입 버튼으로 소유 초점만 복귀한다. 모달 종료는 현재 목적지·원 트리거가 살아 있을 때만, 외부 이동 초점 보존이다. 조합 중/종료 직후 Enter·keyCode 229·중복 submit을 handler에서 막는다. 한국어 기본·일본어·영어, Tab/inert·키보드·터치·320/375px·200%·reduced motion·스크린리더는 후속 실행 항목이다. 단순 제어는 feature local state로 유지하고 새 폼/SDK 의존성을 추가하지 않는다.
10. **전환 순서**. 공통 client가 App 자격과 갱신·취소를 맡고 adapter가 strict DTO·오류를 별도 표시/관리 모델로 바꾼다. mock은 기존 메모리·가상 화면·Reset과 업무 네트워크 무호출, live는 서버 영속 상태와 허용 API만 사용한다. 목 seed/숨은 data-account-id·외부 ID·시나리오 제어는 live DOM에 넣지 않는다. Admin 앱의 client와 권한을 공유하지 않는다. 원시 DTO·권한·DB·공급자 조건·구형 소비자 이행·회귀 검증과 해당 계약 confirmed 및 별도 구현 승인 전 실연동 금지다.

### 3차 재검토 · 01~16의 입력 수명과 확정 결과 (draft)

1. 04 전체 입력은 같은 W/M·로그인 세대·D·판의 완전한 편집 상세에서만 만든다. layout/preview·목록·마스킹·옛 형식의 값으로 보충하지 않는다. 항목 ID별 설명과 note의 서버 원문과 DOM 표시를 분리해 CRLF가 LF로 보이거나 행을 옮겨도 미편집 원문을 유지한다. 실제 입력한 필드만 새 문자열로 바꿔 검증한다. 현재 슬롯·숨은 로고·서비스/시간 출처와 누락/명시 제거를 함께 검사한다. 서버는 사용자가 유효한 빈 값을 의도했는지까지 역추론할 수 없다. 06 recover는 해당 준비 키, 04 결과는 편집 키로 확인한다. 준비 만료 뒤 이미 적용된 04는 01 result와 최신 02로 복귀한다.
2. 07 기본값·표현·원 결과는 별개다. 08·09 적용 직후 다른 Owner가 한 번 더 저장해도 원 판과 현재 판을 나란히 판정한다. 최신 GET 실패는 해당 조회만 다시 시도한다. 회사 상세 첫 저장으로 두 설정을 재생성하지 않는다. 10은 확인한 수신자·표현·첨부·시간 사본에 한하며 원 202가 SENT를 보증하지 않는다. 10 전달·11 취소·12 입금 후 응답 유실은 원 D 경로의 02 result와 원 키 → 02 현재 상태·이력 → 연결 집계 순으로 확인한다. 후속 실패로 명령을 새로 만들지 않는다.
3. 13 관리·결과에서 14·15의 원 시도와 현재 승인 상태를 나눠 표시한다. 복귀 query나 다른 탭의 성공 알림은 승인 증거가 아니다. 원 세대 상실·상충 증거·불명 상태의 일반 진행을 막고 기접수 수습만 허용한다. 16의 늦은 성공은 더 높은 현재 판을 덮지 못한다. 13~16의 연결·카드 상태로 12 입금, 제품 영수증 또는 구독 사용권을 만들지 않는다. PAN·CVC·비밀 토큰·proof·원 callback을 DTO·URL 기록·오류·로그·APM에 남기지 않는다.
