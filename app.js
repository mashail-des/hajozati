'use strict';
/* حجوزاتي: تطبيق حجوزات يعمل في المتصفح، البيانات تُحفظ في جوال المستخدمة فقط */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = new URLSearchParams(location.search);
const DEMO = P.get('demo');
const VIEW = P.get('view');
/* نسخة خاصة بهوية صاحبة الشغل (foz.html)، بياناتها منفصلة عن النسخة العامة */
const BRAND = { foz: { theme: 'foz', name: 'فوز', tools: ['z-dryer', 'z-iron', 'z-brush'], logo: 'foz-logo.png', mark: 'foz-mark.png' } }[document.documentElement.dataset.brand] || null;
/* تسريحات فوز: 12 رسمة، لكل صفحة تسريحة */
const HS = { week: 9, month: 1, list: 11, customers: 2, more: 4, form: 8, detail: 7, cust: 5, archive: 3, oldMonth: 6, settings: 12, album: 10, photo: 6 };
const hs = n => `foz-h${((n - 1) % 12 + 12) % 12 + 1}.webp`;
const hash = s => [...String(s)].reduce((t, c) => (t * 31 + c.charCodeAt(0)) >>> 0, 7);
const pa = n => BRAND ? `<img class="pa" src="${hs(n)}" alt="">` : '';
const strip = (n, t) => BRAND ? `<div class="hst"><span>${t}</span>${pa(n)}</div>` : '';
const pgH = (t, n) => BRAND ? `<div class="pgh"><h1 class="pg">${t}</h1>${pa(n)}</div>` : `<h1 class="pg">${t}</h1>`;
const SFX = BRAND ? '.' + BRAND.theme : '';
const KEY = 'hajozati.v1' + SFX;

/* ---------- ثوابت ---------- */
const DAYS = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const DSHORT = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'];
const MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
const ORDER = [6, 0, 1, 2, 3, 4, 5];
const ST = { confirmed: 'مؤكد', pending: 'بانتظار العربون', done: 'تم', postponed: 'مؤجل', cancelled: 'ملغي' };

const FIELDS = {
  hair: {
    label: 'هير ستايل', tools: ['a-dryer', 'a-comb', 'a-flower'], tools2: ['a-flower'],
    services: [['قص', 80], ['سشوار', 60], ['صبغة', 250], ['كيراتين', 400], ['تسريحة سهرة', 150]],
    extra: [['hairLen', 'طول الشعر ونوعه'], ['look', 'اللون أو التسريحة المطلوبة'], ['allergy', 'حساسية من الصبغات']]
  },
  makeup: {
    label: 'ميكب ارتست', tools: ['a-lipstick', 'a-gloss', 'a-mascara'], tools2: ['a-nail'],
    services: [['ميكب سهرة', 500], ['ميكب عروس', 1500], ['تجربة ميكب', 250], ['ميكب خفيف', 300], ['رموش', 80]],
    extra: [['occasion', 'المناسبة'], ['skin', 'لون البشرة'], ['style', 'الستايل المطلوب'], ['allergy', 'حساسية من المنتجات']]
  },
  ads: {
    label: 'إعلانات', tools: ['p-mega', 'p-target', 'p-phone'], tools2: ['p-phone'],
    services: [['تصميم إعلان', 200], ['تصميم شعار', 400], ['طباعة', 150], ['تصوير منتج', 300]],
    extra: [['brief', 'وصف الطلب'], ['sizes', 'المقاسات'], ['deadline', 'الموعد النهائي']]
  },
  other: {
    label: 'مجال آخر', tools: ['sp'], tools2: ['sp'],
    services: [['خدمة 1', 100]],
    extra: [['details', 'تفاصيل الطلب']]
  }
};

const TPL = [
  ['confirm', 'تأكيد الحجز', 'السلام عليكم {name}،\nتم تأكيد حجزك ({service}) يوم {day} {date} الساعة {time}.\nالإجمالي: {price}.\nننتظرك، وإذا صار أي تغيير تواصلي معي قبل الموعد.\n{me}'],
  ['deposit', 'استلام العربون', 'هلا {name}،\nتم استلام {paid} عربونًا لحجزك يوم {day} {date}.\nالمتبقي {remaining} يُسدَّد يوم الموعد.\nشكرًا لثقتك.\n{me}'],
  ['askdep', 'طلب العربون', 'هلا {name}،\nلتثبيت حجزك يوم {day} {date} الساعة {time} نحتاج عربون {depAmt}.\nأرسل لك بيانات التحويل؟\n{me}'],
  ['payrem', 'تذكير بالسداد', 'هلا {name}،\nتذكير لطيف بالمبلغ المتبقي {remaining} لحجز {service} يوم {day} {date}.\nتقدرين تحوّلين بأي وقت، وشكرًا لك.\n{me}'],
  ['apptrem', 'تذكير بالموعد', 'هلا {name}،\nأذكّرك بموعدك {day} {date} الساعة {time} ({service}).\nفي انتظارك.\n{me}'],
  ['postpone', 'تأجيل الموعد', 'هلا {name}،\nنحتاج نغيّر موعد حجزك يوم {day} {date}.\nوش الأوقات اللي تناسبك؟ وأعتذر عن الإزعاج.\n{me}'],
  ['cancel', 'إلغاء الحجز', 'هلا {name}،\nتم إلغاء حجزك ({service}) يوم {day} {date}.\nيسعدني أخدمك في وقت ثاني.\n{me}'],
  ['thanks', 'شكر بعد الخدمة', 'شكرًا لك {name} على ثقتك، سعدت بخدمتك.\nيسعدني أعرف رأيك، وننتظرك دايمًا.\n{me}'],
  ['free', 'رسالة حرة', '']
];

/* ---------- أدوات صغيرة ---------- */
const ic = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const ART = { 'a-dryer': 'h-dryer', 'a-comb': 'h-brush', 'a-flower': 'h-scis', 'a-lipstick': 'mk-lipstick', 'a-gloss': 'mk-palette', 'a-mascara': 'mk-mascara', 'a-nail': 'mk-nail', 'p-mega': 'pr-mega', 'p-target': 'pr-target', 'p-phone': 'pr-phone', 'z-dryer': 'foz-dryer', 'z-iron': 'foz-iron', 'z-brush': 'foz-brush' };
if (BRAND) Object.assign(FIELDS.hair, { tools: BRAND.tools, services: [['تسريحة شعر', 0]], extra: [['hairLen', 'طول الشعر ونوعه'], ['look', 'التسريحة المطلوبة'], ['acc', 'الإكسسوارات']] });
/* الخدمات اللي نسأل عنها في التهيئة، وأيقونة كل خدمة */
const CATALOG = {
  hair: ['قص', 'سشوار', 'صبغة', 'كيراتين', 'بروتين', 'ويفي', 'تسريحة سهرة', 'تسريحة عروس'],
  makeup: ['ميكب سهرة', 'ميكب عروس', 'ميكب خفيف', 'تجربة ميكب', 'رموش', 'حواجب'],
  ads: ['تصميم إعلان', 'تصميم شعار', 'طباعة', 'تصوير منتج'], other: []
};
/* استيكر كل خدمة: من اسمها، والميكب له استيكراته */
const STK = [[/عروس|زفاف|ملكة|خطوبة/, 'bride', 'mbride'], [/تجربة/, 'care', 'trial'], [/خفيف|ناعم|نهاري/, 'style', 'light'], [/سهرة|تسريح|رفع|شنيون|ضفير/, 'style', 'evening'], [/قص/, 'cut'], [/سشوار|استشوار|إستشوار/, 'dry'], [/صبغ|لون|هايلايت|بلياج|ميش/, 'dye'], [/ويفي|كيرلي|تمويج|لف/, 'wavy'], [/كيراتين|فرد/, 'keratin'], [/بروتين|علاج|حمام|ماسك/, 'protein'], [/رموش|مسكرا/, 'lash'], [/حواجب|حاجب/, 'brow'], [/أظافر|اظافر|مناكير|بديكير/, 'nail'], [/بشرة|تنظيف|عناية/, 'skin'], [/شفاه|شفايف|روج|توريد/, 'lips'], [/ميكب|مكياج/, 'evening']];
const STP = [[/شعار|هوية|لوقو|لوغو/, 'target'], [/طباع|كرت|كروت|بروشور|فلاير|بنر|لوح/, 'mail'], [/فيديو|موشن|مونتاج|ريل/, 'video'], [/تصوير|منتج/, 'box'], [/سوشال|حساب|ستوري|سناب|انستق|محتوى/, 'phone'], [/تسويق|حمل/, 'magnet'], [/متجر|موقع|محل/, 'shop'], [/عرض|عروض|خصم/, 'tag'], [/هدي|هدايا|توزيع/, 'gift'], [/تقرير|تحليل|دراسة/, 'chart']];
const stkName = n => { if (theField() === 'ads') return 'pr' + (STP.find(s => s[0].test(n)) || [0, 'mega'])[1];  const m = theField() === 'makeup', h = STK.find(s => s[0].test(n)); return h ? (m && h[2]) || h[1] : { hair: 'care', makeup: 'mk' }[theField()]; };
const theField = () => (S && S.profile ? S.profile.field : U.onb && U.onb.field) || 'hair';
const gico = (n, c) => BRAND || !String(n).trim() ? '' : sico(n, c);
const sico = (n, c = 'si') => { const k = stkName(n); return k ? `<img class="${c}" src="${icn(`st-${k}.webp`)}" alt="">` : tl(FIELDS[theField()].tools[0], c); };
const tl = (n, c = '') => ART[n] ? `<img class="tl ${c}" src="${icn(ART[n] + '.png')}" alt="" aria-hidden="true">` : `<svg class="tl ${c}" aria-hidden="true"><use href="#t-${n}"/></svg>`;
const pad = n => String(n).padStart(2, '0');
const ymd = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c); };
const addD = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const todayD = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const weekStart = d => addD(d, -((d.getDay() + 1) % 7));
const fmtD = d => `${DAYS[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
const shortD = s => { const d = pd(s); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };
const fmtT = t => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h >= 12 ? 'م' : 'ص'}`; };
const num = n => Math.round(Number(n) || 0).toLocaleString('en-US');
const money = n => `${num(n)} ${S.settings.currency}`;
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
const first = n => String(n || '').trim().split(/\s+/)[0] || '';
const byT = (a, b) => (a.date + a.time).localeCompare(b.date + b.time);

/* ---------- الحالة والحفظ ---------- */
function defaults() {
  return {
    profile: null,
    settings: { services: [], days: [6, 0, 1, 2, 3, 4], from: '10:00', to: '21:00', depositPct: 30, backup: 'week', lastBackup: 0, currency: 'ر.س', tipHidden: false, goal: 0, logo: '', logoLight: false },
    album: [],
    secs: { added: [], hidden: [], covers: {} },
    sub: null,
    bookings: []
  };
}
function merge(o) {
  const d = defaults();
  const st = { ...d.settings, ...(o.settings || {}) };
  if (typeof st.logo !== 'string' || !st.logo.startsWith('data:image/png;base64,')) st.logo = '';
  const sc = o.secs || {}, strs = l => (Array.isArray(l) ? l : []).filter(s => typeof s === 'string' && s), covers = {};
  for (const [k, c] of Object.entries(sc.covers || {})) if (c && (c.t === 'none' || (c.t === 'stk' && /^[a-z]+$/.test(c.v)) || (c.t === 'img' && /^data:image\/jpeg;base64,/.test(c.v)))) covers[k] = { t: c.t, v: c.v };
  const secs = { added: strs(sc.added), hidden: strs(sc.hidden), covers };
  if (BRAND && o.profile) o.profile.field = 'hair';
  return { sub: subClean(o.sub), profile: o.profile || null, settings: st, secs, album: Array.isArray(o.album) ? o.album.filter(w => w && typeof w.id === 'string') : [], bookings: Array.isArray(o.bookings) ? o.bookings : [] };
}
function load() {
  if (DEMO) return demo(DEMO);
  try { const r = localStorage.getItem(KEY); if (r) return merge(JSON.parse(r)); } catch (e) { /* يبدأ من جديد */ }
  return defaults();
}
function save() {
  if (DEMO) return;
  try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('تعذّر الحفظ في المتصفح، خذي نسخة احتياطية الآن'); }
}
let S;
const U = { tab: 'home', bTab: 'week', ws: weekStart(todayD()), month: new Date(todayD().getFullYear(), todayD().getMonth(), 1), sel: ymd(todayD()), filter: 'upcoming', step: 0, onb: null };

/* ---------- حسابات الحجز ---------- */
const rem = b => Math.max(0, (+b.price || 0) - (+b.paid || 0));
const pay = b => { const p = +b.price || 0, x = +b.paid || 0; if (p > 0 && x >= p) return ['full', 'مسدّد']; if (x > 0) return ['part', 'عربون']; return ['none', 'لم يُسدَّد']; };
const active = b => b.status !== 'cancelled';
const startDT = b => { const d = pd(b.date); const [h, m] = b.time.split(':').map(Number); d.setHours(h, m, 0, 0); return d; };
const fobj = () => FIELDS[(S.profile && S.profile.field) || 'hair'];

function waNum(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = '966' + d.slice(1);
  else if (d.length === 9 && d.startsWith('5')) d = '966' + d;
  return d;
}
function calUrl(b) {
  const s = startDT(b), e = new Date(s.getTime() + (+b.duration || 60) * 60000);
  const f = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
  return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(`${b.service} - ${b.name}`) +
    '&dates=' + f(s) + '/' + f(e) + '&details=' + encodeURIComponent(`جوال: ${b.phone}\nالسعر: ${b.price}\nالمدفوع: ${b.paid}`) +
    (b.address ? '&location=' + encodeURIComponent(b.address) : '');
}
function fillTpl(t, b) {
  const dt = pd(b.date);
  const v = { name: b.name, service: b.service, day: DAYS[dt.getDay()], date: `${dt.getDate()} ${MONTHS[dt.getMonth()]}`, time: fmtT(b.time), price: money(b.price), paid: money(b.paid), remaining: money(rem(b)), depAmt: money(Math.round((+b.price || 0) * S.settings.depositPct / 100)), me: S.profile.name };
  return t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
}

/* ---------- تنبيهات ---------- */
function alerts() {
  const sa = subAlert(), out = sa ? [sa] : [], now = new Date(), t0 = todayD(), td = ymd(t0), tom = ymd(addD(t0, 1));
  const bs = S.bookings.filter(active);
  bs.filter(b => b.date === td && b.status !== 'done').sort(byT).forEach(b => {
    const m = (startDT(b) - now) / 60000;
    if (m > 0 && m <= 180) out.push({ k: 'bell', t: `حجز ${b.name} بعد ${durTxt(m)}`, id: b.id });
  });
  bs.filter(b => b.date === tom).sort(byT).forEach(b => out.push({ k: 'calendar', t: `بكرة: ${b.name} الساعة ${fmtT(b.time)}` + (pay(b)[0] === 'none' ? ' (بدون عربون)' : ''), id: b.id }));
  const late = bs.filter(b => b.date < td && rem(b) > 0 && b.status !== 'cancelled' && (+b.price) > 0);
  if (late.length) out.push({ k: 'wallet', t: `${cnt(late.length)} عليها مبلغ متبقي`.replace('حجز واحد عليها', 'حجز واحد عليه'), go: 'late' });
  const days = { week: 7, month: 30 }[S.settings.backup];
  if (days && S.bookings.length && (Date.now() - (S.settings.lastBackup || 0)) > days * 864e5) out.push({ k: 'download', t: 'حان وقت النسخة الاحتياطية', go: 'backup' });
  if (t0.getDate() <= 5) { const p = new Date(t0.getFullYear(), t0.getMonth() - 1, 1); if (monthOf(ymd(p).slice(0, 7)).length) out.push({ k: 'chart', t: `ملخص ${MONTHS[p.getMonth()]} جاهز، شوفي حصادك`, go: 'sumPrev' }); }
  return out.slice(0, 5);
}

/* ---------- العرض العام ---------- */
function render() {
  document.documentElement.dataset.theme = BRAND ? BRAND.theme : (S.profile ? S.profile.field : (U.onb && U.onb.field)) || 'hair';
  skin();
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--pri').trim() || '#8E5A52';
  const app = $('#app');
  if (!S.profile) { app.innerHTML = vOnb(); return; }
  app.innerHTML = `<main class="${U.anim ? 'in' : ''}">${({ home: vHome, bookings: vBook, customers: vCust, more: vMore })[U.tab]()}</main>${nav()}`; U.anim = false;
}
function nav() {
  const it = (k, i, l) => `<button class="ni ${U.tab === k ? 'on' : ''}" data-a="tab" data-k="${k}">${ic(i)}<span>${l}</span></button>`;
  return `<nav class="nav">${it('home', 'home', 'الرئيسية')}${it('bookings', 'calendar', 'الحجوزات')}<button class="fab" data-a="add" aria-label="حجز جديد">${ic('plus')}</button>${it('customers', 'users', 'العميلات')}${it('more', 'menu', 'المزيد')}</nav>`;
}
function empty(msg) { const k = S.profile && S.profile.field, big = BRAND ? hs(hash(msg)) : { hair: 'hair-wide.webp', makeup: 'makeup-wide.webp', ads: 'pr-wide.webp' }[k]; return `<div class="empty">${big ? `<img class="hero-art" src="${icn(big)}" alt="">` : tl(fobj().tools[0])}<p>${msg}</p></div>`; }
function bcard(b, showDate) {
  const [k, l] = pay(b), t = fmtT(b.time).split(' ');
  return `<button class="bc ${b.status === 'cancelled' ? 'x' : ''}" data-a="open" data-id="${b.id}"><div class="tm"><b>${t[0]}</b><small>${t[1]}</small></div>${gico(b.service, 'bi')}<div class="mid"><strong>${esc(b.name)}</strong><span>${esc(b.service)}${showDate ? ' · ' + shortD(b.date) : ''}</span></div><div class="end">${(+b.price > 0) ? `<span class="pill ${k}">${l}</span>` : ''}${b.status !== 'confirmed' ? `<span class="pill st">${ST[b.status]}</span>` : ''}</div></button>`;
}
function dots(n) { return `<i class="dots">${'<u></u>'.repeat(Math.min(n, 3))}</i>`; }

/* ---------- الرئيسية ---------- */
function hero() {
  const now = new Date(), b = S.bookings.filter(x => active(x) && x.status !== 'done' && startDT(x) > now).sort(byT)[0];
  if (!b) return '';
  const m = (startDT(b) - now) / 60000, d = Math.round((pd(b.date) - todayD()) / 864e5);
  const u = m < 60 ? [Math.max(1, Math.round(m)), 'دقيقة'] : (d === 0 ? [Math.round(m / 60), (h => h >= 3 && h <= 10 ? 'ساعات' : 'ساعة')(Math.round(m / 60))] : (d === 1 ? ['بكرة', ''] : [d, 'يوم']));
  return `<button class="hero" ${BRAND ? `style="--hs:url(${hs(Math.floor(todayD().getTime() / 864e5))})"` : ''} data-a="open" data-id="${b.id}"><div class="hl"><small>الحجز القادم</small><strong>${esc(b.name)}</strong><span>${esc(b.service)}</span><span>${fmtD(pd(b.date))} · ${fmtT(b.time)}</span></div><div class="hr"><b>${u[0]}</b>${u[1] ? `<small>${u[1]}</small>` : ''}</div></button>`;
}
function vHome() {
  const t0 = todayD(), t = ymd(t0), f = fobj();
  const td = S.bookings.filter(b => b.date === t && active(b)).sort(byT);
  const al = alerts(), ws = weekStart(t0);
  let strip = '';
  for (let i = 0; i < 7; i++) {
    const d = addD(ws, i), k = ymd(d), n = S.bookings.filter(b => b.date === k && active(b)).length;
    strip += `<button class="wd ${k === t ? 'on' : ''}" data-a="goDay" data-d="${k}" aria-label="${fmtD(d)}"><small>${DSHORT[d.getDay()]}</small><b>${d.getDate()}</b>${dots(n)}</button>`;
  }
  const ms = t.slice(0, 7), mb = S.bookings.filter(b => b.date.startsWith(ms) && active(b));
  const got = mb.reduce((s, b) => s + (+b.paid || 0), 0), left = mb.reduce((s, b) => s + rem(b), 0);
  const stand = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone;
  const tip = (!stand && !S.settings.tipHidden) ? `<div class="tip">${ic('device')}<span>أضيفي حجوزاتي لشاشة الجوال</span><button data-a="tipHow">كيف؟</button><button data-a="tipX" aria-label="إخفاء">${ic('x')}</button></div>` : '';
  const alh = al.length ? `<div class="als">${al.map(a => `<button class="al" data-a="${a.id ? 'open' : a.go}" data-id="${a.id || ''}">${ic(a.k)}<span>${esc(a.t)}</span></button>`).join('')}</div>` : '';
  return `<header class="hd"><div><div class="hi">${new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير'} يا ${esc(first(S.profile.name))}</div><div class="sub">${fmtD(t0)}. ${dayLine()}</div></div><div class="deco">${f.tools.slice(0, 2).map(x => tl(x)).join('')}</div>${logoImg()}</header>${hero()}${tip}${alh}
  <h2 class="sec">حجوزات اليوم</h2>${td.length ? timeline(td) : empty('يومك فاضي، وقت الراحة')}
  <h2 class="sec">هدف الشهر</h2>${goalCard()}${homeWorks()}
  <h2 class="sec">هذا الأسبوع</h2><div class="wk">${strip}</div>
  <div class="sech"><h2 class="sec">${MONTHS[t0.getMonth()]}</h2><button data-a="summary">ملخص الشهر</button></div><div class="stats"><div><b>${mb.length}</b><span>${mb.length > 2 && mb.length < 11 ? 'حجوزات' : 'حجز'}</span></div><div><b>${num(got)}</b><span>مستلم</span></div><div><b>${num(left)}</b><span>متبقي</span></div></div>`;
}

/* ---------- الحجوزات ---------- */
function vBook() {
  const seg = `<div class="seg">${[['week', 'أسبوع'], ['month', 'شهر'], ['list', 'قائمة']].map(([k, l]) => `<button class="${U.bTab === k ? 'on' : ''}" data-a="bt" data-k="${k}">${l}</button>`).join('')}</div>`;
  return `${pgH('الحجوزات', HS[U.bTab])}${seg}${({ week: vWeek, month: vMonth, list: vList })[U.bTab]()}`;
}
function rangeLbl(ws) { const e = addD(ws, 6); return ws.getMonth() === e.getMonth() ? `${ws.getDate()} – ${e.getDate()} ${MONTHS[e.getMonth()]}` : `${ws.getDate()} ${MONTHS[ws.getMonth()]} – ${e.getDate()} ${MONTHS[e.getMonth()]}`; }
function vWeek() {
  let h = `<div class="nv"><button data-a="wn" data-n="-1" aria-label="الأسبوع السابق">${ic('arrow')}</button><b>${rangeLbl(U.ws)}</b><button data-a="wn" data-n="1" aria-label="الأسبوع التالي">${ic('arrow', 'fl')}</button></div>`;
  for (let i = 0; i < 7; i++) {
    const d = addD(U.ws, i), k = ymd(d), l = S.bookings.filter(b => b.date === k).sort(byT);
    h += `<div class="dy ${k === U.sel ? 'sel' : ''}"><div class="dh"><b>${DAYS[d.getDay()]} ${d.getDate()}</b><small>${l.length ? cnt(l.length) : 'لا حجوزات'}</small></div>${l.map(b => bcard(b)).join('')}</div>`;
  }
  return h;
}
function vMonth() {
  const m = U.month, y = m.getFullYear(), mo = m.getMonth();
  const lead = (new Date(y, mo, 1).getDay() + 1) % 7, dim = new Date(y, mo + 1, 0).getDate(), t = ymd(todayD());
  let g = ORDER.map(i => `<div class="mh">${DSHORT[i]}</div>`).join('') + '<div class="mc e"></div>'.repeat(lead);
  for (let d = 1; d <= dim; d++) {
    const k = `${y}-${pad(mo + 1)}-${pad(d)}`, n = S.bookings.filter(b => b.date === k && active(b)).length;
    g += `<button class="mc ${k === t ? 't' : ''} ${k === U.sel ? 'sel' : ''}" data-a="pick" data-d="${k}" aria-label="${d} ${MONTHS[mo]}"><b>${d}</b>${dots(n)}</button>`;
  }
  const l = S.bookings.filter(b => b.date === U.sel).sort(byT);
  return `<div class="nv"><button data-a="mn" data-n="-1" aria-label="الشهر السابق">${ic('arrow')}</button><b>${MONTHS[mo]} ${y}</b><button data-a="mn" data-n="1" aria-label="الشهر التالي">${ic('arrow', 'fl')}</button></div><div class="mg">${g}</div>
  <h2 class="sec">${fmtD(pd(U.sel))}</h2>${l.length ? l.map(b => bcard(b)).join('') : empty('ما في حجوزات في هذا اليوم')}<button class="btn pri" data-a="addOn" data-d="${U.sel}">${ic('plus')} حجز في هذا اليوم</button>`;
}
function vList() {
  const t = ymd(todayD()), F = U.filter;
  let l = S.bookings.slice();
  if (F === 'upcoming') l = l.filter(b => b.date >= t && active(b)).sort(byT);
  else if (F === 'late') l = l.filter(b => rem(b) > 0 && active(b) && +b.price > 0).sort(byT);
  else l = l.sort((a, b) => byT(b, a));
  const chips = `<div class="chips" style="margin-bottom:10px">${[['upcoming', 'القادمة'], ['late', 'عليها متبقي'], ['all', 'الكل']].map(([k, n]) => `<button class="ch ${F === k ? 'on' : ''}" data-a="flt" data-k="${k}">${n}</button>`).join('')}</div>`;
  let h = '', last = '';
  l.forEach(b => { if (b.date !== last) { last = b.date; h += `<h2 class="sec">${fmtD(pd(b.date))}</h2>`; } h += bcard(b); });
  return chips + (h || empty('ما في حجوزات هنا'));
}

/* ---------- العميلات ---------- */
function customers() {
  const m = new Map(), t = ymd(todayD());
  S.bookings.slice().sort(byT).forEach(b => {
    const k = waNum(b.phone) || b.name, c = m.get(k) || { key: k, list: [] };
    c.list.push(b); c.name = b.name; c.phone = b.phone; m.set(k, c);
  });
  return [...m.values()].map(c => ({ ...c, visits: c.list.filter(b => b.status === 'done' || (b.date < t && active(b))).length, total: c.list.filter(active).reduce((s, b) => s + (+b.paid || 0), 0), last: c.list[c.list.length - 1].date })).sort((a, b) => b.last.localeCompare(a.last));
}
function vCust() {
  const l = customers();
  return `${pgH('العميلات', HS.customers)}${l.length ? `<label class="fld srch"><input type="search" placeholder="ابحثي بالاسم أو الرقم" data-filter=".mrow" aria-label="بحث"></label>` : ''}` +
    (l.length ? l.map(c => `<button class="mrow" data-a="cust" data-k="${encodeURIComponent(c.key)}" data-t="${esc(c.name + ' ' + c.phone)}"><span class="av">${esc(first(c.name).charAt(0))}</span><span><b>${esc(c.name)}</b><br><small>${cnt(c.list.length)} · آخر حجز ${shortD(c.last)}</small></span><small>${num(c.total)} ${S.settings.currency}</small></button>`).join('') : empty('ما في عميلات بعد، تظهر هنا مع أول حجز'));
}

/* ---------- المزيد ---------- */
function vMore() {
  const row = (a, i, t, s) => `<button class="mrow" data-a="${a}">${ic(i)}<span><b>${t}</b><br><small>${s}</small></span>${ic('arrow', 'fl')}</button>`;
  return `${pgH('المزيد', HS.more)}${BRAND ? '' : row('sub', 'card', 'اشتراكي', subFree() || !S.sub ? 'الباقات وكود التفعيل' : subLeft() > 0 ? `باقي لك ${daysTxt(subLeft())}` : 'انتهى، جددي اشتراكك')}${row('album', 'camera', 'ألبوم أعمالي', 'صور قبل وبعد لشغلك')}${row('summary', 'chart', 'ملخص الشهر', BRAND ? 'حجوزاتك ودخلك وأكثر يوم مزدحم' : 'حجوزاتك ودخلك وأكثر خدمة انطلبت')}${row('goal', 'target', 'هدف الشهر', 'كم حجز ودك توصلين له')}${row('archive', 'archive', 'الأرشيف', 'حجوزات الأشهر السابقة')}${row('settings', 'gear', 'الإعدادات', 'الخدمات والأسعار والدوام والعربون')}${row('backup', 'download', 'نسخة احتياطية واسترجاع', 'احفظي حجوزاتك أو أرجعيها')}${row('tipHow', 'device', 'أضيفيها لشاشة الجوال', 'عشان تفتح مثل التطبيق')}`;
}

/* ---------- الطبقات: صفحات كاملة ---------- */
const OV = [];
function push(o) { OV.push(o); drawOv(); const el = $('#layer .ov'); if (el) el.classList.add('in'); history.pushState({ n: OV.length }, ''); }
function drawOv(keep) {
  const top = OV[OV.length - 1], was = keep && $('#layer .ov') ? $('#layer .ov').scrollTop : 0;
  $('#layer').innerHTML = top ? `<div class="ov">${top.html()}</div>` : '';
  document.body.classList.toggle('lock', !!top);
  if (top) { if (top.init) top.init(); $('#layer .ov').scrollTop = was; } else render();
}
function back() { if (OV.length) { if (history.state && history.state.n) history.back(); else { OV.pop(); drawOv(); } } }
window.addEventListener('popstate', () => { if (OV.length) { OV.pop(); drawOv(); } });
function topBar(title, extra = '') { return `<div class="top"><button data-a="back" aria-label="رجوع">${ic('arrow')}</button><h2>${title}</h2>${extra}</div>`; }

/* ---------- نوافذ سفلية ---------- */
function sheet(html, init) {
  $('#sheet').innerHTML = `<div class="bk" data-a="bk"><div class="sh" role="dialog" aria-modal="true">${html}</div></div>`;
  if (init) init();
}
function closeSheet() { $('#sheet').innerHTML = ''; }
function ask(msg, okText, fn, bad) {
  sheet(`<h3>${msg}</h3><div class="grid2"><button class="btn ${bad ? 'bad' : 'pri'}" id="ask-ok">${okText}</button><button class="btn" data-a="closeSheet">تراجع</button></div>`);
  $('#ask-ok').onclick = () => { closeSheet(); fn(); };
}
let tt;
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 2400); }

/* ---------- نموذج الحجز ---------- */
function openForm(id, pre) {
  const b = id ? S.bookings.find(x => x.id === id) : null;
  push({ html: () => formHtml(b, b || pre || {}), init: () => formInit(b) });
}
function formHtml(b, v) {
  const f = fobj(), ex = v.extra || {}, place = v.place || 'me', one = S.settings.services.length === 1 && !b ? S.settings.services[0] : null;
  if (one && !v.service) v = { ...v, service: one.name, price: v.price ?? (+one.price || '') };
  const svc = S.settings.services.map(s => `<button type="button" class="ch" data-a="fsvc" data-n="${esc(s.name)}" data-p="${s.price}">${gico(s.name, 'ci')}${esc(s.name)}</button>`).join('');
  return `${topBar(b ? 'تعديل الحجز' : 'حجز جديد')}<div class="pad" id="form">${strip(HS.form, b ? 'عدّلي اللي تبين' : 'موعد جديد، بالتوفيق')}
  <label class="fld"><span>اسم العميلة</span><input id="f-name" value="${esc(v.name)}" autocomplete="off"></label>
  <label class="fld"><span>رقم الجوال</span><input id="f-phone" type="tel" inputmode="tel" placeholder="05xxxxxxxx" value="${esc(v.phone)}"></label>
  <div class="fld"><span>الخدمة</span><div class="chips" style="margin-bottom:6px">${svc}</div><input id="f-service" placeholder="اكتبي الخدمة أو اختاريها" value="${esc(v.service)}"></div>
  <div class="fld"><span>اليوم</span><div class="chips" style="margin-bottom:6px"><button type="button" class="ch" data-a="fdate" data-n="0">اليوم</button><button type="button" class="ch" data-a="fdate" data-n="1">بكرة</button></div><input id="f-date" type="date" value="${esc(v.date || ymd(todayD()))}"></div>
  <label class="fld"><span>الوقت</span><input id="f-time" type="time" value="${esc(v.time || '')}"></label>
  <div id="conf"></div>
  <div class="two"><label class="fld"><span>السعر (${S.settings.currency})</span><input id="f-price" type="number" inputmode="decimal" min="0" value="${v.price ?? ''}"></label>
  <label class="fld"><span>المدفوع / العربون</span><input id="f-paid" type="number" inputmode="decimal" min="0" value="${v.paid ?? ''}"></label></div>
  <div class="chips" style="margin-bottom:6px">${S.settings.depositPct > 0 ? `<button type="button" class="ch" data-a="fdep">عربون ${S.settings.depositPct}%</button>` : ''}<button type="button" class="ch" data-a="ffull">مسدّد بالكامل</button></div>
  <div class="sub" id="f-rem" style="margin-bottom:10px"></div>
  <details class="more"><summary>تفاصيل أكثر</summary>
   <label class="fld"><span>رقم واتساب (إذا يختلف عن الجوال)</span><input id="f-wa" type="tel" value="${esc(v.wa)}"></label>
   <div class="two"><label class="fld"><span>المدة</span><select id="f-dur">${[30, 60, 90, 120, 180, 240].map(m => `<option value="${m}" ${(+v.duration || 60) === m ? 'selected' : ''}>${m >= 60 ? (m / 60) + ' ساعة' : m + ' دقيقة'}</option>`).join('')}</select></label>
   <label class="fld"><span>الحالة</span><select id="f-status">${Object.entries(ST).map(([k, n]) => `<option value="${k}" ${(v.status || 'confirmed') === k ? 'selected' : ''}>${n}</option>`).join('')}</select></label></div>
   <div class="fld"><span>المكان</span><div class="chips" style="margin-bottom:6px"><button type="button" class="ch ${place === 'me' ? 'on' : ''}" data-a="fplace" data-v="me">عندي</button><button type="button" class="ch ${place === 'client' ? 'on' : ''}" data-a="fplace" data-v="client">عند العميلة</button></div><input id="f-address" placeholder="العنوان أو الموقع (اختياري)" value="${esc(v.address)}"></div>
   <input type="hidden" id="f-place" value="${place}">
   <label class="fld"><span>عدد الأشخاص</span><input id="f-people" type="number" min="1" value="${v.people || 1}"></label>
   <label class="fld"><span>طريقة الدفع</span><input id="f-method" placeholder="تحويل، كاش..." value="${esc(v.method)}"></label>
   ${f.extra.map(([k, n]) => `<label class="fld"><span>${n}</span><input data-ex="${k}" value="${esc(ex[k])}"></label>`).join('')}
   <label class="fld"><span>ملاحظات</span><textarea id="f-notes">${esc(v.notes)}</textarea></label>
  </details>
  <div class="err" id="f-err" role="alert"></div>
  <button class="btn pri" data-a="saveForm" data-id="${b ? b.id : ''}">${ic('check')} حفظ الحجز</button></div>`;
}
function formInit() {
  const upd = () => { const p = +$('#f-price').value || 0, x = +$('#f-paid').value || 0; $('#f-rem').textContent = p > 0 ? `المتبقي: ${money(Math.max(0, p - x))}` : ''; };
  const conf = () => {
    const d = $('#f-date').value, t = $('#f-time').value, du = +$('#f-dur').value || 60, id = ($('[data-a=saveForm]') || {}).dataset ? $('[data-a=saveForm]').dataset.id : '';
    const el = $('#conf'); el.innerHTML = '';
    if (!d || !t) return;
    const s = new Date(`${d}T${t}`), e = new Date(s.getTime() + du * 60000);
    const hit = S.bookings.find(b => b.id !== id && active(b) && b.date === d && (() => { const bs = startDT(b), be = new Date(bs.getTime() + (+b.duration || 60) * 60000); return s < be && bs < e; })());
    if (hit) el.innerHTML = `<div class="warnb">عندك حجز ثاني قريب من هذا الوقت: ${esc(hit.name)} الساعة ${fmtT(hit.time)}</div>`;
  };
  ['#f-price', '#f-paid'].forEach(s => $(s).addEventListener('input', upd));
  ['#f-date', '#f-time', '#f-dur'].forEach(s => $(s).addEventListener('input', conf));
  upd(); conf();
}
function saveForm(id) {
  const g = s => $(s).value.trim();
  const req = [['#f-name', 'اكتبي اسم العميلة'], ['#f-phone', 'اكتبي رقم الجوال'], ['#f-service', 'اختاري الخدمة'], ['#f-date', 'اختاري اليوم'], ['#f-time', 'اختاري الوقت'], ['#f-price', 'اكتبي السعر']];
  for (const [s, m] of req) if (!g(s)) { $('#f-err').textContent = m; $(s).focus(); return; }
  const extra = {}; $$('[data-ex]').forEach(e => { if (e.value.trim()) extra[e.dataset.ex] = e.value.trim(); });
  const price = +g('#f-price') || 0, paid = +g('#f-paid') || 0;
  const data = { name: g('#f-name'), phone: g('#f-phone'), wa: g('#f-wa'), service: g('#f-service'), date: g('#f-date'), time: g('#f-time'), duration: +g('#f-dur') || 60, price, paid, method: g('#f-method'), status: g('#f-status'), place: g('#f-place'), address: g('#f-address'), people: +g('#f-people') || 1, notes: g('#f-notes'), extra };
  let fx = null;
  if (id) { const o = S.bookings.find(b => b.id === id), wasFull = pay(o)[0] === 'full', wasDone = o.status === 'done'; Object.assign(o, data); if (!wasDone && o.status === 'done') fx = () => partyDone(o); else if (!wasFull && pay(o)[0] === 'full') fx = () => partyPaid(o); toast('تم تعديل الحجز'); }
  else { const n = { id: uid(), created: Date.now(), ...data }; S.bookings.push(n); fx = () => afterAdd(n); toast('تم حفظ الحجز'); }
  save(); back(); if (fx) fx();
}

/* ---------- صفحة الحجز ---------- */
function openDetail(id) { push({ html: () => detailHtml(S.bookings.find(b => b.id === id)), id }); }
function detailHtml(b) {
  if (!b) return topBar('الحجز') + '<div class="pad">الحجز غير موجود</div>';
  const [k, l] = pay(b), pc = +b.price > 0 ? Math.min(100, Math.round((+b.paid || 0) / (+b.price) * 100)) : 0;
  const ex = fobj().extra.filter(([key]) => b.extra && b.extra[key]);
  return `${topBar('تفاصيل الحجز', `<button data-a="edit" data-id="${b.id}" aria-label="تعديل">${ic('edit')}</button>`)}<div class="pad">
  <div class="phd"><span class="av">${esc(first(b.name).charAt(0))}</span><div><b style="font-size:1.15rem">${esc(b.name)}</b><div class="sub">${esc(b.service)}${b.people > 1 ? ' · ' + b.people + ' أشخاص' : ''}</div></div>${pa(hash(b.id))}${gico(b.service, 'di')}</div>
  <div class="card"><div class="kv"><span>${ic('calendar')} الموعد</span><b>${fmtD(pd(b.date))} · ${fmtT(b.time)}</b></div>
  <div class="kv"><span>${ic('pin')} المكان</span><b>${b.place === 'client' ? 'عند العميلة' : 'عندي'}${b.address ? ' · ' + esc(b.address) : ''}</b></div>
  <div class="kv"><span>${ic('clock')} الحالة</span><b>${ST[b.status]}</b></div></div>
  <div class="card"><div class="kv"><span>السداد</span><span class="pill ${k}">${l}</span></div>
  <div class="bar ${k === 'full' ? 'f' : ''}"><i style="width:${pc}%"></i></div>
  <div class="kv"><span>الإجمالي</span><b>${money(b.price)}</b></div><div class="kv"><span>المدفوع</span><b>${money(b.paid)}</b></div><div class="kv"><span>المتبقي</span><b>${money(rem(b))}</b></div>
  ${b.method ? `<div class="kv"><span>طريقة الدفع</span><b>${esc(b.method)}</b></div>` : ''}
  ${rem(b) > 0 ? `<button class="btn pri" style="margin-top:8px" data-a="addPay" data-id="${b.id}">${ic('wallet')} سجّلي دفعة</button>` : ''}</div>
  ${ex.length || b.notes ? `<div class="card">${ex.map(([key, n]) => `<div class="kv"><span>${n}</span><b>${esc(b.extra[key])}</b></div>`).join('')}${b.notes ? `<div class="kv"><span>ملاحظات</span><b>${esc(b.notes)}</b></div>` : ''}</div>` : ''}
  <div class="grid2" style="margin-bottom:8px"><button class="btn wa" data-a="wa" data-id="${b.id}">${ic('chat')} واتساب</button><a class="btn" href="tel:${esc(b.phone)}" style="text-decoration:none">${ic('phone')} اتصال</a><button class="btn" data-a="card" data-id="${b.id}">${ic('card')} بطاقة الموعد</button>
  <a class="btn" href="${esc(calUrl(b))}" target="_blank" rel="noopener" style="text-decoration:none">${ic('calendar')} للتقويم</a></div>
  <div class="sub" style="margin:10px 0 4px">تغيير الحالة</div>
  <div class="chips" style="margin-bottom:14px">${['confirmed', 'done', 'postponed', 'cancelled'].map(s => `<button class="ch ${b.status === s ? 'on' : ''}" data-a="setSt" data-id="${b.id}" data-s="${s}">${ST[s]}</button>`).join('')}</div>
  <button class="btn bad" data-a="del" data-id="${b.id}">${ic('trash')} حذف الحجز</button></div>`;
}
function openPay(id) {
  const b = S.bookings.find(x => x.id === id);
  sheet(`<h3>تسجيل دفعة</h3><div class="sub" style="margin-bottom:8px">المتبقي ${money(rem(b))}</div><label class="fld"><span>المبلغ (${S.settings.currency})</span><input id="p-amt" type="number" inputmode="decimal" min="0"></label>
  <div class="chips" style="margin-bottom:10px"><button class="ch" data-a="payAll" data-v="${rem(b)}">المتبقي كامل</button></div><div class="err" id="p-err"></div>
  <button class="btn pri" data-a="savePay" data-id="${id}">حفظ الدفعة</button>`);
}

/* ---------- واتساب ---------- */
function openWA(id, preset) {
  const b = S.bookings.find(x => x.id === id);
  const sug = preset || (pay(b)[0] === 'none' ? 'askdep' : (rem(b) > 0 ? 'payrem' : 'apptrem'));
  sheet(`<h3>اختاري رسالة</h3><div class="chips" style="margin-bottom:10px">${TPL.map(([k, n]) => `<button class="ch ${k === sug ? 'on' : ''}" data-a="tpl" data-k="${k}" data-id="${id}">${n}</button>`).join('')}</div>
  <label class="fld"><span>نص الرسالة (تقدرين تعدّلين عليه)</span><textarea id="wa-text" style="min-height:150px"></textarea></label>
  <a class="btn wa" id="wa-go" target="_blank" rel="noopener" style="text-decoration:none">${ic('chat')} فتح الواتساب</a>`, () => setTpl(id, sug));
}
function setTpl(id, k) {
  const b = S.bookings.find(x => x.id === id), t = TPL.find(x => x[0] === k);
  $('#wa-text').value = fillTpl(t[2], b);
  const go = () => { $('#wa-go').href = `https://wa.me/${waNum(b.wa || b.phone)}?text=${encodeURIComponent($('#wa-text').value)}`; };
  $('#wa-text').oninput = go; go();
  $$('[data-a=tpl]').forEach(c => c.classList.toggle('on', c.dataset.k === k));
}

/* ---------- العميلة والأرشيف والإعدادات ---------- */
function openCust(key) {
  const c = customers().find(x => x.key === key); if (!c) return;
  const last = c.list[c.list.length - 1];
  push({ html: () => `${topBar(esc(c.name))}<div class="pad">${strip(HS.cust, 'سجل حجوزاتها معك')}<div class="stats" style="margin-bottom:12px"><div><b>${c.list.length}</b><span>${c.list.length > 2 && c.list.length < 11 ? 'حجوزات' : 'حجز'}</span></div><div><b>${c.visits}</b><span>زيارة</span></div><div><b>${num(c.total)}</b><span>مدفوع</span></div></div>
  <div class="grid2" style="margin-bottom:12px"><button class="btn pri" data-a="again" data-k="${encodeURIComponent(key)}">${ic('plus')} حجز جديد</button><a class="btn wa" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${waNum(last.wa || c.phone)}">${ic('chat')} واتساب</a></div>
  ${c.list.slice().reverse().map(b => bcard(b, true)).join('')}</div>` });
}
function openArchive() {
  const cur = ymd(todayD()).slice(0, 7), m = {};
  S.bookings.filter(b => b.date.slice(0, 7) < cur).forEach(b => (m[b.date.slice(0, 7)] = m[b.date.slice(0, 7)] || []).push(b));
  const ks = Object.keys(m).sort().reverse();
  push({ html: () => `${topBar('الأرشيف')}<div class="pad">${strip(HS.archive, 'كل أشهرك السابقة')}${ks.length ? `<label class="fld srch"><input type="search" placeholder="ابحثي باسم العميلة" data-filter=".bc,.mrow" aria-label="بحث"></label>` : ''}` +
    (ks.length ? ks.map(k => { const l = m[k].filter(active), y = k.slice(0, 4), mo = +k.slice(5) - 1; return `<button class="mrow" data-a="month" data-k="${k}" data-t="${esc(m[k].map(b => b.name).join(' '))}">${ic('archive')}<span><b>${MONTHS[mo]} ${y}</b><br><small>${cnt(l.length)} · مستلم ${num(l.reduce((s, b) => s + (+b.paid || 0), 0))} ${S.settings.currency}</small></span>${ic('arrow', 'fl')}</button>`; }).join('') : empty('الأرشيف فاضي، تنحفظ فيه حجوزات الأشهر السابقة')) + '</div>' });
}
function openMonth(k) {
  const l = S.bookings.filter(b => b.date.startsWith(k)).sort((a, b) => byT(b, a)), mo = +k.slice(5) - 1;
  push({ html: () => `${topBar(`${MONTHS[mo]} ${k.slice(0, 4)}`)}<div class="pad">${strip(mo + 1, `حجوزات ${MONTHS[mo]}`)}<label class="fld srch"><input type="search" placeholder="ابحثي باسم العميلة" data-filter=".bc" aria-label="بحث"></label>${l.map(b => bcard(b, true).replace('<button ', `<button data-t="${esc(b.name + ' ' + b.service)}" `)).join('')}</div>` });
}
function openSettings() {
  push({ html: settingsHtml });
}
function settingsHtml() {
  const s = S.settings, p = S.profile;
  return `${topBar('الإعدادات')}<div class="pad">${strip(HS.settings, 'بياناتك وخدماتك ودوامك')}
  <h2 class="sec" style="margin-top:0">بياناتك</h2>
  <label class="fld"><span>الاسم</span><input data-set="pname" value="${esc(p.name)}"></label>
  <label class="fld"><span>الجوال</span><input data-set="pphone" type="tel" value="${esc(p.phone)}"></label>
  <label class="fld"><span>الإيميل (لإرسال نسخة من بياناتك)</span><input data-set="pemail" type="email" value="${esc(p.email)}"></label>
  <button class="btn" data-a="mailData">${ic('mail')} أرسلي بياناتي على بريدي</button>
  ${logoBox()}
  ${BRAND ? '' : `<h2 class="sec">المجال</h2><div class="chips">${Object.entries(FIELDS).map(([k, f]) => `<button class="ch ${p.field === k ? 'on' : ''}" data-a="chField" data-k="${k}">${f.label}</button>`).join('')}</div><h2 class="sec">لون التطبيق</h2>${clrRow(clrNow())}`}
  <h2 class="sec">الخدمات والأسعار</h2>${svcRows(s.services, 'set')}<button class="btn" data-a="addSvc" data-s="set">${ic('plus')} إضافة خدمة</button>
  <h2 class="sec">أيام الدوام وساعاته</h2><div class="dayc">${ORDER.map(i => `<button class="ch ${s.days.includes(i) ? 'on' : ''}" data-a="dayT" data-i="${i}">${DSHORT[i]}</button>`).join('')}</div>
  <div class="two" style="margin-top:8px"><label class="fld"><span>من</span><input type="time" data-set="from" value="${s.from}"></label><label class="fld"><span>إلى</span><input type="time" data-set="to" value="${s.to}"></label></div>
  <h2 class="sec">العربون الافتراضي</h2><div class="chips">${[0, 30, 50].map(n => `<button class="ch ${s.depositPct === n ? 'on' : ''}" data-a="dep" data-n="${n}">${n ? n + '%' : 'بدون'}</button>`).join('')}</div>
  <h2 class="sec">تذكير النسخة الاحتياطية</h2><div class="chips">${[['week', 'كل أسبوع'], ['month', 'كل شهر'], ['off', 'بدون']].map(([k, n]) => `<button class="ch ${s.backup === k ? 'on' : ''}" data-a="bkSet" data-k="${k}">${n}</button>`).join('')}</div>
  <label class="fld" style="margin-top:12px"><span>العملة</span><input data-set="currency" value="${esc(s.currency)}"></label></div>`;
}
function svcRows(arr, scope) {
  return arr.map((s, i) => `<div class="svr ${BRAND ? '' : 'ws'}">${BRAND ? '' : `<span>${gico(s.name, 'bi')}</span>`}<input data-sv="name" data-i="${i}" data-sc="${scope}" value="${esc(s.name)}" aria-label="اسم الخدمة"><input data-sv="price" data-i="${i}" data-sc="${scope}" type="number" inputmode="decimal" min="0" placeholder="السعر" value="${+s.price || ''}" aria-label="السعر"><button data-a="delSvc" data-i="${i}" data-s="${scope}" aria-label="حذف">${ic('trash')}</button></div>`).join('');
}

/* ---------- النسخ الاحتياطي ---------- */
function openBackup() {
  const last = S.settings.lastBackup ? new Date(S.settings.lastBackup) : null;
  sheet(`<h3>النسخة الاحتياطية</h3><div class="sub" style="margin-bottom:10px">${last ? 'آخر نسخة: ' + fmtD(last) : 'ما أخذتي نسخة بعد'}. الملف ينحفظ في جوالك، وتقدرين ترسلينه لنفسك على واتساب أو تحفظينه في درايف.</div>
  ${PH.thumb.size ? `<button class="btn pri" data-a="doBackup" data-ph="1" style="margin-bottom:8px">${ic('download')} نسخة مع الصور (${PH.thumb.size})</button><button class="btn" data-a="doBackup" style="margin-bottom:8px">${ic('download')} نسخة بدون الصور، أخف</button>` : `<button class="btn pri" data-a="doBackup" style="margin-bottom:8px">${ic('download')} تحميل نسخة احتياطية</button>`}
  <button class="btn" data-a="mailData" style="margin-bottom:8px">${ic('mail')} أرسلي بياناتي على بريدي</button>
  <label class="btn" style="cursor:pointer">${ic('upload')} استرجاع من ملف<input type="file" id="rs-file" accept=".json,.txt,application/json,text/plain" hidden></label>`,
    () => { $('#rs-file').onchange = e => restore(e.target.files[0]); });
}
async function doBackup(withPh) {
  const parts = [JSON.stringify({ app: 'hajozati', v: 1, exported: new Date().toISOString(), data: S }).slice(0, -1)];
  if (withPh && PH.thumb.size) {
    toast('نجهز النسخة مع الصور...');
    try {
      parts.push(',"photos":['); let c = 0;
      for (const [k, t] of PH.thumb) { const full = await phGet(k); if (full) parts.push((c++ ? ',' : '') + JSON.stringify([k, full, t])); }
      parts.push(']');
    } catch (e) { return toast('ما قدرت أجهز الصور، جربي النسخة بدون صور'); }
  }
  parts.push('}');
  const blob = new Blob(parts, { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hajozati-backup-${ymd(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  S.settings.lastBackup = Date.now(); save(); closeSheet(); toast('تم تجهيز النسخة الاحتياطية'); if (!OV.length) render();
}
function restore(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const o = JSON.parse(r.result);
      if (o.app !== 'hajozati' || !o.data || !Array.isArray(o.data.bookings)) throw 0;
      const ph = (Array.isArray(o.photos) ? o.photos : []).filter(p => Array.isArray(p) && p.length === 3 && typeof p[0] === 'string' && [p[1], p[2]].every(x => typeof x === 'string' && x.startsWith('data:image/')));
      ask(`رح ترجع ${cnt(o.data.bookings.length)}${ph.length ? ` مع الصور (${ph.length})` : ''}، وتستبدل الحجوزات الحالية. نكمل؟`, 'استرجاع', async () => {
        const old = S.sub; S = merge(o.data); S.sub = subJoin(old, S.sub); save(); OV.length = 0; drawOv();
        try { for (const [k, f, t] of ph) await phPut(k, f, t); syncAlbum(); render(); toast('تم الاسترجاع'); } catch (e) { render(); toast('رجعت الحجوزات، لكن بعض الصور ما انحفظت'); }
      }, true);
    } catch (e) { toast('هذا الملف ما هو نسخة من حجوزاتي'); }
  };
  r.readAsText(file);
}
function installHow() {
  sheet(`<h3>أضيفيها لشاشة الجوال</h3><div class="card"><b>آيفون (سفاري)</b><br>اضغطي زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</div><div class="card"><b>أندرويد (كروم)</b><br>اضغطي النقاط الثلاث ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</div><button class="btn pri" data-a="closeSheet">تمام</button>`);
}

/* ---------- البداية: الترحيب وإعداد أول مرة ---------- */
function newOnb() { return { step: 0, name: BRAND ? BRAND.name : '', phone: '', email: '', field: 'hair', color: '', services: BRAND ? FIELDS.hair.services.map(([n, p]) => ({ id: uid(), name: n, price: p })) : [], days: [6, 0, 1, 2, 3, 4], from: '10:00', to: '21:00', dep: 30, backup: 'week', err: '' }; }
function band(k) {
  if (BRAND) { const st = U.onb.step, t = BRAND.tools; return `<div class="band">${tl(t[0])}<img class="pa" src="${hs({ 1: 7, 3: 2, 4: 3 }[st] || 1)}" alt="">${tl(t[st === 3 ? 1 : 2])}</div>`; }
  return `<div class="band">${FIELDS[k].tools.slice(0, 3).map(x => tl(x)).join('')}</div>`;
}
function vOnb() {
  const o = U.onb, f = FIELDS[o.field], st = o.step;
  const dots = `<div class="stp">${(BRAND ? [1, 3, 4] : [1, 2, 3, 4]).map(i => `<i class="${i === st ? 'a' : ''}"></i>`).join('')}</div>`;
  if (st === 0 && BRAND) return `<div class="onb bw"><img class="bl" src="${BRAND.logo}" alt="شعار ${BRAND.name}"><div class="phd2"><div class="logo">حجوزاتي</div><p class="sub">مواعيدك ومدفوعاتك ورسائل عميلاتك، في مكان واحد</p></div><div class="bt">${BRAND.tools.map(t => tl(t)).join('')}</div><button class="btn pri go" data-a="onbNext">ابدئي</button></div>`;
  if (st === 0) {
    const card = k => `<button class="pc ${k} ${o.field === k ? 'on' : ''}" data-a="onbField" data-k="${k}" aria-pressed="${o.field === k}"><img src="${icn(k + '-all.webp')}" alt=""><span>${FIELDS[k].label}</span></button>`;
    const chip = k => `<button class="pk ${o.field === k ? 'on' : ''}" data-a="onbField" data-k="${k}" aria-pressed="${o.field === k}">${FIELDS[k].tools.slice(0, 1).map(t => tl(t)).join('')}${FIELDS[k].label}</button>`;
    return `<div class="onb pick"><div class="phd"><div class="logo">حجوزاتي</div><p class="sub">مواعيدك ومدفوعاتك ورسائل عميلاتك، في مكان واحد</p></div><h1>وش مجال شغلك؟</h1><div class="big">${card('hair')}${card('makeup')}</div><div class="sm"><button class="pc pr ${o.field === 'ads' ? 'on' : ''}" data-a="onbField" data-k="ads" aria-pressed="${o.field === 'ads'}"><img src="${icn('pr-row.webp')}" alt=""><span>${FIELDS.ads.label}</span></button>${chip('other')}</div><h1>لون تطبيقك</h1>${clrRow(clrNow())}<button class="btn pri go" data-a="onbNext">ابدئي</button></div>`;
  }
  let body = '';
  if (st === 1) body = `<h1>عرّفينا عليك</h1><label class="fld"><span>الاسم</span><input data-o="name" value="${esc(o.name)}" autocomplete="name"></label><label class="fld"><span>رقم الجوال</span><input data-o="phone" type="tel" inputmode="tel" value="${esc(o.phone)}"></label><label class="fld"><span>الإيميل (اختياري)</span><input data-o="email" type="email" value="${esc(o.email)}"></label><div class="sub mailn">${ic('mail')}<span>الهدف من الإيميل: إذا طلبتِ إرسال بياناتك، نجهز لك نسخة منها ترسلينها على هذا البريد.</span></div>`;
  if (st === 2) { const cat = CATALOG[o.field], own = o.services.filter(s => !cat.includes(s.name)).map(s => s.name);
    body = `<h1>وش الخدمات اللي تسوينها؟</h1><div class="sub">اختاري شغلك أنتِ بس، وعليه نرتب لك الحجز وأقسام ألبوم أعمالك.</div><div class="svp">${[...cat, ...own].map(n => { const on = o.services.some(s => s.name === n); return `<button class="${on ? 'on' : ''}" data-a="onbSvc" data-n="${esc(n)}" aria-pressed="${on}">${sico(n)}<span>${esc(n)}</span>${on ? ic('check') : ''}</button>`; }).join('')}</div><div class="svn"><input id="s-new" placeholder="خدمة ثانية؟ اكتبيها" aria-label="خدمة ثانية"><button class="btn" data-a="onbSvcAdd">${ic('plus')} إضافة</button></div>`; }
  if (st === 3) body = `<h1>${BRAND ? 'خدماتك وأسعارها' : 'أسعار خدماتك'}</h1>${svcRows(o.services, 'onb')}<button class="btn" data-a="addSvc" data-s="onb">${ic('plus')} إضافة خدمة</button><div class="sub">${BRAND ? 'أضيفي كل خدمة تسوينها، وتقدرين' : 'تقدرين'} تغيّرينها بأي وقت.</div>`;
  if (st === 4) body = `<h1>دوامك والعربون</h1><div class="dayc">${ORDER.map(i => `<button class="ch ${o.days.includes(i) ? 'on' : ''}" data-a="onbDay" data-i="${i}">${DSHORT[i]}</button>`).join('')}</div><div class="two"><label class="fld"><span>من</span><input type="time" data-o="from" value="${o.from}"></label><label class="fld"><span>إلى</span><input type="time" data-o="to" value="${o.to}"></label></div>
  <h2 class="sec" style="margin-top:0">العربون الافتراضي</h2><div class="chips">${[0, 30, 50].map(n => `<button class="ch ${o.dep === n ? 'on' : ''}" data-a="onbDep" data-n="${n}">${n ? n + '%' : 'بدون'}</button>`).join('')}</div>
  <h2 class="sec">تذكير النسخة الاحتياطية</h2><div class="chips">${[['week', 'كل أسبوع'], ['month', 'كل شهر']].map(([k, n]) => `<button class="ch ${o.backup === k ? 'on' : ''}" data-a="onbBk" data-k="${k}">${n}</button>`).join('')}</div>`;
  return `<div class="onb">${band(o.field)}${dots}${body}<div class="err" role="alert">${esc(o.err)}</div><div class="grid2 go">${st > 0 ? '<button class="btn" data-a="onbBack">رجوع</button>' : '<span></span>'}<button class="btn pri" data-a="onbNext">${st === 4 ? 'ابدئي الاستخدام' : 'التالي'}</button></div></div>`;
}
function onbNext() {
  const o = U.onb;
  if (o.step === 1) { if (!o.name.trim()) { o.err = 'اكتبي اسمك'; return render(); } if (!o.phone.trim()) { o.err = 'اكتبي رقم جوالك'; return render(); } }
  if (o.step === 2) { const v = $('#s-new'); if (v && v.value.trim() && !o.services.some(s => s.name === v.value.trim())) o.services.push({ id: uid(), name: v.value.trim(), price: 0 }); if (!o.services.length) { o.err = 'اختاري خدمة وحدة على الأقل'; return render(); } }
  if (o.step === 3) { o.services = o.services.filter(s => s.name.trim()); if (!o.services.length) { o.err = 'أضيفي خدمة وحدة على الأقل'; return render(); } }
  o.err = '';
  if (o.step < 4) { o.step = BRAND && o.step === 1 ? 3 : o.step + 1; window.scrollTo(0, 0); return render(); }
  const col = clrNow(); S.profile = { name: o.name.trim(), phone: o.phone.trim(), email: o.email.trim(), field: o.field };
  Object.assign(S.settings, { color: col, services: o.services, days: o.days, from: o.from, to: o.to, depositPct: o.dep, backup: o.backup, lastBackup: Date.now() });
  save(); U.tab = 'home'; render(); toast('أهلًا فيك في حجوزاتي');
}

/* ---------- الأحداث ---------- */
const A = {
  tab: d => { U.anim = U.tab !== d.k; U.tab = d.k; window.scrollTo(0, 0); render(); },
  add: () => openForm(null, {}),
  addOn: d => openForm(null, { date: d.d }),
  open: d => openDetail(d.id),
  back: () => back(),
  goDay: d => { U.tab = 'bookings'; U.bTab = 'week'; U.sel = d.d; U.ws = weekStart(pd(d.d)); render(); },
  bt: d => { U.bTab = d.k; render(); },
  wn: d => { U.ws = addD(U.ws, 7 * +d.n); render(); },
  mn: d => { U.month = new Date(U.month.getFullYear(), U.month.getMonth() + +d.n, 1); render(); },
  pick: d => { U.sel = d.d; render(); },
  flt: d => { U.filter = d.k; render(); },
  late: () => { U.tab = 'bookings'; U.bTab = 'list'; U.filter = 'late'; render(); },
  tipHow: () => installHow(),
  tipX: () => { S.settings.tipHidden = true; save(); render(); },
  closeSheet: () => closeSheet(),
  bk: (d, e) => { if (e.target.classList.contains('bk')) closeSheet(); },
  cust: d => openCust(decodeURIComponent(d.k)),
  again: d => { const c = customers().find(x => x.key === decodeURIComponent(d.k)); openForm(null, { name: c.name, phone: c.phone }); },
  archive: () => openArchive(), month: d => openMonth(d.k),
  settings: () => openSettings(), backup: () => openBackup(), doBackup: d => doBackup(d.ph === '1'),
  /* نموذج الحجز */
  fsvc: d => { $('#f-service').value = d.n; if (!+$('#f-price').value) { $('#f-price').value = +d.p || ''; $('#f-price').dispatchEvent(new Event('input')); } },
  fdate: d => { $('#f-date').value = ymd(addD(todayD(), +d.n)); $('#f-date').dispatchEvent(new Event('input')); },
  fdep: () => { const p = +$('#f-price').value || 0; if (!p) { $('#f-err').textContent = 'اكتبي السعر أول'; return; } $('#f-err').textContent = ''; $('#f-paid').value = Math.round(p * S.settings.depositPct / 100); $('#f-paid').dispatchEvent(new Event('input')); },
  ffull: () => { const p = +$('#f-price').value || 0; if (!p) { $('#f-err').textContent = 'اكتبي السعر أول'; return; } $('#f-err').textContent = ''; $('#f-paid').value = p; $('#f-paid').dispatchEvent(new Event('input')); },
  fplace: d => { $('#f-place').value = d.v; $$('[data-a=fplace]').forEach(c => c.classList.toggle('on', c.dataset.v === d.v)); },
  saveForm: d => saveForm(d.id),
  edit: d => openForm(d.id),
  /* صفحة الحجز */
  addPay: d => openPay(d.id),
  payAll: d => { $('#p-amt').value = d.v; },
  savePay: d => {
    const v = +$('#p-amt').value; if (!(v > 0)) { $('#p-err').textContent = 'اكتبي مبلغ أكبر من صفر'; return; }
    const b = S.bookings.find(x => x.id === d.id); b.paid = (+b.paid || 0) + v; if (b.status === 'pending') b.status = 'confirmed';
    save(); closeSheet(); drawOv(true); if (pay(b)[0] === 'full') partyPaid(b); else toast('تم تسجيل الدفعة');
  },
  setSt: d => { const b = S.bookings.find(x => x.id === d.id), was = b.status; b.status = d.s; save(); drawOv(true); if (d.s === 'done') { if (was !== 'done') partyDone(b); return; } toast('تم تغيير الحالة'); if (d.s === 'postponed' || d.s === 'cancelled') openWA(d.id, d.s === 'postponed' ? 'postpone' : 'cancel'); },
  del: d => ask('تبين تحذفين هذا الحجز؟ ما ينرجع بعد الحذف.', 'احذفي', () => { S.bookings = S.bookings.filter(x => x.id !== d.id); save(); OV.length = 0; drawOv(); toast('تم الحذف'); }, true),
  wa: d => openWA(d.id),
  tpl: d => setTpl(d.id, d.k),
  /* الإعدادات */
  clr: d => { if (S.profile) { S.settings.color = d.k; save(); render(); drawOv(true); } else { U.onb.color = d.k; render(); } },
  chField: d => { S.profile.field = d.k; if (d.k === 'ads' && S.settings.color === 'brown') S.settings.color = 'orange'; document.documentElement.dataset.theme = d.k; save(); drawOv(true); },
  addSvc: d => { const arr = d.s === 'onb' ? U.onb.services : S.settings.services; arr.push({ id: uid(), name: '', price: 0 }); if (d.s === 'onb') render(); else { save(); drawOv(true); } },
  delSvc: d => { const arr = d.s === 'onb' ? U.onb.services : S.settings.services; arr.splice(+d.i, 1); if (d.s === 'onb') render(); else { save(); drawOv(true); } },
  dayT: d => { const a = S.settings.days, i = +d.i; S.settings.days = a.includes(i) ? a.filter(x => x !== i) : [...a, i]; save(); drawOv(true); },
  dep: d => { S.settings.depositPct = +d.n; save(); drawOv(true); },
  bkSet: d => { S.settings.backup = d.k; save(); drawOv(true); },
  /* الترحيب */
  onbNext: () => onbNext(),
  onbBack: () => { U.onb.step = BRAND && U.onb.step === 3 ? 1 : U.onb.step - 1; render(); },
  onbField: d => { const o = U.onb; o.field = d.k; o.services = []; render(); },
  onbSvc: d => { const o = U.onb, i = o.services.findIndex(s => s.name === d.n); if (i >= 0) o.services.splice(i, 1); else o.services.push({ id: uid(), name: d.n, price: 0 }); o.err = ''; render(); },
  onbSvcAdd: () => { const v = $('#s-new').value.trim(); if (!v) return; if (!U.onb.services.some(s => s.name === v)) U.onb.services.push({ id: uid(), name: v, price: 0 }); render(); },
  onbDay: d => { const o = U.onb, i = +d.i; o.days = o.days.includes(i) ? o.days.filter(x => x !== i) : [...o.days, i]; render(); },
  onbDep: d => { U.onb.dep = +d.n; render(); },
  onbBk: d => { U.onb.backup = d.k; render(); }
};
Object.assign(A, EXTRA);
document.addEventListener('click', e => {
  const el = e.target.closest('[data-a]'); if (!el) return;
  const fn = A[el.dataset.a]; if (fn) { if (el.tagName === 'A') return; fn(el.dataset, e); }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.dataset.o !== undefined) U.onb[t.dataset.o] = t.value;
  if (t.dataset.sv) { const arr = t.dataset.sc === 'onb' ? U.onb.services : S.settings.services; arr[+t.dataset.i][t.dataset.sv] = t.dataset.sv === 'price' ? (+t.value || 0) : t.value; if (t.dataset.sc !== 'onb') save(); }
  if (t.dataset.set) {
    const k = t.dataset.set, s = S.settings;
    if (k === 'pname') S.profile.name = t.value; else if (k === 'pphone') S.profile.phone = t.value; else if (k === 'pemail') S.profile.email = t.value; else s[k] = t.value;
    save();
  }
  if (t.dataset.filter) { const q = t.value.trim(); $$(t.dataset.filter, t.closest('.pad, main')).forEach(x => x.classList.toggle('hide', !!q && !(x.dataset.t || x.textContent).includes(q))); }
});

/* ---------- بيانات تجريبية للمعاينة فقط (?demo=hair أو makeup أو ads) ---------- */
function demo(f) {
  const d = defaults(), fk = FIELDS[f] ? f : 'hair', t = todayD();
  d.profile = { name: BRAND ? BRAND.name : { hair: 'سارة المطيري', makeup: 'ريم العتيبي', ads: 'نوف القحطاني', other: 'منى الدوسري' }[fk], phone: '0500000000', email: '', field: fk };
  d.settings.services = FIELDS[fk].services.map(([n, p]) => ({ id: uid(), name: n, price: p || 800 }));
  d.settings.lastBackup = Date.now(); d.settings.goal = 12;
  const sv = d.settings.services, N = ['نورة', 'لمى', 'ريما', 'هند', 'جود', 'أمل', 'دانة', 'غادة', 'شهد', 'لينا'];
  const mk = (off, time, ni, si, paid, status = 'confirmed') => { const s = sv[si % sv.length]; return { id: uid(), name: N[ni % N.length], phone: '05' + (10000000 + ni * 1234567).toString().slice(0, 8), wa: '', service: s.name, price: s.price, paid: paid === 'f' ? s.price : paid, date: ymd(addD(t, off)), time, duration: 60, place: ni % 3 === 2 ? 'client' : 'me', address: '', people: 1, method: '', status, notes: '', extra: {} }; };
  d.bookings = [mk(0, '14:00', 0, 2, 100), mk(0, '17:00', 1, 0, 'f'), mk(1, '11:00', 2, 1, 0, 'pending'), mk(2, '16:30', 3, 3, 150), mk(3, '13:00', 4, 4, 'f'), mk(5, '18:00', 5, 0, 40), mk(-2, '15:00', 6, 2, 'f', 'done'), mk(-4, '12:00', 7, 1, 30, 'done'),
  mk(-40, '12:00', 0, 0, 'f', 'done'), mk(-42, '15:00', 8, 2, 'f', 'done'), mk(-47, '10:30', 9, 1, 'f', 'done'), mk(-75, '17:00', 1, 3, 'f', 'done'), mk(-80, '14:00', 4, 0, 'f', 'done')];
  return d;
}

/* ---------- تشغيل ---------- */
function applyView(v) {
  const first0 = S.bookings.slice().sort(byT).find(b => b.date === ymd(todayD()));
  if (!S.profile) { U.onb = U.onb || newOnb(); const m = /^onb(\d)$/.exec(v || ''); if (m) U.onb.step = +m[1]; const fq = new URLSearchParams(location.search).get('field'); if (fq && FIELDS[fq]) U.onb.field = fq; if (v === 'onb1') { U.onb.name = 'سارة'; } if (v === 'onb3') { U.onb.name = 'سارة'; U.onb.phone = '0500000000'; } return; }
  const map = {
    home: () => { }, bookings: () => { U.tab = 'bookings'; }, month: () => { U.tab = 'bookings'; U.bTab = 'month'; }, list: () => { U.tab = 'bookings'; U.bTab = 'list'; },
    customers: () => { U.tab = 'customers'; }, more: () => { U.tab = 'more'; },
    add: () => openForm(null, {}), detail: () => openDetail(first0.id), wa: () => { openDetail(first0.id); openWA(first0.id); },
    archive: () => openArchive(), settings: () => openSettings(), backup: () => { U.tab = 'more'; openBackup(); }, pay: () => { openDetail(first0.id); openPay(first0.id); },
    album: () => openAlbum(), sub: () => A.sub(), summary: () => openSummary(), goal: () => openGoal(), card: () => A.card({ id: first0.id }), party: () => partyDone(Object.assign(first0, { status: 'done' })), photo: () => openPhoto(works()[0].id), sec: () => openSec(S.settings.services[0].name), secnew: () => { openAlbum(); albSheet(); }, secedit: () => { openAlbum(); openSec(S.settings.services[1].name); albSheet(U.sec); }
  };
  if (map[v]) map[v]();
}
async function init() {
  S = load(); U.anim = true;
  if (DEMO) { const q = new URLSearchParams(location.search).get('sub'); if (q) S.sub = q === 'none' ? null : { plan: 'y', end: Date.now() + +q * 864e5, used: [] }; }
  if (!S.profile) U.onb = newOnb();
  { const q = new URLSearchParams(location.search).get('color'); if (q && CLR[q]) { S.settings.color = q; if (U.onb) U.onb.color = q; } }
  await Promise.race([skin(), new Promise(r => setTimeout(r, 1200))]);
  render();
  await phInit(); syncAlbum();
  if (S.profile && PH.thumb.size && !OV.length && !$('#sheet').innerHTML) render();
  if (VIEW) { applyView(VIEW); if (!OV.length) render(); }
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !DEMO) navigator.serviceWorker.register('sw.js').catch(() => { });
}
init();
