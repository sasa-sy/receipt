// 영수증 그리기 엔진: 레이아웃 함수(build)를 받아 흑백 PNG 캔버스로 만든다
// 단위는 203 DPI 기준 px (1mm ≈ 8px). 300 DPI는 전체를 비율대로 키운다
import { S } from './store.js';
import { $, clamp } from './util.js';

export const F = 18, LH = 26, M = 16;

// 출력 크기 [너비px, 높이px] — 높이 0이면 길이 자동(영수증지)
export const dims = () => {
  const t = S.set;
  if (t.type === 'l') return [clamp(t.lw, 20, 100, 50) * 8, clamp(t.lh, 20, 300, 70) * 8];
  return [t.rw === 80 ? 576 : 384, 0];
};

// 그리기 도구 모음. dry=true면 높이 계산만 한다
export function engine(ctx, W, dry) {
  const L = { y: M, x0: M, x1: W - M };
  const font = (sz, b) => ctx.font = `${sz}px DM, ${b ? 'G11B' : 'G11'}, monospace`;
  const put = (t, x, y, b) => { if (dry) return; ctx.fillText(t, x, y); if (b) ctx.fillText(t, x + 1, y); };
  const wrap = (t, w) => {
    const out = []; let line = '';
    for (const ch of String(t)) {
      if (ch === '\n') { out.push(line); line = ''; continue; }
      if (ctx.measureText(line + ch).width > w && line) { out.push(line); line = ch.trim() ? ch : ''; }
      else line += ch;
    }
    out.push(line); return out;
  };

  // 한 줄 글자 (align: left | center | right)
  L.text = (t, o = {}) => {
    const sz = o.size || F, lh = Math.round(sz * 1.36); font(sz, o.bold);
    for (const ln of wrap(t, L.x1 - L.x0)) {
      const w = ctx.measureText(ln).width;
      const x = o.align === 'center' ? (W - w) / 2 : o.align === 'right' ? L.x1 - w : L.x0;
      put(ln, x, L.y + sz, o.bold); L.y += lh;
    }
  };

  // 왼쪽 이름 + 오른쪽 값. 한 줄에 안 들어가면 14px까지 글자를 줄인다
  L.row = (a, b, o = {}) => {
    const base = o.size || F, lh = Math.round(base * 1.36), full = L.x1 - L.x0;
    let sz = base, aw, bw;
    for (;;) { font(sz, o.bold); aw = ctx.measureText(a).width; bw = ctx.measureText(b).width; if (aw + 10 + bw <= full || sz <= 13) break; sz--; }
    const dy = Math.round((base - sz) / 2);
    put(a, L.x0, L.y + base - dy, o.bold);
    const lines = aw + 10 + bw <= full ? [b] : wrap(b, Math.max(40, full - aw - 10));
    lines.forEach((ln, i) => put(ln, L.x1 - ctx.measureText(ln).width, L.y + base - dy + i * lh, o.bold));
    L.y += lh * Math.max(1, lines.length);
  };

  L.gap = h => L.y += h;
  // 비율 막대 (0~1)
  L.bar = f => { if (!dry) ctx.fillRect(L.x0, L.y + 2, Math.max(2, (L.x1 - L.x0) * Math.min(1, f)), 8); L.y += 16; };
  L.dash = () => { L.y += 8; if (!dry) for (let x = L.x0; x < L.x1; x += 10) ctx.fillRect(x, L.y, 6, 2); L.y += 12; };
  L.rule = () => { L.y += 8; if (!dry) ctx.fillRect(L.x0, L.y, L.x1 - L.x0, 4); L.y += 14; };

  const star = (cx, cy, r, fill) => {
    if (dry) return; ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); }
    ctx.closePath(); if (fill) ctx.fill(); else { ctx.lineWidth = 2; ctx.stroke(); }
  };
  // 별점 n개 채움 (5개 중). fs = 이름 글자 크기
  L.stars = (label, n, size, fs = F) => {
    const r = size / 2, h = Math.max(size, fs); font(fs);
    put(label, L.x0, L.y + (h + fs) / 2 - 2);
    let x = L.x1 - r;
    for (let i = 4; i >= 0; i--) { star(x, L.y + h / 2, r, i < n); x -= size + 5; }
    L.y += h + 10;
  };

  // 테두리 상자 안에 여러 줄. 줄이 [이름, 값]이면 이름 왼쪽 · 값 오른쪽
  L.box = lines => {
    const top = L.y; L.y += 10; const x0 = L.x0; L.x0 += 12; L.x1 -= 12;
    lines.forEach(t => Array.isArray(t) ? L.row(t[0], t[1]) : L.text(t));
    L.x0 = x0; L.x1 += 12; L.y += 6;
    if (!dry) { ctx.lineWidth = 2; ctx.strokeRect(L.x0 + 1, top + 1, L.x1 - L.x0 - 2, L.y - top - 2); }
    L.y += 10;
  };

  // 손으로 채우는 빈칸 n개, c열 (예: p.____)
  L.blanks = (n, c, pre) => {
    font(F); const cw = (L.x1 - L.x0 - (c - 1) * 18) / c, pw = ctx.measureText(pre).width;
    for (let i = 0; i < n; i++) {
      const col = i % c, x = L.x0 + col * (cw + 18), by = L.y + F;
      put(pre, x, by); if (!dry) ctx.fillRect(x + pw + 4, by + 2, cw - pw - 4, 2);
      if (col === c - 1 || i === n - 1) L.y += LH + 10;
    }
  };

  // 도장 칸. sub = 이름 아래 줄 (예: 날짜 빈칸)
  L.stamp = (label, sub = '') => {
    font(F); const lw = ctx.measureText(label).width, bw = Math.min(150, L.x1 - L.x0 - lw - 14), bh = Math.round(bw * .65);
    put(label, L.x0, L.y + F);
    if (sub === 'date') {
      // 손으로 적을 날짜 칸: ___ . ___ . ___
      font(15); const y = L.y + F + 30, seg = 28, dw = ctx.measureText('.').width + 6; let x = L.x0 + 4;
      for (let i = 0; i < 3; i++) { if (!dry) ctx.fillRect(x, y, seg, 2); x += seg; if (i < 2) { put('.', x + 3, y); x += dw; } }
    } else if (sub) { font(15); put(sub, L.x0 + 8, L.y + F + 30); }
    if (!dry) { ctx.lineWidth = 2; ctx.strokeRect(L.x1 - bw, L.y, bw, bh); }
    L.y += bh + 6;
  };

  // 체크칸 + 이름/값. blank=true면 체크칸 + 밑줄
  L.check = (name, right, blank) => {
    font(F); const s = 15, lh = Math.round(F * 1.36);
    if (!dry) { ctx.lineWidth = 2; ctx.strokeRect(L.x0 + 1, L.y + 5, s, s); }
    const x0 = L.x0; L.x0 += s + 10;
    if (blank) { if (!dry) ctx.fillRect(L.x0, L.y + F + 2, L.x1 - L.x0, 2); L.y += lh + 6; }
    else L.row(name, right);
    L.x0 = x0;
  };

  // 장식용 바코드 (seed가 같으면 같은 모양)
  // digits를 주면 바코드 아래에 숫자를 띄어 쓴다 (예: 2 0 2 6 1 2 1 2)
  L.barcode = (seed, digits = '') => {
    let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    L.y += 10; let x = L.x0 + 20; const end = L.x1 - 20;
    while (x < end) { h = (h * 1103515245 + 12345) >>> 0; const w = 1 + (h >>> 16) % 4; if (!dry) ctx.fillRect(x, L.y, w * 1.5, 50); x += w * 1.5 + 1 + ((h >>> 8) % 3); }
    L.y += 60;
    if (digits) { L.y -= 4; L.text(String(digits).split('').join(' '), { align: 'center', size: 14 }); }
  };

  /* ---------- 플래너 영수증 형식 부품 ---------- */
  // 크게 쓰는 제목 (여러 줄)
  L.title = (lines, size = 34) => { lines.forEach(t => { font(size, true); const w = ctx.measureText(t).width; put(t, (W - w) / 2, L.y + size, true); put(t, (W - w) / 2 + 1, L.y + size, true); L.y += Math.round(size * 1.08); }); L.y += 4; };
  // 크게 쓰는 합계 줄
  L.total = (a, b) => L.row(a, b, { size: 24, bold: true });
  // 이름 · 가운데 칸 · 값 (예: 1 x 라떼   CAFE   5,000). 가운데 칸은 값 칸 왼쪽에 맞춘다
  L.row3 = (a, mid, b) => {
    const base = F, lh = Math.round(base * 1.36), full = L.x1 - L.x0; let sz = base, aw, mw, bw, vw;
    for (;;) {
      font(sz); aw = ctx.measureText(a).width; mw = mid ? ctx.measureText(mid).width : 0; bw = ctx.measureText(b).width;
      vw = Math.max(bw, ctx.measureText('000,000').width);
      if (aw + 10 + (mid ? mw + 12 : 0) + vw <= full || sz <= 13) break; sz--;
    }
    const y = L.y + base - Math.round((base - sz) / 2);
    put(a, L.x0, y); if (mid) put(mid, L.x1 - vw - 12 - mw, y); put(b, L.x1 - bw, y); L.y += lh;
  };
  // 이름 + 오른쪽 체크칸
  L.checkR = (a, line) => {
    font(F); const s = 15, lh = Math.round(F * 1.36);
    if (line) { if (!dry) ctx.fillRect(L.x0 + ctx.measureText(a).width + 6, L.y + F + 2, L.x1 - L.x0 - ctx.measureText(a).width - s - 22, 2); }
    put(a, L.x0, L.y + F);
    if (!dry) { ctx.lineWidth = 2; ctx.strokeRect(L.x1 - s - 1, L.y + 5, s, s); }
    L.y += lh;
  };
  // 맨 아래 문구 (가운데, 작은 글자)
  L.foot = lines => { L.gap(6); lines.forEach(t => L.text(t, { align: 'center', size: 15 })); };
  return L;
}

// 높이만 계산
export function measure(build) {
  const W = dims()[0], L = engine(document.createElement('canvas').getContext('2d'), W, true);
  build(L); return Math.ceil(L.y + M);
}

export const last = { canvas: null, name: 'receipt.png' };

// 그려서 미리보기(.pv img)에 넣는다. 라벨보다 길면 비율대로 줄인다
export function render(build, name, note = '') {
  const [W, Hl] = dims(), s = S.set.dpi / 203, H0 = measure(build);
  const src = document.createElement('canvas'); src.width = Math.round(W * s); src.height = Math.round(H0 * s);
  const c = src.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, src.width, src.height); c.scale(s, s);
  c.fillStyle = '#000'; c.strokeStyle = '#000'; c.textBaseline = 'alphabetic';
  build(engine(c, W, false));

  let out = src, warn = note;
  if (Hl) {
    const Ht = Math.round(Hl * s); out = document.createElement('canvas'); out.width = src.width; out.height = Ht;
    const o = out.getContext('2d'); o.fillStyle = '#fff'; o.fillRect(0, 0, out.width, Ht);
    if (src.height > Ht) {
      const k = Ht / src.height; o.drawImage(src, (src.width - src.width * k) / 2, 0, src.width * k, Ht);
      warn = (note ? note + ' ' : '') + `내용이 라벨 길이보다 길어 ${Math.round(k * 100)}%로 줄였습니다.`;
    } else o.drawImage(src, 0, 0);
  }

  // 감열 인쇄용 흑백 변환 (회색 없음)
  const x = out.getContext('2d'), d = x.getImageData(0, 0, out.width, out.height), a = d.data;
  for (let i = 0; i < a.length; i += 4) { const v = a[i] * .3 + a[i + 1] * .59 + a[i + 2] * .11 < 150 ? 0 : 255; a[i] = a[i + 1] = a[i + 2] = v; a[i + 3] = 255; }
  x.putImageData(d, 0, 0);

  last.canvas = out; last.name = name;
  const img = $('.pv img'); if (img) img.src = out.toDataURL('image/png');
  const w = $('#warn'); if (w) w.textContent = warn;
}
