# AUTH API 계약

2026-12-18 KST · **계약 상태: draft** · 01~08은 [5-2 별도 검토·보완](../../EXECUTION_PLAN.md#stage5-2-review-20261218) 완료. 09~13은 4단계 윤곽의 별도 검토 기록만 적용한다.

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
| [API-AUTH-08](#api-auth-08) | 관리자 자격 확인 | `GET /admin/api/me` | 재사용 |
| [API-AUTH-09](#api-auth-09) | 메일 확인 challenge 처리 | `POST /api/auth/email-challenges/:challengeId/actions` | 신규 |
| [API-AUTH-10](#api-auth-10) | 비밀번호 복구 요청 | `POST /api/auth/password-resets` | 신규 |
| [API-AUTH-11](#api-auth-11) | 비밀번호 복구 확정·취소 | `POST /api/auth/password-resets/:challengeId/actions` | 신규 |
| [API-AUTH-12](#api-auth-12) | 추가 인증 challenge 확인·재요청·취소 | `POST /api/auth/second-factor-challenges/:challengeId/actions` | 신규 |
| [API-AUTH-13](#api-auth-13) | 제한된 인증 challenge 상태 확인 | `GET /api/auth/challenges/:challengeId` | 신규 |

<a id="transport"></a>
## 5-2 공통 전송 계약 · 01~08

[DB 정본](../DB-SCHEMA/AUTH.md) · [업무 확정 순서](../DB-SCHEMA/AUTH.md#commit) · [5-2 작성·자체 점검](../../EXECUTION_PLAN.md#stage5-2-draft-20261218). 아래 표는 각 절에서 참조하는 DTO의 일부다. 09~13은 4단계 윤곽만 유지한다. **현행**은 저장소 구현, **제안**은 후속 live 전환 계약이다. 재사용은 경로·주요 입출력 기준이며 보강·검증은 남아 있다.

[C02](COMMON.md#access)의 접근 구분은 01~03 공개 P, 04 외부 bearer 검증을 거치는 P, 05 refresh 전용, 06/07 본인 A, 08 플랫폼 ADM이다. 미확인·추가 인증 응답은 제한 S로만 이어진다. 01~08에는 다른 사용자의 업무 대상 ID를 받는 경로가 없다. 03/04에서 기존 자격에 연결되지 않은 로그인은 실패한다. 02와 04의 명시적 일반 가입만 신규 귀속을 허용한다. 05~08에서 대상이 없으면 자격/본인 검증 실패로 처리하며 공개 계정 조회용 404를 만들지 않는다.

| 위치 | 필드·타입·예 | 필수·검증·적용 |
| --- | --- | --- |
| path / query | 변수 없음 / 없음 | 8개 모두 고정 경로. returnTo·공개 선택 의도·계정/소속 ID를 받지 않는다 |
| header | Content-Type: application/json | 02~04 JSON body 필수. 나머지는 body 없음. Admin의 현행 GET JSON 헤더 허용 |
| header | X-Request-Id string, 예 `df15b074-6758-4e2a-8b03-7e4a036146d0` | 선택. 추적용이며 인증·중복 키로 사용 금지. 아래 신뢰 경계 적용 |
| header | Authorization string, 예 `Bearer <외부자격>` 또는 `Bearer <App자격>` | 04만 검증할 외부 자격, 06~08은 App 자격 필수. 필수 경로의 누락·빈 값·형식 불일치 401. 01~03/05 권한 근거로 사용 금지 |
| header | Origin string, 예 `https://app.example.test` | 브라우저가 설정. 전환 브라우저는 02~06 허용 User origin 필수. 기존 04/06과 05 차이는 아래 참조 |
| header | Idempotency-Key string, 예 `d777f551-72cd-42f2-9c46-74175195f47b` | 02와 04의 신규 일반 가입에만 FE 생성 UUID v4 필수 제안. 비밀·개인정보 금지. 03/05~08 및 일반 교환에 요구하지 않음 |
| header | X-Auth-Context string, 예 `<세대 선택값>` | 전환한 05에서만 필수. 아래 43자 선택값 하나만 허용한다. 로그인 증명·추적 ID·업무 키와 독립 |
| cookie | 기존 고정 이름 또는 [세대별 이름](#browser-context) | 05만 필수. 해당 세대의 refresh 원문 하나를 검증한다. 다른 요청의 인증 근거가 아니다. 제한 자격은 격리한다 |
| body | 아래 명시 필드만 | **필수**는 누락/null 불가, **선택**은 누락 가능. null·빈 문자열은 명시한 예외만 허용. 타입 변환으로 숫자·문자열 boolean을 수용하지 않음 |

응답은 모두 성공 body가 있는 JSON이며 공통 data 포장 없음. 서버가 ID·시각·권한·인증 결과·세션·기기 상태를 결정한다. 예시의 `U`, `W`, `D`는 각각 계정·공간·기기 UUID 자리표시자, `T`는 `2026-12-18T01:15:00.000Z` 같은 UTC ISO 문자열, 꺾쇠 안 자격은 재사용할 수 없는 표기다. 입력 예시의 비밀값은 형식과 길이를 검증하는 실제 테스트 데이터로 쓰지 않는다. 01 외에는 단건이며 검색·정렬·페이지·합계가 없다.

### 브라우저와 서버의 경계

1. 현행 [controller](../../../../BE/src/modules/auth/presentation/http/auth.controller.ts)는 04/05/06에 Nest POST 기본 **201**을 쓴다. 04/05 성공은 [쿠키 서비스](../../../../BE/src/modules/auth/presentation/http/auth-cookie.service.ts)로 refresh를 설정하고 06은 같은 이름·경로·domain으로 만료시킨다. 전환안은 이름을 아래처럼 나누고 속성은 02~06에서 맞춘다. `APP_REFRESH_COOKIE_NAME` 기본 sales_b2c_refresh, Path=/api/auth/refresh, HttpOnly, SameSite=Lax, API_PUBLIC_ORIGIN이 https 또는 production이면 Secure, APP_REFRESH_COOKIE_DOMAIN 미지정 시 host-only다. maxAge는 양수 APP_SESSION_TTL_DAYS × 86,400,000ms(기본 7일)다. 06 경로에는 이 쿠키가 전송되지 않아도 삭제 응답을 보낼 수 있다. 오류/제한 분기에서 일반 쿠키를 발급·삭제하지 않는다.
2. 현재 05는 쿠키 존재 확인 후 APP_ALLOWED_ORIGINS의 명시 목록 또는 USER_WEB_ORIGIN/ADMIN_WEB_ORIGIN(기본 localhost 5173/5174)을 정확히 대조한다. 누락·불일치·문자열 null은 거절한다. 04는 외부 bearer, 06은 App bearer로 현재 05의 Origin 검사와 다르다. 전환 브라우저는 교차 사이트 요청 위조 방지를 위해 02~06을 허용 User origin과 정확히 대조한다. 02~04는 JSON, 04/06은 지정 bearer, 05는 전용 헤더·쿠키까지 검사한다. User 용도에 Admin origin을 자동 포함하지 않는다. 04/06에 Origin 없는 기존 호출자를 조사하고 별도 신뢰 경계·이행 없이 일괄 차단하지 않는다. Admin 앱은 User 쿠키를 통한 암묵적 로그인/갱신을 하지 않는다.
3. [main.ts](../../../../BE/src/main.ts)의 CORS는 User/Admin origin과 credentials를 설정한다. refresh 허용 목록과 별개다. 제안은 실제 origin별 허용 목록과 Vary: Origin, credentials 허용, OPTIONS 사전 요청에 경로별 GET/POST 및 Content-Type·Authorization·Idempotency-Key·X-Auth-Context·X-Request-Id 중 필요한 헤더만 허용한다. OPTIONS에서 자격 요청/상태 변경 금지. User의 쿠키 설정·회전·삭제는 fetch credentials: include를 사용한다. 교차 origin과 교차 site를 구분한다. Lax로 전달되지 않는 배포는 동일 site 구성 또는 별도 CSRF 대책 결정 전 차단한다. CORS 성공으로 업무 권한을 부여하지 않는다.
4. [미들웨어](../../../../BE/src/shared/presentation/middleware/request-id.middleware.ts)는 trim 후 1~128자면 수용하고 아니면 UUID를 발급해 X-Request-Id로 반환한다. 제안은 신뢰된 경계의 UUID만 이어 받고 나머지는 재발급한다. 응답에는 안전한 X-Request-Id를 명시적으로 expose하고 02~08에 Cache-Control: no-store를 둔다. 현재 exposedHeaders 명시는 없다. FE에서 헤더가 안 읽혀도 성공 본문을 버리거나 명령을 반복하지 않는다. Set-Cookie는 브라우저가 처리하며 JS에 노출하지 않는다.
5. [JWT 어댑터](../../../../BE/src/modules/auth/infrastructure/security/jose-app-token-issuer.adapter.ts)는 HS256, issuer/audience, sub=User.id, sessionId, iat/exp(초), 기본 15분을 쓴다. NODE_ENV=local의 목 경로는 운영 증거에서 제외한다. 제안은 허용 알고리즘과 발급자·대상·기한·서명·필수 claim을 검사한 뒤 **계정 활성/미삭제 + 동일 소유 활성 기기 + 동일 사용자·세대의 유효 미회수 세션**을 매번 검사한다. 실제 exp가 표시 만료 시각보다 먼저 도달할 수 있다. loginVersion은 [이행 조건](../DB-SCHEMA/AUTH.md)에 따라 토큰·검증기·회수 문맥에 함께 추가한다. 현행 [AuthGuard](../../../../BE/src/shared/presentation/guards/auth.guard.ts)와 04는 공백 분리한 앞 두 값만 본다. 전환 시 Authorization 하나의 정확한 Bearer 형식만 허용하고 중복·후행 토큰·다른 종류를 거절한다. 기존 jwtVerify의 issuer/audience 검사와 별도로 알고리즘 허용 목록, exp·iat·내부 UUID 두 개·정수 세대의 존재/형식을 명시한다.
6. 인증 응답·실패 본문을 서비스 워커·공용 캐시·상태 영속화·분석 이벤트에서 제외한다. 02~08의 실패 응답도 no-store다. 요청 원문·쿠키 이름/값·자격 문맥 식별자·callback query/fragment를 프록시와 APM까지 마스킹한다. 운영 설정 검증은 미실행이다.

<a id="browser-context"></a>
### 브라우저의 세대 선택과 이행 후보

현재 고정 이름을 쓰면 A의 늦은 발급·갱신·삭제 응답이 B 쿠키를 덮을 수 있다. JS에서 요청을 중단하거나 결과를 무시해도 Set-Cookie는 따로 적용된다. 다음은 Q-004에 따른 **변경 후보**이며 기존 서버가 지원하지 않는다.

1. 전환한 02/03 정상 분기와 04는 본문에 필수 `refreshContext`를 반환한다. 전용 서버 키로 환경·세션 UUID·loginVersion을 명확히 구분해 HMAC-SHA256한 base64url 43자(패딩 없음)다. 쿠키 이름은 설정한 기본 이름 + 점 + 선택값이다. 재로그인은 새 이름, 05는 같은 이름을 사용한다. 선택값은 비밀 자격이 아니며 단독으로 조회·회전·회수할 수 없다. 제한 분기에는 없고 5-3에서 정상 세션으로 전환할 때 같은 인계를 적용한다. 키 교체 시 기존 선택값의 만료·재인증을 먼저 정한다.
2. 05는 X-Auth-Context와 정확히 일치하는 이름의 쿠키만 읽고, 해시로 조회한 세션에서 선택값을 재계산해 다시 대조한다. 후보 전부를 훑어 첫 유효 계정을 선택하지 않는다. 선택 헤더·쿠키 누락/중복/형식 오류는 401이다. 존재·형식 확인 후 Origin 오류는 기존 400으로 거절한다. Origin이 유효할 때 해시·세대 불일치는 401로 거절한다. 06은 검증된 App bearer의 대상 세대에서 이름을 도출해 회수 확정 후 그 쿠키만 만료시킨다. 오류 응답으로 다른 쿠키를 지우지 않는다. 회수 뒤 늦은 05가 같은 이름에 남아도 DB는 거절한다.
3. User 앱은 origin·환경 단위로 탭 간 배타 제어와 비밀 없는 현재 의도 번호·선택값·복원 금지 상태를 공유한다. 시도 시작 시 짧은 잠금에서 새 번호를 발급하고 이전 복원을 먼저 차단한다. 응답 적용도 잠금에서 번호를 비교해 현재 정상 발급 결과만 선택값으로 게시한다. 05는 해당 문맥당 한 번에 하나만 실행한다. 다른 탭에 access를 배포하지 않으며, 대기 탭은 최신 상태를 읽고 필요할 때만 최신 쿠키로 자기 access를 얻는다. 계정 전환·로그아웃 신호로 이전 access·조회·초안·캐시를 폐기하고 재활성 탭도 렌더/요청 전에 재확인한다. 안전한 공유 저장소에는 이 비밀 아닌 제어 정보만 저장하는 후보이며 자격·계정 식별자·업무 본문은 저장하지 않는다. 다른 탭의 완료 통지나 저장값만으로 인증된 화면을 열지 않는다.
4. 06은 전송 전부터 복원을 차단한다. 전송 실패·페이지 종료·응답 유실에도 남은 쿠키만으로 자동 05를 하지 않는다. 새 문서에서 선택값이나 안전한 탭 조정 수단을 확인할 수 없으면 명시적 재인증으로 복귀한다. 접수 전후 순서와 [서버 차단선](../DB-SCHEMA/AUTH.md#commit)을 구분한다. 브라우저에서 채택하지 않은 발급 결과의 세션이 서버에 남을 수 있다. 사용자가 명시적으로 제출한 새 자격까지 취소됐다고 표시하지 않는다.
5. 0 세대는 구형 이행 기간에만 고정 이름으로 처리한다. 05에 선택 헤더가 없으면 전환 허용된 구형 경로에서 고정 쿠키와 세대 0을 모두 입증해야 한다. 06의 고정 이름 삭제도 전환이 허용된 세대 0에서만 가능하다. 구형 브라우저의 고정 쿠키 경합은 해소됐다고 보지 않는다. 새 선택값 오류를 고정 이름으로 재시도하지 않는다. 구형 04의 신규 발급을 차단하기 전에 소비자를 이행한다. 05/06은 경로·POST 201·성공 body를 유지하지만 쿠키 선택/삭제와 요청 조건이 달라 **변경**으로 분류한다. 브라우저별 쿠키 개수·헤더 크기·이전 세대 만료/정리, 대상 도메인의 동일 이름 중복, 탭 잠금·재시작, 서버 미도착 요청·미회수 세션과 구형 종료 기한은 Q-004 검증 전 전환을 막는다.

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
| 02~04 locale | string 선택 nullable, 예 ko-KR | ≤16. 기존 ko/ko-KR → ko-KR, en 계열 → en, null/빈 값/미지원은 ko-KR 기본. ja 보존 전환 아래 참조 |
| 02~04 timeZone | string 선택 nullable, 예 Asia/Seoul | ≤100. 유효한 IANA 이름을 사용, 기존 누락/null/빈 값/유효하지 않은 값은 Asia/Seoul로 대체 |
| 04 intent | 전환 브라우저 필수 string, 구형 이행 기간만 선택, 예 login | **제안** signup 일반 가입 / login 기존 연결. null·빈 값 금지. 누락한 구형 클라이언트와 전환 조건은 04 참조 |

기기 필드 묶음을 **DeviceInput**이라 부른다. 04의 선택 문자열은 [현 DTO](../../../../BE/src/modules/auth/presentation/http/dto/exchange-external-auth-token.dto.ts)의 IsOptional/MaxLength에 따라 빈 값도 가능하다. 02/03은 미입력 문자열을 생략하고 명시적 빈 값은 400으로 제안한다. 슬롯 매핑·기기값 생성/수명·교체 권한은 Q-004 전까지 확정하지 않는다. 헤더 User-Agent와 서버 IP는 선택적 접속 정보다. 국가는 cf-ipcountry → x-vercel-ip-country → cloudfront-viewer-country 순으로 읽고, 신뢰 경계에서 주입한 두 영문자만 대문자로 반영하도록 제안한다. 접속 국가와 권한은 독립이다. 02/03은 ko/ko-KR·en·ja/ja-JP를 각각 ko-KR·en·ja로 매핑하는 안이다. 유효한 IANA를 보내고 미지원 locale·잘못된 zone은 400 ValidationError로 처리하는 안이다. 누락/null이면 서버 기본값을 적용한다. ja 수용 코드와 기본값 이행은 5-7에서 확인 전 언어 선택을 보존한다. 04 현행 유연한 입력을 이 규칙으로 소급 거절하지 않는다.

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
| 02/03 session의 onboardingRequired | boolean true/false | 02 최초 회사 설정은 true. 03은 해당 계정의 실제 설정 완료 여부를 소유 port로 확인. 권한 부여 값이 아님 |
| 02/03 제한 분기의 limitedChallenge.id | string `ch_7` | 비어 있지 않은 불투명 도전 ID. 단독 인증 불가 |
| limitedChallenge.purpose | string email-verification / second-factor | 각각 09 또는 12에 연결. 13은 같은 목적의 상태 조회 |
| limitedChallenge.status | string valid | 발급 직후 사용 가능. 만료·교체·취소는 5-3 소유 |
| limitedChallenge.expiresAt | string T 또는 null | UTC 기한, 미제공이면 null. 무기한 사용 허가로 해석하지 않음 |
| 04/05 AuthTokenResponse.user | MeResponse 객체 | 아래 본인 정보. 04/05에는 kind 및 별도 accountId 없음 |
| 04 AuthTokenResponse.device | 객체 `{"id":"D","slot":"personal_laptop","label":null}` | id는 기기 행 UUID, slot은 DeviceInput 세 값 중 하나, label은 string 또는 null. 기존 타입은 선택, 04 성공 시 제공하고 05 생략 |

| MeResponse 필드 | 타입·예 | AdminMeResponse 포함 여부와 의미 |
| --- | --- | --- |
| id | string U | 포함, 본인 계정 |
| externalAuthUserId | string 또는 null, 예 null | 포함, 기존 createdAt 오름차순 첫 OAuth 연결의 providerUserId, 없으면 null. 현재 로그인 주체 선택·권한 근거로 금지 |
| name / email | 각각 string 또는 null, 예 한결 / member@example.test | 포함, 계정 표시명과 이메일. 미수집은 null |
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
| 03/04 자격 불일치·추가 확인·귀속 충돌 | 401 CREDENTIALS_INVALID / 409 EMAIL_UNVERIFIED(03)·OAuthAccountConflict(04) | 해당 인증 화면에서 재확인한다. 계정 존재나 다른 연결 정보를 노출하지 않는다 | warn |
| 전체 내부 오류·일시 장애·전송 실패 | 500 InternalServerError, 503 AUTH_UNAVAILABLE 제안, 무응답은 HTTP/code 없음 | 처리 결과를 확인할 수 없어요. 조회만 재시도, 변경은 각 절의 결과 불명 절차 사용 | error, 호출자 취소는 info |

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
- **요청 DTO** AuthSignupRequest = [이메일 입력](#email-input)의 name·email·password·captchaProof 선택·DeviceInput, Origin과 Idempotency-Key 필수, bearer/refresh 불필요. 예 `{"name":"한결","email":"member@example.test","password":"<가입 비밀값>","deviceSlot":"personal_laptop","deviceId":"client-3e49a11d"}`.
- **성공** 201 JSON AuthSignupResponse. [정상 분기](#session-response) 예 `{"kind":"session","accountId":"U","workspaceId":"W","onboardingRequired":true,"accessToken":"<App자격>","accessTokenExpiresAt":"T","refreshToken":null,"refreshContext":"<세대 선택값>"}` + refresh 설정. 제한 분기 예 `{"kind":"verify-email","limitedChallenge":{"id":"ch_7","purpose":"email-verification","status":"valid","expiresAt":null}}`. 이때 201은 제한된 가입 시도 생성이고 일반 쿠키·권한·계정/공간 완료 ID가 없다.

1. [현재 검증](../../../../FE/user-web/src/features/mock-auth/model/auth-validation.ts) → [가입 hook](../../../../FE/user-web/src/features/mock-auth/hooks/use-signup.ts) → [store](../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts)는 목 계정과 초기 공간 ID·owner·setupComplete=false를 준비한다. 확인 시나리오는 미확인 초안을 보유한다. 메모리 digest·로컬 captcha를 서버 자격으로 이관하지 않는다.
2. 제안은 FE가 한 제출 의도의 키를 만들고, Auth가 입력·요청 출처를 확인한 뒤 [가입 시도와 완료 T](../DB-SCHEMA/AUTH.md#commit)를 사용한다. 외부 생성/검증은 transaction 밖이다. 의도 키 단독으로 결과나 자격을 주지 않는다. 같은 키의 다른 고정 가입 입력은 409 IDEMPOTENCY_MISMATCH, 처리 중은 409 OPERATION_PENDING이다. 비밀번호 등 비밀값 차이는 fingerprint로 판단하지 않는다. 이미 외부 접수한 시도는 새 증명으로 동일 주체를 재검증하며 기존 비밀번호를 바꾸지 않는다. 기기·언어 변경만으로 새 가입을 만들지 않는다. 이름·주소 등 고정 가입 입력을 수정하면 이전 결과를 먼저 확인하고 새 의도에 새 키를 쓴다. 다른 키의 주소 경합은 [시도 선점](../DB-SCHEMA/AUTH.md#commit)으로 막는다. 입력/진행 구분은 원래 제출 문맥이 입증될 때만 공개한다. 그 밖의 충돌은 SIGNUP_UNAVAILABLE로 통일한다. 같은 키의 확인 대기는 유효한 제한 문맥에서 13으로 재조회하며 증명이 없으면 확인 결과를 공개하지 않는다. 취소·확정 실패한 시도의 키를 재활성화하지 않는다.
3. 확인이 필요할 때만 `/verify-email` → [09](#api-auth-09)·[13](#api-auth-13)으로 제한 문맥을 넘긴다. challengeId 단독 재개 금지, 5-2의 연결안은 제한된 HttpOnly 문맥을 서버가 별도로 설정하고 FE는 ID·목적·만료만 보관하는 방식이다. 실제 전달 수단·속성·소모·재개는 5-3 확정 조건이다. 취소는 미확인 시도에만 적용한다. 정상은 초기 공간·소속과 계정·자격·세션을 함께 확정한 후 `/onboarding`으로 간다. 공개 선택 의도와 검증된 returnTo를 보존하고 온보딩 이탈로 가입을 삭제하지 않는다. 초대 수락에는 이 일반 가입을 호출하지 않는다.
4. **실패·수용 조건** 중복/종결된 시도/연결 불가 때는 공개 409 SIGNUP_UNAVAILABLE로 “가입을 완료할 수 없어요. 로그인하거나 입력을 확인해 주세요”를 표시한다. 특정 계정/공급자·기존 소유자는 노출하지 않는다. 현 목 중복 문구와 차이가 있어 상태·시간에 따른 존재 추론 방지 범위는 Q-004에서 검증한다. 503 REGISTRATION_UNKNOWN은 대사 전 새 외부 실행을 금지한다. 완료 응답 유실은 동일 키와 본인 재검증으로 기존 완료를 식별하고 409 SIGNUP_CONTINUE_LOGIN으로 로그인 안내한다. 비밀 응답 재전송은 없다. 키까지 잃으면 정상 로그인으로 확인하고 미완료 외부 건은 자동 재생성하지 않는다. 07/NAV 조회만 실패한 경우 조회만 재시도한다. 동시 두 제출·외부 성공 직후 단절·초기 소속 실패·확인 전 취소에서 계정/공간이 각각 최대 한 번만 확정되는지 검증한다.

**복구 분기** 외부 성공 뒤 로컬 기록 실패는 처리권 만료 후 UNKNOWN으로 대사한다. 계정 생성·공간·Owner 소속·기기·발급 중 하나라도 실패하면 완료 T만 전부 취소하고 먼저 확보한 시도와 외부 결과는 보존한다. READY 재개는 동일한 의도·주체·가입 입력을 재검증한 뒤만 허용한다. 기존 계정으로의 일반 로그인은 미완료 가입을 묵시 완성하지 않는다. 서명 이후 commit 결과 불명도 같은 시도 대사로 분기한다. 소속 회수 뒤에는 과거 공간 ID를 사용해 다시 Owner가 되지 않는다. 같은 키 외에 원 시도와 결합된 제한 자격 또는 동일 외부 작업의 신뢰된 본인 증명이 있어야 상세 진행 상태를 보여 준다. 증명할 수 없는 익명 충돌에는 제공자·주체·작업 ID 및 진행 상태를 공개하지 않는다.

<a id="api-auth-03"></a>
## API-AUTH-03 — 이메일 로그인

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출·책임** User Web `/login`, 보호 화면 복귀. 비로그인 이메일 자격 검증과 세션 발급은 Auth가 담당한다. **신규** `POST /api/auth/login` · `auth.login.verify`.
- **요청 DTO** AuthLoginRequest = [이메일 입력](#email-input)의 email·password·captchaProof 선택·DeviceInput. Origin 필수, bearer·refresh·업무 키 없음. 예 `{"email":"member@example.test","password":"<기존 비밀값>","deviceSlot":"personal_laptop","deviceId":"client-3e49a11d"}`.
- **성공** 명시적 200 JSON AuthLoginResponse. 정상 예 `{"kind":"session","accountId":"U","onboardingRequired":false,"accessToken":"<App자격>","accessTokenExpiresAt":"T","refreshToken":null,"refreshContext":"<세대 선택값>"}` + refresh 설정. 추가 인증 예 `{"kind":"two-factor","limitedChallenge":{"id":"ch_9","purpose":"second-factor","status":"valid","expiresAt":"T"}}`만 반환하며 일반 쿠키를 설정하지 않는다.

[로그인 hook](../../../../FE/user-web/src/features/mock-auth/hooks/use-login.ts)의 필드별 검증과 store의 주소·비밀번호 길이 제한을 유지한다. 외부 verifier에서 이메일 자격을 확인하고 authority·subject 및 계정 상태를 검증한다. 이메일 자격 경로에서 검증된 authority·subject와 정규화한 로그인 주소가 모두 같은 AuthEmailIdentity에 귀속돼야 한다. 주소나 주체 어느 쪽이든 다른 귀속을 가리키면 발급·자동 수정을 중단하고 401 CREDENTIALS_INVALID로 안내한다. 기존 외부 bearer 교환에 비밀번호를 보내지 않는다. 추가 인증이 필요할 때만 `/two-factor`에서 [12](#api-auth-12)·13에 제한 문맥을 전달한다. 02와 같은 제한 전달 경계를 적용하고 추가 인증 완료 전에는 로그인 이력·정상 세션·기기를 확정하지 않는다. 비밀번호 복구 완료는 [11](#api-auth-11)의 로그인 복귀이고 자동 로그인하지 않는다.

일반 성공은 기기·세션과 로그인 메타데이터를 함께 저장한다. 기존 계정 기본 언어·통화·시간대를 접속값으로 바꾸지 않는다. 회사 설정 완료 여부는 5-6 소유 조회 결과로 결정한다. 자기 회사 설정 대상이 없는 기존 멤버는 onboardingRequired=false이고 소속이 없으면 NAV-01에서 접근을 거절한다. 정상 판정에 필요한 조회 자체가 실패하면 503 AUTH_UNAVAILABLE로 발급 T를 중단한다. 로그인 시 계정이나 소속을 생성하지 않는다. 07과 NAV-01로 본인/업무 권한을 확인하고 [복귀 규칙](#entry)으로 이동한다.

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
2. 가입 키가 있으면 같은 의도의 완료·진행 여부를 먼저 검증한다. 완료한 가입 응답을 재생하지 않는다. 별개 로그인에서 검증된 연결은 기존 계정으로만 진입한다. 신뢰된 기존 연결과 legacy 후보를 모두 조회하고 서로 다른 내부 소유자이거나 주체의 의미가 불명확하면 승격하지 않는다. 새 signup 시도에 이미 연결된 주체는 409 SIGNUP_CONTINUE_LOGIN으로 기존 로그인에 안내한다. 미연결 login은 401 CREDENTIALS_INVALID로 안내하고 임의 가입하지 않는다. 명시적 signup만 02의 일반 가입 공동 확정·응답 소실 규칙을 사용한다. 상충하는 기존 연결은 409 OAuthAccountConflict로 중단하고 수동 입력 이메일로 해결하지 않는다. 신규·기존 모두 신뢰 가능한 이메일 확인 근거가 부족하면 422 AUTH_PROVIDER_EMAIL_REQUIRED로 거절하는 안이다. 이미 연결된 주소가 다른 자격과 충돌하면 덮어쓰지 않는다. 검증된 소셜 이메일이 기존 계정에만 맞는 경우도 연결/추가 생성 없이 충돌로 보류한다. 명시적 가입은 같은 키의 진행 중·불일치·완료 유실에 02와 같은 409/503 및 재인증 규칙을 쓴다. intent가 없는 구형 요청은 이행 기간의 검증된 기존 연결로 한정하고 종료 시 거절하는 **비호환 변경**이다. 구형 신규 생성·이메일 자동 연결·초기 관리자 설정 의존자를 조사해 이행 전 live 전환을 막는다.
3. [저장소](../../../../BE/src/modules/auth/infrastructure/persistence/prisma-auth.repository.ts)는 활성 슬롯을 조회하고 같은 hash이면 마지막 확인·label 갱신, 다른 기기면 허용된 명시적 교체에만 기존 기기와 세션 종료 후 새 기기를 등록한다. 같은 기기의 유효 세션은 행을 재사용해 회전한다. 제안은 이때 [이전 발급 순번을 검사](../DB-SCHEMA/AUTH.md#commit)하고 loginVersion을 높여 서명·본인 조회까지 한 T에서 처리한다. 기존 계정 로그인에는 활성·미삭제 확인 뒤에만 로그인 메타데이터를 기록한다. 기기 교체가 실패하면 기존 세션 회수도 rollback한다. 발급 후 07/NAV-01의 실제 문맥으로 복귀한다. 가입은 02처럼 초기 설정으로 이동하며 04의 기존 user 응답에 없는 업무 소속·회사 설정 상태는 NAV-01에서 읽는다. 추가 확인이 필요한 공급자는 현 04 정상 응답으로 우회하지 않고 5-3과 분기 확정 전 연결을 보류한다.
4. **오류·수용 조건** 현재 bearer 형식은 401, verifier에서 잡는 실패는 502 AUTH_PROVIDER_EXCHANGE_FAILED(error), 이메일을 얻지 못하면 422 AUTH_PROVIDER_EMAIL_REQUIRED(warn)다. “인증을 완료할 수 없어요” 또는 “제공자의 이메일을 확인해 주세요”를 사용한다. 외부 오류를 임의로 401/503으로 재분류하지 않는다. 기기 충돌·비활성은 공통 표 적용. 실패/취소 시 원래 폼과 초점을 복원한다. 전체 문서 이동 후에는 비밀을 복원하지 않고 비밀 아닌 선택 의도·허용 경로만 복구한다. 같은 callback 자동 재송신 금지. 재시도는 새 외부 증명으로 기존 주체를 재확인한다. 중복 주체·legacy 충돌·다른 주체의 같은 이메일·동시 교체·취소 후 지연 성공을 검증한다. 교환 결과를 받지 못했을 때 명시적 가입은 원 시도를 대사하고 기존 로그인은 새 외부 자격으로 재인증한다. 검증되지 않은 callback을 되풀이하거나 현재 쿠키에서 다른 계정으로 복귀하지 않는다.

<a id="api-auth-05"></a>
## API-AUTH-05 — App 세션 갱신

- **연결 요구·관계:** [REQ-AUTH-003](../../FUNCTIONAL_SPEC.md#fn-req-auth-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-003)
- **호출·책임** User Web live 세션 복원/갱신. Auth가 현재 refresh 하나를 소모한다. **변경** `POST /api/auth/refresh` · `auth.session.refresh`.
- **요청 DTO** AuthRefreshRequest. 현행 필수 Origin과 고정 이름 쿠키. 전환 예 `Origin: https://app.example.test`, `X-Auth-Context: <세대 선택값>`, `Cookie: sales_b2c_refresh.<세대 선택값>=<현재값>` 모두 필수. body·App bearer·업무 키 없음. [이행 규칙](#browser-context) 적용.
- **성공** 201 JSON AuthTokenResponse(계약명 AuthRefreshResponse) + 교체된 refresh 쿠키. 예 `{"accessToken":"<새 App자격>","accessTokenExpiresAt":"T","refreshToken":null,"user":{"id":"U","externalAuthUserId":null,"name":"한결","email":"member@example.test","platformRole":"USER","status":"ACTIVE","timeZone":"Asia/Seoul","preferredLocale":"ko-KR","countryCode":"KR","defaultCurrencyCode":"KRW","signupLocale":"ko-KR","signupCountryCode":null,"signupTimeZone":"Asia/Seoul","lastLoginLocale":"en","lastLoginCountryCode":"KR","lastLoginTimeZone":"Asia/Seoul","jobSelectOnboardingCompletedAt":null}}`. device는 생략한다.

[현행 use case](../../../../BE/src/modules/auth/application/use-cases/refresh-app-token.use-case.ts)는 Origin 확인 → HMAC으로 ACTIVE 조회 → 회수/만료와 User.status 확인 → ID로 먼저 회전 저장 → 서명 → me 재조회 순이다. 현재 조건에서 동일 해시의 동시 소비, 기기 상태·deletedAt, 서명/조회 실패 시 기존 값 보존은 보장되지 않는다.

**제안** [공동 확정](../DB-SCHEMA/AUTH.md#commit)에서 이전 해시와 현행 자격 조건을 모두 검사한다. 성공한 한 요청만 같은 세션·loginVersion으로 새 refresh 해시·lastUsedAt·expiresAt과 서명 결과를 확정한다. 0행은 401 Unauthorized로 거절하며 현재 쿠키를 삭제하지 않는다. 로그인·refresh·로그아웃의 순서를 직렬화한다. 재사용 키나 응답 cache·outbox는 없다.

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

**수용 조건** 401은 유효한 현행 User 문맥에서만 05를 한 번 조정하고 실패하면 로그인으로 복귀한다. 403은 접근을 중단하고 5xx는 본인 조회만 재시도한다. 로그아웃 중에는 갱신하지 않는다. 성공해도 [NAV-01](NAV_API.md#api-nav-01)의 accountId·공간·소속·역할·프로젝트 범위·회사 설정 결과를 확인하기 전 업무를 열지 않는다. 소속 없음/회수 시 빈 권한을 Owner로 보충하지 않는다. 5-4에서 접근 거절과 조회 실패를 다시 대조한다. 5-7과 기존 nullable 프로필 및 언어 이행도 확인한다. 예상 계정·열린 소속·문맥 세대와 응답을 비교한다. 권한 없음과 조회 장애를 구분하고 07 성공 후 NAV 실패는 NAV만 재조회한다.

<a id="api-auth-08"></a>
## API-AUTH-08 — 관리자 자격 확인

- **연결 요구·관계:** [REQ-ADM-001](../../FUNCTIONAL_SPEC.md#fn-req-adm-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-adm-001) · [REQ-ADM-002](../../FUNCTIONAL_SPEC.md#fn-req-adm-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-adm-002)
- **호출·책임** 별도 Admin Web 로그인·재시도. AuthGuard + AdminGuard → Auth의 현재 관리자 자격 조회. **재사용** `GET /admin/api/me` · `auth.admin.me.verify`.
- **요청 DTO** AuthAdminRequest. 예 `Authorization: Bearer <관리자 App자격>`. 입력을 trim한 뒤 비어 있으면 요청하지 않는다. body·refresh·사용자 지정·업무 키 없음.
- **성공** 200 JSON [AdminMeResponse](#session-response) `{"id":"U","externalAuthUserId":null,"name":null,"email":null,"platformRole":"ADMIN","timeZone":"Asia/Seoul","preferredLocale":"ko-KR","countryCode":"KR","defaultCurrencyCode":"KRW"}`. 쿠키 변화 없음. 자격 확인만 하며 쓰기 transaction·outbox·새 운영 기능 없음.

**현재** [관리자 로그인](../../../../FE/admin-web/src/pages/login/index.tsx) → [인증 provider](../../../../FE/admin-web/src/features/auth/auth-provider.tsx) → [별도 client](../../../../FE/admin-web/src/lib/admin-api-client.ts)는 모듈 토큰을 먼저 지정하고 JSON을 AdminMe로 단언한다. 비정상 status는 일반 Error다. 서버 [AdminGuard](../../../../BE/src/shared/presentation/guards/admin.guard.ts)는 요청 문맥의 플랫폼 ADMIN을 확인한다. [controller](../../../../BE/src/modules/auth/presentation/http/me.controller.ts)는 GetMe 재조회 후 ADMIN 상수를 넣는 mapper를 사용한다. guard 이후 역할 변경 가능성을 고려해 응답을 만드는 시점에도 같은 활성 계정·세션·역할을 한 조회로 검증하도록 제안한다. Owner 지위만으로 통과할 수 없다. 다른 보호 API도 독립적으로 검사한다.

**Q-028 설계와 수용 조건**

1. 현재 await 성공은 user/role을 기록하고 실패는 token/user/role을 지우며 finally는 pending을 내린다. logout은 모듈 토큰·사용자·역할·오류를 정리하지만 진행 중인 요청에 대한 무효화 검사가 없다. 제출 버튼은 pending/공백에서 비활성화되지만 입력란의 로컬 token은 실패 시 남을 수 있고 편집만으로 이전 검증이 취소되지 않는다. 이는 소스상 위험이며 실제 경합 재현과 제품 수정은 미실행이다.
2. 제안은 provider가 로그인 시도·대기 중 입력 변경·재시도·계정 전환·로그아웃·언마운트에 세대를 올리고 이전 AbortController를 중단하는 것이다. 시도마다 토큰을 요청 옵션으로만 전달하고 signal을 fetch까지 연결한다. 검증 중에는 이전 보호 데이터와 권한을 비운다. 현재 앱 인스턴스·세션 문맥·세대·시도와 일치하는 성공만 응답 형식과 ADMIN을 확인해 토큰/사용자/역할을 함께 적용한다. catch·finally·오류 삭제·화면 이동도 같은 조건을 통과해야 한다.
   - 현재 [context](../../../../FE/admin-web/src/features/auth/auth-context.ts)의 `loginWithAccessToken`의 `Promise<void>` 완료만으로 이동하지 않는다. [getAdminMe](../../../../FE/admin-web/src/features/auth/api/admin-auth-api.ts)에서 요청 전용 자격과 signal을 전달하도록 바꾼다. client의 `options.accessToken ?? adminAccessToken`은 null이어도 이전 토큰을 사용할 수 있다. 검증 호출은 이 fallback을 금지하고 빈 자격은 요청 전 중단한다. 상태·안전한 오류 code를 구분하고 입력 토큰을 반환·기록하지 않는다.
   - 입력 변경·이탈 시 취소된 시도의 pending을 즉시 정리하고 새 입력을 보존한다. 페이지 이탈은 provider가 남아 있어도 해당 미완료 시도만 무효화한다. 성공 이동으로 인한 로그인 페이지 해제는 이미 채택한 세션을 지우지 않는다. 재진입 시 미확인 자격 복원은 금지한다. 응답의 필수 필드 타입·nullable·ADMIN, 현재 시도가 보낸 자격에 대한 서버 결과인지 확인한 뒤에만 isAuthenticated를 세운다. 입력 토큰을 브라우저에서 임의 디코딩해 계정·권한을 확정하지 않는다. 이전 시도의 finally에 의존해 새 pending을 해제하지 않는다.
3. 401 “토큰을 확인해 주세요”, 403 중첩 error.code=ADMIN_FORBIDDEN(warn) “관리자 권한이 필요해요”, InactiveUser·5xx·잘못된 성공 응답은 보호 화면을 닫고 현재 시도의 자격/상태를 제거한다. 실패/로그아웃에는 현재 입력란의 비밀도 지우도록 제안한다. 이전 세대 실패는 새 입력을 지우지 않는다. 현재의 폼 재사용 방식이 바뀌므로 재입력·재시도를 함께 검증한다. 로그아웃은 pending/오류까지 즉시 해제한다. Admin 앱의 자체 로그아웃은 서버의 User 세션 회수나 자동 05는 호출하지 않는다.
4. [보호 경로](../../../../FE/admin-web/src/features/auth/protected-admin-route.tsx)의 pathname+search를 로그인 state로 넘긴다. 현행 startsWith("/") 확인을 동일 origin의 허용 보호 경로 검사로 보강한다. 외부·로그인 순환·없는 경로는 `/`로 보낸다. 유효 ADMIN만 원래 화면을 연다. A 진행→로그아웃→A 성공, A 실패가 B 성공 뒤 도착, A finally가 B 대기 중 도착, 일반 사용자·만료·역할 변경·없는 경로 복귀를 각각 실행 검증해야 한다. [현 라우터](../../../../FE/admin-web/src/app/router/router.tsx)의 보호 목적지는 `/`다. 이중 슬래시·역슬래시·잘못된 인코딩·민감 query를 거절하고 명시적으로 허용된 검색 조건만 넘긴다. guard 이후 재조회에서 세션 회수·세대 불일치는 401로 우선 거절한다. 유효 세션에서 계정 비활성은 403 InactiveUser, 역할 상실은 403 ADMIN_FORBIDDEN으로 거절한다. 같은 읽기에서 확인한 역할로만 매핑한다. 응답 전송 후의 변경은 다음 보호 요청에서 다시 판정한다.

<a id="entry"></a>
## 5-2 화면 적용과 후행 검증

| 관련 요구 | 후속 구현·수용 기준 |
| --- | --- |
| REQ-QUA-001·007 | User의 한국어 기본·일본어·영어에서 입력/초점/선택을 유지한다. 조합 중 제출·중복 클릭을 막고 키보드·좁은 화면·다이얼로그 복귀를 검증한다. 기존 BE의 ja → ko-KR fallback으로 FE 선택을 덮지 않는다. ja 저장·응답 소비자 전환을 5-7과 확인한다. Admin 언어 확대 없음 |
| REQ-QUA-002·003·005 | User의 entry lifetime·revision·Abort와 live 자격 세대를 구분한다. 입력 수정/이탈/문맥 변경 시 이전 요청의 결과·오류·pending·이동을 폐기한다. 같은 화면 오류는 일반 입력을 유지하고 성공/문맥 종료 시 비밀번호를 지운다. 저장된 계정은 새 로그인으로 조회하며 mock 메모리 초기화를 서버 삭제로 옮기지 않는다 |
| REQ-QUA-004·008·009 | User mock/live와 Admin의 자격·provider·캐시를 분리한다. 비밀은 URL·영속 web storage·query key·분석 로그에 넣지 않는다. 07/08의 본인 조회로 업무/파일 접근을 부여하지 않는다. 5-5에서 파일별 권한을 다시 확인한다 |
| REQ-QUA-006·010 | TTL과 회수·로그인 시각은 UTC 순간이다. 표시 언어가 기존 업무 통화·날짜를 바꾸지 않는다. 장애 추적·복구 시간·브라우저 안정성은 Q-026 실행 전 미확인 |
| REQ-QUA-011·012 | 안내/목 성공·공급자 접수·실제 인증·내부 확정을 구분한다. 가입으로 외부 메일·결제·공개 선택 상품 구매를 확정하지 않는다 |

[복귀 함수](../../../../FE/user-web/src/features/preview/model/preview-return-path.ts)는 `/app` 경계와 동일 origin을 확인하고 역슬래시·잘못된 경로 인코딩·탈출을 거절한다. 유효 경로의 ID 대소문자·query·hash를 보존하며 기본은 `/app`이다. 이메일 로그인은 추가 인증 → 초기 설정 필요 시 `/onboarding`과 검증된 returnTo → 설정 완료 후 공개 선택이 있으면 `/auth/continue` → 그 외 허용 목적지 순으로 분기한다. 인증 중 취소와 이미 확정된 가입/회수의 취소를 구분한다. mock의 actorId와 live 계정/소속 매핑은 분리한다.

5-3은 09~13 및 계정 삭제 요청의 제한 자격 수명·복구·회수 연결만 인계받는다. 5-4는 일반 가입 초기 공간, 초대 신규/기존 수락, 소속 회수와 NAV-01을 소유한다. 5-6은 회사 설정 완료 판정, 5-7은 표시 프로필과 로그인 주소의 분리를 재확인한다. [미결](../../OPEN_QUESTIONS.md#auth-5-2)과 코드 이행·실행 검증이 남아 있다. 5-5와 인증된 모든 업무는 검증된 계정·세션·세대를 받아 소속·프로젝트·대상별 권한을 다시 확인한다. 외부 주체, 이전 화면의 Actor, ADMIN 값은 파일이나 업무의 접근 근거가 아니다. 5-6은 대상 공간이 지정된 설정 완료 결과, 5-7은 기존 표시값과 언어의 읽기/변경 경계만 소유한다.

## 5-3 소유 구간 · 4단계 윤곽 유지

다음 09~13의 상세 설계는 아직 시작하지 않았다.

<a id="api-auth-09"></a>
## API-AUTH-09 — 메일 확인 challenge 처리

- **연결 요구·관계:** [REQ-AUTH-004](../../FUNCTIONAL_SPEC.md#fn-req-auth-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-004)
- **호출 화면·소비자:** 공개/인증 경계 — `/verify-email`, 요청 주소는 별도 안내; 현재 시나리오 경계 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/email-challenges/:challengeId/actions` · S. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthEmailchallengeRequest`:** body action:confirm/cancel,proof?:string(confirm 필수); challengeId path. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthEmailchallengeResponse`:** 200 action별 결과. confirm: verified:true,accountId,workspaceId,onboardingRequired:true,session(accessToken/만료와 refresh cookie),nextAction:onboarding. cancel: challengeStatus:cancelled,nextAction:signup,일반 session 없음.
- **처리·데이터 연결:** 대상/용도/만료/상태 확인→confirm은 미확인 계정 활성화와 정상 세션 성립을 함께 보장해 온보딩으로 연결한다. cancel은 해당 미확인 가입/challenge만 정리하고 기존 계정·다른 공간을 보존한다.
- **저장·rollback·이력:** H/T: confirm의 verified+challenge 소비+정상 세션, cancel의 해당 challenge/미확인 가입 정리가 각각 확정 단위다. 외부 자격 소유 시 공급자 처리와 로컬 확정을 분리하고 결과 불명 복구를 남긴다. 비밀 session 응답은 일반 업무 cache에 넣지 않는다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** challenge/복구 의도+용도+서버 검증 문맥으로 재요청과 새 요청을 구분한다. 소비된 확인은 동일 결과 상태만 복구하고 인증 성공 응답을 일반 cache에 보존하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 proof,409 expired/used/cancelled,404 대상. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 메일 발송 자체는 signup/명시 재요청의 공급자 조건에 종속. 정상 가입의 보편 필수 단계/새 메일 UI 추가 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.emailChallenge.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-10"></a>
## API-AUTH-10 — 비밀번호 복구 요청

- **연결 요구·관계:** [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005)
- **호출 화면·소비자:** 공개/인증 경계 — `/password/reset` → `/password/new` 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/password-resets` · P. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthResetstartRequest`:** body email:string(≤256),captchaProof?:string. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthResetstartResponse`:** 202 일반 접수 안내; 계정 존재/복구 code/비밀번호 반환 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 새 유효 의도에서 이전 challenge 폐기. 대상 없는/미확인 이메일도 일반 안내. Auth가 전달 의도와 복구 범위 소유.
- **저장·rollback·이력:** E: 이전 challenge 회수+새 유효 challenge/전달 의도 T, 외부 메일 DB 밖. 실패/취소가 이미 폐기한 링크를 복원하지 않음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** challenge/복구 의도+용도+서버 검증 문맥으로 재요청과 새 요청을 구분한다. 소비된 확인은 동일 결과 상태만 복구하고 인증 성공 응답을 일반 cache에 보존하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 이메일,429,503. 동일 요청 키는 새 challenge 발급/메일 중복 없이 같은 접수. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 실제 메일 공급자·링크 수명/보안은 Q-004/027. FE 개발용 challenge를 응답에 노출하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [새 비밀번호 입력](<../../../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts>). event key `onehand.auth.resetStart.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-11"></a>
## API-AUTH-11 — 비밀번호 복구 확정·취소

- **연결 요구·관계:** [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005)
- **호출 화면·소비자:** 공개/인증 경계 — `/password/reset` → `/password/new` 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/password-resets/:challengeId/actions` · S. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthResetfinishRequest`:** body action:complete/cancel,proof:string,newPassword?:string(complete시10~128·3종). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthResetfinishResponse`:** 200 completed/cancelled, nextAction:login; 자동 세션 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 유효 제한 proof→해당 자격 변경→현재 FE의 세션 종료·challenge used를 연결한다. 전체 기기 세션 회수 범위는 현재 목만으로 확정하지 않으며 Q-004에서 후속 판단한다. action=cancel은 복구 의도 이탈 시 해당 challenge만 회수한다. 저장 중 취소 버튼의 Abort는 challenge 취소 명령과 구분하고 이미 변경된 비밀번호를 되돌린다고 약속하지 않는다.
- **저장·rollback·이력:** E/H: 외부 자격 변경과 로컬 challenge/세션 회수 결과 기록 분리. 외부 성공 후 로컬 실패를 재변경으로 복구하지 않음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** challenge/복구 의도+용도+서버 검증 문맥으로 재요청과 새 요청을 구분한다. 소비된 확인은 동일 결과 상태만 복구하고 인증 성공 응답을 일반 cache에 보존하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 강도,409 만료/사용됨,503 resultUnknown. 취소는 기존 비밀번호 보존. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 자격 소유 공급자와 다중 세션 회수 방식은5단계. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [새 비밀번호 입력](<../../../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts>). event key `onehand.auth.resetFinish.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-12"></a>
## API-AUTH-12 — 추가 인증 challenge 확인·재요청·취소

- **연결 요구·관계:** [REQ-AUTH-006](../../FUNCTIONAL_SPEC.md#fn-req-auth-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-006)
- **호출 화면·소비자:** 공개/인증 경계 — `/two-factor`, 추가 인증 목 시나리오 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/auth/second-factor-challenges/:challengeId/actions` · S. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `AuthTwofactorRequest`:** body action:verify/resend/cancel,code?:string(verify 필수); limited session proof. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `AuthTwofactorResponse`:** 200 action별 결과. verify: 정상 session,accountId,workspaceId,onboardingRequired. 복귀 경로는 FE가 보존·검증한다. resend: 교체된 limitedChallenge{id,status,expiresAt:UTC|null,attemptState}; 기존 ID는 무효. cancel: cancelled,session 없음. 실제 code 원문은 반환하지 않는다.
- **처리·데이터 연결:** Auth가 제한 세션의 challenge를 검증. resend는 이전 challenge 폐기/새 의도, cancel은 완전 세션 미발급.
- **저장·rollback·이력:** H/E: 로컬 challenge/attempt/session 원자 처리; 실제 검증 공급자 DB 밖. 적용 대상/방식 Q-004 확정 전 구현 보류. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** challenge/복구 의도+용도+서버 검증 문맥으로 재요청과 새 요청을 구분한다. 소비된 확인은 동일 결과 상태만 복구하고 인증 성공 응답을 일반 cache에 보존하지 않는다. 비밀번호·code·token을 요청 fingerprint/응답 cache에 남기지 않는다. 자격 응답 소실 복구와 회전 충돌의 상세 정책은5단계; 외부 발송이 확정된 명령만 별도 durable 처리 기록을 검토(C06).
- **오류·FE 복구:** 400 code,409 expired/replaced,429,503; 이전 응답 무시. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. FE 목3회 실패·새 코드 시도0은 관찰값, 실제 공급자 정책으로 확정하지 않음. 등록 UI 신설 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.auth.twoFactor.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-auth-13"></a>
## API-AUTH-13 — 제한된 인증 challenge 상태 확인

- **연결 요구·관계:** [REQ-AUTH-004](../../FUNCTIONAL_SPEC.md#fn-req-auth-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-004) · [REQ-AUTH-005](../../FUNCTIONAL_SPEC.md#fn-req-auth-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-005) · [REQ-AUTH-006](../../FUNCTIONAL_SPEC.md#fn-req-auth-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-006)
- **호출 화면·소비자:** User Web 이메일 확인/복구 링크/추가 인증 화면 진입·결과 확인. 현재 store의 challenge 유효성 조회를 서버로 연결하는 기술 후보이며 새 인증 절차가 아니다.
- **담당·목적:** Auth application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/auth/challenges/:challengeId` · S. 유효한 링크/제한 세션 proof를 검증한다. ID나 이메일만으로 상태를 열람하지 못한다.
- **요청 DTO 후보 `AuthChallengeStatusRequest`:** path challengeId:id, query purpose:email-verification/password-reset/second-factor. proof는 제한 인증 header 또는 HttpOnly challenge cookie 후보이며 전달 방식은5단계. GET body 없음. proof를 URL/query/log에 넣지 않는다.
- **응답 DTO 후보 `AuthChallengeStatusResponse`:** 200 purpose,status:valid/expired/used/cancelled/replaced,expiresAt:UTC|null,nextAction. 비밀번호·code·token·계정 존재 여부·actorId·이메일은 반환하지 않는다. 갱신 challenge는 해당 신규 proof 문맥에서만 읽는다.
- **처리·데이터 연결:** 제한 자격/대상/용도 확인→상태만 조회. 화면 valid/사용불가 분기와 이미 완료한 결과 복구에 사용한다. 조회는 challenge를 소비하거나 세션을 발급하지 않는다.
- **저장·rollback·이력:** R: 읽기 전용. transaction/rollback/업무 이력/outbox 없음. 만료 판정은 서버 시각 기준이다. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** GET 재시도만 허용. 일반 업무 idempotency cache 없음, 응답은 민감 인증 문맥의 no-store 후보. 공급자 검증 정책과 결과 불명 복구는 Q-004/5단계에서 확정한다.
- **오류·FE 복구:** 400 purpose,401/404 제한 자격/대상 거절,429/503. 상태 조회 실패를 유효 또는 사용됨으로 추정하지 않는다. 동일 링크 재조회와 새 복구 요청을 분리한다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 현재 FE의 resetChallenge/emailChallenge/twoFactor 조회와 유효 분기를 보존한다. 목 actorId/표본code를 공개 DTO로 복사하지 않는다. 링크 수명·proof 전달/보존은 미확정.
- **근거·관측:** [인증 store](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [복구 링크 훅](<../../../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts>). event key `onehand.auth.challengeStatus.succeeded/failed`; C09의 requestId/민감정보 제거와 C10의 한국어 주석 기준 적용. [C10](COMMON.md#comments) 적용. requestId·안전한 결과 분류·민감정보 제거는 [C09](COMMON.md#observability)를 적용한다.
