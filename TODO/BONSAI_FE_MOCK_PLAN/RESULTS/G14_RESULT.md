# G14 앱 셸·사이드바·404 및 공개 인증 왕복

> 추가 검토 — 2026-12-03, 기준 `7761317f`: G14-D07 모바일 메뉴 열기와 데스크톱 전환의 경합을 재현·수정했다. 이번 관련3파일32/32·타입/변경 lint 통과. 이전134건과 실패 이력은 보존한다. [추가 검토·규칙 근거·후속 표본](#b07-g14-followup-20261203). 실제 브라우저·시각 동일성·사용자 검수는 계속 대기이며 다음 후보는 B07/G10 단독이다.

> 최신 B07/G14 보완 — 2026-12-03: 기준 `b8b7b330`, G14 단독. 원본5단계 직접 대조·셸 탐색/초점/404 보완과 자동 검증을 수행한다. 실제 브라우저·원본 시각 동일성·사용자 검수는 대기이며 G14/B07/BP-008 전체 완료가 아니다. [현재 결과·규칙·검증·후속 표본](#b07-g14-20261203). 아래 완료·다음 Goal·push·테스트 수는 당시 이력이다.

> 최종 상태 갱신 (2026-11-21): 아래는 각 단계 당시 기록이다. G14 인증/온보딩/선택 복귀와 G15 동일 회사 연결을 검증했고 최종 전체 개발·빌드82개씩/단위42개를 통과했다. 원본·시각·환경 대기는 유지한다. [최종 결과](G05_G15_RESULT.md).

2026-11-21 KST. **목 구현·두 차례 검토·수정·현재 가능한 관련 회귀를 완료했다.** 개발/빌드 각41개, 단위38개 통과. 미수록 원본·잔여 시각·추가 환경은 대기이며 G15로 순서대로 이어간다.

## 근거와 범위

- 이번 MCP 조회: Bonsai Web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`. 404 `b340c3e3-ad5f-401c-839d-60e02a8c7ce2` 2단계, Hiding sidebar `ff646f32-f010-478e-a3bd-572ccc501292` 3단계. Screen ID/URL (과거 산출물: `evidence/g14/mcp-sources.json`, 현재 체크아웃에 없음), 직접 본 PNG·해시 (과거 산출물: `evidence/g14/source-manifest.json`, 현재 체크아웃에 없음). 두 ANALYSIS의 관찰·질문을 대조했다.
- 카탈로그 Latest/2146은 이번 연속 작업 G05 조회의 재사용이다. 촬영 시각·서비스 빌드·원본 URL/HTTP 상태는 미확인이다. 404 두 화면을 같은 서비스의 전후 상태로 단정하지 않는다.
- 관찰: 진녹색 404/홈·신고 버튼, 흰색 문서 경고/Go Home, 200px 상당 펼침/60px 상당 축소 메뉴, 텍스트 숨김·본문 확장, 메뉴 순서/구분선, 검색·Track Time·New·계정 진입. 크기는 PNG 2880×1800을 MCP 명목 1440×900으로 정규화한 CSS 추정이다. 원본 DPR 확정이 아니다.
- 사이드바01의 Feb14/3개 프로젝트와02~03의 Feb6/1개 프로젝트는 다른 관찰 상태다. G14는 메뉴만 소비하며 본문은 G13 빈 대시보드를 재사용한다. G72 등 후속 업무 대시보드·집계·실제 팀/청구/프로젝트 CRUD를 구현하지 않았다.
- 추가 R 없음. 원본 미수록 확장 복귀·키보드·모바일·hover·영속화는 아래 목 정책으로 처리했다. 실제 계정/HTTP/서버 정책 확정을 기다리지 않았다.

## 구현·상태 수명

| 영역 | 경로·변경·경계 |
| --- | --- |
| 앱 셸 | `AppShell`/`AppSidebar`/메뉴 데이터 분리, 실제 NavLink/aria-current, 아이콘 접근 이름·title, 200↔60px 제어, 좁은 화면 공통 Dialog, 키보드/Escape·닫기/폭 변경 포커스 |
| 앱 본문 | `/app`은 기존·신규 목 계정의 초기 빈 대시보드. G01 목록 `/app/preview`, 상세 `/app/items/:id` 유지. 기존 데이터·읽기/쓰기 장애·경합·공유 경계 재검증 |
| 경계 | 보호 진입은 로그인→필요시 온보딩. 공개/인증/공유에는 앱 메뉴 없음. 잘못된 공개 URL은 녹색 404, `/app/*`는 세션 확인 후 흰색 404. 삭제된 표본 ID/권한 제한은 G01 기존 별도 상태 |
| 복구 | 공개 404 홈→`/`, 신고→`/support`의 기존 로컬 안내. 내부 Go Home→`/app`. 매핑은 원본 목적지 미확인의 목 정책이며 실제 신고 전송 없음 |
| 안전한 복귀 | `authReturnQuery`로 내부 상대경로·query/hash를 로그인↔가입→이메일 확인→온보딩, 로그인→복구→로그인에 전달. 단계 이동 시 안전한 `returnTo` 유지 |
| 공개 인계 | `/auth/continue`의 actor/workspace/revision과 이력 state를 대조. 현재 범위에 귀속된 선택만 PublicProvider의 새 ID로 복원. 일반 인증 reset 정책 유지 |
| 가격 | 선택 플랜/주기/가격 버전/금액 의미→가입·온보딩 또는 로그인→선택 화면→`/preview/subscription` G79 로컬 경계. 구독/역할 변경 없음 |
| 템플릿 | ID/title/type/path/format/reference 및 이메일→로그인→같은 공개 상세. 파일 다운로드는 기존 G06 실파일 흐름, 계정 문서 복제 없음 |
| 생성기 | 선택한 invoice/row ID와 고객·기한·항목 snapshot→인증→명시적 복원 버튼→기존 편집기. 10+15%=11.50 유지. 재진입만으로 수정 중인 20/23.00 초안을 예전 snapshot으로 덮지 않음. PDF 생성 없음 |
| 기타 공개 CTA | 랜딩/소개/블로그 이메일 출처→로그인→원래 페이지 및 해당 이메일 복원. Support의 앱 안내→보호 앱, 회사·정책은 기존 독립 공개 흐름 |

사이드바 접힘은 현재 AppShell 내부 경로 이동 동안 유지한다. 공개 영역 이탈/새로고침/인증 revision 변경에서 펼침으로 복귀한다. 원본의 사용자 선호 영속화로 표현하지 않는다. 모바일은 760px 이하 모달 가정이며 원본 모바일 화면은 없다. 검증 도구의 펼침은 앱 내부 scope 변경에서 유지하고 `/components`처럼 레이아웃을 벗어나면 새 도구로 바뀐다.

인계는 메모리 전용이다. 로그인 commit 때 선택한 snapshot만 새 scope로 옮기며 다른 페이지 초안·이전 계정 선택은 폐기한다. 브라우저 이력에 비밀번호/전체 snapshot 대신 선택 ID·auth revision·actor ID만 둔다. 새 탭/새로고침/로그아웃/계정·workspace 변경 후 오래된 인증 선택은 unavailable이다. 복귀 버튼은 새 공개 이력 ID를 만들어 같은 계정 내 다른 선택을 덮지 않는다. 기존 미인증 이력은 인증 reset 이후 unavailable일 수 있으며 다른 사람의 데이터로 채우지 않는다.

## 두 차례 검토와 수정

1차: 코드/원본/기존 G01~G13 결과 대조. 보호 returnTo가 가입·온보딩·복구에서 유실되고 인증 선택 화면이 안내에서 끝나던 연결을 수정했다. 모든 계정에 셸을 적용하며 G01 표본 경로를 보존했다. 첫 실행 14개 중8개 통과/6개 실패: 새 테스트의 표본 이름·목적지 준비/템플릿 폼 노출 전제, 시나리오 변경에 셸 전체가 재생성되어 도구가 닫히는 회귀를 구분했다. `WorkspaceContentScope`로 업무 캐시 수명만 분리하고, 축소 DOM 교체 뒤 포커스 복원을 보완했다.

2차: 직접 캡처 비교, 입력/상태 수명·실제 이력·scope reset 재검토. 404 줄바꿈·문서 아이콘 정렬·간격, 메뉴 그룹 간격을 보정했다. 두 번째15개 중11개 통과/4개 실패는 미완료 자산 로드 중 다음 문서로 이동한 정적 이미지 abort, 템플릿의 전용 헤더/정확한 selector, 별도 레이아웃 Reset 후 도구 재열기 전제였다. 실패한 요청도 발생 요청으로 기록했다. 테스트는 실제 목적지 DOM/자산과 원본 헤더 구조를 기다리도록 고쳤으며 network 관찰·검증을 제거하지 않았다.

## 실행·캡처

기존 `http://127.0.0.1:5173/` PID59363 보존. FE/user-web에서 Node24.18.0/pnpm8.14.1, Chromium148.0.7778.96. Backend/외부 API/커밋/push/배포 없음.

현재 실행: `pnpm typecheck`, `pnpm lint`, `pnpm test`(38/38), `pnpm build`; `pnpm exec playwright test tests/e2e/app-shell.spec.ts tests/e2e/foundation.spec.ts --workers=2 --reporter=line,json`; signup/login/reset/onboarding/public-handoff/commercial 포함 관련 검사는 최종 개발·빌드 각41/41 통과했다. 실제 명령의 환경 초기화는 `eval "$(fnm env --shell zsh)" && fnm use 24.18.0 && corepack pnpm …`이다. `PLAYWRIGHT_JSON_OUTPUT_FILE`로 실행 증거 (과거 산출물: `evidence/g14/`, 현재 체크아웃에 없음)에 저장한다.

`node scripts/capture-app-shell.mjs`와 `/tmp/onehand-visual-venv/bin/python scripts/compare-app-shell.py`: 12장, 원본5쌍/차이 이미지. 원본 비교 (과거 산출물: `evidence/g14/comparisons/`, 현재 체크아웃에 없음), 캡처 조건/네트워크 (과거 산출물: `evidence/g14/browser-captures.json`, 현재 체크아웃에 없음), 정규화/지표 (과거 산출물: `evidence/g14/visual-metrics.json`, 현재 체크아웃에 없음). 1440×900 DPR1/스크롤0, 320·390·768 및320×380 모달 상하단. 그림자/포커스·샘플 이름·원본 없는 동작·G13 본문 차이를 함께 기록했다. 픽셀 오차는 합격률이 아니다.

## 미확인·잔여·서버 후속

G14 이번 범위에서 확인한 수정 가능한 기능 결함은 수정하고 재검증했다. 원본 404의 폰트 family·정확한 CSS·발생 도메인·신고 링크·HTTP status, 사이드바 hover 조건/tooltip/영속화/모바일은 미확인이다. 기존 공개 Gellix와 로컬 심볼, Lucide 대체 아이콘을 사용해 원본 획·글리프·간격이 일부 다르다. 계정 이미지는 샘플 이니셜이다. 본문의 프로젝트/재무/홍보 카드는 G72 등 후속 Goal 소유이며 G13 빈 데이터와 같다고 주장하지 않는다.

WebKit/Firefox/실기기·OS IME·실제 OS 글자 확대/스크린리더는 실행하지 않았다. Chromium 키보드/실제 navigation/합성 조합/CSS 확대와 구분한다. 원본 다른 화면·과거 정책·미수록 G03/G05~G09/R01/R02 대기는 자동 완료하지 않는다. 서버 세션/권한/초대/청구/실제 링크/HTTP·보고 방식은 후속 메모이며 이번 화면 완료의 서버 작업으로 확대하지 않는다.

## 미리보기 확인 순서

1. `/pricing`에서 Business/Yearly→가입→샘플 이메일/이름/비밀번호→관찰된 사업 설정→초기 대시보드→Local setup summary→Review your original selection→Continue with selected details. G79 선택 경계만 표시되고 구독은 변경되지 않는다.
2. `/invoice-generator`에서 항목1개 1×10→Download Invoice→가입 화면 Log in→Continue as Alex→선택 복원→합계11.50/같은 항목 확인. 편집 후 뒤로/앞으로에서도 초안을 확인한다.
3. 앱 왼쪽 메뉴 축소·확장→Clients→뒤로. 320px에서 메뉴→Escape·닫기·하단 메뉴 및 데스크톱 폭 변경. 계정 메뉴 Logout→로그인 복귀.
4. `/missing-public-page` 홈/신고, `/app/missing-record` 로그인 후 흰색404/Go Home. `/app/preview`에서 기존 G01 오류/권한/저장·취소를 확인한다.

## 최종 현재 검증 (2026-11-21)

- 1차14개8통과/6실패→2차15개11통과/4실패→확대41개34통과/7실패→최종 개발41/41·빌드41/41. 확대 실패는 이미 수정한 selector/새 레이아웃 전제와 이름 대신 이니셜을 표시하는 계정 버튼의 접근 이름 검사, 목적지 DOM 준비를 기다리는 테스트 보정이었다. 해당 실패도 실행 증거 (과거 산출물: `evidence/g14/`, 현재 체크아웃에 없음)에 보존했다. 제품의 scope/포커스/인계 수정과 테스트 전제 보정을 구분한다.
- typecheck/lint/unit38/build 통과. 최종 JS814.65kB/gzip223.70kB. 기존500kB chunk·오래된 Browserslist 경고는 남고 기능 검증 통과와 구분한다. `git diff --check` 통과.
- 개발: {'requests': 124213, 'violations': 0, 'failures': 0, 'consoleErrors': 0}; 빌드: {'requests': 1551, 'violations': 0, 'failures': 0, 'consoleErrors': 0}. 차단/interception 없이 실제 요청을 관찰했다. 모든 요청이 실제 서비스 호출0건이라는 뜻은 아니며 정적 파일 요청은 위 수에 포함된다. 인증·업무·외부 API/실패 요청/console 오류는 최종 검사0건이다.
- 최종 12캡처의 실제 정적 요청3479, API/외부·실패·console0. 원본5쌍과 좁은 화면/짧은 메뉴 상하단을 직접 비교했다. 녹색404 배경은 원본 픽셀(22,58,48)을 확인해 #163a30으로 보정; 메뉴02/03의 측면 #fcfcfc/상단white를 채택했다. 글꼴·일부 간격/아이콘·계정 이니셜·본문 데이터 차이는 남는다.
- G02 모바일 메뉴/폼·G03 소개 이력/폼·G04 가격/후기·G05 블로그 CTA·G06 템플릿·G07 생성기·G08 문의 앱 진입·G09 정책 경계·G10~G13 인증/복구/온보딩을 이번 연결 범위에서 확인했다. G02/G03 전체 시각 대기나 G05/G06 미수록 본문, R01/R02 전체를 완료로 올리지 않는다.
- G15 동일 회사 편집/로고/공개 프로필과 G15 종료 시 전체 현행 suite가 다음 순서다. G16 이후 개발은 이번 요청에 포함하지 않는다.

### G15 이후 최종 회귀·연결 갱신 (2026-11-21)

G15 검증 (과거 산출물: `evidence/g15/final-verification.json`, 현재 체크아웃에 없음): 최종 코드 타입/lint/build·unit42/42, 전체 개발/빌드82/82씩. 실제 navigation/요청 관찰에서 API/외부·실패·console 오류0. 각 단계의 과거 검증 수치는 위 기록대로 보존한다. G14 공개 인증·온보딩·플랜/템플릿/생성기 선택 복귀와 G15 동일 회사 편집/주소/로고/공개 여부 연결은 해소했다. 미수록 본문·원본 정책/동작·시각/환경 및 G16 이후 인계는 해소된 것으로 처리하지 않는다.

G15 최종 코드로 셸/40412화면·원본5쌍을 별도 경로 (과거 산출물: `evidence/g15/g14-regression/`, 현재 체크아웃에 없음)에 다시 촬영했다. 체험 띠를 실제 버튼으로 닫아 원본 조건을 맞췄다. 3500요청·외부/API/오류0. G14 당시 증거는 보존한다.

### G01~G15 감사 후 재점검 (2026-11-21)

G13 이력 복귀/query/hash와 새 대시보드 이동의 경계 및 기존 공개 인증/선택 복귀를 함께 재검토했다. [이번 수정·검증·잔여 판정](G01_G15_RECHECK_RESULT.md)을 최신 기록으로 참조한다. 위 실행 수치는 과거 단계의 기록이며 이번 통과 수와 합산하지 않는다. 전체 Goal 완료로 승격하지 않는다.

## G16 공유 변경·회귀 추가 (2026-11-21 KST)

기존 앱 셸/보호 경로 안에 /app/settings/branding을 추가했다. 셸 시각·역할·공개 인증 왕복 정책은 유지했다. [G16 결과](G16_RESULT.md): 이번 타입/lint/unit47/build, 전체 개발/빌드 Chromium96개씩 통과. 이후 G16에 한정한 시각 보정 대상6개씩도 통과했다. 기존 감사 결함 회귀를 포함하며 원본/시각/환경 대기를 자동 완료 처리하지 않았다. 이 문서의 이전 테스트 수/삭제된 evidence 링크는 과거 기록이고 이번 검증 자료는 `/tmp/onehandsales-g16`이다. 커밋·push·배포 없음.

### G17 공통 연결·회귀 (2026-11-21)

[G17 결과](G17_RESULT.md): Team 공급자와 실제 보호 route를 추가하고 Invite Team/계정 메뉴 Team/공통 설정 Team을 연결했다. 기존 회사/주소·국가/통화·저장된 공개 주소·브랜드 저장 코드는 유지하며 G13 초대 제안은 자동 Pending으로 바꾸지 않았다. 현재 전체 개발/빌드103개씩에서 기존96개 회귀와 G17 7개를 실행했다. 마지막 G17 전용 시각 보정 후 대상7개씩 추가 통과. 기존 원본·시각·환경·후속 소비 대기를 해소한 기록은 아니다.

## G18 연결 회귀 (2026-11-22)

[G18 결과](G18_RESULT.md)에서 workspace별 초대 membership, 제한 셸/직접 URL과 기존 세션·설정·팀 동작을 함께 검증했다. 기존 관찰/시각/환경 대기는 유지한다. G17 폼은 빠른 필드 선택의 이전 초안 덮임을 피하도록 함수형 갱신을 적용했다. G14 404 검증은 URL뿐 아니라 실제 목적지 본문·자산 준비를 확인하도록 보완했다. 개발 최초 실패/timeout와 최종 대상9개 재실행을 과거 검증 통과 수치에 합치지 않는다.

### G19 공통 요소 회귀

전역 New→Client 실제 폼, 고객 Query/store provider, 상세의 Clients 메뉴 선택, 공통 abortable delay 추출을 [G19 결과](G19_RESULT.md)에 기록했다. 현재 셸8+초대5+고객3의 개발/빌드16개씩 통과. 기존 자료/시각/환경 대기는 자동 완료하지 않는다.

### G25 연결·회귀

[G25 결과](G25_RESULT.md)에서 Tasks sidebar/이전pending경로·대시보드Add task를 실제보드/패널로 연결하고 프로젝트Overview/Tasks/TimeTracking과 제한협업자도 같은taskId를 사용한다. G18 과거최소작업/시간snapshot은 현재공통원본으로 대체됐으며 원본시점차이는 기록했다. 개발/빌드26개씩 현재검증, 금액/설정권한은 확장하지 않았다. G26하위작업/G27활동·자료/시각/환경 대기는 유지한다.

## G01 공통 모달 소비 회귀 — 2026-11-23 KST

[G01 재검토](G01_RECHECK_RESULT.md)에서 셸·모바일 메뉴·실제 routing/복귀의 공통 변경 영향을 확인했다. 이 결과는 G14 전체 원본 요소/시각 재검토 완료가 아니며 위 과거 수치를 보존한다.

## G05 인계 코드 확인 — 2026-11-24 KST

현재 선택 intent의 명시적 복원/일반 scope 폐기와 공개 returnTo 연결을 코드·기존 기록으로 확인했다. [G05 이번 결과](G05_RESULT.md#g05-r4-recheck)의 가입 취소/로그인 왕복 DOM과 구분하며 이 Goal 전체 온보딩/앱 셸 실행·R4 대조·실브라우저는 수행하지 않았다. 기존 이력/대기는 유지한다.

## G06 직접 연결 소비 회귀 — 2026-11-24 KST

- [x] 공개 선택 경계→같은 템플릿 query/hash 복귀·scope 만료; 앱 셸 전체 재검토 아님. [G06 이번 근거](G06_RESULT.md#g06-r4-recheck). 전체29파일154 단위/DOM은 이번 실행 수치이며 과거와 합산하지 않는다.
- [ ] 실제 브라우저/시각 및 이 Goal 전체의 원본/환경 대기는 유지한다. G06 소비 확인을 이 Goal 전체 R4 완료로 올리지 않는다.

<a id="g07-update"></a>
## G07 직접 연결 소비 검토 — 2026-11-24 KST

- [x] 대시보드 Local setup summary→원래 선택 검토→명시 복구 및 history/URL 경계. [G07 근거·검증](G07_RESULT.md#g07-r4-recheck). 전체30파일166/166 중 이번 생성기11시나리오이며 과거 수치와 합산하지 않는다.
- [ ] 실제 브라우저/시각 및 이 Goal 전체의 미수록·환경 대기는 유지한다. 이번 흐름 밖의 업무 전체·R4 전수 재검토를 수행한 것이 아니다.

<a id="g08-update"></a>
## G08 적용·연결 검토 — 2026-11-24 KST

- [x] 기존 보호 경계 returnTo와 앱 셸·도움말/문의 복귀를 DOM 검증했다. 실제 브라우저/전체 셸 재검토는 아니다. [상세 판정·근거](G08_RESULT.md#g08-r4-recheck).

- [ ] 엄격한 시각 동일성·실제 브라우저/네트워크·미수록 원본은 대기다. 관련 G/R 전체 완료가 아니며 잔여 담당은 G08 결과7절에 기록했다.

<a id="g09-update"></a>
## G09 적용·연결 검토 — 2026-11-24 KST

- [x] RouteFrame에서 현재 메모리의 방문·교체·분기 이력을 기록하고 외부 안내의 원래 key/state 복귀·잘못된ID404를 확인했다. 전체 셸/라우팅 완료가 아니다. [상세 판정·근거](G09_RESULT.md#g09-r4-recheck).

- [ ] 엄격한 시각 동일성·실제 브라우저/네트워크·미수록 원본은 대기다. 연결 G/R 전체 완료가 아니며 잔여 담당은 G09 결과8절에 기록했다.

<a id="g10-update"></a>
## G10 적용·연결 검토 — 2026-11-24 KST

- [x] 실제 Router/history의 가입/약관/로그인 왕복·취소 전체 URL·보호URL→미완료 사업설정 경계를 확인했다. 라우터/전체 앱 셸 구조는 유지한다. [상세 판정·근거](G10_RESULT.md#g10-r4-recheck).

- [ ] 시각 동일성·실제 브라우저/네트워크·미수록 원본은 대기다. 연결 G/R 전체 완료가 아니며 잔여 담당은 G10 결과8절에 기록했다.

<a id="g11-update"></a>
## G11 적용·연결 검토 — 2026-11-24 KST

- [x] AccountMenu 누락 제목을 회사 저장소의 현재 이름/같은 workspace fallback으로 표시한다. 여섯 행·로그아웃 실패/취소/성공/보호 URL/history/새 사용자 경계를 DOM 검증했다. 전체 앱 셸 픽셀 동일성은 대기다. [상세 판정·근거](G11_RESULT.md#g11-r4-recheck).

- [ ] 엄격한 시각 동일성·실제 브라우저/네트워크·원본 미수록 정책은 대기다. 연결 G/R 전체 완료가 아니며 후속 담당은 G11 결과8절을 따른다.

> G11 커밋 전 추가 검토: 공통/공유 로그아웃→빈 로그인·저장 회사명 일관성 보완, G11 14/전체211 통과. 과거208 기록과 다른 Goal 대기는 보존하며 로컬 커밋만 승인되었다. [최신 결과](G11_RESULT.md#g11-precommit-review).

<a id="g12-update"></a>
## G12 적용·연결 검토 — 2026-11-24 KST

- [x] 재설정 성공 시 자동 인증 없이 보호 URL을 로그인으로 보내며, 같은 계정의 새 암호 인증 후 안전한 내부 query/hash로 복귀한다. 기존 사용자 세션은 복구 실패/취소/만료 시 유지한다. 전체 셸 시각 대기는 보존한다. [상세 판정·근거](G12_RESULT.md#g12-r4-recheck).

- [ ] 원본 동일성·실제 브라우저/네트워크·미수록 정책은 대기다. 관련 G/R 전체 완료가 아니며 후속 담당은 G12 결과8절을 따른다.

> G12 커밋 전 추가 검토: 같은 경로에서 복귀 주소·이력/선택 문맥이 바뀌어도 이전 요청 안내·비밀번호 저장이 완료되는 두 결함을 재현하고 수정했다. G12 DOM11+store7=18/18, 전체225/225·타입/lint·메모리build 통과. 이전223 기록과 다른 Goal 대기는 보존하며 사용자 후속 요청으로 로컬 커밋만 승인되었다. [최신 결과](G12_RESULT.md#g12-precommit-review).


<a id="g13-update"></a>
## G13 적용·연결 검토 — 2026-11-24 KST

- [x] G13 Next/Back·직접/무효 step·POP·Pause·새 dashboard 의도·returnTo/query/hash·동일경로 저장 취소를 실제 Router/history DOM으로 검증했다. 전체 셸·404 재검토는 아니다.

- [ ] 원본 동일성·실제 브라우저/console/network·OS IME와 원본 미수록 정책은 대기다. 관련 G/R 전체 완료가 아니다. [범위·검증·잔여](G13_RESULT.md#g13-r4-recheck).

> G13 커밋 전 추가 검토 — 2026-11-24 KST: 초기 대시보드에서 같은 경로로 이동할 때 로딩이 남는 결함을 재현·수정했다. G13 DOM10/company store4=14/14, 최종 전체36파일236/236·타입/lint·메모리build 통과. 원본 동일성·실제 브라우저·원본 미수록 대기와 과거 이력을 보존하며 사용자 후속 요청으로 커밋·origin/main push를 승인받았다. 배포·다음 Goal 착수 없음. [추가 검토 결과](G13_RESULT.md#g13-precommit-review).

<a id="g14-r4-recheck"></a>
## R4 재대조·순차 작업 — 2026-11-27 KST

판정: **구성·동작 보완 및 코드/DOM 재검토 수행, 엄격한 원본 동일성·실제 브라우저 검증 대기**. 과거 완료 체크와 브라우저 수치는 당시 이력이며 이번 통과로 재사용하지 않는다.

### 작업 전 범위와 작업 후 4항목 재대조

| 확인 항목 | 범위와 재검토 결과 |
| --- | --- |
| FRONT_AGENT | README, DECISIONS/006, 테스트/상태/목 우선 구조, 컴포넌트·접근성·주석 규칙을 적용했다. API/BE/DB/환경 변경 없음. 신규 함수와 테스트에 한글 책임 주석을 두었다. |
| 갱신된 명세 | G14의 공개 CTA→인증→의도한 복귀, 두 종류 404, 메뉴 축소/확대/키보드 접근과 R4 7항목·공통12기준을 대조했다. 원본 미관찰 정책은 아래 가정/잔여로 분리했다. |
| 구현/영향 | AppShell, AppSidebar/navigation, CreateMenu, RouteFrame/WorkspaceBoundary, Dialog, not-found 및 CSS를 확인했다. AppShell만 보완하고 실제 Router DOM 검증을 추가했다. 기존 G02~G13 및 현재 G15~G31 소비 코드는 전체 단위/DOM 회귀로 확인했다. |
| 분석/원본 | 404 F001 01~02, Hiding sidebar F053 01~03의 ANALYSIS와 로컬 원본 PNG 5개를 직접 봤다. 새 MCP 조회의 5개 screen ID/순서/URL은 로컬 자료와 일치한다. MCP 1440×900 메타데이터와 PNG 2880×1800을 실제 CSS viewport/DPR의 확정 근거로 사용하지 않는다. |

### 원본과 코드의 연결

- F001/O01·O02: 공개 짙은 녹색 좌측 404와 앱 흰색 중앙 404를 각각 유지한다. 두 화면 모두 앱 셸을 표시하지 않으며 버튼 원문과 두 가지 복구 링크/한 가지 복구 링크의 구성을 구분한다. 로컬 공개 홈=/, 신고=/support, 앱 홈=/app은 구현 선택이다. 실제 원본 도메인/HTTP status/신고 동작은 미수록이다.
- F053/O01·O02: expanded 200px/collapsed 60px의 기존 CSS와 심볼·이름 있는 아이콘 메뉴·구분선·하단 초대/선물 및 본문 영역 확장을 대조했다. 02→03의 데이터는 동일하게 유지한다. 01과 다른 날짜/집계값은 축소의 부작용으로 해석하지 않는다. 대시보드 전체 그래프/업무 데이터 재현은 G72 담당 범위다.
- 원본에 없는 다시 펼침, title 도움말, 모바일 모달, 같은 앱 셸 수명에서 접힘 유지 및 새 세션 초기화는 목/접근성 정책이다.

### 발견한 문제와 수정·재검토

1. 넓은 화면 메뉴에 초점을 둔 채 폭을 줄이면 숨겨진 메뉴에 초점이 남았다. 양방향 반응형 경계에서 보이는 메뉴 제어로 이동하도록 수정했다.
2. 접힘/펼침 및 모달 종료에서 전역 선택자와 정리되지 않는 requestAnimationFrame을 사용했다. 현재 셸의 ref와 렌더 후 초점 의도로 교체해 늦은 콜백이 다른 화면 초점을 가져갈 여지를 제거했다.
3. 모바일 취소의 호출 버튼 복원과 메뉴 이동의 새 본문 초점을 구분했다. 새 4개 DOM 시나리오로 접힘 유지·폭 변경·취소/이동·내부/공개 404를 확인했다.
4. 작업 후 규칙/명세/연결 코드/원본을 다시 대조했다. 발견한 실행 가능한 초점 결함은 이번 Goal에 수정했으며 다음 Goal로 이월하지 않았다.

### 검증과 한계

- 신규 실제 Router DOM: 4/4 통과.
- 전체 단위/DOM: 37파일 240/240, 186.14초. 이전 G13의 236개와 합산하지 않는다.
- app/node TypeScript --noEmit --incremental false, 전체 ESLint --no-cache 통과.
- Vite 메모리 build: 1973 modules, 출력3개, write:false, 10.65초. 배포 검증 아님.
- Browserslist 데이터가 오래되었다는 비차단 경고가 있었으며 패키지/lockfile은 바꾸지 않았다.

- 소스 이미지/분석 수정 없음. 메모리/stdout 검증으로 새 evidence·임시 스크립트·스크린샷·로그·결과 파일을 생성하지 않았다.
- 미수행 검증: 연결된 문서/브라우저 세션과 실행 중 미리보기 서버가 없어 실제 브라우저 E2E·네트워크·콘솔·네이티브 모달 잠금·좁은 화면 렌더링/OS IME/보조기술을 확인하지 못했다. jsdom의 media/modal 대체는 해당 검증의 대체 증거가 아니다.
- 미확인 원본: F001/A01·A02와 F053/A01의 실제 폰트/촬영 조건·정밀 간격/아이콘·홈/신고 정책·펼침/hover/새로고침 영속성. 엄격한 픽셀 동일성은 통과 처리하지 않았다. 기존 404 아이콘/글꼴·사이드바 아이콘의 시각 잔여도 유지하며 전체 동일 재현 완료가 아니다.
- 승인 범위: 이 Goal의 로컬 커밋 후 G15로 계속한다. push·배포 없음.


<a id="b07-g14-20261203"></a>
## B07/G14 잔여 보완 — 2026-12-03 KST

### 기준·범위·현재 판정

착수 **11:05:51 KST**, `main`, HEAD **b8b7b330ced06d6a2cb2162e1dd6d6319017db52**, 작업 트리 clean. G14 단독 승인과 구현/자동 검증 우선 순서를 착수 시 [EXECUTION_PLAN](../../BONSAI_PARITY/EXECUTION_PLAN.md)에 반영했다. G14에는 별도 선행 R이 없으며 R01/R02는 기존 공개 CTA·인증 복귀 경계만 참고했다. 기존 G14/R4, G01~G15 재점검, G83/G84/B01, G07~G09의 최신 연결 기록을 현재 코드와 구분해 읽었다.

완료 기준은 기존 셸과 두 404를 유지하면서 현재 방문/범위의 탐색만 허용하고, 별칭의 선택 표시·모바일 종료·폭 변경·초점·안전한 홈 복구를 자동 검증하는 것이다. 공통 Dialog/RouteFrame 변경에 실제로 영향받는 인증·비용·도움말·공개 인계·추천/제휴를 회귀한다. 대시보드 데이터·생성/검색/타이머 본문·다른 Goal 개별 보완은 제외한다.

**코드 보완과 자동 검증 / 실제 브라우저 / 원본 시각 동일성 / 사용자 직접 검수는 별도 상태다.** 뒤의 세 항목은 미실행·대기다. B01의 5경로·B02~B05·B06/G02~G09·G06 파일 수신/Office 대기를 유지한다. 이 결과는 B07/BP-008 전체 완료나 실제 권한/서버 저장 증거가 아니다.

### 이번 직접 확인한 원본과 대응

Gummble `get_flow_screens_batch(include_images:false)`로 두 흐름의 순서·5개 screen ID를 재조회하고, 기존 PNG **5/5장을 각각 직접 열람**했다. 새 이미지·비교 시트·보관 HTML을 만들지 않았다. MCP 명목 1440×900과 PNG 2880×1800은 구분하며 실제 DPR/브라우저/배율/촬영일은 미확인이다. 날짜 있는 새 보관본·공식 정책 자료를 이번에 추가 확보하지 않았다.

| Flow·단계 / 직접 본 screen ID | 관찰·현재 대응 | 한계·목 정책 |
| --- | --- | --- |
| [404 01](<../../../bonsai_analysis/flows/404/screens/01_sc_b625cb20b5c242978c1f398163b870d1.png>) `sc_b625cb20b5c242978c1f398163b870d1` | 녹색 전체 배경·좌측404/2줄 제목/구분선/설명·두 outline pill. `NotFoundPage`의 문구와 구조 유지 | GO TO HOMEPAGE→`/`, REPORT A PROBLEM→`/support`는 기존 로컬 매핑. 원본 목적지·신고 성공·HTTP 상태 미확인 |
| [404 02](<../../../bonsai_analysis/flows/404/screens/02_sc_4cd87d1434ce4f66b7f8e77bafe39d29.png>) `sc_4cd87d1434ce4f66b7f8e77bafe39d29` | 흰 배경·중앙 문서 경고·Page Not Found·2줄 설명·Go Home. `AppNotFoundPage` 유지 | `/app/*` 인증/설정/초대 경계 뒤 표시·`/app` 복구는 목 정책. 두 캡처의 순차 클릭/도메인 차이를 확정하지 않음 |
| [Hiding sidebar 01](<../../../bonsai_analysis/flows/Dashboard/Hiding sidebar/screens/01_sc_a333622d5e8c45e0b19ff4c249dc0aca.png>) `sc_a333622d5e8c45e0b19ff4c249dc0aca` | 로고·12개 주 메뉴·Tools/Finances·하단 초대/선물·Search/Track Time/New. navigation/sidebar 조립 유지 | 02의 날짜·프로젝트·집계·Upgrade Now 차이를 접힘의 효과로 구현하지 않음 |
| [Hiding sidebar 02](<../../../bonsai_analysis/flows/Dashboard/Hiding sidebar/screens/02_sc_d177f0ef742b46daa0c1a96e7df49192.png>) `sc_d177f0ef742b46daa0c1a96e7df49192` | 로고 우측 왼쪽 화살표+선 형태 제어. 사각 패널 모양 대체 아이콘을 관찰된 형태의 inline SVG로 보정 | 선 두께·정밀 위치·hover 조건 확정 아님 |
| [Hiding sidebar 03](<../../../bonsai_analysis/flows/Dashboard/Hiding sidebar/screens/03_sc_afe21c01937c42ff92a872cf1a0b07c2.png>) `sc_afe21c01937c42ff92a872cf1a0b07c2` | 좁은 레일·심볼/아이콘·그룹 구분선·하단 아이콘 유지, 본문/상단 Search 영역 확장 | 기존 CSS 200↔60px는 정규화 추정이며 원본 확정 CSS가 아님. 다시 펼침/tooltip/모바일/초점/영속화는 미수록 |

[404 ANALYSIS](../../../bonsai_analysis/flows/404/ANALYSIS.md), [Hiding sidebar ANALYSIS](<../../../bonsai_analysis/flows/Dashboard/Hiding sidebar/ANALYSIS.md>)와 [F001/F053·UI 요소 대응](../../BONSAI_PARITY/COVERAGE.md#F053)을 대조했다. UI 요소 `bonsai-sc_afe21c01937c42ff92a872cf1a0b07c2.png`와 직접 열람한03의 SHA-256은 둘 다 `D0AF553B444CD3C7219EDBEFBFA0157865D45C84111CC6870CB02608DB561EAD`다. 같은 화면의 대응 확인이며 추가 화면 관찰/시각 일치 증거로 세지 않는다.

### 발견·보완·수용 기준

아래는 [BP-008](../../BONSAI_PARITY/BACKLOG.md#BP-008)의 G14 하위 발견이다. 새 업무 기능이나 중복 BP를 만들지 않는다. 기존 브라우저·시각·근거 잔여와 이번 결함을 구분한다.

| ID·분류 | 기존 동작·원인 / 보완 | 근거 코드·완료 기준·검증 |
| --- | --- | --- |
| G14-D01 구현 결함 | `/APP/`, `/app/`는 Dashboard를 표시하지만 `NavLink end` 선택 표시가 없음. 메뉴 비교에만 대소문자/끝 슬래시를 허용 | [현재 전체 메뉴](../../../FE/user-web/src/features/app-shell/workspace-menu.tsx)·[주요 탐색](../../../FE/user-web/src/app/layouts/app-shell.tsx) (당시 `sidebar.tsx`는 TG01 재작업에서 교체, 아래 명령은 당시 실행 이력). Dashboard 및 상세의 상위 메뉴 `aria-current=page`; 실제 pathname/query/hash/state·객체 ID는 변경하지 않음. 별칭·프로젝트 대소문자 DOM |
| G14-D02 구현 결함 | runtime/라우터 확정 뒤 React 정리 전의 이전 링크·토글이 실행되며 연속 메뉴 클릭이 이력을 중복 생성. 현재 revision/라우터 key/마운트 확인을 추가 | [useWorkspaceNavigation](../../../FE/user-web/src/features/app-shell/use-workspace-navigation.ts), [AppShell](../../../FE/user-web/src/app/layouts/app-shell.tsx), [router](../../../FE/user-web/src/app/router/router.tsx). 사용자/workspace/시나리오/Reset 직후와 실제 이동 직후 이전 이벤트 거부, 새 방문 정상 재실행·수정 키 기본 링크 유지. 역할/범위/이력 DOM |
| G14-D03 구현 결함 | 열린 모바일 메뉴에서 좁음→넓음→좁음이 같은 처리에 겹치면 숨겨진 데스크톱 버튼으로 초점 이동. 최종 폭과 현재 초점 소유권으로 결정 | navigation hook. 취소/Escape→보이는 진입점, 메뉴/POP 이동→본문, 새 방문/폭 변경→모달 정리. 최종 폭·외부 초점·같은 경로·POP DOM |
| G14-D04 구현 결함 | Dialog 종료가 이미 다른 제어로 이동한 초점을 무조건 호출자로 되돌림. 모달 내부/유실 초점만 복구 | [Dialog](../../../FE/user-web/src/components/ui/dialog.tsx). 일반 취소 복귀와 외부 초점 보존을 동시에 유지하고 잠금 해제. 공통 Dialog4건 및 비용/도움말/인증 연결 회귀; native 관찰은 미실행 |
| G14-D05 구현 결함 | 접힌 버튼에 초점이 있는 상태에서 workspace 변경으로 펼쳐지면 제거된 버튼의 초점이 body로 유실. 범위 통지에서 제거될 제어를 기억하고 같은 새 범위의 보이는 제어로만 복구 | navigation hook의 `watchScope`/`settleNavigation`. 남아 있는 링크·외부 제어의 초점은 유지, unmount 시 의도 폐기. workspace·빠른 토글·외부 초점 DOM |
| G14-D06 구현 결함 | 공개/내부404 제목이 일반 사이트/Workspace로 남음. 404 매치와 실제 렌더 화면을 확인해 제목·재진입 초점을 구분 | [RouteFrame](../../../FE/user-web/src/app/layouts/route-frame.tsx), router handle. 404일 때 Page Not Found, 인증/온보딩/초대 제한 선행 유지. 구현 중 발견한 제한 화면 오표시와 같은 URL의 범위 전환 제목도 보완·재검증 |
| G14-V01 시각적 차이 | 축소 제어가 원본의 화살표/선 대신 테두리 있는 패널 아이콘이었음. 관찰된 구조의 SVG 보정 | sidebar. 새 raster/자산 파일 없음. 다른 Lucide 메뉴 아이콘·서체/간격/정밀 렌더 차이는 미해소 잔여; 동일성 완료 아님 |

[현재 DOM 사례](../../../FE/user-web/src/app/router/app-shell-entry.test.tsx)와 [Dialog 사례](../../../FE/user-web/src/components/ui/dialog.test.tsx)에 재현·회귀를 남겼다. 접힘만으로 PreviewRuntime·업무 store를 갱신하지 않는다. 업무 ID/금액/선택/진행 요청의 구현은 수정하지 않았으며 기존 비용 저장/상세·초대 배정 접근·공개 청구서 snapshot/복원을 관련 회귀로 확인한다. 보존을 모든 업무의 전수 검증으로 확대하지 않는다.

### 1차 자체 검토 — FRONT_AGENT 규칙

[ENGINEERING_REVIEW_CHECKLIST](../../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md)의 각 영역을 코드와 실행 결과로 대조했다. 주석 수/정규식으로 판정하지 않았다.

| 규칙 | 준수 근거·검증 / N/A |
| --- | --- |
| 1 범위·출처 | 위5단계와 원본/목/미확인 구분. G14 단독, 기존 결과 보존. source PNG·분석·예전 evidence 재생성 없음 |
| 2 구조·컴포넌트 | app router가 읽기 전용 `getEntryKey`를 주입, AppShell은 조립, feature hook은 접힘/메뉴/초점 수명, sidebar는 표시. feature→app 역참조·shared→feature import·새 의존성 없음. Dialog는 공통 DOM 책임 유지 |
| 3 데이터·mock | runtime은 읽기/구독만; shell의 UI 조작은 업무 command/캐시/ID를 바꾸지 않음. WorkspaceContentScope와 각 host의 key 유지. 신규 adapter/서버 저장/FE API 계약은 N/A |
| 4 상태·수명 | URL/key는 router, revision은 runtime, 접힘/열림은 hook, 초점 의도는 ref. 라우터/범위의 실제 값으로 effect 정리 전 이벤트 차단. 이전 모바일 방문이 POP으로 다시 열리지 않도록 정리 |
| 4 비동기·제출 | 정적 메뉴/404의 저장 snapshot·IME·조회 실패/재시도는 N/A이며 새 요청/오류를 만들지 않음. 연결된 비용/인증/청구서/평가의 기존 실패/취소/늦은 응답은 해당 회귀로만 소비 |
| 5 접근성·반응형 | 아이콘 이름/aria-expanded/current, 모달 취소·이동·외부 초점·최종 폭·초점 유실 보완. 실제 Tab/OS IME/320·375px/200%·native dialog/inert/스크롤은 미실행. jsdom 대체를 native 통과로 표현하지 않음 |
| 6 주석·품질·보안 | 새 hook/handler/구독/정리와 변경 컴포넌트의 한 줄 한글 책임 주석. 현재 범위 이력만 소비·구독 해제·타이머/전역 영속성 추가 없음. 타입/변경 lint. UI 메뉴를 서버 권한 근거로 삼지 않음 |
| 7 검증·인계 | 아래 실제 명령/결과 및 후속 URL·역할 표. 공통 영향의 기존 소비자만 선정. build/브라우저/전체 FE 반복은 미실행. Admin/배포/실서버 권한은 N/A |

### 2차 자체 검토 — 원본·명세·연결

처음 확인한 FRONT_AGENT·G14/BP-008/G84 기록·FE 코드·원본5단계를 최종 diff와 다시 대조했다. 새 hook에 업무 상태를 넣지 않았고, 기존 runtime/WorkspaceContentScope/provider 계층을 유지했다. companyHistory의 실제 라우터 추적과 G09 같은 문서 초점, ReferralAffiliateReturn을 변경하지 않는다. RouteFrame의 새 이력/범위 초점 효과는 404 매치에 한정하여 다른 회사 문서의 읽는 위치를 강제 초기화하지 않는다.

대조 중 범위 초기화의 제거된 접힘 버튼 초점과 404 제목/권한 경계 문제를 추가 사례로 확인해 보완했다. 같은 경로 메뉴 선택은 React Router의 기존 replace 동작이며 불필요한 PUSH를 요구하지 않는다. 다른 메뉴 연속 클릭은 한 번만 이동한다. 기존 프로젝트 ID 대소문자/인코딩은 그대로 전달한다. 메뉴의 새 목적지는 기존 canonical 링크로 시작하며 무관한 생성 query를 복사하지 않는다. 일반 뒤로/앞으로는 원래 URL/state를 보존한다.

공개·인증·도움말·Referral·Perks·404의 셸 경계, 제한 초대의 허용 목록/실제 데이터 차단, 비용의 취소/저장·상세/재시도, G07 명시 복원·G08 평가/인증 취소·G09 이력/추천 연결을 영향 범위로 선정했다. RouteFailure는 렌더 오류의 별도 복구이며 일반404/없는 객체ID/권한 제한/조회 오류와 합치지 않았다. HTTP404·실제 문의 접수는 구현하거나 검증하지 않았다.

### 이번 실행·실패 이력

- stdin Vitest API 사용 전 설치된 캐시 경로와 옵션을 확인했다. `config:false`, `configFile:false`, `cache:false`, `experimental.fsModuleCache:false`, client/ssr optimizer off, coverage off, 기본 stdout reporter, threads1, `server.watch:null`. Node compile/JITI cache off. 임시 스크립트/스크린샷/trace/report/build/브라우저 profile을 만들지 않는다.
- 11:11 최초11건 **4통과/7실패**. Reset이 세션을 지우는 기존 계약과 같은 목적지 Link의 replace 계약을 두 테스트 기대값에 반영했다. 11:12 다시11건 **4통과/7실패**, 이번에는 실제 메뉴 이동 중복·범위/이력·별칭·초점·제목 결함을 재현했다. 테스트 가정 오류와 제품 결함을 구분한다.
- 11:14 보완 후 셸11+Dialog2 **13/13**. 11:17 추가16건 **14통과/2실패**(scope 제거 초점, 보완 중404/권한 제목). 수정 후11:18 셸16+Dialog2 **18/18**. 11:19 같은 URL의 범위 전환까지 확장한17건 **16통과/1실패**를 확인해 404 매치의 revision 변경 처리까지 보완했다. 실패를 이전 통과로 덮지 않는다.
- 최종 회귀·명령·산출물 점검 결과는 아래 실행 확정 절에 기록한다. 과거 G14 240건·G84 943건·G09 224/25건은 이번 결과에 더하지 않는다.

### 후속 실제 웹 검증 표본 — 이번 미실행

URL은 추후 동일 코드로 준비한 로컬 앱의 경로다. 이번에는 서버·브라우저를 실행하지 않았으므로 실행 중 URL/포트를 확인했다고 보고하지 않는다. `/components`의 Preview controls에서 `Alex (preview)` / `Studio A` / `Normal`을 선택한 뒤 시작한다. `Blair (preview)`는 member이며 제한 초대와 다르다.

| URL·역할/표본 | 조작 | 기대 결과·확인 한계 |
| --- | --- | --- |
| `/app?keep=audit#origin`, owner | 접기↔펼치기·연속 토글→Clients→뒤로/앞으로→같은 경로 | 메뉴 이름/선택·본문 폭, 내부 이동 접힘 보존, 원래 query/hash/state 복귀. 원본과 서체/간격/아이콘 대조 |
| `/APP/`, `/app/`, `/app/projects/studio-invitation%3Ateam-project-2`, owner | 직접 진입·상위 메뉴 확인 | Dashboard/Projects 현재 표시. 별칭 비교와 ID 변경을 구분; 실제 ID/URL 유지 |
| 위 앱, 375px·320px와 실제200% | Workspace menu→Tab/Shift+Tab/Escape·Close·같은/다른 메뉴·빠른 폭 왕복 | native 초점 순환/배경 비활성/잠금 해제, 최종 폭의 보이는 버튼 또는 새 본문, 다른 제어 초점 보존. CSS zoom으로 대체 불가 |
| `/app`, owner→Second workspace/member/Reset | 접힌 제어·모바일 메뉴에서 변경→재진입 | 새 범위 펼침/닫힘, 과거 이벤트/초점/모달 없음. Reset은 로그아웃과 seed 초기화를 포함하며 저장 데이터 보존 조작과 다름 |
| `/unknown-g14?create=expense#origin`, `/app/unknown-g14?create=expense#origin` | 공개/내부404→홈·문의→뒤로·새 이력 | 두 디자인·문서 제목·본문 초점, 홈은 위험한 create/task를 전달하지 않음. 문의는 `/support`, 신고/메일 없음 |
| 내부404, anonymous/설정 미완료/제한 초대 | 보호 URL 직접 진입→인증 또는 제한 처리 | login→필요시onboarding이 먼저, 제한 초대는 Access restricted; 404/객체부재/조회오류 구분. SPA 화면과 HTTP응답은 별개 |
| owner `Joe Studio`→`/app/settings/team`→기존 Jon 초대 | 기존 초대 수락 후 배정 project2/미배정project1·관리 URL | 실제 배정 ID·권한/명령 경계·query/hash/state 보존. 초대 표본 경로 `/invite/studio-invitation/studio-invitation%3Ainvite-jon` |
| `/app`→Invite Team·추천→Affiliate/안내→복귀·Perks·Help | 기존 진입점·모바일/데스크톱 복귀 | Team의 기존 초대 진입·추천 호출 요소 초점·독립 셸 정리. 가입 인계·기존 코드/데이터를 변경하지 않음 |
| B01의 New→Expense 등5경로 | 별도 후속 B01 절차 | 이번 자동 회귀를 실제 브라우저5경로 완료로 사용하지 않음 |

### 저장 수명·미확인·다음 후보

- 접힘: AppShell 인스턴스 메모리. 내부 이동/같은 경로/POP에는 유지, 셸 이탈·사용자/workspace/시나리오 revision·Reset·provider 재생성·새 문서/새 탭에서 초기 펼침. localStorage 영속성 없음.
- 모바일 메뉴: 현재 revision과 location.key에만 열림. 취소·폭 전환·이동/새 이력·scope·이탈 때 닫고 뒤로/앞으로로 재사용하지 않는다. focus intent는 해당 전환 후 소비·unmount 때 폐기, scope/matchMedia 구독은 정리. 새 타이머/observer 없음.
- RouteFrame의 기존 ScrollRestoration은 `onehand.preview.scroll` sessionStorage를 쓰지만 접힘/업무 데이터 저장소가 아니다. 브라우저 실제 스크롤 복원은 미확인. 기존 회사 출발 이력과 공개 인계는 해당 provider/runtime 범위 메모리이며 이번 수명 정책을 바꾸지 않았다.
- 정상 업무 데이터는 각 기존 mock store의 저장 수명을 따른다. 단순 접힘/모바일 메뉴는 저장 데이터를 변경하지 않음. scope 변경은 기존 초안/요청을 폐기하고, Reset은 기존 seed 초기화 계약을 유지한다. 공개 이메일/플랜/템플릿/청구서 인계도 기존 격리/명시 복원 그대로다.
- 남은 시각 차이: 원본 앱 폰트 확정 부족, Lucide 메뉴 아이콘/선·선택 색/정밀 간격, 404 서체/줄바꿈/배치와 실제 viewport 렌더. source PNG 직접 열람은 FE 브라우저 시각 동일성 확인이 아니다. 후속 G14/B07·BP-008 및 공통 BP-015/016/017에서 확인한다.
- 원본 근거 부족: 두404의 실제URL/도메인/HTTP/CTA 목적지, 사이드바 다시 펼침/hover tooltip/키보드/모바일/저장 정책·촬영 조건. [U23](../../BONSAI_PARITY/UNKNOWN.md#U23)에 연결해 Bonsai 원본 동작으로 확정하지 않는다. 역할/HTTP/세션 정책은 이후 설계 질문이며 이번 설계를 시작하지 않는다.
- 실제 API/인증·문의/신고·메일·다운로드·업무 저장 기능을 추가하지 않았다. 정적 외부 호출 없음 확인은 브라우저 네트워크0건 관찰과 다르다.
- 다음 구현 후보는 [B07](../../BONSAI_PARITY/EXECUTION_PLAN.md#B07)의 **G10 단독 가입 잔여**다. G11~G13·G15~G18은 이후 개별 범위이며 이번 미착수다. G14/B01/B06 검증·근거 잔여를 보존한 채 구현→후속 실제 브라우저→사용자 직접 검수/보완/재확인→요구사항·기능 명세→DB·API 설계 순서를 유지한다.

### 실행 확정·인계 — 2026-12-03

| 실제 실행 | 이번 결과 |
| --- | --- |
| Windows Node `v24.18.0`, `pnpm.cmd --version` | `8.14.1`; 기존 설치 사용, 의존성 변경 없음 |
| stdin Vitest, 아래10파일 | **134/134 통과**, 172.74초(11:20:49 시작), 미처리 오류 보고 없음. 전체 FE suite 아님 |
| `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false --pretty false` | exit0·출력 오류 없음 |
| `node node_modules/eslint/bin/eslint.js` + 변경 TS/TSX8파일 | exit0·출력 오류 없음, cache 사용 안 함 |
| `git diff --check` | 통과 |
| 금지 산출물 | 착수 이후 `.vite`/`.vite-temp`/`.cache`/dist/test-results/playwright-report의 새·수정 파일0. experimental cache/coverage 미생성. TEMP의 해당 시간대 playwright/chromium/vite/vitest/jiti 항목 없음. 기존 파일 보존 |
| 브라우저·네트워크·native modal·실제 viewport/200%·시각·사용자 검수 | **미실행**. 서버/브라우저/외부 서비스·다운로드 실행 안 함 |

Vitest stdout에 Browserslist의 오래된 데이터 알림 및 jsdom `Not implemented: navigation to another Document` 알림이 있었다. 테스트 실패/실제 외부 문서 이동 성공으로 해석하지 않으며, 의존성 갱신·브라우저 실행으로 범위를 확대하지 않았다.

재현 가능한 실행 방식은 `FE/user-web`에서 PowerShell stdin이다. 기본 config bundling과 파일 report를 사용하지 않는다.

```powershell
$env:NODE_DISABLE_COMPILE_CACHE='1'
$env:JITI_CACHE='false'
$env:JITI_FS_CACHE='false'
@'
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { startVitest } from 'vitest/node';
const filters = [
 'src/app/router/app-shell-entry.test.tsx', 'src/components/ui/dialog.test.tsx',
 'src/app/router/expense-create-entry.test.tsx', 'src/app/router/accessibility-audit.test.tsx',
 'src/app/router/workflow-connections.test.tsx', 'src/app/router/company-entry.test.tsx',
 'src/app/router/help-entry.test.tsx', 'src/app/router/invoice-draft-entry.test.tsx',
 'src/app/router/login-entry.test.tsx', 'src/app/router/invitation-entry.test.tsx'
];
const ctx = await startVitest('test', filters, {
 config: false, run: true, cache: false, pool: 'threads', maxWorkers: 1,
 execArgv: [], environment: 'jsdom', setupFiles: ['./vitest.setup.ts'],
 include: ['src/**/*.test.{ts,tsx}'], coverage: { enabled: false },
 experimental: { fsModuleCache: false },
 deps: { optimizer: { client: { enabled: false }, ssr: { enabled: false } } }
}, {
 configFile: false, plugins: [react()],
 resolve: { alias: { '@': path.resolve('src') } },
 optimizeDeps: { noDiscovery: true, include: [] }, server: { watch: null }
});
await ctx.close();
'@ | node --input-type=module
node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false --pretty false
node node_modules/eslint/bin/eslint.js src/app/layouts/app-shell.tsx src/app/layouts/route-frame.tsx src/app/router/router.tsx src/features/app-shell/sidebar.tsx src/features/app-shell/use-workspace-navigation.ts src/components/ui/dialog.tsx src/components/ui/dialog.test.tsx src/app/router/app-shell-entry.test.tsx
```

변경 테스트는 셸18건(기존4+신규14)·Dialog4건(기존2+신규2)이다. 나머지는 기존 직접 연결 회귀를 실행했으며 과거 통과를 재사용하지 않았다. 코드·문서의 최종 참조/범위 검토 뒤 별도 로컬 커밋으로 남기며 커밋 메시지는 전체 G14 완료로 표현하지 않는다.


최종 문서/범위 확인: 변경9문서의 로컬 참조3,737개·앵커 참조2,309개를 검사했다. 새 끊어진 경로/앵커0, 중복 명시 앵커0. 과거 G01~G15 재점검의 증거 경로7개는 착수 HEAD에도 없었음을 별도 비교했고 복원/삭제하지 않고 해당 문서에 한계를 표시했다. 기존 문서 줄은 보존되었으며 EXECUTION_PLAN의 B07 행만 현재 상태/다음 후보로 갱신했다. 마지막 cleanup 함수 명명/한글 주석 보완은 동작을 바꾸지 않으며 해당 hook lint를 추가 통과했다. 금지 산출물·세션 백업·기존 제공/증거 파일은 변경 목록에 없다.


<a id="b07-g14-followup-20261203"></a>
## B07/G14 추가 검토 — 2026-12-03 KST

기준 **7761317fa87419e7db6ea9900ada5ac4414315bd**, `main`, 착수 clean. 사용자의 G14 추가 검토 요청으로 기존 변경·FRONT_AGENT 체크리스트·B07 계획과 AppShell/탐색 hook/Dialog/RouteFrame/실제 DOM 테스트를 다시 대조했다. 새 업무 기능·다음 Goal·실제 브라우저는 진행하지 않았다. 앞 절 원본5단계 직접 관찰은 직전 작업의 근거이며 **이번에는 원본 PNG/MCP를 추가 열람하지 않았다**. 시각·원본 정책 판정도 바꾸지 않았다.

### G14-D07 — 모바일 열기 반영 전 데스크톱 폭 전환

- **분류:** BP-008의 구현 결함. 기존 D03(이미 열린 메뉴의 폭 왕복)과 연결되는 추가 경합이며 새 BP로 중복 등록하지 않는다.
- **기존 동작/재현:** 모바일에서 Open workspace menu를 클릭한 뒤 같은 React 반영 전에 폭이 데스크톱으로 바뀌면, `followWidth`는 이전 렌더의 `mobileOpen=false`만 보고 닫기를 생략했다. 이미 예약된 `mobileEntry`가 이후 반영되어 데스크톱에 모바일 모달과 스크롤 잠금이 남았다.
- **보완:** [useWorkspaceNavigation의 followWidth/change](../../../FE/user-web/src/features/app-shell/use-workspace-navigation.ts)는 현재 방문/revision을 확인한 뒤 데스크톱 전환에서 최신 상태의 `mobileEntry`를 함수형 갱신으로 취소한다. 열림이 없으면 같은 상태 객체를 반환한다. 범위/이력 가드·기존 초점 소유권과 최종 폭 처리는 유지한다.
- **완료 기준/자동 결과:** 열기→데스크톱 전환이 반영 전에 겹쳐도 모달 없음·잠금 없음·보이는 접힘 버튼 초점. 반대로 열기→넓음→좁음→사용자의 새 열기는 마지막 열림을 유지하고 취소 시 모바일 진입점으로 돌아온다. [app-shell-entry](../../../FE/user-web/src/app/router/app-shell-entry.test.tsx)의 신규2건과 기존18건에서 확인했다. native 반응형/실기기 관찰은 미실행이다.
- **영향:** UI 탐색 hook만 동작 변경. AppShell/provider·공통 Dialog·RouteFrame·업무 store/ID/요청/공개 인계·회사 이력의 구현은 이번에 변경하지 않았다. 접힘·메뉴·저장 데이터 수명은 앞 절과 동일하다.

### 규칙·연결 재검토와 실제 실행

| 항목 | 이번 근거·결과 |
| --- | --- |
| 책임/import·상태 소유권 | feature의 폭 변경 처리만 수정, URL/key는 router·revision은 runtime·메뉴는 hook. app/shared 역참조·새 의존성 없음 |
| 수명·경합 | runtime/getEntryKey/mounted 가드를 유지. 이전 렌더의 bool이 아닌 최신 pending 상태를 취소하므로 빠른 열기/폭 왕복의 마지막 사용자 의도를 구분. 새 timer/listener/observer 없음, 기존 matchMedia 해제 유지 |
| 접근성·초점 | 취소/이동/폭 전환·외부 초점 보존·모달 중첩·범위 초기화·404/권한 기존20개 셸 사례와 Dialog4개·공통 접근성8개를 확인. native Tab/inert/320·375px/실제200%는 미실행 |
| 한글 책임 주석 | 변경 `change` 함수에 반영 전 열기 취소 책임, 갱신 앞에 stale render 판단 이유를 기록. 테스트2개도 의도/종료 기준을 설명 |
| 목·데이터/보안 | 새로운 저장·API·외부 실행 없음. IME/업무 mutation snapshot·서버 권한은 이번 정적 폭 처리에 N/A. 기존 업무 처리의 전체 재검증으로 표현하지 않음 |
| 검증 선택 | hook의 실제 소비 셸·공통 Dialog·New/키보드 접근성만 재실행. 직전134건/전체 FE를 근거 없이 반복하지 않음 |

1. **재현(11:36:30):** 셸20건 중19통과/1실패, 12.41초. 신규 pending 열기의 데스크톱 모달 잔존을 실패로 확인했고, 새 열림을 유지하는 반대 순서는 통과했다.
2. **수정 후(11:37:11):** `app-shell-entry.test.tsx`20 + `dialog.test.tsx`4 + `accessibility-audit.test.tsx`8 = **3파일32/32 통과**, 22.90초, 미처리 오류 보고 없음. 위134건은 직전 실행이며 합산하지 않는다.
3. **타입:** `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false --pretty false` → exit0.
4. **변경 lint:** `node node_modules/eslint/bin/eslint.js src/features/app-shell/use-workspace-navigation.ts src/app/router/app-shell-entry.test.tsx` → exit0.
5. **실행 방법:** 앞 절의 stdin Vitest API에서 filters만 위3파일로 제한했다. config bundling/캐시/optimizer/fsModuleCache/coverage/파일 report를 사용하지 않았고 Node compile/JITI cache를 끈 상태다. stdout Browserslist 데이터 알림은 보존하고 의존성을 갱신하지 않았다.

후속 실제 웹 표본은 owner `Alex / Studio A / Normal`의 `/app`에서 좁은 폭으로 메뉴 열기 직후 창 크기/화면 방향을 넓히는 경우다. 모달·배경 비활성·스크롤 잠금이 남지 않고 보이는 제어에 초점이 있어야 한다. 다시 좁힌 후 명시적으로 열고 Escape/Close로 닫으면 호출 버튼으로 돌아와야 한다. 이미 다른 제어로 옮긴 초점도 유지해야 한다. **이 브라우저 표본은 이번 미실행**이며 DOM 결과로 대체하지 않는다.

현재 추가 검토에서 재현한 대상 결함은 보완했고 기존 검증·원본 부족·시각 차이·사용자 검수 대기는 유지한다. 다음 후보는 EXECUTION_PLAN의 **B07/G10 회원가입 잔여 단독**이며 이번 시작하지 않았다. G10 이후 구현·보완과 모아 수행할 실제 브라우저 검증, 사용자 사용/보완/재확인 뒤 설계 순서는 변함없다.

최종 확인: 변경7문서의 로컬 참조3,623개·앵커 참조2,285개 오류0, 중복 명시 앵커0, 기존 줄/실패 이력 보존을 확인했다. `git diff --check` 통과. 이번 검증을 포함하는 11:30 KST 이후 기존 Vite/cache/build/test-report 경로의 새·수정 파일0이며 experimental cache/coverage를 생성하지 않았다. 변경은 탐색 hook·DOM 테스트와 관련 문서9파일에 한정하며 세션 백업·기존 증거/제공 파일은 보존한다.


### B01 실제 재개 직접 연결 — 2026-12-07

[G84 B01 native 기록](../COMMON/GOAL-SPECS/G84.md#g84-b01-native-20261207)에 상단 New의 이전 Expense 링크(B01-D03)와 공통 Dialog 연속 클릭(B01-D04)을 연결한다. AppShell의 기존 실제 entry key를 CreateMenu에 전달하고 key/runtime revision/mount guard를 적용했다. route·같은 경로 새 이력·workspace·actor4조건의 실제 브라우저 메모리 race 및 app-shell24건을 확인했다. Dialog의 단일 backdrop/Escape·비용/Perks 직접 영향만 회귀했다. G14 개별 잔여·정밀 시각·OS IME/외부 초점·사용자 검수 전체 완료는 아니다.


<a id="g14-b05-webkit-20261208"></a>
## B05 E6 직접 영향 — New 메뉴의 WebKit pointer 초점, 2026-12-08

착수 `b5f198444738c07d5af2f0c1ac95d35250827308`. [G84의 E6/D02 실제 재현·보완·자동/native·종료](../COMMON/GOAL-SPECS/G84.md#g84-b05-webkit-20261208)를 소비한다. G14의 개별 잔여를 재착수하지 않았다.

New→Expense 실제 마우스 입력에서 WebKit의 기본 mousedown이 첫 Client link focus를 본문으로 옮겨, onBlur가 menu를 먼저 제거하고 click/navigation이 사라졌다. CreateMenu는 현재 visit key/runtime revision/mounted를 확인한 primary mousedown만 default blur를 막고 실제 link를 focus한다. 실제 click 이동·키보드/보조 버튼/외부 blur는 유지한다.

선택 자동6건(신규 pointer1·B01 이전 route/same-path/workspace/actor4·기존 G84 미저장 복귀1)이 통과했다. 실제 WebKit에서 New→Expense·native Tab/ShiftTab/Escape/Close·New 복귀·D query/hash/state·미저장 재진입을 확인했다. 저장 명령0·RouteFrame/Dialog/global Query/권한 정책 변경0. 기존 B01 D03의 정리 전 이전 링크 차단은 mousedown focus에도 적용했다. 다른 G14/B07 잔여·원본 정밀 시각·사용자 전체 검수를 완료 선언하지 않는다.
