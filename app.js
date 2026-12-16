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
let feature = null;      // null | tasbeeh | tracker | calendar | makruh
let trackerDate = null;  // date key being viewed in the tracker (default today)
let calYear = null, calMonth = null, calHijriBig = false;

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
      + '<button class="btn ghost" id="fallback">پاکپتن کے اوقات دکھاؤ</button></div>' + featureGridHTML(t);
  }
  if (status === 'loading' && !day) {
    return h + '<div class="glass card"><div class="note">' + esc(statusNote || 'اوقات لائے جا رہے ہیں…') + '</div></div>' + featureGridHTML(t);
  }
  if (!day) {
    return h + '<div class="glass card"><div class="note">' + esc(statusNote) + '</div>'
      + '<button class="btn" id="retry">دوبارہ کوشش کریں</button></div>' + featureGridHTML(t);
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
  h += featureGridHTML(t);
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
  + '<div style="font-size:16px;line-height:2;color:rgba(255,255,255,.94)">یہ ایپ موبائل کی اصل لوکیشن لے کر سورج کی پوزیشن کے حساب سے اسی جگہ کے نماز کے اوقات بتاتی ہے۔ اوقات مفت AlAdhan سروس سے آتے ہیں۔ اس میں کراچی میتھڈ، شافعی اور حنفی دونوں اوقات، ہجری تاریخ، اگلی نماز کا کاؤنٹ ڈاؤن، تسبیح، نماز ٹریکر، ہجری اور انگریزی کیلنڈر، مکروہ اوقات اور خوبصورت گلاس تھیمز شامل ہیں۔ یہ اذان کے آغاز کے اوقات ہیں، ہر مسجد کی جماعت کا وقت اس کا اپنا ہوتا ہے۔</div></div>'
  + '<div class="glass card" style="text-align:center;padding:18px 20px 22px">'
  + '<div class="num" dir="ltr" style="font-size:15px;font-weight:700">Designed by Hafiz Mohsin Salfi</div>'
  + '<div style="font-size:21px;font-weight:700;line-height:1.9">حافظ محسن سلفی</div>'
  + '<div class="muted">رابطہ</div>'
  + '<a class="num" dir="ltr" href="mailto:mohsinsaleem412@gmail.com" style="font-size:14px;font-weight:600;color:' + t.a + '">mohsinsaleem412@gmail.com</a></div>';
}

/* ---------------- مزید سہولتیں: تسبیح، ٹریکر، کیلنڈر، مکروہ اوقات ----------------
   سب مفت اور ایپ کے اندر ہے: کوئی چابی نہیں، ڈیٹا صرف اسی موبائل میں رہتا ہے،
   ہجری تاریخ موبائل کے اپنے Intl کیلنڈر سے آتی ہے اس لیے آف لائن بھی چلتی ہے۔ */

function dateKey(d){ return d.getFullYear() + '-' + pad(d.getMonth()+1) + '-' + pad(d.getDate()); }
function keyToDate(key){ const p = String(key).split('-'); return new Date(+p[0], +p[1]-1, +p[2], 12); }
function shiftKey(key, n){ const d = keyToDate(key); d.setDate(d.getDate() + n); return dateKey(d); }
function minutesOf(hhmm){ const p = String(hhmm).split(':'); return (+p[0]) * 60 + (+p[1]); }
function addMinutes(hhmm, n){
  const m = ((minutesOf(hhmm) + n) % 1440 + 1440) % 1440;
  return pad(Math.floor(m/60)) + ':' + pad(m % 60);
}

const FEATURES = [
 {id:'tasbeeh', n:'تسبیح', s:'ذکر کی گنتی',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="4" r="1.7"/><circle cx="18.5" cy="7" r="1.7"/><circle cx="20" cy="13.5" r="1.7"/><circle cx="16" cy="19" r="1.7"/><circle cx="8" cy="19" r="1.7"/><circle cx="4" cy="13.5" r="1.7"/><circle cx="5.5" cy="7" r="1.7"/><path d="M12 20.5v2"/></svg>'},
 {id:'tracker', n:'نماز ٹریکر', s:'آج کی نمازیں',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="4" y="3" width="16" height="18" rx="4"/><path d="m8.5 12.5 2.5 2.5 4.5-5"/></svg>'},
 {id:'calendar', n:'کیلنڈر', s:'ہجری اور انگریزی',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="5" width="18" height="16" rx="4"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>'},
 {id:'makruh', n:'مکروہ اوقات', s:'احتیاط کے اوقات',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="13" r="4.5"/><path d="M12 3v2.5M4.5 6l1.8 1.8M19.5 6l-1.8 1.8M2.5 20.5h19"/></svg>'}
];

function featureGridHTML(t){
  return '<div class="feathead">مزید سہولتیں</div><div class="featgrid">'
    + FEATURES.map(f => '<button class="glass feat" data-feature="' + f.id + '">'
      + '<span class="featic" style="color:' + t.a + '">' + f.svg + '</span>'
      + '<span class="featn">' + f.n + '</span><span class="feats">' + f.s + '</span></button>').join('')
    + '</div>';
}
function featureShell(title, body){
  return '<button class="glass back" data-back="1">→ واپس</button>'
    + '<div class="h1">' + title + '</div>' + body;
}

/* ----- تسبیح ----- */
const ADHKAR = [
 {id:'subhan', n:'سبحان اللہ', text:'سبحان اللہ'},
 {id:'hamd', n:'الحمد للہ', text:'الحمد للہ'},
 {id:'akbar', n:'اللہ اکبر', text:'اللہ اکبر'},
 {id:'kalima', n:'لا الٰہ الا اللہ', text:'لا الٰہ الا اللہ'},
 {id:'istighfar', n:'استغفر اللہ', text:'استغفر اللہ'},
 {id:'durood', n:'درود شریف', text:'اللہم صل علیٰ محمد و علیٰ آل محمد'}
];
let tasbeeh = Object.assign({dhikr:'subhan', target:33, counts:{}, today:{date:'', total:0}},
  readJSON('namaz-tasbeeh', {}));
function saveTasbeeh(){ try{ localStorage.setItem('namaz-tasbeeh', JSON.stringify(tasbeeh)); }catch(e){} }
function tasbeehToday(){
  const k = dateKey(new Date());
  if (!tasbeeh.today || tasbeeh.today.date !== k) tasbeeh.today = {date:k, total:0};
  return tasbeeh.today;
}
function tasbeehCount(){ return tasbeeh.counts[tasbeeh.dhikr] || 0; }

function tasbeehHTML(t){
  const d = ADHKAR.find(x => x.id === tasbeeh.dhikr) || ADHKAR[0];
  const c = tasbeehCount(), target = tasbeeh.target || 33;
  const pct = Math.min(100, Math.round(c / target * 100));
  let h = '<div class="glass card"><div class="chips">'
    + ADHKAR.map(x => '<button class="chip ' + (x.id === d.id ? 'on' : '') + '" data-dhikr="' + x.id + '">' + x.n + '</button>').join('')
    + '</div></div>';
  h += '<div class="glass hero" style="text-align:center">'
    + '<div style="font-size:26px;font-weight:700;line-height:2;color:' + t.a + '">' + d.text + '</div>'
    + '<button id="tas-tap" class="tapring" style="--p:' + pct + '" aria-label="گنتی بڑھائیں">'
    + '<span class="tapin"><span id="tas-count" class="num">' + c + '</span>'
    + '<span class="muted num" dir="ltr">/ ' + target + '</span></span></button>'
    + '<div id="tas-done" class="note">' + (c >= target ? 'گنتی مکمل ہو گئی ہے۔ چاہیں تو جاری رکھیں یا دوبارہ شروع کریں۔' : 'گنتی کے لیے دائرے پر دبائیں') + '</div>'
    + '<div class="muted" id="tas-total">آج کا کل ذکر: ' + tasbeehToday().total + '</div></div>';
  h += '<div class="glass card"><h2>ہدف</h2><div class="glass segwrap">'
    + [33,99,100].map(n => '<button class="seg num ' + (target === n ? 'on' : '') + '" data-target="' + n + '">' + n + '</button>').join('')
    + '</div><div style="display:flex;gap:8px;margin-top:10px">'
    + '<input id="tas-custom" class="num" type="number" min="1" max="100000" placeholder="اپنا ہدف" aria-label="اپنا ہدف">'
    + '<button class="btn ghost" id="tas-set" style="margin:0;width:auto;padding-inline:22px">لگائیں</button></div>'
    + '<button class="btn ghost" id="tas-undo">ایک کم کریں</button>'
    + '<button class="btn ghost" id="tas-reset">دوبارہ شروع کریں</button></div>';
  return featureShell('تسبیح', h);
}
function updateTasbeehDOM(){
  const c = tasbeehCount(), target = tasbeeh.target || 33;
  const n = document.getElementById('tas-count');
  const ring = document.getElementById('tas-tap');
  const done = document.getElementById('tas-done');
  const total = document.getElementById('tas-total');
  if (n) n.textContent = c;
  if (ring) ring.style.setProperty('--p', Math.min(100, Math.round(c / target * 100)));
  if (done) done.textContent = c >= target
    ? 'گنتی مکمل ہو گئی ہے۔ چاہیں تو جاری رکھیں یا دوبارہ شروع کریں۔' : 'گنتی کے لیے دائرے پر دبائیں';
  if (total) total.textContent = 'آج کا کل ذکر: ' + tasbeehToday().total;
}

/* ----- نماز ٹریکر ----- */
const FIVE = ['Fajr','Dhuhr','Asr','Maghrib','Isha'];
let tracker = readJSON('namaz-tracker', {});
function saveTracker(){ try{ localStorage.setItem('namaz-tracker', JSON.stringify(tracker)); }catch(e){} }
function dayCount(data, key){ const d = data[key] || {}; return FIVE.filter(k => d[k]).length; }
function trackerStreak(data, todayK){
  let key = dayCount(data, todayK) === 5 ? todayK : shiftKey(todayK, -1);
  let n = 0;
  while (dayCount(data, key) === 5 && n < 3650) { n++; key = shiftKey(key, -1); }
  return n;
}
function trackerHTML(t){
  const todayK = dateKey(new Date());
  if (!trackerDate || trackerDate > todayK) trackerDate = todayK;
  const d = tracker[trackerDate] || {};
  const count = dayCount(tracker, trackerDate);
  const showTimes = trackerDate === todayK && day && day.forDate === apiDate(0);
  const label = trackerDate === todayK ? 'آج' : trackerDate === shiftKey(todayK,-1) ? 'کل' : trackerDate;
  let h = '<div class="glass hero" style="text-align:center">'
    + '<div style="font-size:20px;font-weight:700;line-height:1.9">' + esc(label) + '</div>'
    + '<div class="num" dir="ltr" style="font-size:44px;font-weight:800;line-height:1.15">' + count + ' / 5</div>'
    + '<div class="bar"><span style="width:' + (count * 20) + '%;background:' + t.a + '"></span></div>'
    + '<div class="muted" style="margin-top:6px">مسلسل پانچوں نمازوں والے دن: ' + trackerStreak(tracker, todayK) + '</div></div>';
  h += FIVE.map(k => '<button class="glass row trackrow ' + (d[k] ? 'hot' : '') + '" data-prayer="' + k + '">'
    + '<span class="name">' + NAMES[k] + (showTimes ? ' <span class="num muted" dir="ltr">' + esc(day.times[k]) + '</span>' : '') + '</span>'
    + '<span class="check ' + (d[k] ? 'on' : '') + '">' + (d[k] ? '✓' : '') + '</span></button>').join('');
  h += '<div class="glass card"><h2>پچھلے سات دن</h2>';
  for (let i = 0; i < 7; i++) {
    const key = shiftKey(todayK, -i), dd = tracker[key] || {};
    const wd = ['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'][keyToDate(key).getDay()];
    h += '<button class="weekrow ' + (key === trackerDate ? 'on' : '') + '" data-day="' + key + '">'
      + '<span>' + (i === 0 ? 'آج' : wd) + ' <span class="num muted" dir="ltr">' + key.slice(5) + '</span></span>'
      + '<span class="dots">' + FIVE.map(k => '<i class="' + (dd[k] ? 'on' : '') + '"></i>').join('') + '</span>'
      + '<span class="num muted">' + dayCount(tracker, key) + '/5</span></button>';
  }
  const week = [0,1,2,3,4,5,6].reduce((s,i) => s + dayCount(tracker, shiftKey(todayK,-i)), 0);
  h += '<div class="note" style="margin-top:8px">سات دن میں ' + week + ' از 35 نمازیں درج ہیں۔ دن پر دبا کر اس دن کی نمازیں بھی لگا سکتے ہیں۔ یہ ریکارڈ صرف اسی موبائل میں رہتا ہے۔</div></div>';
  return featureShell('نماز ٹریکر', h);
}

/* ----- ہجری اور انگریزی کیلنڈر ----- */
const GREG_MONTHS = ['جنوری','فروری','مارچ','اپریل','مئی','جون','جولائی','اگست','ستمبر','اکتوبر','نومبر','دسمبر'];
const HIJRI_MONTHS = ['محرم','صفر','ربیع الاول','ربیع الثانی','جمادی الاول','جمادی الثانی','رجب','شعبان','رمضان','شوال','ذوالقعدہ','ذوالحجہ'];
let hijriFmt = null;
try {
  const f = new Intl.DateTimeFormat('en-u-ca-islamic-nu-latn', {day:'numeric', month:'numeric', year:'numeric'});
  if (String(f.resolvedOptions().calendar).indexOf('islamic') === 0) hijriFmt = f;
} catch(e){}
function hijriParts(y, m0, d){
  if (!hijriFmt) return null;
  const out = {};
  hijriFmt.formatToParts(new Date(y, m0, d, 12)).forEach(p => {
    if (p.type === 'day' || p.type === 'month' || p.type === 'year') out[p.type] = +p.value;
  });
  return (out.day && out.month && out.year) ? out : null;
}
function calendarHTML(t){
  const now = new Date();
  if (calYear === null) { calYear = now.getFullYear(); calMonth = now.getMonth(); }
  const y = calYear, m = calMonth;
  const days = new Date(y, m+1, 0).getDate();
  const firstWeekday = new Date(y, m, 1).getDay();
  const hFirst = hijriParts(y, m, 1), hLast = hijriParts(y, m, days);
  const hijriRange = hFirst && hLast
    ? (hFirst.month === hLast.month && hFirst.year === hLast.year
        ? HIJRI_MONTHS[hFirst.month-1] + ' ' + hFirst.year + 'ھ'
        : HIJRI_MONTHS[hFirst.month-1] + ' – ' + HIJRI_MONTHS[hLast.month-1] + ' ' + hLast.year + 'ھ')
    : '';
  let h = '<div class="glass card">'
    + '<div style="display:flex;align-items:center;justify-content:space-between;gap:8px">'
    + '<button class="glass back" data-cal="-1" style="margin:0">پچھلا</button>'
    + '<div style="text-align:center"><div style="font-size:20px;font-weight:700;line-height:1.85">'
    + GREG_MONTHS[m] + ' <span class="num">' + y + '</span></div>'
    + '<div class="muted" style="color:' + t.a + '">' + esc(hijriRange) + '</div></div>'
    + '<button class="glass back" data-cal="1" style="margin:0">اگلا</button></div>'
    + '<div class="glass segwrap" style="margin-top:12px">'
    + '<button class="seg ' + (calHijriBig ? '' : 'on') + '" data-calbig="0">انگریزی بڑی</button>'
    + '<button class="seg ' + (calHijriBig ? 'on' : '') + '" data-calbig="1">ہجری بڑی</button></div>';
  h += '<div class="calgrid calhead">'
    + ['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'].map(x => '<span>' + x + '</span>').join('') + '</div>';
  h += '<div class="calgrid">';
  for (let i = 0; i < firstWeekday; i++) h += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const hp = hijriParts(y, m, d);
    const isToday = y === now.getFullYear() && m === now.getMonth() && d === now.getDate();
    const big = calHijriBig && hp ? hp.day : d;
    const small = hp ? (calHijriBig ? d : hp.day) : '';
    h += '<div class="calcell ' + (isToday ? 'today' : '') + '">'
      + '<span class="num calbig">' + big + '</span>'
      + '<span class="num calsmall">' + small + '</span>'
      + (hp && hp.day === 1 ? '<span class="calmon" style="color:' + t.a + '">' + HIJRI_MONTHS[hp.month-1] + '</span>' : '')
      + '</div>';
  }
  h += '</div>';
  if (y !== now.getFullYear() || m !== now.getMonth())
    h += '<button class="btn ghost" id="cal-today">آج کے مہینے پر واپس</button>';
  h += '<div class="note" style="margin-top:10px">بڑی تاریخ ' + (calHijriBig ? 'ہجری' : 'انگریزی')
    + ' اور چھوٹی ' + (calHijriBig ? 'انگریزی' : 'ہجری') + ' ہے۔'
    + (hijriFmt ? ' ہجری تاریخ حسابی کیلنڈر سے ہے، چاند دیکھنے سے ایک دن کا فرق آ سکتا ہے۔'
                : ' اس براؤزر میں ہجری کیلنڈر دستیاب نہیں، اس لیے صرف انگریزی تاریخ دکھائی جا رہی ہے۔')
    + '</div></div>';
  return featureShell('کیلنڈر', h);
}

/* ----- مکروہ اوقات ----- */
function makruhWindows(times){
  return [
   {id:'sunrise', n:'طلوعِ آفتاب', from:times.Sunrise, to:addMinutes(times.Sunrise, 20),
    note:'سورج نکلتے وقت، احتیاطاً طلوع کے بعد تقریباً 20 منٹ تک'},
   {id:'zawal', n:'زوال', from:addMinutes(times.Dhuhr, -10), to:times.Dhuhr,
    note:'سورج کے بالکل سر پر ہونے کے آس پاس، احتیاطاً ظہر سے تقریباً 10 منٹ پہلے تک'},
   {id:'sunset', n:'غروبِ آفتاب', from:addMinutes(times.Maghrib, -20), to:times.Maghrib,
    note:'سورج ڈوبتے وقت، احتیاطاً مغرب سے تقریباً 20 منٹ پہلے سے'}
  ];
}
function makruhHTML(t){
  if (!day || day.forDate !== apiDate(0)) {
    return featureShell('مکروہ اوقات',
      '<div class="glass card"><div class="note">مکروہ اوقات آج کے اصل اوقات سے نکالے جاتے ہیں، اور آج کے اوقات ابھی نہیں آئے۔ لوکیشن کی اجازت دیں یا انٹرنیٹ چیک کر کے اوقات تازہ کریں، پھر یہاں آج کے احتیاطی اوقات نظر آئیں گے۔</div>'
      + '<button class="btn" id="gps">میری لوکیشن کے اوقات لاؤ</button>'
      + '<button class="btn ghost" id="retry">اوقات تازہ کریں</button></div>');
  }
  const nowM = new Date().getHours() * 60 + new Date().getMinutes();
  let h = '<div class="muted" style="padding:0 6px">' + esc(locationNow ? locationNow.label : '')
    + ' · ' + esc(day.readable) + '</div>';
  h += makruhWindows(day.times).map(w => {
    const active = nowM >= minutesOf(w.from) && nowM < minutesOf(w.to);
    return '<div class="glass card' + (active ? ' makruhnow' : '') + '">'
      + '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">'
      + '<h2>' + w.n + '</h2>'
      + '<span class="num" dir="ltr" style="font-size:19px;font-weight:800">' + esc(w.from) + ' – ' + esc(w.to) + '</span></div>'
      + '<div class="note">' + w.note + '</div>'
      + (active ? '<div class="note" style="color:' + t.a + ';font-weight:700">اس وقت احتیاط کا وقت ہے</div>' : '')
      + '</div>';
  }).join('');
  h += '<div class="glass card"><div class="note">یہ تین سخت احتیاطی اوقات ہیں جن میں نماز سے رکنے کی احادیث آئی ہیں۔ منٹوں کی ٹھیک حد میں مسالک اور اہلِ علم کے ہاں فرق ہے، اس لیے یہاں عام احتیاطی اندازہ دیا گیا ہے، فتویٰ نہیں۔ اپنے مسجد کے جدول اور اپنے عالم کی رہنمائی کو مقدم رکھیں۔</div></div>';
  return featureShell('مکروہ اوقات', h);
}

function featureHTML(t){
  if (feature === 'tasbeeh') return tasbeehHTML(t);
  if (feature === 'tracker') return trackerHTML(t);
  if (feature === 'calendar') return calendarHTML(t);
  if (feature === 'makruh') return makruhHTML(t);
  return homeHTML(t);
}
function bindFeature(){
  document.querySelectorAll('[data-feature]').forEach(b => b.onclick = () => {
    feature = b.dataset.feature; render(); window.scrollTo(0,0);
  });
  document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => {
    feature = null; render(); window.scrollTo(0,0);
  });
  const on = (id, fn) => { const e = document.getElementById(id); if (e) e.onclick = fn; };
  document.querySelectorAll('[data-dhikr]').forEach(b => b.onclick = () => {
    tasbeeh.dhikr = b.dataset.dhikr; saveTasbeeh(); render();
  });
  document.querySelectorAll('[data-target]').forEach(b => b.onclick = () => {
    tasbeeh.target = +b.dataset.target; saveTasbeeh(); render();
  });
  on('tas-tap', () => {
    tasbeeh.counts[tasbeeh.dhikr] = tasbeehCount() + 1;
    tasbeehToday().total++;
    saveTasbeeh(); updateTasbeehDOM();
    if (navigator.vibrate) navigator.vibrate(tasbeehCount() === tasbeeh.target ? [90,60,90] : 15);
  });
  on('tas-undo', () => {
    if (tasbeehCount() > 0) {
      tasbeeh.counts[tasbeeh.dhikr] = tasbeehCount() - 1;
      tasbeehToday().total = Math.max(0, tasbeehToday().total - 1);
      saveTasbeeh(); updateTasbeehDOM();
    }
  });
  on('tas-reset', () => {
    if (tasbeehCount() && !window.confirm('اس ذکر کی گنتی صفر کر دی جائے؟')) return;
    tasbeeh.counts[tasbeeh.dhikr] = 0; saveTasbeeh(); updateTasbeehDOM();
  });
  on('tas-set', () => {
    const e = document.getElementById('tas-custom');
    const n = e ? Math.round(+e.value) : 0;
    if (n >= 1 && n <= 100000) { tasbeeh.target = n; saveTasbeeh(); render(); }
  });
  document.querySelectorAll('[data-prayer]').forEach(b => b.onclick = () => {
    const key = trackerDate || dateKey(new Date());
    tracker[key] = tracker[key] || {};
    tracker[key][b.dataset.prayer] = !tracker[key][b.dataset.prayer];
    saveTracker(); render();
  });
  document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
    trackerDate = b.dataset.day; render(); window.scrollTo(0,0);
  });
  document.querySelectorAll('[data-cal]').forEach(b => b.onclick = () => {
    const d = new Date(calYear, calMonth + (+b.dataset.cal), 1);
    calYear = d.getFullYear(); calMonth = d.getMonth(); render();
  });
  document.querySelectorAll('[data-calbig]').forEach(b => b.onclick = () => {
    calHijriBig = b.dataset.calbig === '1'; render();
  });
  on('cal-today', () => { calYear = null; calMonth = null; render(); });
}

function render(){
  const t = THEMES[prefs.theme] || THEMES[0];
  document.getElementById('app').style.background = t.bg;
  document.getElementById('screen').innerHTML =
    tab === 0 ? (feature ? featureHTML(t) : homeHTML(t)) : tab === 1 ? settingsHTML() : aboutHTML(t);
  const labels = ['ہوم','سیٹنگز','تعارف'];
  document.getElementById('nav').innerHTML = labels.map((x,i) =>
    '<button class="tab ' + (tab === i ? 'on' : '') + '" data-tab="' + i + '">' + ICONS[i] + x + '</button>').join('');
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tab = +b.dataset.tab; feature = null; render(); window.scrollTo(0,0); });
  bindFeature();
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
setInterval(() => { if (tab === 0 && !feature && day) render(); }, 30000);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
}

/* First run: use remembered location if there is one, otherwise ask on screen
   (a clear button is better than a surprise permission popup). */
if (locationNow) loadTimes(); else { status = 'need-location'; render(); }
