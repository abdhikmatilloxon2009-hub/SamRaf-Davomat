/* SamRaf Davomat — Telegram bot. GitHub Actions ishga tushiradi (workflows/telegram.yml).
   Ish kuni 08:00 da kelmaganlarni, keyin kechikib kelganlarni gruppaga yozadi.
   SAMRAF_BOT — ilova yaratgan bot akkauntining "login:parol" i (GitHub Secrets). Telegram tokeni bazada, adm/tg da turadi.
   Bu loglar hammaga ochiq: ism, token va parol hech qachon chop etilmaydi. */
const DB = 'https://samraf-davomat-3a653-default-rtdb.firebaseio.com/samrafData/';
const AUTH = 'https://identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=AIzaSyDQnNOpLlDelY4Zya1jmA2BJc0ecoopa9U';
const MIN = 6e4, HOUR = 60 * MIN, ZONE = 5 * HOUR, manual = process.env.GITHUB_EVENT_NAME === 'workflow_dispatch';
const iso = t => new Date(t + ZONE).toISOString(), day = t => iso(t).slice(0, 10), hm = t => iso(t).slice(11, 16), at = (d, h) => Date.parse(`${d}T${h}:00Z`) - ZONE;
const span = m => m < 60 ? `${m} daqiqa` : `${Math.floor(m / 60)} soat${m % 60 ? ` ${m % 60} daqiqa` : ''}`;
const stop = (text, code = 0) => { console.log(text); process.exit(code); };

const [login, pass] = (process.env.SAMRAF_BOT || '').trim().split(':');
if (!pass) stop('SAMRAF_BOT kaliti hali qo‘yilmagan: ilovada Sozlamalar, Telegram bot', manual ? 1 : 0);

const http = async (url, opt = {}) => { for (let i = 0; ; i++) { try { return await fetch(url, { ...opt, signal: AbortSignal.timeout(20000) }); } catch { if (i === 2) stop('Ulanib bo‘lmadi: ' + new URL(url).host, 1); await new Promise(r => setTimeout(r, 3000)); } } };
const post = (url, body) => http(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
let key = '';
async function enter() { const r = await (await post(AUTH, { email: login + '@samraf.example.com', password: pass, returnSecureToken: true })).json(); if (!r.idToken) stop('Bot bazaga kira olmadi. Ilovadan kalitni qayta nusxalab, GitHub’ga qo‘ying.', 1); key = r.idToken; }
async function get(path) { const r = await http(`${DB}${path}.json?auth=${key}`); if (!r.ok) stop(`Baza ruxsat bermadi (${r.status}). Firebase’dagi qoidalarni yangilang.`, 1); return r.json(); }
async function put(path, v) { const r = await http(`${DB}${path}.json?auth=${key}`, { method: 'PUT', body: JSON.stringify(v) }); if (!r.ok) stop(`Bazaga yozib bo‘lmadi (${r.status})`, 1); }

await enter();
const tg = await get('adm/tg'); if (!tg) stop('Telegram ilovada ulanmagan', manual ? 1 : 0);
async function say(text) { const r = await (await post(`https://api.telegram.org/bot${tg.token}/sendMessage`, { chat_id: tg.chat, text })).json(); if (!r.ok) stop('Telegram qabul qilmadi: ' + r.description, 1); }

const cfg = { workStart: '08:00', workEnd: '18:00', ...(await get('pub/settings')) }, date = day(Date.now()), start = at(date, cfg.workStart), work = new Date(date + 'T00:00:00Z').getUTCDay() !== 0;
if (manual) { await put('boss/bot/ts', Date.now()); await say(`✅ Bot GitHub’ga ulandi.\nIsh kunlari soat ${cfg.workStart} da kim kelmaganini shu yerga yozaman.`); }
if (!work || Date.now() < start - 40 * MIN || Date.now() > start + 5 * HOUR) stop('Hozir tekshiruv vaqti emas');
const wait = start + MIN - Date.now();                    // 08:00 da bosganlar ulgurib qolsin
if (wait > 0) { console.log(`Ish boshlanishi kutilmoqda: ${Math.ceil(wait / MIN)} daqiqa`); await new Promise(r => setTimeout(r, wait)); }

/* ishchining bugungi holati: kelgan vaqti, ruxsati, qo'lda yozilgan kuni */
async function look(w) {
  const [a, p, y] = await Promise.all([get(`own/${w}/att/${date}`), get(`own/${w}/plans/${date}`), get(`own/${w}/att/${day(start - 12 * HOUR)}`)]), T = Object.values((a || {}).shifts || {}).map(s => s.in).filter(Boolean);
  const first = T.length ? Math.min(...T) : 0, night = Object.values((y || {}).shifts || {}).some(s => s.in && !s.out && Date.now() - s.in < 18 * HOUR), off = p && p.v === 'no';
  return { first, off: off || !first && (night || typeof (a || {}).override === 'number'), late: first && !off && first < at(date, cfg.workEnd) ? Math.max(0, Math.floor((first - start) / MIN)) : 0 };
}
const names = await get('pub/names') || {}, ids = Object.keys(names).filter(w => !names[w].deleted && !(names[w].startDate > date)).sort((a, b) => names[a].name.localeCompare(names[b].name));
const old = await get('boss/bot') || {}, fresh = old.day !== date, watch = fresh ? ids : ids.filter(w => (old.gone || {})[w]);
const I = await Promise.all(watch.map(look)), gone = watch.filter((_, i) => !I[i].first && !I[i].off), late = watch.map((w, i) => [w, I[i]]).filter(([, x]) => x.late);
const lateText = late.map(([w, x]) => `• ${names[w].name}: ${hm(x.first)} da keldi, ${span(x.late)} kechikdi`).join('\n'), nowText = hm(Date.now());
if (fresh && ids.length) {
  const onTime = Date.now() < start + 5 * MIN, head = `📋 ${date.split('-').reverse().join('.')}`;
  await say([head, gone.length ? `\n❗️ ${onTime ? `Soat ${cfg.workStart} da ishga kelmadi` : `Soat ${nowText} gacha ishga kelmadi`} (${gone.length} kishi):\n${gone.map(w => '• ' + names[w].name).join('\n')}` : '', late.length ? `\n⏰ Kechikib keldi:\n${lateText}` : '', !gone.length && !late.length ? '\n✅ Hamma vaqtida keldi' : ''].filter(Boolean).join('\n'));
} else if (late.length) await say(`⏰ Kechikib keldi:\n${lateText}`);
await put('boss/bot', { ts: Date.now(), day: date, gone: Object.fromEntries(gone.map(w => [w, 1])) });
console.log(`Tekshirildi: ${watch.length} ishchi, kelmagan ${gone.length}, kechikkan ${late.length}`);
