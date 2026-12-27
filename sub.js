/* ---------- الاشتراك وأكواد التفعيل ---------- */
const PLANS = { m: { n: 'باقة الشهر', days: 30, price: 25 }, y: { n: 'باقة السنة', days: 365, price: 199 }, t: { n: 'تجربة', days: 7 } };
const STORE = 'https://mashail-des.com';
const subFree = () => BRAND || (DEMO && !new URLSearchParams(location.search).get('sub'));
const subLeft = () => S.sub ? Math.ceil((S.sub.end - Date.now()) / 864e5) : 0;
const subOk = () => subFree() || subLeft() > 0;
const daysTxt = n => n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? `${n} أيام` : `${n} يوم`;
function subClean(o) { return o && Number.isFinite(o.end) && PLANS[o.plan] ? { end: o.end, plan: o.plan, used: (Array.isArray(o.used) ? o.used : []).filter(h => /^[myt]:[0-9a-f]{20}$/.test(h)) } : null; }
/* عند الاسترجاع: ناخذ الاشتراك الأطول، وما يرجع كود مستخدم */
function subJoin(a, b) { if (!a || !b) return a || b; const l = a.end >= b.end ? a : b; return { ...l, used: [...new Set([...a.used, ...b.used])] }; }
async function subUse(raw) {
  const c = String(raw).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!c) return 'اكتبي كود التفعيل';
  const k = c[0].toLowerCase(), bad = 'الكود مو صحيح. انسخيه كامل من رسالة الشراء';
  if (c.length !== 16 || !CODES[k]) return bad;
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('hajozati|' + c));
  const h = [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 20), used = S.sub ? S.sub.used : [];
  if (!CODES[k].includes(h)) return bad;
  if (used.includes(k + ':' + h)) return 'هذا الكود استخدمتيه من قبل';
  if (k === 't' && S.sub) return 'كود التجربة للمشتركات الجدد فقط';
  S.sub = { plan: k, end: Math.max(Date.now(), S.sub ? S.sub.end : 0) + PLANS[k].days * 864e5, used: [...used, k + ':' + h] };
  save(); return '';
}
function subAlert() {
  if (subFree()) return null;
  const n = subLeft();
  if (!S.sub) return { k: 'card', t: 'فعّلي اشتراكك عشان تضيفين حجوزاتك', go: 'sub' };
  if (n <= 0) return { k: 'card', t: 'انتهى اشتراكك. جدديه عشان تضيفين حجوزات', go: 'sub' };
  return n <= 5 ? { k: 'card', t: `باقي على اشتراكك ${daysTxt(n)}`, go: 'sub' } : null;
}
function subHtml() {
  const n = subLeft(), e = S.sub && new Date(S.sub.end), st = !S.sub ? ['ما تفعّل اشتراكك للحين', 'اختاري باقتك، واكتبي كود التفعيل اللي يوصلك.']
    : n > 0 ? [`باقي لك ${daysTxt(n)}`, `${PLANS[S.sub.plan].n}، تنتهي ${fmtD(e)} ${e.getFullYear()}`] : ['انتهى اشتراكك', 'حجوزاتك وصورك باقية عندك وتقدرين تشوفينها. جددي عشان تضيفين حجوزات جديدة.'];
  const plan = (k, note, tag) => `<div class="plan ${tag ? 'best' : ''}">${tag ? `<em>${tag}</em>` : ''}<b>${PLANS[k].n}</b><div class="pr"><strong>${PLANS[k].price}</strong> ريال</div><small>${note}</small></div>`;
  return `${topBar('اشتراكي')}<div class="pad"><div class="card subst ${n > 0 ? 'ok' : ''}">${ic(n > 0 ? 'check' : 'card')}<div><b>${st[0]}</b><span>${st[1]}</span></div></div>
  <h2 class="sec">الباقات</h2><div class="plans">${plan('m', 'لمدة 30 يوم')}${plan('y', 'لمدة 365 يوم<br>بدل <s>300</s> ريال', 'توفرين 101 ريال')}</div>
  <div class="sub" style="margin:8px 0 12px">الباقتين فيها كل المميزات. الدفع مرة وحدة، وما ينسحب منك شي تلقائي.</div>
  <a class="btn pri" href="${STORE}" target="_blank" rel="noopener">اشتركي من المتجر</a>
  <h2 class="sec">كود التفعيل</h2><label class="fld"><span>الصقي الكود اللي وصلك بعد الشراء</span><input id="sb-code" class="code" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX-XXXX"></label><div class="err" id="sb-err" role="alert"></div>
  <button class="btn pri" data-a="subGo">تفعيل</button>${n > 0 ? '<div class="sub" style="margin-top:8px">إذا جددتي قبل ما ينتهي، تنضاف المدة الجديدة على الباقي لك.</div>' : ''}</div>`;
}
const needSub = fn => d => { if (subOk()) return fn(d); push({ html: subHtml }); toast(S.sub ? 'انتهى اشتراكك' : 'فعّلي اشتراكك أول'); };
Object.assign(EXTRA, {
  add: needSub(() => openForm(null, {})),
  addOn: needSub(d => openForm(null, { date: d.d })),
  again: needSub(d => { const c = customers().find(x => x.key === decodeURIComponent(d.k)); openForm(null, { name: c.name, phone: c.phone }); }),
  sub: () => push({ html: subHtml }),
  subGo: async () => {
    const er = $('#sb-err'); let m;
    try { m = await subUse($('#sb-code').value); } catch (e) { m = 'ما قدرنا نفحص الكود. افتحي التطبيق من رابطه الأصلي وجربي مرة ثانية'; }
    if (m) { er.textContent = m; return; }
    drawOv(); render(); party('تفعّل اشتراكك', `باقي لك ${daysTxt(subLeft())}`);
  }
});
