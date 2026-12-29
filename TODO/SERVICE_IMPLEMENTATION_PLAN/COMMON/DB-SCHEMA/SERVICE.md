# SERVICE · 서비스 원본과 공간 분류

2026-12-26 KST · **5-13 별도 검토·보완 완료** · draft · [담당 단위](../../DETAILED_DESIGN_PLAN.md#unit-5-13) · [API 01~06](../API-SPEC/SERVICE_API.md) · [작성·자체 점검](../../EXECUTION_PLAN.md#stage5-13-draft-20261226) · [별도 검토](../../EXECUTION_PLAN.md#stage5-13-review-20261226) · [전환 조건](../../OPEN_QUESTIONS.md#service-5-13)

<a id="service-ownership"></a>
## 1. D07의 소유권과 자료 출처

[DB01~08](COMMON.md) 적용. Services가 한 공간에서 다시 골라 쓰는 단가 원본, 분류와 변경 결과를 소유한다. 문서에 옮기는 순간의 값과 문서의 후속 편집·전달본은 Proposals 또는 Invoices 소유다. 제안·청구 모듈에는 [선택·복사 경계](../API-SPEC/SERVICE_API.md#service-documents)만 제공한다.

| 근거와 수명 | 선택 | 읽기·쓰기 |
| --- | --- | --- |
| SVC-001~003 · 공간 W 한 곳에 서비스 0..N, 분류 0..N | 신규 ServiceCategory, Service. 미분류 허용, 분류 하나에 여러 단가, 마지막 서비스가 떠나도 재사용. 서비스별 별도 가격표·통화표·태그 연결표 없음 | 01 목록·선택, 02 단건, 03/04 명시 저장, 05 원본 종료, 06 분류 확보와 독립 생성 |
| SVC-003 · 카탈로그의 한 양식을 여러 공간에 여러 번 적용 | 배포되는 불변 자료와 서버 검증용 CatalogReader. 업종·템플릿·복사 작업 테이블 없음. 한 번에 서비스 한 건이 결과이며 분류와 판본을 원본에 기록 | 탐색은 정적, 06만 명령. 공급 내용 승인과 서비스 복제 정책을 분리 |
| SVC-002/003 · 같은 입력의 새 요청과 네트워크 재시도 구별 | 신규 ServiceCommand. 5-6~12의 의도 결합·만료 방식을 사용한다. 단일 결과와 삭제를 같은 권한으로 확인하므로 한 원장으로 충분하다. TimeSaveCommand의 실행 ID, TaskApplyResult의 순서별 N건, 다른 모듈의 FK·저장소는 공유하지 않는다 | 01 result, 03~06. 업무 이력과 수명이 다르다 |
| PRO-002·INV-003 · 문서 항목 0..N에 출처 0..1 | 서비스에서 문서 역참조나 live 가격 전파 없음. 기존 Workspace(W)·WorkspaceMember(M)·사람 Actor는 [5-4](WORKSPACE_TEAM.md)의 공개 경계로 참조, User·로그인·개인 설정·회사 기본값은 원본 열로 중복하지 않음 | 제안 추가는 같은 T에서 검증·읽기, 청구 선택은 편집 초안 인계. 어느 쪽도 03~06을 호출하지 않음 |

### 승인된 카탈로그 판본

[service-seed.ts](../../../../FE/user-web/src/features/services/data/service-seed.ts)의 목 공간 초기 자료(서비스 10개, 분류 4개)와 serviceTemplates의 원본 10개는 별개다. 업종 선택 14종 중 현재 값이 있는 업종은 5종, 출처 분류 6종이다. Architecture 업종에 서로 다른 분류가 있고 Product의 여러 양식은 product-management 하나를 쓴다. 업종은 탐색 조건, 분류는 복사할 공간 사전의 근거다. 지역화한 업종·단위 문구, 배열 위치, 이름은 식별자가 아니다.

- 제공 허가를 확인한 한 배포 산출물에서 FE 정적 목록과 BE 전용 읽기 adapter를 만든다. 서로의 소스나 목 store를 import하지 않는다. 필수 manifest는 `catalogVersion`(재사용 금지 소문자 표준 UUID), 순서 있는 `industries[]`(유일 업종 키와 세 언어 표시 키), `templates[]`. 각 항목은 `id`(`service-template:` 뒤 ASCII 소문자·숫자·하이픈 1~128자, 배포 자료용 기술 한도), `industry`(같은 판본의 업종 키), `name,description,priceMinor,currency,unit`(서비스 저장 규격), `category:{sourceCategoryId,name,color}`(2절 규격). 번역 UI와 분리해 원문 그대로 공급한다. 정적 자원에 공간별 데이터·권한·비밀을 싣지 않는다. 번들 열람 자체를 비밀 보호 수단으로 보지 않는다. 정적 배포가 불허된 자료는 제공하지 않고 인가된 별도 공급이 필요한지 Q-023에서 재판정한다.
- 승인 담당이 새 묶음마다 UUID를 한 번 발급한다. 릴리스 기록에서 판본→불변 산출물·무결성 검증값·사용 승인/철회·유효 구간을 관리한다. 기존 ID에 다른 내용 배포, 같은 양식·분류 키의 의미 재할당은 금지한다. 키·중복 JSON 필드·업종 참조·단가 범위와 통화·단위·원문 길이·같은 출처의 명칭/색 일치를 검증하고 FE와 BE를 **같은 승인본**에서 공급한다. 서명 또는 신뢰할 배포 경로의 검증값과 대조한다. 브라우저가 보낸 내용이나 해시로 승인하지 않는다. 판본·키 대응과 복원 근거는 사본·결과 대사에 필요한 동안 유지한다. 콘텐츠 자체의 보관·제공 가능 범위는 Q-023을 따른다.
- **배포 전환**. 현재는 운영 편집·공간별 변형이 없고 사본은 원본과 독립이다. 양식별 DB와 추가 목록 API가 필요하지 않다. 06의 신규 실행에만 활성본 하나를 적용한다. 동일 판본 코드 롤링 배포에는 중단이 없다. 자료 교체는 새 판본을 먼저 준비하고 읽기 검증한다. 신규 결합과 BOUND 재개를 포함한 06의 모든 실행 경로를 기존 승인 묶음에 고정하고 구 실행자의 신규 진입을 닫아 진행 중인 T1·T2가 commit 또는 rollback할 때까지 기다린다. 차단 시 아직 실행하지 못한 새 결합·재개는 503 WRITE_FAILED다. **미확정 BOUND나 열린 브라우저가 전부 사라질 필요는 없다.** 구 실행자가 다시 T2에 들어갈 수 없음을 확인한 뒤 새 묶음만 실행 가능한 대상으로 전환한다. 전체 앱 교체나 01~05·기존 확정 결과의 중단은 요구하지 않는다.
- 판본별 정적 URL을 분리한다. 전환 직전 확정된 결과는 그대로 복구한다. T1 후 전환된 BOUND는 T2에서 409 CATALOG_CHANGED, 구 판본이 영구 종료됐음을 확인해 미적용 마감한다. 롤백도 이전 내용을 **새 판본**으로 재승인해 구 의도를 되살리지 않는다. 긴급 철회는 배포와 06 접수를 먼저 차단하고 진행 T의 결과를 대사한다. 기수신 콘텐츠의 원격 회수는 보장하지 않는다. 노드별 임의 활성화, 무결성·권한·배출 여부 불명은 실행 차단 사유다. 이 제어가 불가능하면 확정 전에 공동 활성 판본의 원자적 확인 수단을 다시 정한다. 시간차가 있는 노드별 환경값만으로 허용하지 않는다. 장기 보류된 결합은 내부 마감 절차로도 종료한다. 전환 불명 중에는 새 복사를 차단하고 판본 변경을 이유로 미리 닫지 않는다. 임의 노드에 남은 구 실행자가 트래픽 복구·재기동으로 다시 접수할 수 없도록 배포 계층에서 이전 실행 경로를 제거한 뒤 전환한다.
- 신규 공간은 확인된 공급 자료가 없으면 서비스·분류 모두 0건으로 시작한다. 빈 목록에서도 03 미분류·06 최초 공급 가능. 가입이나 첫 GET에 표본을 심지 않는다. 기존 공간은 검증된 사전만 6절로 이행한다. 현재 시드의 Design과 같은 출처를 확인한 행은 재사용한다. 명칭만 같은 독립 분류는 병합하지 않는다. create-service-store의 empty 시나리오는 목 쓰기까지 실패시키는 검수용 분기다. 실데이터 0건에는 이 제한을 이식하지 않는다.

<a id="service-schema"></a>
## 2. ServiceCategory · 공간에서 재사용하는 단가 분류

아래 모델·열 이름이 각각 Prisma와 PostgreSQL 인용 테이블·컬럼명이다. 표의 제목·의미가 한글 주석 원안이다. `?`만 nullable·기본 NULL, 그 외 NOT NULL이며 명시한 기본값 외에는 서버가 넣는다. ID=String @db.Uuid / uuid, 문=String / text, 수=Int / integer, 긴수=BigInt / bigint, 시=DateTime @db.Timestamptz(3) / timestamptz(3), 지문=String @db.VarChar(64) / varchar(64) 소문자 16진 64자리. 열거형은 같은 이름의 Prisma/PG enum이다. ID PK는 서버 발급 UUID v4, W는 workspaceId. 모든 W는 Workspace.id FK, 신규 FK **ON DELETE RESTRICT / ON UPDATE RESTRICT**. 시각은 잠금 후 DB 실제 시각을 ms로 읽은 UTC instant다. 사건 순서는 판본으로 판단한다. 만료는 transaction 시작 시각으로 판정하지 않는다. 날짜 전용 업무일은 없고 현지 표시만 IANA 시간대와 locale을 적용한다.

| 컬럼 | 타입·기본 | 의미·검사 |
| --- | --- | --- |
| id, workspaceId | ID, ID | 공간 내 실제 분류 PK, 소유 공간. UNIQUE(id,workspaceId)는 참조 대상 |
| sourceCategoryId | 문? | 승인한 원본 분류의 변경 불가 키. `^[a-z0-9-]{1,128}$`(인덱스 가능한 배포 키) 전체 일치, PG COLLATE "C". NULL은 출처 없는 **확인된** 독립 기존 분류에 한정. 모호한 매핑을 NULL로 무마하지 않는다 |
| name, color | 문, 문 | 공급 당시 비공백 원명과 표시용 # 뒤 6자리 ASCII 16진 색. 예 Product Management, #eb8b32. 사용자 색 편집 없음 |
| displayOrder, createdAt | 긴수 기본 nextval, 시 | 공간 사전 표시 순번(양수 CHECK)과 최초 확보 시각. 재사용 때 덮어쓰지 않는다 |

- 비부분 UNIQUE(workspaceId,sourceCategoryId)는 PostgreSQL 기본 NULLS DISTINCT로 출처가 있는 공간·키 쌍만 하나로 제한한다. 부분 UNIQUE를 추가하거나 이름·색·업종을 묶지 않는다. UNIQUE(workspaceId,displayOrder)로 01의 원래 순서 조회. 이행 후 06에서만 새 행을 추가한다. 독립 분류 여러 개의 NULL은 서로 충돌하지 않는다. 이름·색은 승인 자료의 trim된 비공백·색 형식을 DB CHECK로도 제한한다. 같은 출처의 새 표기·색은 기존 사전을 소급 변경하지 않는다.
- **ServiceLibraryOrderSeq**는 Services 전용 bigint 시퀀스 후보 하나다. 양 표의 displayOrder에 동일한 nextval을 쓰고 1부터 양수, CACHE 1, NO CYCLE. 표별 목 배열의 등록 순서를 유지하며 두 표 사이의 순번 비교·노출은 없다. 생성 순서는 할당순이고 동시 commit 순서를 약속하지 않는다. 수정·삭제로 재번호를 매기지 않는다. UUID 동률 정렬로 기존 선택지 순서를 바꾸거나 max+1로 최초 동시 작성자를 충돌시키지 않는다. 실패·재시도 공백 허용. 고갈·복원 역행 시 쓰기를 막고 두 표의 최댓값과 기존 고수위를 모두 초과하도록 복구한다. 소속·시간·템플릿 변경 판본과 무관하다. 두 목록 모두 현재 배열 순서를 쓰므로 createdAt 동률·시계 역행과 UUID 임의 순서로 대체하지 않는다. 두 독립 시퀀스도 가능하나 교차 순서 비교가 없고 발급 비용을 별도 측정한다. 공유 시퀀스는 두 표 중 어느 열에도 OWNED BY로 종속시키지 않는다. 이행 시 공간·표 안의 기존 순서대로 한 번만 배정하고 쓰기 중 setval·TRUNCATE로 되감지 않는다.

## 3. Service · 문서 작성 전에 선택하는 독립 단가 원본

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| id, workspaceId | ID, ID | 단가 PK와 공간. UNIQUE(id,workspaceId)로 같은 공간의 결과만 연결 |
| categoryId | ID? | 현재 공간 분류. NULL이면 미분류. (categoryId,W) → ServiceCategory(id,W) MATCH SIMPLE, W 자체는 필수 FK |
| name, description | 문, 문 | trim한 이름 1~200, 원문 설명 0~10000. 설명 없음은 빈 문자열. 03/04 입력 또는 06 원본 |
| priceMinor | 긴수 | 통화의 1/100 단위 비음수 정수 0~99999999999. 공란·미설정 sentinel 없음 |
| currency, unit | ServiceCurrency, ServiceUnit | USD 미국 달러, EUR 유로, GBP 영국 파운드. FIXED 고정액, HOUR 시간당, DAY 일당, ITEM 개당. wire 단위는 소문자. 자동 시간 과금 없음 |
| templateId, catalogVersion, sourceCategoryId | 문?, ID?, 문? | 최초 06의 외부 양식 키(두 text 키 모두 COLLATE "C"), 승인 판본 식별값, 당시 출처 분류 키. 정적 자료 FK 없음. (W,sourceCategoryId) → ServiceCategory(W,sourceCategoryId) 비부분 키. 이후 재분류해도 최초 출처는 불변 |
| revision, displayOrder | 수 기본 0, 긴수 기본 nextval | 원본 판본 0~2147483647, 목록·문서 선택지 등록 순서. 양수 순번은 불변 |
| createdAt, updatedAt, deletedAt | 시, 시, 시? | 생성과 마지막 변경 시각은 생성 때 같다. deletedAt은 원본 조회·신규 사용 종료 시각, NULL이면 활성 |

- 세 출처는 모두 NULL 또는 모두 NOT NULL이며 키 형식도 검사한다. 06 생성 때만 연결 분류의 출처와 같음을 T2에서 검사한다. 이후 04로 categoryId를 바꾸거나 비워도 된다. 현재 분류의 존재를 복사 이력에 영구 강제하지 않는다. templateId·가격·서비스명·입력 지문에는 UNIQUE가 없다. 원본 필드의 최초 내용은 독립 사본의 초기값이며 원본의 변경 이력을 별도로 쌓지 않는다.
- CHECK는 가격·순번·판본 범위, createdAt ≤ updatedAt, 판본 0이면 createdAt=updatedAt이며 활성, 삭제 시각이 있으면 판본 1 이상이고 updatedAt과 같음, 출처 분기와 문자열을 포함한다. 분기는 IS NULL/IS NOT NULL을 명시해 전체가 **IS TRUE**일 때만 통과시킨다. 카탈로그 유래 templateId·sourceCategoryId는 1~2절의 형식과 동일한 바이트 일치 규칙을 적용한다. 예외 없이 UTF-8 DB, 유효 Unicode, NUL·단독 surrogate 거절. 길이는 JS UTF-16 단위다. 별도 SQL 불변 함수로 문자별 코드포인트가 65535를 넘으면 2, 그 외 1을 더한다(빈 문자열 0). trim은 ECMAScript 공백·줄종결자 집합을 버전 고정해 양쪽에 같은 경계 문자표 적용. 이 판본은 U+0009~000D, 0020, 00A0, 1680, 2000~200A, 2028, 2029, 202F, 205F, 3000, FEFF를 양끝에서 제거한다. 이름 저장값=trim 결과를 검사하고 설명의 공백·줄바꿈은 보존한다. PG length·기본 btrim·대소문자 변환만으로 대체하지 않는다.
- UNIQUE(W,displayOrder)와 **비유일 INDEX(W,categoryId)**로 공간별 순서와 FK 역참조를 지원한다. 01은 W+deletedAt IS NULL을 먼저 걸고 표시 순번으로 읽는다. 삭제 비중에 따른 활성 부분 인덱스는 실행계획을 보고 추가한다. 02·04·05는 PK+W로 찾는다. 별도 텍스트·환산 정렬·미사용 분류 정리 인덱스 없음.

| 현재 → 다음 | 주체·판본·처리 | 실패·재시도 |
| --- | --- | --- |
| 없음 → 활성 | Owner의 03 또는 06, revision=0. 06 분류가 없을 때만 그 앞에서 생성 | 신규 분류 포함 전부 취소. 기존 분류 불변 |
| 활성 → 활성 | 04 요청 revision 일치. 여섯 필드 전체 교체, updatedAt 갱신, 동일 값 명시 저장도 목 save대로 +1 | 충돌·상한은 무변경. 원 입력을 다른 판본으로 자동 적용하지 않는다 |
| 활성 → 종료 | 05 확인 시 고정한 revision과 현재 활성 조건으로 +1, 두 변경·종료 시각 동일 | 새 요청에는 404, 원 의도 재생은 204. 종료→활성·재편집·추가 삭제 불가 |

조회·편집 취소·동일 키 재생·문서 선택·카탈로그 개정은 판본을 올리지 않는다. 종료는 삭제의 업무 효과다. 문서의 독립 사본과 분류는 유지한다. 물리 파기·익명화·백업 복원 기간은 Q-005에 남긴다.

<a id="service-command"></a>
## 4. ServiceCommand · 제출 의도의 입력 결합과 한 건의 결과 확인

| 컬럼 | 타입·기본 | 의미·출처 |
| --- | --- | --- |
| workspaceId, membershipId, actorId | ID, ID, ID | 요청 공간·원 소속·그 소속의 사람 Actor. (membershipId,W) → WorkspaceMember(id,W), (actorId,W) → Actor(id,W). 두 FK만으로 동일 M을 보장할 수 없어 5-4의 잠긴 사람 행에서 Actor.workspaceMemberId=M·type=WORKSPACE_MEMBER·단일 대응을 확인해 INSERT SELECT한다. 재귀속을 금지하고 기존 결과도 같은 대응인지 확인 |
| intentHash | 지문 | PK(W,membershipId,intentHash). 제출 UUID v4를 아래 고정 방식으로 색인. 같은 원 소속의 03~06은 하나의 키 공간 |
| operation, state | ServiceOperation, ServiceCommandState 기본 BOUND | CREATE 수기 생성, UPDATE 전체 저장, DELETE 원본 종료, COPY 승인 양식 복사. 상태는 아래 표 |
| bindingVersion, keyVersion, bindingHash | 수?, 수?, 지문? | 양수 입력 규격·서버 비밀키 판본과 정규 입력 HMAC. RETIRED만 셋 다 NULL |
| executionHash | 지문? | BOUND에만 원 주체·세션·소속 판본 지문. 토큰 원문 없음 |
| serviceId, expectedRevision | ID?, 수? | (serviceId,W) → Service(id,W). UPDATE/DELETE의 원 대상과 기대 판본, CREATE/COPY는 적용 때 신규 ID만 기록 |
| categoryId | ID? | CREATE/UPDATE가 제출한 분류 또는 NULL. (categoryId,W) → ServiceCategory(id,W). 재개 시 유효성 확인용. COPY가 확보한 분류는 Service에만 둔다 |
| templateId, catalogVersion | 문?, ID? | COPY에만, 재개할 원본 키와 판본. 미제공 원본을 현재 이름으로 대체하지 않는다 |
| resultRevision | 수? | 적용한 서비스 판본. DELETE는 204의 내부 종료 판본. 현재 원본 판본과 구분 |
| createdAt, executeBefore, replayUntil | 시, 시, 시 | 의도 결합 시각과 실행·결과 마감(각각 미만). 승인된 서버 기간으로 T1에서 고정. createdAt < executeBefore < replayUntil |
| endedAt, retiredAt | 시?, 시? | 적용 또는 미적용 확정 시각과 결과 파기 시각 |

| 상태·전이 | 열과 허용 동작 | 거절·중단 |
| --- | --- | --- |
| 없음 → BOUND | T1이 현재 원본·인가·입력을 확인하고 결합한다. executionHash 필수, endedAt·retiredAt·resultRevision 없음 | 최초 T1 실패는 행 없음. 결과 조회의 미관측만으로 늦은 T1을 배제하지 못함 |
| BOUND → APPLIED | T2가 executeBefore 전에 변경과 함께 endedAt, serviceId, resultRevision을 확정. executionHash 제거 | T2 rollback은 BOUND 유지. 완료 후 재생은 새 변경 없음 |
| BOUND → CLOSED | 같은 의도 잠금으로 미적용 확인 후 기한 경과 또는 되돌릴 수 없는 종료·판본 충돌이 입증될 때만 endedAt 기록, executionHash 제거. 결과 없음 | 사용자 이탈·오입력·세션 교체·일시 오류만으로 닫지 않는다. 원 결합의 실행·연장 금지 |
| APPLIED/CLOSED → RETIRED | 내부 정리자가 replayUntil 이후 retiredAt 기록, 비교 버전·결합 지문·대상·기대 및 결과 판본·분류·양식·카탈로그 판본 제거 | 최소 차단 표지, 작업 종류·시각·원 주체 유지. 조회·새 실행으로 부활하지 않음. 나머지 전이 금지 |

- CHECK를 상태와 명령 두 축으로 나눈다. 지문 형식·양수 버전·판본 범위, 종료 시각은 BOUND만 NULL, 나머지는 createdAt 이상, APPLIED면 executeBefore 미만, retiredAt은 RETIRED만 존재하고 endedAt·replayUntil 이상. APPLIED만 결과 판본 필수다. RETIRED는 위 제거 열 모두 NULL이다. **그 외** UPDATE/DELETE는 serviceId와 expectedRevision 필수, APPLIED면 resultRevision=expectedRevision::bigint+1. CREATE/COPY는 expectedRevision이 NULL이며 APPLIED에만 ID와 판본 0이 있다. DELETE/COPY의 categoryId는 NULL, COPY만 유효한 두 양식 열 필수, 나머지 둘 다 NULL. 각 분기의 필수·금지 열을 명시하고 전체 논리식을 IS TRUE로 검사한다. 이전 상태의 불변 열·다른 테이블의 귀속은 CHECK가 보장하지 않으므로 전이 port와 조건부 DML로 제한한다. 비종결·종결의 구체 검사에서 RETIRED를 제외한 모든 행은 bindingVersion·keyVersion·bindingHash가 필수다. executionHash는 BOUND와 동치, retiredAt은 RETIRED와 동치다. COPY의 templateId는 Service와 같은 형식·collation의 text, catalogVersion은 UUID다. 원본 분류 키는 제출 입력이 아니므로 원장에 없다. UPDATE/DELETE의 기대 판본은 0~2147483646, APPLIED의 결과는 0~2147483647이다. RETIRED는 원 명령별 필수 열 분기를 **적용하지 않는다**. 마감 지연 시에도 endedAt은 마감 처리 실제 시각이다.
- 서비스 1→명령 0..N. (W,serviceId) WHERE serviceId IS NOT NULL은 대상 확인·정리용, UNIQUE(W,serviceId) WHERE state='APPLIED' AND operation IN ('CREATE','COPY')는 보존 중 생성 결과 1개만 허용한다. (executeBefore,W,membershipId,intentHash) WHERE state='BOUND', 같은 순서의 replayUntil WHERE state IN ('APPLIED','CLOSED')는 짧은 마감·파기 배치용이다. 시간에 따라 바뀌는 now()를 인덱스 조건으로 쓰지 않는다. 종료·파기 때 부분 인덱스 갱신 비용을 측정한다. M·Actor·분류의 물리 정리는 온라인 업무가 아니므로 대량 정리 전 참조 열별 역조회 계획과 필요한 보조 인덱스를 검증한다. 결과·기한 조회는 PK를 쓴다.
- intentHash는 ASCII SERVICE-INTENT, 0 바이트 하나, UUID 네트워크 순서 16바이트의 SHA-256으로 고정한다. 버전 v1의 bindingHash와 executionHash는 목적별 HMAC-SHA256, 공백 없는 UTF-8 JSON 배열(JSON.stringify 이스케이프, 소문자 UUID, 판본은 선행 0 없는 십진 문자열). binding 입력 순서는 `[SERVICE-INPUT,규격,W,M,operation,경로 서비스 ID 또는 null,expectedRevision 또는 null,필드 묶음]`. 03/04 묶음은 `[name,description,price,currency,unit,categoryId]`, 05는 null, 06은 `[templateId,catalogVersion]`이다. 이름·가격은 wire의 trim 후 문자열 그대로, 설명 공백·개행·결합문자 보존. 예를 들어 1과 1.00은 서로 다른 입력 표현이다. 실행 입력은 `[SERVICE-EXEC,규격,W,M,intentHash,User.id,actorId,최초 M 판본,sessionId,loginVersion]`. 구분자·규격은 문자열, 토큰 회전·request ID·다른 소속의 판본은 묶지 않는다.
- 원 키 탐색은 비밀키 회전과 무관하다. 키별 parser·비밀키·결과 매퍼를 비교 기간 내 보존하고 복구 시 구 규격으로 다시 검사한다. 미지원·손상은 503으로 대사하고 새 입력으로 재해석하지 않는다. 서버는 원 키·초안·가격/설명 사본을 원장에 저장하지 않는다. RETIRED 자체를 없앨 때는 옛 접수 경로가 재승인될 수 없거나 별도 차단 증거가 있어야 한다. 승인된 기간·키 보관·파기 절차 전 자동 삭제 금지(Q-005·026). 미지원 규격과 입력 불일치를 구분한다. 검증 전에는 원 요청의 타입과 필드 유무를 보존한다. 형식이 다른 구 요청은 해당 키의 규격으로만 해석하고, 신규 키에는 현재 규격만 허용한다. 양의 키 판본별 비교 키와 실행 키를 분리하고 바이너리 비교한다. 서비스 입력과 실행의 두 지문은 문서 증표와도 키를 공유하지 않는다.

<a id="service-transaction"></a>
## 5. 승인·잠금·공동 확정

Services application이 [C06](../API-SPEC/COMMON.md)과 [5-4 권한](WORKSPACE_TEAM.md)을 적용한다. TransactionManager가 만든 동일 TransactionContext를 각 T 안의 모든 application/query port에 넘긴다. infrastructure만 실제 client를 해석하고 domain 객체에는 넘기지 않는다. 정적 목록 탐색만 transaction: 없음(업무 쓰기·여러 DB 조회 없음). 배포 자료 읽기는 이미 검증한 메모리의 불변본이다. 원격 호출·다른 모듈의 독립 commit·외부 대사·outbox가 없다. 업무상 별도 가격 이력 화면도 없다. 필수 변경 증거는 같은 T2의 보호된 보안 이력 port로 W·M·Actor·동작·서비스 ID·이전/확정 판본·시각·안전한 추적값만 기록한다. 그 기록 실패도 rollback한다. 원장 파기와 별도로 Q-005의 보안 보존을 따른다. 진단 로그는 성공 증거가 아니다.

### 조회와 잠금 순서

1. **목록 R**. 01 library/proposal/invoice는 인가된 W·문서와 해당 자료를 짧은 읽기 전용 REPEATABLE READ 안에서 같은 snapshot으로 읽고 닫는다. 개별 행마다 인증 port를 반복하지 않는다. 반환 직전 새 READ COMMITTED 짧은 T(행 잠금 허용, 업무 DML 없음)에서 동일 세션·M·W 접근 판본·문서 허용 상태와 기대 판본을 잠금 재검증한다. 달라지면 응답 전체를 버린다. 일반 원본 갱신이 뒤따른 목록은 조회 시점 값이며 02나 실제 저장 시 다시 판정한다.
2. **단건·결과 R**. 02는 READ COMMITTED 한 T(읽기 전용 플래그 없이 행 잠금 허용)에서 필요한 문서·항목·현재 서비스를 공유 잠금하고 마지막 인가·판본·실제 시각 확인 후 응답을 고정한다. 01 result도 같은 격리에서 예비 원장으로 필요한 부모를 계획한다. APPLIED의 ID·종료 여부, BOUND의 대상·분류는 해당 행을 공유 잠금해 확인한다. 마지막 새 문장으로 현재 세션·원 M·Actor·대상·시한과 원장 상태를 대조한다. 원장 잠금·실행·마감·기한 연장 없음. 미관측→결합, ID 생성, 파기 등 계획이 바뀌면 T를 닫고 한 번 재계획한 뒤 계속 바뀌면 409 STATE_CONFLICT다. 조회 시점 뒤 회수는 다음 호출 인가와 FE 문맥 폐기로 다룬다. 확정 결과의 대상 행 자체가 없거나 귀속·종료 판본이 모순되면 503으로 차단한다. 정상 논리 종료만 limited 또는 원 DELETE 확인이다. result의 APPLIED는 원본 판본이 resultRevision 이상이어야 한다. DELETE이면 종료 판본과 정확히 같아야 하고 나머지는 종료됐을 때 종료 판본이 결과보다 커야 한다. 같은 검사를 변경 재생에도 적용한다.
3. **T1·T2·마감·파기**는 각각 READ COMMITTED다. 첫 잠금은 W·M·intentHash의 transaction advisory 한 개다. 공백 없는 UTF-8 JSON 문자열 배열 `["SERVICE-INTENT-LOCK",W,M,intentHash]`의 SHA-256 앞 8바이트를 big-endian signed bigint로 해석한다. 충돌은 대기만 늘리고 같은 의도인지는 전체 PK로 판정한다. 마감·파기도 후보 선조회 후 한 키씩 **행 잠금 전에** 같은 순서로 시작한다. 업무 행을 잡고 의도 잠금을 다시 얻지 않는다. 없는 행에 FOR UPDATE를 걸어 최초 제출을 보호하지 않는다.
4. **행 순서**. 필요한 User·자격 → W → M·사람 Actor → 해당 시 프로젝트·접근·고객 → 문서와 기존 항목 → ServiceCategory → Service → 기기·세션 → 기존 ServiceCommand → 새 Service·필수 증거·결과 확정 순. 같은 종류는 UUID 바이트순. 필요한 참조·권한은 FOR SHARE, 신규 실행의 04/05 Service와 변경 원장은 FOR UPDATE. 06의 신규 분류 INSERT만 세션 잠금보다 앞선 분류 단계에서 아래 유일키로 부모를 먼저 확보한다. 아직 보이지 않는 신규 분류도 T2 끝까지 같은 T에만 있다. 사전 확보 뒤 세션과 원장을 다시 확인하지 못하면 함께 되돌린다. 04는 기존/목표 분류를 사전 수집하고 실제 집합이 달라지면 역순 획득 없이 재계획한다. 문서 경계도 이 상대 순서를 유지한다. 신규 FK 부모는 미리 확보한다. W 공유와 권한 변경자의 배타가 회수를 직렬화한다. 다른 W·다른 서비스 쓰기에 전역 배타 잠금은 없다.
5. 잠금 대기 뒤 새 문장에서 현재 세션/기기·계정·소속 귀속·사람·권한·판본·기한을 검사한다. 정지·로그아웃·회수 선행이면 거절, 저장 선행이면 저장 유지 후 다음 접근 차단. 삭제 **요청**만으로 실행 계정이나 과거 기록을 제거하지 않는다. 교착·직렬화 실패로 rollback이 확실할 때만 같은 키·원 입력으로 해당 T 전체 1회 재시도한다. 잠금 시간 초과는 진행 확인, commit 결과 불명은 result 확인이 먼저다. 04·05 변경 행의 배타 잠금은 실제 변경을 하는 T2에서만 필요하다. T1의 기대값 확인과 확정 결과 재생은 공유로 충분하다. 읽기와 저장의 마지막 검사는 같은 T에서 잠긴 User·M·Actor·W와 실제 활성 기기·세션을 원 요청의 검증된 주체와 비교한다. 잠금 취득 중 대상이 달라지면 이전에 읽은 값으로 승인하지 않는다.

### 실행 순서와 실패

- **T1**. 기존 접근과 원 키를 확인한다. 보존 결과는 현재 원 M·Actor·Owner 및 W의 결과 권한, 동일 입력을 대조한 뒤에만 재생한다. 종료 결과를 현재 수정 가능 판본·현재 카탈로그로 다시 거르지 않는다. 새 제출만 유효한 필드·공간·대상·활성·기대 판본·원본 공급을 검사하고 마지막 DB 실제 시각과 자격 조건을 만족하는 BOUND 한 건을 INSERT·commit한다. 원장 PK에는 INSERT … ON CONFLICT (workspaceId,membershipId,intentHash) DO NOTHING RETURNING을 써서 0건이면 다음 문장으로 승자를 읽는다. 소유·명령·규격·대상 잠금 계획부터 달라졌으면 새 T1에서 다시 판정한다. 다른 제약 위반은 승자 재생으로 간주하지 않는다. 결합하지 못한 실패에는 결과 행이 없다. 단일 T라면 중간 실패 후 같은 키를 다른 내용에 재결합할 수 있다. 5-6~12와 같이 최초 **유효 접수**를 별도로 남겨 사용자 취소·프로세스 중단 뒤에도 미적용 마감과 같은 입력 재개를 구분한다. T1 전 구문 오류·새 대상 부재·권한 거절은 미접수다. 동일 PK의 BOUND에는 처음의 기한을 그대로 쓰며 같은 요청자는 T2 진입 전 재검사한다.
- **T2**. T1 잠금은 끝났다. 의도 잠금부터 다시 잡고 원장과 현재 권한·원 입력을 확인한다. 결과 기한 경과·RETIRED는 410, APPLIED는 원 결과 규칙, CLOSED는 거절이다. BOUND일 때만 원 실행 세대·실행 기한과 명령별 전제를 다시 검사한다. 03은 선택 분류 확인 후 INSERT, 04/05는 W·id·deletedAt IS NULL·revision 일치와 범위 여유로 한 행만 변경한다. 이름과 분류·가격 동시 수정도 같은 판본을 쓴다. 먼저 성공한 수정은 뒤의 옛 수정/삭제를 409로, 삭제는 새 수정을 404로 막는다. 06에서 분류를 먼저 확보한 뒤 검사에 실패하면 그 T를 반드시 rollback한다.
- **06**. 서버에서 같은 활성 판본과 templateId로 모든 원문·가격·통화·단위·출처를 다시 읽는다. 공간별 비NULL 출처 하나만 다루므로 별도 분류 advisory 잠금은 제거한다. (W,sourceCategoryId)로 기존 행을 FOR SHARE 조회한다. 없을 때만 INSERT … ON CONFLICT (workspaceId,sourceCategoryId) DO NOTHING RETURNING으로 부모를 먼저 얻는다. 충돌 대기는 분류 단계에서 끝낸다. 상대 rollback이면 본인이 삽입할 수 있다. 패자는 **다음 문장**에서 승자의 행을 공유 잠금해 재검사한다. 충돌 뒤에도 부모가 없거나 W·출처가 다르면 중단한다. 새 판본의 이름·색 차이는 출처 불일치가 아니다. 새 UUID로 독립 서비스 한 건을 해당 분류 뒤에 생성한다. 서로 다른 의도 두 건이면 같은 출처의 분류 한 개, 서비스 두 개다. 실패하면 이번 신규 분류·서비스 모두 rollback, 재사용한 분류의 기존 표시와 기존 서비스는 그대로다. 같은 양식 재복사는 이전 사본 수정/삭제와 독립이다.
- **마지막 확정**. 업무 DML과 필수 증거 뒤 잠금이 유지된 같은 T에서 실제 DB 시각을 한 번 얻어 BOUND·두 지문·기한·유효 세션 조건으로 APPLIED 한 행을 갱신하고 commit한다. 변경 건수·FK·증거·기한 실패는 업무 전체를 되돌린다. 확실한 영구 거절만 rollback 뒤 별도 잠금으로 원 BOUND 미적용·사유를 재검증해 CLOSED 처리한다. 늦은 실행자가 먼저 확정했다면 원 성공을 유지한다. 실행 시한 이후 내부 마감자가 중단된 BOUND도 회수한다. 마감자는 원문 재실행 권한이 없고 DB 잠금 안에서 확정된 업무가 없다는 불변식과 실행 마감만 확인한다. 별도 장기 실행 lease나 외부 성공 추정은 없다. 결과 기한 경과 뒤 정리 지연은 410을 바꾸지 않는다. [결과 확인·재시도](../API-SPEC/SERVICE_API.md#service-result)의 read 권한과 실행 자격을 분리한다. 마감자는 행을 선점한 채 실행자를 기다리지 않는다. 마감 선행이면 늦은 T2는 CLOSED를 확인하고 무변경, T2 선행이면 APPLIED를 닫지 않는다. 실행 도중 시한이 지나면 최종 조건부 갱신이 0건이므로 업무·증거를 되돌린다. 파기 지연 중에도 replayUntil부터는 결과를 내주지 않는다. DB 시각 역행·복구로 기한/판본/원장 선후를 신뢰할 수 없으면 실행과 정리를 중단하고 대사한다.

<a id="service-migration"></a>
## 6. 기존 구조·도입 순서와 복구

1. [기존 BE 조사](../../EXISTING_BACKEND.md#service-backend) 기준 현행 Prisma·controller에는 전용 원본이 없다. 옛 Product의 INTEGER 가격, ProductCategory·상태·거래 관계와 후속 KRW 기본값은 현재 공간·minor·분류·복사 계약을 증명하지 않는다. generic ObjectDefinition/AttributeDefinition/Record 계열의 구조·참조만으로 이 복합 제약·판본·사본을 강제할 수 없다. generic을 변경하거나 제거된 테이블을 되살리지 않는다.
2. 쓰기 차단 상태에서 실제 환경의 모델·FK·자료 유무부터 확인한다. 선행 W·M·Actor의 비부분 복합키와 사람 매핑을 검증한다. 기존 User→M, W→M·Actor 등 CASCADE 경로에서 신규 RESTRICT가 삭제를 막을 수 있다. 계정/공간 삭제·탈퇴와 서비스 종료를 분리하고, 보존 의무·참조 이관·익명화·차단 증거 승인 전 물리 삭제 경로를 열지 않는다.
3. 전용 enum·시퀀스·함수 → 공간 분류 → 서비스 → 원장·증거 경계 순으로 확장한다. 신규 빈 구조는 제약을 먼저 건다. 기존 자료가 있으면 별도 검증 영역에서 W·출처·원 단위·통화·가격·분류·원본 판본·활성/종료·정렬·시각을 대조하고 ID 대응을 한 번 고정한다. 원본 없는 사본을 현재 템플릿으로 재생성하거나 모르는 가격을 0으로 만들지 않는다. 분류 키 중복·고아·타 W·불명 판본은 격리한다. 목 자료와 submission Map은 이관 원장이 아니다.
4. 비어 있지 않은 대상은 한시적 nullable 추가 → 선채움·양방향 행 수/금액/복사 관계 대조 → 중복 해소 후 비부분 UNIQUE → 복합 FK·CHECK 검증 → 필수 NOT NULL·부분 인덱스·순번 고수위 확인 → 읽기 대조 → writer 하나로 전환한다. Prisma PK·복합 unique·관계와 별도 SQL의 부분 인덱스·CHECK·공유 nextval·collation·함수·잠금을 migration 및 실제 catalog에서 확인한다. 공유 W 열이나 optional 복합 FK의 Prisma 표현이 제한되면 SQL 제약을 유지하고 매핑·introspection drift를 확인한다. 기존 W·소속·Actor와 분류의 참조 대상 비부분 UNIQUE를 자식 FK보다 먼저 검증한다. 특히 nullable (W,sourceCategoryId) 참조는 MATCH SIMPLE이다. 이 조합에 Prisma 관계 표현 제약이 있으면 SQL로 생성하고 introspection·재생성 시 FK 유지를 확인한다. 기존 소속당 사람 1명과 원장 주체 일치도 따로 검사한다.
5. 구 소비자의 금액·표시·오류·재시도, 중복 키, 문서 사본과 카탈로그 배포 판본을 대조한다. 실패하면 신규 쓰기 전에는 전환 중지·이전 읽기 유지, 쓰기 후에는 접수 차단→원본·분류·원장·보안 증거·문서 출처/선택 증표 검증키를 동일 복구 기준으로 대사→누락 보정·차단 키 검증 후 재개한다. 구 목 상태로 되돌리거나 표·시퀀스를 먼저 제거하지 않는다.
6. 구현 시 각 표와 열의 의미·단위·NULL·기본·참조 및 상태별 값, 관계·삭제 제한·인덱스 이유를 위 기준으로 Prisma `/// 기능 : ...`와 한국어로 맞춘다. migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN`과 실제 DB 카탈로그의 주석·제약·인덱스를 대조한다. 이 문서는 적용 전 설계다.

### 2차 보완 · 복사 직후 원본 변경과 복원

- 03/06 신규 서비스는 각각 수기·승인 카탈로그 출처로 1개다. 서로 다른 키의 동명·동액은 합치지 않는다. 06에서 분류의 실제 신규 INSERT는 0 또는 1이다. 0이면 새 문장에서 잠근 같은 W·sourceCategoryId의 행 하나와 기존 표시를 확인한다. 두 경우 모두 서비스가 참조한 실제 분류 ID와 승인 원본의 최초 출처를 별도로 대조한다. 04 재분류 후 현재 FK를 최초 출처와 강제로 같게 만들지 않는다. 05는 물리 제거 없이 종료한다.
- [공동 확정](COMMON.md#work-commit)은 서비스 1행과 신규 분류 집합·명령의 동작/출처/ID/판·필수 증거를 실제 RETURNING의 양방향 차집합으로 검사한다. 복사 분류 신규 여부는 이번 INSERT 결과에서만 구한다. 재생·종료·다른 Owner의 재분류 뒤 현재 JOIN으로 추측하지 않는다. 성공한 사본의 최초 판과 출처를 명령 정리 전 최소 이력으로 보전한다. 복원 시 행 수가 같아도 다른 서비스로 교체됐거나 승인 판별 자료가 유실되면 해당 범위를 격리한다.
- 제안의 동일 T 안 선택과 청구 편집의 확인 증표 발급은 모두 서비스 변경 0건이다. 후자는 발급 당시 허용된 원천을 확인한다. 청구 저장 때 현재 W·M·문서·항목의 접근과 출처 결합을 다시 확인하되 이후의 서비스 개명·가격 변경·종료를 원 선택의 소급 취소로 처리하지 않는다. 명령 결과 기한과 증표 검증키의 유효기간은 독립이다.
