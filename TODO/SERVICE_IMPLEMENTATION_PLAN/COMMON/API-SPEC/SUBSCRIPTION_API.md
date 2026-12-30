# 제품 구독 API · SUBSCRIPTION

2026-12-28 KST · [5-28](../../DETAILED_DESIGN_PLAN.md#unit-5-28) · **draft** · [D13 물리 정본](../DB-SCHEMA/SUBSCRIPTION.md) · [양방향 자체 점검](../../EXECUTION_PLAN.md#stage5-28-write) · [미결](../../OPEN_QUESTIONS.md#stage5-28-open) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-28-review)

8개 모두 User Web용 **신규 후보**다. 기존 BE에는 해당 handler·결제 확인·저장소가 없다. 아래 상세가 현재 판단이며 [4단계 원안](#outline-history)과 그 검토 기록은 이력으로 보존한다. [C01~14](COMMON.md)와 이 문서의 공통 표·오류·예시·복귀가 각 API의 일부다. [전송](COMMON.md#wire)·[오류](COMMON.md#errors)·[원자성](COMMON.md#atomicity)·[관측](COMMON.md#observability)·[전환](COMMON.md#stage5-compatibility)을 공통으로 적용한다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-SUBSCRIPTION-01](#api-subscription-01) | 제품 구독·영수증·해지 결과 | `GET /api/workspaces/:workspaceId/product-subscription` | 신규 |
| [API-SUBSCRIPTION-02](#api-subscription-02) | 제품 구독 구매 견적·의도 | `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents` | 신규 |
| [API-SUBSCRIPTION-03](#api-subscription-03) | 검증된 결제 결과로 구독 확정 | `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents/:purchaseId/confirmation` | 신규 |
| [API-SUBSCRIPTION-04](#api-subscription-04) | 미확정 구매 의도 취소 | `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents/:purchaseId/cancellation` | 신규 |
| [API-SUBSCRIPTION-05](#api-subscription-05) | 기간 말 해지 의도 준비 | `POST /api/workspaces/:workspaceId/product-subscription/cancellation-intents` | 신규 |
| [API-SUBSCRIPTION-06](#api-subscription-06) | 기간 말 해지 예약 확정 | `POST /api/workspaces/:workspaceId/product-subscription/cancellation-intents/:intentId/confirmation` | 신규 |
| [API-SUBSCRIPTION-07](#api-subscription-07) | 미확정 해지 의도 취소 | `DELETE /api/workspaces/:workspaceId/product-subscription/cancellation-intents/:intentId` | 신규 |
| [API-SUBSCRIPTION-08](#api-subscription-08) | 해지 의견 독립 제출 | `POST /api/workspaces/:workspaceId/product-subscription/cancellations/:cancellationId/feedback` | 신규 |

<a id="boundary"></a>
## 사용자와 처리 책임

- User Web app/provider가 인증·브라우저·query client와 mock/live adapter를 조립한다. page는 URL과 복귀, feature hook은 입력·제출·결과 수명, component는 표시/조작, 전용 adapter는 닫힌 DTO 검증과 기능 오류 변환, client는 인증·취소·전송을 맡는다. Admin은 소비하지 않는다. 공개 가격 선택, 고객 청구서/정기 청구·입금, 수납 연결, 장부, 5-29 검색·대시보드에 구독 결제 자료를 제공하지 않는다.
- 단일 Nest 앱의 AppModule에 ProductSubscriptionModule과 controller, use case, port 구현을 등록하는 안이다. middleware → AuthGuard·현재 본인 resolver → ValidationPipe와 파라미터 pipe → controller → ProductSubscription application 순이다. guard 거절은 업무 미진입이다. presentation은 형식/mapper/HTTP만, domain은 견적·기간·상태·사유, application은 현재 인가·순서·거래·결과, infrastructure는 Prisma·시계·외부 adapter를 맡는다. domain에 Nest·context가 없으며 application은 최소 DI 외에 HTTP·Prisma·SDK·Supabase·구체 logger/config를 import하지 않는다.
- 각 use case → Auth의 현재 User·자격·기기·세션 검증 및 Workspace의 공개 소속·사람 판정 port(W, bearer에서 얻은 본인, M, 소속 판, 필요 권한, 공통 context → 검증된 주체·세대 또는 거절) → 자체 저장·필수 이력 port다. [5-4](../DB-SCHEMA/WORKSPACE_TEAM.md#atomic)와 [5-28 DB 4~6](../DB-SCHEMA/SUBSCRIPTION.md#atomic)의 같은 TransactionContext로 참여한다. 도메인 간 repository 공유·controller 직접 SQL·상호 명령 호출 금지. 판매판 port는 신뢰된 불변 가격/기간·효력 창을 반환하고, 결제 port는 주문별 무과금 검증·최초 실행·권위 있는 상태 확인을 분리한다. 외부 I/O는 거래 밖이다. 이 전용 port와 역할 검증 강화는 후속 구현 대상이다.
- 01은 C06 R, 02·04·05·06·07은 T, 03은 E와 전후 T, 08은 접수와 확정 T다. 판매·외부 권한·가격·보존이 정해지지 않은 부분은 H다. 로컬 초안·안내·발급 전 취소는 브라우저에서 끝난다. 로컬만으로 끝나는 작업에는 outbox가 필요 없다. 03은 DB에 단일 주문 허가와 대사 대상을 남기고 결제 재송신 outbox를 만들지 않는다. 06의 외부 예약은 보류한다. 공급자에 별도 지시가 필요하면 내부 성공을 반환할 수 없다.

| 경로 | 허용과 차단 |
| --- | --- |
| 01 current | 현재 N 중 Owner는 전체 화면 투영. 비초대 일반 소속은 목 읽기 전용을 보존하되 실제 가격·기간·영수증·예약 여부 제공은 Q-003·021로 범위 승인된 읽기 주체만. 승인 전 403, 금액·존재·건수도 미제공 |
| 01 result, 02~08 | 현재 O. 결과는 원 M·A의 현재 O, 03·06은 준비자와 원 로그인 세대까지 일치, 04·07은 원 준비자이면서 현재 O. 05·08은 현재 W의 다른 O도 자신의 명령으로 가능. 타인 원 키·미완료 입력·사유·의견 원문은 공유하지 않는다 |
| 그 밖 | 프로젝트 J만의 Partner·Collaborator, 초대 대기·미가입·만료·회수·정지, 역할 불명·유일한 사람 Actor 없음은 차단. P 공개·S 제한·A 본인만으로 통과 불가. ADMIN·Team MANAGER도 자동 접근 없음. 비로그인은 401. 계정 삭제 요청 이력만으로 정지를 추정하지 않는다. 전체 메뉴가 보여도 각 GET·변경·재생·상세에서 재검사 |

<a id="wire"></a>
## 공통 요청·응답 표

예시의 W=`10000000-0000-4000-8000-000000000028`, M=`20000000-0000-4000-8000-000000000028`, 소속 판 3이다. `B`는 `/api/workspaces/:workspaceId/product-subscription`에서 W를 대입한 경로다. 모든 예시에 다음 표를 적용한다. `I`=소문자 표준 하이픈 UUID 문자열, 새 ID는 v4, `D`=유효한 YYYY-MM-DD, `T`=UTC 밀리초 ISO Z, `Money`=1..9007199254740991 JSON 정수 cent. 필드는 별도 표시가 없으면 해당 분기에서 전부 필수·비NULL·기본값 없음이다.

| 위치·필드 | 타입·검사·예시 | 용도 |
| --- | --- | --- |
| path workspaceId, 개별 대상 | I 한 세그먼트씩. 구매 P, 해지 준비 C, 예약 cancellationId를 구분 | W·부모·작업별 FK와 주체 모두 검사. 목 product-*·다중 escape·슬래시·공란 거절 |
| header Authorization | Bearer App access 한 개 | [5-2 정상 로그인](AUTH_API.md#transport), 만료·회수 검사. 요청 body의 userId·payer·actorId 등 금지 |
| X-Workspace-Membership, X-Membership-Revision | M I, 현재 M.revision 0..2147483647 정규 십진 문자열 각 1개 필수 | NAV-01 현재값. 판 0 유효, 앞 0·부호·소수 거절. 과거 실행 판은 서버가 별도 결합 |
| Idempotency-Key / X-Subscription-Result | 전자는 02~08만 필수, 후자는 01 result만 필수. 둘 다 원 제출 난수 v4 한 개. 예 k2=`30000000-0000-4000-8000-000000000002`, k3~k8은 끝자리만 해당 번호로 교체 | 다른 분기·동시 사용·검색/주소·쿠키 전달 금지. W/M 공용 작업 키, 탭별 새 의도마다 독립 생성 |
| X-Request-Id | 선택, 신뢰 경계의 검증된 UUID만 계승, 그 외 새 UUID | 성공·오류에서 반환·expose. 예 `40000000-0000-4000-8000-000000000028`. idempotency·업무·mock requestId와 독립 |
| query / body | 01의 명시 query 외 없음. 01·04·07 **Body: 없음**. 02·03·05·06·08은 Content-Type application/json, UTF-8 단일 객체 | body 없는 경로는 실제 바이트 0, {}·null 거절. 성공 07은 **Body: 없음**, JSON 파싱 금지. 그 외 성공/오류는 JSON |
| cookie / 응답 | fetch credentials omit. 모든 응답 Cache-Control: no-store, Vary: Origin, 쿠키 발급·교체·삭제 없음 | 인증 refresh는 5-2의 별도 경로·쿠키·세대·single-flight로만 처리. 공급자 직접 UI 자격과 분리 |

1. [C03](COMMON.md#wire) 원시 경계에서 요청 크기·Content-Type·strict UTF-8·잘못된 percent/escape·header 중복(대소문자·병합 전)·decode 뒤 중복 query/중복 JSON 키·비정상 수·고립 surrogate·NUL을 검사한다. JSON.parse/object 변환 뒤에는 잃는 정보다. gateway와 BE가 같은 정책을 사용한다. 본문 한도는 압축 요청 거절, 디코딩 전 JSON UTF-8 64KiB 후보, proof ≤2048 ASCII, 의견 원문은 trim 전 최대 8192 UTF-16 단위이며 모두 escape해도 표준 직렬화로 수용한다. 유효한 긴 외곽 공백은 FE에서 먼저 trim한다. 실제 운영 한도 Q-026.
2. 전역 transform·whitelist·forbidNonWhitelisted 앞에서 원시 타입과 키를 확인한다. path ParseUUIDPipe와 정규 표기 검사, 필드형 DTO와 닫힌 조합 검증, 필드가 전혀 없는 query/body는 unknown + EmptyRequestPipe를 쓴다. 누락·undefined 직렬화·null·""·공백·숫자 0·false·빈/중첩 배열·문자열 "true"를 다른 값으로 보정하지 않는다. 금지 필드는 값이 null이어도 거절한다. 서버 응답도 adapter가 필수 키·값·관계·status를 검사한다.
3. TLS, 허용 User origin의 정확 일치(스킴·호스트·포트), 교차 출처와 변경 요청은 Origin 누락·문자열 null·불일치 거절. 동일 출처 GET의 생략은 검증된 same-origin 문맥에서만 허용한다. OPTIONS는 자격·업무 실행 없이 해당 origin·경로의 GET/POST/DELETE 및 위 허용 헤더만 승인하고 결과 헤더는 GET 경로에만 허용한다. CORS가 query를 인증하지 않아 실제 요청에서도 검사한다. 응답은 X-Request-Id만 추가 expose, 읽지 못해도 재전송하지 않는다. Admin origin·와일드카드·쿠키 기반 암묵 인증 금지. 기존 양 origin+credentials 설정의 분리가 필요하다.
4. 현행 sales_b2c_refresh 기본명과 후속 세대별 이름, Path=/api/auth/refresh, Domain 미지정 host-only, HttpOnly, SameSite=Lax, HTTPS/production Secure, TTL과 발급·교환·삭제는 [AUTH 전송](AUTH_API.md#transport) 전담이다. 401 후 새 세대에 옛 결제를 자동 재송신하지 않는다. 이전 bearer·proof를 보존하지 않는다.

<a id="api-subscription-01"></a>
## API-SUBSCRIPTION-01 — 제품 구독·영수증·해지 결과

- **연결 요구·관계:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001) · [REQ-SUB-002](../../FUNCTIONAL_SPEC.md#fn-req-sub-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-002) · [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003) · [REQ-SUB-004](../../FUNCTIONAL_SPEC.md#fn-req-sub-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-004)
- **HTTP:** `GET /api/workspaces/:workspaceId/product-subscription` · ProductSubscription · draft · `onehand.subscription.read.{outcome}`

**신규 R · SubscriptionRead**. 설정 진입·발행 후·확정 뒤 재조회·알 수 없는 명령 복구를 담당한다. 현행 영수증 클릭은 목록 항목으로 dialog를 연다. live는 같은 01 current로 재인가한다. 독립 receiptId query와 영수증 다운로드를 두지 않는다. 영수증 0..1을 따로 가져올 이유가 없고, 전체 store를 그대로 보내면 사유·의견까지 노출된다.

| SubscriptionReadRequest | 타입·조건 |
| --- | --- |
| query view | 선택 current(기본), result. 그 외 query 금지 |
| header X-Subscription-Result | result에만 원 k 필수, operation·부모·proof 없이 키로 복구. current에는 금지 |

| 200 CurrentSubscription | 값·출처와 소비 |
| --- | --- |
| access | owner 또는 reader. 서버 판정으로 조작을 제한한다 |
| subscription | S가 없으면 null, 있으면 아래 권한별 Subscription. 가격판 현재값을 덮어쓰지 않는다 |
| receipts | R이 없으면 [], S가 있으면 아래 Receipt 정확히 한 개. 권한 검사 뒤 createdAt 내림차순·id 오름차순. 페이지·검색·합계·내보내기 없음 |
| cancellation | 확정 C가 없으면 null, 있으면 아래 Cancellation. 아직 준비한 사유·ID는 포함하지 않는다 |
| ownerState | reader에 한해 null. owner는 {paymentPending:boolean, ownPendingPurchaseId:I 또는 null, feedbackId:I 또는 null}. W의 미해결 승인 존재, 그중 자기 M·A면 P.id, 예약에 제출한 F의 표시 ID. feedbackId가 있으면 thanks로 진입한다 |

| 구조 | 필수 필드와 타입 | 출처·검사 |
| --- | --- | --- |
| Quote | planId='starter', cycle='monthly' 또는 'yearly', priceVersion:string 1~64, currency='USD', totalMinor·monthlyEquivalentMinor 각 Money, periodStart·periodEnd 각 D | P 불변 값. [DB 3](../DB-SCHEMA/SUBSCRIPTION.md#transition)의 계산·형식·기간 검산 |
| Subscription | id:I, purchaseId:I, quote:Quote, createdAt:T, status='active' 또는 'periodElapsed' | S→P. 예약 여부와 별도로 현재 기간 경계까지 active, 경과 표시는 실제 사용권 판정이 아님 |
| Receipt | id·subscriptionId·purchaseId 각각 I, totalMinor:Money, currency='USD', periodStart·periodEnd:D, createdAt:T, status='recorded' | R→같은 S/P의 당시 값. 저장/영수증 식별·표시용 |
| Cancellation | id·subscriptionId:I, requestedAt:T, effectiveAt:D, status='scheduled' | 예약 ID와 S.id, C의 예약 시각 및 P.periodEnd. 경과 뒤에도 당시 예약 사실만 표시 |

**읽기 전용 DTO**. 위 구조는 owner와 05의 원형이다. 승인된 reader에게는 같은 상위 키와 ownerState=null을 쓰되 subscription.purchaseId, subscription.quote.priceVersion, receipts[].purchaseId, cancellation.id를 **생략**한다(J528-30). 서버가 삭제한 닫힌 응답 유형으로 검증한다. S.id·R.id·subscriptionId로 표시 대상과 기간·금액의 일치만 검사하고 구매·예약·설문 입력을 만들지 않는다. 그 범위조차 미승인이면 403이다. 모드 변경 시 이전 owner 객체와 합치지 않는다.

조회는 [DB 6](../DB-SCHEMA/SUBSCRIPTION.md#locking)의 한 RR 관찰과 마지막 RC 재인가를 거친다. S 없이 W의 미결 P가 있으면 미구독과 별개로 구매 버튼을 막는다. R만 누락, 금액·기간·부모·결합 불일치, F만 고아인 경우 503 RESULT_UNKNOWN이다. 계정 회수·타 W·조회 실패를 null/빈 목록으로 표시하지 않는다. 이번 S/R의 최대 한 건은 갱신·재가입이 없는 범위에 한정한다. 별도 검색·페이지·캐시가 필요 없다. 권한을 잃었거나 확인할 수 없으면 열어 둔 영수증과 식별자도 숨긴다. 민감한 읽기 실패 때는 영수증을 숨기고 다시 인가한다. 권한이 유효한 경우에만 비민감한 초안과 오류를 함께 표시한다. 구독 없음과 승인 미결이 함께 성립할 수 있다. paymentPending은 P의 CONFIRMING/HOLD 존재로만 계산하고 다른 O의 미결 purchaseId는 숨긴다. S가 확정되면 미결 P는 0개다.

<a id="result"></a>
### 원 명령 확인

| 200 SubscriptionResult | 필수 키·타입과 의미 |
| --- | --- |
| state, operation | unobserved이면 operation=null. 그 외 bound, pending, applied, closed 중 하나와 DB 작업 enum |
| canResume, executeUntil | boolean과 T 또는 null. bound인 08만 원 실행 마감 T, 현재 같은 실행 자격·미경과·미제출·비교 가능 시 true 후보. 나머지는 false와 null |
| httpStatus, result | applied에만 원 201·200·204 정수와 해당 API 최초 성공 객체(07은 null). 그 외 둘 다 null |
| closure | closed에만 DECLINED·UNUSED·EXPIRED·CONFLICT, 나머지 null. 원 공급자 문구 제외 |

- W·M·현재 Owner 재인가 후 K와 필수 관계를 검산한다. 다른 M의 명령 보유 여부는 노출하지 않는다. 자기 범위에 없는 키는 unobserved다. T1 미도착·rollback·전송 지연도 가능하다. 복원 공백/손상 증거가 있으면 503으로 차단한다. 종결 후 재생 기한 경과·은퇴는 410이다. bound 만료 후 정리 전에는 false, pending은 승인/대사 관찰만 허용한다. 이전 세대의 기확정 결과는 동일 원 M·A가 현재 O이고 보존 중이면 확인할 수 있다. 실행은 별도다.
- 응답을 잃고 P·C·S·R·예약·F ID가 없어도 키로 당시 응답을 얻는다. 이를 확인하고 current에서 최신 공개 상태를 따로 읽는다. 이미 취소된 준비의 원 결과는 여전히 준비 당시 값이다. 이를 새 결제 허가로 쓰지 않는다. result에서 현재 실행 가능성을 증명하지 않는다. 원 키까지 잃으면 current의 W 사실과 자기 미결만 복구하고 최초 의도와의 일치를 추정하지 않는다. 예컨대 PREPARE 결과의 subscriptionSnapshot.status는 preparedAt 기준 active로 고정하며, 기간 뒤에도 당시 값으로 재생한다. 키와 P.id가 모두 없고 paymentPending=false여도 미도착 03의 부재나 과거 미과금을 증명하지 못한다. 새 결제 자동 시도는 금지하며 사용자가 명시한 독립 신청도 서버에서 선점·기한·S 부재 검사를 다시 통과해야 한다.
- GET은 생성·만료 갱신·승인·마감·재개·대사·이력 변경이 없다. 결과 요청은 일반 GET과도 다른 키끼리도 합치지 않는다. ID에 의존하는 별도 result API, 공급자 질의가 섞인 GET, 변경 POST 재실행을 피한다. 원 POST/DELETE 재도착도 현재 O와 원 귀속·형식·작업·입력 일치가 전제다. APPLIED는 당시 status와 본문(07은 무본문), PENDING은 202 관찰, BOUND는 08 재개 조건 미충족 시 409 OPERATION_PENDING, CLOSED는 원 거절 사유, 재생 기한 종료·은퇴는 410이다. 다른 작업·대상·정규값은 409 IDEMPOTENCY_MISMATCH, 키 검증 기반 손상은 503이다. 이미 확정된 같은 K의 현재 결과 확인에 새 실행 조건을 적용하지 않는다. 05·06의 원 준비·예약 결과는 잠근 K·C와 동일 의도에서만 복구한다. 05 ID를 잃은 채 창을 닫았다가 돌아오면 확인 의사를 다시 받고 미사용 C를 정리한다. 06이 송신됐을 수 있으면 07 결과·06 결과·현재 예약 및 기한부터 확인한다.

<a id="api-subscription-02"></a>
## API-SUBSCRIPTION-02 — 제품 구독 구매 견적·의도

- **연결 요구·관계:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
- **HTTP:** `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents` · ProductSubscription · draft · `onehand.subscription.purchaseIntent.{outcome}`

**신규 T · PurchaseIntent**. Owner가 Starter·주기를 선택하고 결제 단계로 계속할 때(운영에서는 격리 입력 전에) 한 번 호출한다. 공개 가격 선택과 플랜 비교는 미호출이다.

| DTO와 위치 | 필수 필드·타입·출처 | 동작 |
| --- | --- | --- |
| PurchaseIntentRequest body | plan='starter', cycle='monthly' 또는 'yearly' | 사용자가 정한 값만 받는다. Starter 대문자 표기·미지원 플랜·가격판·제출 합계·카드·fixture 금지 |
| 201 PurchaseIntentResponse | purchaseId:I, quote:Quote, quotedAt·expiresAt:T, status='ready', nextAction='hostedVerification' | P와 원 QUOTE 확정. 외부 인증 성공이나 청구를 뜻하지 않는다 |

현재 W·O와 원 결과 확인 → S·선점 P 부재, 당일 가격판과 허용 범위 확인 → P와 K·이력 공동 저장 → 견적 표시다. 가격/주기/결제수단을 변경하면 기존 의도를 폐기하고 새 견적·동의를 받는다. 동일 선택은 유지한다. 준비만 여러 개 있어도 과금하지 않는다. 400 UNSUPPORTED_PLAN, 409 ALREADY_SUBSCRIBED·PAYMENT_PENDING, 503 SALES_UNAVAILABLE는 각각 선택 복귀·현재 조회·판매 중단이다. 201 유실은 01 result부터 확인한다. 목은 begin 전에 가상 입력을 검사한다. 운영은 결제수단을 받지 않고 P부터 발급해 검증을 그 주문에 묶는다. 02 전 화면 가격은 안내이며 02 이후에는 응답 총액·월 환산·통화·기간을 다시 보여 주고 이 견적에만 최종 동의를 받는다. 02의 응답에 내부 priorDeclines는 싣지 않는다. 예전 견적의 재생도 현재 판매 허용 표지가 아니다.

<a id="api-subscription-03"></a>
## API-SUBSCRIPTION-03 — 검증된 결제 결과로 구독 확정

- **연결 요구·관계:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
- **HTTP:** `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents/:purchaseId/confirmation` · ProductSubscription · draft · `onehand.subscription.purchaseCommit.{outcome}`

**신규 E · PurchaseCommit**. 검증 뒤 표시한 동일 견적·현재 기간의 요약에서 사용자가 최종 신청할 때만 실행한다.

| DTO와 위치 | 필수 필드·타입·출처 | 동작 |
| --- | --- | --- |
| PurchaseCommitRequest path | purchaseId:I | 02로 받은 같은 W·M·A의 P |
| body | confirmed:true 리터럴, providerProof:string | 승인 의사와 공급자의 일회용 불투명 무과금 확인 자격. 상한 2048, 1자 이상 URL 비예약 ASCII 중 승인한 공급자 전용 문법만 허용, 숫자만·카드 형식·공백·패딩 금지 후보. 실제 문법·수신 방식은 Q-027 선행. 인증 원문·카드 정보·목 문자열·임의 성공 주장은 증거가 될 수 없다 |
| 202 PurchasePending | purchaseId:I, status='confirming' | 진행/불명 관찰. 최종 K 성공이 아니며 대사 전 새 실행 불가 |
| 200 PurchaseCommitResponse | purchaseId·subscriptionId·receiptId:I, status='applied' | 같은 W의 확정 P·S·R. 원 등록 성공과 최신 사용권 판단 분리 |

1. [결제 경계](../DB-SCHEMA/SUBSCRIPTION.md#settlement) 전체를 적용한다. 현재 권한과 K를 먼저 본다. 이미 허가·종결된 같은 명령은 추가 proof를 사용하거나 과금하지 않는다. 본문 재전송에 의존하지 않고 GET으로 복구한다. 다른 proof 입력이 기존 주문의 결제수단을 바꾸지 않는다. 신규만 무과금 증거 검증 → T에서 대상·가격·시계·세대·단일 주문을 재확인하고 허가 → 원 허가 commit 응답을 직접 받은 호출이 송신 직전 재검사 후 T 밖에서 최대 한 번 실행 → 서버의 최종 확인 → 로컬 T의 S/R·P·K·이력 확정이다.
2. 실행 전 proof 부족/불일치는 400 PAYMENT_PROOF_INVALID, 가격 변경·기한 경과는 409 QUOTE_CHANGED·INTENT_EXPIRED. 원 준비를 다시 살리지 않는다. 허가 뒤 확인 가능한 미결은 202, K조차 확인할 수 없으면 503 RESULT_UNKNOWN이다. 확정된 최종 거절/영구 미사용만 422 PAYMENT_DECLINED 또는 409 PAYMENT_UNUSED다. 미결 시 01 result/current만 확인한다. commit이 입증된 뒤 접근을 잃으면 응답을 숨기며 확정 원본은 보존한다. 허가 전 외부 검증 장애는 502 EXTERNAL_UNAVAILABLE, 원 허가가 없음을 확인하고 동일 견적과 원 방문이 유효할 때만 새 검증과 사용자 확인부터 다시 한다. 이미 허가된 키의 형식상 유효한 재도착에는 proof의 교환·갱신이 없다.
3. 구매·영수증 재조회에 성공해야 성공 안내를 한 번 표시한다. P.id를 mock requestId에 대응시키고 S.id·R.id·양쪽 P.id와 기간·금액을 전부 대조한다. GET 실패나 stale 응답은 03 재전송 사유가 아니다.

<a id="api-subscription-04"></a>
## API-SUBSCRIPTION-04 — 미확정 구매 의도 취소

- **연결 요구·관계:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
- **HTTP:** `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents/:purchaseId/cancellation` · ProductSubscription · draft · `onehand.subscription.purchaseCancel.{outcome}`

**신규 T · PurchaseCancel**. 확인 단계 취소·카드/주기 변경·창 닫기에서 유효한 미실행 의도만 폐기한다. 02 이전 닫기는 로컬이다.

| DTO와 위치 | 필수 값 | 의미 |
| --- | --- | --- |
| PurchaseCancelRequest path | purchaseId:I, **Body: 없음** | 같은 원 M·A의 현재 O. query 없음 |
| 200 PurchaseCancelResponse | purchaseId:I, status='cancelled' | 해당 READY→ABORTED와 DROP_PURCHASE 결과 |

O와 원 결과 확인 → 미사용 P 조건부 폐기·이력 공동 확정 → 확인 체크·공급자 임시 입력 폐기다. 공급자 UI에서 돌아와도 별도 승인 권한이 없다. 해당 P에 03이 선점되면 409 PAYMENT_PENDING, 해당 P 기확정은 409 ALREADY_SUBSCRIBED, 만료·다른 키 폐기는 409 INTENT_EXPIRED·STATE_CONFLICT다. 결과 유실은 같은 키로 01을 확인한다. 외부 승인 취소·환불이나 구독 삭제는 수행하지 않는다. 해당 P 자체가 이미 DECLINED이면 다른 키의 폐기는 409 STATE_CONFLICT다.

<a id="api-subscription-05"></a>
## API-SUBSCRIPTION-05 — 기간 말 해지 의도 준비

- **연결 요구·관계:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
- **HTTP:** `POST /api/workspaces/:workspaceId/product-subscription/cancellation-intents` · ProductSubscription · draft · `onehand.subscription.cancelIntent.{outcome}`

**신규 T · CancellationIntent**. 활성 S에서 영향 안내→유지 제안→사유 선택 후 최종 확인 버튼을 누를 때 시작한다. 단순 열기·혜택/일시 정지 안내·뒤로·같은 이유 다시 선택은 호출하지 않는다.

| DTO와 위치 | 필수 필드·타입 | 출처와 조작 |
| --- | --- | --- |
| CancellationIntentRequest body | subscriptionId:I, reason:Reason | 01에서 읽은 S와 선택한 사유. FE가 구독 snapshot·예상 판·종료일을 보내지 않는다 |
| 201 CancellationIntentResponse | cancellationIntentId:I, subscriptionSnapshot:Subscription, reason:Reason, effectiveAt:D, preparedAt·expiresAt:T | C와 불변 S→P로 만든 당시 active 구독, 사유·종료일·준비 및 마감. 예약 ID 없음 |

Reason은 `missing-features`, `no-work`, `hard-to-use`, `forgot-trial`, `too-expensive`, `inactive-business` 중 하나다. 하이픈을 밑줄로 바꾸고 ASCII 대문자로 변환한 DB enum과 1:1이다. 기타 문자열·번역문·빈 값은 400이다. 현재 O·K→S와 R·기간·선예약 확인→C·PREPARE·이력 공동 확정이다. 404 타 W·대상 없음, 409 PERIOD_ENDED·ALREADY_SCHEDULED면 최신 01로 복귀한다. 사용자가 확인한 S/가격/기간과 다른 snapshot이면 06을 호출하지 않고 다시 읽는다.

<a id="api-subscription-06"></a>
## API-SUBSCRIPTION-06 — 기간 말 해지 예약 확정

- **연결 요구·관계:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
- **HTTP:** `POST /api/workspaces/:workspaceId/product-subscription/cancellation-intents/:intentId/confirmation` · ProductSubscription · draft · `onehand.subscription.cancelCommit.{outcome}`

**신규 T · ScheduleCancellation**. 같은 최종 확인 동작의 연속이다. 같은 방문에서 여전히 같은 의사와 대상이 유지될 때만 05 성공 뒤 06으로 이어간다. 별도 사용자 단계나 확인 없는 자동 예약을 만들지 않는다.

| DTO와 위치 | 필수 필드·타입 | 출처와 조작 |
| --- | --- | --- |
| ScheduleCancellationRequest path | intentId:I | 05의 cancellationIntentId. 확정 예약 ID와 다르다 |
| body | confirmed:true | 명시 확인만 유효. reason·판본·변경 날짜 금지 |
| 200 ScheduleCancellationResponse | cancellationId·subscriptionId·cancellationIntentId:I, requestedAt:T, effectiveAt:D, status='scheduled' | 확정 C의 새 예약 ID와 원 대상·준비 ID, 예약 시각과 기존 기간 경계 |

원 실행 세대·결과 확인 → 잠근 C와 현재 불변 S/P·R·사유·기한·미예약 조건 재비교 → C 전이와 K·이력만 확정한다. 중간 오류는 C 준비 유지, 409 SNAPSHOT_CHANGED·INTENT_EXPIRED·PERIOD_ENDED·ALREADY_SCHEDULED는 현재 조회 후 재판단이다. 다른 Owner가 먼저 예약했다면 그 결과를 자기 성공으로 표시하지 않는다. 외부 예약이 필요한 모델은 503 SALES_UNAVAILABLE로 사전 차단한다. 200 뒤 01의 S·예약·종료일과 원 06을 맞추고 의견으로 이동한다. 조회 실패는 동일 예약 확인만 한다. 08 실패·건너뛰기와 무관하게 S/R과 예약이 남는다. 목의 JSON.stringify 전체 비교는 서버 계약의 직렬화 규칙이 아니다. 계약은 준비 때의 불변 원본 필드와 C.snapshotHash를 모두 비교하고 현재 기간·예약 여부와 실행 주체는 별도로 검사한다. 그 사이 현재 feedbackId가 생겼으면 이미 응답한 상태만 보여 준다.

<a id="api-subscription-07"></a>
## API-SUBSCRIPTION-07 — 미확정 해지 의도 취소

- **연결 요구·관계:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
- **HTTP:** `DELETE /api/workspaces/:workspaceId/product-subscription/cancellation-intents/:intentId` · ProductSubscription · draft · `onehand.subscription.cancelAbort.{outcome}`

**신규 T · AbortCancellation**. 확정 전 실제로 발급된 C가 있을 때만 닫기·다른 사유 선택 등에 사용한다. 사유 화면에서 유지 제안으로 돌아갔다가 같은 사유로 재시도하면 기존 준비를 유지한다.

| DTO와 위치 | 필수 값 | 의미 |
| --- | --- | --- |
| AbortCancellationRequest path | intentId:I, **Body: 없음** | 준비 C.id 한 건, query 없음 |
| 204 | **Body: 없음** | DROP_CANCEL 성공, 응답 파싱 없음 |

원 M·A의 현재 O·원 결과 확인 → 마감 전 READY만 ABORTED와 K·이력 공동 확정. 해당 C가 이미 예약되었으면 409 ALREADY_SCHEDULED, 만료·이미 폐기는 409 INTENT_EXPIRED·STATE_CONFLICT다. 204를 잃으면 01 result의 applied·204·null을 확인하고 01 current로 복귀한다. 예약 철회·의견 취소·기존 구독 종료 의미가 없다. 다른 C가 예약돼 있어도 해당 미확정 C를 버릴 수 있으며 06과 같은 S 키로 순서를 정한다.

<a id="api-subscription-08"></a>
## API-SUBSCRIPTION-08 — 해지 의견 독립 제출

- **연결 요구·관계:** [REQ-SUB-004](../../FUNCTIONAL_SPEC.md#fn-req-sub-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-004)
- **HTTP:** `POST /api/workspaces/:workspaceId/product-subscription/cancellations/:cancellationId/feedback` · ProductSubscription · draft · `onehand.subscription.feedback.{outcome}`

**신규 T · CancellationFeedback**. 06 확인 뒤 설문 또는 예약된 구독의 의견 다시 열기에서 한 번 제출한다. 미응답 닫기는 미호출이다.

| DTO와 위치 | 필수 필드·타입 | 출처와 조작 |
| --- | --- | --- |
| CancellationFeedbackRequest path | cancellationId:I | 확정 예약 C.cancellationId |
| body | answer:string | ECMAScript trim 후 1~2000 UTF-16 단위. 내부 공백·CR/LF·탭·대소문자·결합문자 유지, HTML로 렌더링하지 않는다 |
| 201 CancellationFeedbackResponse | feedbackId·cancellationId·subscriptionId:I, createdAt:T | F와 예약·구독, 최초 제출 확정 시각. 본문은 반환하지 않는다 |

빈 값과 공백만 있거나 2001 단위는 400 field=answer, 내부 공백도 센다. 한글/일본어 BMP 2000개·보조 문자 이모지 1000개는 경계 안, 결합형은 코드 단위 그대로 센다. 잘못된 UTF-8·NUL·고립 surrogate는 거절한다. textarea의 실제 편집값을 읽고 직렬화 전 정규화한 문자열을 동일 지문과 F에 사용한다. DB btrim·char_length만으로 판단하지 않는다.

O·예약·원 결과 확인 → 유효 답변과 대상의 T1 결합 → T2에서 같은 원 자격·기한·예약·미제출 확인 후 F와 K·이력 확정. 409 FEEDBACK_EXISTS는 선확정 재조회, 409 IDEMPOTENCY_MISMATCH는 원 키 조회다. 503 이후 원문은 같은 허용 방문에서 유지한다. 현재 F.id와 예약·S가 일치하면 thanks, 다른 F가 먼저 저장되면 별도로 알려 준다. 실패·이탈 뒤 다시 06을 실행하지 않는다. 메일·외부 설문 전송은 없다. 이미 닫힌 08은 EXPIRED→409 INTENT_EXPIRED, CONFLICT→409 STATE_CONFLICT다. 새 T1 전에 이미 F가 있으면 409 FEEDBACK_EXISTS, T1 뒤 선점되면 종료 기록과 함께 409 STATE_CONFLICT로 일관되게 반환한다. 유실된 실행 자격으로 다시 제출하지 않는다.

<a id="errors"></a>
## 오류·보안·관측과 화면 복귀

신형 오류는 `{statusCode,error,message?,field?,retryable?}`다. 필수 HTTP 정수와 허용 code 문자열, 선택 안전 문구·요청 DTO 필드명·동일 행동 재시도 가능 boolean이다. body에 null·업무 원문·제출 키를 싣지 않는다. 01~08 전부에서 아래 공통 분기와 각 절의 업무 오류를 함께 적용한다. 미등록 code·구형 Nest/DomainError·응답 파싱 실패도 adapter가 [C05](COMMON.md#errors)의 오류 종류와 확정 여부로 분리한다.

| status / error | 판단·수준 | 사용자 복귀 |
| --- | --- | --- |
| 400 VALIDATION_FAILED, INVALID_RELATION, UNSUPPORTED_PLAN, PAYMENT_PROOF_INVALID / 413 REQUEST_TOO_LARGE / 415 UNSUPPORTED_MEDIA_TYPE | 구조·필드·무과금 증거 검증, debug 또는 warn | 값 노출 없는 오류와 해당 필드. 권한 유지 시 안전한 로컬 입력만 보존. 검증 실패로 과거 요청이 무효화되지 않는다 |
| 401 AUTH_REQUIRED, SESSION_EXPIRED / 403 FORBIDDEN / 404 NOT_FOUND | 인증·회수·기능 거절 warn, 타인/타 공간/부모 불일치 은닉 info | 이전 조회·키·민감 메모리 격리, 안전한 로그인/설정 복귀. 존재 판별용 상세 차이 금지 |
| 409 REVISION_CONFLICT, STATE_CONFLICT, ALREADY_SUBSCRIBED, INTENT_EXPIRED, QUOTE_CHANGED, SNAPSHOT_CHANGED, PERIOD_ENDED, ALREADY_SCHEDULED, FEEDBACK_EXISTS | 판본·상태·기한 warn | 현재 소속과 01 재확인, 사용자의 새 선택 전까지 변경 금지 |
| 409 IDEMPOTENCY_MISMATCH, OPERATION_PENDING, PAYMENT_PENDING / 410 RESULT_EXPIRED | 다른 입력 warn, 접수·경합·보존 종료 info | 원 요청 확인. 이미 허가한 03의 같은 명령은 202 관찰 가능. 기한 후 새 실행 불가 |
| 422 PAYMENT_DECLINED / 409 PAYMENT_UNUSED | 검증된 미과금 종결 info | 결제 상태와 현재 구독 조회 뒤 새 의도 선택 가능 |
| 429 RATE_LIMITED / 502 EXTERNAL_UNAVAILABLE / 503 SALES_UNAVAILABLE, RESULT_UNKNOWN, TEMPORARILY_UNAVAILABLE / 500 INTERNAL_ERROR | 일시 제한 warn, 외부·내부 실패 error | 제한/서비스 준비/결과 불명 구별. 불명은 GET 확인과 대사, 5xx·시간 초과·단절은 미확정 증거가 아님 |

예상 취소는 debug, 성공·재생·진행은 info, 미결 장기화·무결성 위반은 error다. 위 각 API의 event key에서 작업 뒤 접미사는 succeeded·failed·replayed·pending 중 실제 분기만 쓴다. 01은 읽기 성공·실패만, 확인 조회가 업무를 재생하지 않는다. 별도 `onehand.subscription.reconciliation.observed`는 시스템 판정 관찰이다. application logger port → infrastructure 구조화 기록에 서버 request ID, 작업명·결과 분류·안전한 오류 code·시간·재시도 가능 여부·공급자 환경 구분·허용한 불투명 내부 상관 ID만 남긴다. 트랜잭션 실패·확정·대사는 별도로 구분한다. 진단 실패로 업무를 반복하지 않는다.

TLS·보관 암호화·최소 권한을 적용한다. 프록시·APM·세션 재생·분석·브라우저 캐시·query devtools·오류 보고·일반 로그에서 raw URL/경로 ID·본문·이름·사유·답변·결제 식별자·금액·proof·세션·인증·쿠키·원 키·지문·stack·공급자 원문을 제거한다. 카드와 CVC는 운영 앱의 DOM/React state·서버·DB·로그·URL·이력·클립보드에 수집하지 않는다. 공급자 격리 입력과 승인된 origin·발신 창·메시지 형식·주문 결합을 검증하고 원시 메시지를 신뢰하지 않는다. proof는 요청 중 최소 메모리에서만 다뤄 완료·취소·이탈·오류에 폐기한다. Referrer-Policy no-referrer, 승인된 프레임/통신 대상만 허용, 동적 HTML·임의 redirect 금지. 검증 없는 SDK·임의 공급자 fallback은 차단한다. 악의적 요청에 카드 값이 들어올 가능성까지 없앨 수는 없다. 수신 전 구간의 본문 기록·검증 오류 값 반사를 끄고 허용 형식 외 입력은 저장·공급자 전달 전에 거절한다. 일회용 자격처럼 생긴 임의 문자열은 형식 검사만으로 카드 자료가 없음을 입증할 수 없다. 발급자·수신처·환경·주문·유효창을 승인된 검증 수단으로 확인할 수 없는 입력을 공급자 승인 경로로 전달하지 않는다. 제한·거절은 본문 기록 전부터 적용한다.

<a id="lifetime"></a>
## FE 입력 수명과 전환

1. **진입**. 공개 /pricing의 billing과 보관한 선택은 /preview/subscription에서 확인한다. 선택 유실은 요금 화면 복귀, 미로그인은 publicIntentId와 로그인, 유효 선택과 로그인·W가 있으면 plan·cycle만 설정으로 전달한다. 공개 가격·고객 청구서·Business 안내에서 가입을 자동 확정하지 않는다. route-boundaries의 무공간·온보딩·초대 차단 뒤 `/app/settings/subscription`, `/app/pending/subscription`은 search/hash/state 보존 replace다. SettingsNavigation은 메뉴 이동, 좌석 안내의 팀 링크는 다음 화면이다. 계정 메뉴의 비초대·공간 있음 분기와 setup-dashboard의 trialVisible 배너도 pending 별칭으로 진입한다. 배너 닫기는 로컬 상태이고 실제 구독·체험·결제 증거가 없다. 이 경로는 목적지에서 01을 새로 읽는다.
2. **주소**. [SubscriptionPage](<../../../../FE/user-web/src/pages/subscription/index.tsx>)의 plan은 starter/professional/business, cycle은 monthly/yearly 각 독립 0..1, 기본 professional/yearly다. 중복·대소문자 오류·빈 값과 workspaceId/userId/subscriptionId/requestId/receiptId/card/payment가 한 번이라도 있으면 패널 대신 오류다. 복구는 위 예약 키와 plan/cycle을 전부 지우고 나머지 search·hash·state를 보존하는 replace와 소유 초점 복귀다. 현행 기타 키 무시는 허가 근거가 아니다. productSubscriptionReturn은 actorId=preview.session.id, 같은 W와 정확한 /preview/subscription만 확인한다. live는 허용된 비민감 query·hash·state만 이관하고 동일 원 방문·로그인·소속의 메모리 인계까지 검사해 이전 방문/타 공간의 복귀·민감값 전파를 차단한다.
3. **준비**. provider의 목 store는 같은 문서에서 세션이 바뀌어도 W 원본을 유지하고 Reset/새 문서에서 초기화된다. 실제 서버 원본·언어 선호와 독립이다. query key에는 모드·계정·로그인 세대·W·M·판·방문과 조회 종류만 넣고 일반 current의 같은 요청만 합친다. 01 result는 캐시·병합 없이 요청 단위로 확인한다. 최초 로딩·빈 상태·권한 거절·오류·새로고침을 나눈다. 목은 networkMode always, retry=false, gcTime=0, reconnect/window focus 자동 refetch 없음, idle 성공과 readVersion=store.version일 때만 변경한다. 이전 자료나 placeholder로 실행하지 않는다. 명시 재조회 중 모달의 안전한 초안은 유지하되 입력/제출과 옛 Retry를 막는다.
4. **구매 초안**. [usePersonalName](<../../../../FE/user-web/src/features/account-settings/data/profile-context.ts>)은 목 profile 조합 또는 세션 이름이다. live의 [SETTINGS-08](SETTINGS_API.md#api-settings-08) view=name과 X-Profile-View=name의 displayName·revision만 소비한다. 열 때만 이름을 복사한다. firstName/lastName 각 120이면 공백 포함 최대 241 UTF-16, input maxLength=100은 기존 프로그램 초기값을 검증하지 않는다. 늦은 이름·언어 변경으로 덮거나 자동 절단·프로필 역저장하지 않는다. 빈 값·실패·공급자 입력 한도 초과는 자동 전달 없이 사용자가 확인·직접 편집한다. 동의와 공급자 경계 확정 전 명의 자동 전송 금지.
5. **목과 live 차이**. 현행 [검사 함수](<../../../../FE/user-web/src/features/product-subscription/model/card-input.ts>)는 번호 공백 제거 후 ASCII 13~19자리와 Luhn → 이름 trim 비공란 → 두 자리 월 01~12와 두 자리 연도(슬래시 전후 공백 허용) → CVC 3~4자리 → 2000+연도, 다음 달 1일 브라우저 현지 0시부터 만료 순이다. input 한도 이름/번호/유효기간/CVC는 100/23/7/4다. 목 UI는 React 로컬 원문·끝 네 자리 표시, 저장소는 fixture만 검사한다. 카드 만료의 기본 new Date()와 구독 고정 시계가 다르다. 목 체크박스·verification은 승인 증거가 아니다. live는 이 component의 카드 수집 부분을 격리형 입력으로 대체한다. 현재 플랜 카드 월 $25/$39/$79와 Tax/Seat $10, 연 절약 $48·갱신·혜택·할인·프로모션·지원·결제수단 관리·업그레이드·주기 전환·해지 철회 문구는 판매/실행 근거가 아니다.
6. **의도와 지연**. 최초 유효 제출 시 동기 잠금으로 입력·상위 ID·k·방문을 고정한다. click/Enter·같은 탭 중복은 하나만 통과한다. 같은 주기·같은 사유는 기존 입력을 유지한다. 카드 편집·플랜/주기·사유 변경은 이전 의도를 폐기하고 새 명령으로 분리한다. 02/05가 도착하기 전 닫혀도 지연 준비는 과금/예약을 못 한다. 원 ID가 돌아와도 옛 방문에서 03/06을 연쇄 실행하지 않는다. 원 k로 상태를 확인한 뒤 같은 권한에서 명시 폐기하거나 마감을 기다린다. 이미 보낸 03/06은 지연 성공할 수 있다. 04/07 선확정이나 미허가·미적용 상태로 마감했음을 입증해야 이전 요청의 효과를 배제한다. 허가된 03은 견적이나 proof의 시한이 지나도 외부 승인과 늦은 결과 수습이 남을 수 있다. 이전 확인을 무시하고 새 확인을 자동 발행하지 않는다. 목의 확인 취소·플랜 복귀는 요청/체크만 지우고 같은 모달의 가상 입력은 유지한다. 새 카드 편집은 editPayment에서 기존 의도부터 해제한다. live는 이전 proof를 버리고 격리 입력으로 돌아간다. 현재 선택 변경 중에는 이전 제출의 성공·실패가 새 선택에 붙지 않게 한다. W 안의 기확정 사실은 별도 current에서 반영한다.
7. **의견**. 목은 유효 제출 뒤 실패하면 같은 값 Retry, 답 변경은 옛 요청 포기와 새 의도다. live에서는 아직 보내지 않은 보정안과 원 제출을 분리한다. 08 T1 실패는 결합 없음, T2 실패는 bound 유지다. canResume=true여도 원 k·같은 정규 답·원 자격·기한과 사용자 재시도가 모두 필요하다. 보정안은 원 성공/종료를 먼저 대조하고 고정된 옛 입력을 새 입력으로 몰래 바꾸지 않는다. 접수 전 지연·unobserved·무효인 새 요청·다른 탭은 기존 요청을 취소하지 않는다. 원문 유실 시 결과만 확인하고 BOUND는 마감한다. 제출 전 취소·의견 창 닫기는 예약을 바꾸지 않는다. 목 openFeedback와 reload는 feedback.answer를 읽지만 thanks에 다시 표시하지 않는다. live adapter는 예약 ID·S와 ownerState.feedbackId로 응답 여부를 분기하고, 신규 완료는 원 08의 F.id까지 일치시킨다. 답변이나 mock requestId를 만들어 채우지 않는다.
8. **성공과 복구**. API별 결과를 먼저 확정 표시용 메모리로 분리한다. 03·06·08 뒤 current를 즉시 무효화하고 재조회한다. current GET만 실패하면 reloading→reload-error 또는 feedback-reload-error에서 **GET만** 재시도한다. 02·05 유실도 동일 키 result로 ID를 복구하며 보존된 같은 방문·대상·의사 없이는 다음 변경을 시작하지 않는다. 재진입 시 current의 S·R·예약·F 존재와 paymentPending을 우선한다. 재인증 뒤 실행 세대가 다르면 원 확정의 실행 재개는 불가하다. 현재 자격으로 본인의 미사용 준비를 폐기하는 04·07은 별도 명령이다. 원 키/입력·proof를 영구 웹 저장소에 넣지 않는다. 읽기 실패로 무관한 장부·고객 청구·프로필을 갱신하지 않는다.
9. **방문과 초점**. useSubscriptionEntry는 router location.key·preview revision·contextRevision·epoch·AbortController, 두 흐름은 latest ref·단계 epoch·요청 객체를 확인한다. 실제 router 통지 즉시 중단, 같은 URL POP도 이전 controller를 재활용하지 않는다. live에서도 AbortSignal을 요청까지 전달하고 reset/publish·이전 성공/오류/finally/알림·추천/영수증 dialog의 낡은 callback을 버린다. Abort는 서버 rollback 증거가 아니다. 언어 ko 기본·ja·en 전환은 초안·단계·사유 ID·통화/UTC 일자를 유지한다. 목은 en-US USD 표시와 locale별 UTC 날짜다. 컴포넌트 로컬 폼이 현재 근거이며 복잡한 live 검증은 RHF/Zod 지침과 격리 입력 경계를 다시 대조한다.
10. **조작·시험**. composition 중·compositionend 직후 microtask·229 제출을 막고 Back/닫기에서 잠금을 해제한다. textarea Enter는 줄바꿈, Ctrl/Meta+Enter만 명시 제출이다. 첫 오류 필드와 label·aria-invalid·설명·alert/status, 확인창 안 현재 조회 Retry, 소유한 초점만 실제 trigger/현재 영수증 행/Retry/제목으로 복귀, 살아 있는 외부 초점 유지, Tab·Escape·버튼 type·아이콘 이름·터치·좁은 폭·확대·동작 줄이기를 확인한다. 표 형식으로 바뀌면 머리글도 검증한다.
11. **전환**. 목 normal/slow/denied/read-error와 verification-error, save-error, after-save-read-error, cancel-error·cancel-read-error, feedback-error·feedback-read-error를 각각 검증·쓰기·저장 후 읽기 실패로 분리한다. 전역 write-error와 시나리오 변경도 검사한다. live는 requestId를 임의 목 ID로 만들지 않고 03/P, 06/C, 08/F와 원 키로 인과를 확인한다. 카드 입력·실결제·저장 자료 자동 fallback, 이중 쓰기·실데이터 fixture 변환은 금지한다. live 오류 모델/response mapper와 DB를 함께 준비한 뒤 승인된 모드만 전환한다.
12. **주석·품질 인계**. [C10](COMMON.md#comments)에 따라 BE class/interface `// 역할 : ...`, controller `// API : ...`, 한 줄 mapper 포함 함수 `// 기능 : ...`를 선언·데코레이터 위에 둔다. 권한·선점·외부 확인·최종 저장·조회 복구에는 번호 주석을 둔다. FE 컴포넌트·hook·handler·adapter 등 이름 있는 함수 바로 위 한글 `// 기능 : ...` 한 줄, 복합 단계 번호, 비자명한 제약 `// 이유 : ...`와 소유값 `// 의미 : ...`를 적용한다. 부작용·분기 callback은 이름을 붙인다. 직접 console.log·개발 제어 노출 금지. DB 사전의 한글 Prisma 설명과 실제 SQL COMMENT까지 후속 검증한다.

<a id="review-contract"></a>
## 경합·응답 유실과 화면 재인가

[DB 상태표와 잠금](../DB-SCHEMA/SUBSCRIPTION.md#review-invariants)을 적용한다. 아래는 이미 공통 문법을 통과한 요청이다. 401/403과 타 공간·타 준비자 404를 우선하고 허용되지 않은 대상의 존재·진행·중복을 공개하지 않는다. 같은 W/M이라도 A가 다르거나 중복이면 중지한다. 신뢰할 수 없는 저장 상태는 503 RESULT_UNKNOWN이다.

| 경계 | 우선 확인과 반환 | 후속 동작 |
| --- | --- | --- |
| 01 result 및 02~08 재도착 | 원 주체의 K가 종결 재생 기한 밖이면 입력을 대조하지 않고 410. 안쪽에서 다른 작업·대상·결합은 409 IDEMPOTENCY_MISMATCH. 현재 증거 검증 불능이면 실행 금지 | GET은 보존 중인 원 결과가 증명될 때만 제공한다. 원 키까지 없으면 current로 확인 가능한 사실에 한정한다. 02/05의 미사용 준비 ID 목록·원 사유·원 답을 current에 복원하지 않는다 |
| 02/03 가격 변경과 두 견적 | 현재 판매 금지·기준 부재 503 SALES_UNAVAILABLE. 새 03에서 같은 W 선확정 S는 409 ALREADY_SUBSCRIBED, 미결 선점은 409 PAYMENT_PENDING. 미사용 기한 경과 409 INTENT_EXPIRED. 준비 뒤 다른 주문의 최종 무효과 종결 또는 가격판 변경은 409 QUOTE_CHANGED | 원 허가 전만 새 견적·금액 재확인. 다른 P의 미확정 준비를 임의 폐기하지 않는다. 판매 기준은 확인하는 T마다 잠근 뒤 다시 읽고 과거 P를 수정하지 않는다 |
| 03 동일 키 | 형식과 confirmed·P가 같으면 이미 허가한 K의 결과만 본다. 형식상 유효한 다른 proof도 기존 결제수단 교체나 재실행에 쓰지 않는다. PENDING은 202, APPLIED는 200, CLOSED는 422 또는 409 | 프록시·클라이언트·서버 모두 자동 승인 재전송 금지. 최초 증거 검증에도 PAN/CVC·임의 token을 echo·기록하지 않는다. 비정상 전송은 경계에서 즉시 폐기한다 |
| 03 다른 키, 같은 대상 | 허가 진행/성공은 위 W 검사, 이미 폐기 또는 최종 거절한 P는 409 STATE_CONFLICT. 새 03·06에 원 준비 로그인·소속 판이 맞지 않으면 현재 O라도 409 REVISION_CONFLICT | 외부 무과금 검증 뒤에도 원 키·W·대상·판을 다시 읽는다. 선행 결과가 생겼으면 그 상태대로 종료한다. 미관찰 뒤 다른 키를 발급해 자동 승인하지 않는다 |
| 03 허가와 응답 유실 | 허가 commit 응답이 없으면 외부 송신 0회. 원 주문을 확인해 진행이면 202, 이미 종결이면 해당 결과, 확인 자체 실패면 503 RESULT_UNKNOWN. 외부 호출 후 로컬 저장 응답 유실도 같은 관찰 | K=PENDING 확인은 송신권을 되살리지 않는다. 확인 전후의 사용자 회수는 결과 노출 차단, 시스템은 주문별 증거만 수습한다. HOLD에 실제 승인 증거가 있어도 01은 미결만 표시한다 |
| 04/07 폐기, 05/06 예약 | 같은 키 재생 우선. 다른 P/C가 먼저 확정됐어도 자기 READY에 대한 단순 폐기는 가능하다. 해당 준비가 이미 ABORTED면 새 03/06·재폐기는 409 STATE_CONFLICT. 자기 C 예약 후 새 06/07은 409 ALREADY_SCHEDULED | 06에서 현재 기간 종료와 C 마감 동시 도달 시 PERIOD_ENDED 우선. 07로 예약을 취소하지 않는다. 기간 말 외부 갱신 중단 필요 여부를 입증할 수 없다면 06을 닫고 02에서부터 해당 판매를 허용하지 않는다 |
| 08 늦은 요청 | 접수 전 타 F 선확정, 접수 후 선확정, 접수 후 실제 기한 도달을 08의 세 오류로 구분한다. 마감 전 원 세대 영구 실효는 CONFLICT, 조회 장애는 미결 유지 | BOUND가 닫히지 않았고 현재 재개 조건을 못 갖춘 동일 요청은 409 OPERATION_PENDING, 비교 근거 손상은 503이다. GET은 마감하지 않는다. 응답 원문 파기 뒤에는 원 키를 이용한 답변 일치 검사도 지원하지 않는다 |

**사용자에게 보이는 결과**

- 목의 저장소 버전을 비동기 read 뒤에 붙이는 방식은 live의 관찰 순서를 보장하지 않는다. GET 시작 시 방문·인증 문맥·현재 조회 순번을 고정하고 변경 시작과 확정 시 이전 읽기를 무효화한다. 새 순번의 조회만 게시하며 성공 직후 GET은 이전 진행 GET에 합치지 않는다. 언어 전환은 명령 재생 사유가 아니다. 01의 대상과 금액·기간·현재 상태 불일치는 완료 알림을 막고 원 결과와 현재 조회를 별도로 확인한다.
- 목의 trial/active 표시 분기와 달리 live는 접근 거절·오류, 미구독, 승인 확인 중, 기간 내, 기간 경과를 분리한다. paymentPending이면 다시 결제할 수 없고 구독 없음만으로 무료 체험 상태를 증명하지 않는다. reader는 진행 여부를 추측하지 않는다. periodElapsed와 예약 이력은 함께 표시 가능하다. 기간 경계에 새 01로 확인하기 전에는 이전 값으로 예약하지 않는다. 사용권 실제 회수나 재가입을 유도하지 않는다.
- 목 영수증 열기는 기존 행을 로컬로 복사한다. live에서는 열 때와 백그라운드·페이지 기록에서 돌아올 때 먼저 숨기고 01 current 재인가 후 같은 S·R과 현재 권한의 필드만 표시한다. 열린 동안 접근 변경 신호·인증 유효창 종료·전환·확인 실패 시 즉시 가리고, 승인된 최대 재검사 간격에 다시 확인한다. 간격·노출 허용 시간은 Q-003·026 전환 조건이다. 마지막 서버 검사 후 다음 확인까지의 무통지 회수, 이미 전송된 데이터의 회수는 보장하지 않는다. 별도 영수증 URL·조회 API가 없다.
- 08의 미송신 초안은 수정 가능하다. 송신 후에는 원 입력과 보정안을 분리하고 원 키 결과를 먼저 확인한다. unobserved·원 키 분실·탭 종료만으로 새 답을 자동 제출하지 않는다. 확인 불능이면 현재 제출 유무를 재조회하고 원 시도의 종료가 확인되기 전에는 같은 흐름에서 교체 완료를 약속하지 않는다. 다른 탭의 독립 제출은 선확정 한 건만 성공한다. F가 타인의 확정이라면 이미 응답한 사실만 알리고 자기 성공 알림을 내지 않는다. 모달 이탈은 서버 실행 취소가 아니다.

<a id="samples"></a>
## 연결 예시와 검산

모두 계약 설명용 합성 자료다. 서버 시각은 2024-02-08 UTC, 10분 창은 예시 전용이다. 위 B·W·M·판과 공통 header를 적용한다. k12·k15는 k2의 마지막 12자리만 각각 000000000012·000000000015로 바꾼 값이다. 쓰기 k는 Idempotency-Key, GET result k는 X-Subscription-Result다. GET은 전부 **Body: 없음**. 금액은 승인된 실제 요금이 아니다. J528-30은 같은 W의 별도 읽기 소속 M30=`20000000-0000-4000-8000-000000000030`, 판 1의 별도 로그인이다. J528-31은 원 Owner M·판 3과 미관찰 k31이다. J528-32는 W32=`10000000-0000-4000-8000-000000000032`와 그 공간 Owner M32=`20000000-0000-4000-8000-000000000032`·판 0, k32를 사용한다. k31·k32는 같은 키 형식의 마지막 두 자리를 각각 31·32로 둔다. 각 변경은 해당 자격과 새 X-Request-Id를 사용한다.

**J528-01** · 01 GET B?view=current · Body: 없음 · 200 최초

```json
{"access":"owner","subscription":null,"receipts":[],"cancellation":null,"ownerState":{"paymentPending":false,"ownPendingPurchaseId":null,"feedbackId":null}}
```

**J528-02** · 02 POST B/purchase-intents · k12 · 월 견적 요청

```json
{"plan":"starter","cycle":"monthly"}
```

**J528-03** · 02 201 · 임시 P0

```json
{"purchaseId":"50000000-0000-4000-8000-000000000007","quote":{"planId":"starter","cycle":"monthly","currency":"USD","priceVersion":"g79-starter-catalog2146","totalMinor":2500,"monthlyEquivalentMinor":2500,"periodStart":"2024-02-08","periodEnd":"2024-03-08"},"quotedAt":"2024-02-08T12:00:00.000Z","expiresAt":"2024-02-08T12:10:00.000Z","status":"ready","nextAction":"hostedVerification"}
```

**J528-04** · 04 POST B/purchase-intents/50000000-0000-4000-8000-000000000007/cancellation · k4 · Body: 없음 · 12:01 UTC에 폐기, 200

```json
{"purchaseId":"50000000-0000-4000-8000-000000000007","status":"cancelled"}
```

**J528-05** · 02 POST B/purchase-intents · k2 · 새 연 견적

```json
{"plan":"starter","cycle":"yearly"}
```

**J528-06** · 02 201 · P

```json
{"purchaseId":"50000000-0000-4000-8000-000000000001","quote":{"planId":"starter","cycle":"yearly","currency":"USD","priceVersion":"g79-starter-catalog2146","totalMinor":25200,"monthlyEquivalentMinor":2100,"periodStart":"2024-02-08","periodEnd":"2025-02-08"},"quotedAt":"2024-02-08T12:02:00.000Z","expiresAt":"2024-02-08T12:12:00.000Z","status":"ready","nextAction":"hostedVerification"}
```

**J528-07** · 01 GET B?view=result · k2 · 201 유실 후 200

```json
{"state":"applied","operation":"QUOTE","canResume":false,"executeUntil":null,"httpStatus":201,"result":{"purchaseId":"50000000-0000-4000-8000-000000000001","quote":{"planId":"starter","cycle":"yearly","currency":"USD","priceVersion":"g79-starter-catalog2146","totalMinor":25200,"monthlyEquivalentMinor":2100,"periodStart":"2024-02-08","periodEnd":"2025-02-08"},"quotedAt":"2024-02-08T12:02:00.000Z","expiresAt":"2024-02-08T12:12:00.000Z","status":"ready","nextAction":"hostedVerification"},"closure":null}
```

**J528-08** · 03 POST B/purchase-intents/50000000-0000-4000-8000-000000000001/confirmation · k3 · 12:03 UTC. proof는 문법 예시용 자리표시자다 실제 유효한 자격과 외부 증거를 가정한 설명에서만 다음 상태로 이어진다. 예시 문자열로는 승인하지 않는다. 허가 12:03:00.000, 외부 승인 12:03:30.000, 로컬 확정 12:04:00.000 UTC를 대입한다.

```json
{"confirmed":true,"providerProof":"opaque-example-never-valid"}
```

**J528-09** · 03 202 · 송신 뒤 확인 중

```json
{"purchaseId":"50000000-0000-4000-8000-000000000001","status":"confirming"}
```

**J528-10** · 01 GET B?view=result · k3 · 200, 송신 권한 없음

```json
{"state":"pending","operation":"BUY","canResume":false,"executeUntil":null,"httpStatus":null,"result":null,"closure":null}
```

**J528-11** · 03의 최초 확정 본문 200 · 동기 완료라면 202 대신 이 본문 한 번을 받는다

```json
{"purchaseId":"50000000-0000-4000-8000-000000000001","subscriptionId":"50000000-0000-4000-8000-000000000002","receiptId":"50000000-0000-4000-8000-000000000003","status":"applied"}
```

**J528-12** · 01 GET B?view=result · k3 · 200, 대사 완료 후에도 같은 최종 결과

```json
{"state":"applied","operation":"BUY","canResume":false,"executeUntil":null,"httpStatus":200,"result":{"purchaseId":"50000000-0000-4000-8000-000000000001","subscriptionId":"50000000-0000-4000-8000-000000000002","receiptId":"50000000-0000-4000-8000-000000000003","status":"applied"},"closure":null}
```

**J528-13** · 01 GET B · 200, 영수증 한 건

```json
{"access":"owner","subscription":{"id":"50000000-0000-4000-8000-000000000002","purchaseId":"50000000-0000-4000-8000-000000000001","quote":{"planId":"starter","cycle":"yearly","currency":"USD","priceVersion":"g79-starter-catalog2146","totalMinor":25200,"monthlyEquivalentMinor":2100,"periodStart":"2024-02-08","periodEnd":"2025-02-08"},"createdAt":"2024-02-08T12:04:00.000Z","status":"active"},"receipts":[{"id":"50000000-0000-4000-8000-000000000003","subscriptionId":"50000000-0000-4000-8000-000000000002","purchaseId":"50000000-0000-4000-8000-000000000001","totalMinor":25200,"currency":"USD","periodStart":"2024-02-08","periodEnd":"2025-02-08","createdAt":"2024-02-08T12:04:00.000Z","status":"recorded"}],"cancellation":null,"ownerState":{"paymentPending":false,"ownPendingPurchaseId":null,"feedbackId":null}}
```

**J528-14** · 05 POST B/cancellation-intents · k15 · 첫 준비

```json
{"subscriptionId":"50000000-0000-4000-8000-000000000002","reason":"no-work"}
```

**J528-15** · 05 201 · C0

```json
{"cancellationIntentId":"50000000-0000-4000-8000-000000000008","subscriptionSnapshot":{"id":"50000000-0000-4000-8000-000000000002","purchaseId":"50000000-0000-4000-8000-000000000001","quote":{"planId":"starter","cycle":"yearly","currency":"USD","priceVersion":"g79-starter-catalog2146","totalMinor":25200,"monthlyEquivalentMinor":2100,"periodStart":"2024-02-08","periodEnd":"2025-02-08"},"createdAt":"2024-02-08T12:04:00.000Z","status":"active"},"reason":"no-work","effectiveAt":"2025-02-08","preparedAt":"2024-02-08T12:05:00.000Z","expiresAt":"2024-02-08T12:15:00.000Z"}
```

**J528-16** · 07 DELETE B/cancellation-intents/50000000-0000-4000-8000-000000000008 · k7 · 12:06 UTC · 요청과 204 모두 Body: 없음. 이어 01 GET B?view=result · k7 · 200

```json
{"state":"applied","operation":"DROP_CANCEL","canResume":false,"executeUntil":null,"httpStatus":204,"result":null,"closure":null}
```

**J528-17** · 05 POST B/cancellation-intents · k5 · 새 사유

```json
{"subscriptionId":"50000000-0000-4000-8000-000000000002","reason":"too-expensive"}
```

**J528-18** · 05 201 · C

```json
{"cancellationIntentId":"50000000-0000-4000-8000-000000000004","subscriptionSnapshot":{"id":"50000000-0000-4000-8000-000000000002","purchaseId":"50000000-0000-4000-8000-000000000001","quote":{"planId":"starter","cycle":"yearly","currency":"USD","priceVersion":"g79-starter-catalog2146","totalMinor":25200,"monthlyEquivalentMinor":2100,"periodStart":"2024-02-08","periodEnd":"2025-02-08"},"createdAt":"2024-02-08T12:04:00.000Z","status":"active"},"reason":"too-expensive","effectiveAt":"2025-02-08","preparedAt":"2024-02-08T12:07:00.000Z","expiresAt":"2024-02-08T12:17:00.000Z"}
```

**J528-19** · 06 POST B/cancellation-intents/50000000-0000-4000-8000-000000000004/confirmation · k6

```json
{"confirmed":true}
```

**J528-20** · 06 200 · 예약 Z

```json
{"cancellationId":"50000000-0000-4000-8000-000000000005","subscriptionId":"50000000-0000-4000-8000-000000000002","cancellationIntentId":"50000000-0000-4000-8000-000000000004","requestedAt":"2024-02-08T12:08:00.000Z","effectiveAt":"2025-02-08","status":"scheduled"}
```

**J528-21** · 01 GET B?view=result · k6 · 200

```json
{"state":"applied","operation":"SCHEDULE","canResume":false,"executeUntil":null,"httpStatus":200,"result":{"cancellationId":"50000000-0000-4000-8000-000000000005","subscriptionId":"50000000-0000-4000-8000-000000000002","cancellationIntentId":"50000000-0000-4000-8000-000000000004","requestedAt":"2024-02-08T12:08:00.000Z","effectiveAt":"2025-02-08","status":"scheduled"},"closure":null}
```

**J528-22** · 01 GET B · 200 · 의견을 건너뛰어도 이 상태

```json
{"access":"owner","subscription":{"id":"50000000-0000-4000-8000-000000000002","purchaseId":"50000000-0000-4000-8000-000000000001","quote":{"planId":"starter","cycle":"yearly","currency":"USD","priceVersion":"g79-starter-catalog2146","totalMinor":25200,"monthlyEquivalentMinor":2100,"periodStart":"2024-02-08","periodEnd":"2025-02-08"},"createdAt":"2024-02-08T12:04:00.000Z","status":"active"},"receipts":[{"id":"50000000-0000-4000-8000-000000000003","subscriptionId":"50000000-0000-4000-8000-000000000002","purchaseId":"50000000-0000-4000-8000-000000000001","totalMinor":25200,"currency":"USD","periodStart":"2024-02-08","periodEnd":"2025-02-08","createdAt":"2024-02-08T12:04:00.000Z","status":"recorded"}],"cancellation":{"id":"50000000-0000-4000-8000-000000000005","subscriptionId":"50000000-0000-4000-8000-000000000002","requestedAt":"2024-02-08T12:08:00.000Z","effectiveAt":"2025-02-08","status":"scheduled"},"ownerState":{"paymentPending":false,"ownPendingPurchaseId":null,"feedbackId":null}}
```

**J528-23** · 08 POST B/cancellations/50000000-0000-4000-8000-000000000005/feedback · k8 · 유효성 미통과 예(서버 검증 경계로 직접 보낸 경우, 결합 없음)

```json
{"answer":" \n "}
```

**J528-24** · 08 400 · 결합 전

```json
{"statusCode":400,"error":"VALIDATION_FAILED","field":"answer","retryable":false}
```

**J528-25** · 08 POST B/cancellations/50000000-0000-4000-8000-000000000005/feedback · k8 · 12:09 UTC

```json
{"answer":"  가격을 다시 검토해 주세요.\n연간 이용 중입니다.  "}
```

**J528-26** · 01 GET B?view=result · k8 · 접수 뒤 저장 T만 rollback한 경우 200

```json
{"state":"bound","operation":"FEEDBACK","canResume":true,"executeUntil":"2024-02-08T12:19:00.000Z","httpStatus":null,"result":null,"closure":null}
```

**J528-27** · 08 동일 입력 재시도 201 · F

```json
{"feedbackId":"50000000-0000-4000-8000-000000000006","cancellationId":"50000000-0000-4000-8000-000000000005","subscriptionId":"50000000-0000-4000-8000-000000000002","createdAt":"2024-02-08T12:10:00.000Z"}
```

**J528-28** · 01 GET B?view=result · k8 · 200, 후속 조회 실패에도 재제출 불필요

```json
{"state":"applied","operation":"FEEDBACK","canResume":false,"executeUntil":null,"httpStatus":201,"result":{"feedbackId":"50000000-0000-4000-8000-000000000006","cancellationId":"50000000-0000-4000-8000-000000000005","subscriptionId":"50000000-0000-4000-8000-000000000002","createdAt":"2024-02-08T12:10:00.000Z"},"closure":null}
```

**J528-29** · 01 GET B · 200 · 예약과 의견 존재만 확인

```json
{"access":"owner","subscription":{"id":"50000000-0000-4000-8000-000000000002","purchaseId":"50000000-0000-4000-8000-000000000001","quote":{"planId":"starter","cycle":"yearly","currency":"USD","priceVersion":"g79-starter-catalog2146","totalMinor":25200,"monthlyEquivalentMinor":2100,"periodStart":"2024-02-08","periodEnd":"2025-02-08"},"createdAt":"2024-02-08T12:04:00.000Z","status":"active"},"receipts":[{"id":"50000000-0000-4000-8000-000000000003","subscriptionId":"50000000-0000-4000-8000-000000000002","purchaseId":"50000000-0000-4000-8000-000000000001","totalMinor":25200,"currency":"USD","periodStart":"2024-02-08","periodEnd":"2025-02-08","createdAt":"2024-02-08T12:04:00.000Z","status":"recorded"}],"cancellation":{"id":"50000000-0000-4000-8000-000000000005","subscriptionId":"50000000-0000-4000-8000-000000000002","requestedAt":"2024-02-08T12:08:00.000Z","effectiveAt":"2025-02-08","status":"scheduled"},"ownerState":{"paymentPending":false,"ownPendingPurchaseId":null,"feedbackId":"50000000-0000-4000-8000-000000000006"}}
```

**J528-30** · 01 GET B · 200 · 승인된 일반 읽기 범위에서 같은 W

```json
{"access":"reader","subscription":{"id":"50000000-0000-4000-8000-000000000002","quote":{"planId":"starter","cycle":"yearly","currency":"USD","totalMinor":25200,"monthlyEquivalentMinor":2100,"periodStart":"2024-02-08","periodEnd":"2025-02-08"},"createdAt":"2024-02-08T12:04:00.000Z","status":"active"},"receipts":[{"id":"50000000-0000-4000-8000-000000000003","subscriptionId":"50000000-0000-4000-8000-000000000002","totalMinor":25200,"currency":"USD","periodStart":"2024-02-08","periodEnd":"2025-02-08","createdAt":"2024-02-08T12:04:00.000Z","status":"recorded"}],"cancellation":{"subscriptionId":"50000000-0000-4000-8000-000000000002","requestedAt":"2024-02-08T12:08:00.000Z","effectiveAt":"2025-02-08","status":"scheduled"},"ownerState":null}
```

**J528-31** · 01 GET B?view=result · 원 Owner M의 미관찰 키 k31, 200

```json
{"state":"unobserved","operation":null,"canResume":false,"executeUntil":null,"httpStatus":null,"result":null,"closure":null}
```

**J528-32** · 별도 반례 · 다른 W에서 03 주문의 영구 미청구가 입증된 후 01 result 200

```json
{"state":"closed","operation":"BUY","canResume":false,"executeUntil":null,"httpStatus":null,"result":null,"closure":"UNUSED"}
```

**J528-33** · 독립 실패 예 · 409 · k2를 월간으로 변경한 02 재도착

```json
{"statusCode":409,"error":"IDEMPOTENCY_MISMATCH","retryable":false}
```

**J528-34** · 독립 실패 예 · 403 · M30의 01 result 시도, 키 존재 비공개

```json
{"statusCode":403,"error":"FORBIDDEN","retryable":false}
```

**J528-35** · 독립 실패 예 · 410 · 별도 시점에 k8 재생 기한 도달 후 원 M의 01 result

```json
{"statusCode":410,"error":"RESULT_EXPIRED","retryable":false}
```

**J528-36** · 독립 실패 예 · 503 · 원 M의 01 current에서 S에 대응하는 R 누락

```json
{"statusCode":503,"error":"RESULT_UNKNOWN","retryable":false}
```

검산하면 P0는 미사용이고 월액 2500의 영수증은 0건이다. P 한 건에 연 25200, S/R 각 하나다. 03의 202는 진행 표시여서 200과 두 번 과금하지 않는다. C0 준비 폐기는 예약 0건, C가 Z 한 건을 만든다. 08 빈 값과 접수 후 rollback은 모두 F 0건, 재개 성공 뒤 F 1건이다. 답은 바깥 공백을 제거하고 내부 줄바꿈을 유지한다. 해지와 설문 전후 R·기간·총액이 같다. 2025-02-08T00:00:00.000Z부터 같은 원본에서 status=periodElapsed를 표시하며 scheduled를 실제 종료 증거로 바꾸지 않는다.

<a id="outline-history"></a>
## 4단계 윤곽과 검토 이력

2026-12-17 KST 당시 draft 별도 검토·보완 완료 범위다. 기존 목차의 8개 method/path와 신규 판정을 유지했다. 아래 당시 query·DTO·상태·중복 처리 후보와 권한 차이는 상단 상세와 [5-28 보완 기록](../../EXECUTION_PLAN.md#stage5-28-write)을 우선한다.

책임 후보: ProductSubscription application; 결제 provider port. 데이터 객체: [D13](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 전용 구독 API 없음. OneHand 제품 구독과 고객 청구서 subscription을 분리. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

### 당시 API-SUBSCRIPTION-01 — 제품 구독·영수증·해지 결과

- **윤곽 당시 연결:** [REQ-SUB-002](../../FUNCTIONAL_SPEC.md#fn-req-sub-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-002) · [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003) · [REQ-SUB-004](../../FUNCTIONAL_SPEC.md#fn-req-sub-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-004)
- **호출 화면·소비자:** User Web — 구독 설정의 현재 구독/영수증, 해당 공간 권한 / 활성 구독의 해지 흐름, Owner / 해지 예약 뒤 의견 입력, Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** ProductSubscription application; 결제 provider port. 제품 구독·영수증·해지 결과; D13 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/product-subscription` · N. 초대 기반 소속은 현재 구독 조회도 차단한다.
- **요청 DTO 후보 `SubscriptionReadRequest`:** query receiptId?:id. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SubscriptionReadResponse`:** 200 subscription:null|{id,plan,priceVersion,cycle,monthlyEquivalentMinor,totalMinor,currency,periodStart,periodEnd,createdAt,status},receipts:{id,subscriptionId,totalMinor,currency,periodStart,periodEnd,createdAt,status}[],cancellation:null|{id,subscriptionId,reason,requestedAt,effectiveAt,status,subscriptionSnapshot},feedback:null|{id,cancellationId,answer,createdAt},activeOwnOperations?:{id,kind,status,resultId,retryable}[]. 현행 구독에 revision은 없으며 안전한 후속 동시성 토큰 도입은5단계 기술 후보이다. pending 외부 결과는 본인 operation으로 조회 가능하게 한다.
- **처리·데이터 연결:** OneHand이용구독만조회. 고객청구서kind=subscription/입금receipt와독립. 구매확정후GET실패는이조회복구.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 구독 API 없음. OneHand 제품 구독과 고객 청구서 subscription을 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [subscription.ts](<../../../../FE/user-web/src/features/product-subscription/model/subscription.ts>) · [cancellation.ts](<../../../../FE/user-web/src/features/product-subscription/model/cancellation.ts>). event key `onehand.subscription.read.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

### 당시 API-SUBSCRIPTION-02 — 제품 구독 구매 견적·의도

- **윤곽 당시 연결:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
- **호출 화면·소비자:** User Web — `/app/settings/subscription` 플랜 시작·공개 선택 의도, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** ProductSubscription application; 결제 provider port. 제품 구독 구매 견적·의도; D13 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SubscriptionPurchaseintentRequest`:** body plan:Starter,cycle:monthly/yearly; FE표시합계를서버가격으로신뢰안함. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SubscriptionPurchaseintentResponse`:** 201 purchaseId,quote:{amountMinor,currency,cycle,period},status:pending,nextAction. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 서버지원플랜/현재구독검증→견적고정. 공개선택의도는여기명시구매전까지구독안만듦.
- **저장·rollback·이력:** T/H: 의도/견적만확정, 실결제안됨. 실가격/공급자조건Q-021/027,목표본가격을확정판매정책으로복사안함. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SUBSCRIPTION-02+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 unsupportedPlan,409 이미구독/의도,503. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 이API가없던공개가격페이지를새CMS/가격원장구현으로확대하는것아님. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [subscription.ts](<../../../../FE/user-web/src/features/product-subscription/model/subscription.ts>). event key `onehand.subscription.purchaseIntent.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

### 당시 API-SUBSCRIPTION-03 — 검증된 결제 결과로 구독 확정

- **윤곽 당시 연결:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
- **호출 화면·소비자:** User Web — `/app/settings/subscription` 플랜 시작·공개 선택 의도, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** ProductSubscription application; 결제 provider port. 검증된 결제 결과로 구독 확정; D13 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents/:purchaseId/confirmation` · O+해당의도. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SubscriptionPurchasecommitRequest`:** body providerProof:opaque token/reference; PAN/CVC/카드원문 body전송금지. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SubscriptionPurchasecommitResponse`:** 200 subscriptionId,receiptId,purchaseStatus 또는202 confirming. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 공급자port로견적/계정/금액검증→구독/제품영수증확정. FE가mock-verified라고보낸값을검증결과로신뢰안함.
- **저장·rollback·이력:** E: provider결제/검증DB밖, 의도+구독+제품영수증+결과T. 공급자성공후DB실패는결과불명/대사, 새구매금지. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SUBSCRIPTION-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 견적변경/중복의도,402/422 결제거절후보(5단계),502/503 결과불명. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. idempotency는공간/구매의도+provider참조, outbox/대사기록필요후보.실결제는후속구현. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [subscription.ts](<../../../../FE/user-web/src/features/product-subscription/model/subscription.ts>). event key `onehand.subscription.purchaseCommit.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

### 당시 API-SUBSCRIPTION-04 — 미확정 구매 의도 취소

- **윤곽 당시 연결:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
- **호출 화면·소비자:** User Web — `/app/settings/subscription` 플랜 시작·공개 선택 의도, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** ProductSubscription application; 결제 provider port. 미확정 구매 의도 취소; D13 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/product-subscription/purchase-intents/:purchaseId/cancellation` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SubscriptionPurchasecancelRequest`:** body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SubscriptionPurchasecancelResponse`:** 200 purchaseStatus:cancelled 또는이미확정결과. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 미확정의도취소→기존구독보존. 이미결제확정이면환불로간주안함.
- **저장·rollback·이력:** E/H: 로컬시도종료T,외부진행결과대사후정리. 공급자취소가능범위5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SUBSCRIPTION-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 alreadyCommitted→기존구독조회,503 resultUnknown. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 창닫기와공급자결제철회별개. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [subscription.ts](<../../../../FE/user-web/src/features/product-subscription/model/subscription.ts>). event key `onehand.subscription.purchaseCancel.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

### 당시 API-SUBSCRIPTION-05 — 기간 말 해지 의도 준비

- **윤곽 당시 연결:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
- **호출 화면·소비자:** User Web — 활성 구독의 해지 흐름, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** ProductSubscription application; 결제 provider port. 기간 말 해지 의도 준비; D13 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/product-subscription/cancellation-intents` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SubscriptionCancelintentRequest`:** body subscriptionId:id,reason:지원enum. 현재 beginCancellation은 구독 전체 snapshot을 서버 의도에 고정하며 FE에 없는 expectedRevision을 필수화하지 않는다.
- **응답 DTO 후보 `SubscriptionCancelintentResponse`:** 201 cancellationIntentId,subscriptionSnapshot,effectiveAt; 최종 확정은 이 의도가 가진 대상 snapshot과 현재 저장 구독을 대조한다.
- **처리·데이터 연결:** 활성구독/지원이유검증→최종확인전의도.
- **저장·rollback·이력:** T: 해지의도만. 아직해지예약/권한회수없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SUBSCRIPTION-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 구독 API 없음. OneHand 제품 구독과 고객 청구서 subscription을 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [cancellation.ts](<../../../../FE/user-web/src/features/product-subscription/model/cancellation.ts>). event key `onehand.subscription.cancelIntent.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

### 당시 API-SUBSCRIPTION-06 — 기간 말 해지 예약 확정

- **윤곽 당시 연결:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
- **호출 화면·소비자:** User Web — 활성 구독의 해지 흐름, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** ProductSubscription application; 결제 provider port. 기간 말 해지 예약 확정; D13 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/product-subscription/cancellation-intents/:intentId/confirmation` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SubscriptionCancelcommitRequest`:** body confirmed:true. path의 의도에 고정된 구독 snapshot과 현재 구독을 서버에서 비교하며 새 견적/다른 구독으로 교체하지 않는다.
- **응답 DTO 후보 `SubscriptionCancelcommitResponse`:** 200/202 cancellationId,status:scheduled/pending,effectiveAt,subscriptionId. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 현재기간/견적재검증→기간말해지예약기록, 구독snapshot/종료일유지.
- **저장·rollback·이력:** E/H: 공급자예약DB밖,해지예약+구독연결+의도T. 실제공급자확정필요;즉시만료/환불없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SUBSCRIPTION-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 대상 snapshot/상태 변경/중복 의도,502/503 외부 결과 불명→API-SUBSCRIPTION-01의 기존 해지 결과 조회. 현재 없는 revision 필수 검사를 추가하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 확정후해지철회API는현재없음. 후기의견과독립. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [cancellation.ts](<../../../../FE/user-web/src/features/product-subscription/model/cancellation.ts>). event key `onehand.subscription.cancelCommit.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

### 당시 API-SUBSCRIPTION-07 — 미확정 해지 의도 취소

- **윤곽 당시 연결:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
- **호출 화면·소비자:** User Web — 활성 구독의 해지 흐름, Owner 행동 중 `DELETE`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** ProductSubscription application; 결제 provider port. 미확정 해지 의도 취소; D13 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `DELETE /api/workspaces/:workspaceId/product-subscription/cancellation-intents/:intentId` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SubscriptionCancelabortRequest`:** body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SubscriptionCancelabortResponse`:** 204 body 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 최종확정전의도만폐기. 이미확정된해지예약취소아님.
- **저장·rollback·이력:** U: 미확정의도상태만,구독/예약보존. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SUBSCRIPTION-07+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 alreadyCommitted→현재해지결과조회. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 구독 API 없음. OneHand 제품 구독과 고객 청구서 subscription을 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [cancellation.ts](<../../../../FE/user-web/src/features/product-subscription/model/cancellation.ts>). event key `onehand.subscription.cancelAbort.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

### 당시 API-SUBSCRIPTION-08 — 해지 의견 독립 제출

- **윤곽 당시 연결:** [REQ-SUB-004](../../FUNCTIONAL_SPEC.md#fn-req-sub-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-004)
- **호출 화면·소비자:** User Web — 해지 예약 뒤 의견 입력, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** ProductSubscription application; 결제 provider port. 해지 의견 독립 제출; D13 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/product-subscription/cancellations/:cancellationId/feedback` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `SubscriptionFeedbackRequest`:** body answer:string(trim1~2000). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `SubscriptionFeedbackResponse`:** 201 feedbackId,cancellationId. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 해당확정예약확인→선택의견한건.
- **저장·rollback·이력:** T: 의견+의도(예약당0..1). 실패/건너뛰어도예약유지. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-SUBSCRIPTION-08+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 입력,409 이미다른의견/문맥. 해지를다시실행하지않음. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 구독 API 없음. OneHand 제품 구독과 고객 청구서 subscription을 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [cancellation.ts](<../../../../FE/user-web/src/features/product-subscription/model/cancellation.ts>). event key `onehand.subscription.feedback.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

## 4차 재검토 · 구매와 결과 확인의 실제 복구

- 02 준비 후 카드 입력을 바꿨을 때 03이 이미 송신됐을 가능성이 있으면 기존 구매의 결과 먼저 확인한다. 이전 03의 도착을 막으려면 같은 P의 04 확정 또는 미허가 상태의 만료를 입증해야 한다. 04가 먼저면 그 P에 늦게 도착한 03은 거절되고, 03의 허가가 먼저 확정되면 04는 효과를 취소할 수 없다. 카드창 닫기·요청 중단·01 unobserved 직후에는 어느 쪽도 단정하지 않는다. 다른 준비를 열어도 승인을 자동으로 이어가지 않는다.
- 03의 무과금 확인과 본 승인은 [허가·대사 표](../DB-SCHEMA/SUBSCRIPTION.md)의 서로 다른 단계다. proof를 담은 요청은 HTTP interceptor의 **자동 refresh 후 body 재전송**과 SDK 재시도에서 제외한다. 자격을 새로 얻은 뒤 01 result와 current를 분리 조회한다. 허가 여부 불명 시 proof 재사용·새 키 승인 금지다. PENDING은 202 또는 result의 pending으로만 관찰한다. 01의 조회·callback·새 로그인은 최초 처리권을 재구성하지 않는다.
- 05의 snapshot은 준비 당시 기간을 표시한다. 06이 미확정이면 같은 C로만 확인하고, 07의 204는 그 준비가 폐기됐다는 뜻이다. 07 성공 후 현재 S에 다른 C의 예약이 있을 수 있다. 08은 별도 키로 진행한다. 의견 파기 뒤 current는 권한별 최소 표시만 허용한다. 이미 은퇴한 08의 result는 410으로 닫고 원문·지문 대조로 내용을 추론하게 하지 않는다. 권한 축소 시 receipt와 의견 표시를 함께 가리고 새 응답을 검증한다. BUY와 FEEDBACK의 진행·재개 가능 여부를 같은 버튼 상태로 다루지 않는다.

## 6단계 5차 · 01·02·03의 대사 경계 · S65-02

[관찰과 상충](../DB-SCHEMA/SUBSCRIPTION.md#order-observation)은 시스템 처리 근거다. 같은 사건의 금액이 바뀌어도 신규 승인·단순 중복으로 통과시키지 않는다. 원 작업은 확인 가능한 미결이면 03의 202, 확인 불능이면 503 RESULT_UNKNOWN을 유지한다. 02·새 03에서 현재 접근·원 결과 확인 뒤 격리로 판매가 중지된 경우 503 SALES_UNAVAILABLE이다. 격리 없는 일반 선점의 409 PAYMENT_PENDING과 구분한다. 01 current로 신규 판매 허가를 추정하지 않는다. 확정된 최초 결과와 현재 읽기는 각자 권한·무결성을 검사한다. GET으로 격리 해소·대사 실행·승인 재개를 하지 않는다. 원격 식별·두 비교값·상충 자료를 응답에 싣지 않는다.
