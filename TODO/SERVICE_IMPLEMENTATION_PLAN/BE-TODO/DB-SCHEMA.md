# 서버·DB 구현 대상과 이행 순서

필수 선행 [TODO 기술 기준](../../../AGENT/PM_AGENT/CONVENTION/TODO_SOFTWARE_AGENT_REFERENCE.md) · [BE 규칙](../../../BE/AGENTS.md) · [현재 서버](../EXISTING_BACKEND.md) · [계약별 범위](../COMMON/GOAL-SPECS/STAGE7.md) · [진행표](../COMMON/GOAL-WORK-ORDER.md). 이 문서는 연결표다. Prisma·SQL 및 모델 사전의 정본은 각각 [현재 schema](../../../BE/prisma/schema.prisma)·[migration](../../../BE/prisma/migrations)과 아래 설계 문서다.

## 전이 근거의 선행 조건

[03 격리 시험과 별도 검토](../EXECUTION_PLAN.md#stage7-b02-review)에서 [실행 역할·최종 권한 확인](../../../BE/prisma/permissions/protected-roles.sql)과 [내부 함수·합성 전이](../../../BE/test/permissions/transition.sql)를 분리했다. 기존 DB에 이 시험 SQL을 적용하지 않는다. 04는 [공통 증거](../COMMON/DB-SCHEMA/COMMON.md#transition-evidence)의 물리 키·쌍 검사·제한 port·역조사·보존 절차를 격리 자료로 먼저 확인한다. 해당 업무의 검증기가 없으면 그 domain을 등록하지 않는다.

[04 전이 근거](../EXECUTION_PLAN.md#stage7-b03)는 [공통 표와 검사](../../../BE/prisma/migrations/20261230090000_transition_evidence/migration.sql)까지만 기존 schema에 더한다. 소유 모듈의 제한 함수는 원본 변경과 증거를 같은 호출에서 양방향 검산하고 마지막 대기 후 재인가한다. [SAMPLE](../../../BE/test/permissions/evidence.sql)은 격리 시험 전용이다. 운영 이행에서는 합성 권한·DDL·명령을 가져오지 않는다. Q-005 보존·재개 승인과 Q-026 실환경 검증은 별개다.

- 07~14의 AuthSessionEvent·WorkspaceMembershipEvent는 전용 판 이력을 사용한다. 같은 사건을 공통 표에 다시 기록하지 않는다. 41~45의 DIRECT와 회수는 전용 판을 이어간다.
- 69~81의 달력과 제안 위임, 90~96의 청구와 101의 폼 공유는 원 명령·시도와 독립 대응을 확인한다. 제안 설정과 청구의 지정 네 동작만 보안 머리의 신뢰 요청 ID를 검증한다.
- 108~118은 장부 최초 결합·실제 효과와 CSV 캡처·완료·반입 검산의 서로 다른 수명을, 124~130은 승인 허가·사건과 내용·내부 확정의 단계별 근거를 확인한다. 원천·증거·이력을 함께 대조하기 전에는 해당 쓰기와 재실행을 열지 않는다. 어느 경로든 별도 보안 이력이 요구되면 전용 근거의 범위와 수명이 충분한 쪽만 중복을 생략한다.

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
