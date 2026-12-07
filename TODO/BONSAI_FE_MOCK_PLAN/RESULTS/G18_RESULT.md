# G18 — 초대 수락·협업자 접근 실행 결과

최신 연결 검증: [G27](G27_RESULT.md)에서 단위87·전체 개발/빌드143개씩과 G18~G27 단일 사용자 흐름을 확인했다. 프로젝트/작업/하위/댓글 연결 대기는 이 범위에서 해소했다. 아래는 해당 Goal 당시 실행 기록이며 원본·시각·환경 대기는 유지한다.

실행일: 2026-11-21~22 KST. 원본 MCP 조회일21일, 마지막 재검증/기록22일. 시작 HEAD `dec5d9f3`, 작업 트리 깨끗함. G18~G27 연속 요청 중 첫 Goal이며 개별 로컬 커밋을 사용자 요청으로 승인받았다. G18 검증·커밋 후에만 G19로 진행한다.

## 판정과 범위

**관찰 범위 목 구현·두 차례 검토·현재 가능한 검증 수행. 자료/시각/환경·후속 업무 연결 대기 유지.** G18 초대 폼·같은 팀 ID 수락·workspace별 제한 접근과 최소 협업 화면을 구현했다. 실제 인증/메일/API는 연결하지 않는다. 기존 G01~G17과 R02의 원본 미수록·시각/환경 대기를 유지한다.

| 화면/경로 | 구현·상태 소유 |
| --- | --- |
| `/invite/:workspaceId/:invitationId` | 공개 초대 전용 폼, 고정 대상 이메일·이름·샘플 비밀번호, 유효/다른 계정/만료/수락됨/철회·미존재 |
| `/app/invitations/:workspaceId/:invitationId` | 기존 로그인 returnTo의 안전한 앱 상대 경로. 같은 초대 폼; 미인증도 대상 확인 가능하며 수락 시 인증 규칙 적용 |
| G17 Team 도구 | Pending 행에서 정확한 ID의 로컬 초대 링크. 실제 발송 링크가 아님 |
| `/app/projects`, `/app/projects/:projectId` | 허용 ID만 목록/검색/개요. 원본10·12. 다른 프로젝트 직접 접근은 unavailable |
| `/app/tasks` | 원본11의 최소 작업 보드·검색·후속 편집 인계 Dialog. 실제 작업 저장소는 G25에서 연결 |
| `/app/settings/profile` | 초대된 사용자의 이름 확인만 제공하는 목 경계. 원본 Settings 본문은 미수록 |
| 앱 셸·계정 메뉴 | 초대 membership일 때 Projects/Tasks 및 Help Center/Settings/Logout. 회사·팀·재무 직접 URL 차단 |

## 원본과 보완 분석

[R02 소비 보완](R02_RESULT.md#g18-소비-보완-분석--2026-11-21-kst), [ANALYSIS](../../../bonsai_analysis/flows/Accepting%20an%20invitation/ANALYSIS.md).

Bonsai Web / `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`, Flow `08d7796f-33e4-4742-9a98-04c919916456`, 카탈로그 Latest/2146. 이번 MCP get_flow_screens/get_app 조회 및 PNG13개 직접 열람. 촬영일·제품 빌드 미확인. 기존 2026-11-20 분석의 계정/서버 정책을 신규 관찰로 쓰지 않는다.

| 단계 | Screen ID |
| --- | --- |
| 01 | `sc_56e0d2abfaec42c8b612894f5bcc192a` |
| 02 | `sc_57e384cf31904da7939aed3a43f24171` |
| 03 | `sc_f0e383ef04984fa9b1005bb85bd16407` |
| 04 | `sc_8eec8db38d2449deb4a4202aef115aff` |
| 05 | `sc_f9eb6c73bcca4042becaf9f5fb77483d` |
| 06 | `sc_f9f38c9c720c40f68cd780f27e65738d` |
| 07 | `sc_acf1d78ada874bba9803cc879db1fcea` |
| 08 | `sc_cb73e29da15944959eed59fff7f8c9ee` |
| 09 | `sc_c32beee8ce2e4eaa9ea56bca107a57c6` |
| 10 | `sc_5e1337bcde974a128e69d87166b0e6be` |
| 11 | `sc_79190c957f234a9d89fd130d5e009e07` |
| 12 | `sc_b774b3dcb1294d73ac858ab9e970ebd0` |
| 13 | `sc_a31f80b8bb624168ba0f6252a113bbfb` |

01~07의 다른 이메일 로그인 실패/일반 가입을 단일 성공 이력으로 묶지 않았다. 08~09 고정 초대 폼, 10~13 제한된 메뉴/프로젝트/작업/시간 요약을 채택했다. 원본 PNG는 `bonsai_analysis/flows/Accepting an invitation/screens/NN_SCREENID.png`에 있다. 로컬 이메일은 `jon@example.test` 등으로 바꿔 실제 계정과 구분한다.

## ID·저장 경계·목 정책

- TeamStore가 G17 workspace별 동일 행 ID를 소유한다. `studio-a:invite-jon`은 수락 뒤에도 같은 ID이며 `studio-a:member-jon`(다른 이메일의 동명이인)은 유지된다. Design 프로젝트는 기존 `studio-a:team-project-2`다.
- 초대 입력은 페이지 hook, 표시·avatar initials 제거/복원은 폼, 인증 계정/digest는 AuthStore, 팀 행은 TeamStore다. 초대의 원본 avatar 제거 후 결과는 미수록이므로 initials의 일시적 제거/복원만 구현하며 파일 업로드/프로필 저장으로 해석하지 않는다.
- 인증 지연·입력 검증 후 저장 직전에 TeamStore가 Pending·이메일·ID·revision·만료/철회를 다시 검사한다. Joined 변경 이후 await 없이 계정/membership/세션을 반영한다. 실패/취소에서는 어떤 Joined도 먼저 생성하지 않는다.
- 현재 세션 이메일 불일치는 로그아웃 요구. 기존 목 계정은 기존 로그인 후 수락, 새 계정은 초대 폼으로 가입한다. 초대 workspace는 온보딩을 요구하지 않는다. 기존 계정의 원래 workspace 설정 완료 상태와 owner/member 역할을 보존한다.
- 초대 membership은 workspace별이다. Collaborator는 선택 projectIds, Partner는 G17 allProjects를 사용한다. Partner의 전체 관리권한은 미확인이므로 초대 경로에서는 같은 제한 셸과 전체 프로젝트 열람만 제공하는 목 가정이다. 기존 G01 Blair의 일반 member 시나리오는 그대로다.
- 금액·청구·구독/역할 자동 승격 없음. 시간은 관찰된 요약만 표시하고 편집은 후속 Goal 경계다. 다른 프로젝트 상세와 TeamStore 읽기는 로컬 권한 검사로 제한한다.
- 같은 탭 로그아웃 후 저장 계정/Joined 유지; 입력·오류·팝업은 이탈/문맥 변경 폐기. 새로고침·새 탭·Reset은 seed. 초대 URL은 안정 로컬 ID일 뿐 실제 인증 토큰이 아니다.
- 명시적 취소는 탐색 완료 전에 입력과 진행 요청을 즉시 폐기. 실패 재시도는 입력을 유지. 중복 요청은 action ref와 저장소 현재성 검사로 차단한다. 시나리오 변경/취소/Reset/계정 변경 뒤 늦은 성공은 저장하지 않는다.
- G21~G27은 G17 프로젝트 ID와 이번 접근 범위를 실제 프로젝트/작업 저장소에 연결해 다시 검증해야 한다. 현재 최소 목 화면을 프로젝트/작업 전체 구현 완료로 표시하지 않는다.

## 1차 검토·수정

1. 페이지/feature/hook/store 경계, 입력/저장 ID, 권한·실패·취소, 실제 navigation과 캡처를 검토했다. 일반 가입 폼을 복사하지 않고 별도 초대 폼과 기존 Auth/Team 저장소 연결을 사용했다.
2. 최초 타입 검사에서 `appNavigation[0]` undefined 가능성(TS2532)을 발견해 안전한 flatMap으로 수정했다.
3. 첫 브라우저 검사에서 수락은 저장됐지만 Joined 업데이트로 폼이 먼저 unmount되어 성공 이동 콜백이 취소됐다. 제출 hook을 페이지 수명으로 옮겨 성공 저장과 실제 프로젝트 이동을 연결했다. 새 사용자/기존 사용자·중복 수락으로 회귀 확인한다.
4. Cancel 직후 빠른 back에서 탐색 완료 전 폼이 유지될 수 있었다. 명시적 취소가 입력·요청을 즉시 폐기하도록 바꾸고, 테스트도 실제 랜딩 내용/자산 준비 후 뒤로 복귀하도록 보완했다.
5. 기존 404 E2E가 Support URL만 확인한 뒤 이동해 로컬 정적 이미지4건을 `net::ERR_ABORTED`로 남겼다. 실패 기록을 유지하고 목적지 자산이 준비된 뒤 이동하도록 수정했다. 요청 차단/실패 필터링은 하지 않았다.
6. 기존 계정 수락이 원래 owner workspace 역할/미완료 사업 설정까지 바꾸지 않도록 membership과 setupComplete 경계를 점검·보완했다. 초대 workspace의 TeamStore 읽기도 별도로 거부한다.
7. lint에서 action.cancel 의존 경고를 발견해 취소 함수를 useCallback으로 고정하고 effect 의존성을 명시했다. feature 간 소비는 제한된 공개 export로 정리하고 membership 판단은 Preview가 소유하게 해 순환 의존을 피했다.
8. 1차 캡처로 초대 폰트/색상/폭·여백/약관 문구/버튼, 프로젝트 헤더·개요 간격, Tasks 컬럼폭/상태 pill/카드/필터, Projects 표 열/날짜·계정 메뉴를 원본과 대조해 보정했다.

9. 후속 재실행에서 G17 초대 Email이 역할·프로젝트 선택 이후 비어 있는 상태를 확인했다. 같은 draft를 캡처한 객체 갱신을 필드별 함수형 갱신으로 변경해 빠른 연속 입력이 서로 덮지 않게 했다. 목록 준비 후 초대 모달을 조작하고 역할/프로젝트 선택 뒤 이메일 보존을 명시적으로 검사한다. 원인 판단과 처음 발생한 trace는 `dev-release`에 보존한다.
10. 지연 취소 검사에서 뒤로 복귀한 native details의 열림 상태를 가정해 다시 클릭하면서 닫았고, 숨은 상태 선택을 기다리다 시간 제한에 걸렸다. 열림 여부를 읽는 테스트 helper와 실제 랜딩 본문 준비 확인으로 수정했다. 이 실패를 제품의 수락/만료 결함으로 쓰지 않는다.

## 현재 실행 기록

검토와 테스트 실행 결과를 구분한다. 명령은 macOS `FE/user-web`에서 `eval "$(fnm env --shell zsh)" && fnm use 24.18.0` 후 실행했다. package.json Node>=24<25, pnpm8.14.1 사용. Backend는 실행하지 않았으며 기존5173 PID59363을 보존했다.

- 최초 typecheck 실패: `/tmp/onehandsales-g18-g27/G18/typecheck-first.log`. 수정 후 typecheck 통과.
- `corepack pnpm typecheck`, `corepack pnpm lint`, `corepack pnpm test`, `corepack pnpm build`: 마지막 `*-verified.log` 기준 통과, 단위57/57. build의 기존 chunk>500kB 경고는 남아 있으며 기능 실패가 아니다.
- 첫 개발 E2E `dev-first.log/json`: 30개 중26통과/4실패. 3개는 수락 후 이동 결함, 1개는 위 정적 이미지 요청 취소. 최초 실패를 재실행 통과에 합치지 않는다. API/외부 요청은0, 실패한 정적 요청4건은 별도 보존.
- 수정 후 `dev-fix.log/json`: 11개 중10통과/1실패(Cancel 직후 back 입력). 이후 취소 처리/검증 준비 조건을 보완했다.
- `dev-ready`:30/32통과, 기반2건30초 timeout. 이때 G18은5/5. 개발/빌드 병렬 실행 후 반복 부담을 줄여 workers2로 재실행했다.
- `dev-commit`:31/32통과, 기반 timeout2건은 통과; 404 경로에서 로컬 정적 자산11건 ERR_ABORTED. URL과 networkidle만으로 새 React 화면 준비를 확인할 수 없어 Support/랜딩 실제 heading 확인을 추가했다.
- `build-browser-ready`:32/32통과, 실패 요청/console/API외부0. 이후 최소 화면의 표시/간격과 위 검증 준비 조건을 추가 보정해 후속 검사를 별도 수행한다.
- `dev-release`:4/6통과,2건 timeout(초대Email 유실과 접힌 검증 도구의 locator 대기). `build-browser-release`:5/6통과,1건 같은 details 조건. 기존 timeout과 다른 재현 조건이며 위9~10에서 구분했다.
- 최종 영향 대상 재실행: `dev-verified.log/json`9/9, `build-browser-verified.log/json`9/9 통과. G18 전5개, G17 초대/제거/키보드3개, G14의404왕복1개. 별도 실행 결과이며 위32개 묶음의 최초 통과로 합쳐 쓰지 않는다.
- 최종 대상의 실제 요청: 개발25127건(정적 모듈/자산), 빌드278건(정적 자산), API/외부0·실패0·console오류0. 전체 시도별 합계는 `verification-summary.json`. 처음 실패한 정적 요청4건/후속11건은 미발생으로 지우지 않았다.
- 실제 브라우저 명령: `PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g18-g27/G18/dev-verified.json corepack pnpm exec playwright test tests/e2e/invitations.spec.ts tests/e2e/team-settings.spec.ts tests/e2e/app-shell.spec.ts --grep 'G18|public and internal 404|team invitation|menu keyboard|team removal' --workers=2 --reporter=list,json --output=/tmp/onehandsales-g18-g27/G18/dev-verified`; 빌드는 같은 대상에 `-c playwright.preview.config.ts`, JSON/출력 경로 `build-browser-verified` 사용. 이전32개 묶음은 위 세 파일에 login.spec.ts/foundation.spec.ts를 포함하고 grep 없이 실행했다.

## 2차 재검토 판정 (2026-11-22)

- 수정 코드·상태 전이·원본/구현 캡처·실제 검증 로그를 다시 검토했다. 수락 성공 이동/취소 즉시 폐기/기존 계정·workspace권한·G17 동일 ID/오류 재시도·팀 필드 갱신 결함은 현재 대상 검증에서 재현되지 않았다.
- 인증/팀/초대 화면의 책임과 공개 export 방향, 취소 함수 effect 수명, 직접 URL의 제한, 저장소 Team 읽기 거부, 같은 이름 다른 이메일 보존을 확인했다. 원본 미수록 속성은 실제 정책으로 단정하지 않는다. Admin/서버권한/HTTP adapter는 변경 범위가 아니어서 검토 N/A다.
- 새로운 named function의 한글 책임 주석 자동 확인: 누락0 (`comment-review.json`). 신규 의존성 없음. 실제 브라우저·unit은 별도 실행 근거이며 self review 두 차례와 같은 의미로 쓰지 않는다.
- 내부 셸/인증 변경의 G01/G14/G17 회귀는 위32개 묶음과 최종 영향9개에서 확인했다. G27에서는 전체 단위/개발/빌드 및 G18~G27 실제 업무 연결을 새로 실행한다.
- 원본과 완전 동일/실제 서비스 완료 판정은 하지 않는다. 아래 대기를 남긴 상태로 이번 허용 범위의 G18 로컬 커밋을 진행한다.
- 실제5173 캡처: `node /tmp/onehandsales-g18-g27/G18/capture.mjs`. 9개 캡처, API/외부/요청실패/console오류0. 중간 실패 로그 `capture.log`(이동 결함의30초 대기), 수정 후 `capture-fix.log`, `capture-final.log`, `capture-ready.log` 보존.
- 네트워크 fixture는 request/response/requestfailed/console을 관찰한다. 차단·navigation mock 없음. E2E 직접 내부 URL 일부는 메모리 세션을 유지하는 실제 history.pushState+popstate로 진입했고, 새 문서 URL/새로고침은 별도로 로그인·초기화 경계를 검사한다.

## 시각 비교와 임시 자료

모든 캡처/로그는 `/tmp/onehandsales-g18-g27/G18/` 임시 보관이다. 저장소에 `_evidence`·RESULTS/evidence를 생성하지 않았다.

- 원본: 위 로컬 PNG13개. MCP 메타데이터1440×900, 로컬2880×1800. 원본 CSS viewport/DPR은 미확인이므로 PNG를1440×900으로 정규화.
- 구현: Chromium, viewport1440×900, DPR1, scroll0. `captures/08-empty.png`, `09-filled.png`, `10-overview.png`, `11-tasks.png`, `12-projects.png`, `13-account-menu.png`. 폭320/390/768×600의 `narrow-*.png`도 확인.
- 비교: `comparisons/08-source.png`~`13-source.png`, `comparisons/08-empty-side-by-side.png`~`13-account-menu-side-by-side.png` 원본/구현 병치와 `*-difference.png` 생성·검토. 1차 구현 캡처는 `captures-first-review/`에 보존.
- 치수/폰트/색상/URL/실제 요청은 `capture-report.json`. 화면 내용과 자산/font 준비 이후 촬영했다.
- 구현 폰트 Gellix/Arial fallback은 기존 FE 자산을 사용한 근사다. 원본 폰트 파일 동일성을 확정하지 않는다. 폼500px/입력300×40/CTA300×46, 내부 sidebar200/header70, task board300px열·40pxgap은 정규화 관찰값에 맞춘 추정 CSS 값이다.

## 남은 차이·자료·환경

- 정확한 폰트/weight/아이콘 SVG·브랜드 avatar·미세 줄폭/radius/shadow, 원본 Help floating button과 최소 화면 일부 부가 표시의 차이. 기본색과 구성은 대조했으나 완전 일치 아님.
- 원본의 실제 초대 URL/만료/철회/재사용/2FA/Settings 본문·Partner 전체 권한·모바일/키보드 동작 미수록. 명시한 목 정책을 Bonsai 실제 정책으로 쓰지 않는다.
- Collaborator 작업/프로젝트는 G18 최소 표시. 생성/편집·동적 집계는 G21~G27 연결 전 대기. 원본 미수록 filter/row menu 옵션은 명확한 안내와 닫기·복귀까지만 제공한다.
- 실제 OS IME·보조기술·Firefox/WebKit·실기기는 미실행. Chromium의 합성 composition/키보드/좁은폭 검증을 실제 OS 검증으로 바꾸지 않는다.
- 실제 인증·이메일·권한 서버/초대토큰 보안/DB·운영/출시 검증은 제외. 후속 서버 설계 메모로만 유지한다.

## 5173 확인 순서

1. `/app/settings/team` → Continue as Alex → Team preview controls → Removing 구성.
2. `Open local invitation for jon@example.test` → 다른 계정 안내 → Sign out and continue.
3. Jon Smith/샘플 비밀번호10자 이상 입력 → Accept Invitation → Design Project 개요.
4. Projects/Tasks만 표시되는지, Tasks→Initial Chat 안내→Escape·포커스 복귀, Projects검색→같은 상세를 확인.
5. 주소를 회사/팀/재무 경로로 바꾸면 제한. 허용되지 않은 프로젝트 ID도 unavailable. 직접 새 문서 탐색은 메모리 초기화로 로그인 요구.
6. Logout→Alex 재로그인→Team에서 jon@example.test가 같은 ID의 Joined이고 jon2는 유지되는지 확인.
7. 다른 시나리오는 Invitation preview controls에서 실패/지연/만료를 명시적으로 선택. 마지막에는 Normal 또는 Reset preview로 복원.

### G19 공통 요소 회귀

전역 New→Client 실제 폼, 고객 Query/store provider, 상세의 Clients 메뉴 선택, 공통 abortable delay 추출을 [G19 결과](G19_RESULT.md)에 기록했다. 현재 셸8+초대5+고객3의 개발/빌드16개씩 통과. 기존 자료/시각/환경 대기는 자동 완료하지 않는다.

### G21 원본 연결·현재 회귀

[G21 결과](G21_RESULT.md): 기존 프로젝트 ID를 유지하며 새 생성 프로젝트를 고객별 목록/전체 보드/팀 초대/초대 수락자 목록에 같은 ID로 연결했다. 영향 대상 개발/빌드30개씩 현재 검증했다. G18의 새 프로젝트 접근 연결은 수행, Tasks는 G25~27 후속 연결. 기존 원본/시각/환경 대기 및 위 과거 기록은 유지한다.

### G25 연결·회귀

[G25 결과](G25_RESULT.md)에서 Tasks sidebar/이전pending경로·대시보드Add task를 실제보드/패널로 연결하고 프로젝트Overview/Tasks/TimeTracking과 제한협업자도 같은taskId를 사용한다. G18 과거최소작업/시간snapshot은 현재공통원본으로 대체됐으며 원본시점차이는 기록했다. 개발/빌드26개씩 현재검증, 금액/설정권한은 확장하지 않았다. G26하위작업/G27활동·자료/시각/환경 대기는 유지한다.

### G27 최종 연결·회귀

[G27 결과](G27_RESULT.md)의 전체 회귀와 단일 연결 시나리오에서 같은 고객/필드/이미지/프로젝트/초대/작업/하위/댓글 ID를 확인했다. G26 활동 높이·스크롤은 G27에서15원본 상태를 재캡처/비교했다. 최초 실패와 당시 수치는 위에 보존한다. 현재 전체 검사143개씩 통과가 미수록 원본/서버 정책·시각 동일성·실제 OS 환경 완료를 뜻하지 않는다.

<a id="g18-r4-recheck"></a>
## R4 재대조·순차 작업 — 2026-11-27 KST

판정: **관찰된 구성·로컬 목 동작 재검토 수행 / 전체 완료 아님**. 아래 현재 결과와 과거 브라우저 수치는 별개다.

### 작업 전 범위와 작업 후 4항목 대조

| 기준 | 이번 범위·결과 |
| --- | --- |
| FRONT_AGENT | 책임/데이터/요청 수명/한글 주석/접근성 재대조. 화면은 입력·표시, hook은 요청, auth/team/project/task store는 같은 workspace·ID 원본을 유지한다. 신규 의존성 없음 |
| 갱신 Goal·R02 | 일반 가입과 초대 전용 가입을 분리하고 Pending→Joined, 계정 일치·불일치·기존 계정, 취소/실패/만료/재사용, 배정 프로젝트·작업 접근을 검증. 미관찰 연결을 필수 경로로 강제하지 않음 |
| FE 구현·영향 | InvitationPage/Form/useInvitation, WorkspaceBoundary, TeamStore/AuthStore, ProjectStore/TaskStore·공통 TaskBoard, AccountMenu와 G14 셸/G15 회사/G16 브랜드/G17 팀을 확인 |
| 원본 Flow·단계·화면 | F002 Accepting an invitation 01–13, `08d7796f-33e4-4742-9a98-04c919916456`. [ANALYSIS](<../../../bonsai_analysis/flows/Accepting an invitation/ANALYSIS.md>) 4·5·8절/R4, 원본 PNG13개 직접 확인, MCP13단계의 ID·순서·URL 신규 조회 |

- [x] 착수 전 범위를 확인하고 구현 후 네 항목을 다시 대조했다.
- [x] 발견한 수락 수명·표시·공통 소비 차이를 수정하고 관련 검증을 반복했다.
- [ ] 원본과 같은 viewport에서의 시각 동일성·실제 브라우저/네트워크·미수록 정책은 확인하지 못했다.

### 원본 대응과 보완

| 단계·R4 관찰 | 대조·변경 | 구분 |
| --- | --- | --- |
| 01–03 / O01 | 로그인 요구/입력/실패, 서로 다른 이메일 문맥을 G11과 대조. 기존 계정은 로그인 후 같은 초대 URL로 복귀 | 처음 초대 URL·이메일 변경 원인·시도 횟수는 미확인 |
| 04–07 / O02 | G10 일반 가입의 Work Email·이름·비밀번호·CAPTCHA·강도와 별도 화면으로 유지 | 일반 가입 성공이나 초대 가입까지의 필수 중간 동작을 추정하지 않음 |
| 08–09 / O03 | 고정 초대 이메일, 이름/비밀번호, initials/X, Accept Invitation, 약관. 한글 조합 중 submit 방어, 같은 URL 새 이력/인증 시나리오 변경에서 입력·이전 요청 정리 | 가상 메일과 G10 비밀번호 규칙·X 토글·실패/만료는 명시한 목 정책 |
| 10 / O04 | 완료1, Unbilled00:01:16/Billed01:00:07, 과거 활동3행, JS/JS/JD 참여자 표시. 시간+ 버튼에 누락된 기존 CSS 연결 | 과거 기록을 초대 수락으로 새로 만들거나 청구 행으로 추정하지 않음 |
| 11–12 / O05 | 동일 저장소의 Done Initial Chat1·Feb06·JD, 배정 프로젝트1·고객·태그·시작일Feb6,2024. 목록의 고정 날짜/빈 태그를 실제 저장 값과 연결. 협업자에게 미관찰 템플릿 추가 버튼 비노출 | 기존 일반 작업공간의 상대 날짜·작업3개·템플릿 버튼은 보존. 협업자 직접 URL 권한은 목 경계 |
| 13 / O05 | Joe Studio, Help Center/Settings/Logout3항목, 소유자 메뉴 별도. 같은 경로 이동 시 목록 안내 모달 정리, 제한 페이지의 main 초점 대상 보완 | 정확한 원본 역할·Settings 범위는 미확인 |

### 원본 상태를 확인하는 로컬 경로

1. `/components`의 Preview controls에서 Alex · Owner, Workspace **Joe Studio**를 선택한다.
2. `/app/settings/team`의 Team preview controls에서 `jon@example.test`의 로컬 초대 링크를 연다.
3. 다른 이메일인 Alex는 “Sign out and continue” 후 이름과 가상 비밀번호를 입력한다. 수락하면 같은 `studio-invitation:invite-jon`이 Joined가 되고 배정 프로젝트로 진입한다.
4. Projects/Tasks/Overview에서 원본의 기록 상태를 확인할 수 있다. 소유자로 돌아가도 같은 팀 ID·작업·과거 기록을 읽는다.

이 표본은 독립 workspace `studio-invitation`에 준비했다. 기존 `studio-a`의 G24/G25 비교용 시간2행·작업3개는 별도 Flow의 상태이므로 덮지 않는다. 과거 활동과 시간 합계는 수락 전부터 ProjectStore에 존재하고 같은 탭의 수락/로그아웃으로 바뀌지 않는다. 원본에 없는 개별 시간·청구 레코드는 만들지 않았고 해당 표본의 Time Tracking 상세는 합계와 미제공 안내만 보여준다. 완료1은 TaskStore의 같은 작업 ID에서 계산한다. 새 가입 작업공간은 계속 빈 작업 목록으로 시작한다.

### 검토·검증

- 최초 DOM4 중1개 실패: 공통 날짜 규칙 때문에 원본의 Feb06이 Yesterday로 표시됨을 발견했다. 협업자의 절대 날짜 표시를 보완하고 재실행했다. 중간 점검에서 프로젝트 시작일의 연도도 원본12 PNG/ANALYSIS와 다시 맞췄다.
- 관련6파일 **51/51** 통과(56.82초): G18 DOM4·초대 store5, team store5, project store6, task store17, G11 로그인 DOM14.
- G14~G18 실제 앱 DOM5파일 **20/20** 통과(44.37초): 셸/회사/브랜드/팀/수락 각4개. 이후 협업자 전역 Tasks 연결·템플릿 버튼 비노출을 추가 확인한 최종 G18 DOM4/4도 통과했다.
- 초대 테스트는 수락 전후 활동 보존·단일 Joined ID·완료 작업/시간 표시·미배정 프로젝트/관리 화면 차단·기존 계정 복귀·같은 경로 이동/명시 취소/만료/시나리오 전환·IME 합성 이벤트·실패 후 입력 보존과 재시도를 포함한다.
- app 타입 `tsc --project tsconfig.app.json --noEmit --incremental false`, 전체 eslint `--no-cache` 후 마지막 수정 대상 lint, Vite `build.write=false` 1,975모듈·3개 메모리 출력 통과. Browserslist 데이터 오래됨 경고만 있으며 의존성은 변경하지 않았다.
- 모든 테스트·빌드 결과는 메모리/표준출력으로 확인했다. 새 evidence/스크린샷/trace/로그/임시 스크립트/결과 문서는 생성하지 않았다.

### 남은 항목과 영향

| 상태 | 이유 | 영향 |
| --- | --- | --- |
| 원본 시각 동일성 대기 | 구현 브라우저를 같은 viewport/DPR로 비교하지 못했고 내부 폰트·일부 아이콘/브랜드 이미지/치수의 확정 명세 부족 | 구성·읽을 수 있는 값 대조를 픽셀 동일성으로 표시하지 않음. 공유 TaskBoard의 간격/크기·입력/상태 스타일도 실제 비교 필요 |
| 실제 브라우저 검증 미실행 | 연결 문서 세션 재조회 결과 없음, 기존 preview 서버 없음. 서버/프로필을 새로 만들지 않음 | jsdom은 native dialog, 실제 키보드/IME/터치/좁은 화면/새 탭/console/network 증거가 아님. 실제 API 요청 수는 미관측(null) |
| 원본 정책 미확인 | 정적 기록은 이메일 전환, 토큰 만료/철회/재사용, 정확한 역할과 Settings/Time Tracking 접근 범위를 증명하지 않음 | 로컬 안전 분기만 구현·검증. 원본의 실제 인증/토큰/권한 정책 완료 아님 |
| 개별 시간/청구·활동의 원본 연결 미확인 | 화면10에는 합계와 과거 문장만 있고 세부 행/원인 동작은 없음 | 임의 시간·청구 레코드를 생성하지 않음. 상세 재현 대기이며 실제 청구/서버 설계는 범위 밖 |

원본 ANALYSIS·PNG, BE/API/DB·ENV·서버·의존성은 수정하지 않았다. G18 로컬 커밋 뒤 지정된 전체 연결 흐름과 네 항목의 최종 누락 검토를 수행한다. G19 이후 신규 Goal은 시작하지 않는다.

<a id="g14-g18-final-review"></a>
## G14–G18 최종 연결·누락 재검토 — 2026-11-27 KST

사용자가 지정한 순서와 Goal별 로컬 커밋을 수행한 뒤 규칙·명세·연결 코드·원본을 다시 대조했다. **현재 환경에서 가능한 구현·보완·관련 검증은 수행했으며, 원본 동일성·실제 브라우저·미수록 정책은 미완으로 유지한다.**

| Goal | 로컬 커밋 | 해당 Goal의 변경 |
| --- | --- | --- |
| G14 | `dc4f14cf` | 사이드바 전환/반응형 초점, 공개·내부404 복구 |
| G15 | `9ffef518` | 회사 저장·주소 초점·로고 읽기 수명·공개 프로필 |
| G16 | `20b97fc9` | 브랜드 저장/미리보기·드롭다운/파일 선택 이력 |
| G17 | `1e0873a8` | 초기 대시보드→팀 초대, 실제 Pending 연결·모달 복귀 |
| G18 | `de438455` | 수락 수명·IME·원본 협업 표본·역할별 목록/접근 |

### 최종 네 항목 대조

| 기준 | 재검토 결과 | 남은 경계 |
| --- | --- | --- |
| FRONT_AGENT | 엔지니어링 체크리스트를 다시 읽고 수정 함수의 한글 주석, UI/hook/store 책임, 요청 취소·중복·ID/작업공간 격리, 초점·입력·정리, API 미연결을 대조 | 실제 화면 폭/네이티브 키보드·모달/보조기술·OS IME는 미실행. Admin/배포/실 API 항목은 범위 밖 |
| 갱신 명세·완료 기준 | 다섯 Goal의 R4 배정34항목(관찰23·남은 분석11)과 공통12기준, 범위/수용/잔여를 각 결과와 대조. PLAN-INDEX와 색인/대응표·R02 소비 기록을 연결 | 관찰23의 구성 대조는 수행했지만 시각 동일성은 대기. 남은 분석11은 완료로 바꾸지 않음 |
| FE 구현·연결 영향 | 공개 인증→셸/복귀, G13 회사→G15 주소·로고→G16 브랜드, 초기 대시보드/사이드바→G17 Pending→G18 Joined→배정 Projects/Tasks→소유자 복귀를 확인. 기존 프로젝트/작업·템플릿 저장소와 다른 workspace 회귀 포함 | 실제 사용자 계정/새 탭 영속성/외부 효과는 로컬 목 검증으로 대체할 수 없음 |
| 분석 Flow·단계·원본 | 9개 Flow·48단계(고유 Screen ID45개)의 MCP ID/순서와 ANALYSIS 단계표·로컬 PNG를 다시 기계 대조. 각 Goal 작업에서 원본 화면을 직접 확인했고 원본 파일 변경 없음 | MCP1440×900, PNG2880×1800은 별개 값. 실제 CSS viewport/DPR·폰트/자산·픽셀 동일성을 확정하지 않음 |

### 최종 검토에서 추가로 발견한 문제와 조치

1. G17 초대/제거 성공 안내가 동일 화면의 새 이력으로 이동해도 남았다. 두 실패를 DOM 테스트에서 재현했다. 성공한 초대의 모달 닫기 이동에만 새 안내를 전달하고 이후 탐색·문맥 변경에서는 지우도록 수정했다. 초대 완료 안내 자체가 사라지지 않는 것도 재검증했다.
2. R02의 이번 G14–G18 소비 검토 연결이 빠져 있어 기존 R02_RESULT에 범위·검증·대기와 최종 결과 링크를 추가했다. R02 전체 완료로 표시하지 않았다.
3. G18 단계11–12의 대응을 O05로 정정했다. 결과 문서의 관찰 항목 연결을 실제 대응표와 맞췄으며 원본 분석 내용은 변경하지 않았다.

### 실행 검증의 정확한 범위

- G18 커밋 직후 **전체41파일256/256**, 217.81초 통과. 이는 마지막 G17 안내 수정 **전** 전체 회귀 결과다.
- 마지막 G17 안내 수정 뒤 **G17/G18 DOM2파일8/8**, 26.91초 통과. 새 이력의 이전 안내 제거와 수락/취소/실패/초대 ID 보존을 확인했다. 전체 suite를 이 수정 뒤 다시 실행한 것으로 쓰지 않는다.
- 전체 회귀 시 app/node 타입 및 전체 eslint 통과. 마지막 수정 후 app 타입과 수정 대상 eslint를 다시 통과했다. node 설정·나머지 코드는 변경하지 않았다.
- 마지막 코드의 Vite 메모리 build: **1,975모듈·출력3개**, 8.19초 통과. `write:false`로 dist/보고서/임시 파일을 생성하지 않았다. Browserslist 오래됨 경고는 비차단이며 lockfile/의존성 갱신 없음.
- 새 연결 문서의 경로·anchor, PLAN-INDEX 파싱·현재 부분 상태, source ID/단계 순서/PNG 존재·크기 및 `git diff --check`를 검사했다. 최종 수정 뒤 규칙·수용 기준·영향·원본을 다시 대조했다.

### 미확인·미실행과 영향

- **시각 동일성 미확인**: 기존 내부 폰트/아이콘·일부 로고/헤더 자산·정밀 간격/색상과 구현 렌더의 실제 비교가 남는다. 각 Goal의 기존 차이 목록을 유지한다. 작은 차이 허용으로 완료 처리하지 않는다.
- **실제 브라우저 검증 미실행**: 연결 문서 세션 재조회 결과가 비어 있고 기존 preview 서버가 없었다. 실제 viewport·native dialog·터치/OS IME·새 탭·콘솔/네트워크를 실행하지 못했다. jsdom 모달/media/이미지 디코딩 대체는 이 검증의 증거가 아니다. 실제 API 요청 수는 `null / not_observed`다.
- **원본 정보 미확인**: 실제 공개 프로필 비활성 결과·브랜드 미수록 선택/적용 범위, 초대 역할/요금/만료/재발송/기존 계정/취소 토큰/Settings 범위와 일반 가입→초대 폼의 사이 동작을 정적 캡처만으로 확정하지 않았다. 목 가정과 원본 사실을 구분했다.
- **G18 표본 상세 미수록**: 원본 시간 합계·과거 활동은 보존하지만 원본에 없는 시간/청구 행을 만들어 연결하지 않는다. 미수록 상세 화면은 안내로 남는다.

발견·재현한 코드 결함은 이번 범위에서 수정·관련 검증했고 위 미확인/환경 대기는 별도다. 원본 분석/PNG·BE/API/DB·ENV·서버·의존성은 변경하지 않았다. 새 evidence/스크린샷/trace/로그/임시 스크립트/결과 문서 없이 기존 결과에 기록했다. G19 이후 신규 작업·push·배포는 수행하지 않았다.

<a id="g14-g18-additional-review"></a>
## 사용자 요청 추가 재검토 — 2026-11-27 KST

검토 시작 커밋은 `1de3ad34`이며 작업 트리는 깨끗했다. 이번 요청은 G14–G18 추가 검토·발견 결함 보완·로컬 커밋과 다음 작업 안내다. G19 구현을 시작하거나 push하지 않았다.

| 대조 기준 | 추가 검토 결과 |
| --- | --- |
| FRONT_AGENT | README/엔지니어링 체크리스트와 기존에 읽은 상태·컴포넌트·접근성·주석·목 경계를 다시 적용했다. 신규 함수·검증에 한글 책임 주석을 작성했고 새 의존성·API/DB 작업 없음 |
| 갱신 Goal·완료 기준 | G14–G18의 현재 부분 상태·R4 배정34항목/공통 기준과 이전 최종 결과를 대조했다. 새로 발견한 주소 조합/취소 결함은 G15에서 보완하고 G13 대시보드 소비와 G16 브랜드 회귀를 검증 |
| 현재 구현·연결 영향 | 사이드바/404, 회사 저장·주소·로고 수명, 브랜드 미리보기, 팀 안내·초대 수락의 취소/이력/ID 연결을 재검토했다. 제품 수정은 공유 AddressEditor 한 파일에 한정 |
| 원본 Flow·단계·화면 | 기존 조회 MCP 대응을 현재 ANALYSIS/PNG와 재검사: 9Flow48단계·고유45화면의 ID/순서/파일/2880×1800 일치. F039 Adding company details 04–06의 주소 확장→Save Address→요약과 전체 Save 구분을 재대조. 새 MCP 조회·스크린샷·전체 PNG 재열람으로 계산하지 않음 |

### 발견한 결함과 수정

- 조합 중 Escape가 주소 편집기를 닫았고, 조합 종료 이벤트 없이 주소를 명시 취소하면 조합 플래그가 남아 재진입 후 저장이 막혔다.
- 주소의 조합 이벤트가 부모 회사 폼까지 전파되어 부모의 저장 방어 상태에도 영향을 줄 수 있었다. 하위 편집기의 조합 상태를 분리하고 닫기에서 초기화했다.
- 조합 중 Escape/Enter는 주소 취소·저장으로 처리하지 않는다. 조합 종료 후 Escape는 주소만 취소하며, 부모 모달을 유지하고 원래 버튼으로 초점을 돌린다.
- 설정 페이지와 초기 대시보드 모달에서 두 경우를 각각 검증해 최초4/4 실패를 재현했다. 수정 후 주소 재입력→하위 Save→회사 Save→다른 화면→설정 재진입으로 저장 원본을 확인한다. 초안이 남아 있는 것만 저장 성공으로 판정하지 않는다.
- 이 키보드 보완은 FRONT_AGENT의 로컬 접근성/상태 수명 처리다. 정적 원본에 없는 네이티브 IME 동작을 Bonsai의 실제 정책으로 확정하지 않는다.

### 검증

- 검토 시작 코드의 전체41파일256/256(238.36초) 통과와 별개로 새 회귀4개에서4/4 실패를 재현했다.
- 수정 후 관련4파일22/22(36.05초) 통과: 주소 새4, 회사 설정4, 온보딩10, 브랜드4.
- 저장 확인을 다른 화면 경유 후 재진입으로 강화한 최종 코드 기준 **전체42파일260/260**, 229.20초 통과. G14 셸·G15 회사·G16 브랜드·G17 팀·G18 수락 및 기존 소비 저장소를 포함한다.
- app/node TypeScript `--noEmit --incremental false`, 전체 ESLint `--no-cache` 통과. 마지막 테스트 문구/경로 보완도 lint 통과.
- Vite 메모리 build `write:false`: **1,975모듈·출력3개**, 10.68초 통과. Browserslist 오래됨 경고만 있으며 패키지/lockfile은 변경하지 않았다.
- 문서 링크/anchor·계획 JSON·현재 부분 상태와 `git diff --check`를 다시 검사했다. 원본 분석/PNG 변경 없음.

### 다음 작업

다음 순차 대상은 [G19 목록·신규 고객·상세](../COMMON/GOAL-SPECS/G19.md)다. 기존 목 구현이 있으므로 R4 재대조와 보완부터 수행한다.

- 원본: Adding a new client `a5f7a722-8a0c-4528-966a-903e7e0873fb` 01–07, Clients `f8191fa7-f2d9-4060-bd47-891b2d627aaa` 01–05, 합계12단계.
- 선행: FRONT_AGENT·G01/G15 공통 상태·[R03 결과](R03_RESULT.md), G19의 R4 관찰7/남은 분석3항목. 기존 미수록 정책과 화면 재현을 구분한다.
- 범위: 고객 생성 폼의 회사명/연락처/이메일/태그, 목록·상세, 고객 탭의 관찰 화면 및 프로젝트 고객 선택의 같은 ID 연결. 성공·오류/재시도·중복·취소·직접 URL/재진입·권한·다른 workspace 회귀를 확인한다.
- 이미 연결된 G21 고객 선택은 영향 확인 대상이다. G19 확인만으로 G20 필드/이미지 또는 G21 프로젝트 생성 전체의 R4 완료를 선언하지 않는다.
- G19 뒤 순서는 G20 고객 필드·이미지 → G21 두 진입점 프로젝트 생성이다. 이번 요청에서는 명세·현재 진입 코드만 읽었으며 다음 Goal을 구현하지 않았다.

### 미실행·미확인

연결 문서 세션과 기존 preview/debug 포트가 없어 실제 브라우저/네트워크/native dialog/OS IME/터치/시각 동일성을 확인하지 못했다. 합성 이벤트의 회귀 통과를 OS IME 검증으로 쓰지 않는다. 원본 폰트·일부 자산·정밀 배치·미수록 정책은 기존 대기로 유지하며 실제 API 요청 수는 null/not_observed다.

원본 분석/PNG·Backend/Admin·ENV·서버·의존성을 변경하지 않았다. 기존 결과 문서와 계획 색인에만 기록하고 evidence/임시 스크립트/스크린샷/trace/보고서를 만들지 않았다.

<a id="b07-g18-20261203"></a>
## B07/G18 묶음 순차 보완 — 2026-12-03

기준 HEAD `ca45d867`, main/착수 clean. G17 독립 커밋 이후 같은 묶음의 G18만 보완했다. [최신 묶음 운영](../../BONSAI_PARITY/EXECUTION_PLAN.md#batch-operation-20261203)에 따라 과거 승인·완료 체크·실패·브라우저 수치는 보존하되 현재 실행으로 재사용하지 않았다.

### 기준·수용 범위·직접 원본

FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST 및 책임·상태·접근성·주석·목/테스트 지침, PARITY 다섯 문서/BP-008, G18 명세·기존 RESULT/R02 소비, invitations/team/auth 실제 저장 및 제한 프로젝트·작업·계정 메뉴 연결을 대조했다. 수용 기준은 같은 초대 ID 수락·기존 계정 재사용·실패/취소·이력/범위 변경 차단·제한 접근·정상 수락 자체의 세션 전환·관련 저장 데이터 보존이다.

- **직접 열람 13단계/13 PNG**: Accepting an invitation 01~13, F002 `08d7796f-33e4-4742-9a98-04c919916456`. 기존 `bonsai_analysis/flows/Accepting an invitation/screens`와 ANALYSIS 단계/Screen ID를 대조했다. 원본이 모두 있어 추가 MCP·보관본 조회·이미지 저장 없음.
- 01~03 로그인 요구/입력/오류, 04~07 일반 가입/형식 오류/입력/CAPTCHA·Strong, 08~09 다른 대상 이메일의 초대 전용 Welcome/회사 설명/이니셜/이름·Password/Accept/Terms, 10 성공 안내와 제한 프로젝트·시간·과거 활동, 11 Done의 Initial Chat, 12 프로젝트 1행, 13 Help Center/Settings/Logout을 관찰했다.
- 서로 다른 이메일의 01~07과 08~09를 한 계정의 연속 성공으로 확정하지 않는다. 일반 가입→초대 전용 화면의 중간 연결, 초대 메일/토큰·실제 역할/Settings 범위·만료/재발송/비밀번호 정책은 미수록이다. 과거 활동·시간을 수락이 생성한 기록으로 만들지 않았다.
- 영향: invitation 페이지/폼/hook, router의 읽기 포트 주입, auth.acceptInvitation 결과의 committedRevision만 추가. G17의 useTeamEntry와 기존 useAuthEntry를 소비하며 양쪽 공통 hook·Dialog·다른 인증 명령은 수정하지 않았다. 회사·브랜드·프로젝트·작업 ID/레코드는 유지했다.

### 발견·수정과 두 차례 검토

| 구분 | 근거·처리 | 코드 위치/확인 |
| --- | --- | --- |
| G18-D01 구현 결함 | 라우터가 /help로 이동한 직후 이전 submit이 계정을 만들고 프로젝트로 강제 이동하는 실패 재현. 실제 이력·auth/team 범위 신호와 현재 대상 revision 검사로 입력/수락/로그아웃/도구/취소 차단 | use-invitation, InvitationPage의 current capture, router 포트 |
| G18-D02 정상 전환 경계 | 기존 무인자 팀 action의 성공 처리를 초대 hook에 분리. 계정 생성 자체의 scope 변경은 허용하되 저장 결과 revision·actor와 원래 방문을 대조 | auth-types/create-auth-store acceptInvitation 결과, hook의 current 성공 검사. 일반 로그인/가입 저장 정책 불변 |
| G18-D03 접근성 결함 | 약한 비밀번호 오류 뒤 초점이 제출 버튼에 남는 실패 재현. 현재 폼 안의 초점만 오류 입력으로 복구하고 외부 초점 보존; noValidate/aria-busy와 기존 목 검증 연결 | InvitationForm, 오류·합성 IME229·재시도 DOM |
| G18-D04 최종 검토 결함 | 같은 URL 새 이력에서 입력 제거 후 body 초점 유실 재현. 제거된 소유 제어만 main으로 복구 | InvitationPage focus capture/effect; 외부 로고 초점 보존 |
| 연결 보완 | 로그인 returnTo에 초대 query/hash를 보존. 별칭에서 ID를 변경하지 않으며 약관 왕복의 기존 history state 보존 | InvitationPage, 별칭/약관/재진입 DOM |
| 기존 기능 유지 | 신규 수락·기존 Blair 계정 수락·같은 Pending ID의 Joined 전환·동명 다른 멤버 보존·제한 프로젝트/Tasks·계정 메뉴·소유 workspace 권한 유지 | invitations unit 및 invitation-entry/team-entry/team-store |

1차 규칙 검토:
- 책임/import: page는 경로와 포트 조립, form은 입력/접근성, hook은 snapshot·요청·수명, auth/team store는 계정/행 검증과 저장. feature가 app router를 import하지 않는다. 새 패키지/다른 앱 변경 N/A.
- 상태 소유: URL=router, 이름/비밀번호/오류/요청=hook, 이니셜 표시=form, 팀/계정=provider store. Query key/파일/object URL/금액 계산 N/A(해당 명령·파일·계산 변경 없음).
- 요청: 제출 clone·request ref 잠금·복합 AbortSignal·동기 현재 방문 검사. 정상 수락 revision을 결과로 반환하여 외부 scope 변경과 구분한다. 기존 계정 digest·권한 검증 유지, 취소한 fail-once 미소비 확인.
- 정리: entry 구독/controller는 기존 hook이 해제, 초대 hook unmount abort 및 방문별 잠금/IME/개인 입력 초기화. 새 예약 타이머/observer 없음. StrictMode에서 재실행 확인.
- 접근성/주석: label/aria 연결·진행 상태·현재 입력의 합성 조합/229·오류와 제거 제어 초점을 검토했다. 신규/변경 함수의 한 줄 한글 책임 주석을 실제 동작/소유권에 대조했다. 네이티브 Tab/IME/폭/확대는 미실행.
- 목/보안: 개인정보/비밀번호를 URL·로그·영속 저장소에 추가하지 않는다. 실제 API/메일/토큰/서버 권한 구현 없음. 코드 확인을 브라우저 네트워크0건으로 주장하지 않는다.

2차 원본·최종 코드·연결 검토: 13단계 구성과 기존 목 계약, 입력·이력·만료·늦은 수락·동일 ID·제한 접근을 재대조했다. D04를 추가 재현·수정하고 재검증했다. 일반 인증 성공의 scope 전환을 일괄 취소하지 않으며 G17의 저장된 팀·회사/브랜드·기존 작업/시간 이력도 보존한다. 아래 근거/실행 부족을 제외한 추가 해결 가능한 대상 결함은 마지막 검토에서 발견하지 않았다.

### 이번 실행·실패 이력

기존 Node/Vitest를 stdin으로 실행했다. `NODE_DISABLE_COMPILE_CACHE=1`, `JITI_CACHE=false`, `JITI_FS_CACHE=false`; startVitest config/cache/coverage/fsModuleCache/optimizer 비활성, threads/maxWorkers1, React plugin/jsdom/기존 setup. 자동 저장 설정을 확인했고 브라우저/build/report/cache를 만들지 않았다.

- 최초 신규2 **2실패**: D01/D03 재현. 초기 보완의 DOM6은 **3통과/3실패**: 자체 수락 scope 변경 때 요청 controller까지 abort하여 정상 완료 이동을 막았다. entry 신호 취소와 명시 controller 취소를 분리한 뒤 **6/6** 통과.
- 다음 3파일 **26통과/1실패**: 실패 사례는 React change 이후 새로 렌더된 유효 상태 제어를 오래된 제어로 잘못 가정했다. 정당한 Normal 재선택을 차단하지 않고 만료 직후 수락 거부/명시 복구 검증으로 수정했다.
- 최종 D04 단건 실패 재현 후 수정. 최종 관련3파일 **20/20**(invitation-entry10, invitations5, team-store5), 58.45초. 직전 G17 team-entry **13/13**과 합친 이번 고유 사례는 **33건**이며 중복 재실행은 합산하지 않았다. 전체 FE 재실행 없음.
- 타입 `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, 변경7파일 `node node_modules/eslint/bin/eslint.js ... --no-cache`, `git diff --check` 확인. 잘못 추정한 파일 경로 읽기/검색과 동일 파일 delete+add patch 1회는 실패했으며 해당 호출의 파일 변경 없음. 최종 경로로 재조회/수정했다.
- Browserslist 오래됨 경고는 기존 환경이며 의존성/lockfile 변경 없음. 실제 네트워크 수 not_observed.

### 잔여·후속 웹 절차·저장 수명

- **G18-V01 시각 차이/BP-008**: 원본 계정 이메일/회사명과 가상 표본, 로고/이니셜/폰트/아이콘/정밀 간격·헤더 및 원본 성공 토스트와 현재 안내 배치 차이는 남는다. 실제 렌더·원본 비교 필요. 작은 차이를 동일 재현으로 처리하지 않는다.
- **G18-E01 실행 부족**: 브라우저·네이티브 Tab/OS IME/스크롤/320·375px/200%·새 탭·사용자 검수 미실행. 후속 브라우저 묶음에서 확인한다. DOM의 matchMedia/dialog 대체를 완료 증거로 쓰지 않는다.
- **G18-U01 원본 부족/R02**: 일반 가입과 초대 가입 사이 이메일 변경/중간 동작, 기존 계정·만료/재발송·역할표·Settings 범위·실제 토큰/비밀번호/청구 정책은 추가 원본 또는 제품 결정 필요. 현재 기능을 미구현으로 재등록하지 않는다.
- **G18-M01 수용한 목 계약**: 초대 링크는 로컬 ID, 새 계정 입력/10~128자 규칙·시나리오·역할 제한은 목. 입력 초안은 방문 변경/이탈 시 폐기. 약관의 일반 뒤로가기는 URL/query/hash/state 이력을 되살리지만 비밀번호를 복원하지 않는다. 로그인 연결은 canonical /app/invitations ID와 query/hash; 인증 성공은 기존 authRevision/actorId state로 새 진입하며 임의 이전 state를 재생하지 않는다. 수락 성공은 허용 프로젝트와 invitationAccepted만 전달한다.
- 웹: 후속 실행 서버의 `/components`에서 Alex owner→workspace `studio-invitation`; `/app/settings/team`의 `/invite/studio-invitation/studio-invitation%3Ainvite-jon` 링크→다른 이메일 안내→Sign out and continue→Jon Smith/`PreviewOnly123!`→Accept. 같은 ID만 Joined, `/app/projects/studio-invitation%3Ateam-project-2`로 이동, Projects/Tasks·Help Center/Settings/Logout 표시. company/team/invoices/perks 직접 URL은 제한, project-1은 unavailable. 원래 과거 활동/작업/시간은 유지된다.
- 추가 웹: Fail once는 입력 유지 후 재시도, Slow 중 취소/새 이력/만료는 수락 없음. 약관→뒤로는 원래 query/hash/state 보존, 새 방문 입력/IME는 초기화. 기존 Blair 초대는 Sign out→Login→Continue as Blair→같은 초대의 Accept as Blair, 기존 actor ID 유지. 실제 브라우저 조건은 아직 대기이고 port는 서버 미실행으로 확정하지 않았다.
- 저장 수명: 요청·입력·오류·이니셜은 방문/범위/시나리오 수명. 저장된 계정 digest·workspace 멤버십·Joined 행은 현재 provider 메모리이며 logout/동일 계정 재로그인 유지, Reset/provider 재생성/새 문서 초기화. 일반 이탈은 완료 저장을 지우지 않는다. 실제 계정/메일/초대 토큰/서버 영속 저장 없음.
- 다음은 G17~G18 묶음 연결 최종 검토 후 **B08 [G19~G20]**. B07/BP-008 전체 완료가 아니며 기존 B01~B06/G14/G10~G13와 파일/Office·시각·근거 잔여를 보존한다.

<a id="b07-g17-g18-batch-20261203"></a>
### G17~G18 묶음 종료 연결 검토 — 2026-12-03

G17 `ca45d867`, G18 `22c62f9e`를 각각 독립 커밋했다. 커밋 후 실제 TeamStore invite/remove/accept, AuthStore 계정 개설, 제한 프로젝트/작업 경계와 공유 entry 포트 소비를 재검토했다. 같은 workspace·초대 ID가 Pending→Joined로 연결되고 이름이 같은 다른 멤버는 보존된다. 팀 scenario/context와 정상 저장 version을 구분하며 정상 수락의 자체 scope 변경은 성공 revision으로 확인한다. G17 DOM13/13과 최종 G18/두 저장소20/20은 직전 수행한 현재 검증이며 새 변경/실패가 없어 전체 테스트를 반복하지 않았다. 추가 코드 결함은 발견하지 않았다. UI/브라우저·원본 권한/토큰/메일 정책·실제 네트워크 및 사용자 직접 검수는 계속 대기다. 다음 승인 묶음은 B08 [G19~G20]이며 공통 준비 후 G19부터 독립 보완/검토/커밋한다.

<a id="g18-followup-20261204"></a>
## G18 추가 검토 — 2026-12-04

G18 착수 HEAD `30d8fee2`, main/clean. 묶음 최초 기준은 `eef815b1`이다. G17 문서 인코딩 교정 `c3cf669c`를 별도로 남겼으며 G18 코드와 합치지 않았다. 승인 범위는 [G17~G18 한 묶음](../../BONSAI_PARITY/EXECUTION_PLAN.md#g17-g18-review-20261204)이다. 현재 Goal 번호와 과거 실행·실패·미확인 기록을 보존한다.

### 범위·직접 원본·관찰 경계

- 기존 초대 ID 수락 → 계정 연결 → 허용 프로젝트/작업 → 취소·재진입·기존 계정 재로그인을 현재 코드로 검토했다. 제한 접근의 탭 이동까지 직접 소비 범위이며 프로젝트 일반 관리/G22~G24 본문 재작업은 제외했다.
- **Accepting an invitation 01~13, 총13단계/13 PNG 직접 열람.** 기존 `bonsai_analysis/flows/Accepting an invitation/screens`와 ANALYSIS의 단계·UI·관찰/미확인을 대조했다. 새 MCP/공식 문서/보관본 조회·화면 저장은 수행하지 않았다.
- 01~03 로그인 요구·서로 다른 입력 이메일·오류, 04~07 일반 가입 Work Email/Full Name/Password·형식 오류·Strong/CAPTCHA, 08~09 Joe Studio 초대 전용 화면·고정 `jsmith.mobbin2@gmail.com`·JS 아바타/X·이름/비밀번호·Accept/Terms를 관찰했다.
- 10 제한 메뉴와 프로젝트·성공 안내·시간 00:01:16/01:00:07·활동, 11 Done의 Initial Chat, 12 프로젝트1행/검색/Filters, 13 Help Center/Settings/Logout을 확인했다. 01~07과08~09는 이메일이 달라 한 계정의 연속 성공으로 확정하지 않는다. 초대가 기존 작업·시간·활동을 생성했다는 뜻도 아니다.
- 메일·토큰·만료/재발급·실제 역할표/Settings 범위·전체 비밀번호 정책은 원본 미수록이다. 탭의 URL/state 보존과 현재 권한·계정·실패/취소 정책은 기존 FE 목 계약 및 접근성 처리다.

### 발견·수정·검증 및 실패 이력

- **G18-D05 구현 결함**: 협업자 프로젝트의 `selectTab`이 `setSearchParams`만 호출해 무관한 hash와 출발 state를 폐기했다. 수락 → `?keep=audit#origin`/중첩 source → Tasks 재현에서 실제 hash가 빈 문자열이 되어 신규 DOM1건이 실패했다.
- `features/invitations/components/collaboration-project.tsx:10`에서 현재 pathname/검색/앵커/state를 보존하고 tab만 변경한다. 경로의 객체 ID·인코딩은 다시 만들지 않는다. 최종 검토에서는 기존 일회성 수락 안내 `invitationAccepted`만 다음 탭 state에서 소비하도록 구분했다. 일반 뒤로가기는 원래 이력, 앞으로가기는 해당 탭의 보존된 출발 문맥으로 이동한다.
- 영향은 초대 협업자의 기존 프로젝트 상세 탭과 연결 DOM 테스트2파일이다. 팀 저장소·인증·회사·일반 프로젝트 화면·공통 Dialog/RouteFrame·권한 정책은 수정하지 않았다.
- 변경 전 현재 실행 **15/15**: invitation-entry10 + invitations store5, 52.91초. 과거 결과를 재사용하지 않았다.
- 신규 G18 followup 단독 **1실패**: expected `#origin`, received 빈 hash. 수정 뒤 관련 두 파일 **16/16**(DOM11 + store5), 57.32초.
- 일회성 안내 소비를 최종 조정한 뒤 영향 대상 followup **1/1** 재검증, 10.97초. 나머지10 DOM은 이 단독 실행에서 제외했으며 다시 실행했다고 기록하지 않는다. 현재 G18 고유 검증은16건이고 반복 실행을 합산하지 않는다.
- 타입 `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, lint `node node_modules/eslint/bin/eslint.js src/features/invitations/components/collaboration-project.tsx src/app/router/invitation-entry.test.tsx --no-cache` 통과. 문서 추가 후 `git diff --check`의 파일 끝 빈 줄 경고를 교정하고 다시 확인했다.
- stdin Node `--input-type=module`의 `startVitest`에 두 테스트 경로를 전달했다. config/configFile/cache/coverage/fsModuleCache/optimizer 비활성, React plugin/jsdom/기존 setup, threads/maxWorkers1, `NODE_DISABLE_COMPILE_CACHE=1`, `JITI_CACHE=false`, `JITI_FS_CACHE=false`. 마지막 단독 실행은 `testNamePattern:'G18 followup'`. 자동 저장 설정을 확인하고 stdout만 사용했다.
- Browserslist 구버전 경고는 의존성 변경 없이 보존했다. 조사 중 잘못 추정한 auth store 경로 읽기 및 UTF-8을 지정하지 않은 문서 출력은 실패/깨짐이 있어 실제 `data/create-auth-store.ts`와 UTF-8 읽기로 다시 확인했다. 해당 읽기는 파일을 변경하지 않았다. 별도 보고서/임시 스크립트/cache/build/브라우저 실행 없음.

### 두 차례 검토와 FRONT_AGENT 근거

| 규칙 | 코드 위치·검증 근거 |
| --- | --- |
| 책임/import | InvitationPage는 URL/포트 조립, InvitationForm은 입력·표시, use-invitation은 수명/snapshot, auth/team store는 계정/초대 저장이다. CollaborationProject는 주입된 허용 프로젝트의 탐색만 담당한다. 새 의존성·타 앱 import 없음 |
| 상태 소유 | tab/query/hash/state는 router, 폼/오류/요청은 use-invitation, 계정/팀은 provider store다. 수정은 navigate의 URL/state 전달뿐이며 별도 중복 저장소나 업무 상태를 만들지 않는다 |
| scope/제출/중복 | use-invitation:18~49의 실제 entry 및 대상 revision, 복합 AbortSignal, request ref, 제출 clone과 성공 committedRevision/actor 대조를 검토했다. DOM의 이동/만료 직후 차단, store의 중복 수락1건·취소/scope/Reset·같은 ID/기존 계정 재로그인 검증 통과 |
| 실패/취소/정리 | 실패 입력 보존·fail-once 재시도·취소 시 실패 미소비·새 이력/시나리오 abort·IME 초기화를 재확인했다. 정상 수락 자체의 scope 전환을 외부 변경과 구분한다. 새 타이머/listener/observer는 추가하지 않았다 |
| 접근성/초점 | InvitationForm label/aria-busy/aria-invalid/오류 연결과 합성 IME229, 첫 오류 및 외부 초점, 제거된 입력의 main 복귀를 DOM으로 확인했다. 탭 aria-current와 실제 경로/뒤로/앞으로를 재검증했다. 실제 Tab/OS IME/스크롤/반응형은 대기 |
| 주석/보안/목 | 변경 selectTab과 신규 테스트의 한 줄 한글 책임 주석을 동작에 대조했다. 입력·비밀번호를 URL/로그로 추가하지 않았다. 실제 API/메일/토큰/서버 권한 및 계정 생성으로 주장하지 않는다 |
| 검증 선정/N/A | 변경된 협업자 탭이 실제로 포함된 invitation-entry와 기존 계정/팀 연동 invitations store를 선택했다. G17 action 변경은 앞선 team-entry/team-store20건으로 검증했다. 신규 Query cache·파일/object URL·금액 계산·Admin은 N/A. build/브라우저는 산출물·실행 제한으로 미실행 |

2차 원본·명세·연결 검토에서 원본13단계와 기존 목 수락/제한 경계, 정상 계정 전환, Pending→Joined 동일 ID, 동명 다른 멤버 및 기존 프로젝트/작업/시간 보존을 확인했다. D05의 URL/state 수정 후 일회성 안내를 무조건 전달하지 않도록 재조정하고 영향 테스트를 다시 실행했다. 기존 로그인/약관 복귀와 회사/재무 직접 URL 차단을 보존한다. 마지막 검토에서 이 범위의 추가 해결 가능한 결함은 발견하지 않았다. 아래 잔여를 전체 완료로 바꾸지 않는다.

### 잔여·후속 웹 확인·저장 수명

- **G18-V01/BP-008**: 원본과 목 이메일/회사 표본 차이, 로고·폰트·아이콘·행/패널 간격·성공 안내 위치 차이가 남는다. 현재 실제 렌더와 원본 시각 비교를 하지 않았으므로 같은 재현으로 판정하지 않는다.
- **G18-E01**: 실제 브라우저, Tab/네이티브 모달/OS IME/스크롤·가림·320/375px·확대200%·네트워크·사용자 직접 검수는 후속 단계다. DOM의 대체 dialog/matchMedia를 실제 검증으로 간주하지 않는다.
- **G18-U01/R02**: 일반 가입과 초대 전용 가입 사이 중간 동작, 메일 변화, 실제 역할표·Settings·만료/재발급/메일/토큰/과금 정책은 추가 원본 또는 제품 결정이 필요하다. 현재 기능을 미구현으로 재등록하지 않는다.
- **G18-M01**: 공개 로컬 초대 ID·목 강도/실패/지연·권한·이력 수명은 수용한 목 계약이다. 원본 정책 확정이 아니며 실제 가입/초대 발송/서버 저장은 없다.
- 후속 서버에서 `/components` → Alex owner / `studio-invitation` → `/app/settings/team` → `/invite/studio-invitation/studio-invitation%3Ainvite-jon` → Sign out and continue → Jon Smith / `PreviewOnly123!` → Accept. 동일 Pending ID만 Joined, `/app/projects/studio-invitation%3Ateam-project-2` 진입과 제한 메뉴를 확인한다.
- 해당 프로젝트에 `?keep=audit#origin`을 붙인 뒤 Tasks/Time Tracking/뒤로/앞으로에서 무관한 query/hash 보존, 일회성 성공 안내 소비를 확인한다. 중첩 state는 위 DOM 표본으로 검증했으며 URL 직접 입력만으로 생성되지 않는다. 재무/회사/팀 및 미배정 project-1 직접 URL은 기존 제한을 유지해야 한다.
- Fail once는 입력 유지→재시도, Slow는 취소/새 이력/만료 후 저장 없음, 기존 Blair 초대는 로그인 후 같은 actor ID로 수락한다. 원본 작업·시간·활동은 수락 전후 그대로여야 한다. 이번 서버는 실행하지 않아 포트를 확정하지 않았다.
- 입력/비밀번호/오류/아바타/진행 요청은 방문·대상·actor/workspace/시나리오 수명이다. 일반 이력 복귀도 비밀번호를 복원하지 않는다. 성공한 계정 digest·membership·Joined 팀 행은 provider 메모리이며 로그아웃/같은 계정 재로그인에 유지한다. Reset/provider 재생성/새 문서는 초기화한다. 이력 source는 해당 history entry의 state이며 업무 DB나 영속 인계 저장소가 아니다.
- 코드/자동 검증 반영과 실제 브라우저/원본 시각 동일성/사용자 검수는 각각 구분한다. 다음 후보는 **G19~G20 추가 검토**지만 이번 묶음 종료 후 사용자 요청을 기다리며 G22도 재개하지 않는다.

<a id="g17-g18-final-review-20261204"></a>
### G17~G18 묶음 종료 검토 — 2026-12-04

- G17 코드 `30d8fee2`, G17 기록 인코딩 교정 `c3cf669c`, G18 코드/결과 `9aa6053d`를 각각 로컬 커밋했다. 최초 기준 `eef815b1` 이후 변경은 이 묶음의6개 소스/테스트와 해당 기존 문서뿐이다. 기존 원본·제공 파일·세션 백업·회사/업무 저장소를 변경하지 않았다.
- 최종 연결: G17 invite/remove는 현재 owner/workspace와 동일 ID/email/revision을 검사하고, G18은 같은 Pending을 Joined로 바꾸며 계정 membership을 연결한다. 정상 수락 자체의 세션 변경과 외부 scope 변경을 구분한다. 닫힌 G17 모달의 명령 차단은 G18 정상 수락에 적용되지 않는다. 초대 협업자의 탭은 출발 문맥을 보존하고 일회성 수락 안내만 소비한다.
- 최종 코드·사용처·실행 결과를 다시 대조했다. G17 20건 + G18 16건 = **현재 고유36건**이며 G18 최종 안내 조정 후 대상1건을 재확인했다. 타입·변경 lint·diff check 및 현재 문서의 검토 anchor20개를 확인했다. 새 실패/코드 변경이 없어 전체 FE 테스트를 반복하지 않았다. 대상 범위에서 추가 해결 가능한 결함은 발견하지 않았다.
- FRONT_AGENT 책임/import·상태 소유·snapshot·취소/격리·effect 정리·한글 책임 주석·목 경계와 해당/N/A 근거는 두 Goal의 이번 표에 기록했다. 원본은 Inviting a member5 + Removing a user4 + Accepting an invitation13 = **22단계**를 직접 열람했다.
- 후속 웹 순서와 표본·기대 결과·저장 수명은 [G17 기록](G17_RESULT.md#g17-followup-20261204) 및 위 G18 기록을 사용한다. 브라우저·정밀 시각·원본 부족·사용자 직접 검수는 대기다. B07/BP-008/R02 전체 완료가 아니다. 실제 메일/인증/API/서버 저장·push/배포 없음.
- **이번 G17~G18 묶음에서 종료한다.** 다음 후보는 기존 보완된 G19~G20의 추가 검토이며 사용자 다음 요청 전 시작하지 않는다. G21/G22 작업도 재개하지 않는다. 사용자 직접 검수는 누락·미비 작업과 후속 브라우저 검증 이후 전체 흐름에서 별도로 진행한다.


### B01 실제 재개 권한 직접 연결 — 2026-12-07

[G84 B01 native 기록](../COMMON/GOAL-SPECS/G84.md#g84-b01-native-20261207)에 일반 Blair owner-only 생성 거부와 기존 invite-jon 목 수락의 제한 접근을 연결한다. 실제 허용 ID studio-invitation:team-project-2 상세와 project1/관리/장부 거부, owner 진행 중 actor/workspace 변경을 구분했다. 새 초대 발송·정책·seed 변경은 없으며 G18 전수 권한/실인증 검증으로 확대하지 않는다.
