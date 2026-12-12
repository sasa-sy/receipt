# receipt

감열 프린터(영수증지·라벨지)로 출력할 영수증 PNG를 만드는 웹앱.
배포: GitHub Pages (`main` / root)

## 기능
- READING: 읽는 동안 쓰는 LIBRARY CARD, 다 읽은 뒤의 READING RECEIPT
- SHOPPING: 체크칸이 있는 장보기 목록 (금액 없음)
- LEDGER: 가계부. 날짜별 내역(품목·금액·분류) → DAY / WEEK / MONTH 영수증. 한 주는 월요일 시작
- 출력 설정: 각 미리보기 위 톱니바퀴 또는 SETTINGS. 영수증지 57·80mm(위 여백 20mm) / 라벨 가로×세로 직접 입력(위 여백 5mm), 203·300 DPI
- SETTINGS: 가계부 분류 편집, 백업
- 데이터는 기기 브라우저(localStorage)에만 저장

## 파일 구조
```
index.html            화면 뼈대
css/style.css         꾸밈
js/app.js             시작점 · 탭 등록 (MODULES 목록)
js/store.js           저장 데이터
js/util.js            공용 도구 (날짜, 이스케이프 등)
js/engine.js          영수증 그리기 엔진 (캔버스 → 흑백 PNG)
js/ui.js              공용 화면 부품 (분할 버튼, 미리보기, 저장)
js/modules/reading.js   독서
js/modules/shopping.js  장보기
js/modules/ledger.js    가계부
js/modules/settings.js  설정
sw.js                 오프라인 캐시 (파일 추가 시 목록과 버전 갱신)
```

## 새 기능 추가
1. `js/modules/새기능.js` 작성: `export default { id, label, view, redraw }`
2. `js/app.js`의 `MODULES`에 한 줄 추가
3. `sw.js`의 `FILES`에 파일 추가, `C` 버전 올리기

글꼴: Departure Mono, Galmuri11 (jsDelivr CDN)
