# D03 고객·담당자·사용자 필드

2026-12-24 KST · 5-8 별도 검토·보완 완료 · **draft** · [소유 범위](../../DETAILED_DESIGN_PLAN.md#unit-5-8) · [CLIENT 01~08](../API-SPEC/CLIENT_API.md) · [공통 DB01~08](COMMON.md) · [미결](../../OPEN_QUESTIONS.md#clients-5-8)

<a id="boundary"></a>
## 1. 원본과 저장 책임

Clients가 아래 일곱 모델을 소유하는 **신규 후보**다. 하나의 NestJS modular monolith에서 presentation은 wire 검증·안전한 변환, application은 권한·명령·transaction 조정, domain은 표시명·필드·판본 불변식, infrastructure는 Prisma·잠금·SQL을 맡는다. 실행하거나 존재를 확인한 신규 테이블은 없다.

| 원본과 필요성 | 대조 및 선택 |
| --- | --- |
| Client와 ClientContact | 현재 `ClientCompany.contactIds/defaultContactId`와 contacts, `create-client-store.create`의 두 ID. 회사명이 없어도 고객은 존재한다. 대표 1명과 소속 집합을 식별하고 다른 업무가 담당자를 지목하므로 분리한다. 계정 회사 WorkspaceCompany·그 contactId(User)·UserDisplayProfile·인증 이메일·공개 문의 PublicContactRequest와 연결하거나 동기화하지 않는다 |
| ClientTag와 ClientTagAssignment | 미사용 태그도 등록·설정 창에 필요하다. 공간 사전과 고객별 집합을 분리해 다중 연결·역조회·0건 집계를 지원한다. 고객 필터나 프로젝트 태그를 겸하지 않는다 |
| ClientField와 ClientFieldValue | 고객 0명일 때도 설정에서 관리한다. 정의 1건만 개명하고 개별 값은 정의 ID를 따라간다. 정의별 전체 값 제거와 한 고객의 단일 값 저장을 구별한다 |
| ClientCommand | 생성·값·이미지의 판본만으로 누가 확정했는지, 사라진 정의가 내 요청으로 삭제됐는지 알 수 없다. 민감한 원문 없이 의도 입력·실행권·최초 결과를 묶는다. 개인/회사 명령과 주체·종료 결과가 달라 그 저장소는 공유하지 않는다 |
| 별도 저장 없음 | 목록·기본 표시명·이니셜·검색/정렬·선택지·태그별 건수는 조회 투영이다. Active는 현재 화면의 고정 안내다. 고객 단계 enum, 고객별 회사 사본, 로그인용 계정, 추가 담당자 조작, 임의 필드 타입, 목록별 테이블은 없다. 이미지는 [5-5](ASSET.md)의 원본·참조를 사용한다 |

<a id="schema"></a>
## 2. 물리 후보와 제약

아래 표의 모델·필드명이 PostgreSQL 물리명이다. `?`만 선택/NULL(기본 NULL), 나머지 필수, 명시하지 않은 기본값은 없고 명령/이행이 공급한다. 동명 enum은 Prisma enum / PostgreSQL enum이다. 공통 묶음도 각 해당 테이블에 적용한다.

| 표기·적용 | Prisma / PostgreSQL | 의미·제약 |
| --- | --- | --- |
| ID, W | String @db.Uuid / uuid | `id`는 DB gen_random_uuid() 기본 PK, 외부 참조는 지정 행의 식별자다. W는 모든 표의 `workspaceId`(요청 경로와 현재 소속에서 검증)로 Workspace.id FK. UI 임시 키·목 접두 ID와 구분 |
| 수, 글, 시, 지문 | Int / integer, String / text, DateTime @db.Timestamptz(3) / timestamptz(3), Bytes / bytea | 수는 0..2147483647 CHECK, 지문은 32바이트 CHECK. 시는 잠금 후 DB 실제 시각을 ms로 맞춰 같은 변경에 사용한다. UTC instant, 만료 상한 미포함. 현지 업무 날짜·금액·통화·사용자 시간대 열이 필요 없다. 다른 업무의 날짜 전용·IANA·금액 정밀도를 텍스트로 추출/재계산하지 않는다 |
| 생성 묶음 `createdAt` | 시 | Client, ClientContact, ClientTag, ClientTagAssignment, ClientField, ClientFieldValue 최초 저장 시각. 이행은 원본 시각/순서를 검증한다 |
| 변경 묶음 `updatedAt, revision` | 시, 수 기본 0(값은 1) | Client, ClientField, ClientFieldValue에 적용. 처음 updatedAt=createdAt, 이후 변경 시각과 판본을 같이 기록한다. 값 행의 최초 판본은 1이다. CHECK updatedAt≥createdAt, 시계 역행·판본 소진은 덮어쓰지 않고 중단 |
| 공통 참조 | 모든 FK는 아래 한 예외 외에 ON DELETE RESTRICT, ON UPDATE RESTRICT | UUID를 재활용·변경하지 않는다. W FK와 별도로 모든 자식은 같은 공간의 복합 FK로 부모를 검증한다. Client·ClientTag·ClientField에 참조용 UNIQUE(id,workspaceId)를 둔다. 쓰기 서비스의 조건부 UPDATE, 명시 잠금과 값 대조도 필요하다 |

`Client, ClientTag, ClientField`의 `position`은 각각 BigInt @default(autoincrement()) / bigint, 테이블별 DB sequence가 부여하는 양수 UNIQUE다. 최초 나열 순서에만 쓰고 변경·wire 노출하지 않는다. 번호 간격이나 동시 commit 순서를 약속하지 않는다.

문자수는 FE `.length`와 같은 UTF-16 코드 단위다. JSON 문자열의 깨진 대리쌍·NUL을 거절한다. 제출 text는 유효 Unicode 원문, 정해진 항목만 ECMAScript trim을 적용한다. SQL은 text에 char_length 상하한과 필수 비공백을 CHECK하고, 보조 평면 문자를 2로 세는 동일 검증을 application·이행기에서 강제한다. SQL 문자수만으로 동일 검증이 된다고 보지 않는다. 정규화/비교 전후 예시와 경계값은 API 표를 따른다. 글자 하한은 trim 대상의 저장본에 적용한다. 공백을 보존하는 값은 길이 하한 0이며 비공백 CHECK 대상에서 제외한다.

연락처·검색에 쓰이는 원명·사용자 텍스트와 파일명은 개인정보일 수 있다. Clients와 Assets가 필요한 원문만 각자 보관하고 DB·백업·객체 저장은 인프라에서 암호화·키 접근과 복호 권한을 제한한다. 검색 편의를 위해 별도 평문 연락처 색인·외부 전송을 추가하지 않는다. 적용 환경과 복원 가능성은 Q-005·026·027 검증 대상이다.

### 2.1 Client · 고객과 ClientContact · 연락 담당자

| 테이블.컬럼 | 타입·출처 | 업무 의미 |
| --- | --- | --- |
| Client.id, workspaceId, createdAt, updatedAt, revision | ID, W, 생성·변경 묶음 | 공간의 영속 고객. 03에서 0, 07/08 한 번 확정마다 +1. 모든 연관 조회의 종합 판본은 아니다 |
| Client.companyName | 글? | 입력 회사명 trim 후 1..200, 누락·공란이면 NULL. displayName은 이 값 또는 기본 담당자 name, 별도 저장 안 함 |
| Client.defaultContactId | ID | 반드시 자기 담당자 한 명. 서버가 03에서 담당자용 UUID를 미리 배정 |
| Client.imageRevision | 수 기본 0 | 이미지 슬롯 판본, 08만 +1, 제거 후에도 유지. CHECK imageRevision≤revision |
| ClientContact.id, workspaceId, clientId, createdAt | ID, W, ID, 시 | 고객 1명의 담당자 집합 원소, (clientId,W)→Client(id,W). 생성은 한 명, 담당자 재귀속·공유 없음 |
| ClientContact.name, email | 글, 글 | 담당자 이름 trim 1..200, 연락 이메일 trim 1..254 및 03 형식. 원 대소문자 유지. 같은 이름·이메일에 UNIQUE나 자동 병합 없음 |

- ClientContact에 UNIQUE(id,clientId,workspaceId)를 별도로 둔다. Client의 (defaultContactId,id,workspaceId) → ClientContact(id,clientId,workspaceId)만 **ON DELETE NO ACTION, ON UPDATE RESTRICT, DEFERRABLE INITIALLY DEFERRED**다. 03은 미리 만든 C·P UUID로 Client(C,기본=P) → ClientContact(P,고객=C) → 태그 연결 → 명명한 기본 FK를 SET CONSTRAINTS로 IMMEDIATE 전환해 검사 후 같은 T를 마친다. Prisma에서 소속 담당자 관계와 기본 지정 관계를 다른 이름으로 둔다. 기본 지정의 역참조는 목록으로 표현해도 동일 clientId와 Client PK 때문에 최대 한 행이다. 단일 역관계로 표현할 때는 Prisma 요구에 맞춘 참조측 UNIQUE(defaultContactId,id,workspaceId)와 생성 SQL을 별도 대조한다. 지연 제약은 명명한 SQL로 유지한다. 즉시 양방향 FK나 임시 NULL로 이행하지 않는다. 연결·명령 결과 하나라도 실패하면 둘 다 없다.
- 양방향 FK가 참조하는 두 복합 UNIQUE는 모두 **NOT DEFERRABLE**이며 부분 인덱스가 아니다. 지연 대상은 기본 지정 FK 하나뿐이다. infrastructure가 같은 transaction client로 두 스칼라 INSERT와 `SET CONSTRAINTS "Client_defaultContact_fk" IMMEDIATE`를 순서대로 보낸다. DB 기본 UUID를 두 번 독립 생성해 추측하거나 Prisma 중첩 생성 순서에 의존하지 않는다. 공유 FK 열의 Prisma 표현·실제 생성 DDL·후속 diff가 달라지면 명명한 SQL을 보존하고 이행을 중지한다.
- INDEX Client(workspaceId,position)는 목록·선택지 기본 순서, ClientContact(workspaceId,clientId,id)는 고객별 연락처/수신자 일괄 조회에 쓴다. 기본 연락처는 복합키로 조인하고 고아·중복·다른 고객 연결을 강제 보정하지 않는다. 다른 업무가 담당자를 함께 저장할 때는 (contactId,clientId,W) 전체와 고객 쌍을 검사한다. 같은 공간에서 이름/이메일이 같아도 서로 다른 의도까지 같은 고객으로 단정하지 않는다(Q-006).

### 2.2 ClientTag · 고객 태그 사전과 ClientTagAssignment · 연결

| 테이블.컬럼 | 타입·출처 | 업무 의미 |
| --- | --- | --- |
| ClientTag.id, workspaceId, createdAt | ID, W, 시 | 초기/이행 사전. INDEX(workspaceId,position)로 사전 전부를 안정 조회, 동시 초기화 시 원래 순서가 필요하면 아래 초기화 순서를 사용 |
| ClientTag.name, builtIn | 글, ClientTagKey? | 비어 있지 않은 원명과 번역 키. client 고객(Client), lead 잠재 고객(Lead), NULL은 원명 그대로. 코드별 원명 일치 CHECK, 부분 UNIQUE(workspaceId,builtIn) WHERE builtIn IS NOT NULL |
| ClientTagAssignment.workspaceId, clientId, tagId, createdAt | W, ID, ID, 시 | 03에서 검증한 기존 태그만 연결. PK(workspaceId,clientId,tagId), (clientId,W)·(tagId,W) 각각 Client·ClientTag(id,W) 참조. INDEX(workspaceId,tagId,clientId)로 역조회·고객 수 산출 |

중복 표시명은 연결 근거가 아니다. 담당자와 두 태그 표는 이 범위에서 생성 후 읽기 전용이다. 사전 0건도 허용하며 미선택은 연결 0건이다. 설정 화면의 태그 생성·변경·삭제는 미지원 안내다.

### 2.3 ClientField · 공간 공통 정의와 ClientFieldValue · 고객별 단일 텍스트

| 테이블.컬럼 | 타입·출처 | 업무 의미 |
| --- | --- | --- |
| ClientField.id, workspaceId, createdAt, updatedAt, revision | ID, W, 생성·변경 묶음 | 04 신규 0, 05 개명·06 종료마다 +1. 07 값 변경으로 증가하지 않는다 |
| ClientField.name, nameKey | 글?, 글? | 사용 중엔 둘 다 필수. name은 trim 후 1..100 원명, nameKey는 같은 name의 고정 소문자 비교값(공백/대소문자 규칙은 아래). 종료 시 둘 다 NULL |
| ClientField.builtIn | ClientFieldKey? | companyTitle 문서용 회사 직함 표시, phone 전화, website 웹사이트. NULL은 직접 입력명 또는 종료. 현재 별도 typed 값이나 문서 자동 주입 근거 없음 |
| ClientField.removedAt | 시? | NULL 활성, 06에서만 updatedAt과 같은 시각으로 종료. 원명·번역 키를 지운 종료 ID를 재사용하지 않는다 |
| ClientFieldValue.workspaceId, clientId, fieldId, createdAt, updatedAt, revision | W, ID, ID, 생성·변경 묶음 | PK(workspaceId,clientId,fieldId). (clientId,W)→Client, (fieldId,W)→ClientField의 (id,W). CHECK revision≥1. 행 없음만 가상 0이다 |
| ClientFieldValue.value | 글 | 07 단일 문자열 0..1000. 공백 보존, 빈 문자열도 실제 저장값이다. 숫자/날짜 변환·NULL 대체 없음 |

- 활성 CHECK는 removedAt IS NULL과 두 문자열 NOT NULL·길이/비공백·내장 키별 원명 일치(아래 3개를 순서대로 대응), 종료 CHECK는 removedAt IS NOT NULL과 시간 일치·revision≥1 및 세 이름 열 NULL을 명시적으로 분기한다. SQL UNKNOWN으로 필수 검사를 통과시키지 않는다. 이름 비교는 UI 번역 전 `field.name` 기준이다. 현재 FE 실행 환경 기본 `toLocaleLowerCase()` 차이를 없애기 위해 live 양쪽 동일한 고정 Unicode 소문자 변환(`toLowerCase()`, 버전 고정 및 골든 벡터)을 제안한다. 별도 악센트 제거·NFKC·공백 합치기는 없다. 비교키는 서버 계산, 이행/직접 쓰기도 같은 검증만 허용한다. `COLLATE "C"`인 nameKey에 활성 부분 UNIQUE(workspaceId,nameKey), 내장 키는 활성·NOT NULL 부분 UNIQUE(workspaceId,builtIn). 언어별 화면명이 겹칠 수 있어 ID로 조작하고 번역문 예약어 정책은 추가하지 않는다.
- 예를 들어 `İ`는 비교키에서 i와 결합점 두 문자로 늘어난다. 100 제한은 trim한 원명에만 적용하고 파생 nameKey는 별도 text로 완전 비교한다. 잘라내기·환경별 DB lower 사용 금지. 고정 버전의 İ/i/I/ı, 조합형·완성형, 한·일 문자와 100단위 경계에서 FE·서버·이행기의 출력 및 인덱스 수용 여부를 맞춘다. 버전 전환은 활성 키를 별도 산출해 충돌을 해소한 뒤 쓰기가 동결된 상태에서 일괄 전환한다.
- 활성 정의 조회용 부분 INDEX(workspaceId,position DESC), 값 역탐색 INDEX(workspaceId,fieldId,clientId). 06은 정의 배타 잠금 아래 이 공간·정의의 **모든 현재 값 행을 삭제**하고 비었음을 검사한 뒤 정의를 종료한다. 07은 같은 정의를 공유 잠금하고 활성 재확인 후에만 쓴다. FK만으로 활성 조건을 보장할 수 없어 우회 쓰기를 금지하고 이행 시에도 종료 정의에 값이 없음을 검증한다. 06은 고객 자체 판본을 올리지 않는다. 05·06 후 모든 관련 상세/설정 투영을 무효화한다. 종료→활성, 종료 정의 개명·값 추가, ID 재사용 금지. 동명 재생성은 별개 ID와 0건에서 시작한다. 원문 파기·감사·백업 복원 기준은 Q-005에 따른 이행 전제다. (fieldId,W) FK는 종료된 부모도 참조할 수 있다. 07·06 외 배치·이행·복원에도 동일 순서와 활성 조건을 강제하고, 종료 정의에 남은 값이 한 건이라도 있으면 전환을 막는다. 06에서 개별 고객 revision을 올리지 않으므로 정의·상세 무효화는 고객 판본과 별개다.
- **초기화 후보**. `client-seed.ts`의 Client/Lead 및 Company Title (Pre-filled on documents), Phone Number, Website는 화면 대응 원명이다. 실제 기본 배포 대상은 표본 고객과 구분한다. 신규 공간에 이 사전을 적용하는 안은 일반 가입의 공간 생성 조정자가 동일 T에서 Clients 초기화 port로 한 번 호출한다. 초대 가입·로그인·GET·재가입 때 재삽입하지 않는다. 기존 공간은 확인된 공급 이력과 매핑으로 한 번 이행한다. 미제공과 삭제를 구별할 수 없으면 자동 채우지 않는다. 사전 나열은 초기 순서를 보존하도록 태그는 앞에서부터, 정의는 역순으로 position을 발급한다. 사용자가 추가한 정의는 최신 생성 우선, 개명은 위치 유지. 05로 내장 라벨을 저장하면 일반 원명으로 바뀌며 06 삭제도 가능하다. 내장 키를 지운 뒤 같은 원명이 다시 생겨도 번역 키를 추정하지 않는다.
- 기본 공급이 승인되면 초기화·이행 완료 여부는 공간별 이행 기록으로 판별한다. 같은 공간을 동시에 초기화하지 않도록 신규 공간 생성 T 또는 동결된 기존 공간의 단일 이행 배치만 허용한다. 사용자가 전부 삭제한 공간을 최초 공간처럼 처리하지 않는다.

<a id="commands"></a>
## 3. ClientCommand · 실행 의도와 결과 확인

[공통 C06](../API-SPEC/COMMON.md)과 [개인 설정](USER_SETTINGS.md)의 결합·마감 패턴을 고객 수명에 적용한다. 순수 DB 변경 여섯 종류는 **최소 확정 결과만** 재생한다. 현재 고객 전체·삭제 전 원문·이메일·자산을 결과 캐시에 보관하지 않는다. 적용 API는 01·02(결과 조회만), 03~08(변경)이다. 같은 소속에서 동일 키의 다른 동작·대상도 거절하므로 공통 기본안보다 키 범위를 넓게 잡는다.

| 물리 열 | 타입·기본 | 출처·의미 |
| --- | --- | --- |
| workspaceId, membershipId, actorId | W, ID, ID | 현재 회원 소속과 그 사람 Actor. (membershipId,W)→WorkspaceMember(id,W), (actorId,W)→Actor(id,W). T1에서 현재 User 귀속·사람 유형과 Actor.workspaceMemberId까지 대조. 두 FK는 같은 공간까지만 강제한다. T1·T2와 결과 확인은 사람 Actor가 그 소속에 정확히 하나이고 귀속도 불변임을 검사한다. 중복·누락·오연결은 임의 첫 행 선택 금지. 회수된 동일 소속을 새 계정에 재배정 금지 |
| intentHash | 지문 | 고정 버전의 서비스·Clients 전용 구분자와 무작위 UUID v4 의도 키 바이트로 만든 SHA-256. PK(workspaceId,membershipId,intentHash). 같은 소속의 키를 다른 동작·대상에 쓰면 충돌시킨다 |
| operation, state | ClientOperation, ClientCommandState 기본 BOUND | 03 CREATE 고객, 04 ADD_FIELD 정의, 05 RENAME_FIELD 개명, 06 REMOVE_FIELD 종료, 07 SET_VALUE 원문, 08 SET_AVATAR 교체/제거. 상태는 아래 표 |
| bindingVersion, keyVersion, bindingHash | 수?, 수?, 지문? | 정규화·직렬화 버전과 HMAC 키 버전(각각 양수), 원 입력 비교값. RETIRED만 세 값 모두 NULL |
| executionHash | 지문? | BOUND만 필수. 서버에서 확인한 User·세션 ID·loginVersion·W·소속·소속 판본·Actor·의도에 결합한 별도 용도 HMAC. binding과 동일 keyVersion 아래 별도 용도 키를 쓰며 refresh가 회전해도 같은 로그인 세대만 실행 가능 |
| clientId, contactId, fieldId | ID? 각각 | 요청 대상과 적용 결과의 식별자. 03 고객·기본 담당자와 04 정의는 APPLIED에서 처음 채움. 05·06 정의, 07 고객+정의, 08 고객은 결합부터 보관. 타 동작의 불필요한 열은 NULL |
| clientRevision, fieldRevision, valueRevision, imageRevision | 수? 각각 | APPLIED에만 아래의 당시 판본. 일반적인 최신값과 구별. 07 fieldRevision은 쓰기에 사용한 정의 판본 |
| createdAt, executeBefore, replayUntil | 시 각각 | T1 결합 시각, 서버 정책상 실행 상한, 결과 확인 상한. createdAt < executeBefore < replayUntil. 재시도로 연장 금지 |
| endedAt, retiredAt | 시? 각각 | 적용/미실행 종료 시각, 비교·결과 파기 시각. BOUND는 둘 다 NULL, APPLIED·CLOSED는 전자만, RETIRED는 둘 다 필수 |

- 입력 지문은 서버 전용 HMAC-SHA256이다. 길이와 타입을 명시한 고정 순서로 도메인·버전·PK·동작·경로 ID와 검증한 DTO 전부를 묶는다. 03은 선택 공란→NULL, 이름/이메일 trim, 중복 제거한 태그 UUID 바이트순, 04·05는 **대소문자를 유지한** trim 원명, 06은 질의 판본, 07은 두 판본과 원문(공란 포함), 08은 판본과 assetId 또는 명시 NULL이다. 언어·request ID·목 키·현재 조회값은 제외한다. 과거 입력은 당시 규격으로 다시 비교하고 저장 기한까지 구 버전/키를 유지한다. 미지원 규격·키 유실은 503으로 실행을 막고 별도 조회로 확인한다. 모든 UUID는 대소문자에 무관한 동일 16바이트, 판본은 검증된 정수, 문자열은 길이와 UTF-8 바이트, NULL·배열은 명시 태그와 원소 수로 구별한다. 결합 버전에 operation별 필드 순서·정규화·실행 지문 형식도 포함한다. intentHash/직렬화 잠금 키는 계약 또는 비밀키 회전과 독립적으로 계속 찾을 수 있어야 한다.
- operation별 **APPLIED의 정확한 비NULL 결과**는 03 (clientId,contactId,clientRevision=0), 04/05/06 (fieldId,fieldRevision 각 0/양수/양수), 07 (clientId,fieldId,clientRevision≥1,fieldRevision,valueRevision≥1), 08 (clientId,clientRevision≥imageRevision≥1,imageRevision)이다. 그 외 결과 열은 NULL. BOUND/CLOSED는 기존 입력 ID만, RETIRED는 대상 ID·결과 판본 전부, bindingHash·executionHash와 두 버전을 비운다. intentHash는 남긴다. PK와 Actor·동작·상태·시각은 유지한다. 이후 결과 조회는 API의 기한 경과 분기만 허용한다.
- 지문 길이·상태별 각 열의 IS NULL/NOT NULL·상한·시각 순서를 CHECK한다. APPLIED는 createdAt ≤ endedAt < executeBefore, CLOSED는 createdAt ≤ endedAt, RETIRED는 retiredAt ≥ replayUntil 및 retiredAt ≥ endedAt이다. 적용 판정 시각은 최종 조건부 변경 시점으로 commit/응답 시각과 다르다. 대상 열은 해당 시점의 **식별자**라서 종료·정리 후에도 원 명령 확인이 가능하도록 생존 FK를 두지 않는다. 외부 입력을 대사에 그대로 쓰지 않고 작업별 유효 대상 결합 후 결과를 같은 T에서 검증한다.
- 소속별 PK로 정확히 한 건 조회, BOUND의 executeBefore와 APPLIED/CLOSED의 replayUntil에 상태별 부분 인덱스, (workspaceId,actorId,createdAt)로 수행자와 처리 경과를 대조한다. 이 표는 최소 변경 증거다. 영구 감사·복원 사본으로 사용하지 않는다. 필수 별도 보안 이력이 결정되면 동일 T에 안전한 주체·동작·결과만 남기고 보존/법적 처리는 별도로 검증한다.

| 상태 전이 | 가능 조건·기록 | 경합·실패·후행 처리 |
| --- | --- | --- |
| 없음 → BOUND 입력 결합(T1) | 현재 N과 업무 대상, 규격, 의도 첫 점유. 요청 ID와 구별하여 입력 대상 ID·버전·지문·실행 문맥·마감 등 결합 정보만 독립 확정 | 선점 실패 시 최신 원장 재판정. T1 유실은 미관측 또는 BOUND일 수 있다. 외부 실행·업무 변경 없음 |
| BOUND → APPLIED 적용(T2) | 동일 입력·세대에서 잠금 후 실행 상한 미만이고 아래 저장 조건 충족. endedAt과 결과를 본 데이터와 같이 저장하고 executionHash 제거 | 응답 소실 시 원 결과만 반환. 고객이나 파일을 재생성하지 않는다 |
| BOUND → CLOSED 미적용 | 기한 이상 또는 최종 업무 충돌로 미적용 입증. endedAt≥createdAt, 실행 지문 제거. 종기가 지났어도 이 순서를 지킴 | 변경 전이면 같은 T에서 종료만 commit. 중간 오류면 업무 전체 rollback, 같은 의도 잠금으로 재진입해 원장 재조회 후 동일 결합의 BOUND만 별도 종료한다. 동시 재시도가 이미 APPLIED라면 그 결과를 우선한다. 같은 원인이라도 CLOSED 확정 전에는 최종 거절로 응답하지 않는다. 일시 장애는 BOUND 유지. 세대가 다른 요청·잘못된 입력·화면 이탈로 강제 종료하지 않는다 |
| APPLIED/CLOSED → RETIRED 재사용 차단 | replayUntil 이상이고 endedAt 이후에 정리 주체가 대상 키를 다시 잠가 retiredAt 설정 및 위 결과 삭제 | 조회·동일 키로 다시 열지 않는다. 상한 이후 410은 성공/실패 증명이 아니다. 만료 BOUND도 먼저 CLOSED로 바꾼다 |

그 밖의 전이, 결과 덮기, 이미 처리한 키의 새 실행 금지. 정리 후보는 기한 인덱스로 잠금 없이 찾고 의도별로 다시 잠근 뒤 상태와 기한을 재판정한다. 행부터 선점해 실행자와 잠금 순서를 뒤집지 않는다. 재사용 차단용 행도 연결정보다. Q-005·026의 보존 기간·키 관리·옛 의도 차단 대안이 없으면 지문까지 지우고 현재 키처럼 수용하지 않는다.

<a id="transactions"></a>
## 4. 같은 공간의 저장·회수·복구 순서

1. **읽기 R**. 01·02 일반 조회는 read-only RepeatableRead 한 snapshot에서 권한과 원본·정의·값·참조·건수를 맞춘다. 공간별 일괄 조인/분리 조회로 다대다 곱집합·N+1을 피한다. 그 T를 닫은 뒤 5-4처럼 **별도 최신 읽기**로 반환을 판정한다. 별도의 짧은 READ COMMITTED T(행 잠금 허용, 업무 DML 없음)에서 아래 순서로 User·W·소속·Actor·해당 접근 대상·기기·세션을 공유 잠금하고 대기 뒤 현재 시각·계정·로그인 세대·유효기간·역할·소속과 공간 접근 판본·목적을 대조한다. 목록은 W의 접근 변경 직렬화 규약을 이용하며 고객 전 행을 잠그지 않는다. 판본 불일치면 투영 폐기 후 새 R 1회 이내 또는 거절, 자격 상실이면 즉시 거절한다. 일반 업무의 표시는 첫 snapshot 기준이고 이미지 바이트는 5-5가 다시 인가한다. 자격 만료는 잠금 대기 후 마지막 DB 시각으로 판정한다. 최종 판정 뒤 변경은 다음 요청에 적용한다. 이미 전달한 사본의 회수를 보장하지 않는다.
   - **결과 R**은 대량 투영 없이 위 최신 T에서만 처리한다. 02는 현재 고객을 확인한다. 승인 뒤 마지막 문장의 새 snapshot에서 원장 PK·주체·동작 그룹·보존 중인 대상과 DB 실제 시각을 함께 읽어 상태와 기한, BOUND의 세대 일치를 평가한다. 최초 INSERT/T2가 미확정이면 직전 commit만 관측한다. 조회는 의도 선점·실행·종료·삭제를 하지 않으며 canResume은 실행권 예약이 아니다. 결과 확인과 일반 조회는 읽기 실패를 미관측/빈 결과로 반환하지 않는다.
2. **잠금 순서**. [5-4](WORKSPACE_TEAM.md)·[5-5](ASSET.md)와 같은 READ COMMITTED 및 명시 잠금 후보. 명령 PK의 transaction advisory lock(공통 namespace와 PK 바이트를 고정 매핑, 해시 충돌은 대기만 유발하며 전체 PK를 재확인, 없는 최초 행도 보호) → User·자격 → Workspace → WorkspaceMember·해당 Actor → 필요 프로젝트·접근 관계 → 설정 원본 → 고객 영역(태그 → 정의 → 고객 → 담당자·연결 → 값) → 후속 문서/하위 객체 → AssetObject → AssetLink → 기기·세션 → 명령 행·필수 이력. 각 그룹은 고정 종류와 UUID 바이트순. 필요 없는 그룹은 건너뛴다. ID 선조회가 변하면 역순 추가 잠금 없이 재시작한다. 실제 변경 행은 처음부터 배타, 읽기 검사는 공유, 일반 저장 간 W는 공유다. 권한 변경은 W 배타, 세션 종료/정지는 해당 행 변경 잠금이다. 신규 공간 초기화는 아직 미공개인 부모 삽입 T에 속한다.
3. **T1/T2 공통**. 의도 직렬화 아래 최신 권한 및 동일 소속·Actor를 재확인한다. 원장은 먼저 일반 조회하고 마지막 순서에서 다시 확인한다. 만료 결과 410 → 원 버전의 입력 불일치 409 → APPLIED는 현재 권한 아래 원 최소 결과(과거 판본/사라진 정의/소모된 파일을 신규 검사하지 않음) → CLOSED 거절 → BOUND에만 실행권과 실행 마감 재검사 순이다. 신규 결합은 대상 존재·같은 공간과 모든 하위 ID를 먼저 확인하되 새 판본·활성·미사용 판단은 T2에서 다시 한다. 회수된 소속은 결과도 볼 수 없다. 같은 계정·동일 현 소속의 새 로그인은 과거 결과 확인만 가능하고 실행 지문 불일치인 BOUND를 넘겨받지 못한다. T1과 T2는 각각 이 순서를 처음부터 취한다. T1 성공 응답을 FE로 따로 보내지 않는다.
   - 기존 의도라면 최신 권한을 먼저 검증하고 이전 입력의 대상 존재 여부로 원 결과 조회를 막지 않는다. 만료 정리도 동일 의도 잠금 → 원장 행 순이며 도메인 행을 뒤늦게 잠그지 않는다. 두 T 사이 지연이나 잠금 대기로 마감이 지나면 실행하지 않는다. 적용 시각은 모든 필수 변경과 결과를 한 번에 확정할 수 있는지 마지막으로 확인한 시각이다. 원장을 먼저 찾는 단계는 인가를 면제하지 않는다. 미결합 요청에서 파싱·대상 오류가 나면 원장을 생성하지 않는다. 새 키의 구체적 실패와 이미 결합된 키의 재생 판정을 분리한다.
   - 없음 → BOUND는 T1만 조건부 INSERT한다. PK 충돌은 기존 행 갱신 없이 새 문장으로 승자를 읽는다. T2는 원 BOUND가 없으면 새로 만들지 않는다. 최초 선조회 당시 없던 행이 나타나면 범위·동작·버전을 다시 대조한다. 원 버전 확인 불가 시 실행을 중단하며 만료·RETIRED 판정에는 옛 비밀키가 필요 없다. 새 로그인에서 원 결합이 없으면 서버가 과거 제출 여부를 추정할 수 없으므로 FE의 이전 의도 재전송 금지와 함께 적용한다.
4. **공동 확정**. 모든 port에 동일 transaction context를 전달한다. 잠금 대기 후 최신 행과 서버 실제 시각으로 User 활성·가입·역할·판본·세션·기기·로그인 세대와 각 마감을 검사한다. 종료/회수가 먼저면 차단, 저장이 먼저면 저장본 보존 후 이후 접근 차단이다. 역할 변경 후 원 요청을 새 판본으로 자동 변경하지 않는다. 상태·조건부 변경 건수·필수 이력·FK 하나라도 어긋나면 전체 업무 T를 취소한다. 결과 기록 전에 확인된 미적용과 commit 응답 유실을 구분한다. 최초 생성 행은 충돌 가능한 키의 INSERT와 필요한 자식 추가를 해당 그룹에서 처리한다. 최종 인가·마감 검증 전에는 commit하지 않는다. 병렬 실행 시 UNIQUE 충돌로 중단된 T에서 추가 조회하지 않는다. 새 T에서 이전 결과와 충돌 제약을 대조한다.
   - T2 도중 이름 UNIQUE 등으로 T가 중단되면 rollback을 확인한 뒤 동일 의도 잠금 아래 새 T에서 권한·키·입력을 다시 검사한다. 그 사이 재시도가 성공했다면 APPLIED 우선, 같은 BOUND만 미적용 종결할 수 있다. 판정 T도 실패하거나 commit이 불명확하면 결과 불명으로 회신한다. 종료가 확정된 최초 충돌에는 구체적 409, 이후 같은 요청에는 COMMAND_CLOSED다. 타 소속·다른 세대의 늦은 실행자가 원 결합을 닫지 못한다.
   - 값 또는 판본이 상한을 넘거나 시각 순서가 역행하면 성공으로 처리하지 않는다. 업무 T를 rollback하고 내부 오류로 격리한다. 기한이 지난 BOUND의 종료는 실행과 같은 잠금 아래 정리가 담당한다. 실행 시각 마감이 지났어도 앞선 T2가 미확정일 수 있어 GET에서 임의로 closed라 응답하지 않는다.

| T2와 실제 경합 | 판정과 rollback |
| --- | --- |
| 03 · 동시 등록 | 기존 태그 전부를 공유 잠금 후 집합 크기·공간 확인. 위 2.1 순서와 태그 연결 전부, 생성 증거 하나만 확정한다. 같은 키의 지연 요청은 원 결과, 다른 키의 동명·동일 이메일은 별개다. 없는 태그·순환 FK 실패·일부 연결 실패면 전부 미생성 |
| 04·05 · 동명 최초 생성/개명 | 04는 새 ID INSERT, 05는 활성 정의와 기대 판본 일치 시 원명·비교키·builtIn=NULL·시각·판본 갱신. 같은 이름 저장도 새 의도면 +1. 이름 선조회만 믿지 않고 활성 UNIQUE의 승자만 확정한다. 이름 경합은 해당 제약만 409로 분류하고 타 제약은 은폐하지 않고 내부 실패 처리 |
| 06 대 05·07 | 06은 확인받은 정의 ID·판본을 잠그고 종료한다. 05 선행이면 낡은 확인 거절. 07이 먼저면 그 값도 확인한 전체 삭제 범위에 포함된다. 06 선행이면 기다린 07은 종료를 확인해 거절한다. 07이 정의 잠금을 먼저 잡으므로 정의 잠금 후 값 전부 제거 중 뒤늦은 최초 INSERT가 끼지 않는다. 제거 실패 시 정의·모든 값 복원. 04 원 키 재생은 종료된 ID의 최초 결과만 주며 재등록은 새 키·새 ID다 |
| 07 · 최초 대입/변경 | 활성 정의 공유 + 정의 판본 일치 → 같은 공간 고객 배타 → 값과 최초 저장 근거가 없고 기대 0이면 조건부 INSERT, 있으면 해당 값 판본 일치 UPDATE. 동일 쌍·같은 기대 판본에서 하나만 성공하며 PK와 행수 확인. 값과 고객 판본을 함께 +1. 같은 값·빈 값도 새 명시 저장이면 증가한다. 다른 고객/필드의 판본은 불변. 다른 필드 편집은 같은 고객 행에서 차례로 적용하고 같은 정의의 서로 다른 고객 편집은 정의 공유 잠금 아래 병행한다 |
| 08 · 07과 교차 | 고객 배타로 두 쓰기를 짧게 직렬화하되 이미지 판본만 비교한다. 서로 다른 저장이면 최신 고객 판본에서 각각 +1, 같은 이미지 판본 교체·제거 중 하나만 성공한다. 이전 07을 이유로 정상 이미지 요청을 거절하거나 이미지 저장으로 텍스트를 덮지 않는다 |
| 08 · 파일 정리 | 잠긴 고객과 해당 공간 CLIENT.AVATAR(`ownerId=slotId=clientId`)의 단일 ACTIVE를 대조한다. 새 STAGED는 업로더 User·당시 소속·W·CLIENT_AVATAR·targetId·실제 판독·만료·첫 연결을 재검사한다. 이전 ACTIVE를 RETAINED 또는 근거 있는 RELEASED로 먼저 옮기고 새 CURRENT/ACTIVE(boundRevision=새 imageRevision)와 LINKED·고객 판본·결과를 같이 확정한다. current는 고객과 현재 활성 연결을 기준으로 판정한다. 제거는 신규 연결 없음. 08은 교체·제거 명령이다. 현 ACTIVE의 재지정은 새 수신이 아니므로 원 키 재생 외에는 상태 충돌이다. 화면에서 미변경이면 호출하지 않는다. 정리가 먼저 DELETING이면 연결 거절, 연결이 먼저면 정리가 최신 링크를 보고 중단한다. 교체 실패면 기존 참조를 유지하고 미연결 파일은 5-5 마감 대상이다 |

- 교착·직렬화 중단으로 rollback을 입증한 순수 DB T만 같은 키·입력으로 제한 재시도(최대 1회 후보)한다. 명령 잠금 대기 한도 초과는 OPERATION_PENDING, commit 불명은 새 연결에서 결과 먼저 확인한다. 미관측은 늦은 T1 가능성이 남는다. 키나 원 입력을 잃으면 조회 가능한 범위만 복구하며 이름·이메일·현 값 비교로 성공을 확정하거나 새 생성을 자동 시도하지 않는다.
- 메일·외부 저장·정리 실행은 D03 T 안에 없다. 등록은 통보하지 않으며 DB 결과와 내부 조회만 필요해 고객용 outbox를 만들지 않는다. 외부 저장의 WRITE_UNKNOWN, 대사권/기한, 지연 쓰기·삭제와 복원은 5-5 원장이 책임진다. 불명은 미사용/실패로 단정하지 않는다. 권한 상실 후에는 이전 URL이나 요청 수신 이력으로 읽을 수 없다.

<a id="ports"></a>
## 5. 협력 port와 보존 범위

단방향 호출은 **업무 use case → 제공자가 공개한 좁은 port → 자기 저장소**다. 모든 내부 호출은 검증 주체·공간·목적·대상 ID와 같은 추상 TransactionContext를 받는다. 조회/쓰기 문맥 혼용·누락은 거절한다. domain/application에 HTTP·Nest 구현·Prisma·공급자 타입이나 타 모듈 repository를 노출하지 않는다.

| 호출 방향 | 입력·반환·조건 |
| --- | --- |
| Clients → Auth 세션 확인·Workspace 접근 query | User/세션/기기·loginVersion, W와 기대 소속/판본 → 활성 JOINED 소속·역할·WORKSPACE_MEMBER Actor 및 현재 접근. 역할·Actor 불명은 허용하지 않는다. 계정 정지·5-3 현재 세션 종료·5-4 소속 회수 뒤 새 실행/조회 불가. 회수가 고객이나 다른 공간을 삭제하지 않는다 |
| 가입 초기화 조정자 → 공간 생성과 Clients 초기 사전 쓰기 | 승인된 신규 W와 초기 사전으로 같은 T에 한 번. 별도 초기화용 제공 port는 Clients의 일반 인증 use case나 Workspace를 역호출하지 않는다. 일반 가입의 초기 공간 확정 실패 시 함께 rollback, 기존 공간 수락에는 미적용 |
| Projects/문서/폼/청구/비용 → Clients의 ClientReferenceQuery | W·허용 목적·clientId 집합·선택 contactId 집합 → 고객별로 해당 W의 원본 ID와 허용 표시명·수신자만. 담당자 집합은 한 번에 한 고객에 한정하며 일괄 고객 조회는 고객별 결과를 구분한다. 청구 수신자가 복수이면 일부만 일치해도 전부 거절한다. 유효한 폼 공유를 통한 공개 제출에서는 내부에서 공유 대상 고객의 유효성만 확인하고 응답자에게 고객 명단·연락처를 반환하거나 고객을 자동 생성하지 않는다. 호출자가 프로젝트 J·상위 대상·상태를 그 T에서 확인한다. 후순위 문서는 ID만 선조회하고 고객 잠금 뒤 문서를 잠가 관계를 재검사한다. 고객이 바뀌었다면 역순 추가 잠금 없이 중단한다. 제한 프로젝트만 허용된 경우 검증된 프로젝트에 연결된 고객의 displayName 한정. 명단·이메일 역조회 금지. 상세 탭에서 이 모듈이 다른 업무를 역호출하지 않는다 |
| Search → Clients의 표시 query | 현재 N과 조건에 맞는 ID·담당자명/고객명·회사명 등 실제 검색 표시만. ID별 중복 제거와 접근 제외 후 집계한다. 전체 연락처·값·이미지를 검색용으로 복제하지 않는다. 홈은 NAV-03 각 업무 요약을 통해 허용된 표시만 소비한다. 독립 고객 source나 전체 고객 조회를 가정하지 않는다 |
| Assets 읽기/수신 → Clients FileAccessQuery, Clients 저장 → Assets 링크 port | 전자는 부모의 존재·현재 N·목적·슬롯·판본만 반환하고 Assets를 호출하지 않는다. 목록·상세의 참조 읽기는 같은 snapshot에서 자산 공개 query port가 고객 ID별 현재 AssetRef와 허용된 표시명을 반환한다. 링크 쓰기는 이미 검증한 부모와 잠근 자산·기존 참조를 대조해 같은 T에서 원본/링크/참조 결과를 돌려준다. 두 하위 제공자를 별도로 조립해 각자의 상위 use case가 서로를 import하지 않는다 |

- **선저장**. 5-9 프로젝트의 신규 고객 창과 5-14 제안의 신규 고객은 03을 독립 확정한다. 후속 프로젝트도 제안에 앞서 독립 확정한다. 프로젝트/제안은 성공한 자식 ID와 각각의 의도를 재사용한다. 5-6에서 제안 선저장 전 관측한 발신자·브랜드 판본 대조에 실패해도 이 고객은 남는다.
- **시점값**. 제안은 `recipient.contactId/name/email`에 기본 담당자 ID·고객 표시명·담당자 주소, 계약은 고객/프로젝트와 실제 확정한 당사자 입력, 청구는 생성 시 customer 표시와 기본 담당자 이름/주소를 각 소유자가 공동 복사한다. 청구 발송·폼 공유 시 실제 선택한 수신자와 당시 주소·공유 관계는 각각 다시 검증하고 별도로 고정한다. `create-invoice-store.read`의 표본 목록 표시명 재해석과 저장 문서 본문을 구별한다. 고객 필드 이름·회사 직함 표시·연락처·이미지 변경이나 소속 회수로 기존 문서·발송·공유·장부 snapshot을 재작성하지 않는다. 권한 없는 과거 자료의 열람도 허용하지 않는다. [5-14](PROPOSAL.md#proposal-rows)는 당시 담당자 ID를 recipientContactId로 저장하고 clientId·W와 복합 검증한다. 01 화면은 이름·이메일만 받는다.
- 후속 5-9·14·16·17·19·21·22·26·27·29에서 관계 FK/공유 유효성·현재 조회/과거 표시와 선저장 충돌을 재대조한다. 5-12의 신규 청구 진입은 5-17의 동일 선택, 5-25 입금 표시는 5-19의 기록을 통해 연결한다. 고객·태그 원본 삭제 및 추가 연락처 CRUD, 구형 엔진/작업공간 전체의 삭제 정책은 이 계약에 없다.

<a id="migration"></a>
## 6. 기존 구조와 이행·장애 복구

1. **직접 확인한 기반**. [Prisma](../../../../BE/prisma/schema.prisma)의 ObjectDefinition(공간별 apiSlug, 대표 속성), AttributeDefinition(Object/List 구분, 부모별 slug·정렬), RecordDefinition과 RecordAttributeValueDefinition(여러 타입 열과 대상 참조)은 별도 업무다. 생성 DTO의 선택 creationId·속성별 배열, RecordWriteService의 문맥·스키마·관계/빈 값 처리, WorkspaceAccessQuery의 기존 소속 확인만으로 기본 담당자·단일 텍스트·정의 전체 제거·파일 슬롯·회수 판본을 보장하지 못한다. `@@unique([id,workspaceId])`가 있어도 Record 값의 단일 ID FK가 전부 같은 공간을 강제하지 않는다. 범용 쓰기를 우회 경로로 열지 않는다.
2. **SQL**. [기존 migration](../../../../BE/prisma/migrations)에서 20260611000000/20260611010000의 Company·Contact는 각각 20260911010000/20260910040000에서 DROP CASCADE됐다. 20260913010000·18010000·21010000의 소속/Actor 및 이후 복합 UNIQUE, 20260921020000의 범용 테이블 이후 0923·0928·0930의 slug·값, 1001~1008의 config·정렬·Object/List XOR와 List FK 제거/후속 재도입, 20261112090000의 대표 속성 참조를 구분한다. 구형 부모 삭제는 종속 CASCADE, 대상 참조 SET NULL, 작성 Actor RESTRICT 등 서로 다르다. User·W 삭제→소속·Actor CASCADE는 새 D03의 RESTRICT와 충돌할 수 있다. 기존 정의/Actor/사용자/공간부터 삭제해 이행하지 않는다.
3. **확장 순서**. 실제 DB·백업 확인은 미실행이다. 이행 전 적용 이력·UUID/복합 UNIQUE·Actor 사람 귀속·기존 데이터 출처·건수·고아·다중 연락처·상충 slug/공간·NULL/초과 길이·내장 번역명/키 중복·파일 소유와 외부 버전을 조사한다. 담당자나 기본 지정, 단일값·과거 파일·생성 순서를 입증할 수 없는 건 자동 변환·병합하지 않는다. 목 표본을 실데이터로 반입하지 않는다. 확인 가능한 기존 자료만 원본별 ID 대응과 이행 배치 증거를 보호해 보관한다.
4. **후속 구현 순서**. 기존 SQL·checksum 불변. 5-4·5-5 기반과 Actor 키를 먼저 검증하고 새 enum·sequence, Client(기본 ID 열 포함, 역 FK 제외)·사전·정의, ClientContact 및 참조 UNIQUE, 지연 FK 추가, 연결·값·명령 순으로 만든다. SQL 전용 CHECK/부분 인덱스/지연 FK·collation을 생성 SQL과 대조한다. 변경·삭제분을 빠짐없이 추적할 근거가 없다면 복사 **전** 원본 쓰기를 동결한다. 추적 가능하면 격리 이행 후 동결하고 최종 차분까지 반영한다. 양쪽 모두 position 수동 적재 시 다음 sequence 값이 기존 최댓값보다 큰지 대조하고 공간별 수·기본 관계·텍스트/판본·태그 집계·이미지 슬롯·참조·과거 문서를 검증한다. T 끝에서 지연 FK와 실제 commit 오류를 확인한다. 빈 고객/빈 설정 직접 진입과 구 API 병행 읽기를 검증하기 전 새 쓰기를 열지 않는다.
5. **복구**. 구형 Object·Record 소비자는 구 계약을 유지한다. 같은 자료에 이중 쓰기 금지. 전환 전 실패는 격리본만 되돌리고 원본 보존, 전환 뒤 신규 결과가 생기면 쓰기 중지·명령 및 원본/파일 대사·전진 보정 또는 검증된 일관 복원으로 복구한다. 삭제한 필드/값·회수 권한·사용한 키가 옛 백업으로 되살아나지 않도록 폐기·권한·명령 이력을 재적용하기 전 제공 금지. 역변환 증거 없이 단순 구버전 전환·파괴적 정리 금지.
6. **구현 인계**. DB07에 따라 모든 표와 열·관계·제약·enum·인덱스의 의미를 위 한국어 설명과 Prisma `/// 기능 : ...`에 맞춘다. migration에서 `COMMENT ON TABLE/COLUMN`을 반영하고 실제 catalog의 설명·복합키 순서·지연 여부·부분 조건·실행계획·rollback까지 대조한다. 보존/실데이터 충돌·기본 사전 공급과 원본 증거 부족은 [미결](../../OPEN_QUESTIONS.md#clients-5-8)을 따른다. 표제·목적은 테이블 설명, 열 표의 업무 의미와 공통 묶음의 동일 열 설명은 각 열의 COMMENT 기준이다.

### 2차 보완 · 값 행 부재와 종료 집합

- 03은 고객과 요청으로 만든 기본 담당자 및 선택 태그 집합을 동일 W에서 실제 반환 키로 [대조](COMMON.md#work-commit)한다. 이메일·고객명 일치만으로 재사용하거나 독립 추가 담당자 등록으로 확장하지 않는다. 고객 J의 근거가 된 프로젝트와 다른 P의 권한을 합치지 않는다.
- 06은 정의 배타 후 새 문장에서 잠긴 활성 정의의 (W,fieldId,clientId,valueRevision) 집합을 정하고 DELETE RETURNING과 양방향 비교한다. 0개도 가능하다. 종료 정의 1행과 이력까지 확인한다. 다른 정의의 값 변경은 섞지 않는다. 고객별 07·08 저장이 아니므로 고객이나 이미지 판을 증가시키지 않는다. 07이 먼저면 그 값까지 제거하고 최초 07 결과는 그대로다. 세부 캐시는 고객 판만으로 검증하지 않는다.
- 07의 값 판 0은 **활성 정의에서 저장 근거도 없는 쌍**이다. 빈 문자열·공백 저장도 행과 양수 판이 남는다. 최초 실재 판과 최신 판은 보호된 변경 근거에서 W·정의·고객별로 확인한다. 기한 후 ClientCommand가 대상을 비우기 전에 이행 기준선 또는 07 집합에서 최소 대응을 남긴다. 정의 종료 증거가 있는 경우만 이후 값의 정상 부재다. 활성인데 판이 건너뛰거나 값이 없으면 0으로 재입력시키지 않는다. 02·07은 같은 관찰/잠금 집합 안에서 확인하고 복원 시 전수 대조한다. 표시 내용은 장기 증거에 넣지 않는다.
- 08은 소유 슬롯의 이전/신규 ID·이미지 판·고객 판을 같은 T에서 확인한다. 값/이미지 교차는 같은 고객에서 순차 적용하되 서로의 개별 판을 덮지 않는다. 회수·실패로 연결이 무산된 신규 파일은 수신 원본의 정리 대상이다.
