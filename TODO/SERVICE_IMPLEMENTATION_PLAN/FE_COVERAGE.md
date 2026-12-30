# 1단계 FE와 원본 대응표

2026-12-30 KST · [6단계 4차 교차 검토](EXECUTION_PLAN.md#stage6-round4) · [복원·응답 채택](COMMON/API-SPEC/COMMON.md#stage6-cross-api)은 운영 전환 조건이다. 아래 코드·시험 기록은 당시 확인 범위를 유지한다. 계약 draft.

4단계 연결: [요구125개 처리 경계/API 역색인](API_OUTLINE.md#requirement-map). 기존35개feature/43개페이지단위/664개경로/16개query 진입·F134 대응은 유지한다. API 윤곽 별도 검토·보완 완료/후속 잔여 유지이며 FE 실행·제품 변경을 뜻하지 않는다. 이후 [5단계 단위별 대응](DETAILED_DESIGN_PLAN.md#requirement-map)에 기존125개를 연결했고5-1은 별도 검토·보완 완료/후속 잔여 유지다. [5-2](EXECUTION_PLAN.md#stage5-2-review-20261218) 별도 검토·보완 완료 상태다. [5-3 별도 검토·보완](EXECUTION_PLAN.md#stage5-3-review-20261218)은 소스 정적 대조이며 사용자 검수 결과를 추가하지 않는다. [5-4 자체 점검](EXECUTION_PLAN.md#stage5-4-draft-20261218)과 [별도 검토](EXECUTION_PLAN.md#stage5-4-review-20261218)도 같은 실행 경계를 유지한다.

[복구 요청](../../FE/user-web/src/features/mock-auth/hooks/use-reset-request.ts)의 이전 목 자격 폐기·계속 링크와 [추가 인증](../../FE/user-web/src/features/mock-auth/hooks/use-two-factor.ts)의 표본 코드·횟수는 live 보안 정책에 이관하지 않는다. [삭제 확인](../../FE/user-web/src/features/mock-auth/data/account-deletion.ts) 뒤 [타이머 복귀](../../FE/user-web/src/features/time-tracking/data/create-time-store.ts)는 같은 문서의 목 동작이다. [별도 검토 근거](EXECUTION_PLAN.md#stage5-3-review-20261218)에 실행 확인 범위를 구분했다.

2026-12-16 KST · 1단계 작성 HEAD `49bccee12d332114aa42bd322d86859e2a631d8f` · 2단계 검토 HEAD `531bc1c4f2e14b6834f4fc7d3ac7e69accb55158` · **1단계 FE 기준 채택 / 2단계 125개 재대조 / 3차 보완·검증 한계 기록**

3단계 연결: 아래 요구 역색인125행에 [데이터 관계 초안](DATA_RELATIONSHIPS.md#requirement-map)을 연결했다. 현재 초안은125개 2차 검토·보완 후 후속 잔여를 추적하며, 시간 청구의 이전 명세 단정은 [S3-R01](EXECUTION_PLAN.md#stage3-draft-20261216)에서 정정했다. [3단계 별도 검토](EXECUTION_PLAN.md#stage3-review-20261217)의 관계14개 보완에 사용한 저장소/타입/언어 저장 근거를 아래 역색인에 추가했다. [2차 검토](EXECUTION_PLAN.md#stage3-second-review-20261217)의 CON-003 보완은 이미 연결된 계약 저장소의 사용자별 가이드 키를 근거로 하며, 요구/원본 대응 수는 유지한다.

이 표는 기능 목록의 근거다. 현행 router·catalog·provider·TS/TSX 목록과 정적 import 연결을 대조했다. import 연결에는 타입과 배럴 export도 포함하므로 실제 렌더·버튼 실행·브라우저 검증의 증거로 쓰지 않는다. model/store/hook/UI의 업무 경계는 [요구사항 정의서](REQUIREMENTS.md)에 정리했다.

## 현재 feature 전체

소스 수는 feature 아래 `.test/.spec` 및 선언 파일을 제외한 `.ts/.tsx` 수다. 별도 `test-setup` 보조 파일도 파일 수에는 포함하되 사용자 기능으로 세지 않는다. 빈 폴더는 Git으로 공유되지 않을 수 있어 목록은 이 작업 환경의 조사 결과다.

| feature | 소스 수 | 정적 import 연결 수 | 요구 ID |
| --- | ---: | ---: | --- |
| [account-settings](<../../FE/user-web/src/features/account-settings>) | 30 | 30 | `REQ-SET-004`, `REQ-SET-005`, `REQ-SET-006`, `REQ-SET-007`, `REQ-SET-008` |
| [app-shell](<../../FE/user-web/src/features/app-shell>) | 5 | 5 | `REQ-NAV-001` |
| [bookkeeping](<../../FE/user-web/src/features/bookkeeping>) | 70 | 70 | `REQ-LED-001`, `REQ-LED-002`, `REQ-LED-003`, `REQ-LED-004`, `REQ-LED-005`, `REQ-LED-006`, `REQ-LED-007`, `REQ-LED-008` |
| [client-portal](<../../FE/user-web/src/features/client-portal>) | 11 | 11 | `REQ-CLI-006` |
| [clients](<../../FE/user-web/src/features/clients>) | 25 | 25 | `REQ-CLI-001`, `REQ-CLI-002`, `REQ-CLI-003`, `REQ-CLI-004`, `REQ-CLI-005` |
| [company-settings](<../../FE/user-web/src/features/company-settings>) | 13 | 13 | `REQ-NAV-003`, `REQ-SET-001`, `REQ-SET-002`, `REQ-SET-003` |
| [company-setup](<../../FE/user-web/src/features/company-setup>) | 8 | 8 | `REQ-AUTH-007`, `REQ-SET-001` |
| [contracts](<../../FE/user-web/src/features/contracts>) | 29 | 28 | `REQ-CON-001`, `REQ-CON-002`, `REQ-CON-003`, `REQ-CON-004` |
| [dashboard](<../../FE/user-web/src/features/dashboard>) | 19 | 19 | `REQ-NAV-003` |
| [document-branding](<../../FE/user-web/src/features/document-branding>) | 6 | 6 | `REQ-SET-002` |
| [forms](<../../FE/user-web/src/features/forms>) | 52 | 51 | `REQ-FRM-001`, `REQ-FRM-002`, `REQ-FRM-003`, `REQ-FRM-004`, `REQ-FRM-005`, `REQ-FRM-006`, `REQ-FRM-007`, `REQ-FRM-008` |
| [global-search](<../../FE/user-web/src/features/global-search>) | 12 | 12 | `REQ-NAV-002` |
| [invitations](<../../FE/user-web/src/features/invitations>) | 6 | 6 | `REQ-TEAM-003` |
| [invoices](<../../FE/user-web/src/features/invoices>) | 61 | 61 | `REQ-INV-001`, `REQ-INV-002`, `REQ-INV-003`, `REQ-INV-004`, `REQ-INV-005`, `REQ-INV-006`, `REQ-INV-007`, `REQ-INV-008`, `REQ-INV-009` |
| [mock-auth](<../../FE/user-web/src/features/mock-auth>) | 23 | 23 | `REQ-AUTH-001`, `REQ-AUTH-002`, `REQ-AUTH-003`, `REQ-AUTH-004`, `REQ-AUTH-005`, `REQ-AUTH-006`, `REQ-AUTH-007`, `REQ-SET-007` |
| [perks](<../../FE/user-web/src/features/perks>) | 6 | 6 | `REQ-BEN-003` |
| [preview](<../../FE/user-web/src/features/preview>) | 8 | 7 | `REQ-QUA-002`, `REQ-QUA-003`, `REQ-QUA-004`, `REQ-QUA-005` |
| [product-subscription](<../../FE/user-web/src/features/product-subscription>) | 17 | 17 | `REQ-SUB-001`, `REQ-SUB-002`, `REQ-SUB-003`, `REQ-SUB-004` |
| [projects](<../../FE/user-web/src/features/projects>) | 42 | 42 | `REQ-PRJ-001`, `REQ-PRJ-002`, `REQ-PRJ-003`, `REQ-PRJ-004`, `REQ-PRJ-005`, `REQ-PRJ-006` |
| [proposals](<../../FE/user-web/src/features/proposals>) | 42 | 41 | `REQ-PRO-001`, `REQ-PRO-002`, `REQ-PRO-003`, `REQ-PRO-004`, `REQ-PRO-005`, `REQ-PRO-006` |
| [public-commercial](<../../FE/user-web/src/features/public-commercial>) | 10 | 10 | `REQ-PUB-003`, `REQ-PUB-004` |
| [public-company](<../../FE/user-web/src/features/public-company>) | 9 | 9 | `REQ-PUB-009`, `REQ-BEN-002` |
| [public-content](<../../FE/user-web/src/features/public-content>) | 12 | 12 | `REQ-PUB-005` |
| [public-help](<../../FE/user-web/src/features/public-help>) | 24 | 24 | `REQ-PUB-006`, `REQ-PUB-007`, `REQ-PUB-008` |
| [public-introduction](<../../FE/user-web/src/features/public-introduction>) | 8 | 8 | `REQ-PUB-002` |
| [public-invoice](<../../FE/user-web/src/features/public-invoice>) | 8 | 8 | `REQ-PUB-012` |
| [public-template](<../../FE/user-web/src/features/public-template>) | 16 | 16 | `REQ-PUB-010`, `REQ-PUB-011` |
| [public-web](<../../FE/user-web/src/features/public-web>) | 25 | 25 | `REQ-PUB-001`, `REQ-PUB-002` |
| [referral](<../../FE/user-web/src/features/referral>) | 8 | 8 | `REQ-BEN-001`, `REQ-BEN-002` |
| [scheduling](<../../FE/user-web/src/features/scheduling>) | 35 | 34 | `REQ-SCH-001`, `REQ-SCH-002`, `REQ-SCH-003`, `REQ-SCH-004`, `REQ-SCH-005` |
| [services](<../../FE/user-web/src/features/services>) | 18 | 18 | `REQ-SVC-001`, `REQ-SVC-002`, `REQ-SVC-003` |
| [task-template](<../../FE/user-web/src/features/task-template>) | 19 | 19 | `REQ-TSK-008`, `REQ-TSK-009`, `REQ-TSK-010` |
| [tasks](<../../FE/user-web/src/features/tasks>) | 39 | 39 | `REQ-TSK-001`, `REQ-TSK-002`, `REQ-TSK-003`, `REQ-TSK-004`, `REQ-TSK-005`, `REQ-TSK-006`, `REQ-TSK-007` |
| [team](<../../FE/user-web/src/features/team>) | 16 | 16 | `REQ-TEAM-001`, `REQ-TEAM-002`, `REQ-TEAM-003`, `REQ-TEAM-004` |
| [time-tracking](<../../FE/user-web/src/features/time-tracking>) | 27 | 27 | `REQ-TIM-001`, `REQ-TIM-002`, `REQ-TIM-003`, `REQ-TIM-004` |

구현 소스가 있는 feature 35개. 코드 없는 디렉터리 19개: `ai-weekly-report`, `app-i18n`, `auth`, `company`, `crm-list`, `crm-object`, `crm-view`, `error-report`, `follow-up-delivery`, `meeting-note`, `mobile-local-draft`, `public-contact-request`, `public-site`, `schedule`, `search`, `sidebar-order`, `support-request`, `view-favorite`, `workspace`.

Admin Web `features/auth`는 `REQ-ADM-001`, `REQ-ADM-002`에 대응한다. 공통 `app`, `components/ui`, `lib/i18n`, `styles`, `mocks`, 초기 HTML·자산은 REQ-QUA-001~012 및 REQ-NAV-004에 대응한다. 개발용 실패 주입·Reset은 검증 수단이며 제품 기능에 포함하지 않는다.

### 정적 연결이 없는 구현 파일

현행 진입에서 발견되지 않은 파일은 삭제·복원하지 않았다. 아래 `test-setup`은 검사 보조 파일이며 `preview-keys`는 현행 import에 연결되지 않은 공통 파일이다. 사용자에게 제공 중인 별도 기능으로 집계하지 않는다.

- [features/contracts/data/contract-test-setup.ts](<../../FE/user-web/src/features/contracts/data/contract-test-setup.ts>)
- [features/forms/data/form-test-setup.ts](<../../FE/user-web/src/features/forms/data/form-test-setup.ts>)
- [features/preview/data/preview-keys.ts](<../../FE/user-web/src/features/preview/data/preview-keys.ts>)
- [features/proposals/data/automation-test-setup.ts](<../../FE/user-web/src/features/proposals/data/automation-test-setup.ts>)
- [features/scheduling/data/scheduling-test-setup.ts](<../../FE/user-web/src/features/scheduling/data/scheduling-test-setup.ts>)

## 페이지 단위 전체

| page 단위 | 소스 수 | 현재 import 연결 | 대응 |
| --- | ---: | --- | --- |
| [account-settings](<../../FE/user-web/src/pages/account-settings>) | 1 | 있음 | `REQ-SET-004`, `REQ-SET-005`, `REQ-SET-007` |
| [auth-boundary](<../../FE/user-web/src/pages/auth-boundary>) | 1 | 있음 | `REQ-AUTH-001`, `REQ-AUTH-003`, `REQ-AUTH-004`, `REQ-AUTH-007`, `REQ-PUB-003`, `REQ-PUB-010`, `REQ-PUB-012`, `REQ-NAV-004` |
| [auth-handoff](<../../FE/user-web/src/pages/auth-handoff>) | 1 | 있음 | `REQ-AUTH-004` |
| [blog](<../../FE/user-web/src/pages/blog>) | 1 | 있음 | `REQ-PUB-005` |
| [bookkeeping.tsx](<../../FE/user-web/src/pages/bookkeeping.tsx>) | 1 | 있음 | `REQ-LED-001`, `REQ-LED-002`, `REQ-LED-003`, `REQ-LED-004`, `REQ-LED-005`, `REQ-LED-006`, `REQ-LED-007`, `REQ-LED-008` |
| [branding-settings](<../../FE/user-web/src/pages/branding-settings>) | 1 | 있음 | `REQ-SET-002` |
| [client-mode](<../../FE/user-web/src/pages/client-mode>) | 1 | 있음 | `REQ-SET-006` |
| [clients](<../../FE/user-web/src/pages/clients>) | 1 | 있음 | `REQ-CLI-001`, `REQ-CLI-002`, `REQ-CLI-003`, `REQ-CLI-004`, `REQ-CLI-005`, `REQ-CLI-006` |
| [collaboration](<../../FE/user-web/src/pages/collaboration>) | 1 | 없음 | 보관 코드. Q-003·REQ-TEAM-003/004의 비교 근거이며 현행 route는 아님 |
| [company](<../../FE/user-web/src/pages/company>) | 1 | 있음 | `REQ-PUB-009`, `REQ-BEN-002` |
| [company-settings](<../../FE/user-web/src/pages/company-settings>) | 1 | 있음 | `REQ-SET-001`, `REQ-SET-003` |
| [contracts.tsx](<../../FE/user-web/src/pages/contracts.tsx>) | 1 | 있음 | `REQ-CON-001`, `REQ-CON-002`, `REQ-CON-003`, `REQ-CON-004` |
| [forms.tsx](<../../FE/user-web/src/pages/forms.tsx>) | 1 | 있음 | `REQ-FRM-001`, `REQ-FRM-002`, `REQ-FRM-003`, `REQ-FRM-004`, `REQ-FRM-005`, `REQ-FRM-006`, `REQ-FRM-007`, `REQ-FRM-008` |
| [help](<../../FE/user-web/src/pages/help>) | 1 | 있음 | `REQ-PUB-006`, `REQ-PUB-007` |
| [integrations](<../../FE/user-web/src/pages/integrations>) | 1 | 있음 | `REQ-SET-008` · `REQ-LED-007` |
| [introduction](<../../FE/user-web/src/pages/introduction>) | 1 | 있음 | `REQ-PUB-002` |
| [invitation](<../../FE/user-web/src/pages/invitation>) | 1 | 있음 | `REQ-TEAM-003` |
| [invoice-generator](<../../FE/user-web/src/pages/invoice-generator>) | 1 | 있음 | `REQ-PUB-012` |
| [invoices.tsx](<../../FE/user-web/src/pages/invoices.tsx>) | 1 | 있음 | `REQ-INV-001`, `REQ-INV-002`, `REQ-INV-003`, `REQ-INV-004`, `REQ-INV-005`, `REQ-INV-006`, `REQ-INV-007`, `REQ-INV-008`, `REQ-INV-009` |
| [login](<../../FE/user-web/src/pages/login>) | 1 | 있음 | `REQ-AUTH-002`, `REQ-AUTH-003` |
| [not-found](<../../FE/user-web/src/pages/not-found>) | 1 | 있음 | `REQ-NAV-004` |
| [onboarding](<../../FE/user-web/src/pages/onboarding>) | 1 | 있음 | `REQ-AUTH-007` |
| [password-reset](<../../FE/user-web/src/pages/password-reset>) | 1 | 있음 | `REQ-AUTH-005` |
| [perks](<../../FE/user-web/src/pages/perks>) | 1 | 있음 | `REQ-BEN-003` |
| [pricing](<../../FE/user-web/src/pages/pricing>) | 1 | 있음 | `REQ-PUB-003` |
| [projects](<../../FE/user-web/src/pages/projects>) | 2 | 있음 | `REQ-PRJ-001`, `REQ-PRJ-002`, `REQ-PRJ-003`, `REQ-PRJ-004`, `REQ-PRJ-005`, `REQ-PRJ-006` |
| [proposals.tsx](<../../FE/user-web/src/pages/proposals.tsx>) | 1 | 있음 | `REQ-PRO-001`, `REQ-PRO-002`, `REQ-PRO-003`, `REQ-PRO-004`, `REQ-PRO-005`, `REQ-PRO-006` |
| [public](<../../FE/user-web/src/pages/public>) | 1 | 있음 | `REQ-PUB-001` |
| [public-pending](<../../FE/user-web/src/pages/public-pending>) | 1 | 있음 | `REQ-NAV-004`, `REQ-PUB-002`, `REQ-PUB-009` |
| [public-profile](<../../FE/user-web/src/pages/public-profile>) | 1 | 있음 | `REQ-SET-003` |
| [referral](<../../FE/user-web/src/pages/referral>) | 1 | 있음 | `REQ-BEN-001`, `REQ-BEN-002` |
| [reviews](<../../FE/user-web/src/pages/reviews>) | 1 | 있음 | `REQ-PUB-004` |
| [scheduling.tsx](<../../FE/user-web/src/pages/scheduling.tsx>) | 1 | 있음 | `REQ-SCH-001`, `REQ-SCH-002`, `REQ-SCH-003`, `REQ-SCH-004`, `REQ-SCH-005` |
| [services.tsx](<../../FE/user-web/src/pages/services.tsx>) | 1 | 있음 | `REQ-SVC-001`, `REQ-SVC-002`, `REQ-SVC-003` |
| [setup-dashboard](<../../FE/user-web/src/pages/setup-dashboard>) | 1 | 있음 | `REQ-NAV-003`, `REQ-AUTH-007`, `REQ-SET-001` |
| [signup](<../../FE/user-web/src/pages/signup>) | 1 | 있음 | `REQ-AUTH-001`, `REQ-AUTH-002` |
| [subscription](<../../FE/user-web/src/pages/subscription>) | 1 | 있음 | `REQ-SUB-001`, `REQ-SUB-002`, `REQ-SUB-003`, `REQ-SUB-004` |
| [support](<../../FE/user-web/src/pages/support>) | 1 | 있음 | `REQ-PUB-008` |
| [tasks](<../../FE/user-web/src/pages/tasks>) | 1 | 있음 | `REQ-TSK-001`, `REQ-TSK-002`, `REQ-TSK-003`, `REQ-TSK-004`, `REQ-TSK-005`, `REQ-TSK-006`, `REQ-TSK-007`, `REQ-TSK-008`, `REQ-TSK-009`, `REQ-TSK-010` |
| [team-settings](<../../FE/user-web/src/pages/team-settings>) | 1 | 있음 | `REQ-TEAM-001`, `REQ-TEAM-002`, `REQ-TEAM-003`, `REQ-TEAM-004` |
| [templates](<../../FE/user-web/src/pages/templates>) | 1 | 있음 | `REQ-PUB-010`, `REQ-PUB-011` |
| [time-tracking.tsx](<../../FE/user-web/src/pages/time-tracking.tsx>) | 1 | 있음 | `REQ-TIM-001`, `REQ-TIM-002`, `REQ-TIM-003`, `REQ-TIM-004` |
| [two-factor](<../../FE/user-web/src/pages/two-factor>) | 1 | 있음 | `REQ-AUTH-006` |

페이지 소스 단위 43개 중 정적 연결 없는 단위는 `collaboration` 1개다. 코드 없는 페이지 디렉터리: `about`, `companies`, `contact`, `download`, `faq`, `features`, `home`, `landing`, `meeting-notes`, `more`, `privacy`, `product`, `public-home`, `schedules`, `security`, `settings`, `solutions`, `terms`, `workspace-list`, `workspace-loading`, `workspace-object-list`, `workspace-view`.

Admin Web 페이지는 `pages/login`·`pages/home` 두 단위이며 `REQ-ADM-001`, `REQ-ADM-002`에 연결한다.

## 등록 경로·동적 카탈로그

고정 router 경로와 company/introduction/template/public 목적지 데이터에서 조립하는 패턴을 펼쳤다. `:id` 등은 패턴 1개로 세며 실제 생성된 ID를 전부 세지 않는다. query/hash는 같은 경로의 상태다. 템플릿 카탈로그의 다수 상세 주소가 포함되므로 경로 수는 서로 다른 업무 기능 수와 같지 않다. 안내 경계는 성공 기능을 의미하지 않는다.

| 경로 패턴 | 등록 근거·경계 | 요구 ID |
| --- | --- | --- |
| `*` | router | `REQ-NAV-004` |
| `/` | router | `REQ-PUB-001` |
| `/a/action-priority-matrix-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/bookkeeping-excel-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/case-study-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/discovery-call-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/free-demand-letter-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/freelance-invoice-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/independent-contractor-invoice` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/interior-design-fee-structure-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/interior-design-portfolio-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/life-coach-bio-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/online-contract-maker` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/a/project-budget-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/project-kickoff-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/project-management-kanban-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/purchase-order-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/tear-sheet-templates` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/tier-pricing-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/a/vision-board-worksheet-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/affiliates` | 회사/외부 안내 카탈로그 | `REQ-PUB-009`, `REQ-BEN-002` |
| `/alternatives/7-best-mint-alternatives` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/acuity-scheduling` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/asana-vs-monday` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/best-stripe-alternative-for-small-businesses` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/calendly` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/freshbooks` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/freshbooks-vs-quickbooks-vs-bonsai` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/monday` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/paperbell-vs-honeybook` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/quickbooks-alternative` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/quickbooks-vs-excel` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/quicken-vs-quickbooks` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/typeform` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/wave-vs-quickbooks-vs-bonsai` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/xero-vs-quickbooks-vs-bonsai` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/alternatives/zoho-books-vs-quickbooks` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/app` | router | `REQ-AUTH-007`, `REQ-NAV-001`, `REQ-NAV-003`, `REQ-SET-001` |
| `/app/*` | router | `REQ-NAV-004` |
| `/app/bookkeeping` | router | `REQ-LED-001`, `REQ-LED-002`, `REQ-LED-003`, `REQ-LED-004`, `REQ-LED-005`, `REQ-LED-006`, `REQ-LED-007`, `REQ-LED-008` |
| `/app/clients` | router | `REQ-CLI-001`, `REQ-CLI-002`, `REQ-CLI-003`, `REQ-CLI-004`, `REQ-CLI-005`, `REQ-CLI-006` |
| `/app/clients/:clientId` | router | `REQ-CLI-001`, `REQ-CLI-002`, `REQ-CLI-003`, `REQ-CLI-004`, `REQ-CLI-005`, `REQ-CLI-006` |
| `/app/contracts` | router | `REQ-CON-001`, `REQ-CON-002`, `REQ-CON-003`, `REQ-CON-004` |
| `/app/contracts/:contractId` | router | `REQ-CON-001`, `REQ-CON-002`, `REQ-CON-003`, `REQ-CON-004` |
| `/app/forms` | router | `REQ-FRM-001`, `REQ-FRM-002`, `REQ-FRM-003`, `REQ-FRM-004`, `REQ-FRM-005`, `REQ-FRM-006`, `REQ-FRM-007`, `REQ-FRM-008` |
| `/app/forms/:formId` | router | `REQ-FRM-001`, `REQ-FRM-002`, `REQ-FRM-003`, `REQ-FRM-004`, `REQ-FRM-005`, `REQ-FRM-006`, `REQ-FRM-007`, `REQ-FRM-008` |
| `/app/invitations/:workspaceId/:invitationId` | router | `REQ-TEAM-003` |
| `/app/invoices` | router | `REQ-INV-001`, `REQ-INV-002`, `REQ-INV-003`, `REQ-INV-004`, `REQ-INV-005`, `REQ-INV-006`, `REQ-INV-007`, `REQ-INV-008`, `REQ-INV-009` |
| `/app/invoices/:invoiceId` | router | `REQ-INV-001`, `REQ-INV-002`, `REQ-INV-003`, `REQ-INV-004`, `REQ-INV-005`, `REQ-INV-006`, `REQ-INV-007`, `REQ-INV-008`, `REQ-INV-009` |
| `/app/pending/:destination` | router · 후속 안내 | `REQ-NAV-004` |
| `/app/pending/booking` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/bookkeeping` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/client-mode` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/clients` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/contact-form` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/contract` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/contracts` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/expenses` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/form` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/forms` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/integrations` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/invoices` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/notifications` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/perks` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/projects` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/proposals` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/referral` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/scheduling` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/services` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/subscription` | router · 설정의 구독 화면으로 query/hash/state 보존 replace. 계정 메뉴와 setup-dashboard 체험 배너는 이동만 수행 | `REQ-NAV-004` |
| `/app/pending/tasks` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/team` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/pending/time-tracking` | router · 기존 주소의 별칭/복귀 | `REQ-NAV-004` |
| `/app/perks` | router | `REQ-BEN-003` |
| `/app/projects` | router | `REQ-PRJ-001`, `REQ-PRJ-002`, `REQ-PRJ-003`, `REQ-PRJ-004`, `REQ-PRJ-005`, `REQ-PRJ-006` |
| `/app/projects/:projectId` | router | `REQ-PRJ-001`, `REQ-PRJ-002`, `REQ-PRJ-003`, `REQ-PRJ-004`, `REQ-PRJ-005`, `REQ-PRJ-006` |
| `/app/proposals` | router | `REQ-PRO-001`, `REQ-PRO-002`, `REQ-PRO-003`, `REQ-PRO-004`, `REQ-PRO-005`, `REQ-PRO-006` |
| `/app/proposals/:proposalId` | router | `REQ-PRO-001`, `REQ-PRO-002`, `REQ-PRO-003`, `REQ-PRO-004`, `REQ-PRO-005`, `REQ-PRO-006` |
| `/app/referral` | router | `REQ-BEN-001`, `REQ-BEN-002` |
| `/app/scheduling` | router | `REQ-SCH-001`, `REQ-SCH-002`, `REQ-SCH-003`, `REQ-SCH-004`, `REQ-SCH-005` |
| `/app/services` | router | `REQ-SVC-001`, `REQ-SVC-002`, `REQ-SVC-003` |
| `/app/settings/branding` | router | `REQ-SET-002` |
| `/app/settings/client-mode` | router | `REQ-SET-006` |
| `/app/settings/company` | router | `REQ-SET-001`, `REQ-SET-003` |
| `/app/settings/integrations` | router | `REQ-SET-008` · `REQ-LED-007` |
| `/app/settings/notifications` | router | `REQ-SET-005` |
| `/app/settings/profile` | router | `REQ-SET-004`, `REQ-SET-007` |
| `/app/settings/subscription` | router · 별칭 또는 설정 진입 뒤 현재 구독 재조회 | `REQ-SUB-001`, `REQ-SUB-002`, `REQ-SUB-003`, `REQ-SUB-004` |
| `/app/settings/team` | router | `REQ-TEAM-001`, `REQ-TEAM-002`, `REQ-TEAM-003`, `REQ-TEAM-004` |
| `/app/tasks` | router | `REQ-TSK-001`, `REQ-TSK-002`, `REQ-TSK-003`, `REQ-TSK-004`, `REQ-TSK-005`, `REQ-TSK-006`, `REQ-TSK-007`, `REQ-TSK-008`, `REQ-TSK-009`, `REQ-TSK-010` |
| `/app/time-tracking` | router | `REQ-TIM-001`, `REQ-TIM-002`, `REQ-TIM-003`, `REQ-TIM-004` |
| `/auth/continue` | router · 공개 선택/초안 인계 | `REQ-AUTH-001`, `REQ-AUTH-003`, `REQ-AUTH-007`, `REQ-PUB-003`, `REQ-PUB-010`, `REQ-PUB-012` |
| `/banking` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/blog` | router | `REQ-PUB-005` |
| `/blog/:slug` | router | `REQ-PUB-005` |
| `/book/:workspaceId/:eventTypeId/:slug?` | router | `REQ-SCH-005` |
| `/bookkeeping` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/brief-template/advertising` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/agency` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/architecture` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/artist` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/branding` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/client` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/concept` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/consulting` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/content` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/copywriting` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/creative` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/event` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/fashion-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/graphic-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/house-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/interior-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/logo` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/media` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/packaging` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/pdf` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/photography` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/pr` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/product` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/project` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/research` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/social-media` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/strategy` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/title-block` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/ux` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/video` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/web-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/website` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/brief-template/word` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/careers` | 회사/외부 안내 카탈로그 | `REQ-PUB-009` |
| `/contract-template/accounting-services-agreement-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/attorney-retainer-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/audit-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/bookkeeping-engagement-letter` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/bookkeeping-service-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/brand-ambassador` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/catering` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/client` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/co-marketing-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/coaching-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/consulting-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/consulting-agreement-by-consulting-success` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/consulting-engagement-letter-sample` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/consulting-retainer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/corporate-bylaws` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/development-service-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/employee-termination-letter` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/equipment-sales-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/executive-coaching-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/freelance` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/freelance-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/freelance-trainer-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/freelance-website-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/freelance-wordpress-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/front-end-developer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/ghostwriting-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/graphic-design-retainer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/hair-brand-ambassador` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/health-coaching` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/home-staging` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/hourly-rate` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/illustration` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/independent-contractor-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/independent-contractor-consultant-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/independent-contractor-non-compete-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/influencer-collaboration-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/intellectual-property-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/interior-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/interior-design-retainer-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/interpreter` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/landscape-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/lead-generation` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/letter-of-intent` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/life-coaching` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/life-coaching-session` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/logo-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/marketing-agency` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/marketing-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/marketing-consultant-contract` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/master-service-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/mentoring` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/monthly-retainer-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/multi-member-operating-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/non-disclosure-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/one-page-consulting-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/online-contract-maker` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/operating-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/operating-agreement-amendment` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/payment-plan` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/performance-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/personal` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/personal-trainer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/photography` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/ppc` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/product-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/product-development-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/professional-services-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/professional-services-retainer-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/project` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/project-management-contract` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/proofreading` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/publishing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/remodel` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/roofing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/sales-agency-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/sample-lawyer-engagement-letter` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/self-employed` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/seo` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/service` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/service-agreement-pdf` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/service-level-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/simple` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/singer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/single-member-operating-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/small-business-partnership-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/social-media` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/software-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/software-maintenance-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/sports-coach` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/subcontractor-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/technical-writer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/translation` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/ux` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/vendor` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/video-editing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/video-production` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/virtual-assistant` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/wedding-makeup` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/wedding-photography` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/wedding-planner` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/wedding-videography` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/writer-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contract-template/writing-partnership-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/contracts` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/crm` | 소개 카탈로그 | `REQ-PUB-002` |
| `/f/:workspaceId/:formId` | router | `REQ-FRM-007` |
| `/form-template/acupuncture-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/automotive-repair-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/body-contouring-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/business-client-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/business-coaching-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/business-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/business-partnership-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/business-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/chair-massage-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/chiropractic-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/client-contact-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/client-enrollment-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/client-feedback-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/client-info` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/client-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/client-registration-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/client-satisfaction-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/coach` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/coach-cancellation-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/coaching-evaluation-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/coaching-feedback-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/coaching-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/coaching-log` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/comprehensive-client-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/consultant-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/consulting-client-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/consulting-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/consulting-questionnaire-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/copywriting-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/cosmetology-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/counseling-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/creative-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/dental-new-patient-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/design-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/divorce-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/doula-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/estate-planning-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/event-planning-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/executive-coaching-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/food-pantry-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/graphic-design-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/graphic-design-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/hair-salon-client-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/health-coach-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/hypnosis-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/interior-design-client-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/interior-design-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/lash-extension-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/law-firm-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/life-coach-assessments` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/life-coach-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/logo-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/marketing-client-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/marketing-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/massage-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/mental-health-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/new-bookkeeping-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/nutrition-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/performance-coaching` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/personal-trainer-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/personal-training-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/photography-client-agreement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/photography-client-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/photography-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/physical-therapy-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/portfolio-contact-page` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/private-investigator-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/private-yoga-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/professional-organizer-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/professional-organizer-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/project-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/psychiatric-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/psychology-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/real-estate-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/real-estate-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/recruiter-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/recurring-credit-card-payment` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/reflexology-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/reiki-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/salon-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/seo-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/skincare-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/social-media-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/solar-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/spa-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/tax-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/tax-preparer-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/therapist-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/travel-agent-client-information` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/virtual-assistant-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/wax-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/web-design-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/web-development-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/website-design-form-for-client` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/website-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/wedding-photography-client-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/wedding-planner-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/wedding-planner-questionnaire` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/form-template/yoga-therapy-intake-form` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/forms` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/help` | router | `REQ-PUB-006`, `REQ-PUB-007` |
| `/help/articles/:articleId` | router | `REQ-PUB-006`, `REQ-PUB-007` |
| `/help/collections/:collectionId` | router | `REQ-PUB-006`, `REQ-PUB-007` |
| `/invite/:workspaceId/:invitationId` | router | `REQ-TEAM-003` |
| `/invoice-generator` | router | `REQ-PUB-012` |
| `/invoice-template` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/basic` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/blank` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/contractor` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/custom` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/electrical` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/email` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/event` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/excel` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/export` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/filmmaking` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/finance` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/financial-advisor` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/florist` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/freelance` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/freelance-app` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/freelance-journalist` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/freelance-software` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/freelance-writer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/freshbooks` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/google-docs` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/graphic-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/graphic-design-free-indesign` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/handyman` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/home-repair` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/hvac` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/illustrator` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/influencer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/interim` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/interior-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/invoice-design-in-html` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/invoice-for-hours-worked-example` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/it-consultant` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/it-support` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/itemized-bill` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/janitorial` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/junk-removal` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/landscaping` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/law-firm` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/lawn-care` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/life-coaching` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/logo-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/modeling` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/moving` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/musician` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/notary` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/oil-change` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/painting-example` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/past-due` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/pc-repair` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/pdf` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/personal-trainer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/personal-word` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/pest-control` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/photography` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/physical-therapy` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/plumbing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/printable` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/pro-forma` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/professional-services` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/project-management` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/property-management` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/public-relations` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/quickbooks` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/real-estate` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/recurring` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/remodeling` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/rental` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/retainer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/roofing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/sage` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/sample` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/self-employed` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/seo` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/service-word` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/services-rendered` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/shopify` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/snow-removal` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/social-media` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/software-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/square` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/subcontractor` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/t-shirt` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/teaching` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/therapist` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/tire-shop` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/towing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/trades-and-home-service` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/training` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/translation` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/tree-removal` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/truck-repair` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/vat` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/video-production` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/wave` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/web-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/wedding` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/welding` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/window-tint` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/word` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/work` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoice-template/zoho` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/invoicing` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/legal/privacy` | 회사/외부 안내 카탈로그 | `REQ-PUB-009` |
| `/legal/terms` | 회사/외부 안내 카탈로그 | `REQ-PUB-009` |
| `/login` | router | `REQ-AUTH-002`, `REQ-AUTH-003` |
| `/onboarding` | router | `REQ-AUTH-007` |
| `/outbound/affiliate-application` | 회사/외부 안내 카탈로그 | `REQ-PUB-009`, `REQ-BEN-002` |
| `/outbound/affiliate-contact` | 회사/외부 안내 카탈로그 | `REQ-PUB-009`, `REQ-BEN-002` |
| `/outbound/careers` | 회사/외부 안내 카탈로그 | `REQ-PUB-009` |
| `/outbound/cookie-policy` | 회사/외부 안내 카탈로그 | `REQ-PUB-009` |
| `/outbound/linkedin` | 회사/외부 안내 카탈로그 | `REQ-PUB-009` |
| `/outbound/privacy-contact` | 회사/외부 안내 카탈로그 | `REQ-PUB-009` |
| `/outbound/reviews/capterra` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/g2` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-01-kimberly` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-02-laura` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-03-nick` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-04-phil` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-05-megan` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-06-raewyn` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-09-michael` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-11-brianna` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-12-karissa` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-13-omari` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/reviews/review-23-kevin` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-PUB-004` |
| `/outbound/twitter` | 회사/외부 안내 카탈로그 | `REQ-PUB-009` |
| `/password/new` | router | `REQ-AUTH-005` |
| `/password/reset` | router | `REQ-AUTH-005` |
| `/payments` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/preview/subscription` | 보관한 공개 플랜 선택 요약 · 로그인/설정 인계와 가격 복귀. 직접 구매 미실행 | `REQ-PUB-003`, `REQ-NAV-004` |
| `/pricing` | router | `REQ-PUB-003` |
| `/proposal-template/accounting-request-for-proposal` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/accounting-services` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/advertising-marketing-agency` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/artist` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/artist-residency` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/audit` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/bid` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/book` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/bookkeeping` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/brand-ambassador` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/branding` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/builder` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/building` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/business-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/business-word-doc` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/coaching` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/collaboration` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/commercial-roofing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/consultant-fee-schedule` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/consulting-ppt` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/content-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/content-writing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/contractor` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/creative` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/data-entry-proposal-letter` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/demolition` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/design-build` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/digital-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/digital-marketing-agency` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/e-commerce` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/ecommerce-website-ppt` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/email-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/engineering-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/event` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/event-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/executive-coaching` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/exhibition` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/facebook-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/freelance` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/freelance-app-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/freelance-bid` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/freelance-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/freelance-proposal-letter` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/freelance-web-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/graphic-design-rfp` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/home-improvement` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/indesign` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/individual-consultant` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/influencer-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/interior-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/landscape-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/lead-generation` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/life-coach` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/logo-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/management-consulting` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/market-research-ppt` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/marketing-communications` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/marketing-consulting` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/marketing-research` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/marketing-rfp` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/mentoring` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/modern` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/network-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/online` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/painting` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/photography` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/ppc` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/pr` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/product-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/product-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/product-sales` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/professional` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/professional-services` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/project` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/project-management` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/quickbooks` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/recruitment` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/remodel` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/residential-construction` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/retainer` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/sem` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/sem-rfp` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/seo` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/services` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/simple` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/smm` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/social-media-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/social-media-ppt` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/social-media-rfp` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/software-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/spec-sheet` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/translation` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/ux` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/video-production` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/virtual-assistant` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/web-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/website-redesign` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/website-word` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/wordpress-website` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposal-template/youtube-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/proposals` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/quote-template/app-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/blank` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/coaching-package` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/consultant` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/contractor` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/creative` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/digital-marketing-pdf` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/ecommerce-website` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/editable` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/formal` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/freelance` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/graphic-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/html` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/interior-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/landscaping` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/logo-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/mobile-application-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/online` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/photography` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/price` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/sample` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/service` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/simple` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/social-media-marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/software-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/video-production-pdf` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/web-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/quote-template/work` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/rates/freelance` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/referral/:code` | router | `REQ-BEN-001`, `REQ-BEN-002` |
| `/resources` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/resources/online-signature-maker` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/reviews` | router | `REQ-PUB-004` |
| `/scheduling` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/scope-of-work-template/consulting-statement-of-work` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/contractor-statement-of-work` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/freelance-statement-of-work` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/interior-design` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/marketing` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/project` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/remodel` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/software-development-sow` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/statement-of-work-contract` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/statement-of-work-pdf` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/scope-of-work-template/website-development` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/self-employment-tax` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/signup` | router | `REQ-AUTH-001`, `REQ-AUTH-002` |
| `/software` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/accounting` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/agencies` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/architecture` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/beauty-wellness` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/coaching` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/consulting` | 소개 카탈로그 | `REQ-PUB-002` |
| `/software/design` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/event-planning` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/freelancing` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/health` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/interior-design` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/legal` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/marketing` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/photography` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/professional-services` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/real-estate` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/recruiting` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/small-businesses` | 소개 카탈로그 | `REQ-PUB-002` |
| `/software/software-development` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/virtual-assistant` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/software/writing` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/support` | router | `REQ-PUB-008` |
| `/task-management` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/taxes` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/templates` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/templates/:type` | router | `REQ-PUB-010`, `REQ-PUB-011` |
| `/templates/agreements` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/templates/briefs` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/templates/contracts` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/templates/forms` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/templates/proposals` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/templates/quotes` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/templates/scopes-of-work` | 템플릿 카탈로그 | `REQ-PUB-010`, `REQ-PUB-011` |
| `/time-tracking` | 공개 목적지 카탈로그 · 미지원/후속 안내 | `REQ-NAV-004`, `REQ-PUB-002` |
| `/two-factor` | router | `REQ-AUTH-006` |
| `/u/:slug` | router | `REQ-SET-003` |
| `/verify-email` | router | `REQ-AUTH-004` |
| `/verify-email/request` | router · 후속 안내 | `REQ-AUTH-004` |

User Web 경로 패턴 664개. 별도 Admin Web: `/login`, `/`, `*` → `REQ-ADM-001`, `REQ-ADM-002`.

경로 정본: [router](../../FE/user-web/src/app/router/router.tsx), [공개 목적지](../../FE/user-web/src/features/public-web/model/public-destinations.ts), [회사](../../FE/user-web/src/features/public-company/data/company-destinations.ts), [소개](../../FE/user-web/src/features/public-introduction/data/introduction-data.ts), [가격/후기](../../FE/user-web/src/features/public-commercial/data/commercial-data.ts), [템플릿](../../FE/user-web/src/features/public-template/data/template-catalog.ts).

<a id="query-entries"></a>
## 경로 개수에 드러나지 않는 업무 진입

664개는 경로 패턴 수다. 같은 경로의 query·이력 state·열린 창에 실제 생성/수정 업무가 있으므로 아래 진입을 함께 대조했다. 이것은 현재 코드의 주요 업무 진입 색인이며 새 URL/API 계약이나 전체 쿼리 파라미터 명세가 아니다. 상태 소유권·저장 방식은 [2단계 기능명세 초안](FUNCTIONAL_SPEC.md#common-behavior)에 연결한다.

| 현재 진입·상태 | 코드 근거 | 보존할 업무 / 요구 |
| --- | --- | --- |
| 전역 `create=client/project/expense` | [AppShell](../../FE/user-web/src/app/layouts/app-shell.tsx) | 고객/프로젝트/비용 생성과 취소, 전역 메뉴 복귀: REQ-NAV-001, REQ-CLI-001, REQ-PRJ-001, REQ-LED-003 |
| 프로젝트 생성의 `projectOrigin/projectClient/projectStage` | [ProjectCreateHost](../../FE/user-web/src/features/projects/components/project-create-host.tsx) | 고객/보드 진입 문맥 인계: REQ-PRJ-001, REQ-CLI-003 |
| 고객 `tab`·상세 `section`·목록 복귀 state | [고객 페이지](../../FE/user-web/src/pages/clients/index.tsx), [ClientDetail](../../FE/user-web/src/features/clients/components/client-detail.tsx) | 고객 목록/필드/포털과 프로젝트·청구서·폼·정보: REQ-CLI-002~006 |
| 프로젝트 상세 `tab` | [ProjectDetail](../../FE/user-web/src/features/projects/components/project-detail.tsx) | 6개 탭과 문서/시간의 동일 프로젝트 연결: REQ-PRJ-006 |
| `task/taskProject/taskStatus` | [TaskHost](../../FE/user-web/src/features/tasks/components/task-host.tsx) | 신규/기존 할 일, 자동 저장·하위 작업·댓글·시간: REQ-TSK-001~007, REQ-TIM-001~002 |
| `tab=Templates`·`template/templateDialog/templateTask`·`applyTemplate/templateProject` | [할 일 페이지](../../FE/user-web/src/pages/tasks/index.tsx), [템플릿 적용 진입](../../FE/user-web/src/features/tasks/components/task-template-link.tsx) | 템플릿 편집/독립 복사/취소: REQ-TSK-008~010 |
| `timeEntry=new/timeProject/timeTask`·전역 타이머 | [TimeEntryHost](../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx), [TimerTracker](../../FE/user-web/src/features/time-tracking/components/timer-tracker.tsx) | 수동 기록과 실행 타이머를 분리: REQ-TIM-001~002 |
| 서비스 `tab/view/edit/delete`·분류/검색 | [ServiceWorkspace](../../FE/user-web/src/features/services/components/service-workspace.tsx) | 라이브러리·템플릿·수정/삭제: REQ-SVC-001~003 |
| 제안/계약 `create`·`project` | [ProposalWorkspace](../../FE/user-web/src/features/proposals/components/proposal-workspace.tsx), [ContractWorkspace](../../FE/user-web/src/features/contracts/components/contract-workspace.tsx) | 동일 고객/프로젝트의 문서 생성: REQ-PRO-001, REQ-CON-001 |
| 청구 `create/client/project/panel/view` | [InvoiceWorkspace](../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx) | 생성·설정·미리보기·입금/결제 안내와 편집 복귀: REQ-INV-001~009 |
| 폼 `create/template/formView/responseId/responseAction`, `formSearch/responseSearch/responseOrder`, `templateTab/templateType/templateIndustry/templateSearch/templatePage` | [FormWorkspace](../../FE/user-web/src/features/forms/components/form-workspace.tsx), [FormResponses](../../FE/user-web/src/features/forms/components/form-responses.tsx) | 편집·게시·공유·응답 열기/삭제: REQ-FRM-001~008 |
| 공개 폼 `embed/share/hideHeader` | [PublicFormView](../../FE/user-web/src/features/forms/components/public-form-view.tsx) | 표시 형태와 공유 문맥을 권한/게시본과 구분: REQ-FRM-004~007 |
| 예약 `scheduleView/eventType`·공개 `zone/month/date` | [SchedulingWorkspace](../../FE/user-web/src/features/scheduling/components/scheduling-workspace.tsx), [공개 예약 조회](../../FE/user-web/src/features/scheduling/hooks/use-public-booking.ts) | 유형 편집과 슬롯 조회: REQ-SCH-001~005 |
| 장부 `tab/expense/income/bank`와 기간/통화 | [장부 탐색](../../FE/user-web/src/features/bookkeeping/hooks/use-bookkeeping-navigation.ts) | 수입·비용·집계·준비본·은행 소개(REQ-LED-001~006·008). 반입은 [설정](../../FE/user-web/src/pages/integrations/index.tsx) 안의 `#expense-import`(REQ-SET-008·LED-007), 상태 ledgerImportOrigin·importReturn은 복귀 전용 |
| 팀 `invite`·초대 주소, 제거 확인 창 | [팀 페이지](../../FE/user-web/src/pages/team-settings/index.tsx), [TeamRowMenu](../../FE/user-web/src/features/team/components/team-row-menu.tsx) | 초대·수락·대기자/가입 멤버 제거: REQ-TEAM-001~004 |
| 공개 선택의 `publicIntentId`·인증 후 `/auth/continue` | [AuthContinuePage](../../FE/user-web/src/pages/auth-boundary/index.tsx) | 가격/템플릿/청구 초안의 현재 계정 인계; 메일 인증 화면과 구분: REQ-PUB-003, REQ-PUB-010, REQ-PUB-012, REQ-AUTH-001, REQ-AUTH-003, REQ-AUTH-007 |

<a id="source-flows"></a>
## Bonsai 원본 flow와 기존 G/TG 연결

기존 COVERAGE의 F001~F134와 각 원본 분석의 업무 목적·종료/미확인 경계를 대조했다. 초기 TG 묶음의 일괄 배정을 개별 업무의 관련 요구로 교정했다. 아래 배정은 원본의 모든 버튼이 현재 구현됐다는 판정이 아니다. 원본 이미지를 이번에 전수 재검사하지 않았다. 고객 생성·문의·문서/청구·예약 등의 원본 관찰과 현재 코드의 목 처리·미구현 후속을 구분했다.

미수록·확장·사업 정책은 [미결 질문](OPEN_QUESTIONS.md)에 유지한다. 요구·코드와의 별도 내용 검토 및 보완 후 재검토는 [실행 기록](EXECUTION_PLAN.md#stage1-review-20261216)에 기록했다. G/R/TG 링크를 통해 기존 완료·대기 기록을 보존한다.

| 원본 F | 분석 파일 | 기존 G/R | 담당 TG | 관련 요구 | 원본과 현행의 경계 |
| --- | --- | --- | --- | --- | --- |
| [F001](../BONSAI_PARITY/COVERAGE.md#F001-requirements) | [404](<../../bonsai_analysis/flows/404/ANALYSIS.md>) | G14 | [TG05](../TOSS_UXUI_PLAN/TG05.md) | `REQ-NAV-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F002](../BONSAI_PARITY/COVERAGE.md#F002-requirements) | [Accepting an invitation](<../../bonsai_analysis/flows/Accepting an invitation/ANALYSIS.md>) | G18, R02 | [TG29](../TOSS_UXUI_PLAN/TG29.md) | `REQ-TEAM-003`, `REQ-AUTH-001`, `REQ-AUTH-003`, `REQ-PRJ-002`, `REQ-TSK-002` | 원본 계정/이메일 전후가 달라 단일 성공 세션의 증거 아님. 현재 기존 계정 수락은 FE 근거로 보완 |
| [F003](../BONSAI_PARITY/COVERAGE.md#F003-requirements) | [Adding a new client](<../../bonsai_analysis/flows/Adding a new client/ANALYSIS.md>) | G19, R03 | [TG07](../TOSS_UXUI_PLAN/TG07.md) | `REQ-NAV-001`, `REQ-CLI-001`, `REQ-CLI-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F004](../BONSAI_PARITY/COVERAGE.md#F004-requirements) | [Affiliate Program](<../../bonsai_analysis/flows/Affiliate Program/ANALYSIS.md>) | G09, R01 | [TG32](../TOSS_UXUI_PLAN/TG32.md) | `REQ-PUB-009`, `REQ-BEN-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F005](../BONSAI_PARITY/COVERAGE.md#F005-requirements) | [Blog](<../../bonsai_analysis/flows/Blog/ANALYSIS.md>) | G05, R01 | [TG35](../TOSS_UXUI_PLAN/TG35.md) | `REQ-PUB-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F006](../BONSAI_PARITY/COVERAGE.md#F006-requirements) | [Blog/Blog detail](<../../bonsai_analysis/flows/Blog/Blog detail/ANALYSIS.md>) | G05, R01 | [TG35](../TOSS_UXUI_PLAN/TG35.md) | `REQ-PUB-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F007](../BONSAI_PARITY/COVERAGE.md#F007-requirements) | [Blog/Searching blog](<../../bonsai_analysis/flows/Blog/Searching blog/ANALYSIS.md>) | G05, R01 | [TG35](../TOSS_UXUI_PLAN/TG35.md) | `REQ-PUB-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F008](../BONSAI_PARITY/COVERAGE.md#F008-requirements) | [Bookkeeping](<../../bonsai_analysis/flows/Bookkeeping/ANALYSIS.md>) | G63, R15 | [TG25](../TOSS_UXUI_PLAN/TG25.md) | `REQ-LED-001`, `REQ-LED-002`, `REQ-LED-003`, `REQ-LED-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F009](../BONSAI_PARITY/COVERAGE.md#F009-requirements) | [Bookkeeping/Adding a bookkeeping category](<../../bonsai_analysis/flows/Bookkeeping/Adding a bookkeeping category/ANALYSIS.md>) | G63, R15 | [TG26](../TOSS_UXUI_PLAN/TG26.md) | `REQ-LED-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F010](../BONSAI_PARITY/COVERAGE.md#F010-requirements) | [Bookkeeping/Adding a recurring expense](<../../bonsai_analysis/flows/Bookkeeping/Adding a recurring expense/ANALYSIS.md>) | G64, R15 | [TG26](../TOSS_UXUI_PLAN/TG26.md) | `REQ-LED-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F011](../BONSAI_PARITY/COVERAGE.md#F011-requirements) | [Bookkeeping/Adding a recurring expense/Adding an image and note](<../../bonsai_analysis/flows/Bookkeeping/Adding a recurring expense/Adding an image and note/ANALYSIS.md>) | G64, R15 | [TG26](../TOSS_UXUI_PLAN/TG26.md) | `REQ-LED-003`, `REQ-QUA-009` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F012](../BONSAI_PARITY/COVERAGE.md#F012-requirements) | [Bookkeeping/Bookkeeping overview](<../../bonsai_analysis/flows/Bookkeeping/Bookkeeping overview/ANALYSIS.md>) | G69, R05, R15 | [TG25](../TOSS_UXUI_PLAN/TG25.md) | `REQ-LED-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F013](../BONSAI_PARITY/COVERAGE.md#F013-requirements) | [Bookkeeping/Bulk editing expenses](<../../bonsai_analysis/flows/Bookkeeping/Bulk editing expenses/ANALYSIS.md>) | G65, R15 | [TG26](../TOSS_UXUI_PLAN/TG26.md) | `REQ-LED-005` | 원본은 선택한 비용의 분류 변경 관찰이며 삭제 성공은 미관찰. FE 일괄 변경은 개인/사업·분류만 제공; 개인 전환 연결 처리의 개별/일괄 차이는 Q-018 |
| [F014](../BONSAI_PARITY/COVERAGE.md#F014-requirements) | [Bookkeeping/Connect bank account](<../../bonsai_analysis/flows/Bookkeeping/Connect bank account/ANALYSIS.md>) | G70, R16 | [TG27](../TOSS_UXUI_PLAN/TG27.md) | `REQ-LED-008` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F015](../BONSAI_PARITY/COVERAGE.md#F015-requirements) | [Bookkeeping/Deleting an income](<../../bonsai_analysis/flows/Bookkeeping/Deleting an income/ANALYSIS.md>) | G67, R15 | [TG25](../TOSS_UXUI_PLAN/TG25.md) | `REQ-LED-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F016](../BONSAI_PARITY/COVERAGE.md#F016-requirements) | [Bookkeeping/Downloading expenses](<../../bonsai_analysis/flows/Bookkeeping/Downloading expenses/ANALYSIS.md>) | G68, R16 | [TG27](../TOSS_UXUI_PLAN/TG27.md) | `REQ-LED-006` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F017](../BONSAI_PARITY/COVERAGE.md#F017-requirements) | [Bookkeeping/Filtering expenses](<../../bonsai_analysis/flows/Bookkeeping/Filtering expenses/ANALYSIS.md>) | G66, R15, R20 | [TG25](../TOSS_UXUI_PLAN/TG25.md) | `REQ-LED-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F018](../BONSAI_PARITY/COVERAGE.md#F018-requirements) | [Careers](<../../bonsai_analysis/flows/Careers/ANALYSIS.md>) | G09, R01 | [TG34](../TOSS_UXUI_PLAN/TG34.md) | `REQ-PUB-009` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F019](../BONSAI_PARITY/COVERAGE.md#F019-requirements) | [Clients](<../../bonsai_analysis/flows/Clients/ANALYSIS.md>) | G19, R03 | [TG07](../TOSS_UXUI_PLAN/TG07.md) | `REQ-CLI-002`, `REQ-CLI-004`, `REQ-CLI-006` | 원본 자동화 소개는 실행 근거 아님. FE 목록은 검색/정렬·태그 표시이며 고급 필터/다중 선택은 현재 없음. 현재 설정/포털과 Q-015·025를 구분 |
| [F020](../BONSAI_PARITY/COVERAGE.md#F020-requirements) | [Clients/Adding a client field](<../../bonsai_analysis/flows/Clients/Adding a client field/ANALYSIS.md>) | G20, R03, R20 | [TG08](../TOSS_UXUI_PLAN/TG08.md) | `REQ-CLI-004` | 필드 정의는 전체 고객 공통. 현재 값 편집·정의 삭제 영향은 FE 근거로 보완 |
| [F021](../BONSAI_PARITY/COVERAGE.md#F021-requirements) | [Clients/Adding a new project (Clients)](<../../bonsai_analysis/flows/Clients/Adding a new project (Clients)/ANALYSIS.md>) | G21, R03 | [TG09](../TOSS_UXUI_PLAN/TG09.md) | `REQ-PRJ-001`, `REQ-PRJ-006`, `REQ-CLI-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F022](../BONSAI_PARITY/COVERAGE.md#F022-requirements) | [Clients/Enabling portal access](<../../bonsai_analysis/flows/Clients/Enabling portal access/ANALYSIS.md>) | G73, R17 | [TG08](../TOSS_UXUI_PLAN/TG08.md) | `REQ-CLI-006` | 포털 설정 저장까지만 관찰. 외부 고객 인증/실제 공개 성공은 미확인 |
| [F023](../BONSAI_PARITY/COVERAGE.md#F023-requirements) | [Clients/Uploading a client image](<../../bonsai_analysis/flows/Clients/Uploading a client image/ANALYSIS.md>) | G20, R03, R20 | [TG08](../TOSS_UXUI_PLAN/TG08.md) | `REQ-CLI-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F024](../BONSAI_PARITY/COVERAGE.md#F024-requirements) | [Contact Us](<../../bonsai_analysis/flows/Contact Us/ANALYSIS.md>) | G08, R01 | [TG34](../TOSS_UXUI_PLAN/TG34.md) | `REQ-PUB-008` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F025](../BONSAI_PARITY/COVERAGE.md#F025-requirements) | [Copying referral link](<../../bonsai_analysis/flows/Copying referral link/ANALYSIS.md>) | G81 | [TG32](../TOSS_UXUI_PLAN/TG32.md) | `REQ-BEN-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F026](../BONSAI_PARITY/COVERAGE.md#F026-requirements) | [Creating a new contract](<../../bonsai_analysis/flows/Creating a new contract/ANALYSIS.md>) | G40, G41, R09 | [TG19](../TOSS_UXUI_PLAN/TG19.md) | `REQ-CON-001`, `REQ-CON-002`, `REQ-CON-003` | 생성 뒤 Sent 표시에 발송 과정이 생략됨. 현재 계약 발송 완료로 승격하지 않음 |
| [F027](../BONSAI_PARITY/COVERAGE.md#F027-requirements) | [Creating a new contract/Contract guide tour](<../../bonsai_analysis/flows/Creating a new contract/Contract guide tour/ANALYSIS.md>) | G42, R09 | [TG19](../TOSS_UXUI_PLAN/TG19.md) | `REQ-CON-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F028](../BONSAI_PARITY/COVERAGE.md#F028-requirements) | [Creating a new contract/Converting contract type](<../../bonsai_analysis/flows/Creating a new contract/Converting contract type/ANALYSIS.md>) | G42, R09 | [TG19](../TOSS_UXUI_PLAN/TG19.md) | `REQ-CON-003` | Fully Editable 전환 관찰과 실제 자유 조항 편집 지원을 구분 |
| [F029](../BONSAI_PARITY/COVERAGE.md#F029-requirements) | [Creating a new contract/Signing a contract](<../../bonsai_analysis/flows/Creating a new contract/Signing a contract/ANALYSIS.md>) | G43, R09 | [TG19](../TOSS_UXUI_PLAN/TG19.md) | `REQ-CON-004` | 작성자 서명만 관찰. 고객 서명/양측 체결 근거 아님 |
| [F030](../BONSAI_PARITY/COVERAGE.md#F030-requirements) | [Creating a proposal](<../../bonsai_analysis/flows/Creating a proposal/ANALYSIS.md>) | G36, R09 | [TG17](../TOSS_UXUI_PLAN/TG17.md) | `REQ-PRO-001`, `REQ-PRO-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F031](../BONSAI_PARITY/COVERAGE.md#F031-requirements) | [Creating a proposal/Archiving a proposal](<../../bonsai_analysis/flows/Creating a proposal/Archiving a proposal/ANALYSIS.md>) | G39, R09 | [TG18](../TOSS_UXUI_PLAN/TG18.md) | `REQ-PRO-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F032](../BONSAI_PARITY/COVERAGE.md#F032-requirements) | [Creating a proposal/Changing theme](<../../bonsai_analysis/flows/Creating a proposal/Changing theme/ANALYSIS.md>) | G37, R09 | [TG17](../TOSS_UXUI_PLAN/TG17.md) | `REQ-PRO-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F033](../BONSAI_PARITY/COVERAGE.md#F033-requirements) | [Creating a proposal/Creating a new automation](<../../bonsai_analysis/flows/Creating a proposal/Creating a new automation/ANALYSIS.md>) | G54, R11, R12 | [TG18](../TOSS_UXUI_PLAN/TG18.md) | `REQ-PRO-006` | 자동화 설정 관찰. 과거 수락에 대한 즉시 실행 근거 없음 |
| [F034](../BONSAI_PARITY/COVERAGE.md#F034-requirements) | [Creating a proposal/Editing header style](<../../bonsai_analysis/flows/Creating a proposal/Editing header style/ANALYSIS.md>) | G37, R09 | [TG17](../TOSS_UXUI_PLAN/TG17.md) | `REQ-PRO-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F035](../BONSAI_PARITY/COVERAGE.md#F035-requirements) | [Creating a proposal/Marking as accepted](<../../bonsai_analysis/flows/Creating a proposal/Marking as accepted/ANALYSIS.md>) | G39, R09 | [TG18](../TOSS_UXUI_PLAN/TG18.md) | `REQ-PRO-005` | 내부 수동 수락이며 실제 고객 수락과 구분 |
| [F036](../BONSAI_PARITY/COVERAGE.md#F036-requirements) | [Creating a proposal/Sending a proposal](<../../bonsai_analysis/flows/Creating a proposal/Sending a proposal/ANALYSIS.md>) | G38, R09 | [TG18](../TOSS_UXUI_PLAN/TG18.md) | `REQ-PRO-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F037](../BONSAI_PARITY/COVERAGE.md#F037-requirements) | [Creating a proposal/Setting proposal expiration date](<../../bonsai_analysis/flows/Creating a proposal/Setting proposal expiration date/ANALYSIS.md>) | G38, R09 | [TG18](../TOSS_UXUI_PLAN/TG18.md) | `REQ-PRO-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F038](../BONSAI_PARITY/COVERAGE.md#F038-requirements) | [Dashboard](<../../bonsai_analysis/flows/Dashboard/ANALYSIS.md>) | G72, R05, R21 | [TG06](../TOSS_UXUI_PLAN/TG06.md) | `REQ-NAV-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F039](../BONSAI_PARITY/COVERAGE.md#F039-requirements) | [Dashboard/Adding company details](<../../bonsai_analysis/flows/Dashboard/Adding company details/ANALYSIS.md>) | G15 | [TG28](../TOSS_UXUI_PLAN/TG28.md) | `REQ-NAV-003`, `REQ-SET-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F040](../BONSAI_PARITY/COVERAGE.md#F040-requirements) | [Dashboard/Adding company details/Uploading company logo](<../../bonsai_analysis/flows/Dashboard/Adding company details/Uploading company logo/ANALYSIS.md>) | G15 | [TG28](../TOSS_UXUI_PLAN/TG28.md) | `REQ-NAV-003`, `REQ-SET-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F041](../BONSAI_PARITY/COVERAGE.md#F041-requirements) | [Dashboard/Adding income manually](<../../bonsai_analysis/flows/Dashboard/Adding income manually/ANALYSIS.md>) | G67, R15 | [TG25](../TOSS_UXUI_PLAN/TG25.md) | `REQ-LED-002`, `REQ-NAV-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F042](../BONSAI_PARITY/COVERAGE.md#F042-requirements) | [Dashboard/Connecting to Google Calendar](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/ANALYSIS.md>) | G49, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-001` | 원본 Cronofy 경유 관찰. 실제 공급자 채택은 Q-027, Google 동의 화면 미수록 |
| [F043](../BONSAI_PARITY/COVERAGE.md#F043-requirements) | [Dashboard/Connecting to Google Calendar/Adding event details](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Adding event details/ANALYSIS.md>) | G50, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F044](../BONSAI_PARITY/COVERAGE.md#F044-requirements) | [Dashboard/Connecting to Google Calendar/Editing advanced settings](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Editing advanced settings/ANALYSIS.md>) | G51, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F045](../BONSAI_PARITY/COVERAGE.md#F045-requirements) | [Dashboard/Connecting to Google Calendar/Editing an event type](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Editing an event type/ANALYSIS.md>) | G52, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F046](../BONSAI_PARITY/COVERAGE.md#F046-requirements) | [Dashboard/Connecting to Google Calendar/Editing branding & design](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Editing branding & design/ANALYSIS.md>) | G51, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-002`, `REQ-SCH-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F047](../BONSAI_PARITY/COVERAGE.md#F047-requirements) | [Dashboard/Connecting to Google Calendar/Setting up availability](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Setting up availability/ANALYSIS.md>) | G50, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-001`, `REQ-SCH-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F048](../BONSAI_PARITY/COVERAGE.md#F048-requirements) | [Dashboard/Connecting to Google Calendar/View booking page](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/View booking page/ANALYSIS.md>) | G53, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-005` | 슬롯 선택까지. 예약 확정·변경·취소는 Q-017 |
| [F049](../BONSAI_PARITY/COVERAGE.md#F049-requirements) | [Dashboard/Create a contact form (template)](<../../bonsai_analysis/flows/Dashboard/Create a contact form (template)/ANALYSIS.md>) | G44, R10 | [TG22](../TOSS_UXUI_PLAN/TG22.md) | `REQ-FRM-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F050](../BONSAI_PARITY/COVERAGE.md#F050-requirements) | [Dashboard/Create a contact form (template)/Filtering contact templates](<../../bonsai_analysis/flows/Dashboard/Create a contact form (template)/Filtering contact templates/ANALYSIS.md>) | G44, R10 | [TG22](../TOSS_UXUI_PLAN/TG22.md) | `REQ-FRM-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F051](../BONSAI_PARITY/COVERAGE.md#F051-requirements) | [Dashboard/Create a contact form (template)/Searching templates](<../../bonsai_analysis/flows/Dashboard/Create a contact form (template)/Searching templates/ANALYSIS.md>) | G44, R10 | [TG22](../TOSS_UXUI_PLAN/TG22.md) | `REQ-FRM-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F052](../BONSAI_PARITY/COVERAGE.md#F052-requirements) | [Dashboard/Create a contact form (template)/Using a template](<../../bonsai_analysis/flows/Dashboard/Create a contact form (template)/Using a template/ANALYSIS.md>) | G44, R10 | [TG22](../TOSS_UXUI_PLAN/TG22.md) | `REQ-FRM-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F053](../BONSAI_PARITY/COVERAGE.md#F053-requirements) | [Dashboard/Hiding sidebar](<../../bonsai_analysis/flows/Dashboard/Hiding sidebar/ANALYSIS.md>) | G14 | [TG05](../TOSS_UXUI_PLAN/TG05.md) | `REQ-NAV-001` | 원본 아이콘 축소 사이드바. 현재 토스 방향 PC 메뉴/좁은 폭 전체 메뉴로 대체; 동일 배치 복원 요구 아님 |
| [F054](../BONSAI_PARITY/COVERAGE.md#F054-requirements) | [Dashboard/Marking a task as complete](<../../bonsai_analysis/flows/Dashboard/Marking a task as complete/ANALYSIS.md>) | G28, R06 | [TG11](../TOSS_UXUI_PLAN/TG11.md) | `REQ-TSK-002`, `REQ-NAV-003` | 대시보드 완료가 전체/프로젝트의 같은 할 일에 반영되는 연결 포함 |
| [F055](../BONSAI_PARITY/COVERAGE.md#F055-requirements) | [Filtering all templates](<../../bonsai_analysis/flows/Filtering all templates/ANALYSIS.md>) | G06, R01 | [TG36](../TOSS_UXUI_PLAN/TG36.md) | `REQ-PUB-010` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F056](../BONSAI_PARITY/COVERAGE.md#F056-requirements) | [Filtering all templates/Template detail](<../../bonsai_analysis/flows/Filtering all templates/Template detail/ANALYSIS.md>) | G06, R01 | [TG36](../TOSS_UXUI_PLAN/TG36.md) | `REQ-PUB-010` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F057](../BONSAI_PARITY/COVERAGE.md#F057-requirements) | [Forms](<../../bonsai_analysis/flows/Forms/ANALYSIS.md>) | G45, R10 | [TG22](../TOSS_UXUI_PLAN/TG22.md) | `REQ-FRM-001`, `REQ-FRM-006` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F058](../BONSAI_PARITY/COVERAGE.md#F058-requirements) | [Forms/Adding questions to a form](<../../bonsai_analysis/flows/Forms/Adding questions to a form/ANALYSIS.md>) | G45, R10 | [TG22](../TOSS_UXUI_PLAN/TG22.md) | `REQ-FRM-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F059](../BONSAI_PARITY/COVERAGE.md#F059-requirements) | [Forms/Form responses](<../../bonsai_analysis/flows/Forms/Form responses/ANALYSIS.md>) | G46, R10 | [TG23](../TOSS_UXUI_PLAN/TG23.md) | `REQ-FRM-006` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F060](../BONSAI_PARITY/COVERAGE.md#F060-requirements) | [Forms/Form responses/Giving a response](<../../bonsai_analysis/flows/Forms/Form responses/Giving a response/ANALYSIS.md>) | G48, R10 | [TG23](../TOSS_UXUI_PLAN/TG23.md) | `REQ-FRM-007` | 원본 입력 이름과 후속 고객 표시명 불일치. 고객 자동 생성 정책의 근거 아님 |
| [F061](../BONSAI_PARITY/COVERAGE.md#F061-requirements) | [Forms/Form responses/Response detail](<../../bonsai_analysis/flows/Forms/Form responses/Response detail/ANALYSIS.md>) | G48, R10 | [TG23](../TOSS_UXUI_PLAN/TG23.md) | `REQ-FRM-006` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F062](../BONSAI_PARITY/COVERAGE.md#F062-requirements) | [Forms/Reordering questions](<../../bonsai_analysis/flows/Forms/Reordering questions/ANALYSIS.md>) | G45, R10 | [TG22](../TOSS_UXUI_PLAN/TG22.md) | `REQ-FRM-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F063](../BONSAI_PARITY/COVERAGE.md#F063-requirements) | [Forms/Sharing a form](<../../bonsai_analysis/flows/Forms/Sharing a form/ANALYSIS.md>) | G47, R10 | [TG23](../TOSS_UXUI_PLAN/TG23.md) | `REQ-FRM-005` | 원본은 공유 UI와 캡처상 발송 성공 관찰. FE는 목 발송·명시적 공유 문맥 연결이며 실제 전달/본인 확인은 아님. 공유 이력 버전과 링크의 최신 게시본을 구분 |
| [F064](../BONSAI_PARITY/COVERAGE.md#F064-requirements) | [Freelancers](<../../bonsai_analysis/flows/Freelancers/ANALYSIS.md>) | G03, R01 | [TG33](../TOSS_UXUI_PLAN/TG33.md) | `REQ-PUB-002` | 폴더명 Freelancers지만 실제 Small businesses 소개. 분류명으로 기능을 추정하지 않음 |
| [F065](../BONSAI_PARITY/COVERAGE.md#F065-requirements) | [Help Center](<../../bonsai_analysis/flows/Help Center/ANALYSIS.md>) | G08, R01 | [TG35](../TOSS_UXUI_PLAN/TG35.md) | `REQ-PUB-006` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F066](../BONSAI_PARITY/COVERAGE.md#F066-requirements) | [Help Center/Help article detail](<../../bonsai_analysis/flows/Help Center/Help article detail/ANALYSIS.md>) | G08, R01 | [TG35](../TOSS_UXUI_PLAN/TG35.md) | `REQ-PUB-006`, `REQ-PUB-007` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F067](../BONSAI_PARITY/COVERAGE.md#F067-requirements) | [Industries (Consulting)](<../../bonsai_analysis/flows/Industries (Consulting)/ANALYSIS.md>) | G03, R01 | [TG33](../TOSS_UXUI_PLAN/TG33.md) | `REQ-PUB-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F068](../BONSAI_PARITY/COVERAGE.md#F068-requirements) | [Inviting a member](<../../bonsai_analysis/flows/Inviting a member/ANALYSIS.md>) | G17, R02 | [TG29](../TOSS_UXUI_PLAN/TG29.md) | `REQ-TEAM-001`, `REQ-TEAM-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F069](../BONSAI_PARITY/COVERAGE.md#F069-requirements) | [Invoice templates](<../../bonsai_analysis/flows/Invoice templates/ANALYSIS.md>) | G06, R01 | [TG36](../TOSS_UXUI_PLAN/TG36.md) | `REQ-PUB-010`, `REQ-PUB-011` | 파일 형식/CTA 소개. 실제 파일 수신·Office 성공은 미확인 |
| [F070](../BONSAI_PARITY/COVERAGE.md#F070-requirements) | [Invoices](<../../bonsai_analysis/flows/Invoices/ANALYSIS.md>) | G55, R13 | [TG20](../TOSS_UXUI_PLAN/TG20.md) | `REQ-INV-001`, `REQ-INV-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F071](../BONSAI_PARITY/COVERAGE.md#F071-requirements) | [Invoices/Adding a new invoice](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/ANALYSIS.md>) | G57, R14 | [TG20](../TOSS_UXUI_PLAN/TG20.md) | `REQ-INV-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F072](../BONSAI_PARITY/COVERAGE.md#F072-requirements) | [Invoices/Adding a new invoice/Adding unbilled time](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Adding unbilled time/ANALYSIS.md>) | G59, R07, R13 | [TG20](../TOSS_UXUI_PLAN/TG20.md) | `REQ-INV-004`, `REQ-TIM-004` | 원시 3607초 관찰. 현행 none 단일 선택과 금액 계산을 분리; 분 단위 올림 미구현 |
| [F073](../BONSAI_PARITY/COVERAGE.md#F073-requirements) | [Invoices/Adding a new invoice/Editing an item](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Editing an item/ANALYSIS.md>) | G58, R08, R13 | [TG20](../TOSS_UXUI_PLAN/TG20.md) | `REQ-INV-003`, `REQ-SVC-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F074](../BONSAI_PARITY/COVERAGE.md#F074-requirements) | [Invoices/Adding a new invoice/Editing invoice header](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Editing invoice header/ANALYSIS.md>) | G58, R08, R13 | [TG20](../TOSS_UXUI_PLAN/TG20.md) | `REQ-INV-003`, `REQ-SET-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F075](../BONSAI_PARITY/COVERAGE.md#F075-requirements) | [Invoices/Adding a new invoice/Enable auto-sending](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Enable auto-sending/ANALYSIS.md>) | G61, R13, R14 | [TG21](../TOSS_UXUI_PLAN/TG21.md) | `REQ-INV-007` | 미래 발행일 검증 실패 관찰. 예약 성공/실제 발송은 FE 목과 후속 목표로 구분 |
| [F076](../BONSAI_PARITY/COVERAGE.md#F076-requirements) | [Invoices/Adding a new invoice/Preview invoice](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Preview invoice/ANALYSIS.md>) | G60, R13 | [TG20](../TOSS_UXUI_PLAN/TG20.md) | `REQ-INV-006` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F077](../BONSAI_PARITY/COVERAGE.md#F077-requirements) | [Invoices/Adding a new invoice/Record payment](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Record payment/ANALYSIS.md>) | G62, R13, R14 | [TG21](../TOSS_UXUI_PLAN/TG21.md) | `REQ-INV-008` | 원본은 구독형 입금 시도 차단. FE도 구독형 수동입금은 거절하며 일반 청구서 부분/잔여 수납·장부 연결·알림 의도 저장은 FE 보완 근거. 메일 실행은 없음 |
| [F078](../BONSAI_PARITY/COVERAGE.md#F078-requirements) | [Invoices/Connecting to Stripe](<../../bonsai_analysis/flows/Invoices/Connecting to Stripe/ANALYSIS.md>) | G56, R13 | [TG21](../TOSS_UXUI_PLAN/TG21.md) | `REQ-INV-009` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F079](../BONSAI_PARITY/COVERAGE.md#F079-requirements) | [Invoices/Connecting to Stripe/Turning off card payments](<../../bonsai_analysis/flows/Invoices/Connecting to Stripe/Turning off card payments/ANALYSIS.md>) | G56, R13 | [TG21](../TOSS_UXUI_PLAN/TG21.md) | `REQ-INV-009` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F080](../BONSAI_PARITY/COVERAGE.md#F080-requirements) | [Invoices/Editing default values (Invoices)](<../../bonsai_analysis/flows/Invoices/Editing default values (Invoices)/ANALYSIS.md>) | G55, R13 | [TG20](../TOSS_UXUI_PLAN/TG20.md) | `REQ-INV-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F081](../BONSAI_PARITY/COVERAGE.md#F081-requirements) | [Invoices/Updating invoice settings](<../../bonsai_analysis/flows/Invoices/Updating invoice settings/ANALYSIS.md>) | G55, R13 | [TG20](../TOSS_UXUI_PLAN/TG20.md) | `REQ-INV-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F082](../BONSAI_PARITY/COVERAGE.md#F082-requirements) | [Landing page](<../../bonsai_analysis/flows/Landing page/ANALYSIS.md>) | G02, R01 | [TG33](../TOSS_UXUI_PLAN/TG33.md) | `REQ-PUB-001`, `REQ-PUB-004`, `REQ-PUB-008` | 원본에 hero 상단 미수록. 현행 canvas/헤더 연출은 사용자 결정·TG33 근거 |
| [F083](../BONSAI_PARITY/COVERAGE.md#F083-requirements) | [Logging in](<../../bonsai_analysis/flows/Logging in/ANALYSIS.md>) | G11, R02 | [TG39](../TOSS_UXUI_PLAN/TG39.md) | `REQ-AUTH-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F084](../BONSAI_PARITY/COVERAGE.md#F084-requirements) | [Logging in/Resetting password](<../../bonsai_analysis/flows/Logging in/Resetting password/ANALYSIS.md>) | G12, R02 | [TG39](../TOSS_UXUI_PLAN/TG39.md) | `REQ-AUTH-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F085](../BONSAI_PARITY/COVERAGE.md#F085-requirements) | [Logging out](<../../bonsai_analysis/flows/Logging out/ANALYSIS.md>) | G11, R02 | [TG39](../TOSS_UXUI_PLAN/TG39.md) | `REQ-AUTH-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F086](../BONSAI_PARITY/COVERAGE.md#F086-requirements) | [Onboarding](<../../bonsai_analysis/flows/Onboarding/ANALYSIS.md>) | G10, R02 | [TG38](../TOSS_UXUI_PLAN/TG38.md) | `REQ-AUTH-001` · `REQ-AUTH-002` | 002는 Google 가입 대안 표시의 간접 근거만 해당. 실제 교환·계정 연결 정책은 뒷받침하지 않음 |
| [F087](../BONSAI_PARITY/COVERAGE.md#F087-requirements) | [Onboarding/Completing account setup](<../../bonsai_analysis/flows/Onboarding/Completing account setup/ANALYSIS.md>) | G13, R02 | [TG38](../TOSS_UXUI_PLAN/TG38.md) | `REQ-AUTH-007` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F088](../BONSAI_PARITY/COVERAGE.md#F088-requirements) | [Perks](<../../bonsai_analysis/flows/Perks/ANALYSIS.md>) | G82, R01 | [TG32](../TOSS_UXUI_PLAN/TG32.md) | `REQ-BEN-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F089](../BONSAI_PARITY/COVERAGE.md#F089-requirements) | [Pricing](<../../bonsai_analysis/flows/Pricing/ANALYSIS.md>) | G04, R01 | [TG34](../TOSS_UXUI_PLAN/TG34.md) | `REQ-PUB-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F090](../BONSAI_PARITY/COVERAGE.md#F090-requirements) | [Privacy](<../../bonsai_analysis/flows/Privacy/ANALYSIS.md>) | G09, R01 | [TG34](../TOSS_UXUI_PLAN/TG34.md) | `REQ-PUB-009` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F091](../BONSAI_PARITY/COVERAGE.md#F091-requirements) | [Products (CRM)](<../../bonsai_analysis/flows/Products (CRM)/ANALYSIS.md>) | G03, R01 | [TG33](../TOSS_UXUI_PLAN/TG33.md) | `REQ-PUB-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F092](../BONSAI_PARITY/COVERAGE.md#F092-requirements) | [Project detail](<../../bonsai_analysis/flows/Project detail/ANALYSIS.md>) | G24, R05 | [TG10](../TOSS_UXUI_PLAN/TG10.md) | `REQ-PRJ-005`, `REQ-PRJ-006` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F093](../BONSAI_PARITY/COVERAGE.md#F093-requirements) | [Project detail/Adding a task](<../../bonsai_analysis/flows/Project detail/Adding a task/ANALYSIS.md>) | G25, R06 | [TG11](../TOSS_UXUI_PLAN/TG11.md) | `REQ-TSK-001`, `REQ-TSK-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F094](../BONSAI_PARITY/COVERAGE.md#F094-requirements) | [Project detail/Adding a task/Adding a comment](<../../bonsai_analysis/flows/Project detail/Adding a task/Adding a comment/ANALYSIS.md>) | G27, R06 | [TG12](../TOSS_UXUI_PLAN/TG12.md) | `REQ-TSK-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F095](../BONSAI_PARITY/COVERAGE.md#F095-requirements) | [Project detail/Adding a task/Adding a time entry](<../../bonsai_analysis/flows/Project detail/Adding a task/Adding a time entry/ANALYSIS.md>) | G33, R07 | [TG14](../TOSS_UXUI_PLAN/TG14.md) | `REQ-TIM-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F096](../BONSAI_PARITY/COVERAGE.md#F096-requirements) | [Project detail/Adding a task/Adding subtasks](<../../bonsai_analysis/flows/Project detail/Adding a task/Adding subtasks/ANALYSIS.md>) | G26, R06 | [TG12](../TOSS_UXUI_PLAN/TG12.md) | `REQ-TSK-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F097](../BONSAI_PARITY/COVERAGE.md#F097-requirements) | [Project detail/Adding a task/Archiving a task](<../../bonsai_analysis/flows/Project detail/Adding a task/Archiving a task/ANALYSIS.md>) | G29, R06 | [TG11](../TOSS_UXUI_PLAN/TG11.md) | `REQ-TSK-007` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F098](../BONSAI_PARITY/COVERAGE.md#F098-requirements) | [Project detail/Adding a task/Continue tracking time](<../../bonsai_analysis/flows/Project detail/Adding a task/Continue tracking time/ANALYSIS.md>) | G32, R07 | [TG14](../TOSS_UXUI_PLAN/TG14.md) | `REQ-TIM-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F099](../BONSAI_PARITY/COVERAGE.md#F099-requirements) | [Project detail/Adding a task/Deleting a task](<../../bonsai_analysis/flows/Project detail/Adding a task/Deleting a task/ANALYSIS.md>) | G29, R06 | [TG11](../TOSS_UXUI_PLAN/TG11.md) | `REQ-TSK-007` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F100](../BONSAI_PARITY/COVERAGE.md#F100-requirements) | [Project detail/Adding a task/Editing a subtask](<../../bonsai_analysis/flows/Project detail/Adding a task/Editing a subtask/ANALYSIS.md>) | G26, R06 | [TG12](../TOSS_UXUI_PLAN/TG12.md) | `REQ-TSK-004` | 원본 완료/담당 지정만 관찰. 하위 작업 이름 수정은 FE 보완 근거 |
| [F101](../BONSAI_PARITY/COVERAGE.md#F101-requirements) | [Project detail/Adding a task/Editing status settings](<../../bonsai_analysis/flows/Project detail/Adding a task/Editing status settings/ANALYSIS.md>) | G28, R06 | [TG11](../TOSS_UXUI_PLAN/TG11.md) | `REQ-TSK-006` | 원본은 상태 색상 변경 관찰. FE는 Owner의 이름/색상·미완료 두 상태 순서 변경, Done 마지막 고정. 상태 추가/삭제의 근거 아님 |
| [F102](../BONSAI_PARITY/COVERAGE.md#F102-requirements) | [Project detail/Editing project name](<../../bonsai_analysis/flows/Project detail/Editing project name/ANALYSIS.md>) | G24, R05 | [TG10](../TOSS_UXUI_PLAN/TG10.md) | `REQ-PRJ-004`, `REQ-PRJ-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F103](../BONSAI_PARITY/COVERAGE.md#F103-requirements) | [Project detail/Editing project settings](<../../bonsai_analysis/flows/Project detail/Editing project settings/ANALYSIS.md>) | G24, R05 | [TG10](../TOSS_UXUI_PLAN/TG10.md) | `REQ-PRJ-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F104](../BONSAI_PARITY/COVERAGE.md#F104-requirements) | [Project detail/Updating project status](<../../bonsai_analysis/flows/Project detail/Updating project status/ANALYSIS.md>) | G23, R05, R20 | [TG09](../TOSS_UXUI_PLAN/TG09.md) | `REQ-PRJ-003` | 완료/보관/삭제 메뉴 노출만으로 실행 성공을 확정하지 않음 |
| [F105](../BONSAI_PARITY/COVERAGE.md#F105-requirements) | [Projects](<../../bonsai_analysis/flows/Projects/ANALYSIS.md>) | G22, R20 | [TG09](../TOSS_UXUI_PLAN/TG09.md) | `REQ-PRJ-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F106](../BONSAI_PARITY/COVERAGE.md#F106-requirements) | [Projects/Adding a tag](<../../bonsai_analysis/flows/Projects/Adding a tag/ANALYSIS.md>) | G23, R05, R20 | [TG09](../TOSS_UXUI_PLAN/TG09.md) | `REQ-PRJ-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F107](../BONSAI_PARITY/COVERAGE.md#F107-requirements) | [Projects/Creating a project (Projects)](<../../bonsai_analysis/flows/Projects/Creating a project (Projects)/ANALYSIS.md>) | G21, R03 | [TG09](../TOSS_UXUI_PLAN/TG09.md) | `REQ-PRJ-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F108](../BONSAI_PARITY/COVERAGE.md#F108-requirements) | [Projects/Reordering projects](<../../bonsai_analysis/flows/Projects/Reordering projects/ANALYSIS.md>) | G23, R05, R20 | [TG09](../TOSS_UXUI_PLAN/TG09.md) | `REQ-PRJ-003` | 폴더명 reorder지만 관찰은 다른 단계로 이동. 같은 열 순서는 FE 근거 |
| [F109](../BONSAI_PARITY/COVERAGE.md#F109-requirements) | [Projects/Switching to list view](<../../bonsai_analysis/flows/Projects/Switching to list view/ANALYSIS.md>) | G22, R20 | [TG09](../TOSS_UXUI_PLAN/TG09.md) | `REQ-PRJ-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F110](../BONSAI_PARITY/COVERAGE.md#F110-requirements) | [Reviews](<../../bonsai_analysis/flows/Reviews/ANALYSIS.md>) | G04, R01 | [TG34](../TOSS_UXUI_PLAN/TG34.md) | `REQ-PUB-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F111](../BONSAI_PARITY/COVERAGE.md#F111-requirements) | [Scheduling](<../../bonsai_analysis/flows/Scheduling/ANALYSIS.md>) | G52, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F112](../BONSAI_PARITY/COVERAGE.md#F112-requirements) | [Scheduling/Copying a booking page](<../../bonsai_analysis/flows/Scheduling/Copying a booking page/ANALYSIS.md>) | G52, R11 | [TG24](../TOSS_UXUI_PLAN/TG24.md) | `REQ-SCH-004` | 링크 복사와 업그레이드 안내. 예약 유형 복제/Business 구독 성공 아님 |
| [F113](../BONSAI_PARITY/COVERAGE.md#F113-requirements) | [Searching Bonsai](<../../bonsai_analysis/flows/Searching Bonsai/ANALYSIS.md>) | G71, R20 | [TG05](../TOSS_UXUI_PLAN/TG05.md) | `REQ-NAV-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F114](../BONSAI_PARITY/COVERAGE.md#F114-requirements) | [Services](<../../bonsai_analysis/flows/Services/ANALYSIS.md>) | G35, R08 | [TG16](../TOSS_UXUI_PLAN/TG16.md) | `REQ-SVC-001` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F115](../BONSAI_PARITY/COVERAGE.md#F115-requirements) | [Services/Adding a service to library](<../../bonsai_analysis/flows/Services/Adding a service to library/ANALYSIS.md>) | G35, R08 | [TG16](../TOSS_UXUI_PLAN/TG16.md) | `REQ-SVC-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F116](../BONSAI_PARITY/COVERAGE.md#F116-requirements) | [Settings](<../../bonsai_analysis/flows/Settings/ANALYSIS.md>) | G74, R18 | [TG30](../TOSS_UXUI_PLAN/TG30.md) | `REQ-SET-001`, `REQ-SET-002`, `REQ-SET-004`, `REQ-SET-005`, `REQ-SET-006`, `REQ-SET-008`, `REQ-TEAM-001`, `REQ-SUB-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F117](../BONSAI_PARITY/COVERAGE.md#F117-requirements) | [Settings/Deleting account](<../../bonsai_analysis/flows/Settings/Deleting account/ANALYSIS.md>) | G76, R18 | [TG30](../TOSS_UXUI_PLAN/TG30.md) | `REQ-SET-007`, `REQ-AUTH-003` | 로그인 화면 복귀가 실제 계정/업무 완전 삭제의 증거는 아님 |
| [F118](../BONSAI_PARITY/COVERAGE.md#F118-requirements) | [Settings/Disabling public profile](<../../bonsai_analysis/flows/Settings/Disabling public profile/ANALYSIS.md>) | G15 | [TG28](../TOSS_UXUI_PLAN/TG28.md) | `REQ-SET-003` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F119](../BONSAI_PARITY/COVERAGE.md#F119-requirements) | [Settings/Editing branding settings](<../../bonsai_analysis/flows/Settings/Editing branding settings/ANALYSIS.md>) | G16 | [TG28](../TOSS_UXUI_PLAN/TG28.md) | `REQ-SET-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F120](../BONSAI_PARITY/COVERAGE.md#F120-requirements) | [Settings/Editing notification settings](<../../bonsai_analysis/flows/Settings/Editing notification settings/ANALYSIS.md>) | G75, R18, R21 | [TG30](../TOSS_UXUI_PLAN/TG30.md) | `REQ-SET-005` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F121](../BONSAI_PARITY/COVERAGE.md#F121-requirements) | [Settings/Enable client mode](<../../bonsai_analysis/flows/Settings/Enable client mode/ANALYSIS.md>) | G77, R18 | [TG30](../TOSS_UXUI_PLAN/TG30.md) | `REQ-SET-006` | 모드 활성화가 아닌 업그레이드 안내. 실제 전환은 Q-020 |
| [F122](../BONSAI_PARITY/COVERAGE.md#F122-requirements) | [Settings/Importing a CSV](<../../bonsai_analysis/flows/Settings/Importing a CSV/ANALYSIS.md>) | G78, R16 | [TG27](../TOSS_UXUI_PLAN/TG27.md) | `REQ-LED-007`, `REQ-SET-008` | 원본은 매핑 실패. 현재 비용 CSV 전 행 검증/반입 성공은 FE 보완 근거 |
| [F123](../BONSAI_PARITY/COVERAGE.md#F123-requirements) | [Settings/Removing a user](<../../bonsai_analysis/flows/Settings/Removing a user/ANALYSIS.md>) | G17, R02 | [TG29](../TOSS_UXUI_PLAN/TG29.md) | `REQ-TEAM-004` | 원본은 대기자 제거만. 현재 가입 멤버 제거·접근 회수도 FE에서 확인됨 |
| [F124](../BONSAI_PARITY/COVERAGE.md#F124-requirements) | [Settings/Uploading profile picture](<../../bonsai_analysis/flows/Settings/Uploading profile picture/ANALYSIS.md>) | G74, R18 | [TG30](../TOSS_UXUI_PLAN/TG30.md) | `REQ-SET-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F125](../BONSAI_PARITY/COVERAGE.md#F125-requirements) | [Starting time tracking](<../../bonsai_analysis/flows/Starting time tracking/ANALYSIS.md>) | G32, R07 | [TG14](../TOSS_UXUI_PLAN/TG14.md) | `REQ-TIM-002` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F126](../BONSAI_PARITY/COVERAGE.md#F126-requirements) | [Subscribing to Starter plan](<../../bonsai_analysis/flows/Subscribing to Starter plan/ANALYSIS.md>) | G79, R18 | [TG31](../TOSS_UXUI_PLAN/TG31.md) | `REQ-SUB-001`, `REQ-SUB-002` | 원본 Starter 표본 가격/결제. OneHand 실제 판매/결제 정책 아님 |
| [F127](../BONSAI_PARITY/COVERAGE.md#F127-requirements) | [Subscribing to Starter plan/Canceling subscription](<../../bonsai_analysis/flows/Subscribing to Starter plan/Canceling subscription/ANALYSIS.md>) | G80, R18 | [TG31](../TOSS_UXUI_PLAN/TG31.md) | `REQ-SUB-003`, `REQ-SUB-004` | 기간 말 해지 예약과 후속 의견 제출을 별도 결과로 구분 |
| [F128](../BONSAI_PARITY/COVERAGE.md#F128-requirements) | [Tasks](<../../bonsai_analysis/flows/Tasks/ANALYSIS.md>) | G25, R06 | [TG11](../TOSS_UXUI_PLAN/TG11.md) | `REQ-TSK-002`, `REQ-TSK-008` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F129](../BONSAI_PARITY/COVERAGE.md#F129-requirements) | [Tasks/Adding a task (template)](<../../bonsai_analysis/flows/Tasks/Adding a task (template)/ANALYSIS.md>) | G31, R06 | [TG13](../TOSS_UXUI_PLAN/TG13.md) | `REQ-TSK-010` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F130](../BONSAI_PARITY/COVERAGE.md#F130-requirements) | [Tasks/Creating a task template](<../../bonsai_analysis/flows/Tasks/Creating a task template/ANALYSIS.md>) | G30, R06 | [TG13](../TOSS_UXUI_PLAN/TG13.md) | `REQ-TSK-008` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F131](../BONSAI_PARITY/COVERAGE.md#F131-requirements) | [Tasks/Editing a template task](<../../bonsai_analysis/flows/Tasks/Editing a template task/ANALYSIS.md>) | G30, R06 | [TG13](../TOSS_UXUI_PLAN/TG13.md) | `REQ-TSK-009` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F132](../BONSAI_PARITY/COVERAGE.md#F132-requirements) | [Terms & Conditions](<../../bonsai_analysis/flows/Terms & Conditions/ANALYSIS.md>) | G09, R01 | [TG34](../TOSS_UXUI_PLAN/TG34.md) | `REQ-PUB-009` | 약관 상단 1장만 관찰. OneHand 약관 전문/법적 적합성 근거 아님 |
| [F133](../BONSAI_PARITY/COVERAGE.md#F133-requirements) | [Time Tracking](<../../bonsai_analysis/flows/Time Tracking/ANALYSIS.md>) | G34, R07 | [TG15](../TOSS_UXUI_PLAN/TG15.md) | `REQ-TIM-003`, `REQ-TIM-004` | 관련 업무 관찰. 전체 세부 동작/정책 확정의 증거는 아님 |
| [F134](../BONSAI_PARITY/COVERAGE.md#F134-requirements) | [Using invoice generator](<../../bonsai_analysis/flows/Using invoice generator/ANALYSIS.md>) | G07, R01 | [TG37](../TOSS_UXUI_PLAN/TG37.md) | `REQ-PUB-012`, `REQ-AUTH-001` | 다운로드 시도 뒤 가입 화면. PDF 수신/업무 청구서 생성 완료 아님 |

<a id="requirement-evidence"></a>
## 요구에서 코드·원본으로 돌아가는 역색인

요구 125개를 빠짐없이 현재 파일 또는 사용자·기술 기준으로 되짚는 표다. 코드는 구현된 능력/제약의 근거이고 수용 기준의 실서비스 충족 증거가 아니다. F가 없는 요구는 원본 캡처 증거를 꾸며 붙이지 않았다. F가 있더라도 같은 업무의 관찰이며, FE가 보완한 동작과 미관찰 정책은 위 흐름별 경계·요구 본문을 따른다. 각 행에서 입력·상태·권한·저장/취소의 기능명세 초안으로 이동할 수 있다. [5단계 상세 설계](DETAILED_DESIGN_PLAN.md)는 draft로 작성됐다. 여기의 화면 연결은 구현·검수 완료의 증거와 구분한다.

| 요구 ID | 현재 코드 또는 결정·기술 기준 | 관련 원본 F / 근거 수준 |
| --- | --- | --- |
| `REQ-PUB-001` | [index.tsx](<../../FE/user-web/src/pages/public/index.tsx>) · [hero-story.ts](<../../FE/user-web/src/features/public-web/model/hero-story.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-001) | F082 |
| `REQ-PUB-002` | [introduction-data.ts](<../../FE/user-web/src/features/public-introduction/data/introduction-data.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-002) | F064, F067, F091 |
| `REQ-PUB-003` | [commercial-data.ts](<../../FE/user-web/src/features/public-commercial/data/commercial-data.ts>) · [pricing-plans.tsx](<../../FE/user-web/src/features/public-commercial/components/pricing-plans.tsx>) · [index.tsx](<../../FE/user-web/src/pages/public-pending/index.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-003) | F089 |
| `REQ-PUB-004` | [index.tsx](<../../FE/user-web/src/pages/reviews/index.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-004) | F082, F110 |
| `REQ-PUB-005` | [article-catalog.ts](<../../FE/user-web/src/features/public-content/data/article-catalog.ts>) · [use-blog-search.ts](../../FE/user-web/src/features/public-content/hooks/use-blog-search.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-005) | F005, F006, F007 |
| `REQ-PUB-006` | [index.tsx](<../../FE/user-web/src/pages/help/index.tsx>) · [help-context.ts](<../../FE/user-web/src/features/public-help/data/help-context.ts>) · [use-help-search-form.ts](../../FE/user-web/src/features/public-help/hooks/use-help-search-form.ts) · [help-catalog.ts](../../FE/user-web/src/features/public-help/data/help-catalog.ts) · [help-index.tsx](../../FE/user-web/src/features/public-help/components/help-index.tsx) · [help-navigation.ts](../../FE/user-web/src/features/public-help/data/help-navigation.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-006) | F065, F066 |
| `REQ-PUB-007` | [index.tsx](<../../FE/user-web/src/pages/help/index.tsx>) · [help-context.ts](<../../FE/user-web/src/features/public-help/data/help-context.ts>) · [help-feedback.tsx](<../../FE/user-web/src/features/public-help/components/help-feedback.tsx>) · [help-provider.tsx](../../FE/user-web/src/features/public-help/components/help-provider.tsx) · [use-help-feedback.ts](../../FE/user-web/src/features/public-help/hooks/use-help-feedback.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-007) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-007) | F066 |
| `REQ-PUB-008` | [index.tsx](<../../FE/user-web/src/pages/support/index.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-008) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-008) | F024, F082 |
| `REQ-PUB-009` | [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-009) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-009) | F004, F018, F090, F132 |
| `REQ-PUB-010` | [template-catalog.ts](<../../FE/user-web/src/features/public-template/data/template-catalog.ts>) · [template-reader.ts](<../../FE/user-web/src/features/public-template/data/template-reader.ts>) · [use-template-search.ts](../../FE/user-web/src/features/public-template/hooks/use-template-search.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-010) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-010) | F055, F056, F069 |
| `REQ-PUB-011` | [template-catalog.ts](<../../FE/user-web/src/features/public-template/data/template-catalog.ts>) · [template-reader.ts](<../../FE/user-web/src/features/public-template/data/template-reader.ts>) · [invoice-downloads.tsx](../../FE/user-web/src/features/public-template/components/invoice-downloads.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-011) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-011) | F069 |
| `REQ-PUB-012` | [use-invoice-generator.ts](<../../FE/user-web/src/features/public-invoice/hooks/use-invoice-generator.ts>) · [index.tsx](<../../FE/user-web/src/pages/auth-boundary/index.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pub-012) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pub-012); [invoice-draft](../../FE/user-web/src/features/public-invoice/model/invoice-draft.ts) | F134 |
| `REQ-AUTH-001` | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [auth-validation.ts](../../FE/user-web/src/features/mock-auth/model/auth-validation.ts) · [use-signup.ts](../../FE/user-web/src/features/mock-auth/hooks/use-signup.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-auth-001) | F002, F086, F134 |
| `REQ-AUTH-002` | [가입 화면](../../FE/user-web/src/pages/signup/index.tsx) · [로그인 화면](../../FE/user-web/src/pages/login/index.tsx) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-auth-002) | 실제 버튼은 안내만 표시. F086은 Google 가입 대안 노출 참고, 실연동 근거 없음 |
| `REQ-AUTH-003` | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-auth-003) | F002, F083, F085, F117 |
| `REQ-AUTH-004` | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [확인](../../FE/user-web/src/features/mock-auth/hooks/use-email-verification.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-auth-004) | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 |
| `REQ-AUTH-005` | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [접수](../../FE/user-web/src/features/mock-auth/hooks/use-reset-request.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-auth-005) · [새 비밀번호 입력](../../FE/user-web/src/features/mock-auth/hooks/use-new-password.ts) | F084 |
| `REQ-AUTH-006` | [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [추가 확인](../../FE/user-web/src/features/mock-auth/hooks/use-two-factor.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-auth-006) | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 |
| `REQ-AUTH-007` | [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [index.tsx](<../../FE/user-web/src/pages/auth-boundary/index.tsx>) · [use-onboarding.ts](<../../FE/user-web/src/features/company-setup/hooks/use-onboarding.ts>) · [use-login.ts](<../../FE/user-web/src/features/mock-auth/hooks/use-login.ts>) · [use-two-factor.ts](<../../FE/user-web/src/features/mock-auth/hooks/use-two-factor.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-auth-007) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-auth-007) | F087 |
| `REQ-NAV-001` | [app-shell.tsx](<../../FE/user-web/src/app/layouts/app-shell.tsx>) · [account-menu.tsx](<../../FE/user-web/src/features/mock-auth/components/account-menu.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-nav-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-nav-001) · [계정 이름](../../FE/user-web/src/features/account-settings/data/profile-context.ts) | F003, F053 |
| `REQ-NAV-002` | [create-search-store.ts](<../../FE/user-web/src/features/global-search/data/create-search-store.ts>) · [use-search-dialog.ts](../../FE/user-web/src/features/global-search/hooks/use-search-dialog.ts) · [search-sources.ts](../../FE/user-web/src/features/global-search/data/search-sources.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-nav-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-nav-002) | F113 |
| `REQ-NAV-003` | [index.tsx](<../../FE/user-web/src/pages/setup-dashboard/index.tsx>) · [dashboard-tasks.tsx](<../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>) · [회사 상세](../../FE/user-web/src/features/company-settings/components/company-details-dialog.tsx) · [회사 편집](../../FE/user-web/src/features/company-settings/hooks/use-company-editor.ts) · [팀 조회](../../FE/user-web/src/features/team/hooks/use-team.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-nav-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-nav-003) | F038, F039, F040, F041, F054 |
| `REQ-NAV-004` | [router.tsx](<../../FE/user-web/src/app/router/router.tsx>) · [route-boundaries.tsx](<../../FE/user-web/src/app/router/route-boundaries.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-nav-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-nav-004) | F001 |
| `REQ-CLI-001` | [create-client-store.ts](<../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [new-client-dialog](<../../FE/user-web/src/features/clients/components/new-client-dialog.tsx>) · [use-client-creation](<../../FE/user-web/src/features/clients/hooks/use-client-creation.ts>) · [client-create-host](<../../FE/user-web/src/features/clients/components/client-create-host.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-cli-001) | F003 |
| `REQ-CLI-002` | [create-client-store.ts](<../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [client-list.tsx](<../../FE/user-web/src/features/clients/components/client-list.tsx>) · [client-avatar](<../../FE/user-web/src/features/clients/components/client-avatar.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-cli-002) · [5-5 파일 소비](../../FE/user-web/src/features/clients/components/client-list.tsx) | F019 |
| `REQ-CLI-003` | [client-detail.tsx](<../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [client-projects](<../../FE/user-web/src/features/projects/components/client-projects.tsx>) · [client-invoices](<../../FE/user-web/src/features/invoices/components/client-invoices.tsx>) · [invoice-balances](<../../FE/user-web/src/features/invoices/model/invoice-balances.ts>) · [client-forms](<../../FE/user-web/src/features/forms/components/client-forms.tsx>) · [use-client-form-sharing](<../../FE/user-web/src/features/forms/hooks/use-client-form-sharing.ts>) · [client-business-return](<../../FE/user-web/src/features/clients/components/client-business-return.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-cli-003) · [5-5 파일 소비](../../FE/user-web/src/features/clients/components/client-image-control.tsx) | F003, F021 |
| `REQ-CLI-004` | [client-edits.ts](<../../FE/user-web/src/features/clients/model/client-edits.ts>) · [client-tabs](<../../FE/user-web/src/features/clients/components/client-tabs.tsx>) · [client-field-definitions](<../../FE/user-web/src/features/clients/components/client-field-definitions.tsx>) · [client-field-values](<../../FE/user-web/src/features/clients/components/client-field-values.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-cli-004) · [고객 접근/저장](../../FE/user-web/src/features/clients/data/create-client-store.ts) | F019, F020 |
| `REQ-CLI-005` | [client-edits.ts](<../../FE/user-web/src/features/clients/model/client-edits.ts>) · [client-image-control](<../../FE/user-web/src/features/clients/components/client-image-control.tsx>) · [use-client-image-draft](<../../FE/user-web/src/features/clients/hooks/use-client-image-draft.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-cli-005) · [고객 접근/저장](../../FE/user-web/src/features/clients/data/create-client-store.ts) | F023 |
| `REQ-CLI-006` | [create-portal-store.ts](<../../FE/user-web/src/features/client-portal/data/create-portal-store.ts>) · [client-portal-tab.tsx](<../../FE/user-web/src/features/client-portal/components/client-portal-tab.tsx>) · [portal-header-dialog.tsx](<../../FE/user-web/src/features/client-portal/components/portal-header-dialog.tsx>) · [use-portal-settings.ts](<../../FE/user-web/src/features/client-portal/hooks/use-portal-settings.ts>) · [portal-preview.tsx](<../../FE/user-web/src/features/client-portal/components/portal-preview.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-cli-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-cli-006) | F019, F022 |
| `REQ-PRJ-001` | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [project-client-picker](<../../FE/user-web/src/features/projects/components/project-client-picker.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-prj-001) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts); [new-project-dialog](../../FE/user-web/src/features/projects/components/new-project-dialog.tsx); [new-client-dialog](../../FE/user-web/src/features/clients/components/new-client-dialog.tsx) | F021, F107 |
| `REQ-PRJ-002` | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-prj-002) | F002, F105, F109 |
| `REQ-PRJ-003` | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-prj-003) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) | F104, F108 |
| `REQ-PRJ-004` | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-prj-004) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) | F102, F106 |
| `REQ-PRJ-005` | [project-types.ts](<../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../FE/user-web/src/features/projects/model/project-edits.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-prj-005) · [프로젝트 접근/저장](../../FE/user-web/src/features/projects/data/create-project-store.ts) · [설정 입력](../../FE/user-web/src/features/projects/model/project-settings.ts) · [수동 시간 초기값](../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx) · [타이머 초기값](../../FE/user-web/src/features/time-tracking/data/create-time-store.ts) | F092, F102, F103 |
| `REQ-PRJ-006` | [project-tabs.ts](<../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../FE/user-web/src/features/projects/components/project-detail.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-prj-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-prj-006) | F021, F092 |
| `REQ-TSK-001` | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [담당자 검색](../../FE/user-web/src/features/tasks/components/task-assignee-picker.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-001) | F093 |
| `REQ-TSK-002` | [dashboard-tasks.tsx](<../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx>) · [task-board.tsx](<../../FE/user-web/src/features/tasks/components/task-board.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-002) · [5-5 파일 소비](../../FE/user-web/src/features/tasks/components/task-panel.tsx) | F002, F054, F128 |
| `REQ-TSK-003` | [task-panel.tsx](<../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [담당자 검색](../../FE/user-web/src/features/tasks/components/task-assignee-picker.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-003) · [수정/이동 제한](../../FE/user-web/src/features/tasks/data/create-task-store.ts) | F093 |
| `REQ-TSK-004` | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [담당자 검색](../../FE/user-web/src/features/tasks/components/task-assignee-picker.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-004) | F096, F100 |
| `REQ-TSK-005` | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-005) · [댓글 저장](../../FE/user-web/src/features/tasks/data/create-task-store.ts) | F094 |
| `REQ-TSK-006` | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [task-status-settings.tsx](<../../FE/user-web/src/features/tasks/components/task-status-settings.tsx>) · [task-status-values.ts](<../../FE/user-web/src/features/tasks/model/task-status-values.ts>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-006) | F101 |
| `REQ-TSK-007` | [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-007) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-007) · [TaskActions](../../FE/user-web/src/features/tasks/components/task-actions.tsx) | F097, F099 |
| `REQ-TSK-008` | [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../FE/user-web/src/features/task-template/model/template-values.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-008) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-008) · [5-5 파일 소비](../../FE/user-web/src/features/task-template/components/template-workspace.tsx) | F128, F130 |
| `REQ-TSK-009` | [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [create-template-store.ts](<../../FE/user-web/src/features/task-template/data/create-template-store.ts>) · [template-values.ts](<../../FE/user-web/src/features/task-template/model/template-values.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-009) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-009) · [항목 편집](../../FE/user-web/src/features/task-template/components/template-task-editor.tsx) · [하위](../../FE/user-web/src/features/task-template/components/template-subtasks.tsx) · [파일](../../FE/user-web/src/features/task-template/components/template-files.tsx) | F131 |
| `REQ-TSK-010` | [template-types.ts](<../../FE/user-web/src/features/task-template/model/template-types.ts>) · [task-panel.tsx](<../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tsk-010) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tsk-010) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [task-types.ts](<../../FE/user-web/src/features/tasks/model/task-types.ts>) · [5-5 파일 소비](../../FE/user-web/src/features/tasks/data/create-task-store.ts) · [적용](../../FE/user-web/src/features/task-template/components/template-apply-host.tsx) · [두 원본 비교](../../FE/user-web/src/features/task-template/data/apply-task-template.ts) · [결과 이동](../../FE/user-web/src/features/tasks/components/task-batch-feedback.tsx) · [링크 조건](../../FE/user-web/src/features/tasks/components/task-board.tsx) · [권한·집합 경합 사례](../../FE/user-web/src/features/task-template/data/template-application.test.ts) · [store 발행 범위](../../FE/user-web/src/features/projects/data/create-project-store.ts) · [직접 진입과 회귀 조건](EXECUTION_PLAN.md#stage5-11-review-20261226) | F129 |
| `REQ-TIM-001` | [time-types.ts](<../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [project-settings.ts](<../../FE/user-web/src/features/projects/model/project-settings.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tim-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tim-001) · [수동 초기값](../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx) · [프로젝트 변경/요율](../../FE/user-web/src/features/time-tracking/components/manual-time-form.tsx) | F095 |
| `REQ-TIM-002` | [timer-fields.tsx](<../../FE/user-web/src/features/time-tracking/components/timer-fields.tsx>) · [time-types.ts](<../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [project-settings.ts](<../../FE/user-web/src/features/projects/model/project-settings.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tim-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tim-002) | F098, F125 |
| `REQ-TIM-003` | [time-report.ts](<../../FE/user-web/src/features/time-tracking/model/time-report.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tim-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tim-003) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) | F133 |
| `REQ-TIM-004` | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [use-invoice-creation](<../../FE/user-web/src/features/invoices/hooks/use-invoice-creation.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-tim-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-tim-004); [time-entries](../../FE/user-web/src/features/time-tracking/components/time-entries.tsx); [project-time-panel](../../FE/user-web/src/features/projects/components/project-time-panel.tsx); [invoice-time-adapter](../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts) | F072, F133 |
| `REQ-SVC-001` | [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-svc-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-svc-001) | F073, F114 |
| `REQ-SVC-002` | [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) · [service-values.ts](<../../FE/user-web/src/features/services/model/service-values.ts>) · [create-service-store.ts](<../../FE/user-web/src/features/services/data/create-service-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-svc-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-svc-002) | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 |
| `REQ-SVC-003` | [service-types.ts](<../../FE/user-web/src/features/services/model/service-types.ts>) · [create-service-store.ts](<../../FE/user-web/src/features/services/data/create-service-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-svc-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-svc-003) | F115 |
| `REQ-PRO-001` | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [proposal-create](<../../FE/user-web/src/features/proposals/components/proposal-create.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pro-001) | F030 |
| `REQ-PRO-002` | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pro-002) | F030 |
| `REQ-PRO-003` | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pro-003); [proposal-style](../../FE/user-web/src/features/proposals/model/proposal-style.ts) | F032, F034 |
| `REQ-PRO-004` | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pro-004); [proposal-delivery](../../FE/user-web/src/features/proposals/model/proposal-delivery.ts) · [5-5 파일 소비](../../FE/user-web/src/features/proposals/components/proposal-send.tsx) | F036 |
| `REQ-PRO-005` | [proposal-types.ts](<../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pro-005); [proposal-delivery](../../FE/user-web/src/features/proposals/model/proposal-delivery.ts); [proposal-actions](../../FE/user-web/src/features/proposals/components/proposal-actions.tsx) | F031, F035, F037 |
| `REQ-PRO-006` | [proposal-automation.ts](<../../FE/user-web/src/features/proposals/model/proposal-automation.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-pro-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-pro-006); [proposal-automation-settings](../../FE/user-web/src/features/proposals/components/proposal-automation-settings.tsx); [use-proposal-automation](../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts) | F033 · [설정 확인](#proposal-fe-5-15) |
| `REQ-CON-001` | [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [contract-wizard](<../../FE/user-web/src/features/contracts/components/contract-wizard.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-con-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-con-001) · [기본 조건/첨부](../../FE/user-web/src/features/contracts/model/contract-basics.ts) · [5-16 화면 대조](#contract-fe-5-16) | F026 |
| `REQ-CON-002` | [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [contract-payment.ts](<../../FE/user-web/src/features/contracts/model/contract-payment.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-con-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-con-002) · [5-16 화면 대조](#contract-fe-5-16) | F026 |
| `REQ-CON-003` | [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../FE/user-web/src/features/contracts/data/create-contract-store.ts>) · [contract-list.tsx](../../FE/user-web/src/features/contracts/components/contract-list.tsx) · [use-contract-search.ts](../../FE/user-web/src/features/contracts/hooks/use-contract-search.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-con-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-con-003) · [5-5 파일 소비](../../FE/user-web/src/features/contracts/components/contract-editor.tsx) · [5-16 화면 대조](#contract-fe-5-16) | F026, F027, F028 |
| `REQ-CON-004` | [contract-types.ts](<../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../FE/user-web/src/features/contracts/data/create-contract-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-con-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-con-004) · [5-16 화면 대조](#contract-fe-5-16) | F029 |
| `REQ-INV-001` | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-list.tsx](../../FE/user-web/src/features/invoices/components/invoice-list.tsx) · [invoice-values.ts](../../FE/user-web/src/features/invoices/model/invoice-values.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-001) | F070 |
| `REQ-INV-002` | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [invoice-document.ts](<../../FE/user-web/src/features/invoices/model/invoice-document.ts>) · [use-invoice-creation](<../../FE/user-web/src/features/invoices/hooks/use-invoice-creation.ts>) · [invoice-create](<../../FE/user-web/src/features/invoices/components/invoice-create.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-002) | F071 |
| `REQ-INV-003` | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [create-invoice-store.ts](<../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-003) · [금액/항목 검증](../../FE/user-web/src/features/invoices/model/invoice-content.ts) | F073, F074 |
| `REQ-INV-004` | [invoice-time-editor.tsx](<../../FE/user-web/src/features/invoices/components/invoice-time-editor.tsx>) · [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-004) · [시간 수량/금액](../../FE/user-web/src/features/invoices/model/invoice-time.ts); [invoice-time-adapter](../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts) | F072 |
| `REQ-INV-005` | [invoice-types.ts](<../../FE/user-web/src/features/invoices/model/invoice-types.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-005); [invoice-values](../../FE/user-web/src/features/invoices/model/invoice-values.ts); [invoice-workspace](../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx) · [기본값](../../FE/user-web/src/features/invoices/components/invoice-defaults.tsx) · [설정](../../FE/user-web/src/features/invoices/components/invoice-settings.tsx) · [표본](../../FE/user-web/src/features/invoices/components/invoice-preview.tsx) · [편집 수명](../../FE/user-web/src/features/invoices/hooks/use-invoice-editor.ts) · [저장·복사](../../FE/user-web/src/features/invoices/data/create-invoice-store.ts) · [5-18 대조](EXECUTION_PLAN.md#stage5-18-draft-20261227) · [별도 검토](EXECUTION_PLAN.md#stage5-18-review-20261227) | F070, F080, F081 |
| `REQ-INV-006` | [미리보기](../../FE/user-web/src/features/invoices/components/invoice-customer-preview.tsx) · [미리보기 이동](../../FE/user-web/src/features/invoices/hooks/use-invoice-preview-share.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-006) | F076 |
| `REQ-INV-007` | [invoice-delivery.ts](<../../FE/user-web/src/features/invoices/model/invoice-delivery.ts>) · [use-invoice-delivery](<../../FE/user-web/src/features/invoices/hooks/use-invoice-delivery.ts>) · [invoice-delivery-adapter](<../../FE/user-web/src/features/invoices/data/invoice-delivery-adapter.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-007) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-007) | F075 |
| `REQ-INV-008` | [invoice-receipt.ts](<../../FE/user-web/src/features/invoices/model/invoice-receipt.ts>) · [invoice-receipt-adapter.ts](<../../FE/user-web/src/features/invoices/data/invoice-receipt-adapter.ts>) · [invoice-document.ts](<../../FE/user-web/src/features/invoices/model/invoice-document.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-008) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-008) | F077 |
| `REQ-INV-009` | [payment-types.ts](<../../FE/user-web/src/features/invoices/model/payment-types.ts>) · [create-invoice-payment-store.ts](<../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-inv-009) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-inv-009) | F078, F079 |
| `REQ-FRM-001` | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [form-workspace.tsx](../../FE/user-web/src/features/forms/components/form-workspace.tsx) · [form-catalog.ts](../../FE/user-web/src/features/forms/model/form-catalog.ts) · [form-template-browser.tsx](../../FE/user-web/src/features/forms/components/form-template-browser.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-frm-001) | F049, F050, F051, F052, F057 |
| `REQ-FRM-002` | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-frm-002) · [질문 타입/한도](../../FE/user-web/src/features/forms/model/form-editing.ts) | F058, F062 |
| `REQ-FRM-003` | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-frm-003) · [설정/이미지 검증](../../FE/user-web/src/features/forms/model/form-settings.ts) | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 |
| `REQ-FRM-004` | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-frm-004); [use-form-publication](../../FE/user-web/src/features/forms/hooks/use-form-publication.ts) | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 |
| `REQ-FRM-005` | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../FE/user-web/src/features/forms/model/form-sharing.ts>) · [form-share](<../../FE/user-web/src/features/forms/components/form-share.tsx>) · [use-form-share](<../../FE/user-web/src/features/forms/hooks/use-form-share.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-frm-005) | F063 |
| `REQ-FRM-006` | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-responses.tsx](../../FE/user-web/src/features/forms/components/form-responses.tsx) · [use-form-response-navigation.ts](../../FE/user-web/src/features/forms/hooks/use-form-response-navigation.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-frm-006) | F057, F059, F061 |
| `REQ-FRM-007` | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-007) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-frm-007) · [타입별 제출 검증](../../FE/user-web/src/features/forms/model/form-response.ts) · [방문·접수 확인과 취소](../../FE/user-web/src/features/forms/hooks/use-form-response.ts) · [공개·임시 파일](../../FE/user-web/src/features/forms/components/form-answer-input.tsx) · [제출 자격 인계](COMMON/API-SPEC/ASSET_API.md#submission) | F060 |
| `REQ-FRM-008` | [form-types.ts](<../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-frm-008) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-frm-008) | 현재 FE 보완/목 경계 근거; 직접 대응 원본 F 없음 |
| `REQ-SCH-001` | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [use-calendar-connection.ts](<../../FE/user-web/src/features/scheduling/hooks/use-calendar-connection.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sch-001) | F042, F047 |
| `REQ-SCH-002` | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [use-event-editor.ts](<../../FE/user-web/src/features/scheduling/hooks/use-event-editor.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sch-002) · [유형/가용 시간 검증](../../FE/user-web/src/features/scheduling/model/event-draft.ts) | F043, F045, F046, F111 |
| `REQ-SCH-003` | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [use-availability-calendars.ts](<../../FE/user-web/src/features/scheduling/hooks/use-availability-calendars.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sch-003) · [유형/가용 시간 검증](../../FE/user-web/src/features/scheduling/model/event-draft.ts) · [고급 시간/알림 검증](../../FE/user-web/src/features/scheduling/model/event-settings.ts) | F044, F047 |
| `REQ-SCH-004` | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sch-004) | F046, F112 |
| `REQ-SCH-005` | [create-scheduling-store.ts](<../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sch-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sch-005) · [공개 주소 정규화](../../FE/user-web/src/features/scheduling/hooks/use-public-booking.ts) | F048 |
| `REQ-LED-001` | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-led-001) | F008, F012 |
| `REQ-LED-002` | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-led-002) | F008, F015, F041 |
| `REQ-LED-003` | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [expense-commands.ts](<../../FE/user-web/src/features/bookkeeping/data/expense-commands.ts>) · [expense-values.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-led-003) · [5-5 파일 소비](../../FE/user-web/src/features/bookkeeping/components/expense-detail.tsx) · [expense-editor.tsx](<../../FE/user-web/src/features/bookkeeping/components/expense-editor.tsx>) · [use-expense-draft.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-expense-draft.ts>) · [use-expense-image.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-expense-image.ts>) · [expense-create-host.tsx](<../../FE/user-web/src/features/bookkeeping/components/expense-create-host.tsx>) · [expense-store.test.ts](<../../FE/user-web/src/features/bookkeeping/data/expense-store.test.ts>) · [bookkeeping-expense-image.test.tsx](<../../FE/user-web/src/pages/bookkeeping-expense-image.test.tsx>) · [bookkeeping-expense-lifetime.test.tsx](<../../FE/user-web/src/pages/bookkeeping-expense-lifetime.test.tsx>) · [5-26 경로](EXECUTION_PLAN.md#stage5-26-write) · [별도 검토](EXECUTION_PLAN.md#stage5-26-review) | F008, F010, F011 |
| `REQ-LED-004` | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-led-004) · [LedgerCategories](<../../FE/user-web/src/features/bookkeeping/components/ledger-categories.tsx>) · [분류 검증](../../FE/user-web/src/features/bookkeeping/model/bookkeeping-values.ts) · [category-editor.tsx](<../../FE/user-web/src/features/bookkeeping/components/category-editor.tsx>) · [use-category-draft.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-category-draft.ts>) · [bookkeeping-store.test.ts](<../../FE/user-web/src/features/bookkeeping/data/bookkeeping-store.test.ts>) · [bookkeeping-lifetime.test.tsx](<../../FE/user-web/src/pages/bookkeeping-lifetime.test.tsx>) · [5-26 경로](EXECUTION_PLAN.md#stage5-26-write) · [별도 검토](EXECUTION_PLAN.md#stage5-26-review) | F008, F009 |
| `REQ-LED-005` | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [bulk-expense-commands.ts](<../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts>) · [expense-values.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-values.ts>) · [use-expense-filters](<../../FE/user-web/src/features/bookkeeping/hooks/use-expense-filters.ts>) · [expense-filters](<../../FE/user-web/src/features/bookkeeping/components/expense-filters.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-led-005) · [use-expense-selection.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-expense-selection.ts>) · [use-bulk-expense-draft.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-bulk-expense-draft.ts>) · [bulk-expense-editor.tsx](<../../FE/user-web/src/features/bookkeeping/components/bulk-expense-editor.tsx>) · [bulk-expense-store.test.ts](<../../FE/user-web/src/features/bookkeeping/data/bulk-expense-store.test.ts>) · [expense-filters.test.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-filters.test.ts>) · [bookkeeping-bulk-lifetime.test.tsx](<../../FE/user-web/src/pages/bookkeeping-bulk-lifetime.test.tsx>) · [5-26 경로](EXECUTION_PLAN.md#stage5-26-write) · [별도 검토](EXECUTION_PLAN.md#stage5-26-review) | F013, F017 |
| `REQ-LED-006` | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [use-expense-export.ts](<../../FE/user-web/src/features/bookkeeping/hooks/use-expense-export.ts>) · [expense-export-dialog.tsx](<../../FE/user-web/src/features/bookkeeping/components/expense-export-dialog.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-led-006) · [내보내기](../../FE/user-web/src/features/bookkeeping/model/expense-export.ts) · [준비·읽기](../../FE/user-web/src/features/bookkeeping/data/expense-export-commands.ts) · [설정의 이동 링크](../../FE/user-web/src/pages/integrations/index.tsx) · [전체 결과](../../FE/user-web/src/features/bookkeeping/model/expense-filters.ts) | F016 |
| `REQ-LED-007` | [expense-csv.ts](<../../FE/user-web/src/features/bookkeeping/model/expense-csv.ts>) · [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-007) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-led-007); [read-expense-csv](../../FE/user-web/src/features/bookkeeping/model/read-expense-csv.ts) · [반입 화면](../../FE/user-web/src/features/bookkeeping/components/expense-import-panel.tsx) · [반입 수명](../../FE/user-web/src/features/bookkeeping/hooks/use-expense-import.ts) · [확정·결과](../../FE/user-web/src/features/bookkeeping/data/expense-import-commands.ts) · [연동 진입](../../FE/user-web/src/pages/integrations/index.tsx) · [연결 안내](../../FE/user-web/src/features/bookkeeping/components/bank-connection-workspace.tsx) · [열 선택](../../FE/user-web/src/features/bookkeeping/components/expense-import-mapping.tsx) | F122 |
| `REQ-LED-008` | [create-bookkeeping-store.ts](<../../FE/user-web/src/features/bookkeeping/data/create-bookkeeping-store.ts>) · [use-bank-connection.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-bank-connection.ts) · [bank-connection-dialog.tsx](../../FE/user-web/src/features/bookkeeping/components/bank-connection-dialog.tsx) · [bank-connection-commands.ts](../../FE/user-web/src/features/bookkeeping/data/bank-connection-commands.ts) · [bookkeeping-bank.test.tsx](../../FE/user-web/src/pages/bookkeeping-bank.test.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-led-008) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-led-008) | F014 |
| `REQ-SET-001` | [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../FE/user-web/src/features/company-settings/model/settings-types.ts>) · [index.tsx](<../../FE/user-web/src/pages/company-settings/index.tsx>) · [use-company-logo.ts](<../../FE/user-web/src/features/company-settings/hooks/use-company-logo.ts>) · [use-company-editor.ts](<../../FE/user-web/src/features/company-settings/hooks/use-company-editor.ts>) · [address-editor.tsx](<../../FE/user-web/src/features/company-settings/components/address-editor.tsx>) · [company-details-dialog.tsx](<../../FE/user-web/src/features/company-settings/components/company-details-dialog.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-set-001) | F039, F040, F116 |
| `REQ-SET-002` | [branding-types.ts](<../../FE/user-web/src/features/document-branding/model/branding-types.ts>) · [use-branding-editor.ts](<../../FE/user-web/src/features/document-branding/hooks/use-branding-editor.ts>) · [create-proposal-store.ts](<../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [create-contract-store.ts](<../../FE/user-web/src/features/contracts/data/create-contract-store.ts>) · [create-invoice-store.ts](<../../FE/user-web/src/features/invoices/data/create-invoice-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-set-002) · [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) | F074, F116, F119 |
| `REQ-SET-003` | [create-company-store.ts](<../../FE/user-web/src/features/company-setup/data/create-company-store.ts>) · [settings-types.ts](<../../FE/user-web/src/features/company-settings/model/settings-types.ts>) · [company-settings](<../../FE/user-web/src/pages/company-settings/index.tsx>) · [public-profile](<../../FE/user-web/src/pages/public-profile/index.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-set-003) | F118 |
| `REQ-SET-004` | [profile-types.ts](<../../FE/user-web/src/features/account-settings/model/profile-types.ts>) · [create-profile-store.ts](<../../FE/user-web/src/features/account-settings/data/create-profile-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-set-004) · [이름 소비](../../FE/user-web/src/features/account-settings/data/profile-context.ts) · [사진 판독](../../FE/user-web/src/features/account-settings/components/profile-photo.tsx) · [프로필 저장](../../FE/user-web/src/features/account-settings/hooks/use-profile-editor.ts) · [공간 진입](../../FE/user-web/src/app/router/route-boundaries.tsx) · [계정 메뉴](../../FE/user-web/src/features/mock-auth/components/account-menu.tsx) · [구독 이름 초기값](../../FE/user-web/src/features/product-subscription/components/subscription-checkout.tsx) | F116, F124 |
| `REQ-SET-005` | [create-notification-store.ts](<../../FE/user-web/src/features/account-settings/data/create-notification-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-set-005) · [모의 권한 창](../../FE/user-web/src/features/account-settings/components/desktop-notifications.tsx) · [분·boolean](../../FE/user-web/src/features/account-settings/model/notification-types.ts) · [의도·조회](../../FE/user-web/src/features/account-settings/hooks/use-notification-editor.ts) · [저장 후 이동](../../FE/user-web/src/features/account-settings/components/notification-form.tsx) · [한 번 안내](../../FE/user-web/src/features/account-settings/hooks/use-notification-notice.ts) · [진입별 조회 구분](../../FE/user-web/src/features/account-settings/data/account-keys.ts) · [별칭 복귀](../../FE/user-web/src/pages/account-settings/index.tsx) | F116, F120 |
| `REQ-SET-006` | [client-mode-panel.tsx](<../../FE/user-web/src/features/account-settings/components/client-mode-panel.tsx>) · [client-mode/index.tsx](../../FE/user-web/src/pages/client-mode/index.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-set-006) | F116, F121 |
| `REQ-SET-007` | [account-deletion-types.ts](<../../FE/user-web/src/features/mock-auth/model/account-deletion-types.ts>) · [본인 확인](../../FE/user-web/src/features/account-settings/hooks/use-account-deletion.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-007) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-set-007) | F117 |
| `REQ-SET-008` | [index.tsx](<../../FE/user-web/src/pages/integrations/index.tsx>) · [expense-import-panel.tsx](../../FE/user-web/src/features/bookkeeping/components/expense-import-panel.tsx) · [bookkeeping-workspace.tsx](../../FE/user-web/src/features/bookkeeping/components/bookkeeping-workspace.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-set-008) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-set-008) | F116, F122 |
| `REQ-TEAM-001` | [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [프로젝트 팀원](../../FE/user-web/src/features/projects/hooks/use-project-members.ts) · [대기 초대 열기](../../FE/user-web/src/features/team/components/team-table.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-team-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-team-001) | F068, F116 |
| `REQ-TEAM-002` | [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-team-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-team-002) | F068 |
| `REQ-TEAM-003` | [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [수락 hook](../../FE/user-web/src/features/invitations/hooks/use-invitation.ts) · [초대 경계](../../FE/user-web/src/app/router/route-boundaries.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-team-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-team-003) | F002 |
| `REQ-TEAM-004` | [team-row-menu.tsx](<../../FE/user-web/src/features/team/components/team-row-menu.tsx>) · [create-team-store.ts](<../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-team-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-team-004) · [create-task-store.ts](<../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) | F123 |
| `REQ-SUB-001` | [subscription.ts](<../../FE/user-web/src/features/product-subscription/model/subscription.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sub-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sub-001) · [본인 이름 초기값](../../FE/user-web/src/features/product-subscription/components/subscription-checkout.tsx) · [카드 로컬 검증](../../FE/user-web/src/features/product-subscription/model/card-input.ts) · [5-28 호출·복귀](COMMON/API-SPEC/SUBSCRIPTION_API.md#lifetime) | F126 |
| `REQ-SUB-002` | [subscription.ts](<../../FE/user-web/src/features/product-subscription/model/subscription.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sub-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sub-002) · [5-28 호출·복귀](COMMON/API-SPEC/SUBSCRIPTION_API.md#lifetime) | F116, F126 |
| `REQ-SUB-003` | [cancellation.ts](<../../FE/user-web/src/features/product-subscription/model/cancellation.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sub-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sub-003) · [5-28 호출·복귀](COMMON/API-SPEC/SUBSCRIPTION_API.md#lifetime) | F127 |
| `REQ-SUB-004` | [cancellation.ts](<../../FE/user-web/src/features/product-subscription/model/cancellation.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-sub-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-sub-004) · [5-28 호출·복귀](COMMON/API-SPEC/SUBSCRIPTION_API.md#lifetime) | F127 |
| `REQ-BEN-001` | [referral-source.ts](<../../FE/user-web/src/features/referral/data/referral-source.ts>) · [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>) · [referral/index.tsx](../../FE/user-web/src/pages/referral/index.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-ben-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-ben-001) | F025 |
| `REQ-BEN-002` | [referral-source.ts](<../../FE/user-web/src/features/referral/data/referral-source.ts>) · [추천 도착](<../../FE/user-web/src/pages/referral/index.tsx>) · [제휴](<../../FE/user-web/src/features/public-company/components/affiliate-content.tsx>) · [company-destinations.ts](<../../FE/user-web/src/features/public-company/data/company-destinations.ts>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-ben-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-ben-002) | F004 |
| `REQ-BEN-003` | [perks-source.ts](<../../FE/user-web/src/features/perks/data/perks-source.ts>) · [perks/index.tsx](../../FE/user-web/src/pages/perks/index.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-ben-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-ben-003) | F088 |
| `REQ-ADM-001` | [auth-provider.tsx](<../../FE/admin-web/src/features/auth/auth-provider.tsx>) · [me.controller.ts](<../../BE/src/modules/auth/presentation/http/me.controller.ts>) · [login/index.tsx](../../FE/admin-web/src/pages/login/index.tsx) · [admin-api-client.ts](../../FE/admin-web/src/lib/admin-api-client.ts) · [admin-auth-api.ts](../../FE/admin-web/src/features/auth/api/admin-auth-api.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-adm-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-adm-001) | 기존 Admin/BE 코드; Bonsai User Web 원본·TG 사용자 검수 밖 |
| `REQ-ADM-002` | [auth-provider.tsx](<../../FE/admin-web/src/features/auth/auth-provider.tsx>) · [me.controller.ts](<../../BE/src/modules/auth/presentation/http/me.controller.ts>) · [protected-admin-route.tsx](../../FE/admin-web/src/features/auth/protected-admin-route.tsx) · [login/index.tsx](../../FE/admin-web/src/pages/login/index.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-adm-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-adm-002) | 기존 Admin/BE 코드; Bonsai User Web 원본·TG 사용자 검수 밖 |
| `REQ-QUA-001` | [026_uxui_toss_clarity_simplicity.md](<../../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md>) · [locale-provider.tsx](<../../FE/user-web/src/lib/i18n/locale-provider.tsx>) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-001) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-001) · [locale.ts](<../../FE/user-web/src/lib/i18n/locale.ts>) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-002` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [use-bookkeeping-mutation.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-bookkeeping-mutation.ts) · [use-expense-import.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-expense-import.ts) · [auth-provider.tsx](../../FE/admin-web/src/features/auth/auth-provider.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-002) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-002) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-003` | [app-providers.tsx](<../../FE/user-web/src/app/providers/app-providers.tsx>) · [README.md](<../../TODO/SERVICE_IMPLEMENTATION_PLAN/README.md>) · [create-preview-runtime.ts](../../FE/user-web/src/mocks/create-preview-runtime.ts) · [query-scope.tsx](../../FE/user-web/src/app/providers/query-scope.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-003) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-003) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-004` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [route-boundaries.tsx](../../FE/user-web/src/app/router/route-boundaries.tsx) · [search-sources.ts](../../FE/user-web/src/features/global-search/data/search-sources.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-004) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-004) · [preview-types.ts](<../../FE/user-web/src/features/preview/model/preview-types.ts>) · [team-types.ts](<../../FE/user-web/src/features/team/model/team-types.ts>) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-005` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [bulk-expense-commands.ts](../../FE/user-web/src/features/bookkeeping/data/bulk-expense-commands.ts) · [expense-import-commands.ts](../../FE/user-web/src/features/bookkeeping/data/expense-import-commands.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-005) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-005); [new-project-dialog](../../FE/user-web/src/features/projects/components/new-project-dialog.tsx); [use-proposal-automation](../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts); [use-form-publication](../../FE/user-web/src/features/forms/hooks/use-form-publication.ts) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-006` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [invoice-draft.ts](../../FE/user-web/src/features/public-invoice/model/invoice-draft.ts) · [invoice-time.ts](../../FE/user-web/src/features/invoices/model/invoice-time.ts) · [booking-time.ts](../../FE/user-web/src/features/scheduling/model/booking-time.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-006) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-006) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-007` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [use-interaction-composition.ts](../../FE/user-web/src/lib/use-interaction-composition.ts) · [dialog.tsx](../../FE/user-web/src/components/ui/dialog.tsx) · [accessibility-audit.test.tsx](../../FE/user-web/src/app/router/accessibility-audit.test.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-007) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-007) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-008` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [admin-api-client.ts](../../FE/admin-web/src/lib/admin-api-client.ts) · [subscription-checkout.tsx](../../FE/user-web/src/features/product-subscription/components/subscription-checkout.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-008) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-008) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-009` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [use-invoice-generator.ts](../../FE/user-web/src/features/public-invoice/hooks/use-invoice-generator.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-009) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-009) · [5-5 파일 소비](../../FE/user-web/src/lib/use-object-url.ts) | F011; 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-010` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [query-scope.tsx](../../FE/user-web/src/app/providers/query-scope.tsx) · [use-expense-export.ts](../../FE/user-web/src/features/bookkeeping/hooks/use-expense-export.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-010) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-010) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-011` | [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [ENGINEERING_REVIEW_CHECKLIST.md](<../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/ENGINEERING_REVIEW_CHECKLIST.md>) · [use-calendar-connection.ts](../../FE/user-web/src/features/scheduling/hooks/use-calendar-connection.ts) · [use-subscription.ts](../../FE/user-web/src/features/product-subscription/hooks/use-subscription.ts) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-011) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-011) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |
| `REQ-QUA-012` | [000_확정_결정.md](<../../AGENT/PM_AGENT/DECISIONS/000_확정_결정.md>) · [DECISIONS-AND-BLOCKERS.md](<../../TODO/TOSS_UXUI_PLAN/DECISIONS-AND-BLOCKERS.md>) · [pricing-plans.tsx](../../FE/user-web/src/features/public-commercial/components/pricing-plans.tsx) · [invoice-downloads.tsx](../../FE/user-web/src/features/public-template/components/invoice-downloads.tsx) · [perks-panel.tsx](../../FE/user-web/src/features/perks/components/perks-panel.tsx) · [기능명세](FUNCTIONAL_SPEC.md#fn-req-qua-012) · [데이터 관계](DATA_RELATIONSHIPS.md#data-req-qua-012) | 사용자/기술 기준에서 도출한 품질 목표; 구현 보장 아님 |

## 현재 요구에 자동 추가하지 않는 항목

- 임시 preview의 범용 list/detail/rename/shared와 Reset·시나리오는 실행/검증 기반이다. 별도 고객용 기능으로 승격하지 않는다.
- 소스가 없는 옛 CRM Object/List/View·AI/meeting-note 등의 폴더명은 구현 기능 수가 아니다. 기존 BE 범용 기능은 [BE 대응](EXISTING_BACKEND.md)에서 재사용 후보로 보존한다.
- Deals·견적·예측·리소스/휴가·고객 수락/서명·예약 확정·자동화 실행·반복 발행·은행 동기화·환불·실제 고객 포털은 원본/기존 BP에 있더라도 현행 성공 UI와 구분한다. Q-011~025에서 추가 범위를 결정한다.
- 문서 대조·보완 후 재검토와 FE 기준 채택을 마쳤다. 이번에 브라우저/제품 동작 검증을 다시 한 것은 아니며 외부 실행 조건은 해당 후속 단계에서 확인한다.

<a id="operation-boundaries"></a>
## 2차 검토: 실제 조작에서 요구로 확인한 경계

파일/경로의 존재만으로 기능을 세지 않고, 버튼·명령의 입력 대상과 저장 제한을 요구에 대조했다. 아래는 2차 검토에서 보완한 연결이며 전체 기능 목록을 대체하지 않는다. 상세 상태 전이 명세나 API 설계는 작성하지 않았다. 소스 읽기 결과이며 브라우저 재현 결과가 아니다.

| 업무 조작 | 현재 코드에서 확인한 경계 | 보완 요구·미결 |
| --- | --- | --- |
| 고객 탐색 | 검색/정렬·태그 표시. 필터는 안내, 다중 선택 없음 | REQ-CLI-002 · Q-006·Q-025 |
| 할 일 조회·상태 설정 | 보드와 요약 목록을 구분. Owner가 이름/색상을 수정하고 Done 마지막 고정, 앞의 두 상태만 순서 교환 | REQ-TSK-002, REQ-TSK-006 · Q-008·Q-025 |
| 시간 기록·회사 담당자·도움말 평가 | 다른 가입 팀원 수동 기록은 Owner만 허용. 회사 담당자 선택은 읽기 전용. 평가 취소는 저장 진행 중 | REQ-TIM-001, REQ-SET-001, REQ-PUB-007 · Q-003·Q-005·Q-009 |
| 제안·계약 변경 | 제안 항목/스타일은 미보관 Drafted, Sent에서 내부 수락. 계약 작성자만 초안 서명하고 Finalized는 읽기 전용 | REQ-PRO-002, REQ-PRO-003, REQ-PRO-005, REQ-CON-003, REQ-CON-004 · Q-011·Q-012 |
| 청구 내용·발송·입금 | 미입금 초안만 내용 수정, 저장 첨부/문서 버전으로 발송 이력 보존. 예약 취소 전 입금/재발송 및 입금 후 재발송 제한, 입금 메모/알림은 로컬 의도 | REQ-INV-003, REQ-INV-007, REQ-INV-008 · Q-013·Q-014·Q-015·Q-022 |
| 온라인 수납 연결 | 가상 확인/재전송, 시도 취소와 기존 연결 해제 구분, 카드 비활성은 청구/구독 삭제가 아님 | REQ-INV-009 · Q-003·Q-004·Q-005·Q-014·Q-027 |
| 폼 공유·제출·삭제 | 공유 문맥으로만 고객/프로젝트 연결, 자동 고객 생성 없음. 최신 게시본 확인, 링크 소지와 본인 확인 분리, 응답 삭제 후 중복 방지 기록 보존 | REQ-FRM-005, REQ-FRM-006, REQ-FRM-007, REQ-FRM-008 · Q-003·Q-004·Q-005·Q-016·Q-026·Q-027 |
| 비용 개별·일괄 변경 | 청구/상환 완료 수정 금지, 일괄은 분류/개인 여부만 원자 변경. 개인 전환 시 개별은 연결 해제·일괄은 연결 유지 | REQ-LED-003, REQ-LED-005 · Q-018: 경로별 차이의 최종 정책 미결 |

추가 제한의 소스는 위 요구 역색인에 직접 연결했다. 원본 F013/019/063/077/101의 관찰 범위도 현행 경계와 구분했다. [2차 검토 기록](EXECUTION_PLAN.md#stage1-second-review-20261216)에서 보완 결과와 미결을 확인한다.

<a id="stage2-operation-review"></a>
## 2단계 전체 기능명세와의 재대조

검토 기준 HEAD는 `531bc1c4f2e14b6834f4fc7d3ac7e69accb55158`이며 위 1단계 작성 당시 HEAD/기록은 보존한다. 125개 요구↔기능명세의 코드 근거를 다시 대조하고, 새로 확인한 입력·권한·상태·저장/취소·오류 경계를 위 역색인에 보강했다.

[2단계 검토 결과](EXECUTION_PLAN.md#stage2-review-20261216)의 20개 영역 표는 전체 검토 범위를, S2-R01~11은 발견·보완 결과를 나타낸다. 요구·원본134개 flow·기존 G/TG 소유 연결은 유지한다. 원본 분석의 관찰/미수록과 현재 FE의 구현/목 경계를 구분하며 원본 이미지 전수 재열람이나 실행 검수 결과로 확대하지 않는다.

Q-018 개인 비용의 개별/일괄 연결 차이는 기존 미해결, Q-028 Admin 지연 응답은 이번 소스 검토에서 추가한 실행 미재현 위험이다. 둘 다 코드가 수정됐다고 표시하지 않는다. 5차 대조에서 Q-018의 당시 미해결은 두 경로를 통일할지에 한정한다. 현재 FE의 개별 해제·일괄 유지는 채택한 동작이며, Q-028의 실행 검증 잔여도 유지한다.

[3차 개별 대조 기록](EXECUTION_PLAN.md#stage2-third-review-20261216)에 요구125개별 조건과 근거 수준을 연결했다. 이번 변경13개는 명세/역색인에 실행 소스를 보강했고 기존 F/G/R/TG 매핑을 보존했다. 정적 import 연결과 기존 테스트 결과를 모든 화면 실행 증거로 확대하지 않는다.

<a id="projects-5-9"></a>
## 5-9 프로젝트 표시와 연결 소비 정정 · 2026-12-24

- [페이지 조합](../../FE/user-web/src/pages/projects/index.tsx) → [목 저장소](../../FE/user-web/src/features/projects/data/create-project-store.ts)·[목록 선택](../../FE/user-web/src/features/projects/model/project-view.ts)·[이동과 태그](../../FE/user-web/src/features/projects/model/project-edits.ts)·[설정](../../FE/user-web/src/features/projects/model/project-settings.ts). F102는 같은 제목을 바꾸는 PRJ-004 헤더와 PRJ-005 설정 모두에 연결했다. F108의 열 간 이동 관찰에 같은 열 순서를 덧씌우지 않는다. 후자는 현재 FE의 이동 명령과 전체 배열이 근거다.
- [일반 팀 탭](../../FE/user-web/src/features/projects/components/project-team-panel.tsx)의 현재 명단·초대 링크·제거 안내와 [협업 상세](../../FE/user-web/src/features/invitations/components/collaboration-project.tsx)의 제한 투영을 구분했다. [청구 시간](../../FE/user-web/src/features/invoices/components/project-timesheets.tsx)·[비용 요약](../../FE/user-web/src/features/bookkeeping/components/project-expense-summary.tsx)·[활동](../../FE/user-web/src/features/dashboard/components/dashboard-activity.tsx)은 프로젝트 단계와 별개다.
- [수동 기록](../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx)과 [타이머 입력](../../FE/user-web/src/features/time-tracking/components/timer-fields.tsx)은 프로젝트와 작업을 모두 읽는다. [미청구 대기 화면](../../FE/user-web/src/features/time-tracking/components/timer-tracker.tsx)은 목에서 프로젝트 내 기록을 읽어도 live 후보에서는 Time이 소유한다. [소비별 연결](COMMON/API-SPEC/PROJECT_API.md#api-project-01)과 [작성 기록](EXECUTION_PLAN.md#stage5-9-draft-20261224)에 반영했다.
- [TG08](../TOSS_UXUI_PLAN/TG08.md)·[TG09](../TOSS_UXUI_PLAN/TG09.md)·[TG10](../TOSS_UXUI_PLAN/TG10.md)의 구현과 [TG42](../TOSS_UXUI_PLAN/TG42.md)의 순서 2 고객·프로젝트 생성/취소·연결·복귀 기록을 구분한다. 당시 검수는 API·영속성·권한 경합의 실행 근거가 아니다.

- 5-9 별도 검토에서 `expense-editor`의 고객명 표시와 `expenseChoices`·`use-expense-filters`의 고객 ID 조건을 분리했다. `project-documents`의 보관 제안·계약 생성일, 목록의 프로젝트 필터, 시간 입력의 상태·기한과 동일 항목 재선택 조건도 각 소유 조회에 연결했다. 목의 직접 배열 접근과 live의 별도 HTTP·내부 조합은 [검토 기록](EXECUTION_PLAN.md#stage5-9-review-20261224)에서 구분한다. ProjectTimePanel과 useProjectMembers는 표시에 project를 사용하고, 수동 시간 신규 후보에만 time을 쓴다. taskStatusLabel의 고정 ID 번역과 변경된 이름 표시를 구분한다.

<a id="tasks-5-10"></a>
## 5-10 · 진입·저장·복귀 대조 보충

| 경로/코드 | 요구와 표시·쓰기 경계 |
| --- | --- |
| [AppShell](../../FE/user-web/src/app/layouts/app-shell.tsx)·[TaskHost](../../FE/user-web/src/features/tasks/components/task-host.tsx)·[TaskPanel](../../FE/user-web/src/features/tasks/components/task-panel.tsx) | NAV-003·PRJ-006·TSK-001~003. 대시보드 추가 링크, 프로젝트 개요·열·전역에서 task=new. 제목 Enter/저장/유효 선택으로 ID 확정, 기존 blur만 저장. 닫기와 실제 저장 결과 구분 |
| [보드](../../FE/user-web/src/features/tasks/components/task-board.tsx)·[대시보드](../../FE/user-web/src/features/tasks/components/dashboard-tasks.tsx)·[개요](../../FE/user-web/src/features/tasks/components/project-task-summary.tsx) | TSK-002·007. taskQ·taskProjectFilter·taskBucket·taskStage 보존, 보드 카드·DashboardTaskRow·상세 TaskActions의 Owner 정리, 대시보드 체크와 별도 요약. 링크 복사와 안내는 서버 명령 없음 |
| [편집](../../FE/user-web/src/features/tasks/hooks/use-task-editor.ts)·[하위](../../FE/user-web/src/features/tasks/components/subtask-row.tsx)·[활동](../../FE/user-web/src/features/tasks/components/task-activity-section.tsx) | TSK-003~005. useTaskEditor의 pending 중 변경 생략·성공 시 전체 대입, SubtaskRow의 비편집 최신 판본 조회, 목 전체 edit, 하위 제목과 선택의 합성, 자동 활동 역순·댓글 정순. 실연동의 필드·판본·결과 확인 차이는 [TASK](COMMON/API-SPEC/TASK_API.md#task-consumer) |
| [작업 저장소](../../FE/user-web/src/features/tasks/data/create-task-store.ts)·[시간 저장소](../../FE/user-web/src/features/time-tracking/data/create-time-store.ts) | TSK-002·007·010, TIM-001·002. 독립 적용 파일, 시간 패널, 프로젝트별 선택, 타이머 종료·저장 당시 제목. 정리 전 시간 조회는 없고 상세와 기존 시간 화면만 해당 원본을 읽는다. 원본 F095·098의 시간 진입과 달리 세부 저장·제한은 현재 코드 기준 |

원본 F002·054·093~101·128~129 및 G25~29·TG11~13의 관찰 범위와 [이번 정적 확인](EXECUTION_PLAN.md#stage5-10-draft-20261224)을 분리한다. 기존 개발자 브라우저 기록은 전체 사용자 검수나 서버 저장을 입증하지 않는다.

<a id="time-fe-5-12"></a>
## 5-12 · 시간 화면부터 결과 복구까지

| 근거 | 확인한 소비와 live 전환 |
| --- | --- |
| [app-shell.tsx](<../../FE/user-web/src/app/layouts/app-shell.tsx>) · [route-boundaries.tsx](<../../FE/user-web/src/app/router/route-boundaries.tsx>) · [time-entry-host.tsx](<../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [use-manual-time.ts](<../../FE/user-web/src/features/time-tracking/hooks/use-manual-time.ts>) | 전체·P·작업에서 선택 힌트를 받아 수동 입력한다. 숨은 메뉴와 /app/pending/time-tracking 별칭은 전역 보고 권한이 아니다. 입력일과 결과는 TIME-01, 확정은 02다. 창 취소의 이전 방문과 성공 replace, 송신 뒤 결과 확인을 구분한다 |
| [timer-tracker.tsx](<../../FE/user-web/src/features/time-tracking/components/timer-tracker.tsx>) · [task-timer.tsx](<../../FE/user-web/src/features/time-tracking/components/task-timer.tsx>) · [create-time-store.ts](<../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [time-store.test.ts](<../../FE/user-web/src/features/time-tracking/data/time-store.test.ts>) | 기기 실행과 프로젝트 append를 분리한다. 정리와 G76 계정 요청 복귀, 타이머 ID 재사용 및 지연 응답에 [전환 조건](COMMON/API-SPEC/TIME_API.md#time-fe)을 적용한다. 두 UI 모두 저장 중 폐기할 수 있다. 목 지연 취소를 실서버 rollback으로 확대하지 않는다 |
| [time-workspace.tsx](<../../FE/user-web/src/features/time-tracking/components/time-workspace.tsx>) · [time-entries.tsx](<../../FE/user-web/src/features/time-tracking/components/time-entries.tsx>) · [time-insights.tsx](<../../FE/user-web/src/features/time-tracking/components/time-insights.tsx>) · [time-report.ts](<../../FE/user-web/src/features/time-tracking/model/time-report.ts>) · [time-report.test.ts](<../../FE/user-web/src/features/time-tracking/model/time-report.test.ts>) | 허용 전체에서 날짜·담당·청구 분류와 표시 문자열을 검색하고 일별·프로젝트별 합계를 비교한다. 목 q의 URL 기록과 고정 날짜는 live에서 분리한다. useTimeEntries의 목 state.version을 live tick·입력마다 records를 다시 읽는 키로 옮기지 않는다 |
| [create-project-store.ts](<../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [project-time-panel.tsx](<../../FE/user-web/src/features/projects/components/project-time-panel.tsx>) · [task-time-details.tsx](<../../FE/user-web/src/features/tasks/components/task-time-details.tsx>) | 프로젝트·작업의 동일 시간 ID를 현재 표시, 당시 작업명, 비활성 링크로 나눈다. 청구 편집은 프로젝트 ID로 진입하며 선택 시간 ID 자동 전달은 없다 |

F095·098·125·133·072의 관찰과 G32~34·R07 및 [G76.md](<../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G76.md>) · [TG14.md](<../../TODO/TOSS_UXUI_PLAN/TG14.md>) · [TG15.md](<../../TODO/TOSS_UXUI_PLAN/TG15.md>) · [TG20.md](<../../TODO/TOSS_UXUI_PLAN/TG20.md>)의 검수 범위는 [작성 기록](EXECUTION_PLAN.md#stage5-12-draft-20261226)에 구분했다. 목 테스트의 기대값은 이번 실행 결과가 아니다.

[create-dashboard-store.ts](../../FE/user-web/src/features/dashboard/data/create-dashboard-store.ts) · [dashboard-time.ts](../../FE/user-web/src/features/dashboard/model/dashboard-time.ts) · [dashboard-time.tsx](../../FE/user-web/src/features/dashboard/components/dashboard-time.tsx) · [invoice-time-adapter.ts](../../FE/user-web/src/features/invoices/data/invoice-time-adapter.ts) · [invoice-delivery-adapter.ts](../../FE/user-web/src/features/invoices/data/invoice-delivery-adapter.ts)에서 목 읽기의 용도를 다시 대조했다. 대시보드 기간 집계와 청구 편집용 원본 선택은 각각 내부 port, 다른 문서 발송 충돌은 청구 전달본 비교다. 전역 시간의 직접 호출은 목록으로 이동한 방문과 구별한다.

<a id="service-fe-5-13"></a>
## 5-13 · 실제 화면과 서버 소비의 구분

| 요구 | 직접 확인한 흐름 | 설계 인계 |
| --- | --- | --- |
| SVC-001 | [ServiceWorkspace](../../FE/user-web/src/features/services/components/service-workspace.tsx)·useServices·useServiceNavigation·AppShell. 18개 feature 소스 외 service-store.test와 router의 service-entry·lifetime·connected-journey도 확인 | services/categories 탭, 편집·삭제 대상과 별도 templates 창. 01 library·02 detail, 언어·검색·필터·뒤로가기 및 늦은 응답 처리 |
| SVC-002 | [에디터](../../FE/user-web/src/features/services/components/service-editor.tsx)·useServiceDraft·useServiceMutation과 store.save/current/remove | 01 선택 분류·재조회·원 결과, 02 편집/확인·저장 ID 읽기, 03~05만 변경. 원본 F의 직접 근거가 없는 보완 범위 유지. empty 검수 시나리오의 의도적인 쓰기 오류와 실제 신규 공간의 0건을 구분한다 |
| SVC-003 | [정적 자료](../../FE/user-web/src/features/services/data/service-seed.ts)·useServiceTemplates.execute의 copy 후 current, 재시도·성공 안내·편집 진입 | 업종 필터와 분류 표시, 06 명시 복사와 01·02 읽기. 같은 출처 재사용과 사본 재생성 구분. 성공 후 초점용 양식 ID는 화면의 원 제출에서 가져온다 |
| PRO-002 | ProposalServicePicker → create-proposal-store.addService | useProposals의 DOCUMENT-01(제안 판본·실패 재조회)과 SERVICE-01 proposal을 구분하고 DOCUMENT-03에서 판본을 대조한다. 별도 02 호출 없음 |
| INV-003 | InvoiceItemEditor → create-invoice-store.copyService → invoice-content 검증 → updateDocument | 01 invoice와 02 invoice-copy로 목 동기 원본 조회를 대체한다. 저장은 INVOICE-04. 서비스 관리 링크는 다음 화면이다. maxLength=5000 제어 입력에 긴 설명이 들어오는 경우의 축소와 행 이동·중복 선택을 이어서 확인한다 |

F114·115와 F030·073·074의 원본 관찰, [G35](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G35.md)·[R08](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R08.md) 및 [TG16](../TOSS_UXUI_PLAN/TG16.md)·[TG17](../TOSS_UXUI_PLAN/TG17.md)·[TG20](../TOSS_UXUI_PLAN/TG20.md)을 현재 FE와 대조했다. TG16의 39.25 USD 시간당 입력·복사 등 개발 확인과 사용자 직접 검수 대기를 구분한다. 제안·청구의 일부 확인으로 별도 서비스 연결·전체 자료 사용권까지 확인했다고 보지 않는다. [5-13 계약](COMMON/API-SPEC/SERVICE_API.md)은 live 후보이며 이번 화면 실행 근거는 없다.

<a id="proposal-fe-5-14"></a>
## 5-14 · 직접 소비와 검수 근거

| 요구 | 현재 User Web 근거 | [DOCUMENT 01~06](COMMON/API-SPEC/DOCUMENT_API.md#proposal-wire)으로 전환할 때 |
| --- | --- | --- |
| PRJ-006·PRO-001 | [프로젝트 카드](../../FE/user-web/src/pages/projects/project-documents.tsx), [경로와 검색](../../FE/user-web/src/features/proposals/components/proposal-workspace.tsx), proposal-create·proposal-template-browser·proposal-values | 전체는 활성 제목·프로젝트, 카드에는 보관 포함. 모달 취소는 원 프로젝트 방문으로, 확정은 동일 문서 편집기로 간 뒤 return state를 확인한다. 구 q·IME·같은 URL 재방문을 별도 검사. 허용 집합의 보관 포함 존재 판정과 미보관 행을 구분한다. 생성 전 양식·제안 키로 최초 조합을 고정한다. |
| PRO-001·002 | [저장소](../../FE/user-web/src/features/proposals/data/create-proposal-store.ts), proposal-service-picker, proposal-item-editor | 목의 통합 read와 current를 용도별 조회로 나눈다. 서비스 목록과 현재 제안 오류의 재시도는 독립이다. 양식과 서비스는 서로 다른 사본이다 |
| PRO-003 | proposal-style, proposal-style-editor, use-proposal-cover, proposal-document | 미확정 미리보기·판독 취소·기본 그림 숨김·실제 참조 종료 분리. 로컬 File과 AssetRef의 수명 구분. 저장한 양식 판본·theme·kind로 재현하고 허용된 미리보기와 Owner 편집을 구분한다. |
| PRO-004·005 | proposal-delivery, proposal-send, use-proposal-send, proposal-expiration, proposal-actions, use-proposal-confirmation, proposal-editor | 목의 즉시 Sent와 live의 접수·대사 구분. 저장된 일자 선택과 새 날짜 설정, 전체 합과 내부 수락 선택액, 이전 성공과 현재 조회 실패 분리. 메일 화면의 View가 SendDocument를 연다. 202 직후 목 성공 안내 대신 원 deliveryId로 확인한다. |
| 연결 소비 | app-providers·create-preview-runtime·use-proposals·use-proposal-entry·use-proposal-mutation, search-sources·create-dashboard-store·dashboard-values | NAV의 검색/집계는 내부 projection, 클릭 후 새 화면이 상세 조회. 별도 Admin router의 /admin/api/me·admin-api-client에는 제안 호출 없음 |

원본 F030~037의 각 ANALYSIS.md를 대조했다. F033 자동화는 경계 확인만 했다. R09·G36~39와 proposal-store·bundle 및 entry/lifetime·style/delivery/action-lifetime 테스트 소스의 같은 선택 유지·부분 성공·재확인·오래된 창·판독·초점 사례를 연결했다. [TG17](../TOSS_UXUI_PLAN/TG17.md)의 2026-12-14 직접 검수는 Creative 생성 취소/저장·500 USD 편집·언어·테마 취소/적용·미리보기·프로젝트 복귀 범위다. 서비스 복사·실제 로고/표지와 [TG18](../TOSS_UXUI_PLAN/TG18.md)의 목 발송·수락은 이 직접 검수에 포함되지 않는다. 이번 정적 대조로 신규 사용자 검수나 실메일 성공을 기록하지 않는다.

<a id="proposal-fe-5-15"></a>
## 5-15 · PRO-006의 실제 진입과 복귀

User Web [제안 상세](../../FE/user-web/src/features/proposals/components/proposal-editor.tsx) 50·54·96~102·144·191에서 현재 제안의 Automation에 진입한다. [계약·수용 사례](COMMON/API-SPEC/DOCUMENT_API.md#automation-wire)와 아래 코드·기록은 정적으로 대조했다.

| 실제 근거 | 화면·행동과 설계 반영 |
| --- | --- |
| [상위](../../FE/user-web/src/features/proposals/components/proposal-automation-settings.tsx) 31·54~135, [하위](../../FE/user-web/src/features/proposals/components/proposal-automation-form.tsx) 11~119 | 한 Dialog의 교체·초점 복귀, 기존 원문과 현재 링크, 체크 저장과 규칙 저장 성공 후 닫기 구분. 정상 publish 중 하위와 성공 안내를 잃지 않는다 |
| [입력](../../FE/user-web/src/features/proposals/model/proposal-automation.ts) 3~21 · [언어별 초깃값](../../FE/user-web/src/lib/i18n/proposal-delivery-messages.ts) 6~7·144~145·282~283 · [두 hook](../../FE/user-web/src/features/proposals/hooks/use-proposal-automation.ts) 8~67 | 최초 유형 없음, trigger/action 고정, header와 message 각각 원문 코드 포인트. 상위 dirty의 최초 판본과 하위 제출 ID·영수 결과를 따로 유지. NUL·고립 surrogate는 현재 automationIssue의 길이·비공백 검사만으로 걸러지지 않아 live의 전송 전·수신 검사를 추가한다. |
| [목 저장소](../../FE/user-web/src/features/proposals/data/create-proposal-automation-store.ts) 18~81 · [조회](../../FE/user-web/src/features/proposals/hooks/use-automation-query.ts) · [저장](../../FE/user-web/src/features/proposals/hooks/use-automation-save.ts) | true·0·[] 기본, 08 같은 값도 증가, 09 독립 추가. 일반 멤버 읽기·보관 예외, 시나리오와 실제 빈 자료 구분. store.current 동기 확인을 live 07 결과·재조회로 전환 |
| [유형 목록](../../FE/user-web/src/features/scheduling/data/create-scheduling-store.ts) · [링크](../../FE/user-web/src/features/scheduling/model/event-path.ts) | 같은 W의 id와 현재 name·path, unavailable-event와 없는 참조. 비가용은 링크 중단, 예약 화면 이동은 별도 방문. [공개 조회](../../FE/user-web/src/features/scheduling/hooks/use-public-booking.ts) 31·57은 W·ID 조회 뒤 현재 slug로 보정한다. 목의 비가용 path 문자열과 live null을 분리한다. |
| [저장소 사례](../../FE/user-web/src/features/proposals/data/proposal-automation.test.ts) 7~87 · [화면 사례](../../FE/user-web/src/pages/proposal-automation.test.tsx) 39~191 | 원문·중복·독립 ID·Accepted·member·보관, 지연 조회/제출·한 번 확정 후 재조회·Edit inputs·IME·이탈·외부 초점 회귀를 인계한다. 이번 실행 결과는 없다 |

[원본 F033](<../../bonsai_analysis/flows/Creating a proposal/Creating a new automation/ANALYSIS.md>)의 Accepted와 6화면은 실제 서버의 저장·실행·소급·문자 계수를 입증하지 않는다. [G54](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G54.md) 74~87과 이후 코드·테스트의 채택 동작을 적용한다. [TG18](../TOSS_UXUI_PLAN/TG18.md) 77의 기존 Chrome 확인과 87의 사용자 검수 절차, [TG42](../TOSS_UXUI_PLAN/TG42.md)의 제안 작성·표현 직접 검수 범위를 구별한다. 모든 설정 권한·장애·실발송을 사용자나 운영 환경에서 확인한 기록으로 확대하지 않는다. [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md)·[R12](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R12.md)의 G54 직접 연결 18/18 확인도 해당 목 범위만의 과거 기록이다.

<a id="contract-fe-5-16"></a>
## 5-16 계약 · F026~029, G40~43, R09와 TG19

[라우팅](../../FE/user-web/src/app/router/router.tsx) → [계약 페이지](../../FE/user-web/src/pages/contracts.tsx) → [현재 feature](../../FE/user-web/src/features/contracts)와 [프로젝트 연결](../../FE/user-web/src/pages/projects/project-documents.tsx)에서 출발했다. [DOCUMENT-10~13](COMMON/API-SPEC/DOCUMENT_API.md#contract-transport)의 호출은 live 후보이며 현재는 [목 저장소](../../FE/user-web/src/features/contracts/data/create-contract-store.ts)다.

| 요구 | 실제 화면·검증과 한계 | 전환·실패 복귀 |
| --- | --- | --- |
| PRJ-006·CON-003 | ContractList의 제목+상대방 문자열·P 필터, 프로젝트 개요 카드와 ContractEditor. 현재 P명과 당시 clientName | 10 list/project/detail, 허용 목록·선택 복원. 경로 ID와 출발 P 검증, 읽기 실패는 재조회 |
| CON-001 | ContractWizard·contract-basics와 단계별 입력, Design·US/캘리포니아만. 목은 이미 선택한 회사 명의에서도 숨은 개인 이름을 남길 수 있다 | 10 create-context, CLIENT/PROJECT-01 선택, 활성 당사자만 11. SOW는 ASSET-01 수신 뒤 이름 표시, 로고 바이트는 상세에서만 ASSET-02 |
| CON-002 | contract-payment·ContractBody의 공통 toFixed(1)과 입력 정밀도 차이와 useContractPaymentDraft 마지막 제출 | 요율과 계약금은 센트, 연체율은 0.01%까지 보존. 11 한 번, 불명은 10 result |
| CON-003·004 | ContractTour, ContractConversion, ContractSignatureDialog와 useContractSignature. 안내 상태·전환·서명은 서로 독립 | 12/13이 같은 판본을 보호한다. 10 result로 원 성공 확인 후 상세 재독. 목은 동명 서명이나 전환 완료를 판본보다 먼저 확인한다. 13에서 다른 키는 서명 전 판본까지 같아야 무변경이다 |

원본의 Sent 표시만으로 발송 과정을 만들지 않는다. 현재 화면의 이름 입력·작성자 내부 기록·읽기 전용 전환까지만 대응한다. 실제 기기·키보드·IME·권한 회수·장애 검증은 [인계 기록](EXECUTION_PLAN.md#stage5-16-draft-20261227)에 남겼다. contract-store.test의 같은 키·외곽 공백 차이는 같은 제출이다. 다른 키의 낡은 판본까지 허용하는 근거는 없다. [별도 대조](EXECUTION_PLAN.md#stage5-16-review-20261227)에서 목록·선택지·사건별 소비와 지연 응답을 구분했다.

### 5-19 직접 경로 보완 · 2026-12-27 KST

[추적·점검](EXECUTION_PLAN.md#stage5-19-draft-20261227) · [10~12](COMMON/API-SPEC/INVOICE_API.md#invoice-actions). G61의 실제 입력은 한 명 선택, 미수정 때만 기본 ID, 저장된 첨부 선택, 확인 뒤 목 Sent/Scheduled다. G62의 입금과 구독 차단은 별개다. G67·69의 수동 수입과 receipt 원본 투영, G72 활동 소비는 읽기 경계다. [원본 예약](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Enable auto-sending/ANALYSIS.md>)은 미래 발행일 오류, [원본 입금](<../../bonsai_analysis/flows/Invoices/Adding a new invoice/Record payment/ANALYSIS.md>)은 구독 결제 설정 차단까지만 근거다. 정상 경로·이탈·지연 응답은 현 FE 보완 근거다. 구현/실행 결과를 추가하지 않는다.

[별도 검토](EXECUTION_PLAN.md#stage5-19-review-20261227)에서 목의 활성 예약 판정(mode·cancelledAt), 확인 시 현재 후보 필터, 이력 이메일·메모와 G72 주소 표시를 대조했다. live는 02의 해당 scheduled 이력, 확인한 주소 고정, O 이력과 활동 최소 투영을 분리한다. G62 성공 안내의 금액은 당시 잔액이다. 원 입금액과 최신 잔액은 별도로 읽는다.

<a id="payment-evidence"></a>
### 5-20 온라인 수납 연결·카드 설정 · 2026-12-27 KST

[F078 연결](<../../bonsai_analysis/flows/Invoices/Connecting to Stripe/ANALYSIS.md>)과 [F079 Off](<../../bonsai_analysis/flows/Invoices/Connecting to Stripe/Turning off card payments/ANALYSIS.md>)는 각각 10/10·2/2의 기존 분석 기록이다. Bonsai 이메일과 Stripe 인증 앱 단계, 복귀·카드와 Dashboard 잔존을 관찰했다. R2 근거를 재사용했다. 이번에 원본 화면·R3 서비스·실계정을 실행하거나 새 이미지를 판독하지 않았다.

| 직접 대조한 경로 | 실제 지원과 [live 설계](COMMON/API-SPEC/INVOICE_API.md#payment-fe)의 차이 |
| --- | --- |
| [청구 진입](../../FE/user-web/src/features/invoices/components/invoice-workspace.tsx)·[설정](../../FE/user-web/src/features/invoices/components/payment-methods.tsx)·[입력](../../FE/user-web/src/features/invoices/components/payment-verification.tsx) | 목록 도구 모음·문서에서 설정으로 진입한다. 배너 닫기는 현재 목록 표시만 바꾼다. 미연결에서 Connect, 연결 후 switch와 Dashboard 안내, PayPal 비활성이다. accountRef는 기본 demo-a와 읽은 값, 사용자 계정 선택 UI 없음. 현재 DOM의 accountId와 전체 목 연결을 live 표시 응답에서 제거한다 |
| [모형](../../FE/user-web/src/features/invoices/model/payment-types.ts)·[문맥](../../FE/user-web/src/features/invoices/data/payment-context.ts)·[저장소](../../FE/user-web/src/features/invoices/data/create-invoice-payment-store.ts) | begin은 대기/실패 전 attempts·active에 쓴다. verify의 다음 단계 재호출과 resend의 같은 표본 코드, returning의 완료 Retry, complete와 toggle의 receipts는 메모리 동작이다. complete는 기존 id·cardPayments를 유지하고 revision·connectedAt·accountId·email을 갱신한다. cancel은 해당 시도 정리다. 일반 문맥 교체는 연결 유지, Reset은 목에서만 연결·결과도 비운다 |
| [저장소 시험](../../FE/user-web/src/features/invoices/data/invoice-payment-store.test.ts)·[화면 시험](../../FE/user-web/src/pages/invoice-payments.test.tsx)·[수명 시험](../../FE/user-web/src/app/router/invoice-payment-lifetime.test.tsx) | 저장소 직접 호출의 두 번째 가상 계정은 id·Off 보존 경계 시험이다. 화면에서 계정 변경은 제공하지 않는다. 연결 뒤 새 시작은 현행 화면과 live 진입에서 닫는다. 동일 주체 재확인 때의 ID·Off 보존은 G56의 저장 규칙으로 유지한다. 메모리의 교체·코드 비교·이전 결과 우선 반환으로 외부 승인·원 의도를 증명하지 않는다 |
| [조회](../../FE/user-web/src/features/invoices/hooks/use-payment-connection.ts)·[방문](../../FE/user-web/src/features/invoices/hooks/use-payment-entry.ts)·[진행](../../FE/user-web/src/features/invoices/hooks/use-payment-flow.ts) | publish의 이전 표시와 현재 성공, 조회 실패와 미연결, 같은 URL의 다른 방문, IME·마지막 입력·요청 세대·닫기와 초점 소유권을 나눈다. 기존 연결이 없는 동안에도 진행 중 시도와 결과 불명을 별도로 복원한다 |
| [청구 기능](../../FE/user-web/src/features/invoices) G55·57~62 | 편집기·고객형 preview·Record Payment의 연결 문구와 내부 표시, 전달/입금 adapter의 현재 카드 검사를 구분한다. 일반 청구에 대한 mock 전역 version 충돌을 운영 정책으로 확대하지 않는다. [5-19](EXECUTION_PLAN.md#stage5-19-review-20261227)의 예약·수입·활동 소비자는 계정 정보를 받지 않는다 |

[G56](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G56.md) 검수와 후속 정정에서 첫 칸·재조회·반환 Retry 진행/재실패 초점, 외부 초점 유지, G62 구독 차단→설정→원 Invoice actions 복귀를 확인했다. [TG21](../TOSS_UXUI_PLAN/TG21.md)의 기존 언어·화면 폭별 목 관찰과 사용자의 일부 입금 확인 범위를 구분한다. 완료한 사용성 보완을 실제 금융 인증·사용자 전수 승인·현재 브라우저 재통과로 바꾸지 않는다. [작성 기록](EXECUTION_PLAN.md#stage5-20-draft-20261227) · [5-20 별도 검토](EXECUTION_PLAN.md#stage5-20-review-20261227)에서 입력 수명과 복귀 조건을 다시 확인했다.

[별도 검토](EXECUTION_PLAN.md#stage5-20-review-20261227)에서 목록의 !!payment.data, 문서의 로컬 paymentOpen, 구독 차단에서 설정으로 넘어가는 초점, 설정창의 조회 실패를 분리했다. 표시 실패는 연결 없음으로 바꾸지 않는다. 구독 전달의 내부 검사는 화면 조회가 아니며, 직접 URL과 창 재진입은 원 로그인·방문을 다시 확인한다.

<a id="form-evidence"></a>
## 5-21 내부 폼 · 2026-12-27 정적 대조

[5-21 기록](EXECUTION_PLAN.md#stage5-21-draft-20261227) · [원본 흐름 049부터](../../bonsai_analysis/FLOW_REVIEW_MATRIX.md#flow-be21a04b-0006-4c0c-86bd-4a536d9e7c71) · [R10](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R10.md). 과거 관찰·회귀와 현재 소스 근거를 구분한다.

| 근거·분류 | 직접 확인한 화면·상태 | 채택·전환 |
| --- | --- | --- |
| [G44](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G44.md) F049~052 | [form-template-browser](../../FE/user-web/src/features/forms/components/form-template-browser.tsx) · [form-template-card](../../FE/user-web/src/features/forms/components/form-template-card.tsx) · [form-templates](../../FE/user-web/src/features/forms/data/form-templates.ts) · [form-catalog](../../FE/user-web/src/features/forms/model/form-catalog.ts) · [use-form-creation](../../FE/user-web/src/features/forms/hooks/use-form-creation.ts) | 원본 탐색·필터·검색·적용과 달리 현행 11+11+10개 표본 중 내용 있는 Graphic Design Brief만 적용. 빠른 재클릭과 잘못된 탭/페이지 정정, previewRequired 차이 유지 |
| [G45](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G45.md) F057·058·062 | [form-workspace](../../FE/user-web/src/features/forms/components/form-workspace.tsx) · [form-editor](../../FE/user-web/src/features/forms/components/form-editor.tsx) · [form-question-editor](../../FE/user-web/src/features/forms/components/form-question-editor.tsx) · [form-types](../../FE/user-web/src/features/forms/model/form-types.ts) · [form-values](../../FE/user-web/src/features/forms/model/form-values.ts) · [form-copy](../../FE/user-web/src/features/forms/model/form-copy.ts) · [form-editing](../../FE/user-web/src/features/forms/model/form-editing.ts) · [use-form-editor](../../FE/user-web/src/features/forms/hooks/use-form-editor.ts) | 순서 변경과 ID 보존, 같은 제목·문구 허용. 100요소와 목록 질문 수 구별. 타입 전환 시 종속값 제거 |
| [G46](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G46.md) F059와 FE 추가 | [form-settings-panel](../../FE/user-web/src/features/forms/components/form-settings-panel.tsx) · [form-document](../../FE/user-web/src/features/forms/components/form-document.tsx) · [form-logo](../../FE/user-web/src/features/forms/components/form-logo.tsx) · [form-settings](../../FE/user-web/src/features/forms/model/form-settings.ts) · [form-samples](../../FE/user-web/src/features/forms/data/form-samples.ts) · [use-form-settings](../../FE/user-web/src/features/forms/hooks/use-form-settings.ts) · [use-form-appearance](../../FE/user-web/src/features/forms/hooks/use-form-appearance.ts) · [form-publish](../../FE/user-web/src/features/forms/components/form-publish.tsx) · [use-form-publication](../../FE/user-web/src/features/forms/hooks/use-form-publication.ts) | 저장/취소·첫 잘못된 색·닫기 초점과 게시 재조회. 현재 설정·두 저장본의 게시 조건은 FE 추가 기준. loadSamples는 개발 전용 |
| [G47](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G47.md) F063 | [form-share](../../FE/user-web/src/features/forms/components/form-share.tsx) · [form-sharing](../../FE/user-web/src/features/forms/model/form-sharing.ts) · [use-form-share](../../FE/user-web/src/features/forms/hooks/use-form-share.ts) · [use-form-share-choices](../../FE/user-web/src/features/forms/hooks/use-form-share-choices.ts) · [use-form-share-copy](../../FE/user-web/src/features/forms/hooks/use-form-share-copy.ts) · [client-forms](../../FE/user-web/src/features/forms/components/client-forms.tsx) · [use-client-form-sharing](../../FE/user-web/src/features/forms/hooks/use-client-form-sharing.ts) | 원본 성공 화면과 목 이력 저장을 구분한다. 클립보드·오류·확인창 focus·동일 대상 보존·메일 선저장 뒤 lookup 유지 |
| [G48](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G48.md) · [G83](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G83.md) · [G84](../../TODO/BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G84.md) F060·061, B12 | [public-form-entry](../../FE/user-web/src/features/forms/components/public-form-entry.tsx) · [public-form-view](../../FE/user-web/src/features/forms/components/public-form-view.tsx) · [form-response](../../FE/user-web/src/features/forms/model/form-response.ts) · [form-responses](../../FE/user-web/src/features/forms/components/form-responses.tsx) · [form-response-detail](../../FE/user-web/src/features/forms/components/form-response-detail.tsx) · [form-return](../../FE/user-web/src/features/forms/components/form-return.tsx) · [form-project-origin](../../FE/user-web/src/features/forms/model/form-project-origin.ts) · [프로젝트](../../FE/user-web/src/pages/projects/project-documents.tsx) | 최신 판본과 응답 당시본, 고객·프로젝트 명시 연결, 삭제 후 중복 방지 및 공개 잘못된 URL 복구 조건만 인계 |
| 공통 수명·서버 전환 | [form-entry-context](../../FE/user-web/src/features/forms/model/form-entry-context.ts) · [create-form-store](../../FE/user-web/src/features/forms/data/create-form-store.ts) · [use-forms](../../FE/user-web/src/features/forms/hooks/use-forms.ts) · [use-form-entry](../../FE/user-web/src/features/forms/hooks/use-form-entry.ts) · [use-form-mutation](../../FE/user-web/src/features/forms/hooks/use-form-mutation.ts) · [use-form-composition](../../FE/user-web/src/features/forms/hooks/use-form-composition.ts) · [dashboard-values](../../FE/user-web/src/features/dashboard/model/dashboard-values.ts) | 현재 메모리의 scope·generation·retained·의도 저장과 서버 권한/판본을 구분한다. 이메일 노출·오래된 타 프로젝트 연결 차단 |
| store 정적 시험 근거 | [form-store.test](../../FE/user-web/src/features/forms/data/form-store.test.ts) · [form-editing.test](../../FE/user-web/src/features/forms/data/form-editing.test.ts) · [form-publishing.test](../../FE/user-web/src/features/forms/data/form-publishing.test.ts) · [form-sharing.test](../../FE/user-web/src/features/forms/data/form-sharing.test.ts) · [form-connected.test](../../FE/user-web/src/features/forms/data/form-connected.test.ts) · [form-b12-connected.test](../../FE/user-web/src/features/forms/data/form-b12-connected.test.ts) · [form-response.test](../../FE/user-web/src/features/forms/data/form-response.test.ts) | 편집 독립성·공유 재시도·과거 snapshot과 고객 연결. 실제 공급·발송·DB 시험은 미실행 |
| router 정적 시험 근거 | [form-creation-lifetime](../../FE/user-web/src/app/router/form-creation-lifetime.test.tsx) · [form-content-lifetime](../../FE/user-web/src/app/router/form-content-lifetime.test.tsx) · [form-settings-lifetime](../../FE/user-web/src/app/router/form-settings-lifetime.test.tsx) · [form-sharing-lifetime](../../FE/user-web/src/app/router/form-sharing-lifetime.test.tsx) · [form-response-lifetime](../../FE/user-web/src/app/router/form-response-lifetime.test.tsx) · [form-entry](../../FE/user-web/src/app/router/form-entry.test.tsx) · [form-editing-entry](../../FE/user-web/src/app/router/form-editing-entry.test.tsx) · [form-publishing-entry](../../FE/user-web/src/app/router/form-publishing-entry.test.tsx) · [form-sharing-entry](../../FE/user-web/src/app/router/form-sharing-entry.test.tsx) · [form-response-entry](../../FE/user-web/src/app/router/form-response-entry.test.tsx) | 잘못된 URL·back/forward·같은 URL·busy·StrictMode·IME·Retry·외부 초점·부분 확정 후 lookup 실패 |

[TG22](../../TODO/TOSS_UXUI_PLAN/TG22.md) · [TG23](../../TODO/TOSS_UXUI_PLAN/TG23.md) · [TG24](../../TODO/TOSS_UXUI_PLAN/TG24.md) · [TG42](../../TODO/TOSS_UXUI_PLAN/TG42.md)에서 TG22는 작성·게시, 직접 공유·제출은 TG23, TG24는 예약 및 합동 연결 검수 문맥이다. 12월 14일 사용자 확인 범위는 빈 폼·필수 두 질문·취소/저장·게시, 프로젝트 지정 목 공유와 같은 탭 공개·언어/입력 유지·응답 한 건·프로젝트 복귀다. 조회 전 조작, 모달 재진입·오류/외부 초점, 공유 탭 전환, 좁은 폭과 후속 정정 기록을 반영했다. TG42의 이후 순서 9 로그인 확인 대기는 별개다. 이번 작업은 해당 실행이나 사용자 검수를 추가하지 않았다.

**[별도 검토](EXECUTION_PLAN.md#stage5-21-review-20261227)의 소비 경로 정정**. [dashboard-values](../../FE/user-web/src/features/dashboard/model/dashboard-values.ts)의 폼 생성·공유 행은 현재 제목, 응답은 당시 제목·표시명 또는 이메일이다. 프로젝트는 공유 ID·응답 ID로 각각 필터한다. [dashboard-activity](../../FE/user-web/src/features/dashboard/components/dashboard-activity.tsx)와 TG23은 메일 보기의 to·번역 제목·message를 사용한다. live는 허용된 일반 활동에 이메일을 대체 표시하지 않고 O와 해당 J의 메일 보기만 공유 당시 수신자와 원문 메시지를 받는다. [form-project-origin](../../FE/user-web/src/features/forms/model/form-project-origin.ts)과 FormWorkspace의 null 경로에서 유효하지 않은 출처가 전체 응답으로 넓어질 수 있다. live는 명시한 출처 오류와 일반 진입을 분리한다. [form-answer-input](../../FE/user-web/src/features/forms/components/form-answer-input.tsx)은 공개 제공 파일을 읽지만 내부 FormDocument의 download는 비활성이다. 내부 이미지는 FRM-003의 ASSET-02에 남긴다.

<a id="response-evidence"></a>
## 5-22 공개 방문과 응답 · 2026-12-27

[원본·Goal·회귀 근거](#form-evidence)와 [작성 점검](EXECUTION_PLAN.md#stage5-22-draft-20261227)을 함께 읽는다. 원본의 접수 결과 F060, 목록 F059·상세 F061을 삭제·실제 인증 공급의 근거로 확대하지 않는다. [5-22 별도 검토](EXECUTION_PLAN.md#stage5-22-review-20261227)

| 실제 호출부·시험 소스 | 목에서 관찰한 경계와 live 인계 |
| --- | --- |
| [public-form-view](../../FE/user-web/src/features/forms/components/public-form-view.tsx) · [public-form-entry](../../FE/user-web/src/features/forms/components/public-form-entry.tsx) · [form-answer-input](../../FE/user-web/src/features/forms/components/form-answer-input.tsx) · [use-public-form-query](../../FE/user-web/src/features/forms/hooks/use-public-form-query.ts) · [use-form-response](../../FE/user-web/src/features/forms/hooks/use-form-response.ts) | embed/hideHeader, 고정 snapshot·제출 오류와 확인 전 입력 차단. visit와 목 동기 receipt는 서버 증명이 아니다. 07→12→11, ASSET→08→11로 분리 |
| [form-response](../../FE/user-web/src/features/forms/model/form-response.ts) · [form-response.test](../../FE/user-web/src/features/forms/data/form-response.test.ts) · [form-response-entry.test](../../FE/user-web/src/app/router/form-response-entry.test.tsx) · [form-response-lifetime.test](../../FE/user-web/src/app/router/form-response-lifetime.test.tsx) | G48의 보정·재게시·이탈·외부 초점·IME·잘못된 파일 교체와 같은 방문 복귀. 가입 취소 시 query/hash·원 의도를 보존하되 메일을 서버 조회키로 쓰지 않는다 |
| [form-responses](../../FE/user-web/src/features/forms/components/form-responses.tsx) · [form-response-menu](../../FE/user-web/src/features/forms/components/form-response-menu.tsx) · [form-response-detail](../../FE/user-web/src/features/forms/components/form-response-detail.tsx) · [use-form-response-navigation](../../FE/user-web/src/features/forms/hooks/use-form-response-navigation.ts) · [use-response-deletion](../../FE/user-web/src/features/forms/hooks/use-response-deletion.ts) | 검색·이전/다음·파일·인쇄 표시와 삭제 확인. 실제 목록 메뉴가 삭제를 연다. bindCommand가 wait 전에 F/R을 묶는다. live 10은 T1 결합·T2 숨김을 나누고 09는 키 미관찰·결합·적용·마감을 구분한다. 목 deleteResponse 후 response 확인 실패는 09 원 결과와 최신 목록으로 분리 |
| [client-forms](../../FE/user-web/src/features/forms/components/client-forms.tsx) · [project-documents](../../FE/user-web/src/pages/projects/project-documents.tsx) · [dashboard-values](../../FE/user-web/src/features/dashboard/model/dashboard-values.ts) · [dashboard-activity](../../FE/user-web/src/features/dashboard/components/dashboard-activity.tsx) · [form-connected.test](../../FE/user-web/src/features/forms/data/form-connected.test.ts) · [form-b12-connected.test](../../FE/user-web/src/features/forms/data/form-b12-connected.test.ts) | 고객별 응답과 프로젝트 카드·활동의 범위가 다르다. 목에서 고객 링크에 빠진 출처를 live에서 전달해 01의 연결→09의 해당 범위로만 이동한다. 공유는 고객 제출 건수에 포함하지 않는다 |

<a id="calendar-evidence"></a>
### 5-23 · 캘린더 연결과 포함 캘린더의 실제 소비

- F042 [연결 분석](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/ANALYSIS.md>)의 Cronofy 경유와 전후 화면까지 확인했다. Google 동의 자체는 미수록이다. FLOW_REVIEW_MATRIX와 이 표의 042/043 순번은 흐름 이름·경로로 대조했다. F043 세부, F044 고급, F045 편집, F046 브랜드, F047 [가용 시간](<../../bonsai_analysis/flows/Dashboard/Connecting to Google Calendar/Setting up availability/ANALYSIS.md>), F111 목록과 F112 복사/업그레이드 안내를 분리했다. 원본은 연동 방식이나 예약 완료의 증명이 아니다.
- [G49](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G49.md)의 구현·시험과 후속 B12, G50 기본/가용·G51 고급/브랜드/생성·G52 목록/편집/공유·G53 공개·G54 제안 경계를 [R11](../BONSAI_FE_MOCK_PLAN/COMMON/RESEARCH-GOALS/R11.md)과 비교했다. R11은 소비 분석 일부만 확인됐다. G83·84 연결/회귀, [TG24](../TOSS_UXUI_PLAN/TG24.md)·[TG42 순서 6](../TOSS_UXUI_PLAN/TG42.md)의 예약 화면 확인과 이후 입력·초점·이탈 정정은 각 검수 범위에 한한다.
- [화면](../../FE/user-web/src/features/scheduling/components/calendar-connection.tsx)에서 Google 선택·동의는 가능하지만 sample-secondary 선택 제어는 없다. [저장소 시험](../../FE/user-web/src/features/scheduling/data/scheduling-connection.test.ts)은 직접 호출로 복수 계정을 만든다. [설정창](../../FE/user-web/src/features/scheduling/components/scheduling-workspace.tsx)의 계정별 선택은 08, EventDetails와 [가용 시간 직접 구독](../../FE/user-web/src/features/scheduling/hooks/use-availability-calendars.ts)은 01 후보와 브라우저 유형 초안이다. [전환 계약](COMMON/API-SPEC/SCHEDULING_API.md#calendar-fe)에 오류·복귀와 노출 축소를 기록했다.

**별도 검토의 직접 호출 판정**. `/app/pending/booking`과 `/app/pending/scheduling`은 SchedulingRedirect에서 검색·hash·state를 가지고 replace한다. scheduling-workspace:19·83~88의 첫 query 값·분기 중첩, useCalendarConnection:10~31의 기본 sample-primary와 화면에 연결되지 않은 setter, create-scheduling-store:82~99의 targets/completed·행위자별 복수 연결과 동일 선택 무발행을 분리했다. calendars에서 추가 창을 여는 길은 있지만 계정 전환 UI의 증거는 없다. EventAvailability:12~32는 독립 조회와 마지막 개별 해제 시 all을 확인한다. 페이지·router의 scheduling-connection/list/draft/review/finish/public 수명 시험은 같은 문서의 진입·조회 실패·IME·초점·저장 후 복귀 근거다. 외부 이동·권한 변경 후 원격 성공을 보장하지 않는다. 개인 설정·대시보드·제안·공개 예약에는 이 연결 관리의 직접 호출이 없다.

### 장부 5-25 대조 · 2026-12-28

G62~70의 장부·분류·수입·비용·은행 안내와 개요 집계, 청구 입금·프로젝트·대시보드 교차 사용처를 [5-25 작성 근거](EXECUTION_PLAN.md#stage5-25-write)에 연결했다. G63의 분류 읽기와 07 생성, G67의 수동 수입과 5-19 입금, G69의 0원 그룹과 실제 거래를 구분한다. 이전 실험·검수 상태는 유지한다.

[5-25 별도 검토](EXECUTION_PLAN.md#stage5-25-review)에서 LedgerIncomes 청구 링크와 청구 화면의 실제 기록 명령을 분리했다. 목의 단일 수입 표는 live에서 경계별로 읽고 개요와 조건 전체 금액을 유지한다. DashboardBookkeeping과 ProjectExpenseSummary는 각각 별도 장부 조회 소비자다. 현재 FE에서 운영 HTTP가 구현됐다는 의미는 없다.

[5-28 별도 검토](EXECUTION_PLAN.md#stage5-28-review)에서 account-menu·setup-dashboard의 별칭, SettingsNavigation의 직접 이동과 공개 플랜 전달을 구분했다. 체험 배너는 로컬 닫기다. SubscriptionPanel의 영수증은 목의 현재 행을 열며 상세 파일·별도 결제 호출이 없다. 승인 미결·기간 경과·읽기 전용 최소 응답·열린 상세 재인가는 운영 전환 조건이다.

### 5-29 · 2026-12-29 원본에서 화면으로, 화면에서 원본으로

위 요구별 경로와 [호출·상태·회귀 근거](EXECUTION_PLAN.md#stage5-29-write)를 함께 사용한다. 대상 요구가 걸린 분석 36개는 F001·004~007·011·014·018·021·024·025·038~041·054~056·064~067·069·082·088~092·110·113·116·121·122·132·134다. 같은 분석의 다른 업무는 여기서 재설계하지 않는다. F011·021·092 등은 품질 또는 프로젝트 연결의 주변 관찰이다.

- [검색 원본](../../FE/user-web/src/features/global-search/data/search-sources.ts) → [조회·최근](../../FE/user-web/src/features/global-search/data/create-search-store.ts) → [입력](../../FE/user-web/src/features/global-search/hooks/use-search-dialog.ts) → 상세 방문 성공과 [복귀 검사](../../FE/user-web/src/features/global-search/model/search-return.ts). F113의 프로젝트 한 경로보다 실제 소비 종류가 많다.
- [Dashboard 조합](../../FE/user-web/src/features/dashboard/data/create-dashboard-store.ts) → [시간](../../FE/user-web/src/features/dashboard/model/dashboard-time.ts)·[청구와 활동](../../FE/user-web/src/features/dashboard/model/dashboard-values.ts) → [홈](../../FE/user-web/src/pages/setup-dashboard/index.tsx)과 [지정 프로젝트 활동](../../FE/user-web/src/features/dashboard/components/dashboard-activity.tsx). 과거 활동·고정 날짜·목의 메일 원문 포함은 실제 사건·운영 노출의 근거와 구별한다.
- [정적 파일](../../FE/user-web/src/features/public-template/components/invoice-downloads.tsx), [추천 도착](../../FE/user-web/src/pages/referral/index.tsx), [혜택 안내](../../FE/user-web/src/features/perks/components/perks-panel.tsx), [접근 경계](../../FE/user-web/src/app/router/route-boundaries.tsx)에서 링크·로컬 창·취소·현재 문맥을 다시 확인했다. [독립 API 없는 요구 전수](EXECUTION_PLAN.md#local-529)에서 실제 연결과 미제공 범위를 구분한다.

- [5-29 별도 검토](EXECUTION_PLAN.md#stage5-29-review). search-sources의 Project 단계와 use-search-dialog의 라벨 기반 계약 바로가기는 목 동작이다. 실제 협업 범위는 PROJECT-01·02의 제한 필드를 적용한다. ProposalWorkspace의 retainedDetail과 오류가 함께 있는 경로는 상세 성공의 증거가 되지 않는다. 100행 전송·첫 비교값·서버 인가는 live 설계다. 화면의 20건 추가, 첫/끝 키보드 이동과 같은 날 문서 팝오버는 유지한다.
- 정적 download-content의 형식 25칸 중 실제 연결 파일은 PDF·DOCX·XLSX 각 5개, 미연결 10칸이다. 저장소에 대상이 있다는 확인과 TG36의 한 PDF 수신 기록, 실제 Office 표시·내용 및 자료 사용 조건을 구분한다.

<a id="stage6-fe-scope"></a>
## 6단계 1차 · 소스에서 다시 찾은 소비 범위

2026-12-29 KST · `6a5f349f`. [회차 기록](EXECUTION_PLAN.md#stage6-round1) · [요구별 판정과 추가 시험](EXECUTION_PLAN.md#stage6-round1-items). 위 경로표에서 ID를 따라 [역색인](#requirement-evidence)과 기능명세로 이동하고, 반대 방향은 명세의 실행 근거에서 진입점과 차단 조건까지 되짚었다.

| 출발점 | 재식별한 범위와 판정 근거 |
| --- | --- |
| [User 진입](../../FE/user-web/src/main.tsx) | Git 추적 src의 TS·TSX·JSON·CSS 1,223개에서 상대 경로·@/·재수출·정적 문자열 동적 import를 순회했다. main에서 939개(TS 511·TSX 363·CSS 52·JSON 13), 직접 시험 262개와 시험에서만 이어지는 도우미 9개, 양쪽 밖 13개다. 마지막 그룹은 검수 도구 9개·preview-keys·page-assets·collaboration 페이지·vite-env 선언이다. 타입·배럴 경유도 세므로 사용자 행동은 실제 렌더 분기와 핸들러로 별도 판정한다. |
| 업무 진입 | 시험·선언을 뺀 35개 feature 759개와 43개 페이지 단위 44개를 위 행별 연결 수와 비교했다. 라우터 고정·대기 경로 80, 템플릿 504, 소개 3, 회사 11, 그 외 메뉴·리뷰 등 66을 확장한 패턴 664개가 표와 일치했다. 같은 주소의 [주요 진입 16묶음](#query-entries)은 화면 수에 더하지 않는다. query·hash·state·모달·방문 키·이전 선택을 별도로 대입했다. |
| [Admin 진입](../../FE/admin-web/src/main.tsx) | 같은 확장자 16개 중 진입 연결 15개와 선언 하나다. [router](../../FE/admin-web/src/app/router/router.tsx)의 /login·/·*를 인증 입력, 보호 화면, 잘못된 주소 복귀로 나눴다. [관리자 확인](../../BE/src/modules/auth/presentation/http/me.controller.ts)과 [응답 구성](../../BE/src/modules/auth/application/auth-response.ts)을 대조했다. [smoke](../../FE/admin-web/tests/e2e/admin-web-smoke.spec.ts)의 응답 대역은 인증 서버 실연동·오래된 응답 경합을 입증하지 않는다. |
| 시험과 운영 격차 | User src 262개(app 111·features 105·pages 39·components 4·lib 2·mocks 1)와 e2e 34개, Admin e2e 1개를 검색했다. User 296개 중 조합·229 관련 문자열 148개, 초점 관련 170개는 서로 겹친다. 파일 수는 시험 수·실행 성공률·화면별 접근성 합격률과 다르다. [기존 실행 범위](README.md)에서 5초 전체 2,140건 중 84건 실패와 15초 재실행 19파일 130건 통과를 분리한다. |
| [원본과 검수](#source-flows) | [원본 목록](../BONSAI_PARITY/COVERAGE.md)과 F001~134의 ANALYSIS, 요구 역색인, 기능명세의 F를 대조했다. 106개 요구와 186쌍이다. 직접 F가 없는 19개는 이메일·추가 인증, 서비스 편집, 폼 설정·게시·응답 삭제 6개와 Admin 2개, QUA-009 외 품질 11개다. 현행 코드·제품 결정·기술 규칙을 근거로 삼는다. F113의 관찰만으로 6종 검색 전부를 보장하거나 원본 외부 신청을 현재 기능으로 세지 않는다. |
| 개발·교차·정정 | [G 기록](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/README.md)·그 안의 B/BP 보완, R01~22 조사와 대응표, [G83](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G83.md)·[G84](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G84.md), [TG 기록](../TOSS_UXUI_PLAN/README.md)을 연결했다. 예로 [G64의 B10 보완](../BONSAI_FE_MOCK_PLAN/COMMON/GOAL-SPECS/G64.md)과 TG26·27은 비용의 연결 경로, TG36은 특정 PDF 수신까지다. [TG42 후속](../TOSS_UXUI_PLAN/TG42.md)의 홈·헤더·로그인/가입·언어·스크롤과 5249→5173 반영은 해당 화면·시점의 증거다. 최초 확인 주소나 표본을 전체 브라우저·전 언어 합격으로 확대하지 않는다. |

직접 URL 반례도 확인했다. `?mode=&mode=Business`는 계정 모드를 바꾸지 않고, 앱 추천의 `?code=`는 공개 `/referral/:code`와 다른 오류다. 혜택의 `?returnTo=`도 외부 이동에 쓰지 않는다. 각 복구는 금지 키의 모든 값을 지우고 관련 없는 조건·hash·state를 보존한다. `/app/settings/integrations#expense-import`는 설정과 반입을 함께 소비한다. `?mapping=`을 붙이면 매핑을 적용하지 않는다. 은행 소개나 내보내기 링크 클릭만으로 반입·준비·금융 연결이 발생하지 않는다.
