# 등호 수사대 P2 교실 기능 구현 계획

> 기준 문서: `2026-07-15-equality-detective-improvement-analysis.md`

**목표:** 개인정보를 수집하지 않는 원칙을 유지하면서 새로고침 복원, 프로젝터용 수업 모드, 선택형 한국어 읽어 주기를 추가합니다.

**구현 순서:** 탭 단위 이어하기 → 수업 모드 → 읽어 주기

**공통 원칙:** 서버·로그인·외부 요청을 추가하지 않습니다. 이름·학급·장기 성적은 저장하지 않으며, 모든 기능은 브라우저 안에서만 동작합니다. 기존 320px 지원, 키보드 접근성, 모션 감소, 파일당 500줄 제한을 유지합니다.

## Task 1. 탭 단위 이어하기

**대상 파일:**

- Create: `src/domain/progress-storage.js`
- Modify: `src/domain/problem-bank.js`
- Modify: `src/main.js`
- Modify: `src/ui/app-shell.js`
- Create: `tests/progress-storage.test.mjs`
- Modify: `tests/e2e/app.spec.mjs`

- [x] 현재 화면, 문제 ID, 선택 답, 제출 기록, 힌트 단계와 문항 순환 상태만 `sessionStorage`에 저장합니다.
- [x] 저장 데이터의 버전·문제 ID·상태 전이를 검증하고 손상된 데이터는 즉시 지웁니다.
- [x] 새로고침하면 같은 탭에서 문제·결과 화면과 포커스를 복원합니다.
- [x] 처음 화면으로 돌아가면 학습 진행 기록을 지우되 UI 설정은 유지합니다.
- [x] 저장소 접근이 차단된 환경에서는 저장 없이 앱이 정상 동작합니다.

## Task 2. 수업 모드

**대상 파일:**

- Modify: `src/main.js`
- Modify: `src/ui/app-shell.js`
- Modify: `src/ui/game-screen.js`
- Modify: `src/styles/improvements.css`
- Create: `tests/classroom-mode.test.mjs`
- Create/Modify: `tests/e2e/p2-features.spec.mjs`

- [x] 헤더에 44px 이상의 `수업 모드` 토글을 추가하고 상태를 `aria-pressed`로 알립니다.
- [x] 수업 모드에서는 본문·등식·선택지·주요 버튼을 프로젝터용으로 확대합니다.
- [x] 수업 모드에서 시작한 새 세션은 검수된 고정 문제 순서를 사용합니다.
- [x] 모드를 끄면 일반 크기와 순환 문제 선택으로 돌아갑니다.
- [x] 모바일에서도 가로 스크롤이나 잘림이 생기지 않는지 검증합니다.

## Task 3. 문제·피드백 읽어 주기

**대상 파일:**

- Create: `src/ui/speech-reader.js`
- Modify: `src/main.js`
- Modify: `src/ui/game-screen.js`
- Modify: `src/styles/improvements.css`
- Create: `tests/speech-reader.test.mjs`
- Create/Modify: `tests/e2e/p2-features.spec.mjs`

- [x] 문제의 단계·유형·등식을 자연스러운 한국어 문장으로 만듭니다.
- [x] 피드백은 정오, 좌우 계산값, 실제 관계와 정답을 읽습니다.
- [x] 학생이 버튼을 눌렀을 때만 브라우저 음성 합성을 실행합니다.
- [x] 다시 누르면 이전 발화를 취소하고 새 문장을 한 번만 읽습니다.
- [x] 음성 합성을 지원하지 않는 브라우저에서는 비활성 버튼과 안내를 제공합니다.

## Task 4. 정책 안내·변경 이력·전체 검증

**대상 파일:**

- Modify: `src/content/changelog.js`
- Modify: `README.md`
- Modify: `DESIGN.md`
- Modify: `2026-07-15-equality-detective-improvement-analysis.md`

- [x] 화면과 README의 저장 안내를 `탭에 진행 중 기록만 임시 저장`으로 변경합니다.
- [x] 2026-07-15 업데이트 내역에 P2 기능을 추가합니다.
- [x] 분석 문서의 P2 항목에 구현 완료 상태와 실제 정책을 기록합니다.
- [x] 단위 테스트, E2E, 파일 길이, diff 공백 검사를 모두 통과합니다.
- [x] 375px 일반 모드와 1280px 수업 모드에서 시작·문제·읽기·복원·결과 화면을 시각 검증합니다.

## 완료 조건

- 새로고침 뒤 동일한 문제와 선택·제출 상태가 복원됩니다.
- 수업 모드의 크기와 고정 순서가 키보드·모바일에서도 안전합니다.
- 문제와 피드백을 사용자 요청으로만 한국어로 읽습니다.
- 서버, 계정, 개인정보, 외부 요청은 추가되지 않습니다.
- 앱의 저장 정책과 업데이트 내역이 실제 동작과 일치합니다.
