/* 時刻表。元のLED・表デザインを保持。calendarが空なら明確に案内する。
 * ★?preview=1 で入力済みの便を確認用表示。公開ダイヤとは扱わない。
 */
const D = TIMETABLE_DATA;
const query = new URLSearchParams(location.search);
const preview = query.get('preview') === '1';
const fixed = /^\d{4}-\d{2}-\d{2}$/.test(query.get('date') || '') && /^([01]\d|2[0-3]):[0-5]\d$/.test(query.get('time') || '');
let direction = 'airport';
let cruiseDirection = 'beppu';
let statusData = null;
let statusError = '';
const escapeText = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const toMinutes = time => Number(time.slice(0,2))*60+Number(time.slice(3,5));
  // 元日は毎年祝日。その他の祝日は登録リストまたは運航記録APIを参照する。
  function isHoliday(date) {
    return date.slice(5)==='01-01' || D.holidays.includes(date) ||
      (statusData?.date===date && statusData?.holiday?.isHoliday===true);
  }
function nowJST() {
  if (fixed) return {date:query.get('date'),time:query.get('time'),second:'00'};
  const v = Object.fromEntries(new Intl.DateTimeFormat('en-US', {timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(p=>[p.type,p.value]));
  return {date:`${v.year}-${v.month}-${v.day}`,time:`${v.hour}:${v.minute}`,second:v.second};
}
function applicableRule(date) {
  if (preview && !D.calendar.length && D.diagrams.supplied_example) return {name:'確認用プレビュー',diagram:'supplied_example',validFrom:'未設定',validTo:'未設定',preview:true};
  const day = new Date(date+'T12:00:00Z').getUTCDay();
  const type = isHoliday(date)||day===0?'sunhol':day===6?'sat':'weekday';
  return D.calendar.map((r,i)=>({...r,i})).filter(r=>r.validFrom<=date&&date<=r.validTo&&(!r.match?.dates||r.match.dates.includes(date))&&(!r.match?.weekdays||r.match.weekdays.includes(day))&&(!r.match?.dayTypes||r.match.dayTypes.includes(type))).sort((a,b)=>(b.priority||0)-(a.priority||0)||b.validFrom.localeCompare(a.validFrom)||b.i-a.i)[0]||null;
}
  // ホーバーとタクシーは異なる改正日を持つため、適用規則を別々に選択する。
  function taxiRule(date) {
    const calendar = TAXI_DATA.calendar || [];
    const day = new Date(date+'T12:00:00Z').getUTCDay();
    const type = isHoliday(date) || day===0 ? 'sunhol' : day===6 ? 'sat' : 'weekday';
    return calendar.map((r,i)=>({...r,i}))
      .filter(r=>r.validFrom<=date && date<=r.validTo &&
        (!r.match?.dates || r.match.dates.includes(date)) &&
        (!r.match?.weekdays || r.match.weekdays.includes(day)) &&
        (!r.match?.dayTypes || r.match.dayTypes.includes(type)))
      .sort((a,b)=>(b.priority||0)-(a.priority||0) || b.validFrom.localeCompare(a.validFrom) || b.i-a.i)[0] || null;
  }
  function rowsFor(rule,key,tRule) {
    if (key.startsWith('taxi')) {
      if (!tRule || tRule.diagram==='none') return [];
      return TAXI_DATA.diagrams[tRule.diagram]?.[key] || [];
    }
    if (!rule || rule.diagram==='none') return [];
    return D.diagrams[rule.diagram]?.services?.[key] || [];
  }
  function nextHoverId(rule, hoverKey, now) {
    return rowsFor(rule,hoverKey).find(r=>toMinutes(r.dep)>=toMinutes(now.time) && !isCancelled(r) && !isNotScheduled(r))?.flightId || null;
  }
// 運用番号は末尾の枝番だけ除去。例: 1A-1 -> 1A。1A と 10A を誤照合しない。
function parentFlightId(row) {
  return row.hoverFlightId || String(row.flightId || '').replace(/-\d+$/, '');
}
function recordStatus(row) {
  const key = parentFlightId(row);
  return key ? statusData?.statuses?.[key]?.status || 'unknown' : 'unknown';
}
function isNotScheduled(row) { return recordStatus(row) === 'not_scheduled'; }

function isCancelled(row) { return recordStatus(row) === 'cancelled'; }
function remaining(n) { return n<=1?'まもなく発車':n>=60?`あと${Math.floor(n/60)}時間${n%60?n%60+'分':''}`:`あと${n}分`; }
function led(key,title,id,rule,now) {
  const rows = rowsFor(rule,key).filter(r=>toMinutes(r.dep)>=toMinutes(now.time)&&!isCancelled(r)&&!isNotScheduled(r));
  let html = `<div class="led-title"><span class="led-badge">ホーバー</span>${title}</div>`;
  if (!rule) html += '<p class="led-message">適用期間が未設定です</p>';
  else if (rule.diagram==='none') html += '<p class="led-message">本日は運休です</p>';
  else if (!rows.length) html += '<p class="led-message">本日の運行は終了しました</p>';
  else {
    const first=rows[0];
    html += `<div class="led-line"><span class="led-time">${escapeText(first.dep)}</span>発 <span class="led-arr">${escapeText(first.arr)}着</span><span class="led-count">${remaining(toMinutes(first.dep)-toMinutes(now.time))}</span></div>`;
    if (rows[1]) html += `<div class="led-next">次 ${escapeText(rows[1].dep)}発 ${escapeText(rows[1].arr)}着</div>`;
  }
  document.getElementById(id).innerHTML = html;
}
  function column(key,title,from,to,rule,now,tRule) {
    const taxi=key.startsWith('taxi');
    const activeRule=taxi?tRule:rule;
    // タクシーはホーバーの「次発」に対応する便だけを次発扱いする。
    // 空港行のタクシーが既に発車済みなら、過去の便を次発と表示しない。
    const hoverKey=key==='taxi_to_nishioita'?'hover_to_airport':'hover_to_nishioita';
    const linkedId=taxi?nextHoverId(rule,hoverKey,now):null;
    const rows=rowsFor(rule,key,tRule).filter(r=>!isNotScheduled(r) && (!taxi || (rule && rule.diagram!=='none' &&
      rowsFor(rule,hoverKey).some(h=>h.flightId===parentFlightId(r) && !isNotScheduled(h)))));
    const next=taxi?rows.findIndex(r=>linkedId && parentFlightId(r)===linkedId && toMinutes(r.dep)>=toMinutes(now.time) && !isCancelled(r)):
      rows.findIndex(r=>toMinutes(r.dep)>=toMinutes(now.time)&&!isCancelled(r));
    let html=`<div class="tt-service-wrap"><h2 class="tt-service-name ${taxi?'taxi':''}">${taxi?'ホーバータクシー':'ホーバークラフト'}</h2>`+
      `<section class="tt-col ${taxi?'taxi':''}"><header><strong>${escapeText(title)}</strong></header>`+
      `<div class="tt-row heading"><span><span class="tt-stop-label">${escapeText(from)}</span> <small class="tt-action">発</small></span><span><span class="tt-stop-label">${escapeText(to)}</span> <small class="tt-action">着</small></span></div>`;
    if (!activeRule || activeRule.diagram==='none' || !rows.length) html += `<div class="tt-empty">${!activeRule?'ダイヤの適用期間が未設定です':activeRule.diagram==='none'?'本日は運休です':'本日の運行はありません'}</div>`;
    rows.forEach((r,i)=>{
      const cancel=isCancelled(r);
      html += `<div class="tt-row ${!cancel&&i===next?'next':''} ${toMinutes(r.dep)<toMinutes(now.time)?'past':''}">`+
        (!cancel&&i===next?'<span class="tt-chip">次発</span>':'')+
        `<span class="tt-time ${cancel?'tt-cancel-text':''}">${escapeText(r.dep)}</span><span class="tt-time tt-arr ${cancel?'tt-cancel-text':''}">${escapeText(r.arr)}</span>`+
        (cancel?'<span class="tt-cancel-chip">運休</span>':'')+
        (r.note?`<span class="tt-note">${escapeText(r.note)}</span>`:'')+'</div>';
    });
    if (taxi && activeRule && activeRule.diagram!=='none' && rows.length && next<0 && linkedId) {
      html += '<div class="tt-empty">ホーバー次発便に接続するタクシーの次発案内はありません</div>';
    }
    return html+'</section></div>';
  }
// 周遊便は実際に登録された運航日だけ表示。未登録の日は運航なし。
function cruiseRows(rows, date) {
  const day = new Date(date+'T12:00:00Z').getUTCDay();
  const type = isHoliday(date) || day===0 ? 'sunhol' : day===6 ? 'sat' : 'weekday';
  return (rows || []).filter(r => {
    // Explicit calendar condition required. Unspecified cruise service is not assumed daily.
    if (!Array.isArray(r.days) && !Array.isArray(r.dayTypes) && !Array.isArray(r.dates)) return false;
    return (!r.days || r.days.includes(day)) &&
      (!r.dayTypes || r.dayTypes.includes(type)) &&
      (!r.dates || r.dates.includes(date)) && !isNotScheduled(r);
  });
}
function cruiseColumn(rows, title, from, to, now) {
  const taxi = title === 'ホーバータクシー';
  const next = rows.findIndex(r => toMinutes(r.dep)>=toMinutes(now.time) && !isCancelled(r));
  return `<div class="tt-service-wrap"><h2 class="tt-service-name ${taxi?'taxi':''}">${title}</h2>`+
    `<section class="tt-col ${taxi?'taxi':''}"><header><strong>${from} → ${to}</strong></header>`+
    `<div class="tt-row heading"><span><span class="tt-stop-label">${from}</span> <small class="tt-action">発</small></span><span><span class="tt-stop-label">${to}</span> <small class="tt-action">着</small></span></div>`+
    (rows.length ? rows.map((r,i)=>{
      const cancel=isCancelled(r);
      return `<div class="tt-row ${!cancel&&i===next?'next':''}">`+
        (!cancel&&i===next?'<span class="tt-chip">次発</span>':'')+
        `<span class="tt-time ${cancel?'tt-cancel-text':''}">${escapeText(r.dep)}</span><span class="tt-time tt-arr ${cancel?'tt-cancel-text':''}">${escapeText(r.arr)}</span>`+
        (cancel?'<span class="tt-cancel-chip">運休</span>':'')+(r.note?`<small class="tt-note">${escapeText(r.note)}</small>`:'')+'</div>';
    }).join(''):'<div class="tt-empty">本日の運行はありません</div>')+'</section></div>';
}
function renderCruise(rule, now) {
  const type = cruiseDirection==='beppu'?'beppu':'airport';
  const data = rule?.diagram==='none'?null:CRUISE_DATA.diagrams[rule?.diagram]?.[type];
  const stop = type==='beppu'?'西大分ターミナル':'大分空港';
  const hover=cruiseRows(data?.hover,now.date);
  const before=cruiseRows(data?.taxi_before,now.date);
  const after=cruiseRows(data?.taxi_after,now.date);
  // LEDは上部の1つの掲示板に両方の周遊便を常時表示する。
  // 空港アクセス便の2枠には触れない。
  for (const [kind,id,label] of [
    ['beppu','led-beppu','別府湾周遊便'],
    ['airport','led-cruise-airport','空港周遊便']
  ]) {
    const scheduled = cruiseRows(CRUISE_DATA.diagrams[rule?.diagram]?.[kind]?.hover,now.date);
    const upcoming = scheduled.filter(r=>toMinutes(r.dep)>=toMinutes(now.time)&&!isCancelled(r));
    const html = `<div class="led-title"><span class="led-badge">ホーバー</span>${label}</div>`+
      (!rule || !upcoming.length ? '<p class="led-message">本日の運行は終了しました</p>' :
      `<div class="led-line"><span class="led-time">${upcoming[0].dep}</span>発 <span class="led-arr">${upcoming[0].arr}着</span><span class="led-count">${remaining(toMinutes(upcoming[0].dep)-toMinutes(now.time))}</span></div>`+
      (upcoming[1]?`<div class="led-next">次 ${upcoming[1].dep}発 ${upcoming[1].arr}着</div>`:''));
    document.getElementById(id).innerHTML=html;
  }
  const cols=[['ホーバークラフト',stop,stop,hover]];
  const flow=document.getElementById('cruise-flow');flow.classList.toggle('single',cols.length===1);
  flow.innerHTML=cols.map(([title,from,to,items],i)=>(i?'<div class="tt-arrow" aria-hidden="true">▶</div>':'')+cruiseColumn(items,title,from,to,now)).join('');
}
function render() {
  const now=nowJST(),rule=applicableRule(now.date),tRule=taxiRule(now.date),date=new Date(now.date+'T12:00:00Z');
  document.getElementById('tt-date').textContent=`${date.getUTCMonth()+1}月${date.getUTCDate()}日(${['日','月','火','水','木','金','土'][date.getUTCDay()]})`;
  document.getElementById('tt-clock').textContent=now.time+':'+now.second;
  renderCruise(rule,now);
  document.getElementById('cruise-applied').textContent=rule?`${rule.name}（${rule.validFrom}～${rule.validTo}）／周遊便は設定日のみ運航`:'適用ダイヤがありません';
  led('hover_to_airport','大分空港行','led-airport',rule,now);
  led('hover_to_nishioita','西大分ターミナル行','led-nishioita',rule,now);
  document.getElementById('tt-applied').textContent=!rule?'適用期間が未設定です。timetable-data.js の calendar を設定してください。':rule.preview?'【確認用】登録済みの便を表示しています。実際の運航ダイヤではありません。':`${rule.name}・${D.diagrams[rule.diagram]?.name||''}（${rule.validFrom}～${rule.validTo}）`;
  const s=D.labels.stops;
  const cols=direction==='airport'?[['taxi_to_nishioita','西大分ターミナル行',s.city,s.nishioita],['hover_to_airport','大分空港行',s.nishioita,s.airport]]:[['hover_to_nishioita','西大分ターミナル行',s.airport,s.nishioita],['taxi_from_nishioita','大分駅南口行',s.nishioita,s.city]];
  const shown=D.display.showTaxi===false?cols.filter(c=>c[0].startsWith('hover')):cols;
  const flow=document.getElementById('tt-flow');flow.classList.toggle('single',shown.length===1);
  flow.innerHTML=shown.map((c,i)=>(i?'<div class="tt-arrow" aria-hidden="true">▶</div>':'')+column(...c,rule,now,tRule)).join('');
  const status=document.getElementById('status-message');
  if (status) status.textContent=statusError?'運行記録APIに接続できません。運休情報は未確認です。':statusData?'非公式運行記録と照合した情報です。':'運休情報を確認しています…';
}
async function refresh() {
  try {statusData=await getOperationStatus(nowJST().date);statusError='';}
  catch(error) {statusData=null;statusError=error.message;}
  render();
}
document.querySelectorAll('[data-dir]').forEach(button=>button.addEventListener('click',()=>{
  direction=button.dataset.dir;
  document.querySelectorAll('[data-dir]').forEach(b=>b.setAttribute('aria-selected',String(b===button)));
  render();
}));
render();refresh();setInterval(render,1000);setInterval(refresh,60000);

// 周遊便専用タブ。空港アクセス便の切替状態には影響しません。
document.querySelectorAll('[data-cruise]').forEach(button=>button.addEventListener('click',()=>{
  cruiseDirection=button.dataset.cruise;
  document.querySelectorAll('[data-cruise]').forEach(b=>b.setAttribute('aria-selected',String(b===button)));
  render();
}));

// Static all-services catalogue: deliberately independent of API, date and weekday filtering.
function staticColumn(rows,title,from,to) {
  const taxi = title === 'ホーバータクシー';
  const items = rows || [];
  return `<div class="tt-service-wrap"><h2 class="tt-service-name ${taxi?'taxi':''}">${title}</h2>`+
    `<section class="tt-col ${taxi?'taxi':''}"><header><strong>${escapeText(from)} → ${escapeText(to)}</strong></header>`+
    `<div class="tt-row heading"><span><span class="tt-stop-label">${escapeText(from)}</span> <small class="tt-action">発</small></span><span><span class="tt-stop-label">${escapeText(to)}</span> <small class="tt-action">着</small></span></div>`+
    (items.length ? items.map(r=>`<div class="tt-row"><span class="tt-time">${escapeText(r.dep)}</span><span class="tt-time tt-arr">${escapeText(r.arr)}</span>${r.note?`<span class="tt-note">備考：${escapeText(r.note)}</span>`:''}</div>`).join('') : '<div class="tt-empty">登録便はありません</div>')+
    '</section></div>';
}
function renderAllCruise() {
  const root=document.getElementById('cruise-all-list');
  if (!root) return;
  root.replaceChildren();
  // Show every configured diagram, even outside its active period.
  const diagrams=Object.keys(D.diagrams);
  diagrams.forEach(diagram=>{
    const main=D.diagrams[diagram]?.services||{};
    const taxi=TAXI_DATA.diagrams[diagram]||{};
    const cruise=CRUISE_DATA.diagrams[diagram]||{};
    const sections=[
      ['大分空港行',[
        ['ホーバータクシー','大分駅南口','西大分ターミナル',taxi.taxi_to_nishioita],
        ['ホーバークラフト','西大分ターミナル','大分空港',main.hover_to_airport]]],
      ['西大分ターミナル行',[
        ['ホーバークラフト','大分空港','西大分ターミナル',main.hover_to_nishioita],
        ['ホーバータクシー','西大分ターミナル','大分駅南口',taxi.taxi_from_nishioita]]],
      ['別府湾周遊便', [['ホーバークラフト','西大分ターミナル','西大分ターミナル',cruise.beppu?.hover]]],
      ['空港周遊便', [['ホーバークラフト','大分空港','大分空港',cruise.airport?.hover]]]
    ];
    if(diagrams.length>1){const heading=document.createElement('h3');heading.textContent=D.diagrams[diagram].name||diagram;root.append(heading);}
    sections.forEach(([label,columns])=>{
      const group=document.createElement('section');group.className='cruise-all-group';
      const heading=document.createElement('h3');heading.textContent=label;group.append(heading);
      const flow=document.createElement('div');flow.className='tt-flow cruise-flow static-flow'+(columns.length===1?' single':'');
      flow.innerHTML=columns.map(([title,from,to,rows],i)=>(i?'<div class="tt-arrow" aria-hidden="true">▶</div>':'')+staticColumn(rows,title,from,to)).join('');
      group.append(flow);root.append(group);
    });
  });
    // 独立改正されたタクシーのダイヤも全便展開から確認できるようにする。
    Object.keys(TAXI_DATA.diagrams).filter(id=>!diagrams.includes(id)).forEach(id=>{
      const taxi=TAXI_DATA.diagrams[id];
      const heading=document.createElement('h3');
      heading.textContent='ホーバータクシー登録ダイヤ：'+id;
      root.append(heading);
      for(const [title,from,to,rows] of [
        ['大分駅南口 → 西大分ターミナル','大分駅南口','西大分ターミナル',taxi.taxi_to_nishioita],
        ['西大分ターミナル → 大分駅南口','西大分ターミナル','大分駅南口',taxi.taxi_from_nishioita]
      ]) {
        const group=document.createElement('section');group.className='cruise-all-group';
        group.innerHTML=staticColumn(rows,'ホーバータクシー',from,to);
        root.append(group);
      }
    });
}
renderAllCruise();
