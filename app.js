/* Пиперлинго — тренажёр болгарских глаголов */
(() => {
'use strict';

const VERBS = window.VERBS || [];
const byId = Object.fromEntries(VERBS.map(v => [v.id, v]));
const KEY = 'piperlingo.v1';
const INTERVALS = [0, 1, 2, 4, 7, 15, 30]; // дней до повтора по «коробкам» Лейтнера
const $app = document.getElementById('app');

/* ---------------- state ---------------- */
const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 60000) / 864e5); };
const defaults = () => ({ xp: 0, streak: 0, lastDay: null, goal: 50, day: today(), dayXp: 0, items: {},
  set: { conj: 'all', len: 10, m1: 'mix', m2: 'type' }, tab: 'forms' });
let S;
try { S = Object.assign(defaults(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { S = defaults(); }
S.set = Object.assign(defaults().set, S.set || {});
if (S.day !== today()) { S.day = today(); S.dayXp = 0; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const liveStreak = () => (S.lastDay != null && S.lastDay >= today() - 1) ? S.streak : 0;

/* ---------------- helpers ---------------- */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.random() * a.length | 0];
const norm = s => String(s || '').toLowerCase().replace(/ё/g, 'е').replace(/[.,!?;:«»"'()\[\]]/g, ' ').replace(/\s+/g, ' ').trim();
const coreWords = s => norm(s).split(' ').filter(w => w && !['да', 'се', 'си', 'ще'].includes(w)).join(' ');
const hasRefl = s => /(^|\s)(се|си)(\s|$)/.test(norm(s));
const reflRequired = v => v.rf === 'се' || v.rf === 'си';
const svPrefix = f => f.startsWith('да ') || f.startsWith('да(') ? 'да' : '';
const FORM_LABELS = ['Несов. вид (НСВ)', 'Сов. вид (СВ)', 'Аорист (мин. св. вр.)'];
const FORM_SHORT = ['НСВ', 'СВ', 'аорист'];
const PERSONS = ['1 л. ед. ч. (аз)', '2 л. ед. ч. (ти)', '3 л. ед. ч. (той/тя/то)', '1 л. мн. ч. (ние)', '2 л. мн. ч. (вие)', '3 л. мн. ч. (те)'];
const PRAISE = ['Отлично!', 'Супер!', 'Браво!', 'Точно так!', 'Много добре!', 'Люто! 🌶', 'Чудесно!'];
const SPEECH = ['Здрасти! Я <b>Чушко</b>. Пять минут глаголов в день — и болгарский станет острее!',
  'Добро утро! Глаголы сами себя не выучат. <b>Хайде</b>!', 'Без глагола и чушка не люта. Потренируемся?',
  'Каждый день по чуть-чуть — и <b>аорист</b> будет как родной.', 'Перчик верит в тебя! <b>Давай</b>!'];
const itemKey = (mode, id) => mode + ':' + id;
const item = (mode, id) => S.items[itemKey(mode, id)];

/* ---------------- mascot ---------------- */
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
  return `<svg class="${cls}" viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg" aria-label="Чушко">
  <path d="M60 24 C 62 16, 66 10, 74 7" fill="none" stroke="#2E7D32" stroke-width="6" stroke-linecap="round"/>
  <path d="M60 30 C 86 27, 98 40, 93 60 C 89 82, 82 100, 99 115 C 70 114, 45 99, 35 78 C 25 57, 31 32, 60 30 Z" fill="#E53935"/>
  <path d="M60 30 C 86 27, 98 40, 93 60 C 89 82, 82 100, 99 115 C 86 110, 78 98, 80 80 C 82 62, 86 44, 60 30 Z" fill="#C62828" opacity=".55"/>
  <ellipse cx="42" cy="48" rx="5" ry="10" fill="#fff" opacity=".35" transform="rotate(18 42 48)"/>
  <path d="M40 33 C 48 22, 72 22, 80 33 C 72 37, 48 37, 40 33 Z" fill="#43A047"/>
  ${eyes}${brows}
  <ellipse cx="41" cy="70" rx="5" ry="3" fill="#FF8A80" opacity=".9"/><ellipse cx="85" cy="70" rx="5" ry="3" fill="#FF8A80" opacity=".9"/>
  ${mouth}</svg>`;
}

/* ---------------- speech ---------------- */
const canSpeak = 'speechSynthesis' in window;
function speak(text) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\[|\]/g, ''));
  u.lang = 'bg-BG'; u.rate = 0.9;
  const bg = speechSynthesis.getVoices().find(v => /^bg/i.test(v.lang));
  if (bg) u.voice = bg;
  speechSynthesis.speak(u);
}
const speakBtn = text => canSpeak ? `<button class="speak" title="Послушать" data-say="${esc(text)}">🔊</button>` : '';

/* ---------------- grammar explanations ---------------- */
function aspectNote(v) {
  const n = v.A[0][0], s = v.A[1][0];
  if (n === s) return `У этого глагола одна форма для обоих видов: <b>${esc(n)}</b> — поэтому СВ = НСВ.`;
  const alt = v.A[0].find(x => s.endsWith(x) && s.length > x.length);
  if (alt) return `СВ образуется <b>приставкой «${esc(s.slice(0, s.length - alt.length))}-»</b>: ${esc(alt)} → ${esc(s)}. НСВ — процесс/повторение, СВ — один законченный результат.`;
  if (/(ва|я|а)м$/.test(n)) return `Видовая пара на суффиксе: НСВ <b>${esc(n)}</b> (3-е спряжение, -ам/-ям — длительное, повторяющееся действие) ↔ СВ <b>${esc(s)}</b> (одно законченное действие). Запоминайте парой!`;
  return `Видовая пара: НСВ <b>${esc(n)}</b> (процесс) ↔ СВ <b>${esc(s)}</b> (результат). Основа меняется — такие пары учат наизусть.`;
}
const PRES = {
  A: ['-а/-я', '-еш', '-е', '-ем', '-ете', '-ат/-ят'],
  B: ['-а/-я', '-иш', '-и', '-им', '-ите', '-ат/-ят'],
  C: ['-ам/-ям', '-аш/-яш', '-а/-я', '-аме/-яме', '-ате/-яте', '-ат/-ят']
};
const AOR = ['-х', '— (без -х)', '— (без -х)', '-хме', '-хте', '-ха'];
const IRREG = { 'ям': 'ям, ядеш, яде, ядем, ядете, ядат', 'изям': 'изям, изядеш, изяде, изядем, изядете, изядат', 'дам': 'дам, дадеш, даде, дадем, дадете, дадат', 'мога': 'мога, можеш, може, можем, можете, могат' };
function presClass(form, v) {
  if (/[ая]м$/.test(form)) return 'C';
  return v.c === 2 ? 'B' : 'A';
}
function endingsHtml(list, idx) {
  return `<span class="endings">${list.map((e, i) => `<span class="${i === idx ? 'cur' : ''}">${i < 3 ? ['аз', 'ти', 'той'][i] : ['ние', 'вие', 'те'][i - 3]} ${esc(e)}</span>`).join('')}</span>`;
}
function sentenceWhy(v, s) {
  const kind = s.t[0], pidx = (+s.t[1] - 1) + (s.t[2] === 'p' ? 3 : 0);
  const chain = `<p><span class="lbl">формы</span><b>${esc(v.nsv)}</b> — <b>${esc(v.sv)}</b> — <b>${esc(v.aor)}</b> · ${esc(v.ru)}</p>`;
  let html = '';
  if (kind === 'a') {
    html += `<p><span class="lbl">время</span><b>Аорист</b> (минало свършено време): законченное действие в прошлом. Берём основу от <b>${esc(v.aor)}</b>.</p>`;
    const aor = /ох$/.test(v.A[2][0]) ? ['-х', '-е (ох → е)', '-е (ох → е)', '-хме', '-хте', '-ха'] : AOR;
    html += `<p><span class="lbl">лицо</span>${PERSONS[pidx]}: ${endingsHtml(aor, pidx)}</p>`;
    if (v.r) html += `<p><span class="lbl">правило</span>${v.r}</p>`;
    if (v.n) html += `<p>${v.n}</p>`;
  } else {
    const base = kind === 'p' ? v.A[0][0] : v.A[1][0];
    html += kind === 'p'
      ? `<p><span class="lbl">вид</span><b>НСВ, настоящее время</b>: действие происходит сейчас, повторяется (всеки ден, винаги, обикновено) или это состояние. Основа — <b>${esc(base)}</b>.</p>`
      : `<p><span class="lbl">вид</span><b>СВ в форме настоящего времени</b>: после <b>да / ще / ако / за да</b> — одно конкретное законченное действие. Основа — <b>${esc(base)}</b>.</p>`;
    if (IRREG[base]) html += `<p><span class="lbl">лицо</span>${PERSONS[pidx]}. Неправильный глагол: <b>${IRREG[base]}</b>.</p>`;
    else html += `<p><span class="lbl">лицо</span>${PERSONS[pidx]}: ${endingsHtml(PRES[presClass(base, v)], pidx)}</p>`;
  }
  return html + chain;
}

/* ---------------- scheduling (spaced repetition) ---------------- */
function pool(mode) {
  const c = S.set.conj;
  return VERBS.filter(v => c === 'all' || String(v.c) === c);
}
function buildSession(mode) {
  const p = pool(mode), t = today(), N = S.set.len;
  const due = shuffle(p.filter(v => { const it = item(mode, v.id); return it && it.d <= t; }))
    .sort((a, b) => item(mode, a.id).b - item(mode, b.id).b);
  const fresh = shuffle(p.filter(v => !item(mode, v.id)));
  const rest = shuffle(p.filter(v => { const it = item(mode, v.id); return it && it.d > t; }))
    .sort((a, b) => item(mode, a.id).d - item(mode, b.id).d);
  const nNew = Math.min(fresh.length, Math.max(Math.ceil(N * 0.4), N - due.length));
  let list = due.slice(0, N - nNew).concat(fresh.slice(0, nNew));
  if (list.length < N) list = list.concat(rest.slice(0, N - list.length));
  return shuffle(list).map(v => makeQ(mode, v));
}
function makeQ(mode, v) {
  const isNew = !item(mode, v.id);
  if (mode === 'forms') {
    let k = S.set.m1 === 'one' ? 1 : S.set.m1 === 'two' ? 2 : (Math.random() < 0.5 ? 1 : 2);
    if (isNew && S.set.m1 === 'mix') k = 1;
    const hide = shuffle([0, 1, 2]).slice(0, k).sort();
    return { mode, v, hide, isNew };
  }
  const s = pick(v.s);
  const answer = s.x.match(/\[([^\]]+)\]/)[1];
  let opts = null;
  if (S.set.m2 === 'choose') {
    const cands = [...new Set([...v.s.map(x => x.x.match(/\[([^\]]+)\]/)[1].toLowerCase()), v.A[0][0], v.A[1][0], v.A[2][0],
      v.A[2][0].replace(/х$/, 'ха'), v.A[2][0].replace(/х$/, 'хме')])].filter(x => x !== answer.toLowerCase());
    opts = shuffle([answer.toLowerCase(), ...shuffle(cands).slice(0, 3)]);
  }
  return { mode, v, s, answer, opts, isNew };
}
function grade(mode, v, ok) {
  const k = itemKey(mode, v.id), t = today();
  const it = S.items[k] || { b: 0, d: t, n: 0, ok: 0, er: 0 };
  it.n++; ok ? it.ok++ : it.er++;
  it.b = ok ? Math.min(it.b + 1, INTERVALS.length - 1) : Math.max(0, it.b - 2);
  it.d = t + (ok ? INTERVALS[it.b] : 0);
  S.items[k] = it;
}

/* ---------------- shell ---------------- */
function shell(inner) {
  const st = liveStreak(), p = Math.min(100, Math.round(S.dayXp / S.goal * 100));
  $app.innerHTML = `
  <header class="top"><div class="top-in">
    <div class="brand"><img src="logo.svg" alt=""><div>Пиперлинго<small>глаголы с перчинкой</small></div></div>
    <div class="stats">
      <div class="stat fire ${st ? '' : 'off'}" title="Дней подряд">🔥 ${st}</div>
      <div class="stat xp" title="Опыт">⚡ ${S.xp}</div>
      <div class="ring" style="--p:${p}" title="Цель дня: ${S.dayXp}/${S.goal} XP"><span>${p >= 100 ? '✓' : p + '%'}</span></div>
    </div></div></header>
  <nav class="tabs">
    <button class="tab ${S.tab === 'forms' ? 'on' : ''}" data-tab="forms"><span class="ic">🌶</span>Три формы</button>
    <button class="tab ${S.tab === 'sent' ? 'on' : ''}" data-tab="sent"><span class="ic">💬</span>Предложения</button>
    <button class="tab ${S.tab === 'dict' ? 'on' : ''}" data-tab="dict"><span class="ic">📖</span>Словарь</button>
  </nav>
  <main>${inner}</main>`;
  $app.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { S.tab = b.dataset.tab; save(); home(); });
}
function chips(name, options, cur) {
  return `<div class="chips">${options.map(([val, lab]) => `<button class="chip ${String(cur) === String(val) ? 'on' : ''}" data-set="${name}" data-val="${val}">${lab}</button>`).join('')}</div>`;
}
function countDue(mode) { const t = today(); return pool(mode).filter(v => { const it = item(mode, v.id); return it && it.d <= t; }).length; }
function countSeen(mode) { return pool(mode).filter(v => item(mode, v.id)).length; }

function home() {
  if (S.tab === 'dict') return dict();
  const mode = S.tab, P = pool(mode).length;
  const conj = chips('conj', [['all', 'Все'], ['1', '1 спряжение'], ['2', '2 спряжение'], ['3', '3 спряжение']], S.set.conj);
  const len = chips('len', [[5, '5'], [10, '10'], [20, '20'], [30, '30']], S.set.len);
  const sub = mode === 'forms'
    ? chips('m1', [['one', 'Скрыть 1 форму'], ['two', 'Скрыть 2 формы'], ['mix', 'Микс']], S.set.m1)
    : chips('m2', [['type', '⌨️ Вписывать'], ['choose', '👆 Выбирать']], S.set.m2);
  const title = mode === 'forms' ? 'Три формы глагола' : 'Глагол в предложении';
  const desc = mode === 'forms'
    ? 'НСВ · СВ · аорист. Видишь одну или две формы — впиши недостающие. Перевод всегда внизу, ошибки объясняю.'
    : 'Вставь глагол в нужной форме: вид, время и лицо. 802 предложения — по два на каждый глагол из твоих таблиц.';
  shell(`
  <div class="hero">${pepper('happy')}<div class="bubble">${pick(SPEECH)}</div></div>
  <div class="card">
    <h3>${title}</h3><p class="sub">${desc}</p>
    <div class="opt-label">Глаголы</div>${conj}
    <div class="opt-label">Режим</div>${sub}
    <div class="opt-label">Заданий в уроке</div>${len}
    <div class="meta">
      <span class="pill">К повторению: <b>${countDue(mode)}</b></span>
      <span class="pill">Изучено: <b>${countSeen(mode)}</b> из ${P}</span>
      <span class="pill">Сегодня: <b>${S.dayXp}</b>/${S.goal} XP</span>
    </div>
    <div style="margin-top:18px"><button class="btn big" id="go">Начать урок</button></div>
  </div>
  <p class="foot-note">Прогресс хранится в этом браузере. Повторы идут по интервалам 1 → 2 → 4 → 7 → 15 → 30 дней.</p>`);
  $app.querySelectorAll('[data-set]').forEach(b => b.onclick = () => {
    const k = b.dataset.set; S.set[k] = k === 'len' ? +b.dataset.val : b.dataset.val; save(); home();
  });
  document.getElementById('go').onclick = () => startLesson(mode);
}

/* ---------------- dictionary / progress ---------------- */
function dict(q = '') {
  const cov = m => VERBS.filter(v => S.items[itemKey(m, v.id)]).length;
  const strong = m => VERBS.filter(v => (S.items[itemKey(m, v.id)] || {}).b >= 4).length;
  const T = VERBS.length;
  const box = (k, n, sub) => `<div class="pbox"><div class="k">${k}</div><div class="n">${n}<small style="font-size:15px;color:#AFAFAF"> / ${T}</small></div>
     <div class="pbar"><i style="width:${n / T * 100}%"></i></div><div style="font-size:13px;color:#777;margin-top:6px">${sub}</div></div>`;
  shell(`
   <div class="progrow">
     ${box('Три формы — пройдено', cov('forms'), `крепко выучено: ${strong('forms')}`)}
     ${box('Предложения — пройдено', cov('sent'), `крепко выучено: ${strong('sent')}`)}
     <div class="pbox"><div class="k">Серия</div><div class="n">🔥 ${liveStreak()}</div><div style="font-size:13px;color:#777">дней подряд · всего ⚡ ${S.xp} XP</div></div>
   </div>
   <input class="search" id="q" placeholder="Поиск: болгарский или русский…" value="${esc(q)}">
   <table class="vtable" id="vt"></table>
   <p class="foot-note"><button class="linkbtn" id="reset">Сбросить прогресс</button></p>`);
  const render = () => {
    const s = norm(document.getElementById('q').value);
    const rows = VERBS.filter(v => !s || norm(v.nsv + ' ' + v.sv + ' ' + v.aor + ' ' + v.ru).includes(s)).slice(0, 450);
    const dots = v => { const b = Math.max((item('forms', v.id) || {}).b || 0, (item('sent', v.id) || {}).b || 0); return `<div class="dots">${[1, 2, 3, 4, 5].map(i => `<i class="${b >= i ? 'on' : ''}"></i>`).join('')}</div>`; };
    document.getElementById('vt').innerHTML = rows.map(v => `<tr>
      <td><span class="cj">${v.c}</span></td>
      <td><b>${esc(v.nsv)}</b><div class="ru">${esc(v.ru)}</div></td>
      <td>${esc(v.sv)}</td><td>${esc(v.aor)}</td>
      <td class="hide-sm">${dots(v)}</td></tr>`).join('') || '<tr><td>Ничего не найдено</td></tr>';
  };
  render();
  document.getElementById('q').oninput = render;
  const rb = document.getElementById('reset');
  rb.onclick = () => {
    if (!rb.dataset.armed) { rb.dataset.armed = 1; rb.textContent = 'Нажми ещё раз — прогресс удалится'; rb.style.color = '#EA2B2B'; return; }
    const t = S.tab; S = defaults(); S.tab = t; save(); home();
  };
}

/* ---------------- lesson ---------------- */
let L = null;
function startLesson(mode) {
  const qs = buildSession(mode);
  if (!qs.length) return;
  L = { mode, qs, i: 0, total: qs.length, done: 0, right: 0, wrong: 0, combo: 0, xp: 0, mistakes: [], requeued: new Set(), state: 'ask' };
  renderQ();
}
function lessonFrame(body) {
  const pct = Math.round(L.done / L.total * 100);
  return `<div class="lesson">
    <div class="l-head"><button class="x" id="quit" title="Выйти">✕</button>
      <div class="bar"><i style="width:${pct}%"></i></div><div class="combo">${L.combo >= 3 ? '🔥' + L.combo : ''}</div></div>
    <div class="l-body">${body}</div>
    <div class="l-foot" id="foot"><div class="in">
      <div class="grow" id="fbx"></div>
      <button class="btn" id="act" disabled>Проверить</button></div></div></div>`;
}
function renderQ() {
  const q = L.qs[L.i]; L.state = 'ask'; L.choice = null;
  const v = q.v;
  let body = q.isNew ? '<div class="q-tag new">✨ Новый глагол</div>' : '';
  if (q.mode === 'forms') {
    const forms = [v.nsv, v.sv, v.aor];
    body += `<div class="q-title">${q.hide.length === 1 ? 'Впиши недостающую форму' : 'Впиши две недостающие формы'}</div><div class="forms">` +
      forms.map((f, i) => {
        if (!q.hide.includes(i)) return `<div class="fcard"><div class="lab">${FORM_LABELS[i]}</div><div class="body"><div class="val">${esc(f)}</div></div></div>`;
        const pre = i === 1 && svPrefix(f) ? '<span class="pre">да</span>' : '';
        return `<div class="fcard hid" data-f="${i}"><div class="lab">${FORM_LABELS[i]}</div><div class="body">
          <div class="inwrap">${pre}<input class="ans" data-i="${i}" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="?"></div>
          <div class="fix" hidden></div></div></div>`;
      }).join('') + `</div>
      <div class="trans"><span class="flag">RU</span><div style="flex:1">${esc(v.ru)}</div>${speakBtn(forms.join(', '))}</div>`;
  } else {
    const [a, b] = q.s.x.split(/\[[^\]]+\]/);
    const slot = q.opts ? '<span class="slot" id="slot">&nbsp;</span>'
      : `<input class="ans" id="sa" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="…" size="8">`;
    body += `<div class="q-title">Вставь глагол в правильной форме</div>
      <div class="verbchip"><div class="forms3">${esc(v.nsv)}<span>·</span>${esc(v.sv)}<span>·</span>${esc(v.aor)}</div><div class="ru">${esc(v.ru)}</div></div>
      <div class="sentence" id="sent">${esc(a)}${slot}${esc(b)}</div>` +
      (q.opts ? `<div class="opts">${q.opts.map(o => `<button class="opt" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : '');
  }
  document.querySelector('.lesson')?.remove();
  document.body.insertAdjacentHTML('beforeend', lessonFrame(body));
  wireLesson(q);
}
function wireLesson(q) {
  const act = document.getElementById('act');
  document.getElementById('quit').onclick = () => endLesson(true); // ответы уже сохранены
  document.querySelectorAll('[data-say]').forEach(b => b.onclick = () => speak(b.dataset.say));
  const inputs = [...document.querySelectorAll('input.ans')];
  const upd = () => { act.disabled = q.opts ? !L.choice : inputs.some(i => !i.value.trim()); };
  inputs.forEach((inp, k) => {
    inp.oninput = () => { if (inp.id === 'sa') inp.size = Math.max(8, inp.value.length + 1); upd(); };
    inp.onkeydown = e => {
      if (e.key === 'Enter') { e.preventDefault(); if (k < inputs.length - 1 && !inputs[k + 1].value.trim()) inputs[k + 1].focus(); else if (!act.disabled) act.click(); }
    };
  });
  document.querySelectorAll('.opt').forEach(b => b.onclick = () => {
    if (L.state !== 'ask') return;
    document.querySelectorAll('.opt').forEach(x => x.classList.remove('on'));
    b.classList.add('on'); L.choice = b.dataset.o;
    document.getElementById('slot').textContent = L.choice; upd();
  });
  act.onclick = () => L.state === 'ask' ? check(q) : next();
  if (inputs[0]) setTimeout(() => inputs[0].focus(), 50);
}
document.addEventListener('keydown', e => {
  if (!L || !document.querySelector('.lesson')) return;
  if (e.key === 'Enter' && L.state === 'fb') { e.preventDefault(); next(); }
  if (L.state === 'ask' && L.qs[L.i] && L.qs[L.i].opts && /^[1-4]$/.test(e.key)) { document.querySelectorAll('.opt')[+e.key - 1]?.click(); }
});

function check(q) {
  const v = q.v; let ok = true, why = '', ansline = '', tip = '';
  if (q.mode === 'forms') {
    const wrong = [];
    q.hide.forEach(i => {
      const inp = document.querySelector(`input.ans[data-i="${i}"]`);
      const good = v.A[i].includes(coreWords(inp.value));
      const card = inp.closest('.fcard');
      card.classList.remove('hid'); card.classList.add(good ? 'ok' : 'bad'); inp.readOnly = true;
      if (!good) { wrong.push(i); const fx = card.querySelector('.fix'); fx.textContent = [v.nsv, v.sv, v.aor][i]; fx.hidden = false; }
      else if (reflRequired(v) && !hasRefl(inp.value)) tip = `Не забывай частицу <b>${v.rf}</b>: ${esc([v.nsv, v.sv, v.aor][i])}.`;
    });
    ok = wrong.length === 0;
    ansline = `${esc(v.nsv)} — ${esc(v.sv)} — ${esc(v.aor)}`;
    const parts = [];
    if (!ok && (wrong.includes(0) || wrong.includes(1))) parts.push(`<p><span class="lbl">вид</span>${aspectNote(v)}</p>`);
    if (!ok && wrong.includes(2)) { if (v.r) parts.push(`<p><span class="lbl">аорист</span>${v.r}</p>`); if (v.n) parts.push(`<p>${v.n}</p>`); }
    if (ok && v.n) parts.push(`<p>${v.n}</p>`);
    if (tip) parts.push(`<p>${tip}</p>`);
    parts.push(`<p><span class="lbl">перевод</span>${esc(v.ru)}</p>`);
    why = parts.join('');
  } else {
    const given = q.opts ? L.choice : document.getElementById('sa').value;
    ok = norm(given) === norm(q.answer);
    const [a, b] = q.s.x.split(/\[[^\]]+\]/);
        document.getElementById('sent').innerHTML = `${esc(a)}<span class="filled ${ok ? 'ok' : 'bad'}">${esc(q.answer)}</span>${esc(b)}` +
      (canSpeak ? ` ${speakBtn(q.s.x)}` : '');
    document.querySelectorAll('#sent [data-say]').forEach(x => x.onclick = () => speak(x.dataset.say));
    if (q.opts) document.querySelectorAll('.opt').forEach(x => {
      x.disabled = true;
      if (norm(x.dataset.o) === norm(q.answer)) x.classList.add('ok'); else if (x.classList.contains('on')) x.classList.add('bad');
    });
    if (!ok && !q.opts) ansline = `Ты написал: <s>${esc(given)}</s> → правильно: <b>${esc(q.answer)}</b>`;
    else ansline = `${esc(q.answer)}`;
    why = sentenceWhy(v, q.s);
    if (ok) setTimeout(() => speak(q.s.x), 150);
  }
  // scoring
  if (!L.requeued.has(L.i)) grade(q.mode, v, ok);
  if (ok) { L.right++; L.combo++; const g = 10 + (L.combo >= 5 ? 5 : 0); L.xp += g; }
  else {
    L.wrong++; L.combo = 0;
    if (!L.mistakes.find(m => m.v === v)) L.mistakes.push({ v, q });
    if (!L.requeued.has(L.i)) { const copy = makeQ(q.mode, v); copy.isNew = false; L.qs.push(copy); L.requeued.add(L.qs.length - 1); L.total++; }
    document.querySelector('.l-body').classList.add('shake');
  }
  L.done++;
  document.querySelector('.bar i').style.width = Math.round(L.done / L.total * 100) + '%';
  document.querySelector('.combo').textContent = L.combo >= 3 ? '🔥' + L.combo : '';
  const foot = document.getElementById('foot');
  foot.classList.add(ok ? 'ok' : 'bad');
  document.getElementById('fbx').innerHTML = `<div class="fb">${pepper(ok ? 'joy' : 'sad', 'face')}<div>
    <h4>${ok ? pick(PRAISE) : 'Правильный ответ:'}</h4>
    <div class="ansline">${ansline}</div><div class="why">${why}</div></div></div>`;
  const act = document.getElementById('act');
  act.textContent = 'Дальше'; act.disabled = false; act.className = 'btn ' + (ok ? '' : 'red');
  L.state = 'fb'; act.focus();
}
function next() {
  L.i++;
  if (L.i >= L.qs.length) return endLesson(false);
  renderQ();
}
function endLesson(quit) {
  document.querySelector('.lesson')?.remove();
  if (canSpeak) speechSynthesis.cancel();
  const answered = L.done;
  S.xp += L.xp; S.dayXp += L.xp;
  if (!quit || answered >= 5) {
    const t = today();
    if (S.lastDay !== t) { S.streak = (S.lastDay === t - 1) ? S.streak + 1 : 1; S.lastDay = t; }
  }
  save();
  if (quit) { L = null; return home(); }
  const acc = Math.round(L.right / Math.max(1, L.done) * 100);
  shell(`<div class="end">${pepper('joy')}
    <h2>${acc >= 90 ? 'Люто! Урок пройден! 🌶' : acc >= 60 ? 'Добре! Урок пройден!' : 'Урок пройден — завтра будет лучше!'}</h2>
    <div class="tiles">
      <div class="tile"><div class="h">Опыт</div><div class="v">⚡ ${L.xp}</div></div>
      <div class="tile g"><div class="h">Точность</div><div class="v">🎯 ${acc}%</div></div>
      <div class="tile b"><div class="h">Серия</div><div class="v">🔥 ${liveStreak()}</div></div>
    </div>
    ${L.mistakes.length ? `<div class="mist"><div class="opt-label">Повтори эти глаголы</div>${L.mistakes.map(m =>
      `<div class="row"><div><b>${esc(m.v.nsv)}</b> — ${esc(m.v.sv)} — ${esc(m.v.aor)}</div><div class="r">${esc(m.v.ru)}</div></div>`).join('')}</div>` : ''}
    <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap">
      <button class="btn ghost" id="home">На главную</button><button class="btn" id="again">Ещё урок</button></div></div>`);
  const mode = L.mode; L = null;
  document.getElementById('home').onclick = home;
  document.getElementById('again').onclick = () => startLesson(mode);
  confetti();
}
function confetti() {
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

if (canSpeak) speechSynthesis.getVoices();
home();
})();
