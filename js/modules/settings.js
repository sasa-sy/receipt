// SETTINGS: 용지(TYPE/SIZE), DPI, 백업
import { S, save, replaceState } from '../store.js';
import { $, app, esc, today } from '../util.js';
import { printRows, bindPrint, saveBlob, confirm2 } from '../ui.js';

function view() {
  app().innerHTML = `<h2>PRINT</h2>
  <p class="hint">각 화면 미리보기 위 톱니바퀴에서도 바꿀 수 있습니다.</p>
  <div class="pp" id="ps">${printRows()}</div>
  <div class="dash"></div><h2>LEDGER CATEGORIES</h2>
  <label class="f">쉼표로 구분 · 순서대로 표시<input id="cats" value="${esc(S.ledger.cats.join(', '))}" autocomplete="off"></label>
  <div class="dash"></div><h2>BACKUP</h2>
  <div class="bar"><button class="btn sm" id="ex" type="button">EXPORT</button><label class="btn sm" style="display:inline-flex;align-items:center;cursor:pointer">IMPORT<input type="file" id="im" accept="application/json,.json" hidden></label><button class="btn sm" id="ca" type="button">CLEAR ALL</button></div>
  <div id="msg"></div><textarea class="inp" id="bx" hidden readonly></textarea>`;

  bindPrint($('#ps'));
  $('#cats').onchange = e => {
    const c = [...new Set(e.target.value.split(',').map(x => x.trim().toUpperCase()).filter(Boolean))];
    if (c.length) { S.ledger.cats = c; save(); } e.target.value = S.ledger.cats.join(', ');
  };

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
