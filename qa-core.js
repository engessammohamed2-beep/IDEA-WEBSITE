/* IDEA-EG — Audience Q&A core
   Shared by qa.html (participant phone) and qa-stage.html (projector); the admin side lives in qa-tab.js
   (injected into quiz-admin.html). Fully independent of vote-core.js/vote-tab.js on purpose — the Q&A
   feature must never share code with the voting feature, so a bug in one cannot touch the other.
   Backend: Supabase RPCs defined in the qa_* schema (qa_public_state, qa_submit, qa_vote, qa_stage_state,
   qa_admin_*). Nothing here has a demo/offline mode: if Supabase fails to load, QA.libFailed is set and
   the pages must show a clear Arabic error instead of a blank screen. */
(function () {
  'use strict';
  var QA = {};
  window.QA = QA;
  var qs = new URLSearchParams(location.search);
  QA.libFailed = (!!window.__SB_LOAD_FAILED__ || typeof window.getSupabaseClient !== 'function');
  QA.qp = function (k) { return qs.get(k) || ''; };
  QA.h = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  QA.uuid = function () {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      var r = (Math.random() * 16) | 0, v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  };
  /* جهاز المشارك: معرّف ثابت لكل جلسة Q&A محفوظ في المتصفح — مفتاح مختلف تمامًا عن جهاز التصويت
     عشان نفس الموبايل يقدر يبقى "جهاز مختلف" في كل خاصية لوحدها */
  QA.device = function (sid) {
    var k = 'qa_device_' + (sid || 'x'), v = null;
    try { v = localStorage.getItem(k); } catch (e) {}
    if (!v) { v = QA.uuid(); try { localStorage.setItem(k, v); } catch (e) {} }
    return v;
  };

  /* نفس خط أنابيب الصور المستخدم في التصويت (قراءة → تصغير لـ1400px → رفع) لكن مكتوب من الصفر هنا —
     عشان الـQ&A يفضل مستقل تمامًا عن vote-core.js من غير ما نكرر أي اعتماد بينهم */
  QA.img = (function () {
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
      var client = typeof window.getSupabaseClient === 'function' ? window.getSupabaseClient() : null;
      if (!client || !client.storage) return d;
      var path = 'qa-img-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7) + '.jpg';
      var blob = await (await fetch(d)).blob();
      var up = await client.storage.from('website-media').upload(path, blob, { upsert: true, contentType: 'image/jpeg' });
      if (up.error) throw new Error(up.error.message);
      return client.storage.from('website-media').getPublicUrl(path).data.publicUrl;
    }
    return { upload: upload };
  })();

  function rpc(name, args) {
    var sb = window.getSupabaseClient();
    return sb.rpc(name, args).then(function (r) {
      if (r.error) return { error: r.error.message || 'rpc_error' };
      return r.data || {};
    }).catch(function () { return { error: 'network' }; });
  }

  QA.api = {
    publicState: function (slug, device) { return rpc('qa_public_state', { p_slug: slug, p_device: device }); },
    submit: function (slug, device, name, text) { return rpc('qa_submit', { p_slug: slug, p_device: device, p_name: name, p_text: text }); },
    vote: function (slug, device, qid) { return rpc('qa_vote', { p_slug: slug, p_device: device, p_question: qid }); },
    stageState: function (slug, token) { return rpc('qa_stage_state', { p_slug: slug, p_token: token }); },
    adminSessions: function () { return rpc('qa_admin_sessions', {}); },
    adminSaveSession: function (id, data) { return rpc('qa_admin_save_session', { p_session: id, p_data: data }); },
    adminResetSession: function (id) { return rpc('qa_admin_reset_session', { p_session: id }); },
    adminDeleteSession: function (id) { return rpc('qa_admin_delete_session', { p_session: id }); },
    adminQuestions: function (id) { return rpc('qa_admin_questions', { p_session: id }); },
    adminSetStatus: function (sid, qid, status) { return rpc('qa_admin_set_status', { p_session: sid, p_question: qid, p_status: status }); }
  };
})();
