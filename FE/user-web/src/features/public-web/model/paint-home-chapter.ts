import type { PublicStoryCopy } from "@/lib/i18n/public-story-messages";
import { paintProductWindow } from "./paint-hero-story";

export type HomeChapterVisual = "clients" | "work" | "finance" | "documents" | "branding" | "banking" | "accounting" | "welcome" | "reviews" | "start";
type FrameOptions = { width: number; height: number; progress: number; visual: HomeChapterVisual; copy: PublicStoryCopy; font: string; logo?: HTMLImageElement; area: { x: number; y: number; width: number; height: number } };
const palettes: Record<HomeChapterVisual, [string, string]> = {
  welcome: ["#e6f1ff", "#dce9fa"], clients: ["#e3f1ed", "#c7e2da"], work: ["#e6eeff", "#cddcf7"],
  finance: ["#eeeafa", "#d8d2ed"], documents: ["#e9ecf8", "#d2d8ed"], branding: ["#eee8f7", "#d8cdeb"],
  banking: ["#e2efea", "#c7e0d5"], accounting: ["#e7eefa", "#c9d9ed"], reviews: ["#edf0f5", "#dde5ef"], start: ["#dceafe", "#c4daf7"],
};

// 기능 : canvas 장식의 둥근 면을 만든다.
function tile(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, color: string, radius = 20) {
  context.fillStyle = color; context.beginPath();
  if (context.roundRect) context.roundRect(x, y, width, height, radius); else context.rect(x, y, width, height);
  context.fill();
}

// 기능 : 문서·브랜딩·은행 안내·장부를 실제 저장 결과와 분리된 제품 예시로 그린다.
function paintDetail(context: CanvasRenderingContext2D, visual: HomeChapterVisual, progress: number, copy: PublicStoryCopy, font: string, logo?: HTMLImageElement) {
  tile(context, 0, 0, 600, 660, "#fff", 30);
  if (logo?.naturalWidth) context.drawImage(logo, 35, 31, 34, 34);
  context.font = `700 23px ${font}`; context.fillStyle = "#333d4b"; context.fillText("OneHand CRM", 82, 57);
  tile(context, 30, 90, 540, 1, "#edf0f5", 0);
  if (visual === "banking") {
    tile(context, 180, 146, 240, 240, "#e1f0ea", 70);
    context.strokeStyle = "#609a87"; context.lineWidth = 13; context.lineCap = "round";
    context.beginPath(); context.moveTo(225, 225); context.lineTo(300, 184); context.lineTo(375, 225); context.closePath(); context.stroke();
    for (const x of [240, 280, 320, 360]) { context.beginPath(); context.moveTo(x, 252); context.lineTo(x, 318); context.stroke(); }
    context.beginPath(); context.moveTo(225, 344); context.lineTo(375, 344); context.stroke();
    tile(context, 54, 440, 492, 64, "#f4f8f6"); tile(context, 76, 462, 280, 12, "#bcd8cb", 6);
    tile(context, 54, 527, 492, 64, "#f4f8f6"); tile(context, 76, 549, 210, 12, "#cce0d5", 6);
  } else if (visual === "accounting") {
    context.fillStyle = "#333d4b"; context.font = `700 30px ${font}`; context.fillText(copy["story.overview"], 45, 145);
    for (let i = 0; i < 5; i++) tile(context, 45, 230 + i * 70, 510, 1, "#e9eef5", 0);
    [.35, .57, .43, .7, .61, .9].forEach((value, i) => { const height = (210 + progress * 90) * value; tile(context, 65 + i * 78, 510 - height, 46, height, i === 5 ? "#3182f6" : "#accbf4", 12); });
    tile(context, 45, 560, 510, 58, "#edf4fe");
  } else {
    const branded = visual === "branding";
    tile(context, 38, 120, 524, 130, branded ? "#eee7f8" : "#edf2fa", 18);
    context.fillStyle = branded ? "#79609f" : "#54749a"; context.font = `700 31px ${font}`;
    context.fillText(branded ? copy["story.clientA"] : copy["story.documents"], 65, 176, 460);
    tile(context, 65, 205, 270, 10, branded ? "#c7b4df" : "#bed0e7", 5);
    for (let i = 0; i < 6; i++) tile(context, 54, 294 + i * 35, i % 3 === 2 ? 340 : 492, 10, i === 0 ? "#aebed2" : "#e4eaf2", 5);
    const reveal = 100 + progress * 180;
    context.strokeStyle = "#9a8ab2"; context.lineWidth = 4; context.beginPath(); context.moveTo(65, 579); context.bezierCurveTo(130, 490, 140, 645, reveal, 559); context.stroke();
    tile(context, 54, 610, 230, 1, "#cbd3df", 0);
  }
}

// 기능 : 각 홈 구간의 배경과 제품 그림을 현재 스크롤 위치 및 실제 설명 영역에 맞춰 그린다.
export function paintHomeChapter(context: CanvasRenderingContext2D, options: FrameOptions) {
  const { width, height, progress, visual, copy, font, logo, area } = options;
  const [first, last] = palettes[visual];
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, first); background.addColorStop(1, last);
  context.fillStyle = background; context.fillRect(0, 0, width, height);
  const x = area.x + area.width * .5;
  const y = area.y + area.height * (.52 - progress * .04);
  context.strokeStyle = "#ffffff70"; context.lineWidth = 1;
  for (let ring = 0; ring < 3; ring++) { context.beginPath(); context.ellipse(x, y, Math.max(1, area.width * (.36 + ring * .15)), Math.max(1, area.height * (.35 + ring * .15)), -.15 + progress * .1, 0, Math.PI * 2); context.stroke(); }
  if (visual === "start" || visual === "reviews") {
    const size = Math.min(area.width * .7, area.height * .7);
    context.save(); context.translate(x, y); context.rotate(-.09 + progress * .14);
    context.shadowColor = "#5277a62b"; context.shadowBlur = 45; context.shadowOffsetY = 30;
    tile(context, -size / 2, -size / 2, size, size, "#ffffffdd", size * .23);
    context.shadowColor = "transparent";
    if (visual === "start" && logo?.naturalWidth) context.drawImage(logo, -size * .24, -size * .24, size * .48, size * .48);
    if (visual === "reviews") { context.fillStyle = "#9db4d1"; context.font = `700 ${size * .8}px Georgia`; context.fillText("“", -size * .23, size * .3); }
    context.restore(); return;
  }
  const basic = ["welcome", "clients", "work", "finance"].includes(visual);
  const compact = width < 720;
  const panelWidth = basic ? compact ? 540 : 1040 : 600;
  const panelHeight = basic ? 630 : 660;
  const scale = Math.min(area.width * .92 / panelWidth, area.height * .87 / panelHeight) * (.94 + progress * .06);
  context.save(); context.translate(x, y); context.rotate(-.035 + progress * .045); context.scale(scale, scale); context.translate(-panelWidth / 2, -panelHeight / 2);
  if (basic) paintProductWindow(context, { scene: visual === "work" ? 1 : visual === "finance" ? 2 : 0, progress, copy, font, compact, logo });
  else paintDetail(context, visual, progress, copy, font, logo);
  context.restore();
}
