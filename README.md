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
- `scripts/build-api.mjs` — Firestore 공개 데이터를 읽어 `api/*.json`(공개 읽기 API)을 만드는 스크립트 (배포 때만 생성, 저장소에는 커밋하지 않음)
- 데이터는 모두 Firebase(Firestore)에 저장되며, 백업은 앱의 [설정 → 데이터 → Firebase 백업]에서 합니다.

## 운영 주소
- Firebase Hosting (준비됨): https://jjnb-tournament.web.app
- GitHub Pages (Firebase 저장): https://intiipu-prog.github.io/jjnb_tournermant/
  - 누구나 로그인 없이 관람, 결과 입력은 [진행자 로그인] 후 가능 (Firebase Authentication 계정)
- 기존 claude.ai 페이지: https://claude.ai/artifact/LGx4SbSjHoPNYNhAGWWMUJ

## 저장소 동작
- `*.github.io`, `*.web.app` 에서 열면 Firebase(Firestore)에 저장, claude.ai에서 열면 claude 서버 DB에 저장합니다 (같은 index.html).
- Firestore 규칙: 대회·선수·일정·설정은 누구나 읽기, 쓰기는 로그인한 진행자만. `backups`·`parts`·`ptx`·`private`(백업·부품 재고·입출고·차량번호)는 읽기도 로그인한 진행자만.
- 차량번호는 공개 문서 `app/players`에 넣지 않고 `private/cars`에 `{선수id: 번호}`로 따로 보관합니다.

### Firestore 보안 규칙 (Firebase 콘솔 → Firestore → 규칙에 전체 붙여넣고 [게시])
```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{col}/{document=**} {
      // 백업·부품 재고·입출고·차량번호(private)는 로그인한 진행자만 읽기, 나머지는 누구나 읽기
      allow read: if !(col in ['backups', 'parts', 'ptx', 'private']) || request.auth != null;
      // 쓰기는 모두 로그인한 진행자만
      allow write: if request.auth != null;
    }
  }
}
```
- Authentication에서 신규 가입(사용자 만들기)을 꺼 두어야 "로그인한 진행자"가 실제 진행자로 한정됩니다.
- 배포할 때마다 `scripts/build-api.mjs`가 네 컬렉션이 열려 있는지 점검하고, 열려 있으면 Actions에 경고를 표시합니다.

## 공개 API (읽기 전용, 하루 여러 번 갱신)
- https://jjnb-tournament.web.app/api/index.json — 안내
- `/api/tournaments.json` 대회 목록 · `/api/tournaments/{id}.json` 대회 상세
- `/api/players.json` 선수 명단 · `/api/ranking.json` 선수 랭킹 · `/api/schedule.json` 경기 일정 (`tourId`: 연결된 대회 id, 없을 수 있음)
- 차량번호·메모·부품 재고·백업은 포함하지 않습니다.
