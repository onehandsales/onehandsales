# 파일 수신과 인가된 바이트 접근

2026-12-23 KST · [5-5](../../DETAILED_DESIGN_PLAN.md#unit-5-5) · **계약 상태 draft · [5-5 별도 검토·보완 완료](../../EXECUTION_PLAN.md#stage5-5-review-20261223)**. [4단계 대응](../../API_OUTLINE.md)에서 두 HTTP 경로를 유지하고 [공통 C01~C14](COMMON.md)와 [D16 DB 정본](../DB-SCHEMA/ASSET.md)을 적용한다. 현재 User Web은 File/Blob 목이며 [기존 BE](../../EXISTING_BACKEND.md#assets-5-5)에 이 서비스는 없다. 두 API 모두 User Web의 계약이다.

| API | 목적 | HTTP | 판정 |
| --- | --- | --- | --- |
| [API-ASSET-01](#api-asset-01) | 업무별 임시 파일 수신 | `POST /api/assets/staging` | 신규 |
| [API-ASSET-02](#api-asset-02) | 인가된 파일 내용·미리보기 접근 | `GET /api/assets/:assetId` | 신규 |

Assets application이 수신·검증 결과·저장소 대사와 실제 제공을 조정한다. **업무 저장**은 각 업무가 소유한다. 원 업무의 저장·교체·취소·복사·게시·삭제 명령에 [연결 port](../DB-SCHEMA/ASSET.md#atomic)를 사용한다. 파일만으로 타 업무를 수정하는 확정/삭제 HTTP는 없다. 저장 전 취소는 화면 폐기와 만료 정리로 충분하다. 01의 같은 입력 재전송과 업무 자체 결과 확인을 구분하므로 별도 파일 목록/상태 API도 신설하지 않는다. 브라우저가 파일까지 잃은 경우의 한계는 아래 01에 적었다.

<a id="purposes"></a>
## 허용 용도와 실제 화면

`I`는 image/png, image/jpeg, image/webp다. `D`는 I와 application/pdf, text/plain이다. 각 파일은 1~2,097,152바이트, EVENT_LOGO만 1~5,242,880바이트다. FE의 MB 표시는 1024 배수다. 한 요청은 하나만 받는다. 아래 수량은 **최종 업무 저장 시** 다시 검사한다. 기재한 제한은 실운영 공급자 정책과 구분한다.

| AssetPurpose · 요구 | 현재 조작·실제 검증 근거(User features 아래) | 형식·수량 및 대상 결합 | 01 변경 권한 → 02 내부 읽기 / 슬롯 |
| --- | --- | --- | --- |
| CLIENT_AVATAR · CLI-002·003·005 | 고객 목록·상세와 이미지 편집. [client-edits](../../../../FE/user-web/src/features/clients/model/client-edits.ts), [ClientAvatar](../../../../FE/user-web/src/features/clients/components/client-avatar.tsx) | I 0..1, targetId=고객 | N → N / CLIENT.AVATAR. 선택창에서 취소하면 기존 이니셜/이미지 유지 |
| PORTAL_HEADER · CLI-006 | [포털 헤더](../../../../FE/user-web/src/features/client-portal/components/portal-header-dialog.tsx)와 [공간 설정](../../../../FE/user-web/src/features/client-portal/data/create-portal-store.ts) | I 0..1, targetId=SETTINGS-06의 settingsId | O → W+포털 접근 / PORTAL.HEADER. 토글 즉시 저장과 헤더 명시 저장 분리. 현재 회사 로고를 보여주는 내부 미리보기 |
| TEMPLATE_IMAGE · TSK-002·008~010 | [템플릿 파일](../../../../FE/user-web/src/features/task-template/model/template-values.ts), [일괄 복사](../../../../FE/user-web/src/features/tasks/data/create-task-store.ts), [상세](../../../../FE/user-web/src/features/tasks/components/task-panel.tsx) | I 0..N, 한 번에 한 파일 추가. FE에 총수 상한 없음. targetId=템플릿, childId=기존 항목 또는 draftId=신규 항목 | O → W+템플릿 접근 / TEMPLATE_ITEM.IMAGE. 적용본은 TASK.IMAGE, J. 일반 할 일 첨부 추가는 안내만 유지 |
| PROPOSAL_COVER · PRO-003·004 | [스타일](../../../../FE/user-web/src/features/proposals/model/proposal-style.ts), [제안 문서](../../../../FE/user-web/src/features/proposals/components/proposal-document.tsx) | I 0..1, targetId=제안. 테마 변경·숨김과 파일 제거 구분 | N+O+J·미보관 Drafted·진행 전달 없음 → N+J+문서 / PROPOSAL.COVER. 전달 창 미리보기도 동일 문서 |
| CONTRACT_SOW · CON-001·003 | [계약 기본 조건](../../../../FE/user-web/src/features/contracts/model/contract-basics.ts), [계약 표시](../../../../FE/user-web/src/features/contracts/components/contract-editor.tsx) | D 0..1, draftId=새 계약, targetId=선택한 기존 고객, projectId 필수 | O+J 수신 → CONTRACT.SOW. 저장 후 이름만 표시, stage·member로 SOW 바이트 미제공. 02는 [계약 상세](DOCUMENT_API.md#api-document-10) 자격을 갖춘 N+J의 CONTRACT.BRAND만 |
| INVOICE_HEADER, INVOICE_LOGO · INV-001(표시)·003·006 | [청구 편집](../../../../FE/user-web/src/features/invoices/components/invoice-file-editor.tsx) | I 각각 0..1, targetId=청구. 자체 로고, hideLogo, 생성 시점 브랜드 대체 표시를 구분 | N+O+J·미입금 Drafted·진행 전달 없음 → N+J+청구 / INVOICE.HEADER·LOGO |
| INVOICE_ATTACHMENT · INV-003 | [내용](../../../../FE/user-web/src/features/invoices/model/invoice-content.ts), [전달 선택](../../../../FE/user-web/src/features/invoices/model/invoice-delivery.ts) | D 0..10, targetId=청구. 헤더·로고와 별도 한도, 파일 ID는 전체에서 중복 금지 | 같은 변경 권한 → 이름·선택만 / INVOICE.ATTACHMENT. lockAttachments 안내는 외부 파일 제공 권한이 아니다 |
| FORM_DOWNLOAD · FRM-002·004·007 | [질문 편집](../../../../FE/user-web/src/features/forms/model/form-editing.ts), [공개 입력](../../../../FE/user-web/src/features/forms/components/form-answer-input.tsx) | D, download 요소당 정확히 1. 100개는 전체 요소 한도다. targetId=폼, childId=기존 질문(타입 변경 전도 같은 폼인지 검증) 또는 clientChildKey=신규 질문 | O → 편집은 이름·비활성 버튼, 게시본은 P / FORM·PUBLICATION.DOWNLOAD. 타입 변경 시 연결 해제 |
| FORM_BACKGROUND, FORM_LOGO · FRM-003·004·007 | [폼 설정](../../../../FE/user-web/src/features/forms/model/form-settings.ts), [배경](../../../../FE/user-web/src/features/forms/hooks/use-form-appearance.ts), [로고](../../../../FE/user-web/src/features/forms/components/form-logo.tsx) | I 각각 0..1, targetId=폼. 배경 유무와 coverPreset, 로고 연결과 displayLogo 구분 | O → N+폼 / FORM.BACKGROUND·LOGO. 숨김 원본은 O 편집 전용, 현재 표시할 게시본만 P / PUBLICATION의 해당 슬롯 |
| FORM_ANSWER · FRM-006·007 | [답변 검증](../../../../FE/user-web/src/features/forms/model/form-response.ts), [내부 상세](../../../../FE/user-web/src/features/forms/components/form-response-detail.tsx) | D, upload 질문별 필수 1 또는 선택 0..1. targetId=폼, childId=게시 질문, publishedVersion 필수, shareId 조건부. 파일명 trim 후 비어 있지 않고 원 길이≤200 | S → N+해당 응답 / RESPONSE.ANSWER. 제출 후 응답자·공개 링크·접수증으로 읽지 못한다 |
| EVENT_LOGO · SCH-004·005 | [예약 유형](../../../../FE/user-web/src/features/scheduling/model/event-settings.ts), [공개 보기](../../../../FE/user-web/src/features/scheduling/components/public-booking-view.tsx) | I 0..1, **5 MiB**. targetId=유형 또는 draftId=신규 유형 | O → O+유형 편집 또는 공개 중 P / EVENT.LOGO. 회사 로고와 분리. 예약 확정 기능 없음 |
| EXPENSE_RECEIPT · LED-003 | [비용 값](../../../../FE/user-web/src/features/bookkeeping/model/expense-values.ts), [개별 저장](../../../../FE/user-web/src/features/bookkeeping/data/expense-commands.ts) | I 0..1, 이름은 FORM_ANSWER와 같은 검사. targetId=비용 또는 draftId=신규 비용. projectId는 최종 연결 프로젝트가 있을 때만 필수 | O+수정 가능 → [5-25 상세](LEDGER_API.md#api-ledger-01)의 O+현재 비용(연결 시 J) / EXPENSE.RECEIPT. 청구·상환 완료 수정 금지. hasReceipt만 참인 표본에 파일을 만들지 않는다 |
| COMPANY_LOGO · NAV-003·SET-001~003 | [로고 판독](../../../../FE/user-web/src/features/company-settings/hooks/use-company-logo.ts), [회사·브랜드](../../../../FE/user-web/src/features/company-setup/data/create-company-store.ts) | I 0..1, targetId=SETTINGS-01의 회사 ID. 대시보드 상세 창과 회사·브랜드 화면이 같은 로고를 변경 | O → W+회사/포털 허용 표시 또는 활성 공개 프로필 P / COMPANY.LOGO. 문서별 BRAND 참조는 독립 |
| PROFILE_PHOTO · SET-004 | [프로필 검증](../../../../FE/user-web/src/features/account-settings/model/profile-validation.ts), [개인 저장](../../../../FE/user-web/src/features/account-settings/data/create-profile-store.ts) | I 0..1, 계정은 서버가 결정. 대상 ID 입력 없음 | A → A / PROFILE.PHOTO. 사용자 계정 범위이며 로그인 이메일 변경·팀원 공개로 확장하지 않는다 |

**QUA-009 공통**. MIME·크기와 별개로 고객·포털·회사/브랜드·개인·템플릿·제안·예약·비용은 선택 시 createImageBitmap 후 close를 확인했다. 계약·청구·폼의 형식/크기 검사에 같은 사전 디코딩을 가정하지 않는다. FE에서 형식이 맞아도 서버가 실제 서명·포맷 파싱·전체 이미지 디코딩·크기·손상과 안전성 검사를 다시 한다. PDF는 안전한 문서 판독, TXT는 바이너리 위장 방지와 허용 인코딩 판독이 필요하다. 확장자나 MIME 단독 승인은 없다. 디코딩 자원 한도·TXT 인코딩·위험 콘텐츠 검사·메타데이터 처리·총 요청 부하 기준은 Q-026·027에서 확인 전 해당 실수신을 열지 않는다. 업무별 기존 상한을 완화하지 않는다.

**제외 근거**. [공개 청구 생성기](../../../../FE/user-web/src/features/public-invoice/hooks/use-invoice-generator.ts)는 GIF도 허용하고 2 MiB 초과와 decode 실패를 처리하는 브라우저 인계다(PUB-012). [비용 CSV](../../../../FE/user-web/src/features/bookkeeping/model/read-expense-csv.ts)는 .csv·비어 있지 않은 2 MiB 이하·이름≤255·UTF-8 판독 후 LEDGER-11/12의 텍스트 반입이고, 09/10은 준비한 CSV 내용 조회다. [폼 양식](../../../../FE/user-web/src/features/forms/data/form-templates.ts)의 .gif는 객관식 선택지이고 원본 질문의 첨부는 null이다. 정적 예시·프리셋·G06/Office 자료, 일반 할 일 추가 안내, 청구 데모 첨부, 서명 입력, 오류 신고 screenshot을 이 용도에 추가하지 않는다.

<a id="transport"></a>
## 두 경로의 전송과 권한

- [C02~03](COMMON.md#access)의 A/W/N/J/O와 P/S를 적용한다. A와 모든 내부 요청은 `Authorization: Bearer <App access>` 필수다. 공간 요청에는 `X-Workspace-Membership` UUID, `X-Membership-Revision` 0..2147483647 십진 문자열을 각각 한 번 보낸다. A는 둘 다 금지한다. 개인·공간·공개 P·제한 S의 자격을 혼합하지 않는다. 02 stage에서 자격이 없으면 객체 조회 전 401이다. 무효 App 인증은 401, 유효한 자격과 다른 종류의 파일은 404다. S만 `X-Submission-Proof` 단일 비공개 헤더가 필요하다. [FORM-12](FORM_API.md#api-form-12)의 변경권 D 문자열 1개로, 누락/공백은 401, 중복·혼합 전송은 400, 위조·만료·타 대상·다른 목적은 404로 은닉한다. 같은 문자열을 cookie·query·body에 중복하지 않는다. P에는 인증 헤더가 없다.
- 내부 요청은 현재 User와 활성 기기·세션·loginVersion을 인증 port에서 확인한다. [Auth 5-2](AUTH_API.md#transport)의 refresh 쿠키를 X-Auth-Context로 선택해 읽는 경로는 AUTH-05뿐이다. 5-3 challenge·관리자 토큰만으로 업무 접근 불가. [5-4](../DB-SCHEMA/WORKSPACE_TEAM.md#access)에 따라 공간 요청은 계정·공간·JOINED 소속·판본·역할·프로젝트·소유 업무·모든 하위 ID를 검사한다. 수신과 연결에는 변경 가능 상태가 필요하다. 저장 후 읽기는 읽기 전용 문서도 해당 업무의 열람권을 적용한다. NAV·Actor·파일 ID·과거 권한은 인가 근거가 아니다. 부모가 프로젝트를 가지면 N/O에도 그 대상 접근을 추가 확인한다. 임시 파일 최초 연결은 본인 사진이면 해당 계정, 공간이면 해당 계정과 당시 소속, 제출이면 같은 유효 제출 문맥으로 한정한다.
- **공개 제출 인계**. [Forms와의 자격 경계](#submission)는 FORM_ANSWER에 필수다. 파일 의도와 제출 의도는 따로 둔다. P·입력 이메일·라우터 state·shareId·captcha·접수 ID만으로 S를 대체하지 않는다.
- 전용 쿠키 발급·변경·삭제 없음. 두 요청 모두 credentials omit, ambient cookie로 권한을 보완하지 않는다. 01 변경은 User 허용 Origin만 받으며 누락·불일치와 단순 cross-site 폼 제출을 거절한다. 02는 동일 출처 GET에 Origin이 없을 수 있다. 헤더 부재를 자격으로 쓰지 않으며 출처가 있으면 허용 목록을 검사한다. preflight는 허용 origin·method·Content-Type·각 분기 요청 헤더와 X-Request-Id를 검사한다. CORS는 인가나 CSRF 검사를 대신하지 않는다. 교차 출처는 Vary: Origin과 X-Request-Id, 필요한 Content-Disposition의 명시적 expose가 필요하다. 허용 공개 배포/임베드 출처는 확인 전 확대하지 않는다. preflight는 브라우저가 보내는 출처·메서드·요청 헤더 **이름**만 판정한다. OPTIONS에 App/S를 요구하지 않고 실제 요청에서 각 헤더 값과 자격을 검증한다.
- 요청 X-Request-Id 선택, 신뢰된 UUID 외 서버 재발급, 성공·오류에 X-Request-Id와 Cache-Control: no-store, X-Content-Type-Options: nosniff 적용. 헤더를 못 읽어도 성공을 재전송하지 않는다. request ID, 파일/업무 ID, 의도 키와 자격은 별개다. TLS, 저장소와 DB 보호·최소 권한, 프록시/분석의 본문·헤더·경로 세부값 제거, referrer 제한을 적용한다.
- 공통 진입은 middleware → 분기별 guard/resolver → 필요한 전용 파서 → 전역 ValidationPipe와 필드 pipe → controller → application이다. 01은 guard가 본문 전 자격 종류·Origin을 확인하고 대상 검증은 파싱 후 수행한다. 변환 전 중복 query·원시 헤더·multipart part·JSON 키와 타입을 검사한다. 경로 UUID는 ParseUUIDPipe, 비어야 하는 입력은 unknown + EmptyRequestPipe 또는 전용 동등 검사다. 두 계약은 단건으로 검색·정렬·페이지·집계가 없다.

<a id="submission"></a>
### 제출 전후의 인계 · 5-22 반영

Forms가 [12](FORM_API.md#api-form-12)에서 서버 원 의도·변경 세대와 자격을 발급·교체한다. 5-5의 초기 검토안인 07 동일 GET·무저장 발급은 사용하지 않는다. 07은 최신 공개본 읽기 전용, 08은 응답 확정, 11은 원 의도 접수 확인 전용이다. 현재 문서 밖 복구와 운영 수명은 [후속 확인](../../OPEN_QUESTIONS.md#submission-open)에 남긴다.

| 시점 | 필요한 값과 실패 시 처리 |
| --- | --- |
| 신규 진입 | Forms가 원 접수 의도·공간·폼·검증한 공유 행 또는 없음·각 목적과 배타 마감을 기밀 자격에 묶는다. 변경 D에만 세대별 submissionId(UUID)·순번·게시 판본이 더 붙고 조회 L은 교체 전후 동일 U에 유지한다. 제출 변경용과 같은 의도의 최소 접수 조회용을 구분해 **제출 전에** 한 쌍으로 전달한다. 12 start의 no-store 전용 응답 헤더 X-Submission-Write·X-Submission-Read이며 허용 출처에서 둘 다 읽혀야 한다. X-Submission-Init·Idempotency-Key 요청 헤더의 preflight와 두 자격 헤더의 명시적 expose, Vary: Origin, 수집 도구의 양방향 헤더 제거가 필요하다. FE는 실행 중 메모리에 두고 각 작업의 해당 자격 하나만 X-Submission-Proof로 보낸다. 둘 중 하나라도 유실되면 공개 본문을 표시해도 수신·제출은 준비 실패로 차단한다. 초기화 응답을 둘 이상 받으면 채택한 한 세대의 쌍만 사용한다. X-Request-Id 조회 실패와 구분한다 |
| 초기 확인·재진입 | useFormResponse의 initial.checked와 같은 경계다. FORM-11에 조회용 자격으로 기존 접수를 확인한다. 미확인 중 변경 금지. 요청 시도 전 유효한 미접수에만 신규 제출을 연다. 같은 방문의 언어 변경·재조회·지우기는 의도를 유지한다. 재진입은 Forms가 같은 방문을 안전하게 재증명해 같은 의도와 남은 권한만 복구할 때 가능하다. 라우터의 visit 키는 위치 힌트다. 원문을 URL·history·영속 JS 저장소에 남기지 않는다 |
| 수신·확인 | Forms의 제한 검증 port는 현재 서버 시각, 목적, 대상·판본·공유, 소모 여부, 해당 upload 질문을 확인해 제출 문맥 ID와 경계·마감을 반환한다. OPEN에서 01 예약·쓰기 시작·결과 제공과 02 stage 양쪽 인가를 검사한다. 08 T1에서 원 파일을 고정하고 READY의 최초 연결은 해당 T2에서만 허용한다. VERIFYING·READY는 원 전송 사본의 assetId로만 재개한다. stage 재열람은 금지하며 만료·사본 유실 시 11 확인 후 교체·재수신한다. 공유에서 유래한 고객·프로젝트의 유효성은 Forms가 해당 원본 port로 확인한다. 없어진 공유 대상을 일반 링크로 바꾸지 않는다. 공개 URL의 share 값은 업무 요청의 shareId로 검증하며 없는 경우를 임의 공유로 바꾸지 않는다 |
| 확정·경합 | FORM-08은 같은 제출 문맥에서 1건만 확정한다. 접수·문맥 소모·답변 snapshot·제출한 파일의 ANSWER 참조를 같은 T로 묶는다. 최종 T2 rollback이면 접수·소모·파일 연결은 모두 미확정이다. 앞선 T1 결합과 검증 허가는 남으며 유효한 READY에서만 같은 입력으로 T2를 재개한다. 성공 시 미선택·이전 선택·늦은 수신을 포함해 그 문맥의 모든 stage 권한이 끝난다. 사용 후에는 조회용 자격으로만 FORM-11에서 확인한다. 동시에 들어온 유효한 동일 제출은 중복 접수하지 않는다. 11의 접수는 원 의도가 끝났다는 뜻일 뿐 마지막 입력의 일치를 증명하지 않는다. 같은 명령 키의 다른 입력은 충돌이다 |
| 응답 유실·취소 | 서버에 보낸 뒤 취소·통신 실패는 FORM-11로 확인한다. 유효한 조회권의 null도 진행 중 명령의 최종 실패를 보장하지 않는다. 다른 입력은 12 advance로 같은 U의 현재 미접수와 구 세대 종료를 함께 확정해야 한다. 재전송이 필요하면 같은 유효 문맥·의도·입력만 허용한다. 확정 ID를 받은 뒤 null·다른 ID·조회 실패는 접수 확인만 재시도한다. 확인 완료 후 추가 응답을 명시해야 새 의도를 쓴다 |
| 게시 변경·만료·삭제 | 변경권은 판본 교체·공유 범위 변경·만료·소모·폐기 시 중단한다. 원 응답 소실 시에도 12가 허용하는 G1 또는 직계 후속 OPEN에만 해당 자격을 재인계한다. 미접수에서 재게시 뒤의 구 판본 D는 원 기한 안에서 12 교체 증명에만 사용할 수 있다. 기접수의 유효한 최종 D는 08의 중복 거절만 가능하다. 저장 전에는 최신 질문을 다시 확인하고 옛 수신을 새 판본에 넘기지 않는다. 조회권은 기존 의도에 한해 별도 유효기간과 현재 조회 허용 범위를 검사한다. FORM-10 후에도 최소 접수만 보존하며 조회권으로 파일 접근 불가다. 목적 불일치·철회·기한 경과·방문 복원 실패이면 기존 접수 탐색과 자동 재제출 모두 금지한다 |

**의도 유지와 재검증**. create-form-store의 미저장 실패는 판본을 영구 점유하지 않는다. 필드 오류나 확정 전 판본 거절 때는 같은 방문에서 수정할 수 있다. 서버의 접수 의도와 한 번 전송하는 입력의 키를 구별한다. 입력 변경은 이전 명령의 미확정·종료가 증명됐을 때만 같은 의도 아래 새 명령으로 보낸다. 늦은 이전 변경이 살아 있을 수 있으면 같은 의도 잠금 아래 이전 변경권 세대를 닫고 현재 미접수까지 확인해야 한다. 새 판본/세대로 변경권을 교체할 때 기존 임시 파일은 재사용하지 않는다. 같은 판본에서도 최초 전송 전 OPEN의 단순 편집만 미소모·미만료·동일 질문의 수신을 유지한다. 전송 뒤 보정은 Forms가 새 내부 submissionId를 주고 원 접수 의도에 대응시킨다. 잠금·중복 기준은 세대가 바뀌어도 같은 **원 접수 의도**다.

목 location.key·입력값은 서버 복원 자격이 아니다. 12의 쌍을 최초부터 확보한다. 08 전송 후 L로 결과를 확인하며 D 소모·분실·교체 뒤에도 L 자체 마감까지만 가능하다. 메모리 유실 시 자동 복구/재전송하지 않는다. Assets는 자격 발급·응답 조회를 맡지 않는다.

<a id="api-asset-01"></a>
## API-ASSET-01 — 업무별 임시 파일 수신

- **연결 요구·관계:** [REQ-CLI-005](../../FUNCTIONAL_SPEC.md#fn-req-cli-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-005) · [REQ-CLI-006](../../FUNCTIONAL_SPEC.md#fn-req-cli-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-006) · [REQ-TSK-009](../../FUNCTIONAL_SPEC.md#fn-req-tsk-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-009) · [REQ-PRO-003](../../FUNCTIONAL_SPEC.md#fn-req-pro-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-003) · [REQ-CON-001](../../FUNCTIONAL_SPEC.md#fn-req-con-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-001) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-FRM-002](../../FUNCTIONAL_SPEC.md#fn-req-frm-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-002) · [REQ-FRM-003](../../FUNCTIONAL_SPEC.md#fn-req-frm-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-003) · [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007) · [REQ-SCH-004](../../FUNCTIONAL_SPEC.md#fn-req-sch-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-004) · [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003) · [REQ-SET-001](../../FUNCTIONAL_SPEC.md#fn-req-set-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-001) · [REQ-SET-002](../../FUNCTIONAL_SPEC.md#fn-req-set-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-002) · [REQ-SET-004](../../FUNCTIONAL_SPEC.md#fn-req-set-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-004) · [REQ-QUA-009](../../FUNCTIONAL_SPEC.md#fn-req-qua-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-qua-009) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003)

**신규 · POST /api/assets/staging**. 위 [용도표](#purposes)의 편집 화면 또는 외부 제출 화면에서 실제 저장을 준비할 때만 호출한다. 로컬 선택·주소 진입만으로 수신 성공이나 업무 저장을 표시하지 않는다. 경로 변수·query·cookie 없음. [공통 전송](#transport)을 적용한다.

<a id="stage-fields"></a>
### AssetStageRequest

| 위치·필드 | wire 타입·필수 | 값·검증과 사용처 |
| --- | --- | --- |
| header Idempotency-Key | UUID v4 문자열 필수 | FE가 파일 한 건의 한 의도마다 발급한다. 동일 재시도에만 유지하고 부모 저장 키·제출 proof와 분리한다 |
| body file | multipart/form-data의 binary part 한 개 필수 | 브라우저는 filename을 고정 전송명으로 두고 part Content-Type에 용도표의 MIME 하나와 실제 바이트를 전송한다. 중복 헤더는 400, 누락·비허용·실제 판독 불일치는 415다. 원래 로컬 경로·part 이름을 메타데이터로 신뢰하지 않는다 |
| body meta | UTF-8 JSON 객체를 담은 text part 한 개 필수 | 중복 키를 거부하는 파서 후 아래 필드형 DTO로 검증한다. JSON 문자열 이중 인코딩·객체 배열 금지 |
| meta.purpose | AssetPurpose 문자열 필수 | [허용표](#purposes)의 정확한 값만 사용한다. 목적이 다르면 같은 파일도 새 의도다 |
| meta.workspaceId | UUID 문자열 조건부 | PROFILE_PHOTO는 금지, 나머지는 필수. S는 게시 공간과 일치해야 한다 |
| meta.targetId, meta.draftId | 각각 UUID 문자열 조건부 | 용도표의 기존 대상 및 신규 편집 문맥만 허용한다. ‘또는’은 대안으로 적은 두 필드 중 정확히 하나다. TEMPLATE_IMAGE는 targetId 필수에 childId/draftId 택일이다. draftId는 FE가 해당 편집을 시작할 때 생성한 UUID v4, 동일 저장에 한해 업무 요청의 `X-Asset-Draft`로도 전달한다 |
| meta.childId, meta.clientChildKey | 각각 UUID 문자열 조건부 | 용도표의 기존 하위 대상과 새 질문을 구별한다. 새 질문 키는 FE가 만든 UUID v4로 FORM-03의 clientQuestionKey와 같아야 한다 |
| meta.projectId | UUID 문자열 조건부 | CONTRACT_SOW 필수, EXPENSE_RECEIPT는 프로젝트 연결 시에만 보낸다. 나머지는 금지한다. 기존 문서의 프로젝트는 서버가 소유 원본에서 결정한다. 수신 때와 최초 연결 때 검증한 프로젝트가 다르면 다시 수신한다. 비용의 이미 연결한 refId를 유지할 때는 최초 수신 문맥을 보존하고 변경 전후 프로젝트를 검사한다. 이후 읽기는 현재 비용 귀속으로 인가한다 |
| meta.publishedVersion, meta.shareId | JSON 양의 정수(≤2147483647), UUID 문자열 | FORM_ANSWER 전용. 판본 필수, 공유 진입이면 공유 ID 필수. 일반 진입이면 생략. FORM-08의 미지정/null 공유를 같은 없음으로 비교한다 |
| meta.displayName | 문자열 조건부 | PROFILE_PHOTO·PROPOSAL_COVER는 금지한다. 나머지는 내부 편집·첨부명·다운로드에 쓰는 원 파일의 basename 필수다. 표시 권한이 없는 소비자에게는 응답 스키마에 따라 생략하거나 null로 제한한다 |

선택 필드의 기본은 없음이다. meta의 조건에 맞지 않는 키·빈 문자열/공백만인 값·null·정수 자리에 넣은 숫자 문자열·0·false·배열·임의 userId/소속/저장 위치/상태/길이 주장과 중복 part는 400이다. 유효한 문자열 표시명 "0"은 그대로 둔다. 파일은 실제로 0바이트면 400이다. 표시명에 경로 구분자·제어문자·잘못된 유니코드를 허용하지 않고 표시에 필요한 사용자 원문을 유지한다. 답변·영수증의 길이는 JS 문자열과 같은 UTF-16 코드 단위다. 다른 슬롯에 200자 제한을 전파하지 않는다. parser 앞단에도 파일 1개·메타 1개, 최대 파일 크기와 별도의 유한 메타/헤더 제한을 두고, 수치·긴 이름·프록시 호환은 Q-026에서 검증한다. 용량은 스트림을 읽으며 실측한다. 전체 본문 길이를 파일 크기로 오판하지 않는다. multipart 전체 형식이 아니면 415, boundary·필수 part·JSON 구조 오류는 400이다. 전송명은 표시명으로 복원하지 않는다.

**예시**. 보호된 고객 편집에서 App bearer, 소속 헤더와 `Idempotency-Key: 95dd0f5c-07a2-4552-93b7-a6aca83deab0`로 전송한다. file은 image/png 18,432바이트인 예시이고 meta part의 해석값은 아래와 같다.

```json
{"purpose":"CLIENT_AVATAR","workspaceId":"6140d613-d3b8-427f-aefb-f9f562d5e17a","targetId":"09f37d2c-7268-4db9-a3b5-58c7d4ab2871","displayName":"studio.png"}
```

S 예시는 별도 파일 의도와 제한 헤더, application/pdf 파일에 아래 meta를 사용한다. 실제 proof는 싣지 않는다.

```json
{"purpose":"FORM_ANSWER","workspaceId":"6140d613-d3b8-427f-aefb-f9f562d5e17a","targetId":"a4dc3462-9dbf-47cc-b293-6c4922fc99d7","childId":"66b72927-c7b8-4563-be5a-233a45be4251","publishedVersion":3,"displayName":"brief.pdf"}
```

### AssetStageResponse

**201 application/json**. 모든 키 필수이며 null 없음. 동일 수신 완료의 유효한 재조회도 201이다. 이전 윤곽의 previewAccessRef는 제거했다. FE가 이미 보유한 로컬 미리보기와 02의 명시적인 임시 접근으로 충분하다.

| 필드 | 타입 | 출처·의미 |
| --- | --- | --- |
| assetId | UUID 문자열 | AssetObject.id. 명시 저장에 넘길 값이며 첨부 참조 ID와 다르다 |
| status | 문자열 `validated` | 검증·저장 증거가 확정된 **당시 수신 결과**다. 현재 연결 가능성·업무 확정은 보증하지 않는다 |
| mediaType, sizeBytes | 허용 MIME 문자열, 양의 JSON 정수 | 서버가 확인한 실제 형식과 바이트 수 |
| expiresAt | UTC ISO 문자열(밀리초) | 최초 연결 가능 기한. 재생해도 연장되지 않는다 |

```json
{"assetId":"4ef652f6-180b-494f-86e5-22c6cd6bbe49","status":"validated","mediaType":"image/png","sizeBytes":18432,"expiresAt":"2026-12-24T03:10:00.000Z"}
```

예시 시각은 고정 TTL이 아니다. 결과에 저장소 키·digest·이름·자격은 없다. [오류와 복귀](#errors)를 적용한다.

1. **수신 전**. Assets가 전송 경계를 확인하고 크기 제한 안에서 파싱한다. 현재 주체와 업무 접근·부모/하위 소속 확인 후 동일 입력 판정을 위한 파일 지문을 계산한다. 제한된 staging 버퍼와 동시 처리 예산을 넘기면 저장 전에 거절한다.
2. **중복과 최초 예약**. 서버 키로 HMAC-SHA-256을 사용한다는 제안이다. UUID는 같은 16바이트 값, 선언한 MIME은 소문자 기본형, 표시명은 검증한 원문으로 비교한다. JSON 키 순서를 무시하고 누락과 조건값을 구분한다. 의도 지문에는 계정+공간+소속(개인은 계정) 또는 게시 대상+검증된 제출 문맥, ASSET-01, 파일 키를 묶는다. 입력 지문은 정규화된 모든 meta(목적·대상·누락 구분·보호한 표시명 포함), 선언 형식·실제 길이·내용 digest에 결합한다. multipart 경계·전송명·토큰·proof·request ID는 제외한다. C06의 일반 변경 범위와 달리 같은 주체의 다른 목적·부모·질문은 입력 차이로 판정한다. 두 지문은 용도를 구분하고 타입·길이를 포함한 결정적 직렬화를 적용한다. 같은 범위 같은 키의 다른 입력은 409다. 같은 성공 결과는 replayUntil 전이고 원 주체에게 현재 결과 조회권이 있어야 복구한다. STAGED는 최초 연결 기한과 자격이 유효할 때, LINKED는 최초 연결 업무의 해당 CURRENT 참조가 여전히 활성이고 조회가 허용될 때만 201이다. 수신 당시와 동일한 메타데이터만 돌려준다. 그 외에는 권한 은닉 또는 409 STATE_CONFLICT이며 재연결권은 주지 않는다. 동일 활성 소속의 판본 변경은 최신 문맥을 다시 받은 뒤 확인한다. 의도 만료·제출 소모·대상 소멸·회수 후에는 재생성하지 않는다.
3. **E/T/H**. 새 예약 또는 실제 재전송 때만 실제 형식과 안전성, 대상의 쓰기 가능 상태를 검사한다. [예약·저장·대사](../DB-SCHEMA/ASSET.md#lifecycle) 순서대로 최초 의도와 예약을 확정하고 처리권을 얻어 T 밖에서 저장한 다음 결과를 조건부 확정한다. T 경합 시 다른 실행자의 확정을 확인한다. 권한이 그 사이 사라지면 반환·연결을 막고 외부에 남은 값은 원장으로 추적한다. 호출 전 실패와 호출 후 결과 불명을 구분한다. 01은 업무 판본·기존 파일을 바꾸지 않는다. 마감이 지난 미실행 예약이나 재생 기간을 넘긴 종결 의도는 현재 권한이 있어도 409 STATE_CONFLICT다. 이미 연결된 수신은 원 업무 결과를 확인한다. 실제 쓰기 결과가 불명인 대사 중에는 503 RESULT_UNKNOWN을 유지한다. 상한을 지나 최초 사용이 확실히 불가능한 경우에는 현재 접근을 먼저 검사해 409 STATE_CONFLICT 또는 은닉 응답으로 종료한다. 외부 잔존물 대사는 계속한다. 알려진 미접수에서만 같은 파일로 새 쓰기 처리권을 얻는다. 실행권이 남은 WRITING은 409 OPERATION_PENDING, 종료 여부를 확인할 수 없는 실행·DB commit은 503 RESULT_UNKNOWN이다. 같은 키 조회 시 먼저 이미 기록된 결과를 판정한다. 검증을 마친 늦은 PUT도 최초 상한을 넘기면 201이 될 수 없다.
4. **업무 저장**. FE는 모든 필수 수신 성공 후에만 원 업무 명령을 보낸다. 수신 중 일부 실패 시 성공한 미연결 ID는 유효 문맥·기한 안에서만 유지한다. 201 유실/파싱 실패는 동일 파일·의도·입력으로만 확인한다. 201 본문만으로 현재 LINKED 여부를 추정하지 않는다. 이미 보낸 부모 의도의 결과부터 확인하고 서버가 신규 연결 시 STAGED 여부를 재판정한다. 409 진행 중이면 완료 대사 전 새 키로 반복하지 않는다. 재진입 때 로컬 파일/의도가 유실되면 01만으로 업무가 생성되지 않았음을 구분한다. 업무 명령을 이미 보냈다면 그 결과를 먼저 확인한다. 미저장 확정 뒤에만 새 선택으로 진행하고 이전 미사용본은 정리한다. 파일을 잃으면 원 바이트의 동일성을 증명할 수 없으므로 파일 키 단독 조회·복원은 없다. 업무 미전송 또는 미확정이 입증된 사용자 재선택은 별개 의도이며 이전 실행의 대사·정리 책임은 남는다.
5. **원 명령 결과**. 부모 revision·자격·전체 슬롯을 같은 T에서 재확인한다. 만료·실패면 다른 값과 기존 첨부를 유지한다. 성공 응답이 사라져도 업무 의도 조회/재생을 먼저 처리해 이미 소모한 assetId로 두 번째 연결을 만들지 않는다. 공개 제출은 FORM-11로 접수 확인, 저장 뒤 조회 실패는 해당 조회만 재시도한다.

<a id="api-asset-02"></a>
## API-ASSET-02 — 인가된 파일 내용·미리보기 접근

- **연결 요구·관계:** [REQ-CLI-005](../../FUNCTIONAL_SPEC.md#fn-req-cli-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-005) · [REQ-CLI-006](../../FUNCTIONAL_SPEC.md#fn-req-cli-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-006) · [REQ-TSK-009](../../FUNCTIONAL_SPEC.md#fn-req-tsk-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-009) · [REQ-TSK-010](../../FUNCTIONAL_SPEC.md#fn-req-tsk-010) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-010) · [REQ-PRO-003](../../FUNCTIONAL_SPEC.md#fn-req-pro-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-003) · [REQ-INV-003](../../FUNCTIONAL_SPEC.md#fn-req-inv-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-003) · [REQ-FRM-003](../../FUNCTIONAL_SPEC.md#fn-req-frm-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-003) · [REQ-FRM-006](../../FUNCTIONAL_SPEC.md#fn-req-frm-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-006) · [REQ-FRM-007](../../FUNCTIONAL_SPEC.md#fn-req-frm-007) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-007) · [REQ-SCH-004](../../FUNCTIONAL_SPEC.md#fn-req-sch-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-004) · [REQ-LED-003](../../FUNCTIONAL_SPEC.md#fn-req-led-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-led-003) · [REQ-SET-001](../../FUNCTIONAL_SPEC.md#fn-req-set-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-001) · [REQ-SET-002](../../FUNCTIONAL_SPEC.md#fn-req-set-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-002) · [REQ-SET-004](../../FUNCTIONAL_SPEC.md#fn-req-set-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-004) · [REQ-QUA-009](../../FUNCTIONAL_SPEC.md#fn-req-qua-009) / [관계](../../DATA_RELATIONSHIPS.md#data-req-qua-009) · [REQ-INV-006](../../FUNCTIONAL_SPEC.md#fn-req-inv-006) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-006) · [REQ-FRM-004](../../FUNCTIONAL_SPEC.md#fn-req-frm-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-frm-004) · [REQ-SCH-005](../../FUNCTIONAL_SPEC.md#fn-req-sch-005) / [관계](../../DATA_RELATIONSHIPS.md#data-req-sch-005) · [REQ-SET-003](../../FUNCTIONAL_SPEC.md#fn-req-set-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-set-003) · [REQ-CLI-002](../../FUNCTIONAL_SPEC.md#fn-req-cli-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-002) · [REQ-CLI-003](../../FUNCTIONAL_SPEC.md#fn-req-cli-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-cli-003) · [REQ-TSK-002](../../FUNCTIONAL_SPEC.md#fn-req-tsk-002) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-002) · [REQ-TSK-008](../../FUNCTIONAL_SPEC.md#fn-req-tsk-008) / [관계](../../DATA_RELATIONSHIPS.md#data-req-tsk-008) · [REQ-PRO-004](../../FUNCTIONAL_SPEC.md#fn-req-pro-004) / [관계](../../DATA_RELATIONSHIPS.md#data-req-pro-004) · [REQ-CON-003](../../FUNCTIONAL_SPEC.md#fn-req-con-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-con-003) · [REQ-NAV-003](../../FUNCTIONAL_SPEC.md#fn-req-nav-003) / [관계](../../DATA_RELATIONSHIPS.md#data-req-nav-003) · [REQ-INV-001](../../FUNCTIONAL_SPEC.md#fn-req-inv-001) / [관계](../../DATA_RELATIONSHIPS.md#data-req-inv-001)

**신규 · GET /api/assets/:assetId**. Assets가 실제 제공 시점까지 읽기 권한을 확인한다. 클라이언트는 [소비표](#consumers)에서 필요한 참조만 가져온다. 목록·조회 결과에 영구 URL, 공급자 signed URL이나 저장소 주소를 담지 않는다.

### AssetReadRequest

| 위치·필드 | wire 타입·필수 | 값·검증과 사용처 |
| --- | --- | --- |
| path assetId | UUID 문자열 필수 | 원본 파일. 권한 증명이 아니다 |
| query use | 문자열 필수 | `member` 공간 내부, `self` 개인 사진, `public` 공개 표시/다운로드, `stage` 임시 미리보기 또는 제출 전 본인 파일 확인 중 하나. 해당 분기의 [자격](#transport)만 허용 |
| query refId | UUID 문자열 조건부 | stage는 금지, 나머지는 필수. AssetLink.id와 assetId 쌍에서 소유 업무·용도·공간·버전을 역조회한다 |
| query workspaceId | UUID 문자열 조건부 | member일 때만 필수. stage의 내부 공간은 저장된 대상과 소속 헤더로 확인한다. self/public에는 보내지 않는다 |
| headers | 분기별 단일 값 | member는 App+소속, self는 App, public은 P, stage는 저장 당시 내부 자격 또는 S 중 하나. `Range` 분할 제공 없음. 요청 시 범위를 무시하고 권한 검사한 전체 200만 지원 |

`Body: 없음`. 쿠키·변경 의도·추가 키·중복·null/빈 값·잘못된 enum·형 변환이 필요한 값은 받지 않는다. 예시 요청에 [공통 전송](#transport)의 자격을 적용한다.

```http
GET /api/assets/4ef652f6-180b-494f-86e5-22c6cd6bbe49?use=member&workspaceId=6140d613-d3b8-427f-aefb-f9f562d5e17a&refId=71d330c9-0992-48b8-a61d-75de20e7ec17
Authorization: Bearer <App access>
X-Workspace-Membership: df0b0ab1-2434-47d8-ad46-9580bf921a99
X-Membership-Revision: 4
```

### AssetReadResponse와 제공 조건

| 위치 | 필수 타입·예시 | 의미 |
| --- | --- | --- |
| status / body | 200 / binary 18,432바이트 | 파일 하나의 검증된 전체 바이트. JSON 파싱 금지, 빈 body·부분 성공 없음 |
| Content-Type / Content-Length | MIME 문자열 `image/png`, 십진 문자열 `18432` | 저장한 형식과 실제 크기를 대조한 값 |
| Content-Disposition | 문자열 `inline` 또는 `attachment; filename="download.pdf"` | 표시 허용 이미지에만 inline. 폼 내려받기와 제출 전/내부 답변은 이미지도 attachment, 안전한 고정 ASCII 대체명과 확인된 확장자만 사용한다. 허용된 표시명은 업무 DTO로 전달한다 |

기타 헤더는 공통 전송과 같다. 304·외부 리다이렉트·영구 공개 경로 없음. HEAD가 프레임워크에서 GET으로 자동 연결되더라도 같은 인가 전에는 상태·길이·이름도 노출하지 않는다.

1. **R, 업무 변경 transaction 없음**. 서로 다른 시점의 두 짧은 읽기 구간에서 각각 일관된 최신 자격·참조·부모를 읽는다. 첫 조회는 일관된 읽기, 마지막 판정은 [공유 잠금과 최신 재조회](../DB-SCHEMA/ASSET.md#atomic)다. `stage`는 만료 전 STAGED에 대한 현재 수신 권한과 동일 목적·주체가 필요하다. 로컬 미리보기가 기본이다. 내부 stage는 개인 사진이면 App만, 공간이면 App과 소속 두 헤더를 받는다. 현재 변경 권한으로 해당 대상을 다시 검증한다. I 전용 용도의 편집 미리보기만 허용하고 S는 같은 미소모 제출 문맥·게시판본·질문에서만 본인 FORM_ANSWER의 D 파일을 attachment로 확인한다(FormLocalFile). SOW·청구 일반 첨부·폼 편집의 download는 이미지라도 이름만 표시한다. 저장 후에는 stage로 열 수 없다. `self/member`는 LINKED와 해당 ACTIVE, 업무가 현재 제공하는 슬롯, 본인 또는 공간·역할·대상별 권한이 모두 필요하다. 개인·공간·프로젝트를 교차 대입하거나 표시명만 필요한 SOW/청구 일반 첨부/FORM.DOWNLOAD의 임의 다운로드를 허용하지 않는다. 저장한 FORM.LOGO는 현재 표시할 때만 N, 숨김 상태의 재표시는 O의 편집 미리보기로 한정한다. PUBLICATION의 숨김 로고는 이 예외를 적용하지 않는다.
2. **P**. 현재 활성 회사 프로필 로고, 공개 가능 예약 유형의 로고, 현재 게시 폼의 실제 표시 배경/로고와 download 요소만 공개 port가 허용한다. draft와 표시 해제된 로고·이전 판본·비공개 제출 답변은 거절한다. 폼은 FORM-07에서 shareId 없이도 허용되는 최신 게시 부분에 한한다. 공개 바이트 요청에는 shareId를 받지 않는다. 공유 ID만으로 새 권한을 만들지 않으며 공유 전용 제한이 필요한 자료는 별도 자격이 결정되기 전 차단한다. 같은 바이트가 현재 다른 공개 참조로 허용되더라도 비공개 refId의 결과는 노출하지 않는다. displayLogo=false인 게시 로고는 허용하지 않는다. embed의 hideHeader는 해당 렌더링에서 헤더 요청을 생략하는 표시 옵션이다. 독립 공개 페이지의 허용 범위를 바꾸지 않는다. 공개 접근과 내부 편집용 원본 조회를 분리한다. 회사 프로필은 [SETTINGS-05](SETTINGS_API.md#api-settings-05)의 실제 공개 허용 조건도 Company port에서 검사한다. 초기 공개 플래그만으로는 부족하다. 메타데이터 안전성을 확인하지 못한 원본은 공개하지 않고, 비활성·교체 뒤 옛 ref는 최종 전송 인가에서도 거절한다. slug만 바뀐 동일 공개 참조의 수명은 05를 따른다.
3. **제공**. 허용 후 T 밖에서 정확한 저장 버전을 유한 버퍼로 전부 읽고 길이·형식·digest를 비교한다. 외부 읽기 동안 DB 잠금을 보유하지 않는다. 응답을 쓰기 직전에 **새 읽기 구간**에서 현재 시각·세션·소속·프로젝트·부모·슬롯·공개 상태·동일 바이트 여부를 다시 확인한다. 중간 회수·만료·교체·정리·비공개 전환이면 버퍼를 버린다. 만료된 인가 판정·이미 발급한 링크로 새 제공을 허용하지 않는다. 제공 전에 저장소가 실패하거나 정리와 경합해 바이트가 없으면 재인가 후 무권한은 404, 여전히 유효한 원본의 유실은 외부/내부 장애로 분리한다.
4. **한계**. 최종 인가 뒤 이미 전송 중이거나 저장된 바이트 회수는 보장하지 않는다. 진행 중 전송 중단 범위·통지 지연은 Q-003·026이다. 전송 오류·길이 불일치면 부분 결과를 폐기하고 같은 접근을 새로 검사한다. 헤더 송신 후 JSON 오류로 덧쓰지 않는다. 읽기는 업무·이력·기한을 변경하지 않아 멱등 키·outbox가 필요 없다. 최종 허용 뒤 응답을 미뤄 두었다가 재사용하지 않는다. 지연 후 재개·새 요청·HEAD·조건부 요청에도 같은 두 판정을 거치고, HEAD는 허용된 헤더만 보낸다. 프록시·프레임워크 자동 ETag/304·공유 캐시·자동 본문 변환을 막고 저장 버전의 실제 길이로 판정한다.

<a id="consumers"></a>
## 업무 API와의 연결

이 표는 후속 업무에서 **다시 확인할 파일 입출력과 공동 확정 경계**다. 후속 DTO 전체를 확정하지 않는다.

| 저장·읽기용 값 | 타입과 전달 규칙 | 의미 |
| --- | --- | --- |
| AssetRef.assetId, refId | 필수 UUID 문자열 각각 | 원본 파일과 이 소비자가 인가받은 첨부 참조. 복사본은 같은 바이트여도 refId가 다르다 |
| AssetRef.displayName | 필수 string 또는 null | 표시 권한·필요가 없으면 null. P에는 download 질문의 안전한 파일 표시명만 허용 |
| AssetRef.mediaType, sizeBytes | 필수 허용 MIME 문자열, 양의 정수 | 검증 결과. 이름만 표시하는 화면은 bytes를 요청하지 않는다. 저장소의 원본 위치는 미포함 |
| PublicAssetRef | assetId·refId UUID 문자열 필수, displayName string 또는 null 필수 | P의 허용된 필드만 투영한다. 미표시 파일, 작성자·내부 소유 ID·답변 정보 없음 |
| 소유 요청의 단일 assetId, 배열 assetIds | [비용의 명시적 action](LEDGER_API.md#expense-files)은 별도 규격이다. 그 밖에 해당 필드가 nullable이면 null은 제거, PATCH 누락은 유지, 전체 교체 배열 []는 비움 | 서버는 새 STAGED 또는 같은 부모·슬롯의 기존 ACTIVE만 허용한다. 배열은 유효한 UUID를 순서대로 한 번씩만 받는다. 삭제·숨김·보존을 구분한다. [CLIENT-08](CLIENT_API.md#api-client-08)의 미변경 슬롯은 호출하지 않으며 신규 명령은 새 STAGED 연결 또는 명시 제거만 허용한다 |
| 신규 편집 키 | 조건부 header X-Asset-Draft 또는 질문별 body clientQuestionKey | TASK-15 항목 생성·DOCUMENT-11·SCHEDULING-05·LEDGER-05에서 draftId로 수신했다면 같은 UUID를 헤더에 한 번 보낸다. FORM-03의 신규 질문은 body의 해당 키를 사용한다. 소속·목적·부모·하위 행과 함께 검사한다. 업무 결과에서 발급한 영속 슬롯과 첨부 참조로 교체한다 |

**응답 결합**. 단일 이미지·첨부는 업무 필드에 해당 Ref 또는 null을 넣고, 여러 첨부는 업무가 저장한 순서로 돌려준다. FORM-07은 실제 공개할 설정·질문의 해당 위치에, FORM-09는 내려받을 수 있는 저장 답변에만 `refId: UUID 문자열 또는 null`을 두고 목록의 같은 refId 하나와만 연결한다. 미표시 원본 ID·내부 슬롯 ID·배열 순서로 추정하지 않는다. 필수 참조를 찾지 못한 경우 조회 오류로 처리한다. 표시 이름만 필요한 계약·청구 첨부는 이름을 렌더링하고 02를 호출하지 않는다. 내부 FORM.DOWNLOAD는 O의 유지용 AssetRef 또는 읽기 전용 표시명 객체만 허용하고 두 경우 모두 바이트를 열지 않는다. 계약 SOW는 예외로 상세 응답에 displayName만 있고 바이트용 AssetRef를 보내지 않는다. 계약 로고는 별도 BRAND의 AssetRef를 쓰며 displayName은 null이다.

- **소비자 투영**. 01의 assetId만으로 저장본을 만들지 않는다. 각 업무의 단일 필드는 0..1, 템플릿·복사 작업의 IMAGE와 청구 ATTACHMENT는 슬롯별 항목 ID를 따로 부여한다. [소유 업무와 자산 조회 port](../DB-SCHEMA/ASSET.md#boundary)가 돌려준 쌍을 사용한다. 목록 아바타·공개 로고·본문 삽입 전용 이미지에 원 파일명은 불필요하다. 편집·파일명·접근성·다운로드에는 허용한 displayName을 사용한다. 필수 표시명 유실은 오류다. 이름은 텍스트로 처리하고 내려받을 때 경로·제어 문자·위험한 확장자를 배제한다.

- **EVENT_LOGO**. 파일명 DTO를 숨겨도 이미지 바이트의 위치·인물·기기·작성자·내장 미리보기 정보가 남을 수 있다. 공개와 편집이 같은 Object를 쓰므로 수신 시 실제 허용 형식과 전체 decode·이미지 자원 및 공개 가능한 메타데이터 여부까지 검사한다. 민감 정보가 남거나 형식이 안전하지 않다고 판명되면 01은 415 FILE_TYPE_UNSUPPORTED, 일시적으로 검사할 수 없으면 503 WRITE_FAILED다. 기존 참조나 다른 형식으로 대체하지 않는다. 승인 없이 원본 바이트를 바꾸거나 파일명을 공개 헤더에 싣지 않는다. 기존 파일도 공개 전 검사를 입증해야 한다. 형식·해상도·자원 상한과 민감정보 검사 기준은 Q-005·026 검증 전 제공을 차단한다.
- **복사와 보존**. 02는 참조의 실제 소유 업무에서 현재 요청자를 검사한다. J의 TASK.IMAGE와 문서 BRAND에는 원래 템플릿·회사 설정의 편집권이 필요 없다. 대신 그 작업·문서에 접근하지 못하면 원본 접근권으로도 열 수 없다. 업로더·연결 당시 판본이 현재와 달라도 유효한 복사본·유지 슬롯은 남는다. DELIVERY는 발송 이력의 보존 경계다. 현재 선택 UI에 새 다운로드를 추가하지 않는다.
- **업무 명령**. 기존 ID 유지·명시 제거·수신 ID 추가와 순서, 대상과 조건부 X-Asset-Draft·clientQuestionKey를 부모 의도 입력에 결합한다. 같은 키의 다른 입력은 거절한다. 편집 키는 같은 생성 의도에 고정하고 신규 질문 키는 같은 폼 요청 안에서 유일하며 기존 ID와 동시 사용 금지다. 부모가 키→영속 ID와 결과를 같은 T에 묶는다. 부모가 이미 확정됐으면 완료 결과 조회권과 입력 일치를 먼저 검사한다. 01 재생 불가·참조 교체·기한 경과로 부모 의도를 다시 실행하지 않는다.

| 담당·소비 계약 | 확인할 동작과 저장/읽기 경계 |
| --- | --- |
| 5-6·7 [설정](SETTINGS_API.md) 01·03~09 | [회사 03](SETTINGS_API.md#api-settings-03)(대시보드 포함)의 settingsRevision과 브랜드 04의 brandingRevision 분리. logoChanged=true만 settingsRevision도 대조·함께 증가하고 false는 로고 변경값을 받지 않는다. 회사 조회 01, 포털 06의 현재 브랜드, 활성 공개 프로필 05가 현재 로고를 투영한다. 포털 07은 헤더만 명시 저장하고 공개 프로필 권한을 얻지 않는다. [개인 08/09](SETTINGS_API.md#personal-fe)는 A의 현재 photoRefId로 읽고 본인 프로필 판본으로 확정한다. 같은 사진을 유지한 텍스트 수정으로 개인 판본이 올라가도 기존 연결 판본은 그대로다. 02는 현재 포인터와 권한을 확인하며 조회 실패는 제거 지시가 아니다 |
| 5-8 [고객](CLIENT_API.md) 01·02·08 | 목록·상세의 같은 avatar, imageRevision을 교체·제거 때 검사하고 두 화면을 갱신한다. [08](CLIENT_API.md#api-client-08) 응답은 판본 확인용이며 현재 AssetRef는 목록·상세에서 재조회한다. 목록은 표시 파일명을 제외하고 상세의 편집 초기값에만 안전한 이름을 제공한다. 다른 업무의 고객 선택지는 불필요한 이미지를 받지 않는다 |
| 5-10·11 [할 일](TASK_API.md) 02·11·12·15·16 | 12의 상세와 15의 항목 저장(15 제출 assetIds와 12 상세의 현재 assetRefs와 잠근 원본의 위치·owner·slot을 대조해 유지/신규 판정, 신규 항목 파일은 동일 X-Asset-Draft, 기존 항목 추가는 childId 결합), 16의 원본 판본·목적 프로젝트 검사 후 새 작업·하위·첨부 ID를 전부 함께 생성한다. 02에서 복사본의 권한으로 조회한다. 11의 보관/삭제나 템플릿 변경은 반대편과 과거 시간 기록을 지우지 않는다. 보관은 비활성 부모로 즉시 차단, 삭제·원본 제거는 해당 링크만 보존 전환한다. [원본·복사](../DB-SCHEMA/TASK.md#db-5-11) 참조 |
| 5-14·16 [문서](DOCUMENT_API.md) 01·02·04·05·10·11 | 생성 시 회사 기본값과 실제 로고 참조를 같은 시점에 복사한다. [제안은 선저장 전 기준](../DB-SCHEMA/COMPANY.md#snapshot)이 달라지면 본 생성을 중단한다. brandingRevision만 같아도 회사 세부를 통해 로고가 바뀔 수 있다. 이후 제안 표지 저장/전달 미리보기와 계약 SOW·브랜드는 해당 문서 기준이다. 제안의 고객·프로젝트 선저장은 실패해도 유지한다. [계약](DOCUMENT_API.md#api-document-11)은 기존 C/P만 선택하며 문서 생성 전에 SOW를 독립 수신하고 11에서 그 소모와 BRAND 복사를 함께 확정한다. 12·13은 원 참조를 유지한다. [5-14](DOCUMENT_API.md#api-document-04)의 BRAND와 COVER는 별도 단일 슬롯, 전달본마다 실제 표시한 파일에 새 DELIVERY 참조를 만든다. 대기 중인 발신과 참조 정리의 경합도 검사한다. 05의 의뢰별 고정은 [허용 복사 경로](../DB-SCHEMA/ASSET.md)에 따른 내부 처리로, 전달 ID로 웹 바이트를 읽지 않는다. |
| 5-17·19 [청구](INVOICE_API.md) 02~04·10·11 | 생성 브랜드, 현재 문서 내용과 공간 표시 설정을 나눈다. [5-18](INVOICE_API.md#presentation-effects)의 lockAttachments는 안내만 바꾸며 미납/완납·토글로 AssetLink의 상태나 바이트 인가를 바꾸지 않는다. 편집의 attachmentIds는 수신/유지 assetId, 발송의 attachmentIds는 저장된 첨부 refId의 부분집합이다. 청구 원문의 첨부 refId와 새 DELIVERY 참조의 대응을 같은 T에 남겨 전체 content와 실제 선택 부분집합·순서를 구별한다. 목의 copyContent는 회사 브랜드를 별도 복사하지 않는다. [5-17](../DB-SCHEMA/INVOICE.md#invoice-assets)의 생성 시점 BRAND와 사용한 파일을 [5-19](../DB-SCHEMA/INVOICE.md#invoice-fulfilment)에서 전체 첨부와 함께 독립 보존하고 현 회사 값을 다시 찾지 않는다. 예약 취소로 이력 파일을 정리하지 않는다. INV-007은 선택·전달 기록이며 추가 사용자 바이트 요청이 아니다. 발신 처리자는 [전달 소유권](../DB-SCHEMA/ASSET.md#asset-delivery-owner)과 내부 자격으로 선택한 새 참조만 읽는다. ASSET-02의 사용자 호출이나 공개 접근으로 대체하지 않는다. 04의 removedAttachmentIds는 해제할 기존 assetId다. 숨김/전용 교체 후 실제 표시되는 청구 BRAND·HEADER·LOGO만 현재 N+J와 해당 청구 참조로 읽는다. 회사 원본의 권한으로 대체하지 않는다. |
| [5-21](FORM_API.md#internal) 01·03~05와 5-22의 07 | 질문과 표현은 별도 판본이다. 01의 편집 질문·설정과 07 최신 게시본은 각각 자기 참조를 사용한다. 내부 download는 파일명만 표시하고 공개 제공만 02로 읽는다. 게시가 두 저장 판본을 고정하고 같은 T에서 PUBLICATION 참조를 만든다. 같은 두 원본 판본의 재게시에는 게시 ID·refId를 그대로 쓰며 P/S를 교체하지 않는다. 공유 기록이 초안·과거 공개 URL을 열어 주지 않는다. 재게시 후 기존 응답이 가리키는 판본·파일은 [게시본 보존 조건](../DB-SCHEMA/ASSET.md#atomic)으로 유지한다 |
| 5-22 [폼](FORM_API.md) 07~12 | 07의 공개 본문은 최신 게시본과 PublicAssetRef로 제한한다. [제출 자격 인계](#submission)는 별도다. 08은 제출 의도/문맥·판본·공유·각 질문·필수·captcha를 다시 검증하고 **응답 당시 게시 snapshot 보존, 비공개 ANSWER 연결, 제출 소모, 최소 접수 결과**를 함께 확정한다. 09는 허용된 상세에서만 답변 파일을 읽는다. 10 삭제 뒤에도 11의 최소 접수 확인과 바이트 접근을 분리한다. 새 응답에 이전 수신을 넘기지 않는다 |
| 5-24 [예약](SCHEDULING_API.md) 04~07 | [05·06](SCHEDULING_API.md#api-scheduling-05)의 현재 O·유형·달력·판 확인 후 같은 T에서 연결한다. 04 detail의 O만 member, 07은 현재 공개할 수 있는 유형의 현행 로고만 public. N 카드·proposal에는 참조가 없다. 06의 removedLogoRefId는 기존 ACTIVE의 명시 교체·제거 확인용이며 01의 업로드 키와 독립이다 |
| 5-25·26 [장부·비용](LEDGER_API.md) 01·05·06·08 | 05의 새 수신은 초안, 06의 새 수신은 비용 대상에 결합하고 최종 프로젝트까지 대조한다. 기존 refId 유지·제거와 새 assetId 추가·교체를 구분한다. 일괄 작업은 파일 목록을 교체하지 않는다. 프로젝트 연결 변경 시 현재 허용 범위를 재판정하고 Q-018의 개인 전환 차이를 유지한다 |

<a id="errors"></a>
## 오류·전환·수용 사례

[C05](COMMON.md#errors)의 JSON 오류를 적용한다. 예를 들어 `{"statusCode":415,"error":"FILE_TYPE_UNSUPPORTED","field":"file","message":"지원하는 파일 형식을 확인해 주세요.","retryable":false}`다. statusCode 정수와 error 문자열은 필수, 선택적인 message·field 문자열과 retryable boolean은 안전한 경우에만 보낸다. UI는 error를 언어별 안내에 매핑한다. 02는 status와 응답 형식을 먼저 보고 정상 binary와 오류 JSON을 구분한다.

| 대상과 HTTP / error | 안전한 안내·FE 처리 | 로그 |
| --- | --- | --- |
| 공통 400 VALIDATION_FAILED / INVALID_RELATION, 01 413 FILE_TOO_LARGE / 415 FILE_TYPE_UNSUPPORTED | 파싱/빈 파일/이름은 400, 크기 초과는 413, 형식 불일치·손상은 415로 구분한다. 소유 관계 존재를 드러내는 오류는 404. 기존 파일·편집값 유지 | debug/warn |
| 내부 401 AUTH_REQUIRED / SESSION_EXPIRED, S 자격 누락 401 AUTH_REQUIRED | 내부는 공통 인증 복구 후 원 문맥과 재전송 가능 여부를 재확인하고, 실패 시 안전한 로그인 복귀. S는 제한 자격 재확인, 로그인으로 우회하지 않는다 | warn |
| 공통 403 FORBIDDEN / 404 NOT_FOUND | Origin·역할 등 명시 거절과 타인/없는 파일·만료 공개 관계·무효 proof의 동일한 은닉 응답을 구분한다. 형식상 유효한 미인가 refId·다른 소유 조합·비공개 P는 404로 통일하고 파일 상태·이름을 노출하지 않는다. 접근 중단·로컬 값 제거·허용 화면 복귀 | warn / info |
| 공통 409 REVISION_CONFLICT / STATE_CONFLICT | 같은 활성 소속의 판본 불일치, 유효 문맥에서 수신 만료·슬롯/상태 충돌. 소유 업무를 다시 읽고 재선택·재확정한다 | warn |
| 01 409 IDEMPOTENCY_MISMATCH / OPERATION_PENDING, 503 RESULT_UNKNOWN | 다른 입력은 확정 전 중단, 진행/불명은 원 의도 확인만 허용한다. 불명인 같은 요청의 새 키 재실행 금지 | warn / info / error |
| 공통 429 RATE_LIMITED, 502·503 EXTERNAL_UNAVAILABLE, 503 READ_FAILED, 01 503 WRITE_FAILED, 공통 500 INTERNAL_ERROR | 요청 한도는 429, 저장소 버전·길이·digest 불일치 또는 검증된 객체 유실은 502, 일시적인 외부 접근 장애는 503이다. 내부 조회 실패와 확실한 미저장은 각각 READ_FAILED와 WRITE_FAILED다. 쓰기 불명은 위 대사 경로로 보내고 읽기 실패를 첨부 없음으로 처리하지 않는다 | warn 또는 error |

- **관측**. 01은 `onehand.asset.stage.succeeded/failed/replayed`, 02는 `onehand.asset.read.succeeded/failed`, 후속 처리는 `onehand.asset.reconcile.completed/blocked`, `onehand.asset.purge.completed/failed`로 구분한다. 성공/재생 info, 정상 취소 debug, 장기 미결과 처리 실패 error다. application의 logger port로 검증된 request ID·허용 용도·오류 분류·처리 단계·T 결과·공급자 구분·재시도 가능 여부만 남긴다. 인가 거절과 저장소 장애를 구분한다. 불일치한 바이트는 전송하지 않고 원장과 원본을 대조한다. 파일 ID가 필요한 대사는 접근 제한된 원장에서 한다. 로그·오류·분석·영속 캐시에 이름·바이트·주소·digest·입력 지문·키·토큰·proof·개인정보·공급자 원문·stack을 남기지 않는다.
- **전환**. 기존 BE에는 이 업무용 라우트나 실사용 wire 소비자가 없다. 4단계의 target 객체·본문 proof 후보는 목적별 meta와 제한 헤더로, size는 sizeBytes로, purpose/ownerRef 조회는 use/refId로 구체화했다. C12에 따라 서버 전용 검증·인가와 업무별 port를 먼저 갖추고 확정 DTO의 클라이언트 변환과 기존 화면 회귀를 확인한 범위만 전환한다. 기존 RequestIdMiddleware의 길이 검사·반사, HttpExceptionFilter의 메시지·기본 상태 매핑, main의 User/Admin 공통 CORS는 변경이 필요하다. 변환 전 헤더 검증, parser·proxy 제한 오류의 안전한 매핑, no-store·노출 헤더와 binary 전송 예외를 먼저 검증한다.
- **FE 인계**. 현재 [로컬 URL](../../../../FE/user-web/src/lib/use-object-url.ts) 소비자에 맞춰 page가 경로/문맥, feature hook이 선택·검사·저장·재조회, component가 제어된 표시·입력, adapter가 AssetRef/로컬 File·Blob 변환과 오류, User 공통 client가 전송·인증을 맡는다. 저장본을 가짜 File로 만들어 재업로드하지 않는다. 인가된 fetch로 받은 Blob만 한시적 object URL로 표시/다운로드하고 교체·이탈·실패·권한 회수 시 revoke한다. 직접 img src에 bearer나 proof를 붙이지 않는다. 공급자·앱 문맥·계정·세션 세대·공간·소속·프로젝트·용도·버전·참조별로 요청을 구분한다. 공개와 내부, mock/live, Admin은 캐시와 client를 공유하지 않는다. mock에 실요청·이중 저장·자동 fallback이 없어야 한다.
- **기존 값 편집**. 화면 모델은 기존 참조 유지·새 로컬 선택·명시 제거·원래 비어 있음을 구분한다. 새 파일만 브라우저 검사와 01을 거친다. 유지 항목은 refId와 서버 메타데이터로 비교·정렬한다. profile-validation의 File, invoice-content·form-response·expense-values의 로컬 ID 접두사와 Blob 검사, eventDraftFingerprint의 lastModified를 서버 참조에 강제하지 않는다. 같은 이름·크기나 File 객체 동일성으로 대체하지 않는다. 실패·일시 미표시를 null 제거로 전송하지 않는다. 새 선택·저장 진행 중 이전 요청의 오류와 finally가 현재 잠금·입력·첨부를 바꾸지 않는다.
- **표시와 해제**. 공개 폼 헤더 숨김·로고 비표시, 청구 hideLogo·대체 브랜드, 제안 표지 숨김은 렌더할 바이트만 요청한다. 선택 검증 중에도 직전 유효 파일과 오류를 분리하고 잘못된 교체를 조용히 저장하지 않는다. 새 값 전환 시 이전 표시를 즉시 분리하고 URL 생성자가 마지막 소비 후 해제한다. 지연 성공으로 폐기된 문맥에 URL을 만들지 않는다. 다운로드 인계 직전에 현재 문맥을 확인한다. 뒤로 가기·페이지 복원 때 이전 Blob·URL을 그대로 보이지 않고 권한과 부모를 재조회한다.
- **화면 수명**. 최초 로딩·없는 파일·실패·기존 값이 있는 재조회·저장 성공 뒤 갱신 실패를 구분한다. 새 선택·취소·제출·언어 전환·직접 진입·뒤로 가기와 문맥 변경 때 동작 세대와 입력을 확인한다. 중복 제출 차단, AbortSignal 전달, 늦은 성공·실패·finally 폐기, 다른 계정/회수 시 캐시·초안·파일 핸들·증명 폐기, 버튼 및 입력 label·오류 연결·키보드/터치·재선택 포커스·IME·확대·동작 줄이기·ko/ja/en 전환 중 사용자 입력과 진행 보존을 확인한다. 단순 닫기/Abort는 서버 처리 취소가 아니다.
- **후속 검증**. 계약 확정·구현 승인 뒤 C10과 [작업 규칙 8절](../../DESIGN_WORK_RULES.md#implementation)에 따라 BE controller/port/adapter와 FE hook/component의 한글 주석·로그를 확인한다. 01은 크기 0/상한/상한+1, MIME 위장·중복 part, 동시 같은 키·다른 입력, PUT 전후 장애·늦은 결과, 타인 수신 연결, 부모 저장 rollback과 정리 경합을 시험한다. 02는 복사 후 원본 삭제, 현재/옛 소속, 읽기 중 접근 회수·재게시, 답변 공개 시도, 응답 손상, CORS/헤더·object URL 해제를 확인한다. 실제 HTTP·저장소·브라우저 검증은 미실행이다.
- **교차 사례**. 두 탭에서 같은 제출의 다른 파일을 보내도 최초 접수 하나만 남고 다른 수신은 미연결이어야 한다. FORM-11에서 접수만 복구한 브라우저가 02로 답변을 열지 못해야 한다. 같은 원본 판본 재게시와 새 판본 게시, 회수된 옛 소속과 재가입 소속, 복사 작업과 원본, 표시만 있는 영수증과 실파일을 각각 비교한다. 01 성공 뒤 부모 실패·권한 회수, 이전 쓰기 권한 종료 전 정리, 02 응답 중단과 자동 HEAD·조건부 GET은 실제 실행 전까지 검증 잔여다.

### 2차 보완 · 권한이 달라진 재시도

- 01 예약·쓰기 재개는 [수신 실행 문맥](../DB-SCHEMA/ASSET.md)도 일치해야 한다. 정상 refresh는 유지, 새 로그인·소속 판 변경은 기존 예약 실행 금지(자격이 유효하나 재개 불가면 409 STATE_CONFLICT). 현재 권한으로 확인 가능한 최초 성공과 저장소 대사는 별개다. 수신 전 입력 변경은 새 의도, 송신 후 불명은 같은 입력만 확인한다. 새 파일로 교체해도 늦은 수신은 원 슬롯에 자동 채택하지 않는다. 저장 성공 후 본문 조회 실패는 02만, 부모 저장 실패는 아직 유효한 파일로 부모 명령만 복구한다.
- 02는 첫 검사 후 버전 고정 바이트를 얻고 전송 직전 별도 RC의 같은 문장으로 현재 자격 및 assetId·버전·상태를 확인한다. 연결 파일은 부모 공개/선택 범위·슬롯·refId, 미연결 stage는 원 수신 범위·주체·기한과 해당 작성/제출 권한을 대조한다. stage에 존재하지 않는 링크를 요구하지 않는다. 새 값 혼합·보존 참조·다른 공개 주소로 대체하지 않는다. 불일치면 버퍼 폐기 후 기존 은닉/실패 분기다. 검사 후 이미 반환한 바이트 회수는 보장하지 않는다. 리다이렉트·공유 캐시·조건부 304나 부분 응답으로 인가를 생략하지 않는다.

같은 URL이어도 제한 제출·공개·내부·다른 주체의 02를 합치지 않는다. refId가 같아도 권한 문맥이 바뀌면 기존 Blob을 비우고 새 02로 확인한다.
