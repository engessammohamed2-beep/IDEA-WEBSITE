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
  /* لما حد يختار جلسة تصويت من الدروب داون المجمّع فوق (quiz:id/vote:id) وده أول مرة يفتح فيها تاب "التصويت"،
     vLoadSessions() أصلاً بتختار أول جلسة في الليستة لوحدها — فده كان بيعمل سباق مع اختيار المستخدم الحقيقي
     (بيتبعت طلبين لتحميل جلستين مختلفتين في نفس اللحظة، وأيّهم يرجع آخر هو اللي يكسب، مش بالضرورة اللي المستخدم اختاره).
     VPENDING_TARGET بيخلي vLoadSessions() تطبّق الاختيار الصح قبل ما تبعت أي طلب أصلاً، فمفيش سباق من الأول. */
  var VPENDING_TARGET = null;
  window.vSetPendingVoteSession = function (id) { VPENDING_TARGET = id; };
  var VFIELDS = [];
  var FIELD_TYPE_LABELS = { text: 'نص', email: 'إيميل', phone: 'تليفون', country: 'دولة', specialty: 'تخصص', select: 'اختيار من قايمة' };
  /* حقول شائعة في فورمات تسجيل المؤتمرات العالمية (Eventbrite / Cvent / Zoho Backstage وغيرهم) —
     اقتراحات بس (مش قايمة مقفولة)، الأدمن يقدر يكتب أي اسم من عنده برضه */
  var FIELD_LABEL_SUGGESTIONS = [
    { label: 'المسمى الوظيفي', type: 'text' },
    { label: 'Job Title', type: 'text' },
    { label: 'جهة العمل / المؤسسة', type: 'text' },
    { label: 'Company / Organization', type: 'text' },
    { label: 'القسم', type: 'text' },
    { label: 'Department', type: 'text' },
    { label: 'الجنسية', type: 'country' },
    { label: 'المدينة', type: 'text' },
    { label: 'City', type: 'text' },
    { label: 'رقم الواتساب', type: 'phone' },
    { label: 'WhatsApp Number', type: 'phone' },
    { label: 'لينكدإن', type: 'text' },
    { label: 'LinkedIn', type: 'text' },
    { label: 'النوع', type: 'select', options: ['ذكر', 'أنثى'] },
    { label: 'Gender', type: 'select', options: ['Male', 'Female'] },
    { label: 'الفئة العمرية', type: 'select', options: ['أقل من 25', '25-34', '35-44', '45-54', '55 فأكتر'] },
    { label: 'الدرجة العلمية', type: 'select', options: ['بكالوريوس', 'ماجستير', 'دكتوراه', 'زمالة'] },
    { label: 'سنوات الخبرة', type: 'select', options: ['أقل من سنتين', '2-5', '6-10', '10 فأكتر'] },
    { label: 'قيود غذائية', type: 'text' },
    { label: 'Dietary Restrictions', type: 'text' },
    { label: 'احتياجات خاصة / إمكانية وصول', type: 'text' },
    { label: 'Accessibility Needs', type: 'text' },
    { label: 'مقاس التيشيرت', type: 'select', options: ['S', 'M', 'L', 'XL', 'XXL'] },
    { label: 'ازاي عرفت عن الحدث؟', type: 'select', options: ['سوشيال ميديا', 'إيميل', 'صديق/زميل', 'موقع الحدث', 'تاني'] },
    { label: 'جهة اتصال في حالة الطوارئ', type: 'text' },
    { label: 'Emergency Contact', type: 'text' },
    { label: 'الرقم القومي', type: 'text' },
    { label: 'رقم جواز السفر', type: 'text' },
    { label: 'اسم المرافق', type: 'text' },
    { label: 'Accompanying Guest Name', type: 'text' }
  ];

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
    + '.v-copyable{cursor:pointer;border-radius:8px;transition:background .15s,box-shadow .15s}'
    + '.v-copyable:hover{background:var(--paper-2)}'
    + '.v-copyable:active{background:#F2EFE6}'
    + '.v-cp{display:inline-block;margin-inline-start:8px;font-style:normal;font-size:.74rem;background:#F2EFE6;color:var(--ink-soft);border-radius:6px;padding:2px 8px;cursor:pointer}'
    + '.v-cp.ok{background:#DCFCE7;color:#166534}'
    + '.v-upload{display:inline-flex;align-items:center;gap:8px;background:#E8631E;color:#fff;border-radius:10px;padding:13px 22px;font-weight:700;font-size:.95rem;cursor:pointer;border:0}'
    + '.v-upload:active{opacity:.85}'
    + '.v-fname{font-size:.84rem;color:var(--ink-soft);margin-top:8px}'
    + '@media (max-width:760px){'
    + '  [data-tab="vote"]>h3{font-size:1.02rem;margin:0 0 2px}'
    + '  [data-tab="vote"]>p.lead{display:none}'
    + '  [data-tab="vote"] #v-sess-select{min-width:0!important;width:100%}'
    + '  [data-tab="vote"] #v-main>.v-row{margin-bottom:8px!important}'
    + '  .v-import{padding:12px!important}'
    + '  .v-import h4{font-size:.95rem!important}'
    + '  .v-import .v-upload{width:100%;justify-content:center;padding:14px 12px;font-size:1rem}'
    + '  .v-import .v-row{gap:6px!important}'
    + '  .v-import .v-row>a,.v-import .v-row>button{flex:1 1 45%;text-align:center;font-size:.78rem!important;padding:9px 6px!important}'
    + '}'
    + '.v-note{background:#FFF7ED;border:1px solid #FCD9B6;border-radius:10px;padding:14px;font-size:.9rem;line-height:1.7}'
    + '.v-optbox{border:1px solid var(--line);border-radius:8px;padding:8px;margin:6px 0;background:#FDFCF9}'
    + '.v-optimg{display:flex;gap:8px;align-items:center;margin-top:6px;flex-wrap:wrap}'
    + '.v-optimg img{width:72px;height:52px;object-fit:cover;border-radius:6px;border:1px solid var(--line)}'
    + '.v-optimg .v-empty{font-size:.78rem;color:var(--ink-soft)}'
    + '.v-thumb{width:34px;height:34px;object-fit:cover;border-radius:6px;vertical-align:middle;margin-inline-end:6px;border:1px solid var(--line)}'
    + '.v-modal{position:fixed;inset:0;background:rgba(15,27,51,.5);z-index:9999;display:none;align-items:center;justify-content:center;padding:16px}'
    + '.v-modal.on{display:flex}'
    + '.v-modal .box{background:#fff;border-radius:12px;padding:20px;max-width:440px;width:100%;box-shadow:0 20px 60px rgba(0,0,0,.3)}';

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
      + '      <div class="v-card" style="border:2px solid #E8631E;margin-top:0;margin-bottom:10px">'
      + '        <b style="font-size:.95rem">لينك الدخول الثابت (واحد بس لكل حاجة)</b>'
      + '        <div style="font-size:.8rem;color:var(--ink-soft);margin:2px 0 8px">عشان تخلي الجلسة دي هي الدايمة، اختارها من الدروب داون اللي فوق في Live Q&amp;A، وبعدين دوس الزرار جمب الـQR في تاب "الإعدادات" — زرار واحد بس لكل الحالتين.</div>'
      + '        <div id="v-pub-state" style="font-size:.86rem;margin-bottom:8px;color:var(--ink-soft)">—</div>'
      + '      </div>'
      + '      <div class="v-row">'
      + '        <div style="flex:1;min-width:220px"><label class="v-lbl">عنوان الجلسة</label><input id="v-title" class="v-in"></div>'
      + '        <div style="flex:1;min-width:220px"><label class="v-lbl">سطر تحت العنوان (اختياري)</label><input id="v-subtitle" class="v-in"></div>'
      + '      </div>'
      + '      <div class="v-row" style="margin-top:6px">'
      + '        <div><label class="v-lbl">مين يقدر يصوّت؟</label><select id="v-access" class="v-in" style="width:auto">'
      + '          <option value="anyone">أي حد معاه اللينك</option>'
      + '          <option value="checkedin">المسجلين اللي حضروا بس (بموبايل مسجل)</option>'
      + '        </select></div>'
      + '        <div><label class="v-lbl">الاسم</label><select id="v-named" class="v-in" style="width:auto" onchange="vOnNamedChange()">'
      + '          <option value="1">باسمه</option><option value="0">مجهول</option>'
      + '        </select></div>'
      + '        <div><label class="v-lbl">النتيجة على الشاشة</label><select id="v-showresults" class="v-in" style="width:auto">'
      + '          <option value="reveal">تظهر لما أضغط إظهار</option>'
      + '          <option value="live">تظهر لايف أثناء التصويت</option>'
      + '          <option value="both">تظهر لايف + شاشة نتيجة نهائية في الآخر</option>'
      + '        </select></div>'
      + '        <div><label class="v-lbl">لغة صفحات التصويت (المشارك وشاشة العرض)</label><select id="v-lang" class="v-in" style="width:auto">'
      + '          <option value="ar">عربي</option><option value="en">English</option>'
      + '        </select></div>'
      + '        <div><label class="v-lbl">اللون</label><input type="color" id="v-color" value="#E8631E" style="width:56px;height:34px;padding:2px;border:1px solid var(--line);border-radius:5px"></div>'
      + '        <div><label class="v-lbl">لون خلفية الصفحة</label><input type="color" id="v-bgcolor" value="#0f1b33" style="width:56px;height:34px;padding:2px;border:1px solid var(--line);border-radius:5px"></div>'
      + '        <div><label class="v-lbl">لون صندوق التصويت</label><input type="color" id="v-panelcolor" value="#1d3f7a" style="width:56px;height:34px;padding:2px;border:1px solid var(--line);border-radius:5px"></div>'
      + '        <div><label class="v-lbl">لون مربعات الاختيارات</label><input type="color" id="v-optcolor" value="#14305f" style="width:56px;height:34px;padding:2px;border:1px solid var(--line);border-radius:5px"></div>'
      + '        <div><label class="v-lbl">لون الخط</label><input type="color" id="v-textcolor" value="#ffffff" style="width:56px;height:34px;padding:2px;border:1px solid var(--line);border-radius:5px"></div>'
      + '      </div>'
      + '      <div class="v-row" style="margin-top:6px">'
      + '        <div><label class="v-lbl">تسجيل المشاركين قبل الدخول</label><select id="v-reqreg" class="v-in" style="width:auto">'
      + '          <option value="0">مش مطلوب</option><option value="1">مطلوب + يتبعتله لينك على الإيميل</option>'
      + '        </select></div>'
      + '        <div style="flex:1;min-width:220px"><label class="v-lbl">الكلمة اللي تظهر للمشارك بدل "تصويت" (اختياري)</label>'
      + '          <input id="v-entryword" class="v-in" placeholder="مثال: Voting / استطلاع"></div>'
      + '      </div>'
      + '      <div id="v-fields-card" class="v-card" style="display:none;margin-top:10px">'
      + '        <div class="v-row" style="justify-content:space-between"><b style="font-size:.9rem">حقول فورم التسجيل</b>'
      + '          <button type="button" class="mini-btn" onclick="vAddField()">+ أضف حقل</button></div>'
      + '        <p class="lead" style="font-size:.78rem;margin:4px 0">رتّب الحقول بالأسهم، وحدد المطلوب منها. الحقول دي بتتسجل بيها بيانات المشارك قبل ما يدخل يصوّت. اكتب في خانة اسم الحقل وهتلاقي اقتراحات شائعة عالميًا، أو اكتب اسم من عندك.</p>'
      + '        <div id="v-fields-list"></div>'
      + '        <datalist id="vf-label-suggestions"></datalist>'
      + '      </div>'
      + '      <label class="v-lbl">النص اللي فوق صفحة المشارك</label>'
      + '      <input id="v-headertext" class="v-in">'
      + '      <div style="margin-top:16px;border-top:1px solid var(--line);padding-top:12px">'
      + '        <h4 style="margin:0 0 4px">هوية الجلسة</h4>'
      + '        <p class="lead" style="font-size:.82rem;margin:0 0 8px">ارفع الصور من جهازك — بتتصغر تلقائي قبل الحفظ، وبتظهر على صفحة المشارك وشاشة العرض.</p>'
      + '        <div class="v-row" style="align-items:flex-start">'
      + '          <div style="flex:1;min-width:210px"><label class="v-lbl">صورة الهيدر (أعلى الصفحة)</label>'
      + '            <input type="file" accept="image/*" onchange="vBrandUpload(\'header_image_url\',this)" style="font-size:.8rem">'
      + '            <div class="v-optimg" id="v-b-prev-header_image_url"></div></div>'
      + '          <div style="flex:1;min-width:210px"><label class="v-lbl">صورة الفوتر (أسفل الصفحة)</label>'
      + '            <input type="file" accept="image/*" onchange="vBrandUpload(\'footer_image_url\',this)" style="font-size:.8rem">'
      + '            <div class="v-optimg" id="v-b-prev-footer_image_url"></div></div>'
      + '        </div>'
      + '        <div class="v-row" style="align-items:flex-start;margin-top:6px">'
      + '          <div style="flex:1;min-width:210px"><label class="v-lbl">خلفية الصفحة</label>'
      + '            <input type="file" accept="image/*" onchange="vBrandUpload(\'bg_image_url\',this)" style="font-size:.8rem">'
      + '            <div class="v-optimg" id="v-b-prev-bg_image_url"></div></div>'
      + '          <div style="flex:1;min-width:210px"><label class="v-lbl">لوجو العميل</label>'
      + '            <input type="file" accept="image/*" onchange="vBrandUpload(\'client_logo_url\',this)" style="font-size:.8rem">'
      + '            <div class="v-optimg" id="v-b-prev-client_logo_url"></div></div>'
      + '        </div>'
      + '        <div class="v-row" style="margin-top:8px;align-items:flex-end">'
      + '          <div><label class="v-lbl">شفافية الخلفية</label>'
      + '            <input type="range" id="v-bgop" min="0" max="100" step="5" style="width:180px;vertical-align:middle" oninput="vBrandOpacity(this.value)">'
      + '            <span id="v-bgop-val" style="font-size:.85rem;margin-inline-start:6px">100%</span></div>'
      + '          <div style="flex:1;min-width:180px"><label class="v-lbl">اسم العميل (اختياري)</label>'
      + '            <input id="v-clientname" class="v-in" style="margin:0" placeholder="مثال: ACME ONCOLOGY"></div>'
      + '        </div>'
      + '        <div class="v-row" style="margin-top:8px">'
      + '          <div style="flex:1;min-width:220px"><label class="v-lbl">الجملة اللي بتتكتب على شاشة الانتظار (بالإنجليزي، فوق صورة الخلفية قبل ما أي سؤال يتفتح)</label>'
      + '            <input id="v-waitingtext" class="v-in" style="margin:0" dir="ltr" placeholder="We will start soon"></div>'
      + '        </div>'
      + '      </div>'
      + '      <div class="v-row" style="margin-top:12px"><button class="btn btn-primary" onclick="vSaveSession()">حفظ الإعدادات</button><span id="v-setup-msg" style="font-size:.82rem;color:#166534"></span></div>'
      + '      <div style="margin-top:18px;border-top:1px solid var(--line);padding-top:12px">'
      + '        <button class="mini-btn danger" onclick="vDeleteSession()">🗑 حذف جلسة التصويت دي</button>'
      + '        <span id="v-del-msg" style="font-size:.82rem;color:var(--ink-soft);margin-inline-start:8px"></span>'
      + '      </div>'
      + '    </div>'
      + '    <div data-vtab="polls">'
      + '      <div class="v-card v-import" style="margin-top:0;border:2px solid #E8631E">'
      + '        <h4 style="margin:0 0 8px">استيراد تصويتات من ملف إكسل <span style="font-weight:400;font-size:.78rem;color:var(--ink-soft)">(Import from Excel)</span></h4>'
      + '        <div class="v-row" style="gap:8px;flex-wrap:wrap;align-items:center">'
      + '          <label class="v-upload" for="v-xlsx">📤 ارفع ملف الإكسل من هنا (Upload .xlsx)</label>'
      + '          <button class="mini-btn" onclick="vDownloadTemplate(\'ar\')">⬇ نزّل القالب (عربي)</button>'
      + '          <button class="mini-btn" onclick="vDownloadTemplate(\'en\')">⬇ English template</button>'
      + '          <button class="mini-btn" onclick="vOpenTemplatePage()">صفحة القالب والشرح</button>'
      + '          <button class="mini-btn" onclick="vCopyTemplateLink(this)">نسخ لينك القالب</button>'
      + '        </div>'
      + '        <input type="file" id="v-xlsx" accept=".xlsx,.xls" onchange="vImportXlsx(this)" style="position:absolute;left:-9999px;width:1px;height:1px;opacity:0">'
      + '        <div class="v-fname" id="v-xlsx-name">١) نزّل القالب ٢) املأه ٣) ارفعه من الزرار البرتقالي</div>'
      + '        <div id="v-import-msg" style="margin-top:6px"></div>'
      + '      </div>'
      + '      <div class="v-row" style="justify-content:space-between;margin-top:14px"><h4 style="margin:0">التصويتات</h4><button class="mini-btn primary" onclick="vNewPoll()">+ تصويت جديد</button></div>'
      + '      <p class="lead" style="font-size:.86rem">كل تصويت سؤال واحد: اختيار من متعدد (٢-٨ اختيارات)، تقييم ١-٥، أو نص مفتوح.</p>'
      + '      <div id="v-polls-list" style="margin-top:10px"></div>'
      + '    </div>'
      + '    <div data-vtab="run">'
      + '      <div class="v-card" style="border:2px solid #E8631E;margin-top:0;margin-bottom:10px">'
      + '        <b style="font-size:.95rem">النتيجة الإجمالية لكل التصويتات</b>'
      + '        <div style="font-size:.8rem;color:var(--ink-soft);margin:2px 0 8px">كل تصويت ونتيجته في مكان واحد</div>'
      + '        <button class="mini-btn primary" id="v-allres-btn" style="width:100%;font-size:.95rem;padding:10px" onclick="vToggleAllResults()">👁 اعرض النتيجة الإجمالية</button>'
      + '        <div id="v-allres" style="margin-top:10px"></div>'
      + '      </div>'
      + '      <div class="v-card" style="margin-top:0;margin-bottom:10px">'
      + '        <b style="font-size:.95rem">شاشة العرض</b>'
      + '        <div style="font-size:.8rem;color:var(--ink-soft);margin:2px 0 8px">تشغّل الشاشة الكبيرة على النتيجة الإجمالية لكل التصويتات، أو ترجّعها للتصويت الحالي</div>'
      + '        <button class="mini-btn primary" id="v-stage-all-btn" style="width:100%;font-size:.95rem;padding:10px" onclick="vToggleStageAll()">📺 اعرض الإجمالي على شاشة العرض</button>'
      + '        <div id="v-stage-all-msg" style="margin-top:8px;font-size:.84rem;color:var(--ink-soft)"></div>'
      + '      </div>'
      + '      <div class="v-stats">'
      + '        <div class="s"><b id="v-st-total">0</b>مشارك دخل</div>'
      + '        <div class="s"><b id="v-st-voted">0</b>صوّتوا في التصويت الحالي</div>'
      + '        <div class="s"><b id="v-st-ballots">0</b>إجمالي الأصوات</div>'
      + '      </div>'
      + '      <div id="v-run-current"></div>'
      + '      <div id="v-run-polls"></div>'
      + '      <h4 style="margin:18px 0 4px">كود الدخول وشاشة العرض</h4>'
      + '      <p style="font-size:.78rem;color:var(--ink-soft);margin:0 0 8px">مفيش QR تاني هنا عمدًا — القارئ بتاعك هو الـQR الثابت الموجود في تاب الإعدادات بتاع Live Q&amp;A. الكود ده بديل بس لو حد مش قادر يمسح QR.</p>'
      + '      <div class="v-join">'
      + '        <div style="flex:1;min-width:260px">'
      + '          <div style="font-size:.8rem;color:var(--ink-soft)">كود الدخول — دوس عليه ينسخ</div>'
      + '          <div class="v-code v-copyable" id="v-join-code" onclick="vCopyRow(this)" title="دوس على الكود عشان تنسخه">—</div>'
      + '          <div class="v-link v-copyable" onclick="vCopyRow(this)"><span>شاشة العرض: <span id="v-stage-url">—</span></span><em class="v-cp">📋 نسخ</em></div>'
      + '          <div class="v-row" style="margin-top:10px">'
      + '            <button class="mini-btn" onclick="vCopy($(\'v-stage-url\').textContent, this)">نسخ لينك الشاشة</button>'
      + '            <button class="mini-btn primary" onclick="vExport()">⬇ تصدير Excel</button>'
      + '            <button class="mini-btn" onclick="vOpenStage()">🖥 شاشة العرض</button>'
      + '          </div>'
      + '        </div>'
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '</div>';
    body.parentNode.insertBefore(panel, body.nextSibling);

    var modal = document.createElement('div');
    modal.className = 'v-modal';
    modal.id = 'v-newmodal';
    modal.innerHTML = '<div class="box">'
      + '<h4 style="margin:0 0 10px">جلسة تصويت جديدة</h4>'
      + '<label class="v-lbl">عنوان الجلسة</label><input id="v-new-title" class="v-in" value="جلسة تصويت جديدة" onfocus="vNewTitleFocus(this)" onclick="vNewTitleFocus(this)">'
      + '<label class="v-lbl">لغة صفحات التصويت (المشارك وشاشة العرض)</label>'
      + '<select id="v-new-lang" class="v-in" style="width:auto" onchange="vNewLangChanged()"><option value="ar">عربي</option><option value="en">English</option></select>'
      + '<div class="v-row" style="margin-top:14px"><button class="btn btn-primary" onclick="vCreateSession()">إنشاء الجلسة</button>'
      + '<button class="mini-btn" onclick="vCloseNew()">إلغاء</button></div></div>';
    document.body.appendChild(modal);

    var st = document.createElement('style');
    st.textContent = css;
    document.head.appendChild(st);
    return true;
  }

  /* ---------------------------------------------------------------- tab plumbing */
  var origTab = window.tab;
  var VTAB_ON = false, VTAB_CLICK = 0;
  document.addEventListener('click', function (e) {
    var t = e.target;
    var b = (t && t.closest) ? t.closest('#qz-tabs [data-t]') : null;
    if (b) VTAB_CLICK = Date.now();
  }, true);
  window.tab = function (n) {
    /* the quiz re-loads its session on any refresh and calls tab('setup') from there.
       That must not pull him out of the voting tab while he is working in it; a real
       click on the quiz tab strip still switches normally. */
    if (n !== 'vote' && VTAB_ON && (Date.now() - VTAB_CLICK) > 900) return;
    if (typeof origTab === 'function') origTab(n);
    var body = $('sess-body');
    if (n === 'vote') {
      VTAB_ON = true;
      if (body && body.style.display === 'none') { body.style.display = 'block'; body.setAttribute('data-v-forced', '1'); }
      vOpen();
    } else {
      VTAB_ON = false;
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
    if (VPENDING_TARGET && VSESSIONS.some(function (s) { return s.id === VPENDING_TARGET; })) {
      sel.value = VPENDING_TARGET;
      VPENDING_TARGET = null;
    }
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
    $('v-showresults').value = VSESS.results_mode || (VSESS.show_results ? 'live' : 'reveal');
    $('v-lang').value = VSESS.lang || 'ar';
    $('v-color').value = VSESS.theme_color || '#E8631E';
    $('v-bgcolor').value = (VSESS.branding && VSESS.branding.bg_color) || '#0f1b33';
    $('v-panelcolor').value = (VSESS.branding && VSESS.branding.panel_color) || '#1d3f7a';
    $('v-optcolor').value = (VSESS.branding && VSESS.branding.opt_color) || '#14305f';
    $('v-textcolor').value = (VSESS.branding && VSESS.branding.text_color) || '#ffffff';
    $('v-headertext').value = VSESS.header_text == null ? 'IDEA-EG · تصويت مباشر' : VSESS.header_text;
    $('v-reqreg').value = VSESS.require_registration ? '1' : '0';
    $('v-entryword').value = VSESS.entry_word || '';
    $('v-waitingtext').value = VSESS.waiting_text || '';
    VFIELDS = (r.fields || []).slice().sort(function (a, b) { return (a.position || 0) - (b.position || 0); });
    vRenderFields();
    vOnNamedChange();
    window.__vbrand = Object.assign({}, VSESS.branding || {});
    vRenderBrand();
    vRenderPolls();
    vFillJoin();
    if (!document.querySelector('[data-vtab].on')) vSub('run');
    vStartRun();
  }

  /* ---------------------------------------------------------------- session branding */
  function vBrand() { return window.__vbrand || (window.__vbrand = {}); }

  function vRenderBrand() {
    var b = vBrand();
    ['header_image_url', 'footer_image_url', 'bg_image_url', 'client_logo_url'].forEach(function (k) {
      var box = $('v-b-prev-' + k);
      if (!box) return;
      box.innerHTML = b[k]
        ? '<img src="' + h(b[k]) + '"><button class="mini-btn" onclick="vBrandClear(\'' + k + '\')">مسح</button>'
        : '<span class="v-empty">مفيش صورة</span>';
    });
    var op = $('v-bgop'), lab = $('v-bgop-val');
    var v = (b.bg_opacity == null ? 100 : b.bg_opacity);
    if (op) op.value = v;
    if (lab) lab.textContent = v + '%';
    var cn = $('v-clientname');
    if (cn && document.activeElement !== cn) cn.value = b.client_name || '';
  }

  async function vBrandUpload(k, inp) {
    var f = inp.files && inp.files[0];
    if (!f) return;
    try {
      vBrand()[k] = await vUploadImage(f);
    } catch (e) {
      alert('مش قادر أرفع الصورة: ' + e.message);
    }
    vRenderBrand();
  }

  function vBrandClear(k) { vBrand()[k] = ''; vRenderBrand(); }

  function vBrandOpacity(v) {
    var n = parseInt(v, 10);
    if (isNaN(n)) n = 100;
    vBrand().bg_opacity = Math.max(0, Math.min(100, n));
    var lab = $('v-bgop-val');
    if (lab) lab.textContent = vBrand().bg_opacity + '%';
  }

  /* ---------------------------------------------------------------- registration-form field builder */
  function vOnNamedChange() {
    var card = $('v-fields-card');
    if (!card) return;
    card.style.display = ($('v-named') && $('v-named').value === '1') ? 'block' : 'none';
  }

  function vFillLabelSuggestions() {
    var dl = $('vf-label-suggestions');
    if (!dl || dl.childElementCount) return;
    dl.innerHTML = FIELD_LABEL_SUGGESTIONS.map(function (s) { return '<option value="' + h(s.label) + '">'; }).join('');
  }

  function vRenderFields() {
    var box = $('v-fields-list');
    if (!box) return;
    vFillLabelSuggestions();
    if (!VFIELDS.length) { box.innerHTML = '<p class="lead" style="font-size:.82rem">لسه مفيش حقول — هيتظبطوا تلقائي بالحقول الأساسية (الاسم، التليفون، الإيميل، الدولة، التخصص) أول ما حد يفتح صفحة التسجيل.</p>'; return; }
    box.innerHTML = VFIELDS.map(function (f, i) {
      var isNew = !f.id;
      var typeOpts = Object.keys(FIELD_TYPE_LABELS).map(function (t) {
        return '<option value="' + t + '"' + (f.field_type === t ? ' selected' : '') + '>' + FIELD_TYPE_LABELS[t] + '</option>';
      }).join('');
      var optsRow = f.field_type === 'select'
        ? '<input class="v-in" id="vf-opts-' + i + '" placeholder="اختيارات، مفصولة بفاصلة" value="' + h((f.options || []).join(', ')) + '" style="margin-top:6px">'
        : '';
      return '<div class="v-optbox" data-vfi="' + i + '">'
        + '<div class="v-row" style="align-items:center">'
        + '  <div style="display:flex;flex-direction:column;gap:2px">'
        + '    <button type="button" class="mini-btn" style="padding:2px 8px" ' + (i === 0 ? 'disabled' : '') + ' onclick="vFieldMove(' + i + ',-1)">▲</button>'
        + '    <button type="button" class="mini-btn" style="padding:2px 8px" ' + (i === VFIELDS.length - 1 ? 'disabled' : '') + ' onclick="vFieldMove(' + i + ',1)">▼</button>'
        + '  </div>'
        + '  <input class="v-in" id="vf-label-' + i + '" list="vf-label-suggestions" placeholder="اسم الحقل — اكتب وهتلاقي اقتراحات" value="' + h(f.label || '') + '" style="flex:1;min-width:160px" oninput="vFieldLabelPicked(' + i + ')">'
        + '  <select class="v-in" id="vf-type-' + i + '" style="width:auto" onchange="vFieldTypeChanged(' + i + ')">' + typeOpts + '</select>'
        + '  <label style="display:flex;align-items:center;gap:4px;font-size:.82rem"><input type="checkbox" id="vf-req-' + i + '" ' + (f.required ? 'checked' : '') + '> مطلوب</label>'
        + '  <button type="button" class="mini-btn primary" onclick="vSaveField(' + i + ')">' + (isNew ? 'إضافة' : 'حفظ') + '</button>'
        + (isNew ? '' : '  <button type="button" class="mini-btn danger" onclick="vDeleteField(' + i + ')">حذف</button>')
        + '</div>'
        + '<div id="vf-optswrap-' + i + '">' + optsRow + '</div>'
        + '</div>';
    }).join('');
  }

  /* لو الأدمن اختار اقتراح جاهز من اللستة، نظبط النوع والاختيارات تلقائي بدل ما يعمل ده يدوي */
  window.vFieldLabelPicked = function (i) {
    var el = $('vf-label-' + i);
    if (!el) return;
    var match = FIELD_LABEL_SUGGESTIONS.filter(function (s) { return s.label === el.value; })[0];
    if (!match) return;
    var typeSel = $('vf-type-' + i);
    if (typeSel) { typeSel.value = match.type; }
    if (VFIELDS[i]) VFIELDS[i].field_type = match.type;
    var wrap = $('vf-optswrap-' + i);
    if (wrap) {
      wrap.innerHTML = (match.type === 'select')
        ? '<input class="v-in" id="vf-opts-' + i + '" placeholder="اختيارات، مفصولة بفاصلة" value="' + h((match.options || []).join(', ')) + '" style="margin-top:6px">'
        : '';
    }
  };

  window.vFieldTypeChanged = function (i) {
    var t = $('vf-type-' + i).value;
    if (VFIELDS[i]) VFIELDS[i].field_type = t;
    var wrap = $('vf-optswrap-' + i);
    if (wrap) wrap.innerHTML = (t === 'select') ? '<input class="v-in" id="vf-opts-' + i + '" placeholder="اختيارات، مفصولة بفاصلة" style="margin-top:6px">' : '';
  };

  window.vAddField = function () {
    VFIELDS.push({ id: null, label: '', field_type: 'text', required: false, position: VFIELDS.length + 1 });
    vRenderFields();
  };

  window.vFieldMove = async function (i, dir) {
    var j = i + dir;
    if (j < 0 || j >= VFIELDS.length) return;
    var tmp = VFIELDS[i]; VFIELDS[i] = VFIELDS[j]; VFIELDS[j] = tmp;
    vRenderFields();
    var order = VFIELDS.filter(function (f) { return f.id; }).map(function (f) { return f.id; });
    if (order.length && VSESS) await VQ.api.adminReorderFields(VSESS.id, order);
  };

  window.vSaveField = async function (i) {
    var f = VFIELDS[i];
    if (!f || !VSESS) return;
    var label = ($('vf-label-' + i) || {}).value || '';
    var type = ($('vf-type-' + i) || {}).value || 'text';
    var required = !!($('vf-req-' + i) || {}).checked;
    var optsEl = $('vf-opts-' + i);
    var options = (type === 'select' && optsEl) ? optsEl.value.split(',').map(function (s) { return s.trim(); }).filter(Boolean) : null;
    if (!label.trim()) { alert('اكتب اسم الحقل'); return; }
    var data = { label: label.trim(), field_type: type, required: required, options: options };
    var r = await VQ.api.adminSaveField(f.id, VSESS.id, data);
    if (r.error) { alert('حصل خطأ في حفظ الحقل'); return; }
    var fresh = await VQ.api.adminSession(VSESS.id);
    if (!fresh.error) {
      VFIELDS = (fresh.fields || []).slice().sort(function (a, b) { return (a.position || 0) - (b.position || 0); });
      vRenderFields();
    }
  };

  window.vDeleteField = async function (i) {
    var f = VFIELDS[i];
    if (!f || !f.id) return;
    if (!confirm('تمسح الحقل ده من فورم التسجيل؟')) return;
    var r = await VQ.api.adminDeleteField(f.id);
    if (r.error) { alert('حصل خطأ في المسح'); return; }
    VFIELDS.splice(i, 1);
    vRenderFields();
  };

  async function vSaveSession() {
    if (!VSESS) return;
    var cn = $('v-clientname');
    if (cn) vBrand().client_name = cn.value.trim();
    vBrand().bg_color = $('v-bgcolor').value || '#0f1b33';
    vBrand().panel_color = $('v-panelcolor').value || '#1d3f7a';
    vBrand().opt_color = $('v-optcolor').value || '#14305f';
    vBrand().text_color = $('v-textcolor').value || '#ffffff';
    var data = {
      title: $('v-title').value.trim(), subtitle: $('v-subtitle').value.trim(),
      access: $('v-access').value, named: $('v-named').value === '1',
      show_results: $('v-showresults').value !== 'reveal', results_mode: $('v-showresults').value, lang: $('v-lang').value,
      theme_color: $('v-color').value, header_text: $('v-headertext').value,
      require_registration: $('v-reqreg').value === '1', entry_word: $('v-entryword').value.trim(),
      waiting_text: $('v-waitingtext').value.trim(),
      branding: window.__vbrand || {}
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

  var VNEW_DEF = { ar: 'جلسة تصويت جديدة', en: 'New voting session' };
  /* العنوان الافتراضي بيتبع اللغة المختارة في النافذة. أي كلام كتبه بنفسه بيفضل زي ما هو،
     ولو العنوان الافتراضي لسه موجود في الآخر بيتغيّر مع اللغة ويسيب اللي كتبه قبله */
  function vNewLangChanged() {
    var t = $('v-new-title'), l = $('v-new-lang');
    if (!t || !l) return;
    var cur = String(t.value || '').trim();
    var to = VNEW_DEF[l.value] || VNEW_DEF.ar;
    if (cur === '' || cur === VNEW_DEF.ar || cur === VNEW_DEF.en) { t.value = to; return; }
    var defs = [VNEW_DEF.ar, VNEW_DEF.en];
    for (var i = 0; i < defs.length; i++) {
      var d = defs[i];
      if (d !== to && cur.length > d.length && cur.slice(-d.length) === d) {
        var pre = cur.slice(0, -d.length).replace(/[\s\-–—]+$/, '');
        t.value = pre ? pre + ' ' + to : to;
        return;
      }
    }
  }
  /* أول دوسة على خانة العنوان بتحدد العنوان الافتراضي كله، فأول حرف بيمسحه وتبدأ من الأول */
  function vNewTitleFocus(el) {
    try {
      var v = String((el && el.value) || '');
      if (v.indexOf(VNEW_DEF.ar) >= 0 || v.indexOf(VNEW_DEF.en) >= 0) {
        el.select();
        try { el.setSelectionRange(0, v.length); } catch (e) {}
      }
    } catch (e2) {}
  }

  function vNewSession() {
    var m = $('v-newmodal');
    if (!m) return;
    if ($('v-new-lang')) $('v-new-lang').value = 'ar';
    if ($('v-new-title')) $('v-new-title').value = VNEW_DEF.ar;
    m.classList.add('on');
    if ($('v-new-title')) setTimeout(function () { try { $('v-new-title').focus(); } catch (e) {} }, 50);
  }

  function vCloseNew() { var m = $('v-newmodal'); if (m) m.classList.remove('on'); }

  async function vCreateSession() {
    var title = ($('v-new-title') ? $('v-new-title').value : '').trim() || VNEW_DEF[lang];
    var lang = $('v-new-lang') ? $('v-new-lang').value : 'ar';
    vCloseNew();
    var r = await VQ.api.adminSaveSession(null, {
      title: title, access: 'anyone', named: true, show_results: false,
      lang: lang, theme_color: '#E8631E',
      header_text: lang === 'en' ? 'IDEA-EG · Live voting' : 'IDEA-EG · تصويت مباشر'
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
          var opts = (p.options || []).map(function (o) {
            return '<div style="font-size:.85rem;color:var(--ink-soft)">• '
              + (o.image_url ? '<img class="v-thumb" src="' + h(o.image_url) + '">' : '') + h(o.text) + '</div>';
          }).join('');
          var pi = VPOLLS.indexOf(p);
          return '<div class="v-card' + (p.status === 'live' ? ' current' : '') + '">'
            + '<div class="v-row" style="justify-content:space-between">'
            + '<div style="display:flex;gap:8px;align-items:flex-start">'
            + '<div style="display:flex;flex-direction:column;gap:2px">'
            + '<button type="button" class="mini-btn" style="padding:2px 8px" ' + (pi === 0 ? 'disabled' : '') + ' onclick="vPollMove(' + pi + ',-1)">▲</button>'
            + '<button type="button" class="mini-btn" style="padding:2px 8px" ' + (pi === VPOLLS.length - 1 ? 'disabled' : '') + ' onclick="vPollMove(' + pi + ',1)">▼</button>'
            + '</div>'
            + '<div>' + (p.image_url ? '<img class="v-thumb" src="' + h(p.image_url) + '">' : '') + '<b>' + h(p.question || '(بدون سؤال)') + '</b> ' + vStatusTag(p.status) + '</div>'
            + '</div>'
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

  window.vPollMove = async function (i, dir) {
    var j = i + dir;
    if (j < 0 || j >= VPOLLS.length) return;
    var tmp = VPOLLS[i]; VPOLLS[i] = VPOLLS[j]; VPOLLS[j] = tmp;
    vRenderPolls();
    var order = VPOLLS.map(function (p) { return p.id; });
    if (VSESS) await VQ.api.adminReorderPolls(VSESS.id, order);
  };

  function vEditPoll(id) {
    var p = id ? VPOLLS.filter(function (x) { return x.id === id; })[0] : null;
    VEDIT = p ? p.id : null;
    var isNew = !p;
    p = p || { question: '', ptype: 'mcq', options: [], auto_close_sec: 0 };
    var opts = (p.options && p.options.length) ? p.options : [{ id: 'o1', text: '' }, { id: 'o2', text: '' }];
    VEDITOR = '<div class="v-card current"><h4 style="margin:0 0 6px">' + (isNew ? 'تصويت جديد' : 'تعديل التصويت') + '</h4>'
      + '<label class="v-lbl">السؤال</label><input id="v-p-question" class="v-in" value="' + h(p.question) + '">'
      + '<label class="v-lbl">صورة السؤال (اختياري) — ارفع صورة من جهازك</label>'
      + '<div class="v-row"><input type="file" accept="image/*" id="v-p-imgfile" onchange="vUploadQImg(this)" style="font-size:.82rem">'
      + '<button class="mini-btn" onclick="vClearQImg()">مسح الصورة</button>'
      + '<span id="v-p-imgstatus" style="font-size:.8rem;color:#166534"></span></div>'
      + '<div id="v-p-imgprev"></div>'
      + '<div class="v-row" style="margin-top:8px">'
      + '<div><label class="v-lbl">النوع</label><select id="v-p-type" class="v-in" style="width:auto" onchange="vRenderOpts()">'
      + ['mcq', 'rating', 'text'].map(function (t) { return '<option value="' + t + '"' + (p.ptype === t ? ' selected' : '') + '>' + vTypeName(t) + '</option>'; }).join('')
      + '</select></div>'
      + '<div><label class="v-lbl">يقفل تلقائي بعد (ثانية — 0 = بدون)</label><input id="v-p-autoclose" type="number" min="0" class="v-in" style="width:110px" value="' + (p.auto_close_sec || 0) + '"></div>'
      + '</div><div id="v-p-opts" style="margin-top:8px"></div>'
      + '<div class="v-row" style="margin-top:12px"><button class="btn btn-primary" onclick="vSavePoll()">حفظ</button>'
      + '<button class="mini-btn" onclick="vCloseEditor()">إلغاء</button><span id="v-poll-msg" style="font-size:.82rem;color:#166534"></span></div></div>';
    window.__vopts = opts.map(function (o, i) { return { id: o.id || ('o' + (i + 1)), text: o.text || '', image_url: o.image_url || '' }; });
    window.__vimg = p.image_url || '';
    vRenderPolls();
    vRenderOpts();
    vRenderQImgPrev();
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
    box.innerHTML = '<label class="v-lbl">الاختيارات (٢ لحد ٨) — كل اختيار تقدر تضيف له صورة</label>' + opts.map(function (o, i) {
      return '<div class="v-optbox">'
        + '<div class="v-opt"><input type="text" value="' + h(o.text) + '" placeholder="اختيار ' + (i + 1) + '" oninput="window.__vopts[' + i + '].text=this.value">'
        + '<button class="mini-btn danger" onclick="vDelOpt(' + i + ')">✕</button></div>'
        + '<div class="v-optimg">'
        + (o.image_url ? '<img src="' + h(o.image_url) + '">' : '<span class="v-empty">مفيش صورة</span>')
        + '<label class="mini-btn" style="cursor:pointer;margin:0">📷 ارفع صورة<input type="file" accept="image/*" style="display:none" onchange="vUploadOptImg(this,' + i + ')"></label>'
        + (o.image_url ? '<button class="mini-btn" onclick="vClearOptImg(' + i + ')">مسح</button>' : '')
        + '</div></div>';
    }).join('') + '<button class="mini-btn" style="margin-top:6px" onclick="vAddOpt()">+ اختيار</button>';
  }

  function vAddOpt() {
    if ((window.__vopts || []).length >= 8) return;
    window.__vopts.push({ id: 'o' + (window.__vopts.length + 1), text: '', image_url: '' });
    vRenderOpts();
  }

  /* ---------------------------------------------------------------- image upload
     the pipeline (read → shrink → upload) lives in vote-core.js as VQ.img.upload */
  function vUploadImage(file) { return VQ.img.upload(file); }

  function vRenderQImgPrev() {
    var box = $('v-p-imgprev');
    if (!box) return;
    box.innerHTML = window.__vimg
      ? '<img src="' + h(window.__vimg) + '" style="max-height:120px;border-radius:8px;margin-top:6px;border:1px solid var(--line)">'
      : '';
  }

  async function vUploadQImg(inp) {
    var f = inp.files && inp.files[0];
    if (!f) return;
    var st = $('v-p-imgstatus');
    if (st) { st.style.color = '#6b6b62'; st.textContent = 'جاري الرفع...'; }
    try {
      window.__vimg = await vUploadImage(f);
      if (st) { st.style.color = '#166534'; st.textContent = '✓ الصورة جاهزة — دوس حفظ'; }
      vRenderQImgPrev();
    } catch (e) {
      if (st) { st.style.color = '#A32D2D'; st.textContent = 'خطأ: ' + e.message; }
    }
  }

  function vClearQImg() {
    window.__vimg = '';
    var st = $('v-p-imgstatus'); if (st) st.textContent = '';
    vRenderQImgPrev();
  }

  async function vUploadOptImg(inp, i) {
    var f = inp.files && inp.files[0];
    if (!f) return;
    var o = (window.__vopts || [])[i];
    if (!o) return;
    try {
      o.image_url = await vUploadImage(f);
    } catch (e) {
      alert('مش قادر أرفع الصورة: ' + e.message);
    }
    vRenderOpts();
  }

  function vClearOptImg(i) {
    var o = (window.__vopts || [])[i];
    if (!o) return;
    o.image_url = '';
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
    var data = { question: $('v-p-question').value.trim(), ptype: t, auto_close_sec: parseInt($('v-p-autoclose').value, 10) || 0, image_url: window.__vimg || '' };
    if (!data.question) { $('v-poll-msg').style.color = '#A32D2D'; $('v-poll-msg').textContent = 'اكتب السؤال'; return; }
    if (t === 'mcq') {
      var opts = (window.__vopts || []).filter(function (o) { return o.text.trim() || o.image_url; })
        .map(function (o, i) { return { id: o.id || ('o' + (i + 1)), text: o.text.trim(), image_url: o.image_url || '' }; });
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
    try { vSyncStageAll(); } catch (e) {}
    try { vSyncPublic(); } catch (e) {}
  }

  /* نسخ موثوق على الموبايل: clipboard API، وبعدها execCommand، وبعدها نعرض اللينك ينسخه بإيده */
  async function vCopy(t, btn) {
    var txt = String(t || '').trim();
    if (txt === '—') txt = '';
    var how = 'fail';
    if (txt) {
      try {
        if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext !== false) {
          await navigator.clipboard.writeText(txt); how = 'ok';
        }
      } catch (e) { how = 'fail'; }
      if (how !== 'ok') {
        try {
          var ta = document.createElement('textarea');
          ta.value = txt; ta.setAttribute('readonly', '');
          ta.style.position = 'fixed'; ta.style.top = '0'; ta.style.left = '0';
          ta.style.width = '1px'; ta.style.height = '1px'; ta.style.padding = '0';
          ta.style.border = '0'; ta.style.opacity = '0.01';
          document.body.appendChild(ta);
          ta.focus(); ta.select();
          try { ta.setSelectionRange(0, txt.length); } catch (e3) {}
          how = document.execCommand('copy') ? 'ok' : 'fail';
          document.body.removeChild(ta);
        } catch (e2) { how = 'fail'; }
      }
      if (how !== 'ok') {
        try { window.prompt('انسخ اللينك من هنا (دوس مطوّل وانسخ)', txt); how = 'manual'; } catch (e4) { how = 'fail'; }
      }
    }
    if (btn && btn.tagName === 'BUTTON') {
      var old = btn.getAttribute('data-label') || btn.textContent;
      btn.setAttribute('data-label', old);
      btn.textContent = how === 'ok' ? '✓ اتنسخ' : (how === 'manual' ? '📋 انسخ من الرسالة' : (txt ? 'مش قادر أنسخ' : 'مفيش لينك'));
      setTimeout(function () { btn.textContent = old; }, 1800);
    }
    return how;
  }

  /* السطر نفسه بقى زر نسخ: دوسة على اللينك أو الكود بتنسخه وتقولك اتنسخ */
  function vRowText(el) {
    if (!el) return '';
    var sp = el.querySelector ? el.querySelector('#v-join-url,#v-stage-url') : null;
    var t = sp ? sp.textContent : el.textContent;
    return String(t || '').replace('📋 نسخ', '').trim();
  }
  async function vCopyRow(el) {
    var txt = vRowText(el);
    var how = await vCopy(txt, null);
    var ok = how === 'ok';
    var badge = el && el.querySelector ? el.querySelector('.v-cp') : null;
    if (badge) {
      if (!badge.getAttribute('data-old')) badge.setAttribute('data-old', badge.textContent);
      badge.textContent = ok ? '✓ اتنسخ' : (how === 'manual' ? '📋 انسخ من الرسالة' : (txt ? 'مش قادر أنسخ' : 'مفيش لينك'));
      badge.classList.toggle('ok', ok);
      clearTimeout(badge._t);
      badge._t = setTimeout(function () {
        badge.textContent = badge.getAttribute('data-old') || '📋 نسخ';
        badge.classList.remove('ok');
      }, 1800);
    } else if (el && el.style) {
      el.style.boxShadow = ok ? '0 0 0 2px #166534 inset' : (txt ? '0 0 0 2px #A32D2D inset' : 'none');
      clearTimeout(el._t);
      el._t = setTimeout(function () { el.style.boxShadow = 'none'; }, 1200);
    }
    return how;
  }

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
          var oi = (p.options || []).filter(function (x) { return x.id === o.option_id; })[0];
          html += '<div class="v-bar"><div class="v-barlbl"><span>' + (oi && oi.image_url ? '<img class="v-thumb" src="' + h(oi.image_url) + '">' : '') + h(o.text) + '</span><span>' + o.pct + '% (' + o.count + ')</span></div>'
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
    var rbox = $('v-run-polls');
    if (rbox) {
      var plist = (st.polls || []).map(function (x) {
        return '<div class="v-card' + (x.status === 'live' ? ' current' : '') + '" style="margin:6px 0">'
          + '<div class="v-row" style="justify-content:space-between;align-items:center">'
          + '<div><b>' + h(x.question || '(بدون سؤال)') + '</b> ' + vStatusTag(x.status) + '</div>'
          + '<div class="v-row">'
          + '<button class="mini-btn" onclick="vSetPoll(\'' + x.id + '\',\'live\')">▶ افتح</button>'
          + '<button class="mini-btn" onclick="vSetPoll(\'' + x.id + '\',\'closed\')">⏸ اقفل</button>'
          + '<button class="mini-btn" onclick="vReveal(\'' + x.id + '\',' + (!x.reveal) + ')">' + (x.reveal ? '🙈 اخفي' : '👁 اظهر') + '</button>'
          + '</div></div></div>';
      }).join('');
      rbox.innerHTML = plist
        ? '<h4 style="margin:16px 0 4px">تشغيل التصويتات في الجلسة</h4><p class="lead" style="font-size:.82rem;margin:0 0 6px">افتح تصويت منهم عشان يظهر على الشاشة وعلى موبايلات الحضور.</p>' + plist
        : '';
    }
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
  window.vCreateSession = vCreateSession;
  window.vCloseNew = vCloseNew;
  window.vUploadQImg = vUploadQImg;
  window.vClearQImg = vClearQImg;
  window.vUploadOptImg = vUploadOptImg;
  window.vBrandUpload = vBrandUpload;
  window.vBrandClear = vBrandClear;
  window.vBrandOpacity = vBrandOpacity;
  window.vClearOptImg = vClearOptImg;
  window.vSub = vSub;
  window.vOnNamedChange = vOnNamedChange;
  /* ---------------------------------------------------------------- Excel import */
  var VXL_HEAD = ['السؤال', 'النوع', 'صورة السؤال', 'يقفل بعد (ثانية)'];
  for (var _xi = 1; _xi <= 8; _xi++) VXL_HEAD.push('الاختيار ' + _xi);
  for (var _xj = 1; _xj <= 8; _xj++) VXL_HEAD.push('صورة الاختيار ' + _xj);
  var VXL_TYPES = {
    'اختيار': 'mcq', 'اختيار من متعدد': 'mcq', 'mcq': 'mcq',
    'تقييم': 'rating', 'تقييم 1-5': 'rating', 'تقييم ١-٥': 'rating', 'rating': 'rating',
    'نص': 'text', 'نص مفتوح': 'text', 'text': 'text', 'open text': 'text', 'open': 'text',
    'choice': 'mcq', 'multiple choice': 'mcq', 'poll': 'mcq'
  };

  var VXL_HEAD_EN = ['Question', 'Type', 'Question image', 'Closes after (seconds)'];
  for (var _xk = 1; _xk <= 8; _xk++) VXL_HEAD_EN.push('Option ' + _xk);
  for (var _xl = 1; _xl <= 8; _xl++) VXL_HEAD_EN.push('Option image ' + _xl);
  /* نفس الأعمدة بنفس الترتيب، بس بالأنجليزي */
  function vXlHeadLang(head) {
    function eq(set) {
      for (var i = 0; i < head.length; i++) {
        if (String(head[i]).toLowerCase() !== String(set[i]).toLowerCase()) return false;
      }
      return true;
    }
    if (head.length < 4) return '';
    if (eq(VXL_HEAD)) return 'ar';
    if (eq(VXL_HEAD_EN)) return 'en';
    return '';
  }
  function vXlNorm(s) { return String(s == null ? '' : s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim(); }
  function vXlIsUrl(s) { return /^https?:\/\/\S+$/i.test(String(s || '')); }
  function vTemplateUrl() {
    var u = location.href.split('?')[0].split('#')[0];
    return /quiz-admin\.html$/.test(u) ? u.replace(/quiz-admin\.html$/, 'vote-template.html') : u.replace(/[^\/]*$/, 'vote-template.html');
  }
  /* القالب بيتولّد وينزل من نفس الصفحة — مفيش صفحة فاضية ولا ملف ناقص */
  /* القالب بلغتين: نفس الأعمدة بنفس الترتيب، عربي أو إنجليزي */
  function vBuildTemplateWb(lang) {
    var en = String(lang || 'ar') === 'en';
    var head = (en ? VXL_HEAD_EN : VXL_HEAD).slice();
    var rows = [head];
    if (en) {
      rows.push(['Best poster at the conference?', 'choice', '', '60', 'Ahmed Sami', 'Mona Abdelrahman', 'Karim Fouad']);
      rows.push(['Rate the opening session', 'rating', '', '']);
      rows.push(['Which topic would you like next year?', 'text', '', '']);
    } else {
      rows.push(['أفضل بوستر في المؤتمر؟', 'اختيار', '', '60', 'أحمد سامي', 'منى عبد الرحمن', 'كريم فؤاد']);
      rows.push(['قيّم الجلسة الافتتاحية', 'تقييم', '', '']);
      rows.push(['إيه الموضوع اللي تحب نشوفه السنة الجاية؟', 'نص', '', '']);
    }
    var ws = XLSX.utils.aoa_to_sheet(rows);
    ws['!cols'] = head.map(function (x, i) { return { wch: i === 0 ? 42 : (i === 1 ? 10 : (i === 3 ? 18 : 18)) }; });
    var wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, en ? 'Questions' : 'الأسئلة');
    return wb;
  }
  function vDownloadTemplate(lang) {
    var en = String(lang || 'ar') === 'en';
    try {
      if (!window.XLSX) throw new Error('no xlsx');
      XLSX.writeFile(vBuildTemplateWb(lang), en ? 'IDEA-vote-template-EN.xlsx' : 'IDEA-vote-template.xlsx');
      vImportMsg(en
        ? 'English template downloaded ✓ — fill it in, then upload it with the orange button below.'
        : 'القالب اتنزّل ✓ — املأه على الكمبيوتر أو الموبايل، وبعدها ارفعه من الزرار البرتقالي تحت.', 'ok');
    } catch (e) {
      vImportMsg('التحميل المباشر مش شغال في المتصفح ده. لينك القالب: <b>' + h(vTemplateUrl()) + '</b> — استخدم «نسخ لينك القالب».', 'err');
    }
  }
  /* the template page opens in a new tab only; it must never take over the admin page */
  function vOpenTemplatePage() {
    var u = vTemplateUrl();
    try {
      var w = window.open(u, '_blank', 'noopener');
      if (!w) vImportMsg('المتصفح منع فتح الصفحة. لينك القالب: <b>' + h(u) + '</b> — استخدم «نسخ لينك القالب».', 'err');
    } catch (e) {
      vImportMsg('لينك القالب: <b>' + h(u) + '</b> — استخدم «نسخ لينك القالب».', 'err');
    }
  }
  function vCopyTemplateLink(btn) { vCopy(vTemplateUrl(), btn); }

  function vImportMsg(html, kind) {
    var box = $('v-import-msg'); if (!box) return;
    var col = kind === 'err' ? '#A32D2D' : (kind === 'ok' ? '#166534' : 'var(--ink-soft)');
    box.innerHTML = '<div style="font-size:.86rem;color:' + col + ';line-height:1.6">' + html + '</div>';
  }

  function vReadWorkbook(file) {
    return new Promise(function (res, rej) {
      var fr = new FileReader();
      fr.onload = function () { res(fr.result); };
      fr.onerror = function () { rej(new Error('read')); };
      fr.readAsArrayBuffer(file);
    }).then(function (buf) {
      if (!window.XLSX) throw new Error('no xlsx');
      var wb = XLSX.read(new Uint8Array(buf), { type: 'array' });
      var name = wb.SheetNames[0];
      var rows = XLSX.utils.sheet_to_json(wb.Sheets[name], { header: 1, raw: false, defval: '', blankrows: true });
      return { sheet: name, rows: rows || [] };
    });
  }

  /* strict validation: the file either matches the template exactly or nothing is created */
  function vValidateWorkbook(rows) {
    var errs = [];
    if (!rows || !rows.length) return { errs: ['الملف فاضي.'] };
    var head = (rows[0] || []).map(vXlNorm);
    while (head.length && !head[head.length - 1]) head.pop();
    if (head.length < 4) {
      errs.push('صف العناوين ناقص: لازم يبدأ بـ «السؤال» و«النوع» و«صورة السؤال» و«يقفل بعد (ثانية)» — أو بالإنجليزي Question / Type / Question image / Closes after (seconds) — زي القالب.');
    } else if (head.length > VXL_HEAD.length) {
      errs.push('صف العناوين فيه ' + head.length + ' عمود، والقالب ٢٠ عمود بالكتير. متزيدش أعمدة.');
    } else if (!vXlHeadLang(head)) {
      for (var c = 0; c < head.length; c++) {
        var wAr = VXL_HEAD[c], wEn = VXL_HEAD_EN[c], got = String(head[c] || '');
        if (got.toLowerCase() !== wAr.toLowerCase() && got.toLowerCase() !== wEn.toLowerCase()) {
          errs.push('عمود ' + (c + 1) + ': المفروض «' + wAr + '» أو «' + wEn + '» — لقيت «' + (got || 'فاضي') + '». متغيّرش عناوين الأعمدة ولا ترتيبها.');
        }
      }
    }
    if (errs.length) return { errs: errs };

    var polls = [];
    for (var r = 1; r < rows.length; r++) {
      var row = rows[r] || [];
      var cells = VXL_HEAD.map(function (_, i) { return vXlNorm(row[i]); });
      var allEmpty = cells.every(function (x) { return !x; });
      if (allEmpty) continue;
      var line = r + 1;
      var q = cells[0], typeRaw = cells[1], qimg = cells[2], autoRaw = cells[3];
      var opts = [], oimgs = [];
      for (var k = 0; k < 8; k++) { opts.push(cells[4 + k]); oimgs.push(cells[12 + k]); }
      if (!q) { errs.push('صف ' + line + ': خانة «السؤال» فاضية.'); continue; }
      var ptype = VXL_TYPES[typeRaw] || VXL_TYPES[typeRaw.toLowerCase()];
      if (!ptype) { errs.push('صف ' + line + ': النوع «' + (typeRaw || 'فاضي') + '» مش معروف. اكتب واحد من: اختيار / choice، تقييم / rating، نص / text.'); continue; }
      if (qimg && !vXlIsUrl(qimg)) errs.push('صف ' + line + ': «صورة السؤال» لازم تكون لينك بيبدأ بـ http أو تسيبها فاضية.');
      var auto = 0;
      if (autoRaw) {
        if (!/^\d+$/.test(autoRaw)) errs.push('صف ' + line + ': «يقفل بعد (ثانية)» لازم رقم صحيح، أو سيبها فاضية.');
        else auto = parseInt(autoRaw, 10);
      }
      var options = [];
      if (ptype === 'mcq') {
        for (var k2 = 0; k2 < 8; k2++) {
          var t = opts[k2], im = oimgs[k2];
          if (!t && !im) continue;
          if (im && !vXlIsUrl(im)) errs.push('صف ' + line + ': «صورة الاختيار ' + (k2 + 1) + '» لازم تكون لينك بيبدأ بـ http.');
          if (!t) { errs.push('صف ' + line + ': «الاختيار ' + (k2 + 1) + '» فيه صورة بس من غير نص.'); continue; }
          options.push({ id: 'o' + (options.length + 1), text: t, image_url: im || '' });
        }
        if (options.length < 2) errs.push('صف ' + line + ': نوع «اختيار» محتاج اختيارين على الأقل في أعمدة الاختيارات.');
      } else {
        var anyOpt = opts.concat(oimgs).some(function (x) { return !!x; });
        if (anyOpt) errs.push('صف ' + line + ': نوع «' + (ptype === 'rating' ? 'تقييم' : 'نص') + '» مش بياخد اختيارات — سيب أعمدة الاختيارات والصور فاضية.');
      }
      polls.push({ line: line, question: q, ptype: ptype, image_url: qimg || '', auto_close_sec: auto, options: options });
    }
    if (!errs.length && !polls.length) errs.push('الملف مفيهوش ولا سؤال تحت العناوين.');
    if (polls.length > 50) errs.push('الحد الأقصى ٥٠ سؤال في الملف الواحد — الملف فيه ' + polls.length + '.');
    return { errs: errs, polls: polls };
  }

  async function vImportXlsx(inp) {
    var f = inp.files && inp.files[0];
    if (!f) return;
    if (!VSESS) { vImportMsg('اختار جلسة الأول.', 'err'); inp.value = ''; return; }
    var nm = $('v-xlsx-name'); if (nm) nm.textContent = 'الملف المختار: ' + f.name;
    vImportMsg('بقرأ الملف…');
    var parsed;
    try { parsed = await vReadWorkbook(f); }
    catch (e) { vImportMsg('مش قادر أقرأ الملف كإكسل. اتأكد إنه ملف <b>.xlsx</b> سليم من القالب.', 'err'); inp.value = ''; return; }
    var v = vValidateWorkbook(parsed.rows);
    if (v.errs && v.errs.length) {
      var list = v.errs.slice(0, 12).map(function (e) { return '<div>• ' + h(e) + '</div>'; }).join('');
      var more = v.errs.length > 12 ? '<div>• و' + (v.errs.length - 12) + ' غلط كمان</div>' : '';
      vImportMsg('<b>الملف مش مطابق للقالب — مفيش أي تصويت اتضاف.</b>' + list + more, 'err');
      inp.value = '';
      return;
    }
    var rows2 = v.polls;
    var sum = rows2.map(function (p) {
      return '<div>• صف ' + p.line + ': ' + h(p.question) + ' — ' + vTypeName(p.ptype) + (p.ptype === 'mcq' ? ' (' + p.options.length + ' اختيارات)' : '') + '</div>';
    }).join('');
    vImportMsg('<b>الملف سليم: ' + rows2.length + ' تصويت جاهز للإضافة.</b>' + sum
      + '<div style="margin-top:10px"><button class="mini-btn primary" id="v-import-go">إنشاء ' + rows2.length + ' تصويت</button></div>', 'ok');
    var go = $('v-import-go');
    if (go) go.onclick = function () { vImportCreate(rows2, go); };
  }

  async function vImportCreate(rows, btn) {
    if (btn) { btn.disabled = true; btn.textContent = 'بضيف…'; }
    var done = 0, failed = [];
    for (var i = 0; i < rows.length; i++) {
      var p = rows[i];
      var r = await VQ.api.adminSavePoll(null, VSESS.id, {
        question: p.question, ptype: p.ptype, options: p.options,
        image_url: p.image_url || null, auto_close_sec: p.auto_close_sec || 0
      });
      if (r && r.error) failed.push(p.line); else done++;
    }
    await vLoadSession();
    var box = '<b>اتضاف ' + done + ' تصويت.</b>';
    if (failed.length) box += '<div>مش اتعملوا: صفوف ' + failed.join(', ') + '</div>';
    box += '<div style="margin-top:4px">التصويتات بتنزل مسودة — افتح واحد منهم بزر «▶ افتح».</div>';
    vImportMsg(box, failed.length ? 'err' : 'ok');
    var inp = $('v-xlsx'); if (inp) inp.value = '';
  }

  // ---------------- aggregate results: every poll's result in one view
  function vTypeLabel(t) {
    return t === 'mcq' ? 'اختيار من متعدد' : (t === 'rating' ? 'تقييم ١-٥' : (t === 'poll' ? 'استطلاع رأي' : 'إجابة مكتوبة'));
  }
  function vAllResClose() {
    var box = $('v-allres'); if (box) { box.innerHTML = ''; box.dataset.on = ''; }
    var b = $('v-allres-btn'); if (b) b.textContent = '👁 اعرض النتيجة الإجمالية';
  }
  async function vToggleAllResults() {
    var box = $('v-allres'), btn = $('v-allres-btn');
    if (!box || !VSESS) return;
    if (box.dataset.on === '1') { vAllResClose(); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'بحسب…'; }
    box.innerHTML = '<div style="font-size:.86rem;color:var(--ink-soft)">بحسب النتائج…</div>';
    var r;
    try { r = await VQ.api.adminResults(VSESS.id); } catch (e) { r = { error: 'network' }; }
    if (btn) btn.disabled = false;
    if (!r || r.error) {
      box.innerHTML = '<div style="color:#A32D2D;font-size:.86rem">مش قادر أجيب النتائج دلوقتي. جرّب تاني.</div>';
      if (btn) btn.textContent = '👁 اعرض النتيجة الإجمالية';
      return;
    }
    box.dataset.on = '1';
    if (btn) btn.textContent = '🙈 اقفل النتيجة الإجمالية';
    var polls = r.polls || [], ballots = r.ballots || 0, parts = r.participants || 0;
    var html = '<div style="background:#FFF7F1;border:1px solid #F3C9AE;border-radius:8px;padding:8px 10px;font-size:.86rem;margin-bottom:10px">'
      + '<b>إجمالي الأصوات: ' + ballots + '</b> · مشاركين دخلوا: ' + parts + ' · عدد التصويتات: ' + polls.length + '</div>';
    if (!polls.length) {
      box.innerHTML = html + '<div style="font-size:.86rem;color:var(--ink-soft)">مفيش تصويتات في الجلسة دي.</div>';
      return;
    }
    polls.forEach(function (p, i) {
      var res = p.results || {}, total = res.total || 0;
      var st = p.status === 'open' ? 'مفتوح' : (p.status === 'closed' ? 'مقفول' : 'مسودة');
      html += '<div style="border:1px solid var(--line);border-radius:8px;padding:10px;margin-bottom:8px">'
        + '<div style="display:flex;gap:6px;flex-wrap:wrap;align-items:baseline"><b>' + (i + 1) + '. ' + h(p.question || '') + '</b>'
        + '<span style="font-size:.75rem;color:var(--ink-soft)">' + vTypeLabel(p.ptype) + ' · ' + st + '</span></div>'
        + '<div style="font-size:.8rem;color:var(--ink-soft);margin:2px 0 6px">' + total + ' صوت</div>';
      if (!total) {
        html += '<div style="font-size:.84rem;color:var(--ink-soft)">مفيش أصوات لسه.</div>';
      } else if (res.kind === 'mcq') {
        (res.options || []).forEach(function (o) {
          html += '<div style="margin:4px 0"><div style="display:flex;justify-content:space-between;font-size:.84rem"><span>' + h(o.text || '') + '</span><span>' + o.count + ' · ' + o.pct + '%</span></div>'
            + '<div style="height:8px;background:#F1E7DF;border-radius:4px;overflow:hidden"><div style="height:100%;width:' + Math.max(1, o.pct) + '%;background:#E8631E"></div></div></div>';
        });
      } else if (res.kind === 'rating') {
        html += '<div style="font-size:.9rem;margin-bottom:4px"><b>المتوسط: ' + (res.avg || 0) + ' من ٥</b></div>';
        (res.dist || []).forEach(function (c, k) {
          var pct = (res.pct && res.pct[k]) || 0;
          html += '<div style="margin:3px 0"><div style="display:flex;justify-content:space-between;font-size:.82rem"><span>' + (k + 1) + ' ★</span><span>' + c + ' · ' + pct + '%</span></div>'
            + '<div style="height:7px;background:#F1E7DF;border-radius:4px;overflow:hidden"><div style="height:100%;width:' + Math.max(1, pct) + '%;background:#E8631E"></div></div></div>';
        });
      } else {
        var texts = res.texts || [];
        texts.slice(0, 10).forEach(function (t) {
          html += '<div style="font-size:.84rem;padding:3px 0;border-bottom:1px dashed #eee">' + h(t.text || '') + (t.count > 1 ? ' <span style="color:var(--ink-soft)">×' + t.count + '</span>' : '') + '</div>';
        });
        if (texts.length > 10) html += '<div style="font-size:.8rem;color:var(--ink-soft);margin-top:4px">و' + (texts.length - 10) + ' إجابة تانية</div>';
      }
      html += '</div>';
    });
    box.innerHTML = html;
  }

  // ---------------- delete the vote session: names it, and is bound to the id captured when the dialog opened
  var VDEL = null;
  function vDelDialogClose() {
    var m = document.getElementById('v-del-modal');
    if (m && m.parentNode) m.parentNode.removeChild(m);
    VDEL = null;
  }
  function vDeleteSession() {
    if (!VSESS) return;
    VDEL = {
      id: VSESS.id,
      title: VSESS.title || '(بدون اسم)',
      code: VSESS.code || '—',
      ballots: VSESS._ballots || 0,
      participants: VSESS._participants || 0
    };
    var warn = VDEL.ballots > 0
      ? 'الجلسة فيها ' + VDEL.ballots + ' صوت من ' + VDEL.participants + ' مشارك، وكلهم هيتحذفوا نهائي.'
      : 'الجلسة مفيش فيها أصوات.';
    var old = document.getElementById('v-del-modal');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var m = document.createElement('div');
    m.id = 'v-del-modal';
    m.setAttribute('style', 'position:fixed;inset:0;background:rgba(12,22,40,.55);z-index:99999;display:flex;align-items:center;justify-content:center;padding:16px');
    m.innerHTML = '<div style="background:#fff;border-radius:14px;max-width:430px;width:100%;padding:18px;box-shadow:0 18px 50px rgba(0,0,0,.28);direction:rtl;text-align:right">'
      + '<div style="font-size:1.05rem;font-weight:800;margin-bottom:10px">تأكيد حذف الجلسة</div>'
      + '<div style="background:#FFF7F1;border:1px solid #F3C9AE;border-radius:10px;padding:10px 12px;margin-bottom:10px">'
      + '<div style="font-size:.98rem;font-weight:700">«' + h(VDEL.title) + '»</div>'
      + '<div style="font-size:.85rem;color:#6b6b66;margin-top:4px">كود الدخول: <b dir="ltr">' + h(VDEL.code) + '</b></div>'
      + '</div>'
      + '<div style="font-size:.86rem;color:#A32D2D;margin-bottom:12px">' + warn + ' مش هينفع ترجع بعد كده.</div>'
      + '<div style="display:flex;gap:8px;justify-content:flex-end">'
      + '<button class="mini-btn" onclick="vDelDialogClose()">إلغاء</button>'
      + '<button class="mini-btn danger" id="v-del-confirm" onclick="vDeleteSessionConfirm()">امسح «' + h(VDEL.code) + '» نهائي</button>'
      + '</div></div>';
    document.body.appendChild(m);
  }
  async function vDeleteSessionConfirm() {
    var t = VDEL;
    if (!t) return;
    var sel = $('v-sess-select');
    var nowId = (VSESS && VSESS.id) || null;
    var selId = sel ? sel.value : null;
    var m = document.getElementById('v-del-modal');
    if (nowId !== t.id || (selId && selId !== t.id)) {
      if (m) {
        m.firstChild.innerHTML = '<div style="font-size:1.05rem;font-weight:800;margin-bottom:10px">مش هحذف</div>'
          + '<div style="font-size:.9rem;line-height:1.8;margin-bottom:12px">الجلسة المختارة اتغيرت وأنت بتأكد.<br>'
          + 'المطلوب حذفه: <b>' + h(t.title) + '</b> (كود ' + h(t.code) + ')<br>'
          + 'المختار دلوقتي حاجة تانية، فمش هلمس أي حاجة. اقفل الرسالة دي واختار الجلسة من الأول.</div>'
          + '<div style="display:flex;justify-content:flex-end"><button class="mini-btn" onclick="vDelDialogClose()">تمام</button></div>';
      }
      return;
    }
    var btn = $('v-del-confirm');
    if (btn) { btn.disabled = true; btn.textContent = 'بحذف…'; }
    var r;
    try { r = await VQ.api.adminDeleteSession(t.id); } catch (e) { r = { error: 'network' }; }
    if (!r || r.error) {
      if (m) {
        m.firstChild.innerHTML = '<div style="font-size:.95rem;color:#A32D2D;margin-bottom:12px">مش قادر أحذف الجلسة. جرّب تاني.</div>'
          + '<div style="display:flex;justify-content:flex-end"><button class="mini-btn" onclick="vDelDialogClose()">تمام</button></div>';
      }
      return;
    }
    vDelDialogClose();
    VSESS = null; VPOLLS = [];
    var msgEl = $('v-del-msg');
    if (msgEl) { msgEl.style.color = 'var(--ink-soft)'; msgEl.textContent = 'اتمسحت «' + t.title + '» (كود ' + t.code + ').'; }
    await vLoadSessions();
    // the combined session dropdown up top (quiz-admin.html) lists vote sessions too
    // and has no other way to know one just disappeared — let it refresh itself.
    if (typeof window.onVoteSessionDeleted === 'function') window.onVoteSessionDeleted();
  }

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
  window.vNewLangChanged = vNewLangChanged;
  window.vImportXlsx = vImportXlsx;
  window.vDownloadTemplate = vDownloadTemplate;
  window.vCopyTemplateLink = vCopyTemplateLink;
  window.vCopyRow = vCopyRow;
  window.vOpenTemplatePage = vOpenTemplatePage;
  window.vBuildTemplateWb = vBuildTemplateWb;
  window.vNewTitleFocus = vNewTitleFocus;
  window.vToggleAllResults = vToggleAllResults;
  window.vToggleStageAll = vToggleStageAll;
  window.vSyncPublic = vSyncPublic;
  // ---------------- permanent public link (/vote): one printed QR, controlled from quiz-admin's settings tab
  function vPublicUrl() {
    return location.href.replace(/[?#].*$/, '').replace(/quiz-admin\.html$/, 'join.html');
  }
  function vSyncPublic() {
    if (!VSESS) return;
    var st = $('v-pub-state');
    if (st) st.innerHTML = VSESS.is_public
      ? '<span style="background:#DCFCE7;color:#166534;padding:2px 8px;border-radius:6px;font-weight:700">🟢 Live</span> ' + h(VSESS.title || '(بدون اسم)')
      : 'اللينك الثابت دلوقتي على جلسة تانية، أو مفيش جلسة مختارة.';
  }
  // called from quiz-admin.html's unified "خلي الجلسة دي هي الدايمة" button after it changes
  // this session's public flag, so this tab's own (read-only) status line doesn't go stale.
  window.vRefreshIfCurrent = async function (id) {
    if (!VSESS || VSESS.id !== id) return;
    try {
      var sb = window.getSupabaseClient();
      var r = await sb.rpc('vote_admin_session', { p_session: id });
      if (!r.error && r.data && r.data.session) VSESS.is_public = !!r.data.session.is_public;
    } catch (e) {}
    vSyncPublic();
  };

  window.vSyncStageAll = vSyncStageAll;
  // ---------------- stage screen: switch between the live poll and the aggregate results
  function vStageAllLabel(mode) {
    var b = $('v-stage-all-btn'); if (!b) return;
    b.textContent = (mode === 'all') ? '↩️ رجّع التصويت الحالي على شاشة العرض' : '📺 اعرض الإجمالي على شاشة العرض';
  }
  function vSyncStageAll() {
    if (!VSESS) return;
    vStageAllLabel(VSESS.stage_mode || 'poll');
    var msg = $('v-stage-all-msg');
    if (msg) msg.innerHTML = (VSESS.stage_mode === 'all')
      ? 'شاشة العرض دلوقتي على النتيجة الإجمالية.'
      : '';
  }
  async function vToggleStageAll() {
    var btn = $('v-stage-all-btn'), msg = $('v-stage-all-msg');
    if (!VSESS) return;
    var cur = VSESS.stage_mode || 'poll';
    var next = (cur === 'all') ? 'poll' : 'all';
    if (btn) { btn.disabled = true; btn.textContent = 'بحوّل…'; }
    var r;
    try {
      var sb = window.getSupabaseClient();
      var res = await sb.rpc('vote_admin_set_stage', { p_session: VSESS.id, p_mode: next });
      if (res && res.error) r = { error: res.error.message || 'rpc' };
      else { r = res && res.data ? res.data : {}; if (r.error) r = { error: r.error }; }
    } catch (e) { r = { error: 'network' }; }
    if (btn) btn.disabled = false;
    if (!r || r.error) {
      vStageAllLabel(cur);
      if (msg) msg.innerHTML = '<span style="color:#A32D2D">مش قادر أغيّر شاشة العرض دلوقتي. جرّب تاني.</span>';
      return;
    }
    VSESS.stage_mode = r.stage_mode || next;
    vStageAllLabel(VSESS.stage_mode);
    if (msg) {
      msg.innerHTML = (VSESS.stage_mode === 'all')
        ? 'الشاشة دلوقتي بتعرض النتيجة الإجمالية لكل التصويتات. '
          + '<button class="mini-btn" style="margin-top:6px" onclick="vOpenStage()">🖥 افتح شاشة العرض</button>'
        : 'الشاشة رجعت تعرض التصويت الحالي. '
          + '<button class="mini-btn" style="margin-top:6px" onclick="vOpenStage()">🖥 افتح شاشة العرض</button>';
    }
  }

  window.vDeleteSession = vDeleteSession;
  window.vDeleteSessionConfirm = vDeleteSessionConfirm;
  window.vDelDialogClose = vDelDialogClose;

  function boot() {
    if (!buildMarkup()) return;
    if (VQ.qp('vt') === '1') { window.tab('vote'); }
    /* preview helpers, demo only: ?vnew=1 opens the new-session dialog, ?vedit=<poll id> opens the poll editor */
    if (VQ.demo && (VQ.qp('vnew') === '1' || VQ.qp('vsetup') === '1' || VQ.qp('vedit'))) {
      var tries = 0;
      var iv = setInterval(function () {
        tries++;
        if (!VSESS && tries < 60) return;
        clearInterval(iv);
        window.tab('vote');
        if (VQ.qp('vnew') === '1') { vNewSession(); return; }
        if (VQ.qp('vsetup') === '1') { vSub('setup'); return; }
        vSub('polls');
        vEditPoll(VQ.qp('vedit'));
      }, 250);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
