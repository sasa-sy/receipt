// 화면 공용 부품: 분할 버튼, 미리보기, 파일 저장
import { $, app } from './util.js';
import { last } from './engine.js';

// 분할 버튼. opts = [[값, 표시], …]
export const seg = (key, opts, val) =>
  `<div class="seg" data-seg="${key}">${opts.map(([v, t]) => `<button type="button" data-val="${v}" aria-pressed="${String(v) === String(val)}">${t}</button>`).join('')}</div>`;

// 화면 안의 분할 버튼에 동작 연결: onPick(키, 값)
export const bindSeg = onPick => app().querySelectorAll('[data-seg]').forEach(g => g.querySelectorAll('button').forEach(btn => btn.onclick = () => {
  g.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', x === btn));
  onPick(g.dataset.seg, btn.dataset.val);
}));

// 미리보기 + SAVE PNG
export const pvBlock = () => `<div class="pv"><img alt="출력 미리보기"><div id="warn"></div><div class="bar"><button class="btn pri" id="png" type="button">SAVE PNG</button></div><div id="msg">저장이 안 되면 미리보기 이미지를 길게 눌러 저장하세요.</div></div>`;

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
