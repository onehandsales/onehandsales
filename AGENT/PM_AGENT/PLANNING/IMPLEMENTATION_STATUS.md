# Implementation Status

갱신 2026-12-14. TG00~TG42의 준비·디자인·개발 검증과 인계를 마쳤다. 사용자 직접 검수 순서 1·2를 정상 확인했고 순서 3부터 이어간다.

main 통합 때 5173에서 홈·가입·로그인 화면을 확인했다. 개발 검증의 상세 범위와 사용자 직접 관찰은 각각 TG 결과와 TG42를 따른다. Backend·DB·Admin 기록은 각 확인일 기준이다.

## 작업 위치와 근거

- 현재 작업 폴더는 `onehandsales`이며, `main`의 `690ad44`에서 토스 방향 구현을 통합했다. `main`에 추가한 `toss/` 이미지·출처·학습 자료를 함께 보존한다.
- `onehandsales-toss-batch1`과 `651ccd87`은 통합 전 작업과 5250 검수 빌드의 출처다.
- [TG별 실행 순서와 결과](../../../TODO/TOSS_UXUI_PLAN/GOAL-WORK-ORDER.md), [대응표](../../../TODO/TOSS_UXUI_PLAN/COVERAGE.md), [최종 인계·추가 검토](../../../TODO/TOSS_UXUI_PLAN/TG42.md#final-front-agent-followup), [현재 FE 안내](../../../FE/user-web/README.md)를 정본으로 읽는다.

## 진행 경과

Attio 기반 범용 CRM에서 출발해 Bonsai FE 목 구현 G00~G84를 진행했다. BONSAI_PARITY B01~B13 보완·개발 검증, B14 분류·판정과 웹 검수 인계, 사용자 관찰·위임 검증을 거쳤다. UWR-001·002는 수정 뒤 사용자가 두 건 모두 정상이라고 확인해 종료했다.

이후 OneHand CRM의 이름·기존 로고와 토스 공개 웹의 단순한 탐색·정보 위계·여백을 기준으로 UX/UI를 재작업했다. Bonsai 자료는 업무 기능·상태·데이터 연결의 보존 근거다. [TG01 디자인 방향](../../../TODO/TOSS_UXUI_PLAN/TG01.md#tg01-design-approved)은 사용자 확정 상태이며, 전체 화면의 사용자 최종 검수와는 다르다.

<a id="current-stage-progress"></a>
## 6단계·43개 Goal의 현재 상태

| 단계 | 범위 | 현재 도달점 |
| --- | --- | --- |
| 1. 착수 기준 | TG00 (1개) | 범위·이전 완료/대기·선행 조건 확인 완료 |
| 2. 대표 디자인·공통 기반 | TG01~TG06 (6개) | 대표 방향 사용자 확정, 다국어·공통 UI·탐색·홈 개발 검증 완료 |
| 3. 고객 | TG07~TG08 (2개) | 고객 목록·생성·상세·업무 연결 개발 검증 완료 |
| 4. 내부 업무 | TG09~TG32 (24개) | 프로젝트·작업·시간·서비스·문서·폼·예약·장부·설정·구독·추천 개발 검증 완료 |
| 5. 공개 웹·인증 | TG33~TG39 (7개) | 공개 탐색·자료·도구·가입·온보딩·로그인·복구 개발 검증 완료 |
| 6. 통합·인계 | TG40~TG42 (3개) | 통합/화면 검증과 최종 추가 보완·인계 완료, 사용자 직접 검수 대기 |

재작업 묶음 1~12, TG24 뒤 별도 TG18, 최종 TG40~42까지 진행했다. 이 6단계 분류와 실행 묶음 번호, 사용자 웹 검수의 업무 순서 9개는 서로 다른 구분이다. 새 Goal이나 새 개발 묶음을 추가한 것이 아니다.

## 완료의 의미와 검증 한계

- 현재 대상은 `FE/user-web`의 목 인증·메모리 업무 저장소다. 한국어 기본, 일본어·영어를 지원하고 사용자 원문·ID·관계·금액·권한을 보존한다. 실제 API/서버 영속성/외부 연동이나 실서비스 완료를 뜻하지 않는다.
- [TG40](../../../TODO/TOSS_UXUI_PLAN/TG40.md#tg40-final-integration)의 전체 Vitest 2,122건은 2,117 통과·5 실패였고, 동일 코드의 영향 4파일 48건 재실행이 통과했다. 전체 재실행 무실패로 바꾸어 기록하지 않는다.
- [TG41](../../../TODO/TOSS_UXUI_PLAN/TG41.md#tg41-final-coverage)의 Chrome·세 언어·1440/390/320px 진입 및 상태 검증과 [추가 보완](../../../TODO/TOSS_UXUI_PLAN/TG42.md#final-front-agent-followup)의 build/lint·영향 검사·브라우저 결과를 보존한다. 모든 상태 조합·모든 환경의 무결함을 보증하지 않는다.
- 실제 OS IME·기기·Safari/Firefox·원어민 감수 등 미실행은 해당 결과를 따른다. VoiceOver 음성 검증은 사용자 요청으로 제외했고 UWR-001·002는 종료 상태다.

## 남은 범위와 다음 순서

현재 다음 단계는 [TG42의 업무 순서](../../../TODO/TOSS_UXUI_PLAN/TG42.md#사용자-웹-검수-순서)에 따른 사용자 직접 웹 검수다. 발견 사항은 해당 TG에 기록해 수정·재검증하고 사용자 확인을 받는다. 요구사항 명세 → 기능 명세 → DB 설계 → API 설계는 검수 이후 별도 요청으로 진행하며 이번 문서 갱신에서 작성하지 않는다.

[결정·대기](../../../TODO/TOSS_UXUI_PLAN/DECISIONS-AND-BLOCKERS.md)의 G06 파일 수신/Office, 미수록 정책·자료·별도 확장과 [BP-052](../../../TODO/BONSAI_PARITY/BACKLOG.md#BP-052)의 청소 범위 변경·세금·정산 질문을 유지한다. 기존 목 모델·계산·권한 구현은 검토할 동작 근거이며 확정 DB/API 계약이 아니다.

사용자 검수 1·2는 5250에서 확인했다. 기존 검수 데이터로 이어갈 때는 같은 5250 탭을 사용한다. 통합 후 main의 개발 환경은 기본 포트 5173이다.

## 2026-11-15~22 소스·구현 기록 — 이력

이 절은 당시 판단과 검증 기록이다. 상단의 현행 상태와 구분하며 과거 미착수·설계 병행 표현을 현재 실행 지시로 적용하지 않는다.

> 기존 소스 확인 기준: 2026-11-15. 목표·참조 갱신: 2026-11-17. 아래 구현 기록은 이번 문서 변경에서 코드·DB·런타임으로 재검증하지 않았다.

Status: Current source baseline
Checked: 2026-11-15

현재 실행 코드와 Bonsai 전환 목표를 분리한다. 이번 변경은 문서 정비이며 DB/API/FE 전환 완료를 뜻하지 않는다. 원격 DB 적용 상태와 배포 사이트는 이번 조사에서 확인하지 않았다.

## Backend

단일 NestJS modular monolith + Clean Architecture다. 소스 모듈은 `auth`, `user`, `workspace`, `object-definition`, `list-definition`, `view-definition`, `attribute-definition`, `record-definition`, `error-report`, `support-request`, `public-contact-request`, `health`가 있다.

- 로그인 provider·교환·갱신·로그아웃, 사용자/관리자 권한 확인, 프로필·기기 관리.
- 온보딩 완료 처리와 OWNER Workspace 보장, Workspace 생성·사이드바·기본 Workspace 조회.
- Object/List 생성·사이드바 조회·순서 변경.
- Attribute 생성·조회·수정·순서 변경.
- Record 생성 폼·목록·생성·인라인 값 변경.
- View 헤더·메뉴·TABLE/KANBAN/LIST 데이터, 설정 options/configuration/preview/save.
- 컬럼 설정, 즐겨찾기 및 순서 변경.
- 오류·지원·공개 문의 접수와 Health.

다섯 CRM 정의 모듈의 HTTP handler는 Object 3 / List 3 / Attribute 5 / Record 4 / View 18개다. API 수는 제품 흐름 완성도를 의미하지 않는다.

## DB

[schema.prisma](../../../BE/prisma/schema.prisma)에는 **32개 model, 25개 enum**이 있다. Workspace/Team/Actor와 Object/Attribute/Record/List/Entry/View는 이미 존재한다. Kit 모델은 없다.

현재 구조는 범용 정의·값 모델이다. Bonsai의 고객·거래·견적·문서·프로젝트·청구 기능으로 전환한 상태가 아니다. 전체 모델별 설명과 전환 후보는 [BONSAI_SCHEMA_PLAN](../../SOFTWARE_AGENT/DB_SCHEMA/BONSAI_SCHEMA_PLAN.md)에 있다.

ViewType은 11종이지만 본문은 TABLE/KANBAN/LIST에 구현이 집중되어 있다. CHART/DASHBOARD enum과 Widget 테이블만으로 대시보드 기능이 완료됐다고 볼 수 없다.

## User Web

2026-11-22 최신 추가: G30 커밋 12b20736 이후 G31 템플릿 적용·독립 복사·실패/취소·이력 누락을 보완하고 두 차례 검토와 G30 연결 회귀를 수행했다. 단위100/100, 개발 영향57/58 후 수정 대상9/9, 빌드 전체160/161 후 최신 빌드 대상9/9 통과. 최초 hash 복귀 실패와 수정 후 통과를 구분한다. 원본7상태 비교·자료/시각/환경 대기는 유지하며 G32 이후는 미착수다. [G31 결과](../../../TODO/BONSAI_FE_MOCK_PLAN/RESULTS/G31_RESULT.md). Backend/DB/Admin 재검증 아님.

2026-11-22 이전 추가: G30 작업 템플릿 작성의 목 구현·누락 보완·두 차례 검토·12상태 비교를 수행했다. 단위97/97, 개발 영향48/49 후 수정 대상5/5, 빌드 전체156/157 후 최신 빌드 영향10/10 통과. 최초 실패와 수정 후 재실행을 구분한다. G31 적용·독립성 연결은 G30 커밋 이후 진행하며 자료·시각·환경 대기를 유지한다. [G30 결과](../../../TODO/BONSAI_FE_MOCK_PLAN/RESULTS/G30_RESULT.md). Backend/DB/Admin 재검증 아님.

2026-11-22 이전 추가: G29 보관·삭제의 관찰 범위 목 구현·두 차례 검토·연결 회귀를 수행했다. 단위93/93·개발 영향 범위58/58·빌드 전체152/152 통과. G28 dc631acf 이후 별도 진행했으며 초기 실패·재실행과 자료·시각·환경 대기를 구분한다. [G29 결과](../../../TODO/BONSAI_FE_MOCK_PLAN/RESULTS/G29_RESULT.md). Backend/DB/Admin은 이번에 재검증하지 않았다.


2026-11-22 추가: G28 상태 정의·완료 표시의 관찰 범위 목 구현·두 차례 검토·비교를 수행했다. 단위90/90·빌드 E2E147/147, 개발 전체140/147 뒤 시간 초과/시험 준비 문제 보완 대상11/11 통과. 최초 실패와 재실행을 구분하며 자료·시각·환경 대기는 유지한다. [G28 결과](../../../TODO/BONSAI_FE_MOCK_PLAN/RESULTS/G28_RESULT.md). Backend/DB/Admin의 아래 과거 상태는 이번에 재검증하지 않았다.


이전 FE 상태(2026-11-21): G01~G15 관찰 범위 목 구현 후 감사 결함 5건·G13 복귀 정책·문서를 보완했다. 타입/lint/build·unit42/42·개발/빌드 Chromium90/90씩 통과, 실제 API/외부 요청0. [재점검 결과](../../../TODO/BONSAI_FE_MOCK_PLAN/RESULTS/G01_G15_RECHECK_RESULT.md). 원본/시각/환경·R 전체 대기를 유지한다. 아래 표는 2026-11-15의 이전 실행 구조이며 현재 목 화면 목록은 [User Web README](../../../FE/user-web/README.md)를 따른다. Backend/DB/Admin 상태는 이번에 재검증하지 않았다.

| route | 현재 역할 |
| --- | --- |
| `/app` | 기본 Workspace로 이동 |
| `/app/workspaces/:workspaceId` | Workspace 홈; 업무 대시보드는 미완성 |
| `/app/workspaces/:workspaceId/objects/:objectDefinitionId` | Object 소스의 View 화면 |
| `/app/workspaces/:workspaceId/lists/:listDefinitionId` | List 소스의 View 화면 |
| `/app/workspaces/:workspaceId/view-definitions/:viewDefinitionId` | 특정 View 화면 |
| `/app/more` | 기존 더보기 |
| `/:locale/onboarding` | 직업 선택 UI·완료 처리; 직업 기반 Kit 생성은 없음 |

계정 설정, 도움말, 지원/오류 접수, locale 공개 사이트가 있다. `/app/contacts/*`, `/app/products/*`, `/app/deals/*`, `/app/export`는 과거 경로의 redirect다.

View 설정은 임시 편집 → 미리보기 → 저장/되돌리기이며 낙관적 버전 충돌을 처리한다. Bonsai 화면별로 조사할 저장 방식과 구분한다. `schedule`, `meeting-note`, `trash`는 업무 기능 완성의 증거가 아닌 잔여 feature 경계다.

## Admin Web

`/login`, `/`와 `GET /admin/api/me` 권한 확인이 중심이다. 운영 CRM 관리 화면 전체가 구현된 상태는 아니다.

## 미완성 / 새로 필요한 범위

Bonsai의 고객·거래·견적·합의 문서·프로젝트·작업·시간·청구·수금·포털·인력·보고서·자동화·연동·설정 등의 전체 목표는 [기능 대응표](BONSAI_FEATURE_PARITY_MATRIX.md)로 관리한다.

과거 고정형 Company/Contact/Product/Deal 구현은 제거된 이력이 있다. 그 사실이 새 Bonsai 연락처 모델 도입 금지를 의미하지 않는다. [당시 제거 기록](../../SOFTWARE_AGENT/DB_SCHEMA/LEGACY_REMOVED_DOMAINS.md), [2026-11-14 회고](PROJECT_RETROSPECTIVE.md)는 역사 자료다.

## 검증 범위 표시

이 문서는 소스, Prisma, controller, route와 문서를 대조한 결과다. 이전 날짜의 테스트 통과를 이번 실행 결과로 재사용하지 않는다. 이번 문서 작업의 검증은 [검토 기록](../../SOFTWARE_AGENT/COMMON/DOCUMENTATION_REVIEW_20261115.md)에 기록한다.
