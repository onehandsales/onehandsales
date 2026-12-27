# FORM API · 내부 작성·게시·공유 상세와 공개·응답 윤곽

2026-12-27 KST · **draft** · [01~06 별도 검토·보완 완료](#internal) · [검토 기록](../../EXECUTION_PLAN.md#stage5-21-review-20261227) · [07~11 윤곽 / 5-22 미착수](#public-outline)

2026-12-17 KST · 4단계 윤곽 별도 검토·보완 완료 이력 유지

책임 후보: Forms application; Client/Project/Assets/메일 port. 데이터 객체: [D10](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-FORM-01](#api-form-01) | 폼 목록·상세·공유 선택지 | `GET /api/workspaces/:workspaceId/forms` | 신규 |
| [API-FORM-02](#api-form-02) | 빈 폼·양식 복사 생성 | `POST /api/workspaces/:workspaceId/forms` | 신규 |
| [API-FORM-03](#api-form-03) | 폼 전체 질문 저장 | `PUT /api/workspaces/:workspaceId/forms/:formId/content` | 신규 |
| [API-FORM-04](#api-form-04) | 폼 표현·captcha 설정 저장 | `PUT /api/workspaces/:workspaceId/forms/:formId/settings` | 신규 |
| [API-FORM-05](#api-form-05) | 저장 내용·설정 게시 | `POST /api/workspaces/:workspaceId/forms/:formId/publications` | 신규 |
| [API-FORM-06](#api-form-06) | 폼 메일 공유 의도 | `POST /api/workspaces/:workspaceId/forms/:formId/shares` | 신규 |
| [API-FORM-07](#api-form-07) | 공개 폼 게시본 조회 | `GET /api/public/workspaces/:workspaceId/forms/:formId` | 신규 |
| [API-FORM-08](#api-form-08) | 공개 폼 응답 제출 | `POST /api/public/workspaces/:workspaceId/forms/:formId/responses` | 신규 |
| [API-FORM-09](#api-form-09) | 내부 응답 목록·상세 | `GET /api/workspaces/:workspaceId/forms/:formId/responses` | 신규 |
| [API-FORM-10](#api-form-10) | 응답 한 건 삭제 | `DELETE /api/workspaces/:workspaceId/forms/:formId/responses/:responseId` | 신규 |
| [API-FORM-11](#api-form-11) | 동일 공개 제출 의도의 접수 확인 | `GET /api/public/workspaces/:workspaceId/forms/:formId/submission-receipt` | 신규 |

<a id="internal"></a>
## 5-21 내부 계약 공통부

[DB 정본](../DB-SCHEMA/FORM.md) · [업무·품질 추적과 작성 중 보완](../../EXECUTION_PLAN.md#stage5-21-draft-20261227) · [기존 BE](../../EXISTING_BACKEND.md) · [5-4 접근](../DB-SCHEMA/WORKSPACE_TEAM.md)

아래 규칙과 각 절을 함께 적용한다. 기본 경로 B=`/api/workspaces/:workspaceId/forms`. W/F는 공간·폼, C/S/P/H/K는 내용·설정·게시·공유·명령이다. 현재 User Web 목은 메모리 전체를 읽는다. live는 Forms application이 조회 1개(목적별 DTO), 변경 5개를 조정한다. 한 번의 조회/변경에서 다른 모듈의 HTTP를 다시 호출하지 않는다. 신규 Admin API 없음.

| 현재 주체 | 허용 읽기 | 변경·경계 |
| --- | --- | --- |
| W의 활성 Owner O | N 전부, 공유용 게시 선택·현재 연락처, 특정 H의 접수 결과 | 02~06 O. 결과는 최초 M/A만. 프로젝트가 있으면 J도 매번 검사 |
| 비초대 일반 JOINED N | 전체 목록·저장 편집본·현재 게시 유무·링크/임베드, 허용된 건수/연결 요약 | 수정·폼 메일 선택지·수신 주소·본문·원 결과 금지. 미게시도 내부 읽기 가능 |
| 초대 Partner / Collaborator | J는 전체 / 선택 프로젝트뿐 | J만으로 N 영역에 들어오지 못한다. 프로젝트 하위 폼·건수·응답·메일도 제공하지 않는다 |
| 미가입·대기·만료·회수·정지, 플랫폼 ADMIN 단독 | 내부 불가 | 활성 User·W·JOINED M·동일인 A 한 명과 현재 자격 필수. 없음·복수·타 W 차단 |
| 익명/로그인 공개 방문자 | 07의 최신 게시 투영과 허용 파일만 | 제출은 08의 별도 제한 문맥. 공개 경로로 편집·응답·공유 이력 접근 불가 |
| 외부 처리자/대사자 | [H의 단일 실행·증거 확인](../DB-SCHEMA/FORM.md#share)에 필요한 범위 | App bearer 대리 사용 금지. 메일 작업자에게 전체 폼·연락처·답변 권한 없음 |

### 공통 전송·처리

- 모든 path ID, 영속 ID와 하위 참조는 canonical UUID 문자열, client 키·의도 키는 난수 UUID v4. 카탈로그 ID는 별도 문자열. R은 JSON 정수 0..2147483647, V는 양의 R, t는 UTC ISO 8601 밀리초 Z. 표·예시의 필드는 별도 선택 표시가 없으면 전부 필수, 명시한 null만 허용한다. 불리언 false·정수 0·빈 배열·공란을 누락으로 간주하지 않는다.
- 매 요청 Authorization Bearer(App), X-Workspace-Membership ID, X-Membership-Revision 십진 R 필수, X-Request-Id는 선택 UUID 추적용이다. 이 추적 ID만 누락·부적합 시 서버가 발급한다. 02~06만 Idempotency-Key 필수, 01 result만 X-Form-Result 필수. 단일 값 외 중복·쉼표 병합·교차 헤더 금지. URL·쿠키에 제출 키 금지. credential 없는 허용 User Web origin OPTIONS에서 GET/POST/PUT, 위 헤더와 Content-Type을 허용하고 X-Request-Id만 응답 추적용 노출한다. 02~06의 누락·미허용 Origin은 403 FORBIDDEN, 01 동일 출처 GET의 Origin 부재로 인증을 대신하지 않는다. 업무 fetch credentials omit, refresh는 [인증 전용](AUTH_API.md) 쿠키·Origin/CSRF 검사 경로로 분리한다. Cache-Control private, no-store, 공유 캐시·서비스워커 저장 금지.
- 01만 query, body 없음. 변경은 query 없음, application/json UTF8 객체 하나. [요청 예산](../DB-SCHEMA/FORM.md#publication)·깊이·배열 수와 중복 JSON 키를 raw 단계에서 검사한다. 알려지지 않은 필드·중복 query·타입 강제 변환·경로 혼입·NUL·고립 surrogate·잘못된 인코딩 거절. 일반 문구는 UTF-16 code unit 원 길이로 계산(한글/일본어 보통 1, 이모지 보통 2, 결합문자는 각 단위, CRLF 2). 명시한 비공백 판정에만 ECMAScript trim. 저장과 지문은 외곽·내부 공백·줄바꿈·탭·대소문자·조합 원문 유지. 이름·제목도 텍스트로 escape하고 메일 헤더에 삽입하지 않는다.
- guard가 인증·공간을 검증하고 DTO/pipe가 중첩 필드·사전 타입을 검증한다. Controller는 path/header/query/body 매핑, application은 [TransactionManager와 결정 순서](../DB-SCHEMA/FORM.md#transactions), domain은 질문·표현·게시 전이, infrastructure adapter는 Prisma·매개변수화 SQL·외부 port를 맡는다. FE·백엔드 공용 Prisma 객체 직렬화, 모듈 간 직접 repository 접근 금지.
- 02~06 공통 T1·T2와 원 결과 우선 규칙은 [K](../DB-SCHEMA/FORM.md#commands). 02·03·04·06에만 선택 `replaceIntent:UUIDv4` 한 개를 body에 허용한다. 기존 BOUND를 같은 대상·명령·기대값·실행 세대에서 다른 유효 입력으로 교체할 때만 기존 키를 넣고 새 제출 키를 쓴다. 누락은 독립 명령. 최초 키와 같거나 null이면 400, 기존 키와 동일 본문을 대체로 보내거나 이전 상태 불가·경합이면 409 STATE_CONFLICT. 재시도는 대체 값까지 원문 유지. APPLIED는 최초 HTTP status·DTO 그대로, CLOSED는 409 STATE_CONFLICT로 01 result 확인. BOUND 재개는 현재 실행권과 원 입력 모두 필요하다.

### 요청·성공 필드 대응

아래 DTO와 각 절의 값 표가 한 계약이다. 경로의 :workspaceId는 전부 필수, :formId는 03~06 필수다. 요청에 응답 필드를 역으로 받지 않는다. 01은 Body 없음, 나머지는 JSON body 필수. 이 6개 API의 성공은 모두 JSON body와 X-Request-Id가 있고 Set-Cookie·세션 갱신은 없다. Page 외 정렬·검색·내보내기 없음.

| API · Request / Response | 요청 위치·필드 | 성공 필드·출처와 사용 |
| --- | --- | --- |
| 01 FormQuery / FormRead | query view별 표. result만 전용 헤더 | 200 view와 해당 분기만. Page total은 전체 건수, 건수는 0 이상 JSON 안전 정수. 표시명·email·경로는 문자열, 표시하지 않는 분기에 넣지 않는다 |
| 02 FormCreate / FormCreated | body templateId:글 또는 null, 복사만 templateVersion:V | 201 formId:ID, contentRevision:R, settingsRevision:R. 새 ID로 편집 진입 |
| 03 FormContentPut / FormContentSaved | body 기대 R, 전체 내용, 제거 집합과 하위 키는 03 표 | 200 formId:ID, contentRevision:R, questionIds·optionIds는 03 표의 신규 키와 영속 ID 쌍. 최대 100/5000, 각 키 한 번 |
| 04 FormSettingsPut / FormSettingsSaved | body 기대 R와 전체 표시값은 04 및 설정 사전 | 200 formId:ID, settingsRevision:R. 당시 S 확인 |
| 05 FormPublish / FormPublished | body expectedContentRevision:R, expectedSettingsRevision:R | 200 formId:ID와 Pub 5필드. 두 출처와 현재 게시 비교 |
| 06 FormShareCreate / FormAccepted | body 06의 대상·관찰값·메시지 | 202 formId:ID, shareId:ID, publishedVersion:V, acceptedAt:t. H 조회용 |
| 01 result · FormResult | X-Form-Result:UUID v4. 원 body 없음 | 200 view=result, state 문자열. unobserved는 추가 없음, bound는 operation·canResume:boolean·executeUntil:t, closed는 operation·superseded:boolean, applied는 operation·result:해당 명령 성공 DTO |

일반 01은 mock의 전체 배열을 폐기하고 위 목적별 요청으로 바꾼다. 요청 순서는 middleware의 추적·raw 제한→App guard/주체 resolver→전역 ValidationPipe와 DTO·파라미터 pipe→controller→application의 실제 범위 인가다. guard 실패 시 업무 실행 없음. 02~06의 업무 실패는 필수 이력 실패까지 같은 확정 구간을 되돌린다. 02~05는 외부 효과가 없어 outbox가 없고 06만 H가 후속 처리 원본이다.

### 오류·관측·구현 인계

| 적용·HTTP error | 반환 및 복귀 |
| --- | --- |
| 전부 400 VALIDATION_FAILED / INVALID_RELATION | 형식·조건부 누락/금지·같은 허용 범위 안 잘못된 조합. 안전한 field만 표시. 첫 오류로 이동 |
| 전부 401 AUTH_REQUIRED/SESSION_EXPIRED, 403 FORBIDDEN, 404 NOT_FOUND | 로그인/권한 복귀. 타 공간·감춘 부모/하위 ID·다른 폼 공유는 404. 409 REVISION_CONFLICT 소속 판본 불일치는 NAV-01부터 다시 확인 |
| 변경 409 REVISION_CONFLICT / STATE_CONFLICT | 기대값·승인 경로·상태·원본·파일·수신자 변경. 새 값 재조회·재확인까지 입력 보존. 자동 덮어쓰기 금지 |
| 변경 및 결과 확인 409 OPERATION_PENDING, 변경 409 IDEMPOTENCY_MISMATCH, 변경/확인 410 RESULT_EXPIRED | 잠금 중 원 키 확인, 다른 결합은 거절. 기한 경과 후 재생성 금지 |
| 변경 413 PAYLOAD_TOO_LARGE, 415 UNSUPPORTED_MEDIA_TYPE. 전부 429 RATE_LIMITED | 초안 유지. 파일 전송 오류는 ASSET-01 자체 413/415 사용. 제한이 풀려도 자동 변경 금지 |
| 503 READ_FAILED / WRITE_FAILED / RESULT_UNKNOWN, 503 EXTERNAL_UNAVAILABLE, 500 INTERNAL_ERROR | 읽기 실패, 확실한 rollback, commit/원 결과 불명을 구분한다. 06 승인 경로 사용 불가는 접수 전 중단한다. 접수 후 공급자 실패는 H 상태다 |

[공통 C05](COMMON.md#errors)의 statusCode·error와 선택 message/field/retryable만 사용한다. 예를 들어 `{"statusCode":409,"error":"REVISION_CONFLICT","retryable":false}`. 신규 code의 filter 매핑·Nest/DomainError·네트워크 예외 분리 필요. API별 event key는 아래 동작명으로 `onehand.form.{동작}.{succeeded|failed|replayed}`, GET에는 replayed 없음. 별도 share.dispatch와 share.reconcile에도 같은 성공/실패 분류. 성공·재생 info, 입력 debug, 권한·충돌·제한 warn, 내부/불명 error. logger port에 requestId·작업·허용 내부 문맥·안전한 상태와 소요시간만 남긴다. 원 URL/query·본문·검색어·메시지·링크·수신자·파일명·쿠키·모든 자격·의도/결과와 replaceIntent·지문·공급자 원문은 오류·APM·프록시까지 제거한다. 필수 변경 이력(W/M/A, 대상, 전후 판본, 결과, 시각)과 거절 보안 이력은 구분한다.

BE class/interface 위 `// 역할 :`, controller method 위 `// API :`, 내부 함수·mapper 위 `// 기능 :`를 데코레이터보다 먼저 한글로 쓴다. FE 변경 component·hook·handler·adapter·명명 함수 위 `// 기능 :` 한 문장, 복합 단계 번호와 의도·실패 경계 주석. [DB 사전](../DB-SCHEMA/FORM.md#model)의 한글 설명과 Prisma·SQL COMMENT 일치 검사는 구현 인계 사항이다.

<a id="api-form-01"></a>
## API-FORM-01 — 폼 목록·상세·공유 선택지

- **연결 요구·관계:** [REQ-FRM-001](../../FUNCTIONAL_SPEC.md#fn-req-frm-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-001) · [REQ-FRM-002](../../FUNCTIONAL_SPEC.md#fn-req-frm-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-002) · [REQ-FRM-003](../../FUNCTIONAL_SPEC.md#fn-req-frm-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-003) · [REQ-FRM-004](../../FUNCTIONAL_SPEC.md#fn-req-frm-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-004) · [REQ-FRM-005](../../FUNCTIONAL_SPEC.md#fn-req-frm-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-005) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003)

- **HTTP·접근:** `GET /api/workspaces/:workspaceId/forms` · N 또는 아래 O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

**조회 책임·요청**. 동작 list. GET B?view=아래 값. 하나만 필수, 각 행의 추가 query 외 전부 금지. formId·clientId·projectId·shareId는 ID. 목록형 Page는 `{view,items:해당 행[],total:0 이상 안전 정수,page,pageSize}`. 선택 query page(기본 1, 양의 R)와 pageSize(기본 50, 1..100)만 공통 허용. 십진 정수 한 개씩, 범위 밖 페이지는 원 total과 빈 items. 정렬 방향·임의 열 입력 없음. scope 관련 ID는 UUID이고 공유 상태·view는 각 표에 한정된 문자열이다. 200 정상 응답은 다음과 같다.

| view·추가 조건 | 소비자·권한 | items 한 건 또는 단건 전체 |
| --- | --- | --- |
| list · Page, q 선택 | /app/forms 최초·검색 N | {formId,title:글,createdAt:t,questionCount:R,responseCount:건수}. 현재 C, 생성 시각·ID 오름차순 |
| detail · formId 필수, projectId 선택 | 편집/설정·확인·저장 후 N. 프로젝트 출발이면 J와 명시 연결도 확인 | {view,formId,contentRevision:R,settingsRevision:R,content,settings,published:Pub 또는 null}. 읽기 전용은 아래 파일 축소 투영, 명령 권한은 별도 |
| publishedChoice · Page | 고객 탭에서 공유 시작 O | {formId,title:현재 C 제목,publishedVersion:V}. P가 있는 F 전체, 응답 0건 포함. 생성 시각·ID 오름차순 |
| client · clientId 필수, Page | 고객 상세 Forms 탭 N+해당 고객 | {clientId,formId,responseId,title:제출 당시 제목,displayName:제출 표시명}. 제출 시각·ID 오름차순 |
| project · projectId 필수, Page | 프로젝트 개요 N+J | {projectId,formId,title:현재 C 제목,createdAt:t,responseCount:해당 프로젝트 건수}. 생성 시각·ID 오름차순 |
| share · formId와 shareId 필수 | 확정 직후·전달 결과 재확인 O+H의 J(있으면) | {view,formId,shareId,publishedVersion:V,acceptedAt:t,email:당시 주소,deliveryStatus,publicPath:서버 상대 경로}. 지정한 한 건만, 메시지·전체 주소록·외부 ID 없음 |
| result · query 추가 없음 | 원 키 결과 복구 O+K 귀속 | [아래 분기](#results). 목록·관리 결과와 병합하지 않는다 |

- content는 03의 title·description·questions. 각 질문은 questionId, type, title, description, required, options[{optionId,label}], attachment:O는 AssetRef, 비Owner는 {displayName:안전한 문자열}, 파일 없으면 양쪽 null. settings는 04의 14개 값 중 backgroundAssetId/ logoAssetId 대신 background/ logo에 각각 [AssetRef](ASSET_API.md) 또는 null. `Pub={publicationId:ID,publishedVersion:V,sourceContentRevision:R,sourceSettingsRevision:R,publishedAt:t}`. P 없음만 null. 비Owner의 숨겨진 logo는 항상 null로 투영한다. O는 재편집할 기존 logo 메타데이터를 보존한다. 이 응답은 권한에 따라 다르며 읽기 전용 값을 저장 원본으로 승격하지 않는다. 질문의 download 버튼은 비활성 이름 표시, 02 바이트 요청 없음. 현재 편집 표현 이미지는 별도 ASSET-02다. FormLogo의 로컬 URL 생성 시점을 모방해 숨김 파일을 미리 열지 않는다. O의 숨긴 로고는 편집에서 다시 표시할 때만 이미지 요청한다. 폼 상세에서 응답·수신자·전체 게시 이력을 읽지 않는다.
- list의 q는 원 문자열 생략/trim 공란이면 전체. formSearch와 같은 trim 후 locale 비의존 소문자 부분 일치, %와 _도 문자 그대로다. DB collation/ILIKE를 그대로 등치하지 않고 동일 Unicode 소문자 규격과 바인딩한 리터럴 비교를 확인한다. 긴 검색어는 유효 제목이 매치할 수 없는 경우 0건, 전송 한도 초과는 414 URI_TOO_LONG으로 축약 안내. URL의 formSearch는 현재 FE 공유 조건이다. live는 요청 URL·history에 민감어 잔존을 안내하고 외부 referrer·분석/접근 로그로 보내지 않는다. 언어 변경으로 검색·선택 ID를 바꾸지 않는다.
- 권한 집합과 전체 total 계산 후 페이지. 빈 목록과 검색 0건은 검색 전 같은 방문의 비필터 결과로 구별한다. 검색 URL 직접 진입·무효화 뒤 q가 있고 total=0이면 같은 view에서 q 없이 page=1,pageSize=1로 존재만 재확인한다. 두 요청 사이 변경은 새 조회로 갱신하며 실패하면 미등록으로 단정하지 않는다. 첫 페이지를 전체 선택지로 가정하지 않고 끝까지 탐색 가능하게 한다. 변경 감지 시 첫 페이지부터 재조회하고 누적 중 ID 중복 제거, 다른 페이지 사이 고정 snapshot을 보장하지 않는다. count는 SQL bigint를 안전 범위 검사 후 반환한다. 5-22의 Responses projection을 같은 읽기 문장에 조립한다. 1회 상세·공유와 페이지가 필요한 목록을 분리해 전체 JSON·응답 배열·페이지별 N+1을 피한다. 새 endpoint로 같은 W·인가·결과 처리를 반복할 필요가 없다.
- client는 명시적으로 그 고객에 귀속된 미삭제 응답만, 공개 입력 이름/주소 추정이나 공유만으로 생성하지 않는다. project는 같은 W에서 N+J로 허용한 H와 미삭제 응답을 각각 formId로 구한 UNION에 해당 프로젝트 응답만 먼저 집계해 LEFT JOIN한다. 접수된 H는 미발송·실패·불명이어도 남고 상태를 발송 완료로 표시하지 않는다. 마지막 응답 삭제 후 H가 있으면 0건 유지, 없으면 제외. list도 동일 권한의 미삭제 응답을 폼별 한 번만 센다. 질문·선택지·파일과 곱하지 않는다.
- share.deliveryStatus는 QUEUED/CLAIMED/SUBMITTING→pending, RECEIVED→accepted, SENT→sent, FAILED→failed, UNKNOWN→unknown, conflictAt이 있으면 상태에 우선해 unknown, LOOKUP은 기존 접수 근거가 있으면 accepted 아니면 unknown이다. 이 view의 email은 접수 후 확인 안내용이며 권한 상실 시 전체 결과를 지운다.

예시 W=11111111-1111-4111-8111-111111111111. 같은 폼을 생성·수정·게시한 뒤 프로젝트에 공유하고 한 건 제출된 시점이다. 아래 순서는 `?view=list&q=의뢰`(UTF8 URL 인코딩), `?view=detail&formId=22222222-1111-4111-8111-111111111111`, `?view=publishedChoice`, `?view=client&clientId=99999999-1111-4111-8111-111111111111`, `?view=project&projectId=bbbbbbbb-1111-4111-8111-111111111111`, `?view=share&formId=22222222-1111-4111-8111-111111111111&shareId=88888888-1111-4111-8111-111111111111`다.


```json
{"view":"list","items":[{"formId":"22222222-1111-4111-8111-111111111111","title":"의뢰서","createdAt":"2026-12-27T01:00:00.000Z","questionCount":1,"responseCount":1}],"total":1,"page":1,"pageSize":50}
```



```json
{"view":"detail","formId":"22222222-1111-4111-8111-111111111111","contentRevision":1,"settingsRevision":1,"content":{"title":"의뢰서","description":"","questions":[{"questionId":"33333333-1111-4111-8111-111111111111","type":"single","title":"채널","description":"","required":true,"options":[{"optionId":"44444444-1111-4111-8111-111111111111","label":"메일"}],"attachment":null}]},"settings":{"background":null,"coverPreset":false,"logo":null,"displayLogo":true,"logoAlignment":"center","titleAlignment":"left","submitAlignment":"center","font":"Arial","textColor":"#071b14","formColor":"#ffffff","pageColor":"#fafafa","submitColor":"#55aa2e","submitTextColor":"#ffffff","captcha":false},"published":{"publicationId":"77777777-1111-4111-8111-111111111111","publishedVersion":1,"sourceContentRevision":1,"sourceSettingsRevision":1,"publishedAt":"2026-12-27T01:10:00.000Z"}}
```



```json
{"view":"publishedChoice","items":[{"formId":"22222222-1111-4111-8111-111111111111","title":"의뢰서","publishedVersion":1}],"total":1,"page":1,"pageSize":50}
```



```json
{"view":"client","items":[{"clientId":"99999999-1111-4111-8111-111111111111","formId":"22222222-1111-4111-8111-111111111111","responseId":"cccccccc-1111-4111-8111-111111111111","title":"의뢰서","displayName":"김가람"}],"total":1,"page":1,"pageSize":50}
```



```json
{"view":"project","items":[{"projectId":"bbbbbbbb-1111-4111-8111-111111111111","formId":"22222222-1111-4111-8111-111111111111","title":"의뢰서","createdAt":"2026-12-27T01:00:00.000Z","responseCount":1}],"total":1,"page":1,"pageSize":50}
```



```json
{"view":"share","formId":"22222222-1111-4111-8111-111111111111","shareId":"88888888-1111-4111-8111-111111111111","publishedVersion":1,"acceptedAt":"2026-12-27T01:15:00.000Z","email":"contact@example.org","deliveryStatus":"sent","publicPath":"/f/11111111-1111-4111-8111-111111111111/22222222-1111-4111-8111-111111111111?share=88888888-1111-4111-8111-111111111111"}
```


<a id="results"></a>
### 원 결과와 후속 조회

GET B?view=result + X-Form-Result 한 개. 현재 O와 W/M/A·해당 폼·선택 프로젝트 접근 확인. 새 로그인도 같은 사람·원 소속의 최소 결과는 읽을 수 있다. 다른 Owner·재가입 M은 원 키 소유를 승계하지 않는다. 자기 범위에서 부재는 unobserved, 현재 권한 거절은 403/404. GET은 변경·마감·기한 연장·업무 이력 생성 없이 200으로 아래 중 하나만 보낸다. operation은 DB의 다섯 enum, result는 해당 최초 성공 body 전체다. 기한은 K의 서버 시각 기준이다.


```json
{"view":"result","state":"unobserved"}
```



```json
{"view":"result","state":"bound","operation":"SAVE_CONTENT","canResume":true,"executeUntil":"2026-12-27T01:05:00.000Z"}
```



```json
{"view":"result","state":"applied","operation":"SAVE_CONTENT","result":{"formId":"22222222-1111-4111-8111-111111111111","contentRevision":1,"questionIds":[{"clientQuestionKey":"55555555-1111-4111-8111-111111111111","questionId":"33333333-1111-4111-8111-111111111111"}],"optionIds":[{"questionId":"33333333-1111-4111-8111-111111111111","clientOptionKey":"66666666-1111-4111-8111-111111111111","optionId":"44444444-1111-4111-8111-111111111111"}]}}
```



```json
{"view":"result","state":"applied","operation":"SHARE","result":{"formId":"22222222-1111-4111-8111-111111111111","shareId":"88888888-1111-4111-8111-111111111111","publishedVersion":1,"acceptedAt":"2026-12-27T01:15:00.000Z"}}
```



```json
{"view":"result","state":"closed","operation":"SHARE","superseded":true}
```

실행 마감 이상이어도 BOUND는 bound·canResume=false다. closed는 실제 미적용 마감이 확정된 경우에만 보낸다. canResume은 마감 전 원 로그인 세대·M 판본·실행 자격 일치 시만 true, 실제 입력과 원본 상태는 재제출에서 다시 검사한다. 시간 예시는 시험용이다. 확인 기한 이상/RETIRED는 410, 키·백업·구 규격 손상은 503 RESULT_UNKNOWN. 잠금 대기는 409 OPERATION_PENDING으로 재확인. 결과 GET에는 비교할 본문이 없어 입력 불일치 409를 추측하지 않는다. [지연·교체·원 키 유실](../DB-SCHEMA/FORM.md#commands) 규칙을 지킨다. 01은 이력·업무 원본을 만들거나 수정하지 않는다.

- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [질문 타입/한도](<../../../../FE/user-web/src/features/forms/model/form-editing.ts>) · [설정/이미지 검증](<../../../../FE/user-web/src/features/forms/model/form-settings.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../../../FE/user-web/src/features/forms/model/form-sharing.ts>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>) · [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>)

<a id="api-form-02"></a>
## API-FORM-02 — 빈 폼·양식 복사 생성

- **연결 요구·관계:** [REQ-FRM-001](../../FUNCTIONAL_SPEC.md#fn-req-frm-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-001)

- **HTTP·접근:** `POST /api/workspaces/:workspaceId/forms` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

동작 create. POST B. Owner가 빈 폼 또는 미리 본 지원 템플릿을 명시 적용할 때만 호출한다. `templateId` 필수, null이면 빈 폼이고 templateVersion 금지. 문자열이면 정확히 지원하는 정적 키와 양수 templateVersion 필수. 누락·빈 ID·잘못된 형식 400, 카탈로그에 없거나 미지원·삭제·규격 불일치 409 STATE_CONFLICT. 201은 `{formId:ID,contentRevision:0,settingsRevision:0}`다.


```json
{"templateId":null}
```



```json
{"formId":"22222222-1111-4111-8111-111111111111","contentRevision":0,"settingsRevision":0}
```

별개 적용의 예시다.


```json
{"templateId":"form-template:graphic","templateVersion":1}
```



```json
{"formId":"dddddddd-1111-4111-8111-111111111111","contentRevision":0,"settingsRevision":0}
```

- [정적 자료](../../../../FE/user-web/src/features/forms/data/form-templates.ts)의 FE 미리보기와 서버의 같은 불변 manifest를 배포 시 대조한다. 카탈로그 배포자가 같은 templateId의 복사 값이나 표현 규격 변경마다 새 양의 판본을 부여한다. 삭제된 ID·판본 재사용 금지. 서버가 제목·설명·질문·선택지·required를 결정한다. FE 본문을 신뢰하거나 관리용 테이블을 만들지 않는다. 판 없는 ID만으로는 배포 중 다른 질문이 복사될 수 있다. 구 manifest는 영향받는 BOUND 기한 동안 보존, 철회·소실 시 무음 최신 대체 없이 선택 재확인. 이미 APPLIED면 원 결과 우선이다.
- 빈 폼은 Untitled Form, 설명 빈 문자열, 질문 [], coverPreset=false. 양식은 현재 Graphic Design Brief의 설명 및 long 3, multiple 2, single 1, upload 1, number 1, single 1 순서로 복사한다. 총 9개이며 선택지는 순서대로 11·7·1·6개다. format·budget·payment만 실제 필수다. 앞 세 개의 previewRequired 표시는 복사하지 않는다. coverPreset=true. 공통 나머지 [초기 설정](../DB-SCHEMA/FORM.md#model), published=null. 고정 성·이름·이메일은 편집 요소 수에 넣지 않는다.
- T2에서 F·모든 질문·옵션에 새 영속 ID를 배정하고 C/S와 이력·원 결과를 함께 만든다. 같은 키는 기존 F, 다른 키의 명시 적용은 독립 F다. 중간 실패 시 아무 폼도 남지 않는다. 선택 유지, 201 소실은 result, 성공 뒤 읽기 실패는 savedId로 detail만 다시 읽는다. 이후 편집 취소는 F 삭제가 아니다.

- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>)

<a id="api-form-03"></a>
## API-FORM-03 — 폼 전체 질문 저장

- **연결 요구·관계:** [REQ-FRM-002](../../FUNCTIONAL_SPEC.md#fn-req-frm-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-002)

- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/forms/:formId/content` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

동작 content. PUT B/:formId/content. O가 편집 탭 저장 시 완전한 01 detail에서 만든 다음 객체를 보낸다.

| 필수 값 | 계약 |
| --- | --- |
| expectedContentRevision, title, description | R, trim 비공백 원 길이 1..200, 원문 0..4000 |
| questions, removedQuestionIds | 전체 순서 배열 0..100, 명시 제거 기존 ID 집합 배열 0..100 |
| 질문 식별 | questionId:기존 ID 또는 clientQuestionKey:신규 UUID v4 중 정확히 하나 |
| type, title, description, required | 아래 enum, trim 비공백 원 길이 1..1000, 원문 0..4000, 참/거짓 |
| options, removedOptionIds, attachmentAssetId | 현재 순서 배열, 그 질문의 명시 제거 기존 옵션 ID 배열 0..50, download만 ID이고 나머지 null |
| 옵션 식별·문구 | optionId:기존 ID 또는 clientOptionKey:신규 UUID v4 중 정확히 하나와 label:trim 비공백 원 길이 1..500 |

<a id="types"></a>
### 편집·표시·공개 인계

모두 생성·타입 전환 가능하고 위 제목·설명 필수다. 보기는 [FormDocument](../../../../FE/user-web/src/features/forms/components/form-document.tsx)의 제출 불가 미리보기다. 아래 ‘선택’은 required를 true/false로 저장 가능하다는 뜻이다. 선택지 없음은 반드시 [], 파일 없음은 반드시 null이다. 03과 05는 같은 구조를 요구한다. 답변은 **해당 P에서의 ID·타입**만 기준으로 한다. 오른쪽은 [현재 검증](../../../../FE/user-web/src/features/forms/model/form-response.ts)을 5-22에 넘기는 조건이다.

| type · 실제 기본 명칭 | required | 선택지·제공 파일 | 보기와 답변의 최소 의미 |
| --- | --- | --- | --- |
| short · Short Text Question | 선택 | 없음 | 짧은 텍스트, 문자열 |
| long · Long Text Question | 선택 | 없음 | 여러 줄, 문자열 |
| number · Number Question | 선택 | 없음 | 수치 문자열. 부호·.5·1. 허용, 지수 금지, 유한·절댓값≤Number.MAX_SAFE_INTEGER. 0 유효 |
| single · Single Choice Question | 선택 | 1..50, 파일 없음 | 단일 선택, optionId 하나 |
| multiple · Multiple Choice Question | 선택 | 1..50, 파일 없음 | 복수 선택, 중복 없는 optionId 배열 |
| date · Date Select Question | 선택 | 없음 | 날짜, YYYY-MM-DD 실재 달력일 1900~9999. instant 변환 없음 |
| content · Custom Content | false | 없음 | 설명만, 답변 없음 |
| download · Files Download | false | 제공 파일 정확히 1, 옵션 없음 | 파일명·비활성 버튼, 공개 시만 제공. 답변 없음 |
| upload · Files Upload | 선택 | 없음 | 응답자 파일 입력, 제한 수신 한 건. 편집자 제공 파일 금지 |
| dropdown · Dropdown Question | 선택 | 1..50, 파일 없음 | 펼침 선택, optionId 하나 |
| rating · Star Rating | 선택 | 없음 | 별 다섯, 문자열 1~5 중 하나 |
| website · Website | 선택 | 없음 | URL 문자열, http/https와 hostname |
| phone · Phone Number | 선택 | 없음 | 숫자 최소 하나, ASCII 숫자·공백류·+·괄호·점·하이픈 문자열 |

일반 문자열 답변의 trim 후 4000 한도, 선택 응답의 공란, 표시 전용의 null·빈 문자열, upload의 비공백 원 파일명 200·답변 파일 범위, 고정 이름 각각 1..200·이메일 254와 미지 질문 차단은 5-22 재대조 대상이다. 폼 작성 원문 한도와 다르다. 별·파일·선택 질문에 임의 HTML이나 수식을 실행하지 않는다.

### 전체 교체와 응답

- 01 detail의 완전한 현재 규격을 이해한 adapter만 03을 열고 삭제 시 원 ID를 별도로 수집한다. 미완성 신규 행은 제거하거나 완성하기 전 저장하지 않는다. 저장 배열에서 빠진 기존 ID를 자동으로 삭제 목록에 넣지 않는다. 잠근 C의 모든 기존 질문 ID = 유지 ID와 명시 삭제 ID의 서로소 합집합, 남긴 질문별 기존 옵션도 동일하다. 질문 전체 삭제는 소속 옵션까지 포함한다. 신규 질문의 기존 옵션·삭제 옵션 금지. 전체 비우기도 정확한 제거 집합이 필요하다.
- 미지·타 폼·타 질문 ID, 중복·교차 사용, 기존과 신규 양쪽 또는 둘 다 없음, 선택/삭제 중복은 거절한다. 문법·배열 중복은 400 VALIDATION_FAILED, 같은 접근 범위의 잘못된 귀속·누락은 400 INVALID_RELATION, 접근 불가 ID는 은닉 404다. 신규 키는 요청 안에서 전체 유일, 영속 ID와 구별한다. 질문·선택지의 같은 문구는 허용한다. 앞/뒤 이동은 ID를 유지하며 첫/마지막 범위 밖 이동은 UI에서 막는다. 옵션 표시 순서는 배열 그대로이며 별도 이동 UI를 가정하지 않는다. 타입 변경은 같은 질문 ID, 선택형 간 기존 옵션 유지 가능, 새 선택형은 빈 한 줄 편집부터 시작한다. 비선택형 전환은 기존 옵션 명시 제거, download 이탈은 파일 연결 종료, 표시 전용으로 바꾸면 required=false.
- 요청 예시와 200 결과다. 결과의 questionIds와 optionIds는 **새 항목만** 입력 순서의 대응 배열로 반환한다. 없는 쪽도 []다. 신규 옵션의 부모는 최종 questionId다.


```json
{"expectedContentRevision":0,"title":"의뢰서","description":"","questions":[{"clientQuestionKey":"55555555-1111-4111-8111-111111111111","type":"single","title":"채널","description":"","required":true,"options":[{"clientOptionKey":"66666666-1111-4111-8111-111111111111","label":"메일"}],"removedOptionIds":[],"attachmentAssetId":null}],"removedQuestionIds":[]}
```



```json
{"formId":"22222222-1111-4111-8111-111111111111","contentRevision":1,"questionIds":[{"clientQuestionKey":"55555555-1111-4111-8111-111111111111","questionId":"33333333-1111-4111-8111-111111111111"}],"optionIds":[{"questionId":"33333333-1111-4111-8111-111111111111","clientOptionKey":"66666666-1111-4111-8111-111111111111","optionId":"44444444-1111-4111-8111-111111111111"}]}
```

별도 분기로 위 저장 뒤 기존 질문을 content로 전환하는 예다. 이 C2 분기를 적용하면 아래 05의 C1 요청은 충돌한다. 04~06과 01의 예시는 C1 주 경로다.


```json
{"expectedContentRevision":1,"title":"의뢰서","description":"","questions":[{"questionId":"33333333-1111-4111-8111-111111111111","type":"content","title":"안내","description":"","required":false,"options":[],"removedOptionIds":["44444444-1111-4111-8111-111111111111"],"attachmentAssetId":null}],"removedQuestionIds":[]}
```



```json
{"formId":"22222222-1111-4111-8111-111111111111","contentRevision":2,"questionIds":[],"optionIds":[]}
```

- 200은 formId, contentRevision=기대+1, questionIds[{clientQuestionKey,questionId}], optionIds[{questionId,clientOptionKey,optionId}]. T2에서 기존 판본과 모든 하위 관계 검사→신규 ID와 [파일 참조](../DB-SCHEMA/FORM.md#files) 확정→C 전체 교체·K·이력. 하나라도 실패하면 모두 rollback한다. 기존 attachmentAssetId 유지는 같은 슬롯만, 신규는 ASSET-01의 childId 또는 clientChildKey 대조. 409면 제거 집합을 새 원본에 자동 합치지 않는다. 성공 시 기존 목 접두 ID 검사는 live 영속 ID·별도 화면 키 매핑으로 바꾼다. 늦은 새 편집에도 같은 키만 치환하고 삭제한 신규 항목을 되살리지 않는다.

- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [질문 타입/한도](<../../../../FE/user-web/src/features/forms/model/form-editing.ts>)

<a id="api-form-04"></a>
## API-FORM-04 — 폼 표현·captcha 설정 저장

- **연결 요구·관계:** [REQ-FRM-003](../../FUNCTIONAL_SPEC.md#fn-req-frm-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-003)

- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/forms/:formId/settings` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

동작 settings. PUT B/:formId/settings. O의 설정 탭 독립 명시 저장. expectedSettingsRevision:R 및 [설정 사전](../DB-SCHEMA/FORM.md#model)의 14개 값 전체 필수. backgroundAssetId·logoAssetId는 해당 슬롯 원본 ID 또는 해제 null, coverPreset·displayLogo·captcha는 각각 boolean, 세 Alignment는 left/center/right, font는 Arial, 색 다섯은 정확한 HEX 문자열이다. 제목·질문·회사 로고·판본 출처나 refId 입력 금지.

예시는 빈 폼 설정의 명시 저장으로 판본 증가를 보여 준다. 현재 UI는 dirty일 때만 제출한다.


```json
{"expectedSettingsRevision":0,"backgroundAssetId":null,"logoAssetId":null,"coverPreset":false,"displayLogo":true,"logoAlignment":"center","titleAlignment":"left","submitAlignment":"center","font":"Arial","textColor":"#071b14","formColor":"#ffffff","pageColor":"#fafafa","submitColor":"#55aa2e","submitTextColor":"#ffffff","captcha":false}
```



```json
{"formId":"22222222-1111-4111-8111-111111111111","settingsRevision":1}
```

- [현재 설정](../../../../FE/user-web/src/features/forms/model/form-settings.ts)·useFormAppearance의 미리보기와 같은 키로 읽는다. 배경 업로드와 제거 시 coverPreset=false. 표본을 다시 활성화하는 버튼은 없다. 04에서 기존 false→true 또는 배경과 동시 지정은 거절한다. 파일이 없어도 displayLogo=true는 유효하다. displayLogo=false와 파일 제거는 독립이다. #aBc, #010203, #112233AA 허용, #abcd·공백·잘못된 문자 금지. 다운로드용 PDF를 이미지로 쓸 수 없다.
- T2에서 S 판본·파일 소유 검증, 필요한 참조만 변경하고 S·K·이력 공동 확정. 200 formId와 settingsRevision=기대+1. 실패 시 기존 파일·표현 유지. 성공 후 최신 파일이 제거돼도 최초 결과는 별도, detail만 다시 읽는다. 저장 전 닫기/취소는 S를 바꾸지 않는다. captcha는 표시·제출 선택만 고정하고 실제 검증·만료·재사용 방지는 5-22와 공급자 확인 전 보장하지 않는다.

- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [설정/이미지 검증](<../../../../FE/user-web/src/features/forms/model/form-settings.ts>)

<a id="api-form-05"></a>
## API-FORM-05 — 저장 내용·설정 게시

- **연결 요구·관계:** [REQ-FRM-004](../../FUNCTIONAL_SPEC.md#fn-req-frm-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-004)

- **HTTP·접근:** `POST /api/workspaces/:workspaceId/forms/:formId/publications` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

동작 publish. POST B/:formId/publications. O가 내용·설정 모두 저장한 뒤 확인창을 열 때 두 판본과 의도를 고정한다. expectedContentRevision:R, expectedSettingsRevision:R 둘만 받는다. 초안·파일·publishedVersion 입력 금지. 확인 중 원본 교체·dirty·IME·busy는 확정 차단.


```json
{"expectedContentRevision":1,"expectedSettingsRevision":1}
```



```json
{"formId":"22222222-1111-4111-8111-111111111111","publicationId":"77777777-1111-4111-8111-111111111111","publishedVersion":1,"sourceContentRevision":1,"sourceSettingsRevision":1,"publishedAt":"2026-12-27T01:10:00.000Z"}
```

- 200은 formId와 Pub의 필드 전부를 같은 층에 반환한다. T2는 [게시 잠금](../DB-SCHEMA/FORM.md#transactions) 아래 **두 기대값부터** 확인한다. 최신 P와 두 출처가 같으면 기존 ID·버전·시각·refId를 유지하고 K의 무변경 확인만 남긴다. 원 키 재생은 후속 재게시가 있어도 최초 결과다. 새 키의 낡은 기대값은 과거 P와 같아도 409다.
- 새 쌍이면 C/S·모든 하위 구조·파일을 재검사해 F의 마지막 게시 순번·P·독립 참조·이력·K를 공동 확정한다. 예시 뒤 S만 2가 되면 (1,1) 확인창은 409, (1,2) 확인 후 P2, (1,2) 재확인은 여전히 P2다. 실패하면 이전 P가 계속 공개된다. APPLIED 뒤 detail의 당시 이상 판본을 재조회하고 더 최신이면 원 성공과 현재 버전을 나눠 표시한다. 상세 읽기 실패는 lookup만 재시도한다.

- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [use-form-publication](<../../../../FE/user-web/src/features/forms/hooks/use-form-publication.ts>)

<a id="api-form-06"></a>
## API-FORM-06 — 폼 메일 공유 의도

- **연결 요구·관계:** [REQ-FRM-005](../../FUNCTIONAL_SPEC.md#fn-req-frm-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-005)

- **HTTP·접근:** `POST /api/workspaces/:workspaceId/forms/:formId/shares` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

동작 share. POST B/:formId/shares. O가 게시된 폼의 메일 탭에서 고객·선택 프로젝트·수신자 한 명·문구를 확인한 뒤 제출한다. 고객 탭 진입은 해당 고객을 초기 선택하고 메일 탭부터, 폼·프로젝트 경유는 링크 탭부터 시작하며 hideHeader는 false다. 프로젝트 복귀 문맥은 메일 수신처 자동 선택의 근거가 아니다.

| 필수 값 | 기준 |
| --- | --- |
| clientId, contactId, projectId | 현재 W 고객 ID, 그 고객 담당자 ID 하나, 같은 고객의 접근 가능한 프로젝트 ID 또는 명시 null |
| observedRecipient | {name:글 1..200,email:글 1..254}. [CLIENT-01](CLIENT_API.md#api-client-01)에서 실제 확인한 현재 문자열. trim/소문자 변환 없이 비교 |
| message | 원문 0..4000. 빈 문자열·공백만·개행 허용. 초기값은 빈 문자열, 번역한 formDelivery.messagePlaceholder를 보내지 않는다. 제어문자도 공통 거절 외에 임의 제거·정규화하지 않는다. 본문 전용 plain text로 처리하며 공급자의 줄 끝 인코딩·허용 범위와 양립하지 않으면 조용히 치환하지 않고 Q-027에서 차단한다. null 금지 |



```json
{"clientId":"99999999-1111-4111-8111-111111111111","contactId":"aaaaaaaa-1111-4111-8111-111111111111","projectId":"bbbbbbbb-1111-4111-8111-111111111111","observedRecipient":{"name":"가람","email":"contact@example.org"},"message":""}
```



```json
{"formId":"22222222-1111-4111-8111-111111111111","shareId":"88888888-1111-4111-8111-111111111111","publishedVersion":1,"acceptedAt":"2026-12-27T01:15:00.000Z"}
```

1. O가 이메일 탭을 열면 CLIENT-01 choice purpose=form, 고객 선택 뒤 같은 API recipients(purpose=form,clientId) 및 [PROJECT-01](PROJECT_API.md#api-project-01) choice purpose=form·clientId. 기본 담당자는 우선 표시해도 명시 선택한다. 프로젝트는 최초 미선택, 별도 선택 또는 해제 가능하다. 미선택 프로젝트의 로컬 빈 문자열만 null로 옮긴다. selectShareTarget은 다른 고객 선택 시 프로젝트·수신자·메시지를, 프로젝트 변경/해제나 수신자 변경 시 메시지를 지운다. 같은 ID는 원 입력 유지. 늦은 이전 고객 결과·오류를 버리고 로딩/실패/0건을 구분한다.
2. 최초 확인에서 고객·프로젝트·담당자·메시지 순으로 검사한다. 이메일은 공백/@ 없는 양쪽과 도메인 점 및 뒤 문자 필수, 서버의 저장 형식도 확인한다. 목은 선택 ID를 고정하지만 확인 문구는 최신 후보에서 다시 찾는다. live는 확인창을 열 때 값·표시할 이름과 주소·의도 키를 한 번에 고정한다. 확인 중 후보가 바뀌면 제출을 막고 이전 확인을 폐기한다. T1과 T2가 각각 같은 W·고객·J·귀속을 확인하고 선택한 연락처를 잠가 이름·이메일 원문을 대조한다. 삭제·재지정·타 고객 혼입 거절. 관찰 불일치 409 STATE_CONFLICT면 후보 재조회 후 재확인한다. ID만 비교하면 주소 변경을 놓친다. 5-19와 같이 현재값 동등성을 검사하며 5-14의 서버 관찰 증표나 최초 관찰 사실을 입증하지 않는다. 임의 관찰값으로 발송 주소를 지정할 수 없다. 유효한 현재값으로 바꾸어 보낸 사람이 확인창을 보았는지, 중간 변경 뒤 원값으로 돌아왔는지는 검출하지 않는다. 5-16의 observed처럼 관찰값 비교로 충분하며 연락처 전체 판본은 무관한 수정까지 거절할 수 있다. 고객·프로젝트 표시명만 바뀌면 ID 귀속을 유지하고 현재 표시를 갱신한다.
3. 미게시 409. 확인창에 **접수 시점의 최신 게시본과 열람 시점의 최신 링크**임을 구분한다. 고객 폼 선택지의 제목은 현재 편집 제목이다. 공유 직전 재게시가 관측되면 표시를 갱신하되 expectedPublishedVersion으로 옛 버전을 고정하거나 새 요청을 강제하지 않는다. 기존 sendForm처럼 T2가 최신 P를 고른다. 직전의 다른 게시가 먼저 확정되면 확인 당시와 달라질 수 있다. H는 P의 ID·버전을 보존하고 제목은 그 불변 P에서만 읽는다. 확인하지 않은 제목·질문·내용을 외부 본문이나 제목에 자동 삽입하지 않는다. 확인한 메시지와 최신 링크, 승인한 고정 문구만 허용한다. 게시별 문구가 필요한 공급자라면 게시 관찰·재확인 계약 보완 전 Q-027에서 차단한다.
4. 202는 formId·shareId·publishedVersion·acceptedAt만 반환한다. [H와 수신자·후속 처리](../DB-SCHEMA/FORM.md#share), K와 이력이 모두 확정된 뒤에만 보낸다. 확인 직후에는 view=share로 당시 주소·경로·처리 상태를 조회한다. 접수와 실제 발송·도달은 다르다. 선택 변경·이탈·외부 결과 불명·재조회 실패로 두 번째 POST를 만들지 않는다. 원 응답 소실 시 01 result→share 순이다.

- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../../../FE/user-web/src/features/forms/model/form-sharing.ts>)

<a id="lifetime"></a>
## 5-21 화면 전환·연결 계약

### 진입·종료

| 실제 진입 | 직접 HTTP와 로컬 상태·실패 복귀 |
| --- | --- |
| /app/forms | NAV-01 문맥에서 01 list. formSearch 변경은 목록만 재조회. 생성 시각은 서울 표시, 프로젝트 카드의 UTC 표시는 원 instant 유지. 최초 로딩/이전 데이터 표시 중 현재 방문의 새 명령 금지 |
| create=form / create=template | 목록 위 새 폼 창 / 템플릿 탐색창. template은 미리보기 ID, templateTab Type/Industry, templateSearch·templateType·templateIndustry·templatePage는 FE 조건. 잘못된 create는 오류, form은 잔여 템플릿 조건보다 생성 창 우선, template 모드에서만 허용 탭·분류·존재하는 비공란 미리보기 ID와 페이지(1부터 선행 0 없이 마지막 이하)를 검사한다. template 단독은 창을 열지 않는다. 닫기는 생성 관련 query만 정리 |
| 카탈로그 | G44/F049~052의 화면 수와 현행 표본 수를 동일시하지 않는다. 제목 trim·toLocaleLowerCase 부분 일치→검색 집합별 분류 건수→유형과 산업 AND→한 페이지 11개, 빈 결과에도 페이지 1. Blank는 결과 수 외 별도 동작. 썸네일 실패 재시도·미지원 적용 안내는 로컬. 표본 로드용 API 없음 |
| /app/forms/:formId | 목록 생성 조건보다 대상 우선. formView 없으면 01 detail에서 C/S를 독립 복사하고 즉시 미리보기는 두 로컬 초안으로만 구성한다. 제어 실패·미존재는 재조회/허용 목록 복귀, 다른 F로 바꾸지 않는다 |
| formView=responses | 09에서 해당 폼 표시 제목·게시 유무와 허용 목록/상세를 제공할 인계. responseSearch·responseOrder asc/desc, responseId와 responseAction view(기본)/delete 확인창. 잘못된 조합·없는 ID·다른 formView는 오류 후 해당 조건 제거. URL만으로 10을 호출하지 않는다. 작성 화면 전환 시 응답 조건을 지운다 |
| 고객/프로젝트 | 고객 Forms 탭은 client, 공유 클릭 후 publishedChoice, 응답 링크는 clientWorkOrigin과 F·응답 ID로 09에서 같은 고객 확인. 프로젝트 개요는 project, projectDocumentOrigin과 J·실제 H/응답 연결을 대조해 detail과 09에 그 범위를 유지한다. 복귀는 FormReturn의 검증된 경로·검색·hash·state만 사용한다. 위조·낡은 문맥으로 전체 응답을 대신 읽지 않는다 |
| 공유 | 편집·응답 화면에서 현재 P가 있고 현재 조회 가능, 비busy일 때 열린다. 미저장 변경이 있어도 P의 링크만 사용한다. N의 복사와 O 메일 쓰기/선택지 요청을 분리한다. 메일 확인 취소는 입력 복귀, 닫기는 해당 방문 종료. 성공 안내는 당시 이메일과 H 링크를 현재 문맥에서만 사용 |
| 공개 | /f/:workspaceId/:formId는 07로 최신 P만 조회. 미게시·잘못된 대상 차단. 같은 앱에 로그인했어도 내부 DTO·cookie·캐시를 합치지 않는다 |

[링크와 임베드](../../../../FE/user-web/src/features/forms/model/form-sharing.ts)는 허용된 공개 origin과 URL 인코딩한 경로 조각을 합친다. 기본 링크에 share 없음. iframe src는 `?embed=true&amp;hideHeader=false` 또는 true. 고정 속성만 사용하고 HTML 속성 문자를 escape한다. 복사·실패·재시도·탭 전환은 브라우저 동작이며 H 생성 없음. embed와 hideHeader는 생략 또는 문자열 true/false만 허용한다. 잘못된 두 조건은 제거해 복귀한다. embed=true면 바깥 브랜드를 생략하고 그때 hideHeader=true이면 소개와 배경을 감춘다. 이는 표시만 바꾼다. 외부 iframe 허용 origin·frame-ancestors와 공개 경로 CSP를 내부 페이지·인증 CORS와 분리해 확인한다. 주입 HTML 실행이나 임의 redirect는 없다.

공유 직후 경로 `?share=H`는 난수 ID로 07의 shareId에 매핑한다. 서버가 W/F/H 귀속·접근 가능한 유효 관계를 확인한 경우에만 명시 연결로 전달한다. 누락은 일반 익명 제출, 중복·잘못된 인코딩·다른 W/F의 share는 유효 관계로 처리하지 않는다. 입력을 조용히 지워 다른 귀속으로 접수하지 않는다. H는 명시한 유입 경로만 증명한다. 전달받은 링크의 소지자는 고객 본인으로 인증되지 않으며 08에서 귀속을 다시 검사한다. 링크 전달·추측으로 응답자 신원이 증명되지 않는다. 공개 DTO에서 W/F와 게시 질문/선택지 및 허용 파일 식별 외 M/A·고객·프로젝트·수신자·공유 원문은 제거한다. 공개 URL은 로그·분석에서 query 제거, noindex·no-referrer, 공개 캐시 재사용 금지. 재게시 전 이미 열린 브라우저의 사본 회수는 보장하지 않는다.

### FE 수명과 실패

1. User app/provider가 mock/live·인증·허용 네트워크를 조립한다. 잘못된 모드는 차단하고 fixture fallback·이중 쓰기를 금지한다. page가 route·복귀, component가 표시·입력, feature hook이 제어, adapter가 DTO와 목 타입·오류·시간·파일 변환을 맡는다. 현재 수동 hook 검증과 live 복합 폼의 React Hook Form·Zod 필드/교차 검사를 같은 기준으로 대조한다. TanStack Query 원본과 방문별 초안·derived state를 구분한다.
2. useForms/useFormEntry의 prepared·retained, location.key·계정·로그인 세대·W/M/판본·모드·F·접근 가능한 고객/프로젝트·view·필터·페이지를 구별한다. 같은 권한/조건의 일반 GET만 병합한다. result는 캐시·병합·자동 재호출 금지. 새 탭·뒤/앞·같은 URL 재방문도 새 방문이다. 이전 placeholder로 쓰지 않는다. 권한 상실·reset은 조회 취소·초안/선택/이전 알림·Object URL 폐기, 세대가 지난 publish·finally·Retry 적용 금지.
3. useFormMutation에서 렌더 전 잠금과 최초 유효 제출의 대상·입력·판본·키를 고정한다. 현재 방문에서만 성공·실패·busy 해제를 적용한다. 저장 중 후속 입력이 있다면 별도 초안, 자신이 저장한 버전까지만 clean 처리한다. 동일 입력 Retry는 동일 키다. 목 formContentProblem의 formId:question- 및 :option- 접두 검사와 로컬 Blob 검사를 UUID·AssetRef에 그대로 적용하면 정상 저장본이 거부된다. live adapter는 영속/로컬 키와 기존 참조/신규 Blob을 구별하고 목록의 부모·중복·파일 조건을 검증한다. useFormEditor/useFormSettings의 탭별 취소는 자기 원본만 복구한다. API 적용 뒤 더 최신 판본이 있으면 사용자가 대조하고 재확인한다. AbortSignal을 실제 client·목 지연까지 전달해도 이미 저장된 DB를 취소하지 못한다.
4. useFormCreation의 savedId, useFormPublication의 saved, useFormShare의 target.saved는 live에서 최소 성공 DTO로 보존한다. mutation 성공 통지와 상세/공유 lookup의 오류를 분리한다. 02는 목록·detail·활동, 03은 detail·제목/건수 목록·게시 선택지·프로젝트 카드·활동, 04는 detail·표현 이미지, 05는 detail·게시 선택지·공개 읽기/허용 파일, 06은 특정 share·해당 프로젝트·활동만 무효화한다. 06만으로 고객 응답이 늘지 않는다. 08/10 뒤 관련 목록·집계와 09를 갱신한다. 갱신 실패는 실패한 GET만 재시도한다.
5. 닫기·Escape·이탈 뒤 서버 결과는 원 키가 남으면 확인하되 다른 방문을 자동 이동시키지 않는다. 목 store는 같은 문서 안에서만 유지된다. 재로그인으로 영속 데이터는 다시 읽어도 원 키·입력이 새 창에 있다고 가정하지 않는다. 미확정 공유나 생성이 있는 채 이탈하면 그 한계를 안내한다. 저장하지 않은 편집은 해당 방문 내 언어 변경·조회 실패·모달 전환에서 보존한다. 취소·재진입 뒤 임의 자동 복원이나 자동 저장은 없다.
6. 한국어 기본·일본어·영어에서 서버 문자열·ID·검색·선택·의도를 번역/재전송하지 않는다. useFormComposition의 isComposing·229·compositionend 직후 Enter를 버튼과 submit 양쪽에서 막는다. 오류 field와 label/aria-describedby, 첫 실패 입력 또는 alert에 초점, status로 성공 알림. 성공 후 현재 방문의 상세 제목 또는 해당 동작, 닫기는 현재 trigger에 복귀하며 닫힌 창이 소유했던 초점만 옮기고 이미 옮긴 외부 초점을 빼앗지 않는다. 키보드 탭·화살표·Home/End·터치·닫기·표 머리글·좁은 폭·확대·동작 줄이기는 후속 검증한다.

### 같은 방문과 재진입의 차이

- [store](../../../../FE/user-web/src/features/forms/data/create-form-store.ts)의 read-error는 503 READ_FAILED, empty는 표본 없는 시나리오, denied는 인가 거절, write-error는 확실한 사전 실패, slow는 지연·취소 수명 시험이다. 실제 0건도 생성 가능한 O의 정상 결과다. 목의 empty 쓰기 차단·일회 실패 플래그·고정 지연 시간을 live 권한이나 timeout으로 복제하지 않는다.
- 최초 편집 시 complete detail에서 base C/S와 latest를 분리한다. preparedAt은 현 방문의 성공한 비placeholder 조회에서만 유효하다. responsePrepared는 같은 허용 범위의 응답 목록 표시만 재사용한다. 탭 변경과 필터 전환 중 이전 편집·설정 입력을 섞지 않는다. 잘못된 HEX 임시 입력은 원문·첫 오류를 보존하고 정상값 대체로 dirty를 지우지 않는다. 취소는 해당 최신 저장본을 읽고 실패 시 읽기 재시도만 안내한다.
- 저장 신호를 이미 보낸 뒤 입력이 바뀌어 로컬 attempt가 비워져도 전송한 마지막 키·명령·대상·결과 확인 필요 여부를 같은 인증 문맥의 편집기 바깥 휘발 메모리에 유지한다. 대체 b가 있으면 b부터 확인한다. 새 방문에 옛 모달·메시지를 복구하지 않는다. 입력·로그인·소속 변경 시 새 의도 자동 제출 금지. 원 키 유실 뒤 최신 제목·이메일이 같다는 이유로 성공 처리하지 않는다.
- 모달을 닫거나 공유 탭을 바꾸면 copy 성공·실패와 예약된 초점 작업은 그 세대에서 끝난다. 최초 생성 실패는 같은 적용 버튼/Retry 모두 고정한 templateId로만 진행한다. 문맥 교체 후 오래된 확인창·이전 콜백은 무효다. 새 결과가 이미 적용됐으면 추가 POST/PUT을 막고 조회 오류만 보인다. 03/04는 BASE 이후 다른 저장이 있었으면 후속 입력을 새 판본에 자동으로 붙이지 않는다.
- [5-5](ASSET_API.md#consumers)처럼 기존 파일은 인가된 메타데이터와 선택한 로컬 Blob을 구별한다. URL이나 가짜 File로 ASSET-01에 재전송하지 않는다. 이미지 교체·unmount·권한 회수 때 Object URL을 해제한다. ASSET-02 장애는 이름/오류와 재시도를 남기고 기존 파일 제거로 해석하지 않는다.

### 다음 단위의 경계

- 5-22의 현재 09 윤곽에는 responseId 중심 입력만 있다. 고객/프로젝트 출처 범위 검사와 응답 화면에 필요한 제목·공유 가능 상태를 누락하지 않도록 상세 작성 시 query·최소 투영을 재확인한다. 과거 outline만으로 구현 승인하지 않는다. 5-22는 `Forms.ReadPublished(W,F,shareId?,tx)`에서 최신 P.id/version·표시 질문/설정·공개 파일 허용 목록과 서버 전용 귀속만 얻는다. 08은 동일 T에서 접수 확인 우선, 신규만 최신 P·share 관계·S 자격·P별 실제 CAPTCHA 필요 시 유효 기한·해당 제출 귀속·일회 소모 가능성(실패·공급자 불명 시 신규 접수 차단)·제출 파일을 재검사하고 응답·원 접수·P 보존을 공동 확정한다. P1 방문 후 P2이면 신규 P1 제출 거절·재조회·재확인. 09/10은 N+응답 범위/O와 P 보존·삭제 구분, 11은 접수 최소 정보만. 01용 `Responses.VisibleSummary(W,주체,고객/프로젝트/폼 조건,tx)`는 미삭제 ID·귀속·시각·제출 제목·표시명·건수만 내고 같은 읽기 snapshot을 공유한다.
- 5-29의 기존 NAV-03 홈·프로젝트 활동은 Forms의 읽기 port가 현재 N·필요 J로 생성과 H 접수 시각·현재 C 제목·이동 ID를, 응답은 미삭제·응답 접근이 허용된 제출 당시 제목과 표시명만 보낸다. J 단독·무권한 행은 제외한다. 표시명 공란을 응답자 이메일로 대체하지 않는다. 프로젝트는 해당 H·응답만 포함하고 폼 생성은 제외한다. TG23의 메일 보기에는 현재 O와 H의 J를 재검사한 경우만 당시 수신 주소·메시지 원문과 고정 번역 키를 허용한다. 실제 공급자 제목·발송 증명이 아니며 일반 활동과 공유 목록으로 전파하지 않는다. 5-29가 같은 활동 조회의 최소 투영·권한 회수 시 폐기와 화면 진입을 재확인한다. 별도 검색·집계 API나 타 업무 공동 쓰기는 없다.

<a id="recovery"></a>
### 5-21 별도 검토 · 방문별 전환과 복구 판정

**조회와 위임**. Forms의 일곱 조회는 01의 닫힌 query와 목적별 응답으로 구분한다. list·detail은 N의 목록·읽기 전용 작성 화면에서 쓰는 저장 제목·질문·표현·건수·게시 상태까지다. 비초대 일반 소속은 5-4의 N과 현재 폼 읽기 범위가 확인된 경우만 미게시 원본도 읽는다. 파일 ID의 쓰기 권한, 답변 본문·첨부, 주소록·발송 이력을 승계하지 않는다. client는 해당 고객의 제출 행 표시, project는 N과 J가 모두 있는 경우의 카드 집합이다. 공개 링크는 P가 있는 F만 내부에서 조립한다. 목록 전체를 읽어 후보·상세·이력을 필터링하거나 Client/Project가 Forms의 저장소를 직접 읽지 않는다. 같은 read 경로라도 publishedChoice·share·result는 O와 대상 조건이 달라 캐시·응답·오류를 교환하지 않는다. 실제 복구와 권한 분리를 이 분기로 지원할 수 있어 별도 HTTP를 늘리지 않는다.

- 목에서 없는 projectDocumentOrigin과 더 이상 유효하지 않은 값은 모두 null이 될 수 있고 FormWorkspace의 !origin은 전체 응답으로 이어진다. live는 출처 없음/검증됨/주어졌으나 실패를 나눈다. 고객·프로젝트 출처 중복, 다른 W/F, 관계 소멸·접근 상실·복귀 키 불일치면 해당 경로를 중단하고 허용된 상위 화면으로 복귀한다. 실패한 범위를 지워 전역으로 재요청하지 않는다. 직접 진입도 N·각 원본 권한을 검사한다. 응답 화면은 projectId 또는 고객·응답 귀속과 현재 접근을 원본에 재검사한다. 첫 페이지에 없다는 사실만으로 부재를 결정하지 않는다.
- 상세는 create보다 formView를 우선한다. formView가 없으면 responseId/responseAction만으로 상세 응답·삭제를 열지 않는다. 중복 query를 첫 값으로 해석하는 목 경로를 live 요청에 전파하지 않는다. 잘못된 업무 조건은 오류 후 해당 키만 재설정하고 외부 검색·hash는 검증한 복귀에만 사용한다. 목록의 템플릿 32개 중 현재 복사 가능 대상은 Graphic Design Brief 하나다. 미지원·빈 검색·네트워크 실패는 각각 비활성·0건·Retry다. 썸네일과 템플릿 조회·클립보드는 01의 추가 view가 아니다.
- 실패한 H도 내부에서 승인한 프로젝트 공유 기록은 남는다. 이는 G47·TG23의 명시 연결과 선저장된 H를 기준으로 한 live 판정이다. 현행 목에는 실제 공급자 실패 후의 성공 카운트 근거가 없다. 미접수·rollback이면 H가 없다. 같은 프로젝트에 H 세 건과 미삭제 응답 두 건이면 카드 한 개·2건, 공유 없이 응답만 있어도 포함한다. 다른 프로젝트와 고객 탭의 개수는 섞지 않는다. H가 있어도 제출이 없으면 client에는 없다. 활동의 수신자·응답자 정보는 위 5-29 경계만 허용한다.

**삭제와 저장**. 현행 changeType은 선택형 간 전환에서 옵션을 유지한다. single→multiple→dropdown의 같은 ID를 유지하고 일반형 전환에서 원 옵션을 명시 제거한다. 다시 선택형으로 돌아가 자동으로 생긴 빈 줄은 신규 키다. download 이탈은 제공 파일을 지우고 재전환 시 다시 선택한다. content/download 전환은 required=false다. 같은 문구를 같은 ID로 추정하지 않는다.

1. O의 마지막 완전한 01 detail에서 영속 ID와 부모를 별도로 보존한다. 삭제 버튼·타입 전환마다 **실제로 제거한** 영속 ID만 기록한다. 신규 행을 버리면 로컬 키만 폐기한다. 질문 제거 시 자식 제거 목록은 보내지 않는다. 제출 전 같은 영속 행을 원 부모에 복구한 경우만 해당 제거 표시를 취소한다. 원본이 부분·이전 규격이거나 분할이 완전하지 않으면 03을 열지 않는다. 04도 숨긴 로고의 원본을 못 읽었다고 null을 합성하지 않는다.
2. 현재 canChange·busy·saved는 정상 저장 중 추가 조작을 막는다. 늦은 입력 이벤트가 실제 발생하면 보낸 배열·삭제 집합·파일 참조를 덮지 않고 별도 변경분으로 보관한다. C+1 성공을 수신하면 최초 배열의 신규 키를 questionIds→optionIds 순으로 치환한다. 후속 편집·부모·뒤늦게 제거한 행도 같은 대응으로 갱신한다. 제출 뒤 생긴 옵션은 신규 키 그대로다. 대응 유실은 01 result부터, 잘못된 매핑은 적용 중단이다. 현재 C가 결과보다 앞서면 자동 병합하지 않는다. S도 자신이 확인한 판본까지만 저장 표시하고 반대 탭의 dirty를 보존한다.
3. 02는 201의 F로 detail, 03·04·05는 당시 성공과 현재 detail, 06은 202의 H로 share만 재조회한다. 이전 성공 후 GET 실패는 조회 Retry만 보인다. 현재 편집 원본의 로딩 실패와 빈 값, 06의 접수와 pending·accepted·unknown·failed·sent를 구분한다. 같은 사람·공간의 list/detail 및 표시 제목이 바뀌는 project·publishedChoice·활동, 06의 해당 프로젝트·활동을 무효화한다. 응답이 생긴 것으로 경신하지 않는다. 응답 제출·삭제 후 5-22가 list·client·project·09·활동을 다시 읽는다. 이전 방문은 새 창을 닫거나 자동 이동·토스트를 발생시키지 않는다.

**최초 제출을 바꾸는 시점**. 아래는 [K의 실제 판정](../DB-SCHEMA/FORM.md#review-guards)을 거친다. 제출 키는 원 요청마다 독립이고 네트워크 재시도·인증 갱신으로 다른 로그인에 재전송하지 않는다.

| 확인 결과 | 현재 FE가 할 수 있는 일 | 보장 한계 |
| --- | --- | --- |
| 전송 전 중단, 또는 서버가 그 요청의 T1 이전 실패를 확정하고 다른 전송 없음 | 변경된 입력은 새 키로 제출 | T2 실패와 응답 소실은 여기에 속하지 않는다 |
| unobserved | 늦은 T1 가능. 원 의도를 계속할 때만 같은 키·전체 원 입력으로 재시도하거나 결과만 다시 확인 | 확인 시각에 행이 없을 뿐이다. 변경분은 별도 보존, 새 키 자동 실행 금지 |
| bound | 재개 가능하면 원 입력 재시도 또는 허용된 명령의 명시 대체, 그 외 마감 확인 | 실행 기한·원 세대·M 판본·기대값·승인 경로를 T2에서 다시 검사한다. 실행 기한 경과 자체를 마감 성공으로 쓰지 않는다 |
| applied | 예전 status와 DTO로 후속 조회만. 06은 H 상태 별도 확인 | 이미 접수된 공유를 새 주소로 교체할 수 없다. 독립 공유는 결과 확인과 별개 사용자 의도 필요 |
| closed | superseded=false면 미적용 확인 뒤 신규 제출 가능, true면 후속 키의 결과부터 확인 | a만 남으면 후속의 성공 여부를 알 수 없다. b만 있으면 b 결과를 보되 미관찰이면 a의 마감도 추정하지 않는다 |
| 409 OPERATION_PENDING, 503 RESULT_UNKNOWN, 410 RESULT_EXPIRED, 키 유실 | 각각 대기 후 확인, 복구·대사, 확인 종료, 원 결과 식별 불가로 구분한다 | 현재 자료가 같다는 이유로 재생·미적용을 단정하지 않는다. 특히 02·06은 무조건 새 키로 진행하지 않는다 |

- unobserved에서 변경 의도만 남았다면 무한 polling을 강제하지 않는다. 추가 전송과 자동 갱신 재시도를 멈추고, 원 키가 남아 있으며 **원 세대의 전송만 있었고** 그 세대의 서버 회수가 확정된 경우에 한해 새 로그인 동일 W/M/A/O의 01 result로 다시 판단할 수 있다. 예는 기존 [AUTH-06 성공](AUTH_API.md#api-auth-06)이다. 회수와 실행은 같은 세션 잠금으로 순서가 결정된다. 회수 전 실행이 이기면 APPLIED, T1만 이기면 실행 불가 BOUND를 거쳐 마감, 회수가 먼저이고 계속 미관찰이면 그 옛 요청은 결합·확정할 수 없다. 그때만 새 키로 명시 재확인한다. 단순 화면 종료·401·세대 변경 추측은 근거가 아니다. 강제 로그아웃이나 키 영속 저장 기능을 추가하지 않는다. 원 키가 폐기되거나 다른 세대의 재전송 가능성이 있으면 직접 복구를 보장하지 않고 중단·대사한다.
- 명시 대체 요청 자체가 유실되면 a와 b를 함께 보존한다. b가 부재일 때 a가 아직 BOUND이면 b의 동일 대체 요청으로만 계속할 수 있다. a 먼저 APPLIED면 b는 적용하지 않는다. b가 닫혔어도 더 뒤의 대체가 있으면 마지막 키까지 확인한다. 원 요청과 달리 대체 요청만 응답을 잃은 경우에도 모든 가능한 키를 확인하기 전 변경 입력을 독립 제출하지 않는다. 재로그인·권한 회수는 실행 재개의 우회 수단이 아니다.
- 전송 한도·판본·매핑 검증은 [크기와 제약](../DB-SCHEMA/FORM.md#review-guards) 참조. 허용 정수 범위 밖은 400, 일치한 최대 판본의 증가 불가는 503 WRITE_FAILED, 같은 P 확인은 200이다. 규격 불명·원 결과 재현 불가는 503 RESULT_UNKNOWN이다. 결과 조회의 작업 키와 표본 시각은 서로 독립이다. 01의 bound는 03 적용 전, applied는 03 또는 06 적용 후, closed는 다른 대체된 키다. 01 share의 sent는 202 이후 별도로 공급자가 발송을 확인했다는 가정이다.

<a id="public-outline"></a>
## 5-22 인계 · 아래 07~11은 4단계 윤곽 유지

공개·응답 상세 설계와 별도 검토는 미착수다. 위 협력 조건과 다시 대조한다.

<a id="api-form-07"></a>
## API-FORM-07 — 공개 폼 게시본 조회

- **연결 요구·관계:** [REQ-FRM-004](../../FUNCTIONAL_SPEC.md#fn-req-frm-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-004) · [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007)
- **호출 화면·소비자:** 공개/인증 경계 — 폼 게시/미리보기, Owner / 비로그인 `/f/:workspaceId/:formId`, 선택 공유 ID 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 공개 폼 게시본 조회; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/public/workspaces/:workspaceId/forms/:formId` · P. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormPublicRequest`:** query shareId?:id. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `FormPublicResponse`:** 200 PublicForm:publishedVersion,title,description,questions,publicSettings,allowedAssetRefs:[PublicAssetRef](ASSET_API.md#consumers)[]; 현재 표시 이미지와 게시 download만 허용하고 제출 첨부·내부응답/담당자 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 최신 게시본만 반환한다. share가 있으면 해당 폼/공간을 검증하고 제출 때 판본을 명시한다. P 본문·일반 조회에는 제출 자격이 없다. 새 방문·명시적 추가 응답의 [제한 자격 인계안](ASSET_API.md#submission)만 5-22에서 별도로 확인한다. 기존 의도 재조회로 새 제출 권한을 만들지 않는다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재주소의ID를외부응답자본인신원으로취급하지않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [use-form-publication](<../../../../FE/user-web/src/features/forms/hooks/use-form-publication.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [타입별 제출 검증](<../../../../FE/user-web/src/features/forms/model/form-response.ts>). event key `onehand.form.public.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-08"></a>
## API-FORM-08 — 공개 폼 응답 제출

- **연결 요구·관계:** [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007)
- **호출 화면·소비자:** 공개/인증 경계 — 비로그인 `/f/:workspaceId/:formId`, 선택 공유 ID 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 공개 폼 응답 제출; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/public/workspaces/:workspaceId/forms/:formId/responses` · S+공개게시대상. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormSubmitRequest`:** body publishedVersion:int,shareId?:id|null,firstName:string1~200,lastName:string1~200,email:string≤254,answers:Record<questionId,string|string[]|{assetId:id}|null>,captchaProof?:string. 텍스트/숫자/날짜/평점/URL/전화는 검증된 문자열, single/dropdown은 optionId, multiple은 optionId[]이며 upload만 assetId를 사용한다. [제출 문맥](ASSET_API.md#transport)·현재 게시 판본·공유·질문을 수신 때와 동일하게 검사하고, 응답과 비공개 참조를 함께 확정한다. 누락/null/공란은 선택 질문의 미응답, 필수 질문에는 오류. 표시 전용 content/download의 비어 있지 않은 답변은 거절.
- **응답 DTO 후보 `FormSubmitResponse`:** 201 receipt{id,formId,publishedVersion,createdAt:UTC,status:accepted}; 답변/고객/다른 응답은 반환하지 않는다. 확정 후 접수 확인은 API-FORM-11 GET만 재시도한다.
- **처리·데이터 연결:** 읽은버전·질문/선택/필수·typed답변검증→응답당시게시/입력snapshot. share만고객/프로젝트연결,일반응답은null.
- **저장·rollback·이력:** T: 응답·snapshot·질문별 비공개 파일 참조·제출 문맥 소모·중복 접수 기록을 함께 확정한다. [같은 의도](ASSET_API.md#submission)의 같은 입력만 결과 확인, 같은 명령 키의 다른 입력은 충돌이다. 미저장 실패 후 보정은 이전 명령의 종료를 확인하고 원 접수 의도를 유지한다. 응답 삭제 뒤에도 재생성하지 않는다. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 공개 폼 대상+비추측 제출 의도+검증된 제한 문맥으로 동일 제출 ID를 복구한다. 변경용 X-Submission-Proof 후보를 제출·임시 파일에 한정한다. 로그인 사용자/작업공간 주장을 공개 제출 권한으로 사용하지 않는다(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 PUBLISHED_VERSION_CHANGED→초안보존후최신질문재확인;400 타입/필수/표시요소답변,413/415파일. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 이메일은인증아님;숫자0/음수허용,평점1~5,1900~9999date,http(s)URL 등FRM-007검증유지. captcha공급자는5단계. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [타입별 제출 검증](<../../../../FE/user-web/src/features/forms/model/form-response.ts>). event key `onehand.form.submit.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-09"></a>
## API-FORM-09 — 내부 응답 목록·상세

- **연결 요구·관계:** [REQ-FRM-006](../../FUNCTIONAL_SPEC.md#fn-req-frm-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-006)
- **호출 화면·소비자:** User Web — 폼 응답 목록/상세·인쇄용 보기, 내부 접근 허용 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 내부 응답 목록·상세; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/forms/:formId/responses` · N+해당폼. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormResponsesRequest`:** query responseId?:id + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `FormResponsesResponse`:** 200 summaries:{id,createdAt,displayName,email,clientId:null|id,projectId:null|id,shareId:null|id}[] 또는 FormResponseDetail{동일 식별/연락정보,firstName,lastName,snapshot:{version,publishedAt,content,settings},answers:타입별 저장값,authorizedAssetRefs:[AssetRef](ASSET_API.md#consumers)[]}. 저장된 upload 답변과 허용 목록을 [refId로 대응](ASSET_API.md#consumers)한다. 현재 질문과 과거 snapshot을 혼합하지 않는다. 게시본 보존으로 과거 공개 파일의 새 접근권을 주지 않는다.
- **처리·데이터 연결:** 응답당시게시값으로표시. 현재질문편집으로과거응답재해석안함. 인쇄보기/이전다음은FE.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>). event key `onehand.form.responses.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-10"></a>
## API-FORM-10 — 응답 한 건 삭제

- **연결 요구·관계:** [REQ-FRM-008](../../FUNCTIONAL_SPEC.md#fn-req-frm-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-008)
- **호출 화면·소비자:** User Web — 응답 상세/목록의 삭제 확인, Owner 행동 중 `DELETE`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 응답 한 건 삭제; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `DELETE /api/workspaces/:workspaceId/forms/:formId/responses/:responseId` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormResponsedeleteRequest`:** query/body 없음. 응답은 수정 API가 없는 불변 제출본이며 현재 삭제는 responseId/formId/공간과 의도로 검증한다. 근거 없는 선택적 expectedRevision 입력은 추가하지 않는다.
- **응답 DTO 후보 `FormResponsedeleteResponse`:** 204 body 없음. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 소속/대상확인→응답제거,나머지목록조회.
- **저장·rollback·이력:** T: 응답가시성/파일보존처리+삭제의도. 원제출접수tombstone·고객·다른응답은보존. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-FORM-10+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 404/409 이미없음/다른폼; 같은삭제key는204 replay. 원제출재시도부활금지. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>). event key `onehand.form.responseDelete.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-11"></a>
## API-FORM-11 — 동일 공개 제출 의도의 접수 확인

- **연결 요구·관계:** [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007) · [REQ-FRM-008](../../FUNCTIONAL_SPEC.md#fn-req-frm-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-008)
- **호출 화면·소비자:** 공개 폼 첫 진입의 기존 접수 확인 및 제출 성공 후 접수 조회/재시도. Owner 삭제 화면의 호출은 아니며 삭제 후 접수 기록 보존 요구와 연결한다.
- **담당·목적:** Forms application이 공개 제출 의도의 최소 receipt를 조회한다. 내부 응답 상세/답변 열람 권한과 구분한다.
- **HTTP·접근:** `GET /api/public/workspaces/:workspaceId/forms/:formId/submission-receipt` · S. 공개 대상과 비추측 제출 의도 proof를 검증하며 로그인 계정/입력 이메일을 제출자 증명으로 쓰지 않는다.
- **요청 DTO 후보 `FormSubmissionReceiptRequest`:** path workspaceId/formId 필수. [5-5 인계안](ASSET_API.md#submission)에서는 header X-Submission-Proof에 같은 의도의 **접수 조회용** 자격만 받는다. 변경권 소모 뒤에도 별도 기한·조회 조건을 확인한다. 복원 수단은 5-22에서 확정하며 query/body에 응답 ID·개인정보를 받지 않는다.
- **응답 DTO 후보 `FormSubmissionReceiptResponse`:** 200 receipt:null|{id,formId,publishedVersion,createdAt:UTC,status:accepted}. null은 검증된 같은 의도가 아직 확정되지 않았다는 의미이며 조회 실패와 다르다. 답변·이름·이메일·타인의 receipt 없음.
- **처리·데이터 연결:** 제출 의도/대상 검증→같은 의도 receipt 조회. 원 응답이 삭제돼도 최소 접수 tombstone을 유지해 재제출로 부활시키지 않는다. 명시적인 추가 응답만 새 의도로 구분한다.
- **저장·rollback·이력:** R: 조회만. 제출/접수 기록의 공동 확정은 FORM-08, 응답 삭제와 최소 접수 보존은 FORM-10 책임. 조회에 outbox/쓰기 transaction 없음. [C06](COMMON.md#atomicity) 적용.
- **중복·외부·후속 처리:** 조회 재시도는 새 응답을 만들지 않는다. 응답 유실 직후 null은 진행 중 제출의 실패 증거가 아니다. 제출 성공 ID가 이미 있으면 null/다른 ID는 확인 미완료로 처리하고 GET만 재시도한다. no-store/최소 tombstone 수명은5단계.
- **오류·FE 복구:** 401/404 제한 proof/대상 거절,503 READ_FAILED. 최초 확인 실패는 제출을 잠그고 조회 재시도; 저장 후 실패는 저장 완료 상태와 조회 오류를 함께 표시한다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. useFormResponse의 초기 receipt/checked, submit→lookup, startAnother와 삭제 후 제출 의도 보존을 연결한다. 별도 공개 응답 검색 기능을 추가하지 않는다.
- **근거·관측:** [접수 조회 훅](<../../../../FE/user-web/src/features/forms/hooks/use-form-response.ts>) · [폼 store](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>). event key `onehand.form.receipt.succeeded/failed`; proof는 C09에서 로그 제외, C10 주석 기준 적용. [C10](COMMON.md#comments) 적용. requestId·안전한 결과 분류·민감정보 제거는 [C09](COMMON.md#observability)를 적용한다.
