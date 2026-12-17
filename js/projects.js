/* 3件のプロジェクト。★画像名・文言の変更はここ。8秒ごとに自動切替。 */
const PROJECTS = [
  {
    name: 'おおいた地域交通見える化ボード',
    description: '大分県内の公共交通の利用実態を、独自の調査データに基づいて分かりやすくご覧いただけるポータルサイトです',
    image: 'image/001.png',
    url: 'https://ktsudat.github.io/mierukaPJ/'
  },
  {
    name: 'ダイヤグラム作成ツール｜スジ屋',
    description: 'ブラウザでダイヤグラムを手軽に作成し、画像やPDFで保存できるツールです。',
    image: 'image/suziya.png',
    url: 'https://ktsudat.github.io/daiyaguramupj/'
  },
  {
    name: 'アンケート数値化・分析支援ツール｜データ仕立て屋',
    description: '元データの数値化から簡単な集計まで、分析に使うデータづくりを支援します。',
    image: 'image/detasitateyaTOP.png',
    url: 'https://ktsudat.github.io/datasitateya-PJ/'
  }
];
const track = document.getElementById('project-track');
const dots = document.getElementById('project-dots');
if (track && dots) {
  let current = 0;
  PROJECTS.forEach((item, index) => {
    const slide = document.createElement('a');
    slide.className = 'project-slide project-clickable';
    slide.href = item.url;
    slide.setAttribute('aria-label', item.name + 'のサイトを開く');
    const image = document.createElement('img');
    image.src = item.image;
    image.alt = item.name;
    image.loading = 'lazy';
    image.onerror = () => { image.hidden = true; };
    const text = document.createElement('div');
    const heading = document.createElement('h3');
    heading.textContent = item.name;
    const description = document.createElement('p');
    description.textContent = item.description;
    text.append(heading, description);
    slide.append(image, text);
    track.append(slide);
    const dot = document.createElement('button');
    dot.type = 'button';
    dot.setAttribute('aria-label', item.name + 'を表示');
    dot.addEventListener('click', () => show(index));
    dots.append(dot);
  });
  function show(index) {
    current = (index + PROJECTS.length) % PROJECTS.length;
    track.style.transform = `translateX(-${current * 100}%)`;
    [...dots.children].forEach((dot, i) => dot.setAttribute('aria-current', String(i === current)));
  }
  document.getElementById('project-prev')?.addEventListener('click', () => show(current - 1));
  document.getElementById('project-next')?.addEventListener('click', () => show(current + 1));
  show(0);
  setInterval(() => { if (!document.hidden) show(current + 1); }, 8000);
}
