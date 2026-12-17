# TEAM API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: WorkspaceMembership application; Auth/Projects 공개 port. 데이터 객체: [D02](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: WorkspaceMember/Actor 기반 재사용 후보지만 FE 초대 역할/프로젝트 scope/회수 계약은 신규 HTTP. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-TEAM-01](#api-team-01) | 팀 소속·초대·프로젝트 팀원 선택지 | `GET /api/workspaces/:workspaceId/memberships` | 신규 |
| [API-TEAM-02](#api-team-02) | 팀 초대 생성 | `POST /api/workspaces/:workspaceId/invitations` | 신규 |
| [API-TEAM-03](#api-team-03) | 초대 수락용 제한 정보 | `GET /api/public/workspaces/:workspaceId/invitations/:invitationId` | 신규 |
| [API-TEAM-04](#api-team-04) | 초대 수락과 기존·신규 계정 연결 | `POST /api/public/workspaces/:workspaceId/invitations/:invitationId/acceptance` | 신규 |
| [API-TEAM-05](#api-team-05) | 초대·가입 소속 접근 회수 | `DELETE /api/workspaces/:workspaceId/memberships/:membershipId` | 신규 |

<a id="api-team-01"></a>
## API-TEAM-01 — 팀 소속·초대·프로젝트 팀원 선택지

- **연결 요구·관계:** [REQ-TEAM-001](../../FUNCTIONAL_SPEC.md#fn-req-team-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-001) · [REQ-TSK-001](../../FUNCTIONAL_SPEC.md#fn-req-tsk-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-001) · [REQ-TSK-003](../../FUNCTIONAL_SPEC.md#fn-req-tsk-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-003) · [REQ-TSK-004](../../FUNCTIONAL_SPEC.md#fn-req-tsk-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-004) · [REQ-TIM-001](../../FUNCTIONAL_SPEC.md#fn-req-tim-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-001)
- **호출 화면·소비자:** User Web — `/app/settings/team`, 현재 공간·도메인 접근 범위 / 전체/프로젝트 할 일의 생성, 접근 가능한 프로젝트 / 생성된 할 일 상세, 접근 가능한 프로젝트 / 같은 작업의 하위 작업 / `/app/time-tracking` 시간 추가·작업 시간 영역, 자기 팀원 자격; 대리 지정은 Owner 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** WorkspaceMembership application; Auth/Projects 공개 port. 팀 소속·초대·프로젝트 팀원 선택지; D02 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/memberships` · 기본 팀 목록은 N(초대 소속 차단). projectId가 있는 담당자 선택 projection은 J+현재 접근 가능한 프로젝트이고 joined만 허용한다.
- **요청 DTO 후보 `TeamListRequest`:** query projectId?:id,status?:joined/pending/expired + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TeamListResponse`:** 200 기본 팀 목록은 membershipId,userId:null|id,name,email,role,status,projectIds,allProjects,joinedAt:null|UTC,revision. projectId 선택 projection은 membershipId/name과 선택에 필요한 상태만 반환하며 이메일·다른 프로젝트·전체 초대 목록을 노출하지 않는다.
- **처리·데이터 연결:** Team/Workspace query로실제소속행반환. 프로젝트담당선택은joined와프로젝트범위제한. userID와행ID구분.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 팀전체목록권한과작업선택지 projection을별도로판정; 선택지는다른멤버불필요개인정보제외. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-team-store.ts](<../../../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [task-types.ts](<../../../../FE/user-web/src/features/tasks/model/task-types.ts>) · [task-panel.tsx](<../../../../FE/user-web/src/features/tasks/components/task-panel.tsx>) · [수정/이동 제한](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [time-types.ts](<../../../../FE/user-web/src/features/time-tracking/model/time-types.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>) · [수동 초기값](<../../../../FE/user-web/src/features/time-tracking/components/time-entry-host.tsx>) · [프로젝트 변경/요율](<../../../../FE/user-web/src/features/time-tracking/components/manual-time-form.tsx>) · [project-settings.ts](<../../../../FE/user-web/src/features/projects/model/project-settings.ts>). event key `onehand.team.list.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-team-02"></a>
## API-TEAM-02 — 팀 초대 생성

- **연결 요구·관계:** [REQ-TEAM-002](../../FUNCTIONAL_SPEC.md#fn-req-team-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-002)
- **호출 화면·소비자:** User Web — 팀 초대 창, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** WorkspaceMembership application; Auth/Projects 공개 port. 팀 초대 생성; D02 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/invitations` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TeamInviteRequest`:** body email:string≤254,role:Collaborator/Partner,projectIds:id[]. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TeamInviteResponse`:** 201 invitationId,membershipId,status:pending,expiresAt?,deliveryStatus?. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 역할/중복/프로젝트검증. Partner allProjects=true/빈projectIds,Collaborator선택중복제거/빈배열허용.
- **저장·rollback·이력:** T/E: 초대+pending행+프로젝트범위+의도T; 실초대전달확정시outbox/메일DB밖. 저장과발송성공구분. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TEAM-02+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 중복관계/이메일,400 scope/role. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 기존FE메일미발송,서비스연결의실제전달조건은Q-027. 초대저장만으로joined/전역재무권한안줌. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-team-store.ts](<../../../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.team.invite.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-team-03"></a>
## API-TEAM-03 — 초대 수락용 제한 정보

- **연결 요구·관계:** [REQ-TEAM-003](../../FUNCTIONAL_SPEC.md#fn-req-team-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-003)
- **호출 화면·소비자:** 공개/인증 경계 — `/invite/:workspaceId/:invitationId` 또는 앱 초대 주소 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** WorkspaceMembership application; Auth/Projects 공개 port. 초대 수락용 제한 정보; D02 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/public/workspaces/:workspaceId/invitations/:invitationId` · S. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TeamInvitationRequest`:** path workspaceId/invitationId 필수; 초대 proof는 제한 header 또는 HttpOnly cookie 후보. 최초 초대 링크 교환과 proof 전달/만료 방식은5단계에서 확정하며 ID만으로 접근을 허용하지 않는다. GET body 없음; query에 비밀 proof를 넣거나 로그에 남기지 않는다.
- **응답 DTO 후보 `TeamInvitationResponse`:** 200 invitationStatus,workspaceDisplay,role,recipientHint; 사용자비밀번호/전체팀목록없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 유효pending/대상문맥으로신규가입/기존로그인진입. 이메일원문노출/수신자검증은5단계보안계약.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재일반invite ID만으로실운영신원확인을완료했다고가정안함. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-team-store.ts](<../../../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.team.invitation.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-team-04"></a>
## API-TEAM-04 — 초대 수락과 기존·신규 계정 연결

- **연결 요구·관계:** [REQ-TEAM-003](../../FUNCTIONAL_SPEC.md#fn-req-team-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-003)
- **호출 화면·소비자:** 공개/인증 경계 — `/invite/:workspaceId/:invitationId` 또는 앱 초대 주소 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** WorkspaceMembership application; Auth/Projects 공개 port. 초대 수락과 기존·신규 계정 연결; D02 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/public/workspaces/:workspaceId/invitations/:invitationId/acceptance` · S+동일수신자검증 또는A. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TeamAcceptRequest`:** body proof:opaque,mode:existing/new,name?:string,password?:string(new시현재가입검증); 기존은header App bearer. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TeamAcceptResponse`:** 200/201 membershipId,userId,workspaceId,scope,sessionResult?. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** Auth/Workspace 공개application port협력으로수신계정확인→pending행joined→기존공간접근. 신규수락에새Owner공간생성안함.
- **저장·rollback·이력:** T/E: 로컬초대사용+동일팀행/계정연결/접근+의도원자; 외부신규자격은DB밖/결과기록. 기존다른공간/자격보존. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 수락 대상+검증된 수신자/초대 의도별로 동일 membership 결과만 복구한다. 신규 자격/비밀번호·세션 응답은 일반 업무 cache에서 재생하지 않는다(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 409 만료/회수/중복다른문맥,403 수신자불일치,400 가입필드. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 미확정실패같은의도재시도;동일수락은중복소속안만듦. 공급자자격/초대proof5단계. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [create-team-store.ts](<../../../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>). event key `onehand.team.accept.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-team-05"></a>
## API-TEAM-05 — 초대·가입 소속 접근 회수

- **연결 요구·관계:** [REQ-TEAM-004](../../FUNCTIONAL_SPEC.md#fn-req-team-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-team-004)
- **호출 화면·소비자:** User Web — 팀 행의 제거 확인, Owner 행동 중 `DELETE`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** WorkspaceMembership application; Auth/Projects 공개 port. 초대·가입 소속 접근 회수; D02 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `DELETE /api/workspaces/:workspaceId/memberships/:membershipId` · O+비Owner대상. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `TeamRevokeRequest`:** query expectedRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `TeamRevokeResponse`:** 204 body 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 대상확인→초대/그공간접근회수. task assigneeId·time memberId는그대로,현재이름은null/Former member,활동snapshot보존.
- **저장·rollback·이력:** T: 관계/프로젝트접근/초대상태/의도. 원계정/비밀번호/다른공간/업무기록삭제안함. 기존Actor cascade/restrict와충돌하지않는보존5단계. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-TEAM-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 Owner삭제/변경,403권한. FE관련query취소/접근새조회. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 다중기기즉시push회수는현재완료아님. 각서버요청의소속재검사필수,기존토큰만으로접근유지금지. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [team-row-menu.tsx](<../../../../FE/user-web/src/features/team/components/team-row-menu.tsx>) · [create-team-store.ts](<../../../../FE/user-web/src/features/team/data/create-team-store.ts>) · [create-auth-store.ts](<../../../../FE/user-web/src/features/mock-auth/data/create-auth-store.ts>) · [create-task-store.ts](<../../../../FE/user-web/src/features/tasks/data/create-task-store.ts>) · [create-time-store.ts](<../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts>). event key `onehand.team.revoke.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
