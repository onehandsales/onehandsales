# 자기 회사·브랜드·고객 포털 표시 설정

2026-12-24 KST · [5-6](../../DETAILED_DESIGN_PLAN.md#unit-5-6) · **draft** · [SETTINGS 01~07](../API-SPEC/SETTINGS_API.md#company-contract) · [DB01~08](COMMON.md) · [기존 구조와 전환 근거](../../EXISTING_BACKEND.md#company-5-6)

<a id="boundary"></a>
## 1. 저장 원본과 호출 방향

| 업무 원본 | 판단과 관계 | 경계 |
| --- | --- | --- |
| D01 계정, D02 공간·소속·사람 Actor·최초 생성 이력 | [Auth](AUTH.md)와 [Workspace](WORKSPACE_TEAM.md)의 기존 기반 및 5-2~4 후보를 참조한다. 일반 가입의 INITIAL_OWNER 이력으로 **어떤 공간을 준비하는지** 찾고 현재 일치하는 JOINED Owner 소속으로 다시 인가한다 | User의 직군 완료 시각·이메일, Workspace의 name·organizationName·kind, 현재 시각순 첫 소속은 회사 정보가 아니다. 한 계정의 Owner 공간 수에 UNIQUE를 걸지 않는다 |
| D02·D14 WorkspaceCompany 신설 | 공간당 0..1, 초기 설정 성공 뒤 1. 회사, 공개 설정과 브랜드를 한 행에 두어 로고의 단일 소유와 복합 저장을 보장한다. 공개 페이지는 활성 상태의 허용 필드 투영 | 명령마다 다른 판본을 사용한다. 별도 공개 사본·국가 마스터·담당자 소유권·질문별 테이블을 만들지 않는다. 고객 회사·고객 담당자·청구 기본값은 각 업무 소유 |
| D14 PortalSettings 신설 | 완료된 회사가 있는 공간당 1. 고객 수와 무관하고 헤더와 두 스위치가 한 포털 판본을 공유한다. 02에서 초기화하고 07이 독립 변경 | 회사 로고는 현재값만 읽는다. 고객별 접근 행·고객 로그인·고객 메시지·실제 포털 공개는 없다 |
| D14·D16 CompanyCommand 신설 | 공간당 0..N. 수신 명령의 입력 결합과 성공 증거를 분리할 상태가 필요하다. 포털 목의 attempts·committed 및 02~04의 응답 유실 대책이다 | 같은 모듈의 네 변경에 재사용한다. 업무 이력은 최소 행위자와 결과 판본으로 남긴다. 원문 응답·설문 사본이나 범용 외부 재시도 큐가 아니다 |
| D16 [파일](ASSET.md#boundary) | 회사 LOGO와 포털 HEADER는 각각 현재 연결 0..1. ownerId와 slotId는 각각 회사 ID 또는 포털 설정 ID다. AssetLink가 연결 원본이다 | 파일 ID를 회사 행에도 중복 보관하지 않는다. 저장에 같은 T로 참여하고 복사한 문서 BRAND는 문서의 별도 참조다 |

**호출 방향**. 단일 NestJS modular monolith에서 Company 기능 모듈이 아래 세 모델을 소유한다. Portal은 그 안의 별도 application 책임이다. presentation은 경로·검증·DTO·응답, application은 현재 권한·명령과 T 조정, domain은 유효값·전이, infrastructure는 Prisma·잠금·저장소 변환을 맡는다. 상위 조립부가 필요한 port만 등록한다. 다른 모듈의 repository 공유, domain/application의 Prisma·HTTP·Supabase·로거 구현 타입, domain의 Nest 의존을 금지한다.

| 조정자 → 공개 port | 전달값 → 결과와 실패 |
| --- | --- |
| Company/Portal use case → Auth 현재 자격, Workspace.WorkContext, User 표시 조회 | 검증 계정·기기/세션 세대, W·요청 소속·판본, 작업, 필요한 계정 ID → 활성 여부, 현재 역할·초대 제한·최초 Owner 근거·행위자와 허용 표시명. 권한 거절과 조회 실패를 분리한다. old WorkspaceAccessQuery의 존재 검사는 불충분하다. 최초 설정은 Workspace의 INITIAL_OWNER 사건에서 workspaceId·membershipId=actorMembershipId·roleAtEvent=OWNER·resultRevision=0를 확인하고 이 소속의 userId가 현재 요청자와 일치해야 한다. 사건과 소속을 다른 공간에서 조합할 수 없다. 이행이 불명확하면 완료·미완료를 추측하지 않는다 |
| Auth 로그인·NAV·대시보드 → Company.SetupSummary (읽기 전용 하위 모듈) | 호출자가 인가한 일반 초기 대상/초대 문맥과 공간 → 로그인은 일반 초기 완료 여부, NAV는 진입 판정과 허용된 이름, 대시보드는 회사 ID·setupComplete·detailsComplete만. 인증/공간 원본은 호출자가 제공한다. Summary는 Auth·Workspace를 재호출하지 않는다. 회사 로드 장애를 미완료로 변환하지 않는다. AUTH-03·12의 힌트는 발급 T에서 검증한 소속 문맥과 동일 context의 일관된 읽기를 사용한다. 세션 잠금 뒤 설정 행이나 최초 공간 논리 잠금을 거꾸로 얻지 않는다. 동시 완료의 최종 진입 판단은 NAV-01과 01에서 다시 한다 |
| Company/Portal → Assets.AssetBinding·AssetReferenceQuery | 허가한 소유자·현재 슬롯·신규 수신 ID 또는 제거·의도·판본 → 연결 결과 또는 허용된 메타데이터. Assets의 01/02 → Company의 좁은 FileAccessQuery는 확인된 문맥과 슬롯으로 대상·노출 상태만 판단하고 Assets를 재호출하지 않는다 |
| 문서 생성 use case → Company.DocumentDefaults, Assets.AssetBinding | 공간·현재 작업자와 업무 자격, 생성 T → 같은 시점의 회사와 기본값·유효 로고 참조 및 필요한 당사자 정보. 문서가 새 소유 ID로 고정한다. 계약 10 create-context에는 회사 ID·이름과 브랜드 규격·헤더·로고 객체 ID만 준다. 담당자·주소·로고 읽기 자격은 제외한다. 제안의 선저장 전 관찰값은 아래 4절의 조회로 인계한다. 생성 필수 원본 누락·조회 오류면 생성과 참조를 함께 중단한다 |

공개 조회 구현은 소유 모듈 하위 읽기 계층으로 분리한다. 같은 T가 필요한 모든 port에 같은 TransactionContext를 전달하고 도메인 값에는 넣지 않는다. 상위 조정자끼리 서로 주입하거나 파일·설정 모듈을 쌍방으로 import하지 않는다. SetupSummary·FileAccessQuery는 독립된 하위 조회 구현으로 등록한다. 인증 조정자와 회사 조정자가 의존하는 Auth 자격 조회도 로그인 use case와 분리한다. 01/06의 내부 파일 투영은 AssetReferenceQuery만 사용한다.

<a id="company"></a>
## 2. 물리 사전

모델명·필드명은 PostgreSQL의 대소문자를 보존한 테이블·열 이름과 같다. ID = Prisma String @db.Uuid / uuid, 문 = String / text, 문[] = String[] / text[], 수 = Int / integer, 여부 = Boolean / boolean, 시 = DateTime @db.Timestamptz(3) / timestamptz(3), 지문 = String @db.Char(64) / char(64). enum은 동명 Prisma/PostgreSQL enum이다. ?만 NULL 가능, 명시한 기본값 외에는 기본 없음이다. 독립 PK의 기본은 gen_random_uuid()이며 FK는 부모 값이다. 모든 FK는 **ON DELETE RESTRICT / ON UPDATE RESTRICT** 후보로 범위 밖 물리 변경을 막는다. 보존·이행 조건은 아래 5절을 따른다.

### WorkspaceCompany · 자기 회사의 초기 응답과 현재 표시·문서 기본값

| 컬럼 | 타입·기본 | 업무 의미·출처와 NULL |
| --- | --- | --- |
| id, workspaceId | ID PK, ID UNIQUE FK → Workspace.id | 서버 회사 키, 설정 대상 공간. 신규는 02에서만 생성. 기존 회사 이행은 5절의 별도 근거 필요. [5-14 문서](PROPOSAL.md#proposal-rows)와 [5-16](CONTRACT.md), [5-17](INVOICE.md#invoice-row)의 출처 공간을 강제할 비부분 UNIQUE(id,workspaceId)도 둔다. 고객 담당 계정이나 로고 판본은 이 키에 포함하지 않는다. 기존 키 검사 후 문서 FK보다 먼저 추가하고 중복 인덱스 비용을 측정한다 |
| contactId | ID FK → User.id | 02의 최초 설정자 계정. 현재 담당자 표시의 읽기 전용 원본. CRM 연락처·Actor·소속 ID와 구분. 02에서 요청 소속·초기 사건과 대조하고 담당자 변경 API는 두지 않는다. 조회 시 원 소속 회수·담당 계정 비활성·표시권 상실이면 담당 식별자와 이름을 함께 감춘다. 재가입으로 과거 담당 관계를 자동 복원하지 않는다. |
| industry, businessType, revenue | 각각 문 | 02의 업종·사업 형태·매출 구간 원값. 매출은 구간 라벨이며 거래 금액이 아니다 |
| teamEmails, purposes | 각각 문[] | 공란을 뺀 정규 팀 이메일 제안 0..3개와 선택 순서의 목적 1..7개. 빈 제안은 빈 배열. 소속·메일 생성 없음. 01에서 설문과 제안 주소를 재배포하지 않는다 |
| name, country, currency | 각각 문 | 02 입력에서 시작해 03이 바꾸는 현재 회사명·국가·기본 통화 코드. 최초 입력값 사본을 별도 보관하지 않는다 |
| addressLine1, addressLine2, city, postal, region | 각각 문? | 주소 첫 행·둘째 행·도시·우편번호·지역. 주소 없음은 다섯 NULL, 있으면 다섯 문자열이다. 빈 부분·공백·우편번호 선행 0 보존 |
| publicProfile, slug | 여부, 문 UNIQUE | 공개 표시 여부와 외부 주소 한 구간. 02는 FE에 맞춰 true와 서버 생성 slug를 쓰고 03에서 교체한다. 비활성 중에도 점유 |
| settingsRevision, brandingRevision | 각각 수 기본 0 | 회사 세부/로고/공개 저장 판본과 문서 기본값 저장 판본. 공통 로고 동반 시만 04가 둘을 함께 올린다 |
| brandHeader | BrandHeader 기본 NONE | NONE 이미지 없음, ABSTRACT 추상, PLANT 식물. [브랜드 값](../API-SPEC/SETTINGS_API.md#api-settings-04)의 소문자와 일대일 대응 |
| brandFormat | 수 기본 1 | 지원 기본값 집합 판본. 1은 small-square·font 없음·#22AD01·bonsai. 미지원 옵션 입력을 저장하지 않는다. 기존 판본 해석을 바꾸지 않는다 |
| setupCompletedAt | 시 | 02가 회사와 초기 설정을 함께 확정한 서버 시각. setupComplete는 이 행의 완료 사실에서 파생한다 |
| detailsCompletedAt | 시? | 첫 03 확정 시각, 그 전 NULL. detailsComplete는 NULL 여부로 계산하며 04 로고 변경으로 완료하지 않는다 |
| updatedAt | 시 기본 now() | 최초 생성 및 03/04 최종 변경 시각. 이후 application이 갱신. 시각을 판본으로 쓰지 않는다 |

- 독립 PK와 workspaceId 유일 인덱스는 참조와 공간별 단건 및 동시 최초 생성, slug는 전체 공간의 정확 일치 조회·충돌 방지에 사용한다. 대소문자·정규화 정책이 달라지지 않도록 ASCII slug와 결정적 정렬 규칙을 사용한다. 비활성 조건부 UNIQUE를 쓰지 않는다. contactId 인덱스는 계정별 참조·정리 검사에 사용한다. 표시명은 저장하지 않고 [5-7 표시 조회](USER_SETTINGS.md#display)로 현재 허용된 계정 이름만 읽는다. 표시 판본은 settingsRevision과 별개다.
- CHECK는 [02와 03의 값 사전](../API-SPEC/SETTINGS_API.md#api-settings-02)의 업종·사업 형태·매출·국가·통화 허용값(국가·통화는 편집 가능 집합으로 검사하고 초기 한정값은 02에서 적용), 비공백 이름과 120자 상한, slug ASCII 문법·길이, brandFormat=1, 판본≥0, setupCompletedAt≤updatedAt, 상세 시각이 있으면 그 구간 안을 보장한다. 주소는 전부 NULL 또는 전부 NOT NULL이며 각각 240자 이하, 미입력 전체는 NULL이다. NULL 비교가 UNKNOWN으로 통과하지 않게 각 분기를 명시한다. 최초 완료는 settingsRevision=brandingRevision=0, detailsCompletedAt=NULL이다. CHECK로 detailsCompletedAt이 있으면 settingsRevision>0을 보장한다. 반대 방향은 성립하지 않는다. 04의 로고만 바뀐 회사는 세부 미완료일 수 있다.
- 배열은 1차원(빈 배열 허용은 제안만), 원소 NULL 금지·cardinality 범위와 목적 허용 집합을 검사한다. 순서·중복·원문 길이·이메일 문법·JS trim과 소문자화·UTF-16 단위 상한은 application에서 다시 보장한다. PostgreSQL 문자 수만으로 FE의 코드 단위 경계를 대체하지 않는다. 제안 주소는 목적 제한된 개인정보다. 운영 저장·백업 암호화, 최소 조회·파기 시점은 Q-005·026 확정 대상이다. 내용 검색 인덱스를 두지 않는다.

- 현재 목의 settingsSeed는 공간 ID를 slug로 쓰고 공개를 켠다. live 초기 slug는 `c-`와 공간·계정에서 유도하지 않은 독립 난수 32자리 소문자 hex를 잇는 후보로 바꾼다. 02는 공개 활성 여부를 입력받지 않는다. 초기 공개 고지와 허용 필드·이전 주소 재사용 정책(Q-005·020·026)이 확인될 때까지 실제 외부 제공을 열지 않는다. 같은 slug에서 비활성화·재활성화는 로고를 삭제하지 않는다. 현재 행의 UNIQUE는 03으로 주소를 바꾼 뒤 옛 주소의 재점유를 막지 못한다. 미결 중에는 운영 주소 교체·재할당과 외부 공개를 차단한다. 즉시 재사용 허용 시에만 이 구조로 해제한다. 일정 기간 또는 영구 점유가 필요하면 이전 점유 근거·정리·동시 예약을 보장할 구조를 먼저 재설계한다. 저장된 true만으로 05와 공개 ASSET-02를 개방하지 않는다.
- 02의 최초 회사명은 공간명에서 파생시키지 않는다. 이후 03도 Workspace를 수정하지 않는다. 통화는 저장 이후 해당 원본을 명시적으로 사용하는 신규 입력의 후보일 뿐이다. 서비스·기존 프로젝트·시간·청구·장부·같은 회사의 매출 구간 라벨을 변환하지 않는다. 새 청구의 현행 USD 등 업무별 기본값이 우선한다. [Q-002 등 적용 범위](../../OPEN_QUESTIONS.md#company-5-6)를 따른다.

<a id="portal"></a>
### PortalSettings · 공간 공통 포털의 저장값

| 컬럼 | 타입·기본 | 업무 의미·출처 |
| --- | --- | --- |
| id | ID PK | 서버 설정 ID. 미리보기와 HEADER 대상 참조이며 접근권이 아니다 |
| workspaceId | ID UNIQUE FK → WorkspaceCompany.workspaceId | 02가 만든 동일 공간 회사. 회사 행 저장 뒤 생성한다. 같은 공간에서 두 번째 포털 금지 |
| enabled, bonsaiBranding | 여부 기본 false, 여부 기본 true | 포털 활성 표시와 기존 브랜드 표시 스위치. 포털 접근 자격이나 유료 권한이 아니다 |
| revision | 수 기본 0 | 두 스위치와 헤더의 단일 저장 판본. CHECK ≥0 |
| createdAt, updatedAt | 시 각각 기본 now() | 생성·마지막 실제 변경 시각. CHECK createdAt≤updatedAt. 값이 바뀐 07만 updatedAt 갱신 |

06은 공간 UNIQUE, 07과 파일 인가는 PK와 현재 공간 일치를 사용한다. 회사 1→포털 1의 역방향 필수성은 초기 생성 T와 이행 대사로 보장한다. 조회로 누락 행을 생성하지 않는다. 미리보기 URL·배너 닫기·복사 성공·현재 브랜드·고객 ID는 컬럼이 아니다.

<a id="command"></a>
### CompanyCommand · 재시도 입력 결합과 변경 증거

| 컬럼 | 타입·기본 | 업무 의미·출처와 NULL |
| --- | --- | --- |
| id | ID PK | 내부 명령 기록 키. HTTP request ID와 구분 |
| workspaceId, membershipId | ID, ID | 실행 공간과 처리 소속. (membershipId,workspaceId) → WorkspaceMember(id,workspaceId) 복합 FK. 서버가 인가한 실제 행 |
| userId, actorId | ID FK → User.id, ID | 실제 계정과 당시 사람 Actor. (actorId,workspaceId) → Actor(id,workspaceId) 복합 FK. 처리 소속과 계정·사람의 결합은 아래 잠금 검사로 보장한다 |
| operation | CompanyOperation | SETUP 02, DETAILS 03, BRAND 04, PORTAL 07. 시점·입력 결합과 결과 형태를 정한다 |
| field | PortalField? | 07이면 ENABLED 활성, BRANDING 표시, HEADER 헤더 중 하나. 나머지 NULL |
| intentHash, inputHash, keyVersion | 지문 UNIQUE, 지문?, 수 | 각각 범위+의도 키와 정규 요청의 목적별 서버 HMAC-SHA-256 소문자 hex, 사용한 양수 키 판본. 입력 지문은 비교 기한 뒤 파기 가능 |
| bindingVersion, executionHash | 수, 지문? | 양수 비교 규격과 최초 실행 세대의 결합. BOUND에서만 지문 필수, 종결과 동시에 NULL. 아래 2차 보완의 같은 두 열이다 |
| state | CompanyCommandState 기본 BOUND | BOUND 입력 확정만, APPLIED 업무와 결과 확정, CLOSED 미적용으로 종료 |
| resultId | ID? | APPLIED일 때 02~04는 회사, 07은 포털의 당시 PK 사본. 명령 이력의 ID이며 FK를 통한 현재 열람이나 복원 권한이 아니다 |
| settingsRevision, brandingRevision, portalRevision | 각각 수? | 확정 직후 결과의 해당 판본 사본. 현재 판본이 바뀌어도 불변 |
| createdAt, updatedAt | 시 각각 기본 now() | 최초 입력 결합과 마지막 상태/보존 변경. 이후 같은 T에서 서버 갱신 |
| executeBefore, replayUntil | 시, 시 | 미확정 명령의 실행 마감, 입력 비교와 완료 결과 조회 마감. 서버가 결정한 배타적 기한 |
| finishedAt | 시? | 확정 또는 미적용 종료 시각, BOUND만 NULL |

- BOUND·CLOSED는 결과 ID·세 판본 모두 NULL, APPLIED는 ID 필수이며 02~04는 회사와 브랜드 판본만, 07은 포털 판본만 필수다. 02 둘 다 0. 결과의 ID와 공간·판본 조합은 같은 T의 실제 반환 행에서 만든다. CHECK로 operation별 field와 NULL 조합·결과 수≥0·지문 형식, createdAt < executeBefore ≤ replayUntil, createdAt ≤ finishedAt(있을 때) ≤ updatedAt, APPLIED의 finishedAt < executeBefore를 검사한다. 변경 직전 DB 시각이 기준이다. 마감은 잠금 대기 뒤 재검사한다.
- 07의 field는 반드시 NOT NULL, 다른 작업은 반드시 NULL이다. keyVersion>0과 createdAt≤updatedAt도 검사한다. 상태별 CHECK는 finishedAt과 결과 열 각각의 IS NULL/IS NOT NULL을 먼저 강제한다. 03은 결과 settingsRevision>0, 04는 brandingRevision>0이다. BOUND이면 inputHash 필수, 종결 후 inputHash 제거는 updatedAt≥replayUntil이어야 한다. 시간 경과로 CHECK가 다시 평가된다고 가정하지 않는다.
- intentHash UNIQUE는 동시 최초 입력, (membershipId,workspaceId,createdAt)는 처리 소속·감사 확인, (executeBefore,id) WHERE state=BOUND는 미적용 종료, (replayUntil,id) WHERE inputHash IS NOT NULL은 비교 자료 정리에 사용한다. 입력 지문은 마감 전과 BOUND에 필수다. 보존 중 키 회전은 같은 논리 잠금·기존 판본 조회·구 판본 비교가 가능해야 한다. 기한 경과 후에는 결과를 내주지 않으며 최소 점유 증거를 유지한다. 키 폐기·이력 익명화·최종 삭제는 구 의도 재실행을 막는 전환과 Q-005 결정 전 중단한다.
- keyVersion은 원 의도·입력·실행 지문에 같이 고정한다. 논리 잠금은 비밀키 판본과 독립적인 동일 범위·키로 계산한다. 모든 쓰기 노드가 동일한 현재·구 키 집합을 읽도록 전환한 뒤 신규 판본 발급을 시작한다. 잠금 뒤 보존된 판본별 intentHash를 모두 찾아 하나일 때 그 판본으로 비교한다. 중복 행·필요 키 누락은 격리하고 새 명령으로 열지 않는다. 서로 다른 판본의 UNIQUE만으로 중복 방지를 보장할 수 없다.
- 업무상 주체·상태, 입력·실행 지문과 최소 결과만 보유한다. 03의 원주소·이름·slug, 02 제안 목록, 파일명·바이트·계정 자격을 이력 복구용으로 복제하지 않는다. 업무 행 이외의 독립 전달·발송은 없다. 실제 보존 정책으로 의무 감사 내용이 추가되면 같은 T에 포함할 항목을 확정한다.

| 상태 → 조작·자격 | 시점·검사와 다음 상태 | 실패·재진입 |
| --- | --- | --- |
| 행 없음 → 현재 인가한 Owner의 최초 요청 | T1에서 단일 지문 점유 후 BOUND, 생성·마감·입력·실행 문맥 기록. 결과·종료 시각은 없음 | 유일성 경합은 기존 의도 대조. 결합 전 실패는 업무 불변 |
| BOUND → 원 소속 Owner가 같은 입력 실행 | 실행 마감 전 T2에서 해당 명령 조건을 충족하면 APPLIED. 결과·finishedAt·updatedAt 기록과 executionHash 제거를 함께 확정 | 일시 실패는 BOUND 유지. 응답 불명은 원 키로 확정 여부부터 검사 |
| BOUND → 확정 거절 또는 마감 정리 | application이 같은 잠금에서 미적용을 확인하고 CLOSED. finishedAt·updatedAt을 쓰고 executionHash를 비우며 결과는 비운다 | 종료 T 실패 시 다시 확인한다. 마감이 지난 결합은 실행 금지 |
| APPLIED 또는 CLOSED → 동일 입력 재진입 | 원 결과 권한과 비교 기한 안에서만 APPLIED의 결과 확인 또는 CLOSED 충돌. 마감 이후 입력 지문 정리만 허용 | 다른 입력·만료는 재실행하지 않는다. 종결 상태 간 전이·재활성화 금지. 마감으로 포털·회사 값은 변하지 않는다 |

별도 lease나 전달 상태는 없다. 실행자는 DB transaction의 잠금 보유 중에만 바꿀 수 있다. 세 FK 원본(소속·User·Actor) 각각은 명령 0..N건을 가질 수 있고 담당 계정은 회사 0..N곳에 참조될 수 있다. 기존 PK와 공간·상태별 인덱스를 먼저 쓴다. 소속·계정·Actor 역참조 비용과 지문/상태 인덱스 쓰기 비용은 이행 전 실제 분포와 계획으로 확인한다. 현재 값에 목록용 인덱스를 추가하지 않는다. Actor의 공간 복합 유일 키는 [기존 인덱스](../../../../BE/prisma/migrations/20261008030000_create_list_definition_entry_and_values/migration.sql)에 있다. 같은 공간 내 다른 사람은 복합 FK만으로 배제되지 않는다. T1·T2에서 잠근 소속의 userId, Actor.workspaceMemberId와 WORKSPACE_MEMBER 유형·단일성, 요청자와 기록의 일치를 검사한다. 모호하면 STATE_CONFLICT로 중단한다. actorId·소속의 귀속 변경이나 재가입 행으로의 이력 이동을 금지한다.

<a id="atomic"></a>
## 3. 공동 확정·부분 실패·경합

모든 시각은 서버 UTC instant, 응답은 해당 시각 필드가 있을 때 UTC ISO다. 현지 일정·날짜 전용·환산 금액·반올림 계산은 없다. 계정 IANA 표시 설정을 회사 국가나 통화로 계산하지 않는다. DB CHECK·부분 인덱스·정렬 규칙 등 Prisma 선언으로 충분하지 않은 제약은 migration SQL 및 실제 카탈로그에서 별도 대조한다. 앱이 TransactionManager의 동일 context를 모든 참여 port에 전달한다. 참조 원본의 동시 변경에는 [파일 전역 순서](ASSET.md)대로 처음부터 가장 강한 필요 모드를 취한다. 프로젝트가 있는 문서 소비자는 프로젝트 접근까지 먼저 잡고, 회사 원본을 문서 부모보다 먼저 잡는다. 다른 부모부터 잡고 회사 조회로 역행하지 않는다. 부모와 결과의 갱신 시각에는 잠금 대기 전의 transaction 시작값을 재사용하지 않는다. 판본 증가와 같은 T에서 잠금 뒤 시각을 명시하고 역전이면 실패시킨다.

1. **읽기 R**. 01·06은 현재 주체·소속·업무·담당자/자산을 같은 읽기 snapshot에서 본다. 05는 slug와 현재 공개 표시를 함께 본다. 단일 질의면 별도 transaction 없음, 복수 질의면 같은 읽기 전용 Repeatable Read context다. 미허용 데이터와 부분 조회 실패를 없는 값으로 합치지 않는다. 응답 전 별도 짧은 최신 확인에서 접근·공개 상태·관찰한 ID와 관련 판본이 바뀌었으면 폐기 후 새 조회 또는 거절한다. 실제 파일 전송은 [5-5의 마지막 인가](ASSET.md#atomic)를 별도로 거친다. 01/06의 선택 결과 확인도 같은 R에 붙인다.
   - 마지막 확인은 읽기 snapshot 밖의 짧은 READ COMMITTED에서 관련 원본을 아래 순서로 공유 잠그고 새 질의로 검사한다. 01의 빈 회사도 초기 공간 논리 키, 05는 현재 slug 키 아래 부재를 다시 본다. 동일 판본에서 바뀔 수 있는 담당 계정의 표시값·허용 여부, 파일 참조 쌍, 결과의 상태·마감까지 비교한다. 불일치는 전체 R 재시도, 지속 시 조회 오류다. 공개·소속 회수가 앞서면 새 권한으로 축소/거절한다. 판정 후 이미 전송된 자료의 회수를 보장하지 않는다.
   - 결과 확인 R은 첫 논리 잠금 집합에 해당 의도의 공유 잠금을 포함하고, T1·T2·마감·정리와 같은 순서를 지킨다. 대기 뒤 최신 행과 DB 실제 시각(clock_timestamp)을 다시 읽는다. replayUntil 이상은 unavailable, 그 전 APPLIED는 applied, CLOSED 또는 executeBefore 이상 BOUND는 closed, 나머지 BOUND는 bound다. 미관측은 unavailable이다. 잠금 시간 초과를 미적용 판정으로 바꾸지 않는다.
2. **쓰기 T의 순서**. [5-4](WORKSPACE_TEAM.md)와 [파일 순서](ASSET.md#atomic)를 따른다. 후보를 먼저 구해 전역 순서의 논리 키(의도, 최초 회사 공간, 필요 시 이전·신규 slug를 포함) → 해당 User·자격·표시 원본 → Workspace 공유 → 필요한 원 담당 소속과 요청 소속·사람 Actor → 필요한 업무 행(회사 → 포털) → AssetObject → AssetLink → 기기·세션 → 명령 결과/이력 순이다. 논리 잠금은 DB 공통의 실제 signed bigint 순, 같은 종류의 행은 UUID 순, 사용하지 않는 집합은 생략한다.
   - 상위 키가 바뀌었으면 뒤에서 추가 획득하지 않고 처음부터 다시 잡는다. READ COMMITTED의 잠금 뒤 새 질의로 현재 자격·loginVersion·세션 회수·소속 판본·역할·관계 및 기한을 검사한다. 권한 회수는 같은 부모 배타, 설정 작성은 해당 행 배타, 문서 복사는 회사 공유, 참조 추가/종료는 파일 배타다. 07은 회사 존재를 공유 확인하고 포털만 배타로 변경한다. 파일 변경 시 원본 배타 조건은 그대로다. 기기·소속 등 검증만 하는 행은 공유, 회수·변경 주체는 배타를 사용한다. 장시간 사용자 입력·이미지 처리·네트워크 대기 동안 잠그지 않는다.
   - 02는 생성 전에 공간 키와 자동 slug 후보까지, 03은 현재·요청 slug를 함께 선점한다. T1은 실제 필요한 의도·인가·대상 확인만 수행한다. T2에서 02는 생성 전 공간에 회사와 포털이 모두 없는지, 03/04/07은 동일한 회사·포털 쌍과 필요한 기존 슬롯을 확인한다. 02 충돌은 새 질의로 원 결과와 다른 회사 생성을 구분한다. 파일 상태를 확인하다 더 앞선 잠금이 필요하면 전부 놓고 재시작한다.
3. **입력 결합 T1**. 원시 검증과 예비 인가 후 [공통 의도](../API-SPEC/SETTINGS_API.md#company-write)를 포함한 공통 순서의 논리 잠금 집합부터 시작해 현재 권한을 다시 확인한다. 없는 행에는 정렬된 transaction advisory lock과 조건부 INSERT·유일 제약을 사용한다. 새 명령만 BOUND를 독립 commit한다. 기존 APPLIED는 현재 결과 조회권과 입력부터 검사한다. 최초 회신을 잃어도 원 요청으로 같은 행을 찾는다. T1 실패면 업무 변경 없음, commit 불명이면 새 연결에서 같은 키를 확인한다.
4. **실행 T2**. 이번 실행에 필요한 논리 키 전체를 2항 순서대로 다시 잡는다. 의도까지 포함한 잠금 아래 기록을 확인해 같은 키의 다른 입력과 종결을 먼저 구분한다. 현재 Owner와 원 처리 소속, 자격, 결과 접근 범위는 재생에도 검사한다. BOUND일 때만 요청 소속의 기대 판본·업무 판본·전체 대상·파일 상태를 검증한다. 기기·세션을 포함한 인가가 유효할 때만 업무 변경과 APPLIED 조건부 갱신을 함께 확정한다.
   - 최종 갱신은 같은 id·BOUND·마감 전·같은 입력이어야 한다. 잠금 뒤 실제 DB 시각을 한 번 포착해 마감 비교와 finishedAt·updatedAt에 함께 쓴다. transaction 시작 시각으로 대신하지 않는다. 하나라도 실패하면 업무·파일·이력 모두 rollback, T1 결합과 이미 완료한 별도 수신/계정 생성은 남는다. BOUND만으로 백그라운드 실행하지 않는다. 잠금 충돌·교착은 같은 명령으로 전체 T를 제한 재시도하고 해결되지 않으면 대기 또는 재조회로 돌린다. 판본 상한에서 증가가 필요하면 STATE_CONFLICT로 전부 중단하며 0으로 순환시키지 않는다.
5. **종료·복구**. 확정 거절로 폐기할 명령 또는 만료 BOUND는 같은 의도 잠금에서 최신 미확정 확인 후에만 CLOSED로 바꾼다. 업무 T가 abort된 경우 별도 짧은 종료 T를 쓴다. 그 사이 APPLIED면 적용 결과가 우선이다. 폐기 여부가 불명확하면 실패로 단정하지 않는다. 일시 장애는 같은 입력의 BOUND 재개가 가능하다. APPLIED·CLOSED에서 재실행은 없다. commit 뒤 응답 유실은 동일 요청 결과 확인, 다른 값은 새 의도다.
   - 원 입력만 잃었다면 유효한 키와 원 문맥으로 [결과 확인](../API-SPEC/SETTINGS_API.md#company-result)만 하고 변경을 재전송하지 않는다. 결과 기한이 지났거나 키를 잃었으면 01/06·NAV로 최신 상태를 읽고 과거 성공을 추정하지 않는다. 지연 중인 변경과 이전 마감이 불명확하면 자동 대체 명령을 보내지 않는다. 수명 수치·운영 대사는 Q-005·026에 남긴다. 종결 정리도 같은 의도 잠금을 사용한다. 지문 정리는 종결·기한 조건부 갱신으로 inputHash와 updatedAt만 바꾼다. 조회는 T1을 만들거나 BOUND를 마감·재개하지 않는다. 상태·기한은 [읽기 전용 확인](../API-SPEC/SETTINGS_API.md#company-result)에 대응한다. 현재값이 우연히 같아도 해당 명령의 APPLIED 증거가 되지 않는다. 01·06의 결과 확인은 입력 비교 없이 원 명령의 범위와 권한을 적용한다. 같은 키로 변경을 재요청하는 경우에만 원 입력 비교가 필수다.

| 시작·충돌 | 확정 조건과 남는 결과 | 반대 순서와 실패 |
| --- | --- | --- |
| 없음 → 02 | 현재 일반 초기 Owner만 가능. 회사 → 동일 공간 포털 → 명령 결과. 별도 계정 전역 boolean 쓰기 없이 같은 회사 행으로 완료를 투영한다 | 같은 공간 다른 의도는 한 건만 201, 나머지 409. 포털 생성 실패면 회사도 없다. 회수 선확정이면 02 불가 |
| 03 ↔ 03·04 | 현재 Owner의 03은 settingsRevision 일치 시 전체 편집값·로고·공개 설정과 해당 판본 +1. 새 명시 저장은 같은 값도 +1. detailsCompletedAt 최초만 설정 | 04 브랜드만이면 03과 순서 무관하게 최신 반대편을 유지한다. 04 로고 동반은 두 판본이 일치해야 모두 +1, 충돌 시 어느 쪽도 쓰지 않는다. 다른 필드를 옛 DTO로 덮지 않는다 |
| 공개 켬 ↔ 끔, 헤더 프리셋 변경 | 03으로 현재 Owner가 주소·공개 여부를 저장한다. 켜거나 꺼도 다른 공간에 주소를 넘기지 않는다. 04는 같은 주체가 허용 프리셋 간 이동만 한다 | 03 실패는 이전 공개 범위 그대로, 04 실패는 이전 기본값 유지. 완료 시각을 지워 미완료로 돌리는 경로는 없다 |
| 두 공간의 같은 slug | global UNIQUE, 비활성도 점유. 빈 주소에 한 명만 성공, 내부 충돌은 같은 안전한 오류. 이전 주소는 저장 확정까지 유지 | 초기 자동 주소 충돌은 해당 생성 T를 전부 취소하고 새 후보로 제한 재시도한다. 03의 사용자 입력은 자동 변경 금지. 서로의 주소를 동시에 요청해도 두 주소 교환 명령이 되지 않는다 |
| 07 두 필드 또는 같은 필드 | 같은 포털 revision 일치 후 정확히 한 필드. 실변경만 +1. 같은 값·같은 현재 헤더 유지 또는 빈 헤더 재제거는 성공 기록만 남긴다 | 다른 변경이 먼저면 낡은 요청은 동일 값이라도 409. 새로 읽고 다시 선택한다. 04 변경은 포털 판본을 바꾸지 않는다 |
| 파일 교체 ↔ 문서 생성·정리 | 잠긴 회사 원본과 실제 현재 LOGO에서 문서 BRAND를 만든다. 선확정한 시점의 조합 전체를 사용한다 | 03/04/07 실패면 이전 참조 유지. 정리 먼저면 최초 연결 거절, 연결 먼저면 정리 중단. 이미 고정한 문서·발송 참조는 유지한다 |
| 저장 ↔ 회수·로그아웃·탈퇴 요청 | 회수·정지·현 세션 종료가 먼저면 신규 쓰기·이전 결과 접근 거절. 저장이 먼저면 업무 결과는 유지하고 이후 접근만 차단한다 | 삭제 요청 기록 자체로 회사·공간·타 기기·공개 설정을 삭제/변경하지 않는다. 다른 소속이나 재가입 소속으로 과거 영수증을 조회할 수 없다 |

<a id="snapshot"></a>
## 4. 읽기 원본과 복사

- 회사 로고는 COMPANY.LOGO, 포털 헤더는 PORTAL.HEADER다. 실제 변경 전 [수신](../API-SPEC/ASSET_API.md#api-asset-01)을 별도 확정하고 같은 주체·공간·소속·대상·용도와 최초 마감 또는 바로 그 슬롯의 기존 ACTIVE를 검증한다. 유지 시 재부착하지 않는다. 변경은 옛 참조 보존/종료와 새 참조를 같은 T로 처리한다. 실패한 새 업로드는 업무 저장 성공이 아니다. 수신이 불명이면 같은 파일 의도 대사 전 다른 키로 재실행하지 않는다. 저장소 호출·처리권·버전 확인·미사용 제거는 Assets 소유다. 승인된 슬롯에서 교체·제거할 때만 이전 현재 연결을 종료한다. 공개 끄기·포털 끄기·문서에서 숨기기는 해제 명령이 아니다. 재활성화는 현재 로고만 허용한다. 숨겨진 문서의 BRAND도 해당 문서의 보존 근거를 따른다.
- 5-14 제안은 회사명과 발신 계정, 5-16 계약은 회사명 선택 근거와 직접 확정한 당사자·서명자, 5-17 청구는 회사명·해당 발신 주소와 발신 계정을 구분한다. 회사와 주소 다섯 필드를 한 줄 요약으로 역파싱하지 않는다. 목 청구 주소는 주소가 있을 때 line1·line2·city·postal·region 중 값이 있는 줄과 국가를 이어 쓴다. 문서별 당사자·청구/서비스 통화와 서식은 해당 단위에서 재확인한다.
- 세 생성 경로는 현재 `snapshotDocumentBranding`의 companyId·defaultsRevision(brandingRevision)·defaults·logo를 문서에 복사한다. live는 settingsRevision도 출처로 함께 고정하는 제안이다. 실제 로고는 독립 SNAPSHOT 참조를 만든다. 브랜드 판본만으로 로고를 역산하지 않는다. 5-18의 현재 청구 표시값과 5-19의 전달 snapshot은 별개다. 고객·프로젝트·폼은 회사·고객·로그인 연락처 ID를 섞지 않는다. 폼 로고·배경, 예약 로고를 회사 로고에 자동 동기화하지 않는다. 브랜드·로고·회사명의 관찰 시점과 DB의 확정 시점을 구분한다. [청구](INVOICE.md#invoice-atomic)는 최초 의도 T1에 신규 청구 기본값만, 실제 생성 T2에 회사·작성자·주소·브랜드와 독립 로고 참조를 고정한다.

| 실제 소비자 | 관찰과 실패 시 보존 | live에서 고정할 경계 |
| --- | --- | --- |
| 제안 create-proposal-store.create | 기존 성공 확인 뒤 회사 브랜드·발신 회사명을 **신규 고객·프로젝트 선저장보다 먼저** 읽는다. 실패한 시도의 지역 변수는 다음 시도에 고정되지 않는다 | [DOCUMENT-01/02](../API-SPEC/DOCUMENT_API.md#api-document-01)의 생성 경계에서 선저장 전에 같은 시점의 조합을 읽고 해당 시도에 비교 근거를 유지한다. 본 생성 T에서 같은 W·소속과 회사 ID·판본 둘·로고 참조 및 해당 발신 계정 원본까지 재검사한다. 달라지면 이전 로고 재부착·무음 교체 없이 충돌로 중단하고 최신 조합 확인 후 재시도한다. 선저장 고객·프로젝트는 그대로다. [5-14의 observation](../API-SPEC/DOCUMENT_API.md#api-document-02)은 NAV 판본 갱신과 별도로 유지한다. 현재 회사·발신자 조합 변경 시 OBSERVATION_CHANGED로 재확인한다. 제안 키·양식과 발신 조합의 비교 규격은 [DOCUMENT-02](../API-SPEC/DOCUMENT_API.md#api-document-02)를 따른다. 개인 표시 변경은 관찰 원본에서 제외한다. |
| 계약 create-contract-store.read/create | 선택용 회사명과 사용자가 확정한 당사자 입력을 구분한다. 개인·사업 형태별 숨김 값은 계약 정규화에 따른다 | 생성 T의 브랜드와 작성자 원본을 읽고 당사자 입력을 현재 회사명으로 무단 교체하지 않는다. [5-16](CONTRACT.md)에서 회사 ID·활성 명의의 이름 후보·기본값 규격/헤더·로고 식별을 관찰하고 생성 시 실제 값으로 비교한다. 두 판본은 실제 확정 시점으로 고정한다 |
| 청구 create-invoice-store.create | 최초 의도가 고정한 청구 기본값은 실패 재시도에도 유지한다. 회사·주소·브랜드는 생성 직전 다시 읽는다 | 문서 생성 T 당시 회사 조합을 사용한다. InvoiceImages의 헤더는 content.header, 로고는 hideLogo면 숨김, 아니면 개별 로고 → 고정 BRAND 순이다. 프리셋 그림의 자동 표시를 전제하지 않는다. [5-17·18 인계](INVOICE_SETTINGS.md#capture)에서 최초 의도는 03 T1, 회사·브랜드 확정은 T2로 구분했다. 공간 표시 변경으로 기존 로고를 바꾸지 않는다. [5-19](INVOICE.md#invoice-fulfilment)는 문서의 생성 당시 회사·브랜드와 저장된 파일을 복사한다 |

세 경로 모두 이미 확정된 의도는 현재 결과 접근권을 확인한 뒤 기존 문서로 복귀한다. 브랜드 재수집이나 중복 참조 생성을 하지 않는다. 회사 동시 갱신은 생성 T의 잠금 선후에 따르며 제안은 선저장 전 관찰을 검사한다. 계약은 [11](../API-SPEC/DOCUMENT_API.md#api-document-11)의 활성 관찰값을 비교한다. 개인 명의는 회사명 비교를 제외하되 회사 ID·브랜드는 확인한다. 같은 값의 재저장으로 바뀐 회사 판본만으로는 계약 생성을 거절하지 않는다. 기존 제안에서 회사명 부재 시 세션 이름을 쓰고 계약 선택용 이름을 빈 값으로 두는 목 분기는 이행 누락이나 조회 장애를 정상으로 처리할 근거가 아니다. 문서 대상 회사 근거가 불충분하면 해당 경로는 이행 확인까지 보류한다.

<a id="migration"></a>
## 5. 이행·보존·검증 조건

1. 기존 직군 완료·Owner 존재·공간 이름·이전 고객 Company·목 fixture로 실제 회사나 공개 상태를 생성하지 않는다. 초기 근거, 공간별 중복, 기존 역할·Actor·계정 고아, 미매핑 회사/포털·비정상 주소·slug 충돌·유효하지 않은 파일을 확인한다. 입증할 수 없는 행은 격리하고 Q-003·005·020에서 해당 전환을 보류한다.
2. 5-4 현재 소속 및 5-5 자산 구조·권한을 먼저 준비한다. 보정 전부터 구 직군/공간 생성과 기존 소속 존재만 보는 경로를 이행 대상에서 차단하거나 새 초기 이력·권한 검사를 보장하는 호환 경로로 전환한다. 구 응답 형식 보존만으로 구 쓰기를 허용하지 않는다. 새 테이블·enum·제약·부분 인덱스·주석 도입 → 검증된 자료만 보정 → 회사·포털 쌍, FK·유일성·표시·자산 참조 대사 → 읽기와 변경을 소비자별 동시 전환한다. 기존 회사 HTTP 소비자는 확인되지 않았다. 두 모드 이중 저장과 자동 fallback은 금지한다.
3. 불일치 시 공개·쓰기·정리를 중단하고 마지막 검증 자료와 명령 결과를 대사한다. 신규 쓰기 전에는 경로를 끌 수 있다. 쓰기 후에는 구 목·직군 API로 되돌려 확정값을 숨기지 않는다. 기존 User/Workspace→소속 CASCADE와 새 RESTRICT, 과거 Actor·파일·문서 참조를 함께 확인한다. Q-005에서 익명화·보존·백업·복구·공개 주소 재사용을 결정하기 전 실제 파괴 작업은 금지한다. 외부 제공된 내용과 제거된 바이트는 DB rollback만으로 회수·복원할 수 없다.
4. [DB07](COMMON.md) 기준으로 각 표 제목과 열의 한글 설명·기본값·단위·NULL·관계 의도, enum·제약·인덱스의 조회 근거를 Prisma `/// 기능 : ...`와 일치시킨다. 구현 때 migration의 COMMENT ON TABLE/COLUMN을 반영하고 실제 카탈로그·제약·실행 계획·경합과 복원으로 확인한다. 이번에 제품 schema나 SQL을 변경하거나 실행하지 않았다.

### 5-24 · 공개 예약 화면의 이름 출처

[EventType.companyName](SCHEDULING.md#event-source)은 05가 W.name을 생성 시점에 고정한 값이다. 실제 createType의 session.workspaces 표시 이름과 대응한다. 회사명 변경·회사 미설정이나 로고 교체로 이 값을 바꾸지 않는다. 문서 브랜드 snapshot을 읽는 세 경로와 분리한다. Company API·WorkspaceCompany 잠금·회사 로고 자동 참조를 추가하지 않는다.

05의 expectedWorkspaceName은 앱이 보여 준 공간명과의 비교값이다. T1·T2가 같은 소유 W의 이름과 대조하고 T2에서만 서버 원본을 고정한다. 이름이 바뀌면 자동 대체하지 않는다. 04 detail·07은 최초 회사명, 06은 이 필드를 변경할 수 없다. [5-24 근거](../../EXECUTION_PLAN.md#stage5-24-review).

### 2차 보완 · 가입·회사 최초 저장·재개

가입의 W·Owner·Actor와 초기 접근 문맥에서는 미설정이 정상이다. 가입 T의 D14는 [청구 설정 원본](INVOICE_SETTINGS.md#initialization)이다. 작업 적용 순번·도입한 고객 초기 사전도 같은 T에 공급하지만 회사·포털 완료 행은 아직 생성하지 않는다. 02에서만 두 원본과 결과 및 필수 이력을 공동 확정한다. 회사만 있거나 포털만 있거나 과거 02 성공 후 둘 다 없으면 미설정으로 재생성하지 않는다. 승인한 기존 공간 이행 명세 및 영속 02 결과 ID·W와 양방향 대조하고 손상은 실패로 격리한다.

CompanyCommand에 bindingVersion(수, 양수 필수, 정규화·실행 형식)과 executionHash(지문?, 별도 목적의 HMAC-SHA-256)를 위 명령 사전에 반영했다. T1에서 의도·동작·서버 확인 계정·sessionId·loginVersion·W·M·M 판·동일인 Actor로 고정한다. CHECK로 BOUND만 32바이트의 소문자 hex 64자리(char(64), ^[0-9a-f]{64}$) 필수, 종결과 동시에 NULL이다. T2는 동일 세대·소속 판과 현재 권한을 둘 다 요구한다. 최초 판을 복원할 수 없는 BOUND는 재결합하지 않는다. 키 회전과 입력 형식 변경을 따로 이행하고 결과는 최초 귀속에서만 현재 권한으로 확인한다. 재조회한 최신 브랜드나 담당자가 원 명령 결과를 바꾸지 않는다.
