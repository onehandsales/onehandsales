# LEDGER API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Bookkeeping application; Invoices receipt query port. 데이터 객체: [D12](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 범용 Record가 비용 잠금/일괄/반입/receipt 투영을 보장하지 않음. 전용 HTTP 신규 후보. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-LEDGER-01](#api-ledger-01) | 장부 요약·수입·비용 조회 | `GET /api/workspaces/:workspaceId/ledger` | 신규 |
| [API-LEDGER-02](#api-ledger-02) | 개인 비용 포함 표시 설정 | `PUT /api/workspaces/:workspaceId/ledger/display-settings` | 신규 |
| [API-LEDGER-03](#api-ledger-03) | 수동 수입 추가 | `POST /api/workspaces/:workspaceId/manual-incomes` | 신규 |
| [API-LEDGER-04](#api-ledger-04) | 수동 수입 삭제 | `DELETE /api/workspaces/:workspaceId/manual-incomes/:incomeId` | 신규 |
| [API-LEDGER-05](#api-ledger-05) | 비용 생성 | `POST /api/workspaces/:workspaceId/expenses` | 신규 |
| [API-LEDGER-06](#api-ledger-06) | 비용 개별 저장 | `PUT /api/workspaces/:workspaceId/expenses/:expenseId` | 신규 |
| [API-LEDGER-07](#api-ledger-07) | 비용 분류 생성 | `POST /api/workspaces/:workspaceId/expense-categories` | 신규 |
| [API-LEDGER-08](#api-ledger-08) | 비용 개인 여부·분류 일괄 변경 | `POST /api/workspaces/:workspaceId/expenses/bulk-updates` | 신규 |
| [API-LEDGER-09](#api-ledger-09) | 비용 CSV 보기용 snapshot 준비 | `POST /api/workspaces/:workspaceId/expense-exports` | 신규 |
| [API-LEDGER-10](#api-ledger-10) | 준비한 CSV 내용 조회 | `GET /api/workspaces/:workspaceId/expense-exports/:exportId` | 신규 |
| [API-LEDGER-11](#api-ledger-11) | CSV 비용 일괄 반입 확정 | `POST /api/workspaces/:workspaceId/expense-imports` | 신규 |
| [API-LEDGER-12](#api-ledger-12) | 확정한 비용 반입 결과 조회 | `GET /api/workspaces/:workspaceId/expense-imports/:importId` | 신규 |

<a id="api-ledger-01"></a>
## API-LEDGER-01 — 장부 요약·수입·비용 조회

- **연결 요구·관계:** [REQ-LED-001](../../FUNCTIONAL_SPEC.md#fn-req-led-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-001) · [REQ-LED-002](../../FUNCTIONAL_SPEC.md#fn-req-led-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-002) · [REQ-LED-005](../../FUNCTIONAL_SPEC.md#fn-req-led-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-005) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003) · [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006)
- **호출 화면·소비자:** User Web — `/app/bookkeeping` 개요, 초대 소속 차단 / 장부 수입 목록·수입 추가/삭제, Owner 쓰기 / 비용 목록의 검색/필터/다중 선택·일괄 편집, Owner 변경 / `/app` 대시보드, 현재 접근 범위 행동 중 `GET`에 해당하는 명시 조회/확정만 호출. PRJ-006은 프로젝트 개요에서 인가된 비용 합계만 읽는다.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 장부 요약·수입·비용 조회; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/ledger` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerSummaryRequest`:** query from?:date,to?:date,currency?:지원enum,includePersonal?:boolean,tab?:income/expense,q?:string,categoryId?:id,clientId?:id,projectId?:id,hasReceipt?:boolean,status?:지원enum,amountMin?:decimal,amountMax?:decimal,expenseId?:id + C04. expenseId는 같은 공간 단일 비용 편집/복귀 조회이며 다른 필터와 결합해 대상이 숨으면404/조건 불일치를 구분한다.
- **응답 DTO 후보 `LedgerSummaryResponse`:** 200 items:수입/비용 projection, categories:{id,name,color,group,locked}[],totals/charts,currency,includePersonal + C04. 수입은 id/name/amountMinor/currency/day/tax:pre/after|null/source:manual/invoiceReceipt/sourceId/invoiceId/receiptId/clientId/projectId를 포함하고 receipt의 tax는 null이다. 비용은 API-LEDGER-05의 필드(목록에서 attachment 제외)와 billingStatus/importSource를 포함하며 단일 expenseId 조회는 같은 query에 후보로 지원한다. 목록은 hasReceipt 표시만, 비용 상세·개별 편집은 [영수증 참조](ASSET_API.md#consumers)를 포함한다. 페이지 합계와 전체 조건 집계는 분리한다. [PRJ-006 개요](PROJECT_API.md#consumer)는 N+J와 projectId 조건 안에서 personal을 제외하고 통화별 전체·상환 여부별 비용 합계를 소비한다. 페이지 한 장으로 합산하지 않는다. 5-25에서 기간·통화 기본값과 분리해 재확인한다. 비용 필터용 PROJECT-01 expense-filter의 clientId와 CLIENT-01의 고객 후보를 대조한다. 필터를 바꿔도 저장된 연결을 변경하지 않는다.
- **처리·데이터 연결:** Ledger query가자기원장+Invoices receipt query를합침. 입금원천은중복수입INSERT가아님. 전체조건합계.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. FE정렬/페이지/통화·기간경계와default는5단계. 다른통화환전합산없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [bulk-expense-commands.ts](<../../../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts>) · [expense-values.ts](<../../../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>) · [index.tsx](<../../../../FE/user-web/src/pages/setup-dashboard/index.tsx>) · [dashboard-tasks.tsx](<../../../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>). event key `onehand.ledger.summary.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-02"></a>
## API-LEDGER-02 — 개인 비용 포함 표시 설정

- **연결 요구·관계:** [REQ-LED-001](../../FUNCTIONAL_SPEC.md#fn-req-led-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-001)
- **호출 화면·소비자:** User Web — `/app/bookkeeping` 개요, 초대 소속 차단 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 개인 비용 포함 표시 설정; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/ledger/display-settings` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerPreferenceRequest`:** body includePersonal:boolean,expectedRevision?:int(후속동시성후보). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerPreferenceResponse`:** 200 includePersonal,revision?. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 공간의저장표시설정변경. 원비용의personal전환과별도.
- **저장·rollback·이력:** U: 공간표시선호원자갱신. 영수증/비용본체변경없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-02+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 범용 Record가 비용 잠금/일괄/반입/receipt 투영을 보장하지 않음. 전용 HTTP 신규 후보. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>). event key `onehand.ledger.preference.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-03"></a>
## API-LEDGER-03 — 수동 수입 추가

- **연결 요구·관계:** [REQ-LED-002](../../FUNCTIONAL_SPEC.md#fn-req-led-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-002)
- **호출 화면·소비자:** User Web — 장부 수입 목록·수입 추가/삭제, Owner 쓰기 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 수동 수입 추가; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/manual-incomes` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerIncomeRequest`:** body name:string1~200,amount:decimal>0(2자리),currency:USD/EUR/GBP,day:date1900~2100,taxBasis:pre/after. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerIncomeResponse`:** 201 ManualIncome{id,name,amountMinor,currency,day,tax:pre/after,source:manual,invoiceId:null,receiptId:null,clientId:null,projectId:null}; 현행 LedgerIncome에 없는 revision을 필수 응답으로 가정하지 않음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 금액/날짜검증→수동수입확정. 세전/세후는분류이며세금계산아님.
- **저장·rollback·이력:** T: 수입+의도. receipt수입과source ID공간분리. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 범용 Record가 비용 잠금/일괄/반입/receipt 투영을 보장하지 않음. 전용 HTTP 신규 후보. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>). event key `onehand.ledger.income.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-04"></a>
## API-LEDGER-04 — 수동 수입 삭제

- **연결 요구·관계:** [REQ-LED-002](../../FUNCTIONAL_SPEC.md#fn-req-led-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-002)
- **호출 화면·소비자:** User Web — 장부 수입 목록·수입 추가/삭제, Owner 쓰기 행동 중 `DELETE`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 수동 수입 삭제; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `DELETE /api/workspaces/:workspaceId/manual-incomes/:incomeId` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerIncomedeleteRequest`:** path incomeId; query/body 없음(현재 수동 수입은 revision이 없음). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerIncomedeleteResponse`:** 204 body 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** manual원천인지확인→삭제.
- **저장·rollback·이력:** T: 수동수입+삭제의도. 원청구receipt/합계수납삭제금지. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 원천입금/대상충돌,403 권한. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 LedgerIncome에 revision이 없다. 추가 동시성 토큰은5단계 기술 후보이며 이미 FE가 전달하는 필수값으로 기재하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>). event key `onehand.ledger.incomeDelete.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-05"></a>
## API-LEDGER-05 — 비용 생성

- **연결 요구·관계:** [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003)
- **호출 화면·소비자:** User Web — 비용 생성/개별 편집, Owner·청구/상환 완료 아님 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 비용 생성; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/expenses` · O; 새 비용의 청구/상환 상태는 서버 초기값. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerExpensecreateRequest`:** body name:string1~200,amount:decimal>0(2자리),currency:USD/EUR/GBP,day:date1900~2100,categoryId:id|null,personal:boolean,billable:boolean,projectId:id|null,recurring:boolean,recurrence?:{count:int1~9999,unit:days/weeks/months/years},note:string≤5000,receiptAssetId:id|null. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerExpensecreateResponse`:** 201 ExpenseDetail{id,name,amountMinor,currency,day,categoryId:null 가능,personal,billable,reimbursed,projectId/clientId:null 가능,recurring:null 가능,note,hasReceipt,attachment:AssetRef|null,revision}; clientId는 project에서 서버 결정. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 같은 공간의 분류/프로젝트·이미지 영수증0초과2MB/파일명≤200 검증. personal=true는 잠긴 PERSONAL 분류를 선택하고 billable=false,clientId/projectId=null로 저장한다. 사업 비용에서 PERSONAL 분류를 직접 지정하지 못한다. recurring=false는 숨은 반복값 미저장. 이전 표본에 hasReceipt=true이나 실제 attachment가 없을 수 있으며 새 파일 미선택만으로 이 표시를 소거하지 않는다. 신규/기존 비용 편집은 [PROJECT-01 expense](PROJECT_API.md#api-project-01)의 허용 P를 선택하고 서버가 연결 고객을 확인한다. 조회용 expense-filter와 구분한다. 편집 후보는 P와 고객 표시명을 함께 쓰며 입력에서 별도 고객 관계를 결정하지 않는다.
- **저장·rollback·이력:** T: 비용+영수증참조+revision/의도. 실제반복비용생성/outbox없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 같은 의도 다른 입력,400 관계/금액/날짜/반복. 새 비용에는 기존 비용 revision/잠금 오류를 요구하지 않는다. Q-018의 개별/일괄 경로 차이는 보존한다. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 범용 Record가 비용 잠금/일괄/반입/receipt 투영을 보장하지 않음. 전용 HTTP 신규 후보. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [expense-commands.ts](<../../../../FE/user-web/src/features/bookkeeping/data/expense-commands.ts>) · [expense-values.ts](<../../../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>). event key `onehand.ledger.expenseCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-06"></a>
## API-LEDGER-06 — 비용 개별 저장

- **연결 요구·관계:** [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003)
- **호출 화면·소비자:** User Web — 비용 생성/개별 편집, Owner·청구/상환 완료 아님 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 비용 개별 저장; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/expenses/:expenseId` · O;청구/상환완료잠금제외. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerExpenseeditRequest`:** body expectedRevision:int,name:string1~200,amount:decimal>0(2자리),currency:USD/EUR/GBP,day:date1900~2100,categoryId:id|null,personal:boolean,billable:boolean,projectId:id|null,recurring:boolean,recurrence?:{count:int1~9999,unit:days/weeks/months/years},note:string≤5000,receiptAssetId:id|null. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerExpenseeditResponse`:** 200 ExpenseDetail{id,name,amountMinor,currency,day,categoryId:null 가능,personal,billable,reimbursed,projectId/clientId:null 가능,recurring:null 가능,note,hasReceipt,attachment:AssetRef|null,revision}; clientId는 project에서 서버 결정. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 같은 공간의 분류/프로젝트·이미지 영수증0초과2MB/파일명≤200 검증. personal=true는 잠긴 PERSONAL 분류를 선택하고 billable=false,clientId/projectId=null로 저장한다. 사업 비용에서 PERSONAL 분류를 직접 지정하지 못한다. recurring=false는 숨은 반복값 미저장. 이전 표본에 hasReceipt=true이나 실제 attachment가 없을 수 있으며 새 파일 미선택만으로 이 표시를 소거하지 않는다.
- **저장·rollback·이력:** T: 비용+영수증참조+revision/의도. 실제반복비용생성/outbox없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 잠금/revision,400 관계/금액/날짜/반복. Q-018일괄경로와차이보존. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 범용 Record가 비용 잠금/일괄/반입/receipt 투영을 보장하지 않음. 전용 HTTP 신규 후보. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [expense-commands.ts](<../../../../FE/user-web/src/features/bookkeeping/data/expense-commands.ts>) · [expense-values.ts](<../../../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>). event key `onehand.ledger.expenseEdit.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-07"></a>
## API-LEDGER-07 — 비용 분류 생성

- **연결 요구·관계:** [REQ-LED-004](../../FUNCTIONAL_SPEC.md#fn-req-led-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-004)
- **호출 화면·소비자:** User Web — 장부 분류 추가, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 비용 분류 생성; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/expense-categories` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerCategoryRequest`:** body name:string(trim1~200),color:고정팔레트enum. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerCategoryResponse`:** 201 Category{id,name,color,group:OTHER EXPENSES,locked:false}; 기존 분류의 group/locked도 목록에서 제공한다.
- **처리·데이터 연결:** 기존잠금그룹/분류와구분→새선택지생성.
- **저장·rollback·이력:** T: 분류+의도. 임의색/기존분류수정·삭제API없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-07+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 범용 Record가 비용 잠금/일괄/반입/receipt 투영을 보장하지 않음. 전용 HTTP 신규 후보. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [분류 검증](<../../../../FE/user-web/src/features/bookkeeping/model/bookkeeping-values.ts>). event key `onehand.ledger.category.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-08"></a>
## API-LEDGER-08 — 비용 개인 여부·분류 일괄 변경

- **연결 요구·관계:** [REQ-LED-005](../../FUNCTIONAL_SPEC.md#fn-req-led-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-005)
- **호출 화면·소비자:** User Web — 비용 목록의 검색/필터/다중 선택·일괄 편집, Owner 변경 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 비용 개인 여부·분류 일괄 변경; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/expenses/bulk-updates` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerBulkRequest`:** body targets:{id,expectedRevision}[] (선택 전부),personal:boolean,categoryId:id|null; 현재 BulkExpenseInput의 두 최종값을 함께 전달. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerBulkResponse`:** 200 changedIds,revisions. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 전 대상의 중복 ID·잠금/소속/revision과 분류를 검증→personal/categoryId만 일괄 변경한다. 개인이면 잠긴 PERSONAL 분류·billable=false, 사업이면 PERSONAL 외 분류 또는 null. 기존 clientId/projectId는 유지(Q-018), 사업으로 되돌릴 때 기존 billable을 임의 true로 만들지 않는다.
- **저장·rollback·이력:** T: 전대상비용+revision/의도. 하나실패하면전체rollback. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-08+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 한대상잠금/충돌,400 관계/필드. 전체선택초안보존. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. Q-018해결전개별/일괄공통정규화로연결을임의제거하지않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [bulk-expense-commands.ts](<../../../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts>) · [expense-values.ts](<../../../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>). event key `onehand.ledger.bulk.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-09"></a>
## API-LEDGER-09 — 비용 CSV 보기용 snapshot 준비

- **연결 요구·관계:** [REQ-LED-006](../../FUNCTIONAL_SPEC.md#fn-req-led-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-006)
- **호출 화면·소비자:** User Web — 비용 목록 내보내기, 현재 조회 권한 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 비용 CSV 보기용 snapshot 준비; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/expense-exports` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerExportRequest`:** body filters:현재비용목록조건(페이지/선택ID제외). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerExportResponse`:** 201 exportId,rowCount,status:ready,sourceConditions,capturedAt,includePersonal,emptyReason:null/all/filters. 0건도 유효한 준비 결과이며 빈 원장과 필터0건을 구분한다.
- **처리·데이터 연결:** 권한+전체필터집합→Name/Date/Category/Amount/Currency UTF-8 BOM내용snapshot; 수식접두완화.
- **저장·rollback·이력:** H/U: 원장변경없음, 내용보기snapshot/의도결과보존후보. 임시수명5단계; 외부메일/outbox없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-09+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 잘못된 필터,503 준비실패. 유효한 0건 결과를400으로 처리하지 않는다. 최초 성공 조회 snapshot을 재시도에 재사용한다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 현재내용보기유지; 실제파일다운로드/메일전송기능추가없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [use-expense-export.ts](<../../../../FE/user-web/src/features/bookkeeping/hooks/use-expense-export.ts>) · [expense-export-dialog.tsx](<../../../../FE/user-web/src/features/bookkeeping/components/expense-export-dialog.tsx>). event key `onehand.ledger.export.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-10"></a>
## API-LEDGER-10 — 준비한 CSV 내용 조회

- **연결 요구·관계:** [REQ-LED-006](../../FUNCTIONAL_SPEC.md#fn-req-led-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-006)
- **호출 화면·소비자:** User Web — 비용 목록 내보내기, 현재 조회 권한 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. 준비한 CSV 내용 조회; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/expense-exports/:exportId` · N+생성주체/공간. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerExportcontentRequest`:** query/body 없음. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `LedgerExportcontentResponse`:** 200 exportId,rowCount,content:string,contentType:text/csv,capturedAt,includePersonal,sourceConditions,emptyReason:null/all/filters; 준비한 BOM 포함 CSV와 동일 snapshot이다.
- **처리·데이터 연결:** 이미확정된export snapshot만반환, 조회실패는같은ID재조회. 원장변경후에도기존snapshot과구분.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존 범용 Record가 비용 잠금/일괄/반입/receipt 투영을 보장하지 않음. 전용 HTTP 신규 후보. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [use-expense-export.ts](<../../../../FE/user-web/src/features/bookkeeping/hooks/use-expense-export.ts>) · [expense-export-dialog.tsx](<../../../../FE/user-web/src/features/bookkeeping/components/expense-export-dialog.tsx>). event key `onehand.ledger.exportContent.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-11"></a>
## API-LEDGER-11 — CSV 비용 일괄 반입 확정

- **연결 요구·관계:** [REQ-LED-007](../../FUNCTIONAL_SPEC.md#fn-req-led-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-007)
- **호출 화면·소비자:** User Web — 비용 CSV 가져오기, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Bookkeeping application; Invoices receipt query port. CSV 비용 일괄 반입 확정; D12 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/expense-imports` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `LedgerImportRequest`:** body fileId:string(선택 파일 버전 식별),fileName:string1~255,text:string(UTF-8 환산0초과2MB),mapping:{Name:columnId,Amount:columnId,Date:columnId,Billable:columnId|null,Currency:columnId|null}. columnId는 column:0 등 위치이며 중복 열 이름과 구분한다. FE가 보낸 파싱 완료 행/물리 줄 번호를 신뢰하지 않고 서버가 text를 직접 재파싱한다. 파일 보관/전송 압축 등 상세 방식은5단계.
- **응답 DTO 후보 `LedgerImportResponse`:** 201 importId,receipt:{fileId,fileName,expenseIds:id[]},rowCount. 확정 후 API-LEDGER-12로 저장 비용을 확인하며 해당 조회 실패를 새 반입으로 복구하지 않는다.
- **처리·데이터 연결:** 브라우저읽기/매핑후서버에서CSV0초과2MB·3~50열·셀≤10000/구문/행/값재검증. Billable오류우선→전체유효확정.
- **저장·rollback·이력:** T: 모든비용+반입출처(file/record/line)+의도. 부분삽입없음, 동일키재반입없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-LEDGER-11+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 400 행/매핑/날짜/금액/Billable,413파일,409 의도다른파일. 실패초안유지. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 위치기반mapping,같은열복수사용허용; currency공란USD/대문자화,Billable공란/true/false. source정보를일반로그에출력안함. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [expense-csv.ts](<../../../../FE/user-web/src/features/bookkeeping/model/expense-csv.ts>) · [create-bookkeeping-store.ts](<../../../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [read-expense-csv](<../../../../FE/user-web/src/features/bookkeeping/model/read-expense-csv.ts>). event key `onehand.ledger.import.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-ledger-12"></a>
## API-LEDGER-12 — 확정한 비용 반입 결과 조회

- **연결 요구·관계:** [REQ-LED-007](../../FUNCTIONAL_SPEC.md#fn-req-led-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-007)
- **호출 화면·소비자:** User Web 비용 CSV 반입 확정 뒤 저장 비용 확인·조회 실패 재시도.
- **담당·목적:** Bookkeeping application이 본인 반입 receipt와 연결된 비용을 조회한다. 일반 목록 필터와 독립적으로 정확한 저장 ID 집합을 검증한다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/expense-imports/:importId` · N+본인 반입 의도/해당 공간. 다른 사용자의 같은 key로 조회 불가.
- **요청 DTO 후보 `ExpenseImportResultRequest`:** path workspaceId/importId 필수. query/body 없음. 인증은 C03의 bearer이며 파일 내용/이름을 조회 키로 쓰지 않는다.
- **응답 DTO 후보 `ExpenseImportResultResponse`:** 200 receipt:{id,fileId,fileName,expenseIds:id[]},expenses:ExpenseDetail[]. 각 비용은 LEDGER-01/05의 필드와 importSource:{requestId,fileId,recordId,line}; 파일 원문은 반환하지 않는다.
- **처리·데이터 연결:** 현재 권한→같은 사용자/공간 의도 receipt→그 receipt의 expenseIds 전부 조회. 다른 비용이나 목록 첫 페이지로 대체하지 않는다. 원본 CSV fileId는 업무 비용 ID와 구분한다.
- **저장·rollback·이력:** R: 변경/rollback/outbox 없음. 전 행 비용+receipt 확정은 LEDGER-11의 T이며 이 조회 실패로 이전 반입을 취소하지 않는다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** GET 재시도만 수행. 같은 파일의 명시적 새 반입은 새 의도이고 현재 반입 복구와 다르다. 소속 회수 후 과거 receipt는 새 접근 권한을 만들지 않는다.
- **오류·FE 복구:** 401/403,404 본인 반입 없음,503 SAVED_IMPORT_READ_FAILED(확정 receipt의 비용 일부를 읽지 못함). 빈 목록 성공/부분 성공으로 숨기거나 POST 재반입하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. readExpenseImport의 receipt→정확한 비용 ID 조회 보존. 반입 이력 보존 기간·향후 비용 삭제와 tombstone 연계는5단계; 현재 없는 비용 삭제 API는 추가하지 않는다.
- **근거·관측:** [비용 반입 명령·조회](<../../../../FE/user-web/src/features/bookkeeping/data/expense-import-commands.ts>). event key `onehand.ledger.importResult.succeeded/failed`; 파일명/본문 로그 제외(C09), C10 한국어 주석 적용. [C10](COMMON.md#comments) 적용. requestId·안전한 결과 분류·민감정보 제거는 [C09](COMMON.md#observability)를 적용한다.
