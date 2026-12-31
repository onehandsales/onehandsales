# 3단계 데이터 관계 초안

2026-12-30 KST · [6단계 종합 검토](EXECUTION_PLAN.md#stage6-round5) · 신규 계정 기본값과 구독 대사 근거의 귀속을 보완했다. 계약 draft.

> 4차 당시 기록 · 2026-12-30 KST · [6단계 4차 교차 검토](EXECUTION_PLAN.md#stage6-round4) · D01·02·08·09·15·16의 적용 근거와 복구 경계를 보완했다. 업무 원본·소유자·자료 영역은 유지한다. 계약 draft.

2026-12-29 KST · [6단계 3차 소비 계약 대조](EXECUTION_PLAN.md#stage6-round3) · 표시 합계·검색 전 존재는 권한을 적용한 원본에서 투영한다. 별도 저장이나 신규 관계는 없다. 계약 draft.

작성 2026-12-16 · 2차 별도 검토 2026-12-17 KST · `main` · HEAD `531bc1c4f2e14b6834f4fc7d3ac7e69accb55158`

**상태: 125개 요구의 2차 검토·보완 완료 / 후속 잔여 추적.** 보완 후 재대조에서 추가로 발견한 관계 초안의 누락·모순은 없으며, 단계 전환 판정과 기존 미결의 영향은 [2차 검토 결과](EXECUTION_PLAN.md#stage3-second-review-20261217)를 따른다. 이 문서의 객체는 업무 개념이다. 객체 수는 테이블 수가 아니며 물리 테이블·컬럼·키·인덱스·API·마이그레이션을 확정하지 않는다. 이 기록의3단계 종료 시점에는4~10단계 미착수였다. 현재 후속 [4단계 API 윤곽](API_OUTLINE.md#requirement-map)은 별도 검토·보완 완료/후속 잔여 유지다. 이후 [5-1 공통 설계](DETAILED_DESIGN_PLAN.md#unit-5-1)를 별도 검토·보완했고 후속 미결·검증 잔여 유지이며, [5-2](EXECUTION_PLAN.md#stage5-2-review-20261218) 별도 검토·보완 완료 상태다. [5-3 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-3-review-20261218). [5-4 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-4-review-20261218). 5-5 별도 검토·보완 완료. 5-6 별도 검토·보완 완료. 5-7 별도 검토·보완 완료. 5-8 별도 검토·보완 완료. 5-9 별도 검토·보완 완료. 5-10 별도 검토·보완 완료. 5-11 별도 검토·보완 완료. 5-12 별도 검토·보완 완료, 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료, 5-29 별도 검토·보완 완료, 실제 구현은 미착수다. [작성/점검 기록](EXECUTION_PLAN.md#stage3-draft-20261216) · [1차 별도 검토](EXECUTION_PLAN.md#stage3-review-20261217)

## 기준과 읽는 방법

- [현행 요구 기준](REQUIREMENTS.md#fe-baseline-20261216), [기능명세 125개](FUNCTIONAL_SPEC.md), [FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)을 따른다. 과거 DB 후보와 원본에만 있는 기능으로 현재 FE를 확대·축소하지 않는다.
- [AGENT 진입](../../AGENT/README.md), [PM 확정 결정](../../AGENT/PM_AGENT/DECISIONS/000_확정_결정.md), [기획 검토](../../AGENT/PM_AGENT/CONVENTION/PLANNING_REVIEW_CHECKLIST.md), [Backend 기술 기준](../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md), [DB_SCHEMA](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/README.md)와 [BE 작업 규칙](../../BE/AGENTS.md)을 적용한다. 물리 제약·API 항목은 4~5단계 대상이지 이번에 완료한 검사가 아니다.
- [Bonsai 전환 제안](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/BONSAI_SCHEMA_PLAN.md)은 후보 자료다. [현재 Prisma](../../BE/prisma/schema.prisma)의 32개 모델·25개 enum 및 로컬 SQL 마이그레이션 75개 목록과 관련 제약을 대조했다. 원격 DB의 적용 상태는 확인하지 않았다.
- [TG42 사용자 확인](../TOSS_UXUI_PLAN/TG42.md#tg42-nine-result-20261215)은 안내 범위 1~9의 목 FE 검수 이력이다. 현재 설계·실서버·모든 예외의 검증으로 합치지 않는다. UWR-001/002 종료, VoiceOver 음성 제외, 정책/자료/G06·Office 대기를 유지한다.
- 기존 미커밋 Markdown 8개를 보존한 상태에서 이 초안을 추가했다. 관련 문서의 현재 상태/참조만 동기화하고 이전 검토 기록은 남긴다.

각 요구의 8칸은 아래 공통 기준을 함께 적용한다. `1 → 0..N`은 왼쪽 한 객체에 오른쪽 객체가 없거나 여럿, `→ 1`은 필수 하나, `→ 0..1`은 선택 하나다. 빈 문자열로 나타난 FE의 미선택 ID는 업무 관계에서 선택 관계로 해석하며 DB의 빈 문자열 외래 키를 제안하지 않는다. `M → S`의 오른쪽은 **후속 서비스 저장 목표**이며 현재 서버 구현 증거가 아니다.

<a id="storage"></a>
## 저장 위치와 데이터 수명

| 표기 | 현재 위치·수명 | 이 초안에서의 처리 |
| --- | --- | --- |
| C | 소스의 콘텐츠/카탈로그/표본 | 읽기 자료. CMS·상품 판매 원장·실적 데이터로 임의 전환하지 않음 |
| V | 화면 초안·검색/선택·가이드·요청 세대·실행 타이머 | 현재 문서/방문 문맥. 명시 저장이 없는 UI 상태에 서버 객체를 만들지 않음 |
| L | 브라우저 origin의 localStorage에 있는 `onehand.locale` | User Web의 언어 선호만 해당. 사용자/공간 키가 없으며 계정·업무를 보관하지 않음. 읽기 실패/미지원 값은 한국어, 쓰기 실패 시 현재 문서 선택은 유지. 별도 탭의 즉시 동기화나 서버 User.locale 연결은 현재 구현으로 보장하지 않음 |
| M | feature store의 메모리 업무 원본 | 앱 내부 이동 중 공유. 새 탭/새 문서·새로고침에서 보존을 보장하지 않음 |
| S | 후속 서버의 계정/업무 원본 후보 | QUA-003에 따라 확정 업무는 재로그인/새 문서에서 권한 확인 후 재조회해야 함. 이번에는 저장소 구현/DB 접속 없음 |
| B | 현재 File/Blob·미리보기 URL | 파일 바이트와 업무 연결/메타데이터를 구분. [5-5 초안](COMMON/DB-SCHEMA/ASSET.md)에서는 같은 소유 경계에서 불변 바이트와 독립 참조를 제안한다. 공급자·물리 저장/복제 방식과 보존 기간은 미확정 |

확정값과 미저장 초안은 별도다. `revision`은 대상 저장본의 변경 충돌 확인, `contextRevision/generation`은 로그인/공간/요청 문맥 확인, 제출 의도 ID는 같은 처리를 다시 실행하지 않기 위한 식별이다. 이 셋을 같은 비즈니스 버전으로 합치지 않는다. 제출 결과의 보존 기간·물리 구현은 후속 설계 대상이다.

삭제 UI가 없는 객체에 삭제·보관·복구 기능을 신설하지 않는다. FE에서 제거되는 범위와 서비스의 물리 삭제·백업·감사 보존 기간은 다르다. 기간을 임의 확정하지 않되, 과거 문서/입금/시간/응답의 의미가 원본 변경·접근 회수 때문에 사라지지 않아야 하는 관계는 지금 명시한다.

<a id="ownership"></a>
## 소유권과 접근

| 구분 | 관계·적용 |
| --- | --- |
| 계정과 공간 | 사용자 1 → 0..N 공간 소속, 공간 1 → 1..N 소속이라는 논리 기반. 초기 Owner 소속은 필요하나 사용자당 Owner 공간 하나라는 제약은 만들지 않음. 일반 공간 선택 UI 추가도 아님 |
| 회사와 고객 | 작업공간의 자기 회사 설정 0..1(온보딩 완료 후 1)과 고객 회사 0..N은 다른 객체. 고객 담당자는 거래 상대 연락처이며 로그인 사용자·팀 소속이 아님 |
| 역할 | FE의 owner/member, 팀 Owner/Collaborator/Partner, BE의 플랫폼 USER/ADMIN·공간 OWNER/ADMIN/MEMBER·팀 MANAGER/MEMBER를 각각 구분. Partner의 전체 프로젝트 접근은 전역 고객·재무 쓰기 권한이 아님 |
| 고객·프로젝트 | 고객은 현재 actor/공간 및 초대 소속 제한. 프로젝트 조회는 전체/선택 프로젝트 범위, 프로젝트 쓰기는 초대 소속 차단. 두 store에 별도 Owner 검사 없는 부분을 Owner 전용으로 강화하지 않음 |
| 작업·시간 | 접근 가능한 프로젝트. 담당자/기록자는 가입한 유효 프로젝트 팀원. 작업 상태 정의·보관/삭제는 Owner, 타인 수동 시간 기록은 Owner; 일반 작업 수정은 이와 구분 |
| 문서·설정·장부 | 기능명세의 도메인별 조회 제한/Owner 쓰기 검사. 조회 가능하다고 모든 변경을 허용하지 않음. 회사·포털·브랜딩·청구 표시 설정은 공간 공통, 개인 프로필/알림은 사용자 공통 |
| 공개 | 콘텐츠, 활성 공개 회사 프로필, 게시 폼, 공개 예약 유형의 허용된 투영만 제공. URL·이메일 입력·폼 공유 ID만으로 내부 멤버/고객 신원을 인증하지 않음 |
| Admin | 기존 서버가 검증한 플랫폼 ADMIN. 별도 Admin 계정 테이블을 만들지 않으며 업무 Owner와 권한 승계 없음. Q-028은 별도 지연 응답 위험 |

모든 내부 연결은 같은 작업공간과 유효한 소속/프로젝트 범위를 확인한다. 이름·이메일·slug·문서 표시 번호를 내부 연결 ID 대신 사용하지 않는다. 부모 조회뿐 아니라 하위 파일·댓글·시간·응답·검색 직접 접근에도 같은 범위를 적용하는 것이 후속 서버 목표다.

### 같은 이름으로 묶으면 안 되는 식별자

| 현재 FE 값 | 실제 의미와 후속 관계 후보 |
| --- | --- |
| `PreviewSession.id` / `PreviewScope.actorId` | 로그인 계정의 식별자다. 이름이 ActorId라고 해서 Prisma Actor의 PK와 같지 않다. 기존 User·WorkspaceMember·Actor 연결을 거쳐 해석할 후보이며 목 ID를 기존 UUID에 그대로 넣지 않음 |
| `TeamRow.id` / `invitation.teamRowId` | 공간의 초대/가입 팀 행 식별자. 수락 시 같은 행 ID를 유지하지만 사용자 ID는 별도다. [소속 M](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#b07-access)에 대응한다. BE 조직 TeamMember는 한 M에 0..N개다. 회수 뒤 재가입은 같은 사용자도 새 M·새 사람 Actor이며 과거 기여는 이전 ID로 보존한다 |
| `Task.assigneeId` / `Subtask.assigneeId` / `ProjectTimeEntry.memberId` | 프로젝트에서 일하는 팀 행을 가리킨다. 시간 기록의 memberId는 기록 대상 팀원이고, Owner가 대신 입력하면 로그인 actor와 다름. 현재 시간 저장본에 별도 입력자 ID가 저장된다고 가정하지 않음 |
| `Company.contactId` | 자기 회사 설정의 읽기 전용 계정 식별자. 고객 회사의 `ClientContact.id`와 다른 의미이며 같은 연락처 관계로 통합하지 않음 |

근거: [인증 문맥 타입](../../FE/user-web/src/features/preview/model/preview-types.ts), [초대 수락/계정 연결](../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts), [팀 행 타입](../../FE/user-web/src/features/team/model/team-types.ts), [시간 기록 신원 해석](../../FE/user-web/src/features/time-tracking/data/create-time-store.ts), [회사 저장소](../../FE/user-web/src/features/company-setup/data/create-company-store.ts), [현재 Prisma](../../BE/prisma/schema.prisma).

신규 선택·저장 시 유효한 소속을 요구하는 것과, 이미 저장한 기록의 과거 연결을 읽는 것은 다르다. 팀원 제거가 기존 작업의 assigneeId나 시간의 memberId를 자동으로 비우지는 않는다. 작업의 현재 담당자 이름은 조회 실패 시 null, 시간 목록의 기록자 이름은 `Former member`이며, 작업 활동에 이미 저장한 actorName/assigneeName은 그대로다. 따라서 ‘모든 과거 기록에 당시 이름이 저장된다’거나 ‘모든 관계가 항상 활성 팀 행을 참조한다’고 확정하지 않는다. 기존 Actor의 삭제 제약과 함께 후속 설계에서 표현할 문제이며, 이번에 회수 정책을 바꾸지는 않는다.

<a id="objects"></a>
## 업무 객체와 관계 사전

| 묶음 | 객체의 의미와 핵심 관계 | 요구 연결 |
| --- | --- | --- |
| D01 인증·개인 | 사용자, 인증 자격/소셜 연결, 세션·기기·[세션 전이 근거](COMMON/DB-SCHEMA/AUTH.md#session-event), 가입 전 시도·목적별 challenge와 처리 이력, [표시 프로필, 알림 선호, 개인 명령 결과](COMMON/DB-SCHEMA/USER_SETTINGS.md), 삭제 확인 의도. 사용자 1 → 여러 인증 연결/세션, 프로필·선호 각각 현재 0..1. 표시 이메일과 로그인 자격 분리 | AUTH, SET-004~007, ADM |
| D02 작업공간·협업 | 공간, 자기 회사 설정(D14) 참조, 소속/초대, 프로젝트 접근 범위, 행위자. [5-4 제안](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md)은 수락 전 소속의 사용자 0, 수락 후 1. 기존 계정 여부와 구분. Collaborator 선택 프로젝트 0..N, Partner 전체 접근과 초기 Owner 직접 참여는 별도 근거다. NAV-003 팀 표시는 현재 소속·초대의 파생값 | AUTH-001·002·004(일반 가입 완료), AUTH-007, NAV-001, TEAM, SET-001~003 |
| D03 고객 | 고객 회사, 담당자, 기본 담당자 연결, 고객 태그, 공간 공통 사용자 필드와 고객별 값. 생성 시 고객/담당자 각1; 구조상 고객의 담당자 집합과 기본 담당자 구분. 추가 담당자 CRUD 신설 없음. [5-8 원본](COMMON/DB-SCHEMA/CLIENT.md)은 태그 사전·연결과 명령 결과를 포함하며 이미지의 실제 참조는 D16 | CLI-001~005 |
| [D04 프로젝트](COMMON/DB-SCHEMA/PROJECT.md) | 프로젝트는 고객 1에 필수 연결, 고객은 프로젝트 0..N. 프로젝트 태그와 프로젝트는 N:M. 단계/설정은 프로젝트에 종속. 공간 보드 순서와 명령 결과를 함께 추적한다. 접근 멤버는 소속+개별/전체 프로젝트 권한에서 판단 | PRJ |
| D05 작업·양식 | 작업은 프로젝트 1, 담당자 0..1, 하위 작업/활동/파일 0..N. 공간 상태 정의는 고정 ID 3개다. 적용 중의 변경 감지용 WorkspaceTaskSourceRevision은 D02 소유이고 5-11에서 정의한다. 작업 템플릿 1 → 항목 0..N → 하위/파일 0..N; 적용 결과 작업은 독립 객체 | TSK |
| D06 시간 | 시간 기록은 프로젝트 1·기록 팀원1·작업0..1. 저장 뒤 작업을 보관·삭제해도 부모 식별자와 당시 제목을 유지한다. 시간의 FK가 남은 부모를 물리 삭제하지 않는다. [시간 원본·제출 의도](COMMON/DB-SCHEMA/TIME.md#time-ownership)는 다른 수명이다. 실행 타이머는 현재 사용자/공간의 V 상태이며 저장 기록과 별개 | TIM, INV-004 |
| D07 서비스 | 공간 서비스, 선택 분류, 읽기 전용 템플릿/원본 분류. 서비스 1 → 분류0..1; 분류1 → 서비스0..N. 문서로 가져간 내용/단가와 원본 독립 | SVC, PRO-002, INV-003 · [D07 상세](COMMON/DB-SCHEMA/SERVICE.md#service-ownership) |
| D08 제안·계약 | 제안/계약 각각 고객1·프로젝트1. 제안의 섹션/패키지·전달 이력·내부 수락·보관, 계약의 당사자/범위/지급 조건·작성자 서명. 회사·수신자·가격·브랜딩의 시점 저장본 필요 | PRO, CON · [제안 5-14](COMMON/DB-SCHEMA/PROPOSAL.md) · [설정과 규칙 5-15](COMMON/DB-SCHEMA/PROPOSAL.md#proposal-automation) |
| D09 청구·수납 | 청구서 고객1·프로젝트1, 항목0..100·입금0..N·전달0..N. 시간 항목은 선택 시간의 고정값/출처를 보유. 현재 시간 원본과 청구서는 N:M 복사 관계이며 같은 청구서 안에서는 시간 ID당1회다. 입금은 청구서1에 필수 | INV [5-17](COMMON/DB-SCHEMA/INVOICE.md)은 번호·내용·순서·저장 명령 및 한정된 준비 수명을 소유한다. [5-19](COMMON/DB-SCHEMA/INVOICE.md#invoice-fulfilment)는 전달·시간 충돌·시도·입금과 원 명령 결과·상태 전이를 소유한다. [5-20](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md)은 W별 연결·시도·외부 처리·카드 설정과 그 결과를 소유한다. |
| D10 폼 | 작업공간 폼1 → 질문0..100·게시본0..N·공유0..N·응답0..N이라는 논리. 현재 store는 최신 게시본과 응답 내부 snapshot을 보유하며 전체 과거 게시본 저장소를 요구하지 않음. 응답은 제출 시 게시본1, 공유0..1 | [FRM 5-21](COMMON/DB-SCHEMA/FORM.md) · [5-22 U 1→G 1..N, R 0..1](COMMON/DB-SCHEMA/FORM.md#public-data). live는 응답이 참조하는 불변 게시본을 유지한다 |
| D11 예약 | [연결 시도·승인·복수 연결·달력 선택·명령 결과](COMMON/DB-SCHEMA/SCHEDULING.md#calendar-source), 예약 유형·요일 구간/제외·고급 설정·브랜딩. 유형 저장은 대상 연결 1개·대상 달력 1개와 같은 연결의 가용 검사 범위(전체 또는 개별 1..N)를 검사하고 이후 비가용이어도 기존 참조를 보존한다. 공개 슬롯은 계산 결과, 예약 확정 객체는 현재 없음 | SCH, PRO-006 |
| D12 장부 | 수동 수입, 청구 입금의 수입 투영, 비용·분류·반입 출처, 공간 표시 설정. 개인 비용 표시값은 실제 조회권과 분리한다. 비용은 선택 프로젝트로 고객 파생, 분류0..1. receipt 수입은 receipt당1개의 조회 결과로 중복 집계 금지 | LED, INV-008, NAV-003, PRJ-006 · [5-25](COMMON/DB-SCHEMA/LEDGER.md) · [5-26](COMMON/DB-SCHEMA/EXPENSE.md) |
| D13 제품 구독 | OneHand 이용 구독, 가격 견적/구매 의도, 제품 영수증, 해지 예약과 선택 의견. 현재 공간당 구독0..1, 구독1 → 현재 최초 구매 영수증 1(목 목록 형식 유지), 해지예약0..1 → 의견0..1. 고객 청구서의 subscription 종류와 별개. [D13 정본](COMMON/DB-SCHEMA/SUBSCRIPTION.md)에 명령과 미실행 의도 포함. 구매별 [관찰과 상충](COMMON/DB-SCHEMA/SUBSCRIPTION.md#order-observation)은 D16의 독립 근거를 참조한다 | SUB |
| D14 설정·공개 표시 | 자기 회사·설정 명령 결과(D16), 회사 로고/브랜드 기본값, 포털 설정, [청구 기본값·표시·제출 결과](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md), 공개 회사 프로필 설정. 별도 저장 단위/버전을 구분하며 모든 설정을 개인 사용자 값으로 합치지 않음 | AUTH-001·002·004(초기 공급), CLI-006, SET, INV-001~003/005/006 |
| D15 콘텐츠·읽기 결과 | 소개/FAQ/기사/양식/가격/혜택 자료, 기사 평가, 공개 가입 의도/청구 초안, 검색 최근 방문, 대시보드/보고 투영. 업무 원본/콘텐츠/방문 상태를 분리하며 화면별 테이블 불필요 | PUB, NAV, PRJ-006, LED-008, SET-006·008, BEN |
| D16 공통 기술 의미 | [파일 참조/바이트](COMMON/DB-SCHEMA/ASSET.md), 제출 의도/확정 결과, 수정 버전·행위자 시각·원본 근거. [공통 전이 근거](COMMON/DB-SCHEMA/COMMON.md#transition-evidence)는 독립 대조가 필요한 경로만 사용한다. 필요한 업무에만 부착할 논리 요소. 모든 클릭별 감사/트랜잭션 테이블을 추가하는 결정 아님 | QUA 및 저장 기능 |

```mermaid
flowchart LR
  User[사용자] --> Membership[공간 소속과 프로젝트 접근]
  Membership --> Workspace[작업공간]
  Workspace --> Client[고객과 담당자]
  Client --> Project[프로젝트]
  Project --> Task[할 일]
  Project --> Time[저장 시간]
  Task -. 선택 연결 .-> Time
  Time --> Invoice[청구서의 시간 저장본]
  Invoice --> Receipt[입금]
  Receipt --> Ledger[장부 수입 투영]
  Workspace --> Product[OneHand 제품 구독]
```

그림은 대표 연결이며 자동 생성 순서가 아니다. 제안 수락이 계약/청구를 만들거나 예약 슬롯 선택이 예약을 만든다고 해석하지 않는다.

<a id="copies"></a>
## 원본 참조·독립 복사·시점 저장본

| 구분 | 적용·불변 조건 |
| --- | --- |
| 현재 원본 참조 | 고객별 프로젝트/문서 목록, 작업의 프로젝트·담당자, 태그·사용자 필드 이름, 검색 결과. 공통 정의 이름 변경은 현재 표시를 바꾸되 과거 활동의 당시 이름과 구분 |
| 독립 편집 복사 | 템플릿→작업/폼/서비스, 서비스→제안 패키지/청구 항목. 복사 후 원본 수정·삭제가 복사본을 바꾸지 않음. 출처 보존 방식은 기능별로 다름: 작업 템플릿의 sourceId/sourceRevision은 현재 적용 명령·메모리 재시도 signature에만 있고 생성 Task에는 없음. 이를 모든 복사본의 영구 출처 FK로 일반화하지 않음. 파일 바이트의 물리 복제/참조는 5단계 결정 |
| 생성 시점 고정값 | 제안·계약·청구의 당사자/브랜드, 청구 기본값의 sourceId/revision, 시간 기록의 초·요율·금액·작업명. 원본 회사/서비스/프로젝트 요율 변경을 소급 적용하지 않음 |
| 행위 시점 고정값 | 제안 내부 수락·전달, 계약 작성자 서명, 청구 전달·입금, 폼 게시/응답, 제품 구독 견적/영수증·해지 당시 구독. 시각/행위자/대상 버전을 의미에 맞게 유지 |
| 현재 설정을 다시 읽음 | 청구 표시 설정은 기존 미리보기에도 적용. 포털 미리보기는 현재 회사 브랜드+저장된 포털 설정. 공개 폼 링크는 최신 게시본. 이를 모두 문서 snapshot으로 통일하지 않음 |
| 참고 표본 | 과거 프로젝트 recordedOverview·seed 합계/활동, 추천 실적·Bonsai 후기. 원본 상세 행이 없으면 실제 거래/시간/실적을 역생성하지 않음 |

<a id="commit-boundaries"></a>
## 독립 저장과 함께 확정할 처리

여기서 ‘함께 확정’은 지켜야 할 업무 결과다. DB 트랜잭션 방식·잠금·outbox·HTTP 계약을 설계한 것은 아니다. 기존 BE의 application이 처리 단위를 소유하고 module 공개 port를 통해 협력한다는 기술 규칙을 유지한다.

| 처리 | 함께 성립해야 하는 결과 | 독립적으로 남는 것 |
| --- | --- | --- |
| 정상 가입/회사 온보딩 | 일반 가입 결과의 계정+초기 공간 식별/Owner 문맥, 이후 회사 온보딩 결과의 회사 설정+setupComplete | 회사 입력/완료는 가입 이후 별도 처리. 초대 수락은 기존 공간에 참여하는 경로이며 신규 Owner 공간을 자동 추가하지 않음 |
| 브랜드 기본값/회사 로고 | 브랜드 설정은 brandingRevision 검사. logoChanged=true인 저장은 회사 settingsRevision도 검사하고 기본값+공유 회사 로고와 두 revision을 함께 갱신 | 로고를 건드리지 않으면 브랜드만 저장하고 최신 회사 세부 정보·로고를 유지. 회사 세부 저장은 최신 브랜드를 보존. 이미 생성한 문서 snapshot은 두 경로 모두 불변 |
| 고객 생성 | 고객+담당자+기본 담당자 연결 | 이후 프로젝트/제안 취소로 삭제하지 않음 |
| 프로젝트/제안 생성 | 프로젝트 자체, 제안 자체는 각각 유효한 연결/초안으로 확정 | 먼저 만든 고객→프로젝트는 후속 실패에도 남음. 같은 의도 복구 시 재사용 |
| 작업·템플릿 | 작업과 초기값; 템플릿 항목의 하위/첨부; 템플릿 적용의 작업 묶음 전체 | 일반 작업 필드 자동 저장은 각각 독립. 템플릿 초안 하위 입력은 부모 항목 저장 전 미확정 |
| 서비스 복사 | sourceCategoryId 분류 재사용/생성과 서비스 복사 | 원본 템플릿 유지 |
| 시간 저장 | 유효 프로젝트/팀원·선택 작업 확인 후 시간1건 | 실행 타이머와 수동 추가 별개; 저장 시간은 작업 삭제와 독립 |
| 청구 시간 편입 | 청구 내용/시간 snapshot·금액·revision 갱신, 청구서 내부 시간 ID 중복 방지 | 시간 선택/항목 준비는 초안. 현재 저장/제외 모두 원본 시간의 billingStatus를 바꾸지 않음. 다른 청구서 초안 편입 차단은 없음. 발송/예약의 활성 delivery 시간 중복 검사는 별도(INV-007/S4-V05) |
| 청구 입금 | receipt1건+paidMinor/잔액/상태 일치 | 장부는 receipt에서 읽는 투영이며 별도 수동 수입을 추가하지 않음 |
| 폼 | 내용 저장과 설정 저장은 각각; 게시 시 두 저장 버전을 같은 snapshot으로 고정; 응답+접수 중복 방지 결과 | 게시 후 조회 실패에도 게시본 유지. 응답 삭제 후 접수 식별 유지, 재제출로 복원 금지 |
| 제안 자동화 | 하위 규칙 하나의 저장, 상위 리마인더 저장은 각각 | 하위 확정 후 닫기/조회 실패는 규칙 유지. 미저장 상위 초안은 별개 |
| 팀 | 수락 결과와 사용자/공간 접근 연결; 해당 소속 회수와 초대 기반 접근 차단 | 원래 계정·비밀번호·다른 공간·과거 업무 기록 유지 |
| 장부 | CSV 전 행 또는 비용 일괄 변경 전 대상 검증 후 전체 확정 | 내보내기는 당시 집합·결과만 저장하며 비용 원본 변경 없음 |
| 제품 구독 | 구매 구독+영수증+동일 의도 결과; 해지 준비와 확정 예약. 결제 실행 허가 T와 외부 확인 뒤 구독 확정 T 분리 | 해지 의견은 독립 저장. 의견 실패/취소로 해지 예약을 롤백하지 않음 |

<a id="values"></a>
## 금액·통화·날짜·시각

- 돈은 통화와 결합해 해석한다. 현재 FE의 minor 정수/센트 계산과 표시 문자열을 구분한다. 회사 MYR/USD/SGD/KRW, 서비스·장부 USD/EUR/GBP, 프로젝트·제안·계약·청구·제품 구독 USD, 공개 생성기 KRW/JPY/USD/EUR의 서로 다른 지원 범위를 보존한다. KRW/JPY가 있다는 이유로 현재 공개 생성기의 센트 계산을 임의 변경하지 않는다. 국제 통화 단위/물리 정밀도 결정은 상세 설계에서 근거와 함께 검토한다.
- 일반 청구 항목은 수량 소수4자리·단가2자리, 공개 생성기는 수량3자리·단가2자리. 항목 합산→할인→할인 후 금액에 세금, half-up 반올림이다. 금액 한도는 각 명세를 따른다. 수입의 pre/after는 분류이며 세액 자동 역산이 아니다.
- 시간 기록은 양의 정수 초, 요율 미입력과 명시0을 구분한다. 현재 시간 금액은 `(초 × minor 요율 + 1800) / 3600`의 정수 계산이다. 청구 시간 항목의 소수3자리 수량 표시는 원본 amountMinor 합계를 대체하지 않는다. 기록별 반올림 후 합산 결과를 보존한다.
- 시간/작업/프로젝트 일자는 date-only 의미이고 발행·만료·입금·구독 기간 일자도 각 기능의 기준을 따른다. 시간/프로젝트/폼은1900~9999, 청구/계약/제안 날짜는1900~9998, 수동 장부/CSV는1900~2100 등 검증 차이를 통일하지 않는다. 실제 필드 허용 범위는 각 기능명세·검증 함수가 정본이다.
- createdAt·signedAt·acceptedAt·recordedAt·publishedAt은 실제 사건의 instant. 기존 BE는 UTC timestamptz와 별도 사용자 IANA 시간대를 사용한다. FE 표본2024년·주입 시계는 서비스의 영구 날짜가 아니다.
- 예약은 유형의 IANA 시간대·요일/벽시계 구간으로 슬롯을 계산하고 선택 시간대에서도 같은 instant를 가리켜야 한다. DST와 자정/24:00 경계는 후속 검증 대상이다. User.timeZone으로 모든 업무 date-only 값을 자동 변환하지 않는다.
- 제안 상대 만료/청구 예약·미래 입금 검사는 현재 UTC 날짜 기준. 제품 구독 periodStart/End는 UTC 일자를 기반으로 월말/윤일 clamp한 기간이다. 실행 타이머는 단조 시계의 실행 구간 합산이며 UTC 사건 시각과 같은 값이 아니다.

<a id="backend-candidates"></a>
## 기존 모델 재사용·변경·신규 후보

다음 후보 코드를 요구별 8번째 칸에서 참조한다. ‘신규’는 기존 스키마에 필요한 업무 의미가 없다는 뜻이며 전용 테이블 확정이 아니다. 현재 generic 모델 또는 새 모델의 실제 채택은 5단계에서 정한다.

| 후보 | 기존 모델/모듈 전수 분류 | 관계 초안에서의 판정 |
| --- | --- | --- |
| B01 | User, UserOAuthAccount, AuthDevice, AuthSession / auth·user | 계정/소셜/세션 기반 재사용 후보. 이메일 비밀번호 자격·메일/복구/2FA challenge·표시 프로필/알림은 현재 FE 의미 보완 필요. [자격·시도 후보](COMMON/DB-SCHEMA/AUTH.md)는 공급자가 비밀번호를 검증하고 서비스가 귀속·완료를 대사하는 안이다. [5-3 제한 문맥·처리 이력·삭제 확인](COMMON/DB-SCHEMA/AUTH.md#challenge-storage)은 신규 후보다. Q-004 확정 전이다. FE 메모리 비밀번호를 영구 평문 저장하지 않음 |
| B02 | Workspace, WorkspaceMember, Team, TeamMember, Actor / workspace | 공간·사용자 소속·행위자 기반 재사용. FE의 초대 pending/expired와 Partner/Collaborator 프로젝트 권한은 신규 의미 후보. Team은 기존 조직 팀이며 FE의 초대 행과 자동 1:1 아님. 자기 회사·공개 프로필·브랜딩 보완 필요 |
| B03 | ObjectDefinition, AttributeDefinition, RecordDefinition, RecordAttributeValueDefinition, SelectOption, StatusOption, RelationshipDefinition | 공통 필드/값·대상 참조 재사용 후보. 고객 필드의 공간 정의/고객별 단일 텍스트 값은 기존 다중형 generic 값과 차이. 프로젝트/입금/폼 게시의 도메인 불변식을 이미 보장하지 않음 |
| B04 | ListDefinition, ListEntryDefinition, ListEntryValueDefinition | 원본 Record에 업무 목록 참여와 목록 전용 값을 추가하는 구조. Entry는 Record의 독립 복사 아님. 작업 템플릿 복사나 청구 시점값을 그대로 Entry 참조로 대체 불가 |
| B05 | ViewDefinition, ViewAttributeSettingDefinition, ViewFilterGroupDefinition, ViewFilterConditionDefinition, ViewSortDefinition, ViewGroupDefinition, ViewGroupSettingDefinition, ViewWidgetDefinition, ViewWorkDependencyDefinition, ViewFavoriteDefinition | 조회/조건/표현/개인 즐겨찾기 기반. 현재 화면 필터/선택을 모두 저장 View로 만들지 않음. ViewWorkDependency는 View 소속 FK가 없고 현재 FE 신규 작업 의존 기능의 근거가 아님 |
| B06 | ErrorReport, SupportRequest, PublicContactRequest | 기존 접수 원장 보존. 현행 지원 안내·기사 평가와 직접 매핑하지 않음. 회원 접수는 사용자/제출 당시 신원, 공개 문의는 선택 연락처와 제출 당시 회원 여부 snapshot을 구분 |
| B07 | 현재 Prisma에 전용 모델 없음: 고객 업무·프로젝트·작업/템플릿·시간·서비스·제안/계약·청구/입금·폼·예약 유형·장부·제품 구독·설정 | 신규 업무 의미 또는 B02~05 변경/활용 후보. sourceId만으로 과거 문서 재구성, 금액을 generic number 하나에 혼합, generic cascade를 그대로 업무 삭제 규칙에 적용하는 방식은 부적합 |
| B08 | 콘텐츠·읽기 투영·미저장 UI 상태, 언어/접근성 및 운영 수용 기준 | 독립 업무 모델 불필요. C/V 또는 기존 원본 조회로 충족. 서버 수집·저장·새 로그/예약/외부 실행 기능을 이름만 보고 추가하지 않음 |

현재 32개 모델은 B01 4개+B02 5개+B03 7개+B04 3개+B05 10개+B06 3개로 빠짐없이 분류했다. enum 25개는 기존 타입이지125개 요구를 충족하는 증거가 아니다.

### Prisma만으로 판단하면 놓치는 기존 제약

| 소스 | 관찰·재사용 영향 |
| --- | --- |
| [공간/팀 SQL](../../BE/prisma/migrations/20260913010000_add_workspace_team_foundation/migration.sql) | 공간+사용자 소속 유일, Team/TeamMember의 공간 복합 참조. SQL의 기본 팀 부분 유일 인덱스는 사용자당 Owner 공간 하나라는 제약이 아님 |
| [Actor 소속 SQL](../../BE/prisma/migrations/20260921010000_add_actor_workspace_member_fk/migration.sql), [Prisma](../../BE/prisma/schema.prisma) | Actor는 workspaceMemberId 필수이고 소속 삭제에 cascade, 업무 createdByActor는 restrict가 섞임. 멤버 접근 회수에 물리 소속 삭제를 바로 사용하면 과거 행위자 보존과 충돌 가능. 회수와 과거 기록 보존을 분리해 상세 설계에서 처리 |
| [속성 소유 SQL](../../BE/prisma/migrations/20261008010000_share_attribute_definition_with_lists/migration.sql) | objectDefinitionId/listDefinitionId 중 정확히 하나라는 XOR CHECK. 회사 고객 필드에 두 소유자를 동시에 붙이지 않음 |
| [목록/값 SQL](../../BE/prisma/migrations/20261008030000_create_list_definition_entry_and_values/migration.sql) | Entry/Attribute/List/Workspace 복합 참조, 대상 Record/Object 동시 null CHECK, 특정 nullable 열만 SET NULL, 대상 Object의 DEFERRABLE 검사. 목록 삭제→참여/값 제거는 원본 Record 삭제와 다름 |
| [범용 CRM 최초 SQL](../../BE/prisma/migrations/20260921020000_add_crm_core_definition_tables/migration.sql), [현재 Prisma](../../BE/prisma/schema.prisma) | RecordAttributeValue 등의 기존 단일 ID 참조와 ListEntryValue의 강화된 복합 참조를 구분. 모든 generic 연결에 DB 공간 일치 제약이 있다고 일반화하지 않음. application 소속 검증 필요 |
| [View 재구성 SQL](../../BE/prisma/migrations/20261017050000_rebuild_view_tables_from_current_schema/migration.sql) | 당시10모델/134컬럼/단일 ID FK56개, 추가 업무 UNIQUE/CHECK 미구현 범위. 현재 FE 보드·재무 원본에 이 구조만 적용하면 권한·중복·업무 제약을 별도로 확인해야 함 |
| [사이드바 순서](../../BE/prisma/migrations/20261111060000_add_sidebar_definition_sort_order/migration.sql), [대표 제목](../../BE/prisma/migrations/20261112090000_object_record_title/migration.sql) | Object/List 순서는 공간 공통, 즐겨찾기는 멤버별. 대표 제목 속성은 View 표시와 독립. FE 개인 최근 방문/작업 상태 순서를 그대로 이 값에 넣지 않음 |
| [고객/상품/거래 제거](../../BE/prisma/migrations/20260910040000_remove_contact_product_deal_analytics_schema/migration.sql), [Company 제거](../../BE/prisma/migrations/20260911010000_remove_company_schema/migration.sql) | 과거 생성 SQL의 Company/Contact/Product/Deal은 현재 모델이 아님. 과거 제거가 현재 고객/업무 모델 추가 금지 결정도 아님. 적용 이력 복원/재작성/삭제하지 않음 |

### 현재 BE와 직접 맞지 않는 의미

- [공간 생성](../../BE/src/modules/workspace/application/use-cases/create-my-workspace.use-case.ts)은80자 입력 및 이름 접미사, FE 회사명은120자/회사 설정이다. 회사명과 공간 표시명을 별개로 다뤄야 하며 기존 함수를 그대로 회사 저장에 연결해 잘라내지 않는다.
- [프로필 수정](../../BE/src/modules/user/application/use-cases/update-my-profile.use-case.ts)은 ko-KR/en·KR/US·KRW/USD 중심이다. User Web ko/ja/en, 회사 국가/통화, 개인 표시 이메일/성/직함/사진의 범위와 다르다. 사용자/회사/문서 통화를 분리하고 FE 기준을 유지하는 기술 보완 후보이며 언어 지원 재승인 대상이 아니다.
- [외부 인증 교환](../../BE/src/modules/auth/application/use-cases/exchange-external-auth-token.use-case.ts)은 검증된 외부 사용자 연결·기기 슬롯/세션 처리다. 현재 FE 이메일 가입·복구·초대와 같다고 간주하지 않는다. [현재 사용자 확인](../../BE/src/modules/auth/application/use-cases/resolve-current-user.use-case.ts)·Admin guard의 서버 자격 확인과 FE 요청 수명은 별개다.

<a id="open-impacts"></a>
## 남은 충돌·결정·검증의 설계 영향

| 항목 | 현재 근거와 영향 | 이번 처리 / 남은 확인 |
| --- | --- | --- |
| Q-018 비용 개인 전환 | [개별](../../FE/user-web/src/features/bookkeeping/data/expense-commands.ts)은 고객/프로젝트 해제, [일괄](../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts)은 연결 유지, 둘 다 billable=false. 비용 관계·일괄 불변식에 직접 영향 | 선택 고객/프로젝트 관계를 유지하고 두 경로 차이 기록. `personal이면 연결 반드시 없음` 제약은 확정 불가. 개별은 이미 개인인 비용을 재저장해도 해제한다. 통일을 별도로 요청할 때만 정책 판단이 필요하다 |
| Q-013 관련 기존 명세 오류 / S3-R01 | [청구 저장](../../FE/user-web/src/features/invoices/data/create-invoice-store.ts)의 updateDocument는 문서만 갱신. [시간 선택](../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts)은 원본 flag를 읽지만 다른 청구서를 조회하지 않음. [내용 검증](../../FE/user-web/src/features/invoices/model/invoice-content.ts)은 문서 안에서만 ID 중복을 거절. [기존 테스트 소스](../../FE/user-web/src/features/invoices/data/invoice-time-store.test.ts)도 저장 후 프로젝트 불변·다른 청구서 시간 준비를 명시 | 이전 요구/명세의 ‘저장 시 billed 전환·다른 청구서 중복 차단’ 구현 단정을 정정. 현행 FE의 N:M snapshot 복사와 문서 내부 중복 방지가 기준. 초안 편입을 전역 일회로 제한하는 변경은 별도 정책이다. 현행 발송/예약 단계의 활성 delivery 충돌 검사는 S4-V05에서 추가 확인했으며 초안 편입과 구분한다. 소스 확인이며 이번 실행 재현/제품 수정 아님 |
| Q-028 Admin 지연 응답 | [AuthProvider](../../FE/admin-web/src/features/auth/auth-provider.tsx)의 await 뒤 요청 세대/취소 확인 없음. 로그아웃 뒤 늦은 성공으로 user/role 복귀 가능 | DB 객체 추가 사유가 아닌 FE 세션 수명·인증 결과 적용 문제. 기존 User/세션/플랫폼 역할 관계 유지, 실제 경합 재현·수정 검증은 미실행. BE guard 우회로 단정하지 않음 |
| 기본 조건 테스트 안정성 | 이전 전체2,140건:2,056통과·84실패. 실패19파일130건은15초 조건 재실행 통과. 기본 조건 전체 재통과와 다름 | 관계 변경/요구 누락 증거로 사용하지 않음. 실시간 목 대기·타임아웃 후 정리 문제 추정과 중복/취소 수용 조건을 분리. 기본 조건 안정성·동시 처리의 후속 실행 검증 필요 |
| B01/B02 재사용 차이 | FE 역할/초대/표시 프로필·회사와 기존 BE 계정/조직 팀 모델이 다름. Actor 삭제 제약도 존재 | FE 사실은 재결정받지 않음. 역할 대응·접근 회수 후 이력 보존·인증 자격 소유 방식을 상세 설계에서 검토. 기존 데이터 무단 변환 없음 |
| 외부 실행·파일·삭제/보존 | 현재 가상 확인/로컬 파일, 설정·안내만 있는 기능과 실제 공급자 결과가 다름 | Q-004/005/011/016/017/019/020/021/026/027 등 기존 질문의 관련 범위 유지. 공급자·보존 기간·실제 전달/회수/복구·기기 정책은 코드로 확정할 수 없어 해당 단계에서 결정. 새 질문 묶음 신설 없음 |

위 영향은 [기존 후속 확인](OPEN_QUESTIONS.md)과 함께 읽는다. 자료 대기나 운영 수치 미정으로 관계 초안 전체를 불가능하다고 처리하지 않으며, 초안 작성이 미해결 항목의 종료도 아니다.

<a id="requirement-map"></a>
## 요구별 데이터 관계 125개

각 항목은 위 공통 관계/저장/권한 기준을 구체화한다. 추가 객체가 없는 조회·안내·품질 요구도 기존 객체 또는 V/C 상태와 그 이유를 적었다. 근거의 원본 F번호는 [134개 원본 대응](FE_COVERAGE.md)에서 ANALYSIS·G/R·TG로 되짚을 수 있다.

## 공개 웹

저장/조회 연결 근거: [help-provider.tsx](../../FE/user-web/src/features/public-help/components/help-provider.tsx).

<a id="data-req-pub-001"></a>
### REQ-PUB-001 — 방문자: 제품 이해·진입

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 홈 콘텐츠·가입 선택 의도; 신규 업무 객체 없음 |
| 관계·수량·필수/선택 | 방문 문맥 1→선택 의도 0..1, 가입 전 사용자/공간 연결 필수 아님 |
| 소유권·접근 | 공개 읽기, 방문자의 입력 초안만 |
| 저장·상태·삭제/보존 | C 본문/V 이메일·의도; 메뉴/스크롤 종료로 업무 삭제 없음 |
| 참조·독립 복사·시점값 | 콘텐츠 참조와 입력 이메일 원문, 실제 가입 계정과 분리 |
| 독립/함께 확정 | CTA 이동만; 가입은 AUTH-001의 독립 확정 |
| 금액·날짜·일관성 | 금액/거래 시각 없음; 언어/스크롤 위치는 표현 상태 |
| 기존 모델 후보·근거 | B08: 정적 자료와 화면 인계이며 랜딩 테이블 불필요 |

근거: [index.tsx](<../../FE/user-web/src/pages/public/index.tsx>) · [hero-story.ts](<../../FE/user-web/src/features/public-web/model/hero-story.ts>) · F082 / Q-023 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-002"></a>
### REQ-PUB-002 — 방문자: 업무별 적합성 판단

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 소개 콘텐츠·FAQ 및 탐색 상태 |
| 관계·수량·필수/선택 | 콘텐츠 1→FAQ0..N, 업무 고객/프로젝트 관계 없음 |
| 소유권·접근 | 공개 콘텐츠만 |
| 저장·상태·삭제/보존 | C/V; 펼침·닫기는 업무 저장 아님 |
| 참조·독립 복사·시점값 | 관련 콘텐츠 ID/목적지 참조; 업무 복사 없음 |
| 독립/함께 확정 | 저장 단위 없음 |
| 금액·날짜·일관성 | 금액·날짜 필드 신설 없음 |
| 기존 모델 후보·근거 | B08: 소개마다 별도 업무 모델 불필요 |

근거: [introduction-data.ts](<../../FE/user-web/src/features/public-introduction/data/introduction-data.ts>) · F064, F067, F091 / Q-023·Q-025 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-003"></a>
### REQ-PUB-003 — 방문자: 요금 비교

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 플랜 카탈로그·선택 플랜/주기 의도 |
| 관계·수량·필수/선택 | 카탈로그 1→플랜여럿, 현재 선택 0..1; 선택→구독 자동 관계 없음 |
| 소유권·접근 | 공개 읽기; 로그인 여부에 맞게 가입/구독 인계 |
| 저장·상태·삭제/보존 | C/V, 선택 변경·중단으로 구매 기록 생성 안 함 |
| 참조·독립 복사·시점값 | 선택 당시 플랜/주기 전달; 가격 견적 확정은 SUB-001 |
| 독립/함께 확정 | 플랜 선택과 구독 구매는 독립 |
| 금액·날짜·일관성 | 월 환산액과 주기 총액 구별; 결제일 생성 없음 |
| 기존 모델 후보·근거 | B08 및 B07 구독 후보 참조, 가격 선택용 거래 테이블 불필요 |

근거: [commercial-data.ts](<../../FE/user-web/src/features/public-commercial/data/commercial-data.ts>) · [pricing-plans.tsx](<../../FE/user-web/src/features/public-commercial/components/pricing-plans.tsx>) · [index.tsx](<../../FE/user-web/src/pages/public-pending/index.tsx>) · F089 / Q-002·Q-021 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-004"></a>
### REQ-PUB-004 — 방문자: 후기 출처 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 출처가 있는 후기 콘텐츠 |
| 관계·수량·필수/선택 | 후기 1→작성자 표시/원문 1, 관련 영상 0..1 |
| 소유권·접근 | 공개 읽기; 실제 고객 실적으로 접근/집계하지 않음 |
| 저장·상태·삭제/보존 | C/V 선택; 후기 평가/자사 고객 생성 없음 |
| 참조·독립 복사·시점값 | Bonsai 원문/출처를 보존; OneHand 실사용 증거로 복사 안 함 |
| 독립/함께 확정 | 저장 없음 |
| 금액·날짜·일관성 | 과거 자료 시점과 현재 서비스 실적 구분 |
| 기존 모델 후보·근거 | B08: 콘텐츠 자료, 고객/리뷰 수집 모델 신규 불필요 |

근거: [index.tsx](<../../FE/user-web/src/pages/reviews/index.tsx>) · F082, F110 / Q-023 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-005"></a>
### REQ-PUB-005 — 방문자: 자료 탐색

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 기사·분류·관련 글·검색 조건 |
| 관계·수량·필수/선택 | 기사 1→slug1·관련 기사 0..N, 목록은 조회 결과 |
| 소유권·접근 | 공개 읽기 |
| 저장·상태·삭제/보존 | C 본문/V 검색·복귀 조건; 삭제/보관 UI 없음 |
| 참조·독립 복사·시점값 | slug 로 정확한 글 참조; 목록 행은 복사 원장 아님 |
| 독립/함께 확정 | 조회/탐색만 |
| 금액·날짜·일관성 | 원문 게시 시점이 있으면 자료 메타데이터; 업무 instant 아님 |
| 기존 모델 후보·근거 | B08: 기존 콘텐츠 카탈로그 사용, CMS 설계 신설 안 함 |

근거: [article-catalog.ts](<../../FE/user-web/src/features/public-content/data/article-catalog.ts>) · F005, F006, F007 / Q-023 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-006"></a>
### REQ-PUB-006 — 방문자/멤버: 도움말 찾기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 도움말 기사·컬렉션·목차 |
| 관계·수량·필수/선택 | 컬렉션→기사 0..N, 기사→목차 0..N; 업무 관계 없음 |
| 소유권·접근 | 공개/멤버 모두 허용된 자료 |
| 저장·상태·삭제/보존 | C/V 검색·읽기 위치; 업무 데이터 보존과 별개 |
| 참조·독립 복사·시점값 | 기사 ID 참조, 복귀 경로는 허용 내부 문맥 |
| 독립/함께 확정 | 조회만; 평가 저장은 PUB-007 별도 |
| 금액·날짜·일관성 | 거래 금액/기한 없음 |
| 기존 모델 후보·근거 | B08: 도움말용 업무 테이블 불필요 |

근거: [index.tsx](<../../FE/user-web/src/pages/help/index.tsx>) · [help-context.ts](<../../FE/user-web/src/features/public-help/data/help-context.ts>) · F065, F066 / Q-023 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-007"></a>
### REQ-PUB-007 — 도움말 독자: 유용성 피드백

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-007) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 기사별 도움말 반응 |
| 관계·수량·필수/선택 | 방문 문맥+기사당 반응 0..1, 기사 사이 독립 |
| 소유권·접근 | 방문자 반응; 회원 ID 필수로 만들지 않음 |
| 저장·상태·삭제/보존 | 현재 도움말 방문 메모리(M/V); 저장 취소는 진행 중 반응만, 영구 서버 수집은 미정 |
| 참조·독립 복사·시점값 | 기사 ID 참조, 선택값 negative/neutral/positive |
| 독립/함께 확정 | 반응 한 건 저장; 다른 기사 평가 일괄 변경 없음 |
| 금액·날짜·일관성 | 별도 금액/시각 없음; 분석 수집 기간 신설 안 함 |
| 기존 모델 후보·근거 | B08: 로컬 평가 의미, B06 지원/문의 접수와 다른 객체 |

근거: [index.tsx](<../../FE/user-web/src/pages/help/index.tsx>) · [help-context.ts](<../../FE/user-web/src/features/public-help/data/help-context.ts>) · [help-feedback.tsx](<../../FE/user-web/src/features/public-help/components/help-feedback.tsx>) · F066 / Q-005·Q-023 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-008"></a>
### REQ-PUB-008 — 방문자: 지원 방법 찾기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-008) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 지원 방법·복귀 목적지; 접수 객체 없음 |
| 관계·수량·필수/선택 | 안내→도움말/이메일/앱 목적지 0..N |
| 소유권·접근 | 공개 안내; 내부 지원 접수 권한을 부여하지 않음 |
| 저장·상태·삭제/보존 | C/V, 입력 문의 폼·접수 저장 없음 |
| 참조·독립 복사·시점값 | 링크와 안내 자료 참조 |
| 독립/함께 확정 | 이동만; 실제 접수/메일 발송 없음 |
| 금액·날짜·일관성 | 금액/접수 시각 생성 안 함 |
| 기존 모델 후보·근거 | B06 기존 접수 원장은 보존하되 현행 화면 자동 연결 안 함; B08 |

근거: [index.tsx](<../../FE/user-web/src/pages/support/index.tsx>) · F024, F082 / Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-009"></a>
### REQ-PUB-009 — 방문자: 회사·약관·외부 안내 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-009) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 회사·약관·외부 안내 콘텐츠 |
| 관계·수량·필수/선택 | 문서/목적지 ID1→참고 출처 0..N |
| 소유권·접근 | 공개 읽기 |
| 저장·상태·삭제/보존 | C/V; 방문으로 약관 동의/제휴 신청 이력 생성 없음 |
| 참조·독립 복사·시점값 | 원문·제공 상태 보존; 확정 사업 정책과 분리 |
| 독립/함께 확정 | 저장/외부 제출 없음 |
| 금액·날짜·일관성 | 문서 표기 시점과 계약 체결 시각은 별개 |
| 기존 모델 후보·근거 | B08: 콘텐츠, 동의·신청 객체 신설 근거 없음 |

근거: [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>) · F004, F018, F090, F132 / Q-023 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-010"></a>
### REQ-PUB-010 — 방문자: 문서 양식 찾기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-010) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 공개 양식 카탈로그·탐색/사용 의도 |
| 관계·수량·필수/선택 | 양식 1→제공 본문 0..1, 선택 0..1→가입 의도 |
| 소유권·접근 | 공개 읽기, 내부 문서 접근 없음 |
| 저장·상태·삭제/보존 | C/V; 검색/상세 열기로 문서 생성 안 함 |
| 참조·독립 복사·시점값 | 양식 ID 인계; 독립 업무 복사는 해당 업무 생성 때 |
| 독립/함께 확정 | 탐색과 가입/문서 생성 독립 |
| 금액·날짜·일관성 | 표시 가격/자료 날짜를 거래로 생성하지 않음 |
| 기존 모델 후보·근거 | B08 및 업무별 B07 템플릿 후보 참조 |

근거: [template-catalog.ts](<../../FE/user-web/src/features/public-template/data/template-catalog.ts>) · [template-reader.ts](<../../FE/user-web/src/features/public-template/data/template-reader.ts>) · F055, F056, F069 / Q-023·Q-025 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-011"></a>
### REQ-PUB-011 — 방문자: 양식 자료 받기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-011) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 형식별 자료 제공 상태·수신 의도 |
| 관계·수량·필수/선택 | 양식 1→제공 형식 0..N, 실제 파일 0..N 은 자료 존재 시만 |
| 소유권·접근 | 공개 안내·허용 자료만 |
| 저장·상태·삭제/보존 | C/V. 배포된 정적 파일과 누락 형식을 구분한다. 클릭으로 업무 파일·수신 이력을 만들지 않는다 |
| 참조·독립 복사·시점값 | 원본 파일/형식 참조, 가짜 URL·빈 파일 대체 없음 |
| 독립/함께 확정 | 수신 안내와 실제 다운로드/가입은 별개 |
| 금액·날짜·일관성 | 수신 성공 시각을 임의 기록하지 않음 |
| 기존 모델 후보·근거 | B08; 실제 파일 제공 관계는 QUA-009/G06 후속 확인 |

근거: [template-catalog.ts](<../../FE/user-web/src/features/public-template/data/template-catalog.ts>) · [template-reader.ts](<../../FE/user-web/src/features/public-template/data/template-reader.ts>) · F069 / Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pub-012"></a>
### REQ-PUB-012 — 방문자: 가입 전 청구 초안 작성

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-012) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 공개 청구 초안·항목·로고·가입 의도 |
| 관계·수량·필수/선택 | 방문 초안 1→항목최대 100·로고 0..1; 고객/프로젝트 FK 없음 |
| 소유권·접근 | 비로그인 방문자 자신의 초안 |
| 저장·상태·삭제/보존 | V/B; 새 문서 복구 보장 없음, 앱 청구 자동 저장 안 함 |
| 참조·독립 복사·시점값 | 입력 이름/주소는 원문, CRM 고객 참조/자동 생성 아님 |
| 독립/함께 확정 | 초안 편집과 가입 인계 별개; 원장 확정 없음 |
| 금액·날짜·일관성 | 통화 4종·수량 3자리·단가 2자리·할인 후 세금, due 는 date-only; 활성 행 1개 이상 |
| 기존 모델 후보·근거 | B08: 독립 공개 초안, B07 청구 원장과 합치지 않음 |

근거: [use-invoice-generator.ts](<../../FE/user-web/src/features/public-invoice/hooks/use-invoice-generator.ts>) · [index.tsx](<../../FE/user-web/src/pages/auth-boundary/index.tsx>); [invoice-draft](../../FE/user-web/src/features/public-invoice/model/invoice-draft.ts) · F134 / Q-002·Q-013·Q-023 — [처리 기준](OPEN_QUESTIONS.md)


## 인증·온보딩

저장/조회 연결 근거: [create-auth-store.ts](../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts).

<a id="data-req-auth-001"></a>
### REQ-AUTH-001 — 가입자: 계정 생성

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 사용자·인증 자격·세션/확인 초안·공개 인계 |
| 관계·수량·필수/선택 | 일반 가입 완료 계정 1→자격 1개 이상, 최초 공간 1·Owner 문맥 1. 미확인 시도는 활성 확인 challenge 0..1과 연결하며 정상 업무 자격이 없다. 초대 수락은 TEAM-003 별도 경로 |
| 소유권·접근 | 가입자 본인, 이메일 중복 판정과 공개 오류의 정보 노출 구분 |
| 저장·상태·삭제/보존 | 현재 M은 미확인 계정·공간 ID도 준비한다. [인증 DB 초안](COMMON/DB-SCHEMA/AUTH.md)은 S의 가입 시도와 완료 계정을 분리한다. 주소는 경합 탐지, 검증된 발급자·주체는 귀속 확인, 의도 키는 동일 제출 대사에만 쓴다. 외부 결과 불명은 중복 실행 금지. 공급자 책임은 Q-004 |
| 참조·독립 복사·시점값 | 입력 이름/로그인 이메일과 공개 intent 구분; 공개 청구를 자동 원장화 안 함 |
| 독립/함께 확정 | 일반 가입의 계정+초기 공간 식별/Owner 문맥을 같은 결과로 확정. 이후 자기 회사 입력/완료는 별도 단계이며 초대 가입에 새 Owner 공간을 강제하지 않음. 신규 일반 가입 완료 때만 W·M·사람 A와 [D14 두 설정](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#initialization)을 함께 확정한다. 같은 T에서 WorkspaceTaskSourceRevision을 1로 만들고, 승인·도입한 고객 사전만 한 번 초기화한다. 회사·포털 및 비용 표본은 공급하지 않는다. |
| 금액·날짜·일관성 | 가입 사건은 instant; 목 고정 계정/코드를 서비스 값으로 사용 안 함 · 기본 국가·통화는 이메일 즉시 가입 중 User를 처음 확정할 때만 승인 기준으로 정한다. 기존 계정·거래·회사 설정을 바꾸지 않는다 |
| 기존 모델 후보·근거 | B01 재사용/자격 보완+B02 소속 후보; 평문 비밀번호 영구 모델 금지 |

근거: [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · F002, F086, F134 / Q-002·Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-auth-002"></a>
### REQ-AUTH-002 — 가입자: 소셜 계정 이용

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 외부 계정 식별과 사용자 연결 |
| 관계·수량·필수/선택 | 사용자 1→소셜 연결 0..N, provider+providerUserId 는 한 연결; 이메일만으로 무조건 합치지 않음 |
| 소유권·접근 | 검증된 제공자 사용자와 대상 내부 계정 |
| 저장·상태·삭제/보존 | 현재 화면은 안내만 표시하며 계정·세션을 저장하지 않는다. M의 소셜 fixture와 기존 BE OAuth 연결 S를 구분한다. 이 교환에서 공급자 자격 원문을 저장하지 않는다 |
| 참조·독립 복사·시점값 | 제공자 ID 참조·표시 이메일 snapshot 과 인증 신뢰 구분 |
| 독립/함께 확정 | 후속 검증 이후 기존 연결 로그인 또는 일반 가입 공동 확정. 검증 전 취소 시 새 세션 없음. 창 닫기와 서버 확정 취소는 구분. 신규 일반 가입 완료 때만 W·M·사람 A와 [D14 두 설정](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#initialization)을 함께 확정한다. 기존 외부 연결 로그인은 초기 공급 0회다. 새 W의 경우만 작업 적용 순번 1과 도입한 고객 사전을 AUTH-001과 같은 T에서 준비한다. |
| 금액·날짜·일관성 | 토큰 만료는 instant; 가상 성공 시각과 실인증 구분 · 기본 국가·통화는 신규 소셜 가입 중 User를 처음 확정할 때만 승인 기준으로 정한다. 기존 계정·거래·회사 설정을 바꾸지 않는다 |
| 기존 모델 후보·근거 | B01 재사용 후보; Google/Apple FE 범위, 기존 LINE/KAKAO 를 새 UI 로 추가 안 함 |

근거는 [가입 화면](../../FE/user-web/src/pages/signup/index.tsx) · [로그인 화면](../../FE/user-web/src/pages/login/index.tsx) 및 [F086의 가입 대안 표시](<../../bonsai_analysis/flows/Onboarding/ANALYSIS.md>)다. 실제 연결은 [Q-002·Q-003·Q-004·Q-005·Q-027](OPEN_QUESTIONS.md#auth-5-2)을 따른다.

<a id="data-req-auth-003"></a>
### REQ-AUTH-003 — 멤버: 로그인·로그아웃·복귀

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 사용자·세션·현재 공간 소속·허용 복귀 경로 |
| 관계·수량·필수/선택 | 사용자 1→세션 0..N, 세션마다 계정 1·해당 계정의 기기 1. 접근 가능한 소속 0..N 중 현재 허용 공간이 있을 때만 하나의 문맥으로 진입 |
| 소유권·접근 | 본인 자격·유효 소속, Admin 역할과 별개 |
| 저장·상태·삭제/보존 | 현재 M. 후속 S는 기기·세션 소유와 로그인 세대를 확인한다. 회전은 같은 세대, 재로그인은 다른 세대다. 로컬 로그아웃 직후 복원을 차단하고 [서버 회수 불명](COMMON/API-SPEC/AUTH_API.md#api-auth-06)을 구분한다. 저장 업무는 유지한다 |
| 참조·독립 복사·시점값 | 계정 참조, returnTo 는 검증된 내부 경로; 비밀번호 로그/이력 복사 없음 |
| 독립/함께 확정 | 로그인/세션 성립 한 단위; 저장 업무와 독립, 만료/로그아웃 후 늦은 결과 폐기 |
| 금액·날짜·일관성 | 만료/로그인 시각 instant; 실제 세션 TTL·기기 정책 미확정 |
| 기존 모델 후보·근거 | B01/B02 재사용, BE 기기 슬롯 정책을 FE 요구로 자동 승격 안 함 |

근거: [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · F002, F083, F085, F117 / Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-auth-004"></a>
### REQ-AUTH-004 — 가입자: 이메일 소유 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 이메일 확인 challenge·미확인 가입 초안 |
| 관계·수량·필수/선택 | 목은 가입 초안 1개를 참조한다. live 확인 대기는 가입 시도 1 → challenge 0..N, 동시 유효 최대 1. 완료 전 User·초기 공간은 0개일 수 있다. 정상 가입 전원 필수 아님 |
| 소유권·접근 | 해당 가입 의도/계정만 확인 |
| 저장·상태·삭제/보존 | 현재 M에서 취소는 해당 미확인 목 초안과 challenge만 제거한다. live의 외부 결과 불명은 [대사와 주소 점유](COMMON/DB-SCHEMA/AUTH.md#challenge-commit)를 유지한다. 기존 계정/공간/업무 삭제 없음 |
| 참조·독립 복사·시점값 | 확인 이메일 대상 고정, 다른 계정/이미 확인 계정 보존 |
| 독립/함께 확정 | 확인 증거와 외부 성공 대사를 분리한다. 로컬 소비는 가입 완료·초기 공간·Owner·기기·세션과 공동 확정, 취소 후 늦은 응답 활성화 금지. 신규 일반 가입 완료 때만 W·M·사람 A와 [D14 두 설정](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#initialization)을 함께 확정한다. 확인이 새 W를 만드는 경로도 작업 적용 순번 1과 도입한 고객 사전까지 AUTH-001과 같은 T다. 확인 재생으로 다시 공급하지 않는다. |
| 금액·날짜·일관성 | 만료/사용 사건 의미 필요, 실제 기간·메일 전달은 미정 · 기본 국가·통화는 확인 후 가입 완료 중 User를 처음 확정할 때만 승인 기준으로 정한다. 기존 계정·거래·회사 설정을 바꾸지 않는다 |
| 기존 모델 후보·근거 | B01 변경/신규 challenge 의미; 기존 Prisma 에 이메일 확인 전용 모델 없음 |

근거: [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-002·Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-auth-005"></a>
### REQ-AUTH-005 — 멤버: 비밀번호 복구

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 복구 요청·challenge·자격 변경·세션 정리 |
| 관계·수량·필수/선택 | 접수 → 자격 후보 0..1, 발급 → 실제 이메일 자격 1. 공개 접수만으로 자격 존재를 구분하지 않는다 |
| 소유권·접근 | 본인 복구 증명, 다른 계정 변경 금지 |
| 저장·상태·삭제/보존 | 현재 M은 유효한 새 요청에서 이전 challenge 폐기. live는 공개 재접수만으로 기존 자격을 바꾸지 않는다. 본인 취소·기한 종료 등 종결 뒤 새 발급을 구분하며 미대사 변경을 침범하지 않는다. 취소/실패로 이전 링크 부활 금지 |
| 참조·독립 복사·시점값 | 자격은 원문 이력으로 복제하지 않음; 요청 대상 고정 |
| 독립/함께 확정 | 목 변경·used·현재 목 세션 해제. live는 공급자 변경과 내부 소비·비밀번호 차단선을 대사로 연결한다. 기존 세션 회수 대상은 Q-004이며 자동 로그인 없음 |
| 금액·날짜·일관성 | 요청/만료/사용 instant 후보, 실제 TTL·메일/기기 영향 후속 |
| 기존 모델 후보·근거 | B01 보완; User 표시 프로필 수정으로 대체 불가 |

근거: [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [새 비밀번호 입력](../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts) · F084 / Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-auth-006"></a>
### REQ-AUTH-006 — 멤버: 추가 인증

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 추가 인증 challenge·제한된 로그인 문맥 |
| 관계·수량·필수/선택 | 현재 이메일 로그인 자격 1·진행 로그인 1 → 교체 가능한 추가 인증 세대 0..N. 완료 전 정상 세션 접근 불가 |
| 소유권·접근 | 해당 사용자/요청 문맥 |
| 저장·상태·삭제/보존 | 현재 M; 새 코드 요청은 challenge 교체, 취소/만료는 접근 미성립 |
| 참조·독립 복사·시점값 | 대상 계정/returnTo 참조; 가상 코드 영구 데이터 아님 |
| 독립/함께 확정 | 확인 소비와 03 정상 로그인 공동 확정. 재발급은 원래 발급 순번 유지, 이전 challenge 응답 차단 및 계열 간 누적 제한 유지. 접근 공간은 별도 권한 조회 |
| 금액·날짜·일관성 | 목 오입력 3회 상태는 관찰, 실공급자 횟수/만료 정책 미확정 |
| 기존 모델 후보·근거 | B01 challenge/세션 상태 보완; 2FA 등록 관리 기능 추가 안 함 |

근거: [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-auth-007"></a>
### REQ-AUTH-007 — 가입자: 업무 공간 준비

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-007) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 자기 회사·온보딩 초안·Owner 소속 |
| 관계·수량·필수/선택 | 일반 가입에서 만든 초기 공간 1→자기 회사 0..1, 완료 후 1; 회사→팀 이메일 제안 0..3. 회사 contactId는 계정 식별자로 고객 담당자 ID와 다름 |
| 소유권·접근 | 가입 Owner 의 공간, 타 공간 회사와 분리 |
| 저장·상태·삭제/보존 | 초안 V/M, 완료 회사 M→S; 완료 전 계정은 별도 보존 |
| 참조·독립 복사·시점값 | 회사명/업종/국가/통화/목적 저장, 팀 제안은 실제 초대 참조 아님 |
| 독립/함께 확정 | 목은 회사와 계정 setupComplete를 반영한다. [5-6](COMMON/DB-SCHEMA/COMPANY.md#atomic)은 대상 회사와 포털 초깃값·명령 결과를 함께 저장하고 해당 초기 공간의 회사 완료 사실에서 계정 진입 상태를 계산한다. 앞선 계정/공간 및 실제 팀 초대는 별개. INITIAL_OWNER의 공간·소속·처리자와 현재 계정이 일치해야 최초 완료할 수 있다. |
| 금액·날짜·일관성 | 통화는 회사 선호이며 기존 문서 환산 없음; 완료 시각은 후속 사건 의미 |
| 기존 모델 후보·근거 | B02 기반+B07 회사 설정 보완; 기존 직군 온보딩과 동일 객체 아님 |

근거: [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [index.tsx](<../../FE/user-web/src/pages/auth-boundary/index.tsx>) · F087 / Q-002·Q-003·Q-005·Q-025 — [처리 기준](OPEN_QUESTIONS.md)


## 탐색·요약

저장/조회 연결 근거: [create-search-store.ts](../../FE/user-web/src/features/global-search/data/create-search-store.ts).

<a id="data-req-nav-001"></a>
### REQ-NAV-001 — 멤버: 자기 공간의 업무 이동

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-nav-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 현재 세션/소속·메뉴 목적지·생성 의도 |
| 관계·수량·필수/선택 | 사용자→가입 소속 0..N, 화면의 현재 선택 소속/공간 0..1. 업무 진입 시 유효 문맥 1 필수, 소속 회수·부재 시 진입 차단. 메뉴→기존 업무 0..N |
| 소유권·접근 | 기존 도메인/프로젝트 범위; 일반 공간 선택기 신설 안 함 |
| 저장·상태·삭제/보존 | V 문맥, M/S 원본 참조; 메뉴 닫기는 업무·타이머 제거 아님 |
| 참조·독립 복사·시점값 | 목적지 ID 참조, UI 현재 위치는 독립 업무 복사 아님. 계정 버튼은 D01의 현재 본인 이름을 읽는다 |
| 독립/함께 확정 | 업무 이동과 해당 생성 명령은 별도 |
| 금액·날짜·일관성 | 메뉴에 금액/사건 시각 없음 |
| 기존 모델 후보·근거 | B02 소속 재사용, B05 저장 사이드바/뷰 기능 자동 도입 안 함, B08 |

근거: [app-shell.tsx](<../../FE/user-web/src/app/layouts/app-shell.tsx>) · [account-menu.tsx](<../../FE/user-web/src/features/mock-auth/components/account-menu.tsx>) · F003, F053 / Q-003·Q-004·Q-005 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-nav-002"></a>
### REQ-NAV-002 — 멤버: 연결된 자료 찾기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-nav-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 검색 투영·개인 최근 방문 참조 |
| 관계·수량·필수/선택 | 사용자+공간 1→최근 참조 0..20; identity 는 종류+ID, 업무 원본 1 |
| 소유권·접근 | 허용된 6종류 원본만, 제거/권한 상실 대상 제외. 초대의 J는 허용 프로젝트 관계명과 활성 작업으로 한정하고 프로젝트 단계·고객 상세·계약 진입은 제외 |
| 저장·상태·삭제/보존 | 문서 메모리에 로그인 세대·계정·공간·소속별 허용 상세의 종류와 ID 최대 20개. 로그아웃·Reset·문서 종료 시 제거. 원본 변경·서버 검색 이력 없음 |
| 참조·독립 복사·시점값 | 현재 원본을 다시 읽음; 같은 이름 합치기/복사 원장 없음. 연속 조회는 허용된 순서와 표시값에 결합하고 비공개 메모의 변경을 노출하지 않음 |
| 독립/함께 확정 | 상세 성공 방문 기록만 독립, 검색은 읽기 |
| 금액·날짜·일관성 | 최근 순서와 실제 업무 활동 시각을 혼동하지 않음 |
| 기존 모델 후보·근거 | B08 투영, B05 개인 즐겨찾기와 다른 의미 |

근거: [create-search-store.ts](<../../FE/user-web/src/features/global-search/data/create-search-store.ts>) · F113 / Q-002·Q-003·Q-004·Q-005·Q-011·Q-012·Q-013·Q-015·Q-025·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-nav-003"></a>
### REQ-NAV-003 — 운영자: 업무·재무 현황 파악

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-nav-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 프로젝트/작업/시간/장부 요약·활동 투영과 D02 팀 단계 표시. Owner 외 미만료 대기·가입 행의 존재만 투영하고 이력이나 발송 결과를 저장하지 않는다. 회사 상세 단계는 현재 회사의 detailsComplete로 판단한다. 폼 생성·공유 접수·미삭제 응답은 Forms의 권한 내 사건 투영이다. 공유 메일 보기는 O와 해당 J에 한정하고 응답자 이메일을 대체 표시하지 않는다. |
| 관계·수량·필수/선택 | 원본 여러 건→기간/통화별 요약 1; 요약당 새 거래 생성 없음 |
| 소유권·접근 | 현재 사용자 공간/프로젝트 접근 범위 |
| 저장·상태·삭제/보존 | 원본 M→S, 집계는 파생; 표본 과거 합계와 상세 없음 구분. 시간은 [D06 집계 port](COMMON/DB-SCHEMA/TIME.md#time-ports)에서 허용 기간·분류별로 읽고 실행·별도 과거 요약은 제외한다 |
| 참조·독립 복사·시점값 | 원본별 현재 접근과 당시 사건 표시를 읽기 때 투영, seed 에서 가짜 상세 역생성 금지 |
| 독립/함께 확정 | 조회는 독립; 완료 버튼은 TSK-002 원본 변경, 행 메뉴의 Owner 정리는 TSK-007과 같은 작업 ID·본문/상세 판본으로 처리한다. 초기 안내의 회사 상세 창은 SET-001 회사 저장과 같은 파일·공개 상태 확정 경계를 사용한다. 안내 요약에는 설문·제안 주소를 포함하지 않는다. |
| 금액·날짜·일관성 | 통화별 합계·기간 date-only, 활동 instant/표본 표시 분리 |
| 기존 모델 후보·근거 | B08 조회, B07 각 업무 원본 재사용; 별도 대시보드 원장 불필요 |

근거: [index.tsx](<../../FE/user-web/src/pages/setup-dashboard/index.tsx>) · [dashboard-tasks.tsx](<../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>) · [회사 상세](../../FE/user-web/src/features/company-settings/components/company-details-dialog.tsx) · [회사 편집](../../FE/user-web/src/features/company-settings/hooks/use-company-editor.ts) · F038, F039, F040, F041, F054 / Q-002·Q-003·Q-004·Q-005·Q-009·Q-011·Q-012·Q-013·Q-014·Q-015·Q-016·Q-018·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-nav-004"></a>
### REQ-NAV-004 — 모든 사용자: 직접 진입·오류 복귀

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-nav-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 경로/대상 참조·오류/복귀 문맥 |
| 관계·수량·필수/선택 | 경로→대상 0..1, 없음/거절을 다른 대상 대체로 처리 안 함 |
| 소유권·접근 | 공개/보호 경계별 동일 대상 권한 |
| 저장·상태·삭제/보존 | V; RouteFailure 홈 링크는 문서 재생성 가능, M 보존 보장 없음 |
| 참조·독립 복사·시점값 | URL 은 식별 참조; 오류 화면 저장 객체 없음 |
| 독립/함께 확정 | 재조회와 변경 재실행 분리, 이전 확정 업무 롤백 없음 |
| 금액·날짜·일관성 | 별도 돈/시각 없음 |
| 기존 모델 후보·근거 | B08: 오류 화면마다 모델 불필요 |

근거: [router.tsx](<../../FE/user-web/src/app/router/router.tsx>) · [route-boundaries.tsx](<../../FE/user-web/src/app/router/route-boundaries.tsx>) · F001 / Q-003·Q-004·Q-005·Q-026 — [처리 기준](OPEN_QUESTIONS.md)


## 고객

저장/조회 연결 근거: [create-client-store.ts](../../FE/user-web/src/features/clients/data/create-client-store.ts).

<a id="data-req-cli-001"></a>
### REQ-CLI-001 — 운영자: 고객 등록

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 고객 회사·기본 담당자·고객 태그 |
| 관계·수량·필수/선택 | 고객 1→생성 담당자 1/기본 담당자 1; 태그 0..N, 소속 공간 1 |
| 소유권·접근 | 현재 actor/공간, 초대 소속 제한; 일괄 Owner 전용으로 바꾸지 않음 |
| 저장·상태·삭제/보존 | M→S 고객/연락처·기존 태그 연결; 제출 전 취소는 둘 다 없음, 제출 후 결과 불명은 명령으로 확인, 부모 업무 취소는 저장 고객 유지 |
| 참조·독립 복사·시점값 | 고객/담당자 ID 연결; 담당자 이메일은 로그인 계정 아님 |
| 독립/함께 확정 | 고객+담당자+기본 연결+태그 연결 함께 확정, 같은 의도 한 고객 |
| 금액·날짜·일관성 | 날짜/돈 없음; 회사명 선택·담당자/이메일 필수의 차이 |
| 기존 모델 후보·근거 | B03 기반 대조 후 [B07 전용 구조](COMMON/DB-SCHEMA/CLIENT.md#schema) 제안. 과거 삭제된 Company/Contact는 현행 모델에서 제외 |

근거: [create-client-store.ts](<../../FE/user-web/src/features/clients/data/create-client-store.ts>) · F003 / Q-003·Q-005·Q-006 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-cli-002"></a>
### REQ-CLI-002 — 멤버: 고객 찾기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 고객·담당자의 목록 투영 |
| 관계·수량·필수/선택 | 고객별 기본 담당자 참조, 목록 조건→0..N 고객 |
| 소유권·접근 | CLI-001 동일 읽기 범위 |
| 저장·상태·삭제/보존 | 원본 M→S, 검색/정렬 V; 현재 고객 archive/고급 필터/CSV 실행 없음 |
| 참조·독립 복사·시점값 | 현재 이름/이메일 참조, 동명이인 합치지 않음. 목록은 같은 고객 이미지의 읽기 투영이며 새 복사본이 없다 |
| 독립/함께 확정 | 읽기만 |
| 금액·날짜·일관성 | 날짜/금액 없음 |
| 기존 모델 후보·근거 | B03은 이행 대조용, B07 고객과 B08 화면 처리. 검색·정렬 전용 테이블 불필요 |

근거: [create-client-store.ts](<../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [client-list.tsx](<../../FE/user-web/src/features/clients/components/client-list.tsx>) · F019 / Q-003·Q-006·Q-025·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-cli-003"></a>
### REQ-CLI-003 — 멤버: 고객별 업무 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 고객과 연결 프로젝트/청구/폼·정보 투영 |
| 관계·수량·필수/선택 | 고객 1→프로젝트/청구 0..N; 폼 탭은 폼별 명시 공유를 거쳐 같은 고객에 연결된 응답 0..N. 게시·공유만으로 응답을 생성하지 않음 |
| 소유권·접근 | 고객 및 연결 대상 각각 같은 공간 접근 |
| 저장·상태·삭제/보존 | M/S 원본 조회, 탭 이동·복사로 변경 없음. 청구 원문 전체가 없어도 허용 집합의 연체·미수·입금은 같은 조회의 balances로 결정한다. 고객 탭에서 응답을 고른 뒤 해당 F·R의 접근과 귀속도 다시 확인한다 |
| 참조·독립 복사·시점값 | 고객 ID로 연결. 프로젝트 현재 이름·단계, 청구 소유 원본의 행과 합계, 응답이 보관한 제출 시 제목·표시명을 구별; 추가 연락처/노트/상태는 안내이며 신규 원본 아님. 대표 이미지는 CLI-005와 동일한 참조다 |
| 독립/함께 확정 | 이메일 복사는 로컬 결과, 업무 저장 없음 |
| 금액·날짜·일관성 | 청구 소유 원본에서 같은 기준일·허용 고객 전체의 미도래/기한 경과 잔액과 입금액을 계산한다. 고객 표에 합계나 통화 사본 없음 |
| 기존 모델 후보·근거 | B07 고객과 업무 원본을 참조하고 B08에서 표시한다. B03은 전환 대조용이며 고객 탭별 저장 없음 |

근거: [client-detail.tsx](<../../FE/user-web/src/features/clients/components/client-detail.tsx>) · F003, F021 / Q-002·Q-003·Q-005·Q-006·Q-013·Q-014·Q-016·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-cli-004"></a>
### REQ-CLI-004 — 운영자: 필요한 고객 정보 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 공간 공통 필드 정의·고객별 텍스트 값 |
| 관계·수량·필수/선택 | 공간 1→정의 0..N, 고객×정의당 값 0..1; 값은 같은 공간의 둘에 필수 연결 |
| 소유권·접근 | 고객 기능 접근 범위. 고객 없이도 정의·태그 사전과 태그별 고객 수를 읽는다. 정의 변경은 모든 해당 고객에 영향 |
| 저장·상태·삭제/보존 | M→S; 정의 삭제는 연결 값 전체 제거, 개별 값 저장은 그 고객만. 값 없음과 저장한 공란은 다르며 삭제한 이름 재사용은 새 정의 |
| 참조·독립 복사·시점값 | 정의 이름은 현재 참조, 내장 키를 개명하면 사용자 원명, 텍스트 원문 독립 |
| 독립/함께 확정 | 정의 삭제+해당 값 제거 함께; 값 편집은 고객별 독립 |
| 금액·날짜·일관성 | 정의명 대소문자 무관 유일, 값≤1000자; 날짜/돈 타입 추가 안 함 |
| 기존 모델 후보·근거 | B03의 다중형 값과 단일 텍스트·삭제 책임을 대조해 [B07 전용 정의·값](COMMON/DB-SCHEMA/CLIENT.md#schema) 제안 |

근거: [client-edits.ts](<../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](../../FE/user-web/src/features/clients/data/create-client-store.ts) · F019, F020 / Q-003·Q-005·Q-006·Q-025·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-cli-005"></a>
### REQ-CLI-005 — 운영자: 고객 이미지 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 고객 이미지·파일 연결 |
| 관계·수량·필수/선택 | 고객 1→현재 이미지 0..1, B 바이트 1 |
| 소유권·접근 | 해당 고객/공간 접근 |
| 저장·상태·삭제/보존 | M/B→S/파일 보관 후보; 교체/제거는 그 연결만, 실패 시 이전 파일 유지 |
| 참조·독립 복사·시점값 | 고객 이미지 독립, 회사 로고/다른 고객 이미지 변경 안 함 |
| 독립/함께 확정 | 판독·미리보기는 로컬 초안, 저장 시 수신과 고객 참조 교체는 별도. 기존 참조 종료·신규 연결·판본은 공동 확정. 제거는 별도 확인하며 늦은 결과는 폐기 |
| 금액·날짜·일관성 | PNG/JPEG/WebP 0초과~2MB, 이미지 버전과 고객 일반 revision 구분 |
| 기존 모델 후보·근거 | B07/D16 파일 관계 후보; 기존 접수 스크린샷과 합치지 않음 |

근거: [client-edits.ts](<../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](../../FE/user-web/src/features/clients/data/create-client-store.ts) · F023 / Q-003·Q-005·Q-006·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-cli-006"></a>
### REQ-CLI-006 — 운영자: 고객 포털 표시 설정

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 공간 포털 설정·별도 헤더 파일 |
| 관계·수량·필수/선택 | 초기 설정을 마친 공간 1→포털 설정 1, 헤더 0..1; 고객별 설정/고객 세션 아님 |
| 소유권·접근 | 공간 조회 경계, 변경 Owner |
| 저장·상태·삭제/보존 | M/B→S 후보; 즉시 스위치와 명시 헤더 저장 분리, 닫기로 확정값 취소 안 됨 |
| 참조·독립 복사·시점값 | 포털 설정은 저장값, 회사 브랜드는 현재값 참조; 헤더는 회사 로고와 독립. 회사 로고의 변경 판별에는 settingsRevision도 필요하다. 필드별 변경은 한 포털 판본을 공유한다. 06은 선택적으로 원 의도의 당시 결과를 현재 상태와 분리해 읽는다. |
| 독립/함께 확정 | 한 필드씩 저장, 후속 검증 실패는 재조회만 |
| 금액·날짜·일관성 | 설정 ID/revision, 헤더 최대 2 MiB; 금액/고객 인증 시각 없음 |
| 기존 모델 후보·근거 | B02/B07 설정 보완, 고객별 Portal 테이블/접근 세션 신설 안 함 |

근거: [create-portal-store.ts](<../../FE/user-web/src/features/client-portal/data/create-portal-store.ts>) · [client-portal-tab.tsx](<../../FE/user-web/src/features/client-portal/components/client-portal-tab.tsx>) · [portal-header-dialog.tsx](<../../FE/user-web/src/features/client-portal/components/portal-header-dialog.tsx>) · [use-portal-settings.ts](<../../FE/user-web/src/features/client-portal/hooks/use-portal-settings.ts>) · F019, F022 / Q-003·Q-005·Q-020·Q-027 — [처리 기준](OPEN_QUESTIONS.md)


## 프로젝트

저장/조회 연결 근거: [create-project-store.ts](../../FE/user-web/src/features/projects/data/create-project-store.ts).

<a id="data-req-prj-001"></a>
### REQ-PRJ-001 — 운영자: 고객의 수행 업무 만들기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 프로젝트·고객 연결·초기 프로젝트 팀 |
| 관계·수량·필수/선택 | 프로젝트→고객 1·공간 1, 초기 Owner 팀원 1; 고객→프로젝트 0..N |
| 소유권·접근 | 초대 소속 쓰기 차단, 고객 같은 공간 검증 |
| 저장·상태·삭제/보존 | M→S; 초기 DIRECT·프로젝트·판본·결과는 함께 저장하고 실패/취소 시 선저장 고객 보존. 생성자와 초기 참여자를 구분하고 NAV-01에서 W 및 본인의 현재 M 판본을 다시 받는다 |
| 참조·독립 복사·시점값 | 고객은 참조, origin/초기 단계는 생성값; seed 활동과 구분 |
| 독립/함께 확정 | 신규 고객 먼저 독립 저장, 이후 프로젝트·초기 직접 참여·소속 및 보드 판본·의도 결과 공동 확정. 실제 초기 Owner의 M·W 판과 DIRECT_ADDED, 작업 적용 비교 순번까지 한 T다. 이미 확정한 고객은 유지한다. |
| 금액·날짜·일관성 | 이름필수, 날짜/합계는 초기값; 진입 열 단계와 New Lead 차이 |
| 기존 모델 후보·근거 | B02 기반+B07 프로젝트 의미; 범용 Record 생성만으로 충족 안 됨 |

근거: [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts); [new-project-dialog](../../FE/user-web/src/features/projects/components/new-project-dialog.tsx); [new-client-dialog](../../FE/user-web/src/features/clients/components/new-client-dialog.tsx) · F021, F107 / Q-003·Q-004·Q-005·Q-007 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-prj-002"></a>
### REQ-PRJ-002 — 멤버: 진행 업무 탐색

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 프로젝트 목록/보드 투영 |
| 관계·수량·필수/선택 | 같은 프로젝트 0..N 을 두 보기로 표시, 고객 1 참조 |
| 소유권·접근 | 초대 전체/선택 프로젝트 범위 |
| 저장·상태·삭제/보존 | 원본 M→S, 필터/보기 V; 권한 내 표의 잔액은 청구 원본 참조. 삭제/보관 정책 추가 없음. 일반 목록은 모든 허용 프로젝트의 balances를 ID로 맞추고 누락과 세 금액이 모두 0인 경우를 구별한다. 초대 범위에는 이 금액을 싣지 않는다 |
| 참조·독립 복사·시점값 | 현재 프로젝트/고객 참조 |
| 독립/함께 확정 | 읽기만 |
| 금액·날짜·일관성 | 단계/기간은 원본; 필터 변경이 상태 변경 아님 |
| 기존 모델 후보·근거 | B07 원본+B08 조회, B05 저장 View 는 추가 요구 아님 |

근거: [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · F002, F105, F109 / Q-002·Q-003·Q-007·Q-013·Q-014·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-prj-003"></a>
### REQ-PRJ-003 — 운영자: 프로젝트 상태 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 프로젝트 업무 단계 |
| 관계·수량·필수/선택 | 프로젝트당 단계 1, 다섯 고정값 중 하나 |
| 소유권·접근 | PRJ-001 쓰기 범위 |
| 저장·상태·삭제/보존 | M→S 보드 전체 순서 판본과 이동 대상 판본을 함께 확인. 같은 열 재배치 포함. 미확정 실패/취소는 이전 상태 유지, 응답 소실은 별도 결과 확인 |
| 참조·독립 복사·시점값 | 단계는 현재 업무 상태, 계약/수납 원장의 참조 대체 아님 |
| 독립/함께 확정 | 이동 대상의 단계와 판본·밀린 위치·보드 판본 공동 확정, 다른 문서 변경 없음 |
| 금액·날짜·일관성 | 단계명에 날짜/서명/돈 결과를 추론하지 않음 |
| 기존 모델 후보·근거 | B07 상태 보완; B03 StatusOption 으로 실제 계약 체결 의미를 만들지 않음 |

근거: [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) · F104, F108 / Q-003·Q-005·Q-007·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-prj-004"></a>
### REQ-PRJ-004 — 운영자: 프로젝트 분류

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 프로젝트명·공간 태그·연결 집합 |
| 관계·수량·필수/선택 | 공간 1→태그 0..N, 프로젝트↔태그 N:M; 연결 해제는 정의 삭제 아님 |
| 소유권·접근 | PRJ 쓰기 범위, 같은 공간 태그 |
| 저장·상태·삭제/보존 | M→S; 헤더 제목은 설정과 같은 이름. 정의 이름 변경 공유, 현재 연결 해제만 해당 프로젝트 영향 |
| 참조·독립 복사·시점값 | 태그 정의 참조; 고객 태그와 별도 도메인 |
| 독립/함께 확정 | 새 태그 생성/재사용+프로젝트 연결, 정의 rename 은 별도 확정 |
| 금액·날짜·일관성 | 태그 이름 공백/대소문자 정규화, 프로젝트/태그 revision 분리 |
| 기존 모델 후보·근거 | B03/B07 분류 관계 후보; 태그 문구를 프로젝트마다 복사하지 않음 |

근거: [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) · F102, F106 / Q-003·Q-005·Q-007 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-prj-005"></a>
### REQ-PRJ-005 — 운영자: 업무 조건 설정

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 프로젝트 수행 설정·기간·기본 요율 |
| 관계·수량·필수/선택 | 프로젝트 1→설정 1, 시작/종료일 각 0..1 |
| 소유권·접근 | PRJ 쓰기 범위 |
| 저장·상태·삭제/보존 | M→S, 기간은 날짜 전용, 프로젝트 시간당 USD 센트와 타이머·기록 당시 요율을 구분한다. 명시 저장/취소. 설정 변경으로 과거 시간/청구 제거 없음 |
| 참조·독립 복사·시점값 | 새 타이머 초기 요율 원본, 저장 시간은 당시 요율 독립 |
| 독립/함께 확정 | 이름·기간·설정을 함께 확정 |
| 금액·날짜·일관성 | USD/hourly, 요율 0허용; start≤end, date-only; 리마인더는 설정 |
| 기존 모델 후보·근거 | B07 프로젝트 설정 보완; 범용 금액/시각값 혼합 금지 |

근거: [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) · [설정 입력](../../FE/user-web/src/features/projects/model/project-settings.ts) · [수동 시간 초기값](../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx) · [타이머 초기값](../../FE/user-web/src/features/time-tracking/data/create-time-store.ts) · F092, F102, F103 / Q-002·Q-003·Q-005·Q-007 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-prj-006"></a>
### REQ-PRJ-006 — 멤버: 연결 업무 이어가기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 프로젝트별 연결 업무 투영 |
| 관계·수량·필수/선택 | 프로젝트 1→할 일/시간/제안/계약/청구 0..N; 폼은 해당 프로젝트 명시 공유 또는 미삭제 응답의 formId 합집합, 공유만 있어도 0건으로 표시 |
| 소유권·접근 | 프로젝트/대상 업무 도메인 권한 모두 확인. 제안은 N과 J 교집합으로 보관 포함 카드를 읽는다 |
| 저장·상태·삭제/보존 | M/S 참조; 탭 이동 V, 팀 명단·청구 시간·공유된 폼·비용·활동은 각 원본 조회. 파일/팀원 제거/예산 안내는 신규 저장 없음 |
| 참조·독립 복사·시점값 | 동일 ID 연결; 과거 recordedOverview 는 표본으로 분리 활동은 지정 P 사건에 한정한다. 보관 제안 카드와 이동 불가 상태를 구분한다. |
| 독립/함께 확정 | 이동과 개별 업무 생성 독립 |
| 금액·날짜·일관성 | 각 원본 날짜/통화 합계 유지 |
| 기존 모델 후보·근거 | B07 참조+B08 조회; 안내 탭별 객체 신설 안 함 |

근거: [project-tabs.ts](<../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../FE/user-web/src/features/projects/components/project-detail.tsx>) · F021, F092 / Q-001·Q-002·Q-003·Q-004·Q-005·Q-007·Q-009·Q-011·Q-012·Q-013·Q-014·Q-015·Q-016·Q-018·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)


## 할 일·템플릿

저장/조회 연결 근거: [create-task-store.ts](../../FE/user-web/src/features/tasks/data/create-task-store.ts).

<a id="data-req-tsk-001"></a>
### REQ-TSK-001 — 멤버: 수행할 일 생성

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 수행 작업과 초기 필드 |
| 관계·수량·필수/선택 | 작업→프로젝트 1·공간 1·담당자 0..1, 프로젝트→작업 0..N |
| 소유권·접근 | 허용 프로젝트, 담당자는 그 프로젝트의 가입 팀원 |
| 저장·상태·삭제/보존 | M→S. 첫 유효 선택 확정·제목 Enter·저장 전 취소는 미생성. 제출 뒤는 명령 결과로 판정 |
| 참조·독립 복사·시점값 | 프로젝트/담당자는 참조; 제목/설명 원문 |
| 독립/함께 확정 | [Task와 TaskCommand](COMMON/DB-SCHEMA/TASK.md)에서 작업 1건과 초기 필드·의도 결과를 함께 확정한다. 같은 제목은 중복 판단 근거가 아니다 |
| 금액·날짜·일관성 | 상태 고정 3종·선택 마감일은 date-only |
| 기존 모델 후보·근거 | B07 작업 의미 후보, B03/B04 사용 여부는 후속 검토 |

근거: [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · F093 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-002"></a>
### REQ-TSK-002 — 멤버: 할 일 조회·완료

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 작업 상태·보드/요약 투영 |
| 관계·수량·필수/선택 | 작업당 상태 1; 보드와 대시보드는 같은 작업 참조 |
| 소유권·접근 | 프로젝트 접근 범위 |
| 저장·상태·삭제/보존 | M→S 상태, 필터 V; 완료 해제는 To Do |
| 참조·독립 복사·시점값 | 상태 ID 는 유지, 표시명은 공간 정의 참조. 템플릿과 독립된 작업 첨부는 현재 프로젝트 접근으로 표시한다 |
| 독립/함께 확정 | 실제 완료 상태 변경과 활동·결과 공동 확정. 표시 설정·접근 가능한 전체 작업과 기한 집계는 같은 조회 시점, 상세 시간과 바이트는 각 담당 조회 |
| 금액·날짜·일관성 | 완료=Done, 해제=To Do; 별도 완료 시각 필드 신설 안 함 |
| 기존 모델 후보·근거 | B07 기존 작업 사용+B08 조회, 보기별 작업 중복 저장 없음 |

근거: [dashboard-tasks.tsx](<../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>) · [task-board.tsx](<../../FE/user-web/src/features/tasks/components/task-board.tsx>) · F002, F054, F128 / Q-003·Q-005·Q-008·Q-025·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-003"></a>
### REQ-TSK-003 — 멤버: 할 일 수정

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 작업의 개별 필드·변경 버전 |
| 관계·수량·필수/선택 | 작업→프로젝트 1(변경 불가)·담당자 0..1. 목 담당자는 TeamRow ID, live는 같은 공간의 WorkspaceMember.id다. 사용자 계정과 작성 Actor는 별도다. 팀원 제거 후 기존 assigneeId를 자동 해제하지 않음 |
| 소유권·접근 | 현재 허용 프로젝트의 작업/팀원 |
| 저장·상태·삭제/보존 | M→S 자동 저장; 닫기로 이미 저장된 제목/상태 취소 안 됨 |
| 참조·독립 복사·시점값 | 현재 담당자 이름은 유효 팀 행 조회값이며 미존재·표시 불가 시 현재 ID와 이름은 null. 원본 지정 유무는 별도 표시. 활동에 이미 저장된 당시 이름과 구분 |
| 독립/함께 확정 | 현 목 edit은 전체 draft의 회수된 담당자까지 재검사한다. 5-10은 확정 필드만 보내고 누락 담당은 옛 참조를 유지한다. 새 지정은 현재 후보만, 명시 해제는 null. 실제 변경과 해당 활동·결과는 함께 저장 |
| 금액·날짜·일관성 | 마감일 date-only, revision 충돌 차단 |
| 기존 모델 후보·근거 | B07 보완; 데이터 이동/프로젝트 재배정 기능 추가 안 함 |

근거: [task-panel.tsx](<../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [수정/이동 제한](../../FE/user-web/src/features/tasks/data/create-task-store.ts) · F093 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-004"></a>
### REQ-TSK-004 — 멤버: 하위 작업 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 하위 작업 |
| 관계·수량·필수/선택 | 부모 작업 1→하위 0..N, 하위→부모 1·담당자 0..1 |
| 소유권·접근 | 부모 프로젝트 접근/유효 팀원 |
| 저장·상태·삭제/보존 | M→S. 추가 제출 전 취소는 미생성. 부모 활성 종료 시 하위도 함께 숨기며 보존 기한은 별도 |
| 참조·독립 복사·시점값 | 부모 ID 참조, 하위 제목/완료 원문 독립 |
| 독립/함께 확정 | 하위 1건과 부모 상세 판본·결과 공동 확정. 부모 본문 판본·형제·활동은 그대로 |
| 금액·날짜·일관성 | 완료 boolean, 하위 revision; 금액 없음 |
| 기존 모델 후보·근거 | B07 종속 객체 후보, 자기참조 임의 다단계 트리로 확대 안 함 |

근거: [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · F096, F100 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-005"></a>
### REQ-TSK-005 — 멤버: 의견과 변경 이력 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 댓글과 상태/담당자 활동 기록 |
| 관계·수량·필수/선택 | 작업 1→활동 0..N, 활동→행위자 식별 1·당시 이름/작업명 |
| 소유권·접근 | 작업 접근 범위, 작성자는 저장 당시 요청 소속의 사람 Actor로 서버가 확정 |
| 저장·상태·삭제/보존 | M→S; 미등록 댓글 V; 부모 삭제 시 활성 활동 제거 범위, 운영 보존은 미정 |
| 참조·독립 복사·시점값 | 댓글 원문·actorName/taskTitle/상태명 snapshot; UI 번역으로 원문 변경 안 함 |
| 독립/함께 확정 | 등록한 댓글은 TaskActivity 한 건, 상태·담당 변경도 해당 전이와 공동 확정한다. 작업별 사건 순서와 상세 판본으로 동시각을 구분한다 |
| 금액·날짜·일관성 | 활동 at 은 사건 시각, 표본 표시와 구분 |
| 기존 모델 후보·근거 | B07 활동+B02 Actor 참고; 소속 회수 후 작성자 표시 보존 필요 |

근거: [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [댓글 저장](../../FE/user-web/src/features/tasks/data/create-task-store.ts) · F094 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-006"></a>
### REQ-TSK-006 — 운영자: 상태 표시 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 공간 작업 상태 표시 정의 |
| 관계·수량·필수/선택 | 공간 1→논리 정의 묶음 1(물리 0..1, 미저장은 판본 0)→고정 ID3개, 작업 N→상태 1 |
| 소유권·접근 | Owner 변경, 해당 공간 작업은 공통 표시 |
| 저장·상태·삭제/보존 | M→S; 새 상태/삭제 없음, 저장된 색/순서는 닫아도 유지 |
| 참조·독립 복사·시점값 | 상태 ID 와 의미 고정, 표시명/색/앞 두 순서만 현재 참조 |
| 독립/함께 확정 | 세 정의의 유효성과 revision 확인 후 설정 확정. 표시 판본 0은 부재 투영이고 저장 생략과 동일값 확정은 다르다 |
| 금액·날짜·일관성 | 이름 대소문자 무관 중복 금지, Done 마지막, 고정 8색 |
| 기존 모델 후보·근거 | 초기 B03 StatusOption 후보는 속성 종속이라 제외. [5-11 표시 원본](COMMON/DB-SCHEMA/TASK.md#db-5-11)에서 세 ID 전체를 한 세트로 소유 |

근거: [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [task-status-settings.tsx](<../../FE/user-web/src/features/tasks/components/task-status-settings.tsx>) · [task-status-values.ts](<../../FE/user-web/src/features/tasks/model/task-status-values.ts>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · F101 / Q-003·Q-005·Q-008 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-007"></a>
### REQ-TSK-007 — 운영자: 업무 정리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-007) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 작업 보관/삭제와 연결 시간·타이머 |
| 관계·수량·필수/선택 | 작업 1→종속 하위/활동/파일 0..N, 저장 시간 0..N 은 같은 프로젝트의 시간 원본으로 5-12 소유 |
| 소유권·접근 | Owner, 보드·대시보드·상세의 메뉴를 열 때 고정한 대상 본문·상세 판본/공간 확인 |
| 저장·상태·삭제/보존 | 활성에서 보관 또는 삭제 표지로만 전이, 둘 다 현재 노출 종료. 물리 제거는 Q-005 대기.  저장 시간 보존, 해당 미저장 타이머 폐기 |
| 참조·독립 복사·시점값 | 시간의 작업 ID/이름은 과거 참조; 작업 생존을 저장 시간 필수 조건으로 만들지 않음 |
| 독립/함께 확정 | 작업 생명주기 변경과 활성 작업 접근 종료; 저장 시간 삭제 없음. 담당·하위·댓글의 실변경도 확인 당시 상세 판본과 대조한다. 시간 저장과 정리는 같은 활성 부모에서 직렬화하며 기기 타이머의 후속 폐기는 DB rollback과 분리한다. 정리 후 시간 FK가 가리키는 부모 키는 보존한다. 물리 삭제로 시간을 연쇄 제거하지 않는다. |
| 금액·날짜·일관성 | 시간 초/금액 불변; 보관 상태와 완료 상태 구분 |
| 기존 모델 후보·근거 | B07/B02 보존 보완, generic cascade 를 시간까지 적용 불가 |

근거: [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · F097, F099 / Q-003·Q-005·Q-008·Q-009 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-008"></a>
### REQ-TSK-008 — 운영자: 반복 사용할 작업 묶음 만들기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-008) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 작업 템플릿 묶음 |
| 관계·수량·필수/선택 | 공간 1→템플릿 0..N, 템플릿→항목 0..N |
| 소유권·접근 | 같은 공간 조회, 생성/이름 변경 Owner |
| 저장·상태·삭제/보존 | M→S, 빈 묶음 독립 저장, 항목 저장 취소로 묶음을 지우지 않음; 템플릿 전체 삭제 기능 가정 안 함 |
| 참조·독립 복사·시점값 | 템플릿 이름 원본; 적용 결과와 별도. 구성 작업의 첨부를 조회하며 이름 변경은 파일 교체가 아니다 |
| 독립/함께 확정 | 템플릿 생성/rename 각각 확정 |
| 금액·날짜·일관성 | 이름 1~120·revision; 날짜/돈 없음 |
| 기존 모델 후보·근거 | B07 템플릿 개념 후보, 단순 목록 참여 B04와 다름 |

근거: [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../FE/user-web/src/features/task-template/model/template-values.ts>) · F128, F130 / Q-003·Q-005·Q-008·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-009"></a>
### REQ-TSK-009 — 운영자: 템플릿 항목 편집

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-009) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 템플릿 항목·하위 초안·첨부 |
| 관계·수량·필수/선택 | 템플릿 1→항목 0..N, 항목 1→하위/파일 0..N |
| 소유권·접근 | Owner/같은 공간 |
| 저장·상태·삭제/보존 | V 편집→M/S 항목; 취소는 하위·파일 포함 폐기, 원본의 하위·파일은 항목에 귀속. 항목 삭제 시 원본 노출과 해당 파일 참조만 종료하고 보존 전환 |
| 참조·독립 복사·시점값 | 템플릿 항목/파일은 원본, 이미 적용한 작업은 독립 |
| 독립/함께 확정 | 하위 입력 확인만으로 저장 안 됨; 항목+하위+위치·참조+묶음 판본 함께 확정 |
| 금액·날짜·일관성 | 이름/설명 한도, 이미지 2MB; 수행 시간/마감 필드 신설 없음 |
| 기존 모델 후보·근거 | B07/D16 후보; 일반 작업 autosave 와 다른 저장 단위 |

근거: [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../FE/user-web/src/features/task-template/model/template-values.ts>) · F131 / Q-003·Q-005·Q-008·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tsk-010"></a>
### REQ-TSK-010 — 운영자: 템플릿을 프로젝트에 적용

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-010) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 템플릿 적용 의도·새 작업 묶음 |
| 관계·수량·필수/선택 | 적용 명령 1→원본 템플릿/버전 1·목표 프로젝트 1·새 작업 1..N; 작업·하위·첨부 ID는 새로 발급. 영구 적용 이력 객체가 현재 저장된다는 뜻은 아님 |
| 소유권·접근 | 서버 후보는 Owner 적용/유효 목표 프로젝트(Q-003 목 직접 호출 차이). 소스와 대상 P의 revision 및 [적용 중 원본 변경](COMMON/DB-SCHEMA/TASK.md#apply-generation) 확인. 도입 후 공간마다 내부 순번 1행, 적용 의도 결합 시에만 기준 보관 |
| 저장·상태·삭제/보존 | 작업 묶음은 M→S 보존 목표, 현재 적용 결과/재시도 signature는 메모리 batches에 보관. 취소 미생성, 원본 수정과 독립; 영구 출처 추적 기능은 새로 확정하지 않음 |
| 참조·독립 복사·시점값 | 제목/설명/하위/파일을 독립 복사. sourceId/sourceRevision은 명령·재시도 signature에만 있고 생성 Task에는 없음. 출처 FK로 원본 생존을 필수화하지 않음; [5-5](COMMON/DB-SCHEMA/ASSET.md#link)는 동일 공간 불변 바이트 공유와 독립 참조를 제안하며 공급자 검증은 대기. 새 첨부 참조 ID를 부여하고 원본의 외부 위치나 조회권을 복사하지 않는다 |
| 독립/함께 확정 | 작업 묶음·하위·사본 위치/참조·원 순서별 결과 ID 전부 확정, 같은 의도 재시도 중복 없음; 새 의도는 새 묶음. [공간 원본 변경 순번](COMMON/DB-SCHEMA/TASK.md#apply-generation) 비교에는 해당 공간의 시간 최초 확정만 참여하고 목록은 읽지 않는다 |
| 금액·날짜·일관성 | To Do·무기한·무담당, 하위 체크 false·무담당, 과거 수행 시간 복사 없음 |
| 기존 모델 후보·근거 | B07 복사 의미+B04 단순 참조 대체 불가 |

근거: [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [task-panel.tsx](<../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · F129 / Q-003·Q-005·Q-008·Q-009·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>)


## 시간

저장/조회 연결 근거: [create-time-store.ts](../../FE/user-web/src/features/time-tracking/data/create-time-store.ts).

<a id="data-req-tim-001"></a>
### REQ-TIM-001 — 멤버: 수행 시간 직접 기록

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tim-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 수동 시간 기록 |
| 관계·수량·필수/선택 | 프로젝트 1·기록 팀원 1 필수, 작업 0..1; 프로젝트→시간 0..N |
| 소유권·접근 | 기록 대상은 가입한 프로젝트 팀원이며 memberId는 TeamRow ID. 대리 입력은 Owner만 가능하므로 로그인 actor와 기록 대상이 다를 수 있고, 현재 저장 시간에는 별도 입력자 ID가 없음. live는 원 소속 ID와 별도 입력 Actor를 기록한다 |
| 저장·상태·삭제/보존 | M(project.timeEntries)→S; 저장 전 취소 합계 불변, 송신 뒤 결과는 독립 확인, 작업 삭제 후도 유지 |
| 참조·독립 복사·시점값 | 초·요율/미입력 여부·금액·작업명 저장본, 프로젝트 요율과 독립. 현재 작업 선택은 지정 프로젝트 범위로 제한 |
| 독립/함께 확정 | 기록 1건 확정; 실행 중 타이머는 별도. live T1은 의도 결합, T2는 시간·결과·공간 원본 변경 순번을 공동 확정한다 |
| 금액·날짜·일관성 | 1초이상 정수, rateMissing 과 0 구분, 원시 초×센트 요율/3600을 기록마다 한 번 반올림; day 는 date-only |
| 기존 모델 후보·근거 | B07 시간 원본 후보; 작업 자식으로만 저장하면 보존 요구 위반 |

근거: [time-types.ts](<../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [수동 초기값](../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx) · [프로젝트 변경/요율](../../FE/user-web/src/features/time-tracking/components/manual-time-form.tsx) · [project-settings.ts](<../../FE/user-web/src/features/projects/model/project-settings.ts>) · F095 / Q-002·Q-003·Q-005·Q-009 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tim-002"></a>
### REQ-TIM-002 — 멤버: 실제 수행 시간 재기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tim-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 실행 타이머와 저장 시간 전환 |
| 관계·수량·필수/선택 | 현재 문서/사용자 문맥 실행 타이머 0..1, 시작 프로젝트 0..1·저장 시 1, 작업 0..1 |
| 소유권·접근 | 자기 가입 프로젝트 팀원; 타이머 팀원 선택 없음 |
| 저장·상태·삭제/보존 | V/M 실행·정지·재개·폐기; 확정 기록 M→S; 새 문서/로그아웃 초안 복구 보장 없음. 계정 요청 확인 직후에는 같은 문서의 한정 복귀만 별도다. 송신 중 폐기는 저장 취소 증거가 아니다 |
| 참조·독립 복사·시점값 | 프로젝트 기본 요율을 초기 복사 후 수정 가능; 저장 시 당시 초/금액 고정. 작업 후보와 대기 화면의 미청구 행은 각각 작업·시간 원본 읽기 |
| 독립/함께 확정 | done 은 같은 타이머 의도로 시간 1건; 수동 시간과 독립. 새 키로 같은 실행을 재전송해도 한 번만 확정하며 실행 정보는 서버에 매초 쓰지 않는다. 원장 BOUND에서 시간 원본으로 실행 지문을 같은 확정에서 넘기며 마감된 미적용 의도는 실행을 점유하지 않는다 |
| 금액·날짜·일관성 | 단조 시계 실행구간→정수초, pause 구간 제외; day/instant 분리 |
| 기존 모델 후보·근거 | B07 시간 사용+B08 타이머 V; 다중 기기 타이머 정책 확정 안 함 |

근거: [timer-fields.tsx](<../../FE/user-web/src/features/time-tracking/components/timer-fields.tsx>) · [time-types.ts](<../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [project-settings.ts](<../../FE/user-web/src/features/projects/model/project-settings.ts>) · F098, F125 / Q-002·Q-003·Q-004·Q-005·Q-009 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-tim-003"></a>
### REQ-TIM-003 — 멤버: 시간·청구 현황 조회

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tim-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 시간 행·보고·필터 투영 |
| 관계·수량·필수/선택 | 여러 프로젝트의 저장 시간→행/합계. 작업·팀 행이 없어져도 기존 시간과 taskId/memberId를 자동 삭제·해제하지 않음 |
| 소유권·접근 | 허용 프로젝트/기록 조회 범위 |
| 저장·상태·삭제/보존 | 원본 M→S, 보고/필터 V; 표본 과거 합계와 실제 기록 구분 |
| 참조·독립 복사·시점값 | 작업이 보이면 현재 제목, 삭제·보관이 확인되고 시간 표시가 허용되면 저장 taskName 사용. 수행자 이름은 현재 joined 팀 행에서 읽고 없으면 Former member; 모든 이름의 시점 snapshot이 있는 것은 아님. 시간 열람은 여전히 허용되고 작업만 비공개면 응답의 작업 식별과 표시만 가린다 |
| 독립/함께 확정 | 조회만. 목적별 최소 투영·집계와 원 명령 결과를 구분한다 |
| 금액·날짜·일관성 | 기간 양끝·초/금액 합계·미입력 요율 구분, 통화 무단 합산 금지 |
| 기존 모델 후보·근거 | B08 투영+B07 시간, 보고별 중복 기록 저장 없음 |

근거: [time-report.ts](<../../FE/user-web/src/features/time-tracking/model/time-report.ts>) · F133 / Q-002·Q-003·Q-009·Q-026 — [처리 기준](OPEN_QUESTIONS.md) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>)

<a id="data-req-tim-004"></a>
### REQ-TIM-004 — 운영자: 미청구 시간을 청구로 연결

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tim-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 청구 진입 문맥·시간 선택/복사 |
| 관계·수량·필수/선택 | 진입은 프로젝트 1, 편집에서 시간 1..N 선택→청구서 1; 원본은 여러 청구서에 복사 가능 |
| 소유권·접근 | Owner 청구 권한/같은 고객·프로젝트 |
| 저장·상태·삭제/보존 | V 선택→INV-004 문서 확정; 현재 청구 저장 후에도 원본 billingStatus 불변 |
| 참조·독립 복사·시점값 | 시간 snapshot 준비와 원본 참조 구분; ‘미청구’는 원본 flag 필터이지 다른 청구서 검사 아님 |
| 독립/함께 확정 | 청구 내용/시간 snapshot 확정, 원본 시간 저장과 독립. [원본 선택](COMMON/DB-SCHEMA/TIME.md#time-ports)은 내부 조회다 |
| 금액·날짜·일관성 | 명시 0요율 허용, 공란 제외; 금액 양수 발송 규칙과 구분. 시간 원본의 허용 상한과 청구 기간·문서 합계의 상한은 독립이다. [편입 경계](COMMON/DB-SCHEMA/TIME.md#time-ports)에서 확인한다 |
| 기존 모델 후보·근거 | B07 N:M 복사 후보, S3-R01/Q-013에서 이전 명세 정정; 독립 화면 테이블 불필요 |

근거: [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>); [time-entries](../../FE/user-web/src/features/time-tracking/components/time-entries.tsx); [project-time-panel](../../FE/user-web/src/features/projects/components/project-time-panel.tsx); [invoice-time-adapter](../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts) · F072, F133 / Q-002·Q-003·Q-004·Q-005·Q-009·Q-013·Q-026 — [처리 기준](OPEN_QUESTIONS.md)


## 서비스

저장/조회 연결 근거: [create-service-store.ts](../../FE/user-web/src/features/services/data/create-service-store.ts).

<a id="data-req-svc-001"></a>
### REQ-SVC-001 — 운영자: 재사용 단가 찾기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-svc-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 서비스/분류·템플릿 카탈로그 투영 |
| 관계·수량·필수/선택 | 공간 1→서비스 0..N, 서비스→분류 0..1 |
| 소유권·접근 | 영역 N, 편집·삭제 확인 N+O. 문서 선택은 현재 작성 권한도 필요 |
| 저장·상태·삭제/보존 | M→S 공간 서비스·분류, C 정적 양식, 검색·탭·필터 V |
| 참조·독립 복사·시점값 | 원본 ID 로 읽기 |
| 독립/함께 확정 | 조회만 |
| 금액·날짜·일관성 | 가격 minor/통화/단위를 함께 표시 |
| 기존 모델 후보·근거 | B07 서비스 의미+B08 카탈로그 |

근거: [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) · F073, F114 / Q-003·Q-010·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-svc-002"></a>
### REQ-SVC-002 — 운영자: 서비스 단가 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-svc-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 서비스 단가 원본 |
| 관계·수량·필수/선택 | 서비스→공간 1·분류 0..1, 문서 복사본 0..N |
| 소유권·접근 | Owner 변경 |
| 저장·상태·삭제/보존 | M→S, 선택 분류 연결/해제, 삭제는 원본 종료 시각·판본 확정. 과거 문서·분류 유지, 물리 삭제는 Q-005 |
| 참조·독립 복사·시점값 | 문서의 serviceId 는 출처, 라이브 단가 의존 아님 |
| 독립/함께 확정 | ServiceCommand 입력 결합은 독립, 한 건 저장/삭제·필수 증거·결과 함께 확정 |
| 금액·날짜·일관성 | 가격 0허용·USD/EUR/GBP·단위 4종, 소수 2자리 |
| 기존 모델 후보·근거 | B07 후보, 과거 Product 제거 SQL 을 현재 모델로 재사용 단정 안 함 |

근거: [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) · [service-values.ts](<../../FE/user-web/src/features/services/model/service-values.ts>) · [create-service-store.ts](<../../FE/user-web/src/features/services/data/create-service-store.ts>) · 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-002·Q-003·Q-005·Q-010 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-svc-003"></a>
### REQ-SVC-003 — 운영자: 원본 서비스 양식 재사용

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-svc-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 템플릿 복사 서비스와 공간 분류 |
| 관계·수량·필수/선택 | 정적 양식 1→사본 0..N. 공간·출처 분류 키당 사전 0..1, 복사 때 분류 1개 필수. 이후 편집으로 재분류·해제 가능 |
| 소유권·접근 | N 정적 탐색, 현재 W의 N+O만 복사 |
| 저장·상태·삭제/보존 | C 원본→M/S 독립 서비스. 명시 복사 전 취소는 미생성, 전송 후 닫기는 확정 결과에 영향 없음 |
| 참조·독립 복사·시점값 | templateId·catalogVersion·sourceCategoryId는 최초 출처, categoryId는 현재 공간 분류. 원문·가격 독립 |
| 독립/함께 확정 | 분류 재사용/생성+서비스 생성 함께 확정, 같은 의도 1복사. 같은 출처로 새 의도면 별도 서비스, 결과는 원장 확인 |
| 금액·날짜·일관성 | 원본 가격·통화·단위 그대로, 환전 없음 |
| 기존 모델 후보·근거 | B07 복사/분류 의미 후보 |

근거: [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) · [create-service-store.ts](<../../FE/user-web/src/features/services/data/create-service-store.ts>) · F115 / Q-003·Q-005·Q-010·Q-023 — [처리 기준](OPEN_QUESTIONS.md)


## 제안

저장/조회 연결 근거: [create-proposal-store.ts](../../FE/user-web/src/features/proposals/data/create-proposal-store.ts).

<a id="data-req-pro-001"></a>
### REQ-PRO-001 — 운영자: 고객에게 제안 준비

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 제안 문서·섹션/패키지·연결 고객/프로젝트 |
| 관계·수량·필수/선택 | 제안→고객 1·프로젝트 1·생성 양식 키·판본 1쌍(영속 부모 FK 없음), 수신 담당자 1·공간 1 |
| 소유권·접근 | 목록·상세 N+해당 J. 생성은 추가 O. 같은 W의 프로젝트→고객과 수신 담당자→고객 복합 귀속 |
| 저장·상태·삭제/보존 | M→S Drafted; 먼저 생성한 고객/프로젝트는 후속 실패/취소에도 유지. 새 프로젝트의 DIRECT 참여 확정 시 변경된 접근 문맥을 같은 W에서 다시 읽고 기존 연결을 재검사한다 |
| 참조·독립 복사·시점값 | 템플릿 내용·당사자·브랜딩 생성 snapshot. 최초 회사·발신자 비교와 양식 판본 검사 후 문서에 고정한다. 프로젝트명은 현재 허용 연결에서 조회 |
| 독립/함께 확정 | 고객→프로젝트→제안 각각 독립 확정; 재시도 기존 선저장 ID 재사용. 관찰값은 제안 키·양식·로그인과 결합한 비교용이다. 발신 회사·표시 주소를 원장에 복제하지 않는다. |
| 금액·날짜·일관성 | USD 패키지 금액, createdAt instant; 회사 현재값 소급 반영 안 함 |
| 기존 모델 후보·근거 | B07 제안+B03 고객/B02 회사 후보 |

근거: [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · F030 / Q-003·Q-004·Q-005·Q-011·Q-020·Q-023·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pro-002"></a>
### REQ-PRO-002 — 운영자: 제안 항목 구성

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 제안 패키지/서비스 복사 항목 |
| 관계·수량·필수/선택 | 제안 1→패키지 0..N, 항목→출처 서비스 0..1 |
| 소유권·접근 | Owner·미보관 Drafted |
| 저장·상태·삭제/보존 | M→S 해당 항목, 취소는 미저장 항목만 |
| 참조·독립 복사·시점값 | 서비스 ID 출처+이름/설명/가격/단위 독립 복사. 추가 시점 서비스 판본·통화 확인 후 문서에 귀속, 출처 생존에 의존하지 않음 |
| 독립/함께 확정 | 항목 저장/서비스 추가마다 제안 revision·항목 함께 반영. 추가 전 제안 조회와 저장 중 서비스 검증은 별도다. 같은 명령은 원 추가 결과를 확인한다. 항목과 패키지는 한 행, 원본 종료에 독립적인 가격·통화·단위·출처. 저장된 행의 전체 합은 십진 minor 문자열. 후보 선택만으로는 미저장이다. 원 키 조회는 요청 원문이 없어도 가능하고 같은 명령 재제출에만 원 입력이 필요하다. |
| 금액·날짜·일관성 | 동일 USD·비음수금액, 원본 서비스 변경이 제안 금액 변경 아님 |
| 기존 모델 후보·근거 | B07 항목 후보; 서비스 FK 만 저장 불충분 |

근거: [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · F030 / Q-002·Q-003·Q-004·Q-005·Q-010·Q-011·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pro-003"></a>
### REQ-PRO-003 — 운영자: 문서 표현 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 제안별 스타일·표지·브랜드 저장본 |
| 관계·수량·필수/선택 | 제안 1→스타일 1·표지 0..1, 브랜드 snapshot1 |
| 소유권·접근 | Owner·미보관 Drafted 변경. 열람은 현재 N+J, 전달 처리 중 스타일 변경 불가. |
| 저장·상태·삭제/보존 | M/B→S, 미리보기는 읽기, 취소 저장 스타일 유지 |
| 참조·독립 복사·시점값 | 회사 브랜드 snapshot 과 제안 개별 스타일 구분 |
| 독립/함께 확정 | 스타일/표지 명시 저장, 회사 설정 변경 없음. 회사 로고 BRAND와 표지 COVER, 전달별 SNAPSHOT의 참조를 분리 |
| 금액·날짜·일관성 | HEX/alpha/폭 검증, 이미지 2MB, 금액 변경 없음 |
| 기존 모델 후보·근거 | B07/D16 문서 표현 값; B05 조회 View 와 다른 객체 |

근거: [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>); [proposal-style](../../FE/user-web/src/features/proposals/model/proposal-style.ts) · F032, F034 / Q-003·Q-004·Q-005·Q-011·Q-020·Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pro-004"></a>
### REQ-PRO-004 — 운영자: 제안 전달

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 제안 전달 이력·만료일 |
| 관계·수량·필수/선택 | 제안 1→전달 0..N, 전달→저장 수신자 1·대상 제안 1·고정 전달본 1·처리 시도 0..N. 같은 제안의 미결 전달은 최대 1건 |
| 소유권·접근 | Owner, Accepted/보관 제외 |
| 저장·상태·삭제/보존 | M→S 목 발송 이력/Sent, 취소 미확정만; 실메일 아님. live의 202 이후에는 전달 결과 확인까지 문서 변경을 막는다. 발송 확인만 Sent로 반영하고 미발송 종결은 기존 상태·만료일을 유지한다 |
| 참조·독립 복사·시점값 | 저장 수신 이메일·메시지/발송 시점 값, 임의 수신자로 변경 안 함. 전달 전 표시에는 문서의 표지·브랜드 참조를 사용한다. 실제 전달에는 보이는 BRAND·COVER만 별도 발송 ID의 독립 참조로 고정한다. |
| 독립/함께 확정 | 목은 전달 1건+Sent·만료를 즉시 저장한다. [live 05](COMMON/API-SPEC/DOCUMENT_API.md#api-document-05)는 접수·전달본·참조·명령을 함께 확정하고 외부 호출 뒤 발송이 확인된 결과와 Sent·만료를 별도 공동 확정한다. 접수 응답 소실과 공급자 결과 불명은 각각 대사한다. SUBMIT 획득과 제출 허가를 분리하고 허가 이후의 불명은 동일 건 LOOKUP 대사만 허용한다. |
| 금액·날짜·일관성 | 상대 날짜 UTC 계산, 선택일 다음날 UTC0시 만료; 전달 instant |
| 기존 모델 후보·근거 | B07 전달 의미. ProposalDelivery와 처리권·근거를 위한 ProposalDeliveryAttempt가 QUA-011에 대응한다. Q-027 제공 조건은 미확정 |

근거: [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>); [proposal-delivery](../../FE/user-web/src/features/proposals/model/proposal-delivery.ts) · F036 / Q-002·Q-003·Q-004·Q-005·Q-011·Q-023·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pro-005"></a>
### REQ-PRO-005 — 운영자: 유효기간·합의 상태 정리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 내부 수락·선택 패키지·보관/만료 |
| 관계·수량·필수/선택 | 제안 1→내부 수락 0..1, 수락→패키지 1..N·행위자 1 |
| 소유권·접근 | Owner, Sent 유효 패키지·미보관 조건 |
| 저장·상태·삭제/보존 | M→S Accepted; archivedAt 은 별도, 고객 서명/계약 자동 생성 없음 |
| 참조·독립 복사·시점값 | 수락 당시 actor/시각/패키지 ID 보존; 외부 고객 동의 아님 |
| 독립/함께 확정 | 수락 기록+상태 함께, 보관/만료 변경 각각 별도. 패키지별 선택을 같은 문서에 고정하고 비선택 가격도 보존한다 |
| 금액·날짜·일관성 | 만료일 date-only·수락 instant; 수락에서 만료일 자체 차단 없음 |
| 기존 모델 후보·근거 | B07 제안 상태 의미; 계약·청구 객체를 수락 부작용으로 만들지 않음 |

근거: [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>); [proposal-delivery](../../FE/user-web/src/features/proposals/model/proposal-delivery.ts); [proposal-actions](../../FE/user-web/src/features/proposals/components/proposal-actions.tsx) · F031, F035, F037 / Q-001·Q-002·Q-003·Q-004·Q-005·Q-011 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-pro-006"></a>
### REQ-PRO-006 — 운영자: 후속 업무 규칙 준비

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | [D08 제안별 알림과 규칙](COMMON/DB-SCHEMA/PROPOSAL.md#proposal-automation), 기존 ProposalCommand의 설정 명령과 당시 결과 |
| 관계·수량·필수/선택 | 제안 1→논리 설정 1(물리 0..1, 없으면 true·0)→규칙 0..N. 규칙당 같은 공간의 예약 유형 1, 등록자 1 |
| 소유권·접근 | Proposals. N+J 읽기, 미보관 O만 변경. Accepted·전달 처리 중도 가능. 저장과 원 결과 확인은 유일한 사람 Actor와 현재 N+O+J를 요구한다. |
| 저장·상태·삭제/보존 | M→S 설정·추가 전용 규칙. 보관 뒤 읽기 전용, 물리 삭제·실제 자동 발송/예약 없음 |
| 참조·독립 복사·시점값 | 문구와 등록자·등록 시각 보존. 유형 ID 참조와 현재 표시·비가용 안내, 실행 snapshot 없음 |
| 독립/함께 확정 | 08만 기대 설정 판본 검사, 09는 유형 확인 후 추가. 각 변경과 설정 판본·자기 명령 결과만 공동 확정. 취소·재조회 오류로 이전 확정 불변. 원장에서는 09 입력 교체로 닫힌 명령과 일반 마감의 미적용을 구분한다. 설정 원본은 두 경우 모두 불변이다. |
| 금액·날짜·일관성 | 금액·실행일 없음. 제목·메시지 각 원문 1~175 코드 포인트, 순서는 추가 판본, 생성 시각 UTC |
| 기존 모델 후보·근거 | B07 비교 후 별도 설정과 규칙, D11 예약 유형 참조. [기존 BE](EXISTING_BACKEND.md#proposal-be-5-15) |

근거: [proposal-automation.ts](<../../FE/user-web/src/features/proposals/model/proposal-automation.ts>); [proposal-automation-settings](../../FE/user-web/src/features/proposals/components/proposal-automation-settings.tsx); [use-proposal-automation](../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts) · F033 / Q-003·Q-004·Q-005·Q-011·Q-015·Q-017·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)


## 계약

저장/조회 연결 근거: [create-contract-store.ts](../../FE/user-web/src/features/contracts/data/create-contract-store.ts).

<a id="data-req-con-001"></a>
### REQ-CON-001 — 운영자: 합의 문서 준비

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-con-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 계약·당사자/업무 범위·첨부·브랜드 |
| 관계·수량·필수/선택 | 계약→고객 1·프로젝트 1·작성자 1, 회사 원본 1과 BRAND·SOW 각각 0..1 |
| 소유권·접근 | Owner/같은 고객 프로젝트, 지원 Design 양식 |
| 저장·상태·삭제/보존 | V 단계초안→M/S Drafted·Standardized; 최종 전 취소 미생성 |
| 참조·독립 복사·시점값 | 당사자명·본문·브랜드·작성자 신원 생성 snapshot. 원 작성 M·A 고정, 숨은 입력 제외. 개인은 회사명 비교를 생략하고 회사 ID와 브랜드는 확인한다. 고객 표기와 계약 상대 입력은 분리한다 |
| 독립/함께 확정 | 기본 정보와 CON-002 조건 및 계약·독립 파일 참조·ContractCommand 결과를 공동 확정 |
| 금액·날짜·일관성 | US/CA·지원 사업형태, 생성 instant; 파일 2MB |
| 기존 모델 후보·근거 | B07 계약 후보; 과거 Document/Estimate 제안 이름으로 기능 확대 안 함 |

근거: [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [기본 조건/첨부](../../FE/user-web/src/features/contracts/model/contract-basics.ts) · F026 / Q-001·Q-003·Q-004·Q-005·Q-012·Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-con-002"></a>
### REQ-CON-002 — 운영자: 수행·지급 조건 기록

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-con-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 계약 지급/수행 조건 |
| 관계·수량·필수/선택 | 계약 1→지급조건 1, 독립 청구/입금 없음 |
| 소유권·접근 | CON-001 동일 |
| 저장·상태·삭제/보존 | 계약 생성 시 M→S, 뒤로 가기는 V 초안 보존 |
| 참조·독립 복사·시점값 | 요율·선금·기간을 계약 당시 값으로 고정, 프로젝트 시간 합계와 독립 |
| 독립/함께 확정 | CON-001 최종 확정에 결합 |
| 금액·날짜·일관성 | hourly/USD/end, 연체율 0.01% 단위, 요율>0·선금명시 0허용, 시작≤종료 date-only; plannedAmountMinor=rateMinor는 시간당 표시값. 당시 조건과 저장 영문 본문이 불일치하면 전환·서명을 중단한다 |
| 기존 모델 후보·근거 | B07 계약 종속 값; 자동청구 일정/채권 원장 신설 안 함 |

근거: [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [contract-payment.ts](<../../FE/user-web/src/features/contracts/model/contract-payment.ts>) · F026 / Q-002·Q-003·Q-004·Q-005·Q-012·Q-015 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-con-003"></a>
### REQ-CON-003 — 운영자: 계약 읽기·편집 모드 전환

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-con-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 계약 유형·가이드 상태 |
| 관계·수량·필수/선택 | 계약당 유형 1. 가이드 상태는 작업공간+로그인 사용자+계약별 V/M 0..1이며 사용자 사이에 공유하지 않음 |
| 소유권·접근 | 계약 유형 전환은 Owner·Drafted. 가이드는 해당 계약을 읽을 수 있는 사용자의 진행 상태이며 유형 변경 권한과 구분 |
| 저장·상태·삭제/보존 | 유형 M→S 전환으로 최초 1회 revision 증가. 가이드 이동/닫기는 현재 문서의 메모리 UI 상태이며 계약 revision·서명·본문을 바꾸지 않는다. 새 문서에서 안내 복구를 보장하지 않음 |
| 참조·독립 복사·시점값 | 같은 계약 원본 참조, Fully Editable 복사 계약 생성 없음. 생성한 계약의 브랜드 저장본을 읽고 SOW 이름과 바이트 접근을 분리한다. 로고는 상세 자격과 원 BRAND 참조로만 열람한다 |
| 독립/함께 확정 | 유형 전환만 확정, 가이드와 독립 |
| 금액·날짜·일관성 | 단계번호는 시점/문서 버전 아님 |
| 기존 모델 후보·근거 | B07 유형값+B08 가이드, 자유조항 편집 모델 신설 안 함 |

근거: [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../FE/user-web/src/features/contracts/data/create-contract-store.ts>) · F026, F027, F028 / Q-003·Q-004·Q-005·Q-012·Q-025·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-con-004"></a>
### REQ-CON-004 — 작성자: 본인 서명 단계 기록

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-con-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 작성자 서명 기록 |
| 관계·수량·필수/선택 | 계약 1→작성자서명 0..1, 서명→계약 1·작성자 1; 고객서명 없음 |
| 소유권·접근 | 계약 작성자인 Owner 만 |
| 저장·상태·삭제/보존 | M→S local-mock 서명+Finalized, 확정 후 이름 덮어쓰기 금지 |
| 참조·독립 복사·시점값 | 같은 Contract 행에 signatureId·이름·사람 Actor·signedAt·signedRevision=최종 판본−1과 같은 작성본의 불변 내용 고정, 고객 서명/법적 효력 증거 아님 |
| 독립/함께 확정 | [5-5](COMMON/DB-SCHEMA/ASSET.md)에서 같은 계약의 기존 SOW·BRAND를 검증한 뒤 서명 1건·Finalized·판본·결과를 함께 확정한다. 기존 키 재생과 다른 키의 같은 서명 전 판본·같은 이름 무변경 확인을 분리한다 |
| 금액·날짜·일관성 | signedAt instant, 금액·계약 조건 변경 없음 |
| 기존 모델 후보·근거 | B07 서명 의미+B02 행위자 보존; 실전자서명 공급자는 미정 |

근거: [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../FE/user-web/src/features/contracts/data/create-contract-store.ts>) · F029 / Q-003·Q-004·Q-005·Q-012·Q-027 — [처리 기준](OPEN_QUESTIONS.md)


## 청구·수납

저장/조회 연결 근거: [create-invoice-store.ts](../../FE/user-web/src/features/invoices/data/create-invoice-store.ts).

<a id="data-req-inv-001"></a>
### REQ-INV-001 — 운영자: 고객 청구 조회

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 청구 문서/목록 투영 |
| 관계·수량·필수/선택 | 청구→고객 1·프로젝트 1, 고객/프로젝트→청구 0..N |
| 소유권·접근 | 초대 소속 차단·현재 공간 |
| 저장·상태·삭제/보존 | M→S 원본, 조회/정렬 V; 목록마다 청구 복제 없음. live는 인가된 전체 집계와 문서별 원시 초를 나눠 읽는다. 반복 표시는 종류에서 파생하고 상세의 레이아웃과 실제 표시 자산을 분리한다. |
| 참조·독립 복사·시점값 | 문서 ID 참조, 표시번호와 ID 구분 |
| 독립/함께 확정 | 읽기만 |
| 금액·날짜·일관성 | total/paid/잔액 USD, 발행/기한 date-only |
| 기존 모델 후보·근거 | B07 청구 원본+B08 조회 |

근거: [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · F070 / Q-002·Q-003·Q-005·Q-013·Q-014·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-inv-002"></a>
### REQ-INV-002 — 운영자: 청구 초안 생성

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 청구 초안·반복 설정·기본값 저장본 |
| 관계·수량·필수/선택 | 청구→고객 1·프로젝트 1, kind1; single repeat 없음, 나머지 설정 1 |
| 소유권·접근 | Owner/같은 공간·고객-프로젝트 일치 |
| 저장·상태·삭제/보존 | M→S Drafted1건; 생성 뒤 편집 취소는 문서 삭제 아님. 신규 기본값은 최초 결합, 회사·기본 연락처·브랜드는 실제 생성 시점에 독립 보존하고 공간별 번호와 결과를 함께 확정한다. |
| 참조·독립 복사·시점값 | 당시 기본값 sourceId/revision·브랜드/당사자 고정 |
| 독립/함께 확정 | 문서 초기값 함께 생성; 이후 항목 편집은 별도 |
| 금액·날짜·일관성 | USD, issued≤due/until date-only, 반복 interval/unit 는 설정 |
| 기존 모델 후보·근거 | B07 청구 후보, 고객 subscription 청구와 D13 제품 구독 분리 |

근거: [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-document.ts](<../../FE/user-web/src/features/invoices/model/invoice-document.ts>) · F071 / Q-002·Q-003·Q-004·Q-005·Q-013·Q-015·Q-020·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-inv-003"></a>
### REQ-INV-003 — 운영자: 청구 내용 수정

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 청구 항목·할인/세금·파일·내용 버전 |
| 관계·수량·필수/선택 | 청구 1→항목 0..100·첨부 0..10, header/logo 각 0..1; 서비스출처 0..1 |
| 소유권·접근 | Owner·미입금 Drafted |
| 저장·상태·삭제/보존 | V/B 편집→M/S, 변경 취소는 저장본 복원; 서비스 원본 유지. 전체 저장 판본, 서비스 선택 증명과 파일 참조, 시간 사본을 함께 검사한다. 미청구 안내와 수납 배너는 원본 변경 없음. 원본 ID 전체를 유지/제거로 나누고 누락만으로 제거하지 않는다. |
| 참조·독립 복사·시점값 | 서비스 가격/이름 독립 복사, 청구 자체첨부와 브랜드기본값 구분. 선택 시 원문·단가·단위·수량 1과 출처를 초안에 인계, 문서 저장 시 출처 증표와 수정한 값을 각각 검사. 기존 저장 출처는 문서에서 검증. 기존·신규 행 키로 선택을 구별하고 선택 증표 자체는 청구에 저장하거나 청구 응답으로 반환하지 않는다 |
| 독립/함께 확정 | 문서 내용/계산 금액/revision 함께, 시간 포함 시 INV-004 조건 결합 |
| 금액·날짜·일관성 | 일반수량 4자리/가격 2자리, 할인후세금 half-up, 각계산값상한 99,999,999,999minor |
| 기존 모델 후보·근거 | B07/D16 후보, 금액값과 문서 표현을 generic 문자열만으로 처리 불가 |

근거: [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [create-invoice-store.ts](<../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [금액/항목 검증](../../FE/user-web/src/features/invoices/model/invoice-content.ts) · F073, F074 / Q-001·Q-002·Q-003·Q-004·Q-005·Q-010·Q-013·Q-014·Q-020·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-inv-004"></a>
### REQ-INV-004 — 운영자: 시간 기반 청구

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 청구 항목의 시간 snapshot·출처 |
| 관계·수량·필수/선택 | 청구 1→시간 항목 0..N→시간 1..N; 원본 시간→청구 0..N, 같은 문서 안에서는 시간 ID 당 1회 |
| 소유권·접근 | Owner·편집 가능한 청구, 원본 billable·요율 입력·billingStatus 확인 |
| 저장·상태·삭제/보존 | 목 선택 V와 attempts/issued M, live는 [기한부 준비](COMMON/DB-SCHEMA/INVOICE.md#invoice-prep)와 문서 저장 M→S 분리; 저장/제외 모두 원본 시간 불변, 다른 초안의 편입을 차단하지 않는다. 06 결과만 확인할 때는 준비 행을 새로 만들지 않는다. 전달·예약 점유는 별도다. |
| 참조·독립 복사·시점값 | 원시 초/요율/amountMinor/날짜/작업명 snapshot+출처 ID; 같은 문서 중복/변조 거절 |
| 독립/함께 확정 | 문서 내용/합계/revision 만 함께 확정, 원본 시간 상태와 독립 |
| 금액·날짜·일관성 | 요율 0 허용/공란 제외, 동일 요율 그룹·수량 3자리 표시·금액은 원본 합계 |
| 기존 모델 후보·근거 | B07 N:M snapshot 후보; S3-R01/Q-013 정정, 다른 문서 중복 차단을 새 제약으로 확정하지 않음 |

근거: [invoice-time-editor.tsx](<../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [시간 수량/금액](../../FE/user-web/src/features/invoices/model/invoice-time.ts); [invoice-time-adapter](../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts) · F072 / Q-002·Q-003·Q-004·Q-005·Q-009·Q-013·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

별도 API 검토 보완: 같은 시간의 문서 간 초안 편입은 허용되지만, 발송/예약 시 다른 청구서의 취소되지 않은 delivery snapshot에 포함된 시간과 중복되면 거절한다. 원본 시간/billingStatus는 변경하지 않으며 예약 취소는 해당 delivery만 제외한다(S4-V05 정정). [근거](../../FE/user-web/src/features/invoices/data/invoice-delivery-adapter.ts).

<a id="data-req-inv-005"></a>
### REQ-INV-005 — 운영자: 기본값·표현 설정

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 신규 청구 기본값·공간 공통 표시 설정과 제출 결합·적용 결과 확인. [D14 상세](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md) |
| 관계·수량·필수/선택 | 준비된 공간당 기본값 1·표시 1, 원본별 제출 0..N(파기 후 대상 분리). 신규 청구 0..N에 기본값 복사, 청구 0..N에 현재 표현 적용 |
| 소유권·접근 | 설정 N 조회·O 변경, 결과는 같은 M·A와 O 재검사. 문서 소비는 N+J, 신규 생성 N+O+J |
| 저장·상태·삭제/보존 | 공간 공급 T에서 id·R0 발급, 기존 공간은 이행. 제출 T1에서 BOUND 결합, T2에서 종류별 편집값 전체와 R+1·APPLIED 공동 확정. 미적용 마감 CLOSED, 결과 최소화 RETIRED. 보존 기한 Q-005 |
| 참조·독립 복사·시점값 | 03 T1에 원본 id·R과 정규값을 고정하고 T2에 D로 복사한다. 회사·브랜드는 T2, 표시값은 02의 읽기 시점이다 |
| 독립/함께 확정 | 서로 다른 설정 행·판본에 조건부 갱신한다. 제출 키는 두 저장이 공유하며 문서 키와 분리한다. GET으로 생성하지 않는다 |
| 금액·날짜·일관성 | 공란 비율·기한은 원본 null, 기한 해석만 30일, 0 보존. bp 정수와 문서 계산액·표시 정밀도 분리. 표시가 징수·파일 인가를 부여하지 않음 |
| 기존 모델 후보·근거 | B07/D14의 기본값·표시 설정 후보. 문서마다 공통 표시 설정을 복제하거나 기존 청구를 재계산하지 않는다. |

근거: [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>); [invoice-values](../../FE/user-web/src/features/invoices/model/invoice-values.ts); [invoice-workspace](../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx) · F070, F080, F081 / Q-002·Q-003·Q-004·Q-005·Q-013·Q-014·Q-020 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-inv-006"></a>
### REQ-INV-006 — 운영자: 발송 전 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 저장 청구 미리보기 projection과 브라우저 복귀 문맥; 독립 업무 객체 없음 |
| 관계·수량·필수/선택 | 청구1의 내용/시간 snapshot·입금0..N·파일0..N + 공간 표시 설정1을 읽음 |
| 소유권·접근 | 문서 읽기 권한과 파일별 소유 업무 권한; 공개 고객 포털 세션 아님 |
| 저장·상태·삭제/보존 | projection/V; 미리보기 열기/닫기·복귀로 서버 쓰기/삭제 없음. 표시 원본은 02 내부 읽기, 카드 상태만 13 직접 조회한다. |
| 참조·독립 복사·시점값 | 같은 문서 ID와 저장 snapshot, 현재 표시 설정을 조합. 기본값 저장/복사는 INV-005/002 |
| 독립/함께 확정 | 읽기만; 추가 transaction/업무 이력 없음 |
| 금액·날짜·일관성 | 편집 상세와 미리보기의 소계/할인/세금/잔액·시간 원시값 일치 |
| 기존 모델 후보·근거 | B05/D09의 기존 문서 조회와 표시 설정/파일 port 재사용. 미리보기 전용 테이블 없음 |

근거: [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [기본값 검증](../../FE/user-web/src/features/invoices/model/invoice-values.ts); [create-invoice-store](../../FE/user-web/src/features/invoices/data/create-invoice-store.ts) · F076 / Q-002·Q-003·Q-005·Q-013·Q-014·Q-020·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

보완 근거: [고객형 미리보기](../../FE/user-web/src/features/invoices/components/invoice-customer-preview.tsx) · [저장본 PDF 표시/시간표/내부 링크 패널](../../FE/user-web/src/features/invoices/components/invoice-preview-panels.tsx). PDF 표시는 실제 PDF 파일 발급 API가 아니며 공유 주소도 인증된 내부 주소다.

<a id="data-req-inv-007"></a>
### REQ-INV-007 — 운영자: 청구 전달·예약

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-007) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 청구 전달/예약 이력·선택수신자·첨부 |
| 관계·수량·필수/선택 | 청구 1→전달 0..N, 전달→수신자 1..N·저장첨부 0..N |
| 소유권·접근 | Owner, 수신자같은고객/공간, Scheduled 취소선행·수납후재발송거절 |
| 저장·상태·삭제/보존 | 목 Sent/Scheduled와 내부 접수·처리 중·불명·확정 구분. 구독형 카드 설정은 [내부 조회](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md#card-port)한다. 아직 실행하지 않은 해당 WAITING만 취소하고 당시본은 보존한다 |
| 참조·독립 복사·시점값 | 당시 승인 주소·문서 R·금액·제목·본문과 전체 파일 독립 참조, 실제 선택 순서 분리. 현재 표현은 사용이 승인될 때만 관찰·동결 |
| 독립/함께 확정 | 전달마다 시간 관계·파일·문서·결과 공동 확정, 시도 0..N과 대사는 별도. 접수 R+1, 종결/최초 취소 R+2, 중간 처리 판본은 전달별 독립이다. 같은 문서의 재전달을 허용하고 타 문서는 FAILED도 충돌한다. [D09](COMMON/DB-SCHEMA/INVOICE.md#invoice-effects) |
| 금액·날짜·일관성 | 발송합계>0, 예약발행일 UTC 오늘이후, 사건 instant 와날짜분리 |
| 기존 모델 후보·근거 | B07 과거 전달 구조와 구분. 5-19 내구성 있는 제출·결과 복구, 실제 공급자 조건은 별도 확인 |

근거: [invoice-delivery.ts](<../../FE/user-web/src/features/invoices/model/invoice-delivery.ts>) · F075 / Q-002·Q-003·Q-004·Q-005·Q-009·Q-013·Q-014·Q-015·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

별도 API 검토 보완: 같은 시간의 문서 간 초안 편입은 허용되지만, 발송/예약 시 다른 청구서의 취소되지 않은 delivery snapshot에 포함된 시간과 중복되면 거절한다. 원본 시간/billingStatus는 변경하지 않으며 예약 취소는 해당 delivery만 제외한다(S4-V05 정정). [근거](../../FE/user-web/src/features/invoices/data/invoice-delivery-adapter.ts).

<a id="data-req-inv-008"></a>
### REQ-INV-008 — 운영자: 수납과 잔액 기록

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-008) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 청구 입금·누적수납/잔액·장부투영 |
| 관계·수량·필수/선택 | 청구 1→receipt0..N, receipt→청구 1·고객 1·프로젝트 1·행위자 1; 장부투영 receipt 당 1 |
| 소유권·접근 | Owner·잔액있는일반 청구, subscription 수동입금거절 |
| 저장·상태·삭제/보존 | M→S, 입금취소/삭제 UI 없음; 닫기/조회실패로 입금삭제안함 구독형 거절 창의 카드 표시에는 13을 읽고, 성공한 일반 수납만 입금별 장부 수입으로 한 번 투영한다. |
| 참조·독립 복사·시점값 | receipt 금액·통화·입금일·기록시각/메모 고정; 알림은의도 |
| 독립/함께 확정 | [입금 한 건](COMMON/DB-SCHEMA/INVOICE.md#invoice-payment-facts)·paidMinor·상태·판본·제출 결과 공동 확정, 판본 순 입금 누계를 대조하고 차액은 파생한다. 수동 수입을 중복 생성하지 않는다 |
| 금액·날짜·일관성 | 0<금액≤잔액, 입금일≤UTC 오늘, 기록시각 instant; 양수 총액을 모두 받은 경우만 Paid |
| 기존 모델 후보·근거 | B07 입금원장후보, D12 조회투영연결; 실제 PG 결과아님 |

근거: [invoice-receipt.ts](<../../FE/user-web/src/features/invoices/model/invoice-receipt.ts>) · [invoice-receipt-adapter.ts](<../../FE/user-web/src/features/invoices/data/invoice-receipt-adapter.ts>) · [invoice-document.ts](<../../FE/user-web/src/features/invoices/model/invoice-document.ts>) · F077 / Q-002·Q-003·Q-004·Q-005·Q-013·Q-014·Q-018·Q-022·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-inv-009"></a>
### REQ-INV-009 — 운영자: 온라인 수납 준비

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-009) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | [5-20 연결 원본](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md) C와 시도 T, 외부 작업 X·증거 E, 명령 K |
| 관계·수량·필수/선택 | W별 관리 C 0..1·확인 연결 0..1, 시도 0..N 중 미종결 최대 하나. 카드 활성은 확인된 C의 필수 값. 시도별 X 1..N, X별 E 0..N |
| 소유권·접근 | PaymentConnection. N 최소 표시, N+O 관리, 원 M/A·세대 진행, 원 M/A·현재 O 결과 확인. 초대 소속 차단 |
| 저장·상태·삭제/보존 | 현재 목은 화면 초안과 메모리 연결. 설계는 영속 세대와 기존 연결을 보존하고 미해결 시도 교체를 막는다. 연결 격리는 판본·카드 선택을 보존하고 사용 판단만 막는다. Off여도 연결은 유지한다 |
| 참조·독립 복사·시점값 | 확인 주체 비교값·당시 결과와 검증된 사건별 귀속·내용 증거를 보존한다. 동일 사건의 검증된 상충도 별개로 남긴다. 목 계정·가상 코드·PG token·고객 카드 원문 보관 없음 |
| 독립/함께 확정 | 시작·진행은 시도/후속 작업과, 완료는 검증된 최초 연결(승인된 동일 주체 재확인에 한해 기존 ID·최신 카드값 유지)·시도 종결과, 카드는 판본·목표값과 각 명령 결과·필수 이력을 함께 확정한다. 외부 호출은 분리한다 |
| 금액·날짜·일관성 | UTC 확인·재요청·실행·처리권·결과 확인 기한 분리. 실거래 금액 없음. 구독형 전달·입금 검사는 같은 transaction에서 연결 현재값 사용 |
| 기존 모델 후보·근거 | B07 후보를 구체화했다. UserOAuthAccount·제품 구독·입금과 분리한다. 실제 외부 경로는 Q-027 조건부 |

근거: [payment-types.ts](<../../FE/user-web/src/features/invoices/model/payment-types.ts>) · [create-invoice-payment-store.ts](<../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts>) · F078, F079 / Q-003·Q-004·Q-005·Q-014·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)


## 폼

저장/조회 연결 근거: [create-form-store.ts](../../FE/user-web/src/features/forms/data/create-form-store.ts).

<a id="data-req-frm-001"></a>
### REQ-FRM-001 — 운영자: 정보 수집 양식 생성

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 작업공간 폼·초안·표시 설정·선택 템플릿 |
| 관계·수량·필수/선택 | 공간 1→폼 0..N, 폼→템플릿 0..1; 생성 시 프로젝트 필수 관계 없음 |
| 소유권·접근 | Owner 생성/같은 공간 |
| 저장·상태·삭제/보존 | M→S, 생성 후 편집 취소는 폼 삭제 아님. 목록은 같은 가시 집합에서 검색 전 존재와 검색 후 전체 건수·페이지를 투영한다. 제목 검색은 방문 상태이며 저장하지 않는다 |
| 참조·독립 복사·시점값 | 내용 있는 템플릿의 질문/선택지를 새 폼의 질문·선택지 ID로 독립 복사 |
| 독립/함께 확정 | 폼과 초기 내용/설정 및 마지막 게시 순번 0을 함께 생성. 서버 카탈로그 판본과 최초 생성 결과를 결합한다 |
| 금액·날짜·일관성 | 생성 instant, 내용/설정 revision 별도 |
| 기존 모델 후보·근거 | B07 폼 후보; 프로젝트 연결은 공유/응답의 선택 문맥이지 폼 원본 소유 아님 |

근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · F049, F050, F051, F052, F057 / Q-003·Q-004·Q-005·Q-016·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-frm-002"></a>
### REQ-FRM-002 — 운영자: 질문 편집

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 폼 질문·선택지·다운로드 첨부 |
| 관계·수량·필수/선택 | 폼 1→질문 0..100, 선택형 질문→선택지 1..50, download→파일 1; 질문 ID 는 폼 소속 |
| 소유권·접근 | 해당 공간 N의 내부 읽기, O 편집. 제공 파일 이름과 쓰기용 참조를 구별 |
| 저장·상태·삭제/보존 | V/B 편집→M/S 저장 초안, 질문 삭제/재정렬은 내용 저장 때 확정 |
| 참조·독립 복사·시점값 | 원본 초안 변경과 게시본/기존 응답 snapshot 독립 |
| 독립/함께 확정 | 전체 내용+순서/선택지/첨부 함께 저장, settings 는 별도. 표시 전용을 뺀 질문 수, 전체 유지/삭제 ID와 신규 대응, CURRENT 참조 및 K 포함 |
| 금액·날짜·일관성 | 질문 타입 13종·필수 규칙, 표시 전용 요소는 답변 없음; 파일 2MB |
| 기존 모델 후보·근거 | B07 종속 질문 후보, 질문마다 별도 물리 테이블 요구 아님 |

근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [질문 타입/한도](../../FE/user-web/src/features/forms/model/form-editing.ts) · F058, F062 / Q-003·Q-004·Q-005·Q-016·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-frm-003"></a>
### REQ-FRM-003 — 운영자: 폼 표현·제출 설정

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 폼 표시/제출 설정 |
| 관계·수량·필수/선택 | 폼 1→설정 1, 로고/배경각 0..1 |
| 소유권·접근 | Owner |
| 저장·상태·삭제/보존 | M/B→S, 취소는 저장 설정 유지; 내용/게시/응답 변경 없음 |
| 참조·독립 복사·시점값 | 설정 저장본과 공개 게시 시점 snapshot 구분 |
| 독립/함께 확정 | 설정 revision 단위 저장, 내용 저장과 독립. 설정 이미지 참조와 K 동시 확정 |
| 금액·날짜·일관성 | 이미지 2MB·HEX/정렬·captcha boolean; 실제 봇 판정 데이터 아님 |
| 기존 모델 후보·근거 | B07/D16 설정·파일 의미, OS/외부 captcha 자격 저장 없음 |

근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [설정/이미지 검증](../../FE/user-web/src/features/forms/model/form-settings.ts) · 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-003·Q-004·Q-005·Q-016·Q-020·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-frm-004"></a>
### REQ-FRM-004 — 운영자: 작성본 게시

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 폼 게시 snapshot·게시 버전 |
| 관계·수량·필수/선택 | 폼→현재 게시본 0..1, 게시본은 내용/설정 저장버전 각각 1에 근거 |
| 소유권·접근 | N 내부 미리보기, Owner 게시, 공개는 게시된 투영만 |
| 저장·상태·삭제/보존 | 목은 최신 게시본·응답 snapshot을 유지한다. live는 최신과 응답·공유·보존 의무 등이 남은 과거 P와 파일을 보호한다. 무기한 전체 이력 열람은 제공하지 않는다 |
| 참조·독립 복사·시점값 | 저장 content/settings 고정 복사, 미저장 편집 제외 |
| 독립/함께 확정 | 게시 snapshot/버전 함께 확정; 후속 조회 별개, 동일 출처 판본 쌍 재게시 중복 증가 없음. F의 마지막 게시 순번·P·독립 파일 참조 및 K 공동 확정 |
| 금액·날짜·일관성 | publishedAt instant, 두 source revision 과 게시 version 의미 구분 |
| 기존 모델 후보·근거 | B07 게시 의미 후보; generic 현재값 참조만으로 불충분 |

근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>); [use-form-publication](../../FE/user-web/src/features/forms/hooks/use-form-publication.ts) · 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-003·Q-004·Q-005·Q-016·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-frm-005"></a>
### REQ-FRM-005 — 운영자: 고객에게 폼 공유

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 명시적 메일 공유 이력·공개 링크 |
| 관계·수량·필수/선택 | 공유→폼 1·게시버전 1·고객 1·담당자 1·프로젝트 0..1; 폼→공유 0..N. 공유마다 처리권 발급 L과 증거 E 각 0..N, L 하나에 신규 E 0..N |
| 소유권·접근 | 링크·임베드 복사 N, 메일 O/같은 고객의 담당자·선택 프로젝트 J; 외부 링크는 인증 권한 아님 |
| 저장·상태·삭제/보존 | M→S mock-sent 공유, 링크/임베드 복사는 저장 이력 없음 |
| 참조·독립 복사·시점값 | 확인한 주소·이름과 메시지, 접수 당시 P, 고정 발신 규격을 보존한다. 링크를 열면 최신 P를 읽는다. 공유 ID는 응답자 신원 증명이 아니다 |
| 독립/함께 확정 | 공유 한 건 독립 확정; 고객 변경 시 입력 종속값 초기화는 V. live는 H·K·접수 이력 공동 확정 후 T 밖 발송, 처리권 발급 L과 H/E의 대사 |
| 금액·날짜·일관성 | createdAt instant·메시지 원문, 목은 실제 전달시각 생성 안 함. live 발송시각은 공급자 확증 때만 |
| 기존 모델 후보·근거 | B07 공유 의미 후보, 링크복사 이벤트별 원장 불필요 |

근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../FE/user-web/src/features/forms/model/form-sharing.ts>) · F063 / Q-003·Q-004·Q-005·Q-016·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-frm-006"></a>
### REQ-FRM-006 — 운영자: 제출 내용 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 응답·게시 당시 질문/답변·선택 고객 연결 |
| 관계·수량·필수/선택 | 응답→폼 1·snapshot1·공유 0..1, client/project 각 0..1은 공유에서만 |
| 소유권·접근 | N+현재 폼·응답 범위, 귀속된 고객·프로젝트 J 확인. 01 요약·09 상세·답변 첨부 인가 분리 |
| 저장·상태·삭제/보존 | M→S 응답, 인쇄용 보기 V; 일반 이름/이메일로 고객 자동 생성/매칭 없음. 09 목록의 hasAny는 해당 출처 안의 삭제·접근 제외 후 검색 전 존재다. 검색 후 total이나 명시적 고객 연결이 없는 타 범위 건수로 대체하지 않는다 |
| 참조·독립 복사·시점값 | 응답 당시 질문/설정·답변 원문 고정, 현재 폼 변경 소급 안 함 |
| 독립/함께 확정 | 조회만, 파일 읽기는 응답 범위 확인 |
| 금액·날짜·일관성 | 응답 createdAt instant·질문 날짜답변 date-only |
| 기존 모델 후보·근거 | B07 응답후보, 고객회사/담당자 객체와 독립 |

근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · F057, F059, F061 / Q-003·Q-004·Q-005·Q-016·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-frm-007"></a>
### REQ-FRM-007 — 외부 응답자: 폼 제출

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-007) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 제출 응답·접수 결과·답변/파일 |
| 관계·수량·필수/선택 | 응답 1→읽은 게시버전 1·답변집합 1, 공유 0..1; 원 의도당 변경 세대 1..N, 결과 0..1 |
| 소유권·접근 | 로그인과 독립적인 공개 제출자, 게시 대상/질문/선택지 소속과 [제출 문맥](COMMON/API-SPEC/ASSET_API.md#submission) 검증. 접수 확인권으로 응답 파일을 읽지 못함 |
| 저장·상태·삭제/보존 | V/B 입력→M/S 응답과 접수. 제출 전 이탈 시 응답은 없고 독립 수신한 미연결 파일은 남을 수 있음 |
| 참조·독립 복사·시점값 | 불변 게시본 한 건 참조와 답변 원문·제출 파일 참조 보존. 이름/이메일은 연락 정보이며 검증 신원 아님 |
| 독립/함께 확정 | 원 접수 확인 우선. 신규만 현 게시·공유·필요한 실제 검증 확인 후 응답+ANSWER+세대 소모+접수 결과 공동 확정. 파일 수신·외부 검증은 별도 |
| 금액·날짜·일관성 | 응답 시각 instant·실제날짜/숫자/선택 검증, 입력 파일 2MB |
| 기존 모델 후보·근거 | B07/D16 후보; AuthUser/CRM 고객 자동 추가 근거 없음 |

근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [타입별 제출 검증](../../FE/user-web/src/features/forms/model/form-response.ts) · F060 / Q-005·Q-016·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-frm-008"></a>
### REQ-FRM-008 — 운영자: 응답 삭제

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-008) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | FormCommand 삭제 분기의 대상 결합, FormResponse 한 건 숨김과 접수 식별 보존 |
| 관계·수량·필수/선택 | 폼 1의 응답 1만 제거, 접수의도→기존 결과 식별 유지 |
| 소유권·접근 | 현재 Owner/같은 공간·폼·고객 및 필요 프로젝트 범위. 결과 확인은 원 소속과 Actor |
| 저장·상태·삭제/보존 | M→S 업무 삭제 의미; 다른 응답/고객/공유 유지, 물리 파일/보존 기간 미정 |
| 참조·독립 복사·시점값 | 삭제한 응답을 원제출 재시도로 재생성하지 않음 |
| 독립/함께 확정 | T1에 내부 K와 F/R을 결합하고 T2에 해당 R의 가시성 종료와 ANSWER 보존·삭제 행위자/결과 공동 확정. 원 의도의 최소 접수 보존과 공개 열람 금지를 구분한다 |
| 금액·날짜·일관성 | 삭제 확인은 업무 상태; 별도 보존 기간 숫자 없음 |
| 기존 모델 후보·근거 | B07 보존 보완, receipt 까지 cascade 삭제 불가 |

근거: [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 / Q-003·Q-004·Q-005·Q-016·Q-027 — [처리 기준](OPEN_QUESTIONS.md)


## 예약

저장/조회 연결 근거: [create-scheduling-store.ts](../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts).

<a id="data-req-sch-001"></a>
### REQ-SCH-001 — 운영자: 캘린더 연결 준비

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | [D11](COMMON/DB-SCHEMA/SCHEDULING.md#calendar-source)의 시도 T·연결 C·개별 I·승인 근거 E·명령 K |
| 관계·수량·필수/선택 | 공간→연결 0..N, 같은 최초 소속·공급자 범위·검증 주체 재사용. C→I 1..N, 선택 1. 소속별 진행 T 0..1, C별 현재 승인 T 1과 과거 완료 T 0..N |
| 소유권·접근 | N은 존재만. O는 공간 위임 범위의 표시·설정, 본인 시도·명령만 확인. 외부 ID 제외 |
| 저장·상태·삭제/보존 | 현재 M mock-connected. S는 연결 순번과 재확인·선택 판을 분리. 시도 취소로 기존 연결·유형을 제거하지 않음 |
| 참조·독립 복사·시점값 | 가상 표본·로그인 계정과 별도. 검증한 주체 비교값과 항목별 내부 키 사용. grantAttemptId는 현 승인, E의 사건과 일회 승인 비교값은 별개. itemCount로 보존된 I 수 검산 |
| 독립/함께 확정 | 완료 T와 C/I·명령 결과·필수 이력 공동 확정. 같은 선택은 K만 전진. 같은 M/C의 적용 순번은 결과 파기 후에도 유지. 외부 확인은 transaction 밖 |
| 금액·날짜·일관성 | 토큰/외부 일정 시각을 목 완료로 만들지 않음 |
| 기존 모델 후보·근거 | B07 연동 의미 후보, B01 로그인 OAuth 연결과 별도 목적 |

근거: [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · F042, F047 / Q-003·Q-004·Q-005·Q-017·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-sch-002"></a>
### REQ-SCH-002 — 운영자: 예약 유형 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 예약 유형·이벤트 초안 |
| 관계·수량·필수/선택 | 유형→공간 1·생성 소속/사람 각 1·대상 연결/달력 각 1. 연결→유형 0..N. 명령은 입력 교체 세대별, 편집 문맥별 성공 0..1 |
| 소유권·접근 | 공간 소유. 작성자와 현재 변경자 분리. N 카드·제안용 최소 목록, O 상세·변경, 원 소속 O만 본인 명령 확인 |
| 저장·상태·삭제/보존 | V→M/S 유형, 생성/편집 취소 저장본 유지 |
| 참조·독립 복사·시점값 | 신규 초안만 최초 연결 순번의 현재 선택 복사. 이후 연결 참조와 유형 고유 설정 분리; 공개 회사명은 05에서 확인한 생성 당시 공간 이름 저장본, slug 는 표시 주소이고 유형 ID 가 식별 |
| 독립/함께 확정 | [EventType·EventTypeCalendar·EventTypeCommand](COMMON/DB-SCHEMA/SCHEDULING.md#event-schema), 현행 로고·필수 이력 공동 확정. 전체 명시 저장은 동일값도 판 증가. 목표 달력은 하나다. all은 별도 가용 확인 관계 0개, 개별은 같은 연결의 순서 있는 1개 이상이며 목표를 자동으로 더하지 않는다. |
| 금액·날짜·일관성 | 길이 1~1440분, slug 중복 금지 현재 없음; createdAt instant |
| 기존 모델 후보·근거 | B07 유형 후보, 예약 확정 Booking 객체는 현재 요구 없음 |

근거: [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [유형/가용 시간 검증](../../FE/user-web/src/features/scheduling/model/event-draft.ts) · F043, F045, F046, F111 / Q-003·Q-004·Q-005·Q-015·Q-017·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-sch-003"></a>
### REQ-SCH-003 — 운영자: 예약 가능 시간 정하기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 요일별 가용/제외 구간·고급 설정 |
| 관계·수량·필수/선택 | 유형 1→7개 고유 요일→가용/제외 0..N, 해당 연결의 포함 캘린더 1..N/전체(빈 배열 불가), 리마인더 0..5 |
| 소유권·접근 | Owner·연결 계정 소속 캘린더 |
| 저장·상태·삭제/보존 | V→M/S 유형 설정, 슬롯은 계산 결과 |
| 참조·독립 복사·시점값 | 목록 관찰 판과 유형 판은 독립. all은 같은 연결에서 현재 사용 가능한 가용 확인 집합을 가리키며 개별은 순서와 ID를 저장한다. 저장 설정과 실제 busy·발송 분리 |
| 독립/함께 확정 | SCH-002 유형 저장에 결합, 구간 일부만 확정하지 않음 |
| 금액·날짜·일관성 | 같은 행의 IANA와 wall-time, 종료 24:00, 비활성 원문 보존. [DST 수기 사례](COMMON/API-SPEC/SCHEDULING_API.md#booking-calculation)와 실제 검증을 분리한다 |
| 기존 모델 후보·근거 | B07 종속 설정, 요일/시간 슬롯별 거래 테이블 불필요 |

근거: [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [유형/가용 시간 검증](../../FE/user-web/src/features/scheduling/model/event-draft.ts) · [고급 시간/알림 검증](../../FE/user-web/src/features/scheduling/model/event-settings.ts) · F044, F047 / Q-002·Q-003·Q-004·Q-005·Q-015·Q-017·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-sch-004"></a>
### REQ-SCH-004 — 운영자: 공개 예약 화면 안내

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 예약 유형 브랜딩·공유 주소 |
| 관계·수량·필수/선택 | 유형 1→브랜딩 1·로고 0..1; 주소는 공간/유형 ID 와 slug |
| 소유권·접근 | O 브랜딩·내부 편집 로고, N 카드·복사, P 공개 중인 현재 유형의 적용 색·로고 |
| 저장·상태·삭제/보존 | M/B→S, 복사/닫기는 유형 변경 없음 |
| 참조·독립 복사·시점값 | EVENT.LOGO의 CURRENT 참조와 유형 테마. 회사 문서 브랜드 및 생성 당시 이름과 독립, 교체된 참조는 보존과 제공을 구별 |
| 독립/함께 확정 | 유형 저장으로 확정, 링크 복사는 독립 로컬 결과 |
| 금액·날짜·일관성 | 예약 로고 5MB, 색상/테마; 금액 없음 |
| 기존 모델 후보·근거 | B07/D16 설정 의미+B08 링크, 공유 이력 자동 생성 없음 |

근거: [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · F046, F112 / Q-003·Q-004·Q-005·Q-017·Q-020·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-sch-005"></a>
### REQ-SCH-005 — 외부 응답자: 가능한 시간 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 공개 유형 투영·계산 슬롯·선택 |
| 관계·수량·필수/선택 | 공간/유형 ID→유형 0..1, 가용일→슬롯 0..N, 선택 0..1; 예약확정 0건 |
| 소유권·접근 | 익명·로그인 모두 같은 P 공개 필드만, 내부 캘린더·계정·숨김 설정 제외 |
| 저장·상태·삭제/보존 | 유형 저장본 읽기, 월/날짜/시간대는 URL, 선택은 현재 UTC 시작 instant. 문맥·판·가용 결과가 달라지면 다시 확인 |
| 참조·독립 복사·시점값 | slug 불일치 replace 정리. 표시 시간대 변경 시 월·날짜는 유지하고 해당 지역 시작일로 후보를 다시 분류한다. 이전 슬롯 선택은 넘기지 않는다. 공개 표시 여부는 유형의 bonsai 값에서 showOneHand로 투영하며 공개 로고와 독립이다 |
| 독립/함께 확정 | 조회/선택만, 예약·고객·메일·외부 일정 생성 없음 |
| 금액·날짜·일관성 | Z의 현지 요일·벽시계→가능한 instant 0/1/2개→경과 분·제외·버퍼→방문자 지역 시작일. 슬롯 거래 저장 없음 |
| 기존 모델 후보·근거 | B08 계산 투영+B07 유형; Booking/참석자/확정 초대 모델 신설 안 함 |

근거: [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [공개 주소 정규화](../../FE/user-web/src/features/scheduling/hooks/use-public-booking.ts) · F048 / Q-002·Q-017·Q-020·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)


## 장부

저장/조회 연결 근거: [create-bookkeeping-store.ts](../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts).

<a id="data-req-led-001"></a>
### REQ-LED-001 — 운영자: 수입·지출 파악

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 장부 집계·개인 비용 포함 설정 |
| 관계·수량·필수/선택 | 공간 1→비용/수동수입 0..N, 청구 receipt0..N 투영; includePersonal 은 공간 값 |
| 소유권·접근 | 초대 소속 차단, 일반 소속은 재무 공개 승인이 확인된 범위에서만 행·존재·합계 조회. 공간당 표시 설정 0..1, Owner만 저장·개인 비용 접근 후보 |
| 저장·상태·삭제/보존 | 원본 M→S, 조회필터 V, 저장 표시선호 M→S; 원장 변경과 별개 |
| 참조·독립 복사·시점값 | 원본 참조/receipt 투영; 과거 요약 표본 분리 |
| 독립/함께 확정 | 동일 관찰의 집계와 현재 접근 재검사. 표시 설정·판 증가·결과·필수 이력 공동 확정. W의 최초 무이력만 true·0이다. 기존 성공 근거가 있으면 현재 행 누락을 미설정으로 복구하지 않는다. |
| 금액·날짜·일관성 | 기간/통화별 합계, 서로 다른 통화 자동 합산 없음 |
| 기존 모델 후보·근거 | B07 원장/설정+B08 집계, 대시보드 숫자 별도 거래 아님 |

근거: [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · F008, F012 / Q-002·Q-003·Q-004·Q-005·Q-014·Q-018·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-led-002"></a>
### REQ-LED-002 — 운영자: 수입 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 수동 수입과 청구 입금의 수입 투영 |
| 관계·수량·필수/선택 | 수동 수입→공간 1·청구/receipt 없음; 투영수입→receipt1·청구 1 |
| 소유권·접근 | Owner 수동 추가/삭제; receipt 삭제로 우회 불가 |
| 저장·상태·삭제/보존 | M→S 수동 수입, receipt 투영은 조회로 생성; 수동 삭제만 |
| 참조·독립 복사·시점값 | 같은 공간의 receipt ID마다 정확히 한 번 조회, 출처·ID로 구분하고 경계 이전의 조건 전체를 합산. 장부 윤곽 invoiceReceipt와 현재 FE invoice는 같은 입금 출처다, 청구 입금을 수동수입으로 다시 복사 안 함 |
| 독립/함께 확정 | 수동 수입 1건 생성 또는 논리 삭제와 해당 명령 성공·필수 이력 공동 확정. 청구 입금은 INV-008 단위 |
| 금액·날짜·일관성 | 양수 minor·USD/EUR/GBP·1900~2100date-only, tax pre/after 는분류 |
| 기존 모델 후보·근거 | B07 · [5-25 수입·표시·명령](COMMON/DB-SCHEMA/LEDGER.md). receipt별 조회 병합, 중복 저장 없음 |

근거: [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · F008, F015, F041 / Q-002·Q-003·Q-004·Q-005·Q-014·Q-018·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-led-003"></a>
### REQ-LED-003 — 운영자: 비용 기록

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 비용·분류·프로젝트/고객·반복 설정·영수증 |
| 관계·수량·필수/선택 | 비용→공간 1·분류 0..1·프로젝트 0..1·연결한 프로젝트마다 고정 고객 1(파생)·활성 첨부 0..1 |
| 소유권·접근 | Owner·미청구/미상환, 관련 객체 같은 공간. 공간 소유, 원 작성 소속·Actor와 변경자 구별. 이전·새 프로젝트 접근 모두 확인 |
| 저장·상태·삭제/보존 | M/B→S, 개별 personal 저장은 연결 해제/billable=false; 원본/표본 영수증 구분. 반복 해제 시 간격·단위 NULL, 현재 증빙 0..1, 구 참조는 보존 |
| 참조·독립 복사·시점값 | 프로젝트 고객 참조·비용 당시 금액, 영수증 파일 연결. 보유 표시 하나로 읽기 가능한 바이트를 합성하지 않는다. 편집 후보에는 연결 고객 표시명만 조합한다 |
| 독립/함께 확정 | 비용 내용/종속 연결/영수증 함께 저장, 취소 초안 폐기. 05/06의 최초 결과·대상 판과 이력까지 같은 확정 단위 |
| 금액·날짜·일관성 | 양수 minor/통화/date-only, 반복 interval/unit 저장만; 실제 회차 생성 없음 |
| 기존 모델 후보·근거 | B07 [Expense](COMMON/DB-SCHEMA/EXPENSE.md#expense)와 AssetLink. Q-018 경로별 차이를 유지 |

근거: [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [expense-commands.ts](<../../FE/user-web/src/features/bookkeeping/data/expense-commands.ts>) · [expense-values.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>) · F008, F010, F011 / Q-002·Q-003·Q-004·Q-005·Q-015·Q-018·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-led-004"></a>
### REQ-LED-004 — 운영자: 비용 분류

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 공간 비용 분류 |
| 관계·수량·필수/선택 | 공간 1→분류 0..N, 분류 1→비용 0..N |
| 소유권·접근 | N 분류 전체 조회, Owner 생성. 개인 거래 노출과 구분 |
| 저장·상태·삭제/보존 | M→S, 취소 미생성; 기존/잠금 분류 수정·삭제 UI 없음. 공간별 추가 순서와 ID, 잠금 PERSONAL 최대 한 건, 초기 공급 미결 |
| 참조·독립 복사·시점값 | 비용은 분류 ID 참조, 표시명/그룹/색은 정의 값 |
| 독립/함께 확정 | 분류 한 건 생성, 비용 저장과 별도. 07 원 결과와 생성 사실·이력 공동 확정 |
| 금액·날짜·일관성 | 이름/고정색상·group/locked 의미, 금액 없음 |
| 기존 모델 후보·근거 | B07 [ExpenseCategory](COMMON/DB-SCHEMA/EXPENSE.md#category). 표시 그룹·태그와 독립, 동명 허용 |

근거: [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [분류 검증](../../FE/user-web/src/features/bookkeeping/model/bookkeeping-values.ts) · F008, F009 / Q-003·Q-004·Q-005·Q-018·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-led-005"></a>
### REQ-LED-005 — 운영자: 비용 탐색·일괄 변경

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 비용 선택 집합과 일괄 편집 |
| 관계·수량·필수/선택 | 의도 1→서로 다른 비용 1..N, 각 ID/revision 필요 |
| 소유권·접근 | Owner·모든 대상 같은 공간/편집 가능 |
| 저장·상태·삭제/보존 | V 선택→M/S 일괄; personal 은 billable=false 이나 고객/프로젝트 유지(Q-018). 현재 페이지의 ID와 기대 판을 고정하고 두 최종값 대입 |
| 참조·독립 복사·시점값 | 원본 비용 참조, 금액/반복/첨부 복제 없음. 필터용 후보는 고객 ID로 허용된 프로젝트를 좁힌다 |
| 독립/함께 확정 | 전 대상 검증 후 전부 변경 또는 전부 거절. 접수 ID·기대판과 실제 확정 ID·다음 판을 양방향 대조하며 최초 성공은 건수만 반환한다. 원 선택이 없으면 건수로 과거 ID를 추정할 수 없다 |
| 금액·날짜·일관성 | 대상별 revision, 금액/일자는 불변 |
| 기존 모델 후보·근거 | B07 [LedgerCommand 확장과 ExpenseCommandTarget](COMMON/DB-SCHEMA/EXPENSE.md#expense-command), X 복제 없음 |

근거: [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [bulk-expense-commands.ts](<../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts>) · [expense-values.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>) · F013, F017 / Q-002·Q-003·Q-004·Q-005·Q-018·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-led-006"></a>
### REQ-LED-006 — 운영자: 비용 자료 내보내기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 목 메모리 CSV, [5-27 준비본과 당시 행](COMMON/DB-SCHEMA/EXPENSE_IMPORT_EXPORT.md#csv-export-db) |
| 관계·수량·필수/선택 | 현재 조건의 전체 비용 0..N→내보내기 결과 1, 페이지/선택 일부와 다름 |
| 소유권·접근 | Bookkeeping. 재무 승인 후 본인 W/M/A와 원 접근 차수로 당시 필터·옛 연결과 현재 각 비용 모두 확인, 조건 0건의 존재 근거 포함 |
| 저장·상태·삭제/보존 | 목 generating→ready→preview. 운영은 공용 명령과 당시 행을 결합한 뒤 ready 확정, 재생 기한 이후 보류 해제 시 준비본 공동 파기, 파기 후 원 차수 검증 불가로 열람 차단. X 불변 |
| 참조·독립 복사·시점값 | 접수 T의 단일 관찰로 행 고정, 이후 비용 수정과 분리. 메모/첨부 제외 |
| 독립/함께 확정 | 원 키로 최초 결과 확인. 본문은 고정 규격으로 조회, 원본 변경과 독립 |
| 금액·날짜·일관성 | Name/Date/Category/Amount/Currency, 통화/일자 보존·UTF-8 BOM/수식 접두 완화 |
| 기존 모델 후보·근거 | B08 일시 출력 의미, 영구 export 원장/보관 기간 신설 안 함 |

근거: [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [use-expense-export.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-expense-export.ts>) · [expense-export-dialog.tsx](<../../FE/user-web/src/features/bookkeeping/components/expense-export-dialog.tsx>) · F016 / Q-002·Q-003·Q-004·Q-005·Q-018·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-led-007"></a>
### REQ-LED-007 — 운영자: 기존 비용 일괄 반입

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-007) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | CSV 입력·열 위치 매핑·검증 행·반입 결과/출처 |
| 관계·수량·필수/선택 | 반입 1→[원천 대응](COMMON/DB-SCHEMA/EXPENSE_IMPORT_EXPORT.md#csv-import-db) 1..1000→각 IMPORT 비용 한 건. 선택 버전·논리 순번·시작 물리 줄을 보존 |
| 소유권·접근 | Bookkeeping. 본인 반입, 현재 Owner와 전 행 재인가. X 자체는 공간 소유 |
| 저장·상태·삭제/보존 | 브라우저 선택·파싱과 서버 재검증 후 명령 결합. 결과 만료와 비용의 원천 수명 분리 |
| 참조·독립 복사·시점값 | 위치 ID 복수 매핑 가능. 서버에 파일·파일명·매핑 원문 미보관. 비용명은 반입한 내부 개행까지 원본에 유지하고 개명만 단일행으로 받는다. 최초 ID 집합 고정, 이후 현재 표시값만 조회 |
| 독립/함께 확정 | U/L·비용 판 0·명령 성공·필수 이력 전부 공동 확정, 수동 생성과 배타. 이전 요청 지연·응답 소실은 원 키 확인 |
| 금액·날짜·일관성 | 양수 minor/통화 기본 USD·1900~2100일자·2MB/열수·셀 한도, Billable 오류우선 |
| 기존 모델 후보·근거 | B07 반입출처/결과 의미, 과거 제거된 Import 모델을 현재 존재로 보지 않음 |

근거: [expense-csv.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-csv.ts>) · [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>); [read-expense-csv](../../FE/user-web/src/features/bookkeeping/model/read-expense-csv.ts) · F122 / Q-002·Q-003·Q-004·Q-005·Q-018·Q-019·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-led-008"></a>
### REQ-LED-008 — 운영자: 은행 자료 연동 준비

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-008) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 은행 연결 안내/진행 상태; 실제 계좌/거래 없음 |
| 관계·수량·필수/선택 | 목의 사용자·공간 쌍마다 마지막 시도 표시 0..1. 내부 시도는 방문 판본과 의도별로 여럿일 수 있다. 원장 거래와 신규 관계 없음 |
| 소유권·접근 | 비초대 일반 소속과 Owner의 미연결 상태·소개, Owner의 모의 진행. 자기 시도만 참조하며 접근 거절을 상태 없음으로 바꾸지 않는다 |
| 저장·상태·삭제/보존 | 목 메모리. 진행 취소·문맥 무효화와 전체 reset을 구분한다. 원장·수입·비용은 불변이고 실제 은행 자격·거래 저장 없음 |
| 참조·독립 복사·시점값 | 지원 상태 참조, 가상 시도를 실제 은행 계좌로 복사 안 함 |
| 독립/함께 확정 | 외부 확정/거래 저장 없음 |
| 금액·날짜·일관성 | 실제 잔고/정산시각 생성 안 함 |
| 기존 모델 후보·근거 | B08 현재 안내, 실제 은행 데이터 구조는 외부 조건 후속 |

근거: [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · F014 / Q-003·Q-019·Q-027 — [처리 기준](OPEN_QUESTIONS.md) [bank-connection-commands.ts](../../FE/user-web/src/features/bookkeeping/data/bank-connection-commands.ts) · [use-bank-connection.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-bank-connection.ts)


## 설정

저장/조회 연결 근거: [create-company-store.ts](../../FE/user-web/src/features/company-setup/data/create-company-store.ts).

<a id="data-req-set-001"></a>
### REQ-SET-001 — 운영자: 회사 정보 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 자기 회사 세부 정보·주소·로고 |
| 관계·수량·필수/선택 | 공간 1→회사 0..1(완료 후1)·공유 회사 로고 0..1. contactId는 읽기 전용 계정 식별자로 고객 담당자 ID가 아님 |
| 소유권·접근 | Owner 변경, 고객 회사와 별개 |
| 저장·상태·삭제/보존 | V/B→M/S 회사 Save; 사진 선택/제거는 미확정 초안. 주소 하위 저장과 대시보드 부분 표시도 같은 상위 초안이며 실제 확정은 바깥 저장이다 |
| 참조·독립 복사·시점값 | 현재 회사 정보와 기존 문서의 브랜드/당사자 snapshot은 독립 |
| 독립/함께 확정 | 회사 세부+로고+공개 여부/slug를 settingsRevision 확인 후 함께 저장하고 최신 브랜드 필드는 보존. SET-002에서 로고까지 변경한 저장과는 회사 revision 충돌을 검사 |
| 금액·날짜·일관성 | 공란 이름은 Owner 이름으로 저장, 회사 통화 변경은 환전 아님; 로고 최대 2 MiB |
| 기존 모델 후보·근거 | B02/B07 보완, BE 공간명80자와 FE 회사명120자를 같은 필드로 강제하지 않음 |

근거: [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../FE/user-web/src/features/company-settings/model/settings-types.ts>) · [index.tsx](<../../FE/user-web/src/pages/company-settings/index.tsx>) · [use-company-logo.ts](<../../FE/user-web/src/features/company-settings/hooks/use-company-logo.ts>) · F039, F040, F116 / Q-002·Q-003·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-set-002"></a>
### REQ-SET-002 — 운영자: 문서 브랜드 기본값

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 회사 문서 브랜드 기본값·문서 snapshot |
| 관계·수량·필수/선택 | 공간 회사 1→브랜드 기본값 1·회사 공통 로고 0..1. 로고는 SET-001과 같은 값이며 새 문서의 저장본 0..N과 구분 |
| 소유권·접근 | Owner 변경 |
| 저장·상태·삭제/보존 | M→S 기본값, 취소 시 기존값 유지, 과거 문서는 불변 |
| 참조·독립 복사·시점값 | 새 문서는 companyId/defaultsRevision/defaults/logo를 복사. 현재 회사 로고와 과거 문서 snapshot은 독립이며, 현재 snapshot에 회사 settingsRevision까지 저장된다고 가정하지 않음. live의 두 판본 고정과 업무별 선조회는 [회사 원본](COMMON/DB-SCHEMA/COMPANY.md#snapshot) 참조. |
| 독립/함께 확정 | 브랜드만 저장하면 brandingRevision만 검사/증가하고 최신 회사/로고 보존. logoChanged=true면 회사 settingsRevision도 검사해 기본값+회사 로고+두 revision을 함께 확정; 문서 생성은 별도 처리. 실제 로고는 문서의 독립 참조로 고정한다 |
| 금액·날짜·일관성 | 지원 헤더/로고·revision 검증; 금액 변경 없음 |
| 기존 모델 후보·근거 | B07/D14 후보, 모든 문서를 live 참조로 단순화할 수 없음 |

근거: [branding-types.ts](<../../FE/user-web/src/features/document-branding/model/branding-types.ts>) · F074, F116, F119 / Q-003·Q-005·Q-020·Q-021·Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md) · [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>)

<a id="data-req-set-003"></a>
### REQ-SET-003 — 운영자/방문자: 공개 회사 프로필

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 회사 공개 프로필 설정과 투영 |
| 관계·수량·필수/선택 | 회사 1→활성 여부 1·slug 1, slug→전체 공간 중 회사 0..1. 비활성 회사의 slug도 다른 회사가 중복 사용할 수 없음 |
| 소유권·접근 | Owner 설정, 외부는 활성 회사의 이름/국가/로고만 조회 |
| 저장·상태·삭제/보존 | M→S 설정, 비활성/없는 주소는 비공개; 내부 회사 삭제 아님. 공개 조회는 비활성 상태와 없는 주소를 구분한다. 활성일 때만 현재 로고를 재인가한다. 실제 외부 허용은 설정과 별도로 확인한다. 현재 주소의 유일성으로 구 주소의 재사용까지 막을 수 없다. |
| 참조·독립 복사·시점값 | 현재 회사 정보를 투영하며 공개용 회사 복제 없음 |
| 독립/함께 확정 | 회사 세부 저장 시 공개 여부/slug를 함께 검증·확정. 저장소의 모든 다른 공간과 slug 중복 검사; 비활성화는 주소 해제/삭제가 아님 |
| 금액·날짜·일관성 | slug는 소문자/숫자/분리 하이픈 1~60자. 예약 주소는 공간/유형 ID로 식별하며 slug 중복을 허용하므로 SCH-002와 유일성 범위를 통일하지 않음 |
| 기존 모델 후보·근거 | B02/B07 설정+B08 투영; 고객 포털 인증과 다름 |

근거: [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../FE/user-web/src/features/company-settings/model/settings-types.ts>) · F118 / Q-003·Q-005·Q-020·Q-023·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-set-004"></a>
### REQ-SET-004 — 멤버: 개인 정보 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 사용자 표시 프로필·사진 |
| 관계·수량·필수/선택 | 사용자 1→표시 프로필 0..1, 현재 사진 참조 0..1. 목은 조회 시 초기값을 계산하고 [5-7](COMMON/DB-SCHEMA/USER_SETTINGS.md#dictionary)은 가입 확정·기존 계정 이행 시 초기화한다 |
| 소유권·접근 | 전체 원본·사진은 본인만. 다른 업무에는 해당 접근권으로 허용된 투영만 제공한다 |
| 저장·상태·삭제/보존 | M/B→S, 전송 전 취소는 저장본 유지. 전송 뒤에는 결과를 확인한다. 로그인 자격 이메일은 불변 |
| 참조·독립 복사·시점값 | 이름/성/직함/표시 이메일/사진 원본; 과거 문서 작성자 snapshot에는 소급 적용하지 않음 |
| 독립/함께 확정 | 수신과 09의 입력 결합은 각각 독립, 프로필·사진 연결·판본·최소 결과를 함께 확정한다. 로그인 자격과 별도이며 동일 값은 결과만 남긴다 |
| 금액·날짜·일관성 | 이름/이메일/파일 한도; 금액/시간대 자동 변경 없음 |
| 기존 모델 후보·근거 | B01의 User와 별도 UserDisplayProfile, 개인 명령 결과 UserSettingsCommand, 5-5 AssetLink. 표시 주소는 자격이나 타인 공유 근거가 아니다 |

근거: [profile-types.ts](<../../FE/user-web/src/features/account-settings/model/profile-types.ts>) · [create-profile-store.ts](<../../FE/user-web/src/features/account-settings/data/create-profile-store.ts>) · F116, F124 / Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-set-005"></a>
### REQ-SET-005 — 멤버: 알림 선호 관리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 사용자 알림 선호·모의 데스크톱 권한 |
| 관계·수량·필수/선택 | 사용자 1→선호 0..1. 부재는 고정 최초값과 판본 0. desktop은 현재 목 공급자의 메모리 상태이며 계정·공간 영속값이 아니다 |
| 소유권·접근 | 본인 사용자 |
| 저장·상태·삭제/보존 | M→S 선호, 모의 권한은 M/V 별도; 취소는 미저장 선호만 폐기 |
| 참조·독립 복사·시점값 | 선호 boolean/간격과 실제 브라우저/OS 권한·기기 토큰 분리 |
| 독립/함께 확정 | 11의 입력 결합 후 실변경·판본과 최소 결과를 공동 확정한다. 기본값 복원도 기존 행과 판본 이력을 유지한다. 프로필·모의 허용/차단과 독립이다 |
| 금액·날짜·일관성 | 타이머 알림 간격1~10080 정수분, 실제 발송/수신 시각 없음 |
| 기존 모델 후보·근거 | [UserNotificationPreference와 UserSettingsCommand](COMMON/DB-SCHEMA/USER_SETTINGS.md#command) 후보. B08 모의 상태만 별도이며 실제 구독·발송 데이터는 만들지 않는다 |

근거: [create-notification-store.ts](<../../FE/user-web/src/features/account-settings/data/create-notification-store.ts>) · [모의 권한 창](../../FE/user-web/src/features/account-settings/components/desktop-notifications.tsx) · F116, F120 / Q-005·Q-022 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-set-006"></a>
### REQ-SET-006 — 멤버: 계정 사용 모드 이해

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 현재 계정 모드의 읽기 안내 |
| 관계·수량·필수/선택 | 사용자→현재 표시 모드 1, 모드 전환 관계 없음 |
| 소유권·접근 | 인증된 본인 |
| 저장·상태·삭제/보존 | M/C/V 조회, 회사/소속/권한 변경 없음 |
| 참조·독립 복사·시점값 | 기존 표시 상태 참조, 변환 복사 없음 |
| 독립/함께 확정 | 저장 없음 |
| 금액·날짜·일관성 | 금액/시각 없음 |
| 기존 모델 후보·근거 | B08 안내; Contractor/Business 모드별 새 계정 모델을 만들지 않음 |

근거: [client-mode-panel.tsx](<../../FE/user-web/src/features/account-settings/components/client-mode-panel.tsx>) · F116, F121 / Q-003·Q-020·Q-025 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-set-007"></a>
### REQ-SET-007 — 멤버: 계정 삭제 요청

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-007) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 계정 삭제 확인 의도·목 확인 기록·세션 |
| 관계·수량·필수/선택 | 의도 → 사용자 1·현재 세션 세대 1·소속 문맥 사본 1. 요청 처리에서 계정/회사/업무 삭제 없음. 실제 User 삭제 시 기존 WorkspaceMember CASCADE 영향 별도 |
| 소유권·접근 | 비밀번호를 확인한 본인 |
| 저장·상태·삭제/보존 | V/M 확인→세션 종료, 실제 영구 삭제 없음; 특수 타이머 로컬 복귀와 서버 복구 분리 |
| 참조·독립 복사·시점값 | 같은 T에서 회수한 세션 ID·세대 및 소속 문맥은 시점 사본. 기존 계정/업무 보존, 자격 원문 복사/로그 금지 |
| 독립/함께 확정 | 본인 재확인 후 요청 기록과 해당 세대 종료 공동 확정. 재확인 단계 취소는 불변. 유실된 결과 조회로 새 세대까지 종료하지 않는다 |
| 금액·날짜·일관성 | 실제 보존 기간/삭제 기한 미정 |
| 기존 모델 후보·근거 | B01/B07 기반과 [신규 확인 이력](COMMON/DB-SCHEMA/AUTH.md#deletion-confirmation). 제거된 과거 요청 큐 재사용·User.deletedAt 변경 없음 |

근거: [account-deletion-types.ts](<../../FE/user-web/src/features/mock-auth/model/account-deletion-types.ts>) · F117 / Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-set-008"></a>
### REQ-SET-008 — 운영자: 가져오기·연동 찾기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-008) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 연동/가져오기 카탈로그·목적지 |
| 관계·수량·필수/선택 | 설정 화면이 지원하는 비용 CSV의 입력·결과 창을 소유하고 생성 거래는 LED-007의 비용 원본이다. 내보내기는 장부로 이동하며 미지원 안내로 외부 계정을 생성하지 않는다 |
| 소유권·접근 | 현재 계정/영역 접근, 비용 반입은 Owner |
| 저장·상태·삭제/보존 | C/V, 안내 종료 시 기존 업무 유지 |
| 참조·독립 복사·시점값 | 지원 상태/목적지 참조 |
| 독립/함께 확정 | LED-007로 이동 후 해당 기능에서 확정, 안내 클릭은 저장 없음 |
| 금액·날짜·일관성 | 금액/연동 완료 시각 없음 |
| 기존 모델 후보·근거 | B08, 공급자마다 접속 테이블을 만들지 않음 |

근거: [index.tsx](<../../FE/user-web/src/pages/integrations/index.tsx>) · F116, F122 / Q-003·Q-019·Q-025·Q-027 — [처리 기준](OPEN_QUESTIONS.md)


## 팀

저장/조회 연결 근거: [create-team-store.ts](../../FE/user-web/src/features/team/data/create-team-store.ts).

<a id="data-req-team-001"></a>
### REQ-TEAM-001 — 운영자: 협업 관계 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-team-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 공간의 멤버/초대와 프로젝트 접근 |
| 관계·수량·필수/선택 | 공간 1→소속/초대 0..N, joined 는 사용자 1; pending/expired의 연결 사용자는 0명(기존 계정 초대 포함). 5-4는 같은 소속 행에 수락 시 연결 |
| 소유권·접근 | 공간 팀 조회의 실제 접근 범위, 다른 공간 목록 노출 안 함 |
| 저장·상태·삭제/보존 | M→S; 조회로 소속 변경 없음 |
| 참조·독립 복사·시점값 | 소속 ID/사용자 참조, 이름 같아도 다른 행 합치지 않음 |
| 독립/함께 확정 | 조회만 |
| 금액·날짜·일관성 | joinedOn 은 가입 표시일, pending/expired 는 없음 |
| 기존 모델 후보·근거 | B02 재사용/변경, 기존 조직 TeamMember 와 초대 행 자동 1:1 아님 |

근거: [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · F068, F116 / Q-003 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-team-002"></a>
### REQ-TEAM-002 — 운영자: 업무 참여 초대

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-team-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 초대·대상 이메일·역할·프로젝트 접근 제안 |
| 관계·수량·필수/선택 | 초대→공간 1·수신 이메일 1; Collaborator 프로젝트 0..N, Partner 전체접근/선택 목록없음 |
| 소유권·접근 | Owner, 대상 프로젝트 모두 같은 공간 |
| 저장·상태·삭제/보존 | M→S pending; 제출 전 취소 미생성, 실제 메일 아님 |
| 참조·독립 복사·시점값 | 입력 이메일과 역할/범위 고정, 수락 계정 참조는 이후 |
| 독립/함께 확정 | 팀 명단의 공간 기대판을 확인해 초대·접근 제안·사건 함께 확정, 현재 중복 이메일/관계 검사 유지. 만료도 명시 제거 전 중복이다. 실제 전달은 OFF. 승인 시에만 발신 주체와 접수 시점 차단선·판을 별도 보존하고 최초 허가 전 연속성 확인 |
| 금액·날짜·일관성 | joinedOn 없음, 실제 만료기간/메일전달시각 미정 |
| 기존 모델 후보·근거 | B02/B07 초대·범위 후보; 최소 1프로젝트 제약 신설 안 함 |

근거: [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · F068 / Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-team-003"></a>
### REQ-TEAM-003 — 초대받은 사람: 참여

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-team-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 초대 수락·계정·공간 소속·프로젝트 권한 |
| 관계·수량·필수/선택 | 초대 1→해당 소속 1, 수락 전 연결 사용자 0·수락 후 1; 기존 사용자 다른 소속 0..N 유지 |
| 소유권·접근 | 초대 전용 증명과 검증된 수신 주소·본인 귀속 일치, 신규/기존 계정 자격 구분 |
| 저장·상태·삭제/보존 | M→S joined/접근, 수락 전 취소는 미가입 |
| 참조·독립 복사·시점값 | 수락 시 초대 TeamRow.id를 유지하고 로그인 계정 ID와 invitation.teamRowId로 연결. 기존 계정을 재사용하되 서로 다른 두 ID를 합치지 않음. live 초대 ID는 이 두 ID와 별도다. [D02](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md)의 신규 시도는 일반 가입의 초기 공간을 만들지 않는다 |
| 독립/함께 확정 | 수락 결과+소속/프로젝트 접근 함께, 동일 수락으로 중복 소속 없음 |
| 금액·날짜·일관성 | joinedOn/수락 사건 구분; pending/expired/제거/수락됨 검사 · 기본 국가·통화는 신규 계정 수락 중 User를 처음 확정할 때만 승인 기준으로 정한다. 기존 계정·거래·회사 설정을 바꾸지 않는다 |
| 기존 모델 후보·근거 | B01/B02 변경 후보, 기존 WorkspaceMember의 전체 사용자 쌍 UNIQUE를 JOINED 한정으로 바꿔야 과거 회수 이력과 재가입을 함께 보존할 수 있음 |

근거: [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · F002 / Q-002·Q-003·Q-004·Q-005·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-team-004"></a>
### REQ-TEAM-004 — 운영자: 초대·멤버 접근 회수

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-team-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 초대/비 Owner 멤버 접근 회수 |
| 관계·수량·필수/선택 | 해당 공간 소속 1의 접근 종료, 미수락은 연결 사용자 0명, 가입자는 연결 사용자 1명과 다른 소속 0..N을 보존 |
| 소유권·접근 | Owner 만, Owner 제거 금지 |
| 저장·상태·삭제/보존 | M→S 회수 의미; 계정/비밀번호/과거 업무 삭제 아님, 실제 다중세션 즉시회수 미검증 |
| 참조·독립 복사·시점값 | 기존 작업 담당자/시간 memberId는 남고 활성 선택 후보에서만 제외. 전역 시간 목록은 Former member, 프로젝트·작업 상세는 각각의 대체 표시를 쓰며 작업 활동에 이미 저장한 actorName/assigneeName은 보존. 모든 과거 기록에 당시 이름이 저장된다고 일반화하지 않음 |
| 독립/함께 확정 | 관계 제거와 초대 기반 접근 차단 함께, 다른 공간은 독립. 기존 행과 Actor를 보존하고 재초대는 새 소속으로 제안 |
| 금액·날짜·일관성 | 회수 사건/가입일과 문서 사건 시점 분리 |
| 기존 모델 후보·근거 | B02 보완; 과거 연결을 읽을 수 있어야 하므로 Actor cascade/createdBy restrict를 물리 소속 삭제로 곧바로 재사용할 수 없음. 비활성 참조의 실제 표현/보존 기간은 상세 설계 대상 |

근거: [team-row-menu.tsx](<../../FE/user-web/src/features/team/components/team-row-menu.tsx>) · [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · F123 / Q-003·Q-004·Q-005 — [처리 기준](OPEN_QUESTIONS.md) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>)


## 제품 구독

저장/조회 연결 근거: [create-subscription-store.ts](../../FE/user-web/src/features/product-subscription/data/create-subscription-store.ts).

<a id="data-req-sub-001"></a>
### REQ-SUB-001 — 제품 결제 담당자: 이용 구독 시작

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sub-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 구매 견적/의도·제품 구독·제품 영수증 |
| 관계·수량·필수/선택 | 공간→현재 구독 0..1, 구매 의도 1→구독 0..1, 성공에만 구독 1·제품 영수증 1; 현재 구매 뒤 자동 갱신 이력 생성은 없음 |
| 소유권·접근 | Owner, Starter 월/연 지원 범위 · W 귀속과 판매 계약자·승인 주체는 구분한다. |
| 저장·상태·삭제/보존 | V 검증→M/S mock-active/receipt; commit 후 조회 실패에도 구독 유지 · 운영은 [P 선점과 대사](COMMON/DB-SCHEMA/SUBSCRIPTION.md#settlement), 불명에서 새 승인 차단. 같은 W의 무효과 종결 수를 P에 고정해 오래된 다른 견적의 실행을 막는다. 검증된 승인만 있는 HOLD는 거래·시각 쌍을 보전하고 S/R은 없다. 구매 1→검증한 사건 0..N, 사건별 관찰과 최초 상충은 각각 최대 한 쌍의 업무·보안 머리다. 식별과 판정을 구별하며 원 승인과 격리를 덮어쓰지 않는다. |
| 참조·독립 복사·시점값 | priceVersion·월 환산/총액·기간 고정; 카드 원문은 저장소에 전달하지 않음. 본인 이름은 카드 입력 초기 표시용이며 결제자 검증·동의 근거로 사용하지 않는다 |
| 독립/함께 확정 | 구독+영수증+동일 의도 결과를 함께 확정, 조회 실패를 재구매로 복구하지 않음 |
| 금액·날짜·일관성 | USD 월2500/연25200minor·연 월환산2100은 현행 표본 견적, UTC 기간 월말 clamp |
| 기존 모델 후보·근거 | B07 신규 [K/P/S/R](COMMON/DB-SCHEMA/SUBSCRIPTION.md#ownership). 실제 금융기관의 거래 원장·고객 청구와 구분 |

근거: [subscription.ts](<../../FE/user-web/src/features/product-subscription/model/subscription.ts>) · F126 / Q-002·Q-003·Q-004·Q-005·Q-021·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-sub-002"></a>
### REQ-SUB-002 — 제품 결제 담당자: 구독 이력 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sub-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 제품 구독 및 영수증 조회 |
| 관계·수량·필수/선택 | 구독 1→최초 제품 영수증 1(목 배열), 영수증→구독 1·공간 1; 현재 구매는 한 건을 생성 |
| 소유권·접근 | 해당 공간 구독 읽기 범위 · 일반 소속은 재무 정보 제공 승인 조건, 의견 원문·사유와 타인 의도 제외. |
| 저장·상태·삭제/보존 | M→S 확정 원본, 오류 후 재조회/닫기는 변경 없음 일반 읽기 승인 범위는 S/R 표시와 예약 사실에 한정한다. 표시 중에도 재인가한다. |
| 참조·독립 복사·시점값 | 영수증의 당시 가격/기간 고정, 현재 카탈로그로 재계산하지 않음 |
| 독립/함께 확정 | 읽기만, 없는 결과를 새 구매로 복구하지 않음 |
| 금액·날짜·일관성 | totalMinor·목 monthlyMinor(계약 monthlyEquivalentMinor)·periodStart/End 의미 분리 |
| 기존 모델 후보·근거 | B07의 같은 구독/영수증 사용, 조회할 때 새 이력 생성 없음 |

근거: [subscription.ts](<../../FE/user-web/src/features/product-subscription/model/subscription.ts>) · F116, F126 / Q-002·Q-003·Q-004·Q-005·Q-021·Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-sub-003"></a>
### REQ-SUB-003 — 제품 결제 담당자: 기간 말 해지 요청

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sub-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 기간 말 해지 예약·구독 저장본 |
| 관계·수량·필수/선택 | 구독 1→현재 해지 예약 0..1, 예약→구독 1·행위자 1 · 미확정 준비는 여러 건 가능. C의 예약 ID는 실제 확정 시에만 부여한다. |
| 소유권·접근 | Owner·현재 활성 구독 |
| 저장·상태·삭제/보존 | M→S mock-scheduled, 확정 전 취소는 구독 유지; 확정 예약의 철회 기능 없음 다른 준비를 버리는 동작은 예약에 영향이 없다. |
| 참조·독립 복사·시점값 | 예약 당시 구독 snapshot·이유·종료일 고정 · 불변 S→P 참조와 비교값으로 재검사한다. |
| 독립/함께 확정 | 해지 예약 자체를 확정, 실제 즉시 만료/환불/권한 회수 없음 |
| 금액·날짜·일관성 | requestedAt은 instant, 목 endsAt(계약 effectiveAt)은 기존 구독 기간 끝의 일자 의미 |
| 기존 모델 후보·근거 | B07 예약 의미, 반복 결제 실행/환불 원장 추가 없음 |

근거: [cancellation.ts](<../../FE/user-web/src/features/product-subscription/model/cancellation.ts>) · F127 / Q-002·Q-003·Q-004·Q-005·Q-021·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-sub-004"></a>
### REQ-SUB-004 — 제품 결제 담당자: 해지 의견 전달

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sub-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 해지 의견 |
| 관계·수량·필수/선택 | 해지 예약 1→의견 0..1, 의견→예약 1·구독 1·사용자 1 |
| 소유권·접근 | Owner·같은 공간 예약 |
| 저장·상태·삭제/보존 | M→S 독립 의견, 건너뛰기/실패/취소는 예약 유지 원 결과 재생 종료 뒤에만 승인된 의견 원문 파기를 허용하며 예약별 제출 표지를 남긴다. |
| 참조·독립 복사·시점값 | trim한 답변과 예약 참조. 완료 화면에 답변 원문을 반환하지 않는다. 새 구독 snapshot 필요 없음 |
| 독립/함께 확정 | 의견만 확정/재조회, 재해지로 복구하지 않음 |
| 금액·날짜·일관성 | createdAt instant·trim 후 1~2000 UTF-16 단위, 금액 변경 없음 |
| 기존 모델 후보·근거 | B07 종속 의견 후보, 예약과 항상 함께 입력하는 필수 관계 아님 |

근거: [cancellation.ts](<../../FE/user-web/src/features/product-subscription/model/cancellation.ts>) · F127 / Q-003·Q-004·Q-005·Q-021·Q-026 — [처리 기준](OPEN_QUESTIONS.md)


## 추천·혜택

<a id="data-req-ben-001"></a>
### REQ-BEN-001 — 멤버: 추천 링크 확인·복사

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-ben-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 추천 링크/코드·표본 현황·복사 상태 |
| 관계·수량·필수/선택 | 현재 사용자/공간→추천 표시 0..1, 확정 혜택/귀속 관계 없음 |
| 소유권·접근 | 현재 사용자/공간 범위 |
| 저장·상태·삭제/보존 | C/M 읽기 자료·V 클립보드 상태, 서버 추천 성과 원장 신설 없음 |
| 참조·독립 복사·시점값 | 코드/링크 참조, 표본 실적을 실제 추천 결과로 복사하지 않음 |
| 독립/함께 확정 | 복사만, 초대/혜택 확정 없음 |
| 금액·날짜·일관성 | 표본 무료 개월/현황과 실제 금액/기간은 별개 |
| 기존 모델 후보·근거 | B08 읽기/표본, 추천 귀속·보상 모델 추가 근거 없음 |

근거: [referral-source.ts](<../../FE/user-web/src/features/referral/data/referral-source.ts>) · [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>) · F025 / Q-003·Q-024 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-ben-002"></a>
### REQ-BEN-002 — 방문자: 추천·제휴 안내 읽기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-ben-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 추천 도착·제휴 공개 안내와 홈 복귀 |
| 관계·수량·필수/선택 | 도착 코드 한 개의 형식 안내. 가입 의도·팀 초대·할인 연결 없음 |
| 소유권·접근 | 비로그인 공개 읽기 |
| 저장·상태·삭제/보존 | C/V; 안내 닫기로 계정/혜택 생성 없음 |
| 참조·독립 복사·시점값 | 코드 출처 참조, 인증된 추천 귀속/확정 할인 아님 |
| 독립/함께 확정 | 안내만 읽고 홈으로 이동한다. 가입 인계·자동 신청 없음 |
| 금액·날짜·일관성 | 실제 할인/보상 기간 신설 없음 |
| 기존 모델 후보·근거 | B08, 추천 귀속/제휴 계정 모델을 확정하지 않음 |

근거: [referral-source.ts](<../../FE/user-web/src/features/referral/data/referral-source.ts>) · [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>) · F004 / Q-023·Q-024 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-ben-003"></a>
### REQ-BEN-003 — 멤버: 혜택 자료 보기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-ben-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 혜택 카탈로그·출처·로컬 CTA 안내 |
| 관계·수량·필수/선택 | 카드별 주 CTA와 선택 CTA, 선택한 안내 0..1 |
| 소유권·접근 | 현재 사용자/공간 접근 |
| 저장·상태·삭제/보존 | C/V 읽기, 실제 외부 신청/혜택 원장 없음 |
| 참조·독립 복사·시점값 | 과거 자료 출처 유지, 현재 혜택 보장 아님 |
| 독립/함께 확정 | 이동/안내만 |
| 금액·날짜·일관성 | 표본 혜택 조건과 현재 유효 기간 미확인을 구분 |
| 기존 모델 후보·근거 | B08 콘텐츠, 공급자별 할인 계약 테이블 불필요 |

근거: [perks-source.ts](<../../FE/user-web/src/features/perks/data/perks-source.ts>) · F088 / Q-003·Q-023·Q-024 — [처리 기준](OPEN_QUESTIONS.md)


## 관리자

<a id="data-req-adm-001"></a>
### REQ-ADM-001 — 플랫폼 관리자: 자격 확인

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-adm-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 기존 사용자·서버 세션/플랫폼 역할·Admin 표시 상태 |
| 관계·수량·필수/선택 | User 1→세션 0..N, 플랫폼 역할 1; Admin 전용 User 복제 없음 |
| 소유권·접근 | 서버가 확인한 ADMIN, 업무 공간 Owner와 분리 |
| 저장·상태·삭제/보존 | 기존 BE S 자격, FE 메모리 토큰/상태; 실서버 접속 미실행 |
| 참조·독립 복사·시점값 | 서버 응답 식별 참조, 입력 토큰만으로 권한을 부여하지 않음 |
| 독립/함께 확정 | 검증 응답 후 표시 접근 성립, 업무 저장 없음 |
| 금액·날짜·일관성 | 세션 유효/만료 instant는 서버 검증 |
| 기존 모델 후보·근거 | B01 재사용; 관리자 목록/운영 콘솔 모델 신설 없음 |

근거: [auth-provider.tsx](<../../FE/admin-web/src/features/auth/auth-provider.tsx>) · [me.controller.ts](<../../BE/src/modules/auth/presentation/http/me.controller.ts>) · 기존 Admin/BE 코드; Bonsai User Web 원본·TG 사용자 검수 밖 / Q-004·Q-028 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-adm-002"></a>
### REQ-ADM-002 — 플랫폼 관리자: 세션 정리

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-adm-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | Admin 검증 요청/현재 로컬 자격 |
| 관계·수량·필수/선택 | 제출 1회에 검증할 자격 1개, 유효 세션 일치 0..1개. 일치와 플랫폼 ADMIN이 확인된 현재 시도만 로컬 권한 1개를 보유한다. Admin 로그아웃 후 로컬 자격 없음 |
| 소유권·접근 | 순차 흐름상 서버 ADMIN만, Q-028 경합 위험 별도 |
| 저장·상태·삭제/보존 | V/메모리 토큰 정리, 업무/계정 삭제 없음 |
| 참조·독립 복사·시점값 | 늦은 이전 응답을 현재 자격으로 적용하면 안 되나 현재 가드 부재 |
| 독립/함께 확정 | 로그아웃과 요청 수명 차단은 후속 기술 수정 대상, 이번 해결 아님 |
| 금액·날짜·일관성 | 요청 세대는 DB 업무 revision/시각과 다름 |
| 기존 모델 후보·근거 | B01 세션 사용+B08 요청 상태; Q-028은 새 DB 객체의 필요 사유 아님 |

근거: [auth-provider.tsx](<../../FE/admin-web/src/features/auth/auth-provider.tsx>) · [me.controller.ts](<../../BE/src/modules/auth/presentation/http/me.controller.ts>) · 기존 Admin/BE 코드; Bonsai User Web 원본·TG 사용자 검수 밖 / Q-004·Q-028 — [처리 기준](OPEN_QUESTIONS.md)


## 공통 품질

<a id="data-req-qua-001"></a>
### REQ-QUA-001 — User Web 사용자: 언어에 관계없이 같은 업무

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-001) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 번역 자료·표시 언어·업무 원문 |
| 관계·수량·필수/선택 | 현재 문서 UI 언어 1·브라우저 origin의 저장 선호 0..1. 사용자/작업공간별 값이 아니며 업무 원문과 독립 |
| 소유권·접근 | User Web ko/ja/en, Admin 확대 없음 |
| 저장·상태·삭제/보존 | C 번역+L localStorage(onehand.locale)+V 현재 선택. 저장 선호는 재진입에 사용하지만 계정/업무 M은 영속화하지 않음. 서버 User.locale 연결·별도 탭 즉시 동기화는 현재 없음 |
| 참조·독립 복사·시점값 | 원문과 통화/시간대는 불변, 언어 전환으로 snapshot 재작성 없음 |
| 독립/함께 확정 | 화면 언어를 먼저 전환하고 브라우저의 onehand.locale 저장을 시도한다. 개인 설정 08~11과 계정 preferredLocale은 쓰지 않는다. 읽기 실패/지원 외 값은 ko, 쓰기 실패도 현재 화면 선택은 유지. 로그아웃·업무 저장·타이머 재시작과 독립 |
| 금액·날짜·일관성 | locale는 IANA·통화와 다름; BE 프로필의 ja 미지원은 기술 차이 |
| 기존 모델 후보·근거 | B08 표현, B01 locale 재사용은 보완 필요; 번역별 업무 테이블 불필요 |

근거: [026_uxui_toss_clarity_simplicity.md](<../../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md>) · [locale-provider.tsx](<../../FE/user-web/src/lib/i18n/locale-provider.tsx>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-026·Q-028 — [처리 기준](OPEN_QUESTIONS.md) · [locale.ts](<../../FE/user-web/src/lib/i18n/locale.ts>)

<a id="data-req-qua-002"></a>
### REQ-QUA-002 — 모든 사용자: 저장 결과 신뢰

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-002) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 처리 상태·대상 버전·확정 결과 식별 |
| 관계·수량·필수/선택 | 요청 1→대상/의도 1, 확정 결과 0..1; 토스트마다 원장을 만들지 않음 |
| 소유권·접근 | 현재 사용자/공간/대상에 결과 적용. 별도 Admin 확인은 업무 공간과 분리한 현재 앱·시도 세대로 판정 |
| 저장·상태·삭제/보존 | V 상태와 M/S 확정 결과 분리, 저장 후 조회 실패는 재조회 |
| 참조·독립 복사·시점값 | 초안/저장본/저장된 snapshot 구별 |
| 독립/함께 확정 | 각 기능의 명시 확정 단위, 이전 완료 업무를 취소하지 않음 |
| 금액·날짜·일관성 | revision과 요청 세대 분리, 성공 시각을 추정해 생성하지 않음 |
| 기존 모델 후보·근거 | B07/D16의 필요한 결과 식별과 B08 UI 상태; Q-028 예외 유지 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005·Q-026·Q-028 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-003"></a>
### REQ-QUA-003 — 멤버: 업무를 다시 이어가기

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-003) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 확정 계정/업무 원본의 재조회 가능성 |
| 관계·수량·필수/선택 | 각 객체→사용자/공간 소속과 안정 ID, 저장 화면별 객체 없음 |
| 소유권·접근 | 다시 인증한 사용자와 허용 소속 |
| 저장·상태·삭제/보존 | 현재 M, 후속 S 영속성 목표; 미저장 V/B/타이머의 새 문서 복구는 보장하지 않음 |
| 참조·독립 복사·시점값 | 원본 ID로 재조회, 초기 seed로 대체해 성공 처리하지 않음 |
| 독립/함께 확정 | 확정 단위는 각 기능, 재조회는 새 생성 아님 |
| 금액·날짜·일관성 | 사건값/금액/버전 재조회 일치 |
| 기존 모델 후보·근거 | B01/B02/B07 저장 필요 근거, 영속성 검증7~8단계 미실행 |

근거: [app-providers.tsx](<../../FE/user-web/src/app/providers/app-providers.tsx>) · [README.md](<../../TODO/SERVICE_IMPLEMENTATION_PLAN/README.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-004"></a>
### REQ-QUA-004 — 멤버/외부인: 허용된 정보만 접근

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-004) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 소속·권한·공개 투영 범위 |
| 관계·수량·필수/선택 | 공간 업무 객체→공간 1, 필요 시 프로젝트 1; 개인 객체→사용자 1. 계정 actorId·TeamRow ID·기존 BE Actor ID의 의미를 구분하고, 새 연결 선택의 활성 검사와 과거 비활성 연결 조회를 분리 |
| 소유권·접근 | 소속/역할/프로젝트/서버 ADMIN 경계, 파일 직접 접근도 동일 |
| 저장·상태·삭제/보존 | 권한 자료 S 목표·현재 M 검사; 회수 후 이전 요청 결과 차단 |
| 참조·독립 복사·시점값 | 이름/이메일/URL 보유가 신뢰 신원 아님 |
| 독립/함께 확정 | 접근 회수 후 조회/변경 거절, 기존 업무 기록 삭제 아님 |
| 금액·날짜·일관성 | 소속 유효 상태와 과거 업무 시각 분리 |
| 기존 모델 후보·근거 | B02 재사용/보완, B03/B04의 모든 FK가 공간 일치를 보장한다고 가정하지 않음 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-003·Q-004·Q-020·Q-028 — [처리 기준](OPEN_QUESTIONS.md) · [preview-types.ts](<../../FE/user-web/src/features/preview/model/preview-types.ts>) · [team-types.ts](<../../FE/user-web/src/features/team/model/team-types.ts>)

<a id="data-req-qua-005"></a>
### REQ-QUA-005 — 운영자: 중복·부분 저장 방지

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-005) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 제출 의도·고정 입력·원본 버전·결과 |
| 관계·수량·필수/선택 | 사용자/공간/업무 대상/의도→확정 결과 0..1, 새 의도는 새 작업 가능 |
| 소유권·접근 | 같은 접근 문맥, 실행 시 원본/권한 재확인 |
| 저장·상태·삭제/보존 | 현재 M 시도 맵, 후속 S 중복 방지 결과 필요; 실제 구조/기간 미정 |
| 참조·독립 복사·시점값 | 원입력/당시 결과 보존, 다른 입력으로 같은 의도를 조용히 덮지 않음 |
| 독립/함께 확정 | 공통 확정 경계 적용, 독립 선저장 고객/규칙/게시본은 후속 실패에도 유지. 원본과 명령의 실제 변경·최소 근거를 같은 T에서 맞추고 보존 종료 시 대체 증거와 차단선을 확인한다. |
| 금액·날짜·일관성 | 낡은 revision 충돌, 합계/초/수납 일관성은 각 도메인 기준 |
| 기존 모델 후보·근거 | B07/D16 공통 의미, 요구마다 중복 방지 테이블을 만들지 않음 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>); [new-project-dialog](../../FE/user-web/src/features/projects/components/new-project-dialog.tsx); [use-proposal-automation](../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts); [use-form-publication](../../FE/user-web/src/features/forms/hooks/use-form-publication.ts) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005·Q-009·Q-013·Q-018 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-006"></a>
### REQ-QUA-006 — 운영자: 금액·날짜 의미 보존

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-006) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 금액·통화·초·일자·instant의 값 의미 |
| 관계·수량·필수/선택 | 통화+금액, 초+요율+금액은 한 업무 값 조합; 별도 Money 테이블 필수 아님 |
| 소유권·접근 | 원본 업무 접근 범위 |
| 저장·상태·삭제/보존 | M/S 원시값과 V 표현 분리 |
| 참조·독립 복사·시점값 | 소수 표시에서 원시 금액 재생성 금지, 당시 요율/통화 snapshot 유지 |
| 독립/함께 확정 | 각 계산 관련 값과 저장 결과를 함께 검증 |
| 금액·날짜·일관성 | 공통 값 기준의 정밀도/범위/날짜 의미, 암묵 환전/시간대 변환 없음 |
| 기존 모델 후보·근거 | B07 값 보완, generic Decimal/date 존재만으로 업무 규칙을 충족하지 않음 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-002·Q-009·Q-013 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-007"></a>
### REQ-QUA-007 — 모든 사용자: 기기·입력 방식에 따른 접근

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-007) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 포커스·입력 조합·반응형·동작 줄이기 상태 |
| 관계·수량·필수/선택 | 화면/입력 문맥의 상태, 업무 객체 관계 추가 없음 |
| 소유권·접근 | 모든 허용 화면 사용자 |
| 저장·상태·삭제/보존 | V/C, 초점 복귀/IME 상태의 서버 저장 없음 |
| 참조·독립 복사·시점값 | 초안/원문 보존, 번역/레이아웃으로 복사 객체를 생성하지 않음 |
| 독립/함께 확정 | 조합 중 Enter 제출 방지, Escape와 저장 취소의 의도 분리 |
| 금액·날짜·일관성 | 금액/날짜/시각 새 필드 없음 |
| 기존 모델 후보·근거 | B08: 접근성 품질 요구, 별도 데이터 모델 불필요; VoiceOver 음성 제외 유지 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-026 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-008"></a>
### REQ-QUA-008 — 모든 사용자: 민감 정보 보호

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-008) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 인증 비밀·개인정보·공개/내부 구분 |
| 관계·수량·필수/선택 | 자격→사용자 1, 카드 검증 입력과 구독 영수증은 분리 |
| 소유권·접근 | 본인/권한 있는 서버·제공자, 공개 응답은 필요한 투영만 |
| 저장·상태·삭제/보존 | 현재 메모리와 후속 보안 저장 구분; 비밀번호/토큰/카드 보안정보 로그 금지 |
| 참조·독립 복사·시점값 | 신원 snapshot은 필요한 업무 범위, 자격 원문을 문서로 복제하지 않음 |
| 독립/함께 확정 | 인증 확정/세션 회수는 업무 보존과 독립 |
| 금액·날짜·일관성 | 만료 instant·보존 기간 미정, 임의 SLA 없음 |
| 기존 모델 후보·근거 | B01/B06/B07 보안 보완, 별도 민감정보 수집 모델 신설 없음 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-004·Q-005·Q-027·Q-028 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-009"></a>
### REQ-QUA-009 — 멤버/응답자: 파일을 안전하게 사용

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-009) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 파일 바이트·메타데이터·업무/게시본 연결 |
| 관계·수량·필수/선택 | 업무/버전→파일 0..N(도메인 한도), 파일에 허용된 소유 문맥 필요 |
| 소유권·접근 | 본인 프로필, 업무별 소속/프로젝트, 게시 공개, 미소모 제출, 내부 응답을 분리한다. 연결 후에는 현재 참조의 권한을 검사하며 objectURL은 인증 근거가 아니다 |
| 저장·상태·삭제/보존 | 현재 B와 M 연결, 후속 파일 보관과 S 연결 목표; 정리 시 참조 중인 snapshot 보존 |
| 참조·독립 복사·시점값 | 논리 복사와 물리 바이트 공유는 별개, source 삭제로 복사 문서를 훼손하지 않음. [5-5 파일 원장](COMMON/DB-SCHEMA/ASSET.md)에서 같은 소유 범위에 한해 불변 바이트와 여러 독립 참조를 분리한다 |
| 독립/함께 확정 | 검증한 파일 연결과 업무 확정, [수신·대사](COMMON/DB-SCHEMA/ASSET.md#lifecycle)는 별도이며 공급자 검증은 후속 |
| 금액·날짜·일관성 | 도메인별 형식/용량·파일명, 예약5MB/다수2MB 차이 유지 |
| 기존 모델 후보·근거 | D16/B07 파일 관계 후보; 실제 수신/보존 검증 미실행 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · F011; 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-003·Q-005·Q-016·Q-023·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-010"></a>
### REQ-QUA-010 — 운영자/운영 담당: 서비스 유지

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-010) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 운영 검증 근거·관측/복구 대상 |
| 관계·수량·필수/선택 | 업무 원본과 운영 증거 참조, 모든 이벤트 로그 객체를 지금 확정하지 않음 |
| 소유권·접근 | 운영 접근 범위 미정, 업무 사용자 권한과 분리 |
| 저장·상태·삭제/보존 | 설계/검증 문서 및 기존 B06 접수 기반 참고; 새 운영 데이터 처리 없음 |
| 참조·독립 복사·시점값 | 테스트/백업 결과는 실행 조건과 시점 보존, 과거 통과를 현재 보장으로 복사하지 않음 |
| 독립/함께 확정 | 운영 설정/복원/배포 작업은 별도 단계. 복원 시 최신 확정 경계·파기 목록·시퀀스 상한과 복원본을 대조한다. 함께 유실된 사실은 같은 DB로 입증할 수 없다. |
| 금액·날짜·일관성 | RPO/RTO/SLA/규모·보존 기간의 임의 수치 없음 |
| 기존 모델 후보·근거 | B08 품질 요구+B06 후보, 성능/백업 실측 미실행 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005·Q-026·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-011"></a>
### REQ-QUA-011 — 멤버/수신자: 외부 실행 결과 신뢰

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-011) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 외부 실행 의도·로컬 확정·제공자 결과의 구분 |
| 관계·수량·필수/선택 | 로컬 업무 1→관련 외부 시도 0..N이라는 후속 의미, 실제 공급자 ID 미정 |
| 소유권·접근 | 도메인 소유 공간/사용자와 제공자 자격 분리 |
| 저장·상태·삭제/보존 | 현재 가상 성공/설정 M, 후속 실제 결과 저장 경계 별도; 안내 전용 기능에는 새 실행을 만들지 않음 |
| 참조·독립 복사·시점값 | 로컬 설정/목 receipt와 검증된 외부 결과를 같은 증거로 취급하지 않음 |
| 독립/함께 확정 | 외부 완료는 로컬 취소로 자동 철회되지 않음; 상세 계약4~5단계 이후. 원 거래·허가·시도와 효과의 안전한 대응만 보존한다. 공급자 비밀·원문은 분리 파기하고 증거 단절 시 새 호출을 막는다. |
| 금액·날짜·일관성 | 요청 시각/외부 처리 시각/정산일은 역할별 구분 |
| 기존 모델 후보·근거 | B07 결과 연결 후보, 공급자/큐/웹훅/endpoint 설계는 이번 범위 아님 |

근거: [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-005·Q-015·Q-017·Q-019·Q-027 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-req-qua-012"></a>
### REQ-QUA-012 — 방문자/멤버: 제품 안내 신뢰

[요구 정의](REQUIREMENTS.md) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-012) · [기존 FE/원본 역색인](FE_COVERAGE.md#requirement-evidence)

| 항목 | 데이터 관계 초안 |
| --- | --- |
| 객체·업무 의미 | 콘텐츠 출처·제공 상태·브랜드 의미 |
| 관계·수량·필수/선택 | 안내 자료→출처 0..N, 실적/동의/결제와 자동 관계 없음 |
| 소유권·접근 | 공개/내부 각 자료의 허용 범위 |
| 저장·상태·삭제/보존 | C/기존 문서, 상태 설명을 새 사업 원장으로 저장하지 않음 |
| 참조·독립 복사·시점값 | Bonsai 원본/표본과 OneHand 확정 정책 분리 |
| 독립/함께 확정 | 열람/CTA 이동은 실제 신청·결제·동의 확정 아님 |
| 금액·날짜·일관성 | 과거 자료 시점과 현재 제공 여부 구분 |
| 기존 모델 후보·근거 | B08: 안내 신뢰 품질 요구, 전용 DB 객체 불필요; G06/Office 대기 유지 |

근거: [000_확정_결정.md](<../../AGENT/PM_AGENT/DECISIONS/000_확정_결정.md>) · [DECISIONS-AND-BLOCKERS.md](<../../TODO/TOSS_UXUI_PLAN/DECISIONS-AND-BLOCKERS.md>) · 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 / Q-021·Q-023·Q-024 — [처리 기준](OPEN_QUESTIONS.md)

<a id="data-physical-review"></a>
## 6단계 2차 · 논리 관계에서 물리 소유자로

[요구별 정방향](EXECUTION_PLAN.md#stage6-round2-items)과 [정본별 역방향](EXECUTION_PLAN.md#stage6-round2-models)은 이 문서의 125개 절과 D01~D16 사전을 같은 기준으로 읽는다. 현행 표와 과거 제거는 [기존 서버 대조](EXISTING_BACKEND.md#stage6-physical)를 따른다. 같은 파일에 정의한 모델 수가 곧 해당 모듈의 소유 수는 아니다.

- 가입은 Auth가 조정한다. Workspace는 W/M·사람과 최초 사건·[적용 순번](COMMON/DB-SCHEMA/TASK.md#apply-generation)을, Clients는 도입한 초기 사전만, Invoices는 기본값·표시를 같은 T에 공급한다. D14 회사·포털은 이후 최초 설정, D12 표시 설정은 무이력 가상값, D05 상태 표시는 고정 상태에 덧씌울 선택 값이다. 기존 보유·정리·이행 근거가 있으면 무조건 초기화하지 않는다.
- D02의 [판별 전이](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#access-events)는 접근을 바꾸는 실제 관계만 기록한다. 프로젝트 이름 변경과 시간 추가가 작업 적용 순번을 바꾸어도 권한 변경 사건을 만들지 않는다. 초대 수락은 기존 공간의 작업 순번을 초기화하지 않는다.
- D16 파일의 물리 원본·슬롯, 명령의 확정 결과, 필요한 [독립 전이 근거](COMMON/DB-SCHEMA/COMMON.md#transition-evidence)를 구분한다. 현재값·행 수가 같아도 대상 변경·외부 효과·원 수신자의 현재 접근을 추정할 수 없다. 조회용 D15에 과거 거래·첨부·보안 이력 복사본을 새로 저장하지 않는다.

### 6단계 4차 · 원 전이와 브라우저 관찰의 수명

- D08 제안 설정 적용과 D09 청구 생성·편집 적용에 필요한 제한 보안 이력은 [D16 TransitionEvidence](COMMON/DB-SCHEMA/COMMON.md#stage6-cross-db)의 지정 SECURITY 머리에 현재 HTTP의 신뢰된 요청 UUID와 D01 계정·D02 처리자 귀속을 함께 확인한다. command 키·사용권·고객에게 보이는 문서 데이터로 옮기지 않는다. 해당 업무의 실제 결과와 독립적으로 대조하며 GET·재생으로 다시 쓰지 않는다.
- D15 방문·요청의 무효화 순번은 앱 메모리 자료다. D12 입금 투영·비용과 D09 청구·D04 개요에서 같은 원본 변경을 감지할 때 쓴다. 신규 DB 판본·활동·조회 사본을 만들지 않는다. 복구 시 D16의 같은 DB 안에서 전부 소실된 근거는 구 실행자 격리와 독립 보전 자료 없이는 재구성하지 않는다.
