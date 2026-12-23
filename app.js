'use strict';
/* حجوزاتي: تطبيق حجوزات يعمل في المتصفح، البيانات تُحفظ في جوال المستخدمة فقط */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const P = new URLSearchParams(location.search);
const DEMO = P.get('demo');
const VIEW = P.get('view');
const KEY = 'hajozati.v1';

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
    label: 'إعلانات', tools: ['mg', 'pn'], tools2: ['pn'],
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
const ART = { 'a-dryer': 'h-dryer', 'a-comb': 'h-brush', 'a-flower': 'h-shampoo', 'a-lipstick': 'mk-lipstick', 'a-gloss': 'mk-gloss', 'a-mascara': 'mk-mascara', 'a-nail': 'mk-nail' };
const tl = (n, c = '') => ART[n] ? `<img class="tl ${c}" src="art/${ART[n]}.png" alt="" aria-hidden="true">` : `<svg class="tl ${c}" aria-hidden="true"><use href="#t-${n}"/></svg>`;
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
    settings: { services: [], days: [6, 0, 1, 2, 3, 4], from: '10:00', to: '21:00', depositPct: 30, backup: 'week', lastBackup: 0, currency: 'ر.س', tipHidden: false },
    bookings: []
  };
}
function merge(o) {
  const d = defaults();
  return { profile: o.profile || null, settings: { ...d.settings, ...(o.settings || {}) }, bookings: Array.isArray(o.bookings) ? o.bookings : [] };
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
  const out = [], now = new Date(), t0 = todayD(), td = ymd(t0), tom = ymd(addD(t0, 1));
  const bs = S.bookings.filter(active);
  bs.filter(b => b.date === td && b.status !== 'done').sort(byT).forEach(b => {
    const m = (startDT(b) - now) / 60000;
    if (m > 0 && m <= 180) out.push({ k: 'bell', t: `حجز ${b.name} بعد ${m < 60 ? Math.round(m) + ' دقيقة' : Math.round(m / 60) + ' ساعة'}`, id: b.id });
  });
  bs.filter(b => b.date === tom).sort(byT).forEach(b => out.push({ k: 'calendar', t: `بكرة: ${b.name} الساعة ${fmtT(b.time)}` + (pay(b)[0] === 'none' ? ' (بدون عربون)' : ''), id: b.id }));
  const late = bs.filter(b => b.date < td && rem(b) > 0 && b.status !== 'cancelled' && (+b.price) > 0);
  if (late.length) out.push({ k: 'wallet', t: `${late.length} حجز عليه مبلغ متبقٍ لم يُسدَّد`, go: 'late' });
  const days = { week: 7, month: 30 }[S.settings.backup];
  if (days && S.bookings.length && (Date.now() - (S.settings.lastBackup || 0)) > days * 864e5) out.push({ k: 'download', t: 'حان وقت النسخة الاحتياطية', go: 'backup' });
  return out.slice(0, 4);
}

/* ---------- العرض العام ---------- */
function render() {
  document.documentElement.dataset.theme = (S.profile ? S.profile.field : (U.onb && U.onb.field)) || 'hair';
  const meta = $('meta[name=theme-color]'); if (meta) meta.content = getComputedStyle(document.documentElement).getPropertyValue('--pri').trim() || '#8E5A52';
  const app = $('#app');
  if (!S.profile) { app.innerHTML = vOnb(); return; }
  app.innerHTML = `<main>${({ home: vHome, bookings: vBook, customers: vCust, more: vMore })[U.tab]()}</main>${nav()}`;
}
function nav() {
  const it = (k, i, l) => `<button class="ni ${U.tab === k ? 'on' : ''}" data-a="tab" data-k="${k}">${ic(i)}<span>${l}</span></button>`;
  return `<nav class="nav">${it('home', 'home', 'الرئيسية')}${it('bookings', 'calendar', 'الحجوزات')}<button class="fab" data-a="add" aria-label="حجز جديد">${ic('plus')}</button>${it('customers', 'users', 'العميلات')}${it('more', 'menu', 'المزيد')}</nav>`;
}
function empty(msg) { const k = S.profile && S.profile.field, big = { hair: 'hair-card', makeup: 'face' }[k]; return `<div class="empty">${big ? `<img class="hero-art" src="art/${big}.png" alt="">` : tl(fobj().tools[0])}<p>${msg}</p></div>`; }
function bcard(b, showDate) {
  const [k, l] = pay(b), t = fmtT(b.time).split(' ');
  return `<button class="bc ${b.status === 'cancelled' ? 'x' : ''}" data-a="open" data-id="${b.id}"><div class="tm"><b>${t[0]}</b><small>${t[1]}</small></div><div class="mid"><strong>${esc(b.name)}</strong><span>${esc(b.service)}${showDate ? ' · ' + shortD(b.date) : ''}</span></div><div class="end">${(+b.price > 0) ? `<span class="pill ${k}">${l}</span>` : ''}${b.status !== 'confirmed' ? `<span class="pill st">${ST[b.status]}</span>` : ''}</div></button>`;
}
function dots(n) { return `<i class="dots">${'<u></u>'.repeat(Math.min(n, 3))}</i>`; }

/* ---------- الرئيسية ---------- */
function hero() {
  const now = new Date(), b = S.bookings.filter(x => active(x) && x.status !== 'done' && startDT(x) > now).sort(byT)[0];
  if (!b) return '';
  const m = (startDT(b) - now) / 60000, d = Math.round((pd(b.date) - todayD()) / 864e5);
  const u = m < 60 ? [Math.max(1, Math.round(m)), 'دقيقة'] : (d === 0 ? [Math.round(m / 60), 'ساعة'] : (d === 1 ? ['بكرة', ''] : [d, 'يوم']));
  return `<button class="hero" data-a="open" data-id="${b.id}"><div class="hl"><small>الحجز القادم</small><strong>${esc(b.name)}</strong><span>${esc(b.service)}</span><span>${fmtD(pd(b.date))} · ${fmtT(b.time)}</span></div><div class="hr"><b>${u[0]}</b>${u[1] ? `<small>${u[1]}</small>` : ''}</div></button>`;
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
  const alh = al.length ? `<div class="als">${al.map(a => `<button class="al" data-a="${a.id ? 'open' : (a.go === 'late' ? 'late' : 'backup')}" data-id="${a.id || ''}">${ic(a.k)}<span>${esc(a.t)}</span></button>`).join('')}</div>` : '';
  return `<header class="hd"><div><div class="hi">${new Date().getHours() < 12 ? 'صباح الخير' : 'مساء الخير'} يا ${esc(first(S.profile.name))}</div><div class="sub">${fmtD(t0)}</div></div><div class="deco">${f.tools.slice(0, 2).map(x => tl(x)).join('')}</div></header>${hero()}${tip}${alh}
  <h2 class="sec">حجوزات اليوم</h2>${td.length ? td.map(b => bcard(b)).join('') : empty('يومك فاضي، وقت الراحة')}
  <h2 class="sec">هذا الأسبوع</h2><div class="wk">${strip}</div>
  <h2 class="sec">${MONTHS[t0.getMonth()]}</h2><div class="stats"><div><b>${mb.length}</b><span>حجز</span></div><div><b>${num(got)}</b><span>مستلم</span></div><div><b>${num(left)}</b><span>متبقي</span></div></div>`;
}

/* ---------- الحجوزات ---------- */
function vBook() {
  const seg = `<div class="seg">${[['week', 'أسبوع'], ['month', 'شهر'], ['list', 'قائمة']].map(([k, l]) => `<button class="${U.bTab === k ? 'on' : ''}" data-a="bt" data-k="${k}">${l}</button>`).join('')}</div>`;
  return `<h1 class="pg">الحجوزات</h1>${seg}${({ week: vWeek, month: vMonth, list: vList })[U.bTab]()}`;
}
function rangeLbl(ws) { const e = addD(ws, 6); return ws.getMonth() === e.getMonth() ? `${ws.getDate()} – ${e.getDate()} ${MONTHS[e.getMonth()]}` : `${ws.getDate()} ${MONTHS[ws.getMonth()]} – ${e.getDate()} ${MONTHS[e.getMonth()]}`; }
function vWeek() {
  let h = `<div class="nv"><button data-a="wn" data-n="-1" aria-label="الأسبوع السابق">${ic('arrow')}</button><b>${rangeLbl(U.ws)}</b><button data-a="wn" data-n="1" aria-label="الأسبوع التالي">${ic('arrow', 'fl')}</button></div>`;
  for (let i = 0; i < 7; i++) {
    const d = addD(U.ws, i), k = ymd(d), l = S.bookings.filter(b => b.date === k).sort(byT);
    h += `<div class="dy ${k === U.sel ? 'sel' : ''}"><div class="dh"><b>${DAYS[d.getDay()]} ${d.getDate()}</b><small>${l.length ? l.length + ' حجز' : 'لا حجوزات'}</small></div>${l.map(b => bcard(b)).join('')}</div>`;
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
  return `<h1 class="pg">العميلات</h1>${l.length ? `<label class="fld srch"><input type="search" placeholder="ابحثي بالاسم أو الرقم" data-filter=".mrow" aria-label="بحث"></label>` : ''}` +
    (l.length ? l.map(c => `<button class="mrow" data-a="cust" data-k="${encodeURIComponent(c.key)}" data-t="${esc(c.name + ' ' + c.phone)}"><span class="av">${esc(first(c.name).charAt(0))}</span><span><b>${esc(c.name)}</b><br><small>${c.list.length} حجز · آخر حجز ${shortD(c.last)}</small></span><small>${num(c.total)} ${S.settings.currency}</small></button>`).join('') : empty('ما في عميلات بعد، تظهر هنا مع أول حجز'));
}

/* ---------- المزيد ---------- */
function vMore() {
  const row = (a, i, t, s) => `<button class="mrow" data-a="${a}">${ic(i)}<span><b>${t}</b><br><small>${s}</small></span>${ic('arrow', 'fl')}</button>`;
  return `<h1 class="pg">المزيد</h1>${row('archive', 'archive', 'الأرشيف', 'حجوزات الأشهر السابقة')}${row('settings', 'gear', 'الإعدادات', 'الخدمات والأسعار والدوام والعربون')}${row('backup', 'download', 'نسخة احتياطية واسترجاع', 'احفظي حجوزاتك أو أرجعيها')}${row('tipHow', 'device', 'أضيفيها لشاشة الجوال', 'عشان تفتح مثل التطبيق')}`;
}

/* ---------- الطبقات: صفحات كاملة ---------- */
const OV = [];
function push(o) { OV.push(o); drawOv(); history.pushState({ n: OV.length }, ''); }
function drawOv() {
  const top = OV[OV.length - 1];
  $('#layer').innerHTML = top ? `<div class="ov">${top.html()}</div>` : '';
  document.body.classList.toggle('lock', !!top);
  if (top) { $('#layer .ov').scrollTop = 0; if (top.init) top.init(); } else render();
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
  const f = fobj(), ex = v.extra || {}, place = v.place || 'me';
  const svc = S.settings.services.map(s => `<button type="button" class="ch" data-a="fsvc" data-n="${esc(s.name)}" data-p="${s.price}">${esc(s.name)}</button>`).join('');
  return `${topBar(b ? 'تعديل الحجز' : 'حجز جديد')}<div class="pad" id="form">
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
  if (id) { Object.assign(S.bookings.find(b => b.id === id), data); toast('تم تعديل الحجز'); }
  else { S.bookings.push({ id: uid(), created: Date.now(), ...data }); toast('تم حفظ الحجز'); }
  save(); back();
}

/* ---------- صفحة الحجز ---------- */
function openDetail(id) { push({ html: () => detailHtml(S.bookings.find(b => b.id === id)), id }); }
function detailHtml(b) {
  if (!b) return topBar('الحجز') + '<div class="pad">الحجز غير موجود</div>';
  const [k, l] = pay(b), pc = +b.price > 0 ? Math.min(100, Math.round((+b.paid || 0) / (+b.price) * 100)) : 0;
  const ex = fobj().extra.filter(([key]) => b.extra && b.extra[key]);
  return `${topBar('تفاصيل الحجز', `<button data-a="edit" data-id="${b.id}" aria-label="تعديل">${ic('edit')}</button>`)}<div class="pad">
  <div class="phd"><span class="av">${esc(first(b.name).charAt(0))}</span><div><b style="font-size:1.15rem">${esc(b.name)}</b><div class="sub">${esc(b.service)}${b.people > 1 ? ' · ' + b.people + ' أشخاص' : ''}</div></div></div>
  <div class="card"><div class="kv"><span>${ic('calendar')} الموعد</span><b>${fmtD(pd(b.date))} · ${fmtT(b.time)}</b></div>
  <div class="kv"><span>${ic('pin')} المكان</span><b>${b.place === 'client' ? 'عند العميلة' : 'عندي'}${b.address ? ' · ' + esc(b.address) : ''}</b></div>
  <div class="kv"><span>${ic('clock')} الحالة</span><b>${ST[b.status]}</b></div></div>
  <div class="card"><div class="kv"><span>السداد</span><span class="pill ${k}">${l}</span></div>
  <div class="bar ${k === 'full' ? 'f' : ''}"><i style="width:${pc}%"></i></div>
  <div class="kv"><span>الإجمالي</span><b>${money(b.price)}</b></div><div class="kv"><span>المدفوع</span><b>${money(b.paid)}</b></div><div class="kv"><span>المتبقي</span><b>${money(rem(b))}</b></div>
  ${b.method ? `<div class="kv"><span>طريقة الدفع</span><b>${esc(b.method)}</b></div>` : ''}
  ${rem(b) > 0 ? `<button class="btn pri" style="margin-top:8px" data-a="addPay" data-id="${b.id}">${ic('wallet')} سجّلي دفعة</button>` : ''}</div>
  ${ex.length || b.notes ? `<div class="card">${ex.map(([key, n]) => `<div class="kv"><span>${n}</span><b>${esc(b.extra[key])}</b></div>`).join('')}${b.notes ? `<div class="kv"><span>ملاحظات</span><b>${esc(b.notes)}</b></div>` : ''}</div>` : ''}
  <div class="grid2" style="margin-bottom:8px"><button class="btn wa" data-a="wa" data-id="${b.id}">${ic('chat')} واتساب</button><a class="btn" href="tel:${esc(b.phone)}" style="text-decoration:none">${ic('phone')} اتصال</a>
  <a class="btn" href="${esc(calUrl(b))}" target="_blank" rel="noopener" style="text-decoration:none">${ic('calendar')} للتقويم</a><button class="btn" data-a="edit" data-id="${b.id}">${ic('edit')} تعديل</button></div>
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
  push({ html: () => `${topBar(esc(c.name))}<div class="pad"><div class="stats" style="margin-bottom:12px"><div><b>${c.list.length}</b><span>حجز</span></div><div><b>${c.visits}</b><span>زيارة</span></div><div><b>${num(c.total)}</b><span>مدفوع</span></div></div>
  <div class="grid2" style="margin-bottom:12px"><button class="btn pri" data-a="again" data-k="${encodeURIComponent(key)}">${ic('plus')} حجز جديد</button><a class="btn wa" style="text-decoration:none" target="_blank" rel="noopener" href="https://wa.me/${waNum(last.wa || c.phone)}">${ic('chat')} واتساب</a></div>
  ${c.list.slice().reverse().map(b => bcard(b, true)).join('')}</div>` });
}
function openArchive() {
  const cur = ymd(todayD()).slice(0, 7), m = {};
  S.bookings.filter(b => b.date.slice(0, 7) < cur).forEach(b => (m[b.date.slice(0, 7)] = m[b.date.slice(0, 7)] || []).push(b));
  const ks = Object.keys(m).sort().reverse();
  push({ html: () => `${topBar('الأرشيف')}<div class="pad">${ks.length ? `<label class="fld srch"><input type="search" placeholder="ابحثي باسم العميلة" data-filter=".bc,.mrow" aria-label="بحث"></label>` : ''}` +
    (ks.length ? ks.map(k => { const l = m[k].filter(active), y = k.slice(0, 4), mo = +k.slice(5) - 1; return `<button class="mrow" data-a="month" data-k="${k}" data-t="${esc(m[k].map(b => b.name).join(' '))}">${ic('archive')}<span><b>${MONTHS[mo]} ${y}</b><br><small>${l.length} حجز · مستلم ${num(l.reduce((s, b) => s + (+b.paid || 0), 0))} ${S.settings.currency}</small></span>${ic('arrow', 'fl')}</button>`; }).join('') : empty('الأرشيف فاضي، تنحفظ فيه حجوزات الأشهر السابقة')) + '</div>' });
}
function openMonth(k) {
  const l = S.bookings.filter(b => b.date.startsWith(k)).sort((a, b) => byT(b, a)), mo = +k.slice(5) - 1;
  push({ html: () => `${topBar(`${MONTHS[mo]} ${k.slice(0, 4)}`)}<div class="pad"><label class="fld srch"><input type="search" placeholder="ابحثي باسم العميلة" data-filter=".bc" aria-label="بحث"></label>${l.map(b => bcard(b, true).replace('<button ', `<button data-t="${esc(b.name + ' ' + b.service)}" `)).join('')}</div>` });
}
function openSettings() {
  push({ html: settingsHtml });
}
function settingsHtml() {
  const s = S.settings, p = S.profile;
  return `${topBar('الإعدادات')}<div class="pad">
  <h2 class="sec" style="margin-top:0">بياناتك</h2>
  <label class="fld"><span>الاسم</span><input data-set="pname" value="${esc(p.name)}"></label>
  <label class="fld"><span>الجوال</span><input data-set="pphone" type="tel" value="${esc(p.phone)}"></label>
  <label class="fld"><span>الإيميل (احتياطي)</span><input data-set="pemail" type="email" value="${esc(p.email)}"></label>
  <h2 class="sec">المجال</h2><div class="chips">${Object.entries(FIELDS).map(([k, f]) => `<button class="ch ${p.field === k ? 'on' : ''}" data-a="chField" data-k="${k}">${f.label}</button>`).join('')}</div>
  <h2 class="sec">الخدمات والأسعار</h2>${svcRows(s.services, 'set')}<button class="btn" data-a="addSvc" data-s="set">${ic('plus')} إضافة خدمة</button>
  <h2 class="sec">أيام الدوام وساعاته</h2><div class="dayc">${ORDER.map(i => `<button class="ch ${s.days.includes(i) ? 'on' : ''}" data-a="dayT" data-i="${i}">${DSHORT[i]}</button>`).join('')}</div>
  <div class="two" style="margin-top:8px"><label class="fld"><span>من</span><input type="time" data-set="from" value="${s.from}"></label><label class="fld"><span>إلى</span><input type="time" data-set="to" value="${s.to}"></label></div>
  <h2 class="sec">العربون الافتراضي</h2><div class="chips">${[0, 30, 50].map(n => `<button class="ch ${s.depositPct === n ? 'on' : ''}" data-a="dep" data-n="${n}">${n ? n + '%' : 'بدون'}</button>`).join('')}</div>
  <h2 class="sec">تذكير النسخة الاحتياطية</h2><div class="chips">${[['week', 'كل أسبوع'], ['month', 'كل شهر'], ['off', 'بدون']].map(([k, n]) => `<button class="ch ${s.backup === k ? 'on' : ''}" data-a="bkSet" data-k="${k}">${n}</button>`).join('')}</div>
  <label class="fld" style="margin-top:12px"><span>العملة</span><input data-set="currency" value="${esc(s.currency)}"></label></div>`;
}
function svcRows(arr, scope) {
  return arr.map((s, i) => `<div class="svr"><input data-sv="name" data-i="${i}" data-sc="${scope}" value="${esc(s.name)}" aria-label="اسم الخدمة"><input data-sv="price" data-i="${i}" data-sc="${scope}" type="number" inputmode="decimal" value="${s.price}" aria-label="السعر"><button data-a="delSvc" data-i="${i}" data-s="${scope}" aria-label="حذف">${ic('trash')}</button></div>`).join('');
}

/* ---------- النسخ الاحتياطي ---------- */
function openBackup() {
  const last = S.settings.lastBackup ? new Date(S.settings.lastBackup) : null;
  sheet(`<h3>النسخة الاحتياطية</h3><div class="sub" style="margin-bottom:10px">${last ? 'آخر نسخة: ' + fmtD(last) : 'ما أخذتي نسخة بعد'}. الملف ينحفظ في جوالك، وتقدرين ترسلينه لنفسك على واتساب أو تحفظينه في درايف.</div>
  <button class="btn pri" data-a="doBackup" style="margin-bottom:8px">${ic('download')} تحميل نسخة احتياطية</button>
  <label class="btn" style="cursor:pointer">${ic('upload')} استرجاع من ملف<input type="file" id="rs-file" accept=".json,application/json" hidden></label>`,
    () => { $('#rs-file').onchange = e => restore(e.target.files[0]); });
}
function doBackup() {
  const blob = new Blob([JSON.stringify({ app: 'hajozati', v: 1, exported: new Date().toISOString(), data: S })], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `hajozati-backup-${ymd(new Date())}.json`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  S.settings.lastBackup = Date.now(); save(); closeSheet(); toast('تم تجهيز النسخة الاحتياطية'); if (!OV.length) render();
}
function restore(file) {
  if (!file) return;
  const r = new FileReader();
  r.onload = () => {
    try {
      const o = JSON.parse(r.result);
      if (o.app !== 'hajozati' || !o.data || !Array.isArray(o.data.bookings)) throw 0;
      ask(`رح ترجع ${o.data.bookings.length} حجز، وتستبدل الحجوزات الحالية. نكمل؟`, 'استرجاع', () => { S = merge(o.data); save(); OV.length = 0; drawOv(); toast('تم الاسترجاع'); }, true);
    } catch (e) { toast('هذا الملف ما هو نسخة من حجوزاتي'); }
  };
  r.readAsText(file);
}
function installHow() {
  sheet(`<h3>أضيفيها لشاشة الجوال</h3><div class="card"><b>آيفون (سفاري)</b><br>اضغطي زر المشاركة ثم «إضافة إلى الشاشة الرئيسية».</div><div class="card"><b>أندرويد (كروم)</b><br>اضغطي النقاط الثلاث ثم «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».</div><button class="btn pri" data-a="closeSheet">تمام</button>`);
}

/* ---------- البداية: الترحيب وإعداد أول مرة ---------- */
function newOnb() { return { step: 0, name: '', phone: '', email: '', field: 'hair', services: FIELDS.hair.services.map(([n, p]) => ({ id: uid(), name: n, price: p })), days: [6, 0, 1, 2, 3, 4], from: '10:00', to: '21:00', dep: 30, backup: 'week', err: '' }; }
function band(k) {
  return `<div class="band">${FIELDS[k].tools.slice(0, 3).map(x => tl(x)).join('')}</div>`;
}
function vOnb() {
  const o = U.onb, f = FIELDS[o.field], st = o.step;
  const dots = `<div class="stp">${[1, 3, 4].map(i => `<i class="${i === st ? 'a' : ''}"></i>`).join('')}</div>`;
  if (st === 0) {
    const card = k => `<button class="pc ${k} ${o.field === k ? 'on' : ''}" data-a="onbField" data-k="${k}" aria-pressed="${o.field === k}"><img src="art/${k === 'hair' ? 'hair-card' : 'face'}.png" alt=""><span>${FIELDS[k].label}</span></button>`;
    const chip = k => `<button class="pk ${o.field === k ? 'on' : ''}" data-a="onbField" data-k="${k}" aria-pressed="${o.field === k}">${FIELDS[k].tools.slice(0, 1).map(t => tl(t)).join('')}${FIELDS[k].label}</button>`;
    return `<div class="onb pick"><div class="phd"><div class="logo">حجوزاتي</div><p class="sub">مواعيدك ومدفوعاتك ورسائل عميلاتك، في مكان واحد</p></div><h1>وش مجال شغلك؟</h1><div class="big">${card('hair')}${card('makeup')}</div><div class="sm">${chip('ads')}${chip('other')}</div><button class="btn pri go" data-a="onbNext">ابدئي</button></div>`;
  }
  let body = '';
  if (st === 1) body = `<h1>عرّفينا عليك</h1><label class="fld"><span>الاسم</span><input data-o="name" value="${esc(o.name)}" autocomplete="name"></label><label class="fld"><span>رقم الجوال</span><input data-o="phone" type="tel" inputmode="tel" value="${esc(o.phone)}"></label><label class="fld"><span>الإيميل (اختياري)</span><input data-o="email" type="email" value="${esc(o.email)}"></label><div class="sub">الإيميل احتياطي فقط.</div>`;
  if (st === 2) body = `<h1>وش مجال شغلك؟</h1><div class="fc">${Object.entries(FIELDS).map(([k, x]) => `<button class="fcard ${o.field === k ? 'on' : ''}" data-a="onbField" data-k="${k}"><span class="pair">${x.tools.slice(0, 2).map(t => tl(t)).join('')}</span>${x.label}</button>`).join('')}</div><div class="sub">أول ما تختارين، تتغير الألوان والرسومات والخدمات الجاهزة.</div>`;
  if (st === 3) body = `<h1>خدماتك وأسعارها</h1>${svcRows(o.services, 'onb')}<button class="btn" data-a="addSvc" data-s="onb">${ic('plus')} إضافة خدمة</button><div class="sub">تقدرين تغيّرينها بأي وقت.</div>`;
  if (st === 4) body = `<h1>دوامك والعربون</h1><div class="dayc">${ORDER.map(i => `<button class="ch ${o.days.includes(i) ? 'on' : ''}" data-a="onbDay" data-i="${i}">${DSHORT[i]}</button>`).join('')}</div><div class="two"><label class="fld"><span>من</span><input type="time" data-o="from" value="${o.from}"></label><label class="fld"><span>إلى</span><input type="time" data-o="to" value="${o.to}"></label></div>
  <h2 class="sec" style="margin-top:0">العربون الافتراضي</h2><div class="chips">${[0, 30, 50].map(n => `<button class="ch ${o.dep === n ? 'on' : ''}" data-a="onbDep" data-n="${n}">${n ? n + '%' : 'بدون'}</button>`).join('')}</div>
  <h2 class="sec">تذكير النسخة الاحتياطية</h2><div class="chips">${[['week', 'كل أسبوع'], ['month', 'كل شهر']].map(([k, n]) => `<button class="ch ${o.backup === k ? 'on' : ''}" data-a="onbBk" data-k="${k}">${n}</button>`).join('')}</div>`;
  return `<div class="onb">${band(o.field)}${dots}${body}<div class="err" role="alert">${esc(o.err)}</div><div class="grid2 go">${st > 0 ? '<button class="btn" data-a="onbBack">رجوع</button>' : '<span></span>'}<button class="btn pri" data-a="onbNext">${st === 4 ? 'ابدئي الاستخدام' : 'التالي'}</button></div></div>`;
}
function onbNext() {
  const o = U.onb;
  if (o.step === 1) { if (!o.name.trim()) { o.err = 'اكتبي اسمك'; return render(); } if (!o.phone.trim()) { o.err = 'اكتبي رقم جوالك'; return render(); } }
  if (o.step === 3) o.services = o.services.filter(s => s.name.trim());
  o.err = '';
  if (o.step < 4) { o.step = o.step === 1 ? 3 : o.step + 1; window.scrollTo(0, 0); return render(); }
  S.profile = { name: o.name.trim(), phone: o.phone.trim(), email: o.email.trim(), field: o.field };
  Object.assign(S.settings, { services: o.services, days: o.days, from: o.from, to: o.to, depositPct: o.dep, backup: o.backup, lastBackup: Date.now() });
  save(); U.tab = 'home'; render(); toast('أهلًا فيك في حجوزاتي');
}

/* ---------- الأحداث ---------- */
const A = {
  tab: d => { U.tab = d.k; window.scrollTo(0, 0); render(); },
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
  settings: () => openSettings(), backup: () => openBackup(), doBackup: () => doBackup(),
  /* نموذج الحجز */
  fsvc: d => { $('#f-service').value = d.n; if (!+$('#f-price').value) { $('#f-price').value = d.p; $('#f-price').dispatchEvent(new Event('input')); } },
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
    save(); closeSheet(); drawOv(); toast('تم تسجيل الدفعة');
  },
  setSt: d => { S.bookings.find(x => x.id === d.id).status = d.s; save(); drawOv(); toast('تم تغيير الحالة'); if (d.s === 'postponed' || d.s === 'cancelled') openWA(d.id, d.s === 'postponed' ? 'postpone' : 'cancel'); },
  del: d => ask('تبين تحذفين هذا الحجز؟ ما ينرجع بعد الحذف.', 'احذفي', () => { S.bookings = S.bookings.filter(x => x.id !== d.id); save(); OV.length = 0; drawOv(); toast('تم الحذف'); }, true),
  wa: d => openWA(d.id),
  tpl: d => setTpl(d.id, d.k),
  /* الإعدادات */
  chField: d => { S.profile.field = d.k; document.documentElement.dataset.theme = d.k; save(); drawOv(); },
  addSvc: d => { const arr = d.s === 'onb' ? U.onb.services : S.settings.services; arr.push({ id: uid(), name: '', price: 0 }); if (d.s === 'onb') render(); else { save(); drawOv(); } },
  delSvc: d => { const arr = d.s === 'onb' ? U.onb.services : S.settings.services; arr.splice(+d.i, 1); if (d.s === 'onb') render(); else { save(); drawOv(); } },
  dayT: d => { const a = S.settings.days, i = +d.i; S.settings.days = a.includes(i) ? a.filter(x => x !== i) : [...a, i]; save(); drawOv(); },
  dep: d => { S.settings.depositPct = +d.n; save(); drawOv(); },
  bkSet: d => { S.settings.backup = d.k; save(); drawOv(); },
  /* الترحيب */
  onbNext: () => onbNext(),
  onbBack: () => { U.onb.step = U.onb.step === 3 ? 1 : U.onb.step - 1; render(); },
  onbField: d => { const o = U.onb; o.field = d.k; o.services = FIELDS[d.k].services.map(([n, p]) => ({ id: uid(), name: n, price: p })); render(); },
  onbDay: d => { const o = U.onb, i = +d.i; o.days = o.days.includes(i) ? o.days.filter(x => x !== i) : [...o.days, i]; render(); },
  onbDep: d => { U.onb.dep = +d.n; render(); },
  onbBk: d => { U.onb.backup = d.k; render(); }
};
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
  d.profile = { name: { hair: 'سارة المطيري', makeup: 'ريم العتيبي', ads: 'نوف القحطاني', other: 'منى الدوسري' }[fk], phone: '0500000000', email: '', field: fk };
  d.settings.services = FIELDS[fk].services.map(([n, p]) => ({ id: uid(), name: n, price: p }));
  d.settings.lastBackup = Date.now();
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
    archive: () => openArchive(), settings: () => openSettings(), backup: () => { U.tab = 'more'; openBackup(); }, pay: () => { openDetail(first0.id); openPay(first0.id); }
  };
  if (map[v]) map[v]();
}
function init() {
  S = load();
  if (!S.profile) U.onb = newOnb();
  if (VIEW) applyView(VIEW);
  render();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !DEMO) navigator.serviceWorker.register('sw.js').catch(() => { });
}
init();
