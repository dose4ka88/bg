/* Пиперлинго — тренажёр болгарских глаголов */
{
'use strict';

const VERBS = window.VERBS || [];
const KEY = 'piperlingo.v1';
const INTERVALS = [0, 1, 2, 4, 7, 15, 30];
const $app = document.getElementById('app');

/* ================= levels & trainers ================= */
const LEVELS = [
  { id: 'A1', name: 'Начинающий', topic: 'Настоящее время', desc: 'Спрягаю в настоящем времени: аз чета, ти четеш, той чете…', tr: ['conjP', 'sentP'] },
  { id: 'A2', name: 'Элементарный', topic: 'Прошедшее время (аорист)', desc: 'Знаю настоящее, учу прошедшее: аз прочетох, ти прочете…', tr: ['conjA', 'sentA'] },
  { id: 'B1', name: 'Средний', topic: 'Вид глагола', desc: 'Пары НСВ ↔ СВ, аорист и выбор нужной формы в предложении', tr: ['forms1', 'sentB'] },
  { id: 'B2', name: 'Выше среднего', topic: 'Меньше подсказок', desc: 'Две формы из трёх скрыты, в предложениях подсказка — только НСВ', tr: ['forms2', 'sentC'] },
  { id: 'C1', name: 'Продвинутый · C1–C2', topic: 'Только перевод', desc: 'Все три формы по переводу, в предложениях подсказка — только перевод', tr: ['forms3', 'sentD'] },
];
const TR = {
  conjP: { kind: 'conj', tense: 'P', color: 'red', icon: 'table', title: 'Спряжение', sub: 'Проспрягай глагол в настоящем времени: аз, ти, той, ние, вие, те' },
  sentP: { kind: 'sent', tags: 'ps', hint: 'base', choose: true, color: 'blue', icon: 'chat', title: 'Предложения', sub: 'Выбери глагол в правильном лице' },
  conjA: { kind: 'conj', tense: 'AO', color: 'orange', icon: 'clock', title: 'Аорист', sub: 'Проспрягай глагол в прошедшем времени: аз прочетох, ти прочете…' },
  sentA: { kind: 'sent', tags: 'pa', hint: 'base', color: 'blue', icon: 'chat', title: 'Предложения', sub: 'Настоящее или прошедшее? Впиши нужную форму' },
  forms1: { kind: 'forms', hide: 1, key: 'forms', color: 'purple', icon: 'layers', title: 'Три формы', sub: 'НСВ · СВ · аорист — впиши недостающую форму' },
  sentB: { kind: 'sent', tags: 'psa', hint: 'forms', key: 'sent', color: 'blue', icon: 'chat', title: 'Предложения', sub: 'Подбери вид, время и лицо глагола' },
  forms2: { kind: 'forms', hide: 2, color: 'purple', icon: 'layers', title: 'Три формы', sub: 'Видишь одну форму — впиши две другие' },
  sentC: { kind: 'sent', tags: 'psa', hint: 'nsv', color: 'blue', icon: 'chat', title: 'Предложения', sub: 'Подсказка — только несовершенный вид' },
  forms3: { kind: 'forms', hide: 3, color: 'purple', icon: 'layers', title: 'Три формы', sub: 'Только перевод — вспомни все три формы' },
  sentD: { kind: 'sent', tags: 'psa', hint: 'ru', color: 'blue', icon: 'chat', title: 'Предложения', sub: 'Подсказка — только перевод глагола' },
};
const tkey = id => TR[id].key || id;
const levelOf = id => LEVELS.find(l => l.id === id) || LEVELS[0];

/* ================= state ================= */
const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 60000) / 864e5); };
const defaults = () => ({ level: null, theme: 'auto', len: 10, conj: 'all', xp: 0, streak: 0, lastDay: null, goal: 50, day: today(), dayXp: 0, items: {} });
let S = defaults();
try { const saved = JSON.parse(localStorage.getItem(KEY) || '{}'); S = Object.assign(defaults(), saved, saved.set ? { len: saved.set.len || 10, conj: saved.set.conj || 'all' } : {}); } catch (e) {}
delete S.set; delete S.tab;
if (S.day !== today()) { S.day = today(); S.dayXp = 0; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const liveStreak = () => (S.lastDay != null && S.lastDay >= today() - 1) ? S.streak : 0;
const item = (k, id) => S.items[k + ':' + id];

/* ================= theme ================= */
const mq = window.matchMedia ? matchMedia('(prefers-color-scheme: dark)') : null;
const curTheme = () => S.theme === 'auto' ? (mq && mq.matches ? 'dark' : 'light') : S.theme;
const applyTheme = () => { document.documentElement.dataset.theme = curTheme(); document.querySelector('meta[name=theme-color]')?.setAttribute('content', curTheme() === 'dark' ? '#131F24' : '#FFFFFF'); };
if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (S.theme === 'auto') applyTheme(); });
applyTheme();

/* ================= helpers ================= */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[.,!?;:«»"'()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
const coreWords = s => norm(s).split(' ').filter(w => w && !['да', 'се', 'си', 'ще', 'аз', 'ти', 'той', 'тя', 'то', 'ние', 'вие', 'те'].includes(w)).join(' ');
const PRON = ['аз', 'ти', 'той/тя', 'ние', 'вие', 'те'];
const PERS = ['1 л. ед. ч. (аз)', '2 л. ед. ч. (ти)', '3 л. ед. ч. (той/тя/то)', '1 л. мн. ч. (ние)', '2 л. мн. ч. (вие)', '3 л. мн. ч. (те)'];
const PRAISE = ['Отлично!', 'Супер!', 'Браво!', 'Точно так!', 'Много добре!', 'Люто! 🌶', 'Чудесно!', 'Ти си звезда!'];
const TIME_RE = /(?<![А-Яа-яЁёЪъЬь])(вчера (?:сутринта|вечерта|следобед)|вчера|снощи|днес сутринта|днес|сега|в момента|утре|довечера|догодина|всеки (?:ден|месец|път)|всяка (?:сутрин|вечер|година|събота|седмица)|всяко лято|винаги|обикновено|постоянно|непрекъснато|никога|сутрин|миналата (?:седмица|година|пролет|зима|есен)|миналия (?:месец|век|уикенд)|миналото лято|преди малко|преди (?:пет|трийсет) години|преди години|тази (?:година|седмица|пролет)|това лято|цяла нощ|отдавна|от колко дни|през 2007 година|с всяка година)(?![А-Яа-яЁёЪъЬь])/gi;
const markTime = html => html.replace(TIME_RE, '<span class="tw">$1</span>');
const pidx = t => (+t[1] - 1) + (t[2] === 'p' ? 3 : 0);
const reflReq = v => v.rf === 'се' || v.rf === 'си';
const CLS = { A: '1 спряжение', B: '2 спряжение', C: '3 спряжение', X: 'неправильный' };
const clsNum = v => ({ A: '1', B: '2', C: '3' }[v.pc] || String(v.c));

/* ================= icons ================= */
const IC = {
  fire: '<path d="M12 2c1 4 5 5.5 5 10.5A5 5 0 0 1 7 12.5c0-2 1-3.3 2-4.3.3 1.6 1 2.6 2 3 0-3.5-1-6 1-9.2z" fill="currentColor"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="currentColor"/>',
  sun: '<circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  moon: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
  gear: '<circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  book: '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H19v15H5.5A1.5 1.5 0 0 0 4 19.5zM4 19.5A1.5 1.5 0 0 0 5.5 21H19v-3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
  x: '<path d="M6 6l12 12M18 6 6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  back: '<path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  chev: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  speak: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  table: '<rect x="3.5" y="4" width="17" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3.5 9.5h17M3.5 14.8h17M9.5 4v16" stroke="currentColor" stroke-width="2.2"/>',
  chat: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-5 4v-4.2A2.5 2.5 0 0 1 4 13.5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M8 8.5h8M8 12h5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  clock: '<circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7v5.2l-3.2 2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  layers: '<path d="M12 3 3 8l9 5 9-5z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M3 12.5l9 5 9-5M3 17l9 5 9-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/>',
};
const icon = (n, c = 'i') => `<svg class="${c}" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;

/* ================= mascot ================= */
function pepper(mood = 'happy', cls = 'mascot') {
  const mouth = {
    happy: '<path d="M51 70 Q 63 86 76 70 Z" fill="#7f1010"/><path d="M57 77 Q 63 82 70 77 Q 64 74 57 77 Z" fill="#FF7A7A"/>',
    joy: '<path d="M48 68 Q 63 92 79 68 Z" fill="#7f1010"/><path d="M55 79 Q 63 86 72 79 Q 64 75 55 79 Z" fill="#FF7A7A"/>',
    sad: '<path d="M53 78 Q 63 70 74 78" fill="none" stroke="#7f1010" stroke-width="4" stroke-linecap="round"/>'
  }[mood];
  const brows = mood === 'sad' ? '<path d="M42 41 L 57 45 M 83 41 L 68 45" stroke="#7f1010" stroke-width="3.5" stroke-linecap="round"/>' : '';
  const eyes = mood === 'joy'
    ? '<path d="M43 56 Q 51 46 59 56 M66 56 Q 74 46 82 56" fill="none" stroke="#2b2b2b" stroke-width="4.5" stroke-linecap="round"/>'
    : '<circle cx="51" cy="54" r="11" fill="#fff"/><circle cx="74" cy="54" r="11" fill="#fff"/><circle cx="53" cy="56" r="5.5" fill="#2b2b2b"/><circle cx="76" cy="56" r="5.5" fill="#2b2b2b"/><circle cx="55" cy="54" r="2" fill="#fff"/><circle cx="78" cy="54" r="2" fill="#fff"/>';
  return `<svg class="${cls}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Перчик Чушко">
  <path d="M60 24 C 62 16, 66 10, 74 7" fill="none" stroke="#2E7D32" stroke-width="6" stroke-linecap="round"/>
  <path d="M60 30 C 86 27, 98 40, 93 60 C 89 82, 82 100, 99 115 C 70 114, 45 99, 35 78 C 25 57, 31 32, 60 30 Z" fill="#E53935"/>
  <path d="M60 30 C 86 27, 98 40, 93 60 C 89 82, 82 100, 99 115 C 86 110, 78 98, 80 80 C 82 62, 86 44, 60 30 Z" fill="#C62828" opacity=".55"/>
  <ellipse cx="42" cy="48" rx="5" ry="10" fill="#fff" opacity=".35" transform="rotate(18 42 48)"/>
  <path d="M40 33 C 48 22, 72 22, 80 33 C 72 37, 48 37, 40 33 Z" fill="#43A047"/>
  ${eyes}${brows}
  <ellipse cx="41" cy="70" rx="5" ry="3" fill="#FF8A80" opacity=".9"/><ellipse cx="85" cy="70" rx="5" ry="3" fill="#FF8A80" opacity=".9"/>
  ${mouth}</svg>`;
}

/* ================= speech ================= */
const canSpeak = 'speechSynthesis' in window;
function speak(text) {
  if (!canSpeak) return;
  try {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text).replace(/\[|\]/g, ''));
    u.lang = 'bg-BG'; u.rate = 0.9;
    const bg = speechSynthesis.getVoices().find(v => /^bg/i.test(v.lang));
    if (bg) u.voice = bg;
    speechSynthesis.speak(u);
  } catch (e) {}
}
const speakBtn = text => canSpeak ? `<button class="speak" title="Послушать" aria-label="Послушать" data-say="${esc(text)}">${icon('speak')}</button>` : '';
const wireSpeak = root => root.querySelectorAll('[data-say]').forEach(b => b.onclick = () => speak(b.dataset.say));

/* ================= scheduling ================= */
function pool(tid) {
  const t = TR[tid], c = S.conj;
  return VERBS.filter(v => {
    if (t.kind === 'conj' && !v[t.tense]) return false;
    if (t.kind === 'sent' && !v.s.some(s => t.tags.includes(s.t[0]))) return false;
    if (c === 'all') return true;
    return (t.kind === 'conj' && t.tense === 'P' ? clsNum(v) : String(v.c)) === c;
  });
}
function buildSession(tid) {
  const k = tkey(tid), p = pool(tid), t = today(), N = S.len;
  const due = shuffle(p.filter(v => { const it = item(k, v.id); return it && it.d <= t; })).sort((a, b) => item(k, a.id).b - item(k, b.id).b);
  const fresh = shuffle(p.filter(v => !item(k, v.id)));
  const rest = shuffle(p.filter(v => { const it = item(k, v.id); return it && it.d > t; })).sort((a, b) => item(k, a.id).d - item(k, b.id).d);
  const nNew = Math.min(fresh.length, Math.max(Math.ceil(N * 0.4), N - due.length));
  let list = due.slice(0, N - nNew).concat(fresh.slice(0, nNew));
  if (list.length < N) list = list.concat(rest.slice(0, N - list.length));
  return shuffle(list).map(v => makeQ(tid, v));
}
function makeQ(tid, v) {
  const t = TR[tid], isNew = !item(tkey(tid), v.id);
  if (t.kind === 'conj') {
    const hide = shuffle([1, 2, 3, 4, 5]).slice(0, isNew ? 2 : 3).sort();
    return { tid, t, v, hide, isNew };
  }
  if (t.kind === 'forms') {
    const k = t.hide === 1 ? 1 : t.hide;
    const hide = k === 3 ? [0, 1, 2] : shuffle([0, 1, 2]).slice(0, k).sort();
    return { tid, t, v, hide, isNew };
  }
  const s = pick(v.s.filter(x => t.tags.includes(x.t[0])));
  const answer = s.x.match(/\[([^\]]+)\]/)[1];
  let opts = null;
  if (t.choose && s.f) {
    const others = shuffle([...new Set(s.f)].filter(x => x !== answer.toLowerCase())).slice(0, 3);
    opts = shuffle([answer.toLowerCase(), ...others]);
  }
  return { tid, t, v, s, answer, opts, isNew };
}
function grade(k, v, ok) {
  const key = k + ':' + v.id, t = today();
  const it = S.items[key] || { b: 0, d: t, n: 0, ok: 0, er: 0 };
  it.n++; ok ? it.ok++ : it.er++;
  it.b = ok ? Math.min(it.b + 1, INTERVALS.length - 1) : Math.max(0, it.b - 2);
  it.d = t + (ok ? INTERVALS[it.b] : 0);
  S.items[key] = it;
}
const countDue = tid => { const k = tkey(tid), t = today(); return pool(tid).filter(v => { const it = item(k, v.id); return it && it.d <= t; }).length; };
const countSeen = tid => { const k = tkey(tid); return pool(tid).filter(v => item(k, v.id)).length; };

/* ================= grammar explanations ================= */
const mini = (forms, cur, pron = true) => `<span class="mini">${forms.map((f, i) => `<span class="${i === cur ? 'cur' : ''}">${pron ? `<i>${PRON[i].split('/')[0]}</i>` : ''}${esc(f)}</span>`).join('')}</span>`;
function presRule(cls, forms) {
  const r = {
    A: '<b>I спряжение</b>: аз <b>-а/-я</b>, ти <b>-еш</b>, той <b>-е</b>, ние <b>-ем</b>, вие <b>-ете</b>, те <b>-ат/-ят</b>.',
    B: '<b>II спряжение</b>: аз <b>-а/-я</b>, ти <b>-иш</b>, той <b>-и</b>, ние <b>-им</b>, вие <b>-ите</b>, те <b>-ат/-ят</b>.',
    C: '<b>III спряжение</b>: окончания к основе на а/я — <b>-м, -ш, —, -ме, -те, -т</b>.',
    X: '<b>Особый глагол I спряжения</b> — его формы учим наизусть.'
  }[cls] || '';
  let alt = '';
  if (cls === 'A' && forms[1].slice(0, -3) !== forms[0].slice(0, -1)) alt = /ляз/.test(forms[0]) ? ` Чередование «променливо я»: <b>${esc(forms[0])} → ${esc(forms[1])}</b>.` : ` Чередование перед -е: <b>${esc(forms[0])} → ${esc(forms[1])}</b> (к → ч, г → ж).`;
  return r + alt;
}
function aorRule(v, forms) {
  let r = 'Аорист: аз <b>-х</b>, ти / той — <b>без -х</b>, ние <b>-хме</b>, вие <b>-хте</b>, те <b>-ха</b>.';
  return r + (v.r ? `<br>${v.r}` : '');
}
function aspectNote(v) {
  const n = v.A[0][0], s = v.A[1][0];
  if (n === s) return `У глагола одна форма для обоих видов: <b>${esc(n)}</b>.`;
  const alt = v.A[0].find(x => s.endsWith(x) && s.length > x.length);
  if (alt) return `СВ образуется <b>приставкой «${esc(s.slice(0, s.length - alt.length))}-»</b>: ${esc(alt)} → ${esc(s)}. НСВ — процесс или повторение, СВ — один законченный результат.`;
  if (/[ая]м$/.test(n)) return `Пара на суффиксе: НСВ <b>${esc(n)}</b> (-ам/-ям — длительное, повторяющееся) ↔ СВ <b>${esc(s)}</b> (одно законченное действие). Учите парой!`;
  return `Видовая пара: НСВ <b>${esc(n)}</b> (процесс) ↔ СВ <b>${esc(s)}</b> (результат). Основа меняется — такие пары учат наизусть.`;
}
function sentenceWhy(v, s) {
  const kind = s.t[0], i = pidx(s.t);
  let h = '';
  if (kind === 'a') h += `<p><span class="lbl">время</span><b>Аорист</b> — одно законченное действие или цепочка действий в прошлом.</p>`;
  else if (kind === 'p') h += S.level === 'A1' ? `<p><span class="lbl">время</span><b>Настоящее время</b>: глагол согласуется с тем, кто действует.</p>`
    : `<p><span class="lbl">время</span><b>Настоящее время</b> — в нём употребляется <b>НСВ</b>: действие сейчас или регулярно.</p>`;
  else h += S.level === 'A1' ? `<p><span class="lbl">время</span>После <b>да</b> глагол стоит в <b>настоящем времени</b> и в том же лице.</p>`
    : /(^|\s)ще\s/i.test(s.x) ? `<p><span class="lbl">время</span><b>ще + настоящее время</b> — будущее; для одного законченного действия берём <b>СВ</b>.</p>`
    : `<p><span class="lbl">время</span>В <b>да-конструкции</b> и после <b>ако, когато</b> — настоящее время, чаще <b>СВ</b>: одно законченное действие.</p>`;
  h += `<p><span class="lbl">лицо</span>${PERS[i]}</p>`;
  if (s.f) h += `<p><span class="lbl">${esc(kind === 's' ? 'да ' + s.b : s.b)}</span>${mini(s.f, i)}</p>`;
  if (kind === 'a' && v.r) h += `<p><span class="lbl">правило</span>${v.r}</p>`;
  if (kind === 'a' && v.n) h += `<p>${v.n}</p>`;
  if (kind !== 'a' && s.f) h += `<p>${presRule(kind === 'p' ? v.pc : v.sc, s.f)}</p>`;
  return h + `<p><span class="lbl">перевод</span>${esc(v.ru)}</p>`;
}


/* ================= textbook rules & error diagnosis ================= */
const RULES = window.RULES || [];
const ruleById = id => RULES.find(r => r.id === id);
const TOPIC = { A1: 'Настоящее время', A2: 'Прошедшее время — аорист', B1: 'Вид глагола, да-конструкция, будущее время' };
const LVL_RULES = { A1: ['A1'], A2: ['A2', 'A1'], B1: ['B1', 'A2', 'A1'], B2: ['B1', 'A2', 'A1'], C1: ['B1', 'A2', 'A1'] };
const rlink = id => { const r = ruleById(id); return r ? `<button class="rlink" data-rule="${id}">${icon('book')}<span>${esc(r.title)}</span></button>` : ''; };
const rlinks = ids => { const u = [...new Set(ids.filter(Boolean))]; return u.length ? `<div class="rlinks">${u.map(rlink).join('')}</div>` : ''; };
const CLS_RULE = { A: 'c1', B: 'c2', C: 'c3', X: 'c1' };
const CLSN = { A: 'I', B: 'II', C: 'III' };
const END = {
  A: ['-а/-я', '-еш', '-е', '-ем', '-ете', '-ат/-ят'], B: ['-а/-я', '-иш', '-и', '-им', '-ите', '-ат/-ят'],
  C: ['-м', '-ш', '— (только основа)', '-ме', '-те', '-т'] };
const AOR_END = ['-х', '— (без -х)', '— (без -х)', '-хме', '-хте', '-ха'];
function presentJS(form, cls, noAlt) {
  if (cls === 'C') { if (!/[ая]м$/.test(form)) return null; const st = form.slice(0, -2), w = form.slice(-2, -1); return [form, st + w + 'ш', st + w, st + w + 'ме', st + w + 'те', st + w + 'т']; }
  if (/м$/.test(form)) return null;
  const last = form.slice(-1), st = form.slice(0, -1), e = cls === 'A' ? 'е' : 'и';
  let st2 = st;
  if (cls === 'A' && !noAlt) { if (/к$/.test(st)) st2 = st.slice(0, -1) + 'ч'; if (/г$/.test(st)) st2 = st.slice(0, -1) + 'ж'; if (/ляз$/.test(st)) st2 = st.slice(0, -3) + 'лез'; }
  return [form, st2 + e + 'ш', st2 + e, st2 + e + 'м', st2 + e + 'те', st + (last === 'а' ? 'ат' : 'ят')];
}
function stemWhy(base, cls) {
  if (cls === 'C') return 'словарная форма на <b>-м</b>';
  if (cls === 'X') return 'особый глагол, формы учим наизусть';
  const pre = base.slice(-2, -1), end = base.slice(-1);
  if (end === 'я' && 'аеиоуъюя'.includes(pre)) return pre === 'о' ? 'основа на j после <b>о</b> → II спряжение (броя, строя)' : 'основа на j после гласного → I спряжение (пея, пия, мечтая)';
  if ('жшчщ'.includes(pre)) return cls === 'A' ? 'основа на шипящий с ударением не на окончании → I спряжение (пиша, плача, бърша)' : 'основа на шипящий → II спряжение (държа, уча, грижа се)';
  if (end === 'я') return cls === 'B' ? 'основа на мягкий согласный — почти все такие глаголы II спряжения (говоря, моля)' : 'основа на мягкий согласный, но это один из немногих глаголов I спряжения (хапя, капя)';
  return cls === 'A' ? 'основа на твёрдый согласный → I спряжение (чета, пера, кова)' : 'II спряжение';
}
function diagPresent(base, cls, forms, idx, g) {
  if (!g) return [];
  const pi = forms.indexOf(g);
  if (pi >= 0 && pi !== idx) return [`«${esc(g)}» — это форма для <b>${PRON[pi]}</b>, а здесь нужна форма для <b>${PRON[idx]}</b>: <b>${esc(forms[idx])}</b>.`];
  for (const c of ['A', 'B', 'C']) {
    if (c === cls) continue;
    const alt = presentJS(base, c);
    if (alt && alt[idx] === g) return [`«${esc(g)}» — окончание <b>${CLSN[c]} спряжения</b>. Но «${esc(base)}» — <b>${CLSN[cls] || 'I'} спряжения</b>: ${stemWhy(base, cls)}. Подсказка: сравни с русским — «пишет / пише», «говорит / говори».`];
  }
  if (cls === 'A') {
    const na = presentJS(base, 'A', true);
    if (na && na[idx] === g && g !== forms[idx]) {
      const what = /ляз/.test(base) ? '«променливо я»: в корне -ляз- перед слогом с е пишется <b>е</b> (вляза — влезеш)' : 'перед <b>-е</b> согласный меняется: <b>к → ч</b>, <b>г → ж</b> (пека — печеш, мога — можеш)';
      return [`Забыто чередование: ${what}.`];
    }
  }
  if (cls === 'X') return [`«${esc(base)}» — особый глагол I спряжения, его формы надо выучить: ${esc(forms.join(', '))}.`];
  return [`Для <b>${PRON[idx]}</b> в ${CLSN[cls]} спряжении окончание <b>${END[cls][idx]}</b>: ${esc(forms[idx])}.`];
}
function diagAorist(forms, idx, g, v) {
  if (!g) return [];
  const pi = forms.indexOf(g), out = [];
  if (pi >= 0 && pi !== idx) {
    out.push(`«${esc(g)}» — это форма для <b>${PRON[pi]}</b>, а нужна для <b>${PRON[idx]}</b>: <b>${esc(forms[idx])}</b>.`);
    if (pi === 0 && (idx === 1 || idx === 2)) out.push('Во 2-м и 3-м лице ед. ч. у аориста <b>нет окончания -х</b>.');
    return out;
  }
  if ((idx === 1 || idx === 2) && /ох$/.test(forms[0])) {
    if (g === forms[0].slice(0, -1)) return ['Суффикс <b>-о-</b> во 2-м и 3-м лице ед. ч. меняется на <b>-е-</b>: ' + esc(forms[0]) + ' → <b>' + esc(forms[1]) + '</b>.'];
    if (g === forms[0].slice(0, -2) + 'е' && g !== forms[1]) return [`Здесь ещё чередование в корне: ${/ляз/.test(forms[0]) ? '-ляз- → <b>-лез-</b>' : /як/.test(forms[0]) ? '-ляк-/-сяк- → <b>-леч-/-сеч-</b>' : '<b>к → ч</b> перед е'}: <b>${esc(forms[1])}</b>.`];
  }
  if (/х$/.test(g) && idx !== 0 && idx < 3) return ['Во 2-м и 3-м лице ед. ч. у аориста <b>нет окончания -х</b>.'];
  out.push(`Окончание аориста для <b>${PRON[idx]}</b>: <b>${AOR_END[idx]}</b> → ${esc(forms[idx])}.`);
  if (v && v.r) out.push(v.r);
  return out;
}
function diagSentence(v, s, given) {
  const g = norm(given), kind = s.t[0], i = pidx(s.t);
  const P = v.P || [], PS = v.PS || [], AO = v.AO || [];
  if (!g) return [];
  if (s.f && s.f.includes(g) && s.f.indexOf(g) !== i) {
    const pi = s.f.indexOf(g);
    return [`«${esc(g)}» — форма для <b>${PRON[pi]}</b>. Посмотри, кто действует: здесь <b>${PERS[i]}</b>.`];
  }
  const tw = (s.x.match(TIME_RE) || [])[0];
  const twh = tw ? `Смотри на слово времени <b>«${esc(tw.toLowerCase())}»</b>. ` : '';
  if (kind === 'p' && PS.includes(g)) return [twh + `Это совершенный вид (да ${esc(v.A[1][0])}). В обычном настоящем времени — действие сейчас или регулярно — нужен <b>НСВ</b>.`];
  if (kind === 's' && P.includes(g)) return [`Это несовершенный вид. После <b>да / ще / ако / когато</b> здесь одно законченное действие → <b>СВ</b>: ${esc(s.b)}.`];
  if (kind !== 'a' && AO.includes(g)) return [twh + 'Это аорист — прошедшее время. А здесь действие не в прошлом, нужно <b>настоящее время</b>.'];
  if (kind === 'a' && (P.includes(g) || PS.includes(g))) return [twh + 'Это настоящее время, а здесь <b>одно законченное действие в прошлом</b> → нужен аорист.'];
  if (kind !== 'a' && s.c && s.f) return diagPresent(s.b, s.c, s.f, i, g);
  if (kind === 'a' && s.f) return diagAorist(s.f, i, g, v);
  return [];
}
const diagHtml = list => list.length ? `<div class="diag">${list.map(x => `<p>${x}</p>`).join('')}</div>` : '';

function openRule(id) {
  const r = ruleById(id); if (!r) return;
  const el = document.createElement('div'); el.className = 'scrim';
  el.innerHTML = `<div class="sheet rule" role="dialog" aria-label="${esc(r.title)}"><div class="hd"><div><div class="rmeta">${r.lvl} · ${esc(TOPIC[r.lvl])}</div><h3>${esc(r.title)}</h3></div>
    <button class="ibtn" aria-label="Закрыть">${icon('x')}</button></div><div class="rbody">${r.html}</div></div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('.ibtn').onclick = close;
}
const wireRules = root => root.querySelectorAll('[data-rule]').forEach(b => b.onclick = () => openRule(b.dataset.rule));

function rulesView() {
  const lv = LVL_RULES[S.level] || ['A1'], cur = lv[0];
  const review = S.level === 'B2' || S.level === 'C1';
  const card = (r, open) => `<details class="rcard" ${open ? 'open' : ''}><summary><span class="rnum">${RULES.filter(x => x.lvl === r.lvl).indexOf(r) + 1}</span><span class="rt1">${esc(r.title)}</span><span class="rlv">${r.lvl}</span>${icon('chev', 'i chev')}</summary><div class="rbody">${r.html}</div></details>`;
  const sect = (l, i) => {
    const rs = RULES.filter(r => r.lvl === l);
    const name = TOPIC[l];
    return `<h3 class="rsec">${l} · ${name}${i && !review ? ' <span>повторение</span>' : ''}</h3>${rs.map((r, k) => card(r, !review && i === 0 && k === 0)).join('')}`;
  };
  render(`<div class="dhead"><button class="ibtn" id="back" aria-label="Назад">${icon('back')}</button><h2>Правила</h2></div>
    <p class="rintro">${review ? 'На твоём уровне — повторение всех тем о глаголе.' : `Сначала — темы уровня ${cur}, ниже — то, что уже пройдено.`}</p>
    ${lv.map(sect).join('')}`);
  document.getElementById('back').onclick = home;
}

/* ================= shell ================= */
function header() {
  const st = liveStreak();
  return `<header class="top"><div class="wrap">
    <button class="brand" id="home" aria-label="На главную"><img src="logo.svg" alt="">Пиперлинго</button>
    <div class="hstats">
      <div class="hstat fire ${st ? '' : 'off'}" title="Дней подряд">${icon('fire')}${st}</div>
      <div class="hstat xp" title="Очки опыта">${icon('bolt')}${S.xp}</div>
      <button class="ibtn" id="theme" title="Светлая / тёмная тема" aria-label="Сменить тему">${icon(curTheme() === 'dark' ? 'sun' : 'moon')}</button>
      ${S.level ? `<button class="ibtn" id="gear" title="Настройки" aria-label="Настройки">${icon('gear')}</button>` : ''}
    </div></div></header>`;
}
function render(inner) {
  $app.innerHTML = header() + `<main><div class="wrap">${inner}</div></main>`;
  wireHeader();
}
function wireHeader() {
  const h = document.getElementById('home'); if (h) h.onclick = () => S.level ? home() : onboarding();
  const th = document.getElementById('theme');
  if (th) th.onclick = () => { S.theme = curTheme() === 'dark' ? 'light' : 'dark'; save(); applyTheme(); th.innerHTML = icon(curTheme() === 'dark' ? 'sun' : 'moon'); };
  const g = document.getElementById('gear'); if (g) g.onclick = settings;
}

/* ================= onboarding ================= */
function levelList(cur) {
  return `<div class="lvls">${LEVELS.map(l => `<button class="lvl ${cur === l.id ? 'on' : ''}" data-lvl="${l.id}">
    <span class="code">${l.id === 'C1' ? 'C1–2' : l.id}</span><span><div class="t">${l.name}</div><div class="d">${l.desc}</div></span></button>`).join('')}</div>`;
}
function onboarding() {
  let sel = S.level;
  $app.innerHTML = header() + `<div class="onb">${pepper('happy')}
    <h1>Здравей! Я Чушко.<br>Какой у тебя уровень болгарского?</h1>
    <p class="lead">Подберу задания по силам — без того, что ты ещё не проходил(а). Уровень можно поменять в настройках.</p>
    ${levelList(sel)}</div>
    <div class="stick"><div class="in"><button class="btn wide" id="next" ${sel ? '' : 'disabled'}>Продолжить</button></div></div>`;
  wireHeader();
  $app.querySelectorAll('[data-lvl]').forEach(b => b.onclick = () => {
    sel = b.dataset.lvl; $app.querySelectorAll('.lvl').forEach(x => x.classList.toggle('on', x === b));
    document.getElementById('next').disabled = false;
  });
  document.getElementById('next').onclick = () => { if (!sel) return; S.level = sel; save(); home(); };
}

/* ================= home ================= */
function home() {
  if (!S.level) return onboarding();
  const L = levelOf(S.level), li = LEVELS.indexOf(L);
  const goalP = Math.min(100, Math.round(S.dayXp / S.goal * 100));
  const left = Math.max(0, S.goal - S.dayXp);
  const say = goalP >= 100 ? 'Цель на сегодня выполнена — <b>люто</b>! Можно ещё урок для закрепления.'
    : S.dayXp > 0 ? `Хорошо идёшь! До цели дня осталось <b>${left} XP</b>.`
    : pick(['Здрасти! Пять минут глаголов — и болгарский станет <b>острее</b>.', 'Добро утро! Глаголы сами себя не выучат. <b>Хайде</b>!', 'Каждый день по чуть-чуть — и всё запомнится. <b>Давай</b>!']);
  const track = LEVELS.map((l, i) => `${i ? `<div class="ln ${i <= li ? 'done' : ''}"></div>` : ''}<div class="st ${i < li ? 'done' : i === li ? 'cur' : ''}"><div class="dot">${l.id === 'C1' ? 'C' : l.id}</div></div>`).join('');
  const cards = L.tr.map(id => {
    const t = TR[id], P = pool(id).length;
    return `<button class="tcard ${t.color}" data-tr="${id}">
      <div class="ic">${icon(t.icon)}</div>
      <h3>${t.title}</h3><p>${t.sub}</p>
      <div class="row"><span>Пройдено <b>${countSeen(id)}</b> из ${P}</span><span>К повтору <b>${countDue(id)}</b></span></div>
      <div class="go">Начать урок ${icon('chev')}</div></button>`;
  }).join('');
  render(`
    <div class="greet">${pepper(goalP >= 100 ? 'joy' : 'happy')}<div class="bubble"><div class="say">${say}</div>
      <div class="goal"><span>Цель дня</span><div class="pbar"><i style="width:${goalP}%"></i></div><span><b>${S.dayXp}</b>/${S.goal} XP</span></div></div></div>
    <div class="lvlhead"><span class="badge">${L.id === 'C1' ? 'C1–C2' : L.id}</span><div><h2>${L.topic}</h2><div class="sub">${L.name}</div></div>
      <button class="link" id="chg">Сменить</button></div>
    <div class="track" aria-hidden="true">${track}</div>
    <div class="tgrid">${cards}</div>
    <button class="dictlink" id="rules">${icon('layers')}<span><div class="t">Правила уровня ${L.id === 'C1' ? 'C1–C2' : L.id}</div><div class="s">${(LVL_RULES[S.level] || []).map(l => RULES.filter(r => r.lvl === l).length).reduce((a, b) => a + b, 0)} тем по учебнику: спряжение, аорист, вид</div></span><span class="ar">${icon('chev')}</span></button>
    <button class="dictlink" id="dict">${icon('book')}<span><div class="t">Словарь глаголов</div><div class="s">${VERBS.length} глаголов с переводом и спряжением</div></span><span class="ar">${icon('chev')}</span></button>`);
  $app.querySelectorAll('[data-tr]').forEach(b => b.onclick = () => startLesson(b.dataset.tr));
  document.getElementById('chg').onclick = settings;
  document.getElementById('dict').onclick = () => dict();
  document.getElementById('rules').onclick = rulesView;
}

/* ================= settings sheet ================= */
function settings() {
  const seg = (name, opts, cur) => `<div class="seg" role="group">${opts.map(([v, l]) => `<button data-k="${name}" data-v="${v}" class="${String(cur) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  const el = document.createElement('div');
  el.className = 'scrim';
  el.innerHTML = `<div class="sheet" role="dialog" aria-label="Настройки">
    <div class="hd"><h3>Настройки</h3><button class="ibtn" id="close" aria-label="Закрыть">${icon('x')}</button></div>
    <div class="lab">Уровень</div>${levelList(S.level)}
    <div class="lab">Тема</div>${seg('theme', [['light', 'Светлая'], ['dark', 'Тёмная'], ['auto', 'Как в системе']], S.theme)}
    <div class="lab">Заданий в уроке</div>${seg('len', [[5, '5'], [10, '10'], [15, '15'], [20, '20']], S.len)}
    <div class="lab">Какие глаголы</div>${seg('conj', [['all', 'Все'], ['1', '1 спр.'], ['2', '2 спр.'], ['3', '3 спр.']], S.conj)}
    <div class="lab">Цель дня</div>${seg('goal', [[20, '20 XP'], [50, '50 XP'], [100, '100 XP']], S.goal)}
    <div class="danger"><button id="reset">Сбросить прогресс</button></div></div>`;
  document.body.appendChild(el);
  const close = () => { el.remove(); home(); };
  el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('#close').onclick = close;
  el.querySelectorAll('[data-lvl]').forEach(b => b.onclick = () => {
    S.level = b.dataset.lvl; save(); el.querySelectorAll('.lvl').forEach(x => x.classList.toggle('on', x === b));
  });
  el.querySelectorAll('[data-k]').forEach(b => b.onclick = () => {
    const k = b.dataset.k; S[k] = ['len', 'goal'].includes(k) ? +b.dataset.v : b.dataset.v; save();
    b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    if (k === 'theme') { applyTheme(); wireHeaderIcon(); }
  });
  const rb = el.querySelector('#reset');
  rb.onclick = () => {
    if (!rb.dataset.armed) { rb.dataset.armed = 1; rb.textContent = 'Нажми ещё раз — весь прогресс удалится'; return; }
    const keep = { theme: S.theme, level: S.level }; S = Object.assign(defaults(), keep); save(); close();
  };
  document.addEventListener('keydown', function onEsc(e) { if (e.key === 'Escape' && document.body.contains(el)) { close(); document.removeEventListener('keydown', onEsc); } });
}
function wireHeaderIcon() { const th = document.getElementById('theme'); if (th) th.innerHTML = icon(curTheme() === 'dark' ? 'sun' : 'moon'); }

/* ================= dictionary ================= */
function dict() {
  render(`<div class="dhead"><button class="ibtn" id="back" aria-label="Назад">${icon('back')}</button><h2>Словарь глаголов</h2></div>
    <input class="search" id="q" placeholder="Поиск по-болгарски или по-русски" autocomplete="off">
    <div class="vlist" id="vl"></div>`);
  document.getElementById('back').onclick = home;
  const tb = (h, f) => f ? `<div class="tb"><div class="h">${h}</div><div>${f.map((x, i) => `<i>${PRON[i].split('/')[0]}</i>${esc(x)}`).join('<br>')}</div></div>` : '';
  const strength = v => Math.max(0, ...Object.keys(S.items).filter(k => k.endsWith(':' + v.id)).map(k => S.items[k].b));
  const draw = () => {
    const q = norm(document.getElementById('q').value);
    const rows = VERBS.filter(v => !q || norm(v.nsv + ' ' + v.sv + ' ' + v.aor + ' ' + v.ru).includes(q));
    document.getElementById('vl').innerHTML = rows.slice(0, 120).map(v => {
      const b = strength(v);
      return `<details class="vitem"><summary><span class="cj" title="${esc(v.P ? CLS[v.pc] : String(v.c) + ' спряжение')}">${v.P && v.pc !== 'X' ? clsNum(v) : v.c}</span>
        <span><div class="f3">${esc(v.nsv)}<span>·</span>${esc(v.sv)}<span>·</span>${esc(v.aor)}</div><div class="ru">${esc(v.ru)}</div></span>
        <span class="dots">${[1, 2, 3, 4, 5].map(i => `<i class="${b >= i ? 'on' : ''}"></i>`).join('')}</span></summary>
        <div class="vdet">${v.P ? tb('Настоящее время · ' + esc(v.P[0]) + ' · ' + CLS[v.pc], v.P) + tb('Аорист · ' + esc(v.AO[0]), v.AO) : '<div class="tb">Безличный глагол: обычно только 3 лицо.</div>'}</div></details>`;
    }).join('') + (rows.length > 120 ? `<div class="empty">Показано 120 из ${rows.length} — уточни поиск</div>` : '') || '<div class="empty">Ничего не найдено</div>';
  };
  draw();
  document.getElementById('q').oninput = draw;
}

/* ================= lesson ================= */
let L = null;
function startLesson(tid) {
  document.querySelectorAll('.confetti').forEach(c => c.remove());
  const qs = buildSession(tid);
  if (!qs.length) return;
  L = { tid, qs, i: 0, total: qs.length, done: 0, right: 0, combo: 0, xp: 0, mistakes: [], copies: new Set(), state: 'ask' };
  renderQ();
}
function frame(body) {
  const pct = Math.round(L.done / L.total * 100);
  return `<div class="lesson" role="main">
    <div class="l-head"><button class="ibtn" id="quit" title="Выйти" aria-label="Выйти">${icon('x')}</button>
      <div class="pbar g"><i style="width:${pct}%"></i></div><div class="combo">${L.combo >= 3 ? '🔥' + L.combo : ''}</div></div>
    <div class="l-body">${body}</div>
    <div class="l-foot" id="foot"><div class="in"><div class="grow" id="fbx"></div>
      <button class="btn" id="act" disabled>Проверить</button></div></div></div>`;
}
function inputHtml(attrs, ph = '?') { return `<input class="ans" ${attrs} autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" placeholder="${esc(ph)}">`; }

function renderQ() {
  const q = L.qs[L.i], v = q.v, t = q.t; L.state = 'ask'; L.choice = null;
  let b = q.isNew ? '<div class="q-tag new">✨ Новый глагол</div>' : '';
  if (t.kind === 'conj') {
    const forms = v[t.tense], part = reflReq(v) ? ' ' + v.rf : '';
    b += `<div class="q-title">${t.tense === 'P' ? 'Проспрягай в настоящем времени' : 'Проспрягай в аористе'}</div>
      <div class="vhead"><span class="w">${esc(forms[0])}${esc(part)}</span>
        <span class="k ${t.tense === 'AO' ? 'b' : ''}">${t.tense === 'P' ? CLS[v.pc] : 'от «да ' + esc(v.A[1][0]) + '»'}</span>
</div>
      <div class="ctable">${forms.map((f, i) => `<div class="crow" data-i="${i}"><div class="pr">${PRON[i]}${esc(part)}</div><div class="fm">${
        q.hide.includes(i) ? inputHtml(`data-i="${i}"`, '…') + '<div class="fix" hidden></div>' : esc(f)}</div></div>`).join('')}</div>
      <div class="trans"><span class="flag">RU</span><span class="t">${esc(v.ru)}</span></div>`;
  } else if (t.kind === 'forms') {
    const forms = [v.nsv, v.sv, v.aor], LB = ['Несов. вид (НСВ)', 'Сов. вид (СВ)', 'Аорист'];
    const ph = i => t.hide === 3 ? v.A[i][0].slice(0, 2) + '…' : '?';
    b += `<div class="q-title">${q.hide.length === 1 ? 'Впиши недостающую форму' : q.hide.length === 2 ? 'Впиши две недостающие формы' : 'Вспомни все три формы по переводу'}</div><div class="forms">` +
      forms.map((f, i) => q.hide.includes(i)
        ? `<div class="fcard hid" data-f="${i}"><div class="lb">${LB[i]}</div><div class="body"><div class="inwrap">${i === 1 && /^да\b/.test(f) ? '<span class="pre">да</span>' : ''}${inputHtml(`data-i="${i}"`, ph(i))}</div><div class="fix" hidden></div></div></div>`
        : `<div class="fcard"><div class="lb">${LB[i]}</div><div class="body"><div class="val">${esc(f)}</div></div></div>`).join('') +
      `</div><div class="trans"><span class="flag">RU</span><span class="t">${esc(v.ru)}</span></div>`;
  } else {
    const [a, c] = q.s.x.split(/\[[^\]]+\]/);
    const hint = {
      base: `<span class="f">${esc(q.s.t[0] === 's' ? 'да ' + q.s.b : q.s.b)}</span>`,
      forms: `<span class="f">${esc(v.nsv)}<span>·</span>${esc(v.sv)}<span>·</span>${esc(v.aor)}</span>`,
      nsv: `<span class="f">${esc(v.nsv)}</span>`, ru: ''
    }[t.hint];
    const slot = q.opts ? '<span class="slot" id="slot">&nbsp;</span>' : inputHtml('id="sa" size="7"', '…');
    b += `<div class="q-title">${q.opts ? 'Выбери правильную форму' : 'Впиши глагол в правильной форме'}</div>
      <div class="hint">${hint}<span class="ru">${esc(v.ru)}</span></div>
      <div class="sentence" id="sent">${markTime(esc(a))}${slot}${markTime(esc(c))}</div>
      ${q.s.r ? `<div class="strans"><span class="flag">RU</span><span>${esc(q.s.r)}</span></div>` : ''}` +
      (q.opts ? `<div class="opts">${q.opts.map((o, i) => `<button class="opt" data-o="${esc(o)}"><kbd>${i + 1}</kbd>${esc(o)}</button>`).join('')}</div>` : '');
  }
  document.querySelector('.lesson')?.remove();
  document.body.insertAdjacentHTML('beforeend', frame(b));
  wireQ(q);
}
function wireQ(q) {
  const lesson = document.querySelector('.lesson'), act = document.getElementById('act');
  document.getElementById('quit').onclick = () => endLesson(true);
  wireSpeak(lesson);
  const inputs = [...lesson.querySelectorAll('input.ans')];
  const upd = () => { act.disabled = q.opts ? !L.choice : inputs.some(i => !i.value.trim()); };
  inputs.forEach((inp, k) => {
    inp.oninput = () => { if (inp.id === 'sa') inp.size = Math.max(7, inp.value.length + 1); upd(); };
    inp.onkeydown = e => {
      if (e.key !== 'Enter') return;
      e.preventDefault(); e.stopPropagation();
      const nxt = inputs.slice(k + 1).find(x => !x.value.trim());
      if (nxt) nxt.focus(); else if (!act.disabled) act.click();
    };
  });
  lesson.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    if (L.state !== 'ask') return;
    lesson.querySelectorAll('.opt').forEach(x => x.classList.toggle('on', x === b));
    L.choice = b.dataset.o; document.getElementById('slot').textContent = L.choice; upd();
  });
  act.onclick = () => L.state === 'ask' ? check(q) : next();
  if (inputs[0] && matchMedia('(min-width: 700px)').matches) setTimeout(() => inputs[0].focus(), 60);
}
document.addEventListener('keydown', e => {
  if (!L || !document.querySelector('.lesson')) return;
  if (e.key === 'Enter' && L.state === 'fb' && !e.repeat && !/^(INPUT|BUTTON)$/.test(e.target.tagName) && Date.now() - (L.fbAt || 0) > 400) { e.preventDefault(); next(); }
  const q = L.qs[L.i];
  if (L.state === 'ask' && q && q.opts && /^[1-4]$/.test(e.key)) document.querySelectorAll('.opt')[+e.key - 1]?.click();
});

function check(q) {
  const v = q.v, t = q.t; let ok = true, why = '', ansline = '';
  const lesson = document.querySelector('.lesson');
  if (t.kind === 'conj') {
    const forms = v[t.tense], wrong = [];
    q.hide.forEach(i => {
      const inp = lesson.querySelector(`input.ans[data-i="${i}"]`), row = inp.closest('.crow');
      const good = coreWords(inp.value) === forms[i];
      row.classList.add(good ? 'ok' : 'bad'); inp.readOnly = true;
      if (!good) { wrong.push(i); const fx = row.querySelector('.fix'); fx.textContent = forms[i]; fx.hidden = false; }
    });
    ok = !wrong.length;
    ansline = ok ? '' : wrong.map(i => `${PRON[i]} — ${esc(forms[i])}`).join(' · ');
    const dg = [];
    wrong.forEach(i => {
      const g = coreWords(lesson.querySelector(`input.ans[data-i="${i}"]`).value);
      (t.tense === 'P' ? diagPresent(forms[0], v.pc, forms, i, g) : diagAorist(forms, i, g, null)).forEach(m => { if (!dg.includes(m)) dg.push(m); });
    });
    why = diagHtml(dg) + `<p>${t.tense === 'P' ? presRule(v.pc, forms) : aorRule(v, forms)}</p><p>${mini(forms, -1)}</p>` +
      rlinks(t.tense === 'P' ? [CLS_RULE[v.pc], !ok && v.pc !== 'C' && v.pc !== 'X' ? 'which' : null, reflReq(v) ? 'refl' : null] : ['aor-end', v.rid]);
    addSpeak(lesson, forms.map((f, i) => PRON[i].split('/')[0] + (reflReq(v) ? ' ' + v.rf : '') + ' ' + f).join(', '));
  } else if (t.kind === 'forms') {
    const wrong = [], F = [v.nsv, v.sv, v.aor];
    let tip = '';
    q.hide.forEach(i => {
      const inp = lesson.querySelector(`input.ans[data-i="${i}"]`), card = inp.closest('.fcard');
      const good = v.A[i].includes(coreWords(inp.value));
      card.classList.remove('hid'); card.classList.add(good ? 'ok' : 'bad'); inp.readOnly = true;
      if (!good) { wrong.push(i); const fx = card.querySelector('.fix'); fx.textContent = F[i]; fx.hidden = false; }
      else if (reflReq(v) && !/(^|\s)(се|си)(\s|$)/.test(norm(inp.value))) tip = `Не забывай частицу <b>${v.rf}</b>: ${esc(F[i])}.`;
    });
    ok = !wrong.length;
    ansline = `${esc(v.nsv)} — ${esc(v.sv)} — ${esc(v.aor)}`;
    const parts = [];
    if (!ok && (wrong.includes(0) || wrong.includes(1))) parts.push(`<p><span class="lbl">вид</span>${aspectNote(v)}</p>`);
    if (!ok && wrong.includes(2)) {
      const g = coreWords(lesson.querySelector('input.ans[data-i="2"]').value);
      if (g && v.AO && v.AO.includes(g) && g !== v.AO[0]) parts.push(`<div class="diag"><p>«${esc(g)}» — это форма для <b>${PRON[v.AO.indexOf(g)]}</b>; в этом упражнении аорист пишем в форме для <b>аз</b>: ${esc(v.AO[0])}.</p></div>`);
      if (v.r) parts.push(`<p><span class="lbl">аорист</span>${v.r}</p>`);
    }
    if (v.n) parts.push(`<p>${v.n}</p>`);
    if (tip) parts.push(`<p>${tip}</p>`);
    parts.push(`<p><span class="lbl">перевод</span>${esc(v.ru)}</p>`);
    parts.push(rlinks([!ok && (wrong.includes(0) || wrong.includes(1)) ? 'aspect' : null, !ok && wrong.includes(2) ? v.rid : null]));
    why = parts.join('');
    addSpeak(lesson, F.join(', '));
  } else {
    const given = q.opts ? L.choice : document.getElementById('sa').value;
    ok = norm(given) === norm(q.answer);
    const [a, c] = q.s.x.split(/\[[^\]]+\]/);
    document.getElementById('sent').innerHTML = `${markTime(esc(a))}<span class="filled ${ok ? 'ok' : 'bad'}">${esc(q.answer)}</span>${markTime(esc(c))}${speakBtn(q.s.x)}`;
    wireSpeak(document.getElementById('sent'));
    if (q.opts) lesson.querySelectorAll('.opt').forEach(x => {
      x.disabled = true;
      if (norm(x.dataset.o) === norm(q.answer)) x.classList.add('ok'); else if (x.classList.contains('on')) x.classList.add('bad');
    });
    ansline = ok ? '' : (q.opts ? esc(q.answer) : `Ты написал(а): <s>${esc(given)}</s> → <b>${esc(q.answer)}</b>`);
    const kind = q.s.t[0];
    why = (ok ? '' : diagHtml(diagSentence(v, q.s, given))) + sentenceWhy(v, q.s) +
      rlinks([kind === 'a' ? 'aor-end' : null, kind === 'a' ? v.rid : null, kind === 's' ? (S.level === 'A1' ? 'da1' : 'da') : null,
        kind === 's' && /(^|\s)ще\s/i.test(q.s.x) && S.level !== 'A1' ? 'future' : null,
        kind === 'p' && S.level !== 'A1' && S.level !== 'A2' ? 'aspect' : null, kind !== 'a' && q.s.c ? CLS_RULE[q.s.c] : null]);
    if (ok) setTimeout(() => speak(q.s.x), 150);
  }
  const key = tkey(q.tid);
  if (!L.copies.has(L.i)) grade(key, v, ok);
  if (ok) { L.right++; L.combo++; L.xp += 10 + (L.combo >= 5 ? 5 : 0); }
  else {
    L.combo = 0;
    if (!L.mistakes.includes(v)) L.mistakes.push(v);
    if (!L.copies.has(L.i)) { const cp = makeQ(q.tid, v); cp.isNew = false; L.qs.push(cp); L.copies.add(L.qs.length - 1); L.total++; }
    lesson.querySelector('.l-body').classList.add('shake');
  }
  L.done++;
  lesson.querySelector('.l-head .pbar i').style.width = Math.round(L.done / L.total * 100) + '%';
  lesson.querySelector('.combo').textContent = L.combo >= 3 ? '🔥' + L.combo : '';
  const foot = document.getElementById('foot');
  foot.classList.add(ok ? 'ok' : 'bad');
  document.getElementById('fbx').innerHTML = `<div class="fb">${pepper(ok ? 'joy' : 'sad', 'face')}<div>
    <h4>${ok ? pick(PRAISE) : 'Правильный ответ:'}</h4>${ansline ? `<div class="ansline">${ansline}</div>` : ''}<div class="why">${why}</div></div></div>`;
  wireRules(document.getElementById('fbx'));
  const lb = lesson.querySelector('.l-body');
  lb.style.paddingBottom = (foot.offsetHeight + 24) + 'px';
  const bads = lesson.querySelectorAll('.crow.bad, .fcard.bad, .sentence');
  if (bads.length) requestAnimationFrame(() => bads[bads.length - 1].scrollIntoView({ block: 'nearest', behavior: 'smooth' }));
  const act = document.getElementById('act');
  act.textContent = 'Дальше'; act.disabled = false; act.className = 'btn ' + (ok ? '' : 'red');
  L.state = 'fb'; L.fbAt = Date.now();
  act.onkeydown = e => { if (e.key === 'Enter' && Date.now() - L.fbAt < 400) e.preventDefault(); };
  act.onclick = () => { if (Date.now() - L.fbAt > 300) next(); };
  setTimeout(() => act.focus(), 50);
}
function addSpeak(lesson, text) {
  const tr = lesson.querySelector('.trans');
  if (tr && canSpeak) { tr.insertAdjacentHTML('beforeend', speakBtn(text)); wireSpeak(tr); }
}
function next() { L.i++; if (L.i >= L.qs.length) return endLesson(false); renderQ(); }
function endLesson(quit) {
  document.querySelector('.lesson')?.remove();
  if (canSpeak) try { speechSynthesis.cancel(); } catch (e) {}
  S.xp += L.xp; S.dayXp += L.xp;
  if (!quit || L.done >= 5) { const t = today(); if (S.lastDay !== t) { S.streak = S.lastDay === t - 1 ? S.streak + 1 : 1; S.lastDay = t; } }
  save();
  if (quit) { L = null; return home(); }
  const acc = Math.round(L.right / Math.max(1, L.done) * 100), tid = L.tid, mist = L.mistakes, xp = L.xp;
  L = null;
  render(`<div class="end">${pepper('joy')}
    <h2>${acc >= 90 ? 'Люто! Урок пройден! 🌶' : acc >= 60 ? 'Добре! Урок пройден!' : 'Урок пройден — завтра будет лучше!'}</h2>
    <div class="tiles"><div class="tile"><div class="h">Опыт</div><div class="v">+${xp} XP</div></div>
      <div class="tile g"><div class="h">Точность</div><div class="v">${acc}%</div></div>
      <div class="tile b"><div class="h">Серия</div><div class="v">${liveStreak()} дн.</div></div></div>
    ${mist.length ? `<div class="mist"><div class="lab">Повтори эти глаголы</div>${mist.map(v => `<div class="row"><div><b>${esc(v.nsv)}</b> — ${esc(v.sv)} — ${esc(v.aor)}</div><div class="r">${esc(v.ru)}</div></div>`).join('')}</div>` : ''}
    <div class="endbtns"><button class="btn ghost" id="h2">На главную</button><button class="btn" id="again">Ещё урок</button></div></div>`);
  document.getElementById('h2').onclick = home;
  document.getElementById('again').onclick = () => startLesson(tid);
  confetti();
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'confetti';
  const colors = ['#E53935', '#43A047', '#FFC800', '#1CB0F6', '#FF9600'];
  for (let i = 0; i < 60; i++) {
    const c = document.createElement('i');
    c.style.left = Math.random() * 100 + 'vw'; c.style.background = pick(colors);
    c.style.animationDuration = 1.6 + Math.random() * 1.8 + 's'; c.style.animationDelay = Math.random() * .5 + 's';
    box.appendChild(c);
  }
  document.body.appendChild(box); setTimeout(() => box.remove(), 4200);
}

if (canSpeak) try { speechSynthesis.getVoices(); } catch (e) {}
window.PL = { diagPresent, diagAorist, diagSentence, presentJS };
S.level ? home() : onboarding();
}
