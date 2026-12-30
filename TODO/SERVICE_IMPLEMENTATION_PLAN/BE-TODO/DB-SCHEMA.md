# 서버·DB 구현 대상과 이행 순서

필수 선행 [TODO 기술 기준](../../../AGENT/PM_AGENT/CONVENTION/TODO_SOFTWARE_AGENT_REFERENCE.md) · [BE 규칙](../../../BE/AGENTS.md) · [현재 서버](../EXISTING_BACKEND.md) · [계약별 범위](../COMMON/GOAL-SPECS/STAGE7.md) · [진행표](../COMMON/GOAL-WORK-ORDER.md). 이 문서는 연결표다. Prisma·SQL 및 모델 사전의 정본은 각각 [현재 schema](../../../BE/prisma/schema.prisma)·[migration](../../../BE/prisma/migrations)과 아래 설계 문서다.

## 전이 근거의 선행 조건

[03 격리 시험과 별도 검토](../EXECUTION_PLAN.md#stage7-b02-review)에서 [실행 역할·최종 권한 확인](../../../BE/prisma/permissions/protected-roles.sql)과 [내부 함수·합성 전이](../../../BE/test/permissions/transition.sql)를 분리했다. 기존 DB에 이 시험 SQL을 적용하지 않는다. 04는 [공통 증거](../COMMON/DB-SCHEMA/COMMON.md#transition-evidence)의 물리 키·쌍 검사·제한 port·역조사·보존 절차를 격리 자료로 먼저 확인한다. 해당 업무의 검증기가 없으면 그 domain을 등록하지 않는다.

[04 전이 근거](../EXECUTION_PLAN.md#stage7-b03)는 [공통 표와 검사](../../../BE/prisma/migrations/20261230090000_transition_evidence/migration.sql)까지만 기존 schema에 더한다. 소유 모듈의 제한 함수는 원본 변경과 증거를 같은 호출에서 양방향 검산하고 마지막 대기 후 재인가한다. [SAMPLE](../../../BE/test/permissions/evidence.sql)은 격리 시험 전용이다. 운영 이행에서는 합성 권한·DDL·명령을 가져오지 않는다. Q-005 보존·재개 승인과 Q-026 실환경 검증은 별개다.

- 07~14의 AuthSessionEvent·WorkspaceMembershipEvent는 전용 판 이력을 사용한다. 같은 사건을 공통 표에 다시 기록하지 않는다. 41~45의 DIRECT와 회수는 전용 판을 이어간다.
- 69~81의 달력과 제안 위임, 90~96의 청구와 101의 폼 공유는 원 명령·시도와 독립 대응을 확인한다. 제안 설정과 청구의 지정 네 동작만 보안 머리의 신뢰 요청 ID를 검증한다.
- 108~118은 장부 최초 결합·실제 효과와 CSV 캡처·완료·반입 검산의 서로 다른 수명을, 124~130은 승인 허가·사건과 내용·내부 확정의 단계별 근거를 확인한다. 원천·증거·이력을 함께 대조하기 전에는 해당 쓰기와 재실행을 열지 않는다. 어느 경로든 별도 보안 이력이 요구되면 전용 근거의 범위와 수명이 충분한 쪽만 중복을 생략한다.

<a id="b04-server"></a>
## 05 · 공통 HTTP의 서버 적용 지점 · 별도 검토 완료

[7-05 공통 진입과 오류](../COMMON/API-SPEC/COMMON.md#b04-http)는 [B04-D1](../COMMON/GOAL-WORK-ORDER.md#b04-contract) 범위에서 confirmed다. [격리 구현과 필수 시험](../EXECUTION_PLAN.md#stage7-b04-05) 및 [별도 검토](../EXECUTION_PLAN.md#stage7-b04-review)를 마쳤다. [7-02](../EXECUTION_PLAN.md#stage7-b01-review)의 예산을 받아 전달한다. HTTP 자체는 DB 변경·이력 생성·공급자 송신을 하지 않는다.

1. **현재 순서**. [main.ts](../../../BE/src/main.ts)는 환경 로드 → AppModule 생성 → 전역 ValidationPipe와 HttpExceptionFilter 설정 → CORS → listen이다. 전역 prefix 추가 없이 controller가 경로를 가진다. 설치된 Nest 11.1.24의 init에서 Express JSON·urlencoded 파서가 [모듈 middleware](../../../BE/src/app.module.ts)보다 먼저 붙는다. CORS가 OPTIONS를 종료하거나 파서 오류가 나면 현재 RequestIdMiddleware에 도달하지 않을 수 있다. 정상 route는 Guard → 해당 interceptor 진입 → pipe → handler → 반환 역순이며 예외는 해당 filter로 간다. 현재 전역 interceptor로 원시 입력을 검증하지 않는다.
2. **전환 경계**. 05는 [shared/presentation](../../../BE/src/shared/presentation)의 최소 공통 처리와 조립 지점만 소유한다. 격리된 대상에서 bootstrap 첫 middleware를 기본 CORS·parser보다 앞에 둔다. 신뢰 ID·예산·종료 관측은 한 번만 설정하고, 기존 모듈 middleware가 덮지 않게 한다. 전환 경로의 preflight·오류를 구형 전역 CORS가 먼저 끝내거나 다시 넓히지 못하게 한다. 전환 경로에는 전용 수신기를 한 번만 적용한다. Nest 기본 parser를 끄는 방식이라면 기존 경로의 JSON·urlencoded 옵션과 처리 순서를 별도 분기로 보존해야 한다. 실제 전환 대상이 없는 05에서 구 경로 동작을 바꾸지 않는다.
3. **정보 손실 전 검사**. Node rawHeaders와 원 request-target, 제한된 바이트에서 검사한다. 이미 병합한 request.header·query 객체, JSON.parse 결과, DTO, rawBody를 보관하는 옵션 하나로는 중복과 예산을 모두 보장하지 못한다. 앞단이 중복을 버리면 그 지점에서 거절하기 전 경로를 열지 않는다. 읽기 중단·본문 초과·조기 거절은 스트림을 안전하게 종료하고 부분 수신 자료를 폐기한다. Nest route 전 실패도 동일한 안전 오류 변환을 적용한다. response 시작·종료 상태를 확인해 중복 송신하지 않는다.
4. **등록과 책임**. 기존 transform은 boolean·숫자 강제 변환과 prototype 키 제거를 할 수 있다. 대상별로 원시 타입을 유지하는 입력(unknown)과 단일 검증 순서를 사용하고 검증을 통과한 값만 업무 입력으로 명시적으로 매핑한다. [빈 요청](../../../BE/src/shared/presentation/pipes/empty-request.pipe.ts)의 기존 빈 객체 허용과 엄격한 무본문을 구분한다. 라우팅 별칭·대소문자·끝 슬래시·인코딩·암묵 HEAD를 포함해 실제 Nest handler와 같은 경계가 적용돼야 한다. 경로 매칭이 다르면 실행을 닫는다. 프로필의 공유 path는 view·X-Profile-View 중 한쪽만 있거나 X-Personal-Result 등 신형 전용 입력만 있어도 [SETTINGS의 구형 판별](../COMMON/API-SPEC/SETTINGS_API.md#personal-legacy)을 적용한다. 불완전한 신형 요청을 기존 GET으로 넘기지 않는다. 사전 요청에는 헤더 값이 없으므로 구·신형 선택을 확정하지 않는다.
5. **시간**. [공개 port](../../../BE/src/shared/application/ports/transaction-manager.port.ts)의 ProtectedTransactionManager.startBudget을 앱 수신 때 한 번 호출한다. 설정은 1..2147483647 정수 ms, 요청자의 timeout 주장은 무시한다. 수신·Guard·풀 대기·조회·변경·재인가·응답 준비까지 remainingMs를 공유한다. 소진 시 새 업무·성공 직렬화·재시도를 시작하지 않는다. 비동기 완료 뒤와 첫 송신 직전에도 잔여를 확인한다. 헤더 송신 전이고 응답 가능할 때만 추가 조회 없이 고정 오류를 한 번 보낸다. 읽기 장애와 변경 불명은 [공통 오류](../COMMON/API-SPEC/COMMON.md#b04-result)로 나누고, 전송 중에는 중단한다. 수신 지연 중에도 취소·종료를 관측하고 reader와 타이머를 해제한다. 타이머로 대기만 끝내고 DB rollback으로 보고하지 않는다. `remainingMs()` 호출 지점의 소진과 미분류 오류를 분리하고 예외 문자열로 업무 결과를 추정하지 않는다. HTTP 중단·요청 예산·DB 대기와 업무 마감 시각은 독립이며 서버의 실제 DB 현재 시각 검사는 그대로 필요하다.
6. **연결**. 인증된 같은 주체의 불투명한 subject와 예산을 application이 전달한다. Nest/Express·Prisma 구현체를 공개 port에 넘기지 않는다. 기존 TransactionManager의 일반 호출은 유지한다. 보호 조회는 같은 TransactionContext의 RR READ ONLY 관찰을 끝내고 연결을 돌려준 뒤 새 RC READ ONLY에서 재인가한다. 잠금이 필요한 RC는 전용 경계다. 주체 변경·문맥 유출·병렬 중첩을 허용하지 않는다. 보호 변경은 application이 [승인된 한 전이](../COMMON/DB-SCHEMA/COMMON.md#final-write)만 선택한다. FK·지연 검사 대기 후 새 SQL의 현재 역할·권한·기한 검사는 제한 함수가 맡는다. [runner](../../../BE/src/shared/infrastructure/prisma/prisma-protected-change.ts)의 ChangeCommitUnknown은 실행을 재개하지 않고 원 결과 확인으로 보낸다. 다른 예외라고 앞선 T의 미실행을 보증하지 않는다.
7. **추적과 필수 이력**. 요청 ID를 application에 안전한 값으로 인계하되 공통 logger·filter는 전이 성공을 쓰지 않는다. DOCUMENT-08·09, INVOICE-03·04 신규 적용의 지정 SECURITY 머리에만 해당 전이의 신뢰 UUID를 연결한다. 재조회·재생은 원 증거를 바꾸지 않는다. 04의 미등록 domain 차단과 전용 근거 우선을 유지한다. [기존 filter](../../../BE/src/shared/presentation/filters/http-exception.filter.ts)의 중첩 응답과 [현재 logger](../../../BE/src/shared/infrastructure/logger/app-logger.service.ts)의 문자열·trace를 신형 경로에 그대로 전달하지 않는다. 소유 module의 안전한 오류 분류와 고정 로그만 사용한다.

**격리 앱 조립 순서**. [installHttpBoundary](../../../BE/src/shared/presentation/http/http-boundary.ts)는 Nest 앱 생성 직후 `bodyParser: false`, 자동 CORS 없음, 소유 Guard·단일 예산·허용 경로가 준비된 상태에서 한 번 호출한다. init과 listen 이전이다. 현재 Nest 11.1.24와 Express 5에서 생성 직후의 기본 요청·응답 hook 하나와 앱 옵션을 확인한다. 이 검사는 버전 의존적이다. adapter나 초기화 순서가 바뀌면 등록을 닫고 [조립 거절과 정상 HTTP 시험](../../../BE/test/http/http-boundary.spec.ts)부터 대조한다. 등록 뒤 별도 CORS·기본 변환·직접 응답 경로를 덧붙이지 않는다.

공통 Guard 뒤 소유 Guard가 자격을 확인한다. validate는 실제 분기마다 read 또는 change를 반환하고 handler는 httpInput으로 잔여를 확인한 다음 application에 전송 전용 타입을 제외한 값만 넘긴다. 응답은 @Res와 sendHttpReply를 사용한다. 일반 반환으로 자동 송신하면 안전한 오류로 닫는다. 이미 직접 송신한 원문은 회수할 수 없어 전환 때 controller·pipe·filter도 검토한다. 오류 매핑은 경로의 errors에 등록한 statusCode·error·field·retryable 조합만 허용한다. 결과의 직렬화 이전에 업무 소유자가 decimal·시각 등을 wire 값으로 바꾼다. 파일 multipart 수신·공급자 서명 원문은 소유 계약과 전용 수신기 검증 전까지 열지 않는다.

서버 회귀 시 controller만 조립한 시험과 bootstrap 적용 시험을 구별한다. 기존 payload·Content-Type·status·guard 호환, 미등록 경로의 비개방, 한 번의 시간 예산과 늦은 반환 차단을 확인한다. 실제 수신 중·권한 대기 후·commit 반환 후·첫 바이트 송신 후로 시한을 옮겨 남은 예산 재사용, 업무 재진입 0회, 종료 로그 1건, 이중 응답 0건을 대조한다. 함수와 API의 한글 역할·기능·처리 순서 주석은 [C10](../COMMON/API-SPEC/COMMON.md#comments)을 따른다.

## 기존 경계와 담당

- 기존 `BE/src/shared`의 application/ports와 infrastructure/prisma, presentation의 요청 추적·예외 처리, `src/main.ts`와 `app.module.ts`를 기준으로 한다. 공용 변경은 구 HTTP·View의 실패도 회귀 확인한다. `src/modules/auth·security·user·workspace`의 기존 자격·조회·초기화는 교체할 조건을 먼저 검사한다. **기존 모델 32개** 중 User·AuthDevice·AuthSession·Workspace·WorkspaceMember의 열 변경, Actor의 사람 유일성, 외부 자격 연결 조건과 나머지 25개 보존을 구분한다. TeamMember·Object·Record·View로 신규 업무나 과거 제거 영역을 대체하지 않는다.
- 아래 모듈은 `BE/src/modules` 아래의 담당 경계다. 실제 미등록 영역은 해당 서버 행에서 처음 추가한다. 기존 범용 search나 외부 요청 처리자를 NAV-02나 업무 메일에 그대로 연결하지 않는다. presentation DTO/guard/pipe → application 조정자와 공개 port → domain 규칙 및 infrastructure adapter로 나눈다. 시스템 worker와 사용자·공개·제한 요청은 권한을 교환하지 않는다. 조합자는 타 모듈 repository나 Prisma에 접근하지 않는다.
- 최초 물리 정의별 **신규 후보 110개**의 역방향 색인이다. 열 추가와 동작 확장은 해당 부모에 합친다. [정본별 대응](../EXECUTION_PLAN.md#stage6-round2-models)에서 각 행의 소비 요구와 무저장 이유를, API에서 처리 주체·예외와 실제 검사 시점을 확인한다. 각 번호는 시작 지점이며 이행 행은 공통 부모·키와 전환 통제까지만 담당한다. 한 업무의 세부 자식과 실행 함수는 해당 변경자가 사용하기 전에 확정한다.

| 정본 | 서버 경계·첫 확인 | 신규 모델 후보 |
| --- | --- | --- |
| [COMMON](../COMMON/DB-SCHEMA/COMMON.md) | shared·각 업무/01 문맥·04 증거 | TransitionEvidence |
| [AUTH](../COMMON/DB-SCHEMA/AUTH.md) | auth·security·user/07 | AuthEmailIdentity, AuthRegistrationAttempt, AuthChallenge, AuthChallengeOperation, AccountDeletionConfirmation, AuthSessionEvent |
| [USER_SETTINGS](../COMMON/DB-SCHEMA/USER_SETTINGS.md) | user-settings/34 | UserDisplayProfile, UserNotificationPreference, UserSettingsCommand |
| [WORKSPACE_TEAM](../COMMON/DB-SCHEMA/WORKSPACE_TEAM.md) | workspace·auth/10 | WorkspaceInvitation, WorkspaceMemberProject, WorkspaceMembershipEvent, AuthInvitationAttempt |
| [CLIENT](../COMMON/DB-SCHEMA/CLIENT.md) | clients/12 선택 초기화·36 본체 | Client, ClientContact, ClientTag, ClientTagAssignment, ClientField, ClientFieldValue, ClientCommand |
| [PROJECT](../COMMON/DB-SCHEMA/PROJECT.md) | projects·workspace/11 접근 port·41 본체 | ProjectBoard, Project, ProjectTag, ProjectTagAssignment, ProjectCommand |
| [TASK](../COMMON/DB-SCHEMA/TASK.md) | tasks·workspace/12 순번·50 본체 | Task, TaskSubtask, TaskActivity, TaskImage, TaskCommand, TaskStatusDisplay, TaskTemplate, TaskTemplateItem, TaskTemplateSubtask, TaskTemplateImage, TaskApplyResult, WorkspaceTaskSourceRevision |
| [TIME](../COMMON/DB-SCHEMA/TIME.md) | time/50 | TimeEntry, TimeSaveCommand |
| [SERVICE](../COMMON/DB-SCHEMA/SERVICE.md) | services/65 | ServiceCategory, Service, ServiceCommand |
| [PROPOSAL](../COMMON/DB-SCHEMA/PROPOSAL.md) | proposals/76 | Proposal, ProposalPackage, ProposalDelivery, ProposalDeliveryAttempt, ProposalCommand, ProposalAutomationSettings, ProposalAutomationRule |
| [CONTRACT](../COMMON/DB-SCHEMA/CONTRACT.md) | contracts/83 | Contract, ContractCommand |
| [INVOICE](../COMMON/DB-SCHEMA/INVOICE.md) | invoices/89 | Invoice, InvoiceNumberCounter, InvoiceItem, InvoiceTimeSnapshot, InvoiceTimePreparation, InvoiceCommand, InvoiceDelivery, InvoiceDeliveryTime, InvoiceDeliveryAttempt, InvoiceReceipt |
| [PAYMENT_CONNECTION](../COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md) | payments/86 | PaymentConnection, PaymentConnectionAttempt, PaymentConnectionExchange, PaymentConnectionEvidence, PaymentConnectionWrite |
| [FORM](../COMMON/DB-SCHEMA/FORM.md) | forms/98 | Form, FormContent, FormSettings, FormPublication, FormShare, FormShareLease, FormShareEvidence, FormCommand, FormSubmission, FormSubmissionGeneration, FormResponse |
| [SCHEDULING](../COMMON/DB-SCHEMA/SCHEDULING.md) | scheduling/70 | CalendarConnection, CalendarItem, CalendarConnectionAttempt, CalendarConnectionEvidence, CalendarCommand, EventType, EventTypeCalendar, EventTypeCommand |
| [LEDGER](../COMMON/DB-SCHEMA/LEDGER.md) | bookkeeping/108 | ManualIncome, LedgerDisplaySetting, LedgerCommand |
| [EXPENSE](../COMMON/DB-SCHEMA/EXPENSE.md) | bookkeeping/108 | ExpenseCategory, Expense, ExpenseCommandTarget |
| [EXPENSE_IMPORT_EXPORT](../COMMON/DB-SCHEMA/EXPENSE_IMPORT_EXPORT.md) | bookkeeping/108 | ExpenseExport, ExpenseExportRow, ExpenseImport, ExpenseImportRow |
| [SUBSCRIPTION](../COMMON/DB-SCHEMA/SUBSCRIPTION.md) | product-subscription/124 | ProductSubscriptionCommand, ProductPurchaseIntent, ProductSubscription, ProductSubscriptionReceipt, ProductCancellationIntent, ProductCancellationFeedback |
| [COMPANY](../COMMON/DB-SCHEMA/COMPANY.md) | company/15 미설정 읽기·30 저장 | WorkspaceCompany, PortalSettings, CompanyCommand |
| [INVOICE_SETTINGS](../COMMON/DB-SCHEMA/INVOICE_SETTINGS.md) | invoices/12 | InvoiceDefaults, InvoicePresentation, InvoiceSettingWrite |
| [READ_MODELS](../COMMON/DB-SCHEMA/READ_MODELS.md) | navigation·원본 모듈/06 브라우저·119 조합 | 없음 |
| [ASSET](../COMMON/DB-SCHEMA/ASSET.md) | assets/26 | AssetObject, AssetLink |

## 이행·실패와 인계

1. 위 [기존 자료](../EXISTING_BACKEND.md)와 실제 서버 버전·카탈로그·역할·구형 reader와 writer를 비교한다. 과거에만 나온 표 이름 63개를 복원하지 않는다. 기존 SQL을 수정하지 않는다. 추가 전용 구조 → 호환 읽기 → 구 쓰기·worker 동결 및 진행분 배출 → 마지막 이행·대조 → 제약·권한 유효화 → 전환 순이다. 호환이 안 되면 읽기도 정지한다. 첫 접근 전 자료의 부재·미공급·유실을 분류하고 근거가 없으면 격리한다.
2. 복합 부모의 비부분 유일 키, 선택 FK의 동반 NULL, CHECK 전체 IS TRUE, 순환 참조·실제 삭제 경로, OLD→NEW와 지연 검사, ID·판·대상 양방향 차이를 확인한다. 명령 PK 확장은 구 판독기와 한 T의 실제 결과 양쪽을 검증한다. PostgreSQL 전용 제약·부분 색인·권한·한글 COMMENT는 migration SQL과 실물 카탈로그까지 대조한다. 시퀀스 네 종류의 복원 상한과 고갈도 별도다.
3. [변경 함수의 검사](../COMMON/DB-SCHEMA/COMMON.md#final-write)와 [조회 단계](../COMMON/DB-SCHEMA/COMMON.md#stage6-cross-db)를 분리한다. 신규 SQL 의존까지 실제 키로 정렬한다. 공용 함수에 임의 사용자나 SQL을 넘기지 않는다. T 안 공급자 호출 금지. 허가 ACK·관찰·확정·파기는 별개다. DB role·영향 행·출처별 증거·권한 상실과 로그 제거를 격리 시험한다.
4. 이행 실패는 쓰기 폐쇄·영향 키 보전·백필과 파기 목록 원인 대조 후 재계획한다. 새 형식의 첫 쓰기 전만 검증한 이전 경로로 복귀한다. 그 후에는 호환 수정·자료 복구를 거쳐 구 실행자 격리·미반영 외부 효과 대사·세션 및 순번 차단선 복구까지 확인한다. 코드만 되돌리거나 삭제한 원문·이미 집행한 주문을 재생하지 않는다.
