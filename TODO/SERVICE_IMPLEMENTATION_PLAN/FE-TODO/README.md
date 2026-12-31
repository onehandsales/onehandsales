# 화면과 adapter 구현 경계

필수 선행 [기술 기준](../../../AGENT/PM_AGENT/CONVENTION/TODO_SOFTWARE_AGENT_REFERENCE.md) · [두 앱과 기존 검수 환경](../../../FE/README.md) · [실제 사용처](../FE_COVERAGE.md) · [행별 계약](../COMMON/GOAL-SPECS/STAGE7.md) · [수용 조건](../COMMON/GOAL-WORK-ORDER.md#schedule). [7-B01](../EXECUTION_PLAN.md#stage7-b01)은 BE 내부에 한정한다. [7-06 격리 구현·별도 검토](../EXECUTION_PLAN.md#stage7-b04-review)를 마쳤으며 실제 업무 화면의 live 전환은 미착수다.

| 7단계 화면·조합 | 실제 수정 출발점 | 확인할 인계 |
| --- | --- | --- |
| 06·16·20·24 | [User](../../../FE/user-web/ARCHITECTURE.md)의 src/app·pages·lib·features/auth·mock-auth·workspace·app-shell | 앱 조립 → client → 자격별 adapter → feature hook → page. 방문/요청 수명, 정상 회전·새 로그인, 초대·공개 복귀를 분리한다 |
| 09 | [Admin](../../../FE/admin-web/ARCHITECTURE.md)의 src/features/auth·lib·pages | admin-api-client와 자체 provider만 사용한다. 형식 검증·목적지 허용 목록·취소·logout·이전 finally를 검사한다 |
| 29·33·35 | User의 components·hooks와 company-setup·company-settings·document-branding·client-portal·account-settings | 사진·로고의 바이트 URL 해제, 최초 설정과 편집, 알림 선호와 실제 권한을 분리한다 |
| 40·46·49 | clients·team·invitations·projects | 선택지·낡은 접근판·고객 선저장, 직접 URL과 검색 조건 보존을 검사한다 |
| 55·58·64·67 | tasks·task-template·time-tracking·services | 담당 회수·상태·복사 실패와 경과 초·표시 금액·종료한 서비스 사본을 구분한다 |
| 75·79·82·85 | scheduling·schedule·proposals·follow-up-delivery·contracts | 현재 설정·공개 링크·사본·서명 이후 읽기, 외부 권한 거절과 진짜 빈 슬롯을 검사한다 |
| 88·93·97 | invoices와 연결 설정·시간 선택 화면 | 카드 연결, 청구 본문, 전달·입금·취소의 독립 성공과 재조회만 가능한 상태를 확인한다 |
| 102·105·107 | forms와 공개·내부 페이지 | 이전 게시본과 새 방문, 제출 자격·파일 세대, 최소 접수와 답변 권한을 분리한다 |
| 114·115·118 | bookkeeping·account-settings·projects | 원 결과와 현재 원본, 필터 전체와 선택, CSV 보기와 파일 입력을 구분한다 |
| 119~123 | clients·projects·global-search·dashboard·app-i18n·public-*·referral·perks | 후속 상세 인가, 읽기 조합과 정적 처리, 제한 개요와 메일 원문 폐기를 검사한다 |
| 128·131 | product-subscription·account-settings | 격리된 결제 입력·허가·영수증·해지·의견의 서로 다른 복귀를 확인한다 |

## 전환과 회귀

- 06에서 허용한 모드와 네트워크를 app/provider에서 결정한다. 같은 자격·업무 원본을 읽고 쓰는 경로를 한 묶음으로 전환한다. 새 adapter는 별도 환경에서 시험한다. 아직 목에 있는 다른 원본의 ID·세션·표본을 실서버에 넘기지 않는다. live 실패 시 목 대체·이중 저장 금지. 구 소비자가 모르는 필수 필드·헤더·판·오류는 전환 전 차단한다.
- 화면은 feature 공개 API로 조합한다. 로컬 초안·파일·선택과 조회 cache를 나눈다. 같은 URL의 다른 헤더·세대·복귀 조건을 병합하지 않는다. [원본별 무효화](../COMMON/API-SPEC/COMMON.md#stage6-cross-api)와 [같은 키 재생성](../COMMON/API-SPEC/COMMON.md#commit-guard)을 검사한다. 확정 후 GET 실패에는 읽기 Retry만 제공한다. 권한 상실 뒤 이전 방문의 민감 정보는 가린다.
- 각 화면에서 최초·직접·잘못된 경로, 이탈·뒤로·앞으로·동일 URL, 지연된 성공/오류/종료·알림, 취소·재조회·다중 탭을 시험한다. User 세 언어 변경 중 원문·초점·IME·키보드·터치·확대·좁은 화면·동작 축소를 검사한다. Admin에 User의 언어·도구를 강제하지 않는다. 사용자 검수 탭·목 자료·공유 캐시를 보존하고 기존 승인 화면과 차이를 남긴다.

<a id="b04-screen"></a>
## 06 · 화면 적용과 이전 요청 차단 · 별도 검토 완료

[B04-D1](../COMMON/GOAL-WORK-ORDER.md#b04-contract) 범위의 7-06 계약은 confirmed다. [7-05 선행 통과 기록](../EXECUTION_PLAN.md#stage7-b04-05)을 남긴 뒤 [수용 시험](../COMMON/API-SPEC/COMMON.md#b04-tests) 범위에서 격리 구현했다.

[공통 전송의 역할](../COMMON/API-SPEC/COMMON.md#b04-user)을 [앱 조립](../../../FE/user-web/src/app/providers/app-providers.tsx)과 업무별 adapter 사이에 한정한다. [라우터](../../../FE/user-web/src/app/router/router.tsx)·[경계](../../../FE/user-web/src/app/router/route-boundaries.tsx)·[앱 셸](../../../FE/user-web/src/app/layouts/app-shell.tsx)은 공개·내부·공유, 전역 검색·타이머·생성 창 등 서로 다른 QueryScope를 쓴다. 한 캐시의 clear만으로 다른 화면·재방문을 보호할 수 없다.

1. **문맥과 방문**. 앱이 모드·로그인 세대·계정·공간·소속·접근판, 기능이 방문·모달 열림·대상·조건·시도 수명을 소유한다. 라우터가 이전 key를 복구해도 새 방문 표지를 발급한다. 같은 URL 재진입, 닫았다 다시 연 창, 잘못된 query 조합이나 타 공간 router state의 이전 복귀값은 채택하지 않는다. 이전 시도를 동기 무효화하고 effect 정리와 실제 신호 취소를 잇는다. 개발 StrictMode의 구독 재설정도 종료된 방문을 부활시키지 않는다.
2. **원본·조회**. 같은 모드·주체·자격·방문·조건·판본·무효화 세대의 공유 가능 읽기만 합친다. 공통 client에는 별도 응답 캐시·요청 병합을 만들지 않는다. Query에는 민감한 값 대신 수명 내 일대일 대응하는 식별자를 사용한다. 결과 확인·민감 원문·명령은 병합하지 않는다. 한 구독의 종료가 다른 유효 구독의 전송을 취소하지 않도록 Query와 방문 신호의 소유자를 구분한다. 교차 화면 의존성은 원본별 무효화 표지를 구독보다 오래 유지해 송신과 확정 인지 각각에서 바꾼다. 캐시 제거 후에도 겹치는 이전 시도와 같은 표지를 재사용하지 않는다.
3. **입력과 결과**. 최초 유효 제출에서 렌더 전 잠금, 최신 입력·판본·파일·선택·키를 고정한다. 불명·중복 클릭은 새 의도로 처리하지 않는다. 저장 중 후속 편집을 허용한 화면은 별도 초안으로 유지하고 확정된 판까지만 clean 처리한다. 성공·오류·finally·Retry·알림·초점·이동 모두 현재 방문과 해당 시도에서만 적용한다. 이탈한 명령의 효과 확인은 허용된 동일 주체의 원 의도에만 귀속한다. 화면 전체에 이전 결과를 publish하지 않는다. 저장 후 조회만 실패하면 확정 ID와 최소 복귀 근거를 유지하고 읽기만 다시 시도한다.
4. **폐기**. 일시 읽기 실패는 같은 권한의 표시 가능한 자료와 원입력을 구별해 보존한다. 대체 화면·placeholder로 명령을 허용하지 않는다. 권한 회수·재가입·세대 변경 시 민감 표시·쿼리·복귀값·파일 읽기·Object URL·기밀 입력을 닫는다. 뒤로/앞으로·pagehide/pageshow·탭 복원 시 민감 정보는 가린 채 현재 권한과 실제 부모를 재검증한다. 확인 실패는 접근 가능이나 0건으로 취급하지 않는다. 다른 탭에 토큰·원문·명령 키를 방송하지 않는다.
5. **언어와 접근**. ko/ja/en 변경은 안전한 오류 문구만 다시 표시하며 초안·타이머·파일·선택·제출값을 초기화하지 않는다. IME 조합·종료 직후 Enter·229와 명시 제출을 분리한다. 유효한 현재 화면에서 첫 오류 필드 또는 alert로 안내하고, 닫을 때 유효한 호출자로 복귀한다. 이미 옮긴 외부 초점을 빼앗지 않는다. 키보드·터치·좁은 폭·확대·동작 줄이기를 확인한다. VoiceOver 음성은 기존 제외를 유지한다.

**첫 송신의 지연**. retry=false만으로 오프라인에서 대기한 첫 실행을 막을 수 없다. 새 live 변경은 연결 복구·focus·복원 시 자동 시작되는 대기열에 넣지 않는다. 업무 hook이 송신을 결정하고 adapter가 fetch 직전에도 현재 문맥·방문·의도·취소·시한을 대조한다. 이전 문맥이거나 이미 취소됐으면 호출 0회다. 이미 송신한 변경은 [효과 판정](../COMMON/API-SPEC/COMMON.md#b04-user)을 유지한다. 조회도 재연결·재마운트가 명시적 Retry나 원 결과 확인을 대신하지 않게 한다. 일반 읽기의 새 호출은 유효한 현재 구독과 업무별 조회 조건을 만족할 때만 허용한다.

[공통 client](../../../FE/user-web/src/lib/http/user-http.ts)는 요청별 취소 구독과 실제 송신 헤더를 고정한다. [판독기](../../../FE/user-web/src/lib/http/http-response.ts)의 구조 검사 후 adapter의 **동기** decode가 status별 허용 키와 필수 헤더·판·대상까지 검증한다. 판독 불가 시 예외로 닫고 falsy 값을 임의로 오류나 성공으로 해석하지 않는다. 오류 쌍은 중복 등록하지 않는다. noEffect는 해당 시도에 대해 미적용이 보장될 때만 true다. 401 등에서 현재 주체의 표시 폐기와 자격 회전은 소유자가 구분한다.

[시도·원본·제출](../../../FE/user-web/src/lib/http/request-lifetime.ts)의 수명은 화면·세대 단위로 소유한다. 최초 유효 입력과 키를 함께 복사하고 송신과 확정 인지 때 각각 원본 표지를 교체한다. 아직 송신되지 않은 입력 오류로 무효화하지 않는다. [방문 hook](../../../FE/user-web/src/hooks/use-transport-visit.ts)의 폐기 후에는 새 인가 문맥을 공급한다. 실제 보존할 초안과 지울 민감 표시·캐시는 소유 화면이 결정한다. 같은 앱 호출도 네트워크에서 반복 도착할 수 있어 원 명령 대조를 생략할 수 없다.

격리 시험에서 오프라인 제출 → 이탈·계정 교체 → 재연결과 송신 → 오프라인 → 재연결을 구분한다. 첫 경우 옛 요청 0회, 둘째 변경 추가 송신 0회다. 공유 조회에서 한 구독만 해제한 뒤 다른 구독의 판독과 마지막 해제 시 자원 반환도 확인한다.

검증 출발점은 [방문 수명](../../../FE/user-web/src/features/preview/hooks/use-preview-visit.ts), [장부 변경](../../../FE/user-web/src/features/bookkeeping/hooks/use-bookkeeping-mutation.ts), [서비스 재시도](../../../FE/user-web/src/app/router/service-lifetime.test.tsx), [설정 반입](../../../FE/user-web/src/pages/integrations/import-lifetime.test.tsx), [계정 삭제](../../../FE/user-web/src/app/router/account-deletion-lifetime.test.tsx)다. 관찰한 목 동작과 별도로 [전송 시험](../COMMON/API-SPEC/COMMON.md#b04-tests)을 추가 검증한다. [Admin client](../../../FE/admin-web/src/lib/admin-api-client.ts)와 [인증 상태](../../../FE/admin-web/src/features/auth/auth-provider.tsx)는 공유하지 않는다. Q-028은 08·09의 책임으로 남는다.

<a id="b05-return"></a>
## 07 · 기존 세션 전환이 화면에 미치는 영향

07에서 화면을 변경하지 않는다. [현재 소비자](../EXISTING_BACKEND.md#b05-source)와 [세대 선택 후보](../COMMON/API-SPEC/AUTH_API.md#browser-context)를 구분한다. User 목의 가입·Google/Apple 안내·조건부 추가 인증·복귀, Admin의 직접 입력과 보호 화면은 유지한다. 앱 사이에 토큰·QueryClient·저장 키·이전 요청을 공유하지 않는다.

- [발급 차례](../../../FE/user-web/src/lib/http/request-lifetime.ts)는 한 문맥에서 access가 바뀌는 순서다. 정상 refresh는 같은 서버 loginVersion의 사건 판만 올리고, 재로그인은 새 세대를 사용한다. 계정·공간·소속·로그인 문맥 변경과 발급 차례 교체를 분리한다. 동시 401의 회전 합류는 후속 계약에서 허용한 경우뿐이다. 늦은 이전 401·성공·실패·finally로 새 자격·캐시·알림을 건드리지 않는다.
- 현재 401은 민감 표시와 자동 복원을 막고 안전한 내부 목적지만 보존해 재인증한다. 현재 403은 비활성 계정과 대상 권한 거절을 구분하고 404는 숨겨진 대상의 존재를 추측하지 않는다. 문맥·권한을 잃은 원본과 관련 캐시를 닫고 새 접근을 검증한다. 공통 전송은 자동 refresh·원 요청 재전송을 하지 않는다. 응답 소실은 미실행 증거가 아니다. 확인된 저장 뒤 조회만 실패하면 조회만 다시 한다.
- 구형 JWT·고정 쿠키의 늦은 도착과 새 선택값 혼입, JS 취소 뒤에도 처리되는 Set-Cookie, 외부 복귀·직접 URL·탭 재개를 실제 전환 전에 검사한다. 조회 결과나 로컬 logout만으로 서버 세션 종료를 표시하지 않는다. Admin의 2xx 본문 검증·늦은 응답 차단은 Q-028이다. [B04 기존 회귀](../EXECUTION_PLAN.md#stage7-b04-regression)는 내부 이행 시험과 분리하고 해당 화면·통합 전 기본 시한과 사용자 입력·언어·초점·복귀를 재검증한다.

<a id="b06-screen"></a>
## 09 · Admin 보호 라우트와 검증 수명 · AUTH-08 격리 계약 confirmed, A8-U 통과 · 격리 별도 검토 완료

**격리 구현**. [앱 조립](../../../FE/admin-web/src/app/isolated-admin-app.tsx) → [로그인](../../../FE/admin-web/src/pages/login/verification-page.tsx) → [방문별 검증](../../../FE/admin-web/src/features/auth/admin-verification-provider.tsx) → [전용 판독](../../../FE/admin-web/src/features/auth/api/verify-admin.ts) → [고정 전송](../../../FE/admin-web/src/lib/admin-api-client.ts). [실제 브라우저와 주입 시험](../../../FE/admin-web/tests/isolated/cases.mjs)을 분리했다. 제품 진입점은 기존 provider·라우터·client를 유지하고 폼과 본인 표시 부분만 공유한다. 아래 기존 코드 링크는 비교 기준이며 해당 경로를 자동 전환하지 않는다. [격리 구현·자동 검증](../EXECUTION_PLAN.md#stage7-b06-implementation)과 [A8-U 사용자 검수 6/6 통과](../EXECUTION_PLAN.md#stage7-b06-a8-user)를 구분해 [별도 검토](../EXECUTION_PLAN.md#stage7-b06-review)에서 재판정했다.

[08의 계약](../COMMON/API-SPEC/AUTH_API.md#api-auth-08)과 [시험·사용자 검수](../COMMON/PLANNING-REVIEW.md#b06-gate)를 적용한다. 08 구현·필수 시험·자체 점검의 통과 기록이 먼저다. [현행 앱](../../../FE/admin-web/ARCHITECTURE.md)의 입력·확인·홈·Clear token 범위를 유지한다. User용 QueryClient·refresh·저장소·feature는 가져오지 않는다.

- **전송**. [로그인](../../../FE/admin-web/src/pages/login/index.tsx)은 가린 입력과 제출·초점을, [provider](../../../FE/admin-web/src/features/auth/auth-provider.tsx)는 검증 시도·대기·검증된 메모리 세션을, [Auth adapter](../../../FE/admin-web/src/features/auth/api/admin-auth-api.ts)는 요청 전용 자격·signal과 08의 DTO 검증을 소유한다. [전용 client](../../../FE/admin-web/src/lib/admin-api-client.ts)만 fetch한다. 허용된 API origin을 환경별로 고정한다. 누락·공란·미승인 값·URL 사용자 정보·임의 path/query/hash가 있으면 송신 0회다. 기존 localhost 기본값을 전환 환경에 암묵 적용하지 않는다. 배포는 HTTPS, 격리 loopback은 명시한 시험 origin만 쓴다.
- **요청**. 고정 GET 한 번, mode cors·credentials omit·cache no-store·redirect error·referrerPolicy no-referrer, [허용 헤더](../COMMON/API-SPEC/AUTH_API.md#api-auth-08)만 사용한다. RequestInit 재정의·모듈 전역 토큰·nullish fallback을 허용하지 않는다. 브라우저 관리 헤더를 직접 쓰지 않는다. 토큰은 URL·history·영속 저장·캐시 키·DOM 표시·오류·로그에 남기지 않는다. 원문 JWT를 UI에서 해석하지 않는다. [08 입력 규칙](../COMMON/API-SPEC/AUTH_API.md#api-auth-08)에 따라 입력값의 제어문자를 먼저 검사하고 앞뒤 공백을 제거한다. 형식 거절은 요청을 만들지 않고 현재 입력을 지워 재입력으로 돌린다.
- **판독**. 제출부터 단조 시한을 유지한다. fetch 직전·각 대기 뒤·decoder 뒤 적용 직전에 문맥/기한을 확인한다. body는 한 번만 읽고 실제 판독 바이트 상한, UTF-8·JSON 원시 중복과 [08의 9필드](../COMMON/API-SPEC/AUTH_API.md#api-auth-08)를 검사한다. 2xx·타입 단언·role 하나로 통과시키지 않는다. HTML·잘림·빈 본문·204·누락·타입 불일치·[미등록 오류](../COMMON/API-SPEC/AUTH_API.md#b06-errors)는 안전한 확인 실패로 닫는다. 오류 원문을 화면에 출력하지 않는다. timeout·취소·연결 실패를 구분하고 reader·timer·listener를 모든 종료 경로에서 해제한다. 하위 전송이 abort를 무시해도 호출자의 대기를 끝내고, 뒤늦은 본문은 폐기한다. 시한이 지난 뒤의 취소로 timeout이 바뀌지 않는다.

| 사건 | 적용 조건과 결과 |
| --- | --- |
| 제출 | 같은 방문에서 첫 유효 제출만 렌더 전 동기 잠금한다. 이전 보호 표시·자격·오류를 비우고 새 시도에만 자격 사본과 AbortController를 둔다. 검증 중에는 로그인 폼만 유지하고 중복 제출을 막는다. |
| 대기 중 편집·자격 교체·이탈 | 먼저 이전 표지를 무효화하고 대기·잠금을 해제한 뒤 abort한다. 편집한 새 값은 남긴다. 편집 자체로 재전송하지 않는다. 이탈 시 해당 입력은 폐기한다. provider가 계속 살아 있어도 방문 종료는 독립 처리한다. |
| 현재 성공 | 앱 인스턴스·방문·로컬 자격 세대·시도가 모두 현재인 200만 검증된 사용자와 자격으로 한 번에 채택한다. 세션의 검증 결과에는 필요한 본인 ID·역할·표시 이메일만 남기고 외부 ID 등 미사용 값은 버린다. role·isAuthenticated는 검증 결과에서 파생한다. 입력은 지우고 현재 성공에서 한 번만 replace한다. [loginWithAccessToken](../../../FE/admin-web/src/features/auth/auth-context.ts)의 Promise 완료나 이전 role만으로 이동하지 않는다. 현재 성공에서 이어지는 홈 진입만 아래 조건으로 인계한다. |
| 현재 실패·재시도 | 미인증으로 닫고 토큰·표시·현재 비밀 입력·대기를 지운다. 안전한 오류와 재입력 경로만 남긴다. 재시도는 새 입력을 명시 제출하는 새 시도다. 이전 시도의 성공·catch·finally·오류 초기화·알림·초점·이동은 새 상태를 변경할 수 없다. |
| Clear token·앱 종료·pagehide | 진행 여부와 무관하게 먼저 무효화하고 자격·표시·입력·오류·대기·복귀 상태를 제거한다. Clear token은 `/login`으로 replace한다. 05·06·07이나 서버 회수·쿠키 변경을 호출하지 않는다. pageshow 복원·재로드에서 과거 성공을 복구하지 않는다. |

**성공과 홈 사이**. 현재 시도를 확인한 뒤 같은 처리에서 표시 자료 채택과 고정 홈 이동을 한 번만 요청한다. provider 메모리에 해당 시도의 홈 진입 가능 여부만 두고, 최초 홈 진입에서 한 번 소비한다. 이동 요청과 홈 표시 직전에 각각 현재성을 검사한다. 그 사이 logout·새 편집·다른 이동·pagehide가 선행하면 인계를 폐기하고 미확인 홈을 그리지 않는다. 성공 이동에 따른 정상 폼 해제와 같은 홈에서의 StrictMode 재구독은 별도 방문이 아니다. 임의 history state나 URL로 인계를 재생성할 수 없다. 시도 표지는 서버 자격이나 별도 저장 모델이 아니다.

[보호 라우트](../../../FE/admin-web/src/features/auth/protected-admin-route.tsx)와 [라우터](../../../FE/admin-web/src/app/router/router.tsx)의 보호 목적지는 **`/` 하나**다. `/` 직접 진입은 미검증이면 `/login`, `*`는 `/`로 replace 후 같은 검사를 적용한다. 로그인 복귀는 제출 전부터 고정된 `/`로만 한다. 원 pathname+search를 state에 복사하지 않고 외부 URL·`//`·역슬래시·인코딩·로그인 순환·query·hash·임의 state를 이동에 사용하지 않는다. 새 방문·뒤로/앞으로 복원에서 과거 보호 화면을 먼저 그리지 않는다. 현재 로그인 성공에서 이어지는 홈 이동 한 번만 해당 검증을 인계한다. React 재렌더는 새 방문으로 세지 않는다. 이전 방문의 검증만 남아 있으면 자격을 폐기하고 재입력으로 돌아간다. 전환할 홈은 서버가 확인한 ADMIN만 표시하며 role 기본값을 만들지 않는다. 이메일 null은 기존 대체 표시를 쓴다.

앱의 시도 표지와 서버 loginVersion은 독립이다. 같은 URL·같은 토큰 재입력·StrictMode 재구독도 이전 시도와 구분한다. User 로그아웃·정상 회전·다른 탭의 권한 변경을 이 앱의 즉시 감지로 간주하지 않는다. 다음 보호 요청은 서버에서 다시 판정한다. 플랫폼 권한 관리·다국어 확대·실시간 감시·새 운영 화면은 추가하지 않는다.
