/**
 * PortfolioApp — 객체들을 연결하는 조정자 (Controller)
 *
 * 책임
 *  1. View에서 들어온 사용자 요청을 FilterState에 전달한다.
 *  2. 요청이 거부되면 View에 오류를 보여주게 하고, 화면을 이전의 유효한 상태로 맞춘다.
 *  3. 상태가 바뀌면 Repository에서 원본을 받아 FilterState로 거른 뒤 View에 그리게 한다.
 *
 * 스스로 데이터를 보관하거나 화면을 직접 만지지 않는다.
 */
const AppItemClass =
  typeof module !== 'undefined' && module.exports ? require('./PortfolioItem.js') : PortfolioItem;

class PortfolioApp {
  #repository;
  #filterState;
  #view;

  constructor(repository, filterState, view) {
    this.#repository = repository;
    this.#filterState = filterState;
    this.#view = view;
  }

  start() {
    this.#view.bindControls({
      onKeywordChange: (keyword) => this.#request(() => this.#filterState.setKeyword(keyword)),
      onTagToggle: (tag) => this.#request(() => this.#filterState.toggleTag(tag)),
      onSortChange: (order) => this.#request(() => this.#filterState.setSortOrder(order)),
      onReset: () => this.#request(() => this.#filterState.reset()),
    });
    this.#filterState.subscribe(() => this.refresh());
    this.refresh();
  }

  /** 새 항목 추가 (확장 확인용: 브라우저 콘솔에서 portfolioApp.addItem({...})) */
  addItem(raw) {
    const item = new AppItemClass(raw); // 규칙 위반이면 여기서 Error
    this.#repository.add(item);          // id 중복이면 여기서 Error
    this.#filterState.syncTags(this.#repository.getAllTags());
    this.refresh();
    return item;
  }

  refresh() {
    const visible = this.#filterState.apply(this.#repository.getAll());
    this.#view.renderTagBar(this.#repository.getAllTags(), this.#filterState.selectedTags);
    this.#view.renderItems(visible, {
      total: this.#repository.size,
      filtered: this.#filterState.isActive(),
    });
    this.#view.syncControls(this.#filterState);
  }

  #request(action) {
    try {
      action();
      this.#view.clearError();
    } catch (error) {
      this.#view.showError(error.message);
      this.#view.syncControls(this.#filterState); // 화면을 유지된(유효한) 상태로 되돌림
    }
  }
}

if (typeof module !== 'undefined' && module.exports) module.exports = PortfolioApp;
