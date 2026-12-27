# DOCUMENT API · 제안서와 계약

2026-12-27 KST · **계약 상태 draft** · 01~06 [5-14 별도 검토·보완 완료](#proposal-wire). [07~09는 5-15 별도 검토·보완 완료](#automation-wire). 10~13은 2026-12-17의 4단계 윤곽 별도 검토·보완 이력을 유지한다.

Proposals와 Contracts application이 각각 자기 문서를 맡는다. Clients/Projects/Company/Services/Scheduling 등은 공개 port로 협력한다. 관련 데이터는 [D08](../../DATA_RELATIONSHIPS.md#objects)다.

기존 BE 대조: 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-DOCUMENT-01](#api-document-01) | 제안 목록·상세 | `GET /api/workspaces/:workspaceId/proposals` | 신규 |
| [API-DOCUMENT-02](#api-document-02) | 제안서 생성 | `POST /api/workspaces/:workspaceId/proposals` | 신규 |
| [API-DOCUMENT-03](#api-document-03) | 제안 패키지 항목 명령 | `POST /api/workspaces/:workspaceId/proposals/:proposalId/item-commands` | 신규 |
| [API-DOCUMENT-04](#api-document-04) | 제안 스타일·표지 저장 | `PUT /api/workspaces/:workspaceId/proposals/:proposalId/style` | 신규 |
| [API-DOCUMENT-05](#api-document-05) | 제안 전달 의도 접수 | `POST /api/workspaces/:workspaceId/proposals/:proposalId/deliveries` | 신규 |
| [API-DOCUMENT-06](#api-document-06) | 제안 만료·내부 수락·보관 | `POST /api/workspaces/:workspaceId/proposals/:proposalId/actions` | 신규 |
| [API-DOCUMENT-07](#api-document-07) | 제안 리마인더·규칙 조회 | `GET /api/workspaces/:workspaceId/proposals/:proposalId/automation` | 신규 |
| [API-DOCUMENT-08](#api-document-08) | 제안 리마인더 저장 | `PUT /api/workspaces/:workspaceId/proposals/:proposalId/reminder` | 신규 |
| [API-DOCUMENT-09](#api-document-09) | 제안 후속 규칙 독립 저장 | `POST /api/workspaces/:workspaceId/proposals/:proposalId/automation-rules` | 신규 |
| [API-DOCUMENT-10](#api-document-10) | 계약 목록·상세 | `GET /api/workspaces/:workspaceId/contracts` | 신규 |
| [API-DOCUMENT-11](#api-document-11) | 계약 기본·지급 조건 확정 | `POST /api/workspaces/:workspaceId/contracts` | 신규 |
| [API-DOCUMENT-12](#api-document-12) | 계약 유형 전환 | `POST /api/workspaces/:workspaceId/contracts/:contractId/conversion` | 신규 |
| [API-DOCUMENT-13](#api-document-13) | 작성자 본인 서명 기록 | `POST /api/workspaces/:workspaceId/contracts/:contractId/author-signature` | 신규 |

<a id="proposal-wire"></a>
## 5-14 공통 전송 · DOCUMENT-01~06

2026-12-27 KST · **draft · 5-14 별도 검토·보완 완료**. [D08 원본·제약·결과·외부 처리](../DB-SCHEMA/PROPOSAL.md) · [작성 근거](../../EXECUTION_PLAN.md#stage5-14-draft-20261226) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-14-review-20261227). 여섯 경로는 모두 신규로 Proposals application이 조정한다. 기존 BE에 전용 경로가 없다. 01의 조회 분기로 생성 전 관찰·전달 상태·원 명령 결과를 읽을 수 있어 별도 실행/복구 HTTP를 늘리지 않는다. 아래 규칙·[오류와 관측](#proposal-errors)·[검증표](#proposal-fe)는 01~06 각 분기에 적용한다. 07~09에는 [설정 전용 기준](#automation-wire)을 적용한다. C06 분류는 01 R(업무 변경 없음, 일관성·최신 인가용 짧은 T만 사용), 02·03·04·06 T, 05 E(외부 조건 H)다. 정적 양식 탐색·기기 검색·미리보기는 transaction 없음. 일반 문서 저장에는 외부 호출·outbox가 필요 없고 05는 전달 행이 그 역할을 한다.

| 위치 / 타입 | 필수 조건·값 |
| --- | --- |
| path workspaceId, proposalId | 전부 공간 W, 03~06에만 문서 ID. ID는 UUID 문자열, 예 W `10000000-0000-4000-8000-000000000001`. 양식 키는 별도 문자열 |
| header Authorization | Bearer App access. 현재 User·정상 기기·세션·loginVersion. 제한 자격·초대 proof·refresh·Admin 토큰 불가 |
| X-Workspace-Membership, X-Membership-Revision | 전부 현재 [NAV-01](NAV_API.md#api-nav-01)의 M ID와 판본 R의 십진 문자열. 예 `20000000-0000-4000-8000-000000000002`, `3`. W.accessRevision은 서버 비교값 |
| Idempotency-Key / X-Proposal-Intent / X-Proposal-Result | 순서대로 02~06 명령, 01 create-context, 01 result에 각각 하나만 필수, 그 외 금지. 원 제출 UUID v4 한 개(예 `90000000-0000-4000-8000-000000000009`). 02의 키는 관찰 전에 생성한다. 자격·추적값으로 쓰거나 URL·로그에 넣지 않는다 |
| Origin, X-Request-Id?, Content-Type | 허용 User Origin. 출처를 신뢰할 수 있는 동일 출처 GET만 Origin 생략 가능. 추적 UUID 미제공/부적합 시 서버 재발급. JSON 요청에 application/json 필수 |
| query, body, cookie | GET은 지정 query와 **Body: 없음**. POST·PUT은 query 없음, 지정 JSON 객체 한 개. credentials omit, cookie·X-Auth-Context 사용 및 Set-Cookie 발급/교체/삭제 없음 |

- HTTPS, Origin 누락 예외 외 null·다중·미허용 출처 거절. 쿠키 묵시 인증 금지. CSRF 출처 검사와 CORS를 분리한다. OPTIONS는 인증 없이 허용 origin·GET/POST/PUT·Authorization/Content-Type 및 위 사용자 지정 헤더만 허용한다. 성공/오류 모두 `Vary: Origin`, `Cache-Control: no-store`, `X-Request-Id`, 교차 출처 `Access-Control-Expose-Headers: X-Request-Id`. 응답은 application/json. 추적값을 읽지 못해도 쓰기를 반복하지 않는다. refresh는 Auth 전용이다.
- 지정 외 필드·혼합 분기·추가 query·중복 키/단일 헤더·잘못된 타입·빈 ID·NUL·고립 surrogate를 거절한다. ?만 생략 가능, null은 명시한 곳만 허용한다. 0·false를 누락으로 바꾸지 않는다. R은 JSON 정수 0..2147483647, T는 UTC ISO 밀리초, D는 1900-01-01~9998-12-31 YYYY-MM-DD 실재 달력일. 길이는 JS UTF-16 단위, trim은 ECMAScript. 결합문자 정규화·개행 변환·잘라내기 없음. ID 비교는 UUID 값이다.
- 전송 한도·원 표현 보존 및 중복 차단 → AuthGuard/CurrentUserResolver → path·외피와 현재 영역 인가 → 원 의도 규격 선택 → 해당 판본 DTO와 application 명령 검증 → [저장 순서](../DB-SCHEMA/PROPOSAL.md#proposal-tx) → 허용 필드만 반환한다. 전역 ValidationPipe·ParseUUIDPipe·EmptyRequestPipe가 원 표현을 지우기 전에 중복·빈 body·null을 구별한다. controller가 application의 판본 선택 결과로 검증해 넘기며 그동안 T를 열어 두지 않는다. 잠금 후 규격이 달라지면 닫고 다시 검증한다. 구 입력을 최신 DTO로 먼저 강제하지 않는다.
- **N**은 현재 계정의 같은 W·JOINED·허용된 비초대 소속이다. 알려진 비Owner N도 현재 표시 자료를 읽는다. **O**는 그 공간 Owner, **J**는 현재 프로젝트 접근이다. 목록·상세·바이트는 N과 해당 J 및 실제 P.clientId=C 일치가 필요하다. 변경·의도 확인은 N+O와 원 M의 유일한 사람 Actor, 해당 J를 함께 요구한다. PENDING·만료·회수·정지·이전 소속·미대응 구 역할은 차단한다. Partner의 전체 P, Collaborator의 선택 P, DIRECT·SELECTED, Team 관리자·플랫폼 ADMIN은 N/O를 대신하지 않는다. 모든 하위 ID와 부모 경로를 검증하고 하나라도 타 공간이면 전체 거절한다. 프로젝트 화면의 제한 개요에는 제안 카드·금액·수신자·메일 이력을 제공하지 않는다. 01 create-context는 02와 같은 사람 A까지 확인한다. 문서상 두 주소는 현재 당사자 표시에 필요한 범위에서만 반환한다. 비Owner를 포함한 역할별 실주소 제공 근거가 부족하면 해당 역할의 상세/전달을 403 FORBIDDEN으로 차단한다(Q-003·004).

<a id="proposal-result"></a>
### 명령 응답과 재개

| 성공 DTO | status·필수 필드·소비 |
| --- | --- |
| ProposalCreated | 02 201, id:ID, revision:R=0. 최초 상세로 이동 |
| ProposalItemSaved | 03 200, id:ID, revision:R, packageId:ID. 편집/추가 위치 식별 |
| ProposalChanged | 04·06 200, id:ID, revision:R. 해당 판본 이상을 다시 조회 |
| ProposalDeliveryQueued | 05 202, id:ID, revision:R, deliveryId:ID, status:pending 고정. 최초 접수 사실, 실제 발송 결과는 01 delivery |

모두 서버의 제안 id와 **당시** 판본이다. 원장 저장과 응답을 일치시키기 위해 기존 윤곽의 전체 ProposalDetail 변경 응답·임의 resultUrl을 최소 결과와 01 재조회로 구체화한다. 새 확정·검증된 같은 키 재생은 같은 status/body, 현재 자격과 조회 가능한 원 대상을 먼저 검사한다. 현재 상세가 이미 바뀌어도 과거 결과에 새 합계나 새 상태를 채우지 않는다.

- 01 result는 원 키로만 조회한다. ProposalResult = view:result, state:unobserved/bound/applied/closed, operation:create/update-item/copy-service/style/send/expiration/accept/archive 또는 null(미관측뿐), canResume:boolean, result:위 operation별 성공 DTO 또는 null(applied만 값). W·원 M·A와 N+O, 존재 시 원 프로젝트 J와 문서 귀속을 확인한다. 다른 소속의 키는 미관측, 본인 자격/대상 권한 상실은 403/은닉 404. 결과를 추측할 수 있는 타인 정보는 주지 않는다. APPLIED는 실제 문서 판본 ≥ 당시 값, 해당 패키지·전달 귀속까지 확인한다. 확정 근거 누락은 503으로 막고 재생성하지 않는다. 보관은 조회 가능하므로 별도 limited 불필요. 08·09의 키가 같은 원장에서 발견되면 01 result로 내용을 반환하지 않는다. 권한·기한 확인 후 409 IDEMPOTENCY_MISMATCH다.
- 02~06은 [결합 규격](../DB-SCHEMA/PROPOSAL.md#proposal-command)의 T1→T2를 쓴다. 같은 W·M의 같은 키로 다른 operation·경로·판본·입력은 409다. 결과 확인 기한 전 APPLIED이면 변경 가능 상태·양식 철회·서비스 삭제·임시 파일 소모·관찰값 변경에 앞서 원 결과를 반환한다. 05의 APPLIED는 공급자 재호출 사유가 아니다. 새 키의 같은 내용은 별도 의도이며 기대 판본·권한·진행 중 전달을 다시 검사한다.
- **canResume**은 BOUND, executeBefore 미만, 동일 세션·loginVersion·M 판본·실행 지문, 현재 권한·계약·키와 아래에 열거한 재확인 가능 전제가 모두 유효한 순간만 true다. 02는 양식·관찰값과 C/P, 나머지는 현재 제안 판본·허용 전이·증가 여유·미결 전달 없음, 03은 해당 행 또는 동일 USD 활성 원본 판본, 04는 같은 슬롯/유효 수신, 05는 제공 경로·기간·수신자·렌더 가능 파일, 06은 T1 검증 후 불변인 패키지 집합과 현재 상태까지 검사한다. guard에서 계획한 원본의 상태를 읽기 전용으로 확인하고 T2에서 실제 원 입력을 다시 비교한다. 원문 보유·다른 실행자 부재 보장은 없다. 같은 로그인 refresh와 재로그인을 구분한다. 이전 결합에 대해 새 로그인은 같은 M에서 결과 확인·확정 재생만 가능하다. 재개 판정에는 01 result가 받은 키의 intentHash와 BOUND의 비교값을 쓴다. 원 관찰의 검증키 장애는 false나 미관측으로 숨기지 않는다.
- BOUND 실행 기한 경과 후 실제 마감 전은 bound/false, 마감 후 closed/false(재실행 409). replayUntil 이상은 파기 전에도 410. unobserved는 늦은 T1을 배제하지 못한다. 같은 원문과 키로 안전한 동일 제출만 가능하며 진행/불명 중 새 키 금지. 키·원문·관찰값 유실 시 자동 복구하지 않는다. 키만 있으면 결과를 확인하고, 없으면 승인된 목록·이력과 대사한다. 동일 제목이나 합계로 성공을 추론하지 않는다. 확인 불가능한 재실행은 보류한다. 결과 조회는 쓰기·조회 캐시·동일 URL 요청 병합에서 제외한다. 미관측 상태에서 로그인 세대나 원 M의 문맥이 바뀌면 원 실행을 새 세대에서 자동 제출하지 않는다. 재가입 M의 조회는 구 M의 처리 여부를 판정할 수 없다. 실행 기한 안에 같은 키로 재개할 수 없는 BOUND는 마감·미적용 확인 전 새 의도로 대체하지 않는다. 원장·기한·증거 확인 장애는 unobserved나 closed로 바꾸지 않는다. 키가 같아도 최초 BOUND가 없고 이전 로그인 요청의 도착 여부가 불명이면 자동 재실행하지 않는다. 다른 M에는 조회 결과를 넘기지 않는다.

<a id="api-document-01"></a>
## API-DOCUMENT-01 — 제안 목록·상세

- **연결 요구·관계:** [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001) · [REQ-PRO-003](../../FUNCTIONAL_SPEC.md#fn-req-pro-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-003) · [REQ-PRO-005](../../FUNCTIONAL_SPEC.md#fn-req-pro-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-005) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-PRO-004](../../FUNCTIONAL_SPEC.md#fn-req-pro-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-004) · [REQ-PRO-002](../../FUNCTIONAL_SPEC.md#fn-req-pro-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-002)

**GET /api/workspaces/:workspaceId/proposals** · 신규 · ProposalReadRequest → 200 ProposalReadResponse. Proposals query가 한 요청에서 다음 중 한 view만 조정한다. Body: 없음. 경로·공통 헤더 외에는 다음 query만 받는다.

| view 필수 | 추가 query·접근 | 응답 필수 필드·실제 소비 |
| --- | --- | --- |
| list | 없음, N+행별 J | view, hasAny:boolean, projects:{id:ID,name:string}[], items:ListRow[]. 전체 메뉴, 프로젝트 선택 필터 |
| project | projectId:ID, N+J | view, projectId:ID, items:Card[]. 해당 프로젝트 개요의 실제 ProjectDocuments, 보관 포함 |
| detail | proposalId:ID, N+J | view, proposal:Detail. 직접 진입·상세·내부 미리보기, 항목·스타일·기간·수락·발송 대화상자의 최신 기준 |
| create-context | templateId:string(02의 제공 키), X-Proposal-Intent 필수, N+O | view, templateVersion:ID, observation:string, sender:Party, settingsRevision:R, brandingRevision:R, defaults:BrandDefaults, hasLogo:boolean. 신규 확인 전 읽는 근거. 실제 회사 로고 바이트나 개인 설정 전체는 주지 않음 |
| delivery | proposalId:ID, deliveryId:ID, N+O+J | view, proposalId:ID, revision:R(현재 문서), delivery:Delivery. 원 요청자가 아니어도 현재 발송 관리 권한과 문서·전달 일치를 요구. 상태 조회만 가능 |
| result | 추가 query 없음, X-Proposal-Result, 위 결과 권한 | [ProposalResult](#proposal-result). 02의 문서 ID를 모르는 경우와 05의 접수 응답 소실 포함 |

| 응답 타입 | 필드와 출처 |
| --- | --- |
| ListRow | id:ID, title:string, recipientName:string(당시 표시명), projectId:ID, status:Drafted/Sent/Accepted, currency:USD, totalMinor:합 문자열. 현재 프로젝트명은 projects의 ID로 찾는다 |
| Card | id:ID, title:string, status:같은 enum, createdAt:T, archivedAt:T/null. 이메일·가격·본문 없음 |
| Detail | Card 전부와 revision:R, projectId:ID, projectName:string(현재), templateId:string, templateVersion:ID, contentVersion:정수 1, templateCover:boolean, sender·recipient:Party, sections:Section[], packages:Package[], currency:USD, totalMinor:합 문자열, style:SavedStyle, brand:Brand, expirationDate:D/null, acceptance:Acceptance/null, deliveries:SentRow[], dispatch:Delivery/null, lastMail:Mail/null |
| Party / Section | Party={name:string,email:string}, Section={id:ID,kind:DB 2절 원본 키,title:string,text:string}. 제안지의 두 당사자만, 업무상 불필요한 계정·고객·담당자 내부 ID 제외 |
| Package | id:ID, title:string, description:string, amountMinor:정수 cent, unit:fixed/hour/day/item 또는 null. 원 서비스 ID·판본은 서버만 보유 |
| Brand / SavedStyle | Brand={defaults:5-6 BrandDefaults,logo:AssetRef/null}. SavedStyle=04의 전체 입력에서 expectedRevision·coverAssetId 제외 후 cover:AssetRef/null 추가. 참조 형식은 [5-5](ASSET_API.md), displayName은 null. 숨긴 파일의 바이트 미요청. 숨긴 현행 파일은 교체 여부 판정에 필요한 참조만 유지한다. 가시 파일의 권한·귀속 불일치는 상세 반환을 중단하고 숨김을 바이트 접근권으로 쓰지 않는다. |
| Acceptance | mode:internal, packageIds:ID[] 문서 순서, acceptedAt:T, selectedMinor:합 문자열. 행위자는 DB 보존, 상세에는 계정 정보 미노출 |
| SentRow / Mail | SentRow={id:ID,sentAt:T}, 실제 발송 확정만 접수 순으로. Mail={subject:string,message:string}, 편집 가능한 O의 최근 **발송 확정** 내용만. 최초·권한 없음·잠김은 null |
| Delivery | id:ID, version:R, state:queued/in-flight/unknown/received/sent/failed, requestedAt:T, sentAt:T/null, outcome:unconfirmed/delivered/bounced, failure:unavailable/expired/access/declined 또는 null(실패에만 값). 공급자 원문·처리권·내부 키 제외. dispatch는 O가 볼 수 있는 마지막 의뢰(진행 포함), 없거나 비Owner면 null. 비Owner는 의뢰·메시지 조회 불가 |

- `/app/proposals`와 `/:proposalId` 상세, `/app/pending/proposals`의 기존 redirect, 전역 만들기 및 프로젝트의 `create=proposal&project=…`를 구별한다. 실제 route/return state만 허용한다. 전체는 미보관만, N+J인 현재 프로젝트 선택지는 제안이 없어도 Projects 공개 query로 같은 snapshot에서 최소 이름·ID를 얻는다. 프로젝트 카드에는 archivedAt 표시와 같은 상세 링크를 유지한다. 상세는 전역 필터로 유효성을 판정하지 않는다. 잘못된 P는 조건 오류·허용 목록 복귀, 잘못된 제안은 404로 대체 선택하지 않는다.
- ProposalWorkspace:31,47~55의 소개/신규 버튼 조건인 hasAny는 같은 N+J 범위에서 **보관 포함** EXISTS다. 미보관 items가 비어도 true면 일반 빈 목록과 필터·신규 진입을 유지하고, false이고 검색·필터가 없을 때만 첫 안내를 보인다. 보관 문서 내용·건수는 반환하지 않는다.
- 목 ProposalWorkspace와 같은 제목 `toLowerCase().includes(q.toLowerCase())`(trim·합성 정규화 없음)와 프로젝트 ID 교집합. 상태는 표시만 한다. 고객/상태/통화 필터·사용자 정렬·페이지·전체 금액 집계·내보내기는 지원 근거가 없다. 서버가 허용 집합을 먼저 제한하고 생성 시각·ID 오름차순, 프로젝트는 5-9 순서, 패키지는 position 순이다. 목록 합계는 허용 문서별 패키지를 먼저 그룹화해 전달 이력 조인으로 중복 가산하지 않는다. 목록/카드/상세 각각 별도 실패와 0건을 구분한다. C04의 전체 투영 예외다. 이력·본문이 큰 문서도 크기·정렬·집합 인가·메모리를 Q-026에서 측정한다. 미수용 시 부분 목록을 전체처럼 반환하지 않고 동일 조건·일관 snapshot을 유지할 페이지/검색 대안을 계약 확정 전에 정한다. 목 empty 시나리오의 생성 거절은 검수용이다. 실제 자료 0건인 공간도 생성 권한과 필수 원본을 갖추면 등록할 수 있다.
- 노출 행·현재 P 이름·선택지·hasAny는 한 읽기 시점을 사용한다. ID별 개별 인가 호출 없이 W와 J 조건을 조회·합계에도 적용한다. 카드에는 패키지와 발송 이력을 조인하지 않는다.
- 상세 읽기 실패 시 기존 같은 방문의 허용 값만 오류와 함께 보이고 명령을 중지한다. 새 ID·권한 상실은 즉시 지운다. 생성용 CLIENT-01·PROJECT-01은 선택 UI에서 별도 조회한다. 선택용 SERVICE-01과 제안 재조회 오류를 따로 표시한다. 검색 NAV-02와 대시보드/프로젝트 활동 NAV-03은 아래 내부 협력으로 읽는다. 조회 오류로 project 카드나 생성 문맥을 다른 문서로 대체하지 않는다. 접근 거절·비공개 대상·로그인 전환은 이전 표시까지 즉시 지운다. 화면 초안이나 성공한 결과 ID가 남아 있어도 권한을 회복하기 전에는 다시 표시하지 않는다.

**정상 표본**. 아래는 서로 독립적인 view 예다. 상세는 Blank 생성 직후다.

- `?view=list` → `{"view":"list","hasAny":true,"projects":[{"id":"80000000-0000-4000-8000-000000000008","name":"기획"}],"items":[{"id":"30000000-0000-4000-8000-000000000003","title":"Proposal Title","recipientName":"예시","projectId":"80000000-0000-4000-8000-000000000008","status":"Drafted","currency":"USD","totalMinor":"0"}]}`

- `?view=project&projectId=80000000-0000-4000-8000-000000000008` → `{"view":"project","projectId":"80000000-0000-4000-8000-000000000008","items":[{"id":"30000000-0000-4000-8000-000000000003","title":"Proposal Title","status":"Drafted","createdAt":"2026-12-26T01:00:00.000Z","archivedAt":null}]}`

- `?view=create-context&templateId=proposal-template%3Ablank`, `X-Proposal-Intent: 90000000-0000-4000-8000-000000000009` → `{"view":"create-context","templateVersion":"a0000000-0000-4000-8000-000000000009","observation":"v1.1.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","sender":{"name":"Studio","email":"studio@example.org"},"settingsRevision":2,"brandingRevision":1,"defaults":{"header":"none","logoSize":"small-square","font":null,"color":"#22AD01","whiteLabel":"bonsai"},"hasLogo":false}`

- `?view=detail&proposalId=30000000-0000-4000-8000-000000000003` → `{"view":"detail","proposal":{"id":"30000000-0000-4000-8000-000000000003","title":"Proposal Title","status":"Drafted","createdAt":"2026-12-26T01:00:00.000Z","archivedAt":null,"revision":0,"projectId":"80000000-0000-4000-8000-000000000008","projectName":"기획","templateId":"proposal-template:blank","templateVersion":"a0000000-0000-4000-8000-000000000009","contentVersion":1,"templateCover":false,"sender":{"name":"Studio","email":"studio@example.org"},"recipient":{"name":"예시","email":"hello@example.org"},"sections":[{"id":"40000000-0000-4000-8000-000000000004","kind":"overview","title":"Overview & Goals","text":"Enter an overview of the project and summarize its goals..."},{"id":"50000000-0000-4000-8000-000000000005","kind":"timeline","title":"Timeline","text":"Enter details of the project's timeline..."}],"packages":[],"currency":"USD","totalMinor":"0","style":{"theme":"Classic","title":{"hex":"34383A","alpha":100},"headerText":{"hex":"34383A","alpha":100},"bodyText":{"hex":"00120E","alpha":100},"background":{"hex":"FFFFFF","alpha":100},"border":{"hex":"E6EBEB","alpha":100},"borderWidth":1,"customTitle":false,"customHeader":false,"hideCover":false,"cover":null},"brand":{"defaults":{"header":"none","logoSize":"small-square","font":null,"color":"#22AD01","whiteLabel":"bonsai"},"logo":null},"expirationDate":null,"acceptance":null,"deliveries":[],"dispatch":null,"lastMail":null}}`

- `?view=delivery&proposalId=30000000-0000-4000-8000-000000000003&deliveryId=60000000-0000-4000-8000-000000000006` → `{"view":"delivery","proposalId":"30000000-0000-4000-8000-000000000003","revision":4,"delivery":{"id":"60000000-0000-4000-8000-000000000006","version":0,"state":"queued","requestedAt":"2026-12-26T02:10:00.000Z","sentAt":null,"outcome":"unconfirmed","failure":null}}`

- `?view=result` → `{"view":"result","state":"applied","operation":"create","canResume":false,"result":{"id":"30000000-0000-4000-8000-000000000003","revision":0}}`

<a id="api-document-02"></a>
## API-DOCUMENT-02 — 제안서 생성

- **연결 요구·관계:** [REQ-PRO-001](../../FUNCTIONAL_SPEC.md#fn-req-pro-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-001)

**POST /api/workspaces/:workspaceId/proposals** · 신규 · N+O+해당 J. Proposals.Create가 생성 창의 최종 저장을 조정한다. ProposalCreateRequest → 201 ProposalCreated.

| body 필드 | 타입·검증·출처 |
| --- | --- |
| templateId, templateVersion | string 원 양식 키, ID 활성 배포 판본. 01 create-context와 동일한 승인 자료만 |
| clientId, projectId | ID 각각. 같은 W의 실제 고객과 그 고객의 P. "new"나 목 문자열 금지 |
| observation | string. 01의 `v1.<양수 키판본>.<64자리 소문자 hex>` 비교값. 인증 권한 없음. 요청 키·로그인 토큰과 분리 |

1. ProposalTemplateBrowser는 정적 proposal-templates.ts의 Design 9개를 Type/Industry·원명 소문자 부분 검색으로 보여 준다. 원문·미리보기 표본과 번역 UI를 구분한다. `proposal-template:blank`는 Proposal Title, overview/timeline, 기본 그림 없음·빈 패키지. `proposal-template:creative-design`은 Creative Design Brief, overview/objective/audience/notes, 기본 그림과 New Package Title 525500 cent 한 건이다. unavailable-0~6은 미리보기 제한·생성 불가. 선택·닫기만으로 저장하지 않는다. 실제 생성은 둘 다 Classic, 로컬 파일 없음, 04 초기 스타일이다.
2. 서버·FE에 제안 전용 동일 불변 자료와 배포 UUID를 공급한다. [5-13](../DB-SCHEMA/SERVICE.md)의 배포 규율처럼 ID 중복·키·본문·순서·가격·표지와 콘텐츠 허가를 검사하고 판본별 자원과 기존 렌더링 의미를 보존한다. FE가 읽은 양식 자료의 판본과 01의 templateVersion이 다르면 선저장 전에 중단하고 승인 자료를 다시 로드한다. 01의 키만 구 본문에 덧붙이지 않는다. 승인 전환은 새 생성만 중지하고 기존 02의 신규 결합·재개 경로 모두에서 진행 중인 T1/T2를 배출하거나 확정 대사한 뒤 구 writer 재진입 차단·새 단일 활성 판본 확인 후 연다. 중단 구간의 신규 실행은 503 WRITE_FAILED, 전환 뒤 구 BOUND·브라우저는 409 TEMPLATE_CHANGED로 재확인, 복귀도 새 판본으로 한다. 판본 혼재·철회 여부 불명은 503이다. APPLIED와 이미 작성한 문서는 양식에 역의존하지 않는다. 서비스 사전과 별도 소유다. 승인 기록으로 재사용하지 않는 판본 UUID와 산출물 무결성·철회 구간을 확인한다. 두 앱은 같은 승인본에서 각각 읽는다. 키·섹션 kind와 순서·패키지 제목 및 금액을 제공 전 검증한다. 양식 본문·금액을 body로 받지 않는다. Creative 본문의 대괄호 자리표시는 자료에 포함된 원문이다. 회사·프로젝트 정보를 보간하거나 임의 번역하지 않는다. 기본 그림은 01 detail의 양식 키·판본과 저장 theme에 대응한 CSS 표현이다. 기존 해석기·자원이 없으면 표현 실패를 알리고 새 기본값으로 대체하거나 발송하지 않는다. 일반 코드 롤링 배포는 동일 승인 자료·해석기라면 계속한다. 자료 교체 시에도 기존 문서 조회와 02 원 결과 확인까지 닫지 않는다.
3. **준비**. 프로젝트에서 들어오면 현재 허용 P와 C를 미리 선택한다. 생성 창에서는 바꿀 수 있다. 기존 C는 CLIENT-01 choice/proposal, P는 PROJECT-01 choice/proposal의 clientId로 거른다. 같은 C/P 재선택은 입력 유지, C 변경은 신규 고객 입력을 지우고 P를 new·이름 공란으로 초기화, P 변경도 신규 이름을 지운다. 신규 C는 신규 P 필수. 새 이름은 trim 후 각 1~200, 이메일은 입력 원문 254 이내·trim 후 공백 없는 단일 @ 및 도메인 점, CLIENT-03 검증도 적용한다. 기존 P 선택은 같은 C인지 검사한다. 필수 입력과 양식 검증 후 **어떤 선저장보다 먼저** 제안 키와 필요한 자식별 키를 따로 생성한다. 01 create-context에 제안 키와 양식 키를 보내 최초 제출 입력·선택·판본·관찰값과 함께 고정한다. 조회 실패 시 선저장을 시작하지 않는다. CLIENT-01·PROJECT-01의 purpose=proposal, P 응답의 clientId로 C를 대응한다. 프로젝트 URL이나 그 이름을 고객 귀속 증거로 쓰지 않는다.
4. **관찰**. Company.DocumentDefaults와 Auth의 허용 계정 원본을 한 시점에 읽는다. v1 비교값은 별도 키 HMAC-SHA256, [DB 4절](../DB-SCHEMA/PROPOSAL.md#proposal-command)의 배열 규격으로 [PROPOSAL-OBS,v1,키판본,제안 intentHash 소문자 hex,templateId,templateVersion,W,M,A,User.id,sessionId,loginVersion,회사 ID,settingsRevision,brandingRevision,brandFormat,brandHeader,실제 로고 refId 또는 null,assetId 또는 null,발신 이름 출처(고정 문자열 company),발신 이름,발신 계정 주소]를 묶는다. 원 사용자와 세션은 유지하되 신규 P로 바뀔 M 판본은 실행 때 따로 확인한다. FE는 이 값을 요청·응답과 해당 방문 메모리에만 둔다. 서버는 BOUND의 비교용 guard와 입력 결합에만 쓴다. 원문 복원·인증 용도는 없다. 설정 변경 전후 값을 임의 조합하지 않는다. 발신 이름은 회사명 한 번만 넣는다. brandHeader는 5-6의 소문자 wire 값, 양수 키판본·정수는 십진 문자열이다. 관찰 키와 명령 키의 교체는 독립적이다.
   - 01은 W·M·A·세션에 대한 **해당 의도의 비교 근거**를 발급한다. 저장하는 업무 행은 없다. 02는 Idempotency-Key로 같은 intentHash를 만들고 T1·T2 각각에서 잠근 최신 출처로 동일 배열을 재구성해 상수 시간 비교한다. 로고는 ACTIVE COMPANY.LOGO 쌍 전체 또는 둘 다 null이다. 현재 설정·브랜드 두 판본은 V56-10의 변경 검출 기준이라 비표시 설정만 바뀌어도 재확인한다. 로고 제거 후 재등록도 식별한다. 개인 표시명·프로필 판본·C/P·변경될 M 판본은 넣지 않는다.
   - 이는 원 조합과의 일치만 보장한다. 클라이언트가 첫 응답을 보았는지, 자식 저장 순서나 관찰 사이의 일시적 주소 변경까지 증명하지 않는다. 재조회로 사용자가 확인한 값을 무음 갱신하지 않는 책임은 FE에 있다. 관찰 키판본은 발급 가능한 세션 및 결합된 실행 기한까지 검증 가능해야 한다. 형식 오류 400, 다른 의도·서명 불일치 409 OBSERVATION_CHANGED, 검증키 장애·알 수 없는 구 규격은 503 READ_FAILED로 대사한다. 이미 APPLIED인 원 결과에는 관찰 재검증이 필요 없다.
5. 신규 C만 [CLIENT-03](CLIENT_API.md#api-client-03)에 companyName 공란·contactName·email·tagIds=[]로 확정한다. **CLIENT-02는 고객 상세**다. 신규 P만 [PROJECT-03](PROJECT_API.md#api-project-03)으로 확정한다. name·clientId·origin=global·entry=proposal, stage·expectedOwnerId/Name 금지, 서버 New Lead와 유일 활성 Owner DIRECT를 공동 확정한다. TEAM-01 직접 호출 없음. 선저장별 원 권한과 제안 O를 구별한다. 성공한 ID로만 다음 요청을 구성한다. 응답 소실은 각각 CLIENT-01 result / PROJECT-01 result로 확인한다. P 확정 직후, 또는 결과 조회 시 헤더가 충돌하면 **같은 W의 NAV-01**을 다시 읽고, 원 M·사용자·세션과 변경된 판본을 대조한다. 권한 유지 시 원 관찰을 그대로 인계한다. NAV 실패는 NAV부터 재조회한다. 같은 방문에서 예상한 선저장 후의 문맥 전환만 새 요청 세대로 넘긴다. 원 프로젝트 요청의 성공이 확인되고 같은 계정·세션·W·M·허용 P임을 재확인한 뒤 자식 ID·제안 초안·제안 키·원 관찰만 인계한다. 다른 세대의 캐시나 지연된 응답을 재활성화하지 않는다.
6. **본 생성**. 02의 첫 T1에 확정 C/P와 원 관찰을 결합한다. T2에서 회사·로고·발신자와 양식·권한·연결을 재검사한다. 발신명은 회사명, 목의 회사 부재 시 세션명·계정 부재 시 빈 주소 대체는 실제 생성에 사용하지 않는다. 01 관찰과 02 모두 실제 회사 행과 유효한 허용 계정 주소를 요구한다. 부재·조회 장애는 중단하고 이행 자료를 확인한다. 회사 주소·국가·기본 통화·회사 contactId는 표시하지 않아 복제하지 않는다. sender.email은 작성 계정의 허용 주소, recipient는 C.displayName과 현재 기본 담당자 주소이다. 개인 표시 이메일과 외부 계정 ID를 혼합하지 않는다. Drafted revision 0, 만료·수락·보관 없음, 빈 전달 이력, 신규 섹션·패키지와 브랜드/로고 SNAPSHOT을 함께 확정한다. Auth port는 현 User.email을 해당 계정의 문서 표시가 승인된 경우에만 반환한다. nullable·비유일인 User.email 단독으로 자격이나 실제 발신 권한을 판정하지 않는다. Q-004 원천 대응이 없으면 SOURCE_UNAVAILABLE이다. NULL·공란·검증 근거 부재를 displayEmail 등으로 메우지 않는다. 고객 주소는 02에서 CLIENT 기준을, 실제 발송 전에는 05의 매체 기준도 검사한다.
7. **부분 실패**. 최초 입력→자식별 원 키·확정 ID→부모 제출을 같은 방문의 제한 메모리에서 추적한다. 동일 입력 재시도는 성공한 단계를 건너뛴다. 신규 고객 변경은 고객부터, P 변경은 P부터, 양식·비교 원본 변경은 제안부터 사용자 재확인·새 의도다. 변경된 기존 ID가 종속 대상과 맞지 않으면 다시 선택한다. 409 OBSERVATION_CHANGED면 변경된 조합을 다시 보여 주고 재확인하며 NAV 갱신만으로 교체하지 않는다. 이전 결과 불명은 먼저 확인한다. 취소·이탈 후 기존 C/P를 삭제하지 않는다. 재진입해 키를 잃었으면 확정 자료를 명시 선택한다. 201 뒤 상세 조회 실패는 savedId로만 재조회한다. 제안 입력만 바꿀 때도 원 02가 이미 제출됐다면 result 판정부터 한다. 새 제안 키에는 새 관찰이 필요하고, 앞서 확정된 C/P는 ID로 인계한다. 자동 재시도에 최초 관찰을 다시 발급하지 않는다.

**정상 요청 → 응답 예**

- 위 create-context와 같은 `Idempotency-Key: 90000000-0000-4000-8000-000000000009`. `{"templateId":"proposal-template:blank","templateVersion":"a0000000-0000-4000-8000-000000000009","clientId":"70000000-0000-4000-8000-000000000007","projectId":"80000000-0000-4000-8000-000000000008","observation":"v1.1.aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa"}` → `{"id":"30000000-0000-4000-8000-000000000003","revision":0}`

<a id="api-document-03"></a>
## API-DOCUMENT-03 — 제안 패키지 항목 명령

- **연결 요구·관계:** [REQ-PRO-002](../../FUNCTIONAL_SPEC.md#fn-req-pro-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-002)

**POST /api/workspaces/:workspaceId/proposals/:proposalId/item-commands** · 신규 · N+O+J, 미보관 Drafted. Proposals.ChangePackage의 ProposalItemCommand → 200 ProposalItemSaved. `expectedRevision:R`과 `action` 필수. 두 분기는 서로의 필드 금지다.

| action | 추가 필수 body | 처리 |
| --- | --- | --- |
| update | itemId:ID, item:{title:string,description:string,price:string} | 저장된 그 패키지만 명시 편집. title **입력 길이** ≤200이고 trim 후 비공백, trim 결과 저장. description 0~10000 원문, 빈 문자열은 지움. unit·출처 불변 |
| copy-service | serviceId:ID, serviceRevision:R | 선택한 원본 판본을 제안 판본과 함께 검사하고 **즉시** 새 packageId로 저장. 가격·본문·단위·수량 직접 입력 금지 |

- ProposalServicePicker는 먼저 같은 문서의 01 detail이 최신이며 오류·다른 편집·진행 전달이 없는지 확인한다. [SERVICE-01 proposal](SERVICE_API.md#api-service-01)의 proposalId·expectedRevision으로 같은 USD의 id/revision/name/description/priceMinor/currency/unit만 얻고 이름+공백+설명에 trim한 검색어를 소문자 부분 비교한다. 후보 오류는 서비스 조회만, 제안 오류는 01만 다시 읽는다. 제안 판본이 달라졌으면 이전 선택을 실행하지 않고 후보를 다시 확인한다. 두 조회에서 Proposals.OnDocumentAccess와 Services 읽기 구현은 각자 독립 provider다. 선택 열기·재조회에 실패한 채 과거 후보를 연결하지 않는다. 03 확정 시 packageId를 유지하고 01이 실패해도 이미 추가한 행을 다시 만들지 않는다.
- 라디오 선택에는 DML이 없다. 현재 필터에 같은 id·revision이 남고 대체 데이터·재조회·실패 상태가 아닐 때만 명시 추가한다. 선택을 바꿔도 결과 불명인 직전 요청을 새 키로 대신하지 않는다. 서비스의 가격·설명은 사용자가 수정한 package 값으로 역갱신하지 않는다.
- 원 결과 판정 후 신규 실행 T2에서 실제 W·P·C와 문서 배타 잠금, 상태·기대 판본을 확인한다. update는 itemId가 바로 그 W·문서의 패키지인지 확인한다. copy-service는 `Services.ReadForProposal(검증 주체,W,serviceId,serviceRevision,USD,context)`로 같은 T에서 활성 서비스 공유 잠금 후 출처 ID·판본·단가·이름·설명·단위를 복사한다. HTTP 재호출·청구용 receipt 없음. SERVICE-04/05 변경이 앞서면 낡은 선택 거절, 복사가 먼저면 이후 원본 변경·삭제 무관이다. 여러 번 추가 가능하지만 같은 의도는 같은 packageId 한 건이다. 두 명령 모두 합계를 다시 산출하고 문서 판본과 결과를 공동 확정한다. 창 취소는 미확정 편집만 버린다.
- **USD 가격**. 외곽 trim 뒤 ASCII 정수부 1~9자리와 선택 소수점 이하 1~2자리. FE가 trim해 전송, 서버는 남은 공백·빈칸·숫자 타입·음수/양수 부호·쉼표·지수·.5·1.·세 자리 소수·정수부 10자리 거절. `"0"`=0, `"0001.2"`=120, `"999999999.99"`=99999999999 cent. 정수부×100+오른쪽 0 채운 소수부, 반올림 없음. 서비스 EUR/GBP는 거절한다. USD는 회사·개인 설정과 무관하다. 단위 hour라도 시간 곱셈·세금·할인·환산 없음.
- **합 문자열**. 정확한 numeric 합을 무부호 십진 정수 문자열(0 또는 선행 0 없는 양수)로 전송한다. 개별 minor만 JSON 안전 정수다. FE에서 BigInt 몫·두 자리 나머지와 locale 통화 부분을 조합한다. 목 `proposalAmount`의 Number 합산과 `/100`을 큰 합에 쓰지 않는다. 최대 단가 70371개는 7037099999929629, 정확히 USD 70370999999296.29이나 부동소수 표시는 .30이 될 수 있다. 90071개 9007099999909929, 90072개 9007199999909928부터 안전 정수도 초과한다. 선택한 합은 수락 표시용으로 따로 보존하고 기존 전체 합 표시를 바꾸지 않는다.
- 합계는 목록·상세·미리보기·전달 렌더링·수락에서 같은 함수를 쓴다. 선택은 요청 순서·중복에 무관한 부분집합이다. 미수락 null과 수락한 0원 "0"을 구분한다. Int position의 이론상 최대 행수라도 합은 214748364697852516353 cent로 bigint를 넘으므로 JSON snapshot의 합계도 정수 문자열을 유지한다. 서버 중간 집계는 numeric을 끝까지 유지하고 합계만 직렬화한다.

**정상 요청 → 응답 예**

- `{"action":"copy-service","expectedRevision":0,"serviceId":"c0000000-0000-4000-8000-00000000000c","serviceRevision":1}` → `{"id":"30000000-0000-4000-8000-000000000003","revision":1,"packageId":"b0000000-0000-4000-8000-00000000000b"}`
- `{"action":"update","expectedRevision":1,"itemId":"b0000000-0000-4000-8000-00000000000b","item":{"title":"기획","description":"","price":"500.00"}}` → `{"id":"30000000-0000-4000-8000-000000000003","revision":2,"packageId":"b0000000-0000-4000-8000-00000000000b"}`

두 번째 예의 새 가격은 50000 cent다. Blank에 이 행만 있으면 합은 `"50000"`, 별도 Creative 기본 행 525500과 이 가격을 합치면 `"575500"`이다.

<a id="api-document-04"></a>
## API-DOCUMENT-04 — 제안 스타일·표지 저장

- **연결 요구·관계:** [REQ-PRO-003](../../FUNCTIONAL_SPEC.md#fn-req-pro-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-003)

**PUT /api/workspaces/:workspaceId/proposals/:proposalId/style** · 신규 · N+O+J, 미보관 Drafted. Proposals.SaveStyle의 ProposalStyleRequest → 200 ProposalChanged. 전체 스타일 한 벌의 명시 저장이다.

| body 필드 | 타입·초기값·검증 |
| --- | --- |
| expectedRevision, theme | R, Classic/Cover/Splash 중 문자열. 최초 Classic |
| title, headerText, bodyText, background, border | 각각 {hex:string,alpha:number}. 선택적 맨 앞 # 한 개 제거 후 ASCII HEX 6자리, 대문자로 저장. alpha는 0..100 유한수, 소수 허용. FE는 공백만인 입력을 먼저 거절하고 색 편집기의 유효한 숫자 입력을 수로 변환한다. HTTP에서 문자열/강제 변환 금지. 초기 순서 34383A,34383A,00120E,FFFFFF,E6EBEB 및 모두 100 |
| borderWidth | 정수 0..10, 초기 1 |
| customTitle, customHeader | boolean, 초기 둘 다 false. 직접 색을 확정하면 해당 플래그 true. false인 채널은 Classic 34383A, Cover/Splash 00120E와 alpha 100 규칙에 맞아야 함 |
| coverAssetId, hideCover | ID/null, boolean. 최초 null/false. 유지 시 현행 원본 assetId, 신규 수신 시 새 assetId와 false, 제거 시 null/true |

- 테마 전환은 직접 지정하지 않은 두 채널만 기본값으로 변경한다. 나머지 채널·플래그·파일은 보존한다. HEX/alpha 조합 초안 취소는 이전 색과 플래그까지 복원한다. 저장 전 미리보기는 표시 중인 초안의 별도 복사, 제출·창 닫기·재진입 후에는 확정본을 기준으로 한다. 현재 Preview 버튼은 미보관 Drafted에서 제공한다. ProposalEditor의 editableDraft와 canEdit는 별개여서 비Owner의 허용된 읽기 미리보기와 O 전용 저장을 분리한다. 미지원 레이아웃·폰트·공개 URL·PDF를 활성화하지 않는다.
- 실제 ProposalDocument 표시식은 `!hideCover && (templateCover || 파일 존재)`다. hideCover를 파일 삭제 지시로 해석하지 않는다. 현재 Remove는 image=null과 imageHidden=true를 함께 설정해 기본 그림도 숨기며 새 파일 선택은 다시 표시한다. 기존 ACTIVE 파일 ID 유지+숨김은 참조를 유지하는 의미로만 구분하고 독립 숨김 UI를 추가하지 않는다. 현행 편집기는 기존 파일을 그대로 유지할 때 기존 hideCover도 유지한다. 유지/제거/교체를 전부 판본으로 보호한다.
- 이미 저장된 파일이 있거나 기본 그림을 제거해 숨긴 경우 null/false로 그림을 되살리지 않는다. null/false는 기존 파일 없는 비숨김 유지에만, null/true는 Remove 결과(새로 고른 뒤 제거 포함) 또는 기존 제거 유지에 쓴다. 새로 선택한 파일에는 true를 금지한다. 이미 직접 지정한 채널을 테마 변경으로 false로 되돌리지 않는다.
- 신규 수신에도 N+O+J·미보관 Drafted·미결 전달 없음이 필요하다. useProposalCover가 PNG/JPEG/WebP 1..2097152바이트와 createImageBitmap·close를 확인한다. 미확정 선택/판독 실패 중 저장 금지. 새 파일만 [ASSET-01](ASSET_API.md#api-asset-01)의 `PROPOSAL_COVER`, workspaceId, targetId=문서로 별도 임시 수신한다. multipart meta는 이 세 필드만 허용한다. displayName·draftId·childId·projectId를 보내지 않는다. 서버가 MIME·실제 서명·전체 판독·자원 제한을 확인한다. 수신 실패·결과 불명은 그 키로 5-5 대사부터 한다.
- 04는 잠근 같은 W·문서와 기존 슬롯, 신규라면 현재 업로더 User·M과 해당 목적·대상·미만료 STAGED를 대조한다. 다른 부모의 ACTIVE·이미 소모된 원본은 거절한다. 현행 교체/제거는 이전 ACTIVE를 정책에 따라 RETAINED 또는 적법한 RELEASED로 먼저 전이하고 새 CURRENT, 스타일·판본·원 결과를 같은 T에서 확정한다. 실패 시 이전 파일·스타일 유지, 임시 파일은 수신 기한 안에서만 재사용한다. 편집 취소는 업무 저장을 만들지 않고 임시 자료는 참조 없는 경우에만 정리한다.
- **파일 소유**. scopeKind와 scopeId는 5-5의 공간 범위와 W. 단일 slotId=ownerId. 02는 회사 LOGO에서 PROPOSAL.BRAND(SNAPSHOT), 04는 PROPOSAL.COVER(CURRENT), 05는 그때 보이는 둘을 새 DELIVERY.BRAND/COVER(SNAPSHOT)로 고정한다. ownerId는 각각 문서/전달 ID, refId는 소비자마다 새 값이다. 같은 바이트여도 원본/사본 권한과 수명을 섞지 않는다. 최초 수신·교체·복사와 정리는 AssetObject 배타 잠금 뒤 모든 참조를 검사한다. 숨김·보관·소속 회수만으로 물리 삭제하지 않는다. 실제 내부 표시는 [ASSET-02](ASSET_API.md#api-asset-02)의 assetId 경로와 use=member·workspaceId·refId로 매번 현재 N+J와 문서 접근·쌍·표시 여부를 확인한다. DELIVERY는 내부 전달 처리에만 허용하고 웹 공개 조회로 열지 않는다. BRAND의 boundRevision=0, COVER는 신규 연결을 만든 04 결과 판본, 전달 참조는 새 전달 version=0이다. 유지한 참조는 원 boundRevision을 바꾸지 않는다. 보관 문서도 허용된 상세에서 보이는 파일만 다시 인가한다.

**정상 요청 → 응답 예**

- `{"expectedRevision":2,"theme":"Cover","title":{"hex":"00120E","alpha":100},"headerText":{"hex":"00120E","alpha":100},"bodyText":{"hex":"00120E","alpha":100},"background":{"hex":"FFFFFF","alpha":100},"border":{"hex":"E6EBEB","alpha":100},"borderWidth":1,"customTitle":false,"customHeader":false,"hideCover":false,"coverAssetId":null}` → `{"id":"30000000-0000-4000-8000-000000000003","revision":3}`

<a id="api-document-05"></a>
## API-DOCUMENT-05 — 제안 전달 의도 접수

- **연결 요구·관계:** [REQ-PRO-004](../../FUNCTIONAL_SPEC.md#fn-req-pro-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-004)

**POST /api/workspaces/:workspaceId/proposals/:proposalId/deliveries** · 신규 · N+O+J. Proposals.RequestDelivery의 ProposalDeliveryRequest → 202 ProposalDeliveryQueued. Drafted 최초 발송과 Sent에서 사용자가 직접 확인한 새 알림이다. 자동화 설정과 분리한다.

| body 필드 | 타입·검증 |
| --- | --- |
| expectedRevision | R, 발송 창을 연 제안 판본 |
| subject, message | string 각각. 원문 1..300, 1..10000, trim 후 비어 있지 않아야 함. 제목 CR/LF 금지, 메시지 개행·입력 원문 유지 |
| expiration | {kind:none} / {kind:date,date:D} / {kind:relative,days:7/14/30/60/90 중 정수}. kind는 문자열. 추가·혼합 필드 금지 |
| language | ko/ja/en 문자열. 확인한 전달본 UI 표기 언어, 메시지·문서 원문 번역 지시가 아님 |

- 가입 자격 주소를 새 수신자로 받지 않는다. 발송창의 to는 **제안에 저장한 수신자**로 고정해 이메일 형식을 검증하고 서버가 다시 도출한다. FE의 body→message, days→relative, 최초 열 때의 언어 기본 제목·문구와 후속 사용자 입력을 구분한다. 과거 발송 성공이 있으면 최근 성공 제목·본문을 재사용한다. 현재 만료일이 있으면 직접 일자, 없으면 첫 발송 14일·이전 성공이 있는 알림은 none이다. 언어 전환은 이미 입력한 내용/원 제출을 갱신하지 않는다. 확인 화면의 언어는 제출 때 고정한다. 저장하지 않은 항목·색상·판독·스타일이나 조회 실패가 있으면 먼저 해결한다. 수신자나 From·회사 정보·임의 HTML 필드·서버 결과 주입은 거절한다. 메시지와 문서 입력은 일반 텍스트로 처리해 미리보기·전달본의 출력 문맥에서 이스케이프한다. 저장 주소의 전송 형식은 공백과 @를 제외한 비어 있지 않은 로컬 부분, @ 하나, 공백·@ 없이 마지막 점 양쪽이 비지 않는 도메인이다. 제목의 개행 금지는 메일 헤더 보호를 위한 live 추가 검증이다. URL 모드는 현재 미지원 안내만 유지한다.
- ProposalSend의 메일 미리보기는 OneHandBrand와 저장 색을 사용하고 View에서 여는 SendDocument만 문서 파일을 읽는다. 목 brandName·whiteLabel을 공급자 발신 신원으로 사용하지 않는다. 주소의 FE 검사 통과만으로 송신하지 않는다. 승인 adapter가 헤더 제어문자·목록·표시명 삽입 없이 단일 mailbox로 표현할 수 있어야 하며, 허용되지 않은 주소·제목은 자동 치환하지 않는다. 승인 기준에서 벗어나는 입력은 400, 서버에 고정된 수신처가 매체에 부적합하면 409 STATE_CONFLICT, 경로 자체의 검증 불능은 503 DELIVERY_UNAVAILABLE이다.
- 날짜는 결정 시각의 UTC 달력일에 상대 일수를 더한다. T1은 예비 유효성, T2는 실제 requestedAt으로 계산한다. 05의 date는 창이 보여 주는 현재 문서의 비어 있지 않은 expirationDate와 정확히 같아야 한다. 새 직접 일자는 먼저 06에서 설정한다. 당일까지 허용하고 **다음 날 00:00 UTC 이상**은 05 거절이다. 현재 확인 화면은 상대 일수 자체를 표시한다. 자정을 넘어 접수하면 그때의 UTC 일자가 기준이며, 재생·외부 처리 지연으로 이미 확정한 날짜를 다시 계산하지 않는다. 범위 초과 거절, 실제 발송 착수 시에도 지난 날짜를 검사한다. 06 변경과 내부 수락에는 별도 규칙이 있다. 사용자 IANA 시간대·DST와 브라우저 시계로 기준일을 바꾸지 않는다.
- 마지막 확인 후 [접수·처리·대사](../DB-SCHEMA/PROPOSAL.md#proposal-dispatch) 순서대로 수행한다. 202는 전달과 고정 내용의 접수다. 접수 즉시 편집/중복 발송 잠금, 01 delivery로 같은 전달을 확인하고 본문은 01 detail로 다시 읽는다. queued/in-flight는 대기/처리 중, received는 공급자 접수, unknown은 확인 중, sent는 발송 근거 확보, failed는 미발송 종결이다. 실제 도달 확인은 outcome으로만 표시한다. 미해결 중의 경과나 단순 접수로 성공 토스트·이메일 활동을 만들지 않는다. 실패 복구의 경우 failed에서만 최신 판본·수신자·기한을 재확인한 독립 의뢰가 가능하다. sent 뒤 명시적 새 알림은 별도다.
- 접수 후 통신 단절은 원 result부터 확인한다. 저장 성공 후 전달 조회 장애는 같은 deliveryId 재조회, 자동 새 발송 없음. 화면 이탈 후에도 원 상세의 dispatch로 이어 간다. 뒤늦은 결과로 다른 발송 창을 닫지 않는다. 처리 기한 내 미결·외부 성공 뒤 내부 실패·오래된 실행자는 같은 전달과 시도에서만 대사한다. 공급자별 발신 주소 검증·메일 구성과 문서 접근 방식·멱등성·조회/발송 증거·실제 도달·운영 복구가 승인되기 전 실제 접수 경로는 닫는다(Q-027).
- 원 202의 revision은 접수 시점이다. 01 delivery의 문서 revision과 개별 delivery.version을 따로 비교한다. 같은 문서의 다른 전달·과거 요청·늦은 조회로 최신 dispatch를 되돌리지 않는다. 종결 뒤 상세·목록·카드·활동을 다시 읽어 현재 상태를 반영한다. 네트워크 실패·대기 상한 도달 시 자동 확인만 멈추고 미확인 상태와 원 ID를 남긴다. 같은 방문의 실패한 의뢰 문구는 권한이 유지되는 동안 해당 제출자 화면 메모리의 초안으로만 보존한다. 새로운 의도로 보낼 때 먼저 최신 상세와 비교·재확인한다. 재진입은 최근 성공본 또는 최초 기본 문구를 사용한다. 다른 Owner의 실패 원문을 읽거나 이전 창의 메시지를 새 로그인에 자동 이관하지 않는다.

**정상 요청 → 응답 예**

- `{"expectedRevision":3,"subject":"제안 검토","message":"제안 내용을 확인해 주세요.","expiration":{"kind":"relative","days":14},"language":"ko"}` → `{"id":"30000000-0000-4000-8000-000000000003","revision":4,"deliveryId":"60000000-0000-4000-8000-000000000006","status":"pending"}`

2026-12-26 UTC 접수라면 2027-01-09까지 유효, 2027-01-10T00:00:00.000Z부터 만료다. 발송 확정 시 판본은 5다.

<a id="api-document-06"></a>
## API-DOCUMENT-06 — 제안 만료·내부 수락·보관

- **연결 요구·관계:** [REQ-PRO-005](../../FUNCTIONAL_SPEC.md#fn-req-pro-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-005)

**POST /api/workspaces/:workspaceId/proposals/:proposalId/actions** · 신규 · N+O+J. Proposals.ChangeState의 ProposalActionRequest → 200 ProposalChanged. expectedRevision:R과 action 필수, action 외 행의 필드 혼용 금지.

| action | 추가 body·검증 | 성공 후 보존 |
| --- | --- | --- |
| set-expiration | expirationDate:D/null 필수. 입력창의 빈 값은 null로 변환, wire 빈 문자열·상대 일수 금지. 과거일 허용 | 날짜만 변경. 기존 전달 이력 날짜는 그대로 |
| accept | packageIds:ID[] 필수. 한 개 이상, 전 원소 형식·같은 W/문서 귀속 검사, 중복은 목 Set처럼 하나로 정리. 고유 수 ≤ 실제 패키지 수 | 문서 순서대로 선택 행 표시, 현재 A·시각·Accepted·선택/전체 합과 결과를 함께 확정. 미선택도 남긴다 |
| archive | 추가 필드 없음, 확인창에서 대상·판본 고정 | archivedAt과 행위자만 확정. 활성 목록에서 제외, 같은 상세·프로젝트 카드와 과거 이력 유지 |

<a id="proposal-states"></a>
### 전이표 · 현재 N+O+J 명령 기준

| 현재 상태 | 03·04 | 05 | 06 기간 | 06 수락 | 06 보관 |
| --- | --- | --- | --- | --- | --- |
| Drafted | 가능 | 최초 | 가능 | 불가 | 가능 |
| Sent | 불가 | 새 알림 | 가능 | 유효 패키지 1개 이상 | 가능 |
| Accepted | 불가 | 불가 | 불가 | 불가 | 가능 |
| 미결 전달 존재 | 불가 | 불가 | 불가 | 불가 | 불가 |
| 보관됨(원 상태 유지) | 불가 | 불가 | 불가 | 불가 | 불가 |

- 03·04·06은 저장 한 번마다 동일 값 명시 저장도 +1, 취소/조회/확정 재생은 증가 없음. 보관된 대상에 대한 **새** 요청은 409, 기존 성공 키는 최초 결과를 반환한다. 목 archive의 이미 보관된 행 반환과 wire 판정 차이다. 두 확인창, 기한 변경과 수락, 발송과 보관이 경합하면 문서 잠금과 조건부 판본으로 하나만 선행한다. 낡은 확인을 새 판본으로 자동 제출하지 않는다.
- Sent라도 빈 양식에 선택할 패키지가 없으면 내부 수락할 수 없다. 만료일이 지났어도 내부 수락·보관·허용 편집은 그대로다. 만료를 네 번째 상태로 저장하지 않는다. Accepted와 보관 후 변경 제한, 실제 고객 동의·결제·계약·자동 실행 없음은 Q-001·011을 따른다. 미리보기·정리 후에도 상세 링크는 **현재** N+J로 다시 확인한다. 한 요청에서는 한 action만 실행한다. 만료일 변경과 수락은 각각 현재 판본에 한 번, 수락 뒤 보관은 수락 결과를 재조회해 새 판본으로 확인한다. 만료일 없음과 이전 직접 날짜·새 상대 기간의 wire 입력을 섞지 않는다.

**정상 요청 → 응답 예**

- `{"action":"set-expiration","expectedRevision":5,"expirationDate":"2026-12-01"}` → `{"id":"30000000-0000-4000-8000-000000000003","revision":6}`
- `{"action":"accept","expectedRevision":6,"packageIds":["b0000000-0000-4000-8000-00000000000b"]}` → `{"id":"30000000-0000-4000-8000-000000000003","revision":7}`
- `{"action":"archive","expectedRevision":7}` → `{"id":"30000000-0000-4000-8000-000000000003","revision":8}`

<a id="proposal-errors"></a>
## 5-14 오류·관측 · 01~06에만 적용

C05의 statusCode:int, error:string, field?:승인 필드 경로, message?:안전한 문구, retryable?:boolean. 예 `{"statusCode":409,"error":"REVISION_CONFLICT","retryable":false}`. 목 Error.message나 기존 Nest 오류의 내부 값을 직접 출력하지 않는다. 실연동 adapter는 빈 응답·구 필터·신규 code를 구분해 locale 문구와 확정/불명 상태로 바꾼다.

| 대상과 status/error | 안내·복구 | 수준 |
| --- | --- | --- |
| 전부 400 VALIDATION_FAILED / INVALID_RELATION | 전송·문법·날짜·금액·혼합/중복 키, 허용 부모 안의 잘못된 조합. 입력 유지와 첫 오류 초점 | debug/warn |
| 전부 401 AUTH_REQUIRED / SESSION_EXPIRED | 정상 갱신 또는 안전한 재로그인, 같은 공간 확인 후 허용된 원 결과부터 조회 | warn |
| 전부 403 FORBIDDEN / 404 NOT_FOUND | 출처·역할 거절, 없는/타 공간·비공개 부모·하위·파일 은닉. 범위 캐시 제거와 허용 화면 복귀 | warn/info |
| 전부 409 REVISION_CONFLICT / STATE_CONFLICT | M·P 접근·문서·서비스 판본 불일치 또는 읽기 경합, 잠김/통화/증가 상한/마감. 문맥 충돌은 NAV부터, 나머지는 해당 원본 다시 확인 | info |
| 01 create-context·02 409 TEMPLATE_CHANGED, 02 409 OBSERVATION_CHANGED | 양식 미제공·변경 또는 02의 발신 조합 변경. 선저장 ID 유지, 새 기준 확인 | info |
| 04 409 ASSET_UNAVAILABLE, 05 409 EXPIRATION_PASSED | 노출 가능한 임시 파일 만료·소모는 재선택, 지난 만료일은 새 조건 확인 | info |
| 02~06 409 IDEMPOTENCY_MISMATCH, 01 result·02~06 409 OPERATION_PENDING | 다른 입력·진행 중 충돌. 새 키로 우회하지 않고 원 결과 확인 | warn/info |
| 01 result·02~06 410 RESULT_EXPIRED | 기한 경과. 자동 재실행 차단 후 업무 이력 대사 | info |
| 02~06 413 PAYLOAD_TOO_LARGE / 415 UNSUPPORTED_MEDIA_TYPE | 본문 한도/JSON 확인. 정상 최대 UTF-16·escape·배열은 전송 한도에서 실측, 파일 요청은 5-5 별도 | warn |
| 전부 429 RATE_LIMITED, 503 READ_FAILED, 500 INTERNAL_ERROR | 제한 후 대기, 조회·일관성/의존 장애와 내부 장애 분리. 쓰기 결과 불명은 확인 우선 | warn/error |
| 01 create-context·02 503 SOURCE_UNAVAILABLE, 02~06 503 WRITE_FAILED / RESULT_UNKNOWN, 05 503 DELIVERY_UNAVAILABLE | 필수 회사·계정 원본 부재 또는 승인 자료 미확인/rollback 확인/commit 불명/신규 접수 불가 구분. 접수 뒤 공급자 실패를 원 POST의 HTTP 실패로 소급하지 않음 | error |

event key는 `onehand.document.<operation>.<outcome>`. 01~06 순서 proposalRead, proposalCreate, proposalItems, proposalStyle, proposalSend, proposalActions. outcome은 succeeded(조회 debug·확정 info), replayed(info), failed(위 표). 외부 처리는 proposalDispatch와 proposalReconcile을 별도 사용한다. 미확인·처리권 유실 warn, 확증 info, 외부 실패·대사 장애 error. application logger port에 requestId·안전한 내부 식별자·view/action·단계·결과 코드·commitState·소요·재시도 가능 여부만 선별한다. 요청/응답 전문·검색·회사명·메일·본문·파일명/바이트·쿠키·token·proof·키·지문·원격 ID·공급자 원문·stack은 일반 로그/분석에서 제외한다. 명령 결과와 발송 이력, 보안 이력과 일반 진단은 따로 보존한다. T1 확정과 T2 rollback·commit 불명·확정은 따로 구분하고 202 이후에는 안전한 내부 전달 ID로 별도 실행 기록을 연결한다. 사용자가 닫은 정상 취소는 장애로 기록하지 않는다.

<a id="proposal-fe"></a>
## 5-14 소비자 전환·후속 확인

- User Web provider가 mock/live를 고정한다. page가 router와 feature 공개 API를 조합하고 useProposals·useProposalEntry·useProposalMutation이 화면 상태와 방문/제출 수명을, 입력 컴포넌트가 초안·확인과 초점을 소유한다. adapter가 DTO·금액·시각·AssetRef·오류를 변환하고 공통 API client만 인증·전송한다. 복잡한 입력은 현행 제어/검증과 React Hook Form·Zod 적용 범위를 대조한다. 목 통합 read·current·File·동기 성공·새 탭 초기화와 live의 분리 조회·영속 ID·202를 구별한다. 실패 시 fixture fallback·이중 저장·Admin 앱/캐시 공유 금지. 기존 ProposalDocument는 section.id의 마지막 문자열로 notes를 인식한다. live에서는 Section.kind로 분류해 UUID를 쪼개지 않는다. 발송일은 최초 확정 deliveries[0].sentAt에서 읽고, 마지막 성공의 제목·본문은 lastMail을 쓴다. 기록에 표시할 사람과 접근 주체를 구별한다.
- TanStack Query 키는 모드·계정·로그인 세대·W·M/판본·프로젝트·문서·view·대상별이다. 권한이 있는 경우에만 같은 방문의 이전 값을 허용한다. 검색은 현재 목 q·project와 proposalReturnTo·project 문서 origin의 뒤로가기 동작을 유지한다. live는 제목 검색 원문을 URL·서버 query·영속 기록에 새로 남기지 않고 방문별 메모리로 복귀한다. 구 q는 진입 시 한 번 읽어 replace로 제거하고 referrer·접속 로그의 기존 노출을 통제한다. 다른 허용 조건·hash 보존, 새 탭/새로고침의 원문 복원 한계는 안내한다. 직접 경로·복귀는 같은 출처의 허용된 제안/프로젝트 경로와 현재 권한만 인정한다. create-context와 result는 일반 Query 캐시·동일 URL 병합·자동 재발급에서 제외한다. 다른 문맥과 키의 제출을 한 요청으로 합치지 않는다.
- 조회 AbortSignal, 명령별 동기 제출 잠금, 대상·입력·판본·의도 고정, 성공/오류/finally 모두 현재 요청·방문 key·시나리오·창·세대와 비교한다. 같은 URL 재방문도 새 방문이다. 권한 회수·계정 변경은 query·개인정보·미리보기·Blob URL·초안·구독·지연 처리를 정리한다. 명령 응답 유실은 원 문맥별 안전한 메모리 추적으로 분리하며 별도 영속 저장을 전제하지 않는다. 저장 중 이탈·Escape·Abort는 DB/발송 취소가 아니다. 같은 문맥의 일반 오류는 허용 입력 보존, 비밀 폐기. 새 입력이나 확인 전 판본을 지연 응답으로 덮지 않는다. 성공 후 현재 상세·목록·해당 P 카드·허용 활동/검색만 무효화한다.
- 같은 문서에서도 스타일 편집 시작 판본·선택 패키지 ID·발송 확인 때의 입력을 고정한다. 재조회로 바뀐 문서에 오래된 초안을 덮어쓰거나 성공한 명령을 조회 재시도에 포함하지 않는다. 확인창을 닫았다 다시 열면 새 창의 초점과 처리 상태를 이전 callback이 변경하지 못하게 한다.
- ko 기본·ja/en 전환은 번역·날짜/금액 표시만 바꾼다. IME composition/229와 연속 Enter, 색 선택·달력·키보드 메뉴, 첫 오류·닫기/외부 초점 보존, 실제 버튼 type·label·표 머리글·상태 안내, 좁은 화면·확대·터치·동작 줄이기를 함께 확인한다. 선택 URL은 만든 쪽에서 교체·해제·언마운트 때 revoke한다. 구 이미지 판독·재조회가 새 입력을 되살리지 않게 한다.
- 5-15는 같은 W·문서와 보관 여부를 확인한다. 미보관 Accepted에서도 가능한 설정과 본문 편집 제한을 구분하고, 리마인더/규칙의 settingsRevision으로 05의 본문 판본을 바꾸지 않는다. 저장·보관 경합은 [5-15](#automation-wire)에 따른다. 5-16·17·19에 제안 수락으로 문서를 생성하거나 청구 금액을 넘기지 않는다. 5-29의 NAV-02는 허용 미보관 제목·상태와 현재 P·고객 표시, NAV-03은 미보관 문서 카드 및 보관 포함 별도 허용 집합의 생성·발송 확정·수락·보관 활동을 Proposals query port로 받는다. 보관 뒤에는 기존 생성·발송·수락 활동까지 문서 이동 링크가 없다. 생성·발송 표시는 당시 발신명, 수락은 당시 행위자와 허용 표시를 구분한다. 메일 상세는 필요 시 별도 최신 권한과 해당 이력만 검증하고 N+O+J 밖에 원문을 주지 않는다. 접근·부분 실패를 빈 합계로 바꾸지 않는다. 다음 링크 진입은 그 화면이 01을 다시 호출한다.

| 후속 실행 대상 | 시작·조작 → 응답·남는 값·복귀 |
| --- | --- |
| 01 | 빈 공간/보관만 존재/검색 0/장애·타 공간·보관 직접 링크, 두 조회 역순·대량·권한 회수 → 허용 행과 카드만 표시, 실패한 조회만 재시도 |
| 02 | 프로젝트/전역·새 C/P 단계별 중단·NAV 실패·다른 의도 관찰값·키 교체·최초 관찰 변경·구 양식·201 유실 → 이미 저장된 ID 보존, 같은 의도 한 문서, 성공 상세와 취소 시 원 방문 |
| 03 | 필터로 숨겨진 선택·후보 실패와 제안 실패·두 탭·원본 종료·최대 가격 반복·응답 유실 → 한 판본 한 결과, 새 의도만 추가, 사본 금액과 picker 복귀 확인 |
| 04 | 다른 제출자/문서·0 alpha·테마 취소·교체 실패·정리 경합 → 기존 로고와 표지 보존, 원장 복구 후 현재 허용 파일만 재표시 |
| 05 | UTC 자정·두 발송·접수 유실·외부 성공 후 DB 실패·허가 직전/직후 장애·lease 만료·회수 중 늦은 결과·접수 뒤 반송·복원 → 같은 전달 재확인, 중복 발송 금지·진행/불명과 실제 성공 분리 |
| 06 | 빈/중복/혼입 선택·만료 후 수락·보관 동시 확인 → 잘못된 전체 변경 rollback, 선택과 전체 합·활동·같은 문서 보존, 카드 재조회 |

[설계 규칙 8절](../../DESIGN_WORK_RULES.md#implementation)의 한글 주석·로그를 controller·port·처리자·FE hook/adapter까지 적용한다. 위 검증은 후속 계획이며 본 문서는 실제 인증·DB·메일·브라우저 동작을 검증하지 않았다.

---

<a id="automation-wire"></a>
## 5-15 공통 전송 · DOCUMENT-07~09

2026-12-27 KST · **draft · 5-15 별도 검토·보완 완료**. [제안별 원본](../DB-SCHEMA/PROPOSAL.md#proposal-automation) · [설정 명령](../DB-SCHEMA/PROPOSAL.md#automation-command) · [잠금과 이행](../DB-SCHEMA/PROPOSAL.md#automation-tx) · [작성 근거](../../EXECUTION_PLAN.md#stage5-15-draft-20261227) · [별도 검토·보완](../../EXECUTION_PLAN.md#stage5-15-review-20261227). 세 경로 모두 신규, Proposals application이 조정한다. 07 R, 08·09 T([C06](COMMON.md#atomicity)). 설정 조회와 원 결과 확인은 같은 제안 경로에 둔다. 한 번에 전체를 PUT하면 미저장 상위 값이 딸려 들어가고 기존 규칙이 사라질 수 있어 08은 boolean 교체, 09는 새 ID 추가로 한정한다. 실행·일정·개별 규칙 변경 API 없음.

### 공통 요청과 현재 인가

- 아래 예시의 PFX는 `/api/workspaces/10000000-0000-4000-8000-000000000001/proposals/30000000-0000-4000-8000-000000000003`이다. 세 API의 path workspaceId·proposalId는 각각 필수 ID. ID(UUID 문자열), R(0..2147483647 JSON 정수), T(UTC ISO 밀리초), 현재 App Bearer·Origin·요청 추적·기기/세션과 CORS·CSRF·응답 헤더는 [5-14 공통 전송](#proposal-wire)의 위치 표와 직후 전처리 순서를 적용한다. 09의 **문자 길이**와 여기의 **제출/결과 헤더**는 아래 규격을 따른다.
- 전부 Authorization, X-Workspace-Membership(현재 M), X-Membership-Revision(현재 십진 판본) 필수. X-Request-Id 선택. 08·09만 Content-Type: application/json 및 `Idempotency-Key` 필수, 07 result만 `X-Proposal-Result` 필수. 두 키는 같은 원 제출 UUID v4 한 개, 교차·중복·다른 view와 X-Proposal-Intent 금지. credentials omit, Cookie·X-Auth-Context 인증과 Set-Cookie 없음. GET body 없음, 쓰기 query 없음. 성공·오류 모두 JSON, X-Request-Id, Cache-Control: no-store, Vary: Origin. 결과는 일반 GET과 캐시·중복 병합 금지.
- 닫힌 DTO다. 명시한 선택 키 외 누락·null·배열·추가 필드·타입 강제 변환·중복 JSON 키/단일 query/헤더·빈 ID·잘못된 인코딩을 거절한다. DTO 변환 전 원문에서 판별한다. 승인된 분기와 현재 인가 확인 후 원 결합 규격을 선택해 파싱한다. 서버가 ID·현재 권한·행위자·시각·판본·상태·순서를 결정한다. 출력은 아래 필수 키만, nullable은 명시한 경우뿐이다.
- 01 detail로 접근한 `/app/proposals/:proposalId`에서 ProposalEditor의 Automation은 현재 상세·정상 조회에서 연다. canOpen은 편집 중인 스타일·항목·다른 모달 또는 저장 잠금과 겹치는 진입을 막는다. 서버의 미결 전달과 이 화면의 로컬 제출 잠금은 별개다. 설정 열기 자체는 Owner 전용이 아니다. `create-proposal-automation-store.target`, `useAutomationQuery.editable`, G54의 일반 멤버·보관 읽기와 `AutomationRuleList`를 합쳐 다음처럼 제한한다. **N+J**는 5-14와 같은 비초대 허용 JOINED 소속과 현재 프로젝트 접근, 같은 W·P·C·제안 귀속이다. **쓰기와 결과**는 여기에 O(현재 Owner)와 원 M의 유일한 사람 Actor가 필요하다. 같은 M의 사람 매핑이 불명확하면 변경 자격을 발급하지 않는다. A는 현재 W·M의 WORKSPACE_MEMBER 한 명이다. 누락·복수·불일치는 읽기만 허용하고 변경·결과를 403으로 막는다. ActorType.AUTOMATION·첫 행 선택으로 대체하지 않는다. 기기·세션 갱신, 데이터 재조회, 명령 결과 확인은 각기 현재 권한으로 요청한다.

| 현재 접근·제안 상태 | 07 설정 / readOnly | 08 리마인더 / 09 규칙 | 07 결과·확정 재생 |
| --- | --- | --- | --- |
| N+O+J, 미보관 Drafted·Sent·Accepted | 읽기 / false(사람 A 확인 불가 시 true) | A 확인 시 둘 다 가능, 09는 가용 유형 필수 | 원 M·A에 가능 |
| 같은 조건에서 기간 경과, 또는 QUEUED·IN_FLIGHT·RECEIVED·UNKNOWN | 동일 | 동일. 03~06의 진행 전달 제한과 분리 | 동일 |
| N+O+J, 보관 | 읽기 / true | 새 명령 409 | 현재 자격으로 기존 것만 가능 |
| N+J, 허용된 비Owner | 읽기 / true(보관 포함) | 둘 다 403 | 불가 |
| 초대 Partner·Collaborator, 미가입·만료·회수·정지, 다른 공간/프로젝트, 미대응 역할 | 차단 | 차단 | 차단 |

- 목의 읽기 결과는 보관만 검사하고 hook이 Owner를 검사한다. live는 결합한 readOnly를 반환하고 서버에서 독립 재검사한다. 허용 독자는 실제 목록에 사용하는 제목·본문·예약 연결을 읽지만 작성자·고객·메일·다른 문서 내용은 받지 않는다. DIRECT·SELECTED·전체 프로젝트·플랫폼 ADMIN 단독으로 N/O를 대신할 수 없다. 로그인 세대 재발급과 원 M 자체의 종료를 구분한다. 권한이 사라지면 초안·캐시·링크·메모리 결과를 폐기한다. 쓰기만 잃어 읽기가 남아도 이전 초안과 제출 결과를 지우고 readOnly로 새로 읽는다. 현재 역할·문서·A 확인 자체의 실패는 503이다. 권한 판정이 끝나지 않은 상태를 읽기 전용 성공으로 바꾸지 않는다. M·A를 유지한 보관 전환만으로 접수 결과까지 잃지 않도록, 남은 자격으로 문구 재제출 없이 결과를 확인하고 초안은 폐기한다.
- 일반 미보관 Accepted도 **설정만** 쓸 수 있다. reminder는 만료 하루 전 알림 설정 체크다. 규칙은 수락 후 예약 안내를 구성했다는 뜻이다. 기존 수락·이후 내부 수락·만료일 변경·05 접수/실패 모두 실행을 유발하지 않는다. 본문·선택 패키지·전달 snapshot·파일·금액·활동 집계는 갱신하지 않는다.

<a id="api-document-07"></a>
## API-DOCUMENT-07 — 제안 리마인더·규칙 조회

- **연결 요구·관계:** [REQ-PRO-006](../../FUNCTIONAL_SPEC.md#fn-req-pro-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-006)

`GET /api/workspaces/:workspaceId/proposals/:proposalId/automation` · 문서별 최초 열기·다시 열기·저장 뒤 확인·결과 복구. Body: 없음.

| DocumentAutomationRequest | 위치·타입·필수 여부 |
| --- | --- |
| view | 선택 query 문자열 settings(생략 시 기본) 또는 result. 공란·중복 금지 |
| X-Proposal-Result | result에만 필수인 단일 헤더 UUID v4. settings에는 금지 |

| view | 200 응답과 조회 조건 |
| --- | --- |
| settings | DocumentAutomationResponse = {view:settings, reminder:boolean, settingsRevision:R, rules:Rule[], readOnly:boolean}. 해당 제안의 한 시점 전체. 행이 없을 때만 true,0,[] |
| result | AutomationResult = {view:result,state:unobserved/bound/applied/closed,operation:set-reminder/add-rule 또는 null(미관측만),canResume:boolean,result:08 또는 09 성공 객체 또는 null(applied만 값)}. 원 키 한 개만, 기한 경과는 410이다. operation=add-rule이고 state=closed인 경우에만 필수 키 superseded:boolean을 추가하며 그 외에는 생략한다. |
| Rule | {id:ID,event:proposal-accepted,action:schedule-event,eventTypeId:ID,subject:string,message:string,createdAt:T,state:configured-local-only}. 원문은 09 규격. 현재 유형명이나 path는 04가 공급 |

- `GET PFX/automation` → `{"view":"settings","reminder":true,"settingsRevision":0,"rules":[],"readOnly":false}`
- 08과 09 순차 성공 뒤 `GET PFX/automation?view=settings` → `{"view":"settings","reminder":false,"settingsRevision":2,"rules":[{"id":"51500005-0000-4000-8000-000000000005","event":"proposal-accepted","action":"schedule-event","eventTypeId":"51500004-0000-4000-8000-000000000004","subject":" 예약하기 ","message":"가능한 날짜와 시간을 선택해 주세요.","createdAt":"2026-12-27T01:00:00.123Z","state":"configured-local-only"}],"readOnly":false}`
- `GET PFX/automation?view=result`, `X-Proposal-Result: 51500009-0000-4000-8000-000000000009` → `{"view":"result","state":"applied","operation":"add-rule","canResume":false,"result":{"ruleId":"51500005-0000-4000-8000-000000000005","settingsRevision":2}}`. 08 미확정 예 `{"view":"result","state":"bound","operation":"set-reminder","canResume":true,"result":null}`.
- 규칙은 해당 제안에 한해 addedRevision 오름차순, 동일 시각에도 동일 순서다. 화면은 전부 나열하며 검색·필터·페이지·집계가 없다. 한 부모와 인덱스 범위 한 번, 유형은 별도 04 한 번, 행별 조회 없음. ID→표시·동명이름 순번을 한 번에 구성한다. 원문·역할·링크를 다른 제안에 재사용하지 않는다. 최대 누적 건수의 payload·FE 메모리·인가 지연은 후속 실측, 한도 초과를 빈 값·부분 성공으로 숨기지 않는다. 분할이 필요해지면 동일 판본 끝까지의 순서·추가 후 복귀를 보장하는 계약 변경을 먼저 검토한다.
- 서버는 한 제안의 허용 데이터만 정렬해 반환한다. 현행 목록의 매 규칙 events.find와 선택지별 some은 규칙 수×유형 수와 유형 수의 제곱까지 커진다. live는 유형 ID map과 이름별 총수·출현 순번으로 한 번씩 순회한다. 이름 번호는 선택지에만 붙이고 규칙 링크는 현재 이름을 그대로 표시한다.
- **직접 HTTP 두 개**. 07 settings와 [SCHEDULING-04](SCHEDULING_API.md#api-scheduling-04)의 `GET /api/workspaces/:workspaceId/event-types?view=proposal`을 같은 방문·공간의 query에서 조합한다. 04의 `{"items":[{"id":"51500004-0000-4000-8000-000000000004","name":"상담","path":"/book/10000000-0000-4000-8000-000000000001/51500004-0000-4000-8000-000000000004/consult","available":true}]}`처럼 현재 유형을 ID로만 잇는다. 04는 규칙 저장 판본을 주지 않는다.
- 어느 쪽이든 첫 조회 실패면 입력·과거 링크를 잠그고 조회 오류/재시도를 제공한다. 현재 방문에서 실패한 쪽을 다시 얻는다. 보존한 응답의 권한·제안·수신 순서를 입증하지 못하면 둘 다 새로 읽는다. 04 성공만으로 07 오류를 지우지 않는다. 권한·방문 경계가 달라졌으면 두 값을 버린다. 저장 ID·판본을 받은 뒤의 현재 설정 확인은 07만으로 가능하며 04 장애로 쓰기를 재시도하지 않는다. 확인용은 확정 후 새 07로 시작해 전송 전 진행하던 GET과 합치지 않는다. 04만 실패한 경우에도 07이 확정값을 증명하면 완료 안내를 한 번 내고 닫을 수 있다. 그 전의 04로 새 링크를 만들지 않는다.
- 하위 선택지의 동명이름은 표시 순으로 번호를 붙인다. 유형이 없거나 모두 비가용이면 관리 이동만 안내하고 09 제출은 금지한다. 기존 선택 소실은 disabled 이전 선택 표시 후 재선택, 기존 규칙은 원문을 보존하고 비가용 안내와 `/app/scheduling` 이동을 제공한다.
- 가용일 때만 현재 같은 출처의 `/book/{W}/{id}/{slug}`로 이동한다. 파서가 경로를 정리하기 전 /book/ 뒤 정확히 세 구간인지 확인한다. slug는 현행 event-draft의 `^[a-z0-9]+(?:-[a-z0-9]+)*$` 전체 일치와 길이 1~100을 검사한다. 빈 값·점 구간·역슬래시·쿼리·fragment·인코딩한 구분자를 거절한다. 한 번 디코딩한 W·유형 ID 및 다시 인코딩한 전체 경로와 현재 origin을 대조해 외부 주소·경로 이탈·다른 ID·잘못된 응답이면 링크를 막고 04만 다시 읽는다. 공개 화면과 관리 화면의 후속 호출은 각각 그 화면 소유다. 유형 정상 0개는 리마인더를 막지 않는다. 목 empty 시나리오의 readOnly 강제값은 빈 공간 정책으로 옮기지 않는다.
- 04가 먼저 끝나 새 규칙의 유형이 빠졌으면 04를 한 번 새로 읽는다. 여전히 정상 결과에 없으면 연결 불가로 남기며 규칙을 삭제하지 않는다. 반대 순서에서는 07에 없던 규칙을 유형만 보고 합성하지 않는다. 개명 전 링크도 공개 화면에서 W·ID를 새로 확인하고 현재 slug로 정돈한다. path나 slug가 선택·인가의 근거가 되지 않는다.

<a id="api-document-08"></a>
## API-DOCUMENT-08 — 제안 리마인더 저장

- **연결 요구·관계:** [REQ-PRO-006](../../FUNCTIONAL_SPEC.md#fn-req-pro-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-006)

`PUT /api/workspaces/:workspaceId/proposals/:proposalId/reminder` · 상위 설정의 명시 저장. 02와 다른 `Idempotency-Key: 51500008-0000-4000-8000-000000000008`.

| DocumentReminderRequest · body | 필수 타입·출처 |
| --- | --- |
| expectedRevision | R. 모형의 revision은 이 제안 settingsRevision이다. 첫 변경 때의 판본(변경 없이 저장하면 현재 표시 판본)을 제출한다 |
| enabled | boolean. 모형의 reminder에서 가져온다. false는 명시적인 해제이며 `"false"`·0·공란·누락·null은 400이다. rules·본문 판본·발송 간격·고객 정보는 거절한다 |

| 명령 성공 DTO | status·필수 필드·원 결과 |
| --- | --- |
| 08 DocumentReminderResponse | 200 reminder:boolean(저장한 선택), settingsRevision:R(해당 확정 판본) |
| 09 DocumentRuleCreateResponse | 201 ruleId:ID(신규 규칙), settingsRevision:R(동일 확정의 추가 판본) |

- `PUT PFX/reminder` + `{"expectedRevision":0,"enabled":false}` → 200 예 `{"reminder":false,"settingsRevision":1}`. 규칙 없이도 저장하며 변경된 선택·설정 판본·원 결과만 공동 확정한다. 신규 명시 저장은 동일 값이어도 +1이다. 원 요청 재생은 당시 값과 판본 그대로다.
- 기대 불일치 409이면 기존 입력을 최신 판본으로 몰래 재결합하지 않는다. 새 규칙을 유지한 채 닫고 현재 설정 확인 후 명시적으로 다시 선택한다. 확정 후 07로 같은 판본 이상과 선택을 확인하고 닫는다. 최신 조회 판본이 더 낮거나 같은 판본인데 값이 다르면 일관성 오류로 재확인한다. 더 높은 판본에서 값이 달라졌으면 원 성공과 현재 변경을 함께 알리고 다시 열어 확인한다. 첫 성공을 실패로 바꿔 다시 PUT하지 않는다.

<a id="api-document-09"></a>
## API-DOCUMENT-09 — 제안 후속 규칙 독립 저장

- **연결 요구·관계:** [REQ-PRO-006](../../FUNCTIONAL_SPEC.md#fn-req-pro-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-006)

`POST /api/workspaces/:workspaceId/proposals/:proposalId/automation-rules` · 하위 화면의 명시 저장. `Idempotency-Key: 51500009-0000-4000-8000-000000000009`.

| DocumentRuleCreateRequest · body | 타입·검증·출처 |
| --- | --- |
| event, action | 문자열 proposal-accepted, schedule-event만 허용. FE trigger와 action. 다른 값·별칭·동시 표기 불가 |
| eventTypeId | ID. 최초 미선택, 사용자가 고른 가용 유형 필수. 이름·공개 URL·배열 거절 |
| subject, message | 각각 FE header와 message 문자열 원문. 아래의 독립 검증을 FE와 서버에 동일 적용 |
| replaceIntent? | UUID v4. 새 의도 키와 다른 이전 제출 키. 실패 후 입력을 고쳐 이전 bound를 대체하는 경우만 adapter가 넣는다. 신규 추가·일반 재시도에는 넣지 않는다. 대체 제출의 재시도는 이 값까지 동일 |

- `POST PFX/automation-rules` + `{"event":"proposal-accepted","action":"schedule-event","eventTypeId":"51500004-0000-4000-8000-000000000004","subject":" 예약하기 ","message":"가능한 날짜와 시간을 선택해 주세요."}` → 201 예 `{"ruleId":"51500005-0000-4000-8000-000000000005","settingsRevision":2}`. 4단계 후보의 rule 전체 반환은 hook이 확인에 쓰는 ID와 당시 판본으로 줄인다. 원문 확인은 07의 같은 규칙 ID로 한다. 클라이언트 제공 ruleId·expectedRevision·reminder·다른 하위 ID는 받지 않는다.
- 최초 화면 언어에 따라 `예약하기` / `가능한 날짜와 시간을 선택해 주세요.`, `予約する` / `ご都合のよい日付と時間を選択してください。`, `Schedule an event` / `Please select a date and time that suits you below.`를 편집 초깃값으로 쓴다. 하드코딩한 서버 기본값은 없다. 언어를 전환해도 입력 원문·기존 규칙은 번역하거나 덮지 않는다.
- FE의 `automationIssue`대로 각각 ECMAScript trim 결과가 비어 있지 않고 **trim 전 Array.from(x).length가 1~175**여야 한다. 한국어·일본어·공백·개행을 그대로 결합한다. 예컨대 😀 175개는 UTF-16 350이나 허용, 그 뒤 공백 한 개를 붙이면 176이라 거절한다. e와 결합 악센트는 두 개, CRLF를 실제 받으면 두 개다. 입력 컨트롤이 넘긴 문자열부터 보존하며 제목은 화면 단일행 입력이다. 메일 헤더 규격·강제 개행 삭제·정규화·HTML 해석·임의 자르기를 도입하지 않는다.
- 현행 automationIssue는 타입이 맞는 입력에서 길이와 공백을 검사하지만 NUL·고립 surrogate를 걸러내지 못한다. live 입력과 DTO는 이를 별도 거절한다. UTF-8 오류와 JSON escape 복호 후 잘못된 값도 400이다. DB 7절과 같은 25자 집합으로 검사한다. 단일행 input의 개행 제거와 textarea의 LF 변환은 브라우저 값 결정 단계다. 전송 원문에서 CRLF는 두 자리로 남고 검증 후 JSON 출력과 일반 텍스트 렌더링에서도 원문을 유지한다.
- T1과 T2 모두 현재 W의 허용 유형 행을 Scheduling 공개 port로 확인한다. 선택 후 이름/경로만 바뀌었으면 같은 ID로 저장하고 새 표시를 읽는다. 타 공간/없는 유형 404, 확인 가능한 비가용 409, 확인 장애 503. 유형·규칙 ID를 추측해 다른 부모와 합치지 않는다. 원본이 바뀌어도 이전 확정 근거를 재검사하는 데 현재 유형 가용성은 필요 없다.
- [9절](../DB-SCHEMA/PROPOSAL.md#automation-tx)의 직렬화로 하위 한 건·설정 판본·명령 결과를 함께 확정한다. 08이 먼저면 변경한 리마인더를 유지하고 추가한다. 09가 먼저면 옛 판본의 08을 거절한다. 두 09는 다른 의도면 내용이 같아도 각각 추가된다. 현재 제안의 최초 설정 판본 또는 본문을 전제에 넣지 않는다. 원문 검증과 가용성 확인이 끝나도 09가 등록하는 것은 규칙 하나뿐이다. 같은 요청이 재생되면 더 높은 현재 판본을 원 응답에 섞지 않는다.

### 중복·실패·재개 · 07 result와 08·09

1. 원 제출 키를 명시 저장 때 한 번 만들고 W·M·제안·동작·원 입력과 같은 시도에 고정한다. 5-14와 공유하는 [원장 규격](../DB-SCHEMA/PROPOSAL.md#proposal-command)과 [두 분기](../DB-SCHEMA/PROPOSAL.md#automation-command)를 사용한다. 구 결합 판본·키를 먼저 골라 해석한다. 원 키로 다른 내용·명령·대상·결과 조회군(01과 07 상호 포함)을 요청하면 현재 자격과 기한 검사 뒤 409 IDEMPOTENCY_MISMATCH, 원 M 밖에서는 다른 소속 기록을 찾지 않는다. 원장 탐색 실패를 미관측으로 내보내지 않는다. 요청 자체의 인증·소속·문서 접근을 먼저 확인한다. 원장에 있는 다른 제안의 존재나 ID를 409 본문에서 밝히지 않는다.
   - 07은 path의 W·제안과 현재 N+O+J·사람 자격부터 검사한다. 키가 있으면 원 M·A와 아직 남은 원 C/P·제안 접근도 검사한다. 접근 불가·원 A 불일치는 403/은닉 404, 기한 내 접근 가능한 다른 경로·다른 조회군은 409다. 01도 08·09의 결과를 반환하지 않는다. 07은 원 키 조회만으로 결합값을 재현했다고 보지 않는다.
2. T1 결합 후 T2 업무 확정이다. 첫 요청과 동시 재시도가 같은 T2를 선점하더라도 한 건만 쓴다. commit 이전 rollback은 업무·규칙·판본을 모두 보존하고 이전 BOUND만 남을 수 있다. 성공 응답 유실·네트워크 중단·Abort·타임아웃·503 불명이면 07 result부터 호출한다. 읽기 자체는 마감·재개·기간 연장·새 설정 저장을 하지 않는다. 비정상 2xx·응답 파싱 실패·전송 중단도 같은 결과 확인을 거친다. 400이나 인증 실패가 뒤늦은 이전 동일 키의 실패까지 증명하지 않는다. 5xx·retryable만으로 확정 여부를 판단하지 않는다.
3. **unobserved**는 원 M에 아직 행이 안 보인다는 뜻이다. 뒤늦은 T1이 있을 수 있으므로 새 의도 발급 금지. 같은 문맥에서 같은 키·입력의 안전한 재시도만 허용한다. **bound**는 실행 중일 수도 있다. 최초 M 판본·사람·세션·loginVersion·실행 지문 일치, executeBefore 미만, 미보관·상한 여유, 08 기대 일치 또는 09 guard 유형 현재 가용, 규격·키 정상일 때만 canResume=true다. 실행 보장이나 원문 복구가 아니다. 재개 가능하고 원 입력이 있으면 같은 명령으로만 재시도하고 T2가 재판단한다. 조회로 판단할 수 없는 의존 장애는 503이다.
4. **applied**는 원 성공 status·body를 명령 재생에서도 복구한다. 07 자체는 200이며 결과 외 원문을 노출하지 않는다. 미보관·이전 판본·현재 유형 검사는 새 실행에만 적용한다. **closed**는 미적용 종료, 실행 재개 409. 기한을 넘긴 BOUND는 마감 전 bound/false다. bound 외 모두 canResume=false. replayUntil 이상은 파기 전에도 410, 옛 대상·동작을 노출하지 않는다. 410을 미적용 증거로 쓰지 않는다. 이미 파기돼 원 P·문서 귀속이 남지 않으면 07 경로 자체에 대한 인가와 원 M·A, 현재 N+O 확인 후 410만 반환한다. 원 P 접근을 새로 추정하지 않는다. 08·09 재생도 요청 경로 인가는 생략하지 않는다. 기한 내 APPLIED 증거가 없거나 불일치하면 503 READ_FAILED로 대사한다.
5. **09 입력 수정**. Edit inputs는 편집 가능한 현재 조회에서 저장 실패가 확인됐을 때만 연다. 대기·확정·결과 불명·이전 화면의 요청에는 허용하지 않는다. 실패가 확실해도 이전 BOUND는 늦게 실행될 수 있다. 새 키만 발급하면 둘 다 적용될 수 있고 같은 키로 변경하면 입력 결합을 위반한다. 모든 실패를 즉시 종료하면 원 입력 Retry가 끊긴다.
   - 따라서 아래의 조건부 교체를 09에만 둔다. 확실한 실패란 그 전송에 대해 서버가 결합 전 거절 또는 rollback을 확인하고, 같은 키에 결과 불명·진행 중인 다른 전송이 없는 경우다. 서버는 버튼을 눌렀는지 증명할 수 없으므로 실제 권한·기한·선행 BOUND를 잠금 아래 검사한다. 교체에는 독립 종료 API나 원 업무 삭제가 없다. 08은 실패한 선택을 잠그고 같은 요청으로 복구하거나 닫고 최신 상태를 확인한다.
6. 정상 refresh와 새 로그인은 다르다. 새 로그인은 같은 원 M·A와 현재 자격으로 기존 확정 확인/재생만 가능하며 옛 BOUND를 실행하거나 대체하지 않는다. 재가입 M으로 이전 결과 접근 불가. 키만 있으면 읽기, 원문·키 유실이나 백업/키 검증 불능이면 자동 제출 중단 후 허용된 설정·업무 증거와 대사한다. 같은 문구의 행·같은 boolean만으로 원 성공을 추정하지 않는다. 대체의 원 입력에는 replaceIntent도 포함한다. 새 로그인·M 판본 변화 후의 미관측은 예전 제출이 도착하지 않았다는 근거가 아니다. 자동 재결합·새 키 대체를 막고 같은 원 소속에서 결과를 다시 확인한다.

#### 09 실패 후 입력을 고쳤을 때

| 현재 명령과 근거 | 다음 행동과 이전 요청의 운명 |
| --- | --- |
| 최초 전송 전 또는 최초 단일 전송이 결합 전에 확실히 거절됨 | 입력을 고치고 명시 저장 때 새 키를 만든다. 선행 요청이 남아 있을 수 있는 unobserved는 여기에 포함하지 않는다 |
| a의 확실한 실패 후 07에서 bound 확인 | 편집 세대를 바꿔도 a의 키를 보존한다. Retry는 원문·a 그대로이며 실행 가능할 때만 재시도한다. Edit 뒤 저장은 새 키 b와 replaceIntent=a를 함께 보낸다. 유형 비가용으로 a의 canResume이 false여도 같은 실행 문맥·기한·현재 쓰기 권한에서 유효한 새 유형으로만 교체할 수 있다 |
| a의 처리 결과 불명·진행 중 | 07 result부터 확인한다. bound만으로 rollback을 추정하지 않는다. 미관측은 동일 문맥의 기존 제출만 재시도한다. bound는 canResume이 true이고 원 입력을 보유한 경우에만 같은 키로 재시도한다. false이면 원 결과·마감 확인을 기다린다. 새 키는 금지한다 |
| b의 T1 거절 / T1 확정 뒤 T2 실패 | HTTP 오류만으로 어느 단계인지 모르면 b의 07 result부터 확인한다. b가 bound이면 후자다. b의 단일 전송이 확실히 실패하고 다른 진행·지연 요청이 없으며 결합도 없다면 전자이므로 a의 현재 결과를 확인한다. 교체가 일어나지 않아 a가 여전히 유효하면 다음 수정도 a를 대상으로 한다. 후자는 a가 종료되고 b만 남으므로 b의 원 제출 재시도 또는 같은 조건의 b→c만 가능하다 |
| b 응답 소실 | b의 결과를 먼저 확인한다. 미관측은 동일한 b와 a·수정 원문만 재시도한다. a도 확인해 이미 적용됐으면 원 ID를 복구한다. a가 교체로 닫힌 것만으로는 b가 이겼다고 단정할 수 없다. b와 경쟁한 c가 거절되면 c로 새 등록을 만들지 않는다 |
| closed의 superseded=false / true | 전자는 그 명령의 일반 미적용 종료다. 현재 전제를 다시 확인해 사용자가 새 의도를 결정한다. 후자는 별도 제출이 선점한 상태다. 보유한 후속 키로만 확인하며 승자 키를 잃었으면 대사한다. 410과 마찬가지로 임의 신규 등록 금지 |
| 기존 적용·새 적용 확인 | 원 201의 ruleId와 당시 settingsRevision을 복구한다. 보관·유형 비가용이어도 원 ID를 유지한다. 다른 키로 같은 문구를 새로 등록하는 행동은 별도 명시 의도다 |

예를 들어 위 09와 별도의 실패한 a를 고쳐 등록한다면 `Idempotency-Key: 5150000b-0000-4000-8000-00000000000b`로 `POST PFX/automation-rules`에 `{"event":"proposal-accepted","action":"schedule-event","eventTypeId":"51500004-0000-4000-8000-000000000004","subject":"예약 안내","message":"시간을 선택해 주세요.","replaceIntent":"5150000a-0000-4000-8000-00000000000a"}`를 보낸다. 교체 T1 이후 a의 07 result는 `{"view":"result","state":"closed","operation":"add-rule","canResume":false,"result":null,"superseded":true}`다. b의 T2까지 성공한 경우에만 b의 결과에 새 ID가 있다. 서로 다른 요청의 원 키는 본문·헤더의 지정된 전송 위치 외에 반환·기록하지 않는다.

### 오류와 관측

[C05](COMMON.md#errors)의 statusCode:int, error:string, field?:허용 wire 필드, message?:안전 문구, retryable?:boolean. 예 `{"statusCode":400,"error":"VALIDATION_FAILED","field":"subject","retryable":false}`. 오류 응답에 문구·요청값·내부 예외를 반사하지 않는다.

| 대상·HTTP / error | FE 복구 |
| --- | --- |
| 공통 400 VALIDATION_FAILED / INVALID_RELATION | 분기·형식·길이·지원 값·허용 부모 안의 잘못된 조합. subject→header 등 첫 오류 필드 표시, 원입력 유지 |
| 공통 401 AUTH_REQUIRED / SESSION_EXPIRED, 403 FORBIDDEN, 404 NOT_FOUND | 갱신·재인증과 원 결과 확인을 분리. 부모/하위 존재 은닉. 문서 자격 상실은 화면 제거. 09 유형 실패는 허용 부모부터 재확인 후 선택지 갱신 |
| 공통 409 REVISION_CONFLICT / STATE_CONFLICT | 문맥·기대 판본·읽기 경합은 NAV 또는 07 재확인, 보관·판본 고갈·실행 불가면 쓰기 중단 |
| 09 409 EVENT_TYPE_UNAVAILABLE | 04 갱신, 연결 불가 표시, 문구를 보존하고 이전 명령 상태에 따른 Edit inputs 절차로 다시 선택 |
| 결과·쓰기 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING, 410 RESULT_EXPIRED | 다른 결합·대체 충돌, 진행/잠금 대기, 기한 경과를 구별. 원 결과 먼저, 기한 경과 시 대사한다. replaceIntent와 새 키가 같으면 400, 이전 키와 교체 전제가 맞지 않으면 409 IDEMPOTENCY_MISMATCH로 통일한다. |
| 08·09 413 PAYLOAD_TOO_LARGE / 415 UNSUPPORTED_MEDIA_TYPE | 문자 수·UTF-8·JSON escape를 포함한 적법 최대 본문을 수용하도록 후속 검증. 형식 확인 |
| 공통 429 RATE_LIMITED, 503 READ_FAILED, 500 INTERNAL_ERROR. 쓰기 503 WRITE_FAILED / RESULT_UNKNOWN | 제한 대기·조회 장애와 확인된 rollback·결과 불명 구분. 불확실한 쓰기는 성공/실패 추정 금지 |

- [C09](COMMON.md#observability)의 `onehand.document.<operation>.<outcome>`. 07 automation(구분 settings/result), 08 reminder, 09 ruleCreate. succeeded 조회 debug·저장 info, replayed info, failed 정상 충돌 info·검증/권한/제한 warn·내부/의존/불명 error. 일반 진단은 requestId·동작·안전한 code·지연만 허용한다. 서버의 접근 제한된 보안 이력에서 requestId와 검증한 내부 userId를 연결한다. 별도 추적 UUID를 사용하고 전송된 두 의도 키 중 하나와 같으면 기록 전에 추적값을 재발급한다. 인증 실패와 업무 거절, T1 실패와 T2 rollback·불명을 구분한다. FE도 공통 logger로 화면 단계와 분류만 남긴다. 인증·의도/이전 키·지문·식별자 포함 URL·문구·유형명·개인정보·원문은 로그·추적·분석에서 제거한다. 제한된 업무 증거와 보안 이력, 파기 대상 원장, 진단 로그 수명을 분리한다.

### 화면 상태·구현 인계와 수용 사례

- User app/provider가 모드를 검사해 mock 또는 live 하나만 조립한다. 잘못된 모드·묵시 fallback·이중 저장·live 시나리오 제어를 차단한다. page가 router와 feature 공개 API를 조합하고 ProposalEditor가 한 Dialog와 완료 안내를 소유한다. Settings가 상위 초안·하위 진입점과 복귀 초점을, Form이 하위 입력·취소·명시 저장 callback을 맡는다. 실제 hook의 제어 state/ref·automationIssue를 유지 대상으로 삼고 복잡한 폼 전환 시 React Hook Form·Zod에도 같은 원문·길이·오류 기준을 적용한다. 공통 UI·Admin 앱이 업무 저장을 판단하거나 다른 앱의 client를 import하지 않는다.
- useAutomationQuery 계열이 07과 04, useAutomationReminder/Rule과 useAutomationSave가 명령·확인·요청 수명을 맡는다. live adapter는 닫힌 DTO·오류·판본을 검사하고 event→trigger, subject→header, settingsRevision→revision, createdAt→epoch ms를 변환한다. mock의 동기 current와 전체 반환을 HTTP에 기대하지 않는다. 표시 모델은 W·제안 ID를 요청 문맥에서 얻고 사용하지 않는 C/P는 제거한다. 기존 전체 타입이 필요하면 같은 제안의 허용 상세에서만 조합한다. 공통 API client가 Bearer 주입·전송·갱신과 AbortSignal을 맡는다. mock은 새 문서 로드에서 초기화되며 인증/업무/외부 요청을 하지 않는다. live는 서버 원본을 재조회한다.
- 목의 AutomationEvent.path는 비가용이어도 문자열이지만 live 비가용 항목은 null이다. adapter는 가용 시에만 path가 있는 구분 타입으로 좁히고 기존 링크·select를 ID로 조합한다. 빈 URL·관리 링크를 원본 path로 채우지 않는다. 구형 Nest 오류의 error 객체·내부 메시지는 그대로 표시하지 않는다. C05의 안전한 code·field·commitState로 정규화하고 언어별 문구를 선택한다. 신규 경로의 예상 밖 응답은 호환 성공으로 처리하지 않는다.
- TanStack Query는 mode·계정·세션 세대·W·M/판본·접근 세대·P·제안·방문·view로 격리한다. fixture version과 실제 판본을 구분한다. retry 자동화·비활성 캐시 유지·창 전환에 의한 자동 재제출 없음. 결과 확인은 원 키별 독립 요청으로 하고 키·원문·토큰을 query key/URL/영속 캐시에 남기지 않는다. 확인 중인 원 제출은 허용된 동일 문맥의 일시 메모리에서만 추적한다. 열기·재진입은 새로 읽고 현재 창의 마지막 정상값만 갱신 중 보존한다. 성공 시 해당 설정만 무효화하고 현재 상세의 완료 안내를 한 번 띄운다. 본문 목록·금액·전달·예약 데이터는 그대로다.
- 열린 폼이 사라져도 도착 여부가 불명인 09와 교체 제출은 같은 인증 문맥에서 확인할 수 있도록 원 시도와 후속 키를 폼 밖에서 한시적으로 추적한다. 재진입은 먼저 보유한 결과를 확인하고 닫힌 화면의 Retry를 자동 실행하지 않는다. 새로고침·키 유실·다른 기기에서는 이 대응을 복원할 수 없으므로 유사한 문구를 근거로 다시 등록하지 않는다. 다른 키의 의도적 동일 입력은 서버가 하나로 합치지 않는다.
- 닫기·라우팅·계정 및 접근 변경에 대해 요청 ref, entry/visit, 창·하위 controller, 제출 세대를 비교한다. 조회 signal과 scope 구독을 해제하고 이전 성공·오류·finally·Retry·편집·공개 링크·초점 callback을 무효화한다. 명령 전송 중 닫기는 대기를 끊을 수 있지만 commit을 취소하지 못한다. 같은 문서 재진입도 과거 초안·알림을 되살리지 않는다. 같은 문맥에 남은 불명 제출은 새 명령보다 먼저 결과를 확인한다.
- 상위 hook과 공유 조회는 하위 폼의 mount/unmount와 독립이다. 재조회 publish로 컴포넌트 키를 바꿔 초안·확정 ID를 잃지 않는다. 08 실패로 체크 입력이 잠겨도 목의 Add는 열릴 수 있다. 확정 실패와 불명을 구분하여, 앞선 08 결과가 불명인 동안은 결과부터 확인하고 미적용이 확인되면 상위 최초 판본·의도를 유지한 채 하위로 이동한다. 실행 가능한 08 BOUND가 남았다면 늦은 확정 가능성을 안내한다. 08이 먼저 이기면 09는 그 선택을 보존하고 09가 먼저 이기면 08은 판본 충돌이다. 09가 성공해도 이전 08을 자동 전송하지 않는다.
- NestJS 단일 modular monolith의 presentation은 원문/헤더 경계와 DTO·오류만, application은 Auth·Workspace·Projects·Clients의 공개 조회와 자체 repository, 09의 Scheduling port에 동일 TransactionContext를 전달한다. domain은 규칙과 전이만 판단하고 infrastructure만 Prisma/SQL을 해석한다. 다른 모듈 DB 접근·역주입·T 내 HTTP가 없다.
- [C10](COMMON.md#comments)의 구현 주석을 적용한다. BE의 class/interface `// 역할 : ...`, controller `// API : ...`, mapper 포함 함수 `// 기능 : ...`, 인가·결합·확정·복구 순서 `// 1. ...` 등과 FE의 함수 `// 기능 : ...`, 세대 차단 이유 `// 이유 : ...`, 판본 의미 `// 의미 : ...`를 구분한다. FE의 다단계 처리에는 번호 주석을 쓰고 비동기·분기·부작용 callback은 이름 있는 함수로 분리한다. 직접 console 출력은 금지하며 정상 이탈·예상된 인증 거절을 장애로 보내지 않는다. BE의 logger port와 FE 진단을 분리한다. 저장 문구·백업은 인프라 암호화·접근 제한, 전송은 TLS, 결합 키는 서버 비밀 관리에 한정한다.

| 시작 → 행동 | UI·서버 기대값과 복귀 (정적 대조, 후속 실행 필요) |
| --- | --- |
| 첫 열기·설정 0건 / 조회 실패 | 로딩 뒤 체크·생성 진입, 기존 규칙이 있으면 순서대로 제목·행동·본문·연결과 추가 진입. 실패는 상태·Retry를 보이고 입력/옛 링크 차단, 오류의 재시도만 허용 |
| 상위 해제 → 하위 Create/Add → 취소·X·Escape | 같은 Dialog에서 교체, 하위 입력만 폐기·공유 조회 유지. 원 진입 버튼으로 초점 복귀, 상위 false와 최초 판본 유지. 상위까지 취소하면 미저장만 폐기 |
| 하위 유효 제출 → 성공 확인 | 동일 이벤트 턴의 마지막 입력을 ref로 고정, 중복 click/Enter를 동기 차단. 201 또는 결과에서 받은 ID·판본 이상과 07의 같은 eventTypeId·제목·메시지를 확인. 전체 창 종료, 상위 미저장 변경 폐기. 08은 보내지 않음 |
| 하위 성공 → 후속 조회 실패 → 확인 또는 닫기 | committed로 잠그고 조회만 재시도. 하위 닫기는 상위로 돌아가며 기존 dirty의 옛 판본을 올리지 않는다. 상위 취소/이탈도 확정 규칙을 유지한다. stale 08은 409. 08 성공 뒤 재조회 실패도 확인만 반복한다. 첫 규칙 추가로 Create가 사라졌으면 Add 또는 현재 조회 상태로만 초점을 돌린다. 새 방문이나 외부 초점은 유지한다. |
| 09 실패 → Retry 또는 Edit inputs | 원 입력 잠금과 동일 시도 재사용. 명시 수정은 이전 시도와 세대 분리. 보관·조회 오류·확정 후에는 편집 금지. 08 실패는 체크박스 잠금, 저장 시 보존 입력 재사용 |
| 조합 중 Enter·Escape, 연속 입력·언어 변경, 외부 포커스 이동 | composition과 229 가드, 오류 순서 유형→제목→본문, 연결 label·aria-invalid·상태/alert와 키보드 초점 확인. 사라진 Edit/Retry/입력의 내부 초점만 유효 필드·상태·닫기로 보낸다. 외부 초점을 빼앗지 않는다. ko/ja/en 원문·줄바꿈, 좁은 화면·확대·터치·동작 줄이기 확인 |
| 뒤로/앞으로·다른 제안·같은 URL 재방문·로그아웃 | 브라우저 방문 변경은 하위 취소와 달리 두 화면 모두 정리. 이미 저장한 값은 인가 후 다시 표시. 이전 응답으로 새 방문을 닫지 않음 |
| 최초 두 추가·유형 종료·보관·정지 경합, 201 유실·키 교체 | [DB 9절](../DB-SCHEMA/PROPOSAL.md#automation-tx) 양 순서, 원 ID와 판본·행 수, 현재 권한·기한·rollback·파기 전후 결과, 로그 제거와 대량 조회를 실제 DB·HTTP·브라우저에서 후속 확인 |

**이하 5-16 계약 10~13은 4단계 윤곽만 유지한다. 상세 설계 미착수.**

<a id="api-document-10"></a>
## API-DOCUMENT-10 — 계약 목록·상세

- **연결 요구·관계:** [REQ-CON-001](../../FUNCTIONAL_SPEC.md#fn-req-con-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-001) · [REQ-CON-003](../../FUNCTIONAL_SPEC.md#fn-req-con-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-003) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006)
- **호출 화면·소비자:** User Web — `/app/contracts` 및 프로젝트 문맥 생성, Owner / 계약 목록/상세·가이드는 계약 읽기 범위. 계약 유형 변경은 Owner·Drafted이며, 개인 가이드 진행과 구분 / 프로젝트 개요의 연결 문서 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Contracts application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/contracts` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentContractsRequest`:** query contractId?:id,projectId?:id,clientId?:id + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentContractsResponse`:** 200 ContractSummary[] 또는 ContractDetail:id,title,client/project 식별(basics),basics/payment/body,authorId/name/email,brandSnapshot(생성 시 고정 로고 AssetRef|null),signature:null 가능,status,type,createdAt,revision; sentAt/customerSignature는 현행 미제공 null. basics의 SOW는 [첨부 참조](ASSET_API.md#consumers) 또는 null로 반환하고 이름만 표시한다. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정. 계약 생성 선택이 허용된 조회에만 회사명 기본값과 별도 작성자 이름을 구분해 투영한다. 계약의 당시 당사자와 구분한다. 프로젝트 개요의 계약 요약은 해당 P의 id·title·status·createdAt을 포함한다. 일반 목록의 projectOptions:{id,name}[]는 제안과 같은 권한 분리 원칙으로 허용 P 전체를 내부 조회한다. 당사자·본문을 후보에 넣지 않는다.
- **처리·데이터 연결:** 저장계약과당시본문읽기. 개인가이드진행은workspace+user+contract 브라우저상태, API저장없음. 회사명 선택은 Company.DocumentDefaults의 제한 조회를 쓰며 개인 설정·전체 회사 편집 권한은 요구하지 않는다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [contract-types.ts](<../../../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [기본 조건/첨부](<../../../../FE/user-web/src/features/contracts/model/contract-basics.ts>) · [create-contract-store.ts](<../../../../FE/user-web/src/features/contracts/data/create-contract-store.ts>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>). event key `onehand.document.contracts.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-11"></a>
## API-DOCUMENT-11 — 계약 기본·지급 조건 확정

- **연결 요구·관계:** [REQ-CON-001](../../FUNCTIONAL_SPEC.md#fn-req-con-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-001) · [REQ-CON-002](../../FUNCTIONAL_SPEC.md#fn-req-con-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-002)
- **호출 화면·소비자:** User Web — `/app/contracts` 및 프로젝트 문맥 생성, Owner / 계약 생성의 지급 조건 단계, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Contracts application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/contracts` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentContractcreateRequest`:** body templateId:id(지원 Design),clientId:id,projectId:id,basics:{country:US,region:CA,throughCompany:boolean,companyName:string,businessType:string,representative:string,title:string,clientKind:company/individual,clientName:string,scopeText:string1~4000,sowAssetId:id|null},payment:{method:hourly,currency:USD,invoiceWhen:end,rate:decimal>0,deposit:decimal≥0,days:int0~365,lateFee:decimal0~100,start:date,end:date,autoSend:boolean}. 회사/개인 분기에 맞는 당사자명 trim1~200, 회사 businessType4종, 적용되는 title≤200; 금액상한999999999.99·소수2자리, 날짜1900~9998·start≤end.
- **응답 DTO 후보 `DocumentContractcreateResponse`:** 201 ContractDetail(Drafted/Standardized). 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 고객/프로젝트·지원 양식·전체 조건 검증→회사/작성자 port snapshot→계약/본문 확정. 개인이면 companyName/businessType/title은 저장 시 공란, sole proprietorship이면 title 공란으로 현재 정규화 보존. 화면 분기 중 초안 보존과 최종 저장 정규화를 구분하며 비활성 값을 일괄 필수화하지 않는다. [회사 원본 관찰과 확정](../DB-SCHEMA/COMPANY.md#snapshot)에 따라 사용자 당사자 입력은 유지하고 생성 시점의 브랜드·로고를 별도로 고정한다.
- **저장·rollback·이력:** T: 계약+조건/첨부참조/snapshot+의도. 실제자동청구/법적동의외부처리없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-11+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [contract-types.ts](<../../../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [기본 조건/첨부](<../../../../FE/user-web/src/features/contracts/model/contract-basics.ts>) · [contract-payment.ts](<../../../../FE/user-web/src/features/contracts/model/contract-payment.ts>). event key `onehand.document.contractCreate.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-12"></a>
## API-DOCUMENT-12 — 계약 유형 전환

- **연결 요구·관계:** [REQ-CON-003](../../FUNCTIONAL_SPEC.md#fn-req-con-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-003)
- **호출 화면·소비자:** User Web — 계약 목록/상세·가이드는 계약 읽기 범위. 계약 유형 변경은 Owner·Drafted이며, 개인 가이드 진행과 구분 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Contracts application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/contracts/:contractId/conversion` · O+Drafted. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentContractconvertRequest`:** body expectedRevision:int,type:FullyEditable. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentContractconvertResponse`:** 200 ContractDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 같은계약유형만전환, 본문편집기/고객서명기능추가없음.
- **저장·rollback·이력:** U: 계약유형+revision. 사용자별가이드와별도. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-12+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [contract-types.ts](<../../../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../../../FE/user-web/src/features/contracts/data/create-contract-store.ts>). event key `onehand.document.contractConvert.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-document-13"></a>
## API-DOCUMENT-13 — 작성자 본인 서명 기록

- **연결 요구·관계:** [REQ-CON-004](../../FUNCTIONAL_SPEC.md#fn-req-con-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-004)
- **호출 화면·소비자:** User Web — 계약 작성자 본인의 서명 창, Owner Drafted 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Contracts application이 이 조회/명령의 전체 처리를 조정한다. 협력 대상·공개 port와 변경 객체는 아래 처리·저장 항목 및 연결 데이터 관계를 따른다. 다른 모듈의 Prisma repository는 직접 공유하지 않는다.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/contracts/:contractId/author-signature` · O+Drafted+본인작성자. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `DocumentContractsignRequest`:** body expectedRevision:int,name:string(trim1~200). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `DocumentContractsignResponse`:** 200 ContractDetail(Finalized),authorSignature. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 본인작성관계확인→서명명/서버행위자/시각+Finalized.
- **저장·rollback·이력:** T: 작성자서명+문서상태/revision+의도. 고객서명/외부전자서명공급자/outbox없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-DOCUMENT-13+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 이미확정/다른이름/revision,403 타작성자. 같은의도동일결과. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 각 endpoint의 proposals/contracts 소유 모듈이 전체 명령을 조정. 기존 전용 문서 API 없음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [contract-types.ts](<../../../../FE/user-web/src/features/contracts/model/contract-types.ts>) · [create-contract-store.ts](<../../../../FE/user-web/src/features/contracts/data/create-contract-store.ts>). event key `onehand.document.contractSign.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).
