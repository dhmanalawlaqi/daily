/* Shared behaviour for every day page of يومي الهندسي.
   A day page calls Daily.init({...}) plus Daily.sayList / Daily.drillList / Daily.quiz with its own data. */
window.Daily = (function () {
  const $ = s => document.querySelector(s);
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  function say(t, rate) {
    try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(t); u.lang = 'en-US'; u.rate = rate; speechSynthesis.speak(u); } catch (e) {}
  }
  // arr: [[english, arabic], ...]; a leading "A: " / "B: " is not spoken
  function sayList(sel, arr) {
    const el = $(sel); if (!el) return;
    el.innerHTML = arr.map((s, i) => `<div class="sent e"><div class="say"><button data-s="${i}" data-r="0.9">استمع</button><button data-s="${i}" data-r="0.6">ببطء</button></div><div class="en">${esc(s[0])}</div><div class="ar">${esc(s[1])}</div></div>`).join('');
    el.addEventListener('click', e => { const b = e.target.closest('button'); if (b) say(arr[b.dataset.s][0].replace(/^[AB]: /, ''), +b.dataset.r); });
  }
  // arr: [[arabic prompt, english answer], ...]
  function drillList(sel, arr) {
    const el = $(sel); if (!el) return;
    el.innerHTML = arr.map(d => `<details><summary>${esc(d[0])}</summary><p class="en" style="font-size:19px;text-align:left;margin:8px 0 0">${esc(d[1])}</p></details>`).join('');
  }
  // reading passage. arr: [[english sentence, arabic translation, optional structure note], ...]
  // in the note, [word] is shown as an English bold word.
  function reading(sel, arr) {
    const el = $(sel); if (!el) return;
    const note = t => esc(t).replace(/\[([^\]]+)\]/g, '<b class="en">$1</b>');
    const all = arr.map(s => s[0]).join(' ');
    el.classList.add('rd');
    el.innerHTML = `<div class="say rdbar"><button data-all="0.85">🔊 اسمع النص</button><button data-all="0.6">ببطء</button></div>
      <p class="en rdp">${arr.map((s, i) => `<span data-i="${i}">${esc(s[0])}</span>`).join(' ')}</p>
      <p class="rdh">اقرأ النص بصوت عالي، وحاول تفهمه لحالك أول. اضغط على أي جملة تسمعها. بعدين افتح الترجمة وشوف هل فهمك صح.</p>
      <details><summary>الترجمة كاملة</summary><p class="rdar">${arr.map(s => esc(s[1])).join(' ')}</p></details>
      <details><summary>افهمه جملة جملة: الترجمة وتركيب الجملة</summary>${arr.map((s, i) => `<div class="rds"><div class="say"><button data-s="${i}" data-r="0.85">استمع</button><button data-s="${i}" data-r="0.6">ببطء</button></div><div class="en">${esc(s[0])}</div><div class="ar">${esc(s[1])}</div>${s[2] ? `<div class="rdn">🧩 ${note(s[2])}</div>` : ''}</div>`).join('')}</details>`;
    const mark = i => el.querySelectorAll('.rdp span').forEach(x => x.classList.toggle('on', +x.dataset.i === i));
    el.addEventListener('click', e => {
      const sp = e.target.closest('.rdp span');
      if (sp) { mark(+sp.dataset.i); say(arr[sp.dataset.i][0], 0.85); return; }
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.all) { mark(-1); say(all, +b.dataset.all); }
      else { mark(+b.dataset.s); say(arr[b.dataset.s][0], +b.dataset.r); }
    });
  }
  // buttons inside sel carry data-a="1" on the right answer
  function quiz(sel, fbSel, okText, noText) {
    const el = $(sel); if (!el) return;
    el.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b) return;
      el.querySelectorAll('button').forEach(x => x.className = '');
      const ok = b.dataset.a === '1'; b.className = ok ? 'ok' : 'no';
      $(fbSel).textContent = ok ? okText : noText;
    });
  }
  // o = {date:'2026-12-02', lesson:1, total:74, stations:[[id, cls, name, minutes], ...]}
  function init(o) {
    const tr = $('#track');
    if (tr) tr.innerHTML = Array.from({ length: o.total || 74 }, (_, i) => `<i class="${i < o.lesson ? 'on' : ''}"></i>`).join('');
    const key = 'daily-' + o.date;
    let st = []; try { st = JSON.parse(localStorage.getItem(key) || '[]'); } catch (e) {}
    const S = o.stations;
    function render() {
      const chk = $('#check'), plan = $('#plan');
      if (chk) chk.innerHTML = S.map((s, i) => `<label><input type="checkbox" data-i="${i}" ${st[i] ? 'checked' : ''}>${esc(s[2])}</label>`).join('');
      if (plan) plan.innerHTML = S.map((s, i) => `<a href="#${s[0]}" class="${s[1]}"><span class="n">${i + 1}</span><span>${esc(s[2])}</span><span class="m">${st[i] ? '<span class="ok">✓</span>' : esc(s[3])}</span></a>`).join('');
      const n = st.filter(Boolean).length; const d = $('#doneN'); if (d) d.textContent = n + '/' + S.length;
      S.forEach((s, i) => { const el = document.getElementById(s[0]); if (el) el.classList.toggle('done', !!st[i]); });
      const end = $('#end'); if (end) end.classList.toggle('done', n === S.length);
      const all = $('#markAll'); if (all) all.textContent = n === S.length ? '↺ إلغاء التعليم على الكل' : '✓ علّم على الكل';
    }
    const save = () => { try { localStorage.setItem(key, JSON.stringify(st)); } catch (x) {} render(); };
    const chk = $('#check');
    if (chk) {
      chk.addEventListener('change', e => { st[+e.target.dataset.i] = e.target.checked; save(); });
      const b = document.createElement('button'); b.id = 'markAll'; b.type = 'button'; b.className = 'markall';
      b.addEventListener('click', () => { const full = st.filter(Boolean).length === S.length; st = S.map(() => !full); save(); });
      chk.after(b);
    }
    render();
    // remember this day's station names so tomorrow's page can say what was missed
    try { localStorage.setItem('daily-meta-' + o.date, JSON.stringify(S.map(s => [s[0], s[2]]))); } catch (e) {}
    yesterday(o.date);
    dayNav(o.date);
    // streak: count consecutive days with at least one station done
    try {
      let n = 0; const d = new Date(o.date + 'T12:00:00');
      for (;;) { const k = 'daily-' + d.toISOString().slice(0, 10); const v = JSON.parse(localStorage.getItem(k) || '[]'); if (!v.some(Boolean)) break; n++; d.setDate(d.getDate() - 1); }
      const s = $('#streak'); if (s) s.textContent = Math.max(n, 0);
    } catch (e) {}
  }
  // previous / next day buttons after the last section; a future day is shown but locked until its date
  function dayNav(date) {
    const n = new Date(), today = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
    const nice = d => new Date(d + 'T12:00:00').toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long' });
    fetch('../../days.json', { cache: 'no-store' }).then(r => r.json()).then(L => {
      const all = L.map(x => x.date).sort();
      const prev = all.filter(d => d < date).pop(), next = all.find(d => d > date);
      const btn = (d, cls, label) => {
        if (!d) return `<span class="dn ${cls} off"><small>${label}</small>ما فيه</span>`;
        if (d > today) return `<span class="dn ${cls} off"><small>${label}</small>${esc(nice(d))}<em>يفتح في يومه 🔒</em></span>`;
        return `<a class="dn ${cls}" href="../${esc(d)}/"><small>${label}</small>${esc(nice(d))}</a>`;
      };
      const nav = document.createElement('nav'); nav.className = 'daynav';
      nav.innerHTML = btn(prev, 'prev', '→ اليوم السابق') + `<a class="dn mid" href="../../archive.html">الأرشيف</a>` + btn(next, 'next', 'اليوم التالي ←');
      const end = $('#end'); if (end) end.after(nav); else document.body.append(nav);
    }).catch(() => {});
  }
  // banner at the top: what was left unticked on the previous day
  function yesterday(date) {
    fetch('../../days.json', { cache: 'no-store' }).then(r => r.json()).then(L => {
      const prev = L.map(x => x.date).filter(d => d < date).sort().pop();
      if (!prev) return;
      let st = [], meta = null;
      try { st = JSON.parse(localStorage.getItem('daily-' + prev) || '[]'); meta = JSON.parse(localStorage.getItem('daily-meta-' + prev) || 'null'); } catch (e) {}
      const link = `../${prev}/`;
      const nice = new Date(prev + 'T12:00:00').toLocaleDateString('ar', { weekday: 'long', day: 'numeric', month: 'long' });
      let cls = 'warn', html;
      if (!meta) {
        html = `<b>⚠️ ما فتحت درس أمس (${esc(nice)}) أبدًا.</b> فاتك يوم كامل، <a href="${link}">ارجع له الحين</a> وبعدها كمّل يومك.`;
      } else {
        const miss = meta.filter((m, i) => !st[i]);
        if (!miss.length) { cls = 'good'; html = `<b>👏 خلصت كل شي أمس (${esc(nice)}).</b> كمّل على نفس المستوى.`; }
        else html = `<b>⚠️ أمس (${esc(nice)}) ما علّمت على ${miss.length} من ${meta.length}:</b> ` +
          miss.map(m => `<a href="${link}#${esc(m[0])}">${esc(m[1])}</a>`).join('، ') + '. ارجع واقرأها، وعلّم عليها لما تخلص.';
      }
      const box = document.createElement('div'); box.className = 'yday ' + cls; box.innerHTML = html;
      const plan = $('#plan'); const sec = plan && plan.closest('section');
      if (sec) sec.parentNode.insertBefore(box, sec); else document.body.prepend(box);
    }).catch(() => {});
  }
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('../../sw.js', { scope: '../../' }).catch(() => {});
  return { $, esc, say, sayList, drillList, reading, quiz, init };
})();
