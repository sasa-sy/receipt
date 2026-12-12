// 저장 데이터: 기기 브라우저(localStorage)에 보관
// 새 기능의 데이터는 각 모듈 파일에서 S.키 ??= 기본값 으로 추가한다
export const K = 'receipts.v1';
export const D = {
  books: [], seq: 0,
  shop: { where: '', date: '', items: [], blank: 2 },
  set: { type: 'r', rw: 57, lw: 50, lh: 70, dpi: 203 },
  ledger: { entries: [], cats: ['FOOD', 'CAFE', 'LIVING', 'TRANSPORT', 'BILLS', 'CLASS', 'HOBBY', 'STYLE', 'ETC'] },
};

const load = () => {
  try { return Object.assign(structuredClone(D), JSON.parse(localStorage.getItem(K) || '{}')); }
  catch (e) { return structuredClone(D); }
};

export const S = load();

// 이전 버전의 용지 설정(paper: r58, l70 …)을 TYPE/SIZE 형식으로 옮긴다
if (S.set.paper || !S.set.type) {
  const o = S.set.paper || 'r58';
  S.set = { type: o[0] === 'l' ? 'l' : 'r', rw: o === 'r80' ? 80 : 57, lw: 50, lh: o[0] === 'l' ? +o.slice(1) : 70, dpi: S.set.dpi || 203 };
}

export const save = () => { try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} };

// 백업 불러오기·전체 삭제: S 객체는 그대로 두고 내용만 바꾼다
export const replaceState = d => {
  for (const k of Object.keys(S)) delete S[k];
  Object.assign(S, structuredClone(D), d || {});
  save();
};
