# D13 · 제품 구독과 구매, 영수증, 기간 말 해지, 의견

2026-12-28 KST · [5-28](../../DETAILED_DESIGN_PLAN.md#unit-5-28) · **draft** · ProductSubscription 소유 · [API 01~08](../API-SPEC/SUBSCRIPTION_API.md) · [작성 근거](../../EXECUTION_PLAN.md#stage5-28-write) · [차단 조건](../../OPEN_QUESTIONS.md#stage5-28-open) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-28-review)

<a id="ownership"></a>
## 1. 원본과 소유권

현재 Prisma·서버에는 아래 여섯 모델이 없다. [공통 DB01~08](COMMON.md)과 [공통 C01~14](../API-SPEC/COMMON.md)를 적용한다. 이 단위의 W는 목 records와 scheduled의 업무 귀속을 보존하는 작업공간이다. 실계약자, 납세자, 결제수단 명의자, 실제 청구 계정, 기능별 사용권은 이 사실로 결정되지 않는다. W당 1개라는 전제와 다른 판매 정책이면 전환 전에 유일성·인가·공급자 매핑을 함께 재설계한다(Q-003·021). 담당자 전용 역할을 만들지 않는다.

| 신규 원본과 TABLE 설명 | 요구와 소비 | 양쪽 관계와 채택 이유 |
| --- | --- | --- |
| K · ProductSubscriptionCommand · 제품 이용 명령의 원 주체, 결합과 최초 결과 | SUB-001·003·004, 02~08과 01 result | W 안에서 M별 명령 N개. 새 명령마다 한 행. 현재 업무 상태만으로는 의도 취소 뒤의 201, 과금 불명, 의견 실패 후 고정값을 복원할 수 없다. 장부 키와 공유할 이유가 없다 |
| P · ProductPurchaseIntent · 결제 전 고정한 견적과 단일 외부 승인 시도 | SUB-001, 02~04·01 | W 1→P 0..N. 초안/외부 시도를 나누는 추가 행 대신 P당 실행 0..1로 제한한다. 반복 결제 없음 |
| S · ProductSubscription · 확인된 제품 이용 구독의 최초 기간 | SUB-001~003, 03·01·05·06 | P 1→S 0..1, S→P 정확히 1, W→S 0..1. S와 결제 시도 수명을 분리한다. 갱신/신규 기간을 쓰는 경로 없음 |
| R · ProductSubscriptionReceipt · 최초 제품 구매의 표시 영수증 | SUB-001·002, 03·01 | 이 경로 S↔R 정확히 1:1. 배열은 FE 목록 호환용이다. 별도 ID로 동일 영수증 확인, 당시 금액·기간은 S를 거쳐 불변 P에서 읽는다 |
| C · ProductCancellationIntent · 해지 확인 대상과 확정한 기간 말 예약 | SUB-003·004, 05~08·01 | S 1→준비 N, 예약 0..1. 성공 행에만 별도 cancellationId를 부여한다. 준비와 예약을 따로 복사할 때 생기는 이중 상태 제거 |
| F · ProductCancellationFeedback · 예약에 독립 제출한 선택 의견 | SUB-004, 08·01 | 확정 C 1→F 0..1, F당 정확히 한 예약. 단순 완료 표지만으로 제출 내용을 보관할 수 없어 별도 보호한다 |

- [Auth](AUTH.md) 본인 User·자격·기기·세션 → [Workspace](WORKSPACE_TEAM.md#access) W, 현재 WorkspaceMember M, 사람 Actor A가 실행 주체다. Owner 교체나 작성자 탈퇴가 W의 구독·영수증·예약을 삭제하지 않는다. 현재 다른 Owner는 허용된 W 결과를 읽고 자기 의도로 해지하거나 아직 없는 의견을 제출할 수 있다. 타인의 미확정 의도·원 명령·사유·의견 원문을 인수하지 않는다.
- [프로필](USER_SETTINGS.md) 이름은 독립 초기 표시다. 회사 통화·카드 수납 설정·청구서 kind=subscription·[InvoiceReceipt](INVOICE.md)·장부·[결제 연결](PAYMENT_CONNECTION.md)·알림 선호와 FK나 공통 결제키가 없다. 결제 성공을 고객 입금·장부 비용으로 복제하지 않는다. R은 제품의 읽기 전용 표시 자료다. 파일·PDF·세금계산서·다운로드·AssetLink가 없다. generic Record, 제거된 상품/Deal·브라우저 푸시 구독은 소유권·금액·승인 증거를 보장하지 않는다.
- 재사용은 W/M/A와 현행 인증·거래 문맥, 선행 제안의 최신 권한과 필수 이력 경계까지다. 별도 가격 CMS·기능별 권리·세대 교체 장부·갱신 worker는 도입하지 않는다. 활성 표시는 S와 기간, 예약은 C에서 파생한다. 실제 사용권 부여가 독립 저장을 요구하면 03 확정에 같은 T로 참여하거나 검증된 인계/미완료 계약을 정할 때까지 개통을 막는다.

<a id="dictionary"></a>
## 2. 물리 사전과 참조

표의 영문 모델·열 이름을 각각 Prisma와 PostgreSQL 인용 식별자로 같이 쓴다. 아래 설명은 열별 COMMENT 문구다. 각 공통 열도 해당 표마다 전개한다. `I`=String @db.Uuid / uuid, `T`=DateTime @db.Timestamptz(3) / timestamptz(3), `D`=DateTime @db.Date / date, `H`=Bytes / bytea 길이 32, `N`=Int / integer, `B`=BigInt / bigint, `Vn`=String @db.VarChar(n) / varchar(n), `L`=String @db.Text / text. ?만 nullable, 미생성·미결 또는 명시된 파기 시 NULL. 전부 암묵 기본값 없음. UUID는 서버가 INSERT 전 발급하는 난수 v4, 시각은 DB 현재 시각을 ms로 맞춰 같은 사건에 재사용한다. 모든 enum은 Prisma와 동명 PG enum으로 값·뜻은 아래에 한정한다. DB 사건은 date_trunc('milliseconds',clock_timestamp())로 잘라 판정한다. 형변환의 반올림으로 다음 날로 밀지 않는다. 외부 정밀도·시차로 선후나 마감 안쪽을 증명할 수 없으면 HOLD다.

| 공통 열 | 형식 | 출처와 COLUMN 설명 |
| --- | --- | --- |
| id | I PK | 각 원본의 서버 식별자. K만 내부용, P=purchaseId, S=subscriptionId, R=receiptId, C=cancellationIntentId, F=feedbackId |
| workspaceId | I | 현재 소속으로 검증한 제품 이용 공간 W. 모든 표에 필수, Workspace.id 참조 |
| K.membershipId, K.actorId | 각 I | 원 요청 소속 M과 당시 사람 A. 각각 (id,workspaceId)로 WorkspaceMember·Actor를 참조. 행위자 표시는 생성/확정 K에서 파생 |

전 표에 비부분 UNIQUE(id,workspaceId). 이하 ID FK는 모두 (해당 열,workspaceId)→부모(id,workspaceId)이며 명시한 대체 키만 예외다. FK 전부 ON UPDATE/DELETE RESTRICT, 실제 부모 선삽입, MATCH SIMPLE. 선택 ID가 NULL인 때만 관계가 없다. 두 FK만으로 동일인이 보장되지 않아 잠근 A.type=WORKSPACE_MEMBER, A.workspaceMemberId=M.id, M.userId=인증 User.id, W 일치, 해당 사람 정확히 한 행을 검사한다. [5-4](WORKSPACE_TEAM.md)의 사람 부분 유일·재귀속 금지·회수 후 새 M이 선행된다. 과거 검사는 당시 주체 결합을 검증하며 현재 활성 여부를 과거 사실에 소급하지 않는다. 현행 Prisma의 두 부모 모두 비부분 @@unique([id,workspaceId])가 있지만 M/A의 CASCADE와 사람 중복 가능성은 별도로 해소해야 한다.

### K · 원 명령

| 열 | 형식 | COLUMN 설명 |
| --- | --- | --- |
| intentHash | H | W·M 안의 전체 작업 공용 제출 키 식별값. UNIQUE(workspaceId,membershipId,intentHash) |
| operation | ProductSubscriptionOperation | QUOTE 견적, BUY 승인 요청, DROP_PURCHASE 미확정 구매 취소, PREPARE 해지 준비, SCHEDULE 예약, DROP_CANCEL 미확정 해지 취소, FEEDBACK 의견 |
| state | ProductCommandState | BOUND 의견 결합, PENDING 승인 대기, APPLIED 성공, CLOSED 미적용 종결, RETIRED 결과 제공 종료 |
| bindingVersion, keyVersion | 각 N | 입력 직렬화 규격(최초 1)과 용도별 검증 키 묶음의 양수 버전 |
| bindingHash, executionHash | 각 H? | 정규 명령 비교값, 원 로그인·소속 실행 자격 비교값. RETIRED만 둘 다 NULL |
| sessionId, loginVersion, membershipRevision | I?, N?, N? | BUY의 후속 대사와 FEEDBACK 재개·마감에 필요한 원 내부 세션 ID 및 당시 로그인 세대·소속 판 사본. PENDING/BOUND에만 세 값 모두 필수, 두 수는 0..2147483647. 종결 시 셋 모두 제거 |
| feedbackTargetId | I? | FEEDBACK만 필수. C의 (cancellationId,workspaceId) 대체 키 참조. 최초 요청과 같은 예약을 보호 |
| boundAt, executeUntil | 각 T | 원 접수, 신규 실행의 배타적 마감. 기한이 지난 외부 결과의 관찰은 계속 허용 |
| finishedAt, replayUntil, retiredAt | 각 T? | 최초 종결, 종결 응답 재생의 배타적 마감, 실제 비교값 폐기 시각. 미종결이면 모두 NULL |
| closure | ProductCommandClosure? | 미적용만 DECLINED 최종 거절, UNUSED 불가역 미실행, EXPIRED 의견 기한, CONFLICT 의견 선점·원 자격 영구 상실 |

### P · 한 견적과 한 승인 기회

| 열 | 형식 | COLUMN 설명 |
| --- | --- | --- |
| quoteCommandId, buyCommandId, dropCommandId | I, I?, I? | 각각 02 접수, 03 실행 허가, 04 폐기 K FK. 각 열 독립 UNIQUE |
| priorDeclines | B | 견적 당시 같은 W에서 이미 DECLINED로 종결된 승인 시도 수. 0 이상, 02가 배타 보호 아래 산출해 고정한다. 클라이언트 입력·표시값 없음 |
| plan, cycle | ProductPlan, ProductCycle | STARTER 현재 유일 상품, MONTHLY 월간 또는 YEARLY 연간 |
| priceVersion, currency | V64, V3 | 서버 승인 가격판(비어 있지 않은 ASCII 영숫자·점·밑줄·하이픈), USD 고정 후보 |
| totalMinor, monthlyEquivalentMinor | 각 B | 이번 기간 확정 예정액과 비교용 월 환산액, 각각 USD cent 양수 |
| periodStart, periodEnd | 각 D | 견적에서 제시한 UTC 시작일과 다음 기간 경계일 |
| quotedAt, expiresAt | 각 T | 견적 기준과 가격·당일·유효기간 중 가장 이른 실행 마감 |
| state | ProductPurchaseState | READY 미승인 견적, ABORTED 사용자 취소, EXPIRED 미사용 만료, CONFIRMING 외부 실행 허가, HOLD 대사 필요, DECLINED 무효과 최종 종결, APPLIED 구독 확정 |
| merchantScope | V128 | 서버가 정한 환경·제공자·가맹 계약을 유일하게 가리키는 불변 내부 별칭. 영숫자 및 ._- 1~128, 재배정 금지 |
| methodBinding | H? | 공급자가 보장한 주문 전용 비밀이 아닌 고정 결합 ID의 전용 비교값. 카드·proof·token의 지문 금지 |
| claimedAt, resolvedAt | 각 T? | 단일 외부 실행 허가, 견적/시도 종결 사건 |
| transactionRef, approvedAt | V160?, T? | 검증한 비밀 아닌 외부 거래 ID와 실제 승인 instant. APPLIED에 필수. HOLD에서도 동일 주문의 유효한 최종 승인을 입증한 경우 두 열을 함께 한 번만 고정한다. 불완전·모순 관찰은 보호된 대사 근거에 격리 |

merchantScope와 P.id가 발급부터 외부 주문을 고정한다. 주문 ID·공급자 중복 키는 같은 P의 서버 고유 참조에서 고정 파생한다. 외부에서 비밀 없이 보관·조회 가능한 식별자와 불변 매핑을 보장해야 한다. transactionRef는 1~160 ASCII 영숫자 및 ._-로 정확 일치하는 계약만 허용하는 후보로, 잘라 맞추지 않는다. 부분 UNIQUE(merchantScope,transactionRef) WHERE transactionRef IS NOT NULL. 같은 승인으로 다른 구독을 만들 수 없다. test/live·가맹 계정 전환 시 기존 주문을 새 계정에 이관하지 않는다. 같은 외부 거래 식별 공간에 별칭을 중복 발급하지 않는다. 키 회전은 scope 교체 사유가 아니다. 공급자의 거래 ID 대소문자·재사용 규칙과 DB의 결정적 정확 비교를 일치시킬 수 있어야 한다.

### S · R · C · F

| 열 | 형식 | COLUMN 설명 |
| --- | --- | --- |
| S.purchaseId | I | 확정 견적 P FK UNIQUE. S.workspaceId도 UNIQUE. 현재 지원하는 첫 구독 하나 |
| S.createdAt | T | 제품 구독의 내부 확정 시각. 불변 P가 곧 가격·기간 원본 |
| R.subscriptionId, R.createdAt | I, T | S FK UNIQUE, 같은 확정 시각. 제품 영수증 ID는 R.id, 상태 recorded는 R 존재로 결정 |
| C.subscriptionId | I | 준비 당시 불변 S FK. S→P의 고정 견적과 함께 읽는 snapshot |
| C.prepareCommandId, scheduleCommandId, dropCommandId | I, I?, I? | 05 준비, 06 예약, 07 취소 K FK, 각각 UNIQUE |
| C.reason | ProductCancellationReason | MISSING_FEATURES 기능 부족, NO_WORK 일감 없음, HARD_TO_USE 이용 어려움, FORGOT_TRIAL 체험 취소 누락, TOO_EXPENSIVE 비용, INACTIVE_BUSINESS 사업 중단 |
| C.snapshotHash | H | 준비 당시 S·P 고정값을 명시 순서로 직렬화한 일치 검사값. 보관 원본은 부모 행 |
| C.preparedAt, expiresAt | 각 T | 확인 대상 고정 시각, 확인 마감. 구독 기간 경계 이하 |
| C.state | ProductCancellationState | READY 준비, ABORTED 준비 취소, EXPIRED 미확정 만료, SCHEDULED 예약 확정 |
| C.cancellationId | I? | 확정 시 서버가 새로 발급한 예약 ID. UNIQUE와 비부분 UNIQUE(cancellationId,workspaceId) |
| C.resolvedAt | T? | 확정·취소·만료 사건. 예약이면 requestedAt. effectiveAt은 고정 P.periodEnd에서 파생 |
| F.cancellationId | I | 확정 C의 (cancellationId,workspaceId) FK, UNIQUE. 한 예약의 한 답변 |
| F.commandId | I | 08 성공 K FK UNIQUE. K.feedbackTargetId와 같은 예약 |
| F.answer, F.erasedAt | L?, T? | trim된 답변과 원문 실제 제거 시각. 최초에는 답변만, 승인된 파기 뒤에는 시각만 존재 |
| F.createdAt | T | 의견 독립 확정 시각. 예약 시각 이후 또는 같은 ms |

같은 이름은 각 표 안의 필드다. C는 WHERE state='SCHEDULED'인 subscriptionId 부분 UNIQUE. P는 WHERE state IN ('CONFIRMING','HOLD','APPLIED')인 workspaceId 부분 UNIQUE. 부분 유일을 FK 대상으로 쓰지 않는다. 여러 준비는 가능하나 선점된 한 P 또는 확정 C만 효과를 낸다. P의 가격·기간, S·R, C의 대상·사유·snapshot은 불변이다. 별도 가변 구독 revision을 추가하지 않는다. 이후 상품 변경을 허용하려면 기존 원본의 불변 참조를 보존하고 변경 판본을 별도 설계해야 한다.

<a id="transition"></a>
## 3. 금액·기간과 상태 전이

1. `planId=starter`만 매핑한다. 월 2500×12=30000, 연 25200=2100×12, 연 차이 4800 cent다. FE 고정 가격판 g79-starter-catalog2146과 공개 가격판은 관찰 표본이다. DB CHECK는 USD, 두 금액 1..9007199254740991, 월 총액=월 표시액, 연 총액=12×월 표시액을 numeric 승격 후 비교한다. BigInt→정수 정확성 검사 후 JSON 안전 정수, 합계·월 환산을 float나 문자열 표시에서 역산하지 않는다. 연 불가분 금액·새 통화·세금·할인이 필요한 가격판은 반올림/최종 결제액 계약 전 차단한다. 목 표본 금액 자체는 DB 상수가 아니다. 목 subscriptionMoney의 Number 나눗셈은 큰 값의 cent를 잃을 수 있다. 9007199254740990과 9007199254740991 cent는 각각 .90과 .91로 끝나지만 100으로 나눈 binary64 값이 서로 같다. 어느 한쪽은 표시가 어긋난다. live는 검증한 정수→BigInt의 100 몫·두 자리 나머지와 Intl 정수부·통화 표시 패턴을 사용한다.
2. 시간은 유한·범위 검증한 UTC 사건과 달력일로 구분한다. 최초 견적은 quotedAt의 UTC 일자를 시작으로 다음 달 또는 12개월 뒤 1일을 구해 원 일자와 목적 월 말일의 작은 값으로 끝을 정한다. date를 locale instant로 재해석하거나 30일/365일을 더하지 않는다. CHECK periodStart=UTC 일자, periodEnd=위 계산값, start<end, quotedAt<expiresAt≤다음 UTC 자정. 서버 유효창·가격판 종료·이 자정 중 최소, 허용 시간이 없으면 생성하지 않는다. 승인 전에도 견적 전체와 현재 가격판·판매 가능 상태·주문 조건을 대조하고 변경 시 재동의한다. 가격판 값이 바뀌었다가 같아져도 판 ID 재사용 금지.
3. 표본 시계 2024-02-08T12:00Z → 월 03-08, 연 2025-02-08. 2024-01-31→02-29, 2025-01-31→02-28, 2024-02-29 연→2025-02-28, 2026-12-31 월→2027-01-31. 예를 들어 KST 03-01 08:59:59.999는 UTC 02-29 끝(2024), 09:00은 03-01 시작이다. 가격·해지 경계는 서버 시계가 판정한다. draft에서는 S 생성이 확인된 뒤 그 기간의 승인 시점부터 periodEnd 00:00Z **미만**을 현재 기간으로 표시한다. 종료 1ms 전까지 예약해도 유효 표시는 유지, 정확히 경계부터 05/06 거절·기간 경과 표시다. 날짜 표본은 실제 시각 단위 이용·종료 정책을 증명하지 않는다. Q-021 확정 전 갱신·실제 만료·철회·사용권 회수·재판매를 하지 않는다. 08은 확정 예약에 대한 의견이므로 기간 경과만으로 거절하지 않는다.
4. P 승인 성공은 claimedAt≤approvedAt<expiresAt, 같은 견적일·금액·통화·주문과 검증된 시계가 조건이다. 승인 뒤 로컬 저장이 늦어져도 그 날짜로 기간을 새로 밀지 않는다. 자정 뒤 도착한 전일 유효 승인과 자정 **후 승인**을 구분한다. 후자·시계 불일치·이미 기간이 지난 미반영 승인은 HOLD와 보호된 정산 대조 대상이다. 자동 무효화하지 않는다. 허가 후 송신 직전 판 교체가 보이면 송신하지 않고 5절의 미청구 증거를 확보한다. 이미 송신한 뒤 판이 바뀌면 승인 당시 유효하게 수락된 원 가격을 기준으로 대조한다. 공급자가 원 견적 존중을 보장하지 못하거나 효력 경계가 불분명하면 HOLD로 둔다. 신규 판 금액으로 소급 저장하거나 차액을 추가 청구하지 않는다.

| 현재 → 다음 | 주체·작업·시간 조건 | 이번 T에서 함께 바뀌는 값 | 실패·중복 |
| --- | --- | --- | --- |
| 없음 → P.READY | 현재 O의 02, S·진행 승인 없음 | 견적, QUOTE 성공 K, 이력 | T 실패는 전부 없음. 가격 변경 후에도 성공 재생은 당시 견적만 |
| READY → ABORTED / EXPIRED | 같은 원 주체 04 또는 미사용 마감. 전자는 마감 전, 후자는 이후 | resolvedAt, 전자만 dropCommandId·성공 K, 이력 | 선행 03·다른 취소면 409. 만료를 결제 실패로 해석하지 않음 |
| READY → CONFIRMING | 원 세대 O의 03, 가격·기한·외부 무과금 결합·priorDeclines 일치·S 부재·점유 재검사 | BUY PENDING K와 buyCommandId·methodBinding·claimedAt, 실행 허가 이력 | commit 확증 전 호출 금지. 패자는 공급자 호출 0회 |
| CONFIRMING → HOLD | 외부 불명, 지역 장애, 자격/근거 불일치 | 대사 필요 표지와 이력. 유효 승인 두 열은 확인한 경우 함께 기록한다. 이후 HOLD→HOLD는 미기록 쌍 최초 보충과 이력만 허용한다. K 계속 PENDING | 기록 자체 실패 시 CONFIRMING도 동일하게 동결 |
| CONFIRMING/HOLD → APPLIED | 원 실행 또는 대사자의 검증된 최종 승인, 5절 전제 | 거래 참조·승인 시각·resolvedAt, S·R, K 성공, 필수 이력 | 하나라도 실패하면 전부 rollback, 승인 선점과 외부 효과는 남음 |
| CONFIRMING/HOLD → DECLINED | 검증된 승인 기록·상충 관찰이 없고 주문이 불가역 최종 거절 또는 영구 미사용임을 검증 | resolvedAt, K CLOSED와 closure, 이력 | 조회 실패·단순 미발견·타임아웃만으로 전이 금지 |
| 없음 → C.READY | O의 05, S와 R 유효, 미예약 현재 기간 | 현재 S·P 고정 참조, snapshotHash·이유·기한, PREPARE 성공 K와 이력 | 미확정 C는 S와 기능에 영향 없음 |
| READY → SCHEDULED | 원 세대 O의 06, 확인 true, 마감 전, 같은 snapshot·현재 S, 예약 없음 | scheduleCommandId·cancellationId·resolvedAt, 성공 K·이력 | 기간·대상·가격 snapshot 불일치 또는 선예약이면 409. S·R 변경 없음 |
| READY → ABORTED / EXPIRED | 해당 O 07 또는 기한 경과 마감 | resolvedAt, 전자만 dropCommandId·성공 K, 이력 | 이미 예약이면 취소 금지. 만료 전이라도 선예약이 있으면 이 준비로 06 불가 |
| 예약·F 없음 → K.BOUND → F 한 건 | O의 08, 유효 답변 접수 후 같은 실행 자격·대상·기한 | T1은 K와 접수 이력, T2는 F·K 성공·이력 | T2 실패 시 고정 K만 남는다. 예약은 어느 실패에서도 유지 |
| BOUND → CLOSED | 기한 도달·다른 답변 선확정·원 세대 영구 실효를 잠금 후 입증 | 종료 사유·시각과 이력 | 일시 오류로 닫지 않는다. 같은 키 재개 금지 |
| APPLIED/CLOSED → RETIRED | 보존 담당, 재생 기한 이후 | 비교 지문 제거, 종결 표지·최소 근거와 파기 이력 | 진행 중·대사 보류는 제외. 기한 후 GET은 410, 상태를 쓰지 않음 |

P/C 미사용 마감은 다음 관련 변경 또는 승인된 정리 경로에서 해당 행만 조건부 갱신한다. 마감 작업 미실행이어도 모든 읽기·쓰기에서 기한을 계산한다. 04/07은 원 M·A의 현재 O로 아직 허용된 미실행 대상만 폐기하며 원 로그인 재현을 요구하지 않는다. 03·06 실행 재개와 구분한다. 06은 OneHand 내부 예약이 효력을 갖고 별도 외부 정기결제 지시가 없는 경우의 T다. 외부 갱신 해지가 필요하면 06을 열지 않는다. 공급자 쪽 중단·대사와 그 사이 사용자 결과가 정해지기 전 로컬 예약을 실제 결제 중단으로 안내할 수 없다.

<a id="atomic"></a>
## 4. 명령과 무결성

- UUID v4 키 16바이트 앞에 ASCII PRODUCT-INTENT와 00 한 바이트를 붙인 SHA-256이 intentHash다. 저장한 H는 비교할 때만 hex로 표기한다. 규격 1은 UTF-8 길이(4바이트 unsigned big-endian)와 값 바이트의 순차 연결이다. 태그와 enum은 정해진 ASCII, UUID·hex는 소문자, 정수는 정규 십진, true는 ASCII true, 일자는 YYYY-MM-DD, 사건은 UTC 밀리초 ISO Z, 답은 ECMAScript trim 후 UTF-8로 추가 정규화 없이 넣는다. HMAC-SHA-256 서버 전용 키를 결합/자격/비결제 식별자 용도별로 분리한다. intentHash는 비밀이 아닌 고엔트로피 제출 식별 전용이다. K 복원과 키 교체를 위해 규격과 용도별 구 키를 마지막 미결·비교 기한까지 보존하고 만료된 DB 값만으로 키를 재구성하지 않는다.
- bindingHash 순서는 PRODUCT-BIND, 규격, W,M,A,intentHash,operation, [02 plan·cycle / 03 P.id·confirmed / 04 P.id / 05 S.id·reason / 06 C.id·confirmed / 07 C.id / 08 cancellationId·answer]이다. 03의 proof는 자격 검증으로만 소모한다. executionHash는 PRODUCT-EXEC, 규격, W,M,A,User.id,M.revision,sessionId,loginVersion이다. K의 위 세션 사본에는 live 세션 FK를 두지 않는다. 회전·정리 뒤에도 원 의미를 보존하고 세션의 다른 세대로 연결하지 않는다. 원 User는 재귀속 불가 M에서 얻는다. 원 실행 확인은 사본·현재 자격·지문을 함께 검증한다. 03/06 시작 전에는 각각 QUOTE/PREPARE의 executionHash와 현재 문맥을 그 K의 규격·키로 대조한다. 같은 로그인 정상 refresh는 유지, 재로그인·회수·재가입·역할 회수 후 복구는 실행 승계 금지. C.snapshotHash는 같은 길이 규격의 SHA-256(SUB-SNAPSHOT,1,W,S.id,S.createdAt,P.id,plan,cycle,priceVersion,currency,totalMinor,monthlyEquivalentMinor,periodStart,periodEnd)이다. snapshot 자체는 불변 부모에서 완전 복원한다. 비밀키는 저장 함수·DB·로그에 전달하지 않는다.
- K는 현재 인가→기존 키 귀속·작업·결합 확인→기존 결과→새 실행 조건 순으로 검사한다. 키 규격·구 키가 유실되면 지문을 다시 생성해 덮지 않는다. 안전한 원 주체·결과가 입증될 때만 01 result로 읽고 실행은 중지한다. RETIRED 또는 재생 기한 도달은 같은 키에 대해 비교/재생/실행 없이 만료로 끝낸다. 실행 자격 검증에 필요한 부모 K는 P/C의 준비 기한보다 먼저 폐기할 수 없다. 부모 QUOTE/PREPARE의 replayUntil은 준비 마감 이상이다. 미종결 BUY의 대사에는 자체 K의 원 실행 사본과 P를 사용한다.
- 02·04·05·06·07은 이미 별도 효과 없는 준비 또는 고정 대상 단일 전이다. 한 T 안에서 성공 K와 실제 행을 쓴다. rollback한 키에는 결합이 없다. 03은 외부 효과 때문에 허가 T와 최종 T 분리, 08은 보정 가능한 자유문을 최초 유효 제출에 고정하고 저장 실패 뒤에도 유지하기 위해 T1/T2를 쓴다. 08 BOUND는 원문을 보관하지 않아 서버 단독 재개가 불가능하다. 다른 키로 별도 접수해도 F 유일성 때문에 먼저 확정한 하나만 남는다. 새 답변이 옛 답변을 자동 취소하지 않는다.
- 실행 창은 서버가 정한 양수 유효창이다. 02·05는 생성한 준비 마감, 03·04·06·07은 부모 마감과 동일, 08은 의견 실행 창이다. boundAt<executeUntil, 새 실행 허가·외부 효과 없는 성공은 해당 마감 전이다. BUY의 외부 결과 종결과 FEEDBACK의 미적용 마감은 기한 뒤에도 가능하다. EXPIRED는 기한 이상일 때만, 그 전 다른 F 선점·원 자격 영구 실효는 CONFLICT다. 이미 정해진 사유는 유지한다. finishedAt≥boundAt, replayUntil>finishedAt, retiredAt≥replayUntil. 기한은 비교 순간 포함 만료로 통일한다. 가격창·재생/보존 기간 실제 값은 Q-005·021·027이다.

| K 허용 조합 | 성공을 양방향 검사하는 원본과 원 결과 |
| --- | --- |
| QUOTE / DROP_PURCHASE | P.quoteCommandId 한 건 → 최초 201 견적 / P.dropCommandId 한 건 → 200 취소 |
| BUY | P.buyCommandId 한 건. PENDING이면 CONFIRMING/HOLD, APPLIED면 P.APPLIED·S·R과 200, CLOSED면 P.DECLINED와 DECLINED/UNUSED |
| PREPARE / SCHEDULE / DROP_CANCEL | C.prepareCommandId 한 건 → 준비 시점 201 / C.scheduleCommandId와 예약 한 건 → 200 / C.dropCommandId 한 건 → 204 |
| FEEDBACK | BOUND·CLOSED에는 자기 F 0건, APPLIED에는 F.commandId=K.id인 F 정확히 한 건 → 201. 동일 예약의 타 K 성공과 구분 |

1. 분기별 CHECK를 `IS TRUE`로 감싸 필수/금지 NULL을 양방향 강제한다. K의 BOUND·PENDING에는 종결 열과 closure가 없다. APPLIED는 finishedAt·replayUntil만, CLOSED는 두 시각과 해당 closure 필수, RETIRED는 그 종결 형태와 retiredAt 필수다. RETIRED에서도 closure NULL이면 성공, 그 외에는 기존 CLOSED 매핑을 그대로 유지한다. BUY·FEEDBACK 외에는 성공/성공 은퇴만 허용한다. 성공 K의 ID·성공 사실·원 대상과 명시한 기한은 불변이다. 결합값 제거는 RETIRED 전이에 한한다. 이전 작업을 다른 종류로 재사용하지 않는다. 허용 초기 K는 BUY=PENDING, FEEDBACK=BOUND, 나머지=APPLIED다. PENDING/BOUND→APPLIED 또는 CLOSED, APPLIED/CLOSED→RETIRED 이외 변경 금지. DECLINED·UNUSED는 BUY, EXPIRED·CONFLICT는 FEEDBACK만 가능하다. feedbackTargetId는 FEEDBACK 전 상태 필수, 다른 작업은 NULL이다. 진행 중 원 지문은 종결 뒤 재생 기한까지 보존하고 은퇴 때만 제거한다.
2. 모든 상태에 K의 실행 사본 세 열 조합도 검사한다. 미결 상태에서는 값 교체를 금지하고 종결과 함께 비운다. P의 quoteCommandId는 모든 상태 필수다. READY는 나머지 명령 및 시도·종결·승인 열 전부 NULL. ABORTED만 drop 필수, EXPIRED는 drop도 없음, 둘 다 resolvedAt만 있는 미승인이다. CONFIRMING/HOLD/DECLINED/APPLIED에만 buy·claimedAt·methodBinding 모두 필수, drop 없음. 뒤 두 상태에만 이 중 resolvedAt 필수, 승인 두 열은 둘 다 NULL 또는 둘 다 필수이며 후자는 APPLIED 전부와 검증된 승인 보류 HOLD만 허용한다. 양쪽 다 claimedAt≤approvedAt<expiresAt, 확인 시각은 승인 이후다. 승인 쌍을 지우거나 바꾸지 않는다. APPLIED에만 정확히 해당 P의 S·R이 존재한다. S.createdAt=R.createdAt=P.resolvedAt≥approvedAt. C는 READY 외에만 resolvedAt, SCHEDULED에만 schedule·예약 ID, ABORTED에만 drop을 요구한다. 준비/견적≤종결, 미사용 만료≥마감, 새 사용자 전이<마감이다. F는 erasedAt≥createdAt 또는 미파기이고 미파기 시 비공란·DB char_length 1..2000도 확인한다. UTF-16·trim은 API와 제한 함수에서 동일하게 검사한다. P.quotedAt=QUOTE.finishedAt, claimedAt=BUY.boundAt, 시도 종결 시 resolvedAt=BUY.finishedAt, 폐기 시 resolvedAt=DROP_PURCHASE.finishedAt. C는 S.createdAt≤preparedAt=PREPARE.finishedAt<expiresAt≤기간 종료, 예약 또는 폐기 시 resolvedAt=해당 K.finishedAt이다. F.createdAt=FEEDBACK.finishedAt≥C.resolvedAt. 각 K의 시각은 원 선점·결과와 같은 DB 사건 값을 쓴다. C.reason을 바꿀 수 없게 하고 05의 원 K 결합과 같은 값을 비교한다. S/R/F의 단독 삽입과 S/R 단독 전이, 과거 P/C를 다른 K에 연결하는 UPDATE는 금지한다.
3. K→참조 행과 각 참조 행→K의 operation·state·W·M·A·시각·대상 및 단일 연결을 양방향 검사한다. P와 C의 연계 K는 준비 K와 같은 M·A, 의견은 자체 O, S/R은 P의 성공 주체다. K가 다른 열에도 중복 연결되면 거절한다. 최초 K→P 또는 C, BUY 허가 K→P 갱신, 최종 S→R과 P·K 종결, 예약 K→C 갱신, 의견 K→F 순으로 같은 transaction에서 삽입·변경한다. K.feedbackTargetId는 이미 확정된 예약만 가리킨다. 순환 FK와 빈 부모 임시 삽입은 필요 없다. K.feedbackTargetId·F.cancellationId는 C의 예약 번호를 가리키며 C.id와 바꿀 수 없다. 이 두 FK는 같은 W와 비부분 대체 키를 확인한다.
4. 제한 함수가 대상 PK·기대 상태·미결합 열을 WHERE로 검사하고 INSERT/UPDATE RETURNING의 실제 ID·부모·원/다음 상태·금액·시각·귀속 집합을 요청별 기대 집합과 양방향 대조한다. 03 최종은 P·K 각 1 변경, S·R 각 1 생성, 06은 C 한 행과 성공 K 한 건, 08은 해당 K 1 변경과 F 1 생성이다. 각 전이마다 필수 업무·보안 이력의 실제 사건/대상/주체 집합까지 같아야 한다. 누락·추가·같은 수의 대체·중간 실패는 T 전체 rollback이다. 02는 K·P 각 1 삽입, 04는 K 1 삽입·P 1 변경, 05는 K·C 각 1 삽입, 07은 K 1 삽입·C 1 변경이다. 03 허가는 K 1 삽입·P 1 변경, 미과금 종결은 K·P 각 1 변경과 S/R 신규 0, 08 접수는 K만 1 삽입이다. 각 집합에 해당 사건의 필수 이력을 더한다. HOLD 진입·승인 쌍 보충은 P 한 건 변화, K는 PENDING 유지, S/R 생성 0건이다. 같은 최종 관찰의 중복은 전이 0건이며 다른 관찰 사건의 식별자는 원 업무 사건과 별도로 검사한다.
5. 모든 표 INSERT/UPDATE/DELETE의 지연 constraint trigger가 OLD와 NEW의 양쪽 부모·명령 집합 및 필수 이력의 최종 관계를 다시 검사한다. 즉시 trigger는 허용 초기 상태와 위 전이 외 역행·교체·덮어쓰기·삭제 및 불변 값 변경을 거절한다. 최종 행 검사만으로 같은 T의 실제 변경은 증명되지 않는다. 저장 함수 실행권, 실제 RETURNING 대조, 이력의 유일한 사건 키(작업 ID·전이·대상·업무/보안 종류), 제한된 쓰기 경로가 함께 필요하다. 이력은 기존 공통 책임에 operation·원/다음 상태·시각·내부 W/M/A와 대상 ID·시스템 조정 여부·비밀 없는 승인 판정 참조만 요구한다. 일반 로그나 ErrorReport로 대체할 수 없다. 물리 기반 부재 시 같은 T 이력 저장 경계를 갖추기 전 쓰기 불가. HMAC 계산·이전 규격 비교는 신뢰된 application port, 저장 함수는 승인된 문맥의 비교 결과와 고정 참조·기대 필드 및 실제 행 집합을 검사한다. 지연 검사에서 서버 비밀키나 외부 호출을 요구하지 않는다. 폐기 후에도 당시 사건의 비밀 없는 식별 관계를 확인한다. 원 사건은 승인 허가와 HOLD 진입, HOLD의 최초 승인 보충을 서로 다른 전이로 기록한다. 관찰은 별도 출처·주문·사건 식별자를 요구한다. 사건 식별자를 검증할 수 없는 알림을 업무 전이 근거로 쓰지 않는다.

<a id="settlement"></a>
## 5. 결제 효과의 경계와 복구

**연동 전제**. Q-021·027에서 판매 권한·청구 계정·가격/기간·가맹점·지역·실제 최종 성공 상태·검증 수단·공급자 주문별 중복 차단·지연 차단·정산 대사·책임자와 처리 기한을 승인하기 전 live 과금은 닫는다. 목의 verify/사람 확인은 이 절의 증거가 아니다.

1. 02가 발급한 P에만 귀속되는 무과금 검증을 공급자 격리 UI가 수행하는 조건부 방식이다. P.id를 아는 것만으로 결제수단 교체나 과금이 가능하면 사용할 수 없다. 서버가 신뢰 경계에서 주문·제공자·가맹 범위·결제 주체 자격·P 전용 고정 결합·가격판·통화·총액·기한과 용도를 조회/검증한다. proof는 최초 03의 휘발성 자격이다. 이 검증이 승인·금액 보류·주문 변경을 일으키면 이 순서를 적용할 수 없다. 별도 서명된 세션 발급·추가 인증 API가 필요하면 계약 자체를 다시 설계한다.
2. 03은 먼저 현재 권한과 기존 K/P를 읽는다. 새 실행 후보만 외부 무과금 검증을 T 밖에서 수행한다. 거절/일시 장애면 P READY 유지, 자격을 버리고 재검증한다. 청구 가능한 원 실행은 검증 결과를 들고 다시 잠근 뒤 3절의 **CONFIRMING commit이 확증된 그 호출 하나**에만 허용한다. 같은 키 요청, 확인 응답이 끊긴 호출, 서버 재시작, callback, 대사자는 효과를 발행할 권리를 다시 얻지 않는다. executionHash와 별개인 methodBinding은 공급자 비밀이나 결제수단 자체를 식별할 수 없는 해당 P 전용 참조의 HMAC(4절의 길이 규격으로 PRODUCT-METHOD·merchantScope·P.id·참조, BUY.keyVersion)이다. 다른 카드로 바꿔 승인할 수 없다.
3. 허가 확정 후 외부 호출 직전 다시 현재 P·자격·세대·가격·기한을 확인한다. 불일치 시 송신을 보류한다. 주문당 하나의 수신·불변 금액·확정 기한을 공급자도 강제해야 한다. HTTP/SDK 자동 재전송·리다이렉트·프록시 재시도 금지. DB 잠금과 외부 호출은 겹치지 않는다. 마지막 검사 후 정지된 프로세스의 지연 송신·회수 경합은 DB만으로 막지 못한다. 허가 시점의 위임이 유효한 범위와 외부의 기한·종결 후 거절 보장이 확정되지 않으면 개방하지 않는다. 외부 승인 명령 재시도 정책은 없음이다. 중계 모듈로 분리할 때도 자동 과금 outbox는 없다. 별도 인계가 필요해지면 outbox: 보류, 원 허가 우회·중복 실행 차단과 사용자 대기 안내가 확정되기 전 판매를 중지한다. 허가 commit ACK를 못 받으면 당사자도 송신권을 잃는다. 직후 새 연결에서 K=PENDING을 확인해도 마찬가지다. 시간 내 송신 여부를 모르는 중단·재시작은 모두 조회 전용이다.
4. 승인 응답은 정당한 발신·서버 자격으로 주문별 최종 상태를 재확인한다. 동일 주문 ID, 고정된 제공자 계정·환경·대상 P·결합, 실제 통화·정수 총액·유효 시각·거래 ID·종결성이 모두 맞아야 한다. 준비·인증 통과·접수·가승인만으로 APPLIED를 만들지 않는다. 거래 시각·정산 자료와 시차 기준이 불명확하면 HOLD다. 외부 완료 후 로컬 commit 실패/불명은 기존 S·R·K·P를 **먼저** 확인한다. 실패 응답 자체로 결제를 반복·환불하지 않는다.
5. 미해결 조회 기준은 CONFIRMING과 HOLD 전부다. 사용자 GET은 로컬 관찰만 한다. ProductSubscription의 제한된 대사 담당은 환경·가맹 범위·주문 참조로 공급자 상태/정산 자료를 **읽기만** 하고 관찰 시점·출처·판정·사건 중복 근거를 보호된 필수 이력으로 남긴다. worker에 신규 과금 처리권을 주거나 전달 대기열에 proof를 넣지 않는다. 권한·자격·기간이 그대로 유효하고 확정 증거가 맞을 때만 원 허가로 로컬 T를 마친다. 회수·재로그인으로 원 실행 자격을 증명할 수 없거나 기간/사용권 조건이 달라지면 승인 사실을 격리 보존하고 정산 책임자에게 인계한다. 이때 이미 받은 돈을 무시하거나 새 Owner에게 대신 재승인을 요구하지 않는다. 실이용 부여·보상·불일치 해소는 승인된 절차가 있어야 한다. 이미 복구 불가능한 원 세대라도 외부 결과의 관찰·격리와 불가역 미과금 증거에 따른 CLOSED 기록은 제한 대사 역할로 가능하다. 회수된 사용자의 요청을 대신 실행할 수 없다. 원 세대 검사는 현재 User 활성과 자격 무효화 기준·M 판·A 유일성·기기·원 세션의 현재 loginVersion을 포함한다. 정상 refresh와 달리 정지 후 해제만으로 폐기한 원 세대가 다시 살아나지 않아야 한다.
6. 호출 직전 장애, 미발견, 네트워크 종료, 비종결 거절, 조회 보존 종료는 미실행 증거가 아니다. 선행 호출이 **나중에도 성공할 수 없음**을 보장하는 주문 폐쇄/만료와 미청구 최종 증거가 모두 있어야 UNUSED, 불가역 결제 거절은 DECLINED로 닫는다. 새 의도는 그 뒤에만 허용한다. 조회 불가·자료 상충·자격 정지 시 재확인 주기/상한과 담당자 이관, 외부 증거 보존 기간 내 대사, 주문별 누락·중복·총액 차이 해소가 Q-027 전환 조건이다. 끝내 확인할 수 없는 기존 주문은 위험 범위의 신규 결제 동결을 유지한다.
7. callback HTTP는 추가하지 않았다. 향후 필요하면 허용 채널·원본 서명/시각·수신 대상·재생 방어·사건 ID를 검증한 별도 경계가 선행되어야 한다. 인증된 알림도 재조회 단서로만 사용한다. (merchantScope,eventId) 중복은 한 번만 기록, 동일 ID 다른 내용은 격리, 여러 이벤트의 같은 주문은 P 잠금 후 같은 최종 근거에 한해 무변경. 늦은 pending/거절은 성공을 되돌리지 않는다. 최종 상태 간 모순은 별도 사고로 동결한다. 사용자 redirect·브라우저 success·실패 문구는 증거가 아니다. 사업자 조회 자격과 불변 결합을 P로 복원할 수 없는 경우에는 시작 자체를 막는다.

<a id="locking"></a>
## 6. transaction과 경합

ProductSubscription application → TransactionManager → 같은 TransactionContext를 Auth·Workspace 및 자체 저장·필수 이력 port 끝까지 전달한다. infrastructure만 client로 해석한다. [5-4 전역 순서](WORKSPACE_TEAM.md#atomic)를 적용한다.

1. 변경·종결·재생·정리는 짧은 READ COMMITTED다. 무잠금으로 계획한 `["PRODUCT-KEY",W,M,intentHashHex]`(각 관련 명령), `["PRODUCT-PURCHASE",W]`(02~04 및 대사·P 정리), `["PRODUCT-CANCEL",W,S]`(05~08 및 C·F 정리)를 먼저 잡는다. 문자열만의 공백 없는 UTF-8 JSON 배열, 소문자 UUID, SHA-256 앞 8바이트 signed big-endian 실제 bigint를 중복 제거·오름차순 transaction advisory lock으로 잡는다. 변경 배타, 읽기 보호 shared, 충돌 시 처음부터 강한 모드. 키 해시 충돌은 대기를 더할 뿐 PK·원본 검사를 대체하지 않는다. 잠금 획득 SQL과 이후 상태 읽기를 분리한다.
2. User·자격 → W → M·A → P → S → R → C → F → AuthDevice·AuthSession → K → 필수 이력 순이다. 종류 안에서 UUID byte 순, 기존 검증 행 FOR SHARE, 변경 대상만 처음부터 FOR UPDATE. 05/06은 과거 P의 불변 가격으로 기간을 검사한다. 02 발행과 03 허가의 가격판 검사는 아래 8절의 고정된 판매 범위를 공유 보호한다. 외부 실시간 가격 재조회만 가능한 경우 이 방식의 승인을 열지 않는다. 사전 확인한 원 K·대상·잠금 집합이 달라지면 rollback 후 전체를 다시 계획한다. K가 새로 보이면 새 작업으로 진행하지 않는다. 부재는 위 업무 키와 UNIQUE로 보호한다. 05~08은 불변 P·S·R을 공유로만 읽고 Project·고객·청구·장부·파일에는 잠금을 잡지 않는다. 다른 W의 일반 작업은 같은 가격 읽기끼리도 병행한다. 가격 교체 참여를 보장하지 못하면 판매를 차단한다.
3. 모든 기존 부모 FK 검사에 필요한 잠금과 지연 검사에서 읽을 집합을 미리 포함한다. 새 K와 업무 행은 자체 INSERT가 보호한다. 지연 trigger 안에서 뒤늦게 역순 잠금이나 타 모듈 호출을 하지 않는다. 실제 삽입 후 제약을 해당 T 안에서 즉시 평가하고 최종 새 SQL에서 권한·세대·대상·상태·기한을 DB clock_timestamp() 기준으로 재검사한 뒤 곧바로 commit한다. 최종 검사와 물리 commit 사이 시계 진행은 없앨 수 없으므로 허가 판정 시각을 기록하고 외부 기한은 별도로 강제한다. lock timeout < transaction timeout < 요청 예산. 설정·풀·대사 조회 한도는 Q-026. deadlock/timeout은 확실한 rollback과 동일 입력·권한·남은 시간 확인 후 외부 효과 없는 T만 최대 1회 재계획, 나머지 불명은 결과 확인이다. 시간 전제는 해당 전이에만 적용한다. 신규 03 허가·06 예약은 현재 기한 안이어야 한다. 03의 늦은 로컬 종결은 검증된 외부 승인 시각과 현재 기간·원 실행 근거로 판단한다. 미청구 증거 수습·마감·은퇴에는 각자 종결 조건을 적용한다.
4. 01 current는 RR READ ONLY에서 동일 W의 인가와 P/S/R/C/F 존재·기간·자기 미결을 한 관찰로 묶는다. 이후 별도 RC에서 필요한 공유 잠금과 새 SQL로 계정·W/M/A·세션·권한·W의 S/P·결제 차단 여부·R·예약·의견 존재·자기 미결 집합·시계 경계를 한 시점에 대조한다. 신규 행 부재를 보호하려면 1의 업무 키를 함께 쓰고 최초 S가 달라지면 재계획한다. 결과/제공 대상의 ID와 상태 전체를 비교하고 변경 시 한 번 다시 구성, 계속 바뀌면 409, 권한 상실은 응답 폐기, 모순은 503이다. 01 result는 K·연계 부모와 원 제출 주체를 짧은 RC 공유 잠금으로 다시 읽고 재생 마감을 반환 직전에 검사한다. 마지막 검사 뒤 전송 중 변경은 다음 재인가에서 반영한다. 조회는 DB 업무 행을 쓰지 않는다. current는 K 키별 결과와 미사용 준비 목록을 읽지 않으므로 W 구매 키와 존재하는 S의 해지 키만 공유 보호한다. result의 첫 탐색에서 원 대상 또는 S가 없었다가 잠금 후 생기면 같은 원칙으로 재계획한다.
5. 서로 다른 P의 03 두 건은 W 단일 승인 키 후 새 SQL과 부분 UNIQUE로 한 건만 허가된다. 04 선확정이면 늦은 03은 409, 03 선허가 뒤 04는 409이고 외부 결제를 취소하지 않는다. 05가 S 확정 전에 읽으면 거절, 후에는 같은 S의 전 기간과 R을 읽는다. 두 06 또는 06/07은 S 키와 C 조건부 변경으로 선확정만 유효하다. 08 두 건은 한 F만 확정되고 06 rollback이면 FK 대상이 없다. 마감과 실행, 은퇴와 결과 조회는 같은 키 집합에서 직렬화한다. 정지·로그아웃·역할 회수 선행이면 새 실행을 거절하고 선확정된 업무를 삭제하지 않는다. 승인 후 권한 상실은 5절에 따른다.

<a id="storage"></a>
## 7. 권한·비용·이행과 보존

- 실제 DB owner와 분리한 NOLOGIN 함수 소유자에게 필요한 표·열만 부여한다. app role과 대사 role은 서로 분리한다. 공개 schema 생성·함수 PUBLIC 실행·테이블 직접 쓰기·TRUNCATE·시퀀스·역할 전환·trigger 우회·상위 role 상속·복제/DDL 권한을 차단한다. SECURITY DEFINER는 신뢰 schema/pg_catalog의 고정 search_path, pg_temp 마지막, 객체 완전 수식·정적 매개변수와 요청 문맥 검증을 사용한다. app은 명령별 함수와 마스킹된 읽기만, 대사는 기존 허가 결과 반영만 가능하다. DB는 외부 증명의 진위를 독자 검증하지 못한다. 신뢰 adapter·비밀 관리·최소 role과 실제 권한 부정 시험이 전환 조건이다.
- W별 S, S별 R·예약, 예약별 F, K 범위 및 작업별 연결 UNIQUE가 01과 역검사를 처리한다. P(workspaceId,expiresAt,id)·C(workspaceId,subscriptionId,expiresAt,id)는 READY만, P(claimedAt,id)는 CONFIRMING/HOLD만, K(workspaceId,membershipId,state,boundAt,id)는 진행 확인, K(executeUntil,id) BOUND와 K(replayUntil,id) 미은퇴 종결은 정리용 후보. C(subscriptionId,workspaceId)와 K(feedbackTargetId,workspaceId) 및 소속/Actor 역참조는 FK 검사량과 기존 선두 중복을 측정해 추가한다. 비용은 명령당 K의 삽입과 종결·은퇴 인덱스 변경, P/C 상태별 부분 인덱스 진출입, 이력·WAL이다. 활성 조건에 now()를 넣지 않는다.
- 예시로 1만 W가 각 견적 3·실제 허가 1·예약 준비 2·예약 1·의견 1, 별도 폐기 0이면 P 3만, S/R 각 1만, C 2만, F 1만, K 8만이다. K당 순수 지문 96바이트면 은퇴 전 약 7.68MB, 의견 2000 UTF-16 단위당 UTF-8 최악 6000바이트로 1만 건 약 60MB 이하다. 튜플·색인·이력·암호화·복제·백업 별도. current는 W별 고정 관계와 미결 존재 검사라 전체 이력·답변 대량 정렬이 필요 없다. 동시 20개 current는 최대 40개 순차 구간 합계(각 요청 최대 한 연결 점유, 재시도 제외), 한 W 승인 20개 경쟁은 허가 1개 이하. 외부 지연 중 연결 반납, 대사 미결량·기한·부하·풀·장애 복구는 실측 전 추정(Q-026).
- D13은 새 W에 미리 넣지 않는다. 먼저 구형 단독 쓰기와 CASCADE 경로를 차단하고 W/M/A·자격 정리, 표·FK·CHECK·부분 유일·권한·함수·이력·COMMENT 추가, 검증 후 신형 읽기→조건부 쓰기로 전환한다. 별도 실제 계약이 발견되면 그 원천과 공급자 주문·기간·영수증·예약·의견을 동결 대조한다. 고아·중복·불명은 격리, mock ID·시계·Actor 이름으로 이행 금지. 외부 허가 전은 쓰기를 닫고 호환 읽기 복귀, 허가 후에는 스키마를 지우거나 과거 백업으로 곧장 재개할 수 없다.
- 전송 TLS, 저장·백업 암호화와 복호 권한 분리, F·이력·외부 참조의 열람 감사를 요구한다. 사용자 물리 삭제·소속 제거가 W·K·S·R·C를 연쇄 삭제하지 못한다. 계정 삭제 요청 접수 자체는 정지 근거가 아니다. 실제 계정 정지·삭제·자격 회수 시 신규 실행을 막고 과거 소속/행위자 최소 연결을 보존한다. 04/07은 업무상 폐기다. F 원문 제거는 성공 08 K가 RETIRED인 상태에서 승인된 보존 경로로만 가능하며 제출 존재·원 결과 ID·예약을 유지한다. RETIRED는 재생 차단이고 모든 원본의 파기를 뜻하지 않는다. 파기 시 로그·복제·백업·키·결합값도 포함해 확인한다. 최소 성공/중복 표지·대사 근거까지 없애야 하면 기존 키·주문을 영구 분리할 대책 전에는 재실행 및 관련 파기를 막는다(Q-005).
- 백업 복원은 송신·새 승인·사용권 반영부터 동결한다. K와 P/C/F의 양방향 수량·ID·C snapshot·이력·시각·타 W·승인 중복을 전수 대조한다. S/R 일부 유실이나 같은 수의 교체를 검출하고, **전부 동시에 유실**된 경우에는 독립 commit/WAL·보안 감사·공급자 주문/정산 명세로 공백을 확인한다. 일관 복구점 뒤의 성공·만료·회수·파기 표지까지 복구할 증거가 없으면 해당 W·가맹 범위를 열지 않는다. DB 내부의 0건만으로 미결제 판정 금지.
- [DB07](COMMON.md#comments) 인계는 위 표의 목적·열별 의미에 단위·NULL·기본값·FK·상태 뜻을 전개한 Prisma `/// 기능 : ...`와 migration의 실제 `COMMENT ON TABLE`·`COMMENT ON COLUMN`이다. catalog에서 제약·enum·인덱스·역할과 함께 대조한다. 물리 적용 전이다.

<a id="review-invariants"></a>
## 8. 실행 허가와 원 결과의 교차 제약

[검토 근거](../../EXECUTION_PLAN.md#stage5-28-review). 4절의 열 규칙과 아래 행 규칙을 동시에 강제한다. —는 불법 조합, 최초는 INSERT 상태다. 마지막 열의 성공은 closure NULL, 미적용은 앞 열의 사유를 그대로 보존한다. RETIRED도 원본 참조·작업·키 식별값·최초 종결 시각은 필수다.

| operation | BOUND | PENDING | APPLIED | CLOSED | RETIRED |
| --- | --- | --- | --- | --- | --- |
| QUOTE | — | — | 최초 P.quote | — | 같은 P 성공 |
| BUY | — | 최초 P.buy 선점 | 같은 P 승인 + S + R | 같은 P의 DECLINED 또는 UNUSED 증거 | 같은 P 성공/미적용 |
| DROP_PURCHASE | — | — | 최초 P.drop | — | 같은 P 성공 |
| PREPARE | — | — | 최초 C.prepare | — | 같은 C 성공 |
| SCHEDULE | — | — | 최초 C.schedule + 예약 번호 | — | 같은 C 성공 |
| DROP_CANCEL | — | — | 최초 C.drop | — | 같은 C 성공 |
| FEEDBACK | 최초 확정 예약 참조 | — | 동일 예약과 자기 F | EXPIRED 또는 CONFLICT, 자기 F 없음 | 같은 예약 성공/미적용 |

- P.quote 등은 해당 CommandId 열이다. BUY 실패의 P.state는 두 사유 모두 DECLINED다. 성공 이후의 폐기·의견 파기에도 최초 명령의 참조를 옮기지 않는다. K의 7×5 조합만으로는 부모·대상을 증명할 수 없다. 예를 들어 늦게 생성한 다른 S를 R에 연결하거나 PREPARE K를 다른 C로 교체하면 FK가 성립해도 4절의 불변 열·실변경 검사와 원 사건 역검사에서 실패한다.
- 필수 이력도 독립 추가·변경·제거 권한을 막고, 이력에서 K/대상으로 역검사한다. 같은 DB의 필수 기록 저장 경계에서 삽입한 사건마다 업무·보안 쌍과 실제 전이 결과를 대조하고, 이력 쪽 지연 검사도 같은 잠금 집합 안에서 고아·중복·ID 교체를 거절한다. 시스템 관찰은 사용자 변경과 다른 사건 키로 원 허가에 연결한다. 승인 관찰만 추가된 경우 S/R 생성 사건을 요구하지 않는다. 타 시스템 로그 전달 성공으로 대체할 수 없다. 전용 행만으로 입증되지 않는 필수 단계는 [독립 전이 근거](COMMON.md#transition-evidence)를 같은 T에서 사용한다.
- 최초 허가 직후 P는 진행 중이고 S/R은 없다. 최종 승인 증명과 로컬 발급 자격이 함께 있으면 4절의 단일 확정으로 진행한다. 승인만 확실하면 P의 승인 쌍·HOLD·이력을 공동 확정하고 K=PENDING을 유지한다. 재관찰은 기존 쌍 일치와 동일 주문을 요구한다. 승인 쌍이 있는 HOLD는 DECLINED로 전환할 수 없다. 상충·중복 참조, 금액/시간 불일치, 위조 의심은 승인 쌍을 임의 배정하지 않고 양쪽 주문의 신규 효과를 막는다. 충돌로 T가 실패하면 원 허가는 남고 별도 제한된 관찰 T에서 먼저 격리한다. 이 저장도 실패하면 기존 선점과 독립 공급자 자료에서 재개한다. 늦은 응답을 적용하기 전 최신 상태를 다시 읽고 선확정 결과와 동일하면 업무 변경 0건, 다르면 사고 처리다.
- 허가 ACK를 받은 최초 호출에서만 외부 요청 0..1회다. 검증 전 무과금 조회와 승인 요청을 분리한다. 승인 요청을 시작했는지 불명이어도 이전 요청이 지연 도착할 수 있다. 외부의 중복 키 TTL만으로 주문 폐쇄를 증명할 수 없다. 지연 수신 최종 거절·미청구·주문 재사용 불가를 독립 확인하기 전에는 W의 결제 선점을 풀지 않는다. 원 권한 상실 시 증거 수습은 계속하고 신규 실행과 자동 사용권 처리는 차단한다.

### 경합의 판정 순서

1. 가격판의 **내용**과 현재 **판매 허용 판을 가리키는 기준**을 분리한다. 02와 새 03의 허가·송신 직전 검사는 `["PRODUCT-CATALOG","STARTER","USD"]` 공유, 교체·중단은 같은 키 배타다. 판 이름을 키에 넣으면 구판·신판이 서로 기다리지 않는다. 6절의 실제 bigint 집합에 처음부터 추가한다. 같은 DB의 판매 기준이 이 규약에 참여하고 잠금 후 새 SQL에서 하나의 현행 승인 판·유효창·가맹 범위를 증명해야 한다. 앱 배포판·복제 지연·무잠금 외부 가격만으로는 불가하다. 교체 선행이면 이전 견적 승인 거절, 허가 선행 후 송신 전에 중단을 발견하면 미송신 보류와 주문 폐쇄 증명, 송신 뒤 교체이면 허가한 불변 판과 외부 최종 기한으로 대사한다. 과거 영수증·해지에는 현행가를 적용하지 않는다.
2. A·B 두 O가 P1·P2를 준비했을 때 둘 다 priorDeclines=0이라고 하자. P1이 허가되면 P2는 W 선점에 막힌다. P1이 영구 미청구로 끝난 뒤 도착한 옛 P2도 0≠1로 거절한다. 02 새 동의로 만든 P3만 1에서 시작할 수 있다. W 구매 키 안에서 **잠금 후** 02와 허가 직전 03이 같은 W의 DECLINED 수를 읽는다. 진행·성공 건이 없는 경우만 비교하고 원 키 결과 재생에는 재적용하지 않는다. 낡은 준비는 04 폐기 또는 미사용 만료만 허용한다. 04·단순 만료는 횟수를 늘리지 않는다. 시각 동률·시계 이동에 의존하지 않으며 모든 준비의 일괄 UPDATE나 새 세대 관리 표가 필요 없다.
3. P(workspaceId) WHERE state='DECLINED' 부분 색인 후보는 해당 W의 과거 종결 n건을 세므로 O(n)이고 거절 때 한 번 진입한다. 가용 기간 동안 이 상태는 불변이며 종결 행 임의 파기·축소·카운트 역행 금지다. 미결과 성공/거절 증거를 주문별로 복원하지 못하면 0으로 재시작하지 않는다. 기존 P를 이행해야 하면 미결 수습과 사용 전 준비 만료를 먼저 하고 역사적 수량이 불명인 주문의 재허가는 금지한다. 과거 수량 입증·보존이 불가능하면 신규 판매 전 다른 불변 선점 근거가 필요하다.
4. 08의 F 파기는 해당 S의 해지 키와 성공 K 및 관련 미결 키를 계획해 대사한다. 승자는 재생 기한 경과 후 RETIRED와 함께 또는 이후에만 원문 제거가 가능하다. 같은 예약에 남은 BOUND는 선점/마감 근거로 먼저 닫는다. 다른 시도의 답변 비교값·사유·원 이력은 별도 기한과 삭제 근거를 따른다. 원문 제거 후에도 비교 가능 지문이 남아 있으면 완전 파기로 보고하지 않는다. F 존재 표시와 결과 조회 만료를 구분하며 답변 재입력 비교로 삭제한 원문을 확인할 수 없게 한다.
5. 결과 열람·승인/마감·은퇴·정리의 잠금은 동일 범위다. P/C 부모와 그 K를 미리 찾고 사용자 세션·원 세션이 모두 필요하면 종류별로 정렬한다. P나 C에 관련된 미결 키가 추가되거나 관찰한 거래가 바뀌면 기존 잠금을 승격하지 않고 rollback 후 집합부터 다시 구한다. 원래 K가 없는 result도 원 키를 shared로 보호한다. 새 K 삽입은 반환 후에 가능하다. 01의 RR부터 마지막 RC까지가 하나의 T라는 보장은 없다. RC 최종 판정 시각의 제공 가능 범위만 약속한다.

## 9. 4차 재검토 · 허가 주체와 외부 결과

**허가 경계**. 3차 문서의 위임은 접수만 하고 나중에 다른 처리자가 첫 송신을 할 수 있다. BUY에는 그 위임이 없다. 03을 받은 한 실행의 수명 안에서만 다음 단계를 구별한다. 캘린더의 연결자 차단선·선택 순번, 문서 발송 lease를 복제하지 않는다.

| 마지막으로 입증된 사실 | 다음에 허용되는 일과 중단 조건 |
| --- | --- |
| hosted 자격 수신 | 원 준비·W/M/A·현재 세대와 주문을 먼저 확인한다. 외부 **무과금** 확인만 가능하다. 검증·교환이 금전 효과를 낼 수 있으면 이 계약으로 열지 않는다. 일회 proof를 재사용하거나 다음 요청으로 넘기지 않는다 |
| 무과금 확인 또는 응답 유실 | 효과 없는 검증 실패는 READY에서 새 검증할 수 있다. 교환 중 얻은 잔여 자격은 호출 종료·거절·충돌·시간 초과 때 폐기한다. 외부 자격이 남는 구조라면 주문별 만료·무효화 확인과 독립 대사 증거 확보 전 차단한다. 승인 결과 불명과 분리한다 |
| 허가 T 시도 | 가격·기한·판매판·priorDeclines·원 준비 K와 현재 로그인/소속판·처리 주체·결제수단 결합을 재검사한다. 04가 이겼거나 다른 O가 먼저 허가받으면 폐기한다. 허가 commit 결과 불명은 송신 0회다. 나중에 K가 PENDING임을 알아도 처리권을 재발급하지 않는다 |
| 허가 ACK 및 최초 송신 직전 | 같은 호출만 판매 범위 키와 원 주문·K·P·현재 자격을 다시 확인한다. 마지막 검사까지 권한 상실→복귀, 세션 종료나 M 판 변경이면 송신 금지다. 계정 정지 때 P1의 세션 종료가 함께 확정돼야 한다. 정상 refresh는 같은 세대다. 무관한 W 접근판 변경은 현재 접근을 재계획한다. 서버의 마지막 검사와 공급자 수신 사이까지 취소를 보증하지 않는다 |
| 최초 송신 가능성이 생긴 뒤 | 자격을 폐기한다. 재시도·새 카드·새 단말·worker의 승인 요청은 모두 0회다. 공급자 상태 확인과 보호된 결과 수습만 한다. 이미 허가된 결과의 대사는 현재 O의 새 구매 권한으로 바꾸지 않는다. 회수 뒤 유효 승인은 HOLD와 승인 쌍, 미과금 종결은 독립 증거가 있을 때만 CLOSED다 |
| 중복·역순 관찰 | 인증된 출처·계약 환경·주문과 사건 고유성·거래·금액·통화·시각·결제수단 결합과 현재 권위 있는 상태를 함께 검사한다. 같은 사건 ID의 다른 내용, 다른 주문의 같은 승인, 승인 뒤 미승인 통지는 기존 증거를 덮지 않는다. 모순은 정산 격리하며 후착 통지 하나로 다시 승인하거나 APPLIED를 되돌리지 않는다 |

- **최종 미효과**는 과거 미청구와 **미래의 지연 수신 거절**을 모두 증명한다. 조회 누락·네트워크 오류·짧은 중복 방지 기한만으로는 DECLINED나 W 선점 해제가 불가하다. 허가 뒤 원 세대가 종료돼도 구매자가 아니라 제한된 대사 역할로 이 두 증거를 기록할 수 있다. 대사 역할은 사용자 승인·결제 자격 발급·새 구매를 실행할 수 없다. 실패한 수습도 원 주문과 선점을 유지한다. 시도별 비밀 폐기 근거와 정산 근거를 구분한다.
- 충돌한 두 관찰을 각각 확정하지 않는다. 같은 W 구매 키 아래 P·K를 다시 읽어 미기록 승인 쌍 최초 보충이면 P 한 건과 그 이력만 쓴다. 이미 같은 쌍이면 중복 업무 변경은 0이다. 사용권 조건까지 충족해 최종 발급할 때만 P/K 각각 한 건과 S/R 신규 각 한 건, 승인 주체·주문·금액·시각과 필수 이력 모두를 대조한다. FK와 지연 검사는 이 사후 관계를 보조한다. 필수 이력 실패 시 같은 T를 되돌려도 외부 승인은 남는다. 별도의 유효한 위임 없이 원 자격이 소멸한 HOLD를 다른 O가 발급하지 못한다.
- **기한 교차**. QUOTE·PREPARE 성공의 replayUntil은 준비 마감 이상이다. BUY가 장기 미결이면 준비 K의 비교값이 제거된 뒤에도 BUY 자신의 원 실행 사본·키 판·지문, P의 불변 주문, 독립 허가·관찰 증거로 검증한다. 사용한 BUY 키 판은 모든 미결 수습이 끝나기 전에 제거하지 않는다. 그중 하나라도 손상되면 paymentPending=false로 복구하지 않는다. 복원은 주문별 선점·거절 수·중복 거래·철회/파기 기록을 외부 자료와 대조한 후 재개한다.
- 06의 내부 기간 말 예약은 공급자에게 **추가 갱신 중단 명령을 보낼 의무가 없는** 판매 방식에 한정한다. 외부 의무가 생기면 해당 상품의 신규 판매부터 차단한다. 이미 판매된 상품에 대한 책임과 보상·미반영 처리 절차는 Q-021·027 선행 조건이다. F의 본문 파기나 비교 키 은퇴가 예약·최초 답변 유일성을 해제하지 않는다.

<a id="order-observation"></a>
## 10. 대사 사건과 같은 사건의 다른 내용 · S65-02

지연된 조회 두 개가 같은 외부 사건 번호와 서로 다른 금액을 돌려줄 수 있다. P의 승인 쌍은 미확정 때 없고 관찰 시각은 조회할 때마다 달라진다. [TransitionEvidence](COMMON.md#transition-evidence)의 관찰 머리를 사용한다. 다른 주문의 승인 중복은 기존 merchantScope·transactionRef 유일성으로도 차단한다.

- 공급자와 합의한 **불변 사건 또는 버전별** 식별자가 필요하다. 변경 가능한 주문 번호 하나로 모든 관찰을 묶지 않는다. ORDER·SETTLEMENT의 독립 사건은 다른 출처다. callback은 미제공이며 향후의 가맹 범위 전역 알림 중복 확인을 이 구매별 키가 대신하지 않는다.
- `domain=SUBSCRIPTION`, `sourceKey=P.id` UUID 16바이트, `operation=BUY`, `phase=OBSERVED` 또는 `CONFLICT`. step은 P 배타 보호 아래 해당 phase에서 첫 1, 이후 머리 최대+1. 같은 step에 BUSINESS·SECURITY 머리 각 하나(position=size=0), subjectKind=PURCHASE·subjectId=P.id·W·원 허가 연결, 실제 관찰 주체는 시스템이다. 사용자 허가 이력과 별개다. 이 머리 자체는 업무 전이를 겸하지 않는다. outcome은 OBSERVED에서 APPROVED·DECLINED·UNUSED·NONFINAL 중 하나, CONFLICT에서 MISMATCH만 허용한다. 미효과·미승인의 증명 수준은 5절을 따르고, 비종결은 미실행으로 해석하지 않는다. occurredAt은 관찰 기록 T의 공통 시각이다. M·A·U·역할·사유·요청 ID·relatedId·전후 판·위임·검산 열은 NULL이다. 두 머리의 관찰 네 열과 판정 일치, 값 두 개의 octet_length=32 및 허용 조합을 CHECK 전체 IS TRUE와 지연 쌍 검사로 나눠 확인한다. 다른 단계는 네 열 모두 NULL이다.
- `observationKey`는 기존 4절 길이 구분으로 버전 고정 표지 PRODUCT-OBS-1, merchantScope, P.id, 출처, 불변 사건 식별을 순서대로 결합한 SHA-256이다. `observationValueHash`는 별도 PRODUCT-FACT-1, 같은 식별 입력과 검증한 최종성·판정 코드, 거래 참조·금액 최소 단위 정수·통화·공급자 효과 UTC 시각(ms)·주문 및 결제수단 일치 판정의 순서로 결합한 SHA-256이다. 가변 조회 시각·요청 UUID·원문·자격은 제외한다. 결측은 값과 다른 존재 표지로 구분한다. 불변 판정 요소와 안정된 식별을 분리할 수 없거나 실제 값 검증이 불가능하면 정산 격리하고 해당 실연동은 Q-027에서 중단한다.
- 6절과 같이 선두 PRODUCT-PURCHASE(W) 배타와 필요한 원 키를 정렬하고 W·P 등 계획한 잠금을 얻은 뒤 새 SQL로 두 phase를 함께 확인한다. 최초 검증 사실은 OBSERVED, 동일 키·동일 내용 재도착은 관찰 추가 0이다. 이미 기록된 사실에 따른 미완료 내부 확정 수습은 가능하다. 외부 효과를 다시 실행하지 않는다. 같은 키의 다른 내용이면 해당 사건의 첫 CONFLICT 한 쌍만 추가하고 기존 사실은 보존한다. 같은 사건의 추가 모순은 같은 격리를 유지한다. 새 사건의 첫 관찰 자체가 기존 승인·최종 미과금과 충돌하면 해당 사건은 CONFLICT 한 쌍만 기록하고 OBSERVED에 이중 삽입하지 않는다. CONFLICT가 먼저 있으면 뒤의 관찰로 이를 해제하거나 정상으로 재분류하지 않는다. 관찰의 CONFLICT 단계는 의견 명령의 동명 closure와 독립이다. 기존 부분 UNIQUE는 phase 안에서만 보호한다. 두 phase 사이 판정은 제한 함수와 원 구매 잠금이 담당한다. 상충은 신규 허가·효과 재실행·일반 성공 종결을 막고 허가된 미확정 P는 HOLD, 종결된 P/K·구독·영수증은 되돌리지 않는다. 확정 거절 뒤 모순도 추가 구매 허가 전에 같은 선두 키 아래 기존 주문의 격리 근거를 확인한다. 02·새 03·허가 직후 송신 전에는 W의 기존 P와 (domain,sourceKey,phase) PK 선두로 CONFLICT 존재를 대조한다. 격리 중인 주문이 있으면 해당 판매를 닫는다. 원격 호출 전 마지막 판정 뒤 도착한 모순까지 선제 차단할 수는 없으므로 이미 허가한 효과는 원 주문별로 대사한다. 격리 중 확정된 다른 주문을 다시 과금하지 않는다. 같은 외부 거래 참조가 두 구매에 걸치면 한 W를 잠근 채 다른 W를 추가로 잡지 않는다. 모두를 사전 계획해 선두 키와 행을 정렬하고 재검사한다. 계획 밖 상대가 드러나면 rollback 후 양쪽을 다시 계획한다. 두 주문에 상충을 남기기 전에는 관련 가맹 범위의 송신을 별도로 동결한다. 상충 기록·독립 동결에 실패해도 안전하게 멈출 수 있는 운영 근거가 없으면 실연동을 허용하지 않는다.
- 업무 전이가 필요한 경우 그 단계와 필수 근거를 같은 T에서 확정한다. 읽기 실패나 시간 경과로 부정 사실을 만들지 않는다. 현재 계약에 격리 해제 전이는 없다. 공급자와 독립 대조 및 해소 절차를 승인하기 전에는 격리 대상 범위를 열지 않는다. 격리 해소 증거·중복 확인·최종 순번이 필요하면 부분 정리를 금지한다. 이전 판독기·writer를 차단하고 신뢰 가능한 최초 자료와 같은 규격으로 대조 가능한 경우만 이행한다. 승인 쌍이나 임의 상수로 결측을 채우지 않는다. 추가 비교값·인덱스 검사·파기/백업도 Q-005·026에서 함께 검증한다. 서버 전용이며 HTTP 입력·결과·로그에 추가하지 않는다.
