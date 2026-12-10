/**
 * PortfolioItem — 포트폴리오 항목 하나 (프로젝트 · 논문 · 부록 자료)
 *
 * 책임
 *  1. 자기 정보(제목, 설명, 연도, 태그, 링크)를 보관한다.
 *  2. 생성될 때 규칙을 스스로 검사한다. 규칙을 어기면 객체가 만들어지지 않는다.
 *  3. "이 검색어/태그 조건에 내가 맞는가?"를 스스로 판단한다.
 *
 * 생성 후에는 Object.freeze로 고정되어, 화면 조작 중에 원본 데이터가 바뀌지 않는다.
 */
class PortfolioItem {
  static CATEGORIES = Object.freeze(['project', 'paper', 'supplement']);
  static MIN_YEAR = 2000;
  static ALLOWED_FILE = /\.(pdf|zip)$/i;

  constructor({ id, category, title, description = '', year, tags = [], link = null } = {}) {
    PortfolioItem.#validate({ id, category, title, year, tags, link });

    this.id = id.trim();
    this.category = category;
    this.title = title.trim();
    this.description = String(description).trim();
    this.year = year;
    this.tags = Object.freeze([...new Set(tags.map((t) => t.trim()))]); // 중복 태그 제거
    this.link = link
      ? Object.freeze({ href: link.href.trim(), label: (link.label || '열기').trim() })
      : null;

    Object.freeze(this);
  }

  /** 규칙 검사: 하나라도 어기면 Error를 던져 객체 생성을 거부한다. */
  static #validate({ id, category, title, year, tags, link }) {
    if (typeof id !== 'string' || id.trim() === '') {
      throw new Error('id는 비어 있을 수 없습니다.');
    }
    if (!PortfolioItem.CATEGORIES.includes(category)) {
      throw new Error(`알 수 없는 분류입니다: ${category}`);
    }
    if (typeof title !== 'string' || title.trim() === '') {
      throw new Error('제목은 비어 있을 수 없습니다.');
    }
    const maxYear = new Date().getFullYear() + 1;
    if (!Number.isInteger(year) || year < PortfolioItem.MIN_YEAR || year > maxYear) {
      throw new Error(`연도는 ${PortfolioItem.MIN_YEAR}~${maxYear} 사이의 정수여야 합니다: ${year}`);
    }
    if (!Array.isArray(tags) || tags.length === 0) {
      throw new Error('태그는 1개 이상 필요합니다.');
    }
    if (tags.some((t) => typeof t !== 'string' || t.trim() === '')) {
      throw new Error('빈 태그는 허용되지 않습니다.');
    }
    if (link !== null) {
      if (typeof link !== 'object' || typeof link.href !== 'string') {
        throw new Error('링크 형식이 올바르지 않습니다.');
      }
      const href = link.href.trim();
      const isWeb = /^https?:\/\//i.test(href);
      if (!isWeb && !PortfolioItem.ALLOWED_FILE.test(href)) {
        throw new Error(`링크는 http(s) 주소이거나 .pdf/.zip 파일이어야 합니다: ${href}`);
      }
    }
  }

  /** 제목·설명·태그 중 하나라도 검색어를 포함하면 true (대소문자 무시). 빈 검색어는 항상 true. */
  containsKeyword(keyword) {
    if (!keyword) return true;
    const k = keyword.toLowerCase();
    return [this.title, this.description, ...this.tags].some((text) => text.toLowerCase().includes(k));
  }

  /** 선택된 태그를 모두 가지고 있으면 true (AND 조건). 선택된 태그가 없으면 true. */
  hasAllTags(selectedTags) {
    return [...selectedTags].every((tag) => this.tags.includes(tag));
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = PortfolioItem;
