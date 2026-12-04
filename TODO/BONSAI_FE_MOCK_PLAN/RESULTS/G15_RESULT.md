# G15 — 회사 정보·로고·공개 프로필 실행 결과

**2026-12-04 묶음 종료:** G15 `95648f04`, G16 `c30677b4` 뒤 [공유 저장/로고/초점/문서 소비 최종 재검토](G16_RESULT.md#g15-g16-final-review-20261204). 추가 발견 결함 없음, 묶음 고유47건 통과. 브라우저·시각·사용자 검수는 대기이며 이번 묶음에서 종료한다.

**2026-12-04 G16 공유 로고 변경 영향:** [G16-D06 이전 읽기 취소의 새 요청 차단 보완](G16_RESULT.md#g16-followup-20261204) 뒤 회사 설정15건·주소 연결4건을 현재 코드에서 재실행해 통과했다. G15의 파일 선택/제거·URL 해제·저장/프로필/권한·재조회 초점 계약은 유지한다. 아래 G15 고유28건과 중복 합산하지 않는다.

<a id="g15-followup-20261204"></a>
## G15 추가 검토 — 2026-12-04

- 기준: `36b6419e6ebf369fb65b8ced5687db3cac0dfbab`, main/착수 clean. 이번 승인은 **G15~G16 추가 검토 후 종료**다. G22 변경 복원·다른 묶음 작업 없음.
- **G15-D05 구현 결함:** Discard changes로 폼이 제거되면 재조회 완료 후에도 초점이 body에 남았다. 수정 전 신규 DOM 1실패/1통과(외부 초점 유지)를 재현했다. `use-company-editor.ts`의 reloadButton/reloadEntry/focusAfterReload가 같은 방문의 호출 초점만 복구한다. 재조회 Retry도 연결하며 모달의 Retry가 사라지면 현재 Save를 사용한다. 다른 제어의 초점·새 이력·scope에는 복귀를 적용하지 않는다.
- 수용 기준: 저장된 회사 ID/값을 유지하고 초안만 Discard한다. 재조회 뒤 활성 제어가 이어지며 외부 초점과 새 방문을 침범하지 않는다. 주소 하위 Save·로고·공개 프로필/포털 분리는 유지한다.

### 원본과 현재 검증

로컬 원본 PNG를 직접 재열람: **Adding company details 01~08, Uploading company logo 01~04, Disabling public profile 01~03**(15단계/13고유 화면; 로고01·04는 회사06·07과 같다). ANALYSIS의 단계/규칙/미확인과 대조했다. 회사명·2열 주소 편집/Save Address·전체 Save·로고 빈 타일/제거 X/완료 이미지·Enabled/Disabled/저장 안내가 관찰 범위다. 필요한 로컬 원본이 있어 추가 MCP 조회·보관본 복원은 하지 않았다. Discard/Retry 초점은 캡처로 확정한 원본 동작이 아닌 목 접근성 보완이다.

- Node `v24.18.0`, Vitest `4.1.10`. 수정 전 `company-settings-entry`의 `G15 followup` 1실패/1통과 → 수정 후 2통과. 신규 Retry/새 이력 표본을 더한 최종 DOM: `company-settings-entry.test.tsx` **15/15**, `company-address-entry.test.tsx` **4/4**.
- 실제 store 파일 `company-settings.test.ts` **4/4**, `branding.test.ts` **5/5**. 최초 필터에 잘못 적은 settings-store/branding-store 파일은 실행되지 않았으며 통과 수에 넣지 않았다. **이번 고유 28건**, 반복 실행 중복 합산 없음.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`: 통과.
- `node node_modules/eslint/bin/eslint.js src/features/company-settings/hooks/use-company-editor.ts src/features/company-settings/components/company-details-dialog.tsx src/pages/company-settings/index.tsx src/app/router/company-settings-entry.test.tsx --no-cache`: 통과. `git diff --check`: 통과.
- 검증은 Node stdin `startVitest`, jsdom/StrictMode. `NODE_DISABLE_COMPILE_CACHE=1/JITI_CACHE=false/JITI_FS_CACHE=false`, `config:false/configFile:false/cache:false/coverage.enabled:false/experimental.fsModuleCache:false`, client/ssr optimizer 비활성, `optimizeDeps.noDiscovery:true/include:[]`, 단일 worker·stdout. 도구 캐시 쓰기 조건을 사전 확인했다. Browserslist 데이터 경고는 남겼고 의존성은 바꾸지 않았다. 실제 브라우저·build·임시 스크립트·검증 산출물 생성 없음.

| FRONT_AGENT 검토 | 위치·근거 |
| --- | --- |
| 책임/import | CompanySettingsPage/CompanyDetailsDialog는 ref 연결, hook은 재조회·초점 소유. store/app로 UI 책임 이동 없음. 새 의존성 N/A. |
| 상태·scope·요청 수명 | useCompanyEntry의 실제 라우터/runtime guard·AbortSignal·요청 identity 유지. 재조회 초점 예약은 방문 key/isCurrent로 제한. 새 이력/외부 초점 표본 통과. |
| snapshot·저장·권한 | 저장 모델 변경 없음. store 9건으로 동일 ID·revision·중복/실패·owner 경계·회사/브랜드 값 상호 보존 확인. |
| 접근성·정리 | Discard/Retry 제거/재생성 초점 복구. timer/listener 추가 N/A. ref는 소비/다른 방문 무효/unmount 폐기. 주소 IME/취소 4건 유지. 실제 Tab/IME/반응형은 대기. |
| 주석·목 경계 | 변경 reload/effect와 신규 테스트에 한 줄 한글 책임 주석. API·서버 저장·파일 업로드·새 정책 없음. |
| 2차 검토 | 원본·Goal·최종 diff·주소/로고/저장/프로필 연결 재대조. 현재 알려진 해결 가능한 추가 대상 결함 없음. |

### 후속 웹 확인·수명·잔여

- 별도 개발 서버 준비 뒤 `http://localhost:5173/app/settings/company?keep=audit#draft`. owner `preview-a/studio-a`: 회사명 수정 → Discard → 저장값 및 Discard 초점 복원. 재조회 중 다른 제어로 이동하면 그 초점 유지. read-error → Retry → 현재 제어 복귀. slow 재조회 중 새 이력/사용자 변경 시 이전 초점 예약 무효. `/app` Add Details·주소 하위/전체 Save·닫기도 실제 브라우저 후속 표본. member preview-b는 쓰기 제한 유지.
- 초점 예약/폼은 UI 메모리. 같은 회사 새 이력의 초안 보존 계약은 유지하되 진행 요청/초점 예약은 폐기한다. 이탈·scope 변경은 UI 초안 폐기. 정상 저장 회사/로고/브랜드는 provider 메모리에서 같은 계정 재로그인까지 유지하고 Reset/provider 재생성/새 문서에서 초기화한다. object URL은 교체/제거/이탈 때 해제한다.
- **G15-V01/E01/U01/M01 유지:** 폰트·자산·정밀 간격과 실제 Tab/OS 파일 선택·디코딩/320·375px/확대200%/사용자 검수는 후속 브라우저 필요. 원본 저장/권한/파일 제한은 추가 원본·실계정 근거 필요. owner-only·PNG/JPEG/WebP 2MB·메모리 저장은 기존 목 계약이다. 원본 동일성·G15/B07/BP-008 전체 완료가 아니다.

2026-11-21 KST. **관찰 범위 목 구현·두 차례 검토/추가 수정·현재 가능한 최종 회귀 수행; 원본/시각/환경 대기**. 사용자 지시에 따라 G05→G15 순서를 지켰다. 기존 HEAD `70ffefeb`와 G01~G14 구조를 보존했고 커밋·Backend·외부 API·G16 이후 개발은 하지 않았다.

## 근거와 확인 범위

- 이번 Gummble MCP 조회: Bonsai Web `c1026782-09a7-45fb-b2d0-7cc1909bf1f4`, 아래 3개 흐름 15단계. [MCP 응답](evidence/g15/mcp-sources.json), [PNG 경로·크기·SHA](evidence/g15/source-manifest.json), `source-sheet-1~5.png`에서 직접 시각 확인. 15단계에는 공통 이미지 2개가 중복된다.
- Adding company details `a346e78b-8075-4537-ae03-d377056d237a`: 01~08. 중앙 Company Details, 이름, 주소 확장·하위 Save, 요약, 로고, 전체 Save 뒤 체크리스트.
- Uploading company logo `29e9a0b7-4ba1-4970-9790-08e7d46bc38e`: 01~04. 선택 진입·빈 타일/제거 도구·베이지 썸네일. 빈 타일이 로딩이라는 해석은 확정하지 않았다. 파일 선택창·원본 파일·실제 업로드는 미수록.
- Disabling public profile `eb5394cb-70d0-4286-be72-3a6a0c240fd2`: 01~03. 설정의 Enabled→Disabled, slug·주소 유지, Save Changes 후 성공 안내. 익명 접근 결과는 미수록.
- 카탈로그 `Latest`, ID2146은 G05에서 확인한 카탈로그 식별자다. 이번 화면 응답이 별도 제품 빌드나 촬영 날짜를 증명하지 않는다. PNG2880×1800/MCP1440×900을 근거로 1440×900 비교 크기로 정규화했고 원본 CSS viewport/DPR은 미확인이다. 현재 사이트 디자인이나 현재 서버 정책을 소급하지 않았다.
- 각 흐름 ANALYSIS의 4·5·8절과 G15 명세를 대조했다. 별도 R은 없으며 R01/R02 전체 상태를 완료로 바꾸지 않는다.

## 구현·연결과 저장 경계

| 화면/경로 | 현재 범위 | 상태 수명 |
| --- | --- | --- |
| `/app` → Add Details | Company Details 모달, 이름·주소·실제 로컬 로고 파일 | 모달마다 저장된 같은 회사 조회. X/외부 클릭/Escape/이탈은 전체 초안 폐기 |
| 주소 확장 | Address1/2, City, Postal, Region, Country, Currency, Save Address/Cancel | 하위 초안을 분리. Save Address는 부모 초안에만 반영; Cancel/Escape는 하위만 폐기. 국가 변경으로 통화를 바꾸지 않음 |
| 전체 Save/Save Changes | 지연·실패·재시도·취소·중복·충돌 검증 | 성공 때만 같은 `company-${workspaceId}` 갱신. 실패/저장 취소는 입력 유지. 다른 계정/workspace나 오래된 회사 revision 저장은 거부 |
| `/app/settings/company` | 관찰된 Company Settings, 저장 상태·조회 오류·빈 상태·권한 | 진입/재진입은 저장값 조회. Discard는 저장값으로 복귀. 경로 이탈·뒤로/앞으로는 미저장 페이지 초안 폐기 |
| `/u/:slug` | 익명 접근 가능한 명시적 목 공개 화면 | 저장된 on/off만 소비. 비활성/없는 slug 안내를 분리. 비활성 회사의 이름/로고/국가는 반환하지 않음 |
| `/share/sample` | G01 읽기 전용 공유 표본 | 공개 프로필 off와 독립. 실제 고객 포털 전체 구현은 아님 |

- G13 `CompanyStore`를 확장했다. 가입 workspace/company ID·업종·사업 조건·초대 제안·목적을 유지하며 설정 저장은 인증 revision이나 권한을 변경하지 않는다. 새 가입→온보딩→보호된 회사 설정→이름 수정→대시보드의 같은 ID를 실제 navigation으로 검증한다.
- 로고는 실제 `File`을 디코딩한 뒤 메모리에 보관한다. 표시할 때만 object URL을 만들며 교체·제거·이탈 시 해제한다. 선택→읽기→미리보기→회사 저장은 각각 다른 상태다. 실패 파일은 재시도할 수 있고 빠른 교체/취소 뒤 늦은 디코딩은 반영하지 않는다. 서버 업로드·진행률·발송 성공을 만들지 않았다.
- 기존 파일의 수정 전에는 저장된 로고를 유지한다. 잘못된 형식/크기/디코딩 실패는 기존 회사 파일을 바꾸지 않는다. 선택 파일은 PNG/JPEG/WebP·2MB 이하라는 **목 제한**이며 Bonsai 원본 정책이 아니다.
- `tests/fixtures/recorded-company-logo.png`는 Adding details07 PNG의 썸네일 영역 `(1044,896)-(1204,1056)`을 추출한 비교용 파일이다. 원래 업로드 파일을 확보했다고 주장하지 않는다. UI 기본 로고/자동 업로드로 사용하지 않고 브라우저 파일 선택 시험과 캡처에서만 선택한다.
- 회사명 공백 시 가상 담당자 이름 사용은 설정의 안내를 적용했다. 입력 상한120, 주소240, slug1~60 소문자/숫자/하이픈·메모리 내 중복 검사, 국가4종/통화4종, owner 편집/member 읽기는 목 정책이다. 담당자는 현재 회사의 한 표본만 제공하며 역할/대표 변경 기능을 확정하지 않는다.
- 저장된 회사/로고/공개 여부는 같은 앱 실행에서 로그아웃·재로그인 후 유지한다. 미저장 초안·진행은 이탈·인증 범위 전환 때 폐기한다. 전체 새로고침/새 탭은 메모리 seed를 다시 만들고 신규 계정/회사를 제거한다. 따라서 익명 off 검증은 **동일 실행의 실제 로그아웃 후** 수행하며 새 탭의 서버 게시 상태로 해석하지 않는다.
- 현재 공유 소비 화면은 대시보드·설정·모달·목 공개 화면이다. 기존 계약/청구서의 당사자·발송 스냅샷은 아직 구현되지 않았으므로 갱신 범위를 확정하거나 G07 비로그인 생성기 초안을 회사 정보로 덮지 않았다.

## 공통 요소 영향

- Dialog는 선택적 className만 추가해 모달 시각을 조정했다. 네이티브 포커스/스크롤/외부 클릭 규칙을 재사용한다.
- 회사 저장 후 Add Details 버튼이 다음 안내로 교체되므로 모달 정리가 끝난 뒤 새 안내 제목으로 초점을 이동한다. 취소 때는 원래 버튼으로 복귀한다.
- G13 seed의 빈 초대 문자열 3개가 팀 완료 표시로 계산되던 부분을 빈 목록으로 정리했다. 실제 메일 발송/초대 승인을 만들어내지 않았다.
- G13에서 G14 인계로 남겼던 체험 안내 띠가 공통 셸 뒤에도 빠진 것을 G15 비교에서 확인해 대시보드에 추가했다. 원본의 고정 7일 문구·닫기·로컬 Upgrade 인계만 제공한다. 실제 날짜/구독 상태/권한은 바꾸지 않는다. 닫기 상태는 대시보드 페이지 수명이다.
- G13 체크리스트 폰트·버튼 크기를 원본에 맞춰 조정했다. 같은 흐름01 PNG의 잎 그림 `(2506,1000)-(2758,1308)`을 추출해 126×154로 표시한다. 예약 안내의 관찰 문구/달력 아이콘/Get Started를 재현하되 `/app/pending/booking` 인계로 제한한다. 팀 완료 여부·업무 데이터는 실제 목 상태를 유지한다.

## 1차 검토 → 수정

- 저장소/ID/role·scope·revision·파일 수명을 코드와 원본으로 대조했다. 단위 검증에 같은 ID·국가/통화·실패·중복·slug충돌·공개 off·취소·계정 전환·조회 분기를 보완했다.
- 초기 브라우저16개 중10개 통과. G14 테스트의 목적지 기대값이 과거 인계 화면에 머물러 실제 회사 화면으로 수정했다. 회사명 접근 이름에 보조 안내가 합쳐져 정확한 이름 조회가 실패한 문제는 입력 이름/설명 연결을 분리했다. 초기 개발 서버 재로드도 관찰해 로그인 전 자산 준비를 기다리게 했다.
- 캡처에서 숨긴 파일 input이 CSS `display:block`에 덮여 노출된 것을 수정했다. 공개 폰트 변수가 앱 영역에 정의되지 않아 입력이 label 굵기를 상속한 부분을 지역 변수로 지정했다. 주소 요약 위쪽 정렬과 모달 간격을 보정했다.
- 다음16개 중13개 통과. select의 실제 접근 역할과 테스트의 label 문자열 탐색 차이를 정리했고, `details open=""`을 false로 오인해 테스트가 도구를 닫던 전제를 수정했다. 유효 로고라고 넣은 작은 PNG 문자열이 브라우저에서 디코딩되지 않아 실제 확인된 썸네일 파일로 교체했다. 잘못된 파일 거부와 유효 파일 성공을 분리했다.

## 2차 재검토 → 추가 수정

- 원본/구현 캡처와 좁은 화면을 직접 대조했다. 로고 아래 추가 Change 문구가 원본보다 높이를 늘려 이미지 자체의 교체 버튼으로 정리했다. 좁은 화면의 URL 접두어/입력을 두 줄로 나눠 편집 폭을 확보했다.
- 빠른 재시도에서 실패 메시지를 즉시 지우면 Save 버튼이 이동해 두 번째 클릭이 모달 바깥으로 떨어지는 결함을 재현했다. 재시도 중 기존 오류 영역을 유지하고 성공/수정 시 정리한다. 중복 요청은 동기적인 요청 참조로 차단한다.
- 위 수정 뒤 실제 회사 저장은 성공했으나, 저장 후 제목 포커스가 모달 정리보다 먼저 실행되는 결함을 추가 확인했다. 부모의 닫힘 효과에서 모달 정리 이후 포커스를 이동한다. 취소/주소 Escape/짧은 모달 스크롤은 별도로 회귀한다.
- 5개 대상 검사4통과/1실패, 후속16개15통과/1실패 기록을 보존했다. 마지막 실패는 위 포커스 문제였다. 최종 관련/전체 결과는 아래에 갱신한다. 실패 테스트를 통과한 것으로 대체하지 않는다.

- 최종 전체 개발/빌드 첫 시행은 각각81/82였다. G03 테스트가 G14 이전 `Public` 링크 이름을 찾는 전제만 남아 있었다. 실제 앱 셸의 `Public site`를 클릭하도록 고쳤고 로그인/소개/스크롤/복귀/새로고침 검증은 유지했다. [개발 기록](evidence/g15/dev-before-final-review.json), [빌드 기록](evidence/g15/build-before-final-review.json).
- 캡처의 Country 포커스를 명시하고 details08은 사용자가 실제 예약 안내를 선택한 상태로 맞췄다. 팀 초대를 완료했다고 꾸미지 않았다. 원본 자동/수동 전환은 여전히 미확인이다. 최종 details01/08/05/profile01 좌우 비교에서 잎 그림·안내·포커스/배치 보정을 재확인했다.

## 실행·시각 비교

- FE/user-web에서 Node24.18.0, pnpm8.14.1로 `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`를 실행했다. 최종 코드에서 타입/lint/build와 단위42/42(11파일), 전체 개발/빌드 Playwright 각각82/82를 통과했다.
- 관련 명령: `pnpm exec playwright test tests/e2e/company-settings.spec.ts tests/e2e/app-shell.spec.ts tests/e2e/onboarding.spec.ts --workers=2 --reporter=line,json`. 초기 시행은 기본4workers였고 후속은2workers. 빌드는 `-c playwright.preview.config.ts` 사용.
- `node scripts/capture-company-settings.mjs`, `/tmp/onehand-visual-venv/bin/python scripts/compare-company-settings.py`. [캡처 조건/네트워크](evidence/g15/browser-captures.json), [비교 수치](evidence/g15/visual-metrics.json), [좌우 비교·차이 이미지](evidence/g15/comparisons/). `details-01~08`, `logo-01~04`, `profile-01~03`; 320/390/768 및 모달 상하단·익명 on/off도 기록한다.
- 원본을1440×900으로 정규화해 Chromium DPR1 화면과 비교한다. 폰트는 기존 Gellix 자산을 사용하지만 내부 원본의 정확한 font metadata는 미확인이다. source의 회사명/주소를 캡처에서 입력하되 실제 계정 이름·slug·MYR초기값은 목값으로 분리한다. 사진 픽셀오차는 합격 기준이 아니다.
- 실제 브라우저 요청을 차단 없이 관찰한다. Blob URL 파일 표시와 개발 정적 모듈 요청은 API와 구분한다. 최종 검사에서 실제 API/외부 서비스 요청·실패 요청·console 오류는 각각0건이었다. 관찰 범위를 전체 서비스 보증으로 확대하지 않는다.

## 남은 차이·미검증·후속 메모

- 실제 원본 OS 파일 선택창/파일 내용·형식/용량·크롭·로딩/실패/취소·역할 범위·slug 충돌/재활성화·익명 off 화면·서버 저장 시점은 미확인이다. 관찰된 토스트를 서버 저장 증거로 사용하지 않는다.
- 추가국가/통화, 실제 국가별 검증, 통화 초기값 정책, 기존 문서 반영/완료 스냅샷, 실제 게시/고객 포털 권한은 후속 서버 메모다. 이 답을 기다리지 않고 로컬 화면을 구현했다.
- 모달 스크롤 방식, 모바일 재배치, 키보드/오류/취소, 샘플 신원·축소 원본 로고·메모리 설명은 목/접근성 가정이다. 원본에는 하위 Cancel이 없고 우리 화면에는 추가했다.
- 회사 설정과 모달의 원본 주소 문구가 다르다. 같은 회사 입력을 임의로 바꿔 캡처마다 일치시키지 않았다. 긴 주소는 입력 그대로 보존해 줄바꿈 차이가 남는다. 사이드바 아이콘·글꼴/일부 간격·헤더 계정/Upgrade 변형 차이도 남는다.
- OS 한글 IME·VoiceOver·실제 모바일/추가 브라우저는 환경 범위 밖이다. 합성 composition/문자 크기 확대·Chromium 검사를 그 검증으로 표현하지 않는다.

## 미리보기 확인 순서

1. http://127.0.0.1:5173/login → Continue as Alex → Add Details.
2. 주소 입력→Save Address→X→재진입 시 저장되지 않음 확인. 다시 입력하고 로고 선택→전체 Save→체크리스트 변화 확인.
3. 계정 메뉴 Settings→같은 회사·주소·로고 확인→이름 수정/저장→대시보드 Local setup summary 확인.
4. Public Profile Disabled 선택→저장 전 View Profile은 기존 공개값. 뒤로 돌아와 다시 Disabled→Save Changes→View Profile은 비활성 안내.
5. Company settings로 복귀→Logout→뒤로 가기에서 익명 비활성 안내→Shared preview는 별도 표시. 재로그인→Enabled 저장→기존 slug 복구.
6. Local company controls에서 save-error/read-error/slow/empty/denied/logo-error 확인. 변경/취소/재시도 후 normal로 복원. 전체 새로고침은 신규 계정/회사와 변경을 초기화한다.

G15 이후 전체 회귀와 문서 정리를 끝냈다. G16 이후는 시작하지 않는다.

## 최종 현재 검증 (2026-11-21 KST)

- 관련16/16 후 최종 코드 전체 개발82/82·빌드82/82, 건너뜀/재시도 통과 없이 각각 모두 통과. 타입/lint/build·unit42/42 통과. [최종 검증 요약](evidence/g15/final-verification.json), [개발](evidence/g15/dev-final-all.json), [빌드](evidence/g15/build-final-all.json).
- 전체 실행 명령: `PLAYWRIGHT_JSON_OUTPUT_FILE=../../TODO/BONSAI_FE_MOCK_PLAN/RESULTS/evidence/g15/dev-final-all.json corepack pnpm exec playwright test --workers=2 --reporter=line,json`; 빌드는 파일명을 `build-final-all.json`으로 바꾸고 `-c playwright.preview.config.ts`를 추가했다. FE 디렉터리에서 fnm Node24.18.0 환경을 사용했다.
- 실제 관찰 요청: 개발 314649건, 빌드 5274건. 로컬 정적/파일·HMR과 API를 구분했으며 두 실행 모두 외부/API·실패·console 오류0. G15 캡처25장/1763요청도0. 가로채 차단하지 않았다.
- G01 표본·G02 메뉴/입력/좁은 화면·G03 소개·G04 가격/영상 미제공·G05~G09 공개 흐름·G10~G13 인증/복구/온보딩·G14 셸/공개 왕복·G15 같은 회사/파일/공개 off를 현재 코드로 회귀했다.
- G03 테스트의 이전 헤더 명칭은 실제 Public site 링크로 보정했다. 네트워크·실제 navigation·스크롤·로그아웃/새로고침 검증을 유지했다.
- 최종 캡처25장/원본15쌍에서 폼·주소·로고·공개 on/off·좁은 화면을 확인했다. 모달은 최대 화면 높이로 내부 스크롤하므로 원본 하단이 화면 밖으로 이어지는 방식과 다르다. Country의 키보드 초점 외곽선, 하위 Cancel, 긴 주소 보존·샘플 계정/slug·일부 아이콘/간격 차이는 남아 있다.
- Firefox/WebKit 실행 파일은 설치되지 않았다. OS IME/VoiceOver/실기기는 실행하지 못했다. 합성 이벤트와 CSS 확대는 이를 대체하지 않는다. 빌드의 큰 chunk835.23kB 및 오래된 Browserslist 경고는 남겼으며 기능 검증 실패는 아니다.
- [전체 결과](G05_G15_RESULT.md)와 [진행 기록](G05_G15_PROGRESS.md)에 선행 연결 해소/잔여를 반영했다. 정상 목 기본값이며 커밋/push/배포/Backend/실제 API/G16 이후 착수 없음.

### 공통 셸 최종 캡처 회귀

최종 코드에서 `CAPTURE_OUTPUT=.../evidence/g15/g14-regression node scripts/capture-app-shell.mjs` 및 같은 경로의 `compare-app-shell.py`를 실행했다. 12화면/원본5쌍, 3500요청·API/외부·오류0. 원본 사이드바 조건은 체험 띠를 UI에서 닫고 비교했으며 G14 과거 캡처는 보존했다. [최종 셸 캡처](evidence/g15/g14-regression/).

### G01~G15 감사 후 재점검 (2026-11-21)

전체 Discard 뒤 주소 잠금 해제, 최신 부모 국가 동기화, 저장된 공개 slug 이동의 세 결함을 수정했다. [이번 수정·검증·잔여 판정](G01_G15_RECHECK_RESULT.md)을 최신 기록으로 참조한다. 위 실행 수치는 과거 단계의 기록이며 이번 통과 수와 합산하지 않는다. 전체 Goal 완료로 승격하지 않는다.

## G16 공유 변경·회귀 추가 (2026-11-21 KST)

SettingsNavigation을 G16과 공유하고 같은 회사의 명시적 로고 저장을 연결했다. saveSettings를 G15 허용 필드로 제한해 오래된 Company 초안이 새 branding을 덮지 않게 했다. 주소 Discard·국가/통화·저장된 profile URL과 공개 off 회귀를 유지했다. [G16 결과](G16_RESULT.md): 이번 타입/lint/unit47/build, 전체 개발/빌드 Chromium96개씩 통과. 이후 G16에 한정한 시각 보정 대상6개씩도 통과했다. 기존 감사 결함 회귀를 포함하며 원본/시각/환경 대기를 자동 완료 처리하지 않았다. 이 문서의 이전 테스트 수/삭제된 evidence 링크는 과거 기록이고 이번 검증 자료는 `/tmp/onehandsales-g16`이다. 커밋·push·배포 없음.

### G17 공통 연결·회귀 (2026-11-21)

[G17 결과](G17_RESULT.md): Team 공급자와 실제 보호 route를 추가하고 Invite Team/계정 메뉴 Team/공통 설정 Team을 연결했다. 기존 회사/주소·국가/통화·저장된 공개 주소·브랜드 저장 코드는 유지하며 G13 초대 제안은 자동 Pending으로 바꾸지 않았다. 현재 전체 개발/빌드103개씩에서 기존96개 회귀와 G17 7개를 실행했다. 마지막 G17 전용 시각 보정 후 대상7개씩 추가 통과. 기존 원본·시각·환경·후속 소비 대기를 해소한 기록은 아니다.

<a id="g11-precommit-consumer"></a>
## G11 계정 메뉴 소비 회귀 — 2026-11-24 KST

- [x] 기존 회사 이름 편집은 초안일 때 메뉴를 바꾸지 않고 Save Changes 후 앱/공통/공유 메뉴에 같은 회사 이름을 표시하는지 검증했다. PreviewFrame의 회사 저장소 연결을 보완했다. G15 저장 로직과 다른 업무는 변경하지 않았다. [G11 추가 검토](G11_RESULT.md#g11-precommit-review).
- [ ] G15 전체 R4/원본/시각/브라우저 대기는 그대로다.


<a id="g13-update"></a>
## G13 적용·연결 검토 — 2026-11-24 KST

- [x] G13 저장 후 같은 company-workspace ID/이름 Joe Studio를 Add Details에서 읽고 취소한 뒤 재로그인에도 같은 ID를 유지함을 DOM 확인했다. G15 저장소4/branding5 기존 회귀 통과.

- [ ] 원본 동일성·실제 브라우저/console/network·OS IME와 원본 미수록 정책은 대기다. 관련 G/R 전체 완료가 아니다. [범위·검증·잔여](G13_RESULT.md#g13-r4-recheck).

> G13 커밋 전 추가 검토 — 2026-11-24 KST: 초기 대시보드에서 같은 경로로 이동할 때 로딩이 남는 결함을 재현·수정했다. G13 DOM10/company store4=14/14, 최종 전체36파일236/236·타입/lint·메모리build 통과. 원본 동일성·실제 브라우저·원본 미수록 대기와 과거 이력을 보존하며 사용자 후속 요청으로 커밋·origin/main push를 승인받았다. 배포·다음 Goal 착수 없음. [추가 검토 결과](G13_RESULT.md#g13-precommit-review).

<a id="g15-r4-recheck"></a>
## R4 재대조·순차 작업 — 2026-11-27 KST

판정: **R4 구성·동작 재대조 및 보완 수행 / 원본 동일성·실제 브라우저·미수록 정책 대기**. 과거 브라우저/시각 체크는 당시 이력으로 보존한다.

### 작업 전 범위와 작업 후 4항목 재대조

| 항목 | 확인 범위와 판정 |
| --- | --- |
| FRONT_AGENT | 목 저장소/초안 소유권, 비동기 취소·중복 방지, 주소/접근성·파일 수명·한글 책임 주석을 적용했다. 기존 구조와 API 없는 경계를 유지한다. |
| Goal/완료 기준 | G15와 R4 10항목, 주소 하위/전체 Save, 국가와 통화 독립, 로고 단계, public off와 포털 독립을 대조했다. 기존 저장소의 실패/권한/중복 slug/취소 검증도 재실행했다. |
| FE/영향 | 회사 설정·대시보드 CompanyDetailsDialog·AddressEditor·LogoPicker·useCompanyEditor/useCompanyLogo·createCompanyStore·PublicProfilePage를 검토했다. 같은 logo hook을 쓰는 G16 및 회사 저장 소비 G13/G14와 저장소 경계를 함께 확인했다. |
| Flow/원본 | F039 Adding company details 01~08, F040 Uploading company logo 01~04, F118 Disabling public profile 01~03. MCP 3개 Flow의 15단계 목록과 로컬 원본을 대조하고 고유 PNG13개를 직접 봤다. 공유된 주소/로고2개 화면은 해당 앞뒤 단계와 함께 재사용했다. |

### 원본·구현 연결과 명시한 목 선택

- F039/O01~O03: 대시보드 안내→회사 모달→회색 주소 패널(2열 City/Postal 및 Country/Currency)→녹색 다중행 요약→로고→전체 Save. 입력한 중복 도시/우편번호를 정규화하지 않으며 국가 변경으로 통화를 바꾸지 않는다. Save Address는 부모 초안, 바깥 Save는 회사 ID 저장이라는 목 정책을 유지했다. 원본의 단계1/2 체크를 실제 초대 수락 증거로 보지 않는다.
- F040/O01·O02: 두 줄 Add An Image→내용 없는 타일+제거 X→사용자가 선택한 파일 미리보기를 대조했다. 읽기 상태는 빈 타일을 유지하고 접근성용 처리 안내를 별도로 둔다. 원본 로딩 시간·원본 로고 파일·업로드 정책은 미수록; PNG/JPEG/WebP 2MB와 실패/취소/재시도는 로컬 선택이다.
- F118/O01·O02: Enabled/Disabled(선택 빨강), slug/View Profile 유지, 저장 성공 토스트를 대조했다. 저장 전 취소는 공개 상태를 바꾸지 않고 저장된 off만 익명 로컬 /u/:slug에서 안내한다. 이 안내 화면은 원본 미수록 목 화면이며 /share/sample을 차단하지 않는다.

### 발견한 결함·보완과 재검토

1. 같은 설정 경로의 새 이력에서도 이전 회사 저장이 완료될 수 있었다. location.key를 저장·조회 수명에 포함해 취소하되 현재 초안을 보존하고 명시적 재시도를 허용한다.
2. 같은 이력 변경 뒤 이전 로고 읽기가 늦게 반영될 수 있었다. 파일 작업·재시도 대상을 이력/시나리오 수명에 연결했다. bitmap 처리와 임시 URL 해제는 기존 파일 처리 경계를 유지한다.
3. 주소 닫기의 정리되지 않는 animation frame을 렌더 완료 시 ref 초점 복원으로 대체했다. 공개 프로필 main에 RouteFrame의 초점 대상도 연결했다.
4. 작업 후 재대조에서 저장 성공 알림이 다음 이력에 남는 것을 추가 수정했다. 성공 알림도 이력/재조회/시나리오 변경에서 해제한다. 새 회귀 assertion을 포함한 G15 DOM4개를 다시 통과했다.
5. FRONT_AGENT·G15 기준·직접 소비 코드·원본을 다시 확인했고, 발견한 실행 가능한 결함을 G16로 넘기지 않았다.

### 검증·잔여

- 실제 Router 신규 DOM4/4, G13 DOM10·G14 DOM4·회사 설정 store4·브랜드 store5 포함 관련5파일27/27 통과(26.81초). 알림 추가 수정 후 G15 DOM4/4 재통과. G14 전체240은 이전 실행이며 합산하지 않는다.
- app 타입 --noEmit --incremental false 및 변경 파일 lint --no-cache 통과. 메모리 Vite build write:false, 1973 modules/출력3개 통과. Browserslist 구형 데이터 경고만 유지.
- 파일 테스트는 OS 선택창·이미지 디코딩을 대체하고 읽기 취소/URL 수명만 검증했다. 실제 파일 디코딩·시각 표시·네이티브 모달/좁은 화면·IME/보조기술·브라우저 네트워크는 미검증이다. 연결된 브라우저 세션/서버가 없는 환경 한계다.
- F039/A01·F040/A01·F118/A01: 실제 폰트/촬영 조건/정밀 간격·원본 로고·전체 저장 시점의 서버 정책·공개 URL off/재활성화의 실제 도착 화면 미확인. 시각 차이를 허용 완료로 처리하지 않는다.
- 기존 문서의 회사 정보/로고 스냅샷 반영과 실제 고객 포털은 아직 구현되지 않은 문서 Goal/G80의 소비 검증 대기이며 현재 목 공유 화면과 구분한다.
- 원본 ANALYSIS/PNG, BE/API/DB/환경 변경 없음. 새 evidence·임시 파일·결과 문서 없이 기존 결과/색인을 갱신한다. 로컬 커밋 후 G16으로 진행하며 push·배포 없음.

<a id="g15-ime-recheck"></a>
## 추가 검토·주소 조합 수명 보완 — 2026-11-27 KST

설정 페이지와 초기 대시보드 모달에서 조합 중 Escape가 주소를 닫는 문제와, 조합 종료 없이 취소한 뒤 저장이 잠기는 문제를 새 DOM4개에서 재현했다. 주소 조합 이벤트를 부모 폼과 분리하고 닫기에서 초기화하며 조합 중 Enter/Escape를 저장·취소로 해석하지 않도록 수정했다. F03904–06의 하위/전체 Save 구분을 보존했다. 관련22/22 후 최종 전체42파일260/260·app/node 타입·전체 lint·메모리build 통과. 원본 네이티브 IME 정책을 확인한 것은 아니며 OS IME/실제 브라우저·시각/원본 대기는 유지한다. [이번 4항목 재검토·다음 작업](G18_RESULT.md#g14-g18-additional-review).

<a id="b07-g15-20261203"></a>
## B07 묶음 G15 보완 — 2026-12-03

기준 HEAD `a143e7ba` / main / 착수 clean. 최신 승인은 [B07~B13 묶음 운영](../../BONSAI_PARITY/EXECUTION_PLAN.md#batch-operation-20261203)이며 이 결과는 G15에 한정한다. G16 공유 소비자 회귀와 원본 공통 준비는 별도로 구분한다. **코드·자동 검증 반영 / 실제 브라우저·시각 동일성·사용자 직접 검수 대기**. 과거 실행·build·실패 결과는 당시 이력으로 보존한다.

### 수용 기준과 영향

FRONT_AGENT 및 ENGINEERING_REVIEW_CHECKLIST의 책임·상태·접근성·주석·목 경계·테스트 규칙, 상위 AGENT, PARITY 다섯 문서/BP-008/B07, G15/G16 명세와 기존 RESULT를 대조했다. 별도 선행 R Goal은 없으며 G13 회사 저장과 G01/G14 조립 연결만 참고했다.

주소 하위 Save는 편집 초안에만 반영되고 전체 Save는 같은 회사 ID에 저장되어야 한다. 취소·새 이력·사용자/workspace/Reset·시나리오 변경 후 오래된 이벤트와 읽기/저장 결과를 거부해야 한다. 공개 프로필 off와 고객 포털, 국가와 통화를 분리한다. 오류·취소·제거 후 초점은 외부 제어를 빼앗지 않아야 한다.

영향은 company-settings 편집기·주소·로고·CompanyDetailsDialog 및 AppShell의 읽기 전용 실제 이력 포트다. G16 공유 로고 훅/CompanyTools를 회귀했다. 회사 ID·정상 저장 데이터·G13/G07/인증 인계를 변경하지 않았다.

### 직접 확인한 원본

| Flow | 실제 열람 | 관찰 범위 |
| --- | --- | --- |
| Dashboard/Adding company details | 01~08 PNG 8개 | 회사 모달·이름·주소 하위 폼·Save Address·국가 변경·통화·전체 Save·대시보드 연결. 하단 업무 집계는 이번 수정 대상이 아니다. |
| Dashboard/Adding company details/Uploading company logo | 01~04 PNG 4개 | Add An Image → 빈 타일과 Remove → 로고. 01/04는 앞 흐름 06/07과 같은 화면이며 중복으로 구분한다. |
| Settings/Disabling public profile | 01~03 PNG 3개 | Enabled → 붉은 Disabled → 저장 성공 알림. slug와 View Profile은 남는다. 실제 공개 도착 정책은 미수록이다. |

저장된 Gummble 원본 15단계(고유 화면 13개)를 직접 열람하고 관련 ANALYSIS/UI 요소와 대조했다. G16 공통 준비의 Editing branding settings 01~06은 G15 원본 수에 포함하지 않는다. 새로운 보관본/MCP 자료 생성은 없었다. 그림·문구를 업무 ID나 권한 정책으로 해석하지 않았다.

### 결함과 두 차례 검토

| 분류/ID | 발견·수정 | 코드와 검증 근거 |
| --- | --- | --- |
| 구현 결함 G15-D01 | 실제 라우터 이동 직후 이전 폼이 저장할 수 있었다. 실제 key/runtime/settingsScenario 구독과 AbortSignal로 정리 전 입력·저장·로고 처리를 거부한다. | use-company-entry, use-company-editor, use-company-logo. 신규 DOM 실패 재현 후 통과. |
| 구현 결함 G15-D02 | 새 이력에서 이전 조합 상태 때문에 Save가 막혔다. 조합/오류/진행 상태를 새 방문에서 초기화하되 기존 계약의 회사 초안은 보존한다. 종료 직후 keyCode229도 차단한다. | company-settings-entry, company-address-entry. |
| 구현 결함 G15-D03 | 주소 취소가 다른 제어로 옮긴 초점을 빼앗았다. 주소 내부 소유 초점만 복원하고 빠른 입력은 함수형 갱신으로 합친다. | AddressEditor. 외부 초점 신규 DOM 실패 재현 후 통과. |
| 구현 결함 G15-D04 | 저장 취소/로고 제거 후 제어 소멸로 초점이 유실되고 저장 오류 연결이 부족했다. 소유 초점일 때만 Save/로고 선택/오류 요약에 복원한다. | useCompanyEditor, LogoPicker, form aria-describedby. |
| 기존 계약 보존 | 같은 회사 ID·주소/전체 Save·국가/통화 분리·owner 명령 경계·slug 검증·프로필/포털 분리·G16 필드 병합. | 설정 store4/branding store5 및 연결 DOM. |

1차 규칙 검토: page는 화면을 조립하고 feature hook이 초안·요청·초점을 소유한다. AppShell은 feature 정의 포트를 주입하며 feature가 app을 import하지 않는다. store는 역할·revision·필드별 병합을 계속 책임진다. 변경 함수의 한 줄 한글 책임 주석을 실제 책임과 대조했다. controller·구독·bitmap.close·object URL revoke를 정리한다. URL/로그에 파일·회사 입력을 추가하지 않았고 실제 API는 없다. Query key/조회 캐시는 N/A(직접 메모리 store), Admin/API 규칙은 FE 목 범위 밖이다. 실제 반응형/네이티브 키보드 검증은 대기다.

2차 원본·명세·연결 검토: 원본의 하위/전체 Save와 로고 중간 표시를 보존했다. G13 저장값/G16 필드/포털을 분리했다. 추가 취소·제거 초점 결함도 수정하고 기존 요청 identity로 오래된 취소를 거부했다. 마지막 검토에서 대시보드 모달 닫기에도 실제 방문 guard를 적용했다. 현재 검토 범위의 해결 가능한 결함은 해소했으며 DOM으로 확인하지 못하는 실제 위치·시각을 완료 처리하지 않았다.

### 이번 검증과 실패 이력

- 신규 DOM 3건은 수정 전 모두 실패: 오래된 저장으로 `Stale company` 반영, 재진입 뒤 저장 알림 없음, 주소 취소의 외부 초점 탈취. 수정 후 G15 DOM 7/7, 설정·브랜딩 연결 3파일 15/15 통과.
- 추가 수정 뒤 company-settings-entry11(StrictMode), company-address-entry4, company-settings store4, branding-entry4, branding store5, app-shell-entry20 = **6파일 48/48** 통과(63.33초).
- 마지막 모달 닫기 guard 뒤 영향받는 company-address-entry **4/4** 재검증 통과(15.69초). 동일 테스트를 전체 고유 건수에 더하지 않는다.
- Node stdin `startVitest`: config/configFile false, cache false, coverage false, fsModuleCache false, client/ssr optimizer false, threads/maxWorkers1, React plugin, jsdom/setupFiles, stdout. NODE_DISABLE_COMPILE_CACHE=1/JITI_CACHE=false/JITI_FS_CACHE=false. 임시 config·보고서·cache·build를 만들지 않았다.
- `node node_modules/typescript/bin/tsc -p tsconfig.app.json --noEmit --incremental false`, 변경 파일 `eslint --no-cache`, `git diff --check` 통과. 마지막 guard 뒤 타입/lint도 통과했다.
- Browserslist의 오래된 데이터 경고는 보존하고 의존성을 갱신하지 않았다. 실제 브라우저·네트워크·build·다운로드는 실행하지 않았다. DOM의 bitmap/object URL 대체는 실제 파일 선택/디코딩 검증과 다르다.

### 잔여와 후속 확인

- G15-V01: 실제 폰트·정밀 간격·원본 로고/촬영 조건과 작은 시각 차이는 미확인이다. 목 Discard·오류/취소 제어는 원본에 없는 접근성/시험 UI다. 현재 CSS를 원본 확정 수치로 기록하지 않는다.
- G15-U01: 실제 로고 허용값·저장 서버 정책·Save Address의 서버 저장 여부·프로필 off 도착 화면·새 문서 반영의 원본 정책은 부족하다. 관련 원본/보관본이 확보되어야 판단할 수 있다. 기존 F039/F040/F118·BP-008 잔여에 연결한다.
- G15-E01: 실제 Tab/OS IME/파일 선택·디코딩/스크롤·가림/320·375px/200%/브라우저 network/사용자 검수 대기. 후속 브라우저 실행 조건에서 확인한다.
- M01: 초안 유지·메모리 저장·검증/오류 시나리오·접근성 처리는 기존 목 계약이다.
- 과거 RESULT의 문서/포털 미착수 설명은 당시 이력이다. 현재 proposal/contract/invoice store는 snapshotDocumentBranding을 소비하고 기존 문서와 새 기본값을 분리한다. 고객 포털도 구현되어 있으며 이번에는 공유 경계만 확인했다.

후속 웹 origin에서 `/app/settings/company?keep=audit#draft`: owner `preview-a` → 주소 하위 Save → Discard → 재입력/전체 Save → AccountMenu 회사명과 `/u/studio-a` 확인. Enabled/Disabled는 전체 Save 이후 공개 프로필에 반영되고 `/share/sample`과 분리된다. 국가/통화/이름을 바꿔도 company-studio-a는 유지한다. `/app` Add Details에서 주소 Escape/모달 닫기, 로고 교체/제거/실패, slow/save-error/read-error의 취소·재시도·초점을 확인한다. member `preview-b`는 읽기 전용이며 이전 owner 이벤트가 저장하지 않아야 한다. G16 `/app/settings/branding`에서 같은 로고와 별도 브랜드 저장값이 보존되어야 한다.

회사 저장값과 로고 File은 provider 방문 메모리다. 일반 로그아웃 뒤 같은 계정 재로그인에서는 저장값이 유지되지만 UI 초안/요청은 scope 변경으로 폐기한다. 같은 회사 페이지의 새 이력에서는 기존 편집 초안을 유지하고 조합·오류·진행은 초기화한다. Discard는 현재 저장값을 다시 읽는다. Reset/provider 재생성/새 문서는 fixture로 초기화한다. object URL은 파일 교체·제거·unmount 때 revoke한다. 실제 회사/메일/초대/PDF/서버 데이터는 생성하지 않는다.

### G15~G16 묶음 종료 연결 검토 — 2026-12-03

Goal별 커밋 G15 `b28b2bd7`, G16 `2a51034a`. 각 커밋 뒤 실제 AppShell 포트 소비, 회사/브랜드 필드 병합과 logo revision, 기존 문서 snapshot 호출, scope/이력/취소/초점 연결을 다시 검토했다. 이번 G15 48건과 G16 34건은 일부가 겹치므로 합산한 고유 수로 표현하지 않는다. 추가 실행을 요구하는 새 코드 변경이나 실패는 없었으며 전체 FE 테스트를 반복하지 않았다. 원본 범위는 회사8·로고4·공개 프로필3·브랜딩6단계, 중복 화면을 구분한다. 해결 가능한 발견 결함은 반영했으나 원본 근거/정밀 시각/실제 브라우저/사용자 검수는 대기다. 다음 승인 묶음 G17~G18로 순차 진행한다.
