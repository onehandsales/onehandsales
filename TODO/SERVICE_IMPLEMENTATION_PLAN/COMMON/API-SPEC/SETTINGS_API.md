# SETTINGS API 계약

2026-12-24 KST · **계약 상태: draft** · [01~07](#company-contract)은 5-6 별도 검토·보완 완료. [08~11](#personal-contract)은 5-7 별도 검토·보완 완료. [12](#api-settings-12)는 [5-3 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-3-review-20261218). [5단계 재검토 1차](../../EXECUTION_PLAN.md#stage5-recheck-1) 반영 · draft.

책임 후보: Company / User(Profile·Preferences) / Portal / Auth application. 데이터 객체: [D01·D02·D14·D16](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: profile 두 endpoint만 기존 User 기반 변경 후보. 회사/브랜딩/포털/알림은 신규 계약. 명령의 소유 모듈은 경로와 flow로 구분. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C14](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

| API | 목적 | 후보 HTTP | 판정 |
| --- | --- | --- | --- |
| [API-SETTINGS-01](#api-settings-01) | 회사·브랜딩 설정 읽기 | `GET /api/workspaces/:workspaceId/company` | 신규 |
| [API-SETTINGS-02](#api-settings-02) | 회사 초기 설정 완료 | `POST /api/workspaces/:workspaceId/company/onboarding` | 신규 |
| [API-SETTINGS-03](#api-settings-03) | 회사 세부·로고·공개 주소 저장 | `PUT /api/workspaces/:workspaceId/company/settings` | 신규 |
| [API-SETTINGS-04](#api-settings-04) | 문서 브랜드 기본값·선택 로고 저장 | `PUT /api/workspaces/:workspaceId/company/branding` | 신규 |
| [API-SETTINGS-05](#api-settings-05) | 공개 회사 프로필 조회 | `GET /api/public/companies/:slug` | 신규 |
| [API-SETTINGS-06](#api-settings-06) | 포털 표시 설정·미리보기 자료 | `GET /api/workspaces/:workspaceId/portal-settings` | 신규 |
| [API-SETTINGS-07](#api-settings-07) | 포털 한 필드 저장 | `PATCH /api/workspaces/:workspaceId/portal-settings` | 신규 |
| [API-SETTINGS-08](#api-settings-08) | 개인 표시 프로필 조회 | `GET /api/users/me/profile` | 변경 |
| [API-SETTINGS-09](#api-settings-09) | 개인 표시 프로필 저장 | `PATCH /api/users/me/profile` | 변경 |
| [API-SETTINGS-10](#api-settings-10) | 개인 알림 선호 조회 | `GET /api/users/me/notification-preferences` | 신규 |
| [API-SETTINGS-11](#api-settings-11) | 개인 알림 선호 저장 | `PUT /api/users/me/notification-preferences` | 신규 |
| [API-SETTINGS-12](#api-settings-12) | 계정 삭제 요청 확인 기록 | `POST /api/users/me/account-deletion-requests` | 신규 |

<a id="company-contract"></a>
## 5-6 공통 계약 · 01~07

[회사 DB와 모듈 경계](../DB-SCHEMA/COMPANY.md#boundary) · [초기 공간·접근](NAV_API.md#api-nav-01) · [파일](ASSET_API.md#consumers) · [공통 C01~14](COMMON.md) · [차단 조건](../../OPEN_QUESTIONS.md#company-5-6)

모두 User Web 신규 HTTP 후보다. 01~04는 Company application, 05는 Company 공개 조회, 06~07은 같은 모듈의 Portal application이 조정한다. 기존 목은 브라우저 문서 수명의 store까지다. 기존 직군 선택 POST 200과 User profile HTTP는 그대로 둔다. 아래 공통 표와 개별 표를 합쳐 각 요청·응답 DTO로 사용한다. 단건·명령이라 검색·필터·정렬·페이지·집계·내보내기는 없다. 선택지는 아래의 현행 로컬 사전을 사용한다.

| 공통 위치·필드 | wire 타입·필수 조건 | 검증·소비 |
| --- | --- | --- |
| path workspaceId | 05 제외 필수 UUID 문자열 | NAV에서 확인한 현재 공간 W. body에 반복하지 않는다 |
| header Authorization, X-Workspace-Membership, X-Membership-Revision | 05 제외 각각 필수. Bearer App access, UUID 문자열, 0~2147483647 십진 정수 문자열 | 각각 한 번. 활성 User·세션·기기·loginVersion과 W의 현재 JOINED 소속·계정·판본·역할 확인. 변경은 O, 내부 읽기는 W와 해당 화면 허용 조건을 함께 검사 |
| header Idempotency-Key | 02·03·04·07 필수 UUID v4 문자열 한 개 | FE가 변경 의도마다 발급한다. 07 목의 requestId에 대응하고 HTTP 추적 ID와 분리한다. 조회에는 사용하지 않는다 |
| header X-Company-Result | 01·06만 선택, 단일 문자열 | [명령 결과 확인](#company-result) 전용. 그 밖의 요청에는 금지 |
| header X-Request-Id | 선택 UUID 문자열 | C03·09에 따라 안전한 값만 채택하고 없거나 신뢰할 수 없으면 서버가 새로 발급한다. 응답에서 못 읽어도 업무를 재실행하지 않는다 |
| query, cookie | 전부 없음 | GET 요청은 `Body: 없음`, 요청 본문을 JSON으로 파싱하지 않는다. 05는 App·관리자·제한 자격·소속 헤더 없이 P로만 읽는다. 쿠키 발급/변경/삭제 없음 |
| body | 02·03·04·07만 application/json 객체 | 명시한 키 외에는 금지. 판본은 JSON 정수 0..2147483647, ID는 UUID 문자열, 여부는 true/false다. 0과 false를 누락으로 보지 않는다. 배열은 명시한 곳만 허용 |

- C02와 [역할표](NAV_API.md#work-rights)를 적용한다. 일반 Owner가 저장한다. 현행 목의 비초대 멤버 읽기는 해당 기능에서 허용한 부분에 한정한다. 이 표기로 새 서버 역할을 만들지 않는다. 확인되지 않은 기존 ADMIN/MEMBER 매핑은 Q-003에서 확인하기 전 거절한다. 초대 Partner·Collaborator는 회사/브랜드/고객 포털 관리 영역에 들어갈 수 없다. 플랫폼 ADMIN·과거 Actor·미확인 가입·challenge·refresh·접수증·파일 ID는 권한이 아니다. 공간 설정에는 프로젝트 ID를 받지 않는다. 프로젝트 문서에 복사/열람할 때 해당 업무가 프로젝트와 하위 대상까지 검사한다. 현재 역할 매핑 미확정은 409 STATE_CONFLICT다.
- 일반 가입을 완료한 뒤 contactId의 담당자가 떠났거나 현재 표시를 허용할 수 없으면 contactId와 contactName은 모두 null이다. 이때 담당 권한을 추정하거나 이름을 새 담당자 값으로 덮어쓰지 않는다. 01은 비초대 일반 문맥의 회사 상세 읽기, 06은 포털 설정 읽기, 02~04·07과 명령 결과 확인은 해당 동작을 허용한 현재 Owner만 가능하다. 일반 멤버를 Owner로 간주하지 않는다. 01의 미완료 판정·02 결과 증명 조회와 02의 **신규 실행**에는 일반 초기 Owner 근거까지 필요하다. 완료 후 회사 조회는 일반 읽기 권한으로 재판정한다. 업무상 읽기가 허용되어도 타 계정의 제안 이메일과 설문을 내려주지 않는다.
- middleware에서 요청 ID를 주고 전용 파서에서 중복 JSON 키·오염된 원시 헤더를 변환 전 거절한다. 보호 경로 AuthGuard/resolver, 05 공개 경계, ValidationPipe 및 ParseUUIDPipe, 필드 없는 query/body는 unknown과 EmptyRequestPipe, controller → use case 순으로 역할을 나눈다. 요청 DTO의 허용 키·중첩 객체·선택 분기는 원형으로 검사한다. 자동 숫자·boolean 변환, 배열 감싸기, 미지정 키 제거 후 통과를 금지한다. 별도 허용 외 누락·null·공백·빈 값·추가 필드·잘못된 타입은 400이다. 문자열 길이는 원문 UTF-16 코드 단위로 재며 손상된 유니코드·NUL은 거절한다. 05의 slug에는 UUID pipe를 적용하지 않는다. guard에서 거절하면 업무 조회·쓰기로 진행하지 않는다. 회사·포털 편집과 초기 처리 모두 App access만 사용하며 refresh 쿠키·X-Auth-Context·재인증 proof는 받지 않는다. 프레임워크가 중복 키를 소실하기 전의 본문 검사와 파싱 실패·라우팅 실패의 안전한 오류 처리는 구현 인계 조건이다. 담당자 이름·회사명·주소·slug 등은 화면에서 텍스트로 렌더링한다. 입력 원문을 HTML·스타일·임의 URL로 해석하지 않는다.
- TLS와 credentials omit을 사용한다. 변경은 User 허용 Origin과 JSON·필수 헤더를 검사하며 누락/불일치는 거절한다. 단순 폼 전송·ambient 인증은 받지 않는다. 동일 출처 GET에서 Origin 누락은 허용하되 그 자체를 자격으로 쓰지 않는다. Origin이 있으면 허용 목록을 검사한다. USER_WEB_ORIGIN과 ADMIN_WEB_ORIGIN을 함께 등록하는 기존 구성에서 User용 요청을 분리한다. 교차 출처는 명시 허용 목록, preflight는 요청 method·Content-Type 및 위 헤더 허용만 확인한다. 본 요청의 인가 검사는 따로 수행한다. 기존 BE CORS 설정만으로 지원을 단정하지 않는다. X-Company-Result도 교차 출처 사전 검사에 명시하고 프록시·분석·일반 로그에서 제외한다. 05와 공개 로고 요청은 공개 페이지의 허용된 출처만 적용하며 앱의 자동 bearer 주입·401 갱신 루프에서 제외한다.
- 애플리케이션 성공·오류는 application/json, X-Content-Type-Options: nosniff, X-Request-Id·Cache-Control: no-store, 교차 출처는 Vary: Origin과 Access-Control-Expose-Headers: X-Request-Id를 적용한다. 공유 캐시·304로 이전 공개 설정을 재사용하지 않는다. 05를 제외한 예시만 아래 공통 자격 헤더를 상속한다. 예시의 W는 `11111111-1111-4111-8111-111111111111`, 소속은 `22222222-2222-4222-8222-222222222222`, 소속 판본은 `3`이다. 예시 경로의 `:workspaceId`는 W로 치환한다.

```http
Authorization: Bearer <App access>
X-Workspace-Membership: 22222222-2222-4222-8222-222222222222
X-Membership-Revision: 3
```

변경 요청에만 Content-Type: application/json과 `Idempotency-Key: 99999999-9999-4999-8999-999999999999` 같은 새 값을 보낸다. 각 예시는 독립된 명령이다. 성공 응답에는 본문이 있다. 분기별 정의에 있는 키는 null이어도 반환하며 다른 분기 키는 넣지 않는다.

<a id="company-write"></a>
### 명령 결과와 파일 공통 처리

1. 02~04·07은 [두 확정 구간](../DB-SCHEMA/COMPANY.md#atomic)의 T다. 같은 의도는 실행 환경·계정·W·처리 소속·API·대상(02는 공간의 회사 생성, 03/04는 그 공간의 유일 회사, 07은 그 공간의 유일 포털이며 settingsId는 별도 입력 비교)·키로 묶는다. 접두어와 길이를 분리한 결정적 직렬화로 입력 지문에 전체 유효 body와 조건부 키의 존재·명시적 null·원 판본·필드·파일 ID를 포함한다. 객체 키 순서는 무시하고 배열 순서는 유지한다. UUID는 같은 바이트, 문자열은 개별 정규화 규칙을 적용한다. 공란 이름은 Owner 대체 지시로 비교한다. 자격·추적 헤더·현재 조회값은 제외한다. 다른 입력은 409, 다른 키는 새 명령이다.
   - 소속 ID는 의도에 결합한다. 최초 T1에서 소속 기대 판본을 확인한다. 소속 판본은 입력 지문에서 제외하며 조회·신규 실행·BOUND 재개에서 최신 값과 대조한다. 저장 중 판본이 바뀌면 새 소속 판본을 자동 대입하지 않고 권한·초안을 재확인한다. 동일 변경 요청의 APPLIED 재생만 이전 요청 헤더의 기대 판본 차이를 허용한다. 이때도 현재 소속과 Owner 권한을 다시 확인한다. 01·06에서 결과를 확인할 때는 현재 소속 판본을 반드시 보낸다. 회수·재가입한 다른 소속으로 재생할 수 없다. 최신 M 판을 받더라도 원 BOUND 실행에는 최초 M 판·같은 sessionId와 loginVersion까지 필요하다. 정상 refresh는 허용한다. 재로그인·역할 회복은 현재 허용된 동일 주체의 결과 확인만 가능하다. 권한 유효·실행 문맥 불일치는 409 STATE_CONFLICT다.
2. 현재 접근과 원 결과 조회권 → 입력 결합·완료 여부 → 새 실행만 대상·상태·판본 검사 순이다. 같은 명령의 당시 성공 status와 결과 ID·판본, 02의 완료 상수만 재현한다. 저장 후 **전체 Company/PortalSettings를 반환하던 4단계 후보를 최소 결과로 변경**했다. 당시 개인정보·파일을 영수증에 저장하거나 과거 응답이 새 편집본을 덮는 문제를 피한다. 현재 호출은 목이다. 실연동 전 hook과 adapter를 함께 전환해 명령 결과를 먼저 기록하고 01/06을 다시 읽어 기존 store의 전체 저장 결과 역할을 채운다. 최소 응답을 그대로 목 Company나 PortalSettings로 캐스팅하지 않는다. GET이 실패하면 확정 안내와 조회 재시도를 분리한다.
3. 03·04는 COMPANY_LOGO와 01의 회사 id, 07은 PORTAL_HEADER와 06의 settingsId를 [ASSET-01](ASSET_API.md#api-asset-01)에 결합한다. PNG/JPEG/WebP 한 장, 1~2,097,152바이트. 선택 시 FE가 판독하고 bitmap을 닫는다. 서버가 실제 형식·안전성을 검사한다. 교체만 새 수신, 유지 시 현재 슬롯의 assetId, 제거 시 null이다. 같은 이름·크기는 동일 파일 근거가 아니다. ASSET-02는 저장된 refId와 assetId를 함께 확인하며 내부 member 요청만 workspaceId를 query로 받는다. 임시 미리보기와 수신 성공은 업무 확정이 아니다. 실파일 조회는 [ASSET-02](ASSET_API.md#api-asset-02)의 member/public/stage 자격을 구분한다.
   - 5-6의 두 용도는 모두 이미 존재하는 대상이다. file과 meta(purpose·workspaceId·targetId·displayName)를 보낸다. displayName은 5-5의 안전한 basename이며 공개 응답에는 보내지 않는다. draftId·자식·프로젝트·공개 제출 문맥과 업무의 X-Asset-Draft는 쓰지 않는다. 교체 파일은 명시 저장에서 ASSET-01 성공 후에만 03/04/07로 넘긴다. 현재 로고·헤더가 있는 편집기의 초기값은 저장된 AssetRef다. 기존 유지·새 File·명시 제거·원래 없음의 네 경우를 구분한다. 로딩 오류를 null로 직렬화하지 않는다. 편집 원본과 달리 표시 전용인 06의 회사 로고는 displayName=null이다. 내부 바이트 조회는 현재 화면의 표시권으로 수행하고 공개 결과로 우회하지 않는다.
4. 응답 유실·파싱 실패·이탈은 commit 불명으로 취급한다. 원 키가 있으면 아래의 읽기 전용 확인을 먼저 하며 새 수신·새 설문·다른 명령을 자동 생성하지 않는다. 같은 의도라도 원 자격이 사라지면 재생하지 않는다. 접수 기록이 없을 때도 동일 명령 재전송은 실제 쓰기가 될 수 있어 명시한 저장 재시도에서만 허용한다. 취소 뒤에는 GET만 사용한다. 다른 의도나 입력으로 옛 저장의 결과를 확인하지 않는다. 이미 성공한 저장은 파일 만료·새 판본 검사보다 먼저 복구한다. 영수증의 판본보다 낮은 GET은 폐기하고 더 높으면 후속 변경으로 표시한다.
5. [업무 결과와 변경 증거](../DB-SCHEMA/COMPANY.md#command)를 같은 T에서 확정한다. 파일 저장소는 수신·정리 단계가 소유한다. 네 변경은 실제 메일/초대/공개 배포 호출이나 별도 outbox가 없다. 외부 효과 재시도 정책은 없음이다. Asset 수신·처리권 불명은 [저장소 대사](../DB-SCHEMA/ASSET.md#lifecycle)로 인계한다. 각 API에는 [오류·관측·FE 복구](#company-errors)를 함께 적용한다.

<a id="company-result"></a>
### 01·06의 선택적 명령 결과 확인

목은 요청 중단 시 store의 쓰기 전 검사를 기대한다. live에서 GET의 현재값 비교만으로는 같은 값 저장·다른 탭의 후속 변경·취소한 요청의 뒤늦은 확정을 판별할 수 없다. 재전송과 분리해 기존 두 GET에서만 원 결과를 확인한다.

| 요청/응답 | 필드·형식 | 조건 |
| --- | --- | --- |
| X-Company-Result | `SETUP.<key>`, `DETAILS.<key>`, `BRAND.<key>` 중 하나는 01, `PORTAL.<key>`는 06 | 대문자 작업명, 점 한 개, 원 명령 UUID v4. 공백·배열·중복·다른 작업은 400. 원 요청 body와 Idempotency-Key는 전송하지 않는다 |
| 응답 command | 헤더 있을 때만 {state:string,result:object 또는 null} 필수 | 01의 company 또는 06 전체 현재값과 같은 조회 시점의 별도 결과다. 해당 키만으로 권한을 얻지 않는다 |
| state, result | applied면 02/03/04/07의 최초 성공 본문, 나머지는 null | bound는 마감 전 미확정, closed는 미적용 종결 또는 실행 마감으로 신규 실행 불가, unavailable은 미관측·다른 귀속·조회 기한 경과를 합친다. 대기 중인 T2의 확정 가능성이 있으면 closed로 단정하지 않는다 |

- **읽기 전용 R**. 유효한 App·공간·현재 판본·동일 Owner의 해당 결과 조회권을 먼저 검사한다. 해당 변경의 입력 지문은 GET의 조회 요건이 아니다. POST·PUT·PATCH 재생에서는 원 입력의 지문까지 일치해야 한다. 02 결과는 최초 Owner 근거도 검사한다. 같은 환경·계정·공간·소속·작업·키에서만 찾는다. 07의 대상은 해당 공간의 동일 포털이고 02~04의 적용 결과도 현재 회사와 ID가 같아야 한다. 이력·현재 대상 모순은 STATE_CONFLICT로 중단한다. 다른 소속의 이력 존재를 드러내지 않는다. 최신 상태 재확인 실패는 READ_FAILED 또는 접근 거절이다. 조회로 결합·실행·취소·기한 연장·파일 재연결을 하지 않는다.
- **복구**. 원 키는 같은 문맥의 진행 중 시도에만 유지한다. 200 applied면 당시 결과와 현재 표시를 나누고 명령을 반복하지 않는다. bound면 대기 후 조회하거나 유효한 원 입력·권한으로 사용자가 같은 저장을 재시도한다. closed면 최신값에서 새 편집을 결정한다. unavailable에는 지연 도착도 포함된다. 키 유실·불명은 최신값을 읽어도 이전 성공/실패로 단정하거나 자동 재실행하지 않는다. 원 의도·접수 대사로 판단할 수 없으면 결과 판정을 보류한다(Q-005·026). 원 입력은 일반 캐시에 저장하지 않는다.
- 결과 확인은 화면의 일반 조회와 캐시·요청 병합을 분리한다. 원 키를 URL·query key·일반 저장소에 쓰지 않는다. 동일 화면에서 동시에 확인하는 시도는 각각의 요청 세대와 내부 시도 핸들로 식별한다.

```http
GET /api/workspaces/:workspaceId/company HTTP/1.1
X-Company-Result: SETUP.99999999-9999-4999-8999-999999999999
```
```json
{"company":null,"command":{"state":"bound","result":null}}
```

```http
GET /api/workspaces/:workspaceId/portal-settings HTTP/1.1
X-Company-Result: PORTAL.99999999-9999-4999-8999-999999999999
```
```json
{"settingsId":"77777777-7777-4777-8777-777777777777","revision":2,"enabled":false,"bonsaiBranding":true,"headerAssetRef":null,"currentCompanyBrand":{"companyId":"33333333-3333-4333-8333-333333333333","settingsRevision":0,"brandingRevision":0,"logo":null,"color":"#22AD01","font":null},"command":{"state":"applied","result":{"settingsId":"77777777-7777-4777-8777-777777777777","revision":1}}}
```

### 공용 값과 응답 필드

| DTO 필드 | 타입·필수/NULL·예시 | 원본·용도 |
| --- | --- | --- |
| CompanyWriteResult.companyId | ID | 02·03·04에서 확정한 회사. 공간 ID와 구분 |
| CompanyWriteResult.settingsRevision, brandingRevision | 각각 판본 | 그 명령 직후의 두 판본. 최신 상태 조회를 대신하지 않는다 |
| Address.line1, line2, city, postal, region | 전부 string, 각각 0..240, 부분 빈 문자열 허용 | 주소 두 줄·도시·우편번호·지역 순. [03](#api-settings-03) 규칙 적용. postal은 숫자로 변환하지 않는다 |
| BrandDefaults.header | string, none / abstract / plant | 이미지 없음·추상·식물 선택. 미리보기와 새 문서 초기값 |
| BrandDefaults.logoSize, font, color, whiteLabel | 각각 string small-square, null 고정, string #22AD01, string bonsai | 현재 지원 조합 전체. font 키 누락 금지. 유료 기능·서체·색·라벨 권한을 추론하지 않는다 |
| AssetRef / PublicAssetRef | [5-5 필드·타입](ASSET_API.md#consumers) 그대로 | 표시 가능한 파일이 없으면 해당 참조 필드 전체 null. 공개 로고는 displayName도 null, 다운로드 주소와 저장 위치는 반환하지 않는다 |
| 02 onboardingCompleted | boolean true | 회사 생성·완료 commit의 상수. 재생해도 동일 |
| 07 settingsId, revision | ID, 판본 | 그 포털의 확정 ID·판본. 응답과 06의 대상이 다르면 적용 금지 |

<a id="api-settings-01"></a>
## API-SETTINGS-01 — 회사·브랜딩 설정 읽기

- **연결 요구·관계:** [REQ-SET-001](../../FUNCTIONAL_SPEC.md#fn-req-set-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-001) · [REQ-SET-002](../../FUNCTIONAL_SPEC.md#fn-req-set-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-002) · [REQ-SET-003](../../FUNCTIONAL_SPEC.md#fn-req-set-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-003) · [REQ-AUTH-007](../../FUNCTIONAL_SPEC.md#fn-req-auth-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-007) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)
- **신규 GET /api/workspaces/:workspaceId/company** · SettingsCompanyRequest = W 공통 경로·헤더(선택 결과 확인 포함). 일반 초기 Owner의 /onboarding 진입·완료 확인, /app의 회사 상세 창, /app/settings/company·branding 편집/폐기·재조회에 사용한다. 회사 상세 보기 권한을 확인한다. 공개 페이지는 05만 쓴다.
- **SettingsCompanyResponse · 200**. 필수 company는 아래 객체 또는 null. R에서 유효한 일반 초기 Owner의 미완료만 null이다. 회사가 있어야 하는데 이행 근거가 없거나 포털과 관계가 깨졌으면 STATE_CONFLICT, 내부 조회 장애는 READ_FAILED다. 초대·무소속·타 공간에 null을 반환해 온보딩을 시작시키지 않는다.

| company 안의 필수 키 | 타입·출처 |
| --- | --- |
| id, workspaceId | ID 두 개. WorkspaceCompany와 대상 공간. 일치하지 않는 응답은 폐기 |
| setupComplete, detailsComplete | true 고정, boolean. 완료 시각 두 개로 계산. 세부 완료가 초기 설문·팀 초대 여부를 바꾸지 않는다 |
| name, country, currency, address | 첫 셋은 string, 마지막은 Address 또는 null. 현재값과 03 사전 사용 |
| contactId, contactName | 둘 다 필수 키. 허용한 담당자는 계정 ID와 현재 이름 string 또는 null, 비표시·회수 시 둘 다 null. 이름이 없으면 —. 편집·타 계정 조회·이메일 대체 금지 |
| publicProfile, slug, logo | boolean, string, AssetRef 또는 null. 현재 주소와 회사 LOGO만 |
| settingsRevision, brandingRevision, branding | 판본 두 개와 BrandDefaults. 화면은 회사와 브랜드 기준본을 구분한다 |

설문·초대 제안 주소는 응답 키가 아니다. 편집에 쓰이지 않는 industry·businessType·revenue·purposes·teamEmails(목 invites)는 내부에 한정한다. 미완료 입력은 같은 방문의 초안으로 유지한다.

```http
GET /api/workspaces/:workspaceId/company HTTP/1.1
```

```json
{"company":{"id":"33333333-3333-4333-8333-333333333333","workspaceId":"11111111-1111-4111-8111-111111111111","setupComplete":true,"detailsComplete":false,"name":"Studio","country":"Malaysia","currency":"MYR","address":null,"contactId":"44444444-4444-4444-8444-444444444444","contactName":"Lee","publicProfile":true,"slug":"c-0123456789abcdef0123456789abcdef","logo":null,"settingsRevision":0,"brandingRevision":0,"branding":{"header":"none","logoSize":"small-square","font":null,"color":"#22AD01","whiteLabel":"bonsai"}}}
```

R은 회사 → 현재 허용한 담당자·로고를 읽는다. 담당자 표시가 허용되나 조회 자체가 실패하면 null로 가리지 않는다. 실패 시 편집을 시작하지 않고 같은 W로 재조회한다. 다른 탭이 03을 완료하면 미저장 입력을 유지한 채 새 판본과 충돌을 표시한다. 완료 체크만 필요한 대시보드와 NAV에는 전체 DTO를 전달하지 않는다. live adapter는 설문 속성을 요구하는 목 Company 전체를 합성하지 않는다. 비활성 담당자 선택은 contactName을 사용하고 account ID를 별도 조회 자격으로 쓰지 않는다. 01.company.id를 editor의 companyId로 사용하고 목의 `company-`+workspaceId 생성 방식을 폐기한다. 01의 회사가 없는 정상 예시는 `{"company":null}`이다.

<a id="api-settings-02"></a>
## API-SETTINGS-02 — 회사 초기 설정 완료

- **연결 요구·관계:** [REQ-AUTH-007](../../FUNCTIONAL_SPEC.md#fn-req-auth-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-auth-007)
- **신규 POST /api/workspaces/:workspaceId/company/onboarding** · 일반 가입으로 확보한 초기 공간의 현재 O만 마지막 단계에서 호출한다. SettingsOnboardingRequest의 아래 키는 전부 필수다. 배열을 제외한 값은 string이다. 화면 선택지보다 넓은 목 store의 진릿값 검사를 서버 허용값으로 쓰지 않는다.
- **SettingsOnboardingResponse · 201** = CompanyWriteResult + onboardingCompleted:true. 사용자·작업공간·소속·초대·로그인 세션을 생성하거나 갱신하지 않는다.

| 단계·키 | 입력과 저장 규칙 |
| --- | --- |
| 0 industry, companyName, country | industry는 Accounting / Auditing, Acting, Analytics, Animation, Architecture, Art Direction, Dentist, Design, Digital Marketing, E-Commerce, Engineering, Esports 중 정확히 하나. 이름은 원문 1..120, trim 후 비공백을 name에 저장. 현재 국가는 Malaysia |
| 1 businessType, currency, revenue | Registered / Incorporated Business 또는 Unregistered Business, MYR, RM0 - RM50,000. 매출은 단일 문자열이다 |
| 3 teamEmails | 정확히 세 칸의 string[], 각 0..256. 공란 허용. trim 후 소문자로 `^[^\s@]+@[^\s@]+\.[^\s@]+$`와 길이 확인, 형식 오류 우선, 이후 중복된 칸을 거절한다. 공란은 제거하고 순서 보존. TEAM-02나 메일 발송 없음 |
| 4 purposes | 서로 다른 string 1..7개 배열. Client billing(초깃값), Client and lead management, Time tracking and reporting, Bookkeeping and banking, Project and task management, Contractor management, Other 중 선택 |

```json
{"industry":"Design","companyName":" Studio ","country":"Malaysia","businessType":"Unregistered Business","currency":"MYR","revenue":"RM0 - RM50,000","teamEmails":["","",""],"purposes":["Client billing"]}
```

```json
{"companyId":"33333333-3333-4333-8333-333333333333","settingsRevision":0,"brandingRevision":0,"onboardingCompleted":true}
```

1. AUTH-02/09 일반 가입, AUTH-04 일반 가입 또는 재로그인·추가 인증 뒤 NAV-01의 required와 01의 미완료를 확인한다. step·furthest·인사 이름·복귀 경로는 FE 전용이다. 현재 순서는 **0 → 1 → 3 → 4**, 뒤로 3 → 1. URL step은 도달 가능·첫 오류 범위 안에서만 복원하고 미사용 2를 건너뛴다. 실제 useOnboarding은 0..4 한 자리만 해석하고 furthest와 최초 오류 단계 중 앞선 곳까지 제한한 뒤 2이면 3으로 보정한다. step 없는 POP은 0, 그 외 잘못된 입력은 보관한 단계부터 보정한다. 업종 선택 전 숨긴 이름도 임의로 비우지 않는다. 같은 문서의 같은 계정·공간 초안만 재사용한다. 로그아웃·초기화·문맥 교체 때 격리/폐기하고 새 문서에서는 저장된 완료 여부부터 확인한다. 단계별 서버 저장은 없다.
2. T에서 초기 근거·현재 Owner·회사 부재를 다시 확인한 뒤 WorkspaceCompany(담당자=요청 계정, 주소·로고 없음, 세부 미완료, 기본 브랜드, 공개 초기값과 독립 slug는 [DB 사전](../DB-SCHEMA/COMPANY.md#company) 참조)와 PortalSettings 및 명령 결과를 공동 확정한다. 생성 충돌은 원 명령만 재생, 다른 의도는 STATE_CONFLICT 후 01로 확인한다. 중간 실패는 미완료 그대로다. 다른 창에서 만든 회사 위에 이 설문을 덮어쓰지 않는다.
3. FE는 포커스를 첫 오류 단계로 옮긴다. 성공하면 같은 W의 01·NAV를 최신화하고 안전한 returnTo로 replace한다. /app에는 setupJustCompleted를 일회 전달한다. 이미 설정 완료인 로그인은 유효한 공개 선택이 있으면 /auth/continue로 간다. 이번에 설정을 마친 경우에는 returnTo가 우선이다. 같은 계정·공간·방문 세대의 공개 선택은 대시보드의 명시적 링크에서만 다시 열며 URL에 넣지 않는다. 새로고침으로 인계 원본이 사라지면 만들지 않는다. 인증 직후 수락 전 일반 미완료 설정과 **TEAM-04 수락 직후 명시한 초대 공간**을 구분한다. 후자는 그 공간의 NAV-01이 허용한 첫 선택 프로젝트 또는 /app/projects로 진입하며 02를 실행하지 않는다. 완료 후 조회 실패·이탈은 완료 확인부터 재개한다.

<a id="api-settings-03"></a>
## API-SETTINGS-03 — 회사 세부·로고·공개 주소 저장

- **연결 요구·관계:** [REQ-SET-001](../../FUNCTIONAL_SPEC.md#fn-req-set-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-001) · [REQ-SET-003](../../FUNCTIONAL_SPEC.md#fn-req-set-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-003) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)
- **신규 PUT /api/workspaces/:workspaceId/company/settings** · O의 회사 설정 또는 대시보드 상세 창 명시 저장. SettingsCompanysaveRequest는 아래 전부 필수다. 부분 PATCH로 해석하지 않는다.
- **SettingsCompanysaveResponse · 200** = CompanyWriteResult. 03은 settingsRevision만 비교·증가시키며 같은 값 저장도 +1이다. 최초 detailsComplete를 true로 바꾼다. 연락 계정·초기 응답·브랜드·공간명과 기존 업무 금액은 건드리지 않는다.

| 키 | 타입과 의미 |
| --- | --- |
| expectedSettingsRevision, name | 판본과 원문 0..120 string. trim 후 공란이면 저장 시점 요청 Owner 계정 이름으로 대체한다. 기존 담당자나 로그인 주소로 채우지 않는다. 현재 요청자 표시 원본도 같은 잠금에서 확인한다. 대체할 이름이 없거나 공백·120자 초과 등 유효하지 않으면 STATE_CONFLICT 후 직접 입력 |
| country, currency | string 둘. Malaysia / Singapore / South Korea / United States, MYR / USD / SGD / KRW 중 각각 선택. 자동 국가 연동·환산 없음 |
| address | Address 또는 null. 다섯 칸 모두 trim 후 공란이면 null, 하나라도 있으면 부분 원문과 빈 칸 보존. line1, line2는 DB addressLine1, addressLine2에 대응 |
| logoAssetId | 현재 로고 ID 유지, 새 수신 ID로 교체, null로 제거. 다른 회사·다른 용도·종료된 참조로의 교체는 거절 |
| publicProfile, slug | boolean과 1..60 string. 비활성도 `^[a-z0-9]+(?:-[a-z0-9]+)*$` 전체 일치, 자동 trim·소문자화 없음. 전 공간 주소 중복 시 한쪽만 성공 |

```json
{"expectedSettingsRevision":0,"name":"Studio","country":"South Korea","currency":"KRW","address":{"line1":"A","line2":"","city":"Seoul","postal":"01234","region":""},"logoAssetId":null,"publicProfile":false,"slug":"studio-a"}
```

```json
{"companyId":"33333333-3333-4333-8333-333333333333","settingsRevision":1,"brandingRevision":0}
```

- 주소 편집 안의 저장은 국가·통화까지 부모 초안에만 적용한다. 편집 중 상위 선택이 바뀌면 바뀐 선택만 동기화하고 입력한 주소는 보존한다. 국가 코드는 요약 표시용이다. 취소는 해당 임시 편집을 버린다. 회사 상세 창은 보이지 않는 필드도 **연 시점 01의 기준본**에서 가져온다. 현행 일부 입력을 지원하기 위해 필요한 adapter다. slug·통화 등을 초기값으로 재설정하거나 남의 변경에 내 값만 자동 병합하지 않는다.
- T에서 회사와 주소 점유·파일 연결을 다시 검증하고 설정·공개 여부·참조를 함께 확정한다. 로고 연결 실패나 slug 경합은 옛 회사·파일·공개 주소를 보존한다. 성공 후 01·NAV의 회사 요약·대시보드 완료 표시·관련 포털·구/신 공개 표시를 무효화하고 재조회한다. 상세 창 성공은 체크 상태와 초점을 복구한다. 다음 팀/예약 안내는 실제 팀 초대 상태를 사용하고 초기 이메일 제안을 사용하지 않는다. 대시보드는 03 확정 후 해당 창이 여전히 유효할 때만 한 번 닫고 안내 제목에 초점을 돌린다. NAV-03의 회사 완료 요약과 TEAM-01의 setup 결과를 따로 최신화한다. Owner 외 pending(미만료) 또는 joined가 있으면 예약, 없으면 팀 단계다. 팀 조회 중·실패를 미초대로 확정하지 않는다. 이때 목의 teamInvited=false와 달리 라이브는 안내 선택을 보류하고 해당 조회만 다시 한다.

<a id="api-settings-04"></a>
## API-SETTINGS-04 — 문서 브랜드 기본값·선택 로고 저장

- **연결 요구·관계:** [REQ-SET-002](../../FUNCTIONAL_SPEC.md#fn-req-set-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-002)
- **신규 PUT /api/workspaces/:workspaceId/company/branding** · O의 문서 기본값 화면 저장. SettingsBrandingRequest는 아래 분기를 사용한다.
- **SettingsBrandingResponse · 200** = CompanyWriteResult. 표본 청구 미리보기, 취소와 지원하지 않는 왕관 옵션은 쓰지 않는다. 현재 hook이 넘기는 File·companyRevision을 그대로 직렬화하지 않는다. 로고 무변경은 원래 참조 유지, 교체·제거 후 기존 저장 참조 또는 원래 없음으로 되돌렸으면 false다. 목은 File 참조를 비교한다. live는 기존 refId와 assetId로 유지 여부를 추적하며 새로 선택한 File은 같은 이름·내용이어도 새 입력이다.

| body 키 | 타입·필수성 | 입력 의미 |
| --- | --- | --- |
| expectedBrandingRevision, defaults | 판본과 BrandDefaults 전체 필수 | 01에서 연 브랜드 판본과 새 선택. 고정값 변조·누락 금지 |
| logoChanged | boolean 필수 | 원래 파일 참조 대비 변경 의사 |
| logoAssetId, expectedSettingsRevision | true일 때 둘 다 필수, false일 때 둘 다 금지 | 새 수신 ID 또는 제거 null, 01의 회사 판본. true이면 회사 저장과 함께 충돌 검사 |

```json
{"expectedBrandingRevision":0,"defaults":{"header":"plant","logoSize":"small-square","font":null,"color":"#22AD01","whiteLabel":"bonsai"},"logoChanged":true,"logoAssetId":"55555555-5555-4555-8555-555555555555","expectedSettingsRevision":1}
```

```json
{"companyId":"33333333-3333-4333-8333-333333333333","settingsRevision":2,"brandingRevision":1}
```

- T에서 현재 brandingRevision과, true일 때만 settingsRevision을 검사한다. true인데 현재와 같으면 VALIDATION_FAILED. 브랜드만이면 03이 바꾼 로고를 포함한 최신 회사를 유지하고 brandingRevision만 +1한다. true는 두 판본 +1과 LOGO 교체를 함께 확정한다. 실패 시 둘 다 유지한다. detailsComplete는 바꾸지 않는다. 예를 들어 `{"expectedBrandingRevision":0,"defaults":{"header":"abstract","logoSize":"small-square","font":null,"color":"#22AD01","whiteLabel":"bonsai"},"logoChanged":false}`는 회사 판본이 1이면 `{"companyId":"33333333-3333-4333-8333-333333333333","settingsRevision":1,"brandingRevision":1}`이다. 03이 먼저 +1했다면 그 최신 회사 판본을 반환한다.
- 성공 후 01·06·해당 공개 로고를 갱신한다. 내부 portalOrigin은 현재 허용 경로만 복원한다. 문서 생성과 경합하면 [업무별 관찰·확정 시점](../DB-SCHEMA/COMPANY.md#snapshot)을 적용한다. 로고가 바뀌면 열린 대시보드 상세 등 기존 판본을 쓰는 편집기도 충돌 대상으로 표시한다. 이전 문서에 새 기본값을 재주입하지 않는다.

<a id="api-settings-05"></a>
## API-SETTINGS-05 — 공개 회사 프로필 조회

- **연결 요구·관계:** [REQ-SET-003](../../FUNCTIONAL_SPEC.md#fn-req-set-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-003)
- **신규 GET /api/public/companies/:slug** · P. /u/:slug 직접 진입·저장본 보기 전용. SettingsPubliccompanyRequest는 path slug 한 구간(03 문법), 별도 query/body 없음. 1회 디코딩 후 전체 일치로 조회한다. 내부 설정을 먼저 받아 숨기지 않는다.
- **SettingsPubliccompanyResponse · 200**. 비활성 안내와 없는 주소 안내를 구분하는 publicCompany·공개 화면을 보존한다. 틀린 형식·미등록·변경 후 아직 재할당되지 않은 구 주소는 동일 404 NOT_FOUND. 주소의 사용 여부 구분은 가능하므로 실제 공개 전 Q-020·026에서 노출·제한 기준을 확인한다.

| 필드 | 타입·분기 | 원본 |
| --- | --- | --- |
| path slug | 필수 string | 03 주소 문법 |
| 응답 enabled | 필수 boolean | 현재 공개 설정. false는 이 키만 보낸다 |
| 응답 name, country, publicLogoRef | true일 때만 필수 string, string, PublicAssetRef 또는 null | 현재 회사와 허용 로고. 없음은 null |

```http
GET /api/public/companies/studio-a HTTP/1.1
```

```json
{"enabled":true,"name":"Studio","country":"South Korea","publicLogoRef":{"assetId":"55555555-5555-4555-8555-555555555555","refId":"66666666-6666-4666-8666-666666666666","displayName":null}}
```

```json
{"enabled":false}
```

1. R에서 현재 점유자·공개 true와 현재만 허용된 LOGO를 확인한다. 주소 상세·팀·담당자·계정·소속·통화·매출·설문·헤더·내부 회사 ID·공개 URL 원본은 반환하지 않는다. 로고 없음과 원본 조회 실패를 구분한다. 실패는 재조회 안내다. 05의 마지막 짧은 RC에서 현재 slug의 논리 키를 공유 획득하고 매핑 유무·활성·회사 판·로고 참조를 다시 확인한다. 최초 404 후보도 포함한다. 다른 W로 재배정되면 이전 회사의 내용과 새 참조를 섞지 않는다.
2. 현재 FE의 조건은 `draft === baseline`이며 주소 편집·로고 판독·저장도 모두 대기 중이 아니어야 저장된 slug로 이동한다. 편집 후 값만 되돌려도 다른 초안 객체인 동안에는 대화상자에 **기준본**만 보여준다. 이때 05를 호출하거나 미저장 상태를 공개하지 않는다. live도 편집 여부를 값 비교만으로 지우지 않는다. 공개 보기의 companySettingsReturn은 같은 출처의 `/app/settings/company`로 제한하고 복귀 때 현재 W·소속을 재검사한다. 직접 공개 진입은 설정 권한을 얻지 않는다.
3. 비활성·교체 시 기존 공개 ref로 새 바이트를 받지 못하게 ASSET-02에서 다시 확인한다. slug만 바뀌고 현재 공개 로고가 같으면 그 파일의 공개 근거는 남는다. 옛 주소 자동 리다이렉트 없음. 주소 재할당·기존 링크 보호는 Q-005·020 결정 전 실제 개방을 보류한다. 이동·재진입·페이지 복원 시 기존 표시를 내리고 다시 읽는다. 이미 수신한 내용까지 회수했다고 보지 않는다.
4. 공개 허용 전에는 초기 true만으로 05나 ASSET-02 public을 열지 않는다. Q-020·026에서 회사명(저장 Owner 이름 대체 포함)·국가·주소 점유 노출과 로고 원본의 위치·작성자 등 메타데이터 안전성을 확인한다. 조건 미충족 시 실제 개방을 보류한다. 개방 뒤 비활성/미등록 분기는 위 응답을 사용한다. 기존 내부 파일은 자체 권한으로 유지한다. 현재 slug UNIQUE로는 주소 교체 뒤 이전 주소를 예약할 수 없다. [구 주소 정책](../DB-SCHEMA/COMPANY.md#company)이 정해지기 전 운영 주소 교체도 보류한다.
5. 활성·이름·국가·slug·로고가 바뀌면 구/신 경로와 공개 이미지의 기존 조회를 무효화한다. 늦은 응답·실패 시 이전 회사나 로고를 대체 표시하지 않는다.

<a id="api-settings-06"></a>
## API-SETTINGS-06 — 포털 표시 설정·미리보기 자료

- **연결 요구·관계:** [REQ-CLI-006](../../FUNCTIONAL_SPEC.md#fn-req-cli-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-006)
- **신규 GET /api/workspaces/:workspaceId/portal-settings** · W+현재 고객 포털 설정 열람. 고객 메뉴의 포털 탭·내부 미리보기·저장 확인·브랜드 복귀가 사용한다. SettingsPortalRequest = 공통 경로·헤더만(선택 결과 확인 포함). 고객·프리뷰 ID를 대상 선택자로 보내지 않는다.
- **SettingsPortalResponse · 200**. 현재 목의 brand.revision은 brandingRevision이다. 회사 화면에서만 로고를 바꾼 경우도 판별하도록 settingsRevision을 추가한다.

| 응답 키 | 필수 타입 | 원본 |
| --- | --- | --- |
| settingsId, revision | ID, 판본 | PortalSettings 식별과 충돌 검사 |
| enabled, bonsaiBranding | boolean 둘 | 현재 표시 스위치 |
| headerAssetRef | AssetRef 또는 null | 현재 HEADER. 미설정 시 null |
| currentCompanyBrand.companyId, settingsRevision, brandingRevision | 필수 객체 안의 ID와 두 판본 | 현재 WorkspaceCompany. 포털 revision과 독립 |
| currentCompanyBrand.logo, color, font | 같은 객체 안의 AssetRef 또는 null, string, null | 현재 LOGO 또는 없음, 현재 브랜드 고정값 |

```http
GET /api/workspaces/:workspaceId/portal-settings HTTP/1.1
```

```json
{"settingsId":"77777777-7777-4777-8777-777777777777","revision":0,"enabled":false,"bonsaiBranding":true,"headerAssetRef":null,"currentCompanyBrand":{"companyId":"33333333-3333-4333-8333-333333333333","settingsRevision":0,"brandingRevision":0,"logo":null,"color":"#22AD01","font":null}}
```

- R에서 현재 회사·PortalSettings·두 참조를 함께 조회한다. 일반 초기 미완료는 STATE_CONFLICT 후 NAV로 복귀하고, 완료인데 쌍이 없으면 STATE_CONFLICT다. 읽기로 행을 자동 생성하지 않는다. 변경 대기 중 브랜드 갱신은 초안 보존 후 별도 최신화한다. 포털 판본만으로 전체 미리보기의 최신성을 판정하지 않는다. 현재 목 onBrand의 별도 알림과 저장 후 검증 경로를 분리한다.
- client-portal-tab은 portalPreview와 현재 settingsId를 비교한다. 불일치면 노출하지 않는다. 복사 링크도 같은 내부 경로와 권한을 요구한다. 닫을 때 해당 파라미터만 제거하고 허용된 나머지 위치·초점을 복구한다. enabled는 저장된 표시 설정이며 고객 로그인·고객별 공개·청구 열람·유료 권한을 부여하지 않는다. 현재 localUrl의 검색어·hash 복사는 live의 허용 목록이 아니다. 포털 탭과 일치하는 portalPreview 등 내부 복귀에 필요한 값만 재구성한다. clipboard 실패는 링크 복사만 다시 시도한다. 브랜드 편집에서 portalOrigin으로 복귀할 때 같은 계정·W·소속을 확인하고 06을 다시 읽는다.

<a id="api-settings-07"></a>
## API-SETTINGS-07 — 포털 한 필드 저장

- **연결 요구·관계:** [REQ-CLI-006](../../FUNCTIONAL_SPEC.md#fn-req-cli-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-006)
- **신규 PATCH /api/workspaces/:workspaceId/portal-settings** · O. SettingsPortalsaveRequest는 한 명령에 한 필드만 허용한다. 헤더 URL, File 객체, 다른 설정의 자산은 거절한다.

| body 키 | 타입·필수성 | 입력 출처와 의미 |
| --- | --- | --- |
| settingsId, expectedRevision | ID와 판본 필수 | 같은 공간에서 연 06 기준본 |
| field | string 필수 | enabled 활성, bonsaiBranding 브랜드 표시, header 헤더 중 하나 |
| value | 선택 필드에 따른 필수 값 | 앞 두 필드는 boolean, header만 기존/새 헤더 ID 또는 제거 null |

- **SettingsPortalsaveResponse · 200** = settingsId:ID, revision:판본. 두 스위치는 조작마다 한 번, 헤더는 대화상자에서 선택/제거 후 명시 저장한다. 비활성도 헤더·브랜드를 편집할 수 있다. 스위치가 헤더를 제거하거나 문서 whiteLabel을 바꾸지 않는다.

```json
{"settingsId":"77777777-7777-4777-8777-777777777777","expectedRevision":0,"field":"enabled","value":true}
```

```json
{"settingsId":"77777777-7777-4777-8777-777777777777","revision":1}
```

```json
{"settingsId":"77777777-7777-4777-8777-777777777777","expectedRevision":1,"field":"header","value":"88888888-8888-4888-8888-888888888888"}
```

```json
{"settingsId":"77777777-7777-4777-8777-777777777777","revision":2}
```

1. T에서 같은 공간·settingsId·동일 revision을 검사하고 선택 필드 및 필요 시 HEADER 연결만 변경한다. 실제 차이가 있을 때만 +1한다. 같은 값이어도 판본 검사를 생략하지 않는다. 두 탭이 서로 다른 필드를 수정해도 먼저 변경된 판본이 이긴다. 다른 필드는 06을 다시 읽고 사용자가 재선택한다. 두 스위치는 독립 명령이나 판본은 공유한다. 변경 없는 헤더는 FE에서 생략한다. 열린 대화상자의 기준 판본을 외부 갱신 값으로 자동 교체하지 않는다. `{"field":"bonsaiBranding","value":false}`와 `{"field":"header","value":null}` 부분 입력도 각각 새 키와 현재 settingsId·기대 판본을 쓰며 응답은 위와 같다.
2. 판독 중에는 저장하지 않는다. 저장 전 닫기는 초안을 취소한다. 실제 미확정 실패면 기존 참조와 앞서 성공한 스위치를 유지한다. 목은 accept(saved)로 전체 저장본을 먼저 적용하고 다시 읽는다. live는 200 또는 06의 applied로 확인한 명령을 attempt.saved에 대응시켜 고정하고 같은 settingsId의 06만 재시도한다. 최신 기준본이 요청의 판본과 일치하고 반환 판본이 예상과 맞으면 확인한 스위치만 표시할 수 있다. 전체 객체나 새 headerAssetRef를 부분 결과에서 만들지 않는다. 확인 중에는 오래된 미리보기·새 편집을 막고 저장 성공과 조회 실패를 구분해 안내한다. 06이 더 최신이면 현재값을 표시한다. 이전 조회로 새 토글을 덮지 않는다. 헤더가 달라지면 앞선 Object URL을 해제한다.

<a id="company-errors"></a>
### 오류·관측·FE 적용과 후속 확인

[C05](COMMON.md)의 error:string·statusCode:int와 선택 message:string·field:string·retryable:boolean을 사용한다. field는 허용 필드명과 `teamEmails.0`~`teamEmails.2` 형식의 인덱스만 허용한다. FE는 코드로 번역한다. 현재 오류 필터의 원문·목 예외 문자열을 노출하지 않는다. retryable은 같은 조건에서 재시도할 수 있는지에 대한 힌트다.

```json
{"statusCode":409,"error":"REVISION_CONFLICT","message":"저장본이 변경되었습니다. 다시 확인해 주세요.","field":"expectedSettingsRevision","retryable":false}
```

| 범위 | status / error | 안내와 후속 동작 |
| --- | --- | --- |
| 전체 | 400 VALIDATION_FAILED, INVALID_RELATION | 입력과 파일 용도 확인. 형식과 허용 관계만 안내. 05 주소 오류는 404. 수신 자체의 413·415는 ASSET-01 |
| 내부 | 401 AUTH_REQUIRED, SESSION_EXPIRED | 로그인 상태 확인. 갱신은 AUTH-05 규칙, 실패 시 로그인. 다른 세션으로 이전 쓰기 자동 재전송 금지 |
| 내부 | 403 FORBIDDEN, AUTH_ORIGIN_DENIED, InactiveUser, 404 NOT_FOUND | 현재 작업 불가·접근을 확인할 수 없음. Origin 거절·비활성 계정·역할 부족은 각각 해당 403, 숨길 공간·소속·대상·타인 파일은 404. 권한 회수 시 민감 표시 제거 후 NAV 재확인 |
| 05 | 403 AUTH_ORIGIN_DENIED, 404 NOT_FOUND | 출처 거절은 대상 조회 전 중단. 없는 주소는 주소를 찾을 수 없음. 비활성 안내와 분리 |
| 내부 | 409 STATE_CONFLICT, REVISION_CONFLICT | 기존 같은 소속의 기대 판본·03/04/07 업무 판본 불일치는 REVISION_CONFLICT다. 초기 근거·이행·완료 상태·만료된 수신·대체 이름 부재는 STATE_CONFLICT다. 권한 내에서 초안과 기준본을 분리하고 재조회. 03 slug 중복은 409 SLUG_TAKEN, 다른 주소 안내만 제공 |
| 변경 | 415 UNSUPPORTED_MEDIA_TYPE | JSON 이외 형식은 전용 전송 경계에서 거절하고 JSON으로 수정한다. ASSET-01의 바이너리 형식 오류와 분리한다 |
| 변경 | 409 IDEMPOTENCY_MISMATCH, OPERATION_PENDING | 입력을 바꾼 키는 재사용 금지. 진행 중이면 새 명령 없이 대기 후 원 의도 확인. 폐기·비교기한 종료는 STATE_CONFLICT 후 최신 조회 |
| 전체 | 429 RATE_LIMITED, 503 READ_FAILED, 500 INTERNAL_ERROR | 잠시 후 재확인. 미완료·빈 데이터로 간주하지 않는다. 불명확한 변경은 아래의 결과 불명 절차 |
| 변경 | 503 WRITE_FAILED, RESULT_UNKNOWN | 알려진 미확정 실패는 입력 보존 후 같은 명령 재시도 가능 여부 안내. 확정 불명은 원 키·결과 대사 전 성공이나 실패로 표시하지 않는다 |

- 서버 application은 중립 logger port를 사용한다. 이벤트 키는 `onehand.settings.<operation>.<outcome>` 제안. 01~07 순서로 companyRead, onboarding, companySave, brandingSave, publicCompany, portalRead, portalSave를 쓴다. 성공 succeeded(조회 debug, 확정 info), 변경 재생 replayed(info), failed(입력·권한·충돌·제한 warn, 없음 debug, 내부 오류·불명 error)로 분리한다. request ID·경로 템플릿·결과 코드·경과시간과 필요 시 commitState·retryable만 허용한다. 진단 실패로 확정된 쓰기를 실패 처리하지 않는다. 인프라 접근 로그와 분석까지 slug 실경로, 개인정보, 입력·응답·파일명, 자격·쿠키·의도 키·X-Company-Result·외부 원문을 제거한다. FE console 금지.
- User의 page는 진입·복귀, component는 표시·입력, hook은 명령·조회·초점·취소, provider/store는 문맥·기준본·초안, API client와 adapter는 HTTP와 File/DTO/오류 변환을 담당한다. Admin 경로·자격·cache와 분리한다. 목 fixture는 live 이행 자료가 아니다. 요청 중 재클릭과 IME 확정 중 제출을 막고 입력 변경·언어 변경·이탈·unmount 시 진행 요청의 유효성을 갱신한다. 번역 키와 값 분리, 키보드 이동·첫 오류/제목·대화상자 닫기 초점 복귀, 상태/오류 알림을 보존한다.
- app/provider가 모드·허용 네트워크를 선택한다. 잘못된 모드·자동 fallback·이중 저장은 금지한다. User 공통 client만 토큰을 처리한다. 페이지는 feature 공개 진입점에서 조합하고 주소·로고·헤더 component는 부모 callback을 사용한다. 현재 store·hook의 로컬 상태와 live TanStack Query 서버 캐시를 분리한다. 복합 폼은 React Hook Form·Zod 기준으로 0·1·3·4와 중첩 편집·조건부 필드를 검증한다. 패키지 선언이 현재 이 화면의 실연동 근거는 아니다.
- 최초 로딩, 미완료·빈 헤더, 조회 실패, 읽기 전용, 저장 중, commit 확인 후 재조회 중, 성공·부분 실패를 분리한다. 조회 AbortSignal을 adapter까지 전달하고 제출 시 입력·판본·의도를 고정한다. 조회 키에 자격·우편 주소·이메일을 넣지 않는다. 공개 경로 변수는 노출을 제한한 일시 문맥으로만 사용한다. 내부 01/06과 소비 요약·관련 파일 및 변경된 05의 구/신 주소를 무효화한다. 무효화 알림만으로 이미 열린 다른 기기의 내용을 지웠다고 판단하지 않는다. 구독·listener·후속 타이머와 Object URL을 해제하고 로그아웃/회수 시 잔존 화면을 지운다.
- User 한국어·일본어·영어 전환은 선택 코드와 입력·초안을 보존하고 저장을 반복하지 않는다. 좁은 폭·확대·터치·reduced motion, label/오류 연결·아이콘 이름·버튼 type·IME와 키보드를 함께 확인한다. 공개 페이지의 referrer와 분석에는 slug 등 경로 세부값을 전달하지 않는다.
- [구현 인계](../../DESIGN_WORK_RULES.md#consumer). BE의 권한·파일·저장·복구와 FE의 중첩 편집·비동기 상태 적용은 해당 계층의 필수 한글 주석과 번호 흐름으로 설명한다. [DB 사전](../DB-SCHEMA/COMPANY.md#migration)의 주석 검증을 별도 진행한다. BE는 선언/데코레이터 위 `// 역할 : ...`, `// API : ...`, 내부 mapper까지 `// 기능 : ...`와 주요 처리 `// 1. ...`, `// 2. ...`를 사용한다. FE도 변경한 component·hook·handler·adapter 바로 위 `// 기능 : ...` 한 줄과 주요 단계 번호를 두고 비자명한 제약과 소유는 `// 이유 : ...`·`// 의미 : ...`로 남긴다. 부작용 callback은 이름을 붙이고 코드 번역은 피한다.
- mock/live·로그인 세대·계정·W·소속 ID/판본·공간 접근 판본·대상·요청 세대가 일치할 때만 성공/실패/finally를 적용한다. 05는 slug·시도 세대를 쓴다. 회수·전환 후 과거 화면, 검색, 초안, 요청과 Blob URL을 정리한다. 같은 권한의 실패만 일반 입력을 보존하고 로고 판독 실패 때 기존 유효 파일을 유지한다. 새로고침 등으로 원 키를 잃었다면 현재값 재조회와 명시적 재확인으로 제한한다. 원 입력만 폐기한 경우 같은 문맥에서 남은 키로 결과 확인만 가능하다. FE abort와 서버 rollback을 구별한다. 이탈·취소로 전송을 취소했다고 단정하지 않는다. 미관측·unavailable은 미실행 증명이 아니다. 최초 송신 뒤 다른 입력으로 자동 재발급하지 않는다. 예시에서 02→03→04의 회사·브랜드 판은 0/0→1/0→2/1이다. 03의 publicProfile=false는 04 로고 교체 뒤에도 유지되므로 이때 05는 enabled=false만 반환한다. 05의 활성 예는 별도로 공개가 허용된 경우다. 06 결과 조회의 현재 판 2·헤더 없음은 07의 활성화→헤더 추가와 별개로 활성화 후 다시 끈 사례다. 이때 같은 원 키의 최초 결과는 판 1이다.
- 후속 실행에서 01의 null·거절·장애, 02의 중복·재로그인·초대, 03의 주소 경합·숨은 값·판독 실패, 04의 로고/브랜드 교차 저장과 문서 생성, 05의 비활성·없는 주소·바이트 차단, 06의 다른 공간 링크·회사만 변경, 07의 독립 토글·저장 후 조회 실패와 각 변경의 응답 소실·권한 회수를 재현한다. 이번 문서 작성에서는 실행하지 않았다. 명령별로 T1 직후·T2 진행 중·커밋 후 유실, 다른 소속의 키·키 회전과 마감, 01/06의 선택 결과와 더 최신인 현재값, 추가 헤더의 preflight·로그 제거를 따로 검증한다.

<a id="personal-contract"></a>
## 5-7 공통 계약 · 08~11

**draft · [별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-7-review-20261224)**. [D01 개인 설정](../DB-SCHEMA/USER_SETTINGS.md) · [기존 BE](../../EXISTING_BACKEND.md#personal-backend) · [미결](../../OPEN_QUESTIONS.md#personal-5-7) · [C01~14](COMMON.md)

User Web의 본인 편집 두 건과 해당 조회 두 건이다. User application의 Profile(08/09)·Preferences(10/11)가 각각 처리한다. 현재 User Web은 목까지이며 08/09는 같은 method/path에서 새 표현을 선택하는 변경 후보, 10/11은 신규다. 아래 공통 표와 각 요청·성공 표가 한 계약이다. 모두 단건으로 검색·필터·정렬·페이지·목록 집계·내보내기 없음. 명시한 값 외 기본·추가 필드 없음.

| 전송 위치 | 값·필수 여부 | 판정과 출처 |
| --- | --- | --- |
| path, query, body | path 변수 없음. 08/09의 view만 query. 10/11 query 없음. 두 GET은 Body: 없음 | 본인 ID는 검증한 App access에서만 결정한다. userId·workspaceId·Actor·소속·역할·서버 판본·모의 권한을 입력받지 않는다 |
| header Authorization | 필수 단일 `Bearer <App access>` | [A](COMMON.md#access). 활성 계정·기기·세션·loginVersion 검사. refresh·제한 인증·초대·본인 재확인·관리자 전용 문맥은 대체 불가 |
| header X-Profile-View | 신형 08/09에만 필수. query view와 동일한 personal 또는 name 한 개(09는 personal만) | 구형 GET의 광범위한 응답으로 잘못 분기하지 않도록 두 전달값을 짝으로 검사한다. 한쪽 누락·불일치·중복은 400. 인증 수단이 아니다 |
| header Idempotency-Key | 09/11만 필수 UUID v4 문자열 한 개. 예 `aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa` | FE가 새 제출마다 생성, 동일 재시도에 고정. 목의 requestId 역할. 수신 01 키와 분리 |
| header X-Personal-Result | 08 personal/10에만 선택. 원 09/11 키 한 개를 UUID v4 문자열로 전달 | 아래 결과 조회 전용. URL·캐시 키·이력·일반 로그 금지. 08 personal/10에서 생략하면 result=null. 08 name에는 result 키 자체가 없다 |
| header X-Request-Id | 선택, 단일 문자열 1~128자 | [C09](COMMON.md#observability) 추적 전용. 현행 길이 검사에 더해 신뢰 경계의 UUID만 이어 받는 안이다. 누락·부적합·비신뢰 시 서버가 새 UUID 부여 |
| header Content-Type, Origin | 09/11은 application/json 및 허용된 User Origin 필수. GET은 동일 출처에서 Origin 생략 가능 | 교차 출처·Origin이 있는 요청은 허용 목록 확인. 미허용·변경 요청 출처 누락은 403 |
| cookie | 네 계약 모두 발급·전달·교체·삭제 없음 | TLS, credentials omit. refresh 쿠키를 X-Auth-Context로 선택해 읽는 경로는 [AUTH-05](AUTH_API.md#transport)뿐이다. 소속 헤더·X-Asset-Draft·제한 자격과 혼합하지 않는다 |

- 08~11은 현재 공간이나 Owner가 없어도 본인에게만 허용한다. 현재 화면의 공간 진입·초대 제한과 별개다. 임의 계정 대리 편집과 Admin 호출은 없다. guard가 확인한 서버 문맥을 application에서 재검사한다. 09/11의 최종 인가와 결과 확인은 [DB 저장 순서](../DB-SCHEMA/USER_SETTINGS.md#atomic)를 따른다. 세션이 바뀐 요청을 새 계정 토큰으로 재전송하지 않는다. 세대 없는 JWT는 [5-2 이행](AUTH_API.md)의 허용 기간에 실제 DB 세대 0과 일치할 때만 그 값으로 결합한다. 임의 0 보완은 금지한다. 플랫폼 역할은 본인 이외 조회권을 주지 않으며 Admin 앱에 개인 설정 client를 추가하지 않는다.
- 게이트웨이와 원시 parser에서 중복 JSON 키·중복 query/단일 헤더를 소실 전 거절한다. 전송된 JSON 숫자 원문에서 정수성·상한을 검사하고 JS 숫자 변환으로 반올림된 뒤 판정하지 않는다. GET은 원문 본문 0바이트만 허용한다. 현 EmptyRequestPipe는 빈 객체도 통과시키므로 단독으로는 부족하다. 인증 guard/resolver → 전역 ValidationPipe·분기별 DTO/pipe(빈 query/body는 unknown + EmptyRequestPipe) → controller → use case. 자동 변환 전 타입과 허용 키를 검사한다. 사용자 텍스트는 유효한 유니코드 단일행, NUL·개행 거절, HTML로 해석하지 않는다. 표에 허용한 경우 외 누락·null·빈 값·배열·객체·형 변환이 필요한 값·추가/숨은 입력은 400이다. 숫자는 원시 JSON 숫자의 정수 값만 받고 문자열·boolean·소수부가 0이 아닌 값·반올림으로 범위에 들어오는 값은 거절한다. revision은 0..2147483647이다. X-Profile-View·X-Personal-Result·Idempotency-Key가 포함되는 실제 조합을 preflight와 본 요청에서 각각 확인한다. X-Personal-Result를 요청했는데 result가 null이거나 view와 다른 응답은 전송 경로 오류로 격리한다. 명령 응답을 해석할 수 없을 때는 원 의도로 결과부터 확인한다.
- 단순 폼·쿠키 인증을 받지 않는다. CORS는 User 출처별 허용과 Vary: Origin, OPTIONS에서 실제 method와 위 해당 요청 헤더만 허용한다. preflight 통과로 본 요청의 CSRF·Origin·인증·인가를 생략하지 않는다. 현재 main.ts의 두 앱 origin·credentials와 구별한다. 애플리케이션 성공/오류는 JSON, Cache-Control: no-store, X-Content-Type-Options: nosniff, X-Request-Id 반환, 허용 교차 출처에는 Access-Control-Expose-Headers: X-Request-Id 제안이다. FE가 진단 헤더를 못 읽어도 저장을 반복하지 않는다.

<a id="personal-legacy"></a>
### 같은 profile 경로의 소비자 전환

| 분기 | 기존 사실과 유지 범위 | 전환 조건 |
| --- | --- | --- |
| view 없는 GET/PATCH | 현 UserMeController의 200 UserProfileRecord. id, email·name nullable, status·platformRole·전역값·가입/로그인 지역·시각·기존 온보딩·OAuth 요약을 포함한다. PATCH는 name 선택(최대 80, null/trim 후 빈 값은 해제), timeZone(64·IANA), preferredLocale(16·ko-KR/en 정규화), countryCode(2·KR/US), defaultCurrencyCode(3·KRW/USD) 선택. 뒤 네 값은 null 불가 | 구 DTO·오류·인증을 아래 종료 조건까지 유지한다. 기존 name=User.displayName은 가입·구형 값이고 구 응답 email=User.email이다. 새 편집 프로필을 구 name 한 칸으로 결합·절단하지 않는다. 전역값 전용 PATCH는 새 프로필과 독립이다 |
| 신형 GET view=personal/name, PATCH view=personal | view는 단일 대소문자 구분 문자열이며 X-Profile-View와 같은 값이어야 한다. 새 DTO에 글로벌 필드나 name 혼합, 미지원 view, personal 전용 헤더가 붙은 구형 요청은 거절 | 선택 구분을 DTO 변환 전에 한다. 기존 GET은 query를 읽지 않으므로 구 서버가 전체 응답을 보낼 수 있다. 모든 서버·프록시에서 query와 헤더 보존·분기/오류·캐시 격리 및 구 노드로의 우회 차단 검증 후에만 신형 client를 켠다. 두 표지가 모두 사라지면 구 계약과 구분할 수 없으므로 전달 보장이 안 되는 구간에서는 전환을 중지한다. 새 shape 불일치는 오류이며 구 응답으로 자동 대체하지 않는다 |

구 name을 현재 표시로 쓰는 소비자를 먼저 조사·전환한다. 새 원본 초기화 전 구 name writer를 모두 차단하고, 전환 뒤 구 PATCH에 name이 포함되면 명시적 409 PROFILE_VERSION_REQUIRED로 전체 거절하는 **호환 종료 후보**다. 혼합 요청의 나머지 설정만 저장하지 않는다. 종료 공지·소비자 이행이 불가능하면 해당 전환을 보류한다. 전환 이후 구형 GET·AUTH의 계정 name을 최신 개인 표시 캐시로 쓰지 않는다. 전역 설정 저장으로 ko/ja/en UI·개인 프로필·회사 통화를 덮지 않는다. [이행과 실패 복구](../DB-SCHEMA/USER_SETTINGS.md#migration)를 따른다. 구 전역 PATCH도 변경 직전 같은 T에서 계정·세션을 잠그고 활성·세대를 확인한 뒤 전달된 필드만 갱신한다. 기존 update 뒤 별도 getProfile에서 비활성을 찾는 경로로는 보장되지 않는다. 이 선행 보완 전 혼용을 보류한다. 구 name과 글로벌 필드 혼합의 409는 DTO가 유효할 때 기준이며 형식 오류는 종전 400이다.

User Web의 LocaleProvider와 locale.ts는 화면 선택 ko/ja/en을 출처별 `onehand.locale`에 보관한다. 최초 유효값이 없으면 ko, 쓰기 불가 시 현재 문서 선택을 유지한다. 08~11은 이를 읽거나 변경하는 API가 아니다. 기존 update-my-profile의 허용 locale과 PrismaUserRepository·외부 교환의 fallback은 ja를 그대로 왕복시키지 못한다. 5-2의 신규 가입·로그인 ja 지원 전에는 입력 정규화 → 계정 선호와 가입/접속 메타데이터 → User·Auth 응답 mapper 및 기존 소비자의 허용값을 함께 이행·검증한다. 기존 ko-KR을 이전 일본어로 추정하지 않고, 구 응답이나 다른 기기 설정이 명시적인 화면 선택을 바꾸지 않는다. 별도 언어 API를 추가하지 않는다. 전환 후보는 [AUTH 입력](AUTH_API.md)과 동일하게 ja/ja-JP를 ja로 보존하는 것이다. 언어 미지정 로그인에서 접속 기록용 기본값이 기존 preferredLocale을 덮지 않게 하고 구형 전역 PATCH에서 해당 필드 생략은 유지한다. 구형의 명시적 ja 거절을 성공으로 간주하지 않는다. 가입 당시·최근 로그인·현재 선호·브라우저 선택의 네 값을 개별 대조한다.

<a id="personal-results"></a>
### 명령 결과와 현재값

- 09/11의 200은 `{current,result}`다. current는 **반환 판단 시 허용된 현재값**이며 결과 재생 시 더 최신일 수 있다. result는 원 의도의 최소 확정 증거다. 08 personal/10의 200도 같은 두 키를 가진다. 조회 전용 헤더는 각각 같은 본인의 PROFILE / NOTIFICATIONS 범위만 찾는다. 저장 이력 원문·이전 사진·이전 사용자 정보를 결과로 복원하지 않는다.
- [UserSettingsCommand](../DB-SCHEMA/USER_SETTINGS.md#command)의 입력 결합·적용 두 T를 사용한다. 현재 조회권 → 키·결과 기한 → 저장된 bindingVersion의 정규 입력(누락 여부·사진 지시 포함) → 이미 확정된 결과 확인 순이다. 실행할 때에만 원 세션·로그인 세대와 실행 기한, 기대 판본·저장 조건을 검사한다. 같은 키에 바뀐 입력은 거절한다. no-op도 성공 결과를 남긴다. 09와 11의 판본·키 범위는 독립이다.

| result: PersonalResult 또는 null | 필드·타입·출처 | FE 행동 |
| --- | --- | --- |
| 결과 조회를 요청하지 않은 08 personal/10 | null | 현재값만 사용한다 |
| `status` | 필수 문자열 applied / bound / closed / unavailable. 저장 200은 applied만 가능 | applied는 확정, bound는 결합 후 적용·종료 미기록, closed는 이 키로 더 적용될 수 없는 미적용 종료, unavailable은 미관측·다른 범위·확인 기한 종료를 구분하지 않음 |
| `revision`, `changed` | 두 키 필수. applied만 당시 정수 판본·boolean 필수. 나머지는 둘 다 null | 현재값과 일치한다는 이유로 원 요청을 성공으로 판단하지 않는다. changed=false도 정상 확정이다 |

예를 들어 11의 회신이 유실되면 `GET /api/users/me/notification-preferences`에 `X-Personal-Result: aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa`를 보낸다. 다른 기기가 한 번 더 저장했다면 아래와 같다.

```json
{"current":{"app":false,"articles":false,"features":true,"subscription":true,"tasks":true,"timerMinutes":60,"revision":5},"result":{"status":"applied","revision":4,"changed":true}}
```

해당 본인·작업의 행이 없거나 DB 시각이 replayUntil 이상이면 unavailable이다. 그 전에는 APPLIED만 applied, **영속 CLOSED만 closed**, BOUND는 마감 대기 중에도 bound다. GET은 종료를 기록하지 않는다. bound는 실행권이나 기한 잔여를 보장하지 않는다. applied면 원 결과와 더 최신인 현재값을 구별하고 closed면 최신본 확인·재편집 후 새 제출만 허용한다. 마감할 때는 영속 상태를 다시 검사한다. 실행 기한 이상·조회 기한 전인 BOUND에 동일 입력으로 쓰면 마감 후 409 COMMAND_CLOSED다. 조회 기한 이상이면 410이며 정리가 마감을 맡는다.

| 중단 지점 | 재조회와 재시도 경계 |
| --- | --- |
| 09/11 응답 전 통신 단절, 조회가 unavailable | 서버 미도착·지연 도착·잘못된 조회 범위·결과 파기 중 하나다. 키·동작·본인 문맥 확인 후 다시 조회한다. 원 시도의 계속을 명시적으로 선택하고 동일 로그인 세대·입력·키를 모두 보유하면 같은 요청으로만 확인 겸 계속할 수 있다. 처음 도착한 요청이면 T1부터 실행될 수 있다. 이 동작은 순수 조회가 아니다. 보존 종료 키는 410으로 막는다 |
| bound·일시 rollback·같은 의도 대기 | 같은 조건에서만 재개한다. 09는 원 assetId로 보내며 적용 결과 확인보다 새 수신이나 만료 검사를 앞세우지 않는다. 보존 중 다른 유효 입력은 409, 기한 안의 다른 세대 미완료 실행은 409 STATE_CONFLICT다. 원 임시 수신이 만료돼 적용 불가이면 종료 확인 뒤 재수신·새 의도를 쓴다 |
| 취소·이탈·다른 로그인 세대 | 원 실행 재전송 금지. 같은 본인의 새 정상 세션은 원 키를 안전하게 보유한 경우에만 08 personal/10으로 확인한다. 다른 계정으로 키를 넘기지 않는다. 원 키 유실·410이면 최신본과 과거 성공 여부를 구분하고 같은 의도를 자동 생성하지 않는다 |
| 재진입과 결과 장기 불명 | 늦은 쓰기가 가능하면 과거 성공·실패를 단정하지 않는다. 원 세대 회수가 확인되거나 최신 판본이 원 기대 판본을 지나면 그 명령은 더 적용될 수 없다. 키·판본까지 잃으면 대사 또는 원 세대 종료 확인 뒤 최신본에서 사용자 재확인으로 새 편집을 시작한다. 새 로그인 자체가 다른 기기 세대의 회수를 뜻하지 않는다. 보존·복구 한계는 Q-004·005다 |

<a id="api-settings-08"></a>
## API-SETTINGS-08 — 개인 표시 프로필 조회

- **연결 요구·관계:** [REQ-SET-004](../../FUNCTIONAL_SPEC.md#fn-req-set-004) · [REQ-NAV-001](../../FUNCTIONAL_SPEC.md#fn-req-nav-001) · [REQ-SUB-001](../../FUNCTIONAL_SPEC.md#fn-req-sub-001) / [개인 표시 원본](../DB-SCHEMA/USER_SETTINGS.md#dictionary)
- **변경 · A · `GET /api/users/me/profile`**. Profile query가 `/app/settings/profile` 진입·취소·09 후 재조회와 AppShell/AccountMenu·구독 신청의 본인 이름 읽기를 담당한다.

| ProfileReadRequest | 타입·조건 | 예 |
| --- | --- | --- |
| query view + header X-Profile-View | 신형 필수 personal(편집) 또는 name(본인 이름만). 둘 다 없고 신형 전용 필드도 없으면 [구 계약](#personal-legacy) | `GET /api/users/me/profile?view=personal` 과 `X-Profile-View: personal`. 이름은 `?view=name`과 `X-Profile-View: name`. Body: 없음 |
| header X-Personal-Result | personal만 선택. [공통 전달 표](#personal-contract) 적용 | 원 09 키. name에는 금지 |

| 200 ProfileReadResponse | 필드·타입과 null | 서버 출처와 표시 |
| --- | --- | --- |
| personal: current | 필수 Profile. firstName, lastName, title, email 모두 필수 문자열 | 표시 원본의 이름·성·직함·displayEmail. 초기 미수집 이름·주소와 선택 공란은 빈 문자열. 저장 규칙은 09 |
| current.photo | 필수 [AssetRef](ASSET_API.md#consumers) 또는 null | 현재 사진이 없을 때만 null. 있으면 assetId·refId UUID 문자열, displayName=null, mediaType 허용 문자열, sizeBytes 정수 모두 필수 |
| current.revision, result | 필수 정수 프로필 판본, 필수 [PersonalResult 또는 null](#personal-results) | 09의 기대값과 이전 의도 확인. 기기/소속 판본과 분리 |
| name: displayName, revision | 이 두 키만 필수. string 또는 null, 정수 | 비어 있지 않은 두 이름을 순서대로 공백 하나로 결합. 없으면 null. 표시 주소·사진·직함·결과 제외 |

```json
{"current":{"firstName":"한결","lastName":"김","title":"디자이너","email":"studio@example.test","photo":null,"revision":2},"result":null}
```

```json
{"displayName":"한결 김","revision":2}
```

**R**. 본인 인가 → 프로필 → personal만 현재 참조·선택 결과 조회 → 일관된 응답. 조회로 프로필을 만들지 않는다. 누락된 필수 행·깨진 참조는 503 READ_FAILED다. [공통 오류](#personal-errors)와 독립 바이트 오류를 구분한다. name 실패가 업무 권한 거절로 바뀌지 않는다. 계정 메뉴와 구독의 실제 초기 표시·복귀는 [FE 연결](#personal-fe)을 따른다.

<a id="api-settings-09"></a>
## API-SETTINGS-09 — 개인 표시 프로필 저장

- **연결 요구·관계:** [REQ-SET-004](../../FUNCTIONAL_SPEC.md#fn-req-set-004) / [사진·표시권](../DB-SCHEMA/USER_SETTINGS.md#display)
- **변경 · A · `PATCH /api/users/me/profile`**. 본인 프로필의 명시 저장만 Profile command에 전달한다. 사진 선택·언어 전환·창 닫기는 저장이 아니다.

| ProfilePatchRequest | 위치·타입·필수 | 값·검증 |
| --- | --- | --- |
| view, X-Profile-View, Idempotency-Key | query personal, header personal, header UUID v4 각각 필수 | `PATCH /api/users/me/profile?view=personal`과 `X-Profile-View: personal`. [전송 조건](#personal-contract) 적용 |
| expectedRevision | body 정수 필수 | 08 personal에서 읽은 프로필 판본 |
| firstName, lastName | body 문자열 각각 선택 | FE input 각각 maxLength=120. 원문 UTF-16 각 120 이내, JS trim 후 이름 1~120·성 0~120. 성의 공란은 비우기 |
| title | body 문자열 선택 | 원문 160 이내, trim 후 공란은 비우기 |
| email | body 문자열 선택 | 원문 254 이내, trim 후 `^[^\s@]+@[^\s@]+\.[^\s@]+$` 전체 일치. 공란 금지. 대소문자를 바꾸지 않는 표시용 주소이며 자격·유일성·소유 확인을 주장하지 않는다 |
| photoAssetId | body UUID 문자열 또는 null, 선택 | 새 01 assetId로 교체, 현재 같은 슬롯의 assetId로 유지, 명시 null로 제거. refId·URL·File·이니셜을 보내지 않는다 |

최소 한 편집 키 필수다. PATCH 누락은 유지이며 명시 null은 사진만 허용한다. 화면은 현재 네 텍스트를 모두 보낼 수 있다. 저장소의 `profileErrors`는 이름·성·직함을 trim한 뒤 길이를 검사하지만 실제 폼의 원문 상한도 지킨다. 서버는 잠긴 원본과 병합한 뒤 필수 이름·주소를 포함한 최종값을 다시 검사한다. 최초 미수집 항목을 그대로 두고 사진만 저장할 수 없다. 개인 사진은 [수신 01](ASSET_API.md#api-asset-01)의 `POST /api/assets/staging`으로 별도 수신한다. multipart meta는 `{"purpose":"PROFILE_PHOTO"}`, file 1개, 본인 App·별도 수신 키, 다른 대상/공간·표시 파일명 없음. 201 validated는 임시 수신만 증명한다. 제출 필드의 형식 오류는 의도 결합 전 400이다. 유효한 부분 입력이어도 병합 후 필수값이 빠지면 T2에서 미적용 종료하고 400과 해당 필드를 돌려준다. 원본 누락·연결 손상은 편집 오류로 바꾸지 않는다.

```json
{"expectedRevision":2,"firstName":" 한결 ","lastName":"김","title":"","email":"studio@example.test","photoAssetId":"11111111-1111-4111-8111-111111111111"}
```

| 200 ProfileWriteResponse | 타입·필수 | 출처 |
| --- | --- | --- |
| current | 필수 Profile. [08 personal의 current 전 필드](#api-settings-08) | 허용된 최신 프로필과 같은 시점의 참조. 제거 성공 후 후속 변경이 없으면 photo=null |
| result | 필수 PersonalResult, applied | 명령 당시 revision과 changed. 실행과 재생의 같은 결과 |

```json
{"current":{"firstName":"한결","lastName":"김","title":"","email":"studio@example.test","photo":{"assetId":"11111111-1111-4111-8111-111111111111","refId":"22222222-2222-4222-8222-222222222222","displayName":null,"mediaType":"image/png","sizeBytes":18320},"revision":3},"result":{"status":"applied","revision":3,"changed":true}}
```

**T**. 인증·입력 검증 → [의도 확인](#personal-results) → 새 실행의 판본·병합값·사진 소유와 슬롯 검증 → 텍스트·참조·실변경 판본·결과 공동 확정 → 08 재조회. 제출한 자산이 없거나 타 계정·타 용도면 은닉 404, 본인 수신 기한/상태 충돌은 409다. 구 링크만 끊기거나 새 사진만 붙는 성공은 없다. 응답 소실은 08 personal에 원 키로 확인한다. 최초 수신과 실제 바이트 읽기는 [사진 복구](#personal-fe) 절을 따른다.

<a id="api-settings-10"></a>
## API-SETTINGS-10 — 개인 알림 선호 조회

- **연결 요구·관계:** [REQ-SET-005](../../FUNCTIONAL_SPEC.md#fn-req-set-005) / [사용자별 선호](../../DATA_RELATIONSHIPS.md#data-req-set-005)
- **신규 · A · `GET /api/users/me/notification-preferences`**. Preferences query가 `/app/settings/notifications`의 진입·취소·11 후 재조회를 담당한다.

| PreferenceReadRequest | 타입·조건 | 예 |
| --- | --- | --- |
| path 변수·query·body | 모두 없음 | `GET /api/users/me/notification-preferences`, Body: 없음 |
| header | [본인 자격](#personal-contract) 필수, X-Personal-Result 선택 | 원 11 키만 조회 |

| 200 PreferenceReadResponse | 타입·필수 | 의미·출처 |
| --- | --- | --- |
| current.app, articles, features, subscription, tasks | current 객체 아래 모두 boolean 필수, null 없음 | 순서대로 업무 안내, 기사, 기능 소식, 구독 안내, 할 일 선호. 실제 권한·발송 결과 제외 |
| current.timerMinutes | 필수 정수 1~10080 | 타이머 알림 간격(분) |
| current.revision, result | 필수 정수 선호 판본, 필수 [PersonalResult 또는 null](#personal-results) | 11의 기대값 및 원 결과 |

```json
{"current":{"app":true,"articles":true,"features":true,"subscription":true,"tasks":true,"timerMinutes":360,"revision":0},"result":null}
```

**R**. 본인을 확인하고 저장 행과 선택 결과를 읽는다. 행과 최초 저장 증거가 함께 없는 정상 최초 상태만 위 기본값으로 반환한다. 첫 조회 시 쓰기 없음. 기존 false는 유지하고 NULL·형식 손상·조회 장애를 기본값으로 가리지 않는다. 거절과 503 READ_FAILED는 [오류표](#personal-errors)대로 구분한다.

<a id="api-settings-11"></a>
## API-SETTINGS-11 — 개인 알림 선호 저장

- **연결 요구·관계:** [REQ-SET-005](../../FUNCTIONAL_SPEC.md#fn-req-set-005) / [저장 순서](../DB-SCHEMA/USER_SETTINGS.md#atomic)
- **신규 · A · `PUT /api/users/me/notification-preferences`**. Preferences command가 알림 화면의 Save에서만 여섯 값을 교체한다. checkbox 변경·모의 권한 창·편집 취소는 호출하지 않는다.

| PreferenceReplaceRequest | 위치·타입·필수 | 의미·검증 |
| --- | --- | --- |
| Idempotency-Key | header UUID v4 필수 | [공통 전송](#personal-contract). path 변수·query 없음 |
| expectedRevision | body 정수 필수 | 10의 선호 판본. 최초 0 유효 |
| app, articles, features, subscription, tasks | body 각각 boolean 필수 | [10](#api-settings-10)의 개별 선호. false는 명시 해제, 누락·null·0·문자열·빈 값·부분 대입 거절. app=false도 다른 키를 초기화하지 않는다 |
| timerMinutes | body 정수 필수 | 1~10080분 포함. FE는 최대 20칸 텍스트의 ASCII 숫자만 받고 범위 확인 후 숫자로 보낸다. `0030` 입력은 30, 공백·부호·소수점·지수 문자열은 거절한다 |

```json
{"expectedRevision":0,"app":false,"articles":true,"features":true,"subscription":true,"tasks":true,"timerMinutes":30}
```

| 200 PreferenceWriteResponse | 타입·필수 | 출처 |
| --- | --- | --- |
| current | [10의 current](#api-settings-10) 전체 필수 | 허용된 최신 선호 여섯 값과 그 판본 |
| result | 필수 PersonalResult, applied | 당시 revision·changed. 같은 값 제출도 성공이다 |

```json
{"current":{"app":false,"articles":true,"features":true,"subscription":true,"tasks":true,"timerMinutes":30,"revision":1},"result":{"status":"applied","revision":1,"changed":true}}
```

**T**. 본인과 전체 입력 검증 → 의도 확인 → 새 실행만 기대 판본과 정규값 대조 → 최초 생성/변경/유지와 결과 확정 → 10 재조회 → 프로필 복귀. 기존 윤곽 U에서 변경했다. T1 후 본문과 결과는 같은 T2다. 사용자별 행과 결과 중 한쪽만 바뀌지 않는다. 첫 기본값 그대로면 revision=0, changed=false다. 같은 값을 다른 탭이 이미 변경했다면 낡은 기대 판본의 새 키는 409다. 시간 기록·실행 중 타이머·고객 입금 알림·구독·발송·OS 권한에 부작용 없음.

<a id="personal-errors"></a>
### 08~11 오류·관측·구현 인계

[C05](COMMON.md#errors) 기준 신형 오류 JSON 예 `{"statusCode":400,"error":"VALIDATION_FAILED","message":"입력값을 확인해 주세요.","field":"timerMinutes"}`. statusCode 정수와 error 문자열 필수, 안전한 message 문자열·허용한 편집 field 문자열만 선택(없으면 생략). 서버 원문을 직접 화면에 쓰지 않는다. 기존 DomainError·Nest의 중첩 error·일반 500은 adapter에서 정규화한다. 새 code의 필터 매핑과 원시 파싱 오류의 안전한 변환은 후속 구현이다.

| 적용·HTTP/code | 사용자 안내와 복구 | 수준 |
| --- | --- | --- |
| 전체 400 VALIDATION_FAILED, 09/11 415 UNSUPPORTED_MEDIA_TYPE | 입력 위치·형식·금지 필드 또는 JSON 매체 오류. 허용된 초안을 보존하고 필드 수정, 전송 형식 오류는 전환 점검 | warn |
| 전체 401 AUTH_REQUIRED / SESSION_EXPIRED, 403 FORBIDDEN / InactiveUser / AUTH_ORIGIN_DENIED | 403은 차례대로 접근 불가·계정 비활성·출처 거절이며 갱신하지 않는다. 401 중 유효한 갱신 문맥의 만료만 공통 client가 현 세대 AUTH-05로 한 번 조정한다. 같은 계정·세대의 조회만 재개하고 변경은 원 결과 확인부터 한다. 실패 시 안전한 재로그인, 거절은 화면·캐시 격리 | warn |
| 09 404 NOT_FOUND / 409 STATE_CONFLICT | 사진 권한·대상 은닉 또는 소유 확인 후 기한·소모·상태 충돌. 같은 본인 문맥의 기존 사진을 유지하고 조회·재선택 | info / warn |
| 09/11 409 REVISION_CONFLICT / STATE_CONFLICT | 최신본과 초안을 나눠 확인. 판본 상한 등 안전하게 저장할 수 없는 상태는 중단. 다른 세대의 bound는 실행하지 않고 결과만 확인한다. 구 name 전환은 별도 PROFILE_VERSION_REQUIRED | warn |
| 09/11 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING / COMMAND_CLOSED, 410 RESULT_EXPIRED | 다른 입력은 새 제출 전 기존 결과 확인, 같은 의도 잠금 대기는 재조회, 미적용 종료는 재편집, 기한 지난 키는 재생 금지. GET의 unavailable과 구분 | warn / info |
| 전체 429 RATE_LIMITED, 503 READ_FAILED, 500 INTERNAL_ERROR | 한도·조회·내부 오류. 확정 전의 원본 누락·참조 손상은 READ_FAILED로 대사하고 기본값으로 쓰지 않는다. 로딩 실패는 같은 계정으로 조회만 재시도. 쓰기의 확정 여부가 불분명하면 결과 조회 우선 | warn / error |
| 09/11 503 WRITE_FAILED / RESULT_UNKNOWN | rollback 확인과 commit 불명 구분. commit 불명 또는 확정 후 최신본 구성 실패는 RESULT_UNKNOWN(응답 전송 가능 시)이다. 확정 후 결과 기한 경과는 410, 자격 상실은 401/403이며 어느 쪽도 미적용의 증거가 아니다. 결합 버전·키를 읽을 수 없으면 원 의도는 동결하고 RESULT_UNKNOWN으로 분류한다. WRITE_FAILED는 해당 시도의 rollback 확인이며 먼저 확정한 T1이나 다른 실행까지 취소하지 않는다. 일시 실패와 원 입력의 재개 조건은 [결과 표](#personal-results)를 따른다. 바이트 공급자 오류는 01/02의 [별도 오류표](ASSET_API.md#errors) 적용 | error |

- application logger port에서 `onehand.settings.` 뒤에 08 `profile`, 09 `profileSave`, 10 `notifications`, 11 `notificationSave`와 `.succeeded`(info), `.failed`(표 수준), 명령 재생만 `.replayed`(info)를 붙인다. request ID·동작·안전한 원인 분류·확정 구분·소요 시간·재시도 가능 여부만 남긴다. 결과 조회 성공은 명령 성공과 구분한다. 자격·쿠키·의도 키·지문·메일·이름·직함·선호값·사진/파일명·요청/응답 전체·외부 오류 원문은 proxy·로그·분석·URL·영속 캐시에서 제외한다. DB와 백업은 접근 제한·암호화, 비밀 키 분리·회전은 Q-026 대상이다.
- [작성 규칙 8절](../../DESIGN_WORK_RULES.md#implementation)을 적용한다. BE class/interface `// 역할 : ...`, controller method `// API : ...`, 내부 함수·mapper `// 기능 : ...`, FE component·hook·handler·adapter·이름 있는 함수 `// 기능 : ...`를 선언 위에 쓴다. BE는 데코레이터 앞, FE는 한글 한 문장을 바로 위 한 줄에 둔다. 양쪽 주요 단계는 `// 1. ...`, `// 2. ...`로 한글 의도·순서를 설명한다. FE 제약·소유 근거는 `// 이유 : ...`·`// 의미 : ...`, 비동기·분기 callback은 이름 있는 함수로 분리한다. 직접 console 출력·코드 직역 금지, DB 주석은 [전환 기준](../DB-SCHEMA/USER_SETTINGS.md#migration)을 따른다.

<a id="personal-fe"></a>
### 화면 상태와 수용 사례

1. **조립과 초기화**. app provider가 mock/live를 분리한다. 계정 설정 page는 경로·복귀, feature hook은 TanStack Query 조회·명령·판본과 요청 수명, 제어 폼은 입력/초점, adapter는 DTO·오류 변환, 공통 client는 전송·인증을 담당한다. 현재 useProfileEditor·useNotificationEditor는 자체 draft/ref 기반이다. live 전환 시 복잡한 User 편집은 React Hook Form·Zod로 초안과 검증을 맡기고 단순 모의 권한 토글을 분리한다. 입력은 누락·false·분 문자열과 기존 제출 경계를 보존한다. Admin client와 상태를 공유하지 않는다. 목의 scope.actorId는 이 화면에서 세션 계정 키다. live에서는 인증 계정으로 Profile.id·NotificationSettings.id의 **화면 키**와 userId를 구성하고 서버에 목 접두 키를 전송하지 않는다. mode·계정·세션 세대·화면 문맥·view·진입 세대를 구분하고 키에 비밀·개인 입력을 넣지 않는다. 결과 헤더 조회는 일반 query와 합치거나 영속화하지 않는다. 원 의도 키는 앱의 해당 본인·세대별 메모리에서 미확정 동안만 유지하고 로그아웃·계정 변경 시 폐기한다. 새 세대의 조회 허용이 키의 영속 저장이나 다른 탭 전파를 뜻하지 않는다. 편집을 바꾸면 목처럼 새 제출로 분리한다. 서버는 순서가 정해진 정규 입력을 비교하므로 trim 전 공백 차이만으로 다른 명령임을 판정하지 않는다.
2. **사진은 유지·로컬 변경·명시 제거를 분리**한다. 기존 photoId의 화면 정체성은 refId, 유지/변경 요청은 assetId로 변환한다. 저장 사진은 [ASSET-02](ASSET_API.md#api-asset-02) `GET /api/assets/11111111-1111-4111-8111-111111111111?use=self&refId=22222222-2222-4222-8222-222222222222`로 본인만 읽는다. 임시는 필요 시 use=stage, refId 없음. `File|null`만으로 로딩·오류를 표현하지 않는다. 다운로드 실패는 참조 유지·재조회이며 자동 null 전송 금지다. 02의 최종 인가 실패는 미리보기를 폐기한다. 저장된 refId와 내려받은 Blob, 편집 중 마지막 유효 File, 판독 실패한 재시도용 File은 서로 다른 값이다. 예를 들어 A 저장 → B 선택 성공 → C 실패 후 ‘유지’는 B, ‘다시 시도’는 C, ‘제거’는 미저장 제거, 폼 취소는 A다. 실패가 해소되기 전에는 저장·삭제 확인을 막는다.
3. **선택과 저장**. PNG/JPEG/WebP 1~2,097,152바이트 한 장. 현재 ProfilePhoto는 File 형식·크기와 createImageBitmap 판독 후 close한다. 확장자만 믿지 않고 서버 01도 형식·실제 디코딩·안전 한도를 검사한다. 잘못된 선택·판독 실패 중 저장은 막고 원 사진 유지/재시도/제거를 구분한다. 선택창 닫기는 유지다. 선택 세대별 URL을 교체·이탈·취소별 해제한다. 새 선택만 01 → 09, 01 실패(400/413/415·저장소 불명 포함)는 09 진행 금지, 원 수신 키·동일 바이트로 5-5에 따라 대사한다. 09 실패는 유효한 STAGED를 같은 입력으로 재사용할 수 있으며, 만료 뒤에는 옛 명령 종결을 확인하고 재수신·새 키로 저장한다. 취소한 임시 파일은 5-5 미사용 정리 대상이다. 01의 키와 09의 키는 다르다. 01만 성공한 시점의 취소는 09를 보내지 않으며 지연된 01 성공으로 연결하지 않는다. 다운로드·판독은 계정/세대·진입·사진 선택 순서와 현재 refId까지 비교한다. 늦은 성공은 bitmap을 닫고 Blob과 Object URL을 폐기한다. 제거 뒤 늦은 실패도 현재 오류·busy·포커스를 바꾸지 않는다.
4. **표시 전파**. 프로필 저장 성공은 현재값으로 편집본·조회·본인 이름을 동기화한다. AppShell/AccountMenu의 trigger 이름·제목·이니셜이 갱신되며 팝오버의 회사·공간 제목은 그대로다. 현 목은 usePersonalName을 구독하고 헤더에 사진을 제공하지 않는다. 신형 이름 조회는 실패 시 안전한 대체 표시·재시도, 과거 AUTH 응답으로 되돌리지 않는다. 같은 계정의 현재 표시를 쓰는 회사 상세·팀·프로젝트·담당자 조회는 다시 인가해 갱신한다. 다른 기기는 재진입·포커스 복귀 시 다시 읽고 dirty 편집을 덮지 않는다. [후속 표시권](../DB-SCHEMA/USER_SETTINGS.md#display)을 적용한다. 구독 창은 열 때만 이름을 초기값으로 소비한다. 늦게 온 이름으로 편집을 덮지 않고, 긴 이름을 몰래 자르거나 프로필로 역저장하지 않는다. 현재 input의 100칸과 목 검증의 공란 검사 차이는 [5-28 입력 수명](SUBSCRIPTION_API.md#lifetime)에서 대조했다. 조합 이름 최대 241 UTF-16 단위와 초기값을 구별하고 공급자에게 임의 전송하지 않는다. 계정 메뉴의 일반·초대 이니셜과 편집 사진의 이름·성 이니셜은 현재 조합을 구별한다. 짝이 깨지는 UTF-16 절단을 피하고 공란 대체 문구를 카드 명의나 저장값으로 쓰지 않는다.
5. **저장과 복귀**. 첫 로딩·실패·빈 선택·권한 제한을 구별한다. 중복 클릭·Enter·IME 조합/229·사진 판독·모의 창 중 제출을 막고 입력과 의도를 동결한다. 09/11의 성공 본문을 확인한 뒤 재조회가 실패하면 저장 완료 상태에서 **조회만 재시도**한다. 회신을 잃어도 같은 제출을 기다리는 현재 진입에서 08 personal/10으로 applied와 유효한 최신본을 함께 확인하면 재조회까지 충족한다. 09는 같은 화면에 남고 11은 10 성공 후 `/app/settings/profile`로 PUSH한다. 허용한 search/hash·복귀 문맥만 보존한다. NotificationFeedback의 현재 문맥 일회성 표시용 토큰만 소비하고 POP·새로고침으로 배너를 재생하지 않는다. 복귀한 프로필의 08 실패도 알림 재저장 사유가 아니다. `/app/pending/notifications` 별칭·직접 진입·로그인 복귀의 허용 경로를 확인한다. 한 번 안내는 현재 계정·세대·공간·진입에 묶인 메모리 발행 기록과 PUSH의 일치가 조건이다. 알림 명령 키를 location.state에 넣지 않는다. 10 조회 재시도·중복 응답·이력 재방문은 새 발행 사유가 아니다. 모호한 상태에서 떠난 뒤 다른 화면의 결과 확인만으로 이동·배너를 만들지 않는다.
6. **폐기와 취소**. 저장 전 편집 취소는 같은 사용자의 마지막 저장본 복원이다. 처리 중 Abort/이탈은 서버 취소가 아니다. 이전 성공·오류·finally·포커스·notice는 요청·입력·진입 세대가 일치할 때만 적용한다. 같은 계정·원본 안에서도 이미 적용한 판본보다 낮은 current는 폐기하고, 08 name과 personal의 도착 순서가 뒤집혀도 최신 이름을 보존한다. 09 확정 판본과 11 판본은 서로 비교하지 않는다. 계정·세션·공간·소속 문맥 변경, 회수·이탈 시 해당 쿼리·미리보기·초안·구독·민감 메모리를 격리/폐기한다. 안전하게 남아 있는 본인 키로만 결과를 확인한다. 다시 진입하면 서버 최신본을 읽는다. 목의 새 문서 초기화와 live 영속성은 별개다. 프로필 준비 전·사진 처리·저장·확정 후 조회 복구 중에는 [삭제 요청](#api-settings-12)을 열지 않는다. 삭제 의도가 미저장 프로필을 함께 확정하지 않는다. 09/11 전송 후 취소는 화면 대기와 자동 복귀를 중단한다. 목의 store.display 즉시 복원으로 서버 미저장을 판정하지 않는다. 원 결과 확인 전에는 낡은 저장본을 편집 기준으로 재사용하지 않는다. 로컬 편집 재개와 원 명령 재전송을 구분하고 불명 상태의 같은 제출을 새 명령으로 반복하지 않는다. 삭제 확인창의 비활성 조건은 현재 프로필 폼에 한정한다. 다른 기기·알림 선호의 미완료 명령을 삭제 요청의 선행 조건으로 삼지 않는다. 이미 적용됐으면 조회만 복구하고, 처리 중이면 [결과 분기](#personal-results)를 적용한다. 취소한 11이 나중에 성공해도 강제 PUSH하지 않는다.
7. **알림 경계**. DesktopNotifications는 앱 메모리의 default/granted/denied/unsupported를 사용한다. 창의 허용/차단은 즉시 모의 상태만 바꾸고 단순 취소는 이전 상태다. 선호 취소로 이미 선택한 모의 상태를 되돌리지 않는다. 현재 store의 문서 단위 상태를 사용자별 권한으로 저장하거나 실제 브라우저/OS 요청·메일·푸시·백그라운드 작업으로 바꾸지 않는다. 한국어·일본어·영어 전환은 입력·초안·판본·타이머와 결과를 보존한다. label·오류 연결·키보드·터치·좁은 폭·확대·동작 줄이기, 첫 오류와 창 종료 후 유효한 트리거 초점을 확인한다. timerMinutes의 20칸은 input 제한이며 목 validator는 숫자열·변환값 범위를 확인한다. 선호를 바꿔 저장한 뒤 다섯 true·360으로 다시 저장하면 직전 판본+1이다. 최초와 값이 같아져도 판본 0으로 복귀하지 않는다.

**화면 진입·캐시 경계**

- 현재 WorkspaceBoundary는 미로그인 시 로그인 복귀, 무소속은 안내와 AccountMenu, 일반 설정 미완료는 온보딩, 초대 멤버는 허용 경로 검사다. 두 설정의 정식 경로와 /app/pending/notifications는 초대 허용 목록에 있다. 별칭은 이 경계도 통과해야 하며 허용된 경우에만 정식 경로로 replace한다. 무소속에서 목 usePersonalName은 세션 이름으로 대체한다. live의 본인 이름은 08 name에서만 갱신한다. 서버 A의 자격만으로 화면 진입 경로를 늘리지 않는다.
- 현재 accountKey의 계정·공간·preview 판본·시나리오만 같아도 별도 방문일 수 있다. live는 진입별 요청 키와 공유하는 확정 표시를 분리한다. 요청 캐시에 쓰기 **전** 진입·세대와 현재 편집 대상을 검사하고, 구 요청 정리는 해당 진입 키만 취소·제거한다. 계정 단위 표시에는 허용한 이름과 프로필 판본만 반영한다. name으로 personal 본문을 대체하지 않는다. 더 최신인 이름만 받으면 오래된 상세를 무효화·재조회하고 기존 dirty 초안의 기대 판본은 올리지 않는다.
- 09/11 성공의 result.revision은 자기 명령의 확정 판본이다. 반환된 current는 그 이상이어야 하며 이후 재조회도 이미 확인한 최신 판본보다 낮으면 완료 처리하지 않는다. 더 높은 판본이면 후속 수정 사실을 구별한다. 이름만 같거나 timerMinutes가 같아도 원 의도에 대한 증거가 되지 않는다.

| 후속 검증 | 시작 → 행동 → 기대 결과·잔존 데이터 |
| --- | --- |
| 08 | 구 이름 null·긴 이름·주소 미수집·일본어 화면·무소속 세션 → 본인 조회 → 공란/이름 최소 투영과 전역값 유지. 다른 자격·view/헤더 한쪽만 유실·잘못된 view·구 응답 혼입은 차단 |
| 09 | 두 탭 같은 판본에서 교체/제거 → 한 번 확정, 나머지 충돌. 타인 파일·손상·최대치+1·01/09 사이 만료·링크 교체 후 rollback·응답 소실 → 기존본 보존 또는 원 결과와 최신본 확인. 같은 텍스트·같은 자산은 판본 유지 |
| 10 | 신규·이행 사용자·다른 공간에서 재조회 → 기준값 또는 자기 저장본, desktop 제외. 0→false 포함 1→기본값 2→같은 값 2의 순서 확인. 조회 실패 시 기본값으로 저장하지 않음. 계정 변경 후 옛 성공/실패 무시. 로그인 세대가 바뀐 같은 본인의 원 키 조회와 미확정 쓰기 재개 거절을 구분 |
| 11 | 전부 false와 1·10080, 누락·null·0·10081·소수, 같은 값·다른 키·동시 최초 저장·09와 병행 → 독립 판본과 검증·중복 결과 확인. 10 재조회 실패 후 재시도 → 한 번 복귀, 발송·실제 OS 권한 변화 없음. 대기 중 취소·다른 탭의 확정·만료 전후·늦은 finally·POP도 점검 |

- 10·11의 가상 기본값은 [선호 원본과 최초 저장 증거](../DB-SCHEMA/USER_SETTINGS.md)가 모두 부재이고 정상 기준선이 확인된 경우만 쓴다. 불일치는 503 READ_FAILED로 격리하고 재저장하지 않는다.
<a id="api-settings-12"></a>
## API-SETTINGS-12 — 계정 삭제 요청 확인 기록

- **연결 요구·관계:** [REQ-SET-007](../../FUNCTIONAL_SPEC.md#fn-req-set-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-007)
- **호출·책임** 5-3 소유 · **신규** `POST /api/users/me/account-deletion-requests` · `auth.deletionConfirmation.resolve`. User Web `/app/settings/profile`의 [프로필](../../../../FE/user-web/src/features/account-settings/components/profile-form.tsx) → [삭제 대화상자](../../../../FE/user-web/src/features/account-settings/components/account-deletion.tsx) → [요청 hook](../../../../FE/user-web/src/features/account-settings/hooks/use-account-deletion.ts). Auth application이 본인 재인증·요청 기록·현재 세대 종료를 조정한다. 플랫폼 ADMIN 또는 Workspace Owner 지위만으로 타인을 대상으로 할 수 없다.
- **접근·위치** path 변수·query 없음. 허용한 User Origin, Content-Type application/json, `Authorization: Bearer <App 자격>`, Idempotency-Key UUID v4 필수, X-Request-Id 선택. [5-2 세대 검증](AUTH_API.md#browser-context)과 [5-3 전송·오류](AUTH_API.md#challenge-wire)를 적용한다. 쿠키 인증·X-Auth-Context·제한 proof는 쓰지 않는다. confirm의 credentials include는 확정된 현재 세대의 쿠키 만료 응답을 받기 위해 사용한다. recover는 credentials omit이다. 사전 요청은 POST와 위 헤더만 경로별 허용하고 OPTIONS에서는 자격·상태를 바꾸지 않는다. 성공·오류 no-store, 안전한 요청 ID만 expose한다.
- **요청 DTO** SettingsDeletionConfirmRequest. 최초/재제출 예 `{"action":"confirm","currentPassword":"<현재 비밀번호>","confirmed":true,"expectedContext":{"accountId":"U","workspaceId":"W","memberId":"M","sessionContext":"<세대 선택값>"}}`. action은 confirm 고정, confirmed는 boolean true만, currentPassword는 string 원문 1~128(공백도 임의 trim하지 않음, 가입 강도 검사 없음). expectedContext의 accountId·workspaceId·memberId는 [현재 접근 문맥](../../DETAILED_DESIGN_PLAN.md#unit-5-4)의 서버 검증 가능 UUID이며 예시는 축약이다. 전부 필수, null·빈 값·형식 오류·다른 필드 금지. 현재 암호는 비어 있는 문자열만 길이로 거절하며 09~13의 일반 공백 규칙과 구분한다. sessionContext는 최초 의도 생성 당시의 refreshContext(패딩 없는 base64url 43자) 사본이다. bearer에서 재계산해 일치하는지 확인한다. 키·선택값을 새 로그인 값으로 바꿔 옛 제출을 재생하지 않는다. 세대·로그인 주체는 검증된 bearer에서 결정한다. workspaceId·memberId는 화면의 기대값이고 권한 부여 근거가 아니다. 선택값을 발급받지 못한 구형 세대 0에는 적용하지 않고 전환 후 새 로그인으로 진입한다.
- **결과 확인 DTO** 같은 경로에서 요청 결과만 잃은 본인이 유효한 정상 세션에서(원세대 종료 시 새 로그인 뒤) 원래 키가 있을 때 `{"action":"recover","currentPassword":"<현재 비밀번호>"}`만 보낸다. 두 필드 필수, 같은 현재 암호 검증과 계정·세대 검사를 거친다. 원공간 소속이나 expectedContext는 요구하지 않는다. 영수증의 userId와 현재 본인 일치가 필수다. 원 요청의 변경 재시도가 아닌 본인 전용 읽기 분기다. 새 세션·새 공간을 원 요청 범위로 간주하지 않는다. 키 자체에 조회 권한이 없다. 이 분기는 새 탈퇴 관리 화면을 만들지 않는다.
- **성공** 202 SettingsDeletionConfirmResponse `{"requestId":"R","status":"requested","nextAction":"logout","sessionRevoked":true}`. R은 서버 영수증 UUID(추적 헤더와 별개). 세 문자열과 boolean true는 필수다. 같은 결정으로 기록한 원세대의 refresh 쿠키만 06과 같은 이름·속성으로 만료한다. recover는 200 `{"requestId":"R","status":"requested","nextAction":"none","sessionRevoked":true}`. 이때 true는 **과거 세대** 회수 결과이며 새 쿠키·세션은 변경하지 않는다. 어떤 응답도 탈퇴 확정이나 데이터 파기 완료를 뜻하지 않는다.

### 확인·저장·경합

1. 현행 [목 저장소](../../../../FE/user-web/src/features/mock-auth/data/account-deletion.ts)는 현재 암호 확인 후 begin → confirm(true) → local-confirmation 기록과 account-confirmation 세션 이탈을 처리한다. 대화상자 제출 자체가 최종 의도다. 별도 사전 검증 API·체크박스·두 번째 승인 화면을 추가하지 않는다. 프로필 준비 전·저장/사진 처리 중에는 열지 않으며 조합 중 제출과 연속 클릭을 막는다.
2. live 두 분기는 App 활성 세대와 본인을, confirm은 추가로 기대 소속과 sessionContext를 먼저 확인한다. 외부 검증 **전** 발급 순번을 받는다. 일치하는 AuthEmailIdentity의 신뢰 주체에 현재 암호를 공급자 port로 검사한다. 이 E는 비밀번호·세션을 변경하지 않아야 한다. 다른 공급자 이메일 일치나 목 결과로 통과시키지 않는다. 암호 없는 소셜 전용 계정은 대체 본인 확인 정책 전 이 경로를 열지 않는다. 공급자 검증 결과는 단일 호출 안에서만 본인·이메일 자격·action·원키·세션과 세대·제출 문맥에 결합한다. 저장 직전 귀속·검증 시각·자격 변경 여부를 입증하지 못하면 폐기하고 새 재인증을 요구한다. 조회용 검증을 confirm으로 이월할 수 없다.
3. confirm은 [확정 T와 영수증](../DB-SCHEMA/AUTH.md#deletion-confirmation)에서 현재 세대·passwordFenceOrder·검증 신선도·계정/소속을 재검사한다. 같은 계정 잠금 아래 이전 영수증을 확인하고 생성·회수·보안 이력을 함께 확정한다. 세션 종료 쓰기 실패는 기록도 rollback한다. commit 뒤 브라우저 정리 실패는 새 접수 사유가 아니다. 05/06·다른 탭 로그인·정지 경합은 [공동 확정 순서](../DB-SCHEMA/AUTH.md#challenge-commit)를 따른다. recover는 소속 선택 없이 유효한 현재 세대·같은 본인·원키와 현재 암호를 검증한다. 읽기 T에서 반환 직전 bearer 유효성·재인증 신선도·암호 차단선 및 미결 변경을 재확인하고 해당 본인의 영수증만 읽는다. 기존 키의 결과 조회로 세션을 회수하거나 원공간 접근을 열지 않는다. confirm에서 서버는 제출된 소속의 유효성을 확인하며, 탭에서 공간을 바꿨다는 사실 자체로 이미 도착한 요청을 취소하지 않는다. 제한 인증이나 세대 0은 두 분기 모두 거절한다. 확정 응답이 유실됐을 때도 원세대가 끝났다면 새로 로그인해 recover만 호출한다.
4. 동일 의도는 오류 후 같은 키로 유지한다. 입력 편집·새 의도면 새 키를 만들되 원 요청 불명 중에는 변경을 반복하지 않는다. 회수된 bearer의 재전송은 401이며 새 로그인 뒤 confirm으로 과거 결과를 재생하지 않는다. 이전 요청이 처리 중일 수 있으면 recover의 미발견을 미접수 확정으로 해석하지 않는다. 결과 불명인 원키를 같은 문서의 본인 문맥에만 남긴다. 같은 본인 재진입과 명시적 재확인 때만 사용하고 계정 전환·분실 후 자동 재제출하지 않는다. 성공·다른 계정 확인 시 폐기한다. 키를 잃으면 기존 기록 중복 검사가 우선이고 임의 조회·새 요청 반복을 하지 않는다. 별개 의도의 재요청 처리는 Q-005 전 보류다. 목 Map은 계정별 마지막 영수증을 교체하며 재진입을 영구 차단하지 않는다. 동일 의도 중복 방지와 별개로, 다른 새 의도를 한 계정에 몇 번 허용할지는 이 Map에서 정할 수 없다. 같은 원키·세대에서 동시 제출하면 첫 회수만 성공하고 나머지는 세대 재검사에서 401이다. 다른 세대에서 과거 키를 confirm하면 기록을 재생하거나 재회수하지 않는다. 복구 실패 시 암호를 저장하지 않는다.
5. 현재 활성 계정의 어느 공간에서 요청해도 본인 단위다. 일반 멤버·여러 소속·유일 Owner 모두 요청만으로 역할·다른 세대·User.status·탈퇴 시각을 변경하지 않는다. 실제 User 삭제는 현 WorkspaceMember의 CASCADE와 인증 FK 제한에 영향을 준다. 과거 제거된 업무/분석 모델을 현존 FK로 가정하지 않는다. Owner 승계·다른 공간·Actor 과거 기록·고객·프로젝트·문서·청구·입금의 접근/보존, 익명화·복원·실제 종료는 [Q-003/004/005](../../OPEN_QUESTIONS.md#auth-5-3)에서 확정할 조건이다. 이 경로에서 삭제 후속 작업을 예약하지 않는다.

### 오류·상태 적용·검증

| status / error | 사용자 안내·재시도 |
| --- | --- |
| 400 ValidationError · 415 UNSUPPORTED_MEDIA_TYPE · 403 AUTH_ORIGIN_DENIED | 자료형·매체와 요청 분기를 바로잡고 누락·의도 불일치는 입력란으로, 허용되지 않은 출처는 중단 |
| 401 REAUTH_FAILED | “현재 비밀번호를 확인해 주세요”. 같은 대화상자에서 오류를 다시 읽고 입력 초점 복원. 일반 App 로그아웃과 구별한다 |
| 401 Unauthorized · 403 InactiveUser | 구형 세대 0·제한 자격만 제시하면 401이다. 세대 회수·만료·정지 시 기존 자격 정리, 로그인 복귀. 재인증 실패에 자동 refresh·변경 재전송 금지 |
| 403 REAUTH_UNAVAILABLE · 409 CONTEXT_CHANGED | 지원되지 않는 본인 확인은 중단한다. 계정·공간·세대가 바뀌면 초안을 폐기하고 새 문맥을 확인한다 |
| 409 REQUEST_ALREADY_RECORDED · 404 REQUEST_UNAVAILABLE | 다른 세대의 기존 키 confirm이나 별도 기존 의도는 새 기록/회수 보류. recover에서 같은 본인의 원키에만 결과 제공, 그 외 동일 미확인 안내 |
| 429 CHALLENGE_LIMITED · 503 AUTH_UNAVAILABLE · 500 INTERNAL_ERROR | 제한·검증 장애는 잠시 뒤 재확인한다. commit 불명은 본인 결과 확인을 우선한다. 외부 원문 숨김 |

- 확인 전 취소는 무변경이다. pending 취소/언마운트는 암호·오류·요청 상태를 비우며 서버 확정 취소를 보장하지 않는다. 문맥·요청 세대 불일치 시 늦은 성공·실패·finally가 새 로그인을 지우지 못하게 한다. 불명 시 원세대 자동 복원부터 막는다. 일반 설정 저장의 자동 재시도 대상에서 제외한다. 정상 완료는 원세대 FE 자격만 비우고 보호 화면의 returnTo 없이 `/login`으로 간다. [타이머](../../../../FE/user-web/src/features/time-tracking/data/create-time-store.ts)의 동일 계정·공간 한정 목 복귀는 서버 영속성 약속이 아니다. recover 성공에는 로그아웃·타이머 저장·복귀를 다시 실행하지 않는다. 현재 계정/공간을 확인할 수 없는 문맥에서는 예전 타이머를 복원하지 않는다.
- [공통 관측·계층·주석](AUTH_API.md#challenge-errors) 적용. 입력 검증·형식 오류(400/415)는 info, 성공은 commit 후 info, 인증·권한 거절 warn, 대사/내부 장애 error. 원문·세션·요청 키·개인정보는 기록하지 않는다. 현행 BE에는 이 경로가 없다. 5-4 문맥 투영·본인 확인 공급자·세대 회수의 실제 이행, 중복·유실·권한 변경·유일 Owner·소셜 계정·재진입은 후속 실행 검증이다. 의도 키·문맥 원문을 로깅하지 않으며 API 응답의 requestId는 HTTP X-Request-Id를 대체하지 않는다. 확인 기록과 현재 세대 종료는 동기 경계다. 향후 분리 시 이 원자성을 보장할 방법 없이는 전환하지 않는다.

**SETTINGS-12 재검토 보충**. confirm은 개인 계정 의도이며 NAV-01의 membershipId를 expectedContext.memberId로 복사한다. 현재 정의한 소속은 종료 후 재활성화할 수 없고 같은 계정의 재가입은 새 M이다. 원 M의 활성·동일인·W를 확정 직전 다시 잠가 확인한다. 다른 멤버의 초대로 accessRevision만 바뀌어도 원 확인을 폐기할 필요는 없다. 향후 같은 M을 되살리는 정책이면 판본 계약부터 재검토한다. recover의 미발견 직후 지연 confirm이 들어올 수 있다. 원세대 종료가 먼저면 confirm은 실패하고, confirm이 먼저면 기록 1건과 해당 세대만 종료된다. 새 로그인에서 원키로 recover하더라도 새 세대·쿠키는 유지한다. 현재 비밀번호·키 유실이나 미대사 중에는 자동 재접수하지 않는다. [공동 확정·복원](../DB-SCHEMA/AUTH.md#identity-final) 조건을 적용한다.
