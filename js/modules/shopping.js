// SHOPPING: 체크칸이 있는 장보기 영수증
import { S, save } from '../store.js';
import { $, app, esc, today, ymd } from '../util.js';
import { render } from '../engine.js';
import { seg, bindSeg, pvBlock, bindPng, later, confirm2 } from '../ui.js';

const newItem = () => ({ name: '', qty: 1, price: '' });

function buildShop(sh) {
  return L => {
    const items = sh.items.filter(i => i.name.trim());
    L.text('SHOPPING LIST', { align: 'center', bold: true, size: 24 });
    L.text(ymd(sh.date || today()), { align: 'center' });
    if (sh.where) L.text('@ ' + sh.where, { align: 'center' });
    L.dash();
    items.forEach(i => { const q = +i.qty || 1, p = +i.price || 0; L.check(i.name, (q > 1 ? 'x' + q + ' ' : '') + (p ? (p * q).toLocaleString('ko-KR') : '')); });
    for (let i = 0; i < (+sh.blank || 0); i++) L.check('', '', true);
    // 금액을 하나라도 적으면 TOTAL, 없으면 ITEMS만
    const t = items.reduce((s, i) => s + (+i.price || 0) * (+i.qty || 1), 0);
    L.rule(); L.row('ITEMS', String(items.length), { bold: !t });
    if (t) L.row('TOTAL', 'KRW ' + t.toLocaleString('ko-KR'), { bold: true });
    L.barcode(sh.date + items.length);
  };
}

const redraw = () => later(() => render(buildShop(S.shop), `shopping-${S.shop.date || today()}.png`));

function view() {
  const sh = S.shop; if (!sh.items.length) sh.items.push(newItem());
  app().innerHTML = `<h2>SHOPPING LIST</h2><div class="g2"><label class="f">DATE<input type="date" id="sd" value="${esc(sh.date || today())}"></label><label class="f">WHERE<input id="sw" value="${esc(sh.where)}" placeholder="이마트"></label></div><div class="dash"></div>
  <div class="srow hint"><span>ITEM</span><span>QTY</span><span>PRICE</span><span></span></div>
  <div id="rows">${sh.items.map((it, i) => `<div class="srow"><input class="inp" data-i="${i}" data-f="name" value="${esc(it.name)}" placeholder="우유"><input class="inp" data-i="${i}" data-f="qty" inputmode="numeric" value="${esc(it.qty)}"><input class="inp" data-i="${i}" data-f="price" inputmode="numeric" value="${esc(it.price)}" placeholder="0"><button type="button" data-rm="${i}" aria-label="삭제">×</button></div>`).join('')}</div>
  <div class="bar" style="margin-top:8px"><button class="btn sm" id="ar" type="button">+ ITEM</button><button class="btn sm" id="clr" type="button">CLEAR</button></div>
  <div class="sr"><span>BLANK</span>${seg('blank', [[0, '0'], [2, '2'], [4, '4'], [6, '6']], sh.blank)}</div>
  <p class="hint">가격은 비워 두면 영수증에 표시되지 않습니다.</p>${pvBlock()}`;

  $('#sd').oninput = e => { sh.date = e.target.value; save(); redraw(); };
  $('#sw').oninput = e => { sh.where = e.target.value; save(); redraw(); };
  app().querySelectorAll('[data-f]').forEach(inp => inp.oninput = () => {
    const it = sh.items[+inp.dataset.i]; it[inp.dataset.f] = inp.dataset.f === 'name' ? inp.value : inp.value.replace(/\D/g, ''); save(); redraw();
  });
  // 품목 칸에서 Enter → 아래에 새 줄
  app().querySelectorAll('[data-f=name]').forEach(inp => inp.onkeydown = e => {
    if (e.key !== 'Enter') return;
    const i = +inp.dataset.i + 1; sh.items.splice(i, 0, newItem()); save(); view();
    app().querySelector(`[data-i="${i}"][data-f=name]`).focus();
  });
  app().querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { sh.items.splice(+b.dataset.rm, 1); save(); view(); });
  $('#ar').onclick = () => { sh.items.push(newItem()); save(); view(); const n = app().querySelectorAll('[data-f=name]'); n[n.length - 1].focus(); };
  confirm2($('#clr'), '한 번 더 누르면 비웁니다', () => { sh.items = []; save(); view(); });
  bindSeg((k, v) => { if (k === 'blank') { sh.blank = +v; save(); redraw(); } });
  bindPng(); redraw();
}

export default { id: 'shop', label: 'SHOPPING', view, redraw };
