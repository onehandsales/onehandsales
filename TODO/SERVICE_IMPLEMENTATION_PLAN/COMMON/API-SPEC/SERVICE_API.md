# SERVICE API · 서비스·분류·카탈로그 복사

2026-12-26 KST · **5-13 별도 검토·보완 완료** · 계약 draft · [단위](../../DETAILED_DESIGN_PLAN.md#unit-5-13) · [DB](../DB-SCHEMA/SERVICE.md) · [작성·자체 점검](../../EXECUTION_PLAN.md#stage5-13-draft-20261226) · [별도 검토](../../EXECUTION_PLAN.md#stage5-13-review-20261226) · [잔여](../../OPEN_QUESTIONS.md#service-5-13)

2026-12-17의 별도 검토·보완 완료는 4단계 윤곽 이력이다. [기존 BE](../../EXISTING_BACKEND.md#service-backend)에 전용 controller가 없어 모두 신규다. [여섯 후보](../../API_OUTLINE.md#api-req-svc-001)의 method/path를 유지한다. 카탈로그 탐색은 승인된 정적 자료, 결과 확인은 01, 청구 항목 선택은 02의 단건 조회다. 문서 변경은 문서 소유 API가 수행한다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-SERVICE-01](#api-service-01) | 서비스·분류 조회 | `GET /api/workspaces/:workspaceId/services` | 신규 |
| [API-SERVICE-02](#api-service-02) | 서비스 상세 | `GET /api/workspaces/:workspaceId/services/:serviceId` | 신규 |
| [API-SERVICE-03](#api-service-03) | 서비스 생성 | `POST /api/workspaces/:workspaceId/services` | 신규 |
| [API-SERVICE-04](#api-service-04) | 서비스 수정 | `PUT /api/workspaces/:workspaceId/services/:serviceId` | 신규 |
| [API-SERVICE-05](#api-service-05) | 서비스 삭제 | `DELETE /api/workspaces/:workspaceId/services/:serviceId` | 신규 |
| [API-SERVICE-06](#api-service-06) | 카탈로그 서비스 독립 복사 | `POST /api/workspaces/:workspaceId/service-template-copies` | 신규 |

<a id="service-common"></a>
## 모든 요청과 응답에 적용하는 계약

[공통 C01~14](COMMON.md)와 [서비스 transaction](../DB-SCHEMA/SERVICE.md#service-transaction)을 적용한다. Services application이 01~06을 조정한다. ID는 소문자 표준 UUID, Rev는 0~2147483647 정수, 금액은 별도 표기한다. 필드 표의 기본은 필수·non-null, `?`만 생략, `/null`만 명시 null 가능. 표 밖의 업무 입력·기본값은 없다.

| 위치·이름 | 적용·타입 | 의미와 예 |
| --- | --- | --- |
| path workspaceId, serviceId | W 전부, 서비스 ID는 02·04·05만 ID | W `10000000-0000-4000-8000-000000000001`. 서비스·분류·문서·항목은 항상 W와 함께 검사 |
| header Authorization | 전부 Bearer App access | 5-2 정상 User·기기·세션·loginVersion. refresh·초대·제한 자격·플랫폼 Admin 불가 |
| header X-Workspace-Membership, X-Membership-Revision | 전부 M ID, Rev 십진 문자열 | NAV-01의 현재 소속과 판본. 예 `20000000-0000-4000-8000-000000000002`, `3`. 로그인 User의 JOINED·W 귀속·접근 판본을 서버가 재검사 |
| header Idempotency-Key | 03~06만 각 제출 UUID v4 | 예 `90000000-0000-4000-8000-000000000009`. 같은 명령 재전송에만 재사용 |
| header X-Service-Result | 01 view=result만 원 제출 UUID v4 | 결과 조건. 읽기/쓰기 권한을 부여하지 않는다 |
| header Origin, X-Request-Id?, Content-Type | 허용 User Origin, 선택 추적 UUID, body만 application/json | 같은 출처임을 증명한 GET만 Origin 생략 가능. 누락·신뢰 불가 추적값 재발급 |
| query/body/cookie | GET·DELETE는 Body: 없음. POST·PUT은 query 없음 | 아래 지정한 query만. cookie와 X-Auth-Context 없음, credentials omit. 쿠키 발급·교체·삭제 없음 |

- HTTPS, 허용 Origin 검증과 CORS 분리. OPTIONS에 GET·POST·PUT·DELETE와 위 사용자 지정 헤더·Authorization·Content-Type을 허용한다. Vary: Origin, Access-Control-Expose-Headers: X-Request-Id. 성공과 오류에 X-Request-Id·Cache-Control: no-store, 본문은 application/json, 204만 미파싱. CORS 차단·헤더 조회 실패는 저장 실패의 증거가 아니다. 쿠키를 통한 묵시 인증 없이 CSRF 경계를 유지한다. C03의 신뢰할 같은 출처 증명이 없는 Origin 누락·null·복수 Origin은 거절한다. preflight에는 업무 인증을 요구하지 않는다. 브라우저의 별도 refresh는 Auth 계약으로만 처리한다. 허용 전송 크기는 최장 정상 JSON의 escape·다국어와 헤더까지 검산한다.
- 병합 전 중복 단일 헤더, decode 후 중복 query, JSON escape 후 중복 키, 숨은 필드·배열·추가 객체·강제 타입 변환을 거절한다. Rev는 body에 부호·소수·지수 없는 JSON 정수, query/header는 0 또는 0으로 시작하지 않는 ASCII 숫자열만 받는다. 문자열은 UTF-16 길이, 유효 Unicode, NUL·단독 surrogate 금지. 빈 ID·공백을 섞은 enum·문자열 "null"로 ID 대체 불가.
- 크기 검사·raw headers/URL/JSON 토큰 보존 → AuthGuard와 CurrentUserResolver → 전역 ValidationPipe 및 ParseUUIDPipe·빈 query/body의 EmptyRequestPipe → controller → application 순이다. 본문 없는 요청의 JSON null·배열·필드와 빈 본문을 파싱 전후 구별한다. 중복·금지 키는 객체로 합치기 전에 막는다. 쓰기에서는 전역 변환이 과거 요청을 지우지 않도록 원 표현과 고정 외피(W·경로·자격·키·method)만 먼저 다룬다. application이 현재 인가 후 원 키의 규격을 선택한다. presentation은 그 판본의 DTO를 검증해 정규 command를 전달한다. 두 단계 사이에 transaction을 잡아 두지 않고 application이 명령과 판본을 다시 확인한다. 구현 DTO나 HTTP 원문을 domain에 넘기지 않는다. 의도 잠금 뒤 최초 접수의 규격이 달라졌으면 T를 끝내고 해당 규격으로 다시 검증한다. 기존 키로 다른 명령을 제출하면 명령별 DTO에 앞서 현재 결과 권한·기한과 operation부터 대조한다. 검증 실패로 신규 원장을 만들지 않는다.

| 접근 | 적용 범위 | 최종 검증 |
| --- | --- | --- |
| N | 01 library와 화면의 정적 탐색 | [5-4](NAV_API.md#api-nav-01)의 허용된 비초대 소속. 명시적으로 대응한 비Owner도 목록과 템플릿 열람. 미대응 BE ADMIN/MEMBER를 임의 허용하지 않음 |
| N+O | 02 편집·확인, 03~06, 01 result | 현재 공간 Owner. 결과·변경에는 유일한 사람 Actor와 원 M까지 검사. 비Owner의 edit/delete 직접 진입은 실제 접근 안내대로 차단 |
| N+O+문서 | 01 proposal·invoice, 02 invoice-copy | 위 역할과 문서 접근, 같은 W의 고객·프로젝트(있는 경우 J) 및 모든 항목 귀속, 원 문서 상태·기대 판본까지 검사. 비공개 대상을 목록 0건으로 위장하지 않음 |

초대된 Partner의 전체 프로젝트 접근, Collaborator의 선택 프로젝트, DIRECT·SELECTED·Team 역할, 플랫폼 ADMIN은 서비스 영역을 열지 않는다. PENDING·만료·REVOKED·정지·잘못된 사용자/소속·재가입 전 소속의 권한을 재사용하지 않는다. 메뉴·직접 링크·목 성공·캐시를 인가로 사용하지 않는다. 작업공간 공통 서비스 자체에는 프로젝트 FK가 없다. Auth.CurrentSession → Workspace.RequireAccess(검증한 User·W·M·기대 소속 판본·동작·context) → 필요한 문서 및 Projects.ProjectScope의 실제 부모 관계 검사를 거친다. M의 현재 판본은 **모든** 요청에서 비교한다. W.accessRevision은 서버가 조회 전후 대조하며 FE가 넣는 헤더가 아니다. 문서 목적에 제안·청구 ID만 바꿔 전체 가격을 요청해도 해당 문서의 편집 자격을 다시 확인한다. 여러 고객·항목 중 하나라도 다른 W이면 부분 성공을 허용하지 않는다.

<a id="service-values"></a>
### 가격과 입력 · 03/04 ServiceFields, 06의 서버 원본 검증

| body 필드 | wire 타입·검증 | 화면·저장 의미 |
| --- | --- | --- |
| name | string, trim 후 1~200 | 신규 빈칸, FE 입력 maxLength 200과 serviceIssue 확인. FE가 trim 후 전송, 서버 canonical 문자열만 수락. 중간 공백·대소문자·결합문자 유지, 중복명 허용 |
| description | string 0~10000 | 기본 `""`, `""`로 지움. 공백/개행 포함 원문 보존, null·누락 금지 |
| price | string, ASCII 정수부 1~9자리와 선택적인 점 및 소수부 1~2자리 | 신규 빈칸은 저장 불가. FE 외곽 공백 trim 후 전송. 서버는 남은 공백·부호·지수·쉼표·.5·1.·과다 자릿수·숫자 타입 거절. `"0"` 허용 |
| currency | string USD/EUR/GBP | 신규 USD. 회사·개인·언어와 독립. 변경 시 입력 숫자를 새 통화로 명시 저장, 환율 계산 없음 |
| unit | string fixed/hour/day/item | 기본 fixed. 시간당 표시도 프로젝트 요율·타이머와 독립 |
| categoryId | ID/null | 기본 null 미분류, 04 null 해제. 생략·빈 문자열 금지. 화면의 빈 선택값은 전송 전에 null로 변환한다. 선택한 공간 분류가 없으면 거절 |

03/04는 **여섯 필드 모두** 필요하다. name·price의 trim은 [DB 문자표](../DB-SCHEMA/SERVICE.md#service-schema)를 공유한다. 04만 expectedRevision 추가. wire의 price는 0~999999999.99, 서버는 정수부×100+소수부 오른쪽 0 채움으로 계산한다. 06은 승인된 **정수** 원 단가를 범위 검사해 그대로 쓴다. 세 통화 모두 1/100 단위. `priceMinor` 0~99999999999는 PG integer를 넘고 JS 안전 정수 안이다. DB bigint→범위 검사 후 JSON 정수, 편집은 소수 두 자리, 표시는 실제 currency와 단위 번역. 목 Math.round(Number(price)*100)는 한도 내 소수 두 자리 입력의 결과만 대조한다. 저장 시 초과 자릿수를 반올림해 수용하지 않는다. `" 0001.2 "`는 FE에서 `"0001.2"`로 보내 120이다. `"000000000.00"`는 0, 정수부 10자리는 선행 0도 포함해 거절한다. FE가 입력을 잘라 통과시키지 않는다. JSON 숫자 0은 price가 될 수 없다. 설명은 줄바꿈을 포함한 전달 문자열로 검증한다.

<a id="api-service-01"></a>
## API-SERVICE-01 — 서비스·분류 조회

- **연결 요구·관계:** [REQ-SVC-001](../../FUNCTIONAL_SPEC.md#fn-req-svc-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-001) · [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002) · [REQ-SVC-003](../../FUNCTIONAL_SPEC.md#fn-req-svc-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-003) · [REQ-PRO-002](../../FUNCTIONAL_SPEC.md#fn-req-pro-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-002) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003)

- **서비스 화면·문서 선택·결과 확인**. `GET /api/workspaces/:workspaceId/services` · 신규 · Body: 없음. ServiceListRequest의 query는 다음 닫힌 분기다. ServiceListResponse는 view별 200이다. 읽기 실패는 0건 성공으로 바꾸지 않는다.

| view 필수 string | 추가 query·조건 | 응답 필드 |
| --- | --- | --- |
| library | 없음, N | view, services:LibraryRow[], categories:CategoryRow[] |
| proposal | proposalId:ID, expectedRevision:Rev. 미보관 Drafted 제안, 진행 중인 전달 없음 | view, proposalId, revision:Rev(문서), services:ChoiceRow[]. 현재 같은 USD만 |
| invoice | invoiceId:ID, expectedRevision:Rev. 입금·진행 전달(결과 불명 포함) 없는 Drafted 청구 | view, invoiceId, revision:Rev(문서), services:InvoiceChoice[]. 타 통화도 보이되 02에서 복사 불가 |
| result | 없음, X-Service-Result 필수 | view와 [ServiceResultResponse](#service-result)의 필드만 |

| DTO | 응답 필드·출처 | 소비 |
| --- | --- | --- |
| InvoiceChoice | id:ID, revision:Rev, name:string, description:string, priceMinor:정수, currency:통화 | 활성 Service 원문·가격. 청구 일반 행의 후보 버튼에서 실제 통화·설명까지 표시 |
| ChoiceRow | InvoiceChoice + unit:단위 | 제안 선택의 단가·단위 표시. 검색은 이름·설명 |
| LibraryRow | ChoiceRow + categoryId:ID/null | 편집·삭제 대상 식별, 분류 필터. 모든 목록에서 templateId·행위자·명령·다른 문서 데이터 제외 |
| CategoryRow | id:ID, name:string, color:string | 공간 내 전체 분류. 미사용 포함. 원본 분류 키는 전송하지 않는다 |

1. Services가 현재 접근을 확인하고 문서 목적은 문서 소유 모듈이 공개한 내부 조회 port로 같은 snapshot에서 상태·대상·판본을 검사한다. W와 활성 조건에 맞는 서비스와 필요한 사전을 [같은 snapshot](../DB-SCHEMA/SERVICE.md#service-transaction)에서 displayOrder 오름차순으로 조회한다. 권한 재검사 후 반환한다. 정상 빈 배열은 `[]`, services가 비어도 사전은 독립이다.
2. **C04 예외**. 검색·분류·화면 정렬은 전체 수신 뒤 FE가 수행한다. 윤곽의 q·categoryId·currency 및 page·sort·집계 query는 거절한다. 문서 화면은 W 사전을 받지 않는다. 행 수는 각 배열 전체/현재 필터 결과 길이로 구분한다. 합계·내보내기·숨은 페이지 없음. N의 이름·설명 검색과 단가·단위 표시가 근거다. 이름·설명 원문 수신 허용을 전환 전에 확인한다(Q-003). 가격은 검색 대상이 아니다. 분류 ID 맵으로 표시하고 한 번의 조회에서 건별 추가 호출을 피한다. 배포 전 최장 설명·예상 최대 행 수·압축 전 바이트·정렬 메모리·권한 재검사 시간과 DB 계획을 측정한다. 승인 한계 초과는 부분 성공 없이 503 READ_FAILED다. 일시 장애와 지속적인 자료 크기 초과를 구분하고 후자는 retryable=false로 안내한다. 규모를 충족하지 못하면 승인 전 snapshot 연속 조회와 검색·정렬 동등성을 재설계한다(Q-026).
3. `/app/services`의 tab은 services(기본)/categories다. 분류 탭은 색·이름·목록 이동, 관리 동작은 비활성이다. 서비스 탭은 category 미지정/빈 값 전체, 특정 ID만 일치. 미분류는 번역 표시하며 별도 필터 없음. 분류 창 취소는 원조건, 적용 시만 교체. 검색은 `name + " " + description`과 q를 JS toLowerCase한 부분 문자열로 비교한다. trim·Unicode 정규화·발음 변환 없음. name 기본 asc, category는 현지화한 미분류 포함 표시명, price는 통화 코드 localeCompare 후 minor다. 이름·분류는 현재 locale의 localeCompare, 동률 id.localeCompare, desc는 동률까지 역순이다. 동명 서비스라도 ID로 이동한다.
4. 제안은 trim한 검색어로 같은 결합 문자열을 찾고 선택한 ID와 판본이 보일 때만 추가한다. 청구는 일반 행 이름으로 서비스 이름만 소문자 부분 검색하고 trim하지 않는다. `서비스 관리` 이동 후 library 호출은 SVC-001의 다음 화면이다. 템플릿의 업종·검색은 06 앞의 정적 동작이다.

**전량 조회를 선택한 조건**. library는 설명 검색, 분류 색·필터, 단가 표시와 동률 정렬에, proposal은 검색과 단위 표시, invoice는 후보 설명·실제 통화별 가격 표시와 선택 판본 고정에 각 필드가 필요하다. 같은 원본을 item마다 내려받지 않는다. 같은 문서·판본의 01은 여러 행에서 공유하고 item별 02는 공유하지 않는다. 비Owner에게 선택지나 02로 검색을 우회시키지 않는다. N의 설명 검색만 허용하고 원문 전송은 불허하는 정책이면 library를 그대로 열지 않고 서버 검색의 동등성을 확인한다. 일반 메뉴의 편집 가능 여부는 현재 NAV 문맥과 영역 정책으로 결정한다. 01 성공이나 정적 번들 보유만으로 변경 버튼을 열지 않는다.

- 전량 전송이 가능한지 확인하기 전에 무제한으로 읽지 않는다. W·활성·문서 통화 조건을 건 동일 snapshot에서 순번 기준으로 승인 행 한도+1까지만 검사한다. 사전도 별도 상한을 검사한다. 내부 묶음 단위로 읽으며 UTF-8 직렬화 바이트·시간 예산을 차감하고 초과 시 전체 폐기한다. 부분 배열·빈 성공 금지. 1만 행에 각 1만 ASCII 설명만 넣어도 100 MB이고 다국어·JSON escape·응답 버퍼·FE 소문자 사본·DOM은 추가 비용이다. 잠금 상태로 정렬·네트워크 전송하지 않는다.
- 화면별 한도와 검증 자료는 Q-026이다. 기기 검색 O(전체 텍스트 길이), 정렬 O(n log n) 비교와 collation 비용, 재조회 횟수도 포함한다. 지속 초과는 자동 재시도하지 않는다. 승인을 못 받은 규모에서는 전체 수신을 전제로 출시하지 않는다. 서버로 옮길 경우 q 노출, locale·동률·통화 정렬과 결과 전체성부터 다시 맞춘다.

요청 예시 `GET /api/workspaces/10000000-0000-4000-8000-000000000001/services?view=library`. 다음 예시는 각각 독립 표본이다.

```json
{"view":"library","services":[{"id":"30000000-0000-4000-8000-000000000003","revision":0,"name":"Studio","description":"","priceMinor":3925,"currency":"USD","unit":"hour","categoryId":"40000000-0000-4000-8000-000000000004"}],"categories":[{"id":"40000000-0000-4000-8000-000000000004","name":"Design","color":"#f26b59"}]}
```

- `?view=proposal&proposalId=50000000-0000-4000-8000-000000000005&expectedRevision=1` → `{"view":"proposal","proposalId":"50000000-0000-4000-8000-000000000005","revision":1,"services":[]}`
- `?view=invoice&invoiceId=60000000-0000-4000-8000-000000000006&expectedRevision=2` → `{"view":"invoice","invoiceId":"60000000-0000-4000-8000-000000000006","revision":2,"services":[{"id":"30000000-0000-4000-8000-000000000003","revision":0,"name":"Studio","description":"","priceMinor":3925,"currency":"USD"}]}`

<a id="service-result"></a>
### 01 result · ServiceResultResponse

`?view=result` + `X-Service-Result: 90000000-0000-4000-8000-000000000009`. 현재 W·원 M·사람 Actor·Owner에만 허용한다. 같은 키라도 다른 M의 영역을 탐색하지 않는다. 서버는 [원장](../DB-SCHEMA/SERVICE.md#service-command)의 마지막 commit과 대상 권한만 읽는다. 동일 URL 결과 요청을 병합하지 않는다.

| 응답 필드 | 타입·의미 |
| --- | --- |
| view, state | result 고정, unobserved 미관측 / bound 결합 / applied 확정 / limited 확정 후 원본 종료 / closed 미적용 종결 |
| operation | create/update/delete/copy 또는 unobserved만 null. 다른 명령 결과로 처리 금지 |
| canResume | boolean. bound 중 실행 시한·동일 M 판본과 실행 세대·현재 권한·보존 규격과 아래 명령별 전제가 모두 유효할 때만 true. 실행자 부재나 원문 보유를 보증하지 않음 |
| result | applied인 03/04/06은 ServiceWriteResponse, 05는 `{id:ID}` 원 종료 대상만. 나머지 null. 원 결과 권한이 없으면 limited로도 노출하지 않는다 |

`{"view":"result","state":"applied","operation":"copy","canResume":false,"result":{"id":"70000000-0000-4000-8000-000000000007","revision":0}}`

`{"view":"result","state":"applied","operation":"delete","canResume":false,"result":{"id":"30000000-0000-4000-8000-000000000003"}}`

`{"view":"result","state":"limited","operation":"create","canResume":false,"result":null}`

- 03/04/06 확정 후 원본이 삭제됐으면 limited로 그 사실만 확인한다. 같은 쓰기 재생은 409 STATE_CONFLICT, 재생성 금지. 05 본인의 삭제는 204 그대로 재생한다. 다른 ID로 바꾸거나 수정 후 최신 내용을 당시 결과로 반환하지 않는다.
- canResume은 **그 순간의 서버 실행 전제**다. 03은 제출 분류가 NULL이거나 같은 W에 있어야 한다. 04는 여기에 현재 활성 대상·기대 판본 일치와 증가 여유, 05는 대상·판본·증가 여유만 필요하다. 06은 해당 양식·승인 판본과 실행 경로가 열려 있어야 한다. 모두 원 실행 지문·키와 executeBefore 미만이 필요하다. 비교나 권한의 근거를 읽지 못한 장애는 503이다. false는 실패 확정이 아니며 진행자가 이미 T2를 실행 중일 수 있다. 재로그인 등으로 실행 조건이 돌아오지 않으면 마감·종결 확인까지 새 제출을 겹치지 않는다. GET은 실행·닫기·시간 연장이 없다.
- 원 M·Actor·Owner를 확인하고 replayUntil 이상이면 정리 전이라도 410 RESULT_EXPIRED다. 그 전의 마감 대기 BOUND는 bound/false, 실제 CLOSED는 closed/false다. 원장 행이 없으면 unobserved/null/false다. 같은 로그인에서 refresh만 바뀌어도 최초 M 판본과 로그인 세대가 같으면 재개 가능하다. 권한은 매번 현재 값으로 판정한다. 원 키 확인은 병합·정적 캐시 대상에서 제외한다.

`{"view":"result","state":"unobserved","operation":null,"canResume":false,"result":null}`

`{"view":"result","state":"bound","operation":"copy","canResume":true,"result":null}`

`{"view":"result","state":"closed","operation":"update","canResume":false,"result":null}`

<a id="api-service-02"></a>
## API-SERVICE-02 — 서비스 상세

- **연결 요구·관계:** [REQ-SVC-001](../../FUNCTIONAL_SPEC.md#fn-req-svc-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-001) · [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002) · [REQ-SVC-003](../../FUNCTIONAL_SPEC.md#fn-req-svc-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-003) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003)

- **서비스 편집·삭제 확인의 기준, 저장 뒤 재독 및 청구 선택 확정 전 읽기**. `GET /api/workspaces/:workspaceId/services/:serviceId` · 신규 · Body: 없음. ServiceDetailRequest의 두 query 분기는 모두 200 ServiceDetailResponse다. O가 편집·삭제 대상을 여는 실제 화면으로 한정해 윤곽의 N 단건을 좁힌다. 정적 양식 상세와 다른 경로다.

| query view 필수 | 추가 query · 검증 | 응답 |
| --- | --- | --- |
| detail | 없음. 활성 서비스 ID로만 조회 | view, service:LibraryRow. 편집하지 않는 출처 키와 중복 사전 제외 |
| invoice-copy | invoiceId:ID, expectedRevision:Rev(청구), serviceRevision:Rev, itemId:ID 또는 clientItemKey:UUID v4 정확히 하나 | view, invoiceId, revision:Rev(청구), 요청과 같은 itemId 또는 clientItemKey, service:ChoiceRow, receipt:string. 사전·원장·시간 항목 제외 |

Services가 같은 W의 현재 Owner를 확인한다. detail은 현재 읽은 원본을 편집 기준으로 고정한다. 목록에서 본 판본이 달라졌으면 새 내용을 보여준 뒤 확인을 받는다. invoice-copy는 [청구 사본 규칙](#service-documents)대로 대상부터 재확인한다. 부재·이미 삭제 404, 원본/문서 변경 409, 타 통화 409. 삭제된 상세를 다른 행으로 대체하지 않는다. 실패 시 detail은 잘못된 대상 복귀와 재조회 오류를 구분한다. invoice-copy는 선택 전 행을 유지하고 01 invoice와 청구 판본을 다시 확인한 뒤 재선택한다. 빈 성공 분기는 없다. 두 GET 모두 새 의도 키가 필요 없다.

요청 `GET /api/workspaces/10000000-0000-4000-8000-000000000001/services/30000000-0000-4000-8000-000000000003?view=detail`

```json
{"view":"detail","service":{"id":"30000000-0000-4000-8000-000000000003","name":"Studio","description":"","priceMinor":3925,"currency":"USD","unit":"hour","categoryId":null,"revision":0}}
```

같은 경로 `?view=invoice-copy&invoiceId=60000000-0000-4000-8000-000000000006&expectedRevision=2&serviceRevision=0&clientItemKey=80000000-0000-4000-8000-000000000008`. 아래 receipt는 형식 표본이다.

```json
{"view":"invoice-copy","invoiceId":"60000000-0000-4000-8000-000000000006","revision":2,"clientItemKey":"80000000-0000-4000-8000-000000000008","service":{"id":"30000000-0000-4000-8000-000000000003","revision":0,"name":"Studio","description":"","priceMinor":3925,"currency":"USD","unit":"hour"},"receipt":"v1.1.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}
```

<a id="service-write"></a>
## 03~06 공통 확정·재생

[DB 4~5절](../DB-SCHEMA/SERVICE.md#service-command)의 독립 T1과 업무 T2를 적용한다. 모두 N+O와 현재 M·Actor, Idempotency-Key가 필수다. 전부 즉시 단일 DB 결과를 가지며 외부 접수·파일·메일·청구 실행 없음. 독립 명령의 예시마다 다른 의도 키를 쓴다. 같은 키에 다른 유효 명령이 들어온 경우 원래 operation을 먼저 비교하고 다른 parser로 잘못 해석하지 않는다.

| 응답 | 타입·출처 | 적용 |
| --- | --- | --- |
| ServiceWriteResponse.id | ID, 서버가 생성하거나 수정한 서비스 | 03·06은 201, 04는 200. 02 재조회와 원 결과 복구에 사용 |
| ServiceWriteResponse.revision | Rev, 커밋 당시 판본 | 새 행은 0, 수정은 기대값+1. 재생 시 최신 입력에 덮지 않는다 |
| ServiceDeleteResponse | 204 Body: 없음 | 05만. 01 result에서 원 키로 확인 |

1. 인증·현재 W와 M·Owner → 원 키 대조 → 원 소속·Actor의 결과 접근 → 결과 기한 → 보존 규격의 입력 동일성 순이다. 같은 키로 명령·대상·분류·가격 표현·설명·판본·템플릿을 바꾸면 409 IDEMPOTENCY_MISMATCH. APPLIED는 낡은 expectedRevision이나 이후 카탈로그 교체에 앞서 원 결과를 반환한다. 재실행 없이 재생하며 종료 예외는 [01 result](#service-result)를 따른다. CLOSED는 409 STATE_CONFLICT다. 원장 손상·규격 미지원은 503, 유효한 원 결과의 권한 소실은 403/은닉 404다. 대상을 먼저 읽어 다른 입력의 존재를 알려주지 않는다. 동일 키의 원 결과를 재생할 때 현재 소속 헤더는 갱신해도 된다. 원 서비스·문서별 결과를 새 로그인에서 다시 실행하지 않는다.
2. 신규 T1만 업무 사전검사와 입력·실행 문맥 결합을 확정한다. T2에서 **같은 BOUND와 원 입력**에 현재 자격·실행 세대·마감·부모·판본을 다시 확인하고 저장한다. 같은 키의 입력 변경, 필요한 권한 소실 또는 해당 명령의 기대 판본 불일치는 적용하지 않는다. 권한·세션·기한 최종 검사와 APPLIED 한 행까지 모두 성공해야 commit한다. rollback 이후 남는 이전 업무값과 BOUND를 구분한다. 같은 키·같은 입력의 두 실행자는 T1을 한 번만 만들고 T2에서 먼저 확정한 한 결과로 수렴한다. 진행 잠금 대기 한계는 409 OPERATION_PENDING이다. 동일 BOUND의 원 실행 세대 불일치 또는 마감은 409 STATE_CONFLICT로 조회만 안내한다. 영구 거절 마감 전에는 판본·삭제·자료 교체의 구체 오류를 먼저 반환한다. 마감 뒤 재시도는 CLOSED다.
3. 명령의 commit 후 전체 상세 대신 ID와 당시 판본만 준다. 기존 윤곽의 ServiceDetail·06 별도 categoryId를 재생하려고 구 본문을 원장에 저장할 필요가 없다. 05를 제외하고 FE는 저장 ID로 02에서 최신 서비스·현재 분류를 읽고 01의 분류 사전·선택지를 갱신한다. 목 store의 성공 후 current 재확인과 같은 소비 순서다. 02가 01보다 먼저 새 분류를 가리키면 사전을 갱신할 때까지 해당 ID를 보존한다. 사전을 읽지 못했다고 미분류로 초기화해 PUT하지 않는다. 성공 직후 타 사용자가 원본을 종료해 02가 404이면 원 의도의 01 result로 이미 저장한 사실과 현재 접근을 따로 확인한다.

<a id="api-service-03"></a>
## API-SERVICE-03 — 서비스 생성

- **연결 요구·관계:** [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002)

- **내 서비스 추가**. `POST /api/workspaces/:workspaceId/services` · 신규 · ServiceCreateRequest body는 [ServiceFields](#service-values) 전부. 원본 ID·revision·출처 키·priceMinor 지정 금지.
- 서버가 W와 선택 분류를 확인하고 명시 저장 한 번에 서비스 한 건을 생성한다. 같은 이름·값의 다른 의도는 허용한다. 잘못된 분류는 404, 필드 오류는 400. 저장 전 취소는 호출·변경 없음, 저장 실패는 입력 보존, 성공 뒤 목록/검색 복귀. 201 ServiceWriteResponse.
- 요청 `POST /api/workspaces/10000000-0000-4000-8000-000000000001/services`

```json
{"name":"Studio","description":"","price":"39.25","currency":"USD","unit":"hour","categoryId":null}
```

`{"id":"30000000-0000-4000-8000-000000000003","revision":0}`

<a id="api-service-04"></a>
## API-SERVICE-04 — 서비스 수정

- **연결 요구·관계:** [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002)

- **편집 창 명시 저장**. `PUT /api/workspaces/:workspaceId/services/:serviceId` · 신규 · ServiceEditRequest body는 [ServiceFields](#service-values) 전부와 expectedRevision:Rev. 02에서 고정한 한 판본의 편집값 전체를 보낸다. 누락은 유지가 아니다. 저장 전 취소는 원본 불변.
- 현재 서비스와 분류를 확인한 뒤 같은 값도 1회만 판본을 올린다. templateId·출처·생성 순서·문서는 변경하지 않는다. 동시 저장/삭제 시 409 또는 404, 최신값과 초안을 분리한다. 200 ServiceWriteResponse 후 02·01을 갱신한다.
- 요청 `PUT /api/workspaces/10000000-0000-4000-8000-000000000001/services/30000000-0000-4000-8000-000000000003`

```json
{"name":"Studio","description":"Round 2","price":"0","currency":"GBP","unit":"day","categoryId":"40000000-0000-4000-8000-000000000004","expectedRevision":0}
```

`{"id":"30000000-0000-4000-8000-000000000003","revision":1}`

<a id="api-service-05"></a>
## API-SERVICE-05 — 서비스 삭제

- **연결 요구·관계:** [REQ-SVC-002](../../FUNCTIONAL_SPEC.md#fn-req-svc-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-002)

- **삭제 확인**. `DELETE /api/workspaces/:workspaceId/services/:serviceId` · 신규 · ServiceDeleteRequest query expectedRevision:Rev 필수. Body: 없음. 확인 창에 연 ID·이름·revision을 고정한다. 취소는 호출 없음.
- 원본의 활성→종료만 판본 조건 아래 저장한다. 열린 뒤 변경됐다면 409 재조회·재확인, 이미 종료된 새 요청은 404. 실패 시 대상과 원본은 유지한다. 정상 204 Body: 없음. 행을 제거하고 필터 유지, 빈 결과와 재조회 실패를 분리한다. 204 소실은 같은 키 01 result로 확인한다. 목록의 부재는 자기 삭제의 증거가 아니다.
- 요청 `DELETE /api/workspaces/10000000-0000-4000-8000-000000000001/services/30000000-0000-4000-8000-000000000003?expectedRevision=1` → `204 No Content`. 요청·응답 모두 JSON 없음.

<a id="api-service-06"></a>
## API-SERVICE-06 — 카탈로그 서비스 독립 복사

- **연결 요구·관계:** [REQ-SVC-003](../../FUNCTIONAL_SPEC.md#fn-req-svc-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-svc-003)

- **카탈로그에서 내 서비스 추가**. `POST /api/workspaces/:workspaceId/service-template-copies` · 신규 · ServiceCopyRequest. 창의 탐색·설명 열람은 정적이고 명시적 추가만 이 명령을 보낸다.

| body 필드 | 타입·출처 | 검증 |
| --- | --- | --- |
| templateId | string, [manifest](../DB-SCHEMA/SERVICE.md#service-ownership)의 원본 키 | 같은 판본의 정확한 한 행. 공간 서비스/분류 ID·업종·번역명으로 대체 불가 |
| catalogVersion | ID, 탐색 창을 열 때 사용한 승인 묶음의 버전 | 필수. templateId만으로 새 가격을 조용히 선택하지 않는다. 검색/언어 변경과 독립 |

1. `view=templates` 탐색 창은 업종 단일 필터와 01 library 방식의 별도 이름·설명 검색을 조합한다. 자료 순서, 원문·가격·통화·단위·분류명/색을 유지한다. 별도 원본 상세 HTTP 없음. 업종을 고른 뒤 결과 없음과 판본 공급 실패를 구분한다. 탭이나 독립 분류 필터를 추가하지 않는다.
2. 서비스 원본 필드·분류 조작은 400. 기존 의도 대조 뒤 신규/재개에만 BE 승인 판본과 ID를 검사한다. 교체 409 CATALOG_CHANGED는 이전 의도의 미접수·미적용을 먼저 확인한 뒤 새 자료 확인·새 의도, 같은 판본의 없는 키는 404, 승인 자료 무결성 실패는 503. 숨겨진 옛 목록의 다른 행을 복사하지 않는다. 06 실행 경로 전환 중에는 이미 확정한 같은 결과의 재생과 01 result를 계속 제공한다. 구 브라우저가 재시작해도 철회된 양식이나 같은 ID의 새 가격을 암묵적으로 적용하지 않는다.
3. 06은 서버가 원명·설명·정수 단가·통화·단위를 복제하고 출처로 분류를 확보한다. [동시 최초 생성과 rollback](../DB-SCHEMA/SERVICE.md#service-transaction)에 따라 둘 중 하나라도 실패하면 둘 다 새로 남지 않는다. 양식당 복사 횟수 제한은 없다. 성공 201 ServiceWriteResponse. 02에서 읽은 최신 사본으로 성공 안내·편집 이동을 연결한다. 닫기는 이미 생성한 사본의 삭제가 아니다.
4. `POST /api/workspaces/10000000-0000-4000-8000-000000000001/service-template-copies` 예시. 이 가상 판본에서 backlog는 Product 업종, product-management 출처, USD 10000 minor/hour이다.

```json
{"templateId":"service-template:backlog","catalogVersion":"a0000000-0000-4000-8000-00000000000a"}
```

`{"id":"70000000-0000-4000-8000-000000000007","revision":0}`

<a id="service-documents"></a>
## 문서 선택에서 독립 항목으로 넘어가는 시점

### 제안 · REQ-PRO-002

1. [DOCUMENT-01](DOCUMENT_API.md#api-document-01)에서 현재 제안의 상태·판본·패키지와 조회 오류를 확인한다. ProposalServicePicker의 useProposals 재조회와 SERVICE-01 후보 재조회는 별개다. 제안 변경·실패·스타일 미확정 중에는 추가를 보류한다. 01 proposal에서 선택 ID·원본 revision과 제안 판본을 고정한다. 선택만 하고 취소하면 아무것도 저장하지 않는다. 명시 추가 시 [DOCUMENT-03](DOCUMENT_API.md#api-document-03)의 copy-service로 전달한다. 02를 다시 직접 부르지 않는다.
2. Proposals가 명령 결과 확인을 우선하고 신규 추가만 같은 T 안에서 현재 N+O·J·고객 일치와 문서 배타 잠금·미보관 Drafted·진행 전달 부재·revision을 확인한 뒤 `Services.ReadForProposal(검증된 주체, W, serviceId, serviceRevision, currency, context)`를 호출한다. 활성 W 원본을 공유 잠금해 가격·통화·단위·이름·설명·출처 ID/판본만 받는다. 삭제·판본 불일치·다른 통화면 추가·재계산 모두 거절한다. 04/05 선행이면 거절, 추가 선행이면 이후 원본과 독립이다.
3. 새 패키지 ID에 title·description·amountMinor·unit과 출처를 복사한다. 문서는 같은 USD, 별도 수량 입력 없음. 패키지·합계·문서 판본과 추가 결과를 공동 확정한다. 다른 의도로 같은 서비스를 다시 추가할 수 있다. 후속 허용 편집은 사본만 바꾼다. Sent·Accepted·보관 후 편집 금지와 전송 시점값을 유지한다. 추가 확정 후 응답을 잃고 서비스가 사라져도 같은 문서 명령의 원 추가 결과는 현재 문서 결과 조회권으로 DOCUMENT-01 result에서 확인한다. DOCUMENT-03으로 재생할 때만 원 입력까지 대조한다. 문서의 새 상태에 원 명령을 적용하거나 지금의 패키지 전체를 당시 결과로 추정하지 않는다. [5-14](DOCUMENT_API.md#api-document-03)는 원 명령의 packageId·확정 판본을 복구하고 현재 상세 재조회 실패를 따로 처리한다.

### 청구 · REQ-INV-003

1. 01 invoice의 후보 클릭 → 02 invoice-copy의 **현재 읽기** → 같은 편집 세대·항목에만 로컬 반영 → 별도 [INVOICE-04](INVOICE_API.md#api-invoice-04) 명시 저장이다. 선택 중 항목·입력·순서·판본·화면이 바뀌면 잘못된 행에 반영하지 않는다. 02는 권한·입금·진행 전달 없는 Drafted·청구 판본, 기존 행이면 그 청구의 일반 항목 ID, 새 행이면 클라이언트가 만든 독립 키를 구분한다. 저장 전 새 행의 실재를 서버가 입증할 수는 없다. 기존 행은 실제 서버 ID, 새 행은 중복 없는 clientItemKey만 허용한다. 하나의 항목에 두 키를 섞거나 시간 행 편집에 이용하지 못하도록 저장 때 전체 집합과 대조한다. 새 일반 행은 newInvoiceItem을 만들 때 UUID v4를 한 번만 부여한다. 저장 때 items[].id(기존) 또는 items[].clientItemKey(신규) 정확히 하나를 쓴다. 02의 itemId는 앞의 id와 같다. 저장된 행 ID를 신규 키로도 제출하거나 같은 키를 두 행에 쓰면 거절한다. 이동은 키와 사본 전체를 같이 옮기고 제거는 해당 선택만 버린다. 저장 응답의 신규 키→영구 ID 대응 또는 전체 최신 상세로 전환한 뒤 임시 키를 폐기한다.
2. 서비스 활성·판본·USD를 확인하고 수량 `"1"`, 단가 두 자리, 이름·설명·단위·출처 ID/판본·통화를 초안으로 인계한다. 최초 선택의 기준 시점은 02에서 해당 서비스와 문서의 잠금 검사를 통과해 응답값을 고정한 때다. 타 통화 선택은 기존 입력을 유지한다. 같은 원본을 서로 다른 일반 행으로 가져올 수 있고 같은 행 재선택은 그 행만 대체한다. 선택 후 서비스 가격 변경·삭제는 이미 읽은 초안을 소급 갱신하지 않는다. 사용자 수정은 원본에 쓰지 않는다.
3. **선택한 출처의 증거**. 남겨야 할 사실은 그 W·M·청구 판본·일반 행에 대해 승인 시점에 같은 W의 특정 활성 USD 서비스 판본을 반환했다는 것이다. 클릭 자체나 마감 가격, 이후 수정되지 않았다는 사실은 증명하지 않는다. 목의 문자열 접두사나 저장 시 ID 조회로는 이미 바뀐 통화·판본의 당시 적합성을 알 수 없다. 출처를 없애면 기존 item.service 보존을 잃고, 선택마다 영속 행을 추가하면 미저장 취소와 정리까지 관리해야 한다. 일회 소비가 필요 없는 이 경계에서는 **상태를 저장하지 않는 receipt**를 유지한다.
   - Services는 02의 잠긴 값으로 `v1.<양수 키 버전>.<소문자 64 hex>`를 발급한다. 목적 전용 서버 키로 공백 없는 UTF-8 JSON 배열 `["invoice-service-v1",keyVersion,W,M,invoiceId,invoiceRevision,itemKind,itemKey,serviceId,serviceRevision,"USD"]`의 HMAC-SHA256을 계산한다. 모두 문자열, UUID 소문자, 버전·판본은 선행 0 없는 십진, itemKind는 saved/new다. 저장될 이름·설명·수량·가격·단위는 독립 편집 대상이라 결합하지 않는다. 표시 순서도 제외한다. 파일을 소유·소모하는 자격, 시간별 편입 근거, 입금 영수증, 본인 인증과 호환되지 않는다.
   - 승인된 키 버전별 발급 구간·검증 종료 UTC instant를 고정하고 키 ID를 재사용하지 않는다. 문서 판본이 바뀌거나 검증 종료 이상이면 새 저장에 효력이 없다. 발급 시점부터 지원할 편집·재시도 기간을 보장할 수 있는 키만 발급에 쓰고 교체 때는 구 검증키를 그 기한까지 유지한다. 기간·폐기·복구는 Q-005·026의 확정 조건이다. 문서 접근과 원 M은 매번 재검사한다. 로그인 세대에 대한 인증 증명이 아니므로 같은 M의 새 로그인 자체로 서명이 무효화되지는 않는다. FE는 로그아웃·계정 교체·편집 이탈·새로고침 때 폐기하며 과거 실행을 재개하지 않는다. 회수 후 재가입하면 M이 달라진다.
   - 증표는 02 성공 body와 청구 변경 body 사이에서 해당 행의 휘발성 초안에만 둔다. 조회 캐시·영속 저장·URL·로그·보안 이력·문서 snapshot·명령 지문·재생 응답에 넣지 않는다. 청구 입력 비교에는 행 종류·키·순서·출처·수정값을 포함한다. 02의 응답 유실은 미선택으로 처리한다. 같은 후보가 여전히 유효하면 다시 읽을 수 있다.
4. Invoices는 먼저 현재 문서 결과 조회권·의도·입력 일치로 이미 확정된 결과를 판정한다. 응답 소실 뒤 청구 판본·원본·검증키가 달라져도 확정된 같은 결과에 증표 재제출·재검증을 요구하지 않는다. 확정 전 재시도에는 새 저장의 모든 검사를 다시 적용한다.
   - 문서 배타 잠금 아래 기존 일반 행과 서비스 출처 `(id,revision,currency)`가 같으면 문서 저장값으로 확인하고 증표를 전송하지 않는다. 같은 판본을 그 행에 재선택해도 값만 재편집한다. 출처 없는 수기는 null이다. 저장 출처의 임의 제거는 허용하지 않는다. 전체 행 제거와 다른 서비스로의 교체를 구분한다. 시간 행은 service=null이며 일반 행으로 가장할 수 없다.
   - 신규·변경 출처 각각에만 `Services.VerifyInvoiceSelection`을 호출한다. W·M·잠긴 문서 ID/판본·행 종류/키·입력 출처로 지정된 버전의 키를 사용해 서명을 재계산하고 상수 시간 비교 함수로 대조한다. 새 행은 키의 유일성·신규 여부를 검증한다. 다른 행/청구/공간으로 옮긴 증표, 판본·통화 변경, 누락·위조는 해당 저장 전체를 거절한다. 같은 서비스를 여러 행에서 쓸 때도 행마다 증표가 다르다. 원 서비스의 현재 가격·존재·활성을 다시 요구하지 않는다.
   - 전체 항목·현재 권한·상태·금액·첨부·시간·명령의 마지막 확정까지 한 T에서 검사하고 검증 종료도 마지막 실제 시각으로 확인한다. 증표 누락·형식·출처 불일치는 입력 거절, 기한 경과·판본 변경은 충돌, 유효 기간 내 서버 검증키 유실·검증 불능은 장애로 구분한다. 증표 발급 시에도 사용 가능한 키가 없으면 02는 503 READ_FAILED로 행 전체를 반환하지 않는다. 문서가 미확정이면 권한 있는 초안을 유지하고 다시 선택한다. 이미 원본이 종료됐으면 과거 선택을 재발급하거나 자동 수기 전환하지 않는다. 그 행을 제거하거나 다른 유효 후보를 선택하거나 취소할 수 있다. 원본·기존 저장 행은 보존한다. 권한 소실 때는 입력을 노출하지 않는다.
5. 확정은 청구 소유 T에서 문서와 항목·합계·판본을 함께 저장할 때다. 취소·실패 시 서비스 불변. 발송·예약·입금 후 내용 덮어쓰기를 막고 기존 총액·할인·세금·전달본과 수납 snapshot을 보존한다. 문서의 출처는 시점값이며 현재 Service를 필수 FK로 걸거나 CASCADE하지 않는다. 5-14는 제안 추가 시점의 공동 확정과 원 결과 우선을 확인했다. [5-17 전체 저장](INVOICE_API.md#api-invoice-04)에 귀속·선택 검증·재생을 반영했다. [5-19 전달](../DB-SCHEMA/INVOICE.md#invoice-fulfilment)은 이미 저장된 항목을 읽으며 현 서비스나 만료된 선택 증표를 재요구하지 않는다. 04는 남은 기존 행과 명시 제거 ID를 합쳐 원본 전체와 대조한다. 제거한 키를 새 행으로 바꿔 기존 출처를 재사용하지 않는다.

**호출 방향**. 01/02 조정 → Proposals/Invoices의 독립 읽기 전용 OnDocumentAccess port(W,M,문서 종류·ID,판본,필요한 기존 행,context → 허용 여부·현재 판본·통화·관계). 부모의 W·고객·P 선조회로 잠금 대상을 정하고 DB 5절 순서대로 다시 확인한다. 문서 변경 조정 → Services의 별도 읽기·검증 provider. 두 읽기 provider는 자기 저장소와 하위 공개 정책만 의존하고 상대 조정 모듈을 import하지 않는다. 조립 지점에서 양쪽의 읽기 모듈을 분리 등록한다. 트랜잭션을 열어 둔 채 HTTP로 자신을 호출하거나 다른 모듈의 Prisma repository를 공유하지 않는다. 02는 현재값과 선택 근거를 함께 읽는 전용 분기다. 01에 모든 후보×항목의 증표를 실어 미리 승인하거나 문서 저장 중 다시 HTTP를 호출하지 않는다. 02 재선택이 겹치면 같은 행이라도 편집 세대·선택 순번·문서 판본을 모두 확인한다. 02 처리 중 확정은 보류하고 다른 입력·닫기·이동은 이전 응답을 무효화한다.

### 금액 대조 · Q-002

- 서비스의 `39.25`는 3925 minor다. `0`은 0, 빈칸은 오류다. 5-12의 미입력 시간 요율 null과 구분한다. 시간 요율 상한 999999999 minor와 수동 35999999초의 기록별 half-up 금액은 9999999712222 minor여서 저장 가능해도 청구 한도를 넘는다. 서비스 hour를 해당 시간 산식이나 시간 편입 원본으로 취급하지 않는다.
- 제안은 제목 trim 전 길이 200 이내·비공백, 설명 10000과 같은 가격 문법으로 사본만 수정한다. 제안의 proposalAmount는 현재 패키지 minor를 Number로 더해 100으로 나눈다. 최대 단가 90071건은 9007099999909929로 안전 정수, 90072건은 9007199999909928로 안전 범위 밖이다. **안전 정수도 표시까지 안전하지 않다**. 70371건은 7037099999929629이고 정확히 70370999999296.29지만 Number로 100을 나눠 toFixed(2)로 표시하면 70370999999296.30이다. 예시 건수는 제한이 아니다. 합산 전부터 numeric/BigInt를 쓰고 큰 합계는 십진 정수 문자열로 받아 정수부·2자리 나머지로 표시한다. [5-14](DOCUMENT_API.md#api-document-03)는 totalMinor와 selectedMinor를 문자열로 구분하고 두 자리 나머지를 현지화한다. 청구 상한을 이식하지 않는다.
- 청구는 이름 200·설명 **5000** 길이를 trim 전에 검사한 뒤 trim한다. 원문 5001~10000도 선택 시 손실 없이 인계하고 초안에 오류를 표시해 사용자가 줄인 뒤에만 저장한다. 자동 자르기 금지. InvoiceItemEditor의 제어 textarea는 maxLength=5000이다. 목의 프로그램 대입과 실제 키 입력 제한은 다르다. 긴 원문도 삭제·선택 교체로 줄일 수 있게 live에서는 초과 중 길이를 줄이는 편집을 허용하고 길이 안내·저장 차단을 별도 검증한다. 붙여넣기·IME·취소·5000/5001 경계를 실기 확인한다. 수량·단가 각각 정수부 1~9자리, 소수 최대 4·2자리, 0 허용. 청구의 decimal 원문은 외곽 공백도 거절한다. 일반 행은 `floor((q4×priceMinor+5000)/10000)`, q4는 수량×10000 정수다. 1.5×39.25는 5888 minor, 0.5×0.01 두 줄은 각각 1로 합계 2다. 1로 합쳐 반올림하지 않는다. 최대 중간 곱 999999999989900000000001은 bigint 범위를 넘는다. PostgreSQL numeric 정수 연산(곱 전에 cast), Prisma Decimal 또는 정수 변환 후 BigInt로 계산한다.
- 할인·세금은 각각 0~100%, 소수 최대 두 자리다. 할인은 소계에, 세금은 할인 후 금액에 각각 1/100% 정수를 곱하고 10000으로 나눈 half-up이다. DB도 중간 곱을 numeric으로 올린 뒤 절반을 더해 div 정수 몫을 쓴다. 최대 100행, 각 행·소계·할인·세금·최종 각각 99999999999 minor 이하. 소계 5000에서 10% 할인 500 후 4500의 10% 세금 450을 더하면 4950이다. 최대 단가×1은 허용해도 ×2 또는 ×1에 할인 없이 1% 세금을 더하면 저장 불가다. 시간 행은 원시 금액 기준이다. 회사·개인 기본 통화 변경이나 문서의 후속 합계가 원본을 환전·갱신하지 않는다. 소계가 상한인 경우 1% 세금은 1000000000, 총액 100999999999로 초과한다. 최대 두 행은 소계에서 거절하므로 100% 할인으로 구제할 수 없다. 한도 내 소계에 100% 할인하면 과표·세금·총액은 모두 0이다.

<a id="service-recovery"></a>
## 실패·복귀·전환

### 오류와 재시도

[C05](COMMON.md)의 statusCode:int, error:string, message?:안전한 문구, field?:허용 필드명, retryable?:boolean. 예 `{"statusCode":400,"error":"VALIDATION_FAILED","field":"price","retryable":false}`. FE는 error 코드와 필드로 번역한다. 기존 DomainError·Nest 응답·빈 오류를 한 형태로 가정하지 않는다.

| 해당 범위 · HTTP와 error | 원인과 행동 | 관측 |
| --- | --- | --- |
| 전체 400 VALIDATION_FAILED / INVALID_RELATION | 전송·분기·형식·길이·배열·가격 오류, 권한 있는 부모 안의 잘못된 조합. 첫 필드 초점, 허용 초안 보존 | debug/warn |
| 전체 401 AUTH_REQUIRED / SESSION_EXPIRED | Auth 정상 갱신 또는 안전한 로그인 후 NAV 재확인. 새 로그인에서 이전 쓰기 자동 재개 금지 | warn |
| 전체 403 FORBIDDEN, 404 NOT_FOUND | 403은 알려진 Owner/영역·Origin 거절, 404는 타 W·없는 대상·삭제·미제공 ID 은닉. 권한 캐시 제거 또는 허용 목록 재조회. 타인 자료 반환 금지 | warn, 부재 info |
| 전체 409 REVISION_CONFLICT / STATE_CONFLICT | 기대 M·문서·서비스 판본 불일치는 REVISION_CONFLICT, 상태·통화·판본 상한·확정 후 사라진 원본·종결은 STATE_CONFLICT. 최신 읽기와 입력 분리. 소속 충돌은 NAV부터 | info |
| 06 409 CATALOG_CHANGED | 활성본과 다름. 새 판본을 읽어 사용자가 다시 확인 | info |
| 03~06 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING | 같은 키로 다른 입력 또는 처리 경합, 원 키로 결과 확인 후 결정 | warn/info |
| 01 result·03~06 410 RESULT_EXPIRED | 결과 기한 경과, 현재 목록·증거 대사 전 재생/자동 신규 생성 금지 | info |
| 03/04/06 413 PAYLOAD_TOO_LARGE / 415 UNSUPPORTED_MEDIA_TYPE | 크기·JSON 형식 확인. 다국어 최대 정상 입력을 수용하도록 전송 상한을 구현 전에 검증 | warn |
| 전체 429 RATE_LIMITED, 503 READ_FAILED, 500 INTERNAL_ERROR | 제한 대기·읽기 재시도·의존 실패/자료 불일치·내부 장애. 외부 공급자 오류 분기 없음 | warn / error / error |
| 03~06 503 WRITE_FAILED / RESULT_UNKNOWN | rollback이 입증된 실패와 commit 불명을 나눠 안내. 후자는 아래 절차부터 | error |

- 저장 전 submit·Enter·버튼을 하나의 동기 잠금으로 묶고 W·M·대상·최초 판본·wire와 키를 고정한다. 불명인 제출을 대체할 때는 T1 미접수 확증 또는 closed 확인이 먼저다. 기한 경과·키 유실은 아래 대사 절차를 따른다. 최초 요청이 불명이라면 다른 시도의 400·401·404도 미접수 증거가 아니다. bound 중 새 입력은 별도 초안으로 격리한다. 동일 입력의 명시적 새 생성·복사를 값 지문으로 병합하지 않는다. 다른 키에 대한 중복 방지는 보장하지 않는다.
- 네트워크 단절·파싱 실패·Abort·이탈은 서버 rollback이 아니다. 전송한 명령은 화면 수명과 분리한 현재 주체의 메모리에서 추적한다. 명시 취소 후 원문을 폐기한 경우 조회만 하며 제출을 되살리지 않는다. 같은 문서에서 세션 만료 뒤 확인하려면 원 계정·W·M에 한정된 격리 메모리에 키와 세대만 잠시 남긴다. 명시 로그아웃·계정/공간 교체·소속 회수·결과 확인 종료·로컬 기한 만료에는 폐기한다. 먼저 01 result. applied면 당시 결과를 반영한 뒤 읽기만 한다. limited면 생성 완료와 현재 부재를 구분하고, closed면 미적용을 안내한다. bound는 canResume과 원문이 있을 때만 같은 키·입력으로 명시 재시도한다. unobserved는 늦은 최초 제출일 수 있다. **같은 원 실행 문맥과 원문**이 있을 때만 원 요청 그대로 재전송하며 다른 기기·세대나 새 키로 대체하지 않는다. T1 전에 접수 기록이 없으면 서버가 이전 실행을 추정할 수 없다.
- 같은 로그인에서 토큰 회전만 거친 경우 원 실행 지문으로 비교한다. 재로그인 뒤 유효한 동일 M·Actor는 결과만 확인할 수 있다. 다른 계정·소속으로 키를 넘기지 않는다. 키만 있으면 조회, 원 입력만 있으면 동일 명령임을 증명할 수 없다. 재방문·새로고침·기기 변경 등으로 키까지 잃으면 현재 자료와 보호된 증거를 대사한다. 동명·같은 가격·목록 부재만으로 자동 성공/재실행 금지. 새 의도는 불확실성 안내·사용자 확인 후에만 시작한다.
- 03/04/06 성공 후 02 또는 01이 실패하면 `저장됨·새로고침 필요`로 읽기만 재시도한다. 05는 01만 갱신한다. 새 창에서 뒤늦은 결과가 성공 안내·포커스·다른 초안을 바꾸지 않게 한다.

### 현행 화면과 live adapter

1. AppProviders·AppShell의 ServiceContext와 방문 수명, service-workspace → useServices·useServiceNavigation → useServiceDraft/ServiceDelete/useServiceTemplates → useServiceMutation → createServiceStore 순을 따른다. 페이지가 준비 상태·라우팅, 컴포넌트가 입력·표시, hook이 초안·조합·재시도, adapter가 HTTP·오류·scope 및 DTO 변환을 맡는다. 목의 동기 current를 그대로 흉내 내지 않는다. 현재 InvoiceDocumentEditor의 비활성 fieldset에서도 자식 hook은 mount될 수 있다. live는 enabled를 현재 문서·판본과 실제 편집 가능 여부에 묶어 읽기 전용 화면에서 가격 후보를 요청하지 않는다. 제안 picker의 일반 useServices도 문서별 view로 바꾼다. 02를 await하고 청구 selection도 비동기로 전환한다. 서비스 전체 타입을 제안·청구에 채워 넣지 말고 목적별 화면 모델을 사용한다. 모드는 조립 시 고정한다. fixture 직접 접근·live 실패 시 목 저장·이중 쓰기·Admin 캐시 공유를 금지한다.
2. 최초 로딩, 기존 값 재조회, 실제 빈 원본, 검색 결과 없음, 권한 제한, 읽기 실패를 구분한다. 동일 범위의 앞선 표시가 있어도 placeholder·fetch 중 저장/선택 금지. W·M·판본·세션 세대·모드·방문·view·문서/항목·조회 세대를 키에 반영하고 권한 변경 시 관련 원본·사전·문서 선택·receipt·비밀 초안을 폐기한다. 저장 뒤 해당 공간의 목록·상세·열린 선택지를 무효화하되 이미 독립 편집 중인 문서나 무관한 공간 캐시를 덮지 않는다.
3. 서비스 경로의 tab, category, sort, order, q, view=new/templates, edit, delete를 HTTP query와 구분한다. view/edit/delete 중 최대 하나다. 잘못된 값·빈 대상·사라진 ID는 준비 후 복구 안내를 표시하고 사용자가 복구를 선택할 때 서비스 키만 지우고 외부 query·hash·state를 보존한다. 뒤로/앞으로·로그인 복귀·직접 진입마다 현재 접근과 대상 ID 재검사. 필터 유지로 새 행이 가려져도 저장 안내에서 실제 ID로 다시 연다. 목의 target은 목록에서 찾지만 live에서는 02 detail의 동일 ID와 판본을 편집/확인 창을 열 때 고정한다. 늦은 목록이 02의 최신값을 덮거나 이전 목록에 없던 저장 ID를 잘못된 링크로 판정하지 않도록 갱신 완료까지 로딩·오류 상태를 유지한다. 삭제 중 닫아도 전송한 키의 확인 책임은 유지하며, 현재 방문에서 204를 확인하면 원 대상 창을 닫고 이전 필터로 목록을 읽는다.
4. 현행 서비스 목록의 q는 조합이 끝난 최신 입력만 URL replace로 반영한다. service-lifetime·connected-journey의 직접 진입·닫기 후 q/외부 query/hash 보존 조건을 유지한다. 문서·양식 안의 검색은 로컬이다. q를 API·진단·분석·영속 캐시에 복제하지 않는다. 웹 최초 진입과 오류 보고 경로에서 query를 제거해 기록하고 Referrer-Policy: no-referrer를 적용한다. 사용자 주소·방문 기록·공유 링크의 원문은 이 조치로 없어지지 않는다. Q-026에서 노출 허용과 보호 조건을 전환 전 검증하고, URL 대체가 필요하면 기존 링크·복귀 수용 기준과 함께 변경해야 한다.
5. 검색 조합 종료 ticket, keyCode 229·IME 중 Enter 차단, 저장/닫기·Escape·필터 취소의 초점 소유를 구분한다. 복사 중 업종·검색 변경으로 행이 숨겨져도 같은 templateId의 실행·실패·재시도만 추적한다. 성공 후 편집 또는 닫기, 보이는 원 행/추가 제어→검색/제목 순의 안전한 초점, 실패한 재조회는 상태 영역, 입력 오류는 해당 label·aria 설명과 연결한다. 키보드·터치·좁은 폭·확대·동작 줄이기·한/일/영 전환에서 원문·금액·선택·미제출 입력을 유지한다. useServiceTemplates.dismiss는 목 saved.templateId에 의존한다. 02에는 이 값이 없으므로 live는 원 제출의 templateId·catalogVersion과 반환 serviceId를 같은 시도에 보관한다. 성공 안내의 편집은 사본 ID, 닫기 초점은 동일 판본의 원 템플릿 키로 찾는다. 다른 판본·행 숨김에는 검색으로 복귀한다.
6. AbortSignal을 실제 조회와 목 지연까지 전달한다. 이탈·언마운트·뒤로가기·새 계정·새 공간·권한 변경 시 구독과 예약 작업을 해제하고 **성공·실패·finally 모두** 현재 문맥·방문·제출 객체 동일성을 확인한다. 늦은 응답은 새 요청의 잠금·초점·성공 알림에 영향을 주지 않는다.

### 관측·구현 인계 및 이후 실행할 사례

공통 C09/10 적용. application의 logger port로 시도별 지연·commit 여부를 구분한다. event key는 `onehand.service.<동작>.<결과>`, 동작은 아래 표의 list/detail/create/edit/delete/copy, 결과는 succeeded / failed / 재생일 때만 replayed. list의 result는 조회 성공·실패로 기록한다. 성공 조회 debug, 변경·재생 info, 실패는 위 표대로다. eventKey·requestId·소유 모듈·허용 내부 ID·지연·결과 코드·재시도 가능 여부와 필요한 commitState만 남긴다. T1 결합과 T2 적용을 구분하고 결과 불명은 실패 확정으로 기록하지 않는다. 이름·설명·검색어·가격·문서/자료 본문·키/지문·receipt·토큰·개인정보·원 URL·예외 원문·stack을 요청/오류/분석/일반 로그에 남기지 않는다. 응답도 명시 DTO만 직렬화한다.

| API · 동작 | 후속 HTTP·DB·브라우저 확인 시나리오 |
| --- | --- |
| 01 list | 빈 사전과 미사용 분류, 동명·필터·언어, 비Owner와 초대, 선택 문서 변경, 전량 실패, 다른 키 결과 병합 차단 |
| 02 detail | 잘못된 직접 URL, 열기 중 삭제·권한 회수, 청구 다른 항목/공간·판본·통화·receipt 전용, 취소 복귀 |
| 03 create | 0·최대·지수·UTF-16 경계, 임의 출처 거절, 첫 저장 유실 후 결과 확인과 같은 값 새 등록 |
| 04 edit | 동일 값 +1, 재전송 무증가, 다중 탭·분류 해제·출처 유지, 제안 추가/청구 초안과 가격 변경 순서 |
| 05 delete | 확인 전 취소·편집 선행·삭제 선행, 204 유실, 기존 사본·분류 유지, 삭제 후 옛 생성 재생 제한 |
| 06 copy | 최초 출처 동시 등록·다른 출처 동명·기존 분류 재사용, 중간 실패·배포 전환·잘못된 원본, 정상 반복과 재생·재독 실패 |

BE는 presentation DTO/pipe → application 권한·transaction → domain 불변식과 공개 port → infrastructure adapter로 분리한다. domain/application에 Prisma·Supabase·HTTP 구현 타입을 노출하지 않는다. 후속 구현 시 BE `// 역할 : ...`, `// API : ...`, `// 기능 : ...`, `// 1. ...`·`// 2. ...`로 책임·처리 의도를 설명한다. FE는 컴포넌트·hook·handler·adapter와 이름 있는 함수 바로 위에 `// 기능 : ...`, 복합 흐름 번호·`// 이유 : ...`·`// 의미 : ...`를 적용한다. 부작용 callback 분리, console.log 금지. 주석 수나 함수명 번역으로 대체하지 않는다.

**근거** · [서비스 store](../../../../FE/user-web/src/features/services/data/create-service-store.ts) · [검증과 표시](../../../../FE/user-web/src/features/services/model/service-values.ts) · [화면](../../../../FE/user-web/src/features/services/components/service-workspace.tsx) · [복사](../../../../FE/user-web/src/features/services/hooks/use-service-templates.ts) · [제안 선택](../../../../FE/user-web/src/features/proposals/components/proposal-service-picker.tsx) · [제안 저장](../../../../FE/user-web/src/features/proposals/data/create-proposal-store.ts) · [청구 선택](../../../../FE/user-web/src/features/invoices/components/invoice-item-editor.tsx) · [청구 저장](../../../../FE/user-web/src/features/invoices/data/create-invoice-store.ts) · [계산](../../../../FE/user-web/src/features/invoices/model/invoice-content.ts)

### 2차 보완 · 사례와 재시도 경계

library의 Studio는 분류가 있는 독립 사례다. 03→02 detail→04 예에서는 최초 분류 없음·USD 3925센트·hour·판 0에서 GBP 0·day·판 1로 바뀐다. 01 invoice와 02 invoice-copy의 USD 선택은 변경 전의 예다. 변경 후 GBP를 같은 USD 후보로 내지 않는다. 이미 유효하게 선택한 사본과 새로운 선택을 구별한다. 06의 다른 ID 사본은 판 0부터 시작하며 분류 사전은 기존 출처를 재사용할 수 있다. 201 소실 때 01 result만으로 최초 ID를 확인하되 종료 뒤 limited·기한 후 410을 미생성으로 해석하지 않는다. [공통 복구](COMMON.md#work-recovery)를 따른다.
