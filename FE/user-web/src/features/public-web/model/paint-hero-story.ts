import type { PublicStoryCopy } from "@/lib/i18n/public-story-messages";
import { heroStoryFrame, type HeroScene } from "./hero-story";

type Painter = { context: CanvasRenderingContext2D; copy: PublicStoryCopy; font: string; compact: boolean };
type CopyKey = keyof PublicStoryCopy;
const accents = ["#1ba89c", "#3182f6", "#8b6bd6"];

// 기능 : 장식용 화면의 둥근 면을 그리고 이전 그림 상태를 남기지 않는다.
function surface(context: CanvasRenderingContext2D, x: number, y: number, width: number, height: number, fill: string, radius = 12) {
  context.fillStyle = fill;
  context.beginPath();
  if (typeof context.roundRect === "function") context.roundRect(x, y, width, height, radius);
  else context.rect(x, y, width, height);
  context.fill();
}

// 기능 : 현재 언어의 실제 웹 서체로 제품 예시의 텍스트를 제한된 폭 안에 그린다.
function words(painter: Painter, value: string, x: number, y: number, size = 18, color = "#333d4b", weight = 500, width?: number) {
  const { context, font } = painter;
  context.font = `${weight} ${size}px ${font}`;
  context.fillStyle = color;
  context.textBaseline = "middle";
  context.fillText(value, x, y, width);
}

// 기능 : 제품 예시의 상태를 실제 버튼과 구분되는 정적인 표시로 그린다.
function badge(painter: Painter, label: string, x: number, y: number, width: number, background: string, color: string) {
  surface(painter.context, x, y, width, 32, background, 9);
  words(painter, label, x + 12, y + 16, 14, color, 600, width - 24);
}

// 기능 : 본문과 분리된 공통 작업공간 틀 및 현재 업무 선택을 표시한다.
function workspace(painter: Painter, scene: HeroScene, width: number, logo?: HTMLImageElement) {
  const { context, compact, copy } = painter;
  context.shadowColor = "#03172f50";
  context.shadowBlur = 40;
  context.shadowOffsetY = 24;
  surface(context, 0, 0, width, 630, "#ffffff", 24);
  context.shadowColor = "transparent"; context.shadowBlur = 0; context.shadowOffsetY = 0;
  if (logo?.complete && logo.naturalWidth) context.drawImage(logo, 23, 24, 28, 28);
  words(painter, "OneHand", 59, 39, 21, "#191f28", 750);
  words(painter, "CRM", 160, 40, 12, "#8b95a1", 600);
  surface(context, 20, 76, width - 40, 1, "#edf0f4", 0);
  const items: CopyKey[] = ["story.clients", "story.projects", "story.invoices"];
  if (compact) {
    badge(painter, copy[items[scene]!], width - 155, 24, 130, "#f2f6fc", "#4e5968");
    return;
  }
  surface(context, 20, 96, 172, 510, "#f7f9fc", 14);
  items.forEach((item, index) => {
    if (index === scene) surface(context, 30, 118 + index * 56, 152, 44, "#e8effa", 10);
    surface(context, 45, 135 + index * 56, 10, 10, index === scene ? accents[scene]! : "#b8c2cf", 3);
    words(painter, copy[item], 68, 141 + index * 56, 16, index === scene ? "#1b64da" : "#6b7684", 550, 108);
  });
  words(painter, copy["story.example"], 36, 578, 12, "#8b95a1", 400, 140);
}

// 기능 : 고객과 연결된 프로젝트·문서를 예시 데이터로만 표현한다.
function clients(painter: Painter, progress: number) {
  const { context, compact, copy } = painter;
  const x = compact ? 30 : 224;
  words(painter, copy["story.allClients"], x, 116, 28, "#191f28", 700);
  if (!compact) badge(painter, copy["story.newClient"], 842, 99, 166, "#edf4ff", "#1b64da");
  const width = compact ? 480 : 784;
  surface(context, x, 154, width, 48, "#f5f7fa", 12);
  words(painter, copy["story.search"], x + 20, 178, 16, "#8b95a1");
  const names: CopyKey[] = ["story.clientA", "story.clientB", "story.clientC"];
  names.forEach((name, index) => {
    const y = 229 + index * 89;
    surface(context, x, y, width, 76, index === 0 ? "#eff9f7" : "#ffffff", 12);
    surface(context, x + 16, y + 16, 44, 44, ["#d1eee7", "#e8e5f8", "#f9e8d9"][index]!, 16);
    words(painter, ["M", "O", "S"][index]!, x + 29, y + 39, 20, ["#27998b", "#8972be", "#bf9164"][index]!, 700);
    words(painter, copy[name], x + 77, y + 30, compact ? 22 : 19, "#333d4b", 600, compact ? 235 : 260);
    words(painter, copy["story.projects"] + " · " + copy["story.documents"], x + 77, y + 55, 13, "#8b95a1", 400, compact ? 235 : 260);
    badge(painter, copy["story.doing"], x + width - 120, y + 21, 104, "#e3f4ef", "#288675");
  });
  const reveal = Math.min(1, progress / .32);
  surface(context, x, 524, width, 66, "#f7f9fc", 14);
  surface(context, x + 16, 545, 5, 24, "#3182f6", 2);
  words(painter, copy["story.brandProject"], x + 34, 548, 17, "#333d4b", 600, width - 55);
  surface(context, x + 34, 571, width - 58, 4, "#e6ecf4", 2);
  surface(context, x + 34, 571, (width - 58) * (.18 + reveal * .65), 4, "#8cbbf5", 2);
}

// 기능 : 프로젝트 보드의 한 작업이 스크롤 진행률에 맞춰 열 사이를 이동하게 그린다.
function project(painter: Painter, travel: number) {
  const { context, compact, copy } = painter;
  const x = compact ? 30 : 224;
  const width = compact ? 480 : 784;
  words(painter, copy["story.brandProject"], x, 119, compact ? 27 : 29, "#191f28", 700, width);
  words(painter, copy["story.clientA"], x, 157, 16, "#8b95a1");
  const gutter = compact ? 12 : 18;
  const column = (width - gutter * 2) / 3;
  const statuses: CopyKey[] = ["story.todo", "story.doing", "story.done"];
  statuses.forEach((status, index) => {
    const left = x + index * (column + gutter);
    surface(context, left, 203, column, 296, "#f5f7fb", 14);
    surface(context, left + 14, 224, 8, 8, ["#b2bac7", "#3182f6", "#32a08b"][index]!, 4);
    words(painter, copy[status], left + 30, 229, compact ? 13 : 16, "#6b7684", 600, column - 42);
    if (index > 0) {
      surface(context, left + 10, 363, column - 20, 115, "#ffffff", 12);
      words(painter, copy[index === 1 ? "story.review" : "story.delivery"], left + 22, 389, compact ? 14 : 17, "#4e5968", 550, column - 44);
      surface(context, left + 22, 414, column * .6, 5, "#e5eaf2", 3);
      badge(painter, copy["story.task"], left + 20, 433, Math.min(column - 40, 90), "#f2f5fa", "#8b95a1");
    }
  });
  const movingX = x + 10 + travel * (column + gutter);
  const movingY = 261 - Math.sin(travel * Math.PI) * 14;
  context.shadowColor = "#4b76aa22"; context.shadowBlur = 18; context.shadowOffsetY = 10;
  surface(context, movingX, movingY, column - 20, 88, "#ffffff", 12);
  context.shadowColor = "transparent"; context.shadowBlur = 0; context.shadowOffsetY = 0;
  surface(context, movingX, movingY + 12, 3, 62, "#3182f6", 2);
  words(painter, copy["story.design"], movingX + 13, movingY + 26, compact ? 14 : 18, "#333d4b", 600, column - 44);
  surface(context, movingX + 13, movingY + 49, column * .55, 5, "#dce7f7", 3);
  words(painter, "M", movingX + 14, movingY + 72, 12, "#3182f6", 700);
  surface(context, x, 525, width, 64, "#edf4ff", 14);
  words(painter, copy["story.time"], x + 20, 557, 18, "#4e5968", 600);
  words(painter, copy["story.minutes"], x + width - 95, 557, 20, "#1b64da", 700, 80);
}

// 기능 : 서비스 항목이 모이는 초안 청구서를 실제 발송·입금과 구분해 보여준다.
function invoice(painter: Painter, reveal: number) {
  const { context, compact, copy } = painter;
  const x = compact ? 30 : 224;
  const width = compact ? 480 : 784;
  words(painter, copy["story.invoiceNumber"], x, 118, 28, "#191f28", 700);
  badge(painter, copy["story.draft"], x + width - 95, 100, 90, "#f1edfa", "#8b6bd6");
  words(painter, copy["story.billTo"], x, 176, 14, "#8b95a1");
  words(painter, copy["story.clientA"], x, 210, 22, "#333d4b", 600);
  surface(context, x, 253, width, 42, "#f6f7fa", 10);
  words(painter, copy["story.item"], x + 16, 275, 15, "#6b7684");
  words(painter, copy["story.amount"], x + width - 104, 275, 15, "#6b7684");
  (["story.design", "story.projectWork"] as const).forEach((key, index) => {
    const offset = (1 - reveal) * (index + 1) * 14;
    const y = 333 + index * 81 + offset;
    words(painter, copy[key], x + 16, y, compact ? 19 : 21, "#4e5968", 500, width - 170);
    words(painter, "$250.00", x + width - 104, y, 18, "#333d4b", 600);
    surface(context, x + 16, y + 32, width - 32, 1, "#edf0f4", 0);
  });
  surface(context, x, 499, width, 92, "#f4f1fb", 16);
  words(painter, copy["story.total"], x + 20, 530, 16, "#6b7684", 500);
  words(painter, "$500.00 USD", x + 20, 565, 29, "#6752a0", 750);
}

// 기능 : 홈의 여러 장면에서 같은 제품 예시를 위치와 배경에 독립적으로 그린다.
export function paintProductWindow(context: CanvasRenderingContext2D, options: { scene: HeroScene; progress: number; copy: PublicStoryCopy; font: string; compact: boolean; logo?: HTMLImageElement }) {
  const { scene, progress, copy, font, compact, logo } = options;
  const painter: Painter = { context, copy, font, compact };
  workspace(painter, scene, compact ? 540 : 1040, logo);
  if (scene === 0) clients(painter, progress * .32);
  else if (scene === 1) project(painter, progress);
  else invoice(painter, progress);
}

// 기능 : 스크롤 위치 하나로 결정되는 배경·고객·프로젝트·청구 장면을 캔버스에 그린다.
export function paintHeroStory(context: CanvasRenderingContext2D, width: number, height: number, progress: number, copy: PublicStoryCopy, font: string, logo?: HTMLImageElement, captionBottom = height * .28) {
  const frame = heroStoryFrame(progress);
  const compact = width < 720;
  const background = context.createLinearGradient(0, 0, width, height);
  background.addColorStop(0, "#133c65"); background.addColorStop(.6, "#1a365c"); background.addColorStop(1, "#10223e");
  context.fillStyle = background; context.fillRect(0, 0, width, height);
  const glow = context.createRadialGradient(width * (.68 - progress * .2), height * .34, 0, width * .6, height * .45, width * .8);
  glow.addColorStop(0, `rgba(112, 177, 223, ${.5 - progress * .12})`); glow.addColorStop(1, "rgba(34, 65, 103, 0)");
  context.fillStyle = glow; context.fillRect(0, 0, width, height);
  context.strokeStyle = "#b5d8ff10"; context.lineWidth = 1;
  for (let ring = 0; ring < 3; ring++) { context.beginPath(); context.ellipse(width * .72, height * .48, width * (.22 + ring * .16), height * (.3 + ring * .16), -.25, 0, Math.PI * 2); context.stroke(); }
  const panelWidth = compact ? 540 : 1040;
  const settle = 1 - frame.introduction;
  const initialScale = Math.min(width * (compact ? .9 : .77) / panelWidth, height * .65 / 630);
  const compactTop = Math.max(height * .35, captionBottom + 28);
  const compactBottom = height - 88;
  const sceneScale = Math.min(width * (compact ? .92 : .59) / panelWidth, (compact ? Math.max(80, compactBottom - compactTop) : height * .72) / 630);
  const scale = initialScale + (sceneScale - initialScale) * settle;
  const centerX = width * (compact ? .5 : .54 + settle * .135);
  const centerY = compact ? height * .34 * (1 - settle) + (compactTop + compactBottom) / 2 * settle : height * (.41 + settle * .10);
  frame.weights.forEach((weight, index) => {
    if (weight <= .001) return;
    const entry = index === 0 ? -1 : 1;
    context.save();
    context.globalAlpha = weight;
    context.translate(centerX + entry * (1 - weight) * width * .2, centerY + (1 - weight) * 24);
    context.rotate((-.035 + settle * .035) + entry * (1 - weight) * .06);
    context.scale(scale * (.94 + weight * .06), scale * (.94 + weight * .06));
    context.translate(-panelWidth / 2, -315);
    paintProductWindow(context, { scene: index as HeroScene, progress: index === 0 ? progress / .32 : index === 1 ? frame.taskTravel : frame.invoiceReveal, copy, font, compact, logo });
    context.restore();
  });
}
