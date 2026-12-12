// 공용 도구
export const $ = s => document.querySelector(s);
export const app = () => document.getElementById('app');

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const today = () => {
  const d = new Date();
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
};

// 2026-12-01 → 26.12.01
export const ymd = s => s ? s.slice(2).replace(/-/g, '.') : '';

export const clamp = (v, a, b, d) => { v = parseInt(v, 10); return isNaN(v) ? d : Math.min(b, Math.max(a, v)); };

const DOW = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];
// 2026-12-12 → SAT
export const dow = s => { const [y, m, d] = s.split('-').map(Number); return DOW[new Date(y, m - 1, d).getDay()]; };
// 목록에서 seed에 따라 하나 고르기 (미리보기를 다시 그려도 같은 문구)
export const pick = (list, seed) => { let h = 0; for (const c of String(seed)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return list[h % list.length]; };
