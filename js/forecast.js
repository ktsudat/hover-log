/* 予測HTML: today/YYYYMMDD大分空港行today.html, today/YYYYMMDD西大分行today.html,
   2week/YYYYMMDD2week.html, 2week+/YYYYMMDD2week+.html */
let direction='airport';
const cache=new Map();
function repository(){const host=location.hostname.toLowerCase();if(!host.endsWith('.github.io'))return null;const owner=host.slice(0,-'.github.io'.length);return {owner,repo:location.pathname.split('/').filter(Boolean)[0]||host};}
function todayJST(){const v=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return v.year+v.month+v.day;}
async function filesIn(folder){const r=repository();if(!r)return null;const res=await fetch(`https://api.github.com/repos/${r.owner}/${r.repo}/contents/${encodeURIComponent(folder)}`);if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();if(!Array.isArray(data))throw Error('ファイル一覧を取得できません');return data;}
function latest(files,suffix){return files.filter(f=>f.type==='file'&&/^\d{8}/.test(f.name)&&f.name===f.name.slice(0,8)+suffix).sort((a,b)=>b.name.localeCompare(a.name))[0];}
function show(target,folder,item,title){
 const el=document.getElementById(target);el.replaceChildren();
 if(!item){el.textContent='予測データがありません。';return;}
 const wrap=document.createElement('div');wrap.className='forecast-frame-wrap';
 const frame=document.createElement('iframe');frame.src=folder+'/'+encodeURIComponent(item.name);
 frame.title=title;frame.loading='lazy';frame.scrolling='no';frame.className='forecast-embedded';
 frame.setAttribute('sandbox','allow-same-origin');wrap.append(frame);el.append(wrap);
 // 同一サイトのHTMLをsrcdocに設定して、プレビュー環境でも高さを直接測定できるようにする。
 // 元のHTMLを開くリンクや最新ファイルの選択処理は変更しない。
 fetch(frame.src,{cache:'no-store'}).then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.text();}).then(html=>{
  if(!frame.isConnected)return;
  frame.removeAttribute('src');frame.srcdoc=html;
 }).catch(()=>{});
 const BASE=1200;
 let naturalHeight=0;
 function resize(){
  const width=wrap.clientWidth;
  if(!width)return;
  const scale=Math.min(1,width/BASE);
  frame.style.width=BASE+'px';
  frame.style.transform='scale('+scale+')';
  if(naturalHeight){frame.style.height=naturalHeight+'px';wrap.style.height=Math.ceil(naturalHeight*scale)+'px';}
 }
 frame.addEventListener('load',()=>{
  try{
   const doc=frame.contentDocument;
   doc.documentElement.style.overflow='hidden';doc.body.style.overflow='hidden';
   doc.documentElement.style.width=BASE+'px';doc.body.style.width=BASE+'px';
   // 高さは出力HTMLの実際のコンテンツ位置から測定し、スクロール領域を作らない。
   const measure=()=>{
    const elements=Array.from(doc.body.children);
    // 2週間予報はコンテンツ末尾の凡例を基準に計測し、外枠の余分な高さを含めない。
    const contentEnd=(folder==='2week' ? doc.querySelector('.export-legend') : null);
    naturalHeight=Math.ceil(contentEnd ? contentEnd.getBoundingClientRect().bottom+12 : Math.max(1,...elements.map(x=>x.getBoundingClientRect().bottom))+8);
    resize();
   };
   measure();
   if(typeof ResizeObserver!=='undefined'){
    const obs=new ResizeObserver(measure);
    Array.from(doc.body.children).forEach(x=>obs.observe(x));
   }
  }catch(e){
   // 計測できないときも巨大な固定高を確保しない。
   naturalHeight=0;wrap.style.height='1px';
  }
 });
 if(typeof ResizeObserver!=='undefined')new ResizeObserver(resize).observe(wrap);
 resize();
}

const displayed=new Map();
function dateStamp(offset){const p=new Date(Date.now()-offset*86400000);const x=Object.fromEntries(new Intl.DateTimeFormat('en-US',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(p).map(q=>[q.type,q.value]));return x.year+x.month+x.day;}
async function localLatest(folder,suffix){
 // プレビュー環境にフォルダー一覧APIはないため、当日から過去30日を探す。
 for(let i=0;i<=30;i++){
  const name=dateStamp(i)+suffix;
  try{const r=await fetch(folder+'/'+encodeURIComponent(name),{cache:'no-store'});if(r.ok)return {name};}catch(e){}
 }
 return null;
}
async function loadSection(folder,suffix,target,label,title){
 const note=document.getElementById(label),el=document.getElementById(target);
 const key=target;
 try{
  const list=await filesIn(folder);
  let item=list?latest(list,suffix):await localLatest(folder,suffix);
  // file://ではfetchが制限されるため、当日付を直接試す。
  if(!item&&location.protocol==='file:')item={name:dateStamp(0)+suffix};
  if(!item){if(!displayed.has(key)){el.textContent='予測データがありません。';note.textContent='';}return;}
  const url=folder+'/'+encodeURIComponent(item.name);
  if(displayed.get(key)!==item.name){show(target,folder,item,title);displayed.set(key,item.name);}
  note.replaceChildren();
  note.append(document.createTextNode('予測ファイル: '+item.name+'　'));
  const link=document.createElement('a');link.href=url;link.target='_blank';link.rel='noopener noreferrer';
  link.className='forecast-open-original';link.textContent='見ずらい場合はコチラ';
  note.append(link);
 }catch(e){if(!displayed.has(key))el.textContent='取得できませんでした: '+e.message;}
}
function loadToday(){const airport=direction==='airport';return loadSection('today',airport?'大分空港行today.html':'西大分行today.html','pred-today','forecast-date',airport?'大分空港行':'西大分ターミナル行');}
document.getElementById('agree')?.addEventListener('click',()=>{document.getElementById('forecast-consent').remove();document.getElementById('forecast-content').hidden=false;loadSection('2week','2week.html','pred-overview','forecast-overview-date','2週間予報');loadToday();loadSection('2week+','2week+.html','pred-detail','forecast-detail-date','2週間便別詳細');});
document.querySelectorAll('[data-direction]').forEach(b=>b.addEventListener('click',()=>{direction=b.dataset.direction;document.querySelectorAll('[data-direction]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});loadToday();}));

// 新しいHTMLが公開されたらページを開いたままでも自動更新（60秒間隔）。
setInterval(()=>{if(document.getElementById('forecast-content')?.hidden===false){
 loadSection('2week','2week.html','pred-overview','forecast-overview-date','2週間予報');
 loadToday();
 loadSection('2week+','2week+.html','pred-detail','forecast-detail-date','2週間便別詳細');
}},60000);

// 保存済み予測の閲覧。最新表示用の選択処理は変更しない。
const historyGroups=[
 ['2週間予報','2week','2week.html'],
 ['当日予報・大分空港行','today','大分空港行today.html'],
 ['当日予報・西大分ターミナル行','today','西大分行today.html'],
 ['2週間の便別詳細','2week+','2week+.html']
];
let historyLoaded=false;
async function renderForecastHistory(){
 const target=document.getElementById('forecast-history-list');
 if(!target)return;
 target.textContent='保存済みファイルを確認しています…';
 const groups=new Map();
 try{
  const folders=[...new Set(historyGroups.map(x=>x[1]))];
  await Promise.all(folders.map(async folder=>{groups.set(folder,await filesIn(folder));}));
 }catch(e){target.textContent='一覧を取得できませんでした。GitHub Pages公開時に確認してください（'+e.message+'）。';return;}
 if([...groups.values()].some(v=>!v)){
  target.textContent='ローカルプレビューではフォルダー内の全ファイルを列挙できません。GitHub Pagesで公開すると保存済みHTMLの一覧を表示します。';return;
 }
 target.replaceChildren();
 for(const [label,folder,suffix] of historyGroups){
  const section=document.createElement('section');section.className='forecast-history-group';
  const h=document.createElement('h3');h.textContent=label;section.append(h);
  const matches=groups.get(folder).filter(f=>f.type==='file' && /^\d{8}/.test(f.name) && f.name===f.name.slice(0,8)+suffix).sort((a,b)=>b.name.localeCompare(a.name));
  if(!matches.length){const p=document.createElement('p');p.textContent='保存されたファイルはありません。';section.append(p);}
  else{const ul=document.createElement('ul');for(const f of matches){const li=document.createElement('li'),a=document.createElement('a');a.href=folder+'/'+encodeURIComponent(f.name);a.target='_blank';a.rel='noopener noreferrer';a.textContent=f.name.slice(0,4)+'/'+f.name.slice(4,6)+'/'+f.name.slice(6,8)+'　原本を開く ↗';li.append(a);ul.append(li);}section.append(ul);}
  target.append(section);
 }
 historyLoaded=true;
}
document.getElementById('forecast-history-toggle')?.addEventListener('click',async e=>{
 const panel=document.getElementById('forecast-history-panel');const open=panel.hidden;
 panel.hidden=!open;e.currentTarget.setAttribute('aria-expanded',String(open));e.currentTarget.textContent=open?'過去の予測結果を閉じる ▴':'過去の予測結果を見る ▾';
 if(open)await renderForecastHistory();
});
