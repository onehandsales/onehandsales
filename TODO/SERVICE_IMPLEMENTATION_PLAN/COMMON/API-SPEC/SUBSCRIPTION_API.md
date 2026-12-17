# SUBSCRIPTION API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: ProductSubscription application; 결제 provider port. 데이터 객체: [D13](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 전용 구독 API 없음. OneHand 제품 구독과 고객 청구서 subscription을 분리. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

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

<a id="api-subscription-01"></a>
## API-SUBSCRIPTION-01 — 제품 구독·영수증·해지 결과

- **연결 요구·관계:** [REQ-SUB-002](../../FUNCTIONAL_SPEC.md#fn-req-sub-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-002) · [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003) · [REQ-SUB-004](../../FUNCTIONAL_SPEC.md#fn-req-sub-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-004)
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

<a id="api-subscription-02"></a>
## API-SUBSCRIPTION-02 — 제품 구독 구매 견적·의도

- **연결 요구·관계:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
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

<a id="api-subscription-03"></a>
## API-SUBSCRIPTION-03 — 검증된 결제 결과로 구독 확정

- **연결 요구·관계:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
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

<a id="api-subscription-04"></a>
## API-SUBSCRIPTION-04 — 미확정 구매 의도 취소

- **연결 요구·관계:** [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-001)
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

<a id="api-subscription-05"></a>
## API-SUBSCRIPTION-05 — 기간 말 해지 의도 준비

- **연결 요구·관계:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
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

<a id="api-subscription-06"></a>
## API-SUBSCRIPTION-06 — 기간 말 해지 예약 확정

- **연결 요구·관계:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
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

<a id="api-subscription-07"></a>
## API-SUBSCRIPTION-07 — 미확정 해지 의도 취소

- **연결 요구·관계:** [REQ-SUB-003](../../FUNCTIONAL_SPEC.md#fn-req-sub-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-003)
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

<a id="api-subscription-08"></a>
## API-SUBSCRIPTION-08 — 해지 의견 독립 제출

- **연결 요구·관계:** [REQ-SUB-004](../../FUNCTIONAL_SPEC.md#fn-req-sub-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sub-004)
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
