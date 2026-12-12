// LEDGER: 가계부. 날짜별 내역을 쌓고 DAY / WEEK / MONTH 영수증으로 출력
// 한 주는 월요일 시작
import { S, save } from '../store.js';
import { $, app, esc, today, ymd } from '../util.js';
import { render } from '../engine.js';
import { seg, bindSeg, pvBlock, bindPreview, later } from '../ui.js';

const LG = () => S.ledger;

let sel = today(), mode = 'day';
const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

/* ---------- 날짜 계산 ---------- */
const toD = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const toS = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const addDays = (s, n) => { const d = toD(s); d.setDate(d.getDate() + n); return toS(d); };
const monday = s => { const d = toD(s); return addDays(s, -((d.getDay() + 6) % 7)); };
const won = n => (+n || 0).toLocaleString('ko-KR');
const onDay = s => LG().entries.filter(e => e.date === s);
const sum = list => list.reduce((t, e) => t + (+e.amount || 0), 0);

// 분류별 합계 [[분류, 금액], …] 큰 순서. 분류 없는 내역은 제외
const byCat = list => {
  const m = {}; list.forEach(e => { if (e.cat) m[e.cat] = (m[e.cat] || 0) + (+e.amount || 0); });
  return Object.entries(m).sort((a, b) => b[1] - a[1]);
};
// 지난 날 수 (미래 날짜는 평균에서 제외)
const elapsed = (from, to) => { const t = today(); if (from > t) return 0; const end = to < t ? to : t; return Math.round((toD(end) - toD(from)) / 864e5) + 1; };

/* ---------- 출력 레이아웃 ---------- */
function buildDay(s) {
  const list = onDay(s).filter(e => e.item.trim() || +e.amount);
  return L => {
    L.text('SPENDING', { align: 'center', bold: true, size: 24 });
    L.text(`${ymd(s)} ${DOW[toD(s).getDay()]}`, { align: 'center' }); L.dash();
    list.forEach(e => { L.row(e.item || '-', won(e.amount)); if (e.cat) L.text('  ' + e.cat, { size: 13 }); });
    if (!list.length) L.text('-');
    L.rule(); L.row('ITEMS', String(list.length)); L.row('TOTAL', 'KRW ' + won(sum(list)), { bold: true });
    L.barcode('d' + s + list.length);
  };
}

function buildWeek(s) {
  const st = monday(s), en = addDays(st, 6), t = today();
  const list = LG().entries.filter(e => e.date >= st && e.date <= en), total = sum(list);
  return L => {
    L.text('WEEKLY SPENDING', { align: 'center', bold: true, size: 24 });
    L.text(`${ymd(st)}–${ymd(en).slice(3)}`, { align: 'center' }); L.dash();
    for (let i = 0; i < 7; i++) {
      const d = addDays(st, i), v = sum(onDay(d));
      L.row(`${DOW[toD(d).getDay()]} ${d.slice(8)}`, d > t && !v ? '-' : won(v));
    }
    const cats = byCat(list);
    if (cats.length) { L.dash(); cats.forEach(([c, v]) => L.row(c, won(v))); }
    L.rule();
    const n = elapsed(st, en); L.row('AVG / DAY', n ? won(Math.round(total / n)) : '-');
    L.row('TOTAL', 'KRW ' + won(total), { bold: true }); L.barcode('w' + st + list.length);
  };
}

function buildMonth(s) {
  const st = s.slice(0, 8) + '01', d0 = toD(st), en = toS(new Date(d0.getFullYear(), d0.getMonth() + 1, 0));
  const list = LG().entries.filter(e => e.date >= st && e.date <= en), total = sum(list);
  // 월 안의 주 (월요일 시작, 월 경계에서 자름)
  const weeks = []; let w = st;
  while (w <= en) { const we = addDays(monday(w), 6) < en ? addDays(monday(w), 6) : en; weeks.push([w, we]); w = addDays(we, 1); }
  return L => {
    L.text('MONTHLY SPENDING', { align: 'center', bold: true, size: 24 });
    L.text(st.slice(0, 7).replace('-', '.'), { align: 'center' }); L.dash();
    const cats = byCat(list);
    if (cats.length) {
      L.text('BY CATEGORY', { bold: true });
      const max = cats[0][1] || 1; cats.forEach(([c, v]) => { L.row(c, won(v)); L.bar(v / max); });
      L.dash();
    }
    L.text('BY WEEK', { bold: true });
    weeks.forEach(([a, b], i) => { const v = sum(list.filter(e => e.date >= a && e.date <= b)); L.row(`W${i + 1} ${a.slice(5).replace('-', '.')}–${b.slice(8)}`, a > today() && !v ? '-' : won(v)); });
    L.rule();
    L.row('DAYS SPENT', String(new Set(list.filter(e => +e.amount).map(e => e.date)).size));
    const n = elapsed(st, en); L.row('AVG / DAY', n ? won(Math.round(total / n)) : '-');
    L.row('TOTAL', 'KRW ' + won(total), { bold: true }); L.barcode('m' + st + list.length);
  };
}

const B = { day: buildDay, week: buildWeek, month: buildMonth };
const redraw = () => later(() => render(B[mode](sel), `ledger-${mode}-${sel}.png`));

/* ---------- 화면: 월간 달력 + 선택한 날의 내역 ---------- */
const newEntry = () => ({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), date: sel, item: '', amount: '', cat: '' });
const filled = e => e.item.trim() || +e.amount;
const kWon = n => n >= 10000 ? Math.round(n / 1000) + 'k' : won(n);

function calendar() {
  const first = sel.slice(0, 8) + '01', start = monday(first), d0 = toD(first);
  const last = toS(new Date(d0.getFullYear(), d0.getMonth() + 1, 0));
  const end = addDays(monday(last), 6), t = today();
  let h = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'].map(x => `<div class="ch">${x}</div>`).join('');
  for (let d = start; d <= end; d = addDays(d, 1)) {
    const v = sum(onDay(d)), cls = [d < first || d > last ? 'o' : '', d === t ? 't' : '', d === sel ? 'on' : ''].join(' ');
    h += `<button type="button" class="cd ${cls}" data-d="${d}" aria-label="${ymd(d)}${v ? ' ' + won(v) + '원' : ''}">${+d.slice(8)}<small>${v ? kWon(v) : ''}</small></button>`;
  }
  return h;
}

function view() {
  const lg = LG();
  // 다른 날의 빈 줄은 정리하고, 선택한 날에는 입력 줄을 하나 보장
  lg.entries = lg.entries.filter(e => e.date === sel || filled(e));
  let rows = onDay(sel);
  if (!rows.length) { lg.entries.push(newEntry()); rows = onDay(sel); }
  const ym = sel.slice(0, 7), mTotal = sum(lg.entries.filter(e => e.date.startsWith(ym)));
  const catOpts = v => `<option value="">—</option>${lg.cats.map(c => `<option ${c === v ? 'selected' : ''}>${esc(c)}</option>`).join('')}`;

  app().innerHTML = `<div class="calh"><button class="btn sm" id="pm" type="button" aria-label="지난달">‹</button><h2 style="margin:0">${ym.replace('-', '.')}</h2><button class="btn sm" id="nm" type="button" aria-label="다음 달">›</button></div>
  <div class="calt"><span>TOTAL</span><span>KRW ${won(mTotal)}</span></div>
  <div class="cal">${calendar()}</div>
  <div class="bar" style="justify-content:space-between;margin-top:8px"><button class="btn sm" id="tdy" type="button">TODAY</button><span class="hint">날짜를 누르면 그날 내역을 적습니다</span></div>
  <div class="dash"></div>
  <div class="bar" style="justify-content:space-between"><h2 style="margin:0">${ymd(sel)} ${DOW[toD(sel).getDay()]}</h2><span id="dsum"></span></div>
  <div class="srow lrow hint" style="margin-top:8px"><span>ITEM</span><span>AMOUNT</span><span>CATEGORY</span><span></span></div>
  ${rows.map(e => `<div class="srow lrow"><input class="inp" data-id="${esc(e.id)}" data-f="item" value="${esc(e.item)}" placeholder="라떼"><input class="inp" data-id="${esc(e.id)}" data-f="amount" inputmode="numeric" value="${esc(e.amount ? won(e.amount) : '')}" placeholder="0"><select class="inp" data-id="${esc(e.id)}" data-f="cat">${catOpts(e.cat)}</select><button type="button" data-rm="${esc(e.id)}" aria-label="삭제">×</button></div>`).join('')}
  <div class="bar" style="margin-top:8px"><button class="btn sm" id="ar" type="button">+ ITEM</button></div>
  <div class="dash"></div>
  <div class="sr"><span>PRINT</span>${seg('mode', [['day', 'DAY'], ['week', 'WEEK'], ['month', 'MONTH']], mode)}</div>
  ${pvBlock()}`;

  const go = s => { sel = s; view(); };
  const shiftMonth = n => { const d = toD(sel.slice(0, 8) + '01'); d.setMonth(d.getMonth() + n); go(toS(d)); };
  $('#pm').onclick = () => shiftMonth(-1); $('#nm').onclick = () => shiftMonth(1); $('#tdy').onclick = () => go(today());
  app().querySelectorAll('[data-d]').forEach(b => b.onclick = () => go(b.dataset.d));

  const find = id => lg.entries.find(x => x.id === id);
  // 입력 중에는 달력 칸과 합계만 고친다 (화면 전체를 다시 그리지 않음)
  const refresh = () => {
    $('#dsum').textContent = won(sum(onDay(sel)));
    const c = app().querySelector(`[data-d="${sel}"] small`); if (c) { const v = sum(onDay(sel)); c.textContent = v ? kWon(v) : ''; }
    app().querySelector('.calt span:last-child').textContent = 'KRW ' + won(sum(lg.entries.filter(e => e.date.startsWith(ym))));
  };
  refresh();
  app().querySelectorAll('[data-f]').forEach(inp => inp.oninput = inp.onchange = () => {
    const e = find(inp.dataset.id), f = inp.dataset.f;
    e[f] = f === 'amount' ? inp.value.replace(/\D/g, '') : inp.value;
    save(); refresh(); redraw();
  });
  // 금액 칸: 입력 중엔 숫자만, 벗어나면 쉼표
  app().querySelectorAll('[data-f=amount]').forEach(inp => {
    inp.onfocus = () => { inp.value = find(inp.dataset.id).amount; };
    inp.onblur = () => { const a = find(inp.dataset.id).amount; inp.value = a ? won(a) : ''; };
  });
  // 품목·금액에서 Enter → 새 줄
  app().querySelectorAll('[data-f=item],[data-f=amount]').forEach(inp => inp.onkeydown = ev => {
    if (ev.key !== 'Enter') return; lg.entries.push(newEntry()); save(); view();
    const n = app().querySelectorAll('[data-f=item]'); n[n.length - 1].focus();
  });
  app().querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { lg.entries = lg.entries.filter(x => x.id !== b.dataset.rm); save(); view(); });
  $('#ar').onclick = () => { lg.entries.push(newEntry()); save(); view(); const n = app().querySelectorAll('[data-f=item]'); n[n.length - 1].focus(); };
  bindSeg((k, v) => { if (k === 'mode') { mode = v; redraw(); } });
  bindPreview(redraw); redraw();
}

// 다른 탭으로 갈 때 비어 있는 줄 정리
const leave = () => { LG().entries = LG().entries.filter(filled); save(); };

export default { id: 'ledger', label: 'LEDGER', view, redraw, leave };
