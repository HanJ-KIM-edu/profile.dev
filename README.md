# 포트폴리오 객체지향 개선 — 연구·논문 목록 관리와 태그 필터

- 개선 전 사이트: https://hanj-kim-edu.github.io/
- 개선 전 코드: [`before/index.html`](before/index.html) (첫 커밋에도 보관)
- 개선 후 페이지: `https://hanj-kim-edu.github.io/<이 저장소 이름>/`

## 1. 실행 방법

| 무엇을 | 어떻게 |
|---|---|
| 페이지 보기 | GitHub Pages 주소 접속, 또는 `index.html`을 브라우저로 열기 (설치 불필요) |
| 테스트 (브라우저) | `tests/test.html` 열기 → 25개 확인 사례 결과 표시 |
| 테스트 (Node) | `node tests/run-tests.js` |
| 새 항목 추가 | `js/data.js` 배열에 객체 하나 추가 (다른 코드 수정 없음) |

## 2. 무엇을 왜 개선했는가

**이전 방식**: 프로젝트·논문·부록 자료를 `index.html`에 `<div>`로 하나씩 직접 작성했다.
항목을 추가하려면 HTML 구조를 복사·수정해야 했고, 입력 실수(잘린 제목 "Gastrointest", 섹션 제목 오타
"supplimentary", placeholder로 남은 이메일 링크)를 걸러 줄 장치가 없었다. 항목이 늘어나면 원하는 자료를 찾기도 어렵다.

**변경한 방식**: 콘텐츠를 데이터(`data.js`)로 분리하고, 객체가 검증·보관·필터링·표시를 나눠 맡는다.
그 위에 **검색 · 태그 필터(AND) · 정렬(최신/오래된/제목) · 초기화** 기능을 추가했다.
Experience·Skills·Contact 섹션은 정적인 HTML로 그대로 두었다.

## 3. 주요 객체와 협력

| 객체 | 관리하는 정보 | 책임 (하는 일) | 하지 않는 일 |
|---|---|---|---|
| `PortfolioItem` | 제목, 설명, 연도, 태그, 링크 | 생성 시 규칙 검증, 검색어·태그 일치 여부 판단 | 목록 관리, 화면 |
| `ItemRepository` | 원본 항목 목록 | 등록(id 중복 거부), 복사본 제공, 전체 태그 목록 | 필터링, 화면 |
| `FilterState` | 검색어, 선택 태그, 정렬 순서 | 변경 요청 검증, 조건 적용(`apply`), 변경 알림 | 원본 보관, 화면 |
| `PortfolioView` | DOM 요소 | 카드·태그 버튼·개수·오류 표시, 입력 이벤트 전달 | 필터 규칙 판단 |
| `PortfolioApp` | 위 세 객체의 참조 | 요청 중계, 거부 시 오류 처리, 화면 갱신 지시 | 데이터 보관, DOM 조작 |

**협력 흐름 — 사용자가 `#Cancer` 태그를 클릭했을 때**

```
PortfolioView ──onTagToggle('Cancer')──▶ PortfolioApp
PortfolioApp  ──toggleTag('Cancer')────▶ FilterState   (규칙: 존재하는 태그인가?)
FilterState   ──notify()───────────────▶ PortfolioApp.refresh()
PortfolioApp  ──getAll()───────────────▶ ItemRepository (원본의 복사본)
PortfolioApp  ──apply(복사본)──────────▶ FilterState
FilterState   ──hasAllTags / containsKeyword──▶ 각 PortfolioItem
PortfolioApp  ──renderItems(결과 2개)──▶ PortfolioView  → "2 / 4개 항목" 카드 표시
```

요청이 거부되면(예: 없는 정렬 방식) `FilterState`가 Error를 던지고 상태를 바꾸지 않는다.
`PortfolioApp`이 이를 받아 `View.showError()`를 호출하고, 입력창을 유지된 상태와 다시 맞춘다.

## 4. 지키는 규칙

| 객체 | 규칙 | 어기면 |
|---|---|---|
| `PortfolioItem` | 제목 비어 있지 않음 / 연도 2000~(올해+1) 정수 / 태그 1개 이상 / 분류는 project·paper·supplement / 링크는 http(s) 또는 .pdf·.zip | 객체 생성 거부 |
| `ItemRepository` | id 중복 불가 / 원본은 외부에서 수정 불가 | 등록 거부, 목록 그대로 |
| `ItemRepository.loadFrom` | 잘못된 항목 하나가 전체를 막지 않음 | 해당 항목만 제외 후 콘솔 경고 |
| `FilterState` | 존재하는 태그만 선택 / 정렬은 3종류만 / 검색어 50자 이하 | 요청 거부, **이전 유효 상태 유지** |
| `FilterState.apply` | 입력 배열을 바꾸지 않음, 조건 해제 시 원본 전체 반환 | — |

## 5. 중요한 설계 결정

**결정 1. 원본 목록(Repository)과 화면 조건(FilterState)을 분리했다.**
필터 결과로 원본을 덮어쓰면, 조건을 해제했을 때 원래 목록을 복원할 수 없다. 그래서 원본은
`ItemRepository`의 private 필드(`#items`)에만 두고, `FilterState.apply()`는 항상 **새 배열**을 만든다.
`getAll()`과 `selectedTags`도 복사본을 돌려준다. 그래서 어떤 순서로 조작해도 [초기화] 한 번이면 처음 목록으로 돌아온다.
(확인: S1, S2, S3, S5)

**결정 2. 검증은 항목 객체의 생성자에 두고, 상속 대신 `category` 필드를 사용했다.**
"제목이 비면 안 된다" 같은 규칙을 화면 코드에 두면 항목을 추가하는 경로마다 같은 검사를 반복해야 한다.
`PortfolioItem` 생성자에서 검사하면 **잘못된 항목은 아예 존재할 수 없다**. 생성 후에는 `Object.freeze`로 고정했다.
프로젝트·논문·부록은 데이터와 동작이 같고 표시 제목만 달라서, `Paper extends PortfolioItem` 같은 상속은
클래스 수만 늘린다고 판단했다. 분류별로 다른 동작(예: 수상 이력의 수상 기관 검증)이 생기면 그때 상속이나 전략 객체를 도입할 수 있다.

**적용한 객체지향 개념**: 캡슐화(private `#` 필드, 복사본 반환, freeze) · 단일 책임 원칙(표 3) ·
Observer 패턴(`FilterState.subscribe` → 상태가 바뀌면 App이 화면 갱신) · 의존성 주입(App이 세 객체를 생성자로 받음 → 테스트에서 가짜 View로 교체 가능, C1·C2).

## 6. 확인 사례 (전체 25개: `tests/test-cases.js`, 결과 25/25 통과)

| # | 분류 | 입력·요청 | 예상 결과 | 실제 결과 |
|---|---|---|---|---|
| N3 | 정상 | `Cancer` 태그 선택 | 간암 프로젝트 + 생공 논문 2개 | 통과 |
| N5 | 정상 | `Chromatin` + `Python` 선택 | AND 조건 → CE 논문 1개 | 통과 |
| E1 | 예외 | 제목 `'   '`으로 생성 | "제목은 비어 있을 수 없습니다" 거부 | 통과 |
| E4 | 예외 | 정상 1개 + 제목 없는 1개 로드 | 정상 1개만 등록, 나머지 거부 목록 | 통과 |
| E6 | 경계 | 검색어 "존재하지않는검색어" | 빈 결과 → 화면에 안내 문구 | 통과 |
| E8 | 예외 | `Cancer` 선택 후 없는 태그 `Physics` 요청 | 거부, 선택은 `['Cancer']` 유지 | 통과 |
| E9 | 예외 | 정렬 `title` 후 `random` 요청 | 거부, 정렬은 `title` 유지 | 통과 |
| S1 | 상태 유지 | 필터 + 제목순 정렬 후 원본 조회 | 원본 순서·개수 그대로 | 통과 |
| S2 | 상태 유지 | 태그 + 검색 → 1개 → 초기화 | 처음과 같은 4개, 조건 비활성 | 통과 |
| C2 | 협력 | 필터 중 잘못된 정렬 요청 (가짜 View) | 오류 표시, 화면 목록 이전 그대로 | 통과 |
| X1 | 확장 | 2025년 새 항목(새 태그 `Deep Learning`) 추가 | 태그 목록에 등장, 필터 1개, 오래된순 맨 앞 | 통과 |

**브라우저 수동 확인 절차** (index.html)
1. 처음 열기 → "전체 4개 항목", 카드 4개
2. `#Cancer` 클릭 → "2 / 4개 항목", 버튼이 파랗게 바뀜 → 다시 클릭하면 해제, 4개
3. 검색창에 `없는단어` → "조건에 맞는 항목이 없습니다" 안내
4. [초기화] → 검색창이 비고 4개로 복귀
5. 개발자 도구 콘솔: `portfolioApp.addItem({id:'dl', category:'project', title:'딥러닝응용 텀프로젝트', year:2025, tags:['Deep Learning','Python']})` → 5개, `#Deep Learning` 버튼 생김
6. 콘솔: `portfolioApp.addItem({id:'x', category:'project', title:'', year:2026, tags:['A']})` → 오류, 목록 그대로

**리팩터링 전후 유지된 동작**: 같은 제목·설명·PDF/zip 링크, 분류별 섹션(Projects / Papers / Supplementary) 구분, 나머지 섹션 내용.
함께 고친 것: 잘린 논문 제목, "supplimentary" 오타, 이메일·GitHub 링크 주소.

## 7. 이점 · 비용 · 한계

- **이점**: 새 항목은 데이터 한 줄로 추가되고 규칙 검사를 자동으로 받는다. 검색·필터가 원본을 건드리지 않아 조작 순서와 관계없이 복원된다. 화면(View)을 가짜 객체로 바꿔 끼울 수 있어 DOM 없이도 협력을 테스트할 수 있다.
- **비용**: 파일이 1개에서 JS 7개로 늘었고, 항목이 4개뿐인 지금은 직접 HTML을 쓰는 것보다 코드가 길다. `<script>` 순서에 의존한다(ES 모듈을 쓰면 로컬 파일로 열 때 CORS 오류가 나서 선택하지 않음).
- **한계**: 데이터가 JS 파일 안에 있어 HTML을 모르는 사람이 편집하기엔 여전히 어렵다(JSON 파일 + fetch로 바꿀 수 있지만 로컬 실행이 어려워짐). 현재 항목이 모두 2026년이라 연도 정렬 효과는 X1처럼 항목이 늘어야 보인다. JavaScript를 끄면 목록이 표시되지 않는다.

## 8. 파일 구조

```
index.html            개선된 페이지
css/style.css
js/PortfolioItem.js   항목 + 검증
js/ItemRepository.js  원본 목록
js/FilterState.js     검색·태그·정렬 상태
js/PortfolioView.js   화면 표시
js/PortfolioApp.js    객체 연결
js/data.js            콘텐츠 데이터
js/main.js            시작점
tests/                확인 사례 (test.html, run-tests.js, test-cases.js)
before/index.html     개선 전 원본
```

외부 라이브러리·템플릿 없음. AI(Claude)의 도움을 받아 작성했고, 설계와 각 확인 사례는 직접 실행해 확인했다.
