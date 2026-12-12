// READING: 읽는 동안의 LIBRARY CARD, 다 읽은 뒤의 READING RECEIPT
import { S, save } from '../store.js';
import { $, app, esc, today, ymd, dow, pick } from '../util.js';
import { dims, measure, render } from '../engine.js';
import { seg, bindSeg, pvBlock, bindPreview, later, confirm2 } from '../ui.js';

const UNIT = { pages: ['PAGES', 'p', 'p.'], episodes: ['EPISODES', 'ep', 'ep.'], vols: ['VOLS', 'vol', 'vol.'] };
let cur = null, mode = 'card', slots = 10, cols = 2;
const no4 = n => String(n).padStart(4, '0');
// 목록용 기간: 26.12.05–12.10 (같은 해면 끝 날짜의 연도 생략), 읽는 중이면 26.12.11–READING
const period = b => {
  const st = ymd(b.start) || '__.__.__';
  if (!b.finish) return st + '–READING';
  const fi = ymd(b.finish);
  return st + '–' + (b.start && b.start.slice(0, 4) === b.finish.slice(0, 4) ? fi.slice(3) : fi);
};

/* ---------- 출력 레이아웃 ---------- */
function buildCard(b, n = slots) {
  const u = UNIT[b.unit || 'pages'];
  return L => {
    L.text('LIBRARY CARD', { align: 'center', bold: true }); L.rule();
    L.box([['TITLE /', b.title || ''], ['AUTHOR /', b.author || ''], ['PUB /', b.pub || ''], ['LENGTH /', b.length ? b.length + ' ' + u[1] : '']]);
    L.row(`OUT ${ymd(b.start) || '__.__.__'}`, 'IN __.__.__', { size: 15 }); L.gap(6);
    L.stars('RATING', 0, 16, 15); L.dash();
    L.blanks(n, cols, u[2]); L.rule(); L.stamp('RETURNED', 'date');
  };
}

// 맨 아래 문구 (책마다 하나가 정해짐)
const READ_FOOT = [
  ['NO REFUNDS ON TIME SPENT READING.', "THAT'S A WRAP"],
  ['THE BOOK ENDS.', 'THE THOUGHTS STAY.'],
  ['BOOKMARK REMOVED.', 'STORY KEPT.'],
  ['ONE MORE CHAPTER', 'WAS NEVER JUST ONE.'],
  ['SHELVE THE BOOK,', 'KEEP THE PAGES.'],
  ['PAGES TURNED: ALL.', 'SEE YOU IN THE NEXT BOOK.'],
  ['READ RECEIPT CONFIRMED.', 'THANK YOU FOR READING'],
  ['NO LATE FEES.', 'TAKE YOUR TIME NEXT TIME.'],
];
// 표시한 쪽을 [쪽, 개수]로 묶기 (같은 쪽에 인용구가 여러 개일 수 있음)
const grouped = marks => { const m = new Map(); [...marks].sort((x, y) => x - y).forEach(p => m.set(p, (m.get(p) || 0) + 1)); return [...m]; };
const days = (a, b) => { if (!a || !b) return 0; const t = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }; return Math.round((t(b) - t(a)) / 864e5) + 1; };

function buildReceipt(b) {
  const u = UNIT[b.unit || 'pages'], marks = b.marks || [], g = grouped(marks);
  const d = days(b.start, b.finish), printed = today();
  return L => {
    L.title(['READING', 'RECEIPT']); L.text('BRANCH: BOOKSHELF', { align: 'center' });
    L.text('OPEN 00:00 - 24:00 (24H)', { align: 'center' }); L.rule();
    L.row('RECEIPT #', no4(b.no)); L.row('TITLE', b.title || ''); L.row('AUTHOR', b.author || ''); L.row('PUBLISHER', b.pub || '');
    L.row('START', ymd(b.start)); L.row('FINISH', ymd(b.finish));
    L.stars('RATING', b.rating || 0, 16); L.dash();
    L.text('MARKED', { size: 15 });
    g.forEach(([p, n]) => L.row(`${n} x ${u[2]}${p}`, b.length ? Math.round(p / b.length * 100) + '%' : ''));
    if (!g.length) L.text('NO MARKS');
    L.dash(); L.row('SUBTOTAL MARKED', String(marks.length)); L.rule();
    L.total('TOTAL', b.length ? `${b.length} ${u[0]}` : '-');
    L.row('AMOUNT', d ? `${d} DAY${d > 1 ? 'S' : ''}` : '-'); L.dash();
    L.barcode(b.id, printed.replace(/-/g, ''));
    L.foot(pick(READ_FOOT, b.id));
  };
}

function redraw() {
  if (!cur) return;
  later(() => {
    const nm = `${mode}-${(cur.title || 'book').slice(0, 20)}.png`;
    if (mode !== 'card') return render(buildReceipt(cur), nm);
    // 라벨이면 길이에 맞을 때까지 칸 수를 줄인다
    let n = slots; const H = dims()[1];
    if (H) while (n > cols && measure(buildCard(cur, n)) > H) n -= cols;
    render(buildCard(cur, n), nm, n < slots ? `라벨 길이에 맞춰 칸을 ${n}개로 줄였습니다.` : '');
  });
}

/* ---------- 화면: 책 목록 ---------- */
function vList() {
  const bs = [...S.books].sort((a, b) => (a.finish ? 1 : 0) - (b.finish ? 1 : 0) || b.no - a.no);
  app().innerHTML = `<div class="bar" style="justify-content:space-between"><h2 style="margin:0">BOOKS · ${bs.length}</h2><button class="btn pri" id="add" type="button">+ ADD BOOK</button></div><div class="dash"></div>
  ${bs.length ? `<ul class="lst">${bs.map(b => `<li><button type="button" data-id="${esc(b.id)}"><span>${esc(b.title || '(제목 없음)')}</span><small class="meta">${b.author ? `<span class="au">${esc(b.author)}</span><span class="nw">&nbsp;·&nbsp;</span>` : ''}<span class="nw">${esc(period(b))} · ${(b.marks || []).length} MARKED</span></small></button></li>`).join('')}</ul>`
    : '<p class="hint">책을 추가하면 라이브러리 카드와 독서 영수증을 출력할 수 있습니다.</p>'}`;
  $('#add').onclick = () => {
    // 새 책 번호 = 직전에 추가한 책 번호 + 1
    const lastBook = S.books[S.books.length - 1], no = (lastBook ? +lastBook.no || 0 : 0) + 1;
    S.seq = no;
    cur = { id: Date.now().toString(36), no, title: '', author: '', pub: '', length: '', unit: 'pages', start: today(), finish: '', rating: 0, marks: [] };
    S.books.push(cur); save(); mode = 'card'; vBook();
  };
  app().querySelectorAll('[data-id]').forEach(b => b.onclick = () => {
    cur = S.books.find(x => x.id === b.dataset.id); mode = cur.finish ? 'receipt' : 'card'; vBook();
  });
}

/* ---------- 화면: 책 한 권 ---------- */
const noBtn = b => `<button type="button" class="nob hint" id="no" aria-label="번호 수정">No. ${no4(b.no)}</button>`;

function vBook() {
  const b = cur, u = UNIT[b.unit || 'pages'];
  app().innerHTML = `<div class="bar" style="justify-content:space-between"><button class="btn sm" id="back" type="button">← BOOKS</button><span id="nob">${noBtn(b)}</span></div><div class="dash"></div>
  <div class="g2">
  <label class="f f-wide">TITLE<input data-k="title" value="${esc(b.title)}" autocomplete="off"></label>
  <label class="f">AUTHOR<input data-k="author" value="${esc(b.author)}"></label>
  <label class="f">PUBLISHER<input data-k="pub" value="${esc(b.pub)}"></label>
  <label class="f">LENGTH<input data-k="length" inputmode="numeric" value="${esc(b.length)}"></label>
  <label class="f">UNIT<select data-k="unit">${Object.entries(UNIT).map(([k, v]) => `<option value="${k}" ${k === b.unit ? 'selected' : ''}>${v[0]}</option>`).join('')}</select></label>
  <label class="f">START<input type="date" data-k="start" value="${esc(b.start)}"></label>
  <label class="f">FINISH<input type="date" data-k="finish" value="${esc(b.finish)}"></label>
  </div>
  <div class="opt" style="margin-top:14px">RATING<div class="stars">${[1, 2, 3, 4, 5].map(i => `<button type="button" data-r="${i}" aria-label="${i}점">${i <= b.rating ? '★' : '☆'}</button>`).join('')}</div></div>
  <div class="opt" style="margin-top:14px">MARKED ${esc(u[0])}<div class="bar"><span>${esc(u[2])}</span><input class="inp" id="mk" inputmode="numeric" style="width:100px" placeholder="87"><button class="btn sm" id="mka" type="button">ADD</button></div>
  <div class="chips">${grouped(b.marks).map(([p, n]) => `<span class="chip">${esc(u[2])}${p}${n > 1 ? ` <b>×${n}</b>` : ''}<button type="button" data-del="${p}" aria-label="${p} 하나 삭제">−</button></span>`).join('')}</div>
  <p class="hint">같은 쪽을 다시 추가하면 개수가 늘어납니다. − 를 누르면 하나씩 줄어듭니다.</p></div>
  <div class="dash"></div>
  <div class="sr"><span>PRINT</span>${seg('mode', [['card', 'CARD'], ['receipt', 'RECEIPT']], mode)}</div>
  ${mode === 'card' ? `<div class="sr"><span>SLOTS</span>${seg('slots', [[5, '5'], [10, '10'], [20, '20']], slots)}</div><div class="sr"><span>COLS</span>${seg('cols', [[1, '1'], [2, '2']], cols)}</div>` : ''}
  ${pvBlock()}
  <div class="dash"></div><button class="btn sm" id="delb" type="button">DELETE BOOK</button>`;

  $('#back').onclick = () => { cur = null; vList(); };

  // 번호 누르면 같은 자리에 숫자 입력
  $('#no').onclick = () => {
    const w = $('#nob');
    w.innerHTML = `<span class="hint">No. </span><input class="inp" id="noi" inputmode="numeric" value="${b.no}" style="width:72px;font-size:16px;padding:2px 0;text-align:right">`;
    const i = $('#noi'); i.focus(); i.select();
    i.onkeydown = e => { if (e.key === 'Enter') i.blur(); if (e.key === 'Escape') { i.value = b.no; i.blur(); } };
    i.onblur = () => { const v = parseInt(i.value, 10); if (v > 0) { b.no = v; save(); } vBook(); };
  };

  app().querySelectorAll('[data-k]').forEach(i => i.oninput = i.onchange = () => {
    b[i.dataset.k] = i.dataset.k === 'length' ? i.value.replace(/\D/g, '') : i.value; save();
    if (i.dataset.k === 'unit') vBook(); else redraw();
  });
  app().querySelectorAll('[data-r]').forEach(s => s.onclick = () => { const r = +s.dataset.r; b.rating = b.rating === r ? 0 : r; save(); vBook(); });

  const addMk = () => { const v = parseInt($('#mk').value, 10); if (v > 0) { b.marks.push(v); save(); } vBook(); $('#mk').focus(); };
  $('#mka').onclick = addMk; $('#mk').onkeydown = e => { if (e.key === 'Enter') addMk(); };
  app().querySelectorAll('[data-del]').forEach(x => x.onclick = () => { const i = b.marks.indexOf(+x.dataset.del); if (i > -1) b.marks.splice(i, 1); save(); vBook(); });

  bindSeg((k, v) => {
    if (k === 'mode') { mode = v; return vBook(); }
    if (k === 'slots') slots = +v; if (k === 'cols') cols = +v; redraw();
  });
  confirm2($('#delb'), '한 번 더 누르면 삭제됩니다', () => { S.books = S.books.filter(x => x !== b); save(); cur = null; vList(); });
  bindPreview(redraw); redraw();
}

export default {
  id: 'read', label: 'READING',
  view: () => cur ? vBook() : vList(),
  redraw,
  leave: () => { cur = null; },
};
