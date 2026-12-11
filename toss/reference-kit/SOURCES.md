# 출처·버전·학습 범위

확인일: 2026-12-11. 저장소: [toss/apps-in-toss-harness](https://github.com/toss/apps-in-toss-harness).
원본 커밋: `8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5`. 플러그인 manifest 버전: `0.4.6`.

이 폴더의 문서는 원본을 읽고 작성한 학습 요약·참고값·OneHand 적용 메모다. 원본 전체를 미러링하거나 스킬로 설치하지 않았다. 이후 upstream의 main이 변경돼도 아래 링크는 이번 학습 커밋을 유지한다.

## 읽은 자료

| ID | 고정된 원본 | 학습한 내용 |
| --- | --- | --- |
| D01 | [packages/agent-plugin/shared/skills/design/SKILL.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/SKILL.md) | design의 모드·절차·기존 디자인 존중·원본 제한 |
| D02 | [packages/agent-plugin/shared/skills/design/references/render-rules.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/references/render-rules.md) | 렌더 규칙·공통 토큰 역할·웹 화면 품질 |
| D03 | [packages/agent-plugin/shared/skills/design/references/quality-bar.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/references/quality-bar.md) | G0~G8 검토 축·근거 구분·완료 판정 |
| D04 | [packages/agent-plugin/shared/skills/design/references/build-mode.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/references/build-mode.md) | 요청 종류·화면 구성·후속 상태 |
| D05 | [packages/agent-plugin/shared/skills/design/references/docs-lookup.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/references/docs-lookup.md) | 문서 MCP의 용도·근거 조회 방식 |
| D06 | [packages/agent-plugin/shared/skills/design/references/project-guide.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/references/project-guide.md) | 가이드 추가·기존 디자인 탐지·원본 보존 절차 |
| D07 | [packages/agent-plugin/shared/skills/design/assets/project/tokens.css](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/assets/project/tokens.css) | 색상·타이포그래피·간격 원본 값 |
| D08 | [packages/agent-plugin/shared/skills/design/assets/project/base.css](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/assets/project/base.css) | 전역 CSS·외부 이모지 폰트·줄바꿈의 영향 |
| D09 | [packages/agent-plugin/shared/skills/design/assets/project/design-guide.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/assets/project/design-guide.md) | 프로젝트용 요약 가이드 |
| D10 | [packages/agent-plugin/shared/skills/design/assets/project/memory-digest.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/assets/project/memory-digest.md) | AGENTS 등에 추가하는 원본 요약의 내용 |
| D11 | [packages/agent-plugin/shared/skills/design/assets/project/icons.tsx](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/design/assets/project/icons.tsx) | 방향·닫기·검색 아이콘 6종의 React 표현 |
| U01 | [packages/agent-plugin/shared/skills/ux-writing/SKILL.md](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/shared/skills/ux-writing/SKILL.md) | 문구 원칙·전후 예시·적용과 재검토 절차 |
| L01 | [LICENSE](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/LICENSE) | 원본 저작권·라이선스 고지 |
| M01 | [packages/agent-plugin/.claude-plugin/plugin.json](https://github.com/toss/apps-in-toss-harness/blob/8d0e56d2e6f0c68820859ce397302d2f5f8e7ce5/packages/agent-plugin/.claude-plugin/plugin.json) | 하네스 버전과 두 MCP 연결의 구성 확인 |

두 스킬의 본문과 design의 참고 문서 5개·관련 텍스트 자산을 읽었다. 원본의 개별 SVG 6개와 가이드 주입 스크립트는 파일 목록과 연결 설명을 확인했으며, 이 학습에서 실행하거나 제품으로 복사하지 않았다. SVG와 같은 모양의 React 아이콘 표현은 D11에서 확인했다.

다른 스킬(plan·feature·server·launch 등)을 이번 자료의 학습 범위로 추가하지 않았다. docs MCP·콘솔·Figma·디버거 연결이나 동작 시험도 수행하지 않았다. 문서 MCP의 도구 설명은 원본 기록이며 이번 세션의 실제 연결 검증이 아니다.

## 출처의 성격

- D01~D11·U01: 토스가 관리하는 하네스의 지침·예시다. 모든 항목이 토스 웹사이트 실측값이나 TDS의 공식 규격인 것은 아니다.
- 원본의 H/D/W는 각각 하네스 기준·공식 문서 확인 필요·웹 표준 근거의 분류다. 표준 준수 여부를 원본 표기만으로 확정하지 않는다.
- OneHand 웹 적용 판단은 이 폴더의 별도 해석이다. 원본의 미니앱 규칙을 변형한 내용을 토스 공식 지침이라고 소개하지 않는다.
- 원본에 함께 있는 브랜드 제한, 기존 디자인 존중, 모바일 컨테이너 제약은 [design 학습 결과](design/README.md)에 적용 차이를 기록했다.
- 원본의 토큰값과 라이선스 고지를 참고 자료로 포함했다. [원본 라이선스 전문](UPSTREAM_LICENSE.txt)을 함께 보관한다. 전체 웹사이트 사진·본문 폰트·기타 제3자 자산의 사용 조건을 이 라이선스로 확대하지 않는다.

## 읽은 원문 식별값

아래 SHA-256은 각 고정 URL에서 읽은 원문 바이트의 식별값이다. 이 폴더의 요약 문서 해시가 아니다.

```text
D01 fa3e76d1ce1e264312c304f4e9eac254655974c685a0b77a2ae9f2e1c69ed13a
D02 868096cfa386be1c2ef1ae2a0e3e49e37e24a3ebafd14d6f67a3a05079821577
D03 3c70a562f74236410e72e86a876a4fe21259a8637decbc617b7be06ccd5f2837
D04 f4d28c9b7164dd87bd287e806497713c64d6a6569f6d28039233e1ea6a9ef6f2
D05 1811a42e24e4ccce104cca4a2f5a01182b1aa779742e01d5a5c32a919d152e3d
D06 234fae47fd139ad1bf2a0c30712663e83907fbc556d1cdb822746a5949b58452
D07 9fc32c8c9add225a89a345134fa063c607161323fd81876ab4aac74c4b95159f
D08 141a793862ba86e872ca60d294af7be5a22fc2808e19905c3c9aa8f41d9b585d
D09 cd15aa403cfbe2430917fc7bc6a248d18a95687313e5e0c42d930082d05a2110
D10 ad2a5a07803786c5fd00e237b460cf20f6506a77256aa1715a1dcb7a8de41ef1
D11 c273fb79cb4b5413c4b0eefaba9be5e038db53b17269dc2fd3ad0599e6cd412e
U01 bb3230c4836f84b5cbacfb81ca59d362e5c647242d94e4578cf5a0c823d5629b
L01 330449396f757a8892ec609620d5863a3a3c622d82d0e9408f81dde6f7febea6
M01 2bed19bbd0a99baae3b775147ee46fe29a7e9ca7a77d6d4a5d48b35cd6938700
```

## 제공 이미지 보존 기준

이미지는 사용자가 둔 기존 파일이며 이번에 원본 사이트에서 새로 수집한 자료가 아니다. 촬영 날짜·브라우저·정확한 CSS 뷰포트·폰트 버전·실제 상호작용은 미확인이다. 파일의 픽셀 크기와 브라우저의 CSS px도 같다고 가정하지 않는다.

| 파일 | 착수 시 SHA-256 |
| --- | --- |
| [image.png](../image.png) | `96eeb08385598727d5a64e16f954b5a2e20d586a40ae5fe963fc1746305231bc` |
| [toss.im_career_community_toss.png](../toss.im_career_community_toss.png) | `3b0511e6876665014a5b43ee5b34c8ee2facb72baeab88ae74cee2ad7d1427cc` |
| [toss.im_career_community_toss (1).png](../toss.im_career_community_toss%20%281%29.png) | `6e76cb9e08b5e3054621262d09eaa2cbdad2e86da7543c423dec274ee0b2835f` |

이미지 원본을 덮어쓰거나 이동하지 않는다. 토스 전용 사진·로고·서체를 OneHand 제품 자산으로 채택한 기록도 아니다.

[학습 안내로 돌아가기](README.md)
