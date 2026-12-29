# CLIENT API 상세 설계

2026-12-24 KST · **계약 상태: draft / 5-8 별도 검토·보완 완료**. 4단계 윤곽의 별도 검토 이력은 [실행 기록](../../EXECUTION_PLAN.md)에 보존한다.

책임 후보: Clients application과 정의/값 소유 port. 데이터 객체: [D03](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 기존 Object/Attribute/Record의 조회·쓰기 구조는 이행 대조용이다. 고객과 기본 담당자의 공동 생성 및 단일 텍스트 값은 [전용 D03](../DB-SCHEMA/CLIENT.md#boundary)으로 제안한다. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-CLIENT-01](#api-client-01) | 고객 목록·선택지 | `GET /api/workspaces/:workspaceId/clients` | 신규 |
| [API-CLIENT-02](#api-client-02) | 고객 상세·필드 | `GET /api/workspaces/:workspaceId/clients/:clientId` | 신규 |
| [API-CLIENT-03](#api-client-03) | 고객과 기본 담당자 생성 | `POST /api/workspaces/:workspaceId/clients` | 신규 |
| [API-CLIENT-04](#api-client-04) | 공간 고객 필드 생성 | `POST /api/workspaces/:workspaceId/client-fields` | 신규 |
| [API-CLIENT-05](#api-client-05) | 공간 고객 필드 이름 변경 | `PATCH /api/workspaces/:workspaceId/client-fields/:fieldId` | 신규 |
| [API-CLIENT-06](#api-client-06) | 공간 고객 필드와 연결 값 제거 | `DELETE /api/workspaces/:workspaceId/client-fields/:fieldId` | 신규 |
| [API-CLIENT-07](#api-client-07) | 고객별 텍스트 값 저장 | `PUT /api/workspaces/:workspaceId/clients/:clientId/field-values/:fieldId` | 신규 |
| [API-CLIENT-08](#api-client-08) | 고객 이미지 연결·제거 | `PUT /api/workspaces/:workspaceId/clients/:clientId/avatar` | 신규 |

<a id="wire"></a>
## 공통 전달과 인가

이하 **신규 draft** 8개 공통이다. HTTP 정본은 여기, 데이터·제약·잠금·전이는 [D03](../DB-SCHEMA/CLIENT.md)이다. [C01~14](COMMON.md)를 상속한다. 명시한 요청 필드만 받고 ID 발급·수행자·상태·저장 시각·다음 판본·표시 투영은 서버가 결정한다. 명시한 예외 외에는 필수·non-null이다. 목 store의 일괄 read를 화면 목적별로 나누며 기존 Object/Attribute/Record CRUD나 Admin client로 대체하지 않는다.

| 위치와 필드 | wire 타입·예시 | 필수·누락·검증 |
| --- | --- | --- |
| path workspaceId, clientId, fieldId | ID = 표준 하이픈 UUID 문자열, 예 `09f37d2c-7268-4db9-a3b5-58c7d4ab2871` | 각 경로에 나온 것만 필수. 빈 세그먼트는 경로 불일치, 형식 위반 400, 유효 ID라도 공간·종류·부모 불일치는 은닉 404 |
| header Authorization | `Bearer <App access>` | 전부 필수. [5-2](AUTH_API.md#transport) User 세션 전용. 로그인 교환·refresh·제한 자격·초대 proof·개인 이메일·플랫폼 ADMIN 권한으로 대체 불가 |
| header X-Workspace-Membership, X-Membership-Revision | 각각 ID, 정수의 십진 문자열(예 `0`) | [NAV-01](NAV_API.md#api-nav-01)의 현재 소속과 판본 필수. 사용자/역할/Actor 주장은 받지 않는다. workspace accessRevision은 FE 무효화 기준, 여기서 소속 판본으로 사용하지 않는다 |
| header Idempotency-Key | 무작위 UUID v4 문자열, 예 `b066a421-ab56-4625-afdb-b8ff20b9a71b` | 03~08만 필수. 업무 의도마다 별도 키. GET 금지. 파일 수신·고객·프로젝트·상위 문서의 키와 HTTP 추적 ID를 각각 분리 |
| header X-Client-Result | 원 03~08 키 한 개(UUID v4) | 01의 view=result(03~06), 02의 view=result(07·08)에서만 필수. 조회권 증명으로 쓰지 않으며 본문·URL·로그·캐시 키에 넣지 않는다 |
| header X-Request-Id, Origin, Content-Type | 추적 ID 선택, 정확한 허용 User Origin, JSON 본문은 application/json | 5-2대로 신뢰 경계 UUID만 이어 받고 나머지는 서버 재발급. 변경에는 Origin 필수, 읽기 생략은 동일 출처 확인 시만. 01·02·06 요청은 Body: 없음. 나머지 변경은 단일 JSON 객체 |
| cookie | 전달·발급·교체·삭제 모두 없음 | TLS, credentials omit. refresh 쿠키·X-Auth-Context·X-Asset-Draft 미사용. 세션 갱신은 별도 AUTH 흐름 |

- 허용 Origin만 명시적으로 반사하고 Vary: Origin, OPTIONS preflight에 실제 method와 위 요청 헤더를 허용한다. preflight는 자격·업무 처리 없이 종료한다. CORS만으로 인가·CSRF를 대체하지 않는다. 성공/오류 모두 Cache-Control: no-store, X-Request-Id 반환, 교차 출처에는 Access-Control-Expose-Headers: X-Request-Id. 노출 실패는 진단 한계다. 이미 받은 성공 응답을 실패로 바꾸거나 재저장하지 않는다. JSON 응답은 application/json, 204는 본문·형식·파싱 없음. 현재 BE main.ts의 credentials 설정만으로 새 헤더를 읽을 수 있다고 가정하지 않는다.
- 중복 헤더·query·JSON 키는 소실 전 gateway/parser에서 차단한다. request-id middleware → AuthGuard/현재 사용자 resolver → 전역 ValidationPipe와 경로·DTO pipe → controller → Clients application. 인증 거절은 use case 진입 전이다. transform 전 타입을 검사하고 whitelist·forbidNonWhitelisted, UUID 검증과 명시 변환을 적용한다. GET·DELETE는 원문 0바이트만 허용한다(EmptyRequestPipe의 빈 객체 허용 보완). 표에 없는 업무 header·query·body·중첩 값, 숨은 값, 빈 ID, 잘못된 타입·배열·boolean·null 금지. `undefined`는 누락이다. 타입 표의 판본 R은 0..2147483647의 JSON 정수, query/header는 `0` 또는 선행 0 없는 양의 십진수만이다. 원문 부호·소수·지수·공백·범위 초과를 변환 전 거절한다. 문자열은 [DB 제2절](../DB-SCHEMA/CLIENT.md#schema)의 UTF-16 단위 규칙을 쓴다.
- **버전별 검증**. 라이브 전환은 공통 외피와 중복 키·숫자 원문 검사를 먼저 한다. JSON.parse/암묵 변환 후에는 `1.0`·`1e0`·중복 키를 구별할 수 없다. 원문 토큰 검사와 크기 제한을 parser에서 지원해야 하며 로그에 원문을 남기지 않는다. 변경의 버전별 DTO는 인증된 경로·공간·소속·키로 결합 버전을 찾은 뒤 해당 허용 목록으로 검증한다. 현재 DTO로 옛 필드를 먼저 버리지 않는다. application에 전달하는 값은 HTTP와 분리하며 T1에서 선조회와 버전이 달라졌으면 해당 버전 검증부터 다시 한다. 기한이 끝난 결합은 현재 인가·키와 공통 외피를 확인하고 원문 재비교 없이 410이다. 확인 기한 안의 구 규격·키가 없으면 비교가 필요한 분기만 503으로 차단한다.
- **N**. 활성 계정·현재 기기/세션/로그인 세대 → 같은 W의 본인 JOINED 소속·판본과 비초대 고객 접근 → 필요한 업무 동작·모든 대상 순으로 확인한다. Owner 허용, 입증된 비초대 일반 소속도 고객 기능은 N, 명시된 O 분기는 해당 공간 Owner만이다. `create-client-store.wait`의 invitationAccess 차단을 지킨다. 초대 Collaborator는 지정 프로젝트, Partner는 전체 프로젝트에서 J로 허용된 고객 표시명을 받을 수 있지만 01~08 전역 조회/편집·담당자·이미지 접근은 없다. 승인되지 않은 구 역할은 Q-003. 같은 계정이라도 과거 소속·다른 공간을 재사용할 수 없다.
- **R 읽기와 T 쓰기**. 처리 구분 R은 읽기를 뜻한다. 조회는 [DB 제4절](../DB-SCHEMA/CLIENT.md#transactions) 읽기 R을 적용한다. 일반 투영의 일관성 확인 뒤 별도 최신 권한 검사를 거치고 결과 조회는 최신 상태만 읽는다. GET은 업무 쓰기·키 예약·기한 연장·외부 호출이 없다. 03~08은 서버가 담당 Actor·ID·시각·판본·상태를 결정하고 [명령 결과](#result)와 해당 변경을 확정한다. 검색·정렬·집계는 01에만 있다. 일괄 편집·내보내기·상시 발송은 없다.

<a id="projections"></a>
## 읽기 DTO와 표시 범위

| 응답 구성 필드 | 필수 wire 타입·null | 원본과 소비 |
| --- | --- | --- |
| Choice.id, displayName | ID, string | 고객 ID, 회사명 또는 기본 담당자 이름. 동명이어도 ID 선택 |
| Contact.id, name, email | ID, string, string | 해당 고객의 담당자 ID·이름·연락 주소. 이메일 대소문자 그대로 |
| Tag.id, name, builtIn | ID, string, `"client"/"lead"/null` | 공간 사전 ID·원명·번역 키, null이면 직접 표시. TagCount는 Tag에 clientCount(0 이상 정수)를 더한다 |
| Field.id, name, builtIn, revision | ID, string, `"companyTitle"/"phone"/"website"/null`, R | 활성 정의와 현재 판본. 번역 키가 없으면 원명, 키가 있으면 언어별 표시. 이름으로 값 조인 금지 |
| Value.fieldId, value, revision | ID, string(`""` 포함), R≥1 | 이 고객에 저장된 정의별 값만. 누락 행은 미생성으로 편집 시 0과 공란을 사용 |
| Summary | Choice + primaryContact:Contact, tagIds:ID[], revision:R, imageRevision:R, avatar:AssetRef 또는 null | 기본 담당자 한 명과 사전 순서의 해당 태그, 고객·이미지 판본. 현 이미지가 없을 때만 null |
| AssetRef.assetId, refId, displayName, mediaType, sizeBytes | ID, ID, string 또는 null, MIME string, 양의 정수(바이트) | [5-5 원본](ASSET_API.md#api-asset-02)의 검증된 현재 CLIENT.AVATAR 참조. 목록은 displayName=null, 상세는 N으로 이미지 편집에 필요한 현재 보호된 안전 basename을 반환한다. 이행 시 출처가 없으면 null이고 파일명을 만들어내지 않는다. 실제 바이트·저장 주소 없음 |

배열은 필수, 결과가 없으면 `[]`다. 참조 누락·다른 고객 담당자·다른 공간 태그·중복 ACTIVE·종료 정의 잔여 값은 정상 빈 배열이나 임의 첫 행으로 숨기지 않는다. 503 READ_FAILED와 안전한 내부 무결성 진단으로 중단한다. 예시는 가상 ID·자료다. 경로의 변수는 동일 W 안의 유효한 ID로 치환하며 모든 예시에 위 공통 헤더가 적용된다. 03 생성 → 04 추가 → 05 개명 → 07 값 저장 → 08 최초 연결 → 02 조회 예시는 이어 읽을 수 있다. 06은 이후 개명으로 판본 2가 된 별도 분기다. 명령 간 키는 재사용하지 않는다. 여러 담당자가 있는 이행본도 기본 한 명의 PK·부모·공간이 입증되어야 한다. 상세의 contacts를 전체 연락처로 캐시하거나 수신자 조회를 대신하지 않는다.

<a id="result"></a>
## 03~08 최초 결과와 01·02의 비실행 조회

1. **쓰기**. 현재 N → 원 키·결합·실행권 확인 → T1 의도 결합만 독립 commit → T2 잠금·재인가·업무 유효성·판본 재검사 → 업무와 최소 결과 APPLIED 동시 commit → 응답. [DB 제3~4절](../DB-SCHEMA/CLIENT.md#commands)의 상태·기한·잠금·rollback이 공통이다. 최초와 같은 키·입력의 APPLIED는 현재 동일 주체와 소속의 조회권을 확인하고 아래 **원 status·결과**를 재생한다. 최신 판본 충돌, 이미 사라진 정의, 만료된 업로드보다 먼저 판정한다. 06은 다시 204다.
2. **확인**. 03~06은 `GET /api/workspaces/:workspaceId/clients?view=result`, 07·08은 `GET /api/workspaces/:workspaceId/clients/:clientId?view=result`. `ClientResultRequest`는 경로·view와 X-Client-Result만 일반 조회에 추가하고 다른 query·원 입력·Idempotency-Key는 받지 않는다. 02는 같은 접근 가능한 고객 ID를 검사한다. 같은 W·현 소속·본인 Actor와 키, 올바른 분기·대상만 결과를 준다. 범위 밖 명령과 미관측은 구분하지 않는다. 현재 접근 자체가 없으면 401/403/404다.
   - 한 가지 예외로, 조회 기한이 지나 대상 ID가 지워질 수 있는 키에는 작업 결과를 주지 않는다. 02의 고객 접근 확인 및 소속·Actor·키·해당 조회 분기(operation 그룹) 일치까지 확인한 뒤에는 과거 대상 일치 여부와 무관하게 410만 반환한다. 불일치한 소속·Actor·분기의 키는 여전히 unobserved다.
3. **응답**. 200 `ClientResultResponse`는 아래 다섯 필드 전부 필수다. 조회는 변경을 재개하거나 과거 원문을 발급하지 않는다. 06 응답 소실도 유효한 키·조회권·확인 기한 안에서 판정한다. state별 nullable 조합은 아래 표대로 엄격히 검사한다. status=204인 applied의 result는 GET에서만 제공하는 삭제 영수증이다.

| 필드 | 타입 | 의미 |
| --- | --- | --- |
| state | string enum | `unobserved` 현재 보이지 않음, `bound` 입력 결합만 관측, `applied` 적용, `closed` 미적용 종료 |
| operation | [DB 제3절](../DB-SCHEMA/CLIENT.md#commands) ClientOperation 대문자 enum 또는 null | unobserved만 null |
| canResume | boolean | bound에서만 같은 실행 문맥·마감 전이면 true. 동일 입력이 필요하며 새 판본/대상 유효성은 실행 때 재검사. 비교 키/버전을 읽지 못하면 false로 추측하지 않고 503 |
| status | 200/201/204 또는 null | applied만 당시 HTTP 성공 코드, 그 외 null |
| result | 해당 명령의 성공 DTO 또는 null | applied만 당시 수치·ID. 06은 무본문과 별개로 `{fieldId:ID,fieldRevision:R}` 종료 증거, 미적용은 null |

`X-Client-Result: b066a421-ab56-4625-afdb-b8ff20b9a71b`를 보낸 01의 삭제 확인 예시(해당 키의 원 사용은 06 한 건)다.

```json
{"state":"applied","operation":"REMOVE_FIELD","canResume":false,"status":204,"result":{"fieldId":"22222222-2222-4222-8222-222222222222","fieldRevision":3}}
```

- commit 유실/화면 이탈 뒤에는 **원 키 조회부터** 한다. unobserved는 미도착이나 지연 중일 수 있다. 사용자가 여전히 같은 작업을 원하고 원 문맥·입력·키가 남을 때만 같은 요청으로 재시도한다. bound는 canResume 조건까지 확인한다. 마감된 BOUND도 종료 확정 전까지 bound/false다. closed는 새 입력 검토 후 새 의도만 가능하다. 상한 이후/RETIRED는 410 RESULT_EXPIRED다. 세대 변경은 이전 BOUND 실행권을 주지 않는다. 권한 없는 결과 재생, 미확인 건을 새 키로 자동 재제출, 종료된 키를 새 실행에 재사용하는 행위를 금지한다. 상한은 잠금/조회 대기 뒤 서버 시각으로 판정한다. 미관측이면 실행 가능하다고 추측해 canResume을 true로 주지 않는다.
- 응답 본문 유실/부적합은 결과를 확인한다. 확정 뒤 목록·상세·선택지 재조회가 실패하면 확정 ID와 성공 안내를 유지하고 GET만 재시도한다. 과거 판본을 최신 원본에 덮지 않는다. 탭 메모리에서 문맥·키를 분리하고 원문을 디스크에 쓰지 않는다. 재진입해 키까지 잃은 경우 권한 있는 목록/상세는 복구해도 내 명령의 성공은 추측하지 않는다. 별도 보관·대사 수단 결정 전 자동 보상/신규 생성 금지. 탭 재방문과 새 문서 로드를 구분한다. 새 로그인에서는 미관측/기한 경과 건을 자동 인계하지 않는다.
- 목 `useClientCreation`의 창별 submissionId는 수정 전 입력과 결합되지 않아 다른 입력에도 이전 고객을 돌려줄 수 있다. live는 최초 송신 때 키와 입력을 고정하고, 미전송 수정 또는 미적용이 확정되고 이전 키가 더 이상 실행되지 않을 때의 수정은 새 의도로 제출한다. 이전 결과가 불명인 동안 변경분을 별도 초안으로 보존하고 기존 건 확인 전에는 대체 요청을 보내지 않는다. 불일치 409 뒤 조회한 applied는 **원 키의 결과**다. 키·동작·원 대상·고정 입력과 화면 의도를 대응할 근거가 없으면 현재 수정 성공이나 상위 업무의 새 고객으로 채택하지 않는다.
- 결과 읽기는 일반 query와 분리한 방문 내 전용 상태로 관리한다. 키 원문·지문은 URL·query key·분석에 넣지 않는다. 임의의 로컬 의도 식별자와 요청 세대로 구분하며 이전 결과를 placeholder로 사용하지 않는다. `canResume`의 판정이 불가능하면 보존 기간 안의 bound 조회는 503이고 applied·closed의 최소 결과는 본인 인가 후 옛 비교 키 없이도 조회한다. 확정된 결과를 늦은 unobserved/bound로 되돌리지 않는다. 새 로그인도 같은 유효 소속·Actor라면 남아 있는 원 키로 확인할 수 있다. 미관측인 옛 의도를 새 로그인에서 PUT/POST 등으로 재전송하지 않는다. 재가입 시 PK 범위도 바뀌므로 옛 키를 새 소속의 새 의도로 이식하지 않는다. 새로고침으로 키를 잃으면 원본 재조회와 별도 대사만 가능하다. 정상 검증에서 입력 오류로 결합 전 중단된 시도도 늦은 다른 제출이 있는지 구분한다.
- 사용자가 키만 복구했을 때는 허용되는 범위의 결과만 읽는다. 원 입력이나 실행 문맥을 잃으면 bound를 재개하지 않는다. closed 뒤 다시 저장할 때는 최신 원본에서 재편집한다.

<a id="api-client-01"></a>
## API-CLIENT-01 — 고객 목록·선택지

- **연결 요구·관계:** [REQ-CLI-002](../../FUNCTIONAL_SPEC.md#fn-req-cli-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-002) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001) · [REQ-FRM-005](../../FUNCTIONAL_SPEC.md#fn-req-frm-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-005) · [REQ-CLI-001](../../FUNCTIONAL_SPEC.md#fn-req-cli-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-001) · [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004) · [REQ-CON-001](../../FUNCTIONAL_SPEC.md#fn-req-con-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-001) · [REQ-INV-002](../../FUNCTIONAL_SPEC.md#fn-req-inv-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-002) · [REQ-TIM-004](../../FUNCTIONAL_SPEC.md#fn-req-tim-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tim-004) · [REQ-LED-005](../../FUNCTIONAL_SPEC.md#fn-req-led-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-005) · [REQ-INV-007](../../FUNCTIONAL_SPEC.md#fn-req-inv-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-007)
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/clients` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

고객 목록·상세 복귀, 전역/프로젝트 등록 창, 공간 설정, 프로젝트·제안·계약·청구·폼·비용 선택 UI가 소비한다. Clients query가 N과 아래 추가 조건을 먼저 확인한다. **ClientListRequest** 경로는 workspaceId, Body: 없음.

| query | 허용 문자열·필수 | 검증 및 반환 목적 |
| --- | --- | --- |
| view | 선택, 생략은 `list`. `list/tags/settings/project/choice/recipients/result` 중 하나 | 숨은 query 금지. result만 [공통 결과 조회](#result) |
| purpose | choice에는 `proposal/contract/invoice/form/expense`, recipients에는 `form/invoice` 필수 | 그 외 금지. expense는 비용 필터 읽기 N, 나머지 purpose는 현재 Owner 흐름 O. purpose 자체는 권한 증거가 아니다 |
| clientId | recipients에만 필수 ID | 같은 W의 고객을 지정한다. 0개/복수 고객·다른 공간 입력을 전체 조회로 풀지 않는다 |

| view · 접근 | 200 ClientListResponse 분기별 전체 필드 | 조회·표시와 복구 |
| --- | --- | --- |
| list · N | view:`list`, items:Summary[], tagDefinitions:Tag[] | 전체 접근 고객과 미사용 포함 사전. 생성 순서, 현재 기본 연락처와 이미지. 0건과 검색 불일치 분리 |
| tags · N | view:`tags`, tagDefinitions:Tag[] | 고객이 없어도 기존 태그 다중 선택 가능. 사전이 비면 미선택으로 진행. 준비 실패는 재조회 후 입력 |
| settings · N | view:`settings`, tags:TagCount[], fieldDefinitions:Field[] | `/app/clients?tab=settings`. 고객 0건/아직 값이 없는 정의 포함, 태그별 같은 공간 접근 고객 수(중복 고객 제외), 사전 순·정의 신규 우선. 태그/정의 총수는 배열 길이, 작성 중 추가 행은 FE에서만 +1 |
| project · N | view:`project`, items:(Choice + email:string)[] | ProjectClientPicker가 실제 표시하는 기본 이메일까지. 다른 연락처/태그/이미지는 제외. 목의 defaultContactId→contacts 탐색은 live adapter에서 고객별 email 직접 표시로 바꾼다. 가짜 담당자 ID를 만들지 않는다. 신규 등록 창은 tags 별도 |
| choice · 위 purpose별 | view:`choice`, purpose:동일 enum, items:Choice[] | 제안·계약·청구 생성(시간 탭 경유 포함)·폼 공유·비용 필터. 이름과 ID만. 비용은 displayName을 name으로 매핑한다. 계약은 같은 고객 재선택 시 당사자 초안을 유지하고 다른 고객이면 프로젝트를 비우고 당사자명을 다시 제안한다. 목 `:client-sample` 접미사로 live 초기 고객을 추측하지 않는다 |
| recipients · O | view:`recipients`, purpose:동일 enum, clientId:ID, defaultContactId:ID, contacts:Contact[] | 해당 고객의 허용 수신자만 기본 우선·ID 순. 기본 담당자도 같은 권한으로 확인하고 연락처가 누락된 상태를 정상 선택지로 쓰지 않는다. 폼은 한 명을 직접 고르고 [FORM-06](FORM_API.md#api-form-06)의 observedRecipient에 그때의 name·email을 보낸다. Forms는 접수 확정 전에 현재 고객·담당자를 잠그고 두 값을 재비교한다. 청구는 미편집 때 기본 ID로 시작하고 직접 수정한 뒤에는 선택한 집합을 보존한다. 공유·발송 때 모든 대상 관계와 권한을 재검증한다. 청구 입력 contactIds는 순서를 보존해 INVOICE-10 recipientIds로, 폼은 FORM-06 contactId 하나로 넘긴다. 주소 문자열은 식별자가 아니다. 청구는 현재 한 명을 선택하고 [10](INVOICE_API.md#api-invoice-10)에 같은 순서의 observedRecipients도 보내며 접수 때 이름·이메일을 다시 대조한다. 이 조회는 W·O·C 범위이고 D/P를 받지 않는다. 기본 ID 없는 0건은 정상 응답으로 합성하지 않는다. 청구 문서와 프로젝트 접근은 02와 10이 검증한다 |
| result · N | 위 ClientResultResponse만 | 03~06 결과. 새 목록과 태그를 겸하지 않는다 |

- `GET /api/workspaces/:workspaceId/clients?view=list`의 응답 예다. project/choice도 같은 고객 순서로 반환한다.

```json
{"view":"list","items":[{"id":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","displayName":"가람","primaryContact":{"id":"11111111-1111-4111-8111-111111111111","name":"가람","email":"contact@example.org"},"tagIds":["33333333-3333-4333-8333-333333333333"],"revision":0,"imageRevision":0,"avatar":null}],"tagDefinitions":[{"id":"33333333-3333-4333-8333-333333333333","name":"Lead","builtIn":"lead"}]}
```

- `?view=tags` → `{"view":"tags","tagDefinitions":[]}`(빈 사전). `?view=settings` → 아래는 고객이 없는 별도 공간이다.

```json
{"view":"settings","tags":[{"id":"55555555-5555-4555-8555-555555555555","name":"Client","builtIn":"client","clientCount":0}],"fieldDefinitions":[{"id":"44444444-4444-4444-8444-444444444444","name":"Phone Number","builtIn":"phone","revision":0}]}
```

- `?view=project` → `{"view":"project","items":[{"id":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","displayName":"가람","email":"contact@example.org"}]}`. `?view=choice&purpose=contract` → `{"view":"choice","purpose":"contract","items":[]}`(빈 공간). `?view=recipients&purpose=form&clientId=09f37d2c-7268-4db9-a3b5-58c7d4ab2871` → 아래와 같다.

```json
{"view":"recipients","purpose":"form","clientId":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","defaultContactId":"11111111-1111-4111-8111-111111111111","contacts":[{"id":"11111111-1111-4111-8111-111111111111","name":"가람","email":"contact@example.org"}]}
```

**C04 예외**. FE `client-list.tsx`는 전체 결과에서 URL q(미지정 `""`, trim 없음)를 표시명·기본 담당자명·이메일과 각각 toLocaleLowerCase 후 부분 일치시킨다. sort는 생략·미지원 시 기본 순, name-asc/desc, contact-asc/desc는 해당 열 localeCompare와 방향, 동률은 안정적인 원 순이다. 위 query와 달리 **화면 주소의 q·sort**다. C04의 서버 페이지 후보를 적용하지 않고 서버가 전체를 position 순으로 주며 FE가 현행 검색·정렬·건수를 완성한다. HTTP q/sort/direction/page/pageSize는 400이다. 태그 고급 필터·다중 행 선택·내보내기·금액 합계 없음. 전체 크기와 사전 개수·전송 한도는 Q-026에서 확인한다. 임의 잘림 금지, 범위가 크면 전체 의미와 언어 정렬을 보장할 조회 변경을 별도 확정한다.

목록은 화면에 필요한 기본 연락처와 태그만 일괄 조회하고 이미지 바이트는 분리한다. 정렬은 같은 FE 환경에서 원래 순서의 복사본에 적용한다. 전체 목록과 목적별 선택지 모두 권한 적용 후 크기·메모리·대기·이메일 수집량을 측정한다. 운영 한도를 넘으면 일부만 200으로 내리거나 빈 성공으로 바꾸지 않고 조회를 중지한다. 보호 한도와 동등한 대체 검색·정렬의 검증은 대규모 공간 제공 전 조건이다.

R 실패는 빈 목록으로 치환하지 않고 같은 조건을 재시도한다. IME 조합 확정 뒤에만 q를 replace하고 지우기는 q만 제거한다. sort·기타 query·hash·이력 state, 상세의 clientListFrom과 뒤로 가기를 유지한다. 검색에 이메일이 들어갈 수 있어 현행 URL·이력 노출은 전환 위험이다. 분석·access log·오류 수집에서 query와 복귀 주소를 제거하고 Referrer-Policy: no-referrer를 적용한다. 보안 기준상 원문 URL 금지인 live에서는 진입 즉시 q를 읽고 정제한 뒤 이후 방문별 메모리와 불투명 복귀 키로 조건을 잇는다. 재로드·직링크의 조건 복원과 개인정보 충돌은 Q-026에서 전환 전 검증하고 미해결 시 기존 검수 경로를 조용히 변경하지 않는다. 무관한 화면에서 돌아오거나 복귀 키의 계정·공간·방문이 다르면 조건을 공유하지 않는다. 키 유실 시 원문 복구를 보장하지 않는다. 기존 URL 진입도 최초 요청 전에 남을 수 있는 프록시·서버 기록부터 차단해야 한다.

라이브의 조건 보관은 허용된 동일 사용자·소속·목록 방문 범위로 제한하고 로그아웃·회수 때 폐기한다. 과거 q가 든 주소를 clientListFrom이나 중첩 업무 복귀 state에 다시 복사하지 않는다. [전역 검색](NAV_API.md#api-nav-02)은 별개 경로로 X-Nav-Search에 한정하고 원문·인코딩 값을 모두 마스킹한다.

- **근거·관측:** [create-client-store.ts](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [client-list.tsx](<../../../../FE/user-web/src/features/clients/components/client-list.tsx>) · [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [new-project-dialog](<../../../../FE/user-web/src/features/projects/components/new-project-dialog.tsx>) · [new-client-dialog](<../../../../FE/user-web/src/features/clients/components/new-client-dialog.tsx>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>) · [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../../../FE/user-web/src/features/forms/model/form-sharing.ts>). event key `onehand.client.list.succeeded/failed` 후보. requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-02"></a>
## API-CLIENT-02 — 고객 상세·필드

- **연결 요구·관계:** [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004) · [REQ-CLI-005](../../FUNCTIONAL_SPEC.md#fn-req-cli-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-005)
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/clients/:clientId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

`/app/clients/:clientId` 직접 진입·상세·정보 탭, 이미지 편집과 저장 후 재조회. Clients query가 현재 접근 고객을 ID로 읽는다. **ClientDetailRequest**는 path workspaceId·clientId, Body: 없음. query view 생략 또는 `detail`이면 상세, `result`면 [07·08 결과 전용](#result)이다. 브라우저 section은 API 입력이 아니다.

| 200 ClientDetailResponse 필드 | wire 타입·출처 | 동작 |
| --- | --- | --- |
| id, companyName, displayName, status | ID, string 또는 null(미입력), string, 고정 `"active"` | 고객·기본 연락처에서 결정. FE는 회사명 null을 기존 모델의 공란으로 옮긴다. 상태 변경 API는 없다 |
| defaultContactId, contacts | ID, Contact[] | 기본 담당자 한 명만 반환한다. `ClientDetail`에 필요한 ID만 배열에서 복원한다. 다른 연락처가 이행돼도 이 배열을 수신자 전체로 간주하지 않는다 |
| tagIds, tags | ID[], Tag[] | 연결된 사전만 같은 순서로. 번역은 키가 있을 때만 |
| revision, imageRevision, avatar | R, R, AssetRef 또는 null | 목록과 같은 현재 슬롯·같은 판본. 07/08 후 고객 판본만으로 정의 변경을 판정하지 않는다 |
| fieldDefinitions, customValues | Field[], Value[] | 활성 정의 전체는 설정과 같은 순서, 저장값은 같은 고객·활성 정의만 그 순서로. 정의별 최대 한 행. adapter는 clientId를 부모에서 채운다 |

`GET /api/workspaces/:workspaceId/clients/09f37d2c-7268-4db9-a3b5-58c7d4ab2871` → 200 예시다.

```json
{"id":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","companyName":null,"displayName":"가람","status":"active","defaultContactId":"11111111-1111-4111-8111-111111111111","contacts":[{"id":"11111111-1111-4111-8111-111111111111","name":"가람","email":"contact@example.org"}],"tagIds":["33333333-3333-4333-8333-333333333333"],"tags":[{"id":"33333333-3333-4333-8333-333333333333","name":"Lead","builtIn":"lead"}],"revision":2,"imageRevision":1,"avatar":{"assetId":"4ef652f6-180b-494f-86e5-22c6cd6bbe49","refId":"71d330c9-0992-48b8-a61d-75de20e7ec17","displayName":"studio.png","mediaType":"image/png","sizeBytes":18432},"fieldDefinitions":[{"id":"22222222-2222-4222-8222-222222222222","name":"참고","builtIn":null,"revision":1}],"customValues":[{"fieldId":"22222222-2222-4222-8222-222222222222","value":"","revision":1}]}
```

`?view=result`와 원 07 키 → `{"state":"applied","operation":"SET_VALUE","canResume":false,"status":200,"result":{"clientId":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","fieldId":"22222222-2222-4222-8222-222222222222","clientRevision":1,"fieldRevision":1,"valueRevision":1}}`. 이후 08이 확정돼 상세 고객 판본이 더 높아도 정상이다.

- 상세 R에서 현재 기본 담당자 원문을 보고 사용자가 복사를 선택할 때만 `navigator.clipboard.writeText`를 호출한다. 거부/미지원은 복사 실패 안내, clipboard 결과는 같은 방문에서만 표시한다. 복사·탭 변경은 서버 저장이 없다.
- `section` 미지정/잘못된 값은 projects, invoices/forms/info로 전환할 때 같은 clientId와 허용 복귀 문맥을 유지한다. 프로젝트·청구·폼은 각각 PROJECT-01·INVOICE-01·FORM-01에 이 ID를 인계해 그 업무 접근까지 필터링한다. 전체 목록으로 대체하지 않는다. 폼 게시 자체와 고객에게 한 명시 공유를 구분한다. 관련 탭 실패는 그 탭만 다시 조회한다. 본 고객 404는 이전 고객을 지우고 허용 목록으로 돌아간다. 고객 탭의 프로젝트 카드 조회와 생성 창의 고객 선택(이 API 01 project)은 방향이 다르다. 생성 결과가 불명이면 [프로젝트 의도](PROJECT_API.md#result)와 고객 의도를 나눠 조회한다.
- 폼 공유는 고객에서 들어오면 해당 ID로 시작한다. `selectShareTarget`·`useFormShare`처럼 같은 대상 재선택은 입력을 보존한다. 고객이 바뀌면 이전 프로젝트·수신자·메시지를 비우고, 프로젝트 또는 수신자만 바뀌면 메시지를 비운다. 01 choice/recipients와 PROJECT-01이 늦게 도착해도 예전 고객의 연락처를 쓰지 않는다. 공유 시 선택한 프로젝트와 수신자를 각각 그 고객에 다시 대조한다. 다른 고객으로 실제 공유한 결과를 최초 상세 고객에게 귀속하지 않는다. 공유 성공 표시는 실제 대상·현재 방문에 한정하고 발송 접수와 외부 전달 성공을 구분한다.

| 02 이후 별도 소비 · 같은 W와 고객 ID 고정 | 필요한 반환과 복귀 경계 |
| --- | --- |
| [PROJECT-01](PROJECT_API.md#api-project-01) · ClientProjects | `view=client`의 clientId는 필수다. N과 각 J를 교차한 고객별 전체 id·clientId·name·stage. 고객 경유 생성은 이 고객을 고정한다. 직접 경로·state의 다른 고객/프로젝트 조합을 먼저 거절한다 |
| [INVOICE-01](INVOICE_API.md#api-invoice-01) · ClientInvoices | 허용 청구서 행과 전체 잔액 세 종류는 [01 client 전체 집계](INVOICE_API.md#api-invoice-01)를 따른다. 화면의 invoiceBalances는 목 원본 계산이다. live Card에 없는 due·paidMinor를 채워 재합산하지 않는다. 응답의 clientId·asOf·통화를 확인하고 balances의 정수 문자열을 표시한다. 생성은 별도 O, 고객 진입은 이 고객의 프로젝트만 제안한다. 프로젝트 경유와 고객 인수가 충돌하면 다른 고객으로 묵시 전환하지 않는다 |
| [FORM-01](FORM_API.md#api-form-01) · ClientForms | 고객별 응답 요약(제출 당시 title·displayName·responseId)과 Owner의 게시 폼 선택지를 구별한다. 선택한 응답의 formId·responseId·고객 귀속은 이동 후에도 Forms가 검증한다. 응답 상세는 기존 FORM-09의 책임이다 |

- 숨은 탭을 미리 읽어도 고객·업무 권한을 생략하지 않는다. 고객 변경·회수 시 탭별 결과·공유 대화상자·sent 안내와 진행 요청을 함께 무효화한다. `ClientBusinessReturn`의 프로젝트/폼 clientWorkOrigin과 청구 invoiceOrigin은 계정·W·소속·허용된 상세 경로·원 고객·탭을 대조한다. `previewReturnPath` 검증과 동일하게 외부/변조 복귀를 막고, 출처 불명은 현재 허용 화면으로 돌아간다. 상세의 목록 복귀는 유효한 clientListFrom 또는 `/app/clients`다.

- **근거·관측:** [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>) · [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.detail.succeeded/failed` 후보. requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-03"></a>
## API-CLIENT-03 — 고객과 기본 담당자 생성

- **연결 요구·관계:** [REQ-CLI-001](../../FUNCTIONAL_SPEC.md#fn-req-cli-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-001) · [REQ-PRJ-001](../../FUNCTIONAL_SPEC.md#fn-req-prj-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-001) · [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001)
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/clients` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

전역 `create=client`와 고객 목록의 신규 창, 프로젝트 안 새 고객, 제안의 새 고객 선저장. Clients 생성 use case가 N으로 고객·기본 담당자·선택 태그를 한 번에 저장한다. 상위 업무가 O이면 그 업무는 추가 검사한다. **ClientCreateRequest**는 path workspaceId, query 없음.

| body 필드 | wire·필수·빈 값 | 검증·소유 |
| --- | --- | --- |
| companyName | string 선택, 누락/trim 공란은 미입력, 명시 null 금지 | trim 후 ≤200. 미입력은 DB NULL, 고객 표시명은 담당자 이름 |
| contactName | string 필수 | trim 후 1..200. 기본 담당자 원명 |
| email | string 필수 | trim 후 1..254, `^[^\s@]+@[^\s@]+\.[^\s@]+$` 전체 일치. 발송·소유 확인·로그인 주소 변경 없음 |
| tagIds | ID[] 필수, `[]` 허용 | 공간의 기존 사전 0..N. 목 Set처럼 중복 제거, 입력 순서 무의미, 모든 ID 검사. 하나라도 타 공간·없음이면 연결 전 전부 거절. UUID 바이트로 중복을 제거하며 원 요청 크기·원소 한도는 중복 제거 전에 적용한다(Q-026) |

`POST /api/workspaces/:workspaceId/clients` 예시와 **201 ClientCreateResponse**다.

```json
{"companyName":" ","contactName":" 가람 ","email":"contact@example.org","tagIds":["33333333-3333-4333-8333-333333333333"]}
```
```json
{"clientId":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","contactId":"11111111-1111-4111-8111-111111111111","clientRevision":0}
```

| 응답 | 타입·출처 |
| --- | --- |
| clientId, contactId, clientRevision | ID 신규 고객, ID 신규 기본 담당자, R 최초 0. FE는 clientId를 고객 id로 매핑하고 필요한 현재값은 01/02로 조회한다 |

서버는 `clientDraftIssue`와 동일하게 필수 이름·이메일 형식·각 길이를 다시 검사한다. FE maxlength는 trim 전 입력도 제한한다. 400 필드 오류는 해당 입력에 초점, 태그 관계 오류는 선택지를 재조회하고 문제 항목을 명시적으로 바로잡는다. 실패 시 부분 고객·연락처가 생기지 않는다. 동일 의도만 중복 방지하며 같은 이름·주소를 통한 기존 고객 검색/자동 병합·존재 알림은 없다. 목 시나리오 `empty`가 쓰기를 막는 것과 정상 공간에 고객이 0명인 것은 구별한다. 0명일 때도 인증·사전 조회가 정상이면 첫 등록과 필드 관리가 가능하다.

- 전역 성공은 생성 창을 replace해 해당 상세로 이동한다. cancel은 create만 제거한다. 생성 완료 안내는 현재 생성 방문에서 한 번, POP 재방문 때 반복하지 않는다. 프로젝트 내부에서는 새 ID를 초안에 설정하고 고객 창만 닫아 나머지 입력과 초점을 보존한다. 생성 성공 후 선택지 재조회가 늦어도 확정 ID를 유지한다. 같은 이름의 첫 행에 대입하거나 과거 선택지에서 찾지 못했다는 이유로 재생성하지 않는다. 상위 제출 전에는 최신 고객 관계를 다시 검사한다.
- 제안은 기존 고객이면 생성 없이 선택, 신규면 회사명 공란·contactName=clientName·email=clientEmail·tagIds=[]로 호출하고 **새 프로젝트**를 거쳐 문서를 만든다. [DB 제5절](../DB-SCHEMA/CLIENT.md#ports)의 선저장 순서를 따른다. 상위 실패·취소·이탈 후에도 이미 확정된 고객은 유지한다. 상위 재시도는 확인된 자식 ID를 재사용하고, 같은 고객을 다시 선택하면 종속 초안을 초기화하지 않는다. 목의 입력 JSON 포함 childKey를 HTTP 헤더로 보내지 않는다. `proposal-values`는 이름 trim 후 길이, 이메일 trim 후 형식과 **입력 원문** 길이 254를 선검사한다. 03의 서버 검증과 함께 적용한다. 기존 고객/프로젝트 선택이 유효하면 해당 생성은 생략한다.

- **근거·관측:** [create-client-store.ts](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>) · [project-types.ts](<../../../../FE/user-web/src/features/projects/model/project-types.ts>) · [project-edits.ts](<../../../../FE/user-web/src/features/projects/model/project-edits.ts>) · [프로젝트 접근/저장](<../../../../FE/user-web/src/features/projects/data/create-project-store.ts>) · [new-project-dialog](<../../../../FE/user-web/src/features/projects/components/new-project-dialog.tsx>) · [new-client-dialog](<../../../../FE/user-web/src/features/clients/components/new-client-dialog.tsx>) · [proposal-types.ts](<../../../../FE/user-web/src/features/proposals/model/proposal-types.ts>) · [create-proposal-store.ts](<../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts>). event key `onehand.client.create.succeeded/failed/replayed` 후보. requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-04"></a>
## API-CLIENT-04 — 공간 고객 필드 생성

- **연결 요구·관계:** [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004)
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/client-fields` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

`ClientFieldDefinitions` 설정의 추가 행에서 명시 완료. Clients 정의 생성, path workspaceId, query 없음. 고객 ID나 최초 기대 판본이 필요 없다.

| DTO | 필드·위치·타입 | 검증·출처 |
| --- | --- | --- |
| ClientFieldCreateRequest | body name:string 필수 | trim 후 1..100, 활성 원명 대소문자 무관 중복 불가. inline 임시 ID·builtIn 전송 금지 |
| ClientFieldCreateResponse | 201 fieldId:ID, fieldRevision:R | 새 서버 ID, 최초 0. 내장 라벨이 없는 사용자 정의 |

```json
{"name":"  참고 사항  "}
```
```json
{"fieldId":"22222222-2222-4222-8222-222222222222","fieldRevision":0}
```

현재 ClientFieldDefinitions.save는 공란·중복 시 초점을 주고 store.edit도 호출한다. 최종 거절은 client-edits에 있다. live 04·05는 유효성·자기 ID 제외 중복을 FE에서 예비 확인하고 서버가 [원명 비교키](../DB-SCHEMA/CLIENT.md#schema)와 활성 유일 제약으로 동시 입력을 판정한다. 공란·101자는 400, 중복은 409 FIELD_NAME_TAKEN이다. 초안과 초점을 보존한다. 저장하면 설정 첫 행과 모든 고객 정보 탭 정의가 갱신되고 기존 고객 값 행을 일괄 만들지 않는다. 추가 중 취소는 임시 행만 폐기한다.

- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.fieldCreate.succeeded/failed/replayed` 후보. requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-05"></a>
## API-CLIENT-05 — 공간 고객 필드 이름 변경

- **연결 요구·관계:** [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004)
- **HTTP·접근:** `PATCH /api/workspaces/:workspaceId/client-fields/:fieldId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

`ClientFieldDefinitions`의 기존 행 편집. Clients 정의 개명. path workspaceId·fieldId, query 없음. 이름만 변경한다.

| DTO | 필드·위치·타입 | 검증·출처 |
| --- | --- | --- |
| ClientFieldRenameRequest | body name:string, expectedRevision:R 모두 필수 | 04와 같은 원명 검증, 편집 시작 시점의 정의 판본으로 비교 |
| ClientFieldRenameResponse | 200 fieldId:ID, fieldRevision:R | 같은 정의 ID, 이전 판본 +1 |

```json
{"name":"참고","expectedRevision":0}
```
```json
{"fieldId":"22222222-2222-4222-8222-222222222222","fieldRevision":1}
```

`clientFieldLabel`이 번역한 내장 라벨로 편집을 시작한다. 언어 변경은 입력을 다시 쓰지 않는다. `applyClientEdit`대로 저장한 이름을 일반 원명으로 삼고 builtIn을 해제한다. 같은 표기여도 **새 명시 저장**이면 판본이 증가한다. 번역 전 name으로 중복 판정하므로 다른 언어에서 보이는 이름만 같아도 서로 다른 ID일 수 있다. 동일 공간 모든 고객은 같은 정의를 다시 읽고 값 행과 그 판본은 유지한다. 06 선행 또는 낡은 판본은 409로 재열기, 취소는 원래 행으로 초점 복귀다.

- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.fieldRename.succeeded/failed/replayed` 후보. requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-06"></a>
## API-CLIENT-06 — 공간 고객 필드와 연결 값 제거

- **연결 요구·관계:** [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004)
- **HTTP·접근:** `DELETE /api/workspaces/:workspaceId/client-fields/:fieldId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

설정의 삭제 확인창에서 Clients가 **현재 공간의 해당 정의와 모든 고객의 연결 값**을 함께 제거한다. 삭제 확인 전 닫기는 호출하지 않는다. path workspaceId·fieldId.

| DTO | 필드·위치·타입 | 검증·출처 |
| --- | --- | --- |
| ClientFieldDeleteRequest | query expectedRevision 필수, R 십진 문자열 | 삭제 확인을 연 정의 판본이다. 요청 Body: 없음. 소속·고객·값 판본 대입 금지 |
| 성공 | 204, Body: 없음 | response DTO와 JSON 파싱 없음. 01 결과 확인에 종료 ID·판본만 남긴다 |

`DELETE /api/workspaces/:workspaceId/client-fields/22222222-2222-4222-8222-222222222222?expectedRevision=2` → `204 No Content`. 확인 도중 다른 탭이 개명했다면 409 후 현재 이름과 영향 범위를 다시 보여준다. 값 저장이 먼저 확정되면 그 값도 제거한다. 대상 외 고객 데이터·다른 정의·다른 공간·과거 문서 사본은 변경하지 않는다. 실패 시 정의와 값 모두 유지한다. 저장 중 닫기(`cancelWhilePending`)도 서버 취소로 단정하지 않는다. 성공하면 해당 정의의 열린 편집을 만료시키고 설정·해당 공간 상세를 무효화한다. 다른 모달이나 새 방문의 초점을 뺏지 않고 가능한 경우 추가 버튼으로 돌린다. 이미 없다는 이유만으로 내 삭제가 성공했다고 보지 않는다.

- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.fieldDelete.succeeded/failed/replayed` 후보. requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-07"></a>
## API-CLIENT-07 — 고객별 텍스트 값 저장

- **연결 요구·관계:** [REQ-CLI-004](../../FUNCTIONAL_SPEC.md#fn-req-cli-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-004)
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/clients/:clientId/field-values/:fieldId` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

`ClientFieldValueRow` 고객 정보 탭에서 한 줄 편집 완료. Clients가 path workspaceId·clientId·fieldId 한 쌍의 원문만 전체 대입한다. query 없음.

| DTO | 필드·위치·타입 | 검증·출처 |
| --- | --- | --- |
| ClientFieldValueRequest | body value:string 필수 | trim 없이 0..1000. 공백 유지, `""`는 표시 내용 비우기, null·누락은 400. 원문을 숫자·목록으로 변환하지 않는다 |
| 같은 요청 | body expectedFieldRevision:R, expectedValueRevision:R 필수 | 활성 정의와 편집한 값의 원 판본. 미생성 값만 0. 이전 저장 근거가 있는 부재는 복구 전 거절. 두 판본 중 하나라도 다르면 409 |
| ClientFieldValueResponse | 200 clientId:ID, fieldId:ID, clientRevision:R, fieldRevision:R, valueRevision:R | 고객·정의 ID, 고객 +1, 확인한 정의 판본 그대로, 해당 값 +1. 원문은 02에서 읽는다 |

```json
{"value":"","expectedFieldRevision":1,"expectedValueRevision":0}
```
```json
{"clientId":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","fieldId":"22222222-2222-4222-8222-222222222222","clientRevision":1,"fieldRevision":1,"valueRevision":1}
```

가상 0에서 빈 문자열을 저장해도 실제 1이 되므로 뒤늦은 최초 저장이 성공하지 않는다. 같은 값이라도 신규 의도는 +1, 같은 키 재생은 증가 없음. 02는 이 경우 Value 행을 돌려주고 FE는 빈 문단만 숨긴다. 05/06 충돌은 해당 편집을 중지하고 설정·상세 재확인, 값 충돌은 현재값을 별도 표시하고 자동 덮어쓰지 않는다. 개명/삭제 후 같은 이름으로 옛 입력을 연결하지 않는다. 취소 시 편집 버튼으로 복귀한다.

- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.fieldValue.succeeded/failed/replayed` 후보. requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-client-08"></a>
## API-CLIENT-08 — 고객 이미지 연결·제거

- **연결 요구·관계:** [REQ-CLI-005](../../FUNCTIONAL_SPEC.md#fn-req-cli-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-005)
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/clients/:clientId/avatar` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.

`ClientImageEditor`의 명시 저장 또는 `ClientImageControl`의 별도 제거 확인. Clients가 [5-5 수신](ASSET_API.md#api-asset-01)과 분리해 현재 참조만 확정한다. path workspaceId·clientId, query 없음.

| DTO | 필드·위치·타입 | 검증·출처 |
| --- | --- | --- |
| ClientAvatarRequest | body assetId:ID 또는 null 필수 | 검증된 해당 고객의 미소모 STAGED 수신 ID. 5-5가 허용한 범위에서 08의 신규 연결은 최초 등록·교체만 허용한다. 현재 ACTIVE 재지정은 원 명령 재생을 제외하고 409 STATE_CONFLICT. null은 명시 제거. 누락·`""`·refId·임의 URL·Blob 금지 |
| 같은 요청 | body expectedImageRevision:R 필수 | 편집/제거 창 진입 당시 이미지 판본. 최신 조회로 초안의 판본을 바꾸지 않는다 |
| ClientAvatarResponse | 200 clientId:ID, imageRevision:R, clientRevision:R | 해당 고객 ID와 이미지·고객 판본 각각 +1. 현재 AssetRef는 01/02에서 읽는다 |

최초 연결 예시다.

```json
{"assetId":"4ef652f6-180b-494f-86e5-22c6cd6bbe49","expectedImageRevision":0}
```
```json
{"clientId":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","imageRevision":1,"clientRevision":2}
```

제거는 `{"assetId":null,"expectedImageRevision":1}` → `{"clientId":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","imageRevision":2,"clientRevision":3}`(다른 변경 없음). 이미지가 없으면 FE는 안내만 하고 요청하지 않는다. 새 제거 의도에 현재 대상이 없으면 409 STATE_CONFLICT다. 같은 원 키의 적용 결과는 그대로 재생한다.

1. 선택/다시 읽기 때 image/png·image/jpeg·image/webp, 1..2,097,152바이트, `createImageBitmap` 판독과 close를 적용한다. 새 선택은 이전 읽기를 무효화한다. 읽기 중·오류·미변경 저장 금지. 미리보기/취소/편집 닫기만으로 현재 이미지를 바꾸지 않는다. `useClientImageDraft(client.image)`에 넣을 저장본은 02의 표시명과 ASSET-02의 인가된 Blob을 같은 참조로 조합한다. 현재 편집 창의 파일명은 텍스트로만 표시하고 null이면 생략한다. 시작 판본이 바뀌거나 새 로컬 선택이 생기면 뒤늦은 초기 미리보기를 적용하지 않는다. 읽기 실패 시 현재 방문 내 마지막 선택만 로컬 재판독한다.
2. 저장 의사 후에만 신규 파일을 ASSET-01 multipart로 보낸다. 텍스트 part `meta`는 purpose=CLIENT_AVATAR, workspaceId, targetId=clientId, displayName 네 필드의 JSON이고 `file`은 별도 바이트 part다. 서버도 실제 형식·길이·디코딩을 확인한다. 수신 오류 400·413·415와 503/결과 불명은 [ASSET 오류/복구](ASSET_API.md#errors)를 적용한다. 같은 업로드 의도 확인이 먼저며 정상 validated 결과의 assetId·마감을 받아야 08로 진행한다. 수신 성공만으로 저장 안내를 띄우지 않는다.
3. 08의 원 의도 확인 후 [DB 제4절](../DB-SCHEMA/CLIENT.md#transactions) 잠금 아래 W·본인/소속·목적·고객·슬롯·현재 접근·판본·소모·만료를 대조한다. 다른 고객/타인 임시 파일은 404, 같은 대상의 만료·비활성·선점은 409다. 이미 적용된 키를 제외하고 유효한 새 파일이 필요하면 다시 선택한다. 업무 실패는 이전 링크 보존, 뒤늦게 남은 임시는 5-5 정리 대상이다. 제거는 ASSET-01 없이 08만 호출한다. 수신 키와 08 의도 키를 별도로 유지한다. 08 결과 불명이면 먼저 02 결과를 확인하고 새 파일을 자동 수신하지 않는다. 미적용이 확인되고 임시가 만료되면 재선택·새 수신·새 08 의도를 구별한다.
4. 성공한 동일 방문에서 한 번 알리고 목록·상세 둘 다 재조회한다. 현재 `AssetRef`는 `GET /api/assets/:assetId?use=member&workspaceId=W&refId=L`로 [ASSET-02](ASSET_API.md#api-asset-02)의 첫 인가와 전달 직전 최신 N·고객·ACTIVE 쌍 재검사를 거친다. 타인의 **저장된** 같은 공간 고객 사진은 N으로 읽을 수 있다. 공개·업로더 전용으로 전환하지 않는다. 새 참조가 생기면 이전 URL을 폐기한다. 권한 회수·교체 후 이전 읽기는 차단하며 이미 내려간 사본까지 회수한다고 약속하지 않는다. 읽기 실패와 avatar=null을 분리하고 실패 시 재조회/바이트 재시도만 한다. 이미지 미리보기와 저장된 Blob을 분리하고 업로드 전후·재편집·refId 변경·캐시 폐기·언마운트 시 각 소유자가 만든 Object URL을 해제한다. 뒤늦게 받은 이전 바이트도 폐기한다. 과거 Blob을 새 고객 또는 회수 후 placeholder로 사용하지 않는다.

- **근거·관측:** [client-edits.ts](<../../../../FE/user-web/src/features/clients/model/client-edits.ts>) · [고객 접근/저장](<../../../../FE/user-web/src/features/clients/data/create-client-store.ts>). event key `onehand.client.avatar.succeeded/failed/replayed` 후보. requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="errors"></a>
## 오류·관측·화면 복귀

전 API에 [공통 C05](COMMON.md#errors)와 아래 분기만 적용한다. 새 실패 응답은 statusCode:int(HTTP와 동일), error:string(고정 code), message?:string(안전 안내), field?:string(해당 입력명만), retryable?:boolean이다. 누락한 선택값은 알 수 없음이며 자동 재시도를 뜻하지 않는다. 예컨대 05의 이름 충돌이다.

```json
{"statusCode":409,"error":"FIELD_NAME_TAKEN","message":"같은 이름의 고객 필드가 있습니다.","field":"name","retryable":false}
```

| 대상·status / code | 허용 안내·처리 | 로그 |
| --- | --- | --- |
| 전부 400 VALIDATION_FAILED, 03·07·08 400 INVALID_RELATION(허용되지 않은 입력 조합) | 입력 형식·조합을 확인하고 현재 입력과 첫 오류 초점을 유지한다. 다른 공간 ID는 관계 설명 없이 은닉 | debug/warn |
| JSON 변경 413 PAYLOAD_TOO_LARGE / 415 UNSUPPORTED_MEDIA_TYPE | 원문 한도 초과 또는 JSON 이외 형식은 결합 전 차단한다. 구조상 허용 크기 안의 개별 필드 제한 위반은 400이다. ASSET의 파일 오류와 구분한다 | warn |
| 전부 401 AUTH_REQUIRED / SESSION_EXPIRED | 로그인 확인. 공통 client가 허용된 갱신 후 같은 문맥일 때만 재개한다. 로그인 변경 시 이전 화면 입력·키·캐시를 적용하지 않는다 | warn |
| 전부 403 FORBIDDEN, 404 NOT_FOUND | 출처·소속·역할·대상 거절. 타 공간/없는 대상은 같은 안전 응답. 해당 데이터·임시 URL 제거 후 NAV 재판정, 허용된 화면으로 복귀 | warn / info |
| 전부 409 REVISION_CONFLICT | 같은 소속의 기대 판본 오류는 NAV부터, 05~08은 충돌한 정의·값·이미지를 새로 읽어 재편집. 권한이 살아 있는 현재 방문에서만 초안 분리 보존 | warn |
| 04·05 409 FIELD_NAME_TAKEN, 05~08 409 STATE_CONFLICT | 이름 중복 또는 같은 공간의 이미 종료된 대상/사용 불가 파일. 종료 정의와 타 공간을 구별할 조회권이 없으면 404. 사전·상세 재조회 | warn |
| 03~08 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING / COMMAND_CLOSED / EXECUTION_CONTEXT_CHANGED | 같은 키의 다른 내용 거절, 진행 중이면 확인, 미적용 종료면 재검토, 세대 변경은 결과 확인만. 입력이 다르다고 원 키를 닫지 않는다 | warn, 대기만 info |
| 결과 확인·쓰기 410 RESULT_EXPIRED | 확인 기간 경과 안내, 원 명령 상태 추정 금지. 현재 자료 재확인과 별도 대사 | info |
| 전부 503 READ_FAILED / 500 INTERNAL_ERROR, 쓰기 503 WRITE_FAILED / RESULT_UNKNOWN, 결과·쓰기 503 COMMAND_VERSION_UNAVAILABLE | 읽기 실패는 조회만 재시도, 확실한 미확정은 동일 입력·의도, 불명/네트워크 종료/5xx는 결과 확인 우선. 구 비교 버전·키 미지원은 변경/재개 차단, 가능한 최소 결과만 조회. 오류 응답만으로 미저장 판정 금지 | error |

- 기존 HttpExceptionFilter의 DomainError 매핑·Nest 가변 오류·일반 500과 구분하여 신규 code를 등록한다. 유효성 오류 필드까지 허용 목록으로 변환한다. 각 절의 event key 접미사는 succeeded(일반 읽기 debug/변경 info), failed(표), replayed(변경 재생 info) 중 하나다. 결과 확인은 읽기다. 서버는 requestId·모듈·허용 내부 ID·작업·결과 분류·duration·재시도/확정 여부만 남긴다. 이름·주소·필드명/원문·사진·파일명·검색어·이력 주소·token·의도 키·지문·공급자 원문/stack을 오류·로그·분석·공용 cache로 내보내지 않는다. [기존 ApplicationLogger](../../../../BE/src/shared/application/ports/application-logger.port.ts)는 문자열 log/warn/error를 제공한다. application의 구조화된 허용 필드를 공용 adapter에서 비식별화·직렬화해 info→log, warn/error→동명 메서드로 전달한다. 현재 없는 debug는 지원 전 생략한다. trace 인자에 원문 예외를 전달하지 않는다. 취소·기존 방문 무효화는 장애로 집계하지 않고 진단 실패로 저장을 취소하지 않는다. 저장소 공급자 장애는 5-5의 별도 event와 결과로 확인한다.
- **UI 책임**. User page/route가 URL·허용 복귀와 현재 clientId를, feature hook이 요청·dirty·IME·저장·취소·재시도를, component는 입력과 접근 가능한 표시를, adapter는 UUID/표시 모델과 오류 변환을, 공통 client는 인증·전송을 맡는다. TanStack Query의 서버 원본과 방문별 입력을 분리한다. 복합 폼에는 React Hook Form·Zod 기준을 적용한다. 다른 feature 내부 store에 직접 접근하지 않는다. User/Admin, 목/live를 별도 조립하고 목으로 자동 fallback하지 않는다.
- **지연·폐기**. 공급원·계정·로그인 세대·W·소속 ID/판본·공간 accessRevision·허용 프로젝트·view/purpose·고객·방문과 요청 세대를 결합한다. `useClientEntry`에 더해 새 편집·선택·저장 확인 시 관련 읽기 세대를 올린다. `keepPreviousData`는 같은 접근·같은 대상·같은 투영의 일반 재조회에 한정한다. AbortSignal을 조회 hook에서 adapter·실제 전송까지 넘긴다. 재조회 중인 옛 선택지로 수정·전송하지 않는다. 다른 고객/소속으로 이전 결과를 넘기지 않는다. success·catch·finally·초점·toast는 살아 있는 최신 요청만 적용한다. 03은 목록·태그 건수·관련 선택지를 갱신한다. 04/05/06은 고객 판본과 독립이므로 같은 공간 정의와 모든 상세 캐시를 비운다. 07은 해당 상세와 01 list의 해당 고객 판본, 08은 목록·상세와 바이트를 갱신한다. 탭 복귀/새 문서/권한 변경 시 NAV와 현재 원본을 다시 확인한다. 자동 실시간 동기화를 가정하지 않는다.
- **UI 수명**. 중복 클릭/제출 잠금, 저장 중 입력 변경 차단 또는 별도 새 초안, 한/일 IME 조합 중 Enter·Escape 조기 동작 금지, 한국어/일본어/영어 전환 중 ID·원문·검색 조건 유지. 좁은 화면·확대·키보드, 포커스 표시·대화상자 복귀, aria-invalid/describedby·role=status/alert, 동작 줄이기와 이미지 대체 설명을 유지한다. 이미지가 없을 때 `ClientAvatar`는 표시명의 첫 두 공백 구분 단어의 첫 글자를 쓴다. 현행 `value[0]`의 보조 평면 문자 분할은 live 전환 시 깨진 표시가 없는지 한·일·영과 함께 확인한다. 미리보기·인가 Blob은 `useObjectUrl`처럼 교체/취소/실패/이탈/회수 때 revoke하고 늦은 응답도 버린다. Abort와 이미 commit한 쓰기를 구별한다. 접근 상실 시 이전 개인정보를 화면과 메모리에서 제거한다.
- **호환**. 4단계 draft의 01 HTTP q/sort 후보와 통합 응답을 목적별로 바꾸고 03~05·07·08의 전체/원문 응답은 판본과 ID만 반환한다. 02와 01의 현재 투영이 표시 정본이다. 과거 값과 개인정보를 replay에 복제할 이유가 없다. 06의 무본문은 유지한다. `create-client-store`의 동기 client 조회·일괄 read·void edit·프런트 생성용 임시 문자열은 전송 계약이 아니다. 구 목 경로를 보존하고 권한/조회 준비 → adapter와 하위 선택창 → 원 명령 확인·재조회 → mutation 순으로 함께 전환한다. 기존 generic HTTP는 변경하지 않는다.

<a id="handoff"></a>
## 수용 경로와 구현 인계

| 대상 | 실행 전제 → 행동 → 확인할 결과(후속 검증) |
| --- | --- |
| 01 | 0명·미사용 사전·같은 이름 두 명·서로 다른 W → 각 view/잘못된 purpose/검색 해제·뒤로 → 200 전체·건수·ID·표시 보존, 결과 키 교차·부분 목록 혼입 없음, 비허용 400/403/404, 선택지에 과잉 필드 없음 |
| 02 | 직접 주소→탭 이동·고객 전환·clipboard 거부·과거 응답 지연 → 200 해당 고객만, 복사 실패 안내. 타 공간 404, 회수 후 잔상 없음. 다른 고객과 동명인 자료, 응답 0건인 게시 폼, 제목 변경 후 응답, 기한 당일·부분 입금과 여러 페이지의 합계를 대조 |
| 03 | 빈 회사·이름 200/201·이메일 254/255·중복/혼합 태그·같은 키 병렬·담당자 실패 → 201 한 쌍 또는 400/404/실패 전부 rollback. 상위 취소와 상세 GET 실패 뒤 생성 반복 없음 |
| 04·05 | 100/101·대소문자 중복·내장 번역 편집·동시 개명 → 201/200 또는 400/409, 다중 고객 값 유지. 다른 언어·보조 평면·터키어 I 등 비교 일치 확인 |
| 06 | 취소·다른 탭 개명·값 저장·삭제 중 실패·204 유실·동명 재생성 → 전체 제거 또는 전부 보존. 과거 ID 결과 조회가 신규 정의에 미치는 영향 없음 |
| 07 | 서로 다른 고객·최초 0 동시 저장·공백/빈 값·1000/1001·종료 정의 → 별개 고객은 각 200, 동일 쌍·동일 판본의 다른 명령은 하나만 성공, 나머지 충돌/입력 오류. 값 재조회와 편집 복귀 |
| 08 | 0/상한/상한+1바이트·위장 이미지·타인 STAGED·다른 고객·회수와 읽기·교체와 정리·저장 후 재조회 실패 → 5-5 거절/409/200 분리, 이전 또는 새 참조 한 개까지, 제거 시 0개, 실제 URL 수명 확인. 새 키로 현 ACTIVE를 재지정하면 409, 같은 의도 재생은 당시 200 |
| 공통 | T1/T2 전후 장애·대기·같은 키로 다른 동작·대상·입력, 새 로그인·회수 후 재가입·미관측·마감·키 회전 → [원장](../DB-SCHEMA/CLIENT.md#commands)과 응답 대조. 공통 pipe/guard/filter/CORS·DB 제약/이행·FE mock/live 회귀 포함 |

후속 구현은 [C10](COMMON.md#comments)과 AGENT의 계층·주석·검토표를 적용한다. BE class/interface `// 역할 : ...`, controller method `// API : ...`, 내부 함수·mapper `// 기능 : ...`를 선언·데코레이터 위에 둔다. 권한 재확인·잠금·공동 저장·복구는 `// 1. ...`, `// 2. ...`로 의도를 설명한다. FE 신규/동작 변경 컴포넌트·hook·함수·handler/adapter 위 한 줄 `// 기능 : ...`, 필요시 `// 이유 : ...`·`// 의미 : ...`로 번역과 원명, 판본·폐기 순서의 이유를 한국어로 설명한다. 함수명 단순 번역과 임시 console 출력 금지. DB 주석·catalog, 구현 전 확정/승인 조건과 남은 정책은 [DB 이행](../DB-SCHEMA/CLIENT.md#migration)·[Q 항목](../../OPEN_QUESTIONS.md#clients-5-8)을 따른다. 비동기·분기·부작용 callback은 이름 있는 함수로 분리하고 FE도 여러 의미 있는 처리 단계에는 번호를 붙인다. 단순 JSX·setter·값 전달에 불필요한 주석을 달지 않는다. 실제 연동은 관련 계약 confirmed와 별도 구현 승인 뒤에만 진행한다.

### 2차 보완 · 정의·값·이미지의 독립 실패

06 성공은 전체 정의 사전·고객별 값 투영을 무효화한다. 02의 열린 값 편집은 fieldId와 정의·값 판을 모두 유지하고 종료를 확인하면 사라진 입력을 동명 새 정의에 재전송하지 않는다. 07이 먼저 확정되고 06이 뒤따르면 07의 원 판과 현재 정의 부재가 공존한다. 활성 정의의 저장 증거와 현재 값이 다르면 503 READ_FAILED로 격리한다. 07·08 성공 뒤 02/바이트 실패 시 저장은 유지하고 읽기만 재시도한다. 고객 생성과 후속 프로젝트 실패도 분리한다. [공통 복구](COMMON.md#work-recovery)를 적용한다.
