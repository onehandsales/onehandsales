# D09 온라인 수납 연결·카드 설정

2026-12-27 KST · **draft · [5-20 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](../../EXECUTION_PLAN.md#stage5-20-review-20261227)** · [5-20 작성·자체 점검](../../EXECUTION_PLAN.md#stage5-20-draft-20261227) · [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-20) · [API 13~16](../API-SPEC/INVOICE_API.md#payment-wire) · [결정과 차단](../../OPEN_QUESTIONS.md#payment-open)

<a id="ownership"></a>
## 1. 원본과 적용 범위

PaymentConnection 모듈이 소유하는 신규 후보 다섯 개다. [DB01~08](COMMON.md)과 [실제 기반](../../EXISTING_BACKEND.md#payment-baseline)을 적용한다. `W`는 Workspace.id, `M`은 WorkspaceMember.id, `A`는 해당 소속의 유일한 사람 Actor.id, `C`는 연결 관리 행, `T`는 연결 시도, `X`는 한 외부 작업, `E`는 그 결과 근거, `K`는 브라우저 명령이다. transaction은 별도로 표기한다.

| 원본과 수량 | 변경·소비·보존 경계 |
| --- | --- |
| W당 C 0..1, 그 안의 확인된 연결 0..1 | 공간 관리 행은 최초 시작에서 만든다. 연결 여부는 검증·완료한 식별 묶음의 존재로 결정한다. 미완료·취소 후에도 재사용 방지용 세대를 남긴다. 연결 후 카드 On/Off는 C의 독립된 선택이며 13·16과 구독형의 내부 검사만 소비한다 |
| C당 T 0..N, 열려 있는 T는 최대 하나 | 현재 연결·카드를 덮지 않고 여러 차례의 시작·취소·완료를 구분한다. 사용자별 또는 공급자별 병렬 진행은 하나의 공간 연결에 대해 여러 외부 승인을 만들 수 있다. 목 active의 후발 덮어쓰기는 외부 작업을 멈추지 못한다 |
| T당 X 1..N, X당 E 0..N | 외부에 맡기는 시작·단계 확인·재요청의 의도와 처리권, 허가 및 대사 근거. X 자체가 후속 작업 원본이다. 별도 outbox와 메일 전송용 문서/수신자/첨부 원장은 두지 않는다. E는 처리권을 잃은 응답·상충 증거를 기존 결과 위에 덮지 않기 위해 분리한다 |
| W·M당 K 0..N | 14~16 최초 유효 입력과 **내부** 결과. T 한 행으로 여러 재요청과 카드 저장의 과거 결과를 복원할 수 없다. InvoiceCommand의 고객·프로젝트·문서·금액을 억지로 선택 열로 만들지 않는다 |
| 회사·개인·청구·장부 | [회사](COMPANY.md) contactId·주소·브랜드, [개인](USER_SETTINGS.md) 표시명과 로그인 주소, 작성자·발신자·입금자·현재 A와 외부 계정은 독립이다. 회사 부재나 담당자 교체로 연결을 만들거나 바꾸지 않는다. Workspace/회사 행에 통합하면 권한·브랜드 쓰기와 불필요하게 경합한다 |

| 값 | 변경자와 기준 판본 | 문서에 미치는 영향 |
| --- | --- | --- |
| [InvoiceDefaults](INVOICE_SETTINGS.md#capture)·clientPaysFees | 08 Owner, 설정 자체 R | 03 T1의 InvoiceCommand.capturedDefaults를 T2에 Invoice.defaults로 복사한다. dueDate는 확인한 명시값, 세율 등은 최초 복사 후 별도 편집, 수수료 징수 없음 |
| [InvoicePresentation](INVOICE_SETTINGS.md#ownership)·partialPayments·tipping·otherPayment·lockAttachments | 09 Owner, 별도 표시 R. 02에서 현재값 투영 | 부분 지급·팁 선택과 지급 방식·첨부 안내다. 카드 자격·실제 수납·수동 일부 입금 허용이나 파일 읽기 권한을 만들지 않는다 |
| Invoice.revision·당시본 | [5-17](INVOICE.md#invoice-row) 편집과 [5-19](INVOICE.md#invoice-fulfilment) 전달 접수·종결/취소·입금 | 13은 현재 내부 표시다. C 변경으로 문서 R·항목·세액·시간·파일·입금·잔액·예약·전달 당시본·준비 CSV를 변경하지 않는다. 기존 전달을 최신 연결·표시로 다시 만들지 않는다 |
| C.revision·cardPayments | 최초 완료 0/On, 동일 계정 재확인 완료와 16 성공마다 +1 | Off여도 연결·Dashboard 안내 유지. 변경 직후부터 새 구독형 제출 판단에 사용한다. 발송 허가는 결제 승인이 아니다. 고객 실결제·자동 수납·제품 이용 구독 의존 없음 |

목 PaymentState.contextRevision은 시나리오·계정 문맥 폐기, version은 publish용이다. 원본 revision, T.version, X.leaseGeneration, 로그인 세대와 교환하지 않는다. MockStripeAccount·시나리오·코드·화면 단계·모달·초점·카운트다운·actorId로 쓰인 목 세션 id는 DB 원본이 아니다. 기존 [G56 저장소](../../../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts)의 receipts는 메모리 중복 결과이고 [InvoiceReceipt](INVOICE.md#invoice-payment-facts)는 실제 수기 입금 사실이다.

<a id="schema"></a>
## 2. 물리 사전과 생성 순서

Prisma 모델·필드명과 PostgreSQL 인용 테이블·열명은 아래와 같다. 표의 각 제목과 열 설명이 한글 COMMENT 기준이다. 기본은 NOT NULL, DB 기본값 없음, `?`만 SQL NULL이다. ID=String @db.Uuid / uuid, 시=DateTime @db.Timestamptz(3) / timestamptz(3), 수=Int / integer, 참=Boolean / boolean, 지문=Bytes @db.ByteA / bytea(32바이트 CHECK), 구분 열은 명시한 Prisma와 동명 PostgreSQL enum이다. 숫자는 별도 표시 없으면 0..2147483647, 키·규격·양수 번호는 1부터다. 새 단일 id는 서버 UUID v4, 업무 시각은 잠금 뒤 DB clock_timestamp()를 밀리초로 얻는다. 서로 다른 업무 ID를 재사용하지 않는다.

- 모든 W는 Workspace.id 참조, 모든 행위자 쌍은 (membershipId,W)→WorkspaceMember(id,workspaceId), (actorId,W)→Actor(id,workspaceId)다. [5-4](WORKSPACE_TEAM.md#dictionary)의 비부분 UNIQUE를 사용한다. 같은 공간 두 FK만으로 사람 일치가 증명되지 않는다. M.userId=인증 User, A.workspaceMemberId=M, A.type=WORKSPACE_MEMBER이고 정확히 하나인지 사람 A가 필요한 경로에서 잠금 아래 검사한다. 소속·Actor 재귀속 금지, 과거 행의 FK 보존과 현재 JOINED 검사를 구분한다. 각 사람은 여러 T·K를 가질 수 있다. Workspace.RequireAccess에 전달한 기대 M 판본은 현재 M.revision과 일치해야 한다. 검증된 이 숫자를 T와 실행 결합에 사용한다. 반환된 공간 accessRevision을 대신 쓰지 않는다. 13~16에서 C의 최종 변경자와 현재 요청자는 다를 수 있다. 과거 A를 현재 Owner로 재검증하지 않는다. 업무·보안 감사 시점의 실제 변경자를 별도로 보존한다.
- 모든 FK는 DELETE/UPDATE RESTRICT, 참조 키는 비지연 비부분 PK/UNIQUE다. nullable 복합 FK는 MATCH SIMPLE이므로 묶음의 전부 존재/전부 부재를 별도 CHECK로 강제한다. 아래 상태 행은 허용 조합의 합집합이다. 허용하지 않은 선택 열은 반드시 NULL, 필수 분기는 IS NOT NULL과 범위 비교를 함께 쓰고 전체 조건 IS TRUE로 UNKNOWN 통과를 막는다. 빈 지문·sentinel ID·JSON null 대용 금지.
- DDL은 기존 W/M/A → C → T → X → E → K 순이다. K는 T1에 기존 부모만 가리키고 14의 **결과** T FK는 T2에서 채운다. C→T 역 FK나 순환 삽입이 없다. 단순 FK·unique·enum은 Prisma에 매핑하고 길이/조건 CHECK·부분 인덱스·불변/전이 trigger·교차 행 지연 검사는 별도 SQL이다. 아래 인덱스 외 외부 ID·이메일·코드·범용 JSON 검색 인덱스 없음.

### PaymentConnection · 공간의 연결 세대와 마지막 확인 계정 및 카드 설정

| 열 | 타입 | 한글 의미와 제한 |
| --- | --- | --- |
| workspaceId | ID PK | 공간별 안정 부모. 행이 없으면 미시작 세대 0 |
| generation | 수 | 양수인 마지막 시작 순번. 첫 14 적용 때 1, 다음 시작마다 +1. 취소·만료로 되돌리지 않음 |
| createdAt | 시 | 첫 시작 적용 시각 |
| connectionId, providerScopeId, subjectHash, subjectKeyVersion | ID?, ID?, 지문?, 수? | 최초 완료 시 발급한 내부 연결 ID, 고정된 공급자·환경·가맹 경계의 비밀 없는 내부 번호, 검증한 계정 동등성 비교값과 키 판본 |
| connectedAt, cardPayments, revision | 시?, 참?, 수? | 최근 완료 시각, 사용자가 선택한 카드 허용, 연결 변경 판본. 미연결 때 세 열 모두 없음 |
| changedAt, membershipId, actorId | 시?, ID?, ID? | 마지막 완료 또는 카드 저장 시각과 원 소속·사람. 미연결에는 없음 |
| holdAt | 시? | 최초 격리 시각. 정상은 NULL, 설정 시 createdAt 이상. 연결 10개 열과 독립 |

연결 관련 10개 열은 함께 NULL 또는 함께 존재한다. UNIQUE(connectionId)와 UNIQUE(connectionId,workspaceId)는 식별과 K 귀속용이다. 같은 외부 계정의 여러 W 허용을 추정하지 않는다. 승인 범위와 귀속 증명이 없으면 연결을 막고, 일대일이 필수로 확인되면 동일 scope·검증 주체의 동시 점유와 키 이행 제약을 확정한 뒤 연다(Q-027). 신규 시작은 기존 C에서 generation만 바꾸며 직전 T가 종결돼야 한다. 최초 완료에서만 NULL 묶음을 채운다. 이후 connectionId·공급자·대상 동일성은 불변이며 키 교체는 별도 이행 검증 대상이다. createdAt ≤ connectedAt ≤ changedAt, 재확인 시 잠근 C의 최신 카드값을 그대로 복사한다. 16은 cardPayments·revision·changedAt·행위자만 갱신한다. 별도 카드 표는 1:1 설정을 함께 읽고 잠그는 비용만 늘린다.

**행 부재와 명시적인 세대.** 미사용 공간에 일괄 공급할 값은 없다. 완료 때만 C를 만들면 실패·취소 후 첫 요청이 새 요청과 같은 0을 다시 보게 된다. 별도 세대 부모를 만들면 사실상 현재 C의 PK와 잠금 역할이 중복된다. `num_nonnulls(connectionId,providerScopeId,subjectHash,subjectKeyVersion,connectedAt,cardPayments,revision,changedAt,membershipId,actorId) IN (0,10)`과 채운 분기의 키 양수·시각·판본 검사를 함께 둔다. 0·false는 NULL이 아니다. C 최초 INSERT는 generation=1, 그 뒤 시작은 직전+1이다. T의 UNIQUE(W,generation)은 과거 세대를 보존한다. 변경되는 C.generation에 과거 T를 FK 연결하지 않는다. 지연 검사에서 최신 T와 C 세대가 같고 새 T 및 START X와 BEGIN 결과가 하나씩 있어야 한다. 이행 때도 동일한 선후를 확인한다.

업무 중 물리 삭제 금지·FK·보존된 최대 세대/업무 이력 및 전환 검증을 전제로만 C 부재를 0으로 읽는다. 기존 T·적용 이력·복구 대조값과 불일치하면 읽기 실패·새 시작 차단이다. C와 이력이 함께 사라진 백업은 DB 조회만으로 구별할 수 없다. 8절의 원격 대사와 백업 밖의 마지막 확정점 대조 전 서비스 재개 금지다.

**재확인의 한계.** [G56 저장 정책](../../../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G56.md)은 저장소 차원의 ID·Off 유지 근거다. 연결 후 화면에 새 Connect나 계정 선택이 없으므로 현행 소비자에서 연결이 있으면 새 14는 닫는다. 같은 계정 재확인은 이행·승인된 경로에서 지킬 조건부 보존 규칙이다. 별도 제공 근거와 기존 주체로 한정된 승인 절차가 없으면 직접 POST도 거절한다. 이 조건을 충족할 때에만 T1·T2에서 C의 불변 ID·scope 및 서버의 동일 대상 제한을 검사한다. X 허가와 READY 진입·완료 시 원 T와 승인된 대상의 연속성을 검증한다. 지문은 외부 요청 주소나 사용자 승인 증명이 될 수 없다. 비교할 검증 주체 또는 원 키가 없거나 신규 승인이 다른 주체면 완료하지 않는다. 최초 완료에만 새 ID·R0·On, 재확인에는 ID·주체와 잠근 최신 선택을 유지하고 connectedAt·수정자·changedAt·R만 갱신한다. 보관한 원 결과로 다시 완료를 실행하지 않는다.

holdAt은 승인된 대사 근거로 기존 연결 자체의 신뢰를 잃은 최초 시각이다. 미연결에서도 가능하며 일반 X 지연만으로 설정하지 않는다. C가 격리되면 원 카드값과 판본은 그대로 두고 13 banner·status와 내부 카드 판정은 READ_FAILED, 13 manage는 아래 중단 전용 투영, 신규 진행·카드 변경·제출 허가는 SOURCE_NOT_READY로 닫는다. 기존 K 확인·재생, 중단 요청과 증거 수습만 허용한다. 해제는 Q-005·027의 복구 근거·승인 절차가 정해질 때까지 불가하다.

최초 holdAt만 NULL→시각으로 조건부 기록한다. 격리는 카드 선택 변경이 아니므로 R·changedAt·수정자와 과거 K는 유지한다. 원 연결이 없을 때도 그 공간의 원격 효과를 분리할 수 없으면 해당 C에서 신규 연결을 차단한다. 소속을 잃은 처리자 본인, 미인증 통지, 단순 조회 실패에는 격리 자격이 없다. 13 manage의 [제한 응답](../API-SPEC/INVOICE_API.md#payment-limited)은 원 승인·현재 권한이 남은 취소 대상만 복원한다. 즉시 수습할 수 없는 열린 T는 중단·대사 대상으로 분류한다. 해제 동작은 제공하지 않는다. 향후 복구 때는 원격 유효성·모든 미결·과거 실행자 배제와 구 판본/세대·기존 BOUND 무효화까지 입증해야 한다. holdAt을 NULL로 바꾸기만 하면 같은 R의 옛 쓰기가 되살아난다.

### PaymentConnectionAttempt · 한 사람이 시작한 공간별 연결 시도

| 열 | 타입 | 한글 의미와 제한 |
| --- | --- | --- |
| id, workspaceId, generation | ID PK, ID, 수 | 시도 ID, workspaceId→C.workspaceId 참조, 시작 세대 양수 |
| membershipId, actorId, membershipRevision | ID, ID, 수 | 시작한 소속·사람·원 M.revision 사본. W.accessRevision과 별개 |
| sessionId, loginVersion | ID, 수 | 서버가 확인한 시작 세션의 내부 식별값과 로그인 세대. refresh만으로 바뀌지 않는다. 과거 실행 범위 비교용 사본으로 자격·token이 아니며 세션 정리와 독립이다 |
| providerScopeId, routeVersion | ID, 수 | 서버가 선택한 안정 범위와 허용 절차 판본. 둘 다 불변, 외부 계정·자격 교체 시 재해석 금지 |
| state, version | PaymentAttemptState, 수 | 아래 상태와 진행 판본. 최초 STARTING·0, 업무 전이마다 +1 |
| startedAt, changedAt, deadline | 시, 시, 시 | 시작, 최근 전이, 신규 진행의 배타적 종료 시각. 시작 때 고정 |
| expiresAt, resendAt | 시?, 시? | 현재 확인 단계의 증거 만료와 재요청 가능 하한. 재요청 미지원 단계는 두 번째만 NULL |
| verifiedHash, subjectKeyVersion, validUntil | 지문?, 수?, 시? | 검증된 공급자 주체·비교 키 판본·최종 연결 허용 한계. READY에서만 존재, 완료 시 C에 동일성 인계 |
| stopRequestedAt, endedAt | 시?, 시? | 추가 진행 금지 시각과 종결 시각. 중단 요청만으로 외부 취소를 입증하지 않는다 |
| stopCause | PaymentStopCause? | USER·TIMEOUT·REVOKED·CONFLICT 중 최초 중단 원인. stopRequestedAt과 함께만 존재, HOLD 직접 진입은 CONFLICT. 사용자 중단과 보안 마감 결과를 구별한다 |
| reason | PaymentAttemptReason? | FAILED만 DENIED(확정 거절)·REVOKED(자격 상실)·NOT_APPLIED(미적용 확증) 중 하나 필수. 그 외 NULL. 원격 메시지·대상·계정 없음 |

UNIQUE(id,workspaceId), UNIQUE(workspaceId,generation). `UNIQUE(workspaceId) WHERE endedAt IS NULL`로 공간의 유일한 미종결 시도를 읽고 보호한다. 종결 판정에 now()를 쓰지 않는다. `(deadline,id) WHERE endedAt IS NULL AND stopRequestedAt IS NULL`은 제한된 만료 순회용이다. 시작자·세대·기한 고정, startedAt ≤ changedAt, startedAt < deadline, stopRequestedAt은 시작~changedAt 안에서 최초 한 번만 기록한다. endedAt은 종결 때만 changedAt과 같다. 활성 T의 generation=C.generation, 재연결은 C와 같은 scope 및 동일 주체만 허용한다. 위 W 참조와 시도별 세대 유일성만으로 현재 자격이나 공급자 증거를 판정하지 않는다.

### PaymentConnectionExchange · 한 외부 단계의 제출 허가와 후속 조회

| 열 | 타입 | 한글 의미와 제한 |
| --- | --- | --- |
| id, workspaceId, attemptId, version | ID PK, ID, ID, 수 | 외부 작업 ID, 소유 W, (attemptId,W)→T(id,W), 이 작업을 만든 직후 T 판본 |
| action | PaymentExchangeAction | START 절차 준비, VERIFY 공급자 측 확인 결과 검사, RESEND 허용된 단계의 재요청. 로컬 카드 변경·닫기·완료는 제외 |
| dispatchKey, createdAt | ID, 시 | 해당 단계에서만 쓰는 서버 생성 중복 방지 ID와 접수 시각. 최초 경로·공급자 범위는 불변 부모 T에서 얻음 |
| state, nextCheckAt | PaymentExchangeState, 시? | 처리 상태와 다음 처리/대사 가능 하한. 무기한 보류는 NULL |
| leaseGeneration, leaseHash, leaseUntil | 수, 지문?, 시? | 획득 순번(미획득 0), 처리자 임의 비밀의 일방향 비교값과 처리권 만료 시각. 보유 중에만 뒤 두 열 존재 |
| authorizedGeneration | 수? | authorizedAt과 같이 존재하는 최초 허가 시 leaseGeneration. 1 이상·현재 획득 번호 이하, 이후 고정 |
| authorizedAt, settledAt | 시?, 시? | 외부 효과를 낼 수 있는 최초 제출 허가와 확정 종결 시각. 실제 호출·도달 시각으로 대용 금지 |
| decisionHash | 지문? | RESOLVED·REJECTED에서만 필수인 최종 판단 E.claimHash. 미허가 STOPPED와 미결은 NULL |

UNIQUE(dispatchKey), UNIQUE(id,workspaceId), UNIQUE(attemptId,version), `UNIQUE(attemptId) WHERE settledAt IS NULL`, `(nextCheckAt,id) WHERE nextCheckAt IS NOT NULL`. 앞의 키들은 원격 상관·증거 FK·같은 단계 중복·열린 한 건을, 마지막은 처리 및 만료 예정 탐색을 지원한다. Q-026에서 대기행 수와 갱신 비용을 측정한다. X의 식별·범위·요청·시각 원본 불변, 한 X의 **효과를 내는 허가는 최대 한 번**이다. 재처리를 위해 미결 작업을 새 START로 복제하지 않는다.

| 현재 X → 다음 X | 처리권·시각 열의 허용 조합과 의미 |
| --- | --- |
| 신규 QUEUED → CLAIMED | 대기에는 허가·처리권 없음, nextCheckAt 필수. 획득자는 generation+1, 새 lease 쌍과 nextCheckAt=leaseUntil. CLAIMED는 미허가 |
| CLAIMED → QUEUED 또는 SUBMITTING | 미허가 실패·만료 시 기존 권한을 없애고 재대기 가능. 최초 허가 CAS에 성공하면 authorizedAt 필수, 현재 lease 유지. 허가 전 중단 확증은 STOPPED도 가능 |
| SUBMITTING → UNKNOWN → LOOKUP → UNKNOWN | 제출 중과 대사 조회 중에는 유효 획득 쌍과 nextCheckAt=leaseUntil. UNKNOWN은 허가 있음·lease 없음·다음 조회 하한 또는 보류. LOOKUP은 새 generation, 외부 변경 권한 없음. 제출·조회 중 만료는 **조회 전용** UNKNOWN으로 회수 |
| SUBMITTING 또는 LOOKUP → RESOLVED / REJECTED | 같은 X의 승인된 단계 결과 또는 최종 거절이 입증된 경우만. authorizedAt·settledAt 필수. 명시 재요청은 이전 X를 열지 않고 새 T 판본에서 별도 X |
| QUEUED·CLAIMED → STOPPED | 미허가 중단. 허가 없는 경우에만 종결. 모든 종결은 settledAt 필수, nextCheckAt·처리권 없음, 재활성화 불가 |

모든 획득은 leaseGeneration 양수, 새 만료는 획득 시각 초과, 허가 시 createdAt ≤ authorizedAt < leaseUntil. 종결은 생성·기존 허가 시각 이상이다. UNKNOWN 대기 자체와 사용자에게 보이는 T.version은 별개다. 시도마다 독립된 변경 요청을 여러 번 발신하지 않으므로 별도 발신 횟수 표 없이 X의 단일 허가와 조회 세대로 처리한다.

- INSERT는 version=작업 생성 직후 T.version(START는 0), leaseGeneration=0인 QUEUED만 허용한다. X.version 자체는 올리지 않는다. CLAIMED·LOOKUP 획득에만 leaseGeneration을 1씩 올린다. SUBMITTING 이전 세대는 전부 미허가, authorizedGeneration보다 크고 현재 번호 이하인 모든 획득은 LOOKUP이다. LOOKUP에서 새 허가를 발급하거나 번호를 건너뛰지 않는다. 이 순서와 처리자 자격·dispatch 상관을 함께 검증해야 만료된 조회 세대의 늦은 E를 받을 수 있다. leaseHash는 서버 난수 처리권의 용도 구분 SHA-256 비교값이다. 만료·반납·종결 후 폐기하고 증거 출처는 별도로 인증한다.
- 조건부 전이는 X.id·기대 state·획득 번호, 실행자에 의한 전진은 추가로 비밀 비교 일치와 now < leaseUntil을 검사한다. 회수자는 now ≥ leaseUntil에서만 해당 세대를 닫고 기존 비밀을 지운다. 허가 시각과 세대는 허가 이후 UNKNOWN·LOOKUP·RESOLVED·REJECTED까지 함께 유지한다. STOPPED에는 둘 다 없다. 미허가 회수와 제출 후 회수를 서로 바꾸지 않는다. 처리권 기한은 보유 중 새로 연장하지 않는다.
- UNKNOWN에서 늦은 검증 E가 들어오면 nextCheckAt이 NULL이더라도 대사 자격으로 검사 후보에 올린다. 새 LOOKUP 세대를 잡아 기존 E 전부를 먼저 재판정한다. 이미 충분하면 추가 원격 조회 없이 종결한다. 현재 처리권이 있으면 그 처리자에게 맡기고 만료 시 회수한다. 허가 세대 만료는 증거 소멸이 아니다. 미결 상태의 상충 E는 최신 한 건을 고르지 않고 대사한다. 확정 증거 INSERT나 필수 이력 실패 시 전이도 rollback한다. 수신 확인은 commit 뒤에만 하며 불명 시 같은 사건의 존재부터 확인한다.

### PaymentConnectionEvidence · 공급자 결과별 최소 검증 근거

| 열 | 타입 | 한글 의미와 제한 |
| --- | --- | --- |
| id, workspaceId, exchangeId | ID PK, ID, ID | 수신 증거 번호, W, (exchangeId,W)→X(id,W) |
| providerScopeId, eventHash, claimHash, evidenceVersion | ID, 지문, 지문, 수 | T와 일치하는 공급자 범위, 해당 범위의 안정 사건 비교값, 그 사건의 귀속·내용 비교값, 판정 규격(양수) |
| source, leaseGeneration | PaymentEvidenceSource, 수? | SUBMIT 최초 응답, LOOKUP 조회 응답, EVENT 승인된 비동기 통지. 앞 둘은 해당 허가/조회 세대 양수, EVENT만 NULL |
| outcome, observedAt | PaymentEvidenceOutcome, 시 | 아래 정규 결과와 내부 관찰 시각. 원격 사건 순서를 이 시각으로 추정하지 않는다 |
| subjectHash, subjectKeyVersion, validUntil | 지문?, 수?, 시? | VERIFIED에서만 세 열 필수. 확인된 대상 식별 비교값·키 판본·증명 사용 상한 |
| expiresAt, resendAt | 시?, 시? | CHALLENGE에만 만료 필수, 재요청 가능 시 하한 존재. 다른 결과는 둘 다 NULL |

UNIQUE(providerScopeId,eventHash,claimHash), (exchangeId,observedAt,id)로 중복 수신과 한 작업의 재대사를 지원한다. outcome은 CHALLENGE(다음 확인 필요), VERIFIED(주체와 승인 확인), REJECTED(확정 거절), NO_EFFECT(늦은 실행까지 차단된 미제출), UNCERTAIN(상관은 되지만 결과 불충분)이다. 같은 사건 ID의 다른 X·내용은 검증된 별도 E로 남기고 상충 처리한다. 검증 전 원문을 넣지 않는다. 검증된 응답·조회·통지의 사건 식별/순서·최종성·상관과 상태별 자료를 재구성할 수 없는 공급자는 차단한다. E는 append-only, 일반 오류나 timeout만으로 가짜 E를 만들지 않는다. 늦은 E와 상충 E는 삭제하거나 최근 시각 하나로 축약하지 않는다. SUBMIT 증거는 X.authorizedGeneration과 같고 LOOKUP은 그보다 크며 현재 획득 번호 이하다. 숫자만으로 출처를 믿지 않고 승인된 처리자·외부 상관도 검증한다. 새 E를 저장할 수 없는 미결은 증거 부재 상태로 유지한다.

<a id="event-proof"></a>
#### 동일 사건·다른 주장과 결정 근거

1. `eventHash`는 안정 scope와 공급자가 중복 수신 내내 유지하는 사건 식별자에 결합한다. `claimHash`는 그 사건의 **내용**을 비교한다. 4절과 같은 고정 순서 UTF-8 배열에 각각 별도 용도·판본·키를 쓴다. 전자는 `["PC-EVENT",evidenceVersion,providerScopeId,공급자 사건값]`, 후자는 `["PC-CLAIM",evidenceVersion,providerScopeId,eventHash,W,X.id,X.dispatchKey,T.routeVersion,X.action,outcome,subjectHash,subjectKeyVersion,validUntil,expiresAt,resendAt]`의 HMAC-SHA256이다. 시각은 UTC 밀리초 Z, 없는 값은 명시 null, 공급자 사건값은 승인된 불변 바이트의 소문자 hex다. 승인 주체도 별도 키로 `["PC-SUBJECT",subjectKeyVersion,providerScopeId,불변 주체 바이트의 hex]`를 사용한다. E의 판정 규격에는 해당 비교 규격·키 쌍이 고정된다. 동일 사건의 재수신을 비교할 때는 원래의 규격과 주체 키를 적용한다. 키를 대조·이행할 수 없으면 처리 중지다.
2. 채널·내부 관찰 시각·처리 세대는 주장의 일부가 아니다. 같은 응답의 SUBMIT/LOOKUP/EVENT는 처음 검증한 E와 출처를 유지한다. 같은 사건·다른 주장까지 막는 기존 두 열 UNIQUE는 쓰지 않는다. 새 세 열 UNIQUE의 앞 두 열로 기존 주장을 모두 찾는다. 같은 사건의 내용·귀속이 다르면 검증된 각 주장을 보존하고 정상 전진을 막는다. ID가 같아도 증거가 검증되지 않았으면 E·T·C를 바꾸지 않는다. 공급자가 변하는 상태를 한 ID에 덮는 경우 안정적인 사건 판본을 식별할 수 있어야 한다. 순서·최종성이 위 값으로 불충분하면 추가 근거 계약 전 차단한다.
3. E 수용은 한 사건씩 별도 transaction이다. 사용자 명령 키와 동시에 잡지 않는다. 5절 방식의 `["PAYMENT-EVENT",providerScopeId,eventHash]` 배타 advisory → 새 문장으로 관련 W·X 전부 파악 → 5절의 정렬된 합집합 잠금 → 새 문장으로 전체 귀속·증거 재판정이다. 같은 범위의 재수신만 대기한다. 후보가 달라지면 역순으로 행을 보태지 않고 rollback 후 다시 시작한다. 충돌 INSERT 이후 실패 transaction 안에서 계속하지 않는다. 한 W의 정상 처리자에게 다른 공간 권한을 확장하지 않고 다중 공간 대사 자격에서만 함께 격리한다. 해당 자격과 수신 재시도 보장이 없으면 경로 개통 불가다.
4. X의 decisionHash는 해당 X·scope에 속한 단일 E.claimHash다. E를 먼저 INSERT하거나 같은 사건을 재확인한 후 X를 갱신한다. X·E 양쪽 지연 검사에서 동일 W·X·scope와 claimHash로 정확히 한 건, 종결 분류 일치, T의 새 기한/주체와 채택한 E 일치까지 검사한다. claimHash에 사건을 포함해도 둘 이상 매치하거나 하나도 없으면 중단한다. E는 X의 허가 후에만 가능하다. 확정 E와 원격 증거의 검증 가능 기간까지 E·판정기·키를 같이 보존한다. 별도 결정 FK는 순환 의존과 추가 unique가 필요하고 외부 진위·상태 검사도 남으므로 기존 E→X FK와 양방향 지연 검사를 쓴다.

<a id="states"></a>
## 3. 연결 시도의 전이와 만료

T.state의 값은 아래 표의 대문자다. 외부 준비·확인·재요청은 각각 STARTING·VERIFYING·RESENDING으로 구별한다. 접수할 때 X 하나를 만들고, X가 미결이면 다른 진행을 막는다. 외부 처리권만 바뀌면 T.version은 그대로다. 진행 가능한 기본 조건은 현재 N+O와 원 M/A·세션 세대·소속 판본 일치, 현재 세대, DB 현재 시각 < deadline, 중단 표식 없음이다.

| 현재 T | 행동·검사와 다음 T | 기존 연결·화면·실패 복귀 |
| --- | --- | --- |
| 미시작 또는 종결 | 14 begin, 시작 자격·기대 generation 일치와 열린 건 없음 → 새 STARTING, X START | C.generation+1만 적용. 기존 연결·카드 유지, 준비 중. 다른 Owner도 열려 있으면 409 |
| STARTING / VERIFYING / RESENDING | 해당 X와 인증된 결과. CHALLENGE → WAITING, VERIFIED → READY, 최종 거절 → FAILED | 새 확인 기한·허용 동작 또는 검증 주체로 교체. 이전 코드·이전 판본의 후발 확인 불가. 단계가 없는 경로도 실제 승인 증거 필요 |
| WAITING | 15 verify는 now < expiresAt일 때만 VERIFYING + 새 X. resend는 resendAt이 있고 (now ≥ resendAt 또는 now ≥ expiresAt)일 때 RESENDING + 새 X | 확인 대기와 재요청 대기 분리. 판본이 같아도 시각 재확인. 새 도전이 확인되기 전 옛 확인 요청 금지 |
| WAITING 만료 | 재요청 허용 시 deadline 전까지 해당 action만 가능. 미지원이면 취소 또는 안전한 EXPIRED 뒤 재시작 | 같은 검증 단계를 무기한 연장하지 않는다. 단계 만료만으로 연결·카드 변경 없음 |
| READY | 원 사용자 15 complete가 now < validUntil, 동일 주체·경로·현재 승인/무결성 재검사 → COMPLETED | 첫 연결 또는 같은 대상 재확인과 C·K 공동 확정. UI 복귀 중 오류는 현재 시도와 명령 결과부터 확인 |
| 진행 중·WAITING·READY에서 외부 미허가 또는 안전한 종료 확증 | 15 cancel → CANCELLED, 시스템 기한 경과 → EXPIRED, 권한 회수·확정 거절 → FAILED | 미호출 X는 STOPPED. 기발급 외부 진행 권한까지 무효이거나 독립 인증일 뿐 후속 효과가 없음을 확인해야 한다. 기존 연결 불변 |
| 진행 중·WAITING·READY에서 외부 미결·이미 허가 또는 결과 불명 | cancel/회수/기한 초과 → STOPPING, 중단 표식과 새 판본. 중복 중단은 기존 K만 재생 | 완료·새 시도 차단. X·승인된 원격 흐름을 대사하고 중단 확증 시 CANCELLED(사용자) 또는 FAILED/EXPIRED(시스템). 승인만 도착해도 자동 완료하지 않음 |
| STOPPING 또는 권한·대상·증거 상충 | 실제 외부 효과가 남았거나 안전 종료를 판단할 수 없으면 HOLD | 새 인증·카드 자동 활성·이전 연결 해제 금지. 미결 대사만 허용, 실제 효과와 권한을 수습하고 안전한 종료가 입증될 때만 최초 중단 원인에 따라 종결. 외부 철회나 강제 새 연결 API 없음 |
| COMPLETED / CANCELLED / EXPIRED / FAILED | 종결. T 재사용·기존 C 해제 불가. 원 K 결과 확인 또는 새 generation | 이전 취소·완료·callback은 새 T에 적용하지 않는다. 상충 증거는 별도 대사 |

- WAITING에서만 expiresAt 필수·resendAt 선택이다. 두 시각은 승인된 해당 단계의 UTC instant이며 expiresAt은 새 증거를 적용할 때 미래여야 한다. 실제 상한은 min(deadline,expiresAt), 재요청 하한은 지나도 단계가 바뀌면 무효다. READY에서만 검증 세 열이 존재하고 상한은 min(deadline,validUntil)이다. 재요청은 resendAt이 존재하고 (now ≥ resendAt 또는 now ≥ expiresAt)인 경우에만 허용한다. 다른 상태로 나갈 때 해당 열을 같이 비운다. STOPPING·HOLD는 stopRequestedAt 필수, 정상 진행·완료는 NULL, 중단 종결에는 최초 중단값을 보존한다.
- NO_EFFECT는 해당 X의 종결 REJECTED다. T는 선행 효과까지 안전해야 종결한다. 재시도 가능한 검증 거절은 공급자가 유효한 다음 CHALLENGE와 한도를 보증할 때만 새 WAITING으로 들어간다. 판단 불가·일시 장애는 X 미결이며 현재 T에 외부 확인 중/결과 불명 표시를 겹친다. 서버가 다음 단계로 낙관 이동하지 않는다. X의 RESOLVED는 확정 CHALLENGE 또는 VERIFIED, REJECTED는 확정 REJECTED 또는 NO_EFFECT와 일치한다. 새 기한이 지났거나 계정이 달라진 VERIFIED는 전진시키지 않는다. 승인 결과와 외부 효과를 나눠 판단하고 안전한 종결 근거가 없으면 HOLD로 보낸다. 공급자 거절·미제출 확증은 FAILED의 DENIED·NOT_APPLIED, 증명 기한 경과는 EXPIRED다. 다른 계정의 승인처럼 의도와 다른 효과는 CONFLICT로 격리하고 기존 연결에 영향을 미치면 C도 보호한다.
- 만료 순회는 T.deadline뿐 아니라 WAITING의 만료·READY의 validUntil과 원 로그인·소속 회수도 다시 검사한다. 전진 기한 이상(등호 포함)이면 신규 승인 금지다. 중단과 보안 마감은 기한을 지난 뒤에도 처리한다. 원 로그인 종료는 별도 접속자에게 인계하지 않는다. 안전한 종결이면 EXPIRED 또는 FAILED, 외부 수습이 남으면 STOPPING으로 이동한다. STOPPING 진입 시 사용자·기한·회수 중 최초 원인을 고정한다. 조회만으로 판본을 올리지 않는다. 같은 시도에서 명시 취소와 만료가 경합하면 먼저 잠근 쪽도 현재 기한과 종결 여부를 다시 읽는다. 사용자 취소가 종결 전에 유효하게 반영되면 원인은 USER다. 단, WAITING에서 재요청 가능한 단계의 expiresAt 도래는 확인만 막는다. deadline 전 재요청 선택을 유지한다. 마감 순회는 기한 인덱스와 미종결 집합을 나눠 제한된 크기로 처리한다.
- 별도 SQL은 OLD→NEW 허용 열·상태·판본과 같은 부모의 X·T·C·K·증거를 모든 변경 방향에서 검사한다. 예를 들어 STARTING·VERIFYING·RESENDING은 해당 action·판본의 열린 X 하나, WAITING·READY·종결은 0개, STOPPING·HOLD는 중단 직전 X 최대 하나다. C의 완료는 해당 READY→COMPLETED와 일치한다. 최초는 연결 열 전부 NULL·현 세대를 조건으로 R=0과 true를 채운다. 같은 대상 재확인은 최신 C 판본·주체·현 세대를 조건으로 한다. 지연 constraint trigger는 commit 전 최종 행을 다시 읽고 해당 전이를 일으킨 K·X와 대조한다. 과거 결과와 최신 판본이 같아야 한다는 제약은 두지 않는다. 외부 판정의 진위는 application 책임이다. X.decisionHash는 동일 W·X·범위에서 일치하는 E 한 건의 claimHash와 종결 때 대조한다. E의 뒤늦은 추가에도 기존 결정은 불변이다. 참조 방향은 E→X만 두고 X의 비교값은 지연 검사로 보증한다.
- 새 X를 만들 때는 다음 T.version이 2147483643 이하여야 한다. 이후 외부 결과 수습·중단·종결을 위해 4칸을 남긴다. C.generation·C.revision·leaseGeneration도 덧셈 전 상한을 검사한다. 고갈은 해당 순번을 증가시키는 신규 효과만 막는다. 시계 역행·복원 의심 시 영향 범위의 실행을 중단하고 증거를 보존한다. 포화된 번호는 검증·타입 확장으로 대응하며 이전 번호를 재사용하지 않는다. 시각 역행을 보정해 인증 유효기간을 늘리지 않는다.

**마감 규칙과 판본 한계**

| 직전 상태·반례 | 같은 잠금에서 허용하는 전이 |
| --- | --- |
| STARTING·VERIFYING·RESENDING의 미허가 X 취소와 허가자 경합 | T→X 순서로 잡는다. 취소 선행은 해당 X STOPPED와 세대 무효를 같이 기록한다. 선행 단계의 원격 권한도 안전해야 즉시 CANCELLED다. 허가 선행이면 기존 실행자의 늦은 호출 가능성을 남긴 채 신규 허가를 막고 STOPPING에서 실제 효과를 확인한다 |
| T가 중단돼 X.version과 달라짐 | 정상 전진 일치식은 적용하지 않는다. 해당 T의 중단 직전 열린 X 한 건을 원 판본·행동·허가로 식별한다. 대사 처리자는 수신 E로 그 X만 종결할 수 있다. T의 WAITING·READY 복귀와 C 완료를 금지한다. 열린 X가 없어도 모든 이전 X의 승인 권한이 끝났거나 후속 효과가 없다는 확증을 확인한다 |
| 진행 자격을 잃은 사람·마감자 | 원 로그인 만료·회수와 M/A·소속 판본 변경 시 일반 사용자의 인계 없이 마감자가 회수 자격으로 중단한다. 현재 유효한 사용자의 명시 중단과 기한/회수는 먼저 확정된 원인 한 개를 보존한다. 권한 상실자가 새 USER 표식을 만들 수 없다 |
| 안전 종료 확증과 stopCause | 중단 원인이 있으면 USER→CANCELLED, TIMEOUT→EXPIRED, REVOKED→FAILED/REVOKED, CONFLICT→FAILED/NOT_APPLIED. HOLD에서도 같은 기준이며 외부 영향 해소를 입증해야 한다. 중단 전에 받은 확정 거절·미효과는 선행 단계까지 안전하면 중단 원인 없이 FAILED/DENIED 또는 FAILED/NOT_APPLIED다. 선행 효과가 불명이면 CONFLICT로 HOLD한다. 모든 중단 종결에서 원인·시각 쌍 보존, 일반 종결에는 둘 다 NULL이다 |
| STOPPING·HOLD에서 아무것도 입증되지 않음 | 회수·만료·대사 재검사만으로 version을 올리지 않는다. 열린 X가 없어도 안전한 종료를 입증하기 전까지 점유 유지다. 기존 X의 승인 소멸 여부를 판단할 수 없는 경로는 개통하지 않는다 |
| 일반 진행 마지막 판본 v ≤ 2147483643 | X 접수까지 일반 전이로 제한한다. 이후 최대 X 결과 반영 1 → STOPPING 1 → HOLD 1 → 안전 종결 1이다. 중단한 뒤에는 X의 후발 결과만으로 T를 다시 증가시키지 않는다. 진행 여유가 없으면 새 X를 막고 취소·시스템 마감을 남긴다. 이 판본은 이론 상한이며 단계별 짝·홀수에 따라 실제 도달값은 더 작다 |

한 번의 직접 종결도 원인·시각이 필요한 중단이면 같은 UPDATE로 채운다. 기한을 지난 E도 진위가 확인되면 관찰 근거로 보존한다. WAITING·READY로의 정상 전이는 현재 자격과 기한이 살아 있을 때만 허용한다. 오래된 승인에서 다음 절차가 자동으로 생기지 않는다.

<a id="commands"></a>
## 4. PaymentConnectionWrite · 최초 제출과 내부 확정 결과

| 열 | 타입 | 한글 의미와 제한 |
| --- | --- | --- |
| workspaceId, membershipId, actorId, intentHash | ID, ID, ID, 지문 | 원 공간·소속·사람·키 검색값. PK(workspaceId,membershipId,intentHash), 14~16 공용 |
| state, operation | PaymentWriteState, PaymentOperation? | 제출 상태 및 BEGIN·VERIFY·RESEND·COMPLETE·CANCEL·CARD 동작 |
| bindingVersion, keyVersion, bindingHash, executionHash | 수?, 수?, 지문?, 지문? | 직렬화·키 묶음 번호(양수), 의도 내용·재개 자격 비교값 |
| expected, routeVersion, providerScopeId | 수?, 수?, ID? | 기대 시작 세대/시도 version/연결 revision 중 해당 값. BEGIN만 서버가 정한 양수 경로 판본과 범위 보존 |
| attemptId, connectionId | ID?, ID? | (attemptId,W)→T(id,W), (connectionId,W)→C(connectionId,W). 대상 또는 원 결과 식별자 |
| resultVersion, resultState, resultRevision, enabled | 수?, PaymentAttemptState?, 수?, 참? | 적용 직후 시도 판본·상태, 당시 연결 판본·카드 선택. false도 값이다 |
| boundAt, executeUntil, replayUntil | 시, 시, 시 | 최초 결합, 실행·재생의 배타적 상한. boundAt < executeUntil < replayUntil |
| appliedAt, closedAt, retiredAt | 시?, 시?, 시? | 각각 최초 적용, 미적용 종료, 결과 최소화 시각 |

| 상태와 전이 | 필수 조합 |
| --- | --- |
| T1 신규 BOUND | operation·규격·키·두 지문·expected 및 아래 대상만 존재. BEGIN만 경로 쌍 필수. 결과·종료 시각 전부 NULL. executionHash는 이 상태만 필수이고 나머지 상태는 NULL |
| BOUND → APPLIED | executionHash를 지우고 입력 결합 유지, boundAt ≤ appliedAt < executeUntil. 아래 결과만 채움. closedAt·retiredAt NULL. **후속 X 실패도 적용 사실 불변** |
| BOUND → CLOSED | 미실행 종결. executionHash를 지우고 입력 결합·대상만 유지, closedAt ≥ boundAt 하나만. 더 실행할 수 없는 판본·철회·마감 확인 시 전이 |
| APPLIED / CLOSED → RETIRED | retiredAt ≥ replayUntil. PK·A·state·세 기한 열과 retiredAt만 남기고 나머지 NULL. 재활성화·같은 키 재발급 금지 |

| 동작 | 기대값과 BOUND/CLOSED 대상 | APPLIED의 대상·결과 및 원 status |
| --- | --- | --- |
| BEGIN | C.generation, 대상 ID 없음 | 새 attemptId·0·STARTING, 201 |
| VERIFY / RESEND | T.version + attemptId | 같은 ID·expected+1·VERIFYING 또는 RESENDING, 202 |
| COMPLETE | T.version + attemptId | 같은 ID·expected+1·COMPLETED와 connectionId·resultRevision·enabled, 200 |
| CANCEL | T.version + attemptId | 같은 ID·expected+1·CANCELLED면 200, STOPPING이면 202 |
| CARD | C.revision + connectionId | 같은 ID·resultRevision=expected+1·enabled, 200. attemptId·시도 결과 없음 |

- enabled는 APPLIED의 COMPLETE·CARD에서만 필수다. 비교·증가식은 bigint 승격 후 범위 검사한다. K에 기록할 증가 전 기대값은 최대 2147483646, 시도 진행 여유는 3절 추가 적용. APPLIED의 `(attemptId,resultVersion) WHERE resultVersion IS NOT NULL`, `(connectionId,resultRevision) WHERE resultRevision IS NOT NULL`은 각각 부분 UNIQUE다. 한 변경에 두 결과를 방지하며 만료 후에도 부모의 판본 불변·PK가 재적용을 막는다. `(executeUntil,workspaceId,membershipId,intentHash) WHERE state='BOUND'` 및 같은 뒷열의 replayUntil 선두 WHERE state IN ('APPLIED','CLOSED')로 마감 순회한다. 마감/파기는 후보 선조회 뒤 원 의도와 K를 다시 잠그고 DB 현재 시각으로 판정한다. replayUntil까지 남은 BOUND도 실행 기한 이상이면 CLOSED로만 처리한다. 마감이 늦어 재생 기한까지 지났다면 같은 순서로 CLOSED 후 RETIRED다. K의 결과와 외부 시도를 연결할 때 BEGIN/VERIFY/RESEND는 각각 같은 T와 resultVersion의 START/VERIFY/RESEND여야 한다. COMPLETE는 T와 C가 같은 W이고 검증 주체 및 완료자가 일치해야 한다. 모든 증가·상한 비교식은 입력·이전값을 먼저 승격한다.
- [5-18 결합 방식](INVOICE_SETTINGS.md#result)을 독립 영역으로 적용한다. intentHash는 ASCII PAYMENT-INTENT, 0 한 바이트, UUID v4의 네트워크순 16바이트를 연결한 SHA-256이다. 규격 1의 bindingHash는 `["PAYMENT","1",W,M,A,operation,expected,target,option]`, executionHash는 `["PAYMENT-EXEC","1",W,M,A,intentHash,User.id,membershipRevision,sessionId,loginVersion]`을 서로 다른 서버 키로 HMAC-SHA256 한다. ID/지문은 소문자 UUID/hex, 숫자·bool·null 리터럴, 공백 없는 JSON.stringify 배열 UTF-8이다. target은 BEGIN null, CARD 연결 ID, 나머지 시도 ID. option은 BEGIN의 provider 기호, CARD의 enabled, 나머지 null이다. 서버 선택 경로·범위는 K의 별도 불변 열이다. 코드·proof·외부 원문·access/refresh·requestId·현재 표시값은 원장과 지문에서 모두 제외한다.
- C06의 같은 키 다른 입력은 유효 결합 이후 409다. 성공만 저장하면 첫 업무 실패 뒤 다른 동작이 같은 키를 차지할 수 있다. T1 rollback·도착 전에는 결합 자체가 없다. T1과 T2를 같은 HTTP 요청 안에서 순차 수행한다. T1은 **외부 실행을 예약하지 않는다**. T2 rollback이면 BOUND와 기존 업무 상태가 남고 동일 명령만 재개할 수 있다. X의 승인·확인·대사는 자체 조건부 전이와 E로 처리하며 사용자 K를 추가하지 않는다. K의 executeUntil·replayUntil과 T.deadline은 해당 접수 때 승인 정책으로 고정한다. 승인 기한·한도와 대상별 누적 실패/재요청 판정이 없으면 새 경로를 열지 않는다. 기한이 지나면 재개 불가이며, 회수·업무 판본 변경이 확정되었거나 기한이 지난 경우만 같은 키 잠금으로 마감한다. 일시 실패 또는 재로그인 사용자의 조회로 다른 활성 세대의 결합을 닫지 않는다. C.holdAt을 포함한 원본 무결성 차단은 일반 단계 오류와 구분한다. 승인된 원격 대상이 다른 경우 업무 쓰기를 rollback하고 승인된 증거 판정 경로에서만 격리한다. 명령의 409 응답 자체를 격리 성공 근거로 쓰지 않는다.

**K의 교차 행 검사.** 최초 INSERT는 BOUND만 허용한다. PK·A·세 시각 고정, operation·입력 결합·원 대상과 BEGIN 경로는 RETIRED 정리 전까지 고정한다. 두 nullable FK 중 BEGIN은 T2 전에는 둘 다 없고 COMPLETE는 적용 후에만 둘 다 존재한다. CARD의 enabled 원 요청은 지문에만 결합하며 APPLIED 결과에만 명시 false/true가 들어간다. 나머지는 표 밖 값을 NULL로 강제한다. 현재 M/A 일치는 K 생성·실행에서 검증한다. T를 참조하는 K는 원 시도 M/A와 일치하고 C 변경자는 해당 확정 직후 K의 M/A다. 기존 C의 이전 변경자와 16 제출자가 같은 사람일 필요는 없다. 새 사용자 업무 전이와 대응 APPLIED를 모두 지연 검사하고 이미 확정된 과거 결과를 최신 T/C와 재비교하지 않는다. K 정리 이후에도 동작 이력과 부모 세대의 역행 방지를 별도로 유지한다.
- K를 찾지 못한 새 요청에는 옛 실행 세대인지 증명할 지문도 없다. FE는 다른 로그인 세대에서 이전 키를 새 자격으로 POST/PUT하지 않고 읽기만 한다. 원 bearer와 소속 헤더가 무효면 서버가 거절한다. 변경 경로에 자유 입력·계정 변경·단계별 코드 전달이 없다. 14는 고정 공급자·경로와 시작 세대, 15는 T와 현재 version, 16은 C와 현재 R에 대한 한 번의 선택이다. 모드 간 수정 가능한 [5-19 명령](INVOICE.md#invoice-action-commands)과 달리 replaceIntent를 받지 않는다. 취소는 원 T의 명시 동작이고 카드 변경은 확인한 판본에 대한 새 선택이다. **unobserved나 BOUND 중 새 값으로 자동 제출하지 않는다.** 먼저 원 키·원 값 확인, 확정/마감 또는 대상 판본 변경 확인 뒤 최신 상태에서 명시 선택한다. 다른 탭이 같은 기대값을 먼저 확정하면 늦은 명령은 현재 상태에 덮어쓰지 못한다. 반대로 옛 요청이 먼저 이기면 새 요청이 실패하므로 후속 선택을 남기고 재확인한다. 서버가 사용자의 마지막 클릭을 추정하지 않는다.
- T1을 아직 보지 못한 동안 사용자가 닫으면 첫 요청이 뒤늦게 유효하게 시작될 수 있다. 닫기 자체는 업무 철회 근거가 아니다. 13 manage와 원 키로 T를 확인해 현재 시도만 취소한다. ID를 몰라도 새 시작은 같은 generation에서 하나뿐이다. 16도 응답 전 이탈을 Off/On 취소로 약속하지 않는다. 마감 전 옛 키를 잃으면 성공 주체를 현재값만으로 복원할 수 없다. 같은 판본의 자동 재실행 금지, 현재값·진행 여부와 충돌 가능성을 보여 주고 원 결과가 꼭 필요하면 대사 전 중단한다.

**명령별 결합 선택.** BEGIN은 시작 범위와 세대, VERIFY/RESEND는 열린 T·기대 판본·행동, COMPLETE는 원 T의 승인, CANCEL은 그 T에 대한 중단, CARD는 한 연결의 목표값이다. BEGIN·VERIFY·RESEND만 X를 만든다. COMPLETE·CANCEL·CARD에는 별도 처리권이 없다. 로컬 CANCEL·CARD를 성공 때만 기록하면 첫 분기의 T2 업무 실패 뒤 같은 키를 다른 연결·행동에 결합할 수 있다. 다른 동작과의 충돌도 보장하는 공용 키 영역이라 두 동작에도 T1을 둔다. T1은 원격 결과를 기다리는 transaction이 아니다. T2에서만 업무 행·K 결과·이력이 함께 commit된다.

| 원 요청 a와 후행 b | 서버가 보장하는 순서 | FE가 지킬 조건 |
| --- | --- | --- |
| 최초로 도착하기 전·T1 rollback·unobserved | K에는 원 의도가 없다. b가 같은 키의 첫 결합을 차지할 수도 있다. 먼저 관측한 요청과 먼저 클릭한 요청의 순서는 보증하지 않는다 | 타 동작·값으로 키를 재사용하지 않는다. 결과 불명 동안 새 입력은 별도로 보존하고 재시도와 섞지 않는다 |
| BOUND 뒤 T2 실패·지연 | 같은 키는 보존 규격으로 최초 결합만 재개한다. 서로 다른 키로 같은 세대/기대 판본을 경합하면 한 번의 전이만 가능하다. a 확정 뒤 b는 거절, b 확정 뒤 a도 거절이다 | 현재 사용자가 마감 전 명시 중단을 선택하면 원 T와 관찰한 판본에만 적용한다. verify가 먼저면 새 판본의 T를 재확인한다. 불명인 카드 Off를 On으로 취소했다고 표시하지 않는다 |
| 카드 Off 실패 뒤 On 선택 | 이전 상태도 On이라도 새로 확인하고 명시 저장하면 R+1이 이전 쓰기를 막는다. 상태만 읽거나 모달을 닫으면 장벽은 없다 | 원 결과·현재 R를 구분하고 이전 값 선착 시 후속 선택을 사용자에게 다시 확인한다. 판본 충돌을 새 R로 자동 재전송하지 않는다 |
| 재로그인·소속 교체·실행/재생 마감 | 현재 같은 M/A의 Owner에게만 과거 K 읽기. 실행은 원 User·M 판본·sessionId/loginVersion 일치가 추가 조건이다. 이전 작업과 무관한 새 로그인 요청의 시각만으로 옛 키의 소유를 추정하지 않는다 | 원 키만 있으면 확인만, 원 입력만 있으면 자동 재시도 금지. 원래 응답을 증명할 수 없으면 과거 성공으로 표시하지 않는다 |

대체할 초기 계정 선택·편집 가능한 비밀 입력은 없고 판본을 다시 쓰지 않는다. replaceIntent는 아직 결합되지 않은 a를 막지 못하며 이미 승인된 X도 중단시킬 수 없다. 이 범위에서는 원 K 확인, 명시 중단, 한 판본 한 전이로 한정한다. 결과가 닫혔다고 판정하기 전 새 의도를 자동으로 만드는 우회도 금지한다.

<a id="atomic"></a>
## 5. 처리 순서와 잠금

[공간](WORKSPACE_TEAM.md#atomic)·[문서](INVOICE.md#invoice-atomic)·[전달](INVOICE.md#invoice-action-commands)의 순서를 따른다. 모든 단계는 짧은 READ COMMITTED다. 읽기에도 공유 잠금이 필요하다. 신규·기존 여부 판단에 앞서 얻은 후보 ID는 잠금 계획에만 쓴다. TransactionManager가 단계마다 새 TransactionContext를 만들고 그 안의 공개 port가 끝까지 같이 사용한다. infrastructure에서만 Prisma client와 SQL을 해석한다. 중간 별도 commit·기본 client 우회·외부 호출 금지.

1. 사용자 명령은 원시 구조·예비 인증 후 `["PAYMENT-LOCK",W,M,intentHash]`를 4절처럼 직렬화한 SHA-256 앞 8바이트 signed big-endian bigint transaction advisory 잠금(명령·마감 배타, 결과 공유)을 먼저 얻는다. 기다린 뒤 **새 문장**에서 K 전체 PK로 분기한다. 충돌은 대기만 늘린다. 같은 키의 result와 파기도 같은 순서다. 카드 port 호출자는 이 키를 따로 얻지 않는다.
2. 필요한 것만 User·자격 → W → M·사람 A → P·참여 → 회사·고객·담당자 → 기본값·표현 → C → T → X → E → 청구 D·항목·시간·전달·시도·파일·입금 → 기기·세션 → K → 필수 이력 순이다. 각 종류 PK 오름차순, 심사할 모든 사람·부모를 미리 포함한다. 읽기는 FOR SHARE, 변경은 처음부터 FOR UPDATE. 권한·소속 변경자는 W 배타, 정지·회수·로그아웃은 해당 보호 행 배타다. 13~16은 프로젝트와 청구를 잠그지 않는다. 5-19는 C 뒤에 T·X·E가 필요 없다. 업무 쓰기 중 자격 행 lastSeen을 갱신하지 않는다.
3. **부재 보호**. W는 아래 최초 생성 예외 외에는 공유 잠금을 유지한다. C가 없는 첫 14 적용은 W를 처음부터 배타로 얻고 다시 C와 활성 T를 조회한다. 사전 예상이 틀려 공유→배타 승격이 필요하면 rollback 후 처음부터 다시 계획한다. 새 C와 T·X·결과·필수 이력 중 하나라도 실패하면 모두 없다. 이후에는 W 공유와 C 배타로 generation 및 열린 T 부재를 보호한다. 첫 두 요청의 후행은 새 SQL에서 달라진 세대/활성을 본다. PK·부분 UNIQUE 충돌은 transaction 밖으로 빠져 동일 키 결과 및 실제 현재 부모를 다시 확인한다. 다른 W는 독립이다. W 전체 배타를 카드 변경이나 각 단계 진행에 쓰지 않는다.
4. 13 일반은 W·C 공유, manage는 현재 T·X까지 공유하고 기기·세션도 확인한다. 한 방문의 각 응답은 한 시점이다. GET은 초기화·시도 마감·허가 연장·이력 증가 없음. result는 현재 접근과 원 K만으로 판정한다. 원본 변경·후속 진행·카드 반전·판본 포화는 과거 결과를 바꾸지 않는다. 결과 자체 무결성이 깨졌으면 RESULT_UNKNOWN이다.
5. T1은 현재 N+O·W/M/A로 기존 결합 우선 판정, 신규에만 부모 공유와 세대·단계·권한·해당 경로·기한 확인(중단은 전진 기한·경로 승인 제외) 후 BOUND를 넣는다. T2는 같은 키부터 **다시** 판정한다. 14·완료·16은 C 배타, 나머지 15와 격리 가능성이 없는 일반 작업자는 C 공유 후 필요한 T·X 배타다. C 격리 가능성이 있는 증거 수용·판정은 C부터 배타로 얻는다. 16은 활성 T를 수정하지 않는다. 대상·입력·원 실행 세대와 모든 업무 전제를 새 문장으로 재검사한다. 대기 후 세션·기기·현재 M 판본·기한을 재검사하고 조건부 갱신 건수 정확히 1과 필수 자식·전이·결과·이력을 확인해야 commit한다. K에 저장하는 결과는 같은 transaction의 RETURNING에서 만든다. 마지막 승인 검사부터 commit까지의 지연이 허용 범위 밖이면 중단한다.
6. 잘못된 값·다른 W·이전 M·다른 A·이전 세션은 실행 자격이 없다. 경로 철회는 신규 시작·정상 진행과 완료를 막는다. 원 자격이 남은 15 중단과 수습은 별개다. 재로그인한 동일 M/A의 현재 Owner는 기존 결과만 확인한다. 이전 BOUND나 인증 단계를 이어서 확정할 수 없다. 안전한 종료는 시스템 마감/대사 경로다. 재가입 M은 별도 PK 영역이며 옛 header 거절, 새 M으로 과거 결과 조회 시 미관찰이다. 마감자는 후보만 읽고 같은 키와 행을 다시 잡아 now ≥ executeUntil인 BOUND를 CLOSED로 바꾼다. 마감이 먼저면 늦은 T2는 409, 확정이 먼저면 APPLIED를 보존한다. 결과 기한 이후는 청소 전에도 410이다.
7. 잠금 기한 초과·교착·영향 행 수 불일치·절반 저장은 해당 transaction 전체 rollback이다. 동일 명령의 순수 DB 단계만 승인된 남은 시간 안에서 제한적으로 재판정한다. 기한·횟수 승인 전 자동 재시도 없음. commit 응답 불명은 동일 키의 13 result부터 본다. 외부 효과는 재실행하지 않는다. 접근·시계·이행 완전성 불명은 업무 없음으로 반환하지 않는다.

- T1의 현재 권한 확인은 기존 K의 존재를 노출하기 전에 수행한다. 기존 APPLIED·CLOSED·RETIRED에는 T2 또는 변경 대상 재잠금이 필요 없다. T1과 T2 사이 다른 요청이 완료해도 T2 초입에서 같은 판단을 반복한다. 현재 접근을 증명하기 전에 대상 존재·마감·키 불일치 응답을 주지 않는다. 최초 BEGIN의 W 배타는 **C 부재가 예상된 신규 T2**에만 필요하다. 다른 공간은 독립이고, 같은 공간에서도 일반 10·12는 C에 의존하지 않는다. W 배타가 잠시 전체 공간 접근과 경합하는 비용은 첫 INSERT 동안에 한정된다.
- 실행 sessionId·loginVersion은 [Auth의 검증 결과](AUTH.md#payment-session), membershipRevision은 Workspace가 기대값 비교에 성공한 M.revision을 쓴다. 계정·행위자와 최종 접속 자격을 별도 순서로 잡고 마지막 잠금 뒤 원 세대·소속·권한·기한 및 대상 상태를 다시 읽는다. 후속 처리자도 원 세대를 별도로 확인하되 사용자 자격으로 로그인하지 않는다. 회수자가 먼저면 중단하고, 성공이 먼저면 후속 접근만 차단한다. 다른 작업자·이벤트 처리자가 로그인 기기를 대신 생성하지 않는다.
- 각 단계의 시각은 잠금 대기 뒤 DB 현재 시각 한 표본으로 조건 비교·기록하며 마지막 확정 전 재검사한다. transaction 시작 시각으로 기한을 연장하지 않는다. boundAt·startedAt·changedAt·authorizedAt 등 해당 행의 선행 기록보다 이른 시각, 복구 전보다 낮은 판본·신뢰 불가 시계면 신규 진행·기한 단정 금지다. 이전 UTC 순간의 유효성은 화면 시간대로 보정하지 않는다. 실행·재생 상한에 도달한 처리는 각각 마감·410이며 파기와 경합한 재생은 같은 advisory 잠금 후 보존 중인 원 결과만 읽는다.

| 동시 실행 | 첫 확정 뒤 후행 결과 |
| --- | --- |
| 같은 키 두 요청 | 입력·동작·대상 일치 시 T2 하나와 같은 최초 응답, 다른 결합이면 409. T2가 먼저 끝나지 않으면 대기 한도 후 진행 중/불명 |
| 서로 다른 14·Owner | W 또는 C에서 직렬화. 미완료·취소 직후라도 옛 generation은 재사용 불가. 새 GET에서 확인한 세대로만 재시작 |
| verify와 resend, 같은 T의 두 확인 | 먼저 T.version을 변경한 한 건만 X 생성. 나머지는 409. 새 CHALLENGE도 새 판본. 재요청은 다른 단계에 적용 불가 |
| 취소와 완료·확인·복귀 | 취소 선행이면 진행 차단. 완료 선행이면 취소 불가. 확인/복귀 선행이면 낡은 취소는 409, 같은 T의 현재 상태를 확인해 다시 선택한다. 외부 허가 후에는 중단 의사만 접수한다 |
| 두 16 또는 재확인 완료와 16 | 동일 R의 서로 다른 키는 하나만 +1, 같은 값도 동일. 완료가 먼저면 옛 16은 충돌, 16이 먼저면 완료는 잠근 최신 카드값을 보존하고 또 +1. 다른 계정은 완료 금지 |
| 변경과 권한 회수 | 확정 전 회수가 먼저면 거절. 저장이 먼저면 이후 권한으로 읽고 과거 성공을 무효화하지 않는다. 원 행위자의 퇴사는 공간의 연결 해제 근거가 아니다 |

<a id="external"></a>
## 6. 외부 실행·복귀·결과 불명

현재 구현은 메모리 단계다. 아래는 **Q-027 조건부 처리 계약**이다. 공급자 선택·검증 가능한 사건·외부 대상 승인·이동/복귀·조회와 안전한 중단 조건이 확인되지 않은 실제 경로는 14와 신규 외부 진행을 열지 않는다. [인증 제한 문맥](AUTH.md#auth-operation), [5-14](PROPOSAL.md), [5-19](INVOICE.md#invoice-effects)의 실패 구분을 적용한다.

1. **접수**. 시작/확인/재요청 T2가 T와 X·K를 같이 만든다. 사용자 확인이 끝나도 이 단계에서는 C에 실제 계정을 넣지 않는다. X가 있으므로 commit 직후 처리자 장애에도 미허가 작업을 다시 찾는다. 외부 조회와 변경 권한을 분리한다. 후보 조회는 잠금 없이 제한된 묶음으로 하고 5절 순서로 해당 건을 다시 잠근다.
2. **허가 전**. QUEUED를 CLAIMED로 바꾸고 DB 시각과 조건부 leaseGeneration 증가·비교값을 확정한다. **별도 허가 transaction**에서 원 W/M/A·세션·판본·현재 N+O·T와 X·단계 기한·경로·제한·처리자·중단 없음 및 lease 잔여를 재검사한다. WAITING에서 넘어온 verify·resend는 직전 단계 E의 기한·발급 순서와 고정된 T.version의 관계를 다시 확인한다. 새 X.version=v면 v−2의 직전 X가 RESOLVED이고 그 확정 CHALLENGE가 WAITING v−1을 만들었어야 한다. 원 승인 범위·단계 상관·제한을 재구성하지 못하면 제출 금지다. 허가 전에 만료·거절되면 외부에 보내지 않는다. 허가 없는 CLAIMED는 만료 뒤 기존 실행자의 CAS 실패가 보장될 때만 회수한다.
3. **허가 후**. SUBMITTING 전이와 authorizedAt 최초 기록에 성공하고 그 commit 성공을 직접 확인한 획득자 한 명만 DB 밖에서 고정 경로와 dispatchKey로 한 번 호출한다. 허가 commit 응답 유실, 이미 허가된 행을 읽은 새 처리자, lease만 회수한 처리자는 제출 금지다. 네트워크 계층의 암묵적 재송신도 끈다. 호출 직전 취소·기한·사용 자격을 다시 확인한다. 이 검사 뒤 프로세스 중단·권한 회수·늦은 제출까지 DB가 봉쇄하지 못한다. 공급자의 같은 범위 중복 억제·늦은 호출 차단과 결과 조회 보장이 필요하다. 한계가 불명확하면 가동하지 않는다.
4. **복귀**. 공급자 응답을 브라우저의 완료 주장과 분리한다. 신뢰할 서버 경계가 발급한 일회 상관값과 원 환경·providerScopeId·routeVersion·X·W·T·단계·세대·승인 대상·유효기간을 대조한다. 브라우저 복귀는 원 로그인 세대와 현재 권한까지 확인해 내부 고정 경로에서 관리 상태만 다시 읽는다. 사용자 입력 accountId·email·provider URL·success=true로 승인하지 않는다. 공급자가 선택한 계정을 사용자가 승인했다는 근거와 공간 귀속이 필수다. 인증된 서버 조회 또는 승인된 서버 통지의 발행자·수신자·신선도·무결성·상관·재사용 방지 증거가 없으면 진행 불가다. 별도 비밀 상관값의 저장/소모·복귀 endpoint가 필요한 방식은 실제 규격을 확정해 원자적 일회 소모 경계와 오류 절차를 추가하기 전까지 차단한다.
5. **확정**. 외부 통신 종료 후 새 transaction에서 T·X와 현재 처리 세대를 대조한다. 정상 전진은 T.id=X.attemptId, T.version=X.version, action과 진행 상태 일치 및 유효 처리권이 필요하다. LOOKUP은 원 허가 범위에서 증거만 판정한다. EVENT·늦은 응답은 검증 후 E로만 수용하고 현재 처리자가 동일 X의 최종성을 판정한다. E 수신·검증·중복 판정, X 결과, T의 단계/기한·version, 필수 이력을 함께 확정한다. 유효한 허가·세대와 인가가 있더라도 E는 READY까지만 진행시킨다. C 변경은 15 complete가 현재 사용자 자격으로 검증 결과와 기한을 다시 확인한 뒤에만 가능하다. 이미 외부 효과가 발생했는데 자격이 사라지거나 취소·교체된 경우 제한된 내부 대사 자격은 E를 남기고 STOPPING/HOLD로 격리할 수 있다. 본인 대리 완료·다른 공간 연결 권한은 없다. 외부에서 이미 취소할 수 없는 연결이 만들어지는 방식은 사전 승인·수습 절차 없이는 열지 않는다.
6. **미확정**. 허가 후 호출 전 장애·접수 후 응답 소실·결과 저장 실패·T 종결 commit 불명은 일단 X·E를 다시 확인한다. 유효 결과가 없으면 만료 회수 후 UNKNOWN, 고정 범위에서 LOOKUP만 한다. 기존 실행자의 늦은 성공은 신뢰된 E를 추가할 자격만 가지며 직접 T나 C를 바꾸지 않는다. 같은 사건·같은 주장 재도착은 한 번만 보존하며 상충·역순은 단순 최신 덮어쓰기 금지다. 정해진 최종성으로 판정할 수 없으면 후속 승인을 중지하고 미결 대사한다. 이미 종결한 행을 열지 않는다. 종결 후 상충 등으로 현재 연결 신뢰성까지 깨지면 C.holdAt을 최초 표시하고 증거·필수 이력과 같이 확정한다. 같은 사건의 다른 내용은 검증된 E와 보안 사건·상충 분류를 남긴다. 기존 결정은 바꾸지 않는다. 인증되지 않은 외부 입력은 이 표식을 세울 수 없다. 다른 W의 사건 키와 충돌하면 타 공간 내용을 사용자에게 공개하지 않는다. 관련 범위를 한꺼번에 보호해야 할 때는 타 공간 행을 역순으로 추가 잠그지 않고 처음부터 관련 W와 C의 합집합을 정렬해 내부 대사 자격으로 다시 판정한다.
7. **마감**. 조회 미발견·단순 타임아웃·키 기한 종료·경로 교체는 실패 확증이 아니다. 이전 허가의 늦은 호출까지 거절되는 최종 미효과 증거가 있어야 안전하게 종료한다. 외부 취소 지원은 가정하지 않는다. 조회도 불가능하면 자동 재시도 정책은 없음, 증거와 점유 유지, 실제 경로 차단이다. 중단 후 임의 재연결·공급자 전환·코드 재발급 금지다. 호출 제한·대사 주기/상한·보상 책임·권한 회수 이후 처리는 Q-004·005·026·027이 막는 운영 조건이다. 미결 X의 처리권이 만료되어도 원 허가 세대와 조회 세대를 섞지 않는다. 최초 SUBMIT 증거의 세대를 입증하려고 X.authorizedGeneration를 보존한다. STOPPING/HOLD에서 이미 종결된 X는 다시 열지 않는다. 사용자·시스템 자격 상실 뒤 대사는 승인된 서비스 주체가 원 T·X만 대상으로 수행한다. 미결 X가 있으면 조회로 먼저 닫는다. 없으면 원 승인만으로 후속 효과가 없거나 종결된 외부 권한의 안전한 종료를 입증할 수 있는지 기존 증거로 판정한다. 별도 외부 철회/조회가 필수인 경로는 지원 계약을 갖추기 전 차단하고 불명 시 HOLD를 유지한다.

**처리 방식 비교.** 허가 전에 죽은 실행자는 새 처리자가 CLAIMED를 회수하면 이전 세대 CAS에 실패한다. 허가 뒤 멈춘 실행자는 DB만으로 통제하지 못한다. 실행자는 호출 직전 자기 세대와 유효시한·중단 상태까지 확인하며 그 뒤의 지연은 공급자가 예전 허가를 무효로 만들어야 한다. 다른 처리자는 같은 키로도 다시 제출하지 않는다. 허가만 남은 경우 미제출 확증과 늦은 호출 거부가 모두 있어야 NO_EFFECT다. 조회 불가·단순 미발견은 영구 미결이 될 수 있으므로 그러한 경로는 신규 가동 조건을 충족하지 않는다. 허가 전에는 동일 X에서 재획득, 허가 뒤에는 조회만 여러 번 허용하므로 발송과 같은 다중 효과 시도 원장이나 별도 큐를 추가해도 이 간격은 해소되지 않는다. 원격 중복 방지의 범위와 기한은 별도로 입증한다.

**서버 경계.** PaymentConnection application이 인증된 내부 처리 자격을 확인하고 infrastructure의 공급자 adapter에 고정 scope·routeVersion·action·dispatchKey·단계 상관·허가 기한만 넘긴다. 원 시도에서 허용한 주체와 귀속을 확인할 수 없는 전송은 금지한다. 조회에는 원 범위·dispatch 상관만 쓴다. 반환은 검증 가능한 사건·결과·최종성·시각·주체의 최소 판정 자료다. 외부 인증 원문은 검증 경계를 벗어나지 않는다. 같은 TransactionContext를 네트워크 호출에 전달하지 않는다. 업무 확인자는 원 사용자 권한과 별개로 자격을 발급하거나 계정 소유자를 바꿀 수 없다.

대사는 원격 증거의 진위를 DB 밖에서 먼저 확인하고 원 작업·범위·신선도와 내부 인가를 잠금 뒤 다시 대조한다. 불명 중 X를 새로 생성하지 않는다. CHALLENGE가 남아도 새 허가가 가능하려면 해당 X를 종결한 직전 결정으로부터 원 단계를 복원할 수 있어야 한다. VERIFY는 now < expiresAt, RESEND는 허용된 하한과 만료 예외를 허가 직전까지 재검사한다. T 기한·권한을 잃었거나 C가 격리되면 외부 허가와 정상 전진을 모두 중지한다. 수습 자격은 진위가 확인된 E와 안전 종료만 판정한다. 기존 X에서 모은 증거가 취소·완료의 원 결과를 소급 변경하지 않는다.

<a id="card-port"></a>
## 7. 구독형 청구 협력

`Invoices → PaymentConnection.RequireCardState`는 HTTP 없는 공개 application query port다. 입력은 검증 주체(명시 사용자 또는 승인된 전달 처리 자격 및 원 M/A), W·목적(SEND/SCHEDULE 접수, 제출 허가, 수기 입금 차단), 같은 TransactionContext다. 호출자가 [D·P·J와 처리 위임](INVOICE.md#invoice-action-commands)을 확인하고, port는 해당 W·목적·호출 자격과 C를 확인한다. ORM·외부 자격·계정·T는 반환하지 않는다. 현재 유효한 연결이면 `{connected:true,cardPayments:boolean,revision:R}`, 확실한 미연결은 `{connected:false,cardPayments:false,revision:null}`이다. 읽기·신뢰성 장애는 별도 실패다. T만 미결이어도 기존 C가 유효한 한 C를 유지한다. 외부 효과 상충으로 **기존 C 자체**의 유효성을 보장하지 못할 때는 실패로 닫는다. 권한 철회를 외부 인증 상태로 대용하지 않는다.

| 경합 | 직렬화와 사용자 결과 |
| --- | --- |
| 10 구독 SEND·SCHEDULE와 첫 연결 | 각 T1/T2에서 W 공유 → C 공유 → D 순서. C 부재는 W 공유로 보호, C만 있고 연결이 없으면 C 공유가 첫 완료와 직렬화한다. 완료 선행이면 새 문장에서 On 확인. 미연결/Off는 409 CARD_PAYMENTS_DISABLED, 판정 불가는 503 READ_FAILED |
| T1 통과 후 Off, T2와 16 | T2의 새 잠금에서 Off면 접수·전달·시간 점유 없음. 원 10의 결합은 5-19에 따른다. T2가 먼저면 접수 이력·판본·점유 유지. 화면의 C.revision을 발송 판본으로 쓰지 않고 현재 조건을 확인한다 |
| 대기 예약과 16·재확인 완료 | 5-19 신규 제출 처리권·실제 외부 제출 허가 전에 다시 같은 순서로 읽는다. Off·실패면 신규 제출 중지. 실행 전 WAITING만 11 취소 가능. 자동 취소·미취소 시간 해제 없음. 재확인 완료가 Off를 되살리지 않는다 |
| 제출 허가 뒤 Off·결과 불명 | 잠금 해제 뒤의 타이밍을 보장하지 않는다. 이미 허가한 메일의 미발송을 추정하거나 철회·재발송하지 않는다. 원 전달의 증거·대사는 카드값과 독립이다 |
| 12 구독형과 16 | 현재 조회 실패는 503, 미연결/Off 우선 409, On도 409 SUBSCRIPTION_MANUAL_UNSUPPORTED. receipt·누계·수입 0건 변경. 일반·반복 10/12, 모든 11과 확정 결과 재생은 C를 잠그거나 13에 의존하지 않는다 |

5-25는 기존 입금 query 투영, 5-28은 제품 이용 구독, 5-29는 인가된 청구·활동 최소 투영만 사용한다. C·T·계정·인증 단계·수납 시도는 그 업무의 신규 입력·장부 거래·대시보드 활동이 아니다. 폼·캘린더와 공유하는 것은 외부 호출 전후 실패를 구분하는 원칙뿐이다.

<a id="retention"></a>
## 8. 비밀정보·보존·이행

| 값 | 저장·조회·파기 |
| --- | --- |
| 공급자·계정 | 내부 scope와 허용 경로 판본으로 고정된 승인 설정만 해석한다. provider 명칭은 관리 표시에서만 사용한다. 외부 ID는 검증 경계에서만 처리하고 scope·공급자 규격에 따른 불변 주체의 길이 구분 바이트를 전용 키로 HMAC-SHA256 한 비교값만 보존한다. 이메일·표시명·전체 계정·원문 외부 ID는 저장·반환하지 않는다. 대소문자·공백을 임의 변환하지 않는다 |
| 코드·proof·공급자 자격 | 가상 코드는 목 UI/테스트뿐이다. DB·K·로그·브라우저 영속 저장 없음. 고객 카드·보안코드·KYC 자료·비밀번호·access/refresh token·client secret·callback 원문·가상 코드 비교값 저장 열 없음. 공급자 자격이 실제 필요하면 별도 비밀 관리·회전·복구 계약이 선행돼야 한다 |
| X·E | 외부 상관은 내부 dispatchKey와 안정 범위, E의 규격별 정규 사건·귀속 지문(도메인·범위 분리 HMAC-SHA256, evidenceVersion별 키)과 결과 분류만 보존한다. 새 키로 같은 사건을 새로 세지 않도록 기존 중복 확인 기간 동안 동일 범위의 지문 규격·키를 고정한다. 증거 조회에 원문/별도 ID가 필요하거나 이 값으로 진위를 재확인할 수 없으면 실제 연동 보류 |
| 업무·보안·진단 | C·T·X·E와 K의 최소 이력, [공통 보존](COMMON.md#retention)의 필수 업무·보안 사건(내부 주체·목적·대상·전이·시각·상관·실패 분류)을 각 전이와 같이 확정한다. 카드 변경의 구/신 판본·값과 실제 행위자를 기록한다. 보안 제한·인가 거절은 성공 이력과 분리하고 rollback 시에도 필요한 거절 감사 기록을 독립 처리한다. 일반 로그는 API의 허용 목록만 쓴다 |
| 접근·복구 | 전송 보호·저장소/백업 암호화와 서비스별 최소 접근을 적용한다. 서버 키는 업무 DB 밖에서 용도별 관리한다. 지문·W/M/A·세션 ID도 개인 연결 가능 자료다. 세션 종료와 업무 보존을 분리한다. 구 키·판정기·규격·승인 경로를 확인 기간까지 유지하고 대상 비교 키의 안전한 교체에는 재검증 또는 승인된 동등성 이행이 필요하다. 키 유실·공급자 변경 시 같은 대상이라고 추정하거나 새 행으로 중복 우회하지 않는다 |

업무 API로 물리 삭제하지 않는다. 보존 만료 시 K의 RETIRED 전이와 T·X·E의 자료 최소화는 별도다. 미결·증거 의무·기존 참조가 남으면 파기하지 않는다. 확정 기한·최소 잔존·익명화/키 파기와 PK 보존 충돌은 Q-005에서 해소해야 한다. 기존 원 키를 받아들이는 동안 RETIRED PK 삭제 금지. 구 키 수용을 차단할 근거가 없으면 tombstone도 유지한다. 증거/대상 비교 불능이면 실행 중지다. M과 A를 지우는 기존 CASCADE는 새 RESTRICT와 충돌하므로 탈퇴는 접근 회수로 먼저 처리하고 부모 삭제·복구 순서를 검증한다.

1. 현행 전용 DB가 없다. 신규/기존 W에 선생성 행을 강제하지 않는다. 기존 외부 자료가 실제 존재하면 쓰기·외부 작업을 동결하고 W·최초 행위자·연결 ID·카드값·세대·판본·외부 효과 및 미결 증거를 대조한다. 목 seed·목 Reset·계정 이메일·UserOAuthAccount·제품 구독을 이행 근거로 쓰지 않는다. 중복 활성·불명 소속·유실된 C·과거 키/증거 부재를 신규 미연결이나 On으로 초기화하지 않는다.
2. 호환 제약·공개 port와 새 테이블을 추가하고 원본→자식→이력 순으로 검증한다. 누락/고아·상충·판본 역행·부분 UNIQUE·FK·CHECK·trigger·카탈로그를 대조한 뒤 승인 경로만 전환한다. 구형 목과 live 이중 쓰기/무음 fallback 금지. 첫 외부 허가 전 실패는 신규 쓰기를 닫고 일관 복구점으로 복귀, 허가 뒤에는 과거 백업만으로 재개하지 않는다. 원격 dispatch·기존 실행자 차단·K와 E 및 세대 최고값 대사 후 전환한다.
3. [DB07](COMMON.md#comments)에 따라 테이블·열·enum·제약 의미를 Prisma `/// 기능 : ...`와 migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN`에 반영하고 실제 카탈로그·rollback·구 reader와 한글 설명을 후속 검증한다. 13 단건 조회에는 페이지·합계가 없다. C PK와 T/X 부분 인덱스, K PK, E 조회 및 마감 순회 실행 계획·부하·경합·보존량·복구 목표는 Q-026에서 실측한다.

## 3차 재검토 · 연결 증거와 결과 수습 (draft)

- C가 동일해 보이고 최종 카드값도 같아도 BEGIN의 세대, T 판, X 단계·제출 허가/처리권 세대, 채택 E의 scope·사건·claim, K의 기대/결과 판을 개별 검산한다. [공동 확정 기준](COMMON.md)으로 실제 전이 집합을 비교한다. 새 연결·같은 계정 재확인·카드 전환·중단의 변경 가능 열을 분리한다. 중단만으로 기존 승인 계정을 지우거나 재확인으로 Off를 On으로 바꾸지 않는다.
- 교환 허가 직후 장애, 공급자 성공 후 E 저장 실패, STOPPING 중 선행 단계의 늦은 성공을 같은 원 X로 찾는다. 허가 여부·실제 효과가 불명이면 추가 제출 금지다. 조회용 lease는 제출 권리가 없다. 마지막 X의 NO_EFFECT만 있고 선행 X의 승인·폐기 상태가 비면 종결·새 연결 개방 금지다. 서로 다른 W를 가리키는 사건 충돌은 기존 범위 잠금으로 모두 대조한다. 검증 전 브라우저 주장만으로 타 W를 갱신할 수 없다.
- 결과 조회의 기한과 미확정 외부 효과를 수습할 의무는 독립이다. K 결과를 닫아도 미해결 X와 E 및 격리 근거는 먼저 제거할 수 없다. 단순 백업 복귀로 신뢰를 회복하거나 구 자격을 재활성화하지 않는다. 독립 증거로 사건·단계별 누락과 실제 폐기까지 확인할 수 없는 경로는 Q-005·027 해소 전 닫는다.
