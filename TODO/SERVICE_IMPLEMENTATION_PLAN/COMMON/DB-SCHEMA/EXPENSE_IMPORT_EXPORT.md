# 비용 CSV 준비본과 일괄 반입 원천

2026-12-28 KST · 5-27 D12 · **draft · 5-27 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-27) · [요청·결과](../API-SPEC/LEDGER_API.md#csv-contract) · [작성 대조](../../EXECUTION_PLAN.md#stage5-27-write) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-27-review) · [차단 조건](../../OPEN_QUESTIONS.md#stage5-27-open).

<a id="csv-ownership"></a>
## 1. 보존해야 할 사실

| 요구와 행동 | Bookkeeping이 소유하는 사실 | 다른 소유자·저장하지 않는 값 |
| --- | --- | --- |
| LED-006, 09 준비 | 한 번 허용된 전체 조건에서 고른 순서·내용·당시 접근 근거를 제한된 기간 유지한다. 준비본 E, 당시 행 D와 명령 K | [비용 X·분류 G](EXPENSE.md), [표시 설정 S](LEDGER.md)는 읽기만 한다. 기간·검색 초안·선택 행·창 열림은 브라우저 |
| LED-006, 10 내용 | 고정한 D를 규격에 맞게 직렬화한 파생 문자열이다. E는 건수와 실제 UTF-8 바이트 수를 제공한다 | 현재 X는 재인가에만 사용한다. 보기 횟수·미리보기 상태·내려받은 파일을 만들지 않는다 |
| LED-007, 11 확정 | 최초 명령 K, 성공한 반입 U와 논리 행별 대응 L. 원천은 일반 편집 후에도 불변이다 | 5-26이 X를 쓴다. 브라우저 File·선택명·원문·매핑·오류·유효 행은 실행 중에만 필요하다. [Assets](ASSET.md)의 수신 객체·연결·결합, 증빙 슬롯, 외부 저장소를 쓰지 않는다 |
| LED-007, 12 확인 | U/L의 최초 순서와 ID 전부를 현재 X의 최소 표시값에 연결한다 | 반입 당시 값의 편집 이력, 파일 이력 화면, 행마다 별도 05 결과를 만들지 않는다 |
| 두 요구, 01 result | [장부 공용 명령](LEDGER.md)의 원 키에서 E/U를 찾아 원 POST 결과만 확인한다 | 서버 ID를 모르거나 원 파일이 없어도 확인할 수 있다. GET은 마감·재개·재생성하지 않는다 |

목의 ExpenseExport, ExpenseExportRow, CsvSelection, CsvImportInput/Receipt, CsvRecord와 시도 Map은 한 문서의 실행 자료다. scope.actorId=preview.session.id, revision·version·contextRevision은 목 계정/화면 수명 확인용이다. 운영에서는 세션으로 검증한 사용자, 실제 공간 W, 가입 소속 M, 유일한 사람 A를 사용한다. X는 공간 소유다. 생성 O가 탈퇴해도 비용·원천을 유지하고 다른 O는 허용 X만 편집한다. 준비본과 반입 결과는 원 M/A 전용이다. HTTP 추적 ID, FE intent, 목 importSource.requestId, 실제 반입 ID와 비용 ID는 각각 다르다.

- **내보내기 선택**. 필터·시각이나 X ID/판만으로는 이전 이름·분류·금액을 재현할 수 없다. 다시 현재값을 고르면 삭제 없이도 대상·순서가 바뀐다. 문자열 하나로는 옛 프로젝트·현재 개인 여부를 재검사하거나 따옴표 안의 개행과 행 수를 안전하게 대조하기 어렵다. 전체 JSON/bytea·별도 파일은 큰 값 교체·권한 대사와 정리 비용이 겹친다. 당시 다섯 값과 재인가 근거만 관계형 D로 저장하고 고정 직렬화 규격과 검산값을 둔다. 전역 집계·materialized view·준비본 간 캐시·작업 큐 없이 같은 E를 분할해서 읽는다.
- **반입 선택**. 원문 파일 장기 보존·임시 수신·별도 검증 API는 현재 재열람·공유 목적이 없고 정리·재인가 경로를 늘린다. FE 파싱 행만 받으면 행 누락·위조를 검증할 수 없다. 서버가 받은 UTF-8 문자열을 재파싱하고 성공 때 원천 대응만 남긴다. 비용과 같은 문자열, 이름, 파일 버전 또는 금액 조합에 UNIQUE를 두지 않는다.
- **공통 규약**. [DB01~08](COMMON.md)과 [비용 2절](EXPENSE.md) 적용. 동명 Prisma 모델/필드와 PostgreSQL 인용 테이블/열. ID=String @db.Uuid/uuid, L64=BigInt/bigint, R=Int/integer, T=DateTime @db.Timestamptz(3)/timestamptz(3), F=Boolean/boolean, H=Bytes @db.ByteA/bytea(32바이트), 문=String @db.Text/text. ?만 NULL 허용. 기본값 없음, 서버가 명시 삽입한다. ID는 새 업무 ID이면 서버 UUID v4, 참조면 검증한 기존 ID다. 표의 마지막 칸은 열 순서별 한글 COMMENT 문구, 각 모델 첫 문장은 테이블 설명이다.
- 아래에서 (id,W) 부모는 선행 X·Project·Client의 UNIQUE(id,workspaceId)이며 모든 H에 octet_length=32를 적용한다. 모든 FK는 MATCH SIMPLE, 즉시 검사, ON DELETE/UPDATE RESTRICT, 부모는 비부분·비지연 PK/UNIQUE다. W=workspaceId → Workspace.id. E/U의 (W,membershipId,intentHash) → K 동명 PK, 각 한 건당 UNIQUE. K의 (M,W)·(A,W) 복합 FK와 A.type=WORKSPACE_MEMBER, A.workspaceMemberId=M, M.userId=인증 사용자, 유일성·동일 공간을 [소속 정본](WORKSPACE_TEAM.md#access)대로 확인한다. 자식에는 주체를 중복 복사하지 않는다. nullable 묶음마다 IS NULL/IS NOT NULL, CHECK 전체 IS TRUE로 UNKNOWN을 막는다. CHECK에 시계·다른 행·가변 locale을 넣지 않는다.

<a id="csv-export-db"></a>
## 2. 준비본과 당시의 행

**ExpenseExport E**는 한 소속이 조회한 비용 집합과 준비 결과를 보존한다.

| 열 | 타입 | 의미·수명과 제약 |
| --- | --- | --- |
| id, workspaceId | ID, ID | 준비본 PK와 소유 공간. UNIQUE(id,workspaceId) |
| membershipId, intentHash | ID, H | 최초 요청 소속과 공용 제출 키 지문. K에서 A·기한·상태 확인 |
| capturedAt, formatVersion | T, R | 최초 채택한 전체 조회 SQL의 시작 시각과 직렬화 규격 1. 버튼·commit 시각이나 MVCC snapshot 번호로 쓰지 않음 |
| ownerScope, includePersonal, settingRevision | F, F, R | 당시 O 여부, 권한 적용 뒤 실제 개인 포함 여부, 적용한 S 판 0..2147483647. 일반이면 포함 false, O이고 가상 판 0이면 true. S 부재는 5-25의 무이력 확인 후에만 0 |
| filterProjectId, filterClientId | ID?, ID? | 당시 명시한 프로젝트·고객 필터. 각각 (id,W) 부모 참조. 둘이면 같은 고객 필수 |
| rowCount, hasAny | L64, F | 정렬 후 데이터 행 수 0 이상, S와 필터 전 허용 X 존재. 양수이면 true |
| witnessId, witnessProjectId, witnessPersonal | ID?, ID?, F? | 0건이면서 hasAny=true일 때만 존재 판단에 사용한 최소 한 행의 X, 옛 P(없으면 NULL), 개인 여부. 그때 X와 개인 표지는 필수, 나머지 경우 셋 모두 NULL. X·P는 각각 (id,W) FK |
| setHash | H | 첫 조회의 조건 결합·헤더 속성·순서 있는 D 전집합의 무결성 검산값 |
| byteLength, contentHash | L64?, H? | ready 성공에서만 BOM·마지막 줄 포함 UTF-8 바이트 수와 내용 검산값 필수, 나머지는 둘 다 NULL. 49 이상 |

**ExpenseExportRow D**는 준비 당시 한 비용에서 공개할 다섯 셀과 열람 범위의 근거를 고정한다.

| 열 | 타입 | 의미·수명과 제약 |
| --- | --- | --- |
| exportId, workspaceId, position | ID, ID, L64 | 부모 준비본과 같은 공간, 0부터 연속한 데이터 위치. PK(exportId,position), (exportId,W) → E(id,W) |
| expenseId, revision | ID, R | 해당 X의 ID와 당시 판 0..2147483647. (expenseId,W) → X(id,W), UNIQUE(exportId,expenseId) |
| projectId, personal | ID?, F | 당시 P 또는 연결 없음, 당시 개인 여부. (projectId,W) → Project(id,W), 고객은 P의 고정 고객으로 판정 |
| name, day | 문, DateTime @db.Date/date | 당시 허용 비용명과 거래 달력일. X의 길이·날짜 범위와 반입 이름 예외 적용 |
| categoryName | 문 | 그때의 실제 분류명 또는 미분류 빈 문자열. 분류명 1..200 UTF-16, 연결 손상을 공란으로 처리 금지 |
| amountMinor, currency | L64, LedgerCurrency | 해당 통화의 1/100 단위 1..99999999999와 USD·EUR·GBP. 혼합 합계 없음 |

1. 당시 입력 전부는 K.bindingHash에 결합한다. FE가 고정한 sourceConditions에서 재시도한다. DB에 검색어나 조건 JSON을 별도로 복제하지 않는다. 재인가에 필요한 필터 P/C만 별도 저장한다. G는 공간 공용·불변 사전이므로 현 N과 W 검증으로 보호한다. hasReceipt는 허용 X의 활성 증빙 유무 조건으로만 쓴다. 이름·분류명은 당시 문자열 그대로 보관하고 메모·파일·고객명·원천은 D에 없다. D의 위치는 0 이상이다. E.formatVersion=1, rowCount>0이면 count(*)=rowCount, min(position)=0, max(position)=rowCount−1과 PK를 같이 검사한다. 0은 D 부재를 직접 확인한다. NULL 허용 조합과 해시 길이는 각 분기를 IS TRUE로 닫는다. 증거의 옛 P가 NULL인 상태와 증거 부재는 witnessId로 구분한다. 검색어 등 원 조건은 지문만으로 복원할 수 없다. 조건과 행의 일치는 유효 입력으로 다시 산출한 지문과 제한 함수에 실제 전달할 동일 정규 인자를 T1에서 묶어 보장한다. 이후에는 당시 집합의 불변성을 검증한다. 10에서 과거 조건을 재실행했다고 주장하지 않는다.
2. 0건 원인은 rowCount>0이면 null, 0이고 hasAny=false이면 all, 0이고 true이면 filters다. 마지막 경우 접근 가능한 X 중 UUID 바이트순 첫 행을 증거로 잡는다. 이 행을 더는 볼 수 없으면 다른 증거를 골라 원 응답을 만들지 않는다. 접근 불가 행만 있는 허용 사용자에게는 존재 자체가 보이지 않는다.
3. E는 CSV_EXPORT의 BOUND와 함께 삽입하고 D를 모두 확정한다. 준비 실패 후에도 이때의 자료만 사용한다. BOUND→APPLIED에서만 두 결과 열을 함께 채우며 다른 UPDATE 금지. D UPDATE와 개별 삭제 금지. 폐기 시 5절의 한 T로만 D→E를 지운다. K의 성공·마감 표지와 독립 대사 근거는 남는다. E가 살아 있을 때 D의 수·최솟값·최댓값·유일성·당시 판 ≤ 현재 판을 검사한다. D 개인이면 E의 두 표시 flag 모두 true다. witness는 S 적용 전이므로 개인이면 ownerScope만 필수다.
4. 준비 시 직렬화기를 고정하고 규격을 바꿔도 종전 E의 비교기와 출력기를 재생 기한까지 유지한다. CSV는 [출력 규칙](../API-SPEC/LEDGER_API.md#csv-render)을 적용한 헤더와 position 순 행의 바이트열 하나다. E에 원본 전체와 CSV를 이중 보관하지 않는다. 준비본 손상·규격 소실 시 최신값을 대입하지 않는다.

<a id="csv-import-db"></a>
## 3. 반입 결과와 원천

**ExpenseImport U**는 한 번 성공한 비용 반입의 최초 대상 집합을 식별한다.

| 열 | 타입 | 의미·수명과 제약 |
| --- | --- | --- |
| id, workspaceId | ID, ID | 반입 PK와 소유 공간. UNIQUE(id,workspaceId). 목 receipt.id와 importSource.requestId를 운영에서 이 ID로 통일 |
| membershipId, intentHash | ID, H | 제출 소속과 원 키 지문. 적용한 K 하나만 허용 |
| fileId | ID | 브라우저의 선택 버전 UUID. 파일 원본·의도·추적 ID와 독립, 중복 허용 |
| rowCount, firstOrdinal | R, L64 | 성공 데이터 수 1..1000과 같은 W에 예약한 첫 추가 순번 1 이상. firstOrdinal ≤ bigint 최대−(rowCount−1) |
| sourceHash | H | 원래 행 순서·물리 줄과 생성 ID·순번의 검산값. 이름이나 현재 금액에서 다시 만들지 않음 |

**ExpenseImportRow L**은 한 논리 데이터 레코드와 처음 생성한 비용의 영구 식별 관계를 보존한다.

| 열 | 타입 | 의미·수명과 제약 |
| --- | --- | --- |
| importId, workspaceId | ID, ID | 소유 반입과 동일 공간. (importId,W) → U(id,W) |
| recordNumber, line | R, R | 헤더를 1로 센 순번 2..1001, 시작 물리 줄 2 이상. PK(importId,recordNumber), line≥recordNumber, line≤2097153 |
| expenseId | ID | 생성한 X. (expenseId,W) → X(id,W). 전역 UNIQUE(expenseId), 같은 W의 다른 반입에도 중복 사용 금지 |

- U 1건 ↔ L 정확히 n개, 순번 2..n+1, 시작 줄 엄격 증가. recordId는 `record:`와 recordNumber 십진의 결합이다. L→X는 1:1, X→L은 IMPORT이면 정확히 하나, MANUAL이면 0개다. X.ordinal=firstOrdinal+**(recordNumber−2)**, X 생성 M/A·시각은 K의 주체·appliedAt과 일치한다. BOUND·CLOSED에 U/L 금지, 성공한 APPLIED·RETIRED에는 계속 필수다. U/L 일반 UPDATE/DELETE 금지.
- 반입 판 0의 실제 값은 6절에서 검사한다. 05 성공 Tgt와 L은 배타적이다. 이후 06·08은 수동과 동일하게 r>0마다 성공 Tgt 하나와 변경 이력을 요구하고 원천을 변경하지 않는다. 과거 반입 결과를 현재 이름·액수로 덮거나 현재 판을 0으로 돌리지 않는다. 12는 현재 X 전부를 승인한 후 조회한다. 08은 대입 결과 count면 충분했지만 11은 생성한 각 비용으로 이동해야 하므로 원 순서 ID가 필요하다.
- **이름 예외**. expense-csv.test 15~19의 여러 줄 이름은 정상이다. [비용 4절](EXPENSE.md)의 05·07 단일행 제약을 반입에 일괄 적용하면 유효 행이 사라진다. 11의 X.name은 CSV 파싱·trim 후 UTF-16 1..200, 내부 LF 및 파서가 허용한 Unicode scalar 보존, C0 중 LF 외·DEL·U+FFFD 금지. CR은 파서가 LF로 바꾼다. 06은 이러한 IMPORT 이름과 **원문이 정확히 같을 때만** 단일행 이외 값을 유지할 수 있다. 바꾼 이름은 06 단일행 규칙을 통과해야 한다. DB는 origin별 허용 집합과 OLD→NEW를 함께 검사한다. 입력란 DOM에서 다시 읽어 개행을 잃지 않는다. 최초 생성 시 11 허용 집합을, 이후 X와 D의 저장 범위는 [비용 4절](EXPENSE.md)의 최종 허용 집합을 적용한다. D에 origin을 복제하지 않는다. 당시 실제 X와의 전열 대사로 출처를 확인하고 10에서는 현재 이름과 일치를 요구하지 않는다.

<a id="csv-command"></a>
## 4. LedgerCommand K의 두 작업 추가

K의 W/M 공용 키, A, 상태와 기한은 [장부 4~5절](LEDGER.md), [5-26의 28조합](EXPENSE.md#expense-matrix)을 유지한다. LedgerOperation에 CSV_EXPORT(내보내기 준비), CSV_IMPORT(반입 확정)를 추가한다. K 자체에 새 결과 열은 없다. v3 두 분기는 expectedRevision·includePersonal·targetId·resultId·expenseCount·categoryResultId가 **모두 NULL**이고 Tgt가 없어야 한다. 버전/작업별 OR에 아래 8조합을 합쳐 전역 상태·시각·주체 CHECK와 함께 적용한다. 구 분기 1·2에 E/U 금지, 새 분기끼리도 상대 부모 금지. K PK 하나와 부모별 UNIQUE, 지연 교차 검사로 보장한다.

| operation / bindingVersion | BOUND | APPLIED | CLOSED | RETIRED |
| --- | --- | --- | --- | --- |
| CSV_EXPORT / 3 | E와 D 전체, 두 결과 열 NULL | E와 D 전체, 두 열 필수 | E와 D 유지, 두 열 NULL, 열람 불가 | E/D 없음. 원 성공 여부와 파기 증거만 |
| CSV_IMPORT / 3 | U/L 없음 | U와 L 전체, 실제 X·이력 | U/L 없음 | 성공이면 U/L·원천·X 유지, 미적용이면 U/L 없음 |

- K.workspaceId/membershipId/actorId와 intentHash, operation, bindingVersion, 양수 keyVersion, boundAt/executeUntil/replayUntil은 불변·필수다. [공용 지문](LEDGER.md)의 원 키 UUID v4 16바이트와 ASCII LEDGER-INTENT 뒤 00 한 바이트 구분, HMAC-SHA-256 용도 분리·비교 키 교체·상수시간 비교를 쓴다. 실행은 [LEDGER-EXEC,3,W,M,A,intentHashHex,userId,소속판,sessionId,loginVersion], 입력은 [LEDGER-BIND,3,W,M,A,intentHashHex,operation,입력배열]이다. 태그도 문자열이다. 토큰·쿠키·키 원문은 저장하지 않는다.
- 09 입력 배열은 [from,to,currency,status,categoryId 배열,clientId,projectId,hasReceipt,amountMinMinor,amountMaxMinor,search,sort,order] 순이다. 미지정 null, 미지정 분류 [], 선택 순서 유지, 금액은 정규 십진 정수 문자열, false/0 보존, 검색은 규격상 trim한 문자 원형, 명시 sort의 생략 방향은 asc다. S·페이지·선택은 입력이 아니다. 11은 [fileId,fileName,text,Name,Amount,Date,Billable,Currency]이며 마지막 다섯은 선택 위치 문자열 또는 허용한 null이다. 파싱 전 수신 text의 BOM·CR/LF·따옴표·공백·금액 표기까지 그대로 비교한다. HTTP JSON escape 차이는 해제하고 비교한다.
- v3 직렬화는 공백 없는 UTF-8 JSON 배열, 정규 소문자 UUID/hex, 정수 십진·소문자 boolean/null, 따옴표·역슬래시·CR/LF는 각각 `\"`, `\\`, `\r`, `\n`, 다른 허용 scalar 그대로, 추가 NFC·재정렬 없음. 날짜는 YYYY-MM-DD, 시각은 UTC 밀리초 ISO, L64는 십진 문자열이다. 비교 규격/키를 임의 최신값으로 바꾸지 않는다.
- D 전집합 검산은 SHA-256에 태그 CSV-SET-1과 각 배열의 길이(UTF-8 바이트 수, unsigned 8바이트 big-endian)·바이트를 순서대로 넣는다. 처음은 [W,E.id,K.intentHashHex,K.bindingHashHex,capturedAt,formatVersion,ownerScope,includePersonal,settingRevision,filterProjectId,filterClientId,rowCount,hasAny,witnessId,witnessProjectId,witnessPersonal], 이어 [position,expenseId,revision,projectId,personal,name,day,categoryName,amountMinor문자열,currency]다. 내용은 완성 바이트열 SHA-256, U는 같은 길이 규칙의 CSV-SOURCE-1과 [W,U.id,K.intentHashHex,fileId,rowCount,firstOrdinal], [recordNumber,line,expenseId,ordinal] 순으로 검산한다. 원본과 다른 쓰기 권한의 필수 이력에도 W/K, E 또는 U ID, 수·검산값, 주체·전이·시각을 남긴다. E의 ID·건수와 헤더 전체를 포함하는 setHash는 접수 이력, ready의 길이와 contentHash는 적용 이력에도 대조한다. K의 입력·실행 지문은 application이 원 규격·서버 키로 생성하고 상수시간 비교한다. DB는 승인된 지문과 상태·실제 행·이력의 일치를 보호한다. 비교 비밀키·반입 파일명·입력 CSV·검색 원문은 보관하지 않는다. D의 허용 셀과 E의 증거·조건 ID는 준비본에만 두며 이력에 사본을 남기지 않는다. U 검산은 K.bindingHash 소거 뒤에도 가능하다. 검산값은 제약과 실제 집합 비교를 보조한다. 같은 권한으로 모든 사본을 바꾼 경우까지 검출하지 못한다.

<a id="csv-transition"></a>
## 5. 접수, 재시도와 보존

| 이전 → 다음 | 실행자·조건과 쓰는 값 | 실패 시 남는 사실 |
| --- | --- | --- |
| 부재 → BOUND | 현재 자격의 새 유효 제출 T1. K·두 지문·접수 이력, 09는 당시 E/D까지 공동 삽입. boundAt < executeUntil < replayUntil | rollback이면 결합도 없음. 클라이언트의 클릭 순서가 서버 접수 순서는 아니다 |
| BOUND → APPLIED | 같은 주체·입력·실행 세대의 POST T2, boundAt≤appliedAt<executeUntil. 09는 E 두 결과 열, 11은 U/L·X. K.appliedAt, 업무·보안 이력 공동 확정 | 전부 rollback하고 기존 BOUND만 유지. 응답 손실은 결과 확인 |
| BOUND → CLOSED | 마감자가 동일 키 잠금 후 기한 도달 등 영구 실행 불능을 재입증. closedAt≥boundAt, 미적용 이력 | 미마감 중 기한 경과도 실행 불가. 다른 로그인에서 조회했다고 닫지 않음 |
| 두 종결 → RETIRED | 정리자, retiredAt≥replayUntil 및 해당 종결 시각 이상. 두 비교 지문만 NULL, 09 자료 파기와 이력 동시 확정 | 실패 시 종전 상태 보존, 기한 뒤 재생은 즉시 거절. 지연 마감도 먼저 종료 기록 |
| 모든 상태 → 읽기 | 현재 원 주체, 09의 원 접근 차수, 허용 대상 전체, now<replayUntil. 상태 변경 없음 | 만료·손상·권한 회수·일시 실패는 구별한다. RETIRED는 정상 파기 근거 외의 결과를 읽지 않는다 |

appliedAt·closedAt·retiredAt은 각각 성공·미적용 마감·파기 사건에서만 NULL→시각으로 변한다. 앞 둘은 BOUND에 모두 NULL, 종결 뒤 정확히 하나만 유지하고 RETIRED에서만 retiredAt이 필수다. bindingHash·executionHash는 RETIRED 외에만 둘 다 필수다. 이전 상태 복귀·키 재사용·성공의 마감 전환은 없다. 실행/조회는 잠금 후 새 DB 시각으로 검사하고 마감자와 같은 조건부 전이 한 건을 요구한다. 실제 commit/전송 시각 보장과 구분한다. 정상 RETIRED의 만료 응답은 이전 결과 열람이 아니다. 현재 권한과 원 M/A·키·작업 및 파기 기록을 확인하고 원 접근 차수·과거 값·성공 여부는 공개하지 않는다. 이행 중 비교 규격·키 소실과 의도한 파기를 구별한다.

- 09는 X를 만들지 않아 단일 T도 중복 출력은 막지만, 조회 성공 뒤 생성 실패 시 같은 조건으로 다시 읽으면 이름이나 대상이 달라진다(expense-export.test). 최초 **영속 캡처**와 ready를 나눠 앞서 확정한 E만 재시도한다. 읽었어도 T1이 실패했으면 고정 자료가 없으며 다음 성공 관찰이 최초다. 11은 실패 뒤 바뀐 매핑·파일이 같은 키를 차지하지 않도록 검증 뒤 결합하고 전 행 쓰기를 분리한다. 파일을 보관하지 않으므로 11 재개에는 동일 원 입력을 다시 받아야 한다.
- 독립 CSV 원장이나 E/U 자체의 키로는 다른 장부 operation과의 중복·최초 실패·조회 분기 보호가 별도로 필요하다. K의 전이·기한과 최소 결과만 공유하고 기존 Tgt에 반입을 복제하지 않는다. 10·12는 읽기다. 외부 전달·outbox·실행자 큐 없음. 5-24처럼 미확정 제출을 다른 입력으로 갈아끼우지 않는다. 선택 버전은 편집 권한이 아니다. [입력 고정과 결과 확인](../API-SPEC/LEDGER_API.md#csv-result)으로 복구하고 다중 세대, replaceIntent, 서버 편집 문맥은 두지 않는다.
- Q-005에서 접수·재생·보안 이력·파기와 백업 잔존의 기한 및 보존 의무를 결정한다. E/D는 재생 종료 뒤 공동 삭제한다. 법적 보존 등 삭제가 막히면 열람을 막은 채 종결 상태에서 제한 보존하고 해제 뒤 정리한다. K의 성공/거절 표지, U/L과 X의 원천은 일반 정리에서 지우지 않는다. 장기 삭제·익명화는 동일인·성공 유일성·재접수 차단 증거를 대체하고 FK와 백업을 함께 이행할 수 있을 때까지 차단한다. 회원 회수는 물리 삭제가 아니다. 기존 사용자/공간 CASCADE가 M/A·K·X에 닿기 전에 RESTRICT 충돌을 확인한다. 파기 전후 접근은 동일하게 막는다.

<a id="csv-tx"></a>
## 6. 실제 저장과 잠금

1. Bookkeeping use case가 TransactionManager를 소유한다. 한 T 안의 권한·읽기·비용 기록·이력 port는 같은 TransactionContext를 끝까지 전파한다. 인증 및 소속, ProjectBoard/P·참여와 고객은 각 소유 모듈의 공개 접근 port로 계획·보호한 W/M/A/J, 허용 ID·판 집합을 받는다. 증빙 조건은 Assets가 같은 문맥에서 제공한 유일 ACTIVE 검증 결과와 X.hasReceipt의 일치를 쓴다. 명시 P/C가 없더라도 후보에 기여한 관계를 검사한다. 다른 모듈 repository, HTTP 재호출, 쓰기 중 기본 Prisma client fallback 금지다.
2. **순서**. 무잠금 사전 읽기로 K 종류·부모·X 집합과 P/C를 계획한다. 각 쓰기와 최종 읽기는 READ COMMITTED(RC)로 분리한다. [5-26 순서](EXPENSE.md#expense-tx)대로 [LEDGER-KEY,W,M,intentHashHex]는 결합·확정·정리는 배타, 조회는 공유다. 09 T1에만 [LEDGER-SETTING,W] 공유(02는 배타), 11 T2에만 [EXPENSE-ORDER,W] 배타(05와 동일)를 추가한다. 태그 포함 정규 문자열 JSON 배열의 UTF-8 SHA-256 선두 8바이트를 signed big-endian int64로 해석, **실제 값** 중복 제거·정렬 후 강한 모드로 pg_advisory_xact_lock 또는 공유형을 쓴다. 충돌은 대기만 유발한다. 추가 namespace·CATEGORY-ORDER·파일 의도 키 없음. 사전에는 K가 없었지만 잠금 뒤 생겼거나 다른 operation이면 해당 종류의 기존 K·결과 접근 계획부터 다시 세운다. 새 요청의 필터·선택지가 원 준비본 검사를 대신하지 않는다. 결과만 읽는 09 재생과 11 재생에는 SETTING·ORDER가 필요 없다.
3. User·자격 → W → M/A → 필요한 ProjectBoard·P·참여 → C → 필요 시 S → X → G → 필요한 AssetObject·AssetLink → AuthDevice·AuthSession → K → E/D 또는 U/L → 필수 이력 순서다. 종류별 UUID 바이트/복합키순, 잠금이 필요한 참조·열람은 FOR SHARE, 실제 변경/파기는 처음부터 FOR UPDATE. X의 예외로 09 T1의 D·빈 결과 증거 FK 대상과 09 T2의 같은 X 집합만 FOR KEY SHARE로 선점한다. 10·12·결과 확인의 최종 RC는 X를 전부 잠그지 않고 7절의 마지막 집합 검사를 사용한다. 각 단계 대기 뒤 새 SQL로 확인한다. 계획에 없던 부모나 X가 필요하면 역순으로 추가하지 않고 rollback·재계획한다. 범위 회수자는 같은 인가 부모에 배타 잠금을 잡아야 한다. W는 공유이며 초기 부재 K/S·마지막 순번은 위 키와 UNIQUE로 보호한다. 신규 X 삽입은 참조할 부모를 먼저 확보하고 다른 T에 없는 ID를 사용한다. FK의 KEY SHARE와 지연 검사 대상까지 포함해 기존 행을 선점한다.
4. **09 T1**. RR READ ONLY는 저장할 수 없다. 별도 RR 예비 관찰은 비용 추정·잠금 계획에만 쓴다. 최종 RC에서 기존 K이면 원 명령의 입력 비교·현재 인가·기한 확인 분기로 보내며 새 E를 만들지 않는다. 새 K는 접근 부모와 S를 보호하고 계획한 키·증빙 관계까지 순서대로 선점한다. 잠금 대기를 끝낸 뒤 **별도 최상위 SQL 호출**로 내부 ReadExpenses의 01 조건을 사용해 **한 SQL 문장의 동일 snapshot**으로 허용 X, hasAny 증거, 실제 필터·정렬·순번과 셀을 구한다. S 부재는 5-25 이력과 대조한다. 표본/선택지/페이지와 합치지 않는다. 그 호출의 statement_timestamp를 capturedAt으로 기록한다. 같은 함수 안에서 잠금 대기 전에 시작한 호출의 시각을 사용하지 않는다. 허용 ID·판을 서로 다른 시점의 증빙 조회와 섞지 않도록 사전 관찰한 X·판·참조 튜플을 같은 문장에서 양방향 비교하고 달라지면 T 전체를 다시 계획한다. 증빙의 활성 변경에는 X 판 증가가 필요하다. 원천이 모두 0인 경우도 헤더 한 건을 만든다. 증빙 필터가 있으면 참과 거짓 모두 필터 적용 전 대상 전체에 Assets.AssetReferenceQuery의 같은 판 검증을 요구한다. 목록용 실제 바이트는 읽지 않는다.
5. 그 문장에서 확정 후보를 물리화한 후 K→E→D와 접수 이력을 같은 T에 넣는다. 작업별 제한 함수가 만든 내부 집합을 재사용하고 외부 입력으로 D를 받지 않는다. 실제 INSERT RETURNING과 원 집합을 모든 열·순서에 대해 양방향 EXCEPT ALL로 비교한다. 0건·중복·마지막 행 유실·동수 교체 포함. X 전량 FOR SHARE/UPDATE는 쓰지 않는다. D와 증거 FK의 KEY SHARE는 발생하며 X의 키 변경·삭제를 막는다. 기존 키를 보존한 일반 편집도 06·08이 먼저 FOR UPDATE를 요구하므로 이 짧은 저장 구간과는 대기할 수 있다. FK가 뒤늦게 X를 역순으로 잠그지 않도록 확정 후보의 X와 증거 키를 UUID순 FOR KEY SHARE로 G·파일·기기·K보다 먼저 확보한다. 사전 계획과 캡처 ID/판 불일치는 재계획한다. RC 마지막 한 문장으로 주체·판·기한과 당시/현재 가시성을 확인한다. 관찰 이후 새 X는 다음 준비에 속한다. 당시 접근 근거가 없어진 후보는 폐기하고, 증명 불가나 변경은 충돌로 재확인한다.
6. **09 T2**. 먼저 원 자격·E/D 접근을 확인하고 고정 규격으로 읽은 행을 DB 쓰기 T 밖에서 순차 직렬화해 실제 길이와 지문을 구한다. 비공개 계산 중 버퍼는 제한·폐기한다. 최종 RC는 다시 K·E와 전집합 검산, 권한·세대·기한을 확인해 E 두 열과 K 성공·이력을 함께 갱신한다. 이때 최신 금액으로 다시 생성하지 않는다. 경쟁 T2가 이미 성공했으면 현재 접근을 확인해 그 결과만 반환한다. 실패한 T2는 재시도에도 E의 원래 행을 쓴다. 직렬화 뒤 확정 구간에서만 옛 D와 증거의 X를 3항 순서로 보호하고 현재 P·개인 상태를 다시 판정한다. 모든 X 수정자는 06·08처럼 먼저 FOR UPDATE를 잡는다. [KEY SHARE와 NO KEY UPDATE의 호환성](https://www.postgresql.org/docs/17/explicit-locking.html) 때문에 FK만으로 일반 열의 변경을 막을 수 없다. 후발 변경은 이 확정을 기다린다. 선행 변경은 최신 허용 여부를 판단하되 이전 이름·금액은 유지한다. 외부 계산 담당은 인증한 Bookkeeping 서버 내부의 고정 규격 직렬화기다. 계산 결과를 W·K·E.id·formatVersion·setHash에 묶어 전달하고 T2는 같은 대상·지문과 이력, byteLength 범위, contentHash 길이, BOUND 조건부 갱신 각각 1행을 요구한다. 호출자가 보낸 문자열·길이·지문은 받지 않는다. DB의 길이 검사만으로 직렬화 구현의 정확성을 증명할 수 없어 10에서 독립 재구성한 전체와 불일치 시 노출을 막는다.
7. **11 T1**. 파일 디코딩·전체 파싱·행 검증·DTO 결합값 산출은 DB T 밖이다. 현재 O와 원 명령을 잠금 아래 재확인한다. 유효한 최초 K와 접수 이력만 확정한다. T2는 동일 검증본의 원문·매핑 지문과 실행 자격을 다시 확인한다. 선택 파일을 교체한 다른 요청의 검증 결과를 재사용하지 않는다. 시도별 같은 불변 수신본에서 입력 지문과 순서 있는 검증 행을 함께 산출한다. T1과 T2에서 입력을 다시 전송받으면 같은 규격으로 처음부터 재산출한다. DB가 HMAC에서 원문을 재구성하거나 원문과 파서 구현을 독립 검증할 수는 없다.
8. **11 T2**. 내부 `Bookkeeping.CreateExpensesFromImport`에 문맥, 원 K·W/M/A, 사전 할당한 U.id·fileId, 순서가 있는 (recordNumber,line,서버 X.id,정규 값)을 전달한다. W의 마지막 X.ordinal과 생성 이력을 비교하고 n 전체 여유를 확인한다. 빈 공간은 1부터, 기존 마지막 t면 t+1..t+n이다. 넘치면 한 건도 쓰지 않는다. 생성 시각 하나를 정해 모든 X의 최초·마지막 변경과 K.appliedAt에 쓴다. **공동 확정 순서**는 기존 K 확인 → 새 X 전체 → U → L 전체 → K 성공 한 건 → 원천별 업무 이력과 명령 보안 이력이다. X에서 L로 즉시 역 FK를 만들지 않는다. Tgt·G·S·파일·프로젝트·입금은 변경하지 않는다.
9. 한 번의 제한 함수 호출에서 중복 없는 입력 집합을 만들고 바인딩한 형식 지정 배열의 길이·NULL·상한을 먼저 검사한다. 다중 INSERT…RETURNING은 서버 X.id로 대응한다. X의 모든 초기 열과 L의 W·U·원천·X를 원래 계획과 각각 양방향 비교하고 n과 원 순서를 검증한다. 실제 반환 순서나 count만으로 매칭하지 않는다. [Prisma v6](https://www.prisma.io/docs/orm/v6/reference/prisma-client-reference)의 createMany는 수만, createManyAndReturn도 순서를 보장하지 않는다. skipDuplicates·행별 HTTP 05·행별 commit 금지. 분할이 필요해도 한 T와 전체 집합 검사는 동일하다. 요청별 별도 영속 staging·비동기 job은 현재 1000행과 동기 보정에 필요하지 않다. 입력은 원천 순서·중복 없는 UUID·필드별 동길이 일차원 배열(하한 1)을 검사한 뒤 같은 인덱스로 결합한다. 짧은 배열의 NULL 채움이나 JOIN 누락을 정상 미설정으로 허용하지 않는다. X→L 역조회도 원천마다 수행하고 전체 집합에서 05 판 0 및 06·08의 후속 판과 상호 대조한다.
10. 지연 제약을 IMMEDIATE로 강제한 뒤 별도 마지막 SQL에서 현재 User·M/A·기기/세션·실행 판·제한 시각과 실제 적용 상태를 확인한다. T2의 실행 기한은 최종 판정 시각도 미만이어야 한다. 실패·잠금 timeout·deadlock·직렬화 오류·FK/CHECK·이력 한 건 실패마다 그 T 전체 rollback. 제한 재시도는 rollback을 확인한 같은 입력/키에 한한다. 결과 불명은 01 result가 먼저다. pool 대기·lock_timeout·statement_timeout·transaction 제한을 구분하고 남은 요청 예산 안에서 잠금 < 문장 < T로 설정한다. 현행 read runner의 maxWait 5초·timeout 20초를 쓰기나 서비스 목표로 확정하지 않는다. 11은 K의 operation·주체·BOUND·두 지문·기한 조건을 충족한 UPDATE 1행과 동일한 U/L·X·필수 이력 전량을 요구한다. 적용 K가 이미 있으면 재삽입 없이 재생 분기로 보낸다.

#### 캡처를 한 관찰로 제한하는 방법

- 09 T1의 **잠금 호출**과 **캡처 호출**을 같은 RC 연결에서 분리한다. 잠금 호출의 시작 시각으로 기한을 판정하지 않는다. 캡처 호출의 첫 원천 읽기는 `INSERT INTO pg_temp.… SELECT …` 한 문장이다. 인가된 집합을 MATERIALIZED CTE로 잡고 여기서 hasAny·증거, 조건 적용 후 순서와 count, 헤더 1행과 D 후보를 만든다. 정렬 동률은 01의 ID까지 확정하고 위치는 row_number()−1이다. 임시 집합에는 구분자와 전용 타입을 사용한다. 한 CTE 이름을 다른 문장에서 다시 참조하지 않는다.
- [함수의 가시성](https://www.postgresql.org/docs/17/xfunc-volatility.html) 때문에 단일 함수 호출 안의 여러 VOLATILE 조회를 한 snapshot으로 간주하지 않는다. 원천 읽기는 그 SELECT와 같은 관찰을 사용하는 읽기 전용 STABLE 관계 함수만 조합한다. 소유 모듈이 허용한 query port와 사전 보호한 인가 판을 그 문장과 맞추지 못하면 저장을 중단한다. 이후 K·E·D 삽입은 순서대로 **같은 물리화 집합**만 사용한다. SQL 실행 순서·반환 순서에 기대지 않는다. capturedAt은 최상위 캡처 호출의 시각 표지, 기한은 대기·지연 검사 이후 DB 실제 시계로 판정한다.
- 임시 대상은 전용 함수가 매번 새로 생성하고 ON COMMIT DROP으로 정리한다. 업무 연결의 TEMP 권한은 PUBLIC 포함 회수하고 별도 최소 권한 소유자에게만 둔다. 고정 이름이 이미 있으면 실패한다. 외부가 만든 객체·IF NOT EXISTS·호출 간 재사용 금지다. 원문 파일이나 검색어를 적재하지 않는다. 준비 자료를 담는 임시 영역의 접근·디스크 잔존과 복제·백업 범위도 Q-005·026에서 검증한다. 같은 호출·연결과 권한 격리가 불가능하면 전환하지 않는다.

<a id="csv-read"></a>
## 7. 열람, 교차 경합과 보장 시점

- 10·12와 성공 결과의 보호는 **메타데이터도 동일**하다. 인증 후 K·부모 키와 열람에 필요한 최소 범위만 내부 조회한다. 09/10은 E의 ownerScope=true이면 현재 O, 아니면 승인된 재무 N 또는 O다. **준비본은 최초 접근 차수에 한정한다.** expense-import.test 62~74의 재진입 계약에 따라 09 재생·CSV_EXPORT 결과·10 모두 현재 sessionId·loginVersion·소속판까지 K.executionHash와 일치해야 한다. 식별자와 추적 ID를 서로 바꾸지 않는다. 권한 변동·정지 때 기존 실행 세대를 되살리지 않는다. 같은 M/A로 새 로그인한 경우 CSV_IMPORT 결과와 12는 현재 권한으로 읽을 수 있으나 미확정 원 명령을 실행하지 못한다. 원 M/A와 W, 당시 필터 P/C, D와 빈 결과 증거의 옛 P/개인, 각 X의 현재 P·고객·개인 전부를 재인가한다. 11/12는 원 M/A의 현재 O와 L에 속한 X 전체를 검사한다. 12는 당시 P가 모두 없으며 현재 S로 단건 ID를 숨기지 않는다. 명령을 알고 있다는 사실이 접근 근거가 되지 않는다.
- 첫 **REPEATABLE READ READ ONLY** 관찰에서 허용 여부를 먼저 판정한 뒤에만 D 셀·U 결과를 읽는다. 모든 참조와 해당 K 및 이력, 집합 지문과 수, position 또는 원천 순서의 양방향 차이를 확인한다. 원본 손상·범위 계산 실패면 전체 중단한다. 10은 원 문자열을 다시 조립해 전체 길이·지문을 검증하고 요청한 연속 부분만 보류한다. 12는 허용한 현재 이름·금액·통화·거래일과 판을 보류한다. RR 중 09/11과 동일한 최초 결과를 재구성할 때도 현재 가격을 과거 값으로 쓰지 않는다.
- 반환 전 별도 RC에서 키를 공유 보호하고 6절 순서로 인가 부모와 K·자료 수명을 보호한다. 전체 X를 잠그는 대신 **마지막 한 SQL**에서 모든 X와 P·현재 가시성, W/M/A·자격, 원천·준비본/이력·기한을 함께 검증한다. 여러 port가 내놓은 값은 잠근 부모/판과 일치해야 한다. 계획 밖 귀속이면 처음부터 재관찰한다. 10은 같은 X의 값·판 증가만으로 옛 D를 바꾸지 않는다. 12는 반환할 (X,revision,현재 귀속·개인)까지 RR과 동일해야 한다. 변동 시 읽기부터 제한 재시도, 계속 바뀌면 409 READ_CHANGED, 접근 상실은 비공개로 중단한다. 이미 종료한 RR 자료를 별도 RC 결과에 덧붙이지 않는다. RR→RC 사이 D·증거 또는 L 구성원 교체는 수가 같아도 불허다. 10의 승인 기준은 원 E의 필터와 옛 관계 전체 및 현재 대상의 열람 자격, 12는 여기에 표시용 현재 판 일치까지 필요하다. 선행 이력·해시와의 불일치는 손상으로 처리한다. 정상 동시 변경만 **1회** 새 RR부터 다시 읽는다. 원 ID를 직접 받은 10·12도 RR에서 찾은 E/U→K 경로를 RC에서 같은 키로 다시 대조한다. RC 재검사에서 이미 정상 파기됐으면 CSV_EXPORT는 404, 아직 미파기인 정상 만료는 인가 뒤 410이다. 성공 이력은 있으나 정리 근거 없이 부모가 사라졌으면 503이다.
- **보장점**은 RC의 마지막 문장이다. 그 뒤 변경·이미 노출한 바이트의 회수까지 보장하지 않는다. 부분 전송 중 권한 변동 시 다음 요청부터 차단하고 FE가 기존 표시를 걷는다. K 공유 잠금과 경쟁한 파기는 읽기 종료를 기다리며 먼저 파기되면 10은 404, 12는 인가된 원 주체에게만 410이다. 업무 commit 이후 201 본문을 보내기 전에도 같은 결과 열람 검사를 적용한다. 권한을 잃어 반환하지 못해도 commit은 유지한다.

| 먼저 실행 → 겹치는 요청 | 가능한 결과와 재확인 |
| --- | --- |
| 09 두 번, 11 두 번 | 같은 K는 원 binding 일치 때 한 번만 적용. 다른 K는 별도 준비/반입. 두 O의 반입은 W 순번만 직렬화 |
| 02와 09 | SETTING 보호 순서로 당시 S 한 판을 사용한다. 이후 02는 기존 E를 바꾸지 않는다 |
| 05·06·08·11과 09 | 캡처 문장 전 확정한 전체만 반영한다. 판·부모 사전 관찰이 달라지면 재계획. 08·11의 일부만 포함하는 관찰 없음. 이름·금액·거래일·분류·증빙만 바뀌어도 D 그대로 |
| 10과 개인 전환·프로젝트 이동/회수 | 마지막 접근 시 옛 P 또는 현재 P가 불허이거나 현재 개인을 볼 수 없으면 전부 거절. 개인→사업 뒤에도 당시 개인 자격 검사. witness도 동일 |
| 05와 11, 11과 11 | 같은 W의 EXPENSE-ORDER로 연속 범위를 나눈다. 순번 고갈·한 FK 오류는 해당 명령 전체 0건. 다른 W·기존 X 편집은 이 순번을 기다리지 않음 |
| 소속 회수와 11, 12와 06·08 | 회수가 선행하면 실행/공개 금지, 11이 선행하면 생성분은 유지. 12는 전후 판을 섞지 않고 새 관찰에서 전부 조회. 장부는 반입 전/후 한 집합을 관찰 |
| 기한·마감과 늦은 실행, 내용/결과와 파기 | K 직렬화 후 새 SQL에서 상태·시각 재검사. 마감 후 T2는 0건, 성공 후 마감은 불가. 실행 지문과 E/D를 지운 CSV_EXPORT는 원 키·ID 모두 404, CSV_IMPORT의 정상 종료는 원 W/M/A·현재 O와 남은 원천 전부 확인 후 410. 대기 중 기한 도달도 결과 공개 불가 |

<a id="csv-integrity"></a>
## 8. DB 강제 범위와 전환

1. [DB04](COMMON.md)대로 비로그인 소유자, 업무·읽기·마감·파기·이행 role 분리. 실제 앱·배치에서 원본/이력/순번 테이블 직접 DML·TRUNCATE·직접 민감 SELECT, 소유자 전환·BYPASSRLS·trigger 비활성 권한을 회수한다. PUBLIC 기본 EXECUTE와 불필요한 상속도 회수한다. 승인한 목적별 제한 함수만 GRANT EXECUTE, SECURITY DEFINER 소유자는 최소 권한, 신뢰 schema 한정 search_path에 pg_temp 마지막, 객체 완전 수식·고정 SQL·바인딩을 쓴다. 호출자 임시 테이블·가변 session flag·임의 scope 목록을 신뢰하지 않는다. 앱에서 인증하고 공개 port로 잠근 부모와 실제 M/A·W·대상 관계를 함수에서도 대조한다. 함수가 bearer의 진위를 자체 증명하지는 않는다. 행 잠금을 실행하는 제한 함수의 소유 role에만 해당 SELECT와 잠금에 필요한 최소 열 UPDATE 권한을 준다. 업무 호출 계정은 그 권한을 상속하지 않으며 모듈마다 공개 port의 전용 함수로만 잠근다.
2. 제한 함수는 서버 검증본·명령 지문·실제 INSERT/UPDATE 집합·전이와 필수 이력을 같은 호출과 T로 강제한다. BEFORE로 불변 열·전이·허용 주체를 검사한다. DEFERRABLE INITIALLY DEFERRED constraint trigger는 K/E/D/U/L/X/Tgt 및 이력의 영향 키를 양방향으로 재검사한다. 삭제는 OLD 키로 폐기 근거까지 확인한다. 부모별 K/E/U 확정 시 전집합 검사는 한 번, 각 자식은 색인으로 부모·상대 ID·허용 전이·동일 T의 필수 기록을 확인한다. 독립 자식 쓰기는 role·제한 함수에서 차단한다. 지연 시점 최종값만으로 같은 T의 실제 변경이나 요청 원문은 증명할 수 없다. 키·행·이력 일부만 없거나 같은 수의 다른 ID로 바뀌어도 성공으로 복구하지 않는다. D 대량 삽입·삭제 때 자식 trigger마다 전집합을 읽지 않는다. 같은 T의 K 전이와 부모 작업이 반드시 있으므로 그 식별 단위에서 1회 전수 대사하고 개별 이벤트는 연관 키·전이만 확인한다. 삭제 후 FK 대상이 사라진 D는 OLD와 해당 E·K의 정리 증거로 검사한다.
3. E/U PK·(id,W)와 K당 UNIQUE는 ID/원 키 양방향 탐색, D와 L의 부모 선두 PK는 순서·폐기, D 보조 UNIQUE는 중복 X와 L의 UNIQUE는 단건 편집의 원천 판정에 쓴다. D(expenseId,workspaceId)는 역참조·정리 대사, K의 기존 상태/기한 색인은 만료 후보 탐색에 쓴다. P/C·M/A 물리 삭제 전 영향 검색은 유지 기간과 실제 계획에 따라 추가 색인을 판단한다. D마다 기본 3개, L마다 2개 키 쓰기와 WAL이 생긴다. CSV 본문·셀 검색·파일명·매핑 색인은 없다.
4. 실제 BE는 PostgreSQL datasource, 개발 compose postgres:17-alpine, BE/pnpm-lock.yaml Prisma/client 6.19.3이다. 운영 버전·권한 증거는 별도다. 과거 ImportTemplate·ImportUserLog/Row·ImportJob/Row/Error·ImportUploadedFile은 20260910020000에 제거했다. 범용 Object·Record·View와 다른 첨부 기능에는 이 원천/접근 계약이 없다. 기존 PrismaTransactionManager의 context와 읽기 전용 runner를 활용하되 격리·timeout·누락 context 거절·제한 함수 호출은 구현 시 검증한다.
5. enum 추가를 먼저 commit 가능한 migration으로 분리한다. 구 reader/writer·마감·복원 도구의 새 operation 접근을 막고 1·2 호환 reader → E/D/U/L과 확장 CHECK·권한·최종 검사 → 36조합 및 반대 조합 검증 → 신규 FE/BE와 쓰기 전환 순이다. 기존 K와 X를 재분류하지 않는다. 반입 근거 없는 과거 자료·고아·중복·원천/순번 역행은 격리한다. 자료 전환 전후 동시 구 쓰기와 부분 반입을 막는다. 새 성공 이후 rollback은 쓰기 중지와 호환 읽기부터 한다. 표본·목 Map·기존 파일 이름을 실데이터로 이행하지 않는다.
6. 복원 중 실행·재생·정리·불완전 집계를 막는다. 동일 복구점의 K·X·Tgt·E/D·U/L·필수 이력·권한/회수·폐기를 복구점 밖의 독립 승인·파기 대사 근거와 비교한다. 전부 동시 유실은 내부 지문만으로 알 수 없다. 유실 의심 구간은 unobserved를 내지 않고 RESULT_UNKNOWN으로 차단한다. 회수·파기 선적용과 원천/순번/기한·비교 규격 복구 후에만 재개한다. 독립 근거·보호키·백업 실제 대사 없이는 제공을 승인하지 않는다.
7. 구현 시 Prisma `/// 기능 : ...`와 실제 COMMENT ON TABLE/COLUMN 및 LedgerOperation의 두 값 설명, 제약·권한을 pg_catalog로 대조한다. 일시 자료도 저장·전송·백업 보호, 로그 마스킹, 승인된 복구/정리 절차가 필요하다. [PostgreSQL 17 격리](https://www.postgresql.org/docs/17/transaction-iso.html)와 [함수 권한](https://www.postgresql.org/docs/17/sql-createfunction.html)을 기준으로 한다.

<a id="csv-cost"></a>
## 9. 처리량 가정과 후속 계측

- X 50,000·G 100·P 200, 화면 25건이면 2,000페이지다. 인가 semijoin과 필터를 먼저 적용하고 원본별 한 행, 해시 구성이면 단순 O(X+G+P), 증빙 EXISTS·문자열 부분 일치·부모별 색인 접근은 별도다. X 전체 정렬 한 번은 n log₂n≈780,482 비교다. 96바이트 키 가정 시 4.8MB, 동시 20개면 96MB, 행·메모리 관리·정렬 유출 전이다. 09는 2,000번 HTTP 목록을 읽지 않는다. 20명 전량 준비 시 D 100만 행과 약 300만 색인 삽입, 전체 읽기·재인가·검산 매 회당 후보 약 100만 개다.
- 헤더 49바이트. 이름과 분류 각 UTF-16 200이면 각 최대 UTF-8 600바이트, ASCII 따옴표 이중화도 이 범위 안이다. 접두 각 1, 날짜 10, 금액 최대 12, 통화 3, 따옴표 10, 쉼표 4, CRLF 2를 더한 보수적 행 상한 1,243바이트다. 5만 건은 62,150,049바이트 이하, 동시 20번 전체 복사 한 벌만도 약 1.243GB다. 실제 분류·이름 길이와 escape에 따라 달라진다. 10은 1,000행 단위로 최대 약 1.25MB 원 바이트와 JSON escape 비용을 분리한다. 50조각이면 첫 검사와 최종 인가 각 5만×50=250만 행/사용자, 동시 20이면 각각 5천만 행이다. 각 조각 조회마다 전체를 재직렬화해 검산하는 경우 위 상한 기준으로 20×50×62,150,049 ≈ 62.15GB를 누적 처리할 수 있다. 동시 상주 메모리나 실제 응답 크기와 구분한다. RR 관찰 동안의 연결 점유·오래된 버전 유지도 측정한다. 검증된 불변 저장 구조와 접근 변경 판으로 대체하기 전까지 생략하지 않는다. 서버는 순차 생성·검산하고 FE는 범위 표시와 재읽기로 거대 pre/문자열 합치기를 피한다. 구간은 첫 묶음도 1,243,049바이트 이하다. JSON 문자열 escape를 6배로 잡으면 최대 7,458,294바이트에 객체가 추가된다. 11 요청 한도를 10 응답 한도로 쓰지 않는다. 길이·오프셋 산술은 numeric/BigInt로 확인 후 범위 내에서만 L64에 넣는다. D의 중간 집합·지연 이벤트·정렬 spill·해시 버퍼와 FE 문자열 사본은 별도다.
- 11은 최대 2,097,152바이트를 검사한다. JSON 문자열의 최악 6배와 메타데이터를 합쳐 [전송 예산](../API-SPEC/LEDGER_API.md#csv-input)을 둔다. 20개면 원문만 40MiB, 6배면 240MiB에 파서·UTF-16·요청 객체가 추가된다. 50×1,001=50,050셀에 모두 10,000자를 넣으면 ASCII만 500,500,000바이트여서 불가능하다. 구분자 제외 전에도 10,000자 ASCII 셀은 최대 209개다. 열 수와 1,000행은 짧은 셀로 함께 가능하다. 입력은 선형 스캔, 반복 문자열 복사·Array.from 전체 복제 대신 구간 누적, 셀별 조기 중단이다. 최대 5,000개 오류에서 Billable이 있으면 최대 1,000개, 없으면 4,000개가 노출된다.
- 1,000행, 행당 25개 바인드 가정은 25,000개, 100행씩이면 2,500개다. [PostgreSQL 한계](https://www.postgresql.org/docs/17/limits.html)의 65,535와 드라이버·실제 SQL 한도는 따로 확인한다. 제한 함수의 열별 배열은 열 수만큼 바인딩한다. 1 K+1 U+1,000 X+1,000 L, 원천별 이력 최소 1,000, 접수·명령 이력과 X 색인·FK·지연 검사·순번 대기 비용이 든다. [TOAST](https://www.postgresql.org/docs/17/storage-toast.html)는 큰 가변 길이 값의 저장을 돕지만 메모리·재조립·백업을 없애지 않는다. 일괄 text/JSONB 한 필드와 1GB 필드 한계에 기대지 않는다.
- Q-026에서 동시성·사용자/공간별 공정 제한, 재시도 대기, pool·WAL·정리 묶음·스토리지·장기 보존, JSON/Prisma 변환·브라우저 접근성·피크 메모리·응답/복원 목표를 실측한다. 처리 한계 초과는 명시 오류와 동일 준비본/키 재시도, 조건 축소는 사용자가 별도 선택할 때만 허용한다. 고정 총건수 초과로 영구 차단하거나 앞 페이지만 성공으로 처리하지 않는다. 실제 허용 규모에서 동기 준비와 전체 재인가가 성립하지 않으면 제공 전 설계를 재검토한다.

## 10. 4차 재검토 · 빈 결과, 복구와 부분 읽기

1. 결과 0건도 보호한다. `(rowCount > 0 OR NOT hasAny)`이면 witness 세 열은 모두 NULL이다. 반대 경우에는 X와 개인 표지는 NOT NULL, 옛 P만 nullable이다. X가 0건일 때가 아니라 **필터 결과만 0건**일 때의 존재 증거다. 캡처 SELECT에서 X와 동일 행의 P·개인을 가져와 E에 대조한다. 증거가 개인이면 최초 O 필수, includePersonal=false도 가능하다. 증거 P와 명시 필터 P는 다를 수 있다. 세션·소속·두 P 모두와 X 현재 귀속을 검사하고 어느 하나를 잃으면 다른 증거로 교체하지 않는다. all에는 공개한 허용 거래가 없으므로 나중에 생긴 X를 증거로 추가하지 않는다.
2. 최초 자료의 판정 시각·시계 정밀도를 분리한다. capturedAt은 실제 캡처 문장의 statement_timestamp()를 UTC 밀리초로 **절삭**한 관찰 표지다. 같은 밀리초에 다른 snapshot이 있을 수 있다. 기한 검사는 대기 후 clock_timestamp() 원 정밀도와 저장된 경계를 비교한다. 직렬화·대사 지문에는 실제 저장될 밀리초를 넣는다. 캡처 후 권한·부모·설정·이력·키 최종 조건 실패 시 같은 T의 K·E·D 전부 취소한다. 권한 변경으로 열람이 막힌 이미 확정한 E는 기간에 따라 처리한다.
3. 10의 위치는 논리 **데이터** 레코드 기준이다. 전집합 검산 시 한 번에 한 행씩 정렬 순으로 처리하고 헤더와 BOM은 한 번만 입력한다. 내용의 LF나 CSV 따옴표를 경계로 분할하지 않는다. 0번 구간 이외에 헤더를 더하거나, 구간마다 한 줄을 붙이거나, 구간 검증만으로 전체 검산을 생략하지 않는다. `remaining = rowCount − position`부터 구하고 1000보다 클 때만 다음 위치를 더한다. 현재 구간은 검산과 최종 인가가 모두 끝나기 전에는 한 바이트도 내보내지 않는다. 9절의 누적 처리량을 감당하지 못하면 Q-026에서 전환을 보류한다.
4. 11은 전체 수용 전 `lastOrdinal ≤ 9223372036854775807 − n`을 먼저 검사한다. lastOrdinal이 최대−1이고 두 행이면 둘 다 거절한다. L은 첫 순번에 **0부터 센** 오프셋을 더한다. 12는 L.recordNumber 순으로 X를 대응하고 반환 비용의 최초 생성 시각·주체를 U/K와 대사하되, 이후의 변경자·현재 판·개인 전환·첨부 변경을 반입 실패로 해석하지 않는다. 11 원 결과의 ID 집합·순서도 같은 검사를 통과해야 한다. U/L과 최초 이력 간 차집합은 K의 의도한 지문 삭제 후에도 검사한다.

<a id="csv-evidence"></a>
### 6단계 2차 · 독립 검산의 물리 대응

4절의 E·U 검산 규격을 [공통 필수 이력](COMMON.md#transition-evidence)의 VERIFICATION과 대조한다. H는 DB에서 양쪽 모두 bytea 32바이트로 직접 비교한다. 직렬화 입력의 intentHashHex 등만 소문자 hex 표기다. EXPORT의 최초 캡처와 준비 완료는 다른 T다. K만 남기고 미리 검산값을 없애지 않는다. 파기 때는 E/D와 그 검산 행을 함께 제거하고 성공 여부와 최소 파기 증거만 유지한다. IMPORT는 성공 재생을 닫아도 U/L과 비용이 남으므로 원천 검산을 계속한다. 별도 파일·검색 원문·응답 캐시는 만들지 않는다.
