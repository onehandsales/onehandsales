# 공개 화면 서체

Pretendard / Pretendard JP v1.3.9의 수정하지 않은 가변 WOFF2 파일을 사용한다.
라이선스는 함께 배포하는 [LICENSE](LICENSE)의 SIL Open Font License 1.1이다.

- 출처: https://github.com/orioncactus/pretendard/tree/v1.3.9
- 한국어·영어: packages/pretendard/dist/web/variable/woff2/PretendardVariable.woff2
- 일본어: packages/pretendard-jp/dist/web/variable/woff2/PretendardJPVariable.woff2

public-type.css가 공개 웹·도움말 영역에만 적용한다. 가입·로그인·복구와 내부 업무는
기존 서체를 유지한다. 일본어 서체는 해당
언어가 실제로 렌더링될 때 요청하며, 실행 중 외부 폰트 CDN 요청은 없다.
font-display: swap으로 로컬 파일 로딩 중에도 내용을 표시한다.
토스 전용 서체나 토스 사진을 제품 자산으로 배포하지 않는다.
