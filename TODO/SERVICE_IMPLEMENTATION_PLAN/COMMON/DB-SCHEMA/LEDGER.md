# 장부 조회·수동 수입·입금 투영 DB 상세 설계

2026-12-28 KST · **draft · 5-25 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. [작업 배정](../../DETAILED_DESIGN_PLAN.md) · [D12](../../DATA_RELATIONSHIPS.md#data-req-led-001) · [01~04 전송·사례](../API-SPEC/LEDGER_API.md) · [공통 DB01~08](COMMON.md). 신규 후보이며 현행 migration이나 실행 결과로 읽지 않는다. [5-26 비용](EXPENSE.md)과 [5-27 CSV](EXPENSE_IMPORT_EXPORT.md)는 협력 조건만 기술한다. [별도 검토 기록](../../EXECUTION_PLAN.md#stage5-25-review).

## 1. 원본 경계와 대안

| 요구·소비 | 원본과 작성자 | 읽기·수명 |
| --- | --- | --- |
| LED-002, 03·04 → 01 | Bookkeeping의 수동 수입 ManualIncome I. W의 현재 Owner가 추가·삭제, 최초 소속 M과 사람 Actor A는 사실 기록 | 공간 소유. 생성자 탈퇴·재가입에도 거래 유지, 다른 현재 Owner도 삭제 가능. 계정·개인 지갑·고객·프로젝트 소유권이나 별도 ownerId가 없다 |
| INV-008, LED-001·002, NAV-003 | [Invoices 5-19](INVOICE.md)의 청구 D와 개별 확정 InvoiceReceipt B. 12만 기록, 13 온라인 수납 연결과 구분 | 01에서 B별 한 행. 누적 paidAmount, 발행액, 미수, 예약, 전달·입금 명령 결과는 별도 수입이 아니다. 재생·후속 입금·연락처 변경에도 B 식별 불변 |
| LED-001·003·004·005, PRJ-006, NAV-003 | 5-26의 비용 X·분류 G와 [5-5](ASSET.md)의 증빙, 5-25는 조회, 장부 표시 LedgerDisplaySetting S만 기록 | 개인/사업은 비용 속성, billable은 청구 가능, billed·reimbursed는 각 완료 상태. S와 분리. 분류·파일 수, 세금 정보에 따라 원금 증식·소거 없음 |
| 02~04 → 01 result | LedgerCommand K는 최초 결합, 역사적 결과와 중복 방지. 필수 업무·보안 이력은 공통 이력 경계 | 재생할 최소 값만. 기간·통화·화면 탭·검색·선택·초안·LedgerData·LedgerState.version/contextRevision은 브라우저 수명. 집계·출처 합성 ID는 읽기 수명 |

통합 LedgerEntry에 B·X까지 옮기면 원본마다 다른 수정권·잠금·유일성·보존 시점을 한 행에 강제한다. B 복사나 별도 projection은 같은 확정 구간의 쓰기 결합 또는 지연·중복·순서 역전·전체 재구축과 인가 변경 반영이 필요하다. materialized view·월 집계 테이블·공유 cache는 거래 삭제와 J 회수, 개인 전환, 부분 월에서 즉시 정정할 근거가 부족하다. **독립 원본과 동일 snapshot의 논리적 UNION ALL**을 택한다. 원본별 조건·합계는 DB에서, 공개 query port 결과의 병합만 application에서 한다. 부하 측정 후 변경 시 원본별 건수·금액·ID 대사와 재구축·철회 조건부터 검토한다. 환율, 전표, 세무 원장, 은행, 반복 수입, 파일 수신, 별도 집계 작업 없음.

## 2. 현재 기반과 공통 제약

- BE/prisma/schema.prisma의 User·Workspace W·WorkspaceMember M·Actor·AuthDevice·AuthSession은 [5-2/3](AUTH.md)·[5-4](WORKSPACE_TEAM.md)의 보완 후 사용한다. WorkspaceMemberProject는 5-4 신규 참여 후보이며 TeamMember로 대신하지 않는다. 현재 사람 A 하나·권한·로그인 세대 보장이 미완이다. UserOAuthAccount나 User.defaultCurrencyCode, 개인 환경·[회사](COMPANY.md) 담당자/통화로 재무 권한이나 장부 기본값을 만들지 않는다. [Client](CLIENT.md)·[Project](PROJECT.md)·WorkspaceCompany·AssetObject/Link·청구/입금·[수납 연결](PAYMENT_CONNECTION.md)은 선행 설계 후보. 범용 ObjectDefinition/AttributeDefinition·RecordDefinition/RecordAttributeValueDefinition의 numberValue Decimal(30,10), 날짜·View 설정은 입금 유일성·삭제 확정·통화 제약을 제공하지 않는다. 과거 Deal·FollowUp 비용/통화는 이행 출처에서 제외한다.
- 표기 그대로 Prisma 모델·필드와 PostgreSQL 인용 식별자를 일치시킨다. W=workspaceId, M=membershipId, A=actorId. ID=String @db.Uuid / uuid, H=Bytes @db.ByteA / bytea(32옥텟 CHECK), T=DateTime @db.Timestamptz(3) / timestamptz(3) UTC, R=Int / integer 0..2147483647, F=Boolean / boolean. enum은 같은 이름의 PG enum. ?만 nullable·미설정 NULL, 그 외 전부 NOT NULL, DB 암묵 기본값 없음. 시간은 잠금 이후 DB clock_timestamp()를 밀리초로 절삭하여 같은 확정 안에서 공유한다. 요청자 시계·ID를 쓰지 않는다.
- 전 모델 W → Workspace.id, 각 (M,W) → WorkspaceMember(id,workspaceId), (A,W) → Actor(id,workspaceId). deleted·changed 접두 쌍도 동일하다. 참조 대상은 모두 비지연 비부분 PK/UNIQUE부터 설치한다. 별도 단일 FK 두 개로 동일인을 증명할 수 없어 A.workspaceMemberId=M, type=WORKSPACE_MEMBER, M.userId=현재 인증 사용자와 유일한 사람 A를 생성/변경 때 잠가 검증한다. 과거 링크의 소속·공간·사람 type·사용자 재지정 금지, 탈퇴 시 당시 주체와 현재 권한을 분리한다. 복합 FK는 MATCH SIMPLE, ON DELETE/UPDATE RESTRICT. 필수 W와 선택 ID를 함께 NULL로 하는 SET NULL 금지. NULL 그룹은 IS NULL/IS NOT NULL을 모두 명시, CHECK 전체 IS TRUE로 UNKNOWN 통과 차단.
- 표의 의미를 각 모델·열·enum 및 값의 한글 `/// 기능 : ...`와 migration의 COMMENT ON TABLE/COLUMN/TYPE에 반영한다. 예를 들어 amountMinor에는 ‘양수인 최소 통화 단위, 세전·세후로 환산하지 않음’, appliedAt에는 ‘결과 만료 뒤에도 중복 생성을 막는 최초 확정 시각’을 남긴다. 부분 인덱스·함수·제약·trigger의 이유와 철회 절차를 SQL에 적고 introspection·재생성 후 pg_catalog 실물 및 주석을 비교한다.

## 3. 원본 두 개

| ManualIncome 열 | Prisma / SQL | 값과 한글 의미 |
| --- | --- | --- |
| id, workspaceId | ID, ID | 서버 난수 UUID PK, 거래를 소유한 공간. UNIQUE(id,workspaceId) |
| membershipId, actorId, createdAt | ID, ID, T | 최초 추가 소속·행위자·시각. 거래일과 독립 |
| name | String? @db.Text / text | 외곽 공백 제거한 수입명 |
| amountMinor, currency | BigInt? / bigint, LedgerCurrency? | 최소 단위 1..99999999999. USD 미국 달러, EUR 유로, GBP 영국 파운드 모두 100단위 |
| day, taxBasis | DateTime? @db.Date / date, IncomeTaxBasis? | 거래일 1900-01-01..2100-12-31, pre 세전·after 세후 표시. 미래 허용 |
| deletedAt, deletedMembershipId, deletedActorId | T?, ID?, ID? | 업무에서 제거한 시각·소속·행위자. 세 열은 함께 존재하거나 모두 NULL |
| erasedAt | T? | Q-005 승인 후 본문 파기 시각. 최소 식별 표지 유지 |

1. INSERT는 본문 5열 모두 필수, 삭제·파기 열 모두 NULL. 원본 name은 유효 Unicode scalar만, ECMAScript trim 집합을 고정한 불변 함수로 양끝을 비교한다. 기본 btrim만으로 NBSP·BOM을 놓친다. UTF-16 길이(보충문자 2)는 1..200, 금지 제어는 API 03과 동일. 금액·일자 경계 CHECK. DATE는 각 층에서 같은 YYYY-MM-DD를 왕복한다. Prisma용 UTC 00:00 구성과 UTC getter는 어댑터 변환에만 사용한다.
2. 허용 OLD→NEW는 살아 있는 행의 삭제 묶음 최초 설정(createdAt≤deletedAt), 이후 보존 처리자의 본문 5열 전부 NULL과 erasedAt≥deletedAt 공동 설정뿐이다. erasedAt NULL이면 삭제 뒤에도 본문 필수, 존재하면 삭제 필수·본문 금지. UPDATE 조건 W,id,deletedAt IS NULL의 영향 1건, 복원·수정·재사용·일반 DELETE 금지. ID만으로 변경 없는 원본을 지정하므로 별도 revision 없음. 이름+금액+날짜 UNIQUE 없음.
3. INDEX(W,currency,day DESC,id ASC) WHERE deletedAt IS NULL은 조건 집계·수입 순서, (W,deletedAt,id) WHERE deletedAt IS NOT NULL AND erasedAt IS NULL은 정리. 본문 검색·수입별 첨부 색인 없음. 삭제 시 부분 색인 이동 비용이 있다.

| LedgerDisplaySetting 열 | 타입 | 값과 한글 의미 |
| --- | --- | --- |
| workspaceId | ID PK | 공간당 한 표시 설정. 최초 미존재는 가상 true, R=0 |
| includePersonal, revision | F, R | 공간의 개인 비용 포함 의사, 명시 저장 횟수 1..최대 |
| changedMembershipId, changedActorId, changedAt | ID, ID, T | 마지막 저장 소속·행위자·시각 |

목 store의 W별 Map과 setIncludePersonal의 대입·publish, 분류 화면 Owner 조작에서 도출한다. 브라우저별·User별·M별 설정은 다른 Owner와 복귀 시 관찰이 달라진다. W 내 공유 저장 후보로 두며 영속 재로그인은 live 계약이다. GET으로 생성하지 않는다. 최초 저장은 기대 0에서 INSERT 1, 이후 WHERE W,revision=기대 AND revision<최대인 1행만 +1. **동일 값 명시 저장도 증가**하며 새 이력 한 건이다. UI의 변경 없는 렌더, 같은 명령 재생은 쓰지 않는다. false→true 복귀나 같은 값의 늦은 요청도 이전 R로 덮지 못한다. 최초부터 false 저장도 가능하다. 조회·변경 시 S가 없는데 해당 W의 DISPLAY 성공이 있거나 S와 최종 성공 판/값이 다르면 손상 503, 빈 설정으로 판정하지 않는다. PK만으로 충분하다. W 불변, 시각 역행·삭제 금지. 자료 소실로 R=0 재사용 금지, K의 성공 상한과 대조한다. 정상 행 부재의 판정에는 4절의 접수·성공 이력도 필요하다. 0을 물리 행에 저장하지 않는다.

## 4. LedgerCommand K와 명령 상태

02~04에 대한 기본 정의다. [05~08의 K 확장과 대상별 결과](EXPENSE.md#expense-command)는 같은 PK와 보존·이력 규칙을 쓴다. operation 네 값과 nullable expenseCount·categoryResultId를 추가한다. 기존 세 명령은 이 두 열 NULL, 신규 네 명령의 기존 I/S 전용 열은 NULL이다. operation별 CHECK·성공 대조·제한 함수는 동시에 전환하며 기존 비교 규격 1과 과거 결과를 유지한다. 일곱 operation의 [결합 행렬](EXPENSE.md#expense-matrix)을 함께 적용한다. 아래 세 명령 전용 값·전이와 공통 상태·시각 조건의 적용 범위를 분리한다. 09·11은 [CSV 명령 2종](EXPENSE_IMPORT_EXPORT.md#csv-command)과 기존 7종의 배타 OR를 적용한다. v3 K와 E 또는 U, 의도별 위임 결과를 포함해 9종 36조합이다. 10·12는 K를 만들지 않는다. 작업 간 키 충돌을 알리기 전 원 작업과 현재 작업 양쪽을 인가한다. [CSV의 조회 수명](../API-SPEC/LEDGER_API.md#csv-result)이 우선한다. 특히 CSV_EXPORT는 실행 지문 파기 뒤 원 차수를 입증할 수 없어 404로 숨긴다.

| 열 | 타입 | 값과 한글 의미 |
| --- | --- | --- |
| workspaceId, membershipId, actorId, intentHash | ID, ID, ID, H | 당시 공간·소속·사람·제출 키 지문. PK(W,M,intentHash) |
| operation, state | LedgerOperation, LedgerStateCode | DISPLAY 표시 대입, CREATE 수입 추가, DELETE 수입 삭제. BOUND 실행 전 결합, APPLIED 확정, CLOSED 미실행 마감, RETIRED 재생 종료 |
| bindingVersion, keyVersion, bindingHash, executionHash | R, R, H?, H? | 양수 규격·서버 키 판, 입력 비교와 실행 자격 비교. RETIRED만 두 지문 NULL, 이외 둘 필수 |
| expectedRevision, includePersonal | R?, F? | DISPLAY만 둘 필수, 기대 S 판과 최초 대입 값. 성공 판은 기대+1. 다른 명령은 둘 NULL |
| targetId, resultId | ID?, ID? | DELETE만 대상 I 필수. CREATE 성공만 새 I 필수. 이외 각 NULL. 각각 (해당 ID,W) → I(id,W) |
| boundAt, executeUntil, replayUntil | T, T, T | 최초 접수·실행 상한·결과 확인 상한. boundAt < executeUntil < replayUntil |
| appliedAt, closedAt, retiredAt | T?, T?, T? | 실제 업무 확정·실행 불가 확정·원 결과 종료 시각 |

- **선택**. 성공 이후 I나 S만 읽으면 삭제 뒤 최초 생성, 다른 Owner 변경 전의 값과 204의 승자를 재구성할 수 없다. 한 원장이 세 API의 잘못된 키 재사용도 차단한다. 03은 독립 추가라 최초 입력을 T1에 먼저 고정하고 I 생성은 T2로 한정한다. 02는 R만으로 동시 대입은 막아도 쓰기 실패 뒤 같은 키로 반대 bool을 적용할 수 있다. 04의 불변 행 조건만으로는 실패 뒤 같은 키가 다른 활성 I를 지우는 것을 막지 못한다. bookkeeping-store.test 17~19와 income-store.test 18~26이 실패 후 첫 값·대상 고정을 직접 요구한다. 단일 T rollback은 이 결합까지 잃으므로 02는 R과 값, 04는 W/I를 T1에서 먼저 고정한다. 목 직접 호출은 다른 내용에도 최초 값을 실행하지만 live는 충돌로 거절하고 최초 입력으로만 재개한다. 정상 같은 내용의 여러 새 수입을 가로막는 공간 순번·단일 열린 시도·내용 UNIQUE를 두지 않는다.
- PK는 operation·대상 공용이다. UUID v4 키 바이트 16개 앞에 ASCII LEDGER-INTENT와 00 한 바이트를 붙여 SHA-256, 교체되는 비교 키와 분리한다. 규격 1은 고정 순서 JSON 배열, UTF-8 무공백, 따옴표·역슬래시만 escape(입력 제어문자 금지), UUID 소문자, 정수 십진, bool 리터럴, 추가 Unicode 정규화 없음. HMAC-SHA-256 용도별 서버 비밀키로 bindingHash=[LEDGER-BIND,1,W,M,A,intentHash 소문자 hex,operation,입력 배열], executionHash=[LEDGER-EXEC,1,W,M,A,intentHash hex,userId,소속 판,sessionId,loginVersion] 각각 계산한다(태그도 문자열). 입력은 02 [기대판,bool], 03 [trim명,최소단위 십진 문자열,통화,일자,세금표시], 04 [검증한 I UUID]. 로그인 token·cookie·원 제출 키·수입명 원문 저장본 복제 없음. 재시도는 당시 규격/키로 상수시간 비교하고 규격 유실은 실행 차단한다. 버전·소속 판·loginVersion·기대판은 JSON 정수, operation과 ID는 문자열이다. 비교는 application에서 원 규격으로 수행하고 비밀키를 저장 함수로 보내지 않는다.
- 시각 조건은 boundAt≤appliedAt<executeUntil 또는 boundAt≤closedAt. 재생은 now<replayUntil. 지연 정리로 closedAt이 replayUntil 이후일 수 있다. terminal에서만 retiredAt≥replayUntil 및 해당 종료 시각 이상. 세 operation 모두 BOUND는 종료 시각 3개 전부 NULL. APPLIED는 appliedAt만, CLOSED는 closedAt만, RETIRED는 retiredAt과 appliedAt/closedAt 중 정확히 하나. 성공 DISPLAY 기대 < 최대. targetId/resultId·상태 묶음을 명시적으로 양방향 CHECK한다. DELETE·CREATE·DISPLAY 성공의 상태별 최소 결과는 각각 204 무본문, 201 m_+resultId, 200 includePersonal와 기대+1이며 원본 현재값 조회에 의존하지 않는다.
- INSERT는 BOUND만. BOUND→APPLIED(확정 시각, CREATE만 결과 ID) 또는 →CLOSED(시한 도달, 기대 판 소진, 대상의 확정 삭제), 둘 다 재개 불가. APPLIED/CLOSED→RETIRED만 허용한다. 원 주체·입력·operation·판·기한 고정, RETIRED는 비교 지문을 지우고 성공/미적용 표지·연결 키·표시 판 정보만 최소 보존한다. 단순 네트워크 실패·일시 권한 확인 실패로 CLOSED 처리 금지. GET은 마감하지 않는다. 마감 처리자는 같은 키 잠금 아래 원 행의 상태와 시간·S 판 또는 I 종료를 재검사해 조건부 1행과 이력을 함께 기록한다. 보류된 원 입력을 대신 실행하지 않는다.
- 각각 WHERE appliedAt IS NOT NULL AND operation=해당 값인 부분 UNIQUE를 CREATE(resultId), DELETE(targetId), DISPLAY(W,expectedRevision)에 둔다. RETIRED도 남는다. 부분 색인은 FK 대상이 아니다. BOUND의 (executeUntil,W,M,intentHash), APPLIED/CLOSED의 (replayUntil,W,M,intentHash) 부분 색인으로 만료 작업을 나눈다. 키 재생은 PK, 주체 보존 검사에는 M·A/공간 FK의 자식 탐색 계획을 확인한다. 상태 전이 때마다 추가 색인 쓰기와 결과 보존 공간 발생. 별도 키 tenant 검색이나 무기한 요청 원문 색인 없음.

### 같은 확정 구간의 검사

업무 role의 I/S/K 직접 DML을 차단하고 Bookkeeping infrastructure의 제한된 명령별 저장 함수 경유만 허용한다. NOLOGIN 전용 소유자의 SECURITY DEFINER에 신뢰 schema만 지정하고 pg_temp를 마지막에 두며 객체명을 한정한다. PUBLIC 및 앱의 기본 EXECUTE·CREATE·테이블 변경·trigger 우회 권한을 회수하고 전용 role별 함수만 허용한다. 앱은 권한 판정과 지문 비교의 신뢰 경계다. 02~04의 T1은 K 결합과 필수 접수 이력만 쓴다. 확장 중 06·08은 대상도, 09는 당시 E/D와 독립 검산도 같은 T1에 쓴다. T2 한 건의 업무 변경은 한 T다. 생성은 I INSERT, 삭제는 I의 삭제 묶음 설정, 표시는 S 최초 INSERT 또는 조건부 대입을 하고 같은 함수에서 해당 BOUND 한 행을 APPLIED로 바꾼다. 필수 업무·보안 이력(명령 지문 내부 참조·W/M/A·대상/역할·행동·전후 판 또는 상태·UTC·허용 사유, 민감 원문 제외) 실패도 함수 호출 T 전체 rollback. FK는 즉시, 역방향 FK 없음. I/S/K와 X/G/Tgt의 잠금도 [DB04](COMMON.md#constraints)의 제한 role로 수행한다. 05와 07은 접수 때 신규 대상 ID가 아직 없으며 06·08은 T1에 Tgt도 쓴다.

일반 CHECK는 같은 행만 본다. BEFORE로 위 OLD→NEW 열 제한, 함수에서 실제 RETURNING 값과 갱신 수·원본을 비교한다. AFTER ROW DEFERRABLE INITIALLY DEFERRED constraint trigger를 I/S와 K 양쪽에 걸어 **최종 행**으로 다음을 확인한다. 새 성공 K만 단독 끼워넣는 경우는 함수의 해당 명령 전이·RETURNING 강제와 권한으로 차단한다. 시각 일치나 과거 성공 존재만으로 같은 T를 증명하지 않는다.

| 변경 | 양쪽에서 다시 만족할 불변식 |
| --- | --- |
| 최초 I·03 성공 | W,I에 CREATE 성공 정확히 1, M/A·createdAt=appliedAt 일치. 제출값은 검증된 동일 인수에서 I와 지문을 만들고 저장 함수는 결합한 지문 바이트와 K, 실제 기록한 정규 입력을 각각 대조. BOUND·CLOSED에 결과 I 없음 |
| 삭제·04 성공 | I.deletedAt 존재 ↔ 해당 DELETE 성공 정확히 1, W·삭제 M/A·시각 일치. 생성 성공 유지, 파기·결과 종료가 재삭제/새 생성이 되지 않음 |
| S·02 성공 | S R은 성공 최대 기대+1, 빈 역사에서만 가상 0. 이전 R의 연속성과 새 R의 값·저장자·시각, 각 성공 판≤현재 R. 과거 K 정리 때 현재 값과 과거 값을 비교하지 않는다 |
| 마감·파기 | 성공 행을 미적용으로 바꾸거나 본문 없이 활성화하지 않는다. 대량 복원 시 PK·FK·부분 UNIQUE 외에 S와 성공 건수·최대판, I와 생성/삭제 양쪽 차집합, 당시 이력까지 전수 대사한다 |

**누락 검출과 비용**. T1 필수 접수 이력은 K와 독립해 찾을 수 있게 (W,M,intentHash,접수) 유일, 이후 적용·마감·재생 종료도 해당 단계별 한 건으로 연결한다. 접수 이전/결과 조회/재생/마감마다 같은 키 보호 아래 K와 이력의 주체·operation·단계·대상·판·시각을 맞춘다. 둘 다 없고 복구 계보가 정상일 때만 미관찰이다. 한쪽 유실·중복·모순이면 RESULT_UNKNOWN으로 격리한다. 성공 K의 쌍이 없는 I도 신규로 만들지 않는다. 이력은 공통 필수 이력 저장 경계에 요구하는 최소 검색 조건이며 진단 로그에 의존하지 않는다. 이 보장과 보존 기간을 확보하기 전 live 쓰기 금지. 독립 단계는 [TransitionEvidence](COMMON.md#transition-evidence)의 LEDGER 키로 찾는다. K당 BOUND → APPLIED 또는 CLOSED → RETIRED 각 단계 step=0, operation은 PK 밖에서 대조한다. 09도 T1의 E/D 캡처·BOUND 증거와 T2의 준비 결과·APPLIED 증거를 분리한다. T2 실패 뒤에는 전자만 남는다. 08의 개별 판 및 11의 원천은 전용 결과가 보존하는 동안 중복 전사하지 않고 동일 대응을 검사한다.

DISPLAY 성공에는 비음수 기대판의 부분 UNIQUE와 MIN=0, COUNT(*)=MAX(expectedRevision)::bigint+1=S.revision, 마지막 K의 값·M/A·시각과 S 일치를 요구한다. 양쪽 없음은 성공 이력도 없을 때만 정상이다. 빈 과거와 중간·끝 유실을 분리한다. 쓰기 때 이미 검증한 직전 S/성공과 새 한 쌍을 확인해 연속성을 유지한다. 최초 전환·복원·무결성 경보 때와 정기 대사에서 전체 등식과 이력 양방향 차집합을 검사한다. 일반 읽기는 최신 쌍과 관찰한 행만 보므로 중간 성공 유실을 즉시 감지하지 못한다. K·이력·원본이 함께 사라지면 DB 자체로는 판별 불가다. 8절의 독립 복구 근거가 필요하다. RETIRED에도 결과 전달은 종료하지만 해당 표지·FK·기대판을 보존한다. 최신 S만으로 과거 키의 재진입을 막을 수 없어 무단 축약하지 않는다. 보존 허용 여부는 Q-005다.

상태별 부분 색인은 성공 유일성 전용이다. [PostgreSQL FK 조건](https://www.postgresql.org/docs/current/ddl-constraints.html)에 맞춰 targetId/resultId는 I의 비부분 키만 참조한다. DELETE의 여러 실패 접수는 성공 색인 밖이므로 원본 파기 시 참조 점검에 (targetId,W) WHERE targetId IS NOT NULL의 추가 비용을 비교한다. trigger는 NEW가 아닌 PK로 최종 상태를 읽고 변경한 한 쌍과 사전 보호한 부모만 확인한다. 전역 재잠금·지연 시점의 잠금 승격 금지. K의 BOUND 삽입과 종료, 마감·파기만 별도 전이가 가능하다. 한 T에 업무 명령 한 건으로 제한한다.

## 5. 명령 순서와 실패

Bookkeeping application이 각 T를 소유한다. TransactionManager의 동일 TransactionContext를 참여 port에 전달하고 infrastructure만 Prisma client로 해석한다. context 누락 시 기본 연결로 우회 금지. 도메인에 client/context를 전달하지 않는다. 02~04는 각각 최초 결합 T1과 변경·성공 결과·필수 이력을 함께 기록하는 T2다. result는 조회, 내부 마감·파기는 별도 T다. **outbox: 없음**. 외부 효과·후속 전달·파일 변경이 없다. 집계는 조회 시 계산한다.

1. HTTP 구조·크기·형식, 자격과 원 주체 확인 후 각 짧은 READ COMMITTED T에서 [LEDGER-KEY,W,M,intentHash hex], DISPLAY의 변경/결과/파기 검사에는 [LEDGER-SETTING,W]를 태그와 값이 모두 문자열인 공백 없는 UTF-8 JSON 배열 방식으로 직렬화한다. SHA-256 앞 8바이트 signed big-endian bigint, 실제 값 중복 제거 후 오름차순 pg_advisory_xact_lock. 읽기 전용 보호에는 shared, 중복 시 처음부터 강한 모드. result나 정리에서 operation/대상이 필요하면 미리 읽어 계획하고 달라지면 rollback 후 재계획한다. 해시 충돌은 대기만 늘리고 실제 PK 조건을 생략하지 않는다. 없는 S·K는 이 잠금과 UNIQUE가 지킨다.
2. 종류별 UUID 순으로 User·자격 → W → M·사람 A → 필요한 P·참여·고객 → 해당 업무 부모(S 또는 I) → AuthDevice·AuthSession → K → 필수 이력. 현재 자격·귀속은 FOR SHARE, 수정할 S 또는 I, 전이 K만 FOR UPDATE. 신규 I는 서버 UUID와 PK, 기존 I는 W와 함께 찾는다. 02~04는 P·고객·D·B·비용·파일이 필요 없다. 03 T2의 신규 I와 02 최초 S는 부모 잠금을 모두 계획하고 삽입한다. 결과/정리의 참조 행은 공유로 먼저 잡는다. 원문을 파기할 I는 처음부터 배타로 잡고 해당 생성·삭제 K를 PK 순으로 보호한다. 마감·파기는 원 권한의 대리 실행 없이 전용 최소 DB 역할로 같은 순서의 필요한 부모만 보호한다. 늦은 FK 검사·trigger·이력 FK도 사전 부모 순서에 포함한다. 키별 병렬, S만 같은 W에서 직렬화한다.
3. 대기 후 **새 SQL**로 활성 계정·현재 기기/세션·로그인 세대·W·가입 M 판·O·A와 키를 다시 확인한다. 원 M/A와 현재 O가 맞아야 결과 확인. 같은 키의 지문 불일치는 409. APPLIED 재생이 **현재 대상 삭제나 낡은 기대판보다 먼저**다. 기한·키 불명은 아래 API처럼 중단한다. BOUND 실행은 원 executionHash까지 일치해야 한다. 같은 로그인 세대의 정상 refresh는 허용, 새 로그인·회수 후 역할 복귀/새 소속은 실행 불가. 새 로그인에서 살아 있는 동일 M/A의 현재 O는 과거 결과만 조회 가능하다. 정상 구조와 현재 인가를 통과한 기존 키는 먼저 이력과 상태를 판독한다. 불명은 503, 기한 종료·RETIRED는 410으로 막고 유효 기간에만 원 규격·키로 비교한다. 지문만으로 세션 ID를 역산할 수 없다. 다른 세션의 불일치만으로 원 세대 소멸을 단정하거나 BOUND를 닫지 않는다. 실행 지문 생성 불능은 false로 숨기지 않고 503, 확인 가능한 새 로그인은 canResume=false다.
4. 신규 T1에서 02는 S 비교와 증가 여유, 04는 살아 있는 I를 확인한다. 03은 정규 입력이 유효하면 충분하다. 이 단계에서 S/I는 존재 시 공유만 한다. 최초 결합 commit 뒤 원 조정자가 T2에서 1~3을 반복하고 실제 변경 전제를 재검사한다. 02의 기대 R 소진은 409, 04의 선삭제는 404다. 최초 미결합이면 기록하지 않는다. 이미 BOUND이면 영구 불가가 확인된 경우에만 별도 마감 T가 동일 잠금 순서로 사유를 재검증해 종료한다. 이 구간에 GET은 bound/false를 반환할 수 있다. K 실행 시각 판정과 실제 조건부 쓰기는 잠금 안에서 한다. 제약을 IMMEDIATE로 강제 검사하고 commit 직전 새 문장으로 권한·영향 행 수·판·기한·시계 역행을 재검사한다. 이때의 직렬화 지점과 네트워크 도착은 다르다. 실패 시 해당 T 전부 rollback한다. T2 실패 후 T1은 남는다.
5. **재시도 정책**. 계획 변경·40P01/40001 등 명확한 rollback만 동일 입력으로 한 번 처음부터, 잠금 승격이나 뒤늦은 역순 보강 금지. lock_timeout < transaction timeout < HTTP 남은 한도, 수치 Q-026. 계속 경합하면 409, 자원 초과/DB 오류 503. commit 불명은 자동 재실행 없이 result 우선. 실행·재생 기간의 수치 Q-005 미결, 확정 전 live 쓰기 차단. 만료·고갈·계보 불명은 재시작/순환하지 않는다.

| 실제 순서 | 판정과 남는 값 |
| --- | --- |
| 02 둘 모두 R0, 첫 true 또는 false → 두 번째 | 첫 S1만 성공. 동일 키 동일 입력은 R1 재생. 다른 키는 같은 값이어도 409. R1→R2 뒤 R0 지연 요청도 거절. 최대 R에서 원 성공만 재생 |
| 03 두 번, T1 전 지연 또는 rollback | 최초 유효 **서버 결합** 승자가 K를 점유한다. 동일 키 보정본이 먼저 결합되면 지연 원본은 409, 원본이 먼저면 보정본이 409. 새 입력 자체가 무효거나 rollback이면 원본 도착 가능. 클라이언트의 최초 클릭 순서는 보장하지 않는다 |
| 03 BOUND 후 입력 변경, 이전 T2 재개 | 다른 내용으로 교체 금지. 같은 원 입력만 실행, 둘이 경합하면 첫 K 전이만 I 한 건. 시한 후 CLOSED가 먼저면 생성 불가. APPLIED면 당시 ID만. 원문 유실 시 재구성·자동 실행 없이 마감/결과 확인 |
| 03 성공 → 04 → 03 지연/재생 | 04는 commit된 I만 허용. 있지도 않은 대상의 사전 삭제 예약 없음. 03은 최초 ID만, 현재 상세는 404. 다른 키 같은 거래는 별도의 명시 추가이며 내용 중복을 추론하지 않는다 |
| 04 두 Owner 또는 같은 키 | 첫 삭제만 I 종료와 K 성공. 후발 다른 키는 404, 같은 주체 같은 키·대상은 204, 다른 대상은 409. T2 rollback이면 I 활성, 성공 이력 없음, 원 I에 결합한 K만 접수 상태로 남는다. 다른 I로 재시도하면 409다. 확인창·Abort는 서버 취소가 아니다 |
| 결과/정리 → 늦은 명령 | 같은 K 잠금 아래 now를 다시 읽어 마감/재생/파기 중 하나를 선행시킨다. replayUntil 경계부터 결과 비노출, RETIRED로 재생성 금지. 삭제·설정·생성 각각 응답 유실 후 현재 원본과 원 성공을 분리한다 |

02·04도 T1 이전 지연·rollback이면 고정된 서버 결합이 없다. 미관찰 뒤 키와 대상을 바꾸지 않는다. 02는 다른 새 대입이 먼저 확정되면 이전 R의 T1·T2가 모두 실패한다. 04는 앞서 다른 키가 해당 I를 삭제하면 지연 요청이 다른 대상을 찾지 않는다. 03의 현재 UI는 최초 유효 입력 이후 편집·교체 자체가 없다. 5-24의 draftId/generation, replaceIntent나 5-23 choiceOrder를 넣어도 다른 독립 초안의 동일 거래를 판별할 수 없다. 따라서 같은 시도는 닫기 전후에도 원 키로만 복구한다. **unobserved는 미접수 증명이 아니다**. 응답 미확정 중 새 키를 보정·재시도로 보내지 않는다. 명시적인 별개 추가만 새 키다. 이전 요청의 실행 불능은 CLOSED, 확정된 폐기/세대 회수 등으로 새 요청과 구별해야 한다. 접수 전에는 executeUntil도 없으므로 시간 경과만으로 차단하지 않는다. 기존 키를 잃고 새 창에서 별개로 추가한 거래까지 중복 방지한다는 보장은 없다. 이 한계와 사용자의 별개 거래 확인은 API 복귀 절을 따른다. 예를 들어 첫 false가 S1, true가 S2, 다시 false가 S3이면 최초 성공의 재생은 false/1이고 S는 그대로 3이다. 최초 true를 명시한 별도 경로도 S1이다. 설정 변경 이력은 실제 명시 대입마다 필요해 no-op 순번을 추가하지 않는다.

## 6. 읽기 시점·인가와 모듈 협력

01 R은 업무 쓰기·판 증가·원격 확인이 없다. result의 짧은 키 보호는 5절, 나머지는 다음 두 구간으로 나눈다. 서로 다른 HTTP의 같은 시점을 보장하지 않는다.

1. 현재 인증과 역할을 확인한 **REPEATABLE READ READ ONLY**에서 첫 snapshot을 잡고 같은 context로 각 port를 호출한다. 허용 W/M과 N, 필요한 O와 J, 활성 부모, 표시 조건을 **행 선택 때** 넣는다. 수입·비용·입금·분류·적용 설정·전체 count·합계·페이지·빈 상태가 같은 관찰이다. commit 직후 시작한 신규 읽기는 primary를 사용한다. 조회 중 추가 입금은 전부 보이거나 전부 다음 관찰로 간다. B와 D의 누적/상태가 불일치하면 소유 port가 실패한다. 미인가 행은 집합에서 처음부터 제외하고 권한 집합 확인 불능·손상·한 source 실패를 0건으로 치환하지 않는다.
2. RR 종료 후 새 **READ COMMITTED**에서 최종 인가를 시작한다. 사용자·자격 → W → M/A → 필요한 ProjectBoard·의존 P·참여와 고객 → 단건 D 등 필요한 부모 → S → 반환할 I → X·G → 파일 → 기기·세션을 종류별 ID 순으로 FOR SHARE 한다. 명령과 같은 잠금 순서다. 부재 S에 의존할 때는 가장 먼저 LEDGER-SETTING 공유 잠금을 취하고 02는 배타로 한다. 범위 변경은 5-4의 같은 부모를 먼저 배타 보호한다. 잠금 대기 뒤 새 문장으로 RR 때의 W/M/A·판·역할과 **실제 의존한 허용 범위**(P/고객의 식별자와 권한 근거)를 재판정한다. 누락된 보호 대상은 뒤에서 추가하지 않고 재계획한다. 부모로 보호할 수 없는 가변 접근 조건이 있으면 해당 port 전환을 보류한다.
3. 5-19의 B와 입금된 D의 번호·귀속은 고정이다. 현재 허용 부모 범위와 반환할 페이지·단건의 I 활성, S 의존 시 판·값, G 목록·상세 및 현재 참조를 다시 확인한다. 단순 신규 B/I와 화면에 원문을 내보내지 않은 I 삭제는 다음 관찰의 거래 변화다. RR의 합계에는 당시 값만 남긴다. 현재 접근이 축소된 과거 금액은 보내지 않는다. S와 M 판만으로는 X 개인 전환·다른 P 이동을 검출할 수 없다. **X 소유자의 마지막 한 SQL**에서 현재 허용 predicate와 필터로 해당 view가 공개하는 X 부분을 다시 계산해 RR과 비교한다. 개요·dashboard·project는 해당 합계·월·분류·상환 구분·순서와 권한 적용 존재값, 비용 목록은 hasAny·전체 count·반환 ID별 현재 조건과 revision, 상세는 X·G·귀속·개인·증빙 판정이다. 같은 금액의 다른 기여자가 있어도 현재 공개 가능한 투영이 완전히 같고 원 ID가 반환되지 않을 때만 동등하다. 페이지 순서는 RR 기준으로 두며 반환 행 전부의 현재 열람·필터 조건을 재검사한다. 권한 없는 행을 비교·진단 결과에 노출하지 않는다.
4. 마지막 문장까지 인가 부모·민감 행 보호를 유지하고 즉시 종료한다. 최종 판정 시점은 그 문장 snapshot이다. RC의 여러 port가 같은 snapshot을 본다는 가정, HTTP 도착까지 권한 불변·이미 보낸 바이트 회수 보장은 없다. 01은 02의 최초 INSERT를 대신하지 않는다. 03·04·입금·비용 확정 직후에는 해당 W의 관찰을 무효화한다. 접근 상실 403/404, 값·계획 변경은 전체 RR부터 한 번 다시 읽고 지속 시 409, 손상·예산 초과는 503이다. X와 무관한 요청은 X 재계산을 생략한다. X 재집계는 짧은 제한 안에서만 허용한다. 전체 거래를 잠그지 않지만 보호 부모 회수와 반환 행 변경은 대기할 수 있다. 한도·동시 회수·잠금 대기는 Q-026에서 확인한다.

- 원본 확인 순서는 가시성이 같은 관찰을 먼저 얻고 권한이 있는 거래만 존재 판정 → S 표시와 기간·통화 및 화면 조건 → 전체 합계·건수 → 정렬·페이지다. 미인가 X는 최초 빈 상태에도 영향을 주지 않는다. B는 불변이라 장부에서 송금이나 D/B 배타 잠금이 필요 없다. 가시성 재검사 때문에 합계에 사용한 모든 D/B를 공유 잠그지 않는다. 01 expenses는 편집 대상의 현재 X 판을 함께 읽고 05~08에서 다시 확인한다.
- S의 가상 0과 성공 기록 불일치, I 성공/삭제 K의 누락은 숨은 손상이다. 정상 쓰기는 역방향 제약, 읽기 때는 해당 행과 성공 표지의 존재·귀속 검사 및 불일치 격리, 복구 때는 누락까지 양쪽 전체 대사로 지킨다. 접근 회수 뒤 과거 관찰의 ID·금액·건수를 사용하지 않는다.

| 공개 application/query port · 전부 현재 주체·W·위의 읽기 context 필수 | 입력·최소 반환·변경 시 영향 |
| --- | --- |
| Invoices.ReadReceiptIncome | 허용 J와 고객의 교집합, paidDate 양끝 또는 단일 B, 목록일 때만 경계(day,출처,ID)와 상한 k+1. B별 receiptId, invoiceId, number, clientId, projectId, paidDate, amountMinor, USD. 같은 권한 predicate에서 경계 적용 전 월별 sum/count·존재 검사와 현재 허용 부모 재검사 가능. EUR/GBP 기간에는 입금 합계 0. I와 출처가 다른 같은 UUID도 보존. 설정·청구 이력·메모 없음 |
| Bookkeeping 내부 ReadExpenses / ListCategories (5-26 공급) | 화면 목적, 확정 필터, S 유효값, 권한 있는 P와 고객, X ID 또는 페이지. W의 X당 1행과 revision, 개인·청구·상환·반복 상태, G·프로젝트/고객 귀속, 증빙 유무는 01·09 조건에 사용하고 증빙 상세는 01에 한정. G의 색·그룹·잠금·추가 순서, 비용의 안정 추가 순서가 필요하다. 분류 추가·개별/일괄·CSV 확정은 같은 T의 X/G·참조를 보며 완료 후 관련 관찰을 무효화한다 |
| 프로젝트·대시보드 | 현재 FE는 각각 장부 hook을 직접 사용하므로 live 01의 별도 소비자다. project는 N+J의 지정 P 하나, 전 기간 personal=false, 통화별 sum 및 reimbursed 양분만. dashboard는 기간·통화별 동일 수입/비용·월과 기간·통화·S 적용 전 허용 거래 존재값을 받는다. 5-29에서 브라우저가 이 응답을 직접 쓴다. NAV-03 finance는 미수/연체만 조합하며 입금·비용을 다시 조회하지 않는다 |
| 영수증·CSV | 5-5의 현재 EXPENSE.RECEIPT 연결만 EXISTS, 다른 X/W 금지. 상세 메타와 바이트 인가 분리. 5-27은 준비 시점 허용된 확정 조건 전체 비용 snapshot을 소유한다. 이미 준비한 다섯 셀과 최초 반입 결과를 장부 재조회로 변경하지 않는다 |

개인 전환 시 개별은 고객·P 해제, 일괄은 기존 연결 유지, 둘 다 청구 불가. 공통 NULL 강제 금지. 개인이며 연결이 남아도 P 개요에서 제외한다. 장부의 고객·P 필터에는 표시 허용된 실제 연결만 매칭한다. 청구 완료/상환 완료의 변경 잠금은 유지하되 해당 비용 자체를 합계에서 빼지 않는다. [5-26 전이표](EXPENSE.md#personal-transitions)처럼 개인 유지 개별 저장도 해제된다. Q-018에서 채택한 두 경로를 그대로 적용한다. 통일은 별도 요청 시 정책 결정이 필요하다.

## 7. 계산·비용과 검증 인계

- 개별 최대 99,999,999,999는 Int 범위를 넘는다. 고정 2자리 세 통화에는 BigInt 최소 단위가 충분하고 원문·Decimal 중복 저장 시 재정규화 오류가 생긴다. [PostgreSQL SUM 형식](https://www.postgresql.org/docs/current/functions-aggregate.html)에 따라 bigint 합은 numeric, 빈 집합은 COALESCE(SUM(...),0::numeric), 차감도 numeric으로 한다. [Prisma BigInt 처리](https://www.prisma.io/docs/orm/prisma-client/special-fields-and-types)에 맞춰 native bigint와 집계 Decimal을 지수·소수부 없는 10진 문자열로 mapper에서 직렬화한다. 평균은 분자와 월수를 유지한다. [격리 근거](https://www.postgresql.org/docs/current/transaction-iso.html)에 따라 RC에서 여러 SELECT의 동일 시점을 가정하지 않는다.
- 단일 대형 JOIN은 X×B×증빙으로 증식한다. 각 소유자가 해당 조건의 CTE나 별도 SQL에서 대상별 한 번만 선택한다. 고유한 부모 또는 EXISTS만 결합한다. GROUP BY 통화·거래월과 G, 전체 count 별도, 빈 페이지에서도 count를 잃는 window 단독 방식 제외. 월별 결과 키 합집합 위에 0을 채운다. 상세 I/B는 각자 정렬해 선형 병합한다. 공통 SQL 접근 권한을 열지 않는다. 상세 검색은 바인딩한 문자 포함, 범위+W의 후보를 먼저 제한한다. 수입 k=1..100, 두 원본에 같은 정렬 경계 뒤 조건을 전달해 각각 k+1건 이하, 최대 202행만 병합한다. day가 더 작거나, 같은 day에서 출처가 더 뒤이거나, 두 값 모두 같고 id가 큰 경우다. 날짜·UUID가 같아도 출처가 다르면 남는다. count·합계·존재 및 손상 검사는 경계로 줄이지 않는다.
- Nᵢ,Nᵦ,Nₓ는 허용 범위의 기간 후보, P는 참여/프로젝트 수, G 분류 수, H 접촉 월수, L 검색 비교 문자 수, F 최종 비용 행수. 적합 색인에서는 시작 탐색 후 후보 수에 비례, 권한 semijoin O(P+후보), 월·그룹 선합산은 O(Nᵢ+Nᵦ+Nₓ), hash 메모리 O(H+G). contains는 일반 B-tree로 부분 일치 보장 불가, 최악 문자열 비교 O(Nₓ×L×검색길이). 정렬 없으면 순서 색인에서 offset+25까지, 별도 total은 전집합. 정렬 시 O(F log F) 및 메모리/디스크, 깊은 페이지·조건 조합과 권한 재검사는 별도 비용. 전체 기여 ID 지문 비교안은 정렬 O(N log N)과 인코딩·해시 O(N), 원본 재방문이 추가된다. 대신 의존 부모와 반환 행·X 공개 투영만 대조한다. 수입 목록 응답·병합 메모리는 O(k)이고 매 구간 전체 합산 비용은 남는다.
- 예시 가정만으로 I 1만+B 2만+X 5만, H=12, G=100, P=200. 8만 행을 한 번 분류하고 모든 원본의 가시성 집합까지 재작성하는 종전 안은 약 16만 후보 방문, X만 다시 합산하는 현재 개요는 약 13만(별도 존재 검사·count·정렬 제외). 5만 정렬 약 78만 비교, 96B 키면 4.8MB, 20동시 약 96MB, 112 bucket×128B≈14KiB. X 25×400B≈10kB, 수입 전체 3만×300B≈9MB에서 100건 약 30kB로 분할, UTF-8 명칭·JSON·객체 메모리 추가. 측정값·SLA가 아니다. B의 (W,paidDate,id) 재사용, X의 W+추가순·통화/일자·P/개인·비용별 활성 링크 조회 필요성을 [비용 조회 설계](EXPENSE.md#expense-read)에 반영한다. 조합별 무제한 색인 대신 쓰기 비용·실행계획·spill·pool·타임아웃·최대 payload·동시 접근 회수를 Q-026에서 확인한다.

위의 비교 수는 50000×log₂50000≈780482회다. 96MB는 한 번씩 동시에 정렬한 키만이다. 112개는 월과 분류 한 묶음이며 분류 세부·통화·상태 조합은 별도다. 실제로는 권한·명령 역참조, 원본 검증·단건 lock, 통계, spill, JSON escaping, Prisma 객체·브라우저 렌더와 pool 대기가 추가된다. 3만 건을 100씩 모두 읽으면 300회, 단순한 매회 3만 건 전수 합산만으로 약 900만 후보 방문이다. B 색인의 날짜/ID 혼합 방향과 필터 선택도에 따라 동률 정렬이 필요하다. 실측 전 전용 사본·색인·응답 캐시를 늘리지 않는다.

## 8. 이행·보존과 운영 전제

신규 3모델은 빈 상태로 시작한다. 선행 키/참여/기기 보완 → I/S → K → 제약·역검사·권한·이력 → 원본별 건수·통화별 금액·B별 1회 대사 → 읽기/쓰기 호환 판을 함께 전환한다. 기존 CASCADE가 신규 RESTRICT에 막힐 User/M/A/W 삭제는 먼저 영향 조사, 업무 회수와 실제 삭제를 분리한다. 비어 있는 기존 자료에 목 seed를 넣지 않는다. 외부 이관이 있다면 출처가 확증된 I와 B만 분리하고 복제 B, 작성자 불명, 금액/일자만 같은 모호한 후보, 가짜 첨부, K/이력 누락을 격리한다. 원본·명령 대응이 없는 과거 행은 별도 이행 규칙 승인 전 제외·전환 보류, 임의로 성공 키를 만들지 않는다.

구형 소비자의 전체 LedgerData·number 금액·목 ID·무조건 재시도와 동시 쓰기 금지. 부분 전환·대사 불일치는 영향 범위 쓰기/합계 응답을 막고 새 데이터를 남겨 이전 호환 읽기 또는 점검 상태로 되돌린다. 백업은 K·삭제·설정 최고 판·이력·소속 회수와 D/B/X·링크를 동일 복구 지점으로 검증한다. 백업 밖 최신 성공/파기 근거와 대조 전 old worker·재생·신규 처리 정지. 역행·키 유실·이력 공백을 미접수로 판정하지 않는다. 복구 후 폐기 목록을 먼저 재적용한다.

업무 삭제 시 즉시 목록·집계·상세에서 제외한다. Q-005가 정할 보존/법적 보류·파기 승인을 거쳐 본문과 로그·백업을 구분해 최소화한다. 기한 뒤 새 쓰기를 막을 키 표지·W/M/A 참조까지 실제로 지워야 한다면 구키 재진입을 차단할 대체 근거가 생기기 전 해당 계약 전환을 보류한다. 지문도 보호 자료다. 로그에 본문을 남기지 않는다. Q-003·004의 역할 이관과 인증, Q-026 실환경 검증, 5-26 가시성·첨부·성능 검증 전 구현 확정 금지.

## 9. 4차 재검토 · 입금과 공통 키를 함께 읽는 조건

- 입금 확정과 발송 예약 취소는 Invoices가 소유한다. 입금 삭제·취소 경로는 없다. 장부는 같은 TransactionContext의 ReadReceiptIncome으로 허용된 (W,D,B)마다 B.id·paidDate·amountMinor·currency와 D.id·number를 얻는다. D의 현재 paidMinor, 발송/예약 행 수, INVOICE-12의 **당시 잔액과 판**은 합산 열이 아니다. 입금 뒤 D가 Paid가 되어도 B는 남는다. 시간 점유·예약 취소·실패·사용권 영수증은 B를 만들지 않는다. 누적 대사는 필터 이전에 청구 원본 소유자가 수행한다. 예컨대 1월 30, 2월 20+50인 D의 2월 허용분 70을 누적 100과 비교해 손상으로 처리하지 않는다.
- 6절 최종 RC는 잠금이 필요해 READ ONLY로 열 수 없다. B의 J 검사에는 **합계 또는 hasAny에만 기여한** 허용 프로젝트도 포함한다. P의 표시명이나 D 본문은 결과에 싣지 않는다. 대기 중 기존 접근 범위가 바뀌면 폐기한다. 아무 거래나 한 건이라는 비인가 증거나 새 합계가 같다는 사실로 옛 범위를 승인하지 않는다. X의 마지막 SQL 비교는 공개 투영의 동등성까지만 보장한다. 동액 대체가 월·분류·상환·순서·존재값까지 같고 옛 접근도 유효하면 합계만 반환 가능하다. 행을 내보내는 경우에는 ID·판까지 맞아야 한다. 09의 행 고정과는 다르다.
- 공통 원장 검사는 [아홉 작업의 여섯 선택 열](EXPENSE.md)과 [두 CSV 부모](EXPENSE_IMPORT_EXPORT.md)를 **한** 상태식으로 사용한다. 4절 3종 전용 제약을 확장 전체에 AND하지 않는다. 각 가지의 미사용 열과 다른 가지의 자식은 금지한다. DISPLAY 기대판은 성공 가능한 범위, DELETE 대상은 미적용도 필수, CREATE 결과는 성공만 필수다. APPLIED와 성공 RETIRED는 같은 유일성 조건이다. CLOSED와 미적용 RETIRED에도 DELETE와 06·08의 원 대상이 남으므로 FK 존재를 실제 변경으로 세지 않는다. 09의 접수 E/D와 성공 E/D도 길이·본문 검산값 **둘의 존재**로 구별한다.
- 잠금 계획에는 전송한 작업뿐 아니라 **기존 키의 실제 작업**을 포함한다. 예를 들어 과거 DISPLAY 키를 CSV_IMPORT로 보내면 공통 키와 S 보호를 계획하고, 발견 전후가 다르면 T를 버리고 정렬부터 다시 한다. 현재 자격으로 해당 작업의 결과를 볼 수 없는 경우 결과·원 작업명·존재를 돌려주지 않는다. 승인된 일반 소속의 CSV_EXPORT가 다른 일곱 작업이나 반입 결과의 읽기 자격을 주지 않는다. 상태 비교와 업무 적용은 분리한다. 같은 키 오류를 대상 변경이나 새 의도로 자동 복구하지 않는다.
- 실행 판정은 Auth의 현재 (User,기기,sessionId,loginVersion)와 Workspace의 활성 M·판·동일 사람 A 및 업무별 실제 허용 범위를 잠금 뒤 다시 얻는다. AuthSessionEvent는 종료 증거다. 원 토큰의 만료·정상 refresh·accessRevision 증가만으로 원 로그인 전체 종료를 단정할 수 없다. W 접근판은 관찰 폐기·재계획에 쓰고 원 지문 배열에 소급 삽입하지 않는다. 역할 회수 후 복귀에도 이전 M 판을 재사용하지 않는다. 실행 불능을 증명하지 못하면 새 의도 보정을 멈춘다.
