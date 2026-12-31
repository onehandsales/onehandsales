import { rm } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, unlinkSync, writeFileSync,
} from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, resolve } from "node:path";
import { PrismaService } from "@/shared/infrastructure/prisma/prisma.service";

// 기능 : 기존 서비스와 다른 루프백 포트를 요청한다. 선점되면 새 DB 기동이 실패해야 한다.
async function freePort(): Promise<number> {
  const listener = createServer();
  return new Promise((accept, reject) => {
    listener.once("error", reject);
    listener.listen(0, "127.0.0.1", () => {
      const address = listener.address();
      listener.close(() => {
        if (!address || typeof address === "string") reject(new Error("No local port"));
        else accept(address.port);
      });
    });
  });
}

// 기능 : 개발·시험 접속 주소를 받지 않고 매번 신규 클러스터에서만 실행 권한을 준비합니다.
export async function isolatedPostgres(suite: "permissions" | "evidence" | "credentials" = "permissions") {
  const bin = process.env.B02_PG_BIN ?? "";
  if (!bin || !isAbsolute(bin)) throw new Error("B02_PG_BIN must point to PostgreSQL 17 bin");
  const port = await freePort();
  const suffix = randomBytes(8).toString("hex");
  const bootstrap = "fixture_" + suffix;
  const database = "oh_b02_" + suffix;
  const restored = "restore_" + suffix;
  const historyDb = "history_" + suffix;
  const password = randomBytes(32).toString("hex");
  const writerPassword = randomBytes(32).toString("hex");
  const cleanerPassword = randomBytes(32).toString("hex");
  const migration = suite === "credentials";
  const migrationKey = randomBytes(32).toString("hex");
  const deniedKey = randomBytes(32).toString("hex");
  const legacyKey = randomBytes(32).toString("hex");
  const parent = realpathSync(tmpdir());
  const root = mkdtempSync(join(parent, "oh-b02-"));
  const identity = lstatSync(root, { bigint: true });
  const data = join(root, "cluster");
  const clients: PrismaService[] = [];

  // 기능 : 상속한 접속 환경과 사용자 설정을 배제하고 자격·SQL을 명령행과 진단에 남기지 않습니다.
  function tool(name: string, args: string[], input = ""): string {
    const env: NodeJS.ProcessEnv = {};
    for (const key of ["SystemRoot", "WINDIR", "ComSpec", "PATH", "TEMP", "TMP", "HOME", "USERPROFILE"]) {
      if (process.env[key]) env[key] = process.env[key];
    }
    if (["psql", "pg_dump", "pg_restore"].includes(name)) {
      env.PGPASSWORD = password;
      env.PGCLIENTENCODING = "UTF8";
      env.PGCONNECT_TIMEOUT = "4";
    }
    const result = spawnSync(join(bin, name), args, {
      cwd: root, env, encoding: "utf8", timeout: 30000, windowsHide: true,
      // Windows에서 서버가 기동 도구의 표준 출력 파이프를 계속 점유하지 않게 한다.
      ...(name === "pg_ctl" ? { stdio: "ignore" as const } : { input }),
    });
    if (result.error || result.status !== 0) {
      const state = result.stderr?.match(/(?:ERROR|FATAL):\s+([A-Z0-9]{5}):/)?.[1];
      throw new Error(`Isolated ${name} failed (${state ?? result.error?.name ?? result.status})`);
    }
    return result.stdout?.trim() ?? "";
  }

  // 기능 : 새 클러스터의 무작위 관리자와 지정 포트로만 초기화 SQL을 전달합니다.
  function bootstrapSql(db: string, sql: string): string {
    return tool("psql", ["-X", "-qAtw", "-v", "ON_ERROR_STOP=1", "-v", "VERBOSITY=verbose",
      "-h", "127.0.0.1", "-p", String(port), "-U", bootstrap, "-d", db], sql);
  }

  // 기능 : 연결 한 개짜리 독립 풀로 재사용과 다른 연결의 대기를 확인합니다.
  function connect(login: string, secret: string, db: string = database): PrismaService {
    const datasourceUrl = `postgresql://${login}:${secret}@127.0.0.1:${port}/${db}?connection_limit=1&connect_timeout=4&sslmode=disable`;
    const client = new PrismaService({ datasourceUrl });
    clients.push(client);
    return client;
  }

  // 기능 : 새 클러스터 안에서만 합성 백업을 다른 빈 DB에 복원한다. 대조 전 실행자 접속은 열지 않는다.
  function backup() {
    if (suite !== "evidence" && !migration) throw new Error("Expected evidence fixture");
    const file = join(root, "sample.dump");
    const login = ["-h", "127.0.0.1", "-p", String(port), "-U", bootstrap, "-w"];
    tool("pg_dump", [...login, "-d", database, "-Fc", "-f", file]);
    // 기능 : 백업 이후 원본의 변경과 분리한 기준 시점을 새 DB로 읽는다.
    return () => {
      bootstrapSql("postgres", `CREATE DATABASE "${restored}" TEMPLATE template0;
        REVOKE ALL ON DATABASE "${restored}" FROM PUBLIC, oh_writer, oh_cleaner${migration
          ? ", oh_migrator, oh_denied, oh_legacy" : ""};`);
      tool("pg_restore", [...login, "-d", restored, "--exit-on-error", file]);
      if (migration) {
        // 복원된 ACL이 원본의 한시 호출권을 되살리지 못하게 한다. HBA는 처음부터 별도다.
        bootstrapSql(restored, `REVOKE ALL ON SCHEMA protected_api, public FROM oh_migrator, oh_legacy;
          REVOKE EXECUTE ON ALL FUNCTIONS IN SCHEMA protected_api FROM PUBLIC, oh_migrator, oh_writer, oh_cleaner;
          REVOKE ALL ON ALL TABLES IN SCHEMA public FROM oh_legacy;`);
      }
      return connect(bootstrap, password, restored);
    };
  }

  // 기능 : 이번에 만든 임시 루트와 서버만 종료·정리하고 종료 실패 시 자료를 남겨 둡니다.
  async function close(): Promise<void> {
    const disconnected = await Promise.allSettled(clients.map(client => client.$disconnect()));
    const actual = lstatSync(root,{ bigint: true });
    if (actual.dev !== identity.dev || actual.ino !== identity.ino || dirname(root) !== parent || !/^oh-b02-[a-zA-Z0-9]{6}$/.test(basename(root)) ||
        lstatSync(root).isSymbolicLink() || realpathSync(root) !== root ||
        (existsSync(data) && lstatSync(data).isSymbolicLink())) {
      throw new Error("Unexpected fixture path");
    }
    const pidFile = join(data, "postmaster.pid");
    if (existsSync(pidFile)) {
      if (lstatSync(pidFile).isSymbolicLink()) throw new Error("Unexpected server marker");
      const directory = readFileSync(pidFile, "utf8").split(/\r?\n/)[1];
      if (!directory || realpathSync(directory) !== realpathSync(data)) throw new Error("Unexpected server path");
      tool("pg_ctl", ["stop", "-D", data, "-m", "fast", "-w", "-t", "15"]);
    }
    if (existsSync(pidFile)) throw new Error("Fixture still running");
    await rm(root, { recursive: true, maxRetries: 3 });
    if (disconnected.some(result => result.status === "rejected")) throw new Error("Fixture disconnect failed");
  }

  try {
    // 1. 임시 경로에 새 데이터 디렉터리를 만들고 루프백과 일회 자격만 사용한다.
    if (!tool("postgres", ["--version"]).includes("PostgreSQL) 17.")) {
      throw new Error("Expected PostgreSQL 17");
    }
    const keyFile = join(root, "init");
    writeFileSync(keyFile, password + "\n", { mode: 0o600, flag: "wx" });
    try {
      tool("initdb", ["-D", data, "-U", bootstrap, "-A", "scram-sha-256", "--pwfile=" + keyFile,
        "--no-locale", "--encoding=UTF8", "--no-instructions"]);
    } finally {
      unlinkSync(keyFile);
    }
    // 전용 서버의 기본 DB에는 초기화 계정만 접속하고, 시험 계정은 신규 DB에만 접속한다.
    writeFileSync(join(data, "pg_hba.conf"), [
      `host postgres,${database},${restored}${migration ? "," + historyDb : ""} ${bootstrap} 127.0.0.1/32 scram-sha-256`,
      `host ${database} oh_writer,oh_cleaner 127.0.0.1/32 scram-sha-256`,
      ...(migration ? [`host ${database} oh_migrator,oh_denied,oh_legacy 127.0.0.1/32 scram-sha-256`] : []),
      ...(migration ? [`host ${database} oh_admin_reader 127.0.0.1/32 scram-sha-256`] : []),
      "host all all 0.0.0.0/0 reject", "",
    ].join("\n"));
    writeFileSync(join(data, "postgresql.auto.conf"), [
      "listen_addresses = '127.0.0.1'", "unix_socket_directories = ''", `port = ${port}`,
      "log_min_error_statement = panic", "log_statement = 'none'", "",
    ].join("\n"));
    tool("pg_ctl", ["start", "-D", data, "-w", "-t", "15", "-l", join(root, "postgres.log")]);

    // 2. 서버가 응답한 실제 경로까지 확인한 다음에만 전용 DB와 역할을 새로 만든다.
    const actual = bootstrapSql("postgres", "SHOW data_directory;");
    if (realpathSync(actual) !== realpathSync(data)) throw new Error("Unexpected fixture database");
    bootstrapSql("postgres", `CREATE DATABASE "${database}" TEMPLATE template0;`);
    const roles = readFileSync(resolve(__dirname, "../../prisma/permissions/protected-roles.sql"), "utf8");
    const transition = readFileSync(join(__dirname, "transition.sql"), "utf8");
    // 3. 정상 초기화 전에 두 스크립트를 각각 격리된 T에 넣어 표지 누락 시 거절을 확인한다.
    for (const script of [roles, transition]) {
      expect(() => bootstrapSql(database, `BEGIN;
${script}
ROLLBACK;`)).toThrow("Isolated psql failed (P7003)");
    }
    // 4. 검증한 경로의 새 DB에서만 같은 초기화 문맥을 한 번 공급한다.
    bootstrapSql(database, `BEGIN;
      SELECT pg_catalog.set_config('oh_b02.bootstrap', current_database(), true);
      ${roles}
      ${transition}
      ALTER ROLE oh_writer LOGIN PASSWORD '${writerPassword}';
      ALTER ROLE oh_cleaner LOGIN PASSWORD '${cleanerPassword}';
      COMMIT;`);

    // 5. 전이 증거·자격 이행 시험에서 실제 선행 migration과 이번 DDL을 새 DB에서 소유 역할로 재현한다.
    if (suite === "evidence" || migration) {
      const rootDir = resolve(__dirname, "../../prisma/migrations");
      const last = "20261230090000_transition_evidence";
      const entries = readdirSync(rootDir, { withFileTypes: true })
        .filter(entry => {
          if (!entry.isDirectory() || entry.name > last) return false;
          // 현재 작업 트리에만 남은 빈 디렉터리다. 다른 누락을 SQL 재현 통과로 숨기지 않는다.
          if (entry.name === "20261016010000_align_view_schema_and_add_favorites" &&
              readdirSync(join(rootDir, entry.name)).length === 0) return false;
          if (!existsSync(join(rootDir, entry.name, "migration.sql"))) throw new Error("Missing migration SQL");
          return true;
        })
        .map(entry => entry.name).sort();
      if (entries.length !== 76 || entries.at(-1) !== last) throw new Error("Missing evidence migration");
      const history = entries.map(name => readFileSync(join(rootDir, name, "migration.sql"), "utf8"));
      bootstrapSql(database, `GRANT USAGE, CREATE ON SCHEMA public TO oh_ddl;
        GRANT CREATE, TEMPORARY ON DATABASE :"DBNAME" TO oh_ddl;
        SET ROLE oh_ddl;
        ${history.slice(0, -1).join("\n")}
        RESET ROLE;`);
      // 기본 권한이 표나 함수에 따로 남아도 전체 이행이 취소돼야 한다. 시험용 설정만 원복한다.
      for (const grant of ["SELECT, TRUNCATE ON TABLES", "EXECUTE ON FUNCTIONS"]) {
        expect(() => bootstrapSql(database, `SET ROLE oh_ddl;
          ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT ${grant} TO oh_writer;
          ${history.at(-1)}`)).toThrow("Isolated psql failed (P7047)");
        expect(bootstrapSql(database, `SET ROLE oh_ddl;
          ALTER DEFAULT PRIVILEGES IN SCHEMA public REVOKE ${grant} FROM oh_writer;
          SELECT to_regclass('public."TransitionEvidence"') IS NULL;`)).toBe("t");
      }
      bootstrapSql(database, `SET ROLE oh_ddl;
        ${history.at(-1)}
        RESET ROLE;
        REVOKE CREATE, TEMPORARY ON DATABASE :"DBNAME" FROM oh_ddl;
        REVOKE CREATE ON SCHEMA public FROM oh_ddl;`);
      if (migration) {
        bootstrapSql(database, `BEGIN;
          CREATE ROLE oh_migrator NOINHERIT LOGIN PASSWORD '${migrationKey}';
          CREATE ROLE oh_denied NOINHERIT LOGIN PASSWORD '${deniedKey}';
          CREATE ROLE oh_legacy NOINHERIT LOGIN PASSWORD '${legacyKey}';
          GRANT CONNECT ON DATABASE :"DBNAME" TO oh_migrator, oh_denied, oh_legacy;
          GRANT USAGE ON SCHEMA public TO oh_legacy;
          GRANT SELECT, INSERT, UPDATE ON public."User", public."UserOAuthAccount",
            public."AuthDevice", public."AuthSession" TO oh_legacy;
          COMMIT;`);
      } else {
        const fixture = readFileSync(join(__dirname, "evidence.sql"), "utf8");
        expect(() => bootstrapSql(database, `BEGIN;\n${fixture}\nROLLBACK;`)).toThrow("Isolated psql failed (P7003)");
        bootstrapSql(database, `BEGIN;
          SELECT pg_catalog.set_config('oh_b02.bootstrap', current_database(), true);
          ${fixture}
          COMMIT;`);
      }
    }

    // 6. 관찰, 잠금, 변경, 정리 계정을 나눈다. 외부 주소를 대체 경로로 사용하지 않는다.
    // 기능 : 신뢰한 격리 스크립트에만 초기화 표지를 제공하고 DB·역할·경로를 매번 대조한다.
    function stage(file: "expand" | "freeze" | "finish" | "faults") {
      if (!migration || bootstrapSql(database,
        "SELECT current_database() || ':' || current_user || ':' || inet_server_port()") !==
        `${database}:${bootstrap}:${port}`) throw new Error("Unexpected migration target");
      const sql = (file === "freeze" ? ["freeze", "baseline"] : [file])
        .map(part => readFileSync(join(__dirname, "../credentials", part + ".sql"), "utf8")).join("\n");
      return bootstrapSql(database, `BEGIN;
        SELECT set_config('oh_b02.bootstrap', current_database(), true);
        ${sql}
        COMMIT;`);
    }

    // 기능 : 원본에만 일회 로그인을 열고 Client별 접속 주소는 자식 환경으로만 전달한다.
    function credentials() {
      if (!migration) throw new Error("Expected migration fixture");
      return {
        caller: connect("oh_migrator", migrationKey), denied: connect("oh_denied", deniedKey),
        // 기능 : F 이후 신규 시험 DB에서만 관리자 확인에 필요한 열을 읽는 독립 연결을 만든다.
        adminReader() {
          if (bootstrapSql(database, "SELECT current_database() FROM pg_roles WHERE rolname='oh_migrator' AND NOT rolcanlogin") !== database) {
            throw Error("Expected closed migration");
          }
          const key = randomBytes(32).toString("hex");
          bootstrapSql(database, `BEGIN;
            CREATE ROLE oh_admin_reader LOGIN NOINHERIT PASSWORD '${key}';
            GRANT CONNECT ON DATABASE :"DBNAME" TO oh_admin_reader;
            GRANT USAGE ON SCHEMA public TO oh_admin_reader;
            GRANT SELECT (id,status,"deletedAt","platformRole","displayName",email,"timeZone","preferredLocale","countryCode","defaultCurrencyCode")
              ON public."User" TO oh_admin_reader;
            GRANT SELECT (id,"userId","createdAt","providerUserId") ON public."UserOAuthAccount" TO oh_admin_reader;
            GRANT SELECT (id,"userId",status,"replacedAt","revokedAt") ON public."AuthDevice" TO oh_admin_reader;
            GRANT SELECT (id,"userId","authDeviceId","loginVersion",status,"revokedAt","expiresAt")
              ON public."AuthSession" TO oh_admin_reader;
            COMMIT;`);
          return connect("oh_admin_reader", key);
        },
        legacy: connect("oh_legacy", legacyKey), stage,
        restoredCaller: () => connect("oh_migrator", migrationKey, restored),
        // 기능 : 이력 공백을 기억한 로컬 작업 트리에서만 부분 적용 경계도 검산한다.
        verifyHistory() {
          const prisma = resolve(__dirname, "../../prisma");
          const source = join(prisma, "migrations");
          const empty = "20261016010000_align_view_schema_and_add_favorites";
          if (!existsSync(join(source, empty))) return "absent";
          const destination = join(root, "migrations");
          mkdirSync(destination);
          copyFileSync(join(prisma, "schema.prisma"), join(root, "schema.prisma"));
          copyFileSync(join(source, "migration_lock.toml"), join(destination, "migration_lock.toml"));
          for (const entry of readdirSync(source, { withFileTypes: true })) {
            if (!entry.isDirectory()) continue;
            mkdirSync(join(destination, entry.name));
            if (entry.name !== empty) copyFileSync(join(source, entry.name, "migration.sql"),
              join(destination, entry.name, "migration.sql"));
          }
          bootstrapSql("postgres", `CREATE DATABASE "${historyDb}" TEMPLATE template0;
            REVOKE ALL ON DATABASE "${historyDb}" FROM PUBLIC;`);
          const url = `postgresql://${bootstrap}:${password}@127.0.0.1:${port}/${historyDb}?sslmode=disable`;
          const result = spawnSync(process.execPath, [resolve(__dirname, "../../node_modules/prisma/build/index.js"),
            "migrate", "deploy", "--schema", "schema.prisma"], {
            cwd: root, encoding: "utf8", windowsHide: true, timeout: 30000,
            env: { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, DATABASE_URL: url, DIRECT_URL: url,
              TEMP: process.env.TEMP, TMP: process.env.TMP, CHECKPOINT_DISABLE: "1" },
          });
          if (!result.status || !result.stderr.includes("P3015") ||
              bootstrapSql(historyDb, "SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL") !== "72") {
            throw Error("Unexpected migration history boundary");
          }
          return "P3015";
        },
        // 기능 : 확인한 원본 DB에만 단계별 허용 로그인으로 독립 Client를 연결한다.
        probe(phase: "before" | "expanded" | "frozen" | "final") {
          const old = phase !== "final";
          const url = `postgresql://${old ? "oh_legacy" : bootstrap}:${old ? legacyKey : password}@127.0.0.1:${port}/${database}?connection_limit=1&sslmode=disable`;
          const result = spawnSync(process.execPath, [join(__dirname, "../credentials/isolated-clients.mjs"), phase], {
            cwd: root, windowsHide: true, timeout: 20000, encoding: "utf8",
            env: { SystemRoot: process.env.SystemRoot, PATH: process.env.PATH, TEMP: process.env.TEMP, TMP: process.env.TMP,
              B05_CLIENTS: process.env.B05_CLIENTS,
              DATABASE_URL: url, DIRECT_URL: url },
          });
          if (result.status !== 0) throw new Error("Isolated Client check failed: " + phase);
        },
      };
    }

    return {
      credentials,
      admin: connect(bootstrap, password), locker: connect(bootstrap, password),
      writer: connect("oh_writer", writerPassword), cleaner: connect("oh_cleaner", cleanerPassword),
      secondWriter: connect("oh_writer", writerPassword), backup, close,
    };
  } catch (error) {
    try { await close(); }
    catch (cleanup) { throw new AggregateError([error, cleanup], "Fixture startup and cleanup failed"); }
    throw error;
  }
}
