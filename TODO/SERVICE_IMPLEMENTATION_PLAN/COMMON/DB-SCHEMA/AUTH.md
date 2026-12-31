# 계정·외부 자격 연결·기기·세션·인증 challenge·계정 삭제 요청

2026-12-18 KST · [5-2](../../DETAILED_DESIGN_PLAN.md#unit-5-2) [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-2-review-20261218) 완료 · **draft**. [DB01~08](COMMON.md) · [HTTP 계약 01~08](../API-SPEC/AUTH_API.md) · [근거와 자체 점검](../../EXECUTION_PLAN.md#stage5-2-draft-20261218) · 1~4절은 5-2, [5~6절](#challenge-storage)은 [5-3 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-3-review-20261218). [5단계 재검토 1차](../../EXECUTION_PLAN.md#stage5-recheck-1) 반영 · draft.

## 1. 소유권과 적용 범위

[관계 D01·D02](../../DATA_RELATIONSHIPS.md#objects) 중 인증 부분이다. [Prisma](../../../../BE/prisma/schema.prisma)와 SQL 파일이 현행 근거이며 아래 **제안**은 미적용이다. 5-2 대상은 REQ-AUTH-001~004(004의 일반 가입 완료는 5-3과 공동 경계), REQ-NAV-001, REQ-ADM-001~002와 공통 QUA-001~012다. 신규 자격을 외부가 검증하는 안을 구체화했다. Q-004에서 자체 자격 저장을 채택하면 비밀번호 파생값·변경·복구 설계를 별도로 대조하기 전 확정할 수 없다.

| 논리 객체와 한글 테이블 설명 | 소유·판정 | 읽기/쓰기와 경계 |
| --- | --- | --- |
| User · 서비스 계정의 신원, 활성 상태, 플랫폼 권한과 기존 설정 | User, 기존 재사용·쓰기 경계 변경 | 02·04 일반 가입 생성, 02~04 성공 로그인 기록, 05~08 활성·본인 조회. [5-7](USER_SETTINGS.md#boundary)과 같은 계정 PK. 표시 편집값은 별도 원본 |
| UserOAuthAccount · 외부 소셜 주체와 한 서비스 계정의 연결 | Auth, 기존 키 재사용·연결 조건 변경 | 04 검증 후 연결, 04/05/07/08 호환 표시. 공급자 목록 01은 설정 조회 |
| AuthEmailIdentity · 검증 서비스의 이메일 자격과 내부 계정의 대응 | Auth, 신규 후보 | 02/03. User.email은 nullable/비유일이며 로그인 자격을 증명하지 못함 |
| AuthRegistrationAttempt · 일반 가입의 외부 처리와 내부 완료 결과 대사 | Auth, 신규 후보 | 02/04 일반 가입과 5-3 확인 재개 전용. 로그인·초대·일반 업무 캐시와 분리 |
| AuthDevice · 사용자별 기기 등록과 교체 이력 | Auth, 기존+제약 후보 | 02~04 등록/재사용, 05~08 활성 검증. FE 기기 문자열과 행 ID 구분 |
| AuthSession · 기기에 속한 App 세션의 갱신·회수 상태 | Auth, 기존+세대·제약 변경 후보 | 02~05 발급/회전, 06 회수, 07/08 및 보호 API의 현재 자격 근거 |
| AuthSessionEvent · 세션 전이의 최소 보안 근거 | Auth, [신규 후보](#session-event) | 발급·회전·종료를 같은 T에서 대조하는 내부 사실. bearer 재발행·행동 분석·사용자 기록 조회 없음 |

`User.id`가 계정 ID다. 외부 issuer/subject, OAuth 연결 PK, 기기 PK, 세션 PK, `Workspace.id`, 소속 행 ID, 기존 Actor ID는 독립적이다. JWT sub는 내부 계정이고 외부 JWT sub와 바꿀 수 없다. User 1→소속 0..N, 접근 가능한 대상에는 해당 공간의 유효 소속과 프로젝트 범위가 필요하다. 소속이 없어도 새 Owner나 플랫폼 ADMIN을 만들지 않는다. 소속 회수 후 과거 Actor·업무 참조는 보존한다. Admin 전용 사용자 복제, 별도 Admin 세션 테이블, 제공자 버튼 테이블은 필요 없다.

신규 후보의 필요 조건을 분리한다. 공급자가 비밀번호·확인 상태를 관리해도 매 로그인에서 안정 주체를 User에 귀속시키는 근거가 필요하다. 현 OAuthProvider에 이메일 전용 값이 없고 표시 주소는 변할 수 있어 AuthEmailIdentity를 유지한다. 공급자가 모든 방식에 동일한 불변 주체와 연결 이력을 보장하고 기존 키의 안전한 이전이 입증되면 단일 연결로 통합을 재평가한다. AuthRegistrationAttempt는 외부 접수와 로컬 공간·소속까지의 완료를 연결한다. 공급자의 가입 성공이나 일반 응답 캐시만으로는 복구할 수 없다. 외부 부작용 없이 전부 한 로컬 확정으로 바뀌거나 동일 기능의 영속 기록이 확인될 때만 대체한다. 두 모델 모두 채택 전 후보다.

## 2. 물리명과 값 사전

모델명과 필드명이 대소문자까지 실제 테이블·컬럼명이다. 표의 한글 설명은 후속 Prisma 문서 주석 및 DB 주석의 기준 문구다. **?** 만 NULL 허용, 별도 기본값이 없으면 필수는 명시 입력, 선택은 미수집/미발생 시 NULL이다. **ID** = String @db.Uuid / uuid, **문자** = String / text, **시각** = DateTime @db.Timestamptz(3) / timestamptz(3), **열거형** = 같은 이름의 Prisma enum / PostgreSQL enum. 전부 UTC 순간을 밀리초로 비교하고 만료 경계는 `now >= expiresAt`이다. 잠금 대기 이후 DB의 실제 UTC 시계에서 판정 시각을 한 번 얻는다. transaction 시작 시각을 만료 판단에 재사용하지 않는다. 발급이 지연되면 최종 조건부 쓰기 직전 기한을 다시 확인한다. 날짜 전용 값과 금액 계산은 없다.

| 아래 여섯 가변 모델 공통 컬럼 | 타입·기본 | 한글 설명·출처 |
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
| preferredLocale | 문자 ko-KR | 표시 언어 선호. 신규 계정 초기값과 기존 계정의 명시 변경만 반영한다. 접속 언어와 분리하고 [ja 보존 이행](../API-SPEC/SETTINGS_API.md#personal-legacy)을 대조한다 |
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
| authCutoffOrder **신규 후보** | BigInt / bigint 0 | 계정 전체의 이전 인증 시도를 무효화한 서버 순번. 신규 계정은 0, 구 계정은 [이행 대조](#b05-migration) 전 NULL. 정지·해제·삭제 시 User port가 갱신하고 해제 후에도 유지 |

기존 단일 인덱스 platformRole·status·createdAt은 역할/상태/생성 시각 조회용이다. 07/08은 PK를 사용한다. email에 UNIQUE를 소급하지 않는다. 인증은 ACTIVE이고 deletedAt이 NULL인 경우만 허용한다. 정지·해제(ACTIVE ↔ SUSPENDED)와 삭제 표시(두 상태 → DELETED)는 승인된 계정 처리에서만 가능하다. 차단 시 활성 세션 회수, 해제 시 재인증, 삭제에서 자동 복원 금지라는 제안이다. 삭제 **요청**은 이 전이가 아니다. 실제 탈퇴와 보존은 5-3/Q-005의 후속 판단이다. 관리자 변경은 별도 권한 근거가 필요하며 02~04 요청으로 승격할 수 없다. 정지·삭제 확정은 같은 계정 잠금 아래 authCutoffOrder를 높여 아직 기기가 없는 진행 중 인증까지 차단하고 모든 활성 세션을 닫는다. 해제 T에서도 같은 잠금 아래 새 순번으로 차단선을 올린다. 정지 중 접수되어 해제 후 도착한 인증·발급 결과까지 거절하고 이미 닫힌 세션·기기는 살리지 않는다. DELETED와 deletedAt의 모순은 격리 후 보정한다. 기존 주소를 다른 주체가 제시해도 삭제 계정 복구·신규 생성·유일키 해제를 자동 처리하지 않는다. 02/04 일반 가입은 검증된 입력·공급자에서 표시값을 얻고 신뢰된 요청 환경과 허용한 기본값을 구분한다. 현 04의 US→USD, 그 외 KR→KRW는 구현 관찰이다. 신규 경로에 적용할 국가·통화 기본값은 회사 설정 정책과 대조하며 임의로 일본어 또는 접속 위치만으로 기존 거래/계정 통화를 바꾸지 않는다. 최초 가입과 최근 로그인 메타데이터는 서로 구분한다.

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

User 1→연결 0..N. 기존 UNIQUE(provider, providerUserId)로 한 주체의 이중 귀속을 막고 userId 인덱스로 본인 연결을 찾는다. 한 provider에 여러 issuer/tenant가 같은 ID를 발급할 수 있으면 이 키만으로 부족하다. Q-004에서 신뢰 namespace를 하나로 보장하거나 issuer 포함 키 전환을 검토하기 전 해당 연결을 열지 않는다. legacy authUserId 승격은 같은 외부 주체라는 증명과 기존 양쪽 매핑 검사를 거쳐 한 번만 한다. 서로 다른 내부 소유자면 중단한다. 미연결→검증 연결 외 임의 이전·자동 해제·이메일 병합은 없다. 기존 providerUserId가 중개 서비스 sub인지 실제 공급자 ID인지 불명확하면 격리한다. 새 귀속은 신뢰 영역과 provider가 보장하는 불변 ID만 쓴다. 프로필 이름·메일·사용자 편집 metadata는 귀속 근거가 아니다. 소셜 로그인으로 User.email·기존 연결·platformRole을 자동 덮어쓰지 않는다. 새 계정은 USER로 만들며 기존 ADMIN 부여 근거·초기 운영자 이행은 Q-004 확인 전 변경하지 않는다. 같은 인증 중개자를 이메일·소셜에 함께 쓰는 경우 중개자 sub와 providerUserId의 대응은 공급자 근거로만 판단한다. 두 경로에 공통인 불변 주체가 있으면 그 범위에서도 중복 귀속을 검사한다. 현재 OAuth 열만으로 대조할 수 없다면 신뢰된 매핑 조회 또는 연결 키 이행을 Q-004에서 확정할 때까지 교차 가입을 열지 않는다. 04/05/07/08의 호환 표시 externalAuthUserId만 같은 User 연결에서 createdAt ASC, id ASC 첫 행으로 정한다. 동시 생성도 이 순서를 공유한다. 기존 repository는 이 투영에 첫 정렬만 적용한다. 이 값으로 동일인·동의·접근권을 결정하지 않는다.

### AuthEmailIdentity · 제안

| 컬럼 | 타입 | 한글 설명·출처 |
| --- | --- | --- |
| userId | ID FK | 자격이 확정된 내부 사용자. 소셜 전용 계정은 이 행이 없을 수 있음 |
| authority | 문자 | 신뢰 설정에서 결정한 발급자/tenant 식별 범위 |
| subject | 문자 | 해당 범위에서 공급자가 인증한 고정 주체 ID |
| normalizedEmail | 문자 | 가입 검증을 거친 trim·소문자 로그인 주소. 인증 원문과 별개인 개인정보 |
| verifiedAt | 시각? | 공급자가 소유 확인을 명시적으로 증명한 시각, NULL은 증거 없음. 자격 검증 성공과 메일 소유 확인은 구분 |
| passwordFenceOrder · 5-3 제안 | BigInt / bigint 기본 0 | 해당 이메일 자격의 마지막 암호 변경 차단 순번. 음수 금지, AuthIssueOrderSeq에서 단조 증가. 원격 변경 전 대기와 발급 비교는 [6절](#challenge-commit) 적용 |

현행 한 로그인 주소에 맞춘 User 1→0..1 후보로 UNIQUE(userId), UNIQUE(authority, subject)로 동일 주체 재진입, UNIQUE(normalizedEmail)로 중복 가입·동시 완료를 제어한다. CHECK는 authority·subject·주소의 공백 금지다. 길이와 정규화는 [이메일 입력](../API-SPEC/AUTH_API.md#email-input)과 동일하게 application에서 검사한다. 메일 확인 필수 분기는 확인 전 행을 만들지 않는다. 확인이 선택인 경우 verifiedAt이 NULL인 행으로 다른 계정 연결·ADMIN 근거를 만들지 않는다. 로그인 시 공급자 자격과 기존 연결을 둘 다 확인하며 주소만 맞아도 subject가 다르면 중단한다. 주소 별칭/재사용·탈퇴 후 유일키 해제·기존 중복 이관은 Q-004/005 전까지 자동 허용하지 않는다. 비밀번호 검증·변경은 공급자 책임으로 이 모델에는 원문·복호화본·로컬 대조값이 없다. verifiedAt NULL은 확인을 요구하지 않는 정책이 결정된 경우에만 허용 가능한 후보다. 메일 확인 대기·취소·만료를 확인 면제로 읽지 않는다. 확인 필요 시 검증된 시각을 확보하기 전에는 활성 자격이나 정상 세션을 만들지 않는다.

### AuthRegistrationAttempt · 제안

| 컬럼 | 타입·기본 | 한글 설명·출처 |
| --- | --- | --- |
| kind | RegistrationKind | EMAIL 이메일 가입 / SOCIAL 검증된 소셜 가입. 로그인과 초대 제외 |
| intentHash | 문자 | 서비스·kind·가입 의도 키를 전용 키로 HMAC한 조회값. 키 자체로 신원 증명 불가 |
| inputHash | 문자 | 버전·kind·authority·정규화 주소와 EMAIL의 trim 이름 또는 SOCIAL의 provider·주체를 길이 구분한 전용 HMAC. 실행 시점의 기기·언어·시각과 비밀번호·proof·토큰·코드는 제외하고 새로 검증 |
| addressHash | 문자 | 서비스 내 정규화 주소를 별도 목적 키로 HMAC한 경합 비교값. kind·공급자와 독립이며 다른 계정 연결이나 인증에 쓰지 않음 |
| authority | 문자 | 서버가 선정한 공급자 범위. 재시도 시 다른 발급자로 임의 전환 금지 |
| issueOrder | BigInt / bigint, 필수·기본 없음 | 최초 일반 가입 예약에 사용한 AuthIssueOrderSeq의 양수. CHECK > 0, 갱신 금지. 시도 재조회에 PK 사용, 별도 검색 색인 없음 |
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
| lastAuthOrder **신규 후보** | BigInt / bigint 0 | 계정·슬롯에서 마지막으로 확정한 신규 로그인 또는 발급 차단 순번. 구 행은 이행 대조 전 NULL, 이전 요청 차단을 입증한 시작점만 0. 시간·인증 자격이 아님 |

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
| loginVersion **신규** | Int / integer, 명시 입력 | 기존 기준점 전용 0, 새 로그인은 1부터. 같은 행에 재로그인할 때 증가, 일반 refresh에서는 유지 |
| eventRevision **신규** | BigInt / bigint 0 | 이 세션의 내부 보안 사건 순번. 이행 대조 전 NULL. 최초 0, 이후 상태/발급/회전마다 +1, 0 이상 CHECK. 로그인 세대와 분리 |

[5-3 영수증](#deletion-confirmation)의 세션 귀속은 같은 회수 T에서 검사하고 세대와 함께 불변 사본으로 남긴다. 영수증만을 위한 UNIQUE(userId,id)와 장기 FK는 두지 않는다.

<a id="b06-read"></a>
### 7-08 · Admin 본인 확인에 필요한 읽기 · AUTH-08 격리 수용 조건

[AUTH-08](../API-SPEC/AUTH_API.md#api-auth-08)은 아래 기존 원본과 [07 격리본](#b05-migration)의 읽기 조건을 사용한다. `User`를 복제하거나 Admin 세션·권한 표를 추가하지 않는다. 제품 schema에는 아직 세대 열이 없다. **격리본의 양수 세대 표본**을 사용하고 기준 사건으로 만든 0, 미판정 NULL, 구 토큰에서 추론한 세대는 허용하지 않는다.

| 대조 순서 | 반환 직전 한 문장의 원천과 거절 근거 |
| --- | --- |
| 1. 요청자 | 검증한 sub=User.id=AuthSession.userId=AuthDevice.userId, 요청 sessionId=AuthSession.id, AuthSession.authDeviceId=AuthDevice.id, 같은 양수 loginVersion. 누락·불일치·세션 회수·기기 교체/회수는 401이다. 두 활성 상태와 revokedAt NULL, 기기 replacedAt NULL을 함께 확인한다. |
| 2. 유효 시점 | 최종 SQL에서 DB 실제 시각 t를 한 번 얻어 JWT iat ≤ t < JWT exp(UTC 초 환산), t < 세션 expiresAt을 모두 검사한다. 성공 시 두 만료까지 남은 시간을 각각 내부 송신 검사에만 전달한다. 만료와 같은 시각은 거절한다. 정지와 해제 때 구 세션 회수·종료 불변이 검증된 자료만 사용한다. authCutoffOrder와 lastAuthOrder는 발급 차단용 순번이다. 토큰 세대나 시각으로 대체하지 않는다. |
| 3. 현재 계정·역할 | 유효 자격의 User.status=ACTIVE와 deletedAt NULL, 이어서 platformRole=ADMIN이 모두 필요하다. 비활성·삭제와 역할 상실은 각각 403이다. User가 없으면 귀속 증명 실패다. 07에서 정지·삭제와 함께 세션을 회수한 자료는 앞의 401이 우선한다. 소속·Actor·공간·메일·외부 ID·첫 OAuth 연결은 인가 조건에서 제외한다. |
| 4. 표시 투영 | 위에서 확인한 같은 User의 id·displayName→name·email·platformRole·timeZone·preferredLocale·countryCode·defaultCurrencyCode를 읽는다. 본인 UserOAuthAccount 중 createdAt, id 오름차순 첫 providerUserId만 externalAuthUserId로 표시한다. 연결이 없어도 본인은 유지하고 이 값만 null이다. |

최종 관찰은 Guard의 과거 자료를 재사용하지 않는 새 READ COMMITTED 읽기다. 같은 문장에서 거절 사유를 구분하고 거절 행의 개인정보는 반환하지 않는다. 주체·기기·세션 PK 및 본인 연결 인덱스를 사용한다. 새 색인·전용 캐시·전체 사건 재생은 요구하지 않는다. [사건 연속성과 복원 대사](#session-event)는 원본의 쓰기·이행·복원 책임이다. 손상·복원 미대사나 발급/회수 근거 공백이 확인된 범위는 읽기를 열지 않는다. 조회 장애를 자격 없음으로 바꾸지 않는다. [서버 경계](../../BE-TODO/DB-SCHEMA.md#b06-server)에서 실제 SQL 문장 수와 시점을 검증한다.

<a id="payment-session"></a>
[5-20 수납 연결](PAYMENT_CONNECTION.md#atomic), [5-23 캘린더 연결](SCHEDULING.md#calendar-attempt), [5-28 제품 구독](SUBSCRIPTION.md#settlement)은 Auth.CurrentSession이 검증한 내부 세션 ID·loginVersion을 실행 문맥에 결합한다. 원 사용자 요청은 검증한 App 자격과 기대 세대를 사용한다. 후속 처리자는 제한된 서비스 자격과 이미 접수된 원 User·세션 ID·세대·같은 TransactionContext로 해당 세대의 현재 유효 여부만 확인한다. 기기·세션을 최종 잠근 뒤 계정·자격·회수·만료를 다시 확인하며 자격 발급·회전·최근 사용 갱신은 없다. 일반 refresh는 세대를 유지한다. 캘린더의 연결자 의존 위임에는 User가 동일 T 안에서 원 계정의 활성과 authCutoffOrder를 최초·재승인 때 제공하고 이후 사용 시 일치만 검증한다. 과거 원 세션의 계속 로그인을 요구하지 않는다. 재로그인·회수 확증은 원 실행 중지, 조회 장애는 진행 보류다. 이미 허가된 효과의 증거 수습과 원 결과의 현재 읽기 권한을 구분한다.

5-23의 승인 의존 검사는 Scheduling 조정자가 **User의 공개 계정 상태 조회**에 동일 context와 대상 User ID, 저장한 차단 순번을 주는 내부 협력이다. 최초 유효한 승인 확정 때만 현재 순번을 받고 이후에는 활성·일치 여부만 받는다. 타인의 bearer·비밀번호·세션 목록을 읽지 않는다. 요청자와 원 승인자의 User 행은 먼저 ID순으로 한 번씩 보호한다. 확정한 위임의 재검사는 연결 진행 중 원 세션·세대 검사와 분리한다. 로그아웃·비밀번호 변경만으로 authCutoffOrder를 새로 올리지 않는다. 이때 세션 회전·회수의 영향은 해당 인증 계약을 따르며, 정지 후 해제는 차단 순번이 달라져 이전 의존 위임을 되살리지 못한다. 실제 위임 철회 의무는 공급자 조건에 남긴다.

User·기기 각 1→세션 0..N. 기존 독립 FK 둘은 서로 다른 소유자를 DB 수준에서 배제하지 못한다. 제안은 (userId, authDeviceId) → AuthDevice(userId, id) 복합 FK로 기기 단독 FK를 대체하고 사용자 FK를 유지한다. 기존 userId·authDeviceId·status·expiresAt 각각의 인덱스는 계정/기기별 회수·상태 조회·만료 조회용이다.

- **제안** 기기당 활성 세션 1개 정책을 택할 때만 ACTIVE 행의 authDeviceId 부분 UNIQUE로 동시 생성을 막는다. 별도로 NULL 아닌 현재 refreshTokenHash의 부분 UNIQUE는 해시로 찾은 세션이 한 건이어야 하므로 기기 정책과 독립이다. 이 키는 과거 해시의 재사용 여부를 증명하지 않는다. 만료된 ACTIVE는 새 발급 전에 EXPIRED로 정리하며 시계를 부분 인덱스 조건에 넣지 않는다. 해시 형식, loginVersion ≥ 0, expiresAt > createdAt, REVOKED와 revokedAt IS NOT NULL이 동치, ACTIVE는 refreshTokenHash IS NOT NULL과 소문자 hex 64자 모두 필수·종료 상태는 해시 NULL, 회수 시각 ≥ 생성 시각을 CHECK로 둔다. 기존 미정리 행부터 확인한다.
- ACTIVE → ACTIVE는 유효한 회전/재로그인만 허용한다. 만료 도달 즉시 접근을 거절하고 정리 시 EXPIRED로, 06·교체·자격 차단 시 REVOKED로 바꾼다. 두 종료 상태는 복구 불가이며 재인증은 새 행을 사용한다. active session을 찾지 못해도 refresh로 새 세션을 만들 수 없다.
- 현재 [보안 어댑터](../../../../BE/src/modules/auth/infrastructure/security/node-secure-token.service.ts)는 난수 48바이트의 base64url refresh 원문과 HMAC-SHA256 64자리 hex를 쓴다. 설정 미지정 시 JWT 키 fallback이 있어 키 분리·교체 시 기존 비교값과 발급 자격의 만료/재인증 계획이 선행되어야 한다. 신규 의도용 키를 JWT에 재사용하지 않는다. 비밀번호·제공자 원문·인증 코드·쿠키·복구 proof·JWT·응답 전문을 DB/로그/일반 중복 캐시에 저장하지 않는다. 기기 비교 키를 바꾸면 동일 기기를 새 기기로 오인할 수 있어 이전 키 판별과 재등록·기존 슬롯 충돌 확인이 필요하다.

<a id="commit"></a>
## 3. 저장·회전·복구의 불변 조건

한 NestJS 애플리케이션 안에서 Auth application이 조정한다. 외부 검증/대사와 메일은 transaction 밖이다. 현재 AuthRepository.runInTransaction의 repository를 다른 모듈에 넘기지 않는다. 공통 TransactionManager의 추상 문맥을 User와 Workspace의 공개 application port에 전달하고 같은 DB 확정에 참여시킨다. domain/application은 Prisma·Supabase·HTTP 객체를 받지 않는다. 현 저장소의 내부 transaction과 공통 문맥은 자동 합류하지 않는다. Auth 자체 쓰기와 User·Workspace·제한 자격의 port를 모두 같은 문맥에 바인딩하고 누락 시 쓰기를 중단한다. 과거 구현의 독립 repository transaction을 중첩하지 않는다. 로컬 서명·응답 투영은 외부 I/O 없이 실패 시 함께 되돌릴 수 있는 구간에 둔다. [공통 transaction 구현](../../../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)의 runInTransaction이 전달하는 문맥을 사용한다. 조회의 단일 시점은 한 SQL 또는 동일 읽기 snapshot에 참여한 공개 query port 결과로 구성한다. 별개 기본 client 조회를 합쳐 판정하지 않는다.

| 공개 협력 경계 | 전달·반환 제안 | 현재와의 차이 |
| --- | --- | --- |
| Auth → 자격 검증 port | 목적·외부 증명 또는 이메일 자격을 호출 중에만 전달하고 발급자·주체·검증 사실·대사 결과를 받음 | 기존 ExternalAuthVerifier는 외부 토큰용이다. 이메일 생성/검증/대사와 신뢰 증거 보강 필요 |
| Auth → User application/query | 검증된 주체의 내부 계정 ID 또는 신규 생성 근거, 허용된 표시값·로그인 메타데이터·시각·공동 문맥 → id·활성/삭제·플랫폼 권한·본인 projection | 현행 Auth의 Prisma 저장소가 User를 직접 읽고 갱신한다. 새 경로는 User 소유 port로 분리하고 기존 계정/권한 처리와 호환을 확인한다. 5-7 전환 후에는 신규 계정의 최종 확정에서만 User 소유 표시 초기 행을 같은 T로 만든다. 기존 로그인 시 표시값 덮어쓰기 금지 |
| Auth → Workspace / 회사 조회 | 일반 가입에만 초기 소유 관계를 함께 확정한다. 기존 로그인은 검증된 계정과 접근 가능한 문맥에 한해 설정 대상/완료 여부를 조회한다 | 업무 역할과 소속은 5-4, 회사 완료 원본은 5-6. 기존 직무 선택 시각으로 채우지 않는다. 03·12의 회사 설정 힌트는 [SetupSummary](COMPANY.md#boundary)로 읽고 세션 잠금 뒤 상위 잠금을 추가하지 않는다 |
| Auth ↔ 5-3 제한 자격 | 시도 또는 검증 주체·목적·기기 문맥·발급 순번 → 제한 ID·상태·기한. 소모 성공 때 동일 주체와 현재 상태를 다시 검사한다 | [5-3 제한 문맥과 삭제 확인](#challenge-storage)에서 후속 조건을 연결한다 |

| API | 확정 순서·경합 | 실패·재개 |
| --- | --- | --- |
| 01, 07, 08 | 조회 전용. 07/08은 계정·세션·기기·역할을 일관된 읽기로 확인 | 부작용·outbox 없음. 권한이 바뀌면 현재 결과로 거절 |
| 02 및 04의 일반 가입 | 02는 의도 선점 T → 외부 처리 E → 결과 기록 T → 완료 T. 04는 먼저 외부 검증 E → 가입 의도와 검증 주체 결합 T → 완료 T. 5-3 대기 시 마지막 T는 보류 | 대사 기록을 외부 호출과 한 transaction에 묶지 않는다. 외부 성공·내부 실패는 READY/UNKNOWN에서 동일 주체를 재확인한다. 성공 응답 소실 시 자격을 새로 검증하고 기존 계정으로 진입 |
| 일반 가입 완료 T | 주소·주체와 시도 행 잠금·상태/버전 확인 → User와 자격 연결 → Workspace 초기 공간+Owner 소속·사람 Actor·INITIAL_OWNER 이력·공간 accessRevision(5-11 도입 후 Workspace 내부 [변경 순번 초기화](TASK.md#apply-generation) 포함) → 도입 시 [Clients 초기 사전](CLIENT.md#schema) → 반환된 신규 W·M·사람 A로 [청구 설정 원본 초기화](INVOICE_SETTINGS.md#initialization) → 기기·세션 → 시도 완료와 필요한 제한 자격 소모 → 발급 결과 준비 → commit | 중간 실패는 **이 T 전체** rollback. 회사 입력·구독·초대·예시 청구 등 업무 seed는 만들지 않는다. 유일키 경합 패자는 rollback 후 기존 결과를 권한 내 재조회한다. 신규 가입 의도로 덮어쓰지 않는다 |
| 03, 04 기존 로그인 | 자격 검증 E 후 T에서 현재 연결/사용자 재검사, 로그인 메타데이터·기기·세션 공동 확정. 03의 추가 인증 분기는 5-3 성공 전 보류 | 실패 시 해당 변경 전체 rollback. 기존 공간 0개도 새 가입 근거가 아니다. 초대 가입 완료는 TEAM 소유 |
| 05 | T에서 같은 세션·이전 해시·활성 상태·기한·소유자를 재검사한 조건부 회전. 변경 1행만 발급 | 후속 사용자 조회·로컬 서명 실패도 rollback. 패자는 변경·쿠키 삭제 없이 거절. 응답 유실은 [05](../API-SPEC/AUTH_API.md#api-auth-05) 참조 |
| 06 | T에서 같은 소유자·세션·loginVersion을 검사해 회수. refresh 해시를 비우고 종료 | 동시 회전이 먼저여도 같은 세대를 회수한다. 재로그인이 먼저면 옛 요청은 새 세대를 회수하지 않는다 |

- 일반 가입 외부 실행권은 revision으로 한 번만 부여한다. 서로 다른 의도 키도 공급자 중복 방지와 자격 유일성 검사를 통과해야 한다. 외부 주체를 자동 삭제하거나 재발급하지 않는다. 5-2의 동기 처리에는 별도 발송 outbox가 없다. 외부 비동기 발송을 채택하면 [5-3 작업 이력](#auth-operation)에서 접수 기록과 전달·대사를 분리한다. 진단 로그는 성공 이력이 아니며 업무상 필요한 상태·시도 결과는 해당 T에 남긴다.
- 공통 잠금 순서는 신규 귀속의 정규화 주소·검증 주체 → 가입 시도와 제한 문맥 → 계정 → 초기 공간·소속 → 기기 → 세션이다. 각 묶음은 안정된 키 순이다. 해시 조회로 얻은 후보는 잠금 후 소유권·상태·버전·기한을 재확인한다. 등록·교체·정지·회수는 같은 계정 행부터 직렬화한다. 대기 후 최신 행을 읽거나 격리 충돌로 T 전체를 중지한다. 중복·교착·commit 불명 시 원래 T의 확정을 먼저 판별하고 외부 처리를 반복하지 않는다. 응답 전송·외부 호출 중에 잠금을 유지하지 않는다. commit 성공 후에만 성공 로그와 쿠키/본문을 보낸다.
- 계정 행이 아직 없을 때도 동작해야 한다. 주소·주체의 용도별 해시에서 얻은 정렬된 DB transaction 범위 잠금 키를 **모든 생성 경로**가 공유하는 안이다. 키 충돌은 대기만 늘리며 실제 일치는 원래 범위로 다시 검사한다. 02는 점유 T에서, 04는 외부 검증 후 선점 T에서, 양쪽은 완료 T에서 다시 주소·외부 주체·진행 중인 시도·현재/폐쇄 계정을 확인한다. 외부 호출 동안에는 addressHash 점유가 남는다. 초대 가입도 같은 잠금과 점유 조회를 통과하되 일반 가입 행이나 Owner 공간을 만들지 않는다. 권한 없이 다른 시도 결과를 반환하지 않는다. 별칭·기존 중복·동일 주소 다른 주체는 자동 연결/생성 없이 보류한다. 잠금과 부분 UNIQUE만으로 공급자의 외부 중복 방지가 보장되지 않는다. [초대 가입 시도](WORKSPACE_TEAM.md#dictionary)의 HOLD 포함 미종결 점유와 일반 시도를 동일한 주소 키로 두 테이블에서 모두 검사한다. 초대 진행 중 새 일반 가입이나 자동 연결을 허용하지 않는다. 선점과 확정은 [D02 순서](WORKSPACE_TEAM.md#atomic)로 맞춘다. 주소 점유는 공간 단위 addressKey가 아닌 Auth 공통 addressHash를 쓰며 공통 선점 잠금 획득 이후 새 조회가 필요하다. 초대 CREATE/VERIFY에 해당하는 공급자 효과를 서로의 성공 근거로 대체하지 않는다.
- 기존 [Workspace onboarding 저장소](../../../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-onboarding.repository.ts)의 OWNER 우선 조회와 PERSONAL 생성은 재사용 근거다. 현재 직무 선택 단계에 연결된 동작이다. [현재 port](../../../../BE/src/modules/workspace/application/ports/workspace-onboarding.port.ts)는 userId·displayName·email·now와 선택 transactionContext를 받아 workspace와 workspaceMember를 반환한다. 제안은 일반 가입 근거를 application에서 검사하고 공동 확정 시 같은 transactionContext를 필수로 전달하는 것이다. Auth는 owner·공간·사용자 일치를 확인한다. 초기 결과를 분실한 경우 임의의 첫 OWNER를 새 가입 결과로 대체하지 않는다. [5-4의 잠금 순서](WORKSPACE_TEAM.md#atomic)를 함께 적용한다. 일반 시도는 초기 Owner와 함께 완료하고 초대는 신규 전용 시도 또는 기존 App 세션과 해당 소속만 연결한다. 로그인·세션 회수나 삭제 요청 기록 자체로 소속을 지우지 않는다.

### 로그인 순서와 자격 폐기

- **후보**로 Auth 소유 DB 공통 비순환 bigint 순번 `AuthIssueOrderSeq`(1부터, CACHE 1, 공백 허용)을 02~04의 기본 요청 형식과 출처 확인 후 외부 검증 전에 하나 받는다. 사용자 입력과 클라이언트 시각을 쓰지 않는다. 제한 자격으로 이월하면 원래 순번을 같이 묶는다. 이전 증명의 지연 완료에 새 순번을 붙이지 않는다. 시도 키·대사 기록을 새 자격처럼 사용하지 않는다. 외부 결과 복구 중 새 순번이 필요하면 반드시 새 본인 인증을 거친다. 05의 일반 회전은 순번을 변경하지 않는다. Auth의 발급 순번은 애플리케이션에서 정한 불투명한 순서 값으로 User port에 전달한다. User의 상태 변경이 먼저 진입하는 경우에도 같은 Auth 공개 port의 순번 발급·세션 회수를 공동 문맥에서 호출한다. 별도 트랜잭션이나 상호 repository 의존을 만들지 않는다.
- 로그인 T에서 계정을 잠그고 해당 계정·슬롯의 종료 이력을 포함한 최대 lastAuthOrder를 조회해 **이미 처리한 순번 또는 더 이른 순번**을 거절한다(요청 순번 ≤ max(사용자 authCutoffOrder, 슬롯 최댓값 또는 0)). 허용된 새 로그인만 활성 기기에 순번을 기록한다. 같은 기기의 유효 행 재사용은 loginVersion 증가와 새 해시를 함께 쓴다. 다른 기기 교체는 이전 행의 종료·세션 회수와 새 행 생성을 묶는다. 06·기기 회수는 대상 일치 확인 뒤 해당 기기 슬롯의 차단선만, 계정 차단은 계정 전체 차단선만 같은 잠금에서 새 순번으로 올린다. 두 열은 비음수 CHECK, 잠금 아래 증가만 허용한다. 보류 시도의 최장 수명 동안 종료 이력을 먼저 없애면 안 된다. 순번·세대 소진이나 복원 시 역행이 의심되면 재사용을 중단한다. [6절](#challenge-commit)의 암호 차단선 및 슬롯의 미완료 03도 함께 검사한다. 12는 해당 03과 동일한 순번만 이어 쓴다. 더 최신 제한 로그인이 같은 슬롯을 선점했으면 이전 정상 발급도 거절한다. 최초 활성화 전의 슬롯 이력을 포함한다.
- 이는 **서버 접수 순서**의 경합 방지 후보이며 아직 도착하지 않은 새 자격 제출이나 다른 계정의 로그인을 취소하지 못한다. 클라이언트의 현재 의도와 쿠키 구분은 [전송 계약](../API-SPEC/AUTH_API.md#browser-context)이 따로 책임진다. 중단된 요청이 서버에 뒤늦게 처음 도착할 때의 교체·재인증과 고아 세션 잔존 위험은 Q-004의 개통 조건이다.
- 05는 해시로 찾은 세션의 id·userId·기기 FK·loginVersion·이전 해시·ACTIVE·revokedAt NULL·expiresAt > 판정 시각과 활성 기기·미삭제 활성 계정을 같은 T에서 검사한다. 조건부 쓰기 0행이면 새 자격을 내보내지 않는다. 06은 같은 소유·세션·세대와 유효성을 검사하되 **직전 refresh 해시 일치**를 요구하지 않는다. 계정 정지/회수와 업무 변경도 최종 권한 확인을 같은 확정 경계에 둔다. 조회는 한 일관된 시점의 결과만 보장한다. 서버 회수와 기기 교체가 먼저 끝나면 과거 JWT·해시 모두 401이다. 같은 세대의 갱신만으로 기존 access를 일괄 무효화하지 않으므로 갱신 직전의 유효 bearer도 현재 세대를 로그아웃할 수 있다.
- JWT와 API 표시 만료는 같은 초 단위 exp에서 계산하며 실제 접근은 세션 만료와 JWT exp 중 빠른 쪽에서 차단한다. 밀리초 경계 절삭으로 유효기간이 남지 않으면 발급을 중단한다. 서명 실패·서명 후 본인 조회 실패·commit 이전 예외는 새 해시와 발급 이력까지 rollback하고 만든 토큰을 폐기한다. commit 응답을 잃으면 rollback을 가정하지 않는다. 가입은 시도 대사, 회전은 재인증, 회수는 로컬 차단을 유지한다.

<a id="b05-history"></a>
## 4. 전환과 검증 조건

1. [초기 키/제약](../../../../BE/prisma/migrations/20260611000000_add_company_domain/migration.sql), [계정 국가·통화 기본값과 주석](../../../../BE/prisma/migrations/20260728010000_add_user_global_settings/migration.sql), [UTC 전환](../../../../BE/prisma/migrations/20260914020000_align_timestamp_columns_to_timestamptz/migration.sql), [계정 키 기본값](../../../../BE/prisma/migrations/20260915020000_use_db_generated_user_id_default/migration.sql), [분석 참조](../../../../BE/prisma/migrations/20260730090000_add_product_analytics/migration.sql)를 기준으로 후속 환경의 실제 타입·기본값·NULL·인덱스·FK·주석을 대조한다. 분석 이벤트의 세션·기기 SET NULL과 계정 CASCADE는 **도입 당시** 제약이다. [후속 제거 SQL](../../../../BE/prisma/migrations/20260910040000_remove_contact_product_deal_analytics_schema/migration.sql)이 ProductAnalyticsEvent를 제거했고 현 Prisma에도 없다. 미이행 환경만 별도 조사한다. 반면 [소속 도입 SQL](../../../../BE/prisma/migrations/20260913010000_add_workspace_team_foundation/migration.sql)과 현 WorkspaceMember.user는 계정 삭제 CASCADE다. 인증 FK의 RESTRICT와 소속·연결 업무의 연쇄 삭제 위험을 함께 점검하고 5-3/5-4와 Q-005 확인 전 물리 삭제하지 않는다.
2. 중복 주소/외부 주체·legacy 키, 세션/기기 소유자 불일치, 중복 활성 슬롯·세션, 해시 중복/누락·종료 잔존, 삭제·만료 시각 모순을 먼저 식별한다. 확인 없는 병합·재활성·일괄 삭제 금지다. 의심 자격은 인증에서 제외하고 소유 증명·재인증·보존 기준을 정한 뒤 보정한다. 신규 메일 자격을 User.email만으로 역생성하지 않는다.
3. 네 기존 표와 판 0 사건에는 [7-07 이행 계약](#b05-migration)을 적용한다. [동결·검산·복원](../../BE-TODO/DB-SCHEMA.md#b05-runbook)을 통과해야 다음 단계로 넘긴다. AuthEmailIdentity와 AuthRegistrationAttempt는 별도 7-17에서 키·참조·점유와 외부 주체 대사 후에만 쓴다. 이전 가입 완료·초기 소유권을 소급 생성하지 않는다.
4. 후속 구현에서 표의 의미를 각 모델/컬럼/enum 값과 관계에 한글로 쓰고 설계 ↔ Prisma `/// 기능 :` 설명 ↔ migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN` ↔ 실제 카탈로그를 대조한다. 특수 제약·인덱스의 업무 이유와 삭제 의도도 한글로 남긴다. 신규 유일키 경합·rollback·외부 완료 후 장애·회전 경합·FK 위반·UTC 경계·조회 계획과 쓰기 비용은 후속 실행 검증이다. 실제 DB 확인·변경은 하지 않았다.

<a id="challenge-storage"></a>
## 5. 5-3 소유 데이터 · 인증 대기와 삭제 의사 확인

[5-3](../../DETAILED_DESIGN_PLAN.md#unit-5-3) 작성안 · **draft** · [09~13 전송](../API-SPEC/AUTH_API.md#challenge-wire) · [SETTINGS-12](../API-SPEC/SETTINGS_API.md#api-settings-12). 1~4절의 소유권·값 사전·잠금 순서를 이어 쓴다. 아래는 모두 미적용 후보다. User의 상태·플랫폼 역할, UserOAuthAccount의 외부 연결, AuthRegistrationAttempt의 가입 의도/대사, AuthEmailIdentity의 로그인 귀속, AuthDevice·AuthSession의 세대와 회수는 앞 절 한 곳에서 관리한다. 확인 메일·복구·추가 인증이 계정·소속을 각각 만들지 않는다.

| 제안과 소유자 | 필요한 이유와 대안 |
| --- | --- |
| AuthChallenge · Auth | 대상·제한 문맥·교체와 단일 소비는 공통이다. 가입은 계정 전, 복구는 이메일 자격, 추가 인증은 1차 인증 후에만 가능하다. 목적별 참조·허용 명령을 분리한다. 단순 세션 행이나 가입 시도만으로 세 목적을 격리할 수 없다 |
| AuthChallengeOperation · Auth | 한 challenge의 여러 실패/발송/외부 결과와 challenge가 없는 10의 접수를 구별한다. 비동기 발송 시 이 행이 전달 대기 기록을 겸한다. 공급자 대사만으로 내부 commit·실패 횟수·취소 순서를 증명할 수 없다 |
| AccountDeletionConfirmation · Auth | 재인증된 요청 사실과 특정 세대 종료를 함께 증명한다. 자격/계정 변경이나 삭제 실행 큐로 쓰지 않는다. 설정은 소비 화면이다 |

**물리 규약** 아래 제목과 필드가 Prisma 모델/필드 및 PostgreSQL 테이블/컬럼의 대소문자까지 일치하는 후보명이다. 세 표에 `id` ID PK DB gen_random_uuid(), `createdAt` 시각 now()를 각각 포함한다. AuthChallenge와 AuthChallengeOperation에는 `updatedAt` 시각 @updatedAt(직접 갱신도 명시), `revision` Int / integer 기본 0(전이마다 +1, 음수·역행·넘침 금지)을 더한다. AccountDeletionConfirmation은 불변이다. 2절의 ID·문자·시각·?·기본값과 UTC 만료 경계를 적용한다. 명시한 enum은 같은 이름의 Prisma/PostgreSQL 열거형, 순번은 BigInt / bigint다. FK 기본안은 ON DELETE RESTRICT / ON UPDATE CASCADE이며 식별자 재귀속은 금지한다. HMAC 열은 분리된 용도·버전 키와 길이 구분 입력을 사용한 SHA-256 소문자 hex 64자리 CHECK, 일반 문자는 명시 예외 외 공백만 있는 값을 거절한다. deviceLabel은 02/03의 선택·빈 문자열 규칙을 유지한다. 한 번이라도 대조에 쓰인 키는 진행 중 이중 선점을 막는 판본 전환 전까지 유지한다.

<a id="auth-challenge"></a>
### AuthChallenge · 한 목적의 한 발급 세대

| 컬럼 | 타입·기본 | 한글 설명·값의 출처 |
| --- | --- | --- |
| purpose | ChallengePurpose | EMAIL_VERIFY 가입 주소 확인 / PASSWORD_RESET 이메일 비밀번호 복구 / SECOND_FACTOR 로그인 추가 확인. 서버가 진입점에서 고정 |
| registrationAttemptId | ID? FK → AuthRegistrationAttempt.id | EMAIL_VERIFY만 필수. EMAIL·미완료 시도의 소유 확인. 확정 뒤에도 원래 시도 참조 |
| emailIdentityId | ID? FK → AuthEmailIdentity.id | 복구·추가 확인에만 필수. 여기서 User를 찾는다. 표시 이메일·OAuth·Actor·소속을 대신 쓰지 않는다 |
| subjectHash | 문자 | 공급자 범위·검증 주체·정규화 주소의 결합 HMAC. 가입 시 주체 미제공이면 시도 id·authority·addressHash·고정 외부 작업의 결합을 쓰고 확인 시 해당 작업의 주체를 다시 입증 |
| scopeHash | 문자 | 목적과 대상별 직렬화 키. 가입은 시도, 복구는 자격, 추가 인증은 자격+슬롯. 기기 입력값이 달라도 같은 슬롯은 경합 |
| rootId | ID FK → 자기 id | 최초 행은 자기 id, 후속은 같은 계열 최초 id. 한 제한 브라우저 문맥/복구 작업의 범위 |
| previousId | ID? FK → 자기 id | 최초 NULL. 12 재요청의 직전 행. 새 03·10은 별도 root이며 이전 계열 조회권을 물려주지 않는다 |
| generation | Int / integer 1 | 계열 안의 발급 차수. 같은 root의 후속만 직전 +1 |
| contextHash | 문자? | 가입·추가 확인은 서버 난수 쿠키와 root·목적 결합 HMAC 필수. 복구는 NULL, 외부 증명을 매회 검증 |
| contextExpiresAt | 시각 | 서버가 정한 문맥 사용 상한. 재발급으로 연장하지 않으며 코드 만료와 별개 |
| providerBinding | 문자 | 서버가 선점한 발급 작업의 비밀 아닌 식별자. 공급자에게도 같은 발급·목적·대상을 결합시킨다. 코드·링크·자격 아님 |
| state | ChallengeState PREPARING | 아래 발급/점유/종결 상태. 메일 수신이나 로그인 성공 표시와 구분 |
| failedCount | Int / integer 0 | 이 세대에서 확정된 증명 불일치 횟수. 전송 장애·같은 명령 재수신 제외 |
| issuedAt | 시각? | 사용 가능한 증명 발급을 확인한 UTC 순간. 발송 전 또는 미발급 종결이면 NULL |
| expiresAt | 시각? | 발급 후 서버 사용 기한. 공급자 기한과 로컬 상한 중 이른 값. 발급 전 NULL, 기한 불명은 무기한 허가 금지 |
| endedAt | 시각? | 사용·취소·교체·회수·만료 종결을 기록한 시각. 종료 전 NULL. 만료의 효력은 expiresAt부터 |
| issueOrder | 순번? | 02/03에서 외부 검증 **전** 받은 AuthIssueOrderSeq 값. 복구는 NULL. 12 재발급도 원순번 유지 |
| deviceSlot / deviceIdHash | AuthDeviceSlot? / 문자? | 로그인 전환 시 슬롯과 5-2 방식의 기기 HMAC. AuthDevice.id와 다름. 복구에서는 둘 다 NULL |
| deviceLabel | 문자? | 발급에 필요한 원래 DeviceInput.deviceLabel(최대 120, 빈 값 허용). 미지정 또는 복구 시 NULL |
| signupName | 문자? | 가입 전용 trim 이름 1~100. inputHash에서는 복원 불가. 검증된 외부 주소로 원시도 HMAC을 재검사한다 |
| locale / timeZone | 문자? / 문자? | 가입·로그인용 서버 정규화 언어와 IANA 시간대. 사용자 날짜 표시용이며 만료 계산에 쓰지 않는다. 복구는 NULL |

- CHECK로 목적별 두 FK의 배타성, 가입만 이름 필수, 복구만 순번·기기·문맥 해시·언어·시간대 없음(라벨도 NULL), 나머지는 양의 순번·슬롯·해시·언어·시간대 필수, failedCount ≥ 0, 최초(rootId=id, generation=1, previousId NULL) 또는 후속(SECOND_FACTOR, rootId ≠ id, generation > 1, previousId 필수 및 자기참조 금지)를 검사한다. 기기 슬롯 교체 허용 플래그는 두 이메일 경로 모두 false다. 현재 04에는 추가 확인 발급 계약이 없어 소셜 자격만으로 이 FK를 채우지 않는다.
- UNIQUE(providerBinding), UNIQUE(rootId,generation), previousId가 존재할 때 부분 UNIQUE. 최초 id는 insert 전에 DB UUID를 확보해 자기참조한다. 같은 목적·scope·root·대상·문맥·기한·순번과 세대 연속은 잠금 아래 검사한다. 부모 1→0..N, 한 scope에 PREPARING/ACTIVE/LOCKED/PROCESSING 중 최대 1행인 부분 UNIQUE(scopeHash). 이전 행을 먼저 닫고 새 행을 같은 T에 넣는다. 서로 다른 root의 교체는 후속 ID를 연결해 노출하지 않는다. 자기 FK는 행의 id만 가리키며 root의 자기참조까지 허용한다. 후속 추가 시 직전 세대와 최초 행을 함께 확인해 분기·순환을 막는다. DB의 NULL 비교에 기대지 않고 각 분기 필수 열에 IS NOT NULL을 포함한다. 다른 행의 목적·최신 여부는 CHECK만으로 보장할 수 없어 모든 writer가 같은 잠금과 선행 조건을 사용한다.
- (registrationAttemptId,createdAt), (emailIdentityId,purpose,createdAt)는 귀속·철회와 반복 시도 확인, (state,expiresAt)와 (state,contextExpiresAt)는 만료 정리용이다. 시계 함수로 UNIQUE 조건을 만들지 않는다. 잠금 후 최신성을 다시 검사한다. **만료 후 재발급**도 현재 scope의 마지막 계열·마지막 세대만 허용한다. 더 새 root의 발급 뒤에는 과거 root를 되살리지 않는다. 최신 판별은 추가 인증의 최대 issueOrder와 해당 계열 최대 generation을 사용한다. 계열이 다르더라도 이전 코드가 통과하지 않게 새 03도 현재까지의 최대 issueOrder와 계정·슬롯·암호 차단선을 먼저 비교한다. 진행 계열과 이전 발급 이력은 문맥 유효기간보다 먼저 정리하지 않는다. (scopeHash,issueOrder,generation)로 최신 계열과 과거 순번을 비교한다. 차단에 필요한 최댓값은 지연 요청이 남아 있거나 더 오래된 계열이 남아 있는 동안 지우지 않는다.
- CHECK로 발급 시각 쌍은 함께 NULL 또는 createdAt ≤ issuedAt < expiresAt ≤ contextExpiresAt, contextExpiresAt > createdAt, 종결 상태만 endedAt ≥ createdAt 필수. ACTIVE/LOCKED/PROCESSING/USED/EXPIRED는 발급 쌍 필수, PREPARING은 둘 다 NULL이다. 효력은 늦은 정리와 무관하다. issuedAt은 로컬 사용권을 연 시각으로, 외부가 먼저 발급했어도 소급하지 않는다. 두 기한 중 이른 값이 이미 지났으면 활성화하지 않는다. 발급 쌍이 있으면 endedAt은 issuedAt 이상이다. 명령의 효력은 잠금 뒤와 조건부 쓰기 직전 DB의 현재 UTC 시각으로 판정한다. 트랜잭션 시작값 now()나 FE 시각으로 만료를 연장하지 않는다. 유효 구간은 시작 포함, 종료 제외다.

| ChallengeState | 허용 경로 및 금지 조건 |
| --- | --- |
| PREPARING 준비 | 발급 T가 사용권과 작업을 함께 생성한다. 아직 확인 불가. 동일 작업 발급 입증 뒤 시각 쌍을 채워 ACTIVE, 실패·기한/자격 종료 시 REVOKED. 처리 불명은 그대로 대사하며 새 발급·취소로 덮지 않는다 |
| ACTIVE 유효 | 확인권 선점 PROCESSING, 안전한 취소 CANCELLED, 허가된 추가 인증 교체 REPLACED, 기한 도달 EXPIRED, 자격 차단 REVOKED. 단순 조회는 무변경 |
| PROCESSING 확인권 점유 | 검증 실패가 확정되면 횟수를 한 번 반영하여 ACTIVE/LOCKED/EXPIRED, 성공 공동 확정은 USED. 효과 없음이 입증된 중단은 기한 내 ACTIVE로, 외부 효과 없는 만료는 EXPIRED로, 주체/순번 무효나 외부 소모 후 세션 발급권 종료는 REVOKED로. 외부 결과 불명은 점유 유지. 경쟁 취소·교체·정리로 풀지 않는다 |
| LOCKED 실패 한도 도달 | 추가 확인 불가, 허용된 재발급으로 REPLACED 또는 취소·만료·회수. 누적 제한은 새 id로 초기화하지 않는다 |
| USED 소비 완료 | PROCESSING에서 목적별 결과 T 성공. 11은 외부 변경 사실 및 차단선까지 포함한다. 재소모·세션 재생·취소 금지 |
| CANCELLED 명시 취소 | ACTIVE/LOCKED에서 목적별 권한이 있는 취소와 이력을 함께 확정한다. 발송·외부 계정의 소멸과 구별한다 |
| REPLACED 교체 | 12 또는 새 03으로 ACTIVE/LOCKED의 사용권을 닫는다. 그 T에서만 새 행을 연결한다. 전달 실패로 복구하지 않는다 |
| REVOKED 회수 | 준비 실패 또는 자격/순번 무효, 외부 소모 후 발급 포기. PROCESSING 중에는 외부 효과 대사 후 종결한다. 정지 해제 후에도 재활성화 금지 |
| EXPIRED 만료 | 발급 기한 경과. 확인권 미점유 또는 무효과 확인 후 기록한다. 12만 살아 있는 문맥·최신 세대·제한 통과 시 새 후속 생성 가능. 명시 포기는 원행을 유지하고 CANCEL·APPLIED를 같은 잠금에서 한 번 기록한다 |

모든 종결은 endedAt을 채우고 역전하지 않는다. EXPIRED의 포기 기록·후속 존재를 **모든 새 키에서도** 먼저 조회한다. 포기가 앞서면 재발급 불가, 교체가 앞서면 이전 id 취소로 후속이나 쿠키를 지우지 않는다. 두 경우 모두 원행 재개 금지다. 처리 중·미대사 상태는 코드 시한이 지나도 외부 효과부터 확인한다. 조회권의 시한은 별도로 적용한다.

<a id="auth-operation"></a>
### AuthChallengeOperation · 접수·전달·처리 결과의 보안 이력

| 컬럼 | 타입·기본 | 한글 설명·값의 출처 |
| --- | --- | --- |
| kind | ChallengeOperationKind | ISSUE_EMAIL·ISSUE_FACTOR 최초 발급, REQUEST_RESET 복구 접수/전달, VERIFY_EMAIL·CHANGE_PASSWORD·VERIFY_FACTOR 확인, RESEND_FACTOR 교체/전달, CANCEL 해당 목적 취소 |
| intentHash | 문자 UNIQUE | API와 난수 명령 키의 HMAC. 내부 최초 발급은 시도 id 또는 로그인 순번에서 분리 생성. 재수신 탐지 전용 |
| bindingHash | 문자 | 동작·목적·대상 id·세대·문맥 또는 복구 정규화 주소의 별도 HMAC. 비밀번호·proof·code·captcha 원문이나 비교값은 포함하지 않음 |
| challengeId | ID? FK → AuthChallenge.id | 확인·취소는 대상, 재요청은 이전 세대. 최초 발급과 10은 NULL |
| issuedChallengeId | ID? FK → AuthChallenge.id | 이 작업이 만든 발급 행. 10 비대상·처리 전 또는 발급 외 동작은 NULL |
| targetIdentityId | ID? FK → AuthEmailIdentity.id | 10 접수 당시 일치 자격이 있을 때만 내부 전달 후보. 조회되지 않은 주소에서 나중에 생성된 계정을 찾지 않는다 |
| orderNo | 순번 | AuthIssueOrderSeq에서 받은 처리 순서. 10 선후·취소/교체의 추적용. 02/03에서 넘어온 로그인 순번을 교체하지 않는다 |
| state | ChallengeOperationState RESERVED | 아래 내부 처리 상태. 외부 상태 전문이나 공개 응답과 다름 |
| leaseUntil | 시각? | 한 실행자가 결과를 반영할 수 있는 상한. 처리권과 증명 기한은 별개 |
| authority / providerRef | 문자? / 문자? | 외부 호출 시 신뢰 설정의 발급자, 회신한 비밀 아닌 작업 참조. 미호출·참조 미제공 시 해당 값 NULL. 호출 전부터 id로 대사 가능해야 함 |
| verifiedAt | 시각? | 공급자의 실제 자격 확인/변경을 입증한 UTC 순간. 외부 성공 입증 전이거나 단순 전달이면 NULL |
| outcome | ChallengeOutcome? | 종결 시 APPLIED 반영 / MISMATCH 증명 불일치 / DENIED 그 외 확정 거절 / SKIPPED 무효 대상·미실행 / SUPERSEDED 순서 충돌. 외부 원문 금지 |
| finishedAt | 시각? | 내부 결과 종결 시각. 처리·대사 중 NULL |

- CHECK로 orderNo > 0, kind별 입력/출력 FK와 10 전용 targetIdentityId, 호출 전후 authority, RUNNING과 leaseUntil 존재가 동치, DONE일 때만 outcome·finishedAt 모두 존재하고 나머지는 모두 NULL(생성 이상), verifiedAt은 검증/변경 동작만 허용한다. 발급 APPLIED는 issuedChallengeId 필수이고 그 열에 부분 UNIQUE를 둔다. 같은 발급을 두 작업이 소유할 수 없다. VERIFY_EMAIL·CHANGE_PASSWORD·VERIFY_FACTOR의 APPLIED에는 확인 시각이 필요하다. 순수 로컬 취소는 E 없이 끝난다.
- ISSUE_EMAIL·ISSUE_FACTOR는 발급 행과 같은 T에서 issuedChallengeId만, RESEND_FACTOR는 이전 challengeId와 다른 신규 issuedChallengeId를 함께, VERIFY_EMAIL·CHANGE_PASSWORD·VERIFY_FACTOR·CANCEL은 challengeId만 요구한다. REQUEST_RESET은 challengeId가 없고 실제 발급 시 targetIdentityId와 issuedChallengeId가 함께 있어야 한다. targetIdentityId만 있는 미전달 접수는 허용하고 issuedChallengeId만 있는 10은 거절한다. targetIdentityId는 나머지 kind에서 NULL이다. 발급·명령 목적과 FK의 실제 소유 일치는 application에서 잠근 뒤 확인한다. providerRef는 authority가 있어야 하며 외부 호출 시에는 authority가 필수다. verifiedAt은 공급자가 입증한 실제 효과 시각으로 고정하고 응답 수신 시각으로 대체하지 않는다. 만료 전 처리 증거가 불충분하면 성공으로 추정하지 않는다.
- (challengeId,createdAt)는 시도 이력, (targetIdentityId,orderNo)는 10 지연 건의 선후, (state,leaseUntil,createdAt)는 대기·대사, (authority,providerRef)는 결과 탐색용이다. 외부 참조가 중복이면 단일 주체/작업 확인 전 보류한다. 한 challenge에서 종결 전 확인·취소·재요청의 challengeId 부분 UNIQUE와 challenge 조건부 쓰기를 함께 쓴다. 접근을 입증한 뒤에만 같은 intentHash·같은 bindingHash의 결과를 조회한다. 다른 동작/대상은 충돌, 비밀만 바꾼 같은 키도 기존 실행을 반복하지 않는다. 10은 충돌도 외부에 구별하지 않는다. 새 키로 이미 종결된 동작을 요청해도 기존 상태가 우선한다. 종결된 명령 결과의 노출에는 조회 권한도 필요하다. 13은 개별 명령의 접수 여부를 증명하지 않는다. 신규 복구 발급 대기는 targetIdentityId가 있는 미종결 REQUEST_RESET에 한해 자격당 한 건으로 제한한다. 접수 시 같은 자격의 대기 건이 있으면 충돌 행을 추가하지 않고 새 키를 DONE·SKIPPED로 바로 기록한다. 기존 발급이 있는지와 접수 가능 여부는 아래 10의 선행 잠금으로 판정한다.
- 공통 갱신 조건은 id·기대 state·revision과 잠근 대상의 현재 귀속이다. 실행 회신은 선점 시 받은 revision과 유효한 lease도 일치해야 한다. 변경 0행이면 그 T를 취소한다. 처리권은 RUNNING을 벗어날 때 비운다. **작업의 DONE과 사용권의 USED를 따로 판정한다.**

| 작업 상태 | 진입·허용 전이·재처리 경계 |
| --- | --- |
| RESERVED | 접수 T가 입력 결합과 FK를 확정한다. 한 실행자만 RUNNING으로 바꾼 뒤 E에 진입한다. 로컬 취소·비대상·결합 발급이 이미 입증된 경우 직접 DONE 가능. 비밀 입력이 유실되고 아직 실행자가 없으면 조건부로 SKIPPED 종결과 점유 해제를 함께 한다. 단, 통합 발급의 인수 후에는 원작업 조회만 허용하며 RUNNING 전환으로 재발송하지 않는다. |
| RUNNING | 외부 호출 전 authority·기한·새 revision을 확정한다. 검증 성공은 PROVEN, 확정 거절은 DONE, 시간 초과·회신 불명·lease 만료는 UNKNOWN. 전송 직전 장애도 미전송으로 단정하지 않는다 |
| UNKNOWN | 원작업 조회만 허용한다. 성공 입증 시 PROVEN, 확정 거절 또는 향후에도 미실행임이 입증되면 DONE. 늦은 실행까지 배제하지 못하면 계속 차단한다. lease 만료를 새 실행 허가로 쓰지 않는다 |
| PROVEN | 검증된 결과를 저장한 뒤 내부 결과 T만 재개한다. 성공·확정 불가를 판정해 DONE. T 실패 시 유지한다. 공급자 호출이나 일회 증명 재사용 금지 |
| DONE | finishedAt과 outcome 불변. 발급 APPLIED는 사용권 활성화, 취소는 포기, 확인은 목적별 공동 확정만 뜻한다. 새 제출은 새 작업이며 기존 이력을 되돌리지 않는다 |

- 검증 3종만 challenge를 PROCESSING으로 만든다. MISMATCH는 이 세 종류의 확정 불일치에만 허용한다. verifiedAt은 이 세 종류의 PROVEN과 입증한 소비 결과에만 채운다. 결과가 늦어 발급하지 못한 경우에도 증거를 보존한다. RUNNING·UNKNOWN·PROVEN에는 authority 필수, RESERVED·DONE에는 외부 처리 여부에 맞춘다. 시각·결과의 필수/금지 조합은 CHECK로 강제한다. 지연 회신은 단독 쓰기 권한이 없다. 여러 대사자가 동일 증거를 읽어도 UNKNOWN의 같은 revision에서 한 T만 진행한다. 공급자가 사용을 인정했으나 실제 처리 시각을 입증할 수 없으면 verifiedAt을 추정하지 않는다. UNKNOWN과 관련 차단을 유지하고 보안 대사 항목으로 남긴다.
- 발송은 비밀 없는 대상 참조와 작업 id만으로 공급자가 새 증명을 발급·전달할 수 있을 때만 RESERVED를 비동기 처리한다. 02 자체가 메일 요청도 했다면 가입 시도 작업과 그 결과를 참조하고 별도 재발송하지 않는다. 코드·새 비밀번호가 필요한 동기 E는 재실행 큐에 넣지 않는다. 처리권 상실 뒤 늦은 회신은 대사 자료만 된다. 로그와 일반 idempotency cache는 이 이력을 대신하지 않는다. 확인/취소의 실패를 독립 발송 작업으로 만들지 않는다. 향후 서비스 분리에서는 증명 소비와 정상 세션의 동기 결정을 유지하고 전달·대사만 비동기 경계로 뺀다. 현재 단일 DB의 공동 확정을 다른 저장소에 그대로 적용할 수 있다고 가정하지 않는다.

**발급 인계와 장애 경계**

- challenge와 작업의 UUID를 먼저 배정한다. 02가 외부 가입과 발송을 한 번에 요청하면 E **전** 저장한 AuthRegistrationAttempt.id가 공급자 상관값이다. E 뒤 WAITING·발급 행·ISSUE_EMAIL을 한 T로 만든다. 주소 확인이 필요하다는 사실과 발급 사실은 별도로 입증한다. 발급까지 입증되면 같은 T에서 ACTIVE·DONE, 인수만 확인되면 PREPARING·RESERVED에서 원작업 **조회만** 진행한다. 가입 결과 자체가 불명이면 시도 UNKNOWN부터 대사한다. 접두어로 결합 경로를 구별하고 별도 발송하지 않는다. 별도 전달·원작업 조회를 포함해 최초 제한 쿠키 원문은 현재 요청에만 있다. 전달 대사 시점에 해당 응답을 보낼 수 없으면 기존 문맥을 인증에 쓰지 않고 [원문맥 유실 분기](../API-SPEC/AUTH_API.md#api-auth-02)를 따른다. 계정이나 메일을 다시 만들지 않는다.
- 분리 발급은 원작업과 다른 발급 id로 E 한 번만 허용한다. 10은 로컬 접수 후 별도 T에서 대상이 맞을 때만 사용권을 만들고 작업에 연결한다. 확인 E의 키는 각 확인 작업 id이고 발급 결합값은 불변이다. 공급자는 id·authority·목적·주체·발급 세대에 결합된 결과와 처리 시각, 중복 실행 방지 또는 미실행 확증을 제공해야 한다. 확인 작업 키를 발급 키로 재사용하지 않는다.
- 외부 호출 중단 뒤 **늦은 실행 자체**를 기한/폐기 또는 공급자 단일 처리로 차단할 수 없으면 UNKNOWN을 풀지 않는다. 증거를 얻지 못한 작업은 자동 재발송·변경·점유 해제 대상에서 제외하고 비밀 없는 대사 경보만 남긴다. 전달 대상이나 증명 생성에 보관하지 않은 원문이 필요하면 해당 비동기 경로는 불가하다. Q-004/027 전에는 동작을 보장하지 않는다.

**주체와 순번의 재검사**. 10은 대상 확정에 사용한 정규화 주소 HMAC을 bindingHash로 다시 비교한다. 이메일 자격 행의 신뢰 범위·주체·정규화 주소와 userId는 임의 재귀속 금지다. 발급 당시 subjectHash가 현재와 다르면 확인·변경·조회·발송을 중단한다. 로그인 이메일 변경이나 외부 계정 교체를 허용하려면 이전 자격 회수·차단선 이행부터 결정한다. 표시 이메일은 이 비교에 넣지 않는다.

| 원래 요청 | 최초 순번과 후속 재검사 |
| --- | --- |
| 가입 확인 | 원시도에 연결한 02 순번을 사용한다. 확인 시도에 User가 아직 없으므로 계정 차단선 대신 시도 상태·주소 점유·외부 귀속과 폐쇄 계정 충돌을 검사한다. 후속 요청이 원순번을 복원할 수 없으면 02의 새 본인 검증이 필요하다 |
| 복구 | challenge.issueOrder는 NULL이다. issuedChallengeId 부분 UNIQUE로 찾은 원 REQUEST_RESET.orderNo가 계정 authCutoffOrder와 자격 passwordFenceOrder를 모두 넘어야 한다. 10 전달 전·후, 11 선점과 결과, 13 읽기에서 검사한다. 변경 후 해당 11 자신의 새 암호 차단선으로 이미 확정된 used 조회를 막지는 않는다. 별도 조회 자격과 현재 계정 상태는 필수다 |
| 추가 인증 | 03 원순번이 계정·암호·해당 슬롯 차단선보다 커야 한다. 후속 12는 최신 03 계열이어야 하며 13도 같은 조건으로 사용 가능 여부를 판단한다. 12 자체가 로그인에 성공해 슬롯 순번과 같아진 경우는 used 사실만 조회 가능하다 |
| 정지·삭제·해제 | 활성 상태 재확인과 함께 차단선을 검사한다. 정지·삭제는 기존 자격을 즉시 차단하고 해제도 새 차단선을 기록한다. 해제 전 발급·접수한 요청은 사용할 수 없다. 변경 선점 뒤 차단된 경우 외부 효과는 반드시 대사하며 로그인·추가 발급은 금지한다 |

시한·순번·귀속을 잃은 이전 활성 행이 부분 UNIQUE를 차지하면 같은 잠금에서 종결한 뒤 새 행을 넣는다. 미대사 작업의 점유는 건너뛰지 않는다. 10의 취소 선후는 targetIdentityId에 대응하는 이전 발급 행과 해당 행의 CANCEL·APPLIED를 함께 조회한다. 지연된 10이 남아 있으면 취소 이력을 먼저 지우지 않는다.

<a id="deletion-confirmation"></a>
### AccountDeletionConfirmation · 본인 요청 한 건과 현재 세대 종료의 영수증

| 컬럼 | 타입·기본 | 한글 설명·값의 출처 |
| --- | --- | --- |
| userId | ID FK → User.id | 재인증한 서비스 계정. 소속·Actor·ADMIN 역할과 분리 |
| sessionId / loginVersion | ID / Int · integer | 회수 T에서 검증한 AuthSession.id 사본과 당시 로그인 세대(≥0). 같은 행의 다음 세대와 구별 |
| workspaceId / memberId | ID / ID | 확정 순간 Workspace와 WorkspaceMember 식별값 사본. 권한/삭제 대상 목록이 아니다 |
| intentHash | 문자 | 본인과 요청 키의 분리 HMAC. HTTP request ID와 다름 |
| reauthenticatedAt | 시각 | 공급자의 현재 비밀번호 검증을 신뢰할 수 있게 확인한 시각 |
| revokedAt | 시각 | 해당 세대의 서버 회수 시각. createdAt은 같은 결정 시각에 명시 입력 |

- User 1→0..N 이력이다. UNIQUE(userId,intentHash), UNIQUE(sessionId,loginVersion), (userId,createdAt)로 본인 의도 복구·한 세대 중복 차단·이전 기록 검사를 수행한다. AuthSession을 잠근 뒤 userId·sessionId·loginVersion·기기 귀속까지 일치한 회수 결과에서만 값을 복사한다. 영향 1행과 같은 T의 삽입을 필수로 하며 직접 삽입 경로를 허용하지 않는다. 세션 정리를 막는 복합 FK는 채택하지 않는다. 과거 소유 검증은 이 쓰기 경계에 의존하므로 세션 ID 재사용 금지·정리 전 고아 및 소유 불일치 검사와 회수 실패 rollback 검증이 필요하다. CHECK reauthenticatedAt ≤ revokedAt = createdAt. 유효시간은 서버가 다시 검사한다. 공간·소속은 5-4 공개 port로 같은 T에서 일치를 잠그고 확인하며 소속 회수로 사라질 수 있어 이력에는 삭제 전파 FK를 두지 않는다. 참조 보존과 개인정보 최소화는 Q-003/005 확정 전 이행 금지다. User FK는 계정이 남아 있는 동안의 보호 후보로, 물리 탈퇴 시 영수증과 User 참조의 파기·분리 순서를 Q-005에서 먼저 결정한다.
- 미기록 → 요청 확인 기록 한 번만 허용한다. 반환값 requested는 기록 존재를 뜻한다. 처리·탈퇴·철회·예약일 enum/열이 없다. 과거 [생성 SQL](../../../../BE/prisma/migrations/20260801030000_add_account_data_requests/migration.sql)의 AccountDeletionRequest는 실행 상태·예약 시각과 열린 건 부분 고유키를 전제했고 [제거 SQL](../../../../BE/prisma/migrations/20260910020000_remove_pivot_removed_feature_schema/migration.sql)에서 제거됐다. 현재 schema에 없고 이 계약에서 복원하지 않는다. 같은 사용자의 별도 신규 의도 허용 조건은 Q-005다. 결정 전 기존 기록이 있으면 새 기록·다른 세대 회수를 보류한다.

<a id="challenge-commit"></a>
## 6. 5-3 확정 순서와 장애 복구

### 저장 경계

Auth application은 [공통 순서](#commit)에 따라 주소·발급 주체와 scope의 transaction 잠금 키를 정렬해 선점 → 가입 시도 → challenge 및 작업(안정 id 순) → User 및 이메일 자격 → 필요한 공간·소속 → 기기 → 세션 → 확인 영수증 순으로 필요한 것만 잠근다. 10은 주소로 찾은 후보를 재검사한다. 03·05·06과 정지/삭제는 계정 잠금 뒤 앞선 잠금을 역순으로 얻지 않는다. 계정 차단선으로 즉시 막고 별도 정리 시 처음부터 같은 순서를 따른다. 재검사 중 다른 선행 키가 필요하면 T를 중단하고 순서대로 다시 획득한다. 동일 추상 transaction context로 Auth 자체 저장과 User·Workspace·설정 소유 port를 묶는다. 외부 공급자·메일 호출 E는 잠금을 풀고 수행한다. 5-2의 LOGIN/회수 조건은 같은 계정 잠금 아래 검사한다. 소속이나 세션만 바뀐 경우에도 이전 요청으로 업무 접근을 회복하지 않는다.

**공통 잠금과 제한**. 같은 주소의 가입 및 같은 이메일 자격·목적의 모든 슬롯이 공유하는 제한 키를 위 선행 잠금 집합에 넣는다. 장애 재시도에도 동일 순서를 쓴다. 잠금 밖에서 찾은 대상은 잠금 후 다시 비교한다. 뒤쪽 User 잠금에서 앞쪽 행을 다시 잠그는 대신 최신 확정 행을 새로 읽는다. 앞쪽 writer도 같은 User 잠금을 거쳐야 한다. 오래된 스냅샷만 보이면 T를 중단하고 재시도한다. 교착/직렬화 실패 시 외부 호출을 반복하지 않고 해당 로컬 T의 전제부터 검사한다.

- 누적 제한은 가입 주소(시도의 addressHash), 복구·추가 확인은 emailIdentityId와 목적별로 계산한다. 신규 root·슬롯과 재발급을 포함해 제한 구간의 MISMATCH와 미종결 확인 예약을 합산해 선점한다. 동시에 들어온 마지막 허용 시도는 하나만 점유한다. 이전 작업의 확정 불일치만 해당 세대 failedCount에 한 번 더하고, 입력 오류·접수 중복·전달 장애는 제외한다. 허용 한도를 넘으면 선점하지 않고 429, 세대 한도 도달 시 LOCKED, 기한이 먼저 끝났으면 EXPIRED다. 누적 제한 해제만으로 LOCKED가 ACTIVE가 되지 않는다.
- 기존 주소/자격 인덱스로 대상 행을 찾고 (challengeId,outcome,finishedAt)와 미종결 부분 인덱스로 판정한다. 누적 제한·외부 발송량과 보안 이력 보존 기간을 정하기 전 관련 작업을 정리하지 않는다. 유효 문맥 밖의 무효 입력은 인증 횟수와 별개의 공개 요청 제한으로 다룬다.

1. **선점 T**에서 목적·문맥·대상·최신 세대·상태·시각·실패 제한·revision을 검사한다. 처리권과 필요한 PROCESSING 변경을 함께 저장하고 영향 행이 정확히 하나일 때만 E를 허용한다. 11은 선점 전에 T 밖에서 복구 증명의 귀속·목적·권한을 비소모 검증하고, 소모 E에서 다시 확인한다. 09·12는 쿠키와 원문맥 검증 후에만 선점한다. 인증되지 않은 임의 ID로 점유하거나 실패 횟수를 올리지 않는다. 이 선점은 확인 3종에 해당한다. 09·11·12의 로컬 취소는 경쟁 확인 작업의 외부 결과가 대기 중이지 않을 때 권한 검사·종결과 이력 확정을 한 T에서 끝낸다. 11 취소의 비소모 증명 검사는 T 밖에서 수행하고 효과 시점의 귀속·기한·미사용 및 독점 변경 경로를 T에서 재검사한다.
2. **E와 증거 T**에서 id와 authority·providerBinding·대상 및 불변 작업 결과를 대조한다. 대사 가능한 성공만 PROVEN으로 기록한다. 거절은 횟수와 제한 상태·DONE을 같은 T에 기록한다. E 성공 뒤 증거 T 실패 시 lease 만료 후 UNKNOWN에서 같은 작업을 대사한다. 임의의 새 요청으로 이전 처리를 추정하지 않는다. 만료/취소 전에 공급자가 확정한 사실은 늦은 회신과 구분한다.
3. **결과 T**에서 상태·revision·증거·현재 권한을 다시 검사한다. 직접 검증 결과를 즉시 쓸 수 있으면 증거 T와 합칠 수 있다. 목적별 변경과 로컬 소비·보안 이력·DONE이 함께 성공해야 한다. rollback은 이 T만 대상으로 하며 외부 성공·이미 남은 증거를 취소하지 않는다. 세션 서명·필수 조회 실패 시에도 같다. 증거 T를 합쳤다가 rollback하면 기존 RUNNING부터 대사한다. commit 불명은 같은 키·귀속의 상태를 읽어 판별한다. 세션 비밀은 재생하지 않는다. 09·12의 E 완료와 T 사이에 기한이 지나면 자동 로그인하지 않는다. 기한 내 확인된 가입은 READY에 남겨 재인증으로만 이어가고 해당 challenge는 종료한다. 12는 증명 재사용 없이 로그인부터 다시 시작한다. [13 상태 조회](../API-SPEC/AUTH_API.md#api-auth-13)는 이러한 후속 처리를 실행하지 않는다.

- **로그인 권한과 대사 분리**. PROVEN 뒤 살아 있는 원요청이 사라지면 대사자가 세션을 대신 서명하지 않는다. 09는 외부 귀속이 확인된 시도 READY를 유지하고 기존 확인을 REVOKED·SUPERSEDED로 닫는다. 이후 02의 새 본인 검증과 원시도 결합을 거쳐 기존 시도만 완료한다. 12는 동일하게 닫고 03부터 다시 시작한다. 11은 이미 일어난 변경의 내부 반영을 끝낸다. 서로 다른 실행자가 결과를 확정하려 하면 같은 revision과 상태의 첫 T만 채택한다.
- **시각 경합**. 만료 전에 PROCESSING 진입만으로는 충분하지 않다. E의 실제 효과와 결과 T의 유효성을 구분한다. 만료 후 늦은 불일치는 한 번 집계하고 EXPIRED로 닫는다. 외부에서 기한 밖 변경이 실제로 발생했다면 정상 승인으로 표시하지 않고 변경 사실과 차단선을 보존하며 해당 연동을 중단해 대사한다. 09가 외부에서 기한 밖에 확인되면 사용권을 회수하고 시도 UNKNOWN에서 효과를 대사한다. 유효한 READY로 자동 승격하지 않는다. 12도 기한 밖 소모만으로 세션을 발급하지 않는다.

| 처리와 경합 | 먼저 확정된 상태에 따른 판정·복구 |
| --- | --- |
| 02 → 09 | 즉시 가입은 3절 그대로다. 확인 분기만 WAITING·제한 초안·발급 작업을 함께 기록한다. 준비 미완료 시 valid로 반환하지 않는다. 외부 가입 처리 전 순번과 입력을 잃었다면 가입 키로 새 자격을 만들지 않고 3절의 대사·재인증 경로를 따른다. 주소와 외부 작업의 신뢰 주체를 함께 입증해야 한다. 이름·주소는 02의 inputHash로, 언어·시간대·기기는 해당 발급 초안으로 각각 검증한다. 원시도에 대한 새 본인 인증은 기기와 환경을 다시 판단한다. 공급자가 검증된 주소를 다시 제공하지 못하고 원래 입력도 안전하게 재확인할 수 없으면 자동 완료를 중단한다. 검증 E 성공은 해당 시도 READY와 PROVEN을 먼저 남길 수 있다. 완료 T에서 주소·외부 주체·입력 결합 재검사 → User·AuthEmailIdentity.verifiedAt·초기 공간·Owner/Actor·기기·세션·COMPLETED·USED·DONE을 함께 확정한다. 공간/Owner/기기/서명 중 하나라도 실패하면 전체 완료 T rollback. 대사 후 유효한 원문맥과 본인 증거를 다시 갖추거나 새로 검증한 원래 가입 경로로만 재개한다. 만료된 증거로 자동 세션 발급 금지 |
| 09 취소·만료·외부 확인 | 취소 선점 또는 확인 기한 경과 시 로컬 자격 종료, 발급 준비 중이면 취소 대신 대사하고 발급 실패도 같은 주소 보류를 적용한다. 외부 효과 소멸 입증 전 시도 UNKNOWN과 주소 점유 유지. 소멸 확인 뒤에만 CANCELLED. 확인 선점 중 취소는 대기, 외부 확인이 먼저면 READY 대사, 완료 뒤 취소는 거절한다. 취소와 외부 성공이 엇갈리면 대사 전 계정/로그인 생성 금지. 이전 증명은 다른 시도에서 거절한다. 새로운 확인은 이전 점유 종료 뒤 02의 새 의도로만 시작한다. 동일 주소만으로 기존 점유를 교체하지 않는다 |
| 10 접수·반복 | 주소·scope·자격 등 공통 잠금 순서로 접수 순번과 그 순간의 검증된 활성 자격 후보를 고정한다. NULL은 이후 신규 계정으로 잡지 않는다. 접수 T에서 기존 유효·잠금·점유·미대사 또는 이미 대기한 대상은 즉시 SKIPPED다. 전달 지연 중 기존 기한이 지나도 그 요청을 되살리지 않는다. 전달 T에서도 주소·귀속·활성·기한·순번을 재검사한다. 같은 대상에 더 새 발급이 확정된 미전달 작업, passwordFenceOrder 또는 계정 차단선 이하, 이미 취소·확정한 복구보다 오래된 작업은 SUPERSEDED다. 대상 부재·전달 제한·기존 준비/확인/잠금/유효 건·미대사 건은 SKIPPED로 닫고 기존 링크와 기한을 유지한다. 공개 주소 입력만으로 이전 발급을 폐기하지 않는다. 확정 종결 또는 실제 만료 처리 후의 새 적격 접수만 PREPARING과 작업 연결을 함께 저장한다. 검증된 자격에서 읽은 주소로 전달 E 후 ACTIVE·DONE, 확정 실패는 REVOKED·DONE이다. 이전 링크는 되살리지 않는다 |
| 11과 03·05·12·삭제 재인증 | AuthEmailIdentity.passwordFenceOrder를 사용한다. 03·12·재인증은 E 전과 결과 T에서 모두 검사한다. CHANGE_PASSWORD 점유 중(UNKNOWN·PROVEN 포함)에는 자격 행 잠금 아래 미종결 변경을 확인해 같은 비밀번호 기반 신규 발급·재인증 확정을 보류한다. 03·12가 먼저 확정됐으면 11에서 기존 세션 정책을 적용한다. 외부 소모만 끝난 12가 밀리면 로그인 없이 종결한다. 03 및 삭제 재인증은 E 전 순번, 12는 원순번이 이 열보다 커야 한다. 공급자 변경 성공 후 T에서 새 순번으로 차단선을 올리고 증명 소비와 결과를 묶는다. 진행 중 거절·성공 조회는 같은 계정 잠금에서 다시 읽으며 잠금 전 snapshot에 의존하지 않는다. 자격별 변경 조회는 challenge의 emailIdentityId 인덱스와 작업의 challengeId 인덱스를 쓴다 |
| 11 외부 성공·취소·세션 | 공급자가 한 번만 유효한 변경을 증명하면 만료나 사후 정지에도 그 사실·차단선은 대사하고 추가 접근은 허용하지 않는다. 이때는 최신 권한을 잃었어도 변경 사실·차단선 기록까지 rollback하지 않는다. 기한 밖의 실제 변경은 소비를 기록하되 APPLIED 성공 대신 DENIED와 보안 경보로 구분한다. 불명 중 같은 변경 재전송 금지. 취소는 로컬 사용권 종료와 CANCEL 이력을 공동 저장하고 공급자가 이 검사를 우회할 수 없을 때만 허용한다. 취소는 자격 잠금 안에서 얻은 CANCEL.orderNo와 종결 이력을 남겨 그 이전 10의 지연 발급까지 차단한다. 취소 선점 시 비밀번호 무변경, 변경 선점 후에는 결과부터 조회한다. 05 및 기존 App 접근은 비밀번호 순번 자체로 일괄 회수하지 않는다. Q-004에서 회수 대상을 정하면 해당 세션 잠금·hash 제거·슬롯/계정 차단선을 같은 결과 T에 포함하고 불명 중 해당 접근 차단도 함께 결정한다. 먼저 회전했으면 그 최신 해시까지 회수, 회수가 먼저면 05 거절. 미결인 채 live 변경 개통 금지 |
| 03 → 12 | 현재 계정·자격·슬롯·최신 순번 확인 후 최초 발급한다. 아직 진행 중인 11이나 계정/슬롯/암호 차단선보다 이전인 순번이면 발급·재발급을 차단한다. 동일 scope에서 허용된 새 03은 이전 대기를 교체하고 새 root를 사용한다. 준비/미대사 발급 또는 기존 미종결 확인권이 있으면 경합을 거절한다. 재요청은 이전 세대 무효화와 새 행·전달 작업을 한 T에 저장한다. 전달 E 실패/불명은 10과 같은 대사 원칙을 쓰며, 확인·재요청을 허용하기 전 발급 작업이 종결돼야 한다. 한도는 세대별 실패와 별도로 같은 대상·목적의 시간 구간 내 이력을 합산한다. 새 세대에서는 failedCount가 0이지만 기존 누적 제한을 해제하지 않는다. 운영 수치·전달 방법은 미결이다. 성공은 소비와 **기존 계정 로그인 T**를 결합한다. 로그인 실패/만료·순번 역전 시 발급하지 않는다. 공급자 소모 뒤 로컬 발급 불가 시 대사로 해당 권한을 닫고 새 로그인을 요구한다 |
| 12와 06·정지·소속 변경 | 같은 슬롯 로그아웃/기기 회수·더 최신 로그인이나 계정 차단이 먼저면 3절 순번 검사로 이전 요청을 거절한다. 12가 먼저면 새 loginVersion을 과거 06으로 회수하지 않는다. 정지 뒤 다시 활성화하더라도 authCutoffOrder보다 앞선 03을 이어가지 않는다. 다른 슬롯까지 차단하지 않는다. 제한 상태만 있는 화면은 12 취소를 사용한다. 소속 회수 시 회사·공간 접근을 재평가하며 새 Owner를 만들지 않는다 |
| SETTINGS-12 confirm | App 세대 및 현재 문맥 확인 → 비밀번호 검증 E → 계정·자격·소속·슬롯·세대 재검사 → 영수증 생성과 06 방식의 해당 세대 회수·슬롯 차단선 갱신을 단일 T로 확정한다. 재인증은 로그인·세션 회전이 없는 검사여야 한다. 하나라도 실패하면 둘 다 rollback. 같은 세대 05가 먼저면 최신 해시까지 제거, 같은 슬롯의 재로그인 또는 해당 계정 정지·현재 세대 회수가 먼저면 이전 요청은 실패한다. 요청이 먼저면 그 전의 동일 슬롯 발급을 거절하며 이후 새 로그인·타 기기·계정 상태를 자동 변경하지 않는다. 외부 삭제/발송 outbox 없음 |
| SETTINGS-12 recover | 정상 본인의 현재 세대에서 별도 재인증 E 후 읽기 T로 자격·암호 차단선과 (userId,intentHash)를 확인한다. 소속·영수증·세션 모두 무변경이다. 원세대가 여전히 유효할 때의 미발견은 이전 요청 실패를 입증하지 않는다. 이미 회수됐으면 본인 재로그인 후 같은 읽기만 가능하다 |
| 13 | 읽기 전용. 동일한 일관 시점에 권한·현재/종결 상태·미종결 작업·기한을 투영한다. 공급자 검증은 비소모 조회에 한정한다. 정리·대사·발급·실패 횟수 변경을 GET에 넣지 않는다 |

**순번 판정 예**. 03의 원순번이 40이고 12 재발급 작업이 44여도 로그인 순번은 40이다. 그 사이 같은 슬롯 06·요청 확인 회수 또는 더 최신 로그인 42가 먼저 확정되면 12는 실패한다. 다른 슬롯의 42는 이 비교에 넣지 않는다. 11 성공의 자격 차단선 43은 양쪽 슬롯의 기존 암호 검증 40을 막는다. 11 진행 중에는 43보다 늦게 접수된 요청도 대사 전까지 새 자격으로 간주하지 않는다. 대사 뒤 새 검증에서만 새 순번을 얻는다. 10/CANCEL의 처리 순번은 링크 발급 선후에만 쓰며 05·loginVersion을 올리지 않는다. 인증 공급자가 변경 뒤에도 이전 암호 검증을 허용하거나 외부 직접 변경을 로컬 차단선에 반영할 수 없으면 해당 흐름은 Q-004/027 확정 전 차단한다.

**외부 완료와 보안 이력**. 공급자의 검증 성공이 늦게 확정돼도 API 재전송이 별도 발급권이 되지 않는다. 외부 결과와 로컬 반영 결과가 다르면 verifiedAt과 종결 outcome을 구분해 보존한다. 미대사 전달의 교체는 금지한다. 이미 종결한 이전 작업의 늦은 중복 회신은 새 발급을 덮지 않는다. 전달 준비 중 정지·순번 무효가 발생하면 외부 효과 확인 후 사용권은 REVOKED, 작업은 SUPERSEDED로 닫는다. 인증 실패 로그는 진단용이다. 계정·데이터 삭제 실행이나 사용자 행동 추적을 위한 별도 이벤트 저장소는 이 단위에 추가하지 않는다. 공급자의 코드 비교가 대상과 발급 세대를 검증하지 못하거나 이전 증명을 폐기할 수 없으면 12 재발급을 열지 않는다. 만료와 확인이 경합하면 잠금 대기 후 서버 시각뿐 아니라 E가 그 기한 전에 실제 처리됐는지도 대조한다. 늦은 소모가 일어난 경우 결과를 대사하고 접근을 허용하지 않는다.

### 보존·도입·검증

- 코드·암호·JWT·쿠키·proof·메일 링크·외부 오류 원문과 비밀 응답은 저장하지 않는다. 위 명칭·효력과 실제 공급자 책임을 분리한다. 발급 목적 결합, 확인 시각, 일회 사용, 중복 방지/대사 또는 비소모 확인이 불가능한 공급자는 해당 경로를 열지 않는다. 운영 TTL·잠금 횟수·발송 한도·재인증 기한은 Q-004/027이다.
- 자격·접근은 기한과 회수에 즉시 차단한다. 이력은 대사·재시도·키 중복 방지·감사 기간과 Q-005에 따른다. 미종결·외부 미대사·활성 참조를 TTL만으로 삭제하지 않는다. 종료 데이터 정리 시 작업→후속→최초 순으로 참조를 확인한다. 초안 개인정보를 더 짧게 보존해야 하면 분리·파기와 CHECK 전환을 먼저 정한다. 영수증 사본의 별도 보존 기간, 법적 보존과 계정 익명화·FK 대체를 확정하기 전 일괄 삭제 금지다.
- 현재 Prisma에는 세 신규 모델이 없다. 기존 4개와 5-2의 후보 2개·순번을 먼저 대조하고 session 소유 불일치/고아·legacy 0 세대를 검사한다. 기존 자격에 진행 중인 외부 변경을 대사한 뒤에만 0 초기화한다. 키·열·인덱스와 제한 문맥 처리를 함께 읽을 버전을 준비하고 FK·부분 고유키·CHECK 검증 후 쓰기를 연다. 목 challenge·과거 삭제 큐를 이관하지 않는다. 중단 시 신규 접수부터 닫고 미결 대사와 차단선·기존 세션 차단을 유지한다. 구버전이 차단선을 무시하면 복귀 금지다. 배포 순서는 선행 키·순번 → 자기참조 challenge → 작업·영수증과 쓰기 권한 제한 → 기존 데이터/읽기 호환·장애 복구 확인 → 경로별 활성화다. 5-3은 미적용 후보여서 과거 제안 FK를 실제로 제거하는 migration은 없다.
- [DB 공통 기준](COMMON.md)과 4절에 따라 각 표의 한글 목적·단위·NULL·기본값·참조·상태별 의미와 제약·보존·인덱스 이유를 설계 ↔ Prisma 한글 주석 ↔ migration `COMMENT ON TABLE/COLUMN` ↔ 실제 카탈로그에서 대조한다. 실제 도입 시 enum/부분 인덱스·복합 FK·정리 순서·격리 수준·경합·UTC 경계·조회 비용과 rollback을 검증한다. 이 문서는 실행 결과가 아니다.

<a id="identity-final"></a>
### 7. 초기 계약 재대조 · 순번·처리권·변경 집합

- AuthRegistrationAttempt의 issueOrder는 02와 가입용 04에서 원 검증 전 얻은 순번을 최초 예약과 함께 보존한다. 외부 검증이 먼저 필요한 소셜은 해당 요청의 검증 전 값을 쓴다. 02 통합 발송 후 결과 T 유실에도 원시도 → ISSUE_EMAIL → 가입 challenge.issueOrder가 일치해야 한다. 재전송의 새 요청 순번으로 과거 외부 결과를 승격하지 않는다. 외부 발급 시각과 로컬 issuedAt을 구별하고 공급자 잔여 수명만 허용한다. 원 기기·초안·제한 문맥이 없으면 대사로 세션을 발급할 수 없다. READY 이후 원시도와 같은 신규 본인 검증으로만 발급을 다시 판단하고 새 검증 순번은 해당 로그인에만 쓴다. 최초 순번을 수정하지 않는다. 도입 전 진행 건의 순번을 복원할 근거가 없으면 추정 backfill 없이 실행 격리·대사 후 재인증한다.
- AuthRegistrationAttempt·AuthChallengeOperation·AuthInvitationAttempt 및 WorkspaceInvitation 전달 모두 실행 허가 T의 영향 1행 **및 commit 성공** 후에만 E를 호출한다. commit 불명은 미허가로 단정하지 않는다. 원 식별자·작업·revision을 새 연결로 확인하고 본 실행자가 아직 호출하지 않았음과 유효한 단독 처리권을 모두 입증할 때만 진행한다. 다른 실행자·호출 여부 불명·기한 경과면 실행하지 않고 원작업 대사로 보낸다. 처리권 만료 자체는 미호출 증거가 아니다. 외부 성공 뒤 로컬 실패는 새 외부 요청 없이 증거로 내부 반영만 복구한다. 원작업 조회·중복 방지·신뢰 가능한 주체와 시각 확인이 없으면 해당 연동을 차단한다.
- [제한 함수와 복원](COMMON.md#identity-commit)을 적용한다. 각 행의 PK·귀속·판본·결과 상태와 다음 변경 집합, 해당 필수 보안 사건을 양방향 대조한다. 새 가입은 한 시도에 User·해당 자격·표시 초기값·초기 W·Owner M·사람 Actor·INITIAL_OWNER 각 하나와 도입한 초기 원본 전부, 기기·세션 전이까지 일치한다. 09 확인이면 동일 시도 연결·소모와 작업 성공까지 포함한다. 04 기존 로그인과 TEAM-04 수락의 초기 공간 생성 수는 0이다. 같은 주소의 두 경로가 경합하면 주소·주체 잠금 뒤 양쪽 시도와 기존 귀속을 다시 검사한다.
- 03·04·12의 정상 발급은 허용 슬롯 하나의 이전 세션/기기 종료 집합과 새 활성 세대 하나를 확인한다. 05는 같은 소유·기기·활성 세대의 이전 해시 하나만 소비한다. 06은 대상 세대만 회수한다. 세션 사실은 (sessionId,eventRevision)으로 식별하고 이전 판과의 차이로 세대 전이를 검사한다. 개별 명령/작업 식별·판정은 그 근거가 있는 원시도·확인·회수 이력에서 대조한다. 로그인 순번은 재발행 가능한 결과 키가 아니다. refresh 원문·JWT·일회 자격은 복구 대상으로 저장하지 않는다. 세션·기기 전이의 필수 사건은 기존 업무 행에 남지 않는 교체 전 사실까지 아래 세션 사건으로 같은 T에 기록한다. 실제 분리 권한·보존을 확정하지 못하면 Q-004·005 전환을 보류한다.
- challenge 최초 발급은 발급 행과 생성 작업, 재발급은 이전 세대 종료 근거와 유일 후속·작업을 맞춘다. 11은 동일 자격의 소비와 암호 차단선·작업 결과, 12는 발급과 소비, SETTINGS-12 confirm은 원세대 회수·슬롯 차단과 영수증이 각각 전부이거나 0이다. 외부 변경 입증 후 DENIED도 변경 사실과 차단선은 기록한다. 작업만 DONE, 연속 횟수 일부 누락, 세션만 발급, 회수만 저장한 상태는 실패다. 이력·기기 정리로 최대 순번·실패 누적·대사·회수 증거를 잃는 동안 파기를 금지한다. 복원 후에는 시퀀스뿐 아니라 계정·암호·슬롯 차단선도 대조한다.

<a id="session-event"></a>
### AuthSessionEvent · 전이 사실과 공동 확정

AuthSession의 같은 행을 재사용하면 이전 회전·세대를 덮어쓴다. 현재 상태와 마지막 시각만으로는 특정 세대 종료와 이후 재로그인을 구별해 복구하기 어렵다. 로그는 유실될 수 있고 전체 자격 snapshot은 유출 위험이 크다. D01에서 다음 최소 사실만 별도 보존한다. 일반 명령 원장이나 재실행 자격이 아니다.

| 물리 열 | Prisma / PostgreSQL | 필수 값과 출처 |
| --- | --- | --- |
| sessionId | String @db.Uuid / uuid | 변경된 AuthSession.id FK, 삭제·키 변경 RESTRICT. 원 세션의 User·기기 귀속은 변경 금지 |
| eventRevision | BigInt / bigint | 같은 T의 결과 사건 순번, 0 이상 |
| loginVersion | Int / integer | 결과 로그인 세대, 0 이상. 신규 발급은 1 이상 |
| kind | AuthSessionEventKind / 동명 enum | ISSUE 신규 발급, LOGIN 같은 행 재로그인, ROTATE 해시 회전, REVOKE 회수, EXPIRE 만료 정리, BASELINE 이행 기준 |
| resultStatus | AuthSessionStatus / 동명 enum | 같은 판의 결과 상태. ISSUE·LOGIN·ROTATE는 ACTIVE, REVOKE는 REVOKED, EXPIRE는 EXPIRED로 CHECK. BASELINE은 보정한 원행 상태를 그대로 대조 |
| occurredAt | DateTime @db.Timestamptz(3) / timestamptz(3) | 전이 결정 시 DB UTC 시각. BASELINE은 이행 시각 |

- 모델명과 테이블명 동일, 전부 NOT NULL·기본 없음. PK(sessionId,eventRevision) 한 개로 순서·최신 조회를 지원한다. 사건마다 1행·PK 1건의 추가 쓰기다. 세션 전체와 이력을 함께 정리할 때만 부모별 순서로 파기한다. 별도 전체 시간 검색·해시·주소·기기 원문·키·응답 본문은 없다.
- CHECK 판 0 iff ISSUE 또는 BASELINE, ISSUE는 세대 1, BASELINE은 세대 0. 기존 세션은 검증 후 동일 소유·상태의 기준점을 딱 한 번 기록한다. 과거 회전을 소급 생성하지 않는다. 원행 잠금 후 사건 순번 기대값으로 1행 갱신, 같은 결과 한 행을 append한다. LOGIN만 세대 +1, ROTATE는 같은 세대의 새 해시, REVOKE·EXPIRE는 해당 종료 상태와 해시 NULL, 종료 후 후속 0이다. 회수 사유별 증거는 해당 원명령·기기 종료·계정 차단선·삭제 확인의 전이와 대조한다. BASELINE은 이행 전용이고 실행 role에서 금지한다. 세대/순번 최대에서 증가 불가 시 재사용·추가 발급을 막고 해당 자격을 격리해 폭 확장 전 접근을 차단한다. 이전 판의 resultStatus가 ACTIVE일 때만 다음 사건이 가능하다. 이행 당시 종료된 세션도 같은 조건으로 봉쇄된다.
- 세션과 사건 양쪽의 지연 검사는 최신 상태·세대·판 일치, 직전 사건 연결을 검사한다. 한 T에서 같은 세션을 두 번 전이하지 않는다. 쓰기 함수는 OLD→NEW와 실제 변경 ID를 대조하고 관계 없는 사건 삽입·UPDATE·부분 삭제를 거절한다. 초기·복원 점검은 기준점부터 전 판 공백·종료 후 사건까지 확인한다. 끝을 함께 잃으면 별도 복구 증거가 필요하다. Q-005에서 계정·기기·세션·사건과 영수증의 별도 보존 의무, 정리 순서와 백업 파기를 결정하기 전 임의 삭제 금지. 운영 전 Prisma 한글 설명·실제 표/열 COMMENT와 SQL 이행·부하를 검증한다.

**쓰기·장애 검산.** BASELINE 도입 전부터 종료된 세션은 기준 사건 하나 뒤에 추가 전이가 없다. 같은 활성 행의 신규 ISSUE(세대 1, 판 0) → 동시 05 두 건 중 이전 해시 일치 1건 ROTATE(1,1) → 같은 기기 재로그인 LOGIN(2,2) → 옛 06 거절(2,2) → 현행 SETTINGS-12 REVOKE(2,3)다. 새 세션 행은 별도 id와 판 0부터다. 갱신 때 사건 판을 JWT·실행 지문에 섞지 않는다. 기존 0세대 BASELINE의 05만으로 세대 1을 발급하지 않는다. 시계가 같거나 밀리더라도 순서는 판으로 판단한다.

- 서명은 제한 함수가 반환한 미확정 결과로 같은 T 안에서 로컬로 수행한다. 서명·필수 이력·지연 검사 실패면 전부 rollback, commit 확인 전 응답·쿠키 공개 금지다. 서명을 외부 왕복에 의존하는 구성은 이 경계를 그대로 개통할 수 없다. 발급·회전과 정리·회수는 모두 같은 제한 전이를 통과해야 한다. 발급문·쿠키는 사건에 저장하지 않는다.
- nullable 열은 양쪽 분기에서 IS NULL/IS NOT NULL을 명시한다. 예컨대 발급 쌍은 둘 다 NULL 또는 둘 다 NOT NULL이고 시각 부등식 충족이다. PREPARING 등 상태별 추가 조건도 만족해야 한다. 주소·기기별 활성 부분 UNIQUE와 별도로 실제 FK는 전체 PK/UNIQUE만 참조한다. BIGINT 비교는 서버 정수로 하고 API에 순번을 노출하지 않는다. 생성 기본 now()는 감사 시각이고 기한은 대기 후 실제 시각으로 판정한다. 최대 판에서 회수할 수 없는 상태에 도달하기 전 충분한 여유로 확장한다. 불가 시 자격 사용부터 닫는다.

<a id="account-initial-values"></a>
### 최초 계정의 기본 국가·통화 · 6단계 S65-01

`User.countryCode/defaultCurrencyCode`의 KR/KRW는 현행 열 기본값이고 교환 코드의 US/USD는 기존 구현이다. 일반 가입(02 즉시·09 확인·04 signup)과 초대 수락(TEAM-04 new)에서 **새 User를 실제로 만드는 T**만 같은 승인표로 두 값을 명시한다. [Q-002](../../OPEN_QUESTIONS.md#stage6-decisions)의 허용 쌍·미상 처리와 Q-004의 신뢰 경로가 없으면 그 신규 발급을 외부 계정 생성 전부터 열지 않는다. 이미 시작한 시도는 원 외부 결과를 대사한다. 완료 시 유효한 기준을 적용할 수 없으면 새 계정·공간·세션을 임의 기본값으로 채우지 않고 원 시도에 묶어 중지한다. 기준 확인과 저장은 같은 배포판에서 수행하고 전환 때 이전 실행을 배출한다. 미확정 입력을 접속 국가로 미리 예약하지 않는다. 가입 당시 신뢰 관찰을 남기는 nullable signupCountryCode는 미상일 때 NULL이다. 승인표가 정한 계정 기본 국가를 관찰값으로 역기입하지 않는다.

기존 로그인·수락·정상 회전·완료 재생은 해당 쌍을 갱신하지 않는다. 신규 초대는 기존 W에 참여한다. 일반 신규 W의 [두 청구 원본](INVOICE_SETTINGS.md#initialization), 도입한 고객 사전과 작업 순번은 별도 초기화 책임이다. 회사 최초 저장·포털·비용 사전과 독립이며 거래 통화·사용권·언어를 추론하지 않는다. 이행에서 과거 값이 승인표와 다르면 출처 대조 전 일괄 치환을 금지한다.

<a id="b05-migration"></a>
## 7-07 · 기존 자격의 이행 경계 · 합성 자료에 한정해 합의

2026-12-30 KST 사용자가 [7-B05 최종 검토 요청](../../EXECUTION_PLAN.md#stage7-b05-confirmation)에서 승인한 대상은 이 절의 내부 구조와 [빈 격리 PostgreSQL 수용 기준](../../BE-TODO/DB-SCHEMA.md#b05-vectors)이다. 2~4절에서 참조한 열·불변식은 이 범위 안에서만 적용한다. 제품 적용안과 AUTH API는 draft로 유지한다. [직접 선행과 실행 조건](../GOAL-WORK-ORDER.md#b05-contract)에 따른 [격리 실행 기록](../../EXECUTION_PLAN.md#stage7-b05-implementation)과 [별도 검토 결과](../../EXECUTION_PLAN.md#stage7-b05-review)를 참조한다.

[현행 4표와 소비자](../../EXISTING_BACKEND.md#b05-source) → [적용 순서와 합성 판정표](../../BE-TODO/DB-SCHEMA.md#b05-runbook) → [정책·근거](../../OPEN_QUESTIONS.md#b05-decisions). 이 절은 4절과 [사건 정의](#session-event)를 함께 적용하는 내부 이행 기준이다. 인증 허용·제품 역할 부여·세션 종료 승인을 포함하지 않는다.

### 소유 구조와 이행 순서

기존 열은 2절의 이름·타입·단위를 보존한다. 이행 전 53열에 4열을 추가하고 사건 6열을 분리한다. 기존 4표의 참조 키는 아래의 세션→기기 교체 외에는 유지하고 소유 ID 갱신은 쓰기 권한과 OLD→NEW 검사로 막는다. 기존 ON UPDATE CASCADE를 소유권 이전 수단으로 쓰지 않는다. 신규 PK를 기존 계정에 재발급하지 않는다. 이행 시 원본 ID·귀속·기존 업무 시각을 보존한다. 판 보강 T의 updatedAt은 직접 갱신하며 재대조만 한 행은 그대로 둔다. 확장기의 NULL은 **미판정**이고 0은 **대조를 마친 시작점**이다. 구 쓰기를 멈추기 전 일괄 0 기본값이나 인증용 COALESCE로 둘을 합치지 않는다.

| 소유자·물리 대상 | 확장 → 대조 후 최종 형태 | 검사·읽기 비용 |
| --- | --- | --- |
| User · User 20→21열 | authCutoffOrder bigint, 최종 필수·신규 기본 0. 음수·감소 금지. 최초 이행에서 이전 시도 유입을 닫고 대사한 뒤만 0 허용. DELETED iff deletedAt 존재, SUSPENDED·DELETED는 발급 불가 | PK로 잠금. 정지·해제·삭제 때마다 이전 값보다 큰 차단선과 적용 대상 세션 전부를 검사한다. 계정 설정·플랫폼 권한·소속을 덮어쓰지 않는다 |
| Auth · UserOAuthAccount 10→10열 | userId와 PK 불변. 기존 provider·providerUserId 비부분 UNIQUE와 userId 색인 유지. 빈 값·공백뿐인 주체 거절. 공급자 해시 칸을 App 해시로 전용하지 않는다. 07에서는 provider·주체를 포함한 원행 전체를 대조만 한다. 의미가 불명확하면 연결 동결 | 사용자당 여러 연결 허용. 단일 namespace가 증명되지 않으면 해당 provider의 실사용 중단. 다중 namespace가 필요하면 issuer·tenant를 포함한 키와 소비 이행을 별도 합의한다. 새 전역 이메일 UNIQUE 없음 |
| Auth · AuthDevice 11→12열 | lastAuthOrder bigint, 최종 필수·신규 기본 0. 실제 로그인에는 양수 명시. 2절 상태·시각 CHECK, deviceIdHash는 소문자 hex 64자. userId·slot(deviceSlot)·해시·PK 불변, 종료 후 활성 복귀 금지. 먼저 전체 UNIQUE(userId,id) 확보 | 기존 색인 유지. 종료 이력 포함 슬롯 최댓값은 (userId,deviceSlot,lastAuthOrder DESC) 후보로 비교한다. 기존 상태 색인과 실행 계획·갱신 비용을 비교해 불필요하면 추가하지 않는다 |
| Auth · AuthSession 12→14열 | loginVersion integer·eventRevision bigint, 최종 필수·비음수. 세대 기본값 없음, 사건 판 최종 기본 0. 이행은 둘 다 명시한다. userId·authDeviceId 모두 필수, 복합 FK (userId,authDeviceId) → AuthDevice(userId,id)는 삭제·갱신 RESTRICT, 검증 뒤 단독 기기 FK 대체. User FK 유지. PK·두 귀속·생성시각 불변 | 2절 상태·기한·해시 CHECK, 비NULL refreshTokenHash 부분 UNIQUE로 현재 해시 1건. 활성 세션은 활성 기기와 미삭제 활성 계정 필요. 만료된 ACTIVE는 즉시 사용 불가. 단일 활성 분기에서는 만료 정리 전 중복 활성 삽입 불가 |
| Auth · AuthSessionEvent 신규 6열 | [사건 열·enum·전이](#session-event) 전부 적용. PK(sessionId,eventRevision), AuthSession FK는 ON DELETE·ON UPDATE 모두 RESTRICT, 세션→사건 순서로 기록. BASELINE은 세대 0·판 0, ISSUE는 1·0. LOGIN·ROTATE 결과 ACTIVE, REVOKE·EXPIRE는 마지막 사건 | 사건 PK 역순 조회와 전 구간 검산. session에 역방향 필수 FK를 더하지 않는다. 최초 한 쌍과 후속 판은 양쪽 지연 검사로 확인한다. 중복 TransitionEvidence·일반 원장·검색용 이력 사본 없음 |
| Auth · AuthIssueOrderSeq | bigint 양수, NO CYCLE·CACHE 1. [서버 접수 순서](#commit) 전용이다. 외부 키·발급 시각·로그인 세대·사건 판과 독립 | 최초 빈 범위는 1. 재개 시 [복원 상한](../../BE-TODO/DB-SCHEMA.md#b05-recovery)보다 크게만 진행한다. 공백 허용, 이전 순번 재사용 금지 |

- **조건부 물리 제약**. 현재 세 슬롯과 슬롯당 활성 기기 하나·기기당 활성 세션 하나를 가정한 합성 분기에서만 ACTIVE 부분 UNIQUE 두 개를 검증한다. Q-004 선택 전 제품 제약 적용은 보류한다. 부분 키는 FK 대상이 아니다. 원본의 기존 중복을 최신순으로 잘라 맞추지 않는다. 시각은 timestamptz(3), 기한은 DB 실제 시각과 밀리초로 비교한다. CHECK는 nullable 열의 양쪽 분기를 명시해 전체가 IS TRUE일 때만 통과한다. 필수 복합 FK는 양 열의 NOT NULL까지 검사한다. MATCH SIMPLE은 한 열 NULL을 막지 못한다.
- **이행 중**. 네 열은 우선 nullable·기본 없음으로 추가한다. User와 기기를 대조한 다음 세션의 두 열은 동시에 채운다. 전환 전에는 둘 다 NULL 또는 둘 다 유효, 최종에는 모든 보류 행을 해소하고 NOT NULL·부모·상태 제약을 검증한다. 신규 열·사건·enum 의미와 기존 관계의 변경 의도는 한글 Prisma 설명과 SQL의 실제 표·열 COMMENT, ORM 밖의 시퀀스·CHECK·부분 키·지연 검사·권한은 이행 원문과 카탈로그 양쪽으로 대조한다. 기존 DB 기본값과 Prisma의 uuid()·@updatedAt을 구분하고 직접 쓰기는 필요한 값을 명시한다. 기술 열 보강만으로 로그인·사용 시각을 다시 쓰지 않는다.
- **독립성**. 07에서 세션 전이의 물리 불변식과 이행 전용 경계까지 준비한다. 실제 계정 상태 변경, 발급·서명·회수·쿠키·인증 API 및 그 실행자 개방은 후속이다. 합성 전이·권한·손상 주입·원본 명세는 시험 전용이다. 구 연결의 중개자와 외부 제공자 대응표를 영구적으로 복제하지 않는다.

확장기의 세션 두 열은 둘 다 NULL이거나 **둘 다 NOT NULL이면서 각각 0 이상**이어야 한다. 한쪽만 NULL인 경우를 0 이상 비교의 UNKNOWN에 맡기지 않는다. 세션→기기 FK와 사건→세션 FK는 부모를 먼저 쓰고 즉시 검사한다. 사건과 원행의 역방향 대응·연속성은 [동결 후 설치할 지연 검사](../../BE-TODO/DB-SCHEMA.md#b05-validation)가 맡는다. 기존 User 참조 3개의 갱신 CASCADE는 유지하되 PK 변경 자체를 금지한다. 소속·Actor의 연쇄 삭제가 시작되는 계정 삭제도 07에 없다.

### 귀속을 먼저 판정한다

1. 환경·신뢰한 issuer·tenant(해당 없음을 확인한 경우도 명시)·provider·불변 subject의 범위와 근거 버전을 고정한다. 중개자 sub, 제공자 subject, User.id를 각각 별도 열 의미로 비교한다. ID의 대소문자·원문 구분을 유지한다. 검증된 디렉터리나 공급자 대사 없이 표시명·사용자 metadata·대표 외부 ID·클라이언트 기기값으로 채우지 않는다.
2. 현재 키와 과거 authUserId 양쪽에서 원 연결 전체를 조사한다. 한 주체가 한 User로 증명돼도 같은 의미의 두 행이 있으면 중복 이력 처리 전 키 변경 보류. 원본과 독립 증명은 연결 PK뿐 아니라 provider와 저장 키 쌍도 양쪽에서 대조한다. 다른 연결 ID로 같은 저장 키의 소유를 주장하면 두 소유자를 함께 보류한다. 양쪽 소유자가 다르거나 키 재사용·미상 발급자·한 키의 복수 해석이면 관련 연결과 파생 자격을 함께 격리한다. 충돌하는 쪽만 빼고 남은 행을 자동 채택하지 않는다. 정지·삭제 행도 충돌 검사에 포함한다. 증명·승인·변경 전후 일대일 대사가 없으면 재귀속·삭제·신규 가입 우회를 허용하지 않는다.
3. 현행 trim·소문자 메일은 충돌 후보 탐색용이다. 변경·대소문자 차이·재사용·NULL·검증 신호 부재가 있어도 사용자·표시 프로필·공급자 메일을 자동 동기화하지 않는다. 다른 주체의 같은 주소는 두 소유자의 원행을 유지하고 주소 기반 연결을 보류한다. 독립 귀속이 따로 증명되면 그 귀속 판정과 주소 사용 승인을 구분한다. 관리자 목록 일치·기존 ADMIN 행만으로 신규 승격·운영 권한을 승인하지 않는다.
4. 기기 비교는 계정과 슬롯 안의 동일 키 버전으로만 한다. 같은 기기 해시의 두 계정이나 다른 슬롯은 합치지 않는다. 해시 키 유실·교체 미대사면 동일 기기 인정 중지. 사용자·기기·세션의 어느 한쪽이 누락·불일치할 때 잘못된 부모로 옮기지 않는다. 한 사용자의 다른 정상 기기까지 종료하는 정책을 추정하지 않는다.
5. [소속·사람](WORKSPACE_TEAM.md#migration)의 현재 사용자는 같은 W의 JOINED M.userId와 일치하고 그 M·W의 WORKSPACE_MEMBER Actor가 정확히 한 명이어야 한다. 초대 대기·철회·제거·과거 기여·팀 그룹은 근거가 아니다. 재가입은 새 M·Actor와 현재 W.accessRevision·M.revision으로 판단한다. 구 ADMIN·MEMBER를 Owner·Partner·Collaborator로 추정하지 않는다. 전체·선택·DIRECT는 현재 프로젝트의 실제 참여·회수까지 10~11에서 판정한다. 07은 W·M·Actor·참여·초기 설정을 생성하거나 판을 올리지 않는다. 업무 권한 미확인은 해당 업무 진입을 막는다. 원 결과를 읽을 현재 권리와 옛 명령을 실행할 권리도 별도다.

### 판 0, 사용 금지, 실제 전이를 분리한다

- 동결한 원본과 결과를 대응시킬 수 있을 때만 세션별 판 0을 기록한다. BASELINE은 **이행 시각의 관찰**이다. 과거 ISSUE·LOGIN·ROTATE·REVOKE나 발급 순서를 생성하지 않는다. 종료된 원행은 검증된 종료 상태 그대로 끝난다. 이미 사건이 있는 행은 전 구간 대사만 허용한다. 판 0·중간·끝이 없거나 종류가 바뀐 경우 최초 이행으로 재분류하지 않는다.
- 정지선·회수 여부·기존 세대·회전 이력·해시 비교 근거가 없으면 자격 사용은 차단한다. 원행의 키·상태조차 신뢰할 수 없으면 기준 사건도 쓰지 않는다. 신뢰 가능한 현재 상태를 기록해도 과거 유효성을 증명하지 못한다. 이행 대상에서 제외한 행이 같은 인증 저장소에 남으면 별도 차단의 완전성을 증명할 때까지 해당 경로 전체를 닫는다. 이행용 분류표에만 ‘격리’라고 써 두고 기존 검증기를 계속 쓰지 않는다.
- **07의 쓰기 판정**. 구 스키마에 세대 열이 없다는 사실만으로 모든 원본이 손상됐다고 판정하지 않는다. 동결된 현재 귀속·상태·비교 근거와 이전 요청의 차단을 독립적으로 대조한 계정만 [E 단계](../../BE-TODO/DB-SCHEMA.md#b05-validation)로 보낸다. 0은 새 비교의 시작점이다. 과거 발급·회전 내역을 입증하지 않는다. 판정에 필요한 근거가 빠졌거나 이미 있던 이력을 잃었으면 해당 계정과 연결된 충돌 집합을 보류한다. 주소만 같은 독립 주체는 주소 경로만 보류한다.
- **07의 사용 판정**. 원행이 ACTIVE여도 BASELINE에서 끝나는 세대 0은 항상 사용 금지다. 07 진입으로 LOGIN·ROTATE·회수·만료 정리·세대 승격을 할 수 없다. 구 검증기가 세대 열을 무시하므로 동결 이후 그 경로 자체를 닫는다. 양수 세대의 모의 전이는 새 세션을 쓰는 별도 시험이다.
- **기본 차단**. 누락 claim·명시적 0·고정 쿠키 모두 신규 자격으로 쓰지 못한다. [구형 예외](../API-SPEC/AUTH_API.md#browser-context)는 D1 승인·별도 소비 계약·종료 시각·대상별 독립 증거가 모두 있을 때만 검토한다. 같은 sessionId로 과거에 재로그인했을 수 있어 DB 세대 0과 서명·기한만으로는 부족하다. 발급별 구별과 이전 발급·회수 배제를 증명하지 못하면 예외 없음. 새 검증 실패 시 구형으로 재시도하지 않는다. 승인된 기간에도 회전으로 0→1 승격·허용 기한 연장 금지, 최초 세대 변경·종료·기한 도달 중 가장 빠른 때부터 거절한다.
- 기존 자격을 쓰지 않는 안에서도 일괄 폐기·해시 제거는 승인 사항이다. 미종료 세션을 새 행으로 대체하려면 구 접근·갱신을 먼저 차단하고 이전 ACTIVE와 해시의 처리 근거를 갖춘다. 이미 확인 가능한 정상 ACTIVE 기준점 이후의 실제 회수는 별도 T에서 다음 판으로 기록한다. 과거 회수 해시 잔존·만료 미정리 등 최종 제약에 맞지 않는 자료는 동결하고 승인된 보정의 원인·비밀을 제외한 전후 상태·처리 시각을 따로 보존한 뒤에만 보정 상태를 기준점으로 쓴다. 과거 사건을 역산하지 않는다. 보정 근거가 없으면 최종화 중단.
