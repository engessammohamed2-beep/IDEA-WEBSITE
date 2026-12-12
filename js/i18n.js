(function () {
  var DICT = {
    "nav.home": ["Home", "الرئيسية"],
    "nav.about": ["About", "من نحن"],
    "nav.services": ["Services", "خدماتنا"],
    "nav.software": ["Software Development", "تطوير البرمجيات"],
    "nav.impact": ["Impact", "إنجازاتنا"],
    "nav.clients": ["Clients", "عملاؤنا"],
    "nav.team": ["Team", "فريق العمل"],
    "nav.blog": ["Blog", "المقالات"],
    "nav.contact": ["Contact", "تواصل معنا"],
    "nav.cta": ["Get a quote", "اطلب عرض سعر"],
    "foot.tagline": ["Events, broadcast technology and software. An Egyptian company working with medical, corporate and government clients since 2021.", "فعاليات وتقنيات بث وبرمجيات. شركة مصرية تعمل مع عملاء في القطاع الطبي والشركات والجهات الحكومية منذ 2021."],
    "foot.company": ["Company", "الشركة"],
    "foot.services": ["Services", "الخدمات"],
    "foot.contact": ["Contact", "تواصل معنا"],
    "foot.rights": ["© 2021–2026 IDEA for Conference Organizing (IDEA-EG). All rights reserved.", "© 2021–2026 شركة أيديا لتنظيم المؤتمرات. جميع الحقوق محفوظة."],
    "foot.oscredit": ["A project of the IDEA-EG Operating System", "A project of the IDEA-EG Operating System"],

    "home.eyebrow": ["EVENTS · BROADCAST TECH · SOFTWARE", "فعاليات · تقنيات بث · برمجيات"],
    "home.h1": ["We build the events, the broadcast systems, and the software behind them.", "ننظّم الفعاليات، ونبني أنظمة البث والبرمجيات التي تُشغّلها."],
    "home.lead": ["IDEA-EG is an Egyptian company with four practices: conference and event production, live broadcast and media technology, event branding and digital design, and custom software. The web platforms, mobile apps and business systems are written by our own engineers.", "أيديا مصر شركة مصرية تجمع أربعة تخصصات: إنتاج المؤتمرات والفعاليات، وتقنيات البث والإعلام المباشر، والهوية البصرية والتصميم الرقمي، وتطوير البرمجيات المخصصة. ومنصات الويب وتطبيقات الهاتف وأنظمة الأعمال يكتبها مهندسونا داخل الشركة."],
    "home.cta1": ["Start a project", "ابدأ مشروعك"],
    "home.cta2": ["Explore our services", "تصفّح خدماتنا"],
    "home.stat1": ["Events delivered", "فعالية أُقيمت بنجاح"],
    "home.stat2": ["Live surgical broadcasts", "عملية جراحية بُثّت مباشرة"],
    "home.stat3": ["Years in operation", "سنوات من الخبرة في السوق"],
    "home.what": ["What we do", "مجالات عملنا"],
    "home.h2-1": ["Four practices, one team", "أربعة تخصصات، وفريق واحد ينفّذها"],
    "home.p-1": ["Most agencies do one of these. We do four, because the events we produce need the broadcast and the software to match them.", "أغلب الشركات تتخصص في واحد من هذه الأربعة. ونحن نعمل فيها جميعًا، لأن الفعاليات التي ننتجها تحتاج بثًا وبرمجيات بالمستوى نفسه."],
    "home.why": ["Why we build software", "لماذا نبني البرمجيات"],
    "home.h2-2": ["The software behind the stage is ours.", "البرمجيات التي تُشغّل المسرح نبنيها بأنفسنا."],
    "home.p-2": ["The registration platform, the badge scanners, the live dashboards and the control-room tools we use on site were written by our development team. The same team builds web platforms, mobile apps and internal systems for clients.", "منصة التسجيل، وقارئات الشارات، ولوحات البيانات المباشرة، وأدوات غرفة التحكم التي نستخدمها في الموقع، كتبها فريق التطوير لدينا. والفريق نفسه يبني منصات ويب وتطبيقات هاتف وأنظمة داخلية للعملاء."],
    "home.seesoft": ["See software services", "اطّلع على خدمات البرمجة"],
    "home.trusted": ["Trusted by", "من عملائنا"],
    "home.h2-3": ["Pharma, medical societies & government bodies", "شركات أدوية، وجمعيات طبية، وجهات حكومية"],
    "home.viewclients": ["View all clients & partners", "شاهد كل العملاء والشركاء"],
    "home.h2-4": ["Tell us what you need built.", "أخبرنا بما تريد بناءه."],
    "home.p-4": ["Send the project and we will say which team takes it.", "أرسل المشروع، وسنحدد الفريق الذي يتولاه."],
    "home.getintouch": ["Get in touch", "تواصل معنا"],
    "team.eyebrow": ["Team", "الفريق"],
    "team.h1": ["Project managers, engineers, technicians and speaker support.", "الفريق الذي يقف خلف كل مسرح وشاشة ونظام."],
    "team.lead": ["The same team plans the event, runs the broadcast and delivers the software.", "من مديري المشروعات إلى مدير البرمجة، ومن العلاقات العامة إلى دعم المتحدثين: الفريق نفسه يخطط فعاليتكم، ويدير البث، ويسلّم البرنامج."],
    "team.extra.label": ["engineers, accountants and technicians working behind every event", "مهندسًا ومحاسبًا وفنيًا يعملون خلف كل فعالية"],
    "clients.eyebrow": ["Clients", "العملاء"],
    "clients.h1": ["Clients & partners", "عملاؤنا وشركاؤنا"],
    "clients.lead": ["Pharmaceutical companies, medical societies, universities, hospitals and government bodies in Egypt and the region.", "شركات أدوية، وجمعيات طبية، وجامعات، ومستشفيات، وجهات حكومية في مصر والمنطقة."],
    "services.eyebrow": ["What we do", "مجالات عملنا"],
    "services.h1": ["Four practices, one team.", "أربعة تخصصات، وفريق واحد."],
    "services.lead": ["Every service below is delivered by our own team. We do not outsource the production, the broadcast or the code.", "كل خدمة أدناه ينفّذها فريقنا. لا نعهد الإنتاج أو البث أو البرمجة إلى طرف خارجي."],
    "services.quickhead": ["Included in every proposal", "ما يتضمنه كل عرض سعر"],
    "services.included": ["Included in proposals", "مشمول في عروض الأسعار"],
    "services.notsure.h2": ["Describe the project.", "صِف المشروع."],
    "services.notsure.p": ["We will name the team that fits, or the two teams that share it.", "سنحدد الفريق المناسب، وقد يكون أكثر من تخصص."],
    "services.notsure.btn": ["Talk to us", "تواصل معنا"],
    "services.explore": ["Explore in depth", "تفاصيل أكثر"],
    "services.fourcore": ["Our four core practices", "تخصصاتنا الأربعة الرئيسية"],
    "services.readmore": ["Read more →", "التفاصيل ←"],

    "about.eyebrow": ["About IDEA-EG", "عن أيديا مصر"],
    "about.h1": ["An events company that also builds software.", "شركة فعاليات، وتبني برمجياتها بنفسها."],
    "about.lead": ["IDEA-EG is an Egyptian company working in event management, broadcast technology and custom software. Our clients are pharmaceutical companies, medical societies, government bodies and corporates in Egypt and Saudi Arabia.", "أيديا مصر شركة مصرية تعمل في إدارة الفعاليات، وتقنيات البث، وتطوير البرمجيات. عملاؤها شركات أدوية، وجمعيات طبية، وجهات حكومية، وشركات في مصر والسعودية."],
    "about.who": ["Who we are", "من نحن"],
    "about.who.p": ["IDEA-EG manages conferences and events, with most of its work in the medical sector. We take the programme, the venue, the broadcast and the software as one job, which is why one team can produce a congress, transmit it and report on it.", "تدير أيديا مصر المؤتمرات والفعاليات، وأكثر عملها في القطاع الطبي. نتولّى البرنامج العلمي، والقاعة، والبث، والبرمجيات كعمل واحد، ولذلك يستطيع فريق واحد أن ينتج المؤتمر ويبثّه ويُصدر تقريره."],
    "about.vision": ["Our vision", "رؤيتنا"],
    "about.vision.p": ["To be the reference in the region for medical and scientific events, and for the technology that runs them.", "أن نكون المرجع في المنطقة للفعاليات الطبية والعلمية، وللتقنيات التي تُدار بها."],
    "about.mission": ["Our mission", "رسالتنا"],
    "about.mission.p": ["We run scientific and medical events from start to finish, and we build the software and broadcast systems they run on. The measure is a programme that keeps to its schedule and a broadcast that does not fail.", "ننظّم الفعاليات العلمية والطبية من البداية إلى النهاية، ونبني البرمجيات وأنظمة البث التي تعمل عليها. والمعيار عندنا برنامج علمي يلتزم بجدوله، وبث لا ينقطع."],
    "about.founder": ["Message from the founder", "كلمة المؤسس"],
    "about.founder.h2": ["Karim Taha, founder and CEO", "كريم طه، المؤسس والرئيس التنفيذي"],
    "about.founder.p": ["IDEA-EG began in 2021 producing medical conferences, and that is still the core of the work. A congress has to hold together as science, as logistics and as broadcast at the same time: the programme has to be right, the hall has to keep to the clock, and the transmission has to stay up for two days. We keep all three in-house, and one project manager answers for the whole of it.", "بدأت أيديا مصر عام 2021 بإنتاج المؤتمرات الطبية، وما زال ذلك جوهر عملنا. المؤتمر يجب أن ينجح كعلم، وكإدارة، وكبث في الوقت نفسه: البرنامج العلمي يجب أن يكون صحيحًا، والقاعة يجب أن تلتزم بالجدول، والبث يجب أن يستمر يومين بلا انقطاع. ننفّذ الثلاثة داخل الشركة، ومدير مشروع واحد مسؤول عن المؤتمر كله."],
    "contact.eyebrow": ["Contact", "تواصل"],
    "contact.h1": ["Contact IDEA-EG", "تواصل مع أيديا مصر"],
    "contact.lead": ["Tell us what you need: a conference, a broadcast, or a system to build.", "أخبرونا بما تحتاجونه: مؤتمر، أو بث مباشر، أو نظام تريدون بناءه."],
    "contact.name": ["Name", "الاسم"],
    "contact.phone": ["Phone number", "رقم الهاتف"],
    "contact.email": ["Email", "البريد الإلكتروني"],
    "contact.msg": ["Your message", "رسالتك"],
    "contact.send": ["Send message", "إرسال الرسالة"],
    "contact.cairo": ["Cairo — Head Office", "القاهرة — المقر الرئيسي"],
    "contact.portsaid": ["Port Said Branch", "فرع بورسعيد"],
    "contact.jeddah": ["Jeddah, Saudi Arabia", "جدة، المملكة العربية السعودية"],
    "contact.email.label": ["Email", "البريد الإلكتروني"],

    "sw.eyebrow": ["Service 04 · In-house engineering", "الخدمة ٠٤ · فريق هندسي داخلي"],
    "sw.h1": ["Software development", "تطوير البرمجيات"],
    "sw.lead": ["IDEA-EG is a software house as well as a conference and audio-visual company. Our engineers write the platforms, mobile apps and business systems that run our events, and build the same work for outside clients: SaaS products, internal management tools and automation of manual processes.", "أيديا مصر شركة برمجيات أيضًا، إلى جانب كونها شركة مؤتمرات وصوتيات وبصريات. يكتب مهندسونا المنصات وتطبيقات الهاتف وأنظمة الأعمال التي تُشغّل فعالياتنا، ويبنون مثيلها لعملاء خارجيين: منتجات SaaS، وأدوات إدارة داخلية، وأتمتة للعمليات اليدوية."],
    "sw.cta": ["Discuss a software project", "ناقش معنا مشروعك البرمجي"],
    "sw.whatwebuild": ["What we build", "ما نبنيه"],
    "sw.h2": ["Web, mobile and the systems in between", "مواقع وتطبيقات هاتف والأنظمة التي بينهما"],
    "sw.why": ["Why we build software", "لماذا نبني البرمجيات"],
    "sw.h2-2": ["The software started with our own events.", "بدأت البرمجيات في فعالياتنا."],
    "sw.p2": ["Running 650+ events, live surgical broadcasts and offices in three cities meant off-the-shelf tools were not enough. We built our own: registration platforms, control-room software, licensed client portals, inventory and treasury systems. Clients now get the same engineering, built and supported by a team that works to broadcast deadlines.", "إدارة أكثر من 650 فعالية، وبثوث جراحية مباشرة، ومكاتب في ثلاث مدن، جعلت الأدوات الجاهزة غير كافية. فبنينا أدواتنا: منصات تسجيل، وبرمجيات لغرف التحكم، وبوابات عملاء بنظام تراخيص، وأنظمة مخزون وخزينة. ويحصل العملاء اليوم على الهندسة نفسها، يبنيها ويدعمها فريق يعمل بمواعيد البث."],
    "sw.h2-3": ["Send us the product, or the process to automate.", "أرسل إلينا المنتج، أو العملية التي تريد أتمتتها."],
    "sw.p3": ["Tell us what the software has to do. We scope it the way we scope a broadcast.", "أخبرنا بما يجب أن يفعله البرنامج. نخطط له بالطريقة نفسها التي نخطط بها للبث."],
    "sw.cta2": ["Send a brief", "أرسل بريفًا"],
    "impact.eyebrow": ["Since 2021", "منذ عام 2021"],
    "impact.h1": ["Five years of hybrid and virtual events across MENA", "خمس سنوات من الفعاليات الهجينة والافتراضية في الشرق الأوسط وشمال أفريقيا"],
    "impact.lead": ["150 physical conferences, a broadcast of six operating rooms at once, and 30 virtual studios built during the pandemic.", "150 مؤتمرًا حضوريًا، وبث مباشر لست غرف عمليات في وقت واحد، و30 استوديو افتراضيًا أُنشئ أثناء الجائحة."],
    "impact.quote": ["\"When the world shut down, we built 30 virtual studios. When surgeons needed to teach, we linked six operating rooms live.\"", "\"حين توقّف العالم، أنشأنا ثلاثين استوديو افتراضيًا. وحين احتاج الجراحون إلى تعليم طلابهم، وصلنا ست غرف عمليات ببعضها على الهواء مباشرة.\""],

    "media.eyebrow": ["Service 02", "الخدمة ٠٢"],
    "media.h1": ["Media tech & broadcast infrastructure", "تقنيات الإعلام والبنية التحتية للبث"],
    "media.lead": ["Broadcast and media infrastructure for the conferences we produce, including the simultaneous live surgery broadcast: six operating rooms sending 4K video to one hall.", "البنية التحتية للبث والإعلام في المؤتمرات التي ننتجها، ومنها بث الجراحات المباشر المتزامن: ست غرف عمليات ترسل فيديو بجودة 4K إلى قاعة واحدة."],
    "events.eyebrow": ["Service 01", "الخدمة ٠١"],
    "events.h1": ["Event management & production", "إدارة وإنتاج الفعاليات"],
    "events.lead": ["Complete planning and execution — from defining objectives and concept development to budget management and post-event reporting.", "تخطيط وتنفيذ كامل، من تحديد الأهداف وتطوير الفكرة، وصولًا لإدارة الميزانية وإعداد تقرير ما بعد الفعالية."],
    "events.cta.h2": ["Talk to the events team.", "تحدّث إلى فريق الفعاليات."],
    "events.cta.btn": ["Request a proposal", "اطلب عرض سعر"],

    "brand.eyebrow": ["Service 03", "الخدمة ٠٣"],
    "brand.h1": ["Branding, digital & experiential design", "الهوية البصرية والتصميم الرقمي والتفاعلي"],
    "brand.lead": ["Identity, exhibition space and digital design, drawn together so the invitation, the hall and the screen carry the same identity.", "الهوية، والمساحة، والتصميم الرقمي، تُصمَّم معًا حتى تحمل الدعوة والقاعة والشاشة الهوية نفسها."],
    "blog.eyebrow": ["Articles", "مقالات"],
    "blog.h1": ["News and articles", "أخبار ومقالات"],
    "blog.lead": ["Notes on events we have run and systems we have built.", "ملاحظات عن فعاليات نفّذناها وأنظمة بنيناها."],
    "blog.empty": ["No articles yet.", "لا توجد مقالات بعد."],
    "blog.back": ["← Back to blog", "→ رجوع للمقالات"],

    "contact.whatsapp": ["Chat on WhatsApp", "تواصل عبر واتساب"],
    "contact.facebook": ["Follow on Facebook", "تابعنا على فيسبوك"],
    "contact.viewmap": ["View on Google Maps", "شاهد على خرائط جوجل"],

    "foot.phone": ["01061888636", "01061888636"],
    "foot.address": ["32 Ahmed Hassan El-Zayat St., Nasr City, 7th District, In front of the Malaysian Embassy, Cairo, Egypt", "32 شارع أحمد حسن الزيات، مدينة نصر، الحي السابع، أمام السفارة الماليزية، القاهرة، مصر"],
    "contact.cairo.address": ["32 Ahmed Hassan El-Zayat St., Nasr City, 7th District\nIn front of the Malaysian Embassy — 1st Floor (3)", "32 شارع أحمد حسن الزيات، مدينة نصر، الحي السابع\nأمام السفارة الماليزية — الدور الأول (3)"],
    "contact.cairo.phones": ["01061888636 · 01111897966 · 0222426434", "01061888636 · 01111897966 · 0222426434"],
    "contact.portsaid.address": ["26 July Street, El Sharq District — 2nd Floor (8)", "26 شارع يوليو، حي الشرق — الدور الثاني (8)"],
    "contact.jeddah.address": ["Al-Madinah Al-Munawarah Rd, As Salamah, Jeddah 23437", "طريق المدينة المنورة، حي السلامة، جدة 23437"],
    "contact.jeddah.phone": ["+966 59 463 3444", "+966 59 463 3444"],

    "event.eyebrow": ["Upcoming event", "فعالية قادمة"],
    "event.days": ["Days", "يوم"],
    "event.hours": ["Hours", "ساعة"],
    "event.mins": ["Min", "دقيقة"],
    "event.secs": ["Sec", "ثانية"]
  };

  function applyLang(lang) {
    document.documentElement.setAttribute("lang", lang);
    document.documentElement.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
    document.querySelectorAll("[data-i18n]").forEach(function (el) {
      var key = el.getAttribute("data-i18n");
      var entry = DICT[key];
      if (entry) el.textContent = lang === "ar" ? entry[1] : entry[0];
    });
    // generic per-element bilingual content (used for CMS/DB-driven cards)
    document.querySelectorAll("[data-ar]").forEach(function (el) {
      var enText = el.getAttribute("data-en");
      var arText = el.getAttribute("data-ar");
      if (lang === "ar" && arText) el.textContent = arText;
      else if (enText) el.textContent = enText;
    });
    var btn = document.querySelector(".lang-toggle");
    if (btn) btn.textContent = lang === "ar" ? "EN" : "عربي";
    localStorage.setItem("idea_lang", lang);
    document.dispatchEvent(new CustomEvent("langchange", { detail: { lang: lang } }));
  }

  window.toggleLang = function () {
    var cur = document.documentElement.getAttribute("lang") || "en";
    applyLang(cur === "ar" ? "en" : "ar");
  };

  // Pull any admin-edited text from Supabase and override the built-in dictionary,
  // so every string on the site stays editable from the admin panel without a redeploy.
  async function loadContentOverrides() {
    try {
      if (!window.getSupabaseClient) return;
      var sb = window.getSupabaseClient();
      var { data } = await sb.from("website_content").select("key,content_en,content_ar");
      if (data) {
        data.forEach(function (row) {
          DICT[row.key] = [row.content_en, row.content_ar || row.content_en];
        });
        var saved = localStorage.getItem("idea_lang") || "en";
        applyLang(saved);
      }
    } catch (e) { /* offline or CMS unavailable — keep built-in text */ }
  }

  document.addEventListener("DOMContentLoaded", function () {
    var saved = localStorage.getItem("idea_lang") || "en";
    applyLang(saved);
    loadContentOverrides();
  });
})();
