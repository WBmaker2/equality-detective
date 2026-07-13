# 등호 수사대 MVP Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 초등 3~4학년 학생이 등호를 ‘답을 쓰는 표시’가 아니라 양쪽 값이 같다는 관계로 이해하도록 돕는, 서버 없는 9문항 학습 웹앱을 구현합니다.

**Architecture:** 새 독립 저장소 `equality-detective`에 정적 HTML, CSS, ES 모듈만 사용합니다. 계산·문제 은행·학습 세션은 DOM과 분리된 순수 함수로 만들고 Node 내장 테스트로 검증합니다. 화면은 작은 마크업 모듈로 나누며 전체 학습 흐름은 Playwright로 검증합니다.

**Tech Stack:** Semantic HTML5, CSS3, JavaScript ES2022 modules, Node.js built-in test runner, Playwright, Python `http.server`

## 1. 구현 원칙

- 구현 대상 저장소: `/Users/kimhongnyeon/Dev/codex/equality-detective`
- 현재 `vibecoding-lab` 저장소에는 이 계획 문서만 둡니다.
- 구현 승인 전에는 새 저장소 생성, 패키지 설치, 코드 작성, 배포를 하지 않습니다.
- 서버, 로그인, 데이터베이스, 외부 API, 분석 도구, 개인정보 수집을 사용하지 않습니다.
- 런타임 CDN에 의존하지 않고 정적 파일만으로 실행합니다.
- 모든 코드 파일은 500줄 미만으로 유지하고, 400줄을 넘으면 기능별 분리를 검토합니다.
- 모바일 320px 이상, 태블릿, 데스크톱에서 사용할 수 있어야 합니다.
- 키보드만으로 시작, 답 선택, 제출, 다음 문제, 결과 확인이 가능해야 합니다.
- 클릭·터치 대상은 최소 44×44px로 만듭니다.
- 화면 오른쪽 아래에 작은 `업데이트 내역` 버튼을 항상 제공하고, 개선할 때마다 날짜와 요약을 최신순으로 추가합니다.
- 도메인 로직은 실패 테스트 작성 → 최소 구현 → 전체 테스트 순서를 지킵니다. UI는 시맨틱 마크업을 구현한 뒤 Task 6의 Playwright 회귀 테스트와 수동 접근성 검사로 검증합니다.

## 2. 제품 범위

### 교육과정과 학습 목표

- 관련 성취기준: `[4수02-03] 등호를 사용하여 크기가 같은 두 양의 관계를 식으로 나타낼 수 있다.`
- 핵심 오개념: 등호를 ‘왼쪽 계산의 답이 오른쪽에 나온다’는 방향성 기호로 보는 생각
- 수업 후 학생이 할 수 있어야 하는 행동:
  1. 식의 양쪽을 각각 계산합니다.
  2. 양쪽 값이 같은지 비교합니다.
  3. 빈칸이나 잘못된 수를 동치 관계에 맞게 고칩니다.
  4. `왼쪽 값 = 오른쪽 값` 또는 `왼쪽 값 ≠ 오른쪽 값`으로 판단 이유를 확인합니다.

### 학습 흐름

1. 시작 화면에서 두 개의 짧은 예시로 등호의 의미를 익힙니다.
2. `수사 시작`을 누릅니다.
3. 도움 단계 3문항, 기본 단계 3문항, 도전 단계 3문항을 풉니다.
4. 각 단계에는 참·거짓, 빈칸 채우기, 틀린 식 고치기가 한 번씩 포함됩니다.
5. 답을 제출하면 양쪽 계산값과 판단 이유가 즉시 나타납니다.
6. 9문항 후 활동 유형별 결과를 확인합니다.
7. 오답이 있으면 `틀린 문제 다시 풀기`, 없으면 `처음부터 다시 하기`를 선택합니다.

### 문제 유형

| 내부 값 | 학생 화면 이름 | 학생 행동 | 정답 형식 |
|---|---|---|---|
| `judge` | 같을까요? | 식이 참인지 거짓인지 판단 | 불리언 |
| `fill` | 빈칸을 채워요 | 세 개의 수 중 빈칸에 맞는 수 선택 | 수 |
| `repair` | 틀린 식을 고쳐요 | 강조된 잘못된 수를 올바른 수로 교체 | 수 |

### 난이도

| 내부 값 | 학생 화면 이름 | 수 범위와 식 | 힌트 |
|---|---|---|---|
| `support` | 도움 | 0~20, 한쪽에 연산 하나 | 수 모형 자동 표시 |
| `core` | 기본 | 0~60, 양쪽에 연산 가능 | 요청 시 계산 순서 표시 |
| `challenge` | 도전 | 0~99, 뺄셈과 비전형 등호 위치 포함 | 요청 시 계산 순서 표시 |

### 완료 조건

- 정확히 9문항으로 한 세션을 끝낼 수 있습니다.
- 세 문제 유형과 세 난이도가 각각 정확히 3회 등장합니다.
- 모든 피드백에 정오, 왼쪽 값, 오른쪽 값, 등호의 의미가 나타납니다.
- 같은 문제에서 제출을 반복해도 점수가 두 번 기록되지 않습니다.
- 오답만 다시 푸는 흐름이 동작합니다.
- 새로고침하면 초기 화면으로 돌아가며 API·동적 서버 요청 없이 동작합니다.
- 375×812 화면과 200% 확대에서 가로 스크롤이 생기지 않습니다.
- 단위 테스트 14개 이상과 브라우저 흐름 테스트 5개 이상이 통과합니다.
- 모든 코드 파일이 500줄 미만입니다.

### MVP에서 제외

- 로그인, 교사 대시보드, 학급 코드, 클라우드 저장
- 자유 입력 수식 파서, 문제 자동 생성, AI 해설
- 곱셈·나눗셈, 음수, 분수, 소수, 괄호, 혼합 계산
- 타이머, 랭킹, 배지, 음성 녹음, 학습 분석
- 배포, HVC 관리자 등록, 정적 갤러리 동기화

## 3. 파일 구조

```text
equality-detective/
├── .gitignore
├── README.md
├── index.html
├── package.json
├── playwright.config.mjs
├── scripts/
│   └── check-file-lengths.mjs
├── src/
│   ├── main.js
│   ├── content/
│   │   └── changelog.js
│   ├── domain/
│   │   ├── equation.js
│   │   ├── problem-bank.js
│   │   └── session.js
│   ├── styles/
│   │   ├── tokens.css
│   │   ├── layout.css
│   │   └── components.css
│   └── ui/
│       ├── app-shell.js
│       ├── equation-board.js
│       ├── game-screen.js
│       ├── start-screen.js
│       ├── summary-screen.js
│       └── update-history-dialog.js
└── tests/
    ├── e2e/
    │   └── app.spec.mjs
    ├── equation.test.mjs
    ├── problem-bank.test.mjs
    └── session.test.mjs
```

---

## Task 1: 저장소 뼈대와 등식 도메인

**Files:**

- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/package.json`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/.gitignore`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/domain/equation.js`
- Test: `/Users/kimhongnyeon/Dev/codex/equality-detective/tests/equation.test.mjs`

- [ ] **1.1 독립 정적 앱 저장소를 초기화합니다.**

```bash
cd /Users/kimhongnyeon/Dev/codex
mkdir equality-detective
cd equality-detective
git init
npm init -y
npm pkg set type=module
npm pkg set scripts.start="python3 -m http.server 4173"
npm pkg set scripts.test="node --test tests/*.test.mjs"
npm pkg set scripts.test:e2e="playwright test"
npm pkg set scripts.check="npm test && npm run test:e2e"
npm install --save-dev @playwright/test
```

- [ ] **1.2 `.gitignore`에 생성물을 제외합니다.**

```gitignore
node_modules/
playwright-report/
test-results/
.DS_Store
```

- [ ] **1.3 다음 실패 테스트 5개를 작성합니다.**

`tests/equation.test.mjs`:

1. `valueOfSide({ first: 8, operator: '+', second: 4 })`는 `12`입니다.
2. `valueOfSide({ first: 35, operator: '-', second: 16 })`는 `19`입니다.
3. 연산자가 없으면 `first` 자체를 값으로 사용합니다.
4. 빈칸 `null`이 있으면 아직 계산하지 않고 `null`을 반환합니다.
5. `replaceSlot`은 지정한 자리만 바꾸며 원본을 변경하지 않고, `isBalanced`는 완성된 양쪽 값을 비교합니다.

- [ ] **1.4 실패를 확인합니다.**

Run: `npm test`

Expected: `equation.js` 모듈이 없어 실패합니다.

- [ ] **1.5 다음 공개 API를 최소 구현합니다.**

`src/domain/equation.js`는 `valueOfSide(side)`, `isBalanced(equation)`, `replaceSlot(equation, slot, value)`, `formatSide(side)`, `formatEquation(equation)`을 named export로 제공합니다. `valueOfSide`는 `number | null`, `isBalanced`는 `boolean`, 나머지 포맷 함수는 공백을 포함한 읽기 쉬운 문자열을 반환합니다.

구현 계약:

- 연산자는 `+`, `-`만 허용하고 그 외에는 `TypeError`를 던집니다.
- `replaceSlot`은 `left.first`, `left.second`, `right.first`, `right.second`만 허용합니다.
- 수식 계산에 `eval`, `Function`, 문자열 파싱을 사용하지 않습니다.
- 표시 문자열의 빈칸은 `?`로 나타냅니다.

- [ ] **1.6 테스트와 첫 커밋을 완료합니다.**

Run: `npm test`

Expected: 5 tests pass, 0 fail.

```bash
git add package.json package-lock.json .gitignore src/domain/equation.js tests/equation.test.mjs
git commit -m "feat: add equality equation model"
```

---

## Task 2: 검수된 18문항 문제 은행

**Files:**

- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/domain/problem-bank.js`
- Test: `/Users/kimhongnyeon/Dev/codex/equality-detective/tests/problem-bank.test.mjs`

### 문제 원본

| ID | 단계 | 유형 | 식 | 정답 | 선택지 | 교체 자리 |
|---|---|---|---|---:|---|---|
| `support-judge-1` | 도움 | 판단 | `5+3=8` | 참 | 참/거짓 | - |
| `support-judge-2` | 도움 | 판단 | `7=5+3` | 거짓 | 참/거짓 | - |
| `support-fill-1` | 도움 | 빈칸 | `3+?=7` | 4 | 3/4/5 | `left.second` |
| `support-fill-2` | 도움 | 빈칸 | `?=6+2` | 8 | 7/8/9 | `left.first` |
| `support-repair-1` | 도움 | 고치기 | `4+3=9` | 7 | 7/8/9 | `right.first` |
| `support-repair-2` | 도움 | 고치기 | `10=6+3` | 4 | 3/4/5 | `right.second` |
| `core-judge-1` | 기본 | 판단 | `28+14=20+22` | 참 | 참/거짓 | - |
| `core-judge-2` | 기본 | 판단 | `35-16=10+10` | 거짓 | 참/거짓 | - |
| `core-fill-1` | 기본 | 빈칸 | `?+15=28+14` | 27 | 26/27/28 | `left.first` |
| `core-fill-2` | 기본 | 빈칸 | `46-?=19+8` | 19 | 18/19/20 | `left.second` |
| `core-repair-1` | 기본 | 고치기 | `39+14=30+22` | 23 | 22/23/24 | `right.second` |
| `core-repair-2` | 기본 | 고치기 | `54-25=14+14` | 15 | 14/15/16 | `right.second` |
| `challenge-judge-1` | 도전 | 판단 | `68-27=20+21` | 참 | 참/거짓 | - |
| `challenge-judge-2` | 도전 | 판단 | `73-28=20+26` | 거짓 | 참/거짓 | - |
| `challenge-fill-1` | 도전 | 빈칸 | `?-24=18+17` | 59 | 58/59/60 | `left.first` |
| `challenge-fill-2` | 도전 | 빈칸 | `90-?=32+21` | 37 | 36/37/38 | `left.second` |
| `challenge-repair-1` | 도전 | 고치기 | `76-38=19+20` | 19 | 18/19/20 | `right.second` |
| `challenge-repair-2` | 도전 | 고치기 | `47+28=90-14` | 15 | 14/15/16 | `right.second` |

- [ ] **2.1 문제 은행 검증의 실패 테스트 4개를 작성합니다.**

`tests/problem-bank.test.mjs`:

1. ID 18개가 모두 고유하고 각 단계·유형 조합에 정확히 2문항이 있습니다.
2. `selectSessionProblems(PROBLEM_BANK, () => 0)`은 아래 ID 9개를 순서대로 선택하고 판단 정답 배열은 `[true, false, true]`입니다.

```text
support-judge-1, support-fill-1, support-repair-1,
core-judge-2, core-fill-1, core-repair-1,
challenge-judge-1, challenge-fill-1, challenge-repair-1
```
3. 판단 문제는 불리언 정답으로 채점합니다.
4. 빈칸·고치기 문제는 수 정답으로 채점하며 정답을 넣으면 실제 등식이 성립합니다.

- [ ] **2.2 실패를 확인합니다.**

Run: `npm test`

Expected: `problem-bank.js` 모듈이 없어 실패합니다.

- [ ] **2.3 표의 18개 행을 구조화된 객체로 정확히 작성합니다.**

모든 객체는 다음 계약을 따릅니다.

```js
{
  id: 'core-fill-1',
  level: 'core',
  kind: 'fill',
  prompt: '양쪽 값이 같도록 빈칸에 들어갈 수를 고르세요.',
  left: { first: null, operator: '+', second: 15 },
  right: { first: 28, operator: '+', second: 14 },
  slot: 'left.first',
  choices: [26, 27, 28],
  answer: 27,
}
```

- [ ] **2.4 다음 공개 API를 구현합니다.**

`src/domain/problem-bank.js`는 표의 18개 객체를 담아 동결한 `PROBLEM_BANK`, 채점 함수 `isAnswerCorrect(problem, answer)`, 검증 함수 `validateProblemBank(bank)`, 세션 선택 함수 `selectSessionProblems(bank, random = Math.random)`을 named export로 제공합니다.

검증 규칙:

- ID 중복, 허용되지 않은 단계·유형, 조합당 2개가 아닌 경우 오류를 반환합니다.
- 모든 선택형 문제의 정답은 선택지에 정확히 한 번 들어 있어야 합니다.
- 판단 문제의 정답은 실제 양쪽 계산 결과와 같아야 합니다.
- 각 단계의 판단 문제 두 개는 참 한 개와 거짓 한 개로 구성합니다.
- 빈칸·고치기 문제는 정답을 넣었을 때 등식이 성립해야 합니다.
- 모든 피연산자와 계산 결과는 0~99이며 음수가 없어야 합니다.
- 세션 선택 시 첫 판단 정답을 난수로 정하고 이후 단계는 참·거짓을 번갈아 선택합니다. 판단 3문항은 항상 참:거짓이 `2:1` 또는 `1:2`이고 세 문항이 모두 같은 정답이 되지 않습니다.
- 개발 초기화 시 검증 오류가 하나라도 있으면 즉시 예외를 던집니다.

- [ ] **2.5 테스트와 커밋을 완료합니다.**

Run: `npm test`

Expected: 9 tests pass, 0 fail.

```bash
git add src/domain/problem-bank.js tests/problem-bank.test.mjs
git commit -m "feat: add curated equality problem bank"
```

---

## Task 3: 중복 채점을 막는 학습 세션 상태

**Files:**

- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/domain/session.js`
- Test: `/Users/kimhongnyeon/Dev/codex/equality-detective/tests/session.test.mjs`

- [ ] **3.1 상태 전이의 실패 테스트 5개를 작성합니다.**

`tests/session.test.mjs`:

1. `createSession(problems)`은 첫 문제의 `answering` 상태로 시작합니다.
2. `submitAnswer`는 시도 한 건을 기록하고 `feedback` 상태로 바꾸며 원본 상태를 변경하지 않습니다.
3. `feedback` 상태에서 다시 제출해도 동일 객체를 반환하여 중복 채점을 막습니다.
4. 9번째 피드백에서 `advanceSession`을 호출하면 `summary` 상태가 됩니다.
5. `summarizeSession`은 전체·유형별 점수를 계산하고, `createRetrySession`은 오답 문제만 원래 순서로 포함합니다.

테스트용 문제는 `selectSessionProblems(PROBLEM_BANK, () => 0)`으로 고정합니다. 첫 문제의 오답은 불리언 정답을 반전해 만듭니다.

- [ ] **3.2 실패를 확인합니다.**

Run: `npm test`

Expected: `session.js` 모듈이 없어 실패합니다.

- [ ] **3.3 다음 상태와 공개 API를 구현합니다.**

```js
{
  mode: 'standard',
  phase: 'answering',
  problems: [],
  index: 0,
  selectedAnswer: null,
  attempts: [],
}
```

`src/domain/session.js`는 `createSession(problems, mode = 'standard')`, `selectAnswer(session, answer)`, `submitAnswer(session, answer = session.selectedAnswer)`, `advanceSession(session)`, `summarizeSession(session)`, `createRetrySession(session)`을 named export로 제공합니다. 모든 함수는 전달받은 세션을 변경하지 않고 새 상태를 반환하며, 허용되지 않는 상태 전이에서는 기존 세션 객체를 그대로 반환합니다.

상태 전이 규칙:

- `answering`에서만 답을 선택·제출할 수 있습니다.
- 답이 `null`이면 제출하지 않습니다. 불리언 `false`는 유효한 답입니다.
- 제출 기록은 `{ problemId, kind, answer, correct }` 형태입니다.
- `advanceSession`은 `feedback`에서만 다음 문제로 이동합니다.
- 마지막 문제 다음에는 인덱스를 늘리지 않고 `summary`로 바꿉니다.
- `createRetrySession`은 오답이 있을 때만 호출합니다. 오답이 없으면 화면 계층에서 새 표준 세션을 생성합니다.

- [ ] **3.4 테스트와 커밋을 완료합니다.**

Run: `npm test`

Expected: 14 tests pass, 0 fail.

```bash
git add src/domain/session.js tests/session.test.mjs
git commit -m "feat: add equality learning session state"
```

---

## Task 4: 시작 화면과 9문항 학습 화면

**Files:**

- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/index.html`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/main.js`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/ui/app-shell.js`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/ui/start-screen.js`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/ui/equation-board.js`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/ui/game-screen.js`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/styles/tokens.css`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/styles/layout.css`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/styles/components.css`

- [ ] **4.1 시맨틱 HTML 셸을 작성합니다.**

`index.html` 필수 요소:

```html
<a class="skip-link" href="#app-main">학습 내용으로 바로가기</a>
<div id="app"></div>
<noscript>등호 수사대를 사용하려면 자바스크립트를 켜 주세요.</noscript>
<script type="module" src="./src/main.js"></script>
```

`<html lang="ko">`, UTF-8, viewport, theme-color, 설명 메타 태그를 포함합니다. CSS는 `tokens.css`, `layout.css`, `components.css` 순서로 연결합니다.

- [ ] **4.2 앱 셸과 시작 화면을 작성합니다.**

`app-shell.js`는 다음 영역을 매 렌더링에 유지합니다.

- 브랜드 `등호 수사대`
- `<main id="app-main" tabindex="-1">`
- `기록을 저장하지 않는 학습 도구입니다.` 안내
- 오른쪽 아래 `업데이트 내역` 버튼
- 대화상자용 `#dialog-root`

`start-screen.js`는 다음 고정 콘텐츠를 표시합니다.

```text
오늘의 사건
등호는 양쪽 값이 같다는 뜻!
8 + 4 = 12      왼쪽 12 / 오른쪽 12
8 + 4 = 7 + 5   왼쪽 12 / 오른쪽 12
같을까요? · 빈칸을 채워요 · 틀린 식을 고쳐요
[수사 시작]
```

튜토리얼은 점수에 포함하지 않으며, 저울·시소 그림을 핵심 화면으로 사용하지 않습니다. `왼쪽 증거`, `오른쪽 증거` 카드로 표현해 기존 수평잡기 앱과 구분합니다.

- [ ] **4.3 수식판과 문제 화면을 작성합니다.**

`equation-board.js`는 `completedEquation(problem, selectedAnswer)`와 `equationBoardMarkup(problem, selectedAnswer, showValues)`를 named export로 제공합니다. `game-screen.js`는 `gameScreenMarkup(session, { hintVisible = false } = {})`를 named export로 제공합니다.

접근성·상태 계약:

- 진행률은 `문제 1 / 9` 텍스트와 `<progress>`를 함께 표시합니다.
- 단계와 문제 유형을 색뿐 아니라 `도움`, `기본`, `도전`과 활동 이름으로 표시합니다.
- 답 선택지는 `<fieldset><legend>` 안의 실제 `<input type="radio" name="answer">`입니다.
- 답을 고르기 전 `답 확인` 버튼은 `disabled`입니다.
- 피드백 상태에서는 선택지를 비활성화하고 재제출을 허용하지 않습니다.
- 피드백은 `role="status" aria-live="polite" tabindex="-1"`에 정오와 양쪽 계산값을 표시합니다.
- 정답이면 `양쪽 값이 모두 42이므로 같은 식이에요.`처럼 설명합니다.
- 오답이면 `왼쪽 값은 19, 오른쪽 값은 20이므로 같지 않아요.`처럼 설명합니다.
- 다음 문제 버튼의 이름은 마지막 문항 전까지 `다음 사건`, 마지막에는 `결과 보기`입니다.

- [ ] **4.4 메인 상태 조정자를 작성합니다.**

`main.js`가 소유하는 UI 상태:

```js
let view = 'start';
let session = null;
let hintVisible = false;
let lastFocusedElement = null;
```

지원할 이벤트:

| 이벤트 | 상태 변화 | 렌더 후 포커스 |
|---|---|---|
| `start` | 새 표준 세션, `view='game'` | 문제 제목 |
| 라디오 `change` | `selectAnswer` | 선택한 라디오 |
| `submit` | `submitAnswer` | 피드백 상태 영역 |
| `show-hint` | `hintVisible=true` | 힌트 제목 |
| `next` | `advanceSession`, 힌트 초기화 | 다음 문제 제목 또는 결과 제목 |

이벤트는 `#app`에 위임하고 `data-action`으로 구분합니다. 학생 입력을 `innerHTML`에 삽입하지 않으며, 모든 콘텐츠는 검수된 로컬 문제 은행에서만 가져옵니다.

- [ ] **4.5 스타일을 세 파일로 나눕니다.**

`tokens.css`:

```css
:root {
  color-scheme: light;
  --ink: #17324d;
  --muted: #586879;
  --paper: #fffdf7;
  --surface: #ffffff;
  --accent: #d84f2a;
  --accent-strong: #a93618;
  --success: #1f7652;
  --error: #a12d36;
  --focus: #155eef;
  --line: #cad5df;
  --radius: 18px;
  --shadow: 0 16px 40px rgb(23 50 77 / 12%);
  font-family: Pretendard, "Noto Sans KR", system-ui, sans-serif;
}
```

필수 스타일 기준:

- `body` 최소 너비 320px, 가로 넘침 방지
- 본문 글자 18px 이상, 보조 글자 15px 이상
- 버튼과 선택 레이블 최소 높이 44px
- `:focus-visible`에 3px 고대비 외곽선
- 720px 이하에서 증거 카드가 좁은 화면에 맞게 재배치됨
- 정오를 색상, 아이콘, 문구로 함께 구분함
- `prefers-reduced-motion: reduce`에서 전환과 애니메이션을 제거함

- [ ] **4.6 로컬 스모크 확인 후 커밋합니다.**

Run: `npm start`

Open: `http://127.0.0.1:4173`

Expected:

- 시작 화면과 두 튜토리얼 예시가 보입니다.
- 답 선택 전 제출할 수 없고 선택 후 제출할 수 있습니다.
- 제출 후 양쪽 값과 이유가 보이며 중복 제출할 수 없습니다.
- 9문항의 진행률이 정확히 바뀝니다.

```bash
git add index.html src/main.js src/ui src/styles
git commit -m "feat: build equality detective learning flow"
```

---

## Task 5: 힌트, 결과, 오답 재도전, 업데이트 내역

**Files:**

- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/content/changelog.js`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/ui/summary-screen.js`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/ui/update-history-dialog.js`
- Modify: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/ui/equation-board.js`
- Modify: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/ui/game-screen.js`
- Modify: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/main.js`
- Modify: `/Users/kimhongnyeon/Dev/codex/equality-detective/src/styles/components.css`

- [ ] **5.1 단계별 계산 힌트를 구현합니다.**

`equation-board.js`에 `renderQuantity(value)`와 `hintMarkup(problem)`을 named export로 추가합니다.

힌트 계약:

- 도움 단계는 10 묶음과 낱개를 단순 블록으로 자동 표시합니다.
- 기본·도전 단계는 `계산 힌트 보기`를 누른 뒤에만 나타납니다.
- 힌트는 정답을 직접 표시하지 않고 양쪽 식을 각각 계산하는 순서만 보여줍니다.
- 수 모형은 `aria-hidden="true"`로 두고 같은 내용을 텍스트로 제공합니다.
- 움직이는 저울·시소 표현을 사용하지 않습니다.

- [ ] **5.2 결과 화면을 구현합니다.**

`summary-screen.js` 공개 API:

```js
export const KIND_LABELS = {
  judge: '같을까요?',
  fill: '빈칸을 채워요',
  repair: '틀린 식을 고쳐요',
};
```

같은 파일에서 `summaryScreenMarkup(session)`을 named export로 제공하고 `summarizeSession(session)`의 결과를 표시합니다.

결과 화면 필수 내용:

- 전체 정답 수 `8 / 9`
- 세 유형별 정답 수 `2 / 3`
- 오답이 있으면 `틀린 문제 다시 풀기`
- 오답이 없으면 `모두 해결했어요!`와 `처음부터 다시 하기`
- 항상 `처음 화면으로` 보조 버튼 제공
- 점수만으로 학생을 평가하는 문구나 등급 표시 금지

- [ ] **5.3 결과와 재도전 상태를 메인 조정자에 연결합니다.**

`main.js` 렌더링 분기:

```js
if (view === 'start') return startScreenMarkup();
if (session.phase === 'summary') return summaryScreenMarkup(session);
return gameScreenMarkup(session, { hintVisible });
```

추가 이벤트:

| 이벤트 | 처리 |
|---|---|
| `retry-wrong` | `createRetrySession(session)`으로 오답 세션 시작 |
| `restart` | 새로 뽑은 9문항으로 표준 세션 시작 |
| `go-home` | `view='start'`, 세션과 힌트 초기화 |

재도전 결과 화면에서는 `다시 푼 문제 x개`를 표시하고, 오답이 남아 있으면 다시 한 번 오답 재도전을 허용합니다.

- [ ] **5.4 업데이트 내역 데이터를 작성합니다.**

`src/content/changelog.js`:

```js
export const CHANGELOG = Object.freeze([
  {
    date: '2026-07-13',
    title: '최초 개발',
    items: [
      '같을까요, 빈칸 채우기, 틀린 식 고치기 활동을 추가했습니다.',
      '도움·기본·도전 9문항과 오답 재도전 기능을 추가했습니다.',
      '모바일 화면, 키보드 조작, 계산 힌트를 지원합니다.',
    ],
  },
]);
```

구현이 2026-07-13 이후에 시작되면 첫 항목의 날짜를 실제 구현 시작 KST 날짜로 바꾼 뒤 커밋합니다. 이후 수정에서는 기존 기록을 고치지 않고 새 항목을 배열 맨 앞에 추가합니다.

- [ ] **5.5 업데이트 대화상자를 구현합니다.**

`update-history-dialog.js`는 `updateHistoryDialogMarkup(entries)`, `openUpdateHistory(dialog, trigger)`, `closeUpdateHistory(dialog)`를 named export로 제공합니다.

대화상자 계약:

- 네이티브 `<dialog aria-labelledby="update-history-title">`를 사용합니다.
- 날짜, 제목, 개선 항목을 최신순으로 표시합니다.
- `닫기` 버튼과 `Escape` 모두 닫혀야 합니다.
- 열 때 닫기 버튼으로 포커스를 옮기고, 닫을 때 원래 `업데이트 내역` 버튼으로 복원합니다.
- 배경 스크롤을 막고 대화상자 바깥 클릭은 닫기 동작으로 처리합니다.
- 보이는 버튼은 작게 배치해도 실제 터치 영역은 최소 44×44px입니다.

- [ ] **5.6 로컬 흐름을 확인하고 커밋합니다.**

Run: `npm start`

Expected:

- 도움 문제에는 수 모형 힌트가 자동으로 보입니다.
- 기본·도전 문제는 요청해야 힌트가 보입니다.
- 9문항 후 전체·유형별 결과가 보입니다.
- 오답만 다시 풀 수 있습니다.
- 업데이트 대화상자가 열리고 닫힌 뒤 포커스가 원래 버튼으로 돌아갑니다.

```bash
git add src/content src/ui src/main.js src/styles/components.css
git commit -m "feat: add hints summary retry and update history"
```

---

## Task 6: 브라우저 검증과 문서화

**Files:**

- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/playwright.config.mjs`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/scripts/check-file-lengths.mjs`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/tests/e2e/app.spec.mjs`
- Create: `/Users/kimhongnyeon/Dev/codex/equality-detective/README.md`
- Modify: 접근성·반응형 검사에서 발견된 해당 소스 파일

- [ ] **6.1 Playwright 설정을 작성합니다.**

```js
// playwright.config.mjs
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  retries: 0,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
  ],
  webServer: {
    command: 'python3 -m http.server 4173',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: true,
  },
});
```

- [ ] **6.2 다음 브라우저 테스트를 작성합니다.**

`tests/e2e/app.spec.mjs`는 난수 영향을 받지 않도록 페이지가 로드되기 전에 `Math.random`을 `0`으로 고정하거나, 문제 ID를 기준으로 답을 선택합니다.

각 테스트는 `pageerror`, `console`의 `error` 메시지, `requestfailed`를 배열에 모읍니다. 테스트 마지막에는 배열이 비어 있는지 단언해 런타임 오류나 실패한 네트워크 요청이 있으면 해당 테스트를 실패시킵니다.

```js
function watchRuntimeFailures(page) {
  const failures = [];
  page.on('pageerror', (error) => failures.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') failures.push(`console: ${message.text()}`);
  });
  page.on('requestfailed', (request) => {
    failures.push(`requestfailed: ${request.url()} ${request.failure()?.errorText ?? ''}`);
  });
  return failures;
}
```

1. 키보드만으로 시작 → 첫 답 선택 → 제출 → 다음 문제 이동이 됩니다.
2. 첫 문제를 두 번 제출하려 해도 진행 결과가 한 번만 기록됩니다.
3. 9문항을 완료하면 전체·유형별 결과가 나오고 오답만 재도전합니다.
4. 업데이트 내역을 열고 `Escape`로 닫으면 트리거로 포커스가 돌아갑니다.
5. 375×812 화면에서 `document.documentElement.scrollWidth <= window.innerWidth`입니다.
6. `reducedMotion: 'reduce'` 환경에서도 모든 기능이 동작하고 애니메이션 의존이 없습니다.

- [ ] **6.3 Chromium을 설치하고 브라우저 테스트를 실행합니다.**

```bash
npx playwright install chromium
npm run test:e2e
```

Expected: 6 tests pass, 0 fail.

- [ ] **6.4 접근성과 확대 화면을 수동 확인합니다.**

확인 목록:

- Tab 순서가 화면의 시각 순서와 같습니다.
- 현재 포커스가 모든 화면에서 뚜렷합니다.
- 정답·오답이 색상만으로 전달되지 않습니다.
- 스크린 리더용 식 레이블은 `팔 더하기 사는 칠 더하기 오와 같다`처럼 의미를 전달합니다.
- 200% 확대와 320px 너비에서 내용이 잘리거나 겹치지 않습니다.
- 시간 제한과 소리 의존 동작이 없습니다.
- `업데이트 내역` 버튼과 대화상자를 키보드로 조작할 수 있습니다.

- [ ] **6.5 README를 작성합니다.**

`README.md` 필수 목차:

```md
# 등호 수사대
## 학습 목표
## 문제 유형과 난이도
## 로컬 실행
## 검증 명령
## 개인정보와 저장 정책
## 업데이트 내역 관리
## MVP 제외 범위
```

실행 명령은 `npm install`, `npm start`, 접속 주소를 정확히 적습니다. 업데이트 시 `src/content/changelog.js` 맨 앞에 실제 KST 날짜와 한 줄 이상의 개선 내역을 추가한다는 규칙을 명시합니다.

- [ ] **6.6 전체 품질 게이트를 실행합니다.**

먼저 파일 길이 검사를 작성하고 패키지 명령을 등록합니다.

```js
// scripts/check-file-lengths.mjs
import { readFile, readdir } from 'node:fs/promises';
import path from 'node:path';

const extensions = new Set(['.html', '.css', '.js', '.mjs']);
const roots = ['index.html', 'playwright.config.mjs', 'scripts', 'src', 'tests'];
const files = [];

async function collect(entry) {
  try {
    const children = await readdir(entry, { withFileTypes: true });
    for (const child of children) {
      await collect(path.join(entry, child.name));
    }
  } catch (error) {
    if (error.code !== 'ENOTDIR') throw error;
    if (extensions.has(path.extname(entry))) files.push(entry);
  }
}

for (const root of roots) await collect(root);

let tooLong = false;
for (const file of files.sort()) {
  const lineCount = (await readFile(file, 'utf8')).split(/\r?\n/).length;
  console.log(`${String(lineCount).padStart(4)} ${file}`);
  if (lineCount >= 500) tooLong = true;
}

if (tooLong) {
  console.error('500줄 이상인 코드 파일이 있습니다. 기능별로 분리하세요.');
  process.exitCode = 1;
}
```

Run: `npm pkg set scripts.check:lines="node scripts/check-file-lengths.mjs"`

```bash
npm test
npm run test:e2e
npm run check:lines
git diff --check
```

Expected:

- 단위 테스트 14개 이상 통과
- Playwright 6개 통과
- `git diff --check` 출력 없음
- `index.html`, Playwright 설정, 검사 스크립트, `src`, `tests`의 모든 코드 파일이 500줄 미만이며 초과 시 명령이 실패함
- 브라우저 콘솔 오류와 실패한 네트워크 요청 없음

- [ ] **6.7 최종 구현 커밋을 만듭니다.**

```bash
git add README.md playwright.config.mjs scripts tests/e2e src index.html package.json package-lock.json
git commit -m "test: complete equality detective MVP checks"
```

---

## 4. 최종 인수 체크리스트

- [ ] `[4수02-03]`의 동치 관계 학습 목표가 시작 화면과 피드백에 드러납니다.
- [ ] `식=답` 형태뿐 아니라 `수=식`, `식=식` 형태가 포함됩니다.
- [ ] 판단 3문항의 참·거짓 비율이 항상 `2:1` 또는 `1:2`이며 세 문항이 모두 같은 답이 아닙니다.
- [ ] 정답을 넣은 모든 빈칸·수리 문제가 실제 등식으로 검증됩니다.
- [ ] 제출 잠금으로 중복 점수가 발생하지 않습니다.
- [ ] 결과와 오답 재도전이 정상 동작합니다.
- [ ] 학생 이름이나 사용 기록이 저장·전송되지 않습니다.
- [ ] 모바일, 키보드, 확대, 모션 감소 환경을 검증했습니다.
- [ ] `업데이트 내역`에 실제 개발일과 최초 기능이 기록되었습니다.
- [ ] 모든 코드 파일이 500줄 미만입니다.
- [ ] 배포와 HVC 등록은 수행하지 않았습니다.

## 5. 구현 후 별도 승인할 후속 범위

1. GitHub Pages 또는 다른 정적 호스팅 배포
2. HVC 관리자 등록과 공개 정적 갤러리 동기화
3. 교사가 난이도·문항 묶음을 고르는 수업 모드
4. 문항 은행 확대와 무작위 세션 중복 방지
5. 학습지 인쇄, 결과 내보내기, 선택형 소리 피드백

## 6. 실행 중지 경계

이 계획 문서 작성 단계에서는 구현 저장소를 만들거나 앱 코드를 작성하지 않습니다. 사용자가 구현을 명시적으로 승인한 다음에만 Task 1부터 순서대로 진행합니다. 배포와 HVC 등록은 구현 승인과 별개의 요청으로 취급합니다.
