import { fork } from "node:child_process";
import { resolve } from "node:path";
import { account, openAdmin, prepareSession } from "./admin-fixture";

// 기능 : 격리된 Nest·PostgreSQL과 다른 임시 출처의 Chromium만 연결한다.
test("A5~A8 실제 Admin Web 전송과 화면 수명, 권한 거절과 복귀", async () => {
  const server = await openAdmin();
  try {
    // 지연 표본 한 건만 실제 HTTP 시한까지 보류하고 정상 자격은 원래 경로를 사용한다.
    await prepareSession(server.db, 46);
    const current = server.verify.current.bind(server.verify);
    jest.spyOn(server.verify,"current").mockImplementation(async attempt => {
      if (attempt.session.userId === account(46)) {
        await new Promise<void>(resolve => {
          if (attempt.signal.aborted) resolve();
          else attempt.signal.addEventListener("abort",() => resolve(),{once:true});
        });
      }
      return current(attempt);
    });
    // 1. 브라우저 프로세스에 DB 주소나 서명 키를 넘기지 않는다.
    const cwd = resolve(__dirname,"../../../FE/admin-web");
    const env: NodeJS.ProcessEnv = {};
    for (const key of ["PATH","SystemRoot","WINDIR","ComSpec","TEMP","TMP","USERPROFILE","LOCALAPPDATA","HOME"]) {
      if (process.env[key]) env[key] = process.env[key];
    }
    const child = fork(resolve(cwd,"tests/isolated/run.mjs"),[], {
      cwd, env, execArgv: [], stdio: ["ignore","ignore","ignore","ipc"],
    });
    let phase = "boot";
    let connected = false;
    // 2. 임시 출처 하나만 승인하고 합성 자격은 명령행·환경·로그에 넣지 않는다.
    const result = await new Promise<number|null>((done, fail) => {
      child.on("error",fail);
      child.on("message",(message: { origin?: string; phase?: string }) => {
        if (message.phase && /^[a-z0-9_-]{1,50}$/.test(message.phase)) phase = message.phase;
        if (!connected && message.origin && /^http:\/\/127\.0\.0\.1:\d+$/.test(message.origin)) {
          connected = true;
          server.origins.admin.push(message.origin);
          child.send({ api: server.base, valid: server.token(), owner: server.token(9), linked: server.token(10),
            delayed: server.token(46) });
        }
      });
      child.once("exit",done);
    });
    // 3. 브라우저와 실제 서버의 독립 결과를 함께 확인한다.
    expect({ phase, connected, result }).toEqual({ phase: "finished", connected: true, result: 0 });
    const records = server.logs.map(line => JSON.parse(line));
    expect(records.some(row => row.method === "OPTIONS" && row.status === 204)).toBe(true);
    expect(records.some(row => row.method === "OPTIONS" && row.status === 403)).toBe(true);
    expect(records.filter(row => row.method === "GET").map(row => row.status)).toEqual([401,403,503,200,200,200,200]);
    expect(records.some(row => row.eventKey === "auth.admin.me.verify")).toBe(true);
    expect(server.logs.join("")).not.toMatch(/Bearer|eyJ|external11|fixture@|\/admin/);
  } finally {
    jest.restoreAllMocks();
    await server.close();
  }
}, 90000);
