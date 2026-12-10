/**
 * PortfolioView — 화면 표시 담당
 *
 * 책임
 *  1. 받은 항목 배열을 카드로 그린다. (분류별 소제목, 결과 없음 안내)
 *  2. 태그 버튼, 결과 개수, 오류 메시지를 표시한다.
 *  3. 사용자 입력(검색, 태그 클릭, 정렬, 초기화)을 받아 콜백으로 넘긴다.
 *
 * 무엇을 보여줄지(필터 규칙)는 모른다. 받은 것을 그리기만 한다.
 * 모든 글자는 textContent로 넣어 HTML 삽입(XSS)을 막는다.
 */
class PortfolioView {
  static SECTION_TITLES = Object.freeze({
    project: 'Projects',
    paper: 'Papers',
    supplement: 'Paper Supplementary',
  });

  constructor(doc = document) {
    this.doc = doc;
    this.listEl = doc.getElementById('item-list');
    this.tagBarEl = doc.getElementById('tag-bar');
    this.searchEl = doc.getElementById('search');
    this.sortEl = doc.getElementById('sort');
    this.resetEl = doc.getElementById('reset');
    this.countEl = doc.getElementById('result-count');
    this.errorEl = doc.getElementById('error');
  }

  bindControls({ onKeywordChange, onTagToggle, onSortChange, onReset }) {
    this.searchEl.addEventListener('input', (e) => onKeywordChange(e.target.value));
    this.tagBarEl.addEventListener('click', (e) => {
      const button = e.target.closest('button[data-tag]');
      if (button) onTagToggle(button.dataset.tag);
    });
    this.sortEl.addEventListener('change', (e) => onSortChange(e.target.value));
    this.resetEl.addEventListener('click', () => onReset());
  }

  /** 입력창·선택창을 실제 상태와 맞춘다. (거부된 요청 후 화면이 상태와 어긋나지 않게) */
  syncControls(state) {
    if (this.searchEl.value.trim() !== state.keyword) this.searchEl.value = state.keyword;
    this.sortEl.value = state.sortOrder;
  }

  renderTagBar(allTags, selectedTags) {
    const buttons = allTags.map((tag) => {
      const selected = selectedTags.includes(tag);
      const button = this.doc.createElement('button');
      button.type = 'button';
      button.className = selected ? 'tag active' : 'tag';
      button.dataset.tag = tag;
      button.setAttribute('aria-pressed', String(selected));
      button.textContent = `#${tag}`;
      return button;
    });
    this.tagBarEl.replaceChildren(...buttons);
  }

  renderItems(items, { total, filtered }) {
    this.countEl.textContent = filtered ? `${items.length} / ${total}개 항목` : `전체 ${total}개 항목`;

    if (items.length === 0) {
      const empty = this.doc.createElement('p');
      empty.className = 'empty';
      empty.textContent = total === 0
        ? '등록된 항목이 없습니다.'
        : '조건에 맞는 항목이 없습니다. 검색어나 태그를 바꾸거나 [초기화]를 눌러 보세요.';
      this.listEl.replaceChildren(empty);
      return;
    }

    const fragment = this.doc.createDocumentFragment();
    for (const category of Object.keys(PortfolioView.SECTION_TITLES)) {
      const group = items.filter((item) => item.category === category); // 정렬 순서 유지
      if (group.length === 0) continue;
      const heading = this.doc.createElement('h3');
      heading.textContent = PortfolioView.SECTION_TITLES[category];
      fragment.append(heading, ...group.map((item) => this.#createCard(item)));
    }
    this.listEl.replaceChildren(fragment);
  }

  #createCard(item) {
    const card = this.doc.createElement('div');
    card.className = 'item card';

    const title = this.doc.createElement('b');
    title.textContent = item.title;

    const meta = this.doc.createElement('span');
    meta.textContent = item.description ? `${item.description} · ${item.year}` : String(item.year);

    const tags = this.doc.createElement('div');
    tags.className = 'card-tags';
    tags.textContent = item.tags.map((t) => `#${t}`).join(' ');

    card.append(title, meta, tags);

    if (item.link) {
      const link = this.doc.createElement('a');
      link.href = item.link.href;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = item.link.label;
      card.append(link);
    }
    return card;
  }

  showError(message) {
    this.errorEl.textContent = message;
    this.errorEl.hidden = false;
  }

  clearError() {
    this.errorEl.textContent = '';
    this.errorEl.hidden = true;
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = PortfolioView;
