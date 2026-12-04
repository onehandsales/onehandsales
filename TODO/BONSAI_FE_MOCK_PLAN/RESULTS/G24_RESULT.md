# G24 — 프로젝트 상세·이름·설정 실행 결과

2026-12-04 G71 직접 소비 회귀: [검색→프로젝트→고객→프로젝트→검색 출발점, 문서→프로젝트 연결](../COMMON/GOAL-SPECS/G71.md#g71-parity-20261204)의 searchReturn 전달만 보완했다. 동일 프로젝트 ID와 생성/단계/태그/이름/설정·닫힌 타이머 정책은 변경하지 않았다. 현재 G71 자동 검사에서 중첩 출발 state·query/hash 왕복을 확인했다. G24 개별 잔여나 브라우저/시각/사용자 검수 완료로 계산하지 않으며 기존 아래 기록을 보존한다.

<a id="g21-g24-extra-review-20261204"></a>
## 사용자 요청 추가 검토 — 2026-12-04, G21~G24 한 묶음

실제 착수 기준 `3742ba542fad4db14d3cfe2482c5ab3b32b241f9`, main/clean. 직전 묶음의 개별 커밋과 결과를 보존하고 현재 코드에서 새 경계 사례를 검사했다. 아래 과거의 “추가 결함 없음”은 당시 검사 결과이며 이번 검사 결과로 재사용하지 않는다. 이번은 다음 묶음의 착수가 아니다.

### 발견·수정과 영향

| 분류·Goal | 재현 및 수정 | 수용 확인 |
| --- | --- | --- |
| 구현 결함·G21 | 생성 폼의 compositionend 직후 Enter가 차단되지 않았다. `new-project-dialog.tsx:startComposition/endComposition`에서 조합 번호·현재 편집/방문을 확인한 microtask 종료로 바꿨다. | 같은 틱의 Enter/submit 및 뒤따른 새 조합은 생성하지 않고, 마지막 조합 종료 뒤 명시적 생성은 같은 고객 ID로 성공 |
| 구현 결함·G23 | 실패한 단계/보드 이동의 이전 Retry가 새 선택/드롭을 취소하고 이전 단계를 저장했다. `use-project-action.ts:canRetry`가 실패 요청 identity와 현재 방문/편집을 검사하며 두 소비자의 `retry`가 통과한 경우만 실행한다. | 새 Contract Signed가 이전 Proposal Sent로 되돌아가지 않음. 현재 실패의 정상 재시도와 중복 클릭도 통과 |
| 구현 결함·G23 | 취소한 태그 추가 입력의 오래된 onChange가 다시 연 초안을 덮었다. `project-tags-dialog.tsx:changeText/changeName`이 현재 편집 번호·방문·진행 상태를 확인한다. | 다시 연 추가/이름 초안 유지, 새 이름 저장·연결 해제·기존 정의/프로젝트 연결 보존 |
| 구현 결함·G22/G23 | 같은 틱의 열기→닫기가 행/단계 메뉴를 열린 채 남겼다. 행 메뉴의 `openedEntry`와 단계 메뉴의 `openRef`로 렌더 전 마지막 열림 의도를 반영하고 이전 메뉴 번호를 무효화한다. | 2회 토글은 닫힘/aria-expanded=false, 3회는 열림; Escape 초점 복귀와 정상 단계 선택 유지 |

G24 이름·설정은 공유 action/menu의 직접 소비로 회귀했다. G24 본문·설정 모델·저장소·권한·revision 충돌 정책은 수정하지 않았다. 고객·팀·작업·시간·문서·브랜딩 데이터와 ID, URL/query/hash/state 계약을 유지한다. G21~G24 안의 추가 보완으로 별도 후속 커밋하며 기존 Goal별 커밋은 합치지 않는다.

### 이번 원본 열람과 근거 구분

기존 PNG를 `view_image`로 다시 직접 열람한 범위는 아래 **3단계/고유3 Screen ID**다. 새 스크린샷·비교 이미지·보관본·Gummble 조회는 생성/실행하지 않았다. 직전 48단계/고유39 화면 열람 기록은 과거 기록으로 유지하며 이번에 48단계를 다시 봤다고 계산하지 않는다.

| Flow·단계 | Screen ID | 이번 소비 |
| --- | --- | --- |
| Projects/Creating a project (Projects) 05 | `sc_a49b5154a1e944b290d48ba802aad137` | 고객·제목·팀·Create Project·Sample Client 설명의 기존 구성을 확인 |
| Project detail/Updating project status 03 | `sc_7b0550836abf4b1fbb2ef374011e6538` | Proposal Sent 표시와 상세·문서 빈 상태를 확인; 실제 발송의 증거로 해석하지 않음 |
| Projects/Adding a tag 04 | `sc_4b81e45531a346209fcc2feecc874ae2` | Tags 모달의 + Add Tag 진입을 확인; 새 전체 Save 단계 추가 없음 |

조합·요청 재시도·취소/재열기·연속 토글 수명은 **현재 목 동작과 접근성 보완**이다. 캡처에서 관찰한 Bonsai 정책으로 확정하지 않는다. 보관본·공식 자료의 기존 날짜/미확인과 현재 로컬 PNG 관찰은 분리한다. CSS·폰트·간격·색상·자산 변경은 없으며 작은 시각 차이와 전체 동일성 검증은 계속 대기다.

### 실제 자동 검증과 실패 이력

- 수정 전 `project-create-entry`/`project-stage-tags`의 `testNamePattern:'extra review'`: **4 실패/27 제외, 19.07s**. Enter 미차단, 단계/보드가 이전 Proposal Sent로 저장, 태그 초안이 Old input으로 변경된 것을 재현했다.
- 첫 수정 후 같은 표적 검사: **4 통과/27 제외, 20.58s**.
- 연속 메뉴/정상 재시도 보강 후 `project-directory-entry`/`project-stage-tags`의 `testNamePattern:'honors consecutive|allows current stage'`: **2 실패/1 통과/25 제외, 18.19s**. 두 메뉴 닫기 실패를 재현했고 정상 재시도는 통과했다.
- 메뉴 수정 후 관련 6파일 전체: **64/64 통과, 162.44s**. 생성16, 목록11, 단계/태그17, 상세16, 고객 왕복1, 직접 연결3이다. 새 회귀는 7건이며 반복 실행한 표적 검사를 합산하지 않는다. StrictMode 앱·실제 목 저장소·라우터를 사용하고 네이티브 모달/scroll/matchMedia/DataTransfer만 테스트 대체한다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 통과.
- `node node_modules/eslint/bin/eslint.js src/features/projects/components/new-project-dialog.tsx src/features/projects/components/project-action-menu.tsx src/features/projects/components/project-board.tsx src/features/projects/components/project-stage-picker.tsx src/features/projects/components/project-tags-dialog.tsx src/features/projects/hooks/use-project-action.ts src/app/router/project-create-entry.test.tsx src/app/router/project-directory-entry.test.tsx src/app/router/project-stage-tags.test.tsx --no-cache` 통과.
- 기존 Browserslist 데이터 경고는 유지했고 의존성 업데이트는 하지 않았다. 종료된 검사 PID를 후속 조회한 `Get-Process`의 NoProcessFound는 검사 종료 후 진단 결과이며 테스트 실패와 구분한다.
- 추가 문서16개의 새 로컬 링크/anchor15개와 `git diff --check` 통과. 기존 `.vite`(2026-11-20), `.vite-temp`/`dist`(2026-11-23)는 읽기 확인만 했고 새 `.vitest`/coverage는 없다. Git의 G23_RESULT 줄바꿈 CRLF 안내는 내용 검증 실패와 구분한다.

실행 디렉터리는 `FE/user-web`이다. 기본 test/build/typecheck 스크립트가 아닌 아래 메모리 실행을 사용했다. 최초에는 package.json·vitest.setup.ts와 runner의 자동 저장 설정을 확인했다. 앞 표적 실행은 파일 목록과 testNamePattern만 좁혔다.

```powershell
$env:NODE_DISABLE_COMPILE_CACHE='1'
$env:JITI_CACHE='false'
$env:JITI_FS_CACHE='false'
@'
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { startVitest } from 'vitest/node';
const files=['src/app/router/project-create-entry.test.tsx','src/app/router/project-stage-tags.test.tsx','src/app/router/project-directory-entry.test.tsx','src/app/router/project-detail-entry.test.tsx','src/app/router/project-client-flow.test.tsx','src/app/router/project-review-entry.test.tsx'];
const ctx=await startVitest('test',files,{config:false,run:true,cache:false,pool:'threads',maxWorkers:1,testTimeout:10000,execArgv:[],environment:'jsdom',setupFiles:['./vitest.setup.ts'],include:['src/**/*.test.{ts,tsx}'],coverage:{enabled:false},experimental:{fsModuleCache:false},deps:{optimizer:{client:{enabled:false},ssr:{enabled:false}}}},{configFile:false,plugins:[react()],resolve:{alias:{'@':path.resolve('src')}},optimizeDeps:{noDiscovery:true,include:[]},server:{watch:null}});
await ctx.close();
'@ | node --input-type=module
```

### 규칙 검토와 수정 후 연결 재검토

| ENGINEERING_REVIEW_CHECKLIST | 현재 코드 위치·판정 근거 |
| --- | --- |
| 1 범위/출처 | 위 4종은 재현된 FE 목 결함. G21~G24·BP-009와 R03/R05/R20의 해당 소비만 갱신. 원본/보관본/목/미확인 구분 |
| 2 구조 | feature 컴포넌트가 입력·메뉴 의도, `useProjectAction`이 요청 identity, 기존 store가 명령/권한을 소유. page/공통 Dialog/다른 앱 import 변경·새 의존성 없음 |
| 3 데이터/목 | `create-project-store.ts:wait/assertScope/edit`의 snapshot·권한·AbortSignal·version 유지. 고객 왕복1건에서 동일 ID·저장 설정·태그·역할/workspace 복귀 확인. live/API/서버 fallback·DB 변경 N/A |
| 4 상태/비동기 | `canRetry`는 최신 실패 요청만 허용; `run/cancel/stop` 기존 중복·취소/범위 guard 유지. 태그 초안은 편집 phase, 생성 조합은 ticket, 메뉴 의도는 entry/ref로 구분. 일반 저장 version을 외부 범위 변경으로 보지 않음 |
| 5 접근성/웹 UX | 생성 Enter/연속 조합, 메뉴 aria-expanded/Escape/초점, 오래된 메뉴·편집 이벤트를 DOM으로 확인. G22 검색/조건/이력·G24 오류/취소/외부 초점·고객 왕복 재통과. 실제 Tab/OS IME/드래그/반응형은 미실행 |
| 6 주석/정리/보안 | 신규/변경 함수의 한 줄 한글 기능 주석을 책임과 실제 호출로 검토. `finishClose`는 검증된 호출자만 사용하고 effect listener 정리를 유지. microtask는 현재 phase/entry/ticket을 다시 검사. 타입 우회·새 timer/영속 저장·개인정보 로그 없음 |
| 7 검증/인계 | 표적 실패→수정→표적/관련64건, 타입/변경 lint. build/E2E는 산출물·브라우저 제한으로 N/A. 실제 Admin/server 권한·메일/발송·서명은 변경 없음/N/A. 이 기록은 운영 검증이나 사용자 직접 검수 완료가 아님 |

2차 원본·명세·최종 코드 재검토: G21 생성/하위 고객 취소, G22 검색 URL/필터/메뉴, G23 최신 단계 의도/태그 즉시 저장, G24 전체 설정·이름/활동·고객/시간 연결을 대조했다. 최종 수정 뒤 64건 및 diff 검토에서 추가 해결 대상 결함은 발견하지 않았다. 이 판정은 자동·정적 범위이며 무결함·시각 동일성의 선언이 아니다.

### 수명·남은 검증·다음 작업

- 조합 ticket·메뉴 열린 의도·태그 입력은 현재 컴포넌트/편집 메모리다. 닫기/새 편집은 이전 phase/generation을, 새 방문·사용자/workspace/시나리오/Reset은 기존 entry를 무효화한다. microtask는 새 조합·방문에 반영되지 않는다.
- 재시도 가능성은 현재 실패 요청 controller에만 붙는다. 새 요청·취소·이탈은 이전 재시도를 무효화한다. 원래 저장 수명·scope/revision 조회 캐시와 정상 저장 프로젝트/태그·고객은 유지한다. 로그아웃은 업무 데이터 삭제가 아니며 Reset/provider 재생성/새 문서의 기존 초기화 계약을 바꾸지 않았다.
- 후속 웹 표본: Alex owner/studio-a에서 `/app/projects` 생성 제목의 한글 조합/Enter→명시 생성, 보드/표 행 메뉴 연속 토글→Escape, `write-error`의 보드 이동 실패→다른 열 이동/현재 Retry, `/app/projects/studio-a%3Ateam-project-2` 단계 실패→새 단계 선택, 카드 Tags의 추가/이름 취소→재열기→저장 순서. 마지막 의도/같은 ID/외부 초점·오류 안내 유지가 기대 결과다. member/제한 초대는 기존 허용/거부 연결을 표본으로 확인한다.
- 실제 브라우저·OS IME·Tab·드래그/스크롤·320/375px·200%는 사용자 제한으로 미실행이다. 자동 대체로 실기기 가림/입력 순서를 보증하지 않으며 후속 브라우저 단계와 사용자 전체 검수에서 확인해야 한다. 원본 실패/취소/권한/저장 수명·전체 시각 근거는 기존 BP-009/B00/R03/R05/R20 잔여에서 별도 확인한다.
- 새 외부 호출·실제 인증/서버 저장·문서/결제/메일 실행 없음은 코드 변경 범위의 정적 확인이다. 브라우저 네트워크0건의 관찰이 아니다. 검증 산출물·증거·제공 파일·세션 백업은 생성/수정/복원하지 않았다.
- **추가 검토·수정·자동 검증 결과를 로컬 커밋 후 보고하고 정지한다.** B08/BP-009 전체 완료로 바꾸지 않는다. 다음 후보는 B08 **G71 전역 검색·최근 조회**이며 별도 요청 전 시작하지 않는다. 기존 다른 묶음의 브라우저/시각/파일 수신·Office·사용자 검수 대기도 보존한다.

<a id="g21-g24-final-review-20261204"></a>
## G21~G24 개별 커밋 후 묶음 연결 검토 — 2026-12-04

현재 묶음 기준 `f7e35c743d8a605e84686046800805351b33ab99`에서 시작해 G21 `b86a42c69f703d169db6f73fd31cbd2b1e54b790`, G22 `01eb9a39d3e3bb45463eeb9f59ca7d80d1c18d8c`, G23 `2f0c82d5cc6b8e5ef9de14793cebf74e2ea82e77`, G24 `13a2b64e2f55390c113725b2ee9af7c42d010872` 순으로 별도 커밋했다. G24 커밋 후 clean을 확인하고 마지막 연결 검토를 수행했다.

- 기존 `project-client-flow.test.tsx`의 하나의 흐름에 프로젝트 검색+고객 필터와 사용자/workspace 왕복을 보강했다. 고객 생성→고객 고정 프로젝트 생성→이름 저장→보드→검색/고객 필터→단계 이동→태그 생성→표→상세 전체 설정 저장→고객 복귀→다른 workspace/Blair→Alex 복귀에서 같은 ID·이름·태그·단계·요율·종료일·고객 연락처·과거 생성 문구를 확인했다.
- 마지막 자동 검증: `project-client-flow.test.tsx`1+`project-review-entry.test.tsx`3 **4/4(21.78s)**. 기존 생성 알림 소비/보드 scrollLeft DOM 상태, 시간 행→같은 작업 패널→query/hash/state 복귀, 태그 편집 초점도 재확인했다. 실제 스크롤/네이티브 초점의 브라우저 검증은 아니다.
- 실행은 위 G21의 메모리 startVitest 명령에서 파일 목록만 위2개로 지정했다. 검사 보강 파일의 `eslint --no-cache` 및 `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false` 통과. 마지막 src 변경은 테스트뿐이다. 추가 문서 로컬 링크/anchor12개와 `git diff --check`도 확인했다.
- Goal별 당시 현재 자동 검사는 G21 26건, G22 15건, G23 32건, G24 32건이다. store/review/상세/목록 회귀는 여러 Goal에서 중복 실행됐으므로 이 수치를 단순 합산하지 않는다. 과거 다른 날짜/세션의 테스트·브라우저 수치는 이번 결과에 포함하지 않았다.
- 1차 규칙 재검토: page 조립→feature UI/hook→model/store, URL/초안/원본 소유권, 실제 라우터/범위 변경 직후 guard, 저장 version과 contextRevision 구분, AbortSignal·listener·초점 정리를 확인했다. 추가 테스트도 한 줄 한글 기능 주석과 변경 lint를 확인했다.
- 2차 원본/명세/연결 재검토: 이번 직접 열람10흐름48단계/고유39 Screen ID와 G21~G24/R03/R05/R20 소비를 다시 대조했다. 원본 초기 단계/이름 차이·Due 금액·과거 활동·태그의 모달 내 즉시 반영·설정 성공 화면의 종료일 미노출을 확정 정책으로 확대하지 않았다. G24에서 발견한 닫힌 타이머의 조회 조건만 직접 소비 영향으로 보완했고 G32 계산/저장·G71 작업은 진행하지 않았다.
- 공유 저장소/같은 ID/역할·scope·취소/이력과 기존 소비자 검토에서 추가 해결 대상 결함을 발견하지 않았다. 생성 성공은 기존 목 계약의 canonical 보드/새 상세로 새 이동이며 필터 없는 목적지다. 생성 취소 때 출발 query/hash/state를 복원하는 것과 구분한다. 목록/상세의 일반 브라우저 뒤로가기는 각 기존 이력의 문맥을 사용하며 새 탭이 memory 초안을 복원하지 않는다.

### 후속 전체 웹 검수 표본

이번에는 서버를 띄우거나 실제 브라우저를 열지 않았다. 다음 검증 담당자가 확인한 base URL에 아래 경로를 붙인다.

| URL·역할/표본 | 조작 순서 | 기대 결과 |
| --- | --- | --- |
| `/app/clients/studio-a%3Aclient-doe`, Alex owner/studio-a | Add project→제목→취소/다시 생성; 하위 New Client 저장 후 부모 취소도 별도 확인 | 부모 취소는 미저장 프로젝트만 폐기, 저장된 고객은 유지. 생성 성공의 같은 ID가 고객/상세/보드에 표시 |
| `/app/projects?keep=audit#board`, owner/member | New Project/보드 열/전역 New 표본→검색→고객/단계 필터→표/보드→뒤로/앞으로 | 현재 의도·같은 ID·태그/단계 유지. 확정 조건 변경은 무관한 query/hash/state 보존. 일반 생성 성공은 기존 canonical 목적지 |
| `/app/projects/studio-a%3Ateam-project-2` | 단계 메뉴/Escape→재열기, 보드 이동·키보드 대안, 태그 추가/이름/연결 해제 | 같은 프로젝트 변경·양쪽 건수, 저장된 태그 연결 유지; Proposal Sent/Contract Signed로 실제 발송/서명 없음 |
| 같은 상세 `?tab=Settings` 및 `?tab=Time+Tracking` | 이름 취소/Save, 종료일Feb21·지우기·저장, 이름/설정 동시 편집→충돌/Reload, 기존 시간 작업 열기/닫기 | 전체 설정 원자 저장·고객/목록 이름 일치, 과거 시간/활동·query/hash/state 유지, 최신 저장 덮어쓰기 없음 |
| 위 화면 normal/write-error/slow/read-error | 실패/재시도·중복 클릭·대기 취소·새 이력·사용자/workspace/Reset 후 재진입 | 이전 요청/이벤트가 새 범위를 바꾸지 않음, 입력/저장 원본의 계약 구분. 일회 실패는 shared store 단위이며 활성 다른 소비자와의 순서도 관찰 |
| 기존 제한 초대의 허용 프로젝트 | 직접 URL·목록·고객/문서/팀 연결 확인 | 기존 배정 ID/권한 경계 유지. 숨김만으로 서버 권한 검증 완료로 판정하지 않음 |

### 남은 상태·수명·다음 작업

- 구현 결함: 각 RESULT의 재현된 대상 결함은 수정·자동 검증했다. 구현 누락으로 기존 기능을 중복 등록하지 않았다. 원본 미수록 lifecycle·옵션/예산/원가/수익성은 구현하지 않았다.
- 시각/실행 부족: 실제 Tab·OS IME·드래그·스크롤/가림·native 모달/달력·320/375px·200%·원본 폰트/간격/색은 미실행 또는 정확한 근거 부족이다. BP-009/B00 및 기존 R03/R05/R20 잔여에서 후속 브라우저/자료 확인이 필요하다. 전체 시각 동일성 미선언.
- 원본 근거: local PNG 직접 관찰과 기존 날짜 있는 보관/공식 문서 기록은 분리한다. 이번 새 보관본/외부 자료 확보 없음. 원본의 저장 수명·권한·실제 문서/메일 효과·실패/취소 정책을 현재 목으로 확정하지 않는다.
- 수용한 목 차이: 명시 Cancel·충돌 안내·키보드 이동·검증·안전한 초기 단계/타이머 조회/단일 store 실패 규칙·고정 표본과 현재 저장 원본의 연결은 각 Goal에서 구분했다.
- 초안/선택/안내/조합/예약 초점은 현재 방문/편집 메모리, 저장 요청은 snapshot+AbortSignal, 조회는 scope/revision/version의 캐시다. 이름/설정 같은 폼의 프로젝트 시나리오 변경은 초안 보존·요청/조합 폐기이며 나머지 화면/새 방문/닫기 조건은 각 RESULT대로 구분한다. 프로젝트·고객·태그·팀·기존 시간/문서는 workspace 원본으로 로그아웃과 Reset을 구분한다. Reset·provider 재생성·새 문서/탭은 기존 초기화 계약이다.
- 실제 API/서버 저장·메일·문서 발송/서명·PDF/결제·배포는 수행하지 않았다. 정상 저장 고객/팀/회사/브랜딩/작업/시간/문서 값을 과거 캡처에 맞춰 재설정하지 않았다.
- 산출물: startVitest/tsc/lint의 캐시/출력 설정을 확인하고 메모리/표준출력만 사용했다. 기존 node_modules/.vite(2026-11-20), .vite-temp/dist(2026-11-23)는 읽기 확인만 했고 변경/삭제/복원하지 않았다. 증거·제공 파일·codex_session 변경 없음.
- **현재 한 묶음의 코드 보완·자동 검증·자체 검토·로컬 커밋 기록을 마치고 보고 후 정지한다.** 브라우저·원본 시각·사용자 직접 검수 및 B01~B07/G19~G20·G06 파일 수신/Office 잔여는 대기다. B08/BP-009 전체 완료가 아니다.
- EXECUTION_PLAN의 다음 후보는 **B08 [G71]**이다. 이번에는 시작하지 않으며 사용자의 다음 요청을 기다린다. 전체 잔여 보완→후속 브라우저→사용자 전체 직접 검수→발견 보완/재확인 뒤에만 요구사항·기능 명세·DB/API 설계 단계로 넘어간다.


<a id="g24-batch-20261204"></a>
## B08 G21~G24 중 G24 현재 보완 — 2026-12-04

기준 HEAD `2f0c82d5cc6b8e5ef9de14793cebf74e2ea82e77`, main/clean. G21 `b86a42c6`·G22 `01eb9a39`·G23 `2f0c82d5`와 이전 고객/초대/인증/회사 보완을 보존한다. 이번은 상세/이름/설정과 실제 연결만 보완했다. 코드·자동 검증·두 기준 자체 검토 수행과 실제 브라우저·원본 시각·사용자 직접 검수 대기를 구분한다. G24/B08/BP-009 전체 완료가 아니다.

### 발견·수정과 수용 기준

- 구현 결함 D01: 이름 Cancel 직후 이전 form submit이 저장될 수 있었다. 편집 phase와 현재 방문을 검사하고 닫기/재열기·성공 후 이전 입력/제출/Cancel을 거부한다.
- D02: 이름 종료의 RAF 및 시나리오 변경의 자동 초점이 고객 링크 등 외부 초점을 빼앗았다. 편집 진입별 초점을 한 번 처리하고 제거되는 폼이 가진 초점만 연필로 돌린다. 실패도 입력/폼이 가진 초점만 복구하며 오류 aria 연결을 유지한다.
- D03: 실제 라우터 이동 직후 이전 탭/설정 Cancel이 새 URL을 덮었다. 상세 이동/완료에 useProjectEntry를 적용하고 query/hash/state를 보존한다. 별칭을 전체 정규화하지 않으며 객체 ID의 대소문자/인코딩은 보존한다.
- D04: 설정 취소/Reload 전 입력·저장·조합 종료의 수명을 분리했다. 같은 틱 compositionend→Enter 및 다음 조합을 격리한다. 명시 Save Changes의 전체 snapshot·revision 충돌·실패 후 초안 보존은 기존 계약이다.
- D05: 이탈·scope 교체 뒤 이전 안내/시간 행 이벤트가 새 안내나 작업 진입을 만들 수 있었다. pages/projects의 현재 방문과 안내 번호를 검사한다. 기존 TaskBoard/Time/Invoices/Proposals/Contracts/Team 연결은 계속 실제 구현을 소비한다.
- D06: 첫 이름 저장 안내의 이전 Dismiss가 다음 저장 안내를 닫았다. 안내 번호를 구분하고 과거 방문/안내 이벤트를 거부한다.
- D07: 날짜 X·충돌 Reload 버튼이 제거된 뒤 초점이 body로 유실됐다. 실제로 그 제어가 가진 초점만 해당 날짜/Project Title로 옮긴다. 이전 단계에서 거부한 입력은 초점 이동도 하지 않는다.
- D08(직접 소비 영향): 닫혔고 실행도 없는 전역 TimerTracker가 별도 QueryScope에서 프로젝트를 읽어 read-error 1회를 먼저 소비했다. useProjects(enabled=true)의 기본 계약은 유지하고 타이머의 열린 팝오버 또는 실행 표시가 필요할 때만 조회한다. 타이머 계산/실행/저장 본문은 재작업하지 않았다. 실제 열린 다른 소비자와 공유되는 1회 실패는 여전히 store 단위이며 화면별 실패 정책을 새로 만들지 않았다.
- 모델·store의 제목1~200자/동명 허용, 설명0~4000자 문자열, USD Hourly Rate 0~9,999,999.99/소수2자리, optional ISO 날짜1900~9999·같은 날 허용·역전 거부, 전체 원자 저장·revision 충돌은 교체하지 않았다. 요율 변경은 과거 시간의 기록 요율/금액·문서·결제를 바꾸지 않는다.

### 직접 열람 원본과 차이

로컬 원본 PNG를 메모리로 직접 본 3흐름14단계이며 Goal 내 고유 Screen ID는12개다. ANALYSIS/G24/R05와 최종 코드를 다시 대조했다. 2880×1800 이미지/메타데이터1440×900은 실제 viewport/DPR·촬영일·제품 버전을 확정하지 않는다. 로컬 자료가 있어 MCP 추가 조회·새 보관본/공식 자료 조회는 하지 않았다.

- Project detail: 01 `sc_3ade80505ba3458cb239c839815b3750`; 02 `sc_adeac0011d87480980cfd58e53e4d751`; 03 `sc_8557a3e41edc402a8ebdf39022ee8d44`; 04 `sc_995163a7f1db42968cbc2e3906ddcbe5`; 05 `sc_468c2bc67b614813b0ac89ab5b72b018`; 06 `sc_b07eafa421cb44f3aa1081d935d5d1a3`
- Project detail/Editing project name: 01 `sc_adeac0011d87480980cfd58e53e4d751`; 02 `sc_d747ce9796af4df4ad638f846101a787`; 03 `sc_1b1289ac3d2e4d0bb282944177f0a21f`; 04 `sc_c05fe23fb7df4c13a42b5571729f0b25`
- Project detail/Editing project settings: 01 `sc_b07eafa421cb44f3aa1081d935d5d1a3`; 02 `sc_7db8a8c40f884b6190e313b59982d139`; 03 `sc_1c16855a408d4a3b882a3437563ec0cd`; 04 `sc_64dc2598400849a39fef6452cbd49a62`

중복: 상세02=이름01=G21 고객 생성04=G23 status01; 상세06=설정01; 상세01=G22 list01=G23 tag09. 묶음 전체는 **10흐름48단계/고유39 Screen ID**다.
관찰: 상세6탭·작업/문서 빈 개요·생성 활동, 이후 Tasks/시간7초+1시간·합계1.00Hours/$20.04·Team 안내·설정 카드. 이름 Save 뒤 헤더는 Studio가 붙고 과거 생성 활동은 이전 이름이다. 설정02는 제목이 앞 캡처와 다르며 종료일Feb21 및 X가03에 나타나고04는 Overview 성공 안내다. 마지막 화면에 종료일은 없어 실제 저장값 재조회 증거는 아니다.
목 정책/접근성: 명시 취소·충돌·입력 검증·IME/초점·과거 시간 요율 해석·목 저장 수명은 원본 확정 규칙이 아니다. 현재 작업/문서 데이터와 가상 Alex/실제 company·project ID를 과거 캡처의 Joe Doe/고정 수치로 바꾸지 않았다.
시각 차이/근거 잔여: 제목 길이/아바타·Cancel/검증 안내는 현재 목/접근성 차이이며 원본의 폰트·입력 폭·카드/탭 간격·버튼색·그림자·스크롤/달력 내부는 정밀 동일성 미확인이다. 없는 Payment Type/통화 옵션, 자동화/메일/Preview/lifecycle·실제 리마인더를 창작하지 않았다. 과거 공식 설명의 자동 저장을 캡처의 명시 Save로 소급하지 않았다.

### 현재 자동 검증과 실패 이력

[G21에 기록한 메모리 startVitest 명령](G21_RESULT.md#g21-batch-20261204)을 파일 목록만 바꾸어 사용했다. config:false/cache:false/fsModuleCache:false, optimizer/coverage disabled, NODE_DISABLE_COMPILE_CACHE=1/JITI_CACHE=false/JITI_FS_CACHE=false. setupPreviewApp의 StrictMode와 showModal/matchMedia 대체는 DOM 검증이다. 브라우저·빌드·보고서·스크린샷·다운로드는 실행/생성하지 않았다.

- 첫 재현3건은 모두 실패(3fail/7skip,10.89s): 취소한 이름 저장·외부 초점·이동 직후 이전 탭. 첫 수정 후 상세10+설정모델2 **12/12(28.46s)**.
- 중간 실행의 최종 stdout을 확보하지 못한 결과는 통과 수치로 사용하지 않는다.
- 추가 초점/안내 검토4건은 모두 실패(4fail/11skip,14.29s): 시나리오 초점·이전 알림 닫기·날짜/Reload 초점. 수정 후 상세15+연결review3+설정모델2 **20/20(45.12s)**.
- lint 첫 실행의 effect 의존성 경고4건을 안정된 isCurrent 참조로 수정했다. 날짜 변경의 허용 결과를 초점 처리와 연결한 뒤 관련4건 **4pass/11skip(16.06s)**, 변경 lint 경고0.
- 별칭/없는 ID/조회 오류 검사는 1fail+모델2pass(13.65s), 대기 방식 보정 후1fail(13.38s), 좁힌 진단 기대값에서도1fail(12.73s)로 재현했다. 지연 문제로 판정하지 않고 닫힌 타이머의 별도 프로젝트 조회/일회 실패 소비를 추적했다. D08 수정 후 해당1건 **1pass/15skip(12.35s)**.
- D08 영향의 `time-entry.test.tsx`4건+`project-store.test.ts`7건 **11/11(32.80s)**. 활성/정지 타이머·닫기/이동·동일 작업 ID·실패 재시도·저장 시간 유지와 store의 취소/권한/원자 저장을 확인했다.
- 현재 **고유32건**(상세16+review3+설정모델2+타이머4+store7). 부분 재실행을 중복 합산하지 않는다. `project-settings.test.ts`는 최대요율·불완전 소수·공백도 검사했다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, 변경10개 src에 `node node_modules/eslint/bin/eslint.js <변경 파일> --no-cache`, `git diff --check` 통과. 기존 Browserslist 오래된 데이터 경고는 보존한다. 잘못된 추정 파일 경로/PowerShell glob 읽기는 실제 경로로 정정했고 검증 성공으로 계산하지 않았다.

### FRONT_AGENT 규칙 검토와 최종 재검토

| 체크리스트 | 코드 위치·준수 근거 |
| --- | --- |
| 범위·출처·수용 기준 | 위14단계, D01~D08와 아래 후속 표본. 미수록 옵션/정책 확장 없음. 원본·목·미실행 분리 |
| 구조·import | pages/projects는 Task/Time/문서 조립, ProjectDetail은 탭/안내, NameEditor/SettingsForm은 초안, useProjectAction/Entry는 요청/방문, model/store는 검증·원자 변경. feature→실제 router 구현 import 없음 |
| 상태·데이터·권한 | URL의 탭/복귀, 폼의 draft/phase, Query의 scope/revision/version/gcTime0, store의 ID/revision 원본 분리. 명령 assertScope에서 제한 초대 쓰기 거부. 데이터 모드·seed·다른 workspace 정책 유지 |
| 요청·snapshot | submit 당시 이름/설정/revision 고정·동일 명령 중복 방지·AbortSignal·실제 key/runtime/contextRevision. 성공 version과 외부 scope 교체 구분. cancel/reload/새 방문·StrictMode·충돌/재시도 DOM/store 검증 |
| 정리·초점·접근성 | 무관리 RAF 제거, phase별 microtask guard, effect 방문 정리. label/오류 aria·IME·끝 날짜 X·Reload·외부 초점 검사. 실제 Tab/OS IME/네이티브 달력/모달/반응형은 대기 |
| 주석·보안·품질 | 신규/동작 변경 함수의 한 줄 한글 기능 책임 주석을 실제 상태·분기와 대조. 타입/lint 통과. 개인정보 로그·실 API fallback·새 의존성·Admin/BE 변경 N/A(없음) |
| 성능·소비자 | 사용하지 않는 닫힌 타이머 조회를 줄이고 필요한 경우만 활성화. 규모 부하 측정 N/A(범위 밖). 기존 실행/저장4건과 프로젝트store7건으로 직접 영향 확인 |
| 검증·인계 | 변경 자동 검사와 실패/재실행을 위에 분리. build/E2E/실 네트워크 관찰은 산출물/브라우저 제한 때문에 미실행. 문서 링크·diff 확인 |

최종 원본/명세·코드·연결 검토에서 이름/설정 취소·query/state·충돌·날짜·시간 snapshot·안내 수명을 다시 확인했다. 재현된 대상 결함은 수정했고, 아래 미확인 외에 남긴 해결 가능한 결함은 없다. 타입/lint/DOM을 사용자 검수나 서버 저장·브라우저 네트워크0건으로 표현하지 않는다.

### 저장 수명과 후속 웹 확인

- 이름/설정 초안은 현재 컴포넌트/방문 메모리다. 같은 탭 재선택은 유지, 다른 탭/새 이력/이탈/사용자·workspace·Reset은 폐기한다. 같은 폼의 프로젝트 오류 시나리오 변경은 기존 초안을 보존하되 이전 요청·조합을 무효화한다. Cancel/Reload의 phase를 구분하며 실패는 초안 보존, Reload는 명시적으로 최신 원본을 읽는다.
- 안내·초점 의도·조합은 현재 방문/편집 번호만 유효하다. 저장 프로젝트/태그·회사/고객 ID는 workspace 메모리 원본으로 로그아웃/재로그인에 유지하고 Reset·provider 재생성·새 문서/탭에서 기존 seed 정책으로 초기화한다. URL/history의 query/hash/state는 유지 계약에 따라 보존하지만 새 탭의 memory draft 복원은 없다.
- 확인된 개발 base에 `/app/projects/studio-a%3Ateam-project-2?source=audit#detail`, `?tab=Settings`, `?tab=Time+Tracking`을 붙인다. 이번 서버 가동·브라우저 URL 확인은 하지 않았다.
- Alex owner/Blair member: 이름 입력→취소→재열기→Save, 설정 종료일Feb21→지우기→Save→재진입. 목록/고객의 동일 ID 이름과 설정만 갱신되고 과거 생성 문구·시간7초/1시간 금액은 유지돼야 한다.
- slow 중 이탈/같은 경로 새 이력/workspace/Reset, write-error 뒤 재시도, 이름과 설정 동시 편집의 충돌→Reload를 확인한다. 이전 저장/취소는 새 방문을 바꾸지 않고 제거되는 제어의 초점만 복귀해야 한다.
- 설정/Time/Tasks/Invoices/Team 탭 왕복·시간 행 작업 패널 닫기·이메일 안내 닫기·외부 초점 보존을 확인한다. 제한 초대는 기존 허용 프로젝트와 제한 화면/명령 경계를 유지한다.
- 미확인 이유/영향/조건: 실제 Tab·OS IME·드래그·scroll/sticky·320/375px·200%·달력/네이티브 모달은 브라우저 미실행→후속 브라우저 묶음 필요. 정확한 CSS/옵션/lifecycle/요율 상속·리마인더/외부 가시성은 원본 근거 부족→R05/B00/BP-009의 추가 자료 필요. 실제 사용자 검수는 전체 잔여 보완·후속 브라우저 뒤 사용자의 직접 조작/재확인 필요.
- 실제 고객·문서·초대·메일·결제·서명·서버 저장은 발생하지 않는다. 과거 고정 지표에 맞춰 현재 작업/팀/문서 원본을 지우지 않았다. 다음은 묶음 연결 검토 후 보고·정지이며 G71 이후는 별도 요청 대기다.


최신 연결 검증: [G27](G27_RESULT.md)에서 단위87·전체 개발/빌드143개씩과 G18~G27 단일 사용자 흐름을 확인했다. 프로젝트/작업/하위/댓글 연결 대기는 이 범위에서 해소했다. 아래는 해당 Goal 당시 실행 기록이며 원본·시각·환경 대기는 유지한다.

상태: 관찰 범위 목 구현·두 차례 검토·현재 검증; 작업 연결/자료·시각·환경 대기. 실제 서비스/연동 완료가 아니다.

## 범위·선행 근거

HEAD `cef07f2f` G23 이후 깨끗한 상태에서 시작했다. 기존 5173을 보존하고 G21 프로젝트 ID/원본, G23 단계·태그·메뉴와 공통 셸을 재사용했다. [R05 결과](R05_RESULT.md)에 상세·이름·설정 소비 분석을 먼저 기록했다. G01~G23의 자료/시각/환경 대기를 자동 해소하지 않았다.

확인일 기준 2026-11-21(실행 로그는 21~22일), App bonsai-web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`. 신규 MCP3flow14screen, 연결 ANALYSIS4/5/8절과 실제 PNG14개를 직접 확인했다. 카탈로그 Latest/2146은 G18 앱 조회 기록 재사용이며 신규 버전 조회가 아니다. 촬영일·제품 빌드·원본 viewport/DPR은 미확인.

| 원본 Flow | 단계·Screen ID |
| --- | --- |
| Project detail `669a7507-38b3-41aa-89a2-146530c42240` | 01: `sc_3ade80505ba3458cb239c839815b3750`<br>02: `sc_adeac0011d87480980cfd58e53e4d751`<br>03: `sc_8557a3e41edc402a8ebdf39022ee8d44`<br>04: `sc_995163a7f1db42968cbc2e3906ddcbe5`<br>05: `sc_468c2bc67b614813b0ac89ab5b72b018`<br>06: `sc_b07eafa421cb44f3aa1081d935d5d1a3` |
| Editing project name `436bff56-c6be-434a-97e4-1fa7b2526a91` | 01: `sc_adeac0011d87480980cfd58e53e4d751`<br>02: `sc_d747ce9796af4df4ad638f846101a787`<br>03: `sc_1b1289ac3d2e4d0bb282944177f0a21f`<br>04: `sc_c05fe23fb7df4c13a42b5571729f0b25` |
| Editing project settings `bca79d2d-7b8e-4f84-b35d-18adaec2cd06` | 01: `sc_b07eafa421cb44f3aa1081d935d5d1a3`<br>02: `sc_7db8a8c40f884b6190e313b59982d139`<br>03: `sc_1c16855a408d4a3b882a3437563ec0cd`<br>04: `sc_64dc2598400849a39fef6452cbd49a62` |

MCP lifecycle 검색은 관련도 완화 결과4개를 반환했으며 로컬 Screen ID 분류상 고객 포털/랜딩/CRM/초대였다. 결과 이미지는 신규 직접 관찰하지 않았고 실행 근거로 채택하지 않았다. 카탈로그 전체에 자료가 없다고 결론내리지 않는다. 완료/보관/삭제의 실행·권한·문서 영향은 R05 별도 배정 대기다.

## 구현·소유권·상태 수명

- `/app/projects/:id?tab=Overview|Invoices|Tasks|Time+Tracking|Team|Settings`의 실제 URL 이력과 공통 헤더를 분리했다. 제목·고객·단계·태그·멤버는 기존 ProjectStore/ClientStore/TeamStore ID를 사용한다. 보드/표/고객 상세/G17 초대 선택지의 이름을 같은 원본에서 갱신한다.
- ProjectNameEditor는 제목만 Save, SettingsForm은 제목·요율·설명·시작/종료일·알림을 함께 Save Changes하고 Overview로 이동한다. 양쪽 초안·revision은 독립이다. 실패는 입력 보존/재시도, 충돌은 명시적 Reload saved values 또는 취소·재진입을 제공한다. 다른 탭/경로·Escape/Cancel은 미저장 초안과 진행 중 저장을 취소한다.
- 저장 직후 재조회가 늦어도 새 편집은 접근 검증된 현재 원본에서 시작한다. 기존 편집 초안은 자동 덮어쓰지 않아 오래된 revision 충돌을 유지한다. 계정/workspace/revision/Reset/이탈 뒤 응답은 폐기한다.
- 이름1~200자/동명 허용, 설명0~4000자 문자열, USD Hourly Rate만 관찰 선택지. 요율0~9,999,999.99/소수2자리까지 minor-unit 정수 변환. optional ISO 업무일1900~9999, 같은 날 허용·역전 거부. 시작/종료 지우기와 저장 후 재진입을 검증했다. description Markdown은 안내·문자열 보존이며 HTML/외부 렌더러를 실행하지 않는다.
- 시간 예시는 같은 프로젝트에 초7/3600, 기록 요율2000minor, 기록 금액4/2000minor를 분리했다. 1.00Hours와 $20.04는 별개 집계다. $20.00 행은 기록 당시 요율로 해석한 목 가정이며 실제 청구 정책이 아니다. 현재 요율을 바꿔도 과거 기록은 보존한다. 멤버별 집계는 각 멤버 ID의 기록만 합산한다. This Week는 목 기준일 2024-02-06이 속한 주의 고정 기록을 가리키며 현재 실제 주 지표가 아니다.
- Team은 가입 완료 멤버 중 project.memberIds/배정 프로젝트/전체 프로젝트 접근으로 조회한다. +/See Details는 기존 workspace Team으로 인계(프로젝트 사전 선택 없음). 멤버 제거·시간 추가/청구·문서·메일·자동화는 미제공 안내/복귀다.
- G18 Collaborator의 제한된 탭과 기존 기록 snapshot은 유지했다. 설정·재무·문서 권한은 추가하지 않았다. G24 owner 시간 예시와 G18의 당시 요약은 서로 다른 관찰 snapshot이며 통합 완료로 쓰지 않는다. 작업/시간 연결의 실제 공통 소비는 G25~G27에서 다시 검증한다.
- Tasks는 동일 projectId의 URL 문맥까지만 연결하고 G25 실제 보드·생성은 대기다. 개요 작업 요약/활동 역시 G25/G27에서 같은 작업 원본을 연결한다. 이름/설정 변경 때문에 원본 캡처에 섞인 작업 보관/완료 이벤트를 꾸미지 않았다. 생성 활동의 옛 이름은 snapshot으로 보존한다.
- 저장 원본은 탭 메모리. 뒤로/앞으로·동일 탭 로그아웃 후 복귀는 유지, 새로고침/새 탭/Reset은 인증과 seed 초기화. 실제 영속화가 아니다.

## 두 차례 검토·수정

1차 코드·화면·브라우저 검토에서 다음을 발견했다.

1. 헤더와 설정 폼의 동일 location.key를 React 형제 key로 사용해 저장/탭 이동 후 헤더가 중복됐다. 역할별 접두어를 붙여 수정했다. 최초 dev5/9의 console 오류도 이 결함과 연결된다.
2. 목록 접근성 이름은 단계까지 포함하는데 제목만 지정한 검사 locator가 실패했다. 실제 링크 이름을 확인해 수정했다.
3. 첫 캡처는 탭 클릭 후 실제 선택을 기다리지 않아 이전 화면을 찍었다. aria-current와 목적지 내용 준비를 기다리도록 수정하고 최초 캡처/실패 로그를 보존했다.
4. 시간 제목과 설명이 공통 flex 규칙 때문에 가로로 놓였다. 해당 섹션만 세로로 보정했다. 요율 이중 테두리, 헤더 높이, 날짜/폼 배치를 원본과 대조했다. 멤버별 시간 집계는 해당 ID로 분리했다.

2차 재검토에서 빠른 저장→재진입의 실제 결함을 추가 수정했다. 종료일을 지워 저장한 뒤 바로 Settings를 열면 지연 조회의 옛 project props로 초안이 만들어졌다. 새 초안 초기값/이름 편집 시작은 현재 저장소를 읽도록 바꿨다. 조회 지연 자체를 제거하거나 검사에 임의 지연을 더하지 않았다. 저장/탭 전환 완료 전 뒤로 이동하던 검사 절차도 실제 선택 상태를 기다리게 했다.

빌드 회귀에서 G23 좁은 메뉴가 늦게 도착한 resize로 즉시 닫히는 결함을 추가 재현했다. 이전 G23 수정은 scroll의 실제 버튼 위치만 비교했고 resize는 무조건 닫았다. 메뉴를 열 때 viewport도 함께 기록하고 위치/크기가 실제 달라진 경우에만 닫도록 수정했다. 메뉴 열린 뒤 변화 없는 resize 이벤트를 보내는 회귀를 기존 실제 키보드 시나리오에 추가했다. 최초 build15/16과 수정 후 최종 개발/빌드16/16을 구분한다.

현재 검증은 제목 cancel/Save/실패/더블클릭/목록·이력, 전체 설정 validation/실패 보존/충돌/Reload/저장·종료일 삭제 재진입, 느린 저장 취소, URL탭/새로고침/실제 뒤로, Team 인계, 시간 원본 보존,320폭/긴 한국어/합성IME를 포함한다. G21 생성·G22 조회·G23 변경을 함께 회귀 검토했다. 원본 미수록과 목 정책은 완료로 합치지 않는다.

엔지니어링 검토 적용: 표시/초안/hook/저장 모델 책임과 import 방향·구독 정리를 확인했다. 신규 의존성/앱 간 import/실제 adapter/Admin 변경은 없어 관련 항목은 N/A다. description은 HTML로 실행하지 않으며 실제 비밀 값·계정은 사용하지 않는다. 원본 날짜 선택기 내부·실제 IME·보조기술은 별도 환경 대기로 남긴다.

## 실제 실행·실패와 재검증

FE/user-web, Node24.18.0 / pnpm8.14.1. `eval "$(fnm env --shell zsh)" && fnm use 24.18.0`, `corepack pnpm typecheck`, `lint`, `test`, `build`. 최종 타입/lint/build 통과, 단위20파일77/77. 기존 bundle500kB 경고 유지.

- 최초 root에서 `corepack pnpm --dir ... typecheck`는 pnpm12.21.0이 선택돼 요구8.14.1 불일치로 실행 실패했다. FE/user-web cwd로 바로잡았다. `typecheck-first.log` 보존.
- 최초 lint는 컴포넌트 파일의 tabs 상수 export가 Fast Refresh 규칙 위반이었다. 모델 파일로 옮겼다. 최초/수정 로그 보존.
- `unit-first/final/verified/final2` 모두77개 통과. 첫 dev9개5통과4실패, 두 번째/세 번째 G24각5개4통과1실패, 첫 통합 dev16개15통과1실패를 각각 보존한다. 수정 후 G24단독과 통합 개발/빌드는 아래 현재 결과이며 최초 성공으로 합쳐 쓰지 않는다.
- 브라우저 명령: `PLAYWRIGHT_JSON_OUTPUT_FILE=/tmp/onehandsales-g18-g27/G24/<run>.json caffeinate -i corepack pnpm exec playwright test tests/e2e/project-creation.spec.ts tests/e2e/project-views.spec.ts tests/e2e/project-stage-tags.spec.ts tests/e2e/project-settings.spec.ts --workers=2 --reporter=list,json --output=/tmp/onehandsales-g18-g27/G24/<run>`. 빌드는 `-c playwright.preview.config.ts`. 단독 재실행은 project-settings만. 최종 파일 접미사는 final2이며 초기 build-browser 15/16 실패도 보존한다. 개발5175/빌드4175, 실제 미리보기5173.
- 차단/가로채기 없이 request/response/requestfailed/socket/console을 관찰했다. 정적 자산 GET도 전체 요청에 포함하며 API와 구분한다.
- `dev-first`: 통과 5, 실패 4; 전체 요청 20366, API/외부 위반 0, 실패 요청 0, console/page 오류 18.
- `dev-second`: 통과 4, 실패 1; 전체 요청 11107, API/외부 위반 0, 실패 요청 0, console/page 오류 0.
- `dev-third`: 통과 4, 실패 1; 전체 요청 11107, API/외부 위반 0, 실패 요청 0, console/page 오류 0.
- `dev-final`: 통과 15, 실패 1; 전체 요청 38873, API/외부 위반 0, 실패 요청 0, console/page 오류 0.
- `dev-fix-reentry`: 통과 5, 실패 0; 전체 요청 11107, API/외부 위반 0, 실패 요청 0, console/page 오류 0.
- `dev-verified`: 통과 16, 실패 0; 전체 요청 38873, API/외부 위반 0, 실패 요청 0, console/page 오류 0.
- `build-browser`: 통과 15, 실패 1; 전체 요청 238, API/외부 위반 0, 실패 요청 0, console/page 오류 0.
- `dev-final2`: 통과 16, 실패 0; 전체 요청 38877, API/외부 위반 0, 실패 요청 0, console/page 오류 0.
- `build-final2-browser`: 통과 16, 실패 0; 전체 요청 250, API/외부 위반 0, 실패 요청 0, console/page 오류 0.

최종 캡처16개+별도좁은footer1개는 API/외부·실패 요청·console 오류0. 장애 시나리오는 normal로 복원했다. 실제 OS IME·보조기술·Safari/Firefox/실기기는 실행 환경·도구 미구성으로 대기이며 합성IME/Chromium을 대체 검증으로 쓰지 않는다.

## 시각 비교·임시 자료·잔여

원본: `bonsai_analysis/flows/Project detail/screens`, `Editing project name/screens`, `Editing project settings/screens`. 2880×1800을 MCP표시1440×900에 맞춰 정규화했다. 원본 실제 viewport/DPR 확정이 아니다. 실제 Chromium1440×900/DPR1, 설정 중간 화면 scroll194, narrow320×600. URL·scroll·계산된 글꼴/크기/경계는 capture-report에 기록했다.

`/tmp/onehandsales-g18-g27/G24/`에 MCP/검색 JSON, source14개, captures14대응+좁은3개, comparisons/side-by-side·diff·review, capture.mjs/report, 최초 실패와 각 명령 로그/JSON/trace를 임시 보관한다. `_evidence`나 삭제된 RESULTS/evidence는 만들지 않았다. 비교14개를 직접 검토했지만 detail03은 G25 Tasks 인계 화면이므로 전체 시각 완료가 아니다.

남은 차이: 가상 멤버 이름/아바타·고정시각, seed3개와 원본2개, G25작업/G27활동·통합시간 snapshot, 폰트/아이콘/세로간격 미세 차이, OSselect/date picker·접근성 focus/Cancel 추가, 안내 높이, preview 도구. 날짜 내부 달력·원본 모바일·다른 청구유형/통화·리마인더 실제 발송·과거시간 소급청구·lifecycle/역할별포털은 미확인. 서버 메모이며 실제API/Backend로 확대하지 않았다.

## 5173 확인 순서

1. `http://127.0.0.1:5173/app/projects` → Continue as Alex → Design Project → 연필 → 제목 입력/Cancel/Save → 뒤로/목록/표에서 같은 이름 확인.
2. Settings → 제목·요율·설명·시작/종료·Reminder → Save Changes → Overview → 즉시 Settings 재진입 → 값 확인 → End Date지우기/저장/재진입.
3. preview controls write-error/slow로 실패 초안 보존·재시도·취소 확인 후 normal. 설정 초안을 남기고 헤더 이름을 저장한 뒤 전체 Save하면 충돌을 확인하고 Reload saved values.
4. Time Tracking → 7초/1시간·1.00Hours/$20.04, 펼침/닫힘 확인. Team → 기존 팀 초대 인계→뒤로. Tasks는 G25전 인계 화면이다.
5.320폭/키보드/Escape/뒤로·앞으로 확인. 새로고침은 seed와 가상 로그인을 초기화한다.

개별 로컬 커밋 후 G25로 이어간다. push/배포/G28 없음. [연속 결과](G18_G27_RESULT.md).

### G25 연결·회귀

[G25 결과](G25_RESULT.md)에서 Tasks sidebar/이전pending경로·대시보드Add task를 실제보드/패널로 연결하고 프로젝트Overview/Tasks/TimeTracking과 제한협업자도 같은taskId를 사용한다. G18 과거최소작업/시간snapshot은 현재공통원본으로 대체됐으며 원본시점차이는 기록했다. 개발/빌드26개씩 현재검증, 금액/설정권한은 확장하지 않았다. G26하위작업/G27활동·자료/시각/환경 대기는 유지한다.

### G27 최종 연결·회귀

[G27 결과](G27_RESULT.md)의 전체 회귀와 단일 연결 시나리오에서 같은 고객/필드/이미지/프로젝트/초대/작업/하위/댓글 ID를 확인했다. G26 활동 높이·스크롤은 G27에서15원본 상태를 재캡처/비교했다. 최초 실패와 당시 수치는 위에 보존한다. 현재 전체 검사143개씩 통과가 미수록 원본/서버 정책·시각 동일성·실제 OS 환경 완료를 뜻하지 않는다.

## 2026-11-22 G28 연결 회귀

[G28 결과](G28_RESULT.md)에서 상태 UI를 native select에서 원본 메뉴/정의 설정으로 보완했다. 동일 작업/하위/댓글 ID와 과거 활동 표시명 snapshot, 완료 의미·시간 불변을 검증한다. 공통 mutation 재시도 중 오류/버튼 유지로 더블클릭의 backdrop 닫힘을 수정했다. 이번 실제 전체 검사/재실행 결과는 G28에 기록하며 위 과거 실행 결과를 덮지 않는다. 기존 자료·시각·환경 대기는 유지한다.

## 2026-11-22 G29 연결 회귀

[G29 결과](G29_RESULT.md)에서 같은 Task ID의 완료→보관/삭제, 전체·프로젝트·개요·Dashboard 제외와 기록 시간 보존을 대조했다. 하위/댓글/늦은 변경·협업자 접근과 기존 상태 정의를 함께 검증한다. 이번 명령/실패·재실행은 G29 결과에 기록하며 위 과거 검사 수치·미수록/시각/환경 대기를 덮지 않는다.


<a id="g24-r4-recheck"></a>
## G24 R4 재대조·보완 — 2026-11-27 KST

시작 HEAD `70ca7233`(G23). 아래가 이번 실행 결과이며 앞선 브라우저/픽셀 완료 체크는 과거 기록이다. **부분 완료**: 확인한 동작 결함을 수정하고 로컬 검증을 수행했지만 원본 동일성과 실제 브라우저는 미검증이다. 작은 시각 차이도 동일 재현 완료로 처리하지 않는다.

### 네 기준과 원본 대응

- FRONT_AGENT README·ENGINEERING_REVIEW_CHECKLIST·목 우선/상태/아키텍처/테스트·주석·접근성 기준을 재대조했다. feature UI→기존 hook→mock store 경계, 명시적 초안·revision·이탈 abort, 같은 ID 소비를 유지한다.
- G24 최신 명세와 R05 소비 결정을 확인했다. 선행 G21(R03)·G22/G23(R20/R05) 결과를 연결했다. R05 전체 완료를 선언하지 않는다.
- 코드 영향은 ProjectDetail/Header/NameEditor/SettingsForm/DateField·설정 검증 모델·프로젝트 CSS다. SettingsError는 기존 검증의 입력 위치만 덧붙이며 store 규칙을 새로 만들지 않는다. G21·G23 DOM 재시도 도우미는 act 바깥 갱신 경고를 없애도록 조정하고 두 Goal을 다시 실행했다. tasks 구현/G25는 수정하지 않는다.
- MCP 3Flow/14단계 신규 조회와 로컬 ANALYSIS 4·5·8절·PNG14개를 직접 대조했다. Screen ID 전부 일치, PNG2880×1800, MCP1440×900. 실제 CSS viewport/DPR은 확인하지 못했다. 응답/이미지/비교물/캐시/리포트는 추가 저장하지 않았다.

| R4 항목 | 원본·단계 | 이번 판정 |
| --- | --- | --- |
| F092-O01 | [Project detail](../../../bonsai_analysis/flows/Project%20detail/ANALYSIS.md) 01 | G22의 5열·가로 넘침·동일 ID 보드 연결 유지. 보이는 네 열을 전체 단계로 해석하지 않음 |
| F092-O02 | 같은 Flow 02~06 | 6탭·고객/단계/팀/제목 공통 헤더와 본문 전환 확인. 빈 개요·Tasks 카드·시간·팀은 다른 스냅샷으로 취급. 실제 Tasks는 기존 연결의 회귀만 검토 |
| F092-O03 | 같은 Flow 04 | 7초/1시간의 기록 요율 $20.00과 합계 1.00 Hours/$20.04를 분리. 요율 수정 후 기존 기록 불변 검증 |
| F102-O01 | [Editing project name](../../../bonsai_analysis/flows/Project%20detail/Editing%20project%20name/ANALYSIS.md) 02~03 | 입력+Save·우측 상태/메뉴 유지. 기본 화면에 없던 취소 제어는 포커스 때만 노출, Esc 취소 유지 |
| F102-O02 | 같은 Flow 04 | 제목·연필 복귀/성공 안내·과거 생성 이름 보존. 같은 ID의 표 이름 반영 검증 |
| F103-O01 | [Editing project settings](../../../bonsai_analysis/flows/Project%20detail/Editing%20project%20settings/ANALYSIS.md) 02~03 | 좌측 설정 카드/우측 알림·종료일 X·Save Changes 배치 대조. 날짜 지우기 후 재진입 검증 |
| F103-O02 | 같은 Flow 04 | Save Changes→Overview+성공 안내. 날짜/요율/설명/reminder는 재진입으로 별도 확인하며 작업 완료 수에 인과관계를 부여하지 않음 |

### 발견·수정·재검토

1. 탭 이동의 hash/state 손실을 수정했다. 같은 탭 재선택은 새 이력을 만들거나 초안을 지우지 않는다. 외부 query/state/hash는 유지하고 이전 생성·업데이트 알림은 다음 탭에 전달하지 않는다.
2. 이름/설정 입력 중 IME Escape가 편집을 닫는 문제와 취소 뒤 남은 조합 상태를 수정했다. Enter/Escape/229 조합을 차단하고 이름 재편집/설정 reload 때 상태를 초기화한다.
3. 제목/요율/날짜 검증 메시지에 입력 이름·aria-invalid·aria-describedby와 오류 초점을 연결했다. 저장 실패는 초안을 유지하며 오래된 revision은 Reload saved values로 복구한다.
4. 이름 저장 알림은 현재 이력에만 표시한다. 설정 저장 알림은 성공 이동에 붙이고 POP 복귀 때 재생하지 않는다.
5. 고정 AL 팀 표시를 실제 프로젝트 멤버에 연결하고 아바타/추가 버튼을 각각 30px로 분리했다. 망치 문자를 원본 분기 화살표 형태 SVG로 교체했다. 제목 24px·20px 간격·인라인 저장 우측 간격과 설정 저장 오른쪽 정렬을 조정했다.
6. 원본에 없는 취소 버튼의 기본 노출을 없앴다. 키보드 포커스 시 제어가 드러나고 Esc·탭/경로 이탈 취소를 유지한다. 실제 브라우저 포커스/픽셀 검증은 남아 있다.
7. 저장소의 생성 이력/시간 원본/단계/금액 불변과 명시적 전체 저장을 확인했다. 미수록 문서/메일/자동화/인보이스/팀 제거/lifecycle은 기존 미제공 안내를 유지한다.

### 검증

- 새 DOM 6개 초기: 5실패/1통과, 14.39s. URL 손실·IME 취소·ARIA 누락 4개를 재현했고 나머지 1개는 성공 안내 뒤 150ms 조회 갱신을 기다리지 않은 검사 문제라 별도 완료 조건으로 수정했다.
- 보완/충돌·실패 재시도 추가 뒤: **5 files 28/28, 42.42s**. G24 DOM7, G21 DOM6, G23 DOM7, 설정 모델2, 저장소6.
- DOM: 탭 문맥·같은 탭 초안·뒤로가기, 이름 IME/취소 재편집/오류/저장/표 반영/생성 활동 유지, 설정 IME/역전 기간 오류, 전체 저장/종료일 지우기/재진입/기존 시간 불변, 지연 저장 이탈, stale 충돌 복구/잘못된 요율/쓰기 실패 재시도.
- app/node TypeScript noEmit·incremental false와 전체 ESLint 통과. 최종 마크업/CSS 보완 후 다시 실행했다.
- Vite 메모리 빌드 **1976 modules / 3 outputs, 7.61s** 통과. write/copyPublicDir/cache/trace/report는 생성하지 않았다. Browserslist 데이터 경고는 기존 도구 데이터이며 의존성 변경은 하지 않았다.
- G21~G24 전체 연결·G19/G20·이전 Goal 전체 회귀는 다음 최종 통합 검토에서 별도 기록한다.

### 시각 비교와 미완료 범위

원본 PNG를 절반 좌표로 참고한 값: 상세 content x260, 탭 경계 y251, 제목 약24px, 아바타30px. 설정 카드 x260/y311/w706, 내부 padding60, 입력 x321/y401/h40, 설명 h100, 날짜 w185/gap20, 우측 알림 x1036/y346, 이름 편집 입력 x260/y102/h40·Save 우측. 코드 수치를 대조했지만 브라우저 실측이 아니므로 픽셀 동일 판정은 하지 않았다.

- **원본 미확인(3 A항목 유지):** 실제 viewport/DPR·폰트 렌더링, 입력 길이별 wrapping/Enter/blur/빈값의 제품 정책, 날짜 팝업·기간 오류·날짜 삭제·reminder 실행, 타임시트/Invoices/팀 제거/미리보기/lifecycle 후속. 정책·미수록 전환의 원본 동일성을 확정할 수 없다.
- **의도적 목 차이:** G17의 Alex·기존 3프로젝트와 G25 이전 구현의 작업 seed는 원본 Joe/2프로젝트·각 촬영 시점 데이터와 다르다. JS/JD 주체 관계는 추측하지 않는다. 이름 한도·오류·취소·USD 요율·날짜 제약·과거 기록 불변은 R05 목 결정이다.
- **미실행 검증:** 연결된 브라우저 세션 부재와 증거/자동 임시 산출물 금지 기준으로 실제 브라우저 E2E·동일 viewport 픽셀·좁은 화면/확대·OS IME·네이티브 달력·초점·네트워크는 수행하지 않았다. jsdom 합격을 해당 검증의 완료로 바꾸지 않는다.
- 실제 API/Backend/DB·push·배포는 수행하지 않았다. G25 새 구현은 시작하지 않았다.


<a id="g21-g24-final-review"></a>
## G21~G24 최종 연결 재검토 — 2026-11-27 KST

**부분 완료**: 지정 범위의 순차 보완·로컬 검증·Goal별 커밋 후 네 기준과 연결 흐름을 다시 검토했다. 원본 동일성·실제 브라우저·미수록 정책 대기는 그대로다. G25 구현은 시작하지 않았다.

| Goal | 별도 커밋 | Goal 당시 검증 | 결과 |
| --- | --- | --- | --- |
| G21 | `381c0568` | 4 files 32/32; 59.85s | 두 생성 경로, 필수 오류/초점·IME·취소/이력·고객 연결 |
| G22 | `84500fac` | 3 files 13/13; 23.14s | 보드/표 URL 문맥·검색 조합·필터/행 메뉴 수명·스크롤 |
| G23 | `70ca7233` | 4 files 21/21; 29.02s | 정확한 태그 선택·IME·이탈 취소·단계/순서·태그 반영 |
| G24 | `8d30a390` | 5 files 28/28; 42.42s | 상세 탭·이름/설정 저장·오류·충돌·헤더/저장 배치 |

각 커밋의 기능 검증은 원본 동일 재현 완료를 뜻하지 않는다. 위 4개 커밋은 app/node 타입·ESLint·메모리 빌드도 통과했다. 아래는 그 뒤 추가 변경/검증이다.

### 네 기준 최종 대조

1. **FRONT_AGENT:** 책임·public feature 경계·mock store·같은 ID·초안/저장 분리·취소/최신 의도·주석·접근성·검증 한계를 확인했다. 공통 Dialog/인증/서버/DB는 변경하지 않았다. 프로젝트 스타일 영향은 생성/목록/상세와 기존 협업자 소비의 회귀에 포함했다.
2. **명세·R03/R05/R20:** G21~G24의 22관찰 항목이 구성 대조·보완 상태이며 미대조 관찰 행은 0개다. 남은 분석 10항목은 유지한다. 과거 체크/브라우저 수치는 이력이며 현재 시각 대기를 없애지 않는다. START-CHECKLIST/UXUI-REPLICATION/IMPACT의 오래된 최신 범위 안내를 현재 범위로 보완했다.
3. **실제 코드·연결 영향:** 고객 생성→프로젝트 생성→보드→단계 이동→태그 생성→표→상세→전체 설정 저장→설정 재진입→고객 상세→보드 복귀를 실제 App/provider/router/mock store로 검증했다. 새 고객 `studio-a:client-new-1`과 프로젝트 `studio-a:project-new-1`의 ID, 이름·연락처·단계·태그·종료일·요율·알림 값이 유지되고 과거 생성 이름은 변경되지 않았다.
4. **Flow·단계·원본:** 이번 순차 작업에서 MCP10Flow/48단계와 로컬 PNG48회차를 직접 대조했고 모든 화면 ID 일치를 다시 확인했다. 중복되는 화면도 Flow 내 단계로 센 값이다. 새 원본 문서를 만들어 관찰되지 않은 동작을 추가하지 않았다. 캡처 내부와 CSS를 비교했지만 실제 렌더링 동일성은 검증하지 못했다.

### 최종 추가 결함과 수정

새 프로젝트를 만든 뒤 같은 화면에서 이름을 바로 저장하면 생성 알림과 업데이트 알림이 동시에 나타났다. 연결 DOM 검사는 알림 1개 대신 2개를 확인해 실패했다(단독1/1 실패, 8.91s). 첫 전체 실행도 같은 오류만 실패했다(**49파일 중48통과 / 306개 중305통과, 275.90s**). 이 실패를 합격 기록으로 대체하지 않는다.

ProjectDetail의 저장 성공 callback을 ProjectsPage에 연결해 생성 알림을 소비하고 수정 알림만 표시한다. 수정 알림을 닫은 뒤에도 생성 알림이 재등장하지 않는 것을 함께 확인했다. 저장소 데이터·API·다른 고객 알림 규칙을 변경하지 않는다. 수정 후 관련 **2 files 8/8, 20.04s** 통과.

### 최종 검증

- 최종 전체 **49 files 306/306, 274.33s** 통과. 이 실행 이후 제품 코드와 테스트는 변경하지 않았다. 추가 연속 검사는 [project-client-flow.test.tsx](../../../FE/user-web/src/app/router/project-client-flow.test.tsx)에 있다.

- app/node TypeScript `--noEmit --incremental false`와 전체 ESLint 통과.
- 최종 Vite 메모리 빌드 **1976 modules / 3 outputs, 7.23s** 통과. build/write/copyPublicDir 및 Vitest cache/fsModuleCache/dependency optimizer/coverage/report/trace 저장을 비활성화한 inline 실행이다.
- 기존 G19/G20 고객·필드·이미지, G14~G18 설정/브랜딩/팀/초대, 이전 공개/auth/onboarding 및 기존 작업 소비의 단위/DOM 회귀를 포함했다. 기존 G25 이후 테스트 실행은 회귀 확인이며 새 Goal 구현 착수가 아니다.
- JSON parse·추가/수정 링크 13개·명시적 anchor·git diff 공백 검사 통과(링크 오류 0). 새 증거 폴더·이미지·로그·JSON 산출물·임시 스크립트를 만들지 않았다.

### 남은 미확인과 영향

| 구분 | 이유 | 영향 |
| --- | --- | --- |
| 원본 정보 | CSS viewport/DPR·폰트 렌더링 조건·미수록 오류/취소/달력/제약/후속 lifecycle 정보 부족 | 화면·전환·정책의 원본 동일성 인증 불가. 기존 R 목 정책과 관찰 사실을 분리 |
| 시각 재현 | PNG/CSS 수치 대조만 수행. 실제 동일 viewport 렌더·픽셀 비교 미실행 | 작은 폰트/간격/색상/아이콘/줄바꿈 차이까지 해소했다고 표시하지 않음 |
| 브라우저 검증 | 최종 재조회에서도 연결된 Codex document session이 없음. 현행 자동 임시 산출물 금지 범위 유지 | 실제 E2E·좁은 화면/확대·OS IME·네이티브 드래그/달력·초점 잠금·네트워크 미검증. jsdom/합성 이벤트가 대체 증거가 아님 |
| 실제 업무 연동 | 사용자 제외 범위 | 실제 API/Backend/DB·외부 발송/청구·원격 push/배포 미수행. 업무 연동 완료로 표시하지 않음 |

사용자 승인 범위는 G24까지다. 관찰되지 않은 정책·실계정 정보와 엄격한 시각·브라우저 검증을 별도 대기로 남겼으며 후속 G25로 해결 가능한 이번 결함을 넘기지 않았다.

<a id="g21-g24-additional-review"></a>
## G21~G24 사용자 요청 추가 재검토 — 2026-11-27 KST

기준 커밋은 `ad11ca16`이다. FRONT_AGENT, 최신 G21~G24/R03·R05·R20, 실제 연결 코드, 관련 분석·원본을 다시 확인했다. 세 가지 기능 결함을 재현·수정했다. **부분 완료** 상태와 원본 동일성·실제 브라우저 검증 대기는 유지한다.

### 발견한 결함과 영향

| 범위 | 재현한 문제 | 보완 및 확인 |
| --- | --- | --- |
| G21→G22 | 생성 직후 보드 스크롤을 옮기고 표→보드로 돌아오면 생성 카드 노출이 다시 실행되어 위치가 420→0으로 바뀌고 생성 안내가 계속 표시됨 | 조회 변경 때 `createdProjectId/createdStage`만 소비한다. 외부 상태·query·hash와 저장한 스크롤은 보존한다. 같은 프로젝트 ID·제목 유지 확인 |
| G24 기존 작업 연결 | Time Tracking의 Initial Chat을 열면 hash와 외부 history state가 사라짐 | ProjectsPage의 진입 콜백에서 현재 pathname/query/hash/state를 함께 전달한다. 기존 작업 패널 열기·닫기, 동일 task ID, 원래 탭 복귀, $20.04 유지 확인 |
| G23 | 태그 추가/이름 편집을 취소하거나 추가 저장 후 입력이 사라지면 초점이 body로 빠짐 | 내부 입력을 접고 저장 후 조회 갱신까지 마친 화면의 편집 버튼으로 복귀한다. 취소·추가 성공·이름 편집 취소에서 모달이 열린 채 초점 유지 확인 |

새 [연결 회귀 테스트](../../../FE/user-web/src/app/router/project-review-entry.test.tsx)는 수정 전 **3/3 실패, 9.71s**로 위 결함을 재현했다. 첫 보완 후 스크롤·URL은 통과했으나 태그 저장 후 초점 검사는 실패했다. 이전 query 화면에서 초점을 돌려주면 갱신 후 버튼 교체로 다시 잃는 원인을 고쳐 최종 **3/3, 12.64s**를 통과했다. 검사 작성 중 잘못된 CSS 선택자와 비동기 뒤로가기 대기를 먼저 바로잡았고, 해당 검사 문제를 제품 결함으로 세지 않았다.

### 네 기준 재대조

- **FRONT_AGENT:** 페이지는 기존 작업 진입만 조합하고 프로젝트 feature는 조회 상태와 태그 초점만 소유한다. 공통 Dialog·Task feature·저장소·인증·실제 API를 변경하지 않았다. 한글 책임 주석, URL 문맥, 비동기 조회 교체와 초점 복귀를 대조했다. 신규 의존성·실제 인증/DB 계약·성능 작업은 해당 없음이다.
- **명세·선행 분석:** R20의 같은 조회 범위 내 스크롤 유지, R03의 생성 결과 연결, R05의 같은 ID·상세 탭·과거 시간 불변을 확인했다. 키보드 취소·초점 복귀는 웹 접근성/목 정책이며 Bonsai에서 관찰된 동작으로 격상하지 않는다. R4 22관찰 구성 대조와 미해결 분석 10항목의 기존 상태를 유지한다.
- **현재 구현·연결:** 고객→프로젝트 생성→보드/표→단계/태그→상세/설정의 기존 연속 검사와 G19·G20 고객/필드/이미지, 이전 설정·팀·초대·인증/공개 화면의 전체 로컬 회귀를 실행했다. G25 이후 기존 테스트는 회귀 확인이며 이번 Goal 구현 착수가 아니다.
- **Flow·단계·원본:** 직전 작업에서 확인한 MCP10Flow/48단계 메타데이터를 재사용하고 관련 분석을 다시 읽었다. 이번 추가 검토에서 로컬 PNG를 직접 다시 연 범위는 Switching to list view 02(`sc_4ff59456df244ec089728cd491719a8e`), Adding a tag 07(`sc_81a1fcc323794cba8bcb2b5e4bb7eeb8`), Project detail 04(`sc_995163a7f1db42968cbc2e3906ddcbe5`)의 **3장**이다. 목록의 열/금액, 태그 저장 뒤 Edit·성공 안내, 시간 행·합계·작업 연결 대상을 확인했다. 이번에 MCP48단계/PNG48장을 새로 전부 재조회·재열람했다고 표시하지 않는다.

PLAN-INDEX의 G21~G24 `current_regression`에 남아 있던 과거 G27 브라우저 통과 기록은 별도 이력 필드로 보존하고 이번 로컬 검증과 브라우저 미실행 상태로 갱신한다. 과거 숫자를 현재 브라우저 완료 근거로 사용하지 않는다.

### 이번 최종 검증

- 전체 단위/실제 App DOM **50 files 309/309, 276.64s** 통과. 이 실행 후 제품 코드·테스트는 변경하지 않았다.
- app/node TypeScript `--noEmit --incremental false`와 전체 ESLint 통과.
- Vite 메모리 빌드 **1976 modules / 3 outputs, 11.27s** 통과. 파일 출력·public 복사·테스트 cache/fsModuleCache/optimizer/coverage/report/trace 저장을 비활성화했다.
- Browserslist 데이터 경고는 기존 도구 데이터이며 이번 범위에서 의존성을 변경하지 않았다.
- JSON parse·추가/수정 문서 링크 13개·명시적 anchor를 검사했고 링크 오류는 0개다.
- 기존 문서/색인과 코드·회귀 테스트만 수정했다. 새 증거 폴더·이미지·로그·임시 스크립트는 생성하지 않았다.

### 남은 미확인 사항

| 구분 | 이유 | 영향 |
| --- | --- | --- |
| 원본 정보 | viewport/DPR·폰트 렌더링 및 오류/취소/달력/제약·후속 전환의 원본 자료 부족 | 해당 정책과 작은 시각 차이까지 동일 재현 완료로 판정할 수 없음 |
| 실제 브라우저 | 이번 조회에도 연결된 document session 없음. 현행 임시/증거 산출물 금지 기준 유지 | 실제 E2E, 같은 viewport 픽셀 비교, 좁은 화면/확대, OS IME, 네이티브 달력·드래그·초점 잠금, 실제 네트워크 검사는 미실행 |
| 로컬 테스트 범위 | jsdom과 합성 입력 이벤트, 메모리 mock 사용 | 수정된 동작 회귀의 근거이며 실제 렌더링·브라우저/업무 연동의 완료 증거가 아님 |

G25 신규 작업, 실제 API·Backend·DB, 원격 push·배포는 수행하지 않았다.
