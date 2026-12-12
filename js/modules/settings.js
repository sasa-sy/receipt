// SETTINGS: 용지(TYPE/SIZE), DPI, 백업
import { S, save, replaceState } from '../store.js';
import { $, app, esc, today } from '../util.js';
import { dims } from '../engine.js';
import { seg, bindSeg, saveBlob, confirm2 } from '../ui.js';

function view() {
  const st = S.set;
  app().innerHTML = `<h2>PRINT</h2>
  <div class="sr"><span>TYPE</span>${seg('type', [['r', 'RECEIPT'], ['l', 'LABEL']], st.type)}</div>
  <div class="sr"><span>SIZE</span>${st.type === 'l'
    ? `<div class="mm"><input class="inp" id="lw" inputmode="numeric" value="${esc(st.lw)}" aria-label="가로 mm">×<input class="inp" id="lh" inputmode="numeric" value="${esc(st.lh)}" aria-label="세로 mm">mm</div>`
    : seg('rw', [[57, '57mm'], [80, '80mm']], st.rw)}</div>
  <div class="sr"><span>DPI</span>${seg('dpi', [[203, '203'], [300, '300']], st.dpi)}</div>
  <p class="hint" id="pa"></p>
  <div class="dash"></div><h2>BACKUP</h2>
  <div class="bar"><button class="btn sm" id="ex" type="button">EXPORT</button><label class="btn sm" style="display:inline-flex;align-items:center;cursor:pointer">IMPORT<input type="file" id="im" accept="application/json,.json" hidden></label><button class="btn sm" id="ca" type="button">CLEAR ALL</button></div>
  <div id="msg"></div><textarea class="inp" id="bx" hidden readonly></textarea>`;

  const area = () => {
    const [w, h] = dims();
    $('#pa').textContent = st.type === 'l' ? `PRINT 영역: ${w / 8} × ${h / 8} mm (가로 20~100, 세로 20~300)` : `PRINT 영역: 너비 ${w / 8}mm · 길이 자동. 용지 ${st.rw}mm`;
  };
  area();

  bindSeg((k, v) => {
    if (k === 'type') { st.type = v; save(); return view(); }
    if (k === 'rw') st.rw = +v; if (k === 'dpi') st.dpi = +v; save(); area();
  });
  ['lw', 'lh'].forEach(k => { const i = $('#' + k); if (i) i.oninput = () => { st[k] = i.value.replace(/\D/g, ''); save(); area(); }; });

  $('#ex').onclick = async () => {
    const data = JSON.stringify(S, null, 1);
    const ok = await saveBlob(new Blob([data], { type: 'application/json' }), `receipts-backup-${today()}.json`);
    if (!ok) { const t = $('#bx'); t.hidden = false; t.value = data; t.select(); $('#msg').textContent = '파일 저장이 막혀 있어 내용을 표시했습니다. 복사해 보관하세요.'; }
  };
  $('#im').onchange = async e => {
    try {
      const d = JSON.parse(await e.target.files[0].text()); if (!Array.isArray(d.books)) throw 0;
      replaceState(d); $('#msg').textContent = `불러왔습니다. 책 ${S.books.length}권.`;
    } catch (_) { $('#msg').textContent = '백업 파일을 읽지 못했습니다.'; }
  };
  confirm2($('#ca'), '한 번 더 누르면 모두 삭제됩니다', () => { replaceState({}); view(); $('#msg').textContent = '모든 기록을 지웠습니다.'; });
}

export default { id: 'set', label: 'SETTINGS', view };
