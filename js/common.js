/* 共通メニュー・テーマ・ホームのオープニング。既存HTML/CSSを変更しない。 */
(() => {
  const current = document.body.dataset.page;
  document.querySelectorAll('[data-link]').forEach(a => {
    if (a.dataset.link === current) a.setAttribute('aria-current', 'page');
  });
  const button = document.querySelector('.menu-button');
  const panel = document.getElementById('mobile-nav');
  button?.addEventListener('click', () => {
    const opened = panel.classList.toggle('open');
    button.setAttribute('aria-expanded', String(opened));
    button.setAttribute('aria-label', opened ? 'メニューを閉じる' : 'メニューを開く');
    button.classList.toggle('is-open', opened);
  });
  const saved = localStorage.getItem('hover-theme');
  if (saved) document.documentElement.dataset.theme = saved;
  document.querySelectorAll('.theme-button').forEach(b => b.addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('hover-theme', next);
  }));
  const splash = document.getElementById('splash');
  if (splash) {
    setTimeout(() => splash.classList.add('is-ending'), 1600);
    setTimeout(() => splash.remove(), 2350);
  }
  const intro = document.getElementById('intro');
  if (intro) {
    if (sessionStorage.getItem('hover-intro') === '1') intro.remove();
    else document.getElementById('enter')?.addEventListener('click', () => {
      sessionStorage.setItem('hover-intro', '1');
      intro.remove();
    });
  }
})();
