# 우리집 학습실 — 확장 방법

소스는 `src/`, 빌드는 `node build.mjs` → `dist/index.html` (단일 파일, 게시는 이 파일).

| 하고 싶은 것 | 하는 일 | 코어 수정 |
|---|---|---|
| 레슨 추가 | `src/content/lessons/l-<id>.js` 에 `W.lesson({...})` | 없음 (목록은 `curriculum.js`에 이미 78개) |
| 새 메뉴(임장 지도, 단지 분석 등) | `W.feature({id,label,icon,order,render})` | 없음 |
| 새 기록 유형 | `src/content/records.js` 에 `W.recordType({...})` | 없음 (목록·폼·AI 검토 자동) |
| 새 레슨 블록 | `W.block(name, fn(b,ctx))` | 없음 |
| 새 시뮬레이션 | `W.widget(name, fn(b,ctx))` | 없음 |
| 데이터 카드 | 레슨의 `datacard` 블록이 자리를 만들고 시장 탭에서 채움 | 없음 |

저장: 개인(진도·답변·질문·설정)은 `data/users/<id>/`, 공유(기록·카드·재무 입력)는 `records/`, `cards/`, `shared/settings`.
DB가 없으면 이 기기 localStorage로 동작한다.
