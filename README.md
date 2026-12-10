# 포트폴리오 객체지향 개선 — 연구·논문 목록 관리와 태그 필터

- 개선 전 코드: before/index.html
- 개선 전 사이트: https://hanj-kim-edu.github.io/
- 개선 후 사이트: https://hanj-kim-edu.github.io/profile.dev/


1. 개선한것
이전 방식 논문, 프로젝트, 부록 자료를 index.html에 <div>로 하나씩 직접 써 넣음. 
항목 하나 추가하려면 HTML 덩어리를 복사해서 고쳐야 했고 입력 실수를 잡아주는 장치도 없음. 항목이 많아지면 원하는 자료 찾기도 어려움.

바꾼 방식 콘텐츠를 data.js로 따로 뺌. 검증, 보관, 필터링, 화면 표시를 객체별로 나눔. 
그 위에 검색, 태그 필터, 정렬, 초기화 기능을 추가.


2. 주요 객체
  1) PortfolioItem(제목, 설명, 연도, 태그, 링크):	만들어질 때 규칙 검사, 검색어·태그랑 맞는지 판단
  2) ItemRepository(원래 항목 목록)             :등록(id 중복이면 거부), 복사본 넘겨주기, 전체 태그 목록
  3) FilterState(검색어, 선택한 태그, 정렬 방식) :조건 변경 요청 검사, 조건 적용(apply), 바뀌면 알림
  4) PortfolioView(화면 요소)	                 :카드·태그 버튼·개수·오류 표시, 클릭/입력을 App에 전달
  5) PortfolioApp(위 객체들)                    :요청 전달, 거부되면 오류 처리, 화면 다시 실행 지시

#Cancer 태그를 눌렀을 때 흐름

PortfolioView ──onTagToggle('Cancer')──────────▶ PortfolioApp
PortfolioApp  ──toggleTag('Cancer')────────────▶ FilterState   (있는 태그인지 검사)
FilterState   ──notify()───────────────────────▶ PortfolioApp.refresh()
PortfolioApp  ──getAll()───────────────────────▶ ItemRepository (원래 목록 복사본 받음)
PortfolioApp  ──apply(복사본)───────────────────▶ FilterState
FilterState   ──hasAllTags / containsKeyword───▶ 각 PortfolioItem
PortfolioApp  ──renderItems(결과 2개)───────────▶ PortfolioView  → "2 / 4개 항목" 표시

잘못된 요청(예: 없는 정렬 방식)이 오면 FilterState가 오류를 내고 상태는 안바꿈. 
PortfolioApp이 그 오류를 받아서 화면에 메시지를 띄우고, 입력창도 원래 상태로 맞춰놓음.


3. 지키는 규칙
객체 규칙 어기면
(PortfolioItem	제목 비면 안 됨 / 
연도는 2000~(올해+1) 정수 / 태그 1개 이상 / 
분류는 project·paper·supplement 중 하나 / 
링크는 http(s) 주소나 .pdf·.zip만	객체가 안 만들어짐
ItemRepository	id 중복 안 됨 / 
원래 목록은 밖에서 못 바꿈	등록 거부, 목록 그대로
ItemRepository.loadFrom	잘못된 항목 하나 때문에 전체가 안 뜨면 안 됨	그 항목만 빼고 콘솔에 경고
FilterState	있는 태그만 선택 가능 /
정렬은 3가지만 /
검색어 50자 이하	요청 거부, 이전 상태 그대로 유지
FilterState.apply	받은 배열을 안 바꿈, 조건 다 풀면 원래 전체 목록 나옴


4. 중요한 설계 결정
결정 1. 원래 목록(ItemRepository)이랑 필터 조건(FilterState)을 나눔 
원래 목록은 누락 없이 전체를 보관하고 있고, 필터에는 조건만 담겨 있음. 
필터 조건에 따라 원래 목록 일부를 복사해서 새 배열을 만듦. 
필터 결과로 원래 목록을 덮어쓰면, 필터를 풀었을 때 빠진 항목을 되살릴 방법이 없음. 
그래서 나눔. 원래 목록은 private 필드(#items)에 숨겨두고, getAll()도 복사본만 넘겨줌. 
apply()는 항상 새 배열을 만듦. 그래서 어떤 순서로 눌러도 [초기화] 한 번이면 처음 목록으로 돌아옴.

결정 2. 검사는 PortfolioItem 생성자에서 하고, 상속 대신 category 필드로 구분함 
"제목 비면 안 됨" 같은 검사를 화면 코드에 넣으면, 항목 추가하는 곳마다 같은 검사를 또 써야 함. 
생성자에서 검사하면 잘못된 항목은 아예 만들어지지 않음. 
만든 뒤에는 Object.freeze로 못 바꾸게 막음. 프로젝트, 논문, 부록은 가진 정보랑 동작이 똑같고 섹션 제목만 다름. 
그래서 Paper extends PortfolioItem 같은 상속은 클래스 수만 늘린다고 봄. 
나중에 분류마다 다른 동작이 필요해지면(예: 수상 이력에 수상 기관 검사) 그때 상속을 고려하면 됨.

@@@쓴 객체지향 개념@@@
캡슐화: private # 필드, 복사본 넘겨주기, freeze
단일 책임: 객체마다 하는 일 하나씩 (3번 표)
Observer 패턴: FilterState가 바뀌면 subscribe로 등록한 App한테 알려서 화면 갱신
의존성 주입: App이 세 객체를 생성자로 받음. 그래서 테스트할 때 진짜 화면 대신 가짜 View를 끼워서 확인함 (C1, C2)


5. 확인 사례 (전체 25개는 tests/test-cases.js, 결과 25/25 통과)
#	분류	입력·요청	예상 결과	실제 결과
N3	정상	Cancer 태그 선택	간암 프로젝트 + 생공 논문, 2개	통과
N5	정상	Chromatin + Python 선택	둘 다 가진 것만(AND) → CE 논문 1개	통과
E1	예외	제목을 공백 '   '으로 생성	"제목은 비어 있을 수 없습니다"로 거부	통과
E4	예외	정상 1개 + 제목 없는 1개 같이 로드	정상 1개만 등록, 나머지는 거부 목록으로	통과
E6	경계	검색어 "존재하지않는검색어"	빈 결과 → 안내 문구 표시	통과
E8	예외	Cancer 선택 후 없는 태그 Physics 요청	거부, 선택은 ['Cancer'] 그대로	통과
E9	예외	정렬 title로 바꾼 뒤 random 요청	거부, 정렬은 title 그대로	통과
S1	상태 유지	필터 + 제목순 정렬 후 원래 목록 확인	원래 순서, 개수 그대로	통과
S2	상태 유지	태그 + 검색으로 1개 → 초기화	처음과 같은 4개, 조건 없음	통과
C2	협력	필터 중에 잘못된 정렬 요청 (가짜 View)	오류 표시, 보이던 목록 그대로	통과
X1	확장	2025년 새 항목 추가 (새 태그 Deep Learning)	태그 버튼 생김, 필터하면 1개, 오래된순에서 맨 앞	통과


6. 장점 · 비용 · 한계
장점: 새 항목은 데이터 한 줄만 추가하면 되고 규칙 검사도 자동으로 됨. 
검색, 필터가 원래 목록을 안 건드려서 어떻게 눌러도 다시 돌아올 수 있음. 
화면 객체를 가짜로 바꿔 끼울 수 있어서 브라우저 없이도 테스트 가능함.
비용: 파일이 1개에서 JS 7개로 늘어남. 항목이 4개뿐인 지금은 그냥 HTML로 쓰는 것보다 코드가 김. 
<script> 불러오는 순서를 지켜야 함. (ES 모듈로 하면 로컬에서 파일로 열 때 오류가 나서 안 씀)
한계: 데이터가 JS 파일 안에 있어서 코드 모르는 사람이 고치기엔 아직 불편함. 
지금 항목이 다 2026년이라 연도 정렬 차이는 X1처럼 항목이 더 생겨야 보임. JavaScript를 끄면 목록이 안 나옴.

  
8. 파일 구조
index.html            개선한 페이지
css/style.css
js/PortfolioItem.js   항목 + 규칙 검사
js/ItemRepository.js  원래 목록 보관
js/FilterState.js     검색·태그·정렬 조건
js/PortfolioView.js   화면 표시
js/PortfolioApp.js    객체들 연결
js/data.js            콘텐츠 데이터
js/main.js            시작점
tests/                확인 사례 (test.html, run-tests.js, test-cases.js)
before/index.html     개선 전 원본
