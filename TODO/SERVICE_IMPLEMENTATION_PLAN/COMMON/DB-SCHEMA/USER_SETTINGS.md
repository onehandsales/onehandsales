# 개인 표시 프로필과 알림 선호 · D01

2026-12-24 KST · [5-7 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-7-review-20261224) · **draft**. [배정](../../DETAILED_DESIGN_PLAN.md#unit-5-7) · [SETTINGS 08~11](../API-SPEC/SETTINGS_API.md#personal-contract) · [DB01~08](COMMON.md) · [조건부 범위](../../OPEN_QUESTIONS.md#personal-5-7)

<a id="boundary"></a>
## 1. 하나의 계정에서 독립적으로 바뀌는 값

| 소유자와 원본 | 판단과 이유 | 누가 어느 값을 읽고 바꾸는가 |
| --- | --- | --- |
| User의 [User](AUTH.md) | 기존 계정 PK와 상태·전역 설정을 재사용한다. 가입 이름 한 칸과 로그인 때 갱신 가능한 주소는 편집한 이름·성·직함·표시 주소 및 각 저장 판본을 표현하지 못한다 | 활성 본인 판정과 초기 복사에만 사용한다. 이 단위에서 User 컬럼을 추가하거나 표시값으로 자격·전역 설정·lastLogin·updatedAt을 갱신하지 않는다 |
| User의 UserDisplayProfile | 신규 1:0..1. 긴 두 이름·직함·주소와 사진 참조의 동일 시점 저장 및 현재 표시 전용 원본 | [08](../API-SPEC/SETTINGS_API.md#api-settings-08) 본인 편집·이름, [09](../API-SPEC/SETTINGS_API.md#api-settings-09) 변경. 표시 판본은 이 행 단위 |
| User의 UserNotificationPreference | 신규 1:0..1. 프로필과 무관한 저장·잠금·기본값 수명. 알림별 행이나 공간별 복제 없이 한 묶음 | [10](../API-SPEC/SETTINGS_API.md#api-settings-10) 본인 조회, [11](../API-SPEC/SETTINGS_API.md#api-settings-11) 전체 대입. 데스크톱 모의 상태·기기 토큰·발송 이력 제외 |
| User의 UserSettingsCommand | 신규 1:0..N. 동일 값 저장, 응답 유실 뒤 더 최신 저장, 같은 키의 다른 입력을 현재 행만으로 구별할 수 없다. 두 작업이 같은 형식의 최소 결과를 사용 | 09/11은 각각 다른 의도 범위. 08/10이 원 요청을 실행하지 않고 해당 결과만 확인한다. 소속 FK·공간 권한이 필요한 CompanyCommand나 세션 결과를 전용하지 않는다 |
| Assets의 [AssetObject·AssetLink](ASSET.md#atomic) | 5-5 후보 재사용. 원본·바이트·참조 상태를 중복 저장하지 않는다 | 개인 사진의 현재 참조만 가리킨다. 가입 증명, 과거 작성자, 회사 로고, 공개 프로필과 슬롯을 공유하지 않는다 |

**협력 방향**. 단일 NestJS 안에서 User의 개인 설정 application이 조정한다. presentation이 전송 형식·인증 연결·응답 변환, domain이 표시값·간격·동등성, infrastructure가 Prisma·SQL·키 보호를 맡는다. 다른 모듈의 repository·구현 타입을 가져오지 않는다. 아래 port 명은 제안이다.

- Auth 가입 조정 → User 계정 생성 port가 내부 User.id와 초기 표시값을 함께 만든다. 일반·초대 신규 계정 **최종 확정 T**에서만 수행한다. 5-3 확인 전 시도·제한 자격, 기존 계정의 초대 수락·재로그인·소셜 연결에는 만들지 않는다. 계정·필수 소속·초기 프로필·세션 중 하나라도 실패하면 내부 공동 확정을 되돌리고 외부 결과는 [5-2/3](AUTH.md)과 [5-4](WORKSPACE_TEAM.md)에 따라 대사한다.
- 개인 설정 use case → Auth의 독립된 세션 검사 port(서버가 검증한 userId·deviceId·sessionId·loginVersion, 읽기/잠금 context → 현재 유효/거절)와 User의 계정 상태 검사 → 자체 저장소와 [AssetReferenceQuery·AssetBinding](ASSET.md). Assets 수신·제공 → User 읽기 전용 FileAccessQuery(본인·목적·단계·참조·context → 현재 슬롯과 판본 또는 거절). 이 조회는 Assets를 재호출하지 않는다. 최초 수신 시 현재 사진이 없어도 된다.
- Workspace·Company·문서 조정자 → User의 Display query(허용 목적·현재 판정한 대상 계정 집합·허용 필드·같은 context → 활성 여부·허용 이름·내부 판본 또는 조회 실패, 주소는 `4 허용 근거가 있을 때만 별도 투영). 조정자가 공간·역할·대상별 허용 범위를 책임진다. 사용자 입력 ID를 그대로 허용 목록으로 쓰지 않는다. 회수 확인처럼 잠금이 필요하면 먼저 후보 키를 구한 뒤 아래 순서를 지켜 최종 인가한다.
- 계정 원본·표시 읽기, 세션 검사, Assets 하위 port를 각각 상위 조정자에 독립 주입한다. 현 UserModule이 AuthModule·WorkspaceModule을 import하므로 역으로 같은 모듈 전체를 import하지 않는다. 공개 계정 하위 모듈은 Auth·Workspace 조정자를, 세션 하위 모듈은 개인 편집기를 호출하지 않는다. module 등록과 호출 그래프 양쪽에서 순환을 검사한다.

<a id="dictionary"></a>
## 2. 물리 사전과 제약

모델·필드 표기가 곧 PostgreSQL 테이블·컬럼명이다. ID = Prisma `String @db.Uuid` / uuid, 문 = String / text, 수 = Int / integer, 참 = Boolean / boolean, 시 = `DateTime @db.Timestamptz(3)` / timestamptz(3), 지문 = `Bytes @db.ByteA` / bytea. enum은 같은 이름의 Prisma/PostgreSQL enum이다. ?만 NULL 허용(기본 NULL), 별도 기본 표기 외 필수·자동 기본값 없음. 세 표의 userId는 서버의 내부 계정, FK → User.id ON DELETE/UPDATE RESTRICT 후보. 연결된 계정의 임의 물리 삭제와 ID 교체를 막는다. 계정 비활성화·세션 종료는 FK 삭제 동작이 아니다.

시간은 DB의 UTC instant다. createdAt·updatedAt은 최초 동일 시각이다. 기본 now()는 transaction 시작 시각이므로 경합하는 writer는 잠금 대기 후 얻은 DB 시각을 명시해 두 열을 초기화하고 실변경 때만 updatedAt을 갱신하며 판본으로 순서를 정한다. 분은 기간이며 날짜·UTC 시각·현지 일정·금액·통화 환산이 없다. 기존 IANA timeZone과 날짜 전용 값·통화 정밀도는 보존한다. 아래 제목과 열 설명을 한글 COMMENT의 기준으로 쓴다.

### UserDisplayProfile · 계정별 현재 표시 정보와 개인 사진 참조

| 컬럼 | 타입·기본 | 의미·출처와 제약 |
| --- | --- | --- |
| userId | ID PK | 계정당 하나의 표시 원본. 편집·현재 표시·소속에서 계정으로 역조회 |
| firstName | 문 | 개인 이름. 저장 시 trim 후 1~120 UTF-16 단위. 초기 미수집만 빈 값 허용 |
| lastName | 문, 기본 빈 문자열 | 성. trim 후 0~120, 빈 값은 미사용 |
| title | 문, 기본 빈 문자열 | 개인 직함. trim 후 0~160, 회사 직책·권한 근거가 아님 |
| displayEmail | 문 | 본인 편집용 표시 주소. 초기 미수집은 빈 문자열. 09의 email을 검증·trim해 보관. UNIQUE·로그인 검색 인덱스 없음 |
| photoRefId | ID? | 현재 AssetLink.id. NULL은 사진 없음. 수신 ID나 외부 URL을 넣지 않는다 |
| photoScope | AssetScope, 기본 PERSONAL | 복합 FK에 사용하는 고정 개인 범위. CHECK PERSONAL, 외부 입력 금지 |
| revision | 수, 기본 0 | 초기 복사본 0, 실변경마다 1 증가. 표시 조회·저장의 기대 판본 |
| createdAt, updatedAt | 각각 시, 기본 now() | 표시 원본 생성·마지막 실변경 시각 |

- CHECK revision≥0, char_length 기준 firstName·lastName≤120, title≤160, displayEmail≤254. revision>0이면 이름·주소는 공백 아닌 값 필수다. 0이면 title·사진은 비어 있고 초기 이름·주소의 공란을 허용한다. DB 문자 수는 상한의 보조 방어다. 모든 writer가 [09의 UTF-16·trim·주소 검증](../API-SPEC/SETTINGS_API.md#api-settings-09)을 수행한다. 주소는 표시 행 간 중복 가능하며 인증·초대·알림 전달에 쓰지 않는다. 빈 값 제한은 단순 NULL 검사와 구분한다. trim·길이 단위·단일행 조건은 초기 복사와 09에서 같은 변환기를 쓴다. 이행 예외는 `2의 공란뿐이다.
- 초기값은 생성/이행 **한 번**만 User.displayName을 단일행 여부부터 검사하고 앞뒤 trim한 뒤 첫 ASCII 공백에서 나눠 앞부분을 이름, 나머지를 trim해 성으로 제안한다. 개인 이름의 법적 구조를 추정하지 않는다. 공백 없는 이름은 통째로 첫 칸이다. 누락·표현 불가 시 무단 절단 없이 원본 보존·불일치 분류 후 비어 있는 칸으로 시작한다. 이름을 나눌 수 없는 긴 값은 두 칸 모두 비운다. User.email은 09의 길이·형식에 맞고 본인에게 허용된 주소만 trim해 최초 복사하고 그 외는 빈 칸이다. 이 값은 본인 전용이며 이름 대체값으로 주소를 쓰지 않는다. 이후 재조회·로그인·공급자 이메일 변경 때 다시 채우지 않는다. 목의 임시 "Account"는 화면 대체 문구로만 쓴다. 최초 저장에는 전체 유효성 검사를 적용한다.
- FK(photoRefId,photoScope,userId) → AssetLink(id,scopeKind,scopeId)의 기존 후보 UNIQUE, ON DELETE/UPDATE RESTRICT, MATCH SIMPLE. NULL일 때 연결이 없고 userId FK는 그대로 적용한다. photoRefId 비NULL 역조회용 부분 인덱스는 참조 종료·대사에 쓴다. 부모 생성 시 참조는 NULL, 기존 부모에 새 링크를 만든 뒤 포인터를 갱신한다. 참조와 권한을 FK만으로 판단하지 않는다. Assets의 ACTIVE 부분 UNIQUE와 함께 현재 포인터 ↔ PERSONAL·scopeId=ownerId=slotId=userId·PROFILE.PHOTO·CURRENT·ACTIVE 단일 행 ↔ 같은 사람의 PROFILE_PHOTO·LINKED를 T에서 양방향 검사한다. 불일치·누락은 정리/편집을 막고 대사한다. AssetLink의 해당 복합 UNIQUE를 먼저 마련한다. 단일 userId PK로 사용자당 참조 상한을 보장하고 Assets의 슬롯 제약으로 역방향 중복을 막는다. Prisma의 복합 relation과 User FK가 userId를 공유하므로 생성 SQL에서 참조 열 순서·NULL 처리·두 RESTRICT를 검증한다. 모델 표현에 한계가 있으면 SQL 제약을 유지하고 공개 port의 명시 조회로 연결한다.
- PK로 대상자 일괄 조회 후 허용된 표시만 투영한다. 주소 부분 검색용 인덱스나 프로필 전체 목록은 만들지 않는다. 텍스트만 변경하면 기존 refId와 연결 당시 boundRevision을 보존한다. 현재 프로필 revision과 과거 boundRevision의 단순 동등 조건은 사용하지 않는다.

### UserNotificationPreference · 본인이 명시 저장한 알림 선호

| 컬럼 | 타입·기본 | 한 행의 의미와 출처 |
| --- | --- | --- |
| userId | ID PK | 계정당 한 행. 여러 공간·기기에서 같은 값. 본인 단건 조회만 하므로 PK로 충분 |
| app | 참, true | 문서 열람·예정 청구·주간 안내 등 업무 알림 선호 |
| articles | 참, true | 도움말·기사 수신 선호 |
| features | 참, true | 신규 기능 소식 선호 |
| subscription | 참, true | 제품 구독·결제 실패 안내 선호. 구독 계약과 독립 |
| tasks | 참, true | 마감 임박·지연 할 일 안내 선호 |
| timerMinutes | 수, 360 | 타이머 알림 간격, 분. CHECK 1..10080. 실행 중인 타이머의 누적 시간이 아님 |
| revision | 수 | 저장된 선호 판본. CHECK ≥1, 최초 변경은 1 |
| createdAt, updatedAt | 각각 시, 기본 now() | 최초 실변경과 최종 실변경 시각 |

실제 [목 저장소](../../../../FE/user-web/src/features/account-settings/data/create-notification-store.ts)의 다섯 true·360분을 **정상 최초 부재의 고정 기준값(revision 0)**으로 사용한다. 기존·신규 사용자 동일, GET과 첫 동일 값 저장은 선호 행을 만들지 않는다. DB 기본값은 11의 누락값 보완에 사용하지 않는다. 최초 실변경부터 false도 포함해 전 필드를 저장하며 기본값으로 되돌려도 행을 지우거나 0으로 되돌리지 않는다. 기본값이 바뀌면 기존 가상 0 사용자 보존·판본 전환을 먼저 설계한다. 별도 전송 동의·마케팅 수신 동의 증거가 아니다.

<a id="command"></a>
### UserSettingsCommand · 개인 설정 제출의 입력 결합과 최소 확정 결과

| 컬럼 | 타입·기본 | 서버가 저장하는 의미 |
| --- | --- | --- |
| userId | ID | 본인 계정. 결과도 해당 활성 계정만 확인한다 |
| operation | PersonalOperation | PROFILE은 09, NOTIFICATIONS는 11. 서로 다른 명령 |
| intentHash | 지문 | 임의 UUID v4 키의 범위 구분 SHA-256(32바이트). 원문 없이 요청을 찾는 안정된 식별값 |
| bindingHash, bindingVersion, keyVersion | 지문?, 수?, 수? | 정규 입력의 전용 HMAC-SHA256 32바이트, 입력 정규화 계약 버전과 서버 키 버전(각각 양수). 결과 보존 종료 시 셋 모두 파기 |
| executionHash | 지문? | BOUND에만 필수인 32바이트 실행 문맥. 별도 용도 키로 계정·동작·intentHash와 서버가 확인한 sessionId·loginVersion을 길이 구분해 HMAC-SHA256으로 결합한다. keyVersion으로 함께 관리하고 종료 시 NULL로 지운다 |
| expectedRevision | 수? | 최초 입력 판본 ≥0. 정리 후 NULL |
| state | PersonalCommandState, 기본 BOUND | 아래 4상태. 입력 결합, 적용, 미적용 종료, 재사용 방지 |
| resultRevision, changed | 수?, 참? | APPLIED에만 각각 확정 판본과 실제 변경 여부. false도 성공 |
| createdAt, executeBefore, replayUntil | 시, 시, 시 | 최초 입력 결합 시각 및 정책으로 계산한 실행·결과 확인의 배타적 상한. 자동 기본 없음. 잠금 후 한 번 얻은 DB 시각에서 계산 |
| finishedAt, retiredAt | 시?, 시? | 적용 또는 미적용 종료를 기록한 시각, 결과 정리 시각. 해당 전이 전에는 NULL |

- PK(userId,operation,intentHash)로 사용자별 결과와 동시 최초 INSERT를 구별한다. 결과 조회의 키는 세션·공간·멤버 ID에 묶지 않는다. 실행 재개에는 별도 executionHash가 필요하다. 계정과 동작이 다른 키 재사용은 별도 범위다. intentHash는 계약·서버 키 버전과 무관한 고정 namespace·식별 규격·userId·operation·키의 정규 16바이트를 길이 구분해 계산한다. bindingHash는 위 PK·bindingVersion·expectedRevision·허용 필드 고정 순서의 존재 비트와 타입·길이·정규화 값을 결합한다. 09는 누락/제거/ID와 trim한 텍스트(대소문자 유지), 11은 boolean 다섯 개와 정수 분이다. HTTP 추적 ID·인증값·사진 바이트·파일명·결과 본문을 넣지 않는다. 서로 다른 원문이 같은 정규 명령이면 동일 입력이다. 비밀 키는 DB 밖에서 관리한다. 재시도는 보관한 규격의 parser·동등성·키로 검증한다. 이행 전에 옛 입력을 현재 쓰기 규칙과 안전하게 대조할 수 있는지 확인하고 불가능하면 해당 쓰기를 닫는다. 검증 불능은 입력 불일치로 단정하거나 재실행하지 않는다.
- SQL CHECK로 길이·범위와 createdAt < executeBefore < replayUntil을 강제한다. RETIRED만 bindingHash·bindingVersion·keyVersion·expectedRevision이 모두 NULL이고 retiredAt 필수다. 나머지는 그 네 값이 모두 필수, retiredAt NULL이다. BOUND일 때만 executionHash 필수(다른 상태는 NULL), BOUND만 finishedAt NULL, 그 외 createdAt≤finishedAt, 정리 시 finishedAt≤retiredAt 및 replayUntil≤retiredAt이다. APPLIED만 결과 두 값 필수, 나머지는 두 값 모두 NULL이다. APPLIED의 resultRevision = expectedRevision + (changed이면 1, 아니면 0), 비교 연산은 bigint로 승격한다. 상태별 IS NULL/IS NOT NULL을 명시한다. 실제 실행 시각은 잠금 후 판정하며 commit 완료 시각을 미리 가정하지 않는다. APPLIED는 finishedAt < executeBefore도 검사한다. T1·T2·마감·정리 각각 마지막 필수 잠금 뒤 얻은 `clock_timestamp()`를 저장 정밀도(밀리초)로 한 번 변환해 비교와 기록에 같이 쓴다. 실행 기한과 같으면 적용할 수 없다. 선행 기록보다 이르거나 기한 계산이 역전된 시각은 상태를 진행하지 않고 오류로 격리한다.
- BOUND의 executeBefore 및 APPLIED/CLOSED의 replayUntil 각각에 상태 조건부 인덱스로 마감·정리 대상을 찾는다. 매 요청의 조회는 PK다. 파기 후 남는 사용자 연결·지문도 보호 정보다. 기간, 최종 익명화·삭제와 옛 키의 재사용 방지 대안은 Q-005·026 전까지 확정하지 않는다. tombstone을 지운 뒤 옛 키를 새 의도로 허용하지 않는다.

<a id="atomic"></a>
## 3. 저장 순서와 경합

| 현재 → 다음 | 허용 조건·변경 | 실패·금지 |
| --- | --- | --- |
| 없음 → BOUND 입력 고정 | 09/11의 현재 본인 확인과 구조·값 검증 후 T1에서 새 키·입력·실행 문맥·두 기한을 고정한다 | 선점 이전 오류는 업무 변경 없음. 먼저 결합한 값과 다른 명령은 409 |
| BOUND → APPLIED 적용 | 같은 입력·실행 문맥, 실행 마감 전, 현재 자격·판본·최종 값·참조 유효. T2에서 executionHash 해제·finishedAt·결과 두 값과 업무를 함께 기록 | 판정 전 일시 실패는 T2 전체 rollback, 원래 BOUND만 남아 동일 입력으로 재개 가능 |
| BOUND → CLOSED 미적용 종료 | 원 실행의 판본·최종값·파일 조건 거절 또는 마감 도달. 업무 변경 없이 executionHash 해제·finishedAt 기록 | 결과 불명·lock timeout을 종료 사유로 쓰지 않는다. APPLIED를 취소로 바꾸지 않는다 |
| APPLIED / CLOSED → RETIRED 기한 종료 | replayUntil 이상일 때만 별도 정리 T로 결과·입력 지문·두 버전·기대 판본을 비우고 retiredAt 기록 | 결과 조회로 기한을 연장하지 않는다. 재활성·재실행·나머지 전이 금지 |
| 프로필 0..n → 유지 / n+1 | 09에서 최신 판본과 일치한 뒤 최종 텍스트와 사진 자산 비교. 바뀐 필드·포인터·판본·updatedAt만 교체 | 기존 사진 재지정·같은 정규값은 포인터·시각·판본 유지. 새 수신 ID는 별개의 교체 |
| 선호 가상 0 / 저장 n → 유지 / n+1 | 11에서 최신 판본 대조 후 6값 비교. 실변경 시만 INSERT 또는 전 필드·판본·updatedAt 갱신 | 값이 같아도 새 의도의 기대 판본이 낡으면 충돌. 다른 설정 판본으로 덮지 않는다 |

1. **읽기 R**. 08/10은 동일 읽기 context의 한 snapshot으로 본인·설정·필요한 파일·선택 결과를 읽는다. 단일문이면 별도 transaction 없음, 여러 문장이면 읽기 전용 Repeatable Read. 결과 조회·민감값(이름과 선호 포함) 제공 시 최종 짧은 READ COMMITTED 구간에서 아래 순서로 관련 키·원본·세션을 공유 잠그고 다시 읽는다. 대기 후 새 질의로 권한·판본·참조·결과·시각을 확인하고 달라진 조합은 통째로 다시 읽는다. 불안정하면 503이다. 선호 부재도 아래 계정별 선호 키로 보호한다. 현재 상태와 원 결과는 [각기 반환](../API-SPEC/SETTINGS_API.md#personal-results)한다. GET에서 생성·마감 쓰기·전송·outbox 없음.
2. **잠금 규약**. [5-4](WORKSPACE_TEAM.md)·[5-5](ASSET.md#atomic)·[5-6](COMPANY.md) 순서의 해당 집합만 쓴다. 정렬된 논리 키(의도, 선호 최초 생성 보호용 계정별 키 포함) → User·자격·대상자 표시 원본 → 필요한 공간·소속·프로젝트·업무 → AssetObject → AssetLink → 기기·세션 → 결과·필수 이력. 개인 08~11은 공간 그룹 생략, 선호는 독립 업무 행이다. 같은 그룹은 종류·UUID 순이다. 조회·자격 확인은 공유, 수정·회수·연결은 배타로 처음부터 잡는다. 프로필과 선호는 계정 공유 잠금 아래 다른 행을 갱신한다. 계정 정지·삭제는 배타다. 없는 행은 transaction advisory lock(논리 키별, 충돌 시 대기만 허용)과 PK·조건부 INSERT로 보호한다. User 생성 T에서 새 표시 행은 외래키 부모를 만든 직후 생성한다. 필요 집합이 달라졌으면 뒤에서 상위 잠금을 추가하지 않고 다시 시작한다. 10/11의 선호 키는 사용자별 한 값으로 모든 의도에서 공유하며 조회는 공유, 적용은 배타다. 논리 키는 실제 잠금 번호로 중복을 접고 가장 강한 모드로 오름차순 획득한다. 명령 행을 읽어 잠금 집합을 예측하더라도 행 잠금은 마지막이다. 09는 기존·교체 후보 자산 ID 전체를 먼저 정렬하고 그 뒤 링크를 잠근다. 개인정보의 표시 조회를 위해 공간 잠금 이후 User 잠금을 역순으로 추가하지 않는다.
3. **T1과 T2**. 각 READ COMMITTED, 각각 별도 TransactionManager 호출이며 내부의 port는 해당 호출의 TransactionContext만 공유한다. 같은 의도 논리 키를 T마다 처음부터 배타 집합에 포함한다. 마감·정리도 해당 키를 배타로, 결과 읽기는 공유로 잡는다. 아래 절차에서 R은 T1/T2의 잠금을 모두 놓은 후 새로 시작한다.
   - **T1 독립 확정**. 공통 형식·키 검사 → 의도 잠금 → User·기기·세션 유효성 재검사 → 같은 PK 조회. 없음만 현 버전의 제출 필드까지 검증해 BOUND로 INSERT하고 commit한다. 다른 입력·세대가 원 결합을 바꾸지 못한다. PK 경합 방어로 조건부 INSERT를 쓰고 충돌 시 새 질의로 승자를 다시 판정한다. 판정 불능이면 성공을 추정하지 않는다. PROFILE과 NOTIFICATIONS에 서로 다른 자원 키를 쓴다.
   - **두 T 공통**. 영속된 키가 있으면 현재 본인 권한 → RETIRED 또는 replayUntil 이상이면 410 → 보존 중 원 버전으로 결합값 대조(불일치 409 IDEMPOTENCY_MISMATCH) → APPLIED는 쓰기 생략, CLOSED는 409 COMMAND_CLOSED 순이다. 남은 BOUND는 실행 기한 도달 시 마감하고 409 COMMAND_CLOSED를 반환하며, 그 전에는 원 sessionId·loginVersion에만 실행을 허용한다. 다른 세대는 변경 없이 409 STATE_CONFLICT다. AUTH-05 refresh는 세대를 유지한다. 결과만 묻는 GET에는 입력·실행권 검사를 적용하지 않는다.
   - **T2 공동 확정**. T1에서 결합을 확인한 키가 사라졌으면 재생성 금지·대사다. 모든 잠금 뒤 공통 순서를 다시 거친다. 새 실행만 현재 판본 → 병합한 최종 필드·현재 포인터·새 자산 자격 → 실변경과 정수 상한을 판정한다. 증가가 필요하나 이미 상한이면 409 STATE_CONFLICT다. 확정적 업무 거절은 본문 쓰기 전에 CLOSED만 commit하고 이번 실패의 400/404/409를 반환한다. 이후 같은 키·입력에는 이전 오류 세부 정보 없이 COMMAND_CLOSED다. 이를 예외로 던져 마감까지 rollback하지 않는다. 자격 상실·지문 검증 불능·손상된 원본은 거절하고 명령을 임의 종결하지 않는다.
   - **변경 건수**. 09는 userId+기대 판본과 기존 포인터 일치, 11은 userId+기대 판본 일치 또는 가상 0에서 PK 미존재가 조건이다. 최초 실변경 INSERT는 1행이어야 한다. no-op은 잠근 최신 판본을 확인한 뒤 원본 갱신 0행이다. 파일 전이별 예상 건수와 최종 양방향 관계까지 확인한 후 같은 PK·BOUND·실행 문맥·기한 조건으로 APPLIED 1행을 확정한다. 예상 밖 0행·제약 실패·교착은 T2 전체 rollback이다. 경쟁 승자와 원본을 다시 판정하기 전에는 CLOSED나 성공으로 응답하지 않는다.
   - **마감과 반환**. 실행 기한이 지난 BOUND의 마감은 원본 변경 없이 CLOSED로만 진행한다. 결과 기한까지 지났어도 정리 순서는 CLOSED 후 RETIRED다. 읽기만으로 마감하지 않는다. 신규 적용·동일 키 재생 모두 commit 후 R에서 해당 결과와 최신값을 함께 확인한다. 잠금 중 새 R을 열거나 과거 권한·이전 응답 본문을 재사용하지 않는다. R 실패·조회 기한 경과는 이미 적용한 변경을 취소하지 않는다. [응답과 복구](../API-SPEC/SETTINGS_API.md#personal-results)를 따른다.
4. **선후 판정**. 같은 키의 다른 입력은 보존 중 충돌, 동일 입력은 한 번 적용된다. 서로 다른 키·같은 판본의 두 실변경은 최초 성공 뒤 나머지 409, 앞선 동일 값 성공은 판본을 점유하지 않는다. 최초 선호 변경도 동일하다. 세션 회수·정지 선확정은 뒤의 저장 거절, 저장 선확정은 이후 로그아웃으로 취소되지 않는다. SETTINGS-12 confirm의 현재 세대 회수와도 같은 선후 판정을 적용한다. recover는 이전 결과만 확인하며 새 세대를 회수하지 않는다. 다른 활성 세대의 저장은 삭제 요청 기록만으로 막지 않는다. 공간 접근 회수는 본인 설정을 삭제하지 않는다. TEAM-05와 표시 변경은 같은 대상 원본을 공유/배타로 보호하여 표시가 먼저 바뀌면 확인값을 다시 비교한다.
5. **실패와 복구**. 외부 효과 없는 DB 교착·직렬화 실패만 전체 해당 T를 같은 불변 입력으로 최대 1회 짧은 지연 후 재시도하는 안이다. commit 불명은 재실행하지 않고 새 연결로 의도와 현재값을 확인한다. 쓰기에서 같은 의도의 배타 잠금 대기에 한해 한도 후 409 OPERATION_PENDING, 판정 불능은 503 RESULT_UNKNOWN이다. 마감·정리는 PK별 재잠금과 상태 조건부 변경을 쓴다. 업무·보안 증거는 최소 명령 결과이며 별도 활동·발송 이력은 요구되지 않는다. 진단 로그 실패가 commit을 취소하지 않는다. 09/11은 외부 실행·outbox가 없고 파일의 외부 수신·버전 대사·제거는 5-5 원장 책임이다. 현 PrismaTransactionManager는 timeoutMs만 선택하며 격리 수준을 명시하지 않는다. 구현 시 READ COMMITTED 지정 또는 보장 여부 검증, 기존 PrismaReadSnapshotRunner의 RepeatableRead와 최종 잠금 구간 분리, 잠금 시간 초과·재시도 분류를 확인한다.

<a id="display"></a>
## 4. 개인 사진과 다른 업무의 표시권

- [01 수신과 02 열람](../API-SPEC/ASSET_API.md#purposes)은 독립이다. 09의 새 사진만 검증한 같은 userId의 PERSONAL·만료 전 STAGED가 필요하다. 변경 T에서 구 링크를 먼저 RETAINED(보존 종료 근거가 있으면 RELEASED)로, 새 파일을 LINKED와 새 ACTIVE로 만들고 boundRevision=변경 후 판본, photoRefId=새 링크로 바꾼다. 제거는 구 링크 처리와 NULL 확정만 한다. 확정 전 제약·쓰기 실패로 T가 취소되면 기존 포인터·ACTIVE는 그대로이며 아직 유효한 STAGED만 재사용할 수 있다. commit 후 직렬화·회신 실패는 결과 확인 대상이다. 만료·정리와 경합하면 잠금 뒤 실제 시각·상태를 검사한다. 정리가 먼저면 신규 연결 거절, 연결이 먼저면 현재/보존 참조 재계수 후 정리를 멈춘다. 교체 전 ID를 다시 보내 복구하지 않는다.
- 본인 사진의 저장본 제공은 현재 활성 User와 해당 포인터·참조·실제 바이트 버전을 최종 재검사한다. 다른 기기라도 현재 본인에게만 허용한다. 소속이 같거나 회사 담당자·프로젝트 작성자라는 이유로 공유할 수 없다. 교체 전 참조·회수한 세션·정지된 계정은 재요청 시 거절한다. 이미 전송한 내용의 회수를 보장하지 않는다.
- **현재 이름**은 저장한 이름·성에서 비어 있지 않은 부분을 공백 하나로 잇는다. 빈 경우 개인 UI의 계정 대체 문구, 팀의 비식별 대체 이름, 회사의 null 이름을 구분한다. 회사 01은 [회사 담당자](COMPANY.md)의 초기 소속과 계정·현재 표시권을 다시 확인한다. 허용하면 contactId=원 User.id와 현재 contactName, 회수·비활성·표시 불허면 둘 다 null이다. 조회 실패는 오류다. 회사명·공간명·회사/브랜드 판본·최초 담당자를 수정하지 않는다. 재가입 소속에 원 담당 관계를 자동 부여하지 않는다.
- [TEAM-01/05](../API-SPEC/TEAM_API.md#api-team-01)의 현재 소속 이름과 허용된 업무 표시 주소만 목적별로 투영한다. 본인 주소 편집은 타인에게 공개하는 동의가 아니다. 현재 목의 팀 행은 별도 원본이다. 표시 주소를 어느 목적으로 공유할지 근거가 없으면 null·검색 제외(Q-003), 이름 검색은 유지한다. 초기 복사 주소·로그인/초대 주소로 채우지 않는다. 대기 초대의 관리 표시는 기존 팀 권한을 따른다. 표시 변경이 addressKey·초대 수신자·가입 판정·권한·소속 revision을 갱신하지 않는다. 특히 표시 행에는 주소의 입력 출처나 제3자 제공 동의가 없다. 판본 증가(사진만 바꿔도 증가)·User.email과의 불일치(로그인 주소가 바뀔 수 있음)로 이를 추정할 수 없다. 현재 후보에서 가입 소속의 타인용 주소는 null이다. 업무별 허용 근거·구별 가능한 원본과 이행이 모두 마련되기 전에는 복사본을 넘기지 않는다. 공급자·과거 이름이 주소 대체값이거나 노출 가능 여부가 불명확할 때도 타인용 이름은 위 안전한 대체값을 쓴다.
- 5-9/10/12는 현재 허용한 프로젝트 팀·담당자·시간 대상과 과거 작성자/배정 표시를 나눈다. 기존 WorkspaceMember.id와 Actor.id, 이름 snapshot을 새 계정명으로 일괄 재작성하지 않는다. 회수 뒤 신규 배정 금지, 과거는 원 업무의 현재 읽기권과 고정한 이름·대체 표시만 허용한다. 같은 계정이 새 소속으로 들어와도 예전 소속을 치환하지 않는다. 제안·계약·청구는 작성자 표시가 필요한 확정본마다 허용 이름과 당시 참조를 해당 업무 T에서 고정하고 기존 작성자·서명·발송·브랜드·로고·통화를 변경하지 않는다. 실제 고정 지점은 문서별 소유 단위가 재확인한다. 개인 사진·표시 이메일이 자동 편입되지 않는다.

**실제 표시 원본과 인계**. 현재 목의 다음 흐름은 08을 각 화면에서 타인 ID로 호출하는 근거가 아니다. 앞의 현재 이름 투영은 live 전환안이다.

| 현재 소비와 근거 | 후속 책임과 보존 |
| --- | --- |
| create-company-store의 contactId와 create-team-store의 registeredWorkspaceOwner는 목 계정 키·가입 계정에서 시작한다. 담당자 선택은 이름·주소를, 프로젝트 팀·수동 시간 선택은 각 허용 후보를 쓴다. create-project-store:41과 create-task-store:67·84·119는 생성·활동에 당시 세션 이름을 쓴다. task-activity-section:23~37의 현재 입력자와 과거 actorName도 별개다 | 5-4·6의 조회 조정자가 허용한 현재 표시만 User에 요청한다. TEAM-05는 확인창에 실제 보인 이름·허용 주소를 확정 시 재비교한다. 5-9·10·12는 활동 당시 값, 현재 선택지, 회수 후 대체 표시를 구분한다 |
| create-proposal-store:39,46~51은 선저장 전에 회사명(없으면 세션 이름)·계정 주소와 브랜드를 읽는다 | 5-6 V56-10대로 DOCUMENT-01에서 관찰한 발신자와 회사 비교 근거를 02 확정까지 인계한다. 신규 확정 시 원본 변경은 재확인하고 이미 선저장한 고객·프로젝트는 유지한다. 목의 회사 부재 시 이름 대체는 당시 관찰 출처까지 구분한다. 5-14 live 생성은 5-6의 비공백 회사명과 필수 회사 FK를 요구해 회사 누락 시 중단한다. 회사 판본만으로 계정 주소의 불변을 주장하지 않으며 개인 표시 이름·주소로 임의 보충하지 않는다 |
| create-contract-store:40,53,72~77은 생성 때 작성자 키·세션 이름·계정 주소를 보관한다. 서명은 뒤의 별도 동작이다. create-invoice-store:95는 생성 때 세션 이름·계정 주소와 회사 주소·브랜드를 함께 읽는다 | 각 생성 조정자가 계정 원본의 허용된 최소 값만 User 공개 query port로 읽어 당시 값을 보존한다. 서명자 판정은 표시명이 아닌 원 작성자 식별자로 한다. 공개·수신자별 주소 제공 근거가 부족하면 해당 전달을 보류한다(Q-003·004). 표시 주소로 조용히 대체하지 않는다. 기존 세션 이름을 현재 개인 표시명으로 옮기는 소비처는 생성 시 어느 원본과 판본을 고정할지 명시해야 한다. [5-16](CONTRACT.md)은 이름·성 결합(미이행은 계정 이름)과 허용된 계정 주소를 관찰하고 생성 때 비교·고정한다. 개인 편집을 과거 자료의 일괄 정정이나 문서 수신자 공개 동의로 간주하지 않는다. [청구 T2](INVOICE.md#invoice-atomic)도 작성자 이름·성 결합(미이행은 확인한 계정 이름)과 당시 계정 주소만 고정한다. |

<a id="migration"></a>
## 5. 이행과 설명 검증

1. [현재 User 기반](../../EXISTING_BACKEND.md#personal-backend)에서 계정별 공란·공백 분할·긴 이름·부적합 주소·탈퇴/정지 상태와 기존 읽기/쓰기 소비자를 조사한다. 실제 데이터 분포는 미확인이다. 별도 사용자 프로필·알림 저장 원본이 발견되면 출처·충돌 기준 합의 전 변환을 중지한다. 목 값·세션 표본과 기존 문의/오류 snapshot을 역이행하지 않는다.
2. User PK·5-5 제약과 복합 UNIQUE 준비 → 신규 표·FK·CHECK·부분 인덱스·DB 설명 주석 추가 → 신규 일반·확인 후·초대·소셜의 모든 User 생성 경로에 공동 초기화 배포 및 구형 단독 생성·이름 writer 차단(진행 중 요청까지 배출) → [구형 이름 변경 전환](../API-SPEC/SETTINGS_API.md#personal-legacy) 후 기존 활성 계정별 잠금·조건부 초기 복사 → 누락·귀속·길이·판본·사진 매칭 검사 → 읽기·쓰기 전환 순이다. 정지 계정은 재활성 전에 동일 준비, 삭제 계정은 임의 부활 금지다. 현행 가입이 User만 생성하는 경로를 동시에 열어두지 않는다. 기존 정상 사용자의 선호 부재는 기준값이며 활성 전환 후 프로필 누락은 503과 대사 대상이다.
3. 초기 복사는 계정당 없는 경우에만 수행한다. 중단 시 미처리 범위를 재검사해 재개한다. 신형 저장 전에는 구 읽기로 돌아갈 수 있다. 실저장 후 신규 필드·긴 이름·false·사진·결과를 옛 한 칸으로 복원할 수 없으므로 호환 읽기를 유지하고 쓰기 차단·검증된 보정/복구로 진행한다. 원장과 참조를 버리는 역이행은 금지다. 소속 회수·[삭제 요청](../API-SPEC/SETTINGS_API.md#api-settings-12)·실제 탈퇴를 구분한다. 요청만으로 소속·선호·표시·명령·파일을 지우지 않는다. 실제 삭제·익명화는 각 FK, 과거 기록, 파일 및 백업의 보존과 정리 순서를 Q-005에서 먼저 확정한다.
4. DB07의 한글 표 설명·각 컬럼의 의미/단위/null/기본/참조, 상태별 전이와 제약·인덱스·보존 이유를 Prisma `/// 기능 : ...`와 맞춘다. 구현 시 migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN`, SQL 전용 CHECK·부분 인덱스·복합 FK를 카탈로그의 제약 정의와 obj_description/col_description으로 대조한다. 기존 설명이 없는 열도 이행 범위에서 확인한다. [작성 규칙 8절](../../DESIGN_WORK_RULES.md#implementation)의 코드 주석·통합 검증은 후속 구현 조건이다.

### 2차 보완 · 기본값과 원본 유실

UserSettingsCommand에 firstPreferenceWrite(참 NOT NULL, 기본 false)를 둔다. 11의 가상 판 0에서 실변경 INSERT 1행을 확인한 T2만 true로 전이한다. APPLIED인 동안 NOTIFICATIONS·기대 0·결과 1·changed=true와 동치다. BOUND·CLOSED·PROFILE은 false, RETIRED는 직전 값을 보존한다. UNIQUE(userId) WHERE firstPreferenceWrite로 1회만 인정하고 FK 대상으로 쓰지 않는다. 이 표지는 결과 본문이 아니다.

10·11과 결과 확인은 같은 관찰에서 선호 행과 표지를 함께 읽는다. 둘 다 없고 이행·복구가 정상일 때만 가상 0이다. 첫 no-op 성공은 여전히 가상 0이다. 최초 실변경 뒤 기본값으로 돌아와도 판은 2 이상이며 DELETE하지 않는다. 한쪽만 남으면 기본값·재INSERT를 금지한다. 기존 자료의 최초 근거가 없는 경우 승인된 이행 기준선과 검증 전 전환 금지, 동시 유실은 외부 복구 기준과 대조한다. 계정별 기존 잠금 안에서 처리하므로 프로필 판·수정 시각이나 별도 잠금을 늘리지 않는다.
