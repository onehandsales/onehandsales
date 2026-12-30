import type { Server } from "node:http";
import { createIsolatedHttp } from "./isolated-http";

// 기능 : 같은 시험에서 생성한 브라우저 출처와만 통신하고 부모 프로세스 종료 시 닫습니다.
async function run() {
  const origin = process.argv[2];
  if (!process.send || !origin || !/^http:\/\/127\.0\.0\.1:\d+$/.test(origin)) throw new Error("Invalid test origin");
  const server = await createIsolatedHttp(origin, 5000);
  // 1. Nest 처리 전에 실제 HTTP 수신을 세어 앱 호출 및 handler 도달과 구분한다.
  let arrivals = 0;
  const transport: Server = server.app.getHttpServer();
  transport.prependListener("request", req => {
    if (req.method === "POST") arrivals++;
  });
  if (!process.connected) return server.app.close();
  process.once("disconnect", () => void server.app.close());
  process.on("message", command => {
    if (command !== "observe") return;
    const events = server.events.map(line => JSON.parse(line));
    process.send?.({
      arrivals,
      writes: server.order.filter(name => name === "write").length,
      removals: server.order.filter(name => name === "remove").length,
      checks: server.order.filter(name => name === "result").length,
      distinct: new Set(events.map(event => event.requestId)).size === events.length,
      interrupted: events.filter(event => event.eventKey === "onehand.http.interrupted").length,
      leaked: server.events.join("").includes("synthetic"),
      preflights: events.filter(event => event.method === "OPTIONS").length,
    });
  });
  process.send(server.base);
}

void run();
