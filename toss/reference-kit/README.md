# OneHandCRM — design·ux-writing 학습 자료

작성일: 2026-12-11. 범위: 토스 하네스의 두 스킬 학습과 참고 문서 정리. FE 적용·디자인 방향 승인·제품 검증은 이번 작업에 포함하지 않는다.

## 사용자가 원하는 방향

`toss`의 예시처럼 넓고 정돈된 여백, 선명한 정보 위계, 절제된 색과 장식으로 화면을 다시 구성한다. **로그인 후 사용하는 CRM의 탐색·홈·목록·상세·입력·모달·연결 업무도 같은 방향의 대상이다.** 공개 소개 화면만 깔끔하게 만드는 요청이 아니다.

Bonsai에서 가져온 업무 기능·필수 정보·상태·목 인증·저장소·데이터 연결은 보존한다. 기존 화면의 메뉴 위치·탭 배치·박스 구성은 새 디자인의 고정 조건으로 삼지 않는다. 기능을 보존하는 것과 기존 생김새를 보존하는 것을 구분한다.

한국어 기본, 일본어·영어 지원이라는 기존 결정을 유지한다. 언어 변경은 사용자 입력·초안·세션·업무 데이터·타이머를 초기화하거나 업무 처리를 중복 실행해서는 안 된다.

## 이 자료의 역할

| 근거 | 쓰는 목적 | 확정하지 않는 것 |
| --- | --- | --- |
| 최신 사용자 요청 | 전체 웹과 로그인 후 CRM의 디자인 전환 방향 | 개별 화면의 최종 배치·수치 |
| 사용자가 제공한 사진 | 여백·정렬·제목·메뉴·목록의 시각적 방향 | 실제 CSS·폰트 파일·동적 상호작용 |
| 하네스 design·ux-writing | 제작·문구·검토 원칙의 참고 | 토스 웹사이트의 완전한 디자인 시스템 |
| Bonsai 분석·현재 FE·최신 TODO | 기존 기능과 상태·연결을 보존하는 근거 | 미확인 정책·실제 API·DB 계약 |
| 이 폴더의 웹 적용 메모 | PC CRM에 맞게 바꿀 항목과 검토 관점 | FE 구현 명세·사용자 검수 완료 |

이 폴더는 **학습용 참고 자료**다. 스킬 설치 경로나 실행 지침이 아니며 원본의 스크립트·MCP·전역 CSS를 자동으로 적용하지 않는다. 원본 규칙과 OneHand 적용 판단을 구분해서 읽는다. 최종 기준으로 승격할 때 기존 AGENT·Goal 문서와 연결하고, 서로 다른 정본을 추가하지 않는다.

## 읽는 순서

1. [출처·버전·학습 범위](SOURCES.md)
2. [design 학습 결과](design/README.md)
3. [색상·타이포·간격 참고값](design/TOKENS_REFERENCE.md)
4. [로그인 후 CRM을 포함한 웹 적용 메모](design/WEB_ADAPTATION.md)
5. [ux-writing 학습 결과](ux-writing/README.md)
6. [CRM 문구 예시와 적용 조건](ux-writing/CRM_EXAMPLES.md)

## 예시 사진

| 파일 | 확인한 시각적 특징 | 해석의 한계 |
| --- | --- | --- |
| [기업 소개 예시](../image.png) | 큰 제목, 일정한 본문 정렬, 넓은 섹션 간격, 사진과 내용을 묶는 구성 | 소개 페이지의 긴 스크롤·큰 이미지를 CRM에 그대로 옮기지 않음 |
| [채용 페이지 예시](../toss.im_career_community_toss.png) | 흰 바탕, 제목과 보조 정보의 대비, 단순한 목록과 필터 | 채용 목록은 고객·청구서 목록의 기능 명세가 아님 |
| [메뉴를 연 예시](../toss.im_career_community_toss%20%281%29.png) | 연한 회색 메뉴 영역, 검색, 메뉴 그룹과 선택 표시 | 정적 이미지로 열기·닫기·고정·스크롤 동작까지 확인할 수 없음 |

로그인 후 CRM의 목표 화면 사진은 아직 없다. 그 영역의 구체적인 화면 구성은 향후 대표 화면을 만들고 사용자가 확인할 대상이다. 사진의 큰 공백·잘림·반복을 의도된 화면 규칙으로 단정하지 않는다. 픽셀값이나 글꼴 이름을 사진에서 추정해 공식값으로 기록하지 않는다.

## 기존 기준과 연결

- [UXUI_AGENT](../../AGENT/UXUI_AGENT/README.md), [결정 026](../../AGENT/UXUI_AGENT/DECISIONS/026_uxui_toss_clarity_simplicity.md)
- [현재 문구 기준](../../AGENT/UXUI_AGENT/PLANNING/UX_WRITING_GUIDE.md), [UX 검토 기준](../../AGENT/UXUI_AGENT/UX_REVIEW_CHECKLIST.md)
- [FRONT_AGENT](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/README.md), [ENGINEERING_REVIEW_CHECKLIST](../../AGENT/SOFTWARE_AGENT/FRONT_AGENT/ENGINEERING_REVIEW_CHECKLIST.md)
- [TOSS_UXUI_PLAN](../../TODO/TOSS_UXUI_PLAN/README.md), [다국어 경계](../../TODO/TOSS_UXUI_PLAN/I18N-BOUNDARY.md), [Bonsai 업무 원본](../../bonsai_analysis/flows)

상위 링크의 과거 미착수·완료 문구는 당시 기록이다. 원본 저장소와 별도 재작업 worktree의 결과를 합쳐 현재 상태로 선언하지 않는다. 다음 FE 작업에서는 사용자가 지정한 작업 폴더의 최신 문서·소스를 다시 대조한다.

## 이번 작업 기록

- 작업 위치: `/Users/jaegeunsong/Desktop/workplace/onehandsales/toss/reference-kit`.
- 착수 저장소: `main`, HEAD `42e7d295ef3f752e8a5b6edea2832f5d85152c57`. 기존 `toss/`의 이미지 3개가 미추적 상태였다.
- 현재 경로는 `toss/`이며 이전 대화의 `toss-example/`는 착수 시 존재하지 않았다. 이미지를 이동하거나 이름을 바꾸지 않았다.
- 두 스킬과 연결된 참고 문서를 읽고, 학습 요약·원본 참고값·웹 적용 판단을 작성했다. 출처는 커밋으로 고정했다.
- 제품 코드·기존 AGENT·TODO·의존성·설정은 변경하지 않는다. 서버·브라우저·업무 데이터 조작, 구현 테스트·빌드, 커밋·push·배포도 이번 범위 밖이다.
- UWR-001/002 종료, VoiceOver 음성 검증 제외, 기존 미확인 정책·G06 Office·추가 범위 대기를 유지한다.
- 문서 검사: 새 파일 8개(학습 Markdown 7개·원본 라이선스 1개), 로컬 링크 37개, 상대 경로·공백·코드 블록 확인 통과. 원본 참고값 31개와 출처 14개의 고정 URL·원문 식별값, 라이선스 본문을 대조했다.
- 기존 이미지 3개의 SHA-256이 착수 시와 일치하고, 추적 중인 파일과 스테이징 영역에 변경이 없음을 확인했다. FE 개발 검증과 사용자 디자인 확인은 미실행이다.
