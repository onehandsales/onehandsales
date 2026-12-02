// 근거 : 제공된 Blog detail PNG의 목차·보이는 본문. 미수록 중간 문단은 별도 상태로 둔다.
export const articleSections = [
  { id: "personal-foundation", title: "1. Build your personal foundation", paragraphs: ["If you’re going to brand yourself as an expert in digital marketing, you need to actually become a digital marketing expert! At the very least, you should have a good understanding of the following aspects:"], list: ["How to build landing pages"], partial: true },
  { id: "find-your-niche", title: "2. Find your niche", paragraphs: ["Specializing in one small area may seem like it’s bad for business, but it is the smartest move you can make today. Competition is intense, and the need to stand out from your rivals is more important than ever.", "With a clearly-defined niche, you can focus on a smaller, but more qualified audience that is genuinely interested in what you offer. You can learn about their needs and interests, and then prove your business to be the best solution for them.When it comes to the niche, sometimes a brand questionnaire and a brand identity strategy can help."], image: "/bonsai-blog/niche.png", partial: false },
  { id: "team-of-experts", title: "3. Build a team of experts", paragraphs: [], partial: true },
  { id: "optimize-search", title: "4. Optimize everything for search", paragraphs: [], partial: true },
  { id: "get-social", title: "5. Get social", paragraphs: [], partial: true },
  { id: "lead-generation", title: "6. Focus on lead generation", paragraphs: [], partial: true },
  { id: "business-model", title: "7. Set your business model", paragraphs: [], partial: true },
  // 근거 : Blog detail 04의 화면 상단에 보이는 끝부분만 전사하며 앞 문장·미수록 본문은 복원하지 않는다.
  { id: "next-level", title: "Take your agency to the next level", paragraphs: ["trusted business in your niche. With such solid foundations, the future is surely a bright one."], partial: true },
];
