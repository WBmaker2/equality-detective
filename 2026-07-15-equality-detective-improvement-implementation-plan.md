# 등호 수사대 P0·P1 개선 구현 계획

> 기준 문서: `2026-07-15-equality-detective-improvement-analysis.md`

**목표:** 모바일 콘텐츠 겹침과 긴 행동 거리를 먼저 해소하고, 오답 복기·문항 다양성·2단계 힌트·안전한 중단 흐름을 서버 없이 추가합니다.

**범위:** 분석 문서의 P0 `F-001~003`과 P1 `F-004~007`을 구현합니다. 저장 정책을 바꾸는 P2 `F-008`과 기기별 품질 검증이 필요한 `F-009`는 별도 제품 결정 전까지 제외합니다.

**구현 원칙:** 기존 정적 HTML/CSS/ES 모듈 구조, 개인정보 미수집, 브라우저 저장소 미사용, 320px 지원, 44px 터치 영역, 모션 감소 지원을 유지합니다. 모든 코드 파일은 500줄 미만으로 유지합니다.

## Task 1. P0 모바일 안전성과 행동 발견성

**대상 파일:**

- Modify: `src/ui/app-shell.js`
- Modify: `src/ui/start-screen.js`
- Modify: `src/ui/equation-board.js`
- Modify: `src/styles/layout.css`
- Modify: `src/styles/components.css`
- Modify: `src/styles/states.css`
- Modify: `tests/e2e/app.spec.mjs`

- [x] 업데이트 내역 버튼을 고정 플로팅 위치에서 푸터 유틸리티 영역으로 옮깁니다.
- [x] 320px·375px 주요 상태에서 업데이트 버튼과 다른 콘텐츠의 교차 면적이 0인지 E2E로 검증합니다.
- [x] 모바일에서 `수사 시작`을 세 활동 목록보다 먼저 배치하고 예시 카드의 세로 밀도를 낮춥니다.
- [x] 375×812에서 목적·예시·`수사 시작` 버튼이 첫 뷰포트에 함께 보이는지 검증합니다.
- [x] 도움 단계 수 모형을 모바일에서도 2열로 유지하고 `아래에서 답을 골라 보세요` 안내를 추가합니다.
- [x] P0 변경 후 단위 테스트와 관련 E2E를 실행합니다.

## Task 2. F-004 결과 화면 오답 복기

**대상 파일:**

- Create: `src/ui/missed-case-review.js`
- Modify: `src/ui/summary-screen.js`
- Modify: `src/styles/states.css`
- Modify: `tests/session.test.mjs`
- Modify: `tests/e2e/app.spec.mjs`

- [x] 오답 시도와 원래 문제를 연결해 식, 학생 선택, 좌우 계산값, 실제 관계를 만드는 순수 함수를 테스트합니다.
- [x] 결과 화면에 `다시 볼 사건` 목록을 표시합니다.
- [x] 오답 수를 `틀린 문제 N개 다시 풀기` 버튼에 반영합니다.
- [x] 정답 세션에서는 오답 목록이 나타나지 않는지 검증합니다.

## Task 3. F-005 검수된 36문항과 4세션 순환 선택

**대상 파일:**

- Create: `src/domain/problem-schema.js`
- Create: `src/domain/problems/support.js`
- Create: `src/domain/problems/core.js`
- Create: `src/domain/problems/challenge.js`
- Modify: `src/domain/problem-bank.js`
- Modify: `src/main.js`
- Modify: `tests/problem-bank.test.mjs`

- [x] 기존 18문항을 난이도별 파일로 분리하고 각 조합에 2문항씩 추가합니다.
- [x] 단계×유형 조합마다 4문항, 판단 문제는 단계별 참 2개·거짓 2개인지 검증합니다.
- [x] 기존 `PROBLEM_BANK`, `validateProblemBank`, `selectSessionProblems` 공개 API를 유지합니다.
- [x] 앱에서는 조합별 문항 덱을 순환해 네 세션 동안 같은 위치의 문항이 반복되지 않게 합니다.
- [x] 모든 피연산자·선택지·계산 결과가 0~99이고 완성된 등식이 성립하는지 전체 검증합니다.

## Task 4. F-006 두 단계 개념 힌트

**대상 파일:**

- Modify: `src/main.js`
- Modify: `src/ui/game-screen.js`
- Modify: `src/ui/equation-board.js`
- Modify: `src/styles/states.css`
- Modify: `tests/equation-board.test.mjs`
- Modify: `tests/e2e/app.spec.mjs`

- [x] 기본·도전 단계 힌트를 `각각 계산하기`와 `값 비교하기` 두 단계로 나눕니다.
- [x] 두 번째 힌트는 좌우 계산값을 나란히 보여 주되 최종 선택을 자동으로 정하지 않습니다.
- [x] 빈칸 문제는 계산할 수 없는 쪽을 `아직 계산 전`으로 안내합니다.
- [x] 열기·닫기·단계 이동 시 포커스와 힌트 상태 초기화를 검증합니다.

## Task 5. F-007 안전한 수사 중단

**대상 파일:**

- Create: `src/ui/stop-investigation-dialog.js`
- Modify: `src/main.js`
- Modify: `src/ui/app-shell.js`
- Modify: `src/ui/game-screen.js`
- Modify: `src/styles/states.css`
- Modify: `tests/e2e/app.spec.mjs`

- [x] 첫 문제에서 아직 선택·제출하지 않았다면 `수사 중단`으로 바로 시작 화면에 돌아갑니다.
- [x] 선택 또는 제출 기록이 있으면 네이티브 확인 대화상자를 엽니다.
- [x] `계속 풀기`, Escape, 바깥 클릭은 중단을 취소하고 트리거로 포커스를 돌립니다.
- [x] `수사 중단하기`를 확인하면 세션을 지우고 시작 화면으로 이동합니다.

## Task 6. 변경 이력·문서·전체 검증

**대상 파일:**

- Modify: `src/content/changelog.js`
- Modify: `README.md`
- Modify: `DESIGN.md`

- [x] 2026-07-15 개선 내역을 최신 항목으로 추가합니다.
- [x] README의 문항 수, 모바일 업데이트 버튼 위치, 새 기능 설명을 갱신합니다.
- [x] 디자인 기준에 오답 복기, 2단계 힌트, 푸터 업데이트 버튼 원칙을 반영합니다.
- [x] `npm test`, `npm run test:e2e`, `npm run check:lines`, `git diff --check`를 실행합니다.
- [x] 320px·375px·640px와 데스크톱에서 시작, 문제, 힌트, 피드백, 결과, 중단 대화상자를 시각 검증합니다.

## 완료 조건

- P0·P1 `F-001~007`이 모두 동작합니다.
- 기존 개인정보·저장 정책과 9문항 세션 흐름을 유지합니다.
- 문제 은행은 36문항이며 네 번의 연속 세션에서 각 조합 문항이 반복되지 않습니다.
- 모든 테스트와 파일 길이 검사가 통과합니다.
- 앱 변경일 2026-07-15가 업데이트 내역에 기록됩니다.
