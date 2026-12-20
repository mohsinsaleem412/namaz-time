'use strict';
/* اوقاتِ نماز — installable web app.
   Real data only: browser GPS (or a clearly labelled Pakpattan fallback)
   -> free AlAdhan API. Exact coordinates, local date, device IANA timezone,
   calculation method, Shafi/Hanafi school, angle-based high-latitude rule.
   Times are shown exactly as the API returns them, with no app-side rounding. */

/* ہر تھیم کا اپنا Liquid Glass وال پیپر: w1 گہرا بنیادی رنگ، w2/w3 درمیانی
   لہریں، w4 روشن چمک، horizon نیچے کی ہلکی افق، tint متن والے کارڈز کا
   گہرا رنگ (rgb)، glow سنہری/روشن لہجہ۔ شیشہ خود بے رنگ رہتا ہے،
   رنگ وال پیپر سے آتا ہے — چاروں تھیمز پر یہی انداز لاگو ہے۔ */
const THEMES = [
 {name:'زمردی رات', wall:'emerald', bg1:'#042f2e', bg2:'#064e3b', bg3:'#022c22', accent:'#34d399', gold:'#f59e0b',
  primary:'#022c22', deep:'#022c22', mid:'#064e3b', soft:'#d9eadf', light:'#f3f6ec',
  w1:'#042f2e', w2:'#064e3b', w3:'#34d399', w4:'#34d399', horizon:'245,158,11', tint:'2,44,34', glow:'#f59e0b',
  dot:'linear-gradient(135deg,#10b981,#064e3b)'},
 {name:'سنہری غروب', wall:'sunset', bg1:'#431407', bg2:'#7c2d12', bg3:'#2a0a04', accent:'#fb923c', gold:'#fde047',
  primary:'#2a0a04', deep:'#2a0a04', mid:'#7c2d12', soft:'#f3ddd2', light:'#faf1e9',
  w1:'#431407', w2:'#7c2d12', w3:'#fb923c', w4:'#fb923c', horizon:'253,224,71', tint:'42,10,4', glow:'#fde047',
  dot:'linear-gradient(135deg,#fb923c,#9a3412)'},
 {name:'نیلی سحر', wall:'blue', bg1:'#0f172a', bg2:'#1e3a8a', bg3:'#020617', accent:'#38bdf8', gold:'#fbbf24',
  primary:'#020617', deep:'#020617', mid:'#1e3a8a', soft:'#d7e9f2', light:'#eef4f7',
  w1:'#0f172a', w2:'#1e3a8a', w3:'#38bdf8', w4:'#38bdf8', horizon:'251,191,36', tint:'2,6,23', glow:'#fbbf24',
  dot:'linear-gradient(135deg,#38bdf8,#1e3a8a)'},
 {name:'شاہی جامنی', wall:'purple', bg1:'#2e1065', bg2:'#581c87', bg3:'#14052e', accent:'#c084fc', gold:'#f472b6',
  primary:'#14052e', deep:'#14052e', mid:'#581c87', soft:'#e4dbf2', light:'#f4f0f8',
  w1:'#2e1065', w2:'#581c87', w3:'#c084fc', w4:'#c084fc', horizon:'244,114,182', tint:'20,5,46', glow:'#f472b6',
  dot:'linear-gradient(135deg,#c084fc,#581c87)'}
];
const METHODS = [
 {v:1, n:'کراچی (پاکستان) — فجر/عشاء 18°', s:'کراچی', sub:'پاکستان · 18°'},
 {v:3, n:'مسلم ورلڈ لیگ — 18°/17°', s:'مسلم ورلڈ لیگ', sub:'18° / 17°'},
 {v:2, n:'ISNA شمالی امریکا — 15°/15°', s:'ISNA', sub:'شمالی امریکا · 15°'},
 {v:4, n:'ام القریٰ مکہ — 18.5°، عشاء مغرب کے 90 منٹ بعد', s:'ام القریٰ', sub:'مکہ · 18.5°'},
 {v:5, n:'مصری — 19.5°/17.5°', s:'مصری', sub:'19.5° / 17.5°'},
 {v:13, n:'ترکی (دیانت) — فجر/عشاء 18°/17°', s:'ترکی (دیانت)', sub:'18° / 17°'}
];
const APP_ICON_SVG='<svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="var(--gold)" stroke-width="1.6"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/><path d="M19 3v4M21 5h-4"/></svg>';
const METHOD_ICON='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M20 13.5A8.5 8.5 0 1 1 10.5 4a7 7 0 0 0 9.5 9.5Z"/><path d="m17.5 3.5.6 1.7 1.7.6-1.7.6-.6 1.7-.6-1.7-1.7-.6 1.7-.6Z"/></svg>';
/* علاقے کا مستند طریقہ: موبائل کے ٹائم زون سے صرف رہنمائی/بیج کے لیے۔
   صارف کا اپنا منتخب طریقہ اس سے کبھی خود نہیں بدلتا۔ */
function recommendedMethod(){
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch(e){}
  if (tz === 'Asia/Karachi') return 1;                       // پاکستان: کراچی
  if (tz === 'Asia/Riyadh') return 4;                        // سعودی عرب: ام القریٰ
  if (tz === 'Europe/Istanbul' || tz === 'Asia/Istanbul') return 13; // ترکی: دیانت
  if (tz === 'Africa/Cairo') return 5;                       // مصر: مصری
  if (/^(US|Canada|Mexico)\//.test(tz) ||
      /^America\/(New_York|Detroit|Chicago|Denver|Boise|Phoenix|Los_Angeles|Anchorage|Juneau|Sitka|Yakutat|Nome|Adak|Atka|Metlakatla|Toronto|Montreal|Vancouver|Winnipeg|Edmonton|Halifax|St_Johns|Regina|Swift_Current|Yellowknife|Whitehorse|Dawson|Inuvik|Iqaluit|Rankin_Inlet|Resolute|Cambridge_Bay|Atikokan|Blanc-Sablon|Moncton|Glace_Bay|Goose_Bay|Mexico_City|Tijuana|Monterrey|Mazatlan|Chihuahua|Ciudad_Juarez|Hermosillo|Cancun|Merida|Indiana|Kentucky|North_Dakota|Puerto_Rico|Santo_Domingo|Havana|Port-au-Prince|Nassau|Jamaica|Panama|Costa_Rica|Guatemala|Tegucigalpa|Managua|El_Salvador|Belize)/.test(tz)) return 2; // شمالی امریکا: ISNA
  return 3;                                                  // باقی دنیا: مسلم ورلڈ لیگ
}
const NAMES = {Fajr:'فجر', Sunrise:'طلوعِ آفتاب', Dhuhr:'ظہر', Asr:'عصر', Maghrib:'مغرب', Isha:'عشاء'};
const FALLBACK = {lat:30.34, lon:73.39, label:'پاکپتن', labelUr:'پاکپتن', labelEn:'Pakpattan', source:'fallback'};
const MORE_TAB = 'مزید';  // نئے سیکشن کا نام — محسن کے چننے پر صرف یہی بدلیں
const ICONS = [
 '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 11 12 3l9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z"/></svg>',
 '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3.5" y="3.5" width="7" height="7" rx="2"/><rect x="13.5" y="3.5" width="7" height="7" rx="2"/><rect x="3.5" y="13.5" width="7" height="7" rx="2"/><rect x="13.5" y="13.5" width="7" height="7" rx="2"/></svg>',
 '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v3M12 18.2v3M2.8 12h3M18.2 12h3M5.5 5.5l2.1 2.1M16.4 16.4l2.1 2.1M18.5 5.5l-2.1 2.1M7.6 16.4l-2.1 2.1"/></svg>',
 '<svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.5"/></svg>'
];

function readJSON(key, fallback) {
  try { const v = JSON.parse(localStorage.getItem(key)); return v && typeof v === 'object' ? v : fallback; }
  catch (e) { return fallback; }
}
let prefs = Object.assign({school:0, method:1, theme:0, lang:'ur', clock:12}, readJSON('namaz-prefs', {}));
let tab = 0;
let locationNow = readJSON('namaz-location', null);   // {lat,lon,label,source,accuracy}
let day = null;          // today's fetched data
let tomorrowFajr = null; // only when today's prayers are over
let status = 'loading';  // loading | ready | offline-cache | error | need-location
let statusNote = '';
let installPrompt = null;
let feature = null;      // null | tasbeeh | tracker | calendar | makruh | qibla | azkar | city | timetable | fasting | moon
let azkarPeriod = null;   // morning | evening
let trackerDate = null;  // date key being viewed in the tracker (default today)
let calYear = null, calMonth = null, calHijriBig = false;
/* پہلی بار کا تعارف: صرف نئے صارف کو۔ جس کے پاس پہلے سے کوئی namaz-* ریکارڈ
   ہو وہ پرانا صارف ہے، اسے خاموشی سے onboarded مان لیں، تعارف نہ دکھائیں۔ */
let onboardSlide = null;   // null | 0 | 1 | 2
let onboardFrom = null;    // null (پہلی بار) | 'about' (تعارف سے دوبارہ)
try {
  if (!localStorage.getItem('namaz-onboarded')) {
    const existing = ['namaz-prefs','namaz-location','namaz-cache','namaz-tasbeeh','namaz-tracker']
      .some(k => localStorage.getItem(k));
    if (existing) localStorage.setItem('namaz-onboarded', '1');
    else onboardSlide = 0;
  }
} catch(e) { onboardSlide = 0; }
function finishOnboard(){
  try { localStorage.setItem('namaz-onboarded', '1'); } catch(e){}
  tab = onboardFrom === 'about' ? 3 : 0;
  onboardSlide = null; onboardFrom = null; feature = null;
  render(); window.scrollTo(0,0);
}

function savePrefs(){ try{ localStorage.setItem('namaz-prefs', JSON.stringify(prefs)); }catch(e){} }
function esc(s){ return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])); }
function pad(n){ return String(n).padStart(2,'0'); }
function apiDate(offset){
  const d = new Date(); d.setDate(d.getDate() + (offset || 0));
  return pad(d.getDate()) + '-' + pad(d.getMonth()+1) + '-' + d.getFullYear();
}

async function fetchDay(loc, offset){
  const tz = loc.timezone || (Intl.DateTimeFormat().resolvedOptions().timeZone) || 'Asia/Karachi';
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

/* جگہ کا اصل نام: GPS پر Nominatim سے شہر/قصبے کا نام (اردو + انگریزی)،
   لوکیشن کے ساتھ محفوظ، تاکہ آف لائن بھی رہے۔ ناکامی پر میری لوکیشن۔ */
function placeLabel(loc){
  if (!loc) return 'لوکیشن';
  if (prefs.lang === 'en') return loc.labelEn || loc.label || 'My Location';
  return loc.labelUr || loc.label || 'میری لوکیشن';
}
async function reverseName(lat, lon, lang){
  const u = 'https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10'
    + '&lat=' + lat + '&lon=' + lon + '&accept-language=' + lang;
  const r = await fetch(u, {headers:{'Accept':'application/json'}});
  if (!r.ok) throw new Error('HTTP ' + r.status);
  const j = await r.json(); const a = j.address || {};
  return a.city || a.town || a.village || a.municipality || a.county
    || a.state_district || j.name || '';
}
let placeResolving = false;
async function resolvePlaceName(){
  const loc = locationNow;
  if (!loc || loc.source !== 'gps' || loc.labelUr || placeResolving) return;
  placeResolving = true;
  try {
    const [ur, en] = await Promise.all([
      reverseName(loc.lat, loc.lon, 'ur').catch(() => ''),
      reverseName(loc.lat, loc.lon, 'en').catch(() => '')
    ]);
    if ((ur || en) && locationNow && locationNow.source === 'gps'
        && locationNow.lat === loc.lat && locationNow.lon === loc.lon) {
      locationNow.labelUr = ur || en;
      locationNow.labelEn = en || ur;
      locationNow.label = locationNow.labelUr;
      try { localStorage.setItem('namaz-location', JSON.stringify(locationNow)); } catch(e){}
      render();
    }
  } catch(e){} finally { placeResolving = false; }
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
        + esc(day.readable || day.forDate) + ' · جگہ: ' + esc(placeLabel(cache.location));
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
    try{ localStorage.setItem('namaz-location', JSON.stringify(locationNow));
         localStorage.removeItem('namaz-city'); }catch(e){}
    statusNote = ''; loadTimes(); resolvePlaceName();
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
  let s = Math.max(0, Math.floor((d - new Date()) / 1000));
  const h = Math.floor(s / 3600); s %= 3600;
  return h + ':' + pad(Math.floor(s / 60)) + ':' + pad(s % 60);
}
const PRAYER_ICONS = {
  Fajr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M5 17a7 7 0 0 1 14 0"/><path d="M12 5V2.5M4.8 8.2 3 6.4M19.2 8.2 21 6.4M3 20.5h18M7 17h10"/></svg>',
  Sunrise:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18a6 6 0 0 1 12 0"/><path d="M12 8V3M8.8 5.2 12 2l3.2 3.2M3 21h18M6 18h12"/></svg>',
  Dhuhr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.4M12 19.1v2.4M2.5 12h2.4M19.1 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7"/></svg>',
  Asr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="13" r="4"/><path d="M12 3.5v2.2M4.2 7.5l1.6 1.6M19.8 7.5l-1.6 1.6M3 20.5h18"/></svg>',
  Maghrib:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 18a6 6 0 0 1 12 0"/><path d="M12 3v5M8.8 5.8 12 9l3.2-3.2M3 21h18M6 18h12"/></svg>',
  Isha:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 15.5A8.5 8.5 0 1 1 8.5 4a7 7 0 0 0 11.5 11.5Z"/><path d="M18.5 3v3M17 4.5h3"/></svg>'
};
const PRAYER_SHORT = {Fajr:'فجر', Sunrise:'طلوع', Dhuhr:'ظہر', Asr:'عصر', Maghrib:'مغرب', Isha:'عشاء'};

function fmt12(hhmm){
  const p=String(hhmm).split(':'); const h=+p[0];
  if (+prefs.clock === 24) return pad(h)+':'+p[1];
  return pad(h%12||12)+':'+p[1]+' '+(h<12?'AM':'PM');
}
function urduDate(d){ return d.getDate()+' '+GREG_MONTHS[d.getMonth()]+' '+d.getFullYear(); }
function dayDateObj(){
  if(!day||!day.forDate) return new Date();
  const p=day.forDate.split('-'); return new Date(+p[2],+p[1]-1,+p[0],12);
}
const PIN='<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21s7-5.5 7-11a7 7 0 1 0-14 0c0 5.5 7 11 7 11Z"/><circle cx="12" cy="10" r="2.6"/></svg>';
function shell(title, body, back, extra){
  return '<div class="lightpage"><header class="phead">'
    +(back?'<button class="backpill" data-back="1"><span aria-hidden="true">→</span> واپس</button>':'')
    +'<h1>'+title+'</h1>'+(extra||'')+'</header><div class="lbody">'+body+'</div></div>';
}

function clockText(){
  const d=new Date(), h=d.getHours();
  if (+prefs.clock === 24) return pad(h)+':'+pad(d.getMinutes())+':'+pad(d.getSeconds());
  return pad(h%12||12)+':'+pad(d.getMinutes())+':'+pad(d.getSeconds())+' '+(h<12?'AM':'PM');
}
function brandRow(){
  // English date is long: two lines (Hijri, then Gregorian) so it never
  // touches the theme dots. Urdu stays one line. Name/dots do not move.
  const sub = !day ? '' : (prefs.lang === 'en'
    ? '<p class="brand-date">'+esc(day.hijri)+'</p><p class="brand-date">'+urduDate(dayDateObj())+'</p>'
    : '<p class="brand-date">'+esc(day.hijri)+' · '+urduDate(dayDateObj())+'</p>');
  return '<div class="brandrow"><div class="brand"><h1>اوقاتِ نماز</h1>'+sub+'</div>'
    +'<div class="theme-pills" aria-label="تھیم منتخب کریں">'
    +THEMES.map((x,i)=>'<button type="button" class="theme-dot'+(prefs.theme===i?' active':'')+'" data-theme="'+i+'" title="'+esc(x.name)+'" aria-label="'+esc(x.name)+'" aria-pressed="'+(prefs.theme===i)+'" style="background:'+x.dot+'"></button>').join('')
    +'</div></div>';
}
const MOSQUE_SVG='<svg class="mosque-bg" viewBox="0 0 400 90" fill="#fff" aria-hidden="true"><path d="M0 90V65h40V40l6-12 6 12v25h35c10-28 45-38 65-20 14-26 60-32 80-8 22-18 58-8 68 27h30V38l7-14 7 14v27h56v25H0z"/></svg>';

function homeHTML(t){
  let h='<div class="home">'+brandRow();
  if(status==='need-location'){
    return h+'<div class="dcard"><h2>پہلی بار لوکیشن کی اجازت</h2>'
      +'<div class="dnote">درست اوقات کے لیے موبائل کی لوکیشن چاہیے۔ لوکیشن صرف نماز کے اوقات لانے کے لیے استعمال ہوگی۔</div>'
      +'<div class="hbtns"><button class="hbtn gold" id="gps">میری لوکیشن کے اوقات لاؤ</button>'
      +'<button class="hbtn" id="fallback">پاکپتن کے اوقات دکھاؤ</button></div></div>'+'</div>';
  }
  if(status==='loading'&&!day){
    return h+'<div class="dcard"><div class="dnote">'+esc(statusNote||'اوقات لائے جا رہے ہیں…')+'</div></div>'+'</div>';
  }
  if(!day){
    return h+'<div class="dcard"><div class="dnote">'+esc(statusNote)+'</div>'
      +'<button class="hbtn gold wide" id="retry">دوبارہ کوشش کریں</button></div>'+'</div>';
  }
  const next=nextPrayer();
  const heroName=next?next.label:(tomorrowFajr?'فجر (کل)':'آج کی نمازیں مکمل');
  const heroTime=next?next.time:(tomorrowFajr||day.times.Isha);
  const heroDate=next?next.d:(tomorrowFajr?timeToday(tomorrowFajr,1):null);
  const hotKey=next?next.k:(tomorrowFajr?'Fajr':null);
  const nowMs=Date.now();
  /* progress ring: elapsed share between previous and next prayer (5 prayers) */
  const FIVE=['Fajr','Dhuhr','Asr','Maghrib','Isha'];
  let prevDate=null;
  if(heroDate){
    if(next){
      const idx=FIVE.indexOf(next.k);
      prevDate = idx>0 ? timeToday(day.times[FIVE[idx-1]],0) : timeToday(day.times.Isha,-1);
    } else {
      prevDate = timeToday(day.times.Isha,0);
    }
  }
  let pct=0;
  if(heroDate&&prevDate){
    const span=heroDate.getTime()-prevDate.getTime();
    if(span>0) pct=Math.min(100,Math.max(0,Math.round((nowMs-prevDate.getTime())/span*100)));
  }
  const CIRC=314.16;
  const ringOff=(CIRC-(CIRC*pct/100)).toFixed(1);
  h+='<div class="hero-card">'
    +'<div class="hero-top"><span class="pill place-pill">'+PIN+esc(placeLabel(locationNow))+'</span>'
    +'<span class="pill fresh-pill"><i></i>'+(status==='offline-cache'?'محفوظ اوقات':'تازہ اوقات')+'</span>'
    +'<span class="pill num clock-pill" dir="ltr" id="live-clock">'+clockText()+'</span></div>'
    +'<div class="ring-wrap"><div class="next-info"><div class="next-label">اگلی نماز</div>'
    +'<div class="next-name">'+esc(heroName)+'</div>'
    +(heroDate?'<div class="next-count num" dir="ltr" id="countdown" data-countdown-to="'+heroDate.getTime()+'" data-prev-from="'+(prevDate?prevDate.getTime():'')+'">'+countdownText(heroDate)+'</div>'
      :'<div class="next-count-done">آج کی نمازیں مکمل</div>')
    +'<div class="next-time"><span class="num" dir="ltr">'+esc(fmt12(heroTime))+'</span></div></div>'
    +'<svg class="svg-ring" viewBox="0 0 120 120" aria-hidden="true">'
    +'<circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,0.14)" stroke-width="8"></circle>'
    +'<circle id="progress-ring" cx="60" cy="60" r="50" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+CIRC+'" stroke-dashoffset="'+ringOff+'" transform="rotate(-90 60 60)"></circle>'
    +'<text x="60" y="66" text-anchor="middle" fill="#fff" font-size="15" font-weight="700" id="ring-pct">'+pct+'%</text></svg></div>'
    +'<div class="badges">'
    +'<div class="badge"><span>سحری</span><strong class="num" dir="ltr">'+esc(fmt12(day.times.Fajr))+'</strong></div>'
    +'<div class="badge"><span>طلوعِ آفتاب</span><strong class="num" dir="ltr">'+esc(fmt12(day.times.Sunrise))+'</strong></div>'
    +'<div class="badge"><span>افطار</span><strong class="num" dir="ltr">'+esc(fmt12(day.times.Maghrib))+'</strong></div>'
    +'</div>'+MOSQUE_SVG+'</div>';
  h+='<div class="prayer-list-card"><div class="prayer-list">'
    +Object.keys(NAMES).map(k=>{
      const passed=timeToday(day.times[k],0).getTime()<=nowMs;
      const isNext=hotKey===k;
      return '<div class="prayer-row'+(isNext?' current':'')+(passed&&!isNext?' passed':'')+'">'
        +'<span class="prow-icon" aria-hidden="true">'+PRAYER_ICONS[k]+'</span>'
        +'<span class="prow-names"><span class="prayer-name">'+NAMES[k]+'</span>'
        +'<span class="prayer-sub num" dir="ltr">'+k+'</span></span>'
        +(isNext?'<span class="nextbadge">اگلی نماز</span>':'')
        +'<span class="prayer-time num" dir="ltr">'+esc(fmt12(day.times[k]))+'</span></div>';
    }).join('')
    +'</div><div class="pwfoot"><span class="num" dir="ltr">'+esc(day.timezone)+'</span>'
    +'<span>'+(next?(prefs.school?'حنفی اوقات':'شافعی اوقات'):'عشاء کے بعد کل کی فجر')+'</span></div></div>';
  if(statusNote) h+='<div class="dcard"><div class="dnote">'+statusNote+'</div></div>';
  h+='<div class="hbtns"><button class="hbtn" id="gps">لوکیشن دوبارہ لیں</button>'
    +'<button class="hbtn" id="retry">اوقات تازہ کریں</button></div></div>';
  return h;
}

function settingsHTML(){
  const installed=window.matchMedia('(display-mode: standalone)').matches||window.navigator.standalone;
  let h='<div class="wcard setcard"><div class="cardhead"><h2>مکتبِ فکر</h2><span class="small">فرق عصر میں آتا ہے</span></div>'
    +'<div class="twobtns"><button id="hanafi" class="pillbtn '+(prefs.school?'on':'')+'">حنفی</button>'
    +'<button id="shafi" class="pillbtn '+(prefs.school?'':'on')+'">شافعی</button></div>'
    +'<div class="note">حنفی عصر بعد میں ہوتی ہے۔</div></div>';
  const recMethod = recommendedMethod();
  const recName = (METHODS.find(m=>m.v===recMethod) || METHODS[0]).s;
  h+='<div class="wcard setcard"><div class="cardhead"><h2>حساب کا طریقہ</h2><span class="small">فجر و عشاء کا زاویہ</span></div>'
    +'<div class="methodgrid">'+METHODS.map(m=>'<button class="mcard '+(prefs.method===m.v?'on':'')+(m.v===recMethod?' rec':'')+'" data-method="'+m.v+'" title="'+esc(m.n)+(m.v===recMethod?' — آپ کے علاقے کے لیے مستند':'')+'" aria-pressed="'+(prefs.method===m.v)+'">'
      +'<span class="micon" aria-hidden="true">'+METHOD_ICON+'</span>'
      +'<span class="mname">'+esc(m.s)+'</span>'
      +'<span class="msub num">'+esc(m.sub)+'</span>'
      +(m.v===recMethod?'<span class="mbadge">★ آپ کے علاقے کے لیے مستند</span>':'')
      +(prefs.method===m.v?'<span class="mcheck" aria-hidden="true">✓</span>':'')+'</button>').join('')+'</div>'
    +'<div class="note methodnote">آپ کے علاقے کے لیے مستند طریقہ: <b>'+esc(recName)+'</b> ★<br>'
    +'اوقات آپ کی اصل جگہ (GPS) پر اسی طریقے کے سرکاری زاویوں سے حساب ہوتے ہیں؛ پاکستان میں کراچی والا مستند ہے۔ طریقہ بدلنے سے اوقات اسی طریقے کے زاویوں سے دوبارہ حساب ہوتے ہیں، اور آپ کا اپنا منتخب طریقہ خود نہیں بدلتا۔</div></div>';
  h+='<div class="wcard setcard"><div class="cardhead"><h2>زبان</h2><span class="small">اردو / English</span></div>'
    +'<div class="twobtns"><button id="lang-ur" class="pillbtn '+(prefs.lang!=='en'?'on':'')+'">اردو</button>'
    +'<button id="lang-en" class="pillbtn '+(prefs.lang==='en'?'on':'')+'">English</button></div></div>';
  h+='<div class="wcard setcard"><div class="cardhead"><h2>گھڑی کا فارمیٹ</h2><span class="small">تمام اوقات پر لاگو</span></div>'
    +'<div class="twobtns"><button id="clock-12" class="pillbtn '+(+prefs.clock!==24?'on':'')+'">12 گھنٹے</button>'
    +'<button id="clock-24" class="pillbtn '+(+prefs.clock===24?'on':'')+'">24 گھنٹے</button></div></div>';
  h+='<div class="wcard">';
  if(installed) h+='<div class="installhead">یہ ایپ پہلے سے انسٹال ہے</div>';
  else if(installPrompt) h+='<button class="bigbtn" id="install">موبائل پر انسٹال کریں</button><div class="note">ایک دبانے سے یہ ہوم اسکرین پر ایپ کی طرح آ جائے گی۔</div>';
  else h+='<div class="installhead">موبائل پر انسٹال کریں</div>'
    +'<div class="note">• Chrome: مینو سے Install app دبا کر ہوم اسکرین پر لگائیں۔<br>• Safari: Share بٹن دبا کر Add to Home Screen منتخب کریں۔</div>';
  return shell('سیٹنگز',h+'</div>',false);
}

function aboutHTML(t){
  const feats=[
    ['اصل لوکیشن کے اوقات','موبائل کی اصل لوکیشن لے کر مفت AlAdhan سروس سے اسی جگہ کے نماز کے اوقات'],
    ['کراچی میتھڈ','شافعی اور حنفی دونوں اوقات'],
    ['ہجری تاریخ','اگلی نماز کا کاؤنٹ ڈاؤن بھی ساتھ'],
    ['تسبیح','ذکر کی گنتی محفوظ رہتی ہے'],
    ['نماز ٹریکر','روز کی نمازوں کا ریکارڈ'],
    ['کیلنڈر','ہجری اور انگریزی دونوں'],
    ['مکروہ اوقات','احتیاط کے اوقات'],
    ['قبلہ کمپاس','کعبہ کی سمت'],
    ['صبح و شام کے اذکار','مسنون اذکار حوالوں کے ساتھ'],
    ['شہر تلاش','کسی شہر کے اوقات'],
    ['مہینے کا ٹائم ٹیبل','پورا مہینہ ایک نظر میں'],
    ['روزہ ٹریکر','سحری و افطاری کے ساتھ'],
    ['چاند کی حالت','آج کا چاند'],
    ['چار خوبصورت تھیمز','پوری ایپ پر لاگو ہوتی ہیں']
  ];
  const h='<div class="hero-card about-hero">'
  +'<div class="abouticon">'+APP_ICON_SVG+'</div>'
  +'<div class="abouttitle">اوقاتِ نماز</div>'
  +'<div class="about-sub">اپنی جگہ کے درست نماز اوقات، اردو میں</div>'
  +'<div class="about-badges"><span class="pill">اصل لوکیشن</span><span class="pill">ہجری تاریخ</span><span class="pill">چار تھیمز</span></div>'
  +'</div>'
  +'<div class="sechead">ایپ میں کیا کیا ہے؟</div>'
  +'<div class="about-rows">'+feats.map(f=>'<div class="about-row"><span class="about-check">✓</span><span class="about-rowtext"><b>'+f[0]+'</b><small>'+f[1]+'</small></span></div>').join('')+'</div>'
  +'<div class="notepill about-note">یہ اذان کے آغاز کے اوقات ہیں، ہر مسجد کی جماعت کا وقت اس کا اپنا ہوتا ہے۔</div>'
  +'<button class="ghostbtn wide" id="onboard-again">ایپ کا تعارف دوبارہ دیکھیں</button>'
  +'<div class="wcard credit2">'
  +'<div class="credit-row"><span class="credit-label">Designed by</span><b class="num" dir="ltr">Hafiz Mohsin Salfi</b></div>'
  +'<div class="credit-row"><span class="credit-label">نام</span><b>حافظ محسن سلفی</b></div>'
  +'<div class="credit-row"><span class="credit-label">رابطہ</span><a class="num" dir="ltr" href="mailto:mohsinsaleem412@gmail.com">mohsinsaleem412@gmail.com</a></div>'
  +'</div>';
  return shell('تعارف',h,false);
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
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="13" r="4.5"/><path d="M12 3v2.5M4.5 6l1.8 1.8M19.5 6l-1.8 1.8M2.5 20.5h19"/></svg>'},
 {id:'qibla', n:'قبلہ کمپاس', s:'کعبہ کی سمت',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5Z"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/></svg>'},
 {id:'azkar', n:'صبح و شام کے اذکار', s:'مسنون اذکار',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 4.5A2.5 2.5 0 0 1 7.5 2H20v17H7.5A2.5 2.5 0 0 0 5 21.5z"/><path d="M5 4.5v17M9 7h7M9 11h7M9 15h5"/></svg>'},
 {id:'city', n:'شہر تلاش', s:'کسی شہر کے اوقات',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M10.5 7.5v6M7.5 10.5h6"/></svg>'},
 {id:'timetable', n:'مہینے کا ٹائم ٹیبل', s:'پورا مہینہ',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="17" rx="4"/><path d="M3 9.5h18M3 15h18M9 9.5V21M15.5 9.5V21"/></svg>'},
 {id:'fasting', n:'روزہ ٹریکر', s:'سحری و افطاری',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M20 15.5A8.5 8.5 0 1 1 8.5 4a7 7 0 0 0 11.5 11.5Z"/><path d="M17.5 3.5v3M16 5h3"/></svg>'},
 {id:'moon', n:'چاند کی حالت', s:'آج کا چاند',
  svg:'<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17 6.5 8.5 0 0 0 0-17Z"/></svg>'},
];

function moreHTML(){
  loadAzkarFont();
  const h='<div class="moregrid">'
    +FEATURES.map(f=>'<button class="morecard" data-feature="'+f.id+'">'
      +'<span class="moreic">'+f.svg+'</span>'
      +'<span class="moretext"><span class="moren">'+f.n+'</span>'
      +'<span class="mores">'+f.s+'</span></span>'
      +'<span class="morechev" aria-hidden="true">‹</span></button>').join('')
    +'</div><div class="note center">یہ سہولتیں مفت ہیں اور ان کا ریکارڈ اسی موبائل میں رہتا ہے</div>';
  return shell(MORE_TAB+' سہولتیں',h,false);
}
function featureShell(title, body, extra){ return shell(title, body, true, extra); }

/* ----- پہلی بار کا تعارف (3 سلائیڈز) ----- */
function onboardingHTML(){
  const slides = [
    {badge:'خوش آمدید', title:'اوقاتِ نماز',
     text:'اپنی جگہ کے درست نماز اوقات، اگلی نماز اور اس میں باقی وقت، ہجری تاریخ کے ساتھ۔ لوکیشن کی اجازت دیں تو اوقات آپ کی اصل جگہ کے آئیں گے۔',
     body:'<div class="onchips">'+['فجر','ظہر','عصر','مغرب','عشاء'].map(n=>'<span>'+n+'</span>').join('')+'</div>'},
    {badge:'نیچے والا ”'+MORE_TAB+'“ حصہ', title:MORE_TAB+' سہولتیں',
     text:'دس مفت سہولتیں ایک ہی جگہ، اور ان کا ریکارڈ اسی موبائل میں رہتا ہے۔',
     body:'<div class="onfeats">'+FEATURES.map(f=>'<span class="onfeat"><span class="moreic">'+f.svg+'</span>'+f.n+'</span>').join('')+'</div>'},
    {badge:'اپنی پسند', title:'سیٹنگز',
     text:'شافعی یا حنفی اوقات، حساب کا طریقہ اور چار خوبصورت تھیمز، جو پوری ایپ پر لاگو ہوتی ہیں۔ ایپ موبائل پر انسٹال بھی ہو سکتی ہے۔',
     body:'<div class="oncredit"><div class="num creditname" dir="ltr">Designed by Hafiz Mohsin Salfi</div>'
       +'<div class="crediturdu">حافظ محسن سلفی</div></div>'}
  ];
  const s = slides[onboardSlide] || slides[0];
  const last = onboardSlide >= slides.length - 1;
  return '<div class="onboard"><div class="onhero">'
    +'<div class="abouticon">'+APP_ICON_SVG+'</div>'
    +'<span class="herobadge">'+s.badge+'</span></div>'
    +'<div class="oncard"><h1>'+s.title+'</h1><p>'+s.text+'</p>'+s.body
    +'<div class="ondots">'+slides.map((x,i)=>'<i class="'+(i===onboardSlide?'on':'')+'"></i>').join('')+'</div>'
    +'<div class="onbtns"><button class="pillbtn" id="onboard-skip">چھوڑیں</button>'
    +'<button class="bigbtn onnext" id="onboard-next">'+(last?'شروع کریں':'اگلا')+'</button></div>'
    +'</div></div>';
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

const TASBEEH_BEADS = 33;
function tasbeehBeadsFilled(c, target){
  return Math.min(TASBEEH_BEADS, Math.round(Math.min(c, target) / target * TASBEEH_BEADS));
}
function tasbeehHTML(t){
  const d=ADHKAR.find(x=>x.id===tasbeeh.dhikr)||ADHKAR[0];
  const c=tasbeehCount(), target=tasbeeh.target||33;
  const round=c>0?Math.floor((c-1)/target)+1:1;
  const pct=Math.min(100,Math.round(Math.min(c,target)/target*100));
  const circ=540.35;
  let h='<div class="wcard tas2-card">'
    +'<h2 class="tas2-title">ڈیجیٹل تسبیح</h2>'
    +'<div class="tas2-dhikr'+(d.text.length>18?' long':'')+'">'+d.text+'</div>'
    +'<button id="tas-tap" class="tas2-circle" aria-label="گنتی بڑھائیں">'
    +'<svg class="tas2-ring" viewBox="0 0 184 184" aria-hidden="true">'
    +'<circle cx="92" cy="92" r="86" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="3"/>'
    +'<circle id="tas-ring" cx="92" cy="92" r="86" fill="none" stroke="var(--gold)" stroke-width="3" stroke-linecap="round" stroke-dasharray="'+circ+'" stroke-dashoffset="'+(circ-circ*pct/100).toFixed(1)+'" transform="rotate(-90 92 92)"/></svg>'
    +'<span id="tas-count" class="num digits-'+String(c).length+'">'+c+'</span>'
    +'<span class="tas2-of">از <span class="num">'+target+'</span> · <span class="num" id="tas-pct">'+pct+'%</span></span>'
    +'</button>'
    +'<div id="tas-done" class="tasdone">'+(c>=target?'✓ مکمل <span class="num">'+target+'</span> — چاہیں تو جاری رکھیں یا دوبارہ شروع کریں':'')+'</div>'
    +'<div class="badges tas2-badges">'
    +'<div class="badge"><span>چکر</span><strong class="num" id="tas-round">'+round+'</strong></div>'
    +'<div class="badge"><span>ہدف</span><strong class="num">'+target+'</strong></div>'
    +'<div class="badge"><span>آج کا کل ذکر</span><strong class="num" id="tas-total">'+tasbeehToday().total+'</strong></div>'
    +'</div>'
    +'<div class="tas2-ghostrow">'
    +'<button class="ghostbtn" id="tas-next-dhikr">ذکر تبدیل کریں</button>'
    +'<button class="ghostbtn" id="tas-undo">ایک کم کریں</button>'
    +'<button class="ghostbtn" id="tas-reset">دوبارہ شروع کریں</button>'
    +'</div></div>';
  h+='<div class="sechead">ذکر منتخب کریں</div><div class="pillrow">'
    +ADHKAR.map(x=>'<button class="pillbtn smallpill '+(x.id===d.id?'on':'')+'" data-dhikr="'+x.id+'">'+x.n+'</button>').join('')+'</div>';
  h+='<div class="sechead">ہدف</div><div class="pillrow">'
    +[33,99,100].map(n=>'<button class="pillbtn smallpill num '+(target===n?'on':'')+'" data-target="'+n+'">'+n+'</button>').join('')
    +'<button class="pillbtn smallpill '+([33,99,100].indexOf(target)<0?'on':'')+'" id="tas-custom-btn">اپنا ہدف</button>'
    +'<button class="pillbtn smallpill plus num" dir="ltr" id="tas-plus">+1</button></div>'
    +'<div class="note center">گنتی محفوظ رہتی ہے، دبانے پر ہلکی وائبریشن</div>';
  return featureShell('تسبیح',h);
}
function updateTasbeehDOM(){
  const c=tasbeehCount(), target=tasbeeh.target||33;
  const pct=Math.min(100,Math.round(Math.min(c,target)/target*100));
  const n=document.getElementById('tas-count');
  const done=document.getElementById('tas-done'), total=document.getElementById('tas-total');
  const round=document.getElementById('tas-round'), pctEl=document.getElementById('tas-pct');
  const ring=document.getElementById('tas-ring');
  if(n){ n.textContent=c; n.className='num digits-'+String(c).length; }
  if(ring) ring.setAttribute('stroke-dashoffset',(540.35-540.35*pct/100).toFixed(1));
  if(pctEl) pctEl.textContent=pct+'%';
  if(round) round.textContent=(c>0?Math.floor((c-1)/target)+1:1);
  if(done) done.innerHTML=c>=target?trText('✓ مکمل')+' <span class="num">'+target+'</span> '+trText('— چاہیں تو جاری رکھیں یا دوبارہ شروع کریں'):'';
  if(total) total.textContent=tasbeehToday().total;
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
  const todayK=dateKey(new Date());
  if(!trackerDate||trackerDate>todayK) trackerDate=todayK;
  const d=tracker[trackerDate]||{}, count=dayCount(tracker,trackerDate);
  const showTimes=trackerDate===todayK&&day&&day.forDate===apiDate(0);
  const wd=['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'];
  const label=trackerDate===todayK?'آج کا کارڈ':wd[keyToDate(trackerDate).getDay()];
  const pct=count*20, circ=314.16;
  let h='<div class="hero-card track-hero"><div class="ring-wrap">'
    +'<div class="next-info"><div class="next-label">'+esc(label)+' · '+urduDate(keyToDate(trackerDate))+'</div>'
    +'<div class="track-big"><span class="num" dir="ltr">'+count+' / 5</span></div>'
    +'<div class="next-label">مسلسل پانچوں نمازوں والے دن: <b class="num">'+trackerStreak(tracker,todayK)+'</b> دن</div></div>'
    +'<svg class="svg-ring" viewBox="0 0 120 120" aria-hidden="true">'
    +'<circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="8"/>'
    +'<circle cx="60" cy="60" r="50" fill="none" stroke="var(--accent)" stroke-width="8" stroke-linecap="round" stroke-dasharray="'+circ+'" stroke-dashoffset="'+(circ-circ*pct/100).toFixed(1)+'" transform="rotate(-90 60 60)"/>'
    +'<text x="60" y="66" text-anchor="middle" fill="#fff" font-size="15" font-weight="700">'+pct+'%</text></svg>'
    +'</div></div>';
  h+='<div class="sechead">دبا کر نشان لگائیں یا ہٹائیں</div><div class="prayer-list">'
    +FIVE.map(k=>'<button class="prayer-row track-row'+(d[k]?' current':'')+'" data-prayer="'+k+'">'
      +'<span class="check '+(d[k]?'on':'')+'">'+(d[k]?'✓':'')+'</span>'
      +'<span class="prow-names"><span class="prayer-name">'+NAMES[k]+'</span>'
      +'<span class="prayer-sub num" dir="ltr">'+k+'</span></span>'
      +(showTimes?'<span class="prayer-time num" dir="ltr">'+esc(fmt12(day.times[k]))+'</span>':'')
      +'</button>').join('')+'</div>';
  const week=[0,1,2,3,4,5,6].reduce((a,i)=>a+dayCount(tracker,shiftKey(todayK,-i)),0);
  h+='<div class="sechead flex"><span>پچھلے سات دن</span><span class="pill">مجموعہ <span class="num" dir="ltr">'+week+' / 35</span></span></div>'
    +'<div class="small">کسی دن پر دبا کر اس دن کی نمازیں بھی لگا سکتے ہیں</div>'
    +'<div class="week-pills">';
  for(let i=0;i<7;i++){
    const key=shiftKey(todayK,-i), dd=tracker[key]||{}, kd=keyToDate(key);
    h+='<button class="week-pill'+(key===trackerDate?' on':'')+(dayCount(tracker,key)===5?' full':'')+'" data-day="'+key+'">'
      +'<span class="week-pill-day">'+(i===0?'آج':wd[kd.getDay()])+'</span>'
      +'<span class="dots">'+FIVE.map(k=>'<i class="'+(dd[k]?'on':'')+'"></i>').join('')+'</span>'
      +'<span class="week-pill-count num" dir="ltr">'+dayCount(tracker,key)+'/5</span>'
      +'<small class="num">'+kd.getDate()+'</small></button>';
  }
  h+='</div><div class="note center">ریکارڈ صرف اسی موبائل میں رہتا ہے</div>';
  return featureShell('نماز ٹریکر',h);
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
  const now=new Date();
  if(calYear===null){calYear=now.getFullYear();calMonth=now.getMonth();}
  const y=calYear,m=calMonth,days=new Date(y,m+1,0).getDate(),firstWeekday=new Date(y,m,1).getDay();
  const hFirst=hijriParts(y,m,1),hLast=hijriParts(y,m,days);
  const hijriRange=hFirst&&hLast?(hFirst.month===hLast.month&&hFirst.year===hLast.year
    ?HIJRI_MONTHS[hFirst.month-1]+' '+hFirst.year+'ھ'
    :HIJRI_MONTHS[hFirst.month-1]+' / '+HIJRI_MONTHS[hLast.month-1]+' '+hLast.year+'ھ'):'';
  let h='<div class="hero-card month-hero">'
    +'<div class="month-hero-top"><button class="roundghost" dir="ltr" data-cal="-1" aria-label="پچھلا مہینہ">›</button>'
    +'<div class="month-hero-title"><div class="month-big">'+GREG_MONTHS[m]+' <span class="num">'+y+'</span></div>'
    +(hijriRange?'<span class="pill gold-pill">'+esc(hijriRange)+'</span>':'')+'</div>'
    +'<button class="roundghost" dir="ltr" data-cal="1" aria-label="اگلا مہینہ">‹</button></div>'
    +'<button class="ghostbtn month-today" id="cal-today">آج کے مہینے پر واپس</button></div>'
    +'<div class="segwrap pill-seg"><button class="seg '+(calHijriBig?'':'on')+'" data-calbig="0">انگریزی بڑی</button>'
    +'<button class="seg '+(calHijriBig?'on':'')+'" data-calbig="1">ہجری بڑی</button></div>'
    +'<div class="wcard calcard2"><div class="calgrid calhead">'
    +['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'].map(x=>'<span>'+x+'</span>').join('')+'</div><div class="calgrid">';
  for(let i=0;i<firstWeekday;i++) h+='<span></span>';
  for(let d=1;d<=days;d++){
    const hp=hijriParts(y,m,d), isToday=y===now.getFullYear()&&m===now.getMonth()&&d===now.getDate();
    const big=calHijriBig&&hp?hp.day:d, small=hp?(calHijriBig?d:hp.day):'';
    h+='<div class="calcell2 '+(isToday?'today':'')+(hp&&hp.day===1&&!isToday?' hstart':'')+'">'
      +'<span class="num calbig">'+big+'</span><span class="num calsmall">'+small+'</span>'
      +(hp&&hp.day===1?'<span class="calmon">'+HIJRI_MONTHS[hp.month-1]+'</span>':'')+'</div>';
  }
  h+='</div></div><div class="notepill">نوٹ: '+(hijriFmt?'چاند دیکھنے سے ایک دن کا فرق آ سکتا ہے':'اس براؤزر میں ہجری کیلنڈر دستیاب نہیں، صرف انگریزی تاریخ دکھائی جا رہی ہے')+'</div>';
  return featureShell('کیلنڈر',h);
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
  if(!day||day.forDate!==apiDate(0)){
    return featureShell('مکروہ اوقات','<div class="wcard center-card"><div class="note">مکروہ اوقات آج کے اصل اوقات سے نکالے جاتے ہیں، اور آج کے اوقات ابھی نہیں آئے۔ لوکیشن کی اجازت دیں یا انٹرنیٹ چیک کر کے اوقات تازہ کریں۔</div>'
      +'<button class="bigbtn" id="gps">میری لوکیشن کے اوقات لاؤ</button>'
      +'<button class="ghostbtn wide" id="retry">اوقات تازہ کریں</button></div>');
  }
  const nowM=new Date().getHours()*60+new Date().getMinutes();
  const sun='<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.5 4.5l1.8 1.8M17.7 17.7l1.8 1.8M19.5 4.5l-1.8 1.8M6.3 17.7l-1.8 1.8"/></svg>';
  let h='<div class="hero-card mini-hero"><span class="pill">'+PIN+esc(placeLabel(locationNow))+'</span>'
    +'<span class="pill">'+urduDate(dayDateObj())+' • '+esc(day.hijri)+'</span></div>';
  h+=makruhWindows(day.times).map(w=>{
    const active=nowM>=minutesOf(w.from)&&nowM<minutesOf(w.to);
    return '<div class="wcard mak2-card'+(active?' active':'')+'">'
      +'<div class="mak2-top"><span class="mak2-icon">'+sun+'</span>'
      +'<span class="mak2-name">'+w.n+'</span>'
      +(active?'<span class="pill gold-pill">جاری احتیاطی وقت</span>':'')+'</div>'
      +'<div class="badges mak2-badges"><div class="badge"><span>شروع</span><strong class="num" dir="ltr">'+esc(fmt12(w.from))+'</strong></div>'
      +'<div class="badge"><span>ختم</span><strong class="num" dir="ltr">'+esc(fmt12(w.to))+'</strong></div></div>'
      +'<div class="note center">'+w.note+'</div></div>';
  }).join('');
  h+='<div class="notepill">نوٹ: یہ احتیاطی اندازہ ہے، فتویٰ نہیں۔ منٹوں کی حد میں مسالک و اہلِ علم کے ہاں فرق ہے، مسجد کے جدول اور عالم کی رہنمائی مقدم ہے۔</div>';
  return featureShell('مکروہ اوقات',h);
}


/* ----- قبلہ کمپاس -----
   سمت کا حساب اسی جگہ سے ہوتا ہے جو ایپ استعمال کر رہی ہے (GPS، ورنہ پاکپتن)۔
   کمپاس موبائل کے اپنے سینسر سے چلتا ہے؛ سینسر نہ ہو یا اجازت نہ ملے تو
   شمال سے درجے دکھا دیے جاتے ہیں۔ سینسر کی درستگی محدود ہوتی ہے۔ */
const KAABA = {lat:21.4225, lon:39.8262};
let qiblaHeading = null;     // موبائل کی موجودہ سمت، شمال سے درجے
let qiblaBearing = null;     // قبلہ کی سمت، شمال سے درجے
let qiblaAligned = false;
let qiblaListening = false;
let qiblaAbsoluteSeen = false;
let qiblaPermission = 'unknown';  // unknown | granted | denied (صرف iOS پر چاہیے)
let qiblaTimer = null;

function qiblaCalc(loc){
  const rad = d => d * Math.PI / 180;
  const p1 = rad(loc.lat), p2 = rad(KAABA.lat), dl = rad(KAABA.lon - loc.lon);
  const y = Math.sin(dl);
  const x = Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl);
  const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  const a = Math.sin((p2 - p1) / 2) ** 2
    + Math.cos(p1) * Math.cos(p2) * Math.sin(dl / 2) ** 2;
  return {bearing, distance: 6371 * 2 * Math.asin(Math.sqrt(a))};
}
function angleDiff(a, b){ return ((a - b + 540) % 360) - 180; }
function compassName(h){
  return ['شمال','شمال مشرق','مشرق','جنوب مشرق','جنوب','جنوب مغرب','مغرب','شمال مغرب'][Math.round(h / 45) % 8];
}
function dirName(h){
  if (prefs.lang !== 'en') return compassName(h);
  return ['North','North-East','East','South-East','South','South-West','West','North-West'][Math.round(h / 45) % 8];
}
function qiblaNeedsPermit(){
  return typeof DeviceOrientationEvent !== 'undefined'
    && typeof DeviceOrientationEvent.requestPermission === 'function'
    && qiblaPermission !== 'granted';
}

function qiblaHTML(t){
  const loc = locationNow || FALLBACK;
  const calc = qiblaCalc(loc);
  qiblaBearing = calc.bearing;
  const isGps = !!(locationNow && locationNow.source === 'gps');
  const locLabel = placeLabel(loc);
  const locNote = isGps ? 'GPS سے لی گئی جگہ'
    : (loc.source === 'city' ? 'منتخب شہر سے حساب ہے' : 'لوکیشن نہیں ملی، اسی جگہ سے حساب ہے');
  let ticks = '';
  for (let i = 0; i < 12; i++) {
    ticks += '<span class="qtick' + (i % 3 === 0 ? ' big' : '')
      + '" style="transform:rotate(' + (i * 30) + 'deg)"><i></i></span>';
  }
  const kaabaSvg = '<svg viewBox="0 0 64 56" width="100%" height="100%" aria-hidden="true"><defs><linearGradient id="kg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d47c"/><stop offset=".5" stop-color="#d9a93b"/><stop offset="1" stop-color="#a97b1e"/></linearGradient></defs><polygon points="32,3 57,15.5 32,28 7,15.5" fill="#2b2f33"/><polygon points="7,15.5 32,28 32,53 7,40.5" fill="#101214"/><polygon points="32,28 57,15.5 57,40.5 32,53" fill="#1b1e21"/><polygon points="7,21.5 32,34 32,40 7,27.5" fill="url(#kg)"/><polygon points="32,34 57,21.5 57,27.5 32,40" fill="url(#kg)"/><polygon points="7,29.5 32,42 32,43.6 7,31.1" fill="#c99b34" opacity=".85"/><polygon points="32,42 57,29.5 57,31.1 32,43.6" fill="#c99b34" opacity=".85"/><g fill="#7a5a12"><circle cx="15" cy="26.4" r="1.5"/><circle cx="23" cy="30.4" r="1.5"/><circle cx="41" cy="30.4" r="1.5"/><circle cx="49" cy="26.4" r="1.5"/></g><polygon points="43.5,36.5 50.5,33 50.5,44.5 43.5,48" fill="url(#kg)" stroke="#6e5010" stroke-width="1"/><line x1="47" y1="34.7" x2="47" y2="46.2" stroke="#6e5010" stroke-width="1"/><polygon points="32,3 57,15.5 32,28 7,15.5" fill="none" stroke="rgba(255,255,255,.35)" stroke-width="1"/></svg>';
  let h = '<div class="wcard q2-card" id="qibla-card">'
    + '<h2 class="q2-title">قبلہ رُخ</h2>'
    + '<div class="q2-sub"><bdi>' + esc(locLabel) + '</bdi> <span class="num" dir="ltr">→ Makkah Al-Mukarramah (' + Math.round(calc.bearing) + '°)</span></div>'
    + '<div class="q2-locrow"><span class="pill">' + PIN + esc(locLabel) + '</span><span class="pill">' + locNote + '</span></div>'
    + '<div class="qstatus" id="qibla-status">کمپاس تیار ہو رہا ہے…</div>'
    + '<div class="qdialwrap q2-dialwrap"><div class="qpointer" aria-hidden="true"></div>'
    + '<div class="qdial q2-dial" id="qibla-dial">' + ticks
    + '<span class="qcardinal qn num" dir="ltr">N</span>'
    + '<span class="qcardinal qe num" dir="ltr">E</span>'
    + '<span class="qcardinal qs num" dir="ltr">S</span>'
    + '<span class="qcardinal qw num" dir="ltr">W</span>'
    + '<div class="qmarkerwrap" style="transform:rotate(' + calc.bearing.toFixed(1) + 'deg)">'
    + '<div class="qline q2-needle"></div><div class="qkaaba" id="qibla-marker" title="کعبہ" style="transform:translateX(-50%) rotate('
    + (-calc.bearing).toFixed(1) + 'deg)">' + kaabaSvg + '</div></div>'
    + '<div class="qcenter"><div class="qkaaba small" id="qibla-center" aria-hidden="true">' + kaabaSvg + '</div></div>'
    + '</div></div>'
    + '<div class="q2-dir">' + compassName(calc.bearing) + ' کی طرف (<span class="num" dir="ltr">' + calc.bearing.toFixed(1) + '°</span>)</div>'
    + '<div class="qturn" id="qibla-turn"></div>'
    + '<div class="badges q2-badges">'
    + '<div class="badge"><span>قبلہ کی سمت</span><strong class="num" dir="ltr">' + calc.bearing.toFixed(1) + '°</strong></div>'
    + '<div class="badge"><span>موجودہ سمت</span><strong class="num" dir="ltr" id="qibla-heading">—</strong></div>'
    + '<div class="badge"><span>مکہ سے فاصلہ</span><strong class="num" dir="ltr">' + Math.round(calc.distance).toLocaleString('en-US') + ' km</strong></div>'
    + '</div>'
    + '<div class="small center" id="qibla-heading-name">کمپاس کا انتظار</div>'
    + '<div class="qslider"><input type="range" id="qibla-slider" min="0" max="360" step="1" value="0" aria-label="سلائیڈر سے سمت آزمائیں"><div class="note center">سلائیڈر سے سمت آزمائیں</div></div>';
  if (qiblaNeedsPermit() && qiblaPermission !== 'denied') {
    h += '<button class="bigbtn qpermit" id="qibla-permit">کمپاس آن کریں</button>'
      + '<div class="note center">فون کمپاس کی اجازت مانگے گا، اجازت دیں تو ڈائل خود گھومے گا۔</div>';
  }
  h += '</div>';
  h += '<div class="wcard"><div class="cardhead"><h2>صحیح سمت کے لیے</h2></div>'
    + '<div class="note">فون کو سیدھا (زمین کے برابر) پکڑ کر آہستہ گھمائیں۔ اوپر والا سنہری نشان فون کی سمت ہے؛ جب کعبہ والا نشان اس کے نیچے آ جائے تو قبلہ اسی سمت ہے۔</div>'
    + '<div class="note">سمت ہلتی رہے تو فون کو ہوا میں 8 کی شکل میں چند بار گھمائیں، اس سے کمپاس درست ہو جاتا ہے۔ لوہے، مقناطیس اور بجلی کی تاروں سے دور رہیں۔ موبائل کمپاس کی درستگی محدود ہوتی ہے، اس لیے چند درجے کا فرق آ سکتا ہے۔</div>'
    + '<button class="ghostbtn wide" id="gps">لوکیشن دوبارہ لیں</button></div>';
  return featureShell('قبلہ کمپاس', h);
}

function updateQiblaDOM(){
  const dial = document.getElementById('qibla-dial');
  if (!dial || qiblaBearing === null) return;
  const status = document.getElementById('qibla-status');
  const turn = document.getElementById('qibla-turn');
  const headingEl = document.getElementById('qibla-heading');
  const headingName = document.getElementById('qibla-heading-name');
  const card = document.getElementById('qibla-card');
  if (qiblaHeading === null) {
    dial.style.transform = 'rotate(0deg)';
    if (headingEl) headingEl.textContent = '—';
    if (headingName) headingName.textContent = trText('کمپاس کا انتظار');
    if (turn) turn.textContent = trText('شمال سے') + ' ' + qiblaBearing.toFixed(1)
      + ' ' + trText('درجے') + ' (' + dirName(qiblaBearing) + ') ' + trText('کی سمت قبلہ ہے۔');
    return;
  }
  dial.style.transform = 'rotate(' + (-qiblaHeading).toFixed(1) + 'deg)';
  const marker = document.getElementById('qibla-marker');
  if (marker) marker.style.transform = 'translateX(-50%) rotate('
    + (qiblaHeading - qiblaBearing).toFixed(1) + 'deg)';
  const center = document.getElementById('qibla-center');
  if (center) center.style.transform = 'rotate(' + qiblaHeading.toFixed(1) + 'deg)';
  if (headingEl) headingEl.textContent = Math.round(qiblaHeading) + '°';
  if (headingName) headingName.textContent = dirName(qiblaHeading);
  const diff = angleDiff(qiblaBearing, qiblaHeading);
  const aligned = Math.abs(diff) <= 5;
  if (card) card.classList.toggle('qaligned', aligned);
  if (status) status.textContent = trText(aligned ? 'قبلہ اسی سمت ہے ✓' : 'کمپاس چل رہا ہے');
  if (turn) turn.textContent = aligned
    ? trText('قبلہ اسی سمت ہے، اسی رخ نماز پڑھیں۔')
    : trText(diff > 0 ? 'دائیں طرف' : 'بائیں طرف') + ' ' + Math.round(Math.abs(diff)) + ' ' + trText('درجے مڑیں۔');
  if (aligned && !qiblaAligned && navigator.vibrate) navigator.vibrate([70, 50, 70]);
  qiblaAligned = aligned;
}

function onQiblaOrientation(e){
  if (e.type === 'deviceorientationabsolute') qiblaAbsoluteSeen = true;
  else if (qiblaAbsoluteSeen) return;
  let h = null;
  if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) {
    h = e.webkitCompassHeading;
  } else if (e.alpha !== null && e.alpha !== undefined && (e.absolute || e.type === 'deviceorientationabsolute')) {
    h = (360 - e.alpha) % 360;
  } else return;
  const screenAngle = (window.screen && screen.orientation && screen.orientation.angle) || 0;
  h = (h - screenAngle + 360) % 360;
  qiblaHeading = qiblaHeading === null ? h
    : (qiblaHeading + angleDiff(h, qiblaHeading) * 0.3 + 360) % 360;
  if (qiblaTimer) { clearTimeout(qiblaTimer); qiblaTimer = null; }
  updateQiblaDOM();
}
function startQiblaListening(){
  if (qiblaListening) { updateQiblaDOM(); return; }
  qiblaListening = true;
  window.addEventListener('deviceorientationabsolute', onQiblaOrientation);
  window.addEventListener('deviceorientation', onQiblaOrientation);
  if (qiblaHeading === null) {
    qiblaTimer = setTimeout(() => {
      const status = document.getElementById('qibla-status');
      if (status && qiblaHeading === null && feature === 'qibla') {
        status.textContent = trText('کمپاس سینسر سے جواب نہیں آیا');
      }
    }, 3000);
  }
  updateQiblaDOM();
}
function stopQibla(){
  if (!qiblaListening) return;
  qiblaListening = false;
  qiblaAligned = false;
  if (qiblaTimer) { clearTimeout(qiblaTimer); qiblaTimer = null; }
  window.removeEventListener('deviceorientationabsolute', onQiblaOrientation);
  window.removeEventListener('deviceorientation', onQiblaOrientation);
}
function initQibla(){
  const status = document.getElementById('qibla-status');
  if (typeof DeviceOrientationEvent === 'undefined') {
    if (status) status.textContent = trText('اس فون میں کمپاس دستیاب نہیں');
    updateQiblaDOM();
    return;
  }
  if (qiblaNeedsPermit()) {
    if (status) status.textContent = trText(qiblaPermission === 'denied'
      ? 'کمپاس کی اجازت نہیں ملی، درجوں سے سمت دیکھیں'
      : 'کمپاس کے لیے اجازت چاہیے');
    updateQiblaDOM();
    return;
  }
  startQiblaListening();
}

/* ----- صبح و شام کے اذکار -----
   عربی متن کی ترتیب فراہم کردہ کتابی صفحات کے مطابق رکھی گئی ہے۔ */
const AZKAR = [
 {m:'أَسْتَغْفِرُ اللّٰهَ وَأَتُوبُ إِلَيْهِ',e:'أَسْتَغْفِرُ اللّٰهَ وَأَتُوبُ إِلَيْهِ',count:'100 مرتبہ',ref:'صحیح بخاری: 6307'},
 {m:'سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ',e:'سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ، عَدَدَ خَلْقِهِ، وَرِضَا نَفْسِهِ، وَزِنَةَ عَرْشِهِ، وَمِدَادَ كَلِمَاتِهِ',count:'3 مرتبہ',ref:'صحیح مسلم: 2726'},
 {m:'أَعُوذُ بِكَلِمَاتِ اللّٰهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',e:'أَعُوذُ بِكَلِمَاتِ اللّٰهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',count:'3 مرتبہ',ref:'جامع ترمذی: 3604'},
 {m:'قُلۡ هُوَ اللّٰهُ اَحَدٌ ۝ اَللّٰهُ الصَّمَدُ ۝ لَمۡ يَلِدۡ ۙ وَلَمۡ يُوۡلَدۡ ۝ وَلَمۡ يَكُنۡ لَّهٗ كُفُوًا اَحَدٌ ۝ قُلۡ اَعُوۡذُ بِرَبِّ الۡفَلَقِ ۝ مِنۡ شَرِّ مَا خَلَقَ ۝ وَمِنۡ شَرِّ غَاسِقٍ اِذَا وَقَبَ ۝ وَمِنۡ شَرِّ النَّفّٰثٰتِ فِى الۡعُقَدِ ۝ وَمِنۡ شَرِّ حَاسِدٍ اِذَا حَسَدَ ۝ قُلۡ اَعُوۡذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ اِلٰهِ النَّاسِ ۝ مِنۡ شَرِّ الۡوَسۡوَاسِ ۙ الۡخَـنَّاسِ ۝ الَّذِىۡ يُوَسۡوِسُ فِىۡ صُدُوۡرِ النَّاسِ ۝ مِنَ الۡجِنَّةِ وَالنَّاسِ ۝',e:'قُلۡ هُوَ اللّٰهُ اَحَدٌ ۝ اَللّٰهُ الصَّمَدُ ۝ لَمۡ يَلِدۡ ۙ وَلَمۡ يُوۡلَدۡ ۝ وَلَمۡ يَكُنۡ لَّهٗ كُفُوًا اَحَدٌ ۝ قُلۡ اَعُوۡذُ بِرَبِّ الۡفَلَقِ ۝ مِنۡ شَرِّ مَا خَلَقَ ۝ وَمِنۡ شَرِّ غَاسِقٍ اِذَا وَقَبَ ۝ وَمِنۡ شَرِّ النَّفّٰثٰتِ فِى الۡعُقَدِ ۝ وَمِنۡ شَرِّ حَاسِدٍ اِذَا حَسَدَ ۝ قُلۡ اَعُوۡذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ اِلٰهِ النَّاسِ ۝ مِنۡ شَرِّ الۡوَسۡوَاسِ ۙ الۡخَـنَّاسِ ۝ الَّذِىۡ يُوَسۡوِسُ فِىۡ صُدُوۡرِ النَّاسِ ۝ مِنَ الۡجِنَّةِ وَالنَّاسِ ۝',count:'3 مرتبہ (تینوں سورتیں)',ref:'سنن ابی داؤد: 5082؛ جامع ترمذی: 3575'},
 {m:'اللّٰهُ لَاۤ اِلٰهَ اِلَّا هُوَ الۡحَـىُّ الۡقَيُّوۡمُۚ لَا تَاۡخُذُهٗ سِنَةٌ وَّلَا نَوۡمٌؕ لَهٗ مَا فِى السَّمٰوٰتِ وَمَا فِى الۡاَرۡضِؕ مَنۡ ذَا الَّذِىۡ يَشۡفَعُ عِنۡدَهٗۤ اِلَّا بِاِذۡنِهٖؕ يَعۡلَمُ مَا بَيۡنَ اَيۡدِيۡهِمۡ وَمَا خَلۡفَهُمۡۚ وَلَا يُحِيۡطُوۡنَ بِشَىۡءٍ مِّنۡ عِلۡمِهٖۤ اِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرۡسِيُّهُ السَّمٰوٰتِ وَالۡاَرۡضَۚ وَلَا يَـــُٔوۡدُهٗ حِفۡظُهُمَا ۚ وَهُوَ الۡعَلِىُّ الۡعَظِيۡمُ',e:'اللّٰهُ لَاۤ اِلٰهَ اِلَّا هُوَ الۡحَـىُّ الۡقَيُّوۡمُۚ لَا تَاۡخُذُهٗ سِنَةٌ وَّلَا نَوۡمٌؕ لَهٗ مَا فِى السَّمٰوٰتِ وَمَا فِى الۡاَرۡضِؕ مَنۡ ذَا الَّذِىۡ يَشۡفَعُ عِنۡدَهٗۤ اِلَّا بِاِذۡنِهٖؕ يَعۡلَمُ مَا بَيۡنَ اَيۡدِيۡهِمۡ وَمَا خَلۡفَهُمۡۚ وَلَا يُحِيۡطُوۡنَ بِشَىۡءٍ مِّنۡ عِلۡمِهٖۤ اِلَّا بِمَا شَآءَ ۚ وَسِعَ كُرۡسِيُّهُ السَّمٰوٰتِ وَالۡاَرۡضَۚ وَلَا يَـــُٔوۡدُهٗ حِفۡظُهُمَا ۚ وَهُوَ الۡعَلِىُّ الۡعَظِيۡمُ',count:'1 مرتبہ',ref:'سورۃ البقرۃ: 255'},
 {m:'لَا إِلَٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ',e:'لَا إِلَٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ، وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. سُبْحَانَ اللّٰهِ وَبِحَمْدِهِ',count:'100 مرتبہ',ref:'صحیح مسلم: 2693'},
 {m:'بِسْمِ اللّٰهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',e:'بِسْمِ اللّٰهِ الَّذِي لَا يَضُرُّ مَعَ اسْمِهِ شَيْءٌ فِي الْأَرْضِ وَلَا فِي السَّمَاءِ وَهُوَ السَّمِيعُ الْعَلِيمُ',count:'3 مرتبہ',ref:'سنن ابی داؤد: 5088؛ جامع ترمذی: 3388'},
 {m:'حَسْبِيَ اللّٰهُ لَا إِلَٰهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',e:'حَسْبِيَ اللّٰهُ لَا إِلَٰهَ إِلَّا هُوَ، عَلَيْهِ تَوَكَّلْتُ، وَهُوَ رَبُّ الْعَرْشِ الْعَظِيمِ',count:'7 مرتبہ',ref:'سنن ابی داؤد: 5081'},
 {m:'اللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ',e:'اللّٰهُمَّ صَلِّ عَلَى مُحَمَّدٍ',count:'10 مرتبہ',ref:'صحیح مسلم: 384؛ سنن ابن ماجہ: 976'},
 {m:'يَا حَيُّ يَا قَيُّومُ، بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',e:'يَا حَيُّ يَا قَيُّومُ، بِرَحْمَتِكَ أَسْتَغِيثُ، أَصْلِحْ لِي شَأْنِي كُلَّهُ، وَلَا تَكِلْنِي إِلَى نَفْسِي طَرْفَةَ عَيْنٍ',count:'1 مرتبہ',ref:'سنن ابن ماجہ: 3874'},
 {m:'اللّٰهُمَّ عَافِنِي فِي بَدَنِي، اللّٰهُمَّ عَافِنِي فِي سَمْعِي، اللّٰهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ. اللّٰهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَٰهَ إِلَّا أَنْتَ',e:'اللّٰهُمَّ عَافِنِي فِي بَدَنِي، اللّٰهُمَّ عَافِنِي فِي سَمْعِي، اللّٰهُمَّ عَافِنِي فِي بَصَرِي، لَا إِلَٰهَ إِلَّا أَنْتَ. اللّٰهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْكُفْرِ وَالْفَقْرِ، وَأَعُوذُ بِكَ مِنْ عَذَابِ الْقَبْرِ، لَا إِلَٰهَ إِلَّا أَنْتَ',count:'3 مرتبہ',ref:'سنن ابی داؤد: 5090'},
 {m:'اللّٰهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',e:'اللّٰهُمَّ أَنْتَ رَبِّي لَا إِلَٰهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ، وَأَبُوءُ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',count:'1 مرتبہ',ref:'صحیح بخاری: 6306'},
 {m:'اللّٰهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ',e:'اللّٰهُمَّ عَالِمَ الْغَيْبِ وَالشَّهَادَةِ، فَاطِرَ السَّمَاوَاتِ وَالْأَرْضِ، رَبَّ كُلِّ شَيْءٍ وَمَلِيكَهُ، أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا أَنْتَ، أَعُوذُ بِكَ مِنْ شَرِّ نَفْسِي وَمِنْ شَرِّ الشَّيْطَانِ وَشِرْكِهِ',count:'1 مرتبہ',ref:'جامع ترمذی: 3392'},
 {m:'اللّٰهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللّٰهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللّٰهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، وَاحْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي',e:'اللّٰهُمَّ إِنِّي أَسْأَلُكَ الْعَافِيَةَ فِي الدُّنْيَا وَالْآخِرَةِ، اللّٰهُمَّ إِنِّي أَسْأَلُكَ الْعَفْوَ وَالْعَافِيَةَ فِي دِينِي وَدُنْيَايَ وَأَهْلِي وَمَالِي، اللّٰهُمَّ اسْتُرْ عَوْرَاتِي وَآمِنْ رَوْعَاتِي، وَاحْفَظْنِي مِنْ بَيْنِ يَدَيَّ وَمِنْ خَلْفِي وَعَنْ يَمِينِي وَعَنْ شِمَالِي وَمِنْ فَوْقِي، وَأَعُوذُ بِعَظَمَتِكَ أَنْ أُغْتَالَ مِنْ تَحْتِي',count:'1 مرتبہ',ref:'سنن ابی داؤد: 5074'},
 {m:'أَصْبَحْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ',e:'أَمْسَيْنَا عَلَى فِطْرَةِ الْإِسْلَامِ، وَعَلَى كَلِمَةِ الْإِخْلَاصِ، وَعَلَى دِينِ نَبِيِّنَا مُحَمَّدٍ، وَعَلَى مِلَّةِ أَبِينَا إِبْرَاهِيمَ حَنِيفًا مُسْلِمًا وَمَا كَانَ مِنَ الْمُشْرِكِينَ',count:'1 مرتبہ',ref:'مسند احمد: 1536'},
 {m:'اللّٰهُمَّ بِكَ أَصْبَحْنَا وَبِكَ أَمْسَيْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ، وَإِلَيْكَ النُّشُورُ',e:'اللّٰهُمَّ بِكَ أَمْسَيْنَا وَبِكَ أَصْبَحْنَا، وَبِكَ نَحْيَا وَبِكَ نَمُوتُ، وَإِلَيْكَ الْمَصِيرُ',count:'1 مرتبہ',ref:'جامع ترمذی: 3391'},
 {m:'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلّٰهِ، وَالْحَمْدُ لِلّٰهِ، لَا إِلَٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، وَأَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',e:'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلّٰهِ، وَالْحَمْدُ لِلّٰهِ، لَا إِلَٰهَ إِلَّا اللّٰهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ. رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، وَأَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',count:'1 مرتبہ',ref:'صحیح مسلم: 2723'},
 {m:'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلّٰهِ رَبِّ الْعَالَمِينَ، اللّٰهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذَا الْيَوْمِ، فَتْحَهُ وَنَصْرَهُ وَنُورَهُ وَبَرَكَتَهُ وَهُدَاهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِيهِ وَشَرِّ مَا بَعْدَهُ',e:'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلّٰهِ رَبِّ الْعَالَمِينَ، اللّٰهُمَّ إِنِّي أَسْأَلُكَ خَيْرَ هَذِهِ اللَّيْلَةِ، فَتْحَهَا وَنَصْرَهَا وَنُورَهَا وَبَرَكَتَهَا وَهُدَاهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِيهَا وَشَرِّ مَا بَعْدَهَا',count:'1 مرتبہ',ref:'سنن ابی داؤد: 5084'},
 {m:'اللّٰهُمَّ إِنِّي أَصْبَحْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ وَمَلَائِكَتَكَ وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللّٰهُ لَا إِلَٰهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ',e:'اللّٰهُمَّ إِنِّي أَمْسَيْتُ أُشْهِدُكَ، وَأُشْهِدُ حَمَلَةَ عَرْشِكَ وَمَلَائِكَتَكَ وَجَمِيعَ خَلْقِكَ، أَنَّكَ أَنْتَ اللّٰهُ لَا إِلَٰهَ إِلَّا أَنْتَ وَحْدَكَ لَا شَرِيكَ لَكَ، وَأَنَّ مُحَمَّدًا عَبْدُكَ وَرَسُولُكَ',count:'4 مرتبہ',ref:'سنن ابی داؤد: 5069'}
];

let azkarFontPromise = null;
function loadAzkarFont(){
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  if (!azkarFontPromise) {
    azkarFontPromise = document.fonts.load('30px AzkarArabic', 'أَسْتَغْفِرُ اللّٰهَ')
      .then(() => document.fonts.ready)
      .catch(() => {});
  }
  return azkarFontPromise;
}
function azkarTextHTML(text){
  // PDMS Saleem's ayah-end glyph (U+06DD) is oversized with broken advance
  // width on phones, so it overlaps the next word. Wrap it in its own
  // small inline-block box (see .ayah-end) so it sits in its own space.
  return String(text)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
    .replace(/۝/g,'<span class="ayah-end" aria-hidden="true">۝</span>');
}
/* ذکر 4: تینوں قل الگ الگ بکس میں۔ متن اصل سٹرنگ کو سورت کی حد سے
   کاٹ کر ہی دکھایا جاتا ہے — جوڑنے پر اصل متن حرف بہ حرف وہی رہتا ہے۔ */
const QUL_NAMES = ['سورۃ الاخلاص','سورۃ الفلق','سورۃ الناس'];
function qulParts(text){
  const sep = ' \u0642\u064f\u0644\u06e1 \u0627\u064e\u0639\u064f\u0648\u06e1\u0630\u064f';
  const i1 = text.indexOf(sep), i2 = text.indexOf(sep, i1 + 1);
  if (i1 < 0 || i2 < 0) return [text];
  return [text.slice(0, i1), text.slice(i1 + 1, i2), text.slice(i2 + 1)];
}
function azkarBodyHTML(z, i, morning){
  const text = z[morning ? 'm' : 'e'];
  if (i !== 3) return '<div class="azkar-ar" lang="ar" dir="rtl">' + azkarTextHTML(text) + '</div>';
  return qulParts(text).map((part, j) =>
    '<div class="qul-box"><div class="qul-head"><b>' + QUL_NAMES[j] + '</b>'
    + '<span class="pill gold-pill">3 مرتبہ</span></div>'
    + '<div class="azkar-ar" lang="ar" dir="rtl">' + azkarTextHTML(part) + '</div>'
    + '<div class="azkar-ref">' + z.ref + '</div></div>'
  ).join('');
}
function azkarHTML(){
 if(!azkarPeriod){
  const h='<div class="hero-card azkar-hero"><span class="pill gold-pill">مسنون اذکار</span><div class="azkar-hero-title">صبح و شام کے اذکار</div><p class="small center">آپ کس وقت کے اذکار پڑھنا چاہتے ہیں؟</p></div><div class="azkar-periods"><button class="azkar-period morning" data-azkar-period="morning"><span>☀</span><b>صبح کے اذکار</b><small>'+AZKAR.length+' ذکر</small></button><button class="azkar-period evening" data-azkar-period="evening"><span>☾</span><b>شام کے اذکار</b><small>'+AZKAR.length+' ذکر</small></button></div>';
  return featureShell('صبح و شام کے اذکار',h);
 }
 const morning=azkarPeriod==='morning', title=morning?'صبح کے اذکار':'شام کے اذکار';
 const h='<div class="azkar-toprow end"><button class="azkar-switch" data-azkar-change>وقت تبدیل کریں</button></div><div class="azkar-list">'+AZKAR.map((z,i)=>'<article class="azkar-card"><div class="azkar-meta"><b>ذکر نمبر '+(i+1)+'</b><span>'+z.count+'</span></div>'+azkarBodyHTML(z,i,morning)+(i===3?'':'<div class="azkar-ref">'+z.ref+'</div>')+'</article>').join('')+'</div>';
 return featureShell(title,h);
}


/* ===== v26 نئی مفت سہولتیں: شہر تلاش، مہینے کا ٹائم ٹیبل، روزہ ٹریکر،
   چاند کی حالت =====
   سب مفت اور بغیر چابی کے: Open-Meteo geocoding (شہر)، AlAdhan (ٹائم ٹیبل)،
   چاند اور روزہ ٹریکر ایپ کے اندر
   حساب/ریکارڈ سے چلتے ہیں۔ ہر ناکامی پر صاف اردو پیغام اور دوبارہ کوشش کا
   بٹن آتا ہے، کوئی ڈمی ڈیٹا نہیں دکھایا جاتا۔ */

function haversineKm(aLat, aLon, bLat, bLon){
  const rad = d => d * Math.PI / 180;
  const dLat = rad(bLat - aLat), dLon = rad(bLon - aLon);
  const a = Math.sin(dLat/2)**2 + Math.cos(rad(aLat)) * Math.cos(rad(bLat)) * Math.sin(dLon/2)**2;
  return 6371 * 2 * Math.asin(Math.sqrt(a));
}
function fetchJSON(url, opts, timeoutMs){
  const ctrl = ('AbortController' in window) ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs || 20000) : null;
  return fetch(url, Object.assign({headers:{'Accept':'application/json'}},
      opts || {}, ctrl ? {signal:ctrl.signal} : {}))
    .then(res => { if (timer) clearTimeout(timer);
      if (!res.ok) throw new Error('HTTP ' + res.status); return res.json(); })
    .catch(e => { if (timer) clearTimeout(timer); throw e; });
}
function methodName(){ const m = METHODS.find(x => x.v === prefs.method); return m ? m.s : ''; }
function schoolName(){ return prefs.school ? 'حنفی' : 'شافعی'; }
function currentLoc(){ return locationNow || FALLBACK; }
function locIsCity(){ return !!(locationNow && locationNow.source === 'city'); }
function locDesc(){
  const loc = currentLoc();
  if (loc.source === 'city') return 'منتخب شہر';
  if (loc.source === 'gps') return 'GPS سے لی گئی جگہ';
  return 'لوکیشن نہیں ملی، پاکپتن سے حساب';
}

/* ----- 1) شہر تلاش ----- */
let cityQuery = '', cityResults = null, cityState = 'idle'; // idle|loading|done|error
function cityHTML(){
  const loc = currentLoc();
  let h = '<div class="hero-card mini-hero city-hero"><span class="pill">' + PIN + esc(placeLabel(loc))
    + (loc.country ? '، ' + esc(loc.country) : '') + '</span>'
    + '<span class="pill">' + locDesc() + '</span>'
    + '<div class="note center">اوقات اسی جگہ کے مقامی وقت کے مطابق ہیں، طریقہ: ' + esc(methodName())
    + '، ' + schoolName() + '۔ شہر بدلنے سے اوقات اس شہر کے ہو جائیں گے۔</div>'
    + '<button class="ghostbtn" id="gps">میری لوکیشن پر واپس</button></div>';
  h += '<div class="wcard"><div class="cardhead"><h2>شہر تلاش کریں</h2>'
    + '<span class="small">انگریزی یا اردو نام</span></div>'
    + '<div class="searchrow"><input id="city-input" class="searchinput" type="search" '
    + 'placeholder="مثلاً Lahore، Makkah، لاہور" value="' + esc(cityQuery) + '" autocomplete="off">'
    + '<button class="bigbtn searchbtn" id="city-search">تلاش</button></div>'
    + '<div id="city-results">' + cityResultsHTML() + '</div></div>';
  h += '<div class="notepill">شہر کی تلاش مفت Open-Meteo سروس سے ہے؛ منتخب شہر یاد رہتا ہے۔</div>';
  return featureShell('شہر تلاش', h);
}

function cityResultsHTML(){
  if (cityState === 'loading') return '<div class="note center">شہر تلاش ہو رہے ہیں…</div>';
  if (cityState === 'error') return '<div class="note center">تلاش نہیں ہو سکی۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔</div>'
    + '<button class="pillbtn wide" id="city-retry">دوبارہ تلاش کریں</button>';
  if (cityState !== 'done') return '<div class="note center">شہر کا نام لکھ کر تلاش دبائیں۔</div>';
  if (!cityResults || !cityResults.length)
    return '<div class="note center">اس نام کا کوئی شہر نہیں ملا۔ ہجے بدل کر، مثلاً انگریزی میں لکھ کر دیکھیں۔</div>';
  return '<div class="prayer-list citylist">' + cityResults.map((c, i) =>
    '<button class="prayer-row cityrow" data-city="' + i + '"><span class="wname">' + PIN
    + '<span>' + esc(c.name) + '<small class="citysub">'
    + esc([c.admin1, c.country].filter(Boolean).join('، ')) + '</small></span></span>'
    + '<span class="morechev" aria-hidden="true">‹</span></button>').join('') + '</div>';
}
async function searchCity(){
  const input = document.getElementById('city-input');
  cityQuery = input ? input.value.trim() : cityQuery;
  if (cityQuery.length < 2) {
    cityState = 'done'; cityResults = []; render(); return;
  }
  cityState = 'loading'; render();
  try {
    const url = 'https://geocoding-api.open-meteo.com/v1/search?name='
      + encodeURIComponent(cityQuery) + '&count=10&language=en&format=json';
    const json = await fetchJSON(url, null, 15000);
    cityResults = (json.results || []).map(r => ({
      name:r.name, lat:r.latitude, lon:r.longitude, country:r.country || '',
      admin1:r.admin1 || '', timezone:r.timezone || ''
    }));
    cityState = 'done';
  } catch(e) { cityState = 'error'; cityResults = null; }
  if (feature === 'city') render();
}
function pickCity(c){
  locationNow = {lat:c.lat, lon:c.lon, label:c.name, source:'city',
    country:c.country, admin1:c.admin1, timezone:c.timezone};
  try {
    localStorage.setItem('namaz-location', JSON.stringify(locationNow));
    localStorage.setItem('namaz-city', JSON.stringify(locationNow));
  } catch(e){}
  feature = null; tab = 0; loadTimes(); window.scrollTo(0,0);
}

/* ----- 2) مہینے کا ٹائم ٹیبل -----
   پہلے AlAdhan calendar (ایک درخواست)؛ وہ ناکام ہو تو اسی مہینے کے ہر دن
   کے اوقات الگ الگ (محدود متوازی) لے کر وہی اصل جدول بنایا جاتا ہے۔
   نتیجہ اسی موبائل میں محفوظ رہتا ہے تاکہ دوبارہ کھولنے پر فوراً آئے۔ */
let ttYear = null, ttMonth = null, ttState = 'idle', ttRows = null, ttKey = '';
function ttCacheKey(y, m){
  const loc = currentLoc();
  return [y, m, loc.lat.toFixed(3), loc.lon.toFixed(3), prefs.method, prefs.school].join('|');
}
function timetableHTML(){
  const now = new Date();
  if (ttYear === null) { ttYear = now.getFullYear(); ttMonth = now.getMonth(); }
  const key = ttCacheKey(ttYear, ttMonth);
  if (key !== ttKey) { ttKey = key; ttRows = null; ttState = 'idle'; }
  const loc = currentLoc();
  let h = '<div class="hero-card month-hero">'
    + '<div class="month-hero-top"><button class="roundghost" dir="ltr" data-tt="-1" aria-label="پچھلا مہینہ">›</button>'
    + '<div class="month-hero-title"><div class="month-big">' + GREG_MONTHS[ttMonth] + ' <span class="num">' + ttYear + '</span></div>'
    + '<span class="pill gold-pill">' + esc(placeLabel(loc)) + ' کے اوقات</span></div>'
    + '<button class="roundghost" dir="ltr" data-tt="1" aria-label="اگلا مہینہ">‹</button></div>'
    + '<div class="month-hero-pills"><span class="pill">' + PIN + esc(placeLabel(loc)) + '</span>'
    + '<span class="pill">' + esc(methodName()) + ' · ' + schoolName() + '</span></div></div>';
  if (ttState === 'loading' || ttState === 'idle') {
    h += '<div class="wcard"><div class="note center">پورے مہینے کے اوقات لائے جا رہے ہیں…</div></div>';
  } else if (ttState === 'error') {
    h += '<div class="wcard"><div class="note center">ٹائم ٹیبل نہیں آ سکا۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔</div>'
      + '<button class="bigbtn" id="tt-retry">دوبارہ کوشش کریں</button></div>';
  } else if (ttRows && ttRows.length) {
    const todayK = dateKey(now);
    h += '<div class="wcard ttcard"><div class="ttscroll"><table class="tttable"><thead><tr>'
      + '<th>تاریخ</th>' + Object.keys(NAMES).map(k => '<th>' + PRAYER_SHORT[k] + '</th>').join('')
      + '</tr></thead><tbody>'
      + ttRows.map(r => '<tr class="' + (r.key === todayK ? 'today' : '') + '">'
        + '<td class="num">' + r.day + '</td>'
        + Object.keys(NAMES).map(k => '<td class="num" dir="ltr">' + esc(fmt12(r.times[k])) + '</td>').join('')
        + '</tr>').join('')
      + '</tbody></table></div>'
      + '<div class="note center">آج کی قطار نمایاں ہے۔ اوقات ' + esc(placeLabel(loc))
      + ' کے مقامی وقت کے مطابق ہیں۔</div>'
      + '<button class="bigbtn" id="tt-download">تصویر محفوظ کریں (PNG)</button></div>';
  }
  return featureShell('مہینے کا ٹائم ٹیبل', h);
}
async function loadTimetable(){
  const y = ttYear, m = ttMonth, key = ttCacheKey(y, m);
  const cached = readJSON('namaz-timetable', null);
  if (cached && cached.key === key && cached.rows && cached.rows.length) {
    ttRows = cached.rows; ttState = 'done'; render(); return;
  }
  ttState = 'loading'; render();
  const loc = currentLoc();
  const tz = loc.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Karachi';
  const daysInMonth = new Date(y, m + 1, 0).getDate();
  const clean = t => { const o = {}; Object.keys(NAMES).forEach(k => o[k] = String(t[k]).split(' ')[0].trim()); return o; };
  try {
    let rows = null;
    try {
      const url = 'https://api.aladhan.com/v1/calendar/' + y + '/' + (m + 1)
        + '?latitude=' + encodeURIComponent(loc.lat) + '&longitude=' + encodeURIComponent(loc.lon)
        + '&method=' + prefs.method + '&school=' + prefs.school
        + '&timezonestring=' + encodeURIComponent(tz) + '&latitudeAdjustmentMethod=3';
      const json = await fetchJSON(url, null, 20000);
      if (Array.isArray(json.data) && json.data.length >= 28) {
        rows = json.data.map((d, i) => ({day:i + 1, key:dateKey(new Date(y, m, i + 1)), times:clean(d.timings)}));
      }
    } catch(e) { rows = null; }
    if (!rows) {
      rows = new Array(daysInMonth);
      let next = 1;
      const worker = async () => {
        while (next <= daysInMonth) {
          const d = next++;
          const dateStr = pad(d) + '-' + pad(m + 1) + '-' + y;
          const url = 'https://api.aladhan.com/v1/timings/' + dateStr
            + '?latitude=' + encodeURIComponent(loc.lat) + '&longitude=' + encodeURIComponent(loc.lon)
            + '&method=' + prefs.method + '&school=' + prefs.school
            + '&timezonestring=' + encodeURIComponent(tz) + '&latitudeAdjustmentMethod=3';
          const json = await fetchJSON(url, null, 20000);
          rows[d - 1] = {day:d, key:dateKey(new Date(y, m, d)), times:clean(json.data.timings)};
        }
      };
      await Promise.all([worker(), worker(), worker(), worker(), worker(), worker()]);
    }
    if (ttKey !== key) return;               // صارف مہینہ بدل چکا ہے
    ttRows = rows; ttState = 'done';
    try { localStorage.setItem('namaz-timetable', JSON.stringify({key, rows})); } catch(e){}
  } catch(e) {
    if (ttKey !== key) return;
    ttRows = null; ttState = 'error';
  }
  if (feature === 'timetable') render();
}
function downloadTimetablePNG(){
  if (!ttRows || !ttRows.length) return;
  const loc = currentLoc();
  const cols = [trText('تاریخ')].concat(Object.keys(NAMES).map(k => trText(PRAYER_SHORT[k])));
  const W = 1080, rowH = 44, headH = 150;
  const H = headH + (ttRows.length + 1) * rowH + 70;
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const x = cv.getContext('2d');
  const t = THEMES[prefs.theme] || THEMES[0];
  const grad = x.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, t.primary); grad.addColorStop(1, t.deep);
  x.fillStyle = grad; x.fillRect(0, 0, W, H);
  x.fillStyle = '#ffffff'; x.textAlign = 'center';
  x.font = '700 46px "PDMS Kalam", sans-serif';
  x.fillText(trText('اوقاتِ نماز') + ' — ' + trText(GREG_MONTHS[ttMonth]) + ' ' + ttYear, W/2, 66);
  x.font = '30px "PDMS Kalam", sans-serif'; x.globalAlpha = .92;
  x.fillText(placeLabel(loc) + ' · ' + trText(methodName()) + ' · ' + trText(schoolName()), W/2, 116);
  x.globalAlpha = 1;
  const colW = W / cols.length, todayK = dateKey(new Date());
  const drawRow = (cells, y, bold, highlight) => {
    if (highlight) { x.fillStyle = 'rgba(255,255,255,.22)'; x.fillRect(18, y - 32, W - 36, rowH); }
    x.fillStyle = highlight ? (t.glow || '#ffe9a8') : '#ffffff';
    x.font = (bold ? '700 ' : '') + '27px "PDMS Kalam", sans-serif';
    cells.forEach((c, i) => x.fillText(c, W - colW * i - colW/2, y));
  };
  drawRow(cols, headH + 34, true, false);
  ttRows.forEach((r, i) => drawRow(
    [String(r.day)].concat(Object.keys(NAMES).map(k => fmt12(r.times[k]))),
    headH + 34 + (i + 1) * rowH, false, r.key === todayK));
  x.font = '24px "PDMS Kalam", sans-serif'; x.globalAlpha = .85; x.fillStyle = '#fff';
  x.fillText('Designed by Hafiz Mohsin Salfi', W/2, H - 26);
  const a = document.createElement('a');
  a.download = 'namaz-timetable-' + ttYear + '-' + pad(ttMonth + 1) + '.png';
  a.href = cv.toDataURL('image/png');
  document.body.appendChild(a); a.click(); a.remove();
}

/* ----- 3) روزہ ٹریکر ----- */
let fasting = readJSON('namaz-fasting', {});   // {'2026-12-17': true}
let fastYear = null, fastMonth = null, tomorrowSehri = null;
function saveFasting(){ try{ localStorage.setItem('namaz-fasting', JSON.stringify(fasting)); }catch(e){} }
function fastingStreak(todayK){
  let key = fasting[todayK] ? todayK : shiftKey(todayK, -1), n = 0;
  while (fasting[key] && n < 3650) { n++; key = shiftKey(key, -1); }
  return n;
}
function fastingHTML(){
  const now = new Date(), todayK = dateKey(now);
  if (fastYear === null) { fastYear = now.getFullYear(); fastMonth = now.getMonth(); }
  const loc = currentLoc();
  let h = '';
  if (day && day.forDate === apiDate(0)) {
    const fajr = timeToday(day.times.Fajr, 0), maghrib = timeToday(day.times.Maghrib, 0);
    let label, target, targetTime;
    if (now < fajr) { label = 'سحری ختم ہونے میں باقی'; target = fajr; targetTime = day.times.Fajr; }
    else if (now < maghrib) { label = 'افطاری میں باقی'; target = maghrib; targetTime = day.times.Maghrib; }
    else if (tomorrowSehri) { label = 'کل سحری ختم ہونے میں باقی'; target = timeToday(tomorrowSehri, 1); targetTime = tomorrowSehri; }
    h += '<div class="hero-card fast-hero">'
      + '<div class="hero-top"><span class="pill">' + PIN + esc(placeLabel(loc)) + '</span>'
      + '<span class="pill">' + urduDate(now) + (day.hijri ? ' · ' + esc(day.hijri) : '') + '</span></div>'
      + (target ? '<div class="next-label center">' + label + '</div>'
          + '<div class="fast-bigcount num" dir="ltr" id="fast-countdown" data-countdown-to="'
          + target.getTime() + '">' + countdownText(target) + '</div>'
          + '<div class="next-time center num" dir="ltr">' + esc(fmt12(targetTime)) + '</div>'
        : '<div class="fast-bigcount small-count">آج کی افطاری ہو چکی، کل کی سحری کے اوقات آ رہے ہیں…</div>')
      + '<div class="badges"><div class="badge"><span>سحری ختم (فجر)</span><strong class="num" dir="ltr">' + esc(fmt12(day.times.Fajr)) + '</strong></div>'
      + '<div class="badge"><span>طلوعِ آفتاب</span><strong class="num" dir="ltr">' + esc(fmt12(day.times.Sunrise)) + '</strong></div>'
      + '<div class="badge"><span>افطاری (مغرب)</span><strong class="num" dir="ltr">' + esc(fmt12(day.times.Maghrib)) + '</strong></div></div>'
      + '<button class="bigbtn fast-today-btn" id="fast-today">' + (fasting[todayK] ? '✓ آج کا روزہ رکھا ہوا ہے' : 'آج کا روزہ نشان لگائیں') + '</button>'
      + '<div class="note center">مسلسل روزے: ' + fastingStreak(todayK) + ' دن</div></div>';
  } else {
    h += '<div class="wcard center-card"><div class="note center">سحری و افطاری آج کے اصل اوقات سے آتے ہیں، اور آج کے اوقات ابھی نہیں آئے۔</div>'
      + '<button class="bigbtn" id="gps">میری لوکیشن کے اوقات لاؤ</button>'
      + '<button class="ghostbtn wide" id="retry">اوقات تازہ کریں</button></div>';
  }
  const y = fastYear, m = fastMonth, days = new Date(y, m + 1, 0).getDate();
  const firstWeekday = new Date(y, m, 1).getDay();
  const monthCount = Object.keys(fasting).filter(k => {
    const d = keyToDate(k); return fasting[k] && d.getFullYear() === y && d.getMonth() === m;
  }).length;
  h += '<div class="hero-card month-hero"><div class="month-hero-top">'
    + '<button class="roundghost" dir="ltr" data-fast="-1" aria-label="پچھلا مہینہ">›</button>'
    + '<div class="month-hero-title"><div class="month-big">' + GREG_MONTHS[m] + ' <span class="num">' + y + '</span></div>'
    + '<span class="pill gold-pill">اس مہینے روزے: ' + monthCount + '</span></div>'
    + '<button class="roundghost" dir="ltr" data-fast="1" aria-label="اگلا مہینہ">‹</button></div></div>'
    + '<div class="wcard calcard2"><div class="calgrid calhead">'
    + ['اتوار','پیر','منگل','بدھ','جمعرات','جمعہ','ہفتہ'].map(x => '<span>' + x + '</span>').join('')
    + '</div><div class="calgrid">';
  for (let i = 0; i < firstWeekday; i++) h += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const key = dateKey(new Date(y, m, d));
    const future = key > todayK;
    h += '<button class="calcell2 fastcell' + (fasting[key] ? ' fasted' : '')
      + (key === todayK ? ' today' : '') + '" data-fastday="' + key + '"'
      + (future ? ' disabled' : '') + '><span class="num calbig">' + d + '</span>'
      + '<span class="calsmall">' + (fasting[key] ? '✓ روزہ' : (future ? '' : '—')) + '</span></button>';
  }
  h += '</div></div><div class="notepill">کسی دن پر دبا کر روزہ لگائیں یا ہٹائیں۔ ریکارڈ صرف اسی موبائل میں رہتا ہے۔</div>';
  return featureShell('روزہ ٹریکر', h);
}

async function ensureTomorrowSehri(){
  if (tomorrowSehri || !day || day.forDate !== apiDate(0)) return;
  if (new Date() < timeToday(day.times.Maghrib, 0)) return;
  try {
    const t = await fetchDay(currentLoc(), 1);
    tomorrowSehri = t.times.Fajr;
    if (feature === 'fasting') render();
  } catch(e) {}
}

/* ----- 4) چاند کی حالت (ایپ کے اندر حساب) ----- */
function moonInfo(date){
  const synodic = 29.53058867;
  const knownNew = Date.UTC(2000, 0, 6, 18, 14) / 86400000;
  let age = ((date.getTime() / 86400000 - knownNew) % synodic + synodic) % synodic;
  const illum = (1 - Math.cos(2 * Math.PI * age / synodic)) / 2;
  const names = ['نیا چاند','بڑھتا ہلال','پہلا ربع (آدھا چاند)','بڑھتا چاند',
                 'پورا چاند (بدر)','گھٹتا چاند','آخری ربع (آدھا چاند)','گھٹتا ہلال'];
  const idx = Math.floor(((age / synodic) * 8 + 0.5)) % 8;
  const nextNew = new Date(date.getTime() + (synodic - age) * 86400000);
  const toFull = ((synodic / 2 - age) % synodic + synodic) % synodic;
  const nextFull = new Date(date.getTime() + toFull * 86400000);
  return {age, illum, name:names[idx], idx, nextNew, nextFull};
}
function moonHTML(){
  const now = new Date(), mi = moonInfo(now);
  const hp = hijriParts(now.getFullYear(), now.getMonth(), now.getDate());
  /* چاند کی تصویر: روشن حصہ عمر کے حساب سے، SVG ماسک سے */
  const phase = mi.age / 29.53058867;              // 0 نیا، .5 پورا
  const rx = Math.abs(Math.cos(2 * Math.PI * phase)) * 46;
  const waxing = phase < 0.5;
  const litSide = waxing ? 1 : -1;                 // بڑھتا چاند دائیں سے روشن (شمالی نصف کرہ)
  const sweep = (phase < 0.25 || phase > 0.75) ? 0 : 1;
  const moonSvg = '<svg viewBox="0 0 100 100" class="moonsvg" aria-hidden="true">'
    + '<circle cx="50" cy="50" r="46" fill="rgba(255,255,255,.14)" stroke="rgba(255,255,255,.55)"/>'
    + '<path d="M50 4 A46 46 0 0 ' + (litSide > 0 ? 1 : 0) + ' 50 96 A' + rx.toFixed(1)
    + ' 46 0 0 ' + (waxing ? sweep : 1 - sweep) + ' 50 4 Z" fill="#ffeeb8"/></svg>';
  let h = '<div class="hero-card moon-hero"><div class="moon-circle">' + moonSvg + '</div>'
    + '<div class="moonname">' + mi.name + '</div>'
    + '<div class="note center">' + urduDate(now)
    + (hp ? ' · ' + hp.day + ' ' + HIJRI_MONTHS[hp.month - 1] + ' ' + hp.year + 'ھ' : '') + '</div>'
    + '<div class="badges moon-badges">'
    + '<div class="badge"><span>روشن حصہ</span><strong class="num" dir="ltr">' + Math.round(mi.illum * 100) + '%</strong></div>'
    + '<div class="badge"><span>چاند کی عمر (دن)</span><strong class="num" dir="ltr">' + mi.age.toFixed(1) + '</strong></div>'
    + '<div class="badge"><span>اگلا پورا چاند</span><strong>' + mi.nextFull.getDate() + ' ' + GREG_MONTHS[mi.nextFull.getMonth()] + '</strong></div>'
    + '</div>'
    + '<div class="note center">اگلا نیا چاند تقریباً ' + mi.nextNew.getDate() + ' '
    + GREG_MONTHS[mi.nextNew.getMonth()] + ' ' + mi.nextNew.getFullYear() + ' کو ہوگا۔</div></div>';
  h += '<div class="notepill">نوٹ: یہ فلکیاتی حساب کا اندازہ ہے۔ ہجری مہینے کا آغاز چاند دیکھنے سے ہوتا ہے، اس لیے ایک دن کا فرق آ سکتا ہے۔</div>';
  return featureShell('چاند کی حالت', h);
}

function featureHTML(t){
  if (feature === 'tasbeeh') return tasbeehHTML(t);
  if (feature === 'tracker') return trackerHTML(t);
  if (feature === 'calendar') return calendarHTML(t);
  if (feature === 'makruh') return makruhHTML(t);
  if (feature === 'qibla') return qiblaHTML(t);
  if (feature === 'azkar') return azkarHTML();
  if (feature === 'city') return cityHTML();
  if (feature === 'timetable') return timetableHTML();
  if (feature === 'fasting') return fastingHTML();
  if (feature === 'moon') return moonHTML();
  return homeHTML(t);
}
function bindFeature(){
  document.querySelectorAll('[data-feature]').forEach(b => b.onclick = () => {
    tab = 1; feature = b.dataset.feature; azkarPeriod = null;
    if (feature === 'azkar') loadAzkarFont();
    render(); window.scrollTo(0,0);
    if (feature === 'timetable' && ttState === 'idle') loadTimetable();
    if (feature === 'fasting') ensureTomorrowSehri();
  });
  document.querySelectorAll('[data-azkar-period]').forEach(b => b.onclick = () => { azkarPeriod = b.dataset.azkarPeriod; loadAzkarFont().then(() => { if (feature === 'azkar' && azkarPeriod) render(); }); render(); window.scrollTo(0,0); });
  const azkarChange = document.getElementById('azkar-change');
  if (azkarChange) azkarChange.onclick = () => { azkarPeriod = null; render(); window.scrollTo(0,0); };
  document.querySelectorAll('[data-azkar-change]').forEach(b => b.onclick = () => { azkarPeriod = null; render(); window.scrollTo(0,0); });
  document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => {
    stopQibla(); feature = null; render(); window.scrollTo(0,0);
  });
  const on = (id, fn) => { const e = document.getElementById(id); if (e) e.onclick = fn; };
  document.querySelectorAll('[data-dhikr]').forEach(b => b.onclick = () => {
    tasbeeh.dhikr = b.dataset.dhikr; saveTasbeeh(); render();
  });
  document.querySelectorAll('[data-target]').forEach(b => b.onclick = () => {
    tasbeeh.target = +b.dataset.target; saveTasbeeh(); render();
  });
  const tasTap = () => {
    tasbeeh.counts[tasbeeh.dhikr] = tasbeehCount() + 1;
    tasbeehToday().total++;
    saveTasbeeh(); updateTasbeehDOM();
    if (navigator.vibrate) navigator.vibrate(tasbeehCount() === tasbeeh.target ? [90,60,90] : 15);
  };
  on('tas-tap', tasTap); on('tas-plus', tasTap);
  on('tas-next-dhikr', () => {
    const i = ADHKAR.findIndex(x => x.id === tasbeeh.dhikr);
    tasbeeh.dhikr = ADHKAR[(i + 1) % ADHKAR.length].id; saveTasbeeh(); render();
  });
  on('tas-undo', () => {
    if (tasbeehCount() > 0) {
      tasbeeh.counts[tasbeeh.dhikr] = tasbeehCount() - 1;
      tasbeehToday().total = Math.max(0, tasbeehToday().total - 1);
      saveTasbeeh(); updateTasbeehDOM();
    }
  });
  on('tas-reset', () => {
    if (tasbeehCount() && !window.confirm(trText('اس ذکر کی گنتی صفر کر دی جائے؟'))) return;
    tasbeeh.counts[tasbeeh.dhikr] = 0; saveTasbeeh(); updateTasbeehDOM();
  });
  on('tas-custom-btn', () => {
    const v = window.prompt(trText('اپنا ہدف لکھیں'), tasbeeh.target || 33);
    const n = v === null ? 0 : Math.round(+v);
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
  const qSlider = document.getElementById('qibla-slider');
  if (qSlider) qSlider.oninput = () => { qiblaHeading = +qSlider.value; updateQiblaDOM(); };
  on('qibla-permit', async () => {
    try {
      const res = await DeviceOrientationEvent.requestPermission();
      qiblaPermission = res === 'granted' ? 'granted' : 'denied';
    } catch (e) { qiblaPermission = 'denied'; }
    render();
  });
  on('city-search', searchCity);
  on('city-retry', searchCity);
  const cityInput = document.getElementById('city-input');
  if (cityInput) cityInput.addEventListener('keydown', e => { if (e.key === 'Enter') searchCity(); });
  document.querySelectorAll('[data-city]').forEach(b => b.onclick = () => {
    const c = cityResults && cityResults[+b.dataset.city]; if (c) pickCity(c);
  });
  document.querySelectorAll('[data-tt]').forEach(b => b.onclick = () => {
    const d = new Date(ttYear, ttMonth + (+b.dataset.tt), 1);
    ttYear = d.getFullYear(); ttMonth = d.getMonth(); ttState = 'idle'; ttRows = null;
    render(); loadTimetable();
  });
  on('tt-retry', () => { ttState = 'idle'; loadTimetable(); });
  on('tt-download', downloadTimetablePNG);
  on('fast-today', () => {
    const k = dateKey(new Date());
    if (fasting[k]) delete fasting[k]; else fasting[k] = true;
    saveFasting(); render();
  });
  document.querySelectorAll('[data-fast]').forEach(b => b.onclick = () => {
    const d = new Date(fastYear, fastMonth + (+b.dataset.fast), 1);
    fastYear = d.getFullYear(); fastMonth = d.getMonth(); render();
  });
  document.querySelectorAll('[data-fastday]').forEach(b => b.onclick = () => {
    const k = b.dataset.fastday;
    if (fasting[k]) delete fasting[k]; else fasting[k] = true;
    saveFasting(); render();
  });
  if (feature === 'qibla') initQibla();
}


/* ----- زبان: اردو (اصل) / English -----
   انگریزی میں پورا UI ترجمہ ہوتا ہے؛ اذکار کا عربی متن اور حوالے ویسے ہی رہتے ہیں۔ */
const EN = {
'اوقاتِ نماز':'Namaz Time','مزید سہولتیں':'More Features','مزید':'More','ہوم':'Home','سیٹنگز':'Settings','تعارف':'About','واپس':'Back',
'میری لوکیشن کے اوقات لاؤ':'Get times for my location','میری لوکیشن پر واپس':'Back to my location','میری لوکیشن':'My Location',
'لوکیشن دوبارہ لیں':'Refresh location','اوقات تازہ کریں':'Refresh times','دوبارہ کوشش کریں':'Try again','پاکپتن کے اوقات دکھاؤ':'Show Pakpattan times',
'پہلی بار لوکیشن کی اجازت':'Location permission','درست اوقات کے لیے موبائل کی لوکیشن چاہیے۔ لوکیشن صرف نماز کے اوقات لانے کے لیے استعمال ہوگی۔':'Your phone location is needed for accurate times. It is only used to fetch prayer times.',
'اوقات لائے جا رہے ہیں…':'Loading prayer times…','اگلی نماز':'Next Prayer','آج کی نمازیں مکمل':'All prayers done today','فجر (کل)':'Fajr (tomorrow)',
'تازہ اوقات':'Live times','محفوظ اوقات':'Saved times','سحری ختم (فجر)':'Sehri ends (Fajr)','سحری':'Sehri','طلوعِ آفتاب':'Sunrise','افطاری (مغرب)':'Iftari (Maghrib)','افطار':'Iftar',
'حنفی اوقات':'Hanafi times','شافعی اوقات':'Shafi times','عشاء کے بعد کل کی فجر':'Tomorrow\u2019s Fajr after Isha',
'فجر':'Fajr','طلوع':'Sunrise','ظہر':'Dhuhr','عصر':'Asr','مغرب':'Maghrib','عشاء':'Isha',
'مکتبِ فکر':'School of Thought','فرق عصر میں آتا ہے':'Affects Asr','حنفی عصر بعد میں ہوتی ہے۔':'Hanafi Asr is later.','حنفی':'Hanafi','شافعی':'Shafi',
'حساب کا طریقہ':'Calculation Method','فجر و عشاء کا زاویہ':'Fajr & Isha angles','★ آپ کے علاقے کے لیے مستند':'★ Recommended for your region','آپ کے علاقے کے لیے مستند':'Recommended for your region',
'کراچی (پاکستان) — فجر/عشاء 18°':'Karachi (Pakistan) — Fajr/Isha 18°','مسلم ورلڈ لیگ — 18°/17°':'Muslim World League — 18°/17°','ISNA شمالی امریکا — 15°/15°':'ISNA North America — 15°/15°',
'ام القریٰ مکہ — 18.5°، عشاء مغرب کے 90 منٹ بعد':'Umm al-Qura Makkah — 18.5°, Isha 90 min after Maghrib','مصری — 19.5°/17.5°':'Egyptian — 19.5°/17.5°','ترکی (دیانت) — فجر/عشاء 18°/17°':'Turkey (Diyanet) — Fajr/Isha 18°/17°',
'کراچی':'Karachi','مسلم ورلڈ لیگ':'Muslim World League','شمالی امریکا · 15°':'North America · 15°','ام القریٰ':'Umm al-Qura','مکہ · 18.5°':'Makkah · 18.5°','مصری':'Egyptian','ترکی (دیانت)':'Turkey (Diyanet)','پاکستان · 18°':'Pakistan · 18°',
'آپ کے علاقے کے لیے مستند طریقہ:':'Recommended method for your region:','اوقات آپ کی اصل جگہ (GPS) پر اسی طریقے کے سرکاری زاویوں سے حساب ہوتے ہیں؛ پاکستان میں کراچی والا مستند ہے۔ طریقہ بدلنے سے اوقات اسی طریقے کے زاویوں سے دوبارہ حساب ہوتے ہیں، اور آپ کا اپنا منتخب طریقہ خود نہیں بدلتا۔':'Times are calculated for your exact place (GPS) with this method\u2019s official angles; Karachi is the standard in Pakistan. Changing the method recalculates times with its angles, and your own chosen method never changes by itself.',
'زبان':'Language','گھڑی کا فارمیٹ':'Clock Format','تمام اوقات پر لاگو':'Applies to all times','12 گھنٹے':'12 hours','24 گھنٹے':'24 hours','اردو':'Urdu',
'یہ ایپ پہلے سے انسٹال ہے':'This app is already installed','موبائل پر انسٹال کریں':'Install on Mobile','ایک دبانے سے یہ ہوم اسکرین پر ایپ کی طرح آ جائے گی۔':'One tap adds it to your home screen like an app.',
'• Chrome: مینو سے Install app دبا کر ہوم اسکرین پر لگائیں۔':'• Chrome: tap Install app in the menu to add it to your home screen.','• Safari: Share بٹن دبا کر Add to Home Screen منتخب کریں۔':'• Safari: tap Share, then Add to Home Screen.',
'اپنی جگہ کے درست نماز اوقات، اردو میں':'Accurate prayer times for your place','اصل لوکیشن':'Exact Location','ہجری تاریخ':'Hijri Date','چار تھیمز':'Four Themes','ایپ میں کیا کیا ہے؟':'What\u2019s in the app?',
'اصل لوکیشن کے اوقات':'Times for your exact location','موبائل کی اصل لوکیشن لے کر مفت AlAdhan سروس سے اسی جگہ کے نماز کے اوقات':'Prayer times for your exact place from the free AlAdhan service',
'کراچی میتھڈ':'Karachi Method','شافعی اور حنفی دونوں اوقات':'Both Shafi and Hanafi times','اگلی نماز کا کاؤنٹ ڈاؤن بھی ساتھ':'With a countdown to the next prayer',
'تسبیح':'Tasbeeh','ذکر کی گنتی محفوظ رہتی ہے':'Your dhikr count is saved','نماز ٹریکر':'Prayer Tracker','روز کی نمازوں کا ریکارڈ':'Record of daily prayers',
'کیلنڈر':'Calendar','ہجری اور انگریزی دونوں':'Hijri and Gregorian','مکروہ اوقات':'Makruh Times','احتیاط کے اوقات':'Times to avoid',
'قبلہ کمپاس':'Qibla Compass','کعبہ کی سمت':'Direction of the Kaaba','صبح و شام کے اذکار':'Morning & Evening Adhkar','مسنون اذکار حوالوں کے ساتھ':'Masnoon adhkar with references',
'شہر تلاش':'City Search','کسی شہر کے اوقات':'Times for any city','مہینے کا ٹائم ٹیبل':'Monthly Timetable','پورا مہینہ ایک نظر میں':'The whole month at a glance',
'روزہ ٹریکر':'Fasting Tracker','سحری و افطاری کے ساتھ':'With sehri and iftari','چاند کی حالت':'Moon Phase','آج کا چاند':'Today\u2019s moon',
'چار خوبصورت تھیمز':'Four beautiful themes','پوری ایپ پر لاگو ہوتی ہیں':'Applied across the whole app',
'یہ اذان کے آغاز کے اوقات ہیں، ہر مسجد کی جماعت کا وقت اس کا اپنا ہوتا ہے۔':'These are adhan start times; each mosque has its own jamaat time.',
'ایپ کا تعارف دوبارہ دیکھیں':'View the app intro again','نام':'Name','رابطہ':'Contact','حافظ محسن سلفی':'Hafiz Mohsin Salfi',
'ذکر کی گنتی':'Dhikr counter','آج کی نمازیں':'Today\u2019s prayers','ہجری اور انگریزی':'Hijri & Gregorian','مسنون اذکار':'Masnoon adhkar','پورا مہینہ':'Whole month','سحری و افطاری':'Sehri & iftari',
'یہ سہولتیں مفت ہیں اور ان کا ریکارڈ اسی موبائل میں رہتا ہے':'These features are free and their records stay on this phone',
'خوش آمدید':'Welcome','اپنی جگہ کے درست نماز اوقات، اگلی نماز اور اس میں باقی وقت، ہجری تاریخ کے ساتھ۔ لوکیشن کی اجازت دیں تو اوقات آپ کی اصل جگہ کے آئیں گے۔':'Accurate prayer times for your place, the next prayer with time remaining, and the Hijri date. Allow location and times will be for your exact place.',
'نیچے والا ”مزید“ حصہ':'The “More” section below','دس مفت سہولتیں ایک ہی جگہ، اور ان کا ریکارڈ اسی موبائل میں رہتا ہے۔':'Ten free features in one place, and their records stay on this phone.',
'اپنی پسند':'Your choice','شافعی یا حنفی اوقات، حساب کا طریقہ اور چار خوبصورت تھیمز، جو پوری ایپ پر لاگو ہوتی ہیں۔ ایپ موبائل پر انسٹال بھی ہو سکتی ہے۔':'Shafi or Hanafi times, calculation method, language, clock format and four beautiful themes across the whole app. The app can also be installed on your phone.',
'چھوڑیں':'Skip','شروع کریں':'Get Started','اگلا':'Next',
'ڈیجیٹل تسبیح':'Digital Tasbeeh','گنتی بڑھائیں':'Increase count','از':'of','✓ مکمل':'✓ Complete','— چاہیں تو جاری رکھیں یا دوبارہ شروع کریں':'— continue if you like, or start again',
'چکر':'Round','ہدف':'Target','آج کا کل ذکر':'Today\u2019s total','ذکر تبدیل کریں':'Change dhikr','ایک کم کریں':'Minus one','دوبارہ شروع کریں':'Start again','ذکر منتخب کریں':'Choose dhikr','اپنا ہدف':'Custom target',
'گنتی محفوظ رہتی ہے، دبانے پر ہلکی وائبریشن':'Count is saved; a light vibration on tap','سبحان اللہ':'SubhanAllah','الحمد للہ':'Alhamdulillah','اللہ اکبر':'Allahu Akbar','لا الٰہ الا اللہ':'La ilaha illallah','استغفر اللہ':'Astaghfirullah','درود شریف':'Durood Sharif',
'اس ذکر کی گنتی صفر کر دی جائے؟':'Reset this dhikr count to zero?','اپنا ہدف لکھیں':'Enter your target',
'آج کا کارڈ':'Today\u2019s card','مسلسل پانچوں نمازوں والے دن:':'Streak of full five-prayer days:','دن':'days','دبا کر نشان لگائیں یا ہٹائیں':'Tap to mark or unmark',
'پچھلے سات دن':'Last seven days','مجموعہ':'Total','کسی دن پر دبا کر اس دن کی نمازیں بھی لگا سکتے ہیں':'Tap a day to mark that day\u2019s prayers too','ریکارڈ صرف اسی موبائل میں رہتا ہے':'Records stay only on this phone','آج':'Today',
'اتوار':'Sunday','پیر':'Monday','منگل':'Tuesday','بدھ':'Wednesday','جمعرات':'Thursday','جمعہ':'Friday','ہفتہ':'Saturday',
'پچھلا مہینہ':'Previous month','اگلا مہینہ':'Next month','آج کے مہینے پر واپس':'Back to current month','انگریزی بڑی':'Gregorian big','ہجری بڑی':'Hijri big',
'نوٹ: چاند دیکھنے سے ایک دن کا فرق آ سکتا ہے':'Note: moon sighting may differ by one day','نوٹ: اس براؤزر میں ہجری کیلنڈر دستیاب نہیں، صرف انگریزی تاریخ دکھائی جا رہی ہے':'Note: Hijri calendar is not available in this browser; only Gregorian dates are shown',
'جنوری':'January','فروری':'February','مارچ':'March','اپریل':'April','مئی':'May','جون':'June','جولائی':'July','اگست':'August','ستمبر':'September','اکتوبر':'October','نومبر':'November','دسمبر':'December',
'محرم':'Muharram','صفر':'Safar','ربیع الاول':'Rabi al-Awwal','ربیع الثانی':'Rabi al-Thani','جمادی الاول':'Jumada al-Awwal','جمادی الثانی':'Jumada al-Thani','رجب':'Rajab','شعبان':'Shaban','رمضان':'Ramadan','شوال':'Shawwal','ذوالقعدہ':'Dhul-Qadah','ذوالحجہ':'Dhul-Hijjah',
'رَجَب':'Rajab','مُحَرَّم':'Muharram','صَفَر':'Safar','رَبِيع الْأَوَّل':'Rabi al-Awwal','رَبِيع الثَّانِي':'Rabi al-Thani','جُمَادَى الْأُولَى':'Jumada al-Awwal','جُمَادَى الْآخِرَة':'Jumada al-Thani','شَعْبَان':'Shaban','رَمَضَان':'Ramadan','شَوَّال':'Shawwal','ذُو الْقَعْدَة':'Dhul-Qadah','ذُو الْحِجَّة':'Dhul-Hijjah',
'مکروہ اوقات آج کے اصل اوقات سے نکالے جاتے ہیں، اور آج کے اوقات ابھی نہیں آئے۔ لوکیشن کی اجازت دیں یا انٹرنیٹ چیک کر کے اوقات تازہ کریں۔':'Makruh times are derived from today\u2019s actual times, which have not loaded yet. Allow location or check the internet and refresh.',
'زوال':'Zawal','غروبِ آفتاب':'Sunset','جاری احتیاطی وقت':'Caution time now','شروع':'Starts','ختم':'Ends',
'سورج نکلتے وقت، احتیاطاً طلوع کے بعد تقریباً 20 منٹ تک':'At sunrise; as a precaution, about 20 minutes after sunrise',
'سورج کے بالکل سر پر ہونے کے آس پاس، احتیاطاً ظہر سے تقریباً 10 منٹ پہلے تک':'Around the sun\u2019s zenith; as a precaution, until about 10 minutes before Dhuhr',
'سورج ڈوبتے وقت، احتیاطاً مغرب سے تقریباً 20 منٹ پہلے سے':'At sunset; as a precaution, from about 20 minutes before Maghrib',
'نوٹ: یہ احتیاطی اندازہ ہے، فتویٰ نہیں۔ منٹوں کی حد میں مسالک و اہلِ علم کے ہاں فرق ہے، مسجد کے جدول اور عالم کی رہنمائی مقدم ہے۔':'Note: this is a precautionary estimate, not a fatwa. Schools and scholars differ on the exact minutes; your mosque timetable and a scholar\u2019s guidance come first.',
'قبلہ رُخ':'Qibla Direction','GPS سے لی گئی جگہ':'Place from GPS','منتخب شہر سے حساب ہے':'Calculated from selected city','لوکیشن نہیں ملی، اسی جگہ سے حساب ہے':'Location not found; calculated from this place',
'کمپاس تیار ہو رہا ہے…':'Preparing compass…','کعبہ':'Kaaba','کی طرف':'towards','قبلہ کی سمت':'Qibla bearing','موجودہ سمت':'Current heading','مکہ سے فاصلہ':'Distance to Makkah','کمپاس کا انتظار':'Waiting for compass',
'کمپاس آن کریں':'Turn on compass','فون کمپاس کی اجازت مانگے گا، اجازت دیں تو ڈائل خود گھومے گا۔':'Your phone will ask for compass permission; allow it and the dial will rotate by itself.',
'صحیح سمت کے لیے':'For the correct direction','فون کو سیدھا (زمین کے برابر) پکڑ کر آہستہ گھمائیں۔ اوپر والا سنہری نشان فون کی سمت ہے؛ جب کعبہ والا نشان اس کے نیچے آ جائے تو قبلہ اسی سمت ہے۔':'Hold the phone flat (level with the ground) and turn slowly. The golden mark at the top is your phone\u2019s direction; when the Kaaba mark comes under it, that is the Qibla.',
'سمت ہلتی رہے تو فون کو ہوا میں 8 کی شکل میں چند بار گھمائیں، اس سے کمپاس درست ہو جاتا ہے۔ لوہے، مقناطیس اور بجلی کی تاروں سے دور رہیں۔ موبائل کمپاس کی درستگی محدود ہوتی ہے، اس لیے چند درجے کا فرق آ سکتا ہے۔':'If the direction keeps shaking, move the phone in a figure-8 a few times to calibrate the compass. Stay away from iron, magnets and power lines. Phone compass accuracy is limited, so a few degrees of difference is possible.',
'شمال مشرق':'North-East','جنوب مشرق':'South-East','جنوب مغرب':'South-West','شمال مغرب':'North-West','شمال':'North','مشرق':'East','جنوب':'South',
'شمال کی طرف':'North towards','شمال مشرق کی طرف':'North-East towards','مشرق کی طرف':'East towards','جنوب مشرق کی طرف':'South-East towards','جنوب کی طرف':'South towards','جنوب مغرب کی طرف':'South-West towards','مغرب کی طرف':'West towards','شمال مغرب کی طرف':'North-West towards','سلائیڈر سے سمت آزمائیں':'Try the direction with the slider',
'درجے':'degrees','کی سمت قبلہ ہے۔':'is the Qibla direction.','شمال سے':'From north,','قبلہ اسی سمت ہے ✓':'Qibla is this way ✓','کمپاس چل رہا ہے':'Compass is working',
'قبلہ اسی سمت ہے، اسی رخ نماز پڑھیں۔':'Qibla is this way; pray facing this direction.','دائیں طرف':'Turn right','بائیں طرف':'Turn left','درجے مڑیں۔':'degrees.',
'کمپاس سینسر سے جواب نہیں آیا':'No response from the compass sensor','اس فون میں کمپاس دستیاب نہیں':'Compass is not available on this phone',
'کمپاس کی اجازت نہیں ملی، درجوں سے سمت دیکھیں':'Compass permission denied; use the degrees','کمپاس کے لیے اجازت چاہیے':'Compass permission needed',
'آپ کس وقت کے اذکار پڑھنا چاہتے ہیں؟':'Which adhkar would you like to read?','صبح کے اذکار':'Morning Adhkar','شام کے اذکار':'Evening Adhkar','وقت تبدیل کریں':'Change time',
'ذکر نمبر':'Dhikr','سورۃ الاخلاص':'Surah Al-Ikhlas','سورۃ الفلق':'Surah Al-Falaq','سورۃ الناس':'Surah An-Nas','3 مرتبہ':'3 times','3 مرتبہ (تینوں سورتیں)':'3 times (all three surahs)','مرتبہ':'times','ذکر':'adhkar',
'منتخب شہر':'Selected city','لوکیشن نہیں ملی، پاکپتن سے حساب':'Location not found; calculated from Pakpattan','پاکپتن':'Pakpattan',
'اوقات اسی جگہ کے مقامی وقت کے مطابق ہیں، طریقہ:':'Times follow this place\u2019s local time. Method:','شہر بدلنے سے اوقات اس شہر کے ہو جائیں گے۔':'Changing the city will show that city\u2019s times.',
'شہر تلاش کریں':'Search City','انگریزی یا اردو نام':'English or Urdu name','مثلاً Lahore، Makkah، لاہور':'e.g. Lahore, Makkah','تلاش':'Search',
'شہر کی تلاش مفت Open-Meteo سروس سے ہے؛ منتخب شہر یاد رہتا ہے۔':'City search uses the free Open-Meteo service; your selected city is remembered.',
'شہر تلاش ہو رہے ہیں…':'Searching cities…','تلاش نہیں ہو سکی۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔':'Search failed. Check the internet and try again.','دوبارہ تلاش کریں':'Search again',
'شہر کا نام لکھ کر تلاش دبائیں۔':'Type a city name and tap Search.','اس نام کا کوئی شہر نہیں ملا۔ ہجے بدل کر، مثلاً انگریزی میں لکھ کر دیکھیں۔':'No city found with this name. Try a different spelling, e.g. in English.',
'کے اوقات':'times','پورے مہینے کے اوقات لائے جا رہے ہیں…':'Loading the whole month\u2019s times…','ٹائم ٹیبل نہیں آ سکا۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔':'Timetable could not load. Check the internet and try again.',
'تاریخ':'Date','آج کی قطار نمایاں ہے۔ اوقات':'Today\u2019s row is highlighted. Times follow','کے مقامی وقت کے مطابق ہیں۔':'local time.','تصویر محفوظ کریں (PNG)':'Save image (PNG)',
'سحری ختم ہونے میں باقی':'Time until sehri ends','افطاری میں باقی':'Time until iftari','کل سحری ختم ہونے میں باقی':'Time until tomorrow\u2019s sehri ends',
'آج کی افطاری ہو چکی، کل کی سحری کے اوقات آ رہے ہیں…':'Today\u2019s iftari is done; tomorrow\u2019s sehri times are loading…',
'✓ آج کا روزہ رکھا ہوا ہے':'✓ Fasting today','آج کا روزہ نشان لگائیں':'Mark today\u2019s fast','مسلسل روزے:':'Fasting streak:',
'سحری و افطاری آج کے اصل اوقات سے آتے ہیں، اور آج کے اوقات ابھی نہیں آئے۔':'Sehri and iftari come from today\u2019s actual times, which have not loaded yet.',
'اس مہینے روزے:':'Fasts this month:','✓ روزہ':'✓ Fast','کسی دن پر دبا کر روزہ لگائیں یا ہٹائیں۔ ریکارڈ صرف اسی موبائل میں رہتا ہے۔':'Tap a day to mark or unmark a fast. Records stay only on this phone.',
'نیا چاند':'New Moon','بڑھتا ہلال':'Waxing Crescent','پہلا ربع (آدھا چاند)':'First Quarter','بڑھتا چاند':'Waxing Gibbous','پورا چاند (بدر)':'Full Moon','گھٹتا چاند':'Waning Gibbous','آخری ربع (آدھا چاند)':'Last Quarter','گھٹتا ہلال':'Waning Crescent',
'روشن حصہ':'Illumination','چاند کی عمر (دن)':'Moon age (days)','اگلا پورا چاند':'Next full moon','اگلا نیا چاند تقریباً':'Next new moon around','کو ہوگا۔':'.',
'نوٹ: یہ فلکیاتی حساب کا اندازہ ہے۔ ہجری مہینے کا آغاز چاند دیکھنے سے ہوتا ہے، اس لیے ایک دن کا فرق آ سکتا ہے۔':'Note: this is an astronomical estimate. The Hijri month begins with moon sighting, so a one-day difference is possible.',
'انٹرنیٹ نہیں ملا، اس لیے آخری محفوظ اوقات دکھا رہا ہوں۔ تاریخ:':'No internet, so showing the last saved times. Date:','· جگہ:':'· Place:',
'اوقات نہیں آ سکے۔ انٹرنیٹ چیک کر کے دوبارہ کوشش کریں۔':'Times could not load. Check the internet and try again.',
'اس براؤزر میں لوکیشن دستیاب نہیں، پاکپتن کے اوقات دکھا رہا ہوں۔':'Location is not available in this browser; showing Pakpattan times.',
'لوکیشن لی جا رہی ہے…':'Getting your location…','لوکیشن کی اجازت نہیں ملی، اس لیے پاکپتن کے اوقات ہیں۔ اپنی جگہ کے لیے لوکیشن کی اجازت دیں۔':'Location permission was not granted, so these are Pakpattan times. Allow location for your own place.',
'تھیم منتخب کریں':'Choose theme','زمردی رات':'Emerald Night','سنہری غروب':'Golden Sunset','نیلی سحر':'Blue Dawn','شاہی جامنی':'Royal Purple','لوکیشن':'Location'
};
const EN_KEYS = Object.keys(EN).sort((a,b) => b.length - a.length);
function trText(s){
  if (prefs.lang !== 'en' || !s) return s;
  let out = String(s);
  for (const k of EN_KEYS) { if (out.indexOf(k) >= 0) out = out.split(k).join(EN[k]); }
  return out.replace(/(\d)ھ/g, '$1 AH');
}
function translateUI(root){
  document.documentElement.lang = prefs.lang === 'en' ? 'en' : 'ur';
  document.documentElement.dir = prefs.lang === 'en' ? 'ltr' : 'rtl';
  document.body.classList.toggle('lang-en', prefs.lang === 'en');
  if (prefs.lang !== 'en' || !root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(n){
      const el = n.parentElement;
      if (!el || el.closest('.azkar-ar,.azkar-ref,.tas2-dhikr,script,style')) return NodeFilter.FILTER_REJECT;
      return /[\u0600-\u06FF]/.test(n.nodeValue) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    }
  });
  const nodes = []; while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach(n => { n.nodeValue = trText(n.nodeValue); });
  root.querySelectorAll('[title],[placeholder],[aria-label]').forEach(el => {
    ['title','placeholder','aria-label'].forEach(a => {
      const v = el.getAttribute(a);
      if (v && /[\u0600-\u06FF]/.test(v)) el.setAttribute(a, trText(v));
    });
  });
}

function render(){
  const t = THEMES[prefs.theme] || THEMES[0];
  const appEl = document.getElementById('app');
  ['primary','deep','mid','accent','gold','bg1','bg2','bg3','soft','light','w1','w2','w3','w4','horizon','tint','glow']
    .forEach(k => { appEl.style.setProperty('--'+k, t[k]); document.documentElement.style.setProperty('--'+k, t[k]); });
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute('content', t.deep);
  appEl.classList.toggle('dark', onboardSlide !== null || (tab === 0 && !feature));
  document.getElementById('screen').innerHTML = onboardSlide !== null ? onboardingHTML()
    : feature ? featureHTML(t)
    : tab === 0 ? homeHTML(t) : tab === 1 ? moreHTML() : tab === 2 ? settingsHTML() : aboutHTML(t);
  const labels = ['ہوم',MORE_TAB,'سیٹنگز','تعارف'];
  document.getElementById('nav').style.display = (feature || onboardSlide !== null) ? 'none' : 'flex';
  document.getElementById('nav').innerHTML = labels.map((x,i) =>
    '<button type="button" class="tab ' + (tab === i ? 'on' : '') + '" data-tab="' + i + '" aria-current="' + (tab === i ? 'page' : 'false') + '" aria-label="' + x + '">' + ICONS[i] + x + '</button>').join('');
  translateUI(document.getElementById('screen'));
  translateUI(document.getElementById('nav'));
  document.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { stopQibla(); tab = +b.dataset.tab; feature = null; render(); window.scrollTo(0,0); });
  bindFeature();
  const on = (id, fn) => { const e = document.getElementById(id); if (e) e.onclick = fn; };
  on('onboard-next', () => { if (onboardSlide >= 2) finishOnboard(); else { onboardSlide++; render(); window.scrollTo(0,0); } });
  on('onboard-skip', finishOnboard);
  on('onboard-again', () => { onboardFrom = 'about'; onboardSlide = 0; render(); window.scrollTo(0,0); });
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
  document.querySelectorAll('[data-method]').forEach(b => b.onclick = () => {
    if (prefs.method !== +b.dataset.method) { prefs.method = +b.dataset.method; savePrefs(); loadTimes(); }
  });
  document.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => {
    prefs.theme = +b.dataset.theme; savePrefs(); render();
  });
  on('lang-ur', () => { if (prefs.lang !== 'ur') { prefs.lang = 'ur'; savePrefs(); render(); } });
  on('lang-en', () => { if (prefs.lang !== 'en') { prefs.lang = 'en'; savePrefs(); render(); } });
  on('clock-12', () => { if (+prefs.clock !== 12) { prefs.clock = 12; savePrefs(); render(); } });
  on('clock-24', () => { if (+prefs.clock !== 24) { prefs.clock = 24; savePrefs(); render(); } });
}

window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installPrompt = e; if (tab === 2) render(); });
window.addEventListener('appinstalled', () => { installPrompt = null; render(); });
setInterval(() => {
  if (onboardSlide !== null || !day) return;
  if (feature === 'fasting') {
    const fel = document.getElementById('fast-countdown');
    if (!fel) return;
    const ft = +fel.dataset.countdownTo;
    if (!ft || ft <= Date.now()) { render(); ensureTomorrowSehri(); return; }
    fel.textContent = countdownText(new Date(ft));
    return;
  }
  if (tab !== 0 || feature) return;
  const clockEl = document.getElementById('live-clock');
  if (clockEl) clockEl.textContent = clockText();
  const el = document.getElementById('countdown');
  if (!el) return;
  const target = +el.dataset.countdownTo;
  if (!target || target <= Date.now()) { render(); return; }
  el.textContent = countdownText(new Date(target));
  const prev = +el.dataset.prevFrom;
  const ring = document.getElementById('progress-ring');
  const pctEl = document.getElementById('ring-pct');
  if (ring && prev && target > prev) {
    const pct = Math.min(100, Math.max(0, Math.round((Date.now() - prev) / (target - prev) * 100)));
    ring.setAttribute('stroke-dashoffset', (314.16 - 314.16 * pct / 100).toFixed(1));
    if (pctEl) pctEl.textContent = pct + '%';
  }
}, 1000);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
      .then(reg => reg.update())
      .catch(() => {});
  });
}

/* First run: use remembered location if there is one, otherwise ask on screen
   (a clear button is better than a surprise permission popup). */
if (locationNow) { loadTimes(); resolvePlaceName(); } else { status = 'need-location'; render(); }
