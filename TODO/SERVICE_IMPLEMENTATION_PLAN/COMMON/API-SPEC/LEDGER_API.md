# LEDGER API 상세와 후속 윤곽

4단계 윤곽 이력 · 2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Bookkeeping application; Invoices receipt query port. 데이터 객체: [D12](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 범용 Record가 비용 잠금/일괄/반입/receipt 투영을 보장하지 않음. 전용 HTTP 신규 후보. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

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

## 5-25 · 장부 조회·수동 수입·입금 투영

2026-12-28 KST · **draft · 5-25 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. 01~04는 이 절, 05~08과 01의 비용 명령 결과는 [5-26](#expense-write)의 상세가 우선한다. 09~12는 5-27 윤곽이며 기존 검토 이력을 유지한다. [장부 DB 1~8절](../DB-SCHEMA/LEDGER.md) · [공통 C01~11](COMMON.md) · [5-19 입금](INVOICE_API.md#api-invoice-12) · [작업 배정](../../DETAILED_DESIGN_PLAN.md). 현재 목 호출에서 live로 전환할 계약이며 BE endpoint는 미구현이다. [별도 검토 기록](../../EXECUTION_PLAN.md#stage5-25-review).

### 공통 전송과 책임

User Web 보호 요청. gateway·middleware가 크기·헤더·JSON 중복을 검사하고 Guard/접근 resolver → 전역 ValidationPipe와 path/query 전용 Pipe → Bookkeeping controller → use case 순으로 진입한다. Guard 거절 시 업무 호출은 없다. controller는 DTO와 응답 매핑, application은 인가·TransactionManager·공개 port 조정, domain은 금액·기간·상태·가시성 판단, infrastructure는 원본별 집합·조건부 쓰기 및 정수 직렬화를 맡는다. controller나 다른 모듈에서 repository/Prisma 직접 호출 금지. 현재 ValidationPipe의 변환 전 원시 타입과 JSON 중복 키 검출이 필요하다.

| 입력 위치와 예시 | 필수·금지와 검사 |
| --- | --- |
| path workspaceId=W, 04 incomeId | 전부 필수. 기본 ID=정규 소문자 UUID, incomeId는 아래 출처 접두 포함 문자열, 경로 한 세그먼트. 빈 값·구분자·이중 escape·잘못된 UTF-8 거절. W 예시 `10000000-0000-4000-8000-000000000001`. 예시 경로의 W는 이 값으로 치환 |
| header Authorization, X-Workspace-Membership, X-Membership-Revision | 매 요청 Bearer app access, M UUID 한 개(예 `10000000-0000-4000-8000-000000000002`), 현재 소속 판 R의 정규 십진 문자열(예 0) 필수. token·M·W의 동일인 확인. 판 R은 JSON 정수 0..2147483647 |
| Idempotency-Key, X-Ledger-Result | 02~08에 전자 하나 필수, 01 result에만 후자 하나 필수. 모두 원 제출 UUID v4. 예시 k2/k3/k4는 `20000000-0000-4000-8000-000000000002`/`20000000-0000-4000-8000-000000000003`/`20000000-0000-4000-8000-000000000004`. 서로 혼용·URL 전달 금지 |
| X-Ledger-Search, X-Request-Id | 전자는 expenses에만 아래 규격 선택, 후자는 공통 추적용 선택(예 `20000000-0000-4000-8000-000000000005`), 서버의 검증·발급값만 응답에 반환. 결과 키로 재사용 금지 |
| query·body·cookie | 01만 query, 02·03 및 05~08은 application/json UTF-8 단일 객체. GET·DELETE **Body: 없음**. cookie 입력·발행·refresh 없음, fetch credentials omit. 보호 요청 실패 시 5-2의 별도 refresh만 허용 |

01~04의 경우 기재된 필드만 허용하고 ?는 생략 가능, null은 명시한 응답에만 허용한다. 누락·undefined 직렬화·공란·숫자/불리언 문자열 자동 변환·0/false의 기본값 대체·중첩/빈 배열·추가 필드·중복 JSON 키(escape 해제 후 포함)·중복 query/단일 header·잘못된 Content-Type을 거절한다. 요청 크기·헤더·query 한도는 gateway와 BE 양쪽에서 parse 전 제한한다(Q-026 수치). 응답 JSON은 모든 필드 필수, 빈 목록은 [], 표시명·메모는 텍스트로만 escape한다. 성공에 Set-Cookie 없음. 204 외에는 JSON, 오류도 공통 형식이다.

### 열람 행렬

| 현재 자격 | 허용 읽기 | 금지·추가 조건 |
| --- | --- | --- |
| N 중 입증된 비초대 일반 소속 | 장부 메뉴·분류. 아래 Q-003 승인 후에만 업무 수입·사업 비용 목록과 허용 합계·차트, 업무 비용 상세, dashboard. 개별 B는 청구 읽기와 J까지, 번호·금액·일자와 상세 이동 | G63 읽기 전용 분류·G67 읽기 전용 목록과 4단계 N을 적용한다. 수동 수입 금액·표시는 읽되 자유 입력명은 null로 가리고 ‘수동 수입’으로 표시. 개인 X, 설정 원값, 민감 메모/증빙·관리·명령 결과 없음 |
| O(현재 공간 Owner) | 위 N에 실제 수입명, 설정, 개인 X, 허용 X 메모와 첨부, 02~08. 원 결과는 같은 M/A의 현재 O만 | 다른 O가 추가한 I도 삭제 가능. 다른 사람의 명령 결과는 금지. W별 공유 표시와 개인 열람권은 독립 |
| N+J | project에 지정한 접근 가능한 P의 비용 합계만. 일반 목록·개요에서도 P가 있으면 항상 그 J와 연결 고객의 현재 허용 관계 검사 | 고객 읽기, 같은 고객의 다른 P, J만으로 장부 접근을 확대하지 않는다. 고객/프로젝트 이름을 수입에 배포하지 않는다 |
| Partner·Collaborator, 대기·만료·미가입·회수·정지, ADMIN 단독, 방문자 | 없음. P 공개·S 제한 인증도 없음 | Partner의 전체 프로젝트와 Collaborator 선택 소속도 N을 주지 않는다. ADMIN이 별도 가입했으면 그 업무 자격만 판단 |

N은 NAV-01과 5-4가 확인한 현재 일반 가입이다. 역할 불명·A 누락/복수·계정 정지·로그아웃·옛 로그인 세대면 실패한다. 실제 목의 read는 초대 차단 후 전체 LedgerData를 주므로 live에서 원문·개인·파일 노출을 축소한다. 기존 역할 매핑과 일반 소속의 재무 범위 승인은 Q-003에서 확인하고 불명확한 범위는 허용하지 않는다. **합계·0건 여부·필터 개수·차트·검색·파일·다른 화면에도 같은 경계**를 적용한다. 개인 X에 남은 프로젝트도 J를 확인한다. 자유 입력명 마스킹만으로 거래 사실을 감출 수 없다. 단일 날짜·통화, 전후 차액과 tax·번호만으로 개인 거래나 단가를 추론할 수 있다. G63·67과 카드·청구 이동에서 요구한 읽기 후보를 필드별로 분리한다. 일반 소속의 W 공통 수동 수입 존재·금액·일자·세금 구분, 허용 B의 금액·번호, 사업 비용명·금액·증빙 유무와 각 집계의 공개가 승인되기 전에는 해당 비Owner 재무 읽기와 파생 조회를 403으로 닫는다. O는 W 전체 J, 일반 소속은 확인된 J만이다. 분류 사전에는 거래 건수·사용 여부를 넣지 않는다. 09·10도 N에게 메모·개인 행·증빙명·가려진 셀이나 추론 가능한 원본 행 번호를 돌려주지 않아야 한다. 이전 snapshot을 안전하게 인가할 수 없으면 전송을 중단한다.

<a id="api-ledger-01"></a>
## API-LEDGER-01 — 장부 요약·수입·비용 조회

- **연결 요구·관계:** [REQ-LED-001](../../FUNCTIONAL_SPEC.md#fn-req-led-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-001) · [REQ-LED-002](../../FUNCTIONAL_SPEC.md#fn-req-led-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-002) · [REQ-LED-005](../../FUNCTIONAL_SPEC.md#fn-req-led-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-005) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003) · [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-LED-004](../../FUNCTIONAL_SPEC.md#fn-req-led-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-004)

`GET /api/workspaces/:workspaceId/ledger` · 200 LedgerReadResponse. R, 업무 변경·outbox·설정 생성·청구 복제·동기화·외부 호출·업무 이력 없음. DB 6절의 같은 읽기 snapshot과 최종 인가 T, 결과는 DB 5절 키 공유 보호. 단일 원본을 통째로 받으면 N 노출과 매번 전집합 비용이 커진다. 동일 모듈·인증·실패 복귀를 공유하고 view별 닫힌 DTO로 구분한다. 별도 상세/결과 URL은 필요하지 않다. query의 view 한 개 필수, 아래에 없는 조합 금지. tab은 router 전용이다.

| LedgerReadRequest.view · 접근 | query와 사용자 행동 | 200 필드와 출처 |
| --- | --- | --- |
| overview · N | 기간 세 필수. 개요 첫 진입/기간·통화 적용/변경 후 | Finance+hasAny:boolean(현재 권한으로 읽을 수 있는 I/B/X가 조건 적용 전 있는지), months:int, billableMinor, nonBillableMinor, categories:CategoryTotal[], uncategorizedMinor. 카드·그룹·차트 한 관찰 |
| dashboard · N | 같은 기간 세 필수. 대시보드 진입·최근 기간·조건 변경 | Finance+hasAny:boolean(overview와 같은 조건 적용 전 허용 거래 유무). 전체 I/B/X와 고객을 내보내지 않음 |
| incomes · N | 기간 세 필수, pageSize? 1..100 기본 100, after? 마지막 표시 ID. 수입 탭·추가 읽기·생성/삭제 후 | items:Income[], total:Count, hasAny:boolean, incomeMinor:Minor(조건 전체), nextAfter:표시 ID 또는 끝이면 null. day 내림차순, m_ 먼저 r_ 다음, 같은 출처 UUID 바이트 오름차순. page·검색·tax/출처 필터 없음 |
| income · N+해당 원본 | incomeId:표시 ID만 필수. 직접 진입·생성 후 열기 | item:Income 한 건, 기간/통화 밖에도 현재 인가되는 원본만. 일반 B 링크는 다음 화면 INVOICE-02 |
| categories · N | 추가 query 없음. 분류 관리, 필터·편집 선택지 | items:Category[] 전체 추가 순서, 동률 id 오름차순. setting:Setting 또는 일반 소속이면 null |
| expenses · N | 아래 비용 조건만 선택. 탭 진입·필터·정렬·페이지·변경 뒤 | items:ExpenseRow[], hasAny:boolean, total:Count, page:int, pageSize:25, pages:Count. G 선택지는 categories와 분리 |
| expense · N+해당 비용 | expenseId:ID만 필수. 상세·편집·뒤로 복귀 | item:ExpenseDetail 한 건. 필터 밖도 직접 인가, 개인은 O만 명시 조회 가능(S=false는 목록 표시만 제한) |
| project · N+J | projectId:ID만 필수. 프로젝트 개요·비용 변경 뒤 | items:{currency,totalMinor,nonReimbursedMinor,reimbursedMinor}[] 실제 통화별 한 행, 허용 X의 추가 순서에서 최초 등장순. 없으면 []이고 FE의 세 칸 USD 0은 표시 대체값 |
| result · 원 M/A+현재 O | 추가 query 없음. X-Ledger-Result 필수. 응답 소실·파싱 실패·재진입 | 아래 Result. 새 실행·현재 원본 반환·키 노출 없음 |

### 필드 사전과 집계

| 필드 | 타입·출처·계산 |
| --- | --- |
| 기간 세 필드 | from,to는 거래일 YYYY-MM-DD 실재 일자 1900..2100, 양끝 포함 from≤to. currency=USD/EUR/GBP 중 하나. 동일 일자 허용. 날짜·금액·이름을 URL에 임의로 보충하지 않는다 |
| includePersonal | 윤곽의 선택 query includePersonal은 받지 않는다. O의 S 값(미작성 true), 그 외 false를 서버가 적용. 필터를 통해 권한을 높이지 않는다. Setting={includePersonal:boolean,revision:R}. categories의 setting=null은 미작성과 다르다. 일반 소속의 체크는 적용값 false로 읽기 전용이며 저장값을 추정하지 않는다. O가 개인 비용을 만든 뒤 personalHidden 안내는 갱신한 categories.setting으로만 판단한다. 조회 실패 시 저장 사실만 유지한다 |
| Count·Minor | Count는 0 이상의 십진 정수 문자열, 모든 *Minor는 정수 최소 단위의 십진 문자열, 양쪽 모두 부호·선행 0·지수 없음(0은 "0", 음수는 profitMinor만 - 접두). UI는 BigInt 계산 후 통화별 2자리 표시. 집계 Number 강제 변환 금지 |
| Finance | currency, manualMinor=활성 I 합, paidMinor=허용 B 합, expenseMinor=허용 X 합, profitMinor=manual+paid−expense, monthsData:Month[]. 수입 합은 앞 두 값 합. 청구 발행액·fee·세율 가공 없음 |
| Month | month:YYYY-MM, manualMinor,paidMinor,expenseMinor. 거래가 있는 월만 오름차순, 중복 불가. 월 profit은 같은 식. period와 응답을 함께 보관하여 FE가 연도 전체 12개월 축을 복구한다. 월별 ID 배열은 차트에 불필요 |
| overview 기타 | months=(끝년−시작년)×12+끝월−시작월+1. billableMinor=허용 X 중 billable, nonBillableMinor=차액. 평균은 expenseMinor/months, 표시 때만 최소 단위 반올림(양수 절반 올림). CategoryTotal={id:ID,name:string,color:#RRGGBB,group:string,minor:Minor}, 전 분류 추가순, 미지정 X는 uncategorizedMinor에만 합산 |
| Income | id:`m_<I UUID>` 또는 `r_<B UUID>`, source:manual/invoiceReceipt, sourceId:해당 UUID, name:string 또는 가린 I null, day:거래일, currency, amountMinor, tax:pre/after 또는 B만 null, invoiceId:B의 D ID 또는 I만 null. receiptId는 B의 sourceId에서 복구하며 내부 clientId/projectId는 응답 제외 |
| Category | id:ID,name:string,color:6자리 hex 앞 #,group:string 그룹 키,locked:boolean. G별 한 번. 현재 선택지 없는 경우 [] |
| ExpenseRow | id:ID,revision:R,name:string,amountMinor,currency,day,categoryId:ID 또는 null, personal·billable·reimbursed·hasReceipt:boolean, billingStatus:unbilled/billed, recurring:null 또는 {interval:int 1..9999,unit:days/weeks/months/years}. 완료 잠금과 선택·색·반복 표시용 |
| ExpenseDetail | ExpenseRow+projectId·clientId:귀속 ID 또는 미연결 null(일반 소속의 clientId도 null), note:string(0..5000 UTF-16) 또는 일반 소속 null, attachment:[ASSET-02](ASSET_API.md#api-asset-02) AssetRef 또는 null. W는 경로에서 매핑, 반입 원문/내부 저장 위치/Blob 제외. G 이름·색은 같은 W의 categories, 프로젝트 표시는 허용된 프로젝트 조회에서 받는다 |

hasAny는 overview·dashboard의 전체·incomes의 수입·expenses의 비용 각각에서 **권한과 지원 거래일 경계 적용 후**, S·기간·통화·비용 목록 필터·페이지 적용 전에만 검사한다. O가 개인만 보유하고 표시를 끄면 조건 결과 없음이다. N은 같은 경우 개인 존재도 모른다. total은 필터 전체 건수다. overview·dashboard의 기간 내 거래 0건은 monthsData가 비었을 때만이다. 손익 0만으로 빈 화면을 만들지 않는다. hasAny=false는 최초 빈 안내, true이면서 조건 0건이면 기간/필터 안내, total>0인데 현재 페이지만 비면 페이지 복귀다. 조회 실패에 이 값을 만들지 않는다. 단건 income은 위임된 표시 ID를 경로 인가의 대체로 쓰지 않는다. 비용 목록의 첨부 유무는 현재 열람 가능한 비용에서만 조회·검색한다. N의 projectId는 확인한 J의 상세 링크에 한정한다. N에서 메모·고객 ID·첨부가 null인 것은 편집용 빈 값이나 파일 유실 증거가 아니다.

`Invoices.ReadReceiptIncome`의 number로 `Invoice {number}`, day=paidDate, tax=null을 만든다. 목 read는 W와 D 확인 후 B.id Map과 W:ledger-receipt:B를 사용한다. live adapter는 source=invoice로 바꾸고 r_ 전체를 표시 ID로 유지한다. 같은 원시 UUID의 m_/r_도 충돌하지 않는다. Map 덮어쓰기로 다른 B 귀속 오류를 숨기지 않는다. 손상된 D/B·통화·필수 원본·허용 집합 판정 실패는 503, 타 공간/비허용 단건은 404. 원본 입금일은 5-19에서 1900..9998과 기록 UTC 오늘 이하, I는 2100까지 미래 허용이다. 2101 이후 B를 잘라 2100으로 넣지 않는다. 단건은 원본 일자 그대로, 기간 집계와 hasAny의 범위는 현 장부 지원일만이다. 범위 밖 자료 도입 시 기간·차트 소비자 확대 합의 전 전 기간 이관 완료로 처리하지 않는다. live에서 허용 범위 밖 B가 발견되면 해당 수입 의존 화면의 전 기간 존재·완전성 판정을 중단한다(503 READ_FAILED). 이행 검사와 거래일 상한 도달 전에 장부 날짜·picker·축 범위를 함께 넓히는 것이 선행 조건이다. 현재 5-19의 미래일 차단 때문에 현시점 정상 기록으로 2101년 B가 생기지 않는다.

**수입 연속 읽기**. 목의 단일 표와 날짜순 탐색은 유지한다. 100은 전송 단위 후보이고 업무 건수 제한이 아니다. after는 직전 응답의 nextAfter 그대로, 최초 생략이다. pageSize는 정규 양의 십진만 허용한다. 같은 W·허용 범위·기간·통화 안의 원본으로 경계 날짜와 출처를 재확인한다. 형식 오류 400, 삭제·범위 밖·미허용은 공통 404로 현재 표를 처음부터 다시 읽는다. 임의의 유효 경계를 보내도 앞 행을 건너뛸 뿐이다. 경계 다음 k+1번째가 있을 때만 반환한 k번째의 id를 nextAfter로 쓴다. 각 응답의 total·incomeMinor는 경계 전 조건 전체다. 총액을 구간끼리 더하지 않는다. 위아래 탐색은 키보드로도 가능한 현재 구간과 이전 경계 이력으로 제한하고 이탈·접근 변경 때 비운다. 다음 구간 실패 시 같은 경계 GET만 Retry한다. 요청 사이의 고정 snapshot은 보장하지 않는다. 신규 행이 경계 앞에 생기면 처음부터 갱신할 때 보인다. 변경 통지·합계/건수 차이·주체/조건 변경 때 기존 구간을 버린다. 금액과 건수가 같아도 서로 다른 관찰의 행을 한 확정본으로 합치지 않는다. 수입 전량 전송과 날짜 분할은 하루에 거래가 몰리면 복구할 수 없고 offset은 앞 거래 변경 때 행을 건너뛸 수 있다. 임의 페이지 이동이 있는 비용만 offset을 유지한다. 동일 날짜·금액인 같은 UUID의 수동·입금 두 행만 있고 k=1이면 m_ 다음 r_가 한 번씩 반환된다. 직접 진입 시 현재 구간에 없다는 이유로 404로 만들지 않는다.

### 비용 필터와 표시

- page=1..999999 기본 1, pageSize 생략 또는 25만. 정규 양의 십진. pages=max(1,ceil(total/25)). 범위 밖은 200 빈 items와 실제 total/pages, FE는 필터 초기화나 유효 페이지 이동을 안내한다. 최대 접근 페이지를 넘는 전집합은 조용히 자르지 않고 규모 한계 오류로 분리한다. 첫 페이지부터 다시 확인해야 하는 변경을 cursor로 은폐하지 않는다. 현재 임의 페이지·전체 건수 동작에 맞춰 offset을 채택한다.
- from·to·currency 각각 선택, 모두 빠지면 전 기간·통화. 한쪽만 있으면 열린 경계. amountMin, amountMax 선택 시 통화 필수, 03과 같은 십진 형태에 **공백 허용 없이** 0 가능, 최소≤최대, 양끝 포함. 다른 통화를 금액 하나로 비교·합산하지 않는다.
- categoryId는 UUID를 쉼표로 이은 단일 값, 1..현재 허용 분류 수, 공란·중복 금지, 선택 순서 유지·조건은 OR. clientId,projectId 각각 단일 ID, 같이 주면 같은 고객이며 현재 J 필수. 잘못된 조합 400, 미허용 선택지 404. hasReceipt는 query true/false, 실제 활성 참조 EXISTS. 서로 다른 조건은 AND.
- status 한 개의 정확한 문자열. `Uncategorized`는 categoryId=null, `Billable, reimbursed`와 `Billable, not-reimbursed`는 billable과 상환 참/거짓, `Non-billable`은 !billable, `Recurring`은 recurring 존재, `Questionable Deduction`은 해당 표지 true. billed와 reimbursed는 별도다. 분류 없는 행과 끊어진 외부 키를 구분한다.
- 목 eq와 윤곽 q는 비용명 검색이다. live는 URL 유출을 피하려고 expenses에만 X-Ledger-Search 단일 헤더로 전달한다. UTF-8을 padding 없는 정규 base64url로 인코딩, 복호 후 원문 UTF-16 1..200, 유효 단일행, 공백만이면 FE 생략, 서버 공백 단독 거절. trim 후 en-US 소문자화한 양쪽의 문자 그대로 부분 일치. 한글·일본어·결합문자 보존, %·_·역슬래시도 문자다. 바인딩한 strpos 또는 escape 적용, 임의 정규식 금지. 인코딩은 보안 수단이 아니다. 값은 03 name의 금지 문자 규칙을 trim 전에 적용한다. 최대 200 UTF-16 단위는 UTF-8 600바이트, 무패딩 헤더 800 ASCII자 이하다. 길이·알파벳을 먼저 제한하고 padding·쉼표·중복·잘못된 UTF-8·비정규 잔여 비트를 엄격한 디코드와 재인코드 일치로 거절한다. 총 헤더 한도는 인증 헤더까지 합쳐 gateway에서 확인한다. query는 이력/Referrer, 별도 POST는 읽기·재시도 경로 이중화 비용이 있다. 헤더도 proxy·APM에서 원문·인코딩값 모두 수집 금지다. 목 eq가 이미 남긴 과거 이력·로그는 replace로 회수할 수 없다.
- sort 생략은 X 추가 순서와 id ASC. 명시 name/day/category/amount, order 생략 asc 또는 desc, order 단독 금지. category는 이름(미지정 빈 문자열), amount는 통화 코드 후 최소단위, 동률 id도 같은 방향이다. 목 브라우저 기본 localeCompare의 환경 차이를 제거하도록 live 이름·분류는 서버 고정 ICU en-US 기본 비교와 판본, ID는 UUID 바이트로 고정하고 FE 재정렬 금지. 한·일·영·기호 동률과 업그레이드는 Q-026. 영수증·G·상태·금액·검색·페이지 조건은 개요·수입·project·dashboard에 전파하지 않는다.

### 원 명령 읽기

Result는 미관찰 `{state:"unobserved"}` 외에는 operation:DISPLAY/CREATE/DELETE 또는 [비용 4종](#expense-recovery)과 state가 필수다. 앞 세 operation 모두 bound는 canResume:boolean과 executeUntil:UTC ISO 밀리초 필수. 현재 같은 실행 세대·자격·기한과 02 당시 기대 S 판 및 증가 여유, 04 당시 대상 I의 활성 조건을 해당 명령에 적용해 true 후보를 결정하며 원 입력 보유·동일성은 쓰기에서만 검증한다. closed는 실제 미적용 마감된 명령만, 결과와 실행 권한 없음. applied는 httpStatus:200/201/204와 result:각 최초 성공 DTO(204만 null) 필수. 현재 S나 I를 조회해서 과거 값을 합성하지 않는다. result는 원문이 없어도 현재 O+원 M/A가 키로 조회한다. 확인 중 잠금 한도 409 OPERATION_PENDING, 조회 기한 도달 410 RESULT_EXPIRED, 계보·판독 불명 503 RESULT_UNKNOWN. bound 기한 경과 후 마감 전에는 false다. unobserved는 현재 W/M의 키와 접수 이력이 없을 때만이다. 기존 K의 A 불일치나 근거 불명은 비공개로 중단한다. closed는 state·operation만 반환한다. applied에 원문·현재 값·canResume을 덧붙이지 않는다. GET은 마감·재개를 하지 않는다. 클라이언트는 예상 operation과 응답이 다르면 진행하지 않는다. 키만으로 동일 operation의 입력 일치를 검증할 수 없으며 실제 비교는 변경 요청에서 한다.

### 01 요청과 정상 200 예시

이후 02~04 예시와 같은 W의 순서다. P 하나의 청구 101에 1월 31일 USD 30 입금 B, 2월 1일 개인 비용 4와 사업 비용 12(프로젝트 귀속·청구 가능·미상환) 한 건씩 있다. G는 비었다. 사업 비용 판 1은 최초 판 0에서 이미 한 번 저장한 예다. 개인 비용은 잠긴 PERSONAL 분류가 없어 개별 저장에서 categoryId=null인 사례다. S가 없을 때 `GET /api/workspaces/W/ledger?view=categories`.

```json
{"items":[],"setting":{"includePersonal":true,"revision":0}}
```

02 k2로 false를 저장하고 03 k3를 실행한 뒤 `GET /api/workspaces/W/ledger?view=overview&from=2026-01-31&to=2026-02-01&currency=USD`. O가 관찰한 아래 예시들에서 개인 비용은 목록·집계에서 빠진다.

```json
{"currency":"USD","manualMinor":"2000","paidMinor":"3000","expenseMinor":"1200","profitMinor":"3800","monthsData":[{"month":"2026-01","manualMinor":"0","paidMinor":"3000","expenseMinor":"0"},{"month":"2026-02","manualMinor":"2000","paidMinor":"0","expenseMinor":"1200"}],"hasAny":true,"months":2,"billableMinor":"1200","nonBillableMinor":"0","categories":[],"uncategorizedMinor":"1200"}
```

`GET /api/workspaces/W/ledger?view=dashboard&from=2026-01-31&to=2026-02-01&currency=USD`

```json
{"currency":"USD","manualMinor":"2000","paidMinor":"3000","expenseMinor":"1200","profitMinor":"3800","monthsData":[{"month":"2026-01","manualMinor":"0","paidMinor":"3000","expenseMinor":"0"},{"month":"2026-02","manualMinor":"2000","paidMinor":"0","expenseMinor":"1200"}],"hasAny":true}
```

`GET /api/workspaces/W/ledger?view=incomes&from=2026-01-31&to=2026-02-01&currency=USD`

```json
{"items":[{"id":"m_30000000-0000-4000-8000-000000000001","source":"manual","sourceId":"30000000-0000-4000-8000-000000000001","name":"자문","amountMinor":"2000","currency":"USD","day":"2026-02-01","tax":"pre","invoiceId":null},{"id":"r_30000000-0000-4000-8000-000000000002","source":"invoiceReceipt","sourceId":"30000000-0000-4000-8000-000000000002","name":"Invoice 101","amountMinor":"3000","currency":"USD","day":"2026-01-31","tax":null,"invoiceId":"30000000-0000-4000-8000-000000000003"}],"total":"2","hasAny":true,"incomeMinor":"5000","nextAfter":null}
```

같은 조건에서 pageSize=1이면 첫 항목은 위 m_ 행 하나, nextAfter는 바로 그 id다. 다음 요청에 같은 pageSize와 after=m_30000000-0000-4000-8000-000000000001을 붙이면 위 r_ 행 하나와 nextAfter=null이다. 양쪽 모두 total="2", incomeMinor="5000", hasAny=true다. 두 번째 요청 직전 m_ 행이 삭제되면 404 후 첫 구간부터 다시 읽어 total="1", incomeMinor="3000"을 받는다.

`GET /api/workspaces/W/ledger?view=income&incomeId=m_30000000-0000-4000-8000-000000000001`

```json
{"item":{"id":"m_30000000-0000-4000-8000-000000000001","source":"manual","sourceId":"30000000-0000-4000-8000-000000000001","name":"자문","amountMinor":"2000","currency":"USD","day":"2026-02-01","tax":"pre","invoiceId":null}}
```

`GET /api/workspaces/W/ledger?view=expenses&currency=USD&amountMin=0&amountMax=12.00&hasReceipt=false&sort=amount&order=desc&page=1&pageSize=25`, X-Ledger-Search `UHJpbnQ`(Print).

```json
{"items":[{"id":"30000000-0000-4000-8000-000000000004","revision":1,"name":"Print","amountMinor":"1200","currency":"USD","day":"2026-02-01","categoryId":null,"personal":false,"billable":true,"reimbursed":false,"billingStatus":"unbilled","recurring":null,"hasReceipt":false}],"page":1,"pageSize":25,"pages":"1","total":"1","hasAny":true}
```

`GET /api/workspaces/W/ledger?view=expense&expenseId=30000000-0000-4000-8000-000000000004`

```json
{"item":{"id":"30000000-0000-4000-8000-000000000004","revision":1,"name":"Print","amountMinor":"1200","currency":"USD","day":"2026-02-01","categoryId":null,"personal":false,"billable":true,"reimbursed":false,"billingStatus":"unbilled","recurring":null,"hasReceipt":false,"projectId":"30000000-0000-4000-8000-000000000005","clientId":"30000000-0000-4000-8000-000000000006","note":"","attachment":null}}
```

`GET /api/workspaces/W/ledger?view=project&projectId=30000000-0000-4000-8000-000000000005`

```json
{"items":[{"currency":"USD","totalMinor":"1200","nonReimbursedMinor":"1200","reimbursedMinor":"0"}]}
```

`GET /api/workspaces/W/ledger?view=result`. 각 본문은 별도 관찰이다. k3 최초 지연, T1 뒤 원 세대, T2 뒤 순이다. 마지막 closed는 같은 입력의 독립 미실행 키 `20000000-0000-4000-8000-000000000009`가 마감된 별도 분기다.

```json
{"state":"unobserved"}
```

```json
{"state":"bound","operation":"CREATE","canResume":true,"executeUntil":"2026-02-01T11:00:00.000Z"}
```

```json
{"state":"applied","operation":"CREATE","httpStatus":201,"result":{"incomeId":"m_30000000-0000-4000-8000-000000000001"}}
```

```json
{"state":"closed","operation":"CREATE"}
```

<a id="api-ledger-02"></a>
## API-LEDGER-02 — 개인 비용 포함 표시 설정

- **연결 요구·관계:** [REQ-LED-001](../../FUNCTIONAL_SPEC.md#fn-req-led-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-001)

`PUT /api/workspaces/:workspaceId/ledger/display-settings` · O · LedgerCategories의 체크 변경만. 01 categories의 당시 S를 기준으로 공간 공통 표시를 대입한다. 클릭과 동시에 같은 대상·값·키를 고정한다. 5-7 사용자 설정과 독립이다.

| LedgerPreferenceRequest/Response | 타입과 동작 |
| --- | --- |
| body includePersonal, expectedRevision | boolean과 R 필수. false·0 정상. 미존재 때만 가상 R0 |
| 200 includePersonal, revision | 당시 대입 boolean, 확정 R≥1. 다른 Owner의 현재 S는 categories로 다시 확인 |

`PUT /api/workspaces/W/ledger/display-settings`, Idempotency-Key k2. 요청, 성공, 01 result(k2) 순이다.

```json
{"includePersonal":false,"expectedRevision":0}
```

```json
{"includePersonal":false,"revision":1}
```

```json
{"state":"applied","operation":"DISPLAY","httpStatus":200,"result":{"includePersonal":false,"revision":1}}
```

S가 없으면 true로 읽고 최초 명시 대입에 행을 만든다. 같은 값도 새 명령이면 R+1, 같은 키 재생은 당시 판만 반환한다. T1에 기대 R·값을 결합하고 T2에서 S의 조건부 1행과 K 성공·필수 이력을 함께 확정한다. T2 실패 후 같은 키·반대 값은 409다. 낡은 기대판·고갈 409, rollback 시 기존 표시와 입력 보존, 실패 중 다른 토글 차단. 저장 후 categories와 overview·expenses·dashboard만 다시 읽고 개인 여부·P·청구·파일·이미 준비된 CSV는 그대로 둔다. 상세 권한에는 변화가 없다.

<a id="api-ledger-03"></a>
## API-LEDGER-03 — 수동 수입 추가

- **연결 요구·관계:** [REQ-LED-002](../../FUNCTIONAL_SPEC.md#fn-req-led-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-002)

`POST /api/workspaces/:workspaceId/manual-incomes` · O · IncomeWorkspace의 Add/IncomeEditor 제출. 원문은 편집기에 보관한다. 다음 다섯 키만 모두 필수다. source·invoiceId·receiptId·clientId·projectId·ownerId·actorId·createdAt·amountMinor·attachment는 받지 않는다.

| ManualIncomeRequest/Response | 검증·기본 표시와 응답 |
| --- | --- |
| body name | string, 초기 빈 문자열. 단일행, 유효 UTF-8·Unicode scalar, NUL·고립 surrogate·C0/DEL/C1·줄/문단 구분자(탭·CRLF 포함) 원문 거절. ECMAScript trim 결과 UTF-16 1..200. 내부 일반 공백·한/일·이모지·결합문자 유지. 화면 밖 제어값은 목 trim보다 엄격 |
| amount | string, 초기 빈 값. 제어문자 거절 뒤 외곽 trim, ASCII 숫자 1..9자리와 선택적 점+숫자 1..2자리. 정수부×100+우측 0 채운 소수부를 정수로 계산해 1..99999999999. float 변환·반올림 금지 |
| currency, day | 지원 통화 문자열, 최초 USD. day는 앞의 실제 거래일. UTC 시계의 오늘을 UI 초기값으로만 쓴다. 보고 기간이나 사용자 계정 통화로 대체하지 않음 |
| taxBasis | pre 또는 after 문자열, 최초 pre, 목 tax와 대응. taxBasis를 필수 저장하되 합계에 그대로 원금 사용. B의 tax=null·청구서 세금·비용 정보와 분리 |
| 201 incomeId | 생성 I의 m_ 표시 ID 문자열. 명칭·금액·현재 활성 여부는 01에서 재인가 |

`POST /api/workspaces/W/manual-incomes`, Idempotency-Key k3. 02 뒤 요청과 최초 성공이다.

```json
{"name":" 자문 ","amount":"020.00","currency":"USD","day":"2026-02-01","taxBasis":"pre"}
```

```json
{"incomeId":"m_30000000-0000-4000-8000-000000000001"}
```

0.01→1, 1/1.0/1.00→100, 001.20→120, 외곽 일반 공백이 있는 999999999.99→99999999999. 0/0.00, 1000000000, -0·음수·+1, .5·1., 1.001·0.009, 지수·쉼표·통화기호·내부 공백·Infinity·NaN·MAX_SAFE_INTEGER·과장문 거절. 제출 전 원문 편집과 동일 원문 Retry, 서버 지문과 DB는 정규형이다. pre↔after는 다른 입력, 재조회에서는 소수 2자리 통화 표시다. 매출 과세·소득세·실수령액 계산 없음.

400은 확실한 미결합일 때 필드 보정, 최초 유효 스냅샷부터 고정. DB 4~5절대로 T1 K 결합, T2 I·K 성공·필수 이력. T2 rollback 시 BOUND만 남는다. 같은 키 다른 입력/operation은 409, 다른 키 같은 내용의 의도적 추가는 허용한다. 확인 실패 시 아래 복구표를 따른다. 201 이후 overview·incomes·dashboard 무효화와 income 단건을 분리한다.

<a id="api-ledger-04"></a>
## API-LEDGER-04 — 수동 수입 삭제

- **연결 요구·관계:** [REQ-LED-002](../../FUNCTIONAL_SPEC.md#fn-req-led-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-002)

`DELETE /api/workspaces/:workspaceId/manual-incomes/:incomeId` · O · 수동 행 메뉴→삭제 확인창에서 확인할 때만 호출한다.

| ManualIncomeDeleteRequest/Response | 규칙 |
| --- | --- |
| path incomeId | 필수 m_와 정규 UUID. r_, raw receiptId·invoiceId·합성 목 키·공백은 400. m_ 접두사를 임의로 붙여도 W/I와 현재 권한을 검사한다. 접두를 바꾼 값과 일치하는 I가 없으면 404다. B와 동일 UUID인 독립 I가 실제로 있다면 O의 유효한 m_ 요청은 그 I만 지정한다. 서버는 문자열의 편집 이력을 알 수 없다. FE는 source=manual, sourceId와 m_의 일치, 현재 W의 단건을 확인창에 고정하며 B로부터 삭제 키를 만들지 않는다. 불변 단건에 expectedRevision·query·body 없음 |
| 204 | **Body: 없음**. JSON 파싱 금지. 성공 여부는 같은 키 result로 확인한다 |

`DELETE /api/workspaces/W/manual-incomes/m_30000000-0000-4000-8000-000000000001`, Idempotency-Key k4, 요청 **Body: 없음**, 응답 `204 No Content`, **Body: 없음**. 이어서 `GET /api/workspaces/W/ledger?view=result`에 X-Ledger-Result k4.

```json
{"state":"applied","operation":"DELETE","httpStatus":204,"result":null}
```

`GET /api/workspaces/W/ledger?view=overview&from=2026-01-31&to=2026-02-01&currency=USD`. 수입은 B 한 건만 남아 3000−1200=1800, I 상세는 404, k3 결과는 최초 201 그대로다.

```json
{"currency":"USD","manualMinor":"0","paidMinor":"3000","expenseMinor":"1200","profitMinor":"1800","monthsData":[{"month":"2026-01","manualMinor":"0","paidMinor":"3000","expenseMinor":"0"},{"month":"2026-02","manualMinor":"0","paidMinor":"0","expenseMinor":"1200"}],"hasAny":true,"months":2,"billableMinor":"1200","nonBillableMinor":"0","categories":[],"uncategorizedMinor":"1200"}
```

같은 키·다른 대상은 409, 다른 키로 이미 삭제된 I·타 공간·부재는 404. 404만으로 본인 명령 성공을 추정하지 않는다. T1에 살아 있는 W/I를 결합한다. T2에서 I 논리 종료·K 성공·필수 이력을 함께 확정하거나 함께 rollback한다. T2 실패 뒤 다른 I로 같은 키를 쓰면 409다. 취소·이탈은 서버 rollback 신호가 아니다. 성공 후 상세·선택과 삭제 제어를 먼저 내리고 수입·개요·dashboard만 재조회한다. 마지막 행 삭제 후 수입 첫 구간부터 재조회해 필터 밖과 실제 빈 상태를 나눈다. 청구 입금·증빙·원 생성 결과·프로젝트에 변경 없음.

### 5-25 공통 오류·재조회와 모듈 경계

| HTTP / error | 대응과 복귀 |
| --- | --- |
| 400 VALIDATION_FAILED·INVALID_RELATION, 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE | 형식·필드·관계·금액 오류나 초과, 변경 없음. 허용 field로 첫 오류 연결. 과도한 header는 gateway 431도 정규화 |
| 401 AUTH_REQUIRED·SESSION_EXPIRED, 403 FORBIDDEN, 404 NOT_FOUND | 제한 인증·로그아웃·회수·다른 공간·가려진 원본. 캐시·민감 입력 폐기, 대상 대체 금지. 04 다른 Owner 선삭제는 목록만 갱신 |
| 409 REVISION_CONFLICT·STATE_CONFLICT | M/표시 판 변경, 판 소진, 읽기 중 가시성 변경 지속, 실행 세대 불일치·마감. 현재본 재확인, 입력 자동 덮기 금지 |
| 409 IDEMPOTENCY_MISMATCH·OPERATION_PENDING, 410 RESULT_EXPIRED | 같은 키 다른 유효 입력, 키 경합, 결과 보존 종료. 진행 중은 원 키 확인, 기한 뒤 새 쓰기로 재해석 금지 |
| 429 RATE_LIMITED, 503 READ_FAILED·WRITE_FAILED·RESULT_UNKNOWN, 500 INTERNAL_ERROR | 조회 장애·원본 손상·예산 초과, 확실한 rollback, commit/복구 불명, 예기치 않은 오류 분리. 재시도 가능성·commitState는 별개다 |

예시 02의 오래된 기대판을 새 키로 보낸 경우 공통 오류다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","field":"expectedRevision","retryable":false}
```

- 02~04는 [DB 4~5절](../DB-SCHEMA/LEDGER.md)의 동일 주체·정규 입력·현재 접근 → 과거 성공 → 미완료 → 새 전제 순서다. 원 키는 전송 직전 한 번 묶고 편집 화면을 넘어 같은 로그인 메모리의 미확정 항목으로 분리한다. business 성공 응답이 정상 파싱되거나 applied면 즉시 success를 고정한다. 이후 READ_FAILED·404는 현재 조회의 상태다. 201·204·200을 받은 뒤 GET 실패에 **GET만 Retry**하고 이전 알림을 새 화면에 내지 않는다.
- 타임아웃·송신 후 취소·5xx·응답 구조 불명은 결과 조회 우선. unobserved는 원 요청 지연 가능, 원 입력·같은 키·원 M/A와 같은 실행 문맥에서만 명시 재시도한다. bound true도 최초 요청 그대로 재전송해야 하며 T2에서 다시 검사한다. false는 실행 중단, closed는 해당 명령의 효과 없이 마감, 410·계보 불명·키 유실은 자동 재실행 금지. 02의 뒤늦은 반대 대입과 04의 다른 대상 선택도 원 키로 실행할 수 없다. 새 로그인 세대에서 옛 요청을 새 access로 재포장하지 않는다. 키만 있는 동일 M/A 현재 O는 원 결과 확인만, 다른 M/A는 과거 행 접근 불가다. stale bearer 요청은 무조건 거절한다.
- FE는 유효성 실패 전에는 입력을 보정하고 최초 유효 snapshot 후에는 동일 Retry와 닫기만 제공한다. 03이 서버 형식 오류로 확실히 미결합된 경우도 이미 보낸 요청이 있다면 그 키의 지연 실행 가능성을 따로 판단한다. 확인 없이 새 키로 보정본을 자동 제출하지 않는다. 원 키/입력이 없는 새로고침에는 현재 목록·설정만 재조회하고 ‘이전 결과를 확인할 수 없음’을 구분한다. 이름·날짜·금액 일치나 대상 부재는 성공 증명이 아니다. 일반 로그·URL·영속 브라우저 저장으로 키 유실을 해결하지 않는다.
- 5-19 입금 commit 후 01 incomes·income·overview·dashboard를 무효화한다. INVOICE-12의 T1/2와 원 결과는 그대로 두며 장부에서 추가 입금을 실행하지 않는다. 장부 수입에서 D로 이동한 뒤에만 INVOICE-02, 명시 입금은 별도 12, 연결 확인은 해당 13이다. NAV-03의 Sent 미수/연체는 issued 기간, max(0,total−paid)와 due<UTC 오늘로 구분한다. 기간 내 paidDate의 B와 수동 I를 각각 Paid & Pending·Other Income에 표시하고 미수와 합쳐 재산정하지 않는다. 별도 응답의 관찰 시점 차이는 양쪽 재조회하고 한쪽 실패를 다른 쪽 0으로 바꾸지 않는다. 목의 row.workspaceId는 요청 W로, receiptId는 B의 sourceId로만 매핑한다. 입금 저장은 INV-008의 직접 호출이다. LED-002 수입 화면에서는 12를 호출하지 않는다. 대시보드 두 카드의 공통 변화는 01과 NAV-03을 각각 무효화한다. 입금 직후 해당 기간 B와 별도로 기존 Sent의 전액 수납 전후 상태에 따라 발행 기간의 미수·연체도 갱신한다. 예를 들어 1월 발행 10000에 2월 B 3000만 있으면 Sent 잔액은 1월 7000, 2월 입금은 3000이다. due=오늘은 미수, 이전이면 연체다.
- 5-26 변경·5-27 반입 확정은 X 목록·직접 상세·분류·개요·dashboard·이전 및 이후 P를 무효화한다. 07 분류 추가는 categories와 개요·필터/선택지, 정렬을 다시 읽는다. 비용 상세는 잠긴 billed 또는 reimbursed여도 열람권과 편집권을 구분한다. 일괄 편집은 현재 페이지의 명시 X ID와 revision만 인계한다. 5-27의 CSV는 개요에서 emptyExpenseFilters+확정 기간·통화, 비용 탭에서 filters.applied를 넘기되 페이지·선택은 제외한다. 09·10은 N 개인 자료 차단과 현재 J를 동일하게 검사하고 이전 준비본은 유지한다. 시점 후 접근이 축소되면 기존 snapshot 공개를 차단한다. 손익 보고서·청구 CSV·연결·세금 체험은 비활성 안내이며 홍보 닫기는 브라우저 동작이다. 검색·고객·회사·개인 설정에 장부 조회를 새로 만들지 않는다. 표시 설정 변경 뒤 및 파일 교체·권한 회수 뒤에도 이전 CSV의 노출 허용 여부를 현재 권한에서 재검사한다. 시간 경과나 표시 필터 변경만으로 확정 자료를 새 조건으로 재작성하지 않는다.
- X의 hasReceipt는 증빙 존재, B는 입금 사실이다. X당 활성 EXPENSE.RECEIPT 0..1을 검사한다. 다중 활성·귀속 손상은 원본 금액을 증식시키지 않고 해당 증빙 판정이 필요한 요청을 실패시킨다. 비용 목록과 상세는 같은 hasReceipt 기준이다. 활성 참조의 바이트만 일시 불가하면 true와 상세의 사용 가능 메타를 유지하고 증빙만 실패 표시한다. 가려진 메타·파일 없는 목 표본은 attachment=null로 구분한다. null이면 바이트 요청을 만들지 않고 O에게만 실제 유실을 안내한다. AssetRef가 있을 때만 ASSET-02를 별도 호출한다. 5-5 이미지 PNG/JPEG/WebP 1..2097152 byte·trim 후 비공백 파일명(원문 UTF-16 ≤200)·실제 내용·decode 검사, 01 수신과 업무 연결 분리, 부모 O+J 확인 후 현재 refId만 02로 읽는다. 보존 중인 옛 파일은 일반 조회에서 제외한다. X 저장/교체·정리 경합은 부모→객체→참조 순, 같은 T에서 연결과 업무 판 확정, 바이트 전송 직전 다시 인가한다. 활성 link가 있으나 메타 판독이 실패하면 O 편집을 열지 않는다. 메타 오류와 바이트 장애를 구분한다. 유지·교체·제거는 명시적으로 구분하고 기존 link를 유지한 채 P를 바꾸는 경우에도 현재 X의 새 귀속으로 권한을 다시 검사한다. 최초 수신 P 검증과 변경 후의 접근은 별개다.

**5-26·27 인계**. `attachment`는 {assetId:ID,refId:ID,displayName:string 또는 null,mediaType:image/png·image/jpeg·image/webp,sizeBytes:int 1..2097152}다. 05·06의 최초 성공 {expenseId,revision} 뒤 01의 ExpenseDetail을 다시 받아 amountMinor 문자열, 회수·잠금 판정용 billingStatus, 반복 interval과 저장 입력 recurrence.count의 변환, 추가 순서·귀속·개인 범위·영수증 참조 일치를 확인한다. 메모·증빙이 가려진 N 응답을 편집 원본으로 쓰지 않는다. 활성 메타가 존재해도 O+현재 X 및 J 재확인에 실패하면 바이트는 제공하지 않는다. 금액·목록·categoryId는 바이트 재시도에 따라 변경하지 않는다. G 추가 직후 X의 분류가 이전 categories에 없으면 두 관찰을 갱신하고 계속 불일치할 때만 손상 처리한다. 편집은 [전체 입력 규격](#expense-fields), CSV 저장은 5-27의 범위다.

### 화면 수명과 전환

1. `/app/bookkeeping`와 pending 별칭(`/app/pending/bookkeeping`, `/app/pending/expenses`)에서 tab 생략=overview, income·expenses·categories를 허용한다. income/expense는 각 대응 탭의 비어 있지 않은 단건 ID만. bank=connect는 expenses이며 단건 없는 소개 전용이다. 서로 다른 탭의 ID·중복 소유 query·잘못된 날짜/enum·비정상 escape는 거절한다. 현재 URLSearchParams.get의 첫 값 채택을 강화한다. 타 공간 ID는 서버가 404로 숨긴다. 잘못된 URL은 자동 실행 없이 복구 제어로 알려진 조건만 replace, 무관한 hash·검증된 state를 보존한다.
2. 목 기본 from=2024-01-01, to=2024-02-06, USD. 끝 한쪽을 생략해 기본 반대쪽과 역전될 때만 주어진 날에 맞춘다. 표본 기간은 adapter의 최초 화면 값이며 DB 오늘 기본값으로 쓰지 않는다. 개요는 OverviewPeriod 기간/통화 창, 수입·분류는 LedgerPeriod에서 확정한 값만 이동한다. 비용은 빈 날짜/통화=전체로 허용, 타 탭 이동 시 빈 조건 제거. UTC 기준 Last 30/90 Days는 오늘에서 30/90일을 뺀 양끝 포함 31/91일, This Month/Year는 첫날~오늘, Last Month/Year는 이전 달/해 전체, Last 3/6/12 Months는 해당 월 동일 일자(말일 상한)~오늘이다. 사용자 지정과 취소·reset은 적용본과 초안을 분리한다.
3. 비용 estatus/ecategory/eclient/eproject/emin/emax/ereceipt=yes 또는 no/eq/esort/edir/epage를 위 status/categoryId/clientId/projectId/amountMin/amountMax/hasReceipt/검색 헤더/sort/order/page로 변환한다. 현재 URL eq는 legacy 읽기 직후 제거하고 새 검색은 현재 방문의 메모리와 불투명한 이력 참조로 복귀한다. 다른 계정·공간·새로고침으로 원문이 없으면 복구 불가와 초기화를 표시하고 검색 해제된 결과를 원 결과로 쓰지 않는다. 고객 선택 CLIENT-01 choice expense, 프로젝트 PROJECT-01 choice expense-filter, 편집 O+J는 expense. 조건 변경 시 1페이지·선택 해제, 대화상자 취소는 유효한 동일 페이지 선택 유지. 잘못된 선택과 구판 상태로 일괄 실행 금지. 입력창의 미적용 검색 원문과 적용값을 구분한다. 목에서 정렬 없이 기본 방향을 URL에 남긴 경우 기본 asc를 HTTP에서 생략하고, 명시한 정렬이 있으면 방향과 함께 전달한다. 유효한 이전 eq만 한 번 해석한다. 브라우저 중복 값, 디코드 오류·조작한 복귀 state는 현재 요청으로 재사용하지 않는다.
4. 대시보드 ledgerFrom/ledgerTo/ledgerCurrency와 최근 기간(UTC 다섯 달 전 첫날~오늘)은 dashboard용이다. dashboardReturn(/app)·ledgerReturn(/app/bookkeeping)·expenseCreateOrigin(/app/projects/단일 ID)은 동일 W와 현재 접근 가능한 내부 경로, 검증된 query/hash/state만 허용한다. importReturn은 같은 W·현재 사용자와 /app/settings/integrations만 허용하고 파일 입력을 복원하지 않는다. URL이 권한을 주지 않는다. 개요에서 추가 성공 시 income 탭과 대상, 탭에서 추가한 기간 밖 수입은 안내와 Open으로 해당 단건에 진입한다. 직접 B 상세와 일반 행의 청구 Link를 구분한다. 필터 밖 항목을 합계에 끼워 넣지 않는다.
5. useBookkeeping의 keepPreviousData·자동 Retry 없음·gcTime=0을 참고한다. live에서는 adapter 모드·W·사용자·M ID/A·M 판·로그인 세대·가시성·view·전체 조건·조회 세대를 분리한다. 같은 접근의 일반 요청만 진행 중 병합, 검색·결과·변경은 병합하지 않는다. 이전 자료는 같은 허용 문맥의 대기 표시에만 사용하고 다른 주체·철회·인증 만료는 즉시 지운다. retained/placeholder로 쓰기·선택·권한·0건을 확정하지 않는다. 재진입·창 활성화·변경 성공·역할 변경 때 해당 현재 요청만 갱신한다. 추가·삭제 후 hasAny가 바뀔 수 있어 기간/통화 밖이어도 현재 수입·개요·dashboard와 관련 단건을, 표시 변경은 해당 W의 표시 의존 읽기만 재요청한다. 관찰 시점이 다른 두 응답에서 합계를 재조립하지 않는다.
6. useBookkeepingEntry의 location.key·contextRevision·runtime 판·방문 순번, useBookkeepingMutation의 AbortController와 최신성 검사를 성공·실패·finally·Retry·알림·초점 예약까지 유지한다. 저장 중 편집/중복 클릭 차단, 삭제 대상과 intent 고정, 저장 결과와 새 입력 분리. 닫기·Escape·앞뒤·같은 URL·탭·기간·공간 전환·reset 뒤 늦은 publish로 새 화면을 덮지 않는다. 목 normal·slow·empty·read-error·write-error·denied, 구독 publish와 최초 실패 주입을 검사한다. empty 목의 쓰기 차단은 live 실제 0건의 Owner에게 적용하지 않는다.
7. ko/ja/en 전환은 입력 원문·통화/일자·단건 키를 보존한다. composing·native isComposing·229·compositionend 직후 Enter는 차단, 첫 오류 필드와 요약 alert 연결, 재시도 가능 상태 공지. 닫힌 창의 호출자가 남으면 복귀하고 삭제된 경우 다음 행/목록 제목, 외부로 옮긴 초점은 유지한다. 키보드 표·차트·메뉴·날짜 선택, 좁은 화면 가로 탐색·확대·reduced motion은 후속 실제 브라우저 확인이다.

**adapter 호환**. live는 각 view의 결과형을 사용한다. 최소 응답에서 누락된 필드를 0·빈 배열로 채워 LedgerData 전체로 위조하지 않는다. N의 name=null·note=null은 액션과 화면용 대체 표현에서만 처리한다. k2·k3·k4의 결과와 현재 목록을 독립 보관하며 access 갱신 single-flight는 같은 로그인 세대의 명시 재전송만 지원한다. 기존 HttpExceptionFilter의 error 객체·문자열·일반 500과 신규 C05를 safeCode·field·retryable·requestId·commitState로 정규화한다. 원문 예외는 표시하지 않는다. field=taxBasis는 tax, 금액·일자는 해당 원문 제어에 매핑한다. 저장 성공 직후 새 화면에 도착한 이전 GET은 현재 요청 세대에서 탈락한다. 현재 목의 notice 번호와 rAF 초점 예약은 해당 방문에서만 유효하다. 특히 usePersonalPreference·useIncomeDraft·useIncomeDelete 안의 write→read를 live에서는 두 요청으로 분리한다. 200·201은 DTO를 검증하고 204는 본문 없이 확정한다. 201 후 타 O가 지웠다면 ‘생성 완료’와 ‘현재 조회 불가’를 함께 유지한다. 모달을 떠나도 동일 로그인에서 전송 중인 명령은 결과 확인 대상으로 남기고 뒤늦은 확정은 목록 무효화만 일으킨다. 보정 가능한 미전송 초안·새 입력을 과거 성공으로 지우지 않는다. 누락된 CORS 응답·파싱 실패와 중단된 HTTP는 확정 성공과 구분한다. 400 보정은 미결합이 확실한 원인만 허용하며 앞선 전송이 불명인 시도는 같은 키의 결과부터 확인한다. 현재 useIncomeDraft의 생성 후 배열 탐색과 useIncomeDelete의 배열 부재 판정은 연속 조회의 한 구간으로 대체할 수 없다. 각각 201의 단건 재조회와 204/원 결과를 사용한다. 실행이 끝난 뒤에는 목록 조회 실패로 같은 mutation의 오류 화면으로 돌아가지 않는다.

### 계산 수용표

금액은 아래 표 전체에서 최소 단위다. 거래일 그대로 YYYY-MM으로 그룹화하고 createdAt·recordedAt·deletedAt UTC와 분리한다. 1900-01-01, 2000-02-29, 2026/2100-02-28, 2100-12-31은 유효, 1900/2026/2100-02-29, 연도 밖·월 13·4월 31일·축약·시각 포함은 오류다. 2026-01-31T23:59:59.999Z와 02-01T00:00Z의 신규 UTC 기본 날짜는 각각 1월 31일과 2월 1일이다. 서울에서 첫 instant를 보더라도 기존 거래일을 다음날로 이동하지 않는다.

| 표본·관찰 순서 | I+B, X → 손익과 확인값 |
| --- | --- |
| 목 ledgerOverview 기본, 2024-01-01~02-06 | Upwork 10000+0, Lunch 1000+Prints 3000+Travel 12500=16500 → −6500, 월 2 평균 8250, billable 12500. 개인 제외 시 X=12500 → −2500. 운영 seed 없음 |
| USD I 0.10+0.20만, 같은 날 EUR 9와 GBP 3 | USD 10+20=30 → 30. EUR 900, GBP 300은 각자 독립. 비용만 30이면 −30, 둘 다 30이면 0. 개인만 30이면 제외 시 0건, 포함 시 −30 |
| D 10000, B1=3000, B2=2000, B3=5000 | 각 누적 3000→5000→10000, 잔액 7000→5000→0. B 3건 합 10000, 누적 합 18000 사용 금지. 같은 날도 세 건, 1/31·2/1·2/2면 월 3000·7000. 응답 소실·재생은 증가 0, rollback B 제외 |
| 같은 날 D1에 2000 두 번, D2에 2000, I 2000 | 수입 4건 8000. I 삭제 후 세 건 6000. 고객/프로젝트명 변경으로 B 수와 원금 불변, D2 접근 상실 시 4000만. 타 W B와 기간 밖 수입 제외 |
| JSON 예시 1/31~2/1, S true→false→I 삭제 | 03 추가 전 최초 3000−(1200+400)=1400. 02 후 1800. 03 후 1월 3000, 2월 2000−1200=800 → 3800, 평균 X 600, 미분류 100%. 04 후 B만 1800 |
| P1 사업 X 26건 각 100 중 10건 상환·그중 2건 billed, P1 연결 개인 400, P2 사업 500 | P1 개요 2600=상환 1000+미상환 1600. 재무 범위 승인 후 P1만 허용된 N의 장부 2600, 25+1건. O는 두 P 모두 접근하므로 S=false 3100, true 3500, 이 중 P1 필터는 2600 또는 3000이다. 같은 고객으로 P2 권한을 얻지 않는다 |
| 2025-12-31~2026-02-01, 1월 거래 없음 | 월수 3, 24개 표시 축에서 3개만 inPeriod, 빈 1월도 0. 일반 축의 기간 밖 tooltip은 0과 범위 밖 안내, compact 축에서는 제외. 해당 기간 거래 없음과 실제 최초 0건은 hasAny로 구분 |
| 최대 I 반복 | 90071×99999999999=9007099999909929, 90072건은 9007199999909928로 JS 안전 정수 초과. JSON·레이블·접근성 텍스트에 정확한 문자열 유지 |
| 비용 25/26/50/51건 각각 100 | pages는 1/2/2/3, 끝은 25/1/25/1건, 합 2500/2600/5000/5100이다. 51→50이면 3쪽은 빈 items와 total="50", pages="2"로 돌아와 2쪽을 다시 읽는다 |
| 같은 월 최대 I 90072건 + 1, X=9007199999909928 | I=9007199999909929, 이익 1. 두 합을 Number로 먼저 바꾸면 홀수 1이 사라진다. X가 해당 월에만 있고 관찰 2개월이면 월평균 4503599999954964, 한 달이면 X 전액이다 |

ledgerOverview의 관찰 그룹 Ads & Marketing, Personal, Contract Labor, Employee Benefits, Meals & Entertainment, Office Expenses, Other Expenses, Commissions & Fees, Services, Rent & Equipment, Travel, Vehicle, COGS, Uncategorized를 0으로 준비한다. 대문자 키와 새 그룹을 추가 순으로 결합하고 미분류 금액은 한 번만 합친다. 그룹 금액 내림차순 동률은 최초 순서다. 목은 미상 ID도 미분류지만 live 참조 손상은 실패다. 비율은 전체 X 대비 그룹/개별 분류 금액, 라벨 floor(100×그룹/X), X=0이면 0. 1/3 세 그룹은 33씩 99로 두고 원금은 보정하지 않는다. 자체 SVG는 수입 양·비용 음·위쪽 척도 최솟값 100, 최대 2412개월 축, 큰 금액은 정규화한 유한 좌표만 Number로 변환한다. tooltip 비용은 일반 양수·compact 음수, 0은 음의 0으로 출력하지 않는다. 좌우·Home/End 이동, Escape 닫기·초점 이탈을 보호한다. 최대 반복 합의 짝수 자체가 표현 가능해도 ±1 보장은 없다. 정수 몫·나머지로 소수점 두 자리 문자열을 만들고 [Intl의 십진 입력 처리](https://tc39.es/ecma402/#sec-tointlmathematicalvalue) 지원 환경에서 표시한다. 호환 경로는 BigInt 정수부와 지역별 구분자·소수부를 조립한다. Number로 되돌린 축약 표시는 정확한 tooltip·대체 텍스트의 근거로 사용하지 않는다.

### 보안·관측·후속 검사

- 허용 User Web Origin 정확 일치, 제공된 불허/null Origin 차단, 변경은 Origin 필수, GET 생략은 신뢰된 host와 same-origin 증거가 있을 때만 허용한다. 불일치·누락은 403 AUTH_ORIGIN_DENIED. 업무 경로는 자동 첨부 쿠키를 무시하고 앱 bearer와 이 검사를 함께 적용한다. OPTIONS는 자격/업무 호출 없이 실제 허용 method(GET/PUT/POST/DELETE 중 경로별 해당 값)와 해당 Content-Type·Authorization·공통 및 전용 헤더만 허용, Vary Origin, Access-Control-Expose-Headers는 X-Request-Id만, CORS와 업무 인가를 분리하고 이 경로에 Allow-Credentials 불필요. 실제 GET에서 view별 헤더를 재검사한다. 추적 ID는 ASCII 영숫자와 ._- 1..128만, 명령·조회·비밀 헤더와 같은 값이나 부적합 값은 서버 재발급한다. Cache-Control private, no-store, 브라우저·공유 CDN·service worker·분석·세션 재생 저장 금지, Referrer-Policy no-referrer. 검색·명령 키·header·본문·금액·일자·인적 정보·파일명·전체 URL·지문·token·쿠키는 proxy/APM/SQL bind·예외·프런트 로그에서도 제거한다. preflight는 query의 view와 제출값을 입증하지 않는다. 기허용 이름이라도 실제 요청에서 위치·조합·중복을 검사한다. 요청 ID와 민감 헤더의 값이 겹치면 추적 미들웨어 기록 전부터 요청 ID를 교체한다.
- event key는 각각 `onehand.ledger.read`(01, 허용 view 코드), `onehand.ledger.display`(02), `onehand.ledger.income_create`(03), `onehand.ledger.income_delete`(04)에 .succeeded/.failed 또는 실제 재생 .replayed. 공통 구조화 logger port에서 일반 읽기 DEBUG, 확정·재생 INFO, 접근·충돌·입력 WARN, 손상·예상 밖 장애·결과 불명 ERROR. requestId·소유자 모듈·안전한 작업 분류·소요·결과 코드·retryable·commitState만. 진단 실패와 필수 이력 실패를 구분한다. 예상 취소는 장애로 승격하지 않는다.
- FE의 page/컴포넌트는 입력·접근성, hook은 방문·요청·복귀, model은 순수 값·정확 계산, adapter는 목/live DTO·오류·구독 책임으로 유지한다. mock/live 혼합 조회 금지. BE 공개 함수와 transaction에는 금액 단위·동시성·귀속·실패 원인, FE에는 표본/실거래·composition·재생·초점 경계의 이유와 처리 단계, Prisma/COMMENT에는 [DB 2절](../DB-SCHEMA/LEDGER.md)의 의미를 한글로 기록한다.
- 한글 주석은 선언·데코레이터 바로 위에 BE `// 역할 :`(class/interface), `// API :`(controller method), `// 기능 :`(내부 함수와 mapper), FE `// 기능 :`(컴포넌트·hook·handler·adapter와 이름 있는 함수)를 쓴다. 복수 단계는 `// 1.`부터 의도와 순서를, 입력 고정·회수·복귀의 비자명한 제약은 `// 이유 :`, 불명확한 타입은 `// 의미 :`로 설명한다. 분기·부작용 callback 분리, 직접 console 출력 금지. DB는 `/// 기능 :`와 실제 COMMENT를 맞춘다.
- 후속 실행은 01 각 최소 DTO·J/개인 회수·두 페이지·동일 snapshot·첨부 손상, 02 R0 동시 대입·같은 값·다른 O, 03 T1/T2 실패와 입금 직후 재조회, 04 동시 승자·204 유실·삭제 후 옛 201, 전 경로 access refresh·preflight·마스킹·기한·정리·백업·느린 응답과 접근성 순으로 검증한다. 이번에는 정적 대조만 수행했다.

<a id="expense-write"></a>
## 5-26 · 비용·분류·일괄 변경

2026-12-28 KST · **draft · 5-26 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-26) · [DB 정본](../DB-SCHEMA/EXPENSE.md) · [작성·자체 점검](../../EXECUTION_PLAN.md#stage5-26-write) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-26-review). 05~08은 Bookkeeping의 신규 HTTP다. 01은 5-25 소유로 유지하며 비용 편집 원본과 result만 보강한다. 기존 BE controller와 범용 Record에는 이 업무와 원자 저장 계약이 없다. 09~12는 5-27 연결 확인 대기다.

4단계의 상세 본문·changedIds/revisions 성공 후보는 각각 최초 ID·판 또는 건수로 좁힌다. 현재 표시명·메모·첨부나 후속 편집을 원 결과로 오인하지 않도록 한다. 07은 불변 ID로 사전을 다시 찾는다. 아직 전용 BE가 없어 운영 중인 HTTP를 교체하는 작업은 없다. 목 consumer와 4단계 후보의 응답명·형식, 단일 receiptAssetId, 조회와 변경의 결합은 live 전환 전에 아래 형식으로 함께 교체한다. [기존 4단계 판정과 역색인](../../API_OUTLINE.md#api-req-led-003)은 유지한다.

### 네 변경 요청에 공통인 전송·응답

[접근](COMMON.md#access) · [오류](COMMON.md#errors) · [호환](COMMON.md#stage5-compatibility) · [실제 업무 전이](../DB-SCHEMA/EXPENSE.md#personal-transitions) · [저장 순서](../DB-SCHEMA/EXPENSE.md#expense-tx).

[공통 C01~14](COMMON.md)와 위 5-25의 공통 전송·열람 행렬·오류를 상속한다. 아래는 **각 05·06·07·08에 모두 적용**한다. UI의 명시 제출은 각각 하나의 T형 업무 변경이다. 접수 T1에는 원본 효과가 없고 T2만 업무를 확정한다. 자동 저장·조회 겸 저장·목 fallback·외부 실행 없음. 각 요청에 검색·필터·집계·페이지·정렬·메시지 outbox는 없다. 08의 대상 순서는 결과에 영향이 없다.

| 위치·필드 | 타입·필수성·예 | 검사와 응답 |
| --- | --- | --- |
| path workspaceId, 06만 expenseId | 필수 ID. 이 절의 예시 W는 `50000000-0000-4000-8000-000000000001`, X는 아래 05 결과다 | 소문자 표준 UUID 한 세그먼트, 잘못된 escape·구분자·이중 인코딩 거절. W를 body·query에서 다시 받지 않는다 |
| header Authorization, X-Workspace-Membership, X-Membership-Revision | Bearer App access, M UUID(`50000000-0000-4000-8000-000000000002`), 현재 소속판 정규 십진(예 0) 각각 필수 | [5-4](TEAM_API.md)와 [현재 로그인](AUTH_API.md) 검사. 쿠키 입력·변경·Set-Cookie 없음. credentials omit, refresh cookie는 전용 인증 경로만 |
| header Idempotency-Key | 최초 유효 제출 시 UUID v4 하나 필수. k5..k8은 `51000000-0000-4000-8000-000000000005`부터 끝자리 6·7·8로 구별 | W/M 공용 02~08 키. 01 result는 이 헤더 없이 **X-Ledger-Result**에 원 키 하나. 검색·다른 결과 헤더와 혼용 금지 |
| header X-Asset-Draft | 05 receipt.action=add에만 필수인 수신 meta.draftId와 같은 UUID v4. 예 `52000000-0000-4000-8000-000000000001` | 이외 전부 금지. 06은 수신 meta.targetId에 현재 X를 사용한다. 파일 키와 업무 키·초안 키는 서로 구분 |
| header Origin, Content-Type, X-Request-Id | 앞 둘 필수. 정확한 허용 User Origin과 application/json(UTF-8), 추적 ID 선택 예 `expense.05-1` | 5-25와 동일한 검증·재발급·서버 응답. 노출 헤더는 X-Request-Id만, 읽지 못해도 업무 재실행 금지 |
| query, body | query 없음. body는 아래 DTO의 **단일 객체** 필수. body와 중첩에는 아래 필드만 허용 | 누락·null·공란·빈 배열은 명시된 예외 외 400. ID·수치·bool·enum 자동 변환과 false/0 대체 금지. revision은 R=0..2147483647, 정수 토큰만 |
| 성공 | 각 표의 JSON 필드 전부 필수·비NULL. 별도 형식의 설정·원본·파일·로그 정보 없음 | 201/200을 재생할 때 최초 status와 DTO를 유지하고 요청 추적값만 새로 준다. 현재 업무 내용과 별개 |

- USER_WEB_ORIGIN만 허용한다. 누락·불일치·null Origin, 다른 ADMIN_WEB_ORIGIN·교차 사이트 요청은 403 AUTH_ORIGIN_DENIED다. 자격 없는 OPTIONS는 허용 경로의 POST 또는 PUT, 해당 Content-Type·Authorization·소속 두 헤더·Idempotency-Key·X-Request-Id 및 05에만 X-Asset-Draft를 허용한다. GET의 결과 헤더는 01만 허용한다. Vary Origin, Allow-Credentials 불필요. 실제 요청에서 분기·중복·결합 헤더를 재검사한다. Cache-Control private, no-store, Referrer-Policy no-referrer, 공유 CDN·service worker·자동 녹화·영속 query 저장 금지다.
- gateway와 middleware에서 압축 해제 후 유한 크기·배열 길이·깊이·헤더 예산을 제한한다. 단일 UTF-8, 중복 키(escape 해제 후 동일 이름 포함)·고립 surrogate·NUL·원래 타입·중복 header를 JSON 변환 전에 판별한다. Guard/접근 resolver → 전역 ValidationPipe와 필드 DTO·ParseUUIDPipe·빈 query EmptyRequestPipe → controller → application 순이다. 현재 transform·whitelist만으로 사라진 중복/원시 타입을 복원할 수 없다. Guard 실패는 업무 처리 전 거절한다.
- 조정 application은 [DB 8절](../DB-SCHEMA/EXPENSE.md#expense-tx)의 같은 context에서 인가·검증·조건부 변경·공동 확정을 조정한다. domain은 전이와 금액·잠금 규칙, infrastructure는 SQL·Prisma/금액 변환과 adapter를 맡는다. HTTP/Prisma/외부 SDK 타입을 port에 노출하지 않는다. 05~08이 청구 입금 조회를 호출하지 않는다.

### 권한과 01 편집 원본

| 주체·사용 목적 | 허용 경계 |
| --- | --- |
| 현재 O | N 포함. W의 모든 적격 비용, 개인·메모·분류·설정, 현재 증빙명과 바이트, 다른 O의 X도 허용한다. 연결 시 J와 현재 C를 매번 검사한다. 05~08·개별/일괄 개인 전환은 O만. 06·08은 미청구·미상환만 |
| 비초대 일반 N | 메뉴·01 categories의 잠금 포함 사전 열람. **Q-003 승인 전** 사업 비용명·금액·거래일·연결 ID·상태·증빙 존재 여부와 파생 재무 정보는 거절한다. 거래가 없다는 추측도 total·hasAny·필터·CSV로 제공하지 않는다. 승인 후에도 허용한 사업 X와 J만, clientId·메모·첨부·설정 원값 null, 개인 X·파일명·바이트·쓰기는 금지 |
| Partner·Collaborator, 프로젝트 접근만 있는 주체 | J만으로 N/O가 되지 않는다. 고객을 통해 같은 고객의 다른 P로 범위를 넓힐 수 없다 |
| 미가입·초대 대기/만료·회수·정지, 플랫폼 ADMIN 단독, 방문자 | 장부와 파일 접근 없음. 공개 P·제한 S 인증 없음. Actor 누락·복수·사용자 불일치·이전 세대·다른 W/M이면 차단 |
| 원 결과 | **같은 W/M/A의 현재 O**만. 대상 전부의 현재 열람·귀속까지 재검사한다. 신규 로그인은 확인만, 다른 M으로 재가입하면 옛 결과 노출 금지. 판본·상태·실행 지문 검사는 아래 재개 조건을 따른다 |

- 목록·개요·dashboard·필터·hasAny·total/pages·CSV·프로젝트·파일과 명령 결과에 같은 경계를 적용한다. 접근하지 못하는 프로젝트의 행은 집계 **전** 제외한다. 임의 ID 조회는 동일한 404, 권한 집합을 계산할 수 없으면 503이다. 상세를 가려 놓고 금액 차분·유무 필터로 개인 거래를 노출하지 않는다. N의 categories는 G63에서 읽는 공용 사전 자체만 허용한다. 사용자 입력 이름도 같은 공유 범위임을 알리고 X 예시·거래 유무·건수·사용 프로젝트·증빙·작성자를 사전에 덧붙이지 않는다. S 원값은 O만 받는다. 이 경계는 일반 소속의 재무 승인과 분리한다.
- 01 expense의 ExpenseDetail을 현재 O로 새로 받아야 한다. 기존 01 응답 필드와 20개 예시는 그대로다. 해당 판의 필수 키 모두와 타입·실제 null 조합, 현재 O, 같은 W/X, 편집 가능한 상태, 완전한 사전·P 선택지, hasReceipt↔attachment를 확인한 경우에만 live adapter가 **formatVersion=1** 편집 원본을 만든다. 일반 N의 가려진 null·ExpenseRow·placeholder·반입 요약·저장 응답은 사용할 수 없다. 손상된 활성 링크·가려진 메모는 비어 있음으로 대체하지 않는다. 신규 필드 도입 시 형식 판을 올려 구형 PUT을 먼저 막는다. 서버는 완전한 필드와 최신 판·현재 참조를 확인할 수 있고 사용자가 실제로 읽었는지는 증명하지 못한다.
- detail의 amountMinor를 부동소수점 없이 두 자리 소수로, recurring.interval을 interval 입력 문자열로 옮긴다. 개인이면 categoryId 선택란은 빈 값, P는 숨겨진 초안값으로 보존한다. G·P 이름은 별도 현재 선택지에서 찾는다. 원래 있던 ID가 보이지 않으면 선택지를 다시 읽고 계속 불일치하면 저장을 막는다. 상태·C·등록 순서·importSource·questionableDeduction은 서버가 보존한다. 일반 열람에서 가려진 attachment=null은 바이트 장애나 첨부 삭제로 표시하지 않는다. O의 정상 미첨부만 hasReceipt=false와 null이다. formatVersion은 소비자가 선언하는 구조 판이다. 서버가 거절할 수 있는 것은 누락·잘못된 조합·기대판·실제 슬롯 불일치와 권한 위반이다. 임의로 유효한 빈 메모나 null을 채운 호출자가 전체 상세를 읽었는지는 알 수 없다. adapter는 완전한 원본과 명시적으로 바꾼 입력을 구별하고, 비어 있는 기본값으로 누락을 메우지 않는다.

<a id="expense-fields"></a>
### 05·06 공통 ExpenseWrite 필드

| body 필드 | 타입·최초값과 요청 | 서버 확정과 01 재조회 |
| --- | --- | --- |
| formatVersion | 필수 정수 1, adapter 규격 | 구형·미지원 형식 거절. X.revision·소속판·FE version과 독립 |
| name | 필수 string, 처음 "", trim 후 UTF-16 1..200 | 한 줄. 03 name과 같은 원시 금지 문자. 외곽은 ECMAScript trim, 내부 공백·한글·일본어·이모지·결합문자 보존 |
| amount | 필수 decimal string, 처음 "" | 아래 정확한 정수 변환. X.amountMinor, 응답 Minor 문자열 |
| currency, day | 필수 string 각각 USD/EUR/GBP 중 하나와 YYYY-MM-DD. 최초 USD·현재 UTC 일자 | 달력일만. 기간/통화 필터, 회사·개인 기본 통화가 초기값을 덮지 않는다 |
| personal, billable | 필수 boolean, 처음 false,false | 개인은 반드시 true,false 조합. 사업은 billable 둘 다 허용한다. billed·상환 여부를 입력할 수 없다 |
| projectId, categoryId | 키 둘 다 필수, 각각 ID 또는 미지정 null. 브라우저 ""를 명시적 null로 변환 | 사업은 현재 적격 P와 PERSONAL 외 G 선택/해제. P에서만 C 결정. 개인은 둘 다 null로 보내며 서버가 아래 Hₚ를 결정 |
| recurring | 필수 boolean, 최초 false | false일 때 recurrence 금지, DB 두 열 NULL, 상세 recurring=null |
| recurrence.count, recurrence.unit | true일 때만 필수 객체의 정수 1..9999와 문자열 days/weeks/months/years | 단위와 값을 그대로 저장해 상세 recurring={interval,unit}로 반환. count는 실행 횟수와 다르다 |
| note | 필수 string, 최초 "", trim 없이 UTF-16 0..5000 | 탭·CR·LF 허용, 나머지 C0·DEL·C1 금지. 공백만도 보존. 빈 문자열과 가려진 응답 null 구분 |
| receipt | 필수 객체, 최초 {action:"none"} | 아래 닫힌 조합 중 하나. 기존 윤곽 receiptAssetId 단독·빈 객체·null·Blob 금지 |
| expectedRevision | 06만 필수 R, 05 금지 | 원 조회 X 판, 0도 유효하다. 최대는 새 갱신 불가 |

- ExpenseEditor는 name maxLength=200, note=5000, 금액과 반복은 inputMode만 둔다. 단일행은 원문 CRLF·탭·줄/문단 구분자 포함 제어값을 거절하고, 이름/금액의 유효 외곽 공백만 제거한다. 제어문자를 trim으로 숨기지 않는다. 이름 100개 보충 평면 이모지=200, 여기에 한 글자 추가 시 거절한다. 브라우저의 name 입력 전 길이 제한과 직접 호출의 trim 후 검증을 구별한다. textarea에서 입력한 줄바꿈은 LF, 전송된 CRLF는 2단위로 보존한다. 이름·메모·파일명은 텍스트로만 표시한다. 브라우저 textarea가 CRLF를 LF로 정규화할 수 있으므로 원본 메모와 화면 문자열을 분리한다. 사용자가 메모를 바꾸지 않았으면 원래 줄바꿈까지 보낸다. 의도적 편집만 현재 입력값을 보낸다. live에서는 최초 상세의 raw를 불변으로 두고 CRLF·단독 CR만 LF로 바꾼 표시 기준과 같은 값으로 제어 입력을 시작한다. onChange에서 표시 상태와 latest를 동기 갱신한다. 제출 때 기준과 같으면 되돌린 경우까지 raw, 다르면 편집 LF 값을 선택해 실제 송신 문자열의 길이를 다시 검사하고 그 값을 고정·지문화한다. 예를 들어 `a\r\nb`는 원문 4단위, 화면 3단위다. DOM 재독출·FormData만으로 복원하지 않는다. 현행 hook의 직접 복사에 추가할 보호 조건이다.
- amount는 trim 후 ASCII `[0-9]{1,9}(\.[0-9]{1,2})?` 전체 일치와 양수다. 0·0.00·-0·음수·+1·.5·1.·1.001·0.009·지수·쉼표·통화 기호·내부 공백·Infinity/NaN·1000000000·MAX_SAFE_INTEGER·긴 숫자·JSON number는 400이다. "0.01"→1, "1"/"1.0"/"1.00"→100, " 001.20 "→120, "999999999.99"→99999999999. 원문은 브라우저가 보존하고 서버는 정수부×100+우측 0 채운 소수부를 정확히 계산한다. 지문과 응답은 십진 정수 문자열, DB bigint, SUM은 numeric, FE는 BigInt로 통화별 표시한다. 환전·세금 환산·입력 반올림 없음.
- day는 1900-01-01, 2000-02-29, 2100-12-31 허용, 1900/2026/2100-02-29와 범위 밖·월일 오류·시각 결합 거절. 2026-12-31T23:59:59.999Z에서 초기 날짜는 12-31, 1ms 뒤 새 초안은 2027-01-01이다. 서울에서 이미 1월이어도 입력·집계 일자를 바꾸지 않는다. UTC 생성/수정 T는 서버 결정이다.
- 반복의 UI interval·unit은 처음 둘 다 ""다. 활성 시 `[1-9][0-9]{0,3}` 그대로만 변환한다. 1·9999 허용, 빈 값·공백·0·음수·+1·01·소수·10000·미지원 단위·누락은 거절한다. 단위 변경은 숫자 대입값 유지, 환산 없음. 끄면 같은 초안에 잘못된 입력도 남아 다시 켜면 검증하지만 꺼진 채 저장하면 숨은 값은 저장하지 않고 재편집 때 비어 있다. Q-015에 따라 설정만 저장한다.
- 공통으로 W·ownerId·actorId·clientId·importSource·createdAt·changedAt·ordinal·revision·hasReceipt·attachment·billingStatus·reimbursed·questionableDeduction·추가 키는 금지한다. 개인일 때 숨은 P·분류는 제출 복사본에서 null, billable은 false로 만든다. 개별은 Hₚ=잠긴 PERSONAL 한 건, 없으면 미분류로 확정한다. 복수는 503 손상이다.

<a id="expense-files"></a>
### 05·06 영수증 전송

| receipt.action | 추가 필드(전부 필수 ID) | 허용 이전 상태와 결과 |
| --- | --- | --- |
| none | 없음 | 05 또는 미첨부 06. 이전 ACTIVE가 있으면 거절 |
| add | assetId | 05 또는 미첨부 06. 해당 수신을 소모해 신규 refId 발급 |
| keep | refId | 06의 현재 활성 참조와 정확히 같아야 한다. 기존 파일을 다시 수신하지 않는다 |
| replace | refId, assetId | 06의 현재 참조와 새 STAGED를 대조해 이전 보존과 새 연결을 함께 확정 |
| remove | refId | 06의 현재 참조를 명시적으로 보존 전환하고 첨부 없음으로 확정 |

- 각 행에 없는 필드는 null도 금지한다. 미첨부와 사용자가 제거한 상태, 기존 유지와 다른 대상 파일 삽입을 단일 nullable ID로 구별하기 어렵다. 별도 업무 변경 API는 X와 증빙의 판을 갈라 놓으므로 추가하지 않는다.
- 실제 expenseFileError는 MIME image/png·image/jpeg·image/webp와 1..2,097,152바이트, expenseAttachment는 Blob·ledger-file: 접두·trim 결과 비공란·trim 전 파일명 UTF-16≤200을 검사한다. useExpenseImage는 createImageBitmap 후 close한다. 확장자 단독 허용 목록은 없으며 목 직접 호출은 decode 증거가 아니다. 서버는 [파일 용도표](ASSET_API.md#purposes)와 실제 서명·전체 decode·안전한 basename, 픽셀·풀린 메모리·시간·동시 처리 예산을 검증한다. 확장자나 MIME만 믿지 않는다. Q-026·027의 검사·저장 증거 전 실수신 금지다.
- 신규 선택만 [ASSET-01](ASSET_API.md#api-asset-01)에 별도 파일 키로 multipart file 하나와 meta 하나를 보낸다. 검증 완료 201의 assetId·expiresAt을 같은 시도에 고정한다. 미리보기·선택 취소만으로 저장하지 않는다. 05는 draftId, 06은 targetId만, 최종 P가 있으면 projectId 필수다. P 변경·개인 전환으로 수신 범위가 달라지면 이전 임시 ID로 연결하지 않는다. 미송신이 확실하거나 원 업무 미적용 종료를 확인한 뒤에만 변경된 목적지로 새로 수신한다. 이미 BOUND이면 원 결과부터 확인한다. T2 실패 시 이전 ACTIVE는 유지하고 신규 파일은 원 기한까지 남긴다.
- 기존 메타는 ExpenseDetail.attachment의 AssetRef다. [ASSET-02](ASSET_API.md#api-asset-02) `GET /api/assets/:assetId?use=member&workspaceId=W&refId=...`를 O로 별도 요청한다. 수신 ID나 다른 X의 refId만으로 허용하지 않는다. 바이트 장애는 기존 메타·keep 유지와 02만 Retry, 실제 활성 메타 손상은 편집 중단, 목 Travel expenses의 표시 전용 true/null을 live 링크로 합성하지 않는다. [참조·보존·회수 순서](../DB-SCHEMA/EXPENSE.md#expense-asset)를 적용한다. live 편집 상태는 원본 AssetRef 또는 없음, 로컬 신규 LedgerFile 또는 없음, 명시한 변경 동작을 분리한다. 목 expenseAttachment의 Blob·로컬 ID 검사는 새 선택에만 적용한다. ExpenseImage용 바이트가 늦거나 실패해도 기존 참조를 가짜 Blob으로 채우거나 null로 덮지 않는다. W/X/판/refId/방문이 같은 성공만 미리보기에 쓰고 새 선택을 역전시키지 않는다. 교체 파일을 고른 뒤 제거하면 최초 원본에 활성 참조가 있었는지로 remove와 none을 구분한다. 기존 증빙까지 제거될 때는 그 효과를 전송 전에 보여 주고 취소를 허용한다. keepPrevious는 실패 시의 직전 미리보기 유지다. 로컬 교체 미리보기 뒤 편집 전체를 취소하면 마지막 저장 원본으로 돌아가며 별도 undo 기능은 없다.

### 예시를 읽는 순서

5-25의 W에서는 G가 비어 있어 08 개인 대입이 409다. 아래는 **다른 W**에서 검증된 기존 Hₚ(끝 003, PERSONAL, 잠금)와 미분류 사업 비용 B(끝 006, 판 0, 같은 P, 미상환·청구 불가, USD 10)가 있는 경우다. 2026년 2월에는 B와 2월 1일 입금 USD 30 한 건만 있고 S는 가상 true/0이다. 07 → 파일 수신 → 05 → 06 → 08 → 02 → 01 순이다. 공통 헤더는 위 표, 모든 본문은 실제 전송 형태다.

<a id="api-ledger-05"></a>
## API-LEDGER-05 — 비용 생성

- **연결 요구·관계:** [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003)

**신규 · POST /api/workspaces/:workspaceId/expenses · O · EXPENSE_CREATE**. 장부 개요·비용 탭, AppShell 전역 또는 프로젝트의 ExpenseCreateHost에서 새 비용 저장 시에만 사용한다. ExpenseCreateRequest는 [ExpenseWrite](#expense-fields) 전부에서 expectedRevision을 제외한다. 프로젝트 진입 기본값은 변경 가능한 선택이다. 이전 화면의 expenseProject가 잘못되면 조용히 미연결로 저장하지 않는다.

1. 진입 시 [PROJECT-01](PROJECT_API.md#api-project-01) view=choice, purpose=expense의 프로젝트명·고객명과 01 categories를 확인한다. 금액·반복·이미지 검증 후 최초 유효 입력을 고정하고 새 이미지면 먼저 01 수신을 끝낸다. 제출 시 검색·읽기 조건과 분리한다.
2. Bookkeeping이 K를 확인하고 신규이면 W와 현재 O·목적 P/C·G·수신을 검증해 T1을 확정한다. T2에서 재검사 후 W의 X 순번·ID 할당, 최초 M/A·시각·판 0·서버 상태·귀속·반복·증빙과 Tgt, K·필수 이력을 한 번에 확정한다. 한 항목 실패 시 X 없음, 독립 수신·분류는 유지한다.
3. 같은 키 재생은 최초 201만 준다. 같은 거래를 명시적으로 또 추가하면 새 키·새 X다. ID를 모르거나 201 파싱에 실패하면 01 result를 우선한다. 저장 뒤 현재 상세·개요·검색·해당 P·dashboard를 다시 읽고 필터 밖이라도 새 비용 생성으로 복구하지 않는다.

| ExpenseCreateResponse · 201 | 타입과 사용 |
| --- | --- |
| expenseId, revision | ID, R=0. 최초로 등록한 X의 상세 재조회 주소와 판. 현재 상세 본문은 01에서만 읽는다 |

07 다음, 파일용 별도 키 `51000000-0000-4000-8000-000000000009`로 PNG 18,432바이트와 함께 보낸 ASSET-01 meta 및 그 201이다. 처음 수신한 후 2026-02-02T02:55:00.000Z에 업무를 확정한다고 가정한다.

```json
{"purpose":"EXPENSE_RECEIPT","workspaceId":"50000000-0000-4000-8000-000000000001","draftId":"52000000-0000-4000-8000-000000000001","projectId":"50000000-0000-4000-8000-000000000004","displayName":"print.png"}
```

```json
{"assetId":"53000000-0000-4000-8000-000000000001","status":"validated","mediaType":"image/png","sizeBytes":18432,"expiresAt":"2026-02-02T03:10:00.000Z"}
```

`POST /api/workspaces/W/expenses`, k5와 위 X-Asset-Draft. 요청과 201이다.

```json
{"formatVersion":1,"name":" Print ","amount":"080.00","currency":"USD","day":"2026-02-02","personal":false,"billable":true,"projectId":"50000000-0000-4000-8000-000000000004","categoryId":"50000000-0000-4000-8000-000000000007","recurring":true,"recurrence":{"count":1,"unit":"months"},"note":"시안","receipt":{"action":"add","assetId":"53000000-0000-4000-8000-000000000001"}}
```

```json
{"expenseId":"50000000-0000-4000-8000-000000000008","revision":0}
```

`GET /api/workspaces/W/ledger?view=expense&expenseId=50000000-0000-4000-8000-000000000008`의 O용 200이다. 활성 링크는 이 판에 최초 생성됐다.

```json
{"item":{"id":"50000000-0000-4000-8000-000000000008","revision":0,"name":"Print","amountMinor":"8000","currency":"USD","day":"2026-02-02","categoryId":"50000000-0000-4000-8000-000000000007","personal":false,"billable":true,"reimbursed":false,"billingStatus":"unbilled","recurring":{"interval":1,"unit":"months"},"hasReceipt":true,"projectId":"50000000-0000-4000-8000-000000000004","clientId":"50000000-0000-4000-8000-000000000005","note":"시안","attachment":{"assetId":"53000000-0000-4000-8000-000000000001","refId":"53000000-0000-4000-8000-000000000002","displayName":"print.png","mediaType":"image/png","sizeBytes":18432}}}
```

<a id="api-ledger-06"></a>
## API-LEDGER-06 — 비용 개별 저장

- **연결 요구·관계:** [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003)

**신규 · PUT /api/workspaces/:workspaceId/expenses/:expenseId · O · EXPENSE_UPDATE**. ExpenseDetail에서 편집한 한 건을 명시 저장한다. ExpenseUpdateRequest는 [ExpenseWrite](#expense-fields)와 expectedRevision 전부다. 사용자 편집 가능 필드를 전부 보내는 실제 saveExpense에 맞춘다. PATCH는 숨은 필드의 유지/해제 의미를 바꾸고 상태별 여러 요청은 원자성을 잃는다.

1. 현재 상세에서 편집을 열어 ID와 기대 판을 복사한다. 수신·편집 중 P와 G를 임의로 바꾸지 않는다. 개인 저장 시 **이미 개인이어도** 연결이 남아 있으면 이번 저장으로 해제될 P를 표시하고 저장 전 취소할 수 있어야 한다. 개인→사업에서는 사용자가 본 최종 선택 P만 적용한다. 기존 슬롯은 명시한 [receipt](#expense-files)만 변경한다. 해제 효과 안내는 현행 처리 결과를 보호할 live 전환 조건이다.
2. K 확인 후 T1에 현재 X와 이전·목표 P/C, 분류, 청구·상환 잠금, 기대판과 기존 refId·새 수신, 판 증가 여유를 검증하고 Tgt를 결합한다. T2에서 같은 전제 재확인 → 원본 한 행 조건부 갱신·슬롯 전이 → 실제 판 대응·K·이력 공동 확정이다. 동일 값의 명시 저장도 +1이다. 생성자·ID·ordinal·생성 시각·잠금 상태·반입 대응을 유지한다.
3. 두 O나 여러 탭의 낡은 판은 현재와 같은 입력도 409다. 최초 성공의 재생은 최신 판 검사보다 먼저다. 파일 교체와 08도 같은 X를 잠근다. 오직 성공 때 현재 상세·양쪽 P와 관계된 화면을 갱신한다. 0→1→동일 대입 2→다른 탭 선확정 3이면 기대 2는 거절, 사용자 재확인 후 새 키·기대 3→4다. 최대 2147483647에서 새 저장 409, 판 1의 기존 성공 재생은 1이고 현재 판 불변이다.

| ExpenseUpdateResponse · 200 | 타입과 사용 |
| --- | --- |
| expenseId, revision | path와 같은 ID, 최초 성공 R=expectedRevision+1. 이전 상태와 같은 내용도 새 저장 판이다 |

`PUT /api/workspaces/W/expenses/50000000-0000-4000-8000-000000000008`, k6. 원 파일과 P를 유지하고 90으로 수정하며 반복을 끈다. 요청과 200이다.

```json
{"formatVersion":1,"expectedRevision":0,"name":"Print final","amount":"90","currency":"USD","day":"2026-02-02","personal":false,"billable":true,"projectId":"50000000-0000-4000-8000-000000000004","categoryId":"50000000-0000-4000-8000-000000000007","recurring":false,"note":"확정\n보관","receipt":{"action":"keep","refId":"53000000-0000-4000-8000-000000000002"}}
```

```json
{"expenseId":"50000000-0000-4000-8000-000000000008","revision":1}
```

<a id="api-ledger-07"></a>
## API-LEDGER-07 — 비용 분류 생성

- **연결 요구·관계:** [REQ-LED-004](../../FUNCTIONAL_SPEC.md#fn-req-led-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-004)

**신규 · POST /api/workspaces/:workspaceId/expense-categories · O · CATEGORY_CREATE**. 분류 관리의 CategoryEditor 저장이다. ExpenseEditor에는 기존 분류 선택과 해제만 있다. 같은 편집창 안에서 분류 생성·자동 선택한다는 전제로 API를 결합하지 않는다.

| CategoryCreateRequest body / CategoryCreateResponse | 타입·검증·출처 |
| --- | --- |
| name | 필수 string, 처음 "". 05 name과 같은 단일행·trim·UTF-16 1..200. 표시명 중복 허용 |
| color | 필수 string, 처음 "". 아래 12열×5색의 **정확한 소문자** 중 하나. 대문자·공백·임의 6자리·축약·투명도 거절 |
| 201 categoryId | 필수 ID. 새 G 한 건의 ID, 01 categories에서 역할·그룹·표시명을 재확인한다 |

bookkeeping-values.categoryPalette의 열 순서다. 공백은 값 구분이다. 기존 잠금 분류 표시색에는 이 생성 제한을 소급하지 않는다.

```text
#ad191b #c72525 #f3322c #dc6468 #fac1c8
#7b104b #b41454 #e91157 #e95486 #f1b3c7
#411475 #711c92 #8d249e #a95bba #d8b1dc
#29177e #472a96 #5d35a6 #8768be #c2bcdf
#181f68 #2c368c #3948a8 #6f7abb #c0bee0
#113c8c #1768c6 #218cf0 #57a6ea #afd5f3
#07518c #087bc1 #0b9ee9 #40b2e6 #b1e2f4
#00585a #07899c #03adc3 #3cbed2 #b2e4e8
#08493b #086b61 #008d80 #4ba99f #b2d8d4
#174b38 #2b8135 #40a341 #77bd78 #c8e6c9
#315c20 #58952f #83b93c #a8cf70 #dceabd
#797318 #a5aa20 #c6d72a #d8e36e #edf0b5
```

1. 빈 값·형식과 O 검증, 같은 K의 최초 결과 확인, T1의 이름·색 고정 후 T2에서 권한 재검사·G의 최초 추가 순번과 ID·등록 M/A·시각 부여 → OTHER EXPENSES, locked=false 한 행과 K·이력 확정이다. group·locked·ordinal·revision·생성 주체 지정은 금지한다.
2. 표시명 Personal이나 잠긴 분류와 동명·동색·다른 대소문자, 두 O가 같은 값으로 각각 추가해도 서로 다른 ID다. 01 사전은 등록순, UI가 그룹별로 묶는다. 기존 X·분류 순서와 금액은 그대로고 새 분류는 개요에서 0부터 시작한다. 잠금 해제·수정·삭제 호출 없음.
3. 201 소실은 result로 ID를 찾는다. 사전·분류 합계·필터와 선택지 관찰을 갱신한다. 다른 창에서 분류가 늘어도 현재 비용 초안의 선택은 ID로 유지한다. 분류 GET 실패는 새 07 호출 사유가 아니다.

예시의 첫 명령 `POST /api/workspaces/W/expense-categories`, k7. 요청과 201이다.

```json
{"name":"인쇄","color":"#218cf0"}
```

```json
{"categoryId":"50000000-0000-4000-8000-000000000007"}
```

<a id="api-ledger-08"></a>
## API-LEDGER-08 — 비용 개인 여부·분류 일괄 변경

- **연결 요구·관계:** [REQ-LED-005](../../FUNCTIONAL_SPEC.md#fn-req-led-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-005)

**신규 · POST /api/workspaces/:workspaceId/expenses/bulk-updates · O · EXPENSE_BULK**. 비용 탭의 Edit Multiple에서 사용자가 명시한 모든 비용에 한 쌍의 최종값을 대입한다.

| BulkExpenseRequest body / BulkExpenseResponse | 타입·검증·의미 |
| --- | --- |
| targets | 필수 비어 있지 않은 객체 배열. 대상 1개 가능. 같은 ID면 판이 달라도 중복 거절. ID 정렬 전 검증, 배열 순열은 같은 명령 |
| targets[].id, targets[].expectedRevision | ID와 R 각각 필수. 선택 시점 X와 판이다. 최신 관찰에서 판만 자동 치환 금지 |
| personal | 필수 boolean. true는 모두 개인, false는 모두 사업이다 |
| categoryId | 키 필수. true이면 null만 허용하고 W의 Hₚ 한 건을 강제한다. false이면 적격 사업 G의 ID 또는 명시적 null로 미분류 대입 |
| 200 count | 필수 양의 JSON 정수, 대상 수와 같은 판 증가 수. 값 차이가 있는 행 수와 구분한다. 한 행도 빠진 성공은 없다 |

1. useExpenseSelection은 현재 페이지의 명시 선택과 전체 토글이다. 다른 페이지 합집합·필터 전체 변경이 아니다. 열 때 ID가 현재 페이지에 있는지 확인하고 선택 판과 함께 복제한다. 초깃값은 혼합 여부와 관계없이 **사업·분류 미선택**이다. mixed는 선택한 categoryId 집합이 여럿일 때의 안내다. 사업에서 미선택 ""는 제출 불가, __clear는 null이다. 개인 선택은 분류를 숨기고 null을 보낸다. 사업→개인→사업 왕복은 초안의 직전 분류 선택을 유지한다. 분류만 바꾸려던 경우에도 최종 사업이 전체에 대입된다. 두 필드 중 하나를 생략해 유지하는 모드는 없다.
2. 페이지 25건은 UI 선택 경계다. 26건 이상·필터 밖·다른 페이지의 ID도 서버가 페이지 소속을 증명할 수 없고, 같은 규칙으로 모든 명시 대상의 현재 W·권한·판을 검사한다. 형식상 R 범위, 유한한 body·대상·잠금·처리시간 예산 내에서만 수락한다. 숫자 한도는 Q-026에서 정상 25건 지원과 초과 방어를 실측해 정한다. 초과는 413, 조용한 자르기·분할 commit 없음.
3. 현재 O와 K 확인 → T1의 전체 집합·각 P/C·분류와 판·잠금 검사와 Tgt 고정 → T2에서 같은 순서로 전부 잠가 최신 조건 재검사 → [DB 8절](../DB-SCHEMA/EXPENSE.md#expense-tx)의 고유 집합 UPDATE와 RETURNING 비교 → 각 판·이력과 K 전체 공동 확정이다. 개인이면 모두 billable=false, 사업이면 행별 기존 billable 유지다. 양쪽 다 각 P/C·영수증·반복·메모·서버 상태 유지, 동일 값도 각 판 +1이다.

**전송 전 보호 조건**. 현재 mixed는 G ID만 비교한다. 사업 미분류와 Hₚ 없이 개별 저장한 개인 미분류를 함께 고르면 mixed=false여도 개인 상태는 다르다. 사업에서 `__clear`를 선택하면 둘 다 사업 미분류가 된다. P가 남은 개인을 사업으로 돌리면 프로젝트 합계에도 다시 들어간다. live는 대상 수·최종 두 값·개인/사업 전환 수와 연결 유지·청구 불가 효과를 제출 전에 보여 주고 사용자가 취소할 수 있게 한다. 이는 추가 보호 조건이며 현재 창이 전환 수까지 알린다는 뜻은 아니다. 선택의 일부만 대입하거나 변경 없는 행을 빼는 방식은 현행 의미와 다르다.

전체 토글은 전부 선택 중이면 비우고, 아니면 보이는 행만으로 집합을 만들며 기존 ID의 판은 유지한다. 목은 열 때 페이지 포함 여부를 확인한다. live는 재조회·publish 전후 ID뿐 아니라 선택 판도 대조한다. 떠난 행·바뀐 판·잠긴 대상이 있으면 전송을 막고 현재 목록에서 다시 선택하게 한다. 이미 송신했으면 원 결과 확인이 먼저다. 창 취소와 선택 모드 종료를 구별한다.


`POST /api/workspaces/W/expenses/bulk-updates`, k8. A=05 결과, B=기존 사업 비용이다. 입력 순서와 반대로 B부터 잠근다.

```json
{"targets":[{"id":"50000000-0000-4000-8000-000000000008","expectedRevision":1},{"id":"50000000-0000-4000-8000-000000000006","expectedRevision":0}],"personal":true,"categoryId":null}
```

```json
{"count":2}
```

### 연결한 최초 결과와 현재 조회

`GET /api/workspaces/W/ledger?view=result`와 X-Ledger-Result=k8, 다음은 같은 URL에 k5를 단독으로 넣은 두 200이다. k8으로 08 POST의 대상 순서만 바꿔 재생하면 200과 최초 {count}만 받는다. 아래 GET의 상태·operation·httpStatus·result 포장은 POST 응답에 붙이지 않는다.

```json
{"state":"applied","operation":"EXPENSE_BULK","httpStatus":200,"result":{"count":2}}
```

```json
{"state":"applied","operation":"EXPENSE_CREATE","httpStatus":201,"result":{"expenseId":"50000000-0000-4000-8000-000000000008","revision":0}}
```

같은 01 expense 주소를 다시 읽으면 A는 판 2다. 영수증은 계속 같은 ACTIVE이며 B는 판 1이다.

```json
{"item":{"id":"50000000-0000-4000-8000-000000000008","revision":2,"name":"Print final","amountMinor":"9000","currency":"USD","day":"2026-02-02","categoryId":"50000000-0000-4000-8000-000000000003","personal":true,"billable":false,"reimbursed":false,"billingStatus":"unbilled","recurring":null,"hasReceipt":true,"projectId":"50000000-0000-4000-8000-000000000004","clientId":"50000000-0000-4000-8000-000000000005","note":"확정\n보관","attachment":{"assetId":"53000000-0000-4000-8000-000000000001","refId":"53000000-0000-4000-8000-000000000002","displayName":"print.png","mediaType":"image/png","sizeBytes":18432}}}
```

`GET /api/workspaces/W/ledger?view=overview&from=2026-02-01&to=2026-02-28&currency=USD`, O의 S 변경 전 200이다.

```json
{"currency":"USD","manualMinor":"0","paidMinor":"3000","expenseMinor":"10000","profitMinor":"-7000","monthsData":[{"month":"2026-02","manualMinor":"0","paidMinor":"3000","expenseMinor":"10000"}],"hasAny":true,"months":1,"billableMinor":"0","nonBillableMinor":"10000","categories":[{"id":"50000000-0000-4000-8000-000000000003","name":"Personal","color":"#838a86","group":"PERSONAL","minor":"10000"},{"id":"50000000-0000-4000-8000-000000000007","name":"인쇄","color":"#218cf0","group":"OTHER EXPENSES","minor":"0"}],"uncategorizedMinor":"0"}
```

`PUT /api/workspaces/W/ledger/display-settings`에 별도 키 `51000000-0000-4000-8000-000000000002`로 보낸 02와 그 200이다.

```json
{"includePersonal":false,"expectedRevision":0}
```

```json
{"includePersonal":false,"revision":1}
```

같은 overview, `GET /api/workspaces/W/ledger?view=expenses`, `GET /api/workspaces/W/ledger?view=project&projectId=50000000-0000-4000-8000-000000000004` 순으로 읽은 200이다.

```json
{"currency":"USD","manualMinor":"0","paidMinor":"3000","expenseMinor":"0","profitMinor":"3000","monthsData":[{"month":"2026-02","manualMinor":"0","paidMinor":"3000","expenseMinor":"0"}],"hasAny":true,"months":1,"billableMinor":"0","nonBillableMinor":"0","categories":[{"id":"50000000-0000-4000-8000-000000000003","name":"Personal","color":"#838a86","group":"PERSONAL","minor":"0"},{"id":"50000000-0000-4000-8000-000000000007","name":"인쇄","color":"#218cf0","group":"OTHER EXPENSES","minor":"0"}],"uncategorizedMinor":"0"}
```

```json
{"items":[],"hasAny":true,"total":"0","page":1,"pageSize":25,"pages":"1"}
```

```json
{"items":[]}
```

B 1000 → 05 뒤 9000 → 06 뒤 10000이다. 08 전 P 미상환 합계도 10000이다. 08이 두 행을 모두 개인으로 바꿔 P에는 통화 행이 없고, O의 hasAny는 S를 끈 뒤에도 true다. 상세 O의 실제 연결과 02 설정 판은 독립이다. 5-25 W의 실제 기존 대상과 그 판으로 08 개인 전환을 시도하면 Hₚ 부재로 409다. 위 다른 W의 ID를 그대로 보내면 404다.

<a id="expense-recovery"></a>
### 01 result 확장과 05~08 실패 복구

`GET /api/workspaces/:workspaceId/ledger?view=result`의 5-25 공통 자격과 X-Ledger-Result 한 개를 쓴다. **Body: 없음**. 입력·operation·대상 ID를 query로 보충하지 않는다. 상태 DTO는 LedgerResult의 확장이며 아래 각 행의 필드만 필수다. 같은 W/M·로그인 문맥·키여도 결과 요청은 병합하지 않는다. 버튼의 연속 클릭은 송신 전 차단한다. 다른 키·대상·접근 판·방문과 결과를 공유하지 않는다. 비용 변경은 자동 재전송·요청 병합 대상이 아니다. 01 권한을 통과해도 operation별 현재 대상 접근을 다시 확인한다.

| 01 결과 상태 · 200 | 필드·조회 시점과 다음 동작 |
| --- | --- |
| unobserved | state만. 정상 복구 계보에서 W/M/키의 K와 독립 접수 증거 모두 없음. 지연된 원본이 도착할 수 있다 |
| bound | state, operation, executeUntil:UTC ISO 밀리초, canResume:boolean. 원 M/A의 현재 O와 원 실행 자격·기한 및 기록된 X 전부의 판/상태/접근을 확인한 후보값이다. true도 원 입력·파일·목적지 적합성 보장은 없다 |
| applied | state, operation, httpStatus와 result. EXPENSE_CREATE=201 {expenseId,revision:0}, EXPENSE_UPDATE=200 {expenseId,revision}, CATEGORY_CREATE=201 {categoryId}, EXPENSE_BULK=200 {count}. K·Tgt·이력에서만 복구한다 |
| closed | state, operation만. 실제 미적용 종료. 만료 뒤 마감 전 bound는 false다. 조회로 마감하거나 저장하지 않는다 |

- 위 상태는 [K와 Tgt](../DB-SCHEMA/EXPENSE.md#expense-command)로 판정한다. 01은 원 키만 필요하며 같은 operation 안의 입력 동일성은 증명하지 못한다. 원 요청과 다른 operation이면 UI는 적용하지 않는다. 실행 재개는 원 경로·키·본문·조건부 초안 헤더와 같은 실행 문맥에서만 가능하다. 현재 권한·이력·기한 → 동일 키/규격과 정규 입력 지문 → 최초 성공 → 미완료 → 현재 실행 전제 순이다. 과거 성공을 되찾을 때 현재 청구 잠금·새 판·교체된 refId·기한이 지난 옛 수신으로 재실행하지 않는다.
- 정상 refresh는 동일 sessionId·loginVersion과 M 판을 확인한다. 로그아웃·다른 로그인·Owner 회수 뒤 복구·정지 해제 때는 무효화된 원 세대를 다시 쓰지 않는다. 동일 M/A와 현재 O면 허용 범위 안에서 결과만 읽을 수 있다. 이전 M을 재가입한 M으로 치환하지 않는다. 원 키 상실은 복구 불명, 원 입력/파일이 없으면 조회만 가능하다. 이미 STAGED ID와 완전한 원 업무 DTO를 가진 경우에는 로컬 바이트를 다시 보낼 필요가 없다.
- 키가 같고 대상·판·operation·파일 action 또는 입력이 다르면 409다. 다른 키로 같은 제출을 보정하면 05·07의 지연 원본과 **둘 다** 성공할 수 있다. UI 잠금은 네트워크 취소가 아니다. T1 전·후의 서로 다른 보장은 DB 6절을 따른다. 실행 마감·재생 종료·복원 계보 불명·비교 키 유실 뒤에는 자동 재전송하지 않는다. 기존 01 result에 네 operation을 추가한다. 원 키를 잃었을 때 같은 금액이나 이름으로 원 의도를 찾는 경로는 없다.

**불명 결과를 다시 여는 순서**

1. 같은 키의 확인은 현재 인가, 원장·이력의 온전성, 조회 마감(대기 후 반환 직전 포함)을 검사한다. 온전한 만료 표지는 410이고 RETIRED에서 의도적으로 지운 지문을 복원하지 않는다. 기한 안에 필요한 규격·비교 키·실행 지문이나 K/Tgt가 손상돼 판독을 신뢰할 수 없으면 503이다. 만료 여부 자체가 불명인 경우도 503이다. 다른 M의 unobserved는 옛 M의 증거가 아니다. 실행 시한이 지나도 마감 전에는 state=bound, canResume=false다.
2. 05·07은 모르는 ID를 applied로 얻고, 06은 고정 X와 기대판+1, 08은 고정 대상의 수와 대조한다. operation·상태·HTTP·필드 조합이 맞지 않으면 성공으로 적용하지 않는다. 08 count는 원 키의 전부 확정 여부와 건수 확인에 충분하다. 같은 크기의 어느 선택이었는지 역산할 수 없다. 로컬 원 집합이 없으면 과거 성공 건수만 알리고 관련 목록·집계를 새로 읽는다. 다른 창의 현재 선택을 지우거나 개별 판을 추정하지 않는다. 접수 때와 다른 입력을 같은 키로 시도한 경우 GET만으로 그 입력의 성공을 주장하지 않는다.
3. 결과가 불명일 때 원 키·고정 입력과 실행 자격이 남아 있으면 명시적 동일 Retry만 허용한다. T1 이전 손실도 원 입력 그대로 재전송하면 한 키로 수렴한다. 원 T2 rollback은 BOUND를 지우지 않는다. 늦은 요청이 가능한 상태에서 보정본이 무효이거나 새 T1이 실패해도 원 요청은 적용될 수 있다. 별개 키로 원 제출을 자동 대체하지 않는다.
4. 미송신이 확실하거나 closed가 확인되면 사용자가 다시 검토해 새로 제출할 수 있다. unobserved만으로는 이 조건이 되지 않는다. 예외로 원 송신에 사용한 **모든** 로그인 세대가 서버에서 불가역 종료됐고 이전 전송의 자동 refresh·재전송이 더는 없음을 입증한 경우를 본다. 그 뒤 같은 W/M/A의 현재 O가 원 키를 다시 확인한다. 먼저 잠근 옛 T1/T2는 세대 종료 전에 확정·취소가 끝나며 늦은 T는 최신 자격에서 막힌다. 이 순서와 정상 복구 계보가 입증된 뒤에도 미관찰이면 새 의도를 시작할 수 있다. 재로그인 자체·로컬 로그아웃·경과 시간은 이 증명이 아니다. 기존 BOUND는 마감 후 확인한다. 시한이 지난 명령이나 키 유실로 결과를 모르면 자동 복구를 중단하고 거래를 대사한다. 불명인 시도가 별개의 정상 거래까지 차단하는 공간 잠금을 만들지 않는다.

| 적용 대상과 오류 HTTP / error | 원본·표시·다음 동작 |
| --- | --- |
| 전부 400 VALIDATION_FAILED / INVALID_RELATION | 원시 타입·기본값 오인·필수·금지 조합·판 형식, 05/06 금액·날짜·간격·개인 입력, 07 이름/팔레트, 08 빈 집합/중복/혼합 오류. 허용한 필드 오류만 표시 |
| 전부 401 AUTH_REQUIRED / SESSION_EXPIRED, 403 AUTH_ORIGIN_DENIED / FORBIDDEN, 404 NOT_FOUND | 업무 진입 거절, 타 W·비허용 P/G/X·파일 혼입은 동일 은닉. 선택 집합에서 실패 ID·현재 판을 누설하지 않는다. 권한 상실 시 민감 초안·캐시와 object URL 폐기 |
| 전부 409 REVISION_CONFLICT / STATE_CONFLICT | 소속판 불일치, 06/08 X 판·잠금·증가 한계, Hₚ가 없는 08 개인, 순번 고갈, 기존 슬롯 불일치·신규 파일 만료·마감. 상태를 다시 읽고 대상과 사용자 의사를 재확인한다 |
| 전부 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING, 410 RESULT_EXPIRED | 다른 유효 입력은 거절. 진행/잠금 한도는 원 키로 확인, 결과 기한 종료는 재접수 금지 |
| 전부 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE, 429 RATE_LIMITED | 요청 예산·잘못된 형식·호출 제한. gateway의 431·비JSON 실패도 adapter가 분리한다. 파일 413 FILE_TOO_LARGE·415 FILE_TYPE_UNSUPPORTED·502/503 EXTERNAL_UNAVAILABLE은 Assets 전용 |
| 전부 503 READ_FAILED / WRITE_FAILED / RESULT_UNKNOWN, 500 INTERNAL_ERROR | 접근 근거·원본 손상/읽기 실패, 확실한 저장 rollback, 적용·계보 불명, 미예상 오류 구별. 5xx·timeout·전송 취소·잘못된 2xx 본문은 결과부터 확인한다 |

08에서 현재 권한이 있는 대상의 판 하나가 다를 때의 409다. X 변경·부분 이력 없음이다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","field":"targets","retryable":false}
```

결과가 불명확할 때 **새 키 자동 제출 금지**다. 원 결과 확인 중 409 OPERATION_PENDING이면 같은 GET만 다시 시도한다. 재생 기한 경계는 반환 직전에도 검사한다. K 또는 이력 불일치·복원 미완·비교/실행 규격 판독 불가면 503 RESULT_UNKNOWN, 확실한 RETIRED·조회 기한 종료는 410이다. 저장의 실제 적용 여부와 retryable을 분리한다. 영구 불가 여부가 확인되지 않은 단순 장애를 closed로 바꾸지 않는다.

<a id="expense-cases"></a>
### 별도 거래 표본으로 판·집계 검산

이 절은 위 JSON과 독립이다. 이 계산표 전용 W·현재 O·USD·2월, S=true와 false를 나란히 계산한다. X ID 바이트순 A<B<C<D다. P와 Q는 같은 고객의 다른 프로젝트, g와 h는 사업 분류, H는 잠긴 PERSONAL, –는 미분류다. 시작은 모두 사업·미청구·미상환·판 0이다.

| X | 거래일 | minor | P | G | billable |
| --- | --- | --- | --- | --- | --- |
| A | 02-01 | 8000 | P | g | true |
| B | 02-02 | 1000 | P | – | false |
| C | 02-03 | 2000 | Q | h | true |
| D | 02-04 | 3000 | 없음 | h | false |

0의 네 생성과 1~7·9·10은 각각 다른 키다. 8만 2의 키를 재사용한다. 기대와 실제는 적은 대상 순서, 판 벡터는 A/B/C/D 각각 한 자리를 붙였다(2100은 2,1,0,0). U는 조건부 X 갱신 수/확정 수다. 08은 같은 값도 명시 대입이다.

| 순서·요청 | 기대 / 잠금 뒤 실제 | X 잠금·U | 확정 값·판 벡터 | 최초 결과·후행 |
| --- | --- | --- | --- | --- |
| 0. 05 네 번 | 없음 | 각 INSERT 1 | 위 표, 0000 | 각각 201·판 0 |
| 1. 06 A | 0 / 0 | A 1/1 | 9000, 증빙 추가, 1000 | 200 A 판 1 |
| 2. 08 B,A 개인 | 0,1 / 0,1 | A→B 2/2 | 모두 H·청구 불가·P 유지, 2100 | 200 count=2 |
| 3. 겹친 08 B,C 사업 h | 0,0 / 1,0 | B→C 0/0 | 판 하나가 달라 2100 유지 | 409, T1이 끝났다면 BOUND 후 불가 마감 |
| 4. 재확인 08 C,B 사업 h | 0,1 / 0,1 | B→C 2/2 | B 사업·청구 불가·P, C 이미 같아도 +1, 2210 | 200 count=2 |
| 5. 08 D,C 사업 g | 0,1 / 0,1 | C→D 2/2 | C,D 모두 g, 2221 | 200 count=2 |
| 6. 반대 순서 독립 08 C,D 개인 | 1,0 / 2,1 | C→D 0/0 | 앞선 5가 먼저 확정, 2221 | 409, 순서만 바꿔도 낡은 판 |
| 7. 08 A,B 사업 h, 이력 실패 | 2,2 / 2,2 | A→B 2/0 | 전부 rollback, 2221 | 503, 같은 키는 BOUND |
| 8. 2의 키를 A,B 순열로 재전송 | 1,0 / 2,2 | 현재 접근 공유 0/0 | 과거 B 판 1을 현재에 쓰지 않음, 2221 | 200 최초 count=2 |
| 9. 06 A 개인 메모만 수정 | 2 / 2 | A 1/1 | H 유지, P/C 해제, 파일 keep, 3221 | 200 A 판 3 |
| 10. 06 A 사업 h | 3 / 3 | A 1/1 | P 미선택, 청구 불가, 파일 제거, 4221 | 200 A 판 4 |
| 별도 경계 D가 R 최대, C,D 대입 | 2,2147483647 / 동일 | C→D 0/0 | 두 원본 그대로, wrap 금지 | 409, 기존 성공 조회 가능 |

7의 실패한 키가 재개되지 않은 상태에서 9가 먼저 확정하면 7의 지연 T2는 A 판 충돌로 전부 거절된다. 반대로 7이 먼저 재개되면 판 3321이고 9가 충돌한다. 같은 판의 두 O가 25건을 역순으로 보낸 경우도 정렬 뒤 선행 25건만 성공한다. 1건의 billed·reimbursed·접근 상실, 갱신 도중 마지막 FK 실패, 이력 하나 누락도 각각 확정 수 0이다. 실제 한 건/여러 건 선택과 26개 직접 입력은 구별한다.

2월 수입은 수동 2000+입금 3000=5000이다. 아래 값은 **최소 단위**다. S별 전체 비용은 같은 달의 monthsData·dashboard 비용과 같다. 사업 분류 g/h/미분류는 S와 무관하고 H는 S=true일 때만 더한다. P와 Q는 전 기간이며 아래 모든 P/Q 금액은 미상환, 상환 0이다.

| 위 단계 | S 참/거짓 비용 | g / h / 미분류 / H | 청구 가능 / 불가(참·거짓) | P / Q | 손익 참/거짓 | 01 expenses total 참/거짓 |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 14000/14000 | 8000/5000/1000/0 | 10000 / 4000·4000 | 9000/2000 | -9000/-9000 | 4/4 |
| 1 | 15000/15000 | 9000/5000/1000/0 | 11000 / 4000·4000 | 10000/2000 | -10000/-10000 | 4/4 |
| 2·3 | 15000/5000 | 0/5000/0/10000 | 2000 / 13000·3000 | 0/2000 | -10000/0 | 4/2 |
| 4 | 15000/6000 | 0/6000/0/9000 | 2000 / 13000·4000 | 1000/2000 | -10000/-1000 | 4/3 |
| 5~9 | 15000/6000 | 5000/1000/0/9000 | 2000 / 13000·4000 | 1000/2000 | -10000/-1000 | 4/3 |
| 10 | 15000/15000 | 5000/10000/0/0 | 2000 / 13000·13000 | 1000/2000 | -10000/-10000 | 4/4 |

- 위 4단계의 D는 5단계 전까지 h 그대로다. 각 단계의 pages=1과 hasAny=true다. P 필터·그 고객 필터는 2에서 S=true일 때 각각 A+B와 A+B+C, false일 때 없음과 C다. 9에서 A는 P 필터에서도 사라진다. 1~9의 A만 영수증 유무에 매칭하며 S=false의 개인 기간에는 숨긴다. 지난 CSV 준비본은 원래대로 보존하고 새 준비에는 현재 조건을 쓴다.
- 10 뒤 05로 개인 H 400 추가하면 true/false=15400/15000, H=400, 청구 불가=13400/13000, 손익=-10400/-10000, total=5/4다. P/Q는 불변이다. 잠긴 **기존** 사업 비용 E(P,g,4000,billed·미상환), F(P,미분류,5000,unbilled·상환) 둘 다 청구 가능인 표본까지 포함하면 24400/24000, g=9000, h=10000, 미분류=5000, H=400/0, 청구 가능=11000, 불가=13400/13000, P=10000(미상환 5000+상환 5000), Q=2000, 손익=-19400/-19000, total=7/6이다. 청구서나 상환 사실을 별도 거래로 더하지 않는다.
- 같은 조건에서 3월 P의 USD 600과 2월 P의 EUR 700이 추가되면 2월 USD 수치는 그대로다. 전 기간 P는 USD 10600(미상환 5600·상환 5000), EUR 700(미상환 700)이다. W 내 Q만 미허용인 **승인된** 일반 N의 2월 USD 비용은 24000−2000=22000, g=7000·h=10000·미분류=5000, 청구 가능 9000, total=5, 허용 수입이 같은 경우 손익 -17000이다. 승인 전에는 403이다.
- 별도 P 사업 1달러씩 26건이면 total="26", pages="2", hasAny=true, 두 번째 페이지 1행, 전체·월·P=2600이다. 마지막 한 건을 일괄 개인으로 바꾸면 S=false에서 25/1, 이전 page=2는 빈 배열, 전체·P=2500, S=true 합계 2600이다. 권한·S 이외 검색 조건은 개요로 전파하지 않는다. 개인만 남은 O의 S=false는 hasAny=true·total="0"·pages="1", 미허용 행만 있는 N의 허용된 관찰은 false·0·1이다.

**전환을 한 건으로 분리한 반례**. 현재 O, 같은 달·통화의 9000 한 건, p의 고객 c, Hₚ 존재, 다른 필터 없음이다. 표의 비교 행은 출발점과 판이 같은 독립 분기다. 표시쌍은 S=true / false일 때 목록·개요·dashboard·새 CSV 대상의 해당 비용 기여액이다. p 또는 c 필터에는 그 연결이 있을 때만 표시쌍이 기여한다. 직접 단건은 S로 숨기지 않는다.

| 출발 → 행동 | 개인·청구 가능 | P/C·G | 판 | 표시쌍 | 프로젝트 |
| --- | --- | --- | --- | --- | --- |
| 05 사업 a | 아니오·예 | p/c·g | 0 | 9000/9000 | 9000 |
| 05 개인 | 예·아니오 | 없음·Hₚ | 0 | 9000/0 | 0 |
| a → 제출 전 개인·사업 왕복 | 아니오·예 | p/c·g | 0 | 9000/9000 | 9000 |
| a → 06 동일 사업 | 아니오·예 | p/c·g | 1 | 9000/9000 | 9000 |
| a → 06 개인 b | 예·아니오 | 없음·Hₚ | 1 | 9000/0 | 0 |
| a → 08 개인 d | 예·아니오 | p/c·Hₚ | 1 | 9000/0 | 0 |
| d → 08 다시 개인 | 예·아니오 | p/c·Hₚ | 2 | 9000/0 | 0 |
| d → 06 개인, 이름·메모·증빙 중 하나만 또는 미변경 | 예·아니오 | 없음·Hₚ | 2 | 9000/0 | 0 |
| d → 06 사업, 남은 p 확인·분류 해제 | 아니오·아니오 | p/c·없음 | 2 | 9000/9000 | 9000 |
| d → 08 사업 h | 아니오·아니오 | p/c·h | 2 | 9000/9000 | 9000 |
| b → 06 사업 h, P 미선택 또는 08 사업 h | 아니오·아니오 | 없음·h | 2 | 9000/9000 | 0 |

- d의 개인 유지 개별 저장은 숨은 p와 c 필터에서 빠진다. 현행 저장 규칙은 유지하되 live는 최신 상세와 대조해 연결 해제를 **제출 전에** 알리고 취소 시 원본·판·증빙을 유지한다. 권한이 사라진 p를 무시하고 자동 해제하지 않는다. b에서 06으로 p를 다시 명시하면 비용이 p에 다시 들어간다. 08은 과거 연결을 복원하지 않는다.
- 별도 동일 X의 판은 05→0, 06→1, 그대로 명시 저장→2, 다른 탭→3, 옛 2 제출→409/3 유지, 재확인→4다. 판 2 성공 키 재생은 200/2이고 현재 4다. 2147483646→2147483647 뒤 증가는 409다. 25·26·50·51개의 100씩이면 pages=1·2·2·3, 총액 2500·2600·5000·5100, 마지막 페이지 25·1·25·1행이다. 51번째가 필터 밖으로 이동하면 3페이지는 0행, 2페이지로 재조회한다.

<a id="expense-ui"></a>
### 화면 수명과 관측·검증 인계

1. **진입**. /app/bookkeeping의 기본 overview, tab=expenses/income/categories를 구분한다. 개요·비용 탭의 생성은 BookkeepingContent의 로컬 창이다. 기존 상세는 tab=expenses&expense=ID, 편집은 그 상세 안의 상태다. categories→분류 추가와 선택→일괄 편집도 창 상태다. bank=connect는 expenses에서만 가능하고 expense/income과 양립하지 않는다. 수입 ID는 income 탭만 가능하다. 비용 필터의 from/to/currency·estatus/ecategory/eclient/eproject/emin/emax/ereceipt/eq/esort/edir/epage와 기간 초안을 구분한다. 잘못된 탭·빈 ID·대상 불일치·잘못된 기간은 오류와 조건 초기화를 제공한다. 목 URLSearchParams.get은 중복의 첫 값만 본다. live에서는 같은 제어 키 중복·잘못된 인코딩을 쓰기 전에 거절한다. 기존 eq는 01의 비영속 검색 복귀 규칙을 따른다.
2. AppShell의 비초대 전역 create=expense와 프로젝트 링크의 expenseProject는 ExpenseCreateHost를 연다. 프로젝트에서는 현재 ID를 기본 선택한다. 신뢰한 같은 W의 원 경로·hash·state만 복귀에 쓰고 다른 공간 ID·잘못된 조합·외부 이동은 폐기한다. create 없는 잔여 expenseProject는 자동 입력하지 않는다. 다른 창 위에서 전역 생성으로 진입한 경우 원래 창은 복귀 문맥일 뿐 동시 저장 대상이 아니다. 취소는 두 생성 키만 지워 replace, 성공은 상세로 replace하며 상충하는 income/bank/task/applyTemplate/timeEntry를 지운다. dashboardReturn·expenseCreateOrigin과 프로젝트·설정 복귀는 현재 W·허용 경로·접근을 재확인한다. 개요·비용 탭 생성은 현재 탭에 ID와 안내를 남긴다. 06 취소는 편집 버튼, 저장은 같은 ID의 현재 상세로 돌아간다. 실제 /app에서 돌아갈 때는 dashboardReturn, 프로젝트·상충 query의 원 화면은 expenseCreateOrigin에 workspaceId·pathname·search·hash·state를 묶는다. popstate 재진입은 새 방문이며 이 state 자체는 권한이나 쓰기 증거가 아니다. 실제 origin에 임의의 상충 query가 저장돼도 모든 설정창의 자동 복귀를 보장하지 않는다. live는 전역 메뉴가 복사한 이전 expenseProject·중복 create를 신뢰하지 않는다. 프로젝트 경로와 기본 P가 다르거나 P가 현재 선택지에 없으면 자동 대체 없이 준비를 멈춘다. 성공·취소 모두 목적지별 허용 키만 다시 구성하고 이전 검색 원문·중첩 state를 복사하지 않는다. 복귀는 현재 계정·로그인·W/M·방문에서 만든 유효한 내부 문맥만 사용하고 조작·실효 시 안전한 현재 장부로 돌아간다.
3. **조회와 초안**. User provider가 mock/live와 store·공통 인증 client를 구성한다. page가 기능을 조합하고 hook이 방문과 query·mutation, component가 입력과 초점, 순수 model이 검증, adapter가 DTO·오류·구독 해제를 담당한다. Admin에는 경로·도구를 추가하지 않는다. 현재 useState·useRef 초안과 TanStack Query를 실제 사용한다. 향후 복합 폼의 React Hook Form·Zod 적용 시에도 파일·활성 분기·고정 snapshot을 보존하고 변환 전 타입과 실제 동작을 먼저 확인한다. UI에서 fixture·HTTP에 직접 의존하지 않는다.
4. useBookkeeping의 keepPreviousData·gcTime=0·retry=false와 방문 key, preview.revision, store.version/contextRevision을 X 판과 구분한다. 초기 조회 성공 전·재조회 중·오류·placeholder는 편집 근거가 아니다. 전역 생성의 준비 화면은 닫을 수 있고 조회 실패 시 준비만 Retry한다. 기존 상세·G·P가 준비되면 한 번 복사한다. 새로운 판이 와도 입력을 자동 초기화하지 않는다. 허용된 동일 문맥의 retained 값에는 갱신 실패와 재조회만 제공한다. 접근 불명·다른 문맥은 지운다. 실제 쿼리 키는 모드·계정/로그인 세대·W/M/판·접근·view·대상·조건·민감 검색의 메모리 식별자로 나눈다. result는 키 원문을 cache key에 쓰지 않고 일반 GET이나 다른 result와 병합하지 않는다. 목 editable은 owner이고 denied·empty 시나리오가 아닌 조건이다. preparation·pending·attempted와 화면별 오류/조회 조건이 따로 있다. ready·prepared는 live에서 이 조건을 합친 준비 상태를 설명하며 별도 저장 필드가 아니다. 비용 창은 기존 G 선택·해제만 제공한다. 다른 O가 추가한 G는 사전만 갱신한다. 같은 이름·색을 합치지 않고 ID를 유지하며 live 선택지에서는 중복 표시명을 사전 추가 순서로 구분한다.
5. **입력**. useExpenseDraft·useCategoryDraft·useBulkExpenseDraft의 latest를 사용한다. 유효성 실패 전에는 자유롭게 보정한다. 선택한 파일은 input을 비워 재선택을 허용하고 이전 reader를 취소한다. decode 성공 후 최신 요청만 교체한다. 읽는 중 취소·실패 시 Retry/이전 유지·명시 제거를 구분하고 이전 미리보기와 입력을 보존한다. 닫기·교체·권한 상실 때 object URL 해제, 늦은 bitmap.close와 결과 폐기를 보장한다. 선택창만 취소하면 기존 파일을 지우지 않는다. 읽기/미해결 오류/선택지 실패 중 제출을 막는다. AbortController는 이미 시작한 createImageBitmap의 중단을 보증하지 않는다. 이전 요청의 결과·오류·finally는 현재 시도에 반영하지 않는다.
6. **고정**. 처음 유효한 제출에서 intent, 현재 W/M/세대, X와 기대판 또는 선택 집합, 모든 사용자 값과 파일을 동기 복사하고 재입력을 잠근다. 필요 시 staging 응답으로 완전한 전송 DTO를 한 번 조립한다. 전송 전 파일 단계만 실패하면 업무 미송신 여부와 파일 의도를 구분한다. 최초 업무 송신 뒤에는 같은 시도의 입력 변경·추가 편집·이중 클릭을 막고 동일 Retry 또는 닫기만 허용한다. 새 편집은 별도 방문에서 미확정 결과부터 확인한다. 네트워크 오류나 T2 실패를 이유로 다른 금액·파일·대상을 원 키에 넣지 않는다. 현재 hook은 창 초기화 때 UUID를 미리 만들고 유효 제출 때 값을 고정한다. live에서 이 값은 최초 전송 전까지 예약일 뿐이다. 입력 정정이 가능한 전송 전 오류와, 시도 후 잠긴 채 원 입력만 Retry하는 실패를 구분한다.
7. **성공과 복귀**. 목의 세 hook은 write→read를 한 mutation에서 수행한다. 06·08은 직후 다른 O가 판을 바꿔도 재조회 실패로 보일 수 있다. live는 201/200 또는 applied 확인 즉시 별도 메모리에 최초 성공을 고정해 쓰기 버튼을 닫는다. 05는 ID만으로 현재 상세를 다시 읽고, 06은 현재 판이 더 높아도 최초 성공을 유지한다. 07은 ID로 사전만 찾고, 08은 해당 방문의 고정 선택과 일치할 때만 선택을 해제하고 count를 안내한다. GET 실패·현재 권한 404·파일 미리보기 오류·필터 밖 이동을 **새 변경으로 복구하지 않는다**. 실제 저장액·개인 여부는 원 확정 입력, 현재 화면은 현재 조회로 구별한다. 실제 기간·통화 밖 안내와 갱신된 O의 S=false 개인 숨김 안내를 구분한다. 설정 조회 실패는 저장만 안내한다.
8. X 확정 뒤 같은 W의 해당 상세·이전/새 조건 목록과 필터 건수·개요·분류 합계·대시보드·이전/새 P·관련 증빙을 갱신한다. 08처럼 이전 P가 응답에 없으면 같은 W의 영향을 배제할 수 없는 project 관찰을 무효화한다. G 추가는 사전·선택지·분류 합계와 관련 목록만, S 변경은 표시 의존 화면만 갱신한다. 원 수입·청구·P/C 원본·이미 확정한 CSV는 다시 저장하지 않는다. 새 관찰은 primary에서 읽고 기존 GET을 취소·세대 폐기한다. 비어 버린 마지막 페이지는 같은 조건의 유효 페이지로 복귀한다.
9. **수명**. 행 토글은 ID와 최초 판, 현재 페이지 전체 선택은 보이는 집합만 사용한다. 일괄 창 취소는 선택 유지, 선택 취소·필터/페이지 이동·이력 변경은 새 cycle이다. 같은 경로 재방문, 앞뒤 이동, 다른 X·탭·프로젝트·설정·계정·모드 변경, reset은 entry 세대와 pending을 폐기한다. publish의 조회 판 변경은 현재 방문의 서버 성공을 취소하지 않는다. entry.signal과 AbortController, 요청 ref·시나리오·세대·현재 error·visit.closed를 함께 확인한다. 이전 Retry·성공·실패·finally·삭제된 알림의 닫기·지연 focus가 새 화면 상태를 바꾸지 못하게 한다. 허용 문맥에서 미확정 키/동결 입력·확정 결과·현재 편집은 분리하고 이탈 후 별도 현재 관찰만 갱신한다. 로그아웃·권한 회수는 민감 자료를 폐기한다. 새 문서에서는 복구 키가 없을 수 있다.
10. **조작과 접근성**. 한국어·일본어·영어 전환에도 입력·금액 원문·필터·타이머·세대 유지, IME 조합/229와 compositionend 직후 Enter를 한 task 동안 막는다. 이름·숫자·날짜 텍스트/native date·색 버튼·분류·영수증의 label, aria-invalid/describedby와 첫 오류 초점, 실패 alert와 재시도 접근을 확인한다. Escape·닫기·취소 때 여는 버튼이나 기존 행으로, 사라졌으면 새 비용/페이지/제목으로 복귀한다. 외부 초점을 빼앗지 않는다. 좁은 폭·확대·키보드·터치에서 표 머리글·선택 수·가로 스크롤·모달 초점과 reduced motion을 유지한다.
11. **진단**. 05/06/07/08의 event key는 각각 `onehand.ledger.expenseCreate`, `onehand.ledger.expenseEdit`, `onehand.ledger.category`, `onehand.ledger.bulk`에 .succeeded/.failed/.replayed를 붙인다. 01 result는 onehand.ledger.read다. logger port의 DEBUG 읽기, INFO 성공·재생·정상 대기, WARN 입력·권한·충돌, ERROR 손상·결과 불명·예상 밖 실패. requestId·모듈·operation·결과 코드·소요·commitState·retryable만 허용한다. 요청 ID와 민감 키가 같으면 기록 전 교체한다. 키·소속/대상 집합·파일명·경로·메모·지문·금액·본문·SQL bind·스택·외부 오류 원문은 FE·proxy·APM에도 남기지 않는다. 정상 취소와 업무 이력은 진단과 구분한다.
12. **인계**. 위 5-25의 BE·FE 한글 주석 규약을 controller, 권한·T1/T2·저장 함수·mapper, 편집/선택 handler·hook·adapter에 각각 적용한다. DB의 필드별 한글 COMMENT와 실제 migration을 대조한다. confirmed와 구현 승인 뒤 05 수신·commit 소실, 06 숨은 P·미첨부와 교체, 07 동명·색과 응답 소실, 08 역순·한 대상 실패·최대 판, 모든 경로의 본문/Guard·현재 자격·이력·마감·복원·동시 관찰·언어/IME/초점·CORS·로그를 검증한다. mock의 normal/slow/denied/empty/read-error/write-error와 새 문서 초기화는 실서비스 보장이 아니다. 현재 구현·실환경 검증은 미실행이다.

| 실제 목 상태 | 관찰과 전환 검사 |
| --- | --- |
| normal / slow | 120 / 1500ms 대기와 generation 변화, 중복 클릭·화면 이탈을 확인한다. 서버 지연 한도로 사용하지 않는다 |
| denied / empty | 전자는 접근 거절, 후자는 빈 합본·includePersonal=true 및 쓰기 금지다. live의 적격 O가 실제 0건에서 첫 X·G를 생성할 수 있어야 한다 |
| read-error / write-error | 실패 주입 뒤 같은 방문의 최신 Retry만 허용한다. 유효 제출 후 입력 고정과 최초 확정 뒤 GET 단독 복구를 따로 검증한다 |

현재 saveExpense는 마지막 관찰 signal 취소 시 미확정 시도를 지울 수 있다. 분류·일괄의 시도 Map은 reset 수명이다. 목에서는 같은 의도에 직접 다른 입력을 주어 최초 입력이 실행될 수 있다. 서버는 T1 이후 다른 유효 입력을 409로 거절한다. 일반적인 UI에서 잠긴 폼으로 이 경로에 들어갈 수 있다고 해석하지 않는다.

## 5-27 · 비용 CSV 내보내기·반입 · 기존 윤곽 유지

09~12는 상세 미작성이다. 아래 후보의 05 상세 필드 참조는 5-26 변경 이후 **01 expense의 허용된 현재 상세**를 뜻한다. 반입 행의 원천 대응·이력·결과와 [공동 확정 경계](../DB-SCHEMA/EXPENSE.md#expense-read)는 5-27에서 확인한다. 기존 윤곽의 Invoices receipt query port는 장부 공통 의존의 흔적이다. 비용 CSV에 청구 입금 자료를 섞거나 호출할 근거가 없다. 5-27은 회수·원천 일치와 함께 이 문구를 재확인한다.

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
