// SHOPPING: 체크칸이 있는 장보기 영수증
import { S, save } from '../store.js';
import { $, app, esc, today, ymd, dow, pick } from '../util.js';
import { render } from '../engine.js';
import { seg, bindSeg, pvBlock, bindPreview, later, confirm2 } from '../ui.js';

const newItem = () => ({ name: '', qty: 1 });

// 맨 아래 문구 (날짜마다 하나가 정해짐)
const SHOP_FOOT = [
  ['CHECK TWICE, BUY ONCE.', 'SEE YOU AT THE COUNTER'],
  ["DON'T FORGET THE BAGS.", "THAT'S A WRAP"],
  ['ONLY WHAT YOU NEED.', 'MAYBE ONE SNACK.'],
  ['NO IMPULSE BUYS', 'WERE HARMED TODAY.'],
  ['LIST IN HAND,', 'CART UNDER CONTROL.'],
];

function buildShop(sh) {
  return L => {
    const items = sh.items.filter(i => i.name.trim()), date = sh.date || today();
    L.title(['SHOPPING', 'LIST']); L.text('BRANCH: ' + (sh.where || 'MARKET'), { align: 'center' }); L.rule();
    L.row('CASHIER', 'YOU'); L.row('RECEIPT #', date.slice(5, 7) + date.slice(8, 10)); L.row('DATE: ' + date.replace(/-/g, '.'), dow(date)); L.dash();
    L.text('TO BUY', { size: 15 });
    items.forEach(i => L.checkR(`${+i.qty || 1} x ${i.name}`));
    for (let i = 0; i < (+sh.blank || 0); i++) L.checkR('_ x', true);
    if (!items.length && !+sh.blank) L.text('NOTHING TO BUY');
    L.dash(); L.row('SUBTOTAL ITEMS', String(items.length)); L.row('QUANTITY', String(items.reduce((t, i) => t + (+i.qty || 1), 0))); L.rule();
    L.total('TOTAL', '0%'); L.row('PAID WITH', 'PATIENCE'); L.dash();
    L.barcode(date + items.length, date.replace(/-/g, ''));
    L.foot(pick(SHOP_FOOT, date));
  };
}

const redraw = () => later(() => render(buildShop(S.shop), `shopping-${S.shop.date || today()}.png`));

function view() {
  const sh = S.shop; if (!sh.items.length) sh.items.push(newItem());
  app().innerHTML = `<h2>SHOPPING LIST</h2><div class="g2"><label class="f">DATE<input type="date" id="sd" value="${esc(sh.date || today())}"></label><label class="f">WHERE<input id="sw" value="${esc(sh.where)}" placeholder="이마트"></label></div><div class="dash"></div>
  <div class="srow hint"><span>ITEM</span><span>QTY</span><span></span></div>
  <div id="rows">${sh.items.map((it, i) => `<div class="srow"><input class="inp" data-i="${i}" data-f="name" value="${esc(it.name)}" placeholder="우유"><input class="inp" data-i="${i}" data-f="qty" inputmode="numeric" value="${esc(it.qty)}"><button type="button" data-rm="${i}" aria-label="삭제">×</button></div>`).join('')}</div>
  <div class="bar" style="margin-top:8px"><button class="btn sm" id="ar" type="button">+ ITEM</button><button class="btn sm" id="clr" type="button">CLEAR</button></div>
  <div class="sr"><span>BLANK</span>${seg('blank', [[0, '0'], [2, '2'], [4, '4'], [6, '6']], sh.blank)}</div>
  ${pvBlock()}`;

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
  bindPreview(redraw); redraw();
}

export default { id: 'shop', label: 'SHOPPING', view, redraw };
