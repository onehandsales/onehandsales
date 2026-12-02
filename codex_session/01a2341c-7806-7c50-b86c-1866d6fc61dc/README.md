# OneHandSales Codex 세션 이전

Windows의 실제 대화 기록과 해당 세션의 연결 DB를 복사한 이전용 백업이다. 요약만 저장한 파일이 아니다. 원본 세션·프로젝트 파일·Git 커밋·인증 설정은 변경하지 않았다. 맥북에서 실제 복원·로그인·resume은 아직 실행하지 않았다.

## 백업 기준

- 세션 ID: `01a2341c-7806-7c50-b86c-1866d6fc61dc`
- 복사 시각: 2026-12-02 17:51:43 KST / 08:51:43 UTC
- Windows 프로젝트: `D:\workspace_repository\onehandsales`
- Mac 권장 프로젝트: `~/projects/onehandsales`
- 브랜치: `main`
- 기준 커밋: `3dc8a73f5342f8e6d84427ea51806b0f4154c7ea`
- 백업 전 미커밋 변경: 없음. 백업 폴더만 새로 만들었고 commit/push는 하지 않았다.
- 설치된 CLI: `codex-cli 0.172.0`; 세션 생성 메타데이터의 CLI: `0.169.1`.
- 저장 형식: `paginated`. 대화 JSONL과 페이지별 기록 DB를 함께 보존했다.
- 로컬 `origin/main` 기준 커밋: `60a91a992f12a7db61f3066d5aab4b9aba5634c3`. 로컬 main이 15커밋 앞서 있다. 이번에는 fetch하지 않았으므로 실제 원격의 최신 상태라는 뜻은 아니다.

진행 중인 대화의 특정 시점 사본이다. 복사 이후의 이 안내 작성 과정·최종 답변·앞으로의 대화는 포함하지 않는다. 이후 Windows에서 추가 작업하면 새 시점의 백업이 필요하다.

## 들어 있는 파일

| 파일 | 용도 |
| --- | --- |
| `codex-home.tar.gz` | 원본 rollout 6,175줄, 해당 세션만 추출한 `state_5.sqlite`·`thread_history_1.sqlite`, 해당 세션의 history/index 행 |
| `project-commits.bundle` | 원격 추적 기준 이후 로컬 15커밋. 프로젝트 상태를 동일하게 맞추는 증분 Git 묶음 |
| `manifest.json` | 원본 위치·버전·기준 커밋·복사 시점·행 수·파일별 SHA-256·제외 범위 |
| `restore_mac.py` | 해시·DB·세션 소속을 확인하고 새로운 전용 Codex 폴더에 복원하는 도구 |
| `README.md` | 이 복원 안내 |

DB는 원본을 읽기 전용으로 열고 해당 세션 행과 스키마를 메모리에서 새로 구성했다. 다른 대화의 행이나 삭제된 행의 빈 페이지를 통째로 복사하지 않았다. 연결 부모·자식 세션과 외부 첨부 레코드는 0개였고, 조회한 이미지 데이터는 대화 안에 포함되어 있다. 기록 DB의 36개 turn과 2,061개 item도 포함했다.

`auth.json`, `config.toml`, secrets, 로그인 토큰, MCP 자격증명, 다른 세션은 포함하지 않았다. 현재 auth/config의 비밀값과 평문 자격증명 패턴을 대화·선택 DB 행·새 Git blob 179개에 대조하여 일치가 없음을 확인했다. 암호화된 reasoning 데이터와 이미지의 내부 내용은 평문 검사 대상이 아니며 원본 그대로 보존했다. 대화·코드·도구 출력 자체는 들어 있으므로 백업은 개인 파일로 전달한다. Git에 자동 추가하거나 push하지 않는다.

## 맥북에서 진행할 순서

### 1. 이 폴더 전체를 맥북으로 복사

AirDrop·USB 등의 방법으로 폴더 전체를 예를 들어 아래 위치로 옮긴다. 파일명을 바꾸지 않는다.

```sh
~/Downloads/01a2341c-7806-7c50-b86c-1866d6fc61dc
```

이후 명령은 macOS 터미널에서 실행한다. `BACKUP`은 실제 복사 위치에 맞춘다.

```sh
BACKUP="$HOME/Downloads/01a2341c-7806-7c50-b86c-1866d6fc61dc"
```

### 2. 프로젝트 코드를 같은 커밋으로 준비

이미 맥북에 프로젝트가 있다면 기존 변경을 먼저 보존하고 그 경로를 사용한다. 아래 clone은 해당 폴더가 없는 경우에만 실행한다. GitHub 접근 인증은 맥북에서 별도로 준비한다.

```sh
mkdir -p "$HOME/projects"
git clone https://github.com/onehandsales/onehandsales.git "$HOME/projects/onehandsales"
```

증분 묶음은 기준 커밋 `60a91a99...`가 저장소에 있어야 한다. `verify`가 통과한 경우에만 다음 줄을 진행한다. 실패하면 전체 Git 백업이 추가로 필요하며 임의로 다른 커밋에서 계속하지 않는다.

```sh
git -C "$HOME/projects/onehandsales" bundle verify "$BACKUP/project-commits.bundle"
git -C "$HOME/projects/onehandsales" fetch "$BACKUP/project-commits.bundle" main
git -C "$HOME/projects/onehandsales" switch -c resume-onehandsales-20261202 3dc8a73f5342f8e6d84427ea51806b0f4154c7ea
git -C "$HOME/projects/onehandsales" rev-parse HEAD
```

이미 정확한 커밋을 사용하고 있으면 fetch/switch는 생략한다. 새 브랜치 이름이 이미 존재하면 덮어쓰지 말고 다른 새 이름을 사용한다. 이 단계는 원격 push를 하지 않는다.

`.env`, 설치된 의존성, 무시된 파일, 실행 중인 서버·탭·브라우저 목 데이터는 Git 묶음에 없다. 프로젝트 환경은 맥북에서 별도로 준비해야 한다.

### 3. Codex와 Python 준비 후 세션 복원

Node/npm 및 Python 3.11 이상이 필요하다. 설치된 Codex 버전을 먼저 확인한다. 이 백업에서 확인한 CLI와 맞추려면 아래 버전을 설치한다.

```sh
npm install -g @openai/codex@0.172.0
codex --version
python3 --version
python3 -B "$BACKUP/restore_mac.py" --verify-only
python3 -B "$BACKUP/restore_mac.py" --project "$HOME/projects/onehandsales"
```

기본 복원 위치는 `~/.codex-onehandsales-01a2341c`이다. 기존 `~/.codex`를 덮어쓰지 않는다. 대상 폴더가 이미 있으면 도구는 중단한다. 재시도 시 원인을 확인하고 필요하면 `--codex-home "$HOME/.codex-onehandsales-01a2341c-second"`처럼 새 경로를 지정한다. 진행 중인 기존 폴더를 삭제하지 않는다.

원본 rollout의 Windows 경로는 과거 기록으로 보존한다. 기록 DB의 바이트 위치를 깨뜨리지 않기 위해 JSONL을 일괄 치환하지 않는다. 복원된 DB의 현재 작업 경로·rollout 위치만 Mac 경로로 조정하고, 재개 명령의 `-C`로 프로젝트를 지정한다.

### 4. 같은 계정으로 로그인하고 재개

기본 복원 위치를 사용했다면 다음을 실행한다.

```sh
CODEX_HOME="$HOME/.codex-onehandsales-01a2341c" codex login
CODEX_HOME="$HOME/.codex-onehandsales-01a2341c" codex resume 01a2341c-7806-7c50-b86c-1866d6fc61dc -C "$HOME/projects/onehandsales"
```

별도 `--codex-home`을 지정했다면 위 두 명령에도 같은 경로를 사용한다. 이 접두어를 빼면 기본 저장소를 조회하므로 이전한 세션을 찾지 못할 수 있다. `resume <SESSION_ID>`와 `-C`는 설치된 CLI 도움말에서 확인했고, 세션 재개 기능은 [공식 명령 문서](https://learn.chatgpt.com/docs/developer-commands?surface=cli#codex-resume)에도 설명되어 있다. 폴더·SQLite 복사는 이번 로컬 자료 구조에 맞춘 이전 절차이며 공식적인 기기 간 이전 도구로 검증된 것은 아니다.

원본과 같은 계정으로 로그인한다. 계정 연결 정보는 기록에 남지만 인증 토큰은 옮기지 않았다. 전용 저장소에는 MCP/플러그인 설정과 자격증명을 복사하지 않았으므로 Gummble 등 필요한 도구는 맥북에서 별도로 연결한다. 과거 도구 이름이 대화에 남아 있다고 현재 도구가 연결된 것은 아니다.

열린 뒤 다음 문장을 보내 환경을 먼저 재확인한다.

> 맥북으로 이전한 세션이야. 현재 프로젝트는 ~/projects/onehandsales이고 기준 커밋은 3dc8a73f5342f8e6d84427ea51806b0f4154c7ea야. AGENT와 TODO/BONSAI_PARITY/EXECUTION_PLAN.md, G07 최신 결과를 다시 확인해. 과거 Windows 경로는 현재 Mac 경로에 대응해서 읽고, 아직 제품 코드를 수정하거나 G08을 시작하지 마. 현재 도구·Git·Node/pnpm 환경과 다음 작업 범위를 먼저 알려줘.

## 이어갈 업무와 확인 한계

현재 G07 공개 청구서 생성기의 보완과 추가 검토가 로컬 커밋으로 남아 있다. 다음 구현 후보는 **B06/G08 도움말·기사·문의**이며 아직 착수 승인을 받은 것은 아니다. 최신 판단은 `TODO/BONSAI_PARITY/EXECUTION_PLAN.md`와 `TODO/BONSAI_FE_MOCK_PLAN/RESULTS/G07_RESULT.md`를 읽는다.

브라우저·시각·파일 수신/Office·사용자 직접 검수의 기존 대기는 그대로 유지한다. 구현·자동 검증 이후 실제 브라우저 검증을 모아 진행하고, 사용자 직접 검수·보완·재확인 이후 요구사항→기능→DB→API 설계로 넘어간다. 이번 이전 준비는 제품 검증이나 G08 구현을 수행한 것이 아니다.

Windows에서 확인한 범위는 원본 JSONL의 완전한 행과 바이트 보존, 세션 소속, SQLite 무결성·참조·기록 offset, SHA-256, Git bundle verify, 복원 도구의 메모리 검증이다. Mac의 실제 로그인·화면 표시·resume 성공은 맥북에서 확인해야 한다. 실제 백업 파일과 검증 결과는 manifest 및 현재 도구 출력으로 구분한다.
