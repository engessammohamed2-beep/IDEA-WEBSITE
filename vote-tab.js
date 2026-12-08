/* IDEA-EG — Live voting tab inside quiz-admin.html
   Adds a "التصويت" tab next to الإعدادات / الأسئلة / الفرق / التشغيل والنتائج.
   Requires: js/supabase-init.js, js/qr.js, js/qrcode-lib.js, js/xlsx.full.min.js (already on the page)
   and vote-core.js (loaded just before this file).
   Nothing here touches the quiz: the quiz's own functions are only wrapped, never replaced in logic. */
(function () {
  'use strict';
  if (!window.VQ || typeof window.getSupabaseClient !== 'function') return;
  var VQ = window.VQ;
  var h = VQ.h;
  var $ = function (i) { return document.getElementById(i); };

  var VSESSIONS = [], VSESS = null, VPOLLS = [], VRUN = null, VEDIT = null, VEDITOR = '', VREADY = false;

  /* ---------------------------------------------------------------- css */
  var css = ''
    + '#v-tabs .mini-btn.on{background:#E8631E;color:#fff;border-color:#E8631E}'
    + '[data-vtab]{display:none}[data-vtab].on{display:block}'
    + '.v-card{border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:10px;background:#fff}'
    + '.v-card.current{border-color:#E8631E;box-shadow:0 0 0 2px #FCE7DA}'
    + '.v-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
    + '.v-in{width:100%;padding:8px;border:1px solid var(--line);border-radius:5px;font-family:inherit;font-size:.92rem}'
    + '.v-lbl{font-size:.8rem;color:var(--ink-soft);display:block;margin-top:8px}'
    + '.v-opt{display:flex;gap:8px;align-items:center;margin:4px 0}'
    + '.v-opt input{flex:1;padding:7px;border:1px solid var(--line);border-radius:5px}'
    + '.v-bar{margin:6px 0}'
    + '.v-barlbl{display:flex;justify-content:space-between;font-size:.82rem;margin-bottom:3px;color:var(--ink-soft)}'
    + '.v-track{background:var(--paper-2);border-radius:8px;height:14px;overflow:hidden}'
    + '.v-fill{background:#E8631E;height:100%;width:0;transition:width .5s ease;border-radius:8px}'
    + '.v-stats{display:flex;gap:12px;flex-wrap:wrap;margin:10px 0}'
    + '.v-stats .s{background:var(--paper-2);border-radius:10px;padding:10px 14px;text-align:center;min-width:96px}'
    + '.v-stats .s b{display:block;font-size:1.35rem}'
    + '.v-tag{display:inline-block;border-radius:6px;padding:2px 8px;font-size:.74rem;font-weight:700}'
    + '.v-tag.live{background:#DCFCE7;color:#166534}.v-tag.draft{background:#F2EFE6;color:#6b6b62}.v-tag.closed{background:#FEE2E2;color:#991B1B}'
    + '.v-join{display:flex;gap:18px;flex-wrap:wrap;align-items:flex-start;margin-top:10px}'
    + '.v-qr{background:#fff;border:1px solid var(--line);border-radius:10px;padding:8px}'
    + '.v-qr img{width:132px;height:132px;display:block}'
    + '.v-link{font-size:.8rem;margin:5px 0;direction:ltr;word-break:break-all;font-family:var(--font-mono)}'
    + '.v-code{font-family:var(--font-mono);font-size:1.7rem;letter-spacing:.2rem}'
    + '.v-note{background:#FFF7ED;border:1px solid #FCD9B6;border-radius:10px;padding:14px;font-size:.9rem;line-height:1.7}';

  /* ---------------------------------------------------------------- markup */
  function buildMarkup() {
    var tabs = $('qz-tabs');
    if (!tabs) return false;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mini-btn';
    btn.setAttribute('data-t', 'vote');
    btn.textContent = 'التصويت';
    btn.onclick = function () { window.tab('vote'); };
    tabs.appendChild(btn);

    /* the tab strip lives inside #sess-body, which the quiz hides when it has no session loaded;
       the voting panel is a sibling of #sess-body so it still shows, and tab() forces the strip
       visible while التصويت is the active tab */
    var body = $('sess-body');
    if (!body || !body.parentNode) return false;
    var panel = document.createElement('div');
    panel.setAttribute('data-tab', 'vote');
    panel.className = 'admin-card';
    panel.innerHTML = ''
      + '<h3 style="margin-top:0">التصويت المباشر — تصويت الحضور 🗳️</h3>'
      + '<p class="lead" style="font-size:.88rem">الحضور بيدخلوا بالـ QR أو الكود من موبايلهم ويصوّتوا مرة واحدة، والنتيجة تظهر لايف على شاشة العرض.</p>'
      + '<div id="v-notice" class="v-note" style="display:none"></div>'
      + '<div id="v-main" style="display:none">'
      + '  <div class="v-row" style="margin-bottom:12px">'
      + '    <select id="v-sess-select" class="mini-btn" style="padding:8px;min-width:240px;font-size:.85rem" onchange="vLoadSession()"></select>'
      + '    <button class="mini-btn primary" onclick="vNewSession()">+ جلسة تصويت جديدة</button>'
      + '    <span id="v-msg" style="font-size:.82rem"></span>'
      + '  </div>'
      + '  <div id="v-body" style="display:none">'
      + '    <div id="v-tabs" style="display:flex;gap:6px;border-bottom:2px solid var(--line);margin:6px 0 12px;flex-wrap:wrap">'
      + '      <button type="button" class="mini-btn" data-vt="setup" onclick="vSub(\'setup\')">إعدادات التصويت</button>'
      + '      <button type="button" class="mini-btn" data-vt="polls" onclick="vSub(\'polls\')">التصويتات</button>'
      + '      <button type="button" class="mini-btn" data-vt="run" onclick="vSub(\'run\')">التشغيل والنتائج</button>'
      + '    </div>'
      + '    <div data-vtab="setup">'
      + '      <div class="v-row">'
      + '        <div style="flex:1;min-width:220px"><label class="v-lbl">عنوان الجلسة</label><input id="v-title" class="v-in"></div>'
      + '        <div style="flex:1;min-width:220px"><label class="v-lbl">سطر تحت العنوان (اختياري)</label><input id="v-subtitle" class="v-in"></div>'
      + '      </div>'
      + '      <div class="v-row" style="margin-top:6px">'
      + '        <div><label class="v-lbl">مين يقدر يصوّت؟</label><select id="v-access" class="v-in" style="width:auto">'
      + '          <option value="anyone">أي حد معاه اللينك</option>'
      + '          <option value="checkedin">المسجلين اللي حضروا بس (بموبايل مسجل)</option>'
      + '        </select></div>'
      + '        <div><label class="v-lbl">الاسم</label><select id="v-named" class="v-in" style="width:auto">'
      + '          <option value="1">باسمه</option><option value="0">مجهول</option>'
      + '        </select></div>'
      + '        <div><label class="v-lbl">النتيجة على الشاشة</label><select id="v-showresults" class="v-in" style="width:auto">'
      + '          <option value="0">تظهر لما أضغط إظهار</option><option value="1">تظهر لايف أثناء التصويت</option>'
      + '        </select></div>'
      + '        <div><label class="v-lbl">اللغة</label><select id="v-lang" class="v-in" style="width:auto">'
      + '          <option value="ar">عربي</option><option value="en">English</option>'
      + '        </select></div>'
      + '        <div><label class="v-lbl">اللون</label><input type="color" id="v-color" value="#E8631E" style="width:56px;height:34px;padding:2px;border:1px solid var(--line);border-radius:5px"></div>'
      + '      </div>'
      + '      <label class="v-lbl">النص اللي فوق صفحة المشارك</label>'
      + '      <input id="v-headertext" class="v-in">'
      + '      <div class="v-row" style="margin-top:12px"><button class="btn btn-primary" onclick="vSaveSession()">حفظ الإعدادات</button><span id="v-setup-msg" style="font-size:.82rem;color:#166534"></span></div>'
      + '    </div>'
      + '    <div data-vtab="polls">'
      + '      <div class="v-row" style="justify-content:space-between"><h4 style="margin:0">التصويتات</h4><button class="mini-btn primary" onclick="vNewPoll()">+ تصويت جديد</button></div>'
      + '      <p class="lead" style="font-size:.86rem">كل تصويت سؤال واحد: اختيار من متعدد (٢-٨ اختيارات)، تقييم ١-٥، أو نص مفتوح.</p>'
      + '      <div id="v-polls-list" style="margin-top:10px"></div>'
      + '    </div>'
      + '    <div data-vtab="run">'
      + '      <div class="v-stats">'
      + '        <div class="s"><b id="v-st-total">0</b>مشارك دخل</div>'
      + '        <div class="s"><b id="v-st-voted">0</b>صوّتوا في التصويت الحالي</div>'
      + '        <div class="s"><b id="v-st-ballots">0</b>إجمالي الأصوات</div>'
      + '      </div>'
      + '      <div id="v-run-current"></div>'
      + '      <h4 style="margin:18px 0 4px">لينك الحضور والـ QR</h4>'
      + '      <div class="v-join">'
      + '        <div class="v-qr"><img id="v-join-qr" alt="QR"></div>'
      + '        <div style="flex:1;min-width:260px">'
      + '          <div style="font-size:.8rem;color:var(--ink-soft)">كود الدخول</div>'
      + '          <div class="v-code" id="v-join-code">—</div>'
      + '          <div class="v-link">صفحة المشارك: <span id="v-join-url">—</span></div>'
      + '          <div class="v-link">شاشة العرض: <span id="v-stage-url">—</span></div>'
      + '          <div class="v-row" style="margin-top:10px">'
      + '            <button class="mini-btn" onclick="vCopy($(\'v-join-url\').textContent)">نسخ لينك المشارك</button>'
      + '            <button class="mini-btn" onclick="vCopy($(\'v-stage-url\').textContent)">نسخ لينك الشاشة</button>'
      + '            <button class="mini-btn primary" onclick="vExport()">⬇ تصدير Excel</button>'
      + '            <button class="mini-btn" onclick="vOpenStage()">🖥 شاشة العرض</button>'
      + '          </div>'
      + '        </div>'
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '</div>';
    body.parentNode.insertBefore(panel, body.nextSibling);

    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    return true;
  }

  /* ---------------------------------------------------------------- tab plumbing */
  var origTab = window.tab;
  window.tab = function (n) {
    if (typeof origTab === 'function') origTab(n);
    var body = $('sess-body');
    if (n === 'vote') {
      if (body && body.style.display === 'none') { body.style.display = 'block'; body.setAttribute('data-v-forced', '1'); }
      vOpen();
    } else {
      if (body && body.getAttribute('data-v-forced')) { body.style.display = 'none'; body.removeAttribute('data-v-forced'); }
      vStopRun();
    }
  };

  function vOpen() {
    if (!VREADY) { VREADY = true; vLoadSessions(); }
    if (VPOLLS.length && VSESS) vStartRun();
  }

  /* ---------------------------------------------------------------- sessions */
  function notice(html) {
    var n = $('v-notice');
    if (!n) return;
    n.innerHTML = html;
    n.style.display = html ? 'block' : 'none';
    $('v-main').style.display = html ? 'none' : 'block';
  }

  async function vLoadSessions() {
    var r = await VQ.api.adminSessions();
    if (r.error) {
      if (/forbidden/i.test(r.error)) {
        notice('<b>الحساب ده مالوش صلاحية على التصويت.</b><br>الصلاحية بتتحدد من صلاحيات الموظفين (perms.vote) أو حساب أدمن.');
      } else {
        notice('<b>التصويت لسه محتاج تشغيل ملف قاعدة البيانات مرة واحدة.</b><br>'
          + 'الجداول والدوال بتاعة التصويت مش موجودة في قاعدة البيانات بعد. شغّل الملف <code dir="ltr">sql/vote-schema.sql</code> في Supabase SQL Editor مرة واحدة، وبعدها اعمل تحديث للصفحة.<br>'
          + '<span style="color:var(--ink-soft);font-size:.82rem;direction:ltr;display:inline-block;margin-top:6px">' + h(String(r.error).slice(0, 200)) + '</span>');
      }
      return;
    }
    notice('');
    VSESSIONS = r.sessions || [];
    var sel = $('v-sess-select');
    if (!sel) return;
    sel.innerHTML = VSESSIONS.length
      ? VSESSIONS.map(function (s) {
          return '<option value="' + h(s.id) + '">' + h(s.title || '(بدون اسم)') + ' — ' + h(s.status) + '</option>';
        }).join('')
      : '<option value="">مفيش جلسات — اعمل واحدة</option>';
    if (VSESSIONS.length) vLoadSession(); else $('v-body').style.display = 'none';
  }

  async function vLoadSession() {
    var sel = $('v-sess-select');
    if (!sel || !sel.value) { $('v-body').style.display = 'none'; return; }
    var r = await VQ.api.adminSession(sel.value);
    if (r.error) { $('v-msg').textContent = 'مش قادر أقرأ الجلسة'; return; }
    VSESS = r.session; VPOLLS = r.polls || [];
    VSESS._participants = r.participants || 0; VSESS._ballots = r.ballots || 0;
    $('v-body').style.display = 'block';
    $('v-title').value = VSESS.title || '';
    $('v-subtitle').value = VSESS.subtitle || '';
    $('v-access').value = VSESS.access || 'anyone';
    $('v-named').value = VSESS.named ? '1' : '0';
    $('v-showresults').value = VSESS.show_results ? '1' : '0';
    $('v-lang').value = VSESS.lang || 'ar';
    $('v-color').value = VSESS.theme_color || '#E8631E';
    $('v-headertext').value = VSESS.header_text == null ? 'IDEA-EG · تصويت مباشر' : VSESS.header_text;
    vRenderPolls();
    vFillJoin();
    if (!document.querySelector('[data-vtab].on')) vSub('run');
    vStartRun();
  }

  async function vSaveSession() {
    if (!VSESS) return;
    var data = {
      title: $('v-title').value.trim(), subtitle: $('v-subtitle').value.trim(),
      access: $('v-access').value, named: $('v-named').value === '1',
      show_results: $('v-showresults').value === '1', lang: $('v-lang').value,
      theme_color: $('v-color').value, header_text: $('v-headertext').value
    };
    if (!data.title) { $('v-setup-msg').style.color = '#A32D2D'; $('v-setup-msg').textContent = 'اكتب عنوان الجلسة'; return; }
    var r = await VQ.api.adminSaveSession(VSESS.id, data);
    if (r.error) { $('v-setup-msg').style.color = '#A32D2D'; $('v-setup-msg').textContent = 'حصل خطأ في الحفظ'; return; }
    $('v-setup-msg').style.color = '#166534'; $('v-setup-msg').textContent = '✓ اتحفظ';
    VSESS = Object.assign(VSESS, r.session || {});
    vFillJoin();
    await vRefreshList();
  }

  async function vRefreshList() {
    var keep = VSESS ? VSESS.id : null;
    var r = await VQ.api.adminSessions();
    if (r.error) return;
    VSESSIONS = r.sessions || [];
    var sel = $('v-sess-select');
    if (!sel) return;
    sel.innerHTML = VSESSIONS.map(function (s) {
      return '<option value="' + h(s.id) + '">' + h(s.title || '(بدون اسم)') + ' — ' + h(s.status) + '</option>';
    }).join('');
    if (keep) sel.value = keep;
  }

  async function vNewSession() {
    var r = await VQ.api.adminSaveSession(null, {
      title: 'جلسة تصويت جديدة', access: 'anyone', named: true, show_results: false,
      lang: 'ar', theme_color: '#E8631E', header_text: 'IDEA-EG · تصويت مباشر'
    });
    if (r.error) { $('v-msg').textContent = 'حصل خطأ'; return; }
    await vRefreshList();
    $('v-sess-select').value = r.session.id;
    await vLoadSession();
    vSub('setup');
  }

  /* ---------------------------------------------------------------- sub tabs */
  function vSub(n) {
    document.querySelectorAll('[data-vtab]').forEach(function (e) {
      e.classList.toggle('on', e.getAttribute('data-vtab') === n);
    });
    document.querySelectorAll('#v-tabs [data-vt]').forEach(function (b) {
      b.classList.toggle('on', b.getAttribute('data-vt') === n);
    });
    if (n === 'run') vStartRun(); else vStopRun();
  }

  /* ---------------------------------------------------------------- polls */
  function vTypeName(t) { return { mcq: 'اختيار من متعدد', rating: 'تقييم 1-5', text: 'نص مفتوح' }[t] || t; }
  function vStatusTag(st) {
    var m = { live: ['live', 'شغال'], draft: ['draft', 'مسودة'], closed: ['closed', 'مقفول'] }[st] || ['draft', st];
    return '<span class="v-tag ' + m[0] + '">' + m[1] + '</span>';
  }

  function vRenderPolls() {
    var box = $('v-polls-list');
    if (!box) return;
    var list = !VPOLLS.length
      ? '<p class="lead" style="font-size:.86rem">مفيش تصويتات لسه. اضغط "+ تصويت جديد".</p>'
      : VPOLLS.map(function (p) {
          var opts = (p.options || []).map(function (o) { return '<div style="font-size:.85rem;color:var(--ink-soft)">• ' + h(o.text) + '</div>'; }).join('');
          return '<div class="v-card' + (p.status === 'live' ? ' current' : '') + '">'
            + '<div class="v-row" style="justify-content:space-between">'
            + '<div><b>' + h(p.question || '(بدون سؤال)') + '</b> ' + vStatusTag(p.status) + '</div>'
            + '<div class="v-row">'
            + '<button class="mini-btn" onclick="vEditPoll(\'' + p.id + '\')">تعديل</button>'
            + '<button class="mini-btn" onclick="vSetPoll(\'' + p.id + '\',\'live\')">▶ افتح</button>'
            + '<button class="mini-btn" onclick="vSetPoll(\'' + p.id + '\',\'closed\')">⏸ اقفل</button>'
            + '<button class="mini-btn danger" onclick="vDelPoll(\'' + p.id + '\')">حذف</button>'
            + '</div></div>'
            + '<div style="font-size:.82rem;color:var(--ink-soft);margin-top:4px">' + vTypeName(p.ptype)
            + (p.auto_close_sec ? ' · يقفل بعد ' + p.auto_close_sec + ' ثانية' : '') + '</div>'
            + opts + '</div>';
        }).join('');
    box.innerHTML = VEDITOR + list;
  }

  function vNewPoll() { vEditPoll(null); }

  function vEditPoll(id) {
    var p = id ? VPOLLS.filter(function (x) { return x.id === id; })[0] : null;
    VEDIT = p ? p.id : null;
    var isNew = !p;
    p = p || { question: '', ptype: 'mcq', options: [], auto_close_sec: 0 };
    var opts = (p.options && p.options.length) ? p.options : [{ id: 'o1', text: '' }, { id: 'o2', text: '' }];
    VEDITOR = '<div class="v-card current"><h4 style="margin:0 0 6px">' + (isNew ? 'تصويت جديد' : 'تعديل التصويت') + '</h4>'
      + '<label class="v-lbl">السؤال</label><input id="v-p-question" class="v-in" value="' + h(p.question) + '">'
      + '<div class="v-row" style="margin-top:8px">'
      + '<div><label class="v-lbl">النوع</label><select id="v-p-type" class="v-in" style="width:auto" onchange="vRenderOpts()">'
      + ['mcq', 'rating', 'text'].map(function (t) { return '<option value="' + t + '"' + (p.ptype === t ? ' selected' : '') + '>' + vTypeName(t) + '</option>'; }).join('')
      + '</select></div>'
      + '<div><label class="v-lbl">يقفل تلقائي بعد (ثانية — 0 = بدون)</label><input id="v-p-autoclose" type="number" min="0" class="v-in" style="width:110px" value="' + (p.auto_close_sec || 0) + '"></div>'
      + '</div><div id="v-p-opts" style="margin-top:8px"></div>'
      + '<div class="v-row" style="margin-top:12px"><button class="btn btn-primary" onclick="vSavePoll()">حفظ</button>'
      + '<button class="mini-btn" onclick="vCloseEditor()">إلغاء</button><span id="v-poll-msg" style="font-size:.82rem;color:#166534"></span></div></div>';
    window.__vopts = opts.map(function (o, i) { return { id: o.id || ('o' + (i + 1)), text: o.text || '' }; });
    vRenderPolls();
    vRenderOpts();
  }

  function vCloseEditor() { VEDITOR = ''; VEDIT = null; vRenderPolls(); }

  function vRenderOpts() {
    var t = $('v-p-type').value, box = $('v-p-opts');
    if (!box) return;
    if (t !== 'mcq') {
      box.innerHTML = '<p class="lead" style="font-size:.86rem">' + (t === 'rating' ? 'تقييم من ١ لـ ٥ نجوم — مفيش اختيارات.' : 'نص مفتوح — المشارك بيكتب كلامه.') + '</p>';
      return;
    }
    var opts = window.__vopts || [{ id: 'o1', text: '' }, { id: 'o2', text: '' }];
    window.__vopts = opts;
    box.innerHTML = '<label class="v-lbl">الاختيارات (٢ لحد ٨)</label>' + opts.map(function (o, i) {
      return '<div class="v-opt"><input type="text" value="' + h(o.text) + '" placeholder="اختيار ' + (i + 1) + '" oninput="window.__vopts[' + i + '].text=this.value">'
        + '<button class="mini-btn danger" onclick="vDelOpt(' + i + ')">✕</button></div>';
    }).join('') + '<button class="mini-btn" style="margin-top:6px" onclick="vAddOpt()">+ اختيار</button>';
  }

  function vAddOpt() {
    if ((window.__vopts || []).length >= 8) return;
    window.__vopts.push({ id: 'o' + (window.__vopts.length + 1), text: '' });
    vRenderOpts();
  }
  function vDelOpt(i) {
    if (window.__vopts.length <= 2) return;
    window.__vopts.splice(i, 1);
    vRenderOpts();
  }

  async function vSavePoll() {
    if (!VSESS) return;
    var t = $('v-p-type').value;
    var data = { question: $('v-p-question').value.trim(), ptype: t, auto_close_sec: parseInt($('v-p-autoclose').value, 10) || 0 };
    if (!data.question) { $('v-poll-msg').style.color = '#A32D2D'; $('v-poll-msg').textContent = 'اكتب السؤال'; return; }
    if (t === 'mcq') {
      var opts = (window.__vopts || []).filter(function (o) { return o.text.trim(); })
        .map(function (o, i) { return { id: o.id || ('o' + (i + 1)), text: o.text.trim() }; });
      if (opts.length < 2) { $('v-poll-msg').style.color = '#A32D2D'; $('v-poll-msg').textContent = 'لازم اختيارين على الأقل'; return; }
      data.options = opts;
    } else {
      data.options = [];
    }
    var r = await VQ.api.adminSavePoll(VEDIT, VSESS.id, data);
    if (r.error) { $('v-poll-msg').style.color = '#A32D2D'; $('v-poll-msg').textContent = 'حصل خطأ في الحفظ'; return; }
    VEDITOR = ''; VEDIT = null;
    await vLoadSession();
    vSub('polls');
  }

  async function vSetPoll(id, status) {
    await VQ.api.adminSetPoll(id, status, null);
    await vLoadSession();
    vSub('run');
  }

  async function vDelPoll(id) {
    if (!confirm('حذف التصويت ده وكل أصواته؟')) return;
    await VQ.api.adminDeletePoll(id);
    await vLoadSession();
    vSub('polls');
  }

  /* ---------------------------------------------------------------- run */
  function vJoinUrl(s) {
    return location.href.replace(/[?#].*$/, '').replace(/quiz-admin\.html$/, 'vote.html') + '?s=' + encodeURIComponent(s.slug || '');
  }
  function vStageUrl(s) {
    return location.href.replace(/[?#].*$/, '').replace(/quiz-admin\.html$/, 'vote-stage.html')
      + '?s=' + encodeURIComponent(s.slug || '') + '&t=' + encodeURIComponent(s.host_token || '');
  }

  function vFillJoin() {
    if (!VSESS) return;
    var ju = vJoinUrl(VSESS), su = vStageUrl(VSESS);
    if ($('v-join-url')) $('v-join-url').textContent = ju;
    if ($('v-stage-url')) $('v-stage-url').textContent = su;
    if ($('v-join-code')) $('v-join-code').textContent = VSESS.code || '—';
    try { if ($('v-join-qr') && window.qrDataUrl) $('v-join-qr').src = window.qrDataUrl(ju, 260); } catch (e) {}
  }

  function vCopy(t) { try { navigator.clipboard.writeText(t); } catch (e) {} }

  function vStartRun() {
    vStopRun();
    if (!VSESS || !$('v-run-current')) return;
    vRunTick();
    VRUN = setInterval(vRunTick, 2500);
  }
  function vStopRun() { if (VRUN) { clearInterval(VRUN); VRUN = null; } }

  async function vRunTick() {
    if (!VSESS) return;
    var st = await VQ.api.hostState(VSESS.slug, '');
    if (!st || st.error) {
      if ($('v-run-current')) $('v-run-current').innerHTML = '<p class="lead" style="font-size:.86rem">مش قادر أقرأ حالة التصويت</p>';
      return;
    }
    if ($('v-st-total')) $('v-st-total').textContent = st.total_participants || 0;
    if ($('v-st-voted')) $('v-st-voted').textContent = st.voted_count || 0;
    if ($('v-st-ballots')) $('v-st-ballots').textContent = VSESS._ballots || 0;
    var p = st.poll;
    if (!p) {
      $('v-run-current').innerHTML = '<p class="lead" style="font-size:.86rem">مفيش تصويت شغال. افتح واحد من تاب "التصويتات".</p>';
      return;
    }
    var html = '<div class="v-card current"><div class="v-row" style="justify-content:space-between">'
      + '<div><b>' + h(p.question) + '</b> ' + vStatusTag(p.status) + (p.reveal ? ' <span class="v-tag live">النتيجة ظاهرة</span>' : '') + '</div>'
      + '<div class="v-row">'
      + (p.status === 'live'
          ? '<button class="mini-btn" onclick="vSetPoll(\'' + p.id + '\',\'closed\')">⏸ اقفل التصويت</button>'
          : '<button class="mini-btn primary" onclick="vSetPoll(\'' + p.id + '\',\'live\')">▶ افتح التصويت</button>')
      + '<button class="mini-btn" onclick="vReveal(\'' + p.id + '\',' + (!p.reveal) + ')">' + (p.reveal ? '🙈 اخفي النتيجة' : '👁 اظهر النتيجة') + '</button>'
      + '</div></div>';
    var r = st.results;
    if (r) {
      html += '<div style="margin-top:12px">';
      if (r.kind === 'mcq') {
        r.options.forEach(function (o) {
          html += '<div class="v-bar"><div class="v-barlbl"><span>' + h(o.text) + '</span><span>' + o.pct + '% (' + o.count + ')</span></div>'
            + '<div class="v-track"><div class="v-fill" style="width:' + o.pct + '%"></div></div></div>';
        });
      } else if (r.kind === 'rating') {
        html += '<div class="v-row" style="gap:16px;align-items:baseline"><div style="font-size:1.8rem;font-weight:800;color:#E8631E">' + r.avg + '</div>'
          + '<div style="font-size:.85rem;color:var(--ink-soft)">متوسط من ٥ · ' + r.total + ' تقييم</div></div>';
        for (var i = 5; i >= 1; i--) {
          html += '<div class="v-bar"><div class="v-barlbl"><span>' + i + ' ★</span><span>' + r.pct[i - 1] + '%</span></div>'
            + '<div class="v-track"><div class="v-fill" style="width:' + r.pct[i - 1] + '%"></div></div></div>';
        }
      } else {
        r.texts.slice(0, 12).forEach(function (t) {
          html += '<div style="background:var(--paper-2);border-radius:8px;padding:6px 10px;margin:5px 0">' + h(t.text)
            + (t.count > 1 ? ' <b>×' + t.count + '</b>' : '') + '</div>';
        });
      }
      html += '</div>';
    }
    html += '</div>';
    $('v-run-current').innerHTML = html;
  }

  async function vReveal(id, v) { await VQ.api.adminSetPoll(id, null, v); vRunTick(); }
  function vOpenStage() { if (VSESS) window.open(vStageUrl(VSESS), '_blank'); }

  async function vExport() {
    if (!VSESS) return;
    var r = await VQ.api.adminExportRows(VSESS.id);
    if (r.error) { alert('حصل خطأ في التصدير'); return; }
    var rows = r.rows || [], head = r.headers || ['التصويت', 'النوع', 'الاختيار / النص', 'العدد', 'النسبة', 'المشارك', 'الوقت'];
    var fname = 'votes-' + (VSESS.slug || 'session') + '.xlsx';
    if (window.XLSX) {
      var ws = XLSX.utils.aoa_to_sheet([head].concat(rows));
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Votes');
      XLSX.writeFile(wb, fname);
    } else {
      var csv = '\ufeff' + [head].concat(rows).map(function (r2) {
        return r2.map(function (c) { return '"' + String(c == null ? '' : c).replace(/"/g, '""') + '"'; }).join(',');
      }).join('\r\n');
      var a = document.createElement('a');
      a.href = 'data:text/csv;charset=utf-8,' + encodeURIComponent(csv);
      a.download = fname.replace(/\.xlsx$/, '.csv');
      a.click();
    }
  }

  /* ---------------------------------------------------------------- expose + init */
  window.vLoadSession = vLoadSession;
  window.vSaveSession = vSaveSession;
  window.vNewSession = vNewSession;
  window.vSub = vSub;
  window.vRenderPolls = vRenderPolls;
  window.vRenderOpts = vRenderOpts;
  window.vAddOpt = vAddOpt;
  window.vDelOpt = vDelOpt;
  window.vSavePoll = vSavePoll;
  window.vNewPoll = vNewPoll;
  window.vEditPoll = vEditPoll;
  window.vCloseEditor = vCloseEditor;
  window.vSetPoll = vSetPoll;
  window.vDelPoll = vDelPoll;
  window.vReveal = vReveal;
  window.vOpenStage = vOpenStage;
  window.vExport = vExport;
  window.vCopy = vCopy;

  function boot() {
    if (!buildMarkup()) return;
    if (VQ.qp('vt') === '1') { window.tab('vote'); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
