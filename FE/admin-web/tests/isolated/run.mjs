import process from "node:process";
import { once } from "node:events";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";
import { build } from "vite";
import { browserCases, responseCases, lifetimeCases } from "./cases.mjs";

// 기능 : 실패 시에도 자격·입력·본문 대신 고정된 검사 구간만 부모에 알린다.
function phase(name) { process.send({ phase: name }); }

// 기능 : 실제 제품 진입점·환경 파일 없이 격리 화면을 메모리에서만 번들한다.
async function bundle() {
  const result = await build({
    configFile: false, envFile: false, publicDir: false, logLevel: "silent",
    resolve: { alias: { "@": resolve("src") } },
    esbuild: { jsx: "automatic" },
    define: { "process.env.NODE_ENV": '"development"' },
    build: {
      write: false, minify: false,
      rollupOptions: { input: resolve("tests/isolated/main.tsx"), output: { inlineDynamicImports: true } },
    },
  });
  const script = result.output.find(file => file.type === "chunk").code;
  const style = result.output.find(file => file.fileName.endsWith(".css")).source;
  return { script, style };
}

// 기능 : 두 임시 출처 중 하나만 서버가 승인한다. 지정한 BE 이외의 연결을 허용하지 않는다.
async function run() {
  const servers = [];
  let browser;
  let api;
  phase("bundle");
  const { script, style } = await bundle();
  // 기능 : 개발 서버나 기존 포트를 재사용하지 않고 임시 정적 서버를 연다.
  async function listen() {
    const server = createServer((req, res) => {
      if (!req.url.startsWith("/") || req.url.startsWith("//")) return res.writeHead(403).end();
      res.setHeader("Cache-Control", "no-store");
      if (!api) return res.writeHead(503).end();
      res.setHeader("Content-Security-Policy", "default-src 'self'; connect-src "+api+"; base-uri 'none'");
      if (req.url === "/app.js") return res.writeHead(200,{"Content-Type":"text/javascript"}).end(script);
      if (req.url === "/app.css") return res.writeHead(200,{"Content-Type":"text/css"}).end(style);
      res.writeHead(200,{"Content-Type":"text/html; charset=utf-8"});
      res.end('<!doctype html><html lang="ko" data-api="'+api+'"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="/app.css"><div id="root"></div><script type="module" src="/app.js"></script></html>');
    });
    server.listen(0,"127.0.0.1");
    await once(server,"listening");
    servers.push(server);
    return "http://127.0.0.1:"+server.address().port;
  }
  try {
    // 1. 임시 출처를 준비한 다음에만 합성 자격을 받는다.
    const origin = await listen();
    const other = await listen();
    const message = once(process,"message");
    process.send({ origin });
    const [fixture] = await message;
    if (!/^http:\/\/127\.0\.0\.1:\d+$/.test(fixture.api)) throw Error("Invalid server");
    api = fixture.api;
    // 2. 실연결과 응답 주입을 서로 다른 페이지에서 실행한다.
    phase("chromium");
    // 자동 preflight를 가로채지 않는다. 허용한 세 출처 밖의 HTTP도 전달 기능이 없는 로컬 서버에서 닫는다.
    browser = await chromium.launch({ args: [
      "--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1",
      "--proxy-server="+other,
      "--proxy-bypass-list=<-loopback>;"+[origin,other,api].join(";"),
    ] });
    await browserCases(browser,origin,other,fixture,phase);
    await responseCases(browser,origin,phase);
    await lifetimeCases(browser,origin,phase);
  } finally {
    try { await browser?.close(); } finally {
      await Promise.all(servers.map(server => new Promise(done => {
        server.close(done);
        server.closeAllConnections();
      })));
    }
  }
}

if (!process.send) throw Error("Use the isolated Admin test runner");
try {
  await run();
  phase("finished");
} catch {
  process.exitCode = 1;
} finally {
  process.disconnect();
}
