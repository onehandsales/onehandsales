# D09 청구서 원본·편집·시간 사본과 전달·예약 취소·입금

2026-12-27 KST · **draft · [5-19 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지](../../EXECUTION_PLAN.md#stage5-19-review-20261227)** · [5-19 작성·자체 점검](../../EXECUTION_PLAN.md#stage5-19-draft-20261227) · **draft · 5-17 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지** · [HTTP 01~06](../API-SPEC/INVOICE_API.md#invoice-wire) · [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-17) · [자체 점검](../../EXECUTION_PLAN.md#stage5-17-draft-20261227) · [별도 검토](../../EXECUTION_PLAN.md#stage5-17-review-20261227)

Invoices가 5-17에서 아래 여섯 모델을 새로 소유한다. [공통 DB01~08](COMMON.md) 적용. 5-19와 이 파일을 공유한다. [5-19 전달·예약 취소·입금](#invoice-fulfilment)은 신규 네 모델과 기존 두 모델의 확장을 다룬다. [5-18 기본값·표시 원본](INVOICE_SETTINGS.md#capture)의 공급과 02 투영은 대조했다. [5-20 연결 수단](PAYMENT_CONNECTION.md#card-port)의 카드 상태를 구독형에 한해 협력한다. [5-25 수입](LEDGER.md)의 입금일·출처·집계를 대조했다. 5-29 [검색·활동과 메일](../API-SPEC/NAV_API.md#nav-common)의 원본 범위를 대조했다. 제품 이용료·공개 생성기는 별개다.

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
| revision, updatedAt, updatedByActorId | 수 기본 0, 시, ID | 전체 문서 판본, 마지막 확정 시각·행위자. 최초는 생성과 같음. 04는 현재 A. 처리자와 최초 의뢰 구분은 12절 |

- W → Workspace.id. (P,C,W) → [Project](PROJECT.md)(id,clientId,workspaceId), (C,W) → Client(id,workspaceId), (recipientContactId,C,W) → [ClientContact](CLIENT.md)(id,clientId,workspaceId), (companyId,W) → [WorkspaceCompany](COMPANY.md#company)(id,workspaceId). 하나의 부모마다 문서 0..N. 작성 M과 각 A는 (id,W)로 [WorkspaceMember와 Actor](WORKSPACE_TEAM.md#access)에 연결한다. 복합 FK만으로 그 M의 유일한 사람 A를 증명할 수 없어 소속·계정·type과 기본 연락처 관계를 생성 시에도 잠가 대조한다. 원본 변경으로 FK나 사본을 바꾸지 않는다.
- UNIQUE(W,number), UNIQUE(id,P,W). 전자는 번호 중복과 번호 정렬, 후자는 자식·명령 귀속용. 목록 (W,issued DESC,id DESC), 고객 (W,C,number), 프로젝트 (W,P,number)는 연결 탭·집계와 필터에 쓴다. 문서 전체 JSON을 읽지 않고 필요한 열만 조회한다. 추가 due·검색어·상태 인덱스는 현재 FE 정렬과 소량 집합에 이점이 불명확해 보류한다. 추가 복합 인덱스의 공간과 쓰기 비용·FK 삭제 검사는 Q-026에서 측정한다.
- CHECK는 number>0, revision≥0, updatedAt≥createdAt, issued·due·있는 repeatUntil 모두 1900-01-01..9998-12-31, due≥issued. SINGLE은 세 반복 열 모두 NULL, 나머지는 interval 1..99와 unit 필수, 종료일 NULL 또는 ≥issued. 종료일과 due 사이에 제약을 더하지 않는다. 발행일만 바꿔도 고정된 종료일을 재검사한다.
- 각 금액은 0..99999999999, discountMinor≤subtotalMinor, 할인·세금·총액 식과 paidMinor≤totalMinor를 CHECK. PAID면 paidMinor=totalMinor>0, 그 외는 paidMinor=0 또는 0<paidMinor<totalMinor. SCHEDULED는 paidMinor=0. 0원은 자동 PAID가 아니다. 구독형 수동 입금은 거절한다. 전이와 전달/입금 원장 일치는 [상태표](../API-SPEC/INVOICE_API.md#invoice-status)와 5-19 10~12절에서 교차 검사한다.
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

**03·04의 의도 결합과 최초 저장 결과**다. 이 절의 생성·편집 규격에 [12절](#invoice-action-commands)의 전달·취소·입금 분기를 합쳐 한 모델로 적용한다. ProposalCommand는 제안 문서 귀속·전달·규칙을 전제한다. 공통 정규화·기한·잠금 구현 원칙을 재사용하고 업무 FK와 기본값을 분리한다. 06은 문서에 효과가 없고 준비 자체가 재시도 결과다.

| 열 | 타입·기본값 | 한글 설명·제약 |
| --- | --- | --- |
| workspaceId, membershipId, actorId, intentHash | ID, ID, ID, 지문 | 원 공간·소속·사람·제출 키 지문. PK(W,M,intentHash), 6동작 공용(12절) |
| operation, state | InvoiceOperation, InvoiceCommandState | CREATE 초안 생성, EDIT 전체 저장과 아래 단계 |
| bindingVersion, keyVersion, bindingHash, executionHash | 수?, 수?, 지문?, 지문? | 입력 규격·서버 키 묶음 번호, 불변 입력·최초 실행 문맥 검증 |
| clientId, projectId, invoiceId, expectedRevision | ID?, ID?, ID?, 수? | 원 고객·프로젝트, 대상 또는 신규 결과 D, 편집 시작 R |
| capturedDefaults | 값? | 미완료 생성의 기본값 사본. 적용 시 문서로 복사, 미적용 종료도 원장에서 제거 |
| resultRevision, superseded | 수?, 참 기본 false | 최초 확정 R, 새 의도로 대체되어 종료됐는지. 번호는 불변 D로 복구 |
| createdAt, executeBefore, replayUntil | 시 각각 | 결합, 실행 마감, 결과 확인 마감. 엄격한 오름차순, 경계 시각 제외 |
| endedAt, retiredAt | 시?, 시? | 확정/미적용 종결, 결과 파기 판정 시각 |

(M,W)·(A,W)·(P,C,W) FK는 2절과 동일, (D,P,W) → Invoice(id,P,W). 선택 FK MATCH SIMPLE의 검사 생략을 아래 **조합별 CHECK**로 제한한다. 기대값·결과는 있는 경우 R이다. 기한 순 부분 INDEX(executeBefore,W,M,intentHash) WHERE state=BOUND, (replayUntil,W,M,intentHash) WHERE state IN (APPLIED,CLOSED). UNIQUE(D,resultRevision) WHERE state=APPLIED AND operation<>CANCEL_SCHEDULE(12절 확장)로 실저장 판본당 한 결과만 허용한다. 원장 파기 후에도 본문의 CAS와 거절 표식을 유지한다. EDIT의 C는 D가 속한 P의 유일한 C다. 다른 C와 같은 P를 조합하지 못하도록 Project 세 열의 비부분 UNIQUE와 두 복합 FK를 모두 사용한다.

| 상태와 허용 전이 | 필수·금지 열 및 불변식 | 실패 시 남는 값 |
| --- | --- | --- |
| 부재 → BOUND 결합 | C·P, 두 양의 버전·bindingHash·executionHash 필수. CREATE는 capturedDefaults 필수, D·기대 R 없음. EDIT는 D·기대 R 필수, defaults 없음. 종결·파기 시각과 결과 없음 | T1 rollback이면 부재, commit이면 실행 대기 |
| BOUND → APPLIED 적용 | D·resultRevision 필수. CREATE는 R0, EDIT는 기대 R+1(넓은 정수로 비교). endedAt≥createdAt 및 <executeBefore. C·P·버전·결합 지문·기대값 규칙 유지 | T2 실패면 원 BOUND, 성공 후 응답 유실도 확정 결과 유지 |
| BOUND → CLOSED 미적용 종료 | 마감·불가역 충돌·명시 대체. C·P·버전·결합 지문과 초기 D/기대값 조합 유지, endedAt≥createdAt. 결과 없음. 대체만 superseded=true | 늦은 T2 거절. 교체 자체가 실패하면 두 행 모두 전 상태 |
| APPLIED 또는 CLOSED → RETIRED 결과 파기 | endedAt 유지, retiredAt≥replayUntil 및 ≥endedAt. 원 W·M·A·의도 지문·operation·기한만 종결 시각들과 유지. 다른 nullable 열 모두 NULL | 이후 거절 전용, 원문 재실행·재사용 없음 |

BOUND 외 executionHash·capturedDefaults NULL, CLOSED 외 superseded=false, RETIRED 외 retiredAt NULL. DB 전이 검사로 최초 상태와 허용 화살표·불변 키·기한·대상·결합 잠금, CREATE 적용에서만 D 채움, 10 적용에서만 L·12 적용에서만 B 추가, 종결 후 결과 변경 금지. SELECT 시각 조건을 CHECK의 현재 시각에 의존하지 않는다. APPLIED는 입력 원문·첨부명·본문·세금 ID·서비스 선택 증표를 보관하지 않는다. 12절의 receiptId는 입금 행의 식별자다. 상태 분기는 INSERT·UPDATE 시 operation과 함께 검사한다. BOUND·CLOSED의 CREATE는 D·expectedRevision이 모두 NULL이라도 C/P/W가 필수다. 모든 EDIT 비파기 행은 D와 expectedRevision이 non-null이다. APPLIED에서만 결과 R을 허용하고 나머지 상태는 명시 NULL이다. CLOSED의 미대체 종료·APPLIED·BOUND·RETIRED는 false로 고정한다.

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
5. **입력 수정**. 확인된 BOUND에서 사용자가 제출 내용을 고치면 5-17에서는 03·04만 새 키와 replaceIntent로 기존 BOUND→CLOSED(superseded=true)와 새 BOUND를 같은 T1에서 확정한다. 신규 키가 이미 있으면 그 결합과 이전 지문을 먼저 검사한다. 이전 명령은 같은 W/M/A·동작, 원 버전·원 키로 복원한 실행 지문 일치·기한 내여야 한다. 03은 두 C/P 모두 접근 검증 후 새 기본값, 04는 같은 D·기대 R에서만 수정한다. 새 입력의 구조·현재 실행 전제 실패는 이전 결합을 닫지 않는다. 이전 키 부재·동일 키·다른 대상·종료는 거절한다. a→b와 a→c는 처음 한 건만, b→a는 이미 결합한 a 재사용 불가. a의 T2가 먼저 적용되면 교체 거절, 교체가 먼저면 늦은 a는 닫혀 있다. b 응답 소실은 b와 같은 결합으로 확인하고, b 실패 후에는 b→c만 가능하다. a만 알면 대체 사실만 확인할 수 있다. 기존 결과 불명 중 자동 대체 금지. 06은 독립 준비이므로 새 선택으로 이전 준비를 닫지 않는다. 실행 대체의 원문 일치는 새 요청의 bindingHash에 담긴 이전 키 지문으로 확인한다. 이전 원문을 받지 않는 대체에서 옛 입력 지문과 새 입력을 비교하지 않는다. a가 RETIRED가 됐거나 첫 대상의 접근 범위가 변해도 b가 이미 결합됐다면 b의 원 자격·대상으로 b만 재판정한다. 새로운 교체일 때만 a의 거래 가능성을 검사한다.
6. **03 T2**. 다시 키를 잠그고 원 결합·실행 자격·대상과 기한을 검사한다. 결합이 없어졌으면 재생성 금지. 현재 P의 고객과 C·기본 담당자, 작성자와 회사의 이름·주소·브랜드·로고를 읽는다. 번호 할당 → 문서와 초기 빈 내용·당시 사본 INSERT → 로고 독립 참조 → 수량·금액 확인 → 8번. 원 회사가 없거나 기본 담당자·출처가 불분명하면 만들어 채우지 않고 중단한다. 고정한 기본값은 T2에서 현 설정을 다시 요구하지 않는다. 회사 로고의 원 링크와 객체는 파일 순서에서 선점한 뒤 당시 회사와의 대응을 다시 읽는다.
7. **04 T2**. 같은 재진입 검사 후 D 배타 잠금에서 편집 상태와 R을 확인한다. 원 행 전체와 요청의 ID·종류·귀속·서비스 출처·기존 파일을 대조한다. 준비 행을 ID 순으로 공유 잠가 W·M·A·실행 문맥·D·R·준비 그룹·기한을 재검사한다. 기존·신규 시간 집합 검증과 금액 계산 → 파일 확보 → 순서 제약 지연 → 빠지는 사본, 항목 순으로 현행 구성에서 제거 → 유지 행 갱신·신규 행 및 사본 삽입 → 순서·중복·자식 합 검사 → 파일 참조와 문서 값 갱신. 같은 시간의 묶음 교체도 이전 자식 제거가 먼저다. R·D·W·미입금 Drafted·진행 전달 없음 조건 UPDATE 한 행, 명시 저장마다 R+1. 내용 누락 시 기존 항목·참조를 그대로 검증한다. 고정 열·수납·전달 상태 변경은 금지한다. 유지와 제거는 [04의 명시 집합](../API-SPEC/INVOICE_API.md#api-invoice-04)을 적용한다. 기존 사본을 교체하는 준비는 하나의 묶음만 허용한다. 순서 제약을 즉시 검사한 뒤 부모를 갱신하고 변경한 D를 기준으로 최종 대조를 반복한다.
8. **공동 확정**. 최초 명령당 업무 변경 근거(D·R·A·동작·시각)와 필수 보안 기록, 현재 자격·소모 자산의 검증 시각·준비/선택 증명 유효 기한과 실행 지문을 확인하고 DB 실제 시각이 마감 전인 BOUND 한 행을 APPLIED로 CAS한다. 대기 전 now()로 기한을 통과시키지 않는다. 하나라도 실패하면 번호·업무·이력·참조·결과 전부 rollback, 이전 T1과 독립 수신·준비는 유지한다. commit 불명은 새 연결에서 원 키 확인이 우선이다. 동시 두 T2 중 후자는 결과 재생 또는 충돌이다. 명령/준비 PK 경합은 rollback 뒤 전체 결합 재판정, 신규 생성 UUID 충돌은 동일 결합에서만 재발급한다. 다른 제약 실패를 중복 성공으로 바꾸지 않는다. 기한은 잠금 뒤 최종 한 문장의 동일 clock_timestamp() 표본으로 실행·준비·선택 증명과 실제 접근 유효성을 검사한다. 임시 파일도 STAGED 소모 문장에서 별도로 마감을 확인한다. 정밀도를 timestamptz(3)로 통일한다. 판본 고갈 때 증가 연산을 하지 않고 409 STATE_CONFLICT로 변경을 차단한다.
9. **마감**. 마감 후보를 점유 없이 읽은 후 키별 잠금 → 원장 행 → 실제 기한 재검사로 BOUND를 닫고, 결과 기한 뒤 파기한다. 원 세션 없이 수행한다. 판본 선점 등 재개 불가가 확증되면 별도 T로 같은 잠금·대상 순서에서 다시 확인 후 마감 전에도 닫을 수 있다. 먼저 확정된 결과는 유지한다. 일시 장애·GET·이탈은 닫지 않는다. 원장과 단기 준비 파기는 업무 사본·전달 이력·감사 보존과 구별한다. 유효기간, 이전 규격 동시 지원, 파기 뒤 차단 수단, 백업에서 지문/키 복구와 민감정보 보유 한도는 Q-005·026이 확정돼야 한다. executeBefore 이상이면 미마감 BOUND도 재개·대체할 수 없다. 마감 담당은 상태 CAS와 endedAt 기록 후에만 CLOSED를 반환 가능하게 한다. 잠금 지연으로 replayUntil까지 지나면 먼저 닫고 같은 순서에서 파기한다. BOUND가 마감 전인 경우 원 A·기기·세션 정지의 일시 실패를 불가역 근거로 쓰지 않는다. 이미 대기 중인 T2와 마감 중 하나만 같은 의도 잠금을 선점할 수 있다. T2가 먼저라도 최종 기한이 지나 CAS에 실패하면 번호·문서·사본·참조까지 취소한 뒤 마감한다. 마감 선행이면 T2는 CLOSED를 실행하지 않는다.

<a id="invoice-assets"></a>
### 7.1 파일과 전달 인계

- [파일 확정](ASSET.md#atomic)의 W·scopeKind WORKSPACE, scopeId=W. ownerKind=INVOICE, ownerId=D. BRAND는 회사 로고에서 독립 SNAPSHOT 한 개 또는 없음, HEADER·LOGO 각 CURRENT 0..1, ATTACHMENT CURRENT 0..10. 단일 slotId=D, 다중 slotId는 새 UUID. 최초 연결 boundRevision은 0 또는 해당 04 결과 R. 유지·순서만 변경한 참조의 판본·refId·slotId는 바꾸지 않는다. 첨부 순서 배열은 1차원(빈 배열 허용), NULL 원소·중복 없음·최대 10 CHECK, 마지막에 ACTIVE 첨부 슬롯과 정확한 전단사 및 hasLogo와 BRAND 개수를 검사한다. 길이 0이면 빈 배열만, 나머지는 CASE로 차원=1·하한=1·cardinality 1..10을 확인한 뒤에만 NULL 원소와 중복 검사를 한다. [배열 함수](https://www.postgresql.org/docs/current/functions-array.html)의 단일 차원 제한·빈 차원의 NULL을 고려해 CHECK 전체 IS TRUE와 불변 UUID 배열 검증 함수를 쓴다. 첨부 순서 배열은 SQL NOT NULL이다. 배열 원소 FK는 없으므로 잠근 부모의 슬롯과 양방향 차집합이 비어야 한다. AssetLink에는 공통 position이 없고 슬롯만으로 재정렬을 나타낼 수 없다. 최대 10개를 한 번에 교체하므로 별도 위치 행보다 이 배열을 유지한다. 로고 존재 비교는 branding.hasLogo와 생성 시 BRAND ACTIVE만 센다. LOGO는 그 수에 넣지 않는다.
- 편집에서는 문서의 동일 활성 용도 링크만 유지한다. 신규는 해당 W·요청자·D·용도의 유효 STAGED만 STAGED→LINKED와 ACTIVE 참조를 함께 만든다. 기존 참조 종료 후 신규 연결, 부분 UNIQUE와 한 번 소모 조건 위반은 전체 취소한다. 로고 숨김은 참조 종료 사유가 아니다. 제거·교체는 RETAINED로 기존 접근을 닫는다. 다른 문서·회사·전달 링크는 독립이다. 동일 바이트 재사용도 접근은 참조마다 다르다. RELEASED 및 물리 정리는 Q-005에 따라 모든 보호 참조·기한과 새 연결을 같은 객체 잠금 아래 확인한다. 선행 정리가 이기면 새 연결 거절, 연결이 이기면 정리 중단. 외부 수신·삭제·결과 불명·대사는 5-5 소유이며 청구 T 내부에서 저장소를 부르지 않는다.
- 5-19는 같은 D 배타 잠금과 R로 편집·예약·발송·취소·수납을 직렬화한다. 먼저 편집이 이기면 이전 R의 발송은 재확인, 반대면 04가 실패한다. 전달 시 D에서 당시 금액·회사·내용·시간·원문 파일과 선택 refId 순서를 복사하고 별도 DELIVERY 링크를 만든다. **다른 문서**와의 충돌은 해당 W·시간 ID별 공통 transaction 잠금(고정 도메인의 advisory 번호를 중복 제거·정렬)을 D·자식 뒤, 파일 앞에 얻고 새 문장으로 취소되지 않은 다른 D의 전달 사본 전체를 확인한다. 없던 첫 사용도 같은 잠금에 참여한다. 전달 접수·시간 점유 근거·상태·이력 공동 확정, 취소도 같은 순서에서 해당 예약의 점유만 해제한다. 같은 D 재전달은 별도 상태 검사가 필요하다. 준비·편집에는 이 점유가 없다. 시간 원본의 업무 값 재조회나 BILLED 변경 없음. 10.1의 FK 부모 보호는 ID·귀속에 한정한다. 실제 공급자 조건은 Q-009·013·027에서 추적하고, 현재 점유 기준은 10절을 따른다. 의도 잠금은 bigint, 시간별 잠금은 [겹치지 않는 두 int 키 공간](https://www.postgresql.org/docs/current/functions-admin.html)으로 나눈다. 후자는 ["INVOICE-DELIVERY-TIME",W,시간 ID]를 6절 형식으로 직렬화해 SHA-256 첫 8바이트를 signed big-endian int32 두 개로 나눈 쌍이다. 쌍 자체의 사전순으로 잠그고 실제 W와 ID 전체로 비교한다. {a,b}와 {b,c}는 b에서 순서가 정해지며 취소와도 같은 규칙이다. 다른 D를 역순으로 추가 잠그지 않는다. 중복 키 충돌은 대기만 늘리고 잘못된 점유를 만들지 않는다.

### 7.2 공통 이력과 무결성 재확인

- [공통 기술 의미](../../DATA_RELATIONSHIPS.md#objects)의 확정 증거에는 W/M/A, D·새 R, CREATE/EDIT, 시각, 허용된 참조 변경 종류와 결과 분류를 남긴다. 번호와 문서·자식은 업무 원본이다. 필수 보안 이력은 공개 기록 port로 같은 context에 최소 주체·대상·시각·판정·requestId를 쓴다. CREATE·EDIT 적용의 [SECURITY 머리](COMMON.md#stage6-cross-db)에는 해당 T의 신뢰한 HTTP 추적값을 넣는다. 대체·마감·파기·준비는 각 독립 T의 처리 근거만 남긴다. 일반 읽기·같은 성공 재생은 신규 업무 이력을 만들지 않는다. 이력의 실제 저장 기반과 삭제 주기는 Q-005·026 조건이다.
- 서버에서 D의 상태·R을 바꾸는 경로는 전부 D를 먼저 배타 잠근다. 04 두 건은 같은 R에서 한 건만, D가 다른 두 04는 별도 진행한다. 06이 먼저면 같은 R의 준비만 남고 이후 04의 결과 R이 이를 무효화한다. 04가 먼저면 늦은 06에 409다. 회수가 먼저면 쓰기/결과 반환 차단, 저장이 먼저면 기확정 문서 보존·이후 회수된 요청자에 대한 재전송 차단이다. 기간 검사는 DB 실제 판정 순간 기준이며 commit 응답의 도착 시각이 아니다.
- 복구 시 문서별 행 수 N(0..100)과 1..N의 연속 위치, 각 시간 그룹의 원시 합·금액·유일성, R별 명령 결과(파기 전), 입력자와 원본 실행 세대, 보존 링크·저장소 상태, 번호 최고값을 맞춘다. 폐기된 준비·원장 지문을 업무 이력이나 과거 문구·멤버 목록으로 역생성하지 않는다.

<a id="invoice-migration"></a>
## 8. 기존 구조·생성 순서·이행

- 현재 [Prisma](../../../../BE/prisma/schema.prisma)의 User·Workspace·WorkspaceMember·Actor 및 접근 기반을 사용한다. [기존 조사](../../EXISTING_BACKEND.md)의 ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition은 임의 레코드용이다. 값 열과 slug만으로 청구 번호·정산 산식·문서별 시간 PK·선택 근거를 강제할 수 없다. BrowserPushSubscription은 브라우저 알림이었고 20260722010000 생성 뒤 20260910020000에서 제거돼 현행 모델이 아니다. 제품 구독료·PaymentConnection·마케팅 전달 이력에도 고객 청구를 쓰지 않는다. 전용 서비스·테이블·호환 HTTP 소비자는 발견되지 않았다.
- [migration](../../../../BE/prisma/migrations)의 20260611 Product/분류/상태, 0612 Deal·DealProduct, 0625 삭제 표시, 0724 FollowUpMessage·전달 시도, 0728 가격·통화, 20260910010000_remove_schedule_meeting_ai_follow_up_schema 및 20260910040000_remove_contact_product_deal_analytics_schema 제거와 20260921020000 범용 값 계열을 현행과 분리한다. 예전 INTEGER 가격·KRW 기본·관계 CASCADE를 USD cent나 청구 근거로 추정·부활시키지 않는다. 기존 계정·공간 CASCADE가 소속·Actor를 지우려 하면 신규 RESTRICT가 부모 삭제까지 막을 수 있다. 소속 회수·계정 삭제 요청은 영업 자료의 물리 삭제가 아니다. 익명화·파일과 지문 파기·백업 복구는 Q-005까지 보류한다.
- 5-4·6·8·9·10·12의 부모·비부분 키와 자산 기반 검증 → enum·함수 → Counter·Invoice → Item → TimeSnapshot, Preparation·Command 순. 문서가 자식 FK를 역참조하지 않는다. writer 권한과 고정 열 변경 금지, 금액·문자·상태 CHECK와 부분 인덱스·지연 UNIQUE는 Prisma 선언만으로 끝내지 않는다. 전이 검사는 생성 시 R0·빈 Drafted, 04의 허용 열과 +1, 12절 5-19의 전이별 허용 열과 +1 외 차단한다. 소유 T 마지막 집합 검증과 명시 SQL migration을 함께 적용한다. 모델·enum·각 값·개별 열에 Prisma 한글 /// 기능 : 설명과 실제 TABLE/COLUMN/TYPE 및 별도 제약·인덱스 COMMENT를 작업 단위에 맞춰 남긴다. enum 값 설명은 TYPE 설명에 포함한다. introspection 후 누락·재생성 손실도 검사한다.
- 이행은 쓰기 차단·복구점 확보 → 중간 적재에서 W/C/P/M/A·번호·상태·기본값/회사·결제 증거·파일·시간 원본 매핑 → 기존 행 보정·중복 격리 → NOT NULL·FK·UNIQUE·CHECK 검증 후 개방 순이다. 신규 필수값을 과거에 현재 회사·현재 요율·0으로 채우지 않는다. 목 seed 1001~1003, 문자열 접두 ID·날짜·표시만 있는 목록은 운영 원본으로 승격하지 않는다. 불일치 번호·상태 미상·과입금 음수 차액·사본 누락·원본 소실·비USD·한도 초과는 보존 격리하고 기존 화면 표본 및 송수신 증빙과 대사한다. 유일 근거 없는 재번호 부여 금지.
- 구 writer와 동시 사용 금지. v1 판독·기존 키/기한·원본 및 파기 표식 유지, 읽기 전환 후 쓰기 순으로 개방한다. 실패하면 새 쓰기 중지 후 신규 확정분·번호 상계·참조 수·잔액·시간·보안 이력·전달 점유와 백업 이후 효과를 대조한다. 이전 판독기로 신규 행을 해석할 수 없으면 읽기도 차단한다. 자료·키 복구 및 증거 없이 카운터 역행·재발송·재청구 금지. 실제 DB 도입·SQL 실행·계획 비용·이행 검증은 별도다.

<a id="invoice-fulfilment"></a>
## 9. 5-19 소유 범위와 전달 원본

[10~12와 02 결과](../API-SPEC/INVOICE_API.md#invoice-actions) · [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-19) · [근거·자체 점검](../../EXECUTION_PLAN.md#stage5-19-draft-20261227). 1~8절은 5-17, 이하 Invoices의 네 모델과 Invoice·InvoiceCommand 확장만 5-19다. 1절의 실제 물리명·타입·필수/기본값·시각·NULL·RESTRICT 규칙을 그대로 쓴다. 아래 J는 프로젝트 접근, L=deliveryId, B=receiptId다. 모든 W·P·D는 세션과 잠근 부모에서, 사람 M·A는 그 사건의 현재 인가 결과에서 얻는다. 문서 작성자나 고객 담당자로 대체하지 않는다.

| 후보와 실제 소비 | 채택 근거와 경계 |
| --- | --- |
| InvoiceDelivery | 즉시와 예약의 수신자·불변 당시본·취소 대상·처리 단위가 하나다. 이 행을 내구성 있는 발신 대기열로도 써서 두 번째 outbox·예약 행·발송용 본문 복제 간 부분 확정을 피한다. 문서가 SENT여도 새 예약이 있을 수 있어 이전 상태를 보관한다 |
| InvoiceDeliveryTime | 04 자식은 제거 가능하다. 불변 전달별 시간 집합에서 다른 D만 조회하고 L 하나만 취소한다. JSON 검색만으로 원본 FK와 경합을 처리할 수 없고, 별도 활성 점유 행은 재발송 수와 해제 수를 다시 맞춰야 한다 |
| InvoiceDeliveryAttempt | 접수 뒤 외부 시도·허가·지연 증거는 0..N회다. 제안의 처리권 원칙을 쓰되 제안 FK·만료 규칙을 가져오지 않는다. 고객별 주소록 편집, 별도 실행 관리 기능은 없다 |
| InvoiceReceipt | 확인한 외부 입금 한 건이 수입 투영 원본이다. 명령 키나 누적 금액으로 여러 입금을 대체할 수 없다. 통지 선택은 그 행의 값이다 |
| 기존 Invoice와 InvoiceCommand | D의 상태·판본·누적액은 목록과 쓰기 검사의 공통 기준이다. 같은 W/M의 03·04와 결과 기한·접근·교체 충돌을 공유한다. 별도 4개 원장이나 제안/설정 결과 행으로 분리하면 문서별 재시도와 키 충돌 검사가 갈린다 |

### 9.1 InvoiceDelivery

| 열 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId, projectId, invoiceId | ID PK, ID 각각 | L, W·P·D. C는 (D,P,W)로 유일하게 결정 |
| membershipId, actorId, createdAt | ID, ID, 시 | 최초 접수 소속·발송 요청자·내부 접수 시각 |
| mode, priorStatus, sourceRevision | InvoiceDeliveryMode, InvoiceStatus, 수 | SEND 즉시 또는 SCHEDULE 예약, 접수 전 DRAFTED/SENT, 사용자가 확인한 R |
| subject, message, snapshot | 문, 문, 값 | 확인한 제목·본문 원문과 9.2의 닫힌 당시본 |
| scheduledAt, cancelledAt, cancelledByMembershipId, cancelledByActorId | 시?, 시?, ID?, ID? | 예약 실행 하한, 실제 내부 취소 확정 시각·취소 소속·사람 |
| state, version, updatedAt | InvoiceDeliveryState, 수 기본 0, 시 | 아래 처리 상태, 처리 CAS 판본, 최근 전이 시각(처음 createdAt) |
| routeVersion, providerScopeId, dispatchKey | 수, ID, ID | 승인된 공급자 계정·경로·발신 식별·표현/중복 방지 규격의 불변 버전, 공급자 메시지 번호가 유일한 실제 계정 범위의 안정 ID, 전달별 서버 무작위 외부 제출 키 |
| attemptCount, nextCheckAt, leaseUntil | 수 기본 0, 시?, 시? | 마지막 획득 순번(0은 미착수), 다음 착수 하한, 열린 시도 만료 |
| providerMessageId, receivedAt, finishedAt | 문?, 시?, 시? | 공급자 상관 ID, 접수 이상 첫 확증과 최종 로컬 판정 시각. 실제 고객 도달 시각은 아님 |

- FK (D,P,W)→Invoice(id,P,W), (M,W)→WorkspaceMember(id,W), (A,W)→Actor(id,W). 취소자 두 열도 각각 W와 같은 FK다. MATCH SIMPLE의 생략은 취소 두 열이 모두 없을 때뿐이다. 사람 조합은 2절과 같은 추가 검사. UNIQUE(id,D,P,W), UNIQUE(D,sourceRevision), UNIQUE(dispatchKey). providerMessageId는 유효한 비공백 불투명 값으로 계정·경로 내 유일성이 보장되는 경우만 사용한다. 부분 UNIQUE(providerScopeId,providerMessageId) WHERE providerMessageId IS NOT NULL. 서버의 보존 경로표가 정한 계정 범위는 같은 공급자 계정의 키·양식 교체 전후에도 동일하다. 경로 판본을 유일성 범위로 쓰면 버전 간 같은 외부 결과를 둘에 귀속시킬 수 있다. 불변 경로표·외부 상관 범위가 모호하면 가동 금지.
- InvoiceDeliveryState는 WAITING 내부 예약, QUEUED 즉시 대기, IN_FLIGHT 제출 중, RECEIVED 공급자 접수 확인, UNKNOWN 결과 불명, SENT 공급자 발송 확인, FAILED 최종 미발송, CANCELLED 내부 취소다. 부분 UNIQUE(D) WHERE state IN ('WAITING','QUEUED','IN_FLIGHT','RECEIVED','UNKNOWN')로 미해소 1건 이하. L 추가 전 같은 D의 미해소 0건을 확인하고 추가 후 최종 검사에서는 **이번 L을 포함해 1건**을 요구한다. (D,sourceRevision) 고유 키는 이력 순서도 지원, (nextCheckAt,id)·(leaseUntil,id)는 해당 열 NOT NULL 부분 인덱스로 대상만 순회한다.
- CHECK routeVersion>0, 0≤sourceRevision≤2147483645, 0≤attemptCount≤version, createdAt≤updatedAt, 제목·본문은 10 규격. SEND는 scheduledAt NULL·WAITING/CANCELLED 금지, SCHEDULE은 scheduledAt 필수·createdAt 뒤, 실행 하한은 당시 발행일과 12절대로 대조한다. CANCELLED만 취소 세 열 모두 필수, cancelledAt=finishedAt이고 다른 상태에서는 셋 다 NULL. 종료 세 상태만 finishedAt 필수·updatedAt과 같음. RECEIVED/SENT는 receivedAt 필수, FAILED는 접수 후 최종 미발송 확증일 때만 유지, 나머지 NULL. receivedAt이 NULL이면 공급자 ID도 NULL. receivedAt·cancelledAt·finishedAt은 값이 있으면 createdAt..updatedAt 안이며 결과 순서를 지킨다. 미래 일정·다음 착수·lease에는 이 범위를 적용하지 않는다.
- WAITING은 nextCheckAt=scheduledAt, QUEUED는 다음 실행 시각 필수(예약이면 scheduledAt 이상). 두 상태는 lease 없음. IN_FLIGHT는 lease만 필수. UNKNOWN·RECEIVED는 조회 lease 또는 다음 조회 시각 중 최대 하나, 둘 다 NULL은 증거 대기다. 종료는 둘 다 NULL. lease는 updatedAt 뒤, 다음 착수는 createdAt 이상. 이 분기들 전체를 IS TRUE로 검사한다. 열린 시도와 대응은 10절. 접수 후 mode·일정·사본·대상·최초 요청자·경로·제출 키는 수정 금지다. SCHEDULE의 일시 재검사 보류는 WAITING과 원 하한을 유지하며 처리자 순회에서 해당 대상에 간격을 둔다. 예약의 재대기는 미제출이 확증된 QUEUED만 허용하고 scheduledAt은 보존한다.

### 9.2 당시본·수신자·파일

`snapshot` v1은 한 L과 함께 보존하며 전체 읽기만 한다. 10 T2의 잠근 원본에서 만든다. JSON 중복 키·미지 키·누락·비정상 수치·문자 거절. 날짜는 ISO 날짜, 시각은 UTC 밀리초 Z, UUID는 소문자, bigint는 정규 십진 **문자열**, 관계 열의 enum은 DB 값이다. SQL 선택 열 부재, 원본 사본이 명시적으로 허용한 null, 무표현 경로의 presentation만 JSON null이다. parties·branding 및 preview 표현 객체는 각각 기존 규격의 타입·열거 문자열 그대로다. 루트 SQL NULL·JSON null은 모두 금지한다. 각 원본 타입·한도·조건·순서·4절 계산을 쓰기/읽기/이행 때 같은 판독기로 검증한다.

| 필수 키 | v1 내용 |
| --- | --- |
| v, formatVersion | 정수 1과 양의 정수. 승인된 고정 문구·양식·번역·반올림·헤더/본문 렌더 규격 및 문서 언어를 재현할 보존 버전. 경로와 맞는 판독기가 없으면 신규 접수·실행 중지 |
| document | 2절 Invoice의 id·workspaceId·projectId·clientId·number·createdByMembershipId·createdByActorId·createdAt·companyId·recipientContactId·clientName·projectName·parties·branding·kind·repeatInterval·repeatUnit·repeatUntil·issued·due·note·taxId·currency·discountBps·taxBps·subtotalMinor·discountMinor·taxMinor·totalMinor·paidMinor·hideLogo·revision. paidMinor=0, revision=sourceRevision. 당시 표시값은 이미 D에 복사한 값이다 |
| items | position 순 1..100개. 3절 InvoiceItem의 부모 키 셋 외 전 열과 times(일반은 [], 시간은 1개 이상). times는 InvoiceTimeSnapshot의 W·P·D·itemId 외 전 열을 그룹 position 순으로 복제한다. 일반은 독립 서비스 사본, 시간은 원시 초·당시 요율·기록별 cent의 합이다. 표시 수량으로 역산 금지 |
| recipients | 선택 순으로 {id,name,email} 1개 이상. 같은 C의 잠근 현재 연락처에서 확정한 값. 당사자 기본 주소와 독립이며 이후 삭제·교체로 사본을 고치지 않는다. 시점 ID에는 현행 연락처 FK를 걸지 않는다 |
| files, selected | files는 아래 순서의 {slot,slotId,sourceRefId,refId,assetId,displayName,mediaType,sizeBytes} 배열. displayName은 첨부만 필수이고 나머지는 null 허용. selected는 선택한 원본 첨부 sourceRefId 배열이다. 전송 순서를 유지한다 |
| presentation | 현재 목에는 없고 공간 표현을 쓰지 않는 승인 규격에서 null. 사용하는 규격은 [표현 계약](../API-SPEC/INVOICE_API.md#invoice-actions)의 확인된 preview 투영만 동일 타입으로 고정. 양식이 요구하는 값이 더 있으면 규격 확정 전 차단 |

L의 열과 합쳐 재현한다. D의 불변 열만 참조하면 이행·양식 변경에 취약하고, 현재 기본값·회사·수행자 조회로 다시 조합하면 내용이 바뀐다. defaults 원문·receipt·사용자 자격·주소록 전체는 복사하지 않는다. 내부 사본을 외부 DTO로 직렬화하지 않는다. 업무 문구·표시 허용 금액·표시용 시간·승인된 이미지와 선택 첨부만 별도 허용 목록으로 내보낸다. 내부 ID·수행자·원시 메모·서비스 출처·숨긴 로고·비선택 파일·수신자 간 주소 노출 금지. 내부 자료로 동일 바이트 도달까지 증명하지 않는다.

- [자산](ASSET.md)에서 W·D의 ACTIVE HEADER/LOGO(CURRENT), BRAND(SNAPSHOT), ATTACHMENT(CURRENT, D.attachmentOrder 순)를 모두 대조한다. 슬롯별 앞 세 개는 0..1, 첨부 0..10. 저장본의 모든 파일에 같은 AssetObject를 가리키는 새 ACTIVE SNAPSHOT, ownerKind=DELIVERY, ownerId=L, boundRevision=0을 만든다. 새 refId=AssetLink.id, 단일 slotId=L, 다중은 해당 첨부의 안정된 슬롯 ID를 새 소유 범위에 복사한다. sourceRefId는 옛 링크 ID다. 제안과 같은 [DELIVERY 소유 ID 선점](ASSET.md#asset-delivery-owner)을 L 생성 전에 적용한다.
- files와 양쪽 링크의 일대일·순서·메타·보존 가능성을 검사한다. 04의 assetId, 10의 원 refId, 작업자가 읽는 새 refId는 교환할 수 없다. selected 중복·다른 소유·슬롯 거절. hideLogo면 어느 로고도 전송하지 않고 아니면 LOGO 우선, 없으면 BRAND다. HEADER는 별도다. lockAttachments는 자격이 아니다.
- 예약 취소·실패·재발송도 이전 링크를 지우지 않는다. 새 L마다 독립. 전송·재현용 승인 열람 종료 시 자산 port로 RETAINED, 보존 종료·미해소 시도/분쟁 없음 확인 후 RELEASED. ACTIVE/RETAINED가 하나라도 남으면 물리 정리 불가. 새 연결과 정리는 객체→링크 잠금 후 새 문장으로 전체 참조를 확인한다. 바이트 읽기 보호와 외부 저장소 불명·삭제 대사는 5-5를 적용한다. 일부 실패 시 접수 전체 rollback, 공급자 호출 없음.

**사본 대조와 비용**. 형식 판본은 언어를 포함한 한 가지 출력을 식별하고 배포 뒤에도 그 판독기·정적 자원·발신 경로를 보존한다. L의 전용 열이 제목·본문·일정·모드·행위자의 유일 원본이다. 중복 키 W/P/D·R은 사본 귀속, 금액은 재합산, recipients는 순서·고유 ID·당시 주소, 시간은 행 집합, 파일은 링크 집합을 각각 양방향 검사한다. 직렬화 직전과 INSERT 후에 고정 입력과 대조하고 이후에는 사본끼리 검증한다. 현재 바뀐 D와 내용 일치를 요구하지 않는다. 원 refId는 출처 기록으로만 남을 수 있다. 당시본과 열·파일이 다르면 사용 중단·복원 대사한다. 별도 해시만으로 두 원본의 일치를 증명할 수 없고 현 범위에 전자서명·도달 증명은 없다.

바이너리는 JSON에 넣지 않는다. 최대 13개 × 2,097,152 B의 보존 대상 중 실제 허용 이미지는 헤더와 표시 로고 각 하나 이하, 첨부는 selected 순서만이다. 첨부를 고르지 않아도 당시 원문 구성 대조를 위해 모든 링크를 독립 보존한다. 바이트 중복 저장은 없다. 시간 수·수신자 수는 항목 100개 제한으로 묶이지 않는다. Q-026에서 직렬화 UTF-8 바이트·행 수·잠금 수·메모리·처리 시간, Q-027에서 MIME 변환 후 한도를 검증해 경로별 지원 범위를 정한다. T1에서 사전 검사, T2에서 전체 크기·개수 재검사, 초과 시 자르거나 일부만 접수하지 않는다. 요청 본문 한도는 413, 승인 범위 밖의 서버 생성물은 503 SOURCE_NOT_READY다. 목록·이력 조회에서는 당시본 전체를 전송하지 않는다.

<a id="invoice-effects"></a>
## 10. 시간 충돌과 외부 처리

### 10.1 InvoiceDeliveryTime

| 열 | 타입 | 의미 |
| --- | --- | --- |
| workspaceId, projectId, invoiceId, deliveryId | ID 각각 | 불변 W·P·D·L. (L,D,P,W) → InvoiceDelivery(id,D,P,W) |
| timeEntryId | ID | 당시본에 든 원 시간. (timeEntryId,P,W) → TimeEntry(id,P,W) |

- PK(L,timeEntryId), 충돌 탐색 INDEX(W,timeEntryId,D,L). L당 0..N개. 시간 사본의 모든 times를 펼친 ID 수=고유 수=삽입 행 수이고 두 방향 차집합이 비어야 한다. 저장 후 변경 불가. 위치와 금액까지 다시 저장하지 않는다. 편집 가능한 InvoiceItem·InvoiceTimeSnapshot을 이 행의 FK 부모로 삼지 않는다. 원본 FK는 이행·물리 삭제 방어다. 청구 가능성·요율·작업·이름을 다시 판정하거나 billingStatus를 쓰지 않는다.
- [7.1](#invoice-atomic)의 두 int advisory 잠금을 10·11과 복구 writer 모두 같은 순서로 획득한다. 10은 잠근 D의 시간 사본, 11은 잠근 D 아래 불변 L의 전체 집합이다. 전부 획득 **후 별도 READ COMMITTED 문장**에서 DeliveryTime을 L,D,P,W로 Delivery에 결합해 W 일치, timeEntryId가 집합 안, D가 다른 행, cancelledAt IS NULL의 EXISTS를 검사한다. 11은 다른 D의 충돌 때문에 취소를 막지 않는다. 잠긴 D의 대상 L만 조건부 종료한다. 다른 D를 추가로 FOR UPDATE하지 않는다. FK용 시간 부모는 공통 순서로 KEY SHARE, 원본 변경용 배타 잠금으로 청구 점유를 대신하지 않는다.
- 다른 두 초안의 04는 모두 성공 가능하다. 아직 행이 없어도 A={x,y}, B={z,y}의 즉시/즉시·즉시/예약·예약/예약은 y에서 대기한다. 순서가 뒤집힌 동일 집합도 잠금 번호 순이다. 승자 commit 후 패자는 409, 승자 rollback이면 재검사 후 가능하다. A의 재발송은 새 L로 통과해도 B는 차단된다. A의 예약 취소가 먼저면 그 L 하나만 제외한다. A의 앞선 전달이 남으면 B는 여전히 실패하고, B가 먼저 검사했으면 취소 뒤 명시 재확인한다. 실행 선점은 취소를 막고 충돌을 유지한다. 단순 UNIQUE(timeEntryId)·문서별 UNIQUE만으로는 두 조건을 함께 만족시키지 못한다.
- 접수 전 거절·T2 rollback에는 L이 없다. 접수된 WAITING부터 UNKNOWN·RECEIVED·SENT는 모두 점유한다. **FAILED도 접수된 취소 아닌 사본**이므로 현재 기준상 남긴다. 미제출 확증은 D의 진행 차단을 풀 근거이고 다른 D의 재사용 허가와 구분한다. 원 D에서 재확인·재전달 가능하다. 접수된 실패본의 타 문서 해제는 근거가 없어 도입하지 않는다(Q-009·013·027). 예약 취소만 CANCELLED와 해제를 공동 확정한다.

실패를 이유로 타 D에 시간을 풀어 주는 예외는 S3-R01·S4-V05와 G61에 없다. 외부 호출 전 영구 차단·모든 허가 무효와 최종 거절 확증·접수 후 최종 미발송은 FAILED다. 일시 미제출 후 재대기하는 QUEUED도 같은 L로 점유를 유지한다. 같은 D에서 항목을 나중에 빼더라도 기존 L의 시간은 다른 D에 장기적으로 사용 불가할 수 있다. 이는 확인된 제한이다. 기존 미취소 기준을 바꾸려면 별도 업무 결정과 과거 충돌 재대조가 선행돼야 한다. 만료·증거 파기·파일 해제·명령 마감도 자동 해제 근거가 아니다.

### 10.2 InvoiceDeliveryAttempt와 처리권

| 열 | 타입 | 한글 설명·제약 |
| --- | --- | --- |
| deliveryId, number, claimVersion | ID, 수, 수 | L→InvoiceDelivery.id, 해당 L의 시도 순번과 획득 직후 처리 판본. W·D는 L에서 결정 |
| kind, result | InvoiceAttemptKind, InvoiceAttemptResult | SUBMIT 제출 또는 LOOKUP 대사. OPEN 진행, LOST 회수, UNCERTAIN 불명, NOT_SENT 확정 미제출, RECEIVED 접수, SENT 발송, FAILED 확정 실패 |
| claimedAt, leaseUntil, authorizedAt, endedAt | 시, 시, 시?, 시? | 획득, 소유권 마감, 제출 직전 단 한 번 허가, 종료/회수 |
| evidence, lateEvidence | 값?, 값? | 판정에 쓴 최소 증거와 회수·불명 뒤 지연 관찰. 해당 시도에서 최초 한 번씩만 채움 |

- PK(L,number), UNIQUE(L,claimVersion), 부분 UNIQUE(L) WHERE result='OPEN'. CHECK 두 수 양수, claimedAt<leaseUntil, OPEN만 endedAt·evidence 모두 NULL, 나머지는 둘 다 필수이고 endedAt≥claimedAt. LOST는 만료 이상, 일반 종료는 만료 전이다. authorizedAt은 SUBMIT에서만 [claimedAt,leaseUntil) 안, 종료 이하. SUBMIT에서 허가가 없으면 OPEN·만료 LOST 또는 localStop으로 확증한 NOT_SENT/FAILED만 가능하다. 허가 후에는 localStop으로 무제출을 판정하지 않는다. lateEvidence는 LOST·UNCERTAIN에 한정하고 SUBMIT이면 허가 필요. 1절 SQL NULL 규칙 적용. LOOKUP은 기존 L의 증거만 읽고 제출하지 않는다. OPEN은 result 변경 없이 한 번의 허가만 가능하며 종료 후 바뀔 수 있는 열은 미기록 lateEvidence뿐이다.
- 증거 v1={v:1,observedAt:UTC시각,kind:localStop/rejected/accepted/sent/timeout/expired/notFound/partial,reference:문 또는 null,messageId:문 또는 null}. 승인된 응답·조회·경로별 검증 근거의 보호된 참조만, 비밀/요청 원문 없음. accepted/sent·partial과 원격 거절은 reference 필수, localStop은 허가 전 차단, expired는 LOST, notFound·partial·timeout 단독은 결론 불가다. messageId는 검증된 상관 값만 허용한다. 관찰 시각은 로컬 DB 기록 시각이며 획득 이후, 일반은 종료 이하, 지연은 종료 이상이다. 상충·추가 증거는 원 시도와 연결한 필수 보안/대사 기록으로 보존하고 새 LOOKUP에서 검증한다. 마지막 도착 값 덮어쓰기 금지.
- 처리자는 pending 행을 인덱스로 소량 읽고 잠금 없이 후보만 고른다. 제출 자격을 확인할 때는 12절의 선행 부모부터, 결과만 처리할 때는 필요한 FK 부모부터 시작해 D→L→시도 순으로 잠근 뒤 상태·version·시각을 다시 검사한다. 획득은 attemptCount+1·version+1·lease 설정·nextCheckAt 제거와 새 OPEN INSERT 공동 확정. 한 L에 열린 SUBMIT은 IN_FLIGHT에서 정확히 하나, 열린 LOOKUP은 RECEIVED/UNKNOWN의 lease가 있을 때만 하나, 나머지는 0이다. 부모의 횟수·판본·lease가 열린 시도의 number·claimVersion·lease와 모두 같아야 한다. 종료·회수도 version+1로 lease를 지운다. 착수 전 두 증가분과 횟수 여유를 검사한다. 고갈이면 중단·대사하며 과거 번호를 재사용하지 않는다.

| 현재 → 다음 | 허용 처리와 확정 조건 |
| --- | --- |
| WAITING → CANCELLED 또는 IN_FLIGHT/FAILED | 영구 불가 확증은 다음 행과 같다. 공급자에게 미리 맡기지 않는 내부 예약만 지원. 11과 도래한 SUBMIT의 첫 잠금·CAS 승자가 결정한다. 시각이 지났어도 미착수 WAITING은 취소 가능하다. 작업자 지연을 실행 완료로 간주하지 않는다 |
| QUEUED → IN_FLIGHT | nextCheckAt 도래와 재인가 후 SUBMIT. 최초 즉시는 nextCheckAt=createdAt. WAITING/QUEUED에서 제출 전 영구 불가가 확증되면 필수 근거를 남기고 FAILED 가능 |
| IN_FLIGHT → RECEIVED/SENT/UNKNOWN/QUEUED/FAILED | 시도 결과와 함께 변경한다. 완전 접수, 완전 발송, 불명, 확증된 미제출 후 안전한 재대기, 확정 실패 순이다. 재대기는 같은 L·같은 키로만 가능하며 이미 착수한 예약은 WAITING으로 되돌리지 않는다 |
| UNKNOWN·RECEIVED → 같은 상태 또는 확증된 결과 | LOOKUP만 획득. 접수 근거가 있으면 RECEIVED를 유지하거나 SENT로 진행한다. UNKNOWN에서 접수가 확인되면 RECEIVED. 기존 접수를 지우고 재제출하지 않는다. UNKNOWN에서만 모든 제출이 무효라는 확증으로 QUEUED/FAILED 가능하다. 접수 뒤 최종 미발송이 증명된 경우는 아래 조건을 적용한다 |
| SENT·FAILED·CANCELLED | 종결 불변. 성공 후 반송/역순 알림은 발송 사실·입금을 되돌리지 않는다. 앞선 확증과 모순되는 관찰은 격리·대사한다 |

접수 뒤 모든 수신자에 대해 늦은 제출까지 포함한 최종 미발송을 공급자가 증명한 경우에만 접수 증거를 보존한 채 FAILED로 전이한다. 미확증이면 RECEIVED에서 제출 없이 대사한다. 해당 경로의 종료 판정·표시를 확정하기 전에는 Q-027에서 가동을 막는다. 일부 수신자만 성공한 결과도 통째 재제출하지 않는다. 수신자별 부분 처리만 가능한 경로는 원자적 일괄 제출/조회 또는 별도 분해 설계가 확보되기 전 금지한다. 접수 후 미발송 근거가 있는 경우 FAILED의 receivedAt·공급자 ID를 보존하고 새 경로로 자동 재제출하지 않는다.

1. **실행 자격**. 최초 접수·취소는 현재 로그인 O다. 별도 내부 서비스 자격으로 접수된 L만 실행한다. 승인된 위임 범위·유효시점, 원 계정 활성·같은 M/A·현재 N+O+J·P/C, 고정 주소의 계속 사용 가능성, 구독 카드, 사본·파일·규격을 다시 본다. 담당자 변경·회수·계정 정지·미확인 위임·카드 비활성/조회 장애에는 제출 중지, 새 주소나 발신자로 자동 치환 금지. 단순 세션 로그아웃과 업무 권한 회수는 다르다. 장기 위임의 로그아웃 효과·지연 허용·재개/최종 거절 근거가 미정이면 실행하지 않는다. 확인 중 WAITING은 취소 가능하다. 이미 발생한 외부 결과의 대사·기록은 사용자 세션과 독립된 제한 자격으로 계속한다. 계정·원 M/A를 조회하지 못하는 장애와 회수 확증을 구분한다. 실행 결과 확인은 서비스 전용 접근으로 기존 상관 ID와 증거만 조회하며 수신자 목록 재조회나 사용자 대리 로그인은 없다.
2. **제출**. OPEN 이후 필요한 파일만 매번 L 귀속·유효 처리권으로 인가하고 DB 밖에서 읽는다. 짧은 새 T에서 앞 자격과 상태·파일·시각·OPEN·아직 허가 없음·lease 잔여를 확인해 authorizedAt을 한 번 기록한다. 획득 T의 성공 응답을 받은 실행자가 직접 단일 허가 CAS 1행과 commit 성공 응답까지 얻었을 때만 호출한다. 다른 처리자가 DB의 OPEN·authorizedAt을 읽어서 허가를 이어받을 수 없다. 허가 commit 불명은 호출을 추측하지 않는다. DB 밖 승인된 routeVersion과 동일 dispatchKey, 동일 당시본으로 한 번 제출한다. 승인을 얻은 후 멈춘 구 실행자를 DB 잠금만으로 차단할 수 없다. 만료 직전 신규 호출 금지와 공급자 쪽 키·호출 유효시간·중복 억제 조건이 모두 필요하다. Invoices의 내부 메일 port 입력은 해당 L·routeVersion·dispatchKey·유효시한·감사 가능한 승인 발신자·허용된 수신 주소/제목/본문·렌더한 전달물과 선택 파일 스트림이다. 조회에는 같은 경로·상관 키와 검증된 공급자 ID만 쓴다. 두 출력은 결과 분류·최종성·제출 무효 범위·보호된 증거 참조·선택 상관 ID이며 자격과 공급자 전문은 저장하지 않는다.
3. **결과**. 상관 키·계정·수신 집합·증거와 OPEN·number·version·DB 실제 시각<lease를 재확인하고 시도·L·필수 이력, 종결이면 D까지 한 T에서 CAS한다. 획득 후 허가 전 사망은 만료 시 LOST 후 QUEUED, 허가 후 사망·제출 응답 소실·결과 commit 불명은 먼저 DB 재조회, 여전히 만료 OPEN이면 LOST→UNKNOWN이다. LOOKUP 회수는 기존 근거와 상태를 유지한다. 늦은 성공은 해당 시도의 증거만 추가하고 새 대사자가 재판정한다. 대사 중 중복·역순 관찰은 상관·최종성 대조 후 같은 결과를 다시 확정하지 않는다.
4. **복구 한계**. 불명·조회 단순 미발견·키 만료·접수 후 DB 장애는 미발송 증명이 아니다. 앞선 모든 허가의 늦은 제출까지 공급자가 거절한다는 최종 근거가 있어야 NOT_SENT로 재대기하거나 FAILED로 풀 수 있다. 일시 실패만 승인한 간격·상한 안에서 재시도한다. 만료·중단 때 UNKNOWN/RECEIVED는 nextCheckAt=NULL로 대사 대기, QUEUED는 다음 재검사 하한을 유지, 중복 억제/상관 조회·증거 검증·보존·경로 고정이 불가능하면 발신 중지. 공급자 교체나 복원 뒤 새 키 자동 발급 금지. 과거 외부 결과와 내부 대기열을 먼저 대사한다. 별도 외부 예약/취소 호출은 없다. 외부 취소 진행·불명 자료가 발견되면 이행 격리하고 완료 판정 없이 문서·시간을 풀지 않는다.

#### 시도별 증거와 재개 조건

| 마지막 확증과 OPEN 처리 | 허용 결과와 다음 행동 |
| --- | --- |
| 대기·아직 허가 전 | 일시 의존 장애는 획득 전이면 대기 유지, 획득 뒤면 localStop으로 NOT_SENT→QUEUED. 영구 불가와 무제출이 확증되면 FAILED. OPEN 전에는 가짜 시도 없이 보호된 근거와 L·D를 확정한다. 획득 이후에는 11로 되돌리지 않는다 |
| SUBMIT 허가 또는 그 commit 불명 | 허가권자만 한 번 호출한다. 허가 확인 실패 시 재호출하지 않고 행을 확인한다. 만료 OPEN의 LOST는 회수 사실뿐이다. 허가 열이 없을 때만 해당 제출이 없었다고 판정한다. 허가가 있으면 UNKNOWN에서 LOOKUP만 한다 |
| 일시 미제출·영구 거절 | 원격 rejected는 상관된 reference와 **이전 모든 허가의 기한 종료·무효화 및 수신자 전원 미발송 증명**을 검증한다. 접수 전 일시 미제출만 NOT_SENT→QUEUED, 최종 미발송이면 FAILED. 단순 4xx/5xx나 조회 미발견으로 전이하지 않는다 |
| accepted·sent | 전원 접수 이상이면 RECEIVED, 전원 발송 확증이면 SENT. 직접 SENT도 receivedAt을 같은 로컬 확인 시각으로 채운다. 첫 번호·접수 근거를 지우거나 다른 값으로 바꾸지 않는다. 실제 도달·열람·반송은 이 상태로 판정하지 않는다 |
| timeout·partial·notFound·상충 | UNCERTAIN으로 종료하고 L은 접수 확증이 있으면 RECEIVED, 없으면 UNKNOWN. 일부 성공·개별 불명은 전체 종결·재제출·부분 재시도 금지, 제한된 증거로 격리한다. 건별 처리가 필요한 공급자는 수신자별 키·결과·증거와 대사 단위를 재설계하기 전 활성화하지 않는다 |
| 늦은 결과 | 회수된 number의 관찰자는 같은 계정·경로·제출 키와 시도 귀속을 증명해 증거만 추가한다. 동일 참조는 무변경, 서로 다른 증거는 보호 기록에서 모두 보존한다. OPEN 보유자도 종결 전 모든 상충 근거를 다시 본다. 이미 종결한 행은 변경하지 않는다 |

- L→시도를 잠근 상태에서 OPEN INSERT와 종료·회수만 각 1회 version을 증가시킨다. 미착수 취소·확정 실패도 한 번 증가한다. 시도 번호는 1..attemptCount, 부모 전이와 OPEN 개수·lease·종류·허가·증거를 지연 검사한다. authorizedAt 갱신과 lateEvidence 추가는 시도 행만 CAS한다. nextCheckAt=NULL인 증거 대기도 새 검증 근거가 생기면 대사자가 제한 조회로 후보를 찾아 **새 LOOKUP 획득**부터 같은 검사를 한다. 별도 발신 권한이 생기지 않는다. 만료 전 처리와 회수의 조건은 서로 배타적이다. 시각 역행·횟수/판본 여유 부족·장기 장애는 자동 실행을 중지하고 대사한다.
- 허가 뒤 정지한 이전 실행자가 뒤늦게 네트워크를 사용할 수 있다. 공급자가 같은 불변 제출 키에 대해 동일 요청만 받아야 하고, 구 허가의 호출 마감 뒤에는 그 요청을 거절해야 한다. 경로별 중복 억제·증거 확인 기간이 지연/복원 구간을 덮지 못하거나 이전 허가의 무효를 증명할 수 없으면 새 제출과 실패 종결을 중단한다. 작업자 lease만으로 이 보장을 만들 수 없다. Q-027 승인 전에는 실제 경로를 열지 않는다.

<a id="invoice-payment-facts"></a>
## 11. InvoiceReceipt와 재무 무결성

| 열 | 타입·기본 | 의미·필수 조건 |
| --- | --- | --- |
| id, workspaceId, projectId, invoiceId | ID PK, ID 각각 | B, W·P·D. FK (D,P,W)→Invoice(id,P,W), C·번호는 D의 불변 열 |
| membershipId, actorId, recordedAt | ID, ID, 시 | 기록한 사람과 실제 기록 시각. 9.1과 같은 M·A FK·검사 |
| resultRevision, amountMinor, paidAfterMinor | 수, 긴수, 긴수 | 이번 확정 직후 R, 입금 cent, 그 시점 누적 cent |
| method, paidDate | InvoiceReceiptMethod, 일 | BANK 이체·CASH 현금·CHECK 수표·OTHER 기타, 실제 입금 달력일 |
| memo, notify, message | 문, 참, 문 | 외곽 trim한 메모, 고객 통지 희망, 희망 시 trim한 메시지(공란 가능). 실제 발송 없음 |

- CHECK resultRevision≥1, 1≤amountMinor≤paidAfterMinor≤99999999999, paidDate 1900..9998 및 recordedAt을 UTC로 본 일자 이하, 4절 문자 도구로 두 원문 저장 길이 0..5000·ECMAScript trim 결과와 동일, notify=false이면 message=''. 통화는 D의 USD 고정. UNIQUE(id,D,P,W)는 명령 결과 FK, UNIQUE(D,resultRevision)는 한 판본 한 입금과 상세 순서, INDEX(W,paidDate,id)는 장부 기간이다. 메모·동일 일자·금액 조합에 유일성 없음. INSERT 후 업무 UPDATE/DELETE 금지.
- **누적액**은 고객·프로젝트·상세 조회마다 하위 전체를 합산하지 않도록 D.paidMinor에 둔다. balanceMinor는 저장하지 않는다. paidAfterMinor는 이후 입금이 있어도 이전 201을 정확히 복원하는 누적 근거다. 첫 입금 뒤 04가 금지되어 totalMinor·부모·번호는 고정된다. 최초 부분 입금 당시 DRAFTED/SENT 구별은 아래 결과 열로 보존한다.
- D 배타 획득 뒤 별도 문장에서 기존 B의 SUM(amountMinor::numeric)(빈 집합 0)=paidMinor, resultRevision 순 누계=각 paidAfterMinor, 0≤paidMinor≤totalMinor, 상태 조합을 확인한다. 구독·예약·미결·양수 잔액 없음·기대 R 불일치에 쓰지 않는다. amountMinor≤totalMinor-paidMinor로 검사하고 B 삽입 → 같은 조건 UPDATE ... RETURNING 한 행으로 누적액·상태·R·수정 시각/행위자 변경 → 다시 합·상태·이력·명령 결과를 검사한다. 양의 잔액이면 이전 상태 유지, 양수 총액을 전부 받았을 때만 PAID. 0원은 미수 0, 입금 불가, 자동 PAID 아님.
- CHECK는 부모와 자식의 합을 보증하지 못한다. 허용 writer만 변경하고 부모 배타 선점, 최종 D·L·시간·입금·명령 결과 대응 및 누계 판정을 같은 T의 소유 모듈에서 강제한다. 별도 SQL의 OLD→NEW 제한과 **지연 constraint trigger**로 Invoice/Receipt/Delivery/DeliveryTime/DeliveryAttempt/Command 변경의 영향 D마다 commit 전 최종 상태를 다시 대조한다(이전 이력 파기는 대상 변경과 구별). 숫자·행 수·누계·상태·미해소 건수·시간 집합 불일치는 rollback이다. 대량 자료에서 중복 트리거 비용과 집합 검증 실행계획은 Q-026 측정 대상이다.
- 예: 4347에서 1000→(1000,3347), 3346→(4346,1), 1→(4347,0,PAID). 두 번째 뒤 2는 초과, 마지막 뒤 1도 불가. 1000 두 번은 별도 확인·새 R·새 키면 두 B다. 3000과 2000이 같은 R이면 하나만 성공, 재조회 후 남은 1347 또는 2347을 초과하는 상대 입력은 거절한다. 전액 두 건·부분과 전액도 동일하다. 상한 99999999999에서 전액은 가능, +1 불가. 입력 문법 상한 999999999999도 개별 문서 상한을 늘리지 않는다. USD 소수 두 자리까지 문자열 분해·정수 연산, JS/Prisma BigInt, PostgreSQL bigint 저장·numeric 누계, 개별 안전 정수만 JSON number, 전체 누적은 십진 문자열이다.
- **Invoices.ReadReceiptIncome**(주체,W,허용 P·C 또는 전체,입금일 범위/해당 B,읽기 context) → 권한 있는 B마다 {receiptId,invoiceId,number,clientId,projectId,paidDate,amountMinor,currency:USD}. Ledger는 [LEDGER-01 내부 원형](../API-SPEC/LEDGER_API.md#api-ledger-01)의 source=invoiceReceipt, sourceId=receiptId=B, day=paidDate, name=`Invoice {number}`, tax=null로 투영한다. FE 어댑터는 이를 현재 source=invoice와 수동 키와 구분되는 B 기반 표시 ID로 변환한다. N과 장부 열람·청구 J의 교집합, 개별 행도 동일 재검사. 메모·통지·개인 주소 없음. 수동 수입과 UNION ALL, 출처와 B로 식별하여 날짜·금액이 같아도 합친 한 행으로 줄이지 않는다. 수동 삭제는 서버가 현재 W의 수동 원본으로 확인한 키만 허용한다. 합성 행 ID나 B를 수동 키로 변환하지 않는다. 날짜·동률 ID의 안정 순서, 동일 허용 집합에서 페이지 전 합산, 이미 준비한 CSV는 변경하지 않는다. 별도 수동 INSERT는 중복, 비동기 복제는 지연·재처리 부담으로 제외한다. [5-25](LEDGER.md)에서 단건·기간의 두 투영을 적용한다. 입금일 양끝(장부 1900~2100)과 해당 USD만 선택하며 집계용 월·count·존재·가시성 검사는 같은 허용 집합의 query port에서 제공한다. HTTP는 sourceId로 B를 전하고 불필요한 고객·프로젝트 ID를 생략한다. 5-25 재대조 결과 기간 목록은 선택 경계(day,출처,ID)와 k+1 상한을 받는다. 동일 일자에 m_ 뒤면 모든 B, r_ 뒤면 더 큰 B UUID만 포함한다. 이전 날짜는 포함하고 이후 날짜는 제외한다. 전체 금액·건수와 권한 판정용 부모 범위는 경계 전에 집계한다. 단건은 해당 W/B·권한만으로 조회하며 화면용 합성 키를 직접 받지 않는다.
- 01 고객·프로젝트는 저장 당시 명칭과 부모 ID, 접근 가능한 **문서당 한 번**의 금액을 사용한다. Drafted 포함 전체에서 due<UTC 오늘의 차액만 overdue, 오늘 이후(오늘 포함)는 outstanding, paid는 전액 누적이다. 고객·프로젝트 개요의 두 잔액과 프로젝트 목록의 두 잔액 합, 청구 탭의 개별 차액을 구별한다. 시간 탭은 문서별 원시 초, dashboardFinance 미수는 표시 통화·발행 기간 안의 Sent만이다. 영수증·파일·시간·전달을 한꺼번에 JOIN하지 않는다. 정상 차액과 표시상 max(0,차액)을 구분하고 과거 초과·불일치는 격리한다. 5-29에는 인가한 D·번호·사건 ID·시각·A·실제 상태를 제공한다. 목의 전달 활동은 createdAt과 수신 이메일, 취소는 cancelledAt과 actorId=null을 쓴다. 운영 인계는 예약 접수와 취소를 L별 별개 사건으로 구분하고 즉시 발송 완료에는 SENT와 finishedAt만 사용한다. 확인 시각은 고객 도달 시각이 아니다. 원 의뢰자와 취소자를 바꿔 쓰지 않으며 활동에 이메일·입금 메모를 주지 않는다.

<a id="invoice-action-commands"></a>
## 12. 5-19의 명령과 원자성

### 기존 6절·7절의 확장

- InvoiceOperation에 SEND 즉시, SCHEDULE 예약, CANCEL_SCHEDULE 취소, RECORD_PAYMENT 입금 추가. InvoiceCommand에 deliveryId ID?, receiptId ID?, resultStatus InvoiceStatus?, dispatchRouteVersion 수? 추가(이전 행 기본 NULL). FK (L,D,P,W)→InvoiceDelivery(id,D,P,W), (B,D,P,W)→InvoiceReceipt(id,D,P,W). 원본→원장 역방향 FK 없음. 6절의 기존 두 동작은 네 열 모두 NULL, 기존 규격/기한/결과 유지. 아래는 추가 네 동작의 CHECK 분기다. 지문 규격은 신규 동작에 bindingVersion=2를 쓰고 기존 1 판독기를 병행한다. intentHash·PK·의도 잠금은 03·04와 동일하다.
- BOUND/CLOSED/APPLIED는 C,P,D·bindingVersion=2·양의 keyVersion·bindingHash 필수, capturedDefaults NULL. expectedRevision은 10·12에 R 필수, 11에만 NULL. BOUND만 executionHash. dispatchRouteVersion은 10의 BOUND에서만 양수 필수, 그 외에는 NULL이다. 새 10에는 R≤2147483645, 12에는 R≤2147483646을 요구하며 더 넓은 타입에서 증가를 비교한다. BOUND/CLOSED는 11만 대상 L 필수, 10·12의 L은 NULL, 세 명령 모두 B·결과 두 열은 NULL. APPLIED는 resultRevision·resultStatus 필수, 10·11은 L 필수·B NULL, 12는 B 필수·L NULL이다. 10·12는 기대 R+1, 10의 SEND 상태는 priorStatus, SCHEDULE은 SCHEDULED, 12는 잔액과 직전 상태에 따른 DRAFTED/SENT/PAID다. 11은 취소된 L의 sourceRevision+2와 priorStatus를 반환한다. 6절 기한·종결 CHECK를 함께 적용하고 RETIRED는 네 신규 열도 NULL이다. superseded는 10·12에서 명시 대체된 CLOSED만 true 가능하다.
- 기존 APPLIED 부분 UNIQUE(D,resultRevision)는 **operation<>CANCEL_SCHEDULE** 조건을 더해 교체한다. 취소는 다른 키로 이미 취소된 L의 결과를 확인할 수 있어 여러 명령이 같은 결과를 가리킨다. 실제 취소는 WAITING 한 행 CAS와 D의 해당 R 한 번으로만 발생한다. 10 확정의 L 및 12 확정의 B 각각에 APPLIED·해당 동작일 때만 부분 UNIQUE, 파기 뒤 재사용은 업무 행 불변성과 PK 거절 지문으로 차단한다. 취소 확인은 원 취소 사람·시각을 바꾸지 않는다. 추가 부분 인덱스의 SQL 조건은 `WHERE state='APPLIED' AND operation IN ('SEND','SCHEDULE')`의 deliveryId와 `WHERE state='APPLIED' AND operation='RECORD_PAYMENT'`의 receiptId다. 11의 여러 키는 L당 최초 업무 변경 1건과 각 요청의 결과 확인만 남긴다. 행 CHECK는 자기 열만 다룬다. 다른 행의 priorStatus·판본·잔액과 일치하는지는 T 마지막 집합 검사에서 확인한다. 10은 L의 W/P/D·M/A·mode·sourceRevision이 명령과 같아야 한다. 12도 B의 W/P/D·M/A·resultRevision을 대조한다. 11은 같은 D의 취소된 SCHEDULE과 원 취소 결과만 대조한다. 뒤에 확인한 사람이 최초 취소자일 필요는 없다.
- 6절 배열 규칙에서 입력/실행의 규격 문자열은 "2", op는 해당 네 값이다. 10의 executionHash 배열 끝에는 T1에서 서버가 선택한 dispatchRouteVersion의 십진 문자열도 넣는다. T2는 그 버전만 사용해 L.routeVersion으로 넘긴다. 경로 철회·교체로 동일 실행이 불가하면 제출하지 않는다. BOUND 종료와 함께 해당 열을 비운다. 클라이언트 결합에는 서버 경로를 추가하지 않아 변경 후에도 원문 대조가 가능하다. 입력은 10 [recipientIds,순서별 [name,email] 배열,subject,message,attachmentIds,표현 확인 [id,R] 또는 null], 11 [L], 12 [amount,method,paidDate,memo,notify,message]. 모드는 op에, D·기대 R(11 null)·대체 키 지문은 바깥 배열에 있다. 검증한 전송 원문을 사용한다. 12의 숨은 문구까지 최초 제출값에 결합하되 저장 정규화와 분리하고 지문 외 원문을 명령에 남기지 않는다. 원 규격·키 없는 요청 비교는 503, 이전 성공 확인은 비교 불필요한 결과 분기로만 한다.
- **두 T의 이유**. 입금·발송은 같은 금액·같은 수신자의 두 정상 요청도 존재한다. 성공만 남기면 최초 실행 rollback 후 다른 입력/동작이 같은 키를 먼저 쓸 수 있다. 11은 L 자체로 한 번만 취소 가능하지만 같은 요청 공간에서 다른 대상 선점과 결과 확인을 일관되게 막는다. T1 이전 미도착·검증 실패까지 결합했다고 보장하지 않는다. 외부 처리권은 10의 업무 접수 이후에만 존재한다.
- 10·12는 **확인된 BOUND**의 수정에 한해 7절 5번을 확장한다. 같은 W/M/A·원 로그인 세대·같은 D/기대 R에서 10↔10(발송↔예약 모드 전환 포함), 12↔12만 허용한다. 동작이 달라도 옛 op·버전·실행 지문·기한과 새 op의 전체 조건을 각각 검사한다. 주소 변경·자정 경과 등 이전 업무 입력의 재유효화는 요구하지 않는다. 10↔12, 문서·기대 판본 변경은 차단한다. a,b 의도 번호 정렬 후 a 종료와 b 결합을 함께 commit한다. a→c와 경합하면 한 번만, b→a 재사용 금지, b 자체 응답 유실은 b부터, 연쇄는 b→c만 허용한다. a 적용 선행이면 대체 거절이다. 11은 수정할 값이 없고 다른 예약은 독립 L이라 대체 없음. 최초 요청이 불명인 동안 수정안을 로컬 보존하되 새 키로 먼저 보내지 않는다. 설정과 달리 원치 않는 발신·입금이 먼저 실행되면 단순 재편집으로 복구할 수 없다.

### 실행 순서

1. 7절의 격리·하나의 TransactionContext를 적용한다. T1/T2는 각각 READ COMMITTED, 의도 배타 → 계정·자격 → W → M·사람 A → P·참여 → 필요한 C·선택 연락처 → 조건부 표현 → [구독 연결](PAYMENT_CONNECTION.md#card-port)(앞서 W 공유, PaymentConnection 행이 있으면 공유. 미연결 확인 전 D부터 잠그지 않음) → D → 항목·사본 → 원 시간 FK 부모 → 시간별 advisory → 신규 DELIVERY ID 선점 → L → 시도 → AssetObject·AssetLink → B → 사용자 기기·세션 → 명령 행·이력 순이다. 같은 종류는 합집합 PK 순, 읽기 FOR SHARE·변경 FOR UPDATE 처음부터 획득, 시간 FK 예외는 10.1이다. 신규 참조를 쓰는 10 T2는 원 링크를 읽기만 해도 [자산 순서](ASSET.md#asset-delivery-owner)에 따라 대상 AssetObject를 처음부터 배타로 잡는다. 11의 L은 D 아래 먼저 읽고 최종 잠금 뒤 다시 대조한다. 새로운 FK 부모도 선점한다. 담당자 부재는 고객 C, 수납 관리 행 부재는 W 잠금으로 보호한다. 검증할 담당자나 활성 카드가 없으면 이를 요구하는 동작은 실패한다. 구독형의 수납 연결 격리·손상은 조회 실패(503), 확인된 미연결·Off는 비활성(409)이다. 격리 선행이면 신규 제출 허가를 막고 허가 선행이면 기존 증거 대사를 유지한다. 결과 재생·대사를 위해 현재 카드를 요구하지 않는다. 회사·기본값·서비스·준비 행은 새로 읽지 않는다. 접근 변경자 W 배타, 일반 업무 W 공유다. 문서 간 전체 직렬화나 역방향 잠금은 없다.
2. T1은 구조·현재 접근과 기존 키를 먼저 판정한다. 02 결과는 공유 의도 잠금, D와 필요한 L/B·자격·명령을 같은 순서로 잠근다. APPLIED는 현재 작성 가능 상태·카드·파일·주소·오늘을 재요구하지 않는다. 원 키가 있으면 입력 결합은 보존 규격으로 비교한다. 새 규격의 경로·표현 검사는 신규 실행에만 적용한다. 새 입력은 대상·R·상태·형식·관찰값과 실행 전제를 사전 확인하고 최초 유효 결합만 남긴다. 결합 전 선행 오류는 행 없음, commit 뒤 T2 실패는 BOUND다. T2는 키부터 다시 얻어 실행 문맥·최신 접근과 **모든 업무 전제**를 잠금 아래 재검사한다. 옛 결합 불변, 새 의도 자동 생성 금지.
3. **10**은 저장 항목·합계·미입금·같은 C/P와 수신자·구독 카드·표현·시간 충돌·저장 파일을 검증한다. L·새 참조 ID를 마련하고 불변 당시본·L·시간 행·독립 참조를 구성한다. D가 기대 R이고 미해소 선행 건이 없는 조건에서 SEND는 상태 유지, SCHEDULE은 SCHEDULED로, 모두 R+1. 첫 L은 QUEUED 또는 WAITING이다. 날짜는 최종 DB 시각에서 UTC 오늘과 다시 비교한다. 현재 채택한 목 예약은 저장 issued의 UTC 자정이다. 실제 시각 규격은 Q-002·015·027 승인 전 비활성이다. 다른 시간대를 채택할 때는 IANA·DST 중첩/공백·지연 규격의 버전과 접수 시 계산한 instant를 고정할 수 있어야 한다. 브라우저나 사용자 변경으로 재산출하지 않는다.
4. **11**은 W/P/D/L과 SCHEDULE만 받는다. 이미 CANCELLED면 과거 결과만 결합한다. 그 외 WAITING·무시도·미취소·D=SCHEDULED·R=sourceRevision+1을 잠금/실제 version CAS로 확인해 CANCELLED와 취소자·시각, priorStatus 복귀·R+1, 그 L만 충돌 제외를 함께 확정한다. 대상 불변과 조건식으로 충분해 클라이언트 판본은 없다. 더 최근 예약·다른 L·이미 실행된 호출을 건드리지 않는다. 예약 실행은 같은 D·L 순서다. 실행이 먼저면 409, 취소가 먼저면 작업자 CAS 0으로 호출 없음.
5. **12**는 11절의 단일 누계 처리다. 공통으로 D의 R·상태·금액·현재 미해소 조건을 일치시킨 1행 변경, 변경 근거와 필수 보안 이력, APPLIED·결과를 같이 확정한다. 무변경 취소 확인은 D 갱신·업무 사건을 반복하지 않는다. 04·10·12와 예약 취소 뒤 새 입력은 먼저 확정한 R을 다시 읽어야 한다. 보내기 선행이면 입금·편집 차단, 입금 선행이면 발송·편집 차단, 편집 선행이면 이전 나머지 요청은 충돌이다. 취소 전 열린 입금이 새 R로 자동 적용되지 않는다.
6. **처리자**는 의도·사용자 세션이 없는 별도 T들이다. 10.2의 허가까지 필요한 현재 부모를 같은 순서로 잠근다. 결과만 기록할 때는 필요한 FK 부모→D→L→시도→이력, 점유 집합을 변경하지 않는다. 처리권 획득·회수·중간 결과 확정은 D.R을 유지하고 L.version을 증가시킨다. 시도 안의 제출 허가·지연 증거 추가는 L.version을 변경하지 않는다. SENT/FAILED일 때 D가 접수 직후 상태·R일 때만 SENT 또는 priorStatus로, R+1과 처리 결과를 함께 확정한다. D.updatedByActorId는 요청 당시 A의 보존 FK를 가리킨다. 결과 T에서 D보다 앞서 그 FK 부모를 KEY SHARE로 보호하되 권한이 회수됐다고 이미 발생한 외부 사실을 버리지 않는다. 결산 기록에는 원 계정의 재로그인·재활성화를 요구하지 않고 필수 이력에 실제 기계 처리와 원 의뢰를 분리한다. 취소·입금은 현재 A다. 시계 역행·상태 불일치는 쓰기 중단·대사한다. 02는 D.R 외 미해소 L의 id·version도 최종 재검사한다. D에서 5-19가 바꿀 수 있는 열은 status·revision·updatedAt·updatedByActorId, 12만 추가로 paidMinor다. OLD→NEW에서 R+1과 시각 비역행을 검사한다. 10 접수는 미입금에 한정하고 12의 부분 입금 후 추가 수납은 허용한다. SCHEDULED이면 미해소 SCHEDULE 정확히 하나, 미해소 SEND이면 D.status=priorStatus, 두 경우 D.R=sourceRevision+1·paidMinor=0이다. 처리 종결과 최초 취소는 L.version도 정확히 한 단계 전진하며 WAITING 취소는 version=0·attemptCount=0이어야 한다.
7. 사용자 쓰기는 7절 8~9번의 마지막 DB 실제 시각·실행 지문·기한·현재 자격 검사, 대기 중 회수 및 1행 CAS를 적용한다. timeout·교착·판본 실패·부분 INSERT 실패는 해당 T 전체 rollback, 일시 장애만 제한 재시도, commit 불명은 새 연결의 원 키 확인이다. 외부 호출을 T 재시도에 포함하지 않는다. BOUND는 원 기한까지, 영구 판본 선점이나 이미 실행된 취소 불가 확증은 다시 잠가 CLOSED, 단순 일시 실패는 닫지 않는다. 결과 파기와 조회도 같은 키로 직렬화한다.

#### 실행 순서의 예외와 확인 지점

- 현행 BE의 쓰기 어댑터는 timeout만 전달한다. 도입 때 [READ COMMITTED의 문장별 가시성](https://www.postgresql.org/docs/current/transaction-iso.html#XACT-READ-COMMITTED)을 쓰기·결과·처리자 T 각각에 명시하고, 잠금 뒤 새 SQL로 읽는다. 같은 T 안의 public port는 전달된 TransactionContext 필수다. 기본 client로 대체하거나 별도의 중첩 T를 열지 않는다. 일반 조회는 7절의 짧은 REPEATABLE READ 뒤 새 인가 T, 키 조회는 앞의 잠금을 쓰는 단일 T다.
- T1은 D와 읽을 부모를 공유, T2는 변경할 D를 처음부터 배타로 얻는다. 11에서 취소된 L의 새 키 확인도 먼저 D를 잠그고 같은 대상인지 다시 본다. 키를 잠근 뒤 원 대상과 새 대상의 접근·참조 집합을 미리 계획한다. 앞선 잠금이 빠졌으면 승격·역순 획득 없이 rollback한다. 11과 12에는 발신 파일이나 표현 잠금이 없다. 11은 해당 L의 충돌 집합, 12는 B 누계만 필요하고 구독 거절 때만 연결을 확인한다. 10과 11의 시간 잠금은 실제 점유를 만들거나 해제하는 T2에서 필수다. T1의 중복 탐색은 실패를 앞당길 뿐이다. 09와의 공유 잠금은 표현을 쓰는 10, 02의 현재 표현 확인에서만 필요하다. 카드·표현·자산 변경자와도 부모 순서를 맞춘다.
- 최초 키만 T1에서 결합한다. 잠금 전 도착 순서는 성공 순서를 정하지 않는다. a→b가 a→c와 경합하면 a의 CLOSED를 다시 읽은 패자는 새 BOUND를 만들 수 없다. a→b와 b→a는 동일 잠금 순서이고 한 번 사용한 새 키는 최초 결합과 일치하는 재생만 가능하다. 이전 T2가 a를 선점했다면 b는 409, b 교체가 먼저면 a의 늦은 실행은 409다. b가 이미 결합됐다면 a가 파기됐어도 b의 원 지문(이전 키 포함)으로 대조한다. a만으로 b의 상태를 추정하지 않는다. 미관찰·다른 세대·키 유실은 교체 근거가 아니다.
- 접수 직전 R=r이면 접수 commit 뒤 장기 DB 잠금 없이 D는 미해소 조건으로 r+1에 머무르며 같은 L에 대한 **최초** 취소 또는 종결 확정만 r+2다. 예컨대 R7의 Sent→예약 R8→취소 Sent R9→새 예약 R10 뒤 옛 취소 결과는 여전히 R9다. 다른 키의 동일 취소 확인에는 L·D 변경도, 취소자 재지정도 없다. 다른 명령은 현 R로 새 결합해야 한다. D의 미해소 상태, L의 priorStatus·sourceRevision, B 누계와 명령 결과를 [행별 지연 검사](https://www.postgresql.org/docs/current/sql-createtrigger.html)한다. 직접 쓰기 권한을 닫고 최종 집합에서 OLD·NEW 양쪽 귀속을 검증한다. 최초 전이 때 대응하는 명령·필수 이력 한 건을 요구하되 파기된 명령의 영구 존재나 과거 결과와 최신 D의 동일성은 요구하지 않는다.
- 입금 전후의 누계는 D별 `sum("amountMinor"::numeric) over (partition by "invoiceId" order by "resultRevision" rows unbounded preceding)`로 모든 B의 paidAfterMinor와 비교한다. 시각·입금일·UUID가 순서를 대체하지 않는다. 새 B는 OLD.paidMinor+이번 금액=NEW.paidMinor=새 누계, NEW.revision=B.resultRevision=OLD.revision+1, 기록자·시각과 수정 근거 일치가 필수다. B가 늘지 않는 변경은 누적액 불변이다. 부분 입금 이후 같은 D에 허용되는 다음 변경은 새 입금뿐이다. 이행도 동일 누계와 선행 상태·판본의 근거가 없으면 격리한다.

### 이행·보존

기존 Prisma에 해당 writer는 없다. 5-17 부모·시간·자산·접근 키 검증 → 신규 enum과 기존 operation 확장(새 enum 값 사용 전 migration commit) → Delivery·Receipt → DeliveryTime·Attempt → Command 선택 열·CHECK·부분 UNIQUE 교체 → 상태 제한·권한·검증기 순서다. 필수 FK 순환 없음. 원장 확정 전 대상 행이 존재한다. Prisma relation·비부분 키와 수동 SQL의 부분 인덱스·CHECK·전이·지연 검사 및 enum 값 한글 설명을 구분하고 8절의 한글 `/// 기능 :`와 실제 COMMENT ON TABLE/COLUMN/TYPE·catalog 대조를 적용한다.

구 소비자/처리자 쓰기 중지, 기존 03·04의 미결·거절 지문과 이전 판독기를 보존한다. 공간별 D·판본·당시 파일·주소·시간 집합·취소·실제 제출 증거·입금 개별 ID·합계·장부 출처를 건수/차집합/금액으로 양방향 확인한다. 목 ID나 Scheduled/Sent 플래그로 외부 성공을 만들지 않는다. 후발 자료의 원본 사본 누락·과거 중복 점유·receipt 없는 누적액·초과 입금·불명 취소·처리권 복원은 해당 쓰기와 발신을 격리한다. 손실 없이 복원·대사 가능한 단위만 재개한다. 외부 효과 전에는 호환 reader로 전환 철회, 이후에는 송신 중단·과거 경로 확인·전진 복구한다. 세션 로그아웃·소속 회수·사용자 삭제 요청·구 CASCADE로 이력을 지우지 않는다. FK RESTRICT와 상위 삭제 순서·비식별화, 주소·메모·증거 보유 근거는 Q-005·026·027이다. 단기 결과 파기와 업무 사본·보안 증거·입금 원본은 수명이 다르다. 보존 충돌을 자동 삭제나 사본 변경으로 해결하지 않는다. 공간 내 당사자·수신자·업무 파일과 이력은 전송/저장 시 보호하고 키를 분리한다. D09의 외부 결과·입금 사실과 원 명령의 단기 보존 지문은 승인된 역할만 조회한다.

## 13. 3차 재검토 · 준비 출처와 전달·입금 집합 (draft)

1. 04가 참조하는 06 준비본마다 **그 행의** W/M/D·발급 intentHash·버전과 PREPARE 동작으로 원 실행 지문을 검증한다. 현재 EDIT의 키·이전 준비의 키를 대입하지 않는다. 발급 당시와 같은 실행 세대 및 M 판, 현재 원본 접근, D 판과 마감을 다시 본다. 06의 previous도 각각 같은 검사다. 동일 D의 저장 항목 유지에는 준비 키를 다시 요구하지 않는다. 준비/편집 키 잠금의 역순 추가 없이 필요한 준비 행을 정본 순서로 보호하고 최종 판정 전까지 유지한다. 기한이 지난 준비는 신규 반영 금지, **이미 성공한** 04의 최초 확인에는 필요 없다.
2. [공통 DB04~06](COMMON.md) 방식으로 03 번호 증가와 D 판 0, 04 잠근 기존 ID와 실제 삭제·생성·위치 이동·표현·시간 출처·독립 첨부 슬롯, 10 L의 원 D·접수 판·수신자·첨부·시간 집합을 각각 양방향 대조한다. FK가 가리키는 시간 ID가 존재해도 다른 그룹이나 문서의 초·요율을 붙일 수 없다. 다른 D가 같은 시간으로 대기하면 점유 잠금 뒤 새 문장으로 판정한다. 예약 취소가 먼저 확정되면 다른 미취소 전달도 검사한다. 허가된 시도의 미발송 확인·FAILED만으로 점유가 풀리지 않는다.
3. 위임 접수와 최초 제출 허가 사이의 차단선과 접근 이력을 확인한다. 위임 지속·미발송에 대한 근거 부족은 신규 실행을 막는다. 11은 원 예약이 취소 가능한 경우의 전이 한 번만 D에 반영한다. 확인만 한 K를 추가 취소나 시도 종결로 세지 않는다. 실행/대사/결과 조회로 시점 사본을 다시 만들지 않는다.
4. 12는 잠근 기존 D·B와 신규 B 한 건에 대해 **기존 B 불변**, 같은 W/P/D·통화, 새 판과 누계·잔액·상태·입금자·이력·원 결과까지 대조한다. 부분 입금도 D 판이 증가하고 편집은 잠긴다. 검산·복구 시 B별 resultRevision 순으로 numeric 누계와 최초 결과를 비교한다. 중간 번호는 다른 D 변경도 가능하므로 입금만 연속이라고 강제하지 않는다. 판별 실변경 근거와 실제 INSERT 키가 다르면 같은 합계라도 실패다. RETIRED 뒤에도 최소 전이 증거로 검산하며 장부 읽기가 입금·수동 수입을 쓰지 않는다.

**정밀도 경계의 추가 검산**. 시간 원본에서 최대 요율 999999999 cent/h일 때 32425917349초는 9007199254603912 cent로 안전 정수 이내지만 청구 상한을 넘는다. 1초 더하면 9007199254881690 cent로 시간 원본부터 초과다. 수동 입력은 이보다 먼저 35999999초 한도를 적용한다. 999999999.9999개와 999999999.99 USD는 각각 문법상 통과하나 일반 행 계산값은 99999999998990000000 cent다. 중간 곱이나 결과를 먼저 bigint에 넣지 말고 numeric/BigInt에서 행 한도로 거절한다.
