# D09 청구서 원본·편집·시간 사본

2026-12-27 KST · **draft · 5-17 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [HTTP 01~06](../API-SPEC/INVOICE_API.md#invoice-wire) · [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-17) · [자체 점검](../../EXECUTION_PLAN.md#stage5-17-draft-20261227) · [별도 검토](../../EXECUTION_PLAN.md#stage5-17-review-20261227)

Invoices가 아래 여섯 모델을 새로 소유한다. [공통 DB01~08](COMMON.md) 적용. 5-19와 이 파일을 공유한다. **전달·예약 취소·입금 객체와 처리 상세는 5-19 연결 확인 대기**다. [5-18 기본값·표시 원본](INVOICE_SETTINGS.md#capture)의 공급과 02 투영은 대조했다. 5-20 연결 수단, 5-25 수입, 5-29 검색·활동은 해당 단위에서 확인한다. 제품 이용료·공개 생성기는 별개다.

<a id="invoice-source"></a>
## 1. 저장 경계와 표기

| 근거와 실제 수명 | 선택 및 제외한 대안 |
| --- | --- |
| create-invoice-store의 documents, invoices, creations, edits, sequence | Invoice 한 건이 모든 화면의 동일 원본이다. 번호는 InvoiceNumberCounter, 생성·전체 저장은 InvoiceCommand. 표본 행·숫자·UUID·의도 키는 서로 대체하지 않는다. 별도 목록·잔액 캐시나 브라우저 초안 테이블 없음 |
| invoice-content, invoice-time 및 invoice-time-adapter의 attempts/issued | InvoiceItem은 순서·일반/시간 종류와 서비스 출처를 가진다. InvoiceTimeSnapshot은 문서 내 시간 중복을 직접 막고 프로젝트 원시 초를 집계한다. 최종 사본을 JSON 배열로 넣으면 이 두 제약과 원본 FK를 잃는다. InvoiceTimePreparation은 저장 전까지만 필요한 선택 결과다 |
| company.snapshotDocumentBranding, documentDefaults, InvoiceImages | 한 문서와 수명이 같은 반복 조건은 열, 같이 읽고 교체하지 않는 회사·브랜드·연락처·기본값은 판본 있는 JSON과 관계 키로 나눈다. 현행 헤더·로고와 생성 로고는 [AssetLink](ASSET.md#link)로 찾고 첨부 순서만 문서가 갖는다. 독립 CRUD나 복제 바이트 없음 |

물리 이름은 표의 Prisma 모델·필드와 같고 PostgreSQL에서 대소문자를 인용한다. 열별 한글 설명은 묶은 열에도 순서대로 적용한다. ID=String @db.Uuid/uuid, 문=String @db.Text/text, 수=Int/integer, 긴수=BigInt/bigint, 참=Boolean/boolean, 일=DateTime @db.Date/date, 시=DateTime @db.Timestamptz(3)/timestamptz(3), 값=Json @db.JsonB/jsonb, 지문=Bytes @db.ByteA/bytea 32바이트 CHECK. enum은 동명 Prisma/PostgreSQL enum이다. ?만 SQL NULL 허용(기본 NULL), 그 외 명시 기본 외에는 필수·자동값 없음. 모든 신규 업무 id는 서버 UUID v4다. 시각은 잠금 대기가 끝난 뒤 DB의 실제 UTC 시각, 입력일은 달력 그대로다. R=0..2147483647, +1 전 고갈 검사, wrap 금지. W=workspaceId, C=clientId, P=projectId, D=invoiceId, M=membershipId, A=actorId. 모든 FK는 양쪽 RESTRICT, 참조 UNIQUE는 비부분·즉시 검사한다. 단독 참조 키와 쓰기 순서는 아래와 같다.

CHECK는 nullable 분기마다 필수 열 IS NOT NULL과 금지 열 IS NULL을 먼저 쓰고 식 전체가 IS TRUE여야 한다. SQL NULL·JSON null·누락을 구별한다. JSON은 정해진 v1 닫힌 객체, 모든 키·타입·범위·배열 원소·비활성 조합을 소유 adapter가 쓰기와 읽기 양쪽에서 검증한다. SQL도 root·필수 키 존재·jsonb_typeof·판본·고정값·상호 의존을 검사하고 임의 JSON null은 막는다. PostgreSQL UTF8, 무효 UTF·고립 surrogate·NUL 거절. [문자와 계산](#invoice-money) 규격을 적용한다.

<a id="invoice-row"></a>
## 2. Invoice와 InvoiceNumberCounter

**Invoice**는 고객에게 작성한 한 청구서다. 생성자가 확정한 출처와 표시 사본, 현재 편집 값, 후속 업무와 공유할 상태를 보관한다.

| 열 | 타입·기본값 | 한글 설명·출처와 변경자 |
| --- | --- | --- |
| id, workspaceId, clientId, projectId | ID PK, ID, ID, ID | 청구서 고유 키, 작성 공간, 고객과 그 고객의 프로젝트. 03에서만 설정 |
| number | 긴수 | 공간별 양의 표시 번호. 숫자 정렬, 고정. JSON 십진 문자열 |
| createdByMembershipId, createdByActorId, createdAt | ID, ID, 시 | 작성 소속, 그 소속의 사람 행위자, 생성 시각. 인증 계정은 소속으로 대조 |
| companyId, recipientContactId | ID, ID | 생성 당시 회사와 고객 기본 담당자. 회사 담당 계정과 구별 |
| clientName, projectName | 문, 문 | T2 당시 고객 표시명과 프로젝트 제목. 검색·목록·상세·발송 인계에 공용, 원본의 검증 길이 적용 |
| parties, branding | 값, 값 | 회사 주소·발신자·수신자 사본 및 문서 브랜드 사본. 아래 v1, 로고 바이트 제외 |
| defaults | 값 | 최초 접수 T1 때 읽은 신규 청구 조건과 원본 식별·판본. 기존 문서 표시에는 현재 공간 표현을 별도 조회 |
| kind | InvoiceKind | SINGLE 단일, RECURRING 반복, SUBSCRIPTION 구독형. 03 고정 |
| repeatInterval, repeatUnit, repeatUntil | 수?, InvoiceRepeatUnit?, 일? | 반복 간격, WEEKS 주 또는 MONTHS 월, 날짜 종료일. 반복 중 NULL 종료일은 수동 종료 |
| issued, due | 일, 일 | 발행일과 지급 기한. 03 선택, 04 변경. 둘 다 필수 |
| note, taxId | 문, 문 | 고객에게 보이는 노트와 세금 ID. 최초 defaults 값, 04 trim 후 빈 문자열도 허용 |
| currency | 문 기본 USD | 미국 달러, CHECK USD. 회사·개인·서비스 통화와 별도 |
| discountBps, taxBps | 수 기본 0, 수 | 할인율과 세율. 1=0.01%p, 각각 0..10000. 03은 할인 0, 세율은 복사한 값 또는 0 |
| subtotalMinor, discountMinor, taxMinor, totalMinor | 긴수 각각 기본 0 | 항목별 합, 할인, 할인 후 세금, 총액(cent). 04 서버 계산, 03 빈 문서는 모두 0 |
| hideLogo, attachmentOrder | 참 기본 false, String[] @db.Uuid / uuid[] 기본 빈 배열 | 로고 숨김, 왼쪽부터 표시할 다중 첨부 슬롯 ID들. 소유 D의 링크와 같은 T에서 일치 검사 |
| status, paidMinor | InvoiceStatus 기본 DRAFTED, 긴수 기본 0 | 작성 DRAFTED·예약 SCHEDULED·보냄 SENT·전액 입금 PAID 및 누적 수납 cent. 03 초기화 이후 5-19만 변경 |
| revision, updatedAt, updatedByActorId | 수 기본 0, 시, ID | 전체 문서 판본, 마지막 확정 시각·행위자. 최초는 생성과 같음. 04는 현재 A. 향후 무인 처리 주체 표기는 5-19 재확인 |

- W → Workspace.id. (P,C,W) → [Project](PROJECT.md)(id,clientId,workspaceId), (C,W) → Client(id,workspaceId), (recipientContactId,C,W) → [ClientContact](CLIENT.md)(id,clientId,workspaceId), (companyId,W) → [WorkspaceCompany](COMPANY.md#company)(id,workspaceId). 하나의 부모마다 문서 0..N. 작성 M과 각 A는 (id,W)로 [WorkspaceMember와 Actor](WORKSPACE_TEAM.md#access)에 연결한다. 복합 FK만으로 그 M의 유일한 사람 A를 증명할 수 없어 소속·계정·type과 기본 연락처 관계를 생성 시에도 잠가 대조한다. 원본 변경으로 FK나 사본을 바꾸지 않는다.
- UNIQUE(W,number), UNIQUE(id,P,W). 전자는 번호 중복과 번호 정렬, 후자는 자식·명령 귀속용. 목록 (W,issued DESC,id DESC), 고객 (W,C,number), 프로젝트 (W,P,number)는 연결 탭·집계와 필터에 쓴다. 문서 전체 JSON을 읽지 않고 필요한 열만 조회한다. 추가 due·검색어·상태 인덱스는 현재 FE 정렬과 소량 집합에 이점이 불명확해 보류한다. 추가 복합 인덱스의 공간과 쓰기 비용·FK 삭제 검사는 Q-026에서 측정한다.
- CHECK는 number>0, revision≥0, updatedAt≥createdAt, issued·due·있는 repeatUntil 모두 1900-01-01..9998-12-31, due≥issued. SINGLE은 세 반복 열 모두 NULL, 나머지는 interval 1..99와 unit 필수, 종료일 NULL 또는 ≥issued. 종료일과 due 사이에 제약을 더하지 않는다. 발행일만 바꿔도 고정된 종료일을 재검사한다.
- 각 금액은 0..99999999999, discountMinor≤subtotalMinor, 할인·세금·총액 식과 paidMinor≤totalMinor를 CHECK. PAID면 paidMinor=totalMinor>0, 그 외는 paidMinor=0 또는 0<paidMinor<totalMinor. SCHEDULED는 paidMinor=0. 0원은 자동 PAID가 아니다. 구독형 수동 입금은 거절한다. 전이와 전달/입금 원장 일치는 [상태표](../API-SPEC/INVOICE_API.md#invoice-status)와 후속 5-19에서 교차 검사한다.
- **고정 JSON**. parties={v:1,companyName,country,address,senderName,senderEmail,recipientName,recipientEmail}. address만 null 또는 {line1,line2,city,postal,region} 문자열 5개(각 0..240, 선행 0 보존). 회사명·국가는 회사 규격, 발신자는 [개인](USER_SETTINGS.md)의 문서용 이름(이름·성 결합, 미이행이면 근거 있는 계정 이름, 최대 241)과 해당 작성 계정의 허용된 이메일, 수신자는 당시 기본 담당자 이름 1..200·이메일 1..254. 로그인 자격이나 개인 표시용 이메일을 클라이언트에서 받지 않는다. branding={v:1,settingsRevision:R,brandingRevision:R,brandFormat:1,brandHeader:none/abstract/plant,hasLogo:참}. [고정 포맷 1](COMPANY.md#snapshot)의 값은 변경 금지, 이후 다른 포맷은 별도 판독기. companyId는 부모 열이다. 선행 마이그레이션과 T2에서 표시 이름 출처·전달 가능한 계정 주소·고객 기본 담당자·브랜드 값을 검사한다. 원문 없는 대체 발신자는 생성하지 않는다. 승인된 실제 발송 주소 여부는 후행 확인이다.
- defaults 및 아래 명령의 capturedDefaults는 같은 {v:1,sourceId:ID,sourceRevision:R,clientPaysFees:참,lateFeeBps:수 또는 null,taxBps:수 또는 null,dueDays:수,taxId:문,note:문}. 비율 0..10000, 빈 비율 null, 빈 기한 30, 명시 0 보존, 0..3650일. 원본의 trim 후 100·5000 한도를 확인한다. W에 귀속된 실제 원본 식별자가 필요하다. 판본별 설정 행의 영구 존재나 새 열 FK를 가정하지 않는다. [5-18 초기화](INVOICE_SETTINGS.md#initialization)가 실제 원본 id를 먼저 공급한다. [T1](INVOICE_SETTINGS.md#capture)은 dueDays만 공란을 30으로 해석하고 확인한 dueDate를 바꾸지 않는다. 사본을 최신값으로 갱신하는 경로 없음. invoice-values의 원본 비율·일수는 trim 뒤 숫자열의 의미를 읽는다. 앞자리 0까지 포함한 편집용 정수부 9자리 제한을 먼저 적용하지 않는다. 유효한 기본값을 bps·일수로 정규화한 후 03이 세율·주소 표시를 만들며, 원본 없는 sourceId·부분 이행값이나 note/taxId·율·불리언 누락에서는 생성하지 않는다. 생성 시 D.taxBps=coalesce(defaults.taxBps,0), D.note/taxId는 defaults와 일치해야 하고 04부터 편집값만 독립적이다. 실제 dueDate는 생성창에서 확인한 명시값이므로 최초 사본의 일수를 발행일에 더한 날짜와 달라도 무결성 위반이 아니다. 04도 이 일수로 날짜를 재산출하지 않는다.
- **InvoiceNumberCounter**는 W당 0..1개의 마지막 할당값이다. workspaceId ID PK → Workspace.id, lastNumber 긴수 필수·초기화는 아래 정책(0..9223372036854775807). 번호를 보려는 조회에서는 증가하지 않는다. 목 invoiceSeed의 1001~1003과 전체 store의 1003+sequence는 표본이다. live 신규 공간의 최초 표시 번호는 1001을 기술 후보로 두고 직전값 1000을 초기화한다. **시작 번호와 기존 계보 확인은 Q-013 계약 확정 전제**다. 공용 sequence는 공간별 시작·복원 기준을 분리할 수 없고 COUNT+1은 동시 최초 할당을 보장하지 않는다. 번호 연속성·법적 의미를 약속하지 않는다.
- 03 T2에서 신규·이행 검증된 공간만 W 키 INSERT ... ON CONFLICT(workspaceId) DO NOTHING RETURNING workspaceId 후 새 문장 SELECT FOR UPDATE. RETURNING으로 자신이 처음 넣은 경우에만 새 문장에서 기존 문서 유무를 확인한다. 이미 문서가 있거나 이행/복원 확인이 안 되면 중단한다. 충돌 대기 후 기존 행을 획득한 정상 동시 최초 생성은 이 오류와 구분한다. 잠근 lastNumber와 UNIQUE의 W별 최고 번호를 대조해 역행·재사용을 막고 상한 미만 조건 UPDATE ... RETURNING으로 1 증가시킨다. 같은 W의 발급만 직렬화한다. 뒤의 문서·참조·이력·명령 실패 시 번호도 rollback. 동일 의도는 결과를 먼저 읽는다. 이미 소비된 번호·기존 공백을 메우지 않는다. 복구 시 외부에 알려진 최고 번호까지 확인하지 못하면 신규 발급을 닫는다. [READ COMMITTED의 충돌 가시성](https://www.postgresql.org/docs/current/transaction-iso.html)상 첫 INSERT의 RETURNING이 비어도 기존 행이 없다는 뜻은 아니다. W1의 a가 선점하고 b가 기다리면 a 확정 뒤 b는 새 문장에서 1001을 보고 1002, a 전체 취소면 b가 최초 삽입자가 되어 1001을 얻는다(시작 후보 적용 시). W2는 별개다. 잠근 행 유실·최고값 미달·고갈은 자동 보정하지 않는다. 복원 때 문서·외부 공지·이전 카운터의 상한과 파기된 번호까지 확인한 뒤 승인된 마지막 값 이상에서만 재개한다.

<a id="invoice-items"></a>
## 3. InvoiceItem과 InvoiceTimeSnapshot

**InvoiceItem**은 문서에서 순서를 가진 한 항목이다. 문서당 0..100개. 임시 선택키는 생성 요청의 행 구분용이며 DB 기본 키로 승격하지 않는다.

| 열 | 타입·기본값 | 한글 설명·출처와 조건 |
| --- | --- | --- |
| id, invoiceId, projectId, workspaceId | ID PK, ID, ID, ID | 영속 항목 ID, 부모 문서·프로젝트·공간. (D,P,W) → Invoice(id,P,W) |
| position, kind | 수, InvoiceItemKind | 1부터 표시 순서, GENERAL 수기/서비스 사본 또는 TIME 시간 묶음 |
| name, description | 문, 문 | 04의 항목명과 설명. 두 종류 모두 사용자 편집 가능 |
| unit | InvoiceUnit | FIXED 일괄, HOUR 시간, DAY 일, ITEM 개당. 시간은 HOUR만 |
| quantityUnits, priceMinor | 긴수?, 긴수 | 일반 수량×10000, 일반 단가 또는 시간의 단일 시급(cent). 시간 수량은 아래 초에서 표시할 때만 계산 |
| amountMinor | 긴수 | 일반은 반올림한 항목액, 시간은 자식 금액의 합. cent |
| serviceId, serviceRevision, serviceCurrency | ID?, 수?, 문? | 독립 복사 당시 서비스 ID·판본·USD. 현재 서비스로의 FK·선택 receipt 저장 없음 |

- UNIQUE(id,D,P,W), UNIQUE(D,position) **DEFERRABLE INITIALLY IMMEDIATE**. 뒤 키를 FK 대상으로 사용하지 않는다. 04가 잠근 D에서 해당 순서 제약만 DEFERRED로 설정하고 최종 1..N을 부여한 뒤 IMMEDIATE로 되검사한다. CHECK 1..100 유지. 100개가 모두 찬 교환도 범위 밖 임시 위치가 필요 없다. ORM upsert의 충돌 대상으로 지연 제약을 지정하지 않는다. PostgreSQL 전용 migration·명시 SQL과 연결별 제약 적용 확인 필요. [지연 검사](https://www.postgresql.org/docs/current/sql-set-constraints.html)는 트랜잭션 연결에서 스키마로 한정한 고유 제약 이름만 지정한다. IMMEDIATE 전환 자체가 실패하면 전체 취소한다. Prisma의 일반 복합 UNIQUE로 중복 생성하지 않고 SQL 정의와 introspection 차이를 점검한다.
- CHECK 금액 각각 0..99999999999. GENERAL은 quantityUnits NOT NULL 0..9999999999999, 4절 산식 일치. service 세 열은 전부 NULL 또는 모두 필수에 R·USD. TIME은 수량과 출처 세 열 모두 NULL, 단위 HOUR, 시급 0..999999999. 종류·부모 변경 금지. 한 문서의 기존 행 교체는 같은 ID, 제거한 ID는 재사용 금지. 원본 서비스 변경·삭제가 사본에 전파되지 않는다. 유지 행의 기존 서비스 세 열은 원본 재참조 없이 유지하고, 교체는 Services가 검증한 새 세 열로 함께 변경한다. 신규 행 ID는 제출 키·clientItemKey·임시 그룹 ID를 복사하지 않는다.

**InvoiceTimeSnapshot**은 04에서 확정한 시간 기록 한 건의 사본이다. TIME 항목 하나에 1..N, GENERAL에는 0, 한 원본에서 여러 청구로 0..N. 보관된 Task에 대한 새 열람권이 생기지 않는다.

| 열 | 타입 | 한글 설명·출처와 조건 |
| --- | --- | --- |
| workspaceId, projectId, invoiceId, itemId | 각각 ID | 불변 W·P·D와 해당 시간 항목. (itemId,D,P,W) → InvoiceItem(id,D,P,W) |
| timeEntryId, position | ID, 수 | [원본](TIME.md#time-entry) ID와 그룹 내 1부터의 선택 순서(1..2147483647 CHECK). (timeEntryId,P,W) → TimeEntry(id,P,W) |
| day, seconds | 일, 긴수 | 원본 업무일(청구 범위까지만), 원시 1..9007199254740991초 |
| rateMinor, amountMinor | 수, 긴수 | USD 시급 0..999999999, 원래 기록의 반올림 cent 0..99999999999 |
| memberId, taskId, taskName, note | ID, ID?, 문?, 문? | 당시 수행 M, 작업 ID와 당시 제목, 표시 허용된 메모 사본. 입력자 A와 구분. 미지정 작업은 ID·이름 모두 NULL, 표시 금지 이름/메모 NULL과 허용 빈 메모를 구분 |

- PK(D,timeEntryId)로 **이 문서 안에서만** 중복 차단. UNIQUE(itemId,position), INDEX(timeEntryId,P,W)로 정렬·원본 보존 확인. memberId와 W는 소속, taskId·P·W는 Task(id,projectId,workspaceId) FK, 선택 참조는 MATCH SIMPLE이다. taskId NULL이면 taskName NULL, 있는 이름은 Task 원본 상한, note는 최대 4000 UTF-16. rateMissing·금액 NULL 금지, 날짜와 금액·초 범위 및 원본의 div(seconds::numeric × rateMinor + 1800,3600) 식 CHECK. 회수된 수행 소속·비활성 작업도 참조 보존. 고객은 문서와 P에서 유일하여 중복 저장하지 않는다. day 1900-01-01..9998-12-31, 원본 ID와 업무일·수행 소속·작업 ID·초·시급·금액은 발급 시 일치가 필수다. 현재 소속/작업 상태로 과거 표시 허용값을 채우지 않는다.
- 부모 잠금 아래 서버가 모든 시간 항목의 자식 수·연속 순서·통화·동일 요율·원본 ID·복사값, 항목 금액·문서 합계·파일 대응을 마지막에 다시 읽어 검사한다. 교차 행 조건을 CHECK 서브쿼리로 표현하지 않는다. 모든 내용 writer는 같은 조정자를 거쳐야 하며 직접 DML을 제한한다. 독립 전달본은 현재 항목/사본 FK에 매달지 않는다. 편집에서 뺀 사본은 현행 구성에서만 분리한다. 과거 전달·보호할 변경 증거는 별도 수명이다. Q-005에 따른 보존 근거 없이 이력을 영구 삭제하지 않는다. 한 문서의 시간 시급당 한 그룹과 1..N도 마지막에 검사한다. [복합 FK 전제](https://www.postgresql.org/docs/current/ddl-constraints.html)에 따라 모든 대상 키를 실제 순서와 함께 migration에서 검증한다. 첨부·시간·항목 제거는 현행에서 자식부터 DELETE하며 보존 대상 증거는 먼저 고정한다. 표본·보존 예외가 있으면 해당 이행분은 쓰기 개방 전 격리한다.

<a id="invoice-money"></a>
## 4. 계산·날짜·문자의 단일 기준

- [실제 계산](../../../../FE/user-web/src/features/invoices/model/invoice-content.ts)과 [입력](../../../../FE/user-web/src/features/invoices/model/invoice-document.ts). 일반 수량·단가, 현재 세율·할인율은 **trim 없이** ASCII 정수부 1..9자리와 선택 소수점 뒤 1..4/2/2/2자리의 문자열 전체 일치다. 공란·부호·지수·쉼표·끝점·개행·초과 자릿수 거절. 선행 0도 자리 수에 포함하고 0을 허용한다. 우측 0 채움으로 1만분 수량·cent·bps로 즉시 정확히 변환한다. 상세 재편집은 정수부 선행 0 제거, 수량은 불필요한 후행 0 제거, 가격과 비율은 소수 2자리로 반환한다. 숫자 입력 중에는 원문을 바꾸지 않는다. 전송 원문과 저장값의 표현 차이는 의도 비교와 구분한다.
- 일반 행은 H(quantityUnits×priceMinor), H(x)=정수 몫 (x+5000)/10000. 시간 행은 원본별 amountMinor의 **합**. 각 행 한도 확인 → 소계 S=Σ행 → 할인 L=H(S×discountBps) → 과세 기준 B=S−L → 세금 T=H(B×taxBps) → 총액 B+T. 각 중간 금액까지 0..99999999999, 비율 0..10000. 숨은 반올림·수수료·연체율·자동 환전 없음. 실제 세무 적합성은 Q-013. 1개 금액·요율·수량 스케일의 정수는 JS 안전 범위지만 최대 곱 9999999999999×99999999999=999999999989900000000001은 bigint를 넘는다. 첫 피연산자부터 서버 BigInt, SQL numeric으로 승격한 뒤 div와 sum, 범위 확인 후 bigint. Prisma BigInt는 명시 mapper로 안전 범위 안 단건 정수만 JSON number, 번호·누적 합은 십진 문자열. IEEE 나눗셈으로 큰 합의 cent를 잃지 않게 100의 몫과 두 자리 나머지를 현지화한다. 단일 합계 상한을 70371건 더한 7037099999929629cent는 안전 정수여도 /100 뒤 소수 둘째 자리가 .29에서 .30으로 보일 수 있다. 각 소계·할인·세금·잔액을 cent로 비교하고 마지막에만 분리 표시한다.
- 예시 0×최대=0, 0.0001×0.01=0cent, 0.5×0.01 두 행=각 1cent(합쳐 반올림하면 1cent로 오산). 1.25×19.99=2498.75cent→2499, 시간 7초·3600초×2000cent/h=4+2000→2004. S=4503, 할인 10%=450, B=4053, 세금 7.25%=294, 총 4347. 할인 100%면 B=T=총액=0. 1×999999999.99는 한도, 단가에 0.01 추가는 문법 오류. 같은 최대 행에 1cent 추가는 소계 초과(100% 할인도 거절), 수량 2는 행 초과, 500000000.00에 세금 100%는 총액 100000000000으로 거절.
- [시간 표시](../../../../FE/user-web/src/features/invoices/model/invoice-time.ts)는 정수 초를 모두 더한 뒤에만 시간으로 나눈다. 일반 수량 문법을 적용하지 않는다. 안전한 초 합은 청구 항목에서 현재 ECMAScript (seconds/3600).toFixed(3)와 같은 문자열로 표시한다. 프로젝트 문서 탭은 [project-timesheets.tsx](<../../../../FE/user-web/src/features/invoices/components/project-timesheets.tsx>)의 [formatters.ts](<../../../../FE/user-web/src/lib/i18n/formatters.ts>)처럼 Intl.NumberFormat으로 seconds/3600의 소수 자릿수를 최소·최대 2로 지정한다. 둘 다 **표시 전용**이다. 54초는 항목 0.015, 프로젝트 0.02다. 프로젝트에서 toFixed(2)를 쓰면 0.01이 되어 기존 표시와 달라진다. 예 3607초=1.002, 1초×1800cent/h는 0.000 표시라도 1cent, 두 건이면 2cent다. 27초=0.0075h의 이진 표시 0.007과 십진 반올림 0.008의 차이도 회귀 대상이다. 합이 9007199254740991초를 넘으면 Number로 변환하지 않는다. 이 범위에서만 02·06 시간 표시 수량은 null, 함께 보내는 원시 초 합(06은 entries의 BigInt 합)으로 정확한 초를 표시한다. 프로젝트 탭 역시 초로 표시한다. Q-026에서 극단 자료의 화면 호환을 확인한다. 수량 문자열에서 시간·금액을 역산하지 않는다. 35999999초×999999999의 시간 원본 9999999712222cent는 단독으로 청구 한도 초과다. 최대 초와 시급의 조합은 시간 원본 금액 한도도 넘을 수 있다. 예컨대 9007199254740991초·3600cent/h면 원본 상한과 같고 청구 한도 초과다. 같은 초에 명시 0이면 청구 0으로 가능하다. 따라서 두 원본의 초 합도 numeric/BigInt로 처리한다. 9007199254740991초×999999999cent/h의 산술 결과 2501999790481608818128cent는 원본 저장부터 거절한다. 3607초는 프로젝트 탭 1.00, 27초는 0.01이다.
- [invoiceDay](../../../../FE/user-web/src/features/invoices/model/invoice-document.ts)의 날짜는 YYYY-MM-DD 전체 일치·연월일 왕복. 2024-02-29 허용, 1900-02-29·4월31일·9999 거절. 동일 발행·기한·종료일 가능, 월말을 넘는 기본 기한 덧셈도 달력 일수로 하고 9998 초과는 명시 재입력한다. 자정은 신규 기본 발행일·잔액 구분을 서버 UTC 오늘로 한 번 관찰하는 FE 호환 후보이다. 창에서 이미 선택한 날짜를 바꾸지 않는다. 프로필 표시 시간대·브라우저 DST로 date를 다시 자르지 않는다. 실제 영업일/예약 존은 Q-002·015 후속, 현지 시각을 받을 때 같은 행의 IANA timeZone을 재확인한다.
- 이름은 원문 1..200·trim 후 비공백, 설명·note·taxId는 각각 원문 0..5000·5000·100. ECMAScript trim 후 저장, 내부 공백·개행·결합문자 보존. 한 줄 이름·세금 ID에 대한 브라우저 입력과 목의 trim 검사는 다르다. live는 한 줄 입력의 CR/LF를 거절하고 textarea는 FE 전송 원문 기준이다. 같은 문자가 포함된 서비스 원문이나 기본값은 조용히 지우지 않고 편집·교정 또는 이행 판정 후에만 저장한다. DB도 저장 문자열 trim 일치와 상한을 강제한다. 단순 btrim·char_length는 JS와 달라 명시적 ECMAScript 공백 목록과 UTF-16 길이(보충 평면은 2) 불변 SQL 함수 또는 동등 제약이 필요하다. 입력 전 상한은 DTO에서 별도 확인한다. 공백 목록은 U+0009~000D, 0020, 00A0, 1680, 2000~200A, 2028~2029, 202F, 205F, 3000, FEFF다. NFC 변환이나 제어문자 일괄 제거는 하지 않는다. 허용 텍스트는 HTML·메일 헤더·로그에 그대로 보간하지 않는다.

<a id="invoice-prep"></a>
## 5. InvoiceTimePreparation

**편집 중 선택한 한 묶음의 검증 결과**다. 06의 재시도·재편집과 04 확정 검사에서 필요한 독립 수명이다. [시간 인계](TIME.md#time-ports)와 invoice-time-store의 G59는 원본을 바꿔 읽어도 이미 발급한 선택을 유지한다. 최종 저장 때 ID만 다시 읽으면 이전 사본과 달라질 수 있다. 서비스는 단가까지 고칠 수 있으나 여기서는 원시 초·가격·메모와 항목별 묶음 자체가 고정된다. 서명만으로는 응답을 잃은 최초 준비의 재생과 같은 키의 다른 선택 거절을 동시에 보장할 수 없다. 선택 때마다 영구 항목과 FK를 만들지 않고 서버에 기한부 묶음 한 행을 둔다.

| 열 | 타입·기본값 | 한글 설명과 검증 |
| --- | --- | --- |
| id, workspaceId, membershipId, actorId, invoiceId, projectId | ID PK와 ID 다섯 개 | 준비 ID와 원 작성 공간·요청 소속·사람·청구·프로젝트. 원 문서 작성자와 구분 |
| revision, intentHash | 수, 지문 | 기대 문서 R과 준비 제출 식별값. UNIQUE(W,M,D,intentHash), 문서마다 별도인 목 attempts 범위 |
| bindingVersion, keyVersion, bindingHash, executionHash | 수?, 수?, 지문?, 지문? | 선택 규격·키 판본·요청 비교·실행 문맥. 아래 유효 구간 필수 |
| groups | 값? | 검증한 시간 묶음 전체. 유효 구간 필수. 사용자 입력 제목·서비스·파일은 저장하지 않음 |
| createdAt, expiresAt, retiredAt | 시, 시, 시? | 준비 확정 시각, 사용 종료(미포함), 임시 값 파기 시각 |

- (M,W)·(A,W)는 소속·Actor, (D,P,W)는 Invoice의 비부분 키를 참조한다. 문서당 준비 0..N. 유효 행의 groups와 귀속·문서 R·의도·기한은 불변이며 만료 뒤 단방향 파기만 허용한다. CHECK R, createdAt<expiresAt. retiredAt NULL이면 두 양의 버전·두 지문·groups 모두 필수, 아니면 retiredAt≥expiresAt이고 이 다섯 열 모두 NULL. 유효성은 현재 시각으로 별도 판정한다. INDEX(expiresAt,id) WHERE retiredAt IS NULL. 파기 후 남은 키·범위의 보존은 Q-005와 아래 재사용 차단 조건을 따른다. 준비 행은 ACTIVE에 해당하는 기한 안의 행, 기한은 지났으나 정리 전인 행, 파기 표식의 세 경우로 판정하며 별도 enum이나 사용 횟수가 없다. 실행 지문은 최초 준비 키·발급 당시 세대에 결합하고 과거 발급 행은 기한 전에도 새 소속으로 넘기지 않는다.
- groups v1은 {v:1,items:[{itemId:ID,entries:[{id:ID,day,seconds,rateMinor,amountMinor,memberId,taskId,taskName,note}]}]}이다. itemId는 서버 발급 임시 그룹 ID, id는 원본 시간 ID. W·P는 행, C는 문서로 고정한다. 나머지는 3절의 범위와 nullable을 적용한다. 숫자는 안전한 JSON 정수만. 1..100개 그룹, 각 1개 이상, 그룹 키·시간 ID·그룹 요율 중복 금지. 입력 배열 순서대로 첫 요율 등장 순, 같은 요율은 첫 선택 순서다. 임시 JSON 내부는 FK를 주장하지 않는다. 06과 04에서 원본 관계·수행자·금액·출처·권한을 집합 검사한다. 저장한 사본으로부터 재선택한 값도 독립 복사해 이전 준비가 먼저 만료돼도 새 묶음은 해석된다. 검증기는 JSON 객체의 중복 키를 jsonb 변환 전에 거절한다. 그룹 내부 기록 수·전체 ID 수·지문 정규화·DB 단일 값·응답의 크기를 발급 전에 모두 검사한다. N개 원본과 K개 활성 선택은 최악 O(N×K) 저장 비용이 든다. 임의의 업무 건수 상한을 두지 않고 Q-026에서 실제 허용 payload·동시 준비·정리 한도를 확인하기 전 제공을 보류한다. 초과는 잘라 저장하지 않는다.
- 원본 시간은 append 전용이다. 신규 선택은 현재 편입 가능 여부를 확인한다. previous의 시간은 이 문서·R에서 검증한 사본 우선이다. 04에서 어떤 준비라도 원본 영속 ID·귀속과 시간 읽기 자격을 다시 확인한다. 발급한 값을 현재 금액으로 덮지 않는다. 06에서 선택 자격을 확인한 사본은 04 때 05 후보 목록을 다시 만들지 않는다. 원본 ID별 직접 귀속·보존 및 현재 접근 검사를 한다. 화면 후보에서 사라진 것과 실제 원본 소실·귀속 위반을 구분한다. live에는 확정 시간의 요율·청구 구분을 수정하는 경로가 없다. 추후 자격 변경 경로가 생기면 신규분 재검사와 발급분 효력을 먼저 결정한다. 이행으로 값이 어긋나면 불일치 원인을 대사하고 신규 확정 보류. 동일 문서 기존 사본을 그대로 유지하는 일반 저장은 신규 선택 자격을 요구하지 않는다.
- 부재 → 06 유효한 O+J가 검증 → 단일 짧은 T에서 후보·그룹·지문을 함께 INSERT해 준비 완료. 최초 확정 전 실패는 발급 없음, 같은 키로 다시 확인한다. 목 failWrite가 결과 노출 직전 실패해 attempts를 남기는 동작은 **준비 행 commit 후 전송 실패**로 대응한다. 같은 키와 같은 문서·선택은 현재 같은 실행 문맥·R·편집권·사용기한에서만 같은 준비/그룹 ID와 값을 반환한다. 다른 문서에서는 별도 준비 키 범위이며 결과를 옮길 수 없다. 같은 키로 선택 변경 시 409. 이전 준비를 참조한 재시도는 이미 발급한 현재 결과를 먼저 찾는다. 06 recover는 같은 의도 잠금의 공유 모드 아래 기존 행만 읽는다. 원 결합 재계산이나 previous 재소모가 없다. 파기·마감도 준비 키 잠금 뒤 행을 다시 확인한다. 새 발급과 기존 결과 모두 권한·D의 편집 상태·실행 문맥·기한을 반환 직전에 검사한다.
- 사용 중 → 재편집·취소는 원 행 불변. 04 성공·타 편집·전달로 R이 달라지거나 접근 종료 시 사용 불가. 단건 소모나 연쇄 취소 없음. 만료 → 업무 참조 없이 내부 정리가 행 잠금 후 시각을 확인해 한 번 파기. 다시 살리지 않는다. 04와 동시에는 잠금 순서와 최종 시각 검사 적용. 기한과 키 버전 유지·일괄 정리 비용은 Q-005·026 확정 전제다.

<a id="invoice-command"></a>
## 6. InvoiceCommand

**03·04의 의도 결합과 최초 저장 결과**다. ProposalCommand는 제안 문서 귀속·전달·규칙을 전제한다. 공통 정규화·기한·잠금 구현 원칙을 재사용하고 업무 FK와 기본값을 분리한다. 06은 문서에 효과가 없고 준비 자체가 재시도 결과다.

| 열 | 타입·기본값 | 한글 설명·제약 |
| --- | --- | --- |
| workspaceId, membershipId, actorId, intentHash | ID, ID, ID, 지문 | 원 공간·소속·사람·제출 키 지문. PK(W,M,intentHash), 생성/편집 공용 |
| operation, state | InvoiceOperation, InvoiceCommandState | CREATE 초안 생성, EDIT 전체 저장과 아래 단계 |
| bindingVersion, keyVersion, bindingHash, executionHash | 수?, 수?, 지문?, 지문? | 입력 규격·서버 키 묶음 번호, 불변 입력·최초 실행 문맥 검증 |
| clientId, projectId, invoiceId, expectedRevision | ID?, ID?, ID?, 수? | 원 고객·프로젝트, 대상 또는 신규 결과 D, 편집 시작 R |
| capturedDefaults | 값? | 미완료 생성의 기본값 사본. 적용 시 문서로 복사, 미적용 종료도 원장에서 제거 |
| resultRevision, superseded | 수?, 참 기본 false | 최초 확정 R, 새 의도로 대체되어 종료됐는지. 번호는 불변 D로 복구 |
| createdAt, executeBefore, replayUntil | 시 각각 | 결합, 실행 마감, 결과 확인 마감. 엄격한 오름차순, 경계 시각 제외 |
| endedAt, retiredAt | 시?, 시? | 확정/미적용 종결, 결과 파기 판정 시각 |

(M,W)·(A,W)·(P,C,W) FK는 2절과 동일, (D,P,W) → Invoice(id,P,W). 선택 FK MATCH SIMPLE의 검사 생략을 아래 **조합별 CHECK**로 제한한다. 기대값·결과는 있는 경우 R이다. 기한 순 부분 INDEX(executeBefore,W,M,intentHash) WHERE state=BOUND, (replayUntil,W,M,intentHash) WHERE state IN (APPLIED,CLOSED). UNIQUE(D,resultRevision) WHERE state=APPLIED로 실저장 판본당 한 결과만 허용한다. 원장 파기 후에도 본문의 CAS와 거절 표식을 유지한다. EDIT의 C는 D가 속한 P의 유일한 C다. 다른 C와 같은 P를 조합하지 못하도록 Project 세 열의 비부분 UNIQUE와 두 복합 FK를 모두 사용한다.

| 상태와 허용 전이 | 필수·금지 열 및 불변식 | 실패 시 남는 값 |
| --- | --- | --- |
| 부재 → BOUND 결합 | C·P, 두 양의 버전·bindingHash·executionHash 필수. CREATE는 capturedDefaults 필수, D·기대 R 없음. EDIT는 D·기대 R 필수, defaults 없음. 종결·파기 시각과 결과 없음 | T1 rollback이면 부재, commit이면 실행 대기 |
| BOUND → APPLIED 적용 | D·resultRevision 필수. CREATE는 R0, EDIT는 기대 R+1(넓은 정수로 비교). endedAt≥createdAt 및 <executeBefore. C·P·버전·결합 지문·기대값 규칙 유지 | T2 실패면 원 BOUND, 성공 후 응답 유실도 확정 결과 유지 |
| BOUND → CLOSED 미적용 종료 | 마감·불가역 충돌·명시 대체. C·P·버전·결합 지문과 초기 D/기대값 조합 유지, endedAt≥createdAt. 결과 없음. 대체만 superseded=true | 늦은 T2 거절. 교체 자체가 실패하면 두 행 모두 전 상태 |
| APPLIED 또는 CLOSED → RETIRED 결과 파기 | endedAt 유지, retiredAt≥replayUntil 및 ≥endedAt. 원 W·M·A·의도 지문·operation·기한만 종결 시각들과 유지. 다른 nullable 열 모두 NULL | 이후 거절 전용, 원문 재실행·재사용 없음 |

BOUND 외 executionHash·capturedDefaults NULL, CLOSED 외 superseded=false, RETIRED 외 retiredAt NULL. DB 전이 검사로 최초 상태와 허용 화살표·불변 키·기한·대상·결합 잠금, CREATE 적용에서만 D 채움, 종결 후 결과 변경 금지. SELECT 시각 조건을 CHECK의 현재 시각에 의존하지 않는다. APPLIED는 입력 원문·첨부명·본문·세금 ID·receipt를 보관하지 않는다. 상태 분기는 INSERT·UPDATE 시 operation과 함께 검사한다. BOUND·CLOSED의 CREATE는 D·expectedRevision이 모두 NULL이라도 C/P/W가 필수다. 모든 EDIT 비파기 행은 D와 expectedRevision이 non-null이다. APPLIED에서만 결과 R을 허용하고 나머지 상태는 명시 NULL이다. CLOSED의 미대체 종료·APPLIED·BOUND·RETIRED는 false로 고정한다.

**규격 1**. [선행 계약](CONTRACT.md#contract-command)처럼 purpose별 키 분리. intentHash는 ASCII INVOICE-INTENT(06은 INVOICE-PREP), 0 바이트, 키 UUID 네트워크순 16바이트의 SHA-256. bindingHash는 별도 키의 HMAC-SHA256으로 ["INVOICE-INPUT","1",W,M,op,D 또는 null,기대 R 또는 null,이전 intentHash 또는 null,입력]을, executionHash는 다른 키로 ["INVOICE-EXEC","1",W,M,op,intentHash,User.id,A,최초 M 판본,sessionId,loginVersion]을 검증한다. op는 CREATE/EDIT/PREPARE. UTF-8 공백 없는 JSON 배열, JSON.stringify 이스케이프, ID·지문은 소문자 표준 UUID·hex, 정수는 선행 0 없는 십진 문자열, bool/null 그대로. refresh 회전·추적 ID 제외. CREATE의 지문 입력 D는 결과가 생겨도 null이다. EDIT와 PREPARE는 최초 요청 D와 기대 R을 사용한다. APPLIED의 비교에는 새 실행 지문이나 결과 판본을 끼워 넣지 않는다.

- CREATE 입력은 [clientId,projectId,kind,issueDate,dueDate,반복 또는 null], 반복은 [count,unit,end,endDate 또는 null]. 기본값은 서버가 결합 때 별도 보관한다.
- EDIT는 [issued,due,note,taxId,내용 또는 null]. 내용은 [항목 배열,discount,tax,headerAssetId,logoAssetId,hideLogo,attachmentIds,removedItemIds,removedAttachmentIds]. 각 항목 [id 또는 null,clientItemKey 또는 null,name,description,quantity 또는 null,price 또는 null,unit 또는 null,서비스 또는 null,시간 출처 또는 null]. 서비스는 [id,revision,currency], 시간은 ["saved",savedItemId] 또는 ["prepared",preparationId,itemId]. 선택 receipt는 비밀 증명으로 지문에서도 제외하고 **새 실행**에서 검증한다. 문자열은 전송 원문, 배열 순서 유지. 기존 출처 확인과 입력 비교는 다른 책임이다. 제거 집합은 UUID 오름차순의 중복 없는 두 배열이다. content 생략과 명시한 빈 배열은 서로 다른 결합이다. 이번 미배포 규격에서 확정하며 다른 결합 형식이 이미 기록됐으면 같은 버전으로 재해석하지 않는다.
- PREPARE는 [from,to,첫 등장 순 중복 제거한 ids,위 시간 출처 배열]. 교체 키 없음. 발급 시점 규격·키로 재검사하며 과거 parser·검증키는 처리·재생 구간까지 유지한다. 구 형식이나 키 유실 시 필요한 검증은 503, 새 등록으로 해석 금지. 입력 검증이 필요 없는 확정/종료 조회는 현재 자격과 결과 무결성만으로 가능하다. 이전 키 차단 표식까지 지우면 UUID만으로 재사용을 막을 수 없다. 동등한 거부 수단·개인정보 최소 보존 근거 없이 제거하지 않는다. recover는 신규 PREPARE 입력이 아니므로 지문 생성 경로에 넣지 않는다. 일반 06은 최초 결합의 기대 R·기간·순서·previous가 같아야 최초 결과를 재생한다. recover는 발급 당시 keyVersion의 실행 지문과 M·A·D·R·현재 접근을 다시 검사한다. 구 검증기 유실을 미관찰로 바꾸지 않는다.


<a id="invoice-atomic"></a>
## 7. 확정 순서와 장애 시 남는 값

1. **공통 순서**. Invoices application이 각 T마다 TransactionManager의 한 TransactionContext를 모든 협력 port에 넘긴다. Prisma client는 infrastructure 안에서만 해석한다. context 누락·일반 client 대체·중첩 독립 commit 금지. 보통 조회는 읽기 전용 REPEATABLE READ에서 W.accessRevision·M 판본·허용 P 집합과 모든 투영을 고정하고 별도 짧은 READ COMMITTED에서 아래 순서로 접근 원본·관계·기기·세션을 공유 잠가 마지막 새 문장으로 재확인한다. 변경·권한 거절이면 낡은 응답을 버린다. 05와 편집용 투영은 D의 상태·R도 재검사한다. 일반 목록은 조회 시점값이고 이후 변경까지 막지 않는다. result는 처음부터 READ COMMITTED 한 T다. 최종 인가는 접근 세대·현재 소속 판본과 관계 집합의 동일성 및 시각상 유효성을 새 문장으로 비교한다. D의 세부나 표시가 변한 경우 낡은 파일·메모 노출을 막기 위해 02 전부에서 D와 표시 판본도 비교한다. 일치하지 않으면 읽기를 처음부터 제한 재시도하고 계속 변하면 409 STATE_CONFLICT다. 권한 소실은 즉시 차단한다. 02는 D14의 id와 R을 함께 대조하고 detail에는 layout, preview에는 [화면에서 쓰는 추가 필드](../API-SPEC/INVOICE_API.md#api-invoice-02)만 투영한다. 07 단일 원본·키별 확인은 [별도 읽기 순서](INVOICE_SETTINGS.md#atomic)를 따른다.
2. **잠금**. 쓰기·내부 마감·파기는 READ COMMITTED, 명령별 transaction advisory 배타 잠금(result 공유)을 매 T마다 다시 얻는다. 의도 잠금이 유지되는 동안에만 먼저 읽은 결합을 사용하고, 마지막 명령 행 잠금 뒤 행 상태와 결합을 새 문장으로 대조한다. 6절 방식으로 ["INVOICE-LOCK",W,M,intentHash], 준비는 ["INVOICE-PREP-LOCK",W,M,D,intentHash]의 SHA-256 앞 8바이트 signed big-endian, 교체는 중복 제거 후 숫자 오름차순. 충돌 대기 뒤 새 SQL로 전체 키를 대조한다. UUID 단독 부재 검사나 없는 행 FOR UPDATE에 의존하지 않는다.
3. **행 순서**. 잠금 대상만 미리 읽고 User·자격·필요한 표시 원본 → W(접근 변경자는 배타) → M·사람 A → P·참여 관계 → 회사 → C·기본 담당자 → 신규 기본값(T1) → 현재 표현(02 최종 확인 등) → 번호 행(T2) → D → 항목·사본 → 준비 → 참조 Task → 필요한 시간 원본 → AssetObject → AssetLink → 기기·세션 → 명령 행·필수 이력. 같은 종류는 PK 순, 이전·새 대상의 합집합을 정렬하고 처음부터 읽기는 FOR SHARE, 변경·소모는 FOR UPDATE. 없는 참여·설정은 공유 잠금만으로 보호할 수 없다. 참여 변경은 W 배타, [5-18](INVOICE_SETTINGS.md#atomic)은 새 W의 생성 T 또는 기존 W 배타 이행에서만 최초 공급한다. 04는 이 두 설정을 잠그지 않는다. 03이 W 공유에서 잠금을 승격하거나 즉석 생성하지 않는다. 후보가 달라져 앞 잠금이 필요하면 T를 버리고 재계획한다. 서비스 선택 시에만 D·기존 행 공유 뒤 Service 공유, 04는 증표만 검사한다. 마지막 세션·현재 접근·기한은 대기 후 새 문장으로 확인한다. FK가 잡을 부모도 이 순서로 선점한다. 교착·잠금 시간 초과는 T 전체 rollback 후 같은 키로 제한 재시도한다. 04는 사전 조회에서 사본·준비에 들어 있는 수행 M도 소속 순서에 포함하고 Task는 원본 시간보다 앞에서 참조 보존만 확인한다. 과거 수행자와 작업의 현재 가입·활성 조건을 추가하지 않는다. 회원 수가 늘어도 업무 권한 판정은 현재 요청자 기준이다. 참조 추가·유지 변경·종료 대상 AssetObject는 5-5대로 처음부터 배타다. 06은 원 제출 키를 기준으로 준비 advisory 잠금을 얻고 previous와 발급 행이 함께 필요하면 PK 순으로 잡는다. 대기 중 바뀐 앞쪽 집합은 전체 재시작한다.
4. **T1**. 현재 W·M·A·O·J 및 대상, 요청 구조를 검증한다. 기존 결합은 원 대상 현재 권한 → 기한·규격·입력 일치 → 결과 우선이다. APPLIED면 이후 발송·수납·원본 변경·서비스 종료·파일 소모·준비 만료와 상관없이 최초 결과만 준다. CLOSED 재실행 금지, BOUND는 실행 문맥이 같아야 한다. 새 의도는 03에서 해당 W의 기본값을 한 번 읽고 발행일·기한은 확인한 입력을 유지한다. 04는 편집 가능 D·기대 판본을 확인한다. BOUND만 독립 commit한다. 단일 T만으로는 실패 뒤 같은 생성 의도의 기본값이나 변경 전 입력 결합을 보장할 수 없다. T1 자체가 실패해 행이 없으면 아직 원본을 고정하지 못했음을 구분한다. 04 T1은 D 공유, 실제 편집 T2는 처음부터 배타다. 발급·업무 효과를 일으키지 않는 원 결과 확인은 D와 결과 참조를 공유 잠그고 후행 R 일치나 최초 실행 자료를 요구하지 않는다. 입력 형식 판독은 현재 신규 DTO 검증에 앞서 키로 찾은 결합 판본에 맞춘다.
5. **입력 수정**. 확인된 BOUND에서 사용자가 제출 내용을 고치면 03·04만 새 키와 replaceIntent로 기존 BOUND→CLOSED(superseded=true)와 새 BOUND를 같은 T1에서 확정한다. 신규 키가 이미 있으면 그 결합과 이전 지문을 먼저 검사한다. 이전 명령은 같은 W/M/A·동작, 원 버전·원 키로 복원한 실행 지문 일치·기한 내여야 한다. 03은 두 C/P 모두 접근 검증 후 새 기본값, 04는 같은 D·기대 R에서만 수정한다. 새 입력의 구조·현재 실행 전제 실패는 이전 결합을 닫지 않는다. 이전 키 부재·동일 키·다른 대상·종료는 거절한다. a→b와 a→c는 처음 한 건만, b→a는 이미 결합한 a 재사용 불가. a의 T2가 먼저 적용되면 교체 거절, 교체가 먼저면 늦은 a는 닫혀 있다. b 응답 소실은 b와 같은 결합으로 확인하고, b 실패 후에는 b→c만 가능하다. a만 알면 대체 사실만 확인할 수 있다. 기존 결과 불명 중 자동 대체 금지. 06은 독립 준비이므로 새 선택으로 이전 준비를 닫지 않는다. 실행 대체의 원문 일치는 새 요청의 bindingHash에 담긴 이전 키 지문으로 확인한다. 이전 원문을 받지 않는 대체에서 옛 입력 지문과 새 입력을 비교하지 않는다. a가 RETIRED가 됐거나 첫 대상의 접근 범위가 변해도 b가 이미 결합됐다면 b의 원 자격·대상으로 b만 재판정한다. 새로운 교체일 때만 a의 거래 가능성을 검사한다.
6. **03 T2**. 다시 키를 잠그고 원 결합·실행 자격·대상과 기한을 검사한다. 결합이 없어졌으면 재생성 금지. 현재 P의 고객과 C·기본 담당자, 작성자와 회사의 이름·주소·브랜드·로고를 읽는다. 번호 할당 → 문서와 초기 빈 내용·당시 사본 INSERT → 로고 독립 참조 → 수량·금액 확인 → 8번. 원 회사가 없거나 기본 담당자·출처가 불분명하면 만들어 채우지 않고 중단한다. 고정한 기본값은 T2에서 현 설정을 다시 요구하지 않는다. 회사 로고의 원 링크와 객체는 파일 순서에서 선점한 뒤 당시 회사와의 대응을 다시 읽는다.
7. **04 T2**. 같은 재진입 검사 후 D 배타 잠금에서 편집 상태와 R을 확인한다. 원 행 전체와 요청의 ID·종류·귀속·서비스 출처·기존 파일을 대조한다. 준비 행을 ID 순으로 공유 잠가 W·M·A·실행 문맥·D·R·준비 그룹·기한을 재검사한다. 기존·신규 시간 집합 검증과 금액 계산 → 파일 확보 → 순서 제약 지연 → 빠지는 사본, 항목 순으로 현행 구성에서 제거 → 유지 행 갱신·신규 행 및 사본 삽입 → 순서·중복·자식 합 검사 → 파일 참조와 문서 값 갱신. 같은 시간의 묶음 교체도 이전 자식 제거가 먼저다. R·D·W·미입금 Drafted·진행 전달 없음 조건 UPDATE 한 행, 명시 저장마다 R+1. 내용 누락 시 기존 항목·참조를 그대로 검증한다. 고정 열·수납·전달 상태 변경은 금지한다. 유지와 제거는 [04의 명시 집합](../API-SPEC/INVOICE_API.md#api-invoice-04)을 적용한다. 기존 사본을 교체하는 준비는 하나의 묶음만 허용한다. 순서 제약을 즉시 검사한 뒤 부모를 갱신하고 변경한 D를 기준으로 최종 대조를 반복한다.
8. **공동 확정**. 최초 명령당 업무 변경 근거(D·R·A·동작·시각)와 필수 보안 기록, 현재 자격·소모 자산의 검증 시각·준비/선택 증명 유효 기한과 실행 지문을 확인하고 DB 실제 시각이 마감 전인 BOUND 한 행을 APPLIED로 CAS한다. 대기 전 now()로 기한을 통과시키지 않는다. 하나라도 실패하면 번호·업무·이력·참조·결과 전부 rollback, 이전 T1과 독립 수신·준비는 유지한다. commit 불명은 새 연결에서 원 키 확인이 우선이다. 동시 두 T2 중 후자는 결과 재생 또는 충돌이다. 명령/준비 PK 경합은 rollback 뒤 전체 결합 재판정, 신규 생성 UUID 충돌은 동일 결합에서만 재발급한다. 다른 제약 실패를 중복 성공으로 바꾸지 않는다. 기한은 잠금 뒤 최종 한 문장의 동일 clock_timestamp() 표본으로 실행·준비·선택 증명과 실제 접근 유효성을 검사한다. 임시 파일도 STAGED 소모 문장에서 별도로 마감을 확인한다. 정밀도를 timestamptz(3)로 통일한다. 판본 고갈 때 증가 연산을 하지 않고 409 STATE_CONFLICT로 변경을 차단한다.
9. **마감**. 마감 후보를 점유 없이 읽은 후 키별 잠금 → 원장 행 → 실제 기한 재검사로 BOUND를 닫고, 결과 기한 뒤 파기한다. 원 세션 없이 수행한다. 판본 선점 등 재개 불가가 확증되면 별도 T로 같은 잠금·대상 순서에서 다시 확인 후 마감 전에도 닫을 수 있다. 먼저 확정된 결과는 유지한다. 일시 장애·GET·이탈은 닫지 않는다. 원장과 단기 준비 파기는 업무 사본·전달 이력·감사 보존과 구별한다. 유효기간, 이전 규격 동시 지원, 파기 뒤 차단 수단, 백업에서 지문/키 복구와 민감정보 보유 한도는 Q-005·026이 확정돼야 한다. executeBefore 이상이면 미마감 BOUND도 재개·대체할 수 없다. 마감 담당은 상태 CAS와 endedAt 기록 후에만 CLOSED를 반환 가능하게 한다. 잠금 지연으로 replayUntil까지 지나면 먼저 닫고 같은 순서에서 파기한다. BOUND가 마감 전인 경우 원 A·기기·세션 정지의 일시 실패를 불가역 근거로 쓰지 않는다. 이미 대기 중인 T2와 마감 중 하나만 같은 의도 잠금을 선점할 수 있다. T2가 먼저라도 최종 기한이 지나 CAS에 실패하면 번호·문서·사본·참조까지 취소한 뒤 마감한다. 마감 선행이면 T2는 CLOSED를 실행하지 않는다.

<a id="invoice-assets"></a>
### 7.1 파일과 전달 인계

- [파일 확정](ASSET.md#atomic)의 W·scopeKind WORKSPACE, scopeId=W. ownerKind=INVOICE, ownerId=D. BRAND는 회사 로고에서 독립 SNAPSHOT 한 개 또는 없음, HEADER·LOGO 각 CURRENT 0..1, ATTACHMENT CURRENT 0..10. 단일 slotId=D, 다중 slotId는 새 UUID. 최초 연결 boundRevision은 0 또는 해당 04 결과 R. 유지·순서만 변경한 참조의 판본·refId·slotId는 바꾸지 않는다. 첨부 순서 배열은 1차원(빈 배열 허용), NULL 원소·중복 없음·최대 10 CHECK, 마지막에 ACTIVE 첨부 슬롯과 정확한 전단사 및 hasLogo와 BRAND 개수를 검사한다. 길이 0이면 빈 배열만, 나머지는 CASE로 차원=1·하한=1·cardinality 1..10을 확인한 뒤에만 NULL 원소와 중복 검사를 한다. [배열 함수](https://www.postgresql.org/docs/current/functions-array.html)의 단일 차원 제한·빈 차원의 NULL을 고려해 CHECK 전체 IS TRUE와 불변 UUID 배열 검증 함수를 쓴다. 첨부 순서 배열은 SQL NOT NULL이다. 배열 원소 FK는 없으므로 잠근 부모의 슬롯과 양방향 차집합이 비어야 한다. AssetLink에는 공통 position이 없고 슬롯만으로 재정렬을 나타낼 수 없다. 최대 10개를 한 번에 교체하므로 별도 위치 행보다 이 배열을 유지한다. 로고 존재 비교는 branding.hasLogo와 생성 시 BRAND ACTIVE만 센다. LOGO는 그 수에 넣지 않는다.
- 편집에서는 문서의 동일 활성 용도 링크만 유지한다. 신규는 해당 W·요청자·D·용도의 유효 STAGED만 STAGED→LINKED와 ACTIVE 참조를 함께 만든다. 기존 참조 종료 후 신규 연결, 부분 UNIQUE와 한 번 소모 조건 위반은 전체 취소한다. 로고 숨김은 참조 종료 사유가 아니다. 제거·교체는 RETAINED로 기존 접근을 닫는다. 다른 문서·회사·전달 링크는 독립이다. 동일 바이트 재사용도 접근은 참조마다 다르다. RELEASED 및 물리 정리는 Q-005에 따라 모든 보호 참조·기한과 새 연결을 같은 객체 잠금 아래 확인한다. 선행 정리가 이기면 새 연결 거절, 연결이 이기면 정리 중단. 외부 수신·삭제·결과 불명·대사는 5-5 소유이며 청구 T 내부에서 저장소를 부르지 않는다.
- 5-19는 같은 D 배타 잠금과 R로 편집·예약·발송·취소·수납을 직렬화한다. 먼저 편집이 이기면 이전 R의 발송은 재확인, 반대면 04가 실패한다. 전달 시 D에서 당시 금액·회사·내용·시간·원문 파일과 선택 refId 순서를 복사하고 별도 DELIVERY 링크를 만든다. **다른 문서**와의 충돌은 해당 W·시간 ID별 공통 transaction 잠금(고정 도메인의 advisory 번호를 중복 제거·정렬)을 D·자식 뒤, 파일 앞에 얻고 새 문장으로 취소되지 않은 다른 D의 전달 사본 전체를 확인한다. 없던 첫 사용도 같은 잠금에 참여한다. 전달 접수·시간 점유 근거·상태·이력 공동 확정, 취소도 같은 순서에서 해당 예약의 점유만 해제한다. 같은 D 재전달은 별도 상태 검사가 필요하다. 준비·편집에는 이 점유가 없다. 원본 시간 조회나 BILLED 변경 없음. 실제 공급자 처리·미결 점유 해제는 Q-009·013·027과 5-19 확인 사항이다. 의도 잠금은 bigint, 시간별 잠금은 [겹치지 않는 두 int 키 공간](https://www.postgresql.org/docs/current/functions-admin.html)으로 나눈다. 후자는 ["INVOICE-DELIVERY-TIME",W,시간 ID]를 6절 형식으로 직렬화해 SHA-256 첫 8바이트를 signed big-endian int32 두 개로 나눈 쌍이다. 쌍 자체의 사전순으로 잠그고 실제 W와 ID 전체로 비교한다. {a,b}와 {b,c}는 b에서 순서가 정해지며 취소와도 같은 규칙이다. 다른 D를 역순으로 추가 잠그지 않는다. 중복 키 충돌은 대기만 늘리고 잘못된 점유를 만들지 않는다.

### 7.2 공통 이력과 무결성 재확인

- [공통 기술 의미](../../DATA_RELATIONSHIPS.md#objects)의 확정 증거에는 W/M/A, D·새 R, CREATE/EDIT, 시각, 허용된 참조 변경 종류와 결과 분류를 남긴다. 번호와 문서·자식은 업무 원본이다. 필수 보안 이력은 공개 기록 port로 같은 context에 최소 주체·대상·시각·판정·requestId를 쓴다. 대체·마감·파기·준비는 각 독립 T의 처리 근거만 남긴다. 일반 읽기·같은 성공 재생은 신규 업무 이력을 만들지 않는다. 이력의 실제 저장 기반과 삭제 주기는 Q-005·026 조건이다.
- 서버에서 D의 상태·R을 바꾸는 경로는 전부 D를 먼저 배타 잠근다. 04 두 건은 같은 R에서 한 건만, D가 다른 두 04는 별도 진행한다. 06이 먼저면 같은 R의 준비만 남고 이후 04의 결과 R이 이를 무효화한다. 04가 먼저면 늦은 06에 409다. 회수가 먼저면 쓰기/결과 반환 차단, 저장이 먼저면 기확정 문서 보존·이후 회수된 요청자에 대한 재전송 차단이다. 기간 검사는 DB 실제 판정 순간 기준이며 commit 응답의 도착 시각이 아니다.
- 복구 시 문서별 행 수 N(0..100)과 1..N의 연속 위치, 각 시간 그룹의 원시 합·금액·유일성, R별 명령 결과(파기 전), 입력자와 원본 실행 세대, 보존 링크·저장소 상태, 번호 최고값을 맞춘다. 폐기된 준비·원장 지문을 업무 이력이나 과거 문구·멤버 목록으로 역생성하지 않는다.

<a id="invoice-migration"></a>
## 8. 기존 구조·생성 순서·이행

- 현재 [Prisma](../../../../BE/prisma/schema.prisma)의 User·Workspace·WorkspaceMember·Actor 및 접근 기반을 사용한다. [기존 조사](../../EXISTING_BACKEND.md)의 ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition은 임의 레코드용이다. 값 열과 slug만으로 청구 번호·정산 산식·문서별 시간 PK·선택 근거를 강제할 수 없다. BrowserPushSubscription은 브라우저 알림이었고 20260722010000 생성 뒤 20260910020000에서 제거돼 현행 모델이 아니다. 제품 구독료·PaymentConnection·마케팅 전달 이력에도 고객 청구를 쓰지 않는다. 전용 서비스·테이블·호환 HTTP 소비자는 발견되지 않았다.
- [migration](../../../../BE/prisma/migrations)의 20260611 Product/분류/상태, 0612 Deal·DealProduct, 0625 삭제 표시, 0724 FollowUpMessage·전달 시도, 0728 가격·통화, 20260910010000_remove_schedule_meeting_ai_follow_up_schema 및 20260910040000_remove_contact_product_deal_analytics_schema 제거와 20260921020000 범용 값 계열을 현행과 분리한다. 예전 INTEGER 가격·KRW 기본·관계 CASCADE를 USD cent나 청구 근거로 추정·부활시키지 않는다. 기존 계정·공간 CASCADE가 소속·Actor를 지우려 하면 신규 RESTRICT가 부모 삭제까지 막을 수 있다. 소속 회수·계정 삭제 요청은 영업 자료의 물리 삭제가 아니다. 익명화·파일과 지문 파기·백업 복구는 Q-005까지 보류한다.
- 5-4·6·8·9·10·12의 부모·비부분 키와 자산 기반 검증 → enum·함수 → Counter·Invoice → Item → TimeSnapshot, Preparation·Command 순. 문서가 자식 FK를 역참조하지 않는다. writer 권한과 고정 열 변경 금지, 금액·문자·상태 CHECK와 부분 인덱스·지연 UNIQUE는 Prisma 선언만으로 끝내지 않는다. 전이 검사는 생성 시 R0·빈 Drafted, 04의 허용 열과 +1, 향후 5-19의 전이별 허용 열과 +1 외 차단한다. 소유 T 마지막 집합 검증과 명시 SQL migration을 함께 적용한다. 모델·enum·각 값·개별 열에 Prisma 한글 /// 기능 : 설명과 실제 TABLE/COLUMN/TYPE 및 별도 제약·인덱스 COMMENT를 작업 단위에 맞춰 남긴다. enum 값 설명은 TYPE 설명에 포함한다. introspection 후 누락·재생성 손실도 검사한다.
- 이행은 쓰기 차단·복구점 확보 → 중간 적재에서 W/C/P/M/A·번호·상태·기본값/회사·결제 증거·파일·시간 원본 매핑 → 기존 행 보정·중복 격리 → NOT NULL·FK·UNIQUE·CHECK 검증 후 개방 순이다. 신규 필수값을 과거에 현재 회사·현재 요율·0으로 채우지 않는다. 목 seed 1001~1003, 문자열 접두 ID·날짜·표시만 있는 목록은 운영 원본으로 승격하지 않는다. 불일치 번호·상태 미상·과입금 음수 차액·사본 누락·원본 소실·비USD·한도 초과는 보존 격리하고 기존 화면 표본 및 송수신 증빙과 대사한다. 유일 근거 없는 재번호 부여 금지.
- 구 writer와 동시 사용 금지. v1 판독·기존 키/기한·원본 및 파기 표식 유지, 읽기 전환 후 쓰기 순으로 개방한다. 실패하면 새 쓰기 중지 후 신규 확정분·번호 상계·참조 수·잔액·시간·보안 이력·전달 점유와 백업 이후 효과를 대조한다. 이전 판독기로 신규 행을 해석할 수 없으면 읽기도 차단한다. 자료·키 복구 및 증거 없이 카운터 역행·재발송·재청구 금지. 실제 DB 도입·SQL 실행·계획 비용·이행 검증은 별도다.
