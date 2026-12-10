/**
 * ItemRepository — 원본 항목 목록 보관소
 *
 * 책임
 *  1. 검증을 통과한 PortfolioItem만 보관한다. (id 중복 거부)
 *  2. 원본 목록은 바깥에서 직접 바꿀 수 없다. getAll()은 항상 복사본을 돌려준다.
 *  3. 전체 태그 목록처럼 "목록 전체"에 대한 정보를 제공한다.
 *
 * 검색·필터·정렬은 하지 않는다. (그건 FilterState의 책임)
 */
const RepoItemClass =
  typeof module !== 'undefined' && module.exports ? require('./PortfolioItem.js') : PortfolioItem;

class ItemRepository {
  #items = [];

  /** 항목 하나 추가. PortfolioItem이 아니거나 id가 중복이면 거부(목록은 그대로). */
  add(item) {
    if (!(item instanceof RepoItemClass)) {
      throw new Error('PortfolioItem만 등록할 수 있습니다.');
    }
    if (this.#items.some((existing) => existing.id === item.id)) {
      throw new Error(`이미 등록된 id입니다: ${item.id}`);
    }
    this.#items.push(item);
  }

  /**
   * 원시 데이터 배열을 한꺼번에 등록한다.
   * 잘못된 항목은 건너뛰고 이유를 모아 돌려준다. → 한 항목의 오류가 페이지 전체를 망가뜨리지 않음
   */
  loadFrom(rawList) {
    const rejected = [];
    for (const raw of rawList) {
      try {
        this.add(new RepoItemClass(raw));
      } catch (error) {
        rejected.push({ id: raw && raw.id, reason: error.message });
      }
    }
    return { added: rawList.length - rejected.length, rejected };
  }

  /** 원본의 복사본을 돌려준다. 받은 쪽에서 배열을 바꿔도 원본은 안전하다. */
  getAll() {
    return [...this.#items];
  }

  /** 모든 항목의 태그를 중복 없이 정렬해서 돌려준다. */
  getAllTags() {
    const tags = new Set(this.#items.flatMap((item) => item.tags));
    return [...tags].sort((a, b) => a.localeCompare(b));
  }

  get size() {
    return this.#items.length;
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = ItemRepository;
