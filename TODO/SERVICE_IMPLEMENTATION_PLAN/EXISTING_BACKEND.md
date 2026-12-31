# 1단계 기존 Backend·데이터 기반 대응

2026-12-30 KST · [6단계 4차 교차 검토](EXECUTION_PLAN.md#stage6-round4) · 기존 runner와 [보호된 복수 업무 호출 조건](#stage6-runner)을 구별한다. 계약 draft.

4단계 연결: [API 후보 재사용/호환 판정](API_OUTLINE.md#reuse). 143개 중 기존 HTTP 재사용2·변경6·신규135으로 분류했으며 신규도 내부 기반을 활용할 수 있다. 아래1~3단계의 “API 설계 미착수”는 당시 이력이다. 4단계 별도 검토·보완 완료/후속 잔여를 유지한다. 이후 [5-1 공통 설계](DETAILED_DESIGN_PLAN.md#unit-5-1)를 별도 검토·보완했으며 후속 미결·검증 잔여 유지, [5-2](EXECUTION_PLAN.md#stage5-2-review-20261218) 별도 검토·보완 완료 상태다. [5-3 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-3-review-20261218). [5-4 별도 검토·보완 완료](EXECUTION_PLAN.md#stage5-4-review-20261218). 5-5 별도 검토·보완 완료. 5-6 별도 검토·보완 완료. 5-7 별도 검토·보완 완료. 5-8 별도 검토·보완 완료. 5-9 별도 검토·보완 완료. 5-10 별도 검토·보완 완료. 5-11 별도 검토·보완 완료. 5-12 별도 검토·보완 완료, 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지, 5-29 별도 검토·보완 완료, 실제 구현은 미착수다.

2026-12-16 KST · 1단계 작성 HEAD `49bccee12d332114aa42bd322d86859e2a631d8f` · 2단계 검토 HEAD `531bc1c4f2e14b6834f4fc7d3ac7e69accb55158` · **FE 업무 기준 채택 / 소스 대응 검토 완료 · 실제 재사용 판정은 후속 설계**

3단계 추가: [데이터 관계의 기존 모델 후보](DATA_RELATIONSHIPS.md#backend-candidates)에서32모델을 전수 분류하고 로컬75개 SQL 목록·관련 제약을 대조했다. 이 파일의 앞부분은1~2단계 기반 조사이며, 최신 데이터 관계는 **125개 2차 검토·보완 완료 / 후속 잔여 추적** 상태다. [3단계 별도 검토](EXECUTION_PLAN.md#stage3-review-20261217)에서 FE 계정 actorId·팀 행 ID·기존 BE Actor의 구분과 소속 회수 후 과거 참조 의미를 보완했다. [2차 검토](EXECUTION_PLAN.md#stage3-second-review-20261217)의 가이드 범위 보완은 UI 상태이며 새 업무 모델 후보를 추가하지 않는다. 물리 스키마/API 확정·실 DB 적용은 아니다.

이 문서는 현재 코드의 재사용 후보와 차이를 요구사항에 연결한다. 새로운 endpoint·테이블·관계·DTO·마이그레이션을 설계한 문서가 아니다. 요구사항을 기존 모델에 맞춰 축소하거나 기존 데이터를 삭제하지 않는다. 실 DB 접속·migration·서버 기동·실계정 인증은 수행하지 않았다.

## 실제 데이터 흐름과 목표

현재 User Web: `main → locale/provider → router/page → feature hook/store → 메모리 원본`. 회사·고객·프로젝트·할 일·시간·문서·장부 등은 같은 앱 문서 수명의 목 저장소를 연결한다. 정상 경로에서 BE로 자동 전환하는 fallback은 없다. [조립 코드](../../FE/user-web/src/app/providers/app-providers.tsx)

현재 Admin Web: `토큰 입력 → admin-api-client → GET /admin/api/me → 서버의 관리자 여부 → 보호 화면`. 기존 BE API 호출 경계는 있지만 이번에 외부 연결을 실행 검증한 것은 아니다. 인증 provider의 지연 응답 가드 부재로 로그아웃 등 문맥 변경과 응답이 경합하면 로컬 관리자 상태를 덮을 가능성이 있다(REQ-ADM-002/Q-028, 소스 확인·실행 미재현). 이는 BE AdminGuard가 해제된다는 뜻이 아니며 서버 guard와 FE 세션 수명을 별개로 확인해야 한다. [클라이언트](../../FE/admin-web/src/lib/admin-api-client.ts) · [인증](../../FE/admin-web/src/features/auth/auth-provider.tsx)

후속 목표: 각 요구의 권한·저장·오류·계산 기준을 명세화한 뒤 User Web을 실제 서버/공급자 처리와 연결한다. 기술 선택과 세부 계약은 이후 단계에서 검토하며 이번에는 요구 대응만 기록한다.

## 영역별 재사용 후보

| 영역·현재 소스 | 코드에 있는 기반 | 요구 대응 | 차이·다음 확인 |
| --- | --- | --- | --- |
| [Auth](../../BE/src/modules/auth), [현재 계정/관리자 확인](../../BE/src/modules/auth/presentation/http/me.controller.ts) | `api/auth/providers`, `exchange`, `refresh`, `logout`; 외부 토큰 교환·쿠키/세션 처리, `/api/me`·`/admin/api/me` | REQ-AUTH-001~006, REQ-ADM-001~002, REQ-QUA-008 | [5-2](COMMON/API-SPEC/AUTH_API.md#transport)에서 확인한 이메일 자격 부재, 소셜 안내/기존 자동 연결 차이, 회전·회수 경합 보강 필요. 05/06의 새 쿠키 전송 조건과 세대 검증은 미구현이다. 현 08의 guard 이후 역할 변경과 고정 ADMIN 반환도 재검사 대상이다. 제공자 설정, 실제 계정 연결·복구·기기 정책 Q-004·Q-027·Q-028 |
| [User](../../BE/src/modules/user) | 내 프로필 조회/수정, 기존 직군 온보딩·기기 목록 | REQ-AUTH-007, REQ-SET-004, REQ-SET-007 | 회사 설정을 직군/Kit 단계로 되돌리지 않음. 표시 이메일/인증 이메일·사진·탈퇴 영향 Q-004·Q-005 |
| [Workspace](../../BE/src/modules/workspace) | 작업공간 생성·내 작업공간/사이드바 조회·초기 공간 기반 | REQ-NAV-001, REQ-AUTH-007, REQ-SET-001, REQ-TEAM 전체 | 소속·공간 생성·팀 초대/프로젝트 접근은 현행 FE 의미로 재검토. Owner 공간 수 제한을 임의 추가하지 않음. Q-003 |
| [Object](../../BE/src/modules/object-definition)·[List](../../BE/src/modules/list-definition)·[Attribute](../../BE/src/modules/attribute-definition)·[Record](../../BE/src/modules/record-definition) | 범용 객체/목록/속성·레코드 생성·조회·값 수정과 목록/사이드바 순서 | REQ-CLI-001~005, REQ-QUA-003~005, Q-025의 확장 후보 | 범용 레코드가 고객·프로젝트·입금의 업무 계약을 이미 충족한다는 뜻이 아님. 사용자 필드·기존 데이터 재사용/전환 후보 |
| [View](../../BE/src/modules/view-definition) | 표 컬럼·필터/정렬/그룹·보기 설정/데이터·즐겨찾기·사이드바 순서 | REQ-CLI-002, REQ-PRJ-002, REQ-TSK-002, REQ-LED-005, REQ-NAV-001 | 현행 업무별 URL 필터/보드와 대응 비교 필요. 저장/공유 뷰 복원은 Q-025. enum 이름만으로 Gantt·일정·리소스 구현으로 세지 않음 |
| [공개 문의](../../BE/src/modules/public-contact-request) | `POST /api/public/contact-requests`, 입력 검증·접수 기반 | REQ-PUB-008, Q-023 | 현행 `/support`는 이메일/앱/도움말 안내이며 접수 폼 없음. 기존 API의 회사/규모 필드를 현재 FE 구현으로 오기하지 않음. 제공 방식 결정 후 재사용 검토 |
| [지원 접수](../../BE/src/modules/support-request)·[오류 신고](../../BE/src/modules/error-report) | `POST /api/support-requests`, `POST /api/error-reports` | REQ-PUB-008, REQ-QUA-002, REQ-QUA-008, REQ-QUA-010 | 현재 User Web의 해당 feature 폴더는 비어 있고 정상 진입에서 이 API로 보내는 접수 UI는 확인되지 않음. 실서비스 제공 방식·처리 책임·보존·민감정보 마스킹 Q-005·Q-023·Q-026 |
| [Health](../../BE/src/modules/health), [공유 경계](../../BE/src/shared) | 상태 확인, 인증/관리자 guard·공통 오류·요청 문맥 등 기반 | REQ-ADM 전체, REQ-QUA-004, REQ-QUA-008, REQ-QUA-010 | 기능별 권한과 장애 복구/관측 요구를 충족하는지 후속 검증. 현재 가동/배포 정상의 증거 아님 |
| [security 검사](../../BE/src/modules/security)·`BE/src/modules/search` 경로 | security는 소유권 격리 테스트 파일, search는 현재 제품 검색 controller 근거 없음 | REQ-NAV-002, REQ-QUA-004 | 폴더 존재를 검색 API/보안 기능 전체 구현으로 세지 않음. 전역 검색은 현재 FE의 6종류·종류+ID 기준과 대조 |
| 전용 업무 영역 | 아래 Prisma/컨트롤러 조사에서 현재 FE에 대응하는 전용 업무 모델/API 묶음은 확인되지 않음 | REQ-PRJ·TSK·TIM·SVC·PRO·CON·INV·FRM·SCH·LED·SUB·BEN 전체 및 포털/브랜딩/알림 | 이름만 바꿔 기존 범용 모델에 맞추거나 전부 신규 개발이라고 미리 결론 내리지 않음. 실제 재사용·보완 방식은 요구/기능명세 후 결정 |

위 API 경로는 **이미 존재하는 소스의 관찰**이다. 새 API 목록이나 확정 HTTP 계약이 아니다. 관련 코드의 실제 실행·배포·권한 충족 여부는 별도 검증이 필요하다.

### 등록 경계와 역방향 확인

파일 존재만으로 실행 API를 세지 않도록 [AppModule](../../BE/src/app.module.ts)의 imports와 각 module의 controllers를 대조했다. Auth·User·Object·List·View·Attribute·Record·공개 문의·오류 신고·지원 접수·Health가 루트에 연결되고, [UserModule](../../BE/src/modules/user/infrastructure/user.module.ts) 등에서 [WorkspaceModule](../../BE/src/modules/workspace/infrastructure/workspace.module.ts)을 등록한다. 관찰 대상은 controller 소스 25개이며 `me.controller.ts`에 일반/관리자 클래스가 함께 있다. `security` 테스트와 비어 있는 `search`를 실행 업무 API로 세지 않았다.

- 코드 → 요구: 위 기존 모듈은 요구 대응 또는 Q-025의 재사용/확장 후보로 분류했다. 범용 View·Object의 존재를 현재 FE에서 사라진 편집 기능을 복원하라는 승인으로 보지 않는다.
- 요구 → 코드: [요구 역색인](FE_COVERAGE.md#requirement-evidence)의 현재 FE 접점과 위 BE 후보를 대조했다. 전용 업무 API 미확인은 서버 구현 필요 범위이지 FE 기능 누락/삭제의 근거가 아니다.
- 공간: BE에는 공간 목록/생성 기반이 있지만 현재 User Web의 일반 메뉴에는 공간 선택기가 없다. 현재 FE 범위에는 공간 선택 UI를 추가하지 않는다. FE 소속/접근을 기준으로 Q-003의 BE 대응을 기술 검토한다.
- 팀: 현재 FE의 기존 계정 초대 수락·가입 멤버 제거/해당 공간 접근 회수는 [팀 저장소](../../FE/user-web/src/features/team/data/create-team-store.ts)와 [목 인증](../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts)에서 확인했다. 현재 필수 userId와 가입일 기본값, 역할·전체 유일키 및 기존 조회만으로는 미가입 행·수락·회수·재가입을 지원할 수 없다. 다중 기기에서의 회수 반영은 미검증이다.
- 프로필/인증: 같은 이메일 필드 이름만으로 FE 프로필 수정이 BE 로그인 자격까지 변경한다는 계약을 만들지 않았다. 탈퇴·복구·메일 확인·2FA의 실제 정책은 Q-004·005다. [5-3 신규 계약 6개](DETAILED_DESIGN_PLAN.md#unit-5-3)는 현재 외부 자격 교환으로 대체할 수 없다. [과거 계정 요청 SQL과 제거 이력](COMMON/DB-SCHEMA/AUTH.md#deletion-confirmation)을 대조했다. 현행 Prisma에 그 큐는 없고 User 물리 삭제 시 WorkspaceMember CASCADE와 인증 참조 제한이 있다. 신규 3개 모델·세션 소유 복합키·이메일 자격 차단선은 미적용이다. 현재 Prisma에서 WorkspaceMember.user는 CASCADE, ErrorReport.user와 SupportRequest.user는 RESTRICT이며, 계정 삭제 요청 영수증 모델은 없다. [회수 당시 세대 참조](COMMON/DB-SCHEMA/AUTH.md#deletion-confirmation)는 제안이다. AuthSession을 기기·소유자·세대 조건으로 회수하고 같은 T에서 사본을 기록하려면 현재 id 기반 갱신을 보완해야 한다.

이 대조는 정적 등록/호출 경계 확인이다. 서버 기동, 외부 인증·DB 접속, 실제 endpoint 응답 검증은 하지 않았다.

## Prisma의 현재 모델과 의미 차이

정본 관찰: [schema.prisma](../../BE/prisma/schema.prisma). 현재 로컬 파일은 모델 32개, enum 25개다. 원격 DB와 같다고 확인한 결과는 아니다. [기존 DB 문서](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/README.md)·[전환 제안](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/BONSAI_SCHEMA_PLAN.md)은 재사용 검토 자료이며 이번 요구사항의 확정 스키마로 승격하지 않는다.

| 기존 묶음 | 모델 | 요구 대응·주의 |
| --- | --- | --- |
| 계정·인증 | User, UserOAuthAccount, AuthDevice, AuthSession | REQ-AUTH 전체, REQ-SET-004/007. 실제 이메일/소셜·세션 정책과 모델의 적합성을 대조 |
| 공간·행위자 | Workspace, WorkspaceMember, Team, TeamMember, Actor | REQ-NAV-001/003, REQ-TEAM 전체, REQ-QUA-004. 현재 FE 역할/초대와 기존 회원/팀 역할은 별개 |
| 범용 고객/업무 정보 | ObjectDefinition, ListDefinition, ListEntryDefinition, ListEntryValueDefinition, AttributeDefinition, RecordDefinition, RecordAttributeValueDefinition, SelectOption, StatusOption, RelationshipDefinition | 고객 필드·기존 업무 데이터의 기반 후보. Invoice/Receipt/TimeEntry 등의 전용 의미가 이미 보장된 것은 아님 |
| 접수 | ErrorReport, SupportRequest, PublicContactRequest | 오류·지원·문의 기록. 현재 FE 안내/반응 저장과 직접 연결 여부 확인 |
| 보기 | ViewDefinition, ViewAttributeSettingDefinition, ViewFilterGroupDefinition, ViewFilterConditionDefinition, ViewSortDefinition, ViewGroupDefinition, ViewGroupSettingDefinition, ViewWidgetDefinition, ViewWorkDependencyDefinition, ViewFavoriteDefinition | 조회/표시/조건 기반. 화면과 요구 없는 모델/enum을 새 기능으로 자동 포함하지 않음 |

권한 차이: FE 세션은 `owner/member`, 초대는 `Owner/Collaborator/Partner`와 프로젝트 범위를 표현한다. BE는 `PlatformRole(USER/ADMIN)`, `WorkspaceMemberRole(OWNER/ADMIN/MEMBER)`, `TeamMemberRole(MANAGER/MEMBER)`를 구분한다. 대응·권한 승계는 Q-003·Q-028이며 플랫폼 ADMIN을 업무 Owner와 같게 처리하지 않는다. [5-4 이행안](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#migration)은 필수 userId·전체 쌍 UNIQUE·소속 존재 조회를 함께 전환한다. sidebar의 기본 공간 선택·Actor 첫 행이나 onboarding의 첫 Owner로 수락 결과를 대신하지 않는다. 기존 소속 검색은 JOINED 상태·판본과 프로젝트 관계를 확인할 수 없다. 기존 snapshot의 Actor 옵션과 즐겨찾기도 공간·현재 소속·목적별 전달 범위를 별도로 검증해야 하며 단일 FK만으로 공간 일치를 증명하지 못한다.

금액 차이: 회사/서비스/공개 생성기/장부와 프로젝트/문서의 지원 통화가 다르다. 목 금액 스케일·세금·요율 미입력·시간 정밀도를 하나의 확정 DB 타입으로 바로 옮기지 않는다. 현재 FE 계산·입력 조건을 먼저 기준으로 삼고 Q-002·Q-009·Q-013·Q-018 중 코드로 결정되지 않는 연결/동시성·경로 차이만 후속 설계에서 확인한다.

## 후속 검토에 넘길 사항

- 요구 ID별 기존 API/모델 재사용 판정은 후보 상태다. 누락 필드·권한·영속성·기존 데이터 전환 영향을 확인한 후 확정한다.
- 모든 영역의 저장 성공/취소/중복/동시 수정 요구는 FE 이벤트 처리와 서버 처리의 경계를 함께 검토한다. 아직 트랜잭션·endpoint·테이블을 정하지 않았다.
- 실제 외부 인증·메일·수납·제품 구독·캘린더·파일·은행 동작은 목 표본으로 완료 판정하지 않는다.
- 기존 DB/환경/브라우저 데이터·프로세스는 변경하지 않았다. 미실행 검증은 이 작업의 [실행 기록](EXECUTION_PLAN.md)에 남긴다.

2단계 재대조 기준은 `main`의 `531bc1c4f2e14b6834f4fc7d3ac7e69accb55158`이다. 기존 controller/Prisma 목록과 FE 업무 의미의 차이는 유지하며 [2단계 검토 결과](EXECUTION_PLAN.md#stage2-review-20261216)의 Admin 위험을 추가 반영했다. 기존 BE 재사용 완료나 신규 DB/API 설계 착수로 판정하지 않는다.

[2차 기능명세 검토](EXECUTION_PLAN.md#stage2-second-review-20261216)에서도 기존 등록 소스/Prisma의 대응 범위와 Admin의 소스상 위험을 유지했다. FE에서 확인한 독립 저장 단위·시간 청구 진입·작업공간 표시 설정은 현재 동작 명세 보완이며, 이를 위한 신규 관계/트랜잭션/API 계약은 아직 설계하지 않았다.

[3차 검토](EXECUTION_PLAN.md#stage2-third-review-20261216)에서도 기존 BE 등록/Prisma의 정적 대응만 확인했다. User Web의 메모리 테스트는 BE·DB 동작 증거가 아니며, 신규 관계/API/DB 설계와 BE 실행 검증은 수행하지 않았다.

## 3단계 관계 초안으로 인계한 기술 차이

- User/OAuth/Device/Session과 Workspace/Member/Actor는 기반 후보다. 이메일 자격·challenge, FE 초대 역할/프로젝트 범위, 회사 설정/표시 프로필과 직접 호환한다고 단정하지 않는다.
- 기존 공간 생성의80자/표시명 접미사와 FE 회사120자, 기존 프로필 ko-KR/en과 User Web ko/ja/en을 구분했다. 현재 FE를 줄여 기존 BE에 맞추지 않는다.
- SQL의 기본 팀 부분 유일 인덱스, Attribute의 Object/List XOR, ListEntryValue의 복합 참조·열별 SET NULL·DEFERRABLE·쌍 null을 확인했다. RecordAttributeValue/View 등의 단일 ID FK까지 공간 일치를 보장한다고 일반화하지 않았다.
- Actor→WorkspaceMember cascade와 업무 createdByActor restrict가 함께 있으므로 팀 접근 회수에 5-4는 단순 물리 삭제를 배제하고 접근만 종료한다. 과거 시간/문서/행위자 보존은 현재 FE 기준으로 유지한다.
- 청구 저장은 현재 문서 snapshot만 바꾸며 원본 시간 billingStatus는 불변이다. 장부 receipt 수입은 별도 수동 원장 생성이 아닌 조회 투영이다. [S3-R01 정정](EXECUTION_PLAN.md#stage3-draft-20261216)을 적용한다.
- 상세 객체·요구별 재사용/변경/신규 후보는 [데이터 관계](DATA_RELATIONSHIPS.md)에 연결한다. 실제 DB 자료/SQL 실행·API 설계·제품 변경은 하지 않았다.

<a id="assets-5-5"></a>
## 5-5 파일 경로 대조 · 2026-12-23

[두 신규 경로](COMMON/API-SPEC/ASSET_API.md)와 [D16 두 모델](COMMON/DB-SCHEMA/ASSET.md)의 정적 대조다. 기존 업무 파일 연동이나 특정 저장 공급자 채택을 입증하지 않는다.

- [AppModule](../../BE/src/app.module.ts) 등록과 BE/src의 controller·storage·download를 확인했다. [오류 신고](../../BE/src/modules/error-report/presentation/http/error-report.controller.ts)는 AuthGuard 후 screenshot 한 개를 FileInterceptor로 받아 10 MiB 제한·전용 예외를 적용한다. [서비스](../../BE/src/modules/error-report/application/services/error-report-application.service.ts)는 사용자 조회 뒤 선택 screenshot 저장을 거쳐 신고를 기록한다. [저장 adapter](../../BE/src/modules/error-report/infrastructure/storage/supabase-error-report-screenshot.storage.ts)는 SUPABASE_URL·SUPABASE_SECRET_KEY·SUPABASE_STORAGE_ERROR_REPORT_BUCKET 설정을 사용하고 error-reports 경로에서 덮어쓰기를 제한한다. 이 버킷·크기·호출 순서를 업무 파일에 전용하지 않는다. [xlsx 응답](../../BE/src/shared/presentation/http/download-file-response.ts)은 헤더와 StreamableFile의 선례에 한정한다.
- [Prisma](../../BE/prisma/schema.prisma)의 ErrorReport는 선택 screenshot 메타데이터가 있다. [생성·열 설명](../../BE/prisma/migrations/20260823010000_add_error_reports/migration.sql)과 대응한다. View의 IMAGE는 표시 역할이다. [과거 ImportUploadedFile](../../BE/prisma/migrations/20260721010000_add_persistent_import_job/migration.sql)은 job별 단일 파일·만료·저장 키와 사용자 참조를 두었고 [UserDataExportRequest](../../BE/prisma/migrations/20260801030000_add_account_data_requests/migration.sql)는 결과 경로가 있었다. [이후 제거](../../BE/prisma/migrations/20260910020000_remove_pivot_removed_feature_schema/migration.sql)와 현재 schema에서 두 모델의 부재를 대조했다. 기존 업무 참조를 마이그레이션할 공용 파일 테이블은 확인되지 않았다.
- [main](../../BE/src/main.ts)의 whitelist·forbidNonWhitelisted·transform과 User/Admin 허용 출처·credentials, [미들웨어](../../BE/src/shared/presentation/middleware/request-id.middleware.ts)의 추적 ID, [공통 필터](../../BE/src/shared/presentation/filters/http-exception.filter.ts)의 예외별 body와 기본 500은 재사용 기반이다. 신규 multipart 원시 중복 검사·코드 매핑·expose와 [인가](COMMON/API-SPEC/ASSET_API.md#transport)는 추가해야 한다. [AuthGuard](../../BE/src/shared/presentation/guards/auth.guard.ts)의 사용자 해석과 [소속 조회](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)의 행 존재/첫 Actor만으로 파일을 허용하지 않는다. [PrismaTransactionManager](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)에서 동일 context를 전달하고 참여 port가 기본 client로 빠지지 않는지 확인해야 한다.
- 별도 검토 정정. RequestIdMiddleware는 trim한 1~128자 값을 받아 응답하며 신뢰된 UUID만 선별하지 않는다. ASSET에서 추적값을 반사하기 전에 교체 기준을 적용해야 한다. PrismaTransactionManager의 읽기 전용 snapshot과 파일 [최종 인가 잠금](COMMON/DB-SCHEMA/ASSET.md#atomic)은 실행 요건이 다르다. 기존 transaction port와 adapter에서 관련 검사 전부가 같은 잠금 가능 context를 쓰도록 보완·검증하기 전 운영 인가로 사용하지 않는다.

<a id="company-5-6"></a>
## 5-6 회사와 포털 설정 · 2026-12-23 정적 대조

[회사 DB 및 이행 조건](COMMON/DB-SCHEMA/COMPANY.md#migration) · [SETTINGS 01~07](COMMON/API-SPEC/SETTINGS_API.md#company-contract). 기존 7개 후보는 전부 신규 HTTP다. 08~11·개인 설정 범위를 여기서 상세화하지 않는다.

| 구현 근거 | 현재 책임 | 재사용과 변경 경계 |
| --- | --- | --- |
| [User controller](../../BE/src/modules/user/presentation/http/user-me.controller.ts) → [직군 완료 use case](../../BE/src/modules/user/application/use-cases/complete-job-selection-onboarding.use-case.ts) | POST onboarding/job-selection 200. 활성 User와 직군 정보·jobSelectOnboardingCompletedAt 및 Owner 공간을 transaction에서 처리 | 직군을 초기 회사 설문이나 완료 근거로 쓰지 않는다. 기존 직군 소비자 보존. 회사 02는 이미 생성된 일반 초기 공간의 권한을 재검사한다 |
| [WorkspaceOnboardingPort](../../BE/src/modules/workspace/application/ports/workspace-onboarding.port.ts) → [Prisma 구현](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-onboarding.repository.ts) | 기존 Owner 소속 조회 또는 PERSONAL·OWNER·사람 Actor 준비. 공간명 80자와 회사명 120자 기준이 다르다 | 단순 첫 소속·WorkspaceAccessQuery의 소속 존재/Actor 선택으로 새 설정 권한을 판단하지 않는다. 5-4의 초기 근거·현재 소속·초대 제한·판본을 사용한다 |
| [Prisma](../../BE/prisma/schema.prisma)와 [SQL 이력](../../BE/prisma/migrations) | 20260611000000의 과거 Company는 CRM 계열이다. 20260910050000 메모/휴지통 정리 후 20260911010000에서 Company 구조를 제거했다. 20260913010000 공간·소속과 20260914010000 직군 완료 시각은 별도다 | Workspace.name·organizationName·문의용 회사 필드에 공개/설문을 덧쓰지 않는다. User·Workspace의 소속 CASCADE, 소속 복합 키·Actor를 이행 대사한다. 회사·포털·명령 모델은 현재 schema에 없다 |
| [서버 조립](../../BE/src/main.ts), AuthGuard/AdminGuard·요청 ID·예외 필터, TransactionManager와 읽기 snapshot 기반 | 기존 whitelist·forbid·transform, 자격·오류 처리와 transaction context 전달을 재사용할 수 있다 | 신규 JSON 원형 검증·경로/오류 매핑·CORS 허용 헤더와 추적 ID 노출·로그 비식별화·동일 T 잠금 참여는 후속 확인이다. 기존 Admin me는 사업 공간 권한이 없다 |

이번 근거는 저장소의 소스와 migration 파일이다. 배포된 스키마·데이터·요청 결과나 실제 공개 상태를 확인하지 않았다.

**2026-12-24 추가 대조**. Actor(id,workspaceId)의 유일 인덱스는 schema.prisma와 `20261008030000_create_list_definition_entry_and_values`의 SQL에서 확인된다. [회사 명령](COMMON/DB-SCHEMA/COMPANY.md#command)은 이 키를 참조하고 소속·계정 일치까지 application이 확인한다. 기존 User·Workspace → WorkspaceMember → Actor의 연쇄 삭제와 신규 RESTRICT가 충돌할 수 있어 과거 참조 이행이 선행한다. RequestIdMiddleware의 trim·128자 제한은 신규 UUID 검사와 다르다. 기존 User/Admin 허용 Origin·credentials만으로 X-Company-Result의 전달·로그 제거·X-Request-Id의 브라우저 노출이 보장되지 않는다.

<a id="personal-backend"></a>
## 5-7 개인 설정 · 2026-12-24 정적 대조

[SETTINGS 08~11](COMMON/API-SPEC/SETTINGS_API.md#personal-contract) · [기존 User와 이행](COMMON/DB-SCHEMA/USER_SETTINGS.md#migration)

| 실제 경로와 확인 범위 | 가능한 재사용과 보완 |
| --- | --- |
| [UserMeController](../../BE/src/modules/user/presentation/http/user-me.controller.ts) · [DTO](../../BE/src/modules/user/presentation/http/dto/update-my-profile.dto.ts) · [수정](../../BE/src/modules/user/application/use-cases/update-my-profile.use-case.ts) | AppModule → UserModule, AuthGuard와 CurrentUser → GET/PATCH 200. GetMyProfile은 조회 뒤 ACTIVE 검사, Update는 생략·null·빈 name, IANA·locale·국가·통화 정규화를 거친다. 현 GET은 view를 판별하지 않는다. name 80은 DTO 한도다. User.displayName은 text이며 FE의 별도 120/120 칸과 직함·사진·주소가 없다 |
| [PrismaUserRepository](../../BE/src/modules/user/infrastructure/persistence/prisma-user.repository.ts) · [계정 조회](../../BE/src/modules/user/infrastructure/persistence/prisma-user-query.repository.ts) | updateProfile은 id로 먼저 update하고 getProfile이 OAuth를 포함해 다시 읽은 뒤 use case가 활성 상태를 검사한다. 다른 메서드의 transaction 지원만으로 이 두 호출의 공동 확정·판본 검사가 보장되지 않는다. locale mapper는 ko-KR/en으로 정규화하고 국가·통화 공란에는 KR/KRW를 쓴다. 기존 UserQuery의 신고·지원 snapshot과 공개 문의의 계정 이메일 존재 검사에는 새 표시 원본을 주입하지 않는다 |
| [Auth 응답](../../BE/src/modules/auth/application/auth-response.ts) · [계정 저장](../../BE/src/modules/auth/infrastructure/persistence/prisma-auth.repository.ts) | 생성 때 공급자 표시 이름을 사용할 수 있고 updateUserAfterLogin은 email·접속 정보를 갱신한다. 기존 name/email projection을 새 표시 저장 경로와 분리한다. 구 소비자의 실사용·배포 상태는 미확인이다 |
| [Prisma User](../../BE/prisma/schema.prisma) · [migration](../../BE/prisma/migrations) | 20260611000000의 nullable email/displayName 및 계정, 0614 timeZone, 0708 locale·로그인 지역, 0728 국가·통화와 한글 COMMENT, 0914 직군 완료·timestamptz 정렬, 0915 platformRole·UUID 기본값을 최종 모델과 대조했다. 계정별 알림 다섯 값·분, 별도 표시·참조·명령 결과 모델은 보이지 않는다. 과거 메시지·지원 snapshot이나 삭제된 업무 SQL을 현행 개인 선호로 쓰지 않는다 |
| 전역 [검증·CORS](../../BE/src/main.ts)와 [오류](../../BE/src/shared/presentation/filters/http-exception.filter.ts) | transform·whitelist·forbidNonWhitelisted와 InactiveUser 403, USER_* 전역값 검증 400 등은 현행이다. EmptyRequestPipe만으로 GET의 빈 객체와 본문 부재를 구별할 수 없다. 신형 query/헤더 분기·원형 타입/중복 키 검증·개인 결과 헤더와 오류 코드는 구현이 필요하다. FE 두 앱 src의 해당 profile HTTP 실호출과 BE 알림 선호 route는 확인되지 않았다. mock의 검수 결과를 기존 BE 연동 증거로 사용하지 않는다 |

## 5-8 고객 · 2026-12-24 정적 대조

| 확인한 경로 | 기존 기반과 호환 한계 | 인계 |
| --- | --- | --- |
| [Record controller](../../BE/src/modules/record-definition/presentation/http/user-workspace-object-record-definitions.controller.ts) → 생성/값 수정 use case → [RecordWriteService](../../BE/src/modules/record-definition/application/record-write.service.ts) → PrismaRecordWriteRepository 및 명령 저장소 | 기존 object/attribute/record 경로는 속성 배열, creationId와 관계 값·빈 값의 materialization을 지원한다. record-form의 schema 조회, Object/List XOR·slug와 Record 값 FK는 고객·기본 담당자·태그·공간 필드 삭제·이미지의 불변식을 제공하지 않는다 | [신규 CLIENT 8개](COMMON/API-SPEC/CLIENT_API.md). 구형 API·데이터 독립 유지. 기존 guard/pipe·읽기 snapshot·transaction 문맥을 활용하되 Clients 공개 port와 5-4 현재 권한·세대, 지연 FK 및 쓰기 잠금은 별도 구현·입증 필요 |
| Prisma 및 20260611 생성 → 20260910~11 제거, 20260913~20261112 범용 구조 | 구 Company·Contact는 제거됐고 public-contact-request는 공개 문의다. 전체 Workspace CASCADE를 필드 삭제나 소속 회수 동작에 전용하지 않는다 | [D03 이행·복구](COMMON/DB-SCHEMA/CLIENT.md#migration). 기존 PrismaReadSnapshotRunner는 RepeatableRead와 SET TRANSACTION READ ONLY를 사용한다. 같은 snapshot은 이후 회수를 관측하지 못하고 공유 행 잠금 경로로도 쓸 수 없다. 최신 판정용 별도 읽기와 두 독립 쓰기 T, 원문 토큰 검사·버전별 DTO·신규 오류 매핑을 검증한다. 실제 데이터 유무·DB 반영은 미확인 |

<a id="projects-5-9"></a>
## 5-9 프로젝트 기반 재사용 대조 · 2026-12-24

| 현재 저장소의 직접 근거 | 가능한 재사용과 필요한 변경 |
| --- | --- |
| [AppModule](../../BE/src/app.module.ts)과 [Record controller](../../BE/src/modules/record-definition/presentation/http/user-workspace-object-record-definitions.controller.ts) → CreateWorkspaceObjectRecordDefinitionDto → [RecordWriteService](../../BE/src/modules/record-definition/application/record-write.service.ts) → [쓰기 저장소](../../BE/src/modules/record-definition/infrastructure/persistence/prisma-record-write.repository.ts) | 인증된 사용자·공간·객체 정의 경로에서 creationId(UUID v4 선택), values(선택, 최대 100)와 속성값을 다룬다. 공통 guard·DTO 검증·저장 패턴은 참고한다. 이 경로로 필수 고객·단일 초기 참여·공간 보드 판본·태그 사전·시점 금액·이전 결과를 보장할 수 없다. Record·속성·저장 View를 프로젝트나 보드로 겸용하지 않는다. PROJECT 7건은 신규다 |
| [WorkspaceAccessQuery의 구현](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts), [transaction 구현](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts), [bootstrap](../../BE/src/main.ts) | 소속 findFirst와 사람 Actor take:1만으로 회수·중복·J를 판정할 수 없다. 현재 AuthGuard 이후에도 동일 context에서 자격·판본과 실제 대상을 재검사한다. 조회용 READ ONLY RepeatableRead와 transaction 전달 기반은 재사용 후보. 읽기 전용 runner 안에서 FOR SHARE를 실행할 수 없어 최종 인가 확인용 짧은 잠금 T를 분리한다. 현 쓰기 runner가 5-9의 격리 수준·키/행 잠금을 보장하지 않는다. 신규 요청 헤더, preflight·응답 헤더 노출, ValidationPipe 전 원시 입력 검증 및 공통 예외 필터의 코드 대응은 이행 대상이다 |
| [Prisma](../../BE/prisma/schema.prisma)의 Workspace·WorkspaceMember·Actor, ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition과 [SQL 이력](../../BE/prisma/migrations) | 20260611000000·010000의 Company·Contact와 이후 거래 관계는 20260910040000·20260911010000 등의 제거 이력과 구분한다. 20260913010000의 TeamType.PROJECT는 그룹 유형이다. 20260918010000·20260921010000의 Actor·소속 FK와 CASCADE, 20260921020000 범용 정의, 20260928010000 값 저장, 20261008030000 Actor 복합 키를 대조했다. 프로젝트 업무 원본 전용 테이블 생성·삭제 이력이나 현행 Project 모델을 찾지 못했다. 일반 그룹·속성·삭제한 거래를 복원해 대체하지 않는다 |

[D04 전환](COMMON/DB-SCHEMA/PROJECT.md#migration)에서 소속·고객 복합 키 준비, 삭제 경로 차단, 새 부모와 기존 접근 참조 순서, 운영 데이터 검증·중단·복구를 구분한다. 저장소 이력만으로 실제 적용 DB나 기존 고객 데이터의 이행 가능성을 판정하지 않았다.

<a id="tasks-5-10"></a>
## 5-10 · 수행 작업과 기존 범용 저장소의 차이

- **기존**. BE/src의 app.module, AuthGuard·현재 사용자 resolver, user-workspace-object-record-definitions.controller.ts, RecordWriteService·PrismaRecordWriteRepository, PrismaWorkspaceAccessQueryRepository와 TransactionManager를 대조했다. 범용 사용자 객체 아래 record 생성·목록·셀 변경은 ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition과 연결된다. 단순 소속 조회 및 첫 Actor 후보, creationId나 셀 잠금만으로 J·현재 배정 가능·사건과 여러 판본·명령 복구를 충족하지 않는다.
- **SQL**. 20260726010000_add_deal_activity의 DealActivity는 딜 이력이며 20260910040000_remove_contact_product_deal_analytics_schema에서 DROP CASCADE됐다. 20260913010000 작업공간 기반, 20260918010000 Actor, 20260921010000 소속 FK와 20260921020000 범용 구조, 20261008030000 Actor 복합 키를 현재 schema.prisma와 대조한다. User/Workspace → WorkspaceMember, 소속 → Actor·TeamMember, Workspace/ObjectDefinition → RecordDefinition의 연쇄 영향과 업무 보존을 구별한다. 현 Prisma·유효 migration·등록 controller에 전용 작업·하위·댓글·프로젝트 수행 이력 계약은 없다.
- **전환 후보**. 인증·공통 전송 기반과 TransactionContext를 재사용하되 실효 권한 port, 잠금 가능한 최신 READ COMMITTED 검사와 별도 snapshot, 필드 변경·오류 매핑·헤더·명령 원장은 별도 구현이 필요하다. [신규 다섯 객체](COMMON/DB-SCHEMA/TASK.md#task-schema)와 [신규 HTTP 8개](COMMON/API-SPEC/TASK_API.md#task-http)는 draft다. 구형 generic endpoint는 유지하고 기존 데이터가 실제 존재하는지는 이행 전 확인한다. 원 요청이 먼저 파싱되면 JSON 중복 속성과 수 표기가 사라지고 전역 변환 뒤에는 구 입력을 비교할 수 없다. 5-10은 업무별 검증 전에 [전송 경계](COMMON/API-SPEC/TASK_API.md#task-http)를 보완하고 request ID 생성 전 오류·미디어 타입·본문 한도도 앞단과 대조해야 한다. 기존 read-only runner에 행 잠금을 더하지 않는다.

<a id="tasks-5-11"></a>
## 5-11 · 상태 설정·업무 종료·템플릿 적용의 실제 차이

- [5-10 조사](#tasks-5-10)의 Nest 진입·guard·공개 port·Prisma 기반을 공유한다. app.module과 실제 모듈에 TASK-09~16의 전용 HTTP는 없다. record-definition의 객체별 레코드·셀 변경과 workspace 접근 조회만으로 세 ID 표시의 한 판본, 정리 확인 뒤 댓글 변경, 원본/사본의 귀속과 순서 있는 일괄 결과를 검증하지 못한다.
- Prisma StatusOption은 workspaceId·attributeDefinitionId·createdByActorId·title·sortOrder 필수, color 선택이다. 속성·공간 CASCADE와 범용 record/list/view 참조가 있다. 20260921020000 StatusOptionDefinition → 20260928020000 조건부 StatusOption 개명 → 20261008030000 (id,attributeDefinitionId,workspaceId) 유일·목록 FK → 20261009010000 색상 → 20261017050000 뷰 참조를 대조했다. 공간 고정 3종과 전체 판본용으로 전용하지 않는다.
- 20260630010000의 ImportTemplate은 반입용이고 20260910020000에서 제거됐다. 과거 DealActivity 제거와 함께 현 작업 원본으로 해석하지 않는다. [신규 사전과 전환](COMMON/DB-SCHEMA/TASK.md#db-5-11)은 5-10 후보인 Task와 TaskCommand의 추가 분기, 표시 세트·묶음·항목·하위·위치·순서별 결과 여섯 표와 [공간의 적용 중 변경 순번](COMMON/DB-SCHEMA/TASK.md#apply-generation) 한 표를 제안한다. 기존 범용 HTTP 유지, 실제 제약·데이터·처리량 검증은 미실행이다.

<a id="time-backend"></a>
## 5-12 · 시간 기록과 실제 서버의 차이

- [schema.prisma](<../../BE/prisma/schema.prisma>)와 BE/src/modules의 모듈 폴더 14개(README 제외), controller 경로·migration의 생성/변경/삭제문을 다시 대조했다. Project·Task는 선행 설계 후보이며 전용 TimeEntry·TimeTracking·Timer 모델·시간 저장/보고 HTTP 구현은 확인되지 않는다. B07·08의 업무 공백을 [신규 2개 API](COMMON/API-SPEC/TIME_API.md#time-wire)로 연결한다. 기존 `Project.timeEntries`는 FE 목이다.
- [main.ts](<../../BE/src/main.ts>) · [auth.guard.ts](<../../BE/src/shared/presentation/guards/auth.guard.ts>) · [http-exception.filter.ts](<../../BE/src/shared/presentation/filters/http-exception.filter.ts>)의 Bearer 확인·pipe·오류 변환은 기반이다. TIME의 원문 중복 검사·로그인 세대·결과 자격·헤더·CORS 노출·오류 매핑을 추가해야 한다. [prisma-workspace-access-query.repository.ts](<../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts>)의 존재/첫 Actor 확인으로는 현재 가입·유일 사람·대리·기록 열람권을 입증할 수 없다. [prisma-transaction-manager.ts](<../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts>)의 TransactionManager와 RepeatableRead 기반 snapshot을 활용하되, 잠금 순서·두 독립 T·최신 자격 재검사·공간 순번 참여는 신규다. 실제 조회 runner는 READ ONLY와 RepeatableRead, 15초 statement_timeout·20초 transaction timeout을 사용한다. 쓰기 runner의 timeoutMs만으로 격리 수준이 고정되지 않는다. 시간 application은 격리·시간 제한을 명시할 수 있는 공개 실행 경계와 잠금 가능한 최신 검사 T를 별도로 요구한다. 구 View 전용 timeout 오류는 시간 API의 안전한 오류로 매핑한다.
- [user-workspace-object-record-definitions.controller.ts](<../../BE/src/modules/record-definition/presentation/http/user-workspace-object-record-definitions.controller.ts>)는 generic RecordDefinition 경로다. 20260921020000의 범용 정의와 StatusOption에는 수행 시간·당시 제목·정수 금액·실행별 중복 검사가 없다. DealActivity(20260726010000 생성, 20260910010000 계열 변경, 20260910040000 제거)와 ImportTemplate(20260630010000 생성, 20260910020000 제거)을 시간/타이머로 복원하지 않는다.
- 20260913010000의 WorkspaceMember(id,workspaceId)와 구 (workspaceId,userId), 20260918010000의 Actor, 20260921010000의 소속 복합 FK, 20261008030000의 Actor(id,workspaceId) 유일키·주석을 확인했다. User/공간→소속과 공간/소속→Actor 삭제 연쇄는 시간 이력과 충돌한다. [선행 이행·RESTRICT·롤백](COMMON/DB-SCHEMA/TIME.md#time-migration) 및 실제 DB 제약·한글 주석은 후속 검증 대상이다. 실행·배포·실자료 이행 결과가 아니다.

<a id="service-backend"></a>
## 5-13 · 제거된 Product와 서비스 단가 원본의 차이

- [Prisma](../../BE/prisma/schema.prisma)의 현재 32모델에 서비스·상품 단가 원본·전용 분류·명령 원장이 없다. BE/src/modules의 서비스 제공 클래스명이나 ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition·SelectOption은 서비스 카탈로그 HTTP가 아니다. Services의 [6건](COMMON/API-SPEC/SERVICE_API.md)은 전부 신규다.
- [Product 생성](../../BE/prisma/migrations/20260611020000_add_product_domain/migration.sql)은 userId와 ProductCategory·ProductStatus FK(삭제 RESTRICT, 갱신 CASCADE), INTEGER productPrice를 둔다. 20260612 Deal.productId의 DealProduct 이관·직접 열 제거, 0615 MeetingNoteProduct의 productPriceSnapshot·제품 FK, 0625 제품·메모 삭제 열과 [0721 회의 제품 FK의 RESTRICT→SET NULL 변경](../../BE/prisma/migrations/20260721030000_align_schema_drift_baseline/migration.sql), [통화 추가](../../BE/prisma/migrations/20260728020000_add_product_deal_currency/migration.sql)의 KRW 기본값·주석과 0730 ProductAnalyticsEvent(테이블 주석상 제품 사용 분석 이벤트, 단가 변경 이력과 구별)을 거쳤다. 20260910 회의·분석 관계 정리와 [Product 계열 제거](../../BE/prisma/migrations/20260910040000_remove_contact_product_deal_analytics_schema/migration.sql)의 DROP TABLE … CASCADE는 기존 스키마 제거 이력이다. 현재 서비스의 공간 귀속·minor 단위·문서 사본·행 삭제 정책의 근거로 사용하지 않는다.
- 20260913 공간, 0918 Actor, 0921 소속 FK와 이후 현행 제약을 선행으로 쓴다. [기존 접근 조회](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)는 소속 존재·첫 Actor/null만으로 N·O·현재 판본·원 결과 권한을 입증할 수 없다. [5-4 공개 경계](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md) 전환과 복합키 확인이 먼저다.
- [main.ts](../../BE/src/main.ts)의 ValidationPipe와 AuthGuard·요청 ID·오류 필터 기반은 재사용 후보. 변환 전 원문 검사, 서비스 오류 code 매핑, X-Service-Result 및 CORS 허용·응답 헤더 노출은 전환 대상이다. PrismaReadSnapshotRunner의 read-only RepeatableRead와 PrismaTransactionManager의 쓰기 context를 구분한다. [현행 port](../../BE/src/shared/application/ports/transaction-manager.port.ts)의 timeoutMs만으로 격리 수준·조건부 행 잠금이 보장되지 않는다. READ COMMITTED와 실제 공유/배타·의도 잠금은 소유 adapter에서 구현 검증할 조건이다. [D07 이행·복구](COMMON/DB-SCHEMA/SERVICE.md#service-migration) 참조.

<a id="proposal-be-5-14"></a>
## 5-14 · 제안서 기반 확인

- 이번 정적 대조 범위는 BE/src/app.module.ts의 모듈 등록과 25개 controller, [현재 Prisma](../../BE/prisma/schema.prisma)의 32개 모델 및 migration.sql 75개다. /api/users/me/workspaces 아래 범용 record·view와 문서 01~06의 경로·소유권이 다르다. 현행 전용 제안 모델/HTTP와 메일 전달 확정 구현은 확인되지 않았다. 단일 Nest 앱의 Guard·현재 사용자 확인, 공통 presentation과 TransactionContext 전달 방식은 재사용 후보다.
- [main.ts](../../BE/src/main.ts)의 whitelist·forbidNonWhitelisted·transform과 USER_WEB_ORIGIN/ADMIN_WEB_ORIGIN 설정은 DTO 판본별 원문·Origin·결과 헤더 검증을 보장하지 않는다. AuthGuard·ResolveCurrentUserUseCase 다음에도 기기/로그인 세대와 최종 접근을 다시 검사한다. PrismaWorkspaceAccessQuery의 findFirst·actors[0]만으로는 원 M·사람·현재 J·Owner 검사가 부족하다. 기존 PrismaTransactionManager의 context 해석, 읽기 snapshot과 행 잠금 T를 구별하고 resolver·공개 port의 동일 context 전달, http-exception.filter의 조건부 code·상태 매핑과 [신규 오류](COMMON/API-SPEC/DOCUMENT_API.md#proposal-errors)를 검증해야 한다. 01 create-context의 X-Proposal-Intent와 result의 X-Proposal-Result를 별도로 허용·비기록 처리해야 한다. nullable User.email은 검증된 발신 자격을 보증하지 않는다. 기존 인증·세션·메일 SDK가 제출 직전 허가, 불명 상태의 증거 조회나 처리권 회수를 제공한다고 가정하지 않는다.
- SQL의 20260611020000 Product, 0612000000 Deal, 0612010000 DealProduct, 0623010000 거래 관계 변경, 0625020000 논리 삭제 열, 0728020000 KRW 기본 통화와 0726010000 DealActivity는 0910040000에서 관련 모델과 함께 제거됐다. 0724020000 FollowUpMessage·Target·FollowUpDeliveryAttempt와 관련 참조·주석도 0910010000에서 제거됐다. 거래 금액·후속 메일 시도를 제안 가격·Sent의 증빙으로 재사용하지 않는다. 0913010000 소속·0918010000 Actor·0921010000 복합 FK에서 이어진 기존 CASCADE와 신규 RESTRICT의 충돌, [복합 부모 키·이행·주석 검사](COMMON/DB-SCHEMA/PROPOSAL.md#proposal-migration)를 실제 구현 전에 확인한다. 로컬 파일 이력이며 실DB 판단은 남아 있다.

<a id="proposal-be-5-15"></a>
## 5-15 · 제안 후속 설정의 기존 기반

- [앱 등록](../../BE/src/app.module.ts)과 controller, [현재 Prisma](../../BE/prisma/schema.prisma)에는 07~09와 예약 유형 검증을 구현한 업무 원본이 없다. User·Workspace·WorkspaceMember·Actor의 같은 공간 참조를 활용한다. ActorType.AUTOMATION은 등록자가 아니다. 5-4의 사람·소속 검증과 5-9 Project, 5-14 Proposal·명령은 선행 설계 후보이며 기존 구현으로 세지 않는다. ObjectDefinition·AttributeDefinition·RecordDefinition과 값 모델만으로는 규칙 추가 순서·동일 부모/유형·설정 판본·키별 결과를 보장할 수 없다.
- [전역 pipe](../../BE/src/main.ts) 전 원문 검사, [인증](../../BE/src/shared/presentation/guards/auth.guard.ts) 뒤 세션·세대·인가 재검사, [공간 조회](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)의 findFirst·첫 Actor 의존 제거, [transaction 기반](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)의 읽기 전용 snapshot과 쓰기 가능 잠금 구간 분리, 기존 빈 요청 pipe와 [오류 필터](../../BE/src/shared/presentation/filters/http-exception.filter.ts)의 닫힌 DTO·오류 구분을 [07~09](COMMON/API-SPEC/DOCUMENT_API.md#automation-wire)에 인계한다. 쓰기용 PrismaTransactionManager는 호출부에서 READ COMMITTED를 명시·확인할 수 있게 인계한다. 09의 Scheduling 검증에는 동일한 쓰기 context가 필수다. context 누락 시 기본 client로 빠지거나 별도 읽기 전용 snapshot으로 검사하면 종료 경합을 막지 못한다. 적용 전 5-4의 사람 매핑·기존 CASCADE 충돌과 운영 역할을 대사한다. 현행 main.ts의 User/Admin origin·credentials와 기존 예외 필터의 error 객체는 이 신규 App 전용 규격을 자동 보장하지 않는다. 경로별 Origin·preflight·추적 헤더 노출·헤더 중복 검증과 오류 정규화, 민감 입력 제거를 실제 전송에서 재확인한다.
- [SQL 이력](../../BE/prisma/migrations)은 20260614020000 Schedule·ScheduleDeal, 20260722010000 일정/거래 알림, 20260723010000 외부 캘린더, 20260724020000 FollowUpMessage·Target·DeliveryAttempt, 20260724030000 연결 해제 관련 변경을 거쳤다. 20260910010000_remove_schedule_meeting_ai_follow_up_schema, 20260910020000_remove_pivot_removed_feature_schema와 이후 거래 제거를 구분했다. 과거 알림·전달 시도는 수락 후 설정 원본이나 현재 예약 유형이 아니다. 이행·구형 소비자 차단·보존은 [D08 9절](COMMON/DB-SCHEMA/PROPOSAL.md#automation-tx)에서 다룬다. 실제 DB 상태는 확인하지 않았다.

<a id="contract-be-5-16"></a>
## 5-16 · B07 계약과 작성자 확인

- [DOCUMENT-10~13](COMMON/API-SPEC/DOCUMENT_API.md#contract-transport)과 [D08](COMMON/DB-SCHEMA/CONTRACT.md)은 신규 draft다. 현재 AppModule·controller·Prisma 32개 모델과 SQL migration 75개를 기준으로 전용 계약·본문·작성자 서명·재생 원장을 확인할 수 없다. 제안·회사·프로젝트·자산도 선행 설계 후보와 현행 구현을 구분한다.
- 20260611020000 Product, 20260612000000 Deal, 20260724020000 FollowUpMessage 및 시도는 20260910010000·20260910040000 제거 이력까지 대조했다. 20260913010000 WorkspaceMember, 20260918010000 Actor, 20260921020000 범용 정의, 20261008030000 Actor 복합 키를 확인했다. 정의 CRUD와 거래/상품 이력에 계약 내용이나 서명 권한을 부여하지 않는다. User/W/M/사람, CASCADE와 신규 RESTRICT 영향은 D08 2·5절에 연결한다.
- AuthGuard·현재 사용자 resolver, main의 전역 pipe와 HttpExceptionFilter, user-workspace-object-record-definitions.controller → CreateWorkspaceObjectRecordDefinitionUseCase → PrismaRecordDefinitionCommandRepository의 위임·transaction 전달 기반을 재사용 후보로 삼는다. 원시 중복 키 검사, 원 작성 M/A·현재 역할·세대 재확인, 격리 수준 선택·동일 context·원 결과 조회, 요청/응답 헤더와 안전 오류는 추가 설계다. 운영 DB나 등록·배포 완료를 뜻하지 않는다. 기존 transaction manager와 선택적 context 처리만으로는 계약의 잠금·파일 소모와 마지막 원장 갱신이 한 transaction임을 보증할 수 없다. [확정 순서](COMMON/DB-SCHEMA/CONTRACT.md#contract-order)의 쓰기 협력은 context가 없으면 중단한다.

### 5-17 청구서 · 2026-12-27

[청구 DB 이행](COMMON/DB-SCHEMA/INVOICE.md#invoice-migration) · [HTTP](COMMON/API-SPEC/INVOICE_API.md#invoice-wire). BE/src의 app.module·등록 controller·application/port·repository 및 schema.prisma와 migration의 생성·변경·제거 경로에서 사용자 고객 청구·항목·선택 준비·저장 결과를 처리하는 전용 기반을 찾지 못했다. 제품 구독, 과거 상품/거래·메시지, 범용 Record와 구분한다. PrismaTransactionManager의 일반 쓰기에는 명시 격리 수준과 참여 provider 확인이 필요하다. 읽기 전용 RepeatableRead의 현재 timeout 20000·maxWait 5000을 전체 청구의 운영 목표로 쓰지 않는다. PrismaWorkspaceAccessQueryRepository의 findFirst와 actors[0]만으로 현재 소속·Owner·문서와 기기 검증이 성립하지 않는다. R0 초안부터 별도 업무 원본과 명령·파일·시간의 공동 확정이 필요하다. 배포 DB 상태는 미확인이다.

<a id="invoice-settings-evidence"></a>
### 5-18 청구 설정 · 2026-12-27 KST

- [등록 모듈](../../BE/src/app.module.ts)·[부트스트랩](../../BE/src/main.ts)과 현재 controller/DTO·repository 경로에는 설정 07~09가 없다. [접근 조회](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)의 첫 소속·사람 선택만으로 N/O를 보장하지 않는다. Guard 이후에도 동일 W의 M·A 유일성과 현재 접근을 검사한다. [PrismaTransactionManager](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)와 read-snapshot-runner의 실제 격리·context 전달·신규 SQL은 구현 대조 대상이다.
- [현 Prisma](../../BE/prisma/schema.prisma) 32개 모델과 [SQL](../../BE/prisma/migrations) 75개를 구분했다. User의 개인 정보·Workspace/WorkspaceMember·Actor·AuthDevice/AuthSession은 접근과 참조 기반이다. 20260913010000 공간, 0918010000 Actor, 0921010000 소속 FK, 1008030000 Actor 복합 키를 따른다. 0921020000 ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition 및 1017050000 ViewAttributeSettingDefinition·ViewGroupSettingDefinition은 CRM 값·보기 설정이다. W별 원본 ID·독립 판본·조건부 전체 저장·문서 사본을 제공하지 않는다.
- 과거 Product(20260611020000)·Deal/DealProduct(0612000000/010000)·통화 변경(0728020000)의 정수 가격·KRW와 0910040000 제거, UserNotificationSetting·BrowserPushSubscription(0722010000)과 0910020000 제거, FollowUpMessage·전달 기반(0724020000)과 0910010000 제거를 현재 청구 설정에 재사용하지 않는다. 푸시 구독·제품 이용 구독·카드 연결·고객 청구는 다른 업무다. 전용 원본·수납 공급자·설정 결과를 현재 schema에서 찾지 못했다.
- WorkspaceCompany·개인 표시 설정·Invoice·InvoiceCommand도 선행 draft다. [신규 D14](COMMON/DB-SCHEMA/INVOICE_SETTINGS.md#models)는 2개 원본과 두 저장 공용 제출·결과 1개를 제안한다. 실제 운영 DB의 누락·과거 자료·배포 상태·COMMENT는 조사한 소스만으로 단정하지 않는다.

<a id="invoice-effects-evidence"></a>
### 5-19 전달·예약 취소·입금 · 2026-12-27 KST

- [실제 Guard](../../BE/src/shared/presentation/guards/auth.guard.ts)의 토큰 사용자 해석과 [오류 필터](../../BE/src/shared/presentation/filters/http-exception.filter.ts), [T 어댑터](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)를 대조했다. 전용 10~12 controller·수납 원장·예약 처리/대사 구현은 확인되지 않았다. 전역 pipe·scope·다중 ID·결과 응답, DB 행/의도 잠금과 발신 worker는 신규 설계다.
- [위 Prisma·75개 SQL 대조](#invoice-settings-evidence)를 재확인했다. 20260724020000 FollowUpMessage·FollowUpMessageTarget·FollowUpDeliveryAttempt·FollowUpConsentNotice는 20260910010000에서 제거됐다. 과거 알림/푸시·거래·상품, generic Object/Attribute/Record·View 설정에는 청구별 시점 금액·명령 결합·예약 취소와 시간 충돌의 공동 제약이 없다. 현재 계정·공간·소속·Actor는 참조 기반이며 회사·고객·프로젝트·TimeEntry·파일·제안 전달·D09·D14는 선행 draft다. [네 신규 모델과 두 설계 확장](COMMON/DB-SCHEMA/INVOICE.md#invoice-fulfilment)은 기존 운영 자료나 제품 구독 결제의 재사용을 전제하지 않는다.

[별도 검토](EXECUTION_PLAN.md#stage5-19-review-20261227)에서 현재 전역 ValidationPipe의 변환·EmptyRequestPipe의 빈 객체 허용과 11의 무본문 조건을 구분했다. 원시 중복 키·실제 body 바이트 검사와 02·10~12의 트랜잭션별 격리 수준 및 context 강제는 추가 구현 대상이다. 기존 읽기 격리·쓰기 timeout만으로 충족했다고 보지 않는다.

<a id="payment-baseline"></a>
### 5-20 온라인 수납 연결·카드 설정 · 2026-12-27 KST

[5-20 기록](EXECUTION_PLAN.md#stage5-20-draft-20261227) · [5-20 별도 검토](EXECUTION_PLAN.md#stage5-20-review-20261227) · [기능 근거](FE_COVERAGE.md#payment-evidence) · [신규 D09](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md) · [신규 13~16](COMMON/API-SPEC/INVOICE_API.md#payment-wire)

| 재확인한 기존 기반 | 적용과 차이 |
| --- | --- |
| [모듈 등록](../../BE/src/app.module.ts)·[진입](../../BE/src/main.ts) | 현행 User Web의 수납 연결·외부 복귀·카드 설정 HTTP 및 해당 업무 모듈이 없다. 전역 transform·whitelist·forbidNonWhitelisted와 USER_WEB_ORIGIN·ADMIN_WEB_ORIGIN 설정을 확인했다. raw 중복 키·무본문·추가 header 분기, User 전용 허용 목록·preflight·응답 ID 노출은 전환 때 별도 검증한다 |
| [AuthGuard](../../BE/src/shared/presentation/guards/auth.guard.ts)·[현재 사용자](../../BE/src/modules/auth/application/use-cases/resolve-current-user.use-case.ts)·[빈 요청](../../BE/src/shared/presentation/pipes/empty-request.pipe.ts)·[예외](../../BE/src/shared/presentation/filters/http-exception.filter.ts) | bearer의 내부 세션·사용자 일치와 회수/만료·활성 검사 활용. W/M/A·원 로그인 세대·매번 현재 O·접근 회수 경합·외부 증거를 별도로 검증한다. 현재 오류가 모두 신규 envelope 형태라고 가정하지 않는다 |
| [transaction port](../../BE/src/shared/application/ports/transaction-manager.port.ts)·[Prisma 구현](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts) | 동일 context로 공개 port를 조립한다. 격리·시간 제한·advisory 및 행 잠금·T1/T2·처리권은 설계 추가분이다. 공급자 호출 중 context를 유지하지 않는다 |
| [환경 기준](../../AGENT/SOFTWARE_AGENT/COMMON/ENVIRONMENT.md) | 현재 User Web src의 VITE_API_URL·VITE_SUPABASE_* 소비가 없고 목 저장소에서 끝난다. BE의 origin 허용은 API 설정이다. 실제 PG 자격 설정·FE 상수·운영 callback 경로를 새로 만들지 않았다 |
| [현행 Prisma](../../BE/prisma/schema.prisma) 32 모델·[SQL](../../BE/prisma/migrations) 75개 | 20260611000000의 User·AuthDevice·AuthSession·UserOAuthAccount와 7월 OAuth 변경, 0913010000 공간·소속, 0918010000 Actor와 0921010000 소속 FK를 대조했다. 로그인용 외부 계정은 공간 수납 승인 근거가 없다. ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition과 View 설정은 동적 업무 자료다. 설정·외부 작업 유일성·증거·키 수명 보장이 없어 재사용하지 않는다 |
| 제거 이력과 후보 | 0611020000 Product·0612000000 Deal·0612010000 DealProduct와 0728020000 통화 변경 뒤 0910040000 제거, 0722010000 알림·BrowserPushSubscription·전달 시도 뒤 0910020000 제거, 0724020000 ExternalEmailConnection·ExternalEmailOAuthState·FollowUpMessage·FollowUpMessageTarget·FollowUpDeliveryAttempt과 0724030000 토큰 변경 뒤 0910010000 제거를 구분했다. 과거 가격·알림·전송·COMMENT로 현재 결제 기반을 추론하지 않는다. 현재 전용 고객 수납·제품 구독 원본은 없다 |
| 선행 후보 | [Auth](COMMON/DB-SCHEMA/AUTH.md)의 로그인 세대, [공간](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md)의 소속 revision·사람 유일성·복합 키, 회사·개인 표시·Invoice·InvoiceCommand·설정 두 원본과 InvoiceSettingWrite·전달/시도·입금은 계획이다. B07의 고객 청구와 같은 영역 안에서 수납 연결만 분리한다. [DB 물리 사전](COMMON/DB-SCHEMA/PAYMENT_CONNECTION.md#schema)과 이행·실제 COMMENT·공급자 경로는 미구현이다 |

[5-20 검토](EXECUTION_PLAN.md#stage5-20-review-20261227)에서 전역 변환 이전 중복 검사, preflight·요청 ID 노출, 현재 자격·입력 결합과 동일 context, 조건부 전이·사건별 증거 검사까지 [신규 계약](COMMON/API-SPEC/INVOICE_API.md#payment-wire)의 구현 차이로 확인했다. 과거 OAuth·전달 시도 표나 로그인용 계정은 연결 승인·원격 효과를 증명할 수 없다.

<a id="form-baseline"></a>
## 5-21 폼 후보와 기존 기반 · 2026-12-27

[32개 모델](../../BE/prisma/schema.prisma)·[75개 migration SQL](../../BE/prisma/migrations)과 [모듈](../../BE/src/modules)을 대조했다. Form 전용 모델·HTTP·게시·수신자·발송 대사가 없다. ObjectDefinition/AttributeDefinition/RecordDefinition/RecordAttributeValueDefinition 및 ViewAttributeSettingDefinition/ViewGroupSettingDefinition은 동적 레코드·표시 구성이다. 20260921020000과 20261017050000의 DDL·COMMENT를 확인했다. 20260901020000의 PublicContactRequest/SupportRequest 명칭·설명 이행과 기존 제출 API는 정해진 문의·지원 대상이다. UserOAuthAccount·AuthDevice·AuthSession은 인증 원본이다. 20260724020000의 ExternalEmailConnection·OAuthState·FollowUpMessage/DeliveryAttempt 등과 Contact·Deal·Product·DealProduct는 20260910010000/040000 제거 이력을 확인했다. 알림·파일·메일 식별 흔적은 현재 폼 자산·공급자 자격이 아니다. WorkspaceMemberProject·WorkspaceCompany·Client/ClientContact·Project·AssetObject/Link와 전용 문서 원장은 선행 설계 후보다.

- [main.ts](../../BE/src/main.ts)의 whitelist·forbidNonWhitelisted·transform, HttpExceptionFilter, USER_WEB_ORIGIN/ADMIN_WEB_ORIGIN·credentials true와 [AuthGuard](../../BE/src/shared/presentation/guards/auth.guard.ts)의 bearer 경계를 대조했다. 기존 설정만으로 raw 중복 키·요청 크기·업무별 preflight·응답 노출을 보장하지 않는다. [공간 조회](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)의 findFirst와 actors[0]은 단일 동일인/판본·프로젝트 인가를 대체하지 못한다.
- [기존 T 구현](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)과 조회 snapshot 기반은 재사용 후보, [새 계약](COMMON/DB-SCHEMA/FORM.md#transactions)의 잠금·재검사·지연 제약·한글 COMMENT 및 키 마스킹은 구현/실DB 확인 전이다. [환경 기준](../../AGENT/SOFTWARE_AGENT/COMMON/ENVIRONMENT.md)의 VITE_API_URL 등은 현재 목 User Web src에 운영 폼 연결로 소비되지 않는다. 비밀값 열람·설정 변경·실행 없음. [5-21 보완](COMMON/DB-SCHEMA/FORM.md#review-guards)의 F 마지막 게시 순번·질문 수와 H/L/E의 세대별 발급 이력 및 복합 FK는 신규 후보다. 기존 사용자 record-definitions/form은 generic 레코드 입력용이다. 현행 main은 경로별 대용량 03 parser나 중복 키 검사기 배치 근거가 없다.

<a id="response-baseline"></a>
## 5-22 공개 제출과 응답 · 2026-12-27

[5-21의 소스·DDL 조사](#form-baseline)와 동일한 HEAD의 FE/BE 범위다. [public-contact-request.controller](../../BE/src/modules/public-contact-request/presentation/http/public-contact-request.controller.ts) · [support-request.controller](../../BE/src/modules/support-request/presentation/http/support-request.controller.ts) · [prisma-transaction-manager](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)을 대조했다. 공개 contact-requests POST는 고정 문의를 application service로 넘기며 support-requests POST는 AuthGuard와 CurrentUser를 거친다. 공개 폼의 게시 질문·선택지·두 제한 자격·동일 접수 확인·비공개 답변은 지원하지 않는다. UserOAuthAccount·AuthDevice·AuthSession도 익명자 식별에 사용하지 않는다. [5-22 별도 검토](EXECUTION_PLAN.md#stage5-22-review-20261227)

- 현행 25개 controller와 32개 Prisma 모델, 75개 migration에서 [07~12](COMMON/API-SPEC/FORM_API.md#public-outline) 전용 경로·[U/G/R](COMMON/DB-SCHEMA/FORM.md#public-data)은 없다. 공개 API 신규 4개, 내부 신규 2개다. 5-21의 F/C/S/P/H/Lease/E/K 및 5-5의 파일·5-8/9의 고객과 프로젝트는 선행 후보로만 사용한다. 10은 FormCommand의 operation·대상 FK·제약과 판독기를 확장한다. 09 원 키 확인 및 마감 작업도 새 규격을 인식해야 한다. 폐기된 메일·영업 모델과 generic 폼 화면을 이관 근거로 쓰지 않는다.
- 기존 인증·예외·TransactionManager와 읽기 context를 재사용하되 제한 자격 guard, raw 키·본문 제한, 독립 발급기, 목적별 CORS/노출·양방향 로그 제거, 동일 T port, 조건부 SQL·지연 검사 및 보존 절차가 추가로 필요하다. 실제 DB COMMENT·기본 parser 예산·공급자 증명·저장소 상태를 현행 구현 완료로 판정하지 않는다.

<a id="calendar-baseline"></a>
### 5-23 · 캘린더는 제거 이력과 신규 설계를 구분한다

2026-12-28 KST · HEAD `9018090a`. [AppModule](../../BE/src/app.module.ts)에서 BE/src의 383개 TS와 controller 25개, [Prisma](../../BE/prisma/schema.prisma) 32개 모델·migration 75개를 경로·심벌로 대조했다. 현재 연결/선택·예약 유형·busy·callback 전용 controller, use case, 저장소와 provider client가 없다. live DB 조사 결과로 해석하지 않는다.

| 구분 | 실제 경로와 판정 |
| --- | --- |
| 실제 HTTP 기반 | [main](../../BE/src/main.ts)의 USER_WEB_ORIGIN·ADMIN_WEB_ORIGIN과 credentials 허용은 앱 공통 설정이다. 요청 ID middleware는 trim·길이 128 확인 또는 UUID 생성, [AuthGuard](../../BE/src/shared/presentation/guards/auth.guard.ts)와 세션 확인, ValidationPipe, [예외 필터](../../BE/src/shared/presentation/filters/http-exception.filter.ts)는 재사용 후보다. [01~03·08](COMMON/API-SPEC/SCHEDULING_API.md#calendar-wire)의 엄격 입력·허용 출처·헤더 노출·결과 mapper·업무 인가 추가 필요. AdminGuard/GET /admin/api/me와 별개 |
| 실제 영속 기반 | User, Workspace, WorkspaceMember의 현재 사용자·공간 유일성, Actor의 workspaceMemberId·workspaceId FK와 CASCADE, AuthDevice·AuthSession을 재사용한다. 실제 UserOAuthAccount의 UNIQUE(provider,providerUserId)는 로그인 계정 관계다. 공간용 동의나 위임·선택을 부여하지 않는다. [공통 transaction 구현](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)의 inTransaction과 읽기 전용 RepeatableRead(20초·대기 5초)를 구분한다. 후자의 제한을 업무 SLA로 확정하지 않는다 |
| 재사용하지 않는 기반 | ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition과 ViewAttributeSettingDefinition·ViewGroupSettingDefinition의 날짜/표시·그룹 값은 공급자 계정·동의·목록·선택 귀속을 보장하지 않는다. PublicContactRequest·SupportRequest·ErrorReport도 승인 기록이 아니다. 현재 전용 일정·알림 전달 모델 없음 |
| 과거만 존재 | 20260614020000 Schedule·ScheduleDeal, 20260615000000 MeetingNote, 20260722010000 알림, [20260723010000](../../BE/prisma/migrations/20260723010000_google_calendar_integration/migration.sql) ExternalCalendarConnection의 사용자+공급자 UNIQUE·암호화 토큰, ExternalCalendarSource의 사용자+공급자+달력 UNIQUE·선택 표시와 Schedule 외부 일정 키를 확인했다. 후속 20260723021125는 알림 인덱스 이름 조정이다. 20260724020000 ExternalEmailConnection·ExternalEmailOAuthState·FollowUpMessage/Target/DeliveryAttempt와 이후 변경도 [20260910010000](../../BE/prisma/migrations/20260910010000_remove_schedule_meeting_ai_follow_up_schema/migration.sql)에 달력·일정과 함께 제거됐다. 연락처·제품·Deal 계열은 20260910040000 제거, Actor는 20260918010000 생성·20260921010000 복합 FK다 |
| 선행 draft·신규 | 현재 스키마에 5-4 WorkspaceMemberProject·새 접근 판, 5-6 WorkspaceCompany·5-7 개인 설정 설계·신규 로그인 세대가 모두 구현돼 있다고 볼 수 없다. 프로젝트·회사 담당·프로필을 이 업무에 연결하지 않는다. 기존 로그인과 제거된 개인 달력 모델을 전용하지 않고 [공간별 C/I/T/E/K](COMMON/DB-SCHEMA/SCHEDULING.md#calendar-schema)를 제안한다. 구 쓰기·복원·기존 CASCADE 충돌을 이행 전에 차단한다 |

별도 대조에서 20260910010000은 같은 접두어의 관리자 정리와 `remove_schedule_meeting_ai_follow_up_schema`를 구분했다. 20260724030000의 메일 해제 토큰 nullable 변경은 캘린더 해제 권한이나 현 데이터의 근거가 없다. BE/package.json의 Prisma 6 계열, 현재 전역 요청 ID 문자의 검사 범위와 CORS 노출, 빈 본문·중복 처리, 읽기 전용 snapshot의 한계를 [5-23 전환](COMMON/API-SPEC/SCHEDULING_API.md#calendar-wire)과 [제약 인계](COMMON/DB-SCHEMA/SCHEDULING.md#calendar-migration)에 반영했다.

### 5-24 · 예약 유형의 실제 기반과 신규 범위

2026-12-28 KST · `47a4f713`. 바로 위 5-23의 BE 모듈·32개 모델·75개 migration 대조를 재확인했다. 383개 TS·25개 controller에 event-types·slots 전용 HTTP와 도메인은 없다. Prisma Workspace.name은 공개 회사 표시명의 최초 출처이고 organizationName·개인 설정·WorkspaceCompany 문서 브랜드와 구별한다. 기존 로그인·UserOAuthAccount는 외부 일정 접근권이 아니다. 종전 일정·회의·메일 전달 이력과 generic 날짜/보기 열은 [신규 EventType·EventTypeCalendar·EventTypeCommand](COMMON/DB-SCHEMA/SCHEDULING.md#event-schema)의 복합 FK·반복 규칙·세대별 결과를 제공하지 않는다. 기존 BE의 request ID·검증·인가·예외 처리와 Prisma transaction manager는 기반 후보다. [04~07](COMMON/API-SPEC/SCHEDULING_API.md#event-wire)의 원시 중복 거절·분기별 자격·페이지·헤더·제한·최신 snapshot·tzdb·재시도는 새 구현과 별도 검증이 필요하다.

[별도 검토](EXECUTION_PLAN.md#stage5-24-review)에서 AuthGuard와 prisma-workspace-access-query 저장소의 bearer·첫 Actor 조회, 공통 예외 필터와 읽기 전용 snapshot을 대조했다. 현재 기반에 중복 헤더·원시 키 거절, 소속 판과 유일 Actor·이전 규격 검증, 변경 잠금과 결과 전용 응답까지 구현되어 있다고 판단하지 않는다. 04~07과 Y/B/D의 신규 분류를 유지한다.

### 5-25 · 장부와 입금의 기존 기반

현재 BE의 인증·공간·기기·세션과 TransactionManager는 재사용 후보이다. 실제 등록된 장부 HTTP, 수동 수입·표시 설정·명령·청구 입금 원본은 없다. generic numberValue·User.defaultCurrencyCode·Currency와 과거 Deal·FollowUp 비용을 거래로 전환하지 않는다. 5-19의 입금 query와 5-26의 비용/분류 공급은 설계 의존이다. [DB·이행](COMMON/DB-SCHEMA/LEDGER.md)과 [신규 4개 계약](COMMON/API-SPEC/LEDGER_API.md#api-ledger-01)에 정수 합계·최신 인가·명령 복구를 분리했다. 현행 TeamMember와 5-4 후보 WorkspaceMemberProject를 구분한다. 현행 Actor의 PK와 (id,workspaceId) UNIQUE는 재사용하고 5-4의 사람별 유일성, 5-2의 loginVersion 보완이 필요하다.

<a id="expense-baseline"></a>
### 5-26 · 비용·분류·일괄 변경의 기존 기반

[비용 원본](COMMON/DB-SCHEMA/EXPENSE.md)과 [LEDGER-05~08](COMMON/API-SPEC/LEDGER_API.md#expense-write)은 **신규 설계**다. 5-25의 조사 기준과 동일한 BE다. src/main.ts의 ValidationPipe와 app.module.ts의 등록 모듈, 실제 인증·소속 조회, RequestIdMiddleware·AuthGuard·HttpExceptionFilter·TransactionManager에서 시작한다. 전용 controller·제한 저장 함수·수신 파일 참조·ledger 결과 조회는 없다. 현재 접근 쿼리의 첫 Actor 선택만으로 명령 주체가 유일해지지 않는다. 새 resolver와 공개 port에 접근 재검사를 적용하고 원시 본문·파싱·guard·mapper 순서를 [전송 규칙](COMMON/API-SPEC/LEDGER_API.md#expense-write)과 일치시킨다.

- BE/prisma/schema.prisma의 User·Workspace·WorkspaceMember·TeamMember·Actor·AuthDevice·AuthSession은 현재 기반이다. WorkspaceMemberProject와 접근 판, WorkspaceCompany·Client/ClientContact·Project·AssetObject/AssetLink·Invoice/InvoiceReceipt·ManualIncome/LedgerDisplaySetting/LedgerCommand는 선행 설계에 의존한다. 현재 User 통화·개인 기본값은 비용의 통화나 접근 설정을 결정하지 않는다.
- ObjectDefinition·AttributeDefinition·RecordDefinition·RecordAttributeValueDefinition의 numberValue와 날짜, ViewAttributeSettingDefinition·ViewGroupSettingDefinition은 필드와 보기 설정이다. W/P/G 귀속·금액·잠금·원 명령과 전체 판 집합을 보장하지 않는다. 20260612000000 Deal·20260724020000 FollowUpDeliveryAttempt, 20260728010000/020000 통화 관련 변경, 20260910010000/040000 제거 SQL을 생성 시점과 구별한다. 과거 영업 금액·전송 비용·기존 조회 설정을 비용 원본으로 이행하지 않는다.
- 05/06/08은 Expense와 대상별 ExpenseCommandTarget, 07은 ExpenseCategory, 모두 같은 LedgerCommand를 확장한다. 저장소가 소유한 입력 정규화·상태 전이·잠금·판 대조를 HTTP DTO, CSV 행 또는 기존 generic 편집에 위임하지 않는다. 소속·사람의 복합키와 기존 삭제 방향 정합성, DB COMMENT·권한·동시성·이행은 구현 단계 확인 사항이다.

### 5-27 · 비용 CSV

LED-006·007의 [09~12와 01의 CSV 결과](COMMON/API-SPEC/LEDGER_API.md#csv-contract)는 Bookkeeping 신규 계약이다. 현재 BE에 이 경로나 [준비본·반입 원천](COMMON/DB-SCHEMA/EXPENSE_IMPORT_EXPORT.md)이 없다. 20260630010000의 ImportTemplate·ImportUserLog 계열, 20260721010000의 ImportJob·행/오류·업로드 파일 및 후속 confirm idempotency는 20260910020000 제거 이력이다. 기존 범용 Record와 과거 확인 키로 현재 소속·준비 당시 접근·논리 행·실제 X 집합을 증명할 수 없다. 인증/거래 기반은 재사용 후보, UTF-8 원문·JSON 중복·body 한도·경로별 오류 상세 허용·같은 거래 문맥과 실제 role은 구현 전 보완 대상이다. 원천 1회 관찰에는 같은 연결의 제한 함수와 전용 임시 영역 권한이 필요하다. 읽기 전용 runner에서 쓰기나 임의 client 대체를 허용하지 않는다. 06의 이름 보존과 01의 결과·역할 분기는 기존 장부 후보와 함께 전환한다.

### 5-28 · 제품 구독

- [D13](COMMON/DB-SCHEMA/SUBSCRIPTION.md)과 [구독 01~08](COMMON/API-SPEC/SUBSCRIPTION_API.md)은 전용 기반이 없는 신규 draft다. BE/src의 TS 383개와 app.module, Prisma 32모델, migration.sql 75개에서 제품 구독·기간 말 해지·제품 영수증·대사 처리 책임을 찾지 못했다. 이름이 비슷한 20260722010000 BrowserPushSubscription은 알림용이며 20260910020000에서 제거됐다. 제거 상품/Deal도 판매 계약이 아니다.
- main.ts·AuthGuard·EmptyRequestPipe·HttpExceptionFilter 및 PrismaTransactionManager의 일반 transaction과 조회 snapshot은 재사용 출발점이다. 현재 단순 소속 조회, User/WorkspaceMember/Actor 참조와 CASCADE, 로그인·기기만으로 원 세대·결제 권한·정산을 입증하지 못한다. 원시 중복 검출·전용 헤더와 CORS, 현재 권한 port, 제한 함수·필수 이력·주문 대사와 격리 입력이 추가로 필요하다. [정적 대조와 후속 검증](EXECUTION_PLAN.md#stage5-28-write).

[5-28 검토 보완](EXECUTION_PLAN.md#stage5-28-review). WorkspaceMember·Actor의 비부분 복합 UNIQUE를 재사용할 수 있으나 기존 구조에는 주문 선점·가맹 거래 중복 차단·영구 미청구·가격 교체 동기화·내부 발급과 대사 이력의 동시 확정 근거가 없다. 현행 Prisma·SQL만으로 판매를 열지 않는다.

### 5-29 · 기존 BE에서 D15로 연결할 부분

2026-12-29 KST · [읽기 정본](COMMON/DB-SCHEMA/READ_MODELS.md) · [요청과 전환](COMMON/API-SPEC/NAV_API.md#nav-common). 현행 `BE/src` TS 383개 경로에서 모듈·컨트롤러·자격과 유사 읽기를 검색하고 `BE/prisma/schema.prisma` 32모델과 migrations 75개 SQL의 생성·제거 이력을 대조했다. 배포 DB 확인은 하지 않았다.

| 기존 진입점/객체 | 재사용 또는 차이 | 5-29 적용 |
| --- | --- | --- |
| main.ts·AppModule, shared/presentation/guards/auth.guard.ts·admin.guard.ts, CurrentUserResolver, http-exception.filter.ts | 앱 인증·DTO·예외 변환의 틀. Admin guard와 현행 bearer만으로 N/J/O·업무 Actor·로그인 세대가 완성되지 않는다. 현행 CORS/추적 노출과 오류 shape에 전환이 필요 | 보호 GET 2개와 공개 읽기 port 신규. AppModule 등록, 5-2~4 자격·권한 적용, 허용 출처·추가 헤더·노출 헤더·safe code와 logger 차단을 먼저 확인 |
| workspace의 user-sidebar-workspaces.controller.ts·기존 generic 목록, modules/search | ObjectDefinition·AttributeDefinition·RecordDefinition·ViewDefinition·위젯·즐겨찾기는 동적 자료 구성이다. 6종 원본·필드 권한·과거 사건·입금일과 연결된 전용 endpoint 없음 | 사용자 설정, SupportRequest·PublicContactRequest·ErrorReport·과거 Deal/FollowUp으로 조회·지원·실적 기능을 대신 만들지 않는다 |
| User·Workspace·WorkspaceMember·TeamMember·Actor·AuthDevice·AuthSession와 기존 SQL | 같은 계정/공간·현재 소속·별도 플랫폼 권한을 구분한다. 기존 FK·역할·삭제 전파만으로 새 업무 P 참여·판본·문서 이력이 보장되지 않는다 | 원본 모듈별 이행과 활성 자료 대사 선행. D15 신규 FK/SQL·기본 행·seed·물리 삭제 대상 없음 |
| TransactionManager port·shared/infrastructure/prisma/prisma-transaction-manager.ts | transaction 경계와 context 사용 관례를 재사용한다. 동일 connection RR read only·savepoint/영역 복구와 별도 단일 관찰 RC 조합은 구현 보장 전 | C12 어댑터 전환 때 격리 수준·취소·풀·세션 및 권한 변경을 실제 검증한다. 실패 시 혼합 결과를 반환하지 않는다 |

[5-29 재대조](EXECUTION_PLAN.md#stage5-29-review)에서 두 신규 GET의 조립 경계를 확인했다. 기존 guard와 TransactionManager가 소유자별 인가 SQL을 한 문장으로 묶어 주지는 않는다. [D15 4절](COMMON/DB-SCHEMA/READ_MODELS.md#consistency)의 같은 RR 연결·독립 장애 복구와 최종 검증 계획을 지원하기 전 해당 응답을 운영에 노출하지 않는다. 원본별 migration·선행 판본·실제 권한 대사는 각 소유자의 이행 조건이다.

### 5단계 재검토 1차 · D01·D02 차이

현행 04~08과 Prisma의 AuthDevice·AuthSession, WorkspaceMember·Actor 및 SQL의 기존 FK는 [전이 근거](COMMON/DB-SCHEMA/AUTH.md#session-event)와 [소속 전이](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#work-read)를 제공하지 않는다. AuthRegistrationAttempt.issueOrder, AuthSession.eventRevision, AuthSessionEvent, 최초 가입과 초대의 제한 저장 함수, 팀 명단 기대판 및 결과 전용 요청은 draft다. 기존 회전의 id 갱신과 generic 접근 조회에 이 보장이 있는 것으로 해석하지 않는다.

### 5단계 재검토 2차 · 기존 어댑터의 적용 한계

[실제 트랜잭션 구현](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)의 읽기 전용 경로는 첫 일관 관찰에 쓸 후보이고 최종 행 잠금용 RC에는 그대로 쓸 수 없다. context 생략 시 기본 client로 돌아가는 동작도 여러 내부 port를 묶는 구간에서는 허용하지 않는다. 실제 [스키마](../../BE/prisma/schema.prisma)의 User 표시·시간대, 사람 Actor, ErrorReport와 범용 객체·값·View는 소유 판본·수신 슬롯·시간 실행 유일성·사본의 성공 집합 증거를 제공하지 않는다. 현 제품에 없는 제약·함수·권한·COMMENT와 이행 검증은 [계약 후보](COMMON/DB-SCHEMA/COMMON.md#work-commit)로만 인계한다.

### 5단계 재검토 3차 · D08~11·14와 공통 인프라

[근거 및 차이](EXECUTION_PLAN.md#stage5-recheck-3). 현재 AppModule과 Prisma의 사용자·공간·소속·Actor는 자격 원본 후보다. Object·Attribute·Record·View는 문서·입금·접수·선택 지문과 전체 슬롯 제약을 제공하지 않는다. 삭제된 일정·Google 연결·후속 영업 이력도 새 원본으로 사용할 수 없다. 신규 업무 49개 HTTP와 물리 후보·저장 권한·독립 대사 증거는 후속 구현 대상이다.

공통 ValidationPipe·예외 필터·인증/공간 조회·transaction 어댑터를 재사용할 때도 원문 중복 키·조건부 금지, 현재 단일 소속과 사람 Actor, 자격별 오류/로그 가림, 잠금용 RC와 RR 관찰의 별도 종료, 한 T 안의 공개 port에 같은 연결 전달을 확인한다. 기존 SQL과 Prisma 선언만으로 새 RESTRICT와 기존 CASCADE 충돌, DB role 우회 방지·실제 COMMENT·복구 실효성을 검증했다고 보지 않는다.

### 5단계 재검토 4차 · 현행 기반과 필요한 차이

`BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts`의 PrismaReadSnapshotRunner는 한 transaction의 RepeatableRead와 SET TRANSACTION READ ONLY, statement 15000ms·timeout 20000ms·maxWait 5000ms를 설정한다. D15의 SAVEPOINT 부분 복구와 별도 RC 단일 검증문, D12·13의 공유 잠금형 RC와 허가·정리 권한은 각 별도 어댑터 검증 대상이다. 장부/구독 키별 쓰기나 CSV 캡처를 이 읽기 runner에 넣지 않는다. 현재 generic search·Record/View, 예외 필터와 CORS 설정은 여섯 원본 인가·결제 자격 비기록·CSV 13 MiB 예외 및 중복 헤더 차단의 증거가 아니다. 현 Prisma/이행에는 D12·D13 후보와 전용 저장 함수·role·실제 COMMENT가 없고 D15는 새 저장을 요구하지 않는다.

### 5차에서 재확인한 전송 경계

[RequestIdMiddleware](../../BE/src/shared/presentation/middleware/request-id.middleware.ts)는 trim 후 길이만 검사해 그대로 요청·응답에 넣는다. [main.ts](../../BE/src/main.ts)의 CORS 설정으로 경로별 허용 헤더·응답 노출·프록시 비식별이 입증되지 않는다. [C09](COMMON/API-SPEC/COMMON.md)의 신뢰 경계에서 새 추적값을 만드는 보호와 제한 헤더·쿠키 분기는 전환 시 필요하다. [기존 소속 조회](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)의 첫 Actor나 현재 membership만으로 위임 연속성을 판정할 수 없다. 실제 메일·인증·DB role과 응답·로그는 미검증이다.

<a id="stage6-physical"></a>
## 6단계 2차 · 물리 원본과 이행 차이

[현재 Prisma](../../BE/prisma/schema.prisma)와 [migration](../../BE/prisma/migrations)의 생성·이름 변경·컬럼 변경·제거를 파일 순으로 대조했다. 열 406개(관계 전용 필드 256개 별도), FK 128개의 자식 열 순서→부모 표·열 순서, enum 25종 96값이다. 아래 FK 수는 이 표가 참조하는 방향이다. Prisma 선언과 SQL의 **대상 집합**이 같다. ORM의 역관계, 제약 이름, 부분 조건과 물리 동작은 서로 대체할 수 없다.

| 현재 물리명 | 열 | FK | 2차 사용·변경 판정 |
| --- | ---: | ---: | --- |
| User | 20 | 0 | D01 · authCutoffOrder 추가. 프로필 원문과 로그인 주소 분리, 탈퇴 후 과거 행 유지 |
| Workspace | 7 | 0 | D02 · accessRevision 추가. 최초 가입 1, 새 참여·소속 전이와 동시 증가 |
| WorkspaceMember | 7 | 2 | D02 · state·addressKey·revokedAt·revision 추가, userId·joinedAt 선택화, 역할·기본값·활성 유일성 변경 |
| Team | 8 | 1 | 기존 조직 그룹 유지. 초대 소속·DIRECT의 대체 키로 쓰지 않음 |
| TeamMember | 8 | 3 | 기존 조직 그룹 유지. 초대 소속·DIRECT의 대체 키로 쓰지 않음 |
| Actor | 9 | 2 | D02 · 기존 열, 사람만 부분 유일 추가. 필수 소속 FK와 비사람 유형 유지 |
| ObjectDefinition | 13 | 4 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| ListDefinition | 11 | 3 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| ListEntryDefinition | 8 | 5 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| ListEntryValueDefinition | 21 | 11 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| AttributeDefinition | 16 | 5 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| RecordDefinition | 7 | 4 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| RecordAttributeValueDefinition | 21 | 11 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| SelectOption | 10 | 4 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| StatusOption | 10 | 4 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| RelationshipDefinition | 10 | 7 | 기존 범용 정의·값 구조 보존. 신규 업무의 귀속·판·확정 근거로 전용하지 않음 |
| ErrorReport | 19 | 1 | 기존 접수·진단 영역. 업무 보안 이력·목 안내로 재사용하지 않음 |
| SupportRequest | 13 | 1 | 기존 접수·진단 영역. 업무 보안 이력·목 안내로 재사용하지 않음 |
| PublicContactRequest | 21 | 0 | 기존 접수·진단 영역. 업무 보안 이력·목 안내로 재사용하지 않음 |
| UserOAuthAccount | 10 | 1 | D01 · 현 키 재사용. provider+주체의 신뢰 범위 확인 전 병합 금지 |
| AuthDevice | 11 | 1 | D01 · lastAuthOrder 추가. 같은 U·슬롯의 늦은 발급 차단 |
| AuthSession | 12 | 2 | D01 · loginVersion·eventRevision 추가. 기기·U 고정, refresh 전이와 새 로그인 분리 |
| ViewDefinition | 14 | 5 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewAttributeSettingDefinition | 16 | 5 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewFilterGroupDefinition | 10 | 5 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewFilterConditionDefinition | 15 | 6 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewSortDefinition | 13 | 5 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewGroupDefinition | 14 | 5 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewGroupSettingDefinition | 17 | 8 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewWidgetDefinition | 13 | 5 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewWorkDependencyDefinition | 13 | 7 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |
| ViewFavoriteDefinition | 9 | 5 | 기존 화면 설정 유지. 단일 ID 참조만으로 새 업무 공간을 인가하지 않음 |

- 현행 32개 중 열 변경 후보 5개(신규 열 9개), 열 추가 없이 유일성 강화 1개, 기존 키로 자격 연결 조건만 강화 1개다. 나머지 25개는 테이블 변경 없이 보존하고 기존 진입점의 접근 검사는 별도로 이행한다. 새 FK가 부모를 참조한다고 부모를 신설로 세지 않았다. 새 enum 값은 사용 T 전에 반영하며 WorkspaceMemberRole의 기존 ADMIN·MEMBER와 플랫폼 역할을 바꾸어 넣지 않는다.
- 75개 파일에서 CREATE TABLE 96회, 기존 이름 변경 5회, 앞서 생성된 표의 DROP 64회, 남은 이름 32개다. ListDefinition은 제거 후 재생성되어 **현재 없는 이름 63개**와 분리한다. 재구축 직전 이 저장소에 생성 이력이 없는 View 계열 10개에 대한 방어적 DROP IF EXISTS는 실제 존재나 유실의 증거로 세지 않았다. 소문자 표 3개와 SelectOptionDefinition·StatusOptionDefinition의 개명도 삭제로 세지 않았다.
- 과거에만 확인된 물리명 63개. AccountDeletionRequest, AdminAuditLog, AdminOperationCheckRun, AdminSensitiveAccessLog, AiJob, AiProviderCallLog, AiWeeklySalesReport, AiWeeklySalesReportSuggestion, BrowserPushSubscription, BusinessCardScanLog, Company, CompanyField, CompanyMemoLog, CompanyRegion, CompanyUserPrivateMemoLog, Contact, ContactDepartment, ContactJobGrade, ContactMemoLog, ContactUserPrivateMemoLog, Deal, DealActivity, DealCompany, DealContact, DealFollowingActionLog, DealMemoLog, DealProduct, ExternalCalendarConnection, ExternalCalendarSource, ExternalEmailConnection, ExternalEmailOAuthState, FollowUpConsentNotice, FollowUpDeliveryAttempt, FollowUpMessage, FollowUpMessageTarget, ImportJob, ImportJobError, ImportJobRow, ImportTemplate, ImportUploadedFile, ImportUserLog, ImportUserLogRow, MeetingNote, MeetingNoteCompany, MeetingNoteContact, MeetingNoteDeal, MeetingNoteProduct, Notification, NotificationDeliveryAttempt, Product, ProductAnalyticsEvent, ProductCategory, ProductMemoLog, ProductStatus, ProductUserPrivateMemoLog, RetentionCohortSnapshot, Schedule, ScheduleDeal, SmsSenderNumber, TrashRecoveryRequest, UserActivationSnapshot, UserDataExportRequest, UserNotificationSetting. 예전 Company·Product·ImportJob·ExternalCalendarConnection·AccountDeletionRequest의 이름이나 COMMENT는 현재 회사·서비스·비용 반입·일정·삭제 확인의 출처가 아니다. 회수할 실제 자료가 있으면 원래 키·소유권·시점·정리 승인과 중복을 대사하기 전 자동 적재하지 않는다.
- 물리 열은 UUID 160·text 88·timestamptz(3) 78·date 2·integer 16·jsonb 16·boolean 10·decimal(30,10) 3·enum 33이다. 20260914의 조건부 동적 SQL은 네 인증 표의 17열을 UTC로 해석한다. 이미 변환된 열을 다시 이동하지 않는다. Actor.workspaceMemberId와 RecordAttributeValueDefinition.attributeType의 NOT NULL 추가, AttributeDefinition.objectDefinitionId의 해제, UserRole 개명과 OAuthProvider 재정의까지 반영했다. 범용 수치형을 청구·시간 정밀도 규칙으로 옮기지 않는다.
- 저장소의 명시적 COMMENT ON TABLE/COLUMN과 이름 변경을 현 이름으로 추적하면 표 5개(User·UserOAuthAccount·AuthDevice·AuthSession·Actor), 열 60개(User 17·외부 연결 10·기기 11·세션 12·Actor 9·ObjectDefinition.recordTitleAttributeDefinitionId 1)에 대응 문장이 확인되지 않는다. 존재하는 문장도 한글·의미 일치가 자동 보장되지 않는다(예: User.platformRole 영문). [DB07](COMMON/DB-SCHEMA/COMMON.md#comments)을 적용해 전환 전에 기존 카탈로그·Prisma 설명과 차집합을 구하고, 확인한 차이만 새 migration으로 보완한다. 과거 SQL을 고치지 않는다.
- BE 패키지 범위 ^6.0.0, 잠금 파일의 Prisma와 client 6.19.3 기준이다. 기존 PrismaReadSnapshotRunner는 읽기 전용 RR과 잘못된 context 거절을 제공한다. 실제 프로젝트·장부·파일·위임 저장 함수, 전용 role, 권한 회수와 최종 RC까지 제공하는 근거가 아니다. prisma-workspace-access-query.repository의 첫 Actor 선택과 onboarding의 OWNER 우선 조회, 기존 소속 복합 유일 키를 쓰는 소비자를 바꾸기 전에는 미가입·회수·새 M 병행 쓰기를 막는다. 일반 조회·조직·기존 View 경로도 포함한다.
- DB 버전·적용 순서·이전 백필과 실제 데이터 상태·배포 권한은 미확인 운영 조건이다. 컬럼 지정 SET NULL·부분 유일·지연 관계·함수 권한은 실제 서버와 격리 이행에서 확인한다. 기존 CASCADE의 물리 삭제를 회수로 사용하지 않는다. 이행 실패 시 쓰기를 닫고 영향 집합·승인된 기준선·시퀀스와 독립적인 파기 목록을 대사한다. 새 상태를 구형 writer에 노출한 채 코드만 되돌리지 않는다.

<a id="stage6-runner"></a>
## 6단계 4차 · 현재 연결 경계와 전환 조건

**7-B02 반영**. [보호 변경 실행기](../../BE/src/shared/infrastructure/prisma/prisma-protected-change.ts)는 소유 어댑터가 승인 함수와 실행자 전용 연결을 지정해야 동작한다. [요청 문맥](../../BE/src/shared/infrastructure/prisma/prisma-transaction-scope.ts)은 보호 조회·변경이 공유한다. [실제 역할·대기·취소 시험](EXECUTION_PLAN.md#stage7-b02-review)은 빈 전용 PostgreSQL에서 합성 전이로만 진행했다. 기존 Prisma 기본 연결과 아래 업무 writer의 실제 권한·이행은 별도 확인 대상이다.

**7-B03 반영**. [전이 증거](COMMON/DB-SCHEMA/COMMON.md#transition-evidence)만 추가해 [현재 Prisma](../../BE/prisma/schema.prisma) 모델은 33개, SQL은 76개다. 앞선 32개·75개는 조사 시점의 수치다. 기존 User·Workspace·WorkspaceMember·Actor에는 역관계만 추가했다. 기존 FK 부모 삭제가 새 이력을 지우지 못하도록 RESTRICT를 적용했다. 실자료 이행·업무별 쓰기는 닫혀 있다. [격리 시험과 복원 범위](EXECUTION_PLAN.md#stage7-b03-review)를 참조한다.

<a id="b05-empty-dir"></a>

**이행 주의**. 검토한 작업 트리에만 SQL이 없는 `20261016010000_align_view_schema_and_add_favorites` 디렉터리가 남아 있었다. 이 구성을 복제한 신규 DB에서 Prisma 6.19.3 `migrate deploy`는 72개 이행 뒤 P3015로 정지했다. 앞서 적용된 이력은 그대로 남는다. 격리 시험의 SQL 순차 실행은 Prisma의 이력 관리와 다르다. Git에 포함할 실제 SQL 76개만 있는 별도 복제본에서 빈 DB 전체 적용과 두 번째 무변경을 확인했다. 기존 디렉터리·이력은 보존한다. 해당 환경에서 실제 이행은 배포 산출물과 대상 이력·체크섬의 일치 및 기존 자료 보존을 확인한 다음에만 진행한다. 누락 SQL을 추정 생성하거나 임의로 적용 완료 표시하지 않는다.

**7-B01 반영**. [보호 조회](../../BE/src/shared/infrastructure/prisma/prisma-protected-read.ts)는 [공유 포트](../../BE/src/shared/application/ports/transaction-manager.port.ts)의 별도 토큰으로 호출한다. 아래는 변경 전 관찰과 후속 업무 전환 조건이다. [격리 시험](EXECUTION_PLAN.md#stage7-b01)에서 확인한 읽기 전용 두 단계의 수명 검사를 기존 업무 전체나 DB 권한 검증으로 확대하지 않는다.

- [PrismaTransactionManager와 읽기 runner](../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)의 읽기용 RepeatableRead에 READ ONLY, statement 15초·T 20초·maxWait 5초가 있다. 기존 쓰기 경로의 timeout 옵션으로 잠금형 최신 확인·일관된 접근 범위·남은 총예산이 자동 공급되지 않는다. 기존 View timeout 변환도 다른 업무의 commit 판정이나 공통 503 근거로 확대하지 않는다.
- [공간 조회](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)는 기본 client의 findFirst와 actors[0]으로도 값을 만들 수 있다. 신규 인가에서는 같은 T에서 현재 U·W·활성 M과 그 사람 Actor가 정확히 하나인지, W/M 판과 요구한 부모까지 검사한다. 기본 연결을 다시 쓰면 RR의 동일 관찰과 잠금 후 현재 판정이 모두 깨질 수 있다.
- [네 실행 문맥](COMMON/DB-SCHEMA/COMMON.md#stage6-cross-db)을 구분해 필요한 port부터 전환한다. 기존 일반 조회와의 호환 경계 바깥에서는 context 누락·다른 연결·파기된 context 및 직접 쓰기를 차단한다. 프록시·실제 DB role·RLS·잠금 문장·제한 함수와 제약의 오류 전파·연결 회수는 아직 검증하지 않았다. 기능을 열기 전에 구 writer 및 남은 처리자를 함께 차단하고 격리 복원에서 확인한다.

<a id="b05-source"></a>
## 7-07 자격 이행의 출발점 · 2026-12-30 KST

`a5fa5b82`의 소스와 이력 파일 대조다. [이행 계약](COMMON/DB-SCHEMA/AUTH.md#b05-migration)과 [검증 순서](BE-TODO/DB-SCHEMA.md#b05-runbook)에 적용한다. 접속 환경의 스키마·실행 권한·보유 자료는 조사 전이다.

**이력 공백은 두 종류다.** [DB_SCHEMA의 당시 기록](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/README.md)과 [View 적용 이력](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/CRM_CORE_SCHEMA_DRAFT.md)에 따르면 `20261013050000_create_view_definitions`와 `20261013060000_remove_view_query_indexes`는 당시 DB에만 이력이 있었다. 두 원본 SQL은 이번 소스에도 없다. 아래 77개 경로에 두 건을 더하거나 현재 DB에 적용됐다고 추정하지 않는다. [SQL 없는 별도 경로](#b05-empty-dir)와 원인이 다르다. 대상별 이력·체크섬과 신뢰한 배포 자료를 조사하기 전 실자료 변경을 막는다. 기존 이력·디렉터리 수정, 원본 추정 생성, reset으로 공백을 숨기지 않는다.

| 경계 | 실제 자료와 코드에서 확인한 범위 | 이행 판단 |
| --- | --- | --- |
| 물리 구조 | [Prisma](../../BE/prisma/schema.prisma) 33모델·25개 enum. User 20열, UserOAuthAccount 10열, AuthDevice 11열, AuthSession 12열. 네 UUID PK, User FK 3개와 세션→기기 단독 FK 1개는 삭제 RESTRICT·갱신 CASCADE. 비PK 색인은 순서대로 3·2·3·4개로 외부 키 쌍만 UNIQUE | 기기·세션 소유자 일치, 활성 수, 현재 해시 유일성, 세대·회전 증거는 현 구조로 보장되지 않는다. 독립 Admin 모델도 없다 |
| [이력](../../BE/prisma/migrations) | 20260611000000 네 표, 06-14 시간대, 07-08 언어·가입/최근 로그인, 07-21 제공자 enum 재작성, 07-28 국가·통화와 LINE 추가. 09-14 직무 선택과 기존 timestamp의 UTC 해석·timestamptz(3) 정렬, 09-15 role·UserRole·색인명 변경과 User.id DB 기본값. 나머지 세 id는 Prisma uuid()라 직접 쓰기에 DB 생성 보장을 전제하지 않는다 | 파일상 최종 열·열거형·기본·참조는 현 네 모델에 대응한다. [도입·제거 관계](COMMON/DB-SCHEMA/AUTH.md#b05-history)와 과거 분석·메일 연동 표를 현 자격 근거에서 뺀다. SQL 76개와 하위 이행 디렉터리 77개를 구분한다. [빈 경로와 P3015](#b05-empty-dir) 참조 |
| [외부 검증](../../BE/src/shared/infrastructure/supabase/supabase-jwt-verifier.adapter.ts) | 서명·issuer·audience와 sub 확인. provider 후보에 사용자 metadata도 포함하며 providerAccountId는 user_metadata의 provider_id → sub → 중개자 sub 순이다. 메일은 trim·소문자화하며 명시적 미검증을 제외한다. 확인 신호 부재가 반드시 거절되는 구조는 아니다. 런타임 Google·Apple·LINE과 저장 enum의 KAKAO를 구분한다 | [현행 설명](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/AUTH_USER_SCHEMA.md)의 verified 표현만으로 과거 검증을 추정하지 않는다. JWT 검증 성공도 개별 metadata의 변경 불가능성을 증명하지 않는다 |
| [교환](../../BE/src/modules/auth/application/use-cases/exchange-external-auth-token.use-case.ts)과 [저장소](../../BE/src/modules/auth/infrastructure/persistence/prisma-auth.repository.ts) | 외부 확인 후 저장소 T에서 provider 키 우선, 미발견 시 legacy authUserId 갱신, 이어 같은 정규화 주소로 deletedAt이 없는 첫 User(createdAt·id순)에 연결하거나 가입한다. 초기 관리자 주소 설정으로 ADMIN 부여 가능. 사용자 상태 확인 후 같은 슬롯은 기기값의 trim 후 길이를 검사하되 원래 입력으로 해시 비교·교체, 같은 기기의 유효 ACTIVE 세션 재사용. 대표 외부 ID는 연결 생성시각순 첫 값 | 키 선점·다른 키 동시 존재·자동 연결·승격을 이행 규칙으로 복제하지 않는다. 최초 로그인 기록이나 성공 로그가 commit 증거가 되지 않는다. 만료 ACTIVE가 남은 채 새 세션이 생길 수 있다 |
| [접근](../../BE/src/modules/auth/application/use-cases/resolve-current-user.use-case.ts)·[회전](../../BE/src/modules/auth/application/use-cases/refresh-app-token.use-case.ts)·[회수](../../BE/src/modules/auth/application/use-cases/logout.use-case.ts) | App JWT의 sub·sessionId로 세션 귀속·상태·회수·기한과 User.status를 확인한다. 현 문맥에는 세대가 없고 기기 활성·deletedAt까지 공동 검사하지 않는다. refresh는 Origin·해시 조회 뒤 id로 갱신하고 서명·본인 조회가 이어진다. 로그아웃은 id로 회수하고 기기 교체는 활성 세션들을 회수한다. 두 회수 모두 해시를 지우지 않는다 | 이전 해시 조건부 갱신·세대 비교·보안 사건의 공동 확정은 후속이다. 활성값 하나, 회수 후 해시 잔존, 최근 시각만으로 발급 순서·이전 해시·소지자를 증명할 수 없다. 현재 BE에서 계정 정지·해제와 세션 일괄 회수를 함께 쓰는 경로는 확인되지 않았다 |
| 세션 소비 | [응답](../../BE/src/modules/auth/application/auth-response.ts)은 accessToken·accessTokenExpiresAt·refreshToken=null·user, 교환 시 device 요약을 준다. [쿠키](../../BE/src/modules/auth/presentation/http/auth-cookie.service.ts)는 고정 이름·HttpOnly·Lax·/api/auth/refresh, Secure는 설정에 따른다. [User](../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts)는 메모리 계정, [Admin](../../FE/admin-web/src/features/auth/auth-provider.tsx)은 입력 토큰으로 /admin/api/me를 확인한다 | AdminGuard는 현 App 사용자 중 platformRole=ADMIN을 검사한다. 앱·토큰 보관은 별도여도 동일 서버 계정·세션 폐기의 영향을 받는다. Admin의 로컬 logout은 서버 회수 증거가 아니다. [공간 조회](../../BE/src/modules/workspace/infrastructure/persistence/prisma-workspace-access-query.repository.ts)는 현재 사람 Actor를 생성시각·id순 하나만 취해 중복을 검출하지 못한다 |

**공간 경계**. 09-13 Workspace·WorkspaceMember, 09-18 Actor와 09-21 소속 복합 FK가 선행한다. 현 소속의 userId는 필수, UNIQUE(workspaceId,userId)·UNIQUE(id,workspaceId)와 OWNER·ADMIN·MEMBER가 있다. Actor의 (workspaceMemberId,workspaceId) 참조는 같은 공간만 보장한다. 사람 단일성, JOINED·REVOKED·PENDING, 소속 revision과 공간 accessRevision은 [후속 후보](COMMON/DB-SCHEMA/WORKSPACE_TEAM.md#dictionary)다. 실제 User→소속과 소속→Actor의 삭제 CASCADE가 남아 있어 계정을 삭제해 충돌을 해소하지 않는다.

**시험의 증명 범위**. [교환 시험](../../BE/src/modules/auth/application/use-cases/exchange-external-auth-token.use-case.spec.ts)은 초기 ADMIN·기존 이메일 연결·legacy 승격·같은 기기의 활성 행 재사용을 기존 기대값으로 둔다. [현재 사용자](../../BE/src/modules/auth/application/use-cases/resolve-current-user.use-case.spec.ts)와 [쿠키](../../BE/src/modules/auth/presentation/http/auth-cookie.service.spec.ts)의 활성·회수·비활성 및 경로별 설정 검사는 이행 대조와 구형 발급 구분을 대신하지 않는다. local 목이나 공급자 목록·LINE metadata 정규화도 실제 소유 증명이 아니다. 07에서는 이 소비 회귀를 보존하고 실제 전환 때 구 계약과 승인된 새 기준을 분리 검증한다. 이번에는 소스만 읽었다.

<a id="b06-source"></a>
## 7-B06 · 관리자 확인에서 실제로 검사하는 값 · 2026-12-31 KST

[기존 controller](../../BE/src/modules/auth/presentation/http/me.controller.ts)는 AuthGuard → AdminGuard → GetMe → [응답 mapper](../../BE/src/modules/auth/application/auth-response.ts) 순이다. [현재 사용자 해석](../../BE/src/modules/auth/application/use-cases/resolve-current-user.use-case.ts)은 [App token](../../BE/src/modules/auth/infrastructure/security/jose-app-token-issuer.adapter.ts)의 사용자·세션으로 [저장소](../../BE/src/modules/auth/infrastructure/persistence/prisma-auth.repository.ts)에서 세션과 User를 조회한다. 세션 소유·상태·revokedAt·expiresAt과 User.status를 확인한다. 활성 기기 귀속·deletedAt·로그인 세대는 이 조회에서 확인하지 않는다. [AdminGuard](../../BE/src/shared/presentation/guards/admin.guard.ts)는 이 문맥의 역할을 검사한다. [GetMe](../../BE/src/modules/auth/application/use-cases/get-me.use-case.ts)는 id로 재조회한 사용자의 상태만 확인하고 mapper는 ADMIN 상수를 넣는다. 그 사이 권한 변경을 감지한다는 보장은 없다.

[외부 교환](../../BE/src/modules/auth/application/use-cases/exchange-external-auth-token.use-case.ts)은 설정된 초기 관리자 이메일 일치로 생성·갱신에 역할을 전달할 수 있다. 08은 이 경로를 호출하지 않는다. [Guard 단위 시험](../../BE/src/shared/presentation/guards/admin.guard.spec.ts)은 이미 만들어진 문맥을 사용한다. 서명·현재 DB·Guard 이후 회수·실제 브라우저 판정은 [별도 수용 대상](COMMON/PLANNING-REVIEW.md#b06-gate)이다. [제품 schema](../../BE/prisma/schema.prisma)와 [07 격리 확장](../../BE/test/credentials/expand.sql)을 구분한다. 실제 DB나 설정값을 읽지 않았다.
