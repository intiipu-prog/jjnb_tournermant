# 진주 놀방 대진표 (JJNB MINI 4WD TOURNAMENT MANAGE)

진주 놀방 미니카 대회 운영용 대진표 웹앱입니다.

## 기능
- 선수 명단 관리 (이름·닉네임·소속·메모, 텍스트/엑셀/CSV 입력)
- 토너먼트: 2~5라운드, 예선·패자부활전·본선(3인/2인 1조), 결승라운드(순위결정전·최종결승)
- 포인트전: 1:1 리그 매트릭스(승2·패1·실격0) → 하위부터 서바이벌 → 결승
- 대회 결과·명예의 전당, 대회 수정/취소/삭제
- QR 공유(관람모드), 밴드·카카오톡 오픈채팅 QR

## 파일
- `index.html` — 앱 전체 (단일 파일)
- `firebase.json`, `.firebaserc` — Firebase Hosting 설정 (프로젝트 `jjnb-tournament`)
- `.github/workflows/firebase-hosting.yml` — `index.html`이 바뀌면 Firebase Hosting에도 자동 배포
  (저장소 Secrets에 `FIREBASE_SERVICE_ACCOUNT`가 있어야 동작, 없으면 건너뜀)
- 데이터는 모두 Firebase(Firestore)에 저장되며, 백업은 앱의 [설정 → 데이터 → Firebase 백업]에서 합니다.

## 운영 주소
- Firebase Hosting (준비됨): https://jjnb-tournament.web.app
- GitHub Pages (Firebase 저장): https://intiipu-prog.github.io/jjnb_tournermant/
  - 누구나 로그인 없이 관람, 결과 입력은 [진행자 로그인] 후 가능 (Firebase Authentication 계정)
- 기존 claude.ai 페이지: https://claude.ai/artifact/LGx4SbSjHoPNYNhAGWWMUJ

## 저장소 동작
- `*.github.io`, `*.web.app` 에서 열면 Firebase(Firestore)에 저장, claude.ai에서 열면 claude 서버 DB에 저장합니다 (같은 index.html).
- Firestore 규칙: 읽기 모두 허용, 쓰기는 로그인한 진행자만.
