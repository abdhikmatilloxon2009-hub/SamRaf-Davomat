'use strict';
/* =====================================================================
   SamRaf Davomat — ilova mantig'i
   1. Yordamchilar  2. Ma'lumotlar, himoya, Firebase  3. Hisob-kitob
   4. Media         5. Interfeys asosi          6. Boshqaruv oynalari
   7. Ishchi        8. Chat                     9. Amallar va formalar
   10. Dock, bildirishnoma, ishga tushirish
   ===================================================================== */

/* ===================== 1. YORDAMCHILAR ===================== */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (n, s) => `<svg class="ic${s ? ' s' : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const uid = p => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const vals = o => o ? Object.values(o).filter(x => x !== null && x !== undefined) : [];
const list = o => Object.entries(o || {}).filter(e => e[1] && typeof e[1] === 'object').map(([id, v]) => ({ ...v, id }));
const pad = n => String(n).padStart(2, '0');
const money = n => Math.round(Number(n) || 0).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0');
const som = n => `<span class="money">${money(n)} so‘m</span>`;
const digits = s => Number(String(s ?? '').replace(/[^\d]/g, '')) || 0;
const clone = v => v === undefined ? undefined : JSON.parse(JSON.stringify(v));
const MONTHS = ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'];
const WD = ['Du', 'Se', 'Cho', 'Pa', 'Ju', 'Sha', 'Ya'];
const WDL = ['yakshanba', 'dushanba', 'seshanba', 'chorshanba', 'payshanba', 'juma', 'shanba'];

let clockOffset = 0;                       // telefon soati noto'g'ri bo'lsa server vaqti bilan tuzatiladi
const now = () => Date.now() + clockOffset;
const TZ = 5 * 36e5, uz = t => new Date(t + TZ);   // O'zbekiston vaqti: telefonda boshqa soat mintaqasi turgan bo'lsa ham hamma bir xil kun va soatni ko'radi
const dkey = (t = now()) => { const d = uz(t); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`; };
const today = () => dkey();
const hm = t => { const d = uz(t); return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()); };
const at = (date, time) => { const [y, m, d] = date.split('-').map(Number), [h, i] = time.split(':').map(Number); return Date.UTC(y, m - 1, d, h, i) - TZ; };
const wday = date => uz(at(date, '12:00')).getUTCDay();
const addDays = (date, n) => dkey(at(date, '12:00') + n * 864e5);
const addMonth = (ym, n) => { const [y, m] = ym.split('-').map(Number), d = new Date(y, m - 1 + n, 1); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
const daysIn = ym => { const [y, m] = ym.split('-').map(Number); return new Date(y, m, 0).getDate(); };
const mName = ym => MONTHS[+ym.slice(5) - 1] + ' ' + ym.slice(0, 4);
const dName = date => date ? `${+date.slice(8)}-${MONTHS[+date.slice(5, 7) - 1].toLowerCase()}` : '';
const dFull = date => `${dName(date)}, ${WDL[wday(date)]}`;
const hText = h => { const m = Math.max(0, Math.round(h * 60)); return m < 60 ? `${m} daq` : `${Math.floor(m / 60)} soat${m % 60 ? ' ' + m % 60 + ' daq' : ''}`; };
const hms = ms => { const s = Math.max(0, Math.floor(ms / 1000)); return `${Math.floor(s / 3600)}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`; };
const mmss = s => `${Math.floor(s / 60)}:${pad(Math.floor(s) % 60)}`;
const meters = (a, b) => { const R = 6371000, r = Math.PI / 180, x = Math.sin((b.lat - a.lat) * r / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin((b.lng - a.lng) * r / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const distText = m => m < 1000 ? Math.round(m) + ' m' : (m / 1000).toFixed(1) + ' km';
const lsGet = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* ===================== 2. MA'LUMOTLAR, HIMOYA VA FIREBASE ===================== */
const PROJECT = 'samraf-davomat-3a653';
const DB_ROOT = `https://${PROJECT}-default-rtdb.firebaseio.com`;
const API_KEY = 'AIzaSyDQnNOpLlDelY4Zya1jmA2BJc0ecoopa9U';   // Firebase "Web API Key". Bu parol emas: bazani database.rules.json dagi qoidalar himoya qiladi
const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:', MAIL = '@samraf.example.com';   // login ichkarida shu manzilga aylanadi, xat yuborilmaydi
const LS_STATE = 'samraf_davomat_state_v2', LS_OUT = 'samraf_davomat_outbox_v2', LS_SESS = 'samraf_davomat_session_v2', LS_LOCAL = 'samraf_davomat_local_v1', LS_SETUP = 'samraf_davomat_setup';

const defaults = () => ({
  meta: { schema: 2 },
  auth: { adminLogin: 'admin', adminPass: '777', prorabLogin: 'prorab', prorabPass: '555' },
  settings: { prorabKassa: true, clampStart: false, workStart: '08:00', workEnd: '18:00' },
  workers: { w1: { name: 'Jasur', login: 'jasur', pass: '111', position: 'Usta', salary: 3900000, createdAt: 0 } }
});

/* Baza kim nimani ko'rishiga qarab bo'lingan (samrafData ichida):
     roles/<uid>  kim ekanligi         pub/        hammaga
     own/<ishchi> o'zi + adminlar      priv/<ishchi> faqat o'zi (maoshi, avanslari, ishlari, boshliq bilan chati)
     boss/        boshliq va adminlar  money/      kassa (adminlarga faqat ruxsat bo'lsa)  adm/ faqat boshliq
   Admin — boshliq pub/leads ga yozgan ishchi. Boshliq hammasini ko'radi. R — bazadagi ko'rinish, S — ilova ishlatadigan ko'rinish. */
let U = null;                              // kirgan foydalanuvchi {key, role: admin (boshliq) | lead (admin huquqi berilgan ishchi) | worker, name}
let R = {}, S = compose();
let sess = lsGet(LS_SESS, null);           // {key, uid, it, rt, exp}
let synced = false;
let outbox = lsGet(LS_OUT, []);            // internet yo'qligida kutib turadigan o'zgarishlar: {k: kim, p: o'zgarish}
let local = lsGet(LS_LOCAL, {});
let syncState = 'busy', view = '';

function setPath(obj, path, val) {
  const keys = String(path).split('/').filter(Boolean);
  if (!keys.length) return;
  let o = obj;
  for (let i = 0; i < keys.length - 1; i++) { if (typeof o[keys[i]] !== 'object' || o[keys[i]] === null) { if (val === null) return; o[keys[i]] = {}; } o = o[keys[i]]; }
  const k = keys[keys.length - 1];
  if (val === null || val === undefined) delete o[k]; else o[k] = clone(val);
}
const applyPatch = p => { for (const k in p) setPath(R, k, p[k]); };
const overlay = () => outbox.forEach(e => { if (U && e.k === U.key) applyPatch(e.p); });

const PAY = ['salary', 'salaryHistory', 'card'], NAME = ['name', 'position', 'deleted', 'startDate', 'createdAt'], OMONEY = ['total', 'payments'];
const omit = (o, ks) => Object.fromEntries(Object.entries(o || {}).filter(e => !ks.includes(e[0])));
const same = (a, b) => canon(a) === canon(b);
const canon = v => v && typeof v === 'object' ? '{' + Object.keys(v).filter(k => v[k] !== null && v[k] !== undefined && canon(v[k]) !== '{}').sort().map(k => k + ':' + canon(v[k])).join() + '}' : JSON.stringify(v ?? null);

/* bazadagi ko'rinish -> ilova ko'rinishi */
function compose() {
  const P = R.pub || {}, B = R.boss || {}, M = R.money || {}, O = R.own || {}, X = R.priv || {}, k = U ? U.key : '', adm = k === 'admin';
  const N = { settings: P.settings || {}, workplace: P.workplace, tools: P.tools || {}, reports: {}, day: {}, leads: P.leads || {}, materials: B.materials || {}, messages: { group: P.group || {} }, workers: {}, orders: {}, cash: {}, attendance: {}, plans: {}, locations: {}, requests: {}, notifications: {}, reads: {} };
  for (const id in P.reports) { const r = P.reports[id]; if (r.kind === 'kun') (N.day[r.d] = N.day[r.d] || {})[r.w] = r.v; else N.reports[id] = r; }
  for (const w in O) {
    const o = O[w];
    for (const d in o.att) (N.attendance[d] = N.attendance[d] || {})[w] = o.att[d];
    for (const d in o.plans) (N.plans[d] = N.plans[d] || {})[w] = o.plans[d];
    if (o.loc) N.locations[w] = o.loc;
    Object.assign(N.requests, o.req);
  }
  if (!U) return N;
  const x = X[k] || {}, own = c => Object.keys(P.leads || {}).forEach(l => { if (l !== k) c.add(l); });
  if (!adm) {
    N.notifications = { ...x.notes }; N.reads[k] = x.reads || {}; N.messages[pair(k, 'admin')] = x.dma || {};
    const C = new Set(U.role === 'lead' ? Object.keys(P.names || {}) : []); own(C); C.forEach(p => { if (p !== k) N.messages[pair(k, p)] = dmp(k, p); });
  }
  if (U.role === 'worker' || !adm && !B.workers) {
    N.workers = { ...P.names }; if (N.workers[k]) N.workers[k] = { ...N.workers[k], ...x.pay };
    N.orders = x.jobs || {}; N.cash = x.ops || {};
    return N;
  }
  const C = B.creds || {}, A = (R.adm || {}).creds || {};
  for (const w in B.workers) { N.workers[w] = { ...B.workers[w], ...((M.pay || {})[w] || (w === k && x.pay)), login: (C[w] || {}).login || '', pass: (C[w] || {}).pass || '' }; if (adm) N.messages[pair(k, w)] = (X[w] || {}).dma || {}; }
  for (const o in B.orders) N.orders[o] = { ...B.orders[o], ...(M.orders || {})[o] };
  N.cash = R.money ? M.cash || {} : x.ops || {}; Object.assign(N.notifications, B.notes);
  if (adm) { N.reads[k] = (R.adm || {}).reads || {}; N.auth = { adminLogin: (A.admin || {}).login || '', adminPass: (A.admin || {}).pass || '' }; }
  return N;
}
/* ishchi bilan admin yozishmasi ishchining own/<w>/dmp joyida turadi; to — kimga yozilgani */
function dmp(a, b) {
  const pick = (w, p) => Object.fromEntries(Object.entries(((R.own || {})[w] || {}).dmp || {}).filter(([, m]) => m && (m.from === w ? m.to : m.from) === p));
  return { ...pick(a, b), ...pick(b, a) };
}

/* ilova ko'rinishidagi o'zgarish -> bazadagi joylari */
const credPath = k => k === 'admin' ? 'adm/creds/admin' : 'boss/creds/' + k;
function chatPath(c, id) {
  if (c === 'group') return 'pub/group'; const [a, b] = c.split('__'), w = [a, b].find(x => x !== 'admin' && x !== 'prorab'), L = (R.pub || {}).leads || {};
  if (!w) return 'boss/dm'; if (a === 'admin' || b === 'admin') return `priv/${w}/dma`; if (a === 'prorab' || b === 'prorab') return `own/${w}/dmp`;
  const was = [a, b].find(x => (((R.own || {})[x] || {}).dmp || {})[id]); return `own/${was || (L[a] && !L[b] ? b : a)}/dmp`;
}
/* kun belgisi: ishchi boshqalarning davomatini ko'rmaydi, faqat shu belgini (1 keldi, 'r' ruxsat olgan; w = 'sent' xabar yuborilgan) */
const mark = (d, w, v, from = w) => ({ [`pub/reports/k_${d}_${w}`]: v ? { kind: 'kun', d, w, v, from, ts: now() } : null });
function toDb(patch) {
  const out = {}, jobs = new Set(), pay = canMoney();
  const set = (p, v) => { if (v !== undefined) out[p] = v; };
  for (const path in patch) {
    const v = patch[path], [c, id, f, ...rest] = path.split('/'), tail = path.split('/').slice(2).map(x => '/' + x).join('');
    if (c === 'settings' && !id) { for (const k in v) set('pub/settings/' + k, v[k]); }
    else if (['settings', 'workplace', 'tools', 'reports'].includes(c)) set('pub/' + path, v);
    else if (c === 'leads') set('pub/' + path, v);
    else if (c === 'materials') set('boss/' + path, v);
    else if (c === 'workers') {
      const E = f ? { [f]: v } : v || {};
      for (const k in E) {
        if (k === 'login' || k === 'pass' || k === 'id') continue;
        if (PAY.includes(k)) { if (pay) { set(`money/pay/${id}/${k}`, E[k]); set(`priv/${id}/pay/${k}`, E[k]); } continue; }
        set(`boss/workers/${id}/${k}`, E[k]); if (NAME.includes(k)) set(`pub/names/${id}/${k}`, E[k]);
      }
    } else if (c === 'orders') {
      jobs.add(id);
      if (!f && v === null) { set('boss/orders/' + id, null); if (pay) set('money/orders/' + id, null); }
      else if (!f) { for (const k in v) if (OMONEY.includes(k)) { if (pay) set(`money/orders/${id}/${k}`, v[k]); } else if (k !== 'id') set(`boss/orders/${id}/${k}`, v[k]); }
      else if (OMONEY.includes(f)) { if (pay) set(`money/orders/${id}${tail}`, v); }
      else set(`boss/orders/${id}${tail}`, v);
    } else if (c === 'cash') {
      const w = v ? v.workerId : ((S.cash || {})[id] || {}).workerId;
      set('money/cash/' + id, v); if (w) set(`priv/${w}/ops/${id}`, v);
    } else if (c === 'requests') { const w = (v && v.workerId) || ((S.requests || {})[id] || {}).workerId; if (w) set(`own/${w}/req/${id}${tail}`, v); }
    else if (c === 'attendance') { set(`own/${f}/att/${id}${rest.map(x => '/' + x).join('')}`, v); if (isBoss() && id === today() && v !== null && !((S.day || {})[id] || {})[f]) Object.assign(out, mark(id, f, 1)); }
    else if (c === 'plans') { set(`own/${f}/plans/${id}`, v); if (id >= today()) Object.assign(out, mark(id, f, v && v.v === 'no' ? 'r' : null)); }
    else if (c === 'locations') set(`own/${id}/loc`, v);
    else if (c === 'notifications') { const to = (v || (S.notifications || {})[id] || {}).to; if (to) set(to === 'boss' ? 'boss/notes/' + id : `priv/${to}/notes/${id}`, v); }
    else if (c === 'reads') set((id === 'admin' ? 'adm/reads' : id === 'prorab' ? 'boss/reads' : `priv/${id}/reads`) + tail, v);
    else if (c === 'messages') set(chatPath(id, f) + tail, v);
  }
  /* biriktirilgan har bir ishchida zakazning pulsiz nusxasi turadi: boshqa zakazlar va narxlar unga ko'rinmaydi */
  jobs.forEach(id => {
    const old = omit((S.orders || {})[id], [...OMONEY, 'id']), t = { x: clone(old) }, base = 'boss/orders/' + id;
    for (const p in out) if (p === base || p.startsWith(base + '/')) setPath(t, 'x' + p.slice(base.length), out[p]);
    const neu = t.x || {};
    for (const w of new Set([...Object.keys(old.workers || {}), ...Object.keys(neu.workers || {})])) {
      const job = `priv/${w}/jobs/${id}`;
      if (!(neu.workers || {})[w]) out[job] = null;
      else if (!(old.workers || {})[w]) out[job] = clone(neu);
      else for (const k of new Set([...Object.keys(old), ...Object.keys(neu)])) if (!same(old[k], neu[k])) out[`${job}/${k}`] = neu[k] ?? null;
    }
  });
  return out;
}

let saveT = 0;
function saveLocal() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    if (!U || lsSet(LS_STATE, { k: U.key, r: R })) return;
    const r = clone(R), last = o => Object.fromEntries(list(o).sort((a, b) => b.ts - a.ts).slice(0, 40).map(m => [m.id, m]));   // joy yetmasa: chatning faqat oxirgi xabarlari saqlanadi
    chatNodes(r).forEach(([p, o]) => setPath(r, p, last(o)));
    lsSet(LS_STATE, { k: U.key, r });
  }, 250);
}
const chatNodes = r => [['pub/group', (r.pub || {}).group], ['boss/dm', (r.boss || {}).dm], ...Object.keys(r.priv || {}).map(w => [`priv/${w}/dma`, r.priv[w].dma]), ...Object.keys(r.own || {}).map(w => [`own/${w}/dmp`, r.own[w].dmp])].filter(x => x[1]);

/* Har bir o'zgarish faqat o'zi tegishli joyga yoziladi — ikki telefon bir-birining ma'lumotini o'chirib yubormaydi */
const commit = patch => commitDb(toDb(patch));
function commitDb(p) {
  if (!U || !Object.keys(p).length) return Promise.resolve();
  applyPatch(p); S = compose();
  outbox.push({ k: U.key, p });
  lsSet(LS_OUT, outbox);
  saveLocal(); render(); return flush();
}

async function http(url, opt = {}, ms = 12000) {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { return await fetch(url, { cache: 'no-store', ...opt, signal: c.signal }); } finally { clearTimeout(t); }
}

/* ---------- login: Firebase Authentication ---------- */
const mail = c => ({ email: c.login + MAIL, password: c.pass, returnSecureToken: true });
async function acc(method, body) {
  let r, d; try { r = await http(AUTH + method + '?key=' + API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }, 15000); d = await r.json(); } catch { throw Object.assign(new Error('off'), { code: 'OFF' }); }
  if (!r.ok) throw Object.assign(new Error('auth'), { code: String((d.error || {}).message || 'XATO').split(' ')[0] });
  return d;
}
const AUTH_ERR = { OFF: 'Internet yo‘q. Ulanib, qayta bosing.', TOO_MANY_ATTEMPTS_TRY_LATER: 'Juda ko‘p urinildi. 5 daqiqadan keyin qayta kiring.', EMAIL_EXISTS: 'Bu login band, boshqasini yozing', WEAK_PASSWORD: 'Parol kamida 8 ta belgi bo‘lsin', CONFIGURATION_NOT_FOUND: 'Firebase’da Authentication yoqilmagan', OPERATION_NOT_ALLOWED: 'Firebase’da Email/Password yoqilmagan', PASSWORD_LOGIN_DISABLED: 'Firebase’da Email/Password yoqilmagan', DB: 'Bazaga yozilmadi. Qayta bosing.' };
const authErr = e => AUTH_ERR[e.code] || (/API|key/i.test(e.code || '') ? 'Web API kalit noto‘g‘ri' : /PASSWORD|CREDENTIALS|EMAIL/.test(e.code || '') ? 'Login yoki parol noto‘g‘ri' : 'Bajarilmadi, qayta bosing');
const mkSess = (key, a) => ({ key, uid: a.localId, it: a.idToken, rt: a.refreshToken, exp: Date.now() + a.expiresIn * 1000 });
const saveSess = s => { sess = s; lsSet(LS_SESS, s); };
const gen = () => String(crypto.getRandomValues(new Uint32Array(1))[0] % 90000000 + 10000000);
const okLogin = l => /^[a-z0-9][a-z0-9._-]{1,29}$/.test(l);

let tokP = null;
function token(force) {                    // kirish kaliti har soatda o'zi yangilanadi
  const s = sess; if (!s) return Promise.reject(Object.assign(new Error('auth'), { status: 401 }));
  if (!force && s.exp - Date.now() > 3e5 && s.exp - Date.now() < 4e6) return Promise.resolve(s.it);
  return tokP = tokP || (async () => {
    try {
      const r = await http('https://securetoken.googleapis.com/v1/token?key=' + API_KEY, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'grant_type=refresh_token&refresh_token=' + encodeURIComponent(s.rt) }), d = await r.json();
      if (!r.ok) { if (sess === s && /TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test((d.error || {}).message || '')) kicked('Parolingiz o‘zgargan. Yangi parol bilan kiring.'); throw Object.assign(new Error('auth'), { status: r.status === 400 ? 401 : 0 }); }
      if (sess === s) saveSess({ ...s, it: d.id_token, rt: d.refresh_token, exp: Date.now() + d.expires_in * 1000 });
      return d.id_token;
    } finally { tokP = null; }
  })();
}
async function db(path, opt = {}, ms) {
  const go1 = async f => http(`${DB_ROOT}/${path}.json?auth=${await token(f)}${opt.method ? '&print=silent' : ''}`, opt, ms);
  const r = await go1(); if (r.status !== 401 && r.status !== 400) return r;
  return sess && (sess.exp - Date.now() < 354e4 || /auth token/i.test(await r.clone().text())) ? go1(true) : r;   // rad javobi eskirgan kalitdan ham bo'lishi mumkin: yangilab, yana bir marta so'raladi
}
const bad = r => Object.assign(new Error('http'), { status: r.status });
async function stillMine() {               // ishchi o'chirilgan bo'lsa bazada uning roli qolmaydi
  if (!U || !sess) return false; const u = U, r = await db('samrafData/roles/' + sess.uid); if (!r.ok) throw bad(r);
  if (U !== u) return false; if (await r.json() === u.key) return true;
  kicked('Login yoki parolingiz o‘zgargan. Boshliqdan yangisini so‘rang.'); return false;
}
function kicked(text) { if (!U) return; logout(); const e = $('#loginError'); e.textContent = text; e.hidden = false; }

/* Akkaunt ochish yoki o'zgartirish. Avval yangisi tayyor bo'ladi, eskisi keyin o'chiriladi */
async function setAccount(old, neu, self) {
  if (old && old.uid && old.login === neu.login) {
    let a; try { a = await acc('signInWithPassword', mail(old)); } catch (e) { if (e.code === 'OFF' || self) throw e; }
    if (a && old.pass === neu.pass) return a;
    if (self) return { ...await acc('update', { idToken: a.idToken, password: neu.pass, returnSecureToken: true }), localId: a.localId };
    if (a) await acc('delete', { idToken: a.idToken });   // akkaunt yangidan ochiladi: eski parol bilan kirib turgan telefon darhol uziladi
  }
  try { return await acc('signUp', mail(neu)); } catch (e) { if (e.code !== 'EMAIL_EXISTS') throw e; try { return await acc('signInWithPassword', mail(neu)); } catch (x) { throw x.code === 'OFF' ? x : e; } }
}
async function dropAccount(c) { try { const a = await acc('signInWithPassword', mail(c)); await acc('delete', { idToken: a.idToken }); } catch { /* akkaunt qolsa ham roli yo'q: hech narsa ko'ra olmaydi */ } }
async function saveCreds(key, neu, extra = {}) {
  const old = ((key === 'admin' ? (R.adm || {}).creds : (R.boss || {}).creds) || {})[key], a = await setAccount(old, neu, key === U.key), moved = old && old.uid && old.uid !== a.localId;
  if (key === U.key) { if (moved) closeStream(); else saveSess(mkSess(key, a)); }
  await commitDb({ ...extra, [credPath(key)]: { login: neu.login, pass: neu.pass, uid: a.localId }, ['roles/' + a.localId]: key, ...(moved ? { ['roles/' + old.uid]: null } : {}) });
  if (outbox.length) { if (!streams.size) openStream(); return; }   // internet uzildi: o'zi keyin yetib boradi
  if (moved) { if (U && key === U.key) { saveSess(mkSess(key, a)); openStream(); } if (old.login !== neu.login) dropAccount(old); }
}

/* ---------- yozish va o'qish ---------- */
const SYNC_ERR = { off: 'Internet yo‘q', denied: 'Bazaga ruxsat berilmadi', nodb: 'Firebase bazasi topilmadi' };
const errState = e => e.status === 401 || e.status === 403 ? 'denied' : e.status === 404 || e.status === 423 ? 'nodb' : 'off';
function setSync(s) {
  if ((s === 'denied' || s === 'nodb') && syncState !== s) toast(SYNC_ERR[s], 'err');
  const ch = syncState !== s; syncState = s; if (ch && (view === 'sozlama' || talking())) render(); markWait();
  const d = $('#syncDot'), T = { on: 'Ulangan', busy: 'Yangilanmoqda', ...SYNC_ERR };
  d.className = 'sync ' + (s === 'denied' || s === 'nodb' ? 'off' : s); d.title = T[s]; d.setAttribute('aria-label', T[s]);
}
let flushP = null, retryT = 0;
const flush = () => flushP = flushP || doFlush().finally(() => { flushP = null; });
async function doFlush() {
  if (!U || !outbox.length) return;
  clearTimeout(retryT); setSync('busy'); let redo = false;
  try {
    while (U && outbox.length) {
      const e = outbox[0], done = () => { if (outbox[0] === e) { outbox.shift(); lsSet(LS_OUT, outbox); } };
      if (e.k !== U.key) { done(); continue; }
      const r = await db('samrafData', { method: 'PATCH', body: JSON.stringify(e.p) }, 20000);
      if (r.ok) { done(); continue; }
      if (r.status !== 400 && r.status !== 401) throw bad(r);
      if (r.status === 401 && !await stillMine()) return;
      done(); redo = true; toast('Bitta o‘zgarish saqlanmadi: ruxsat yo‘q', 'err');
    }
    setSync('on'); if (redo) reload();
  } catch (e) {
    if (!U) return; setSync(errState(e));
    retryT = setTimeout(flush, 6000);
  }
}

const roots = () => !U ? [] : U.role === 'admin' ? [''] : U.role === 'lead' ? ['pub', 'own', 'boss', 'priv/' + U.key, ...(cfg('prorabKassa') ? ['money'] : [])] : ['pub', 'own/' + U.key, 'priv/' + U.key];
const TOP = ['roles', 'pub', 'own', 'priv', 'money', 'boss', 'adm'];
const setRoot = (p, d) => { if (p) setPath(R, p, d); else R = Object.fromEntries(TOP.filter(k => d && d[k]).map(k => [k, d[k]])); };
async function pullStateFromFirebase(silent = true) {
  const u = U; if (!u) return false;
  if (outbox.length) await flush();
  setSync('busy');
  try {
    const A = await Promise.all(roots().map(async p => { const r = await db('samrafData' + (p && '/' + p), {}, 30000); if (r.status === 401 && u.role === 'lead' && p !== 'pub') { if (p === 'boss') u.shut = true; return [p, null]; } if (!r.ok) throw bad(r); return [p, await r.json()]; }));
    if (U !== u) return false;
    A.forEach(([p, d]) => setRoot(p, d)); synced = true;
    setSync(outbox.length ? 'busy' : 'on'); afterRemote();
    if (!silent) toast('Ma’lumotlar yangilandi');
    return true;
  } catch (e) {
    if (U === u) { if (e.status === 401) { try { if (!await stillMine()) return false; } catch { /* internet yo'q */ } } setSync(errState(e)); }
    return false;
  }
}
function afterRemote() {
  if (U && syncRole()) return;
  overlay(); S = compose(); saveLocal();
  if (U) {
    if (isCrew() && synced && !activeWorker(U.key)) return kicked('Bu login o‘chirilgan');
    U.name = nameOf(U.key);
    if (U.role === 'lead' && synced) { if (!cfg('prorabKassa') && R.money) { delete R.money; S = compose(); } if (streams.size && roots().join() !== [...streams.keys()].join()) reload(); }
    incoming();
  }
  render();
}
/* Boshliq admin huquqini berdi yoki oldi: ilova shu zahoti o'zgaradi, qayta kirish shart emas */
function syncRole() {
  const L = (R.pub || {}).leads, k = U.key; if (k === 'admin' || !(R.pub || {}).names) return false;
  const role = L && L[k] === true && !U.shut ? 'lead' : 'worker'; if (role === U.role) return false;
  U.role = role;
  if (role === 'worker') { const own = (R.own || {})[k], priv = (R.priv || {})[k]; R = { pub: R.pub, own: own ? { [k]: own } : {}, priv: priv ? { [k]: priv } : {} }; while (openSheets().length) { if (P) P.busy = false; closeSheet(); } }
  overlay(); S = compose(); saveLocal(); if (!streams.size && !view) return true;      // endi kiryapti: qolganini start() ochadi
  dockSig = ''; if (view && !allowed(view)) go(tabs()[0].id); else render(); reload(); return true;
}

/* Jonli ulanish (Server-Sent Events): har kim faqat o'ziga ochiq qismlarni tinglaydi */
const streams = new Map(); let sGen = 0, wait = 1500, againT = 0;
async function openStream() {
  closeStream(); if (!U || !window.EventSource) return;
  const g = sGen; let t; try { t = await token(); } catch { return; }
  if (g !== sGen || !U) return;
  roots().forEach(p => {
    const e = new EventSource(`${DB_ROOT}/samrafData${p && '/' + p}.json?auth=${t}`), st = { e, last: Date.now(), ok: false }; streams.set(p, st);
    const on = kind => ev => {
      if (streams.get(p) !== st) return; st.last = Date.now(); let m; try { m = JSON.parse(ev.data); } catch { return; } if (!m) return;
      const at0 = m.path === '/' ? '' : m.path;
      if (kind === 'put' && !at0) { setRoot(p, m.data); st.ok = true; wait = 1500; if ([...streams.values()].every(x => x.ok)) synced = true; }
      else if (kind === 'put') setPath(R, p + at0, m.data); else for (const k in m.data) setPath(R, `${p}${at0}/${k}`, m.data[k]);
      if (!outbox.length) setSync('on');
      afterRemote();
    };
    e.addEventListener('put', on('put')); e.addEventListener('patch', on('patch'));
    e.addEventListener('keep-alive', () => { st.last = Date.now(); });
    e.addEventListener('cancel', () => { if (streams.get(p) === st) again(true); });
    e.addEventListener('auth_revoked', () => { if (streams.get(p) === st) { if (sess) sess.exp = 0; openStream(); } });
    e.onerror = () => { if (streams.get(p) !== st) return; if (!navigator.onLine) setSync('off'); else if (e.readyState === 2) again(); };
  });
}
function closeStream() { sGen++; streams.forEach(s => s.e.close()); streams.clear(); }
function again(now0) {                     // ulanish uzildi: rolni tekshirib, qayta ulanadi
  closeStream(); clearTimeout(againT); const ms = now0 ? 0 : wait; wait = Math.min(20000, wait * 2);
  againT = setTimeout(async () => { try { if (await stillMine()) openStream(); } catch { if (U) setSync('off'); } }, ms);
}
const dead = () => !streams.size || [...streams.values()].some(s => s.e.readyState === 2 || Date.now() - s.last > 75000);
let relP = null;
const reload = () => relP = relP || (async () => { closeStream(); const ok = await pullStateFromFirebase(true); if (U) await openStream(); return ok; })().finally(() => { relP = null; });
function reconnect() {
  if (!U || document.hidden) return;
  if (dead()) reload(); else if (outbox.length) flush();
}
let clockTs = 0, clockJob = null;           // telefon soati noto'g'ri bo'lsa server vaqti ishlatiladi; ekran yonganda va soat sakraganda qayta tekshiriladi
const clockSync = () => clockJob = clockJob || syncClock().finally(() => { clockJob = null; clockTs = Date.now(); });
async function syncClock() {
  try {
    const a = Date.now(), r = await db('samrafMedia/_clock', { method: 'PUT', body: '{".sv":"timestamp"}' }, 8000); if (!r.ok) return;
    const b = Date.now(), t = await (await db('samrafMedia/_clock')).json();
    if (typeof t === 'number') { const o = t - (a + b) / 2; clockOffset = Math.abs(o) > 5000 ? o : 0; }
  } catch { /* server vaqti olinmasa telefon soati ishlatiladi */ }
}

/* ---------- himoyani birinchi marta yoqish (faqat boshliq) ---------- */
const openGet = async p => { const r = await http(`${DB_ROOT}/${p}.json`, {}, 60000); if (r.status === 401 || r.status === 403) return undefined; if (!r.ok) throw bad(r); return r.json(); };   // kirmasdan o'qib ko'rish
const needSetup = async () => await openGet('samrafData/roles') === null;
const oldForm = raw => { const O = !raw ? defaults() : raw.meta && raw.meta.schema === 2 ? raw : fromLegacy(raw); O.auth = { ...defaults().auth, ...O.auth }; return O; };
async function runSetup(adminPass, prog) {
  const raw = await openGet('samrafData'), O = oldForm(raw), was = lsGet(LS_SETUP, {}), C = {}, taken = new Set();
  if (raw) { const b = await http(`${DB_ROOT}/samrafBackup/b${Date.now()}.json?print=silent`, { method: 'PUT', body: JSON.stringify(raw) }, 60000); if (!b.ok) throw Object.assign(new Error('db'), { code: 'DB' }); }
  const login = (l, d) => { let b = String(l || '').trim().toLowerCase(), n = 2; if (!okLogin(b)) b = ruxLat(b); if (b.length < 2) b = ruxLat(String(d).split(' ')[0]); if (b.length < 2) b = 'ishchi'; let x = b; while (taken.has(x)) x = b + n++; taken.add(x); return x; };
  C.admin = { login: login(O.auth.adminLogin, 'admin'), pass: adminPass };
  list(O.workers).filter(w => !w.deleted).forEach(w => { C[w.id] = { login: login(w.login, w.name || ''), pass: (was[w.id] || {}).pass || gen() }; });
  const ks = Object.keys(C); let a0;
  for (const k of ks) { const a = await setAccount(was[k], C[k]); C[k].uid = a.localId; was[k] = C[k]; lsSet(LS_SETUP, was); if (k === 'admin') a0 = a; prog(ks.indexOf(k) + 1, ks.length); }
  U = { key: 'admin', role: 'admin', name: 'Boshliq' }; R = {}; S = compose();
  const p = { settings: { ...defaults().settings, ...O.settings } };
  if (O.workplace) p.workplace = O.workplace;
  ['workers', 'orders', 'cash', 'requests', 'tools', 'materials', 'reports', 'locations', 'notifications'].forEach(c => { for (const id in O[c]) p[`${c}/${id}`] = O[c][id]; });
  ['attendance', 'plans', 'messages', 'reads'].forEach(c => { for (const a in O[c]) for (const b in O[c][a]) p[`${c}/${a}/${b}`] = O[c][a][b]; });
  const d = toDb(p); for (const k in C) { d[credPath(k)] = C[k]; d['roles/' + C[k].uid] = k; }
  const r = await http(`${DB_ROOT}/samrafData.json?print=silent`, { method: 'PATCH', body: JSON.stringify(d) }, 60000);
  if (!r.ok) { U = null; throw Object.assign(new Error('db'), { code: 'DB' }); }
  saveSess(mkSess('admin', a0)); localStorage.removeItem(LS_SETUP); applyPatch(d); S = compose(); synced = true;
}
let shield = '';                           // '' tekshirilmagan, 'open' baza ochiq, 'old' qoidalar eskirgan, 'ok' joyida
async function checkShield() {
  if (!U || U.role !== 'admin') return;
  try {
    const A = await Promise.all(['samrafData/meta', 'samrafData/roles', 'samrafMedia/x', 'samrafBackup/x', 'samrafRules/v2'].map(openGet)), v2 = A.pop(); shield = !A.every(x => x === undefined) ? 'open' : v2 === undefined ? 'old' : 'ok';
    if (shield !== 'open') {                 // himoya ishladi: ochiq turgan eski nusxa va eski parollar o'chiriladi
      const r = await db('samrafData/auth'); if (r.ok && await r.json()) {
        const all = await (await db('samrafData', {}, 60000)).json(), old = omit(all, TOP), b = await db('samrafBackup/b' + Date.now(), { method: 'PUT', body: JSON.stringify(old) }, 60000);
        if (b.ok) await db('samrafData', { method: 'PATCH', body: JSON.stringify(Object.fromEntries(Object.keys(old).map(k => [k, null]))) }, 30000);
      }
    }
  } catch { return false; }
  if (shield === 'ok') housekeeping(); shieldBanner(); render(); return true;
}

/* ---------- eski ilovalar formatini o'girish ---------- */
function fromLegacy(raw) {
  const L = Array.isArray(raw) ? { workers: raw } : (raw.state || raw.data || raw);
  const N = { ...defaults(), workers: {} };
  const arr = x => Array.isArray(x) ? x.filter(Boolean) : x && typeof x === 'object' ? Object.entries(x).filter(e => e[1] && typeof e[1] === 'object').map(([k, v]) => ({ id: k, ...v })) : [];
  const key = (v, p) => String(v ?? uid(p)).replace(/[.#$/[\]]/g, '_');
  const kid = (v, p) => /^\d+$/.test(key(v, p)) ? p + '_' + v : key(v, p);
  const num = (...a) => { for (const v of a) if (v !== undefined && v !== null && v !== '') return digits(v); return 0; };
  const gps = (g, r) => g && Number(g.lat) && Number(g.lng ?? g.lon) ? { lat: +g.lat, lng: +(g.lng ?? g.lon), radius: +(g.radius || r || 150) } : null;
  const dt = v => /^\d{4}-\d\d-\d\d/.test(v || '') ? v.slice(0, 10) : today();
  const a = L.authSettings || L.auth || L.credentials || L.settings || L;
  for (const k of ['adminLogin', 'adminPass', 'prorabLogin', 'prorabPass']) if (a[k]) N.auth[k] = String(a[k]);
  const g = gps(L.workshopGPS || L.workplace || L.mainLocation || L.mainGps || L.workshop || L.location);
  if (g) N.workplace = { ...g, name: (L.workplace || {}).name || 'Asosiy ish joyi' };
  arr(L.workers || L.employees).forEach(w => {
    N.workers[kid(w.id, 'w')] = { name: w.name || w.fullName || 'Ishchi', login: String(w.login || w.username || '').trim().toLowerCase(), pass: String(w.pass ?? w.password ?? w.parol ?? ''), phone: w.phone || '', position: w.position || w.job || '', salary: num(w.monthlySalary, w.salary, w.oylik), createdAt: 0 };
  });
  const cash = {}, addCash = (id, c) => { cash[id] = c; };
  const T = { kirim: 'kirim', income: 'kirim', in: 'kirim', chiqim: 'chiqim', expense: 'chiqim', out: 'chiqim', avans: 'avans', advance: 'avans', jarima: 'jarima', fine: 'jarima', bonus: 'bonus', oylik: 'oylik' };
  const att = L.attendance || L.davomat || {}, A2 = {};
  const putAtt = (date, w, r) => {
    if (!r || typeof r !== 'object') return;
    const inn = r.checkInTime || r.checkIn || r.in || r.start, out = r.checkOutTime || r.checkOut || r.out || r.end, rec = {};
    const ts = v => typeof v === 'number' ? v : /^\d{1,2}:\d\d/.test(v || '') ? at(date, v) : Date.parse(v) || null;
    const i = ts(inn); let o = ts(out);
    if (i) { if (o && o < i) o += 864e5; rec.shifts = { s1: { in: i, ...(o ? { out: o } : {}), ...(r.checkInGPS ? { gpsIn: r.checkInGPS } : {}) } }; }
    const mult = r.multiplier ?? r.stavka ?? r.rate;
    if (typeof mult === 'number' && (!i || o)) rec.override = mult;
    if (Object.keys(rec).length) (A2[date] = A2[date] || {})[kid(w, 'w')] = rec;
  };
  if (Array.isArray(att)) att.filter(Boolean).forEach(r => putAtt(dt(r.date), r.workerId || r.worker, r));
  else for (const d in att) {
    if (/^\d{4}-\d\d-\d\d$/.test(d)) for (const w in att[d]) putAtt(d, w, att[d][w]);
    else if (att[d] && att[d].date) putAtt(dt(att[d].date), att[d].workerId || att[d].worker, att[d]);
    else if (att[d] && typeof att[d] === 'object') for (const k in att[d]) if (/^\d{4}-\d\d-\d\d$/.test(k)) putAtt(k, d, att[d][k]);
  }
  N.attendance = A2; N.orders = {};
  arr(L.orders || L.zakazlar || L.projects).forEach(o => {
    const id = kid(o.id, 'o'), date = dt(o.date || o.createdAt), pays = {}, title = o.title || o.name || 'Zakaz';
    const old = arr(o.payments || o.advances);
    (old.length ? old : num(o.advance, o.avans) ? [{ amount: num(o.advance, o.avans), date, note: '1-avans' }] : []).forEach((p, i) => {
      const pid = `p_${id}_${i}`; pays[pid] = { amount: num(p.amount, p.sum), date: dt(p.date || date), note: p.note || '', ts: at(dt(p.date || date), '12:00') + i };
      addCash('c_' + pid, { type: 'kirim', amount: pays[pid].amount, date: pays[pid].date, note: `${title}: ${i + 1}-avans`, orderId: id, payId: pid, ts: pays[pid].ts });
    });
    const st = String(o.status || ''), wr = o.assignedWorkers || o.workers || {}, ws = Object.entries(wr).map(([k, v]) => v === true ? k : v).filter(Boolean);
    N.orders[id] = { title, client: o.clientName || o.client || o.customer || '', phone: o.clientPhone || o.phone || '', address: o.clientAddress || o.address || '', total: num(o.total, o.price, o.sum), deadline: /^\d{4}-/.test(o.deadline || '') ? o.deadline.slice(0, 10) : '', note: o.desc || o.note || o.description || '', gps: gps(o.gps || (o.lat ? o : null)), workers: Object.fromEntries(ws.map(w => [kid(typeof w === 'object' ? w.id : w, 'w'), true])), status: /done|tugat|complete|topshir/i.test(st) ? 'done' : /new|yangi/i.test(st) ? 'new' : 'progress', payments: pays, createdAt: at(date, '09:00') };
  });
  [...arr(L.advances).map(x => ({ ...x, type: x.type || 'avans' })), ...arr(L.generalExpenses).map(x => ({ ...x, type: x.type || 'chiqim' })), ...arr(L.cash || L.kassa || L.transactions)].forEach(c => {
    const type = T[String(c.type).toLowerCase()] || 'chiqim', date = dt(c.date);
    if (c.orderId && type === 'kirim') return;
    addCash(kid(c.id, 'c'), { type, amount: num(c.amount, c.sum), date, month: date.slice(0, 7), note: c.note || c.title || c.desc || c.text || '', ts: at(date, '12:00'), ...(c.workerId ? { workerId: kid(c.workerId, 'w') } : {}) });
  });
  N.cash = cash; N.materials = {}; N.tools = {};
  arr(L.inventory || L.materials || L.ombor).forEach(m => { N.materials[kid(m.id, 'm')] = { name: m.name || m.title || '', qty: Number(m.qty ?? m.quantity ?? m.count) || 0, unit: m.unit || 'dona', min: Number(m.min) || 0 }; });
  arr(L.tools || L.instruments).forEach(t => { const h = t.holderId && t.holderId !== 'sexga' ? { [kid(t.holderId, 'w')]: { qty: 1, ts: now() } } : null; N.tools[kid(t.id, 't')] = { name: t.name || '', code: t.code || '', qty: Number(t.qty) || 1, ...(h ? { holders: h } : {}) }; });
  return clone(N);
}

/* ===================== 3. HISOB-KITOB ===================== */
const cfg = k => (S.settings || {})[k] ?? defaults().settings[k];
const isBoss = () => U && U.role !== 'worker';       // boshqaruv oynalarini ko'radi: boshliq yoki admin huquqi bor ishchi
const isCrew = () => U && U.key !== 'admin';         // o'zi ham ishga keladi
const canMoney = () => U && (U.role === 'admin' || (U.role === 'lead' && cfg('prorabKassa')));
const isLead = id => !!(S.leads || {})[id] && !!activeWorker(id);
const isMe = id => isCrew() && id === U.key;          // admin o'z davomati, maoshi va zayavkasini o'zi o'zgartirmaydi
const worker = id => (S.workers || {})[id];
const activeWorker = id => { const w = worker(id); return w && !w.deleted ? w : null; };
const workersOn = () => list(S.workers).filter(w => !w.deleted).sort((a, b) => String(a.name).localeCompare(b.name));
const nameOf = k => k === 'admin' ? 'Boshliq' : k === 'prorab' ? 'Prorab' : (worker(k) || {}).name || 'O‘chirilgan ishchi';
const ava = (id, n = nameOf(id)) => `<span class="ava" aria-hidden="true">${esc(n.split(/\s+/).map(x => x[0] || '').join('').slice(0, 2).toUpperCase())}</span>`;

/* odam atrofidagi kichik halqa: to'liq aylana — 13 soat */
const dial = (id, h, live) => `<span class="dial${live ? ' live' : ''}" style="--a:${Math.round(Math.min(360, live ? Math.max(7, h / RMAX * 360) : h / RMAX * 360))}deg">${ava(id)}</span>`;

const stavkaFor = h => h < 2 ? 0 : h < 5.5 ? 0.5 : h < 10.5 ? 1 : h < 12.5 ? 1.25 : 1.5;
const STUCK = 18 * 36e5;                   // 18 soatdan ortiq ochiq qolgan (yoki ertasiga yana kelgan) smena — "ketish belgilanmagan"

function dayInfo(date, wid) {
  const rec = ((S.attendance || {})[date] || {})[wid];
  const r = { rec, shifts: [], hours: 0, real: 0, auto: 0, stavka: 0, open: null, missing: false };
  if (!rec) return r;
  r.shifts = list(rec.shifts).filter(s => s.in).sort((a, b) => a.in - b.in);
  const start = at(date, cfg('workStart'));
  let ms = 0, all = 0;                       // ms: hisoblanadigan vaqt, all: kelganidan beri o'tgan vaqt
  r.shifts.forEach(s => {
    let end = s.out;
    if (!end) {
      if (now() - s.in < STUCK && !list(((((S.attendance || {})[addDays(date, 1)] || {})[wid]) || {}).shifts).some(x => x.in > s.in)) { r.open = s; end = now(); }
      else { r.missing = true; end = Math.max(s.in, at(date, cfg('workEnd'))); }
    }
    const from = cfg('clampStart') && s.in < start ? Math.min(start, end) : s.in;
    ms += Math.max(0, end - from); all += Math.max(0, end - s.in);
  });
  r.hours = ms / 36e5; r.real = all;
  r.auto = stavkaFor(r.hours);
  r.manual = typeof rec.override === 'number';
  r.stavka = r.manual ? rec.override : r.auto;
  return r;
}
function openShift(wid) {
  for (const d of [today(), addDays(today(), -1)]) { const i = dayInfo(d, wid); if (i.open) return { date: d, shift: i.open, info: i }; }
  return null;
}
const isOff = d => wday(d) === 0 || !!(cfg('off') || {})[d];          // yakshanba yoki boshliq belgilagan dam olish kuni (bayram)
const excused = (d, w) => (((S.plans || {})[d] || {})[w] || {}).v === 'no';
/* ishchi qaysi kundan hisobda: ish boshlagan sanasi, ilovaga qo'shilgan kuni va ilova ishga tushgan kun — eng kechkisi */
let sinceOf = null, sinceM;
function since(w) {
  if (sinceOf !== S) { sinceOf = S; sinceM = new Map(); } if (sinceM.has(w.id)) return sinceM.get(w.id);
  const first = Object.keys(S.attendance || {}).sort().find(d => S.attendance[d][w.id]) || ''; let c = w.createdAt ? dkey(w.createdAt) : '';
  if (c && w.createdAt > at(c, cfg('workStart'))) c = addDays(c, 1);   // ish boshlangandan keyin qo'shilgan: ertadan hisobda
  const r = [w.startDate || '', c && first && first < c ? first : c || (w.startDate ? '' : first), cfg('live') || ''].sort().pop() || today(); sinceM.set(w.id, r); return r;
}
/* kun tugadi-yu, ishchi kelmadi: shu kun kalendarda o'zi qizil bo'lib qoladi */
function missed(d, wid) { const w = worker(wid); if (!w || w.deleted || d >= today() || isOff(d) || excused(d, wid) || d < since({ ...w, id: wid })) return false; const i = dayInfo(d, wid); return !i.shifts.length && !(i.stavka > 0); }
/* birinchi kelishi ish boshlanishidan necha daqiqa kech. Dam olish kuni, ruxsat olingan kun va kechqurungi ish hisobga olinmaydi */
function lateAt(date, t, wid) { return isOff(date) || excused(date, wid) || t >= at(date, cfg('workEnd')) ? 0 : Math.max(0, Math.floor((t - at(date, cfg('workStart'))) / 6e4)); }
const lateMin = (date, wid) => { const s = dayInfo(date, wid).shifts[0]; return s ? lateAt(date, s.in, wid) : 0; };
const lateText = m => `${hText(m / 60)} kechikdi`;
/* ish boshlangan, lekin hali kelmaganlar */
const absent = (d = today()) => isOff(d) || now() < at(d, cfg('workStart')) + 6e4 ? [] : workersOn().filter(w => { const i = dayInfo(d, w.id); return !i.shifts.length && !i.manual && !excused(d, w.id) && !openShift(w.id) && d >= since(w); });
const workdays = ym => { let n = 0; for (let d = 1; d <= daysIn(ym); d++) if (!isOff(`${ym}-${pad(d)}`)) n++; return n || 1; };
function salaryAt(w, date) {
  const h = w.salaryHistory || {}, ks = Object.keys(h).sort();
  let v = null; ks.forEach(k => { if (k <= date) v = h[k]; });
  return v ?? (ks.length ? h[ks[0]] : w.salary) ?? 0;
}
const rateAt = (w, date) => salaryAt(w, date) / workdays(date.slice(0, 7));
const cMonth = c => c.month || String(c.date || '').slice(0, 7);

function monthStats(wid, ym) {
  const w = worker(wid) || {}, r = { days: [], stavka: 0, hours: 0, came: 0, miss: 0, exc: 0, earned: 0, avans: 0, jarima: 0, bonus: 0, oylik: 0, ops: [] };
  Object.keys(S.attendance || {}).filter(d => d.startsWith(ym)).sort().forEach(d => {
    const i = dayInfo(d, wid); if (!i.rec || (!i.shifts.length && !i.manual)) return;
    const sum = i.stavka * rateAt(w, d);
    r.days.push({ date: d, ...i, sum }); r.stavka += i.stavka; r.hours += i.hours; r.earned += sum; if (i.shifts.length || i.stavka) r.came++;
  });
  for (let n = 1; n <= daysIn(ym); n++) { const d = `${ym}-${pad(n)}`; if (missed(d, wid)) r.miss++; else if (excused(d, wid) && !isOff(d) && !dayInfo(d, wid).shifts.length) r.exc++; }
  r.ops = list(S.cash).filter(c => c.workerId === wid && cMonth(c) === ym).sort((a, b) => b.ts - a.ts);
  r.ops.forEach(c => { if (c.type in r) r[c.type] += c.amount; });
  r.earned = Math.round(r.earned);
  r.net = r.earned + r.bonus - r.jarima - r.avans - r.oylik;
  return r;
}
const cashSign = t => t === 'kirim' ? 1 : t === 'bonus' || t === 'jarima' ? 0 : -1;
const CASH = { kirim: ['Kirim', 'g'], chiqim: ['Chiqim', 'r'], avans: ['Avans', 'o'], oylik: ['Oylik', 'b'], bonus: ['Bonus', 'g'], jarima: ['Jarima', 'r'] };
const STAT = { new: ['Yangi', 'b'], progress: ['Ishda', 'o'], ready: ['Tayyor', 'k'], done: ['Topshirildi', 'g'], cancel: ['Bekor', 'r'] };
const REQ = { avans: 'Avans', ruxsat: 'Ruxsat', material: 'Material', boshqa: 'Boshqa' };
const orders = () => list(S.orders).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
const isLive = o => o.status !== 'done' && o.status !== 'cancel';
const pays = o => list(o.payments).sort((a, b) => a.ts - b.ts);
const paid = o => pays(o).reduce((s, p) => s + p.amount, 0);
const mapUrl = o => 'https://www.google.com/maps/search/?api=1&query=' + (o.gps ? `${o.gps.lat},${o.gps.lng}` : encodeURIComponent(o.address || ''));

/* Bildirishnoma: to = 'boss' | ishchi id */
function note(to, text, view) { const id = uid('n'); return { ['notifications/' + id]: { to, text, view: view || '', from: U.key, ts: now() } }; }
const forMe = n => { const r = (S.reads || {})[U.key] || {}; return n.from !== U.key && (n.to === U.key || (n.to === 'boss' && isBoss())) && n.ts > (r.clr || 0) && !(r.hid || {})[n.id]; };
/* bildirishnoma ichidagi ism yozilgan paytdagi ism: ishchi nomi o'zgarsa, yangisi ko'rsatiladi */
const noteText = n => n.to === 'boss' && worker(n.from) ? String(n.text).replace(/^.*?(?= ishga keldi| 2-smenani boshladi| ishdan ketdi| ish joyidan chiqdi| ish joyiga qaytdi| bugun ishga | atchot yubordi|: )/, () => nameOf(n.from)) : String(n.text);
const myNotes = () => list(S.notifications).filter(forMe).sort((a, b) => b.ts - a.ts);
const readTs = k => (((S.reads || {})[U.key]) || {})[k] || 0;
const pair = (a, b) => [a, b].sort().join('__');
const myChats = () => ['group', ...(isCrew() ? ['admin'] : []), ...workersOn().map(w => w.id).filter(w => w !== U.key && (isBoss() || isLead(w)))].map(p => ({ peer: p, key: p === 'group' ? p : pair(U.key, p) }));
const msgs = k => list((S.messages || {})[k]).sort((a, b) => a.ts - b.ts);
const seenTs = L => Math.max(now(), ...L.map(x => x.ts || 0));      // soati oldinda telefondan kelgan yozuv ham o'qilgan bo'lib qoladi
const unread = k => msgs(k).filter(m => m.from !== U.key && m.ts > readTs('c_' + k)).length;

/* ===================== 4. MEDIA (rasm, video, ovoz) ===================== */
let idbP = null;
const idb = () => idbP = idbP || new Promise((ok, no) => { const r = indexedDB.open('samraf_media', 1); r.onupgradeneeded = () => r.result.createObjectStore('m'); r.onsuccess = () => ok(r.result); r.onerror = no; });
const idbDo = async (mode, fn) => { try { const d = await idb(); return await new Promise((ok, no) => { const q = fn(d.transaction('m', mode).objectStore('m')); q.onsuccess = () => ok(q.result); q.onerror = no; }); } catch { return null; } };
const urls = new Map();
const readData = blob => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });

async function uploadMedia(blob, meta, prog) {
  const id = uid('f'), data = await readData(blob), b64 = data.slice(data.indexOf(',') + 1), size = 2000000, n = Math.ceil(b64.length / size);
  for (let i = 0; i < n; i++) {
    let ok = false;
    for (let t = 0; t < 3 && !ok; t++) {
      try { ok = (await db(`samrafMedia/${id}/chunks/c${i}`, { method: 'PUT', body: JSON.stringify(b64.slice(i * size, (i + 1) * size)) }, 120000)).ok; } catch { /* qayta uriniladi */ }
      if (!ok) await sleep(900);
    }
    if (!ok) throw new Error('upload');
    prog((i + 1) / (n + 0.2));
  }
  const r = await db(`samrafMedia/${id}/info`, { method: 'PUT', body: JSON.stringify({ type: blob.type || meta.type, n, ts: now(), thumb: meta.thumb || null, by: U.key }) }, 30000);
  if (!r.ok) throw new Error('upload');
  prog(1);
  idbDo('readwrite', s => s.put(blob, id));
  return id;
}
async function mediaUrl(id) {
  if (urls.has(id)) return urls.get(id);
  let blob = await idbDo('readonly', s => s.get(id));
  if (!blob) {
    const r = await db(`samrafMedia/${id}`, {}, 180000), d = await r.json();
    if (!d || !d.chunks) throw new Error('yo‘q');
    const parts = Array.from({ length: d.info.n }, (_, i) => { const s = atob(d.chunks['c' + i]), u = new Uint8Array(s.length); for (let j = 0; j < s.length; j++) u[j] = s.charCodeAt(j); return u; });
    blob = new Blob(parts, { type: d.info.type });
    idbDo('readwrite', s => s.put(blob, id));
  }
  const u = URL.createObjectURL(blob); urls.set(id, u); return u;
}
const thumbs = new Map();
const io = 'IntersectionObserver' in window ? new IntersectionObserver(es2 => es2.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); fillMedia(e.target); } }), { rootMargin: '200px' }) : null;
async function fillMedia(el) {
  const id = el.dataset.id, kind = el.dataset.kind;
  try {
    let src;
    if (kind === 'image') src = await mediaUrl(id);
    else { if (!thumbs.has(id)) thumbs.set(id, await (await db(`samrafMedia/${id}/info/thumb`)).json()); src = thumbs.get(id); }
    if (src && /^(blob:|data:image\/)/.test(src)) { const im = new Image(); im.src = src; im.alt = kind === 'image' ? 'Yuborilgan rasm' : ''; el.prepend(im); }
  } catch { el.insertAdjacentHTML('beforeend', '<p class="small mut" style="padding:16px">Media ochilmadi</p>'); }
}
function hydrate(root) { $$('.media[data-id]:not([data-h])', root).forEach(el => { el.dataset.h = 1; io ? io.observe(el) : fillMedia(el); }); }
function mediaHtml(m) {
  if (!m.media) return '';
  if (m.kind === 'audio') return `<div class="voice"><button class="ibtn" data-act="playVoice" data-id="${esc(m.media)}" aria-label="Ovozli xabarni eshitish">${ic('play')}</button><div class="grow">${waveHtml(m)}<span class="num dur">${mmss(m.dur || 0)}</span></div></div>`;
  const ratio = m.w && m.h ? `style="aspect-ratio:${Math.max(.7, Math.min(2, m.w / m.h)).toFixed(3)}"` : '';
  return `<button class="media" ${ratio} data-act="openMedia" data-id="${esc(m.media)}" data-kind="${esc(m.kind)}" aria-label="${m.kind === 'video' ? 'Videoni ochish' : 'Rasmni ochish'}">${m.kind === 'video' ? `<span class="play">${ic('play')}</span>${m.dur ? `<span class="vdur num">${mmss(m.dur)}</span>` : ''}` : ''}</button>`;
}
async function shrinkImage(file) {
  const u = URL.createObjectURL(file), im = new Image();
  await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; });
  const k = Math.min(1, 1500 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas');
  c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k);
  c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
  return { blob: await new Promise(r => c.toBlob(r, 'image/jpeg', .8)), w: c.width, h: c.height };
}
function videoMeta(file) {
  return new Promise(ok => {
    const v = document.createElement('video'), u = URL.createObjectURL(file), out = { w: 0, h: 0, dur: 0, thumb: '' };
    const end = () => { clearTimeout(t); URL.revokeObjectURL(u); ok(out); }, t = setTimeout(end, 5000);
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onloadeddata = () => { out.w = v.videoWidth; out.h = v.videoHeight; out.dur = isFinite(v.duration) ? v.duration : 0; v.currentTime = Math.min(.4, out.dur / 2 || 0); };
    v.onseeked = () => { try { const c = document.createElement('canvas'), k = 360 / Math.max(v.videoWidth, v.videoHeight); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); out.thumb = c.toDataURL('image/jpeg', .6); } catch { /* muqovasiz */ } end(); };
    v.onerror = end; v.src = u;
  });
}

let P = null;                              // oldindan ko'rish: {blob, kind, target,...}
let pickTarget = null;
function pickMedia(kind, target) { pickTarget = { kind, target }; const f = $('#fileInput'); f.value = ''; f.accept = kind === 'image' ? 'image/*' : kind === 'video' ? 'video/*' : 'image/*,video/*'; f.click(); }
$('#fileInput').addEventListener('change', async e => {
  const file = e.target.files[0]; if (!file || !pickTarget) return;
  const kind = file.type.startsWith('video') ? 'video' : 'image';
  if (kind === 'video' && file.size > 12 * 1024 * 1024) return toast(`Video ${(file.size / 1048576).toFixed(0)} MB. 12 MB gacha bo‘lsin — qisqaroq oling.`, 'err');
  try {
    if (kind === 'image') openPreview({ kind, target: pickTarget.target, ...(await shrinkImage(file)) });
    else openPreview({ kind, target: pickTarget.target, blob: file, ...(await videoMeta(file)) });
  } catch { toast('Bu rasm ochilmadi, boshqasini tanlang', 'err'); }
});
function openPreview(p) {
  P = { ...p, url: URL.createObjectURL(p.blob) };
  $('#previewTitle').textContent = p.target.type === 'report' ? 'Atchotni tekshiring' : p.kind === 'audio' ? 'Ovozli xabarni eshiting' : 'Yuborishdan oldin ko‘ring';
  $('#previewBox').innerHTML = p.kind === 'image' ? `<img src="${P.url}" alt="Yuboriladigan rasm">` : p.kind === 'video' ? `<video src="${P.url}" controls playsinline></video>` : `<audio src="${P.url}" controls></audio>`;
  $('#previewText').value = ''; $('#previewErr').hidden = true; $('#previewProg').hidden = true;
  $('#previewText').placeholder = p.target.type === 'report' ? 'Bugun nima ish qildingiz?' : 'Izoh yozish shart emas';
  openSheet('sh-preview');
}
function dropPreview() { if (P) URL.revokeObjectURL(P.url); P = null; const m = $('#previewBox video,#previewBox audio'); if (m) m.pause(); setTimeout(() => { if (!P) $('#previewBox').innerHTML = ''; }, 300); }
/* ovozli xabar to'lqini: yozuvning haqiqiy balandligi, 32 ta raqam */
async function peaks(blob) {
  try {
    const x = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100), d = (await x.decodeAudioData(await blob.arrayBuffer())).getChannelData(0), n = 32, z = Math.floor(d.length / n), st = Math.max(1, z >> 9);
    const v = Array.from({ length: n }, (_, i) => { let t = 0, c = 0; for (let j = i * z; j < (i + 1) * z; j += st) { t += d[j] * d[j]; c++; } return Math.sqrt(t / (c || 1)); }), mx = Math.max(...v); return mx > .0005 ? v.map(a => Math.round(a / mx * 9)).join('') : '';
  } catch { return ''; }
}
async function sendPreview() {
  if (!P || P.busy) return;
  P.busy = true; const p = P, btn = $('#previewSendBtn'), bar = $('#previewProg'), text = $('#previewText').value.trim();
  btn.classList.add('busy'); $('#previewErr').hidden = true; bar.hidden = false; bar.firstElementChild.style.width = '6%';
  try {
    const media = await uploadMedia(p.blob, p, k => { bar.firstElementChild.style.width = Math.max(6, k * 100) + '%'; });
    const base = { kind: p.kind, media, size: p.blob.size, text, w: p.w || 0, h: p.h || 0, dur: Math.round(p.dur || 0) }; if (p.kind === 'audio') { const wf = await peaks(p.blob); if (wf) base.wf = wf; }
    if (p.target.type === 'report') {
      const o = (S.orders || {})[p.target.orderId] || {};
      commit({ ['reports/' + uid('r')]: { ...base, orderId: p.target.orderId || '', from: U.key, ts: now() }, ...msgPatch('group', { ...base, report: o.title || 'Kunlik ish' }), ...note('boss', `${U.name} atchot yubordi: ${o.title || 'kunlik ish'}`, 'atchot') });
      toast('Atchot boshliqqa yuborildi');
    } else { commit(msgPatch(p.target.chat, { ...base, ...(p.target.reply ? { reply: p.target.reply } : {}) })); setReply(null); }
    p.busy = false; closeSheet('sh-preview'); scrollChat();
  } catch { p.busy = false; $('#previewErr').textContent = 'Yuborilmadi. Internetni tekshirib, qayta bosing.'; $('#previewErr').hidden = false; bar.hidden = true; }
  btn.classList.remove('busy');
}

/* ===================== 5. INTERFEYS ASOSI ===================== */
let actx = null;
const audio = () => { try { actx = actx || new (window.AudioContext || window.webkitAudioContext)(); if (actx.state === 'suspended') actx.resume(); return actx; } catch { return null; } };
addEventListener('pointerdown', audio, { once: true });
function chime(kind = 'msg') {
  const a = audio(); if (!a || a.state !== 'running') return;
  const seq = { msg: [880, 1175], ok: [660, 990], alarm: [740, 988, 740, 988, 1318] }[kind];
  seq.forEach((f, i) => { const o = a.createOscillator(), g = a.createGain(), t = a.currentTime + i * .15; o.frequency.value = f; o.type = kind === 'alarm' ? 'triangle' : 'sine'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(kind === 'alarm' ? .35 : .16, t + .02); g.gain.exponentialRampToValueAtTime(.001, t + .3); o.connect(g).connect(a.destination); o.start(t); o.stop(t + .32); });
}
let toastT = 0;
function toast(text, cls = '') { const t = $('#toast'); t.innerHTML = `${ic(cls === 'err' ? 'triangle-alert' : cls === 'note' ? 'bell' : 'circle-check')}<span></span>`; t.lastChild.textContent = text; t.className = 'toast on ' + cls; clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), cls === 'err' ? 5000 : 3200); }

/* ---------- modal oynalar ---------- */
let stackZ = 50, guard = false;
const openSheets = () => $$('.sheet').filter(s => !s.hidden).sort((a, b) => a.style.zIndex - b.style.zIndex);
function openSheet(id) {
  const s = $('#' + id); s.hidden = false; s.style.zIndex = ++stackZ;
  if (!guard) { history.pushState({ g: 1 }, ''); guard = true; }
  $('.sheet-b', s)?.scrollTo(0, 0);
  document.body.style.overflow = 'hidden';
}
function closeSheet(id) {
  const all = openSheets(), s = id ? $('#' + id) : all[all.length - 1]; if (!s || s.hidden) return;
  if (s.id === 'sh-preview') { if (P && P.busy) return; dropPreview(); }
  if (s.id === 'sh-zoom') { const v = $('#zoomBox video'); if (v) v.pause(); setTimeout(() => { if (s.hidden) $('#zoomBox').innerHTML = ''; }, 300); }
  if (s.id === 'sh-dyn') dyn = null;
  s.hidden = true;
  if (!openSheets().length) { document.body.style.overflow = ''; stackZ = 50; }
}
addEventListener('popstate', () => {
  guard = false;
  if (openSheets().length) { closeSheet(); if (openSheets().length) { history.pushState({ g: 1 }, ''); guard = true; } }
  else if (U && !$('#pop').hidden) { $('#pop').click(); history.pushState({ g: 1 }, ''); guard = true; }
  else if (U && talking()) closeChat();
  else if (U && !tabs().some(t => t.id === view)) goBack();
});
addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#pop').hidden) $('#pop').click(); else closeSheet(); } });
$('#sheets').addEventListener('click', e => { if (e.target.classList.contains('sheet') && !e.target.classList.contains('center') && e.target.id !== 'sh-preview' && !$('form.panel', e.target)) closeSheet(e.target.id); });
/* tepasidan ushlab pastga tortib yopish. Yozuv kiritiladigan oynalarda yo'q: yozilgani yo'qolmasin */
$$('.sheet').forEach(sh => {
  const p = $('.panel', sh); if (!p || p.tagName === 'FORM' || sh.id === 'sh-preview' || sh.id === 'sh-confirm') return;
  const h = $('.sheet-h', p); let s = null; p.classList.add('grab');
  h.addEventListener('pointerdown', e => { if (e.target.closest('button') || matchMedia('(min-width:700px)').matches) return; s = { y: e.clientY, ly: e.clientY, t: e.timeStamp, d: 0, v: 0, on: false }; h.setPointerCapture(e.pointerId); });
  h.addEventListener('pointermove', e => {
    if (!s) return; const d = e.clientY - s.y; if (!s.on && Math.abs(d) < 5) return;
    s.on = true; s.d = d; s.v = .7 * (e.clientY - s.ly) / Math.max(1, e.timeStamp - s.t) + .3 * s.v; s.ly = e.clientY; s.t = e.timeStamp;
    p.classList.add('drag'); p.style.transform = `translateY(${d > 0 ? d : -2.2 * Math.sqrt(-d)}px)`; sh.style.backgroundColor = `rgba(2,4,18,${.68 * (1 - Math.min(1, Math.max(0, d) / p.offsetHeight))})`;
  });
  const end = e => {
    if (!s) return; const { d, on } = s, v = e.timeStamp - s.t > 80 ? 0 : s.v; s = null; if (!on) return;
    p.classList.remove('drag'); p.style.transform = ''; sh.style.backgroundColor = '';
    if (e.type === 'pointerup' && d > 0 && v > -.15 && (v > .5 || d > p.offsetHeight * .42)) closeSheet(sh.id);
  };
  h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
});
let dyn = null;
function openDyn(title, fn) { dyn = { title, fn }; drawDyn(); openSheet('sh-dyn'); }
function drawDyn() { if (!dyn) return; const h = dyn.fn(); if (h === null) return closeSheet('sh-dyn'); $('#dynTitle').textContent = typeof dyn.title === 'function' ? dyn.title() : dyn.title; put($('#dynBody'), h); }
let confirmFn = null;
function ask(text, yes, fn) { $('#confirmText').textContent = text; $('#confirmYes').textContent = yes; confirmFn = fn; openSheet('sh-confirm'); }

function put(el, html) { if (el._h === html) return; el._h = html; el.innerHTML = html; hydrate(el); }

/* ---------- bo'limlar ---------- */
const TITLES = { davomat: 'Davomat', kunlar: 'Davomat kalendari', zakaz: 'Zakazlar', kassa: 'Kassa va hisob', menyu: 'Menyu', xarita: 'Manzil va GPS', qolda: 'Qo‘lda davomat', zayavka: 'Zayavkalar', atchot: 'Atchotlar', instrument: 'Instrumentlar', ombor: 'Ombor', ishchilar: 'Ishchilar', sozlama: 'Sozlamalar', chat: 'Chat', bugun: 'Bugun', kalendar: 'Kalendarim', ishlar: 'Ishlarim', men: 'Hisobim' };
const V = { date: today(), ym: today().slice(0, 7), kYm: today().slice(0, 7), wYm: today().slice(0, 7), wDate: today(), orderTab: 'live', reqTab: 'pending', chat: 'group' };
const TAB = { davomat: ['Davomat', 'users'], zakaz: ['Zakazlar', 'clipboard-list'], chat: ['Chat', 'message-circle'], kassa: ['Kassa', 'wallet'], menyu: ['Menyu', 'layout-grid'], bugun: ['Bugun', 'hammer'], kalendar: ['Kalendar', 'calendar-days'], ishlar: ['Ishlar', 'clipboard-list'], men: ['Hisobim', 'wallet'] };
const tabs = () => ({ admin: ['davomat', 'zakaz', 'chat', 'kassa', 'menyu'], lead: ['bugun', 'davomat', 'zakaz', 'chat', 'menyu'], worker: ['bugun', 'kalendar', 'ishlar', 'chat', 'men'] }[U ? U.role : 'worker']).map(id => ({ id, t: TAB[id][0], i: TAB[id][1] }));
const CREW = ['bugun', 'kalendar', 'ishlar', 'men'], allowed = v => v === 'chat' || (CREW.includes(v) ? isCrew() : isBoss());

let enterT = 0, lastTab = '';           // lastTab: orqaga bosilganda qaytiladigan asosiy oyna
addEventListener('scroll', () => document.body.classList.toggle('sc', scrollY > 6), { passive: true });
function go(id) {
  if (!TITLES.hasOwnProperty(id) || !allowed(id)) return;
  const same = view === id, T = tabs(), from = T.findIndex(t => t.id === view), to = T.findIndex(t => t.id === id);
  document.documentElement.style.setProperty('--dir', !view ? 0 : from < 0 ? -1 : to < 0 ? 1 : Math.sign(to - from));
  view = id; if (to >= 0) lastTab = id;
  $$('.view').forEach(v => { const on = v.id === 'v-' + id; v.classList.toggle('on', on); v.classList.toggle('enter', on && !same); });
  clearTimeout(enterT); enterT = setTimeout(() => $$('.view.enter').forEach(v => v.classList.remove('enter')), 1400);
  V.chatOpen = false; chatMode();
  if (!same) scrollTo(0, 0);
  if (!tabs().some(t => t.id === id) && !guard) { history.pushState({ g: 1 }, ''); guard = true; }
  if (id === 'sozlama') fillSettings();
  gpsWant() ? gpsStart() : gpsStop();
  render(true);
}
const goBack = () => go(tabs().some(t => t.id === lastTab) ? lastTab : tabs()[0].id);
let rq = 0;
function render(nowFlag) { if (nowFlag === true) { cancelAnimationFrame(rq); rq = 0; return draw(); } if (!rq) rq = requestAnimationFrame(() => { rq = 0; draw(); }); }
function draw() {
  if (!U) return;
  const el = $('#v-' + view); if (!el) return;
  $('#topTitle').textContent = talking() ? chatName(curChat().peer) : view === 'bugun' ? `Salom, ${U.name.split(' ')[0]}!` : TITLES[view];
  $('#topSub').innerHTML = talking() ? chatStatus(curChat().peer) : view === 'chat' ? '' : dFull(today());
  put($('#topAva'), talking() ? cava(curChat().peer) : ''); $('#backBtn').hidden = !talking() && tabs().some(t => t.id === view);
  drawDock();
  const f = document.activeElement;
  if (!(el.contains(f) && /INPUT|SELECT|TEXTAREA/.test(f.tagName)) || view === 'chat') VIEWS[view] && VIEWS[view](el);
  const nn = myNotes().filter(n => n.ts > readTs('notif')).length, b = $('#bellBadge'); b.hidden = !nn; b.textContent = nn > 99 ? '99+' : nn;
  drawDyn();
}
const empty = (i, t, s, btn = '') => `<div class="card empty">${ic(i)}<b>${t}</b>${s}${btn ? '<br>' + btn : ''}</div>`;
/* chat uchun: faqat o'zgargan xabarlar qayta chiziladi (rasm va ovoz uzilib qolmaydi) */
function putList(el, items) {
  const have = new Map([...el.children].map(c => [c.dataset.k, c])); let prev = null;
  items.forEach(({ k, html }) => {
    let c = have.get(k);
    if (!c || c._h !== html) { const t = document.createElement('template'); t.innerHTML = html; const n = t.content.firstElementChild; n.dataset.k = k; n._h = html; if (c) c.remove(); c = n; }
    have.delete(k);
    const ref = prev ? prev.nextSibling : el.firstChild; if (ref !== c) el.insertBefore(c, ref); prev = c;
  });
  have.forEach(c => c.remove()); hydrate(el);
}
const monthBar = (ym, act, sub = '') => `<div class="month"><button class="ibtn" data-act="${act}" data-n="-1" aria-label="Oldingi oy">${ic('chevron-left')}</button><div style="text-align:center"><b>${mName(ym)}</b>${sub ? `<div class="mut small">${sub}</div>` : ''}</div><button class="ibtn" data-act="${act}" data-n="1" aria-label="Keyingi oy">${ic('chevron-right')}</button></div>`;
const calHead = WD.map(d => `<span class="wd">${d}</span>`).join('');
const calPad = ym => '<span></span>'.repeat((wday(ym + '-01') + 6) % 7);
/* bir ishchining kuni: o'zida ham, boshliqda ham bir xil ko'rinadi */
function dayCell(k, wid, act, sel) {
  const i = dayInfo(k, wid), came = i.shifts.length || i.stavka > 0, off = isOff(k), [c, txt, say] = came ? [i.stavka > 1.25 ? 'k4' : i.stavka > 1 ? 'k3' : i.stavka >= 1 ? 'k2' : 'k1', i.stavka, `${i.stavka} kun`] : missed(k, wid) ? ['miss', 'yo‘q', 'ishga kelmagan'] : excused(k, wid) && !off ? ['exc', 'R', 'ruxsat olgan'] : off && wday(k) ? ['', 'dam', 'dam olish kuni'] : ['', '', ''];
  return calBtn(k, c, txt, say, act, sel, ` data-w="${wid}"`);
}
const calBtn = (k, c, txt, say, act, sel, more = '', badge = '') => `<button data-act="${act}" data-d="${k}"${more} class="${c} ${isOff(k) ? 'sun' : ''} ${k > today() ? 'fut' : ''} ${k === today() ? 'today' : ''} ${k === sel ? 'sel' : ''}" aria-label="${dName(k)}${say ? ', ' + say : ''}">${+k.slice(8)}<small>${txt}</small>${badge}</button>`;
const calGrid = (ym, cell) => `<div class="cal" style="margin-top:14px">${calHead}${calPad(ym)}${Array.from({ length: daysIn(ym) }, (_, n) => cell(`${ym}-${pad(n + 1)}`)).join('')}</div>`;
const swatch = (c, t) => `<span><i style="background:var(--${c})"></i>${t}</span>`;
const DAY_LEGEND = `<div class="legend">${swatch('miss', 'Kelmagan')}${swatch('k1', '0.5')}${swatch('k2', '1 kun')}${swatch('k3', '1.25')}${swatch('k4', '1.5')}${swatch('warn-line', 'Ruxsat olgan')}</div>`;
const dayStats = st => `<div class="card stats"><div class="stat"><b>${+st.stavka.toFixed(2)} kun</b><span>stavka</span></div><div class="stat"><b>${st.came}</b><span>kelgan</span></div><div class="stat"><b class="${st.miss ? 'bad' : ''}">${st.miss}</b><span>kelmagan</span></div>${st.exc ? `<div class="stat"><b>${st.exc}</b><span>ruxsat</span></div>` : ''}<div class="stat"><b>${st.hours.toFixed(1)}</b><span>soat</span></div></div>`;
const VIEWS = {};

/* ===================== 6. BOSHQARUV OYNALARI (boshliq va adminlar) ===================== */
const planOf = (d, w) => ((S.plans || {})[d] || {})[w];
const lag = s => typeof s.sv === 'number' && s.sv - s.in > 6e5 ? s.sv : 0;      // internetsiz bosilgan: yozuv bazaga kechroq yetib kelgan, vaqt telefon soatidan olingan
const shiftText = i => i.shifts.map(s => `${hm(s.in)}–${s.out ? hm(s.out) : i.open === s ? 'hozir' : '?'}`).join(', ');

/* Ishchi hozir qayerda va qaysi zakazda: avval GPS turgan obyektning zakazi, sexda bo'lsa unga biriktirilgan zakazlar */
function whereIs(w, os = openShift(w)) {
  if (!os) return null;
  const l = (S.locations || {})[w], c = os.shift.gpsIn, g = l && l.lat && l.ts >= os.shift.in - 6e4 ? l : c && c.lat ? { ...c, ts: os.shift.in } : null;
  const n = g && nearest(g, w), at = n ? n.d <= (n.radius || 150) + 100 ? n : null : places(w).find(p => p.name === os.shift.place) || places(w)[0] || null;   // GPS xatosi uchun 100 m qo'shimcha; GPS yo'q bo'lsa kelganda yozilgan joy
  const mine = orders().filter(o => isLive(o) && (o.workers || {})[w]), run = mine.filter(o => o.status === 'progress'), rest = mine.filter(o => o.status !== 'ready');
  return { w, g, at, jobs: at && at.orderId ? mine.filter(o => o.id === at.orderId) : run.length ? run : rest.length ? rest : mine, place: at ? at.name : g ? 'Ish joyidan tashqarida' : os.shift.place || '' };
}
/* har bir ish joyida kim ishlayapti: sex, joyi belgilangan zakazlar va joydan tashqaridagilar */
function peopleAt() {
  const wp = S.workplace, P = new Map(); if (wp && wp.lat) P.set('sex', { ...wp, k: 'sex', name: wp.name || 'Asosiy ish joyi', ppl: [] });
  orders().filter(o => isLive(o) && o.gps).forEach(o => P.set(o.id, { ...o.gps, k: o.id, name: o.title, ppl: [] }));
  workersOn().forEach(w => { const h = whereIs(w.id); if (!h || !h.at && !h.g) return; const k = h.at ? h.at.orderId || 'sex' : w.id; if (!P.has(k)) P.set(k, { lat: h.g.lat, lng: h.g.lng, k, name: h.place, out: true, ppl: [] }); P.get(k).ppl.push(h); });
  return [...P.values()].sort((a, b) => !!b.ppl.length - !!a.ppl.length);
}
const jobText = h => h.jobs.map(o => o.title).join(', ') || 'Zakaz biriktirilmagan';

/* tanlangan kunning ishchilar ro'yxati. now: bosh sahifada, ishlab turganlarning zakazi ham yoziladi */
function dayList(d, live) {
  const t = today(), gone = new Set(d === t ? absent().map(w => w.id) : []), shown = list(S.workers).filter(w => !w.deleted || dayInfo(d, w.id).rec), row = w => {
    const os = live ? openShift(w.id) : null, k = os ? os.date : d, i = dayInfo(k, w.id), p = planOf(d, w.id), has = i.shifts.length || i.stavka > 0, h = whereIs(w.id, os);
    const off = p && p.v === 'no', late = i.shifts.length ? lateMin(k, w.id) : 0;
    const st = off ? '<span class="tag y">Ruxsat olgan</span>' : isOff(d) ? '<span class="tag">Dam olish</span>' : missed(d, w.id) ? '<span class="tag r">Kelmagan</span>' : d < t ? '<span class="tag">Yozuv yo‘q</span>' : gone.has(w.id) ? '<span class="tag r">Kelmadi</span>' : '<span class="tag">Kutilmoqda</span>';
    const sub = h ? `<div class="job ${h.jobs.length ? '' : 'none'}">${ic('hammer', 's')}<span>${esc(jobText(h))}</span></div><div class="mut small">${esc([h.jobs.length === 1 && h.place === h.jobs[0].title ? 'Obyektda' : h.place, hm(os.shift.in) + ' dan'].filter(Boolean).join(', '))}</div>` : `<div class="mut small">${i.shifts.length ? `<span class="num">${shiftText(i)}</span>` : off && p.reason && p.reason !== 'Ruxsat olgan' ? esc(p.reason) : esc(w.position || 'Ishchi')}</div>`;
    return { n: h ? 0 : 1, html: `<button class="li" data-act="openDay" data-w="${w.id}" data-d="${k}">${dial(w.id, i.hours, !!i.open)}<div class="grow"><div class="t ellip">${esc(w.name)}</div>${sub}${late ? `<div class="warn small">${lateText(late)}</div>` : ''}${i.missing ? '<div class="warn small">Ketish belgilanmagan</div>' : ''}${i.shifts.some(lag) ? '<div class="warn small">Internetsiz bosgan, vaqtini tekshiring</div>' : ''}</div>${has ? `<div class="stv-b">${i.stavka} kun<small>${hText(i.hours)}${i.manual ? ', qo‘lda' : ''}</small></div>` : st}</button>` };
  };
  const under = shown.filter(w => { const i = dayInfo(d, w.id); return i.shifts.length && !i.open && i.hours < 2 && i.stavka > 0; });
  const rows = shown.sort((a, b) => a.name.localeCompare(b.name)).map(row).sort((a, b) => a.n - b.n).map(r => r.html).join('');
  return `${under.length ? `<button class="btn" data-act="zeroUnder" data-d="${d}">2 soatga yetmaganlarni 0 kun qilish (${under.length})</button>` : ''}
    ${rows ? `<div class="card list" style="--in-l:80px">${rows}</div>` : empty('users', 'Hali ishchi yo‘q', 'Birinchi ishchini qo‘shing, login va paroli tayyor bo‘ladi.', '<button class="btn hot" data-act="newWorker">Ishchi qo‘shish</button>')}`;
}

VIEWS.davomat = () => {
  const ws = workersOn(), t = today();
  const crew = ws.map(w => { const os = openShift(w.id); return { w, os, i: dayInfo(os ? os.date : t, w.id), p: planOf(t, w.id) }; }).sort((a, b) => !!b.os - !!a.os || b.i.hours - a.i.hours);
  const inNow = crew.filter(c => c.os).length, came = ws.filter(w => dayInfo(t, w.id).shifts.length).length;
  const pend = list(S.requests).filter(r => r.status === 'pending').length;
  const gone = absent(), none = new Set(gone.map(w => w.id)), lost = [];
  for (let n = 1; n <= 31; n++) { const d = addDays(t, -n); for (const w in (S.attendance || {})[d]) { const i = activeWorker(w) && !isMe(w) && dayInfo(d, w); if (i && i.missing && !i.manual) lost.push([d, w]); } }
  const mate = ({ w, os, i, p }) => { const st = os ? `<span class="${lateMin(os.date, w.id) ? 'warn' : ''}">${hm(os.shift.in)} dan</span>` : i.shifts.length || i.manual ? `${i.stavka} kun` : p && p.v === 'no' ? 'ruxsat olgan' : none.has(w.id) ? '<span class="bad">kelmadi</span>' : isOff(t) ? 'dam olish' : 'kutilmoqda'; return `<button class="mate ${os || i.shifts.length ? '' : 'off'}" data-act="openNow" data-w="${w.id}" data-d="${os ? os.date : t}">${dial(w.id, i.hours, !!os)}<b class="ellip">${esc(w.name.split(' ')[0])}</b><small>${st}</small></button>`; };
  put($('#davTop'), `
    ${!S.workplace ? `<div class="card alert"><h3 style="margin-bottom:4px">Avval ish joyini belgilang</h3><p class="mut" style="margin-bottom:12px">Usiz ishchilar “Ishga keldim” tugmasini bosa olmaydi.</p><button class="btn hot" data-act="pickWorkplace">${ic('map-pin')}<span>Ish joyini belgilash</span></button></div>` : ''}
    ${ws.length ? `<div class="now"><div><div class="hero-num">${inNow}<span class="mut"> / ${ws.length}</span></div><div class="mut" style="margin-top:7px">hozir ishda</div></div><div class="mut" style="text-align:right">${came ? `Bugun <b style="color:var(--text-primary)">${came} kishi</b> keldi` : 'Bugun hali hech kim kelmadi'}</div></div><div class="crew">${crew.map(mate).join('')}</div>` : ''}
    ${gone.length ? `<div class="card alert"><h3>${cfg('workStart')} da kelmadi: ${gone.length} kishi</h3><div class="chips">${gone.map(w => w.phone ? `<a class="chip" href="tel:${esc(w.phone.replace(/[^\d+]/g, ''))}">${ic('phone', 1)}${esc(w.name)}</a>` : `<button class="chip" data-act="openDay" data-w="${w.id}" data-d="${t}">${esc(w.name)}</button>`).join('')}</div></div>` : ''}`);
  put($('#davMid'), `
    ${pend ? `<button class="card alert" data-act="go" data-v="zayavka"><div class="row">${ic('inbox')}<b class="grow">${pend} ta zayavka javob kutmoqda</b>${ic('chevron-right')}</div></button>` : ''}
    ${lost.length ? `<div class="card alert"><h3>Ketgan vaqti belgilanmagan</h3><p class="mut small" style="margin:2px 0 10px">Hozircha soat ${cfg('workEnd')} gacha hisoblandi. Ustiga bosib, to‘g‘rilab qo‘ying.</p><div class="chips">${lost.slice(0, 8).map(([d, w]) => `<button class="chip" data-act="openDay" data-w="${w}" data-d="${d}">${esc(nameOf(w).split(' ')[0])}, ${dName(d)}</button>`).join('')}${lost.length > 8 ? `<span class="mut small">va yana ${lost.length - 8} ta</span>` : ''}</div></div>` : ''}
    ${U.role === 'admin' && mediaMb() > 700 ? `<div class="card alert"><h3>Rasm va videolarga joy tugayapti</h3><p class="mut small" style="margin:2px 0 10px">1000 MB dan ${mediaMb()} MB band. Eskilarini tozalang, aks holda yangi yozuvlar saqlanmay qoladi.</p><button class="btn" data-act="cleanMedia">${ic('trash-2')}<span>30 kundan eskilarini o‘chirish</span></button></div>` : ''}
    <div class="plate quick">
      <button data-act="newOrder">${ic('plus')}Yangi zakaz</button>
      <button data-act="go" data-v="xarita">${ic('map-pin')}Ish joyi</button>
      <button data-act="newWorker">${ic('user')}Ishchi qo‘shish</button>
      <button data-act="newManual">${ic('clock-plus')}Qo‘lda davomat</button>
    </div>`);
  put($('#davList'), `<div class="sec"><h2>Bugun</h2><button class="btn mini" data-act="go" data-v="kunlar">${ic('calendar-days', 's')}<span>Kalendar</span></button></div>${dayList(t, true)}`);
  const At = peopleAt(), first = w => esc(nameOf(w).split(' ')[0]);
  put($('#homePlaces'), At.filter(p => p.ppl.length || p.k === 'sex').map(p => `<button class="li" data-act="placeGo" data-lat="${p.lat}" data-lng="${p.lng}"><span class="tile">${ic(p.k === 'sex' ? 'flame' : p.out ? 'navigation' : 'hammer')}</span><div class="grow"><div class="t ellip">${esc(p.name)}</div><div class="${p.ppl.length ? 'here' : 'mut small'}">${p.ppl.length ? p.ppl.map(h => `<span>${ava(h.w)}${first(h.w)}</span>`).join('') : 'Hozir hech kim ishlamayapti'}</div></div>${p.ppl.length ? `<div class="stv-b">${p.ppl.length}<small>kishi</small></div>` : ''}</button>`).join(''));
  const has = S.workplace || orders().some(o => isLive(o) && o.gps); $('#homeMapCard').hidden = !has; if (has) drawMap('homeMap');
};

VIEWS.kunlar = el => {
  const ws = workersOn(), t = today(), d = V.date, ym = V.ym, w = activeWorker(V.calW) ? V.calW : '';
  const pick = ws.length > 1 ? `<label class="field" style="margin-bottom:14px"><span>Kimning kalendari</span><select id="calWho"><option value="">Hamma ishchilar</option>${ws.map(x => `<option value="${x.id}" ${x.id === w ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></label>` : '';
  const sub = `${workdays(ym)} ish kuni`;
  if (w) return put(el, `<div class="card">${pick}${monthBar(ym, 'calMonth', sub)}${calGrid(ym, k => dayCell(k, w, 'wkDay', d))}${DAY_LEGEND}</div>${dayStats(monthStats(w, ym))}<p class="mut small">Kunni bossangiz, kelgan-ketgan vaqti ochiladi. Kelmagan kunini shu yerda ruxsatga almashtirasiz.</p>`);
  const cell = k => {
    const c = Object.keys((S.attendance || {})[k] || {}).filter(x => { const i = dayInfo(k, x); return i.shifts.length || i.stavka > 0; }).length, m = ws.filter(x => missed(k, x.id)).length;
    return calBtn(k, c ? (m || k === t && c < ws.length ? 'k1' : 'k2') : m ? 'miss' : '', c || (m ? 'yo‘q' : isOff(k) && wday(k) ? 'dam' : ''), `${c} kishi keldi${m ? `, ${m} kishi kelmadi` : ''}`, 'calDay', d, '', c && m ? `<i class="no">${m}</i>` : '');
  };
  put(el, `<div class="card">${pick}${monthBar(ym, 'calMonth', sub)}${calGrid(ym, cell)}
      <div class="legend">${swatch('k2', 'Hamma keldi')}${swatch('k1', 'Qisman')}${swatch('miss', 'Kelmaganlar soni')}</div></div>
    <div class="sec"><h2>${d === t ? 'Bugun' : dFull(d)}</h2>${d !== t ? '<button class="btn mini" data-act="calToday">Bugunga</button>' : ''}</div>${dayList(d)}
    ${U.role === 'admin' && wday(d) ? `<button class="btn" data-act="dayOff" data-d="${d}">${ic('calendar-days')}<span>${isOff(d) ? 'Yana ish kuni qilish' : 'Hammaga dam olish kuni qilish'}</span></button>` : ''}`);
};

function daySheet(wid, date) {
  openDyn(() => nameOf(wid), () => {
    const i = dayInfo(date, wid), p = planOf(date, wid), w = worker(wid), late = lateMin(date, wid), edit = !isMe(wid); if (!w) return null;
    const cur = i.manual ? i.stavka : 'auto';
    const gone = missed(date, wid);
    return `<p class="mut">${dFull(date)}${p && p.v === 'no' ? ', ruxsat olgan' : isOff(date) ? ', dam olish kuni' : ''}</p>${gone ? '<p class="bad"><b>Ishga kelmagan</b></p>' : ''}${late ? `<p class="warn"><b>${lateText(late)}</b></p>` : ''}
    <div class="card"><div class="stats"><div class="stat"><b>${i.stavka} kun</b><span>stavka</span></div><div class="stat"><b>${hText(i.hours)}</b><span>ishlagan</span></div>${canMoney() && edit ? `<div class="stat"><b>${money(i.stavka * rateAt(w, date))}</b><span>so‘m</span></div>` : ''}</div></div>
    ${i.shifts.length ? `<div class="card">${i.shifts.map((s, n) => `<div class="li"><div class="grow"><div class="t">${hm(s.in)} – ${s.out ? hm(s.out) : i.open === s ? 'hozir' : 'belgilanmagan'}</div><div class="mut small">${n + 1}-smena, ${esc(s.place || (s.manual ? 'qo‘lda kiritilgan' : 'joyi yo‘q'))}${s.note ? ' — ' + esc(s.note) : ''}${s.far ? `<span class="warn"> Ketishda ${distText(s.far)} uzoqda bosgan</span>` : ''}${lag(s) ? `<span class="warn"> Internetsiz bosgan, yozuv ${dkey(s.sv) === date ? '' : dName(dkey(s.sv)) + ' '}${hm(s.sv)} da yetib kelgan</span>` : ''}</div></div>${edit ? `${!s.out ? `<button class="btn mini" data-act="bossClose" data-w="${wid}" data-d="${date}" data-id="${s.id}">Yopish</button>` : ''}<button class="ibtn" data-act="delShift" data-w="${wid}" data-d="${date}" data-id="${s.id}" aria-label="Smenani o‘chirish">${ic('trash-2')}</button>` : ''}</div>`).join('')}</div>` : gone ? '' : '<p class="mut">Bu kuni kelish belgilanmagan.</p>'}
    ${!edit ? '<p class="mut small">O‘z davomatingizni boshliq o‘zgartiradi.</p>' : `<div class="field"><span>Stavkani o‘zingiz belgilang</span><div class="chips">${['auto', 0, .25, .5, 1, 1.25, 1.5].map(v => `<button class="chip ${v === cur ? 'on' : ''}" data-act="setStavka" data-w="${wid}" data-d="${date}" data-v="${v}">${v === 'auto' ? `Avto (${i.auto})` : v + ' kun'}</button>`).join('')}</div></div>
    ${i.shifts.length && i.hours < 2 && i.stavka > 0 ? `<button class="btn danger" data-act="setStavka" data-w="${wid}" data-d="${date}" data-v="0">2 soatga yetmadi: 0 kun qilish</button>` : ''}
    ${!i.shifts.length && !isOff(date) || excused(date, wid) ? `<button class="btn" data-act="excuse" data-w="${wid}" data-d="${date}">${ic(excused(date, wid) ? 'x' : 'check')}<span>${excused(date, wid) ? 'Ruxsatni bekor qilish' : 'Ruxsat olgan deb belgilash'}</span></button>` : ''}
    ${date <= today() ? `<button class="btn" data-act="newManual" data-w="${wid}" data-d="${date}">${ic('clock-plus')}<span>Vaqtni qo‘lda kiritish</span></button>` : ''}`}`;
  });
}

VIEWS.qolda = el => {
  const rows = [];
  Object.keys(S.attendance || {}).forEach(d => Object.keys(S.attendance[d] || {}).forEach(w => dayInfo(d, w).shifts.filter(s => s.manual).forEach(s => rows.push({ d, w, s }))));
  rows.sort((a, b) => (b.s.ts || 0) - (a.s.ts || 0));
  put(el, `<button class="btn hot big" data-act="newManual">${ic('clock-plus')}<span>Vaqt kiritish</span></button><div class="sec"><h2>Kiritilganlar tarixi</h2></div>
  ${rows.length ? `<div class="card">${rows.slice(0, 80).map(r => `<div class="li">${ava(r.w)}<div class="grow"><div class="t ellip">${esc(nameOf(r.w))}</div><div class="mut small num">${dName(r.d)}, ${hm(r.s.in)}–${r.s.out ? hm(r.s.out) : '?'}</div><div class="mut small">${esc(nameOf(r.s.by))} kiritgan${r.s.note ? ': ' + esc(r.s.note) : ''}</div></div>${isMe(r.w) ? '' : `<button class="ibtn" data-act="delShift" data-w="${r.w}" data-d="${r.d}" data-id="${r.s.id}" aria-label="O‘chirish">${ic('trash-2')}</button>`}</div>`).join('')}</div>` : empty('clock-plus', 'Hali yozuv yo‘q', 'Telefoni o‘chib qolgan ishchining vaqtini shu yerda kiritasiz.')}`);
};

/* to'lov chizig'i: har bir avans alohida bo'lak */
const payBar = (o, css = '') => `<div class="bar${o.total && paid(o) >= o.total ? ' full' : ''}" style="${css}">${pays(o).map(x => `<i style="width:calc(${o.total ? Math.min(100, x.amount / o.total * 100).toFixed(2) : 0}% - 3px)"></i>`).join('')}</div>`;
const orderCard = o => {
  const p = paid(o), late = isLive(o) && o.deadline && o.deadline < today(), [st, c] = STAT[o.status] || STAT.new, left = o.total - p;
  return `<button class="card" data-act="openOrder" data-id="${o.id}"><div class="row between" style="align-items:flex-start"><div class="grow"><h3 class="break">${esc(o.title)}</h3><p class="mut small">${isBoss() ? esc(o.client || '') : esc(o.address || '')}</p></div><span class="tag ${c}">${st}</span></div>
  ${canMoney() ? `${payBar(o, 'margin:14px 0 9px')}<div class="row between small"><span class="mut">Olindi ${money(p)}</span><b class="${left > 0 ? '' : 'ok'}">${left > 0 ? 'Qoldi ' + som(left) : 'To‘liq to‘langan'}</b></div>` : ''}
  <div class="row wrap small mut" style="margin-top:8px;gap:4px 12px">${o.deadline ? `<span class="${late ? 'bad' : ''}">${late ? 'Muddati o‘tdi: ' : 'Muddat: '}${dName(o.deadline)}</span>` : ''}${isBoss() ? `<span>${Object.keys(o.workers || {}).filter(worker).map(w => esc(nameOf(w).split(' ')[0])).join(', ') || 'Ishchi biriktirilmagan'}</span>` : ''}</div></button>`;
};
VIEWS.zakaz = el => {
  const all = orders(), live = all.filter(isLive), done = all.filter(o => !isLive(o)), cur = V.orderTab === 'live' ? live : done, debt = all.filter(o => o.status !== 'cancel').reduce((s, o) => s + Math.max(0, o.total - paid(o)), 0);
  put(el, `${canMoney() && debt ? `<div class="hero"><p class="mut">Mijozlardan olinadigan pul</p>${big(debt)}</div>` : ''}
  <button class="btn hot big" data-act="newOrder">${ic('plus')}<span>Yangi zakaz</span></button>
  <div class="seg"><button class="${V.orderTab === 'live' ? 'on' : ''}" data-act="orderTab" data-v="live">Faol (${live.length})</button><button class="${V.orderTab !== 'live' ? 'on' : ''}" data-act="orderTab" data-v="done">Yopilgan (${done.length})</button></div>
  ${cur.map(orderCard).join('') || (V.orderTab === 'live' ? empty('clipboard-list', 'Faol zakaz yo‘q', 'Yangi zakaz qo‘shsangiz, biriktirilgan ishchilarga xabar boradi.') : empty('clipboard-list', 'Yopilgan zakaz yo‘q', 'Topshirilgan zakazlar shu yerda saqlanadi.'))}
  <div class="card list"><button class="li" data-act="go" data-v="ombor"><span class="tile">${ic('package')}</span><span class="grow t">Ombor: materiallar qoldig‘i</span>${ic('chevron-right')}</button></div>`);
};
const reportCard = (r, withOrder) => `<div class="card">${mediaHtml(r)}<div class="row" style="margin-top:8px">${ava(r.from)}<div class="grow"><b>${esc(nameOf(r.from))}</b><div class="mut small">${dName(dkey(r.ts))}, ${hm(r.ts)}${withOrder && r.orderId && (S.orders || {})[r.orderId] ? ' — ' + esc(S.orders[r.orderId].title) : ''}</div></div>${isBoss() || r.from === U.key ? `<button class="ibtn plain" data-act="delReport" data-id="${r.id}" aria-label="Atchotni o‘chirish">${ic('trash-2')}</button>` : ''}</div>${r.text ? `<p class="break" style="margin-top:8px">${esc(r.text)}</p>` : ''}</div>`;

function orderSheet(id) {
  openDyn(() => ((S.orders || {})[id] || {}).title || '', () => {
    const o = (S.orders || {})[id]; if (!o) return null; o.id = id;
    const reps = list(S.reports).filter(r => r.orderId === id).sort((a, b) => b.ts - a.ts), p = paid(o), ps = pays(o);
    const loc = o.gps || o.address ? `<a class="btn grow" href="${mapUrl(o)}" target="_blank" rel="noopener">${ic('navigation')}<span>Yo‘l ko‘rsatish</span></a>` : '';
    const tel = o.phone ? `<a class="btn grow" href="tel:${esc(o.phone.replace(/[^\d+]/g, ''))}">${ic('phone')}<span>Qo‘ng‘iroq</span></a>` : '';
    const info = `<div class="card">${o.client ? `<div class="kv"><span>Mijoz</span><span>${esc(o.client)}</span></div>` : ''}${o.phone ? `<div class="kv"><span>Telefon</span><span class="num">${esc(o.phone)}</span></div>` : ''}${o.address ? `<div class="kv"><span>Manzil</span><span>${esc(o.address)}</span></div>` : ''}${o.deadline ? `<div class="kv"><span>Muddat</span><span>${dFull(o.deadline)}</span></div>` : ''}${isBoss() ? `<div class="kv"><span>Ishchilar</span><span>${Object.keys(o.workers || {}).filter(worker).map(w => esc(nameOf(w))).join(', ') || 'Yo‘q'}</span></div>` : ''}</div>${o.note ? `<div class="card"><h3>Nima qilish kerak</h3><p class="break">${esc(o.note)}</p></div>` : ''}${loc || tel ? `<div class="row">${loc}${tel}</div>` : ''}`;
    const repHtml = `<div class="sec"><h3>Atchotlar</h3><span class="mut small">${reps.length} ta</span></div>${reps.map(r => reportCard(r)).join('') || '<p class="mut">Hali rasm yoki video yuborilmagan.</p>'}`;
    if (!isBoss()) return `${info}
      <button class="btn hot big" data-act="report" data-id="${id}">${ic('camera')}<span>Rasm yoki video atchot</span></button>
      ${o.status === 'new' ? `<button class="btn big" data-act="orderStatus" data-id="${id}" data-v="progress">Ishni boshladim</button>` : o.status === 'progress' ? `<button class="btn okb big" data-act="orderStatus" data-id="${id}" data-v="ready">${ic('check')}<span>Ish tayyor bo‘ldi</span></button>` : ''}${repHtml}`;
    return `<div class="seg five">${Object.entries(STAT).map(([k, v]) => `<button class="${o.status === k ? 'on' : ''}" data-act="orderStatus" data-id="${id}" data-v="${k}">${v[0]}</button>`).join('')}</div>
      ${canMoney() ? `<div class="card"><div class="stats"><div class="stat"><b>${money(o.total)}</b><span>kelishilgan</span></div><div class="stat"><b class="ok">${money(p)}</b><span>olindi</span></div><div class="stat"><b>${money(o.total - p)}</b><span>qoldi</span></div></div>${payBar(o, 'margin:14px 0 6px')}${ps.map((x, n) => `<div class="li"><div class="grow"><div class="t">${n + 1}-avans: ${som(x.amount)}</div><div class="mut small">${dName(x.date)}${x.note ? ', ' + esc(x.note) : ''}</div></div><button class="ibtn plain" data-act="delPay" data-id="${id}" data-p="${x.id}" aria-label="To‘lovni o‘chirish">${ic('trash-2')}</button></div>`).join('')}<div class="row" style="margin-top:10px"><button class="btn hot grow" data-act="newPay" data-id="${id}">${ic('plus')}<span>Avans olish</span></button><button class="btn grow" data-act="receipt" data-id="${id}">${ic('receipt')}<span>Chek</span></button></div></div>` : ''}
      ${info}${isCrew() && (o.workers || {})[U.key] ? `<button class="btn big" data-act="report" data-id="${id}">${ic('camera')}<span>Rasm yoki video atchot</span></button>` : ''}<div class="row"><button class="btn grow" data-act="editOrder" data-id="${id}">${ic('pencil')}<span>Tahrirlash</span></button><button class="btn danger" data-act="delOrder" data-id="${id}">${ic('trash-2')}<span>O‘chirish</span></button></div>${repHtml}`;
  });
}

function chart7() {
  const days = Array.from({ length: 7 }, (_, i) => addDays(today(), i - 6)), C = list(S.cash);
  const D = days.map(d => { const c = C.filter(x => x.date === d); return { d, i: c.filter(x => x.type === 'kirim').reduce((s, x) => s + x.amount, 0), o: c.filter(x => cashSign(x.type) < 0).reduce((s, x) => s + x.amount, 0) }; });
  const raw = Math.max(...D.map(x => Math.max(x.i, x.o))); if (!raw) return '<p class="mut">Oxirgi 7 kunda kirim-chiqim yo‘q.</p>';
  const p10 = 10 ** Math.floor(Math.log10(raw)), max = [1, 2, 2.5, 5, 10].map(k => k * p10).find(v => v >= raw), H = 120, W = 340, L = 38, cw = (W - L) / 7;
  const sh = n => n >= 1e9 ? +(n / 1e9).toFixed(1) + ' mlrd' : n >= 1e6 ? +(n / 1e6).toFixed(1) + ' mln' : n >= 1e3 ? +(n / 1e3).toFixed(0) + ' ming' : n;
  const bar = (x, v, col) => { const h = v / max * H; if (!v) return ''; const r = Math.min(4, h), y = H - h; return `<path style="fill:${col}" d="M${x} ${H}V${y + r}q0-${r} ${r}-${r}h${12 - 2 * r}q${r} 0 ${r} ${r}V${H}z"/>`; };
  const tip = D[6];
  return `<div class="chart"><div class="legend" style="margin:0 0 12px"><span><i style="background:var(--in)"></i>Kirim</span><span><i style="background:var(--out)"></i>Chiqim</span></div>
  <svg viewBox="0 -8 ${W} ${H + 30}" role="img" aria-label="Oxirgi 7 kun kirim va chiqim">${[0, .5, 1].map(k => `<line x1="${L}" x2="${W}" y1="${H - k * H}" y2="${H - k * H}" class="axis ${k ? '' : 'base'}"/><text x="0" y="${H - k * H + 4}" font-size="10">${k ? sh(max * k).toString().replace(' mln', 'mln').replace(' ming', 'k').replace(' mlrd', 'mlrd') : 0}</text>`).join('')}
  ${D.map((x, n) => { const cx = L + n * cw + cw / 2; return `<rect class="hit ${n === 6 ? 'on' : ''}" x="${L + n * cw}" y="-8" width="${cw}" height="${H + 30}" rx="8" data-act="barTip" data-t="${esc(dName(x.d))}|${x.i}|${x.o}"/><g pointer-events="none">${bar(cx - 13, x.i, 'var(--in)')}${bar(cx + 1, x.o, 'var(--out)')}<text x="${cx}" y="${H + 16}" text-anchor="middle">${WD[(wday(x.d) + 6) % 7]}</text></g>`; }).join('')}</svg>
  <p class="tip" id="barTip">${tipText(dName(tip.d), tip.i, tip.o)}</p></div>
  <details class="tbl"><summary>Jadval ko‘rinishi</summary><table><tr><th>Kun</th><th class="n">Kirim</th><th class="n">Chiqim</th></tr>${D.map(x => `<tr><td>${dName(x.d)}</td><td class="n">${money(x.i)}</td><td class="n">${money(x.o)}</td></tr>`).join('')}</table></details>`;
}
const tipText = (d, i, o) => `<b>${d}</b>: kirim ${som(i)}, chiqim ${som(o)}`;

/* bo'lim tepasidagi katta summa */
const big = (n, cls = '') => `<div class="hero-num ${cls} ${money(n).length > 11 ? 'long' : ''}">${money(n)} <span class="u">so‘m</span></div>`;
const cashRow = c => `<div class="li"><div class="grow"><div class="row" style="gap:8px"><span class="tag ${CASH[c.type][1]}">${CASH[c.type][0]}</span><span class="mut small">${dName(c.date)}</span></div><div class="break" style="margin-top:4px">${esc([c.workerId ? nameOf(c.workerId) : '', c.note].filter(Boolean).join(' — ') || 'Izohsiz')}</div></div><b class="money ${c.type === 'kirim' ? 'ok' : ''}">${cashSign(c.type) > 0 ? '+' : cashSign(c.type) < 0 ? '−' : ''}${money(c.amount)}</b><button class="ibtn plain" data-act="delCash" data-id="${c.id}" aria-label="Amaliyotni o‘chirish">${ic('trash-2')}</button></div>`;
VIEWS.kassa = el => {
  if (!canMoney()) return put(el, empty('lock-keyhole', 'Kassa yopiq', 'Bu bo‘limni boshliq ochib beradi.'));
  const C = list(S.cash).sort((a, b) => b.date.localeCompare(a.date) || b.ts - a.ts), ym = V.kYm, m = C.filter(c => c.date.startsWith(ym)), bal = C.reduce((s, c) => s + cashSign(c.type) * c.amount, 0);
  const sum = f => m.filter(f).reduce((s, c) => s + c.amount, 0);
  const ws = list(S.workers).map(w => ({ w, st: monthStats(w.id, ym) })).filter(x => !x.w.deleted || x.st.days.length || x.st.ops.length).sort((a, b) => a.w.name.localeCompare(b.w.name));
  put(el, `<div class="hero"><p class="mut">Kassada bor pul</p>${big(bal, bal < 0 ? 'bad' : '')}</div><button class="btn hot big" data-act="newCash">${ic('plus')}<span>Kirim, chiqim yoki avans</span></button>
  <div class="card"><h3>Oxirgi 7 kun</h3>${chart7()}</div>
  <div class="card">${monthBar(ym, 'cashMonth')}<div class="stats half" style="margin-top:14px"><div class="stat"><b>${money(sum(c => c.type === 'kirim'))}</b><span>kirim</span></div><div class="stat"><b>${money(sum(c => cashSign(c.type) < 0))}</b><span>chiqim</span></div></div><button class="btn" style="margin-top:14px;width:100%" data-act="excel">${ic('download')}<span>Oylik Excel hisobot</span></button></div>
  <div class="sec"><h2>Ishchilar balansi</h2><span class="mut small">${mName(ym)}</span></div>
  ${ws.length ? `<div class="card list">${ws.map(({ w, st }) => `<button class="li" data-act="payslip" data-w="${w.id}" data-m="${ym}">${ava(w.id)}<div class="grow"><div class="t ellip">${esc(w.name)}</div><div class="mut small">${+st.stavka.toFixed(2)} kun, hisoblandi ${money(st.earned)}</div></div><div class="stv-b ${st.net < 0 ? 'bad' : ''}">${money(st.net)}<small>${st.net < 0 ? 'ortiqcha olgan' : 'qoldiq'}</small></div></button>`).join('')}</div>` : '<p class="mut">Ishchi yo‘q</p>'}
  <div class="sec"><h2>Amaliyotlar</h2><span class="mut small">${m.length} ta</span></div>
  ${m.length ? `<div class="card">${m.slice(0, 150).map(cashRow).join('')}</div>` : empty('wallet', 'Bu oyda amaliyot yo‘q', 'Zakazdan olingan avanslar bu yerga o‘zi tushadi.')}`);
};

VIEWS.menyu = el => {
  const pend = list(S.requests).filter(r => r.status === 'pending').length, low = list(S.materials).filter(m => m.min > 0 && m.qty <= m.min).length;
  const leadN = workersOn().filter(w => isLead(w.id)).length, row = ([v, i, t, sub, b, act]) => `<button class="li" data-act="${act || 'go'}" data-v="${v}"><span class="tile">${ic(i)}</span><span class="grow"><span class="t">${t}</span><br><span class="mut small">${sub}</span></span>${b ? `<b class="badge">${b}</b>` : ''}${ic('chevron-right')}</button>`;
  const M = [
    ...(isCrew() ? [['Mening ishim', [['kalendar', 'calendar-days', 'Kalendarim', 'Ishlagan kunlarim'], ['ishlar', 'hammer', 'Ishlarim', 'Menga berilgan zakazlar'], ['men', 'user', 'Hisobim', 'Avans, zayavka, instrument']]]] : []),
    ['Kuzatuv', [...(isCrew() && canMoney() ? [['kassa', 'wallet', 'Kassa va hisob', 'Kirim, chiqim, oyliklar']] : []), ['kunlar', 'calendar-days', 'Davomat kalendari', 'Kim qaysi kuni kelgani'], ['xarita', 'map', 'Manzil va GPS', S.workplace ? 'Ish joyi belgilangan' : 'Ish joyi belgilanmagan'], ['zayavka', 'inbox', 'Zayavkalar', pend ? 'Javob kutmoqda' : 'Yangisi yo‘q', pend], ['atchot', 'camera', 'Atchotlar', `${list(S.reports).length} ta rasm va video`], ['qolda', 'clock-plus', 'Qo‘lda davomat', 'Vaqt kiritish, tarix']]],
    ['Sex', [['instrument', 'wrench', 'Instrumentlar', `${list(S.tools).length} xil`], ['ombor', 'package', 'Ombor', low ? `<span class="warn">${low} xil material kam qoldi</span>` : `${list(S.materials).length} xil material`]]],
    ['Boshqaruv', [['ishchilar', 'users', 'Ishchilar', `${workersOn().length} kishi`], ...(U.key === 'admin' ? [['', 'badge-check', 'Admin huquqi berish', leadN ? `${leadN} ishchida bor` : 'Hech kimga berilmagan', 0, 'leads']] : []), ['sozlama', 'settings', 'Sozlamalar', U.key === 'admin' ? 'Parol, Telegram bot, zaxira nusxa' : 'Bildirishnoma, zaxira nusxa']]]];
  put(el, `${M.map(([h, R], n) => `<div class="sec" ${n ? '' : 'style="margin-top:0"'}><h2>${h}</h2></div><div class="card list">${R.map(row).join('')}</div>`).join('')}<button class="btn danger" style="margin-top:12px" data-act="logout">${ic('log-out')}<span>Chiqish</span></button>`);
};

/* ---------- xarita ---------- */
let leafP = null, pickM = null, pickPin = null, pickC = null, PK = null;
const leaflet = () => leafP = leafP || new Promise((ok, no) => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.crossOrigin = ''; l.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'; document.head.prepend(l);
  const s = document.createElement('script'); s.crossOrigin = ''; s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'; s.onload = () => ok(window.L); s.onerror = () => { leafP = null; s.remove(); no(); }; document.head.append(s);
});
const tiles = m => { m.attributionControl.setPrefix(false); return L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© OpenStreetMap' }).addTo(m); };
const tone = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();   // xarita uchun style.css dagi rang
const pin = (html, c) => L.divIcon({ className: '', iconSize: [36, 36], iconAnchor: [18, 40], html: `<div class="pin" style="--c:${c}"><span>${html}</span></div>` });
VIEWS.xarita = () => {
  const wp = S.workplace, os = orders().filter(o => isLive(o) && o.gps), ls = Object.entries(S.locations || {}).filter(e => activeWorker(e[0]) && e[1].lat);
  put($('#xaritaTop'), wp ? `<div class="card row"><span class="tile">${ic('map-pin')}</span><div class="grow"><b>${esc(wp.name || 'Asosiy ish joyi')}</b><div class="mut small">Radius ${wp.radius} m</div></div><button class="btn mini" data-act="pickWorkplace">O‘zgartirish</button></div>` : `<div class="card alert"><h3 style="margin-bottom:4px">Ish joyi belgilanmagan</h3><p class="mut" style="margin-bottom:12px">Ishchilar faqat siz belgilagan radius ichida ishga kelganini bosa oladi.</p><button class="btn hot" data-act="pickWorkplace">${ic('map-pin')}<span>Ish joyini belgilash</span></button></div>`);
  put($('#xaritaList'), os.length || ls.length ? `<div class="card list">${ls.map(([w, g]) => { const h = whereIs(w); return `<button class="li" data-act="flyTo" data-lat="${g.lat}" data-lng="${g.lng}">${ava(w)}<div class="grow"><div class="t ellip">${esc(nameOf(w))}</div>${h ? `<div class="job ${h.jobs.length ? '' : 'none'}">${ic('hammer', 's')}<span>${esc(jobText(h))}</span></div>` : ''}<div class="mut small">${h ? '' : 'Ishda emas. '}${dName(dkey(g.ts))}, ${hm(g.ts)} dagi joyi</div></div></button>`; }).join('')}${os.map(o => `<button class="li" data-act="flyTo" data-lat="${o.gps.lat}" data-lng="${o.gps.lng}"><span class="tile">${ic('hammer')}</span><div class="grow"><div class="t ellip">${esc(o.title)}</div><div class="mut small">Zakaz, radius ${o.gps.radius} m</div></div></button>`).join('')}</div>` : '<p class="mut">Zakaz va ishchilarning joylashuvi shu yerda chiqadi.</p>');
  drawMap('liveMap');
};
/* Jonli karta: ishlab turganlar turgan joyi bo'yicha yig'iladi, yorliqda ismi va zakazi. Bosh sahifada (homeMap) kichik, "Manzil va GPS"da (liveMap) katta */
const MAPS = {}; let lookAt = null;         // lookAt: katta karta ochilganda ko'rsatiladigan joy
async function drawMap(id) {
  try { await leaflet(); } catch { if (!MAPS[id]) $('#' + id).innerHTML = '<p class="empty">Xarita yuklanmadi. Internetni tekshiring.</p>'; return; }
  const box = $('#' + id); if (!U || !box.offsetParent) return;
  const home = id === 'homeMap', wp = S.workplace, at = peopleAt(), idle = [];
  if (!home) workersOn().forEach(w => { const l = (S.locations || {})[w.id]; if (!openShift(w.id) && l && l.lat) idle.push([w.id, l]); });
  const M = MAPS[id] = MAPS[id] || (() => {
    box.innerHTML = ''; const m = L.map(id, { zoomControl: false, dragging: !home || !L.Browser.mobile, scrollWheelZoom: !home, zoomSnap: home ? .25 : 1 }).setView(wp ? [wp.lat, wp.lng] : [39.6542, 66.9597], wp ? 15 : 12); tiles(m);
    m.on('moveend', () => spread(m)); return { m, l: L.layerGroup().addTo(m), sig: '', keys: '' };
  })(), { m, l } = M;
  m.invalidateSize();
  const sig = JSON.stringify([at.map(p => [p, p.ppl.map(h => [nameOf(h.w), jobText(h)])]), idle]), keys = JSON.stringify(at.map(p => [p.k, p.lat.toFixed(3), p.lng.toFixed(3)])), look = () => { if (!home && lookAt) { m.setView(lookAt, 17, { animate: false }); lookAt = null; } };
  if (sig === M.sig) return look();
  M.sig = sig; l.clearLayers();
  const b = [], add = (g, x) => { x.addTo(l); b.push([+g.lat, +g.lng]); };
  idle.forEach(([w, g]) => add(g, L.marker([g.lat, g.lng], { icon: pin(esc(nameOf(w).slice(0, 2).toUpperCase()), 'var(--cool)') }).bindPopup(`${esc(nameOf(w))}, ishda emas<br>${dName(dkey(g.ts))}, ${hm(g.ts)}`)));
  at.forEach(p => {
    const n = p.ppl.length, N = p.ppl.map(h => nameOf(h.w).split(' ')[0]), J = new Map(); p.ppl.forEach((h, i) => { const t = p.k === 'sex' || p.out ? jobText(h) : ''; J.set(t, [...(J.get(t) || []), N[i]]); });
    const L = [...J], html = `<div class="spot ${n ? '' : 'none '}full t"><div class="spot-b"><small>${esc(p.name)}${n > 1 ? `, ${n} kishi` : ''}</small>${n ? L.slice(0, 3).map(([t, x]) => `<p><b>${esc(x.slice(0, 3).join(', '))}${x.length > 3 ? ` +${x.length - 3}` : ''}</b>${t ? `<span>${esc(t)}</span>` : ''}</p>`).join('') : '<p>hech kim yo‘q</p>'}${L.length > 3 ? `<small>yana ${L.length - 3} ta zakaz</small>` : ''}</div><div class="spot-b"><b>${n ? `${esc(N.slice(0, 2).join(', '))}${n > 2 ? ` +${n - 2}` : ''}` : esc(p.name)}</b></div><i>${n || ''}</i></div>`;
    if (!p.out) window.L.circle([p.lat, p.lng], { radius: p.radius, color: tone(n ? '--accent' : '--cool'), weight: 1.5, fillOpacity: n ? .12 : .06 }).addTo(l); add(p, window.L.marker([p.lat, p.lng], { zIndexOffset: n ? 1000 : 500, icon: window.L.divIcon({ className: '', iconSize: [0, 0], html }) }).on('click', () => m.setView([p.lat, p.lng], Math.max(17, m.getZoom()))));
  });
  if (keys !== M.keys && b.length) { M.keys = keys; m.fitBounds(b, { padding: [54, 52], maxZoom: 16, animate: false }); }
  look(); spread(m);
}
/* yorliqlar ustma-ust tushmasin: har biri nuqta atrofidagi bo'sh joyga qo'yiladi. Zakaz nomi sig'masa faqat ismlar, u ham sig'masa odam soni qoladi (bossa yaqinlashadi) */
function spread(m) {
  const box = m.getContainer(), M = box.getBoundingClientRect(), E = $$('.spot', box).slice(0, 40), GAP = 11; if (!E.length || !M.width) return;
  const hit = (a, b) => a.l < b.r + 3 && b.l < a.r + 3 && a.t < b.b + 3 && b.t < a.b + 3, P = E.map(e => { const p = e.getBoundingClientRect(); return { l: p.left - 6, r: p.left + 6, t: p.top - 6, b: p.top + 6 }; });
  const none = E.map(e => e.classList.contains('none')), C = E.map((e, n) => ['full', 'name'].flatMap((size, z) => {
    const x = P[n].l + 6, y = P[n].t + 6, w = e.children[z].offsetWidth, h = e.children[z].offsetHeight, s = w / 2 - 17;
    return [['t', 0], ['b', 0], ['r'], ['l'], ...[s / 2, -s / 2, s, -s].flatMap(v => [['t', v], ['b', v]])].map(([d, dx = 0], k) => {
      const l = d === 'r' ? x + GAP : d === 'l' ? x - GAP - w : x - w / 2 + dx, t = d === 't' ? y - GAP - h : d === 'b' ? y + GAP : y - h / 2, q = { d, dx, size, l, t, r: l + w, b: t + h };
      q.cost = z * .4 + k * .01 + P.reduce((a, p, i) => a + (i !== n && hit(q, p) ? .7 : 0), 0) + (l < M.left + 4 || t < M.top + 4 || q.r > M.right - 4 || q.b > M.bottom - 4 ? 2 : 0); return q;
    });
  }).filter(q => q.cost < 1).concat({ size: 'mini', cost: 1 }).map(q => none[n] ? { ...q, cost: q.cost / 3 } : q).sort((a, b) => a.cost - b.cost));
  let best = null, left = 20000;           // joylashuvlarni ko'rib chiqib, eng ko'p yorliq sig'adiganini oladi
  (function next(n, sum, L) {
    if (best && (sum >= best.sum || left-- < 0)) return;
    if (n === C.length) { best = { sum, L }; return; }
    C[n].forEach(q => { if (q.size === 'mini' || !L.some(o => o.size !== 'mini' && hit(o, q))) next(n + 1, sum + q.cost, [...L, q]); });
  })(0, 0, []);
  E.forEach((e, n) => { const q = best.L[n]; e.className = `spot ${none[n] ? 'none ' : ''}${q.size} ${q.d || 't'}`; e.style.setProperty('--dx', (q.dx || 0) + 'px'); });
}
async function openPicker(opt) {
  PK = { ...opt, g: opt.g ? { ...opt.g } : null };
  $('#pickerTitle').textContent = opt.title; $('#pickerNameField').hidden = !opt.named; $('#pickerName').value = opt.name || '';
  $('#pickerRadius').value = PK.g?.radius || 150; $('#radiusText').textContent = $('#pickerRadius').value + ' m';
  openSheet('sh-picker');
  try { await leaflet(); } catch { toast('Xarita yuklanmadi. “Hozir turgan joyim” tugmasini ishlating.', 'err'); return; }
  const c = PK.g || S.workplace || { lat: 39.6542, lng: 66.9597 };
  if (!pickM) { pickM = L.map('pickMap', { zoomControl: false }); tiles(pickM); pickM.on('click', e => setPick(e.latlng.lat, e.latlng.lng)); }
  pickM.setView([c.lat, c.lng], PK.g || S.workplace ? 16 : 12); setTimeout(() => pickM.invalidateSize(), 60);
  if (pickPin) { pickPin.remove(); pickC.remove(); pickPin = pickC = null; }
  if (PK.g) setTimeout(() => PK.g && setPick(PK.g.lat, PK.g.lng, true), 90);
}
function setPick(lat, lng, fly) {
  PK.g = { lat: +lat.toFixed(6), lng: +lng.toFixed(6) };
  if (!pickM) return;
  const r = +$('#pickerRadius').value;
  if (!pickPin) { pickPin = L.marker([lat, lng], { draggable: true, icon: pin('<svg class="ic"><use href="#i-map-pin"/></svg>', 'var(--accent)') }).addTo(pickM); pickPin.on('drag', e => pickC.setLatLng(e.latlng)); pickPin.on('dragend', e => { const p = e.target.getLatLng(); setPick(p.lat, p.lng); }); pickC = L.circle([lat, lng], { radius: r, color: tone('--accent'), weight: 2, fillOpacity: .14 }).addTo(pickM); }
  pickPin.setLatLng([lat, lng]); pickC.setLatLng([lat, lng]); if (fly) pickM.fitBounds(pickC.getBounds(), { padding: [14, 14], maxZoom: 18 });
}
$('#pickerRadius').addEventListener('input', e => { $('#radiusText').textContent = e.target.value + ' m'; if (pickC) { pickC.setRadius(+e.target.value); pickM.fitBounds(pickC.getBounds(), { padding: [14, 14], maxZoom: 18 }); } });
$('#mapSearch').addEventListener('submit', async e => {
  e.preventDefault(); const q = e.target.q.value.trim(); if (!q) return;
  try { const r = await (await http('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(q))).json(); r[0] ? setPick(+r[0].lat, +r[0].lon, true) : toast('Bunday manzil topilmadi', 'err'); } catch { toast('Qidiruv ishlamadi, xaritadan belgilang', 'err'); }
});

VIEWS.zayavka = el => {
  const R = list(S.requests).sort((a, b) => b.ts - a.ts), pend = R.filter(r => r.status === 'pending'), cur = V.reqTab === 'pending' ? pend : R.filter(r => r.status !== 'pending');
  const N = myNotes().slice(0, 40);
  put(el, `<div class="seg fit"><button class="${V.reqTab === 'pending' ? 'on' : ''}" data-act="reqTab" data-v="pending">Yangi (${pend.length})</button><button class="${V.reqTab === 'done' ? 'on' : ''}" data-act="reqTab" data-v="done">Javob berilgan</button><button class="${V.reqTab === 'notes' ? 'on' : ''}" data-act="reqTab" data-v="notes">Keldi-ketdi</button></div>
  ${V.reqTab === 'notes' ? (N.length ? notesHtml(N) : empty('bell', 'Bildirishnoma yo‘q', 'Ishchilar kelib-ketganda shu yerda yoziladi.')) :
    cur.map(r => `<div class="card"><div class="row">${ava(r.workerId)}<div class="grow"><b>${esc(nameOf(r.workerId))}</b><div class="mut small">${dName(dkey(r.ts))}, ${hm(r.ts)}</div></div><span class="tag ${r.status === 'ok' ? 'g' : r.status === 'no' ? 'r' : 'o'}">${r.status === 'ok' ? 'Tasdiqlandi' : r.status === 'no' ? 'Rad etildi' : REQ[r.type]}</span></div>${r.type === 'avans' ? `<div style="margin-top:14px">${big(r.amount, 'long')}</div>` : ''}${r.type === 'ruxsat' && r.date ? `<p style="margin-top:10px"><b>${dFull(r.date)}</b></p>` : ''}${r.text ? `<p class="break" style="margin-top:8px">${esc(r.text)}</p>` : ''}${r.status === 'pending' && isMe(r.workerId) ? '<p class="mut small" style="margin-top:10px">O‘z zayavkangizga boshliq javob beradi.</p>' : r.status === 'pending' ? `<div class="row" style="margin-top:12px"><button class="btn danger grow" data-act="decide" data-id="${r.id}" data-v="no">Rad etish</button><button class="btn okb grow" data-act="decide" data-id="${r.id}" data-v="ok">${ic('check')}<span>Tasdiqlash</span></button></div>` : ''}</div>`).join('') || empty('inbox', V.reqTab === 'pending' ? 'Yangi zayavka yo‘q' : 'Hali javob berilmagan', 'Ishchi avans yoki ruxsat so‘rasa, shu yerda chiqadi.')}`);
};
const noteRow = n => `<div class="li note"><button class="row grow" data-act="noteGo" data-v="${esc(n.view)}">${ava(n.from)}<span class="grow"><span class="break">${esc(noteText(n))}</span><br><span class="mut small">${dkey(n.ts) === today() ? 'Bugun' : dName(dkey(n.ts))}, ${hm(n.ts)}</span></span></button><button class="ibtn plain" data-act="delNote" data-id="${n.id}" aria-label="Xabarni o‘chirish">${ic('trash-2')}</button></div>`;
const notesHtml = N => `<div class="card list" style="--in-l:68px">${N.map(noteRow).join('')}</div><button class="btn danger" data-act="clearNotes">${ic('trash-2')}<span>Hammasini o‘chirish</span></button>`;
VIEWS.atchot = el => { const R = list(S.reports).sort((a, b) => b.ts - a.ts).slice(0, 60); put(el, R.map(r => reportCard(r, true)).join('') || empty('camera', 'Hali atchot yo‘q', 'Ishchilar yuborgan rasm va videolar shu yerda yig‘iladi.')); };

const free = t => t.qty - vals(t.holders).reduce((s, h) => s + h.qty, 0);
VIEWS.instrument = el => {
  const T = list(S.tools).sort((a, b) => a.name.localeCompare(b.name));
  put(el, `<button class="btn hot big" data-act="newTool">${ic('plus')}<span>Instrument qo‘shish</span></button>
  ${T.map(t => { const f = free(t), H = Object.entries(t.holders || {}).filter(e => e[1] && e[1].qty > 0); return `<div class="card"><div class="row"><div class="grow"><h3 class="break">${esc(t.name)}</h3><p class="mut small">${t.code ? esc(t.code) + ', ' : ''}jami ${t.qty} ta</p></div><div class="stv-b ${f ? '' : 'bad'}">${f} ta<small>omborda</small></div></div>${H.map(([w, h]) => `<div class="li">${ava(w)}<div class="grow"><div class="t ellip">${esc(nameOf(w))}</div><div class="mut small">${h.qty} ta, ${dName(dkey(h.ts))} dan beri</div></div><button class="btn mini" data-act="toolBack" data-id="${t.id}" data-w="${w}">Qaytardi</button></div>`).join('')}<div class="row" style="margin-top:12px"><button class="btn grow" data-act="giveTool" data-id="${t.id}" ${f ? '' : 'disabled'}>${ic('hand-coins')}<span>Ishchiga berish</span></button><button class="ibtn" data-act="editTool" data-id="${t.id}" aria-label="Tahrirlash">${ic('pencil')}</button><button class="ibtn" data-act="delTool" data-id="${t.id}" aria-label="O‘chirish">${ic('trash-2')}</button></div></div>`; }).join('') || empty('wrench', 'Instrument kiritilmagan', 'Qo‘shing va kimga nechta berganingizni belgilab boring.')}`);
};
VIEWS.ombor = el => {
  const M = list(S.materials).sort((a, b) => a.name.localeCompare(b.name));
  put(el, `<button class="btn hot big" data-act="newMaterial">${ic('plus')}<span>Material qo‘shish</span></button>${M.length ? `<div class="card">${M.map(m => { const low = m.min > 0 && m.qty <= m.min; return `<div class="li"><button class="grow" style="text-align:left" data-act="editMaterial" data-id="${m.id}"><div class="t break">${esc(m.name)}</div><div class="small ${low ? 'warn' : 'mut'}">${low ? 'Kam qoldi, olish kerak' : 'Bosib tahrirlang'}</div></button><div class="step"><button class="ibtn" data-act="stock" data-id="${m.id}" data-n="-1" aria-label="Kamaytirish">${ic('minus')}</button><b>${+(+m.qty).toFixed(2)}<small>${esc(m.unit)}</small></b><button class="ibtn" data-act="stock" data-id="${m.id}" data-n="1" aria-label="Ko‘paytirish">${ic('plus')}</button></div></div>`; }).join('')}</div>` : empty('package', 'Ombor bo‘sh', 'Profil, list, elektrod kabi materiallarni qo‘shing.')}`);
};
VIEWS.ishchilar = el => {
  put(el, `<button class="btn hot big" data-act="newWorker">${ic('plus')}<span>Yangi ishchi</span></button>${workersOn().map(w => `<div class="card"><div class="row">${ava(w.id)}<div class="grow"><b class="ellip" style="display:block">${esc(w.name)}</b><div class="mut small">${esc(w.position || 'Ishchi')}</div></div>${isLead(w.id) ? '<span class="tag o">Admin</span>' : ''}${w.phone ? `<a class="ibtn" href="tel:${esc(w.phone.replace(/[^\d+]/g, ''))}" aria-label="Qo‘ng‘iroq">${ic('phone')}</a>` : ''}</div><div style="margin-top:8px"><div class="kv"><span>Login / parol</span><span class="break">${isCrew() && isLead(w.id) && !isMe(w.id) ? 'Boshliqda' : w.login ? `${esc(w.login)} / ${esc(w.pass)}` : '<span class="warn">Berilmagan, “Tahrirlash”ni bosing</span>'}</span></div>${canMoney() ? `<div class="kv"><span>Oylik</span><span>${som(salaryAt(w, today()))}</span></div>${isMe(w.id) ? '' : `<div class="kv"><span>1 kun (shu oyda)</span><span>${som(rateAt(w, today()))}</span></div>`}` : ''}${w.card ? `<div class="kv"><span>Karta</span><span class="num">${esc(w.card)}</span></div>` : ''}</div>${isCrew() && isLead(w.id) && !isMe(w.id) ? '' : `<div class="row" style="margin-top:10px"><button class="btn grow" data-act="editWorker" data-id="${w.id}">${ic('pencil')}<span>Tahrirlash</span></button><button class="ibtn" data-act="showCreds" data-id="${w.id}" aria-label="Loginni yuborish">${ic('share-2')}</button>${isMe(w.id) ? '' : `<button class="ibtn" data-act="delWorker" data-id="${w.id}" aria-label="Ishchini o‘chirish">${ic('trash-2')}</button>`}</div>`}</div>`).join('') || empty('users', 'Ishchi yo‘q', 'Ishchi qo‘shing, login va paroli tayyor bo‘ladi.')}`);
};

/* admin huquqi berish: boshliq belgilagan ishchida boshqaruv oynalari ochiladi */
const tgl = (on, act, id, t, sub) => `<button class="switch li" role="switch" aria-checked="${on}" data-act="${act}" data-id="${id}">${id ? ava(id) : ''}<span><b>${t}</b><small>${sub}</small></span><i></i></button>`;
const leadsHtml = () => `<p class="mut">Yoqilgan ishchi davomat, zakaz, zayavka, ombor va ishchilarni siz kabi boshqaradi. O‘z davomati va zayavkasini o‘zi o‘zgartira olmaydi.</p>
  ${workersOn().length ? `<div class="card list" style="--in-l:68px">${workersOn().map(w => tgl(isLead(w.id), 'lead', w.id, esc(w.name), esc(w.position || 'Ishchi'))).join('')}</div>` : '<p class="mut">Avval ishchi qo‘shing.</p>'}
  <div class="card">${tgl(cfg('prorabKassa'), 'leadKassa', '', 'Kassani ham ko‘rsin', 'Pul bo‘limi, zakaz summalari va hamma ishchilarning oyligi')}</div>`;

function fillSettings() {
  const f = $('#authForm'), a = S.auth || {}, adm = U.role === 'admin';
  for (const k in a) if (f[k]) f[k].value = a[k];
  f.hidden = $('#rulesCard').hidden = !adm; $('.form-err', f).hidden = true;
  $$('[data-set]').forEach(i => { i.checked = !!cfg(i.dataset.set); });
}
const deviceHtml = () => {
  const np = 'Notification' in window ? Notification.permission : 'none', inst = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  return `<div class="card stack"><h3>Shu telefon</h3>${np === 'granted' ? '<p class="ok">Bildirishnomalar yoqilgan</p>' : np === 'denied' ? '<p class="warn">Bildirishnomalar telefon sozlamasida taqiqlangan</p>' : np === 'default' ? `<button class="btn" data-act="askNotif">${ic('bell')}<span>Bildirishnomalarni yoqish</span></button>` : ''}${inst ? '' : `<button class="btn" data-act="install">${ic('smartphone')}<span>Telefonga o‘rnatish</span></button>`}<button class="btn" data-act="refresh">${ic('refresh-cw')}<span>Ma’lumotni yangilash</span></button></div>`;
};
function shieldBanner() { const b = $('#banner'); if (!U || U.role !== 'admin') return; b.hidden = shield !== 'open'; if (!b.hidden) b.innerHTML = '<p>Baza himoyasi o‘chiq. Ilovani qilib bergan odamga ayting.</p>'; }
/* sinov yozuvlarini tozalash: faqat boshliqda, faqat boshida ko'rinadi. Bir marta bosilgach yoki 45 kundan keyin yo'qoladi */
const trial = () => U.role === 'admin' && synced && !cfg('live') && !Object.keys(S.attendance || {}).some(d => d < addDays(today(), -45));
const freshHtml = () => `<form id="freshForm" class="stack" novalidate><p>Nimalar o‘chirilsin?</p><div class="card">${[['att', 'Davomat va zayavkalar', 'Bugungi keldi-ketdi qoladi'], ['chat', 'Chat, atchot va xabarlar', 'Rasm va videolar ham'], ['money', 'Zakazlar va kassa', 'Avans, oylik, mijoz to‘lovlari']].map(([n, t, x]) => `<label class="switch"><span><b>${t}</b><small>${x}</small></span><input type="checkbox" name="${n}" checked><i></i></label>`).join('')}</div><p class="form-err" hidden></p><button class="btn hot big" type="submit"><span>Davom etish</span></button></form>`;
function freshPatch(k) {
  const p = { 'pub/settings/live': today() }, B = R.boss || {}, M = R.money || {}, all = (path, o) => { for (const id in o) p[`${path}/${id}`] = null; };
  if (k.att) for (const w in R.own) { for (const c of ['att', 'plans']) for (const d in R.own[w][c]) if (d < today()) p[`own/${w}/${c}/${d}`] = null; if (R.own[w].req) p[`own/${w}/req`] = null; }
  if (k.chat) { for (const id in S.reports) p['pub/reports/' + id] = null; all('pub/group', (R.pub || {}).group); all('boss/notes', B.notes); all('boss/dm', B.dm); for (const w in R.own) if (R.own[w].dmp) p[`own/${w}/dmp`] = null; for (const w in R.priv) for (const c of ['dma', 'notes']) if (R.priv[w][c]) p[`priv/${w}/${c}`] = null; }
  if (k.money) { all('boss/orders', B.orders); all('money/orders', M.orders); all('money/cash', M.cash); for (const w in R.priv) for (const c of ['ops', 'jobs']) if (R.priv[w][c]) p[`priv/${w}/${c}`] = null; }
  return p;
}
/* nusxa: butun baza (login-parollarsiz) bazaning boshliqqa ochiq alohida joyiga yoziladi */
const keepCopy = async name => (await db('samrafBackup/' + name, { method: 'PUT', body: JSON.stringify({ d: today(), ts: now(), data: { ...omit(R, ['roles', 'adm']), boss: omit(R.boss, ['creds']) } }) }, 90000)).ok;
VIEWS.sozlama = () => put($('#deviceCard'), `<div class="stack">${deviceHtml()}<div class="card stack"><h3>Ma’lumotlar</h3><p class="${syncState === 'on' ? 'ok' : syncState === 'busy' ? 'mut' : 'warn'}">${syncState === 'on' ? 'Hamma telefonlar bilan ulangan' : syncState === 'busy' ? 'Yangilanmoqda' : SYNC_ERR[syncState]}</p><button class="btn" data-act="backup">${ic('database')}<span>Zaxira nusxani yuklab olish</span></button>${U.role === 'admin' ? `<div class="kv"><span>Rasm va videolar</span><span>${mediaMb()} / 1000 MB</span></div><button class="btn" data-act="cleanMedia">${ic('trash-2')}<span>30 kundan eski media fayllarni tozalash</span></button>` : ''}${U.role === 'admin' && localStorage.getItem('sr_workers_v4') ? `<button class="btn" data-act="importOld">${ic('download')}<span>Eski ilovadagi ma’lumotni ko‘chirish</span></button>` : ''}</div>${trial() ? `<div class="card stack"><h3>Haqiqiy ishni boshlash</h3><p class="mut">Sinab ko‘rganda yozilgan davomat, chat va boshqa yozuvlarni o‘chirib, ilovani toza holatda boshlaysiz. Ishchilar, login-parollar, ish joyi, instrument va ombor joyida qoladi.</p><button class="btn" data-act="fresh">${ic('flame')}<span>Toza boshlash</span></button></div>` : ''}<button class="btn danger" data-act="logout">${ic('log-out')}<span>Chiqish</span></button></div>`);

/* ---------- Telegram ----------
   Keldi-ketdi xabarini ishchining o'z telefoni yuboradi. Bot tokeni bazada, pub/settings/tg da: uni bu ochiq repoga yozmang */
const LS_TG = 'samraf_davomat_tg_v1'; let tgq = lsGet(LS_TG, []), tgBusy = false;
function tg(text) { if (!cfg('tg')) return; tgq.push({ t: Date.now(), text }); lsSet(LS_TG, tgq); tgFlush(); }
async function tgSend(g, text) {             // '' yuborildi, 'off' keyinroq qayta urinish kerak, boshqasi rad javobi
  try { const r = await http(`https://api.telegram.org/bot${g.token}/sendMessage`, { method: 'POST', keepalive: true, body: new URLSearchParams({ chat_id: g.chat, text }) }, 20000); return r.ok ? '' : r.status === 429 || r.status >= 500 ? 'off' : String(r.status); } catch { return 'off'; }
}
async function tgFlush() {                   // internet yo'q paytdagi xabarlar navbatda turadi, bir kundan eskisi tashlanadi
  if (tgBusy || !tgq.length) return; tgBusy = true;
  try { while (tgq.length && cfg('tg')) { const m = tgq[0]; if (Date.now() - m.t < 864e5 && await tgSend(cfg('tg'), m.text) === 'off') break; tgq.shift(); lsSet(LS_TG, tgq); } } finally { tgBusy = false; }
}
/* ulash: boshliq …/?ulash=1#tg=<kalit> havolasini bir marta ochadi. ?ulash sahifani to'liq qayta yuklatadi: aks holda ochiq turgan eski oyna havolani sezmaydi */
const LS_TGKEY = 'samraf_davomat_tg_kalit', tgFind = t => { const k = /\d{6,}:[\w-]{35}/.exec(t), c = k && /-\d{6,}/.exec(t.replace(k[0], ' ')); return c ? { token: k[0], chat: c[0] } : null; };
const tgParse = t => { t = String(t || '').trim(); try { t = decodeURIComponent(t); } catch { /* o'zicha */ } const b = t.split('#tg=').pop(); try { return tgFind(b) || tgFind(atob(b.replace(/-/g, '+').replace(/_/g, '/'))); } catch { return null; } };
let tgLost = false;                          // havola ochildi, lekin kalit yo'lda tushib qoldi
function tgHash() {
  const h = /^#tg=/.test(location.hash); if (!h && !/[?&]ulash/.test(location.search)) return;
  const g = h && tgParse(location.hash), e = $('#loginHint'); tgLost = !g; if (g) lsSet(LS_TGKEY, { ...g, t: Date.now() }); history.replaceState(null, '', location.pathname); tgSaid = ''; e.textContent = 'Telegramni ulash uchun boshliq logini bilan kiring.'; e.className = 'warn hint';
}
let tgSaid = ''; tgHash(); addEventListener('hashchange', tgHash);
const TG_ERR = { off: 'Telegram bilan bog‘lanib bo‘lmadi. Internetni tekshirib, qayta bosing.', 400: 'Bot kanalga yoza olmayapti. Bot kanalda administrator ekanini tekshiring.', 403: 'Bot kanalga yoza olmayapti. Bot kanalda administrator ekanini tekshiring.', 401: 'Bot kaliti noto‘g‘ri yoki almashtirilgan.', 404: 'Bot kaliti noto‘g‘ri yoki almashtirilgan.' };
async function tgLink() {
  if (!U || !synced) return; if (tgLost && U.role === 'admin') { tgLost = false; return tgAsk(); }
  const g = lsGet(LS_TGKEY, null); if (!g || tgSaid === U.key) return; tgSaid = U.key;
  if (Date.now() - g.t > 864e5) return localStorage.removeItem(LS_TGKEY);
  if (U.role !== 'admin') return tgSay('Telegram ulanmadi', 'Bu yerda ilovaga ishchi kirgan. Chiqib, boshliq logini bilan kiring, shunda o‘zi ulanadi.');
  const e = await tgSend(g, 'SamRaf Davomat ulandi. Ishchilarning keldi-ketdisi shu yerga yoziladi.'); if (e) return tgSay('Telegram ulanmadi', TG_ERR[e] || 'Telegram qabul qilmadi: ' + e, 1);
  commit({ 'settings/tg': { token: g.token, chat: g.chat } }); localStorage.removeItem(LS_TGKEY); chime('ok'); tgSay('Telegram ulandi', 'Kanalingizga xabar yuborildi. Endi keldi-ketdi o‘sha yerga o‘zi yoziladi.');
}
const tgAsk = () => openDyn('Telegramni ulash', () => `<form id="tgForm" class="stack" novalidate><p>Havola to‘liq ochilmadi. Uni nusxalab, shu yerga qo‘ying.</p><label class="field"><span>Havola</span><textarea name="key" rows="3" autocapitalize="none" autocomplete="off" spellcheck="false"></textarea></label><p class="form-err" hidden></p><button class="btn hot big" type="submit"><span>Ulash</span></button></form>`);
const tgSay = (title, text, again) => openDyn(title, () => `<div class="stack"><p>${text}</p>${again ? `<button class="btn hot big" data-act="tgAgain">${ic('refresh-cw')}<span>Qayta urinish</span></button>` : ''}</div>`);
/* 08:00 da kelmaganlar: ish boshlangach ilovasi ochiq turgan birinchi telefon yozadi ('sent' belgisi), qolganlari jim */
const putMark = async (d, w) => { const [k, v] = Object.entries(mark(d, w, 1, U.key))[0]; return (await db('samrafData/' + k, { method: 'PUT', body: JSON.stringify(v) })).ok; };
function markMe() {                          // kelgan ishchi belgisini qo'yadi; yozuvning o'ziga qo'shilmaydi, chunki belgi bor bo'lsa baza butun yozuvni rad etadi
  const d = today(), k = d + U.key; if (!isCrew() || local.mark === k || !synced || syncState !== 'on' || outbox.length || ((S.day || {})[d] || {})[U.key] || !dayInfo(d, U.key).shifts.length) return;
  local.mark = k; lsSet(LS_LOCAL, local); putMark(d, U.key).catch(() => { local.mark = ''; });
}
async function tgAbsent() {
  const d = today(), s = at(d, cfg('workStart')), t = now(), K = (S.day || {})[d] || {}; if (!cfg('tg') || !synced || syncState !== 'on' || outbox.length || local.abs === d || K.sent || isOff(d) || t < s + 6e4 + (U.role === 'admin' ? 15e3 : isBoss() ? 8e3 : 0) || t > s + 4 * 36e5) return;
  local.abs = d; lsSet(LS_LOCAL, local); const L = isBoss() ? absent() : workersOn().filter(w => !K[w.id] && d >= since(w));
  if (!L.length) return; let ok = false; try { ok = await putMark(d, 'sent'); } catch { local.abs = ''; }
  if (ok) tg(`❗️ Soat ${t < s + 3e5 ? cfg('workStart') + ' da' : hm(t) + ' gacha'} ishga kelmadi (${L.length} kishi):\n${L.map(w => '• ' + w.name).join('\n')}`);
}

/* ---------- chek va vedomost ---------- */
let paperText = '', paperName = '';
function openPaper(title, html, text, extra = '') {
  $('#paperTitle').textContent = title; paperText = text; paperName = title;
  $('#paper').innerHTML = `<h3>SAMRAF</h3><p class="mut">Loft mebel va metall konstruksiya</p>${html}`;
  $('#paperFoot').innerHTML = `<button class="btn grow" data-act="paperPrint">${ic('printer')}<span>Chop etish</span></button><button class="btn grow" data-act="paperShare">${ic('share-2')}<span>Yuborish</span></button>${extra}`;
  openSheet('sh-paper');
}
function receipt(id) {
  const o = S.orders[id], ps = pays(o), p = paid(o), kv = (a, b, c = '') => `<div class="kv ${c}"><span>${a}</span><span>${b}</span></div>`;
  openPaper('Chek', `<div style="margin-top:14px">${kv('Sana', dFull(today()))}${kv('Zakaz', esc(o.title))}${kv('Mijoz', esc(o.client))}${o.phone ? kv('Telefon', esc(o.phone)) : ''}${o.address ? kv('Manzil', esc(o.address)) : ''}${kv('Kelishilgan summa', som(o.total))}${ps.map((x, i) => kv(`${i + 1}-avans, ${dName(x.date)}`, som(x.amount))).join('')}${kv('Jami olindi', som(p))}${kv('Qoldi', som(o.total - p), 'tot')}</div><div class="sign"><span>Qabul qildi</span><span>Mijoz</span></div>`,
    `SAMRAF loft mebel\nZakaz: ${o.title}\nMijoz: ${o.client}\nKelishilgan: ${money(o.total)} so‘m\n${ps.map((x, i) => `${i + 1}-avans (${dName(x.date)}): ${money(x.amount)} so‘m`).join('\n')}\nQoldi: ${money(o.total - p)} so‘m`);
}
function payslip(wid, ym) {
  const w = worker(wid), st = monthStats(wid, ym), kv = (a, b, c = '') => `<div class="kv ${c}"><span>${a}</span><span>${b}</span></div>`;
  openPaper('Vedomost', `<p style="margin-top:12px"><b style="font-size:17px">${esc(w.name)}</b><br><span class="mut">${esc(w.position || 'Ishchi')}, ${mName(ym)}</span></p>
  <table style="margin-top:12px"><tr><th>Kun</th><th>Vaqt</th><th class="n">Soat</th><th class="n">Stavka</th></tr>${st.days.map(d => `<tr><td>${+d.date.slice(8)} ${WD[(wday(d.date) + 6) % 7]}</td><td>${shiftText(d) || 'qo‘lda'}</td><td class="n">${d.hours.toFixed(1)}</td><td class="n">${d.stavka}</td></tr>`).join('') || '<tr><td colspan="4">Bu oyda ish kuni yo‘q</td></tr>'}</table>
  <div style="margin-top:12px">${kv('Oylik maosh', som(salaryAt(w, ym + '-31')))}${kv('Oydagi ish kunlari', workdays(ym))}${kv('Ishladi', `${+st.stavka.toFixed(2)} kun (${st.hours.toFixed(1)} soat)`)}${st.miss ? kv('Kelmagan kunlari', st.miss) : ''}${kv('Hisoblandi', som(st.earned))}${kv('Bonus', '+ ' + som(st.bonus))}${kv('Jarima', '− ' + som(st.jarima))}${kv('Avans', '− ' + som(st.avans))}${st.oylik ? kv('Berilgan oylik', '− ' + som(st.oylik)) : ''}${kv(st.net < 0 ? 'Ortiqcha olgan' : 'Qo‘lga beriladi', som(Math.abs(st.net)), 'tot')}</div><div class="sign"><span>Boshliq</span><span>${esc(w.name)}</span></div>`,
    `SAMRAF — vedomost, ${mName(ym)}\n${w.name}\nIshladi: ${+st.stavka.toFixed(2)} kun (${st.hours.toFixed(1)} soat)\nHisoblandi: ${money(st.earned)} so‘m\nBonus: ${money(st.bonus)}\nJarima: ${money(st.jarima)}\nAvans: ${money(st.avans)}${st.oylik ? `\nBerilgan oylik: ${money(st.oylik)}` : ''}\nQoldiq: ${money(st.net)} so‘m`,
    isBoss() && canMoney() && st.net > 0 ? `<button class="btn hot grow" data-act="paySalary" data-w="${wid}" data-m="${ym}">To‘lash</button>` : '');
}
async function saveFile(name, body, type) {
  const blob = new Blob([body], { type }), f = new File([blob], name, { type });
  if (navigator.standalone && navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f] }); } catch { /* bekor qilindi */ } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
}
/* ---------- Excel hisobot (.xlsx) ----------
   Kutubxonasiz: xlsx bu siqilmagan zip ichidagi XML fayllar */
const CRC = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
const crc32 = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function zip(files) {
  const E = new TextEncoder(), out = [], dir = []; let off = 0;
  const head = (sig, a) => { const v = new DataView(new ArrayBuffer(4 + a.reduce((n, [z]) => n + z, 0))); v.setUint32(0, sig, true); let o = 4; for (const [z, x] of a) { z === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += z; } return new Uint8Array(v.buffer); };
  for (const [name, text] of files) {
    const n = E.encode(name), b = E.encode(text), c = crc32(b), m = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x5C21], [4, c], [4, b.length], [4, b.length], [2, n.length], [2, 0]];
    dir.push(head(0x02014b50, [[2, 20], ...m, [2, 0], [2, 0], [2, 0], [4, 0], [4, off]]), n); const h = head(0x04034b50, m); out.push(h, n, b); off += h.length + n.length + b.length;
  }
  const z = dir.reduce((a, b) => a + b.length, 0); return new Blob([...out, ...dir, head(0x06054b50, [[2, 0], [2, 0], [2, files.length], [2, files.length], [4, z], [4, off], [2, 0]])]);
}
const xcol = n => { let r = ''; for (n++; n; n = (n - 1) / 26 | 0) r = String.fromCharCode(65 + (n - 1) % 26) + r; return r; };
const xref = (r, c) => xcol(c) + (r + 1);
/* uslublar: [shrift, fon, chiziq, tekislash, son ko'rinishi] */
const XF = (() => {
  const S = {}, L = [], add = (k, ...v) => { S[k] = L.push(v); }, NUM = 3, DEC = 164, SOM = 165;
  add('title', 1, 2, 0, 'l'); add('sub', 2, 2, 0, 'l'); add('head', 3, 2, 1, 'cw'); add('note', 7, 0, 0, 'lw');
  for (const z of ['', 'z']) { const f = z ? 3 : 0; add('t' + z, 0, f, 1, 'l'); add('b' + z, 4, f, 1, 'l'); add('c' + z, 0, f, 1, 'c'); add('n' + z, 0, f, 1, 'r', NUM); add('d' + z, 0, f, 1, 'r', DEC); add('s' + z, 0, f, 1, 'r', SOM); add('g' + z, 5, f, 1, 'r', SOM); add('r' + z, 6, f, 1, 'r', SOM); add('w' + z, 8, f, 1, 'c', NUM); }
  add('net', 4, 4, 1, 'r', SOM); add('days', 4, 4, 1, 'r', DEC); add('neg', 6, 5, 1, 'r', SOM); add('tt', 4, 4, 2, 'l'); add('tn', 4, 4, 2, 'r', NUM); add('td', 4, 4, 2, 'r', DEC); add('ts', 4, 4, 2, 'r', SOM); add('tc', 4, 4, 2, 'c');
  add('q1', 5, 6, 1, 'c', DEC); add('qh', 8, 4, 1, 'c', DEC); add('qx', 9, 7, 1, 'c', DEC); add('q0', 6, 5, 1, 'c'); add('qm', 3, 10, 1, 'c'); add('qr', 10, 8, 1, 'c'); add('qs', 7, 9, 1, 'c'); add('qe', 7, 0, 1, 'c'); add('hs', 11, 2, 1, 'cw');
  return { S, L };
})();
function xStyles() {
  const font = (sz, col, b) => `<font>${b ? '<b/>' : ''}<sz val="${sz}"/><color rgb="FF${col}"/><name val="Calibri"/><family val="2"/></font>`, fill = c => `<fill><patternFill patternType="solid"><fgColor rgb="FF${c}"/><bgColor indexed="64"/></patternFill></fill>`, side = (k, s, c) => `<${k} style="${s}"><color rgb="FF${c}"/></${k}>`, box = (c, top) => `<border>${side('left', 'thin', c)}${side('right', 'thin', c)}${top ? side('top', 'medium', 'E0A63C') : side('top', 'thin', c)}${side('bottom', 'thin', c)}<diagonal/></border>`;
  const F = [font(11, '1B2236'), font(18, 'FFFFFF', 1), font(11, 'E8C98A'), font(11, 'FFFFFF', 1), font(11, '0B1328', 1), font(11, '1F6B4F', 1), font(11, 'A8322A', 1), font(10, '6A7286'), font(11, '8A5A00', 1), font(11, 'FFFFFF', 1), font(11, '2F4A86', 1), font(11, 'F0B84E', 1)];
  const G = ['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>', ...['0B1328', 'F6F7FB', 'FBF0D9', 'FBE3E0', 'DDF1E6', '1F6B4F', 'E1E8F8', 'ECEEF4', 'C2382F'].map(fill)];
  const al = { l: '<alignment horizontal="left" vertical="center" indent="1"/>', lw: '<alignment horizontal="left" vertical="top" wrapText="1"/>', c: '<alignment horizontal="center" vertical="center"/>', cw: '<alignment horizontal="center" vertical="center" wrapText="1"/>', r: '<alignment horizontal="right" vertical="center" indent="1"/>' };
  return `<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="0.##"/><numFmt numFmtId="165" formatCode="#,##0;\\-#,##0;\\–"/></numFmts><fonts count="${F.length}">${F.join('')}</fonts><fills count="${G.length}">${G.join('')}</fills><borders count="3"><border><left/><right/><top/><bottom/><diagonal/></border>${box('D5DAE6')}${box('D5DAE6', 1)}</borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${XF.L.length + 1}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>${XF.L.map(([f, g, b, a, n = 0]) => `<xf numFmtId="${n}" fontId="${f}" fillId="${g}" borderId="${b}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">${al[a]}</xf>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
}
/* q: {name, title, sub, head, rows, total, w (ustun kengligi), left (qotirilgan ustunlar), notes}. Katak: [qiymat, uslub, formula] */
function xSheet(q, idx) {
  const X = v => String(v).replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g, '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), n = q.w.length, R1 = [];
  const cell = (r, c, v, s, f) => `<c r="${xref(r, c)}" s="${XF.S[s]}"${f || typeof v === 'number' ? '' : v === '' || v == null ? '' : ' t="inlineStr"'}>${f ? `<f>${X(f)}</f><v>${v}</v>` : typeof v === 'number' ? `<v>${v}</v>` : v === '' || v == null ? '' : `<is><t xml:space="preserve">${X(v)}</t></is>`}</c>`;
  const row = (r, ht, cells) => R1.push(`<row r="${r + 1}" ht="${ht}" customHeight="1">${cells}</row>`), band = (r, ht, v, s) => row(r, ht, q.w.map((_, c) => cell(r, c, c ? '' : v, s)).join(''));
  band(0, 32, q.title, 'title'); band(1, 22, q.sub, 'sub'); row(2, q.hh || 34, q.head.map((h, c) => Array.isArray(h) ? cell(2, c, h[0], h[1]) : cell(2, c, h, 'head')).join(''));
  q.rows.forEach((a, i) => row(3 + i, 21, a.map((x, c) => cell(3 + i, c, x[0], x[1] + (i % 2 && XF.S[x[1] + 'z'] ? 'z' : ''), x[2])).join('')));
  let r = 3 + q.rows.length; if (q.total) { row(r, 25, q.total.map((x, c) => cell(r, c, ...x)).join('')); r++; }
  const M = [`A1:${xref(0, n - 1)}`, `A2:${xref(1, n - 1)}`]; r++; for (const t of q.notes || []) { row(r, 18, cell(r, 0, t, 'note')); M.push(`A${r + 1}:${xref(r, n - 1)}`); r++; }
  return `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><tabColor rgb="FF${q.tab}"/><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView showGridLines="0"${idx ? '' : ' tabSelected="1"'} workbookViewId="0"><pane${q.left ? ` xSplit="${q.left}"` : ''} ySplit="3" topLeftCell="${xref(3, q.left || 0)}" activePane="${q.left ? 'bottomRight' : 'bottomLeft'}" state="frozen"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${q.w.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${R1.join('')}</sheetData>${q.filter && q.rows.length ? `<autoFilter ref="A3:${xref(2 + q.rows.length, n - 1)}"/>` : ''}<mergeCells count="${M.length}">${M.map(m => `<mergeCell ref="${m}"/>`).join('')}</mergeCells><pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToWidth="1" fitToHeight="0"/></worksheet>`;
}
function xlsx(Q) {
  const H = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', NS = 'http://schemas.openxmlformats.org/', rel = (i, t, to) => `<Relationship Id="rId${i}" Type="${NS}officeDocument/2006/relationships/${t}" Target="${to}"/>`, ct = 'application/vnd.openxmlformats-officedocument.spreadsheetml.';
  return zip([
    ['[Content_Types].xml', `${H}<Types xmlns="${NS}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${ct}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="${ct}styles+xml"/>${Q.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${ct}worksheet+xml"/>`).join('')}</Types>`],
    ['_rels/.rels', `${H}<Relationships xmlns="${NS}package/2006/relationships">${rel(1, 'officeDocument', 'xl/workbook.xml')}</Relationships>`],
    ['xl/workbook.xml', `${H}<workbook xmlns="${NS}spreadsheetml/2006/main" xmlns:r="${NS}officeDocument/2006/relationships"><bookViews><workbookView activeTab="0"/></bookViews><sheets>${Q.map((q, i) => `<sheet name="${q.name}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets><definedNames>${Q.map((q, i) => q.filter && q.rows.length ? `<definedName name="_xlnm._FilterDatabase" localSheetId="${i}" hidden="1">'${q.name}'!$A$3:$${xcol(q.w.length - 1)}$${3 + q.rows.length}</definedName>` : '').join('')}${Q.map((q, i) => `<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${q.name}'!$1:$3</definedName>`).join('')}</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${H}<Relationships xmlns="${NS}package/2006/relationships">${Q.map((_, i) => rel(i + 1, 'worksheet', `worksheets/sheet${i + 1}.xml`)).join('')}${rel(Q.length + 1, 'styles', 'styles.xml')}</Relationships>`],
    ['xl/styles.xml', H + xStyles()], ...Q.map((q, i) => [`xl/worksheets/sheet${i + 1}.xml`, H + xSheet(q, i)])]);
}
function excel() {
  const ym = V.kYm, dn = daysIn(ym), t = today(), day = i => `${ym}-${pad(i + 1)}`, DD = d => d.split('-').reverse().join('.'), D = Array.from({ length: dn }, (_, i) => day(i)), wd = d => WD[(wday(d) + 6) % 7];
  const ws = list(S.workers).map(w => ({ w, s: monthStats(w.id, ym) })).filter(q => !q.w.deleted || q.s.days.length || q.s.ops.length).sort((a, b) => a.w.name.localeCompare(b.w.name)), late = q => q.s.days.reduce((n, d) => n + (lateMin(d.date, q.w.id) ? 1 : 0), 0);
  const mon = mName(ym), when = `Tayyorlandi: ${DD(t)}, ${hm(now())}`, SUM = (c, n, v, s) => [v, s, n ? `SUM(${xcol(c)}4:${xcol(c)}${3 + n})` : ''], N = ws.length, tot = f => ws.reduce((a, q) => a + f(q), 0), r1 = v => +v.toFixed(1), r2 = v => +v.toFixed(2);
  const pay = {
    name: 'Oylik hisob', tab: 'E0A63C', title: `SAMRAF. Oylik hisob, ${mon}`, sub: `Oyda ${workdays(ym)} ish kuni. ${when}`, left: 2, hh: 36,
    w: [5, 26, 16, 16, 11, 12, 14, 10, 12, 16, 14, 14, 15, 16, 18], head: ['№', 'Ishchi', 'Kasbi', 'Oylik maoshi', 'Kelgan kuni', 'Kelmagan kuni', 'Hisoblangan kun', 'Soat', 'Kechikkan kuni', 'Hisoblandi', 'Bonus', 'Jarima', 'Avans', 'Berilgan oylik', 'Qo‘lga beriladi'],
    rows: ws.map((q, i) => { const r = i + 4, s = q.s; return [[i + 1, 'c'], [q.w.name, 'b'], [q.w.position || 'Ishchi', 't'], [salaryAt(q.w, ym + '-31'), 's'], [s.came, 'c'], s.miss ? [s.miss, 'q0'] : ['', 'c'], [r2(s.stavka), 'd'], [r1(s.hours), 'd'], late(q) ? [late(q), 'w'] : ['', 'c'], [s.earned, 's'], [s.bonus, 'g'], [s.jarima, 'r'], [s.avans, 's'], [s.oylik, 's'], [s.net, s.net < 0 ? 'neg' : 'net', `J${r}+K${r}-L${r}-M${r}-N${r}`]]; }),
    total: [['', 'tt'], ['JAMI', 'tt'], ['', 'tt'], SUM(3, N, tot(q => salaryAt(q.w, ym + '-31')), 'ts'), SUM(4, N, tot(q => q.s.came), 'tc'), SUM(5, N, tot(q => q.s.miss), 'tc'), SUM(6, N, r2(tot(q => r2(q.s.stavka))), 'td'), SUM(7, N, r1(tot(q => r1(q.s.hours))), 'td'), SUM(8, N, tot(late), 'tc'), ...['earned', 'bonus', 'jarima', 'avans', 'oylik', 'net'].map((k, i) => SUM(9 + i, N, tot(q => q.s[k]), 'ts'))],
    notes: ['Hisoblandi = oylik maosh ÷ oydagi ish kunlari × hisoblangan kun.', 'Qo‘lga beriladi = hisoblandi + bonus − jarima − avans − berilgan oylik. Qizil bo‘lsa, ishchi ortiqcha olgan.']
  };
  const mark = (d, w) => { const i = dayInfo(d, w.id); if (i.shifts.length || i.stavka > 0) return i.stavka ? [i.stavka, i.stavka > 1 ? 'qx' : i.stavka === 1 ? 'q1' : 'qh'] : [i.open ? '•' : 0, i.open ? 'qh' : 'q0']; return missed(d, w.id) ? ['–', 'qm'] : isOff(d) ? ['', 'qs'] : excused(d, w.id) ? ['R', 'qr'] : ['', 'qe']; };
  const grid = {
    name: 'Davomat', tab: '1F6B4F', title: `SAMRAF. Davomat, ${mon}`, sub: 'Har katakda o‘sha kun uchun hisoblangan kun turadi', left: 1, w: [26, ...D.map(() => 5.3), 9, 10, 9], head: ['Ishchi', ...D.map((d, i) => [`${i + 1}\n${wd(d)}`, isOff(d) ? 'hs' : 'head']), 'Keldi', 'Kelmadi', 'Jami kun'],
    rows: ws.map((q, i) => [[q.w.name, 'b'], ...D.map(d => mark(d, q.w)), [q.s.came, 'c'], q.s.miss ? [q.s.miss, 'q0'] : ['', 'c'], [r2(q.s.stavka), 'days', `SUM(B${i + 4}:${xcol(dn)}${i + 4})`]]),
    total: [['Kelganlar soni', 'tt'], ...D.map(d => { const n = ws.filter(q => { const x = dayInfo(d, q.w.id); return x.shifts.length || x.stavka; }).length; return [n || '', 'tc']; }), SUM(dn + 1, N, tot(q => q.s.came), 'tc'), SUM(dn + 2, N, tot(q => q.s.miss), 'tc'), SUM(dn + 3, N, r2(tot(q => r2(q.s.stavka))), 'td')],
    notes: ['1 = to‘liq kun, 0.5 = yarim kun, 1.25 va 1.5 = ortiqcha ishlagan.', 'Qizil – = ishga kelmagan, R = ruxsat olgan, • = hozir ishda, bo‘sh kulrang = dam olish kuni.']
  };
  const L = ws.flatMap(q => q.s.days.map(d => ({ w: q.w, d }))).sort((a, b) => a.d.date.localeCompare(b.d.date) || a.w.name.localeCompare(b.w.name));
  const log = {
    name: 'Kelish-ketish', tab: '2F4A86', title: `SAMRAF. Kelish va ketish, ${mon}`, sub: `${L.length} ta yozuv. Ish boshlanishi ${cfg('workStart')}`, filter: 1, w: [13, 11, 26, 12, 12, 10, 14, 22, 11, 26], head: ['Sana', 'Hafta kuni', 'Ishchi', 'Keldi', 'Ketdi', 'Soat', 'Hisoblangan kun', 'Kechikish', 'Smena', 'Joyi'],
    rows: L.map(({ w, d }) => { const s = d.shifts, m = lateMin(d.date, w.id), e = s[s.length - 1]; return [[DD(d.date), 'c'], [wd(d.date), 'c'], [w.name, 'b'], [s.length ? hm(s[0].in) : 'qo‘lda', 'c'], [!s.length ? '' : e.out ? hm(e.out) : d.open ? 'hozir ishda' : 'belgilanmagan', 'c'], [r1(d.hours), 'd'], [d.stavka, 'd'], [m ? lateText(m) : '', 'w'], [s.length, 'c'], [[...new Set(s.map(x => x.place).filter(Boolean))].join(', '), 't']]; })
  };
  const C = list(S.cash).filter(c => c.date.startsWith(ym)).sort((a, b) => a.date.localeCompare(b.date) || a.ts - b.ts), cs = f => C.filter(f).reduce((a, c) => a + c.amount, 0), nc = C.length, kin = cs(c => cashSign(c.type) > 0), kout = cs(c => cashSign(c.type) < 0);
  const cash = {
    name: 'Kassa', tab: 'A8322A', title: `SAMRAF. Kassa, ${mon}`, sub: `Kirim ${money(kin)} so‘m, chiqim ${money(kout)} so‘m, farqi ${money(kin - kout)} so‘m`, filter: 1, w: [13, 13, 26, 40, 17, 17, 20], head: ['Sana', 'Turi', 'Ishchi', 'Izoh', 'Kirim', 'Chiqim', 'Oylikka ta’siri (bonus, jarima)'],
    rows: C.map(c => { const z = cashSign(c.type), o = c.orderId && (S.orders || {})[c.orderId]; return [[DD(c.date), 'c'], [CASH[c.type][0], 'b'], [c.workerId ? nameOf(c.workerId) : '', 't'], [c.note || (o && o.title) || '', 't'], [z > 0 ? c.amount : '', 'g'], [z < 0 ? c.amount : '', 'r'], [z ? '' : c.type === 'jarima' ? -c.amount : c.amount, 's']]; }),
    total: [['JAMI', 'tt'], ['', 'tt'], ['', 'tt'], ['', 'tt'], SUM(4, nc, kin, 'ts'), SUM(5, nc, kout, 'ts'), SUM(6, nc, cs(c => c.type === 'bonus') - cs(c => c.type === 'jarima'), 'ts')]
  };
  const O = orders().filter(o => isLive(o) || dkey(o.createdAt || 0).startsWith(ym) || pays(o).some(p => dkey(p.ts).startsWith(ym))), no = O.length, os = f => O.reduce((a, o) => a + f(o), 0);
  const zak = {
    name: 'Zakazlar', tab: '0B1328', title: 'SAMRAF. Zakazlar', sub: `Ishdagi zakazlar va ${mon} oyida ochilgan yoki pul to‘langanlari`, left: 1, filter: 1, w: [32, 20, 18, 13, 13, 34, 16, 16, 16], head: ['Zakaz', 'Mijoz', 'Telefon', 'Holati', 'Muddati', 'Ishchilar', 'Narxi', 'To‘langan', 'Qarzi'],
    rows: O.map((o, i) => [[o.title, 'b'], [o.client || '', 't'], [o.phone || '', 't'], [STAT[o.status][0], 'c'], [o.deadline ? DD(o.deadline) : '', 'c'], [Object.keys(o.workers || {}).map(nameOf).join(', '), 't'], [o.total || 0, 's'], [paid(o), 'g'], [(o.total || 0) - paid(o), 'r', `G${i + 4}-H${i + 4}`]]),
    total: [['JAMI', 'tt'], ...Array(5).fill(['', 'tt']), SUM(6, no, os(o => o.total || 0), 'ts'), SUM(7, no, os(paid), 'ts'), SUM(8, no, os(o => (o.total || 0) - paid(o)), 'ts')]
  };
  saveFile(`SamRaf_${ym}.xlsx`, xlsx([pay, grid, log, cash, zak]), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
}

/* ===================== 7. ISHCHI OYNALARI ===================== */
let G = null, gWatch = null, gErr = '';    // oxirgi GPS nuqta
const places = wid => [...(S.workplace && S.workplace.lat ? [{ ...S.workplace, name: S.workplace.name || 'Asosiy ish joyi' }] : []), ...orders().filter(o => isLive(o) && o.gps && (o.workers || {})[wid]).map(o => ({ ...o.gps, name: o.title, orderId: o.id }))];
function nearest(g, wid) { return places(wid).map(p => ({ ...p, d: meters(g, p) })).sort((a, b) => (a.d - a.radius) - (b.d - b.radius))[0]; }
const inside = p => p && p.d <= (p.radius || 150);
const getPos = () => new Promise((ok, no) => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok({ lat: +p.coords.latitude.toFixed(6), lng: +p.coords.longitude.toFixed(6), acc: Math.round(p.coords.accuracy) }), no, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 }) : no({ code: 0 }));
/* kuzatuv yoqilgan bo'lsa oxirgi 15 soniyadagi nuqta, bo'lmasa yangi so'rov. Kuzatuv jim qolgan bo'lsa avval to'xtatiladi: ayrim telefonlarda u yangi so'rovni ushlab turadi */
const workPos = () => { const g = () => ({ lat: +G.lat.toFixed(6), lng: +G.lng.toFixed(6), acc: Math.round(G.acc) }), old = G ? Date.now() - G.ts : 1e9; return old < 15000 ? Promise.resolve(g()) : old < 60000 ? Promise.race([getPos(), sleep(6000).then(g)]) : (gpsStop(), getPos()); };
const gpsErr = e => e.code === 1 ? 'Telefon sozlamasida SamRaf uchun joylashuvga ruxsat bering' : e.code === 0 ? 'Bu telefonda GPS ishlamaydi' : 'GPS joyni topa olmadi. Ochiqroq joyga chiqib, qayta bosing';
const gpsWant = () => isCrew() && !document.hidden && (view === 'bugun' || !!openShift(U.key));   // smena ochiq bo'lsa, qaysi oynada bo'lsa ham kuzatiladi
async function gpsStart() {
  if (gWatch !== null || !navigator.geolocation || !isCrew()) return;
  let st = 'prompt'; try { st = (await navigator.permissions.query({ name: 'geolocation' })).state; } catch { /* eski brauzer */ }
  if (st !== 'granted' && !G && !openShift(U.key) || !gpsWant() || gWatch !== null) return;
  gWatch = navigator.geolocation.watchPosition(p => { G = { lat: p.coords.latitude, lng: p.coords.longitude, acc: p.coords.accuracy, ts: Date.now() }; gErr = ''; drawGps(); track(); }, e => { gErr = gpsErr(e); drawGps(); }, { enableHighAccuracy: true, maximumAge: 8000, timeout: 30000 });
}
function gpsStop() { if (gWatch !== null) { navigator.geolocation.clearWatch(gWatch); gWatch = null; } }
/* ish paytida radiusdan chiqsa (va qaytsa) boshliqqa va Telegramga xabar. GPS adashishi mumkin: chetda bo'lsa 10 soniyadan keyin qayta o'lchanadi (yangi nuqta kelmasa, oxirgisi hisob) */
let zoneT = 0;
function zone(sure) {
  const os = openShift(U.key), n = os && nearest(G, U.key); if (!n || G.acc > 150) return;
  const r = n.radius || 150, slack = Math.max(30, Math.min(G.acc || 0, 100)), was = local.away === os.shift.id, t = now(), msg = (a, icon, b) => { commit({ ['locations/' + U.key]: { lat: +G.lat.toFixed(6), lng: +G.lng.toFixed(6), ts: t }, ...note('boss', `${U.name} ${a}: ${hm(t)}, ${b}`, 'davomat') }); tg(`${icon} ${U.name} ${a}\n${hm(t)}, ${b}`); };
  if (was ? n.d > r : n.d <= r + slack) { clearTimeout(zoneT); zoneT = 0; return; }
  if (was) { local.away = ''; lsSet(LS_LOCAL, local); return msg('ish joyiga qaytdi', '↩️', n.name); }
  if (!sure && n.d < r + 250) { if (!zoneT) zoneT = setTimeout(async () => { zoneT = 0; try { const g = await Promise.race([getPos(), sleep(6000)]); if (U && !document.hidden) { if (g) G = { ...g, ts: Date.now() }; zone(true); } } catch { /* keyingi nuqtada qayta tekshiriladi */ } }, 10000); return; }
  clearTimeout(zoneT); zoneT = 0; local.away = os.shift.id; lsSet(LS_LOCAL, local); msg('ish joyidan chiqdi', '⚠️', `${n.name}dan ${distText(n.d)} uzoqda`); toast('Ish joyidan chiqdingiz. Boshliqqa xabar yuborildi', 'note');
}
function track() {                          // ish vaqtida oxirgi joylashuvni yangilab turish
  if (!openShift(U.key)) return; zone();
  const l = (S.locations || {})[U.key];
  if (!l || now() - l.ts > 6e5 && meters(l, G) > 30 || meters(l, G) > 200 && now() - l.ts > 6e4) commit({ ['locations/' + U.key]: { lat: +G.lat.toFixed(6), lng: +G.lng.toFixed(6), ts: now() } });
}
function drawGps() {
  const line = $('#gpsLine'), btn = $('#inBtn'); if (!line) return;
  const has = places(U.key).length, n = G && has && Date.now() - G.ts < 60000 ? nearest(G, U.key) : null;
  const pinI = ic('map-pin'); line.innerHTML = !has ? '<span class="warn">Boshliq hali ish joyini belgilamagan</span>' : gErr ? `<span class="bad">${gErr}</span>` : !n ? pinI + '<span>Bosganingizda telefon joylashuvi tekshiriladi</span>' : inside(n) ? `<span class="ok">${pinI}</span><span class="ok">Siz ish joyidasiz: ${esc(n.name)}</span>` : `<span class="warn">${pinI}</span><span class="warn">Ish joyigacha ${distText(n.d - n.radius)}: ${esc(n.name)}</span>`;
  if (btn) { btn.disabled = !has || (n && !inside(n)); const t = $('.lbl', btn); if (t) t.textContent = btn.disabled ? 'Ish joyida emassiz' : 'Ishga keldim'; }
}
/* Ish vaqti — payvand choki. To'liq aylana 13 soat, har 6 daqiqada bitta donacha.
   HEAT: donacha qo'yilganiga qancha bo'lsa, rangi shunga qarab soviydi: oq-issiq, tilla, ko'kish po'lat. */
const RMAX = 13, RN = 130, SEG = [[2, .5], [5.5, 1], [10.5, 1.25], [12.5, 1.5]];
const HEAT = [[0, 255, 246, 226], [1, 255, 236, 178], [3, 255, 214, 118], [8, 246, 186, 74], [17, 224, 162, 58], [29, 180, 139, 82], [46, 146, 144, 152], [70, 163, 172, 196]];
const heat = a => { let i = 1; while (i < HEAT.length - 1 && a > HEAT[i][0]) i++; const p = HEAT[i - 1], q = HEAT[i], t = Math.min(1, (a - p[0]) / (q[0] - p[0])); return `rgb(${[1, 2, 3].map(k => Math.round(p[k] + (q[k] - p[k]) * t))})`; };
const beads = h => h > 0 ? Math.max(1, Math.min(RN, Math.round(h * 10))) : 0;
const rim = (r, h) => { const a = (h / RMAX * 360 - 90) * Math.PI / 180; return `${(160 + r * Math.cos(a)).toFixed(1)} ${(160 + r * Math.sin(a)).toFixed(1)}`; };
let drawnBeads = 0;
function weldSvg(h, live) {
  const n = drawnBeads = beads(h), arc = (r, w, c, o) => `<circle cx="160" cy="160" r="${r}" transform="rotate(-90 160 160)" fill="none" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" stroke-dasharray="${(2 * Math.PI * r * n / RN).toFixed(1)} 999"/>`;
  let base = '', b = '';
  for (let i = 0; i < RMAX; i++) if (!SEG.some(x => Math.abs(x[0] - i) < .6)) base += `<path class="tk" d="M${rim(142.5, i)}L${rim(146, i)}"/>`;
  SEG.forEach(([t, v]) => { const on = h >= t ? ' on' : '', [x, y] = rim(162, t).split(' '); base += `<path class="tk k${on}" d="M${rim(142, t)}L${rim(148, t)}"/><text class="lab${on}" x="${x}" y="${+y + 5}">${v}</text>`; });
  base += '<circle cx="160" cy="160" r="126" fill="none" stroke="#19223D" stroke-width="26"/><circle cx="160" cy="160" r="126" fill="none" stroke="#04091A" stroke-width="21"/><circle cx="160" cy="160" r="136.8" fill="none" stroke="url(#wRim)" stroke-width="1.3"/>';
  for (let i = 0; i < n; i++) b += `<use href="#wBead" fill="${heat(live ? n - 1 - i : 99)}" transform="rotate(${((i + .5) * 360 / RN).toFixed(1)} 160 160)"/>`;
  return `<svg class="weld" viewBox="0 0 320 320" aria-hidden="true">${base}</svg>${n ? `<div class="beads"><svg viewBox="0 0 320 320" aria-hidden="true">${b}${arc(118.6, 5, '#120A04', .4)}${arc(134, 3.4, '#120A04', .34)}${arc(128.6, 1.5, '#fff', .3)}</svg></div>` : ''}`;
}
/* chokning qizib turgan uchi: faqat ish davom etayotganda */
const torchSvg = h => `<svg class="torch" viewBox="0 0 320 320" aria-hidden="true"><g transform="rotate(${(beads(h) * 360 / RN).toFixed(1)} 160 160)"><circle cx="160" cy="34" r="74" fill="url(#wGlow)"/><circle cx="160" cy="34" r="17" fill="url(#wCore)"/></g></svg>`;
/* ish boshlanganda chok boshidan bir marta uchqun sachraydi */
function sparks() {
  const f = $('#v-bugun .forge'); if (!f || !f.animate || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const r = f.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.width * .106;
  for (let n = 0; n < 28; n++) {
    const s = document.createElement('i'), a = (Math.random() - .5) * 2.9 - Math.PI / 2, k = 60 + Math.random() * 130, dx = Math.cos(a) * k, dy = Math.sin(a) * k * .7, g = 60 + Math.random() * 110, deg = a * 57.3;
    s.className = 'spark'; s.style.cssText = `left:${x - 5}px;top:${y - 1}px`; document.body.append(s);
    s.animate([{ transform: `rotate(${deg}deg)`, opacity: 1 }, { transform: `translate(${dx * .75}px,${dy}px) rotate(${deg}deg)`, opacity: 1, offset: .4 }, { transform: `translate(${dx * 1.15}px,${dy + g}px) rotate(${dx > 0 ? 75 : 105}deg) scaleX(.25)`, opacity: 0 }], { duration: 650 + Math.random() * 600, easing: 'cubic-bezier(.16,.62,.5,1)' }).onfinish = () => s.remove();
  }
}

/* keyingi stavkagacha qancha qoldi; qator faqat chiziqchadan keyin bo'linadi */
const nextText = h => { const n = SEG.find(x => h < x[0]); return n ? `${n[1]}\u00a0kunga ` + `${hText(n[0] - h)} qoldi`.replace(/ /g, '\u00a0') : 'Eng yuqori stavka'; };
const nextLine = os => cfg('clampStart') && now() < at(os.date, cfg('workStart')) ? `hisob ${cfg('workStart')} dan boshlanadi` : nextText(os.info.hours);
VIEWS.bugun = el => {
  const id = U.key, os = openShift(id), i = dayInfo(os ? os.date : today(), id), mine = orders().filter(o => isLive(o) && (o.workers || {})[id]);
  const gps = '<p class="gps" id="gpsLine"></p>';
  const main = os ? `<div class="forge">${weldSvg(i.hours, true)}<div class="disc"><span class="mut small">${i.shifts.length > 1 ? `${i.shifts.length}-smena ${hm(os.shift.in)} dan, jami` : `${hm(os.shift.in)} dan`}${i.shifts.length > 1 ? '' : i.real - i.hours * 36e5 > 6e4 && now() >= at(os.date, cfg('workStart')) ? `, hisob ${cfg('workStart')} dan` : ' beri'}</span><span class="timer" id="timer">${hms(i.real)}</span><span class="stv" id="stv">${i.stavka} kun</span><span class="mut" id="nextStv">${nextLine(os)}</span></div>${torchSvg(i.hours)}</div><button class="btn hot big" data-act="checkOut">${ic('log-out')}<span>Ishdan ketdim</span></button>${os.date < today() && now() > at(today(), cfg('workStart')) - 72e5 ? `<div class="card alert"><p style="margin-bottom:12px">${dName(os.date)} kuni “Ishdan ketdim” bosilmagan. Bugun yangi ish kunini boshlayapsizmi?</p><button class="btn big" id="inBtn" data-act="checkIn" data-fresh="1">${ic('flame')}<span>Bugun ishga keldim</span></button></div>${gps}` : ''}`
    : i.shifts.length ? `<div class="forge">${weldSvg(i.hours)}<div class="disc"><span class="mut small">Bugun ishladingiz</span><span class="timer">${i.stavka} kun</span><span class="stv">${hText(i.hours)}</span><span class="mut small num">${shiftText(i)}</span></div></div><button class="btn big" id="inBtn" data-act="checkIn">${ic('flame')}<span>2-smena: qo‘shimcha ish</span></button>${gps}`
      : `<div class="forge"><span class="halo"></span>${weldSvg(0)}<button class="disc" id="inBtn" data-act="checkIn">${ic('flame')}<b class="lbl">Ishga keldim</b></button></div>${gps}`;
  put(el, `${main}
  <div class="plate strip"><div><b id="clock">${hm(now())}</b><span>Hozir</span></div><div><b>${cfg('workStart')}–${cfg('workEnd')}</b><span>Ish vaqti</span></div><div><b class="txt">${esc(os ? os.shift.place || 'Ishdasiz' : (S.workplace || {}).name || 'Belgilanmagan')}</b><span>Ish joyi</span></div></div>
  <button class="btn big" data-act="report" data-id="">${ic('camera')}<span>Ish atchoti: rasm yoki video</span></button>
  ${mine.length ? `<div class="sec"><h2>Menga berilgan ishlar</h2></div>${mine.slice(0, 3).map(orderCard).join('')}` : ''}`);
  drawGps();
};

async function checkIn(d, btn) {
  const was = openShift(U.key); if (was && !(d.fresh && was.date < today())) return;
  if (!places(U.key).length) return toast('Boshliq hali ish joyini belgilamagan', 'err');
  btn.classList.add('busy'); btn.disabled = true;
  try {
    const g = await workPos(); G = { ...g, ts: Date.now() }; gErr = ''; if (!clockTs || clockJob) await Promise.race([clockSync(), sleep(6000)]);
    const n = nearest(g, U.key);
    if (!inside(n)) { btn.classList.add('shake'); setTimeout(() => btn.classList.remove('shake'), 500); chime('alarm'); return toast(`Ish joyidan ${distText(n.d)} uzoqdasiz. ${n.radius} m ichida bo‘lsangiz bosiladi.`, 'err'); }
    const t = now(), date = dkey(t), first = !dayInfo(date, U.key).shifts.length, late = first ? lateAt(date, t, U.key) : 0;
    commit({ [`attendance/${date}/${U.key}/shifts/${uid('s')}`]: { in: t, place: n.name, gpsIn: g, sv: { '.sv': 'timestamp' } }, ['locations/' + U.key]: { lat: g.lat, lng: g.lng, ts: t }, ...note('boss', `${U.name} ${first ? 'ishga keldi' : '2-smenani boshladi'}: ${hm(t)}, ${n.name}${late ? `, ${lateText(late)}` : ''}`, 'davomat') });
    tg(`✅ ${U.name} ${first ? 'ishga keldi' : '2-smenani boshladi'}\n${hm(t)}${late ? `, ${lateText(late)}` : ''}\n${n.name}`);
    chime('ok'); navigator.vibrate && navigator.vibrate(60); toast('Ish vaqti boshlandi. Omad!'); setTimeout(sparks, 60);
  } catch (e) { gErr = gpsErr(e); toast(gErr, 'err'); }
  finally { btn.classList.remove('busy'); btn.disabled = false; drawGps(); gpsStart(); }
}
function checkOut() {
  const os = openShift(U.key); if (!os) return;
  ask(`Ishni tugatasizmi? Bugun ${hText(os.info.hours)} ishladingiz, bu ${os.info.stavka} kun.`, 'Ha, ketdim', async () => {
    const t = now(), k = `attendance/${os.date}/${U.key}/shifts/${os.shift.id}`, last = G && Date.now() - G.ts < 6e5 && nearest(G, U.key);
    commit({ [k + '/out']: t, ...note('boss', `${U.name} ishdan ketdi: ${hm(t)}, ${hText(os.info.hours)}, ${os.info.stavka} kun`, 'davomat') });
    tg(`🏁 ${U.name} ishdan ketdi\n${hm(t)}, ${hText(os.info.hours)} ishladi${last && !inside(last) ? `\nIsh joyidan ${distText(last.d)} uzoqda bosdi` : ''}`);
    $('#banner').hidden = true; chime('ok'); toast('Ish kuni yozildi. Yaxshi dam oling!');
    try { const g = await workPos(), n = nearest(g, U.key), p = { ['locations/' + U.key]: { lat: g.lat, lng: g.lng, ts: now() } }; if (n && !inside(n)) p[k + '/far'] = Math.round(n.d); commit(p); } catch { /* GPSsiz ham ketish yoziladi */ }
  });
}

VIEWS.kalendar = el => {
  const id = U.key, ym = V.wYm, t = today(), d = V.wDate, i = dayInfo(d, id), R = list(S.reports).filter(r => r.from === id && dkey(r.ts) === d);
  const none = missed(d, id) ? '<p class="bad"><b>Ishga kelmagansiz</b></p><p class="mut small">Xato bo‘lsa, boshliqqa ayting.</p>' : `<p class="mut">${excused(d, id) ? 'Ruxsat olgansiz' : isOff(d) ? (wday(d) === 0 ? 'Yakshanba, dam olish kuni' : 'Dam olish kuni') : d > t ? 'Bu kun hali kelmagan' : 'Bu kuni ishga kelish belgilanmagan'}</p>`;
  put(el, `<div class="card">${monthBar(ym, 'wMonth', `${workdays(ym)} ish kuni`)}${calGrid(ym, k => dayCell(k, id, 'wDay', d))}${DAY_LEGEND}</div>
  ${dayStats(monthStats(id, ym))}
  <div class="card"><h3>${dFull(d)}</h3>${i.shifts.length || i.stavka > 0 ? `<div class="kv"><span>Vaqt</span><span class="num">${shiftText(i) || 'qo‘lda'}</span></div><div class="kv"><span>Ishlagan</span><span>${hText(i.hours)}</span></div><div class="kv"><span>Stavka</span><span>${i.stavka} kun${i.manual ? ' (boshliq belgilagan)' : ''}</span></div>${i.missing ? '<p class="warn small">Ketgan vaqtingiz belgilanmagan. Boshliqqa ayting.</p>' : ''}` : none}</div>${R.map(r => reportCard(r, true)).join('')}`);
};
VIEWS.ishlar = el => {
  const M = orders().filter(o => (o.workers || {})[U.key] && o.status !== 'cancel'), a = M.filter(isLive), b = M.filter(o => !isLive(o));
  put(el, `${a.map(orderCard).join('') || empty('clipboard-list', 'Hozircha ish yo‘q', 'Boshliq sizga zakaz biriktirsa, xabar keladi.')}${b.length ? `<div class="sec"><h2>Topshirilganlar</h2></div>${b.slice(0, 20).map(orderCard).join('')}` : ''}`);
};
VIEWS.men = el => {
  const id = U.key, ym = V.wYm, st = monthStats(id, ym), w = worker(id) || {}, R = list(S.requests).filter(r => r.workerId === id).sort((a, b) => b.ts - a.ts).slice(0, 8), T = list(S.tools).filter(t => ((t.holders || {})[id] || {}).qty > 0), kv = (a, b) => `<div class="kv"><span>${a}</span><span>${b}</span></div>`;
  put(el, `<div class="hero"><p class="mut">${mName(ym)}: ishlagan kunlarim</p><div class="hero-num">${+st.stavka.toFixed(2)} <span class="u">kun</span></div></div>
  <button class="btn hot big" data-act="newRequest">${ic('hand-coins')}<span>Avans yoki ruxsat so‘rash</span></button>
  <div class="card">${monthBar(ym, 'wMonth')}<div style="margin-top:10px">${kv('Ishga kelganim', `${st.came} kun, ${st.hours.toFixed(1)} soat`)}${st.miss ? kv('Kelmagan kunim', `<span class="bad">${st.miss} kun</span>`) : ''}${kv('Oylik maoshim', som(salaryAt(w, ym + '-31')))}${kv('Bonus', som(st.bonus))}${kv('Jarima', som(st.jarima))}${kv('Olgan avansim', som(st.avans))}${st.oylik ? kv('Olingan oylik', som(st.oylik)) : ''}</div></div>
  ${R.length ? `<div class="card"><h3>Zayavkalarim</h3>${R.map(r => `<div class="li"><div class="grow"><div class="t">${REQ[r.type]}${r.type === 'avans' ? ': ' + som(r.amount) : r.date ? ': ' + dName(r.date) : ''}</div>${r.text ? `<div class="mut small break">${esc(r.text)}</div>` : ''}</div><span class="tag ${r.status === 'ok' ? 'g' : r.status === 'no' ? 'r' : 'y'}">${r.status === 'ok' ? 'Tasdiqlandi' : r.status === 'no' ? 'Rad etildi' : 'Kutilmoqda'}</span></div>`).join('')}</div>` : ''}
  ${st.ops.length ? `<div class="card"><h3>Avans, bonus, jarimalar</h3>${st.ops.map(c => `<div class="li"><div class="grow"><span class="tag ${CASH[c.type][1]}">${CASH[c.type][0]}</span> <span class="mut small">${dName(c.date)}</span>${c.note ? `<div class="small break" style="margin-top:3px">${esc(c.note)}</div>` : ''}</div><b class="money">${money(c.amount)}</b></div>`).join('')}</div>` : ''}
  <div class="card"><h3>Menga berilgan instrumentlar</h3>${T.map(t => `<div class="li">${ic('wrench')}<div class="grow t">${esc(t.name)}</div><b>${t.holders[id].qty} ta</b></div>`).join('') || '<p class="mut">Sizga instrument biriktirilmagan.</p>'}</div>
  ${isBoss() ? '' : `${deviceHtml()}<button class="btn danger" data-act="logout">${ic('log-out')}<span>Chiqish</span></button>`}`);
};

/* ===================== 8. CHAT ===================== */
let replyTo = null, drawnChat = '', rec = null;
function msgPatch(chat, m) { return { [`messages/${chat}/${uid('m')}`]: { from: U.key, ts: now(), kind: 'text', text: '', ...(chat !== 'group' && !chat.split('__').includes('admin') ? { to: chat.split('__').find(x => x !== U.key) } : {}), ...m } }; }
const curChat = () => myChats().find(c => c.peer === V.chat) || myChats()[0];
const talking = () => view === 'chat' && V.chatOpen;          // yozishma ochiq (ro'yxat emas)
const hueOf = k => 'c' + [...String(k)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % 6;   // har kishining o'z rangi
const cava = p => p === 'group' ? `<span class="cava grp" aria-hidden="true">${ic('users')}</span>` : ava(p).replace('class="ava"', `class="cava ${hueOf(p)}"`);
const chatName = p => p === 'group' ? 'Umumiy gruppa' : nameOf(p);
const chatDay = t => { const d = dkey(t); return d === today() ? hm(t) : d === addDays(today(), -1) ? 'Kecha' : dName(d); };
const TICK = `<span class="tick">${ic('check')}${ic('clock')}</span>`;
function chatStatus(p) {
  if (syncState === 'off') return 'Internet kutilmoqda';
  if (p === 'group') return isBoss() ? `Boshliq va ${workersOn().length} ishchi` : 'Hamma shu yerda yozadi';
  const os = isBoss() && worker(p) && openShift(p); return os ? `<span class="ok">hozir ishda, ${hm(os.shift.in)} dan</span>` : esc(isLead(p) ? 'Admin' : (isBoss() && worker(p) || {}).position || 'Shaxsiy yozishma');
}
/* suhbatlar ro'yxati: gruppa tepada, qolgani oxirgi xabar bo'yicha */
function chatList() {
  const C = myChats().map(c => ({ ...c, l: msgs(c.key).at(-1), u: unread(c.key) })).sort((a, b) => (b.peer === 'group') - (a.peer === 'group') || (b.l ? b.l.ts : 0) - (a.l ? a.l.ts : 0));
  return C.map(({ peer: p, l, u }) => {
    const who = l && (l.from === U.key ? 'Siz: ' : p === 'group' ? nameOf(l.from).split(' ')[0] + ': ' : ''), k = l && l.kind !== 'text' && KIND[l.kind];
    return `<button class="chatrow" data-act="chatTo" data-p="${p}">${isBoss() && p !== 'group' && worker(p) && openShift(p) ? `<span class="on-now">${cava(p)}</span>` : cava(p)}<span class="cr"><span class="cr1"><b class="ellip">${esc(chatName(p))}</b>${l ? `<time class="num">${chatDay(l.ts)}</time>` : ''}</span><span class="cr2"><span class="ellip">${l ? `${who ? `<i>${esc(who)}</i>` : ''}${k ? ic({ image: 'image', video: 'video', audio: 'mic' }[l.kind], 1) + (l.text ? '' : k) : ''}${esc((l.text || '').slice(0, 90))}` : 'Hali xabar yo‘q'}</span>${u ? `<b class="cnt-b">${u > 99 ? '99+' : u}</b>` : ''}</span></span></button>`;
  }).join('');
}
function openChat(p) {
  V.chat = p; V.chatOpen = true; const k = curChat().key; V.newFrom = unread(k) ? readTs('c_' + k) || 1 : 0; drawnChat = ''; setReply(null);
  if (!guard) { history.pushState({ g: 1 }, ''); guard = true; }
  chatMode(); render(true);
}
function closeChat() { if (rec) { rec.keep = false; rec.r.stop(); } V.chatOpen = false; setReply(null); inp.blur(); chatMode(); scrollTo(0, 0); render(true); }
const chatMode = () => document.body.classList.toggle('chatting', talking());
const waveHtml = m => { const w = /^\d{8,64}$/.test(m.wf || '') ? m.wf : '1'.repeat(32); return `<span class="wave" aria-hidden="true">${[...w].map(x => `<i style="height:${12 + x * 9.7 | 0}%"></i>`).join('')}</span>`; };

VIEWS.chat = () => {
  if (!V.chatOpen) return put($('#chatPeers'), chatList());
  const cur = curChat(), group = cur.key === 'group', M = msgs(cur.key).slice(-200), log = $('#chatLog'), byId = Object.fromEntries(M.map(m => [m.id, m]));
  const near = log.scrollHeight - log.scrollTop - log.clientHeight < 160, switched = drawnChat !== cur.key, last = log._last || 0;
  let day = '', sep = false; const items = [], cls = {};
  M.forEach((m, n) => {
    const d = dkey(m.ts), p = M[n - 1], q = M[n + 1], me = m.from === U.key, near2 = (a, b) => a && b && a.from === b.from && dkey(a.ts) === dkey(b.ts) && b.ts - a.ts < 6e5;
    if (d !== day) items.push({ k: 'd' + d, html: `<div class="day-sep"><span>${d === today() ? 'Bugun' : d === addDays(today(), -1) ? 'Kecha' : dName(d)}</span></div>` }); day = d;
    const cut = V.newFrom && !sep && !me && m.ts > V.newFrom; if (cut) { sep = true; items.push({ k: 'yangi', html: '<div class="new-sep">Yangi xabarlar</div>' }); }
    const r = m.reply, R0 = r && (byId[r.id] || r), meta = `<span class="meta"><span class="num">${hm(m.ts)}</span>${me ? TICK : ''}</span>`, pic = m.media && m.kind !== 'audio';
    cls[m.id] = `mrow${me ? ' me' : ''}${near2(p, m) && !cut ? '' : ' a'}${near2(m, q) ? '' : ' z'}`;
    items.push({ k: m.id, html: `<div class="mrow">${group && !me ? cava(m.from) : ''}<div class="msg${pic ? ' pic' : ''}${pic && !m.text ? ' bare' : ''}" tabindex="0" data-act="msgMenu" data-id="${m.id}">${group && !me ? `<div class="who ${hueOf(m.from)}">${esc(nameOf(m.from))}</div>` : ''}${m.report ? `<div class="rep-tag">${ic('badge-check', 1)}<span>Atchot: ${esc(m.report)}</span></div>` : ''}${r ? `<button class="quote" data-act="toMsg" data-id="${esc(r.id)}"><b>${esc(nameOf(r.from))}</b><span class="ellip">${esc(R0.text || KIND[r.kind] || '')}</span></button>` : ''}${mediaHtml(m)}${m.text ? `<div class="tx break">${esc(m.text)}${meta}</div>` : meta}</div></div>` });
  });
  if (!items.length) items.push({ k: 'none', html: `<div class="hello">${cava(cur.peer)}<b>Hali xabar yo‘q</b><span>Birinchi bo‘lib yozing</span></div>` });
  if (switched) log.innerHTML = '';
  putList(log, items);
  [...log.children].forEach(n => { const c = cls[n.dataset.k]; if (c) n.className = c + (!switched && byId[n.dataset.k].ts > last || n.classList.contains('new') ? ' new' : ''); });
  log._last = M.length ? M[M.length - 1].ts : 0; drawnChat = cur.key; markWait();
  if (switched || near || M.length && M[M.length - 1].from === U.key && log._last > last) scrollChat(switched && sep);
  if (!document.hidden && unread(cur.key)) commit({ [`reads/${U.key}/c_${cur.key}`]: seenTs(msgs(cur.key)) });
};
/* hali bazaga yetmagan xabarda soat, yetganida belgi turadi */
function markWait() { const w = new Set(outbox.flatMap(o => Object.keys(o.p)).map(k => k.split('/').pop())); $$('#chatLog .mrow.me').forEach(n => n.classList.toggle('wait', w.has(n.dataset.k))); }
/* yengil menyu: xabar ustida yoki qisqich tugmasida */
function popMenu(at, items) {
  const pop = $('#pop'), b = pop.firstElementChild, r = at.getBoundingClientRect(); b.innerHTML = items.map(([act, icon, t, d, c]) => `<button class="${c || ''}" data-act="${act}" ${d}>${ic(icon)}<span>${t}</span></button>`).join(''); pop.hidden = false;
  const w = b.offsetWidth, h = b.offsetHeight, H = vv ? vv.height : innerHeight, up = r.bottom + 8 + h > H - 8, x = Math.max(10, Math.min(innerWidth - w - 10, r.left + r.width / 2 > innerWidth / 2 ? r.right - w : r.left)), y = up ? Math.max(10, r.top - 8 - h) : r.bottom + 8;
  b.style.cssText = `left:${x}px;top:${Math.min(y, H - h - 10)}px;transform-origin:${r.left + r.width / 2 > innerWidth / 2 ? 'right' : 'left'} ${up ? 'bottom' : 'top'}`;
}
$('#pop').addEventListener('click', () => { $('#pop').hidden = true; $$('.mrow.sel').forEach(x => x.classList.remove('sel')); });
{
  const log = $('#chatLog'); let s = null;                    // chapga surib javob berish
  log.addEventListener('scroll', () => { $('#toEnd').classList.toggle('show', log.scrollHeight - log.scrollTop - log.clientHeight > 260); }, { passive: true });
  log.addEventListener('contextmenu', e => { const m = e.target.closest('.msg'); if (m && matchMedia('(pointer:coarse)').matches) { e.preventDefault(); A.msgMenu(m.dataset, m); } });
  log.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('msg')) A.msgMenu(e.target.dataset, e.target); });
  log.addEventListener('pointerdown', e => { const r = e.target.closest('.mrow'); s = r && e.pointerType !== 'mouse' ? { r, x: e.clientX, y: e.clientY, d: 0, on: false } : null; });
  log.addEventListener('pointermove', e => {
    if (!s) return; const dx = e.clientX - s.x, dy = e.clientY - s.y;
    if (!s.on) { if (Math.abs(dy) > 10) { s = null; return; } if (dx > -12) return; s.on = true; s.r.classList.add('drag'); }
    const d = Math.min(0, Math.max(-72, dx + 12)); if (s.d > -46 && d <= -46) navigator.vibrate && navigator.vibrate(8); s.d = d; s.r.style.setProperty('--sw', d + 'px'); s.r.classList.toggle('arm', d <= -46);
  });
  const end = () => { if (!s) return; const { r, on, d } = s; s = null; if (!on) return; r.classList.remove('drag', 'arm'); r.style.removeProperty('--sw'); const stop = c => { c.stopPropagation(); c.preventDefault(); }; log.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => log.removeEventListener('click', stop, true), 60); if (d <= -46) A.reply({ id: r.dataset.k }); };
  log.addEventListener('pointerup', end); log.addEventListener('pointercancel', end);
}
const KIND = { image: 'Rasm', video: 'Video', audio: 'Ovozli xabar' };
function scrollChat(toNew) { const l = $('#chatLog'); requestAnimationFrame(() => { const n = toNew === true && $('.new-sep', l); l.scrollTop = n ? n.offsetTop - l.offsetTop - 70 : l.scrollHeight; }); }
function setReply(m) {
  replyTo = m; const b = $('#replyBar'); b.hidden = !m;
  if (m) { b.innerHTML = `${ic('reply')}<div class="grow"><b>${esc(nameOf(m.from))}</b><span class="ellip">${esc(m.text || KIND[m.kind])}</span></div><button class="ibtn" data-act="noReply" aria-label="Javobni bekor qilish">${ic('x')}</button>`; $('#chatInput').focus(); }
}
const replyRef = () => replyTo ? { id: replyTo.id, from: replyTo.from, text: (replyTo.text || '').slice(0, 120), kind: replyTo.kind } : null;
const inp = $('#chatInput');
function sizeInput() { inp.style.height = 'auto'; inp.style.height = Math.min(120, inp.scrollHeight) + 'px'; const has = !!inp.value.trim(); $('#sendBtn').hidden = !has; $('#micBtn').hidden = has; }
inp.addEventListener('input', sizeInput);
inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey && matchMedia('(pointer:fine)').matches) { e.preventDefault(); A.sendText(); } });

async function recStart() {
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Bu brauzer ovoz yozishni qo‘llamaydi', 'err');
  let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch { return toast('Mikrofonga ruxsat bering', 'err'); }
  const type = ['audio/mp4;codecs=mp4a.40.2', 'audio/webm;codecs=opus', 'audio/mp4', 'audio/ogg'].find(t => MediaRecorder.isTypeSupported(t)) || '';
  const r = new MediaRecorder(stream, type ? { mimeType: type, audioBitsPerSecond: 32000 } : {}), chunks = [], t0 = Date.now(), chat = curChat().key, reply = replyRef();
  r.ondataavailable = e => e.data.size && chunks.push(e.data);
  r.onstop = () => {
    clearInterval(rec.t); stream.getTracks().forEach(t => t.stop()); const keep = rec.keep, dur = (Date.now() - t0) / 1000; rec = null; $('#recRow').hidden = true; $('#composerRow').hidden = false;
    if (keep && chunks.length && dur > .7) openPreview({ kind: 'audio', blob: new Blob(chunks, { type: (r.mimeType || 'audio/webm').split(';')[0] }), dur, target: { type: 'chat', chat, reply } });
    else if (keep) toast('Juda qisqa bo‘ldi, qayta yozing');
  };
  rec = { r, keep: false, t: setInterval(() => { const s = (Date.now() - t0) / 1000; $('#recTime').textContent = mmss(s); if (s >= 180) { rec.keep = true; r.stop(); } }, 250) };
  $('#recTime').textContent = '0:00'; $('#composerRow').hidden = true; $('#recRow').hidden = false; r.start(500);
}
let player = null;
async function playVoice(d, btn) {
  if (player && player.btn === btn) { player.a.paused ? player.a.play() : player.a.pause(); return; }
  if (player) player.a.pause();
  const bars = $$('.wave i', btn.parentElement), prog = p => bars.forEach((x, n) => x.classList.toggle('on', n < p * bars.length)), icon = p => { btn.innerHTML = ic(p ? 'pause' : 'play'); };
  try {
    const a = new Audio(await mediaUrl(d.id)); player = { a, btn };
    a.ontimeupdate = () => { if (isFinite(a.duration)) prog(a.currentTime / a.duration); };
    a.onplay = () => icon(true); a.onpause = () => icon(false); a.onended = () => { icon(false); prog(0); player = null; };
    await a.play();
  } catch { toast('Ovozli xabar ochilmadi', 'err'); player = null; }
}

/* ===================== 9. AMALLAR VA FORMALAR ===================== */
const formErr = (f, t) => { const e = $('.form-err', f); e.hidden = !t; e.textContent = t || ''; if (t) e.scrollIntoView({ block: 'nearest' }); return false; };
function resetForm(id) { const f = $('#' + id); f.reset(); formErr(f, ''); return f; }
const mval = (i, v) => { i.value = v ? money(v) : ''; };
const wOpts = (sel, me) => workersOn().filter(w => me || !isMe(w.id)).map(w => `<option value="${w.id}" ${w.id === sel ? 'selected' : ''}>${esc(w.name)}</option>`).join('');
let orderGps = null;
const showOrderGps = () => { $('#orderGpsText').textContent = orderGps ? `Belgilandi, radius ${orderGps.radius} m` : 'Belgilanmagan'; };
const ruxLat = s => s.toLowerCase().replace(/[ʻ‘’'`]/g, '').replace(/[^a-z0-9]/g, '');
function suggestLogin(name, self) { const base = ruxLat(name.trim().split(/\s+/)[0] || '') || 'ishchi'; let l = base, n = 2; while (loginTaken(l, self)) l = base + n++; return l; }
function loginTaken(l, self) { return String((S.auth || {}).adminLogin || 'admin').toLowerCase() === l || list(S.workers).some(w => !w.deleted && w.id !== self && String(w.login).toLowerCase() === l); }

function orderForm(id) {
  const f = resetForm('orderForm'), o = id ? S.orders[id] : null; f.elements.id.value = id || '';
  $('#orderFormTitle').textContent = o ? 'Zakazni tahrirlash' : 'Yangi zakaz'; $('#orderSubmit').textContent = o ? 'O‘zgarishlarni saqlash' : 'Saqlash va ishchilarga yuborish';
  $$('.money-only', f).forEach(e => { e.hidden = !canMoney(); }); $('#firstAdvField').hidden = !!o; $('#orderCalc').hidden = true;
  if (o) { ['title', 'client', 'phone', 'deadline', 'address', 'note'].forEach(k => { f.elements[k].value = o[k] || ''; }); mval(f.elements.total, o.total); }
  orderGps = o && o.gps ? { ...o.gps } : null; showOrderGps();
  $('#orderWorkers').innerHTML = workersOn().length ? `<button type="button" class="chip" data-act="allWorkers">Hammasi</button>` + workersOn().map(w => `<label class="chip"><input type="checkbox" name="w" value="${w.id}" ${o && (o.workers || {})[w.id] ? 'checked' : ''}>${esc(w.name)}</label>`).join('') : '<span class="mut small">Avval ishchi qo‘shing</span>';
  openSheet('sh-order');
}
function workerForm(id) {
  const f = resetForm('workerForm'), w = id ? worker(id) : null, E = f.elements; E.id.value = id || '';
  $('#workerFormTitle').textContent = w ? 'Ishchini tahrirlash' : 'Yangi ishchi'; $('#salaryDateLabel').textContent = w ? 'Yangi oylik qaysi sanadan' : 'Ish boshlagan sana';
  E.date.value = w ? today().slice(0, 7) + '-01' : today(); E.salary.closest('.grid2').hidden = !canMoney() || isMe(id); E.card.closest('.field').hidden = !canMoney();
  if (w) { ['name', 'phone', 'position', 'card', 'login', 'pass', 'note'].forEach(k => { E[k].value = w[k] || ''; }); mval(E.salary, salaryAt(w, today())); }
  if (!E.pass.value) E.pass.value = gen(); if (w && !w.login) E.login.value = suggestLogin(w.name, id);
  f.dataset.auto = w ? '' : '1'; salaryCalc(); openSheet('sh-worker');
}
function salaryCalc() { const v = digits($('#workerForm').elements.salary.value), c = $('#salaryCalc'), ym = today().slice(0, 7); c.hidden = !v; c.innerHTML = `1 kun: ${som(v / workdays(ym))} (${mName(ym)}da ${workdays(ym)} ish kuni)`; }
function creds(id) {
  const w = worker(id); if (!w) return;
  openDyn('Login tayyor', () => `<p>${esc(w.name)} shu login va parol bilan kiradi:</p><div class="card"><div class="kv"><span>Login</span><span style="font-size:20px">${esc(w.login)}</span></div><div class="kv"><span>Parol</span><span style="font-size:20px">${esc(w.pass)}</span></div></div><button class="btn hot big" data-act="shareCreds" data-id="${id}">${ic('share-2')}<span>Ishchiga yuborish</span></button>`);
}
async function share(text, title) { if (navigator.share) { try { await navigator.share({ title, text }); } catch { /* bekor qilindi */ } return; } try { await navigator.clipboard.writeText(text); toast('Nusxa olindi, xohlagan joyga joylang'); } catch { toast('Nusxa olinmadi', 'err'); } }
function cashForm(o = {}) {
  const f = resetForm('cashForm'), E = f.elements; E.worker.innerHTML = wOpts(o.w); E.date.value = today(); E.month.value = o.m || today().slice(0, 7);
  if (o.type) E.type.value = o.type; if (o.amount) mval(E.amount, o.amount); cashSync(); openSheet('sh-cash');
}
function cashSync() { const t = $('#cashForm').elements.type.value, w = !['kirim', 'chiqim'].includes(t); $('#cashWorkerField').hidden = !w; $('#cashMonthField').hidden = !w; $('#cashHint').textContent = { bonus: 'Bonus ishchi balansiga qo‘shiladi, kassadagi pulga tegmaydi.', jarima: 'Jarima ishchi balansidan ayriladi, kassadagi pulga tegmaydi.', avans: 'Kassadan chiqadi va ishchi oyligidan ayriladi.', oylik: 'Kassadan chiqadi va ishchi balansini yopadi.' }[t] || ''; }
function manualForm(d = {}) { const f = resetForm('manualForm'), E = f.elements; if (!workersOn().length) return toast('Avval ishchi qo‘shing', 'err'); E.worker.innerHTML = wOpts(d.w); E.date.value = d.d || (view === 'davomat' ? V.date : today()); E.date.max = today(); manualCalc(); openSheet('sh-manual'); }
function manualCalc() { const E = $('#manualForm').elements; if (!E.in.value || !E.out.value || !E.date.value) return; const a = at(E.date.value, E.in.value); let b = at(E.date.value, E.out.value); if (b <= a) b += 864e5; const h = (b - a) / 36e5, has = dayInfo(E.date.value, E.worker.value).shifts.length; $('#manualCalc').innerHTML = `${hText(h)} — <b>${stavkaFor(h)} kun</b>${b - a > 0 && E.out.value <= E.in.value ? ' (ertasi kuni ketgan)' : ''}${has ? '<br><span class="warn">Bu kunda yozuv bor, yangisi uning o‘rniga yoziladi.</span>' : ''}`; }
/* bazadagi rasm, video va ovozlar hajmi (MB); eski yozuvlarda hajmi yozilmagan, taxmin qilinadi */
const mediaOf = () => new Map([...list(S.reports), ...chatNodes(R).flatMap(x => list(x[1]))].filter(m => m.media).map(m => [m.media, (m.size || { image: 3e5, audio: 2e5 }[m.kind] || 6e6) * 1.35]));
const mediaMb = () => Math.round([...mediaOf().values()].reduce((a, b) => a + b, 0) / 1e6);
async function dropMedia(id) { if (!id) return; const used = [...list(S.reports), ...chatNodes(R).flatMap(x => list(x[1]))].some(m => m.media === id); if (used) return; idbDo('readwrite', s => s.delete(id)); try { await db(`samrafMedia/${id}`, { method: 'DELETE' }); } catch { /* keyin tozalanadi */ } }

const A = {
  go: d => { if (d.v === 'kunlar') V.calW = ''; go(d.v); }, back: () => talking() ? closeChat() : goBack(), closeSheet: () => closeSheet(),
  confirmNo: () => closeSheet('sh-confirm'), confirmYes: () => { const f = confirmFn; confirmFn = null; closeSheet('sh-confirm'); f && f(); },
  togglePass: (d, b) => { const i = $('#passInput'), s = i.type === 'password'; i.type = s ? 'text' : 'password'; b.innerHTML = ic(s ? 'eye-off' : 'eye'); },
  logout: async () => { if (outbox.length) await Promise.race([flush(), sleep(4000)]); ask(outbox.length ? `Internet yo‘q: ${outbox.length} ta yozuv hali yuborilmagan. Chiqsangiz, ular o‘chadi.` : 'Ilovadan chiqasizmi?', 'Chiqish', logout); },
  openNotifs: () => { const seen = readTs('notif'); openDyn('Bildirishnomalar', () => { const N = myNotes().slice(0, 60); return N.length ? notesHtml(N) : `<div class="empty">${ic('bell')}<b>Hozircha jim</b>Yangi voqealar shu yerda chiqadi.</div>`; }); if (myNotes().some(n => n.ts > seen)) commit({ [`reads/${U.key}/notif`]: seenTs(myNotes()) }); },
  delNote: d => commit(isCrew() ? { [`reads/${U.key}/hid/${d.id}`]: 1 } : { ['notifications/' + d.id]: null }),
  clearNotes: () => ask('Hamma bildirishnomalar o‘chirilsinmi?', 'O‘chirish', () => { commit(isCrew() ? { [`reads/${U.key}/clr`]: seenTs(myNotes()), [`reads/${U.key}/hid`]: null } : Object.fromEntries(myNotes().map(n => ['notifications/' + n.id, null]))); toast('Tozalandi'); }),
  noteGo: d => { closeSheet('sh-dyn'); if (d.v && TITLES.hasOwnProperty(d.v)) go(d.v); },
  /* davomat */
  dayOff: d => { const on = !isOff(d.d), ym = d.d.slice(0, 7), n = workdays(ym) + (on ? -1 : 1);
    ask(`${dFull(d.d)} ${on ? 'hammaga dam olish kuni bo‘lsinmi? Bu kuni kelmaganlar qizil bo‘lmaydi' : 'yana ish kuni bo‘lsinmi'}. ${mName(ym)}da ${n} ish kuni bo‘ladi, 1 kunlik haq shunga bo‘lib hisoblanadi.`, on ? 'Dam olish kuni' : 'Ish kuni', () => { commit({ ['settings/off/' + d.d]: on || null, ...(d.d >= today() ? Object.assign({}, ...workersOn().map(w => note(w.id, `${dFull(d.d)}: ${on ? 'dam olish kuni' : 'ish kuni'}`, 'kalendar'))) : {}) }); toast(on ? 'Dam olish kuni belgilandi' : 'Ish kuniga qaytarildi'); }); },
  excuse: d => { const on = !excused(d.d, d.w); commit({ [`plans/${d.d}/${d.w}`]: on ? { v: 'no', reason: 'Ruxsat olgan', ts: now() } : null, ...note(d.w, `${dName(d.d)}: ${on ? 'ruxsat olgan deb belgilandi' : 'ruxsat bekor qilindi'}`, 'kalendar') }); toast(on ? 'Ruxsat belgilandi' : 'Ruxsat bekor qilindi'); },
  calDay: d => { V.date = d.d; render(true); }, calToday: () => { V.date = today(); V.ym = today().slice(0, 7); render(true); }, calMonth: d => { V.ym = addMonth(V.ym, +d.n); render(true); },
  openDay: d => daySheet(d.w, d.d), openNow: d => daySheet(d.w, d.d),
  setStavka: d => commit({ [`attendance/${d.d}/${d.w}/override`]: d.v === 'auto' ? null : +d.v }),
  zeroUnder: d => { const p = {}; workersOn().forEach(w => { const i = dayInfo(d.d, w.id); if (i.shifts.length && !i.open && i.hours < 2 && i.stavka > 0) p[`attendance/${d.d}/${w.id}/override`] = 0; }); commit(p); toast('2 soatga yetmaganlar 0 kun qilindi'); },
  bossClose: d => { const s = S.attendance[d.d][d.w].shifts[d.id], e = d.d === today() ? now() : Math.max(s.in, at(d.d, cfg('workEnd'))); ask(`Smena ${hm(e)} da yopilsinmi?`, 'Yopish', () => commit({ [`attendance/${d.d}/${d.w}/shifts/${d.id}/out`]: e, ...note(d.w, `Boshliq ${dName(d.d)} smenangizni ${hm(e)} da yopdi`, 'kalendar') })); },
  delShift: d => ask('Shu smena o‘chirilsinmi? Ish kuni qayta hisoblanadi.', 'O‘chirish', () => commit({ [`attendance/${d.d}/${d.w}/shifts/${d.id}`]: null })),
  newManual: d => manualForm(d),
  /* xarita */
  pickWorkplace: () => openPicker({ title: 'Asosiy ish joyi', named: true, name: (S.workplace || {}).name || '', g: S.workplace, save: g => { commit({ workplace: { ...g, name: $('#pickerName').value.trim() || 'Asosiy ish joyi' }, ...Object.assign({}, ...workersOn().map(w => note(w.id, 'Boshliq asosiy ish joyini belgiladi', 'bugun'))) }); toast('Ish joyi saqlandi'); if (MAPS.liveMap) MAPS.liveMap.m.setView([g.lat, g.lng], 16); } }),
  pickOrderGps: () => openPicker({ title: 'Zakaz joyi', g: orderGps, save: g => { orderGps = g; showOrderGps(); } }),
  pickerHere: async (d, b) => { b.classList.add('busy'); try { const g = await getPos(); setPick(g.lat, g.lng, true); toast(`Joy aniqlandi (${g.acc} m aniqlikda)`); } catch (e) { toast(gpsErr(e), 'err'); } b.classList.remove('busy'); },
  pickerSave: () => { if (!PK.g) return toast('Avval xaritadan joyni belgilang', 'err'); const g = { lat: PK.g.lat, lng: PK.g.lng, radius: +$('#pickerRadius').value }, s = PK.save; closeSheet('sh-picker'); s(g); },
  placeGo: d => { lookAt = [+d.lat, +d.lng]; go('xarita'); },
  flyTo: d => { const M = MAPS.liveMap; if (M) { M.m.setView([+d.lat, +d.lng], 17); $('#liveMap').scrollIntoView({ block: 'center', behavior: 'smooth' }); } },
  /* zakaz */
  newOrder: () => orderForm(), editOrder: d => orderForm(d.id), openOrder: d => orderSheet(d.id), orderTab: d => { V.orderTab = d.v; render(true); },
  allWorkers: (d, b) => { const c = $$('#orderWorkers input'), on = !c.every(x => x.checked); c.forEach(x => { x.checked = on; }); },
  orderStatus: d => {
    const o = S.orders[d.id]; if (!o || o.status === d.v) return;
    const p = { [`orders/${d.id}/status`]: d.v }; if (d.v === 'done') p[`orders/${d.id}/doneAt`] = now();
    if (isBoss()) Object.keys(o.workers || {}).filter(activeWorker).forEach(w => Object.assign(p, note(w, `“${o.title}”: ${STAT[d.v][0].toLowerCase()}`, 'ishlar'))); else Object.assign(p, note('boss', `${U.name}: “${o.title}” ${d.v === 'ready' ? 'tayyor bo‘ldi' : 'ishi boshlandi'}`, 'zakaz'));
    commit(p); chime('ok'); toast(`Holati: ${STAT[d.v][0]}`);
  },
  delOrder: d => ask('Zakaz o‘chirilsinmi? Olingan avanslar kassada qoladi.', 'O‘chirish', () => { closeSheet('sh-dyn'); commit({ ['orders/' + d.id]: null }); toast('Zakaz o‘chirildi'); }),
  newPay: d => { const f = resetForm('payForm'), o = S.orders[d.id], n = pays(o).length + 1; f.elements.orderId.value = d.id; f.elements.date.value = today(); $('#payTitle').textContent = n + '-avansni qabul qilish'; $('#payInfo').innerHTML = `${esc(o.title)}: qoldi ${som(o.total - paid(o))}`; openSheet('sh-pay'); },
  delPay: d => ask('To‘lov o‘chirilsinmi? Kassadan ham olib tashlanadi.', 'O‘chirish', () => { const c = list(S.cash).find(x => x.payId === d.p); commit({ [`orders/${d.id}/payments/${d.p}`]: null, ...(c ? { ['cash/' + c.id]: null } : {}) }); }),
  receipt: d => receipt(d.id), report: d => pickMedia('any', { type: 'report', orderId: d.id || '' }),
  delReport: d => ask('Atchot o‘chirilsinmi?', 'O‘chirish', () => { const m = S.reports[d.id].media; commit({ ['reports/' + d.id]: null }); dropMedia(m); }),
  paperPrint: () => { document.body.classList.add('printing'); setTimeout(() => { print(); document.body.classList.remove('printing'); }, 60); }, paperShare: () => share(paperText, paperName),
  /* kassa */
  newCash: () => cashForm(), cashMonth: d => { V.kYm = addMonth(V.kYm, +d.n); render(true); }, payslip: d => payslip(d.w, d.m), excel,
  paySalary: d => { closeSheet('sh-paper'); cashForm({ type: 'oylik', w: d.w, m: d.m, amount: monthStats(d.w, d.m).net }); },
  delCash: d => ask('Amaliyot o‘chirilsinmi?', 'O‘chirish', () => { const c = S.cash[d.id], p = { ['cash/' + d.id]: null }; if (c.orderId && c.payId && ((S.orders || {})[c.orderId] || {}).payments) p[`orders/${c.orderId}/payments/${c.payId}`] = null; commit(p); }),
  barTip: (d, el) => { $$('.chart .hit').forEach(x => x.classList.toggle('on', x === el)); const [a, b, c] = d.t.split('|'); $('#barTip').innerHTML = tipText(esc(a), +b, +c); },
  /* zayavka */
  reqTab: d => { V.reqTab = d.v; render(true); }, newRequest: () => { const f = resetForm('requestForm'); f.elements.date.value = addDays(today(), 1); reqSync(); openSheet('sh-request'); },
  decide: d => {
    const r = S.requests[d.id]; if (!r || r.status !== 'pending' || isMe(r.workerId)) return; const ok = d.v === 'ok'; if (ok && r.type === 'avans' && !canMoney()) return toast('Avansni boshliq tasdiqlaydi', 'err'); const p = { [`requests/${d.id}/status`]: d.v, [`requests/${d.id}/by`]: U.key };
    if (ok && r.type === 'avans') p['cash/c_' + d.id] = { type: 'avans', amount: r.amount, workerId: r.workerId, date: today(), month: today().slice(0, 7), note: r.text || 'Zayavka bo‘yicha', ts: now(), by: U.key };
    if (ok && r.type === 'ruxsat' && r.date) p[`plans/${r.date}/${r.workerId}`] = { v: 'no', reason: 'Ruxsat olgan', ts: now() };
    Object.assign(p, note(r.workerId, `${REQ[r.type]} so‘rovingiz ${ok ? 'tasdiqlandi' : 'rad etildi'}${r.type === 'avans' ? ': ' + money(r.amount) + ' so‘m' : ''}`, 'men')); commit(p); toast(ok ? (r.type === 'avans' ? 'Tasdiqlandi va kassaga yozildi' : 'Tasdiqlandi') : 'Rad etildi');
  },
  /* instrument va ombor */
  newTool: () => { resetForm('toolForm').elements.id.value = ''; $('#toolFormTitle').textContent = 'Yangi instrument'; openSheet('sh-tool'); },
  editTool: d => { const f = resetForm('toolForm'), t = S.tools[d.id]; f.elements.id.value = d.id; ['name', 'qty', 'code'].forEach(k => { f.elements[k].value = t[k] ?? ''; }); $('#toolFormTitle').textContent = 'Instrumentni tahrirlash'; openSheet('sh-tool'); },
  delTool: d => ask('Instrument ro‘yxatdan o‘chirilsinmi?', 'O‘chirish', () => commit({ ['tools/' + d.id]: null })),
  giveTool: d => { if (!workersOn().length) return toast('Avval ishchi qo‘shing', 'err'); const f = resetForm('giveForm'), t = S.tools[d.id]; f.elements.id.value = d.id; f.elements.worker.innerHTML = wOpts('', 1); f.elements.qty.max = free(t); $('#giveInfo').textContent = `${t.name}: omborda ${free(t)} ta bor`; openSheet('sh-give'); },
  toolBack: d => { const t = S.tools[d.id], q = t.holders[d.w].qty; ask(`${nameOf(d.w)} ${q} ta “${t.name}”ni qaytardimi?`, 'Ha, qaytardi', () => commit({ [`tools/${d.id}/holders/${d.w}`]: null })); },
  newMaterial: () => { resetForm('materialForm').elements.id.value = ''; $('#materialFormTitle').textContent = 'Yangi material'; openSheet('sh-material'); },
  editMaterial: d => { const f = resetForm('materialForm'), m = S.materials[d.id]; f.elements.id.value = d.id; ['name', 'qty', 'unit', 'min'].forEach(k => { f.elements[k].value = m[k] ?? ''; }); $('#materialFormTitle').textContent = 'Materialni tahrirlash'; openSheet('sh-material'); openDel(d.id); },
  stock: d => { const m = S.materials[d.id]; commit({ [`materials/${d.id}/qty`]: Math.max(0, +(Number(m.qty) + +d.n).toFixed(3)) }); },
  delMaterial: d => ask('Material o‘chirilsinmi?', 'O‘chirish', () => { closeSheet('sh-material'); commit({ ['materials/' + d.id]: null }); }),
  /* ishchilar */
  newWorker: () => workerForm(), editWorker: d => workerForm(d.id), showCreds: d => creds(d.id),
  shareCreds: d => { const w = worker(d.id); share(`SamRaf Davomat ilovasi\n${location.origin + location.pathname}\nLogin: ${w.login}\nParol: ${w.pass}`, 'SamRaf Davomat'); },
  leads: () => openDyn('Admin huquqi berish', leadsHtml),
  tgAgain: () => { closeSheet('sh-dyn'); tgSaid = ''; },
  leadKassa: () => commit({ 'settings/prorabKassa': !cfg('prorabKassa') }),
  lead: d => { const on = !isLead(d.id), n = nameOf(d.id); if (shield !== 'ok') return checkShield().then(net => net && shield === 'ok' ? A.lead(d) : toast(net ? 'Hozircha ishlamaydi: baza hali yangilanmagan' : SYNC_ERR.off, 'err'));
    ask(on ? `${n} admin bo‘lsinmi? U ishchilar, zakazlar va davomatni boshqaradi${cfg('prorabKassa') ? ', kassa va hamma oyliklarni ko‘radi' : ''}.` : `${n}dan admin huquqi olinsinmi? U oddiy ishchi bo‘lib qoladi.`, on ? 'Huquq berish' : 'Olib qo‘yish', () => { commit({ ['leads/' + d.id]: on || null, ...note(d.id, on ? 'Boshliq sizga admin huquqini berdi' : 'Admin huquqingiz olindi', on ? 'davomat' : 'bugun') }); toast(on ? `${n} endi admin` : 'Admin huquqi olindi'); }); },
  delWorker: d => ask(`${nameOf(d.id)} o‘chirilsinmi? U endi ilovaga kira olmaydi, eski hisoblari saqlanadi.`, 'O‘chirish', () => { const p = { [`workers/${d.id}/deleted`]: true, ...((S.leads || {})[d.id] && !isCrew() ? { ['leads/' + d.id]: null } : {}) }, c = ((R.boss || {}).creds || {})[d.id]; Object.entries(S.orders || {}).forEach(([o, v]) => { if ((v.workers || {})[d.id] && isLive(v)) p[`orders/${o}/workers/${d.id}`] = null; }); commitDb({ ...toDb(p), ...(c ? { [credPath(d.id)]: null, ['roles/' + c.uid]: null } : {}) }).then(() => { if (c && !outbox.length) dropAccount(c); }); toast('Ishchi o‘chirildi'); }),
  /* sozlama */
  askNotif: async () => { const r = await Notification.requestPermission(); render(true); if (r === 'granted') { toast('Bildirishnomalar yoqildi'); sysNote('SamRaf Davomat', 'Bildirishnomalar shu ko‘rinishda keladi'); } },
  install: () => { if (installEv) { installEv.prompt(); installEv = null; } else openDyn('Telefonga o‘rnatish', () => '<div class="card"><h3>iPhone</h3><p>Safari’da oching, pastdagi “Ulashish” tugmasini bosing, “Bosh ekranga qo‘shish”ni tanlang.</p></div><div class="card"><h3>Android</h3><p>Chrome’da oching, o‘ng yuqoridagi uch nuqtani bosing, “Ilovani o‘rnatish”ni tanlang.</p></div>'); },
  refresh: () => reload().then(ok => toast(ok ? 'Ma’lumotlar yangilandi' : SYNC_ERR[syncState] || SYNC_ERR.off, ok ? '' : 'err')),

  backup: () => saveFile(`SamRaf_zaxira_${today()}.json`, JSON.stringify(S, null, 1), 'application/json'),
  fresh: () => openDyn('Toza boshlash', freshHtml),
  cleanMedia: () => ask('30 kundan eski rasm, video va ovozli xabarlar bazadan o‘chirilsinmi? Qaytarib bo‘lmaydi.', 'O‘chirish', () => { const lim = now() - 30 * 864e5, p = {}, ids = new Set(); list(S.reports).forEach(r => { if (r.ts < lim && r.media) { p['reports/' + r.id] = null; ids.add(r.media); } }); const q = toDb(p); chatNodes(R).forEach(([c, o]) => list(o).forEach(m => { if (m.ts < lim && m.media) { q[`${c}/${m.id}`] = null; ids.add(m.media); } })); if (!ids.size) return toast('Eski media yo‘q'); commitDb(q); ids.forEach(dropMedia); toast(`${ids.size} ta fayl o‘chirildi`); }),
  importOld: () => ask('Shu telefondagi eski ilova ma’lumotlari (ishchi, zakaz, davomat, kassa) qo‘shilsinmi?', 'Ko‘chirish', () => {
    const g = k => lsGet(`sr_${k}_v4`, null), N = fromLegacy({ workers: g('workers') || [], attendance: g('attendance') || {}, orders: g('orders') || [], advances: g('advances') || [], generalExpenses: g('expenses') || [], inventory: g('inventory') || [], tools: g('tools') || [], workshopGPS: g('gps') }), p = {};
    ['workers', 'orders', 'cash', 'materials', 'tools'].forEach(c => { for (const k in N[c]) if (!((S[c] || {})[k])) p[`${c}/${k}`] = N[c][k]; });
    for (const d in N.attendance) for (const w in N.attendance[d]) if (!((S.attendance || {})[d] || {})[w]) p[`attendance/${d}/${w}`] = N.attendance[d][w];
    if (N.workplace && !S.workplace) p.workplace = N.workplace;
    commit(p); toast('Ko‘chirildi. Yangi ishchilarga login bering.');
  }),
  /* ishchi */
  checkIn, checkOut, wMonth: d => { V.wYm = addMonth(V.wYm, +d.n); V.wDate = V.wYm === today().slice(0, 7) ? today() : V.wYm + '-01'; render(true); }, wDay: d => { V.wDate = d.d; render(true); }, wkDay: d => { V.date = d.d; render(true); daySheet(d.w, d.d); },
  stillWorking: () => { local.snooze = Date.now() + 36e5; lsSet(LS_LOCAL, local); $('#banner').hidden = true; },
  /* chat */
  chatTo: d => openChat(d.p), popClose: () => {}, toEnd: () => { const l = $('#chatLog'); l.scrollTo({ top: l.scrollHeight, behavior: 'smooth' }); },
  attach: (d, b) => popMenu(b, [['pickMedia', 'image', 'Rasm', 'data-kind="image"'], ['pickMedia', 'video', 'Video', 'data-kind="video"']]),
  msgMenu: (d, b) => {
    if (String(getSelection()) || !$('#pop').hidden) return; const m = (S.messages[curChat().key] || {})[d.id]; if (!m) return;
    b.closest('.mrow').classList.add('sel');
    popMenu(b, [['reply', 'reply', 'Javob berish', `data-id="${d.id}"`], ...(m.text ? [['copyMsg', 'copy', 'Nusxa olish', `data-id="${d.id}"`]] : []), ...(m.from === U.key || U.role === 'admin' ? [['delMsg', 'trash-2', 'O‘chirish', `data-id="${d.id}"`, 'bad']] : [])]);
  },
  copyMsg: async d => { try { await navigator.clipboard.writeText(S.messages[curChat().key][d.id].text); toast('Nusxa olindi'); } catch { toast('Nusxa olinmadi', 'err'); } },
  toMsg: d => { const n = $(`#chatLog [data-k="${CSS.escape(d.id)}"]`); if (!n) return toast('Bu xabar o‘chirilgan', 'err'); n.scrollIntoView({ block: 'center', behavior: 'smooth' }); n.classList.remove('flash'); void n.offsetWidth; n.classList.add('flash'); },
  sendText: () => { const t = inp.value.trim(); if (!t) return; const r = replyRef(); inp.value = ''; sizeInput(); setReply(null); commit(msgPatch(curChat().key, { text: t.slice(0, 4000), ...(r ? { reply: r } : {}) })); render(true); scrollChat(); inp.focus(); },
  reply: d => setReply({ ...S.messages[curChat().key][d.id], id: d.id }), noReply: () => setReply(null),
  delMsg: d => ask('Xabar hammada o‘chirilsinmi?', 'O‘chirish', () => { const c = curChat().key, m = (S.messages[c] || {})[d.id]; commit({ [`messages/${c}/${d.id}`]: null }); if (m) dropMedia(m.media); }),
  pickMedia: d => pickMedia(d.kind, { type: 'chat', chat: curChat().key, reply: replyRef() }),
  recStart, recStop: () => { if (rec) { rec.keep = true; rec.r.stop(); } }, recCancel: () => { if (rec) { rec.keep = false; rec.r.stop(); } }, playVoice,
  openMedia: async (d, b) => { const pl = $('.play', b); if (pl) { pl.classList.add('busy'); pl.innerHTML = ic('refresh-cw'); } try { const u = await mediaUrl(d.id); $('#zoomBox').innerHTML = d.kind === 'video' ? `<video src="${u}" controls autoplay playsinline></video>` : `<img src="${u}" alt="Rasm">`; openSheet('sh-zoom'); } catch { toast('Media ochilmadi', 'err'); } if (pl) { pl.classList.remove('busy'); pl.innerHTML = ic('play'); } },
  previewCancel: () => closeSheet('sh-preview'), previewSend: sendPreview
};
function resetForm2(id) { $('#' + id).reset(); }
function openDel(id) { let b = $('#matDel'); if (!b) { b = document.createElement('button'); b.type = 'button'; b.id = 'matDel'; b.className = 'btn danger'; b.dataset.act = 'delMaterial'; b.textContent = 'Materialni o‘chirish'; $('#materialForm .sheet-b').append(b); } b.dataset.id = id; b.hidden = false; }
function reqSync() { const E = $('#requestForm').elements; $('#reqAmountField').hidden = E.type.value !== 'avans'; $('#reqDateField').hidden = E.type.value !== 'ruxsat'; }

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
  if (b.id !== 'matDel' && b.dataset.act === 'newMaterial' && $('#matDel')) $('#matDel').hidden = true;
  const f = A[b.dataset.act]; if (f) { if (b.tagName !== 'A') e.preventDefault(); f(b.dataset, b, e); }
});
/* bosilganda: jez tugma yaltiraydi, po'lat tugmada to'lqin yuradi */
document.addEventListener('pointerdown', e => { const b = e.target.closest('.btn'); if (!b || b.disabled) return; const r = b.getBoundingClientRect(), s = document.createElement('i'), z = Math.max(r.width, r.height) * 2.1; if (b.classList.contains('hot')) s.className = 'glint'; else { s.className = 'rip'; s.style.cssText = `width:${z}px;height:${z}px;left:${e.clientX - r.left}px;top:${e.clientY - r.top}px`; } b.append(s); setTimeout(() => s.remove(), 640); });
/* pul maydonlari: 4500000 -> 4 500 000 */
document.addEventListener('input', e => {
  const i = e.target; if (!i.matches) return;
  if (i.matches('[data-money]')) { const v = digits(i.value); i.value = v ? money(v) : ''; }
  const f = i.form; if (!f) return; const fid = f.getAttribute('id');
  if (fid === 'orderForm') { const t = digits(f.elements.total.value), a = f.elements.id.value ? paid(S.orders[f.elements.id.value] || {}) : digits(f.elements.advance.value), c = $('#orderCalc'); c.hidden = !t || !canMoney(); c.innerHTML = `Avansdan keyin qoladi: <b>${som(t - a)}</b>`; }
  if (fid === 'workerForm') { const E = f.elements; if (i.name === 'name' && f.dataset.auto) E.login.value = i.value.trim() ? suggestLogin(i.value) : ''; if (i.name === 'login') f.dataset.auto = ''; if (i.name === 'salary') salaryCalc(); }
  if (fid === 'manualForm') manualCalc();
});
document.addEventListener('change', e => { const i = e.target, fid = i.form && i.form.getAttribute('id'); if (fid === 'cashForm') cashSync(); if (fid === 'requestForm') reqSync(); if (fid === 'manualForm') manualCalc(); if (i.id === 'calWho') { V.calW = i.value; i.blur(); render(true); } if (i.dataset && i.dataset.set) commit({ ['settings/' + i.dataset.set]: i.checked }); });

const F = {
  orderForm(f, E) {
    const id = E.id.value || uid('o'), old = (S.orders || {})[E.id.value], title = E.title.value.trim(), client = E.client.value.trim(), total = digits(E.total.value), adv = digits(E.advance.value);
    if (!title) return formErr(f, 'Zakaz nomini yozing'); if (!client) return formErr(f, 'Mijoz ismini yozing'); if (canMoney() && !total) return formErr(f, 'Kelishilgan summani yozing'); if (!old && adv > total && canMoney()) return formErr(f, 'Avans kelishilgan summadan katta');
    const ws = Object.fromEntries($$('input[name=w]:checked', f).map(c => [c.value, true])), base = `orders/${id}/`, d = { title, client, phone: E.phone.value.trim(), deadline: E.deadline.value, address: E.address.value.trim(), note: E.note.value.trim(), gps: orderGps, workers: ws }, p = {};
    if (old) { for (const k in d) p[base + k] = d[k] === null ? null : d[k]; if (canMoney()) p[base + 'total'] = total; }
    else {
      const o = { ...d, total: canMoney() ? total : 0, status: 'new', createdAt: now(), by: U.key };
      if (adv && canMoney()) { const pid = uid('p'); o.payments = { [pid]: { amount: adv, date: today(), note: '', ts: now(), by: U.key } }; p['cash/c_' + pid] = { type: 'kirim', amount: adv, date: today(), note: `${title}: 1-avans`, orderId: id, payId: pid, ts: now(), by: U.key }; }
      p['orders/' + id] = o;
    }
    const fresh = Object.keys(ws).filter(w => !old || !(old.workers || {})[w]); fresh.forEach(w => Object.assign(p, note(w, `Yangi ish: “${title}”${d.address ? ', ' + d.address : ''}`, 'ishlar')));
    commit(p); chime('ok'); toast(old ? 'Zakaz yangilandi' : fresh.length ? `Zakaz ${fresh.length} ishchiga yuborildi` : 'Zakaz saqlandi'); return true;
  },
  payForm(f, E) {
    const id = E.orderId.value, o = S.orders[id], a = digits(E.amount.value), left = o.total - paid(o); if (!a) return formErr(f, 'Summani yozing'); if (a > left) return formErr(f, `Qoldiqdan ko‘p: ko‘pi bilan ${money(left)} so‘m`);
    const pid = uid('p'), date = E.date.value || today(), nt = E.note.value.trim(), n = pays(o).length + 1;
    commit({ [`orders/${id}/payments/${pid}`]: { amount: a, date, note: nt, ts: now(), by: U.key }, ['cash/c_' + pid]: { type: 'kirim', amount: a, date, note: `${o.title}: ${n}-avans${nt ? ', ' + nt : ''}`, orderId: id, payId: pid, ts: now(), by: U.key } }); chime('ok'); toast('Qabul qilindi va kassaga yozildi'); return true;
  },
  async workerForm(f, E) {
    const id = E.id.value || uid('w'), old = worker(E.id.value), name = E.name.value.trim(), login = E.login.value.trim().toLowerCase(), pass = E.pass.value.trim(), sal = digits(E.salary.value), date = E.date.value || today();
    if (!name) return formErr(f, 'Ismini yozing'); if (canMoney() && !sal) return formErr(f, 'Oylik maoshni yozing'); if (!login || !pass) return formErr(f, 'Login va parolni yozing'); if (!okLogin(login)) return formErr(f, 'Login faqat lotin harfi va raqamdan iborat bo‘lsin'); if (loginTaken(login, id)) return formErr(f, 'Bu login band, boshqasini yozing');
    const newCred = !old || old.login !== login || old.pass !== pass; if (newCred && pass.length < 8) return formErr(f, AUTH_ERR.WEAK_PASSWORD);
    const d = { name, phone: E.phone.value.trim(), position: E.position.value.trim(), card: E.card.value.trim(), note: E.note.value.trim() }, p = {};
    if (old) {
      for (const k in d) p[`workers/${id}/${k}`] = d[k];
      if (canMoney() && !isMe(id) && sal !== salaryAt(old, date)) { const h = { ...(old.salaryHistory || { '2000-01-01': old.salary || sal }) }; Object.keys(h).filter(k => k >= date).forEach(k => delete h[k]); h[date] = sal; p[`workers/${id}/salaryHistory`] = h; p[`workers/${id}/salary`] = sal; Object.assign(p, note(id, `Oyligingiz ${dName(date)}dan ${money(sal)} so‘m`, 'men')); }
    } else p['workers/' + id] = { ...d, salary: sal, startDate: date, createdAt: now() };
    if (newCred) await saveCreds(id, { login, pass }, toDb(p)); else commit(p);
    if (newCred) setTimeout(() => creds(id), 60); else toast('Saqlandi');
    return true;
  },
  manualForm(f, E) {
    const w = E.worker.value, date = E.date.value; if (!date || !E.in.value || !E.out.value) return formErr(f, 'Sana va vaqtlarni to‘ldiring'); if (date > today()) return formErr(f, 'Kelajak kunni kiritib bo‘lmaydi');
    const a = at(date, E.in.value); let b = at(date, E.out.value); if (b <= a) b += 864e5; const h = (b - a) / 36e5;
    commit({ [`attendance/${date}/${w}`]: { shifts: { [uid('s')]: { in: a, out: b, manual: true, note: E.note.value.trim(), by: U.key, ts: now() } } }, ...note(w, `${dName(date)} uchun vaqtingiz kiritildi: ${E.in.value}–${E.out.value}, ${stavkaFor(h)} kun`, 'kalendar') }); toast('Yozib qo‘yildi'); return true;
  },
  cashForm(f, E) {
    const type = E.type.value, a = digits(E.amount.value), w = !['kirim', 'chiqim'].includes(type), date = E.date.value || today(); if (!a) return formErr(f, 'Summani yozing'); if (w && !E.worker.value) return formErr(f, 'Ishchini tanlang');
    commit({ ['cash/' + uid('c')]: { type, amount: a, date, note: E.note.value.trim(), ts: now(), by: U.key, ...(w ? { workerId: E.worker.value, month: E.month.value || date.slice(0, 7) } : {}) }, ...(w ? note(E.worker.value, `${CASH[type][0]}: ${money(a)} so‘m${E.note.value.trim() ? ' — ' + E.note.value.trim() : ''}`, 'men') : {}) }); chime('ok'); toast('Kassaga yozildi'); return true;
  },
  toolForm(f, E) { const id = E.id.value, n = E.name.value.trim(), q = Math.floor(+E.qty.value); if (!n) return formErr(f, 'Nomini yozing'); if (!(q > 0)) return formErr(f, 'Sonini yozing'); if (id) { const t = S.tools[id], g = t.qty - free(t); if (q < g) return formErr(f, `Ishchilarda ${g} ta bor, undan kam bo‘lmaydi`); } const b = `tools/${id || uid('t')}`; commit(id ? { [b + '/name']: n, [b + '/qty']: q, [b + '/code']: E.code.value.trim() } : { [b]: { name: n, qty: q, code: E.code.value.trim(), ts: now() } }); toast('Saqlandi'); return true; },
  giveForm(f, E) { const t = S.tools[E.id.value], q = Math.floor(+E.qty.value), w = E.worker.value; if (!(q > 0)) return formErr(f, 'Sonini yozing'); if (q > free(t)) return formErr(f, `Omborda ${free(t)} ta bor`); commit({ [`tools/${E.id.value}/holders/${w}`]: { qty: (((t.holders || {})[w] || {}).qty || 0) + q, ts: now() }, ...note(w, `Sizga ${q} ta “${t.name}” berildi`, 'men') }); toast(`${nameOf(w)}ga berildi`); return true; },
  materialForm(f, E) { const id = E.id.value, n = E.name.value.trim(); if (!n) return formErr(f, 'Nomini yozing'); commit({ ['materials/' + (id || uid('mt'))]: { name: n, qty: Math.max(0, +E.qty.value || 0), unit: E.unit.value, min: Math.max(0, +E.min.value || 0) } }); toast('Saqlandi'); return true; },
  requestForm(f, E) { const type = E.type.value, a = digits(E.amount.value), text = E.text.value.trim(); if (type === 'avans' && !a) return formErr(f, 'Summani yozing'); if ((type === 'material' || type === 'boshqa') && !text) return formErr(f, 'Nima kerakligini yozing'); commit({ ['requests/' + uid('q')]: { workerId: U.key, type, amount: type === 'avans' ? a : 0, date: type === 'ruxsat' ? E.date.value : '', text, status: 'pending', ts: now() }, ...note('boss', `${U.name}: ${REQ[type].toLowerCase()} so‘radi${type === 'avans' ? ', ' + money(a) + ' so‘m' : ''}`, 'zayavka') }); toast('Boshliqqa yuborildi'); return true; },
  async authForm(f, E) {
    const login = E.adminLogin.value.trim().toLowerCase(), pass = E.adminPass.value.trim(), same = login === S.auth.adminLogin && pass === S.auth.adminPass;
    if (!same) {
      if (!okLogin(login)) return formErr(f, 'Login faqat lotin harfi va raqamdan iborat bo‘lsin'); if (pass.length < 8) return formErr(f, AUTH_ERR.WEAK_PASSWORD);
      if (list(S.workers).some(w => !w.deleted && w.login === login)) return formErr(f, AUTH_ERR.EMAIL_EXISTS);
      formErr(f, ''); await saveCreds('admin', { login, pass });
    }
    toast(same ? 'O‘zgarish yo‘q' : 'Yangi parol saqlandi'); document.activeElement.blur(); return false;
  },
  tgForm(f, E) { const g = tgParse(E.key.value); if (!g) return formErr(f, 'Havola to‘liq emas. Hammasini nusxalang.'); lsSet(LS_TGKEY, { ...g, t: Date.now() }); tgSaid = ''; return true; },
  freshForm(f, E) {
    const k = { att: E.att.checked, chat: E.chat.checked, money: E.money.checked }, L = [k.att && 'davomat va zayavkalar', k.chat && 'chat, atchot va xabarlar', k.money && 'zakazlar va kassa'].filter(Boolean); if (!L.length) return formErr(f, 'Kamida bittasini tanlang'); formErr(f, '');
    ask(`${L.join(', ').replace(/^./, c => c.toUpperCase())} o‘chiriladi va ilova bugundan hisob yuritadi. Davom etamizmi?`, 'Ha, tozalash', async () => {
      const b = $('[type=submit]', f); b.classList.add('busy'); b.disabled = true;
      try {
        if (outbox.length) await flush(); if (outbox.length || !synced || !await keepCopy('b' + Date.now())) throw new Error('off');
        const ids = k.chat ? [...mediaOf().keys()] : []; await commitDb(freshPatch(k)); closeSheet('sh-dyn'); ids.forEach(dropMedia); chime('ok'); toast('Tayyor. Ilova bugundan toza hisob yuritadi');
      } catch { b.classList.remove('busy'); b.disabled = false; formErr(f, 'Internet uzildi, hech narsa o‘chirilmadi. Qayta bosing.'); }
    }); return false;
  },
  async setupForm(f, E) {
    const a = E.adminPass.value.trim(); if (a.length < 8) return formErr(f, AUTH_ERR.WEAK_PASSWORD);
    formErr(f, ''); const b = $('#setupProg'); b.hidden = false;
    try { await runSetup(a, (n, of) => { b.textContent = `Akkauntlar tayyorlanmoqda: ${n}/${of}`; }); } finally { b.hidden = true; }
    start('admin'); return true;
  }
};
document.addEventListener('submit', e => { const f = e.target, h = F[f.getAttribute('id')];   // f.id ishlatilmaydi: formada name="id" maydoni bor
  if (!h) return; e.preventDefault(); const b = $('[type=submit]', f), end = ok => { if (ok && f.closest('.sheet')) closeSheet(f.closest('.sheet').id); }, r = h(f, f.elements);
  if (!(r instanceof Promise)) return end(r); b.classList.add('busy'); b.disabled = true;
  r.then(end, x => formErr(f, authErr(x))).finally(() => { b.classList.remove('busy'); b.disabled = false; }); });

/* ===================== 10. LOGIN, DOCK, BILDIRISHNOMA, ISHGA TUSHIRISH ===================== */
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const login = $('#loginInput').value.trim().toLowerCase(), pass = $('#passInput').value.trim(), err = $('#loginError'), btn = $('#loginBtn');
  if (!login || !pass) { err.textContent = 'Login va parolni yozing'; err.hidden = false; return; }
  err.hidden = true; btn.classList.add('busy');
  const no = t => { err.textContent = t; err.hidden = false; $('.login-card').classList.add('shake'); setTimeout(() => $('.login-card').classList.remove('shake'), 500); };
  try {
    let a; try { if (!okLogin(login)) throw Object.assign(new Error('auth'), { code: 'EMAIL' }); a = await acc('signInWithPassword', mail({ login, pass })); }
    catch (x) { if (x.code === 'OFF' || !await askSetup(login, pass)) no(authErr(x)); return; }
    sess = mkSess('', a); const r = await db('samrafData/roles/' + a.localId); if (!r.ok) throw bad(r); const key = await r.json();
    if (!key) { sess = null; if (!await askSetup(login, pass)) no('Bu login o‘chirilgan'); return; }
    if (key === 'prorab') { sess = null; return no(NO_PRORAB); }
    saveSess({ ...sess, key }); setUser(key); R = {}; S = compose();
    if (!await pullStateFromFirebase() || U && U.role === 'lead' && !await pullStateFromFirebase()) { const t = SYNC_ERR[syncState] || SYNC_ERR.off; if (U) { U = null; saveSess(null); no(t); } return; }
    $('#passInput').value = ''; start(key);
  } catch (x) { sess = null; no(SYNC_ERR[errState(x)]); } finally { btn.classList.remove('busy'); }
});
/* himoya hali yoqilmagan bo'lsa: boshliq eski paroli bilan kirib, yangisini qo'yadi */
async function askSetup(login, pass) {
  if (!await needSetup()) return false;
  const O = oldForm(await openGet('samrafData')), low = v => String(v ?? '').trim().toLowerCase(), w = list(O.workers).find(x => !x.deleted && low(x.login) === login && String(x.pass).trim() === pass), was = lsGet(LS_SETUP, {});
  if (login === low(O.auth.adminLogin) && (pass === String(O.auth.adminPass).trim() || pass === (was.admin || {}).pass)) { const f = resetForm('setupForm'); f.elements.adminPass.value = (was.admin || {}).pass || ''; openSheet('sh-setup'); return true; }
  if (w || (login === low(O.auth.prorabLogin) && pass === String(O.auth.prorabPass).trim())) { const e = $('#loginError'); e.textContent = 'Ilova himoyalanmoqda. Boshliq sizga yangi parol beradi.'; e.hidden = false; return true; }
  return false;
}
function setUser(key) { U = { key, role: key === 'admin' ? key : 'worker', name: '' }; synced = false; }
const NO_PRORAB = 'Prorab logini olib tashlangan. Boshliq sizni ishchi qilib qo‘shib, admin huquqini bersin.';
function start(key) {
  if (key === 'prorab') { U = { key, role: 'worker' }; return kicked(NO_PRORAB); }
  if (!U || U.key !== key) { setUser(key); const c = lsGet(LS_STATE, null); R = c && c.k === key ? c.r : {}; syncRole(); overlay(); S = compose(); }
  U.name = nameOf(key); const old1 = synced && lsGet('samraf_davomat_outbox_v1', null); if (old1) { localStorage.removeItem('samraf_davomat_outbox_v1'); old1.forEach(commit); }   // eski ilovada yuborilmay qolgan yozuvlar
  if (local.user !== key) { local = { user: key, notif: now(), msg: now() }; lsSet(LS_LOCAL, local); }
  $('#login').hidden = true; $('#app').hidden = false; view = ''; go(tabs()[0].id); openStream(); clockSync(); flush(); setTimeout(housekeeping, 8000); checkShield(); requestAnimationFrame(setupGlass);
}
function logout() {
  closeStream(); clearTimeout(againT); clearTimeout(retryT); clearTimeout(saveT); shield = ''; synced = false; gpsStop(); if (rec) rec.r.stop(); while (openSheets().length) { if (P) P.busy = false; closeSheet(); }
  [LS_SESS, LS_STATE, LS_OUT].forEach(k => localStorage.removeItem(k)); sess = null; outbox = []; U = null; R = {}; S = compose(); idbDo('readwrite', s => s.clear()); urls.clear(); thumbs.clear(); view = ''; document.body.classList.remove('chatting'); $('#banner').hidden = true; $('#app').hidden = true; $('#login').hidden = false; $$('.view').forEach(v => { v.classList.remove('on'); });
}

/* ---------- liquid glass dock ---------- */
let dockSig = '';
function drawDock() {
  const T = tabs(), pend = isBoss() ? list(S.requests).filter(r => r.status === 'pending').length : 0, chat = myChats().reduce((s, c) => s + (talking() && c.key === curChat().key ? 0 : unread(c.key)), 0);
  const act = Math.max(0, T.findIndex(t => t.id === view)), idx = T.some(t => t.id === view) ? act : T.length - 1, cnt = { chat, menyu: pend };
  const sig = JSON.stringify([T.map(t => t.id), idx, cnt]); if (sig === dockSig && $('#dockItems').children.length) return; dockSig = sig;
  $('#dock').style.setProperty('--n', T.length); $('#dock').style.setProperty('--p', idx);
  const el = $('#dockItems'), ids = T.map(t => t.id).join();
  if (el.dataset.ids !== ids) { el.dataset.ids = ids; el.innerHTML = T.map(t => `<button data-act="go" data-v="${t.id}">${ic(t.i)}<span>${t.t}</span></button>`).join(''); }
  [...el.children].forEach((b, i) => { b.classList.toggle('on', i === idx); if (i === idx) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); const c = cnt[T[i].id] || 0; let k = $('.badge', b); if (c) { if (!k) { k = document.createElement('b'); k.className = 'badge'; b.append(k); } k.textContent = c > 99 ? '99+' : c; } else if (k) k.remove(); });
}
(() => {                                     // barmoq bilan surib bo'lim almashtirish
  const d = $('#dock'); let s = null;
  const pos = x => { const r = d.getBoundingClientRect(), n = tabs().length, w = (r.width - 10) / n; return Math.max(0, Math.min(n - 1, (x - r.left - 5) / w - .5)); };
  d.addEventListener('pointerdown', e => { s = { x: e.clientX, lx: e.clientX, on: false }; });
  d.addEventListener('pointermove', e => {
    if (!s) return; if (!s.on && Math.abs(e.clientX - s.x) > 7) { s.on = true; d.classList.add('drag'); d.setPointerCapture(e.pointerId); }
    if (!s.on) return; const v = Math.min(1, Math.abs(e.clientX - s.lx) / 14); s.lx = e.clientX;
    const q = pos(e.clientX); [...$('#dockItems').children].forEach((b, i) => b.classList.toggle('on', i === Math.round(q))); d.style.setProperty('--p', q); d.style.setProperty('--sx', 1.06 + v * .18); d.style.setProperty('--sy', 1.06 - v * .12);
  });
  const end = e => { if (!s) return; const was = s.on; s = null; if (!was) return; d.classList.remove('drag'); d.style.setProperty('--sx', 1); d.style.setProperty('--sy', 1); dockSig = ''; const i = Math.round(pos(e.clientX)); navigator.vibrate && navigator.vibrate(8); go(tabs()[i].id); const stop = c => { c.stopPropagation(); c.preventDefault(); }; d.addEventListener('click', stop, { capture: true, once: true }); setTimeout(() => d.removeEventListener('click', stop, true), 60); };
  d.addEventListener('pointerup', end); d.addEventListener('pointercancel', end);
})();
function setupGlass() {                      // Chromium: chetlarida nur sinadigan haqiqiy shisha; Safari: xira shisha
  const d = $('#dock'); if (!navigator.userAgentData || !d.offsetWidth || matchMedia('(prefers-reduced-transparency:reduce)').matches) return;
  const w = d.offsetWidth, h = d.offsetHeight, R = h / 2, B = 20, c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), im = g.createImageData(w, h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const cx = Math.max(R, Math.min(w - R, x)), dx = x - cx, dy = y - R, l = Math.hypot(dx, dy) || 1, e = R - l, k = e < B ? (1 - Math.max(0, e) / B) ** 2 : 0, i = (y * w + x) * 4;
    im.data[i] = 128 - dx / l * k * 127; im.data[i + 1] = 128 - dy / l * k * 127; im.data[i + 2] = 128; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); let s = $('#lgsvg'); if (!s) { s = document.createElement('div'); s.id = 'lgsvg'; s.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden'; document.body.append(s); }
  s.innerHTML = `<svg width="0" height="0"><filter id="lgf" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" x="0" y="0" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="46" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`;
  d.style.setProperty('--lg', 'blur(7px) url(#lgf) saturate(1.5) brightness(.8)'); d.classList.add('refract');
}
let rsT = 0; addEventListener('resize', () => { clearTimeout(rsT); rsT = setTimeout(setupGlass, 250); });

/* ---------- bildirishnomalar ---------- */
async function sysNote(title, body, v) { if (!('Notification' in window) || Notification.permission !== 'granted') return; try { const r = await navigator.serviceWorker.ready; r.showNotification(title, { body, icon: 'icon-192.png', badge: 'icon-192.png', tag: 'samraf-' + (v || 'x'), renotify: true, vibrate: [90, 50, 90], data: { view: v || '' } }); } catch { /* qo'llanmaydi */ } }
function incoming() {
  const N = myNotes().filter(n => n.ts > (local.notif || 0)), M = myChats().flatMap(c => msgs(c.key).filter(m => m.from !== U.key && !m.report && m.ts > (local.msg || 0)).map(m => ({ ...m, chat: c }))).filter(m => document.hidden || !(talking() && curChat().key === m.chat.key));
  local.notif = Math.max(local.notif || 0, ...N.map(n => n.ts)); local.msg = Math.max(local.msg || 0, ...myChats().flatMap(c => msgs(c.key).map(m => m.ts))); lsSet(LS_LOCAL, local);
  const all = [...N.map(n => ({ ts: n.ts, t: noteText(n), v: n.view, h: 'SamRaf Davomat' })), ...M.map(m => ({ ts: m.ts, t: `${nameOf(m.from)}: ${m.text || KIND[m.kind]}`, v: 'chat', h: m.chat.peer === 'group' ? 'Umumiy gruppa' : 'Yangi xabar' }))].sort((a, b) => a.ts - b.ts);
  if (!all.length) return; const l = all[all.length - 1];
  chime('msg'); toast(all.length > 3 ? `${all.length} ta yangi xabar bor` : l.t, 'note'); if (document.hidden) all.slice(-3).forEach(x => sysNote(x.h, x.t, x.v));
}
function housekeeping() {                    // baza shishib ketmasligi uchun eskilarini tozalash
  if (!U || U.role !== 'admin' || !synced || syncState !== 'on' || outbox.length) return; const p = {}, ids = [], newest = o => list(o).sort((a, b) => b.ts - a.ts), X = R.priv || {}, B = R.boss || {}, M = R.money || {}, C = { ...B.creds, ...(R.adm || {}).creds }, pro = shield === 'ok' && C.prorab, bot = C.bot, tg0 = (R.adm || {}).tg;
  if (pro) { p['boss/creds/prorab'] = null; delete C.prorab; }          // eski prorab logini: o'rniga ishchiga admin huquqi beriladi
  if (tg0) { p['adm/tg'] = null; if (!cfg('tg') && tg0.token) p['pub/settings/tg'] = { token: tg0.token, chat: tg0.chat }; }
  if (bot) { p['adm/creds/bot'] = null; delete C.bot; }                    // bot endi alohida akkauntsiz ishlaydi
  for (const d in S.day) if (d < today()) for (const w in S.day[d]) Object.assign(p, mark(d, w, null));
  for (const l in S.leads) if (!activeWorker(l)) p['pub/leads/' + l] = null;
  newest(B.notes).slice(400).forEach(n => { p['boss/notes/' + n.id] = null; });
  for (const w in X) newest(X[w].notes).slice(100).forEach(n => { p[`priv/${w}/notes/${n.id}`] = null; });
  chatNodes(R).forEach(([c, o]) => newest(o).slice(500).forEach(m => { p[`${c}/${m.id}`] = null; if (m.media) ids.push(m.media); }));
  /* rollar faqat ma'lum akkauntlarda qoladi */
  if (C.admin) { const ok = Object.fromEntries(Object.entries(C).map(([k, c]) => [c.uid, k])); for (const u in R.roles) if (!ok[u]) p['roles/' + u] = null; for (const u in ok) if ((R.roles || {})[u] !== ok[u]) p['roles/' + u] = ok[u]; }
  /* ishchilardagi nusxalar asl yozuv bilan solishtiriladi */
  const want = {}, put1 = (w, c, id, v) => { ((want[w] = want[w] || { jobs: {}, ops: {} })[c])[id] = v; };
  for (const o in B.orders) for (const w in B.orders[o].workers) put1(w, 'jobs', o, B.orders[o]);
  for (const c in M.cash) if (M.cash[c].workerId) put1(M.cash[c].workerId, 'ops', c, M.cash[c]);
  for (const w of new Set([...Object.keys(X), ...Object.keys(want)])) for (const c of ['jobs', 'ops']) { const a = (X[w] || {})[c] || {}, b = (want[w] || {})[c] || {}; for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) if (!same(a[id], b[id])) p[`priv/${w}/${c}/${id}`] = b[id] || null; }
  for (const o in M.orders) if (!(B.orders || {})[o]) p['money/orders/' + o] = null;
  for (const w in B.workers) { const n = Object.fromEntries(NAME.filter(k => B.workers[w][k] !== undefined).map(k => [k, B.workers[w][k]])); if (!same(n, ((R.pub || {}).names || {})[w])) p['pub/names/' + w] = n; if (!same((M.pay || {})[w], (X[w] || {}).pay)) p[`priv/${w}/pay`] = (M.pay || {})[w] || null; }
  if (local.copy !== today()) { const c = local.copy; local.copy = today(); lsSet(LS_LOCAL, local); keepCopy('kun' + wday(today())).catch(() => false).then(ok => { if (!ok) { local.copy = c || ''; lsSet(LS_LOCAL, local); } }); }   // har kungi nusxa: oxirgi 7 kun saqlanadi
  if (Object.keys(p).length) commitDb(p).then(() => { if (!outbox.length) [pro, bot].forEach(c => c && dropAccount(c)); ids.forEach(dropMedia); });
}

/* ---------- har soniyada ---------- */
let lastDay = today(), lastMin = '', alarmAt = 0, lastTick = Date.now();
setInterval(() => {
  const gap = Date.now() - lastTick; lastTick += gap; if (!U) return; if (gap < -2000 || gap > 9e4) clockSync(); const t = now(), min = hm(t);
  if (today() !== lastDay) { const o = lastDay; lastDay = today(); if (V.date === o) { V.date = lastDay; V.ym = lastDay.slice(0, 7); } if (V.wDate === o) { V.wDate = lastDay; V.wYm = lastDay.slice(0, 7); } render(); }
  if (min !== lastMin) { lastMin = min; const c = $('#clock'); if (c) c.textContent = min; if (view === 'davomat' && !document.hidden) render(); }
  if (synced) { tgLink(); markMe(); tgAbsent(); }
  if (isBoss() && synced && local.gone !== today()) {                   // ish boshlandi: kim kelmaganini bir marta aytadi
    const G2 = absent().filter(w => !isMe(w.id)); if (G2.length || t > at(today(), cfg('workStart')) + 36e5) { local.gone = today(); lsSet(LS_LOCAL, local); }
    if (G2.length && t < at(today(), cfg('workStart')) + 36e5) { const x = `${cfg('workStart')} da kelmadi: ${G2.map(w => w.name).join(', ')}`; chime('alarm'); toast(x, 'note'); if (document.hidden) sysNote('Davomat', x, 'davomat'); }
  }
  if (!isCrew()) return;
  const os = openShift(U.key);
  if (os && view === 'bugun') {
    const h = os.info.hours, tm = $('#timer'); if (tm) { tm.textContent = hms(os.info.real); $('#stv').textContent = os.info.stavka + ' kun'; const nx = $('#nextStv'), tx = nextLine(os); if (nx.textContent !== tx) nx.textContent = tx; if (new Date(t).getSeconds() === 0 || beads(h) !== drawnBeads) render(); }
  }
  const end = os && at(os.date, cfg('workEnd')), due = os && os.shift.in < end && t >= end && Date.now() > (local.snooze || 0), b = $('#banner');
  if (due && b.hidden) { b.innerHTML = `<p>Soat ${cfg('workEnd')} dan o‘tdi. Ishdan ketdingizmi?</p><div class="row"><button class="btn hot grow" data-act="checkOut">Ishdan ketdim</button><button class="btn grow" data-act="stillWorking">Hali ishlayapman</button></div>`; b.hidden = false; }
  if (due && Date.now() - alarmAt > 9e5) { alarmAt = Date.now(); chime('alarm'); navigator.vibrate && navigator.vibrate([200, 100, 200]); if (document.hidden) sysNote('Ish vaqti tugadi', 'Ketgan bo‘lsangiz “Ishdan ketdim” tugmasini bosing', 'bugun'); }
  if (!due && !b.hidden) b.hidden = true;
}, 1000);
setInterval(() => { reconnect(); tgFlush(); if (U && gWatch === null && gpsWant()) gpsStart(); }, 20000);
document.addEventListener('visibilitychange', () => { if (document.hidden) return gpsStop(); if (U) clockSync(); reconnect(); if (gpsWant()) gpsStart(); tgFlush(); render(); });
addEventListener('online', () => { flush(); tgFlush(); openStream(); }); addEventListener('offline', () => setSync('off'));

/* ---------- klaviatura ochilganda dock yashirinadi ---------- */
const vv = window.visualViewport; let fullH = innerHeight;
function kb() { const h = vv ? vv.height : innerHeight; fullH = Math.max(fullH, h); document.documentElement.style.setProperty('--vvh', h + 'px'); const on = fullH - h > 140 && /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName); document.body.classList.toggle('kb', on); if (U && talking()) { if (vv && on) scrollTo(0, 0); scrollChat(); } }
if (vv) { vv.addEventListener('resize', kb); vv.addEventListener('scroll', () => { if (view === 'chat' && document.body.classList.contains('kb')) scrollTo(0, 0); }); } addEventListener('orientationchange', () => { fullH = 0; setTimeout(kb, 400); }); kb();

const VER = (/v=(\d+)/.exec(document.currentScript.src) || [])[1]; let updAt = Date.now(), installEv = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEv = e; });
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  /* yangi versiya chiqsa ilova o'zi yangilanadi: hech narsa yozilmayotgan va oyna ochilmagan paytda */
  const sw = navigator.serviceWorker; let reg = null, fresh = false;
  const renew = () => { if (!fresh || rec || P || openSheets().length || /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName) || $('#chatInput').value || $('.btn.busy')) return; fresh = false; location.reload(); };
  sw.register('sw.js').then(r => { reg = r; }).catch(() => {});
  sw.addEventListener('controllerchange', async () => { fresh = (await caches.keys()).some(k => +k.split('-v')[1] > +VER); renew(); }); setInterval(renew, 5000);
  document.addEventListener('visibilitychange', () => { if (document.hidden || !reg || Date.now() - updAt < 6e5) return; updAt = Date.now(); reg.update().catch(() => {}); });
  navigator.serviceWorker.addEventListener('message', e => { if (U && e.data && e.data.view) go(e.data.view); });
}
(() => {
  const was = localStorage.getItem('samraf_davomat_session_v1'); ['samraf_davomat_state_v1', 'samraf_davomat_state_v1_eski', 'samraf_davomat_session_v1'].forEach(k => localStorage.removeItem(k));   // eski ilova parollarni telefonda ochiq saqlagan
  if (sess && sess.key) return start(sess.key);
  $('#login').hidden = false; if (was) { const e = $('#loginError'); e.textContent = 'Ilova himoyalandi. Yangi parol bilan qayta kiring.'; e.hidden = false; }
})();
