// 화면 공용 부품: 분할 버튼, 출력 설정(톱니바퀴), 미리보기, 파일 저장
import { S, save } from './store.js';
import { $, app, esc } from './util.js';
import { dims, last } from './engine.js';

// 분할 버튼. opts = [[값, 표시], …]
export const seg = (key, opts, val) =>
  `<div class="seg" data-seg="${key}">${opts.map(([v, t]) => `<button type="button" data-val="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;

// 화면 안의 분할 버튼에 동작 연결: onPick(키, 값). 출력 설정(.pp) 안의 버튼은 제외
export const bindSeg = onPick => app().querySelectorAll('[data-seg]').forEach(g => {
  if (g.closest('.pp')) return;
  g.querySelectorAll('button').forEach(btn => btn.onclick = () => {
    g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === btn));
    onPick(g.dataset.seg, btn.dataset.val);
  });
});

/* ---------- 출력 설정: TYPE / SIZE / DPI ---------- */
export const printRows = () => {
  const st = S.set;
  return `<div class="sr"><span>TYPE</span>${seg('type', [['r', 'RECEIPT'], ['l', 'LABEL']], st.type)}</div>
  <div class="sr"><span>SIZE</span>${st.type === 'l'
    ? `<div class="mm"><input class="inp" data-p="lw" inputmode="numeric" value="${esc(st.lw)}" aria-label="가로 mm">×<input class="inp" data-p="lh" inputmode="numeric" value="${esc(st.lh)}" aria-label="세로 mm">mm</div>`
    : seg('rw', [[57, '57mm'], [80, '80mm']], st.rw)}</div>
  <div class="sr"><span>DPI</span>${seg('dpi', [[203, '203'], [300, '300']], st.dpi)}</div>
  <p class="hint pa"></p>`;
};

export function bindPrint(box, onChange = () => {}) {
  const st = S.set;
  const area = () => {
    const [w, h] = dims();
    box.querySelector('.pa').textContent = st.type === 'l'
      ? `PRINT 영역: ${w / 8} × ${h / 8} mm · 위 여백 5mm (가로 20~100, 세로 20~300)`
      : `PRINT 영역: 너비 ${w / 8}mm · 길이 자동 · 위 여백 20mm`;
  };
  box.querySelectorAll('[data-seg]').forEach(g => g.querySelectorAll('button').forEach(btn => btn.onclick = () => {
    const k = g.dataset.seg, v = btn.dataset.val;
    if (k === 'type') st.type = v; if (k === 'rw') st.rw = +v; if (k === 'dpi') st.dpi = +v; save();
    if (k === 'type') { box.innerHTML = printRows(); bindPrint(box, onChange); }
    else { g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === btn)); area(); }
    onChange();
  }));
  box.querySelectorAll('[data-p]').forEach(i => i.oninput = () => { st[i.dataset.p] = i.value.replace(/\D/g, ''); save(); area(); onChange(); });
  area();
}

/* ---------- 미리보기 + 톱니바퀴 + SAVE PNG ---------- */
let panelOpen = false;
const GEAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>';

const sizeLabel = () => { const t = S.set; return (t.type === 'l' ? `LABEL ${t.lw}×${t.lh}` : `RECEIPT ${t.rw}mm`) + ` · ${t.dpi}`; };

export const pvBlock = () => `<div class="pvh"><span class="hint" id="szl">${esc(sizeLabel())}</span><button type="button" class="gear" id="gear" aria-label="출력 설정" aria-expanded="${panelOpen}">${GEAR}</button></div>
<div class="pp" id="pp" ${panelOpen ? '' : 'hidden'}>${printRows()}</div>
<div class="pv"><img alt="출력 미리보기"><div id="warn"></div><div class="bar"><button class="btn pri" id="png" type="button">SAVE PNG</button></div><div id="msg">저장이 안 되면 미리보기 이미지를 길게 눌러 저장하세요.</div></div>`;

// 톱니바퀴·출력 설정·SAVE PNG 연결. redraw = 설정이 바뀌면 다시 그리기
export function bindPreview(redraw) {
  const pp = $('#pp'), g = $('#gear');
  g.onclick = () => { panelOpen = !panelOpen; pp.hidden = !panelOpen; g.setAttribute('aria-expanded', panelOpen); };
  bindPrint(pp, () => { $('#szl').textContent = sizeLabel(); redraw(); });
  bindPng();
}

// 입력할 때마다 바로 그리지 않고 잠깐 모아서 그린다
let tmr;
export const later = fn => { clearTimeout(tmr); tmr = setTimeout(fn, 120); };

// 파일 저장: Claude 페이지에서는 downloads 기능, 그 외에는 일반 다운로드
export async function saveBlob(blob, name) {
  try { if (window.claude) { const dl = await window.claude.use('downloads'); if (dl) { await dl.save({ filename: name, data: blob }); return true; } } }
  catch (e) { if (window.claude) return false; }
  try {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); return true;
  } catch (e) { return false; }
}

export const bindPng = () => {
  $('#png').onclick = () => {
    if (!last.canvas) return;
    last.canvas.toBlob(async b => {
      const ok = await saveBlob(b, last.name);
      $('#msg').textContent = ok ? '저장을 요청했습니다.' : '저장이 막혀 있습니다. 미리보기 이미지를 길게 눌러 저장하세요.';
    }, 'image/png');
  };
};

// 두 번 눌러야 실행되는 버튼 (삭제 등)
export const confirm2 = (btn, text, fn) => {
  btn.onclick = () => { if (btn.dataset.ok) fn(); else { btn.dataset.ok = 1; btn.textContent = text; } };
};
