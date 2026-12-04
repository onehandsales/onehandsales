# G23 — 단계 이동·태그 결과

2026-12-04 추가 검토(기준 `3742ba54`): 이전 Retry가 새 단계/드롭을 덮는 결함, 취소한 태그 입력이 새 편집을 덮는 결함, 연속 단계 메뉴 닫기 결함을 재현·수정했다. 현재 단계/태그17건과 G24 직접 소비를 통과했다. [요청 identity·편집 phase·메뉴 의도 보완/실패 이력·64건·규칙/후속 표본](G24_RESULT.md#g21-g24-extra-review-20261204). 원본의 발송/서명·태그 정책을 확장하지 않으며 브라우저·시각·사용자 검수는 대기다.

2026-12-04 묶음 종료: G21 `b86a42c6`·G22 `01eb9a39`·G23 `2f0c82d5`·G24 `13a2b64e`. [개별 커밋 후 연결 재검토](G24_RESULT.md#g21-g24-final-review-20261204)의 고객→프로젝트→필터/단계/태그/설정→고객·역할/workspace 왕복 4건을 통과했다. 추가 코드 결함은 발견하지 않았으며 검사 보강/기록만 추가한다. 브라우저·시각·사용자 직접 검수·기존 근거 잔여는 대기다. 보고 후 정지하며 G71은 다음 요청 전 시작하지 않는다.

<a id="g23-batch-20261204"></a>
## B08 G21~G24 중 G23 현재 보완 — 2026-12-04

기준 HEAD `01eb9a39d3e3bb45463eeb9f59ca7d80d1c18d8c`, main/clean. G21 `b86a42c6`·G22 `01eb9a39` 및 기존 G19~G20 보완을 보존한다. 이번은 단계/순서/태그와 공유 저장 훅의 직접 소비만 보완했다. 코드·자동 검증·자체 검토 수행과 실제 브라우저·시각·사용자 검수 대기를 구분하며 G23/B08/BP-009 전체 완료가 아니다.

### 발견·수정·수용 기준

- 구현 결함 D01: Escape로 닫힌 단계 메뉴의 이전 옵션 클릭이 저장됐다. 메뉴 열림 번호와 현재 방문을 검사하고, 외부로 이동한 초점을 보존한다.
- D02: 취소한 태그 입력의 이전 Create가 정의/연결을 만들었다. 모달 닫기와 내부 편집 번호를 분리하고 완료 뒤 이전 제출도 거부한다. 조합 종료 직후 Enter와 새 조합의 연속 이벤트를 격리한다.
- D03: 공유 `use-project-action`이 React 정리 전 실제 이동을 확인하지 않았다. `useProjectEntry`의 실제 key/runtime revision/store contextRevision과 AbortSignal을 연결하고 제출 snapshot·동일 명령 중복·이전 Cancel/늦은 결과를 요청 identity로 구분했다. 정상 저장 version 증가는 방문 변경과 구분한다.
- D04: 태그 편집 종료/카드 이동 완료가 외부 초점을 가져올 수 있었다. 제거되는 편집/카드가 가진 초점만 복귀한다. 목록의 보드/표는 방문+scope key로 편집 창을 폐기한다. G22 URL/검색 정책·저장 순서는 유지한다.
- 기존 모델의 stage+beforeId 원자 이동, revision 충돌, 태그 정의/연결 분리와 1~60자/공백/동명 정책은 교체하지 않았다. lifecycle·문서 발송/서명·고객 태그·계정 전체 공유 정책을 추가하지 않았다.

### 직접 열람 원본

로컬 PNG를 메모리로 직접 열람한 3흐름16단계다. 같은 PNG의 중복도 단계별로 확인했으며 새 자료/보관본/증거를 만들지 않았다. ANALYSIS·G23/R05/R20과 최종 코드를 재대조했다. 필요한 원본이 로컬에 있어 MCP 추가 조회는 하지 않았다.

- Project detail/Updating project status: 01 `sc_adeac0011d87480980cfd58e53e4d751`; 02 `sc_ca52e796b2db4941927f959822ce3ff6`; 03 `sc_7b0550836abf4b1fbb2ef374011e6538`; 04 `sc_84ce1c2cec9c4e9d9fd6b9bcda62e9ef`
- Projects/Reordering projects: 01 `sc_aac14308ef5b42d39dacf9db53326aea`; 02 `sc_616919a626c34dc588a29b736eab8ef0`; 03 `sc_e98507c9007c4f0cb127e058f7130ae4`
- Projects/Adding a tag: 01 `sc_21c57bdee8d94269af945440ba1c1c84`; 02 `sc_ce68515567e24d2993b3728912380683`; 03 `sc_8252c0a8db354aafa8406aba00fb74bc`; 04 `sc_4b81e45531a346209fcc2feecc874ae2`; 05 `sc_a9c50a58018942258a29b0015cea48b9`; 06 `sc_8cf03c06713d48c98a2971716209c36b`; 07 `sc_81a1fcc323794cba8bcb2b5e4bb7eeb8`; 08 `sc_aac14308ef5b42d39dacf9db53326aea`; 09 `sc_3ade80505ba3458cb239c839815b3750`

중복: status01은 G21 고객 생성04/G24 상세02/이름01; reorder01=tag08; tag01은 G21 전체 생성06; tag09는 G22 list01/G24 상세01이다. 16단계를 고유16화면으로 쓰지 않는다.
관찰: 5단계 메뉴와 New Lead→Proposal Sent, 별도04 snapshot, Consulting/Sample 카드의 In Progress→Contract Signed와 양쪽 건수, Sample 태그 성공/카드 반영이 모달 닫기 전에 발생한다. 태그 전체 Save는 없다. 상태 이름은 문서 발송/서명이 아니며 같은 열 재정렬·취소/실패·태그 Rename 전파·권한·저장 수명은 기존 목 계약이다. 날짜 있는 보관본/공식 자료를 새로 조회하지 않았다.
시각 잔여: 원본 2880×1800과 현재 CSS의 메뉴/태그 모달 폭·그림자·색/간격은 픽셀 동일성 근거가 아니다. 포인터/드래그 ghost·실제 가로스크롤·폰트/확대 비교는 후속 브라우저에서 확인한다.

### 자동 검증·실패 이력

산출물 없는 [G21 메모리 startVitest 명령](G21_RESULT.md#g21-batch-20261204)을 사용했다. config:false/cache:false/fsModuleCache:false, optimizer/coverage disabled; NODE_DISABLE_COMPILE_CACHE=1/JITI_CACHE=false/JITI_FS_CACHE=false. 실제 브라우저·빌드·파일 보고서는 실행하지 않았다.
- 최초 새 재현3건: 2실패/1통과/7skip(13.11s). 단계 닫기·태그 취소 후 저장을 재현했다.
- 중간 전체 실행의 최종 stdout을 확보하지 못한 결과는 통과 수치로 사용하지 않는다.
- 수정 후 `project-stage-tags.test.tsx`12건+`project-edits.test.ts`3건 **15/15(43.13s)**. 잘못 기입한 `project-edit-entry.test.tsx` 경로는 대상에 포함되지 않아 회귀 완료로 쓰지 않고 실제 아래 파일로 바로잡았다.
- 공유 훅/목록 key 영향: `project-detail-entry.test.tsx`7+`project-directory-entry.test.tsx`10 **17/17(36.59s)**. 현재 고유 자동 검사 **32건**이며 두 실행을 합친 값이다.
- 마지막 보드 외부 초점 보정은 기존 drag 검사에 기대값을 추가해 1통과/11skip(11.17s)로 재검증했고 변경 lint도 통과했다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, 변경7개 src에 `node node_modules/eslint/bin/eslint.js <변경 파일> --no-cache`, `git diff --check` 통과. 기존 Browserslist 데이터 경고는 보존했다.

### 규칙 검토와 연결 재검토

| ENGINEERING_REVIEW_CHECKLIST | 코드·근거 |
| --- | --- |
| 범위·출처 | 위16단계 관찰/목 가정/미확인 분리. 완료/보관/삭제 실행·예산/원가 확장 없음 |
| 구조·import | Board/Picker/Dialog는 UI 의도, useProjectAction은 요청 수명, project-edits/store는 원자 변경·권한. 앱 router 구현을 feature에 직접 import하지 않음 |
| 상태·격리 | URL/조회 key는 기존계약, 편집 phase/메뉴 generation은 UI, 프로젝트/태그는 store. StrictMode·실제 이동 직후·시나리오 변경 DOM 검사, store의 scope/generation 권한 유지 |
| snapshot·취소·실패 | command/revision 고정, 동일 요청 차단·다른 최신 이동 허용, entry AbortSignal과 request controller 일치. 취소 뒤 일회 실패 보존을 시나리오 검사로 확인 |
| 정리·접근성 | effect 구독·abort listener 정리, phase의 microtask current 검사. 메뉴 키보드/aria·태그 오류 연결·외부 초점 DOM 확인. 브라우저 Tab/OS IME/드래그/모달은 대기 |
| 주석·품질·목 경계 | 신규/변경 책임 함수 한 줄 한글 기능 주석과 타입/lint. 새 의존성·Admin/live API·서버 권한 N/A(추가하지 않음) |
| 소비자·데이터 | 상세 이름/설정7건, 목록10건, 이동/태그 모델3건. 금액·기존 활동·다른 프로젝트 연결 보존. G10~G14/Auth/Dialog 구현은 변경하지 않음 |

2차 최종 diff·원본/명세·현재 store.edit 경로를 재검토했다. 모달 취소는 미저장 입력과 대기만 폐기하며 이미 저장한 태그를 되돌리지 않는다. 원본 미수록 정책과 아래 실행 부족 외에 확인된 대상 결함을 넘기지 않는다. 정적 외부 호출 미추가는 네트워크0건 관찰이 아니다.

### 수명·후속 웹 확인·남은 조건

- 단계 메뉴/태그 검색·이름/이동 초안은 현재 방문·편집 번호 메모리다. 닫기/내부 취소·새 방문·scope/scenario/Reset·unmount 시 요청과 함께 폐기한다. 태그 성공 뒤 저장 정의/연결은 닫아도 유지한다.
- 프로젝트·태그/순서는 문서 메모리 store의 workspace 원본이며 역할/ID 접근을 명령에서 검사한다. 로그아웃은 저장 데이터 Reset이 아니다. 새 문서/새 탭/provider 재생성/Reset은 기존 seed 정책; 실제 서버 영속성 없음. Query는 scope/revision/version별 gcTime0을 유지한다.
- owner/member로 `/app/projects` → Doe Studio 카드 Move(New Lead→In Progress, Before Consulting) → Tags 생성/기존 선택/Rename/Remove → 표/상세 왕복. 같은 ID·단계·양쪽 건수·태그, 다른 프로젝트의 연결 보존을 기대한다. 제한 초대는 허용 프로젝트만 유지한다.
- `/app/projects/studio-a%3Ateam-project-2`에서 연속 단계 선택, Escape 뒤 재열기, slow/write-error에서 취소/재시도, URL/시나리오/workspace/Reset 직후 이전 조작을 확인한다. 마지막 유효 이동만 반영되고 취소는 실패1회를 소비하지 않아야 한다.
- 실제 Tab/OS IME/드래그/가로스크롤/320·375px/200%·네이티브 모달·원본 폰트/색/간격은 미실행이다. BP-009/B00 및 R05/R20 기존 시각/근거 잔여의 후속 브라우저와 추가 원본이 필요하다. lifecycle·태그 전역 정책은 미수록/범위 밖으로 남기고 성공으로 만들지 않는다.


최신 연결 검증: [G27](G27_RESULT.md)에서 단위87·전체 개발/빌드143개씩과 G18~G27 단일 사용자 흐름을 확인했다. 프로젝트/작업/하위/댓글 연결 대기는 이 범위에서 해소했다. 아래는 해당 Goal 당시 실행 기록이며 원본·시각·환경 대기는 유지한다.

상태: 관찰 범위 목 구현·두 차례 검토·현재 검증. 완료/보관/삭제 실행 원본·시각 차이·환경 검증 대기. 요청일 2026-11-21 KST, 실행 21~22일. 시작 HEAD `dc36e82a` G22, 기존 변경 없음. 기존 5173 보존, API/Backend/DB 없음.

## R05/R20·원본 근거

[R05 결과](R05_RESULT.md)와 [R20 결과](R20_RESULT.md)에 소비 분석을 먼저 기록했다. G21/G22의 프로젝트·고객·초대 ID, 조회/목 상태를 승계했다. 이전 Goal/R 전체의 자료·환경 대기는 유지한다.

이번 신규 Gummble MCP 3 flow/16 screen과 연결 ANALYSIS 4·5·8절 및 PNG 16개를 직접 확인했다. App bonsai-web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`. 카탈로그 Latest/2146은 G18 앱 조회 기록 재사용이며 이번 신규 앱 버전 조회라고 쓰지 않는다. 촬영일·서비스 빌드·원본 CSS viewport/DPR은 미확인이다.

| Flow | 단계·Screen ID |
| --- | --- |
| Updating project status `ac1750e4-906b-47f6-ad41-18c1861d4f71` | 01 sc_adeac0011d87480980cfd58e53e4d751; 02 sc_ca52e796b2db4941927f959822ce3ff6; 03 sc_7b0550836abf4b1fbb2ef374011e6538; 04 sc_84ce1c2cec9c4e9d9fd6b9bcda62e9ef |
| Reordering projects `c5e982aa-007d-4e20-8c8b-1fe3c276acc8` | 01 sc_aac14308ef5b42d39dacf9db53326aea; 02 sc_616919a626c34dc588a29b736eab8ef0; 03 sc_e98507c9007c4f0cb127e058f7130ae4 |
| Adding a tag `3aa597f9-f613-46dd-bd8c-45686e423865` | 01 sc_21c57bdee8d94269af945440ba1c1c84; 02 sc_ce68515567e24d2993b3728912380683; 03 sc_8252c0a8db354aafa8406aba00fb74bc; 04 sc_4b81e45531a346209fcc2feecc874ae2; 05 sc_a9c50a58018942258a29b0015cea48b9; 06 sc_8cf03c06713d48c98a2971716209c36b; 07 sc_81a1fcc323794cba8bcb2b5e4bb7eeb8; 08 sc_aac14308ef5b42d39dacf9db53326aea; 09 sc_3ade80505ba3458cb239c839815b3750 |

관찰: New Lead→5개 단계 메뉴→Proposal Sent에서 문서 없음/금액0 유지. 04의 New Lead+액션 메뉴는 별도 snapshot이며 되돌림 조작 근거가 아니다. 보드 Consulting/Sample 카드의 In Progress→Contract Signed 이동과 양쪽 건수 변화, 중간 떠 있는 카드가 보인다. Tags는 빈 연결→Add Tag→선택/생성→Sample/Edit/성공 안내→카드 반영이며 Save 버튼 없이 모달 닫기 전에 저장된다. 완료/보관/삭제·Preview as Client/Collaborator는 메뉴만 관찰됐다.

## 구현·목 정책·상태 수명

- `/app/projects` 보드와 `/app/projects/:id` 상세에 단계 선택, 실제 HTML 드래그, 키보드 Move 폼, 카드 Tags 모달을 연결했다. 같은 ProjectStore/Project.id의 stage·순서·tagIds를 보드/표/상세에서 사용한다. 별도 모델 `project-edits`, 요청 hook, 단계/이동/태그 컴포넌트로 책임을 나눴다.
- 이동은 저장 성공 때 stage와 배열 순서를 원자 변경한다. 실패·취소는 이전 배치/건수를 유지하며 Retry/Cancel을 제공한다. beforeId/마지막 위치로 동일 열 정렬도 가능하다. 실제 문서·서명·결제·발송·허위 활동은 생성하지 않는다.
- 빠른 새 단계/드롭 의도는 이전 지연을 취소한다. 이미 저장됐지만 query 재조회가 늦은 경우 새 명시적 이동만 동기 원본 revision을 사용한다. 일반 편집 초안은 revision 검증을 유지한다. scope/세션/workspace/Reset/이탈 뒤 늦은 응답은 폐기한다. 동기 읽기도 초대 접근 범위를 지킨다.
- 태그 정의 `{id,name,color,revision}`와 프로젝트 tagIds를 분리했다. 공백 정리·대소문자 무시 동일 이름은 기존 정의 재사용, 신규 생성+연결은 원자 저장이다. 1~60자 한도·Edit의 Rename/Remove/+Add Tag는 명시한 목 가정이다. 이름 수정은 같은 workspace의 모든 연결에 전파하고, 연결 해제는 다른 프로젝트와 정의를 보존한다. 충돌/오래된 초안은 오류·입력 유지. 전역 태그 삭제/색 편집은 근거 없어 추가하지 않았다.
- 태그는 성공 즉시 저장한다. 모달 닫기는 미제출 초안/진행 중 요청만 취소하며 이미 저장한 값은 유지한다. 메뉴 Escape/바깥 클릭/키보드 이동·닫은 뒤 초점 복귀, 입력 조합 보호를 적용했다.
- URL 조회 조건/스크롤 복원은 G22 정책을 유지한다. 저장 데이터는 탭 메모리: 뒤로/앞으로·재진입/동일 탭 로그아웃 후 복귀에서 유지, 새로고침/새 탭/Reset은 seed와 인증 초기화. 실제 영속화/서버 정책이 아니다.
- 완료/보관/삭제·열 설정 실행은 원본 결과 미수록으로 기존 명시적 미제공 안내/복귀를 유지한다. 해당 기능 완료로 표시하지 않는다. R05/G24에서 상세 자료와 함께 추가 배정 검토하며 예산·원가·수익성은 별도 후속 범위다. 계약/메일/포털 실제 영향은 서버 메모다.

## 1차 검토·수정·2차 검토

1차 코드/상태 검토와 개발 브라우저 11개에서 9개 통과/2개 실패했다.

1. 느린 단계 저장 중 다음 메뉴를 열면 저장 안내가 메뉴 위를 가려 다음 클릭이 늦어졌다. 첫 저장 뒤 지연 query의 오래된 revision이 다음 저장을 거부했다. 메뉴가 열렸을 때 안내를 숨기고 새 이동 의도는 접근 검증된 최신 원본 revision으로 시작하도록 수정했다. 이전 요청 취소와 마지막 선택·실패 재시도·취소를 실제 브라우저와 저장소 회귀로 검증했다.
2. Tags 성공 안내의 fixed 위치가 transform이 있는 공통 Dialog를 기준으로 잡혀 Rename을 가렸다. 해당 모달만 transform 없는 중앙 배치로 변경하고 viewport 기준 안내/비조작 영역 pointer-events를 분리했다. 새로운 편집 시작 때 이전 성공 알림을 지운다. 공통 폭 변수로 400px을 적용하고 모달 태그 색·입력 폭·안내 높이·메뉴 radius/shadow와 보드 오른쪽 여백을 원본 비교 후 보정했다.

2차 빌드에서 10/11로 좁은 화면 메뉴 열기 실패가 추가 발견됐다. 열기 전에 발생한 지연 scroll 이벤트까지 메뉴를 닫는 원인이었다. 메뉴 초점 이동은 preventScroll로 처리하고 실제 트리거 위치가 달라질 때만 닫도록 수정했다. 메뉴 내부 스크롤은 유지한다. 초기 개발11/11·빌드10/11과 수정 후 개발/빌드11/11, 마지막 보드 여백 보정 후 개발/빌드11/11을 각각 구분한다.

2차: 공유 태그 rename/unlink의 다른 프로젝트 보존, stale definition/project revision, 취소/늦은 응답, 초대 scope, 보드 양쪽 건수/동일 열 순서, 실제 navigation/뒤로 복귀, G21 생성·초대 연결과 G22 검색/필터/표/스크롤 회귀를 재검토했다. 알려진 수정 가능 결함은 수정 후 다시 검증했으며 원본 미수록과 환경 대기는 분리했다.

## 현재 실행 검증

FE/user-web, Node 24.18.0 / pnpm 8.14.1. `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`, `corepack pnpm typecheck`, `lint`, `test`, `build`. 최종 타입/lint/build 통과, 단위 19파일 74/74. 기존 bundle chunk 크기 경고 유지.

- 최초 단위 `unit-first.log`: 66/73, 기존 여러 기능 7개 5초 timeout, 실제 총 경과 약972초. 실행 환경 지연 정황이며 원인은 확정하지 않았다. 검사 중에만 `caffeinate -i`로 유휴 잠자기를 막은 `unit-second.log`는73/73, 추가 회귀를 포함한 `unit-final.log`는74/74(약10초). 제한 시간을 늘리지 않았고 최초 실패를 최종 통과에 합치지 않는다.
- 브라우저 명령: `PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g18-g27/G23/<run>.json caffeinate -i corepack pnpm exec playwright test tests/e2e/project-creation.spec.ts tests/e2e/project-views.spec.ts tests/e2e/project-stage-tags.spec.ts --workers=2 --reporter=list,json --output=/tmp/onehandsales-g18-g27/G23/<run>`; 빌드는 `-c playwright.preview.config.ts`. 두 번째 개발은 G23 4개만 별도 재실행. 개발5175/빌드4175, 캡처5173.
- 드래그·실제 클릭/이중 클릭/키보드, 같은 열 순서, 양쪽 건수, tag 생성 실패/입력 보존/재시도/동명 재사용/이름 전파/연결 해제, 단계 마지막 의도/취소, 직접URL/새로고침/이력·재진입,320폭/긴 한국어/합성IME/메뉴 경계를 확인했다. 실제 OS IME·Safari/Firefox·보조기술은 미실행이다.
- request/response/requestfailed/socket/console을 차단 없이 관찰했다. 실패 요청도 포함하며 정적 자산 GET과 API를 구분한다.
- `dev-first.json`: 9 통과 / 2 실패, 관찰 요청 27616, API/외부 0, 실패 요청 0, console 0.
- `dev-second.json`: 4 통과 / 0 실패, 관찰 요청 9206, API/외부 0, 실패 요청 0, console 0.
- `dev-final.json`: 11 통과 / 0 실패, 관찰 요청 27616, API/외부 0, 실패 요청 0, console 0.
- `build-final.json`: 10 통과 / 1 실패, 관찰 요청 166, API/외부 0, 실패 요청 0, console 0.
- `dev-third.json`: 11 통과 / 0 실패, 관찰 요청 27616, API/외부 0, 실패 요청 0, console 0.
- `build-second.json`: 11 통과 / 0 실패, 관찰 요청 178, API/외부 0, 실패 요청 0, console 0.
- `dev-css.json`: 11 통과 / 0 실패, 관찰 요청 27616, API/외부 0, 실패 요청 0, console 0.
- `build-css.json`: 11 통과 / 0 실패, 관찰 요청 178, API/외부 0, 실패 요청 0, console 0.
- 최종 캡처18개도 API/외부·실패 요청·console 오류0. 장애 시나리오는 검사별 정상으로 복원했고 일반 미리보기 기본값은 normal이다.

## 원본 비교·임시 경로·잔여

원본: `bonsai_analysis/flows/Project detail/Updating project status/screens`, `Projects/Reordering projects/screens`, `Projects/Adding a tag/screens`. 2880×1800을 MCP 표시1440×900에 맞춰 정규화했으며 원본 viewport/DPR 단정은 하지 않았다.

모든 임시 자료: `/tmp/onehandsales-g18-g27/G23/`의 `mcp-sources.json`, `source/`, `captures/`, `comparisons/*-side-by-side.png`/`*-diff.png`/`*-review.png`, `capture.mjs`, `capture-report.json`, 각 실행 JSON/log. 원본16상태와 구현16상태 비교, 추가320×600 모달/단계 메뉴2개. 보드 오른쪽60px 여백 누락을 보정하고 원본 관찰 열에 맞춰580px을 사용했다. 실제 scrollLeft/clientWidth/scrollWidth는 capture-report에 기록했다. 최종 비교 이미지를 직접 재검토했다.

캡처 최초 실패는 Add Tag 버튼이 보이는 것만 기다려 연결 해제 저장 전 모달을 닫은 검사 절차 문제였다. 연결 행이 없어질 때까지 기다리도록 고쳤다. 두 번째18개는 성공했고, CSS 보정 뒤 세 번째는 프로그램 스크롤 이벤트가 메뉴를 닫아 실패했다. 초점/스크롤 안정 후 재촬영했으며 같은 현상이 빌드 검사에서도 재현되어 메뉴의 실제 위치 변경 여부를 확인하는 코드 수정과 회귀 검증까지 수행했다. 각 실패 로그/보고서를 보존한다.

완전 일치 아님: 가상 사용자/아바타·생성 시각, 기존 seed3개와 캡처용 신규1개, 상세 세로간격/아이콘/폰트 미세 차이, OS 스크롤바/초점 표시와 하단 preview 도구. 태그01의 원본 생성 성공 알림은 기존 프로젝트를 쓰는 캡처에서 재현하지 않았다. 기존 Sample 정의 보존으로05에는 Sample 선택지가 있고06에는 Review 생성 문구를 사용했다(동일 입력 비교로 주장하지 않음). 07은 기존 Sample 연결 성공이며 신규 생성은 별도 E2E에서 검증했다. 상세04는 명시적으로 New Lead로 다시 선택해 메뉴를 캡처한 것으로 원본 되돌림 근거가 아니다. 네이티브 드래그 ghost는 브라우저 screenshot에 포함되지 않아02의 떠 있는 카드와 차이가 남고 실제 드래그/드롭 결과는 검증했다.

원본 모바일·동일 열 정렬·실패·Edit 정확한 범위·lifecycle 결과/역할별 효과는 자료 대기. 목 정책을 Bonsai 실서비스 정책으로 확정하지 않는다. R05/R20 전체 완료 아님.

## 5173 확인 순서

1. `/app/projects`→Continue as Alex→오른쪽 보드 이동→Consulting을 Contract Signed로 드래그→양쪽 개수/태그 확인→상세의 단계/문서 없음/금액0 확인.
2. 상세 단계 메뉴에서 빠른 연속 선택. Project preview controls slow/write-error로 마지막 의도·Retry/Cancel 확인 후 normal 복원. 뒤로→List View에서 같은 단계 확인.
3. 보드 카드…→Tags→Add Tag→새 이름 생성. 다른 프로젝트에서 같은 태그 선택→Edit/Rename→두 카드·표의 이름 변경 확인. Remove는 해당 프로젝트만 해제한다.
4. Tab으로 Move project→Enter→같은 열 Before 선택/다른 단계 선택→취소와 저장. 메뉴 Escape/모달 닫기·초점 복귀/320폭을 확인한다.
5. 새로고침은 가상 로그인과 seed를 다시 시작한다. 완료/보관/삭제는 미제공 안내로 복귀하며 실행 완료라고 쓰지 않는다.

개별 로컬 커밋 후 G24로 진행한다. push/배포/G28 없음. [연속 결과](G18_G27_RESULT.md).

### G24 회귀 연결

[G24 결과](G24_RESULT.md)에서 상세 공통 헤더를 분리하고 이름/설정을 연결했다. G21~G24 개발/빌드16개씩 현재 검증. G23 메뉴의 늦은 resize 즉시 닫힘을 수정하고 변화 없는 resize 이벤트 회귀를 추가했다. 최초 빌드15/16 및 최종16/16을 구분한다. 단계/태그/보드/목록 ID와 동작 유지, lifecycle 미수록 대기는 G24 조사 후에도 유지한다.

### G27 최종 연결·회귀

[G27 결과](G27_RESULT.md)의 전체 회귀와 단일 연결 시나리오에서 같은 고객/필드/이미지/프로젝트/초대/작업/하위/댓글 ID를 확인했다. G26 활동 높이·스크롤은 G27에서15원본 상태를 재캡처/비교했다. 최초 실패와 당시 수치는 위에 보존한다. 현재 전체 검사143개씩 통과가 미수록 원본/서버 정책·시각 동일성·실제 OS 환경 완료를 뜻하지 않는다.


<a id="g23-r4-recheck"></a>
## G23 R4 재대조 — 2026-11-27 KST

판정: **부분 완료**. 원본 동일성·실제 브라우저·미수록 정책은 미완이다.

### 네 기준과 영향 범위

FRONT_AGENT ENGINEERING_REVIEW_CHECKLIST·STATE_AND_DATA·TESTING, G23 완료 기준, R05/R20 소비 분석을 적용했다. Board/StagePicker/MoveDialog/TagsDialog→useProjectAction→ProjectStore/applyProjectEdit→목록·상세·고객·초대 선택지 연결을 추적했다. 수정은 보드의 이력별 수명, 태그 정확 선택/IME/오류 연결, 단계·태그 화살표 SVG다. 공통 저장소·동일 ID·G19/G20 데이터/공통 Dialog는 변경하지 않았다.

### 원본 대응

신규 MCP3Flow16단계, ANALYSIS 단계표·4/5/8절, 로컬 PNG16개 직접 확인. 단계 ID 일치, 원본 PNG2880×1800. CSS viewport/DPR은 미확정이다.

- F104 Updating project status 01~04/O01·O02: 5개 프로젝트 단계, New Lead→Proposal Sent, 문서/금액 유지. 마지막 New Lead는 별도 snapshot이며 메뉴 열기로 초기화하지 않는다. 상세 메뉴의 미리보기·완료·보관·삭제 실행은 미수록이다.
- F106 Adding a tag 01~09/O01·O02: 열과 카드 메뉴 구분, Tags/Mark Completed/Archive Project/Delete Project, 빈 Tags→Add Tag→Select/입력→Create→chip/Edit/성공→카드 높이 증가. 저장 성공은 모달 닫기 전이며 별도 Save 없음. 정의·연결 분리와 기존 Edit 목 정책을 유지한다.
- F108 Reordering projects 01~03/O01·O02: 떠 있는 카드 중간 상태와 In Progress1→0/Contract Signed0→1, 제목/고객/태그 보존. 실제 계약 생성/서명은 하지 않는다.
- 원본1/2 참고 좌표: 태그 모달 x520/y60/w400, 헤더96, 입력 x553/y196/w320/h40, linked chip y196/h30. 단계 메뉴 약190폭/10padding/5행 간격5. 현재 CSS 구조와 대조하고 글자 화살표를 SVG로 보완했다. 실제 렌더 픽셀·정확한 font weight/색·blur·네이티브 drag ghost는 검증하지 않았다. 원본의 색 차이를 확정 디자인 토큰으로 일반화하지 않았다.

### 결함·수정·재검토

- 부분 일치 첫 후보 Sample과 완전 일치 Sam이 함께 있을 때 Enter가 Sample을 연결했다. 정규화한 완전 일치 객체 ID를 선택하도록 수정했다.
- 조합 Escape가 태그 입력을 닫았다. capture 단계에서 조합 Enter/Escape/방향키를 보호하고 편집 전환 때 조합 상태를 초기화했다.
- 같은 보드 경로의 새 이력에 태그 모달·저장 요청이 남았다. 보드의 이력 수명을 분리해 드래그/이동/태그 초안과 pending 요청을 폐기한다.
- 이름/태그 오류를 입력 aria-invalid/aria-describedby로 연결했다.
- 생성 store·고객 태그·계약/청구/과거 생성 활동을 변경하지 않는다. 기존 latest-intent/취소/권한/revision 방어를 재검증했다.

### 실행 검증

첫 실행은 테스트의 seed ID 추정 오류5개였다. 실제 G17 team-project ID로 고친 뒤 제품 결함3개와 이동 검사 대기 문제1개를 재현했다(4실패/1통과,19.91s). 이동 장애 시나리오 초기 조회와 오류 표시를 조건 대기로 확인하도록 보완했다.

최종 DOM G23 7 + G22 5 + edit model3 + store6 = **21/21,29.02s**. 내용: IME, 완전 일치 태그, 늦은 저장 취소, 이동 실패/재시도/순서/건수, 합성 drag 취소/다른 열 드롭, 잘못된 이름/수정/연결해제/정의 유지, 연속 단계의 마지막 의도와 이탈 취소. store의 scope/reset/권한·과거 활동/시간 스냅샷 보호도 통과했다. G22 보드 스크롤/표/상세 왕복 회귀 통과.

app/node noEmit 타입·전체 ESLint 통과, 메모리build1976modules/3outputs7.54s 통과. 새7개 검사 중 마지막2개는 제품 변경 후 추가했고 최종 전체 품질 검사에서도 포함한다. 원본/명세/규칙/연결 코드를 다시 대조했다. evidence·이미지·trace·report·임시 파일은 만들지 않았다.

### 남은 미확인

연결된 브라우저가 없어 실제 포인터 드래그/터치/네이티브 초점·IME/반응형·네트워크는 미실행이다. 합성 이벤트 통과는 실제 브라우저 검증이 아니다. R4-F104-A01/F106-A01/F108-A01 및 미수록 lifecycle·태그 Edit/중복/동시 편집/저장뷰 정책은 분석 대기다. 기존 목 한도/키보드 대안을 원본 사실로 쓰지 않는다. 작은 시각 차이도 동일 재현 완료로 표시하지 않는다.
