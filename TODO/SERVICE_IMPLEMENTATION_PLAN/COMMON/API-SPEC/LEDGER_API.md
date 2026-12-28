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

2026-12-28 KST · **draft · 5-25 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. 01~04만 아래 상세가 우선한다. 05~08은 5-26, 09~12는 5-27 윤곽이며 기존 검토 이력을 유지한다. [장부 DB 1~8절](../DB-SCHEMA/LEDGER.md) · [공통 C01~11](COMMON.md) · [5-19 입금](INVOICE_API.md#api-invoice-12) · [작업 배정](../../DETAILED_DESIGN_PLAN.md). 현재 목 호출에서 live로 전환할 계약이며 BE endpoint는 미구현이다. [별도 검토 기록](../../EXECUTION_PLAN.md#stage5-25-review).

### 공통 전송과 책임

User Web 보호 요청. gateway·middleware가 크기·헤더·JSON 중복을 검사하고 Guard/접근 resolver → 전역 ValidationPipe와 path/query 전용 Pipe → Bookkeeping controller → use case 순으로 진입한다. Guard 거절 시 업무 호출은 없다. controller는 DTO와 응답 매핑, application은 인가·TransactionManager·공개 port 조정, domain은 금액·기간·상태·가시성 판단, infrastructure는 원본별 집합·조건부 쓰기 및 정수 직렬화를 맡는다. controller나 다른 모듈에서 repository/Prisma 직접 호출 금지. 현재 ValidationPipe의 변환 전 원시 타입과 JSON 중복 키 검출이 필요하다.

| 입력 위치와 예시 | 필수·금지와 검사 |
| --- | --- |
| path workspaceId=W, 04 incomeId | 전부 필수. 기본 ID=정규 소문자 UUID, incomeId는 아래 출처 접두 포함 문자열, 경로 한 세그먼트. 빈 값·구분자·이중 escape·잘못된 UTF-8 거절. W 예시 `10000000-0000-4000-8000-000000000001`. 예시 경로의 W는 이 값으로 치환 |
| header Authorization, X-Workspace-Membership, X-Membership-Revision | 매 요청 Bearer app access, M UUID 한 개(예 `10000000-0000-4000-8000-000000000002`), 현재 소속 판 R의 정규 십진 문자열(예 0) 필수. token·M·W의 동일인 확인. 판 R은 JSON 정수 0..2147483647 |
| Idempotency-Key, X-Ledger-Result | 02~04에 전자 하나 필수, 01 result에만 후자 하나 필수. 모두 원 제출 UUID v4. 예시 k2/k3/k4는 `20000000-0000-4000-8000-000000000002`/`20000000-0000-4000-8000-000000000003`/`20000000-0000-4000-8000-000000000004`. 서로 혼용·URL 전달 금지 |
| X-Ledger-Search, X-Request-Id | 전자는 expenses에만 아래 규격 선택, 후자는 공통 추적용 선택(예 `20000000-0000-4000-8000-000000000005`), 서버의 검증·발급값만 응답에 반환. 결과 키로 재사용 금지 |
| query·body·cookie | 01만 query, 02·03만 application/json UTF-8 단일 객체. GET·DELETE **Body: 없음**. cookie 입력·발행·refresh 없음, fetch credentials omit. 보호 요청 실패 시 5-2의 별도 refresh만 허용 |

기재된 필드만 허용하고 ?는 생략 가능, null은 명시한 응답에만 허용한다. 누락·undefined 직렬화·공란·숫자/불리언 문자열 자동 변환·0/false의 기본값 대체·중첩/빈 배열·추가 필드·중복 JSON 키(escape 해제 후 포함)·중복 query/단일 header·잘못된 Content-Type을 거절한다. 요청 크기·헤더·query 한도는 gateway와 BE 양쪽에서 parse 전 제한한다(Q-026 수치). 응답 JSON은 모든 필드 필수, 빈 목록은 [], 표시명·메모는 텍스트로만 escape한다. 성공에 Set-Cookie 없음. 204 외에는 JSON, 오류도 공통 형식이다.

### 열람 행렬

| 현재 자격 | 허용 읽기 | 금지·추가 조건 |
| --- | --- | --- |
| N 중 입증된 비초대 일반 소속 | 장부 메뉴, 업무 수입·사업 비용 목록과 허용 합계·차트, 분류, 업무 비용 상세, dashboard. 개별 B는 청구 읽기와 J까지, 번호·금액·일자와 상세 이동 | G63 읽기 전용 분류·G67 읽기 전용 목록과 4단계 N을 적용한다. 수동 수입 금액·표시는 읽되 자유 입력명은 null로 가리고 ‘수동 수입’으로 표시. 개인 X, 설정 원값, 민감 메모/증빙·관리·명령 결과 없음 |
| O(현재 공간 Owner) | 위 N에 실제 수입명, 설정, 개인 X, 허용 X 메모와 첨부, 02~04. 원 결과는 같은 M/A의 현재 O만 | 다른 O가 추가한 I도 삭제 가능. 다른 사람의 명령 결과는 금지. W별 공유 표시와 개인 열람권은 독립 |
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

Result는 미관찰 `{state:"unobserved"}` 외에는 operation:DISPLAY/CREATE/DELETE와 state가 필수다. 세 operation 모두 bound는 canResume:boolean과 executeUntil:UTC ISO 밀리초 필수. 현재 같은 실행 세대·자격·기한과 02 당시 기대 S 판 및 증가 여유, 04 당시 대상 I의 활성 조건을 해당 명령에 적용해 true 후보를 결정하며 원 입력 보유·동일성은 쓰기에서만 검증한다. closed는 실제 미적용 마감된 명령만, 결과와 실행 권한 없음. applied는 httpStatus:200/201/204와 result:각 최초 성공 DTO(204만 null) 필수. 현재 S나 I를 조회해서 과거 값을 합성하지 않는다. result는 원문이 없어도 현재 O+원 M/A가 키로 조회한다. 확인 중 잠금 한도 409 OPERATION_PENDING, 조회 기한 도달 410 RESULT_EXPIRED, 계보·판독 불명 503 RESULT_UNKNOWN. bound 기한 경과 후 마감 전에는 false다. unobserved는 현재 W/M의 키와 접수 이력이 없을 때만이다. 기존 K의 A 불일치나 근거 불명은 비공개로 중단한다. closed는 state·operation만 반환한다. applied에 원문·현재 값·canResume을 덧붙이지 않는다. GET은 마감·재개를 하지 않는다. 클라이언트는 예상 operation과 응답이 다르면 진행하지 않는다. 키만으로 동일 operation의 입력 일치를 검증할 수 없으며 실제 비교는 변경 요청에서 한다.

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

**5-26·27 인계**. `attachment`는 {assetId:ID,refId:ID,displayName:string 또는 null,mediaType:image/png·image/jpeg·image/webp,sizeBytes:int 1..2097152}다. 01의 ExpenseDetail이 05·06의 향후 성공 본문과 만날 때 amountMinor 문자열, 회수·잠금 판정용 billingStatus, 반복 interval과 후보 입력 recurrence.count의 변환, 추가 순서·귀속·개인 범위·영수증 참조 일치를 확인한다. 메모·증빙이 가려진 N 응답을 편집 원본으로 쓰지 않는다. 활성 메타가 존재해도 O+현재 X 및 J 재확인에 실패하면 바이트는 제공하지 않는다. 금액·목록·categoryId는 바이트 재시도에 따라 변경하지 않는다. G 추가 직후 X의 분류가 이전 categories에 없으면 두 관찰을 갱신하고 계속 불일치할 때만 손상 처리한다. 읽기와 분리된 원본·비용 일괄 변경·CSV 저장의 전체 계약은 후속 소유 단위에 남긴다.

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
| P1 사업 X 26건 각 100 중 10건 상환·그중 2건 billed, P1 연결 개인 400, P2 사업 500 | P1 개요 2600=상환 1000+미상환 1600. P1만 허용된 N의 장부 2600, 25+1건. O는 두 P 모두 접근하므로 S=false 3100, true 3500, 이 중 P1 필터는 2600 또는 3000이다. 같은 고객으로 P2 권한을 얻지 않는다 |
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

## 5-26·5-27 비용과 CSV · 기존 윤곽 유지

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
