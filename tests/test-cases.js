/**
 * 확인 사례 (Node와 브라우저 양쪽에서 실행)
 *  - Node:     node tests/run-tests.js
 *  - 브라우저: tests/test.html 열기
 */
(function () {
  const isNode = typeof module !== 'undefined' && module.exports;
  const T = isNode
    ? {
        PortfolioItem: require('../js/PortfolioItem.js'),
        ItemRepository: require('../js/ItemRepository.js'),
        FilterState: require('../js/FilterState.js'),
        PortfolioApp: require('../js/PortfolioApp.js'),
        DATA: require('../js/data.js'),
      }
    : { PortfolioItem, ItemRepository, FilterState, PortfolioApp, DATA: PORTFOLIO_DATA };

  // ---------- 작은 테스트 도구 ----------
  const cases = [];
  const test = (group, name, fn) => cases.push({ group, name, fn });
  const assert = (cond, msg) => { if (!cond) throw new Error(msg || '조건 불만족'); };
  const assertEq = (actual, expected, msg) => {
    const a = JSON.stringify(actual), e = JSON.stringify(expected);
    if (a !== e) throw new Error(`${msg || ''} 예상 ${e}, 실제 ${a}`);
  };
  const assertThrows = (fn, includes) => {
    try { fn(); } catch (e) {
      if (includes && !e.message.includes(includes)) throw new Error(`다른 오류: ${e.message}`);
      return e.message;
    }
    throw new Error('오류가 발생해야 하는데 통과됨');
  };

  const validRaw = () => ({
    id: 'sample', category: 'paper', title: '샘플 논문', year: 2025, tags: ['Python'],
    link: { href: 'sample.pdf', label: 'PDF' },
  });
  const freshRepo = () => { const r = new T.ItemRepository(); r.loadFrom(T.DATA); return r; };
  const ids = (items) => items.map((i) => i.id);

  // ================= 1. 정상 동작 =================
  test('정상', 'N1 올바른 데이터로 항목 생성', () => {
    const item = new T.PortfolioItem(validRaw());
    assertEq([item.title, item.year, item.tags], ['샘플 논문', 2025, ['Python']]);
  });
  test('정상', 'N2 실제 데이터 4개 모두 등록', () => {
    const r = new T.ItemRepository();
    const result = r.loadFrom(T.DATA);
    assertEq([result.added, result.rejected.length, r.size], [4, 0, 4]);
  });
  test('정상', 'N3 태그 Cancer 선택 → 2개', () => {
    const r = freshRepo(); const f = new T.FilterState(r.getAllTags());
    f.toggleTag('Cancer');
    assertEq(ids(f.apply(r.getAll())).sort(), ['bio-thesis', 'hcc-chromatin-screening']);
  });
  test('정상', 'N4 검색어 "psionic"(소문자) → CE 논문 1개', () => {
    const r = freshRepo(); const f = new T.FilterState(r.getAllTags());
    f.setKeyword('psionic');
    assertEq(ids(f.apply(r.getAll())), ['ce-thesis']);
  });
  test('정상', 'N5 태그 2개 선택은 AND 조건 (Chromatin + Python → 1개)', () => {
    const r = freshRepo(); const f = new T.FilterState(r.getAllTags());
    f.toggleTag('Chromatin'); f.toggleTag('Python');
    assertEq(ids(f.apply(r.getAll())), ['ce-thesis']);
  });
  test('정상', 'N6 같은 태그 두 번 클릭 → 선택 해제', () => {
    const r = freshRepo(); const f = new T.FilterState(r.getAllTags());
    f.toggleTag('Cancer'); f.toggleTag('Cancer');
    assertEq([f.selectedTags, f.apply(r.getAll()).length], [[], 4]);
  });

  // ================= 2. 경계 · 예외 =================
  test('경계·예외', 'E1 제목이 공백뿐 → 생성 거부', () => {
    assertThrows(() => new T.PortfolioItem({ ...validRaw(), title: '   ' }), '제목');
  });
  test('경계·예외', 'E2 연도 1999 / "2026"(문자열) → 거부', () => {
    assertThrows(() => new T.PortfolioItem({ ...validRaw(), year: 1999 }), '연도');
    assertThrows(() => new T.PortfolioItem({ ...validRaw(), year: '2026' }), '연도');
  });
  test('경계·예외', 'E3 태그 없음 / 링크가 .exe → 거부', () => {
    assertThrows(() => new T.PortfolioItem({ ...validRaw(), tags: [] }), '태그');
    assertThrows(() => new T.PortfolioItem({ ...validRaw(), link: { href: 'virus.exe' } }), '링크');
  });
  test('경계·예외', 'E4 잘못된 항목이 섞여도 나머지는 등록', () => {
    const r = new T.ItemRepository();
    const result = r.loadFrom([validRaw(), { ...validRaw(), id: 'bad', title: '' }]);
    assertEq([r.size, result.rejected.map((x) => x.id)], [1, ['bad']]);
  });
  test('경계·예외', 'E5 id 중복 → 거부, 목록 크기 그대로', () => {
    const r = freshRepo();
    assertThrows(() => r.add(new T.PortfolioItem({ ...validRaw(), id: 'ce-thesis' })), '이미 등록된');
    assertEq(r.size, 4);
  });
  test('경계·예외', 'E6 검색 결과 없음 → 빈 배열', () => {
    const r = freshRepo(); const f = new T.FilterState(r.getAllTags());
    f.setKeyword('존재하지않는검색어');
    assertEq(f.apply(r.getAll()), []);
  });
  test('경계·예외', 'E7 빈 목록에 필터 적용 → 빈 배열 (오류 없음)', () => {
    const f = new T.FilterState([]);
    assertEq(f.apply([]), []);
  });
  test('경계·예외', 'E8 없는 태그 요청 → 거부, 기존 선택 유지', () => {
    const r = freshRepo(); const f = new T.FilterState(r.getAllTags());
    f.toggleTag('Cancer');
    assertThrows(() => f.toggleTag('Physics'), '존재하지 않는 태그');
    assertEq(f.selectedTags, ['Cancer']);
  });
  test('경계·예외', 'E9 지원하지 않는 정렬 → 거부, 이전 정렬 유지', () => {
    const f = new T.FilterState([]);
    f.setSortOrder('title');
    assertThrows(() => f.setSortOrder('random'), '정렬');
    assertEq(f.sortOrder, 'title');
  });
  test('경계·예외', 'E10 검색어 51자 → 거부, 이전 검색어 유지', () => {
    const f = new T.FilterState([]);
    f.setKeyword('ATAC');
    assertThrows(() => f.setKeyword('a'.repeat(51)), '50자');
    assertEq(f.keyword, 'ATAC');
  });

  // ================= 3. 상태 유지 =================
  test('상태 유지', 'S1 필터·정렬 후에도 원본 순서와 개수 그대로', () => {
    const r = freshRepo(); const before = ids(r.getAll());
    const f = new T.FilterState(r.getAllTags());
    f.toggleTag('Cancer'); f.setSortOrder('title'); f.apply(r.getAll());
    assertEq(ids(r.getAll()), before);
  });
  test('상태 유지', 'S2 초기화 → 원래 전체 목록으로 복귀', () => {
    const r = freshRepo(); const f = new T.FilterState(r.getAllTags());
    const original = ids(f.apply(r.getAll()));
    f.toggleTag('Cancer'); f.setKeyword('간암');
    assertEq(f.apply(r.getAll()).length, 1);
    f.reset();
    assertEq([ids(f.apply(r.getAll())), f.isActive()], [original, false]);
  });
  test('상태 유지', 'S3 getAll() 결과를 바꿔도 원본은 그대로', () => {
    const r = freshRepo();
    const copy = r.getAll(); copy.pop(); copy.length = 0;
    assertEq(r.size, 4);
  });
  test('상태 유지', 'S4 항목 객체는 수정 불가 (freeze)', () => {
    const item = new T.PortfolioItem(validRaw());
    try { item.title = '변조'; item.tags.push('X'); } catch (e) { /* strict 모드에서는 오류 */ }
    assertEq([item.title, item.tags], ['샘플 논문', ['Python']]);
  });
  test('상태 유지', 'S5 selectedTags 반환값을 바꿔도 내부 상태 그대로', () => {
    const r = freshRepo(); const f = new T.FilterState(r.getAllTags());
    f.toggleTag('Cancer');
    f.selectedTags.push('Python');
    assertEq(f.selectedTags, ['Cancer']);
  });

  // ================= 4. 협력 (가짜 View로 App 확인) =================
  class FakeView {
    constructor() { this.handlers = null; this.rendered = []; this.error = null; this.tags = []; }
    bindControls(h) { this.handlers = h; }
    syncControls() {}
    renderTagBar(all) { this.tags = all; }
    renderItems(items, info) { this.rendered = items.map((i) => i.id); this.info = info; }
    showError(m) { this.error = m; }
    clearError() { this.error = null; }
  }
  test('협력', 'C1 태그 클릭 → App → FilterState → View 갱신', () => {
    const r = freshRepo(); const v = new FakeView();
    new T.PortfolioApp(r, new T.FilterState(r.getAllTags()), v).start();
    assertEq(v.rendered.length, 4);
    v.handlers.onTagToggle('Cancer');
    assertEq([v.rendered.length, v.info], [2, { total: 4, filtered: true }]);
  });
  test('협력', 'C2 잘못된 요청 → 오류 표시, 화면 목록은 이전 그대로', () => {
    const r = freshRepo(); const v = new FakeView();
    new T.PortfolioApp(r, new T.FilterState(r.getAllTags()), v).start();
    v.handlers.onTagToggle('Cancer');
    const before = [...v.rendered];
    v.handlers.onSortChange('random');
    assert(v.error && v.error.includes('정렬'), '오류 메시지가 표시되어야 함');
    assertEq(v.rendered, before);
    v.handlers.onReset();
    assertEq([v.error, v.rendered.length], [null, 4]);
  });

  // ================= 5. 확장 =================
  test('확장', 'X1 새 항목 추가 → 새 태그 등장 · 필터 · 정렬에 함께 동작', () => {
    const r = freshRepo(); const v = new FakeView();
    const app = new T.PortfolioApp(r, new T.FilterState(r.getAllTags()), v);
    app.start();
    app.addItem({ id: 'dl-project', category: 'project', title: '딥러닝응용 텀프로젝트',
                  year: 2025, tags: ['Deep Learning', 'Python'] });
    assert(v.tags.includes('Deep Learning'), '새 태그가 태그 목록에 있어야 함');
    v.handlers.onTagToggle('Deep Learning');
    assertEq(v.rendered, ['dl-project']);
    v.handlers.onReset();
    v.handlers.onSortChange('oldest');
    assertEq([v.rendered[0], v.rendered.length], ['dl-project', 5]);
  });
  test('확장', 'X2 잘못된 새 항목 추가 → 거부, 기존 4개 그대로 유지', () => {
    const r = freshRepo(); const v = new FakeView();
    const app = new T.PortfolioApp(r, new T.FilterState(r.getAllTags()), v);
    app.start();
    assertThrows(() => app.addItem({ id: 'x', category: 'award', title: '수상', year: 2026, tags: ['A'] }), '분류');
    assertEq([r.size, v.rendered.length], [4, 4]);
  });

  // ---------- 실행 ----------
  function runAll() {
    return cases.map(({ group, name, fn }) => {
      try { fn(); return { group, name, ok: true }; }
      catch (e) { return { group, name, ok: false, message: e.message }; }
    });
  }

  if (isNode) module.exports = runAll;
  else window.runPortfolioTests = runAll;
})();
