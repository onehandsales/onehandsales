# 1단계 기존 Backend·데이터 기반 대응

2026-12-16 KST · 기준 HEAD `49bccee12d332114aa42bd322d86859e2a631d8f` · **FE 업무 기준 채택 / 소스 대응 검토 완료 · 실제 재사용 판정은 후속 설계**

이 문서는 현재 코드의 재사용 후보와 차이를 요구사항에 연결한다. 새로운 endpoint·테이블·관계·DTO·마이그레이션을 설계한 문서가 아니다. 요구사항을 기존 모델에 맞춰 축소하거나 기존 데이터를 삭제하지 않는다. 실 DB 접속·migration·서버 기동·실계정 인증은 수행하지 않았다.

## 실제 데이터 흐름과 목표

현재 User Web: `main → locale/provider → router/page → feature hook/store → 메모리 원본`. 회사·고객·프로젝트·할 일·시간·문서·장부 등은 같은 앱 문서 수명의 목 저장소를 연결한다. 정상 경로에서 BE로 자동 전환하는 fallback은 없다. [조립 코드](../../FE/user-web/src/app/providers/app-providers.tsx)

현재 Admin Web: `토큰 입력 → admin-api-client → GET /admin/api/me → 서버의 관리자 여부 → 보호 화면`. 기존 BE API 호출 경계는 있지만 이번에 외부 연결을 실행 검증한 것은 아니다. [클라이언트](../../FE/admin-web/src/lib/admin-api-client.ts) · [인증](../../FE/admin-web/src/features/auth/auth-provider.tsx)

후속 목표: 각 요구의 권한·저장·오류·계산 기준을 명세화한 뒤 User Web을 실제 서버/공급자 처리와 연결한다. 기술 선택과 세부 계약은 이후 단계에서 검토하며 이번에는 요구 대응만 기록한다.

## 영역별 재사용 후보

| 영역·현재 소스 | 코드에 있는 기반 | 요구 대응 | 차이·다음 확인 |
| --- | --- | --- | --- |
| [Auth](../../BE/src/modules/auth), [현재 계정/관리자 확인](../../BE/src/modules/auth/presentation/http/me.controller.ts) | `api/auth/providers`, `exchange`, `refresh`, `logout`; 외부 토큰 교환·쿠키/세션 처리, `/api/me`·`/admin/api/me` | REQ-AUTH-001~006, REQ-ADM-001~002, REQ-QUA-008 | FE 메모리 비밀번호/소셜/메일/2FA와 직접 호환한다고 볼 수 없음. 제공자 설정, 실제 계정 연결·복구·기기 정책 Q-004·Q-027·Q-028 |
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
- 팀: 현재 FE의 기존 계정 초대 수락·가입 멤버 제거/해당 공간 접근 회수는 [팀 저장소](../../FE/user-web/src/features/team/data/create-team-store.ts)와 [목 인증](../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts)에서 확인했다. BE WorkspaceMember/TeamMember가 같은 처리와 다중 세션 회수를 보장하는지는 아직 미확인이다.
- 프로필/인증: 같은 이메일 필드 이름만으로 FE 프로필 수정이 BE 로그인 자격까지 변경한다는 계약을 만들지 않았다. 탈퇴·복구·메일 확인·2FA의 실제 정책은 Q-004·005다.

이 대조는 정적 등록/호출 경계 확인이다. 서버 기동, 외부 인증·DB 접속, 실제 endpoint 응답 검증은 하지 않았다.

## Prisma의 현재 모델과 의미 차이

정본 관찰: [schema.prisma](../../BE/prisma/schema.prisma). 현재 로컬 파일은 모델 32개, enum 25개다. 원격 DB와 같다고 확인한 결과는 아니다. [기존 DB 문서](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/README.md)·[전환 제안](../../AGENT/SOFTWARE_AGENT/DB_SCHEMA/BONSAI_SCHEMA_PLAN.md)은 재사용 검토 자료이며 이번 요구사항의 확정 스키마로 승격하지 않는다.

| 기존 묶음 | 모델 | 요구 대응·주의 |
| --- | --- | --- |
| 계정·인증 | User, UserOAuthAccount, AuthDevice, AuthSession | REQ-AUTH 전체, REQ-SET-004/007. 실제 이메일/소셜·세션 정책과 모델의 적합성을 대조 |
| 공간·행위자 | Workspace, WorkspaceMember, Team, TeamMember, Actor | REQ-NAV-001, REQ-TEAM 전체, REQ-QUA-004. 현재 FE 역할/초대와 기존 회원/팀 역할은 별개 |
| 범용 고객/업무 정보 | ObjectDefinition, ListDefinition, ListEntryDefinition, ListEntryValueDefinition, AttributeDefinition, RecordDefinition, RecordAttributeValueDefinition, SelectOption, StatusOption, RelationshipDefinition | 고객 필드·기존 업무 데이터의 기반 후보. Invoice/Receipt/TimeEntry 등의 전용 의미가 이미 보장된 것은 아님 |
| 접수 | ErrorReport, SupportRequest, PublicContactRequest | 오류·지원·문의 기록. 현재 FE 안내/반응 저장과 직접 연결 여부 확인 |
| 보기 | ViewDefinition, ViewAttributeSettingDefinition, ViewFilterGroupDefinition, ViewFilterConditionDefinition, ViewSortDefinition, ViewGroupDefinition, ViewGroupSettingDefinition, ViewWidgetDefinition, ViewWorkDependencyDefinition, ViewFavoriteDefinition | 조회/표시/조건 기반. 화면과 요구 없는 모델/enum을 새 기능으로 자동 포함하지 않음 |

권한 차이: FE 세션은 `owner/member`, 초대는 `Owner/Collaborator/Partner`와 프로젝트 범위를 표현한다. BE는 `PlatformRole(USER/ADMIN)`, `WorkspaceMemberRole(OWNER/ADMIN/MEMBER)`, `TeamMemberRole(MANAGER/MEMBER)`를 구분한다. 대응·권한 승계는 Q-003·Q-028이며 플랫폼 ADMIN을 업무 Owner와 같게 처리하지 않는다.

금액 차이: 회사/서비스/공개 생성기/장부와 프로젝트/문서의 지원 통화가 다르다. 목 금액 스케일·세금·요율 미입력·시간 정밀도를 하나의 확정 DB 타입으로 바로 옮기지 않는다. 현재 FE 계산·입력 조건을 먼저 기준으로 삼고 Q-002·Q-009·Q-013·Q-018 중 코드로 결정되지 않는 연결/동시성·경로 차이만 후속 설계에서 확인한다.

## 후속 검토에 넘길 사항

- 요구 ID별 기존 API/모델 재사용 판정은 후보 상태다. 누락 필드·권한·영속성·기존 데이터 전환 영향을 확인한 후 확정한다.
- 모든 영역의 저장 성공/취소/중복/동시 수정 요구는 FE 이벤트 처리와 서버 처리의 경계를 함께 검토한다. 아직 트랜잭션·endpoint·테이블을 정하지 않았다.
- 실제 외부 인증·메일·수납·제품 구독·캘린더·파일·은행 동작은 목 표본으로 완료 판정하지 않는다.
- 기존 DB/환경/브라우저 데이터·프로세스는 변경하지 않았다. 미실행 검증은 이 작업의 [실행 기록](EXECUTION_PLAN.md)에 남긴다.
