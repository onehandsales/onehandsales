# FORM API · 내부 작성·게시·공유와 공개 제출·응답

2026-12-27 KST · **draft** · [01~06 별도 검토·보완 완료](#internal) · [검토 기록](../../EXECUTION_PLAN.md#stage5-21-review-20261227) · [07~12 · 5-22 별도 검토·보완 완료](#public-outline) · [별도 검토 기록](../../EXECUTION_PLAN.md#stage5-22-review-20261227)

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
| [API-FORM-12](#api-form-12) | 공개 제출 자격 발급·세대 교체 | `POST /api/public/workspaces/:workspaceId/forms/:formId/submission-context` | 신규 |

<a id="internal"></a>
## 5-21 내부 계약 공통부

[DB 정본](../DB-SCHEMA/FORM.md) · [업무·품질 추적과 작성 중 보완](../../EXECUTION_PLAN.md#stage5-21-draft-20261227) · [기존 BE](../../EXISTING_BACKEND.md) · [5-4 접근](../DB-SCHEMA/WORKSPACE_TEAM.md)

아래 규칙과 각 절을 함께 적용한다. 기본 경로 B=`/api/workspaces/:workspaceId/forms`. W/F는 공간·폼, C/S/P/H/K는 내용·설정·게시·공유·명령이다. 현재 User Web 목은 메모리 전체를 읽는다. live는 Forms application이 조회 1개(목적별 DTO), 변경 5개를 조정한다. 한 번의 조회/변경에서 다른 모듈의 HTTP를 다시 호출하지 않는다. 신규 Admin API 없음.

| 현재 주체 | 허용 읽기 | 변경·경계 |
| --- | --- | --- |
| W의 활성 Owner O | N 전부, 공유용 게시 선택·현재 연락처, 특정 H의 접수 결과 | 02~06 O. 결과는 최초 M/A만. 프로젝트가 있으면 J도 매번 검사 |
| 비초대 일반 JOINED N | 전체 목록·저장 편집본·현재 게시 유무·링크/임베드, 허용된 건수/연결 요약 | 수정·폼 메일 선택지·수신 주소·공유 메시지·Owner 명령 결과 금지. 09의 답변은 별도 대상 인가. 미게시도 내부 읽기 가능 |
| 초대 Partner / Collaborator | J는 전체 / 선택 프로젝트뿐 | J만으로 N 영역에 들어오지 못한다. 프로젝트 하위 폼·건수·응답·메일도 제공하지 않는다 |
| 미가입·대기·만료·회수·정지, 플랫폼 ADMIN 단독 | 내부 불가 | 활성 User·W·JOINED M·동일인 A 한 명과 현재 자격 필수. 없음·복수·타 W 차단 |
| 익명/로그인 공개 방문자 | 07의 최신 게시 투영과 허용 파일만 | 제출은 08의 별도 제한 문맥. 공개 경로로 편집·응답·공유 이력 접근 불가 |
| 외부 처리자/대사자 | [H의 단일 실행·증거 확인](../DB-SCHEMA/FORM.md#share)에 필요한 범위 | App bearer 대리 사용 금지. 메일 작업자에게 전체 폼·연락처·답변 권한 없음 |

### 공통 전송·처리

- 모든 path ID, 영속 ID와 하위 참조는 canonical UUID 문자열, client 키·의도 키는 난수 UUID v4. 카탈로그 ID는 별도 문자열. R은 JSON 정수 0..2147483647, V는 양의 R, t는 UTC ISO 8601 밀리초 Z. 표·예시의 필드는 별도 선택 표시가 없으면 전부 필수, 명시한 null만 허용한다. 불리언 false·정수 0·빈 배열·공란을 누락으로 간주하지 않는다.
- 매 요청 Authorization Bearer(App), X-Workspace-Membership ID, X-Membership-Revision 십진 R 필수, X-Request-Id는 선택 UUID 추적용이다. 이 추적 ID만 누락·부적합 시 서버가 발급한다. 02~06만 Idempotency-Key 필수, 01 result만 X-Form-Result 필수, 01 list만 선택 X-Form-Search. OPTIONS는 같은 GET 경로의 두 이름을 허용하되 본 요청에서 혼용을 거절한다. 단일 값 외 중복·쉼표 병합·교차 헤더 금지. URL·쿠키에 제출 키 금지. credential 없는 허용 User Web origin OPTIONS에서 GET/POST/PUT, 위 헤더와 Content-Type을 허용하고 X-Request-Id만 응답 추적용 노출한다. 02~06의 누락·미허용 Origin은 403 FORBIDDEN, 01 동일 출처 GET의 Origin 부재로 인증을 대신하지 않는다. 업무 fetch credentials omit, refresh는 [인증 전용](AUTH_API.md) 쿠키·Origin/CSRF 검사 경로로 분리한다. Cache-Control private, no-store, 공유 캐시·서비스워커 저장 금지.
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
| 변경 및 결과 확인 409 OPERATION_PENDING, 변경 및 결과 확인 409 IDEMPOTENCY_MISMATCH, 변경/확인 410 RESULT_EXPIRED | 잠금 중 원 키 확인, 다른 결합은 거절. 기한 경과 후 재생성 금지 |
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
| list · Page + hasAny:boolean, 선택 헤더 X-Form-Search | /app/forms 최초·검색 N | {formId,title:글,createdAt:t,questionCount:R,responseCount:건수}. 검색 전 같은 가시 집합의 존재 여부. 현재 C, 생성 시각·ID 오름차순 |
| detail · formId 필수, projectId 선택 | 편집/설정·확인·저장 후 N. 프로젝트 출발이면 J와 명시 연결도 확인 | {view,formId,contentRevision:R,settingsRevision:R,content,settings,published:Pub 또는 null}. 읽기 전용은 아래 파일 축소 투영, 명령 권한은 별도 |
| publishedChoice · Page | 고객 탭에서 공유 시작 O | {formId,title:현재 C 제목,publishedVersion:V}. P가 있는 F 전체, 응답 0건 포함. 생성 시각·ID 오름차순 |
| client · clientId 필수, Page | 고객 상세 Forms 탭 N+해당 고객, 각 R에 필요 J | {clientId,formId,responseId,title:제출 당시 제목,displayName:제출 표시명}. 제출 시각·ID 오름차순 |
| project · projectId 필수, Page | 프로젝트 개요 N+J | {projectId,formId,title:현재 C 제목,createdAt:t,responseCount:해당 프로젝트 건수}. 생성 시각·ID 오름차순 |
| share · formId와 shareId 필수 | 확정 직후·전달 결과 재확인 O+H의 J(있으면) | {view,formId,shareId,publishedVersion:V,acceptedAt:t,email:당시 주소,deliveryStatus,publicPath:서버 상대 경로}. 지정한 한 건만, 메시지·전체 주소록·외부 ID 없음 |
| result · query 추가 없음 | 원 키 결과 복구 O+K 귀속 | [아래 분기](#results). 목록·관리 결과와 병합하지 않는다 |

- content는 03의 title·description·questions. 각 질문은 questionId, type, title, description, required, options[{optionId,label}], attachment:O는 AssetRef, 비Owner는 {displayName:안전한 문자열}, 파일 없으면 양쪽 null. settings는 04의 14개 값 중 backgroundAssetId/ logoAssetId 대신 background/ logo에 각각 [AssetRef](ASSET_API.md) 또는 null. `Pub={publicationId:ID,publishedVersion:V,sourceContentRevision:R,sourceSettingsRevision:R,publishedAt:t}`. P 없음만 null. 비Owner의 숨겨진 logo는 항상 null로 투영한다. O는 재편집할 기존 logo 메타데이터를 보존한다. 이 응답은 권한에 따라 다르며 읽기 전용 값을 저장 원본으로 승격하지 않는다. 질문의 download 버튼은 비활성 이름 표시, 02 바이트 요청 없음. 현재 편집 표현 이미지는 별도 ASSET-02다. FormLogo의 로컬 URL 생성 시점을 모방해 숨김 파일을 미리 열지 않는다. O의 숨긴 로고는 편집에서 다시 표시할 때만 이미지 요청한다. 폼 상세에서 응답·수신자·전체 게시 이력을 읽지 않는다.
- list의 선택 헤더 X-Form-Search는 09와 같은 trim·대소문자 보존·UTF-8·패딩 없는 표준 base64url이다. 빈 검색창은 헤더 생략, 빈 헤더·비정규 인코딩·중복·타 view·query q는 400 VALIDATION_FAILED다. 한도 초과는 431 HEADER_TOO_LARGE, 입구에서 JSON 없이 실패해도 입력을 보존하고 자르거나 무검색으로 대체하지 않는다. 목 formSearch처럼 제목과 trim 검색어를 같은 ECMAScript Unicode 판으로 소문자화해 부분 비교한다. %·_도 리터럴이다. live에서는 제목·응답 검색을 서로 다른 방문 메모리에 둔다. 구 링크는 단일 값만 읽은 뒤 replace로 제거하고 새 URL·이력·referrer·query key·APM·헤더 로그에 기록하지 않는다. 언어 변경은 검색을 유지한다. 재진입에서 원문이 없으면 무검색을 표시한다. 이전 검색 결과와 새 조건은 병합하지 않는다.
- 권한 집합과 전체 total 계산 후 페이지. list만 같은 문장 안에서 검색 전 가시 F의 EXISTS를 hasAny로 함께 보낸다. 필수이며 다른 Page에는 추가하지 않는다. false면 total=0, 무검색이면 hasAny=(total>0)이다. 검색 중 true·0이면 조건 불일치, total>0·빈 items면 범위 밖 페이지다. 직전 비필터 캐시나 두 번째 요청으로 판정하지 않는다. 첫 페이지를 전체 선택지로 가정하지 않고 끝까지 탐색 가능하게 한다. 변경 감지 시 첫 페이지부터 재조회하고 누적 중 ID 중복 제거, 다른 페이지 사이 고정 snapshot을 보장하지 않는다. count는 SQL bigint를 안전 범위 검사 후 반환한다. 5-22의 Responses projection을 같은 읽기 문장에 조립한다. 1회 상세·공유와 페이지가 필요한 목록을 분리해 전체 JSON·응답 배열·페이지별 N+1을 피한다. 새 endpoint로 같은 W·인가·결과 처리를 반복할 필요가 없다.
- client는 명시적으로 그 고객에 귀속되고 필요한 J까지 충족한 미삭제 응답만, 공개 입력 이름/주소 추정이나 공유만으로 생성하지 않는다. project는 같은 W에서 N+J로 허용한 H와 미삭제 응답을 각각 formId로 구한 UNION에 해당 프로젝트 응답만 먼저 집계해 LEFT JOIN한다. 접수된 H는 미발송·실패·불명이어도 남고 상태를 발송 완료로 표시하지 않는다. 마지막 응답 삭제 후 H가 있으면 0건 유지, 없으면 제외. list도 동일 권한의 미삭제 응답을 폼별 한 번만 센다. 질문·선택지·파일과 곱하지 않는다.
- share.deliveryStatus는 QUEUED/CLAIMED/SUBMITTING→pending, RECEIVED→accepted, SENT→sent, FAILED→failed, UNKNOWN→unknown, conflictAt이 있으면 상태에 우선해 unknown, LOOKUP은 기존 접수 근거가 있으면 accepted 아니면 unknown이다. 이 view의 email은 접수 후 확인 안내용이며 권한 상실 시 전체 결과를 지운다.

예시 W=11111111-1111-4111-8111-111111111111. 같은 폼을 생성·수정·게시한 뒤 프로젝트에 공유하고 한 건 제출된 시점이다. 아래 순서는 `?view=list`와 `X-Form-Search: 7J2Y66Kw`(의뢰), `?view=detail&formId=22222222-1111-4111-8111-111111111111`, `?view=publishedChoice`, `?view=client&clientId=99999999-1111-4111-8111-111111111111`, `?view=project&projectId=bbbbbbbb-1111-4111-8111-111111111111`, `?view=share&formId=22222222-1111-4111-8111-111111111111&shareId=88888888-1111-4111-8111-111111111111`다.


```json
{"view":"list","hasAny":true,"items":[{"formId":"22222222-1111-4111-8111-111111111111","title":"의뢰서","createdAt":"2026-12-27T01:00:00.000Z","questionCount":1,"responseCount":1}],"total":1,"page":1,"pageSize":50}
```



```json
{"view":"detail","formId":"22222222-1111-4111-8111-111111111111","contentRevision":1,"settingsRevision":1,"content":{"title":"의뢰서","description":"","questions":[{"questionId":"33333333-1111-4111-8111-111111111111","type":"single","title":"채널","description":"","required":true,"options":[{"optionId":"44444444-1111-4111-8111-111111111111","label":"메일"}],"attachment":null}]},"settings":{"background":null,"coverPreset":false,"logo":null,"displayLogo":true,"logoAlignment":"center","titleAlignment":"left","submitAlignment":"center","font":"Arial","textColor":"#071b14","formColor":"#ffffff","pageColor":"#fafafa","submitColor":"#55aa2e","submitTextColor":"#ffffff","captcha":false},"published":{"publicationId":"77777777-1111-4111-8111-111111111111","publishedVersion":1,"sourceContentRevision":1,"sourceSettingsRevision":1,"publishedAt":"2026-12-27T01:10:00.000Z"}}
```



```json
{"view":"publishedChoice","items":[{"formId":"22222222-1111-4111-8111-111111111111","title":"의뢰서","publishedVersion":1}],"total":1,"page":1,"pageSize":50}
```



```json
{"view":"client","items":[{"clientId":"99999999-1111-4111-8111-111111111111","formId":"22222222-1111-4111-8111-111111111111","responseId":"cccccccc-1111-4111-8111-111111111111","title":"의뢰서","displayName":"가람 김"}],"total":1,"page":1,"pageSize":50}
```



```json
{"view":"project","items":[{"projectId":"bbbbbbbb-1111-4111-8111-111111111111","formId":"22222222-1111-4111-8111-111111111111","title":"의뢰서","createdAt":"2026-12-27T01:00:00.000Z","responseCount":1}],"total":1,"page":1,"pageSize":50}
```



```json
{"view":"share","formId":"22222222-1111-4111-8111-111111111111","shareId":"88888888-1111-4111-8111-111111111111","publishedVersion":1,"acceptedAt":"2026-12-27T01:15:00.000Z","email":"contact@example.org","deliveryStatus":"sent","publicPath":"/f/11111111-1111-4111-8111-111111111111/22222222-1111-4111-8111-111111111111?share=88888888-1111-4111-8111-111111111111"}
```


<a id="results"></a>
### 원 결과와 후속 조회

GET B?view=result + X-Form-Result 한 개. 현재 O와 W/M/A·해당 폼·선택 프로젝트 접근 확인. 새 로그인도 같은 사람·원 소속의 최소 결과는 읽을 수 있다. 다른 Owner·재가입 M은 원 키 소유를 승계하지 않는다. 자기 범위에서 부재는 unobserved, 현재 권한 거절은 403/404. GET은 변경·마감·기한 연장·업무 이력 생성 없이 200으로 아래 중 하나만 보낸다. operation은 02~06의 다섯 enum(삭제 키는 09 전용이므로 409 IDEMPOTENCY_MISMATCH, 공통 확인 마감·RETIRED는 410), result는 해당 최초 성공 body 전체다. 기한은 K의 서버 시각 기준이다.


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

일반 문자열 답변의 trim 후 4000 한도, 선택 응답의 공란, 표시 전용의 null·빈 문자열, upload의 비공백 원 파일명 200·답변 파일 범위, 고정 이름 각각 1..200·이메일 254와 미지 질문 차단은 [5-22 타입표](#answers)에서 대조했다. 폼 작성 원문 한도와 다르다. 별·파일·선택 질문에 임의 HTML이나 수식을 실행하지 않는다.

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

- 5-22는 [09](#api-form-09)에 출처 범위와 제목·공유 가능 상태를 반영했다. 5-22는 `Forms.ReadPublished(W,F,shareId?,tx)`에서 최신 P.id/version·표시 질문/설정·공개 파일 허용 목록과 서버 전용 귀속만 얻는다. 08은 동일 T에서 접수 확인 우선, 신규만 최신 P·share 관계·S 자격·P별 실제 CAPTCHA 필요 시 유효 기한·해당 제출 귀속·일회 소모 가능성(실패·공급자 불명 시 신규 접수 차단)·제출 파일을 재검사하고 응답·원 접수·P 보존을 공동 확정한다. P1 방문 후 P2이면 신규 P1 제출 거절·재조회·재확인. 09/10은 N+응답 범위/O와 P 보존·삭제 구분, 11은 접수 최소 정보만. 01용 `Responses.VisibleSummary(W,주체,고객/프로젝트/폼 조건,tx)`는 미삭제 ID·귀속·시각·제출 제목·표시명·건수만 내고 같은 읽기 snapshot을 공유한다.
- 5-29의 기존 NAV-03 홈·프로젝트 활동은 Forms의 읽기 port가 현재 N·필요 J로 생성과 H 접수 시각·현재 C 제목·이동 ID를, 응답은 미삭제·응답 접근이 허용된 제출 당시 제목과 표시명만 보낸다. J 단독·무권한 행은 제외한다. 표시명 공란을 응답자 이메일로 대체하지 않는다. 프로젝트는 해당 H·응답만 포함하고 폼 생성은 제외한다. TG23의 메일 보기에는 현재 O와 H의 J를 재검사한 경우만 당시 수신 주소·메시지 원문과 고정 번역 키를 허용한다. 실제 공급자 제목·발송 증명이 아니며 일반 활동과 공유 목록으로 전파하지 않는다. [5-29](NAV_API.md#api-nav-03)는 일반 활동과 mail 조회를 나누고 권한 회수 시 열린 원문도 폐기한다. 별도 검색·집계 API나 타 업무 공동 쓰기는 없다. 전달 실패와 접수한 H를 구분한다. 메일 원문을 파기했거나 접근 판정에 실패하면 기존 본문이나 다른 공유로 대체하지 않는다.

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
## 5-22 공개 폼 제출·접수 복구·응답

[신규 물리 원본](../DB-SCHEMA/FORM.md#public-data) · [자격·상태 전이·잠금](../DB-SCHEMA/FORM.md#submission-transactions) · [공개/비공개 파일](ASSET_API.md) · [작성 근거](../../EXECUTION_PLAN.md#stage5-22-draft-20261227) · [확정 전 조건](../../OPEN_QUESTIONS.md#submission-open)

### 전송과 호출 주체

07·08·09·10·11은 기존 경로다. **12를 추가**한다. 07을 prefetch해도 U나 파일·검증 권한이 생기지 않아야 한다. GET에 발급 헤더를 싣는 안은 변경권 회수와 대체에 맞지 않고 08에서 최초 발급하면 사전 확인·첨부와 201 유실 복구가 늦다. 발급과 교체만 같은 POST의 닫힌 두 action으로 처리한다. 09는 목록/상세/삭제 결과만 분리해 읽는다. 신청자와 권한·노출이 다른 11을 내부 복구에 재사용하지 않는다.

| 주체 | 허용 범위와 매번 확인할 조건 | 제한 |
| --- | --- | --- |
| 공개 P | 익명·로그인·링크를 다시 받은 사람 모두 제공 중 W/F의 최신 공개본 07과 허용 파일. 12 start는 별도 사용자 방문 초기화 | App 계정·ADMIN·이메일·공유 링크로 이전 U를 승계하지 않는다. 내부 미리보기는 01/로컬 초안, 12·08 호출 없음 |
| 제한 S | 발급된 D만 같은 U의 업로드·stage·08·교체, L만 11. 자격 진위·목적·시각·공간·대상·회수·현재 허용 범위를 검사 | L로 파일/답변·새 세대 금지. D로 영수증 조회 금지. 서로에 대한 대체·병합 금지 |
| N 및 대상 범위 | 5-4 활성 계정·W·JOINED 비초대 일반 소속 또는 Owner, 고유한 동일인 M/A, 현재 폼 읽기와 해당 R, 연결된 고객 읽기와 프로젝트 J까지. 09 목록·상세·인쇄용 표시·ANSWER. 01은 별도 건수·연결 요약 | G48의 허용 멤버 읽기와 FRM-006의 응답별 확인과 실제 목록 검색·상세·첨부에 필요한 범위다. 01 목록·건수만으로 응답 권한을 추론하지 않는다. 09에서도 다른 프로젝트나 다른 폼은 제외한다 |
| O 및 대상 범위 | 위 조건을 충족하는 현재 Owner만 10. 09 삭제 결과는 원 삭제 M/A에 한정 | 재가입한 새 소속·다른 Owner에게 이전 결과를 주지 않는다 |
| Partner·Collaborator, 대기·만료·미가입·정지·회수, ADMIN 단독 | J만으로 N 불가. 내부 09·10 및 답변 파일·집계 불가. Actor 없음·복수도 차단 | 통상 공개 이용만 독립 허용. 내부 로그아웃이나 공개 입력 메일로 소속을 대체하지 않는다 |

- 경로 W=workspaceId, F=formId, 10의 responseId 모두 필수 정규 UUID. U·G·R은 DB 원 의도·세대·응답, H는 공유다. ID는 UUID 문자열, 키는 목적별 난수 UUID v4, V는 1..2147483647 JSON 정수, t는 UTC 밀리초 ISO Z. 별도 선택·null 표시가 없으면 필수다. GET과 DELETE는 body 없음. 08·12만 UTF-8 application/json 객체 하나, 변경에 query 없음. 지정 외 path/query/업무 헤더/중첩 키·중복 키(escape 해제 후 포함)·잘못된 인코딩·타입 강제 변환·배열 대체·NUL·고립 surrogate를 raw 검사와 DTO에서 거절한다. URL은 한 번 디코드하고 중복 query, 잘못된 escape, 공란 ID를 거절한다.
- 공개 07·08·11·12는 App·소속·cookie 인증 없음. 09·10만 Authorization: Bearer 기반 App access와 X-Workspace-Membership:ID, X-Membership-Revision:0..2147483647 십진 문자열 필수. 08·10·12만 Idempotency-Key 필수. 모든 목적 헤더는 단일 값, 누락·다중값·쉼표 병합·교차 사용 금지. 요청 X-Request-Id 선택 UUID, 부적합·없음은 서버 발급, 오류 포함 응답에 반환한다. 추적 전용이다. 모든 fetch credentials omit, Set-Cookie 없음. refresh cookie와 Origin/CSRF는 AUTH 전용이다.
- User Web 허용 Origin만 명시, 변경은 누락·null·임의 외부 Origin 차단. 모든 성공·오류에 Cache-Control: private, no-store 및 X-Content-Type-Options: nosniff를 사용한다. GET 동일 출처에서 Origin이 없더라도 자격·대상 검사는 같다. 무자격 preflight는 경로별 method와 Content-Type·X-Request-Id 및 아래 필요한 요청 헤더만 허용한다. 09·10에는 Authorization·X-Workspace-Membership·X-Membership-Revision 포함. credentials 허용 없음. Vary: Origin, Access-Control-Expose-Headers에 X-Request-Id와 **12 성공에서만** 해당 발급 헤더. 외부 iframe도 실제 실행 주체는 허용 Web 출처다. 삽입자 Origin에 증명을 보내지 않는다.
- Forms application이 raw 제한·guard·DTO 이후 목적별 port와 동일 TransactionContext를 조정한다. 07·09·11은 읽기 전용, 자격 연장·업무 이력·판본 증가·공급자 호출 없음. 변경의 T별 필수 이력 실패는 해당 T 전체 rollback. 각 commit을 구분하며 중간 검증 허가를 먼저 확정한 경우 최종 실패로 소급 취소하지 않는다. 명시된 성공 외 부분 성공 없음. 공통 오류·event·관측은 [아래 표](#response-errors)를 함께 적용한다.


<a id="api-form-07"></a>
## API-FORM-07 — 공개 폼 게시본 조회

- **연결 요구·관계:** [REQ-FRM-004](../../FUNCTIONAL_SPEC.md#fn-req-frm-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-004) · [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007)
- **HTTP·접근:** `GET /api/public/workspaces/:workspaceId/forms/:formId` · P. [C02](COMMON.md#access)의 공개 공간/게시 대상 검증만 적용한다.
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [use-form-publication](<../../../../FE/user-web/src/features/forms/hooks/use-form-publication.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [타입별 제출 검증](<../../../../FE/user-web/src/features/forms/model/form-response.ts>)

- **PublicFormQuery → PublicForm**. 공개 URL 최초 및 재조회, 새 판본 확인 때만 호출한다. query shareId?:ID 하나. 생략은 일반, 지정하면 W/F에 속한 H와 명시 귀속의 유효성을 검사한다. 다른 폼/공간·없는 H·미게시·없는 대상은 404 NOT_FOUND. 빈 값·중복은 400. 목 readPublic이 공유를 확인하지 않는 빈틈을 보완한다. 실패 시 일반 링크로 자동 재시도하지 않는다.
- `/f/:workspaceId/:formId`의 share를 shareId로 대응한다. embed=true는 브랜드를 숨기고 이때만 hideHeader=true로 표지·로고·제목 영역을 숨긴다. embed·hideHeader는 각각 생략/true/false만 허용하며 중복·다른 값은 오류다. 표시 오류 복구는 이 두 옵션만 초기화한다. 서버 권한·파일 판본·귀속을 바꾸지 않는다. 같은 URL은 재게시 후 최신본이다. 링크·iframe 복사는 H를 만들지 않는다.
- `Forms.ReadPublished`로 F 공유 후 새 문장의 F.publishedVersion과 최대 P.version·해당 유일 행의 일치(일치하는 무게시만 404), 최신 게시본과 같은 snapshot의 파일을 검사한다. 200은 formId:ID, publishedVersion:V, title·description 문자열, questions 배열, publicSettings 객체, allowedAssetRefs 배열. 게시 시각·publicationId·행위자·현재 편집본·응답·공유 대상은 불필요하다. 손상·필수 파일 누락·중복·잘못된 슬롯은 503 READ_FAILED, 이전 판으로 대체하지 않는다.
- 각 질문은 id:ID, type:[13종](#answers), title·description 문자열, required:boolean, options:[{id:ID,label:string}], attachmentRefId:ID|null. 순서·필수·개수는 [게시 계약](../DB-SCHEMA/FORM.md) 그대로다. publicSettings는 아래 14키 전부, 두 refId만 nullable, coverPreset·displayLogo·captcha는 boolean, 세 정렬은 left/center/right, Arial과 5개 HEX는 04 규격. 로고 숨김이면 logoRefId=null. download만 attachmentRefId 필수다. 각 공개 ref마다 정확히 하나의 PublicAssetRef(assetId·refId:ID, displayName:제공 파일 안전명 또는 이미지 null). `ASSET-02 use=public`에서 다시 최신 허용 여부를 확인한다.

07~12 예시는 01~06과 별개이며 한 F의 게시 1을 연 일반 방문이다. 요청 순서는 07→12 start→11 null→12 advance→파일 수신→08→11 accepted→09 목록/상세→10 전송→09 미관찰→10 확정→09 deleted다. 미관찰은 10의 전송과 최초 결합 사이에도 가능하다. 이 예시의 07은 query가 없다. 시각·키·ID·인명은 예시다.

```json
{"formId":"10000000-0000-4000-8000-000000000001","publishedVersion":1,"title":"의뢰","description":"","questions":[{"id":"20000000-0000-4000-8000-000000000001","type":"short","title":"주제","description":"","required":true,"options":[],"attachmentRefId":null},{"id":"20000000-0000-4000-8000-000000000002","type":"upload","title":"자료","description":"","required":false,"options":[],"attachmentRefId":null}],"publicSettings":{"backgroundRefId":null,"coverPreset":false,"logoRefId":null,"displayLogo":true,"logoAlignment":"center","titleAlignment":"left","submitAlignment":"center","font":"Arial","textColor":"#071b14","formColor":"#ffffff","pageColor":"#fafafa","submitColor":"#55aa2e","submitTextColor":"#ffffff","captcha":false},"allowedAssetRefs":[]}
```

<a id="api-form-12"></a>
## API-FORM-12 — 공개 제출 자격 발급·세대 교체

- **연결 요구·관계:** [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007)
- **HTTP·접근:** `POST /api/public/workspaces/:workspaceId/forms/:formId/submission-context` · start는 P+초기 비밀, advance는 S.

- **SubmissionContextRequest → SubmissionContext**. 최초 제출 가능한 방문과 완료 확인 후 명시한 추가 응답만 start. 최초 07의 실제 표시 판본을 쓴다. 이전 전송을 보정하거나 새 판으로 옮길 때는 advance. 두 요청의 body는 action:"start" 또는 "advance", publishedVersion:V, shareId?:ID|null(생략과 null은 일반). 신규 발급 요청이 현재 최신과 다르면 409 REVISION_CONFLICT, H는 07과 같아야 한다. U 내에서 귀속 변경 불가. 이전 입력/의도 ID·이메일·파일·proof를 body에 받지 않는다.
- start는 X-Submission-Init(브라우저의 별도 난수 32바이트, padding 없는 canonical base64url) 필수, advance는 X-Submission-Proof:D 필수. 두 경우 각각 201, body는 generation:V, publishedVersion:V, writeUntil:t, readUntil:t. P.captcha=true일 때만 추가 필수 captchaContext(32바이트의 정규 base64url 문자열, padding 없음). false는 키 금지. true에서 승인된 발급 설정을 고정할 수 없으면 새 U/G나 교체를 확정하지 않고 503 EXTERNAL_UNAVAILABLE이다. 기존 자격의 원 규격 복구 불가는 503 RESULT_UNKNOWN이다. 이 값은 [검증용 상관값](../DB-SCHEMA/FORM.md#captcha)으로 proof나 허가가 아니다. 승인된 검증 경로에만 쓰고 원문 기록·로그 금지. start의 X-Submission-Write와 X-Submission-Read에 각각 기밀 D·L을 반환하고 advance는 X-Submission-Write만 갱신한다. 발급 헤더는 불투명 단일 ASCII 값이다. 답변 가능 여부는 두 자격 수신과 실제 11 확인을 거쳐 FE가 판단한다. 11 GET은 확인한 사실을 쓰지 않으므로 서버가 과거 GET 실행 자체를 증명하지 않는다. 누락·혼합·판본 불일치 시 채택 금지. 201 재인계도 원 ID·기한을 유지한다.
- start는 발급 제한과 현재 게시본·H 검사 뒤 U와 G1 생성. 같은 W/F·최초 키에 한 U만 생성한다. 다른 W/F에서 UUID만 재사용한 요청은 독립 범위이며 과거 권한을 복원할 수 없다. 같은 키·초기 비밀·원 대상의 유실 복구는 미회수·변경 기한 안의 미접수 G1 OPEN에서만 가능하다. 원 입력과 현재 기한·제공 범위를 먼저 검사하고 최신 판 요구는 신규 생성에만 건다. 재게시 후에도 원 쌍을 받되 구 D로는 advance만 가능하다. 비밀 오류는 401, 같은 비밀에 다른 내용은 409 IDEMPOTENCY_MISMATCH. 한 응답의 정상 body와 두 헤더를 모두 확인하기 전 입력을 열지 않고 쌍 인수 후 초기 비밀을 폐기한다. 초기화만 시도했고 어느 실행자도 제출·수신하지 않았음이 확실한 경우에만 실패한 초기화를 버리고 최신본에서 다시 시작한다.
- advance는 L을 유지한 채 먼저 11 확인 후 이전 D와 새 키로 요청한다. 11에서 null을 봤어도 서버가 U 잠금 아래 실제 미접수·현 세대부터 확인한다. 통과 시 이전 G 종료와 다음 G 발급을 함께 확정한다. 이전 D가 현 G에 해당하면 그 P가 과거여도 가능하다. 이전 T2가 먼저면 409 ALREADY_ACCEPTED, 11로 이동. 교체가 먼저면 옛 명령은 409 STATE_CONFLICT. 판본·파일·답변 변경, 검증 만료·불명 뒤 새 검증 모두 이 경로다.
- 교체 응답 유실 시 직전 D+동일 키·원 H·후속 판본으로만 직계 후속 OPEN을 재인계한다. 현 미접수·기한·회수 검사는 유지한다. 이미 다시 게시됐다면 이 D는 다음 교체에만 쓸 수 있다. 경쟁 키·두 단계 전 D·후속 결합 뒤의 옛 요청에는 자격을 주지 않는다. 같은 교체 키의 다른 대상·판본·세대는 409 IDEMPOTENCY_MISMATCH. 다음 세대 고갈은 409 GENERATION_EXHAUSTED. 두 번째 교체가 먼저 도착해도 직전 D·순번이 맞아야 한다. 다른 키가 이기면 11만 허용하고 승자의 키를 추정하지 않는다. 최초 키의 지문과 교체·제출 키의 지문은 다른 목적이다. FE는 각 동작마다 새 키를 쓰며 서버는 교체끼리, 제출끼리만 U 전체에서 재사용을 막는다. 임의 재발급·연장·메일 복구 없음.

최초 요청과 201, 이어서 **제출 전** 같은 판의 보정 요청과 201 예시다. 기한 값은 정책 수치가 아니다.

```json
{"action":"start","publishedVersion":1,"shareId":null}
```

```json
{"generation":1,"publishedVersion":1,"writeUntil":"2026-12-27T03:00:00.000Z","readUntil":"2026-12-28T03:00:00.000Z"}
```

```json
{"action":"advance","publishedVersion":1,"shareId":null}
```

```json
{"generation":2,"publishedVersion":1,"writeUntil":"2026-12-27T03:00:00.000Z","readUntil":"2026-12-28T03:00:00.000Z"}
```

### 식별과 복구 한계

| 값 | 생성·목적 | 범위와 폐기 |
| --- | --- | --- |
| visit·location.key·state.formSubmissionIntent | 목 router의 방문·추가 응답 분기. live는 로컬 핸들로만 사용 | 동일 문서 방문의 메모리 연결 힌트. URL·history에는 자격·접수 ID·답변을 싣지 않는다 |
| U.id / G.id=submissionId | 서버 발급, 원 접수 잠금 / 파일 수신과 세대 연결 | 서버 내부만. U는 교체해도 유지, G는 미접수 교체마다 신규. 숫자 generation은 확인용이며 권한이 없다 |
| 최초 키와 초기 비밀 | FE가 최초 요청 전에 쌍으로 준비, 발급기만 검증 | 요청 유실 복구 외 재사용 금지. 둘 중 하나만으로 재인계 불가 |
| D / L | 서버 발급, 각각 변경 / 접수 확인, X-Submission-Proof에 한 종류만 | D는 현재 G 한정, 교체·마감·접수 후 변경 금지. L은 같은 U의 독립 마감까지. 두 값의 발급·재인계·사용 예외는 [DB 8절](../DB-SCHEMA/FORM.md#submission-transactions) |
| Idempotency-Key / X-Request-Id | FE 명령별 새 키 / 요청별 추적 ID | Retry는 명령 키만 유지. 12·08·10의 용도 분리. 10은 내부 02~06과 같은 키 영역. 로그인이나 접수 조회 증명 불가 |
| responseId / receiptId | 같은 T에서 서버가 별도 발급 | 내부 상세·삭제 / 공개 접수 일치 비교 전용. 둘 다 조회권 없음 |

활성 문서의 방문별 메모리로만 D·L과 전송 여부를 유지한다. 언어·같은 문서의 이동·가입 취소·뒤로/앞으로 복귀 시 재증명 가능한 동일 방문은 L로 11부터 확인한다. D만 남으면 접수 조회 불가, L만 남으면 확인만 한다. 초기 쌍 유실과 전송 이후 유실을 구분한다. 전송 키/입력만 잃었으면 11 후 유효한 D로 교체할 수 있다. 교체 자체가 불명이고 직전 키까지 잃었으면 세대를 추측하지 않는다. 각 자격은 자기 기한에 폐기하고 문서 폐기·공용 기기 사용자 변경 때 전체 메모리와 객체 URL을 지운다. 탭 복제·강한 새로고침·문서 종료·기기 변경 뒤 visit만 남으면 과거 확인과 자동 재제출을 차단한다. 동일 URL을 새로 연 별도 방문은 원 접수 복원을 주장할 수 없다. 독립 방문 간 중복 제거·영속 추적은 지원하지 않는다. 쿠키 차단 iframe도 같은 조건이다. 이보다 긴 복귀 보장이 필요하면 안전한 인계 수단의 승인과 수명 검증이 선행한다.

<a id="api-form-08"></a>
## API-FORM-08 — 공개 폼 응답 제출

- **연결 요구·관계:** [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007)
- **HTTP·접근:** `POST /api/public/workspaces/:workspaceId/forms/:formId/responses` · S+공개게시대상. [C02](COMMON.md#access)의 제한 자격과 공개 공간/게시 대상 검증을 적용한다.
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [타입별 제출 검증](<../../../../FE/user-web/src/features/forms/model/form-response.ts>)

- **SubmitResponse → SubmissionReceipt**. 11 초회 확인 뒤 유효한 명시 제출에만 호출한다. header X-Submission-Proof:D와 명령 키. body publishedVersion:V, shareId?:ID|null, firstName·lastName·email:string, answers:객체, captchaProof?:허용 규격의 비어 있지 않은 문자열. FE는 URL의 share를 매핑하고 서버는 요청의 H 또는 일반 링크 여부를 D와 비교한다. 고객·프로젝트·작성자·시각·원 의도·receiptId는 입력 금지.
- 이름·성·이메일 초깃값은 각각 빈 문자열, answers는 {}, 목 captcha는 false. 이름 둘은 각각 **원문** UTF-16 1..200이고 ECMAScript trim 뒤 비공백, 이메일은 원문 ≤254와 trim 뒤 `^[^\s@]+@[^\s@]+\.[^\s@]+$` 전체 일치. SQL btrim으로 대체하지 않는다. 세 값은 trim 결과를 지문·DB·인가된 상세에 동일하게 사용한다. 표시명은 firstName+공백+lastName. 메일 대소문자와 조합형·내부 공백·탭·줄바꿈을 변경하지 않는다. 메일 내부 공백은 거절한다. 단일 줄 입력의 브라우저 변환 이후 실제 FE 문자열이 기준이다. 일반 텍스트의 다른 제어문자는 출력 때 안전한 텍스트로 취급하고 헤더·추적에 넣지 않는다. 유효 형식이 실존·소유·자동 고객 연결을 증명하지 않는다.
- 구문과 자격·W/F/H·원 G/P로 입력을 해석한 뒤 **이미 확정한 U부터** 대조한다. 이미 교체된 세대의 D는 교체 재인계 외 409 STATE_CONFLICT로 막는다. 유효한 최종 G의 같은 키·다른 결합은 409 IDEMPOTENCY_MISMATCH. 기접수의 동일 성공 또는 다른 키는 409 ALREADY_ACCEPTED, L의 11만 안내한다. 현재 판본이나 당시 파일·검증 재통과를 요구하지 않는다. 미접수에만 신규 실행을 위해 현 G와 최신 게시 판본을 검사한다. 미접수 상태에서 구 G가 결합했던 명령 키도 새 G에 재사용하면 409 IDEMPOTENCY_MISMATCH다. 같은 G의 다른 키는 409 STATE_CONFLICT, 같은 키·같은 결합은 VERIFYING이면 409 OPERATION_PENDING, READY이면 아래 T2만, CLOSED면 새 세대 필요. 유효한 최종 D의 소지자는 중복 거절로 접수 사실을 추론할 수 있다. 이 제한된 정보 외 접수 ID·시각·본문은 주지 않는다. 일반 링크나 무효 D로는 이 분기를 관찰할 수 없다.
- T1은 필드·답변·파일·P 조건을 확인해 명령을 결합한다. D는 항상 필요하다. 이 문단의 proof는 captchaProof이며 원 P.captcha=false는 금지, true 신규는 필수다. 미리보기·목 체크 표시와 다른 값이다. [검증 허가와 결과](../DB-SCHEMA/FORM.md#captcha)대로 외부 확인 한 번, 검증 승인 T 이후 기한 안의 READY만 사용한다. 결합 뒤 동일 명령 확인·재개에는 proof를 생략할 수 있고 다시 보내도 재검증·교체하지 않는다. 새 검증은 새 G로만 가능하다. 누락·구문 실패는 400, 확정 거절·재사용·만료는 409 CAPTCHA_REQUIRED, 불명은 503 EXTERNAL_UNAVAILABLE. 승인 후 재게시·회수·세대 변경을 이기지 못한다.
- T2는 [최종 조건·파일 원자성](../DB-SCHEMA/FORM.md#response-files)대로 G 소모·R·receipt·ANSWER·증거 사용·이력 전부 성공해야 201이다. C06에서 성공 본문 재생을 분리한 이유는 소모된 D에 접수 열람권을 주지 않기 위해서다. 201 body는 11의 비어 있지 않은 결과다. 실제 메일·공유 발송·응답자 확인·계정 생성 효과는 없다. 실패하면 해당 T만 되돌리고 T1/검증 상태와 파일 수신 결과를 분리한다. 전송 결과 불명은 11이 먼저다.

<a id="answers"></a>
### v1 답변 계약 · 08 입력과 09 상세·인쇄 공통

answers의 키는 P 안의 질문 id 원문이다. 스칼라 변환·중복·타 판본 전용 키·prototype 상속·다른 질문 옵션을 차단한다. 키와 구조 검사→게시 순서로 required·타입·범위→동일 G의 파일 확인 순서다. 선택 항목의 누락/JSON null, 문자열의 trim 공란, multiple의 []는 무응답이며 필수이면 거절한다. 목의 빈 값 선검사가 우연히 통과시키는 숫자 질문의 []나 upload의 빈 문자열 등 이종 빈 값은 보내지 않는다. 입력기의 유효한 비움은 해당 형식 그대로 보낸다. 표시 전용 두 요소는 예외다. JSON 숫자·boolean을 답 문자열로 바꾸지 않는다.

| 게시 type · 입력 | FE → HTTP → 저장 | 검사와 상세·인쇄 표현 |
| --- | --- | --- |
| short · 한 줄 | string 원문 | 텍스트 길이 검사, 원문 |
| long · 여러 줄 | string 원문 | 길이 검사, 줄바꿈 포함 원문 |
| number · decimal 키보드 | string 원문 | 길이 검사 후 아래 유한 십진 검사. 반올림한 수로 보여주지 않는다 |
| single · 라디오 | string, trim 후 비어 있지 않으면 정확한 옵션 ID | 한 개, P의 해당 label |
| multiple · 체크 | string[] | 해당 질문의 서로 다른 ID 0..옵션 수, 선택 순서 유지. P의 label 목록 |
| date · 직접/달력 | string 원문 | 길이 검사 후 YYYY-MM-DD, 1900~9999년 달력일 왕복. 1900-02-29 거절, 2000-02-29 허용. instant 변환 없음 |
| content · 설명 | 입력 없음, required=false | 누락·null·정확한 ""만 허용. 공백·[] 거절, 상세에서 제외 |
| download · 공개 제공 | 입력 없음, required=false | content와 동일. 답변 첨부가 아니다 |
| upload · 단일 파일 | 로컬 Blob → {assetId:ID} → {refId:ID} | 한 질문 한 파일만. 상세의 인가된 메타데이터로 별도 읽기 |
| dropdown · select | string | single과 같고 초기 빈 선택 허용 여부는 required로 결정 |
| rating · 별 라디오 | string 원문 | 길이 검사 후 "1".."5" 한 자리만. 점수 계산 없음 |
| website · URL 키보드 | string 원문 | 길이 검사 후 base 없는 WHATWG URL 해석 성공, http: 또는 https:와 hostname 필수. 텍스트만 표시, 자동 요청 없음 |
| phone · tel | string 원문 | 길이 검사 후 `^[+\d\s().-]+$`와 ASCII 숫자 하나 이상. 국제 번호 정규화 없음 |

- 여기서 길이 검사는 문자열의 **trim 결과**가 4000 UTF-16 단위 이내인지 보는 검사다. 한글·일본어 BMP 1, 이모지 보통 2, 결합문자 각각, CRLF 2·LF/탭 1이다. 지문·저장에는 답 원문을 사용한다. 누락·null·""·[]의 차이도 유지한다. 상세의 빈 값은 대시, 공백뿐인 선택형은 미선택(원문 유지, 임의 label 사용 금지), 나머지 공백 문자열은 원문, 기록 표본의 누락 안내는 개발 표본에서만 사용한다.
- number는 trim 후 `^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$`와 유한 JS Number 절댓값 ≤9007199254740991. 0·-0·+01·.5·1. 허용, 지수·쉼표·Infinity·NaN·9007199254740992 거절. 긴 소수의 이진 변환 오차 때문에 이 검사는 수학적 정밀도를 보장하지 않는다. 비교기에만 변환하고 문자열을 보존한다. 선택지는 trim으로 ID를 보정하지 않는다. 문구가 같아도 다른 ID다.
- 07의 게시 당시 순서·표현과 09의 당시 질문/선택지를 같은 v1 읽기 규격으로 고정한다. 삭제·변경된 현 C/S의 title이나 옵션으로 이전 R을 복원하지 않는다. 규격 누락·참조 불일치는 503, 최신값 대입 금지.
- 최대 100문항 × 4000 = 400,000단위의 **trim 후** 답 문자열이면 3바이트 문자만으로 1,200,000바이트, 전부 JSON escape면 2,400,000바이트에 키·이름·구조가 별도다. multiple 100×50개 UUID는 compact 배열 내용만 194,900바이트(대괄호 제외). 양끝 공백과 전송 escape로 실제 요청 상한은 이 계산에서 나오지 않는다. 07·09도 [게시 입력 비용](../DB-SCHEMA/FORM.md)상 선택지 문구만 최대 250만 단위다. parser·정규화·지문·jsonb·응답 복사와 동시 요청의 합을 측정해 압축 해제 전후 본문·메모리·시간 한도를 프록시부터 맞춘다. 무제한 수용·조용한 절삭·현재 Nest 기본값으로의 호환을 전제하지 않는다. 승인 전 Q-026, 초과는 413.
- ASSET-01은 D와 폼·게시·해당 upload 질문을 지정해 먼저 개별 수신한다. 파일명 원문 ≤200·trim 비공백, 1..2,097,152바이트, PDF·text/plain·PNG·JPEG·WebP. 목의 accept/MIME와 서버의 확장자·안전명·실제 내용 검사를 구분한다. 최대로 100개 선택 시 209,715,200바이트이며 교체·미사용분은 별도다. 합산 운영 한도를 이 계산으로 정하지 않는다. 실패한 교체는 기존 선택과 오류를 표시하고 해소 전 제출 차단. 로컬 미리보기 우선, 서버 임시본 확인만 ASSET-02 use=stage+assetId+D. 다른 질문·세대·판본·소유자·이미 연결한 자산은 금지한다.

세대 2에서 별도 수신한 파일을 선택한 POST 및 201 예시다.

```json
{"publishedVersion":1,"shareId":null,"firstName":" 민서 ","lastName":"김","email":"Form@example.test","answers":{"20000000-0000-4000-8000-000000000001":" 시안 ","20000000-0000-4000-8000-000000000002":{"assetId":"30000000-0000-4000-8000-000000000001"}}}
```

```json
{"receipt":{"id":"40000000-0000-4000-8000-000000000001","formId":"10000000-0000-4000-8000-000000000001","publishedVersion":1,"createdAt":"2026-12-27T02:00:00.000Z","status":"accepted"}}
```

<a id="api-form-11"></a>
## API-FORM-11 — 동일 공개 제출 의도의 접수 확인

- **연결 요구·관계:** [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007)
- **HTTP·접근:** `GET /api/public/workspaces/:workspaceId/forms/:formId/submission-receipt` · S. 공개 대상과 비추측 제출 의도 proof를 검증하며 로그인 계정/입력 이메일을 제출자 증명으로 쓰지 않는다.
- **근거·관측:** [접수 조회 훅](<../../../../FE/user-web/src/features/forms/hooks/use-form-response.ts>) · [폼 store](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>)

- **ReadSubmissionReceipt**. 제출 전·동일 방문 복귀·전송 유실·201 직후·오류 재확인. query/body·명령 키 없음. X-Submission-Proof:L 단독. 원 의도 공유 잠금 뒤 새 SQL로 U의 자격과 R 유일 접수를 읽는다. 최신 게시 판본·H 발송 성공·변경권·답변·CAPTCHA 재검증에 의존하지 않는다. 원 P를 유지하며 10 뒤에도 결과는 동일하다.
- 200 receipt는 null 또는 {id:공개 receiptId,formId:ID,publishedVersion:V,createdAt:t,status:"accepted"}. 최초 미제출·아직 도착하지 않은 POST·진행 중·미확정은 모두 현재 접수 없음이다. **null은 늦은 성공을 배제하지 않는다.** 최초 전송 전, 두 자격을 갖추고 현재 07이 유효한 경우에만 즉시 입력을 연다. 전송한 방문은 원 입력·키 재개 또는 12 교체가 필요하다. 삭제·제출자·내부 식별자·미접수 이유·진행률은 반환하지 않는다.
- L 누락·위조·목적 오류·마감·회수는 401 AUTH_REQUIRED, 자격 유실은 FE 확인 불가, 손상·구 판독 불가는 503 RESULT_UNKNOWN. 발급 이력이나 내부 R을 공개 탐색할 다른 수단은 없다. 이미 받은 201과 다른 결과(판본·폼·ID·시각 포함), null, 503이면 성공 표식을 유지하고 재확인/대사만 한다.

12 start 직후 첫 조회(advance 전에도 같은 null을 확인)와 예시 08 후의 재조회(재게시·삭제 후에도 L 유효 시 동일)다.

```json
{"receipt":null}
```

```json
{"receipt":{"id":"40000000-0000-4000-8000-000000000001","formId":"10000000-0000-4000-8000-000000000001","publishedVersion":1,"createdAt":"2026-12-27T02:00:00.000Z","status":"accepted"}}
```

<a id="api-form-09"></a>
## API-FORM-09 — 내부 응답 목록·상세

- **연결 요구·관계:** [REQ-FRM-006](../../FUNCTIONAL_SPEC.md#fn-req-frm-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-006) · [REQ-FRM-008](../../FUNCTIONAL_SPEC.md#fn-req-frm-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-008)
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/forms/:formId/responses` · 목록·상세는 N과 대상 범위, deleteResult는 O와 원 범위. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>)

- **ResponseQuery**. 200. `view` 필수, 아래 query 조합만 허용한다. formView=responses, responseAction=view/delete, 출처·복귀·인쇄용 표시 상태는 라우터가 관리한다. responseId 없이 action만 지정, 모르는 동작·정렬·중복·타 출처·생성 경로 혼합은 오류와 안전한 복귀다. 첫 행/전체 범위로 자동 대체하지 않는다. 삭제는 URL 진입만으로 실행하지 않는다.

| view | 추가 입력과 호출 | 최소 출력 |
| --- | --- | --- |
| list | 목록·검색·복귀. 01과 같은 page·pageSize 선택. responseId 금지 | view, formId:ID, title:현재 C 제목, published:boolean, canShare:boolean, hasAny:boolean, items:Summary[], total·page·pageSize:01과 동일 |
| detail | responseId:ID 필수, 페이지 금지. 메뉴·직접 링크·이전/다음·삭제 확인과 고객 경유 상세 | view, formId, title, published, canShare, response:Summary 확장, previousId·nextId:ID 또는 null. 삭제 확인만 필요하고 유효한 목록 행이 있으면 본문 선조회 불필요 |
| deleteResult | responseId:ID와 X-Form-Delete-Result:원 10 키만 필수. 현재 O·원 범위 검사. 다른 query·검색 헤더 금지 | view, state:"deleted"(APPLIED), "unobserved"(키 미관찰), "bound"(결합됨), "closed"(미적용 마감). bound만 canResume:boolean 필수. 다른 키의 삭제 사실이나 R 원문을 복원하지 않는다 |

- list/detail은 선택 clientId 또는 projectId 한 개까지, responseOrder?:desc(기본)/asc. 고객 출처는 해당 고객에 연결한 미삭제 R, 프로젝트 출처는 명시 H 또는 R이 있는 해당 F의 그 프로젝트 응답만 허용한다. 출처가 없는 일반 목록도 현재 행별 권한을 검사한다. 마지막 삭제 후 고객 행이 사라지면 출처 탭으로 복귀한다. 삭제 결과 확인은 기존 R의 고정 귀속과 원 M/A·현재 O/J로 판단하고 현재 목록 잔존을 요구하지 않는다. K가 다른 operation이면 409, 이미 최소화됐거나 확인 기한을 넘겼으면 410 RESULT_EXPIRED다. 미관찰도 현 O·R 고정 귀속까지 확인하고, 같은 원 키가 다른 대상에 결합됐다면 409 IDEMPOTENCY_MISMATCH다. 행/소속 접근을 잃었으면 은닉한다.
- list/detail만 X-Form-Search 선택(trim 후 비어 있지 않은 UTF-8 검색어(대소문자 유지)을 padding 없는 base64url로 전송). 검색창 trim 공란은 헤더를 생략한다. 잘못된 인코딩·빈 헤더는 400이다. 목 responseSearch는 URL에 있으므로 live는 방문 내 메모리로 유지하고 과거 링크는 처음 읽은 뒤 민감어를 replace로 제거한다. 헤더는 암호화가 아니므로 마스킹한다. 요청 한도 초과 431 HEADER_TOO_LARGE, 잘라 검색하지 않는다. `(displayName+" "+email).toLowerCase().includes(query.trim().toLowerCase())`와 일치하도록 ECMAScript Unicode 판·대소문자·공백·리터럴 비교를 고정한다. SQL wildcard와 정렬 규칙에 맡기지 않는다.
- 존재·인가·삭제 제외→목록만 같은 범위의 검색 전 hasAny 계산→검색→createdAt 지정 방향, 동률 ID 오름차순→전체 total과 페이지 또는 전후 ID를 같은 읽기 시점에 계산한다. 빈 items와 503 구분. 상세가 검색 밖이나 대상 범위 안이면 열되 양 옆은 null, 첫/끝은 해당 방향 null. 목록 마지막 행에 탐색을 가두지 않는다. 페이지 간 쓰기로 중복·누락 가능, 현재 조건으로 다시 읽고 범위 밖이면 마지막 유효 페이지를 다시 요청한다. 부분 목록을 전체 집계로 사용하지 않는다.
- Summary={responseId:ID,displayName:string,email:string,createdAt:t,clientId:ID|null}. 고객 이동은 명시 귀속과 현재 허용된 ID로만, 다음 화면이 재인가한다. canShare는 **메일 탭**의 O·현재 게시·필요 J 표시 힌트다. 목 FormShareButton의 창 전체 차단값으로 쓰지 않는다. N이 현재 볼 수 있는 게시 폼은 W와 formId로 기본 링크·임베드를 복사한다. 응답의 과거 publishedVersion, 응답 ID·수신자·shareId를 기본 링크에 넣지 않는다. 메일 후보·확정은 06의 현재 O와 대상별 검사를 별도로 거친다. detail은 여기에 firstName·lastName·submittedTitle:string, publishedVersion:V, questions:[{id:ID,type,title,options:[{id,label}]}], answers:08의 보존형, answerAssetRefs:AssetRef[]를 추가한다. 당시 게시 순서에서 content·download 제외, 답변도 표시 대상만. upload는 refId로만 목록의 한 AssetRef와 매칭, ASSET-02 use=member + workspaceId·assetId·refId 재인가. 인쇄용 모드는 동일 상세의 로컬 표현이며 실제 인쇄 완료나 다운로드 기록이 아니다.
- N의 표시명·메일·본문은 해당 목록 검색과 응답 열람으로 제한한다. 검색·집계에는 answers와 P 전체를 읽지 않는다. 01의 client/project 카드, 09의 실제 응답 탐색·상세, 10 삭제, 이후 화면의 고객 API가 각각 책임을 갖는다.

`?view=list&page=1`과 `?view=detail&responseId=50000000-0000-4000-8000-000000000001`의 200이다.

```json
{"view":"list","hasAny":true,"formId":"10000000-0000-4000-8000-000000000001","title":"의뢰","published":true,"canShare":true,"items":[{"responseId":"50000000-0000-4000-8000-000000000001","displayName":"민서 김","email":"Form@example.test","createdAt":"2026-12-27T02:00:00.000Z","clientId":null}],"total":1,"page":1,"pageSize":50}
```

```json
{"view":"detail","formId":"10000000-0000-4000-8000-000000000001","title":"의뢰","published":true,"canShare":true,"previousId":null,"nextId":null,"response":{"responseId":"50000000-0000-4000-8000-000000000001","displayName":"민서 김","email":"Form@example.test","createdAt":"2026-12-27T02:00:00.000Z","clientId":null,"firstName":"민서","lastName":"김","submittedTitle":"의뢰","publishedVersion":1,"questions":[{"id":"20000000-0000-4000-8000-000000000001","type":"short","title":"주제","options":[]},{"id":"20000000-0000-4000-8000-000000000002","type":"upload","title":"자료","options":[]}],"answers":{"20000000-0000-4000-8000-000000000001":" 시안 ","20000000-0000-4000-8000-000000000002":{"refId":"60000000-0000-4000-8000-000000000001"}},"answerAssetRefs":[{"assetId":"30000000-0000-4000-8000-000000000001","refId":"60000000-0000-4000-8000-000000000001","displayName":"brief.pdf","mediaType":"application/pdf","sizeBytes":1024}]}}
```

삭제 결과 예시다. `?view=deleteResult&responseId=50000000-0000-4000-8000-000000000001`, 10에서 같은 키가 아직 보이지 않을 때와 적용 후다. 도중에는 `{"view":"deleteResult","state":"bound","canResume":true}`처럼 반환한다. 같은 원 실행 세대·활성 R·기한 내·현재 실행 가능 조건에서만 true, 실제 재개는 10에서 재검사한다. 미적용 마감은 `{"view":"deleteResult","state":"closed"}`다.

```json
{"view":"deleteResult","state":"unobserved"}
```

```json
{"view":"deleteResult","state":"deleted"}
```

<a id="api-form-10"></a>
## API-FORM-10 — 응답 한 건 삭제

- **연결 요구·관계:** [REQ-FRM-008](../../FUNCTIONAL_SPEC.md#fn-req-frm-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-008)
- **HTTP·접근:** `DELETE /api/workspaces/:workspaceId/forms/:formId/responses/:responseId` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>)

- **DeleteResponse**. 메뉴의 응답 한 건 확인창에서 현재 Owner가 확정할 때만 호출한다. 기존 상세의 대상도 같은 자격을 다시 검사한다. 예시 경로 끝 `/responses/50000000-0000-4000-8000-000000000001`. query·body·expectedRevision 없음, 성공 **204 본문 없음**. R은 편집·복원이 없고 ID 재사용 불가다. 현재 게시 판본은 삭제 기대값이 아니다. 목은 확인창 hook 생성 때 키를 준비한다. live는 확인창의 W/M/A·F/R·세션 세대와 키를 고정하고 최초 명시 확인 때만 전송한다.
- [삭제 결합과 적용](../DB-SCHEMA/FORM.md#delete-bind). T1에서 현재 O와 R의 W/F·고객/J 검증→원 키 확인→미삭제 R과 K BOUND 확정. T2에서 권한·대상·실행 지문과 기한 재검사→R과 전용 ANSWER 보호→숨김·삭제 이력·K 적용·링크 RETAINED 공동 확정. T2 rollback이면 결합이 남는다. 다른 응답·H·P·고객·프로젝트·U 접수는 유지한다. 물리 삭제·보존 종료는 10에서 하지 않는다. 새 01/09·고객/프로젝트·활동에서 숨긴다.
- 같은 실행 세대·키·대상 재시도는 기한 안에만 204. 원 키 다른 대상 409 IDEMPOTENCY_MISMATCH, 타 공간/폼·다른 키의 기삭제 대상 404, 세대 변경 시 재실행 금지. 결과 불명은 09 deleteResult, 같은 소속 재로그인도 현재 권한 아래 확인만 가능하다. 410 RESULT_EXPIRED 이후 재실행 금지. 미관찰(이전 요청 지연 가능) 또는 bound의 canResume=true이면 같은 실행 세대·키·ID로만 재시도한다. 실행 세대 불일치·closed·실행 마감은 409 STATE_CONFLICT, 확인 마감이 우선이다. 09는 마감까지 적용 사실 또는 미적용 상태만 반환한다. 키 유실·세대 종료 시 목록에서 사라진 사실만으로 원 성공을 추정하지 않는다. 204 이후 새 조회 실패는 조회만 다시 한다.

<a id="response-errors"></a>
### 오류·이력·관측과 용량

[C05](COMMON.md)와 위 5-21의 statusCode·error 및 선택 message/field/retryable을 따른다. 예시는 `{"statusCode":409,"error":"REVISION_CONFLICT","retryable":false}`. field는 안전한 필드 경로만, 잘못된 키 원문·내부 사유·타인 상태를 담지 않는다.

| 적용·status와 error | 복구와 관측 |
| --- | --- |
| 전부 400 VALIDATION_FAILED / INVALID_RELATION, JSON 413 PAYLOAD_TOO_LARGE / 415 UNSUPPORTED_MEDIA_TYPE | 필드/관계·전송 조건을 보정한다. 자동 재전송 금지. 임시 파일 오류는 ASSET의 별도 413·415와 구분 |
| S 및 App 401 AUTH_REQUIRED, App 세션 만료 401 SESSION_EXPIRED, 권한·Origin 403 FORBIDDEN, 대상 은닉 404 NOT_FOUND | S 실패로 App refresh 금지. 세션·소속 변경 시 내부 권한·화면 폐기. 교차 대상·게시 부재를 오류로 표시 |
| 08·12 및 내부 소속 비교 409 REVISION_CONFLICT, 변경 불가 409 STATE_CONFLICT | 판본/소속을 재조회한다. 판본 충돌은 사용자 재확인과 세대 교체 전 제출 불가. 만료 파일을 자동 대체하지 않는다 |
| 08·10·12 및 09 결과의 409 IDEMPOTENCY_MISMATCH, 08 검증 중 또는 09 결과·10의 원 키 잠금 대기 409 OPERATION_PENDING, 개별 절의 409·410 | 최초 요청을 찾아 확인한다. 09·11 자체 조회는 명령을 생성하지 않는다. 충돌·기한 초과를 임의 신규 처리하지 않는다 |
| 전부 429 RATE_LIMITED, 503 READ_FAILED / WRITE_FAILED / RESULT_UNKNOWN, 공급자 불명 503 EXTERNAL_UNAVAILABLE, 예상 밖 500 INTERNAL_ERROR | 11 잠금 시간 초과는 503 RESULT_UNKNOWN, 일반 조회 시간 초과는 503 READ_FAILED다. 읽기 실패를 없음으로 바꾸지 않는다. 확정 불명은 결과부터, 재확인도 실패하면 기존 입력/성공 상태를 분리해 유지한다. 장애와 거절을 같은 자동 Retry로 묶지 않는다 |

- event key는 `onehand.form.{동작}.{succeeded/failed/replayed}`의 단일 조합이다. 07 public, 08 submit, 09 response.list·response.detail·response.deleteResult, 10 response.delete, 11 receipt, 12 context.start·context.advance, 외부 검증 captcha.verify. replayed는 실제 10·12 원 성공 재인계에만 사용한다. 성공·확인 info, 입력 debug, 거절·제한·경합 warn, 손상·외부/저장 불명 error. trace ID·안전한 처리 결과·시간만 logger port로 보낸다. 필수 이력은 U/G나 R과 동작·시각·판본·결과, 내부 변경은 K 결합·적용·마감 및 원 M/A까지 같은 T에 남긴다. 단순 GET과 거절 관측은 업무 변경과 분리한다.
- **비공개 원문**. 이름·메일·답변은 R에만 검색·열람용 text/jsonb, 표시명은 파생, 파일명은 Assets의 인가된 표시값이다. 완료 화면의 가입 준비 메일은 FE의 현재 입력에서만 유지하고 11에서 되받지 않는다. H와 프로젝트·고객은 귀속 ID만 연결한다. DB·저장소·백업은 접근 통제·전송 및 저장 암호화와 복원 후 재폐기, 별도 필드 보호가 필요하면 이름 검색 호환까지 확인한다. U/G의 키 지문과 receipt·삭제 이력도 보호 대상이다. proof·초기 비밀·원 명령 키·공급자 원문은 업무 DB·브라우저 영속 저장·기록 금지. 용도별 보호 키는 별도 비밀 관리, 구 판 검증·복원 불가 시 신규 판정 금지.
- URL·search·share·본문·첨부·쿠키·Authorization·소속·Idempotency-Key·X-Submission-* 양방향·X-Form-Search·X-Form-Delete-Result·captchaContext·지문은 접근 로그·APM·외부 분석·오류·콘솔에서 제거한다. public 링크의 share는 열람자가 복사할 수 있다. no-referrer, noindex, private/no-store와 CDN·서비스워커 우회, 텍스트/속성 escaping, CSP script-src와 승인된 frame-ancestors, 검증되지 않은 postMessage 금지. 외부 iframe 범위는 검증 전 넓히지 않는다. 답변·자격은 URL에 두지 않는다.
- 07 조회 폭주, 12 발급·교체, 11 조회, 08 제출·검증과 ASSET 임시 업로드에 출처·W/F·U별 요청/동시성·바이트·시간·미사용 총량 제한을 함께 둔다. 개별 U만으로 신규 발급 남용을 막을 수 없다. 신뢰한 프록시의 단기 제한 정보 외 IP·UA 영속 프로필을 두지 않는다. 승인된 정책·실측 전 수치와 제공 가능 규모는 미결이다. 제한 중에도 기존 승인 결과를 새 POST로 돌리지 않는다.

### FE 수명과 연결 조회

1. PublicFormEntry와 usePublicFormQuery의 방문 키·현재 snapshot·gcTime 0·자동 retry 없음은 live에서도 분리한다. 방문별 07 성공 후 신규만 12→11이다. 복귀는 L의 11로 원 결과 확인이 새 판본 입력보다 먼저다. 07 실패가 과거 접수 소실 근거는 아니다. initial.checked 실패·조회 중에는 입력과 제출을 막고 확인만 재시도한다. 목의 retained는 일시적인 재조회 실패에 현재 방문의 원문만 남긴다. 실패 중 새 제출은 막고 다른 대상·권한 오류면 표시도 폐기한다. 명시적 reload는 이전 panel을 종료하되 원 의도는 유지한다. 언어 변경으로 답변·세대·파일·확인 결과를 바꾸지 않는다.
2. 최초 유효 제출은 대상·판본·입력 사본·파일·키를 고정한다. 동시 클릭·in-flight 수정 차단, 보정 초안과 전송 사본을 분리한다. 목은 저장 직후 saved와 lookup을 나눈다. live도 201 직후 성공 ID를 먼저 보관하고 11 실패 시 needsLookup만 남긴다. 201 유실 시 11의 같은 U 접수는 그 U가 끝났다는 뜻이다. 경쟁 탭에서 어떤 답변이 이겼는지 추정하지 않는다. 최신 07이 바뀌면 이전 입력을 보존하되 같은 ID라도 변경된 옵션·required·파일을 자동 이전하지 않고 새 판본과 다시 확인한다.
3. 입력 지우기·취소·닫기·Escape·이탈은 local pending·초점·URL만 정리하고 원 의도의 전송 여부를 잊지 않는다. AbortController는 서버 rollback이 아니다. 전송 후 보정은 11→12로만 새 G를 얻는다. 파일 유실은 재선택, 새 G는 재수신한다. 확인된 완료에서만 추가 응답을 명시해 state의 새 방문 핸들과 새 U를 쓴다. 완료 후 가입 이동은 유효한 표시 이메일만 현행 화면 상태로 넘기고 가입 취소는 같은 방문으로 복귀한다. L·영수증·답변을 가입 API와 교환하지 않는다.
4. 내부 live adapter는 목 store 통합 배열 대신 01·09·10 및 ASSET을 목적별로 사용한다. 방문·로그인/소속/접근 판·W/F·출처·검색·정렬·페이지·상세 ID까지 일치할 때만 일반 읽기를 합친다. 11·결과·자격·변경은 병합 금지. reset·publish·뒤로/앞으로·동일 URL 재진입·다른 폼·사용자 교체 뒤 이전 성공/오류/finally/Retry·토스트를 새 화면에 적용하지 않는다. 권한 회수·삭제·교체 시 Blob URL·캐시도 해제한다.
5. 삭제 확인 중 변경 불가한 원 키·대상·실행 세대와 닫기 복귀 초점을 고정한다. 204 이후 삭제 행의 상세·인쇄·첨부 접근을 닫고 필터·출처를 유지한 채 목록과 요약만 재조회한다. 조회 실패로 삭제를 반복하지 않는다. 삭제된 상세 URL은 오류와 안전한 목록 복귀다. 최근 접수·삭제에 영향받는 01·09·고객/프로젝트·활동은 현재 권한으로 다시 읽는다. 익명 세션에서 다른 사용자의 브라우저에 자동 publish를 보장하지 않는다.
6. IME 조합 중과 compositionend 직후의 같은 Enter를 중복 처리하지 않는다. 첫 오류 필드/alert·수신 오류·이전/다음·삭제 확인창의 초점과 Escape·키보드 순서를 유지한다. 이미 외부로 옮긴 초점을 늦은 응답으로 끌어오지 않는다. 좁은 화면·확대·다국어·화면 낭독, print 스타일과 파일 해제는 실행 확인 대상이다.

### 협력과 후속 확인

- 일반 링크·단순 복사는 귀속 없음. 명시한 H는 W/F와 H에 고정된 고객·선택 프로젝트의 유효 범위를 Forms가 내부 port로 재검사한다. 제출자의 J를 요구하거나 고객 정보를 반환하지 않는다. 최초 저장된 ID와 현재 W·고객·프로젝트 귀속의 불일치나 끊어진 관계는 신규 발급·제출에서 거절한다. 과거 R·H의 연결을 현재 표시명·담당자로 갱신하지 않는다. 담당자 변경·이름 수정·메일 전달·실패·결과 불명으로 귀속을 재추측하지 않는다. 전달받은 제3자·다른 입력 이메일도 H가 가리킨 업무 문맥으로만 분류한다. H의 존재는 발송·수신자 본인의 증명이 아니다. H=P1, 실제 R=P2도 유효하다.
- 01·홈이 `Responses.VisibleSummary(W,현재 주체,폼/고객/프로젝트 조건,tx)`로 같은 시점·행별 권한의 미삭제 R만 읽는다. F 전체 건수는 해당 F, client는 그 고객의 여러 F에 대한 제출 제목·표시명·이동 ID만, project는 그 프로젝트의 H 또는 R로 F를 합집합·중복 제거한 후 **R만 선집계**한다. 같은 H 반복·여러 파일·질문으로 수를 곱하지 않는다. H만 있으면 client 행 없음, project는 0건 카드 유지. 마지막 R 삭제 뒤에도 H가 있으면 연결 유지한다. 명시 R만인 과거 연결은 근거 검증 전 이행 금지, 새 익명 응답에 프로젝트만 지정할 수 없다.
- 5-29는 허용된 응답 활동에 제출 시각·제출 제목·표시명·이동 ID만 사용하고 이메일 fallback을 제거한다. 프로젝트 활동에는 해당 귀속만 들어간다. 전체 공개 검색·별도 응답 내보내기·자동 알림은 없다. 같은 모듈의 조회와 다른 모듈의 공개 port에 HTTP 호출 수를 더하지 않는다.
- 후속 구현에서 [규칙](../../DESIGN_WORK_RULES.md)대로 BE controller/DTO·application/port·Prisma mapper·예외와 권한/트랜잭션 경계, FE 이름 있는 컴포넌트·hook·handler·adapter에 한글 기능·이유·의미·단계 주석, 물리 테이블·열 COMMENT를 대조한다. [정적 점검과 미실행 항목](../../EXECUTION_PLAN.md#stage5-22-draft-20261227)을 함께 인계한다. 계약은 draft다.

### 전송 분기 보충과 확인 순서

- 08·11·12의 필수 제한 헤더 부재·목적/형식/기한·회수 실패는 401 AUTH_REQUIRED, 이중 자격은 400 VALIDATION_FAILED다. 인증된 문맥을 다른 W/F·H에 사용하면 404 NOT_FOUND. 검증 키 자체의 유실은 위조로 단정하지 않고 503 RESULT_UNKNOWN이다. ASSET-01·02는 [파일 고유 은닉 규칙](ASSET_API.md)을 적용한다. 유효한 변경권으로 08에 보낸 미지 질문·옵션/표시 전용 값 오류는 400, 같은 질문의 만료·소모 파일은 409 STATE_CONFLICT, 타인 파일은 404다.
- 같은 U의 G1에서 최초 POST가 지연된 채 11이 null이면 G1을 유지한 동일 전송 또는 12 advance만 허용한다. G2 발급 성공은 G1의 미접수와 실행 종료를 함께 보장한다. G1이 먼저 성공하면 교체가 실패하고 G2용 수정 초안을 보낸 적 없는 상태로 남긴다. 11의 결과를 그 수정안 승인으로 표시하지 않는다. 다른 U의 동일 이메일·동일 답변은 독립 제출이다.
- P1에서 실제 성공 후 P2로 바뀌었으면 같은 U에서 L이 가리키는 P1 receipt를 유지한다. P1의 OPEN 파일·검증 허가만 있고 P2가 먼저면 P2 재조회→확인→같은 U 교체→재수신·재검증이다. 주소 재진입과 단순 공유 복사를 새 응답 동의로 해석하지 않는다.
- 09 list의 hasAny는 현재 F와 지정한 고객/프로젝트 출처에서 인가한 미삭제 R에 대한 검색 전 EXISTS다. 기존 form-responses의 정렬 오류→미게시→응답 없음→검색 무결과/목록 순서다. 01 list와 같은 true·0, false·0, 페이지 밖 규칙을 쓴다. 응답 유무에 따른 공유 버튼 위치는 hasAny, 메일 가능 여부는 canShare다. 01 detail에는 전체 응답 수가 없다. 수가 실제 필요한 소비자는 무검색 09의 total 또는 01 list의 동일 범위 건수를 쓴다. 목록과 상세·인쇄·삭제 결과를 한 응답에 묶지 않는다. 상세용 09를 삭제 결과 판별로 대체하거나 이미 숨긴 R 원문을 삭제 확인에 다시 주지 않는다.
- 입력 필드와 오류 흐름은 View→hook→목/live adapter→공개/내부 분리 client→상태별 mapper로 이어진다. service에서 HTTP client를 직접 중복 생성하지 않는다. 204의 빈 body를 JSON 파싱하지 않는다. API 키·프로필·토큰을 FE 빌드 환경에 넣지 않는다. 현재 BE 구현과 [확정 전 검사](../../EXISTING_BACKEND.md#response-baseline)를 분리한다.

### API 필드·처리 단위 색인

공통 path·인증·오류·필수성 및 각 절의 중첩 타입표와 함께 사용한다. 물음표만 선택이다. 목록 내 자격은 필수이며 08·10·12는 각자 독립 명령 키를 쓴다. GET은 업무 변경 transaction과 outbox가 없다. 최신 인가·잠금용 짧은 읽기 transaction은 별도로 표시한다.

| API·C06 | query 또는 body, 전용 헤더 | 서버 응답·확정 단위 |
| --- | --- | --- |
| 07 R | query shareId?:ID | 200 PublicForm. F 공유와 최신 P/H·허용 파일을 한 읽기 T에서 확인 |
| 12 start T | body action=start, publishedVersion:V, shareId?:ID/null. X-Submission-Init | 201 generation·publishedVersion:V, writeUntil·readUntil:t, 검증 필요 시 captchaContext:string과 별도 D/L 헤더. U와 G1·발급 이력 |
| 12 advance T | 같은 body에 action=advance. X-Submission-Proof D | 201 같은 body 규격, D만 새로 발급. 현재 U의 G 교체와 이력 |
| 08 T, 조건부 E/H | body publishedVersion:V, shareId?:ID/null, firstName·lastName·email:string, answers:객체, captchaProof?:string. X-Submission-Proof D | 201 receipt. T1 결합, 필요한 외부 검증과 승인 기록, T2 접수·답변·참조·소모·이력. 외부 승인 없이 true 접수 불가 |
| 11 R | query 없음. X-Submission-Proof L | 200 receipt:접수 객체/null. U 공유로 접수 시점을 한정하는 읽기 T |
| 09 list R | query view=list, page?·pageSize?:양의 정수, responseOrder?:enum, clientId? 또는 projectId?:ID. X-Form-Search 선택 | 200 목록 투영·검색 전 존재·조건 전체 건수. 단일 snapshot, 권한 보호 시 짧은 읽기 T |
| 09 detail R | query view=detail, responseId:ID, 같은 출처·정렬·검색 선택, page 금지 | 200 당시 응답·현재 제목·인접 ID. R과 권한 행 공유 읽기 T |
| 09 deleteResult R | query view=deleteResult, responseId:ID. X-Form-Delete-Result:UUID v4 | 200 state와 view, bound에만 canResume. 원 키 공유 읽기 T. 공개 L은 받지 않는다 |
| 10 T | path responseId:ID, query/body 없음 | 204. T1 원 대상 결합, T2 가시성·파일·원 결과·이력 공동 확정, 별도 외부 삭제 없음 |

- User app/provider가 허용한 모드와 client·수명 저장소를 조립한다. 환경/모드 오류는 차단하고 목 fallback·이중 저장·Admin client 공유는 금지한다. route와 page는 공개·내부 진입과 복귀, feature hook은 상태와 명령, component는 제어 값과 callback, adapter는 DTO·오류 정규화만 맡는다. `usePublicFormQuery`의 TanStack Query와 `useFormResponse`의 로컬 state/ref를 구분한다. User 의존성에 React Hook Form·Zod가 있으나 forms에 직접 import가 없다. 후속 전환에서 복잡한 입력의 schema·오류 연결 기준을 적용하고 동적 타입·파일·IME·초점·수명 시험을 통과해야 한다. 새 도구 도입을 가정하지 않는다.
- 경로별 preflight는 07/09/11 GET, 08/12 POST, 10 DELETE에 표의 해당 요청 헤더만 추가한다. 공개·내부 오류 정규화 시 commitState(미확정/확정/불명)를 유지하며 2xx 파싱 실패도 원 결과 경로로 보낸다. Controller의 응답 mapper와 exception filter, FE hook/adapter에 이 분기를 명시한다. 호환 전 UI는 목 모드를 유지한다.

### 별도 검토에서 구체화한 전환과 예외

**발급·복원**. 발급은 입력을 받을 실제 방문에서 한 번 시작한다. 07 prefetch·재조회, 미리보기, 단순 URL 재렌더로는 발급하지 않는다. FE가 매 방문 첫 start 전 같은 history 항목에 비밀이 없는 임의 방문 핸들만 남긴다. location.key의 기본값이나 URL 단독으로 메모리를 합치지 않는다. 기존 formSubmissionIntent는 이 힌트에만 사용한다. 문서 메모리는 방문 핸들·W/F·공유 또는 없음으로 격리한다. 동일 문서에서 뒤/앞·언어·가입 취소로 돌아오면 원 핸들을 사용한다. 판본을 바꿔도 그 방문의 U는 유지한다.

| 관찰 | 가능한 다음 동작과 한계 |
| --- | --- |
| start 유실·한 응답 헤더만 노출·body 손상 | 불완전한 쌍은 쓰지 않는다. 원 요청 사본·초기 비밀·키가 있으면 같은 start만 재요청한다. 서로 다른 응답의 헤더를 짝짓지 않는다. 수신 완료 뒤 늦은 응답은 폐기한다. 초기 비밀 보유자가 G1 OPEN 중 재인계할 수 있어 첫 쌍과 같은 수준으로 보호한다. 서버는 FE의 비밀 폐기를 증명하지 못한다 |
| 이전 방문 핸들만 남음 | 새로고침·복제·종료로 메모리가 없으면 07만 가능하다. 기존 접수 확인 불가를 표시하고 해당 방문에서 자동 start·제출·복구를 하지 않는다. 독립적인 새 탐색은 신규 방문이며 사용자의 명시적 신규 응답에서만 다시 시작한다. 두 방문 사이의 중복은 판별할 수 없다 |
| D만 남음·L만 남음 | D만 있으면 FE는 업로드·전송·교체를 막는다. 서버는 D 단독 요청으로 L 보유 여부를 알지 못한다. L만 있으면 남은 기한의 11만 가능하다. 발급 완료 후 L 재발급 경로는 없다. 쓰기 마감 시 D와 검증 문맥만 버리고 L을 독립 유지한다 |
| 11 null·전송 여부 불명 | 이전 전송이 없다는 적극적인 로컬 근거가 없는 한 미확정으로 취급한다. 같은 입력·키 재개 또는 사용자 보정 후 같은 U의 advance만 허용한다. null을 상태별로 늘려도 아직 도착하지 않은 요청을 배제하지 못한다. 진행 상태를 알아야 하는 동일 명령은 08의 OPERATION_PENDING으로 구별한다 |
| advance 중 단절·P2→P3 | 원 요청의 구 D·키·H·원 목표 P2를 보존한다. 잠금 뒤 원 후속 G가 있으면 최신 판 검사보다 먼저 동일 직계 후속만 재인계하고 P3로 다시 교체한다. 아직 미발급이면 409 REVISION_CONFLICT 후 P3를 확인하고 현 D로 새 교체를 요청한다. 하나가 선점하면 다른 요청은 적용되지 않는다. G3 뒤 G1의 재시도는 G2를 되살리지 않는다 |
| 08 유실·captcha=true | 이미 보낸 proof를 저장하거나 자동 재전송하지 않는다. 11 후 같은 명령을 proof 없이 확인할 수 있다. 미결합 OPEN이면 400 VALIDATION_FAILED, 먼저 허가된 VERIFYING이면 대기, READY면 T2, 유효 최종 D의 APPLIED면 중복 거절이다. 재검증은 미접수를 재확인한 새 G에서만 가능하다. captcha=false의 proof는 항상 금지한다 |
| 201 유실·경쟁 입력 | 확인된 원 receipt만 완료 근거다. 11은 답변 일치 판정이 아니다. 원 201 없이 접수만 복구하면 어느 입력이 수락됐는지 단정하지 않고 접수 사실만 보여 준다. 전송되지 않은 보정안을 성공으로 지우거나 가입 이메일로 추정하지 않는다. 추가 응답은 별도 명시 행동이다 |

**읽기와 복귀**. G48에서 허용 멤버에게 열린 응답 읽기, 제출 내용·원문 파일을 확인하는 FRM-006, 목록 메일 열과 검색, 상세·인쇄용 표시가 09와 ANSWER의 근거다. 각 요청마다 현재 N과 대상 R·고객·필요 J를 함께 요구한다. J만 갖거나 고객을 열 수 있다는 사실만으로는 부족하다. 01의 건수·표시명 및 활동에서 메일·본문·파일을 제외한다. 사용자가 이름에 메일을 입력했을 가능성도 있어 표시명은 개인정보로 보호한다. 고객 링크가 ID만 넘기는 목 경로는 live에서 출처를 함께 넘긴다. 프로젝트 개요에서 편집/공유를 연 경우 응답 화면을 실제 열 때만 09를 호출한다. 잘못된 출처는 조용히 전체 범위로 넓히지 않는다. detail의 응답은 submitted로 매핑하고 표본 source 분기를 공개하지 않는다. 날짜 표시는 responseDate의 Asia/Seoul·언어별 표기, 정렬은 UTC다.

- 01 list 및 09 list/detail의 검색어는 조합 완료 뒤 방문 메모리의 원문에서 매번 생성한다. 예컨대 한글 200자(600바이트)는 base64url 800자다. 실제 허용 총량은 Authorization·경로·기타 헤더까지 합쳐 CDN/프록시/Node 중 최소 예산으로 검증한다. 초과 시 조건을 유지하고 입력을 줄이도록 안내한다. 입구에서 차단한 431은 JSON·추적 ID가 없을 수 있다. 오류와 0건을 구별한다. 긴 검색이 필수인데 지원할 수 없으면 Q-026에서 본문 검색 계약을 먼저 재검토한다. URL의 이전 검색어 제거로 기존 브라우저·서버 기록까지 지워지지는 않는다. 검색어 없이 공유한 주소·메모리가 없는 재진입은 무검색임을 표시한다.
- 08에서 유효하지 않은 파일 교체는 기존 선택과 오류를 모두 보존한다. 새 파일에 별도 수신 키와 로컬 선택 순번을 부여해 늦은 성공이 현재 선택을 바꾸지 않게 한다. T1 이후에는 서버 stage를 다시 읽는 대신 전송 사본의 assetId로 재개한다. 사본·원 파일을 잃으면 임의 확인이나 같은 키 변경을 하지 않는다. 11 이후 교체·재선택으로 보정한다.
- 10의 키·대상은 미확정 중 다른 행으로 넘기지 않는다. 09 deleteResult가 deleted면 204와 동일하게 복귀한다. closed면 기존 명령의 미적용을 표시하고 목록을 다시 읽는다. canResume=false 또는 불명에서 자동으로 새 키를 만들지 않는다. 확인창 닫기·이탈 후 원 요청은 확정될 수 있다. 재진입 시 삭제된 원문을 캐시에서 재표시하지 않는다.
- 12 발급·08·11·ASSET 수신과 읽기는 서비스 전체, 허용 출처·공개 W/F 및 발급 뒤 U별로 횟수·동시성·누적 바이트·미완료 작업을 제한한다. 실제 방문당 최대 100개 선택과 무제한 교체 요청은 구분한다. 429와 timeout은 저장 여부를 말하지 않는다. IP·User-Agent를 방문 권한이나 업무 열로 사용하지 않는다. 필요한 보안 관측의 최소화·분리·폐기 기준과 허용치는 Q-005·026 검증 전제다.

### 3차 재검토 · 01~12 복구와 노출 차단 (draft)

- 01의 현재 C/S 각각에 대해 원 판·원문·질문/선택지 ID·원 슬롯과 편집 상태를 보전한다. textarea가 줄바꿈을 바꿔 보여도 미편집 전송 원문은 보전하고 바뀐 필드만 해당 형식으로 다시 검증한다. 기존 질문 제거는 확정한 제거 집합으로만 전송한다. 03 성공 뒤 04 실패는 두 판을 분리해 복귀한다. 05에는 실제 저장한 두 판만 쓴다. 06 접수 뒤 상태 조회 실패는 재공유 사유가 아니다.
- 07에서 다른 게시·공유 문맥을 관찰하면 예전 입력·파일을 자동 이식하지 않는다. 같은 방문에서 12 교체와 이전 08이 경합하면 U의 확정 순서에 따라 기존 접수 확인 또는 새 세대로 복귀한다. 새 세대의 D와 U 조회용 L을 구별한다. 08 성공 후 본문·접수 ID 유실 시 유효한 L로 11을 조회한다. D만으로 과거 접수를 반환하거나 11의 빈 관찰로 미실행을 확정하지 않는다. 자격 소실 시 공개 링크·내부 로그인·파일 ID로 우회하지 않는다.
- 09의 total·앞뒤 ID와 보이는 목록에 같은 권한·삭제 조건을 적용한다. 읽기 장애는 빈 응답으로 치환하지 않는다. 10의 원 204 확인과 11의 최소 확인은 서로 대체 불가다. 삭제 성공 후 실패한 목록/인접 상세만 다시 읽는다. 삭제·회수로 현재 응답이 사라지면 이전 보기·인쇄·미리보기와 object URL을 정리하고 남은 목록의 안전한 위치로만 초점을 돌린다. 이미 전달된 출력물 회수까지 보장하지 않는다.

### 6단계 3차 · 목록과 응답 검색의 독립 검산

01 예시와 같은 W, 같은 F 한 개. 다른 제목으로 검색할 때 목록 200의 전체 값이다. 09 예시는 별개 F에서 마지막 응답을 삭제한 후에도 게시와 현재 Owner 권한이 유지된 경우의 무검색 200이다. 두 응답 모두 items가 비어 있어도 안내·공유 위치가 다르다.

```json
{"view":"list","hasAny":true,"items":[],"total":0,"page":1,"pageSize":50}
```

```json
{"view":"list","hasAny":false,"formId":"10000000-0000-4000-8000-000000000001","title":"의뢰","published":true,"canShare":true,"items":[],"total":0,"page":1,"pageSize":50}
```

01 list와 09 list 이외에 hasAny를 확장하지 않는다. 목록에서 검색을 바꿀 때 page를 1로 돌리고 두 종류의 검색 핸들과 페이지를 분리한다. 목 URL 동작을 보존하는 테스트와 live의 이력 제거·새 방문·권한 변경·검색 직후 삭제·중복 헤더·431·구 응답 거절을 나눠 검증한다. 변경 전 DTO를 합성하지 않고 양쪽 전환 전에는 해당 live 목록을 열지 않는다.
