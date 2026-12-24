# FORM API 윤곽

2026-12-17 KST · **계약 상태: draft / 별도 검토·보완 완료**

책임 후보: Forms application; Client/Project/Assets/메일 port. 데이터 객체: [D10](../../DATA_RELATIONSHIPS.md#objects).

기존 BE 대조: 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. [현재 기반 조사](../../EXISTING_BACKEND.md)와 [기존 모델 후보](../../DATA_RELATIONSHIPS.md#backend-candidates)를 함께 읽는다.

[125개 대응·현황](../../API_OUTLINE.md) · [공통 계약 C01~C11](COMMON.md). 아래 후보마다 공통 권한/타입/오류/중복/로그 규칙을 상속한다. 영역 명칭은 테이블·서비스 배포 단위 확정이 아니다.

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

<a id="api-form-01"></a>
## API-FORM-01 — 폼 목록·상세·공유 선택지

- **연결 요구·관계:** [REQ-FRM-001](../../FUNCTIONAL_SPEC.md#fn-req-frm-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-001) · [REQ-FRM-002](../../FUNCTIONAL_SPEC.md#fn-req-frm-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-002) · [REQ-FRM-003](../../FUNCTIONAL_SPEC.md#fn-req-frm-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-003) · [REQ-FRM-005](../../FUNCTIONAL_SPEC.md#fn-req-frm-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-005) · [REQ-PRJ-006](../../FUNCTIONAL_SPEC.md#fn-req-prj-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-prj-006) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003)
- **호출 화면·소비자:** User Web — `/app/forms` 목록/템플릿·프로젝트 문맥, Owner 생성 / 폼 질문 편집, Owner / 폼 표시/설정 편집, Owner / 폼 공유의 링크/임베드/메일 탭, Owner / 프로젝트 개요의 연결 폼 / 고객 상세·기본 정보/프로젝트/청구서/폼/정보 탭 행동 중 `GET`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 폼 목록·상세·공유 선택지; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `GET /api/workspaces/:workspaceId/forms` · N. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormListRequest`:** query formId?:id,projectId?:id,clientId?:id,q?:string + C04. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `FormListResponse`:** 200 FormSummary[]{id,title,templateId,createdAt,contentRevision,settingsRevision,publishedVersion:null|int,responseCount} 또는 WorkspaceFormDetail{id,templateId,createdAt,content:{title,description,questions},contentRevision,settings:API-FORM-04의 전체 편집값(읽을 때는 [파일 참조](ASSET_API.md#consumers)로 투영),settingsRevision,published:null|{version,sourceContentRevision,sourceSettingsRevision,publishedAt,content,settings},shares:{id,clientId,contactId,projectId:null|id,publishedVersion,email,message,createdAt,deliveryStatus}[]}. 표시/편집본과 최신 게시 snapshot을 함께 구분한다. PRJ-006은 아래 프로젝트 요약만 사용하고 공유 수신자·메시지·제출 본문은 제외한다.
- **처리·데이터 연결:** 내부폼과명시고객/프로젝트share연결조회. 고객/담당자선택지는CLIENT/PROJECT조회재사용. 샘플로드는개발/표본이며API신설없음. [CLI-003 고객 탭](CLIENT_API.md#api-client-02)은 clientId 조건으로 Forms가 같은 공간·해당 고객에 명시적으로 연결된 **여러 폼의 응답**을 현재 권한으로 한 번에 투영한다. 각 행에 clientId·formId·응답 id·제출 snapshot의 제목·응답 displayName이 필요하다. 삭제한 응답·공유만 있고 미제출인 건·공개 응답의 이름/이메일 추측 매칭은 제외한다. 제출 본문·주소·첨부·공유 내역은 내리지 않는다. 권한 있는 전체 결과와 원래 순서를 복원하고 FORM-09는 선택한 폼의 응답을 다시 인가한다. Owner가 보낼 폼을 고를 때는 별도 일반 목록에서 응답 0건도 포함해 현재 게시된 폼 ID·편집본 제목을 표시한다. 실제 공유의 게시본과 구별한다. 구체 분기와 페이지 규격은 Forms 소유 단위에 남긴다. [PRJ-006](PROJECT_API.md#consumer)은 고객 탭과 다르게 같은 W·P의 명시 공유 또는 응답에 연결된 formId 합집합을 한 번씩 표시한다. 허용된 편집본 제목·생성 시각과 **해당 P** 응답 건수(공유만 있으면 0)가 필요하다. 5-21/22에서 응답·공유의 유효 상태와 전체 집계를 재확인한다.
- **저장·rollback·이력:** R: 읽기 전용. 원본 변경·rollback·outbox 없음. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** GET은 중복 실행 부작용 없음. 변경 key/outbox 불필요.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [질문 타입/한도](<../../../../FE/user-web/src/features/forms/model/form-editing.ts>) · [설정/이미지 검증](<../../../../FE/user-web/src/features/forms/model/form-settings.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../../../FE/user-web/src/features/forms/model/form-sharing.ts>) · [project-tabs.ts](<../../../../FE/user-web/src/features/projects/model/project-tabs.ts>) · [project-detail.tsx](<../../../../FE/user-web/src/features/projects/components/project-detail.tsx>) · [client-detail.tsx](<../../../../FE/user-web/src/features/clients/components/client-detail.tsx>). event key `onehand.form.list.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-02"></a>
## API-FORM-02 — 빈 폼·양식 복사 생성

- **연결 요구·관계:** [REQ-FRM-001](../../FUNCTIONAL_SPEC.md#fn-req-frm-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-001)
- **호출 화면·소비자:** User Web — `/app/forms` 목록/템플릿·프로젝트 문맥, Owner 생성 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 빈 폼·양식 복사 생성; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/forms` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormCreateRequest`:** body templateId:id|null(null=빈폼). path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `FormCreateResponse`:** 201 FormDetail. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 지원내용있는카탈로그검증→질문/선택지ID새로복사.
- **저장·rollback·이력:** T: 폼+초기내용/설정/복사참조+의도. 생성후편집취소는폼삭제아님. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-FORM-02+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>). event key `onehand.form.create.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-03"></a>
## API-FORM-03 — 폼 전체 질문 저장

- **연결 요구·관계:** [REQ-FRM-002](../../FUNCTIONAL_SPEC.md#fn-req-frm-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-002)
- **호출 화면·소비자:** User Web — 폼 질문 편집, Owner 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 폼 전체 질문 저장; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/forms/:formId/content` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormContentRequest`:** body expectedContentRevision:int,title:string1~200,description:string≤4000,questions:Question[] — ≤100. Question은 id?:id/clientQuestionKey(신규 초안 ID 대응),type:short/long/number/single/multiple/date/content/download/upload/dropdown/rating/website/phone,title:string1~1000,description:string≤4000,required:boolean,options:{id?:id/clientOptionKey,label:string1~500}[] — 선택형1~50,그 외 빈 배열,downloadAssetId:id|null. 기존 ID의 폼/질문 소속과 중복을 검사하고 신규 영구 ID는 서버 발급한다. 새 download 질문은 [수신 때 쓴 동일 키](ASSET_API.md#consumers)로 파일을 결합하며 기존 질문 파일을 다른 질문으로 옮기지 않는다. 배열 순서가 표시 순서다.
- **응답 DTO 후보 `FormContentResponse`:** 200 content,contentRevision. 새 질문 키와 영속 ID의 대응 및 저장된 download 참조를 복원할 수 있어야 한다. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 질문/선택지소속·고유ID와type별구조검증. content/download필수응답불가,download만편집첨부허용/파일필수.
- **저장·rollback·이력:** T: 내용+질문/선택지/파일참조+contentRevision. 설정/게시snapshot/과거응답불변. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-FORM-03+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [질문 타입/한도](<../../../../FE/user-web/src/features/forms/model/form-editing.ts>). event key `onehand.form.content.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-04"></a>
## API-FORM-04 — 폼 표현·captcha 설정 저장

- **연결 요구·관계:** [REQ-FRM-003](../../FUNCTIONAL_SPEC.md#fn-req-frm-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-003)
- **호출 화면·소비자:** User Web — 폼 표시/설정 편집, Owner 행동 중 `PUT`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 폼 표현·captcha 설정 저장; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `PUT /api/workspaces/:workspaceId/forms/:formId/settings` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormSettingsRequest`:** body expectedSettingsRevision:int,backgroundAssetId:id|null,coverPreset:boolean,logoAssetId:id|null,displayLogo:boolean,logoAlignment:left/center/right,titleAlignment:left/center/right,submitAlignment:left/center/right,font:Arial,textColor:string,formColor:string,pageColor:string,submitColor:string,submitTextColor:string,captcha:boolean. 다섯 색은 #RGB/#RRGGBB/#RRGGBBAA를 각각 검증하며 세 정렬을 하나로 합치지 않는다.
- **응답 DTO 후보 `FormSettingsResponse`:** 200 settings,settingsRevision. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 이미지2MB·HEX3/6/8자리검증→내용과별도설정저장.
- **저장·rollback·이력:** T: 설정+파일참조+settingsRevision. 게시/응답불변. captcha선택을실제검증성공으로간주안함. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-FORM-04+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** C05 공통: 입력/관계400, 인증401, 권한403/은닉404, revision·상태409, 저장/조회503. 초안 보존과 동일 의도 복구. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [설정/이미지 검증](<../../../../FE/user-web/src/features/forms/model/form-settings.ts>). event key `onehand.form.settings.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-05"></a>
## API-FORM-05 — 저장 내용·설정 게시

- **연결 요구·관계:** [REQ-FRM-004](../../FUNCTIONAL_SPEC.md#fn-req-frm-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-004)
- **호출 화면·소비자:** User Web — 폼 게시/미리보기, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 저장 내용·설정 게시; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/forms/:formId/publications` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormPublishRequest`:** body expectedContentRevision:int,expectedSettingsRevision:int. path 변수는 모두 필수 ID(C03), 지정하지 않은 query/body는 없음; header/cookie/의도 전달은 [C03](COMMON.md#wire). null/누락/빈 문자열은 C03 및 연결 기능명세 입력 검증을 적용.
- **응답 DTO 후보 `FormPublishResponse`:** 200 publishedVersion,publishedAt,formId. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 저장본둘다검증→최신게시snapshot확정. 두 원본 판본이 그대로면 기존 게시 ID와 [파일 참조](ASSET_API.md#consumers)를 유지한다.
- **저장·rollback·이력:** T: 새 게시 snapshot+버전/시각+게시용 파일 참조+의도. 동일 판본은 참조를 새로 만들지 않는다. 응답snapshot/기존응답유지. 확정후GET실패는재게시아닌조회복구. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-FORM-05+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 로컬 확정만이면 outbox 불필요; 이 항목에 별도로 보류된 부작용은 조건 충족 전 실행하지 않음.
- **오류·FE 복구:** 409 저장본변경,400 잘못된저장본. 미저장FE초안을게시하지않음. [C05](COMMON.md#errors). 조회 실패와 0건 구분; 명령 확정 후 재조회 실패는 저장 ID로 조회만 복구. 취소는 이미 확정한 업무 rollback이 아님.
- **호환·5단계 잔여:** 신규 후보. 현재 전용 폼/응답 API 없음. 기존 public-contact/support 요청에 폼 응답을 억지로 저장하지 않음. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [use-form-publication](<../../../../FE/user-web/src/features/forms/hooks/use-form-publication.ts>). event key `onehand.form.publish.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

<a id="api-form-06"></a>
## API-FORM-06 — 폼 메일 공유 의도

- **연결 요구·관계:** [REQ-FRM-005](../../FUNCTIONAL_SPEC.md#fn-req-frm-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-005)
- **호출 화면·소비자:** User Web — 폼 공유의 링크/임베드/메일 탭, Owner 행동 중 `POST`에 해당하는 명시 조회/확정만 호출.
- **담당·목적:** Forms application; Client/Project/Assets/메일 port. 폼 메일 공유 의도; D10 중 연결 요구의 객체만 사용.
- **HTTP·접근:** `POST /api/workspaces/:workspaceId/forms/:formId/shares` · O. [C02](COMMON.md#access)의 계정/공간/대상 검증을 함께 적용.
- **요청 DTO 후보 `FormShareRequest`:** body clientId:id,contactId:id,projectId:id|null,message:string≤4000. 현행 sendForm은 접수/확정 시 최신 게시 버전을 snapshot에 기록하며 expectedPublishedVersion 입력을 요구하지 않는다.
- **응답 DTO 후보 `FormShareResponse`:** 202 share{id,version,deliveryStatus,publicPath};실제전달확인은GET상세. 명시된 삭제204는 DTO 없음. 목록은 [C04](COMMON.md#lists), nullable은 C03. ID/행위자/확정시각/revision/계산합계/검증된 공급자 결과는 서버가 결정.
- **처리·데이터 연결:** 같은 고객의 이메일 담당자/선택 프로젝트·게시 존재 검증→현재 게시 버전과 수신 이메일/메시지로 공유 이력 확정. 링크/임베드 복사는 HTTP 없이 수행한다. 이후 공개 링크는 최신 게시본을 읽으며 공유 당시 버전을 영구 공개본으로 고정하지 않는다.
- **저장·rollback·이력:** E: 공유+전달의도T→메일DB밖→결과T. 공유링크는최신게시조회, 응답귀속은이share로만결정. [C06](COMMON.md#atomicity)의 T/U/E/H를 적용. 본 데이터와 그 변경을 증명하는 업무 이력은 같은 확정 구간; UI 열기/닫기는 이력 생성 사유가 아님.
- **중복·외부·후속 처리:** 동일 의도는 `API-FORM-06+대상+사용자/공간` 범위의 같은 키·같은 입력으로 복구(C06). 외부 결과는 provider port에서 검증; durable 후속/결과 불명 기록 필요 후보, 구체 provider 방식은 보류.
- **오류·FE 복구:** 400 수신/관계/메시지,409 미게시/동일 의도 다른 입력,502/503 외부 전달. 확정 후 실패는 해당 share 결과 조회, 다른 공유를 생성하지 않는다. [C05](COMMON.md#errors) 적용.
- **호환·5단계 잔여:** 신규 후보. 현재목메일성공과실제전달분리. 이메일입력으로자동고객생성안함. FE adapter가 기존 store 모델/오류를 유지하며 DTO에 매핑한다. 세부 필드/enum/ID·error envelope·페이지·동시성/보존은 [C11](COMMON.md#deferred).
- **근거·관측:** [form-types.ts](<../../../../FE/user-web/src/features/forms/model/form-types.ts>) · [create-form-store.ts](<../../../../FE/user-web/src/features/forms/data/create-form-store.ts>) · [form-sharing.ts](<../../../../FE/user-web/src/features/forms/model/form-sharing.ts>). event key `onehand.form.share.succeeded/failed/replayed` 후보; requestId/민감정보 제거는 [C09](COMMON.md#observability). 후속 코드/DB 한글 주석은 [C10](COMMON.md#comments).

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
