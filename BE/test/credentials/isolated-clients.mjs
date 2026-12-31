// 역할 : 제품 환경 파일과 생성물을 사용하지 않는 세 시점의 Prisma Client를 별도 프로세스에서 대조한다.
import { spawnSync } from "node:child_process";
import * as fs from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve, basename, dirname } from "node:path";
import { URL, pathToFileURL } from "node:url";
import process from "node:process";
import console from "node:console";

const __dirname = import.meta.dirname;
const be = resolve(__dirname, "../..");

// 기능 : 기존 모델과 관계를 복사하고 승인된 차이만 반영한다. 원본이 바뀌면 자동 패치를 멈춘다.
function schema(source, phase) {
  const final = phase === "final";
  // 기능 : 예상 위치가 없거나 여러 개면 다른 모델을 변환하지 않는다.
  function replaceOnce(pattern, replacement) {
    if (source.split(pattern).length !== 2) throw Error("Unexpected credential schema");
    source = source.replace(pattern, replacement);
  }
  replaceOnce('provider = "prisma-client-js"', `provider = "prisma-client-js"\n  output = "./${phase}"`);
  if (phase === "old") return source;
  const zero = final ? " @default(0)" : "?";
  replaceOnce("model User {", `model User {
  /// 기능 : 이전 인증 접수 차단선, 미대조 행은 NULL입니다.
  authCutoffOrder BigInt${zero}`);
  replaceOnce("model AuthDevice {", `model AuthDevice {
  /// 기능 : 종료한 기기도 포함한 슬롯 접수 순번입니다.
  lastAuthOrder BigInt${zero}${final ? "\n  @@unique([userId, id])" : ""}`);
  replaceOnce("model AuthSession {", `model AuthSession {
  /// 기능 : 로그인 세대 0은 이행 관찰이며 사용할 수 없습니다.
  loginVersion Int${final ? "" : "?"}
  /// 기능 : 마지막으로 공동 확정한 보안 사건 판입니다.
  eventRevision BigInt${zero}
  /// 기능 : 로그인 세대와 회수 여부를 독립 대조합니다.
  events AuthSessionEvent[]`);
  if (final) replaceOnce("authDevice AuthDevice @relation(fields: [authDeviceId], references: [id])",
    "/// 기능 : 같은 사용자에게 귀속된 기기만 참조합니다.\n  authDevice AuthDevice @relation(fields: [userId, authDeviceId], references: [userId, id], onDelete: Restrict, onUpdate: Restrict)");
  return source + fs.readFileSync(join(__dirname, "event.prisma"), "utf8");
}

// 기능 : 임시 의존성 링크를 먼저 떼고 이번 실행에서 소유한 Client 경로만 정리한다.
function cleanClients(root, modules, identity) {
  const actual = fs.lstatSync(root,{ bigint: true });
  if (actual.ino !== identity.ino || actual.dev !== identity.dev || fs.realpathSync(root) !== root || fs.lstatSync(root).isSymbolicLink()) {
    throw Error("Unexpected Client directory");
  }
  if (fs.lstatSync(modules, { throwIfNoEntry: false })?.isSymbolicLink()) fs.unlinkSync(modules);
  if (fs.existsSync(modules)) throw Error("Unexpected dependency directory");
  fs.rmSync(root, { recursive: true, maxRetries: 3 });
}

// 기능 : 환경 파일이 없는 새 루트에서만 생성·검사하고, 제품의 자동 배포 경로에는 쓰지 않는다.
function run(admin = false) {
  const root = fs.mkdtempSync(join(fs.realpathSync(tmpdir()), "oh-b05-clients-"));
  const identity = fs.lstatSync(root,{ bigint: true });
  const modules = join(root, "node_modules");
  const env = { B05_CLIENTS: root, PRISMA_GENERATE_SKIP_AUTOINSTALL: "true", CHECKPOINT_DISABLE: "1" };
  if (process.argv[2] === "admin-browser") env.B06_BROWSER = "1";
  for (const key of ["PATH", "SystemRoot", "WINDIR", "ComSpec", "TEMP", "TMP", "USERPROFILE", "LOCALAPPDATA", "HOME", "B02_PG_BIN"]) {
    if (process.env[key]) env[key] = process.env[key];
  }
  // 1. validate와 generate는 연결하지 않는다. DB 도구는 신규 클러스터를 식별한 뒤에만 별도 주소를 받는다.
  const placeholder = "postgresql://127.0.0.1:0/disabled";
  const source = fs.readFileSync(join(be, "prisma/schema.prisma"), "utf8");
  try {
    fs.symlinkSync(join(be, "node_modules"), modules, "junction");
    for (const phase of admin ? ["old"] : ["old", "expanded", "final"]) {
      fs.writeFileSync(join(root, "schema.prisma"), schema(source, phase));
      for (const command of ["validate", "generate"]) {
        const r = spawnSync(process.execPath, [join(modules, "prisma/build/index.js"), command], {
          cwd: root, windowsHide: true, env: { ...env, DATABASE_URL: placeholder, DIRECT_URL: placeholder },
          encoding: "utf8", timeout: 30000,
        });
        if (r.status !== 0) throw Error(phase + " " + command + " failed " + (r.stderr?.match(/P\d{4}/)?.[0] ?? ""));
        if (command === "validate") console.log(phase, "SetNull", (r.stderr.match(/SetNull/g) ?? []).length);
      }
    }
    // 2. 기존 PrismaService의 import도 임시 구형 Client로 고정한다.
    const mapper = { "^@prisma/client$": join(root, "old/index.js").replaceAll("\\", "/"), "^@/(.*)$": "<rootDir>/src/$1" };
    // 관리자 계약은 같은 격리 도구에서 ESM 서명 검증기를 실제로 불러온다.
    const result = spawnSync(process.execPath, [...(admin ? ["--experimental-vm-modules"] : []),
      join(modules, "jest/bin/jest.js"), "--runInBand",
      admin ? "--transformIgnorePatterns=oh-b05-clients-|node_modules" : "--transformIgnorePatterns=oh-b05-clients-",
      env.B06_BROWSER ? "--testRegex=admin-browser[.]postgres[.]ts$" :
        admin ? "--testRegex=admin-auth[.]postgres[.]ts$" : "--testRegex=credential-migration[.]postgres[.]ts$",
      "--moduleNameMapper=" + JSON.stringify(mapper)],
    { env, cwd: be, stdio: "inherit", windowsHide: true });
    process.exitCode = result.status ?? 1;
  } finally {
    // 3. 검증 중 예외가 있었다면 그 원인을 보존한다. 정리 실패도 별도 실패로 남긴다.
    try {
      cleanClients(root, modules, identity);
    } catch {
      console.error({ event: "test.migration.cleanup_failed" });
      process.exitCode = 1;
    }
  }
}

// 기능 : 치환된 세 스키마의 실물 열·타입·필수성·관계가 해당 단계의 DB와 맞아야 한다.
async function compareColumns(client, prisma, model, phase) {
  const tables = ["User","UserOAuthAccount","AuthDevice","AuthSession"];
  if (model !== "old") tables.push("AuthSessionEvent");
  const columns = await client.$queryRaw`
    SELECT c.relname AS rel,a.attname AS name,t.typname AS type,a.attnotnull AS required,
      a.atttypmod AS precision,pg_get_expr(d.adbin,d.adrelid) AS fallback
    FROM pg_catalog.pg_class c JOIN pg_catalog.pg_attribute a ON a.attrelid=c.oid
    JOIN pg_catalog.pg_type t ON t.oid=a.atttypid
    LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid=c.oid AND d.adnum=a.attnum
    WHERE c.relnamespace='public'::regnamespace AND a.attnum>0 AND NOT a.attisdropped
      AND c.relname IN ('User','UserOAuthAccount','AuthDevice','AuthSession','AuthSessionEvent')`;
  if (columns.length !== (phase === "before" ? 53 : 63)) throw Error("Physical column count");
  const newColumns = ["authCutoffOrder","lastAuthOrder","eventRevision","loginVersion"];
  for (const table of tables) {
    const fields = prisma.dmmf.datamodel.models.find(m => m.name === table).fields;
    const physical = columns.filter(c => c.rel === table &&
      (model !== "old" || !newColumns.includes(c.name)));
    const scalars = fields.filter(f => f.kind !== "object");
    if (physical.length !== scalars.length) throw Error("Client column count");
    for (const field of scalars) {
      const actual = physical.find(c => c.name === (field.dbName ?? field.name));
      const type = field.nativeType?.[0] === "Uuid" ? "uuid" :
        ({ String: "text", BigInt: "int8", Int: "int4", DateTime: "timestamptz" })[field.type] ?? field.type;
      if (actual?.type !== type || actual.required !== field.isRequired ||
          (type === "timestamptz" && (actual.precision !== 3 || field.nativeType?.[1]?.[0] !== "3")) ||
          (newColumns.includes(field.name) && ((actual.fallback === "0") !== field.hasDefaultValue ||
            (!field.hasDefaultValue && actual.fallback !== null)))) throw Error("Client column mismatch");
    }
    if (table === "AuthSession") {
      const relation = fields.find(f => f.name === "authDevice");
      if (relation.relationFromFields.join() !== (model === "final" ? "userId,authDeviceId" : "authDeviceId") ||
          relation.relationToFields.join() !== (model === "final" ? "userId,id" : "id")) throw Error("Client relation");
    }
  }
}

// 기능 : 실제 reader·writer의 동일 입력을 대조한다. 접속 오류 자체를 권한 거절로 계산하지 않는다.
async function probe(phase) {
  const url = new URL(process.env.DATABASE_URL);
  const root = fs.realpathSync(process.cwd());
  const clients = fs.realpathSync(process.env.B05_CLIENTS);
  const temp = fs.realpathSync(tmpdir());
  const pid = fs.readFileSync(join(root,"cluster","postmaster.pid"),"utf8").split(/\r?\n/);
  if (!/^oh-b02-[a-zA-Z0-9]{6}$/.test(basename(root)) ||
      !/^oh-b05-clients-[a-zA-Z0-9]{6}$/.test(basename(clients)) ||
      dirname(root) !== temp || dirname(clients) !== temp || clients !== process.env.B05_CLIENTS ||
      fs.realpathSync(pid[1]) !== join(root,"cluster") || pid[3] !== url.port) throw Error("Unexpected Client target");
  if (url.protocol !== "postgresql:" || !url.password || url.search !== "?connection_limit=1&sslmode=disable" ||
      process.env.DIRECT_URL !== process.env.DATABASE_URL || !/^\/oh_b02_[0-9a-f]{16}$/.test(url.pathname) ||
      url.hostname !== "127.0.0.1" || !url.port || url.username !== (phase === "final" ? "fixture_" + url.pathname.slice(8) : "oh_legacy")) throw Error();
  for (const model of phase === "expanded" ? ["old", "expanded"] : [phase === "final" ? "final" : "old"]) {
    const { default: { PrismaClient, Prisma } } = await import(pathToFileURL(join(process.env.B05_CLIENTS, model, "index.js")).href);
    const client = new PrismaClient({ datasourceUrl: url.href });
    const id = "00000000-0000-4000-8000-100000000001";
    try {
      const [target] = await client.$queryRaw`SELECT current_database() AS db, session_user AS role`;
      if ("/" + target.db !== url.pathname || target.role !== url.username) throw Error();
      const where = { id };
      if (phase === "frozen") {
        for (const call of [client.user.findUnique({ where }), client.user.update({ where, data: { displayName: "blocked" } })]) {
          const denied = await call.then(() => false, e => /42501|permission denied/i.test(e.message));
          if (!denied) throw Error();
        }
        continue;
      }
      await compareColumns(client,Prisma,model,phase);
      if (model === "old") {
        await client.user.update({ where, data: { displayName: "sample" } });
        // 구형 INSERT와 회전·회수 모양도 확장기까지 허용한다. 대조용 원본에 남기지 않는다.
        const rolled = new Error("fixture rollback");
        try {
          await client.$transaction(async tx => {
            const user = await tx.user.create({ data: {} });
            const device = await tx.authDevice.create({ data: {
              userId: user.id, deviceSlot: "MOBILE", deviceIdHash: "a".repeat(64),
            } });
            const session = await tx.authSession.create({ data: {
              userId: user.id, authDeviceId: device.id, refreshTokenHash: "b".repeat(64),
              expiresAt: new Date(Date.now()+60000),
            } });
            await tx.authSession.update({ where: { id: session.id }, data: { refreshTokenHash: "c".repeat(64) } });
            await tx.authSession.update({ where: { id: session.id }, data: { status: "REVOKED", revokedAt: new Date() } });
            throw rolled;
          });
        } catch (error) {
          if (error !== rolled) throw error;
        }
      }
      const u = await client.user.findUniqueOrThrow({ where, include: { oauthAccounts: true, authDevices: true, authSessions: true } });
      if (u.displayName !== "sample" || u.platformRole !== "USER" || u.oauthAccounts.length !== 1 ||
          u.authDevices.length !== 2 || u.authSessions.length !== 3) throw Error();
      const value = model === "old" ? undefined : model === "expanded" ? null : 0n;
      if (u.authCutoffOrder !== value || u.authDevices.some(d => d.lastAuthOrder !== value) ||
          u.authSessions.some(s => s.eventRevision !== value || s.loginVersion !== (model === "final" ? 0 : value))) throw Error();
      if (model === "final" && await client.authSessionEvent.count({ where: { session: { userId: id } } }) !== 3) throw Error();
    } finally { await client.$disconnect(); }
  }
}

if (process.argv[2] && !["before","expanded","frozen","final","admin","admin-browser"].includes(process.argv[2])) throw Error("Invalid phase");
if (process.argv[2] === "admin" || process.argv[2] === "admin-browser") run(true);
else if (process.argv[2]) probe(process.argv[2]).catch(() => { process.exitCode = 1; });
else run();
