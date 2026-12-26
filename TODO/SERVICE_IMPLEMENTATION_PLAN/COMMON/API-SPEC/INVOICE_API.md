# INVOICE API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Invoices application / PaymentConnection application; Time/Client/Company 공개 port. 데이터 객체: [D09·D06·D14](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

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

<a id="api-invoice-01"></a>
## API-INVOICE-01 — 청구 목록·연결 탭

- **연결 요구·관계:** [REQ-INV-001](../../FUNCTIONAL_SPEC.md#fn-req-inv-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-001) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-PRJ-002](../../FUNCTIONAL_SPEC.md#fn-req-prj-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-002)
- **호출 화면·소비자:** User Web — `/app/invoices`, 고객/프로젝트 청구서 탭; 초대 소속 차단 / 고객 상세·기본 정보/프로젝트/청구서/폼/정보 탭 / 프로젝트 일반 표·개요·청구서·시간 기록 탭 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/invoices` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceListRequest`:** query q?:string,projectId?:id,clientId?:id,sort?:issueDate/dueDate/number + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoiceListResponse`:** 200 InvoiceSummary[]:id,number,client/project,status,totalMinor,paidMinor,balanceMinor,currency,dates,revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정. PRJ-002·006은 아래의 집계·시간 문서 소비에 맞춰 projectId·통화·만기와 해당 업무의 요약을 구분한다. 청구서 편집본 전체를 요청하지 않는다.
- **처리·데이터 연결:** Invoices 원본조회. 고객/프로젝트탭도같은조건과대상권한. [CLI-003 고객 탭](CLIENT_API.md#api-client-02)에는 같은 고객의 허용 행(id·clientId·번호·상태·통화·금액·입금·만기)과 **전체** 요약이 필요하다. ClientInvoices와 invoiceBalances는 조회 시계의 UTC 날짜 기준으로 각 행의 max(0, totalMinor−paidMinor)를 만기일이 오늘 전이면 overdue, 오늘 포함 이후면 outstanding에 더하고 paid는 paidMinor 전부를 합한다. 현재 USD이며 Drafted를 임의 제외하지 않는다. 같은 인가 범위·기준일·일관된 원본 전체를 대상으로 한다. 페이지 적용 시 일부 행으로 합산하지 않고 동일 기준 전체 합계·기준일을 함께 제공한다. 통화 혼합·임의 환산은 금지하고 운영 날짜 경계와 금액은 Q-002·013 및 청구 소유 단위에서 확인한다. [5-9 소비](PROJECT_API.md#consumer)에서 PRJ-002 표는 허용 P별 전체 미수·입금 합계가 필요하다. PRJ-006의 ProjectTimesheets에는 같은 P에서 시간 snapshot이 들어 있는 문서별 ID·번호·상태와 항목의 time.seconds 합계가 필요하다. 저장 초를 먼저 합하고 표시만 시간 소수 두 자리로 바꾼다. 현재 요율로 재계산하거나 전체 문서 본문을 노출하지 않는다. 5-17에서 집계와 일반 목록 분기를 재확인한다. 프로젝트 청구 탭의 행 표시는 원차액(totalMinor−paidMinor)이고 목록·개요 합계에는 위 0 하한을 적용한다. 신규 입금의 잔액 초과 거절은 유지하며 이행 시 음수 잔액 표본을 별도 대조한다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>). event key `onehand.invoice.list.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-02"></a>
## API-INVOICE-02 — 청구 편집·미리보기·전달/입금 결과

- **연결 요구·관계:** [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004) · [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005) · [REQ-INV-007](../../FUNCTIONAL_SPEC.md#fn-req-inv-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-007) · [REQ-INV-008](../../FUNCTIONAL_SPEC.md#fn-req-inv-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-008) · [REQ-INV-006](../../FUNCTIONAL_SPEC.md#fn-req-inv-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-006)
- **호출 화면·소비자:** User Web — 청구 상세 편집, Owner·미입금 Drafted / 청구의 미청구 시간 추가/시간 기록 편집, Owner·편집 가능 문서 / 청구 목록의 표시 설정 및 문서 미리보기; 설정 변경은 해당 작업공간 Owner / 청구 발송/예약 창 및 예약 취소, Owner / 청구 입금 기록, Owner·잔액 있는 일반 청구 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/invoices/:invoiceId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceDetailRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoiceDetailResponse`:** 200 InvoiceDetail{id,number,clientId,projectId,clientName,projectName,status,kind,issued,due,repeat:null|{interval,unit,until},currency,totalMinor,paidMinor,balanceMinor,note,taxId,revision,createdAt,senderName/senderEmail/senderAddress/companyName,recipientName/recipientEmail,defaults:{sourceId,sourceRevision,lateFee,taxRate,dueDays,clientPaysFees,note,taxId},branding:null|DocumentBrandSnapshot,content:{items,discount,tax,headerAsset:AssetRef|null,logoAsset:AssetRef|null,hideLogo,attachments:AssetRef[]},receipts[],deliveries[],currentPresentation}. branding의 로고는 생성 시점 [AssetRef](ASSET_API.md#consumers) 또는 null이고 편집 로고와 구분한다. items의 id/name/description/quantity/price/unit/service 출처/time snapshot은 API-INVOICE-04/06을 따른다. receipts/deliveries는 ID·상태·입력 snapshot·기록/예약/취소 시각과 안전한 결과 상태를 반환해 재조회 복구한다. 저장된 일반 행의 service는 null 또는 id·revision·currency만 반환한다. 02 invoice-copy의 일시 증표를 포함하지 않는다.
- **처리·데이터 연결:** 저장내용과공간현재표시설정을조합. delivery/receipt확정후이GET으로결과복구. 고객형미리보기는내부인가렌더이며새공개결제API없음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [create-invoice-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [금액/항목 검증](<../../../../FE/user-web/src/features/invoices/model/invoice-content.ts>) · [invoice-time-editor.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [시간 수량/금액](<../../../../FE/user-web/src/features/invoices/model/invoice-time.ts>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>) · [invoice-values](<../../../../FE/user-web/src/features/invoices/model/invoice-values.ts>) · [invoice-workspace](<../../../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx>) · [invoice-delivery.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-delivery.ts>) · [invoice-receipt.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-receipt.ts>) · [invoice-receipt-adapter.ts](<../../../../FE/user-web/src/features/invoices/data/invoice-receipt-adapter.ts>) · [invoice-document.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-document.ts>). event key `onehand.invoice.detail.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-03"></a>
## API-INVOICE-03 — 청구 초안 생성

- **연결 요구·관계:** [REQ-INV-002](../../FUNCTIONAL_SPEC.md#fn-req-inv-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-002) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004)
- **호출 화면·소비자:** User Web — 청구서 생성, Owner·같은 고객/프로젝트 / 시간 목록에서 프로젝트 링크→프로젝트 시간 탭→청구서 생성 진입, 또는 기존 청구서의 미청구 시간 추가. 전체 시간 목록 자체에는 시간 선택 후 직접 청구하는 버튼이 없음 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/invoices` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceCreateRequest`:** body clientId:id,projectId:id,kind:single/recurring/subscription,issueDate:date,dueDate:date,recurrence?:{count:int1~99,unit:weeks/months,end:manual/date,endDate?:date}. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoiceCreateResponse`:** 201 InvoiceDetail(Drafted). 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 같은 고객/프로젝트·날짜1900~9998·기한/반복 종료≥발행 검증. 최초 접수한 생성 의도의 입력과 청구 기본값 snapshot을 고정해 동일 의도 실패 재시도에 변경된 기본값을 새로 섞지 않는다. 회사 브랜드/당사자 snapshot으로 Drafted 생성, single은 숨은 반복값 미저장. 최종 snapshot 고정 시점의 구현 세부는5단계에서 FE creations와 대조한다. [회사 원본 관찰과 확정](../DB-SCHEMA/COMPANY.md#snapshot)에 따라 최초 의도에 고정한 청구 기본값과 생성 직전의 회사·주소·브랜드를 나눈다. 이미 생성됐다면 당시 문서와 독립 로고 참조를 유지한다.
- **저장·rollback·이력:** T: 문서+기본값/브랜드snapshot+의도. 후속편집취소는이문서삭제아님. 반복설정실제발행worker없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-document.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-document.ts>) · [time-entries](<../../../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [project-time-panel](<../../../../FE/user-web/src/features/projects/components/project-time-panel.tsx>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>). event key `onehand.invoice.create.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-04"></a>
## API-INVOICE-04 — 청구 전체 편집 확정

- **연결 요구·관계:** [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004)
- **호출 화면·소비자:** User Web — 청구 상세 편집, Owner·미입금 Drafted / 청구의 미청구 시간 추가/시간 기록 편집, Owner·편집 가능 문서 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/invoices/:invoiceId/draft` · O+미입금 Drafted. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceContentRequest`:** body expectedRevision:int,issued:date,due:date,note:string≤5000,taxId:string≤100,content?:{items:Item[] — ≤100,discount:decimal0~100,tax:decimal0~100,headerAssetId:id|null,logoAssetId:id|null,hideLogo:boolean,attachmentIds:id[] — [편집용 assetId](ASSET_API.md#consumers) ≤10}. Item 주요값은 id?:id(기존 항목 필수),clientItemKey?:string(신규 일반 행 UUID v4 필수, 일반 행은 두 키 중 하나만),name:string1~200,description:string≤5000,quantity:decimal(4자리),price:decimal(2자리),unit:fixed/hour/day/item,service:null|{id,revision,currency,receipt?:string},timeSource?:{preparationId,itemId}|{savedItemId}. 새 영구 항목 ID와 계산 합계는 서버 결정. content 누락=기존 내용 유지, null 거절. 시간 원시 snapshot/금액을 FE 임의 입력으로 확정하지 않는다.
- **응답 DTO 후보 `InvoiceContentResponse`:** 200 InvoiceDetail+서버소계/할인/세금/합계/revision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정. 신규 일반 행은 키와 영구 ID의 대응 또는 최신 전체 상세로 전환한다. 5-17에서 확정한다.
- **처리·데이터 연결:** 발행/기한 날짜1900~9998·due≥issued·반복 종료일≥issued를 확인. 일반 항목명1~200/설명≤5000/수량4자리/단가2자리/단위 fixed/hour/day/item·파일 관계·시간proof 검증→할인 후 세금 half-up. 각 금액≤99,999,999,999minor. content 누락도 기존 내용 검증. [5-13 인계](SERVICE_API.md#service-documents). 일반 행의 서비스 신규 연결·교체는 02 invoice-copy의 원 항목/새 clientItemKey(UUID v4)별 receipt가 필수다. 기존 저장 출처 유지 시 receipt 없이 문서 보관값을 검사한다. 시간 행은 service=null. 선택 이후 원본을 다시 가격 기준으로 쓰지 않는다. 출처 ID·판본·통화가 저장값과 같으면 기존 출처 유지다. 출처 없는 수기 일반 행은 null, 기존 저장 출처는 행을 유지한 채 임의로 지우지 않는다. 행 이동은 키를 보존하고 새로운 행에 기존 증표를 재사용하지 않는다. 확정 결과 복구를 먼저 판단한다. 원본 재조회·선택 증표 재검사는 이미 확정한 저장에 적용하지 않는다. 검증 가능 기간·실패 복귀는 5-13 인계를 따른다.
- **저장·rollback·이력:** T: 내용/시간snapshot/첨부참조/합계/revision+의도. 시간원본billingStatus변경없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 Sent/Scheduled/수납/revision,400 중복시간ID/변조snapshot/한도,413파일. 초안재시도. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 서비스는독립복사: 복사시점값을item로편집/저장, 후속서비스가격변경으로재계산하지않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [create-invoice-store.ts](<../../../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [금액/항목 검증](<../../../../FE/user-web/src/features/invoices/model/invoice-content.ts>) · [invoice-time-editor.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [시간 수량/금액](<../../../../FE/user-web/src/features/invoices/model/invoice-time.ts>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>). event key `onehand.invoice.content.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-05"></a>
## API-INVOICE-05 — 편입 가능한 시간 조회

- **연결 요구·관계:** [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004)
- **호출 화면·소비자:** User Web — 청구의 미청구 시간 추가/시간 기록 편집, Owner·편집 가능 문서 / 시간 목록에서 프로젝트 링크→프로젝트 시간 탭→청구서 생성 진입, 또는 기존 청구서의 미청구 시간 추가. 전체 시간 목록 자체에는 시간 선택 후 직접 청구하는 버튼이 없음 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/invoices/:invoiceId/time-options` · O+편집가능문서. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoiceTimeoptionsRequest`:** query from?:date,to?:date(양끝포함). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoiceTimeoptionsResponse`:** 200 InvoiceTime[]:id,projectId,clientId,day,seconds,rateMinor,amountMinor,허용된 기록 당시 taskName과 task/member 참조. 5-12의 [시간 원본 선택·한도](../DB-SCHEMA/TIME.md#time-ports)를 적용한다. 작업 미지정·표시 불가는 대체 문구로 처리한다. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Time/Project query port로같은프로젝트 billable!==false,billingStatus!==billed,!rateMissing만. 0요율허용, 다른청구서편입여부차단없음.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 전용 청구/수납 API 없음. PaymentConnection은 온라인 수납 연결 책임 후보이며 제품 구독과 분리. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-time-editor.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [시간 수량/금액](<../../../../FE/user-web/src/features/invoices/model/invoice-time.ts>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>) · [time-entries](<../../../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [project-time-panel](<../../../../FE/user-web/src/features/projects/components/project-time-panel.tsx>). event key `onehand.invoice.timeOptions.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-06"></a>
## API-INVOICE-06 — 시간 선택을 검증된 편집 초안으로 준비

- **연결 요구·관계:** [REQ-INV-004](../../FUNCTIONAL_SPEC.md#fn-req-inv-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-004) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004)
- **호출 화면·소비자:** User Web — 청구의 미청구 시간 추가/시간 기록 편집, Owner·편집 가능 문서 / 시간 목록에서 프로젝트 링크→프로젝트 시간 탭→청구서 생성 진입, 또는 기존 청구서의 미청구 시간 추가. 전체 시간 목록 자체에는 시간 선택 후 직접 청구하는 버튼이 없음 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Invoices application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/invoices/:invoiceId/time-preparations` · O+편집가능문서. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `InvoicePreparetimeRequest`:** body from:date,to:date,ids:id[] — 1개이상,previous:{savedItemId:id}|{preparationId:id,itemId:id}의 배열. 저장된 시간 항목과 아직 청구 저장 전인 준비 항목을 모두 다시 편집할 수 있어야 한다. 현재 FE 준비 함수에는 문서 expectedRevision 인자가 없으며 최종 청구 저장에서 revision을 검사한다. 청구 기간과 사본의 업무일은 현 invoiceDay의 1900~9998년이다. TIME의 9999년 허용을 인계하지 않는다. UUID 귀속과 금액·수량 검사는 5-17에서 같은 원본 기준으로 재확인한다.
- **응답 DTO 후보 `InvoicePreparetimeResponse`:** 200 preparationId,items:{id,name,description,unit:hour,quantityDisplay,rateMinor,amountMinor,timeSnapshots:{id,taskId,taskName,memberId,day,seconds,rateMinor,amountMinor,note,projectId,clientId}[]}[]; 이후 재편집/저장에 사용하는 준비 ID와 항목 ID를 포함한다.
- **처리·데이터 연결:** 신규 원본+이 문서에 발급/저장된 이전 snapshot을 검증→선택 ID 중복 제거·기간 확인→요율별 그룹. 원시 초 합계/3600을3자리 수량으로 표시하며 금액은 원본 amountMinor 합계. 임시 proof는 사용자/공간/문서/항목에 결합, 다른 청구서의 proof 재사용 불가. 다른 문서의 초안 편입은 허용하되 발송/예약 충돌은 API-INVOICE-10에서 별도 검사한다.
- **저장·rollback·이력:** H/U: 업무청구/시간변경없음. 위조방지용서버발급준비결과 또는서명proof 후보만 보유; 같은의도동일결과. 임시수명/기존snapshot proof방식5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-INVOICE-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 범위/선택없음/유효하지 않은 참조,409 준비결과 없음/변조. 동일 선택의 ID 중복 제거와 최종 문서 내부 시간 중복 거절을 구분한다. 준비 만료 시 다시 선택하되 저장된 문서/시간을 변경하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. prepare는정산확정아님. 창취소/편집취소시원본불변;content저장때서버발급값검증. 준비결과를FE임의amount로대체불가. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [invoice-time-editor.tsx](<../../../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [invoice-types.ts](<../../../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [시간 수량/금액](<../../../../FE/user-web/src/features/invoices/model/invoice-time.ts>) · [invoice-time-adapter](<../../../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts>) · [time-entries](<../../../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [project-time-panel](<../../../../FE/user-web/src/features/projects/components/project-time-panel.tsx>). event key `onehand.invoice.prepareTime.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-invoice-07"></a>
## API-INVOICE-07 — 청구 기본값·공간 표시 설정 조회

- **연결 요구·관계:** [REQ-INV-005](../../FUNCTIONAL_SPEC.md#fn-req-inv-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-005) · [REQ-INV-006](../../FUNCTIONAL_SPEC.md#fn-req-inv-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-006)
- **호출 화면·소비자:** User Web — 청구 목록의 표시 설정 및 문서 미리보기; 설정 변경은 해당 작업공간 Owner / 청구 기본 설정, Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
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

- **연결 요구·관계:** [REQ-INV-009](../../FUNCTIONAL_SPEC.md#fn-req-inv-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-009) · [REQ-INV-006](../../FUNCTIONAL_SPEC.md#fn-req-inv-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-006)
- **호출 화면·소비자:** User Web — 온라인 수납 연결/설정, Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** PaymentConnection application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/payment-connection` · N. Owner는 연결/카드 설정 변경 조건이며 조회 조건과 구분한다.
- **요청 DTO 후보 `InvoicePaymentconnectionRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `InvoicePaymentconnectionResponse`:** 200 connection:{id,provider,status,cardEnabled,revision}|null; activeAttempt?. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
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
