/* IDEA-EG — Audience Q&A tab inside quiz-admin.html
   Adds its own top-level "أسئلة الحضور" tab next to الإعدادات / الأسئلة / الفرق / التشغيل والنتائج (and التصويت,
   if vote-tab.js is also loaded). Built on the exact same injection pattern as vote-tab.js so it needs zero
   changes to quiz-admin.html's existing markup/JS — just this one extra <script> tag.
   Deliberately independent of vote-core.js/vote-tab.js: this feature must never share code or state with the
   voting feature, so a bug in one cannot affect the other. Requires: qa-core.js (loaded just before this file). */
(function () {
  'use strict';
  if (!window.QA || typeof window.getSupabaseClient !== 'function') return;
  var QA = window.QA;
  var h = QA.h;
  var $ = function (i) { return document.getElementById(i); };

  var QASESSIONS = [], QASESS = null, QQUESTIONS = [], QAREADY = false, QARUN_IV = null;

  /* ---------------------------------------------------------------- css */
  var css = ''
    + '#qat-tabs .mini-btn.on{background:#E8631E;color:#fff;border-color:#E8631E}'
    + '[data-qatab]{display:none}[data-qatab].on{display:block}'
    + '.qat-card{border:1px solid var(--line);border-radius:10px;padding:14px;margin-bottom:10px;background:#fff}'
    + '.qat-row{display:flex;gap:8px;flex-wrap:wrap;align-items:center}'
    + '.qat-in{width:100%;padding:8px;border:1px solid var(--line);border-radius:5px;font-family:inherit;font-size:.92rem}'
    + '.qat-lbl{font-size:.8rem;color:var(--ink-soft);display:block;margin-top:8px}'
    + '.qat-tag{display:inline-block;border-radius:6px;padding:2px 8px;font-size:.74rem;font-weight:700}'
    + '.qat-tag.live{background:#DCFCE7;color:#166534}.qat-tag.draft{background:#F2EFE6;color:#6b6b62}.qat-tag.ended{background:#FEE2E2;color:#991B1B}'
    + '.qat-link{font-size:.8rem;margin:5px 0;direction:ltr;word-break:break-all;font-family:var(--font-mono)}'
    + '.qat-copyable{cursor:pointer;border-radius:8px;transition:background .15s}'
    + '.qat-copyable:hover{background:var(--paper-2)}'
    + '.qat-cp{display:inline-block;margin-inline-start:8px;font-style:normal;font-size:.74rem;background:#F2EFE6;color:var(--ink-soft);border-radius:6px;padding:2px 8px;cursor:pointer}'
    + '.qat-cp.ok{background:#DCFCE7;color:#166534}'
    + '.qat-qrow{display:flex;gap:10px;align-items:flex-start;border:1px solid var(--line);border-radius:10px;padding:10px 12px;margin:8px 0}'
    + '.qat-qrow.hidden{opacity:.55}'
    + '.qat-qrow.answered{background:#F2EFE6}'
    + '.qat-qtext{flex:1;min-width:0;font-size:.92rem;line-height:1.5}'
    + '.qat-qmeta{font-size:.76rem;color:var(--ink-soft);margin-top:3px}'
    + '.qat-votes{font-weight:800;min-width:2.4rem;text-align:center}'
    + '.qat-stats{display:flex;gap:12px;flex-wrap:wrap;margin:10px 0}'
    + '.qat-stats .s{background:var(--paper-2);border-radius:10px;padding:10px 14px;text-align:center;min-width:96px}'
    + '.qat-stats .s b{display:block;font-size:1.35rem}'
    + '.qat-optimg{display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap}'
    + '.qat-optimg img{width:72px;height:52px;object-fit:cover;border-radius:6px;border:1px solid var(--line)}';

  /* ---------------------------------------------------------------- markup */
  function buildMarkup() {
    var tabs = $('qz-tabs');
    if (!tabs) return false;
    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'mini-btn';
    btn.setAttribute('data-t', 'qa');
    btn.textContent = 'أسئلة الحضور';
    btn.onclick = function () { window.tab('qa'); };
    tabs.appendChild(btn);

    var body = $('sess-body');
    if (!body || !body.parentNode) return false;
    var panel = document.createElement('div');
    panel.setAttribute('data-tab', 'qa');
    panel.className = 'admin-card';
    panel.innerHTML = ''
      + '<h3 style="margin-top:0">أسئلة الحضور — Audience Q&amp;A 🙋</h3>'
      + '<p class="lead" style="font-size:.88rem">الحضور بيبعتوا أسئلة من موبايلهم ويصوّتوا عليها، وأعلى الأسئلة تصويتًا تظهر على شاشة العرض.</p>'
      + '<div id="qat-notice" class="v-note" style="display:none;background:#FFF7ED;border:1px solid #FCD9B6;border-radius:10px;padding:14px;font-size:.9rem;line-height:1.7"></div>'
      + '<div id="qat-main" style="display:none">'
      + '  <div id="qat-tabs" style="display:flex;gap:6px;border-bottom:2px solid var(--line);margin:6px 0 12px;flex-wrap:wrap">'
      + '    <button type="button" class="mini-btn" data-qat="sessions" onclick="qatSub(\'sessions\')">الجلسات</button>'
      + '    <button type="button" class="mini-btn" data-qat="questions" onclick="qatSub(\'questions\')">الأسئلة</button>'
      + '    <button type="button" class="mini-btn" data-qat="screen" onclick="qatSub(\'screen\')">شاشة العرض</button>'
      + '    <button type="button" class="mini-btn" data-qat="settings" onclick="qatSub(\'settings\')">الإعدادات</button>'
      + '  </div>'
      + '  <div data-qatab="sessions">'
      + '    <div class="qat-row" style="margin-bottom:12px">'
      + '      <select id="qat-sess-select" class="mini-btn" style="padding:8px;min-width:240px;font-size:.85rem" onchange="qatLoadSession()"></select>'
      + '      <button class="mini-btn primary" onclick="qatNewSession()">+ جلسة أسئلة جديدة</button>'
      + '      <span id="qat-msg" style="font-size:.82rem"></span>'
      + '    </div>'
      + '    <div id="qat-sess-body" style="display:none">'
      + '      <div class="qat-card">'
      + '        <div class="qat-row" style="justify-content:space-between">'
      + '          <b style="font-size:.95rem" id="qat-sess-title">—</b>'
      + '          <span class="qat-tag" id="qat-sess-status">—</span>'
      + '        </div>'
      + '        <div class="qat-row" style="margin-top:10px">'
      + '          <button class="mini-btn primary" onclick="qatSetStatus(\'live\')">▶ ابدأ العرض</button>'
      + '          <button class="mini-btn" onclick="qatSetStatus(\'ended\')">⏹ إنهاء الجلسة</button>'
      + '          <button class="mini-btn" onclick="qatSetStatus(\'draft\')">↺ رجّعها مسودة</button>'
      + '        </div>'
      + '        <div class="qat-row" style="margin-top:10px">'
      + '          <button class="mini-btn danger" onclick="qatResetSession()">🗑 مسح كل الأسئلة (reset)</button>'
      + '          <button class="mini-btn danger" onclick="qatDeleteSession()">🗑 حذف الجلسة دي خالص</button>'
      + '          <span id="qat-del-msg" style="font-size:.82rem;color:var(--ink-soft)"></span>'
      + '        </div>'
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '  <div data-qatab="questions">'
      + '    <div class="qat-stats">'
      + '      <div class="s"><b id="qat-st-total">0</b>سؤال</div>'
      + '      <div class="s"><b id="qat-st-visible">0</b>ظاهر</div>'
      + '      <div class="s"><b id="qat-st-hidden">0</b>مخفي</div>'
      + '      <div class="s"><b id="qat-st-answered">0</b>اتجاوب عليه</div>'
      + '    </div>'
      + '    <div id="qat-qlist"></div>'
      + '  </div>'
      + '  <div data-qatab="screen">'
      + '    <div class="qat-card" style="border:2px solid #E8631E">'
      + '      <b style="font-size:.95rem">لينك شاشة العرض الكبيرة</b>'
      + '      <div style="font-size:.8rem;color:var(--ink-soft);margin:2px 0 8px">افتح اللينك ده على البروجيكتور — بيتحدث لوحده من غير ما حد يعمل رفرش</div>'
      + '      <div class="qat-link qat-copyable" onclick="qatCopyRow(this)"><span id="qat-stage-url">—</span><em class="qat-cp">📋 نسخ</em></div>'
      + '      <div class="qat-row" style="margin-top:10px">'
      + '        <button class="mini-btn primary" onclick="qatOpenStage()">🖥 افتح شاشة العرض</button>'
      + '      </div>'
      + '    </div>'
      + '    <div class="qat-card">'
      + '      <b style="font-size:.95rem">لينك المشاركين</b>'
      + '      <div style="font-size:.8rem;color:var(--ink-soft);margin:2px 0 8px">ده اللينك اللي الحضور بيدخلوا بيه يبعتوا أسئلتهم (من موبايلهم)</div>'
      + '      <div class="qat-link qat-copyable" onclick="qatCopyRow(this)"><span id="qat-public-url">—</span><em class="qat-cp">📋 نسخ</em></div>'
      + '    </div>'
      + '    <div class="qat-card">'
      + '      <b style="font-size:.95rem">اللينك/الـQR الثابت المطبوع</b>'
      + '      <div style="font-size:.8rem;color:var(--ink-soft);margin:2px 0 8px">نفس الـQR المطبوع (join.html) — اختار هل يفتح الأسئلة دي، أو سيبه على التصويت/الكويز</div>'
      + '      <div id="qat-pub-state" style="font-size:.86rem;margin-bottom:8px;color:var(--ink-soft)">—</div>'
      + '      <button class="mini-btn primary" id="qat-pub-btn" onclick="qatTogglePublicEntry()" disabled>خلي اللينك الثابت يفتح الأسئلة دي</button>'
      + '      <span id="qat-pub-msg" style="font-size:.82rem;margin-inline-start:8px"></span>'
      + '    </div>'
      + '  </div>'
      + '  <div data-qatab="settings">'
      + '    <div class="qat-row">'
      + '      <div style="flex:1;min-width:220px"><label class="qat-lbl">عنوان الجلسة</label><input id="qat-title" class="qat-in"></div>'
      + '      <div><label class="qat-lbl">اللغة الافتراضية (المشارك وشاشة العرض)</label><select id="qat-lang" class="qat-in" style="width:auto">'
      + '        <option value="ar">عربي</option><option value="en">English</option></select></div>'
      + '      <div><label class="qat-lbl">اسم اللي بعت السؤال؟</label><select id="qat-shownames" class="qat-in" style="width:auto">'
      + '        <option value="1">يظهر</option><option value="0">مخفي</option></select></div>'
      + '      <div><label class="qat-lbl">اللون</label><input type="color" id="qat-color" value="#E8631E" style="width:56px;height:34px;padding:2px;border:1px solid var(--line);border-radius:5px"></div>'
      + '    </div>'
      + '    <div style="margin-top:16px;border-top:1px solid var(--line);padding-top:12px">'
      + '      <h4 style="margin:0 0 4px">خلفية شاشة العرض (وقت الانتظار)</h4>'
      + '      <p class="lead" style="font-size:.82rem;margin:0 0 8px">الصورة دي بتظهر بكامل الشاشة وبوضوح 100% على شاشة العرض طول ما الجلسة لسه مسودة (مابدأتش)</p>'
      + '      <div class="qat-row" style="align-items:flex-start">'
      + '        <div style="flex:1;min-width:210px"><label class="qat-lbl">صورة الخلفية</label>'
      + '          <input type="file" accept="image/*" onchange="qatBrandUpload(this)" style="font-size:.8rem">'
      + '          <div class="qat-optimg" id="qat-bg-prev"></div></div>'
      + '        <div><label class="qat-lbl">شفافية الخلفية (أثناء العرض الفعلي)</label>'
      + '          <input type="range" id="qat-bgop" min="0" max="100" step="5" style="width:180px;vertical-align:middle" oninput="qatBrandOpacity(this.value)">'
      + '          <span id="qat-bgop-val" style="font-size:.85rem;margin-inline-start:6px">100%</span></div>'
      + '      </div>'
      + '      <div class="qat-row" style="margin-top:8px">'
      + '        <div style="flex:1;min-width:220px"><label class="qat-lbl">الجملة اللي بتتكتب على شاشة الانتظار (بالإنجليزي)</label>'
      + '          <input id="qat-waitingtext" class="qat-in" dir="ltr" placeholder="We will start soon"></div>'
      + '      </div>'
      + '    </div>'
      + '    <div class="qat-row" style="margin-top:12px"><button class="btn btn-primary" onclick="qatSaveSettings()">حفظ الإعدادات</button><span id="qat-setup-msg" style="font-size:.82rem;color:#166534"></span></div>'
      + '  </div>'
      + '</div>';
    body.parentNode.insertBefore(panel, body.nextSibling);

    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    return true;
  }

  /* ---------------------------------------------------------------- tab plumbing (wraps whatever window.tab
     currently is — the quiz's own tab(), already itself wrapped once more by vote-tab.js if that loaded first) */
  var origTab = window.tab;
  var QATAB_ON = false, QATAB_CLICK = 0;
  document.addEventListener('click', function (e) {
    var t = e.target;
    var b = (t && t.closest) ? t.closest('#qz-tabs [data-t]') : null;
    if (b) QATAB_CLICK = Date.now();
  }, true);
  window.tab = function (n) {
    if (n !== 'qa' && QATAB_ON && (Date.now() - QATAB_CLICK) > 900) return;
    if (typeof origTab === 'function') origTab(n);
    var body = $('sess-body');
    if (n === 'qa') {
      QATAB_ON = true;
      if (body && body.style.display === 'none') { body.style.display = 'block'; body.setAttribute('data-qat-forced', '1'); }
      qatOpen();
    } else {
      QATAB_ON = false;
      if (body && body.getAttribute('data-qat-forced')) { body.style.display = 'none'; body.removeAttribute('data-qat-forced'); }
      qatStopRun();
    }
  };

  function qatOpen() {
    if (!QAREADY) { QAREADY = true; qatLoadSessions(); }
  }
  function qatStopRun() {
    if (QARUN_IV) { clearInterval(QARUN_IV); QARUN_IV = null; }
  }

  /* ---------------------------------------------------------------- notices */
  function notice(html) {
    var n = $('qat-notice');
    if (!n) return;
    n.innerHTML = html;
    n.style.display = html ? 'block' : 'none';
    $('qat-main').style.display = html ? 'none' : 'block';
  }

  /* ---------------------------------------------------------------- sessions */
  window.qatSub = function (n) {
    document.querySelectorAll('[data-qatab]').forEach(function (e) { e.classList.toggle('on', e.getAttribute('data-qatab') === n); });
    document.querySelectorAll('#qat-tabs [data-qat]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-qat') === n); });
    if (n === 'questions') qatLoadQuestions();
    if (n === 'screen') qatRenderLinks();
  };

  async function qatLoadSessions() {
    var r = await QA.api.adminSessions();
    if (r.error) {
      if (/forbidden/i.test(r.error)) {
        notice('<b>الحساب ده مالوش صلاحية على أسئلة الحضور.</b><br>نفس صلاحية الكويز (perms.quiz) أو حساب أدمن.');
      } else {
        notice('<b>خاصية أسئلة الحضور لسه محتاجة تجهيز قاعدة البيانات.</b><br>'
          + '<span style="color:var(--ink-soft);font-size:.82rem;direction:ltr;display:inline-block;margin-top:6px">' + h(String(r.error).slice(0, 200)) + '</span>');
      }
      return;
    }
    notice('');
    QASESSIONS = r.sessions || [];
    var sel = $('qat-sess-select');
    if (!sel) return;
    var keep = sel.value;
    sel.innerHTML = QASESSIONS.map(function (s) {
      return '<option value="' + h(s.id) + '">' + h(s.title) + ' — ' + h(s.slug) + '</option>';
    }).join('') || '<option value="">— لسه مفيش جلسات —</option>';
    var pick = QASESSIONS.some(function (s) { return s.id === keep; }) ? keep : (QASESSIONS[0] && QASESSIONS[0].id);
    if (pick) { sel.value = pick; qatLoadSession(); }
    else { QASESS = null; $('qat-sess-body').style.display = 'none'; }
    if (!document.querySelector('[data-qatab].on')) qatSub('sessions');
    qatStartRun();
  }

  window.qatLoadSession = function () {
    var id = ($('qat-sess-select') || {}).value;
    QASESS = QASESSIONS.find(function (s) { return s.id === id; }) || null;
    if (!QASESS) { $('qat-sess-body').style.display = 'none'; return; }
    $('qat-sess-body').style.display = 'block';
    qatFillSessionCard();
    qatFillSettingsForm();
    qatRenderLinks();
    if (document.querySelector('[data-qatab="questions"].on')) qatLoadQuestions();
  };

  function qatFillSessionCard() {
    if (!QASESS) return;
    $('qat-sess-title').textContent = QASESS.title;
    var tag = $('qat-sess-status');
    var st = QASESS.status || 'draft';
    tag.textContent = st === 'live' ? 'شغالة دلوقتي' : (st === 'ended' ? 'خلصت' : 'مسودة — لسه مابدأتش');
    tag.className = 'qat-tag ' + (st === 'live' ? 'live' : (st === 'ended' ? 'ended' : 'draft'));
  }

  function qatFillSettingsForm() {
    if (!QASESS) return;
    $('qat-title').value = QASESS.title || '';
    $('qat-lang').value = QASESS.lang || 'ar';
    $('qat-shownames').value = QASESS.show_names === false ? '0' : '1';
    $('qat-color').value = QASESS.theme_color || '#E8631E';
    $('qat-bgop').value = (QASESS.bg_opacity == null ? 100 : QASESS.bg_opacity);
    $('qat-bgop-val').textContent = $('qat-bgop').value + '%';
    var prev = $('qat-bg-prev');
    prev.innerHTML = QASESS.bg_image_url ? ('<img src="' + h(QASESS.bg_image_url) + '">') : '<span class="qat-optimg" style="color:var(--ink-soft);font-size:.78rem">لسه مفيش صورة</span>';
    $('qat-waitingtext').value = QASESS.waiting_text || '';
  }

  window.qatNewSession = async function () {
    var r = await QA.api.adminSaveSession(null, { title: 'جلسة أسئلة جديدة', lang: 'ar' });
    if (r.error) { $('qat-msg').textContent = 'حصل خطأ'; return; }
    await qatLoadSessions();
    var sel = $('qat-sess-select'); if (sel && r.session) { sel.value = r.session.id; qatLoadSession(); }
  };

  window.qatSetStatus = async function (status) {
    if (!QASESS) return;
    var r = await QA.api.adminSaveSession(QASESS.id, { status: status });
    if (r.error) { $('qat-msg').textContent = 'حصل خطأ'; return; }
    await qatLoadSessions();
    var sel = $('qat-sess-select'); if (sel) { sel.value = QASESS ? QASESS.id : sel.value; }
  };

  window.qatResetSession = async function () {
    if (!QASESS) return;
    if (!confirm('هيتمسح كل الأسئلة والأصوات في الجلسة دي نهائيًا. متأكد؟')) return;
    var r = await QA.api.adminResetSession(QASESS.id);
    $('qat-del-msg').textContent = r.error ? 'حصل خطأ' : 'اتمسحت كل الأسئلة ✓';
    qatLoadQuestions();
  };

  window.qatDeleteSession = async function () {
    if (!QASESS) return;
    if (!confirm('هتتحذف الجلسة دي خالص مع كل أسئلتها. متأكد؟')) return;
    var r = await QA.api.adminDeleteSession(QASESS.id);
    if (r.error) { $('qat-del-msg').textContent = 'حصل خطأ'; return; }
    QASESS = null;
    await qatLoadSessions();
  };

  window.qatSaveSettings = async function () {
    if (!QASESS) return;
    var data = {
      title: ($('qat-title') || {}).value || '',
      lang: ($('qat-lang') || {}).value || 'ar',
      show_names: ($('qat-shownames') || {}).value === '1',
      theme_color: ($('qat-color') || {}).value || '#E8631E',
      waiting_text: ($('qat-waitingtext') || {}).value.trim()
    };
    var r = await QA.api.adminSaveSession(QASESS.id, data);
    $('qat-setup-msg').textContent = r.error ? 'حصل خطأ' : 'اتحفظ ✓';
    if (!r.error) await qatLoadSessions();
  };

  window.qatBrandUpload = async function (input) {
    var f = input.files && input.files[0];
    if (!f || !QASESS) return;
    var prev = $('qat-bg-prev');
    prev.innerHTML = '<span style="font-size:.78rem;color:var(--ink-soft)">جاري الرفع...</span>';
    try {
      var url = await QA.img.upload(f);
      var r = await QA.api.adminSaveSession(QASESS.id, { bg_image_url: url });
      if (r.error) throw new Error(r.error);
      await qatLoadSessions();
    } catch (e) {
      prev.innerHTML = '<span style="font-size:.78rem;color:#991B1B">فشل الرفع</span>';
    }
  };
  window.qatBrandOpacity = function (v) {
    $('qat-bgop-val').textContent = v + '%';
  };
  /* persist opacity only when the slider is released, not on every tick */
  document.addEventListener('change', function (e) {
    if (e.target && e.target.id === 'qat-bgop' && QASESS) {
      QA.api.adminSaveSession(QASESS.id, { bg_opacity: parseInt(e.target.value, 10) }).then(qatLoadSessions);
    }
  });

  function qatRenderLinks() {
    if (!QASESS) return;
    var stageUrl = location.origin + '/qa-stage.html?s=' + encodeURIComponent(QASESS.slug) + '&t=' + encodeURIComponent(QASESS.host_token || '');
    var pubUrl = location.origin + '/qa.html?s=' + encodeURIComponent(QASESS.slug);
    var su = $('qat-stage-url'); if (su) su.textContent = stageUrl;
    var pu = $('qat-public-url'); if (pu) pu.textContent = pubUrl;
    qatLoadEntryTarget();
  }
  /* اللينك/الـQR الثابت المطبوع (join.html) بيقرر إيه يفتح من جدول public_entry — مستقل تمامًا عن دروب داون
     التصويت/الكويز اللي فوق في الصفحة، عشان مانلمسش كود الصفحة الأصلي */
  async function qatLoadEntryTarget() {
    var sb = window.getSupabaseClient();
    var btn = $('qat-pub-btn'), st = $('qat-pub-state');
    if (!btn || !st) return;
    try {
      var r = await sb.rpc('get_public_entry_target');
      var t = (r && r.data) || 'quiz';
      btn.disabled = false;
      if (t === 'qa') {
        st.innerHTML = '<span style="background:#DCFCE7;color:#166534;padding:2px 8px;border-radius:6px;font-weight:700">🟢 شغالة دلوقتي</span> اللينك الثابت فاتح الأسئلة دي';
        btn.textContent = 'إلغاء — ارجع للي كان شغال قبل كده';
      } else {
        st.textContent = 'اللينك الثابت فاتح حاجة تانية دلوقتي (' + (t === 'vote' ? 'التصويت' : 'الكويز') + ')';
        btn.textContent = 'خلي اللينك الثابت يفتح الأسئلة دي';
      }
    } catch (e) { st.textContent = 'مش قادر أقرأ الحالة دلوقتي'; }
  }
  window.qatTogglePublicEntry = async function () {
    var sb = window.getSupabaseClient();
    var btn = $('qat-pub-btn'), msg = $('qat-pub-msg');
    btn.disabled = true;
    var current = (btn.textContent || '').indexOf('إلغاء') === 0;
    var target = current ? 'quiz' : 'qa';
    try {
      var r = await sb.rpc('set_public_entry_target', { p_target: target });
      if (r.error || !r.data || r.data.error) { msg.textContent = 'حصل خطأ، جرب تاني'; btn.disabled = false; return; }
      msg.textContent = '✓ اتظبط';
      qatLoadEntryTarget();
    } catch (e) { msg.textContent = 'حصل خطأ'; btn.disabled = false; }
  };
  window.qatOpenStage = function () {
    if (!QASESS) return;
    window.open('/qa-stage.html?s=' + encodeURIComponent(QASESS.slug) + '&t=' + encodeURIComponent(QASESS.host_token || ''), '_blank');
  };
  window.qatCopyRow = function (el) {
    var span = el.querySelector('span');
    var text = span ? span.textContent : el.textContent;
    try { navigator.clipboard.writeText(text); } catch (e) {}
    var cp = el.querySelector('.qat-cp');
    if (cp) { cp.textContent = '✓ اتنسخ'; cp.classList.add('ok'); setTimeout(function () { cp.textContent = '📋 نسخ'; cp.classList.remove('ok'); }, 1400); }
  };

  /* ---------------------------------------------------------------- questions */
  async function qatLoadQuestions() {
    if (!QASESS) return;
    var r = await QA.api.adminQuestions(QASESS.id);
    if (r.error) return;
    QQUESTIONS = r.questions || [];
    var total = QQUESTIONS.length;
    var visible = QQUESTIONS.filter(function (q) { return q.status === 'visible'; }).length;
    var hidden = QQUESTIONS.filter(function (q) { return q.status === 'hidden'; }).length;
    var answered = QQUESTIONS.filter(function (q) { return q.status === 'answered'; }).length;
    $('qat-st-total').textContent = total;
    $('qat-st-visible').textContent = visible;
    $('qat-st-hidden').textContent = hidden;
    $('qat-st-answered').textContent = answered;
    var list = $('qat-qlist');
    if (!list) return;
    if (!total) { list.innerHTML = '<p class="lead" style="font-size:.85rem">لسه مفيش أسئلة اتبعتت.</p>'; return; }
    list.innerHTML = QQUESTIONS.map(function (q) {
      var cls = 'qat-qrow' + (q.status === 'hidden' ? ' hidden' : '') + (q.status === 'answered' ? ' answered' : '');
      var name = q.name ? h(q.name) : 'مجهول';
      return '<div class="' + cls + '">'
        + '<div class="qat-votes">' + q.votes + '</div>'
        + '<div class="qat-qtext">' + h(q.text) + '<div class="qat-qmeta">' + name + '</div></div>'
        + '<div class="qat-row" style="gap:4px">'
        + (q.status !== 'hidden' ? '<button class="mini-btn" onclick="qatSetQStatus(\'' + q.id + '\',\'hidden\')">إخفاء</button>' : '<button class="mini-btn" onclick="qatSetQStatus(\'' + q.id + '\',\'visible\')">إظهار</button>')
        + (q.status !== 'answered' ? '<button class="mini-btn primary" onclick="qatSetQStatus(\'' + q.id + '\',\'answered\')">اتجاوب عليه</button>' : '<button class="mini-btn" onclick="qatSetQStatus(\'' + q.id + '\',\'visible\')">رجّعه</button>')
        + '</div></div>';
    }).join('');
  }
  window.qatSetQStatus = async function (qid, status) {
    if (!QASESS) return;
    await QA.api.adminSetStatus(QASESS.id, qid, status);
    qatLoadQuestions();
  };

  function qatStartRun() {
    qatStopRun();
    QARUN_IV = setInterval(function () {
      if (!QATAB_ON || document.hidden) return;
      if (document.querySelector('[data-qatab="questions"].on')) qatLoadQuestions();
    }, 4000);
  }

  function boot() {
    buildMarkup();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
