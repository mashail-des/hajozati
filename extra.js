'use strict';
/* إضافات حجوزاتي: الاحتفال، هدف الشهر، خط اليوم، ألبوم الأعمال، البطاقات، ملخص الشهر */

/* ---------- صياغة الأعداد ---------- */
function cnt(n) { return n === 1 ? 'حجز واحد' : n === 2 ? 'حجزين' : n <= 10 ? `${n} حجوزات` : `${n} حجز`; }
const ORD = ['', 'أول', 'ثاني', 'ثالث', 'رابع', 'خامس', 'سادس', 'سابع', 'ثامن', 'تاسع', 'عاشر'];
function durTxt(m) {
  m = Math.max(1, Math.round(m));
  if (m < 60) return m === 1 ? 'دقيقة' : m === 2 ? 'دقيقتين' : m <= 10 ? `${m} دقايق` : `${m} دقيقة`;
  const h = Math.floor(m / 60), r = m % 60;
  const t = h === 1 ? 'ساعة' : h === 2 ? 'ساعتين' : h <= 10 ? `${h} ساعات` : `${h} ساعة`;
  return r >= 10 && h < 4 ? `${t} و${r} دقيقة` : t;
}

/* ---------- الاحتفال ---------- */
let partyT;
function confetti(n) {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return;
  const box = document.createElement('div'); box.className = 'cf'; box.setAttribute('aria-hidden', 'true');
  const sh = ['c', 's', 'd', 'h'], co = ['var(--pri)', 'var(--acc)', 'var(--soft2)', '#E9B949'];
  let h = '';
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 190;
    h += `<i class="${sh[i % 4]}" style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r - 60)}px;--r:${Math.round(Math.random() * 540 - 270)}deg;--k:${co[(i * 7) % 4]};--z:${(0.6 + Math.random() * 0.8).toFixed(2)};animation-delay:${Math.round(Math.random() * 120)}ms"></i>`;
  }
  box.innerHTML = h; document.body.appendChild(box); setTimeout(() => box.remove(), 2200);
}
function party(title, sub, action) {
  clearTimeout(partyT);
  $('#party').innerHTML = `<div class="py" data-a="partyX"><div class="pyc" role="status"><svg class="pyk" viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="34"/><path d="M25 41l11 11 20-23"/></svg><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}${action || ''}</div></div>`;
  confetti(44);
  if (navigator.vibrate) { try { navigator.vibrate(30); } catch (e) { /* غير مدعوم */ } }
  if (!action) partyT = setTimeout(partyOff, 2400);
}
function partyOff() { clearTimeout(partyT); $('#party').innerHTML = ''; }
function partyDone(b) {
  const n = S.bookings.filter(x => x.date === b.date && x.status === 'done').length, today = b.date === ymd(todayD());
  const left = S.bookings.filter(x => x.date === b.date && active(x) && x.status !== 'done' && x.status !== 'postponed').length;
  const t = today ? `كفو! خلصتِ ${ORD[n] || 'رقم ' + n} حجز اليوم` : `كفو! خلصتِ حجز ${first(b.name)}`;
  const sub = today && !left ? 'هذا آخر حجز اليوم، ارتاحي' : today ? `باقي لك ${cnt(left)}` : '';
  party(t, sub);
}
function partyPaid(b) { party('انسدد المبلغ كامل', `${b.name}، ${money(b.price)}`); }
function monthOf(k) { return S.bookings.filter(b => b.date.startsWith(k) && active(b)); }
function afterAdd(b) {
  const g = +S.settings.goal || 0, n = monthOf(b.date.slice(0, 7)).length;
  if (g && active(b) && n === g) return party('وصلتِ هدف الشهر!', `${cnt(g)} في ${MONTHS[pd(b.date).getMonth()]}`);
  confetti(16);
}

/* ---------- هدف الشهر ---------- */
function ring(p, inner) {
  const c = 2 * Math.PI * 42;
  return `<div class="ring"><svg viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42"/><circle class="v" cx="50" cy="50" r="42" stroke-dasharray="${c.toFixed(1)}" style="--c:${c.toFixed(1)};stroke-dashoffset:${(c * (1 - Math.min(1, p))).toFixed(1)}"/></svg><div>${inner}</div></div>`;
}
function goalCard() {
  const t0 = todayD(), k = ymd(t0).slice(0, 7), pk = ymd(new Date(t0.getFullYear(), t0.getMonth() - 1, 1)).slice(0, 7);
  const n = monthOf(k).length, g = +S.settings.goal || 0, sum = l => l.reduce((s, b) => s + (+b.paid || 0), 0);
  const got = sum(monthOf(k)), prev = sum(monthOf(pk)), pm = MONTHS[pd(pk + '-01').getMonth()];
  if (!g) return `<button class="goal ask" data-a="goal">${ring(0, ic('plus'))}<span class="gt"><b>حددي هدف الشهر</b><small>كم حجز ودك توصلين له؟ الدائرة تمتلي مع كل حجز</small></span></button>`;
  const l = g - n;
  return `<button class="goal" data-a="goal">${ring(n / g, `<b>${n}</b><small>من ${g}</small>`)}<span class="gt"><b>${l > 0 ? `باقي ${cnt(l)} على هدفك` : l === 0 ? 'وصلتِ هدفك!' : `تجاوزتِ هدفك بـ ${cnt(-l)}`}</b><small>دخلك هذا الشهر ${money(got)}</small>${prev ? `<small>${pm} كان ${money(prev)}</small>` : ''}</span></button>`;
}
function openGoal() {
  const g = +S.settings.goal || 0;
  sheet(`<h3>هدف الشهر</h3><div class="sub" style="margin-bottom:8px">كم حجز ودك توصلين له كل شهر؟</div><div class="chips" style="margin-bottom:10px">${[10, 20, 30, 50].map(n => `<button class="ch" data-a="goalSet" data-n="${n}">${n}</button>`).join('')}</div>
  <label class="fld"><span>أو اكتبي رقمك</span><input id="g-n" type="number" inputmode="numeric" min="1" max="999" value="${g || ''}"></label><div class="err" id="g-err" role="alert"></div>
  <button class="btn pri" data-a="goalSave">حفظ الهدف</button>${g ? '<button class="btn" style="margin-top:8px" data-a="goalOff">إلغاء الهدف</button>' : ''}`);
}

/* ---------- يومك ---------- */
function dayState(b, now) {
  if (b.status === 'done') return 'done';
  if (b.status === 'postponed') return 'off';
  const s = startDT(b), e = new Date(s.getTime() + (+b.duration || 60) * 60000);
  return now < s ? 'next' : now < e ? 'now' : 'past';
}
function dayLine() {
  const l = S.bookings.filter(b => b.date === ymd(todayD()) && active(b)), left = l.filter(b => b.status !== 'done' && b.status !== 'postponed').length;
  if (!l.length) return 'ما عندك حجوزات اليوم';
  if (!left) return 'خلصتِ كل حجوزات اليوم، ارتاحي';
  return l.some(b => b.status === 'done') ? `باقي لك ${cnt(left)} اليوم` : `عندك ${cnt(left)} اليوم`;
}
function timeline(list) {
  const now = new Date(); let nx = false;
  return `<div class="tml">${list.map(b => {
    const st = dayState(b, now), s = startDT(b), e = new Date(s.getTime() + (+b.duration || 60) * 60000);
    let note = '';
    if (st === 'done') note = 'خلصتِ منه';
    else if (st === 'now') note = `الحين عندك، باقي ${durTxt((e - now) / 60000)}`;
    else if (st === 'past') note = 'انتهى وقته، خلصتِ؟';
    else if (st === 'next' && !nx) { nx = true; note = `الجاية بعد ${durTxt((s - now) / 60000)}`; }
    const act = st === 'now' || st === 'past' ? `<button class="fin" data-a="finish" data-id="${b.id}">${ic('check')} خلصت</button>` : '';
    return `<div class="ti ${st}"><i class="tn">${st === 'done' ? ic('check') : ''}</i><div class="tc">${note ? `<div class="tnote"><span>${note}</span>${act}</div>` : ''}${bcard(b)}</div></div>`;
  }).join('')}</div>`;
}

/* ---------- تخزين الصور ---------- */
const PH = { thumb: new Map(), mem: new Map() };
let dbP;
function db() {
  return dbP || (dbP = new Promise((ok, no) => {
    const r = indexedDB.open('hajozati-photos' + SFX, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('thumb'); r.result.createObjectStore('full'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => { dbP = null; no(r.error); };
  }));
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((ok, no) => { const t = d.transaction(['thumb', 'full'], mode); const out = fn(t); t.oncomplete = () => ok(out && out.result); t.onerror = t.onabort = () => no(t.error); });
}
async function phInit() {
  if (DEMO) {
    S.bookings.filter(b => b.status === 'done').slice(0, 5).forEach((b, i) => { const f = BRAND ? hs(i * 2 + 5) : ({ makeup: 'makeup-wide.webp', ads: 'pr-wide.webp' }[S.profile.field] || 'hair-wide.webp'); PH.thumb.set(b.id + '|after', f); PH.mem.set(b.id + '|after', f); });
    return;
  }
  try {
    const d = await db();
    await new Promise((ok, no) => { const c = d.transaction('thumb').objectStore('thumb').openCursor(); c.onsuccess = () => { const x = c.result; if (x) { PH.thumb.set(x.key, x.value); x.continue(); } else ok(); }; c.onerror = () => no(c.error); });
  } catch (e) { /* المتصفح ما يدعم حفظ الصور */ }
}
async function phPut(k, full, thumb) {
  if (DEMO) PH.mem.set(k, full);
  else await tx('readwrite', t => { t.objectStore('full').put(full, k); t.objectStore('thumb').put(thumb, k); });
  PH.thumb.set(k, thumb);
}
async function phGet(k) { return DEMO ? PH.mem.get(k) : tx('readonly', t => t.objectStore('full').get(k)); }
async function phDel(k) {
  if (!PH.thumb.has(k)) return;
  if (DEMO) PH.mem.delete(k); else await tx('readwrite', t => { t.objectStore('full').delete(k); t.objectStore('thumb').delete(k); });
  PH.thumb.delete(k);
}
/* الألبوم مستقل عن الحجوزات. الصور القديمة المضافة من الحجوزات تنتقل له */
function syncAlbum() {
  const ids = new Set(S.album.map(w => w.id)); let n = 0;
  for (const k of PH.thumb.keys()) { const id = k.split('|')[0]; if (ids.has(id)) continue; ids.add(id); const b = S.bookings.find(q => q.id === id); S.album.push({ id, service: b ? b.service : '', date: b ? b.date : ymd(todayD()), at: b ? b.created || 0 : Date.now() }); n++; }
  if (n) save();
}
function loadImg(src) { return new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; }); }
function shrink(img, max, q) {
  const w = img.naturalWidth, h = img.naturalHeight, r = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w * r)); c.height = Math.max(1, Math.round(h * r));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', q);
}
async function addPhoto(id, side, file) {
  if (!file) return;
  const url = URL.createObjectURL(file); let img;
  try { img = await loadImg(url); } catch (e) { URL.revokeObjectURL(url); return toast('ما قدرت أفتح هذي الصورة، جربي صورة ثانية'); }
  try {
    await phPut(`${id}|${side}`, shrink(img, 1280, .82), shrink(img, 360, .75));
    if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
    drawOv(true); confetti(16); toast(side === 'before' ? 'انحفظت صورة قبل' : 'انحفظت صورة بعد');
  } catch (e) { toast('ما انحفظت الصورة، يمكن مساحة الجوال ممتلئة'); }
  URL.revokeObjectURL(url);
}

/* ---------- ألبوم الأعمال ---------- */
function works() { return S.album.filter(w => PH.thumb.has(w.id + '|after') || PH.thumb.has(w.id + '|before')).sort((p, q) => q.date.localeCompare(p.date) || (q.at || 0) - (p.at || 0)); }
const OTHER = 'أعمال ثانية';
const secOf = w => w.service || OTHER;
function sections() {
  if (BRAND) return [];
  const used = works().map(secOf);
  return [...new Set([...S.settings.services.map(s => s.name.trim()).filter(Boolean), ...S.secs.added, ...used])].filter(s => used.includes(s) || !S.secs.hidden.includes(s));
}
/* الغلاف: استيكر تلقائي، أو استيكر تختاره، أو صورة، أو بدون */
const PRS = ['mega', 'target', 'mail', 'box', 'video', 'phone', 'magnet', 'shop', 'tag', 'gift', 'chart', 'chat', 'people', 'bag'];
const STKS = { hair: ['cut', 'dry', 'dye', 'wavy', 'keratin', 'protein', 'style', 'bride', 'care'], makeup: ['evening', 'mbride', 'light', 'trial', 'lash', 'brow', 'nail', 'skin', 'lips', 'mk'], ads: PRS.map(k => 'pr' + k) };
function coverHtml(name, c) {
  if (c && c.t === 'none') return `<span class="cov none">${esc(name || 'اسم الألبوم')}</span>`;
  if (c && c.t === 'img') return `<span class="cov"><img class="full" src="${esc(c.v)}" alt=""></span>`;
  return `<span class="cov">${c && c.t === 'stk' ? `<img class="cvi" src="${icn(`st-${c.v}.webp`)}" alt="">` : sico(name || '', 'cvi')}</span>`;
}
const nPics = n => n === 0 ? 'فاضي' : n === 1 ? 'صورة وحدة' : n === 2 ? 'صورتين' : n <= 10 ? `${n} صور` : `${n} صورة`;
function albSheet(old) {
  U.ae = { old: old || '', name: old || '', cov: old ? S.secs.covers[old] || null : null };
  const l = old ? works().filter(w => secOf(w) === old).slice(0, 8) : [];
  sheet(`<h3>${old ? 'تعديل الألبوم' : 'ألبوم جديد'}</h3><label class="fld"><span>اسم الألبوم</span><input id="ae-n" maxlength="40" value="${esc(U.ae.name)}" placeholder="مثل: أعمال العيد" ${old === OTHER ? 'disabled' : ''}></label>
  <div class="fld"><span>الغلاف</span><div class="aep" id="ae-p"></div><div class="aec">
  <button data-a="aeCov" data-t="auto">تلقائي</button><button data-a="aeCov" data-t="none">بدون غلاف</button><label>${ic('camera')} صورة من جوالك<input type="file" accept="image/*" data-cov="1" hidden></label></div>
  ${l.length ? `<div class="sub">أو من صور الألبوم</div><div class="aes">${l.map(w => `<button data-a="aeCov" data-t="pic" data-id="${w.id}" aria-label="صورة من الألبوم"><img class="ph" src="${esc(pic(w))}" alt=""></button>`).join('')}</div>` : ''}
  ${STKS[theField()] ? `<div class="sub">أو استيكر</div><div class="aes">${STKS[theField()].map(k => `<button data-a="aeCov" data-t="stk" data-v="${k}" aria-label="استيكر"><img src="${icn(`st-${k}.webp`)}" alt=""></button>`).join('')}</div>` : ''}</div>
  <div class="err" id="ae-err" role="alert"></div><button class="btn pri" data-a="aeSave">${ic('check')} حفظ</button>${old ? `<button class="btn bad" style="margin-top:8px" data-a="secDel">${ic('trash')} حذف الألبوم</button>` : ''}`, () => { $('#ae-n').oninput = e => { U.ae.name = e.target.value; aePrev(); }; aePrev(); });
}
function aePrev() {
  const c = U.ae.cov, box = $('#ae-p'); if (!box) return; box.innerHTML = coverHtml(U.ae.name, c);
  $$('.aec button').forEach(b => b.classList.toggle('on', b.dataset.t === (c ? c.t : 'auto')));
  $$('.aes button').forEach(b => b.classList.toggle('on', !!c && c.t === 'stk' && b.dataset.v === c.v));
}
async function aeImg(src, own) {
  const url = own ? URL.createObjectURL(src) : src;
  try { const v = shrink(await loadImg(url), 340, .74); if (U.ae) { U.ae.cov = { t: 'img', v }; aePrev(); } } catch (e) { toast('ما قدرت أفتح هذي الصورة، جربي صورة ثانية'); }
  if (own) URL.revokeObjectURL(url);
}
function aeSave() {
  const e = U.ae, n = e.name.trim(), s = S.secs, err = m => { $('#ae-err').textContent = m; };
  if (!n) return err('اكتبي اسم الألبوم');
  if (n !== e.old && (sections().includes(n) || n === OTHER)) return err('عندك ألبوم بنفس الاسم');
  if (n !== e.old) {
    if (e.old) { S.album.forEach(w => { if (secOf(w) === e.old) w.service = n; }); s.added = s.added.filter(q => q !== e.old); if (!s.hidden.includes(e.old)) s.hidden.push(e.old); delete s.covers[e.old]; }
    s.hidden = s.hidden.filter(q => q !== n); if (!s.added.includes(n)) s.added.push(n);
  }
  if (e.cov) s.covers[n] = e.cov; else delete s.covers[n];
  save(); closeSheet(); if (e.old) U.sec = n; drawOv(true); toast(e.old ? 'تعدّل الألبوم' : 'انضاف الألبوم');
}
function secDel() {
  const s = U.ae.old, n = works().filter(w => secOf(w) === s).length;
  if (!n) return ask(`تبين تحذفين ألبوم «${esc(s)}»؟`, 'احذفي', () => secDrop(s), true);
  sheet(`<h3>حذف ألبوم «${esc(s)}»</h3><div class="sub" style="margin-bottom:10px">فيه ${nPics(n)}. وش تبين نسوي بها؟</div>${s === OTHER ? '' : `<button class="btn" style="margin-bottom:8px" data-a="secKeep">خليها في «${OTHER}»</button>`}<button class="btn bad" style="margin-bottom:8px" data-a="secAll">احذفي الألبوم وصوره نهائياً</button><button class="btn" data-a="closeSheet">تراجع</button>`);
}
async function secDrop(s, pics) {
  const l = S.album.filter(w => secOf(w) === s);
  if (pics) { try { for (const w of l) { await phDel(w.id + '|before'); await phDel(w.id + '|after'); } } catch (e) { return toast('ما انحذفت كل الصور، جربي مرة ثانية'); } S.album = S.album.filter(w => !l.includes(w)); } else l.forEach(w => { w.service = ''; });
  S.secs.added = S.secs.added.filter(q => q !== s); if (s !== OTHER && !S.secs.hidden.includes(s)) S.secs.hidden.push(s); delete S.secs.covers[s];
  save(); closeSheet(); back(); toast('انحذف الألبوم');
}
async function addWorks(files, sec) {
  let ok = 0, bad = 0; const many = files.length > 1;
  for (const f of files) {
    if (many) toast(`نضيف الصور ${ok + bad + 1} من ${files.length}`);
    const url = URL.createObjectURL(f);
    try { const img = await loadImg(url), id = uid(); await phPut(id + '|after', shrink(img, 1280, .82), shrink(img, 360, .75)); S.album.push({ id, service: sec === OTHER ? '' : sec, date: ymd(todayD()), at: Date.now() }); ok++; } catch (e) { bad++; }
    URL.revokeObjectURL(url);
  }
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { });
  save(); drawOv(true); if (ok) confetti(16);
  toast(bad ? (ok ? `انضافت ${ok}، و${bad} ما انفتحت` : 'ما انحفظت الصور، جربي صور ثانية') : many ? `انضافت ${ok} صور للألبوم` : 'انضافت الصورة للألبوم');
}
const pic = b => PH.thumb.get(b.id + '|after') || PH.thumb.get(b.id + '|before');
function workBtn(b) { return `<button class="wkc" data-a="photo" data-id="${b.id}"><img src="${esc(pic(b))}" alt="">${PH.thumb.has(b.id + '|after') && PH.thumb.has(b.id + '|before') ? '<em>قبل وبعد</em>' : ''}</button>`; }
function openAlbum() { U.alb = ''; push({ html: albumHtml }); }
const addBtn = sec => `<label class="btn pri addw">${ic('camera')} أضيفي صور من جوالك<input type="file" accept="image/*" multiple data-alb="${esc(sec)}" hidden></label>`;
const grid = l => `<div class="alb">${l.map(workBtn).join('')}</div>`;
function albumHtml() {
  const l = works(), sv = sections();
  const plus = BRAND ? '' : `<button class="btn" style="margin-top:14px" data-a="secNew">${ic('plus')} ألبوم جديد</button>`;
  if (sv.length < 2) return `${topBar('ألبوم أعمالي')}<div class="pad">${strip(HS.album, 'شغلك كله في مكان واحد')}${addBtn(BRAND ? '' : sv[0] || '')}${l.length ? grid(l) : empty('أضيفي صور أعمالك، القديمة والجديدة')}${plus}</div>`;
  return `${topBar('ألبوم أعمالي')}<div class="pad"><div class="sub" style="margin-bottom:12px">افتحي الألبوم وأضيفي صورك فيه.</div><div class="fold">${sv.map(s => { const c = S.secs.covers[s], n = l.filter(w => secOf(w) === s).length; return `<button data-a="sec" data-k="${esc(s)}">${coverHtml(s, c)}${c && c.t === 'none' ? '' : `<b>${esc(s)}</b>`}<small>${nPics(n)}</small></button>`; }).join('')}<button class="new" data-a="secNew">${ic('plus')}<b>ألبوم جديد</b></button></div></div>`;
}
function openSec(s) {
  U.sec = s;
  push({ html: () => { const s = U.sec, c = S.secs.covers[s], l = works().filter(w => secOf(w) === s), i = c && c.t !== 'stk' ? (c.t === 'img' ? `<img class="cvs ph" src="${esc(c.v)}" alt="">` : '') : c ? `<img class="cvs" src="${icn(`st-${c.v}.webp`)}" alt="">` : sico(s, 'cvs'); return `${topBar(esc(s), `<button data-a="secEdit" aria-label="تعديل الألبوم">${ic('edit')}</button>`)}<div class="pad"><div class="sech2">${i}${addBtn(s)}</div>${l.length ? grid(l) : empty(`ما فيه صور في ${esc(s)} للحين`)}</div>`; } });
}
function homeWorks() {
  const l = works().slice(0, 6); if (!l.length) return '';
  return `<div class="sech"><h2 class="sec">من أعمالك</h2><button data-a="album">الألبوم كامل</button></div><div class="strip">${l.map(workBtn).join('')}</div>`;
}
function openPhoto(id) {
  const b = S.album.find(x => x.id === id); if (!b) return;
  push({ html: () => photoHtml(b), init: () => photoInit(b) });
}
function photoHtml(b) {
  const h = s => PH.thumb.has(`${b.id}|${s}`), two = h('before') && h('after');
  const im = s => `<img class="${s}" data-full="${s}" src="${esc(PH.thumb.get(`${b.id}|${s}`))}" alt="صورة ${s === 'before' ? 'قبل' : 'بعد'}">`;
  const add = s => h(s) ? '' : `<label class="btn">${ic('camera')} أضيفي صورة ${s === 'before' ? 'قبل' : 'بعد'}<input type="file" accept="image/*" data-ph="${s}" data-id="${b.id}" hidden></label>`;
  if (!h('before') && !h('after')) return `${topBar('صور العمل')}<div class="pad">${empty('ما فيه صور')}<div class="grid2" style="margin-top:10px">${add('before')}${add('after')}</div></div>`;
  return `${topBar(BRAND ? 'من أعمالي' : esc(secOf(b)))}<div class="pad"><div class="cmp ${two ? 'two2' : ''}" id="cmp">${h('after') ? im('after') : ''}${h('before') ? im('before') : ''}${two ? '<i class="ln"></i><em class="l1">قبل</em><em class="l2">بعد</em><input type="range" min="0" max="100" value="50" aria-label="المقارنة بين قبل وبعد">' : ''}</div>
  ${two ? '<div class="sub" style="text-align:center;margin:6px 0 10px">حركي إصبعك على الصورة وشوفي الفرق</div>' : '<div style="height:10px"></div>'}
  <button class="btn pri" data-a="shareWork" data-id="${b.id}">${ic('share')} شاركي العمل</button>
  <div class="grid2" style="margin-top:8px">${add('before')}${add('after')}<button class="btn bad" data-a="phDel" data-id="${b.id}">${ic('trash')} حذف صورة</button></div></div>`;
}
function photoInit(b) {
  $$('[data-full]').forEach(i => phGet(`${b.id}|${i.dataset.full}`).then(d => { if (d) i.src = d; }).catch(() => { }));
  const r = $('#cmp input'); if (r) r.oninput = () => $('#cmp').style.setProperty('--p', r.value + '%');
}
function delPhoto(id) {
  const has = s => PH.thumb.has(`${id}|${s}`);
  sheet(`<h3>أي صورة تبين تحذفين؟</h3><div class="sub" style="margin-bottom:10px">الصورة ما ترجع بعد الحذف.</div>${has('before') ? `<button class="btn bad" style="margin-bottom:8px" data-a="phDelOk" data-id="${id}" data-s="before">صورة قبل</button>` : ''}${has('after') ? `<button class="btn bad" style="margin-bottom:8px" data-a="phDelOk" data-id="${id}" data-s="after">صورة بعد</button>` : ''}<button class="btn" data-a="closeSheet">تراجع</button>`);
}

/* ---------- شعار صاحبة الشغل ---------- */
function logoImg(full) { const s = S.settings; if (!s.logo && BRAND) return `<img class="lg mk" src="${full ? BRAND.logo : BRAND.mark}" alt="شعار ${BRAND.name}">`; return s.logo ? `<img class="lg ${s.logoLight ? 'lt' : ''}" src="${esc(s.logo)}" alt="شعار ${esc(S.profile.name)}">` : ''; }
function logoBox() {
  const own = !!S.settings.logo, has = own || !!BRAND, inp = '<input type="file" accept="image/png,.png" data-logo="1" hidden>';
  return `<h2 class="sec">شعارك (اختياري)</h2><div class="card">${has ? `<div class="lgp">${logoImg(true)}</div>` : ''}<div class="sub" style="margin-bottom:8px">${has ? 'شعارك يطلع في الرئيسية وعلى البطاقات اللي ترسلينها.' : 'لازم يكون الشعار PNG بخلفية شفافة، ويطلع في الرئيسية وعلى البطاقات اللي ترسلينها.'}</div><div class="err" id="lg-err" role="alert"></div>${has && !own ? `<label class="btn">${ic('upload')} تغيير الشعار${inp}</label>` : has ? `<div class="grid2"><label class="btn">${ic('upload')} تغيير الشعار${inp}</label><button class="btn bad" data-a="logoDel">${ic('trash')} حذف الشعار</button></div>` : `<label class="btn pri">${ic('upload')} إضافة الشعار${inp}</label>`}</div>`;
}
async function readLogo(file) {
  const h = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (![137, 80, 78, 71, 13, 10, 26, 10].every((v, i) => h[i] === v)) throw 'هذا الملف مو PNG. اطلبي من المصممة الشعار بصيغة PNG وخلفية شفافة.';
  const url = URL.createObjectURL(file); let img;
  try { img = await loadImg(url); } catch (e) { throw 'ما قدرت أفتح هذا الملف، جربي ملف ثاني.'; } finally { URL.revokeObjectURL(url); }
  const scan = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high'; draw(g); return [c, g.getImageData(0, 0, w, h).data]; };
  const r = Math.min(1, 1200 / Math.max(img.naturalWidth, img.naturalHeight)), W = Math.max(1, Math.round(img.naturalWidth * r)), H = Math.max(1, Math.round(img.naturalHeight * r));
  const [c, d] = scan(W, H, g => g.drawImage(img, 0, 0, W, H));
  let x0 = W, y0 = H, x1 = -1, y1 = -1, solid = 0, lum = 0;
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) if (d[i + 3] > 20) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; solid++; lum += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2]; }
  if (!solid) throw 'الصورة فاضية، ما فيها شعار.';
  const w = x1 - x0 + 1, hh = y1 - y0 + 1;
  if (1 - solid / (w * hh) < .06) throw 'خلفية الشعار مو شفافة. اطلبي من المصممة نسخة PNG بخلفية شفافة (بدون مربع أبيض وراه).';
  const k = Math.min(1, 640 / Math.max(w, hh)), [o] = scan(Math.max(1, Math.round(w * k)), Math.max(1, Math.round(hh * k)), g => g.drawImage(c, x0, y0, w, hh, 0, 0, Math.round(w * k), Math.round(hh * k)));
  return { logo: o.toDataURL('image/png'), light: lum / solid > 190 };
}
async function setLogo(file) {
  if (!file) return;
  const old = [S.settings.logo, S.settings.logoLight];
  try {
    const l = await readLogo(file); S.settings.logo = l.logo; S.settings.logoLight = l.light;
    if (!DEMO) { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { [S.settings.logo, S.settings.logoLight] = old; throw 'مساحة الحفظ ما تكفي، جربي شعار أصغر.'; } }
    drawOv(true); confetti(16); toast('انضاف شعارك');
  } catch (e) { const m = typeof e === 'string' ? e : 'ما قدرت أضيف الشعار، جربي ملف ثاني.', el = $('#lg-err'); if (el) el.textContent = m; else toast(m); }
}
/* يرسم الشعار داخل مربع، وإذا كان فاتح يحط وراه لون الثيم */
async function drawLogo(x, cx, cy, mw, mh, onPri) {
  const src = S.settings.logo || (BRAND && BRAND.logo); if (!src) return false;
  let i; try { i = await loadImg(src); } catch (e) { return false; }
  const chip = (!!S.settings.logo && S.settings.logoLight) !== !!onPri, p = chip ? 14 : 0, k = Math.min((mw - p * 2) / i.naturalWidth, (mh - p * 2) / i.naturalHeight), w = i.naturalWidth * k, h = i.naturalHeight * k;
  if (chip) { rr(x, cx - w / 2 - p * 1.6, cy - h / 2 - p, w + p * 3.2, h + p * 2, 20); x.fillStyle = onPri ? '#fff' : cv('--pri'); x.fill(); }
  x.drawImage(i, cx - w / 2, cy - h / 2, w, h); return true;
}

/* ---------- رسم البطاقات ---------- */
const FF = '"El Messiri","Segoe UI",system-ui,sans-serif';
const cv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
function canvas() { const c = document.createElement('canvas'); c.width = 1080; c.height = 1350; const x = c.getContext('2d'); x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; return [c, x]; }
function txt(x, s, px, y, size, color, bold, max = 860) {
  do { x.font = `${bold ? 700 : 400} ${size}px ${FF}`; size -= 2; } while (x.measureText(s).width > max && size > 26);
  if (x.measureText(s).width > max) { while (s.length > 1 && x.measureText(s + '…').width > max) s = s.slice(0, -1); s += '…'; }
  x.fillStyle = color; x.fillText(s, px, y);
}
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function cover(x, i, a, b, w, h) { const r = Math.max(w / i.naturalWidth, h / i.naturalHeight), sw = w / r, sh = h / r; x.drawImage(i, (i.naturalWidth - sw) / 2, (i.naturalHeight - sh) / 2, sw, sh, a, b, w, h); }
const toBlob = (c, type = 'image/png', q) => new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(), type, q));
async function fontsUp() { try { await Promise.all([document.fonts.load(`700 40px "El Messiri"`, 'حجز 0123'), document.fonts.load(`400 40px "El Messiri"`, 'حجز 0123')]); } catch (e) { /* خط الجهاز */ } }
function backdrop(x) { const g = x.createLinearGradient(0, 0, 0, 1350); g.addColorStop(0, cv('--soft2')); g.addColorStop(.6, cv('--soft')); g.addColorStop(1, cv('--bg')); x.fillStyle = g; x.fillRect(0, 0, 1080, 1350); }
async function art(x, y, h, k) {
  const n = BRAND ? hs(k) : { hair: 'hair-wide.webp', makeup: 'makeup-wide.webp', ads: 'pr-wide.webp' }[S.profile.field]; if (!BRAND && S.settings.logo) return drawLogo(x, 540, y + h / 2 - 10, 640, h - 70); if (!n || location.protocol === 'file:') return false;
  try { const i = await loadImg(BRAND ? n : await tint(n, clrNow())); if (!BRAND) { const H = Math.min(480, h - 70); y += (h - H) / 2 - 12; h = H; } const w = h * i.naturalWidth / i.naturalHeight; x.drawImage(i, (BRAND ? 590 : 540) - w / 2, y, w, h); return true; } catch (e) { return false; }
}
async function apptCard(b) {
  await fontsUp(); const [c, x] = canvas(), d = pd(b.date), P1 = cv('--pri'), P2 = cv('--pri-d'), T2 = cv('--tx2');
  backdrop(x); await art(x, 50, 560, hash(b.id));
  x.save(); x.shadowColor = 'rgba(40,20,30,.18)'; x.shadowBlur = 40; x.shadowOffsetY = 12; rr(x, 80, 560, 920, 700, 48); x.fillStyle = '#fff'; x.fill(); x.restore();
  txt(x, 'موعدك معنا', 540, 632, 46, T2);
  txt(x, b.name, 540, 712, 88, P2, 1, 820);
  txt(x, b.service, 540, 796, 52, P1, 1, 820);
  rr(x, 130, 852, 820, 200, 32); x.fillStyle = cv('--soft'); x.fill();
  x.fillStyle = cv('--soft2'); x.fillRect(539, 882, 2, 140);
  txt(x, DAYS[d.getDay()], 745, 916, 46, T2, 0, 370); txt(x, `${d.getDate()} ${MONTHS[d.getMonth()]}`, 745, 986, 62, P2, 1, 370);
  txt(x, 'الساعة', 335, 916, 46, T2, 0, 370); txt(x, fmtT(b.time), 335, 986, 62, P2, 1, 370);
  if (b.address) txt(x, b.address, 540, 1102, 42, T2, 0, 800);
  if (BRAND) await drawLogo(x, 185, 210, 270, 340);
  txt(x, S.profile.name, 540, 1192, 54, P1, 1, 800);
  return toBlob(c);
}
async function workCard(b) {
  await fontsUp(); const [c, x] = canvas(), get = async s => PH.thumb.has(`${b.id}|${s}`) ? loadImg(await phGet(`${b.id}|${s}`)) : null;
  const bf = await get('before'), af = await get('after');
  x.fillStyle = '#fff'; x.fillRect(0, 0, 1080, 1350);
  if (bf && af) {
    cover(x, bf, 543, 0, 537, 1190); cover(x, af, 0, 0, 537, 1190);
    [['قبل', 812], ['بعد', 268]].forEach(([t, p]) => { rr(x, p - 80, 1090, 160, 72, 36); x.fillStyle = 'rgba(255,255,255,.92)'; x.fill(); txt(x, t, p, 1126, 44, cv('--pri-d'), 1); });
  } else cover(x, af || bf, 0, 0, 1080, 1190);
  const bm = BRAND && !S.settings.logo; x.fillStyle = cv(bm ? '--pri-d' : '--pri'); x.fillRect(0, 1190, 1080, 160);
  if (bm) { const i = await loadImg(BRAND.mark), h = 140; x.drawImage(i, 880, 1200, h * i.naturalWidth / i.naturalHeight, h); }
  const lg = bm || await drawLogo(x, 880, 1270, 300, 124, true), tx0 = bm ? 540 : lg ? 380 : 540, mw = lg ? 620 : 860;
  txt(x, S.profile.name, tx0, 1246, 58, '#fff', 1, mw); txt(x, BRAND ? 'من أعمالي' : b.service, tx0, 1306, 40, 'rgba(255,255,255,.88)', 0, mw);
  return toBlob(c, 'image/jpeg', .9);
}
async function sumCard(k) {
  await fontsUp(); const [c, x] = canvas(), r = summary(k), P1 = cv('--pri'), P2 = cv('--pri-d'), T2 = cv('--tx2');
  backdrop(x); const a = await art(x, 40, BRAND ? 500 : 470, +k.slice(5)), y = a ? 0 : -140;
  x.save(); x.shadowColor = 'rgba(40,20,30,.18)'; x.shadowBlur = 40; x.shadowOffsetY = 12; rr(x, 80, 470 + y, 920, 790 - y / 2, 48); x.fillStyle = '#fff'; x.fill(); x.restore();
  txt(x, `حصاد ${r.name}`, 540, 550 + y, 64, P2, 1);
  txt(x, String(r.n), 540, 720 + y, 230, P1, 1);
  txt(x, r.n >= 3 && r.n <= 10 ? 'حجوزات' : 'حجز', 540, 850 + y, 54, T2);
  if (r.top) { rr(x, 130, 910 + y, 820, 180, 32); x.fillStyle = cv('--soft'); x.fill(); const one = S.settings.services.length < 2; txt(x, one ? 'أكثر يوم مزدحم' : 'أكثر خدمة انطلبت', 540, 962 + y, 42, T2); txt(x, one ? r.day[0] : r.top[0], 540, 1032 + y, 60, P2, 1, 760); }
  if (BRAND) await drawLogo(x, 185, 210, 270, 340);
  txt(x, S.profile.name, 540, 1180 + y / 2, 56, P1, 1);
  return toBlob(c);
}

/* ---------- المشاركة ---------- */
let CARD = null;
async function cardSheet(title, make, file, o = {}) {
  CARD = null;
  sheet(`<h3>${title}</h3><div class="cprev" id="cprev"><div class="sub">نجهز البطاقة...</div></div>${o.note ? `<div class="sub" style="margin:8px 0">${o.note}</div>` : ''}<div class="grid2" style="margin-top:8px"><button class="btn pri" id="c-share" data-a="cardShare" disabled>${ic('share')} إرسال</button><button class="btn" id="c-save" data-a="cardSave" disabled>${ic('download')} حفظ الصورة</button></div>`);
  try {
    const bl = await make(), box = $('#cprev'); if (!box) return;
    const url = URL.createObjectURL(bl); CARD = { file: new File([bl], file, { type: bl.type }), url };
    box.innerHTML = `<img src="${url}" alt="${title}">`; $('#c-share').disabled = $('#c-save').disabled = false;
  } catch (e) { const box = $('#cprev'); if (box) box.innerHTML = '<div class="err">ما قدرت أجهز البطاقة، سكري النافذة وجربي مرة ثانية</div>'; }
}
function cardSave() { if (!CARD) return; const a = document.createElement('a'); a.href = CARD.url; a.download = CARD.file.name; document.body.appendChild(a); a.click(); a.remove(); toast('نزلت الصورة في جوالك'); }
async function cardShare() {
  if (!CARD) return;
  const d = { files: [CARD.file] };
  if (navigator.canShare && navigator.canShare(d)) { try { await navigator.share(d); } catch (e) { if (e.name !== 'AbortError') cardSave(); } } else { cardSave(); toast('نزلت الصورة، أرفقيها في الواتساب'); }
}

/* ---------- إرسال البيانات على البريد ---------- */
function mailData() {
  const to = (S.profile.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
    return sheet(`<h3>اكتبي بريدك أول</h3><label class="fld"><span>الإيميل</span><input id="m-to" type="email" inputmode="email" autocomplete="email" value="${esc(to)}"></label><div class="err" id="m-err" role="alert"></div><button class="btn pri" data-a="mailSave">حفظ ومتابعة</button>`);
  }
  sheet(`<h3>إرسال بياناتك على بريدك</h3><div class="sub" style="margin-bottom:10px">نجهز ملف فيه كل حجوزاتك (بدون الصور). اضغطي الزر، اختاري تطبيق البريد، والصقي بريدك في خانة «إلى»، نسخناه لك: <b dir="ltr">${esc(to)}</b></div><button class="btn pri" data-a="mailGo">${ic('mail')} جهزي الرسالة</button>`);
}
async function mailGo() {
  const to = S.profile.email.trim(), day = ymd(new Date()), title = `نسخة حجوزاتي ${day}`;
  const f = new File([JSON.stringify({ app: 'hajozati', v: 1, exported: new Date().toISOString(), data: S })], `hajozati-backup-${day}.txt`, { type: 'text/plain' });
  try { navigator.clipboard.writeText(to).catch(() => { }); } catch (e) { /* النسخ غير مدعوم */ }
  const done = () => { S.settings.lastBackup = Date.now(); save(); closeSheet(); if (!OV.length) render(); };
  if (navigator.canShare && navigator.canShare({ files: [f] })) {
    try { await navigator.share({ files: [f], title, text: title }); done(); toast('تم تجهيز الرسالة'); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const u = URL.createObjectURL(f), l = document.createElement('a'); l.href = u; l.download = f.name; document.body.appendChild(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  done(); toast('نزل الملف، أرفقيه في الرسالة');
  setTimeout(() => { location.href = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(title)}&body=${encodeURIComponent('أرفقي ملف ' + f.name + ' من التنزيلات ثم أرسلي.')}`; }, 700);
}

/* ---------- ملخص الشهر ---------- */
function summary(k) {
  const l = monthOf(k), d = pd(k + '-01'), pk = ymd(new Date(d.getFullYear(), d.getMonth() - 1, 1)).slice(0, 7), p = monthOf(pk);
  const top = f => Object.entries(l.reduce((m, b) => { const v = f(b); m[v] = (m[v] || 0) + 1; return m; }, {})).sort((a, b) => b[1] - a[1])[0];
  const ids = new Set(l.map(b => waNum(b.phone) || b.name));
  const ret = [...ids].map(id => { const all = S.bookings.filter(b => active(b) && (waNum(b.phone) || b.name) === id && b.date.slice(0, 7) <= k); return [all[all.length - 1].name, all.length]; }).filter(x => x[1] > 1).sort((a, b) => b[1] - a[1])[0];
  const sum = a => a.reduce((s, b) => s + (+b.paid || 0), 0);
  return { name: MONTHS[d.getMonth()], prev: MONTHS[pd(pk + '-01').getMonth()], n: l.length, pn: p.length, got: sum(l), pgot: sum(p), left: l.reduce((s, b) => s + rem(b), 0), top: top(b => b.service), day: top(b => DAYS[pd(b.date).getDay()]), ret };
}
function openSummary(k) { U.sum = k || ymd(todayD()).slice(0, 7); push({ html: sumHtml }); }
function sumHtml() {
  const k = U.sum, r = summary(k), cur = k >= ymd(todayD()).slice(0, 7), df = r.n - r.pn;
  const row = (t, v, s) => `<div class="kv"><span>${t}</span><b>${v}${s ? `<small> ${s}</small>` : ''}</b></div>`;
  return `${topBar('ملخص الشهر')}<div class="pad"><div class="nv"><button data-a="sumN" data-n="-1" aria-label="الشهر السابق">${ic('arrow')}</button><b>${r.name} ${k.slice(0, 4)}</b><button data-a="sumN" data-n="1" aria-label="الشهر التالي" ${cur ? 'disabled style="opacity:.3"' : ''}>${ic('arrow', 'fl')}</button></div>
  ${r.n ? `<div class="sumh" ${BRAND ? `style="--hs:url(${hs(+k.slice(5))})"` : ''}><b>${r.n}</b><span>${r.n >= 3 && r.n <= 10 ? 'حجوزات' : 'حجز'} في ${r.name}</span>${r.pn ? `<small>${df > 0 ? `أكثر من ${r.prev} بـ ${cnt(df)}` : df < 0 ? `أقل من ${r.prev} بـ ${cnt(-df)}` : `نفس عدد ${r.prev}`}</small>` : ''}</div>
  <div class="card">${row('المستلم', money(r.got))}${r.pgot ? row(`المستلم في ${r.prev}`, money(r.pgot)) : ''}${row('المتبقي على العميلات', money(r.left))}</div>
  <div class="card">${S.settings.services.length > 1 ? row('أكثر خدمة انطلبت', esc(r.top[0]), `(${r.top[1]})`) : ''}${row('أكثر يوم مزدحم', r.day[0], `(${r.day[1]})`)}${r.ret ? row('أكثر عميلة رجعت لك', esc(r.ret[0]), `(${cnt(r.ret[1])})`) : ''}</div>
  <button class="btn pri" data-a="shareSum" data-k="${k}">${ic('share')} بطاقة للمشاركة</button>` : empty(`ما فيه حجوزات في ${r.name}`)}</div>`;
}

/* ---------- أفعال الإضافات ---------- */
const EXTRA = {
  mailData: () => mailData(), mailGo: () => mailGo(),
  mailSave: () => { const v = $('#m-to').value.trim(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { $('#m-err').textContent = 'اكتبي إيميل صحيح'; return; } S.profile.email = v; save(); if (OV.length) drawOv(true); mailData(); },
  logoDel: () => ask('تبين تحذفين الشعار؟', 'احذفي', () => { S.settings.logo = ''; S.settings.logoLight = false; save(); drawOv(true); toast('انحذف الشعار'); }, true),
  partyX: (d, e) => { if (e.target.closest('.pyc') && !e.target.closest('button')) return; partyOff(); },
  finish: d => { const b = S.bookings.find(x => x.id === d.id); b.status = 'done'; save(); render(); partyDone(b); },
  goal: () => openGoal(),
  goalSet: d => { $('#g-n').value = d.n; },
  goalSave: () => { const n = Math.round(+$('#g-n').value); if (!(n > 0 && n < 1000)) { $('#g-err').textContent = 'اكتبي رقم من 1 إلى 999'; return; } S.settings.goal = n; save(); closeSheet(); U.anim = true; if (OV.length) drawOv(true); else render(); toast('انحفظ هدفك'); },
  goalOff: () => { S.settings.goal = 0; save(); closeSheet(); if (OV.length) drawOv(true); else render(); },
  album: () => openAlbum(), sec: d => openSec(d.k), secNew: () => albSheet(), secEdit: () => albSheet(U.sec), aeSave: () => aeSave(), secDel: () => secDel(),
  secKeep: () => secDrop(U.ae.old), secAll: () => secDrop(U.ae.old, true),
  aeCov: d => { if (d.t === 'pic') return aeImg(pic({ id: d.id })); U.ae.cov = d.t === 'auto' ? null : d.t === 'none' ? { t: 'none' } : { t: 'stk', v: d.v }; aePrev(); }, photo: d => openPhoto(d.id),
  phDel: d => delPhoto(d.id),
  phDelOk: d => { closeSheet(); phDel(`${d.id}|${d.s}`).then(() => { if (PH.thumb.has(d.id + '|before') || PH.thumb.has(d.id + '|after')) drawOv(true); else { S.album = S.album.filter(w => w.id !== d.id); save(); back(); } toast('انحذفت الصورة'); }).catch(() => toast('ما انحذفت الصورة، جربي مرة ثانية')); },
  card: d => { const b = S.bookings.find(x => x.id === d.id); cardSheet('بطاقة الموعد', () => apptCard(b), `موعد-${b.date}.png`, { note: 'اضغطي إرسال، اختاري الواتساب، ثم اسم العميلة.' }); },
  shareWork: d => { const b = S.album.find(x => x.id === d.id); cardSheet('شاركي عملك', () => workCard(b), `عمل-${b.date}.jpg`, { note: 'اسم العميلة ما يطلع في الصورة. استأذنيها قبل النشر.' }); },
  summary: () => openSummary(), sumN: d => { const x = pd(U.sum + '-01'); U.sum = ymd(new Date(x.getFullYear(), x.getMonth() + +d.n, 1)).slice(0, 7); drawOv(true); },
  sumPrev: () => { const x = todayD(); openSummary(ymd(new Date(x.getFullYear(), x.getMonth() - 1, 1)).slice(0, 7)); },
  shareSum: d => cardSheet('بطاقة الشهر', () => sumCard(d.k), `ملخص-${d.k}.png`, { note: 'البطاقة ما فيها دخلك ولا أسماء العميلات.' }),
  cardShare: () => cardShare(), cardSave: () => cardSave()
};
document.addEventListener('change', e => { const t = e.target; if (t.dataset && t.dataset.ph) { addPhoto(t.dataset.id, t.dataset.ph, t.files[0]); } else if (t.dataset && t.dataset.cov) { const f = t.files[0]; t.value = ''; if (f) aeImg(f, true); } else if (t.dataset && t.dataset.alb !== undefined) { const f = [...t.files]; t.value = ''; if (f.length) addWorks(f, t.dataset.alb); } else if (t.dataset && t.dataset.logo) { const f = t.files[0]; t.value = ''; setLogo(f); } });
/* تحديث خط اليوم كل دقيقة */
setInterval(() => { if (S && S.profile && U.tab === 'home' && !OV.length && !$('#sheet').innerHTML && !$('#party').innerHTML && !document.hidden) render(); }, 60000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && S && S.profile && U.tab === 'home' && !OV.length && !$('#sheet').innerHTML && !$('#party').innerHTML) render(); });

/* ---------- لون التطبيق ---------- */
const CLR = { orange: ['برتقالي', 'C4461A'], brown: ['بني وردي', '8E5A52'], pink: ['وردي ترابي', 'AD5268'], wine: ['عنابي', '7A2E3E'], petrol: ['بترولي', '2A6577'], navy: ['كحلي', '34466B'] };
const isAds = () => theField() === 'ads';
/* البرتقالي لون أيقونات الإعلانات، ويطلع لمجال الإعلانات فقط */
const clrNow = () => { const k = S.profile ? S.settings.color : U.onb && U.onb.color; return CLR[k] && (k !== 'orange' || isAds()) ? k : isAds() ? 'orange' : 'brown'; };
const clrRow = v => `<div class="clrs">${Object.entries(CLR).filter(([k]) => k !== 'orange' || isAds()).map(([k, [n, h]]) => `<button type="button" class="clr ${v === k ? 'on' : ''}" data-a="clr" data-k="${k}" aria-pressed="${v === k}"><i style="background:#${h}">${v === k ? ic('check') : ''}</i>${n}</button>`).join('')}</div>`;
/* الأيقونات مرسومة بالبني (والإعلانات بألوانها)، ونلوّنها هنا بلون صاحبة الحساب */
const TN = {}, RV = new Map(); let TK = 'brown', TA = false;
const isPr = n => /^(pr-|st-pr(?!otein))/.test(n), keep = (n, k) => isPr(n) ? k === 'orange' || !isAds() : k === 'brown';
const icn = n => (!keep(n, TK) && TN[TK] && TN[TK][n]) || n;
const HPICS = ['hair-all.webp', 'makeup-all.webp', 'h-dryer.png', 'h-brush.png', 'h-scis.png', 'mk-lipstick.png', 'mk-palette.png', 'mk-mascara.png', ...['cut', 'dry', 'dye', 'wavy', 'keratin', 'protein', 'style', 'bride', 'care', 'evening', 'mbride', 'light', 'trial', 'lash', 'brow', 'nail', 'skin', 'lips', 'mk'].map(k => `st-${k}.webp`), 'mk-nail.png', 'hair-wide.webp', 'makeup-wide.webp'];
const APICS = ['pr-row.webp', 'pr-mega.png', 'pr-target.png', 'pr-phone.png', ...PRS.map(k => `st-pr${k}.webp`), 'pr-wide.webp'], PICS = [...HPICS, ...APICS];
async function tint(n, k) {
  if (keep(n, k)) return n;
  const m = TN[k] = TN[k] || {}; if (m[n]) return m[n];
  try {
    const i = await loadImg(n).catch(() => new Promise(r => setTimeout(r, 400)).then(() => loadImg(n))), c = document.createElement('canvas'); c.width = i.naturalWidth; c.height = i.naturalHeight;
    const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), p = d.data;
    const F = [255, 250, 247], h = parseInt(CLR[k][1], 16), C = [h >> 16, h >> 8 & 255, h & 255], mx = (t, w) => C.map((v, q) => v + (w[q] - v) * t);
    const lut = new Uint8ClampedArray(768);
    if (isPr(n)) { const st = [[0, mx(.6, [20, 16, 18])], [142, C], [194, mx(.5, F)], [219, mx(.76, F)], [253, F], [256, F]]; for (let l = 0; l < 256; l++) { const j = st.findIndex(s => s[0] > l), a = st[j - 1], b = st[j], t = (l - a[0]) / (b[0] - a[0]); for (let q = 0; q < 3; q++) lut[l * 3 + q] = a[1][q] + (b[1][q] - a[1][q]) * t; } }
    for (let j = 0; j < p.length; j += 4) {
      if (!p[j + 3]) continue;
      if (isPr(n)) { const l = Math.round(p[j] * .2126 + p[j + 1] * .7152 + p[j + 2] * .0722) * 3; p[j] = lut[l]; p[j + 1] = lut[l + 1]; p[j + 2] = lut[l + 2]; continue; }
      const t = Math.min(1, Math.max(0, (752 - p[j] - p[j + 1] - p[j + 2]) / 438)); for (let q = 0; q < 3; q++) p[j + q] = F[q] + t * (C[q] - F[q]);
    }
    x.putImageData(d, 0, 0); m[n] = c.toDataURL('image/webp', .92); RV.set(m[n], n); return m[n];
  } catch (e) { return n; }
}
function repaint() { document.querySelectorAll('img').forEach(i => { const s = i.getAttribute('src'), n = RV.get(s) || s, w = icn(n); if (PICS.includes(n) && w !== s) i.setAttribute('src', w); }); }
async function skin() {
  if (BRAND) return; const k = clrNow(), a = isAds(); document.documentElement.dataset.clr = k; if (k === TK && a === TA) return; TK = k; TA = a;
  const L = S.profile ? (a ? APICS : [...HPICS.slice(2), ...HPICS.slice(0, 2)]) : [...HPICS.slice(0, 2), ...APICS.slice(0, 1), ...HPICS.slice(2), ...APICS.slice(1)];
  for (let j = 0; j < L.length; j++) { if (TK !== k || TA !== a) return; await tint(L[j], k); if (j === 2 || j === 8) repaint(); }
  repaint();
}
