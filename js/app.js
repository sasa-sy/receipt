// 앱 시작점: 탭(모듈) 등록과 전환
// 새 기능 추가 = js/modules/ 에 파일 하나 만들고 아래 MODULES 목록에 한 줄 추가
import reading from './modules/reading.js';
import shopping from './modules/shopping.js';
import settings from './modules/settings.js';

const MODULES = [reading, shopping, settings];

const nav = document.getElementById('nav');
nav.innerHTML = MODULES.map(m => `<button type="button" data-v="${m.id}">${m.label}</button>`).join('');

let current = null;
function go(id) {
  const m = MODULES.find(x => x.id === id) || MODULES[0];
  if (current && current !== m) current.leave?.();
  current = m;
  nav.querySelectorAll('button').forEach(b => b.setAttribute('aria-current', b.dataset.v === m.id));
  m.view(); window.scrollTo(0, 0);
}
nav.querySelectorAll('button').forEach(b => b.onclick = () => go(b.dataset.v));
go(MODULES[0].id);

// 글꼴을 받은 뒤 미리보기를 다시 그린다
Promise.all(['18px DM', '18px G11', '18px G11B'].map(f => document.fonts.load(f, '가A')))
  .finally(() => current?.redraw?.());

if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.claude) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// 첫 화면(SASA WORKS)으로 돌아가기: 화면 왼쪽 끝에서 오른쪽으로 밀기
(() => {
  let sx = null, sy = 0;
  addEventListener('touchstart', e => { const t = e.touches[0]; sx = t.clientX < 32 && !document.querySelector('dialog[open]') ? t.clientX : null; sy = t.clientY; }, { passive: true });
  addEventListener('touchend', e => {
    if (sx === null) return; const t = e.changedTouches[0];
    if (t.clientX - sx > 70 && Math.abs(t.clientY - sy) < 50) location.href = '/';
    sx = null;
  }, { passive: true });
})();
