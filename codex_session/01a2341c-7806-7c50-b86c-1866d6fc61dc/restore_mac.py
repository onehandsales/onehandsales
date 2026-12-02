#!/usr/bin/env python3
"""한 세션의 백업을 검증하고 비어 있는 전용 Codex 저장소에 복원한다."""

import argparse
import hashlib
import io
import json
from pathlib import Path
import re
import shlex
import sqlite3
import subprocess
import tarfile


def digest(data):
    """백업 바이트의 무결성 확인값을 계산한다."""
    return hashlib.sha256(data).hexdigest()


def load_backup(folder):
    """허용된 파일만 메모리로 읽고 해시와 세션 소속을 확인한다."""
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    sid = manifest["session_id"]
    if not re.fullmatch(r"[0-9a-f-]{36}", sid):
        raise ValueError("Invalid session ID")
    rollout = manifest["rollout_relative_path"]
    if not re.fullmatch(r"sessions/\d{4}/\d{2}/\d{2}/rollout-[^/]+\.jsonl", rollout):
        raise ValueError("Invalid rollout path")
    allowed = {rollout, "state_5.sqlite", "thread_history_1.sqlite",
               "history.jsonl", "session_index.jsonl"}
    if set(manifest["payloads"]) != allowed:
        raise ValueError("Unexpected backup payload list")
    for name, expected in manifest["artifacts"].items():
        if Path(name).name != name or "\\" in name:
            raise ValueError("Invalid artifact name")
        data = (folder / name).read_bytes()
        if len(data) != expected["bytes"] or digest(data) != expected["sha256"]:
            raise ValueError("Artifact checksum mismatch: " + name)
    payloads = {}
    with tarfile.open(folder / "codex-home.tar.gz", "r:gz") as archive:
        for member in archive.getmembers():
            if not member.isfile() or member.name not in allowed or member.name in payloads:
                raise ValueError("Unexpected, linked or duplicate archive member")
            expected = manifest["payloads"][member.name]
            if member.size != expected["bytes"]:
                raise ValueError("Payload size mismatch")
            with archive.extractfile(member) as source:
                data = source.read()
            if digest(data) != expected["sha256"]:
                raise ValueError("Payload checksum mismatch: " + member.name)
            payloads[member.name] = data
    if set(payloads) != allowed:
        raise ValueError("Missing payload")
    if json.loads(payloads[rollout].split(b"\n", 1)[0])["payload"]["id"] != sid:
        raise ValueError("Rollout session mismatch")
    for name, key in [("history.jsonl", "session_id"), ("session_index.jsonl", "id")]:
        for line in payloads[name].splitlines():
            if json.loads(line)[key] != sid:
                raise ValueError("Unrelated session in " + name)
    return manifest, payloads


def prepare_databases(manifest, payloads, target, project):
    """원본 바이트 위치를 보존하면서 복원용 DB의 현재 경로만 바꾼다."""
    if not hasattr(sqlite3.Connection, "deserialize"):
        raise RuntimeError("Use Python 3.11+ with SQLite deserialize support")
    sid = manifest["session_id"]
    for name in ["state_5.sqlite", "thread_history_1.sqlite"]:
        database = sqlite3.connect(":memory:")
        try:
            database.deserialize(payloads[name])
            if database.execute("PRAGMA integrity_check").fetchone()[0] != "ok":
                raise ValueError("Invalid database: " + name)
            if database.execute("PRAGMA foreign_key_check").fetchall():
                raise ValueError("Broken database references: " + name)
            if name == "state_5.sqlite":
                rows = database.execute("SELECT id FROM threads").fetchall()
                if rows != [(sid,)]:
                    raise ValueError("Unexpected thread set")
                for table in ["remote_control_enrollments", "external_agent_config_imports",
                              "projects", "project_roots", "thread_spawn_edges", "thread_attachments"]:
                    if database.execute("SELECT count(*) FROM " + table).fetchone()[0]:
                        raise ValueError("Unexpected linked state: " + table)
                database.execute("UPDATE threads SET cwd=?, rollout_path=? WHERE id=?",
                                 (str(project), str(target / manifest["rollout_relative_path"]), sid))
                database.commit()
                payloads[name] = database.serialize()
            else:
                for table in ["thread_turns", "thread_items", "thread_history_projection_state",
                              "thread_realtime_items"]:
                    if database.execute("SELECT count(*) FROM " + table + " WHERE thread_id != ?", (sid,)).fetchone()[0]:
                        raise ValueError("Unrelated history: " + table)
                offset, ordinal = database.execute(
                    "SELECT next_rollout_byte_offset, next_rollout_ordinal "
                    "FROM thread_history_projection_state WHERE thread_id=?", (sid,)).fetchone()
                raw = payloads[manifest["rollout_relative_path"]]
                if offset > len(raw) or ordinal > raw.count(b"\n") or (offset and raw[offset - 1:offset] != b"\n"):
                    raise ValueError("History projection extends beyond rollout snapshot")
        finally:
            database.close()


def main():
    """기존 세션이나 프로젝트를 덮어쓰지 않고 복원 명령을 안내한다."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", default="~/projects/onehandsales")
    parser.add_argument("--codex-home", default="~/.codex-onehandsales-01a2341c")
    parser.add_argument("--verify-only", action="store_true")
    args = parser.parse_args()
    folder = Path(__file__).resolve().parent
    manifest, payloads = load_backup(folder)
    target = Path(args.codex_home).expanduser().resolve()
    project = Path(args.project).expanduser().resolve()
    prepare_databases(manifest, payloads, target, project)
    if args.verify_only:
        print("PASS: archive, artifact hashes, database integrity, session isolation, history offsets and path conversion (memory only)")
        print("Mac CLI resume has not been executed by this check.")
        return
    if target.exists():
        raise SystemExit("Destination already exists; refusing overwrite: " + str(target))
    actual = subprocess.check_output(["git", "-C", str(project), "rev-parse", "HEAD"], text=True).strip()
    if actual != manifest["head"]:
        raise SystemExit("Project HEAD differs from backup. Follow README.md before restoring.")
    for options in [("diff", "--quiet"), ("diff", "--cached", "--quiet")]:
        if subprocess.run(["git", "-C", str(project), *options]).returncode:
            raise SystemExit("Project has tracked changes. Preserve them before switching to the backup state.")
    target.mkdir(parents=True, mode=0o700, exist_ok=False)
    for name, data in payloads.items():
        destination = target / name
        destination.parent.mkdir(parents=True, mode=0o700, exist_ok=True)
        with destination.open("xb") as output:
            output.write(data)
        destination.chmod(0o600)
    prefix = "CODEX_HOME=" + shlex.quote(str(target)) + " codex "
    print("Restored to: " + str(target))
    print("Log in on the Mac with the same account:")
    print(prefix + "login")
    print("Then resume:")
    print(prefix + "resume " + manifest["session_id"] + " -C " + shlex.quote(str(project)))


if __name__ == "__main__":
    main()
