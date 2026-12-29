# 폼 작성·게시·공유와 공개 제출·응답 데이터 계약

2026-12-27 KST · **draft** · [5-21](../../DETAILED_DESIGN_PLAN.md#unit-5-21) 별도 검토·보완 완료 · [검토 기록](../../EXECUTION_PLAN.md#stage5-21-review-20261227) · [작성 기록](../../EXECUTION_PLAN.md#stage5-21-draft-20261227) · [FORM-01~06](../API-SPEC/FORM_API.md#internal) · [공통 DB](COMMON.md) · [5-22 별도 검토·보완 완료](#public-data) · [별도 검토 기록](../../EXECUTION_PLAN.md#stage5-22-review-20261227)

D10 중 Forms가 편집 원본과 게시 당시본, 공유 접수·전달, 내부 명령 결과를 소유한다. 아래 모델은 모두 **신규 설계 후보**다. 1~6절은 5-21, 4절의 삭제 확장과 7~8절은 5-22의 공개 제출·응답·삭제·접수 확인이다. 이 문서는 Prisma 변경이나 가동 중인 DB의 증거가 아니다.

<a id="model"></a>
## 1. 업무 수명과 물리 사전

| 값·소유자 | 변경 조건과 충돌 범위 | 소비자·수명 |
| --- | --- | --- |
| Form F | 생성 때 공간·생성자·원본 카탈로그 고정. 게시·공개 제출 순서를 정하는 안정된 부모 | 목록·현재본·검색 후보·활동. 고객/프로젝트는 폼의 소유자가 아니다 |
| FormContent C.revision = 목 WorkspaceForm.revision = contentRevision | 0부터, 03이 기대값 일치 시 명시 저장마다 +1. 같은 값 포함 | 질문·선택지·제공 파일, 제목 검색. 설정 저장으로 변경하지 않는다 |
| FormSettings S.revision = settingsRevision | 0부터 04만 같은 규칙 | 표현·captcha, C와 동시 저장 가능. 회사 settingsRevision·brandingRevision과 개인 표시 설정 무관 |
| FormPublication P.version = published.version | 폼별 첫 1, 새로운 저장 쌍마다 +1. 목 sourceRevision은 sourceContentRevision, sourceSettingsRevision은 S 판본 | 두 출처는 그때의 정수다. 최신 P만 공개, 옛 P는 응답과 당시 이력 해석용 |
| FormShare H.publishedVersion | 06 접수 T에서 읽은 P.version 고정. 외부 처리 상태와 별개 | 발송 이력·프로젝트 연결·명시 응답 귀속. URL이 열릴 때는 다시 최신 P |
| FormCommand K | 키별 최초 결합 및 결과. C/S/P와 독립 | 같은 저장을 재실행하지 않고 생성 ID·새 질문 ID·당시 결과 복원 |
| FE store.version·contextRevision·초안 | 목 reset·접근/방문 교체·로컬 입력의 수명 | 서버 판본으로 보내지 않는다. 목록 캐시·편집본·게시본을 하나로 갱신하지 않는다 |

하나의 Form에 두 판본을 두면 조건은 독립이어도 같은 행 쓰기가 대기한다. F는 생성 정보가 고정된 기준점, C/S는 각각 한 행이다. C의 질문은 최대 100개, 선택지는 질문당 50개이고 항상 전체 검사·교체한다. **정렬된 JSON 배열**을 택한다. 개별 질문 검색·부분 갱신·답변에서 편집 행으로 FK가 필요한 소비자가 없다. 관계형 Question/Option이면 부모별 ID FK와 `DEFERRABLE INITIALLY DEFERRED UNIQUE(parentId,position)` 또는 충돌 없는 임시 영역·마지막 조밀 순번 검사가 필요하다. 즉시 UNIQUE 아래 1↔2 순차 UPDATE는 중간에 실패한다. 여기서는 배열 첨자에서 0부터 position을 파생하고 ID·귀속을 별도 검증한다. 옛 응답을 위해 편집 이력을 무한 복사하지 않는다.

아래 표의 모델명·필드명이 Prisma와 PostgreSQL 인용 이름이다. 개별 열의 한글 설명은 기재 순서대로 COMMENT 기준이다. `?`만 SQL NULL, 그 외 필수, 초기값은 명시 INSERT이며 DB default 없음. ID=String @db.Uuid / uuid, 글=String @db.Text / text, 수=Int / integer(0..2147483647, 양수는 1부터), 시=DateTime @db.Timestamptz(3) / timestamptz(3), 참=Boolean / boolean, 문서=Json @db.JsonB / jsonb, 지문=Bytes @db.ByteA / bytea 길이 32. 열거는 동명 Prisma/PostgreSQL enum, 소문자 API 값과 명시 대응. 새 영속 id는 서버 난수 UUID v4, 충돌 시 전부 rollback, 과거·다른 부모 ID 재사용 금지. 시각은 잠금 후 DB clock_timestamp() 밀리초 UTC다. 동일 시각 허용, 이전 사건보다 이른 값·시계 이상이면 확정/기한 해제 보류, 판본으로 선후를 판단한다.

- W=workspaceId ID → Workspace.id. M/A=membershipId/actorId ID는 각각 (M,W)→WorkspaceMember(id,workspaceId), (A,W)→Actor(id,workspaceId). [소속](WORKSPACE_TEAM.md)의 같은 인증 User, M.userId, A.workspaceMemberId=M 및 WORKSPACE_MEMBER 단일 사람을 검사한다. FK만으로 사람이나 현재 권한을 증명할 수 없다. 직원·회사 담당자·공개 방문자·메일 실행자를 혼합하지 않는다.
- F키=(formId,W)→Form(id,workspaceId). 외래키는 아래 H→E의 삭제 동작 한 곳을 제외하고 ON DELETE/UPDATE RESTRICT, 참조 UNIQUE는 비부분·비지연이다. nullable 복합 FK의 MATCH SIMPLE 우회는 각 분기의 IS NULL/IS NOT NULL로 막는다. CHECK는 모든 분기를 `(...) IS TRUE`로 닫고 JSON null·누락·SQL NULL을 구별한다.
- 행 내 타입·상한·필수 조합은 CHECK, 불변 열·조건부 전이는 BEFORE OLD→NEW, 행 사이 완전성은 같은 잠금 아래 application 검증과 양쪽 부모/자식 변경에 대한 DEFERRABLE INITIALLY DEFERRED constraint trigger로 commit 직전 재검사한다. 기존 FK 확인과 SQL 직접 쓰기 권한 제한을 병행한다. Prisma scalar/관계·PK·비부분 유일·일반 인덱스 외 부분 인덱스, 함수·전이·지연 검사는 별도 SQL이다.

### Form · 공간의 독립 폼과 최초 생성 근거

| 열 | 타입·출처 | 의미·제약 |
| --- | --- | --- |
| id, workspaceId | ID PK, W | 폼과 소유 공간. UNIQUE(id,workspaceId) |
| templateId, templateVersion | 글?, 양수? | 빈 폼은 둘 다 NULL. 복사는 서버 지원 카탈로그의 불변 키·규격. 템플릿 삭제와 무관 |
| membershipId, actorId, createdAt | M/A, 시 | 최초 생성 소속·사람·확정 시각. 이후 변경 금지 |
| publishedVersion | 수 0 | 마지막 게시 순번. 최신 행 유실을 미게시·구 게시로 잘못 읽지 않도록 관리한다 |

INDEX(W,createdAt,id) 목록·활동. F당 C/S 각 정확히 1, P·H 각 0..N. F 생성→C/S→필수 이력·K 순으로 공동 확정한다. F는 최초 publishedVersion=0. 05의 새 P가 있을 때만 같은 T에서 +1, 다른 열 변경 금지. 최신 ID FK는 두지 않는다. 누락 C/S, 최신 P 누락·미승인 순번 단절은 읽기 실패로 격리한다.

### FormContent · 현재 저장한 질문 전체

| 열 | 타입·출처 | 의미·제약 |
| --- | --- | --- |
| formId, workspaceId | ID PK, W · F키 | 소유 폼, 공간. F와 1:1 |
| revision, membershipId, actorId, changedAt | 수, M/A, 시 | 최초 0과 생성자, 이후 03의 마지막 저장 판본·소속·사람·시각 |
| title, description | 글, 글 | 폼명·안내 원문. [03 한도](../API-SPEC/FORM_API.md#api-form-03) |
| questions | 문서 | 순서대로 저장한 요소. 빈 배열도 유효 |
| questionCount | 수 0..100 | 최초/교체 시 동일 배열에서 산출. 같은 순수 JSON 검사 함수의 계산값과 일치 CHECK. 목록 검색·표시에서 큰 JSON 반복 해제 방지 |

`questions[]`는 정확히 `{id,type,title,description,required,options,attachmentRefId}`. 각 옵션은 `{id,label}`, ID는 정규 UUID 문자열. C.questions는 현행 고정 규격 1이며 변경 시 전환 전 스키마 구별자·구 reader가 필요하다. attachmentRefId는 download의 FORM.DOWNLOAD refId 문자열, 나머지 JSON null. [타입표](../API-SPEC/FORM_API.md#types)와 같은 닫힌 키·형·길이·불리언·배열·조건을 재귀 검사한다. DB UTF8에서 IMMUTABLE 길이 함수는 문자별 유니코드 값이 65535보다 크면 2, 나머지는 1로 합산(빈 문자열 0), ECMAScript trim의 TAB/LF/VT/FF/CR, SP·NBSP·1680·2000~200A·2028·2029·202F·205F·3000·FEFF(hex)를 비공백 판정에만 사용한다. btrim 기본이나 char_length 단독은 다르다. jsonb 변환 전에 중복 키를 거부한다. DB는 버전별 순수 검증 함수로 키 집합과 jsonb_typeof를 먼저 확인하고 잘못된 값은 false, 함수 변경 시 새 제약을 재검증한다.

전체 Q ID와 전체 option ID의 합집합 안에서 중복 금지, 기존 옵션은 같은 Q에서만 유지. BEFORE/저장 port가 잠근 OLD에서 유지·명시 삭제를 분할하고 서버 할당 ID와 새 파일의 임시 키 대응을 대조한다. 이전 응답의 식별자는 (P.id,질문 id,선택지 id)다. 같은 질문의 타입이 바뀌어도 P를 넘어 해석하지 않는다. 질문 수는 content/download를 제외해 쓰기 때 계산한다. 목록용으로 전체 JSON을 앱에 적재하지 않는다. 성능은 큰 배열 및 검색에서 측정한 후 파생 열/인덱스 여부를 판단한다.

### FormSettings · 저장한 표시·제출 선택

| 열 | 타입·생성값 | 04 입력·의미 |
| --- | --- | --- |
| formId, workspaceId | ID PK, W · F키 | 설정 대상, 공간. F당 한 행 |
| revision, membershipId, actorId, changedAt | 수 0, M/A, 시 | 설정 판본과 마지막 저장 소속·사람·시각 |
| backgroundRefId | ID? NULL | backgroundAssetId로 연결한 배경, NULL은 이미지 없음 |
| coverPreset | 참 빈 폼 false, 양식 true | 표본 그라데이션. 파일 선택·배경 제거 시 false. 이미지와 동시 true 불가. 한 번 제거한 표본을 04로 새로 켜지 않는다 |
| logoRefId | ID? NULL | logoAssetId로 연결한 이 폼의 로고, NULL은 제거 |
| displayLogo | 참 true | 표시만 제어, false여도 로고 참조 유지. 파일 없으면 편집 표시 자리만 허용 |
| logoAlignment, titleAlignment, submitAlignment | FormAlignment 각각 CENTER, LEFT, CENTER | 로고·제목·제출 버튼의 독립 정렬. LEFT/CENTER/RIGHT ↔ left/center/right |
| font | 글 Arial | Arial만 허용, 임의 CSS·웹폰트 금지 |
| textColor, formColor, pageColor | 글 #071b14, #ffffff, #fafafa | 글자·폼 카드·페이지 바탕 원문 |
| submitColor, submitTextColor | 글 #55aa2e, #ffffff | 버튼 바탕·문구 원문 |
| captcha | 참 false | 제출 확인 사용 선택. 공개 제출 성공 증거가 아니다 |

다섯 색은 ASCII # 다음 16진 3/6/8자리 전체 일치(끝 개행 포함 다른 문자 금지). 대소문자·알파 보존. 이미지→표본→pageColor 우선순위, 미입력 중 미리보기용 색 대체를 저장하지 않는다. C/S에서 formId·W 변경, R 동결/점프, changedAt 역행 금지. 03은 S를, 04는 C를 다시 쓰지 않는다.

<a id="publication"></a>
### FormPublication · 게시할 때 확정한 전체 판본

| 열 | 타입·출처 | 의미·제약 |
| --- | --- | --- |
| id, workspaceId, formId | ID PK, W, ID · F키 | 게시 식별자·공간·폼. UNIQUE(id,formId,workspaceId) |
| version | 양수 | 게시 순번. UNIQUE(formId,version) F의 현재 순번 1건과 중복 방지 |
| sourceContentRevision, sourceSettingsRevision | 수, 수 | 잠근 C/S의 판본. UNIQUE(formId,sourceContentRevision,sourceSettingsRevision) |
| schemaVersion, snapshot | 양수 1, 문서 | 렌더링·해석 규격과 불변 저장본. JSON null 금지 |
| membershipId, actorId, publishedAt | M/A, 시 | 최초로 이 쌍을 게시한 소속·사람·시각 |

- 업무 경로에서 P는 INSERT 전용. 최신=F.publishedVersion과 일치하는 같은 F의 최대 version. 0이면 P 부재, 양수이면 해당 행 정확히 1개가 필수다. 첫 행/후속은 F 배타 아래 1/직전+1만 허용, 출처 둘 다 비감소·적어도 하나 증가. 동일 쌍은 원 행·시각을 그대로 쓴다. 상한에서도 같은 쌍 확인 가능. 매 읽기마다 이력 전체를 스캔하지 않는다. 순번·출처 손상과 복원 시 누락은 쓰기/이행 대사에서 차단한다.
- v1 필수 키는 `{content:{title,description,questions},settings:{backgroundRefId,coverPreset,logoRefId,displayLogo,logoAlignment,titleAlignment,submitAlignment,font,textColor,formColor,pageColor,submitColor,submitTextColor,captcha}}`. C와 같은 요소·ID·선택지·순서, 정렬은 API 소문자, 모든 파일은 **P 소유 새 참조**로 바꾼다. NULL 파일은 JSON null. 고정 연락처 영역과 표현 규칙도 schemaVersion별 호환 reader가 책임진다. 당시 언어별 브라우저 픽셀·외부 페이지 바이트 보증은 없다.
- 검증 함수와 지연 검사로 새 P와 잠근 C/S의 파일 외 값 완전 일치, 파일은 원 assetId·보호된 이름·종류·슬롯 일치, 양방향 누락/잉여 없음 확인. 발행 뒤 C/S 변경을 과거 P에 재대조하지 않는다. 이중 저장 checksum만으로 이 관계를 증명할 수 없다. 별도 게시 질문 테이블 없이 P 한 건으로 응답 해석, 원본 변경과 격리. 구 규격 reader가 없으면 수정·공개·이행을 차단하고 최신 설정으로 재구성하지 않는다.
- 최대 텍스트 200+4000+100×(1000+4000+50×500)=3,004,200 UTF-16 단위. 유니코드 원문은 UTF8 최대 약 9 MB, JSON 이스케이프는 값당 최대 6바이트/단위에 키·ID·삭제 목록이 추가된다. 유효 최대 정규 표현을 수용하도록 03 요청 해제 후 32 MiB 후보, 06·04 각각 64 KiB, 02·05 각각 4 KiB. 바이트 초과는 파싱 전/중 413, 과도한 공백·중첩·거대 배열을 제한한다. 파일은 별도 전송한다. 한 건씩 파싱·검사, JSONB/TOAST·WAL·메모리 복사·proxy/BE parser·대량 게시 비용은 Q-026 규모 확인 전 보장하지 않는다.

<a id="files"></a>
## 2. 파일 소유와 공개 경계

[AssetObject·AssetLink](ASSET.md)와 [ASSET-01·02](../API-SPEC/ASSET_API.md)의 저장소·수신·정리 계약을 사용한다. F가 이미 있으므로 X-Asset-Draft 없이 targetId=F. assetId는 바이트, refId는 연결, slotId는 같은 용도 안의 안정된 위치다.

| 단계 | 소유·슬롯·신청 | 검사와 수명 |
| --- | --- | --- |
| 03 download | O가 FORM_DOWNLOAD 1개를 먼저 수신. 기존 childId=질문 ID(저장 타입이 달라도 같은 F의 질문인지 검사), 신규 clientChildKey=clientQuestionKey | T2에서 확정한 Q ID로 FORM/F/DOWNLOAD/Q에 CURRENT. 유지 시 해당 Q의 기존 ACTIVE만 허용. 다른 질문·신규 키로 이동·중복 금지 |
| 04 background, logo | O가 FORM_BACKGROUND·FORM_LOGO 각 0..1. FORM/F/BACKGROUND 또는 LOGO/F | 같은 슬롯 유지 또는 자기 임시 파일 소비. 제거/교체만 기존 참조 종료. 숨김은 연결 유지 |
| 05 게시 | PUBLICATION/P.id, 단일 slotId=P.id, DOWNLOAD는 Q ID | 각각 새 SNAPSHOT ACTIVE, boundRevision=P.version. 숨긴 로고도 원본 재현을 위해 보호하며 P의 공개 허용 목록에서는 제외 |
| 07 공개 읽기 | 최신 P의 표시 이미지·제공 파일만 PublicAssetRef → ASSET-02 | P 목적 및 현재 W/F/P·slot·refId·assetId를 다시 검사한다. 내부 FORM, 응답 파일, 숨김·이전 공개 파일은 거절 |
| 08·09 인계 | 제출 증명 S 범위의 FORM_ANSWER, RESPONSE/응답 ID/ANSWER/게시 Q ID | upload만 답변별 0..1. 제출 T에서 해당 P에 귀속하고 응답자에게 열람권을 발급하지 않는다. 권한 있는 내부 응답 소비만 02 |

1. 각 1..2,097,152바이트. download/답변은 PDF·text/plain·PNG·JPEG·WebP, 로고/배경은 뒤 세 이미지. 브라우저 File.type과 accept만 신뢰하지 않고 5-5의 확장자·MIME·실제 내용·안전한 표시명과 안전한 바이트 응답 검사를 따른다. 편집본 최악 100+2개, 213,909,504바이트, 새 총량 정책 없음. 신규 수신 실패·폼 실패·미저장 삭제 시 5-5의 미연결 STAGED·실패 잔여만 정리 대상이다. 실패한 저장을 위해 기존 연결을 먼저 지우지 않는다.
2. 같은 TransactionContext에서 부모 잠금 후 assetId 정렬로 객체, refId 정렬로 기존 참조를 잠그고 소속·신청자·용도·유효시간·공간·슬롯과 판본을 재검사한다. 기존 교체분부터 RETAINED/RELEASED, 새 연결, 부모·K·이력을 한 번에 확정한다. 재정렬은 슬롯 유지. S의 두 nullable refId는 AssetLink.id FK, C/P JSON 내부는 FK처럼 보지 않는다. 5-5의 다형 부모 검사와 반대편 트리거로 공간·현행 ACTIVE/구 판본 보존 상태·소유·용도·상대 집합을 보장한다.
3. 재게시 T에서 옛 P를 공개에서 제외하고 [보존 기준](ASSET.md)에 따라 응답·법적/복구 의무가 남은 참조는 RETAINED로 지킨다. 공개 교체와 동시에 예전 P의 새 바이트 요청을 거절한다. 마지막 근거 종료 후에만 RELEASED. 정리자는 업무 부모를 역순으로 잠그지 않고 객체 배타 잠금 후 새 SQL로 보호 참조를 재확인한다. 정리 선점 시 신규 연결 거절, 참조 선점 시 정리 거절이다. ASSET-02는 최초 인가 후 DB 밖에서 유한 버퍼로 읽는다. 삭제·버전 불일치·길이/digest 실패 시 부분 전송 금지. 전송 직전 별도 짧은 T에서 현재 자격·부모·판본·참조·세션 공유 잠금 후 새 SQL로 다시 인가한다. 재게시·회수·삭제가 먼저면 버퍼를 버린다. 이미 보낸 바이트는 회수할 수 없다.

<a id="share"></a>
## 3. 메일 공유와 외부 처리

### FormShare · 수신자 한 명에 대한 접수 사실과 후속 작업

| 열 | 타입·출처 | 의미·제약 |
| --- | --- | --- |
| id, workspaceId, formId | ID PK, W, ID · F키 | 공유 ID·공간·폼. UNIQUE(id,formId,workspaceId) |
| publicationId, publishedVersion | ID, 양수 | (publicationId,formId,W)→P. 지연 검사로 같은 P.version 보증. P의 title을 쓰므로 제목 중복 열 불필요 |
| clientId, contactId, projectId | ID, ID, ID? | (clientId,W)→Client, (contactId,clientId,W)→ClientContact, 선택 (projectId,W)→Project. NULL은 프로젝트 미지정. [프로젝트](PROJECT.md)의 실제 clientId를 잠금 아래 확인 |
| recipientName, recipientEmail, message | 글, 글, 글 | [담당자](CLIENT.md)의 확인한 이름 1..200·이메일 1..254와 메시지 원문 0..4000. 관찰값과 서버 값 일치 후 서버 연락처를 복사 |
| membershipId, actorId, createdAt | M/A, 시 | 최초 공유 소속·사람·접수 시각. 발송 확인 시각과 별개 |
| routeVersion, providerScopeId, dispatchKey | 양수, ID, ID UNIQUE | 승인된 불변 발신·공개 origin·본문 서식 규격, 공급자 계정/환경 범위, 서버 발급 외부 요청 식별자. UNIQUE(id,workspaceId,providerScopeId) |
| state, version, changedAt | FormShareState, 수 0, 시 | 아래 상태, 행 전이 판본, 최근 처리 시각(최초 createdAt) |
| leaseGeneration, leaseHash, leaseUntil | 수 0, 지문?, 시? | 처리 세대와 일회 처리권 검증값·기한. 둘은 CLAIMED/SUBMITTING/LOOKUP에서만 필수, 기한은 획득 뒤 |
| authorizedAt, authorizedGeneration | 시?, 양수? | 첫 외부 제출 허가 시각·세대. 둘 다 NULL에서 한 번만 함께 기록. 세대≤leaseGeneration |
| nextCheckAt | 시? | QUEUED의 최초 실행/재획득 또는 RECEIVED/UNKNOWN의 다음 조회 예정. QUEUED 필수, RECEIVED/UNKNOWN은 승인된 자동 조회가 남을 때만 필수, 나머지 NULL. 장기 불명은 자동 제출하지 않는다 |
| decisionEvidenceId, settledAt, conflictAt | ID?, 시?, 시? | 채택한 E, 최초 종결 시각, 검증된 상충 최초 기록. SENT/FAILED만 settledAt 필수. conflictAt은 해제·덮어쓰기 금지 |

id~dispatchKey는 불변이다. 공유 링크는 그때의 신뢰한 origin 규격과 W/F/H에서 재현한다. 고객·프로젝트 이름이나 현재 회사 로고를 임의로 넣지 않는다. 현행 FE는 별도 From·회사 문서·첨부·제목 입력이 없다. 서버의 검증된 발신 주체·문구·경로를 routeVersion으로 재현할 수 있고 승인된 경우만 허용한다. 회사·작성자 주소를 발신 주소로 대용하지 않는다. 가변 회사 값이나 추가 언어·자격을 써야 한다면 확인·복사·보안 계약 보완 전 실행 차단(Q-027). 인덱스 (W,projectId,formId) WHERE projectId IS NOT NULL은 프로젝트 합집합, (W,createdAt,id)는 홈 활동, (nextCheckAt,id), (leaseUntil,id)는 각 NOT NULL·비상충 후보만. 상태 전체에 인덱스를 늘리지 않는다.

### FormShareLease L · 처리권 발급 사실

| 열 | 타입·출처 | 의미·제약 |
| --- | --- | --- |
| shareId, workspaceId, providerScopeId | ID, W, ID | (shareId,W,providerScopeId)→H(id,W,providerScopeId). H와 같은 불변 실행 범위 |
| leaseGeneration, source | 양수, FormEvidenceSource | H가 획득 시 배정한 세대와 종류 SUBMIT/LOOKUP. PK(shareId,leaseGeneration), UNIQUE(shareId,W,leaseGeneration,source) |
| workerId | ID | 시스템 실행 자격에서 얻는 고정 실행 주체 식별자. 업무 Actor·브라우저 입력 금지 |
| issuedAt, leaseUntil | 시, 시 | DB 획득 시각과 만료, issuedAt < leaseUntil. 최초 H.createdAt 이상, 같은 H 내 발급 시각 역행 금지 |

Forms가 H의 후속 처리를 맡는다. H당 0..N, 기본값 없이 획득 T에서만 INSERT, 갱신·재발급 금지. 새 H 세대마다 L 정확히 하나, 역방향도 H의 같은 획득 전이·기한·유형을 검증한다. SUBMIT 발급은 호출 허가 전에 회수될 수 있으므로 같은 H에 여럿 가능하다. 허가는 H의 한 세대에만 있고 그 L의 issuedAt 이상 leaseUntil 미만에서만 가능하다. 미허가 L로 E를 만들 수 없다. leaseHash는 H의 현행 권한에만 둔다. 늦은 증거는 L의 실행 주체·검증 경로와 공급자 근거를 다시 인증한다. L은 외부 재시도 큐나 자격 원문 저장소가 아니다. PK는 H별 이력에도 사용하고 별도 작업 검색 인덱스는 H에만 둔다. E FK·지연 검사·복구 근거가 남은 L은 제거하지 않는다. 구 자료에서 발급 근거를 추정해 채우지 않는다.

### FormShareEvidence E · 제출·조회에서 검증한 개별 결과

| 열 | 타입·출처 | 의미·제약 |
| --- | --- | --- |
| id, workspaceId, shareId, providerScopeId | ID PK, W, ID, ID | (shareId,W,providerScopeId)→H(id,W,providerScopeId). UNIQUE(id,shareId,W) |
| source, leaseGeneration | FormEvidenceSource, 양수 | SUBMIT 최초 허가자 또는 LOOKUP 해당 조회자와 발급 세대. (shareId,W,leaseGeneration,source)→L의 같은 4열 |
| eventHash, payloadHash, keyVersion | 지문, 지문, 양수 | 범위 내 안정된 사건 식별 지문·내용 지문·검증키 판. UNIQUE(providerScopeId,eventHash,payloadHash) |
| outcome, observedAt, sentAt | FormEvidenceOutcome, 시, 시? | ACCEPTED 접수, SENT 발송 확인, REJECTED 확정 거절, NO_EFFECT 효과 없음 확증, UNCERTAIN 불명. 내부 관찰 시각. 발송 시각은 SENT에서만 공급자가 증명한 경우 허용 |

E는 추가 전용. 같은 H 아래 0..N건이며 각 사건의 세대는 해당 source에 실제 발급한 처리 이력이 있어야 한다. H를 먼저 만들고 E를 추가한 뒤 H.decisionEvidenceId가 **자기** E.id인지 (decisionEvidenceId,id,W)→E(id,shareId,W) FK(두 표 생성 후 추가, 최초 NULL, ON DELETE NO ACTION DEFERRABLE INITIALLY DEFERRED, UPDATE RESTRICT)와 결과 매칭 검사로 보장한다. L/E 파기 때도 양방향 검사한다. H별 시간순 대사 INDEX(shareId,observedAt,id). 신규 제출별 행·별도 outbox 대신 H가 단일 효과의 작업 원본이다. 조회만 반복할 수 있고 세대별 발급은 L, 종료는 필수 이력에 둔다. 늦은 증거는 현재 lease 하나에 덮을 수 없어 E를 분리한다.

| 현재 | 허용 전이·수행 자격 | 유지·실패 처리 |
| --- | --- | --- |
| QUEUED | 06 접수와 동시 생성. 처리자가 due 확인 후 CLAIMED, 세대+1. 미허가 종료 근거가 있으면 FAILED | 미허가·결정 없음. 장애 뒤 재탐색 |
| CLAIMED | 유효한 동일 세대만 SUBMITTING. 허가 전 만료/일시 중단은 QUEUED, 자격 상실 등 미제출 확정은 FAILED | 허가 전만 회수. FAILED 미허가 분기는 E 없이 미제출 사유와 이력 필수 |
| SUBMITTING | 허가 세대 고정 후 1회 제출. 검증 결과로 RECEIVED/SENT/FAILED, 응답 소실·불명·만료는 UNKNOWN | 제출 허가를 DB에 먼저 확정. 허가 뒤 QUEUED 복귀 금지 |
| RECEIVED / UNKNOWN | 접수 증거 있음 / 접수 여부 미확정. due에 LOOKUP, 세대+1 | 발송 확인 전이다. 이전 접수 증거는 조회 실패로 지우지 않는다 |
| LOOKUP | 유효 세대가 증거 대사 후 SENT/FAILED/RECEIVED/UNKNOWN. 만료·미발견은 기존 접수 근거가 있으면 RECEIVED, 그 외 UNKNOWN | 같은 경로·계정·dispatchKey의 결과만 조회. 새 제출 금지 |
| SENT / FAILED | 종결 유지. 검증한 늦은 사건 추가 및 상충 표시만 | 실제 도달·반송은 별도 증거가 필요하다. 기존 접수·공유 링크와 프로젝트 관계를 지우지 않는다 |

1. 후보 탐색은 ID만, 짧은 T에서 H를 다시 잠가 상태·기한·세대·version을 조건에 넣고 정확히 1행만 갱신한다. 허가 전에는 authorized 쌍 없음, 이후 필수. decision은 RECEIVED와 그 후의 조회에서 ACCEPTED, SENT에서 SENT, 허가 후 FAILED에서 REJECTED/NO_EFFECT, 나머지는 NULL. 점유 상태에서 벗어나는 전이에서 lease 두 열을 함께 비운다. 만료 시각만 지나고 회수 전이 전이라면 값은 남되 권한은 없다. 매 전이 version+1. conflictAt이 있으면 lease·예약 실행을 차단하고 일반 결과는 불명으로 투영한다. 상충이 생겨도 원 상태·이력을 위조하지 않는다. conflictAt이 생긴 행은 기존 상태별 열을 보존하되 모든 처리권의 유효 조건과 후보 쿼리에 conflictAt IS NULL을 추가한다.
2. 외부 효과를 내기 전 원 M/A의 현재 O·같은 고객·프로젝트 접근과 시스템 실행 자격·승인 경로·정확한 공유 당시본을 검사한다. 접수 후 새 이메일·새 P로 다시 만들지 않는다. 원 세션 토큰 보관 금지. 업무 위임 근거가 없으면 허가하지 않는다. 권한 회수가 먼저면 제출 차단, 허가 후에는 계정 정지·로그아웃으로 외부 효과가 사라지지 않는다. 별도 최소 대사 자격으로만 결과를 확인한다.
3. 허가 commit을 직접 확인한 보유자만 호출한다. 네트워크 직전에도 새 짧은 T에서 같은 H·L·실행자·세대·lease·미상충·허가 범위와 현재 위임 자격을 확인하고 T 밖에서 한 번만 호출한다. 검사 실패는 호출 중지·대사다. 확인 직후 중단된 실행자의 늦은 호출 가능성은 남는다. commit 불명은 재조회하고 허가가 남았으면 호출 여부 불명으로 대사한다. 허가 전 rollback이 입증되면 재획득 가능. 허가 직후 장애·호출 중 만료·성공 후 DB 장애는 동일하게 효과가 있을 수 있다. 다음 실행자는 조회만 한다. 옛 실행자가 멈췄다 늦게 제출할 수 있어 단순 미발견·timeout·키 만료는 미제출 확증이 아니다. 늦은 제출까지 공급자가 차단하고 기존 호출을 모두 종결했다는 증거 없이 FAILED로 풀거나 다른 경로로 재전송하지 않는다.
4. 제출 시 최초 허가 세대, 조회 시 실제 발급 이력과 일치하는 인증된 결과만 E에 받는다. lease 상실자는 증거만 제출한다. 현재 처리자/대사자가 H 잠금 아래 E 전체를 다시 평가해 결과·상태·필수 이력을 함께 commit한다. 이전 접수→발송은 정상 진전, 뒤늦은 접수로 발송을 되돌리지 않는다. 도착 시각만으로 순서를 정하지 않는다. 검증된 상호 배타 증거는 종결도 보존하고 격리한다. 증거 저장 실패 시 동일 증거 재수신/조회, 확인 불가 시 불명 유지.
5. 사건 키는 제공자가 보장하는 범위·사건 식별자, 내용은 dispatchKey·결과·검증한 사건값으로 길이 구분해 용도별 HMAC-SHA-256. 출처·관찰 시각은 중복 판정에서 제외한다. 동일 사건 동일 내용은 한 건, 같은 사건의 다른 내용·대상은 별도 E로 남기고 교차 공간 충돌은 이벤트 잠금 아래 관련 H를 정렬 재검사한다. 미검증 원문으로 타 공간을 격리하지 않는다. 구 키 대조 불가 시 중지. 토큰·SMTP 원문·전체 provider 응답을 보관하지 않는다. dispatchKey로 조회 불가하거나 별도 메시지 ID·webhook이 필요하면 보관·검증·경로를 보완할 때까지 확정 차단한다.
6. 지연 제출 차단·안정된 사건/키 수명·결과 확인·증거 재전달·실패/상충 판정·미발송 후 명시적 별도 공유 안전성은 Q-027이다. 실제 효과와 중복 배제 근거가 부족하면 장기 미결이 가능하다. lease만으로 정확히 한 번 전달을 보장하지 않는다. 별도 공급자 callback·대량 발송·운영 재전송 기능은 만들지 않는다.

<a id="commands"></a>
## 4. FormCommand · 내부 명령의 최초 결합과 원 결과

| 열 | 타입·출처 | 의미·제약 |
| --- | --- | --- |
| workspaceId, membershipId, actorId, intentHash | W, M/A, 지문 | PK(W,M,intentHash), 최초 O의 공간·소속·행위자·의도 |
| operation, state | FormOperation?, FormCommandState | 5-21 다섯 명령 및 [5-22 삭제](#delete-bind)(정리 전 필수), 네 상태 |
| bindingVersion, keyVersion, bindingHash, executionHash | 양수?, 양수?, 지문?, 지문? | 직렬화 규격·용도별 키 묶음·최초 입력·실행 세대. 앞 세 열은 정리 전 필수, 마지막은 BOUND 및 DELETE_RESPONSE의 APPLIED에서만 필수 |
| formId, projectId, publicationId, shareId | ID? 각각 | F키, (projectId,W)→Project, (publicationId,formId,W)→P, (shareId,formId,W)→H. 아래 분기 외 NULL |
| expectedContentRevision, expectedSettingsRevision | 수? 각각 | 원 명령이 확인한 C/S 판본 |
| routeVersion, providerScopeId | 양수?, ID? | SHARE만 최초 승인된 경로·계정 범위 고정, T2에서 동일성 검사 |
| predecessorHash, superseded | 지문?, 참 초기 false | 대체 시 이전 키 지문. (W,M,predecessorHash)→같은 표 PK, 대체 없으면 NULL. 대체된 CLOSED만 true. 자기 PK 지문 참조 금지 |
| result | 문서? | 02~06 APPLIED만 [성공 DTO](../API-SPEC/FORM_API.md#results) 그대로. 엄격한 operation별 키·형 검사. PII·메시지·입력·파일·자격 원문 없음 |
| boundAt, executeUntil, replayUntil | 시 각각 | 결합 시각 < 실행 마감 < 확인 마감. 최초 적용한 승인 정책에서 고정 |
| appliedAt, closedAt, retiredAt | 시? 각각 | 적용, 미적용 마감, 최소화. 각 상태에 해당하는 한 필드만 필수, BOUND 모두 NULL |

| FormOperation | BOUND·CLOSED → APPLIED에서의 대상과 기대값 | result 검사·별도 책임 |
| --- | --- | --- |
| CREATE | 대상 없음 → F, 기대 없음 | F와 최초 C/S=0. 독립 생성마다 다른 ID |
| SAVE_CONTENT | F, 기대 C만 | C+1과 clientQuestionKey/clientOptionKey의 새 ID 대응 전체. 소실 후 현재 배열에서 추측 금지 |
| SAVE_SETTINGS | F, 기대 S만 | S+1. 기존 로고가 바뀌어도 최초 결과 유지 |
| PUBLISH | F, 기대 C/S 모두 → P 추가 | P의 두 출처·버전·시각. 무변경 확인은 여러 K가 같은 P 가능 |
| SHARE | F, 선택 projectId, 경로, 기대 없음 → H와 P 추가 | 자기 H의 W/F/프로젝트·P·당시 version과 접수 시각, 202. 이후 발송 결과는 H/E |

- T1은 BOUND만 INSERT. T2에서 원 결합·기한 고정, BOUND→APPLIED는 boundAt≤appliedAt<executeUntil, 미적용 BOUND→CLOSED는 boundAt≤closedAt<replayUntil 또는 늦은 청소 시 마감 이후 시각으로 기록한다. 결과와 실행권 동시 보유 금지. 기한 밖에는 청소 지연에도 실행 불가. APPLIED/CLOSED→RETIRED는 replayUntil 이후, PK·A·state·세 기준 시각·retiredAt만 보존하고 superseded=false, 나머지 NULL. 지연 청소는 먼저 마감한다. 역전이·원 결과 갱신 금지. 미확정 외부 H가 있어도 SHARE의 K는 이미 APPLIED다. 확인 만료는 H 대사 종료 사유가 아니다.
- UNIQUE(W,M,predecessorHash) WHERE predecessorHash IS NOT NULL과 이전 K 잠금으로 단일 후속 보장. 대체의 자기 참조 FK는 이전 K가 존재한 뒤 새 K를 넣으므로 최초 생성에 순환 의존이 없다. 이전 K가 RETIRED여도 PK는 남는다. 새 K 최소화 시 선행 참조를 비우며, 이미 닫힌 이전 K로 다시 대체할 수 없다. K의 전이 때만 결과와 새 업무 행·기대 판본·신규 매핑을 지연 대조하고 그 뒤 더 최신 C/S에 옛 결과를 비교하지 않는다. UNIQUE(shareId) WHERE shareId IS NOT NULL. INDEX(executeUntil) WHERE state=BOUND와 INDEX(replayUntil) WHERE state IN (APPLIED,CLOSED)만 추가. 마감자는 후보별 같은 의도 잠금부터 획득한다.
- intentHash는 ASCII FORM-INTENT·0 바이트·원 UUID v4 네트워크순 16바이트의 SHA-256. W/M에서 모든 명령이 같은 키 영역을 쓴다. 02~06의 bindingVersion=1은 요청 결합과 해당 operation 결과의 reader를 함께 식별한다. 규격 1은 [설정의 결합 방식](INVOICE_SETTINGS.md)처럼 UTF8 고정 순서 배열, 중첩 객체는 DTO 키 사전순의 키/값 쌍 배열, 누락은 키 없음, UUID 소문자, 정수 십진, RFC 8259 최소 escape·공백 없음. 질문·선택지 순서 보존, 삭제 집합만 UUID 정렬한다. 지문은 소문자 hex로 직렬화한다. bindingHash는 `["FORM",1,W,M,A,operation,pathFormId또는null,request,predecessorHash또는null]`의 용도 전용 HMAC-SHA-256. request에서 replaceIntent 원문은 제외한다. SHARE 관찰값·파일 ID·기대 판본·원문 공백도 입력이다. executionHash는 별도 키로 `["FORM-EXEC",1,W,M,A,intentHash,User.id,M.revision,sessionId,loginVersion]`에 결합한다. refresh만으로 세대를 바꾸지 않는다. 현재 권한·기한·업무 상태는 별도 재검사한다. 대체 시 원 K의 intentHash·bindingVersion·keyVersion으로 현재 실행 주체의 **원 키용** 지문을 재현한다. 새 키용 executionHash와 직접 비교하지 않는다. 검증 키 회전 중 옛 규격을 기한 내 보존하고 규격별 재현 실패 시 503으로 중단한다.
- 서버가 보는 최초는 **유효한 T1 commit**이다. T1 이전 거절·rollback은 키를 점유하지 않는다. 단일 성공 행만 쓰면 T2 실패 뒤 같은 키로 타 문서·수신자를 채택할 수 있다. 03·04는 기대 판본, 05는 출처 쌍으로도 한 전이를 보호하지만 실패 후 최초 입력과 다른 명령까지 구별하고 이전 결과를 되돌려야 하므로 K 결합을 공유한다. 02·06에는 이미 처리한 동일 내용의 정상 반복도 있다. H만으로 생성·저장 복구 불가, InvoiceCommand의 청구 전용 열·실행 lease는 가져오지 않는다.
- 변경된 초안으로 다시 시도할 때 02·03·04·06만 replaceIntent 허용. 원 BOUND와 같은 실행 세대·W/M/A·operation·F(생성은 둘 다 없음)·기대값, 현재 대상 인가 및 서로 다른 새 키를 요구한다. 이전 SHARE는 프로젝트 변경 시 옛 J와 새 J도 확인한다. T1에서 이전 CLOSED(superseded=true)와 새 BOUND를 공동 확정한다. 새 키가 이미 있으면 그 결합/결과부터 확인하고 이전 행의 마감·파기를 다시 적용하지 않는다. 옛 T2 선행 APPLIED면 대체 거절, 대체 선행이면 옛 실행은 CLOSED. a→b와 a→c 중 하나만, b→a는 기존 키로 거절, b→c는 신규 키만. 대체 응답 유실은 b로 복구한다. a만 남으면 대체 사실까지만 확인한다. 05는 두 기대값이 전부라 변경 시 이전 판본 실행은 불가능하고 같은 쌍은 재확인만 한다. 동일 키/다른 입력·다른 명령·다른 F는 인가 후 409다. 요청 자체의 원 키가 먼저 APPLIED였으면 그 사용자에게 다시 적용을 권하지 않는다.
- unobserved 후 늦은 첫 요청은 여전히 실행 가능하다. 존재하지 않는 이전 키를 대체로 간주하지 않는다. FE는 별도 입력을 보존하고 불명 동안 변경 제출을 보류한다. 원 요청을 계속할 때만 동일 키·동일 입력을 보낸다. 명백한 미접수(전송 전 중단 등)·지속되는 미적용 마감 또는 아래 세대 회수 확인 뒤 새 키를 쓴다. 임의의 두 신규 키를 서버가 한 클릭으로 추론할 수 없다. 키 유실 시 현재 목록·저장본은 당시 성공 증명이 아니다. 특히 02/06은 대사 전 자동 반복 금지. 원 입력·첨부만 잃으면 결과 확인만 가능하다.

<a id="transactions"></a>
## 5. 잠금·동시성·전환

1. Forms application이 단계마다 **READ COMMITTED** T를 열고 하나의 TransactionContext를 관련 공개 port와 저장소에 전달한다. 예비 문법·인증 후 `["FORM-LOCK",W,M,intentHash]`의 규격 1 직렬화 SHA-256 첫 8바이트 signed big-endian bigint transaction advisory를 쓴다. 변경·마감 배타, result 공유. 대체는 실제 잠금 숫자를 중복 제거·오름차순으로 한 번에 확보한다. 외부 사건은 별도 T에서 FORM-EVENT·providerScopeId·사건 지문을 같은 방식으로 잠그며 의도 잠금과 중첩하지 않는다. 해시 충돌은 대기만 늘리고 새 SQL에서 전체 키로 확인한다.
2. 필요한 행만 User·자격→W→M·A→Project·참여→회사(실제 사용 시)→Client·Contact→F→C→S→P→H→L→E→응답 관련 보호 행→AssetObject→AssetLink→기기·세션→K→필수 이력 순이다. 종류별 PK 오름차순, W 간 사건은 전체 합집합부터 계획. 읽기는 FOR SHARE, 변경은 처음부터 FOR UPDATE. 사전 키 조회는 잠금 계획용, 대상 추가·승격 필요 시 rollback 후 재계획한다. 회수는 W/M, 계정 정지·세션 종료는 해당 보호 행 배타. 사용자 명령에서 lastSeen 등 숨은 갱신 금지. 세션 뒤 앞선 FK를 새로 잠그지 않도록 기존 참조 부모를 선점하고 새 행은 T 안에서 만든다. PUBLISH가 옛 PUBLICATION 링크를 RETAINED로 바꿀 때는 F 배타 아래 해당 P도 처음부터 배타로 잡는다.
3. T1은 현재 주체를 인가한 뒤 원 키를 새 문장에서 확인한다. 기존 키면 원 규격의 결합 대조와 상태별 재생·재개 분기로 간다. 신규만 현재 O·관계·구조·예상 판본·유효한 제출 범위를 검증해 결합한다. 02는 고정 manifest 판, 06은 승인 경로와 현재 수신자 관찰값을 결합한다. T2는 같은 키부터 다시 획득하고 원 입력·실행 세대를 검증한 뒤 최신 관계·값·잠근 판본을 재검사한다. 최종 조건부 쓰기 직전 세션·현재 권한·시각/기한을 확인한다. K 상태와 기대값별 UPDATE 1건 필수, 필수 이력까지 한 번에 commit. T2 실패는 업무 효과 없이 BOUND 유지, 확정적 미적용·세대 상실·기한 종료 시 같은 잠금으로 닫는다. APPLIED 재생은 현재 사람·O·대상 접근을 검사하되 최신 판본·연락처·파일·경로에 새 명령 검사를 걸지 않는다.
4. 03·04는 F 공유와 C 또는 S만 배타. 둘이 병행해도 상대 저장본을 덮지 않는다. 05는 F 배타 후 C/S 공유, 최신 P를 **잠금 뒤 새 문장**에서 읽는다. 게시 행 부재에 FOR UPDATE를 걸어도 최초 INSERT는 보호되지 않는다. F로 최초·후속 게시를 직렬화한다. 먼저 확정한 저장이 있으면 낡은 쌍은 409, 게시 선행이면 다음 저장은 새 초안만 남긴다. 동시 첫 게시는 같은 쌍이면 한 P·한 번의 F 순번 증가, 다른 쌍이면 현재 쌍만 허용한다. 파일 교체도 같은 순서로 보호한다.
5. 06은 F 공유 후 최신 P 공유로 접수 시점 고정. 05 선행이면 새 P, 06 선행이면 이전 P와 H가 먼저 commit한다. 07 조회와 08 새 제출은 F 공유에서 현재 P를 확인한다. 제출 선행이면 옛 P로 완료해 보존, 재게시 선행이면 옛 버전 새 제출 거절. **기존 접수 결과 확인이 새 제출 검사보다 우선**이다. 새 P로 답변·임시 파일을 자동 이전하지 않는다. 재게시 후 옛 URL 재조회는 최신만 제공한다.
6. GET은 보호 행 공유 후 한 SQL snapshot에서 목록·건수·권한 및 상세 C/S/P를 투영한다. 분리 SQL에서 서로 다른 시점을 합치지 않는다. 01·07·09의 일반 자료를 여러 문장으로 읽어야 할 때는 REPEATABLE READ READ ONLY에서 관찰만 하고 종료한다. 이어 별도의 짧은 READ COMMITTED에서 해당 경로의 보호 행을 공유 잠근 뒤 새 한 문장으로 현재 인가·반환 대상 집합·정렬·전체 건수와 노출 판(해당 F·C·S·P·H·R 및 파일 슬롯)을 대조한다. 07은 현재 공개 P와 해당 공유 문맥만, 09는 허용 응답만 비교한다. 접근 소실이면 폐기·기존 거절, 집합 변경이면 관찰부터 한 번 재시작하고 지속 실패는 읽기 실패다. 단일 SQL 경로와 명령 결과·11은 처음부터 짧은 RC에서 키 또는 부모 보호 뒤 판정한다. T1에서 얻은 snapshot을 T2로 넘기지 않는다. 타 F·W는 독립이다. lock_timeout < transaction 예산 < 요청 기한, 수치·재시도 횟수는 Q-026 실측 전 미확정이다. 기본 자동 명령 재실행 없음. 교착·timeout·유일 충돌은 T 밖에서 결과부터 확인, 확실한 rollback만 같은 입력·키로 제한 재시도한다. commit 불명은 새 키 금지.
7. 모든 수·세대는 bigint로 증가 가능성부터 검사하고 상한에서 순환 금지. H는 회수·조회 반복도 상한 전 확장 대상이다. 여유 부족 시 신규 허가를 멈추고 이미 온 E와 운영 대사 근거를 보존한다. 실행·확인·공급자 키·백업·공개 파일·응답·보안 이력의 기간은 서로 독립이다. [Q-005·026·027](../../OPEN_QUESTIONS.md) 확정 전 임의 기간이나 영구 파기를 가정하지 않는다. RETIRED에도 W/M/A와 키 지문은 식별 가능하다. 파기 의무와 재사용 방지·옛 요청 차단 가능성을 함께 승인하기 전 삭제하지 않는다. P/H/L/E와 K·M/A·파일의 보존 근거가 남으면 부모 CASCADE에 의존한 삭제를 차단한다.
8. [현재 BE](../../EXISTING_BACKEND.md)의 32개 모델에 전용 폼이 없다. generic Object/Attribute/Record와 View의 동적 값·화면 구성, PublicContactRequest·SupportRequest는 순서·공개 판본·접수 근거를 대체하지 못한다. 제거된 외부 이메일·FollowUp·Deal/Product 구조를 복구하지 않는다. [기존 인증](AUTH.md)과 소속 기반 위에 5-4~9의 후보·FK를 먼저 이행한다. F→C/S→P→H→L→E→결정 FK→K→양방향 검사·인덱스·권한 순. Prisma `/// 기능 : ...`와 모든 테이블·열·enum 값·NULL·단위·관계·보존·인덱스의 한글 설명을 SQL COMMENT ON TABLE/COLUMN 등과 대조한다.
9. 목 seed·loadSamples를 운영 backfill하지 않는다. 실제 이전 자료가 발견되면 W/M/A·ID 대응과 영속 이름, 당시 양식·참조·출처 쌍·공유·응답·외부 결과를 격리 복사해 개수·참조·중복·최신 순번과 대조한다. 유실 사본은 현재값으로 채우지 않는다. 읽기 호환 배포 → 옛 저장·공유 처리 차단과 진행 T 배출 → 마지막 확정분을 포함한 재대조 → 검증된 전체 PUT 가능 클라이언트와 새 처리 경로만 개방 순서다. 구 writer가 게시 직후 숨긴 질문이나 참조를 지울 수 있는 병행 구간을 두지 않는다. 이미 허가된 외부 효과는 별도로 대사한다. 부분 실패 시 새 쓰기·외부 작업을 멈추고 확정 자료와 발송 증거를 보존한 채 호환 reader로 복구한다. 백업 복원 후 K·P·파일·외부 고수위 대사 전 판본 재발급·재송신 금지. 구 규격·키 유실은 결과 불명으로 차단한다.

10. **보존 종료와 복구 경계**. 전체 옛 P 영구 보존 서비스는 없다. 최신 P와 H·응답·발급 세대 G(FK가 보호하는 게시 행)·결과·법적/복구 근거가 남는 P는 보존한다. Q-005 승인 뒤에만 보존 정리에서 F 배타→과거 P→관련 기록→파일 순으로 마지막 근거 종료와 공개 제외를 재확인한다. 참조 종료·파기 근거와 순번 기록을 함께 남기고, FK가 해소된 과거분만 정리한다. 승인된 공백은 최신 version과 순번 기록으로 구별한다. 최신 삭제·순번 재사용은 금지한다. 확인되지 않은 외부 효과가 있으면 H/L/E를 먼저 파기하지 않는다. H의 주소·이름과 메시지, C·P의 원문은 보호된 업무 저장소에만 두고 백업까지 접근을 제한한다. 보존 중 임의 문자열 치환은 응답/발송 근거를 훼손한다. 비식별화 또는 삭제 의무와 충돌하면 정책·키·복구 범위 결정 전 전환을 차단한다.

### 모듈 협력과 실패 전파

Nest 조립 지점에서 Forms use case에 아래 좁은 공개 port를 주입한다. 소유 application → 해당 모듈 adapter 단방향으로 연결한다. domain은 Nest·HTTP·Prisma·환경·구체 logger를 모른다. 파일 소비 역방향 검사는 별도 읽기 전용 판단자에 주입해 Forms 명령과 Assets 명령을 상호 import하지 않는다.

| 호출자가 넘길 값과 단계 | 소유자 반환·실패 |
| --- | --- |
| Forms → Auth의 현재 App 주체·Workspace.RequireAccess(User,W,M,R,N/O,선택 J,tx) | 활성 세션 세대·단일 A·현재 소속/참여 확인. 최신 기기·세션 최종 검사 실패는 확정 차단 |
| Forms → 프로젝트/고객 공개 조회(W,주체,projectId 또는 clientId·contactId,목적,tx) | 각각 접근 가능 프로젝트·소속 고객 ID 또는 현재 고객·이름·이메일 반환. 권한·귀속 실패는 전체 거절. HTTP 후보 조회 결과로 대체 금지 |
| Forms → Assets의 연결/복사(W,M,A,목적,소유/슬롯,assetId 또는 기존 refId,판본,tx) | 검증된 참조 집합 반환. 실패하면 같은 T rollback. 반대편 ASSET-01/02의 폼 판단자는 F·Q 또는 최신 P와 슬롯 접근만 판정하며 새 연결을 호출하지 않는다 |
| 01·홈 조합 → Forms/Responses의 읽기 투영(현재 범위,조건,tx), H 작업자 → 외부 adapter(고정 경로·dispatchKey·허용 발송값) | 읽기 실패를 0건으로 바꾸지 않는다. 외부 adapter는 T 밖에서 검증 대상 결과만 돌려주며 대사 전용 자격으로 임의 메일을 보낼 수 없다 |

필수 처리 이력에는 H.id·세대·종류·작업 주체·획득/허가/결정 시각·정규 사유·판본을 같은 T로 기록한다. E가 없는 허가 전 FAILED에는 미제출 근거가 있어야 한다. 기록이 없는 조회 세대나 출처를 받아들이지 않는다. 지급·금액·환율·세금·날짜 시간대 입력은 이 단위에 없으며 템플릿의 USD 질문은 답변 문자열일 뿐이다.

### 경합·복구 보충 조건

- 결과 조회와 재생은 대기 후 DB 시각 기준이다. 새 로그인에서 원 K를 조회했다고 기존 활성 세대의 BOUND를 닫지 않는다. 원 실행 세대의 회수·기한 종료·확정적인 재개 불가 증거가 있을 때만 같은 키 잠금 아래 마감한다. 주체·소속 판본 불일치는 실행을 막고, 옛 명령과 무관한 새 요청의 오류를 근거로 마감하지 않는다. API의 superseded와 이전 대상은 결과 보존 기간 내에만 유효하다.
- 불변 keyVersion이 필요한 HMAC은 비밀 저장소에서 용도·환경별 분리한다. 원 lease는 처리자에게만, leaseHash는 서버 난수 처리권의 SHA-256 비교값이다. 교체 기간에는 eventHash의 원 사건 키 규격을 providerScopeId 안에서 유지하고, 구·신 지문을 동시 사용해야 하면 모든 지원 판의 실제 잠금 키를 정렬 획득한 뒤 새 SQL에서 모두 대조한다. 대조할 수 없는 구간은 이벤트 중복 판정·재제출 중지다. 공급자가 안정된 사건별 ID를 주지 않는다면 동일 사건의 상태 변경과 충돌을 구별하는 계약부터 확인한다.
- H는 QUEUED·version 0·세대 0·changedAt=createdAt·nextCheckAt=createdAt으로 INSERT, 나머지 선택 상태 열 NULL이다. 허가 세대 ≤ 현재 세대, createdAt ≤ authorizedAt(있는 경우) ≤ changedAt, createdAt ≤ settledAt/ conflictAt(각각 존재 시) ≤ changedAt. 충돌이 있는 H는 발송/허가·재시도 조건이 모두 거짓이다. 현재 유효 처리자 또는 아래의 별도 대사 자격만 상태를 전진시키고, 늦은 증거는 현재 판단 T에 인계한다. 같은 사건의 반복은 version 증가 없음. 확인 기간·세대/판본 잔량 부족은 새 효과·신규 처리권 발급 이전에 차단한다.
- 허가·조회 재시도와 실패 이력에는 당시 W/H/세대/권한·결과 분류를 결합한다. 미허가 CLAIMED의 lease 만료는 이전 작업자가 허가 T를 통과할 수 없을 때만 되돌린다. 허가 뒤 일시 오류·호출자 중단은 조회만 가능하다. 명시적 효과 없음/영구 거절은 늦은 제출까지 배제된 경우만 종결한다. 연속 조회 간격·횟수·공급자 보장 종료 뒤 처리 미승인 시 자동 조회를 멈추고 근거를 유지한다. 발송을 DB rollback으로 보상하거나 이미 보낸 메일을 회수하지 않는다.
- 권한 거절·외부 증거 위조·오류 진단은 업무 성공 이력과 분리한다. 거절의 필수 보안 기록은 업무 rollback과 별도의 제한된 경로로 남기고 정상 읽기마다 업무 사건을 추가하지 않는다.

<a id="review-guards"></a>
## 6. 5-21 별도 검토로 구체화한 쓰기·복구 조건

### 행 검증과 명령 검증의 경계

- F INSERT는 0, C/S 각 한 행과 같은 M/A·W를 지연 검사한다. F의 UPDATE는 05만 `OLD.publishedVersion::bigint+1`과 같은 새 P, 같은 폼·공간·두 출처를 요구한다. P INSERT와 F 변경 양쪽에서 검사한다. F=0이면 P 없음, F>0이면 해당 P 존재·상위 순번 부재를 인덱스로 검사한다. 같은 쌍은 F도 쓰지 않는다. 모든 최신 읽기·복사·공개 인가에서 불일치는 READ_FAILED 또는 변경 중단이다. 최신 P가 없어도 그 전 P가 정상으로 보이는 MAX 단독 판정, 삭제 순번 재사용, P에서 F를 다시 가리키는 최신 ID 순환을 피한다. F/P가 함께 과거로 복원된 경우 이 값만으로 검출할 수 없으므로 외부 보존한 확정 순번·K·참조·사건과 대사할 때까지 공개도 중지한다.
- C의 questionCount는 읽기 최적화용 중복 한 열이다. 01 list의 가시 F, 09 list의 동일 F·출처에서 가시 미삭제 R을 각각 기준 집합으로 잡는다. 한 SQL 안에서 검색 전 EXISTS와 검색 후 count 및 정렬 페이지를 구한다. 집계 한 행을 기준으로 빈 페이지도 반환하고 권한 밖 원본·해당 사항 없는 공유를 존재 근거로 쓰지 않는다. hasAny는 저장하지 않는다. 01은 페이지를 정한 후 필요한 행만 응답 원본별 집계와 결합한다. C/P 검증은 문자열 길이·키 존재·정확한 집합·JSON 값 유형을 캐스트보다 먼저 보고 배열 원소 누락·중복과 선택지의 전체 유일성을 검사한다. JSON 객체의 속성 순서는 무관하다. Prisma Json은 SQL NULL과 JSON null을 구별하며, DTO를 임의 spread하지 않는다. [jsonb 변환](https://www.postgresql.org/docs/current/datatype-json.html) 이전에 중복 키를 거절한다. 순수 함수는 행 인수 외 조회·환경 의존 금지, 규격 변경은 새 함수와 구 자료 재검증 후 전환한다.
- JSON 내부에는 부모 FK가 없다. OLD→NEW만으로 삭제 **의도**, ID 발급자나 새 키 대응은 알 수 없다. 직접 쓰기를 막고 Forms 저장 경로에서 잠근 OLD, 결합을 재현한 원 요청, **서버만** 만든 UUID 할당표로 새 배열·제거 집합·신규 매핑을 한 번에 산출한다. OLD와 신규 ID 충돌 시 배정부터 재시도한다. BEFORE는 유지 옵션의 OLD 부모, C의 불변 키와 +1 판본을 검사한다. 저장 직후 반환된 배열과 신규 매핑의 개수·순서·키·부모·영속 ID·삭제 차집합을 원 요청까지 포함해 대조한 뒤 K를 적용한다. DB 지연 검사는 이 T의 신규 ID 차집합과 K.result 및 실제 NEW 부모, AssetLink 양방향 일치까지다. 클라이언트 키의 진위를 JSON CHECK로 보증하지 않는다. 과거 답변은 해당 P를 포함한 키로 읽으며 삭제된 편집 ID의 전역 재사용 방지를 JSON UNIQUE로 주장하지 않는다.
- 03은 해당 F의 DOWNLOAD, 04는 BACKGROUND/LOGO만 연결·해제하고 지연 검사도 그 슬롯에 한정한다. 재정렬·숨김은 기존 refId와 최초 boundRevision을 보존, 새 CURRENT는 새 C 또는 S 판본에 결합한다. STAGED는 동일 W/M/용도/F와 기존 childId 또는 최초 clientChildKey가 일치하는 미소모 객체만 잠금 후 소비한다. 같은 키로 다른 창이 같은 임시 객체를 제시해도 한 번만 성공한다. 같은 주체가 같은 키·같은 객체를 처음 제시한 두 의도를 업로드만으로 구별할 수 없다. 새 질문에는 폐기한 임시 키를 다시 쓰지 않는다. 실패 후 재개는 만료 전 동일 미소모분만, 만료·교체로 assetId가 바뀌면 결합도 바뀐다. 05만 두 집합과 직전 P의 참조를 함께 잠근다. 과거 P의 파일 값은 그때의 참조 기록으로 해석하고, 정당한 RETAINED/RELEASED를 새 P의 누락 검사로 거부하지 않는다.
- 크기 재계산 예시는 공백 없는 UTF8 JSON, UUID 36자, 기대 2147483646, replaceIntent 포함, 기존 multiple 100개에 false, 각각 이전 옵션 50개 삭제와 신규 50개 추가다. 각 텍스트에 a 하나 뒤 한도까지 같은 문자, 이모지는 홀수 잔여 z로 채우면 한글 9,564,855, 이모지 6,560,655, U+0001 이스케이프 18,561,849바이트다. 별도 전체 신규 100/5000의 매핑 응답은 최대 판본에서 816,408바이트다. 텍스트만의 이스케이프 상한은 18,025,200바이트다. 여기에 detail/P의 UUID·고정 구조·설정 오버헤드가 붙는다. 32 MiB는 전송 예산 후보이며 무제한 공백·키 escape까지 지원하지 않는다. [Express JSON 기본 한도](https://expressjs.com/en/resources/middleware/body-parser/#bodyparserjsonoptions) 100kb를 그대로 쓰면 실패한다. 현재 BE main의 기본 초기화만으로 수용을 입증할 수 없다. proxy와 해당 경로의 최초 parser부터 압축 해제 전후 상한·UTF8·중복 검사, 응답 한도와 시간 예산을 맞춘다. gateway·Nest·DTO·지문용 배열·Prisma·jsonb 재작성·P 복사의 동시 상주 비용은 한도와 다르다. 입력을 잘라 저장하지 않고 동시 요청·WAL·응답 직렬화 비용을 측정한 뒤 개방한다.

### 처리 세대와 증거의 검증

- H의 허가가 하나이므로 별도 제출 시도별 원본을 두지 않는다. leaseGeneration은 CLAIMED/LOOKUP **진입 때만** 정확히 1 증가, 발급 실패는 이력까지 rollback한다. 미허가 회수는 같은 세대, 재획득은 다음 세대다. 허가 전 CLAIMED와 SUBMITTING은 세대가 같고 SUBMITTING에서 authorizedGeneration=leaseGeneration을 고정한다. 그 뒤 발급은 전부 LOOKUP이다. E는 허가 필수, SUBMIT은 그 허가 세대, LOOKUP은 `authorizedGeneration < E.leaseGeneration ≤ H.leaseGeneration`만 가능하다. RECEIVED·UNKNOWN·LOOKUP·SENT는 허가 필수, 미허가 FAILED는 decision 없음, 최초 QUEUED·CLAIMED에는 허가 금지다.
- 수 범위는 발급을 확인하는 필요조건이다. H의 세대별 획득은 L, 허가는 H의 불변 허가 쌍으로 해당 전이와 같은 T에서 한 번만 기록한다. H의 전이와 발급 기록을 양방향 검사한다. 인증된 실행 주체·발급 기록·경로·dispatchKey·검증된 공급자 결과 전부를 대조한다. 발급 기록의 보존이 E 수신 가능 기간보다 짧거나 일반 로그밖에 없으면 실행을 열지 않는다. 유효 lease가 없는 이전 작업자는 검증 경로로 증거만 넘긴다. 별도 이력 원본으로 대체가 불가능해지는 다중 제출 정책이면 독립 시도 모델부터 재설계해야 한다.
- H의 전이마다 version+1, 같은 사건의 재수신은 변화 없음. 미허가 회수는 만료와 동일 상태·세대·판본을 확인한 회수자가 수행한다. 허가 뒤 만료는 LOOKUP이면 기존 ACCEPTED 유무에 맞게 복귀, SUBMITTING이면 UNKNOWN이다. 이전 호출의 자동 재시도·SDK 재전송도 금지한다. submit이 없었더라도 허가 뒤에는 이전 실행자를 무효화하고 미제출을 입증하지 못하면 무기한 미확정일 수 있다. 자동 조회 중단 시 RECEIVED/UNKNOWN의 nextCheckAt=NULL과 사유 이력을 공동 확정한다. 허가·조회 전 남은 version을 bigint로 검사한다. QUEUED에서 획득→허가→불명→자동 조회 중단→늦은 접수 확인→발송 확정→최초 상충까지 최장 7회, LOOKUP 직전에는 획득→복귀→중단→접수 확인→발송 확정→상충 6회와 새 세대 한 칸을 남긴다. 자동 조회를 중단한 H는 뒤늦은 접수에도 중단을 유지한다. 조회 후 6회 미만이 남을 경우 그 복귀 전이에 다음 조회 중단을 포함한다. 중단 후 추가 단순 관찰·중복·상충 반복은 H를 다시 쓰지 않는다. 최초 CLAIMED 전에도 새 세대 한 칸이 필요하다. 허가 전 재획득 여유가 없으면 제출을 멈추며 확정적인 미제출과 종료 근거가 있을 때만 별도 회수자가 QUEUED→FAILED(허가·E 없음)로 마감한다. 반복 직전 재검사하며 여유 부족 시 새 조회 없이 결과를 보존한다.
- 검증 경로는 E와 H를 한 T에서 조정한다. 기존 실행자의 증거 제출과 상태 결정 주체는 분리한다. 현재 유효 처리자가 없더라도 전용 대사자는 새 외부 호출 없이 H를 잠그고 기존 증거까지 재평가한다. 미종결 허가 상태에서 확정 근거가 있으면 SENT·FAILED, 접수만 확인하면 RECEIVED로 바꾸고 기존 lease를 종료한다. 단, RECEIVED의 동일 근거나 그 상태에서 시작한 LOOKUP에 대한 중복 접수는 진행을 바꾸지 않는다. UNCERTAIN 단독은 확정 근거가 아니다. 이미 진행 중인 다른 조회의 유효 lease는 무관한 약한 증거만으로 빼앗지 않는다. 기존 SENT 뒤 ACCEPTED는 증거만, 확정 거절과 성공의 양립 불가·동일 사건 변조는 E 추가와 conflictAt 최초 기록을 함께 확정한다. 상충 후 기존 상태 열은 보존하고 유효 lease는 없다. 재평가는 전체 이력의 도착순 정렬 대신 공급자가 증명하는 사건 의미에 따른다.
- payloadHash에는 공급자 범위·H의 고정 dispatchKey·원 사건의 정규 결과와 있으면 증명된 sentAt을 넣고 W/H 귀속을 서버에서 역확인한다. 동일 사건 같은 내용은 출처가 달라도 E 하나, 관찰별 출처·세대는 L 및 처리 이력에 남긴다. 한 사건에 다른 H라면 dispatchKey가 달라 각각 보존한다. 여러 공간의 대상 집합은 사건 잠금 후 새 SQL로 찾는다. 자격 있는 시스템 대사자만 각 대상에서 따로 검증한 뒤 전체 보호 행을 정렬해 잠그고 상충을 함께 표시한다. 임의 URL·제출자의 진술·검증 불가 응답으로 다른 H를 바꾸지 않는다.
- [PostgreSQL 참조 동작](https://www.postgresql.org/docs/current/sql-createtable.html)상 RESTRICT 삭제 검사는 지연되지 않는다. H↔E 순환은 H 결정 FK의 삭제 검사만 지연한다. 업무 UPDATE/DELETE 금지인 E는 승인된 보존 종료 T에서만 다른 근거와 K 참조가 끝난 뒤 E→L→H 순으로 정리하고 지연 검사에서 셋 다 없음을 확인한다. 공급자가 사건을 다시 전달할 수 있는 동안 식별 근거를 유지한다. 남는 H의 채택 근거·상충·중복 식별이나 미결 대사 가능성이 사라지는 부분 파기는 금지한다.

### 명령·공개 경합의 판정 순서

- K의 각 상태에서 operation별 표를 AND로 적용한다. BOUND/CLOSED의 02는 formId도 NULL, 나머지는 F 필수, APPLIED 전에는 P/H 모두 NULL. APPLIED의 05만 P 단독, 06만 P와 H 모두 필수다. SHARE의 nullable projectId 비교는 IS NOT DISTINCT FROM, routeVersion·providerScopeId·접수 시각은 해당 H와 일치한다. predecessorHash는 05·10 금지, 신규 결합에서만 설정한다. superseded=true는 같은 T에 유일한 후속이 생긴 CLOSED에서만 진입한다. 최소화된 후속에 대한 참조 유지를 강제하지 않는다. 결과는 업무별 유일한 원본과 대조하되 동일 P에 여러 K를 허용한다.
- 새 대체의 T1은 두 의도 잠금 뒤 **새 키부터** 본다. 없을 때만 이전이 기한 내 BOUND인지 확인한다. 새 본문에서 replaceIntent를 빼고 이전 K의 predecessorHash·규격·키로 원 결합 형식에 대입한다. 같으면 원 키 Retry, 다를 때만 대체한다. 이전 T2·마감과 경쟁하면 잠금 후 새 SQL로 상태를 다시 읽는다. 이전·새 J 중 하나라도 회수되면 전체 거절한다. APPLIED/CLOSED/RETIRED·부재를 교체하지 않는다. 이미 생긴 b의 재생에는 a의 실행 자격을 재요구하지 않는다. 기존 a의 성공은 b 성공이 아니다.
- BOUND가 기한 지났다고 GET에서 미적용 종결을 확언하지 않는다. 실제 CLOSED 전까지 재개 불가로 표시하고, 신뢰 시각 역행/불확실 시 신규 결합·실행·마감·파기를 보류한다. 마감자는 기한 경과 또는 원 자격 폐기를 확인한 뒤 같은 잠금에서만 닫는다. 원 로그인 세대 전송이 더 이상 도착해도 실행할 수 없는 근거와 같은 M/A의 원 결과 재검사 조건은 [화면 계약](../API-SPEC/FORM_API.md#recovery)과 함께 적용한다.
- 읽기 snapshot과 [쓰기 직렬화](https://www.postgresql.org/docs/current/transaction-iso.html)를 분리한다. READ COMMITTED에서 잠금 대기와 최신 판정을 같은 SELECT에 묶지 않는다. [공유 행 잠금](https://www.postgresql.org/docs/current/explicit-locking.html)을 쓴 뒤 별도 문장으로 버전·자격을 읽고 지연 검사도 미리 잠근 집합과 자기 INSERT만 만진다. 바뀐 대상·추가 잠금이 필요하면 T 전체를 다시 계획한다. C/S 병행 시 공통 W/M/A/F와 기기·세션은 공유, 서로 다른 K와 추가 전용 이력에 공통 순번 UPDATE를 넣지 않는다. 03/04가 05와 만나면 F 획득 순서로 결정된다. 파일 객체가 같을 때만 해당 객체 경합을 추가한다.
- 공개 P1의 동일 제출은 기존 접수·원 지문 결합을 먼저 확인한다. P2가 최신이어도 같은 확정 건은 08에서 중복 거절 후 11에서 최초 결과, 다른 답변은 대체 불가다. 신규만 F 공유 후 새 SQL에서 최신 일치와 제출 자격·파일·CAPTCHA를 확인한다. P1 파일 수신·검증만 끝났으면 P2에 이전하지 않는다. 공개 읽기와 제출 사이에 잠금을 유지하지 않는다. [5-22](#submission-transactions)는 같은 원 접수 확인을 11로 한정하고 08과 분리한다.

<a id="public-data"></a>
## 7. 공개 제출과 응답 · 5-22 별도 검토·보완 draft

[API 전송·소비](../API-SPEC/FORM_API.md#public-outline) · [업무 근거와 자체 점검](../../EXECUTION_PLAN.md#stage5-22-draft-20261227) · [후속 조건](../../OPEN_QUESTIONS.md#submission-open) · [파일](ASSET.md) · [공통 DB01~08](COMMON.md)

**D10 Forms 소유**. 앞의 8개 내부 모델과 구분한다. P는 이 절에서 FormPublication, H는 FormShare다. 공개 권한은 ‘공개 읽기’로 쓴다. 8절의 L은 접수 조회권이며 5-21 FormShareLease와 다르다. 07과 09는 투영이다. 12가 원 의도와 세대를 공급하고 08이 한 세대의 명령을 결합한다. 11은 원 의도에서 성공 결과만 읽고 10은 기존 K로 최초 대상을 결합한 뒤 응답 가시성을 끝낸다. 제출·삭제의 필수 이력은 각각 확정 행과 같은 T의 업무 이력으로 추적한다. 발송·자동 고객 생성·구독 명령 없음.

| 신규 물리 원본 | 수량과 선택 근거 | 채택하지 않은 구조와 비용 |
| --- | --- | --- |
| FormSubmission U | F당 0..N개. 같은 답변을 보내도 다른 방문·명시적 추가 응답은 다른 U. 하나의 조회권과 보정 전후의 단일 접수 경계 | 방문 키·이메일 UNIQUE는 타인 충돌. 무상태 발급만으로는 폐기된 세대·선착 접수·늦은 파일을 구별하지 못한다 |
| FormSubmissionGeneration G | U당 최초부터 연속 1..N개. 세대마다 한 제출 키만 결합, 교체 전후 요청과 CAPTCHA 처리 상태를 보존 | 모든 실패를 새 U로 만들면 중복된다. 가변 한 행에 마지막 키만 두면 이전 키의 입력·교체 재시도를 판정하기 어렵다. 별도 proof·시도·결과 원장을 다시 만들지 않는다 |
| FormResponse R | U당 0..1, 접수 뒤 정확히 1. 영수증과 삭제 사실은 원문과 보존 경계가 다른 같은 행의 최소 열이다 | 08 완료만 기록하면 파일 수신·검증 중 이전 명령을 막지 못한다. 내부 K는 M/A 필수라 익명자에게 대입할 수 없다. 10의 최초 결합은 기존 내부 K에 두고 삭제 사실만 R에 남긴다 |
| 기존 P·H 및 D16 | 응답 해석은 제출한 P 한 건, 귀속은 선택 H 한 건. [파일 수명](#response-files)은 AssetObject/Link만 사용 | 100요소 전체·설정과 최대 5천 옵션을 응답마다 다시 복제하지 않는다. 이력 조회용 질문과 선택지의 기준은 C가 될 수 없다 |

[물리 사전](#model)의 W·F키·M/A·ID·글·수·양수·시·참·문서·지문과 Prisma/SQL 대응, 무기본값·NULL·한글 COMMENT·시각 규칙을 그대로 쓴다. 아래 표에서 쉼표로 묶은 열도 순서별 독립 열이다. PK·FK와 UNIQUE 외 아래 인덱스는 추가 후보, 상태별 부분 조건·CHECK·trigger는 별도 SQL이다. 별도 언급 없는 변경은 금지한다. 노출하지 않는 ID도 난수 UUID v4로 서버 발급한다.

### FormSubmission · 원 접수 의도와 조회 만료

| 열 | 타입·출처 | 설명·제약 |
| --- | --- | --- |
| id, workspaceId, formId | ID PK, W, ID · F키 | 서버의 원 의도, 게시 공간, 폼. UNIQUE(id,formId,workspaceId) |
| shareId | ID? | 일반 링크 NULL. 지정하면 (shareId,formId,W)→H(id,formId,W). 검증된 최초 공유 고정. 새 G로도 변경 금지 |
| startHash, initVerifier | 지문, 지문 | 최초 12 키의 범위 지문, 최초 인계 전용 비밀의 서버 검증값. UNIQUE(startHash). 원문·응답 proof는 저장하지 않는다 |
| keyVersion, bindingVersion | 양수, 양수 1 | 이 의도의 비교 키 묶음과 정규 직렬화 판. 최초 생성 후 고정 |
| generation | 양수 1 | 현재 G 순번. 교체에만 +1. 최대치에서는 409 GENERATION_EXHAUSTED, 기존 결과 확인 가능 |
| createdAt, writeUntil, readUntil | 시 각각 | 첫 발급 시각, 모든 변경권의 최종 마감, 접수 확인 최종 마감. createdAt < writeUntil < readUntil. 교체·조회로 연장 금지 |
| revokedAt | 시? | 제한 권한 전체 회수 시각. 최초 NULL→생성 이후 한 번. 소모·재게시·응답 삭제와 별개. 사유와 근거는 보안 이력 |

INDEX(formId,workspaceId,id)로 부모 귀속과 이행을 검사한다. 시각만으로 접수 여부를 추측하지 않는다. U의 접수 여부는 UNIQUE R.submissionIntentId 존재로만 판정한다. readUntil은 서버의 독립 조회 마감이다. 회수자는 승인된 폐기 절차에 한하며 새로운 사용자 회수 기능은 없다.

### FormSubmissionGeneration · 발급 세대와 제출 시도

| 열 | 타입·출처 | 설명·제약 |
| --- | --- | --- |
| id, submissionIntentId, formId, workspaceId | ID PK, ID, ID, W | 최초/교체 시 발급한 submissionId, 원 U, 폼, 공간. (submissionIntentId,formId,W)→U. UNIQUE(id,submissionIntentId,formId,W) |
| generation, publicationId | 양수, ID | U 내 순번, 사용자가 연 P. UNIQUE(submissionIntentId,generation), (publicationId,formId,W)→P(id,formId,W). publishedVersion은 P.version에서 읽는다 |
| issueHash, proofVersion | 지문, 양수 | 발급 명령 키 지문, 이 세대의 변경 자격 발급 규격·보호 키 판. UNIQUE(submissionIntentId,issueHash). 최초 issueHash=U.startHash |
| issuedAt, state | 시, FormSubmissionState | 발급 시각과 아래 전이 상태. 최초 OPEN, U.createdAt ≤ issuedAt < writeUntil |
| intentHash, bindingHash | 지문? 각각 | 08 키 지문과 고정 입력 지문. 둘 다 미결합일 때만 NULL. UNIQUE(submissionIntentId,intentHash) WHERE intentHash IS NOT NULL |
| boundAt, executeUntil | 시? 각각 | 발급 이후 최초 결합과 실행 기한. 결합 시에만 둘 다 필수. issuedAt ≤ boundAt < executeUntil ≤ writeUntil |
| challengeId, providerScopeId, authorizedAt | ID?, ID?, 시? | 검증 요청 상관 ID(UNIQUE challengeId), 승인된 불변 공급자·계정·환경·검증 규격 범위, 호출 허가 기록 시각. 검증이 필요한 결합에서만 셋 다 필수, boundAt ≤ authorizedAt < executeUntil |
| evidenceHash, verifiedAt, validUntil | 지문?, 시?, 시? | 검증된 일회 사건의 범위 지문, 서버 검증 시각, 실제 증거의 배타 만료. 승인 증거 채택 시에만 셋 다 필수. authorizedAt ≤ verifiedAt < validUntil. UNIQUE(providerScopeId,evidenceHash) WHERE evidenceHash IS NOT NULL |
| endedAt, reason | 시?, FormSubmissionEnd? | 마감/소모 시각, 마감 근거. 아래 CLOSED만 사유 필수. 모든 사건 시각 이후 또는 동시. 만료 마감은 기한 뒤에도 가능 |

- DB enum FormSubmissionState는 OPEN(미결합), VERIFYING(외부 확인 한 번 허가), READY(제출 실행 가능), APPLIED(접수 소모), CLOSED(영구 실행 불가). FormSubmissionEnd는 REPLACED(교체), EXPIRED(마감), REVOKED(회수), REJECTED(확정 거절), UNCERTAIN(검증 불명으로 사용 포기). 검증 불명은 공급자 실패 단정이 아니다. 내부 접수 불가와 별개로 대사 대상이다.
- 각 선택 열 묶음은 전부 NULL 또는 전부 NOT NULL. OPEN은 결합·허가·증거·종료 전부 없음. VERIFYING은 결합+허가만. READY/APPLIED는 결합 필수, 허가와 증거는 둘 다 있거나 둘 다 없다. 결합이 있으면 실제 P.snapshot의 captcha와 허가 세 열의 유무가 일치해야 한다. 증거가 없는 VERIFYING은 true만, 승인 없이 READY/APPLIED는 false만 허용한다. APPLIED만 endedAt이 존재하면서 reason 없음, endedAt < executeUntil 및 증거가 있으면 < validUntil. CLOSED는 원래 묶음을 지우지 않고 종료 쌍 필수, 증거⇒허가⇒결합. REJECTED·UNCERTAIN은 검증 허가 후 증거 없는 경우만. 시간·상태 분기는 `IS TRUE`와 명시적 NOT NULL로 닫는다.
- 지연 검사로 U.generation=max(G.generation), 직전+1과 최초 1, 순번 무공백·선행 세대 전부 CLOSED, 현 세대 한 건 및 APPLIED↔동일 R 1건을 보장한다. 과거 세대 변경·재개 금지. 최신 행의 CLOSED도 재인계 근거로만 남는다. G의 P·U의 H는 같은 F와 W여야 하고 H.publicationId=P.id일 필요는 없다. INDEX(state,executeUntil,id) WHERE state IN ('VERIFYING','READY')와 U(writeUntil,id)는 기한 마감용이다. 무기한 polling·응답 검색용 JSON GIN은 두지 않는다.

### FormResponse · 제출 사실과 응답 원문

| 열 | 타입·출처 | 설명·제약 |
| --- | --- | --- |
| id, submissionIntentId | ID PK, ID UNIQUE | 내부 응답 ID, 원 U의 유일 접수. 삭제 뒤에도 재할당 불가 |
| submissionId, formId, workspaceId | ID, ID, W | 수락된 G, 응답 폼, 공간. (submissionId,submissionIntentId,formId,W)→G(id,submissionIntentId,formId,W). UNIQUE(id,formId,W) |
| receiptId, createdAt | ID UNIQUE, 시 | 공개 전용 영수증 식별자와 접수 시각. receiptId <> id. G.endedAt과 일치. status=accepted는 파생 |
| clientId, projectId | ID?, ID? | H가 있는 경우에만 H.clientId 필수 및 H.projectId와 NULL 포함 일치. (clientId,W)→Client, (projectId,W)→Project. 프로젝트 단독 금지. 연결 집계용으로 최초 귀속을 고정 |
| schemaVersion, firstName, lastName, email, answers | 양수 1, 글?, 글?, 글?, 문서? | 답변 해석 판, 검증·trim한 이름·성·이메일, 게시 질문 ID별 원문/참조. 삭제만으로 NULL 전환 불가. 표시명은 두 이름 사이 U+0020 한 개 |
| deletedAt, membershipId, actorId | 시?, M?, A? | 최초 숨김 시각과 현재 삭제한 소속·사람. 복합 FK는 [공통 사전](#model)과 동일. 공개 제출자에 대한 M/A 없음 |
| erasedAt | 시? | 권한 있는 보존 종료 과정이 원문을 실제 제거한 시각. 없으면 원문 보존. 제품 삭제 API가 임의로 설정하지 않는다 |

- 삭제자·삭제 시각 3열은 전부 NULL에서 전부 필수로 단 한 번, createdAt ≤ deletedAt. 최초 전이에 한해 삭제 K의 appliedAt과 일치. erasedAt은 삭제 뒤에만 허용, deletedAt ≤ erasedAt. 없으면 원문 4열 NOT NULL·answers는 객체, 있으면 모두 SQL NULL. 원문 폐기 전 ANSWER 보존 종료 근거가 필요하다. R의 참조·귀속은 보호된 최소 관리 데이터이며 11은 삭제 여부도 제공하지 않는다.
- R→G→P, R→U→H를 따라간다. snapshot 열의 중복이나 현재 F.publishedVersion으로 과거 답변을 해석하지 않는다. v1 답변 객체는 [타입표](../API-SPEC/FORM_API.md#answers)의 알려진 키만, 누락과 JSON null 구별, 선택 순서·원 문자열 보존. upload 객체만 `{"refId":ID}`로 치환한다. 신규 업무에는 기록 표본용 source가 없다. 검색은 표시명·이메일, 정렬은 접수 시각·ID뿐이다. 질문별 행/타입별 테이블은 FK를 위해 게시 질문까지 분리하고 재조립해야 한다. 현 소비는 한 응답 단위이고 부분 수정이 없다.
- BEFORE에서 원문/접수 열 변경과 DELETE를 막고 삭제·승인된 파기 열만 한 방향으로 허용한다. 원시 중복 키 검사는 jsonb·Prisma 변환 전이다. 로컬 CHECK 함수는 객체/문자열/배열/UUID/중복·길이 등 행 내부만 본다. 다른 표를 읽는 IMMUTABLE 함수 금지. application과 지연 검사에서 해당 G·U·P·H·각 ANSWER의 양방향 소유와 타입/옵션/필수·수량을 검사한다. URL·JS 변환은 버전 고정 application 검증과 쓰기 권한 제한으로 보완한다. FK 대상은 U·P·H의 (id,formId,W), G의 (id,submissionIntentId,formId,W), Client/Project의 (id,W) 모두 비부분 UNIQUE, 선택 FK는 명시적 존재 분기로 MATCH SIMPLE 우회 차단. 비교는 IS NOT DISTINCT FROM. R의 공개 키로 내부 상세를 조회하지 않는다.
- 활성 부분 인덱스(deletedAt IS NULL) (W,formId,createdAt DESC,id ASC), (W,clientId,createdAt,id) 및 (W,projectId,formId,createdAt,id)로 기본 목록과 01·활동 집계 후보를 제한한다. NULL 고객/프로젝트는 해당 인덱스에서 제외한다. 반대 정렬과 부분 문자열은 별도 정렬·필터 비용이 든다. 검색 복사 열·양방향 인덱스·카운터를 선제 추가하지 않는다. 새 행과 삭제 때 각 인덱스 쓰기, 실제 분포·실행 계획은 Q-026로 검증한다.
<a id="submission-transactions"></a>
## 8. 자격·확정·실패 복구 · 5-22

### 발급과 입력 결합

- 12 start 전용 초기 비밀은 브라우저가 난수 32바이트로 생성한다. U.initVerifier는 전용 키로 그 비밀과 W/F/startHash를 검증하는 값이다. 일반 명령 결합에 비밀을 섞지 않는다. 같은 start 키가 유실된 응답을 다시 요청해도 이 비밀 없이는 자격을 얻지 못한다. 첫 G의 P와 U.shareId가 원 start 입력이다. 최초 쌍을 수신·검사한 즉시 초기 비밀을 버린다.
- 발급기는 검증된 라이브러리와 분리한 서버 키로 기밀성·진위를 보장하는 불투명 자격을 발급한다. 변경 D는 목적·서비스/환경·U/W/F/H 또는 없음·G.id/순번·P.id/version·writeUntil, 조회 L은 별도 목적·서비스/환경·U/W/F/H 또는 없음·readUntil에 결합한다. L은 최초 G의 proofVersion을 유지한다. 읽기 허용만 남은 L은 D로 승격할 수 없다. 같은 논리 자격 재인계도 저장된 범위·시각만 사용하며 암호문 일치에 의존하지 않는다. 발급 키·비밀 원문·토큰을 결과 JSON으로 캐시하지 않는다. 여기서 L은 5-21 공유 처리권과 무관하다.
- 수신·쓰기마다 D의 진위와 목적·기한·회수, U의 현 G, P·H 및 미접수를 재검사한다. **예외**로 교체 요청에는 구 D가 그 직전 발급 주체였음을 판정하며 접수 확인에는 L만 쓴다. 미접수 D는 구 P 검증 실패 뒤에도 같은 U의 다음 세대를 요청하는 데만 쓸 수 있다. 이미 소모한 최종 D의 중복 거절은 아래의 별도 분기다. 변경 마감이나 전체 회수를 넘기지 않는다. L은 재게시·D 교체·소모·R 숨김 뒤에도 원 U에만 유효하다. W/F의 제공 중단·명시 회수·기한 만료·증명 불가 시 결과 은닉. 현 연락처 또는 외부 발송 상태를 원 접수 재검증에 쓰지 않는다.
- 독립 키의 HMAC-SHA-256으로 이름 공간을 나눈다. v1은 길이와 타입 태그를 붙인 UTF-8 원문, UUID 16바이트, 정수의 표준 십진, 명시적인 NULL/누락 태그, 키 바이트순 객체, 주어진 순서 배열로 직렬화한다. startHash=(START,W,F,12 키), 교체 issueHash=(ADVANCE,U,12 키), intentHash=(SUBMIT,U,08 키), bindingHash=(규격,U,G.id,W,F,H 또는 없음,P.version,trim한 이름·성·이메일,타입 검사한 answers의 **원문**과 assetId). 08의 shareId 생략과 null은 동일하다. 요청자 개인정보와 답변을 원장에 복사하지 않는다. 인증 proof·추적 ID·captchaProof를 지문에 넣지 않는다. U/G의 신뢰된 결합과 상태가 실행 문맥이므로 공개 명령에 별도 executionHash가 필요 없다.
- 10은 [내부 K의 삭제 분기](#delete-bind)에 결합한다. 09 결과 확인은 현재 권한·같은 M/A에 한해 허용한다. 과거 성공 확인과 실행 자격을 구분한다.
- 각 마감은 잠금 후 신뢰된 DB UTC 밀리초의 `now < deadline`이다. 같으면 만료. 최종 조건부 변경 직전에 다시 읽고 지연 제약까지 같은 짧은 T에서 끝낸다. statement 검사 시점이 판정 기준이며 클라이언트 도착·물리 commit 완료 시각을 소급 보장하지 않는다. DST·기기 시계로 연장 금지. 역행·키/판 손실·불완전 복원 의심 시 발급·확정·기한 마감·파기 중단, 원 결과를 증명하지 못하면 RESULT_UNKNOWN. Q-005·026에서 마감·시계 신뢰와 재생 여유를 정하기 전 임의 기간을 채택하지 않는다.

### 명령별 상태와 경쟁

| 시작 → 결과 | 실행자와 조건·공동 쓰기 | 실패·지연·복구 |
| --- | --- | --- |
| 없음 → OPEN | 12 start. 현 F/P와 지정 H를 검사해 U와 G1, 발급 이력 한 T. 같은 키 동시 최초는 잠금 뒤 같은 U 확인 | rollback이면 둘 다 없음. 같은 초기 자격과 키·판본의 재요청만 원 쌍 재인계. 유효한 첫 세대 OPEN·미접수·원 P 일치일 때만 허용. 재게시 뒤에는 11 확인·새 P 교체만 가능 |
| OPEN → READY 또는 VERIFYING | 08 T1. 미접수와 현재 판본·관계·입력·파일을 검사해 키/지문과 마감을 고정한다. captcha=false면 READY, true면 같은 T에 외부 허가까지 고정 | 선행 문법 오류·T1 rollback은 미결합. 같은 명령의 다른 입력 409, 동일 입력 READY만 재개. VERIFYING은 조회 대기. 결합한 G에 새 키가 오면 409 |
| VERIFYING → READY 또는 CLOSED | 원 검증 호출자 또는 검증된 결과 조회자가 승인 증거를 같은 G에 한 번만 조건부 기록한다. 거절·사용 포기는 닫는다 | 아직 결과가 없으면 실행 불가. 허가 이후 새 외부 호출 금지. 아래 보정은 그 증거로 R을 확정할 경로까지 끊는다 |
| READY → APPLIED | 08 T2. 재인가·키/입력 동일·현재 P/공유·답변·파일·기한·필수 승인 재검사. R 생성·연결·G 소모·이력 한 T | 실패는 이 T만 rollback, READY에 유효 증거가 남으면 동일 입력 재개 가능. 201 유실은 11 우선. APPLIED·R을 따로 쓰지 않는다 |
| OPEN/VERIFYING/READY → CLOSED | 12 advance, 기한 마감자 또는 회수자. 원 잠금에서 미접수를 확인하고 구 G 실행을 막는다. 승인 결과를 나중에 받아도 구 G 재개 금지 | 마감은 새 권한을 주지 않는다. 기한 경과만으로 GET에서 임의 상태 변경 금지 |
| 직전 G 닫힘 → 다음 G OPEN | 12 advance는 미접수이고 구 D의 세대가 현 세대일 때만 구 G 종료·새 G INSERT·U 순번 CAS·이력을 함께 확정한다. 이미 CLOSED인 현 G도 전체 회수·변경 마감 전이면 재검증 후 교체 가능 | 최초 구 요청이 아직 도착하지 않았어도 교체 선행이면 도착한 D는 쓸 수 없다. T2 선행이면 교체 거절 후 11. 두 교체 중 하나만 성공. 응답 유실은 바로 전 D+같은 교체 키로 **해당 후속 G**만 확인 |
| R 가시 → 숨김 | 10 동일 W/F/R, 현재 Owner·소속과 필요 J, deletedAt IS NULL. T1 결합 뒤 T2에서 삭제 3열·ANSWER 보존 전이·K 적용·이력 공동 확정 | 같은 삭제 원 결과 204, 다른 키는 404. 동시 제출 재도착·재게시·파일 정리로 부활하지 않는다 |
| 숨김 → 원문 파기 | 승인된 보존 종료에 한함. 해당 링크와 원문 제거 근거를 함께 확인한다 | 기간 미정은 접근 중단·보존. 11의 원 결과와 중복 방지, 삭제자 이력을 별도 관리 |

**선택 근거**. 12 start는 최초 키와 초기 비밀로 제한하고 advance는 선행 세대가 있어야 하므로 한 T의 비교·교체와 다음 행의 issueHash로 충분하다. 08은 CAPTCHA가 없을 때도 첫 유효 입력과 파일 검사를 통과한 뒤 저장 장애가 나면 그 키를 다른 입력에 쓰지 못하도록 T1을 남긴다. 최초 미결합까지 닫을 수 없는 replaceIntent 대신 **현재 G 전체를 원자적으로 끝내는** 방식을 사용한다. 전송 전 편집·로컬 오류는 G를 바꾸지 않는다. 전송 뒤 다른 입력·파일·다른 P·새 검증이 필요하면 11 후 12로 교체하고 새 명령 키를 사용한다. 같은 판이라도 교체한 G의 옛 임시 파일은 다시 수신한다. 구 키가 아직 T1에 없었다면 서버가 그 원문을 알 수 없으나 구 D가 차단된다. 입력을 잃어도 유효한 D와 L이 있으면 접수부터 확인한 뒤 보정할 수 있다. 10은 제출 세대와 별개로 K의 원 키를 보호한다. 삭제 대상 변경은 다른 확인과 새 의도가 필요한 독립 작업이다.

<a id="captcha"></a>
### 외부 확인의 조건부 경계

1. 검증은 OPEN T1에서 현재 P.captcha가 true일 때만 준비한다. 공급자가 허용한 사이트/작업·대상 W/F/P·세대·의도를 서버가 검증할 수 있어야 한다. 발급 문맥 전달 방식과 증거 형식은 Q-027 전제다. 공개 boolean, 메일 발송 증거, 브라우저의 승인 주장을 사용하지 않는다.
2. 승인된 첫 T1의 **확정 응답을 직접 받은 실행자**만 T 밖에서 검증 port를 한 번 호출한다. 매 호출 한도·기한을 재확인하고 HTTP·SDK 자동 재전송 금지. 허가 commit 불명·허가 후 중단·호출 결과 유실 때는 같은 proof를 재검증하지 않는다. 지연된 실행자가 나중에 공급자를 호출할 가능성도 있다. 공급자 검증만으로 서비스 응답이 생성되지는 않는다.
3. 공급자 인증·목적·사이트·기한·검증 사건의 독립 식별과 일회 소비 보장을 확인한다. evidenceHash는 **proof와 분리된 검증 사건 ID**의 전용 키 지문이다. 같은 사건이 다른 U에서 다시 쓰이지 않도록 공급자 범위 전체에 유일해야 한다. 키 교체 중 고정 비교 키 유지 또는 쓰기 정지·대사 후 일괄 전환. 공급자가 서로 다른 ID를 재발행해 중복 승인이 가능한 경우 이 제약만 믿지 않는다. 원문 token·공급자 응답은 저장하지 않는다.
4. 결과 T는 동일 잠금에서 challengeId·G·허가·상태·현 P·미접수·만료를 대조한다. 같은 성공은 무변경, 상충·늦은 증거는 기존 접수 변경 없이 보안 이력과 대사 대상으로 분리한다. 확정 후 T2 rollback은 해당 유효 READY만 재사용한다. 저장 실패·결과 불명은 신뢰할 수 있는 독립 결과 조회가 있을 때만 복구한다. 자동 조회를 가정하지 않는다. 없으면 구 G의 실행을 닫고 새 세대·새 사용자 검증을 요구한다. 이전 확인을 다른 세대에서 사용할 수 없다는 보장이 필요하다.
5. 검증은 새 사용자 응답과 별개 경제·전달 효과가 없는 확인에 한정한다. 별도 outbox·장기 제출 lease나 메일 전달 원장을 복제하지 않는다. 공급자가 이 범위와 증명·일회성·남용 제한을 보장하지 못하면 captcha=true의 실제 제출 확정은 차단한다. false 제출·11·내부 응답 열람에는 공급자를 요구하지 않는다.

**승인 문맥 전달**. 발급 당시 P가 검증을 요구하면 G.proofVersion의 별도 목적 키로 환경·providerScopeId·목적·허용 사이트·W/F·U·G·P·H 또는 없음·writeUntil을 묶은 비식별 상관값을 계산한다. [12](../API-SPEC/FORM_API.md#api-form-12)의 captchaContext다. 원 자격·U/G 식별자·비밀을 공급자에 주지 않는다. 승인된 공급자가 이 값을 검증 결과의 인증된 범위에 결합할 수 있어야 한다. 브라우저의 단순 echo는 무효다. 같은 문맥의 여러 확인 중에서도 T1이 한 challengeId만 허가한다. 발급 때 proofVersion이 전체 불변 설정(테넌트별 승인된 공급자 계정·검증 경로·사이트·비교 키 판 포함)을 선택한다. 검증 설정을 선택할 수 없으면 true인 P의 신규 12를 중단하고 기존 G를 교체하지 않는다. T1에서 그 판으로 재현한 providerScopeId만 기록하고 진행 중 공급자 전환을 금지한다. 외부 절차가 이 조건을 지원하지 않으면 해당 분기의 계약을 다시 확인한다.

<a id="response-files"></a>
### 파일·잠금·실제 처리 순서

- Forms application이 [기존 순서](#transactions)와 [Assets 경계](ASSET.md)를 잇는다. 각 T는 READ COMMITTED, TransactionManager의 **동일 TransactionContext**를 접근·프로젝트·고객·자산 port와 이력까지 전달한다. 인프라만 실제 DB client를 해석한다. 외부 바이트·CAPTCHA 호출 동안 잠금을 유지하지 않는다.
- 선두 transaction advisory lock은 규격 1 직렬화의 SHA-256 첫 8바이트 signed big-endian bigint. 각각 [FORM-START,W,F,원 12 키], [FORM-SUBMIT,U.id], 10은 5절의 FORM-LOCK(W,M,intentHash)으로 분리한다. 별도 FORM-DELETE 잠금은 쓰지 않는다. 원문·숫자 모두 로그 금지. 12 start는 최초 키, 12 advance·08·회수·마감은 U 배타, 11과 ASSET 수신/제공 검사는 U 공유. 같은 U의 모든 08 키를 이 잠금이 포괄한다. 10은 삭제 키 배타, 09 삭제 결과는 공유. 여러 키가 필요한 Assets는 자체 파일 키와 함께 실제 숫자 중복 제거·가장 강한 모드로 오름차순 선점. 해시 충돌은 대기만, 고정한 전용 지문과 대상·자격·입력을 다시 확인한다. 12 start 재인계는 기존 U 공유와 최초 키 배타가 필요하므로 기존 키 예비 조회 뒤 선두 집합을 계획한다. 최초 경쟁으로 없던 U가 나타나면 풀고 재계획한다.
- 다음은 필요한 행만 User·자격→W→M/A→Project·참여→Client→F→C(09 현재 제목 사용 시)→P→H→U→G(순번순)→R→AssetObject→AssetLink→기기·세션→삭제 K→필수 이력이다. 일반 행은 종류별 PK 정렬. H에서 찾은 귀속·R의 원 P 등 사전 조회는 계획용이며 추가 잠금·승격 필요 시 rollback 후 다시 시작한다. 공개에는 내부 계정·소속·세션을 요구하지 않는다. 10 T1은 R 공유, T2는 변경할 R과 파일을 처음부터 FOR UPDATE, U/G·기존 P/H 등 보호 행은 FOR SHARE. 08은 G 변경 배타(선택 파일은 T1 검증 공유, T2 최초 연결 배타), 교체/회수는 U·G 배타, 05는 F 배타, 나머지 관련 읽기는 공유다. 공유 후 UPDATE 승격 금지. 지연 검사에서 새로 앞선 행을 잠그지 않는다. 일반 09 목록은 현재 자격 보호 뒤 한 문장의 권한·가시성 snapshot, 09 상세는 R 공유 후 새 문장, 다중 읽기는 [5절](#transactions)의 격리·재시작 규칙을 쓴다.
- 잠금 대기 뒤 **새 SQL**로 현재 U/R·행 상태를 읽는다. 08의 동일 접수 판정은 유효한 자격 범위 안에서 신규 판본·현재 파일·CAPTCHA 검사보다 먼저다. 권한 회수 없이 유효기간 안에 있는 최종 APPLIED의 D는 같은 결합 여부를 판별해 409 ALREADY_ACCEPTED 또는 입력 충돌을 반환할 수 있을 뿐, R·영수증 열람·재실행 권한이 없다. 영수증 재확인은 L의 11 전용이다. U의 R이 확인되면 신규 처리로 내려가지 않는다. 손상·판별 불가는 503이다.
- 상태·기대 세대·기한·NULL을 건 각 UPDATE는 영향 1행, 파일 집합은 기대 수와 일치해야 한다. 08 T2는 모든 ID 선할당→G 조건부 소모→R INSERT(최종 refId 포함)→잠근 STAGED의 최초 연결과 참조 INSERT→지연 대조·필수 이력→commit이다. 기본키는 즉시 검사하며 JSON 내부 ref는 지연 검사로 R과 연결한다. 최초 행 부재는 U 잠금과 UNIQUE로 보완한다. lock_timeout < T 제한 < 요청 제한, 교착·경합·마감·commit 불명은 T 밖에서 11 또는 09 결과 확인부터 한다. 확실한 rollback의 동일 입력·키만 제한 재시도한다.
- ASSET-01의 각 검사와 02 stage 최종 검사는 동일한 U 공유 잠금 아래 Forms.FileAccessQuery가 D·미접수·현재 OPEN·G.id·F/P·H·upload 질문을 재확인한다. 08 결합부터 신규 stage 사용을 막고 READY의 원본 연결은 제출 T만 수행한다. 원격 쓰기 중 G가 바뀌거나 OPEN을 벗어나면 물리 결과는 저장소 대사로 남되 201·stage 제공·재연결 금지. 이미 받은 STAGED의 상한은 U.writeUntil 이내다. 동일 OPEN에서 미전송 수정만 같은 질문·파일을 유지한다.
- Forms→AssetBinding은 소유 범위 WORKSPACE/W, 목적 FORM_ANSWER, G.id·P.version·shareId·F·childId=게시 질문 ID, 미소모·기한·수신 주체를 전부 비교한다. 선택된 파일당 RESPONSE/R.id/ANSWER/질문 ID, CURRENT·boundRevision=0·ACTIVE 하나만 소모한다. 최초 연결이므로 CURRENT이며 교체 API는 없다. P의 DOWNLOAD·숨긴 로고·배경은 별도 SNAPSHOT이다. 미선택·이전·늦은 수신은 접근만 즉시 끝내고 5-5가 별도 정리한다.
- 10은 선택된 R의 ACTIVE만 RETAINED로 전이한다. Q-005 승인 후에만 RELEASED, 다른 ACTIVE/RETAINED가 없을 때만 실제 원본 삭제를 진행한다. 02는 초기 인가→T 밖 유한 버퍼·버전/길이/무결성 검사→최종 새 T에서 P라면 F 공유와 최신 공개 슬롯, 내부라면 현재 N/J와 R 공유·미삭제, stage면 D와 G를 확인한 뒤 즉시 제공한다. 회수·교체·삭제 선행 시 버퍼 폐기, 손상은 장애다. 이미 보낸 바이트는 회수할 수 없다. 정리는 객체 배타 뒤 참조만 확인하며 업무 부모를 역잠금하지 않는다.

| 선행/경쟁 | 잠금 뒤 남는 결과 |
| --- | --- |
| 05↔07·08, 06↔08 | 07은 F 공유 시점 최신만. 08 T2가 먼저면 P1·R이 남고 05는 P2로 전진한다. 05가 먼저면 미접수 P1은 409. P1 검증·임시 파일만으로 잠금을 넘기지 않는다. 06 미확정 H는 404, H 확정 뒤 P2로 응답해도 H의 P1 유지 |
| 08↔08·11·12 | 같은 U의 T1·T2는 직렬화한다. 두 READY 실행자 중 첫 T2만 생성, 다른 쪽은 11. 11 선행 null 뒤에도 08 도착 가능. 12 선행이면 구 T1·T2 모두 적용 불가. 다른 U는 W/F 공유 및 자기 행만 사용한다 |
| 08↔10, 10↔11 | R이 없으면 10 불가. R 확정 뒤 삭제해도 U당 R 한 행이 남는다. 11은 가시성에 상관없이 같은 receipt, 08은 재생성 불가 |
| 09↔10, 10↔10·회수·파기 | 읽기 시점 이후 목록은 바뀔 수 있어 실제 상세·파일·삭제는 재인가한다. R 전이는 한 번. 다른 키 후행은 미적용, 동일 키·실행 세대만 원 결과다. 회수 선행이면 실행·과거 결과 모두 거절. 파기는 동일 R 배타로 결과/읽기와 분리한다 |

### 이행·보존·복원

신규 테이블과 enum을 U→G→R 순서로 만든 뒤 양쪽 지연 trigger와 제한된 쓰기 경로를 붙인다. U의 순번은 역 FK 없이 지연 대조한다. W/F·P/H·M/A·Client/Project는 기존 비부분 UNIQUE부터 확인한다. 현재 User·Workspace·소속의 CASCADE가 R·공유·파일의 RESTRICT와 만나면 계정·공간 물리 삭제 전 전체 참조를 조사해 중단한다. 익명 응답에 임의 소속을 채우거나 삭제자 이력을 끊지 않는다. 기존 D16은 다형 부모/슬롯을 포트와 교차 검사로 검증한다.

표본·목 메모리·generic Record·공개 문의를 자동 이관하지 않는다. 실제 이전 자료가 있으면 원 P·답변 ID·파일·귀속·접수 중복·삭제 마감 증거를 대조한다. 증명 불가 자료는 격리하고 구 쓰기를 중단한 뒤 제약 검증→동일 범위 읽기 대조→단일 쓰기 전환한다. 구 proof·원문 응답 ID 기반 소비자는 혼용 금지. 전환 실패 시 신규 쓰기를 멈추고 확인된 접수·삭제 기록을 보존하며 읽기만 호환 가능한 판으로 돌린다. 새 접수를 유실하는 DB 되돌리기는 금지한다.

결과 재생 마감과 증거·중복 방지 보존은 별개다. 발급·입력 지문과 삭제 K의 비교 키는 키 전환 중 동일 선두 잠금에서 유효한 구 판까지 조회한다. 발급을 중지한 뒤에도 기존 proof 판독과 대조가 끝날 때까지 구 검증 키를 유지한다. 과거 요청을 신규로 받을 수 있는 동안 최소 차단값을 물리 제거하지 않는다. 조회 마감 뒤 원문·접수·귀속·삭제 증거·보안 기록별 파기, 참조 익명화와 백업 재삭제는 Q-005의 근거가 필요하다. 복원 시 U/G 최종 세대·P 순번·접수 및 삭제 누락·파일 보호·외부 검증 사건을 대사하고 유효했던 권한의 역행을 배제하기 전 재개하지 않는다. 기존 계약/키를 검증하지 못하면 자동 재발급하지 않는다.

### 전이 제약과 사용자 문맥의 자체 점검

- 표의 제약은 [5-21 물리 규칙](#model)을 상속한다. U는 INSERT 때 generation=1, revokedAt=NULL, 이후 generation 단독 +1 또는 최초 회수만 허용한다. 회수 시 현 미종결 G도 같은 T에서 닫고 기접수 R은 바꾸지 않는다. G는 INSERT 때 OPEN, OLD→NEW는 위 전이표만, 결합·검증·종료 시점별 열만 최초 1회 채운다. 승인 검증 결과는 verifiedAt < executeUntil, 발급·결합·종료는 시간 비감소, 교체 후속 issuedAt ≥ 직전 endedAt이다. 현재 미종결 세대의 중복은 (submissionIntentId) WHERE state IN ('OPEN','VERIFYING','READY') 부분 UNIQUE로 조기 차단한다. 구 G를 먼저 닫는다. APPLIED·CLOSED와 과거 G는 갱신 불가다.
- U 삽입/변경·G 삽입/전이·R 삽입 모두에서 지연 constraint trigger가 **최종 상태를 재조회**한다. U와 현재 G 및 직전 행, R의 양방향 존재·일치, 실제 P에 따른 허가 필수성, H 귀속, 미접수일 때만 U 순번을 하나 올릴 수 있음을 대조한다. 첫 세대와 +1 전이 및 삭제 금지로 연속성을 보장하고 대규모 전수 검사는 이행 시 수행한다. 종료 없이 다음 세대를 넣거나 G만 소모할 수 없다. 승인된 폐기 때까지 U·G·R은 직접 DELETE 금지다.
- R INSERT는 삭제·파기 열 전부 NULL, 최초 유효 답변과 ACTIVE 참조 집합 일치. 숨김 직후 원문 유지와 RETAINED, 파기 뒤 원문 없음과 RELEASED를 각 시점에 검사한다. R과 변경한 AssetLink 양쪽에서 검사하며 파기 순서상 승인된 보존 종료에서만 숨김 행의 RETAINED→RELEASED를 허용한다. ANSWER를 실제로 읽을 수 있는 기간과 보존할 기간을 분리한다. 파기 T는 R과 파일을 배타로 선점한다. OLD.answers의 전체 참조와 잠근 전용 링크 집합을 먼저 대조하고 원문 4열 NULL·erasedAt·전체 RELEASED·이력을 함께 변경한다. 지연 검사는 OLD와 전이 집합을 비교하며 이미 파기된 NEW의 NULL에서 답을 복원하지 않는다. 원문을 없앤 뒤에도 R의 FK가 남으므로 U/G/P/H까지 무조건 파기할 수 없다. 최소 기록과 귀속 해제 의무가 충돌하면 승인된 이행안 전까지 물리 파기 경로를 막는다.
- 09는 응답 범위의 서브쿼리를 목록·total·인접 ID에 동일하게 적용한다. 삭제 확인 시점과 실제 10 실행은 별도다. 10과 09 deleteResult는 선두 삭제 키 잠금 뒤 현재 대상·권한을 재검사한다. K의 replayUntil 경과는 410이며 과거 키를 새 삭제에 쓰지 않는다. 원 키 조회 중 비교 키 소실·마감 검증 실패는 503이다. 같은 사용자라도 신규 M이나 실행 세대가 과거 DELETE를 재개할 수 없다.
- 기한 감시는 만료 후보만 먼저 읽고 같은 잠금·현재 시각으로 재검사한 뒤 OPEN·VERIFYING·READY만 닫는다. 잔여가 있더라도 유효한 증거 없이 실행하지 않는다. 재검증이 필요한 READY는 사용자 교체 전까지 새 승인을 덧붙이지 않는다. 원 접수 조회는 FOR SHARE와 READ COMMITTED의 새 문장에서 처리하고 lock timeout과 실제 미접수를 구분한다. 여러 문장 읽기용 REPEATABLE READ에서 advisory 대기만으로 snapshot이 새로워진다고 가정하지 않는다. 외부 검증·파일 수신이 오래 걸려도 서로 다른 U를 하나의 W 배타 잠금에 묶지 않는다.

### 조정 책임과 저장소 경계

| 공개 계약과 방향 | 입력과 최소 결과 | 실패 시 영향 |
| --- | --- | --- |
| Forms → Auth·Workspace 및 Client/Project 읽기 | 09·10은 현재 user·세션·W/M 판·대상과 tx로 N/O·A·필요 J·고객 범위, 공개는 W 공개 제공과 H의 고정 ID 관계만 검증하는 제한된 업무 주체 | 내부 사람 정보를 공개 호출자로 대신하지 않는다. 최초/최종 인가 실패는 무반환·변경 중단, 실제 조회 오류는 503 |
| Forms → Assets의 검증/연결/보존 | W·F·G·P·질문·assetId·요청 목적·R·슬롯·tx. 보호된 stage 확인과 ref 매핑 또는 보존 전이 수량 | 한 건이라도 불일치하면 전체 실패. 09는 허용한 ref의 메타데이터만 읽는다 |
| Assets → Forms.FileAccessQuery | P 공개 ref, D의 G와 요청 질문, 또는 현재 App의 R/ANSWER·목적·tx | 최소 허용 범위/마감 또는 거절. 읽기 판단만 수행하고 Assets를 다시 호출하지 않는다 |
| Forms → 검증 adapter | 확정한 challengeId·허용 경로·목적·상관값·메모리 proof, 별도 대사에는 상관 ID와 승인된 조회 자격만 | 검증된 사건·기한/거절/불명만 수신한다. 자동 접수·공급자 재전송 없음 |

Nest 조립부가 판정 전용 query 구현과 쓰기 구현 의존성을 분리한다. 인가 판단자는 자기 원본만 읽고 command 또는 상호 모듈 import로 되돌아가지 않는다. domain에 Nest/HTTP/Prisma 타입을 넣지 않고 infrastructure가 TransactionContext와 검증·저장소 port 구현을 공급한다. 공개 발급/접수·내부 삭제의 외부 후속 발송은 없으며 별도 outbox를 운영하지 않는다.

<a id="delete-bind"></a>
### 내부 삭제의 최초 결합 · 5-22의 FormCommand 확장

목 `deleteResponse`는 `bindCommand`로 F/R을 묶은 뒤 지연·쓰기 실패를 만난다. R의 삭제 성공만 기록하면 이 사이의 실패 뒤 같은 키로 다른 대상을 지울 수 있다. 응답당 한 번의 가시성 전이와 키당 한 대상의 결합은 별개다. 동일 Forms의 W/M/A·실행 세대·결과 마감이 필요한 10만 [내부 명령](#commands)을 확장한다. 별도 삭제 원장, 공개 U용 K, 제3의 제출 키, 가변 초안 대체는 두지 않는다.

| K의 추가·변경 | 물리 제약과 한글 설명 |
| --- | --- |
| FormOperation.DELETE_RESPONSE | 내부 응답 한 건 삭제. 기존 5종은 규격 1 그대로, 이 값은 bindingVersion=2. RETIRED는 기존 최소 열만 남긴다 |
| responseId | ID? · 최초 확인한 응답. 삭제의 BOUND/APPLIED/CLOSED만 필수. 같은 세 상태에서 formId 필수, (responseId,formId,W)→R(id,formId,W) RESTRICT. 다른 명령과 RETIRED는 SQL NULL |
| 최초 키·실행 | K의 PK·intentHash와 5절의 선두 잠금 그대로. 삭제는 4절의 bindingHash 배열에서 판 2, operation=DELETE_RESPONSE, pathFormId=F, request=서버가 경로에서 구성한 responseId 한 필드 객체(R.id), 이전 키 null. executionHash는 4절 실행 배열의 판을 2로 한다. 단순 refresh는 같은 로그인 세대 |
| 상태별 열 | 삭제는 projectId·publicationId·shareId·기대 두 판·routeVersion·providerScopeId·predecessorHash·result 모두 SQL NULL, superseded=false. 대상의 프로젝트는 R에서 읽는다. 적용된 204는 state와 appliedAt으로 재현한다. 기존 설계안의 R.deleteHash·deleteExecutionHash·deleteKeyVersion·replayUntil은 각각 K.intentHash·executionHash·keyVersion·replayUntil로 대체한다. 실행 지문은 삭제 APPLIED에도 확인 마감까지 유지하고 CLOSED에서는 비운다 |
| 유일성·조회 | UNIQUE(responseId) WHERE operation='DELETE_RESPONSE' AND state='APPLIED'. 같은 R에 여러 BOUND는 가능하다. 성공 키 재생은 PK, 마감·파기는 기존 부분 인덱스. RETIRED로 인덱스에서 빠져도 R의 불변 deletedAt이 재삭제를 막는다 |

1. **결합 T1**. 선두 키 잠금, 현재 주체·R의 W/F·고객·필요 J 인가 뒤 동일 키를 조회한다. 이미 있으면 원 규격·대상·세대·마감을 먼저 판정한다. 신규만 미삭제 R 공유 아래 K BOUND와 필수 이력을 확정한다. T1 이전 지연·거절·rollback은 서버에 결합이 없어 최초 유효 commit이 이긴다. 전송 전 FE가 대상·키·로그인 세대를 고정하고 대상 전환 시 그 키를 절대 넘기지 않는다. 서버가 보지 못한 클릭의 순서를 보장하지 않는다.
2. **적용 T2**. 같은 선두부터 현재 자격과 R의 고정 귀속·원 실행 지문을 재검사한다. 선점 R·전용 참조·세션·K 잠금 뒤 새 SQL로 미삭제 및 기한을 확인하고 한 시각으로 R 3열과 링크 보존, K BOUND→APPLIED, 이력을 함께 쓴다. R 숨김과 K 적용 양쪽의 지연 검사가 같은 W/F/R·M/A·시각 및 유일 적용과 파일 집합을 확인한다. 이후 K 최소화에는 당시 전이를 재검사하지 않는다. R→K FK를 추가하지 않는다.
3. **종료**. T2 오류면 해당 T만 rollback, BOUND 상태에서 원 실행만 재개한다. 다른 삭제가 먼저 성공하면 후행자의 미적용을 같은 잠금에서 확인하고 해당 BOUND만 CLOSED로 마감해 404를 반환한다. 아직 결합 전이면 404만 반환한다. 일시 실패·조회자 로그인 변경 자체는 종결 근거가 아니다. 원 세대 폐기 확증·실행 마감·결과 파기는 4~6절의 동일 잠금과 실제 시각을 따른다. 결과 GET은 마감 작업을 대신하지 않는다.
4. **호환**. R 테이블 생성 후 먼저 K의 nullable 열과 enum 값을 추가해 commit한다. 새 enum 값을 사용할 수 있는 다음 migration에서 FK·부분 인덱스와 CHECK·전이 검사를 적용하고 mapper를 확장한다. 02~06 기존 행의 새 열 NULL과 구 판 재생을 검증하고 모든 reader와 마감자가 새 분기와 204를 처리할 때만 10 쓰기를 연다. 삭제 BOUND는 다른 명령의 대체 선행자가 될 수 없다. 실패 시 구 소비자의 새 enum 해석·청소를 막고 K/R·파일과 적용 이력을 보존한다.

### 경합 재대조 · 5-22

| 경계 | 잠금 뒤 지켜야 할 불변식과 실패 시 조치 |
| --- | --- |
| 05↔12, 11↔12, 12↔12 | 미발급은 START 잠금으로 부재를 보호한다. U 생성 때 G1.issuedAt=U.createdAt, 순번 1과 같은 issueHash. 기한은 승인된 서버 정책으로 한 번 정한다. U와 G의 시각은 고정 UTC 밀리초이며 revokedAt은 createdAt 이상, 쓰기·확인 마감과 독립이다. 신규만 F 공유 뒤 현재 P와 일치해야 한다. 선행 05가 있으면 구 P 신규 발급 거절, 후행 05는 발급받은 D의 신규 쓰기를 막는다. 기존 재인계는 원 판으로만 한다. 11은 U 공유, 교체는 U 배타여서 직전 null도 교체 시 다시 확인한다. 교체만으로 L과 접수는 바뀌지 않는다 |
| 교체·회수와 G 마감 | 직전 G가 미종결이고 유효할 때만 REPLACED로 닫으며 같은 T의 바로 다음 G가 필수다. EXPIRED는 쓰기·실행 또는 승인 기한 중 실제 선행 마감, REVOKED는 U 전체 최초 회수와 동시, REJECTED·UNCERTAIN은 VERIFYING에서만 허용한다. 교체 시 이미 실행·승인 기한이 지난 미종결 G는 EXPIRED로 닫는다. 이미 닫힌 G의 사유를 교체·회수로 덮지 않는다. 현재 CLOSED라도 미접수·미회수·변경 마감 전이면 교체할 수 있다. 회수 후 INSERT·세대 증가 금지. APPLIED는 U 최신이어야 하며 이전 세대의 성공을 허용하지 않는다. 1..2147483647 이외 값 및 순환 거절 |
| 승인·교체·검증 불명 | T1의 허가 시각은 boundAt과 같다. G.proofVersion으로 발급 설정을 재현할 수 없으면 검증을 시작하지 않는다. 인증된 공급자 결과만 허가 상관값·외부 사건을 검증해 저장한다. 늦은 호출자의 응답·조회자 결과는 동일 U 배타 뒤 같은 허가에서만 채택한다. 같은 사건으로 다른 G가 동시 승인하면 사건 부분 UNIQUE에서 하나만 가능하다. 패자는 rollback 후 범위·허가·기존 사건 재검사, 재사용 확증 시 거절하고 판정 불가 시 격리·확인한다. 인증되지 않은 값으로 남의 G를 닫지 않는다 |
| 외부 호출 유실 | 검증 허가 뒤에만 호출한다. 불명일 때 인증된 독립 조회가 지원되면 원 범위·상관값으로만 T 밖에서 확인한다. 단순 미발견·다른 계정의 결과로 승인하지 않는다. 후속 확인 불가·기한 도달·사용자 교체 때는 원 접수 부재를 재검사하고 종료 사유를 구분한다. 확인자가 답변을 복원해 대신 제출할 수 없다. 원 D와 동일 입력을 가진 호출자가 유효 READY에서만 T2를 재개한다. 원본 없는 장기 재전송 원장을 추가하지 않는다 |
| 08↔파일 | T1의 지문이 선택한 assetId를 고정한다. OPEN에서만 stage 수신·읽기, VERIFYING/READY에서는 새 수신과 브라우저 읽기를 모두 거절한다. T2 내부에서는 동일 결합·지문을 대조한 뒤 G에 속하는 기한 내 STAGED를 잠가 사용한다. 실제 만료·정리·대상 불일치는 T2 전체 취소, 미접수 확인 뒤 교체·재수신. stage의 수신·확인·소모 시점 모두 잠금과 대기 후 새 시각으로 expiresAt 미만을 검사한다. 파일은 별도 기한이 있어 READY만으로 수명 연장이나 성공을 보장하지 않는다 |
| 08↔09·10·11, 원문 파기 | R에는 G와 정확히 일치하는 U/F/W가 있어야 한다. 08이 U 배타로 R을 만드는 중 11은 기다린 뒤 새 문장에서 읽는다. R 없는 10은 결합하지 않는다. 10과 파기는 R 배타, 11의 최소 R 읽기는 R 공유로 직렬화한다. 이들은 같은 U의 기접수를 미접수로 바꾸지 않는다. 09 결과 재생과 K 최소화는 같은 원 키 공유/배타로 나눈다. 파기 시 전용 링크의 ACTIVE·RETAINED 유무를 잠금 아래 판정한다 |
| 09·10↔내부 권한 회수 | 계정·W/M·A·대상·기기/세션 보호 뒤 새 문장으로 현재 범위를 검증한다. 권한 판정과 조회 사이에는 회수자가 끼어들 수 없다. 목록에 필요한 많은 프로젝트·고객·응답은 한 문장의 동일 snapshot에서 집합 권한을 평가한다. 개별 행 전부를 배타로 잡지 않는다. 접근 변경 뒤 재사용은 금지한다. 공유 잠금용 T를 PostgreSQL READ ONLY로 열지 않는다 |
| 파일 보존 | G가 P를 참조하는 동안 게시 행·해석 판·순번은 유지한다. 구 P의 미접수 G만으로 게시 바이트를 계속 보존할 필요는 없다. P의 해석용 참조 ID와 해제 이력은 남겨 보존 종료와 손상을 구별한다. [게시 참조](#publication)의 마지막 응답·승인된 증빙/복구 의무 등 별도 보호 근거를 잠근 뒤 해제할 수 있다. 기존 G의 교체·중복 판단은 이전 파일 바이트를 요구하지 않는다. 종료 U의 지문·귀속과 하위 G 일괄 폐기는 구 키 재도착·발급 남용·법적 보존을 검증하는 Q-005 승인 전까지 차단한다 |
| 판본·키 변경 | start 키의 W/F 범위에서 동일 START 잠금 아래 허용된 모든 구 비교 판을 검사한다. 두 U가 보이거나 구 판 재현 불가이면 신규 생성 금지. U.keyVersion은 발급·명령 비교용으로 고정한다. 증거 중복 판별 키는 공급자 범위 수명 동안 한 값으로 유지하고 포장 키만 바꿀 수 있다. 비교 키 자체를 교체하려면 인증된 재대사 원천과 구·신 범위 중복 차단이 필요하다. 지문만으로 재계산할 수 없으면 해당 쓰기를 중지한다 |

## 9. 3차 재검토 · 공개와 내부 보호 단위 (draft)

- [제한 함수와 이력](COMMON.md)의 전이별 대조를 적용한다. 03은 잠근 C와 실제 보존·제거·추가·순서·첨부 집합, 04는 S에 속한 설정과 슬롯만 검사한다. 05에서는 저장된 C/S 판 쌍 및 순서와 슬롯별 사본을 비교한다. 같은 판 쌍의 기존 게시 확인은 새 P·링크 생성 0건이다. 06은 H 당시의 P·수신자·귀속과 허가까지의 위임 연속성을 검증한다. H를 통해 여는 최신 P와 H의 전달 사본은 별개다. 사용자 권한 회수 뒤에도 허가가 이미 난 L/E의 대사는 분리한다.
- 제한 업로드의 AssetObject.executionHash는 예약·외부 쓰기·불명 단계의 실행 검사다. STAGED에서는 이미 NULL이다. **08 결합·확정 시 없어진 실행 지문을 요구하지 않는다.** U/G·P·H·질문별 binding과 실제 W·F·목적·상태·미소모·기한·수신 주체를 현재 D 자격 아래 재검증한다. 수신 의도와 제출 의도를 같은 명령으로 보지 않는다. 수신 뒤 G 교체는 같은 이름·같은 파일이어도 구 객체의 새 G 연결을 막는다. STAGED 이후 원격 실물 유실·길이/판 손상은 새 ID 합성 없이 격리·대사한다.
- 08 T2에서 승인된 각 upload 답변의 (게시 질문 ID,객체 ID,새 refId)와 실제 소모 객체·INSERT 링크·R 답변 배열을 모두 대조한다. 그 밖의 답은 링크 0이다. 같은 수의 다른 파일 교체·G 단독 소모·R만 생성·필수 이력 누락은 rollback이다. 외부 CAPTCHA 성공은 rollback되지 않는다. 재개 가능 여부는 같은 G의 영속 검증 근거와 기한에 따르며 token 재사용으로 해결하지 않는다.
- 10과 파기에서는 숨김·보존·해제 전 각 질문의 원 슬롯과 실제 전이를 대조한다. 마지막 R 원문 제거 이후에도 U/G의 소모·최소 접수와 삭제·파기 표식의 독립 대조가 가능해야 한다. ASSET-02는 R 숨김 이후 읽던 바이트까지 최종 재인가에서 차단한다. 미해결 실물·복제본·백업은 RELEASED만으로 실제 삭제 완료 처리하지 않는다. 보호 근거가 함께 유실된 복원본은 공개·재제출을 닫는다.
