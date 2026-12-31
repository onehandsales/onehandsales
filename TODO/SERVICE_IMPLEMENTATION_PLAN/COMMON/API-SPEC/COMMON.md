# API 공통 계약 — 4단계 윤곽·5-1 상세 기준

2026-12-17 KST · **계약 상태: draft** · 4단계 윤곽 별도 검토 이력 유지. **5-1 별도 검토·보완 완료 / 최종 검토 범위 내 추가 발견 없음 / 후속 미결·검증 잔여 유지**. [이번 검토 기록](../../EXECUTION_PLAN.md#stage5-1-review-20261217)을 따른다. 영역별 상세 계약·실제 구현 검증 완료를 뜻하지 않는다. [5단계 재검토 1차](../../EXECUTION_PLAN.md#stage5-recheck-1) 반영 · draft.

정본 색인과 125개 대응은 [API_OUTLINE](../../API_OUTLINE.md). 이 파일과 영역별 `*_API.md`를 함께 읽는다. 공통 규칙을 상속한 항목도 실제 계약의 일부이며 영역별 예외가 우선한다. 경로·DTO 이름·HTTP/code는 후보이고 현재 구현을 뜻하지 않는다. [5-1](../../DETAILED_DESIGN_PLAN.md#unit-5-1)에 이어 [5-2 인증 01~08](AUTH_API.md#transport)은 별도 검토·보완 완료다. [5-3 인증](AUTH_API.md#challenge-wire)과 [설정 12](SETTINGS_API.md#api-settings-12)는 별도 검토·보완 완료다. [5-4 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-4-review-20261218). 5-5 별도 검토·보완 완료. 5-6 별도 검토·보완 완료. 5-7 별도 검토·보완 완료. 5-8 별도 검토·보완 완료. 5-9 별도 검토·보완 완료. 5-10 별도 검토·보완 완료. 5-11 별도 검토·보완 완료. 5-12 별도 검토·보완 완료, 5-13 별도 검토·보완 완료, 5-14 별도 검토·보완 완료, 5-15 별도 검토·보완 완료, 5-16 별도 검토·보완 완료, 5-17 별도 검토·보완 완료, 5-18 별도 검토·보완 완료, 5-19 별도 검토·보완 완료, 5-20 별도 검토·보완 완료, 5-21 별도 검토·보완 완료, 5-22 별도 검토·보완 완료, 5-23 별도 검토·보완 완료, 5-24 별도 검토·보완 완료, 5-25 별도 검토·보완 완료, 5-26 별도 검토·보완 완료, 5-27 별도 검토·보완 완료, 5-28 별도 검토·보완 완료, 5-29 별도 검토·보완 완료, 실제 구현은 미착수다. DB 공통 정본은 [DB-SCHEMA/COMMON](../DB-SCHEMA/COMMON.md)이며 같은 계약을 다른 문서에 복제하지 않는다.

<a id="architecture"></a>
## C01. 책임·계층·모듈 협력

**상태 적용 범위**. 상단 draft는 C01~C14의 상태다. [7-B04의 세 범위](#b04)만 B04-D1에 따라 confirmed다. [격리 구현과 별도 검토](../../EXECUTION_PLAN.md#stage7-b04-review)를 완료했으며 업무 경로는 전환하지 않았다.

`FE page → feature hook → 기능 data-source/HTTP adapter → API client → Nest presentation → application → domain/port → infrastructure` 흐름을 제안한다. 현재 User Web의 메모리 store를 곧바로 HTTP 계약으로 복사하지 않는다. Admin은 별도 `admin-api-client`와 `/admin/api/*` 경계를 유지한다. [B06-D1 승인](../../EXECUTION_PLAN.md#stage7-b06-confirmation)으로 [AUTH-08의 구 무본문 GET 매체 헤더 호환](AUTH_API.md#api-auth-08), [오류 우선순위·판독](AUTH_API.md#b06-errors)과 [성공 송신 직전 유효 기한 검사](../../BE-TODO/DB-SCHEMA.md#b06-server)만 해당 격리 경로의 공통부 적용 조건으로 confirmed다. 다른 GET·User 전송·7-B04의 확정 범위와 C01~C14 전체 상태는 유지한다.

- 단일 NestJS modular monolith. 영역별 담당 모듈명 중 업무 전용 모듈은 **신규 책임 후보**다. 서비스 분리/MSA 도입 승인이 아니다.
- presentation은 DTO·전달 위치·구조 검증, application은 사용자/작업공간/대상 권한·업무 순서·transaction, domain은 불변식, infrastructure는 Prisma·공급자·파일 구현을 맡는다.
- 다른 모듈의 repository를 직접 공유하지 않는다. 고객/프로젝트/팀/브랜딩/시간/입금은 소유 모듈의 공개 application/query port로 협력한다. 원자 변경 시 application의 transaction port와 구현에 중립적인 context를 공유하고 Prisma transaction client를 공개하지 않는다.
- 조회 도중 관계/권한이 바뀌는 경우 확정 구간에서 다시 검증한다. 여러 module에 걸친 명령은 각 항목의 책임 모듈이 전체 결과를 조정한다. UI가 복수 HTTP를 호출한다는 이유로 모두 하나의 transaction으로 묶지 않는다.
- Prisma·Supabase·HTTP Request/Response·공급자 SDK 타입, 구체 logger/config는 domain/application 계약에 직접 노출하지 않는다. 현재 구현의 위반 여부와 후속 신규 구현 규칙을 구분한다.

### 5-1 적용: port의 입력·결과와 확정 책임

공개 command/query port에는 C02에 맞는 접근 문맥(인증 주체 또는 제한 proof/익명 공개 문맥), 대상 ID, 필요한 입력값, 선택적인 구현 중립 transaction context를 전달한다. 인증된 본인 userId는 resolver 결과로 정하며 body의 userId/actorId를 그대로 신뢰하지 않는다. 공개 API를 위해 가짜 로그인 계정을 만들지 않는다. 반환은 업무 result/허용 projection이고 Prisma row·HTTP response·구체 logger를 전달하지 않는다. domain은 transaction context를 받지 않는다.

[현재 TransactionManager](../../../../BE/src/shared/application/ports/transaction-manager.port.ts)는 context와 timeout 옵션을 제공한다. [Prisma adapter](../../../../BE/src/shared/infrastructure/prisma/prisma-transaction-manager.ts)의 ReadSnapshotRunner는 읽기 전용 RepeatableRead이며 일반 write runner가 모든 격리 수준·재시도 정책을 이미 지원하는 것은 아니다. 후속 영역은 필요한 잠금/격리·공개 port의 context 전파를 설계하고, 기존 port 확장이 필요하면 호환 영향을 기록한다. 원자 처리 중 일부 port가 기본 client로 빠지는 구조는 허용하지 않는다.

<a id="access"></a>
## C02. 인증과 접근 범위

| 코드 | API 윤곽의 접근 의미 |
| --- | --- |
| P | App 세션 없이 허용된 공개 진입. 공개 콘텐츠는 게시/활성 대상의 허용 필드만 읽고, 가입·로그인·복구 요청은 각 AUTH 계약의 자격 검증을 수행. 내부 담당자·주소·메일·소속·자격/원시 파일 주소를 노출하지 않음 |
| A | 인증된 본인. userId는 서버 세션에서 결정하며 다른 사용자 ID를 body로 받아 본인으로 취급하지 않음 |
| W | 인증+현재 작업공간 소속. 각 feature의 초대 접근 제한을 추가 적용 |
| N | 인증+소속+현재 FE에서 초대 소속에 차단된 업무 영역. 고객/프로젝트 쓰기에는 별도 Owner 검사가 없으므로 O로 일괄 강화하지 않음 |
| J | 소속과 해당 프로젝트 접근. Collaborator는 선택 프로젝트(0개 가능), Partner는 모든 프로젝트. Partner에 고객/재무 등 전역 접근이 자동 생기지 않음 |
| O | 해당 작업공간 Owner+대상 관계/상태. 플랫폼 ADMIN이나 조직 Team MANAGER와 동일하지 않음 |
| S | 비로그인 challenge/초대/공개 제출의 제한된 권한. 대상·용도·만료·사용 상태 검증; ID 또는 입력 이메일만으로 본인 확인하지 않음 |
| ADM | 기존 AuthGuard+AdminGuard의 플랫폼 ADMIN. User API나 FE 역할 flag로 대체하지 않음 |

읽기/쓰기/공개 접근을 API별로 구분한다. 기존 WorkspaceAccessQuery의 단순 소속 boolean만으로 현재 프로젝트 범위/초대 제한을 충족했다고 판정하지 않는다. 다른 공간 ID/유출 대상은 404 후보로 은닉, 같은 공간에서 알려진 기능 권한 부족은 403 후보다. 구체 은닉 표는 5단계에서 검토한다.

식별자는 서로 바꿔 쓰지 않는다: FE `session.id/actorId`는 로그인 계정 ID, 팀 `TeamRow.id/memberId/assigneeId`는 소속 행 ID, 기존 BE `Actor.id`는 행위자 ID다. 회사 `contactId`는 계정 참조이며 CRM 담당자가 아니다. 신규 불투명 ID의 형식/UUID 채택과 기존 mock 접두 ID 변환은 5단계; 업무 ID·행위자·소속 권한·확정 상태/시각·합계는 서버가 결정한다. 사용자가 선택하는 작업 상태·단계·기한·수동 기록 날짜는 명시된 입력이며 서버가 허용 전이를 검증한다. 새 편집 항목의 clientItemKey와 이미 저장된 업무 ID를 구분한다.

Shared presentation 적용: AuthGuard는 CurrentUserResolver port로 현재 세션을 검증하고 CurrentUser decorator만 붙여 인증됐다고 간주하지 않는다. DTO 경계는 ValidationPipe의 whitelist/forbid/transform과 선언된 validator를 사용한다. 기존 UUID 경로는 ParseUUIDPipe 의미를 유지한다. body/query가 없어야 하는 경로에는 기존 EmptyRequestPipe 등으로 추가 입력을 거절하며, `constructor`/`__proto__` 등이 정규화 과정에서 사라져 검사를 우회하지 않도록 후속 검증한다.

### 5-1 적용: 접근 판정 순서

작업공간 업무에는 `현재 자격 → 현재 공간 소속 → 기능별 역할/초대 제한 → 대상의 공간/부모/프로젝트 → 대상 상태 → 요청된 하위 참조`를 application에서 판정한다. 이 순서를 모든 API의 선행조건으로 강제하지 않는다. A의 본인 프로필·세션과 ADM의 플랫폼 관리자 확인은 작업공간 소속을 요구하지 않고, P는 허용된 공개 진입·공개 projection, S는 대상/용도에 결합된 제한 자격을 검사한다. 초대 수락 전 아직 없는 소속을 요구해서도 안 된다. ASSET은 소비 업무의 A/N/J/O/P/S 문맥을 따른다.

DB FK는 같은 공간 관계를 보조하지만 역할/활성 상태를 보장하지 않는다. 저장과 회수의 경쟁은 확정 구간에서 관련 상태를 재검증·잠금 또는 조건부 변경으로 조정한다. 과거 기록 조회에는 과거 소속 ID를 보존하면서 현재 요청자의 접근을 검사한다. 동일 완료 의도 복구에서는 현재 인가와 새 업무 실행 조건을 분리한다. 삭제된 대상은 허용된 최소 소유/접수 기록으로 현재 접근을 검증하고 C06의 결과 복구를 적용하며, 과거 쓰기 상태·옛 revision 검사를 먼저 적용하지 않는다.

[기존 WorkspaceAccessQuery](../../../../BE/src/modules/workspace/application/ports/workspace-access-query.port.ts)는 membership 존재와 workspaceMemberId/actorId만 제공하며 프로젝트 접근/FE 초대 역할을 반환하지 않는다. [5-4 소유 port](../DB-SCHEMA/WORKSPACE_TEAM.md#access)로 현재 소속과 하위 대상까지 재검증한다. P/S의 공개 projection·proof 문맥, O의 공간 Owner와 ADM의 플랫폼 ADMIN은 별도 계약이다. 공개 응답의 이메일 입력·문서 ID·idempotency key만으로 인가하지 않는다.

**5-4 적용 후보**. [NAV-01](NAV_API.md#api-nav-01)에서 얻은 X-Workspace-Membership(UUID 한 개)과 X-Membership-Revision(0~2147483647 십진 정수 한 개)을 TEAM-01·02·05에 필수로 보낸다. 형식 오류는 400, 다른/회수된 소속은 403 또는 은닉 404, 같은 활성 소속의 판본 불일치는 409다. 현재 bearer로 확인한 계정·공간·소속과 서버에서 비교하는 기대값이다. 옛 명령이 재가입한 새 소속으로 확정되지 않게 한다. 동일 활성 소속의 TEAM-02·05는 현재 Owner 인가와 C06의 완료 키·입력 결합 검사를 먼저 한다. 이미 확정된 같은 명령만 요청자·대상의 이후 판본 변화와 분리해 최초 결과를 확인한다. 신규 쓰기는 요청자와 필요한 대상 판본을 각각 검사한다. 조회에 이 예외는 없다. 후속 공간 API는 같은 보호 조건과 구형 소비자 전환을 단위별로 확인한다. NAV-01, 수락 전 TEAM-03·04, 개인/공개/Admin에는 이 헤더를 강제하지 않는다. SETTINGS-12 confirm의 expectedContext.memberId는 같은 팀 행 키이며 recover에는 이전 소속이 필요 없다. TEAM-05는 조회에서 받은 대상 표시 확인값도 [별도 헤더](TEAM_API.md#api-team-05)로 받는다. 표시값·사용자 귀속·제거 권한은 서버 원본과 비교한다. [5-5 파일 전송](ASSET_API.md#transport)도 공간 내부 요청에서 같은 두 헤더를 사용한다. 본인 개인 사진·공개·제한 제출 경로는 각각의 자격으로 분리한다. [5-6 설정](SETTINGS_API.md#company-contract)의 01~04·06·07도 이 두 헤더를 쓴다. 변경 완료 재생은 같은 현재 소속의 저장 권한과 원 결과 조회권을 다시 확인한다. 01·06의 결과 확인 GET에는 현재 소속 판본이 필요하다. 공개 05에는 둘 다 없다. [5-9 프로젝트](PROJECT_API.md#wire)는 읽기·쓰기·결과 확인 전부에 같은 두 소속 헤더가 필요하다. 복구 시 최신 자격 확인과 원 실행권 판정은 분리한다. 5-10·11의 TASK-01~16도 조회·변경·결과 확인에 모두 적용한다. 현재 요청의 소속 판본과 최초 결합 때의 실행 판본은 [별도 조건](TASK_API.md#task-result)이다. [5-12 시간](TIME_API.md#time-wire)도 두 소속 헤더를 모든 view와 저장에 요구한다. 결과 GET과 POST 재생은 최신 판본으로 자격을 확인한다. 미확정 의도 재개에는 최초 판본·로그인 세대까지 필요하다. X-Time-Result는 result만, Idempotency-Key는 저장만 허용하고 preflight에 각각 등록한다. 5-13 SERVICE-01~06도 조회·재생·변경에 두 최신 소속 헤더를 사용한다. BOUND 재개에는 최초 소속 판본과 원 로그인 세대까지 필요하다. X-Service-Result는 01 result 전용으로 preflight에 허용한다. [5-14 제안](DOCUMENT_API.md#proposal-wire)도 전부 두 최신 소속 헤더를 요구한다. X-Proposal-Intent는 01 create-context, X-Proposal-Result는 01 또는 07 result에서만 허용하고 preflight에 등록한다. 07~09도 위 두 최신 소속 헤더가 필수다. [계약 10~13](DOCUMENT_API.md#contract-transport)도 두 최신 소속 헤더가 필수다. X-Contract-Result는 10 result 전용, X-Asset-Draft는 11의 SOW 결합에만 사용하고 해당 preflight를 허용한다. TEAM-02는 신규 실행 시 명단의 공간 판본도 검사한다. TEAM-02·05의 [X-Team-Mode](TEAM_API.md#team-outcomes)는 필수이며 result는 완료 확인만 허용한다. CLIENT-01~08도 두 최신 소속 헤더를 요구한다. 청구·폼·일정·장부·구독·검색은 C12의 각 행과 개별 분기를 따른다. 공개·제한·본인 전용에 공간 헤더를 일괄 적용하지 않는다.

<a id="wire"></a>
## C03. 전달 위치·타입·DTO·응답

각 API의 request/response 타입 표기는 구현 코드가 아닌 DTO 후보의 주요 필드다. 표기법은 `field:type` 필수·non-null, `field?:type` 선택(누락 의미는 아래), `field:type|null` 명시 null 허용, `[]` 배열이다. 별도 필수/선택 설명이 우선하며 union은 `/`로 표시한다.

| 요소 | 후보 계약 |
| --- | --- |
| path | 경로의 `:workspaceId/:id/...`는 해당 소유 객체의 불투명 ID 문자열 필수. 중첩 관계를 모두 확인. `:slug`는 공개 회사 주소이고 전역 유일 조건 적용 |
| query | GET 필터/검색/정렬/페이지. 타입·허용 enum/range 검사, 미지 필드 거절. 개인 정보인 검색어는 로그/request context에 남기지 않음 |
| header | 보호 API의 `Authorization: Bearer <App access token>`, `X-Request-Id`는 추적용. 변경 의도는 아래 `Idempotency-Key` 후보. 소속/역할은 header/body의 주장으로 신뢰하지 않음. [5-5의 신규 편집 문맥](ASSET_API.md#consumers)이 필요한 부모 저장에만 X-Asset-Draft 단일 헤더를 허용하고 preflight에 포함한다. ASSET-01 자체는 meta.draftId로 받는다. 이 키는 인가·중복 방지 키로 쓰지 않는다 |
| cookie | 현재 refresh cookie는 HttpOnly 경계. 인증 API의 cookie/Origin 검사를 유지하고 bearer 업무 API에 쿠키 인증을 묵시 추가하지 않음. [전송·Origin·CORS 설계](AUTH_API.md#transport)의 [세대 선택값·05 전용 헤더](AUTH_API.md#browser-context)는 5-2의 변경 후보이며 기존 서버에 없음 · [5-3 제한 쿠키](AUTH_API.md#challenge-wire)는 목적과 발급 계열 전용이며 App 권한이 없다 |
| body | 명령 DTO. GET과 아래 여섯 DELETE는 본문이 없다. TEAM-05·CLIENT-06·SERVICE-05만 query expectedRevision 필수. FORM-10·LEDGER-04·SUBSCRIPTION-07은 query도 금지한다. 원 의도는 지정 헤더로 보낸다. 다른 변경의 expectedRevision은 body 정수≥0 후보 |
| 누락/null/빈 문자열 | PATCH 누락=유지, null=명시 해제 가능 필드만, 빈 문자열=검증 후 각 기능의 공란 의미. 명시 저장 PUT의 편집 필드는 모두 전달하며 필수 필드 누락을 임의 초기화로 보완하지 않음. optional 설명이 있으면 그 의미 우선 |
| 문자열/숫자 | ID/이메일/날짜는 문자열. 입력 금액/수량은 일반 십진 문자열 후보(지수·NaN/Infinity 거절), 응답 정수는 필드별 JSON number 또는 십진 문자열로 고정한다. 같은 이름도 행과 합계가 다르다. 아래 C03 대조표를 적용한다. 0·null·미입력은 구분. bool을 문자열 truthy로 해석하지 않음 |
| 결과 | 조회200, 생성201, 수정/확정200, 삭제204(body 없음), 외부 접수202 후보. 기존 API의 실제 status는 별도 관찰을 우선하며 변경 영향을 명시. 성공 응답은 필요한 DTO만, 내부 모델 전체 직렬화 금지 |

응답의 nullable은 미지정·연결 없음·제거된 표시값 외에 개별 DTO가 명시한 필드별 비공개(TEAM-01 email, NAV-01 companySummary 등)도 포함한다. 해당 값으로 실재 여부를 판별하거나 전체 저장에 덮어쓰지 않는다. 자격·업무 접근 거절이나 조회 실패를 null 성공으로 숨기지 않는다. `id/revision/createdAt/updatedAt` 중 해당 업무에 필요한 값만 반환한다. 신규 업무 DTO의 `...Summary`는 목록 표시, `...Detail`은 편집/미리보기에 필요한 해당 업무값으로 제한한다. 상세 세부 enum/전체 필드 스키마는 5단계에서 확정한다.

표기 예: `assigneeId:null`은 담당 해제, PATCH에서 assigneeId 누락은 유지, `description:""`은 허용된 설명 비우기다. `rate:null`은 미입력, `rate:"0.00"`은 명시0이다. `day:"2026-12-17"`은 날짜 전용, `createdAt:"2026-12-17T01:00:00Z"`는 사건 시각, `timeZone:"Asia/Seoul"`은 지역 시간대다. 이 예시는 생성된 계정·실제 업무 데이터가 아니다. API별 전체 요청/응답 JSON 예시와 필드 전수 스키마는5단계 상세 계약 산출물로 남긴다.

### 5-1 적용: 상세 DTO 작성 형식과 기존 응답 보존

각 영역은 `필드 / 전달 위치 / wire 타입 / 필수 / null / 누락 / 빈 값 / 범위·정규화 / 의미·소유 주체 / 근거` 표와 실제 JSON 예시를 작성한다. response는 `필드 / wire 타입 / null 의미 / 데이터 출처·계산 / 공개 가능 범위`를 적는다. request·response의 전체 스키마는 해당 API 소유 단위에서 완성하며 공통 DTO 하나에 모든 업무 필드를 넣지 않는다.

- query 숫자/boolean은 허용 문자열을 명시 변환하고 배열/중복 key의 허용 여부도 적는다. `"false"`를 truthy로 해석하지 않는다. 문자열의 trim·대소문자 통일은 필드별로 하며 비밀번호·사용자 본문을 일괄 변경하지 않는다.
- PATCH의 `undefined`는 wire의 누락이며 JSON 값이 아니다. Zod/DTO/adapter가 nullable optional의 의미를 같은 방식으로 보존해야 한다. ID·대상 revision·보호 필드의 빈 문자열은 입력 오류다.
- 신규 항목의 clientItemKey, 기존 자식 ID, 삭제할 자식 집합을 구분하고 부모/공간·중복을 검증한다. 정렬 배열이 전체 집합인지 일부 이동인지도 개별 명령에 적는다.
- request의 희망 상태와 서버 확정 상태를 구분한다. 사용자가 선택하는 작업 상태·업무 날짜는 입력이고, 발송 성공·결제 승인·행위자·계산 합계는 서버 검증 결과다.
- 성공 body를 공통 `{data: ...}`로 일괄 감싸지 않는다. 기존 AUTH refresh/logout의 POST 기본201·응답 형태와 profile의 nullable 필드는 기존 소비자 호환을 보존한다. 삭제204는 본문/JSON 파싱 없음. ASSET 같은 비JSON 응답은 Content-Type·내용/다운로드 방식·실패 형식을 해당 계약에서 명시한다. LEDGER-10은 JSON 안의 CSV 문자열이다.
- `PUT`은 명시한 범위를 모두 전송한다. 5-1 S5-1-R02의 TASK-04 전체 draft는 현 목의 전달 근거다. [5-10 상세](TASK_API.md#api-task-04)에서 live는 저장 계기와 확정 의도를 맞춰 부모 판본과 한 필드의 PATCH로 정정한다. 05는 완료 목표 PUT, 07은 하위 판본과 변경 subset PATCH다. SETTINGS-07의 포털 한 필드 PATCH도 개별 계약을 따른다.

### C03 소비자별 정수와 무본문 · 6단계 3차

| wire 위치 | 생성과 검산 | 화면에서 거절할 혼합 |
| --- | --- | --- |
| TIME-01·02, INVOICE-01·02·05·06 | 시간 한 행 seconds와 허용한 rateMinor·amountMinor는 안전 정수이고 미가격은 해당 행의 null 규칙을 따른다. TIME의 Sum, 청구의 Balance 세 금액과 시간 사본의 묶음 seconds는 십진 문자열이다. 청구서 한 장·입금·준비 항목의 금액은 정수다 | JSON 키 이름으로 변환기를 선택하지 않는다. 제한 행에서 빠진 금액을 0원으로 복원하거나 합계 문자열을 숫자에 더하지 않는다 |
| NAV-03과 LEDGER | NAV 기간 합산 seconds·금액은 문자열, count·unpricedCount는 정수다. 장부의 단건과 합계 금액, 목록의 total·pages, 내보내기 rowCount·byteLength·position은 문자열이다. 손익은 음수 가능. 비용 pageSize·판본·08 count·반입 rowCount는 정수다 | DB numeric 합계는 정수성 검사 후 소수부·지수 없는 십진 표기로, BigInt는 JSON 직렬화 전에 변환한다. 내보내기의 `"0"`과 반입의 양수 한도, nextPosition의 null을 구분한다. 합계가 9007199254740993이면 같은 문자열로 유지한다 |
| 삭제 및 상태 명령 | 위 여섯 DELETE는 전부 204. 결과 전용 GET의 200 안에 당시 204 또는 삭제 식별 근거가 있는 경우와 구별한다. TASK-11의 정리와 TASK-15의 항목 삭제는 POST다 | 204는 JSON을 읽지 않고 완료한다. 빈 200·202·잘린 JSON을 같은 성공으로 처리하지 않는다. 조회 실패 후 삭제를 새 키로 반복하지 않는다 |

<a id="lists"></a>
## C04. 목록·집계·선택지

영역별 API의 query 목록이 허용 필터다. 현재 FE에 없는 고급 필터/저장 View 기능을 만들지 않는다. 목록 후보는 `page?:int≥1`, `pageSize?:positive int`, `sort?:allowed key`, `direction?:asc/desc`와 `items:Summary[]/total:int/page/pageSize`이며 실제 기본값·상한·tie-breaker·collation은 5단계에서 현재 정렬 코드를 비교해 확정한다. 최종 정렬은 서버에서, 동률 ID tie-breaker는 안정화 후보다. FE 보드가 전체 열을 필요로 할 때 일반 첫 페이지를 전체처럼 표시하지 않고 전체 집합 조회 또는 명시적으로 추가 페이지를 읽는다.

- 조건 변경은 페이지/선택 범위를 현재 FE대로 재설정한다. 응답은 적용 조건을 되돌려 잘못된 검색의 지연 응답을 구분할 수 있게 한다.
- 보고/장부/시간 합계는 같은 권한·기간·통화의 **전체 조건 집합**에서 계산한다. 현재 페이지 합계를 전체로 쓰지 않는다.
- 선택지(고객/프로젝트/팀원/서비스/수신자/캘린더)는 각 도메인 조회 API의 제한된 projection을 재사용한다. 새 독립 테이블/권한 우회 공용 autocomplete를 만들지 않는다.
- 정적 카탈로그 검색은 브라우저에서 수행하고 서버 pagination 계약을 억지로 부여하지 않는다.

### 5-1 적용: 부분 조회를 전체로 오인하지 않는 조건

신규 page 기반 계약은 page가 1부터 시작하고 비양수/비정수는 오류다. pageSize 기본값/상한·허용 sort·동률 순서·문자 비교는 각 API의 현재 FE 소비 범위를 읽은 뒤 필수 확정한다. 현행 전체 보드·선택지를 첫 페이지로 축소하는 공통 기본값은 이번에 만들지 않는다. 기존 cursor API는 page 규칙으로 자동 변경하지 않는다. DOCUMENT-10 list·project는 허용 요약 전체를 받고 검색·필터는 화면에서 수행한다.

권한/필터 집합 F, 페이지 집합 P를 구분해 total·전체 합계는 F에서 계산한다. 시간의 historicalSummary처럼 필터 이전의 접근 가능한 프로젝트 집합이 원본이면 응답에서 별도 지표로 명시한다. 목록/total/합계의 같은 시점이 필요한 경우 같은 query/read snapshot 또는 명시적인 시점 식별을 설계한다. 저장 성공 후 통계가 늦게 갱신될 수 있으면 성공을 되돌리지 않고 조회 상태를 구분한다. 상세 삭제로 빈 페이지가 되면 생성/정렬을 자동 수행하지 않고 허용 페이지 재조회로 복구한다.

<a id="errors"></a>
## C05. 오류와 FE 복구

아래 code는 **신규 업무 후보**다. 현재 BE [HttpExceptionFilter](../../../../BE/src/shared/presentation/filters/http-exception.filter.ts)는 DomainError/Nest HttpException/일반 예외의 body가 동일하지 않다. DeletedResourceError는 읽기410·변경409, DomainError는 code별 mapping과 제한 detail, 일반 오류는500이다. 기존 envelope 전체 교체를 승인하거나 이미 표준화됐다고 표시하지 않는다. FE adapter가 현재/신규 shape를 기능 오류로 정규화하며 5단계 호환안과 [7-B04의 판독 범위](#b04-result)를 적용한다.

| 상황 | status / code 후보 | FE 처리 | 로그 |
| --- | --- | --- | --- |
| 구조/필드/관계 입력 오류 | 400 / VALIDATION_FAILED, INVALID_RELATION | 해당 필드 오류, 원입력 보존, 자동 재시도 없음 | debug/warn, 필드명만 |
| 미인증/만료 | 401 / AUTH_REQUIRED, SESSION_EXPIRED | 해당 자격·시도만 확인한다. 정상 회전은 세대를 유지하고 재로그인은 새 세대다. 비밀 초안은 소유 정책을 적용한다 | warn, 자격 원문 제외 |
| 권한 없음 | 403 / FORBIDDEN | 쓰기 차단/허용 목록 복귀; 현재 context 캐시 정리 | warn, 내부 ID만 |
| 없음/접근 은닉/삭제 | 404 / NOT_FOUND; 기존410 별도 | 다른 항목으로 대체하지 않음, 목록 재조회 | info/debug |
| 상태/수정 충돌 | 409 / REVISION_CONFLICT, STATE_CONFLICT | 저장본 재조회·초안 별도 유지; 무음 덮어쓰기/자동 재명령 금지 | warn |
| 같은 키 다른 내용/진행 중 | 409 / IDEMPOTENCY_MISMATCH, OPERATION_PENDING | 원의도 확인, 진행 결과 조회 또는 동일 키 재시도; 새 생성 금지 | warn/info |
| 업로드 크기/형식 | 413 / FILE_TOO_LARGE; 415 / FILE_TYPE_UNSUPPORTED | 기존 파일 유지·새 선택 안내 | warn, 파일 원문/이름 제외 |
| 검색·자격 전송 한도 | FORM-01·09와 NAV-02·03에서 애플리케이션이 총 헤더 한도 초과를 식별하면 431 / HEADER_TOO_LARGE, retryable=false. 문법·개별 필드 검증은 400 | 입구에서 URL·헤더를 거절한 414·431은 JSON·추적 ID가 없을 수 있다. 브라우저가 상태를 읽지 못하면 전송 오류로 둔다. 필터·자격·비교값을 빼서 재호출하지 않는다. 변경 요청은 이 응답만으로 미실행을 보증하지 않는다 | warn, 구간·길이 구분만 기록 |
| 제한/공급자 문제 | 429 / RATE_LIMITED; 502·503 / EXTERNAL_UNAVAILABLE | 재시도 가능 여부/대기 안내, 이미 접수된 ID 조회 | warn/error, 공급자 원문 제거 |
| 결과 불명·조회/저장 실패 | 503 / RESULT_UNKNOWN, READ_FAILED, WRITE_FAILED; 500 / INTERNAL_ERROR | 저장 확정 여부를 구분. 조회 실패는 빈 목록·저장 실패로 바꾸지 않음 | error, 안전한 원인 분류 |

영역별 오류 칸은 추가 업무 조건을 지정하고 이 표를 함께 상속한다. 해당 경계에 실제로 적용되는 오류만 사용한다. P 공개 API에 App 로그인401을 강제하거나 R 조회에 수정 revision409를 일괄 추가하지 않는다. S의401은 해당 제한 자격 검증 실패다. HTTP 취소/창 닫기는 서버 rollback 보장이 아니다. `AbortSignal`은 adapter/fetch까지 전달하고 결과 적용은 사용자+공간+대상+요청 세대를 재검사한다. 저장 성공 응답 후 재조회만 실패하면 저장 ID/revision을 보존하고 GET만 재시도한다. 응답 소실 시 소유 명세가 허용한 원 결과 확인부터 한다. 키가 있어도 재제출은 실행일 수 있다. 다른 값은 이전 실행 종료·대체 조건을 확인한 뒤 별도 의도로 다룬다.

### 5-1 적용: wire 오류와 FE 오류 모델의 호환

현재 오류는 DomainError의 `{statusCode,error,message,...허용 detail}`, Nest 오류의 `{statusCode,error:string 또는 객체}`, 일반500의 `{statusCode,error:"InternalServerError"}`로 나뉜다. 새 endpoint의 기본 제안은 기존 domain 형식의 `statusCode:int, error:string, message?:안전문구, field?:허용필드명, retryable?:boolean`이며 requestId는 기존 응답 헤더를 사용한다. code/message/status가 모든 현재 응답에 있다는 가정은 금지한다. 신규 code→HTTP 매핑을 명시하고 기존 filter의 default500으로 떨어지지 않는지 구현 시 검증한다. 현재 `ViewConfigurationInvalid` 등의422를 신규400 기준으로 소급 변경하지 않는다.

FE adapter는 endpoint별 허용된 구형/신형 shape를 `kind / safeCode / field? / retryable / requestId? / commitState`의 기능 오류로 정규화하는 설계다. commitState는 `미확정 / 확정 / 불명`을 구분하며 네트워크 종료·5xx만으로 rollback을 추정하지 않는다. HTTP 성공 후 응답 파싱 실패도 이미 확정됐을 수 있으므로 같은 의도 결과를 복구한다. 사용자 문구는 code에 대응한 locale 문구로 만들고 provider/SQL/stack·서버 원문 message를 그대로 렌더링하지 않는다. Admin의 현재 client는 status 기반 일반 Error를 던지므로 이 정규화가 이미 구현됐다고 표시하지 않는다.

<a id="atomicity"></a>
## C06. 확정 단위·transaction·중복 요청

| 표기 | 의미와 기본 적용 |
| --- | --- |
| R | 단일 읽기는 기본 한 SQL이다. R은 업무 변경·outbox가 없다는 뜻이며 읽기 T도 실패 시 폐기한다. [AUTH-07·08·13](AUTH_API.md#initial-read)과 [TEAM-01·03, NAV-01](../DB-SCHEMA/WORKSPACE_TEAM.md#work-read)은 단일 판정 또는 다중 관찰 후 독립 최신 판정, [NAV-02·03](../DB-SCHEMA/READ_MODELS.md)은 RR READ ONLY 관찰을 끝낸 뒤 별도 RC의 한 문장으로 최종 재인가한다. 같은 RR 재독이나 여러 RC 시점의 승인 조합은 대체 수단이 아니다. [ASSET-02](../DB-SCHEMA/ASSET.md#atomic)와 [SETTINGS-01·05·06](../DB-SCHEMA/COMPANY.md)·[08·10](../DB-SCHEMA/USER_SETTINGS.md)의 최종 확인(05 공개도 slug 점유·부재는 해당 키 아래 최종 확인), [TIME-01](../DB-SCHEMA/TIME.md)·[SERVICE-01·02](../DB-SCHEMA/SERVICE.md)의 최종/결과·복사 확인과 [CLIENT-01·02](../DB-SCHEMA/CLIENT.md#transactions) 및 [PROJECT-01·02](../DB-SCHEMA/PROJECT.md#atomic), [TASK-01·02·09·12](../DB-SCHEMA/TASK.md#task-atomic) 및 INVOICE-01·02·05의 최종 확인, INVOICE-07 및 FORM-01·07·09·11, [INVOICE-13](INVOICE_API.md#api-invoice-13)·[SCHEDULING-01](SCHEDULING_API.md#api-scheduling-01)·[04·07](SCHEDULING_API.md#event-wire)은 업무 변경 없이 최신 인가를 회수와 직렬화하는 짧은 잠금 transaction을 별도로 사용. DOCUMENT-01·07·10의 일반 조회도 읽기 snapshot 종료 후 잠금 가능한 별도 RC에서 재검사한다. result는 개별 키를 보호하는 짧은 RC다. LEDGER-01 일반 조회와 SUBSCRIPTION-01 current는 RR READ ONLY 관찰 종료 후 별도 잠금형 RC와 대기 후 새 SQL로 최종 재인가한다. 두 01 result는 RC에서 해당 키를 공유 보호한다. [CSV 결과와 LEDGER-10·12](LEDGER_API.md#csv-result)에는 선행 RR 읽기와 키 공유 하의 최종 RC 재인가를 함께 적용한다. 행 잠금이 필요한 RC는 READ WRITE로 열되 업무 DML은 금지한다. NAV-02·03의 최종 RC는 행 잠금 없는 READ ONLY 한 문장이다 |
| T | 원자 변경 필요: 해당 API에 적힌 논리 객체+필수 업무 이력+중복 완료 결과를 함께 확정. 실패 시 해당 확정 transaction의 변경 전부 rollback. 앞선 독립 저장 및 계약상 먼저 캡처한 안전한 접수 snapshot은 보존 |
| U | 단일 원자 조건부 갱신: 값+revision을 한 번에 변경. 별도 application transaction 불필요 후보. 이력/의도 기록을 별도 저장하면 T로 함께 묶는 구현 조건 |
| E | 외부 협력: 로컬 의도 저장(T)→transaction 밖 공급자 호출→로컬 결과 확정(T). 외부 성공은 DB rollback으로 취소되지 않음. 결과 불명 기록/대사 필요 |
| H | 정책/공급자에 따라 확정 보류. 로컬 경계는 명시하되 실제 부작용/보존 규칙을 아직 확정하지 않음 |

T/U의 일반 도메인 명령에는 외부 호출·outbox 불필요(동일 DB의 확정/직접 재조회로 충분). 후속 메일/결제 실행 의도가 있는 E에서는 outbox 또는 동등한 durable 후속 처리 기록 **필요 후보**다. provider 호출·DB transaction을 길게 묶지 않고 provider event ID/operation ID로 중복 callback도 제한한다. 실제 provider API와 worker·retry 간격·보존 기간은 5단계 이후다. 설정만 저장하는 자동화/반복/알림에는 실행 outbox를 추가하지 않는다.

일반 업무 변경 API는 기본적으로 Idempotency-Key 필요 후보: 생성·복사·입금·반입·발송·서명·게시·수락·해지는 필수 후보이며, 단순 조건부 대입/삭제는 필요성 완화 가능하지만 응답 소실 복구를 위해 결과 기록 후보를 적었다. 범위는 `인증 사용자+workspace(개인 기능은 user)+operation+대상+key`, 공개 제출은 `공개 대상+비추측 제출의도 key`다. 최초 방문의 고엔트로피 의도 식별과 제출/receipt 조회/임시 파일 문맥을 연결하고 동일 방문 재조회에 재사용한다. 이 제한 문맥은 실명·이메일 본인 인증과 구별한다. [5-5 제한 인계](ASSET_API.md#submission)에서 파일 수신·제출과 접수 확인의 권한을 나누고 발급·복원은 [5-22](FORM_API.md#api-form-12)의 U와 세대별 D, 독립 L을 따른다. 08의 소비된 D에는 결과를 재전송하지 않으며 동일 접수 원 결과는 11의 L로만 받는다. 요청 원문/비밀번호를 저장하지 않고 정규화한 안전한 fingerprint를 비교한다. 비밀번호·proof·token·code·서명 자격은 일반 fingerprint 재료/로그/cache에서 제외하며 자격 검증 절차가 별도로 담당한다. 같은 키·같은 payload는 현재 접근 권한을 재검증한 뒤 동일 확정 결과/ID/status를 반환하고 다른 payload는409; 대상 삭제 후 재시도로 재생성하지 않는다. 만료 기간·삭제 후 최소 tombstone·공개 key 보안은 5단계. 인증은 아래 예외와 AUTH 개별 계약을 적용한다. [ASSET-01](ASSET_API.md#api-asset-01)은 수신 주체별로 파일 키를 묶고 업무 목적·부모·하위 ID는 입력 차이로 검사한다. 업무 저장 의도와 구분한다. [장부](../DB-SCHEMA/LEDGER.md)는 W·M·의도 키 한 공간을 02~09·11이 공유한다. 작업과 대상은 비교 입력에 속한다. CSV의 09·11은 각각 별도 접수 T와 확정 T를 사용한다.

일반 업무 명령의 순서는 현재 인증/인가 확인→기존 의도와 안전한 fingerprint 대조→동일 확정 결과 또는 진행 상태 복구→새 실행에만 현재 revision/업무 상태 검증이다. 성공 때 이미 증가한 revision이나 삭제된 대상 때문에 같은 의도의 복구를 새 변경으로 오판하지 않는다. 삭제 tombstone도 현재 대상 접근 범위를 입증하는 최소 정보만 사용하며 회수된 소속에 과거 결과를 노출하지 않는다.

비로그인 가입/복구는 아직 사용자·공간 ID가 없으므로 검증 가능한 제한 문맥과 가입/challenge 의도로 처리한다. 로그인·교환·refresh의 비밀 응답에는 일반 업무 결과 cache를 적용하지 않는다. refresh는 FE single-flight와 서버 세션 회전을 기준으로 검토하며 token 재사용/기기 상태 검증·회전 후 응답 소실 복구 조건은 [05](AUTH_API.md#api-auth-05)에 구체화했다. 현재 BE에 기기 활성 검사나 전체 회전·응답의 원자성이 이미 있다고 단정하지 않는다. 초대 수락도 소속 확정 결과와 신규 자격/세션 재발급을 분리한다. 비밀번호·code·token은 fingerprint 원문/일반 응답 cache에 보존하지 않는다.

원본 시간→청구 초안 snapshot은 N:M이며 같은 청구서 내부 시간 ID 중복을 막는다. 별도로 발송/예약에서는 다른 청구서의 취소되지 않은 delivery snapshot이 같은 시간을 포함하면 거절한다(INVOICE-10). 초안 편입 허용을 교차 문서 발송 허용으로 확대하지 않는다. 서로 다른 문서의 동시 발송에서도 시간 ID 충돌 검증과 발송 의도 확정을 원자적으로 조정해야 하며 원본 billingStatus를 변경하는 방식으로 바꾸지 않는다. 취소된 delivery만 제한에서 제외되고 다른 유효 발송 이력은 유지된다. 고객→프로젝트→제안은 독립 선저장이다. 템플릿→작업 일괄 복사는 전체 원자 확정이며 원본과 독립이다. 브랜드·폼 내용/설정·상위 리마인더/하위 규칙·해지/의견은 개별 항목의 저장 경계를 따른다.

### 5-1 적용: 조건부 확정과 결과 복구의 순서

1. C02의 접근 분류에 해당하는 현재 자격·소유 범위를 확인하고 명령을 정규화한다. 일반 작업공간 의도는 사용자+공간+operation+대상 범위로 제한하고, A 개인 명령은 사용자 범위로 제한한다. 완료 의도의 대상이 삭제된 경우 최소 소유/접수 기록으로 인가하며, 새 쓰기의 존재/상태/revision 검사는 결과 복구 뒤에 둔다. CLIENT-03~08, PROJECT-03~07, TIME-02도 각각 모듈별 W·M 하나의 키 범위다. 고객·프로젝트는 동작·대상, 시간은 source·P를 바꿔도 같은 키로 새 실행하지 않는다. 회사 02~04·07은 SETTINGS의 소속·API·대상 범위, 본인 09·11은 User·동작별이다. 5-10·11의 TASK-03~08·10·11·13~16은 같은 공간·소속에서 키를 공유하는 예외다. operation과 대상은 입력에 결합해 다른 명령의 키 재사용도 차단한다. 03~08의 비활성 작업 결과는 404다. 11의 종료 증명과 15·16의 원 결과는 [5-11](TASK_API.md#task-5-11)의 현재 권한과 같은 원 주체·대상 대조를 거친 최소 결과에 한한다. 종료된 본문·이미지를 제공하지 않는다. [SERVICE 03~06](SERVICE_API.md#service-result)도 W·M 단일 키 공간을 사용한다. 같은 키의 명령·대상 변경을 거절하고, 원본 종료 후에는 원 생성/수정/복사 이력만 제한 확인한다. DOCUMENT-02~06·08~09도 W·M 단일 키 공간이다. [의도와 실행](../DB-SCHEMA/PROPOSAL.md#proposal-command)을 분리하고 05의 APPLIED는 전달 의도 접수다. DOCUMENT-09의 입력 교체는 두 의도를 정렬 잠근 T1에서 이전 BOUND 종료와 신규 결합을 함께 확정한다. 원 키에 바뀐 본문을 붙이는 예외는 없다. [계약 11~13](../DB-SCHEMA/CONTRACT.md#contract-command)은 제안과 독립된 W·M 키 공간이다. 11·13만 기한 내 명시 수정 때 이전 BOUND를 닫고 새 결합을 함께 저장한다. 청구 03·04·10~12는 W·M에서 동작을 가로질러 공유한다. 06은 문서까지 묶은 별도 준비 키다. FORM-02~06과 10은 같은 W·M 명령 공간이며 12 start·advance, 08의 U/G 보호와 별개다. SCHEDULING-05·06은 예약 유형 전용 W·M 공간에서 먼저 키를 비교하고 생성·수정의 제출 세대 교체는 draftId도 보호한다. [청구 설정 08·09](INVOICE_API.md#settings-lifetime)는 설정 전용 W·M 키 공간에서 접수 T1 이후 서로 다른 종류·입력도 충돌로 처리한다. 07 result는 비실행 조회다. [수납 14~16](INVOICE_API.md#payment-wire)은 별도 W·M 키 공간이다. 동작·대상·기대 판본·목표값을 묶고 13 result는 최초 내부 적용만 복구한다. [SCHEDULING-02·03·08](../DB-SCHEMA/SCHEDULING.md#calendar-command)도 별도의 W·M 단일 키 공간으로 action·대상·기대값을 고정한다. 01 result는 현재 권한으로 최초 결과만 확인하며 08의 같은 값은 연결 변경 없이 명령 순번만 진행한다. [LEDGER-02~09·11](../DB-SCHEMA/LEDGER.md)의 아홉 동작도 W·M 한 키 공간이다. 09·11과 앞선 동작 사이에도 같은 키로 동작을 바꾸면 충돌한다. 01·10·12의 조회는 새 명령을 만들지 않는다. [05~08](../DB-SCHEMA/EXPENSE.md#expense-command)은 파일 동작과 판을 포함한 전체 입력 또는 정렬한 대상·판 집합과 최종값을 고정한다. 02 기대판·값, 03 정규 입력, 04 수동 대상은 각각 최초 결합 이후 같은 내용으로만 재개한다. 업무 효과와 최초 성공은 T2에서 한 번에 확정한다. 01 result는 미관찰·실행 가능성과 과거 성공을 구별한다. SUBSCRIPTION-02~08은 제품 전용 W·M 단일 키 공간에서 작업·대상·비밀 제외 입력을 고정한다. 01 result로만 키 조회, 03 허가 뒤 외부 실행 재발행 금지, 08만 BOUND 재개가 있다.
2. 동일 key의 완료 결과가 있으면 현재 접근을 다시 확인하고 같은 입력 여부를 대조한 뒤 원 결과의 ID/status/revision을 돌려준다. **이미 성공한 요청의 옛 expectedRevision을 먼저 비교해 충돌로 바꾸지 않는다.** 응답은 당시 결과이며 최신 상태는 별도 GET으로 확인한다. 5-11 TASK-16은 사본 일부라도 비활성이면 ID 재생이 제한된다. TASK-12 result로 원 확정 사실만 확인하는 예외를 따른다. SERVICE-03·04·06도 현재 원본 종료 뒤에는 409로 쓰기 재생을 제한하고 01 result의 limited로 확정만 확인한다. 동일 DELETE의 204는 그대로 재생한다.
3. 같은 key/다른 입력은409, 같은 의도의 미확정 처리 중은409 OPERATION_PENDING 후보다. 키 미관측은 실행 종료 증거가 아니다. 현재 자격·원장 건전성·기한과 신규 또는 재개 전제가 모두 성립해야 확정 경로로 진입한다. key 선점·업무 변경·완료 기록의 원자성을 명세하고 프로세스 메모리만으로 중복을 막지 않는다.
4. 새 실행에서는 해당 명령의 소유 범위·대상·허용 상태를 검증한다. 기존 값 수정은 계약에 명시한 expectedRevision의 저장 단위에서 조건부 갱신 또는 관련 행 잠금으로 경합을 처리한다. 생성·추가 명령에 존재하지 않는 대상 revision이나 명세에 없는 부모 revision을 일괄 요구하지 않는다. 일괄 변경도 해당 계약이 요구한 대상별 revision·접근을 모두 검사하고 전체 성공 또는 전체 rollback한다. 기존 선저장·독립 설정은 rollback에 포함하지 않는다.
5. 업무 본문·필수 활동 이력·revision·안전한 중복 결과를 같은 transaction으로 확정한다. 내부 DB 충돌 재시도는 외부 부작용 없이 같은 고정 명령에 한정한다. 횟수·대기·잠금 순서·격리 수준은 영역별 변경 집합에 맞춰 정한다.
6. 응답 소실은 같은 의도로 복구한다. 이후 삭제된 자원의 옛 생성 결과는 재생성하지 않고 최소 접수 결과 또는 계약된404/410으로 안내한다. 보존 만료 뒤 같은 key를 자동 새 생성으로 간주하지 않도록 각 영역이 재시도 가능 기간과 결과 보존/만료 응답을 함께 확정한다.

가입·로그인·refresh·challenge·초대 수락의 비밀 응답은 위 일반 결과 cache에서 제외한다. proof 검증·회전·소모 상태가 우선이며 자격 응답의 안전한 복구는5-2~5-4가 담당한다. 외부 처리 E의 `로컬 접수/진행/결과 불명/완료/실패`는 업무 상태와 분리하고 provider idempotency·event 중복·대사 근거를 보존한다. 메일/결제 결과가 불명일 때 새 외부 실행을 무조건 반복하지 않는다. outbox의 물리 테이블·worker·보존 기간은 해당 외부 계약의 소유 단위에서 정한다. [5-3](AUTH_API.md#challenge-errors)의 명령 키는 실행 중복 식별용이다. 같은 비밀 응답을 재현하거나 결과를 키만으로 열람할 수 없다. [삭제 요청](SETTINGS_API.md#api-settings-12)도 본인 재확인이 필요하다. 5-3에서 조회권과 변경권은 따로 검증한다. 상태 GET은 특정 POST 미접수의 증거나 비밀 재발급 수단이 아니다. 10의 공개 접수와 SETTINGS-12의 본인 재확인 읽기는 해당 계약의 응답·중복 규칙이 우선한다.

revision 예외는 현재 계약을 보존한다. API-DOCUMENT-09의 독립 규칙 추가, API-TASK-15의 create, API-FORM-06의 공유에 새로운 expectedRevision 입력을 공통 규칙으로 추가하지 않는다. 필요한 부모 존재·현재 게시본·참조 검증과 원자적인 서버 버전 갱신은 유지한다. API-SETTINGS-09/11, API-SCHEDULING-08의 동일 값 저장과 API-FORM-05의 동일 구성 재게시처럼 no-op을 허용한 명령은 버전/업무 이력을 무조건 증가시키지 않는다. 반대로 모든 저장을 no-op으로 정규화하지도 않는다. 버전 증가 시점·대상은 각 소유 단위에서 현재 코드와 대조한다.

의도 기록의 진행 중 상태를 노출하는 설계라면 작업 중단·DB rollback·외부 결과 불명으로 고착될 때의 복구 주체와 종료 조건을 함께 적는다. 영구 OPERATION_PENDING으로 남기거나 타임아웃만으로 새 외부 실행을 허용하지 않는다. 최초 입력 고정과 성공 결과의 공동 확정은 별개다. 첫 실행 실패 뒤에도 처음 캡처한 청구 기본값 등을 유지하는 현행 의도는 안전한 접수 snapshot을 보존하고, 미확정 업무 변경만 rollback한다. 저장 시점·보존·진행 회수의 상세는 의도 소유 단위의 책임이다.

<a id="frontend"></a>
## C07. FE 연결과 취소

- User Web은 feature 내부 data-source를 HTTP adapter로 교체할 수 있도록 하고 mock/live는 조립 지점에서 명시 선택한다. 실패 시 mock 성공 fallback 금지. Admin은 User feature/Query 라이브러리를 자동 공유하지 않는다.
- route/search params는 대상/필터, 폼 hook은 dirty/오류, Query는 서버 조회/갱신, provider는 session/workspace/locale, 로컬 timer는 실행 문맥을 소유한다.
- query key는 사용자/공간/모드/대상/조건을 포함하되 토큰·이메일·본문은 넣지 않는다. 조건은 같은 방문에서 실제 조건과 일대일 대응하는 메모리 핸들로 구분한다. 원문 검색어·자격·의도 키를 key·로그·영속 캐시에 남기지 않는다. URL이 같아도 헤더의 검색·선택·판본·제한 자격·연속 조회 문맥이 다르면 요청과 결과를 공유하지 않는다.
- mutation 시작 시 대상/입력/revision/의도를 고정한다. 로그아웃/접근 회수 시 진행 조회 취소·관련 캐시 제거·지연 결과 무시. Q-028 Admin 구현은 아직 이 보호가 없으므로 완료로 표시하지 않는다.
- 신규 생성 명시 저장, 기존 작업 blur/선택 저장, 템플릿 전체 저장, 선저장/독립 설정 등을 API별로 보존한다. 언어 변경으로 초안/타이머/댓글을 재생성하거나 재전송하지 않는다.
- 변경 송신과 확정 인지 각각에서 [해당 상세·목록·연결 요약](#stage6-cross-api)을 무효화한다. 저장 중 닫기/Abort와 서버 확정 취소를 혼동하지 않고 결과를 재확인한다. 조회 실패 때의 이전 표시는 C07 아래 조건에 한한다. 확정 사실과 이전 원문은 수명이 다르다.

### 5-1 적용: FE 전환 수용 조건

각 API 상세에는 소비 hook/data-source, 성공 후 갱신할 상세·목록·연결 요약, 기존 값 유지 조건, dirty 처리, 오류별 재시도/복귀, 응답 적용 문맥을 적는다. 새 HTTP adapter는 명시 조립하며 mock 성공으로 자동 fallback하지 않는다. User Web의 현재 preview actor/revision은 서버 자격/revision과 별도 매핑한다. Admin은 현재 전용 client/provider를 유지하고 설치되지 않은 User Query 구조를 도입했다고 가정하지 않는다.

빠른 A→B 전환, 저장 중 로그아웃/권한 회수, 느린 실패와 새 성공의 역순 도착, 성공 후 GET 실패, 같은 key 재시도를 필수 영향 시나리오로 연결한다. 문서만 작성한 지금 Q-028의 Admin 늦은 결과 적용은 해결되지 않았다. 언어 전환은 표시 상태이며 가입/저장/발송의 새 의도나 데이터 변환을 발생시키지 않는다.

### C07 응답 채택 순서 · 6단계 3차

1. 전달 전 화면 계약(method·경로·선택한 view/action·대상·요청 조건·허용 status)을 고정한다. 서버 원시 입력에서 JSON 이스케이프 해제 후 같은 키, 단일 헤더 중복과 query에서 같은 디코딩 이름의 중복을 객체화·덮어쓰기·병합 **전** 거절한다. 허용한 배열은 원소별 규칙을 적용한다. 예컨대 `view=x&%76iew=y`는 둘, `"id"`와 `"\u0069d"`는 같은 키다. 한 번 해석한 path·query를 다시 풀지 않는다. 프록시와 parser가 이미 하나로 만들면 DTO 검사로 복구할 수 없어 해당 입력 경계를 먼저 고친다.
2. 응답을 해당 시도에 귀속하고 status→자료 형식→필수 헤더와 DTO→판별값·요청 대상·상호 관계를 검사한다. 키가 허용되지 않는 폐쇄형은 추가 키도 거절하고 원문 단계에서 중복 키·잘못된 UTF-8·수치 손실을 막는다. 단순 `response.json() as T`는 증명이 아니다. 기존 호환 응답은 그 계약의 허용 투영만 쓴다. 성공형·오류형을 혼합하거나 다른 목적의 넓은 응답에서 임의 필드를 잘라 성공시키지 않는다. ASSET-02의 성공 바이트, FORM-12의 두 자격, 무본문과 선택 추적 헤더의 차이를 유지한다.
3. 현재 방문·계정·W/M·로그인 세대·시도·요청 순서가 계속 같은 때만 publish한다. 권한이 확실한 동일 조건의 비민감 자료만 허용된 범위에서 오래된 표시와 오류를 함께 둔다. 401/403, 대상 은닉, 실제 문맥 변경, 민감 원문 재인가 불능은 관련 표시·캐시·Blob URL·복귀 상태까지 닫는다. 원 명령의 결과 확인에 필요한 허용된 최소 근거와 사용자가 아직 제출하지 않은 초안은 각각의 수명을 따른다. 같은 입력만으로 재실행하지 않는다.
4. 유효한 최초 성공 뒤 새 읽기가 실패하면 읽기만 재시도한다. HTTP 성공 자체를 검증할 수 없으면 쓰기는 불명, 읽기는 읽기 실패다. 결과 확인에서 최초 확정과 현재값을 따로 복원한다. `202`는 해당 접수만 증명한다. 자동 refresh가 기존 POST·PUT·PATCH·DELETE를 일괄 재송신하지 않는다. 같은 세대의 명시 재개도 원 요청·기한·실행권을 다시 검사한다.

<a id="values"></a>
#### C07 · 같은 결과 단어의 서로 다른 응답 위치

HTTP 상태, 업무 상태, 원 명령의 적용 여부를 별개로 검사한다. 아래는 소비자 판별 순서다. 요청한 operation·원래 대상과 해당 API의 필수/금지 열을 확인한 뒤에만 화면 내부 상태로 바꾼다. 공통 client에서 키 이름만으로 상태를 추정하거나 생략된 필드에 null을 일괄 보충하지 않는다.

| 소비 경로 | 읽는 위치와 반례 |
| --- | --- |
| TEAM-02·05, SETTINGS-12 | TEAM은 원 method의 X-Team-Mode=result, SETTINGS는 recover 동작이다. 새 GET을 만들지 않는다. 05의 204와 12의 과거 회수 결과 200을 구별한다 |
| SETTINGS-01·06과 08·10 | 회사·포털은 결과 헤더가 있는 조회의 command와 현재 원본을 구분한다. 개인의 신형 전체 응답은 current와 result다. name 전용·구형·공개 조회에는 전체 편집 필드를 요구하지 않는다 |
| CLIENT-01·02와 PROJECT·TASK·TIME·SERVICE | CLIENT의 state는 결합 상태이고 적용된 status는 원 성공 번호다. REMOVE_FIELD의 204에도 결과 조회에는 제거한 필드·판이 있다. PROJECT·TASK·SERVICE의 operation, TIME의 source를 각각 검사한다. SERVICE limited는 새 복사나 현재 편집의 근거가 아니다 |
| DOCUMENT·FORM | 내부 결과 조회는 해당 view와 state로 읽는다. 대체된 이전 키의 superseded 표시는 그 의도가 성공했다는 의미가 아니다. FORM-09의 deleted, 11의 receipt와 01의 applied는 서로 바꿀 수 없다 |
| INVOICE-01·02·06·07·13 | 01·02는 생성/편집과 전달/취소/입금을 분리한다. 06 recover는 준비본, 07은 kind와 설정 판이 본문에 직접 나온다. 13의 httpStatus와 시도 상태가 현재 연결 승인·실제 입금을 증명하지 않는다 |
| SCHEDULING-01·04 | status가 unobserved/bound/applied/closed이고 httpStatus는 원 적용 응답의 번호다. 연결 취소의 최초 202·STOPPING은 유지하면서 currentState만 STOPPING→CANCELLED가 될 수 있다. 유형 결과나 일반 완료에 이 필드를 붙이지 않는다 |
| LEDGER-01·SUBSCRIPTION-01 | 장부 미관찰은 state만, 구독 미관찰은 operation·executeUntil·httpStatus·result·closure의 명시 null과 canResume=false도 필요하다. 구독 pending은 원 승인 확인 중이다. 원 204를 공통 빈 성공 객체로 만들지 않는다 |
| NAV-02·03 | 검색의 필수 원본 장애는 전체 오류다. activity의 여섯 원본과 timeline의 네 원본은 sources의 ok/unavailable/failed를 각각 검사하고 failed만 sectionErrors와 대응한다. 전부 불허는 403, 허용 원본 전부 실패·필수 부모 실패는 503이다. 제목·건수·메일의 재인가 실패를 0으로 대체하지 않는다 |

## C08. 금액·시간·파일

현재 검증 정본은 [기능명세](../../FUNCTIONAL_SPEC.md)와 [관계 값 규칙](../../DATA_RELATIONSHIPS.md#values). 각 API에서 해당 요구의 입력 한도를 적용한다. 통화 집합은 회사/서비스/청구/공개 생성기별로 다르며 통화 변경은 과거 금액 환전이 아니다.

- 사용자 입력 십진 문자열과 서버 minor 정수·통화를 함께 취급. 할인 후 세금, half-up. 청구 일반 수량4자리·단가2자리, 시간 항목은 표시 수량3자리와 **원본 amountMinor 합계**를 분리한다. 시간 금액은 원시 초×요율의 반올림이며 표시된 시간×요율 재계산 금지.
- 날짜는 `YYYY-MM-DD`의 유효 달력 날짜(기능별 연도 범위), 사건 시각은 UTC ISO instant, 가용 시간은 IANA zone+요일 wall-time. SQL 타입은 여기서 확정하지 않는다. timezone 변경으로 date-only가 하루 이동하면 안 된다.
- 제안 상대 만료·청구 예약·미래 입금 검사의 현재 UTC 날짜 기준 유지. 샘플2024년 날짜를 서버 now로 고정하지 않는다. 타이머 실행시간은 브라우저 단조 시계 구간 합산이며 저장 전 기기 상태다. API-TIME-02는 제출된 초의 범위·관계·금액 계산을 서버에서 검증하며 실제 경과 시간의 독립 입증이나 서버 타이머 추적을 약속하지 않는다.
- 파일 선택/미리보기는 브라우저, 서버 판독·인가와 실제 전달은 [5-5의 용도·접근별 계약](ASSET_API.md#purposes)을 따른다. 크기·형식·개수·이름 제한과 브라우저 전용 예외를 구분한다.
- 임시 업로드는 업무 저장이 아니다. 업무 확정 시 파일 참조를 연결하고 취소·미사용 파일 정리는 별도로 처리한다. 원본 편집으로 기존 snapshot의 파일을 지우지 않는다. 공개 회사·예약·게시 폼에서 허용된 참조만 공개하며 응답자 첨부와 전체 파일 목록은 공개하지 않는다. 실제 저장 공급자/정리 기간/G06·Office 수신 검증은 후속이다.

5-1의 물리 타입·wire 변환 기준은 [DB03](../DB-SCHEMA/COMMON.md#values)에 둔다. 파일은 임시 소유 문맥·검증 결과·업무 attachment 참조·실제 바이트를 구분한다. 업로드 ID를 아는 것만으로 다른 업무에 연결하지 못하게 하고, 확정 전 미사용 파일과 참조 중인 snapshot 파일을 같은 cleanup 조건으로 지우지 않는다. [실제 바이트 재인가](ASSET_API.md#api-asset-02)와 [연결·만료·정리](../DB-SCHEMA/ASSET.md#atomic)는 5-5가 소유하며 업무가 [인계표](ASSET_API.md#consumers)의 범위·판본·제출 자격을 재확인한다. 이는 현재 서버 파일 기능이 아니다.

<a id="observability"></a>
## C09. 관측과 보안

각 API의 event key 후보는 `onehand.<영역>.<동작>.succeeded|failed|replayed`; 로그는 requestId, 비밀이 아닌 내부 operation/대상 ID, 결과 분류, duration, retryable 여부만 선별한다. 현행 request-id middleware는 trim 후 1~128자면 그대로 이어 받는다. 전환안은 UUID 생성과 응답 헤더를 재사용하고 아래 신뢰 검사를 앞세운다. 애플리케이션 logger port를 사용한다.

비밀번호·access/refresh token·challenge/code·카드 PAN/CVC·메일/이름/주소/본문/파일명·외부 오류 원문/stack은 일반 응답·오류·로그에 넣지 않는다. [인증 성공 전용 필드](AUTH_API.md#session-response)에서만 App access를 전달하고 refresh 원문은 HttpOnly 쿠키로만 보낸다. 제한 자격은 해당 인증 전용 문맥으로 격리한다. API 응답의 본인 프로필/업무 수신자 등 **기능에 필요한 인가된 데이터**와 진단 로그를 구분한다. 공개 제출/복구의 일반 응답은 계정 존재/타인의 답변을 드러내지 않는다. 서버가 requestId와 안전한 error code로 진단하고 무관한 전체 payload를 기록하지 않는다.

5-1 로그 필드 기준: eventKey·requestId·소유 module·안전한 내부 user/workspace/target/operation ID·결과 code·duration·retryable·commitState를 필요한 경우만 allow-list로 남긴다. 제출 key/proof·payload fingerprint 원문·검색어는 제외한다. 수신 requestId는 현재 길이 검사만 하는 추적값이며 신원·인가 근거가 아니다. 비신뢰 문자열을 로그 텍스트에 연결하지 않고 구조화/정규화한다. 로그 보존 기간·수집 공급자·운영 열람 권한은 후속 운영 조건이며 이번에 서비스나 환경을 변경하지 않는다. **전환 공통 계약**. 신뢰 경계가 외부 값을 벗겨 낸 뒤 직접 생성해 보낸 요청별 UUID 한 개만 이어 받는다. 형식이 맞아도 브라우저·공급자가 선택한 값은 이어 받지 않는다. 신뢰 증명 없음·누락·부적합·민감 헤더와 동일하면 새 UUID를 발급한다. 단일 헤더 중복은 원 목록에서 검출해 새 추적값으로 오류를 처리하고 개별 계약의 거절을 유지한다. 최초 프록시 로그·APM·오류 필터 이전부터 원 헤더를 제외한다. 응답에는 검증·발급한 값만 노출한다. 업무 키와 달리 재시도는 새 요청이다. 관측에 실패해도 명령은 반복하지 않는다.

서버가 X-Request-Id를 반환하는 것과 다른 origin의 FE가 그 응답 헤더를 읽는 것은 별도다. 현재 [main.ts](../../../../BE/src/main.ts)는 허용 origin/credentials를 지정하지만 exposedHeaders를 명시하지 않는다. [5-2 전송 계약](AUTH_API.md#transport)에 따라 후속 구현에서 request ID 등 필요한 안전한 헤더의 노출·preflight·허용 origin을 함께 검증하고 각 소비 단위가 재사용한다. 지금 FE에서 응답 헤더를 읽을 수 있다고 검증한 것은 아니며, 응답의 추적 ID를 읽지 못해도 업무 성공을 실패로 바꾸지 않는다. 인증/쿠키 보안 조건은 이 노출 요구와 분리한다.

<a id="comments"></a>
## C10. 후속 구현의 한글 주석·DB 설명 완료 기준

현재는 적용 기준만 작성하며 코드/Prisma/SQL은 수정하지 않는다.

- class/interface: 선언/데코레이터 위 `// 역할 : ...`.
- API controller method: route decorator 위 `// API : ...`.
- 내부 method/function/helper: `// 기능 : ...`.
- 주요 검증→권한→조회→transaction→저장→외부 처리/재시도에 `// 1. ...`, `// 2. ...` 등 의미 있는 흐름 주석.
- 한국어로 책임·의도·처리 순서를 설명하며 함수명/한 줄 코드를 번역한 주석으로 대체하지 않는다.
- 추가/변경 테이블 업무 목적, 컬럼 의미/단위/null/기본값/참조, 상태/enum 값별 의미, 관계·제약·삭제/보존 의도를 상세 설계에 적는다. Prisma 한글 `/// 기능 :` 주석과 설계 의미를 맞추고 실제 migration의 `COMMENT ON TABLE/COLUMN`으로 DB 설명을 반영해야 한다.
- 필요한 제약/인덱스의 업무 근거도 남긴다. 실제 DB comment 적용 검증은 후속이며 로컬 SQL에 주석이 있다는 사실로 운영 DB 적용을 주장하지 않는다.

<a id="deferred"></a>
## C11. 5단계로 넘길 항목

DTO 전체 필드와 enum·null 행렬, response/error envelope 호환, 인증/쿠키·공개 제출 보안, 세부 pagination 기본값/상한, 역할별 권한표, ID 변환, 동시성 잠금/격리, 의도 보존 기간, provider signature/callback/retry, 파일 정책, 물리 DB type/index/FK/comment는 상세 설계에서 확정한다. 이는 윤곽에서 책임·주요 필드·확정 단위를 생략한다는 뜻이 아니다.

새 API를 현재 구현 또는 confirmed로 표시하지 않는다. Q-018/Q-028과 검증 잔여의 단계별 영향은 [API_OUTLINE](../../API_OUTLINE.md#open-impacts)을 따른다.

위 목록은4단계 종료 시 인계 항목이다. 이번5-1에서 공통 의미·필수 작성 칸·복구 순서·DB 타입 기준을 구체화했다. 각 API의 전체 필드/예시·한도·상태/잠금/보존·provider와 물리 업무 테이블은 [후속 단위](../../DETAILED_DESIGN_PLAN.md#units)에 당시 배정했다. 현재 상태는 단위별 기록을 따른다.

<a id="stage5-compatibility"></a>
## C12. 5-1 기존 구현 호환 표

| 실제 관찰 | 공통 설계의 대응 | 소유/잔여 |
| --- | --- | --- |
| main.ts의 ValidationPipe whitelist/forbid/transform, 공통 filter 등록 | DTO 검증·업무 권한·오류 매핑을 분리. 새 code가 자동 HTTP mapping된다고 가정하지 않음 | 전 API, C03/C05 |
| Auth의 기존 POST 201 유지. refresh는 쿠키와 Origin 검사, logout은 App bearer 세션 회수와 대상 세대 쿠키 삭제 | 일반 변경 idempotency/새200 규칙의 예외. 자격 회전과 안전 복구·전환 브라우저의 Origin/선택 조건은 [인증 전송 계약](AUTH_API.md#browser-context) 적용 | 5-2/5-3 |
| WorkspaceAccessQuery는 membership/Actor의 최소 정보 | 프로젝트 권한·초대 역할·회수를 지원하는 공개 port 보완 필요 | [5-4 상세 후보](../DB-SCHEMA/WORKSPACE_TEAM.md#access) |
| User 업무는 preview 메모리 data-source, Admin은 별도 client | DTO를 현재 UI 모델로 변환하고 mock/live/세션 문맥 분리 | 각 단위, Q-028은5-2 |
| 기존 BE profile·알림 | [5-7](SETTINGS_API.md#personal-contract)의 개인 A는 소속을 요구하지 않는다. profile의 query view와 X-Profile-View 쌍을 대조하며 구/신 응답과 구 name 전환을 분리한다. X-Personal-Result는 08 personal/10에서만 원 의도를 실행하지 않고 확인한다. 09/11은 입력 결합 T1과 적용 T2를 구분한다. C06의 당시 결과는 result에, 별도로 재인가한 현재 조회는 current에 담는다. 변경 없는 성공도 T2에서 기록한다 | 5-7 |
| 회사의 settingsRevision/brandingRevision 조건부 검사 | 브랜드만 변경한 경우와 로고도 변경한 경우의 충돌 범위 분리 | 5-6 |
| [회사·포털 결과 조회](SETTINGS_API.md#company-result) | 01·06의 X-Company-Result는 명령을 실행하지 않는 선택 조회 조건이다. GET에 Idempotency-Key·원 입력을 보내지 않는다. 같은 주체의 현재 접근과 당시 결과를 분리하며 추적·캐시 키로 쓰지 않는다 | 5-6 |
| [고객 조회·명령](CLIENT_API.md#result) | C04의 서버 페이지 후보와 달리 전체 허용 목록에서 현행 FE 검색·정렬을 수행한다. 연락처·태그·정의는 목적별로 분리한다. 현재 권한과 명령 결과는 업무 변경 없이 별도 최신 읽기로 판정한다. 일반 C06의 operation·대상은 키 범위를 나누지 않고 입력 지문에 결합해 같은 소속의 키 재사용을 거절한다. X-Client-Result는 원 키당 비실행 조회 전용이며 저장 응답은 최소 판본·ID 또는 204다 | 5-8 |
| [프로젝트 5-9](PROJECT_API.md#wire) | 전체 허용 보드와 FE 검색·정렬, 목적별 선택지. 03~07은 같은 M의 같은 키에 동작·대상을 입력으로 결합한다. GET 01/02의 X-Project-Result는 비실행 확인 전용이다. 03 확정 뒤 W 판본이 변하므로 같은 W의 NAV-01부터 다시 읽는다. 자신의 M 판본까지 낡았으면 결과 조회도 새 헤더로 한다. | [확정과 재생](PROJECT_API.md#result) |
| 할 일 5-10 | 보드는 허용 전체에서 FE 검색·조건을 적용한다. 생성 03은 01, 다른 변경은 02의 X-Task-Result로 비실행 확인한다. 명령별 T1·T2는 같은 W·M 안에서 동작·대상을 키 결합값에 넣고 GET은 같은 URL이어도 명령별로 분리하며 07도 T다. 전체 목 객체 대신 상세·시간·바이트를 각각 인가한다. 원문 검증·구 규격 대조 및 비파일 요청 오류는 [TASK 공통](TASK_API.md#task-http) 적용 | [01~08](TASK_API.md#task-http) |
| 할 일 5-11 | X-Task-Result는 10→09, 11→02 cleanup-result, 13~16→12로 한정한다. GET 간 병합 금지. 조회는 허용 전체, 원장·원 표현 검사는 5-10과 공유한다. 15에서 신규 항목의 첨부가 있을 때만 X-Asset-Draft를 쓴다. 기존 항목 추가분은 ASSET-01의 childId와 대조한다. 10·14·15 수정은 동일 값의 명시 저장도 판본이 오른다. 10의 화면 무변경 생략과 구별한다. 16의 내부 순번은 입력·재생 지문에 넣지 않는다 | [09~16](TASK_API.md#task-5-11) |
| 시간 원본과 청구 snapshot, delivery 충돌은 별도 | 원본 billed를 바꾸는 전역 일회 편입 규칙으로 통합하지 않음 | 5-12/5-17/5-19 |
| 시간 5-12 | [TIME](TIME_API.md#time-wire) 01은 목적별 최소 투영, records는 허용 전체의 기기 내 검색·보고로 C04 예외다. 승인 규모 초과 시 일부 성공으로 자르지 않는다. 02의 201은 id·source만 반환한다. 01 result에만 X-Time-Result, 같은 경로 결과 병합 금지. 410 RESULT_EXPIRED와 JSON 크기·형식 413/415는 시간 오류표 적용 | 5-12·5-17·5-19 |
| 서비스 5-13 | [01~06](SERVICE_API.md#service-common). 01은 인가된 목적별 전체와 기기 검색·정렬(C04 예외), result에만 X-Service-Result를 보내며 결과 요청을 병합하지 않는다. 02는 편집 확인과 청구 선택, 03·04·06은 ID와 당시 판본, 05는 204다. 키 충돌·원본 종료·410 결과 기한과 413/415는 영역 규칙을 따른다 | 5-13·5-14·5-17 |
| 제안 5-14 | [01~06](DOCUMENT_API.md#proposal-wire). 01의 권한별 전체 투영과 기기 검색, 프로젝트 카드 보관 포함은 C04 예외. X-Proposal-Intent·X-Proposal-Result 조회는 병합 금지. 02~06은 최초 판본·최소 ID 결과와 현재 상세 재독을 분리한다. 05의 202와 외부 처리·결과 대사는 다른 확정 단계다. 410·413·415 포함 영역 오류표 적용 | 5-14 |
| 제안 설정 5-15 | [07~09](DOCUMENT_API.md#automation-wire). 07은 같은 제안의 설정 전체 또는 원 키의 결과만 조회한다. 08만 기대 설정 판본 필수, 09는 원문 코드 포인트와 현재 예약 유형 검사 후 추가. 변경은 실행 효과 없이 독립 확정한다. 설정 GET과 01·07의 키별 결과 GET을 합치지 않는다. 09 대체 키는 body에만 두며 원 키와 함께 로그에서 제거한다. 07·04의 제안용 전체 조회는 C04 예외, EVENT_TYPE_UNAVAILABLE은 09의 409 | 5-15 |
| 계약 5-16 | [10~13](DOCUMENT_API.md#contract-transport). 설정·제안과 키를 공유하지 않는다. 결과 GET은 병합 금지, replaceIntent와 제출 키 로그 금지. 전환된 작성본의 유효한 재지정과 원 작성자의 같은 서명 전 판본·같은 이름 확인만 changed=false다. 기존 키는 당시 결과를 재생한다 | 5-16 |
| 청구 5-17 | [01~06](INVOICE_API.md#invoice-wire). 01 전체 투영과 05 후보는 C04 예외. 01과 5-19의 02 result에만 X-Invoice-Result, 03·04는 W/M 공용 키와 명시 대체, 06은 W/M/D별 준비 키로 신규 선택과 기존 발급 확인(recover)을 나눈다. 확인은 최초 발급·연장을 하지 않는다. 02는 저장본·현재 표시, 04만 전체 내용 확정. 준비 만료와 확정 결과 재생을 분리한다. 결과 헤더·교체 키·선택 증명은 로그·캐시·병합 금지 | 5-17~20 |
| 청구 설정 5-18 | [07~09](INVOICE_API.md#invoice-settings-wire). 설정별 GET·편집 가능 값 전체 PUT. W/M 공용 키의 최초 입력을 T1에 결합하고 T2에서 해당 설정·판본·결과만 함께 확정한다. 07 result에만 X-Invoice-Settings-Result, 값 조회와 결과 캐시 병합 금지. 문서 03·04와 별개로 BOUND·APPLIED·CLOSED·RETIRED를 관리하고 대체 키를 사용하지 않는다 | [D14](../DB-SCHEMA/INVOICE_SETTINGS.md#result) |
| 청구 전달·입금 5-19 | [10~12·02 result](INVOICE_API.md#invoice-actions). 03·04와 W/M 의도 공간 공유, 10 내부(즉시↔예약 포함)·12 내부에서만 같은 문서·기대 판본의 확인된 BOUND 대체 가능. 11은 path의 특정 미착수 예약만 취소한다. 02 결과와 현재 처리 상태, 202와 외부 발송을 분리한다 | [D09](../DB-SCHEMA/INVOICE.md#invoice-action-commands) |
| 온라인 수납 연결 5-20 | [13~16](INVOICE_API.md#payment-wire). W/M 공용 독립 의도 키, 13 result만 X-Payment-Result, 14~16만 Idempotency-Key. 둘 다 preflight 허용·추적 전체 마스킹. W·C 공유 읽기와 최초 W 배타/이후 C 변경 배타. 격리는 표시 실패와 관리자의 중단 전용 응답을 구분한다. 구독형 내부 검사와 13 HTTP를 분리한다 | [D09 연결](../DB-SCHEMA/PAYMENT_CONNECTION.md#commands) |
| 내부 폼 5-21 | [01~06](FORM_API.md#internal). 01 list만 X-Form-Search 선택, result만 X-Form-Result, 02~06은 Idempotency-Key. W/M 공용 키 영역에서 명령·대상까지 결합한다. 각 경로의 헤더 preflight 허용, 제출·결과·교체 키 마스킹. 05 동일 저장 판본은 무변경 확인, 06의 로컬 접수와 실제 발송은 분리한다. 01 result의 closed는 실제 마감 뒤만, 만료된 미마감 BOUND는 재개 불가 | [D10](../DB-SCHEMA/FORM.md#commands) |
| 공개 폼·응답 5-22 | [07~12](FORM_API.md#public-outline). 07은 P 읽기 전용, 12 start에서만 X-Submission-Init으로 변경/확인 자격을 함께 발급한다. X-Submission-Proof는 목적별 하나만 사용한다. 08·10·12 명령 키, 09의 X-Form-Search·X-Form-Delete-Result 및 발급 응답 헤더까지 CORS·마스킹 적용. 12 성공에만 start는 X-Submission-Write·X-Submission-Read, advance는 X-Submission-Write만 명시 노출하며 기존 Read를 유지한다. 요청 허용 헤더와 응답 노출 헤더는 분리한다. 11은 최소 접수만, 08 성공 재전송은 유효 최종 D와 동일 결합에도 409 ALREADY_ACCEPTED로 11을 안내한다. 10은 02~06과 같은 Forms 내부 키 영역에서 T1 대상 결합 후 T2 숨김·204를 확정한다. 09 deleteResult로만 원 키를 확인한다 | [D10·D16](../DB-SCHEMA/FORM.md#public-data) |
| [캘린더 5-23](SCHEDULING_API.md#calendar-wire) | 01 status는 N, manage·choices·result는 O. result만 X-Calendar-Result, 02·03·08만 Idempotency-Key, preflight 허용·전 구간 마스킹·키별 결과 병합 금지. 03의 202 원 결과와 현재 중단 상태 구분. 08 동일 선택은 K 순번만 증가. 410·413·415는 영역 오류표 적용 | D11 |
| [예약 유형 5-24](SCHEDULING_API.md#event-wire) | 04 list·proposal N, detail·result O. X-Event-Result는 본인 결과에만 사용한다. 05·06은 W/M 안에서 operation·대상 통합 키와 draftId별 교체 세대를 함께 검사한다. 05는 확인한 공간명을 결합하고 새 로고가 있을 때만 X-Asset-Draft 추가. 06은 이전 판의 구간·알림·개별 달력·로고 제거를 대조한다. 07은 P·쿠키 없음, 공개 장소는 작성자가 직접 입력한 행사 정보만 허용한다. CORS·마스킹·기한은 해당 계약을 따른다 | D11·D16 |
| 장부 5-25 | [01~04](LEDGER_API.md#api-ledger-01). N과 현재 대상 교집합(비Owner 재무 미승인 범위 차단), 개인·민감 상세와 명령은 O. 01은 수입 after 경계당 최대 100건·비용 25건과 조건 전체 합계 분리, 집계 정수 문자열. expenses만 X-Ledger-Search, result만 X-Ledger-Result, 02~04는 Idempotency-Key. preflight 허용·전체 마스킹, W/M 통합 키, 02 같은 값도 판 증가, 04 무본문 204 | 5-5·5-9·5-19·5-25~27·5-29 |
| 비용 5-26 | [05~08](LEDGER_API.md#expense-write) O와 현재 대상 전체, Idempotency-Key 필수. 05 신규 첨부만 X-Asset-Draft, 결과는 01의 X-Ledger-Result. preflight 범위와 마스킹 동일. 06·08은 동일 값도 판 증가, 08은 전부 확정 또는 전부 취소 | 5-5·5-8·5-9·5-25·5-27·5-29 |
| [비용 CSV 5-27](LEDGER_API.md#csv-contract) | 09·10 재무 승인 N 또는 O, 11·12 O. 내용·결과는 원 소속·주체와 현재 대상 전부 재인가. 09·11 Idempotency-Key, [01 result](LEDGER_API.md#csv-result)만 operation 두 값과 X-Ledger-Result. 09 검색은 JSON 본문. 11 전용 크기·안전 오류 목록은 해당 규격만 허용한다 | 5-4·5-25·5-26·5-27 |
| 제품 구독 5-28 | [01~08](SUBSCRIPTION_API.md#wire). 현재 N의 승인된 읽기와 O의 원 결과·변경 구분. 01 result만 X-Subscription-Result, 02~08은 Idempotency-Key. preflight 경로 제한과 전 구간 마스킹. 01의 일반 읽기는 필드 축소, 03의 202는 진행 관찰만 허용하며 commit 응답 유실 시 재송신 금지, 06은 로컬 예약 조건부, 07은 204 무본문 | 5-2·3·4·7·28, Q-021·027 |
| 검색·대시보드 5-29 | [NAV-02·03](NAV_API.md#nav-common) 보호 GET. 02만 X-Nav-Search 또는 X-Nav-Recent, 양쪽 목록 2페이지 이상은 첫 응답의 X-Nav-Set용 비교값을 쓴다. 최근은 마침표로 구분해 쉼표 접힘을 거절한다. 중복 헤더 검사·CORS·전 구간 비기록, 일관된 관찰 후 현재 접근 재판정. 일반 활동과 메일 원문 분리 | 5-4·6·8~12·14~19·21·22·25·26, Q-003·005·026 |
| 비용 개별/일괄 personal 전환의 관계 보존 차이 | 통일 CHECK나 공통 정규화로 연결 삭제하지 않음 | 5-26, Q-018 |
| 기존 SQL의 복합 FK·CHECK·SET NULL·DEFERRABLE | 선언/SQL/권한 확인의 역할 분리, 기존 이력 보존 | DB 공통과 각 스키마 |

현재 구현의 code/comment 품질을 일괄 통과 판정하지 않는다. 예를 들어 기존 코드에 주석 형식이 있어도 단순 처리 번역이면 신규·수정 구현에서는 책임/의도를 설명하도록 개선해야 한다.

<a id="stage5-exceptions"></a>
## C13. 5-1 예외·공동 확정 인계

공통 규칙의 예외는 API ID·이유·근거·FE 영향·저장 객체·관련 단위를 함께 기록한다. 단순 ‘공통 규칙과 다름’으로 끝내거나 같은 규칙을 영역별로 다른 의미로 복제하지 않는다. 영역별 의미가 아직 미결이면 공통 기준을 해당 업무의 확정안으로 강제하지 않는다.

필수 연결과 후행 재확인의 정본은 [작업 단위 연결표](../../DETAILED_DESIGN_PLAN.md#cross-unit-review)다. 초기 공간/소속, 파일/공개 제출, 시간/청구/발송, 브랜드/문서, 입금/장부뿐 아니라 청구 전달·수동 입금 제한/수납 연결, 작업 상세/시간, 리마인더/예약 유형도 포함한다. 후행 단위가 작성되면 소유 단위가 선행 문서의 가정을 다시 확인하고 결과를 남긴다. 이 연결 확인은6단계 전체 설계 검토를 대체하지 않는다.

<a id="stage5-acceptance"></a>
## C14. 5-1 자체 점검과 별도 검토 기준

5-1 작성 완료는 공통 기준·작업 단위 대응·현행 코드 차이·후속 책임이 작성된 상태다. 사용자 요청에 따른 별도 검토, 모든 API 상세 계약 확정, 실제 runtime 검증과는 구분한다.

별도 검토의 필수 반례: 다른 공간의 유효 ID, 회수된 소속의 새 쓰기/과거 읽기, null/누락/0/false, 같은 key·다른 payload, 완료된 의도의 옛 revision, 저장/응답 파싱/재조회 단계별 실패, 두 동시 발송·입금, 삭제 뒤 재시도, 공개 업로드와 타인 첨부 연결, 로그아웃 뒤 늦은 응답, 날짜 전용의 timezone 변경, 최소 단위 합계 overflow. 각 반례를 실제 구현 통과로 표시하지 않고 해당 단위의 수용 시나리오로 전달한다.

<a id="work-recovery"></a>
### C06·C11 보충 · 파일부터 서비스까지의 복구와 조회

- 5-5~5-13의 전송 전 보정과 전송 후 불명은 구분한다. 동작별 최초 유효 송신에서 키·입력 원문과 정규값·기대판·파일/실행 식별과 세대를 함께 고정한다. 서버의 결합 시점은 예약 또는 T1 commit이다. 미관측 직후에도 이전 요청이 도착할 수 있다. 다른 파일·값·대상의 자동 대체나 새 키 재송신 금지. 원 송신이 도달할 수 없거나 미적용 종결이 입증됐을 때만 보정한 새 의도로 이어간다. 사용자가 구별해 시작한 별개 거래의 동일 내용은 허용한다. 자체 고유 실행 제약은 유지한다.
- 정상 refresh는 같은 로그인에서만 재시도 후보이고 회수·재가입·정지 해제 등은 원 세대 복원이 아니다. AuthSessionEvent는 세대·회수 확인 근거다. 매 회전의 사건 순번을 명령 지문에 넣지 않는다. APPLIED는 원 귀속과 **현재 결과 조회권**으로만 확인한다. 결과와 현재 상세는 독립이며 후속 GET 실패에는 그 GET만 재시도한다. 키·원 입력 유실, 원 판 비교 불가, 결과 만료는 새 실행의 근거가 아니다. 명령별 결과 조회가 없는 파일은 ASSET-01의 제한된 재생과 부모 확인만 쓴다. 상태를 확인할 수 없으면 별도 대사까지 미확정으로 둔다.
- 목록·상세 R에서 최초 RR을 끝낸 후 최종 RC는 각 원본의 **접근에 필요한** 동일인·범위·노출 권리와 현재 링크를 확인한다. 모든 port가 같은 연결에서 공통 부모를 공유 잠그고 대기 뒤 마지막 새 문장으로 시각·세대까지 확인하거나, 허용된 읽기 전용 분기에서 한 문장의 동일 snapshot으로 판정한다. 별도 연결에서 순차 조회한 boolean을 합치지 않는다. 가입 회수·표시권 변경에 민감한 기여 행은 페이지 밖 건수·합계에도 적용한다. 허용 범위가 그대로인 일반 값 변경까지 전집합 재계산을 강제하지 않는다. 마지막 판정 뒤의 변경은 다음 접근부터 적용한다.
- 브라우저는 방문·모달·요청 세대별 성공/실패/finally/Retry 및 접근 상실 시 이전 상세·캐시·object URL을 폐기한다. 결과 불명 표지와 현재 편집값은 구별한다. IME 조합 및 compositionend 직후 Enter 중복, 언어 변경에 따른 재제출, 취소 후 늦은 초점·알림 이동을 막는다. 첫 오류/alert와 닫기 후 유효한 호출자로 초점을 돌리고 외부 초점은 유지한다. 좁은 화면·키보드·확대는 Q-026이다. 관련 입력·상태·실패 분기는 BE/FE 한글 주석, DB 의미·단위·NULL·보존은 Prisma 설명과 migration의 실제 COMMENT에 함께 남긴다.

결과 확인용 GET은 일반 조회·다른 키의 조회와 병합하지 않는다. 커스텀 요청 헤더는 각 경로·목적의 preflight만 허용하고 응답 노출은 허용 출처의 X-Request-Id와 해당 계약이 지정한 응답 헤더로 한정한다. X-Auth-Context와 refresh 쿠키를 **읽어 회전하는 요청**은 AUTH-05 전용이다. 정상 세션 발급(AUTH-02~04의 해당 분기, 09 confirm, 12 verify, TEAM-04 new)과 세대 만료(AUTH-06, SETTINGS-12 confirm)는 응답 Set-Cookie 처리를 위해 credentials include다. 이 경로에서 따라온 refresh를 인증에 쓰지 않는다. 기존 회원 TEAM-04와 SETTINGS-12 recover는 omit이다. 제한 쿠키는 AUTH의 목적별 계약을 따른다. Set-Cookie를 JS에 노출하지 않는다. 입력·지문·키·본문·파일명·권한 헤더를 로그나 브라우저 이력으로 복제하지 않는다.

### C05·06 적용 · 3차 보충 (draft)

- 위 R의 짧은 행 잠금은 **업무 변경 없는 RC**다. INVOICE-01·02·05 일반 자료의 RR 관찰 후 재인가, FORM 다중 읽기의 판정은 각 DB 정본 순서를 쓴다. 결과 조회가 업무를 실행하거나 마감하지 않는다. 06 시간 준비의 recover도 발급과 분리한다. 공개 자료에는 현재 공개 범위, 제한 제출에는 해당 제한 자격을 적용한다.
- 클라이언트가 입력·키를 고정한 시점, 서버가 최초 결합한 시점, 실행이 허가된 시점, 내부 결과가 확정된 시점을 분리한다. 입력·키 교체를 허용하는 계약에서만 서버의 이전 의도 종료와 새 결합을 함께 확인한다. 새 의도 오류·선행 rollback·미관측·브라우저 취소는 이전 실행 종료 증거가 아니다. 새 로그인은 같은 원 주체가 현재 자격으로 허용된 최소 결과를 확인할 수 있어도 옛 실행권을 이어받지 않는다. 비교 중인 세션이 다르다는 사실만으로 원 세션의 종료를 증명할 수 없다. 기한·실제 회수·명시 대체 등 각 정본의 종료 전제와 이력을 확인한다.
- 타인의 원 키를 알아도 현재·과거 원문이나 성공 여부를 노출하지 않는다. 202와 공급자 결과, 원 성공과 현재 GET, 실행 재개와 읽기 Retry를 분리한다. 재로그인·다른 탭의 결과 확인도 이전 세대나 다른 키의 요청과 병합하지 않는다. 원 키·자격·ID가 모두 없으면 임의 유사도 매칭·자동 재생을 막고 권한 있는 현황 대조와 미확정 처리를 남긴다. 공개 제출은 11의 전용 자격 외 내부 조회·일반 쿠키로 대체할 수 없다.

### 5차 교차 적용 · C02·03·05·06·09

- Vary와 출처 검사를 거친 OPTIONS는 method·경로별 가능한 헤더 이름만 허용한다. 실제 목적·값·단일성·신원은 본 요청에서 다시 검사한다. [AUTH-13](AUTH_API.md)의 password-reset 조회에만 X-Challenge-Proof, [TEAM-03·04](TEAM_API.md)에만 X-Invitation-Proof, 05에만 X-Removal-Target이 필요하다. 세 헤더는 응답 노출·URL·일반 추적·병합 키에서 제외한다. result 전용 헤더도 같은 방식으로 격리한다. FORM-12의 발급 응답 등 명시한 예외는 해당 origin과 분기만 연다.
- 키 범위는 C06과 C12의 **모듈별 명령 공간**을 함께 적용한다. 키를 공유하는 경우 요청한 동작의 접근만 검사하고 기존 키의 다른 동작·대상·존재를 알려주면 안 된다. 선조회는 잠금 계획 전용이다. 실제 원장의 현재 허용 범위와 요청 경로의 자격을 각각 확인한 뒤에만 불일치·원 응답을 공개한다. 이미 삭제된 원본은 정본이 허용한 최소 종료 증거로 판정한다. 원래 키를 찾은 뒤 보호할 의도·부모·순번이 달라지면 전부 되돌리고 다시 계획한다. 입력 비교 실패·접근 회수·증거 손상을 미관찰이나 새 실행으로 바꾸지 않는다.
- 서버의 최초 결합 전에는 뒤늦게 도착한 원 요청도 최초가 될 수 있다. 단일 T인 TEAM-02·05는 같은 입력·키·실행 문맥 외 재시도를 닫고 기존 실행 불가 근거를 요구한다. 입력 교체형은 양 세대의 전이가 함께 확정돼야 한다. result 전용 호출은 TEAM의 POST/DELETE 모드를 포함해 재개·자동 마감·새 자격 발급이 없다. 실제 재개·마감·제한 자격 소모는 소유 계약의 독립 전이다. 미확정이 장기화하면 대사 책임자와 원작업을 유지한다. 증거가 부족한 상태를 성공·실패로 종결하지 않는다.

### C05·06 · 독립 증거와 결과 응답 (6단계 3차)

- [DB 공통 근거](../DB-SCHEMA/COMMON.md#transition-evidence)를 요구하는 경로는 자격·현재 대상과 원 주체를 검사한 뒤 원 키의 단계, 실제 원장·업무 효과·필수 이력을 대조한다. 정상 계보에서만 각 업무의 미관찰 표현을 쓴다. 타 범위 은닉은 그대로다. 관찰 권한이 있는 키에서 필수 근거 누락·대상 교체·판본 역행이 드러나면 미관찰·기한 종료·새 T1로 처리하지 않는다. 판단을 멈추고 재실행을 막는다. 업무의 전용 실패를 우선하고 달리 정하지 않은 내부 명령의 확정 불명은 503 RESULT_UNKNOWN이다. 공개 접수·인증에는 해당 비열거 응답만 준다.
- 원 전이와 독립 증거의 digest, 실행 비교 열, 내부 순번, provider 응답과 보안 로그는 wire에 추가하지 않는다. 전이 증거만으로 성공 DTO·파일 접근·토큰·실행 허가를 재발급하지 않는다. 정상 파기의 잔존 근거와 부분 유실은 구별한다. 원장과 증거가 함께 사라질 수 있는 복원 구간은 독립 확인 전까지 신규 실행도 막는다. 읽기 전용 조회에 새 증거를 기록하지 않는다.

<a id="stage6-cross-api"></a>
### C01·04~09·12·13 보충 · 여러 업무가 한 화면에서 만날 때 (6단계 4차, draft)

**판정 경계**. [DB의 네 가지 실행 문맥과 복원 중단선](../DB-SCHEMA/COMMON.md#stage6-cross-db)을 따른다. 계정·소속·Actor 하나와 실제 부모를 확인한 port만 허용한다. 최초 Guard의 결과, 화면의 역할, 한 번 받은 선택지, 다른 HTTP가 성공했다는 사실로 후행 port의 인가를 대체할 수 없다. 공개 링크·제한 제출·관리자·업무 사용자 사이에 자격을 넘기지 않는다. C09 요청별 UUID를 업무 의도와 구분하며 지정된 신규 적용만 필수 보안 머리에 연결한다.

| 경합 | 응답·화면 채택 원칙 |
| --- | --- |
| 같은 W의 장부 조회 A 진행 → 다른 화면에서 입금 B → A 지연 도착 | 변경을 송신할 때 해당 원본과 소비 조회의 **브라우저 내 무효화 순번**을 갱신한다. A가 늦게 성공·실패해도 기존 결과·Retry·알림을 채택하지 않는다. 확정 인지 시 다시 순번을 바꾼다. 송신 후 commit 전에 시작한 조회도 첫 성공 이후에는 최신으로 쓸 수 없다 |
| 두 변경이 겹치고 앞선 요청만 불명 | 현재 화면의 진행 여부와 원 의도별 확인 상태를 분리한다. 한 요청의 finally로 다른 요청을 해제하지 않는다. 확인 중 읽은 값은 그 시점의 관찰로만 쓴다. 현재 목록에 없다고 미실행, 보인다고 자기 명령의 성공으로 처리하지 않는다. 원 결과·202의 실제 후속 상태·마감 확인 후 해당 의존 화면만 다시 읽는다 |
| 확인된 저장 뒤 현재 조회만 실패 | 최초 성공·판·필요한 참조를 해당 수명 안에서 보존한다. 읽기 오류와 허용된 복귀 위치를 제공한다. 다음 화면이 실패해도 선저장·서명·제출·수신·입금·구매를 다시 실행하지 않는다. 권한을 잃으면 과거 성공도 화면에서 닫는다 |
| 브라우저의 방문 복원·탭 재활성·회수 신호 | 민감 화면은 이탈 시 원문·미리보기·선택 내용을 가리고 방문을 종료하거나 재확인 대기로 둔다. 저장된 페이지 복원 시 이전 구독·요청·파일 읽기를 무효화하고 현재 세대와 실제 부모를 다시 확인한 뒤에만 민감 표시를 연다. 회수·재가입·실패는 이전 자료를 되살리지 않는다. 계정별 자료를 다른 탭으로 보내지 않는다. 이미 전달된 바이트의 원격 회수나 타 기기 변경의 즉시 감지를 약속하지 않는다 |

클라이언트 자료의 수명은 기존 query key·방문 세대·취소와 조합한다. 이미 같은 비교를 제공하는 store에는 중복 순번을 두지 않는다. 서버 판본이나 새 HTTP 필드가 아니다. 수신 화면을 떠난 뒤 원 요청이 확정되면 동일한 유효 범위에서만 의존 조회를 무효화하며 이전 화면에 콜백을 보내지 않는다. 입력·선택·IME와 미송신 원문은 같은 허용 문맥의 재조회·언어 전환만으로 초기화하지 않는다. 오래된 요청이 초점을 빼앗거나 새 창을 닫지 않는다. 회수 시 초안·토큰·파일·캐시 폐기는 각 자격 수명을 우선한다.

| 변경 사실 | 무효화하는 관찰의 범위와 보존할 원본 |
| --- | --- |
| 참여·역할·고객 또는 프로젝트 표시 변경 | 접근 문맥·선택지·목록·상세·검색·최근 방문과 의존 집계. 접근 상실은 바이트·열린 메일·준비본·결과도 닫고 다시 인가한다. 명칭 변경으로 전달본을 고치지 않는다 |
| 시간 확정·전달·예약 취소 | 해당 시간·작업·프로젝트·청구 가능 범위·활동·요약. 전달 의도와 실제 발송은 따로 확인한다. 문서 사본의 초·금액은 보존한다 |
| 청구 입금·수동 수입·비용·CSV 반입·표시 설정 | 실제 원본이 기여하는 청구·고객·프로젝트·장부·대시보드만 갱신한다. 개인 표시 변경은 프로젝트 사업비에 영향을 주지 않는다. 준비본은 재생성 없이 현재 열람권만 다시 확인한다 |
| 게시·공유·접수·숨김·파일 교체·일정 연결 변경 | 해당 공개 문맥과 내부 응답·개요·활동·파일·슬롯 중 실제 의존 자료를 재검사한다. 별도 게시·전달 사본까지 원본 교체로 지우지 않는다. 제품 구독 결과는 고객 청구 입금에 반영하지 않는다 |

**자원과 실패**. 요청별 남은 시간을 단조 시계로 관리한다. 대기·조회·외부 자료 읽기·최종 검사·직렬화와 허용된 재시도까지 합친 예산이다. 업무 기한과는 별도로 둘 중 먼저 소진되는 조건을 따른다. 각 SQL의 timeout을 매번 새 전체 한도로 재설정하지 않는다. RR이 pool을 잡은 채 RC를 기다리거나, 파일·외부 호출을 기다리며 DB 잠금을 유지하지 않는다. 필요한 최종 대조를 끝낼 수 없으면 민감 본문이나 첫 구간을 먼저 전송하지 않는다. 크기·동시성·대기 한도는 Q-026에서 검증한다.

- 한 시도에서 재실행을 결정하는 주체는 한 곳이다. 프록시·HTTP client·query·mutation·DB adapter가 각각 독립적으로 재시도하지 않는다. 경합으로 rollback을 입증한 로컬 단계만 소유 계약의 상한·동일 입력·같은 키·남은 기한 안에서 처음부터 재검사한다. 새 전송에는 새 추적 UUID를 쓴다.
- 풀 획득 전 실패는 **그 단계만** 미시작이다. 연결 소실·timeout·commit 응답 유실은 오류 번호만으로 미확정으로 낮추지 않는다. 예컨대 T2 대기 실패는 이미 확정된 T1을 없애지 않는다. 읽기 실패는 소유 계약의 일시 오류 또는 명시한 독립 부분 실패다. 최초 호출 허가 불명과 송신 후 확정 불명은 신규 제출을 멈추고 [영역별 허가 예외](../DB-SCHEMA/COMMON.md#external-ack)와 대사 근거를 적용한다. DB 복원 뒤에도 같은 규칙이다.

<a id="commit-guard"></a>
### C06·07 · 구현 시 분리하면 안 되는 경계

- 변경의 [마지막 검사](../DB-SCHEMA/COMMON.md#final-write)는 해당 적용 함수가 성공하기 위한 조건이다. 실제 commit까지 확인한 뒤에만 성공을 반환한다. 제한 함수의 반환, DB commit, 클라이언트 인지는 각각 다르다. commit 불명이면 원 계약의 비소모 확인·대사로만 복귀한다.
- S64의 무효화 순번은 캐시 entry 수명에 묶지 않는다. 같은 화면·조건에서 조회 A(0) → 구독 해제·캐시 제거 → 송신 B 및 확정 → 구독 복원·새 조회 C(0) 순서라면 숫자만 비교할 때 A를 C로 오인할 수 있다. **같은 키가 재생성돼도 겹치지 않는 요청 식별**(예를 들어 문서 내 새 객체 동일성)과 현재 방문·자격·의존 원본별 유효성을 함께 검사한다. 이전 finally가 새 대기 상태를 해제하지 않는다. 지연된 원 확정은 동일 유효 범위의 의존 읽기만 다시 무효화한다. 종료된 방문의 결과·초점·Retry를 되살리지 않는다. 동일 보호를 하는 기존 요청 객체가 있으면 별도 전역 카운터나 영속 키를 만들지 않는다. Admin·공개 제한·일반 앱의 저장 범위는 서로 독립이다.

<a id="b04"></a>
## 7-B04 구현 전 공통 계약 · 2026-12-30 KST · 한정 confirmed

[진행표·합의 기록](../GOAL-WORK-ORDER.md#b04-contract) · [검토 근거와 발견 사항](../../EXECUTION_PLAN.md#stage7-b04-contract) · [계약 실행 기준](../../../../AGENT/SOFTWARE_AGENT/BACKEND_AGENT/CONVENTION/API_CONTRACT.md). **B04-D1 · 2026-12-30 KST**에 사용자가 공유 전송·7-05·7-06 동시 한정안을 승인했다. [최종 검토와 결정](../../EXECUTION_PLAN.md#stage7-b04-confirmation)에 따라 아래 세 범위의 계약 상태만 **confirmed**다. BE와 User Web이 이 표의 공통부와 호환 제한·수용 시험을 함께 사용한다. C01~C14 본문 전체, 기존 경로의 전환, 예로 든 개별 API·업무 분기·운영값은 승격 대상에서 제외한다.

| 확정 범위 | 담당과 구현 선행 | 적용할 계약과 수용선 |
| --- | --- | --- |
| [공유](#b04-shared) | BE·User FE 공동 · confirmed | C01~03·05~10의 경계, 요청 수명·출처·전달값·[결과 판독·오류·관측](#b04-result). 아래 [호환표](#b04-exceptions)는 적용 제한, [표본과 검사](#b04-tests)는 양쪽 검증 기준 |
| [7-05](#b04-http) | BE · confirmed. [7-05 필수 시험 통과](../../EXECUTION_PLAN.md#stage7-b04-05) · 별도 검토 완료 | 전환 대상으로 명시된 HTTP 진입·종료만. Guard 앞 원시 입력, Guard 뒤 DTO, 예산 전달·안전한 응답. [서버 적용 지점](../../BE-TODO/DB-SCHEMA.md#b04-server) |
| [7-06](#b04-user) | User FE · confirmed. 7-05 통과 기록 뒤 격리 구현 · 별도 검토 완료 | 한 번의 전송·취소·오류 정규화·화면 적용 조건. [화면 적용 지점](../../FE-TODO/README.md#b04-screen). Admin은 별도 앱 |

두 작업 모두 **전용 HTTP 없음**. 자체 method·path·업무 DTO·사용자 역할·저장 결과를 생성하지 않는다. 기존 계약을 적용할 위치와 판정 규칙을 제공한다. C04의 전체 집합·부분 조회, C08의 값·파일 의미, C12·13의 개별 예외와 C14의 검증 의무를 보존한다. C11은 당시 인계 기록이다. 공유의 판독·호환표·시험은 05·06 모두에 적용한다. 이 절과 개별 명세가 충돌하면 소유 명세와 구 소비자를 대조해 해결한 뒤 그 경로만 전환한다. 미등록 경로를 공통 합성 성공이나 넓은 권한으로 열지 않는다.

<a id="b04-shared"></a>
### 공유 · 한 요청의 입력과 결과

1. **전송 단위**. 업무 adapter와 BE 소유 모듈이 같은 method·경로 틀·분기·허용 origin 종류·자격 종류·credentials·헤더·입력 위치와 제한·성공 status별 필수 헤더/본문 종류·오류 쌍을 명시한다. 분기 결정에 body가 필요하면 전송 전에 FE가 선택하고 BE는 실제 입력으로 재판정한다. 미등록·모호한 조합은 전송/실행 금지다. 성공 DTO와 요청 DTO 이름·필드는 각 업무 선언을 사용한다. 이 묶음은 두 경계의 전달 규칙만 제공하고 실제 경로 연결은 개별 확정 이후로 둔다. 범용 동적 URL·임의 헤더 전달, 신규 업무 API 목록이나 전송 전용 DB는 만들지 않는다.
2. **대상**. 허용 API origin과 고정 base 경로에 일치하는 경로만 구성한다. 실제 path 값은 지정 형식의 한 segment, query는 명시한 필드만 한 번 인코딩한다. 경로에 넣기 전 점 세그먼트·구분자·중복 인코딩을 거부하고 조립한 URL의 origin과 정규 경로가 지정 대상인지 다시 확인한다. URL에 자격·명령 키·증명·개인 검색 원문을 넣지 않는다. 입력 URL·returnTo가 host나 base를 바꾸지 못한다. fetch는 API redirect를 오류로 끝내며 다른 origin으로 재전달하지 않는다. 공개 링크 이동·OAuth 복귀·외부 callback은 별도 소유자의 목적지와 자격·서명·기한 검사가 필요하다. 사용자 fetch의 예외로 개방하지 않는다.
3. **자격**. C02의 P·A·W·N·J·O·S·ADM을 해당 실제 경로에서 선택한다. 로그인 요청은 지정한 종류의 Authorization 단일 Bearer와 토큰 하나만 사용한다. 외부 토큰 교환과 App 자격을 구별한다. 필요한 W에서는 X-Workspace-Membership UUID와 X-Membership-Revision 정규 십진 문자열(0..2147483647)을 한 쌍으로 보낸다. 소속·권한 증명으로 간주하지 않는다. NAV-01의 최초 문맥, 개인·공개·초대 수락 전·제한 제출·Admin에는 자동 첨부하지 않는다. 역할·현재 세션/로그인 판·활성 M과 유일한 사람 Actor·W 접근판·실제 부모 접근과 원 결과 조회권은 application에서 다시 판정한다. 전체 공개·제한 자격·Admin으로 실패한 업무를 재호출하지 않는다.
4. **전달**. credentials 기본값은 명시적 `omit`이다. Bearer는 필요한 분기에만 명시한다. 쿠키 사용 분기만 `include`를 선택한다. 같은 origin에서도 자동 자격 혼입을 막는다. Origin·Cookie·Host·Content-Length는 브라우저에 맡기고 Set-Cookie를 JS에서 읽지 않는다. 성공·오류 모두 Cache-Control: no-store(개별 private 유지), X-Content-Type-Options: nosniff, FE의 API fetch는 mode=cors, redirect=error, cache=no-store, referrerPolicy=no-referrer를 사용한다. 동일 출처 변경도 mode를 임의로 바꾸지 않는다. [Fetch의 Origin 생성 규칙](https://fetch.spec.whatwg.org/#append-a-request-origin-header)에 따라 no-referrer와 비 CORS 모드를 함께 쓰면 Origin이 null이 될 수 있다. CDN·서비스 워커·공유 캐시·자동 ETag/304로 인가를 건너뛰지 않는다. API의 referrer 설정만으로 최초 문서·공유 링크 기록까지 보호되지 않으므로 해당 진입 화면도 URL 정리·외부 전송 전 보호가 필요하다.
5. **추적**. C09의 신뢰 경계가 보낸 요청별 단일 UUID 문자열 또는 서버가 새로 생성한 UUID v4 한 개만 X-Request-Id로 반환한다. 신뢰 선행자 설정이 없으면 서버 생성만 허용한다. UUID는 하이픈 포함 8-4-4-4-12자리 16진 표기 한 개로 제한하며 생성값은 소문자다. 브라우저는 생략을 기본으로 한다. 수신한 임의 UUID·미신뢰 전달 헤더·민감값과 같은 값은 이어받지 않는다. 단일 부적합 값은 재발급하고, 중복·여러 값을 합친 입력은 새 ID를 부여해 외피 단계에서 400 VALIDATION_FAILED로 거절한다. 원 요청과 재시도는 다른 ID, 같은 명령의 키는 그대로다. 업무 키·사용자·세대·권한·응답 채택을 추적 ID로 결정하지 않는다. 앱이 받기 전 실패에서는 ID가 없을 수 있다.
6. **변경**. 명령 키를 요구하는 분기에만 원 제출의 Idempotency-Key 한 개(해당 계약의 UUID v4)를 보낸다. 전송 계층은 임의 생성·갱신·중복 제거·실행 재개를 하지 않는다. 최초 유효 제출 시점의 값과 키, T1 결합, 실행 허가, T2 효과, 응답 수신은 서로 다른 사실이다. 같은 키 다른 입력은 허용된 현재 주체에게만 409 IDEMPOTENCY_MISMATCH 등 소유 오류를 준다. 다른 키의 같은 금액·날짜로 같은 거래라고 단정하지 않는다.
7. **저장 경계**. 공통부 자체의 transaction **없음**, 변경 원본·명령 원장·outbox **없음**. 공통부에 rollback할 업무 행은 없고 부수 요청 로그는 업무 transaction 밖이다. 전송은 업무 효과를 소유하지 않는다. C06의 R/T/U/E/H, 동일 transaction 필수 이력·대상별 결과·위임/외부 허가·송신 후 대사 및 보존은 각 업무에서 선택한다. HTTP 도중 DB를 계속 잡거나 모든 변경에 T1·T2를 강제하지 않는다. 외부 호출은 해당 업무 transaction 밖에서 한다. 향후 모듈을 분리해도 동기 HTTP 완료와 소유 모듈의 후속 처리를 분리한다. [공통 DB](../DB-SCHEMA/COMMON.md#stage6-cross-db)와 [읽기 투영](../DB-SCHEMA/READ_MODELS.md) 외 신규 모델·열·색인·브라우저 영속 저장은 없다.

<a id="b04-http"></a>
### 7-05 · HTTP 진입과 오류 우선순위

**일반 순서**. 앞 단계가 거절하면 후속 Guard·업무·발송은 실행하지 않는다. 이미 처리한 선행 단계의 성공을 취소하지 않는다. 하위 전송 계층이 연결을 거절하거나 먼저 끝낸 경우와 소유 API에 명시된 자격·은닉·검증 순서는 따로 적용한다.

| 순서 | 검사와 처리 | 거절·반환 |
| --- | --- | --- |
| 1. 최초 수신 | 앱 첫 진입에서 예산·추적 ID·종료 관측을 열고 경로와 method를 식별한다. raw 헤더 목록에서 이름을 대소문자 무관하게 센다. 잘못된 framing·상충 길이·해석 불가능한 전달은 최초 수신 경계에서 중단한다 | 프록시·Node가 먼저 낸 400/408/413/414/431·끊김은 JSON이나 ID를 보장하지 않는다. 본문을 다시 보내지 않는다 |
| 2. 출처·사전 요청 | 아래 출처와 CORS 규칙을 적용한다. AUTH-05 본 요청은 먼저 선택 헤더와 해당 쿠키 존재·형식을 확인한다. 잘못된 origin에 CORS 허용값을 내보내지 않는다 | 허용 OPTIONS는 204 무본문으로 끝낸다. 본 요청의 출처 거절은 기본 403 FORBIDDEN이다. AUTH-02~04·06·09~13, TEAM·SETTINGS·SCHEDULING-01~03·08·LEDGER·NAV의 명시된 403 AUTH_ORIGIN_DENIED는 그대로 사용한다. SCHEDULING-04~07은 FORBIDDEN을 유지한다. AUTH-05는 아래 401/400 순서를 적용한다 |
| 3. 외피 | 경로 전체에 금지된 목적 헤더·단일값 중복 → 본문 유무·매체·인코딩 → 실제 바이트 한도 → 경로·query와 JSON 원시 구문·중복을 확인한다. 수신 중 한도 초과는 즉시 중지한다 | 일반 400 VALIDATION_FAILED, 415 UNSUPPORTED_MEDIA_TYPE, 413 PAYLOAD_TOO_LARGE. 한도 초과·인증 형식·파일·개별 명칭은 아래 예외 |
| 4. Guard | 인증을 요구하는 경로에서 단일 자격 종류·형식·유효성을 확인한다. 공개는 로그인 강제 없이 목적별 검사를 계속한다. 본문·query로 달라지는 권한은 최소 판별자 검증 후 소유자가 다시 확인한다 | 자격 부재·무효 401 AUTH_REQUIRED, 확인된 세션 만료 401 SESSION_EXPIRED, 금지 403 FORBIDDEN, 대상 은닉 404 NOT_FOUND. 필수 Bearer 경로의 중복 Authorization은 외피에서 401로 끝낸다. 금지된 자격 혼입 등 소유 계약의 별도 거절이 우선 |
| 5. DTO·인가 | 허용된 path → query → 목적 헤더 → body 순으로 변환 전 타입·필수·금지 조합을 대조한다. 이전 명령 규격을 지원하면 공통 외피만 검사하고 현재 접근과 원 키 대조 후 해당 규격으로 내부 DTO를 검증한다. 기본은 선언 순서, 배열은 index 순서다. 신뢰 가능한 대상 판정 전에는 실재 여부·참조·상태 오류를 반환하지 않는다 | 기본 400 VALIDATION_FAILED, 허용 범위 내 관계 오류 400 INVALID_RELATION. 개별 첫 오류·복수 오류·마스킹 우선. 병렬 pipe의 완료 순서에 의존하지 않는다 |
| 6. 업무·종료 | application의 현재 인가 → 원 의도 대조·완료 확인 → 신규 실행의 기대판·상태·참조 → 업무 확정 또는 읽기 재인가 → 허용 DTO 직렬화 → 전송 종료. DB에 반영할 입력·판정은 소유 계약대로 같은 문맥에서 재검사한다 | C05 및 소유 오류를 사용한다. 확정 뒤 직렬화·송신 실패는 이미 확정된 사실과 분리한다. 헤더 송신 뒤에는 중단하고 JSON을 추가하지 않는다 |

**출처와 CORS**. 정확한 scheme·host·유효 포트가 일치하는 환경별 User와 Admin 목록을 분리한다. 임의 반사·와일드카드·부분 도메인·문자열 null·중복 Origin·검증되지 않은 forwarded 값은 허용하지 않는다. 전환 브라우저 변경은 허용 Origin 필수, GET과 명시적으로 지원하는 HEAD는 동일 출처임을 신뢰 가능한 대상과 브라우저 문맥(예: 검증한 대상과 Sec-Fetch-Site same-origin)으로 확인할 때만 생략한다. 헤더 자체는 사용자 인증 수단이 아니다. 근거 없는 생략, 불명확한 사이트·쿠키 배포는 닫는다. 구 소비자의 Origin 부재는 호환 경로에서 별도로 다룬다.

- OPTIONS는 인증·쿠키·본문·업무 조회 없이 허용 Origin, Access-Control-Request-Method, 요청 헤더 이름 목록만 검사한다. Origin과 요청 method는 각각 한 개다. method는 등록 표기 그대로 비교하고, 헤더 이름만 대소문자 무관하게 해당 origin·경로·method의 **가능한 분기 합집합**과 비교한다. [사전 요청 생성 규칙](https://fetch.spec.whatwg.org/#cors-preflight-fetch)에 따라 Access-Control-Request-Headers가 없으면 빈 목록이다. 있을 때 빈 항목·잘못된 이름은 형식 오류다. 필수 헤더의 존재·값은 본 요청에서 검사한다. 필수 형식이 잘못된 사전 요청은 400, 미허용 출처·method·헤더는 403으로 종료한다. 두 경우 모두 CORS 허용 헤더를 주지 않으며 업무 오류 DTO를 소비하는 경로로 쓰지 않는다. 브라우저에는 전송 실패로만 보일 수 있다.
- 허용 응답은 Access-Control-Allow-Origin에 정확한 한 origin, 사전 응답의 Access-Control-Allow-Methods와 Access-Control-Allow-Headers에는 해당 method와 허용된 요청 이름만 준다. 이름이 없으면 후자는 생략한다. include 가능 경로의 허용 사전 요청과 해당 본 요청에는 Access-Control-Allow-Credentials: true를 준다. Vary에 Origin, 사전 응답에는 Access-Control-Request-Method와 Access-Control-Request-Headers도 병합한다. 사전 응답이 캐시됐거나 사전 요청이 없어도 본 요청은 매번 검사한다. 허용 출처의 본 요청에는 인증·파싱 오류와 AUTH-05의 선행 401에도 해당 CORS 응답을 적용한다. AUTH-05의 선행 오류는 상태를 먼저 정하고 송신 전 별도로 허용 출처 여부를 검사한다. credentials는 FE의 송신 옵션이다. 서버는 쿠키 유무만으로 이 옵션이나 실행 자격을 추론하지 않고 실제 출처와 해당 분기의 증명을 검사한다.
- 본 요청은 실제 view/action/자격 한 분기의 필수·선택만 받는다. Content-Type·Authorization·Idempotency-Key·두 소속 헤더·선택 X-Request-Id와 [목적 헤더](#b04-exceptions)는 해당 조건에만 허용한다. 예를 들어 FORM-12 OPTIONS에서는 X-Submission-Init과 X-Submission-Proof 두 이름이 모두 후보여도 실제 요청에서는 body의 action에 따라 start는 전자, advance는 후자만 헤더로 보낸다. 분기마다 허용이 다르면 외피에서 가능한 이름만 통과시키고 action·view와 조합한 필수·금지는 검증한 판별자를 얻는 즉시 업무 호출 전에 확정한다. 일반 브라우저 관리 헤더는 DTO 필드가 아니다. 미등록 업무 헤더는 거절하고 인프라 전용 값은 신뢰 경계 밖에서 제거한다. Expose-Headers는 X-Request-Id와 아래 명시한 응답 예외만 허용한다.

**원시 입력**. 단일값 헤더의 반복·금지된 쉼표 병합은 객체화 전에 검출한다. 각 헤더의 문법을 적용하며 허용 목록인 Access-Control-Request-Headers를 단일 토큰으로 해석하지 않는다. 쿠키는 관련 이름의 중복을 검사한다. path segment와 query 이름·값을 엄격 UTF-8로 한 번만 해석한다. 잘못된 % 표현, 경로 경계 변경, 단일 query의 `view=x&%76iew=y`, 미허용 배열·추가 키를 거절한다. 명시된 배열만 허용한다. query는 URLSearchParams 규약으로 공백과 리터럴 +(%2B)를 구분한다. JSON은 application/json, charset 생략 또는 UTF-8, Content-Encoding은 생략 또는 identity만 기본 허용한다. 무본문에 실제 바이트가 있거나 필수 본문이 비었으면 400, 본문이 있는 JSON 요청에서 매체 누락·불일치·비허용 charset이나 압축은 415다. 헤더만 보고 크기를 신뢰하지 않는다. 길이 미상·분할 수신도 누적하고 route별 한도까지 허용한다. 입력 한도와 응답 판독 한도·시간을 분리하고 실제 한도가 준비되지 않은 새 경로는 열지 않는다.

- 필수 JSON은 실제 0바이트면 매체 누락과 겹쳐도 400이다. 바이트가 있으면 매체 검사 뒤 공백뿐·잘못된 UTF-8·문법·루트 타입 불일치를 400으로 거절한다. 중첩 객체·배열 원소마다 escape 해제 후 키를 비교하고 원시 수치 토큰과 위험한 프로토타입 키를 변환 전에 검사한다. 원문은 검증 동안만 유한하게 유지한다. 일반 JSON 객체화 후 검사나 정규식만으로 대체하지 않는다. 중복 판정은 같은 객체 내에서만 한다. 원 입력에서 숫자 형식·중복을 잃으면 지문 대조나 버전별 재시도가 불가능해진다. 공통 원문 보관·로그는 없다.
- `null`은 nullable 명시, 생략은 optional 명시, 공란·0·false·빈 배열은 필드 규칙으로만 받는다. 정수의 부호·지수·자릿수·범위와 합계 십진 문자열을 구별한다. 문자열 "false"를 false로 바꾸거나 누락값에 기본값을 먼저 채우지 않는다. 무본문의 빈 객체·공백도 본문이다. GET·C03 여섯 DELETE·AUTH-05/06은 무본문이다. 현행 허용이 있는 빈 객체나 Admin GET의 JSON 헤더를 이 기준으로 소급 차단하지 않는다.

<a id="b04-exceptions"></a>
### 공유 · 소유 API와 충돌하면 안 되는 전송 조건

[영역별 정본 색인](../../API_OUTLINE.md)의 16영역 143개를 method·path로 대조했다. GET 45, POST 63, PUT 20, PATCH 9, DELETE 6이다. 아래 표는 C12의 **요청과 응답을 혼용하기 쉬운 분기**를 보충한다. 필수 여부와 조건은 각 API의 DTO를 따른다. 결과 헤더는 허용된 조회에서만 원 키를 전달한다. GET에 쓰기 키를 붙이거나 전역 CORS 목록을 그대로 본 요청에 쓰지 않는다.

| 소유 정본 | 요청 분기·응답 예외 |
| --- | --- |
| [AUTH](AUTH_API.md#transport) | 01 공개, 02 가입·04 신규 일반 가입만 01~08 중 의도 키 사용, 04 외부 Bearer, 06~08 App Bearer, 08만 별도 Admin 경계. 02~06 include, 02/03은 제한 쿠키를 발급할 수도 있다. 05만 X-Auth-Context(43자 선택값)와 일치하는 세대 쿠키 하나로 회전한다. 누락·중복·형식 오류는 401, 형식 정상 후 Origin 오류 400 InvalidRefreshOrigin, 그 뒤 세대·해시 오류 401 순서다. 06은 App 자격으로 해당 쿠키를 만료한다. 04·05·06의 기존 POST 201을 유지한다 |
| [AUTH 제한](AUTH_API.md#challenge-wire) | 09~12 POST는 의도 키 필수. 09·12와 13의 이메일 확인·추가 인증은 제한 쿠키로 include, 10·11과 13 password-reset은 omit. 13의 password-reset에만 X-Challenge-Proof. 09~13의 명시된 Retry-After는 노출 가능, 정수 초 안내 전용이다. 인증 ValidationError·Unauthorized·중첩 Admin 오류를 C05 기본 code로 강제 치환하지 않는다 |
| [TEAM](TEAM_API.md#api-team-04) | 02·05는 X-Team-Mode 필수. result는 같은 POST/DELETE·원 정규 입력·원 Idempotency-Key를 요구하는 조회 전용이다. 02의 201·05의 204도 최초 결과 확인이며 apply로 강등 금지다. 05만 X-Removal-Target. 03·04는 X-Invitation-Proof. 04 new만 include, existing은 명시 App 자격과 omit |
| [SETTINGS](SETTINGS_API.md#personal-contract) | 01·06 선택 X-Company-Result, 05 공개. 신형 08·09는 query view와 X-Profile-View 일치 필수, 09는 personal만. 08 personal·10 선택 X-Personal-Result. 12는 App과 키가 필요하며 confirm만 쿠키 만료용 include, recover는 omit. 개인·계정과 공간 설정을 구별한다 |
| [ASSET](ASSET_API.md#transport) | 01 multipart의 file 한 개와 UTF-8 JSON text meta 한 개, 경계값은 FormData가 생성한다. 총량·part·목적별 크기·실물 판독을 구별한다. 413 FILE_TOO_LARGE / 415 FILE_TYPE_UNSUPPORTED. 02는 권한 재확인 뒤 200 전체 binary, MIME·길이·허용된 Content-Disposition(교차 출처 expose)을 검사한다. 자동 압축·변환 없이 저장 바이트 수와 일치해야 하며 부분 수신은 폐기한다. HEAD 처리 시 성공·실패 모두 본문 없이 동일 인가를 거쳐 허용된 헤더만 보낸다. 다른 GET을 임의로 HEAD에 개방하지 않는다. 두 경로 모두 omit, S만 X-Submission-Proof D다 |
| [CLIENT](CLIENT_API.md#api-client-01)·[PROJECT](PROJECT_API.md#api-project-01) | CLIENT-01 result에 X-Client-Result, PROJECT-01·02 result에 X-Project-Result. 선택지·상세·현재 인가와 결과 확인을 분리하고 고객명으로 다른 프로젝트·금액 권한을 넓히지 않는다 |
| [TASK](TASK_API.md#api-task-01)·[TIME](TIME_API.md#api-time-01)·[SERVICE](SERVICE_API.md#api-service-01) | TASK-01·02·09·12 result와 02 cleanup-result에 X-Task-Result. TIME-01 result에 X-Time-Result, SERVICE-01 result에 X-Service-Result. 복사·정리·시간 저장은 새 키로 복구하지 않는다 |
| [DOCUMENT](DOCUMENT_API.md#proposal-wire) | 01 create-context에 X-Proposal-Intent, 01·07 result에 X-Proposal-Result, 10 result에 X-Contract-Result. 최초 의도와 설정·서명·발송 결과를 분리한다 |
| [INVOICE](INVOICE_API.md#invoice-wire) | 01·02 result에 X-Invoice-Result, 07 result에 X-Invoice-Settings-Result, 13 result에 X-Payment-Result. 접수·예약·실제 발송·입금은 각각 판정한다. 공급자 통지로 사용자 성공 응답을 대체하지 않는다 |
| [FORM](FORM_API.md#api-form-12) | 01 list와 09 list/detail에만 선택 X-Form-Search, 01 result는 X-Form-Result, 09 deleteResult는 X-Form-Delete-Result. 07 공개, 12 start는 X-Submission-Init, advance·08은 X-Submission-Proof D, 11은 같은 이름에 L만 사용한다. 모두 omit. 12의 201 start만 X-Submission-Write와 X-Submission-Read 둘 다 필수로 노출하고 201 advance는 X-Submission-Write만 필수로 노출해 교체한다. 이때 원래 L은 유지한다. 201만으로 답변을 열지 않고 같은 세대의 D·L과 11 확인까지 요구한다. 누락·혼입이면 새 제출을 닫고 원 인계 조건을 확인한다. JS가 읽을 수 있어야 하는 자격과 추적 헤더의 실패 처리가 다르다 |
| [SCHEDULING](SCHEDULING_API.md#api-scheduling-01) | 01 result에 X-Calendar-Result, 04 result에 X-Event-Result. 07 공개 슬롯에 사설 일정·공급자 토큰을 전달하지 않는다 |
| [LEDGER](LEDGER_API.md#api-ledger-01) | 01 expenses 검색에 X-Ledger-Search, 01 result에 X-Ledger-Result 필수. [CSV 두 작업](LEDGER_API.md#csv-result)만 query operation=CSV_EXPORT 또는 CSV_IMPORT가 필수다. 02~08 원 결과는 view=result 외 query를 금지한다. 09 검색은 소유 DTO, 10은 CSV 문자열을 담은 JSON이다. 11은 압축 없는 JSON 외피 13 MiB(13,631,488바이트)까지, CSV 원문 2 MiB는 별도다. 400 CSV_INVALID·CSV_MAPPING_INVALID·CSV_ROWS_INVALID의 전용 최상위 상세와 표시 우선순위를 보존한다 |
| [SUBSCRIPTION](SUBSCRIPTION_API.md#api-subscription-01) | 01 result에는 X-Subscription-Result만 쓰고 operation·부모·proof는 금지한다. 02~08은 Idempotency-Key 필수, 03의 providerProof는 지정 body에만 둔다. 청구 수납과 격리한다. JSON 64 KiB 후보·413 REQUEST_TOO_LARGE, PAN·CVC 수신 금지. 외부 승인 대기와 내부 구독 확정을 구분한다 |
| [NAV](NAV_API.md#api-nav-02) | 01은 소속 헤더를 얻기 전이다. 02 match는 X-Nav-Search, recent는 선택 X-Nav-Recent, 02·03에 허용된 연속 목록 2쪽부터만 X-Nav-Set. FORM-01·09와 NAV-02·03의 총 헤더 초과는 C05의 431이다. 부분 실패를 전체 0건으로 만들지 않는다 |

[신규 편집 키](ASSET_API.md#consumers)는 TASK-15·DOCUMENT-11·SCHEDULING-05·LEDGER-05의 지정된 신규 첨부에만 X-Asset-Draft로 보낸다. FORM-03의 신규 질문은 body의 clientQuestionKey다. 파일 ID·초안 ID·전송 UUID·명령 키를 서로 대체할 수 없다. 파일·공개 제출·검색·금융·결제 정보가 URL·헤더·body 중 어디에 있든 동일하게 비식별 처리한다.

<a id="b04-result"></a>
### 공유 · 판독·실패·관측

- **성공**. 해당 분기의 status와 응답 형식을 먼저 검사한다. JSON은 올바른 UTF-8 application/json, 비어 있지 않은 단일 DTO여야 한다. 원시 중복·숫자·필수 키/금지 키·nullable·배열·판별값·표시권·대상·판본·통화/원천 관계는 C03·07과 해당 decoder로 확인한 뒤에만 사용한다. 200·201은 해당 DTO가 나타내는 단계만 증명하며 202는 명시한 접수까지다. 204는 본문·Content-Type·Content-Length 없이 종료하며 JSON 판독기 호출이 0회여야 한다. fetch가 숨기는 204 본문 위반은 서버 송신 시험에서 확인한다. binary와 HEAD는 소유 계약 전용이다.
- **오류**. 새 공통 오류 DTO `HttpErrorResponse`는 UTF-8 application/json 단일 객체다. 최상위 `statusCode`(HTTP와 일치하는 정수), `error`(경로별 알려진 단일 code 문자열) 필수, `message`(서버 고정 안전 문구), `field`(허용 필드명), `retryable`(boolean)는 선택, 모두 null 금지다. 소유 오류에서 허용 항목을 더 좁히거나 전용 상세를 지정하면 그 조합만 받는다. C05와 위 표의 status/code 쌍을 검사한다. 미등록 내부 예외는 500 INTERNAL_ERROR, 상세·입력·stack 없음. 알려진 조회 장애는 503 READ_FAILED, 확정 여부가 불명인 변경은 가능한 경우 503 RESULT_UNKNOWN 또는 소유 명세의 불명 코드다. 503 WRITE_FAILED는 실패 근거가 있을 때만 사용한다. 소유자가 따로 정의하지 않은 4xx에 임의의 업무 원인을 붙이지 않는다.
- **구형**. 격리된 05·06에는 기존 경로·소비자 변경이나 DB 이행이 없다. 엄격한 입력·필수 헤더·오류 형식을 구 경로에 바로 적용하면 호환이 깨진다. 전환은 서버 호환 분기와 해당 adapter를 한 쌍으로 검증한 뒤 대상별로 연다. 실패 시 새 진입을 닫고 이미 송신된 명령은 원 계약으로 확인한다. 기존 경로 재제출로 되돌리지 않는다. 명시한 구 경로만 C05의 문자열·중첩 Nest error·허용된 domain detail·기존 410/409·422·일반 500을 읽는다. status 전용 판독을 허용한 기존 소비자는 그 범위만 유지한다. 신형 검증 실패를 옛 넓은 DTO로 재해석하지 않는다. 신규 필드·status·헤더·전환 신호를 모르는 서버로 신형 요청을 보내지 않는다. 기존 filter의 고정 InternalServerError, AUTH의 장치·제한 자격·공급자 코드, SETTINGS-12의 ValidationError와 도메인별 403을 신규 기본값으로 재명명하지 않는다.
- **관측**. `onehand.http.completed`(정상 log), `onehand.http.rejected`(형식·인증·인가·제한 구분 warn), `onehand.http.failed`(내부·불명 error), `onehand.http.interrupted`(전송 중단 warn)을 종료별 하나만 남긴다. 종료와 연결 닫힘이 겹쳐도 중복 기록하지 않는다. C09의 소유 업무 사건과 별개로 전송 종료가 사용자 수신을 증명하지 않는다. [ApplicationLogger](../../../../BE/src/shared/application/ports/application-logger.port.ts)는 log/warn/error로 제한된다. info는 log, debug 전용 진단은 포트 지원 전 생략하고 error의 trace에는 원문을 전달하지 않는다.
- eventKey·서버 requestId·고정 module/경로 코드·method·실제로 정해진 status·허용 code·단계·경과 ms·판정된 효과만 구조화한다. 신뢰한 내부 ID가 꼭 필요한 소유 기록은 C09를 따른다. 원 URL/Referer·path 값·검색·모든 헤더 덤프·쿠키·키·비교값·입력·응답·메일·파일·금융·proof·SQL·오류 객체와 stack은 프록시부터 Nest logger, 브라우저 콘솔·분석·APM까지 제외한다. 미등록 경로는 고정 분류만 기록한다. 진단 실패로 재실행하지 않는다. 필수 보안 이력 실패는 해당 전이 전체를 되돌린다.

<a id="b04-user"></a>
### 7-06 · User 전송과 화면 수명

**현재 경계**. [AppProviders](../../../../FE/user-web/src/app/providers/app-providers.tsx)는 메모리 runtime을 조립한다. [QueryScope](../../../../FE/user-web/src/app/providers/query-scope.tsx)의 재시도 비활성화·종료 정리와 [방문 확인](../../../../FE/user-web/src/features/preview/hooks/use-preview-visit.ts)은 재사용 근거다. HTTP 연결·세대 간 회전·저장 영속성의 검증 근거로 확대하지 않는다.

1. **조립**. 기존 미리보기는 앱 조립부에서 명시한 mock으로 유지한다. 새 조립부 입력은 `mock` 또는 `live` 한 가지다. 누락·빈 값·기타 값, live의 신뢰 대상·확정 계약·decoder 부재는 구성 오류로 해당 전송을 시작하지 않는다. 06의 live 경계는 격리 시험에서 주입해 검증한다. 공개 빌드의 실행 모드 선택이나 업무망 연결은 열지 않는다. mock 실패로 실서버를 호출하거나 live 실패를 목 저장으로 처리하지 않는다. 모드별 provider·QueryClient·세대·원본을 분리한다.
2. **호출**. feature가 사용자 의도·방문·원본 의존 관계와 입력을 소유한다. 업무 adapter가 명시된 분기의 wire 값을 생성하고 응답을 검증해 화면 모델로 바꾼다. 공통 client는 고정 대상과 전송 옵션, 한 번의 fetch, 바이트 판독·오류 정규화와 취소 전달만 맡는다. 반환값이 ID와 판뿐이면 필요한 읽기를 별도로 요청한다. 목의 전체 상태를 요구하거나 빈 필드로 전체 캐시를 덮지 않는다.
3. **전송별 결과**. 유효한 성공은 해당 status의 DTO 또는 무본문 완료다. 실패는 C05의 FE 내부 값 `TransportFailure`로 전달한다. `HttpErrorResponse`와 구분하며 응답에 wrapper나 판별 필드를 추가하지 않는다. `kind`는 configuration(구성), input(전송 전 검증), aborted(명시 취소), timeout(시한), network(도달/응답 불가), protocol(기대한 형식 불일치), http(검증된 오류) 중 하나다. `safeCode`는 검증된 업무 코드 또는 해당 kind의 고정 분류, `retryable`은 boolean(기본 false), `commitState`는 아래 셋 중 하나가 필수다. `field`는 해당 입력명, `requestId`는 읽을 수 있는 단일 정상 UUID일 때만 포함한다. 선택값 부재는 생략한다. 선택한 분기가 허용한 상세(LEDGER-11의 우선 오류 집합 등)는 전용 adapter가 검증한 뒤 해당 입력 화면에만 돌려준다. 원문 message·HTML·미지 code·헤더를 화면 상태로 복사하지 않는다.
4. **판독**. HTTP status를 먼저 대조하고 필수 헤더·media type·본문 길이와 DTO를 확인한다. 응답을 한 번만 소비한다. 상태가 노출되지 않은 CORS 실패는 network, 200 HTML·빈 필수 JSON·잘못된 형식·명령 대상이 다른 정상 JSON·미등록 status/code는 protocol이다. 같은 code가 여러 status에 쓰여도 먼저 실제 HTTP 번호와 해당 시도의 자격을 adapter가 대조한다. 본문 판독에 실패해도 이미 관찰한 401/403이나 대상 은닉 404를 잃지 않는다. 현재 문맥·시도에 해당하는 민감 표시를 닫고 재검사하되, 손상된 오류에서 갱신·재개 허가를 얻지 않는다. 사용자에게 보여 줄 원인을 추정하지 않는다.
5. **수명**. 조회는 Query signal, 호출자·방문/문맥 신호, 전송별 timeout 중 최초 종료 이유를 기록한다. 호출 시작 시 설정된 유한한 양의 ms로 단조 시계의 종료 시각을 정한다. body 판독과 파싱 뒤 채택 직전까지 잔여를 다시 확인한다. 동기 파싱 중 타이머 실행이 늦어져도 시한이 지난 결과를 채택하지 않는다. 브라우저의 예산은 서버의 수신 시각이나 DB 예산을 바꾸지 않는다. 이미 종료됐으면 fetch 0회다. 시작 후 중단은 응답 body 읽기까지 전파한다. 응답 한도는 성공·오류 모두 실제 판독 바이트로 검사한다. Content-Length만 믿지 않고 누락·압축 응답도 한도를 넘는 즉시 중단한다. 매체 불일치·초과·완결된 잘못된 내용은 protocol, 수신 중 연결 유실은 network다. 먼저 발생한 취소·시한은 각각 aborted·timeout으로 유지한다. 완료·실패·취소마다 타이머·구독·reader를 정리한다. 읽기 실패·권한 상실·선택 취소와 효과 판정을 독립시킨다. 저장 시도와 원 결과 확인은 동일 방문에 묶여 소멸하는 조회 캐시에서 분리한다. 해제된 화면은 현재 권한에 맞는 후속 무효화 외 새 화면에 영향을 주지 않는다.

| 처리 사실 | 해당 단계의 commitState와 복귀 |
| --- | --- |
| 전송 전 차단, 효과 없는 읽기 실패, 업무가 그 단계의 미적용을 명시적으로 보증 | 미확정. 현재 입력을 유지하고 오류를 보정한다. 선행 확정·다른 진행 명령은 별도다 |
| 변경 송신 뒤 미적용 증명 없이 network·timeout·aborted·protocol·4xx·5xx, 진행 중 또는 결과 불명 | 변경은 불명. 취소·오류 status·미관측으로 실패를 확정하지 않는다. 원 의도별 확인/대사만 연다. 다른 시도의 충돌·검증 거절로 먼저 보낸 시도의 결과를 변경하지 않는다. |
| 검증된 성공 또는 권한 있는 원 결과 확인 | 확정된 단계만 보존한다. 202는 접수·관찰까지만 인정하고 원 효과가 진행 중이면 계속 불명이다. 204는 해당 명령 완료다. 200 결과 조회가 unobserved·pending이면 읽기만 성공하고 원 효과는 계속 불명이다. 원 결과 확인 자체의 오류도 최초 효과를 미적용으로 바꾸지 않는다. 후속 GET의 실패는 읽기만 Retry한다. 화면 적용 시점에 권한이 사라지면 과거 결과 표시도 닫는다 |

실행 가능성은 method 대신 소유 분기로 결정한다. 예컨대 TEAM-05 result의 409 OPERATION_PENDING은 확인 실패이며 원 회수는 계속 불명이다. 204를 검증한 다음의 조회 장애는 최초 회수를 되돌리지 않는다. `retryable`을 생략한 오류도 개별 명세가 허용하는 별도의 안전한 조회를 막지 않는다.

**Retry와 세대**. 공통 client·interceptor·Query·proxy의 자동 재전송은 허용하지 않는다. retryable은 현재 주체가 재시도할 수 있는 **해당 단계**의 안내다. 개별 명세가 허용하고 현재 문맥이 유효할 때만 읽기 Retry나 명시 재개를 연다. 한 번의 앱 세션 만료에 여러 요청이 겹치면 후속 세션 소유자만 같은 계정·기기·세션·로그인 세대에서 진행 중인 동일 회전 하나를 기다리게 할 수 있다. 요청에 쓴 access 자격의 발급 차례를 로그인 세대와 별도로 대조한다. 이미 교체된 자격의 늦은 401로 회전을 다시 시작하거나 새 자격을 정리하지 않는다. 토큰 원문을 비교 표지나 Query key로 남기지 않는다. 같은 로그인 세대의 정상 회전 전 송신한 변경은 효과를 따로 확인한다. 회전 성공 뒤에도 원 요청을 되쏘지 않는다. 유효한 현재 읽기만 새로 시작할 수 있다. 두 번째 401·회전 실패·결과 불명은 반복하지 않고 자격 확인으로 복귀한다. 공개·제한·외부 bearer·Admin 오류는 User refresh를 부르지 않는다. 회전 전 응답이 갱신 토큰을 덮거나 이전 401이 새 세션을 닫지 않게 한다. Abort나 JS의 결과 무시는 브라우저의 Set-Cookie 반영을 막지 못한다. 한 번의 fetch 호출은 [하위 전송 횟수](https://fetch.spec.whatwg.org/#http-network-or-cache-fetch)나 서버의 단일 적용을 증명하지 않는다. 수신 측의 중복 검사를 유지한다. 실제 세대 쿠키·탭 조정은 [AUTH](AUTH_API.md#browser-context) 전환 선행이다.

**원 결과**. 새 로그인·재가입·권한 회수 후 복귀는 옛 실행권을 복원하지 않는다. 원 키·서버 ID·원문이 남은 범위에서 현재 인가를 다시 받는다. 조회 전용 목적이 명시된 경우에만 비소모 확인한다. 이때 TEAM의 result처럼 method와 경로가 같아도 분기별로 실행 가능성을 판단한다. unobserved 직후 지연 도착, BOUND/PENDING, 시한 종료, 보존 종료·증거 유실을 구별한다. 같은 키 재제출도 실행을 일으킬 수 있다. 종료·대체 또는 허용된 재개에 필요한 원 입력·키·자격·기한이 없으면 자동 복제·새 키 발급을 막고 현재 상태 확인과 소유 업무의 안전한 복귀만 제공한다.

<a id="b04-tests"></a>
### 공유 · 연결 표본과 구현 후 필수 시험

**통과 순서**. 05의 단위·HTTP 통합과 관련 선행 회귀를 먼저 수행하고 격리 경로의 성공·거절·종료 증거를 기록한다. 필수 시험이 실패하거나 미실행이면 06을 시작하지 않는다. 06은 단위·화면과 두 행의 연결을 검증한다. 아래 업무는 격리 표본으로만 대입하고 실제 업무 경로 전환·배포 환경의 시험은 분리한다.

아래는 **설계 표본**이다. 업무용 새 경로·실자격·운영값을 만들지 않는다. 허용 User Origin은 예시 `https://app.example.test`, Content-Type은 JSON 본문이 있을 때 application/json이다. 매 시도에 신뢰 경계가 독립된 X-Request-Id를 반환한다. 자격은 종류만 표기한다.

- 독립 읽기 `GET /api/auth/providers`, omit, query·body·자격 없음 → 200 `{"providers":[{"provider":"google","label":"Google","enabled":true,"status":"enabled","displayOrder":1}]}`. X-Request-Id가 읽히지 않아도 유효한 본문은 채택한다. 독립 로그아웃 `POST /api/auth/logout`, App Bearer·Origin·include, body와 의도 키 없음 → 201 `{"success":true}`. 이 응답으로 다른 세대의 로그아웃을 추정하지 않는다.
- 독립 접수 `POST /api/auth/password-resets`, Origin·omit·Idempotency-Key `81000000-0000-4000-8000-000000000001`, CAPTCHA 미채택 표본 `{"email":"member@example.test"}` → 202 `{"status":"accepted","nextAction":"check-instructions"}`. 메일 수신·주소 존재를 보증하지 않는다. CAPTCHA 채택 시에는 위 입력만으로 제출하지 않는다.
- [서비스 삭제](SERVICE_API.md#api-service-05) 표본에서 W=`10000000-0000-4000-8000-000000000001`, X-Workspace-Membership=`20000000-0000-4000-8000-000000000002`, X-Membership-Revision=`3`, S=`30000000-0000-4000-8000-000000000003`, K=`90000000-0000-4000-8000-000000000009`다. 현재 Owner·같은 App Bearer·허용 Origin·omit을 전제로 아래 W와 S를 실제 UUID로 치환한다. 소속 판 3과 서비스 기대판 1은 다르다.

| 같은 의도의 분기 | 요청과 실제 판정 |
| --- | --- |
| 정상 | `DELETE /api/workspaces/W/services/S?expectedRevision=1`, Idempotency-Key K, 무본문 → 204 무본문. 이어진 `GET /api/workspaces/W/services?view=library`(결과·쓰기 키 없음)가 503 `{"statusCode":503,"error":"READ_FAILED","retryable":true}`이면 원 종료를 유지하고 목록만 다시 읽는다 |
| 같은 정상 처리에서 응답만 유실한 대안 | DELETE는 한 번이다. 화면은 불명으로 둔다. `GET /api/workspaces/W/services?view=result`, X-Service-Result K, 쓰기 키·body 없음 → 200 `{"view":"result","state":"applied","operation":"delete","canResume":false,"result":{"id":"30000000-0000-4000-8000-000000000003"}}`. 종료 원 결과만 확정한다. 확인 요청 자체가 실패하면 그 확인만 Retry한다 |
| 원 요청이 서버에 늦게 도착한 대안 | 아직 서버 도착 전인 K를 같은 결과 GET으로 읽으면 200 `{"view":"result","state":"unobserved","operation":null,"canResume":false,"result":null}`이다. 새 DELETE를 만들지 않는다. 원 요청이 뒤늦게 한 번만 적용되면 다음 확인은 위 applied와 같은 S를 가리킨다 |
| 별도 입력 거절 | `expectedRevision=1&%65xpectedRevision=2`는 중복이므로 400 `{"statusCode":400,"error":"VALIDATION_FAILED","retryable":false}`. 업무 진입 0회다. 이는 위 성공 이후 추가 삭제가 아니다 |

| 구현 뒤 검증 주체 | 대입과 통과 기준 |
| --- | --- |
| 05 단위 | 신뢰 UUID·브라우저 UUID·중복/병합·민감값 충돌, 허용/미허용 Origin과 경로별 사전 요청, AUTH-05의 쿠키 부재와 출처 오류 동시 입력, 자격 혼입, GET/DELETE 공백, `{"v":1,"\u0076":2}`·중첩 중복·위험 키·잘못된 UTF-8·정수 손실·null/누락/false/0. 첫 오류와 호출 0회, raw·토큰·파일·예외 원문 로그 0건을 확인한다 |
| 05 HTTP 통합 | 격리된 Nest 시험에서 실제 parser 전후·Guard·pipe·필터 순서, 잘못된 JSON의 ID·허용 출처 오류 노출, 204 무본문, 전송 시작 후 예외, 분할 한도 N−1/N/N+1과 연결 종료를 대조한다. 이름 목록 없는 OPTIONS·사전 허용 후 실제 분기 혼입·인증 실패와 출처 오류의 조합·자동 HEAD·필수 0바이트와 매체 누락·ID 중복을 확인한다. 전환 제외 경로의 POST 201·기존 오류·profile·Admin·빈 객체 허용과 충돌하지 않아야 한다 |
| 06 단위·화면 | 모드 누락·대상 변경·redirect·CORS 실패·HTML·빈 본문·깨진 DTO·부분 성공·필수 노출 헤더 부재, 오류 본문 초과·파싱 도중 기한 소진·취소 순서 교환, 재진입·뒤로/앞으로·같은 키 재생성·탭 복원·언어·IME·초점과 [오프라인 대기·구독 해제](../../FE-TODO/README.md#b04-screen)를 시험한다. 전송 수·적용 수·캐시·초안·알림·최종 busy를 각각 확인한다 |
| 연결 | 합성 응답과 격리 transport에서 위 성공/응답 유실/후속 읽기 실패를 대조한다. 동시 401 두 건, 회전 성공·실패·성공 후 늦은 구 자격의 401, 중간 logout·재가입 시 자동 쓰기 재송신 0회. 조회 A → 변경 송신 → 조회 B → 확정 → 조회 C → B/A 역순 도착에서 C만 현재로 채택한다. TEAM result의 204와 미관찰 409, 장부 결과의 operation 유무, FORM-12 advance에 L 재발급 금지, ASSET-02 길이 불일치도 대조한다. 업무 전환 때 실제 브라우저·서버·프록시에서 credential·CORS·쿠키·캐시·서비스 워커까지 재검증한다 |
| 선행 회귀 | B01의 주체·단일 예산·일반 호출 격리, B02의 실제 역할·최종 대기·rollback·commit 불명, B03의 증거·독립 대조·정리 거절 시험을 유지한다. HTTP 시험으로 실제 DB 권한을 입증하지 않는다. 기존 DB를 사용하지 않고 선행 격리 절차와 전용 자원 조건이 충족될 때만 수행한다 |
