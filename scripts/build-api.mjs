// Firestore(공개 읽기)에서 진주 놀방 데이터를 읽어 api/*.json 정적 파일로 만듭니다.
// 차량번호·메모·부품·백업 등 개인/내부 정보는 내보내지 않습니다.
import { mkdir, writeFile } from 'node:fs/promises';
const P = 'jjnb-tournament';
const BASE = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents`;
const OUT = 'api';
const j = s => { try { return JSON.parse(s); } catch { return null; } };
async function get(path) {
  const r = await fetch(`${BASE}/${path}`);
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${path}: ${r.status} ${await r.text()}`);
  return r.json();
}
const docJson = d => j(d?.fields?.json?.stringValue ?? 'null');
async function list(col) {
  const out = []; let tok = '';
  do {
    const d = await get(`${col}?pageSize=300${tok ? `&pageToken=${tok}` : ''}`);
    (d?.documents || []).forEach(x => out.push(docJson(x)));
    tok = d?.nextPageToken || '';
  } while (tok);
  return out.filter(Boolean);
}
const now = new Date().toISOString();
const players = (docJson(await get('app/players')) || []).map(p => ({ id: p.id, name: p.name, nick: p.nick || '', team: p.team || '' }));
const tours = (await list('tournaments')).sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
const sched = docJson(await get('app/schedule')) || {};
const TYPE = { tournament: '토너먼트', points: '포인트전', out: '서바이벌', record: '기록' };
const STAT = { active: '진행 중', done: '완료', cancelled: '취소', ready: '예정', planned: '예정' };
const strip = p => ({ name: p?.name || '', nick: p?.nick || '', team: p?.team || '' });
const summary = t => ({
  id: t.id, name: t.name, date: t.date, type: t.type, typeName: t.opt?.r1pts ? '승점포인트제' : (TYPE[t.type] || t.type),
  status: t.status, statusName: STAT[t.status] || t.status,
  participants: Object.keys(t.people || {}).length,
  top4: (t.result || []).filter(r => r.rank <= 4).sort((a, b) => a.rank - b.rank).map(r => ({ rank: r.rank, name: r.name, nick: r.nick || '', dq: !!r.dq })),
  url: `https://jjnb-tournament.web.app/#v-${t.id}`
});
// 선수별 입상 통계
const stats = {};
for (const t of tours) {
  if (t.status !== 'done') continue;
  for (const id of Object.keys(t.people || {})) { const s = stats[id] ||= { id, ...strip(t.people[id]), entries: 0, wins: 0, second: 0, third: 0, podiums: 0 }; s.entries++; }
  for (const r of t.result || []) { const s = stats[r.pid]; if (!s || r.dq) continue; if (r.rank === 1) s.wins++; if (r.rank === 2) s.second++; if (r.rank === 3) s.third++; if (r.rank <= 3) s.podiums++; }
}
const ranking = Object.values(stats).sort((a, b) => b.wins - a.wins || b.second - a.second || b.third - a.third || b.entries - a.entries);
const events = (sched.events || []).map(e => { const o = { ...e }; delete o.memo; delete o.private; return o; });
const W = async (f, d) => { await writeFile(`${OUT}/${f}`, JSON.stringify(d, null, 1)); };
await mkdir(`${OUT}/tournaments`, { recursive: true });
await W('index.json', {
  name: '진주 놀방 (JJNB MINI 4WD) 공개 API', updatedAt: now, app: 'https://jjnb-tournament.web.app',
  counts: { players: players.length, tournaments: tours.length, events: events.length },
  endpoints: {
    tournaments: '/api/tournaments.json — 대회 목록(날짜 내림차순, 상위 4위 포함)',
    tournament: '/api/tournaments/{id}.json — 대회 상세(대진·조편성·결과)',
    players: '/api/players.json — 선수 명단(이름·닉네임·소속)',
    ranking: '/api/ranking.json — 선수별 출전·우승·입상 횟수',
    schedule: '/api/schedule.json — 경기 일정'
  },
  note: '하루 여러 번(보통 3~6시간 간격) 갱신되는 읽기 전용 정적 JSON입니다. 차량번호·메모 등은 포함하지 않습니다.'
});
await W('tournaments.json', { updatedAt: now, items: tours.map(summary) });
await W('players.json', { updatedAt: now, items: players });
await W('ranking.json', { updatedAt: now, items: ranking });
await W('schedule.json', { updatedAt: now, items: events });
for (const t of tours) {
  const people = Object.fromEntries(Object.entries(t.people || {}).map(([k, v]) => [k, strip(v)]));
  const { updatedAt } = t;
  await W(`tournaments/${t.id}.json`, { ...summary(t), kind: t.kind ?? null, opt: t.opt, people, active: t.active, removed: t.removed, rounds: t.rounds, finals: t.finals, pts: t.pts ?? null, result: t.result, updatedAt: updatedAt ? new Date(updatedAt).toISOString() : null });
}
console.log(`api: players ${players.length}, tournaments ${tours.length}, events ${events.length}`);

// 공개 범위 점검: 로그인 없이 읽히면 안 되는 자료가 열려 있는지 상태 코드만 확인 (내용은 출력하지 않음)
for (const c of ['backups', 'parts', 'ptx', 'private']) {
  const r = await fetch(`${BASE}/${c}?pageSize=1&mask.fieldPaths=kind`);
  const n = r.ok ? ((await r.json()).documents || []).length : 0;
  console.log(`access ${c}: ${r.status} ${r.ok ? (n ? 'OPEN' : 'open-empty') : 'closed'}`);
  if (r.ok) console.log(`::warning::${c} 컬렉션을 로그인 없이 읽을 수 있습니다. README의 Firestore 규칙을 적용하세요.`);
}
const openCars = (docJson(await get('app/players')) || []).filter(p => p.car).length;
console.log(`car numbers in public players doc: ${openCars}`);
if (openCars) console.log('::warning::공개 선수 문서에 차량번호가 남아 있습니다. 진행자로 로그인해 앱을 한 번 열면 private/cars 로 옮겨집니다.');
const st = docJson(await get('app/settings')) || {};
console.log(`settings.appUrl host: ${(() => { try { return new URL(st.appUrl).host; } catch { return '(none)'; } })()}, settings bytes ${JSON.stringify(st).length}`);
console.log('active: ' + tours.filter(t => t.status === 'active').map(t => t.date + ' ' + t.name).join(' | '));
// 달력 ↔ 대회 연결 점검: 앱과 같은 규칙(저장된 tourId, 없으면 진주 일정의 날짜·종목 일치)으로 몇 건이 이어지는지
{
  const nz = s => String(s || '').toUpperCase().replace(/[\s.\-_·]/g, '');
  const cls = (sched.classes || []).map(c => ({ id: c.id, k: nz(c.name) })).filter(c => c.k).sort((a, b) => b.k.length - a.k.length);
  const inName = name => { let n = nz(name); const o = new Set(); for (const c of cls) if (n.includes(c.k)) { o.add(c.id); n = n.split(c.k).join('|'); } return o; };
  for (const e of sched.events || []) {
    if (e.tourId === '' || (e.tourId === undefined && (e.venue !== 'v_진주' || !(e.classes || []).length))) continue;
    const hit = e.tourId ? tours.filter(t => t.id === e.tourId) : tours.filter(t => t.date === e.date && t.status !== 'cancelled' && e.classes.some(c => inName(t.name).has(c)));
    console.log(`link ${e.date} ${e.time} ${e.id} -> ${hit.length === 1 ? hit[0].id + ' ' + hit[0].name : `(후보 ${hit.length}건)`}${e.tourId ? ' [saved]' : ' [auto]'}`);
  }
  console.log('planned: ' + tours.filter(t => t.status === 'planned').map(t => t.date + ' ' + t.name).sort().join(' | '));
}
