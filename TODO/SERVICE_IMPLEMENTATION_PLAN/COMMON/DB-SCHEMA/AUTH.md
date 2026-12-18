# 계정·외부 자격 연결·기기·세션

2026-12-18 KST · [5-2](../../DETAILED_DESIGN_PLAN.md#unit-5-2) [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-2-review-20261218) 완료 · **draft**. [DB01~08](COMMON.md) · [HTTP 계약 01~08](../API-SPEC/AUTH_API.md) · [근거와 자체 점검](../../EXECUTION_PLAN.md#stage5-2-draft-20261218)

## 1. 소유권과 적용 범위

[관계 D01·D02](../../DATA_RELATIONSHIPS.md#objects) 중 인증 부분이다. [Prisma](../../../../BE/prisma/schema.prisma)와 SQL 파일이 현행 근거이며 아래 **제안**은 미적용이다. 대상은 REQ-AUTH-001~003, REQ-NAV-001, REQ-ADM-001~002와 공통 QUA-001~012다. 신규 자격을 외부가 검증하는 안을 구체화했다. Q-004에서 자체 자격 저장을 채택하면 비밀번호 파생값·변경·복구 설계를 별도로 대조하기 전 확정할 수 없다.

| 논리 객체와 한글 테이블 설명 | 소유·판정 | 읽기/쓰기와 경계 |
| --- | --- | --- |
| User · 서비스 계정의 신원, 활성 상태, 플랫폼 권한과 기존 설정 | User, 기존 재사용·쓰기 경계 변경 | 02·04 일반 가입 생성, 02~04 성공 로그인 기록, 05~08 활성·본인 조회. 5-7 표시 프로필과 동일 원본 |
| UserOAuthAccount · 외부 소셜 주체와 한 서비스 계정의 연결 | Auth, 기존 키 재사용·연결 조건 변경 | 04 검증 후 연결, 04/05/07/08 호환 표시. 공급자 목록 01은 설정 조회 |
| AuthEmailIdentity · 검증 서비스의 이메일 자격과 내부 계정의 대응 | Auth, 신규 후보 | 02/03. User.email은 nullable/비유일이며 로그인 자격을 증명하지 못함 |
| AuthRegistrationAttempt · 일반 가입의 외부 처리와 내부 완료 결과 대사 | Auth, 신규 후보 | 02/04 일반 가입과 5-3 확인 재개 전용. 로그인·초대·일반 업무 캐시와 분리 |
| AuthDevice · 사용자별 기기 등록과 교체 이력 | Auth, 기존+제약 후보 | 02~04 등록/재사용, 05~08 활성 검증. FE 기기 문자열과 행 ID 구분 |
| AuthSession · 기기에 속한 App 세션의 갱신·회수 상태 | Auth, 기존+세대·제약 변경 후보 | 02~05 발급/회전, 06 회수, 07/08 및 보호 API의 현재 자격 근거 |

`User.id`가 계정 ID다. 외부 issuer/subject, OAuth 연결 PK, 기기 PK, 세션 PK, `Workspace.id`, 소속 행 ID, 기존 Actor ID는 독립적이다. JWT sub는 내부 계정이고 외부 JWT sub와 바꿀 수 없다. User 1→소속 0..N, 접근 가능한 대상에는 해당 공간의 유효 소속과 프로젝트 범위가 필요하다. 소속이 없어도 새 Owner나 플랫폼 ADMIN을 만들지 않는다. 소속 회수 후 과거 Actor·업무 참조는 보존한다. Admin 전용 사용자 복제, 별도 Admin 세션 테이블, 제공자 버튼 테이블은 필요 없다.

신규 후보의 필요 조건을 분리한다. 공급자가 비밀번호·확인 상태를 관리해도 매 로그인에서 안정 주체를 User에 귀속시키는 근거가 필요하다. 현 OAuthProvider에 이메일 전용 값이 없고 표시 주소는 변할 수 있어 AuthEmailIdentity를 유지한다. 공급자가 모든 방식에 동일한 불변 주체와 연결 이력을 보장하고 기존 키의 안전한 이전이 입증되면 단일 연결로 통합을 재평가한다. AuthRegistrationAttempt는 외부 접수와 로컬 공간·소속까지의 완료를 연결한다. 공급자의 가입 성공이나 일반 응답 캐시만으로는 복구할 수 없다. 외부 부작용 없이 전부 한 로컬 확정으로 바뀌거나 동일 기능의 영속 기록이 확인될 때만 대체한다. 두 모델 모두 채택 전 후보다.

## 2. 물리명과 값 사전

모델명과 필드명이 대소문자까지 실제 테이블·컬럼명이다. 표의 한글 설명은 후속 Prisma 문서 주석 및 DB 주석의 기준 문구다. **?** 만 NULL 허용, 별도 기본값이 없으면 필수는 명시 입력, 선택은 미수집/미발생 시 NULL이다. **ID** = String @db.Uuid / uuid, **문자** = String / text, **시각** = DateTime @db.Timestamptz(3) / timestamptz(3), **열거형** = 같은 이름의 Prisma enum / PostgreSQL enum. 전부 UTC 순간을 밀리초로 비교하고 만료 경계는 `now >= expiresAt`이다. 잠금 대기 이후 DB의 실제 UTC 시계에서 판정 시각을 한 번 얻는다. transaction 시작 시각을 만료 판단에 재사용하지 않는다. 발급이 지연되면 최종 조건부 쓰기 직전 기한을 다시 확인한다. 날짜 전용 값과 금액 계산은 없다.

| 여섯 모델 공통 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| id | ID PK | 내부 행 식별자. User는 DB gen_random_uuid(), 기존 나머지 3개는 Prisma uuid(), 신규 2개는 DB gen_random_uuid() 제안. 외부 입력 금지 |
| createdAt | 시각 now() | 최초 생성 시각. 변경하지 않음 |
| updatedAt | 시각 @updatedAt | 최근 행 갱신 시각. Prisma 외 쓰기도 명시 갱신. 경합 판정용 버전으로 사용하지 않음 |

아래 userId FK는 모두 User.id 참조다. 기존 및 제안 필수 FK는 삭제 RESTRICT, 키 갱신 CASCADE를 기준으로 하며 ID 자체를 재발급해 소유권을 변경하지 않는다. 제안 부분 유일 인덱스와 CHECK는 SQL에서도 확인한다. ORM 선언만으로 적용을 단정하지 않는다.

### User

| 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| email | 문자? | 계정 이메일, 없으면 미수집. 가입/검증 결과로 설정하며 표시 프로필 편집으로 로그인 자격 변경 금지 |
| displayName | 문자? | 가입 이름 또는 공급자 표시 이름, 없으면 미설정. 이메일 가입은 공백 제거 후 필수 |
| platformRole | PlatformRole USER | 서버의 일반 사용자 USER / 플랫폼 관리자 ADMIN. Owner·Partner 등 업무 역할과 독립 |
| status | UserStatus ACTIVE | ACTIVE 사용 가능, SUSPENDED 정지, DELETED 탈퇴 상태 |
| timeZone | 문자 Asia/Seoul | 계정의 IANA 시간대. UTC 저장 기준과 구분 |
| preferredLocale | 문자 ko-KR | 표시 언어 선호. FE 언어와 기존 BE 응답 변환 차이는 API 정본 참조 |
| countryCode | 문자 KR | 계정 기본 국가 코드. 기존 교환은 US 또는 KR |
| defaultCurrencyCode | 문자 KRW | 계정 기본 통화 코드. 기존 교환은 US에 USD, 그 외 KRW. 기존 거래 통화를 다시 계산하지 않음 |
| signupLocale | 문자? | 최초 가입 당시 정규화한 언어, 과거 미기록 가능 |
| signupCountryCode | 문자? | 가입 당시 신뢰 프록시의 국가 두 글자, 미확인 시 NULL |
| signupTimeZone | 문자? | 가입 당시 IANA 시간대, 미기록 시 NULL |
| lastLoginLocale | 문자? | 마지막 로그인 언어, 기록 전 NULL |
| lastLoginCountryCode | 문자? | 마지막 로그인 접속 국가, 미확인 시 NULL |
| lastLoginTimeZone | 문자? | 마지막 로그인 시간대, 미기록 시 NULL |
| lastLoginAt | 시각? | 마지막 성공 로그인 시각. refresh·me로 갱신하지 않음 |
| jobSelectOnboardingCompletedAt | 시각? | 기존 직무 선택 완료 시각, NULL은 해당 기록 없음. 현재 회사 설정 완료 근거로 사용 금지 |
| deletedAt | 시각? | 계정 삭제 표시 시각, NULL은 표시 없음. 비어 있지 않으면 status와 무관하게 차단 |
| authCutoffOrder **신규 후보** | BigInt / bigint 0 | 계정 전체의 이전 인증 시도를 무효화한 서버 순번. 최초·이행 전 0, 정지·삭제 시 User port가 갱신하고 해제 후에도 유지 |

기존 단일 인덱스 platformRole·status·createdAt은 역할/상태/생성 시각 조회용이다. 07/08은 PK를 사용한다. email에 UNIQUE를 소급하지 않는다. 인증은 ACTIVE이고 deletedAt이 NULL인 경우만 허용한다. 정지·해제(ACTIVE ↔ SUSPENDED)와 삭제 표시(두 상태 → DELETED)는 승인된 계정 처리에서만 가능하다. 차단 시 활성 세션 회수, 해제 시 재인증, 삭제에서 자동 복원 금지라는 제안이다. 삭제 **요청**은 이 전이가 아니다. 실제 탈퇴와 보존은 5-3/Q-005의 후속 판단이다. 관리자 변경은 별도 권한 근거가 필요하며 02~04 요청으로 승격할 수 없다. 정지·삭제 확정은 같은 계정 잠금 아래 authCutoffOrder를 높여 아직 기기가 없는 진행 중 인증까지 차단하고 모든 활성 세션을 닫는다. 해제 시 이미 닫힌 세션·기기는 살리지 않는다. DELETED와 deletedAt의 모순은 격리 후 보정한다. 기존 주소를 다른 주체가 제시해도 삭제 계정 복구·신규 생성·유일키 해제를 자동 처리하지 않는다. 02/04 일반 가입은 검증된 입력·공급자에서 표시값을 얻고 신뢰된 요청 환경과 허용한 기본값을 구분한다. 현 04의 US→USD, 그 외 KR→KRW는 구현 관찰이다. 신규 경로에 적용할 국가·통화 기본값은 회사 설정 정책과 대조하며 임의로 일본어 또는 접속 위치만으로 기존 거래/계정 통화를 바꾸지 않는다. 최초 가입과 최근 로그인 메타데이터는 서로 구분한다.

### UserOAuthAccount

| 컬럼 | 타입 | 한글 설명·출처 |
| --- | --- | --- |
| userId | ID FK | 검증된 연결이 가리키는 계정 한 개 |
| provider | OAuthProvider | GOOGLE 구글, APPLE 애플, LINE 라인, KAKAO 카카오. 저장 가능 값과 버튼 노출 범위는 다름 |
| providerUserId | 문자 | 검증된 제공자 주체 키. 공백 불가, 대소문자·네임스페이스 보존 |
| providerEmail | 문자? | 연결 시점 제공 이메일, 없으면 미제공. 자격 간 병합 키가 아님 |
| accessTokenHash | 문자? | 기존 공급자 access 해시 자리. 이 흐름은 신규 저장하지 않음 |
| refreshTokenHash | 문자? | 기존 공급자 refresh 해시 자리. App 세션 해시와 독립, 신규 저장하지 않음 |
| tokenExpiresAt | 시각? | 기존 공급자 토큰 만료 기록, 미사용 시 NULL. App 만료와 무관 |

User 1→연결 0..N. 기존 UNIQUE(provider, providerUserId)로 한 주체의 이중 귀속을 막고 userId 인덱스로 본인 연결을 찾는다. 한 provider에 여러 issuer/tenant가 같은 ID를 발급할 수 있으면 이 키만으로 부족하다. Q-004에서 신뢰 namespace를 하나로 보장하거나 issuer 포함 키 전환을 검토하기 전 해당 연결을 열지 않는다. legacy authUserId 승격은 같은 외부 주체라는 증명과 기존 양쪽 매핑 검사를 거쳐 한 번만 한다. 서로 다른 내부 소유자면 중단한다. 미연결→검증 연결 외 임의 이전·자동 해제·이메일 병합은 없다. 기존 providerUserId가 중개 서비스 sub인지 실제 공급자 ID인지 불명확하면 격리한다. 새 귀속은 신뢰 영역과 provider가 보장하는 불변 ID만 쓴다. 프로필 이름·메일·사용자 편집 metadata는 귀속 근거가 아니다. 소셜 로그인으로 User.email·기존 연결·platformRole을 자동 덮어쓰지 않는다. 새 계정은 USER로 만들며 기존 ADMIN 부여 근거·초기 운영자 이행은 Q-004 확인 전 변경하지 않는다. 같은 인증 중개자를 이메일·소셜에 함께 쓰는 경우 중개자 sub와 providerUserId의 대응은 공급자 근거로만 판단한다. 두 경로에 공통인 불변 주체가 있으면 그 범위에서도 중복 귀속을 검사한다. 현재 OAuth 열만으로 대조할 수 없다면 신뢰된 매핑 조회 또는 연결 키 이행을 Q-004에서 확정할 때까지 교차 가입을 열지 않는다.

### AuthEmailIdentity · 제안

| 컬럼 | 타입 | 한글 설명·출처 |
| --- | --- | --- |
| userId | ID FK | 자격이 확정된 내부 사용자. 소셜 전용 계정은 이 행이 없을 수 있음 |
| authority | 문자 | 신뢰 설정에서 결정한 발급자/tenant 식별 범위 |
| subject | 문자 | 해당 범위에서 공급자가 인증한 고정 주체 ID |
| normalizedEmail | 문자 | 가입 검증을 거친 trim·소문자 로그인 주소. 인증 원문과 별개인 개인정보 |
| verifiedAt | 시각? | 공급자가 소유 확인을 명시적으로 증명한 시각, NULL은 증거 없음. 자격 검증 성공과 메일 소유 확인은 구분 |

현행 한 로그인 주소에 맞춘 User 1→0..1 후보로 UNIQUE(userId), UNIQUE(authority, subject)로 동일 주체 재진입, UNIQUE(normalizedEmail)로 중복 가입·동시 완료를 제어한다. CHECK는 authority·subject·주소의 공백 금지다. 길이와 정규화는 [이메일 입력](../API-SPEC/AUTH_API.md#email-input)과 동일하게 application에서 검사한다. 메일 확인 필수 분기는 확인 전 행을 만들지 않는다. 확인이 선택인 경우 verifiedAt이 NULL인 행으로 다른 계정 연결·ADMIN 근거를 만들지 않는다. 로그인 시 공급자 자격과 기존 연결을 둘 다 확인하며 주소만 맞아도 subject가 다르면 중단한다. 주소 별칭/재사용·탈퇴 후 유일키 해제·기존 중복 이관은 Q-004/005 전까지 자동 허용하지 않는다. 비밀번호 검증·변경은 공급자 책임으로 이 모델에는 원문·복호화본·로컬 대조값이 없다. verifiedAt NULL은 확인을 요구하지 않는 정책이 결정된 경우에만 허용 가능한 후보다. 메일 확인 대기·취소·만료를 확인 면제로 읽지 않는다. 확인 필요 시 검증된 시각을 확보하기 전에는 활성 자격이나 정상 세션을 만들지 않는다.

### AuthRegistrationAttempt · 제안

| 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| kind | RegistrationKind | EMAIL 이메일 가입 / SOCIAL 검증된 소셜 가입. 로그인과 초대 제외 |
| intentHash | 문자 | 서비스·kind·가입 의도 키를 전용 키로 HMAC한 조회값. 키 자체로 신원 증명 불가 |
| inputHash | 문자 | 버전·kind·authority·정규화 주소와 EMAIL의 trim 이름 또는 SOCIAL의 provider·주체를 길이 구분한 전용 HMAC. 실행 시점의 기기·언어·시각과 비밀번호·proof·토큰·코드는 제외하고 새로 검증 |
| addressHash | 문자 | 서비스 내 정규화 주소를 별도 목적 키로 HMAC한 경합 비교값. kind·공급자와 독립이며 다른 계정 연결이나 인증에 쓰지 않음 |
| authority | 문자 | 서버가 선정한 공급자 범위. 재시도 시 다른 발급자로 임의 전환 금지 |
| providerRef | 문자? | 외부 결과 대사용 비밀이 아닌 작업 식별자. 미제공 시 NULL, 자격으로 쓸 수 있는 값은 제외 |
| subject | 문자? | 공급자 결과로 확인한 주체. 결과 대기 중에는 NULL 가능 |
| status | RegistrationStatus RESERVED | 아래 가입 의도 처리 상태. 계정 상태와 독립 |
| revision | Int / integer 0 | 단계 변경·처리권 재획득 때 1씩 증가하는 조건부 갱신 버전 |
| leaseUntil | 시각? | 외부 처리권 만료. 실행 중 외에는 NULL, 만료 자체는 외부 실패 증거가 아님 |
| userId | ID? FK | 완료한 계정 참조. 완료 전 NULL, 복구 시 현재 권한 재검사 |
| workspaceId | ID? FK → Workspace.id | 완료 당시 초기 공간 참조. 완료 전 NULL, 현재 소속 권한을 부여하지 않음 |
| completedAt | 시각? | 내부 공동 확정 시각, 완료 전 NULL |

- UNIQUE(intentHash). 세 HMAC은 용도별 SHA-256, 소문자 hex 64자 CHECK. 판본·키 교체 시 진행 건이 두 키로 따로 선점되지 않게 기존 조회·재계산·이관 또는 기존 건 종료 전 신규 쓰기 중지 절차가 필요하다. revision ≥ 0, authority와 존재하는 subject·providerRef는 비공백, RUNNING일 때만 leaseUntil 존재, READY/COMPLETED는 subject 필수다. COMPLETED만 userId·workspaceId·completedAt 세 값 모두 존재하고 나머지는 모두 NULL, completedAt ≥ createdAt을 검사한다. 두 선택 FK는 각각 User·Workspace에 DELETE RESTRICT / UPDATE CASCADE를 명시한다. 완료 userId와 초기 workspaceId 각각의 부분 UNIQUE는 한 일반 가입 완료를 찾고 공간의 중복 배정을 막는다. 이후 다른 공간을 소유하는 수와 현재 소속을 제한하지 않는다.
- 미완료 점유 상태(RESERVED·RUNNING·WAITING·UNKNOWN·READY)에 addressHash 부분 UNIQUE, (status, leaseUntil)로 만료 처리권 탐색, (authority, providerRef)와 (authority, subject)는 값이 있을 때 대사 후보 탐색용 비유일 인덱스로 둔다. 일치 행 하나를 임의 선택하지 않는다. 공급자 작업 키는 외부 실행 전에 시도 id로 고정하고 재대사까지 동일하게 쓴다. 회신한 비밀 아닌 참조만 providerRef에 추가한다. 조회 계획·쓰기 비용과 점유 기한·보존은 미검증이다. 예약·확인 대기의 기한은 처리권 lease와 구분한다. RESERVED의 정리 후보는 createdAt과 향후 정할 보존 기한, WAITING의 유효성은 5-3의 제한 상태, UNKNOWN/READY는 대사 결과로 판정한다.
- RESERVED(의도 확보) → RUNNING(외부 처리권 점유) → READY(검증 근거 확보) / WAITING(확인 대기) / UNKNOWN(결과 불명) / FAILED(확정 실패). 검증한 소셜은 RESERVED → READY 가능. 외부 미실행이 분명한 RESERVED는 취소·기한 종료 시 CANCELLED 가능하다. 모든 전이는 id·기대 상태·revision 일치 1행에서만 revision을 증가시킨다. RUNNING 회신은 기한 내 처리권까지 일치해야 한다. 기한 경과 시 UNKNOWN으로 옮기고 늦은 회신은 대사 근거로만 확인한다. 외부 실행 재허가가 아니다.
- WAITING → READY는 제한 자격·목적·주체·기한 재검증, WAITING → CANCELLED는 취소·만료 및 잔여 외부 효과 정리 확인이 필요하다. READY → COMPLETED는 완료 T 안에서만 가능하다. WAITING/READY에서 외부 귀속·취소가 불명확하면 UNKNOWN으로 보낸다. UNKNOWN은 대사로 READY/WAITING 또는 미생성·효과 소멸이 확인된 FAILED/CANCELLED로만 보낸다. **이전 실행이 뒤늦게 성립할 수 없고 미실행을 입증한 경우**만 RESERVED로 되돌린다. READY의 영구 실패도 잔여 효과가 없을 때만 FAILED다. 완료·확정 실패·취소는 종결이며 나열하지 않은 전이를 거절한다.
- 5-3의 제한 문맥은 시도 id·주체·목적·기한과 필요한 최소 초안을 결합한다. 로컬 확인 소모와 WAITING → READY → COMPLETED를 한 T에서 처리하거나, 공급자 확인이 외부에서 먼저 끝난 경우 대사 가능한 READY를 선저장하고 로컬 소모와 완료만 묶는다. 취소가 먼저 확정되면 지연 확인으로 재개하지 않는다. 완료가 먼저면 취소로 계정을 삭제하지 않는다. 확인 만료만으로 외부 계정이 없어졌다고 보지 않는다.
- 시도 키나 HMAC에서는 이름·원래 초안을 복원할 수 없다. 새 본인 증명과 (원래 입력 또는 권한이 검증된 제한 초안)으로만 재개한다. 키 분실 시 새로 검증한 authority·subject와 신뢰된 외부 작업 참조로 **한 시도**를 확인해야 한다. 완료 건은 일반 로그인으로, 미완료 건은 원래 의도와 검증 자료를 다시 묶을 수 있을 때만 완료 T로 진입한다. 모호하면 점유를 유지하고 대사 전까지 추가 생성·비밀 응답 재생·메일 발송을 막는다. 대사나 외부 중복 방지를 지원하지 않으면 해당 공급자의 자동 가입 개통을 보류한다. 보존·삭제는 Q-005에서 시도·외부 참조·개인정보 비교값의 필요 기간과 재시도 가능 기간을 함께 정한다. 보류·미대사 건을 TTL만으로 지우지 않는다. 완료 이력을 정리해도 활성 주체의 재가입 방지와 폐쇄 계정의 정책 판단을 우회할 수 없어야 한다.

### AuthDevice

| 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| userId | ID FK | 등록 소유자 |
| deviceSlot | AuthDeviceSlot | MOBILE 휴대 기기 / PERSONAL_LAPTOP 개인 노트북 / WORK_LAPTOP 업무 노트북. 기존 구분의 제품 적용은 Q-004 |
| deviceIdHash | 문자 | 클라이언트 기기 문자열에 device:를 붙인 HMAC. 인증 수단으로 단독 사용 금지 |
| label | 문자? | 기기 표시명, 미지정 NULL. 같은 기기 재접속의 갱신 규칙은 API 정본 |
| status | AuthDeviceStatus ACTIVE | ACTIVE 등록 중 / REPLACED 다른 기기로 교체 / REVOKED 회수 |
| lastSeenAt | 시각? | 등록 또는 같은 기기 확인 시각, 미기록 NULL |
| replacedAt | 시각? | 교체 처리 시각, 교체 전 NULL |
| revokedAt | 시각? | 직접 회수 시각, 직접 회수 전 NULL |
| lastAuthOrder **신규 후보** | BigInt / bigint 0 | 계정·슬롯에서 마지막으로 확정한 신규 로그인 또는 발급 차단 순번. 0은 과거 행, 시간·인증 자격이 아님 |

User 1→기기 0..N. 기존 인덱스 userId는 계정별 탐색, (userId, deviceSlot, status)는 활성 슬롯, (userId, deviceIdHash)는 같은 기기 조회용이다. 현행은 최신 생성 행 선택으로 동시 등록을 배제하지 못한다. 슬롯 정책 유지 시 **제안**은 ACTIVE에만 UNIQUE(userId, deviceSlot), 세션 소유 FK용 UNIQUE(userId, id), 해시 형식 CHECK, ACTIVE는 두 종료 시각 NULL, REPLACED는 replacedAt만, REVOKED는 revokedAt만 존재하고 종료 시각 ≥ createdAt인 CHECK다. 상태는 ACTIVE → REPLACED 또는 REVOKED로만 이동하며 해당 기기 활성 세션을 동시에 회수한다. 슬롯 재등록은 새 행이다. 같은 슬롯의 서로 다른 기기를 묵시 교체하지 않는다. 같은 사용자·같은 기기 해시가 **다른 슬롯**에도 나타나면 기존 슬롯을 임의로 회수하거나 합치지 않는다. 현행 해시 인덱스는 비유일이며 슬롯 간 동시 허용은 Q-004에서 확인한다. lastAuthOrder ≥ 0 CHECK, (userId, deviceSlot, lastAuthOrder DESC) 조회 후보는 종료된 행까지 포함한다.

### AuthSession

| 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| userId | ID FK | 세션 소유 계정, 기기 소유자와 동일해야 함 |
| authDeviceId | ID FK → AuthDevice.id | 등록 기기 행. 요청 deviceId 원문과 다름 |
| status | AuthSessionStatus ACTIVE | ACTIVE 발급 상태 / REVOKED 명시 회수 / EXPIRED 시간 만료 |
| refreshTokenHash | 문자? | 현재 App refresh 한 개의 refresh: HMAC. 기존 nullable, 제안은 활성 시 필수, 종료 시 NULL |
| userAgent | 문자? | 생성 요청의 기기 환경, 미수집 NULL. 개인정보 최소화 및 보존 검토 대상 |
| ipAddressHash | 문자? | 서버가 확인한 IP의 ip: HMAC, 없을 때 NULL. 원문·권한 근거로 사용 금지 |
| lastUsedAt | 시각? | 생성·회전 시각, 기록 전 NULL. 모든 GET의 접근 추적값이 아님 |
| expiresAt | 시각 | 서버가 발급/회전 시 now + 세션 TTL로 계산한 절대 만료 시각 |
| revokedAt | 시각? | 명시 회수 시각, 만료만으로는 설정하지 않음 |
| loginVersion **신규** | Int / integer 0 | 기존 세션 호환 세대 0, 새 로그인은 1부터. 같은 행에 재로그인할 때 증가, 일반 refresh에서는 유지 |

User·기기 각 1→세션 0..N. 기존 독립 FK 둘은 서로 다른 소유자를 DB 수준에서 배제하지 못한다. 제안은 (userId, authDeviceId) → AuthDevice(userId, id) 복합 FK로 기기 단독 FK를 대체하고 사용자 FK를 유지한다. 기존 userId·authDeviceId·status·expiresAt 각각의 인덱스는 계정/기기별 회수·상태 조회·만료 조회용이다.

- **제안** 활성 기기당 재사용 세션 1개 정책에 한해 ACTIVE 행의 authDeviceId 부분 UNIQUE, NULL 아닌 refreshTokenHash UNIQUE로 동시 생성과 회전값 중복을 막는다. 만료된 ACTIVE는 새 발급 전에 EXPIRED로 정리하며 시계를 부분 인덱스 조건에 넣지 않는다. 해시 형식, loginVersion ≥ 0, expiresAt > createdAt, REVOKED만 revokedAt 필수, ACTIVE는 64자리 해시 필수·종료 상태는 해시 NULL, 회수 시각 ≥ 생성 시각을 CHECK로 둔다. 기존 미정리 행부터 확인한다.
- ACTIVE → ACTIVE는 유효한 회전/재로그인만 허용한다. 만료 도달 즉시 접근을 거절하고 정리 시 EXPIRED로, 06·교체·자격 차단 시 REVOKED로 바꾼다. 두 종료 상태는 복구 불가이며 재인증은 새 행을 사용한다. active session을 찾지 못해도 refresh로 새 세션을 만들 수 없다.
- 현재 [보안 어댑터](../../../../BE/src/modules/auth/infrastructure/security/node-secure-token.service.ts)는 난수 48바이트의 base64url refresh 원문과 HMAC-SHA256 64자리 hex를 쓴다. 설정 미지정 시 JWT 키 fallback이 있어 키 분리·교체 시 기존 비교값과 발급 자격의 만료/재인증 계획이 선행되어야 한다. 신규 의도용 키를 JWT에 재사용하지 않는다. 비밀번호·제공자 원문·인증 코드·쿠키·복구 proof·JWT·응답 전문을 DB/로그/일반 중복 캐시에 저장하지 않는다. 기기 비교 키를 바꾸면 동일 기기를 새 기기로 오인할 수 있어 이전 키 판별과 재등록·기존 슬롯 충돌 확인이 필요하다.

<a id="commit"></a>
## 3. 저장·회전·복구의 불변 조건

한 NestJS 애플리케이션 안에서 Auth application이 조정한다. 외부 검증/대사와 메일은 transaction 밖이다. 현재 AuthRepository.runInTransaction의 repository를 다른 모듈에 넘기지 않는다. 공통 TransactionManager의 추상 문맥을 User와 Workspace의 공개 application port에 전달하고 같은 DB 확정에 참여시킨다. domain/application은 Prisma·Supabase·HTTP 객체를 받지 않는다. 현 저장소의 내부 transaction과 공통 문맥은 자동 합류하지 않는다. Auth 자체 쓰기와 User·Workspace·제한 자격의 port를 모두 같은 문맥에 바인딩하고 누락 시 쓰기를 중단한다. 과거 구현의 독립 repository transaction을 중첩하지 않는다. 로컬 서명·응답 투영은 외부 I/O 없이 실패 시 함께 되돌릴 수 있는 구간에 둔다. [공통 transaction 구현](../../../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)의 runInTransaction이 전달하는 문맥을 사용한다. 조회의 단일 시점은 한 SQL 또는 동일 읽기 snapshot에 참여한 공개 query port 결과로 구성한다. 별개 기본 client 조회를 합쳐 판정하지 않는다.

| 공개 협력 경계 | 전달·반환 제안 | 현재와의 차이 |
| --- | --- | --- |
| Auth → 자격 검증 port | 목적·외부 증명 또는 이메일 자격을 호출 중에만 전달하고 발급자·주체·검증 사실·대사 결과를 받음 | 기존 ExternalAuthVerifier는 외부 토큰용이다. 이메일 생성/검증/대사와 신뢰 증거 보강 필요 |
| Auth → User application/query | 검증된 주체의 내부 계정 ID 또는 신규 생성 근거, 허용된 표시값·로그인 메타데이터·시각·공동 문맥 → id·활성/삭제·플랫폼 권한·본인 projection | 현행 Auth의 Prisma 저장소가 User를 직접 읽고 갱신한다. 새 경로는 User 소유 port로 분리하고 기존 계정/권한 처리와 호환을 확인한다 |
| Auth → Workspace / 회사 조회 | 일반 가입에만 초기 소유 관계를 함께 확정한다. 기존 로그인은 검증된 계정과 접근 가능한 문맥에 한해 설정 대상/완료 여부를 조회한다 | 업무 역할과 소속은 5-4, 회사 완료 원본은 5-6. 기존 직무 선택 시각으로 채우지 않는다 |
| Auth ↔ 5-3 제한 자격 | 시도 또는 검증 주체·목적·기기 문맥·발급 순번 → 제한 ID·상태·기한. 소모 성공 때 동일 주체와 현재 상태를 다시 검사한다 | challenge·삭제 요청 자체의 상세 명세와 모델은 미착수다 |

| API | 확정 순서·경합 | 실패·재개 |
| --- | --- | --- |
| 01, 07, 08 | 조회 전용. 07/08은 계정·세션·기기·역할을 일관된 읽기로 확인 | 부작용·outbox 없음. 권한이 바뀌면 현재 결과로 거절 |
| 02 및 04의 일반 가입 | 02는 의도 선점 T → 외부 처리 E → 결과 기록 T → 완료 T. 04는 먼저 외부 검증 E → 가입 의도와 검증 주체 결합 T → 완료 T. 5-3 대기 시 마지막 T는 보류 | 대사 기록을 외부 호출과 한 transaction에 묶지 않는다. 외부 성공·내부 실패는 READY/UNKNOWN에서 동일 주체를 재확인한다. 성공 응답 소실 시 자격을 새로 검증하고 기존 계정으로 진입 |
| 일반 가입 완료 T | 주소·주체와 시도 행 잠금·상태/버전 확인 → User와 자격 연결 → Workspace 초기 공간+Owner 소속 및 필요한 Actor → 기기·세션 → 시도 완료와 필요한 제한 자격 소모 → 발급 결과 준비 → commit | 중간 실패는 **이 T 전체** rollback. 회사 입력·구독·초대·업무 seed는 만들지 않는다. 유일키 경합 패자는 rollback 후 기존 결과를 권한 내 재조회한다. 신규 가입 의도로 덮어쓰지 않는다 |
| 03, 04 기존 로그인 | 자격 검증 E 후 T에서 현재 연결/사용자 재검사, 로그인 메타데이터·기기·세션 공동 확정. 03의 추가 인증 분기는 5-3 성공 전 보류 | 실패 시 해당 변경 전체 rollback. 기존 공간 0개도 새 가입 근거가 아니다. 초대 가입 완료는 TEAM 소유 |
| 05 | T에서 같은 세션·이전 해시·활성 상태·기한·소유자를 재검사한 조건부 회전. 변경 1행만 발급 | 후속 사용자 조회·로컬 서명 실패도 rollback. 패자는 변경·쿠키 삭제 없이 거절. 응답 유실은 [05](../API-SPEC/AUTH_API.md#api-auth-05) 참조 |
| 06 | T에서 같은 소유자·세션·loginVersion을 검사해 회수. refresh 해시를 비우고 종료 | 동시 회전이 먼저여도 같은 세대를 회수한다. 재로그인이 먼저면 옛 요청은 새 세대를 회수하지 않는다 |

- 일반 가입 외부 실행권은 revision으로 한 번만 부여한다. 서로 다른 의도 키도 공급자 중복 방지와 자격 유일성 검사를 통과해야 한다. 외부 주체를 자동 삭제하거나 재발급하지 않는다. 이 단위의 동기 처리에는 별도 발송 outbox가 없다. 외부 비동기 발송을 채택하면 5-3에서 접수 기록과 전달·대사를 분리한다. 진단 로그는 성공 이력이 아니며 업무상 필요한 상태·시도 결과는 해당 T에 남긴다.
- 공통 잠금 순서는 신규 귀속의 정규화 주소·검증 주체 → 가입 시도와 제한 문맥 → 계정 → 초기 공간·소속 → 기기 → 세션이다. 각 묶음은 안정된 키 순이다. 해시 조회로 얻은 후보는 잠금 후 소유권·상태·버전·기한을 재확인한다. 등록·교체·정지·회수는 같은 계정 행부터 직렬화한다. 대기 후 최신 행을 읽거나 격리 충돌로 T 전체를 중지한다. 중복·교착·commit 불명 시 원래 T의 확정을 먼저 판별하고 외부 처리를 반복하지 않는다. 응답 전송·외부 호출 중에 잠금을 유지하지 않는다. commit 성공 후에만 성공 로그와 쿠키/본문을 보낸다.
- 계정 행이 아직 없을 때도 동작해야 한다. 주소·주체의 용도별 해시에서 얻은 정렬된 DB transaction 범위 잠금 키를 **모든 생성 경로**가 공유하는 안이다. 키 충돌은 대기만 늘리며 실제 일치는 원래 범위로 다시 검사한다. 02는 점유 T에서, 04는 외부 검증 후 선점 T에서, 양쪽은 완료 T에서 다시 주소·외부 주체·진행 중인 시도·현재/폐쇄 계정을 확인한다. 외부 호출 동안에는 addressHash 점유가 남는다. 초대 가입도 같은 잠금과 점유 조회를 통과하되 일반 가입 행이나 Owner 공간을 만들지 않는다. 권한 없이 다른 시도 결과를 반환하지 않는다. 별칭·기존 중복·동일 주소 다른 주체는 자동 연결/생성 없이 보류한다. 잠금과 부분 UNIQUE만으로 공급자의 외부 중복 방지가 보장되지 않는다.
- 기존 [Workspace onboarding 저장소](../../../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-onboarding.repository.ts)의 OWNER 우선 조회와 PERSONAL 생성은 재사용 근거다. 현재 직무 선택 단계에 연결된 동작이다. [현재 port](../../../../BE/src/modules/workspace/application/ports/workspace-onboarding.port.ts)는 userId·displayName·email·now와 선택 transactionContext를 받아 workspace와 workspaceMember를 반환한다. 제안은 일반 가입 근거를 application에서 검사하고 공동 확정 시 같은 transactionContext를 필수로 전달하는 것이다. Auth는 owner·공간·사용자 일치를 확인한다. 초기 결과를 분실한 경우 임의의 첫 OWNER를 새 가입 결과로 대체하지 않는다. 5-4에서 기존 소속 회수·초대와 함께 재검토한다.

### 로그인 순서와 자격 폐기

- **후보**로 Auth 소유 DB 공통 비순환 bigint 순번 `AuthIssueOrderSeq`(1부터, CACHE 1, 공백 허용)을 02~04의 기본 요청 형식과 출처 확인 후 외부 검증 전에 하나 받는다. 사용자 입력과 클라이언트 시각을 쓰지 않는다. 제한 자격으로 이월하면 원래 순번을 같이 묶는다. 이전 증명의 지연 완료에 새 순번을 붙이지 않는다. 시도 키·대사 기록을 새 자격처럼 사용하지 않는다. 외부 결과 복구 중 새 순번이 필요하면 반드시 새 본인 인증을 거친다. 05의 일반 회전은 순번을 변경하지 않는다. Auth의 발급 순번은 애플리케이션에서 정한 불투명한 순서 값으로 User port에 전달한다. User의 상태 변경이 먼저 진입하는 경우에도 같은 Auth 공개 port의 순번 발급·세션 회수를 공동 문맥에서 호출한다. 별도 트랜잭션이나 상호 repository 의존을 만들지 않는다.
- 로그인 T에서 계정을 잠그고 해당 계정·슬롯의 종료 이력을 포함한 최대 lastAuthOrder를 조회해 **이미 처리한 순번 또는 더 이른 순번**을 거절한다(요청 순번 ≤ max(사용자 authCutoffOrder, 슬롯 최댓값 또는 0)). 허용된 새 로그인만 활성 기기에 순번을 기록한다. 같은 기기의 유효 행 재사용은 loginVersion 증가와 새 해시를 함께 쓴다. 다른 기기 교체는 이전 행의 종료·세션 회수와 새 행 생성을 묶는다. 06·기기 회수는 대상 일치 확인 뒤 해당 기기 슬롯의 차단선만, 계정 차단은 계정 전체 차단선만 같은 잠금에서 새 순번으로 올린다. 두 열은 비음수 CHECK, 잠금 아래 증가만 허용한다. 보류 시도의 최장 수명 동안 종료 이력을 먼저 없애면 안 된다. 순번·세대 소진이나 복원 시 역행이 의심되면 재사용을 중단한다.
- 이는 **서버 접수 순서**의 경합 방지 후보이며 아직 도착하지 않은 새 자격 제출이나 다른 계정의 로그인을 취소하지 못한다. 클라이언트의 현재 의도와 쿠키 구분은 [전송 계약](../API-SPEC/AUTH_API.md#browser-context)이 따로 책임진다. 중단된 요청이 서버에 뒤늦게 처음 도착할 때의 교체·재인증과 고아 세션 잔존 위험은 Q-004의 개통 조건이다.
- 05는 해시로 찾은 세션의 id·userId·기기 FK·loginVersion·이전 해시·ACTIVE·revokedAt NULL·expiresAt > 판정 시각과 활성 기기·미삭제 활성 계정을 같은 T에서 검사한다. 조건부 쓰기 0행이면 새 자격을 내보내지 않는다. 06은 같은 소유·세션·세대와 유효성을 검사하되 **직전 refresh 해시 일치**를 요구하지 않는다. 계정 정지/회수와 업무 변경도 최종 권한 확인을 같은 확정 경계에 둔다. 조회는 한 일관된 시점의 결과만 보장한다. 서버 회수와 기기 교체가 먼저 끝나면 과거 JWT·해시 모두 401이다. 같은 세대의 갱신만으로 기존 access를 일괄 무효화하지 않으므로 갱신 직전의 유효 bearer도 현재 세대를 로그아웃할 수 있다.
- JWT와 API 표시 만료는 같은 초 단위 exp에서 계산하며 실제 접근은 세션 만료와 JWT exp 중 빠른 쪽에서 차단한다. 밀리초 경계 절삭으로 유효기간이 남지 않으면 발급을 중단한다. 서명 실패·서명 후 본인 조회 실패·commit 이전 예외는 새 해시와 발급 이력까지 rollback하고 만든 토큰을 폐기한다. commit 응답을 잃으면 rollback을 가정하지 않는다. 가입은 시도 대사, 회전은 재인증, 회수는 로컬 차단을 유지한다.

## 4. 전환과 검증 조건

1. [초기 키/제약](../../../../BE/prisma/migrations/20260611000000_add_company_domain/migration.sql), [계정 국가·통화 기본값과 주석](../../../../BE/prisma/migrations/20260728010000_add_user_global_settings/migration.sql), [UTC 전환](../../../../BE/prisma/migrations/20260914020000_align_timestamp_columns_to_timestamptz/migration.sql), [계정 키 기본값](../../../../BE/prisma/migrations/20260915020000_use_db_generated_user_id_default/migration.sql), [분석 참조](../../../../BE/prisma/migrations/20260730090000_add_product_analytics/migration.sql)를 기준으로 후속 환경의 실제 타입·기본값·NULL·인덱스·FK·주석을 대조한다. 분석 이벤트의 세션·기기 SET NULL과 계정 CASCADE는 **도입 당시** 제약이다. [후속 제거 SQL](../../../../BE/prisma/migrations/20260910040000_remove_contact_product_deal_analytics_schema/migration.sql)이 ProductAnalyticsEvent를 제거했고 현 Prisma에도 없다. 미이행 환경만 별도 조사한다. 반면 [소속 도입 SQL](../../../../BE/prisma/migrations/20260913010000_add_workspace_team_foundation/migration.sql)과 현 WorkspaceMember.user는 계정 삭제 CASCADE다. 인증 FK의 RESTRICT와 소속·연결 업무의 연쇄 삭제 위험을 함께 점검하고 5-3/5-4와 Q-005 확인 전 물리 삭제하지 않는다.
2. 중복 주소/외부 주체·legacy 키, 세션/기기 소유자 불일치, 중복 활성 슬롯·세션, 해시 중복/누락·종료 잔존, 삭제·만료 시각 모순을 먼저 식별한다. 확인 없는 병합·재활성·일괄 삭제 금지다. 의심 자격은 인증에서 제외하고 소유 증명·재인증·보존 기준을 정한 뒤 보정한다. 신규 메일 자격을 User.email만으로 역생성하지 않는다.
3. 추가 구조와 세대 읽기 호환 → 모든 발급/검증/회수 경로 전환 → 기존 행 보정과 제약 확인 → 구형 토큰 허용 종료 순서다. 기존 JWT의 누락 세대는 이행 기간에 DB 0에만 대응하고 첫 재로그인부터 거절한다. 구형 writer가 회수값을 다시 기록하지 못하게 차단한다. 복귀 시에도 회수·세대·이미 확정된 가입 결과를 되돌리지 않는다. 안전한 검증기가 없으면 발급을 중지하고 재인증한다. 기존 0 세대는 고정 쿠키와 기존 검증기의 한정 이행 대상이다. 새 0 세대 로그인 금지, 구형 갱신 허용 종료 시각을 넘겨 연장하지 않는다. 누락 claim은 이 기간에만 정확히 0에 대응하고 잘못된 타입·음수·미래 세대를 거절한다. 새 세션에는 명시적으로 1을 쓴다. access 검증 결과와 CurrentUserContext, 회수 port까지 세대를 전파해야 한다. 순번·세대 열과 조회 인덱스를 먼저 추가하고, 중복 활성 행·기기 소유 불일치·종료 해시를 승인된 기준으로 정리한 뒤 복합 FK·부분 UNIQUE·CHECK를 적용한다. AuthIssueOrderSeq는 두 순번 열의 최대값 위에서 시작한다. 신규 두 모델은 키·외래키와 점유 인덱스 생성 후 기존 중복 및 외부 주체 대사를 거쳐 쓰기를 연다. 과거 일반 가입 완료 이력이나 초기 소유권을 임의로 역생성하지 않는다. 세션·주소 전환 중 구형 애플리케이션과의 동시 쓰기 및 읽을 수 없는 신규 열을 삭제하는 rollback은 금지한다.
4. 후속 구현에서 표의 의미를 각 모델/컬럼/enum 값과 관계에 한글로 쓰고 설계 ↔ Prisma `/// 기능 :` 설명 ↔ migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN` ↔ 실제 카탈로그를 대조한다. 특수 제약·인덱스의 업무 이유와 삭제 의도도 한글로 남긴다. 신규 유일키 경합·rollback·외부 완료 후 장애·회전 경합·FK 위반·UTC 경계·조회 계획과 쓰기 비용은 후속 실행 검증이다. 실제 DB 확인·변경은 하지 않았다.
