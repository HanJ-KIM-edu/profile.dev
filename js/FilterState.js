/**
 * FilterState — 검색어 · 선택 태그 · 정렬 순서 (화면 조건 상태)
 *
 * 책임
 *  1. 현재 조건을 보관하고, 조건을 바꾸는 요청이 규칙에 맞는지 판단한다.
 *     잘못된 요청은 Error로 거부하고, 이전의 유효한 상태를 그대로 유지한다.
 *  2. apply(items): 조건에 맞는 항목을 골라 정렬한 "새 배열"을 만든다. 입력 배열은 바꾸지 않는다.
 *  3. 상태가 바뀌면 구독자(PortfolioApp)에게 알린다. (Observer 패턴)
 */
class FilterState {
  static MAX_KEYWORD_LENGTH = 50;
  static DEFAULT_SORT = 'newest';
  static SORT_ORDERS = Object.freeze({
    newest: (a, b) => b.year - a.year || a.title.localeCompare(b.title),
    oldest: (a, b) => a.year - b.year || a.title.localeCompare(b.title),
    title: (a, b) => a.title.localeCompare(b.title),
  });

  #validTags;
  #keyword = '';
  #selectedTags = new Set();
  #sortOrder = FilterState.DEFAULT_SORT;
  #listeners = [];

  constructor(validTags = []) {
    this.#validTags = new Set(validTags);
  }

  // ---- 읽기 전용 조회 (바깥에서 내부 Set을 직접 건드리지 못하도록 복사본 반환) ----
  get keyword() { return this.#keyword; }
  get selectedTags() { return [...this.#selectedTags]; }
  get sortOrder() { return this.#sortOrder; }

  isActive() {
    return this.#keyword !== '' || this.#selectedTags.size > 0;
  }

  // ---- 상태 변경 요청 (규칙 검사 → 통과하면 변경 → 알림) ----
  setKeyword(raw) {
    if (typeof raw !== 'string') throw new Error('검색어는 문자열이어야 합니다.');
    const keyword = raw.trim();
    if (keyword.length > FilterState.MAX_KEYWORD_LENGTH) {
      throw new Error(`검색어는 ${FilterState.MAX_KEYWORD_LENGTH}자 이하여야 합니다.`);
    }
    if (keyword === this.#keyword) return;
    this.#keyword = keyword;
    this.#notify();
  }

  toggleTag(tag) {
    if (!this.#validTags.has(tag)) {
      throw new Error(`존재하지 않는 태그입니다: ${tag}`);
    }
    if (this.#selectedTags.has(tag)) this.#selectedTags.delete(tag);
    else this.#selectedTags.add(tag);
    this.#notify();
  }

  setSortOrder(order) {
    if (!Object.prototype.hasOwnProperty.call(FilterState.SORT_ORDERS, order)) {
      throw new Error(`지원하지 않는 정렬 방식입니다: ${order}`);
    }
    if (order === this.#sortOrder) return;
    this.#sortOrder = order;
    this.#notify();
  }

  /** 모든 조건을 해제 → apply()가 원본 전체를 다시 돌려주게 된다. */
  reset() {
    this.#keyword = '';
    this.#selectedTags.clear();
    this.#sortOrder = FilterState.DEFAULT_SORT;
    this.#notify();
  }

  /** 새 항목이 추가되어 태그 목록이 바뀌었을 때 호출. 사라진 태그는 선택에서도 뺀다. */
  syncTags(tags) {
    this.#validTags = new Set(tags);
    for (const tag of [...this.#selectedTags]) {
      if (!this.#validTags.has(tag)) this.#selectedTags.delete(tag);
    }
  }

  // ---- 조건 적용 ----
  apply(items) {
    return items
      .filter((item) => item.containsKeyword(this.#keyword) && item.hasAllTags(this.#selectedTags))
      .sort(FilterState.SORT_ORDERS[this.#sortOrder]); // filter가 새 배열을 만들므로 원본 순서는 안전
  }

  // ---- Observer ----
  subscribe(listener) {
    this.#listeners.push(listener);
    return () => { this.#listeners = this.#listeners.filter((l) => l !== listener); };
  }

  #notify() {
    this.#listeners.forEach((listener) => listener(this));
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = FilterState;
