# G22 — 보드·표 전환 결과

2026-12-04 추가 검토(기준 `3742ba54`): 같은 틱의 행 메뉴 열기/닫기가 마지막 의도를 잃는 결함을 재현·수정했다. 현재 목록11건을 통과했고 검색·필터·URL·저장 순서 계약은 유지했다. [실패 이력·수정·묶음64건·규칙/초점·후속 검증](G24_RESULT.md#g21-g24-extra-review-20261204). 브라우저·시각·사용자 검수는 대기다.

2026-12-04 묶음 종료: G21 `b86a42c6`·G22 `01eb9a39`·G23 `2f0c82d5`·G24 `13a2b64e`. [개별 커밋 후 연결 재검토](G24_RESULT.md#g21-g24-final-review-20261204)의 고객→프로젝트→필터/단계/태그/설정→고객·역할/workspace 왕복 4건을 통과했다. 추가 코드 결함은 발견하지 않았으며 검사 보강/기록만 추가한다. 브라우저·시각·사용자 직접 검수·기존 근거 잔여는 대기다. 보고 후 정지하며 G71은 다음 요청 전 시작하지 않는다.

2026-12-04 G23 직접 영향: [단계/태그 편집 수명 보완](G23_RESULT.md#g23-batch-20261204)에서 보드/표 key에 실행 scope를 포함해 시나리오 교체 시 열린 이동/태그 창을 정리했다. G22 directory10건 재통과(공유 회귀17건 실행에 포함). 검색·URL·저장 순서 정책은 유지하며 브라우저/시각 대기는 보존한다.

<a id="g22-batch-20261204"></a>
## B08 G21~G24 중 G22 현재 보완 — 2026-12-04

기준 HEAD `b86a42c69f703d169db6f73fd31cbd2b1e54b790`, main/clean. 묶음 착수 기준은 `f7e35c74`다. 과거 “미커밋 5파일/3건 통과” 상태는 현재 Git에 없었고, 당시 변경을 복원하지 않았다. 현재 코드를 대조하여 아래 결함을 새로 재현·보완했다. **코드/자동 검증·자체 검토 수행, 브라우저·시각 동일성·사용자 검수 대기**이며 G22/B08/BP-009 전체 완료가 아니다.

### 발견·보완·수용 기준

- 구현 결함 D01: 실제 이동 직후 이전 검색·필터 Apply가 새 URL을 덮었다. `use-project-directory`가 실제 라우터 key와 runtime revision/store contextRevision을 확인한다. 자체 검색 URL 변경은 직전 조건에 합치고 외부 이동은 수명을 폐기한다.
- D02: 연속 조합 종료→일반 입력→보기 변경이 마지막 검색을 잃었다. 기존 **일반 입력 즉시 replace, 조합 종료 확정** 정책을 유지하며 자체 변경의 cursor를 공유한다. debounce·검색 API를 추가하지 않았다. 검색 초기화 표시·즉시 이력 복귀·연속 뷰/정렬도 같은 조건으로 처리한다.
- D03: 닫은 필터의 Apply와 메뉴의 이전 버튼이 실행될 수 있었다. 필터 closed ref, 메뉴 열림 번호/entry 검사로 닫기·재열기·scope 변경 직후 이전 조작을 거부한다. 메뉴가 가진 초점만 복귀시키며 외부 초점은 보존한다.
- 시나리오 변경 후 기존 필터·메뉴가 남는 경계도 정리했다. 저장소/프로젝트 순서/금액/고객·작업·시간·문서 데이터는 변경하지 않았다. 완료·보관·삭제는 기존 미수록 안내다.

### 이번 직접 열람 원본

로컬 PNG를 메모리로 직접 열람했다. Projects 01~04: `sc_a333622d5e8c45e0b19ff4c249dc0aca`, `sc_da6135eadeff44e49c083b563487ddf5`, `sc_6b648373d5194687be9bd43d9852a4ed`, `sc_b9f4747781a74fe98ded34416d1287f3`. Switching to list view 01~03: `sc_3ade80505ba3458cb239c839815b3750`, `sc_4ff59456df244ec089728cd491719a8e`, `sc_e4e08776c0b942a18b26dc14fd258318`.
7단계이며 Projects02는 G21 생성01과 중복, list01은 G23 태그09/G24 상세01과 중복이다. 새 원본·스크린샷 파일을 만들지 않았다. 원본 분석/기존 R20 결과와 대조했고 충분한 로컬 원본이 있어 MCP 추가 조회는 하지 않았다.

관찰: 검색/Filters·5개 보드 열·빈 열/건수·가로 영역, 표 Title/Client/Tags/Start Date/Due/Paid와 4개 행 메뉴. Due/Paid는 $0.00 금액이다. Projects01 대시보드는 진입 맥락만 소비했다. 검색 대상·즉시 반영·교집합·정렬·URL·접힘 수명·실행 없는 lifecycle 안내는 기존 목 정책이다. 과거 보관본 기록을 이번 새 조회로 쓰지 않았다. 실제 검색 알고리즘/권한/영속 저장·원본 메뉴 실행 결과는 미확인이다.

### 자동 검증과 실패 이력

캐시 없는 메모리 Vitest 실행은 [G21 현재 명령](G21_RESULT.md#g21-batch-20261204)의 startVitest 구성을 사용했다. 대상: `project-directory-entry.test.tsx`, `project-view.test.ts`, `project-review-entry.test.tsx`.
- 새 재현 3건 최초 모두 실패(10.39s): 새 URL 덮기/닫힌 필터 적용/마지막 검색 소실. 수정 후 기존 포함 8/8(14.70s).
- 추가 검사 14건 중 1실패(25.50s): change 이벤트가 동기 렌더를 일으켜 새 handler를 검사했다. 기존 React handler를 저장해 오래된 이벤트를 직접 검증하도록 수정했다. 재실행 1실패/13통과(26.10s)는 browser-history POP 완료 전 입력한 검사 문제였으며 실제 복귀를 기다리도록 수정했다.
- 3파일 14/14(27.53s). 최종 범위/연속 뷰 보완 후 directory **10/10(20.09s)**. 현재 고유 자동 검사 **15건**이며 15건 단일 실행으로 표현하지 않는다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 통과.
- 변경 5개 src 파일에 `node node_modules/eslint/bin/eslint.js <변경 파일> --no-cache` 통과. 중간 epoch dependency 경고는 cursor epoch로 수명을 명시한 후 해소. `git diff --check` 통과.
- 메모리 startVitest config:false/cache:false/fsModuleCache:false/optimizer disabled/coverage disabled, tsc noEmit/incremental false, ESLint no-cache를 실행 전에 확인했다. 브라우저/build/파일 보고서 미실행. Browserslist의 기존 데이터 경고는 업데이트하지 않았다. 읽기 경로 오타 2건과 중복 파일 patch 거절 1건은 파일 변경 없이 경로/patch를 바로잡았다.

### 두 차례 검토·규칙별 근거

| 체크리스트 | 코드/검증 근거 |
| --- | --- |
| 범위·출처 | 위 7단계/ANALYSIS/R20·G22 명세 대조. 시각 관찰과 목 검색/이력 정책 분리 |
| 구조·import | Directory는 표시, useProjectDirectory는 URL/입력 수명, Filters/Menu는 로컬 UI. feature에서 앱 router 구현 직접 import 없음 |
| 상태/격리 | cursor는 미반영 입력/자체 URL 병합용, URL은 확정 조건. store 원본·Query key/AbortSignal은 기존 actor/workspace/revision/version 계약 유지. StrictMode/실제 이동/시나리오 변경 검사 |
| 중복·취소·늦은 처리 | 필터 closed, 메뉴 generation/entry, 외부 이동 invalidation. 정적 검색·메뉴에 저장 요청 추가 없음. 신규 저장 snapshot·실패 정책 N/A(저장 변경 없음) |
| 정리·접근성 | 라우터/포인터/scroll/resize 구독 해제, 입력 label·table header·aria-current/sort·메뉴 Escape/방향키 유지. 외부 초점 보존 DOM 검사. 네이티브 modal·Tab·IME·스크롤은 대기 |
| 주석·타입·목 경계 | 변경 hook/component/책임 함수에 한 줄 한글 기능 주석, 타입/변경 lint 통과. 실제 API/외부 서비스 추가 없음. Admin/서버 권한·새 의존성 N/A |
| 연결 재검토 | 동일 ID 보드/표·목록/상세 왕복·생성 안내/보드 위치·이름/태그 연결 검사. 원본·명세·최종 diff 재검토 후 추가 해결 대상 발견 없음 |

### 수명·후속 검증

검색 확정 조건은 history URL, 조합/검색 초안은 현재 목록 방문 메모리다. 자체 입력 replace 중 유지하고 외부 새 이력·scope/scenario 변경·이탈은 폐기한다. 필터는 Apply 전까지 로컬, Cancel/이동/범위 변경은 폐기한다. 행 메뉴/안내는 로컬 방문 수명이다. Query는 actor/workspace/revision/version별이고 마지막 소비자 이탈 시 gcTime0; 다른 활성 소비자가 있는 조회를 목록 이탈만으로 전역 취소하지 않는다. 보드 위치는 기존 문서 메모리에서 actor/workspace/revision/검색/필터별 최대100개로 저장하고 새 문서에는 남지 않는다. 정상 프로젝트 데이터는 UI 변경과 독립적이다.

브라우저 후속: owner/member로 `/app/projects?keep=1#board` → 조합 검색/연속 입력 → Filters Apply/Cancel → Board/List/정렬 → 메뉴 Escape/외부 클릭 → 상세/뒤로가기. 마지막 조건·query/hash/state·같은 ID·금액·초점이 유지되어야 한다. scenario slow/read-error/empty/denied, Reset/workspace 변경도 확인한다. 제한 초대는 기존 허용 프로젝트 경계를 확인한다.
실제 드래그/가로스크롤·sticky·320/375px·200%·OS IME·Tab·네이티브 모달·색/폰트/간격 차이는 실행하지 않았다. 기존 R4-F105-A01/F109-A01·B00 시각 잔여를 보존하며 후속 브라우저와 추가 원본이 필요하다. 정적 외부 호출 미추가는 네트워크0건 관찰이 아니다.


최신 연결 검증: [G27](G27_RESULT.md)에서 단위87·전체 개발/빌드143개씩과 G18~G27 단일 사용자 흐름을 확인했다. 프로젝트/작업/하위/댓글 연결 대기는 이 범위에서 해소했다. 아래는 해당 Goal 당시 실행 기록이며 원본·시각·환경 대기는 유지한다.

상태: 관찰 범위 목 구현·두 차례 검토·현재 검증. 원본/시각/환경 대기 유지. 요청일2026-11-21 KST, 실행21~22일. 시작 HEAD `0d48ca26` G21, 기존 변경 없음. 기존5173 보존. API/Backend/DB 없음.

## R20·원본·범위

[선행 G21](G21_RESULT.md)의 동일 프로젝트/고객/초대 원본을 사용한다. R20 보완을 먼저 [R20 결과](R20_RESULT.md)의 G22절에 기록했다. G18~21 원본/환경 대기는 이번에 자동 완료하지 않는다.

App bonsai-web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`. 카탈로그 Latest/2146은 G18 앱 조회 기록 재사용. 이번 신규 MCP2flow7screen,두 ANALYSIS4/5/8절과7PNG 직접 확인. 개별 촬영일/서비스빌드/원본CSS viewport/DPR 미확인. `/tmp/onehandsales-g18-g27/G22/mcp-sources.json`에 신규 응답.

| Flow | 단계/Screen |
| --- | --- |
| Projects `d1b4cb1f-9280-49ad-b60d-b10fc8bf713d` |01 sc_a333622d5e8c45e0b19ff4c249dc0aca;02 sc_da6135eadeff44e49c083b563487ddf5;03 sc_6b648373d5194687be9bd43d9852a4ed;04 sc_b9f4747781a74fe98ded34416d1287f3 |
| Switching to list view `c9dfa93e-36ea-436f-bdef-bc876f4897c5` |01 sc_3ade80505ba3458cb239c839815b3750;02 sc_4ff59456df244ec089728cd491719a8e;03 sc_e4e08776c0b942a18b26dc14fd258318 |

관찰: 보드5개 단계/빈열/개수/가로이동, 열+·말줄임. 표 Title/Client/Tags/Start Date/Due/Paid, Title/Start Date정렬아이콘, Due/Paid는$0.00,날짜가 아님. Sample태그·초록/회색 점. 행 메뉴 View Project/Mark Completed/Archive Project/Delete Project. 메뉴 실행결과·필터폼·열설정·정렬수명은 미수록. Dashboard01은 진입 문맥 확인이며 G72 전체를 재구현하지 않았다.

## 구현/목 정책·수명

- `/app/projects?view=board|list`에 ProjectDirectory/ProjectTable/ProjectFilters/ProjectActionMenu와 조회 모델/스크롤 hook 분리. 같은 ProjectStore/Project.id·clientId·tagIds를 보드/표/상세/고객/G17선택에서 사용한다. 기존 G17 seed3개를 보존하므로 원본목록2개와 다르다.
- Project.startDate는 ISO일/없음, money는 USD dueMinor/paidMinor. seed표시0, 실제청구계산 아님. UTC날짜표시로 시차일이동 방지. 신규프로젝트 날짜 없음은 별도표시하며 G24 설정에서 이어간다.
- 프로젝트 Sample태그 ID는 고객태그/샘플자동결제와 별개. 기존Consulting만seed연결, 신규는빈태그. 편집은G23소유.
- 검색:제목/고객/태그 문자열. 단계/고객필터:초안→Apply,Cancel/Escape폐기. 원본폼미수록이므로 명시한목가정. 필터후건수와같은ID집합,0열도유지. 무결과/빈목록구별.
- URL q/view/stage/client/sort/dir. 검색replace,뷰/정렬/필터push. 직접URL·뒤로/앞으로·상세복귀동일조건. 기본Title오름,시작일오름/내림,동률ID안정정렬/날짜없음항상마지막. 원본정렬정책이라고쓰지않는다.
- 보드가로위치는actor/workspace/revision+검색/필터별탭메모리,최대100항목. 뷰전환/상세복귀유지,세션/revision변경분리. 생성직후카드노출은해당이력한번만,사용자스크롤을재조회로덮지않는다. 새로고침은메모리/인증초기화,URL조건만보존. 개인/공유저장뷰·열너비영속미구현.
- 행View Project는실제상세로이동. 완료/보관/삭제·열관리실행은미수록이라변경하지않는미제공안내/복귀. 실제lifecycle완료로표시하지않고R05/G24추가소비·확장에인계. 보드열+는기존G21생성으로연결.
- 초대협업자는G18배정목록·업무제한유지. 이번표에서고객/재무접근을확장하지않았다. 실제API/삭제/결제/외부연동없음.

## 검토·수정

1차: 모델/저장원본·query상태·날짜/금액·동명ID·필터초안·navigation검토. 생성카드노출이기존저장스크롤에가려질가능성을코드검토에서발견→생성이력별한번노출+나머지복원분리. 필터select중첩label의accessible name에options가포함→명시aria-label. 좁은화면행메뉴가2px화면밖→실제메뉴측정으로화면안배치. 메뉴는portal로가로스크롤표에잘리지않게표시.

시각: 원본6대상상태와구현비교,제목/도구세로위치·표헤더간격·태그너비·메뉴폭/패딩을보정했다. 원본모바일없음,320폭은목접근성검증.

2차: 필터Apply후검사가navigation완료전ID를즉시읽는문제발견(실패스냅샷은정상2행)→실제DOM결과를poll하는검사로정정. 기능navigation은mock하지않았다. 필터/복귀·메뉴외부클릭/Escape/포커스·실제경계·조회실패재시도·G21생성과초대연결재검증. 원본미수록정책/시각/환경과재현결함을구분한다.

## 현재 실행 결과

FE/user-web,Node24.18.0/pnpm8.14.1. `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`, `corepack pnpm typecheck`, `lint`, `test`, `build`. 타입/lint/build통과,unit18파일69/69(추가2개:같은ID필터/안정정렬/날짜없음/불변성,URL허용값/통화/UTC일). 기존chunk크기경고유지.

브라우저: `PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g18-g27/G22/<run>.json corepack pnpm exec playwright test tests/e2e/project-views.spec.ts tests/e2e/project-creation.spec.ts --workers=2 --reporter=list,json --output=/tmp/onehandsales-g18-g27/G22/<run>`; 빌드는`-c playwright.preview.config.ts`. 개발5175/빌드4175,캡처5173. 모든최초/재실행로그보존.

- 최초개발3/7. G21두초기진입검사가30초설정대비약952~953초경과timeout을기록:환경지연정황이나원인을확정하지않음. 나머지필터accessible name대기1,메뉴2px경계1은수정. 최초실패를통과로바꾸지않는다.
- 두번째개발6/7,첫빌드6/7:Apply후즉시ID검사의대기누락1. 최종개발7/7·빌드7/7은별도재실행이다.
- 원본6상태+좁은화면3개=9캡처,이미지준비/font/networkidle후촬영. 클릭/키보드/뒤로앞으로/refresh/직접URL/필터Cancel·Apply/실패재시도/긴한국어/합성IME 확인. 실제OS IME·Safari/Firefox·보조기술미실행.
- request/response/requestfailed/socket/console을가로채지않고관찰. 아래합계의실패요청도포함하며정적자산GET을실제API로세지않는다.
- `dev-first.json`: 3통과/4실패, 14687요청, API/외부0,실패요청0,console0.
- `dev-second.json`: 6통과/1실패, 18360요청, API/외부0,실패요청0,console0.
- `build-final.json`: 6통과/1실패, 118요청, API/외부0,실패요청0,console0.
- `dev-final.json`: 7통과/0실패, 18360요청, API/외부0,실패요청0,console0.
- `build-second.json`: 7통과/0실패, 118요청, API/외부0,실패요청0,console0.

## 캡처·잔여·인계

원본:`bonsai_analysis/flows/Projects/screens/`및`Projects/Switching to list view/screens/`. 로컬2880×1800→MCP표시1440×900정규화,원본DPR단정없음. `/tmp/onehandsales-g18-g27/G22/source`, `captures`, `comparisons/*-side-by-side.png`/`*-diff.png`/`*-review.png`, `capture.mjs`/`capture-report.json`. board02/03/04,list01/02/03 비교. Dashboard01은진입문맥만확인,비교구현대상제외. 실제1440×900/320×568,원본가로스크롤수치미확인으로관찰구간을580px이동해맞췄다.

완전일치아님:기존seed3개/가상사용자/헤더·아이콘/폰트미세굵기/태그색·열점색/OS스크롤바표시·가로위치/행추가에따른높이/하단preview도구차이. 원본필터/열관리/행lifecycle실행/정렬영속·모바일은자료대기,추정값을원본값으로확정하지않는다. 보드드래그/태그G23,상세·설정G24,TaskG25~27은순차후속. 개인/공유저장뷰·lifecycle·청구집계서버정책은R20/R05후속배정/메모,Backend확대없음.

## 5173 확인 순서

1. `/app/projects`→Alex→보드오른쪽이동→List View→동일프로젝트/태그·시작일·금액확인→Board복귀시위치유지.
2. 표Title/Start Date정렬→Filters단계/고객선택Cancel·Apply→검색/무결과·Clear→빈열/건수비교.
3. 행…→키보드Home/End/Escape·외부클릭→View Project→뒤로/앞으로. 미수록완료/보관/삭제는안내/복귀만,데이터유지.
4. 320폭에서표가로스크롤→오른쪽메뉴전체확인,필터닫기/포커스. Project preview controls read-error→Retry/empty→normal. 새로고침은가상로그인다시진입후URL조건확인.
5. New Project/고객상세생성→목록/표에같은ID반영. G17초대/G18수락연결은G21회귀에서함께검증.

G22로컬커밋후G23진행. push/배포/G28없음. [전체진행표](G18_G27_RESULT.md).

최종9캡처의 API/외부·요청실패·console오류0. 마지막 표/행 메뉴 원본 비교 보정 후 캡처를 직접 다시 확인했고 비교 PNG도 최종 캡처로 갱신했다. 임시 자료는 지정된 /tmp 경로만 사용했다.

### G23 회귀 연결

[G23 결과](G23_RESULT.md)에서 같은 원본의 단계/순서/태그 편집을 연결하고 메뉴 시각을 보정했다. G21 생성4·G22 조회3·G23 변경4개 개발/빌드 각11개를 현재 검증했다. G22의 최초 실패·원본/시각/환경 대기 기록은 유지한다.

### G27 최종 연결·회귀

[G27 결과](G27_RESULT.md)의 전체 회귀와 단일 연결 시나리오에서 같은 고객/필드/이미지/프로젝트/초대/작업/하위/댓글 ID를 확인했다. G26 활동 높이·스크롤은 G27에서15원본 상태를 재캡처/비교했다. 최초 실패와 당시 수치는 위에 보존한다. 현재 전체 검사143개씩 통과가 미수록 원본/서버 정책·시각 동일성·실제 OS 환경 완료를 뜻하지 않는다.


<a id="g22-r4-recheck"></a>
## G22 R4 재대조 — 2026-11-27 KST

판정: **부분 완료**. 현재 사용자 기준에서 작은 시각 차이도 동일 재현 완료가 아니다.

### 네 기준과 영향 범위

FRONT_AGENT ENGINEERING_REVIEW_CHECKLIST·STATE_AND_DATA·TESTING 및 현재 Goal/R20 소비 결정을 재대조했다. G21 생성 링크/호스트, ProjectsPage, ProjectDirectory/Board/Table/Filters, useBoardScroll, 조회 selector와 원본 store를 추적했다. 변경은 directory의 URL·초안 수명, table 정렬 아이콘/이력별 메뉴 초기화와 관련 DOM 검사다. 고객·공통 Dialog·store/API는 변경하지 않았다. G19/G20 검사는 G21에서 20/20 수행했고 최종 연결 회귀에서 다시 확인한다.

### 원본 대응

신규 Gummble MCP 2Flow7단계와 ANALYSIS 단계표/4·5·8절, 로컬 PNG7개를 직접 보았다. MCP ID와 로컬 단계 ID가 일치하며 PNG는 2880×1800이다. MCP1440×900은 CSS viewport/DPR 확정 근거가 아니다.

- F105 Projects 01~04: R4-F105-O01 보드 내부 가로 스크롤/고정 도구, O02 빈 열의 제목·건수·두 생성 진입과 열 보조 제어. 기존5열·300px 열/40px 간격·보드 내부 overflow를 유지했다. 04의 빈 열은 전체 데이터 없음으로 해석하지 않는다.
- F109 Switching to list view 01~03: R4-F109-O01 Title/Client/Tags/Start Date/Due/Paid·달력·금액, O02 View Project로 시작하는4항목·검정 삭제. 기존 동일 ID 투영/금액/메뉴를 확인하고 정렬 표시는 기존 고객 표와 같은 ChevronsUpDown으로 조정했다.
- 원본을 1/2로 읽은 참고 좌표: 본문 x260, 검색 y235/h40, 열 머리 y315, 카드 x260/y365/w300, 열 간격40; 표 머리 x260/544/806/980/1155/1242, 행56, 메뉴 약160×180. 현재 CSS 수치와 대조했지만 실제 렌더 측정이 아니다. 원본 font weight/색·자산·blur·hover 조건과 브라우저 픽셀은 미확정이다.
- 원본2개와 기존 G17 seed3개 차이는 보존하며 같은 가상 ID의 보드/표/고객 연결을 검사했다. 필터/검색/저장뷰·열관리·lifecycle 실행은 원본에 없으므로 기존 R20 목 가정/미제공 안내를 유지한다.

### 발견과 수정

최초 DOM4개 중3실패/1통과(13.10s): 보기 전환 hash/state 유실, 조합 중 검색 반영, 새 이력에 남는 필터 초안. 모두 보완했다. 행 메뉴도 새 목록 이력에 폐기한다. 검색만 replace하고 적용·정렬·보기는 push하며 같은 값은 새 이력을 만들지 않는다. 별도5번째 검사로 행 메뉴 폐기와 미제공 삭제 후 데이터 유지를 확인했다.

G21 회귀 포함 첫13개 검사에서 고객 재조회400ms 고정 대기가 1회 실패했다. 실제 데이터 표시를 제한시간 안에서 기다리는 조건 기반 검사로 고쳤고 재실행13/13 통과했다. 제품 오류 은폐를 위해 기대값을 바꾸지 않았다.

### 검증·재검토

- 실제 앱/메모리 provider 기반 DOM G22 5 + G21 6 + view selector2 = **13/13, 23.14s**.
- 같은 ID·빈5열·금액·상세 왕복·scrollLeft 복원, URL query/hash/state/뒤로가기, IME 합성 이벤트, 필터 취소/새 이력 폐기, 메뉴 내용/미제공 삭제 보존 확인.
- app/node tsc --noEmit --incremental false·전체 ESLint 통과. 메모리 Vite build1976modules/3outputs,11.24s 통과.
- 캐시·스크린샷·비교본·trace·report·임시 스크립트 없이 stdout/메모리로 실행했다.
- 변경 후 위 네 기준과 기존 생성/고객 소비 경계를 다시 검토했다. 새 공유 데이터 변경 없음.

### 미확인 이유와 영향

연결된 브라우저 세션이 없어 실제 브라우저 E2E·native focus/IME·반응형/확대·네트워크 캡처는 실행하지 않았다. jsdom scrollLeft 검사는 실제 화면 스크롤·크기 증명이 아니다. 폰트/색/간격·상태별 픽셀 동일성은 완료 아님. R4-F105-A01/F109-A01 및 미수록 정책은 계속 분석 대기다. 실제 API/BE/DB·push·배포는 수행하지 않았다.
