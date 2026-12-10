/** 진입점: 객체를 만들고 서로 연결한 뒤 시작한다. */
document.addEventListener('DOMContentLoaded', () => {
  const repository = new ItemRepository();
  const { rejected } = repository.loadFrom(PORTFOLIO_DATA);
  rejected.forEach((r) => console.warn(`[등록 거부] ${r.id}: ${r.reason}`));

  const filterState = new FilterState(repository.getAllTags());
  const view = new PortfolioView(document);
  const app = new PortfolioApp(repository, filterState, view);
  app.start();

  window.portfolioApp = app; // 수동 확인용 (개발자 도구 콘솔)
});
