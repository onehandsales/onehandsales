# AUTH API 계약

**2026-12-31 KST 현재** · [API-AUTH-08](#api-auth-08)의 합성 자료 기반 격리 송수신과 명시한 예외·수용 기준만 **confirmed**. [사용자 승인과 최종 대조](../../EXECUTION_PLAN.md#stage7-b06-confirmation). 01~07·09~13 및 08의 실서비스 전환은 draft다. 아래 날짜별 상태는 당시 기록이다.

2026-12-18 KST · **계약 상태: draft** · 01~08은 [5-2 별도 검토·보완](../../EXECUTION_PLAN.md#stage5-2-review-20261218) 완료. 09~13은 [5-3 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-3-review-20261218). [5단계 재검토 1차](../../EXECUTION_PLAN.md#stage5-recheck-1) 반영 · draft.

책임 후보: Auth / User / Workspace 공개 port. 데이터 객체: [D01·D02](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 AuthController/MeController 및 세션 application 기반. 새 이메일/challenge 계약은 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-AUTH-01](#api-auth-01) | 사용 가능한 인증 제공자 | `GET /api/auth/providers` | 변경 |
| [API-AUTH-02](#api-auth-02) | 이메일 가입과 초기 공간 | `POST /api/auth/signup` | 신규 |
| [API-AUTH-03](#api-auth-03) | 이메일 로그인 | `POST /api/auth/login` | 신규 |
| [API-AUTH-04](#api-auth-04) | 검증된 소셜 자격의 App 세션 교환 | `POST /api/auth/exchange` | 변경 |
| [API-AUTH-05](#api-auth-05) | App 세션 갱신 | `POST /api/auth/refresh` | 변경 |
| [API-AUTH-06](#api-auth-06) | 현재 사용자 세션 로그아웃 | `POST /api/auth/logout` | 변경 |
| [API-AUTH-07](#api-auth-07) | 현재 사용자 확인 | `GET /api/me` | 재사용 |
| [API-AUTH-08](#api-auth-08) | 관리자 자격 확인 | `GET /admin/api/me` | 재사용 · 격리만 confirmed |
| [API-AUTH-09](#api-auth-09) | 메일 확인 challenge 처리 | `POST /api/auth/email-challenges/:challengeId/actions` | 신규 |
| [API-AUTH-10](#api-auth-10) | 비밀번호 복구 요청 | `POST /api/auth/password-resets` | 신규 |
| [API-AUTH-11](#api-auth-11) | 비밀번호 복구 확정·취소 | `POST /api/auth/password-resets/:challengeId/actions` | 신규 |
| [API-AUTH-12](#api-auth-12) | 추가 인증 challenge 확인·재요청·취소 | `POST /api/auth/second-factor-challenges/:challengeId/actions` | 신규 |
| [API-AUTH-13](#api-auth-13) | 제한된 인증 challenge 상태 확인 | `GET /api/auth/challenges/:challengeId` | 신규 |

<a id="transport"></a>
## 5-2 공통 전송 계약 · 01~08

[DB 정본](../DB-SCHEMA/AUTH.md) · [업무 확정 순서](../DB-SCHEMA/AUTH.md#commit) · [5-2 작성·자체 점검](../../EXECUTION_PLAN.md#stage5-2-draft-20261218). 아래 표는 각 절에서 참조하는 DTO의 일부다. 아래 01~08과 [5-3의 09~13](#challenge-wire)은 소유 구간을 나눈다. **현행**은 저장소 구현, **제안**은 후속 live 전환 계약이다. 재사용은 경로·주요 입출력 기준이며 보강·검증은 남아 있다.

[C02](COMMON.md#access)의 접근 구분은 01~03 공개 P, 04 외부 bearer 검증을 거치는 P, 05 refresh 전용, 06/07 본인 A, 08 플랫폼 ADM이다. 미확인·추가 인증 응답은 제한 S로만 이어진다. 01~08에는 다른 사용자의 업무 대상 ID를 받는 경로가 없다. 03/04에서 기존 자격에 연결되지 않은 로그인은 실패한다. 02와 04의 명시적 일반 가입만 신규 귀속을 허용한다. 05~08에서 대상이 없으면 자격/본인 검증 실패로 처리하며 공개 계정 조회용 404를 만들지 않는다.

| 위치 | 필드·타입·예 | 필수·검증·적용 |
| --- | --- | --- |
| path / query | 변수 없음 / 없음 | 8개 모두 고정 경로. returnTo·공개 선택 의도·계정/소속 ID를 받지 않는다 |
| header | Content-Type: application/json | 02~04 JSON body 필수. 나머지는 body 없음. [08](#api-auth-08)은 구 Admin의 GET JSON 헤더만 호환 허용 |
| header | X-Request-Id string, 예 `df15b074-6758-4e2a-8b03-7e4a036146d0` | 선택. 추적용이며 인증·중복 키로 사용 금지. 아래 신뢰 경계 적용 |
| header | Authorization string, 예 `Bearer <외부자격>` 또는 `Bearer <App자격>` | 04만 검증할 외부 자격, 06~08은 App 자격 필수. 필수 경로의 누락·빈 값·형식 불일치 401. 01~03/05 권한 근거로 사용 금지 |
| header | Origin string, 예 `https://app.example.test` | 브라우저가 설정. 전환 브라우저는 02~06 허용 User origin 필수. 기존 04/06과 05 차이는 아래 참조 |
| header | Idempotency-Key string, 예 `d777f551-72cd-42f2-9c46-74175195f47b` | 01~08 중 02와 04의 신규 일반 가입에만 FE 생성 UUID v4 필수 제안. 비밀·개인정보 금지. 03/05~08 및 일반 교환에 요구하지 않음 |
| header | X-Auth-Context string, 예 `<세대 선택값>` | 전환한 05에서만 필수. 아래 43자 선택값 하나만 허용한다. 로그인 증명·추적 ID·업무 키와 독립 |
| cookie | 기존 고정 이름 또는 [세대별 이름](#browser-context) | 05만 필수. 해당 세대의 refresh 원문 하나를 검증한다. 다른 요청의 인증 근거가 아니다. 제한 자격은 격리한다 |
| body | 아래 명시 필드만 | **필수**는 누락/null 불가, **선택**은 누락 가능. null·빈 문자열은 명시한 예외만 허용. 타입 변환으로 숫자·문자열 boolean을 수용하지 않음 |

응답은 모두 성공 body가 있는 JSON이며 공통 data 포장 없음. 서버가 ID·시각·권한·인증 결과·세션·기기 상태를 결정한다. 예시의 `U`, `W`, `D`는 각각 계정·공간·기기 UUID 자리표시자, `T`는 `2026-12-18T01:15:00.000Z` 같은 UTC ISO 문자열, 꺾쇠 안 자격은 재사용할 수 없는 표기다. 입력 예시의 비밀값은 형식과 길이를 검증하는 실제 테스트 데이터로 쓰지 않는다. 01 외에는 단건이며 검색·정렬·페이지·합계가 없다.

### 브라우저와 서버의 경계

1. 현행 [controller](../../../../BE/src/modules/auth/presentation/http/auth.controller.ts)는 04/05/06에 Nest POST 기본 **201**을 쓴다. 04/05 성공은 [쿠키 서비스](../../../../BE/src/modules/auth/presentation/http/auth-cookie.service.ts)로 refresh를 설정하고 06은 같은 이름·경로·domain으로 만료시킨다. 전환안은 이름을 아래처럼 나누고 속성은 02~06에서 맞춘다. `APP_REFRESH_COOKIE_NAME` 기본 sales_b2c_refresh, Path=/api/auth/refresh, HttpOnly, SameSite=Lax, API_PUBLIC_ORIGIN이 https 또는 production이면 Secure, APP_REFRESH_COOKIE_DOMAIN 미지정 시 host-only다. maxAge는 양수 APP_SESSION_TTL_DAYS × 86,400,000ms(기본 7일)다. 06 경로에는 이 쿠키가 전송되지 않아도 삭제 응답을 보낼 수 있다. 오류/제한 분기에서 일반 쿠키를 발급·삭제하지 않는다.
2. 현재 05는 쿠키 존재 확인 후 APP_ALLOWED_ORIGINS의 명시 목록 또는 USER_WEB_ORIGIN/ADMIN_WEB_ORIGIN(기본 localhost 5173/5174)을 정확히 대조한다. 누락·불일치·문자열 null은 거절한다. 04는 외부 bearer, 06은 App bearer로 현재 05의 Origin 검사와 다르다. 전환 브라우저는 교차 사이트 요청 위조 방지를 위해 02~06을 허용 User origin과 정확히 대조한다. 02~04는 JSON, 04/06은 지정 bearer, 05는 전용 헤더·쿠키까지 검사한다. User 용도에 Admin origin을 자동 포함하지 않는다. 04/06에 Origin 없는 기존 호출자를 조사하고 별도 신뢰 경계·이행 없이 일괄 차단하지 않는다. Admin 앱은 User 쿠키를 통한 암묵적 로그인/갱신을 하지 않는다.
3. [main.ts](../../../../BE/src/main.ts)의 CORS는 User/Admin origin과 credentials를 설정한다. refresh 허용 목록과 별개다. 제안은 실제 origin별 허용 목록과 Vary: Origin, credentials 허용, OPTIONS 사전 요청에 경로별 GET/POST 및 Content-Type·Authorization·Idempotency-Key·X-Auth-Context·X-Request-Id 및 13 복구 조회에 한정한 X-Challenge-Proof 중 필요한 헤더만 허용한다. OPTIONS에서 자격 요청/상태 변경 금지. User의 쿠키 설정·회전·삭제는 fetch credentials: include를 사용한다. 교차 origin과 교차 site를 구분한다. Lax로 전달되지 않는 배포는 동일 site 구성 또는 별도 CSRF 대책 결정 전 차단한다. CORS 성공으로 업무 권한을 부여하지 않는다.
4. [미들웨어](../../../../BE/src/shared/presentation/middleware/request-id.middleware.ts)는 trim 후 1~128자면 수용하고 아니면 UUID를 발급해 X-Request-Id로 반환한다. 제안은 신뢰된 경계의 UUID만 이어 받고 나머지는 재발급한다. 응답에는 안전한 X-Request-Id를 명시적으로 expose하고 02~08에 Cache-Control: no-store를 둔다. 현재 exposedHeaders 명시는 없다. FE에서 헤더가 안 읽혀도 성공 본문을 버리거나 명령을 반복하지 않는다. Set-Cookie는 브라우저가 처리하며 JS에 노출하지 않는다.
5. [JWT 어댑터](../../../../BE/src/modules/auth/infrastructure/security/jose-app-token-issuer.adapter.ts)는 HS256, issuer/audience, sub=User.id, sessionId, iat/exp(초), 기본 15분을 쓴다. NODE_ENV=local의 목 경로는 운영 증거에서 제외한다. 제안은 허용 알고리즘과 발급자·대상·기한·서명·필수 claim을 검사한 뒤 **계정 활성/미삭제 + 동일 소유 활성 기기 + 동일 사용자·세대의 유효 미회수 세션**을 매번 검사한다. 실제 exp가 표시 만료 시각보다 먼저 도달할 수 있다. loginVersion은 [이행 조건](../DB-SCHEMA/AUTH.md)에 따라 토큰·검증기·회수 문맥에 함께 추가한다. 현행 [AuthGuard](../../../../BE/src/shared/presentation/guards/auth.guard.ts)와 04는 공백 분리한 앞 두 값만 본다. 전환 시 Authorization 하나의 정확한 Bearer 형식만 허용하고 중복·후행 토큰·다른 종류를 거절한다. 기존 jwtVerify의 issuer/audience 검사와 별도로 알고리즘 허용 목록, exp·iat·내부 UUID 두 개·정수 세대의 존재/형식을 명시한다. 세대가 없는 구 JWT는 기본 거절한다. [7-07의 구형 예외](../DB-SCHEMA/AUTH.md#b05-migration)는 세대 0·허용 기간 외에 원발급 식별과 회수 배제의 독립 근거 및 별도 승인이 필요하다. 공간·소속 헤더로 누락 세대를 채우지 않는다.
6. 인증 응답·실패 본문을 서비스 워커·공용 캐시·상태 영속화·분석 이벤트에서 제외한다. 02~08의 실패 응답도 no-store다. 요청 원문·쿠키 이름/값·자격 문맥 식별자·callback query/fragment를 프록시와 APM까지 마스킹한다. 운영 설정 검증은 미실행이다.

<a id="browser-context"></a>
### 브라우저의 세대 선택과 이행 후보

현재 고정 이름을 쓰면 A의 늦은 발급·갱신·삭제 응답이 B 쿠키를 덮을 수 있다. JS에서 요청을 중단하거나 결과를 무시해도 Set-Cookie는 따로 적용된다. 다음은 Q-004에 따른 **변경 후보**이며 기존 서버가 지원하지 않는다.

1. 전환한 02/03 정상 분기와 04는 본문에 필수 `refreshContext`를 반환한다. 전용 서버 키로 환경·세션 UUID·loginVersion을 명확히 구분해 HMAC-SHA256한 base64url 43자(패딩 없음)다. 쿠키 이름은 설정한 기본 이름 + 점 + 선택값이다. 재로그인은 새 이름, 05는 같은 이름을 사용한다. 선택값은 비밀 자격이 아니며 단독으로 조회·회전·회수할 수 없다. 제한 분기에는 없고 5-3에서 정상 세션으로 전환할 때 같은 인계를 적용한다. 키 교체 시 기존 선택값의 만료·재인증을 먼저 정한다.
2. 05는 X-Auth-Context와 정확히 일치하는 이름의 쿠키만 읽고, 해시로 조회한 세션에서 선택값을 재계산해 다시 대조한다. 후보 전부를 훑어 첫 유효 계정을 선택하지 않는다. 선택 헤더·쿠키 누락/중복/형식 오류는 401이다. 존재·형식 확인 후 Origin 오류는 기존 400으로 거절한다. Origin이 유효할 때 해시·세대 불일치는 401로 거절한다. 06은 검증된 App bearer의 대상 세대에서 이름을 도출해 회수 확정 후 그 쿠키만 만료시킨다. 오류 응답으로 다른 쿠키를 지우지 않는다. 회수 뒤 늦은 05가 같은 이름에 남아도 DB는 거절한다. Path가 겹쳐 전송된 oh_limit.*은 05·06에서 무시한다. 09·12·13은 반대로 App 쿠키를 자격으로 읽지 않는다.
3. User 앱은 origin·환경 단위로 탭 간 배타 제어와 비밀 없는 현재 의도 번호·선택값·복원 금지 상태를 공유한다. 시도 시작 시 짧은 잠금에서 새 번호를 발급하고 이전 복원을 먼저 차단한다. 응답 적용도 잠금에서 번호를 비교해 현재 정상 발급 결과만 선택값으로 게시한다. 05는 해당 문맥당 한 번에 하나만 실행한다. 다른 탭에 access를 배포하지 않으며, 대기 탭은 최신 상태를 읽고 필요할 때만 최신 쿠키로 자기 access를 얻는다. 계정 전환·로그아웃 신호로 이전 access·조회·초안·캐시를 폐기하고 재활성 탭도 렌더/요청 전에 재확인한다. 안전한 공유 저장소에는 이 비밀 아닌 제어 정보만 저장하는 후보이며 자격·계정 식별자·업무 본문은 저장하지 않는다. 다른 탭의 완료 통지나 저장값만으로 인증된 화면을 열지 않는다.
4. 06은 전송 전부터 복원을 차단한다. 전송 실패·페이지 종료·응답 유실에도 남은 쿠키만으로 자동 05를 하지 않는다. 새 문서에서 선택값이나 안전한 탭 조정 수단을 확인할 수 없으면 명시적 재인증으로 복귀한다. 접수 전후 순서와 [서버 차단선](../DB-SCHEMA/AUTH.md#commit)을 구분한다. 브라우저에서 채택하지 않은 발급 결과의 세션이 서버에 남을 수 있다. 사용자가 명시적으로 제출한 새 자격까지 취소됐다고 표시하지 않는다.
5. [B05-D1](../../OPEN_QUESTIONS.md#b05-decisions)에서 입증한 대상의 한시 유지가 별도 승인된 경우에만 0 세대를 구형 이행 기간에 고정 이름으로 처리한다. 현재 허용된 기간·대상은 없다. 05에 선택 헤더가 없으면 전환 허용된 구형 경로에서 고정 쿠키와 세대 0을 모두 입증해야 한다. 06의 고정 이름 삭제도 전환이 허용된 세대 0에서만 가능하다. 구형 브라우저의 고정 쿠키 경합은 해소됐다고 보지 않는다. 새 선택값 오류를 고정 이름으로 재시도하지 않는다. 구형 04의 신규 발급을 차단하기 전에 소비자를 이행한다. 05/06은 경로·POST 201·성공 body를 유지하지만 쿠키 선택/삭제와 요청 조건이 달라 **변경**으로 분류한다. 브라우저별 쿠키 개수·헤더 크기·이전 세대 만료/정리, 대상 도메인의 동일 이름 중복, 탭 잠금·재시작, 서버 미도착 요청·미회수 세션과 구형 종료 기한은 Q-004 검증 전 전환을 막는다.

<a id="email-input"></a>
### 요청 필드 사전

| DTO·body 필드 | 타입·필수·예 | 유효성·빈 값·누락 |
| --- | --- | --- |
| 02 name | string 필수, 예 한결 | 원문 길이 ≤100, trim 후 한 글자 이상. 정리한 이름으로 생성 |
| 02/03 email | string 필수, 예 `member@example.test` | 입력창 최대 256, trim 후 `^[^\s@]+@[^\s@]+\.[^\s@]+$`, 소문자로 비교. 가입 화면은 원문, store는 trim·소문자 변환 뒤 길이도 확인한다. 전환 시 정규화 값 최대 256을 재검사하고 이메일 별칭을 임의 결합하지 않음 |
| 02 password | string 필수, 예 `<가입 비밀값>` | 원문 10~128. ASCII 소문자·대문자·숫자·그 외 문자 4종 중 3종 이상. trim/재인코딩 금지 |
| 03 password | string 필수, 예 `<기존 비밀값>` | 원문 1~128. 가입 강도 재검사 금지. 위 길이는 FE의 JS 문자열 길이 기준 |
| 02/03 captchaProof | string 선택, 예 `<일회 증명>` | 현재 체크박스 필수는 로컬 검증이다. 실제 서비스 채택 시만 공급자 형식·유효기간·용도 검증 후 소모, 생략 허용 여부 Q-004. null/공백·로컬 true를 proof로 받지 않음 |
| 02~04 deviceSlot | string 필수 후보, 예 personal_laptop | mobile 휴대 / personal_laptop 개인 / work_laptop 업무. 04 기존 필수. 02/03은 같은 기기 정책 채택안이며 FE에 선택 UI를 추가하지 않음 |
| 02~04 deviceId | string 필수 후보, 예 `client-3e49a11d` | 04 기존 Length(8,200) 및 trim 길이 8~200, 원문으로 해시. 신규 클라이언트는 주변 공백 없는 무작위 불투명값 사용. DB 행 ID·인증 비밀이 아님 |
| 02~04 deviceLabel | string 선택 nullable, 예 개인 기기 | ≤120. 04에서 누락/null은 null로 전달해 같은 기기 기존 라벨도 비울 수 있음. 빈 문자열은 현 DTO 허용 |
| 02~04 replaceExistingDevice | boolean 선택 nullable, 예 false | 누락/null은 false. 현재 04의 true는 명시적 교체 의도. 신규 이메일 경로에서는 false만, 무단 교체 금지 |
| 02~04 locale | string 선택 nullable, 예 ko-KR | ≤16. 04 현행 ko/ko-KR → ko-KR, en 계열 → en, null/빈 값/미지원은 ko-KR 기본. ja 보존 전환 아래 참조 |
| 02~04 timeZone | string 선택 nullable, 예 Asia/Seoul | ≤100. 유효한 IANA 이름을 사용, 기존 누락/null/빈 값/유효하지 않은 값은 Asia/Seoul로 대체 |
| 04 intent | 전환 브라우저 필수 string, 구형 이행 기간만 선택, 예 login | **제안** signup 일반 가입 / login 기존 연결. null·빈 값 금지. 누락한 구형 클라이언트와 전환 조건은 04 참조 |

기기 필드 묶음을 **DeviceInput**이라 부른다. 04의 선택 문자열은 [현 DTO](../../../../BE/src/modules/auth/presentation/http/dto/exchange-external-auth-token.dto.ts)의 IsOptional/MaxLength에 따라 빈 값도 가능하다. 02/03은 미입력 문자열을 생략하고 명시적 빈 값은 400으로 제안한다. 슬롯 매핑·기기값 생성/수명·교체 권한은 Q-004 전까지 확정하지 않는다. 헤더 User-Agent와 서버 IP는 선택적 접속 정보다. 현 구현의 국가 판독 순서는 cf-ipcountry → x-vercel-ip-country → cloudfront-viewer-country다. 전환안은 아래 신뢰 경계의 단일 값 중 두 영문자만 대문자로 반영한다. 접속 국가와 권한은 독립이다. 02/03은 ko/ko-KR·en·ja/ja-JP를 각각 ko-KR·en·ja로 매핑하는 안이다. 유효한 IANA를 보내고 미지원 locale·잘못된 zone은 400 ValidationError로 처리하는 안이다. 누락/null이면 서버 기본값을 적용한다. [5-7 대조](SETTINGS_API.md#personal-legacy)에서 기존 계정 mapper의 ja 보존 불가를 확인했다. 서버 소비자 이행 전에는 앱 언어를 덮지 않는다. 04 현행 유연한 입력을 이 규칙으로 소급 거절하지 않는다. 02~04 전환 시 ja/ja-JP를 ja로 처리하는 분기와 기존 04의 나머지 입력 호환을 각각 검증한다. 기존 사용자의 접속 locale은 lastLoginLocale용이며 signupLocale·preferredLocale을 재설정하지 않는다. [5-7 구·신 소비자](SETTINGS_API.md#personal-legacy)의 이행 전에는 ja 왕복을 지원한다고 판정하지 않는다.

**가입과 접속의 구분(S65-01).** 02 즉시·09 완료·04 명시 가입과 TEAM-04 new에 [신규 계정 기본값](../DB-SCHEMA/AUTH.md#account-initial-values)을 적용한다. 외부의 국가 헤더를 모두 제거한 신뢰 경계에서만 단일 유효 값을 받는다. 중복·상충·출처 불명은 미상으로 분류한다. 계정 기본값은 서버가 결정한다. 요청 DTO에 국가·통화를 추가하거나 04의 접속 정보로 기존 기본값을 바꾸지 않는다. 미상 처리 미합의는 신규 경로 전환 차단 조건이다.

<a id="session-response"></a>
### 성공 응답 필드 사전

다음은 표시한 분기에서 모두 **필수·non-null**이다. nullable은 키를 포함하고 모르는 값만 null로 보낸다. 다른 분기의 필드는 생략한다.

| DTO·필드 | 타입·예 | 의미 |
| --- | --- | --- |
| SessionFields.accessToken | string `<App자격>` | 02/03 정상, 04/05 성공과 후속 제한 인증의 정상 세션 전환에서만 전달하는 단기 App 자격. FE 메모리 전용 |
| SessionFields.accessTokenExpiresAt | string T | access 만료 UTC ISO, refresh 만료와 별개 |
| SessionFields.refreshToken | null | 호환 필드. 원문은 HttpOnly 쿠키에만 전달 |
| 02/03 session 및 전환 04의 refreshContext | string `<세대 선택값>` | [전환 조건](#browser-context)에서 필수. 05는 기존 값을 유지하며 응답에 반복하지 않음 |
| 02/03 kind | string session / verify-email(02) / two-factor(03) | 성공 분기 판별자. 제한 분기에서는 일반 세션 필드 없음 |
| 02/03 session의 accountId | string U | 검증된 User.id. 07의 id와 일치해야 함 |
| 02 session의 workspaceId | string W | 일반 가입으로 함께 확정한 초기 공간. 03에서는 NAV-01로 현재 접근 조회 |
| 02/03 session의 onboardingRequired | boolean true/false | 02 최초 회사 설정은 true. 03 및 12의 정상 로그인은 Workspace에서 현재 계정의 일반 초기 소속 근거를 얻고 Company.SetupSummary에서 해당 공간의 미완료 여부를 확인. 권한 부여 값이 아님 |
| 02/03 제한 분기의 limitedChallenge.id | string `ch_7` | 서버 UUID 문자열(예시는 축약). 단독 인증 불가 |
| limitedChallenge.purpose | string email-verification / second-factor | 각각 09 또는 12에 연결. 13은 같은 목적의 상태 조회 |
| limitedChallenge.status | string valid | 발급 직후 사용 가능. 만료·교체·취소는 5-3 소유 |
| limitedChallenge.expiresAt | string T 또는 null | UTC 기한, 미제공이면 null. 공개 가능한 기한이 없더라도 5-3은 서버 내부 상한 필수 |
| 04/05 AuthTokenResponse.user | MeResponse 객체 | 아래 본인 정보. 04/05에는 kind 및 별도 accountId 없음 |
| 04 AuthTokenResponse.device | 객체 `{"id":"D","slot":"personal_laptop","label":null}` | id는 기기 행 UUID, slot은 DeviceInput 세 값 중 하나, label은 string 또는 null. 기존 타입은 선택, 04 성공 시 제공하고 05 생략 |

| MeResponse 필드 | 타입·예 | AdminMeResponse 포함 여부와 의미 |
| --- | --- | --- |
| id | string U | 포함, 본인 계정 |
| externalAuthUserId | string 또는 null, 예 null | 포함, createdAt·id 차례로 오름차순 첫 OAuth 연결(기존 시각 동률의 순서를 고정)의 providerUserId, 없으면 null. 현재 로그인 주체 선택·권한 근거로 금지 |
| name / email | 각각 string 또는 null, 예 한결 / member@example.test | 포함, User.displayName과 User.email. 미수집은 null. [5-7 개인 표시](SETTINGS_API.md#personal-legacy)와 구분하며 자격 변경·프로필 재초기화에 쓰지 않는다 |
| platformRole | string USER / ADMIN | 포함, 08은 ADMIN만. 작업공간 역할과 독립 |
| timeZone / preferredLocale | 각각 string, 예 Asia/Seoul / ko-KR | 포함, 계정 시간대와 표시 선호 |
| countryCode / defaultCurrencyCode | 각각 string, 예 KR / KRW | 포함, 계정 기본 국가/통화 |
| status | string ACTIVE | 07·04·05만. SUSPENDED/DELETED는 성공으로 전달하지 않음 |
| signupLocale / signupCountryCode / signupTimeZone | 각각 string 또는 null, 예 ko-KR / KR / Asia/Seoul | 07·04·05만. 최초 가입 당시 값 |
| lastLoginLocale / lastLoginCountryCode / lastLoginTimeZone | 각각 string 또는 null, 예 en / null / Asia/Seoul | 07·04·05만. 최근 로그인 당시 값 |
| jobSelectOnboardingCompletedAt | string T 또는 null | 07·04·05만. 기존 직무 선택 값이며 회사 초기 설정과 분리 |

[현행 응답 mapper](../../../../BE/src/modules/auth/application/auth-response.ts)의 본인 필드 기준이다. refreshContext는 전환 제안에만 있다. admin의 다섯 키 FE 타입만 보고 나머지 네 키를 제거하지 않는다. 향후 불필요한 개인정보 필드 축소는 기존 소비자 이행 후에만 한다. 현 projection은 첫 연결을 createdAt만으로 정렬한다. 동률이면 id를 보조 정렬로 두는 후보이며 기존 표시값 변경을 확인한다. 04는 연결을 기록·확인한 뒤 읽으므로 해당 사용자의 OAuth 행이 하나 이상이어야 한다. 05/07/08의 이메일 전용 계정에는 externalAuthUserId가 null일 수 있다.

<a id="auth-errors"></a>
### 오류·전환·관측

08에서 현행 필터와 격리 계약의 응답이 다를 때는 [08 전용 판독표](#b06-errors)를 적용한다. 다른 인증 경로의 오류·Origin 우선순위는 바꾸지 않는다.

[공통 C05](COMMON.md#errors)와 [현행 필터](../../../../BE/src/shared/presentation/filters/http-exception.filter.ts)를 따른다. 신규 예시는 `{"statusCode":400,"error":"ValidationError","field":"email","retryable":false}`다. statusCode는 정수, error는 안전한 코드, 선택 message/field는 허용 문자열, retryable은 선택 boolean이다. 생략은 재전송 허가가 아니다. 현행 Nest 예외의 중첩 error 객체/문자열과 도메인 오류를 adapter에서 분리하고 원문을 그대로 표시하지 않는다. 아래 공통 행과 각 절의 예외를 합쳐 적용한다.

| 적용·원인 | HTTP / code | 안전한 안내·FE 복구 | 수준 |
| --- | --- | --- | --- |
| 전체 잘못된 DTO·미허용 필드 | 400 ValidationError 후보, 기존 Nest 400은 중첩 가능 | 입력을 확인해 주세요. 안전한 필드만 표시하고 첫 오류로 초점 이동 | info |
| 02/03 증명 실패·시도 제한 | 400 CAPTCHA_INVALID / 429 AUTH_RATE_LIMITED 제안 | 재확인 또는 대기. 입력을 남기고 사용한 proof는 재사용 금지 | warn |
| 전환한 02/03/04/06의 Origin 거절 | 403 AUTH_ORIGIN_DENIED 제안 | 허용된 화면에서 다시 시도. 05는 기존 400 유지 | warn |
| 02~04 기기값·슬롯 충돌 | 400 InvalidDeviceId·InvalidDeviceSlot / 409 DeviceSlotAlreadyRegistered | 기기 정보를 확인해 주세요. 임의 교체/자동 재송신 금지 | warn |
| 02~04 오래된 발급 요청 | 409 AUTH_ATTEMPT_STALE 제안 | 최신 로그인 상태를 확인해 주세요. 이전 시도만 폐기하고 기존 계정·슬롯·쿠키를 변경하지 않는다 | info |
| 04/06~08 bearer 부재·형식, 05 쿠키 부재·선택 실패, 05~08 무효 세션 | 401 Nest UnauthorizedException 또는 Unauthorized | 인증이 필요해요. 자격 종류별로 해당 화면 복귀. 04 검증 실패는 별도 502 | warn |
| 03~08 자격 검증 후 비활성 | 403 InactiveUser | 현재 이용할 수 없어요. 보호 상태 제거, 자동 갱신 중단 | warn |
| 02/04 일반 가입의 키 충돌·진행·종결·결과 불명 | 409 IDEMPOTENCY_MISMATCH·OPERATION_PENDING·SIGNUP_UNAVAILABLE·SIGNUP_CONTINUE_LOGIN / 503 REGISTRATION_UNKNOWN 제안 | 입력 변경·진행 중·일반 가입 불가·본인 재인증·외부 대사를 02 순서로 구분한다 | 진행은 info, 충돌은 warn, 결과 불명은 error |
| 03에서 1차 검증 뒤 제한 발급 대기 | 409 OPERATION_PENDING | 자격 없는 요청에는 진행 사실을 노출하지 않는다. 준비/대사 뒤 새 로그인 검증 | info |
| 03/04 자격 불일치·추가 확인·귀속 충돌 | 401 CREDENTIALS_INVALID / 409 EMAIL_UNVERIFIED(03)·OAuthAccountConflict(04) | 해당 인증 화면에서 재확인한다. 계정 존재나 다른 연결 정보를 노출하지 않는다 | warn |
| 01~08 내부 오류·일시 장애·전송 실패 | 500 InternalServerError, 503 AUTH_UNAVAILABLE 제안, 무응답은 HTTP/code 없음 | 처리 결과를 확인할 수 없어요. 조회만 재시도, 변경은 각 절의 결과 불명 절차 사용 | error, 호출자 취소는 info |

현재 global ValidationPipe의 whitelist·forbidNonWhitelisted·transform과 body 없는 요청의 검사는 다르다. 인증 전체에 EmptyRequestPipe가 적용됐다고 보지 않는다. 후속 DTO·빈 요청 검증을 추가할 때 기존 빈 객체 전송 호환을 확인한다. 신규 code는 필터 매핑 테스트를 거쳐야 하며 미등록 기본 500을 의도한 실패처럼 취급하지 않는다. 현행 DomainError는 statusCode·error·message와 허용 detail, Nest HttpException은 statusCode·error에 원래 body를 담는다. 08의 중첩 code와 일반 문자열 코드를 구분한다. 401/403은 현재 요청의 자격 종류에만 적용한다. 신규 경로의 잘못된 JSON은 400 ValidationError(info), JSON이 아닌 body 매체는 415 UNSUPPORTED_MEDIA_TYPE(info) 후보로 입력을 보존하되 수정 전 반복하지 않는다. 사용자 안내는 code에 따른 지역화 문구만 사용한다. 필수 가입 키의 누락·중복·UUID 형식 오류와 intent 조합 오류도 400 ValidationError다. 02/03 공급자 장애는 503 AUTH_UNAVAILABLE, 외부 생성 여부가 불명확하면 REGISTRATION_UNKNOWN을 우선한다. 세션만료/해시 불일치 401과 내부 저장 장애 500/503을 구분한다. 본문 형식이 깨진 2xx는 승인 근거로 쓰지 않으며 이미 확정됐을 수 있는 쓰기는 결과 불명으로 처리한다.

| 기존 소비자 | 이행 순서와 실패 시 경계 |
| --- | --- |
| [User의 mock 조립](../../../../FE/user-web/src/app/providers/app-providers.tsx) | 현재 store와 live adapter를 분리하고 01~04의 입력·분기·공개 의도·프로필 매핑 후 전환한다. live 실패를 목 세션 성공으로 바꾸지 않는다 |
| 기존 04~07 | 발급/검증 세대 호환을 먼저 맞추고 Origin·intent·기기 조건을 검증한다. 신규 필드를 모르는 서버에 보내지 않는다. 구형 검증으로 회수 세션이 다시 유효해지는 fallback은 금지한다 |
| [Admin client](../../../../FE/admin-web/src/features/auth/api/admin-auth-api.ts) | GET /me에 client가 /admin/api를 붙인다. 현행 응답 형식을 유지하고 요청별 자격·signal과 응답 검증·실패 처리를 함께 전환한다. 07로 대체하지 않는다 |

- 각 절의 event key를 기준으로 requestId·처리 단계·결과·안전한 code·지연시간(ms)·허용된 provider 종류만 구조화한다. 성공은 info, 명시한 오류 수준 외 업무 충돌은 warn, 외부 결과 불명은 error다. 기존 `auth.exchange.succeeded`·`auth.exchange.failed`·`auth.oauthAccount.linked`는 의미를 유지하되 transaction 안의 성공 기록은 commit 후로 옮긴다. 비밀 입력·Authorization·Cookie·code 원문·의도 키·이메일·이름·IP·기기값·선택값·외부 subject·전체 URL·제공자 원문/stack·본문은 제거한다. 성공 자격 전달 전용 필드 외에 비밀값을 내보내지 않는다.
- 단일 NestJS modular monolith에서 presentation은 검증·guard·쿠키·DTO 변환, application은 권한·처리 순서·transaction, domain은 자격/상태 불변식, infrastructure는 Prisma·공급자·서명을 맡는다. 공개 application/query port로만 협력한다. 인증의 동기 확정과 외부 대사는 [DB 3절](../DB-SCHEMA/AUTH.md#commit)에 둔다. 향후 분리하더라도 검증 전 접근을 허용하지 않는다.
- 실제 구현에는 class/interface `// 역할 : ...`, controller method `// API : ...`, 내부 method/function `// 기능 : ...`, 주요 검증·외부 처리·저장·반환 순서 `// 1. ...`, `// 2. ...`를 한국어 책임·의도로 작성한다. 한 줄 번역으로 처리 순서를 대신하지 않는다.

<a id="api-auth-01"></a>
## API-AUTH-01 — 사용 가능한 인증 제공자

- **연결 요구·관계:** [REQ-AUTH-002](../../FUNCTIONAL_SPEC.md#fn-req-auth-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-002)
- **호출·책임** User Web 가입/로그인 진입 시 Auth 설정 조회. 비로그인 허용. **변경** `GET /api/auth/providers` · `auth.providers.read`.
- **요청 DTO** AuthProvidersRequest. 전송할 필드·인증·cookie 없음. 예 `GET /api/auth/providers`.
- **성공** 200 JSON AuthProvidersResponse, 쿠키 변화 없음. `providers`는 필수 배열로 빈 목록 허용, 각 항목은 아래 필드 전부 필수다. 예 `{"providers":[{"provider":"google","label":"Google","enabled":true,"status":"enabled","displayOrder":1}]}`.

| 필드 | 타입·값 | 동작 |
| --- | --- | --- |
| provider / label | string google·line·apple / string Google·LINE·Apple | 브랜드 식별/표시. 빈 값 금지 |
| enabled / status | boolean true / string enabled | 사용 가능한 항목만 반환하는 안. 계정별 가입 여부 미포함 |
| displayOrder | integer ≥1 | 기존 1·2·3. 오름차순, 동률 provider 순. 전체 소목록, 필터/페이지 없음 |

[현행 use case](../../../../BE/src/modules/auth/application/use-cases/list-auth-providers.use-case.ts)는 위 세 항목을 고정 반환한다. 제안은 공급자 설정에서 교환 가능한 항목만 공개한다. 비밀·내부 설정은 제외한다. 누락 항목이 생길 수 있어 고정 순번 접근을 제거한 뒤 전환한다. DB 변경·transaction·중복 키·outbox 없음. 중복 provider, 타입 오류, enabled/status 불일치는 인증 개시 근거로 사용하지 않는다. 응답 형식 오류는 조회 실패로 다룬다.

**FE·수용 조건** 현재 [가입](../../../../FE/user-web/src/pages/signup/index.tsx)은 Google, [로그인](../../../../FE/user-web/src/pages/login/index.tsx)은 Google·Apple이 `entry.socialUnavailable` 안내를 연다. 닫으면 입력·초점을 복원하고 계정/세션은 만들지 않는다. live에서도 허용 화면과 목록의 교집합만 실제 인증으로 연결한다. 미설정/빈 목록이면 기존 안내 유지, 503 AUTH_UNAVAILABLE이면 “로그인 방법을 확인하지 못했어요”로 재조회하고 이메일 흐름은 유지한다. 01만으로 실행 가능성을 보증하거나 LINE/KAKAO를 추가하지 않는다. Q-004/027의 설정·검증 후 연결한다.

<a id="api-auth-02"></a>
## API-AUTH-02 — 이메일 가입과 초기 공간

- **연결 요구·관계:** [REQ-AUTH-001](../../FUNCTIONAL_SPEC.md#fn-req-auth-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-001)
- **호출·책임** User Web `/signup` 이메일 제출. 비로그인 일반 가입 전용. Auth가 User·Workspace 공개 port를 조정한다. **신규** `POST /api/auth/signup` · `auth.signup.resolve`.
- **요청 DTO** AuthSignupRequest = [이메일 입력](#email-input)의 name·email·password와 DeviceInput 필수, captchaProof는 적용 정책에 따라 선택, Origin과 Idempotency-Key 필수, bearer/refresh 불필요. 예 `{"name":"한결","email":"member@example.test","password":"<가입 비밀값>","deviceSlot":"personal_laptop","deviceId":"client-3e49a11d"}`.
- **성공** 201 JSON AuthSignupResponse. [정상 분기](#session-response) 예 `{"kind":"session","accountId":"U","workspaceId":"W","onboardingRequired":true,"accessToken":"<App자격>","accessTokenExpiresAt":"T","refreshToken":null,"refreshContext":"<세대 선택값>"}` + refresh 설정. 제한 분기 예 `{"kind":"verify-email","limitedChallenge":{"id":"ch_7","purpose":"email-verification","status":"valid","expiresAt":null}}`. 이때 201은 제한된 가입 시도 생성이고 일반 쿠키·권한·계정/공간 완료 ID가 없다.

1. [현재 검증](../../../../FE/user-web/src/features/mock-auth/model/auth-validation.ts) → [가입 hook](../../../../FE/user-web/src/features/mock-auth/hooks/use-signup.ts) → [store](../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts)는 목 계정과 초기 공간 ID·owner·setupComplete=false를 준비한다. 확인 시나리오는 미확인 초안을 보유한다. 메모리 digest·로컬 captcha를 서버 자격으로 이관하지 않는다.
2. 제안은 FE가 한 제출 의도의 키를 만들고, Auth가 입력·요청 출처를 확인한 뒤 [가입 시도와 완료 T](../DB-SCHEMA/AUTH.md#commit)를 사용한다. 외부 생성/검증은 transaction 밖이다. 의도 키 단독으로 결과나 자격을 주지 않는다. 같은 키의 다른 고정 가입 입력은 409 IDEMPOTENCY_MISMATCH, 처리 중은 409 OPERATION_PENDING이다. 비밀번호 등 비밀값 차이는 fingerprint로 판단하지 않는다. 이미 외부 접수한 시도는 새 증명으로 동일 주체를 재검증하며 기존 비밀번호를 바꾸지 않는다. 기기·언어 변경만으로 새 가입을 만들지 않는다. 이름·주소 등 고정 가입 입력을 수정하면 이전 결과를 먼저 확인하고 새 의도에 새 키를 쓴다. 다른 키의 주소 경합은 [시도 선점](../DB-SCHEMA/AUTH.md#commit)으로 막는다. 입력/진행 구분은 원래 제출 문맥이 입증될 때만 공개한다. 그 밖의 충돌은 SIGNUP_UNAVAILABLE로 통일한다. 같은 키의 확인 대기는 유효한 제한 문맥에서 13으로 재조회하며 증명이 없으면 확인 결과를 공개하지 않는다. 취소·확정 실패한 시도의 키를 재활성화하지 않는다. 즉시 완료 때 [초기 공간의 두 청구 설정](../DB-SCHEMA/INVOICE_SETTINGS.md#initialization)도 같은 로컬 T에 포함한다. 공급 실패는 완료 T만 rollback하며 원 시도와 외부 확인 결과를 보존한다. 별도 설정 HTTP 호출이나 가입 응답의 설정값은 없다.
3. 확인이 필요할 때만 `/verify-email` → [09](#api-auth-09)·[13](#api-auth-13)으로 제한 문맥을 넘긴다. challengeId 단독 재개 금지, 5-2의 연결안은 제한된 HttpOnly 문맥을 서버가 별도로 설정하고 FE는 ID·목적·만료만 보관하는 방식이다. [5-3 제한 쿠키와 인계](#challenge-wire)는 제안이며 공급자 조건 확인 전에는 적용하지 않는다. 취소는 미확인 시도에만 적용한다. 정상은 초기 공간·소속과 계정·자격·세션을 함께 확정한 후 `/onboarding`으로 간다. 공개 선택 의도와 검증된 returnTo를 보존하고 온보딩 이탈로 가입을 삭제하지 않는다. 초대 수락에는 이 일반 가입을 호출하지 않는다. 발급·메일 전달을 인수한 사실만으로 valid를 주지 않는다. 원시도 입증 후 준비/대사 중이면 409 OPERATION_PENDING이며 제한 쿠키를 내지 않는다. 발급을 입증하고 유효 시간이 남은 경우에만 제한 성공이다.
4. **실패·수용 조건** 중복/종결된 시도/연결 불가 때는 공개 409 SIGNUP_UNAVAILABLE로 “가입을 완료할 수 없어요. 로그인하거나 입력을 확인해 주세요”를 표시한다. 특정 계정/공급자·기존 소유자는 노출하지 않는다. 현 목 중복 문구와 차이가 있어 상태·시간에 따른 존재 추론 방지 범위는 Q-004에서 검증한다. 503 REGISTRATION_UNKNOWN은 대사 전 새 외부 실행을 금지한다. 완료 응답 유실은 동일 키와 본인 재검증으로 기존 완료를 식별하고 409 SIGNUP_CONTINUE_LOGIN으로 로그인 안내한다. 비밀 응답 재전송은 없다. 키까지 잃으면 정상 로그인으로 확인하고 미완료 외부 건은 자동 재생성하지 않는다. 07/NAV 조회만 실패한 경우 조회만 재시도한다. 동시 두 제출·외부 성공 직후 단절·초기 소속 실패·확인 전 취소에서 계정/공간이 각각 최대 한 번만 확정되는지 검증한다.

**복구 분기** 외부 성공 뒤 로컬 기록 실패는 처리권 만료 후 UNKNOWN으로 대사한다. 계정 생성·공간·Owner 소속·기기·발급 중 하나라도 실패하면 완료 T만 전부 취소하고 먼저 확보한 시도와 외부 결과는 보존한다. READY 재개는 동일한 의도·주체·가입 입력을 재검증한 뒤만 허용한다. 기존 계정으로의 일반 로그인은 미완료 가입을 묵시 완성하지 않는다. 서명 이후 commit 결과 불명도 같은 시도 대사로 분기한다. 소속 회수 뒤에는 과거 공간 ID를 사용해 다시 Owner가 되지 않는다. 같은 키 외에 원 시도와 결합된 제한 자격 또는 동일 외부 작업의 신뢰된 본인 증명이 있어야 상세 진행 상태를 보여 준다. 증명할 수 없는 익명 충돌에는 제공자·주체·작업 ID 및 진행 상태를 공개하지 않는다.

**02 제한 응답 유실**. 발송과 결합된 가입은 [원작업 식별 규칙](../DB-SCHEMA/AUTH.md#auth-operation)을 쓴다. 가입 의도 키·비밀번호 입력만으로 기존 쿠키 비밀을 복원할 수 없다. 기존 제한 쿠키와 id를 모두 확보했으면 13을 사용한다. 둘 중 하나가 없으면 원시도와 고정 입력, 동일 공급자 주체의 새 본인 검증을 요구한다. 검증 가능한 READY는 02에서 완료하고 COMPLETED는 03으로 안내한다. WAITING의 원문맥을 잃으면 같은 root에 새 쿠키를 덮어쓰지 않는다. 안전한 재인계 수단이 없으면 기존 시도 종료·잔여 효과 확인 전 재가입이나 재발송을 막는다. 공급자의 원시도 대사·재인계가 없을 때의 재개는 Q-004/027 확정 차단이다.

<a id="api-auth-03"></a>
## API-AUTH-03 — 이메일 로그인

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출·책임** User Web `/login`, 보호 화면 복귀. 비로그인 이메일 자격 검증과 세션 발급은 Auth가 담당한다. **신규** `POST /api/auth/login` · `auth.login.verify`.
- **요청 DTO** AuthLoginRequest = [이메일 입력](#email-input)의 email·password와 DeviceInput 필수, captchaProof는 적용 정책에 따라 선택. Origin 필수, bearer·refresh·업무 키 없음. 예 `{"email":"member@example.test","password":"<기존 비밀값>","deviceSlot":"personal_laptop","deviceId":"client-3e49a11d"}`.
- **성공** 명시적 200 JSON AuthLoginResponse. 정상 예 `{"kind":"session","accountId":"U","onboardingRequired":false,"accessToken":"<App자격>","accessTokenExpiresAt":"T","refreshToken":null,"refreshContext":"<세대 선택값>"}` + refresh 설정. 추가 인증 예 `{"kind":"two-factor","limitedChallenge":{"id":"ch_9","purpose":"second-factor","status":"valid","expiresAt":"T"}}`만 반환하며 일반 쿠키를 설정하지 않는다.

[로그인 hook](../../../../FE/user-web/src/features/mock-auth/hooks/use-login.ts)의 필드별 검증과 store의 주소·비밀번호 길이 제한을 유지한다. 외부 verifier에서 이메일 자격을 확인하고 authority·subject 및 계정 상태를 검증한다. 이메일 자격 경로에서 검증된 authority·subject와 정규화한 로그인 주소가 모두 같은 AuthEmailIdentity에 귀속돼야 한다. 주소나 주체 어느 쪽이든 다른 귀속을 가리키면 발급·자동 수정을 중단하고 401 CREDENTIALS_INVALID로 안내한다. 기존 외부 bearer 교환에 비밀번호를 보내지 않는다. 추가 인증이 필요할 때만 `/two-factor`에서 [12](#api-auth-12)·13에 제한 문맥을 전달한다. 02와 같은 제한 전달 경계를 적용하고 추가 인증 완료 전에는 로그인 이력·정상 세션·기기를 확정하지 않는다. 비밀번호 복구 완료는 [11](#api-auth-11)의 로그인 복귀이고 자동 로그인하지 않는다. 5-3에서 [비밀번호 변경 차단선](../DB-SCHEMA/AUTH.md#challenge-commit)을 추가 제안한다. 1차 검증 이후에도 권한을 확정하는 T에서 미종결 변경 여부와 원순번을 확인한다.

일반 성공은 기기·세션과 로그인 메타데이터를 함께 저장한다. 기존 계정 기본 언어·통화·시간대를 접속값으로 바꾸지 않는다. 회사 설정 완료 여부는 5-6 소유 조회 결과로 결정한다. 자기 회사 설정 대상이 없는 기존 멤버는 onboardingRequired=false이고 소속이 없으면 공간 미지정 NAV-01은 200 no-workspace로 계정 메뉴와 초대 진입을 유지한다. 개별 업무 접근은 거절하며, 지정 공간에 소속이 없으면 404다. 정상 판정에 필요한 조회 자체가 실패하면 503 AUTH_UNAVAILABLE로 발급 T를 중단한다. 로그인 시 계정이나 소속을 생성하지 않는다. 07과 NAV-01로 본인/업무 권한을 확인하고 [복귀 규칙](#entry)으로 이동한다. 추가 확인 전달 중·이전 확인권 점유·암호 변경 미대사는 1차 자격 입증 후에만 409 OPERATION_PENDING으로 대기한다. 외부 발급 실패는 503, 불명 시 기존 발급을 중복 실행하지 않는다. id나 쿠키 유실 시 03부터 새로 검증하고 새 root 발급 전 기존 점유를 재확인한다.

**실패·수용 조건** 미등록/오입력은 동일 401 CREDENTIALS_INVALID “이메일 또는 비밀번호를 확인해 주세요”다. 발급자 자격 검증 후 확인 대기인 가입 시도 또는 기존 미확인 계정만 409 EMAIL_UNVERIFIED로 확인 안내한다. 403 InactiveUser, 429/503은 공통 규칙을 적용한다. 잘못된 입력·만료 challenge·사용자 취소에서 보호 화면을 열지 않는다. 재시도는 새 자격 검증이며 같은 세션 응답을 재생하지 않는다. 응답 소실 시 현 문맥에서 쿠키가 적용된 근거가 불충분하면 다른 계정 쿠키로 자동 복귀하지 않고 다시 로그인한다. Q-004 공급자·5-3 제한 문맥 및 5-4 접근 조회의 이행이 필요하다. 자격을 증명해도 로컬 연결이 없는 READY/UNKNOWN은 일반 세션을 내주지 않는다. 입증된 원래 가입 절차로 복귀하거나 대사 대기를 안내한다. 409 EMAIL_UNVERIFIED도 제한 자격을 새로 증명하기 전에는 09/13의 접근권이 아니다.

<a id="api-auth-04"></a>
## API-AUTH-04 — 검증된 소셜 자격의 App 세션 교환

- **연결 요구·관계:** [REQ-AUTH-002](../../FUNCTIONAL_SPEC.md#fn-req-auth-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-002) · [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출·책임** User Web의 후속 소셜 복귀 및 기존 교환 소비자. Auth가 외부 주체 검증과 App 자격 발급을 분리한다. **변경** `POST /api/auth/exchange` · `auth.exchange.succeeded` / `auth.exchange.failed`.
- **요청 DTO** AuthExchangeRequest. 현행 ExchangeExternalAuthTokenDto의 DeviceInput + 외부 Authorization 필수. 전환 브라우저는 Origin·[intent](#email-input)가 필수이며 signup이면 가입 의도 헤더도 보낸다. refresh 인증 없음. 예 `{"deviceSlot":"personal_laptop","deviceId":"client-3e49a11d","deviceLabel":null,"replaceExistingDevice":false,"locale":"ko-KR","timeZone":"Asia/Seoul","intent":"login"}`. 현 DTO에는 intent가 없으므로 서버 이행 전 이 필드를 보내지 않는다.
- **성공** 201 body AuthTokenResponse(계약명 AuthExchangeResponse) + refresh 설정. 예 `{"accessToken":"<App자격>","accessTokenExpiresAt":"T","refreshToken":null,"refreshContext":"<세대 선택값>","user":{"id":"U","externalAuthUserId":"<기존 연결의 외부 주체>","name":"한결","email":"member@example.test","platformRole":"USER","status":"ACTIVE","timeZone":"Asia/Seoul","preferredLocale":"ko-KR","countryCode":"KR","defaultCurrencyCode":"KRW","signupLocale":"ko-KR","signupCountryCode":null,"signupTimeZone":"Asia/Seoul","lastLoginLocale":"ko-KR","lastLoginCountryCode":"KR","lastLoginTimeZone":"Asia/Seoul","jobSelectOnboardingCompletedAt":null},"device":{"id":"D","slot":"personal_laptop","label":null}}`. 기존 연결로 로그인한 전환 예시다. 정상 세션만 성공한다. providerUserId는 호환 표시용이고 이번 요청의 자격은 서버가 별도 검증한다.

**현행 추적** [검증기](../../../../BE/src/shared/infrastructure/supabase/supabase-jwt-verifier.adapter.ts)는 서명 키·issuer·audience·sub를 검증한다. provider는 app/user metadata와 providers, 주체는 metadata의 provider_id·sub 또는 외부 sub를 사용한다. 이메일이 있고 확인 플래그를 얻지 못하면 통과할 수 있고 명시적 false면 이메일을 반환하지 않는다. [기존 DB 설명](../../../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/AUTH_USER_SCHEMA.md)의 verified email 문구만으로 소유 증명을 단정할 수 없다. [교환 use case](../../../../BE/src/modules/auth/application/use-cases/exchange-external-auth-token.use-case.ts)는 provider+주체 → legacy 승격 → 삭제되지 않은 동일 이메일의 첫 사용자(createdAt,id 순) 연결 또는 새 사용자 생성 순이다. 기존 연결 로그인도 User.email을 갱신하며 INITIAL_ADMIN_EMAILS에 해당하면 ADMIN을 설정할 수 있다. 목록에서 빠져도 기존 역할을 자동 강등하지 않는다. 기기·세션·발급·me를 repository transaction에 넣지만 초기 공간은 생성하지 않는다. 신규 키 조회가 성공하면 legacy 대조를 건너뛰는 현재 순서도 전환 대상이다. 전환 중에는 기존 권한을 자동 강등하거나 이미 발급한 토큰의 ADMIN 표시를 최신 권한으로 신뢰하지 않는다.

**제안 순서**

1. 후속 브라우저 인증은 취소/오류/만료·재사용 callback을 차단하고 공급자 방식에 맞는 state·nonce·PKCE 및 원래 화면/가입 의도 결합을 확인한다. 브라우저는 임시 상태 검증 후 허용된 복귀만 진행하고 서버는 신뢰 발급자·대상 앱·기한·provider와 안정 주체를 재검증한다. 검증 주체, 재사용 차단 수단과 증명의 전달 위치는 Q-004/027에서 공급자별 확정 전 실연동을 막는다. 요청 intent는 권한 증명이 아니다. 검증을 transaction 밖에서 수행하며 변경 가능한 metadata·동일 이메일·누락된 확인 플래그만으로 계정 연결 또는 ADMIN 부여 금지다. 공급자별 verifier가 신뢰된 서명/서버 조회에서 얻은 issuer·audience·expiry·provider·불변 subject·직접 확인된 이메일을 반환해야 한다. 이메일 비공개/확인값 누락을 true로 합성하지 않는다. 일회 callback 교환 증명과 반복 사용 가능한 외부 bearer의 수명은 다르다. 서버가 원 시도와 일회 처리를 증명할 수 없다면 현 04만으로 callback 재생 방지를 보장하지 않으며 실연동을 보류한다. callback의 임시 code는 교환 전용으로만 처리해 URL에서 즉시 제거하고 returnTo·로그·분석으로 전달하지 않는다.
2. 가입 키가 있으면 같은 의도의 완료·진행 여부를 먼저 검증한다. 완료한 가입 응답을 재생하지 않는다. 별개 로그인에서 검증된 연결은 기존 계정으로만 진입한다. 신뢰된 기존 연결과 legacy 후보를 모두 조회하고 서로 다른 내부 소유자이거나 주체의 의미가 불명확하면 승격하지 않는다. 새 signup 시도에 이미 연결된 주체는 409 SIGNUP_CONTINUE_LOGIN으로 기존 로그인에 안내한다. 미연결 login은 401 CREDENTIALS_INVALID로 안내하고 임의 가입하지 않는다. 명시적 signup만 02의 일반 가입 공동 확정·응답 소실 규칙을 사용한다. 상충하는 기존 연결은 409 OAuthAccountConflict로 중단하고 수동 입력 이메일로 해결하지 않는다. 신규·기존 모두 신뢰 가능한 이메일 확인 근거가 부족하면 422 AUTH_PROVIDER_EMAIL_REQUIRED로 거절하는 안이다. 이미 연결된 주소가 다른 자격과 충돌하면 덮어쓰지 않는다. 검증된 소셜 이메일이 기존 계정에만 맞는 경우도 연결/추가 생성 없이 충돌로 보류한다. 명시적 가입은 같은 키의 진행 중·불일치·완료 유실에 02와 같은 409/503 및 재인증 규칙을 쓴다. intent가 없는 구형 요청은 이행 기간의 검증된 기존 연결로 한정하고 종료 시 거절하는 **비호환 변경**이다. 이 예외는 [기존 세션 유지](#browser-context)와 별개다. 구형 writer는 재가동하지 않는다. 소비자가 새 세대·쿠키·복귀 계약을 읽는다는 입증과 별도 전환 승인 전에는 intent 생략 경로도 닫는다. 구형 신규 생성·이메일 자동 연결·초기 관리자 설정 의존자를 조사해 이행 전 live 전환을 막는다. 명시적인 신규 signup 완료 때 [초기 공간의 두 청구 설정](../DB-SCHEMA/INVOICE_SETTINGS.md#initialization)도 같은 로컬 T에 포함한다. 공급 실패는 완료 T만 rollback하며 원 시도와 외부 확인 결과를 보존한다. 별도 설정 HTTP 호출이나 가입 응답의 설정값은 없다.
3. [저장소](../../../../BE/src/modules/auth/infrastructure/persistence/prisma-auth.repository.ts)는 활성 슬롯을 조회하고 같은 hash이면 마지막 확인·label 갱신, 다른 기기면 허용된 명시적 교체에만 기존 기기와 세션 종료 후 새 기기를 등록한다. 현행은 같은 기기의 유효 세션 행을 재사용해 해시를 교체한다. 제안의 재로그인 대상에서 [07의 미판정·세대 0 기준점](../DB-SCHEMA/AUTH.md#b05-migration)은 제외한다. 07은 신규 로그인이나 기존 세션 종료를 허용하지 않는다. 재사용 가능한 양수 세대라면 [이전 발급 순번을 검사](../DB-SCHEMA/AUTH.md#commit)하고 loginVersion을 높여 서명·본인 조회까지 한 T에서 처리한다. 기존 계정 로그인에는 활성·미삭제 확인 뒤에만 로그인 메타데이터를 기록한다. 기기 교체가 실패하면 기존 세션 회수도 rollback한다. 발급 후 07/NAV-01의 실제 문맥으로 복귀한다. 가입은 02처럼 초기 설정으로 이동하며 04의 기존 user 응답에 없는 업무 소속·회사 설정 상태는 NAV-01에서 읽는다. 추가 확인이 필요한 공급자는 현 04 정상 응답으로 우회하지 않고 5-3과 분기 확정 전 연결을 보류한다.
4. **오류·수용 조건** 현재 bearer 형식은 401, verifier에서 잡는 실패는 502 AUTH_PROVIDER_EXCHANGE_FAILED(error), 이메일을 얻지 못하면 422 AUTH_PROVIDER_EMAIL_REQUIRED(warn)다. “인증을 완료할 수 없어요” 또는 “제공자의 이메일을 확인해 주세요”를 사용한다. 외부 오류를 임의로 401/503으로 재분류하지 않는다. 기기 충돌·비활성은 공통 표 적용. 실패/취소 시 원래 폼과 초점을 복원한다. 전체 문서 이동 후에는 비밀을 복원하지 않고 비밀 아닌 선택 의도·허용 경로만 복구한다. 같은 callback 자동 재송신 금지. 재시도는 새 외부 증명으로 기존 주체를 재확인한다. 중복 주체·legacy 충돌·다른 주체의 같은 이메일·동시 교체·취소 후 지연 성공을 검증한다. 교환 결과를 받지 못했을 때 명시적 가입은 원 시도를 대사하고 기존 로그인은 새 외부 자격으로 재인증한다. 검증되지 않은 callback을 되풀이하거나 현재 쿠키에서 다른 계정으로 복귀하지 않는다.

<a id="api-auth-05"></a>
## API-AUTH-05 — App 세션 갱신

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출·책임** User Web live 세션 복원/갱신. Auth가 현재 refresh 하나를 소모한다. **변경** `POST /api/auth/refresh` · `auth.session.refresh`.
- **요청 DTO** AuthRefreshRequest. 현행 필수 Origin과 고정 이름 쿠키. 전환 예 `Origin: https://app.example.test`, `X-Auth-Context: <세대 선택값>`, `Cookie: sales_b2c_refresh.<세대 선택값>=<현재값>` 모두 필수. body·App bearer·업무 키 없음. [이행 규칙](#browser-context) 적용.
- **성공** 201 JSON AuthTokenResponse(계약명 AuthRefreshResponse) + 교체된 refresh 쿠키. 예 `{"accessToken":"<새 App자격>","accessTokenExpiresAt":"T","refreshToken":null,"user":{"id":"U","externalAuthUserId":null,"name":"한결","email":"member@example.test","platformRole":"USER","status":"ACTIVE","timeZone":"Asia/Seoul","preferredLocale":"ko-KR","countryCode":"KR","defaultCurrencyCode":"KRW","signupLocale":"ko-KR","signupCountryCode":null,"signupTimeZone":"Asia/Seoul","lastLoginLocale":"en","lastLoginCountryCode":"KR","lastLoginTimeZone":"Asia/Seoul","jobSelectOnboardingCompletedAt":null}}`. device는 생략한다.

[현행 use case](../../../../BE/src/modules/auth/application/use-cases/refresh-app-token.use-case.ts)는 Origin 확인 → HMAC으로 ACTIVE 조회 → 회수/만료와 User.status 확인 → ID로 먼저 회전 저장 → 서명 → me 재조회 순이다. 현재 조건에서 동일 해시의 동시 소비, 기기 상태·deletedAt, 서명/조회 실패 시 기존 값 보존은 보장되지 않는다.

**제안** [공동 확정](../DB-SCHEMA/AUTH.md#commit)에서 이전 해시와 현행 자격 조건을 모두 검사한다. 0 세대의 구형 예외를 승인하더라도 교체로 허용 종료 시각을 넘겨 연장하거나 새 세대로 승격하지 않는다. 성공한 한 요청만 같은 세션·loginVersion으로 새 refresh 해시·lastUsedAt·expiresAt과 서명 결과를 확정한다. 0행은 401 Unauthorized로 거절하며 현재 쿠키를 삭제하지 않는다. 로그인·refresh·로그아웃의 순서를 직렬화한다. 재사용 키나 응답 cache·outbox는 없다.

**오류·수용 조건** 쿠키 부재는 controller의 401이 먼저다. 쿠키가 있을 때 Origin 누락/불일치는 **400 InvalidRefreshOrigin**(warn)이고 재시도 루프를 금지한다. 만료·불일치 401과 비활성 403은 현재 요청일 때만 정리한다. 회수·만료로 유효 세션 자체가 없으면 401이 우선이며, 유효 세션에서 계정만 비활성이면 403이다. 한 탭의 동일 문맥 요청은 한 갱신 결과를 공유하고 탭 간에는 [세대 선택](#browser-context)으로 순서를 조정한다. 이미 바뀐 문맥의 실패는 새 자격을 지우지 않는다. 같은 세대라도 이전 갱신 요청의 지연 실패는 최신 성공을 취소하지 않는다. 실패한 일반 GET은 현재 문맥을 재검사하고 한 번만 다시 조회한다. 업무 변경 요청은 자동 재발행하지 않고 해당 계약의 결과 복구를 적용한다. 5xx·파싱 실패·응답 유실은 회전 여부 불명이다. 유효 access의 07 성공은 refresh 보유 증거가 아니다. 자동 반복·이전 해시 복원 없이 새 자격으로 재로그인한다. 성공 후 업무 GET만 실패하면 그 조회만 다시 한다. 두 탭 동시 회전, 서명 실패, 교체/회수 직후, 늦은 401과 쿠키 유실에서 종료된 세션이 살아나지 않아야 한다.

<a id="api-auth-06"></a>
## API-AUTH-06 — 현재 사용자 세션 로그아웃

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출·책임** User Web의 현재 세션 로그아웃. AuthGuard와 Auth application이 bearer의 세션만 회수한다. **변경** `POST /api/auth/logout` · `auth.session.logout`.
- **요청 DTO** AuthLogoutRequest. 예 `Authorization: Bearer <현재 App자격>`. body·세션 ID 직접 입력·refresh cookie·일반 업무 키 없음. 현행 Origin 검사 없음. 전환 브라우저는 허용된 User Origin 필수, 쿠키 이름은 서버가 결정한다.
- **성공** 201 JSON AuthLogoutResponse `{"success":true}`. success는 필수 boolean true다. [동일 속성 쿠키 만료](#transport). 다른 기기, 저장된 업무와 외부 공급자 로그인에는 변경 없음.

[현행 회수](../../../../BE/src/modules/auth/application/use-cases/logout.use-case.ts)는 CurrentUserContext.sessionId로 REVOKED·revokedAt을 기록하고 해시를 남긴다. 제안은 소유자·세대 재검사, [발급 차단 순번](../DB-SCHEMA/AUTH.md#commit) 갱신·해시 제거와 회수를 한 T에 둔다. 05가 먼저라도 같은 세대는 회수하고 06이 먼저면 05가 새 자격을 발급할 수 없다. 재로그인 세대가 다르면 401로 거절하고 새 쿠키를 지우지 않는다. 이미 종료된 세션은 재전송해도 종료 상태이며 guard 401이 가능하다. 다른 기기 회수나 신규 행·outbox 없음.

**FE·수용 조건** 클릭 즉시 세대를 높이고 갱신/07 결과·보호 캐시·표시 상태를 무효화한다. 회수용 현재 bearer만 해당 호출에 한시적으로 전달한다. 현재 세대 401/403도 로컬 정리를 유지한다. 전송 실패·만료 bearer·응답 유실은 “이 화면에서 로그아웃했어요. 서버 로그아웃은 확인하지 못했어요”로 구분한다. 서버 성공을 단정하거나 새 사용자 자격으로 이전 요청을 반복하지 않는다. 회수 불명 시 자동 복원 차단과 세션 잔존의 처리 정책은 Q-004에서 만료/재인증과 함께 확인한다. 늦은 05·07로 화면이 복구되지 않고 새로 로그인한 계정의 자격을 지우지 않는지 검증한다. Admin의 로컬 로그아웃은 이 요청을 보내지 않는다.

<a id="api-auth-07"></a>
## API-AUTH-07 — 현재 사용자 확인

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003) · [REQ-NAV-001](../../FUNCTIONAL_SPEC.md#fn-req-nav-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-001)
- **호출·책임** User Web 본인 확인·세션 복원·초기 진입. AuthGuard → Auth의 본인 조회와 User 공개 조회. **재사용** `GET /api/me` · `auth.me.read`.
- **요청 DTO** AuthMeRequest. 예 `Authorization: Bearer <App자격>`. body·쿠키 인증·대상 사용자 지정 없음.
- **성공** 200 JSON [MeResponse](#session-response). 쿠키 변화 없음. 예시는 아래와 같다.

```json
{"id":"U","externalAuthUserId":null,"name":"한결","email":"member@example.test","platformRole":"USER","status":"ACTIVE","timeZone":"Asia/Seoul","preferredLocale":"ko-KR","countryCode":"KR","defaultCurrencyCode":"KRW","signupLocale":"ko-KR","signupCountryCode":null,"signupTimeZone":"Asia/Seoul","lastLoginLocale":"en","lastLoginCountryCode":"KR","lastLoginTimeZone":"Asia/Seoul","jobSelectOnboardingCompletedAt":null}
```

[현재 resolver](../../../../BE/src/modules/auth/application/use-cases/resolve-current-user.use-case.ts)는 JWT·세션 소유/활성/회수/기한과 계정 상태를 검사한다. [GetMe](../../../../BE/src/modules/auth/application/use-cases/get-me.use-case.ts)는 다시 본인·활성을 확인한다. 제안은 동일 읽기에서 세대·기기·삭제 조건까지 대조한다. 조회 전용이며 자격 발급·저장 transaction·중복 키·outbox가 없다. 응답과 요청 계정이 다르면 기존 계정 화면에 적용하지 않는다.

**수용 조건** 401은 유효한 현행 User 문맥에서만 05를 한 번 조정하고 실패하면 로그인으로 복귀한다. 403은 접근을 중단하고 5xx는 본인 조회만 재시도한다. 로그아웃 중에는 갱신하지 않는다. 성공해도 [NAV-01](NAV_API.md#api-nav-01)의 accountId·공간·소속·역할·프로젝트 범위·회사 설정 결과를 확인하기 전 업무를 열지 않는다. 소속 없음/회수 시 빈 권한을 Owner로 보충하지 않는다. 무소속·직접 거절·읽기 실패는 [현재 문맥](NAV_API.md#api-nav-01)의 서로 다른 응답을 따른다. 기존 nullable 계정값은 5-7의 개인 편집본과 분리하고 언어 이행은 [전환 조건](SETTINGS_API.md#personal-legacy)을 따른다. 예상 계정·열린 소속·문맥 세대와 응답을 비교한다. 권한 없음과 조회 장애를 구분하고 07 성공 후 NAV 실패는 NAV만 재조회한다.

<a id="api-auth-08"></a>
## API-AUTH-08 — 관리자 자격 확인

**격리 계약 confirmed · 2026-12-31 KST · 7-08 서버 / 7-09 Admin Web**. 사용자가 [B06-D1 ①](../../OPEN_QUESTIONS.md#b06-decisions)을 승인했다. 기존 이름·경로를 사용하는 합성 자료 전용 송수신 한 쌍, 이 절의 읽기·전송 예외와 [A1~A8](../PLANNING-REVIEW.md#b06-gate)만 확정한다. [기존 공통부](COMMON.md#b04-http)는 명시한 예외 밖에서 그대로 적용한다. 구 경로와 제품 자격 발급·권한 부여·전환, User 앱과 다른 API는 승인 대상에서 제외한다. [08·09 격리 구현](../../EXECUTION_PLAN.md#stage7-b06-implementation)과 [A8-U 사용자 검수 통과](../../EXECUTION_PLAN.md#stage7-b06-a8-user)는 합성 자료 범위에 한한다. 실제 개방은 별도 승인 대상이다.

- **연결 요구·관계:** [REQ-ADM-001](../../FUNCTIONAL_SPEC.md#fn-req-adm-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-adm-001) · [REQ-ADM-002](../../FUNCTIONAL_SPEC.md#fn-req-adm-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-adm-002)
- **호출·책임** 별도 Admin Web 로그인·재시도. AuthGuard + AdminGuard → Auth의 현재 관리자 자격 조회. 소비자는 Admin Web 하나다. **재사용** `GET /admin/api/me` · `auth.admin.me.verify`.
- **요청 DTO** AuthAdminRequest. 예 `Authorization: Bearer <관리자 App자격>`. 입력을 trim한 뒤 비어 있으면 요청하지 않는다. body·refresh·사용자 지정·업무 키 없음.
- **성공** 200 JSON [AdminMeResponse](#session-response) `{"id":"10000000-0000-4000-8000-000000000008","externalAuthUserId":null,"name":null,"email":null,"platformRole":"ADMIN","timeZone":"Asia/Seoul","preferredLocale":"ko-KR","countryCode":"KR","defaultCurrencyCode":"KRW"}`. 쿠키 변화 없음. 자격 확인만 하며 쓰기 transaction·outbox·새 운영 기능 없음.

**현재** [관리자 로그인](../../../../FE/admin-web/src/pages/login/index.tsx) → [인증 provider](../../../../FE/admin-web/src/features/auth/auth-provider.tsx) → [별도 client](../../../../FE/admin-web/src/lib/admin-api-client.ts)는 모듈 토큰을 먼저 지정하고 JSON을 AdminMe로 단언한다. 비정상 status는 일반 Error다. 서버 [AdminGuard](../../../../BE/src/shared/presentation/guards/admin.guard.ts)는 요청 문맥의 플랫폼 ADMIN을 확인한다. [controller](../../../../BE/src/modules/auth/presentation/http/me.controller.ts)는 GetMe 재조회 후 ADMIN 상수를 넣는 mapper를 사용한다. guard 이후 역할 변경 가능성을 고려해 응답을 만드는 시점에도 같은 활성 계정·세션·역할을 한 조회로 검증한다. Owner 지위만으로 통과할 수 없다. 다른 보호 API도 독립적으로 검사한다.

### 요청과 현재 권한 · 격리 범위

1. **AuthAdminRequest**. [전송표](#transport)의 고정 GET 한 경로만 등록한다. path 변수·query·본문은 없다. 입력값에 제어문자가 있으면 공백 제거 전에 거절한다. 앞뒤 공백 제거 후 토큰 원문 하나만 `Authorization: Bearer <App자격>`으로 보낸다. 공란·내부 공백·제어문자·접두어 중복은 FE 송신 0회다. 브라우저가 입력 전에 제거한 문자의 검출은 주장하지 않는다. 서버는 [단일 Bearer 검사](COMMON.md#b04-http)를 별도로 수행한다. scheme은 대소문자 무관, ASCII 공백 한 칸 뒤 토큰 한 개만 받으며 토큰의 대소문자는 보존한다. Content-Type은 새 client가 생략한다. 구 소비자의 단일 application/json(대소문자 무관, charset 생략 또는 UTF-8) 헤더만 무본문에 허용한다. 객체·공백 한 바이트도 거절한다. 무본문 GET의 Content-Encoding은 생략한다. X-Request-Id만 선택이며 브라우저는 생략한다. 소속 두 헤더·의도 키·X-Auth-Context·proof·기타 업무 헤더는 금지한다.
2. **출처**. Admin 허용 목록에만 정확히 일치하는 Origin으로 제한한다. User 목록을 합치지 않는다. 누락은 허용한 동일 출처 GET의 [대상과 브라우저 문맥](COMMON.md#b04-http)이 함께 검증될 때만 허용한다. OPTIONS는 Admin 출처·GET·Authorization/Content-Type/X-Request-Id 중 요청한 이름만 대조해 204 무본문, 자격 검사·조회 0회다. 허용한 본 요청의 오류까지 정확한 Allow-Origin, Vary와 X-Request-Id 노출을 적용한다. credentials omit, Allow-Credentials·Set-Cookie 없음. [격리 표본 한도](../PLANNING-REVIEW.md#b06-gate)는 별도 주입한다. 쿠키를 읽어 인증·회전하거나 bearer 부재를 보충하지 않는다. Authorization의 외부·제한 자격과 User 화면의 저장 상태는 사용할 수 없다.
3. **인증과 인가**. 서버는 [App JWT 조건](#transport)에 맞춘 서명·알고리즘·발급자·대상·sub와 sessionId(UUID)·iat/exp(UTC 초)·loginVersion(1~2147483647 정수)을 검증한다. 요청의 계정·세션·로그인 세대·기한을 신뢰 문맥으로 고정한다. 격리 전용 키와 사전 지정한 HS256·issuer·단일 audience만 사용한다. 문자열 숫자·누락·자동 변환 없이 두 시각은 안전한 정수, `0 ≤ iat ≤ 현재 UTC 초 < exp`여야 한다. 설정이 없으면 조립하지 않는다. 구형 무세대·0·로컬 목 자격은 거절한다. 토큰 속 역할로 현재 DB 판정을 대체하지 않는다. 계정·세션·활성 기기 귀속과 플랫폼 ADMIN을 검사하고 **반환 직전** [동일 조회](../DB-SCHEMA/AUTH.md#b06-read)로 다시 판정한다. Owner라도 USER면 거절하며 소속 없는 ADMIN은 통과할 수 있다. 이 응답으로 소속·파일·다른 API 접근권을 발급하지 않는다.
4. **응답**. 정확히 200과 UTF-8 application/json의 단일 객체. 위 아홉 키 전부 필수, 추가·중복·누락·자동 변환 금지. id는 내부 UUID 문자열, platformRole은 문자열 ADMIN, externalAuthUserId·name·email만 문자열 또는 null, 나머지 네 설정은 공백만으로 이뤄지지 않은 문자열이다. [필드 원천](#session-response)을 따르며 status·세션·토큰·권한 증거는 보내지 않는다. 수신자는 전체를 검증한 뒤 표시용 값만 사용한다. 응답의 계정은 서버가 검증한 sub와 일치해야 한다. FE는 토큰 해석으로 동일인을 추측하지 않고 현재 시도에 귀속된 응답만 받는다.
5. **호환**. 경로·성공 키는 유지하나 세대 필수화, 출처 제한과 오류 외피는 호환을 깰 수 있다. 구 서버/구 앱은 기존 경계에 남겨 둔다. 새 서버/새 앱을 명시적으로 조립하며 한쪽만 전환하거나 실패 후 구 서버·느슨한 decoder로 재시도하지 않는다. 새 조립을 닫아도 거절한 자격을 구 경로로 재허용하지 않는다. [구현·전환 조건](../../BE-TODO/DB-SCHEMA.md#b06-server)과 [Admin 수명](../../FE-TODO/README.md#b06-screen)을 함께 적용한다.

<a id="b06-errors"></a>
### 08 오류·관측과 재시도 · 격리 confirmed

[공통 순서](COMMON.md#b04-http)에서 먼저 실패한 단계로 끝낸다. 05의 쿠키 선검사 예외는 없다. 다음은 **격리 범위**의 고정 status와 error다. [공통 판독](COMMON.md#b04-result)에 따라 JSON 객체의 `statusCode`(HTTP와 같은 정수)와 `error`(단일 문자열) 두 키만 허용한다. HTTP 자체가 성립하지 않거나 CORS가 응답을 가리면 status를 추측하지 않는다.

본 요청은 정확한 경로·method → 출처 → 필수 Authorization의 중복·쉼표 병합(401) → 나머지 금지·중복 헤더(400) → 본문 존재(400) → 구 매체 표기(415) → 원시 query(400) → 단일 Bearer 부재·문법과 자격·권한 → 의미상 불허 query 순이다. 헤더 도착 순서로 판정을 바꾸지 않는다. 예를 들어 금지 헤더와 **누락**은 400, 금지 헤더와 **중복 Authorization**은 401이다. 자동 HEAD는 404에 본문을 보내지 않는다. 사전 요청은 [공통 절차](COMMON.md#b04-http)로 별도 종료한다. 사전 허용은 본 요청의 자격을 보증하지 않는다.

| 상황과 우선순위 | HTTP / error | Admin 처리 | 종료 수준 |
| --- | --- | --- | --- |
| 미등록 본 경로·method·자동 HEAD / 허용되지 않은 Origin | 404 NOT_FOUND / 403 FORBIDDEN | 보호 화면을 닫고 경로·출처 설정 안내. 계정 존재 판단 금지 | warn |
| 그 밖의 중복·금지 헤더(Content-Encoding 포함), 본문, 원시 query 오류 / 허용되지 않은 구 매체 표기 | 400 VALIDATION_FAILED / 415 UNSUPPORTED_MEDIA_TYPE | 요청 형식 안내. 단일값 중복과 본문 유무를 매체보다 먼저 검사 | warn |
| Bearer 중복·없음·형식/서명/귀속/세대 오류, 회수·무효 / 검증한 세션 만료 | 401 AUTH_REQUIRED / 401 SESSION_EXPIRED | “토큰을 확인해 주세요”와 재입력. JWT도 만료되면 AUTH_REQUIRED 우선. 유효 JWT와 귀속·세대가 일치하는 미회수 세션의 기한만 지났을 때 SESSION_EXPIRED | warn |
| 유효 세션의 비활성·삭제 계정 / 활성 계정의 비ADMIN | 403 InactiveUser / 403 ADMIN_FORBIDDEN | 이용 제한 / “관리자 권한이 필요해요”. 보호 자료 제거 | warn |
| Guard 통과 후 의미상 불허 query / 반환 직전 조건 변경 | 400 VALIDATION_FAILED / 위 401 → 비활성 403 → 역할 403 순 | 현재 시도의 자격·입력 제거, 재확인 전 접근 금지 | warn |
| 일시 조회 실패·응답 전 읽기 시간 소진 / 미등록 예외·서버 직렬화 오류 | 503 READ_FAILED / 500 INTERNAL_ERROR | 확인 실패 안내, 사용자가 명시해 다시 확인 | error |
| 연결 중단·취소, 잘못된 응답·미허용 status | 수신 결과 불확실 또는 계약 위반 | 이전 시도는 표시 0, 현재 시도는 닫고 안전한 안내만 표시. 편집·이탈 취소는 안내 없이 정리 | 서버 송신 중단 warn, 수신 실패를 서버 판정으로 추정하지 않음 |

- **기존 오류와 구분**. 구 필터와 AdminGuard의 403 `{"statusCode":403,"error":{"code":"ADMIN_FORBIDDEN","message":"관리자 권한이 필요해요"}}`, Nest 401과 DomainError의 Unauthorized·InactiveUser는 기존 경로에 남긴다. 격리안의 역할 거절은 `{"statusCode":403,"error":"ADMIN_FORBIDDEN"}`, 잘못된 자격은 `{"statusCode":401,"error":"AUTH_REQUIRED"}`다. 같은 403이라도 Origin 거절을 권한 부족으로 표시하지 않는다. 미등록 조합·HTML·손상 본문은 안전한 일반 실패다.
- **재시도 예**. A의 401 → 현재라면 입력·자격·표시 제거 → 사용자가 새로 입력한 B의 GET 한 번 → 위 200일 때만 `/`로 이동한다. A가 늦으면 B에 대한 삭제·알림·이동은 모두 0이다. 자동 갱신·자동 재송신·User logout 호출 없음. 취소나 응답 소실로 서버 회수를 주장하지 않는다.
- **조회 R · transaction 없음**. 최종 RC 단일 SQL 기준이다. [여러 문장이 필요할 때](../../BE-TODO/DB-SCHEMA.md#b06-server)만 보호 조회 transaction이 필요하다. 실패 시 해당 읽기를 중단하고 전체 응답을 버린다. 변경 모델·쓰기 rollback 대상·원장·멱등 키·outbox·외부 호출·필수 전이 사건은 없다. Admin은 Query 캐시를 만들지 않는다.
- **구조화 로그**. 진단은 읽기 transaction에 포함하지 않는다. 전송 종료 사건 한 건은 [공통 관측](COMMON.md#b04-result)의 정상 log/거절·중단 warn/실패 error로 기록한다. `auth.admin.me.verify`는 Auth의 고정 event key다. 업무 판정은 성공 log·인증/권한 거절 warn·내부 장애 error로 구별한다. Guard 이전에 끝난 요청의 업무 성공을 기록하지 않는다. 서버 UUID·단계·안전한 결과 코드·경과를 연결한다. 인증 성공 뒤 진단에 필요한 내부 사용자 ID만 C09의 별도 허용 범위에서 쓰고 계정 원문·메일·외부 ID·원문 경로/헤더·입력·응답·예외/stack을 로그·분석·APM에 남기지 않는다. 오류·성공 모두 no-store다. 추적값이 없거나 유효하지 않으면 그 값만 버린다. 그 이유로 유효한 본문을 폐기하거나 재전송하지 않는다.

[Q-028 현행 위험과 수용 시험](../PLANNING-REVIEW.md#b06-gate) · [시도·복귀·로그아웃 판정](../../FE-TODO/README.md#b06-screen). 계약 검토만으로 제품의 경합이 해소되지는 않는다.

<a id="entry"></a>
## 5-2 화면 적용과 후행 검증

| 관련 요구 | 후속 구현·수용 기준 |
| --- | --- |
| REQ-QUA-001·007 | User의 한국어 기본·일본어·영어에서 입력/초점/선택을 유지한다. 조합 중 제출·중복 클릭을 막고 키보드·좁은 화면·다이얼로그 복귀를 검증한다. 기존 BE의 ja → ko-KR fallback으로 FE 선택을 덮지 않는다. ja 저장·응답 소비자 변경은 5-7에서 구분한 후속 이행 과제다. Admin 언어 확대 없음 |
| REQ-QUA-002·003·005 | User의 entry lifetime·revision·Abort와 live 자격 세대를 구분한다. 입력 수정/이탈/문맥 변경 시 이전 요청의 결과·오류·pending·이동을 폐기한다. 같은 화면 오류는 일반 입력을 유지하고 성공/문맥 종료 시 비밀번호를 지운다. 저장된 계정은 새 로그인으로 조회하며 mock 메모리 초기화를 서버 삭제로 옮기지 않는다 |
| REQ-QUA-004·008·009 | User mock/live와 Admin의 자격·provider·캐시를 분리한다. 비밀은 URL·영속 web storage·query key·분석 로그에 넣지 않는다. 07/08의 본인 조회로 업무/파일 접근을 부여하지 않는다. 5-5에서 파일별 권한을 다시 확인한다 |
| REQ-QUA-006·010 | TTL과 회수·로그인 시각은 UTC 순간이다. 표시 언어가 기존 업무 통화·날짜를 바꾸지 않는다. 장애 추적·복구 시간·브라우저 안정성은 Q-026 실행 전 미확인 |
| REQ-QUA-011·012 | 안내/목 성공·공급자 접수·실제 인증·내부 확정을 구분한다. 가입으로 외부 메일·결제·공개 선택 상품 구매를 확정하지 않는다 |

[복귀 함수](../../../../FE/user-web/src/features/preview/model/preview-return-path.ts)는 `/app` 경계와 동일 origin을 확인하고 역슬래시·잘못된 경로 인코딩·탈출을 거절한다. 현재 FE는 유효 경로의 ID 대소문자·query·hash를 보존하며 기본은 `/app`이다. live 초대 복귀는 [NAV-01](NAV_API.md#api-nav-01)처럼 검증한 두 ID만으로 앱 경로를 재구성한다. 초대 복귀는 로그인·추가 인증·온보딩 전에 query·hash를 제외하고, 인계 자격은 복귀 주소와 공개 선택 상태에 넣지 않는다. 이메일 로그인은 필요한 추가 인증 뒤 NAV-01을 따른다. 초기 미완료면 `/onboarding` 후 검증된 returnTo가 우선이고 대시보드에서 유효한 공개 선택을 명시적으로 이어간다. 로그인 시 이미 완료면 유효한 공개 선택이 있을 때 `/auth/continue`, 그 외에는 허용 목적지다. 인증 중 취소와 이미 확정된 가입/회수의 취소를 구분한다. mock의 actorId와 live 계정/소속 매핑은 분리한다.

5-3은 [09~13](#challenge-wire)과 [본인 삭제 요청 확인](SETTINGS_API.md#api-settings-12)을 소유한다. 5-4는 일반 가입 초기 공간, 초대 신규/기존 수락, 소속 회수와 NAV-01을 소유한다. 5-6은 회사 설정 완료 판정, [5-7](../DB-SCHEMA/USER_SETTINGS.md#boundary)은 표시 프로필과 로그인 주소를 분리하고 신규 계정 확정에서만 초기값을 복사한다. [미결](../../OPEN_QUESTIONS.md#auth-5-2)과 코드 이행·실행 검증이 남아 있다. 5-5와 인증된 모든 업무는 검증된 계정·세션·세대를 받아 소속·프로젝트·대상별 권한을 다시 확인한다. 외부 주체, 이전 화면의 Actor, ADMIN 값은 파일이나 업무의 접근 근거가 아니다. 5-6은 대상 공간이 지정된 설정 완료 결과, 5-7은 기존 표시값과 언어의 읽기/변경 경계만 소유한다.

**5-4 연결**. [초대 04](TEAM_API.md#api-team-04)의 기존 계정은 이 문서의 03·04(login)·12 완료 뒤 App 자격으로 수락한다. 일반 가입 02·09로 초대용 Owner를 만들지 않는다. 신규 초대 가입의 세션에만 정상 세대 쿠키 규칙을 확장하며 이때 onboardingRequired=false는 해당 초대 공간에 한정한다. 일반 03·12의 설정 안내값은 다른 공간으로 이월하지 않고 [NAV-01](NAV_API.md#api-nav-01)로 확정한다. AUTH-04의 AuthTokenResponse는 workspaceId·onboardingRequired를 제공하지 않는다. 04는 user.id를 확인하고 공간 미지정 NAV로 진입한다. 일반 소셜 signup은 최초 공간 하나만 공동 생성한다. jobSelectOnboardingCompletedAt으로 회사 설정을 추론하지 않는다.

<a id="challenge-wire"></a>
## 5-3 소유 구간 · 09~13 제한 자격과 결과 복구

**draft · 별도 검토·보완 완료**. [저장·경합 정본](../DB-SCHEMA/AUTH.md#challenge-storage) · [미결](../../OPEN_QUESTIONS.md#auth-5-3). [설정 12](SETTINGS_API.md#api-settings-12)는 정상 App 자격과 본인 재확인이 필요한 별도 명령이다. 현행 User Web은 [목 저장소](../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts)와 [경로 이탈 처리](../../../../FE/user-web/src/app/layouts/route-frame.tsx)를 쓴다. BE의 외부 JWT 교환·refresh·로그아웃에는 아래 동작이 없다. 신규 adapter 도입 전에는 실제 발송·비밀번호 교체·세션 발급을 했다고 안내하지 않는다.

**호환과 전환**. 6개 모두 기존 BE에 없는 경로여서 기존 HTTP 소비자의 필드나 POST 201을 바꾸지 않는다. 02·03 제한 분기와 해당 FE adapter는 함께 전환해야 한다. 12의 응답 정정과 13의 교체·대기 상태 추가는 4단계 draft 대비 변경이다. 기존 목 store의 객체·미완료 계정·코드·router state를 실자격으로 변환하지 않는다. 미지원 환경은 live 성공을 표시하지 않고 기존 안내로 복귀한다. 목록·검색·페이지 계약은 없다.

### 09~13 공통 요청·응답 제안

| 항목 | 실제 전송과 검증 |
| --- | --- |
| 대상 | User Web 전용. 10은 공개(P), 나머지는 제한 문맥(S)이다. Auth application이 조정한다. ADMIN·Owner·일반 App bearer·refresh·X-Auth-Context는 이 권한을 대신하지 않는다. 본인 계정/주소·역할·기기·완료 여부·만료·실패 횟수·순번은 요청으로 받지 않는다 |
| path·query | 10 외에는 challengeId 필수. 서버 발급 UUID 문자열 한 개, AuthChallenge.id와 대응한다. ch_7 등 예시는 축약이다. query는 13의 purpose 외 없음. GET body 없음 |
| POST | Content-Type application/json 객체, 아래 각 요청에서 해당 분기의 필드만 필수. ?는 누락 가능. 별도 표시 외 null·빈 값·공백뿐인 값·타입 변환·다른 분기 필드·중복 키 금지. 비밀은 변형 없이 검증한다. [전송 규칙](#transport)의 Origin·X-Request-Id 처리에 더해 Idempotency-Key UUID v4 한 개 필수. 사용자 제출마다 새 키, 불명인 같은 제출만 같은 키를 쓴다 |
| 응답 | 모두 명시 HTTP status와 JSON 본문. 성공 예시의 키·타입은 필수이며 null은 명시한 곳만 허용한다. T는 UTC ISO 문자열이다. 완료 전 202는 10 접수에만 사용한다. 다른 확정 대기는 409 CHALLENGE_PENDING. 비밀 응답 저장·재전송 금지 |
| 브라우저 | POST마다 허용 User Origin의 정확 일치, JSON 및 명령 키 검사. 쿠키 경로는 credentials include, 10·11과 13 복구는 omit. 13은 동일 출처 또는 허용 User 출처만 읽게 하고 교차 출처 Origin을 검사한다. 13에서 Origin 생략은 동일 출처임이 검증되는 읽기만 허용한다. 타 출처·null은 임의 허용하지 않는다. CORS는 목적에 필요한 GET/POST 및 Content-Type·Idempotency-Key·X-Request-Id·X-Challenge-Proof만 경로별 허용하고 필요 시 credentials 허용. OPTIONS는 인증·소모 없음. 허용 목록·Vary·CSRF 조건은 [5-2 전송](#transport) 적용 |
| 응답 보안 | 성공·오류 모두 Cache-Control: no-store. 신뢰한 UUID 또는 서버 재생성 X-Request-Id와 제공 가능한 공통 Retry-After만 Access-Control-Expose-Headers로 노출한다. FE에서 헤더를 못 읽어도 성공 판정을 번복하지 않는다. Set-Cookie를 JS로 검사하지 않는다. 로그에 URL 원문·식별자·헤더·주소·입력·외부 메시지를 넣지 않는다 |

**제한 자격 전달**은 다음 조건을 모두 만족하는 공급자/브라우저에서만 허용하는 제안이다.

1. 02 확인 대기 또는 03 추가 인증 분기는 발급이 준비된 뒤에만 기존 limitedChallenge와 별도로 `oh_limit.<rootId>` 쿠키 하나를 설정한다. 서버 난수 32바이트의 base64url(패딩 없이 43자), Domain 생략(host-only), Path=/api/auth, Secure, HttpOnly, SameSite=Lax, Max-Age는 contextExpiresAt까지 남은 초를 내림한다. 해당 root의 정확한 이름 하나와 목적·문맥 HMAC을 검사한다. 중복 이름·누락·기한 초과는 거절한다. 같은 사이트 HTTPS를 전제하고 교차 사이트가 필요하면 Q-004에서 재확인한다. 임의의 다른 쿠키를 순회해 사용하지 않는다. 발급 쿠키가 유실되면 기존 02 키나 03 주소만으로 재발급하지 않는다. 원시도 대사 및 새 자격 검증이 필요하다. 과거 문맥 쿠키의 개수·길이와 브라우저 퇴출 시 안전한 복귀도 통합 검증 대상이다. 남은 초가 1 미만이면 제한 성공을 내지 않는다. 발급 전 현재 전송량과 신규 헤더 크기를 확인하고 허용 예산 초과 시 503으로 중단한다. 브라우저 전체 쿠키 수는 서버가 알 수 없으므로 누락·퇴출 시 인증을 다시 시작한다. 프록시의 요청 거절(431 포함)도 미확정으로 다룬다. 다른 root나 세대의 쿠키를 일괄 정리하지 않는다.
2. 12 교체는 root와 쿠키를 유지하며 직전 코드만 무효화한다. 09 confirm·12 verify 성공 또는 명시 취소 때 그 root만 같은 속성으로 Max-Age=0 처리한다. 서버에서 종결되면 남은 쿠키로 재확정할 수 없다. 응답 소실로 쿠키가 남으면 원래 기한 안에 13으로 상태만 확인한다. 이미 삭제되었으면 정상 로그인/새 시작으로 복귀한다. 앱 refresh는 09·12의 정상 세션 성공에서만 [세대별 규칙](#browser-context)으로 설정한다. 오류·조회·10·11에서 쿠키 변경 없음. 오래된 id의 취소가 현 세대 또는 새 계열에 영향을 주어서는 안 된다. 이전 id에 후속이 있으면 409 CHALLENGE_REPLACED를 반환하고 Set-Cookie를 보내지 않는다.
3. 09 confirm은 같은 브라우저 제한 문맥과 **추가로** 공급자의 주소 소유 proof가 필요하다. 11은 별도 복구 proof 필수다. 외부 adapter가 서명·신뢰한 발급자/대상·목적·해당 발급 작업·주체·시각·미사용 조건을 검증한다. proof는 공급자 규격의 비어 있지 않은 불투명 문자열, 공백·제어 문자·중복 전달 금지, 크기·형식·시계 허용치는 공급자 명세 확인 전 개통 보류다. 13의 비소모 조회권과 변경권을 구분한다.
4. 공급자에서 검증 가능한 안전한 채널로 challengeId와 일시 증명을 현재 화면 메모리에 인계할 수 있어야 한다. 예를 들어 출처와 수신 창·시도 nonce를 검증한 일회 전달을 지원할 때만 채택한다. OneHand URL·query·fragment·브라우저 history/state·로컬 저장소에 증명을 두지 않는다. 진입 화면은 Referrer-Policy: no-referrer, 분석·제3자 자원·자동 제출 제외. 메일 열기·프리뷰 GET으로 소비하지 않는다. 실제 인계/발송 주체·재진입·일회 소비·결과 대사 지원은 Q-004/027이다. 별도 callback 서버가 필수로 판명되면 해당 계약과 대응표를 다시 검토한다. 09는 02에서 보관한 id와 공급자 원작업 결합값이 일치해야 한다. 10은 별도 화면 식별값을 공개하지 않으므로 11 진입 시 외부가 해당 발급의 id와 증명을 안전하게 전달할 수 있어야 한다. 임의 창 메시지·메일 주소·이전 방문 데이터로 보충하지 않는다.

<a id="challenge-errors"></a>
### 공통 오류·관측과 FE 적용

[오류 형식](#auth-errors)을 적용한다. 예 `{"statusCode":409,"error":"CHALLENGE_PENDING","retryable":false}`. 신규 오류를 presentation 매핑에 추가하고 기존 필터의 미등록 오류·중첩 오류를 그대로 노출하지 않는다. 인증 전에는 대상별 원인을 구분하지 않는다. 09~13 및 SETTINGS-12의 500 후보는 C05의 INTERNAL_ERROR다. 기존 01~08과 현행 필터의 InternalServerError도 전환 중 FE가 안전한 내부 장애로 해석한다. 로컬 오류를 공급자 거절이나 저장 실패로 추정하지 않는다.

| status · error 후보 | FE 동작·노출 범위 | 로그 |
| --- | --- | --- |
| 400 ValidationError / 415 UNSUPPORTED_MEDIA_TYPE | JSON·입력 필드·필수 키/형식·매체 확인 후 첫 오류로 포커스 복원. 수정 전 재전송하지 않는다 | info |
| 400 CAPTCHA_INVALID | 10의 공통 검증만 다시 수행하며 주소 존재와 무관하게 응답한다 | warn |
| 403 AUTH_ORIGIN_DENIED | 허용된 화면에서 다시 시작. 공급자 원문 숨김 | warn |
| 401 CHALLENGE_UNAVAILABLE | 없는 대상·잘못된 목적·문맥 없음·타인·회수·무효 복구 자격에 같은 “인증을 다시 시작해 주세요”. 공통 App 로그아웃 interceptor로 보내지 않는다 | warn |
| 400 PROOF_INVALID / FACTOR_INCORRECT / WEAK_PASSWORD | 유효한 제한 문맥이 있는 경우에만 증명·코드·강도 안내. 입력 수정 후 새 명령 | warn |
| 409 CHALLENGE_EXPIRED / CHALLENGE_USED / CHALLENGE_CANCELLED / CHALLENGE_REPLACED | 상태 조회권이 있을 때만 만료·완료·취소·교체를 구별한다. 새 시작/로그인 또는 현재 세대 확인 | info |
| 409 CHALLENGE_PENDING / INTENT_CONFLICT / AUTH_ATTEMPT_STALE | 제한 명령의 처리 중·결과 불명은 13 우선, 다른 입력 재사용 또는 오래된 발급은 중단. 같은 키로 새 비밀 검증 금지 | info, 대사 불능은 error |
| 429 CHALLENGE_LIMITED | “잠시 후 다시 시도해 주세요”. 제공 시 Retry-After 정수 초를 반영한다. 읽기 불가 시 공통 안내만 하고 자동 재제출하지 않는다. 10은 계정별 차이를 내부에서만 적용 | warn |
| 503 AUTH_UNAVAILABLE / 500 INTERNAL_ERROR | 일시 장애/내부 실패. 접수 여부가 불명인 POST를 자동 반복하지 않는다. 13 실패는 무효 자격으로 단정하지 않는다 | error |

- 각 절의 event key와 result를 분리하여 application logger port에 구조화한다. C09의 후보 표기 대신 5-2와 같은 고정 키를 쓴다. 성공·재수신은 info, 거절·실패는 위 수준, 13 정상 상세 추적은 debug로 제한한다. requestId·단계·결과·재시도 가능 여부·안전한 코드·지연시간(ms)·허용된 공급자 종류만 남기고 proof/코드/비밀번호·쿠키·상관 키·외부 참조·개인정보는 제외한다. 인증 거절·권한 거절·외부 실패·내부 T 실패를 업무 동작별로 분류하고 성공은 commit 이후 기록한다. 필요한 본인 추적은 접근을 통제한 보안 이력에서만 한다. 공급자 호출은 T 밖, 검증·전달·대사는 Auth의 별도 port, 도메인/응용에는 HTTP·Prisma·Supabase 타입을 노출하지 않는다. [저장 순서](../DB-SCHEMA/AUTH.md#challenge-commit)와 5-2의 한국어 역할/API/기능/번호 주석 기준을 6개 계약에 적용한다.
- 계층별 책임은 controller의 경로·헤더·DTO·쿠키 변환 → Auth application의 목적/권한·공개 port·transaction 조정 → domain의 전이 불변식 → infrastructure의 구현으로 구분한다. 후속 구현에서 class/interface `// 역할 : ...`, controller method `// API : ...`, 내부 함수 `// 기능 : ...`, 주요 흐름 `// 1. ...`·`// 2. ...`로 책임과 처리 이유를 한국어로 설명한다. 단순 함수명 번역은 제외한다.
- [인증 진입](../../../../FE/user-web/src/features/mock-auth/hooks/use-auth-entry.ts)의 방문 수명과 요청 세대, 모드·계정·세션·작업공간·목적·현재 id를 제출 시 고정한다. 동일 제출은 한 번만 허용하고 IME 조합 중 제출을 막는다. 수정·언마운트·문맥 변경 시 이전 성공·실패·finally가 새 화면·pending·포커스를 변경하지 못하게 한다. 정상 성공은 자신이 확정한 새 세대만 적용한다. 언어 전환은 같은 초안·문맥을 유지하고 ko/ja/en 안내와 오류만 다시 표시한다. 접근성은 오류·전환 상태 읽기, 키보드와 좁은 화면에서 제출/취소/재요청 도달, 확대·동작 줄이기 및 초점 복구를 유지한다. 언어만 바뀐 경우 자격을 재제출하지 않는다.
- 대기 취소는 요청 관찰을 중단한다. 복귀/명시 포기는 아래 cancel 명령과 구분하며 이탈 시 전송을 보장하지 않는다. 비밀은 필요한 현재 폼 수명까지만 보관한다. Abort는 서버 rollback이나 Set-Cookie 취소가 아니다. 탭 간 의도·복원 차단, 늦은 발급·로그아웃 처리에는 [5-2](#browser-context)를 적용한다. 비밀 결과를 잃으면 13으로 세션을 재발급하지 않는다. 정상 세션 적용 뒤 07·NAV-01 실패는 조회만 복구한다. mock/live·User/Admin 저장과 실패 처리를 분리한다. 대기 중 문맥을 바꿔도 원 작업의 처리권과 결과는 DB 판정을 따른다. 현재 화면만 입력 초점·오류 알림·언어 변경을 반영하고 완료·포기·이탈 뒤 민감값을 복원하지 않는다.

**동일 명령의 재수신**. 비밀과 무관한 의도 키 및 대상 결합, 최신 자격 검증을 함께 사용한다. 09·11·12의 진행 건은 409 CHALLENGE_PENDING, 종결 건은 유효 조회권 아래 409의 해당 상태 또는 13으로 확인한다. 이미 성공한 resend의 입력 id는 교체로 취급한다. 이전 불일치는 같은 키에 같은 안전한 오류만 돌려주고 실패 횟수는 더하지 않는다. 자격 없는 호출은 항상 401이 우선이다. 10은 공개 접수 규칙을 따른다. 새 코드·새 비밀번호를 다시 제출할 때는 이전 미결을 먼저 확인하고 새 키를 사용한다.

13의 valid는 읽은 시점의 사용 가능성만 나타낸다. 도착이 늦은 이전 POST가 없다는 증거로 쓰지 않는다. 09·11·12의 응답이 불명이면 13으로 대상 상태만 확인한다. 같은 키의 기존 판정은 유효한 자격으로 원래 POST를 다시 보낸 경우에만 적용한다. 13에는 키를 보내지 않는다. 원문을 폐기한 뒤 비밀을 자동 복구·재전송하지 않는다. 새 명시 제출과 이전 제출이 교차하면 같은 세대의 첫 확인권만 허용한다. 명령의 목적과 발급 대상·현재 계열이 바뀌면 이전 키를 승계하지 않는다. 10의 공개 예외와 SETTINGS-12의 별도 복구 분기는 각 절을 따른다.

<a id="api-auth-09"></a>
## API-AUTH-09 — 메일 확인 challenge 처리

- **연결 요구·관계:** [REQ-AUTH-004](../../FUNCTIONAL_SPEC.md#fn-req-auth-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-004)
- **호출·책임** User Web [이메일 확인](../../../../FE/user-web/src/pages/auth-handoff/index.tsx) 및 [확인 hook](../../../../FE/user-web/src/features/mock-auth/hooks/use-email-verification.ts). Auth가 가입 시도·User·Workspace를 조정한다. **신규** `POST /api/auth/email-challenges/:challengeId/actions` · S · `auth.emailChallenge.resolve`.
- **요청 DTO** AuthEmailChallengeRequest. path와 제한 쿠키, 공통 POST 헤더. body `{"action":"confirm","proof":"<주소 소유 증명>"}` 또는 `{"action":"cancel"}`. action은 이 두 문자열만, confirm에만 proof 필수. 주소·이름·Actor·가입 키로 대체하지 않는다.
- **성공** 200 AuthEmailChallengeResponse. confirm은 [02 정상 계약](#session-response) 전체에 verified 고정 true와 nextAction 고정 onboarding을 더한다. 예 `{"verified":true,"kind":"session","accountId":"U","workspaceId":"W","onboardingRequired":true,"accessToken":"<App자격>","accessTokenExpiresAt":"T","refreshToken":null,"refreshContext":"<세대 선택값>","nextAction":"onboarding"}`. cancel은 `{"challengeStatus":"cancelled","nextAction":"signup"}`만 반환한다. 제한 쿠키 종료, confirm만 정상 refresh 설정.
- **처리** 02의 즉시 가입은 이 API를 건너뛴다. 확인 대기만 EMAIL_VERIFY와 WAITING 원시도·입력 HMAC·공급자 확인 작업을 결합한다. 확인 성공 → READY → [공동 확정](../DB-SCHEMA/AUTH.md#challenge-commit) → 온보딩. 취소는 해당 미완료 의도만 차단하며 외부 잔여가 있으면 가입 주소 점유를 유지한다. 이미 생성된 계정·공간은 취소 대상이 아니다. cancel의 200은 해당 로컬 의도의 차단만 뜻한다. 02가 아직 준비 중이거나 확인권이 먼저 선점되면 409 CHALLENGE_PENDING이다. 외부 확인을 이미 입증해 READY가 된 건을 취소로 되돌리지 않는다. 완료 응답 소실 시 13 또는 새 본인 인증으로 원시도를 확인하며 초기 공간을 다시 만들지 않는다. 확인 뒤 신규 가입 완료 때 [초기 공간의 두 청구 설정](../DB-SCHEMA/INVOICE_SETTINGS.md#initialization)도 같은 로컬 T에 포함한다. 공급 실패는 완료 T만 rollback하며 원 시도와 외부 확인 결과를 보존한다. 별도 설정 HTTP 호출이나 가입 응답의 설정값은 없다.
- **오류·복귀·검증** 잘못된 증명 400, 같은 문맥 없는 다른 브라우저/기기 401, 만료·선행 취소·교체·사용·진행 중 409, 제한 429, 외부/초기 공간·소속·세션 장애 503 또는 500. 기기 충돌은 409 DeviceSlotAlreadyRegistered. 유효 문맥에서 오류 안내·재확인, 만료/부재 시 가입 복귀 링크. 주소 표시는 같은 방문의 가입 입력만 사용하고 13에서 주소를 조회하지 않는다. `/verify-email/request`는 현행 안내 전용이다. 모의 이탈 시 미확인 초안 제거가 실계정 삭제 권한을 주지 않는다. 성공은 공개 의도·안전한 returnTo를 유지해 `/onboarding`으로, 이탈 후에는 로그인으로 기존 계정을 찾는다. 응답 소실·지연 취소·대사 중에는 새 공간을 만들지 않는다.

<a id="api-auth-10"></a>
## API-AUTH-10 — 비밀번호 복구 요청

- **연결 요구·관계:** [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005)
- **호출·책임** User Web `/password/reset` [요청 hook](../../../../FE/user-web/src/features/mock-auth/hooks/use-reset-request.ts). Auth가 접수·대상 판정과 공급자 전달을 분리한다. **신규** `POST /api/auth/password-resets` · P · `auth.passwordReset.request`.
- **요청 DTO** AuthResetStartRequest. 공통 POST 헤더, path 변수·query·쿠키 없음. body `{"email":"member@example.test","captchaProof":"<일회 증명>"}`. email 필수 string, [02 이메일](#email-input)과 같은 trim·소문자·길이 256·형식 검사. captchaProof?는 채택 시 필수인 일회 문자열이다. 현재 필수 체크박스 true를 전송하지 않는다.
- **성공** 202 AuthResetStartResponse `{"status":"accepted","nextAction":"check-instructions"}`. 두 고정 문자열만 반환한다. 접수 안내이며 실제 발송 보장 없음. 미등록·미확인·소셜 전용·정지·삭제·대상·중복에 같은 status·본문·헤더 정책을 사용한다. challengeId·메일·존재·진행 가능 여부·proof·쿠키 없음.
- **처리** 형식·출처·공통 요청 제한 → 같은 키의 기접수 검사 → 신규만 T 밖 captcha 검증 → 주소와 키를 잠가 중복 재검사·접수 T → 202. 같은 키는 입력 충돌도 동일 접수 응답으로 끝내며 새 주소로 전송하지 않는다. 일회 captcha가 동시 사용돼 실패했다면 이미 접수된 키인지 다시 확인한다. 키 중복으로 captcha를 생략한 호출은 새 작업을 만들 수 없다. 입력 오류·요청 제한은 계정과 무관하게 적용한다. 공급자 전달은 commit 뒤 [발급·선후 판정](../DB-SCHEMA/AUTH.md#challenge-commit)을 따른다. **공개 접수만으로 기존 유효 링크의 폐기·연장·교체는 허용하지 않는다.** 기존 건은 그대로 두고, 본인 취소·종결·만료 뒤 새 요청만 새 발급 후보로 삼는다. 계정별 억제·공급자 실패는 내부에서 처리한다. 중복 전달 정책·교체 안전성은 Q-004/027 전까지 확정할 수 없다.
- **오류·복귀·검증** 400 주소/captcha, 403 출처, 429 공개 요청 제한, 503 공통 접수 불가. 요청 단계에서 입력과 오류 포커스를 유지한다. 수신 불명은 같은 키로 접수만 재확인한다. 새 요청 전환은 입력 화면으로 돌아간다. 동일 주소 반복·여러 탭·발송 지연과 응답 시간/크기 차이로 대상 추론이 가능한지 후속 검증한다. [현행 화면](../../../../FE/user-web/src/pages/password-reset/index.tsx)의 canContinue·resetChallengeId 분기는 목 전용이다. live는 동일 안내와 새 요청을 유지하고 공급자 인계 후에만 `/password/new`로 간다. 10 응답으로 다음 버튼 유무를 달리하지 않는다. 목은 유효 요청 시작 즉시 이전 화면 자격을 버린다. live FE도 화면 재사용을 막고, 기존 메일의 사용권은 서버에서 따로 판정한다. 새 요청 화면으로 돌아가기는 11의 증명 있는 취소가 아니다. 계정별 제한 여부를 공개 상태·Retry-After에 반영하지 않는다.

<a id="api-auth-11"></a>
## API-AUTH-11 — 비밀번호 복구 확정·취소

- **연결 요구·관계:** [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005)
- **호출·책임** User Web `/password/new` [새 비밀번호 hook](../../../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts). Auth가 변경·소비·후속 세션 정책의 조정자다. **신규** `POST /api/auth/password-resets/:challengeId/actions` · S · `auth.passwordReset.resolve`.
- **요청 DTO** AuthResetFinishRequest. path, 공통 POST 헤더, 쿠키 없음. body `{"action":"complete","proof":"<복구 증명>","newPassword":"<새 비밀번호>"}` / `{"action":"cancel","proof":"<복구 증명>"}`. action과 해당 발급의 proof 필수. complete에만 newPassword string 한 칸 필수, 원문 JS 길이 10~128, ASCII 소문자·대문자·숫자·기타 중 3종 이상. trim·확인 필드·기존 비밀번호 없음.
- **성공** 200 AuthResetFinishResponse `{"status":"completed","nextAction":"login"}` 또는 `{"status":"cancelled","nextAction":"login"}`. 고정 문자열 조합, 자동 로그인·refresh 설정 없음.
- **처리** password-reset 전용 자격·주체·기한·최신 세대 확인 → 변경권 선점 → 공급자가 같은 작업에 한 번만 변경 및 증명 무효화 → [공급자 결과·차단선·소비](../DB-SCHEMA/AUTH.md#challenge-commit). cancel도 유효 증명으로만 해당 사용권 종료, 취소 이후 공급자 직접 변경으로 우회할 수 없는 조건이 필요하다. 변경 시작 뒤 취소는 409, 먼저 확정된 취소·교체 뒤 변경은 거절한다. 외부 변경 후 내부 실패는 대사하고 기존 암호로 복원하거나 변경을 재전송하지 않는다. 10의 안내에서 다시 입력하거나 제출 관찰만 중단하는 경우 proof 없이 11을 호출하지 않는다. 이전 링크가 취소·종결된 후 새로 발급돼도 이전 링크를 복구하지 않는다. 미결 중 03·12·삭제 재인증과의 차단 경계는 [DB 6절](../DB-SCHEMA/AUTH.md#challenge-commit)에 따른다. 이전 계정 정지·해제와 암호 변경을 넘은 입력은 원 발급 작업의 접수 순번으로 차단한다. 기한 밖 실제 변경처럼 보안 대사가 필요한 경우에는 성공 안내 대신 503 AUTH_UNAVAILABLE로 중단한다.
- **오류·복귀·검증** 무효 증명/잘못된 링크 401, 약한 값 400은 지우고 포커스 복구, 종결/결과 대기 409는 13으로 확인한다. 가역적인 제출 전 일시 오류는 같은 방문의 입력을 유지한다. 변경 여부가 불명하면 비밀을 버리고 확인 전 재전송하지 않는다. 현재 화면의 처리 중 취소는 관찰 중단이며 로그인 복귀·명시 포기와 구별한다. 링크 변경·이탈 시 초안 삭제. 완료는 현재 FE 인증 선택을 닫고 `/login`에 resetCompleted 안내와 안전한 복귀 정보만 전달한다. 다른 사용자의 새 문맥은 건드리지 않는다. 목의 session 해제 범위를 서버 전 기기 회수로 확대하지 않는다. 기존 비밀번호 거절·진행 중 로그인·05·기존 access의 처리 범위·만료 직전과 응답 소실을 후속 검증한다. 변경 결과를 확인할 읽기 증명까지 잃으면 상태를 추정하지 않고 로그인 또는 새 요청으로 안내한다. 정상 완료 안내만으로 기존 다른 기기의 세션을 종료했다고 표시하지 않는다.

<a id="api-auth-12"></a>
## API-AUTH-12 — 추가 인증 challenge 확인·재요청·취소

- **연결 요구·관계:** [REQ-AUTH-006](../../FUNCTIONAL_SPEC.md#fn-req-auth-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-006)
- **호출·책임** User Web `/two-factor` [화면](../../../../FE/user-web/src/pages/two-factor/index.tsx)과 [hook](../../../../FE/user-web/src/features/mock-auth/hooks/use-two-factor.ts). Auth가 외부 확인과 03 기존 계정 로그인 T를 조정한다. **신규** `POST /api/auth/second-factor-challenges/:challengeId/actions` · S · `auth.secondFactor.resolve`.
- **요청 DTO** AuthTwoFactorRequest. path, 제한 쿠키, 공통 POST 헤더. body `{"action":"verify","code":"012345"}`(형식 예시), `{"action":"resend"}` 또는 `{"action":"cancel"}`. verify에만 code string 필수. 현 화면은 숫자만 남기고 최대 6자리, 짧은 입력도 제출될 수 있다. 제안은 ASCII 숫자 여섯 자리만 검증 요청으로 전달하고 짧은 값은 같은 입력 안내로 처리한다. 선행 0 보존. 목의 실패 횟수·표본값·횟수 초기화를 운영 규칙으로 채택하지 않는다.
- **성공** 200 AuthTwoFactorResponse. verify는 [03 정상 분기](#session-response)와 같은 `{"kind":"session","accountId":"U","onboardingRequired":false,"accessToken":"<App자격>","accessTokenExpiresAt":"T","refreshToken":null,"refreshContext":"<세대 선택값>"}`이다. 4단계의 workspaceId 필수 가정은 제거한다. 접근 가능한 공간은 07 이후 NAV-01에서 확인한다. resend는 `{"kind":"two-factor","limitedChallenge":{"id":"ch_10","purpose":"second-factor","status":"valid","expiresAt":"T","attemptState":"ready"}}`만 반환한다. attemptState는 새 세대 입력 가능을 뜻하는 고정 문자열이다. cancel은 `{"challengeStatus":"cancelled","nextAction":"login"}`만 반환한다. [쿠키 규칙](#challenge-wire)을 따른다.
- **처리** 유효한 03의 1차 자격·원 로그인 순번과 최신 세대만 허용한다. 확인권 선점과 취소/교체 중 한 건만 성공한다. [12 저장](../DB-SCHEMA/AUTH.md#challenge-commit)에서 동일 제출의 실패를 한 번만 센다. 재요청은 남은 문맥과 누적 제한을 확인하고 만료 코드도 새 id로 교체할 수 있다. 입력 수정·재전송·여러 탭 경합 뒤 이전 id로 확정할 수 없다. 대기 중 업무·Admin 접근 불가. 04 소셜 교환에서 같은 단계가 필요하면 공급자와 대상 연결·04 반환 분기를 먼저 재검토하며 지금은 추가 인증을 우회해 발급하지도, 등록/관리 화면을 만들지도 않는다. 재요청 자체의 명시 취소나 지연 응답 무시는 이미 교체한 이전 코드를 되살리지 않는다. LOCKED·EXPIRED 재요청은 운영 제한과 현재 계열·원문맥이 모두 허용할 때만 가능하다. EXPIRED의 명시 취소는 효력이 끝난 코드에 포기 이력만 더한다. 이전 코드 부활이나 누적 제한 초기화는 없다. 재요청에서 새 valid 응답은 공급자 발급 입증 후에만 허용한다. 1차 자격 입증 뒤 미결 암호 변경은 대기, 확정된 차단선에 밀리면 이전 코드를 폐기하고 로그인으로 돌린다.
- **오류·복귀·검증** 400 형식/불일치 시 입력 초점, 409 만료 또는 429 제한은 허용 조건에 따라 재요청 또는 로그인 복귀, 401 차단/자격 상실은 로그인 복귀. 세대 변경·기기 충돌은 각각 409 AUTH_ATTEMPT_STALE·DeviceSlotAlreadyRegistered, 외부 장애 503. 재요청 성공은 코드·오류를 비우고 cookie는 유지한다. 실패·응답 소실은 이전 id로 13 확인 후 안전하게 이어간다. 확인 성공 뒤 서명 실패·정지·삭제·06·이전 탭의 finally를 별도로 검증한다. [복귀](#entry)는 위 로그인과 같다. 초기 설정을 이번에 마치면 안전한 returnTo, 이미 완료한 계정은 유효한 공개 의도가 있으면 `/auth/continue`, 그 외에는 안전한 목적지다. 재요청 직후 아직 준비 중이면 409 CHALLENGE_PENDING, 발급 실패 확정이면 로그인 복귀다. 확인 중의 입력 수정만으로 새 인증을 시작하지 않는다. 빈 값·짧은 값은 400 ValidationError이며 공급자 불일치로 집계하지 않는다.

<a id="api-auth-13"></a>
## API-AUTH-13 — 제한된 인증 challenge 상태 확인

- **연결 요구·관계:** [REQ-AUTH-004](../../FUNCTIONAL_SPEC.md#fn-req-auth-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-004) · [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005) · [REQ-AUTH-006](../../FUNCTIONAL_SPEC.md#fn-req-auth-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-006)
- **호출·책임** User Web 세 인증 화면의 진입·재진입·명령 결과 확인. Auth query가 현재 상태만 투영한다. **신규** `GET /api/auth/challenges/:challengeId` · S · `auth.challenge.read`.
- **요청 DTO** AuthChallengeStatusRequest. path와 query의 두 문자열이 필수다. 예 `GET /api/auth/challenges/ch_9?purpose=second-factor`. JSON body 없음. 아래 표의 전용 자격만 허용한다. Idempotency-Key와 업무 세션 불필요.
- **성공** 200 AuthChallengeStatusResponse. 예 `{"purpose":"second-factor","status":"replaced","expiresAt":"T","nextAction":"use-replacement","replacementId":"ch_10"}` 또는 `{"purpose":"password-reset","status":"used","expiresAt":"T","nextAction":"login","replacementId":null}`. purpose는 요청과 일치하는 열거 문자열, status와 nextAction은 아래 조합만 허용한다. expiresAt은 **조회한 세대**의 시각 또는 발급 전 null, replacementId는 같은 제한 계열의 후속을 읽을 권한이 있을 때만 문자열이며 그 외 null이다.
- **저장·오류** 읽기 전용, 생성·소모·실패 증가·발송·회전·세션·쿠키·작업 대사 없음. 400 형식, 401 누락·문맥 상실·없는 대상·불일치, 429 제한, 503 비소모 검증/조회 장애다. 읽을 자격이 있는 내부 처리 불명과 일시 조회 실패를 구별한다. 후자는 같은 조회만 재시도한다.

| purpose | 비소모 조회 근거와 제한 |
| --- | --- |
| email-verification | 02의 유효한 제한 쿠키·원시도와 발급 문맥. 주소나 링크 id만으로 조회 불가. 확인은 09 proof 별도 |
| password-reset | X-Challenge-Proof 단일 헤더에 일시 복구 증명 또는 해당 작업에 대한 공급자의 별도 읽기 증명. 유효한 목적·대상·조회권을 비소모 검증한다. 사용 끝난 proof 자체에 조회권이 없으면 401로 통일하고 로그인/새 요청으로 돌아간다. 독립 조회 증명은 변경 전에 공급자가 별도 읽기 범위와 같은 발급 결합·유효기간을 보증해 안전 인계한 경우에만 현재 화면 메모리에 둔다. 11은 읽기 전용 증명을 거절한다 |
| second-factor | 03의 제한 쿠키와 해당 계열·검증한 1차 문맥. 이전 계열이 새 로그인 상태를 읽지 못한다. 복구·가입 쿠키와 상호 교환 금지 |

| status | nextAction과 FE 복구 |
| --- | --- |
| valid | confirm / complete / verify 중 목적에 맞는 한 값. 입력 화면만 연다 |
| expired / locked | 재요청 가능한 추가 확인만 resend, 그 외 가입 signup / 복구 restart / 추가 확인 login |
| used | login. 기존 정상 세션이 이미 적용됐으면 07·NAV-01로 확인한다. 성공 응답이나 비밀을 재생하지 않는다 |
| cancelled / revoked | signup / restart / login 중 원래 진입 경로. 조회권도 회수됐다면 401 우선 |
| replaced | 같은 추가 인증 계열의 최신 재개 가능 후속이면 use-replacement, 새 id로 13 재확인 전 입력 금지. 다른 root에는 새 식별자를 주지 않고 원래 진입 경로로 보낸다 |
| pending / unknown | wait. 준비/확인 중 또는 외부 결과 불명. 유효한 조회권 범위에서만 재조회한다. 교체 전달 대기/불명은 이전 id에도 같은 상태를 투영하며 확정 실패 시 login으로 복귀한다 |

교체된 12를 이전 id로 조회할 때 같은 계열의 후속이 소모·회수 또는 만료 후 재발급 불가로 재개할 수 없으면 login으로 안내한다. 계정 정지·삭제, 로그인 순번 무효 또는 자격 귀속 변경은 유효 화면으로 투영하지 않는다. 상태 projection은 조회권 → 미결 처리 → 종결/후속 → 서버 만료·제한 → 유효 순으로 판단한다. 유효기간 경계는 서버 UTC이며 FE 카운트다운은 표시뿐이다. 응답에는 계정 존재·주소·조직·실패 횟수·비밀·Actor·프로필을 포함하지 않는다. 새로고침 후 id와 올바른 자격을 함께 재확보할 수 없으면 시작 화면으로 돌아간다. 다른 기기는 쿠키를 복사하지 않고 공급자가 허용하는 새 인계가 있어야 한다. 잃어버린 세션이나 전달을 GET으로 복원하지 않는다.

**상태 선택 세부 순서**

1. 먼저 목적과 조회권을 검사한다. 문맥 상한 이후 또는 회수된 조회권·누락·다른 발급·일치하지 않는 목적은 일괄 401이다. 유효한 별도 조회권이 있어야만 종료 사실을 제공한다. 11의 소비가 읽기 권한까지 끝내는 공급자라면 사용 완료 조회가 불가능하다. 비소모 확인 자체가 불가능하면 해당 공급자의 11 사전 판정·13 경로를 열지 않는다.
2. 검증된 추가 인증 계열에서만 previousId 연결과 root·목적·주체·문맥·원순번이 모두 같은 최신 후속을 추적한다. 미종결 작업 중 대사 전 UNKNOWN은 unknown을 우선한다. 그 외 PREPARING/PROCESSING 또는 관련 RESERVED·RUNNING·PROVEN은 pending이다. 조회만 허용하는 안내이고 새 명령 권한이 없다. 전달 실패로 닫힌 후속은 login, 새 03의 별도 root는 id 노출 금지다.
3. 최신 후속이 유효하거나 아직 재요청 가능한 잠금/만료라면 이전 id에는 replaced와 use-replacement 및 그 id만 준다. 해당 id로 다시 조회한다. EXPIRED의 포기 이력은 cancelled로 투영한다. 후속이 재개 불가하면 이전 id에 replaced·login·replacementId=null이다. 현재 id의 USED는 소비 사실만 확인한다. 권한을 유지한 상태에서 별도 원인으로 사용권만 상실하면 revoked다. 종결·미결 이외에는 서버 기한, 누적 제한, ACTIVE 순으로 검사한다. 세대가 유효해도 누적 한도가 남아 행동할 수 없으면 429 CHALLENGE_LIMITED로 안내하고 재조회한다. 권한 자체를 잃었으면 401이 우선이다. 11의 공급자 효과나 12의 성공으로 차단선이 바뀐 경우 [원순번 예외](../DB-SCHEMA/AUTH.md#auth-operation)를 적용한다. 외부 기한 위반 등 사용권만 소모되고 정상 완료하지 못한 건은 used 성공으로 안내하지 않고 503 AUTH_UNAVAILABLE로 대사를 기다린다.
4. 조회 시작 당시 id·root·요청 세대가 달라지면 결과를 버린다. 비밀번호 변경 used는 로그인 안내로만 복귀하고 응답 유실 시의 세션 선택은 새 정상 자격으로만 가능하다. 재진입 시 쿠키나 식별자가 일부만 남았으면 02/03 또는 안전한 공급자 인계부터 다시 시작한다.

<a id="initial-read"></a>
## 5-2·5-3 보충 · 확정과 조회, 의도 수명

1. 01은 공개 설정만 투영한다. 07·08은 검증된 요청 세대와 현재 User·삭제/정지·기기·세션·기한 및 08 플랫폼 역할과 반환값을 한 문장으로 확인한다. 미들웨어 통과를 마지막 인가로 쓰지 않는다. 13도 동일 문장에 목적·조회권·차단선·최신 상태·후속 id·기한을 넣는다. 비소모 외부 확인이 필요하면 T 밖에서 먼저 완료하고 대상과 신선도를 다시 확인한다. 여러 SQL로 관찰했다면 RR READ ONLY를 끝내고 별도 RC 한 문장에서 반환 필드와 인가 근거를 함께 재투영한다. 불일치는 이전 결과 폐기 후 한 번 새 조회, 계속 바뀌면 503, 확정된 자격 실패는 각 경로의 401/403을 따른다. 마지막 문장 이후 회수는 다음 요청에서 차단한다. Admin은 08 성공으로 업무 소속을 얻지 않는다.
2. 02·04의 예약부터 같은 키·고정 입력만 대조한다. 주소 확인 대기·추가 인증·메일 인수·로그인은 별도 결과다. 초기화에는 [가입 변경 집합](../DB-SCHEMA/AUTH.md#identity-final)을 적용한다. 02·03·04·09·12의 정상 발급 응답이 사라지면 조회로 토큰을 복원하지 않는다. 유효한 선택값·쿠키로 기존 세대를 확인할 수 있는 경우 외에는 다시 본인 인증한다. 이미 세션을 채택했다면 07·NAV-01 실패는 조회만 재시도한다.
3. 05 전송 전에 탭 공유 선택값에 회전 중임을 기록한다. 회전 중 탭 종료·통신 단절·응답 해석 실패로 교체 결과가 불명인 문맥에서는 대기 탭도 05를 다시 보내지 않는다. 브라우저 잠금 해제만으로 미전송을 증명할 수 없다. 새 로그인으로 독립된 선택값을 발급하고 옛 응답은 폐기한다. 같은 문맥의 05 중복·이전 해시 재생으로 쿠키를 삭제하거나 다른 문맥으로 전환하지 않는다. 06 이후 늦은 쿠키가 남아도 회수된 세대로 접근할 수 없다.
4. 09·11·12 최초 유효 제출은 현재 방문의 목적·대상·의도 키와 입력을 고정한다. 확정 거절·미전송 확인 뒤에만 같은 화면에서 보정한다. 11의 A 제출 뒤 13이 valid여도 A가 지연 중이면 다른 암호 B로 교체 제출하지 않는다. 기존 실행의 무효과 확정, 유효 proof로 취소 선확정 또는 만료와 미결 외부 효과 해소 후에만 별도 시도를 허용한다. 취소가 확인권 선점에 지면 대사 대기다. 13 used는 어떤 암호가 채택됐는지나 정상 성공을 증명하지 않는다. DENIED라도 외부 변경이 입증되면 차단선을 유지한다. 원문을 잃으면 자동 재전송하지 않는다. 키만으로 비밀 비교·명령 승계·실행 재개 불가다. 새 탭의 독립 명령도 서버 첫 유효 선점만 처리한다.
5. 교체/이탈 뒤 지연된 성공·오류·finally·Retry는 현재 방문과 원 요청의 일치 확인 전에는 상태·초점·복귀 경로를 갱신할 수 없다. 동일 URL 재입장도 새 방문이다. 언어 변경은 사용자 원문을 유지한다. 조합 종료 직후 같은 Enter의 중복 제출, 실패 alert와 첫 오류 초점, 취소 후 원 시작점과 외부 초점 보존은 User Web과 Admin의 해당 화면별로 검증한다. 대사·보안 이력 실패를 일반 로그 성공으로 대체하지 않는다.
