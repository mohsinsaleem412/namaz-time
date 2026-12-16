'use strict';
/* اوقاتِ نماز — installable web app.
   Real data only: browser GPS (or a clearly labelled Pakpattan fallback)
   -> free AlAdhan API. Exact coordinates, local date, device IANA timezone,
   calculation method, Shafi/Hanafi school, angle-based high-latitude rule.
   Times are shown exactly as the API returns them, with no app-side rounding. */

const THEMES = [
 {name:'زمردی رات', a:'#f2d18a', bg:'radial-gradient(470px 320px at 90% -8%,rgba(250,204,92,.75),transparent 60%),radial-gradient(430px 360px at -14% 34%,rgba(45,230,200,.58),transparent 62%),radial-gradient(400px 340px at 114% 90%,rgba(99,102,241,.52),transparent 60%),linear-gradient(160deg,#064237,#052a3a 52%,#0a0f2a)'},
 {name:'سنہری غروب', a:'#ffd9a0', bg:'radial-gradient(480px 330px at 92% -8%,rgba(255,190,80,.9),transparent 60%),radial-gradient(440px 360px at -12% 38%,rgba(255,90,120,.62),transparent 62%),radial-gradient(400px 340px at 112% 92%,rgba(147,51,234,.58),transparent 60%),linear-gradient(165deg,#5b1d3a,#351338 48%,#120a2a)'},
 {name:'نیلی سحر', a:'#a5f3fc', bg:'radial-gradient(470px 320px at 90% -8%,rgba(125,230,255,.78),transparent 60%),radial-gradient(430px 360px at -14% 36%,rgba(59,130,246,.68),transparent 62%),radial-gradient(400px 340px at 114% 92%,rgba(45,212,191,.52),transparent 60%),linear-gradient(160deg,#073763,#071c3f 52%,#050818)'},
 {name:'شاہی جامنی', a:'#f0d7ff', bg:'radial-gradient(470px 320px at 92% -8%,rgba(232,190,255,.72),transparent 60%),radial-gradient(440px 360px at -12% 36%,rgba(168,85,247,.68),transparent 62%),radial-gradient(400px 340px at 114% 92%,rgba(245,197,92,.5),transparent 60%),linear-gradient(160deg,#35135e,#1d1045 52%,#09061f)'}
];
const METHODS = [
 {v:1, n:'کراچی (پاکستان) — فجر/عشاء 18°'},
 {v:3, n:'مسلم ورلڈ لیگ — 18°/17°'},
 {v:2, n:'ISNA شمالی امریکا — 15°/15°'},
 {v:4, n:'ام القریٰ مکہ — 18.5°، عشاء مغرب کے 90 منٹ بعد'},
 {v:5, n:'مصری — 19.5°/17.5°'}
];
const NAMES = {Fajr:'فجر', Sunrise:'طلوعِ آفتاب', Dhuhr:'ظہر', Asr:'عصر', Maghrib:'مغرب', Isha:'عشاء'};
const FALLBACK = {lat:30.34, lon:73.39, label:'پاکپتن', source:'fallback'};
const ICONS = [
 '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/></svg>',
 '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/></svg>',
 '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>'
];

function readJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v && typeof v === 'object' ? v : fallback; }
  catch (e) { return fallback; }
}
let prefs = Object.assign({school:0, method:1, theme:0}, readJSON('namaz-prefs', {}));
let tab = 0;
let locationNow = readJSON('namaz-location', null);   // {lat,lon,label,source,accuracy}
let day = null;          // today's fetched data
let tomorrowFajr = null; // only when today's prayers are over
let status = 'loading';  // loading | ready | offline-cache | error | need-location
let statusNote = '';
let installPrompt = null;

function savePrefs(){ try{ localStorage.setItem('namaz-prefs', JSON.stringify(prefs)); }catch(e){} }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function pad(n){ return String(n).padStart(2,'0'); }
function apiDate(offset){
  const d = new Date(); d.setDate(d.getDate() + (offset || 0));
  return pad(d.getDate()) + '-' + pad(d.getMonth()+1) + '-' + d.getFullYear();
}

async function fetchDay(loc, offset){
  const tz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'Asia/Karachi';
  const url = 'https://api.aladhan.com/v1/timings/' + apiDate(offset)
    + '?latitude=' + encodeURIComponent(loc.lat)
    + '&longitude=' + encodeURIComponent(loc.lon)
    + '&method=' + prefs.method
    + '&school=' + prefs.school
    + '&timezonestring=' + encodeURIComponent(tz)
    + '&latitudeAdjustmentMethod=3';
  const res = await fetch(url, {headers:{'Accept':'application/json'}});
  if (!res.ok) throw new Error('AlAdhan HTTP ' + res.status);
  const json = await res.json();
  const d = json.data, t = d.timings, h = d.date.hijri;
  const clean = k => String(t[k]).split(' ')[0].trim();
  const times = {}; Object.keys(NAMES).forEach(k => times[k] = clean(k));
  return {
    times,
    readable: d.date.readable || '',
    hijri: h.day + ' ' + (h.month.ar || h.month.en || '') + ' ' + h.year + 'ھ',
    timezone: (d.meta && d.meta.timezone) || tz,
    methodName: (d.meta && d.meta.method && d.meta.method.name) || '',
    forDate: apiDate(offset)
  };
}

async function loadTimes(){
  if (!locationNow) { status = 'need-location'; render(); return; }
  status = 'loading'; statusNote = ''; tomorrowFajr = null; render();
  try {
    day = await fetchDay(locationNow, 0);
    status = 'ready';
    try {
      localStorage.setItem('namaz-cache', JSON.stringify({
        day, location: locationNow, school: prefs.school, method: prefs.method,
        savedAt: new Date().toISOString()
      }));
    } catch(e){}
    if (!nextPrayer()) {           // after Isha: get tomorrow's real Fajr
      try { const t = await fetchDay(locationNow, 1); tomorrowFajr = t.times.Fajr; } catch(e){}
    }
  } catch (e) {
    const cache = readJSON('namaz-cache', null);
    if (cache && cache.day) {
      day = cache.day; status = 'offline-cache';
      statusNote = 'انٹرنیٹ نہیں ملا، اس لیے آخری محفوظ اوقات دکھا رہا ہوں۔ تاریخ: '
        + esc(day.readable || day.forDate) + ' · جگہ: ' + esc((cache.location && cache.location.label) || '');
    } else {
      day = null; status = 'error';
      statusNote = 'اوقات نہیں آ سکے۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔';
    }
  }
  render();
}

function requestLocation(){
  if (!('geolocation' in navigator)) {
    locationNow = FALLBACK; statusNote = 'اس براؤزر میں لوکیشن دستیاب نہیں، پاکپتن کے اوقات دکھا رہا ہوں۔';
    loadTimes(); return;
  }
  status = 'loading'; statusNote = 'لوکیشن لی جا رہی ہے…'; render();
  navigator.geolocation.getCurrentPosition(p => {
    locationNow = {lat:p.coords.latitude, lon:p.coords.longitude,
      label:'میری لوکیشن', source:'gps', accuracy:Math.round(p.coords.accuracy || 0)};
    try{ localStorage.setItem('namaz-location', JSON.stringify(locationNow)); }catch(e){}
    statusNote = ''; loadTimes();
  }, () => {
    locationNow = FALLBACK;
    loadTimes().then(() => {
      if (status === 'ready') statusNote = 'لوکیشن کی اجازت نہیں ملی، اس لیے پاکپتن کے اوقات ہیں۔ اپنی جگہ کے لیے لوکیشن کی اجازت دیں۔';
      render();
    });
  }, {enableHighAccuracy:true, timeout:15000, maximumAge:60000});
}

function timeToday(hhmm, offset){
  const p = String(hhmm).split(':'); const d = new Date();
  d.setDate(d.getDate() + (offset || 0)); d.setHours(+p[0], +p[1], 0, 0); return d;
}
function nextPrayer(){
  if (!day) return null;
  const now = new Date();
  for (const k of Object.keys(NAMES)) {
    if (k === 'Sunrise') continue;
    const d = timeToday(day.times[k], 0);
    if (d > now) return {k, d, label:NAMES[k], time:day.times[k]};
  }
  return null;
}
function countdownText(d){
  let m = Math.max(0, Math.round((d - new Date()) / 60000));
  if (m >= 60) return 'باقی ' + Math.floor(m/60) + ' گھنٹے ' + (m % 60) + ' منٹ';
  return 'باقی ' + m + ' منٹ';
}

function homeHTML(t){
  let h = '<div style="padding:0 6px"><div class="muted">'
    + esc(locationNow ? locationNow.label : 'لوکیشن') + (day ? ' · ' + esc(day.hijri) : '')
    + '</div><div class="h1" style="padding:0">اوقاتِ نماز</div></div>';
  if (status === 'need-location') {
    return h + '<div class="glass card"><h2>آپ کی جگہ کے اوقات</h2>'
      + '<div class="note">درست اوقات کے لیے موبائل کی لوکیشن چاہیے۔ لوکیشن صرف نماز کے اوقات لانے کے لیے استعمال ہوگی۔</div>'
      + '<button class="btn" id="gps">میری لوکیشن کے اوقات لاؤ</button>'
      + '<button class="btn ghost" id="fallback">پاکپتن کے اوقات دکھاؤ</button></div>';
  }
  if (status === 'loading' && !day) {
    return h + '<div class="glass card"><div class="note">' + esc(statusNote || 'اوقات لائے جا رہے ہیں…') + '</div></div>';
  }
  if (!day) {
    return h + '<div class="glass card"><div class="note">' + esc(statusNote) + '</div>'
      + '<button class="btn" id="retry">دوبارہ کوشش کریں</button></div>';
  }
  const next = nextPrayer();
  const heroName = next ? next.label : (tomorrowFajr ? 'فجر (کل)' : 'آج کی نمازیں مکمل');
  const heroTime = next ? next.time : (tomorrowFajr || day.times.Isha);
  const heroDate = next ? next.d : (tomorrowFajr ? timeToday(tomorrowFajr, 1) : null);
  h += '<div class="glass hero">'
    + '<div style="position:absolute;top:-70px;left:-40px;width:200px;height:200px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.5),transparent 68%)"></div>'
    + '<div style="font-size:15px;color:' + t.a + ';line-height:1.85">اگلی نماز</div>'
    + '<div style="font-size:33px;font-weight:700;line-height:1.75">' + esc(heroName) + '</div>'
    + '<div class="num" dir="ltr" style="text-align:right;font-size:58px;font-weight:800;line-height:1.05">' + esc(heroTime) + '</div>'
    + (heroDate ? '<div class="glass pill" id="countdown">' + countdownText(heroDate) + '</div>' : '')
    + '<div class="muted" style="margin-top:8px">' + esc(day.readable) + ' · ' + esc(day.timezone) + '</div></div>';
  h += Object.keys(NAMES).map(k =>
    '<div class="glass row' + (next && next.k === k ? ' hot' : '') + '"><span class="name">' + NAMES[k]
    + '</span><span class="num time" dir="ltr">' + esc(day.times[k]) + '</span></div>').join('');
  if (statusNote) h += '<div class="glass card"><div class="note">' + statusNote + '</div></div>';
  h += '<button class="btn ghost" id="gps">لوکیشن دوبارہ لیں</button>'
     + '<button class="btn ghost" id="retry">اوقات تازہ کریں</button>';
  return h;
}

function settingsHTML(){
  const installed = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
  let h = '<div class="h1">سیٹنگز</div>';
  h += '<div class="glass card"><h2>مکتبِ فکر</h2><div class="glass segwrap">'
    + '<button id="shafi" class="seg ' + (prefs.school ? '' : 'on') + '">شافعی</button>'
    + '<button id="hanafi" class="seg ' + (prefs.school ? 'on' : '') + '">حنفی</button></div>'
    + '<div class="note">فرق عصر کے وقت میں آتا ہے۔ حنفی عصر بعد میں ہوتی ہے۔</div></div>';
  h += '<div class="glass card"><h2>حساب کا طریقہ</h2><select id="method" aria-label="حساب کا طریقہ">'
    + METHODS.map(m => '<option value="' + m.v + '"' + (prefs.method === m.v ? ' selected' : '') + '>' + esc(m.n) + '</option>').join('')
    + '</select><div class="note">پاکستان کے لیے کراچی والا طریقہ درست ہے۔</div></div>';
  h += '<div class="glass card"><h2>تھیمز</h2><div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:8px">'
    + THEMES.map((x,i) => '<button class="th ' + (prefs.theme === i ? 'on' : '') + '" data-theme="' + i + '" style="background:' + x.bg + '"><span>' + x.name + '</span></button>').join('')
    + '</div></div>';
  h += '<div class="glass card"><h2>موبائل پر انسٹال کریں</h2>';
  if (installed) {
    h += '<div class="note">یہ ایپ پہلے سے انسٹال ہے۔</div>';
  } else if (installPrompt) {
    h += '<div class="note">ایک دبانے سے یہ ہوم اسکرین پر ایپ کی طرح آ جائے گی۔</div>'
       + '<button class="btn" id="install">ایپ انسٹال کریں</button>';
  } else {
    h += '<div class="note">اینڈرائیڈ Chrome میں: اوپر تین نقطے دبائیں، پھر Install app یا Add to Home screen چنیں۔<br>'
       + 'آئی فون Safari میں: Share دبائیں، پھر Add to Home Screen چنیں۔</div>';
  }
  return h + '</div>';
}

function aboutHTML(t){
  return '<div class="h1">تعارف</div>'
  + '<div class="glass hero" style="text-align:center">'
  + '<img src="./icons/icon-192.png" alt="" width="84" height="84" style="border-radius:26px">'
  + '<div style="font-size:25px;font-weight:700;line-height:1.85">اوقاتِ نماز</div>'
  + '<div style="font-size:16px;line-height:2;color:rgba(255,255,255,.94)">یہ ایپ موبائل کی اصل لوکیشن لے کر سورج کی پوزیشن کے حساب سے اسی جگہ کے نماز کے اوقات بتاتی ہے۔ اوقات مفت AlAdhan سروس سے آتے ہیں۔ اس میں کراچی میتھڈ، شافعی اور حنفی دونوں اوقات، ہجری تاریخ، اگلی نماز کا کاؤنٹ ڈاؤن اور خوبصورت گلاس تھیمز شامل ہیں۔ یہ اذان کے آغاز کے اوقات ہیں، ہر مسجد کی جماعت کا وقت اس کا اپنا ہوتا ہے۔</div></div>'
  + '<div class="glass card" style="text-align:center;padding:18px 20px 22px">'
  + '<div class="num" dir="ltr" style="font-size:15px;font-weight:700">Designed by Hafiz Mohsin Salfi</div>'
  + '<div style="font-size:21px;font-weight:700;line-height:1.9">حافظ محسن سلفی</div>'
  + '<div class="muted">رابطہ</div>'
  + '<a class="num" dir="ltr" href="mailto:mohsinsaleem412@gmail.com" style="font-size:14px;font-weight:600;color:' + t.a + '">mohsinsaleem412@gmail.com</a></div>';
}

function render(){
  const t = THEMES[prefs.theme] || THEMES[0];
  document.getElementById('app').style.background = t.bg;
  document.getElementById('screen').innerHTML =
    tab === 0 ? homeHTML(t) : tab === 1 ? settingsHTML() : aboutHTML(t);
  const labels = ['ہوم','سیٹنگز','تعارف'];
  document.getElementById('nav').innerHTML = labels.map((x,i) =>
    '<button class="tab ' + (tab === i ? 'on' : '') + '" data-tab="' + i + '">' + ICONS[i] + x + '</button>').join('');
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = +b.dataset.tab; render(); window.scrollTo(0,0); });
  const on = (id, fn) => { const e = document.getElementById(id); if (e) e.onclick = fn; };
  on('gps', requestLocation);
  on('retry', loadTimes);
  on('fallback', () => { locationNow = FALLBACK; loadTimes(); });
  on('shafi', () => { if (prefs.school !== 0) { prefs.school = 0; savePrefs(); loadTimes(); } });
  on('hanafi', () => { if (prefs.school !== 1) { prefs.school = 1; savePrefs(); loadTimes(); } });
  on('install', async () => {
    if (!installPrompt) return;
    installPrompt.prompt();
    try { await installPrompt.userChoice; } catch(e){}
    installPrompt = null; render();
  });
  const method = document.getElementById('method');
  if (method) method.onchange = () => { prefs.method = +method.value; savePrefs(); loadTimes(); };
  document.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => {
    prefs.theme = +b.dataset.theme; savePrefs(); render();
  });
}

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (tab === 1) render(); });
window.addEventListener('appinstalled', () => { installPrompt = null; render(); });
setInterval(() => { if (tab === 0 && day) render(); }, 30000);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

/* First run: use remembered location if there is one, otherwise ask on screen
   (a clear button is better than a surprise permission popup). */
if (locationNow) loadTimes(); else { status = 'need-location'; render(); }
