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
| [WORKSPACE_TEAM](../COMMON/DB-SCHEMA/WORKSPACE_TEAM.md) | workspace·auth/[10 이행·11 접근과 사건](#b07-runbook), 관계 41·초대 44~45 | WorkspaceInvitation, WorkspaceMemberProject, WorkspaceMembershipEvent, AuthInvitationAttempt |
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

<a id="b05-runbook"></a>
## 07 · 기존 자격을 닫은 채 이행하는 절차 · 격리 수용 기준 확정

**2026-12-30 KST 사용자 승인**. [최종 판정](../EXECUTION_PLAN.md#stage7-b05-confirmation)에 따라 A~F의 환경·권한·검산 절차를 빈 로컬 격리본과 합성 자료에만 적용한다. G는 개방 거절까지만 검증한다. 표의 운영 담당·실자료 조치·재개 조건은 이후 별도 승인 시의 경계다. 구 자격에 접근하거나 보정하는 권한은 이번에 부여하지 않았다.

[소유 열·상태](../COMMON/DB-SCHEMA/AUTH.md#b05-migration) · [기준 소스](../EXISTING_BACKEND.md#b05-source) · [선택 및 차단](../OPEN_QUESTIONS.md#b05-decisions). 아래는 [07의 격리 실행 기록](../EXECUTION_PLAN.md#stage7-b05-implementation)과 [별도 검토 결과](../EXECUTION_PLAN.md#stage7-b05-review-vectors)를 대조할 수용 조건이다. **실자료 조사·적용은 미승인이다.** 격리에서는 합성 사본만 다루고, 실제 환경에는 별도의 접근 승인·동결·복원 책임자·재개 승인이 필요하다.

| 순서와 진입 조건 | 담당·권한과 작업 | 통과 기준 | 중단·복귀·재실행 |
| --- | --- | --- | --- |
| A · 환경 식별과 조사 허가 | 운영·보안이 대상·격리 경계·실제 로그인 역할을 고정하고 허가한 읽기 전용 조사자가 버전·이행 이력/체크섬·카탈로그·소유/상속·구 API·worker·직접 쓰기 주체를 대조한다 | 4표와 모든 유입·발급·검증·회수 경로, FK 양방향·보안 증거·키 버전과 누락을 식별한다. 집계 밖 원문 반출 금지 | 불명 환경에는 연결하지 않는다. 누락 이력·구형 참조는 원 소유자와 해소하고 같은 대상에서 재조사한다 |
| B · 자료 사용·보존 승인 후 | 보안·운영이 접근 통제된 백업, 복원 지점·독립 사건/순번 상한과 키 복구 가능성을 확인한다. 조사자는 표별 포함·제외·격리를 분류한다 | 복원 훈련에서 접근 차단과 대응 대조 통과. 미상 세대·충돌의 영향 집합 포함. 로그에는 비식별 실행 번호·단계·합계·사유 코드·시간만 남긴다 | 독립 대조 불가 또는 미승인 자료가 있으면 변경 금지. 조사본·백업의 기간과 파기는 Q-005에 따른다 |
| C · 구 reader/writer 호환 검증 후 | 이행 담당만 추가 열·빈 사건 표·enum·시퀀스와 제한 함수 준비. 실행·정리 권한은 닫는다. 구 reader의 NULL·추가 열·직접 SQL·Prisma Client 버전과 새 reader의 미판정 거절을 대조한다 | 확장 전후 구 Client의 동일 입력 조회·저장 결과 불변, 신규 자격 노출 0. 격리본은 로그인 자체를 실행하지 않는다. 기존 INSERT/회전/회수가 실패하는 CHECK·기본·트리거·부분 키는 동결 뒤로 미룬다 | 호환 불명은 먼저 D의 동결을 적용한다. 확장 실패 시 해당 T rollback. 이미 추가된 구조는 쓰기 금지 상태로 보존하고 원인 해소 후 대조한다 |
| D · 최종 기준점 확보 | 운영이 구 교환·로그인·refresh·logout·계정 변경·관리자·배치·대기열·옛 풀을 포함해 유입과 쓰기를 막는다. 진행 T·이미 발행한 응답·외부 검증 중 요청을 배출하거나 무효화하고 구 자격 검사 경로를 닫는다 | 늦은 callback·토큰·기존 쿠키가 새 요청 순번으로 유입되지 않음. 이전 세대 인스턴스와 권한이 남지 않음. 최종 백업·독립 상한·전집합 분류를 다시 맞춘다 | 확인 전 보강 금지. 회수 요청이 유실될 수 있거나 구 검증기가 하나라도 남으면 계속 닫는다. 동결 전 조사 결과만 재사용하지 않는다 |
| E · 동결·사전 명세·아래 지연 검사 설치 완료 | 전용 이행 주체가 한 계정과 그 기기·세션 전체를 한 RC 단위로 잠근다. 연결 충돌은 관련 계정 전체를 먼저 격리한다. 최초 대조를 통과한 행에 시작값과 BASELINE을 함께 기록한다 | 아래 양방향 대조와 마지막 검사 통과. 예외는 중단하고 기확정 계정은 분리해 검산한다. 불명 자료를 누락한 채 통과시키지 않는다 | 미확정 단위만 rollback. 앞선 commit은 유지한다. 응답 유실은 동결을 유지한 채 원본·사건·독립 기록을 확인한다. 보정·회수를 역실행하지 않는다 |
| F · 전집합 대조 완료 | DDL 담당이 미검증 FK·CHECK를 전부 검증하고 복합 FK 확인 후 구 단독 FK를 대체한다. 필수 열·기본값·현재 해시 유일성·조건부 키와 양방향 검사를 최종 확인한다. 이행 전용 호출권도 회수한다 | 중복·고아·미검증 제약·무효 인덱스·차단 우회 0. UNIQUE는 중복 해소 뒤 생성하고 FK·CHECK의 검증 유예와 혼동하지 않는다. 카탈로그·Prisma 설명·실제 COMMENT 대응 | 제약을 풀어 통과시키지 않는다. 잔여 한 행이 전역 제약을 막으면 전환 전체 중단. 이전 단계 결과와 스키마를 확인하고 실패 단계부터 복구한다 |
| G · 별도 전환 승인 후 | 보안·업무 담당이 확정된 소비자·새 역할·검증기·회수기를 먼저 맞춘다. 구 writer 및 구 자격의 우회가 없을 때만 승인된 새 발급을 연다. 구형 예외는 별도 D1 조건 적용 | 각 진입점에서 미승인·옛 세대 거절, 통제된 신규 로그인·회전·로그아웃과 재시작 후 재검사, 회수·만료·대사 증거 확인 | 불일치 시 발급·갱신·보호 접근과 관련 worker 차단. 회수·외부 성공·이미 내보낸 자격·시퀀스 소비를 되돌릴 수 없다. 구 writer 재개나 백업 덮어쓰기로 되돌리지 않는다 |

<a id="b05-validation"></a>
### 동결에서 최종화까지의 검사 순서

1. **D 이후, E 이전**에 기존 행 위반과 연결된 소유자 전체를 분류한다. AuthDevice의 비부분 UNIQUE(userId,id)를 만들고 세션의 복합 FK와 확장기 CHECK는 신규 쓰기에 강제한다. 기존 행 검증만 유예할 수 있다. 빈 사건 표의 PK·FK·CHECK, 세션과 사건 양쪽의 지연 constraint trigger, 불변 열과 허용 쓰기 검사를 설치해 카탈로그에서 대조한 뒤에만 E를 연다. 07의 두 FK는 즉시 검사한다. 지연 FK 대기를 재현하는 모의 부모는 별도 시험 사본에만 둔다.
2. **E의 단위는 계정 하나**다. 소유권·필수 사전값·기존 이력·동결 증명이 불완전하거나 현재 상태가 제약과 충돌하면 해당 단위 전체에 쓰기 0이다. 교차 귀속·중복된 현재 refresh 해시가 있으면 관련 소유자를 모두 묶어 보류한다. 미상 행을 잘라내고 나머지 세션만 쓰지 않는다. 원래부터 연결·기기·세션이 모두 0건인 사용자임을 독립 확인하면 User 한 행만 보강하며 가상 자식을 만들지 않는다. 보강 단위와 옛 자격의 [사용 거절](../COMMON/DB-SCHEMA/AUTH.md#b05-migration)은 별도로 판정한다.
3. **F는 깨끗한 사본에서만** 진행한다. 제외·격리·미판정 행이 대상 표의 최종 제약을 막으면 원본을 유지한 채 중단한다. 두 ACTIVE 부분 키는 단일 활성 가정의 별도 사본에서만 적용하고, 이 키가 없는 사본에서도 비NULL 현재 해시 중복과 교차 소유는 거절한다. 양쪽의 활성 중복을 동일한 제품 정책으로 판정하지 않는다. 원본 누락을 값 0으로 채우지 않는다.

### 실제 변경과 권한의 증명

- **사전 명세**. 동결 지점·규칙 버전별로 표와 원 PK, 부모 키, 바뀌어도 되는 열·기대 전후값, 분류·사유 및 대사 근거를 접근 제한된 자료에 고정한다. 자격·주소·해시 원문은 명세·로그에 복제하지 않는다. 동일성 검사는 통제된 경계 안에서 수행한다. 제외는 조사 범위 밖임을 입증한 행, 격리는 누락·충돌·미승인 행이다. 원본 = 포함 ∪ 제외 ∪ 격리, 교집합은 각각 공집합이어야 한다. 모든 자식과 충돌 상대를 따라 양쪽 차집합·중복 수를 검사한다. 이 분류는 live 허용 목록이 아니다.
- **계정 단위**. 동결된 외부 주체·주소 충돌 집합을 먼저 확정한다. 여러 키를 잠그면 DB06 순서·실제 키 정렬을 따르고 User → 외부 연결 대조 → 기기 → 세션 → 사건 대조 순으로 접근한다. User·기기·세션은 각각 PK순으로 처음부터 변경 잠금을 잡는다. 연결·사건의 별도 잠금이 불필요한 조건은 아래 권한 경계를 따른다. 공간과 참여는 별도 읽기 대조에 한정한다. 후속 업무가 함께 필요하면 [전체 순서](../COMMON/DB-SCHEMA/COMMON.md#stage6-cross-db)에서 공간·소속·Actor를 기기보다 먼저 잠근다. 슬롯 부재도 같은 User 잠금으로 직렬화한다. 살아 있는 구 writer가 이 규약을 지킨다고 가정하지 않는다.
- **한 T의 증명**. 잠근 원행이 명세의 사전값과 동일한지 확인한다. 보강할 User·기기·세션과 새 사건 각각의 기대 집합을 쓰기 전에 독립 산출한다. 변경별 RETURNING의 PK·소유·판·상태와 삽입 사건의 6열, 최종 저장 집합을 양방향·다중도까지 대조한다. 이행 시각은 이 T의 DB 시계로 한 번 정한다. 예상하지 않은 다른 행·두 번째 갱신·추가 사건도 실패다. 쓰기를 지정 문장에 가두고 관련 trigger의 파생 DML을 목록화해 허용 외 쓰기를 차단한다. 지연 검사는 양쪽 연결과 판의 연속성을 검사한다. 최종 행 수·T 번호만으로 추가 변경 부재를 입증하지 않는다.
- **허용 변화**. 최초에는 User.authCutoffOrder, AuthDevice.lastAuthOrder, AuthSession의 loginVersion·eventRevision만 NULL에서 0으로 맞추고 해당 행의 updatedAt만 같은 관찰 시각으로 갱신한다. 세션마다 동일 ID·판 0·세대 0·BASELINE·기존 상태·같은 시각으로 한 행을 쓴다. OAuth 연결·기존 해시·역할·로그인/종료 시각·소속·발급 순번과 TransitionEvidence에 대한 쓰기는 0이다. 고정 문장에 더해 행 검사에서 명세의 해당 계정·대상·OLD와 허용한 NEW를 일치시킨다. 이미 보강된 OLD는 변경 불가다. 사건 삽입도 같은 세션의 최초 보강에만 허용한다. 파생 쓰기나 미승인 trigger가 발견되면 진입을 닫는다. 시험에서는 독립된 행 변경 관찰로 추가 갱신 후 원복, 다른 계정 한 행 바꿔치기, 사건 누락을 T16의 독립 실패 분기로 각각 주입한다. 허용하지 않은 쓰기는 제한 경계에서 거절하고 차이는 전부 rollback한다.
- **재실행**. 한 계정 전체가 원래 미적용 상태이고 독립 기록에도 미확정임을 입증해야 최초 실행 가능하다. 커밋이 확인되면 같은 기준점의 동일한 기확정 결과는 0행 변경이다. 새 시각으로 기준 사건을 다시 쓰지 않는다. 부분 일치·다른 기준점·commit 불명·증거 단독 잔존은 자동 재실행 금지다. T 밖의 별도 대사자는 동결 지점·신뢰한 실행 번호와 계정·예상 변경 명세를 독립 보존하고, 이전 연결의 종료와 실제 확정 내역을 새 관찰로 대조한다. 복원으로 이력이 끊겼다면 [복원 절차](#b05-recovery)를 우선한다. 확정 이후 실제 전이가 있으면 최초·후속 판 전체로 검산한다. 독립 기록이 늦게 도착하면 그때까지 불명 상태로 둔다. 재실행 표지 자체가 자격을 발급하지 않는다.
- **실행자**. [B02 역할](../../../BE/prisma/permissions/protected-roles.sql)은 격리 초기화용이다. DDL 소유와 승인한 한시적 이행 호출자를 분리한다. BASELINE은 고정 대상과 단계만 받는 이행 전용 진입에서만 허용한다. 소유자는 NOLOGIN·최소 권한, SECURITY DEFINER의 search_path는 pg_catalog, 쓰기가 통제된 내부 스키마, pg_temp 순으로 고정한다. 관계·함수 이름은 스키마로 한정하고 동적 임의 SQL을 금지한다. 생성 T 안에서 PUBLIC·기본 GRANT·직접 SELECT/DML/TRUNCATE·내부 EXECUTE·role 전환·소유권 우회를 점검한다. oh_writer·oh_cleaner에 BASELINE 또는 임의 삭제를 열지 않는다. 원본 판정과 사건 검사는 내부 전용이다. 이행 주체는 소유권·멤버십이 없는 한시적 전용 로그인(NOINHERIT, 비관리자, DB/role 생성·복제·RLS 우회 금지)으로 고정하고, 실제 session_user와 백엔드 로그인·활성·명시적 실행권을 진입과 마지막 검사에서 확인한다. DEFINER 안의 current_user는 함수 소유자다. 기존 login_allowed는 기대 로그인·진입 함수를 인수로 받는다. 이행용으로 재사용할 경우 신뢰한 함수가 두 값을 고정하고 호출자는 선택하지 못한다. writer·cleaner의 기존 진입과 소유 역할에 이행 권한을 추가하지 않는다. 이행 역할과 허용 범위를 확인할 수 없으면 중단한다.
- **권한의 경계**. 호출자는 지정 DB 접속·진입 스키마 사용·승인된 진입 서명 실행만 가능하다. 변경 불가한 사전 명세의 실행 번호와 해당 계정의 대응을 진입 안에서 대조한다. 호출자가 상태·판·시각·동결 여부를 지정하지 않는다. 별도 비로그인 함수 소유자에만 필요한 조회·내부 검사, 위 보강 열 갱신과 사건 삽입을 허용한다. 기존 연결은 쓰기가 닫힌 상태에서 읽고 User 잠금과 동결로 보호한다. [잠금용 열 권한](../COMMON/DB-SCHEMA/COMMON.md)은 실제 잠그는 표에만 한정하고, 직접 쓸 수 없는 사건 범위는 잠근 부모로 직렬화한다. 동결을 우회하는 연결·사건 작성자가 있으면 진입하지 않는다. 이행에 순번 소비·재설정 권한은 없다.
- **권한 확인**. 기존 login_allowed의 실행 허용 대상은 두 소유자뿐이다. 격리 환경의 전용 소유자가 고정 인수로 이 검사를 쓰려면 내부 스키마 사용과 해당 검사 실행만 추가한다. 이 검사는 유효 권한을 보므로 별도로 실제 ACL에서 지정 주체의 직접 부여·비위임, PUBLIC·기본 권한·기타 경유 권한 부재까지 확인한다. 호출 전 current_user와 session_user 일치 및 RC 쓰기 가능 여부를 확인한다. 진입 안에서도 RC 변경 T가 아니면 거절한다. RR에서는 대기 뒤 새 SQL도 옛 권한을 볼 수 있다. 권한 변화는 마지막 검사에서도 확인한다. 기능상 무관한 기존 소유자·일반 풀의 권한을 늘리지 않는다.
- **호출 책임**. [변경 runner](../../../BE/src/shared/infrastructure/prisma/prisma-protected-change.ts)는 oh_writer 전용이다. BASELINE을 편의상 거기에 허용하지 않는다. 이행은 별도 통제된 연결로 한 단위 한 진입·즉시 확정한다. 후속 application은 공개 port·동일 TransactionContext로 조정하고 Prisma는 infrastructure에 둔다. 일반 TransactionManager만으로 보호 변경을 보장하지 않는다. 보호 조회는 ProtectedTransactionManager의 RR READ ONLY 최초 관찰과 같은 주체의 별도 RC 재인가, 잠금형 대사는 RC를 사용한다. 이행 한 단위의 단조 시간 예산을 연결 대기부터 공유한다. 역할 대조 뒤 남은 시간으로 DB 제한을 줄이고, 진입 직전과 반환 직후에도 잔여 시간을 확인한다. 외부 대사는 T 밖에서 한다.
- **마지막 대기**. [S65-03](../COMMON/DB-SCHEMA/COMMON.md#final-write)에 따라 VOLATILE 진입 내부에서 지연 검사 IMMEDIATE 후 새 SQL로 실제 로그인·권한·동결 지속·대상 일치·기한을 재검사한다. 마지막 SQL에서도 명세와 보호한 전후값, 이행 허가의 유효 구간, ACTIVE 기한을 DB 현재 시각으로 확인한다. 07에서는 기존 해시를 소모하지 않는다. 기한 경과 시 열 보강과 사건을 함께 취소한다. 이후 추가 SQL 없이 commit한다. 교착·timeout·제약 오류는 전파하고 rollback·연결 반환한다. 확정 경계의 단절은 ChangeCommitUnknown에 준해 대사한다. 별도 성공 원장·outbox·원격 재시도는 이행 자체에 필요 없다.

<a id="b05-recovery"></a>
### 복원과 자격 부활 차단

1. 복원본은 기동 전부터 별도 네트워크·접속권으로 격리한다. 이전 인스턴스·풀·쿠키·발급키·대기 요청·worker의 재사용을 먼저 막는다. 원본과 사건이 함께 사라진 경우 같은 백업의 최신 판만으로 유실을 발견할 수 없다.
2. 운영·보안은 승인된 독립 근거에서 마지막 확정·회수·정지·폐기 범위와 순번 발급 상한을 대조한다. 상한 H는 계정·종료 포함 슬롯·시퀀스의 이미 예약/소비된 값·진행/제한/복구 순번·후속 암호 차단선·독립 자료 전체의 최댓값이다. DB 내 두 열만으로 초기화하지 않는다. 신뢰 가능한 H보다 큰 다음 값이 가능해야 한다. H가 불명·역행·bigint 최대면 발급 중단이다. 비교 키가 없으면 해시 문자열 일치로 대체하지 않는다.
3. **발급 순번은 자료와 따로 대사한다.** 처음부터 사용하지 않은 시퀀스의 첫 값은 1이다. CACHE 1에서 is_called가 참이면 last_value까지 소비한 것으로 보고, 거짓이면 그 값은 다음 후보로 보되 과거 소비·예약 상한은 독립 근거에서 유지한다. rollback된 할당도 재사용하지 않는다. 복구 담당이 옛 연결을 닫고 다음 후보와 H+1 중 큰 값 이상에서만 재개한다. 배정 전 최대값을 검사해 덧셈 넘침을 막는다. 검사하려고 실순번을 소비하거나 재처리 때 하향 재설정하지 않는다.
4. 순번 증가만으로 복원된 옛 JWT·refresh·대기 시도가 사라지지 않는다. 이행 후 폐기한 자격의 거절을 모든 소비자에서 확인하고 격리 대상은 계속 거절한다. 독립 대사가 불가능하면 영향 범위를 닫고 신뢰 근거 복구 또는 별도 승인한 전면 차단·키/신뢰 범위 전환과 새 본인 확인 절차를 거친다. 소유권·상태가 불명인 계정은 재인증만으로 열지 않는다. 파기 대상의 복원 재유입도 대사한 뒤 보안·운영의 재개 승인을 받는다.

<a id="b05-vectors"></a>
### 07 합성 자료와 기대값 · 격리 전용

[기존 격리 도구](../../../BE/test/permissions/isolated-postgres.ts)의 PG17 임시 클러스터·loopback 임의 포트·분리 로그인·덤프/복원·정리 원칙을 재사용한다. 계약 당시 두 모드 중 evidence에서만 덤프가 가능했다. 07은 credentials 모드로 새 권한과 원본·복원·이력 대조 DB를 분리한다. B03의 마지막 파일과 76개 SQL 검사는 유지한다. 07용 빈 DB에서도 동일한 파일 목록을 확인하고 07 대상만 별도로 추가한다. evidence.sql의 가상 명령을 실자격 원본으로 쓰지 않는다. 무효 입력은 별도 합성 입력 집합에서 판정하고 정상 DB 제약 거절도 별도로 검사한다. 운영 자료·환경 자격·기존 볼륨·서비스는 사용하지 않는다. 실패 시에도 해당 실행의 연결·덤프·프로세스만 정리한다.

**격리 경계**. 현재 도구의 [초기화](../../../BE/prisma/permissions/protected-roles.sql)는 빈 DB에서만 허용한다. 승인된 후속 작업도 새 클러스터의 이름·데이터 경로·포트·로그인과 초기화 표지를 확인한 뒤 선행 SQL보다 먼저 한 번만 실행한다. [Prisma의 두 접속 설정](../../../BE/prisma/schema.prisma) DATABASE_URL과 DIRECT_URL, 관리 도구·구/신 Client의 대상까지 생성한 시험 자원으로 고정한다. 기존 환경 파일을 불러오거나 수정하지 않는다. 하나라도 다르거나 확인되지 않으면 접속 전에 중단한다. 계약 당시 접속 허용 목록에는 이행자가 없었다. 새 시험 모드에서 원본 시험 DB에만 이행자와 권한 거절 대조군의 한시 로그인·접속을 허용한다. 복원본은 처음부터 별도 관리 접속만 허용하고 PUBLIC·writer·cleaner·이행자의 접속, 복원된 함수의 실행권과 기존 풀 우회를 각각 대조한다. 연결 거절과 함수 권한 거절은 서로 다른 검사다. 기존 evidence 모드의 76개 검증과 누락 감지는 그대로 둔다.

**산출물 경계**. 기존 Prisma 원본과 자동 배포 경로에서 분리한 07용 구조·이행 자료를 사용한다. C에서는 구 Client와 nullable 확장본용 Client를, F에서는 필수 열이 반영된 최종본용 Client를 각각 대조한다. 합성 명세·장애 주입·전이 모의·조건부 제약은 제품에서 실행되지 않아야 한다. 실제 배포 경로에 자동 적용되는 변경, 기존 이력 보정, 자격 발급 기능은 제외한다. 이행 진입·제약·권한·검사는 격리본에서 실제로 작동해야 한다. 시험의 기대값이나 호출자 검사만으로 대신하지 않는다.

**표본 기본값**. 달리 적지 않으면 U는 활성·미삭제 USER, D는 해당 U의 활성 기기, O는 독립 대사된 연결이다. D의 해시와 ACTIVE 세션의 현재 해시는 목적별로 다른 합성 소문자 hex 64자리, 종료 세션 해시는 NULL이다. 미해당 종료 시각과 선택 개인정보는 NULL이다. 기존 행의 생성·초기 수정은 t−100, 종료행의 수정은 해당 종료 시각이다. 최초 보강 전 네 열은 NULL, 기존 사건은 0건이다. 한 사례 안의 대안도 최초 상태를 따로 복제한다.

**고정 표본**. `U1` 같은 기호는 `00000000-0000-4000-8000-` 뒤에 종류 두 자리(U=10, O=20, D=30, S=40, W=50, M=60, A=70)와 번호 열 자리를 0으로 채운 UUID다. 예를 들어 S1은 `00000000-0000-4000-8000-400000000001`이다. t0는 2026-12-30T00:00:00.000Z, t+N은 N초 후다. 각 행은 명시한 연결 외에는 깨끗한 독립 사본이다. t0는 산술 예시다. 실행할 때는 각 사본의 DB 현재 시각에 맞춰 같은 간격으로 준비한다. 관찰 시각은 잠금 뒤 DB에서 한 번 얻고 마지막 검사는 대기 뒤 새로 읽는다. 기한과 같아도 만료다. 실제 시계가 예상 구간을 벗어나거나 대기를 확인하지 못하면 해당 표본을 다시 준비한다. 아래 판정은 합성 자료의 예상 결과이며 실측·실제 TTL·사용자 선택이 아니다.

| 사례 | 고정 입력과 순서 | 예상 결과·거절 이유 |
| --- | --- | --- |
| T01 정상 이행 | U1 ACTIVE·USER, O1의 단일 발급자/tenant·GOOGLE·subject p1 입증. D1 MOBILE·D2 WORK_LAPTOP 활성. S1(D1) ACTIVE t+60 만료·현재 해시 유효, S2(D1) REVOKED 회수 t−1·만료 t+60, S3(D2) EXPIRED 만료 t−2. 이전 요청 차단·현 상태와 비교 근거 대사 완료 | U 1·D 2·S 3행 기술 열 보강, O 변경 0. 차단선·슬롯 각 0, S 각각 (세대,판)=(0,0), BASELINE 3행의 결과 상태가 순서대로 ACTIVE·REVOKED·EXPIRED. 관찰 시각 하나, 순번 소비·신규 발급·접근 허용 0. S1의 구 JWT·고정 쿠키·세대 0 LOGIN/ROTATE 시도 모두 거절하고 3사건 유지 |
| T02 주소 충돌 | U1·U2에 O1·O2만 각각 연결. 서로 다른 것으로 입증한 p1·p2가 같은 주소의 대소문자 변형을 사용. 변경·재사용·검증 미상도 반복 | 두 User만 보강, 연결 두 행 불변·사건 0. 동일인 판정·주소 자격 생성·자동 연결·승격 0. 주소 경로 보류 |
| T03 주체 충돌 | O1과 legacy O2의 저장 키는 서로 다르나 외부 대사 결과 같은 p1, 소유자는 U1·U2. 반대로 issuer가 다른 같은 문자열도 비교 | 각각 복수 귀속·namespace 부족으로 양쪽 격리, 보강·사건 0. 같은 provider·같은 저장 키는 기존 UNIQUE가 막으므로 별도 입력에서 비교한다. 같은 소유자의 두 행도 자동 삭제 0 |
| T04 기기·세션 | T01의 이행 전 사본에 별도 해시·t+60 만료 ACTIVE S4(D1) 또는 같은 MOBILE의 D3만 추가. 별도로 U2의 MOBILE D3에 D1과 같은 기기 해시 사용 | 단일 활성 분기의 앞 두 경우 각각 세션·기기 중복으로 보류한다. 키 미적용도 실사용 승인 근거가 아니다. U2의 기기는 별도 귀속, 합치거나 U1을 회수하지 않는다 |
| T05 만료 경계 | T01의 S1 기한을 t0로 놓고 직전과 도달 시점을 비교한다. 별도로 기한 전 쓰기 후 지연 검사에서 기다려 기한 뒤에 해제한다. 다른 사본은 S2에만 해시 잔존 | 기한 직전에는 시간 조건만 충족한다. t0부터는 만료로 보류, 대기 후에는 6행 보강과 3사건 전부 rollback. S2는 종료 해시 위반으로 보류. 소급 종료 0 |
| T06 이력 공백 | T01에서 과거 회전·정지선·발급 순서·세대 증명 하나씩 제외하고 원상태와 동결 근거는 유지. 별도로 필수 해시 비교 키 유실 또는 동일 sid·서명만 존재 | 모두 옛 자격 사용·승격 0. 현재 상태와 과거 요청 차단을 별도로 입증한 전자는 T01처럼 6행 보강과 관찰 3건까지만 허용한다. 후자는 대조 불가로 보강·사건 0. 이미 있던 판 유실은 T13 적용 |
| T07 신규 전이 | 최종 구조의 별도 U1·MOBILE D4, 기존 S 없음. 새 S4(만료 t+60)에 t+1 ISSUE(1,0), t+2 같은 이전 해시로 두 ROTATE 시도, t+3 같은 기기 재로그인, t+4 세대 1 logout, t+5 세대 2 logout | 회전 승자 1건 (1,1), LOGIN (2,2), 옛 요청은 0행, REVOKE (2,3)·해시 NULL. 사건 총 4, 공통 중복 0. 동일 세대 회전 자체는 기존 access를 소급 폐기하지 않는다 |
| T08 정지·해제 | U1의 서로 다른 슬롯 D1·D2에 각각 S1·S2 ACTIVE(1,0), 만료 t+60. 접수 41, 정지 42로 둘 다 회수, 정지 중 접수 43, 해제 44, 지연 41·43, 새 증명 45 | 두 세션 각각 (1,1) REVOKED, 해시 NULL, ISSUE 포함 총 4사건. 차단선 44 유지. 41·43 및 과거 bearer·refresh 거절. 45만 새 발급 심사 가능. 삭제 계정은 해제 경로 없음 |
| T09 슬롯 경합 | U1 차단선 44, D2 슬롯 최댓값 46. 48(D2)·49(D1) 접수 후 D1을 50에 먼저 종료. 지연 48·49와 50 재도착, 새 51(D1 슬롯)을 각각 판정 | 해당 슬롯은 49·50 거절, 51만 심사. 다른 슬롯에서 대기하던 별도 접수 48은 48 > max(44,46)이므로 순번 검사 통과. 종료행을 빼면 49를 잘못 허용한다 |
| T10 사람·공간 | W1·M1(U1)·사람 A1에서 각각 A1 누락, 같은 소속의 사람 A2 추가, W2의 A3 제시, 대기 중 M1의 SYSTEM A2를 사람으로 변경한 입력 대조 | 첫 행 선택 금지. 동일 공간·활성 소속·사람 단일성 실패로 업무 접근 0. 소속과 기존 모든 후보를 보호한 뒤 재검사한다 |
| T11 재가입 | W1 접근판 8, 수락한 M1 판 1 제거 → 새 M2 초대 → 수락. 다른 변경 없이 옛 요청이 마지막에 도착 | [소속 사건](../COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#access-events) 기준 W 9→10→11, M1 종료판 2, M2 판 0→1. 이전 M1·Actor와 현재 M2를 교환하지 않는다. 과거 기여 유지, 07의 W·M·A 쓰기 0 |
| T12 부모·유일성 | U2도 준비하고 T01의 S1을 처음 넣을 때 userId만 U2로 둔다. 별도 사본마다 기기 누락·NULL, 중복 provider 쌍, D2의 새 ACTIVE S4에 S1 해시 복제를 각각 주입 | 교차 소유는 기존 단독 FK 통과·새 복합 FK 거절. 고아·NULL·연결 중복은 기존 FK·NOT NULL·UNIQUE에서, 동일 해시는 현재 해시 키에서 거절. 이행 전 위반 자료는 별도 입력 대사로 격리 |
| T13 부분 유실 | T07 결과에서 판 0·중간 1·마지막 3 또는 부모만 유실. 같은 건수로 다른 S의 사건 치환 | 한 판 유실마다 4→3건, 치환은 총 4건이어도 S4의 집합 불일치. 시작·연속·최신·귀속/역방향 각각 검출. 접근·원 결과 재발급·BASELINE 재생성 0 |
| T14 재실행 | T01과 동일 기준점으로 다시 요청. 별도로 commit 응답만 소실 | 독립 확인 전 재호출 0. 확정 대사 일치 시 3사건·최초 시각 유지, 추가 변경 0. rollback 확인과 사전값 전부 일치 시에만 처음부터 다시 6행·3사건 |
| T15 동결 경쟁 | 로그인과 logout을 각각 동결 직전·직후, 외부 결과를 동결 뒤에 도착시킨다 | 먼저 확정된 회수는 최종 입력에 포함하고 잔존 해시는 T05로 보류한다. 미결은 기준점 보류, 이후 구 쓰기 0. 재개 뒤 옛 결과에 새 순번 부여 0 |
| T16 부분 실패 | U1 T01 확정 뒤 독립 U2·D3(MOBILE)·S4와 S5(T01의 S1·S2 상태, 별도 해시)의 두 번째 사건 실패 또는 모의 지연 FK 실패 | U1의 세 사건 유지, U2 보강 4행·사건 2건 목표에서 확정은 모두 0, 개방 0. U2 원본 재대조 뒤에만 재개 |
| T17 복원 | 복원본 슬롯 50·계정 44이나 독립 근거에는 55에서 회수, 57까지 순번 소비 | 남은 다음 후보가 51이면 58, 이미 61이면 61 유지. 복원본의 ACTIVE 거절, 55 회수 대사 전 발급 0. 독립 근거까지 없으면 자동 재개 0 |
| T18 최소 권한 | 기존 writer·정리자·별도 비승인 로그인과 이행자의 직접 조회·DML/TRUNCATE·시퀀스 조작·내부 호출, 미승인 기준점 호출. 허용 로그인으로 RR 직접 호출. 별도 연결로 지연 대기 중 LOGIN·EXECUTE·USAGE·CONNECT를 하나씩 회수 | 권한 거절과 RR의 격리 수준 거절을 구분한다. PUBLIC은 ACL에서 확인한다. 이미 연결된 이행자도 마지막 검사 실패 시 전체 rollback. 정상 권한의 대조군은 T01 |
| T19 경계·고갈 | 음수·한쪽 NULL·상태와 종료시각 불일치, 세대 2147483647, 사건 판 또는 발급 상한 9223372036854775807 | 잘못된 조합 거절. 증가 불가 시 순환·재발급·임의 0 재설정 없이 사용 차단 후 폭 확장 검토 |
| T20 권한·호환 | 일반 U1의 메일만 관리자 설정과 일치, M1은 Owner. 별도 ADMIN U2는 M 없음. 구 Client가 네 신규 열을 모르는 상태로 읽기·쓰기 | 관리자 신규 부여·공간 신설 0. C에서 구 조회 결과 유지·구 쓰기 시 추가 열 NULL, D 이후 구 접근 거절. F에서 새 제약과 실행권 회수 확인. 구 검증기·현 로컬 목·소속으로 새 세대 증명 불가 |

**검산 방법**. T07~09의 후속 전이는 자격 발급 없이 독립 사본에서만 모의한다. T07의 최초 접수·재로그인·유효 logout은 슬롯 순번 1→2→3으로 두고 회전으로 슬롯을 올리지 않는다. 해시는 발급·회전·재로그인마다 바뀐다. T08은 앞선 슬롯 순번 39·40, T09는 종료 슬롯을 포함해 기배정한 순서와 늦게 도착한 순서를 구분한다. T10~11은 모의 입력 대조다. 현행 소속 UNIQUE(workspaceId,userId)를 풀거나 실제 소속에 판을 추가하지 않는다. T13은 유효 DB의 부분 삭제 거절과 이미 손상된 독립 입력의 탐지를 따로 본다.

T05·16·18의 지연 대기에서는 다른 연결로 진입을 확인하고 각각 기한 도달·실패 조건·권한 변경을 확인한 뒤 잠금을 놓는다. T18은 이미 열린 DB 연결에서 실제 GRANT 회수와 역할 멤버십 추가를 각각 확인한다. 정상 대조군과 권한별 거절 이유를 구분하고 스키마 거절 뒤에도 객체 ACL을 확인한다. T19는 정수 한계 직전의 증가와 한계에서의 거절을 나눠 검산한다. 큰 판은 독립 경계값으로 비교하고 중간 사건이 없는 행을 정상 이력으로 인정하지 않는다. T20의 관리자 주소는 입력 비교용이며 실제 관리자 공급·공간 변경이 없다.

B03 검토 당시의 Prisma SetNull 경고 4건은 [기존 ListEntryValueDefinition 복합 참조의 열 지정 SET NULL](../../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/CRM_CORE_SCHEMA_DRAFT.md)과 대조하고, 새 인증 FK의 경고와 분리한다. 당시 결과와 이번 실행은 분리 기록한다. 복수 연결의 대기 진입을 확인한 뒤 순서를 바꿔 검사한다. 실패 원인을 분리하도록 T03~06·12·13·16·18·19의 오류는 각각 정상 사본에서 한 번에 하나씩 주입한다. 정상 대조군과 함께 거절 지점·원인·실제 원본/사건 수·잔여 연결·재호출 수를 확인한다. 07은 합성 자료·제한 진입·실제 낮은 권한과 이행 절차를 검증한다. T07~11·20의 실제 API·브라우저·소속 전이는 후속 계약에서 검증한다. 기존 B01~03 회귀, 빈 DB·구조 확장 전 사본 두 경로, 구 Client·신 Client, Prisma validate/generate·이행 이력·부분 실패, 쿼리 계획·잠금·WAL·백업/복원 비용은 실행 후 판정한다. [기존 빈 경로 문제](../EXISTING_BACKEND.md#b05-empty-dir)는 SQL 재현 성공으로 종결하지 않는다.

#### 07 격리 실행 방법과 산출물

- BE 안에서 PostgreSQL 17 도구의 절대 bin 경로만 `B02_PG_BIN`에 지정한다. `pnpm.cmd run test:db-credentials`는 [새 루트의 세 Client](../../../BE/test/credentials/isolated-clients.mjs)와 [독립 클러스터](../../../BE/test/permissions/isolated-postgres.ts)를 쓴다. `pnpm.cmd run test --runInBand migration.spec.ts`로 [입력 대조](../../../BE/test/credentials/migration.spec.ts)도 함께 확인한다. 제품 .env·서버·운영 DB·토큰이 필요하지 않다. URL을 인수로 전달하지 않는다.
- [C](../../../BE/test/credentials/expand.sql) → [D](../../../BE/test/credentials/freeze.sql)와 [제한 진입](../../../BE/test/credentials/baseline.sql) → [동결 명세](../../../BE/test/credentials/prisma-inventory.ts) → [E 한 계정](../../../BE/test/credentials/prisma-baseline.ts) → [F](../../../BE/test/credentials/finish.sql) 순서다. D와 제한 진입은 같은 설치 T다. 파일 하나씩 제품 DB에 배포하지 않는다. [권한·대기](../../../BE/test/credentials/permissions.ts)와 [전이 모의](../../../BE/test/credentials/simulation.ts), [실패 주입](../../../BE/test/credentials/faults.sql)은 격리 시험 전용이다.
- 07의 사전 명세와 동결 허가는 해당 DB에 하나만 둔다. 계정과 원 연결·기기·세션의 독립 표본을 [대조](../../../BE/test/credentials/migration.ts)하고 관찰 시각을 제외한 비교값을 UTC에서 고정한다. 설치 시점의 권한·함수·트리거와 동결 명세를 구분해 고정한다. 이후 동결 중지·회복 외에는 명세·실행 번호·기한 변경을 거절한다. 최초 캡처에서 받은 계정별 비교값은 DB 밖의 합성 대사자가 보관하고 재조회 때 현재 자료로 덮어쓰지 않는다. 일반 호출권으로 승인 자료를 지정·수정할 수 없다. 원본과 함께 사라진 모든 증거는 이 DB에서 복구할 수 없다. 외부 대사와 복원 근거의 실운영 보관·파기는 미결이다.

<a id="b06-server"></a>
## 08 · 관리자 자격 경계 · AUTH-08 격리 계약 confirmed, 08 구현·자체 점검 통과

[선행 확인과 실제 결과](../EXECUTION_PLAN.md#stage7-b06-08) · [묶음 재점검](../EXECUTION_PLAN.md#stage7-b06-implementation). 환경 파일 없는 별도 사본에 고정 의존성을 설치하고 B02_PG_BIN에 전용 PostgreSQL 17 bin을 지정한다. BE의 `pnpm.cmd run test:admin-auth`와 `pnpm.cmd run test:admin-connection`은 각각 새 클러스터를 소유한다. 후자는 같은 트리의 FE/admin-web 의존성과 전용 Chromium이 필요하다. [조립](../../../BE/test/admin/admin-fixture.ts)에서만 [08 Controller](../../../BE/src/modules/auth/presentation/http/admin-verification.controller.ts)와 최소 읽기 연결을 사용한다. 사용자 검수나 제품 전환을 자동 승인하지 않는다.

[AUTH-08](../COMMON/API-SPEC/AUTH_API.md#api-auth-08) · [최종 조회](../COMMON/DB-SCHEMA/AUTH.md#b06-read) · [수용 시험](../COMMON/PLANNING-REVIEW.md#b06-gate) · [승인 조건](../OPEN_QUESTIONS.md#b06-decisions). **격리한 송수신 한 쌍**에 한정한다. 공통부를 기존 [main.ts](../../../BE/src/main.ts)의 자동 parser·CORS·filter 위에 추가하면 순서 검사가 거절하고 다른 업무 경로가 닫힐 수 있다. 기존 진입점과 구 소비자를 보존한다.

1. [05 조립](#b04-server)에서 격리 앱에 고정 GET 하나만 등록한다. admin, omit, bearer required, jsonBytes 없음, 성공 200 json, validate 결과 read다. 현재 [등록 검사](../../../BE/src/shared/presentation/http/http-boundary.ts)는 GET의 jsonBytes와 일반 headers에 content-type을 넣는 방법을 모두 거절한다. [출처 검사](../../../BE/src/shared/presentation/http/http-origin.ts)와 수신부에 **이 경로에만** 구 무본문 JSON 헤더 허용을 명시할 수 있게 한다. OPTIONS 이름과 본 요청에 같은 제한을 쓰고 0바이트 확인 후 매체를 검증한다. 임의 GET·본문 허용이나 전체 headers 제한 완화는 금지한다. 외피의 복합 오류는 [08 순서](../COMMON/API-SPEC/AUTH_API.md#b06-errors)로 판정한다. 현재 checkOrigin의 필드 순회에서 처음 만난 오류나 입력 생성 뒤에만 실행되는 mapError에 맡기지 않는다.
2. 전송 외피 → 공통 Bearer 형식 → 소유 Guard에서 AuthGuard의 검증 책임과 AdminGuard의 역할 검사를 순서대로 한 번만 수행 → 금지 query 등 의미 검증 → Auth application의 최종 본인 조회 → 안전한 DTO·송신 순이다. 전역·controller에 같은 Guard를 중복 등록하지 않는다. 공통 검사의 Bearer scheme 대소문자 무관·한 칸·단일 토큰 문법과 실제 Guard에 전달한 값이 일치해야 한다. 기존 AuthGuard의 대소문자 고정·앞 두 값 분리와 local 목 수용을 엄격 검증으로 간주하지 않는다. [기존 문맥](../../../BE/src/shared/application/context/current-user.context.ts)에 없는 검증 세대·기한은 Auth의 요청 전용 타입으로 전달한다. 원 토큰을 저장소·로그로 넘기지 않는다.
3. Auth application이 조회 port와 남은 예산을 소유한다. User 소유 정보는 합의한 읽기 범위의 투영으로 제한하고 다른 모듈의 저장소를 직접 주입하지 않는다. Nest·Express·Prisma 타입은 adapter 안에 둔다. Guard 뒤 **새 RC 한 문장**에서 계정·기기·세션·현재 역할과 응답을 함께 읽는다. [getMe의 include](../../../BE/src/modules/auth/infrastructure/persistence/prisma-auth.repository.ts) 한 호출만으로 동일 SQL을 보장하지 않는다. 여러 문장이 필요하면 [보호 조회](#b04-server)의 RR READ ONLY와 별도 RC 최종 재인가를 사용하고 같은 주체·목적과 요청 예산, 각 단계 안의 동일 TransactionContext를 지킨다. 달라진 이전 투영은 [공통 읽기 판정](../COMMON/API-SPEC/AUTH_API.md#initial-read)에 따라 폐기한다. 인가 거절은 즉시 종료하고 인가가 유효한 투영 차이만 남은 예산 안에서 한 번 새로 읽는다. 계속 바뀌면 503 READ_FAILED다. 클라이언트 재송신은 없다.
4. 풀 대기·검증·직렬화·송신 전까지 최초 RequestTimeBudget을 공유한다. 자격 기한은 아래 성공 송신 조건으로 검사한다. 예산 만료는 조회 실패다. 변경 transaction·잠금형 변경 runner·세션 갱신·이행 권한·필수 사건 기록은 없다. 취소 시 가능한 I/O를 중단하고 시간 제한과 연결 반환을 확인한다. 응답 시작 뒤 실패는 연결을 닫고 두 번째 응답을 만들지 않는다. 마지막 현재 읽기 뒤의 역할 변경을 실시간 통지한다고 약속하지 않는다.
5. [현 mapper](../../../BE/src/modules/auth/application/auth-response.ts)의 ADMIN 상수를 권한 근거로 쓰지 않는다. 검증된 projection만 허용하고 응답 오류는 [08 판독표](../COMMON/API-SPEC/AUTH_API.md#b06-errors)의 고정 조합으로 제한한다. 공통 HttpException 403 기본값은 FORBIDDEN이므로 AdminGuard의 정해진 코드·비활성·무효 자격을 명시 매핑한다. 임의 message·중첩 객체를 반사하지 않는다. HTTP 종료와 업무 진단을 구분해 중복 로그를 남기지 않는다.
6. 격리 시험은 별도 키·발급자·대상의 합성 App 자격과 07의 전용 최종 구조를 사용한다. 합성 입력 생성은 시험에만 둔다. 실제 서명 검증·저장소·Guard·mapper·HTTP를 시험용 성공 callback으로 대체하지 않는다. 낮은 읽기 권한으로 필요한 투영만 확인한다. 제품 Client·schema·기존 migration·실계정·기존 서버 설정·기존 로그인/발급·배포 경로에 격리본을 섞지 않는다. [07 동결 제약](../../../BE/test/credentials/freeze.sql)과 [마지막 유효화](../../../BE/test/credentials/finish.sql)를 지킨다. 표본 준비자와 08 조회 연결을 분리하고, 조회자는 필요한 열의 읽기만 허용한다. 이행 호출·순번 소비·직접 쓰기·세션 사건 추가는 모두 거절한다. 07의 실개방 단계는 닫아 둔다.

**08의 성공 송신 조건**. [sendHttpReply](../../../BE/src/shared/presentation/http/http-boundary.ts)는 08의 직렬화·크기 검사 뒤 요청 예산과 필수 송신 검사를 함께 적용한다. 08은 최종 조회 시 검증한 두 만료 시각과 남은 시간까지 내부 문맥에 보관한다. 200 직렬화 직후 첫 헤더 확정 전에 연결·공통 예산을 먼저 확인하고, 신뢰한 UTC 시각이 JWT exp 이상이면 AUTH_REQUIRED, 그 외 세션 만료 이상이면 SESSION_EXPIRED로 닫는다. 두 시계가 같은 기준을 쓰는 격리 환경에서만 조립한다. 최종 SQL 호출 직전부터 잰 단조 경과가 DB가 준 잔여 시간 이상인데 UTC 만료를 확인할 수 없거나 필수 시간 근거가 빠졌다면 503 READ_FAILED로 닫는다. 이 조건은 남은 시간을 늘릴 수 없다. 별도 원격 호출·두 번째 직렬화·기한의 DTO 노출 없이 검사한다. 성공 바이트를 보낸 뒤의 만료·역할 회수는 다음 보호 요청에서 다시 확인한다.

<a id="b07-runbook"></a>
## 10·11 · 소속 이행과 접근 권한 회수 · 격리 절차 확정

[2026-12-31 KST 사용자 승인 B07-D1 A안](../EXECUTION_PLAN.md#stage7-b07-confirmation)의 합성 자료에만 적용한다. A~F와 G의 개방 거절 및 11의 격리 검증 절차만 합의했다. 구현·실행은 미착수다.

[소유 모델·전이](../COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#b07-access) · [승인과 중단선](../OPEN_QUESTIONS.md#b07-decisions) · [수용 사례](../COMMON/PLANNING-REVIEW.md#b07-gate). 위 신규 모델 색인의 10은 D02를 처음 다루는 행이다. 10에서 초대·참여 관계·소속 사건·Auth 시도 네 모델을 한꺼번에 추가하지 않는다. 11의 사건 외 신규 업무 원본은 각 소유 행까지 보류한다.

### 10의 실행 순서와 대사

| 순서·주체 | 실행 전제·변경과 검산 | 실패와 재개 |
| --- | --- | --- |
| A · 격리 준비자 | [기존 클러스터 생성기](../../../BE/test/permissions/isolated-postgres.ts)와 [Client 생성기](../../../BE/test/credentials/isolated-clients.mjs)를 먼저 대조한다. 07의 F까지 완료하고 07 실행권을 닫은 새 합성 사본만 사용한다. 제품 설정 로드 금지. 전용 경로·생성 표지·실경로·포트·접속 DB/로그인·Client별 대상·복원 DB 분리와 소유를 접속 전후 확인한다. | 불일치 시 접속·초기화 금지. 기존 DB 대체 금지. 기존 SQL 76개 재현과 빈 이력 디렉터리로 인한 P3015를 구분한다. 기존 이력을 편집하지 않는다. |
| B · 자료 대사자 | 최소 읽기 권한으로 대상 W, 원래 행 및 역참조의 키·부모·역할·시간·표시 원본의 변경 여부를 독립 명세와 양방향 비교한다. 공간 단위 포함·명시 제외·격리의 합집합은 전체이고 각각 교집합은 0이다. 다른 W를 가리킨 충돌은 양쪽을 보류한다. 승인 자료와 기준본의 백업·복원, 독립 비교 근거를 먼저 확보한다. | 원래 0건과 전부 유실, 동일 건수의 키 치환·부모 교환을 분리한다. 권한 불명·사람 누락·소유권 충돌·시각 역전은 격리하며 삭제·병합·날짜 보정 금지. 공용 제약에 걸리는 미결 행이 남으면 같은 DB의 최종화 전체를 중지한다. 정상 사본에만 다음 단계 적용. |
| C · DDL 소유자 | 구 Client·nullable 확장 Client·최종 Client를 제품 밖에서 따로 생성한다. 기존 enum 값은 보존하고 추가 값 사용은 추가가 commit된 뒤로 분리한다. 기존 필수 열·기본·유일성을 둔 채 W/M 확장 열만 추가한다. 10의 변경 열에 기존 행을 채울 기본값을 두지 않는다. 구 생성·온보딩·조회와 확장 읽기의 실제 열·null·관계를 비교한다. | 구 쓰기 중 새 열이 NULL인 행은 재수집한다. 구 reader의 해석이 다른 상태·역할은 노출하지 않는다. 이 단계 실패 시 신규 경로를 닫고 추가 구조를 남겨 원인부터 확인한다. |
| D · 전환 책임자 | 구 writer와 worker를 중단하고 사용 중 연결·시작한 요청·외부 지연 결과를 배출하거나 차단한다. 구 reader의 접근도 닫고 실제 ACL·기존 pool을 확인한다. 전용 연결을 제외한 구 조회자의 세션·준비된 문장과 소유자 권한으로 실행하는 우회 경로도 조사한다. 마지막 원자료와 독립 명세의 차이를 재분류한 뒤 실행 번호·W·근거 판·시한과 대상 집합을 동결한다. | 동결 전후에 새 M·참조가 들어오면 이전 명세로 진행하지 않는다. 원 실행이 종료됐는지 불명확하면 해당 W를 다시 쓰지 않는다. |
| E · 이행 전용 호출자 | W 하나를 한 RC 변경으로 처리한다. 확정한 원자료와 07의 U 귀속을 잠금 후 다시 검사한다. 추가 열과 명시 갱신 시각만 보강한다. 기초 W/M 각각의 실제 전후값·반환 집합을 명세와 비교하고 A·그룹·기존 참조와 사건의 변화가 0인지 확인한다. 기준의 외부 대사값은 변경 결과만 복사해 만들지 않는다. | 일부 실패 시 해당 W 전체 rollback, 먼저 확정한 다른 W 유지. 재도착은 실행 번호·W·원 명세·확정 시각과 독립 결과를 맞춰 완료 건의 변경 0. 전부 미반영이고 구 실행 종료가 증명돼야 같은 명세로 재개한다. 부분 일치·근거 유실은 중단한다. |
| F · DDL 소유자와 검산자 | 전수 대조 → JOINED 쌍·주소 점유·사람 부분 UNIQUE와 상태·시각 CHECK 검증 → 새 필수 열·기본과 optional 관계 적용 → 새 읽기/쓰기 준비 및 구 소비자 차단 재확인 → 구 전체 쌍 UNIQUE만 해제한다. FK가 쓰는 비부분 키는 유지한다. 최종 Client·카탈로그·인덱스 조건·한글 Prisma 설명과 DB COMMENT까지 대조한다. 이행 실행권 회수 후 이전 연결도 거절한다. 11의 제한 진입이 준비될 때까지 업무 쓰기 경로는 전부 닫아 둔다. | 실패하면 전환 중지. 새 중복 시기나 NULL이 생긴 뒤 기존 UNIQUE·필수 열·구 앱을 그대로 되돌릴 수 없다. 구 백업을 곧바로 열지 않는다. 새 자료 보존과 시점 이후 사건 대사를 거쳐 전진 복구한다. |
| G · 제공 책임자 | 격리 범위에서는 개방 거절만 검사한다. 복원본은 원본 계정의 연결·실행권과 분리한다. 독립 자료의 W/M 판·구성·종료·사건과 계정 차단선·세대 및 07 순번 상한을 복원본과 비교한다. | 복원 시점 이후 회수·재가입·정지·사용한 초대·명령을 배제하지 못하면 읽기·쓰기·재실행 모두 차단한다. 같은 백업 안의 동시 유실은 그 사본만으로 증명할 수 없다. 최신 원본·독립 근거 대사 및 별도 전환 승인 전에는 보류한다. |

**단계마다 다른 권한과 구조**. 07의 [동결](../../../BE/test/credentials/freeze.sql)과 [마감](../../../BE/test/credentials/finish.sql) 이후 oh_legacy와 oh_migrator는 NOLOGIN이며 07의 frozen은 false다. 옛 로그인·동결 표지·자격·마감 함수를 재사용하지 않는다.

- A~C에서 10 전용 구형 호환 로그인을 둔다. 원본 시험 DB에서 기존 공간을 읽고, 사전 승인한 합성 사용자로 구 생성·온보딩에 필요한 W/M/A 열만 읽고 쓴다. U와 자격은 변경하지 않는다. 원래 역할 설정을 바꾸거나 관리자 연결로 호환 성공을 대신하지 않는다. 07 완료본의 인증 구조는 세 Client에 공통이다. 공간 부분만 구형 → 추가 열 5개 nullable → 최종 관계로 바꾼다. 07 생성기의 old·expanded·final은 인증 단계 이름이다. 제품 Client를 재생성하지 않고 임시 출력 경로·열·타입·키를 대조한다. 구형 지원 범위는 이전 공간 계약과 그 실제 호출 경로로 한정한다.
- D에서 구형 로그인과 기존 연결의 읽기·쓰기를 모두 끊는다. 10의 준비자가 독립 명세와 대조한 최종 동결본을 다시 백업한다. B 시점 이후 달라진 키·부모·판·승인 범위를 재심사한다. 미분류·제외·격리 W가 남은 원본에 F의 필수 열을 일괄 적용하지 않는다. K01~08의 정상 사본은 모든 부모·자식이 승인된 폐쇄 집합이어야 한다. 문제 사본을 삭제하거나 정규화해서 정상 사본으로 쓰지 않는다.
- E에서는 별도 이행 로그인과 비로그인 함수 소유자만 쓴다. 10 전용 실행 번호와 W의 조합을 한 번만 승인한다. 명세 판·동결 번호·시한·원자료·예상 수정 열을 바인딩하고 같은 W에 다른 실행이 들어와 기준을 다시 만들지 못하게 한다. 명세는 이행자가 수정할 수 없다. 명세와 별도로 중단 여부를 바꿀 수 있어야 한다. 마지막 검사 전에 중단이 확정되면 그 W는 전체 취소한다. 마지막 검사 뒤의 중단은 미확정 건을 대사한 뒤 판단한다.
- 같은 T에서 실행 번호·W·명세 판·실제 반영 시각과 결과 대응을 이행용 보호 영역에 남긴다. 확정 근거는 commit이 관찰된 뒤 별도 검산자가 원명세·원본·결과를 맞춰 복원 대상 밖에 보관한다. 원 응답만 유실되면 새 연결에서 기존 실행의 종료와 같은 대응을 확인한다. 대사 근거가 모자라면 보류한다. F 이후 재도착은 검산자의 읽기로만 판정한다. 이행권을 되살리지 않는다. 표지와 대사 자료는 합성 이행용이며 제품용 명령 원장이나 과거 소속 사건이 아니다.
- [기존 도구](../../../BE/test/permissions/isolated-postgres.ts)의 허용 로그인·복원 ACL 목록과 단일 sample.dump·복원 DB는 10·11의 여러 시점을 자동 격리하지 않는다. 새 역할은 해당 원본 DB의 loopback에만 허용한다. 백업별 파일과 복원 DB를 분리하거나 시점마다 독립 클러스터를 쓴다. 복원 전부터 관리 연결 외 접근을 막고 복원 뒤 새 역할까지 CONNECT·USAGE·EXECUTE·테이블/열 권한을 확인한다. 원본과 역할이 공유되는 경우 원본의 실행권을 바꾸지 않는다. 실행별 표지와 실경로를 대조해 생성한 연결·출력·백업·클러스터만 정리한다.

**구 소비자 전환 목록**. [기존 접근](../../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)의 존재 검사와 첫 사람 선택, [sidebar](../../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-sidebar-query.repository.ts)의 최근 가입, [snapshot과 옵션](../../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-snapshot-query.repository.ts)의 W 단독 후보, [온보딩](../../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-onboarding.repository.ts)의 첫 OWNER는 새 권한 판정에 재사용할 수 없다. [구 생성](../../../BE/src/modules/workspace/application/use-cases/create-my-workspace.use-case.ts)은 T 전에 앱 시각을 얻어 joinedAt에 전달하고 createdAt은 DB 기본값을 쓴다. 역전 가능성이 있어 실제 순서를 검사한다. Object·List·Attribute·Record·View·즐겨찾기·기본 공간과 작업자까지 새 port로 전환하거나 격리한 후에만 신규 상태를 허용한다. 기존의 전체 쌍 findUnique/upsert 사용 여부는 배포 Client까지 재확인한다.

**보존**. 10에서는 원래 FK를 유지하고 원본 파기 권한을 열지 않는다. 제한된 역할에 직접 DML·TRUNCATE·식별자 갱신·상위 User/W 삭제를 주지 않는다. 업무 권한 회수를 소속 물리 삭제로 수행하지 않는다. CASCADE가 다른 FK에서 우연히 실패하는 것으로 보호를 입증하지 않는다. 기존 SET NULL·RESTRICT·그룹 연쇄 및 TransitionEvidence의 네 FK를 역조사하고, 실제 파기 경로는 Q-005 승인과 별도 제약 이행 전 차단한다.

### 11의 조회·변경 참여와 검증 책임

1. **조립과 시험 자료**. 10 통과 기록 후에만 11을 연결한다. Workspace의 실제 공개 port·도메인 판정·제한 함수·DB 제약을 검증한다. 시험 전용 조립은 07 기준 외 별도 양수 세대의 유효 세션과 원본·사건을 함께 준비한다. 08의 Admin 판정을 사용하지 않는다. 후행 협력자는 같은 전용 DB에서 최소 초대(ID·W·M·비교키·기한·사용·취소), P(ID·W·유효 상태), 참여(W·M·P·근거·순서·종료), 명령과 표시 근거만 제공한다. 실제 원본과 구분한 전용 schema에서 같은 복합 FK·상태 조건을 검사한다. 실명·실주소·실발송·실가입·프로젝트 생성 서비스는 제외한다. 후행 원본 없는 본체와 그 부모를 둔 합성 사본을 분리해, 본체의 부재가 허용 판정으로 바뀌지 않음을 검사한다.
2. **무잠금 조회**. 모든 단계에서 같은 주체 표지·목적·단일 시간 예산을 유지한다. [보호 읽기](../../../BE/src/shared/infrastructure/prisma/prisma-protected-read.ts)는 TEAM-01·03과 NAV-01처럼 무잠금 최종 검사를 허용한 판정에 사용한다. 다중 관찰은 RR READ ONLY를 종료하고 새 RC READ ONLY에서 소유 모듈이 제공한 고정 뷰·바인딩을 한 SQL로 묶는다. 단일 판정도 그 최종 조건을 충족한다. 각 목적에 필요한 기여 집합·표시 마스킹·가시 총수·계정/기기/세대·W/M·사람·P·기한을 같은 문장 시점에 재관찰한다. TEAM-03의 제한 정보는 검증한 초대·서명 귀속·현재 상태와 허용 표시만 대조하며 App 소속을 전제하지 않는다. 현재 권한 상실은 즉시 거절한다. 그 밖의 결과 변동은 기존 투영 폐기 후 예산 안에서 한 번만 다시 읽고 불안정하면 실패한다. 최종 관찰 후의 변경이나 이미 표시한 바이트를 소급 차단한다고 보지 않는다.
   - **잠금이 필요한 소비자**. [보호 port](../../../BE/src/shared/application/ports/transaction-manager.port.ts)의 snapshot·recheck는 모두 READ ONLY다. 이 두 단계와 change에는 잠금형 읽기 전용 단계가 없다. [공통의 잠금형 RC](../COMMON/DB-SCHEMA/COMMON.md#stage6-cross-db)가 필요한 PROJECT-01·02나 TEAM-02·05의 result를 이 호출로 대체하지 않는다. 상위 소유자가 짧은 별도 RC에서 고정된 잠금 함수로 필요한 키와 부모를 보호한다. 02·05의 result는 원 명령 키 공유 잠금, 신규 실행은 배타 잠금이다. 대기 후 새 SQL에서 현재 권한·실제 원 결과를 함께 검사한다. 조회용 실행자에게 보호 대상 업무 DML·범용 잠금 권한을 부여하지 않는다. 11의 격리 호출자는 목적을 고정한 별도 제한 조회 진입을 사용한다. 같은 주체·시간 예산·한 연결을 유지하고 실제 로그인과 RC 속성을 확인한다. 일반 pool로 돌아가거나 change 성공·commit 불명을 반환하지 않는다. 임의 SQL·쓰기 권한·변경 runner의 확장 없이 같은 T에 참여하는 판정까지 검증한다. 실제 업무별 호출은 해당 실행 경계가 마련되기 전 닫는다.
3. **역할**. DDL 소유자, 한시 이행 호출자와 비로그인 이행 함수 소유자, 최소 조회자, 11 변경 호출자 oh_writer와 비로그인 함수 소유자 oh_change_owner, 정리자와 비승인 로그인을 분리한다. 07의 닫힌 호출자를 재개하지 않는다. 10의 호출자는 승인 실행 번호와 해당 W만 지정한다. 전후값·현재 역할·근거 집합은 호출자가 임의로 채울 수 없고 동결한 명세를 통해 확인한다. 10은 전용 연결에 [07의 runner 방식](../../../BE/test/credentials/prisma-baseline.ts)을 적용한다. 11은 [보호 변경](../../../BE/src/shared/infrastructure/prisma/prisma-protected-change.ts)에서 해당 승인 진입 한 개만 실행한다. NOINHERIT·역할 멤버십 없음·PUBLIC 기본 권한 회수, 내부 EXECUTE·임의 원본 읽기/쓰기 금지. DEFINER 함수는 고정 search_path·명시 schema·최소 열 권한으로 실행하고 [실행 주체](../../../BE/prisma/permissions/protected-roles.sql)는 실제 접속자와 고정된 함수/역할로 검사한다. 시험 관리자만 가능한 자료 준비·결함 주입은 실제 허용 판정과 분리한다.
4. **변경**. [잠금 순서](../COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#atomic)에서 필요한 키만 사용한다. 명령·주소 등 부재 보호 → 관련 U·표시 → W → 처리·대상 M 및 기존 사람 → 초대 → P·관계 → 업무 대상 → 기기·세션 → 사건 순으로, 같은 종류는 실제 UUID 오름차순이다. W 권한 변경은 처음부터 배타, 일반 소비 변경은 공유다. 준비 집합이 달라지면 중간에 역순 취득하지 않고 rollback한다. 신규 행은 부재 키·부모부터 보호하고 M 뒤 사람, P 뒤 DIRECT, 변경 뒤 사건 순으로 연결한다. 초대 수락은 선택과 기한을 다시 확인하고 신규 사람을 만든다. 지연 제약을 기다린 뒤 [새 SQL 최종 검사](../COMMON/DB-SCHEMA/COMMON.md#final-write)로 실행권·동결 또는 현재 주체·실제 시각·자기 전이의 전후 판과 결과를 대조한다. 예상된 자기 판 증가·초대 소모와 제삼자의 권한 상실을 구분한다. 10·11 모두 진입 VOLATILE 함수 안에서 지정 제약을 IMMEDIATE로 검사하고 이후 새 문장의 clock_timestamp()를 쓴다. 마지막 검사 이후 추가 업무 SQL은 금지한다. 외부 호출자의 선의나 같은 문장의 CTE로 대체하지 않는다.
5. **변경 증명**. 원본 잠금과 변경 전 기대 목록은 DML 결과와 독립이다. 한 행당 허용한 작업·PK·열·이전/결과·횟수를 고정한다. 쓰기를 제한 함수로 한정하고 예상 밖 trigger·중첩 쓰기를 차단한다. 행별 OLD/NEW 검증과 중복 소비 방지, RETURNING과 사건·관계·최종 원본의 양방향 대조, 지연 부모 검사까지 적용한다. 추가 후 원복·다른 대상·두 번째 변경·한쪽만 저장은 모두 취소한다. 원본 제약은 단독으로 전체 실행을 증명하지 못한다. 진입 함수는 한 전이만, runner는 한 번만 호출하고 즉시 종료한다. ChangeCommitUnknown은 원 결과 대사 전 신규 쓰기 금지다.
6. **실패·관측**. 단조 예산에 풀·잠금·SQL 대기를 포함해 단계 전후 검사한다. 교착·timeout·연결 종료를 권한 거절이나 미실행으로 오판하지 않는다. 연결·타이머는 예외에도 반환한다. 내부 진단은 [C09](../COMMON/API-SPEC/COMMON.md#observability)의 logger port로 작업 종류·서버 추적 UUID·필요한 비밀 아닌 내부 ID·결과 분류·확정 여부·소요시간만 선별한다. 거절·장애·결과 불명을 구분하며 이메일·표시값·키·해시·세션·SQL·예외 원문은 남기지 않는다. 작업 키는 onehand.workspace의 migrate·access·transition에 succeeded·failed·replayed를 붙인다. 정상·원 결과 확인은 [ApplicationLogger](../../../BE/src/shared/application/ports/application-logger.port.ts)의 log(정보 수준), 인증 실패와 권한 부족은 원인을 나눠 warn, 판 충돌은 warn, 근거 손상·확정 불명은 error다. 이후 TEAM 명령의 미관찰은 그 전용 계약을 따른다. error의 trace에 SQL·원문·stack을 넘기지 않는다. 진단 실패로 이미 확정된 결과를 다시 실행하지 않는다. 업무별 최상위 호출에서 기록하고 하위 port마다 같은 결과를 중복 기록하지 않는다. 진단은 필수 이력의 대체 수단이 아니다. 이행·내부 접근·사건 자체에는 외부 효과가 없어 outbox를 두지 않는다. 실제 TEAM-02의 발신 예약까지 생략할 근거는 아니다.
