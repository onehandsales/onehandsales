# 5단계 DB/API 상세 설계 공통 작업 규칙

5-5~5-29에서 한 번에 한 단위의 DB와 API를 함께 작성한다. [작업 단위 목록](DETAILED_DESIGN_PLAN.md#units)에서 해당 단위를 찾고 아래 순서로 진행한다. 산출물이 갖춰지면 **작성 완료 / 별도 검토 대기**로 멈춘다. 부족한 경우에는 [부분 작성 기준](#self-check)을 따른다. [작성 요청 예시](#work-request) · [별도 검토 절차](DESIGN_REVIEW_RULES.md) · [현재 진행 기록](EXECUTION_PLAN.md)

<a id="scope"></a>
## 1. 시작본과 작업 범위를 확인한다

1. 저장소 루트에서 `git branch --show-current`, `git rev-parse HEAD`, `git status --short --branch --untracked-files=all`, `git diff`, `git diff --cached`를 확인한다. 기존 변경을 파일·구간별로 구분하고 대상 미추적 문서는 본문까지 읽는다. 로컬 추적 브랜치와 실제 원격 확인을 구분한다. 종료 시 같은 범위를 비교하고 기존 변경을 복원·덮어쓰기·삭제하거나 임의로 stage하지 않는다.
2. [계획 현황](README.md), [실행 순서와 최신 회차](EXECUTION_PLAN.md), [진행 규칙](DETAILED_DESIGN_PLAN.md#workflow)을 대조한다. 예상 브랜치·수량·상태와 다르면 차이부터 기록한다. 날짜가 붙은 당시 결론은 남기고 현재 안내를 정정한다.
3. 해당 단위의 요구·소유 API·객체·산출물·의존성·완료 조건·검토 집중점·미결을 읽는다. [요구 배정](DETAILED_DESIGN_PLAN.md#requirement-map), [API 소유표](DETAILED_DESIGN_PLAN.md#api-map), [객체 소유표](DETAILED_DESIGN_PLAN.md#object-ownership)에서 역으로도 찾는다. 선행 작성·별도 검토의 수정 근거와 잔여를 읽고, [후행 연결표](DETAILED_DESIGN_PLAN.md#cross-unit-review)에서 **이번에 다시 확인할 항목**과 **다음 소유 단위가 확인할 항목**을 나눈다.
4. API별 정본은 `COMMON/API-SPEC`, 객체별 정본은 `COMMON/DB-SCHEMA`의 지정 파일이다. 공유 파일은 API ID·하위 객체·절마다 담당 단위와 상세화 상태를 구분한다. 다른 단위에는 필요한 입력·출력·권한·공동 확정 조건과 재확인 담당만 넘긴다. 미작성 부분은 ‘연결 확인 대기’로 남긴다.
5. 기본 범위는 해당 계획 안의 문서와 로컬 소스 정적 대조다. 별도 승인 없이 다음 단위·6단계·제품 구현·실제 검증을 시작하지 않는다. 제품 코드, Prisma, SQL, AGENT, 실제 DB, 서버, 외부 서비스, 환경 파일, 캐시, 검수 탭, 목 데이터는 보존한다. 새 Goal·계획 폴더·중복 보고서·TODO_LOG를 만들지 않고 커밋·merge·push·배포하지 않는다.

<a id="sources"></a>
## 2. 현행 규칙을 설계 항목에 연결한다

[저장소 안내](../../README.md)와 [AGENT 시작 순서](../../AGENT/README.md)부터 읽는다. 아래 링크는 진입점이다. **PM_AGENT·UXUI_AGENT, SOFTWARE_AGENT의 BACKEND_AGENT·FRONT_AGENT·DB_SCHEMA·COMMON**의 하위 폴더 전체에서 현행 지침과 결정 상태를 확인한다. 각 영역의 README, ARCHITECTURE, CONVENTION, DECISIONS, ENGINEERING_REVIEW_CHECKLIST와 새로 생긴 문서도 포함한다. PM의 관련 PLANNING과 UXUI 근거, BE 지침, FE 루트와 User/Admin 각 앱의 README·아키텍처·작업 규칙을 함께 확인한다.

기존에 학습한 범위는 기준 커밋과 현재 파일 목록·본문 차이, staged·미추적 변경을 확인한 뒤 재사용한다. 새 문서·변경된 규칙·쟁점의 원문과 이번 동작의 실제 호출부는 직접 읽는다. 기준본을 특정할 수 없으면 다시 읽는다. 회차 기록에 직접 읽은 파일·절, 재사용한 기록과 비교 기준, 확인하지 못한 부분을 구분한다. 적용하는 규칙마다 `정본 절 → 설계 위치 → 지킨 조건 또는 예외와 근거 → 구현 때 검증할 사례`를 따라갈 수 있게 한다. 같은 조건은 공통 절을 한 번 연결하고 달라지는 지점만 적는다.

| 정본과 적용 범위 | 이번 설계에 남길 결과 | 별도 검토와 후속 구현에서 확인할 것 |
| --- | --- | --- |
| [PM](../../AGENT/PM_AGENT/README.md) · [결정 상태](../../AGENT/PM_AGENT/DECISIONS/README.md) · [000](../../AGENT/PM_AGENT/DECISIONS/000_확정_결정.md) · [관련 PLANNING](../../AGENT/PM_AGENT/PLANNING/README.md) | [제품 방향](../../AGENT/PM_AGENT/PLANNING/PRODUCT_DIRECTION.md)·[기능 대응표](../../AGENT/PM_AGENT/PLANNING/BONSAI_FEATURE_PARITY_MATRIX.md)·[구현 현황](../../AGENT/PM_AGENT/PLANNING/IMPLEMENTATION_STATUS.md)을 요구별 사용자·목적·포함/제외·수용 기준과 연결 | 목표, 이전 구현, 사용자 확인, 실연동의 근거와 날짜를 각각 확인 |
| [문서 작성](../../AGENT/PM_AGENT/CONVENTION/DOCUMENTATION.md) · [기획 검토](../../AGENT/PM_AGENT/CONVENTION/PLANNING_REVIEW_CHECKLIST.md) · [TODO 기술 기준](../../AGENT/PM_AGENT/CONVENTION/TODO_SOFTWARE_AGENT_REFERENCE.md) | 한국어 정본, FE/BE 책임, API별 필드 표와 처리 흐름, 선후행·질문·판정 근거 | 사용자 행동에서 구현 조건까지 양방향으로 추적하고 검토·구현 승인 단계를 분리 |
| [UXUI](../../AGENT/UXUI_AGENT/README.md) · [결정 현황](../../AGENT/UXUI_AGENT/DECISIONS/README.md) · [UX 026](../../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md) · [검토 기준](../../AGENT/UXUI_AGENT/UX_REVIEW_CHECKLIST.md) | [조사 절차](../../AGENT/UXUI_AGENT/PLANNING/GUMMBLE_RESEARCH_GUIDE.md)와 관련 [화면·흐름·문구](../../AGENT/UXUI_AGENT/PLANNING/README.md), 검수한 진입·입력·완료·복귀·접근성 조건 | 현재 조작과 오류 후 복귀, 언어별 정보 보존을 확인하고 모바일 조작·브라우저 실행 결과는 따로 기록 |
| [Software](../../AGENT/SOFTWARE_AGENT/README.md) · [전환 영향](../../AGENT/SOFTWARE_AGENT/COMMON/BONSAI_TRANSITION_MATRIX.md) · [구현 경계](../../AGENT/SOFTWARE_AGENT/COMMON/IMPLEMENTATION_BOUNDARY.md) · [오류](../../AGENT/SOFTWARE_AGENT/COMMON/ERROR.md) · [QA](../../AGENT/SOFTWARE_AGENT/COMMON/QA_CHECKLIST.md) | 기존 소비자 차이, 대상별 전환 순서, 오류 격리와 검증 계획 | 기존 API 목록과 [환경 기준](../../AGENT/SOFTWARE_AGENT/COMMON/ENVIRONMENT.md)의 설정 이름·용도를 소스와 대조한다. 비밀값은 열람·기록하지 않는다. 외부 연동·운영 검증은 실행 근거 필요 |
| [Backend](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/README.md) · [결정](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/DECISIONS/README.md) · [BE 지침](../../BE/AGENTS.md) · [검토표](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md) | 아래 4·6·8절의 계층, 호출 방향, 권한, HTTP, transaction, 관측 계약 | 실제 guard·port·adapter·필터와 비교하고 구현 시 금지 의존성, 권한·통합·회귀 시험 확인 |
| [Frontend](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/README.md) · [결정](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/DECISIONS/README.md) · [검토표](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md) · [FE 앱 경계](../../FE/ARCHITECTURE.md) | 아래 7~8절의 앱별 소비 경로, 상태 소유자, mock/live 전환과 복구·주석 | [User](../../FE/user-web/README.md)와 [Admin](../../FE/admin-web/README.md)의 route·client·의존성·실행 기준을 각각 확인 |
| [DB_SCHEMA](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/README.md) · [Auth](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/AUTH_USER_SCHEMA.md) · [시간 정책](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/TIME_AND_TIMEZONE_POLICY.md) | 아래 5·8절의 물리 사전, 관계·값 변환·보존·전환·한글 설명 | schema와 최종 유효 SQL의 차이를 확인하고 구현 시 실제 제약·주석·이행 결과 검증 |

**충돌 처리** — 최신 사용자 결정과 이 계획의 [FE 기준](REQUIREMENTS.md#fe-baseline-20261216)을 우선한다. 제품은 PM 000, 표현·상호작용은 UX 026과 이를 잇는 현행 결정, 기술은 각 역할의 유효한 결정·규칙에 맞춘다. [PM 036](../../AGENT/PM_AGENT/DECISIONS/036_bonsai_benchmark_transition.md)은 업무 조사 배경으로 구분한다. 과거 ‘미착수’, [FE 006](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/DECISIONS/006_bonsai_uxui_only_phase.md)의 목 전용 단계, Historical/Superseded 결정, [DB 전환 후보](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/BONSAI_SCHEMA_PLAN.md)는 시점과 적용 범위를 표시한다. FE로 확인된 동작은 재승인을 요구하지 않는다. 보안·무결성 제약이나 코드가 충돌하면 양쪽 근거, 유지할 사용자 결과, 변경 영향, 안전한 이행안, 막히는 범위와 결정 시점을 적는다. 실제 판단이 필요할 때만 [PM 021](../../AGENT/PM_AGENT/DECISIONS/021_user_decision_question_rule.md)에 따라 한 건씩 근거와 선택지를 제시한다.

<a id="evidence"></a>
## 3. 먼저 사용자 행동과 실제 근거를 잇는다

- [요구](REQUIREMENTS.md) → [기능명세](FUNCTIONAL_SPEC.md#function-index) → [관계](DATA_RELATIONSHIPS.md#objects) → [처리 경계](API_OUTLINE.md#requirement-map)를 기준으로 시작한다. 각 요구에 연결된 모든 명령·조회와 공통 품질 QUA-001~012의 적용 여부를 확인한다. [QUA-009](API_OUTLINE.md#api-req-qua-009)처럼 품질 요구도 직접 API를 소비할 수 있으므로 일괄 제외하지 않는다. 독립 HTTP가 없는 행동도 데이터 출처, 내부·기기·브라우저·정적 처리 위치와 공통 서버 검증, 전용 호출이 필요 없는 이유와 검증 방법을 남긴다. 새 테이블 필요성은 별도로 판단한다.
- [FE 역색인](FE_COVERAGE.md#requirement-evidence)에서 실제 route와 query·모달·연결 탭·선택지·복귀 호출을 찾는다. 입력 → 표시/숨김·검증 → hook·store·provider → adapter/client → 서버 처리 → 반환값 적용·실패·복귀를 따라간다. [Bonsai 근거](../../AGENT/UXUI_AGENT/PLANNING/BONSAI_BENCHMARK_RESEARCH.md)에서 [원본 분석의 해당 흐름](../../bonsai_analysis/FLOW_REVIEW_MATRIX.md)과 참조 자료를 찾고, [기존 구현](FE_COVERAGE.md#source-flows), [사용자 검수](../TOSS_UXUI_PLAN/TG42.md#tg42-nine-result-20261215)는 해당 조작과 대조한다. 원본에만 있는 기능, 목 성공·안내·표본값을 실연동이나 운영 정책으로 확대하지 않는다.
- [기존 BE 조사](EXISTING_BACKEND.md)에서 시작해 실제 모듈 등록과 HTTP 진입부터 use case·공개 port·저장소·transaction, 성공 mapper 또는 예외 필터와 소비자까지 확인한다. [Prisma](../../BE/prisma/schema.prisma)와 [migration](../../BE/prisma/migrations)의 생성 이후 변경·제거 SQL까지 따라간다. 목에서 끝나는 경로는 마지막 실행 지점과 필요한 연동을 나눈다. 구현이 없으면 검색 범위와 빠진 책임을 기록한다. schema·SQL로 실제 배포 DB나 이행 결과를 추정하지 않는다.
- **현행 사실 / 재사용 가능 부분 / 변경 필요 / 신규 제안 / 미결**을 구분한다. 각 판단에 파일·심벌 또는 근거 절을 붙인다. 기존 endpoint나 유사 모델만으로 전체 지원을 인정하지 않는다. 한 요구에 여러 API, 여러 요구에 같은 API를 허용한다. 추가·분리·통합·제거 시 원인과 영향, 전후 ID·소유자·소비자·수량을 함께 기록한다.

**범위를 정하는 방법** — 해당 단위의 요구·API·객체 목록에 소스에서 역으로 찾은 소비자와 누락 후보를 합친다. 각 행동에서 생성/편집, 단건/일괄, 공개/내부, 직접 진입/다른 업무에서 진입, 저장 전/후 취소를 비교해 다른 입력·권한·결과를 별도 사례로 남긴다. 집중 요청에 없는 예외도 포함한다.

- 직접 소유한 API·객체는 아래 4~6절을 모두 작성한다. 읽기 투영·브라우저 계산처럼 새 영속 객체가 없으면 원본 소유자와 조회·변환·권한·최신성 근거를 남긴다.
- 다른 단위의 API·객체는 필요한 분기와 실제 호출자, 제공값·소비값, 오류·복구·공동 확정까지 대조한다. 이미 작성한 정본에 모순이 있으면 근거를 남겨 바로잡고, 아직 미작성인 부분은 필요한 협력 조건과 재확인 단위만 적는다. 공유 요구 하나로 후속 업무 전체를 이번 상세 설계에 포함하지 않는다.
- 공통 품질도 각 요구의 수용 기준으로 되돌아간다. 예를 들어 [QUA-009](FUNCTIONAL_SPEC.md#fn-req-qua-009)는 파일별 형식·개수·용량의 출처, 바이트 접근과 교체 실패 뒤 기존 자료를 확인한다. [QUA-010](FUNCTIONAL_SPEC.md#fn-req-qua-010)은 규모·응답/복구 목표, 지원 환경·백업/복원과 장애 추적에 필요한 근거와 후속 측정을 연결한다(Q-026). [QUA-012](FUNCTIONAL_SPEC.md#fn-req-qua-012)는 안내·가격·혜택·법적 문구의 출처와 실제 제공 범위를 구분한다. 측정하지 않은 성능이나 미제공 기능을 약속하지 않는다.

<a id="contract"></a>
## 4. API별로 요청부터 응답까지 작성한다

[API_SPEC](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/CONVENTION/API_SPEC.md)와 [API_CONTRACT](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/CONVENTION/API_CONTRACT.md), [공통 계약 C01~C14](COMMON/API-SPEC/COMMON.md)를 적용한다. 공통 필드·오류는 해당 절을 링크하고 개별 분기와 차이를 적는다. 정본 안에서도 HTTP 목차와 본문 ID·method/path·판정을 대조한다. 아래 항목은 **각 소유 API와 action별로** 채운다. 해당 없음은 근거를 남긴다.

| 항목 | 정본에 들어갈 내용 |
| --- | --- |
| 식별과 소비 | ID·이름·목적·요구 ID, 호출 화면·행동·소비자, 소유 모듈과 전체 처리 책임자, draft, method/path, 기존 HTTP 재사용/변경/신규 판정과 근거 |
| 접근 | [C02](COMMON/API-SPEC/COMMON.md#access)의 접근 분류와 목적별 자격, 해당 분류에 필요한 현재 계정·세션·소속·역할·프로젝트·부모·모든 하위 ID·상태 검증, 허용/거절 시점과 최소 반환 필드 |
| 요청 필드 표 | DTO 이름, path/query/header/cookie/body 위치, 필드·타입·필수·nullable·기본값·단위·예시, enum 허용값·의미, 미지정(undefined)·전송 누락/null/빈 문자열/0/false, 배열 원소·개수·중복·순서, 잘못된 타입·중복 키·추가/금지·숨은 값, FE/서버 검증 차이와 원시 입력 변환 순서. 금지 필드는 정상 전송 예시에서 제외하고 거절 조건에 둔다. 전체 교체·부분 변경·추가의 의미를 구분 |
| 처리 순서 | 사용자가 달성할 결과와 업무상 거절 이유를 먼저 적는다. 인증·검증·인가·조회·외부 확인·변경·공동 확정·반환을 실제 순서로 적고 선행 확인과 후속 실행을 구분. 데이터별 생성/조회/수정/삭제와 판본, 서버·공급자가 결정할 ID·행위자·시각·상태·합계, 아래 5~6절 연결 |
| 성공 필드 표 | status·body 유무, 응답 DTO·필드·타입·필수·nullable 의미·출처·화면 사용처, 응답 헤더·쿠키 변화. 요청/응답 예시는 실제 타입·허용값·계산 결과가 맞는 안전한 표본으로 작성. 무본문은 `Body: 없음`을 명시하고 파싱 금지, 바이너리·multipart는 전송 형식·메타데이터·제한, 다운로드는 파일 응답과 오류 본문의 구분·브라우저 자원 해제까지 설명 |
| 목록·집계 | [C04](COMMON/API-SPEC/COMMON.md#lists)에 따라 검색·필터·정렬 주체, 동률 순서, 페이지 기본·상한·끝·빈 목록, 전체 건수·합계·내보내기의 대상과 단위. 내보내기는 같은 필터를 적용한다. 권한 필터를 페이지·집계 전에 적용하고 부분 실패와 빈 결과를 구분 |
| 오류·복구 | [C05](COMMON/API-SPEC/COMMON.md#errors)의 입력·인증·권한·없음/은닉·상태·충돌·중복·외부·내부 오류별 HTTP status, domain/application error code와 로그 수준, 실제 오류 body·안전한 안내, 필드 오류와 업무 거절의 구분, 입력 보존·재시도 가능 조건·재조회·복귀. 진단과 사용자 표시 분리 |
| 전환·검증 | [C12](COMMON/API-SPEC/COMMON.md#stage5-compatibility)와 구/신 DTO·status·쿠키·오류 매핑, 호환이 깨지는 변경과 영향받는 FE/BE·전환 순서, API별 event key·request ID·로그 허용/제거 항목, 수용 시나리오·미결·확정 차단 범위 |

**HTTP 진입** — [공통 HTTP](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ARCHITECTURE/SHARED_PRESENTATION.md)에 따라 등록된 middleware → 해당 guard·resolver → 전역 ValidationPipe와 파라미터 pipe → controller → use case를 구분한다. guard에서 거절한 요청은 인증 조회가 있어도 업무 처리에 진입하지 않는다. [현행 전역 설정](../../BE/src/main.ts)의 변환·whitelist·추가 필드 거절과 필드형 DTO 검증, UUID 경로의 ParseUUIDPipe를 대조한다. 필드가 전혀 없는 query/body는 `unknown`과 [EmptyRequestPipe](../../BE/src/shared/presentation/pipes/empty-request.pipe.ts)를 확인한다. 파싱·변환으로 사라질 중복 키나 잘못된 타입은 어느 단계에서 검출할 수 있는지 명시한다.

**모듈 협력** — [단일 NestJS modular monolith](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ARCHITECTURE/MODULAR_MONOLITH_AND_MSA.md)에서 [계층별 책임](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ARCHITECTURE/BACKEND.md)을 지킨다. presentation은 HTTP와 DTO·변환, application은 권한·처리 순서·transaction, domain은 업무 불변식, infrastructure는 저장소·외부 구현을 소유한다. 호출 방향을 `조정 use case → 소유 모듈의 공개 application/query port 또는 facade → 구현 adapter`로 그려 입력·결과·실패·context를 명시한다. module 등록·주입과 실제 호출 방향을 모두 대조한다. 순환 의존과 상호 명령 호출, 다른 모듈의 Prisma repository 공유, controller의 직접 저장, domain/application의 Prisma·Supabase·HTTP·구체 설정/로거 의존을 금지한다. domain은 NestJS를 import하지 않는다. application의 최소한의 DI용 데코레이터와 공개 계약의 타입을 구별한다. port·command·result에 Nest나 SDK 구현 타입을 노출하지 않는다. User 조회·Workspace 온보딩 등은 각 소유자의 공개 경계를 사용한다.

**권한** — User `/api/*`와 현재 플랫폼 확인 `GET /admin/api/me`의 소비자·응답을 분리한다. AuthGuard와 AdminGuard를 통과해도 업무 Owner 권한은 생기지 않는다. [인증](COMMON/API-SPEC/AUTH_API.md#transport), [제한 문맥](COMMON/API-SPEC/AUTH_API.md#challenge-wire), [현재 접근표](COMMON/API-SPEC/NAV_API.md#work-rights), [소속과 프로젝트](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#access)를 연결한다. 계정·소속 행·Actor·요청자·대상 ID를 구분하고, 개인·공개·제한 접근에는 목적별 조건만 적용한다. 메뉴·NAV·과거 권한·파일 ID로 실행을 승인하지 않는다. 인증된 본인 ID의 출처, 공간·소속 판본과 프로젝트 관계, 부모 및 각 하위 대상의 일치를 해당 접근 분류별로 확인한다. 상세·목록·선택지·검색·집계·파일 제공·변경·삭제·결과 재조회까지 검사하고, 권한 회수와 경합하는 쓰기는 최종 확정 시점까지 권한을 보장한다.

<a id="data"></a>
## 5. DB 객체별로 값의 출처와 수명을 작성한다

[DB01~DB08](COMMON/DB-SCHEMA/COMMON.md) 중 [사전 필수 칸](COMMON/DB-SCHEMA/COMMON.md#schema-template)을 기존·변경·신규 소유 객체별로 채운다. 소비만 하는 객체는 소유 절을 연결한다. 미작성이라면 예정 경로·담당 단위와 필요한 속성·제약·불일치를 적는다. 생명주기·소유권·독립 저장·감사·복구 근거를 먼저 확인하고 요구나 화면마다 테이블을 만들지 않는다.

1. **객체와 컬럼** — 업무 목적, 모듈, 재사용·변경·신규 근거, Prisma 모델·필드와 물리 테이블·컬럼명, Prisma/PostgreSQL 타입과 길이·정밀도, 필수/선택·null·기본값·단위, 생성·계산·변경 주체, 대응 DTO/내부 값, 보안·한글 설명을 적는다. 각 행을 생성하는 시점에 필수값과 참조 대상이 실제로 존재하는지 확인한다. [DB01](COMMON/DB-SCHEMA/COMMON.md#identity)의 편집 임시 키·영속 ID·외부 ID·공개 표시값·의도 키를 구분한다. 저장 후 항목 ID의 대응과 재편집 시 같은 부모인지 확인한다.
2. **관계와 조회** — 양방향 수량·선택성, PK·FK·UNIQUE·CHECK·복합 제약·부분 인덱스, ON DELETE/UPDATE, 공간·부모 일치, 소유자와 접근 범위, DB와 application 각각의 보장 범위를 적는다. [DB04](COMMON/DB-SCHEMA/COMMON.md#constraints)에 따라 조회 조건·정렬·선두 열·비용을 인덱스와 연결하고 별도 SQL이 필요한 조건을 구분한다.
3. **상태** — enum 값별 한글 의미와 파생 표시 여부, `현재 상태 → 행동/주체·자격 → 시간·판본 조건 → 변경 열·다음 상태 → 실패 시 유지값·재시도` 표를 쓴다. 허용·금지 전이, 생성·갱신·소모·만료·회수·정리 시각, 종결 후 새 시도와 재활성화 금지 조건을 명시한다. 업무·외부 전달·처리권 상태를 구분한다.
4. **값 변환** — [DB03](COMMON/DB-SCHEMA/COMMON.md#values)과 [C08](COMMON/API-SPEC/COMMON.md#values)을 연결한다. 금액은 통화와 최소 단위, 수량·단가·비율은 십진 정밀도, 계산 순서·반올림 시점·중간값·합계·JSON 안전 범위를 예시로 검산한다. 업무별 한도와 환산·통화별 집계 근거를 확인한다. 경과 초와 표시 수량을 구분한다.
   - [시간 정책](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/TIME_AND_TIMEZONE_POLICY.md)에 따라 날짜 전용은 달력 날짜를 유지한다. 사건은 UTC instant(`DateTime @db.Timestamptz(3)`, UTC ISO 응답)로 다룬다. 현지 날짜와 시각을 함께 받는 API는 시간대 메타데이터를 별도 필드로 받고, 이 값을 저장하는 업무 행은 [BE 검토표](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md)에 따라 **같은 행의 `timeZone` 컬럼**에 검증한 IANA ID를 둔다. 반복 일정의 현지 값과 기준 시간대, DST 중복·누락과 UTC 기준의 서버 만료 경계를 확인한다. 화면 표시 시각은 표시 기준에 맞게 변환한다. 프로필의 표시 시간대를 업무 계산에 일괄 적용하지 않는다.
5. **저장과 보존** — [DB05](COMMON/DB-SCHEMA/COMMON.md#retention)에 맞춰 원본 참조·독립 복사·snapshot별 고정 필드와 시점, 변경 전파, 삭제/복원, 신규 선택과 과거 표시를 구분한다. 선저장된 고객·프로젝트, 독립 설정, 파일 임시 수신·참조·실제 바이트 정리, 소속 회수·계정 삭제 요청·물리 삭제의 영향을 FK와 CASCADE 끝까지 추적한다.
6. **전환** — [DB06](COMMON/DB-SCHEMA/COMMON.md#transition)에 따라 기존 데이터의 공란·중복·고아·역할 매핑을 확인한다. 호환 구조 도입, 값 보정, 제약 검증·전환, 구 구조 정리의 선후를 정한다. 구형 쓰기가 보정한 값을 다시 깨뜨릴 수 있으면 보정 전부터 차단하거나 호환을 보장하고 읽기 전환 조건도 명시한다. 동시 쓰기 위험, 실패 시 중단·복구 방법과 되돌릴 수 없는 지점을 표시한다. 실제 이행은 후속 구현 범위다.

<a id="atomic"></a>
## 6. 저장·실패·경합을 요청 순서로 설명한다

[TRANSACTION](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/CONVENTION/TRANSACTION.md)과 [C06](COMMON/API-SPEC/COMMON.md#atomicity)을 따른다. 조회·변경 모두 C06 분류와 transaction 필요·없음·보류 및 이유를 쓴다. 불필요하면 `transaction: 없음`과 이유, 다중 조회면 필요한 일관성과 확보 방법을 적는다. 변경은 다음 질문에 **명령별로** 답한다.

| 질문 | 필요한 근거 |
| --- | --- |
| 어디까지 함께 확정하는가 | 조정 application, 독립 선저장·접수 snapshot, 공동 저장 객체·필수 업무/보안 이력·중복 결과, 별도 진단, 실패 지점별 rollback·남는 값. `TransactionManager`가 전달한 동일 `TransactionContext`를 참여 port가 끝까지 사용하며 infrastructure만 실제 client로 해석한다. domain 객체에는 context를 넘기지 않는다. |
| 어느 요청이 먼저 확정되는가 | 잠금 대상·전역 획득 순서·공유/배타 근거, 격리 수준·최신 인가 재검사, 없는 행의 동시 최초 생성, 부모·자식·설정별 revision 비교/증가와 생성·추가·같은 값의 예외, 조건부 갱신 실패·교착 후 재시도 범위. 일괄 요청은 각 대상의 권한·판본과 전체 확정 범위를 확인한다. DB 충돌 재시도는 외부 효과를 반복하지 않는 동일 명령에 한정한다. [공간과 업무 잠금](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#atomic)을 쓰는 모든 변경자와 대조한다. |
| 동일 요청을 어떻게 판별하는가 | 멱등 처리 필요성, 키 출처·사용자/공간/목적·대상 범위, 정규화한 입력 결합, 점유·결과·만료와 새 의도. 멱등 키를 쓰는 일반 업무는 현재 자격과 결과 조회 권한 → 동일 키·입력 확인 → 완료 시 당시 최소 결과, 미완료 시 진행·충돌 판정 → 새 실행에만 변경 전제·판본 검사 순서다. 같은 키의 다른 입력은 C06에 따라 충돌로 거절하며 비밀값은 입력 비교용 지문에서도 제외한다. 삭제·회수 뒤 과거 요청을 재생해 대상을 되살리지 않는다. 새 의도로 허용되는 재생성·재가입과 기존 이력 조회는 따로 판정한다. 처리권 만료·결과 보존 만료·업무 이력 보존을 나누고, 키 만료를 새 의도로 간주하지 않는다. 키를 쓰지 않으면 중복 효과 방지와 결과 확인의 대안을 적는다. |
| 자격이나 외부 결과를 잃으면 어떻게 하는가 | 인증·세션 회전·제한 증명은 목적별 검증·소모·회수와 비소모 조회권을 나눈다. 비밀번호·token·code·proof·비밀 응답은 일반 결과 캐시에 저장하지 않는다. 공급자 호출은 DB transaction 밖에 두고 호출 전후 장애, 외부 성공/내부 실패와 반대 순서, commit 후 응답 소실을 나눈다. |
| 누가 재처리하는가 | outbox·후속 기록의 필요/없음/보류와 근거, 작업 식별·처리권·기한·판본, 늦은 결과의 조건부 반영, 중복 callback 방지·대사 증거와 보상 책임을 적는다. 모듈 분리 시 동기 완료와 비동기 인계 지점을 구분하고 후속 전달이 필요하나 outbox를 보류할 때 `outbox: 보류`와 사용자 영향을 적는다. 재시도 수단이 없으면 `재시도 정책: 없음`, 대체 수단이 있으면 근거와 한계를 적는다. 기한 경과만으로 미호출을 추정하지 않는다. 결과 불명 시 확인 경로가 없으면 재실행을 멈추고 영향받는 계약의 확정을 보류한다. |

<a id="consumer"></a>
## 7. 화면과 서버에서 실패 후 복귀까지 추적한다

- [User Web](../../FE/user-web/ARCHITECTURE.md)과 [Admin Web](../../FE/admin-web/ARCHITECTURE.md)은 독립 앱이다. [User 구조](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/FRONTEND_USER_WEB.md)와 [Admin 구조](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/ADMIN_WEB.md)에 따라 앱별 app/provider가 필요한 실행 문맥을 조립하고 page가 route·화면 조합, feature hook이 조회·명령, component가 표시·입력, adapter가 DTO 검증·화면 모델 변환·오류 정규화, API client가 전송·인증 처리를 맡는다. User의 향후 실연동 token 주입·갱신은 공통 client, Admin 호출은 자체 `admin-api-client.ts`로 한정한다. [컴포넌트 기준](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/COMPONENT_DESIGN.md)에 따라 props·callback과 제어 상태의 소유자를 명시한다. page에서 feature 공개 API를 조합한다. 앱 간 내부 import·순환 의존, 공통 UI의 업무 판단, adapter의 JSX·화면 이동을 금지한다. 공통화와 새 의존성은 실제 사용처·기존 도구·크기·접근성·유지보수 근거를 남긴다.
- [상태 소유권](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/STATE_AND_DATA.md)과 [목 전환](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/MOCK_FIRST_DEVELOPMENT.md)을 확인한다. 공유해도 되는 조회 조건은 route/search params로 복원한다. 복잡한 User 폼은 React Hook Form·Zod 기준과 실제 사용처를 대조한다. 임시 UI·초안·파생값, 목 원본 store, 실연동 서버 상태와 TanStack Query 캐시를 구분한다. 패키지 선언과 실제 적용 범위를 구분하고 Admin에는 User의 도구를 전제하지 않는다.
- 모드와 허용 네트워크를 조립 지점에서 정하고 잘못된 모드는 차단한다. mock/live의 성공·실패·취소 계약을 대조하고 UI의 fixture 직접 접근·자동 fallback·이중 저장·개발 제어 노출을 금지한다. 현재 User 목 업무의 기준 시각·seed·같은 문서 내 유지와 새 탭/새로고침 초기화를 언어 선호 저장과 구분한다. 목의 초기화를 실서비스의 데이터 유실 허용 조건으로 옮기지 않는다. 실연동이 없는 목 경로는 후속 브라우저 검증에서 정적 자원과 개발 HMR을 제외한 인증·업무·외부 API 요청 시도가 없는지 확인한다.
- [C07](COMMON/API-SPEC/COMMON.md#frontend)에 따라 최초 로딩·재조회, 빈 데이터·검색 결과 없음, 성공·오류·권한 제한·부분 실패의 화면, dirty 초기화·숨김/종속 입력, 버튼과 실제 제출 경로의 중복 방지, 낙관적 변경과 실패 복원, 성공 후 갱신할 상세·목록·선택지·합계를 쓰고 무관한 캐시는 보존한다. 저장 실패 시 허용된 문맥 안에서 입력을 보존하고 비밀값을 폐기한다. 재조회 실패는 권한이 유지되는 기존 값과 오류를 함께 표시한다. 저장 확정 뒤 조회 실패는 변경을 반복하지 않고 허용된 상세·목록 등을 다시 읽는다. 응답 소실·파싱 실패 등으로 결과가 불명확하면 계약상 허용된 원 요청 확인·상태 조회·재인증 중 실제 가능한 절차를 고른다. 204나 공개 접수에 반환 ID·조회권이 있다고 가정하지 않는다. 확인 수단이 없으면 재실행을 막고 미결로 남긴다. 닫기·Abort는 서버 취소나 브라우저의 Set-Cookie 취소를 보장하지 않는다.
- 취소 가능한 조회는 AbortSignal을 adapter와 실제 요청·목 지연까지 전달한다. 제출 시점의 대상·입력·판본·의도를 고정하고 안전성이 확인된 경우에만 변경 요청을 자동 재시도한다. 결과를 바꾸는 계정·세션·공간·소속·프로젝트·대상·모드·조회 조건으로 요청과 query key를 구분한다. 키에 토큰·이메일·본문을 넣지 않는다. 검색어는 노출 위험을 따져 조건을 구분할 방법을 명시하고 원문을 로그·영속 캐시에 남기지 않는다. 입력 변경·이탈·언마운트·권한 회수 후 이전 성공/실패/finally가 새 화면을 바꾸지 않도록 요청 세대 비교와 캐시·초안·effect·listener·timer·observer·구독 정리를 적는다. 직접 URL·앞뒤 이동·새 탭·잘못된 ID·로그인 후에 route guard와 허용한 복귀 경로·현재 권한을 재검증한다. 인증 만료·권한 없음·화면 로드 실패의 복구를 나누고 반복 갱신을 막는다.
- [웹 접근성](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/WEB_ACCESSIBILITY_AND_LAYOUT.md)과 [User](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/FRONTEND_USER_WEB.md)·[Admin](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/ADMIN_WEB.md)별 규칙을 적용한다. User의 한국어 기본·일본어·영어 전환 중 입력 원문·초안·타이머·세션·통화·시간대 의미 보존과 명령 재전송 방지, IME 조합 중 제출 방지, label과 오류 연결·아이콘 이름·표 머리글·버튼 type, 키보드·터치·포커스 복귀·좁은 폭·확대·reduced motion 조건을 수용 사례에 넣는다. Admin은 실제 지원 언어와 보호 동작을 별도로 확인한다.

<a id="implementation"></a>
## 8. 보안·관측과 구현 인계

1. **전송** — [C03](COMMON/API-SPEC/COMMON.md#wire)에서 자격별 bearer·cookie·헤더 위치, 쿠키 이름·Domain·Path·HttpOnly·Secure·SameSite·만료와 발급/교체/삭제 조건, Origin·CSRF 검사, CORS 허용 origin·credentials·preflight와 노출 헤더를 확인한다. request ID의 검증·생성·서버 반환과 FE가 읽을 수 있는 조건(교차 출처의 Access-Control-Expose-Headers 포함)을 나눈다. 추적 헤더를 읽지 못해도 성공을 실패로 바꾸거나 명령을 재전송하지 않는다. 클라이언트 번들·공개 응답·오류·URL·referrer·브라우저 기록·분석 이벤트·캐시에 남길 수 있는 값을 제한한다. 민감 응답의 Cache-Control과 저장·전송 시 보호/암호화 책임, 원문을 저장하지 않을 값과 파기 시점을 정한다.
2. **관측** — [C09](COMMON/API-SPEC/COMMON.md#observability)와 [OBSERVABILITY](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/CONVENTION/OBSERVABILITY.md)에 따라 구조화 로그 필요 여부와 logger port, 안정적인 event key·수준·request ID·허용 문맥·제거 항목을 명시한다. 업무 단위로 transaction 실패와 확정 상태, 필요한 안전한 내부 식별자, 공급자 구분·재시도 가능 여부를 남긴다. 부가 기능의 실패와 핵심 업무 결과를 분리한다. 요청 ID, 업무 ID와 재시도 키를 분리하고 외부 입력인 request ID는 권한·소유 증거로 쓰지 않는다. 인증·인가·입력·외부·내부 실패와 예상 취소를 구별한다. 일반 로그·오류에 비밀번호·인증 코드·토큰·proof·제출 키·입력 지문·개인정보·파일명/본문·요청 전체·공급자 오류 원문·stack을 남기지 않는다. 전용 성공 응답도 인가된 필드로 한정한다.
3. **[BE 한글 주석](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/CONVENTION/COMMENT_AND_LOGGING.md)** — class/interface는 `// 역할 : ...`, controller method는 `// API : ...`, 한 줄 mapper를 포함한 내부 method/function은 `// 기능 : ...`을 선언·데코레이터 위에 둔다. 권한·transaction·공급자 호출·저장소 변경·token 회전·복구 등 주요 단계는 `// 1. ...`, `// 2. ...`로 의도와 처리 순서를 설명한다. SQL·shell 등은 해당 언어의 주석 기호로 처리 순서를 유지한다.
4. **[FE 한글 주석·로깅](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/CONVENTION/COMMENT_AND_LOGGING.md)** — 두 앱의 신규·동작 변경 컴포넌트, hook, handler, adapter와 이름 있는 함수 바로 위에 `// 기능 : ...` 형식의 한글 한 문장을 한 줄로 둔다. 여러 의미 있는 처리 단계 앞에는 번호를 쓰고 단순 JSX·setter에는 붙이지 않는다. 비자명한 제약은 `// 이유 : ...`, 타입만으로 모호한 소유·의미는 `// 의미 : ...`를 사용한다. 분기·비동기·부작용이 있는 익명 callback은 이름 있는 함수로 분리한다. 단순 값 전달 callback을 강제로 분리하지 않는다. 임시 출력·직접 console.log를 남기지 않는다. 진단이 필요하면 실제 logger 경계·비식별화·전송 여부를 확인한다. 정상 취소·예상된 401/403을 곧바로 장애로, Admin 화면 로그를 서버 감사 기록으로 취급하지 않는다. 양쪽 모두 함수명·코드 번역, 주석 개수로 준수를 판정하지 않는다.
5. **[DB07 설명](COMMON/DB-SCHEMA/COMMON.md#comments)** — 테이블 목적, 컬럼 의미·단위·null·기본값·참조, 상태/enum 값별 의미, 관계·제약·삭제/보존·인덱스 근거를 한글로 적고 테이블·컬럼별 COMMENT 문구를 정본에서 식별할 수 있게 한다. 후속 구현 시 설계와 Prisma `/// 기능 : ...`를 일치시키고 migration의 `COMMENT ON TABLE`·`COMMENT ON COLUMN` 및 실제 DB 카탈로그의 설명·제약을 대조한다.
6. **검증 인계** — 설계에서는 위 조건의 적용 대상과 검사 방법을 적는다. 실제 연동 구현 전에는 해당 [계약 확정 요건](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/CONVENTION/API_CONTRACT.md)에 따라 신규·변경을 포함한 연동 대상 계약이 최소 `confirmed`인지, 별도 구현 승인이 있는지 확인한다. 설계 작성이나 단위 검토로 상태를 승격하지 않는다. 후속 구현에서 코드·주석을 직접 대조하고 [BE 테스트](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ARCHITECTURE/TESTING.md)와 [FE 테스트](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ARCHITECTURE/TESTING.md)를 영향별로 선택한다. 예를 들어 입력 변경은 전역 pipe와 controller를 연결한 HTTP 검증, 계층·권한은 금지 import·타인 접근·AdminGuard, 영속성은 매핑·유일성·rollback의 저장소 통합 검증, 화면 변경은 실제 앱의 수용 경로와 mock/live별 네트워크 검증을 인계한다. 기본 시험의 외부 공급자는 mock/stub으로 격리한다. Prisma 검증·생성, 타입·lint·단위·통합·빌드·브라우저·실환경 결과는 실제 실행 근거가 있을 때만 기록한다.

<a id="self-check"></a>
## 9. 자체 점검과 종료

기존 [실행 기록](EXECUTION_PLAN.md)에 단위별로 추적 근거를 남긴다. 이미 있는 표는 해당 행을 링크한다. 별도 파일을 만들 필요가 없다.

| 요구·행동·품질 조건 | 실제 근거와 분류 | 소유/소비 API·action ↔ 객체와 값 | 권한·확정·오류·복귀 | 확인 결과·정정·후행 책임 |
| --- | --- | --- | --- | --- |
| 요구 ID, 사용자와 상태 | 파일·심벌 또는 결정 절, 직접/재사용 | 계약 절, 읽기·쓰기·공급자·브라우저 중 출처 | 성공·실패·경합 때 남는 값과 다음 화면 | 근거, 수정 후 판정, 미결 ID·시점 또는 해당 없음의 이유 |

**기록 예시** — [5-4의 K12](EXECUTION_PLAN.md#stage5-4-review-20261218)는 REQ-TEAM-004의 [조회](COMMON/API-SPEC/TEAM_API.md#api-team-01)에서 [회수](COMMON/API-SPEC/TEAM_API.md#api-team-05)까지 표시 확인값을 따라갔다. 소속 판본만으로는 창을 연 뒤의 표시 변경을 판별할 수 없었다. 확인 창·저장소에서 사용한 값, 원본 재비교, 204 유실 후 원 요청 확인, 재가입 후 옛 소속 요청의 영향을 한 흐름으로 남겼다. 다른 업무에서는 그 업무의 확인 대상과 경합 조건을 찾는다.

1. **양방향 확인** — 요구·기능·현재 화면, 데이터 관계·API 윤곽, 선행 상세 설계에서 이번 설계로 따라간다. 다시 설계에서 FE/BE·Prisma·SQL, 사용자 결정·원본·AGENT로 돌아간다. DB 제약·상태에서 API 결과를 만들 수 있는지, API 입력·오류에서 저장·복구가 가능한지 양쪽으로 확인한다. 이번 단위와 후속 소비 단위의 경계도 확인한다. 수용 사례별로 시작 상태·행동·기대 응답·남는 데이터·복귀 화면과 정적 확인/후속 실행 여부를 남긴다. [이전 발견 사례](DESIGN_REVIEW_RULES.md#lessons)는 해당 업무에 맞춰 자체 점검에 사용한다.
2. **보완** — 발견마다 [공통 기록 형식](DESIGN_REVIEW_RULES.md#findings)에 맞춰 문제·근거·영향·수정·재점검·잔여를 적는다. 영향받은 1~4단계, 선행 상세 정본과 양쪽 대응표까지 정정한다. 변경한 값의 모든 소비자와 단위 전체를 다시 대조하고 추가 문제가 나타나면 보완과 자체 점검을 반복한다. 사용자가 지정한 집중 항목 외의 업무별 예외도 확인한다.
3. **상태와 증거** — [미결 관리](#pending), 참조 경로·앵커·예시·표·ID 집합·소유권과 실제 diff를 점검한다. 요구↔API 연결 쌍과 요구↔단위 배정, API별 단일 담당, 공유 DB 객체별 담당과 후행 확인자를 양쪽 표·본문에서 대조한다. 미추적 파일은 일반 diff에 잡히지 않으므로 내용·형식·참조를 별도로 검사한다. [README](README.md), [작업 단위](DETAILED_DESIGN_PLAN.md), 실행 기록의 현재 상태를 맞춘다. 이전 회차 이력은 보존한다. 실행한 정적 검사와 결과, 과거 실행, 이번 미실행을 분리한다.
4. **판정** — [단위 완료 기준](DETAILED_DESIGN_PLAN.md#criteria)과 해당 단위의 산출물이 모두 있고 수정 가능한 문제가 남지 않으며 각 대상의 적용 근거와 전체 재점검 결과가 남으면 `5-N 작성 완료 / 별도 검토 대기`. 공급자·정책상 조건부인 부분은 가능한 설계와 확정 차단 조건을 명시한다. 필수 설계·대조·보완을 마칠 수 없으면 `부분 작성 / 차단 항목`으로 관련 ID·영향·재개 조건을 적는다. 계약은 draft로 유지하고 별도 검토를 실행하지 않는다.

**작성 보고**에는 기준일·대상과 시작/종료 Git 상태, 기존 변경 보존, 변경 문서·직접 확인/재사용, 요구·API·객체별 대응과 증감 근거, 계약 상태와 실제 BE 구현 차이·FE 잔여, 주요 권한·상태·저장·실패 복구, 규칙·주석 적용 위치, 자체 점검의 발견과 앞 단계 수정 영향, 실행/미실행·미결, 최종 상태와 다음 별도 검토 집중점을 포함한다.

<a id="pending"></a>
## 10. 미결과 검증 잔여를 분리한다

[OPEN_QUESTIONS](OPEN_QUESTIONS.md)와 [단계별 영향](DETAILED_DESIGN_PLAN.md#open-items)이 정본이다. 28개 질문·후속 확인의 기존 상태를 보존하고 해당 ID만 연결한다. 매번 **작성 / 별도 검토 / 후속 단위 작성 / 계약 확정 / 구현 / 통합 검증 / 제공 준비** 중 막히는 지점, 영향받는 경로, 필요한 결정·증거와 확인 시점을 적는다.

- Q-003 역할·복수 소속·기본 공간, Q-004 공급자·계정 연결·세션, Q-005 삭제·보존·복구, Q-027 외부 전달·대사는 조건부 설계와 실제 정책 결정·공급자 검증을 나눈다. 근거 없이 기간·권한·공급자를 고정하지 않는다.
- Q-018 개인 비용 전환은 개별에서 고객·프로젝트 해제, 일괄에서 유지하는 차이를 보존한다. Q-028 Admin 지연 응답은 소스상 위험이며 제품 수정·경합 재현은 별도다. 문서 완료로 종료하지 않는다.
- [과거 시험](EXECUTION_PLAN.md#stage2-third-review-20261216)의 기본 5초 전체 2,140건 중 2,056통과·84실패와 실패 19파일 130건의 15초 재실행 통과를 구분한다. 기본 조건 전체 재통과와 안정성은 미확인이다. [기존 인계](../TOSS_UXUI_PLAN/DECISIONS-AND-BLOCKERS.md)의 UWR-001/002 종료, VoiceOver 음성 검증 제외, G06/Office·기존 자료와 정책 대기를 유지한다.

<a id="work-request"></a>
## 작성 요청 예시

아래에서 단위 번호·이름과 집중 항목만 바꾼다. 집중 항목은 공통 범위에 더한다. 예시 자체로 작업을 시작하지 않는다. 작성 완료 보고를 받은 뒤 [별도 검토 요청 예시](DESIGN_REVIEW_RULES.md#review-request)를 사용한다.

```text
TODO/SERVICE_IMPLEMENTATION_PLAN 기준으로
5-5 ‘파일 수명·인가된 바이트 접근’ DB/API 상세 설계를 작성해.

DESIGN_WORK_RULES.md 전체와 참조하는 현행 AGENT 규칙을 준수해.
DETAILED_DESIGN_PLAN.md의 해당 단위와 선행 검토 결과를 적용해.
관련 요구·API·객체 전체를 실제 소스·원본과 대조해. 후보가 충분한지 판단하고 업무별 예외도 찾아줘.

특히 업무별 형식·용량·개수 제한, 임시 수신과 업무 확정, 메타데이터·바이트·참조,
공개 파일과 비공개 제출 파일, 권한 회수, 복사·snapshot 보존,
저장소 부분 실패·대사, 정리와 신규 연결 경합을 확인해.

양방향 자체 점검·보완 후 정본·대응표·진행 기록을 동기화해.
작성 규칙대로 판정·보고하고 완료 시 별도 검토 대기로 멈춰.
별도 검토·다음 단위·6단계·구현·실행 검증·커밋·push는 진행하지 마.
```
