/* IDEA-EG — Audience voting core
   Shared by vote.html (participant phone), vote-stage.html (projector) and the "التصويت" tab inside
   quiz-admin.html (vote-tab.js) for full session/question management; vote-host.html is the restricted
   per-event token link (start/stop/reveal only, no creation).
   Two backends behind one API:
     - demo: localStorage, seeded with a realistic sample session. Used ONLY for explicit previews (?demo=1).
     - live: Supabase RPCs defined in the vote_* schema.
   Nothing here writes to the live database unless the live backend is active. If the Supabase scripts fail
   to load on a live page (no ?demo=1), VQ.libFailed is set instead of silently falling back to demo data —
   each page must show a clear error state for that case rather than pretending nothing is wrong. */
(function () {
  'use strict';
  var VQ = {};
  window.VQ = VQ;
  var qs = new URLSearchParams(location.search);
  /* الديمو بيتفعّل بس لما حد يحط ?demo=1 بنفسه — مش بأي فشل تحميل صامت، عشان ميحصلش إن مشارك حقيقي
     يصوّت على داتا تجريبية محلية والشاشة الحقيقية تفضل واقفة على صفر. */
  VQ.demo = qs.get('demo') === '1';
  /* لو مكتبة Supabase أو ملف الإعداد فشل يحمّل، الصفحة لازم تعرض حالة خطأ واضحة، مش تدخل preview من غير ما حد يحس */
  VQ.libFailed = !VQ.demo && (!!window.__SB_LOAD_FAILED__ || typeof window.getSupabaseClient !== 'function');
  VQ.qp = function (k) { return qs.get(k) || ''; };
  VQ.h = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  VQ.uuid = function () {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0, v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };
  VQ.device = function (sid) {
    var k = 'vote_device_' + (sid || 'x'), v = null;
    try { v = localStorage.getItem(k); } catch (e) {}
    if (!v) { v = VQ.uuid(); try { localStorage.setItem(k, v); } catch (e) {} }
    return v;
  };
  /* image pipeline shared by the admin upload controls: read → shrink to 1400px → upload.
     live: goes into the same Supabase bucket the quiz already uses (website-media).
     demo: returns a compressed data URL so previews work with no login. */
  VQ.img = (function () {
    function fileToDataUrl(f) {
      return new Promise(function (res, rej) {
        var r = new FileReader();
        r.onload = function () { res(String(r.result || '')); };
        r.onerror = function () { rej(new Error('read error')); };
        r.readAsDataURL(f);
      });
    }
    function shrink(dataUrl, maxW, q) {
      return new Promise(function (res) {
        var img = new Image();
        img.onload = function () {
          try {
            var w = img.width, hh = img.height;
            if (w > maxW) { hh = Math.round(hh * maxW / w); w = maxW; }
            var c = document.createElement('canvas');
            c.width = w; c.height = hh;
            c.getContext('2d').drawImage(img, 0, 0, w, hh);
            res(c.toDataURL('image/jpeg', q || 0.82));
          } catch (e) { res(dataUrl); }
        };
        img.onerror = function () { res(dataUrl); };
        img.src = dataUrl;
      });
    }
    async function upload(file) {
      if (!file) return '';
      var d = await fileToDataUrl(file);
      d = await shrink(d, 1400, 0.82);
      if (VQ.demo) return d;
      var client = window.sb || (typeof window.getSupabaseClient === 'function' ? window.getSupabaseClient() : null);
      if (!client || !client.storage) return d;
      var path = 'vote-img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
      var blob = await (await fetch(d)).blob();
      var up = await client.storage.from('website-media').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if (up.error) throw new Error(up.error.message);
      return client.storage.from('website-media').getPublicUrl(path).data.publicUrl;
    }
    return { fileToDataUrl: fileToDataUrl, shrink: shrink, upload: upload };
  })();

  VQ.pick = function (k) {
    var v = null; try { v = localStorage.getItem(k); } catch (e) {}
    return v;
  };
  VQ.keep = function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };

  /* ---------- shared shaping helpers ---------- */
  function deadlineOf(poll) {
    if (!poll || !poll.opened_at || !poll.auto_close_sec) return null;
    return new Date(poll.opened_at).getTime() + poll.auto_close_sec * 1000;
  }
  function pollOpen(poll) {
    if (!poll || poll.status !== 'live') return false;
    var d = deadlineOf(poll);
    return !d || d > Date.now();
  }
  VQ.pollOpen = pollOpen;
  VQ.deadlineOf = deadlineOf;

  /* بتوزّع الباقي من التقريب (largest remainder) عشان مجموع النسب يطلع 100 بالظبط، مش 99 أو 101 —
     نفس الطريقة بالظبط المستخدمة في دالة vote_results على السيرفر الحي */
  function pctDistribute(counts, total) {
    var n = counts.length;
    if (!total) return counts.map(function () { return 0; });
    var raw = counts.map(function (c) { return (c * 100) / total; });
    var floors = raw.map(Math.floor);
    var used = floors.reduce(function (a, b) { return a + b; }, 0);
    var remaining = 100 - used;
    var order = floors.map(function (_, i) { return i; })
      .sort(function (a, b) { return (raw[b] - floors[b]) - (raw[a] - floors[a]); });
    for (var i = 0; i < remaining; i++) { floors[order[i]]++; }
    return floors;
  }
  VQ.pctDistribute = pctDistribute;

  function resultsOf(poll, ballots) {
    if (poll.ptype === 'mcq') {
      var counts = (poll.options || []).map(function (o) {
        return ballots.filter(function (b) { return b.option_id === o.id; }).length;
      });
      var pcts = pctDistribute(counts, ballots.length);
      var opts = (poll.options || []).map(function (o, i) {
        return { option_id: o.id, text: o.text, count: counts[i], pct: pcts[i] };
      });
      return { kind: 'mcq', total: ballots.length, options: opts };
    }
    if (poll.ptype === 'rating') {
      var dist = [0, 0, 0, 0, 0];
      var sum = 0;
      ballots.forEach(function (b) {
        var r = parseInt(b.rating, 10);
        if (r >= 1 && r <= 5) { dist[r - 1]++; sum += r; }
      });
      var n = dist.reduce(function (a, b) { return a + b; }, 0);
      return {
        kind: 'rating', total: n, dist: dist, avg: n ? Math.round((sum / n) * 100) / 100 : 0,
        pct: pctDistribute(dist, n)
      };
    }
    var map = {};
    ballots.forEach(function (b) {
      var t = (b.text || '').trim();
      if (!t) return;
      map[t] = (map[t] || 0) + 1;
    });
    var texts = Object.keys(map).map(function (t) { return { text: t, count: map[t] }; })
      .sort(function (a, b) { return b.count - a.count || a.text.localeCompare(b.text); });
    return { kind: 'text', total: ballots.filter(function (b) { return (b.text || '').trim(); }).length, texts: texts };
  }
  VQ.resultsOf = resultsOf;

  function publicSession(s) {
    return {
      id: s.id, slug: s.slug, code: s.code, title: s.title, subtitle: s.subtitle,
      status: s.status, access: s.access, named: !!s.named, show_results: !!s.show_results,
      /* reveal: hidden until the organiser reveals · live: visible while voting
         both: visible while voting, plus a final results screen once the poll ends */
      results_mode: s.results_mode || (s.show_results ? 'live' : 'reveal'),
      lang: s.lang || 'ar', theme_color: s.theme_color || '#E8631E', header_text: s.header_text,
      branding: s.branding || {}
    };
  }

  function buildState(db, session, device) {
    var parts = db.participants.filter(function (x) { return x.session_id === session.id; });
    var me = parts.filter(function (x) { return x.device === device; })[0] || null;
    var live = db.polls.filter(function (p) { return p.session_id === session.id && pollOpen(p); })
      .sort(function (a, b) { return a.position - b.position; })[0] || null;
    if (!live) {
      live = db.polls.filter(function (p) { return p.session_id === session.id && p.status === 'closed'; })
        .sort(function (a, b) { return (b.closed_at || 0) - (a.closed_at || 0); })[0] || null;
    }
    var out = {
      session: publicSession(session),
      participant: me ? { id: me.id, name: me.name } : null,
      total_participants: parts.length,
      poll: null, my_ballot: null, voted_count: 0, results: null
    };
    if (!live) return out;
    var ballots = db.ballots.filter(function (b) { return b.poll_id === live.id; });
    var mine = me ? ballots.filter(function (b) { return b.participant_id === me.id; })[0] || null : null;
    out.poll = {
      id: live.id, question: live.question, ptype: live.ptype, options: live.options || [],
      image_url: live.image_url || null, status: live.status, reveal: !!live.reveal,
      auto_close_sec: live.auto_close_sec || 0, opened_at: live.opened_at || null,
      deadline: deadlineOf(live), is_live: pollOpen(live)
    };
    out.my_ballot = mine ? { option_id: mine.option_id, rating: mine.rating, text: mine.text } : null;
    out.voted_count = ballots.length;
    var showIt = live.reveal || session.show_results;
    if (showIt) out.results = resultsOf(live, ballots);
    return out;
  }

  /* ---------- demo backend ---------- */
  var KEY = 'idea_vote_demo_v1';

  function dbLoad() {
    var db = null;
    try { db = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { db = null; }
    if (!db || !db.sessions || !db.sessions.length) db = dbSeed();
    return db;
  }
  function dbSave(db) { try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {} }

  function dbSeed() {
    var first = ['أحمد', 'محمود', 'سارة', 'منى', 'كريم', 'هبة', 'ياسمين', 'عمر', 'نور', 'خالد',
      'دينا', 'طارق', 'رنا', 'حسام', 'مي', 'أمير', 'سلمى', 'أيمن', 'هالة', 'شريف'];
    var last = ['سامي', 'عبد الرحمن', 'فؤاد', 'مصطفى', 'الشريف', 'حسن', 'إبراهيم', 'السيد', 'كامل', 'منصور',
      'عوض', 'زكي', 'فهمي', 'رشدي', 'عبد الله', 'الجندي', 'سعد', 'مراد', 'شعبان', 'الحلواني'];
    var t0 = Date.now() - 1000 * 60 * 42;
    var s = {
      id: 's-demo-1', slug: 'ontic-2026', code: '4821',
      title: 'تصويت جوايز ONTiC 2026', subtitle: 'الجلسة الختامية — القاعة الرئيسية',
      status: 'live', access: 'anyone', named: true, show_results: false,
      lang: 'ar', theme_color: '#E8631E', header_text: 'IDEA-EG · تصويت مباشر',
      branding: {
        header_image_url: 'images/og-card.png',
        footer_image_url: 'images/logo-lockup.svg',
        bg_image_url: 'images/hero-conference.jpg',
        bg_opacity: 45,
        client_logo_url: 'images/clients/arab-organizers.png',
        client_name: 'ACME ONCOLOGY'
      },
      host_token: 'demo-token', created_at: t0
    };
    var polls = [
      {
        id: 'p-demo-1', session_id: s.id, position: 1, ptype: 'mcq',
        question: 'أفضل بوستر في المؤتمر؟',
        options: [
          { id: 'o1', text: 'أحمد سامي — P-14', image_url: 'images/butterflies/b1.png' },
          { id: 'o2', text: 'منى عبد الرحمن — P-07', image_url: 'images/butterflies/b2.png' },
          { id: 'o3', text: 'كريم فؤاد — P-21', image_url: '' },
          { id: 'o4', text: 'هبة مصطفى — P-03', image_url: '' }
        ],
        image_url: null, status: 'live', reveal: true, auto_close_sec: 0,
        opened_at: new Date(t0 + 1000 * 60 * 12).toISOString(), closed_at: null
      },
      {
        id: 'p-demo-2', session_id: s.id, position: 2, ptype: 'rating',
        question: 'تقييم الجلسة الافتتاحية', options: [], image_url: null,
        status: 'draft', reveal: false, auto_close_sec: 60, opened_at: null, closed_at: null
      },
      {
        id: 'p-demo-3', session_id: s.id, position: 3, ptype: 'text',
        question: 'إيه الموضوع اللي تحب نشوفه في مؤتمر السنة الجاية؟', options: [], image_url: null,
        status: 'draft', reveal: false, auto_close_sec: 0, opened_at: null, closed_at: null
      }
    ];
    var participants = [], ballots = [];
    for (var i = 0; i < 120; i++) {
      var nm = first[i % first.length] + ' ' + last[(i * 7) % last.length];
      participants.push({
        id: 'pt-' + i, session_id: s.id, device: 'demo-dev-' + i, name: nm,
        phone: '0100000' + String(1000 + i), created_at: t0 + i * 9000
      });
    }
    var dist = [32, 24, 19, 11];
    var k = 0;
    for (var oi = 0; oi < dist.length; oi++) {
      for (var j = 0; j < dist[oi]; j++) {
        ballots.push({
          id: 'b-' + (k++), poll_id: 'p-demo-1', session_id: s.id,
          participant_id: participants[oi * 3 + j].id, option_id: polls[0].options[oi].id,
          rating: null, text: null, created_at: t0 + 1000 * 60 * 13 + k * 2100
        });
      }
    }
    /* rating poll ballots (p2): 64 votes, weighted to the good side */
    var rDist = [3, 4, 9, 20, 28]; // 1★..5★
    var ri = 0;
    rDist.forEach(function (n, idx) {
      for (var j = 0; j < n; j++) {
        ballots.push({
          id: 'b-r-' + (ri), poll_id: 'p-demo-2', session_id: s.id,
          participant_id: participants[ri].id, option_id: null,
          rating: idx + 1, text: null, created_at: t0 + 1000 * 60 * 20 + ri * 1500
        });
        ri++;
      }
    });
    /* open-text poll ballots (p3): 30 short comments */
    var comments = [
      ['ورش عمل أكتر عن القسطرة', 6], ['جلسات عن الذكاء الاصطناعي في التشخيص', 5],
      ['وقت أطول للأسئلة والمناقشة', 4], ['حالات عملية لايف', 4],
      ['موضوعات الأورام', 3], ['اقتصاديات الصحة', 2],
      ['ترجمة فورية أوضح', 2], ['تقسيم المسارات حسب التخصص', 2],
      ['أكتر من ورش السونار', 1], ['جلسة عن أخلاقيات الذكاء الاصطناعي', 1]
    ];
    var ci = 0;
    comments.forEach(function (pair) {
      for (var j = 0; j < pair[1]; j++) {
        ballots.push({
          id: 'b-t-' + (ci), poll_id: 'p-demo-3', session_id: s.id,
          participant_id: participants[ci].id, option_id: null,
          rating: null, text: pair[0], created_at: t0 + 1000 * 60 * 30 + ci * 1200
        });
        ci++;
      }
    });

    /* ---- demo session 2: same thing in English, to preview the per-session language ---- */
    var en = {
      id: 's-demo-2', slug: 'ontic-2026-en', code: '7355',
      title: 'ONTiC 2026 Awards vote', subtitle: 'Closing session — main hall',
      status: 'live', access: 'anyone', named: true, show_results: false,
      lang: 'en', theme_color: '#E8631E', header_text: 'IDEA-EG · Live voting',
      branding: {
        header_image_url: 'images/og-card.png',
        footer_image_url: 'images/logo-lockup.svg',
        bg_image_url: 'images/hero-conference.jpg',
        bg_opacity: 45,
        client_logo_url: 'images/clients/arab-organizers.png',
        client_name: 'ACME ONCOLOGY'
      },
      host_token: 'demo-token-en', created_at: t0
    };
    var enQ = {
      'p-demo-1': 'Best poster at the conference?',
      'p-demo-2': 'Rate the opening session',
      'p-demo-3': 'Which topic should we cover next year?'
    };
    var enOpts = ['Ahmed Samy — P-14', 'Mona Abdel Rahman — P-07', 'Karim Fouad — P-21', 'Heba Mostafa — P-03'];
    var enPolls = polls.map(function (p) {
      var c = JSON.parse(JSON.stringify(p));
      c.id = p.id.replace('p-demo', 'pe-demo');
      c.session_id = en.id;
      c.question = enQ[p.id] || p.question;
      if (c.options && c.options.length) {
        c.options.forEach(function (o, i) { o.text = enOpts[i] || o.text; });
      }
      return c;
    });
    var enParts = [], enBallots = [];
    for (var i2 = 0; i2 < 96; i2++) {
      enParts.push({
        id: 'en-pt-' + i2, session_id: en.id, device: 'demo-en-dev-' + i2,
        name: first[i2 % first.length] + ' ' + last[(i2 * 5) % last.length],
        phone: '0100001' + String(1000 + i2), created_at: t0 + i2 * 8000
      });
    }
    var eDist = [28, 21, 15, 9], ek = 0;
    eDist.forEach(function (n, oi2) {
      for (var j2 = 0; j2 < n; j2++) {
        enBallots.push({
          id: 'en-b-' + (ek), poll_id: enPolls[0].id, session_id: en.id,
          participant_id: enParts[ek % enParts.length].id, option_id: enPolls[0].options[oi2].id,
          rating: null, text: null, created_at: t0 + 1000 * 60 * 15 + ek * 2000
        });
        ek++;
      }
    });
    var eRating = [2, 3, 7, 16, 22];
    eRating.forEach(function (n, idx2) {
      for (var j3 = 0; j3 < n; j3++) {
        enBallots.push({
          id: 'en-r-' + idx2 + '-' + j3, poll_id: enPolls[1].id, session_id: en.id,
          participant_id: enParts[(idx2 * 5 + j3) % enParts.length].id, option_id: null,
          rating: idx2 + 1, text: null, created_at: t0 + 1000 * 60 * 25
        });
      }
    });
    var enTexts = ['More hands-on catheter workshops', 'AI in diagnosis sessions', 'More time for Q&A',
      'Live case discussions', 'Oncology topics', 'Health economics'];
    enTexts.forEach(function (t2, ti) {
      for (var j4 = 0; j4 <= (5 - ti); j4++) {
        enBallots.push({
          id: 'en-t-' + ti + '-' + j4, poll_id: enPolls[2].id, session_id: en.id,
          participant_id: enParts[(ti * 7 + j4) % enParts.length].id, option_id: null,
          rating: null, text: t2, created_at: t0 + 1000 * 60 * 35
        });
      }
    });

    var db = {
      sessions: [s, en],
      polls: polls.concat(enPolls),
      participants: participants.concat(enParts),
      ballots: ballots.concat(enBallots),
      seeded_at: Date.now()
    };
    /* ?demoPoll=p-demo-2 makes another poll the live one, for previewing rating / open-text screens.
       بيأثر بس على أسئلة نفس الجلسة اللي السؤال المختار تابع لها، مش كل الأسئلة في كل الجلسات التجريبية (عربي + إنجليزي) */
    var dp = qs.get('demoPoll');
    var dpPoll = dp && db.polls.filter(function (x) { return x.id === dp; })[0];
    if (dpPoll) {
      db.polls.forEach(function (x) {
        if (x.session_id !== dpPoll.session_id) return;
        x.status = (x.id === dp) ? 'live' : 'draft';
        x.reveal = (x.id === dp);
        if (x.id === dp) { x.opened_at = new Date().toISOString(); x.closed_at = null; }
      });
    }
    try { localStorage.setItem(KEY, JSON.stringify(db)); } catch (e) {}
    return db;
  }
  VQ.demoReset = function () { try { localStorage.removeItem(KEY); } catch (e) {} return dbLoad(); };

  /* حقول استمارة التسجيل الافتراضية للديمو — نفس شكل اللي السيرفر الحي بيعملها (vote_seed_default_fields)،
     بس من غير جدول/تخصيص فعلي، عشان صفحة المشارك في وضع المعاينة تشتغل من غير ما تحتاج تعديل من الأدمن */
  function demoDefaultFields(session) {
    var en = session.lang === 'en';
    return [
      { id: 'f-name', field_key: 'name', label: en ? 'Name' : 'الاسم', field_type: 'text', required: true, position: 1, options: null },
      { id: 'f-phone', field_key: 'phone', label: en ? 'Phone Number' : 'رقم التليفون', field_type: 'phone', required: true, position: 2, options: null },
      { id: 'f-email', field_key: 'email', label: en ? 'Email' : 'الإيميل', field_type: 'email', required: true, position: 3, options: null },
      { id: 'f-country', field_key: 'country', label: en ? 'Country' : 'الدولة', field_type: 'country', required: false, position: 4, options: null },
      { id: 'f-specialty', field_key: 'specialty', label: en ? 'Specialty' : 'التخصص', field_type: 'specialty', required: false, position: 5, options: null }
    ];
  }

  var demo = {
    publicFields: async function (slug) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.slug === slug || x.code === slug; })[0];
      if (!s) return { error: 'not_found' };
      return { fields: s.named ? demoDefaultFields(s) : [] };
    },
    specialtiesList: async function (q) {
      /* السيرفر الحي بيرجع array عادية جوه data (vote_specialties_list)، فبنرجع نفس الشكل هنا */
      var all = ['طب أورام', 'طب قلب', 'طب أطفال', 'باطنة عامة', 'جراحة عامة', 'أشعة تشخيصية', 'صيدلة إكلينيكية', 'تمريض'];
      q = String(q || '').trim();
      return q ? all.filter(function (n) { return n.indexOf(q) > -1; }) : all;
    },
    registerFull: async function (slug, device, data) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.slug === slug || x.code === slug; })[0];
      if (!s) return { error: 'not_found' };
      var fields = s.named ? demoDefaultFields(s) : [];
      for (var i = 0; i < fields.length; i++) {
        var f = fields[i];
        var val = String((data && data[f.field_key]) || '').trim();
        if (f.required && !val) return { error: 'missing_required', field_key: f.field_key, label: f.label };
      }
      var me = db.participants.filter(function (x) { return x.session_id === s.id && x.device === device; })[0];
      var name = String((data && data.name) || '').trim() || (s.named ? 'مشارك' : 'مجهول');
      if (!me) {
        me = {
          id: VQ.uuid(), session_id: s.id, device: device, name: name,
          phone: (data && data.phone) || null, email: (data && data.email) || null,
          country: (data && data.country) || null, specialty: (data && data.specialty) || null,
          created_at: Date.now()
        };
        db.participants.push(me);
      } else {
        me.name = name || me.name;
        me.phone = (data && data.phone) || me.phone;
        me.email = (data && data.email) || me.email;
        me.country = (data && data.country) || me.country;
        me.specialty = (data && data.specialty) || me.specialty;
      }
      dbSave(db);
      return { ok: true, participant: { id: me.id, name: me.name }, needs_email: false };
    },
    /* الرابط الدائم (vote.html من غير ?s=) بيدور على الجلسة "العامة" — في الديمو دي الجلسة اللي عليها is_public،
       ولو مفيش، أول جلسة تجريبية موجودة، عشان المعاينة من غير كود تشتغل برضه */
    publicSlug: async function () {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.is_public; })[0] || db.sessions[0];
      return s ? s.slug : null;
    },
    getSession: async function (slug) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.slug === slug || x.code === slug; })[0];
      return s ? { session: publicSession(s) } : { error: 'not_found' };
    },
    publicState: async function (slug, device) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.slug === slug || x.code === slug; })[0];
      if (!s) return { error: 'not_found' };
      return buildState(db, s, device);
    },
    register: async function (slug, device, name, phone) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.slug === slug || x.code === slug; })[0];
      if (!s) return { error: 'not_found' };
      if (s.access === 'checkedin') {
        var ok = ['01000001001', '01000001002', '01000001003'].indexOf(String(phone || '').replace(/\s/g, '')) > -1;
        if (!ok) return { error: 'not_checked_in' };
      }
      var me = db.participants.filter(function (x) { return x.session_id === s.id && x.device === device; })[0];
      if (!me) {
        me = {
          id: VQ.uuid(), session_id: s.id, device: device,
          name: s.named ? (name || 'مشارك') : 'مجهول', phone: phone || null, created_at: Date.now()
        };
        db.participants.push(me); dbSave(db);
      }
      return { ok: true, participant: { id: me.id, name: me.name } };
    },
    submit: async function (slug, device, pollId, payload) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.slug === slug || x.code === slug; })[0];
      var poll = db.polls.filter(function (p) { return p.id === pollId; })[0];
      if (!s || !poll) return { error: 'not_found' };
      if (!pollOpen(poll)) return { error: 'closed' };
      var me = db.participants.filter(function (x) { return x.session_id === s.id && x.device === device; })[0];
      if (!me) return { error: 'not_registered' };
      var dup = db.ballots.filter(function (b) { return b.poll_id === pollId && b.participant_id === me.id; })[0];
      if (dup) return { error: 'already_voted' };
      db.ballots.push({
        id: VQ.uuid(), poll_id: pollId, session_id: s.id, participant_id: me.id,
        option_id: payload.option_id || null, rating: payload.rating || null,
        text: payload.text || null, created_at: Date.now()
      });
      dbSave(db);
      return { ok: true };
    },
    hostState: async function (slug, token) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.slug === slug || x.code === slug; })[0];
      if (!s) return { error: 'not_found' };
      if (token && token !== s.host_token) return { error: 'forbidden' };
      var st = buildState(db, s, '__stage__');
      st.results = null;
      var live = db.polls.filter(function (p) { return p.session_id === s.id; })
        .sort(function (a, b) { return a.position - b.position; });
      var cur = live.filter(function (p) { return pollOpen(p); })[0] ||
        live.filter(function (p) { return p.status === 'closed'; })
          .sort(function (a, b) { return (b.closed_at || 0) - (a.closed_at || 0); })[0];
      if (cur) {
        var bl = db.ballots.filter(function (b) { return b.poll_id === cur.id; });
        st.poll = {
          id: cur.id, question: cur.question, ptype: cur.ptype, options: cur.options || [],
          image_url: cur.image_url || null, status: cur.status, reveal: !!cur.reveal,
          auto_close_sec: cur.auto_close_sec || 0, opened_at: cur.opened_at || null,
          deadline: deadlineOf(cur), is_live: pollOpen(cur)
        };
        st.voted_count = bl.length;
        st.results = resultsOf(cur, bl);
      }
      st.polls = live.map(function (p) {
        return { id: p.id, question: p.question, ptype: p.ptype, status: p.status, position: p.position, reveal: !!p.reveal };
      });
      return st;
    },
    adminSessions: async function () {
      var db = dbLoad();
      return {
        sessions: db.sessions.map(function (s) {
          return {
            id: s.id, slug: s.slug, code: s.code, title: s.title, status: s.status,
            polls: db.polls.filter(function (p) { return p.session_id === s.id; }).length,
            participants: db.participants.filter(function (p) { return p.session_id === s.id; }).length
          };
        })
      };
    },
    adminSession: async function (sessionId) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.id === sessionId; })[0];
      if (!s) return { error: 'not_found' };
      return {
        session: Object.assign({}, s),
        polls: db.polls.filter(function (p) { return p.session_id === s.id; })
          .sort(function (a, b) { return a.position - b.position; }),
        participants: db.participants.filter(function (p) { return p.session_id === s.id; }).length,
        ballots: db.ballots.filter(function (b) { return b.session_id === s.id; }).length
      };
    },
    adminSaveSession: async function (sessionId, data) {
      var db = dbLoad();
      var s = sessionId ? db.sessions.filter(function (x) { return x.id === sessionId; })[0] : null;
      if (!s) {
        s = {
          id: VQ.uuid(), slug: 'vote-' + Math.random().toString(36).slice(2, 7),
          code: String(Math.floor(1000 + Math.random() * 9000)), status: 'draft',
          host_token: VQ.uuid().replace(/-/g, '').slice(0, 24), created_at: Date.now()
        };
        db.sessions.push(s);
      }
      ['title', 'subtitle', 'access', 'named', 'show_results', 'results_mode', 'lang', 'theme_color', 'header_text', 'branding', 'status']
        .forEach(function (k) { if (data[k] !== undefined) s[k] = data[k]; });
      if (data.results_mode !== undefined) s.show_results = data.results_mode !== 'reveal';
      dbSave(db);
      return { session: Object.assign({}, s) };
    },
    adminSavePoll: async function (pollId, sessionId, data) {
      var db = dbLoad();
      var p = pollId ? db.polls.filter(function (x) { return x.id === pollId; })[0] : null;
      if (!p) {
        var pos = db.polls.filter(function (x) { return x.session_id === sessionId; }).length + 1;
        p = { id: VQ.uuid(), session_id: sessionId, position: pos, status: 'draft', reveal: false, opened_at: null, closed_at: null, options: [] };
        db.polls.push(p);
      }
      ['question', 'ptype', 'options', 'image_url', 'auto_close_sec'].forEach(function (k) {
        if (data[k] !== undefined) p[k] = data[k];
      });
      dbSave(db);
      return { poll: p };
    },
    adminSetPoll: async function (pollId, status, reveal) {
      var db = dbLoad();
      var p = db.polls.filter(function (x) { return x.id === pollId; })[0];
      if (!p) return { error: 'not_found' };
      if (status) {
        if (status === 'live') {
          db.polls.forEach(function (x) {
            if (x.session_id === p.session_id && x.id !== p.id && x.status === 'live') {
              x.status = 'closed'; x.closed_at = Date.now();
            }
          });
          p.status = 'live'; p.opened_at = new Date().toISOString(); p.closed_at = null;
        } else {
          p.status = status;
          if (status === 'closed') p.closed_at = Date.now();
        }
      }
      if (reveal !== undefined && reveal !== null) p.reveal = !!reveal;
      dbSave(db);
      return { poll: p };
    },
    adminDeletePoll: async function (pollId) {
      var db = dbLoad();
      db.polls = db.polls.filter(function (p) { return p.id !== pollId; });
      db.ballots = db.ballots.filter(function (b) { return b.poll_id !== pollId; });
      dbSave(db);
      return { ok: true };
    },
    adminResults: async function (sessionId) {
      return { session: { id: sessionId }, participants: 0, ballots: 0, polls: [] };
    },
    adminDeleteSession: async function (sessionId) {
      return { ok: true };
    },
    adminSetPublic: async function (sessionId, on) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.id === sessionId; })[0];
      if (!s) return { error: 'not_found' };
      if (on === false) { s.is_public = false; } else {
        db.sessions.forEach(function (x) { x.is_public = (x.id === sessionId); });
      }
      dbSave(db);
      return { ok: true, is_public: on !== false };
    },
    adminSetStage: async function (sessionId, mode) {
      var db = dbLoad();
      var s = db.sessions.filter(function (x) { return x.id === sessionId; })[0];
      if (!s) return { error: 'not_found' };
      if (mode) s.stage_mode = mode;
      dbSave(db);
      return { ok: true, stage_mode: s.stage_mode || 'poll' };
    },
    adminExportRows: async function (sessionId) {
      var db = dbLoad();
      var polls = db.polls.filter(function (p) { return p.session_id === sessionId; });
      var rows = [];
      polls.forEach(function (p) {
        var bl = db.ballots.filter(function (b) { return b.poll_id === p.id; });
        var res = resultsOf(p, bl);
        if (res.kind === 'mcq') {
          res.options.forEach(function (o) {
            rows.push([p.question, p.ptype, o.text, o.count, o.pct + '%', '', '']);
          });
        } else if (res.kind === 'rating') {
          rows.push([p.question, p.ptype, 'المتوسط ' + res.avg + ' من 5', res.total, '', '', '']);
          res.dist.forEach(function (c, i) {
            rows.push([p.question, p.ptype, (i + 1) + ' نجوم', c, res.pct[i] + '%', '', '']);
          });
        } else {
          res.texts.forEach(function (t) { rows.push([p.question, p.ptype, t.text, t.count, '', '', '']); });
        }
        bl.forEach(function (b) {
          var who = db.participants.filter(function (x) { return x.id === b.participant_id; })[0];
          rows.push([p.question, p.ptype, 'صوت فردي', '', '', (who ? who.name : ''), new Date(b.created_at).toLocaleString('ar-EG')]);
        });
      });
      return { rows: rows, headers: ['التصويت', 'النوع', 'الاختيار / النص', 'العدد', 'النسبة', 'المشارك', 'الوقت'] };
    }
  };

  /* ---------- live backend (Supabase RPCs) ---------- */
  function sb() { return window.getSupabaseClient(); }
  function unwrap(r) {
    if (r.error) return { error: r.error.message || 'error' };
    return r.data || {};
  }
  var live = {
    publicSlug: async function () {
      try {
        var r = await fetch(window.SUPABASE_URL + '/rest/v1/rpc/vote_public_session', { method: 'POST',
          headers: { apikey: window.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + window.SUPABASE_ANON_KEY, 'Content-Type': 'application/json' },
          body: '{}' });
        var d = await r.json();
        return (d && d.slug) || null;
      } catch (e) { return null; }
    },
    getSession: async function (slug) { return unwrap(await sb().rpc('vote_get_session', { p_slug: slug })); },
    publicState: async function (slug, device) {
      return unwrap(await sb().rpc('vote_public_state', { p_slug: slug, p_device: device }));
    },
    register: async function (slug, device, name, phone) {
      return unwrap(await sb().rpc('vote_register', { p_slug: slug, p_device: device, p_name: name, p_phone: phone || null }));
    },
    submit: async function (slug, device, pollId, payload) {
      return unwrap(await sb().rpc('vote_submit', {
        p_slug: slug, p_device: device, p_poll: pollId,
        p_option: payload.option_id || null, p_rating: payload.rating || null, p_text: payload.text || null
      }));
    },
    hostState: async function (slug, token) {
      return unwrap(await sb().rpc('vote_host_state', { p_slug: slug, p_token: token }));
    },
    adminSessions: async function () { return unwrap(await sb().rpc('vote_admin_sessions')); },
    adminSession: async function (sessionId) {
      return unwrap(await sb().rpc('vote_admin_session', { p_session: sessionId }));
    },
    adminSaveSession: async function (sessionId, data) {
      return unwrap(await sb().rpc('vote_admin_save_session', { p_session: sessionId || null, p_data: data }));
    },
    adminSavePoll: async function (pollId, sessionId, data) {
      return unwrap(await sb().rpc('vote_admin_save_poll', { p_poll: pollId || null, p_session: sessionId, p_data: data }));
    },
    adminSetPoll: async function (pollId, status, reveal, token) {
      return unwrap(await sb().rpc('vote_admin_set_poll', { p_poll: pollId, p_status: status || null, p_reveal: reveal === undefined ? null : reveal, p_token: token || null }));
    },
    adminDeletePoll: async function (pollId) {
      return unwrap(await sb().rpc('vote_admin_delete_poll', { p_poll: pollId }));
    },
    adminReorderPolls: async function (sessionId, order) {
      return unwrap(await sb().rpc('vote_admin_reorder_polls', { p_session: sessionId, p_order: order }));
    },
    adminExportRows: async function (sessionId) {
      return unwrap(await sb().rpc('vote_admin_export', { p_session: sessionId }));
    },
    adminResults: async function (sessionId) {
      return unwrap(await sb().rpc('vote_admin_results', { p_session: sessionId }));
    },
    adminDeleteSession: async function (sessionId) {
      return unwrap(await sb().rpc('vote_admin_delete_session', { p_session: sessionId }));
    },
    adminSetPublic: async function (sessionId, on) {
      return unwrap(await sb().rpc('vote_admin_set_public', { p_session: sessionId, p_on: on === false ? false : true }));
    },
    adminSetStage: async function (sessionId, mode) {
      return unwrap(await sb().rpc('vote_admin_set_stage', { p_session: sessionId, p_mode: mode || null }));
    },
    registerFull: async function (slug, device, data) {
      return unwrap(await sb().rpc('vote_register_full', { p_slug: slug, p_device: device, p_data: data || {} }));
    },
    publicFields: async function (slug) {
      return unwrap(await sb().rpc('vote_public_fields', { p_slug: slug }));
    },
    specialtiesList: async function (q) {
      return unwrap(await sb().rpc('vote_specialties_list', { p_q: q || '' }));
    },
    resolveMagic: async function (slug, token) {
      return unwrap(await sb().rpc('vote_resolve_magic', { p_slug: slug, p_token: token }));
    },
    adminSaveField: async function (fieldId, sessionId, data) {
      return unwrap(await sb().rpc('vote_admin_save_field', { p_field: fieldId || null, p_session: sessionId, p_data: data }));
    },
    adminDeleteField: async function (fieldId) {
      return unwrap(await sb().rpc('vote_admin_delete_field', { p_field: fieldId }));
    },
    adminReorderFields: async function (sessionId, order) {
      return unwrap(await sb().rpc('vote_admin_reorder_fields', { p_session: sessionId, p_order: order }));
    }
  };

  VQ.api = VQ.demo ? demo : live;
})();
