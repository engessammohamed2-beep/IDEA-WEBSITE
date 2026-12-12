/* Events & Registration admin — IDEA-EG */
(function(){
var sb=window.getSupabaseClient();
var MED_TEMPLATE=[{"key": "title", "label_en": "Title", "label_ar": "اللقب", "type": "select", "required": false, "options_en": "Dr.,Prof.,Mr.,Ms.,Mrs.", "options_ar": "دكتور,أستاذ دكتور,السيد,الآنسة,السيدة"}, {"key": "gender", "label_en": "Gender", "label_ar": "النوع", "type": "select", "required": false, "options_en": "Male,Female", "options_ar": "ذكر,أنثى"}, {"key": "phone", "label_en": "Mobile Number", "label_ar": "رقم الموبايل", "type": "tel", "required": true, "options_en": "", "options_ar": ""}, {"key": "country", "label_en": "Country", "label_ar": "الدولة", "type": "select", "required": true, "options_en": "Afghanistan,Albania,Algeria,Argentina,Armenia,Australia,Austria,Azerbaijan,Bahrain,Bangladesh,Belarus,Belgium,Bolivia,Bosnia and Herzegovina,Brazil,Bulgaria,Cambodia,Cameroon,Canada,Chile,China,Colombia,Congo,Croatia,Cuba,Cyprus,Czech Republic,Denmark,Ecuador,Egypt,El Salvador,Estonia,Ethiopia,Finland,France,Georgia,Germany,Ghana,Greece,Guatemala,Honduras,Hungary,India,Indonesia,Iran,Iraq,Ireland,Israel,Italy,Jamaica,Japan,Jordan,Kazakhstan,Kenya,Kosovo,Kuwait,Kyrgyzstan,Latvia,Lebanon,Libya,Lithuania,Luxembourg,Malaysia,Malta,Mexico,Moldova,Mongolia,Montenegro,Morocco,Myanmar,Nepal,Netherlands,New Zealand,Nicaragua,Nigeria,North Macedonia,Norway,Oman,Pakistan,Palestine,Panama,Paraguay,Peru,Philippines,Poland,Portugal,Qatar,Romania,Russia,Saudi Arabia,Senegal,Serbia,Sierra Leone,Singapore,Slovakia,Slovenia,Somalia,South Africa,South Korea,Spain,Sri Lanka,Sudan,Sweden,Switzerland,Syria,Taiwan,Tajikistan,Tanzania,Thailand,Tunisia,Turkey,Turkmenistan,Uganda,Ukraine,United Arab Emirates,United Kingdom,United States,Uruguay,Uzbekistan,Venezuela,Vietnam,Yemen,Zimbabwe", "options_ar": "أفغانستان,ألبانيا,الجزائر,الأرجنتين,أرمينيا,أستراليا,النمسا,أذربيجان,البحرين,بنغلاديش,بيلاروسيا,بلجيكا,بوليفيا,البوسنة والهرسك,البرازيل,بلغاريا,كمبوديا,الكاميرون,كندا,تشيلي,الصين,كولومبيا,الكونغو,كرواتيا,كوبا,قبرص,التشيك,الدنمارك,الإكوادور,مصر,السلفادور,إستونيا,إثيوبيا,فنلندا,فرنسا,جورجيا,ألمانيا,غانا,اليونان,غواتيمالا,هندوراس,المجر,الهند,إندونيسيا,إيران,العراق,أيرلندا,إسرائيل,إيطاليا,جامايكا,اليابان,الأردن,كازاخستان,كينيا,كوسوفو,الكويت,قيرغيزستان,لاتفيا,لبنان,ليبيا,ليتوانيا,لوكسمبورغ,ماليزيا,مالطا,المكسيك,مولدوفا,منغوليا,الجبل الأسود,المغرب,ميانمار,نيبال,هولندا,نيوزيلندا,نيكاراغوا,نيجيريا,مقدونيا الشمالية,النرويج,عُمان,باكستان,فلسطين,بنما,باراغواي,بيرو,الفلبين,بولندا,البرتغال,قطر,رومانيا,روسيا,السعودية,السنغال,صربيا,سيراليون,سنغافورة,سلوفاكيا,سلوفينيا,الصومال,جنوب أفريقيا,كوريا الجنوبية,إسبانيا,سريلانكا,السودان,السويد,سويسرا,سوريا,تايوان,طاجيكستان,تنزانيا,تايلاند,تونس,تركيا,تركمانستان,أوغندا,أوكرانيا,الإمارات,المملكة المتحدة,الولايات المتحدة,أوروغواي,أوزبكستان,فنزويلا,فيتنام,اليمن,زيمبابوي"}, {"key": "dob", "label_en": "Date of Birth", "label_ar": "تاريخ الميلاد", "type": "date", "required": false, "options_en": "", "options_ar": ""}, {"key": "city", "label_en": "City", "label_ar": "المدينة", "type": "text", "required": false, "options_en": "", "options_ar": ""}, {"key": "address", "label_en": "Address", "label_ar": "العنوان", "type": "text", "required": false, "options_en": "", "options_ar": ""}, {"key": "organization", "label_en": "Organization / Hospital", "label_ar": "الجهة / المستشفى", "type": "text", "required": true, "options_en": "", "options_ar": ""}, {"key": "specialty", "label_en": "Specialty", "label_ar": "التخصص", "type": "specialty", "required": false, "opt_lang": "auto", "options_en": "", "options_ar": ""}, {"key": "how_know", "label_en": "How did you know about the conference?", "label_ar": "عرفت عن المؤتمر منين؟", "type": "select", "required": false, "options_en": "Email,Facebook,A friend,Flyers or posters,SMS,News paper,From a medical representative", "options_ar": "إيميل,فيسبوك,صديق,فلايرز أو بوسترات,رسالة SMS,جريدة,مندوب طبي"}, {"key": "friend_name", "label_en": "Recommend to a friend — Friend name", "label_ar": "ترشيح صديق — اسم الصديق", "type": "text", "required": false, "options_en": "", "options_ar": ""}, {"key": "friend_email", "label_en": "Friend email", "label_ar": "إيميل الصديق", "type": "email", "required": false, "options_en": "", "options_ar": ""}, {"key": "friend_mobile", "label_en": "Friend mobile", "label_ar": "موبايل الصديق", "type": "tel", "required": false, "options_en": "", "options_ar": ""}];
var EVS=[],EV=null,PKS=[],REGS=[],scanner=null;
var $=function(i){return document.getElementById(i);};
function h(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
var IN='padding:8px;border:1px solid var(--line);border-radius:5px;font:inherit';
function toast(t,bad){
  var d=document.getElementById('rg-toast');
  if(!d){d=document.createElement('div');d.id='rg-toast';d.style.cssText='position:fixed;left:50%;bottom:28px;transform:translateX(-50%);padding:12px 22px;border-radius:10px;color:#fff;font-weight:600;box-shadow:0 8px 24px rgba(0,0,0,.25);z-index:9999;transition:opacity .3s';document.body.appendChild(d);}
  d.style.background=bad?'#C0392B':'#1a8f55';d.textContent=t;d.style.opacity='1';
  clearTimeout(d._t);d._t=setTimeout(function(){d.style.opacity='0';},3200);
}
function msg(t,bad){toast(t,bad);var e=$('rg-msg');e.style.color=bad?'var(--orange-dark)':'#2FBE7A';e.textContent=t;if(!bad)setTimeout(function(){e.textContent='';},3500);}
// Postgres unique violation on (event_id, phone_norm) or (event_id, lower(email)):
// say it in words, not in SQL.
function regErr(e){
  var m=(e&&e.message)||String(e||'');
  if((e&&e.code==='23505')||/duplicate key value|unique constraint/i.test(m)){
    return 'This phone or email is already registered for this event - الرقم أو الإيميل مسجل بالفعل في هذا المؤتمر';
  }
  return m;
}
// Light check on the page, then the same autosave as the neighbouring fields.
// The database canonicalises the phone anyway, so nothing strict here.
window.rgSetField=async function(id,k,el){
  var v=(el.value||'').trim();
  if(k==='email'&&v!==''&&!/^\S+@\S+\.\S+$/.test(v)){
    msg('Enter a valid email address - اكتب إيميل صحيح',true);loadRegs();return;
  }
  if(k==='phone'&&v!==''){
    var digits=(v.match(/\d/g)||[]).length;
    if(!/^[+0-9 ()\-]+$/.test(v)||digits<7||digits>15){
      msg('Phone: digits only, optional leading + - الرقم أرقام فقط ويمكن علامة + في الأول',true);loadRegs();return;
    }
  }
  el.value=v;
  await rgSet(id,k,v);
};
function toLocal(d){if(!d)return '';var x=new Date(d);x.setMinutes(x.getMinutes()-x.getTimezoneOffset());return x.toISOString().slice(0,16);}
function fromLocal(v){return v?new Date(v).toISOString():null;}

function label(e){return (e.title_en||e.title_ar||'(no title)')+' — '+e.slug+(e.published?' ● Published':' ○ Draft');}
window.loadRegAdmin=async function(){
  var r=await sb.from('reg_events').select('*').order('created_at',{ascending:false});
  if(r.error){$('rg-body').innerHTML='<p style="color:var(--orange-dark)">'+h(r.error.message)+' — شغّل ملف events-setup.sql في Supabase أولاً / Run events-setup.sql in Supabase first.</p>';return;}
  EVS=r.data||[];
  var keep=(EV&&EV.id)||(function(){try{return localStorage.getItem('rg_last_event');}catch(e){return null;}})();
  $('rg-select').innerHTML=EVS.map(function(e){return '<option value="'+e.id+'">'+h(label(e))+'</option>';}).join('');
  if(EVS.length){$('rg-select').value=(EVS.some(function(e){return e.id===keep;})?keep:EVS[0].id);pick();}
  else{EV=null;$('rg-main').style.display='none';}
};
async function pick(){
  EV=EVS.filter(function(e){return e.id===$('rg-select').value;})[0];
  if(!EV)return;
  try{localStorage.setItem('rg_last_event',EV.id);}catch(e){}
  $('rg-main').style.display='block';
  var f=['slug','title_en','title_ar','description_en','description_ar','cover_image_url','location_en','location_ar','map_url','contact_email','admin_email','currency','payment_note_en','payment_note_ar','payment_whatsapp','payment_lang','sender_name'];
  f.forEach(function(k){if(k==='currency'){$('rg-currency').innerHTML=curOpts(EV.currency||'EGP');}$('rg-'+k).value=EV[k]||(k==='currency'?'EGP':k==='payment_lang'?'auto':'');});
  var sn=$('rg-sender_name');if(sn)sn.value=EV.sender_name||'ONTiC 2026';
  $('rg-start_at').value=toLocal(EV.start_at);$('rg-end_at').value=toLocal(EV.end_at);$('rg-registration_deadline').value=toLocal(EV.registration_deadline);
  $('rg-form_lang').value=EV.form_lang||'auto';$('rg-badge_show_qr').checked=EV.badge_show_qr!==false;$('rg-cert_scope_all').checked=EV.cert_scope==='all';$('rg-cert_online').checked=!!EV.cert_online;$('rg-cert_search_phone').checked=EV.cert_search_phone!==false;$('rg-cert_search_code').checked=EV.cert_search_code!==false;$('rg-cert_search_email').checked=!!EV.cert_search_email;$('rg-cert-link').value=location.origin+'/event.html?e='+EV.slug+'&cert=1';$('rg-print-link').value=location.origin+'/print-station.html';
  ['badge_size','badge_bg_url','badge_w_mm','badge_h_mm','cert_template_url','cert_orientation','cert_name_x','cert_name_y','cert_font','cert_font_mm','cert_color','cert_print_mode','badge_name_x','badge_name_y','badge_name_mm','badge_qr_x','badge_qr_y','badge_qr_mm','badge_cat_x','badge_cat_y','badge_cat_mm','title_name_sep'].forEach(function(k){var el=$('rg-'+k);if(el&&EV[k]!=null)el.value=EV[k];});
  CATS=(EV.categories&&EV.categories.length?EV.categories:DEFCATS).map(function(c){return {label:c.label,color:c.color};});$('rg-badge_cat_print').checked=!!EV.badge_cat_print;payLoad();ITEMS=(EV.items||[]).map(function(i){return {key:i.key,ar:i.ar||'',en:i.en||'',pkgs:Array.isArray(i.pkgs)?i.pkgs.slice():null};});$('rg-items_enabled').checked=!!EV.items_enabled;itemsUI();catUI();rgBadgeSizeUI();
  document.querySelectorAll('input[name="rg-cert_print_mode"]').forEach(function(r){r.checked=(r.value===$('rg-cert_print_mode').value);});
  rgCertModeUI();rgBadgePreview();fillReception();
  ['published','registration_open','show_countdown','show_prices','show_payment','notify_admin','butterflies'].forEach(function(k){$('rg-'+k).checked=!!EV[k];});
  $('rg-link').value=location.origin+'/event.html?e='+EV.slug;
  renderFields();await loadPkgs();fillReception();await loadRegs();
  if($('rg-frame').dataset.slug!==EV.slug)rgPreview();
}
var pvT=null;
window.rgPreviewSoon=function(){clearTimeout(pvT);pvT=setTimeout(function(){rgPreview();},2500);};
window.rgPreview=function(w){
  if(!EV)return;var f=$('rg-frame');
  if(w)f.style.maxWidth=w==='m'?'390px':'100%';
  f.dataset.slug=EV.slug;
  f.src='event.html?e='+encodeURIComponent(EV.slug)+'&preview=1&t='+Date.now();
};
window.rgOpenPreview=function(){window.open('event.html?e='+encodeURIComponent(EV.slug)+'&preview=1','_blank');};
window.rgNew=async function(){
  var slug='event-'+Date.now().toString(36);
  var fields=MED_TEMPLATE.slice();
  var r=await sb.from('reg_events').insert({slug:slug,title_en:'New event',form_fields:fields,published:true,registration_open:true}).select().single();
  if(r.error)return msg(r.error.message,true);
  EV=r.data;await loadRegAdmin();$('rg-select').value=r.data.id;pick();
};
window.rgPick=pick;
window.rgSave=async function(auto){
  if(!EV)return;var o={};
  ['slug','title_en','title_ar','description_en','description_ar','cover_image_url','location_en','location_ar','map_url','contact_email','admin_email','currency','payment_note_en','payment_note_ar','payment_whatsapp','payment_lang','sender_name'].forEach(function(k){o[k]=$('rg-'+k).value.trim();});
  o.slug=o.slug.toLowerCase().replace(/[^a-z0-9-]/g,'-');
  o.form_lang=$('rg-form_lang').value;o.badge_show_qr=$('rg-badge_show_qr').checked;o.cert_scope=$('rg-cert_scope_all').checked?'all':'attended';o.cert_online=$('rg-cert_online').checked;o.cert_search_phone=$('rg-cert_search_phone').checked;o.cert_search_code=$('rg-cert_search_code').checked;o.cert_search_email=$('rg-cert_search_email').checked;
  ['badge_size','badge_bg_url','cert_template_url','cert_orientation','cert_font','cert_color','cert_print_mode','title_name_sep'].forEach(function(k){o[k]=$('rg-'+k).value;});
  ['badge_w_mm','badge_h_mm','cert_name_x','cert_name_y','cert_font_mm','badge_name_x','badge_name_y','badge_name_mm','badge_qr_x','badge_qr_y','badge_qr_mm','badge_cat_x','badge_cat_y','badge_cat_mm'].forEach(function(k){o[k]=Number($('rg-'+k).value)||0;});
  var pr=BADGE_PRESETS[o.badge_size];if(pr){o.badge_w_mm=pr[0];o.badge_h_mm=pr[1];$('rg-badge_w_mm').value=pr[0];$('rg-badge_h_mm').value=pr[1];}
  o.start_at=fromLocal($('rg-start_at').value);o.end_at=fromLocal($('rg-end_at').value);o.registration_deadline=fromLocal($('rg-registration_deadline').value);
  ['published','registration_open','show_countdown','show_prices','show_payment','notify_admin','butterflies'].forEach(function(k){o[k]=$('rg-'+k).checked;});
  o.items=ITEMS;o.items_enabled=$('rg-items_enabled').checked;o.categories=CATS;o.badge_cat_print=$('rg-badge_cat_print').checked;
  o.form_fields=readFields();
  var r=await sb.from('reg_events').update(o).eq('id',EV.id);
  if(r.error)return msg(r.error.message,true);
  if(auto===true){Object.assign(EV,o);var op=$('rg-select').selectedOptions[0];if(op)op.textContent=label(o);$('rg-link').value=location.origin+'/event.html?e='+o.slug;msg('تم الحفظ تلقائياً');rgPreviewSoon();return;}
  msg('تم الحفظ — Saved');await loadRegAdmin();
};
function askPassword(){return new Promise(function(res){
  var d=document.createElement('div');d.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.5);z-index:9999;display:flex;align-items:center;justify-content:center';
  d.innerHTML='<div style="background:#fff;padding:20px;border-radius:10px;max-width:380px;width:90%"><b>Delete event - مسح المؤتمر</b><p style="font-size:.88rem">This permanently deletes the event with ALL its packages and registrations. Enter your admin password to confirm.<br>اكتب الباسورد بتاعك للتأكيد.</p><input type="password" id="dp-in" autocomplete="current-password" style="width:100%;padding:8px;border:1px solid #ccc;border-radius:5px"><div style="margin-top:10px;display:flex;gap:8px;justify-content:flex-end"><button class="mini-btn" id="dp-no">Cancel</button><button class="mini-btn primary" id="dp-ok" style="background:#C0392B;border-color:#C0392B">Delete</button></div></div>';
  document.body.appendChild(d);var i=d.querySelector('#dp-in');i.focus();
  function done(v){d.remove();res(v);}
  d.querySelector('#dp-no').onclick=function(){done(null);};d.querySelector('#dp-ok').onclick=function(){done(i.value);};i.onkeydown=function(e){if(e.key==='Enter')done(i.value);if(e.key==='Escape')done(null);};});}
window.rgDelete=async function(){
  if(!EV)return msg('Select an event first',true);
  var pw=await askPassword();if(pw===null)return;if(!pw)return msg('Password required',true);
  var u=await sb.auth.getUser();var em=u.data&&u.data.user&&u.data.user.email;if(!em)return msg('Could not read your account',true);
  var iso=window.supabase.createClient(window.SUPABASE_URL,window.SUPABASE_ANON_KEY,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  var chk=await iso.auth.signInWithPassword({email:em,password:pw});
  if(chk.error)return msg('Wrong password - not deleted',true);
  var r=await sb.from('reg_events').delete().eq('id',EV.id);
  if(r.error)return msg(r.error.message,true);
  try{localStorage.removeItem('rg_last_event');}catch(e){}
  EV=null;msg('Event deleted');loadRegAdmin();
};
window.rgUpload=async function(inp){
  var file=inp.files[0];if(!file)return;
  var name=Date.now()+'-'+file.name.replace(/[^a-zA-Z0-9._-]/g,'_');
  var r=await sb.storage.from('website-media').upload(name,file);
  if(r.error)return msg(r.error.message,true);
  $('rg-cover_image_url').value=sb.storage.from('website-media').getPublicUrl(name).data.publicUrl;
  msg('Uploaded');rgSave(true);
};
window.rgCopy=function(){$('rg-link').select();document.execCommand('copy');msg('Link copied');};

/* ---- form builder ---- */
var TYPES=['text','email','tel','number','date','textarea','select','country','specialty','checkbox'];
function renderFields(){
  var ff=EV.form_fields||[];
  $('rg-fields').innerHTML=ff.map(function(x,i){return '<div class="rg-ff" style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;padding:8px;border:1px solid var(--line);border-radius:8px;margin-bottom:8px">'+
   '<input data-k="key" placeholder="key e.g. phone" value="'+h(x.key)+'" dir="ltr" style="width:110px;'+IN+'">'+
   '<input data-k="label_en" placeholder="Label EN" value="'+h(x.label_en)+'" style="flex:1;min-width:120px;'+IN+'">'+
   '<input data-k="label_ar" placeholder="الاسم بالعربي" value="'+h(x.label_ar)+'" dir="rtl" style="flex:1;min-width:120px;'+IN+'">'+
   '<select data-k="type" style="'+IN+'">'+TYPES.map(function(t){return '<option'+(t===x.type?' selected':'')+'>'+t+'</option>';}).join('')+'</select>'+
   '<label style="font-size:.82rem"><input type="checkbox" data-k="required"'+(x.required?' checked':'')+'> Required</label>'+
   '<select data-k="opt_lang" title="Dropdown language" style="'+IN+'">'+[['auto','Dropdown: follow page language'],['both','Dropdown: Arabic + English'],['ar','Dropdown: Arabic only'],['en','Dropdown: English only']].map(function(o){return '<option value="'+o[0]+'"'+((x.opt_lang||'auto')===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select>'+
   '<input data-k="options_en" placeholder="Options EN (a, b, c) — select only" value="'+h(x.options_en)+'" style="flex:1;min-width:140px;'+IN+'">'+
   '<input data-k="options_ar" placeholder="الخيارات (أ، ب، ج) — لقائمة الاختيار" value="'+h(x.options_ar)+'" dir="rtl" style="flex:1;min-width:140px;'+IN+'">'+
   '<button class="mini-btn" onclick="rgMove('+i+',-1)">Up</button><button class="mini-btn" onclick="rgMove('+i+',1)">Down</button><button class="mini-btn" onclick="rgDelField('+i+')">Delete</button></div>';}).join('')||'<p style="color:var(--ink-soft);font-size:.88rem">No extra fields. Name + email are always included.</p>';
}
function readFields(){
  return Array.prototype.map.call(document.querySelectorAll('.rg-ff'),function(row){
    var o={};row.querySelectorAll('[data-k]').forEach(function(el){o[el.dataset.k]=el.type==='checkbox'?el.checked:el.value.trim();});
    o.key=(o.key||'').replace(/[^a-zA-Z0-9_]/g,'_');return o;}).filter(function(o){return o.key;});
}
window.rgAddField=function(){EV.form_fields=readFields();EV.form_fields.push({key:'field'+(EV.form_fields.length+1),label_en:'',label_ar:'',type:'text',required:false});renderFields();};
window.rgAddTemplate=function(){var cur=readFields(),have={};cur.forEach(function(f){have[f.key]=1;});EV.form_fields=cur.concat(MED_TEMPLATE.filter(function(f){return !have[f.key];}));renderFields();msg('Added — review then it auto-saves');rgSave(true);};
window.rgDelField=function(i){EV.form_fields=readFields();EV.form_fields.splice(i,1);renderFields();};
window.rgMove=function(i,d){var a=readFields(),j=i+d;if(j<0||j>=a.length)return;var t=a[i];a[i]=a[j];a[j]=t;EV.form_fields=a;renderFields();};

/* ---- packages ---- */
var CURS=[['EGP','جنيه — EGP'],['USD','دولار — USD'],['EUR','يورو — EUR']];
function curOpts(v){var L=CURS.slice();if(v&&!L.some(function(c){return c[0]===v;}))L.push([v,v]);return L.map(function(c){return '<option value="'+h(c[0])+'"'+(c[0]===v?' selected':'')+'>'+h(c[1])+'</option>';}).join('');}
async function loadPkgs(){
  var r=await sb.from('reg_packages').select('*').eq('event_id',EV.id).order('sort_order');
  PKS=r.data||[];
  $('rg-pkgs').innerHTML=PKS.map(function(p){return '<div class="rg-pk" data-id="'+p.id+'" style="display:flex;flex-wrap:wrap;gap:6px;padding:10px;border:1px solid var(--line);border-radius:8px;margin-bottom:8px">'+
   '<input data-k="name_en" placeholder="Name EN" value="'+h(p.name_en)+'" style="flex:1;min-width:130px;'+IN+'">'+
   '<input data-k="name_ar" placeholder="الاسم" dir="rtl" value="'+h(p.name_ar)+'" style="flex:1;min-width:130px;'+IN+'">'+
   '<span style="display:inline-flex;gap:0"><input data-k="price" type="number" min="0" placeholder="Price" value="'+p.price+'" style="width:90px;border-radius:6px 0 0 6px;'+IN+'"><select data-k="currency" title="Currency - العملة" style="border-radius:0 6px 6px 0;margin-inline-start:-1px;'+IN+'">'+curOpts(p.currency||(EV&&EV.currency)||'EGP')+'</select></span>'+
   '<input data-k="capacity" type="number" min="0" placeholder="Seats (empty=∞)" value="'+(p.capacity==null?'':p.capacity)+'" style="width:120px;'+IN+'">'+
   '<input data-k="sort_order" type="number" value="'+(p.sort_order||0)+'" title="Order" style="width:64px;'+IN+'">'+
   '<label style="font-size:.82rem"><input type="checkbox" data-k="active"'+(p.active?' checked':'')+'> Active</label>'+
   '<input data-k="desc_en" placeholder="Short description EN" value="'+h(p.desc_en)+'" style="flex:1 1 45%;'+IN+'">'+
   '<input data-k="desc_ar" placeholder="وصف مختصر" dir="rtl" value="'+h(p.desc_ar)+'" style="flex:1 1 45%;'+IN+'">'+
   '<textarea data-k="features_en" rows="3" placeholder="Features EN — one per line" style="flex:1 1 45%;'+IN+'">'+h(p.features_en)+'</textarea>'+
   '<textarea data-k="features_ar" rows="3" dir="rtl" placeholder="المميزات — كل ميزة في سطر" style="flex:1 1 45%;'+IN+'">'+h(p.features_ar)+'</textarea>'+
   '<button class="mini-btn primary" onclick="rgSavePkg(\''+p.id+'\')">Save</button><button class="mini-btn" onclick="rgDelPkg(\''+p.id+'\')">Delete</button></div>';}).join('')||'<p style="color:var(--ink-soft);font-size:.88rem">No packages yet.</p>';
  $('rg-f-pkg').innerHTML='<option value="">All packages</option>'+PKS.map(function(p){return '<option value="'+p.id+'">'+h(p.name_en||p.name_ar)+'</option>';}).join('');
}
window.rgAddPkg=async function(){
  var r=await sb.from('reg_packages').insert({event_id:EV.id,name_en:'New package',sort_order:PKS.length}).select();
  if(r.error)return msg(r.error.message,true);await loadPkgs();rgPreview();
};
window.rgSavePkg=async function(id,auto){
  var row=document.querySelector('.rg-pk[data-id="'+id+'"]'),o={};
  row.querySelectorAll('[data-k]').forEach(function(el){o[el.dataset.k]=el.type==='checkbox'?el.checked:el.value;});
  o.price=Number(o.price)||0;o.capacity=o.capacity===''?null:Number(o.capacity);o.sort_order=Number(o.sort_order)||0;
  var r=await sb.from('reg_packages').update(o).eq('id',id);
  msg(r.error?r.error.message:'تم حفظ الباقة',!!r.error);if(auto)rgPreviewSoon();else rgPreview();
};
window.rgDelPkg=async function(id){if(!confirm('Delete package?'))return;await sb.from('reg_packages').delete().eq('id',id);await loadPkgs();rgPreview();};

/* ---- registrations ---- */
var regsSeq=0;
async function loadRegs(){
  var seq=++regsSeq;
  var r=await sb.from('reg_registrations').select('*').eq('event_id',EV.id).order('created_at',{ascending:false});
  if(seq!==regsSeq)return; // a newer load started (or finished) while this one was in flight — drop this stale result so it can't overwrite a more recent edit
  REGS=r.data||[];renderRegs();renderArrivals();
}
function filtered(){
  var s=$('rg-f-status').value,p=$('rg-f-pkg').value,q=$('rg-f-q').value.toLowerCase();
  return REGS.filter(function(x){return (!s||x.status===s)&&(!p||x.package_id===p)&&(!q||(x.name+' '+x.email+' '+x.phone+' '+x.code).toLowerCase().indexOf(q)>-1);});
}

/* ---- attendee categories ---- */
var DEFCATS=[{label:'Delegate',color:'#2563EB'},{label:'Faculty',color:'#7C3AED'},{label:'Speaker',color:'#E8631E'},{label:'Organizer',color:'#16A34A'},{label:'Sponsor',color:'#CA8A04'},{label:'Press',color:'#DB2777'}];
var SUGG=[{label:'VIP',color:'#B91C1C'},{label:'Chairperson',color:'#0F766E'},{label:'Moderator',color:'#0369A1'},{label:'Exhibitor',color:'#9333EA'},{label:'Guest',color:'#475569'},{label:'Student',color:'#0EA5E9'},{label:'Staff',color:'#334155'},{label:'Volunteer',color:'#65A30D'},{label:'Technical Team',color:'#92400E'},{label:'Workshop',color:'#BE185D'}];
var CATS=DEFCATS.slice();
function catList(){return CATS.length?CATS:DEFCATS;}
function titleOpts(){
  var out=[''],seen={};
  function add(v){v=String(v||'').trim();if(!v||seen[v.toLowerCase()])return;seen[v.toLowerCase()]=1;out.push(v);}
  (EV&&EV.form_fields||[]).forEach(function(fl){
    if(fl.type!=='select')return;
    var isTitle=fl.key==='title'||/title|لقب|اللقب/i.test((fl.label_en||'')+' '+(fl.label_ar||''));
    if(!isTitle)return;
    String(fl.options_en||'').split(',').forEach(add);
    String(fl.options_ar||'').split(',').forEach(add);
  });
  catList().forEach(function(c){add(c.label);});
  return out;
}
function fullName(x){return x.title?x.title+((EV&&EV.title_name_sep)||' ')+x.name:x.name;}
window._rg_fullName=fullName;
function catColor(l){var c=catList().filter(function(x){return x.label===l;})[0];return c?c.color:'#64748B';}
function catChip(l){return '<span style="background:'+catColor(l)+';color:#fff;border-radius:99px;padding:2px 10px;font-size:.72rem;font-weight:700;letter-spacing:.03em;white-space:nowrap">'+h(l||'-')+'</span>';}
function catOpts(val){var L=catList().map(function(c){return c.label;});if(val&&L.indexOf(val)<0)L.push(val);return L.map(function(l){return '<option value="'+h(l)+'"'+(l===val?' selected':'')+'>'+h(l)+'</option>';}).join('');}
function catSel(val,fn){return '<select onchange="'+fn+'" style="background:'+catColor(val)+';color:#fff;font-weight:700;border:0;border-radius:6px;padding:4px 6px;font-size:.78rem">'+catOpts(val)+'</select>';}
var catTm=null;function catSave(){clearTimeout(catTm);catTm=setTimeout(function(){rgSave(true);},500);}
function catUI(){
  var box=$('rg-cats');if(!box)return;
  box.innerHTML=CATS.map(function(c,i){return '<div style="display:flex;gap:6px;align-items:center;margin:4px 0"><input type="color" value="'+c.color+'" onchange="catEdit('+i+',\'color\',this.value)" style="width:34px;height:30px;padding:0;border:1px solid var(--line);border-radius:5px"><input value="'+h(c.label)+'" onchange="catEdit('+i+',\'label\',this.value)" style="padding:6px;border:1px solid var(--line);border-radius:5px;width:180px"><button class="mini-btn" type="button" onclick="catDel('+i+')">Remove</button></div>';}).join('');
  var have=CATS.map(function(c){return c.label.toLowerCase();});
  $('rg-cat-sugg').innerHTML=SUGG.filter(function(s){return have.indexOf(s.label.toLowerCase())<0;}).map(function(s){return '<button class="mini-btn" type="button" onclick="catAdd(\''+s.label+'\',\''+s.color+'\')">+ '+s.label+'</button>';}).join(' ');
  var pc=$('rg-cat-print-box');if(pc)pc.style.display=$('rg-badge_cat_print').checked?'block':'none';
}
window.catEdit=async function(i,k,v){
  v=String(v).trim();if(!v)return catUI();
  if(k==='label'){var old=CATS[i].label;if(old!==v){if(CATS.some(function(c,n){return n!==i&&c.label.toLowerCase()===v.toLowerCase();})){msg('Name already exists',true);return catUI();}
    CATS[i].label=v;await sb.from('reg_registrations').update({category:v}).eq('event_id',EV.id).eq('category',old);}}
  else CATS[i].color=v;
  catUI();catSave();loadRegs();rgBadgePreview();
};
window.catAdd=function(l,c){l=String(l||'').trim();if(!l)return;if(CATS.some(function(x){return x.label.toLowerCase()===l.toLowerCase();}))return msg('Already exists',true);CATS.push({label:l,color:c||'#475569'});catUI();catSave();fillReception();renderRegs();};
window.catAddNew=function(){var el=$('rg-cat-new');catAdd(el.value,$('rg-cat-newc').value);el.value='';};
window.catDel=function(i){if(CATS.length<=1)return msg('Keep at least one category',true);if(!confirm('Remove "'+CATS[i].label+'"? People already in it keep the word, shown gray.'))return;CATS.splice(i,1);catUI();catSave();fillReception();renderRegs();};
window.catPrintToggle=function(){catUI();if($('rg-badge_cat_print').checked)BPK='cat';else if(BPK==='cat')BPK='name';rgBadgePreview();};
window.qrToggle=function(){if($('rg-badge_show_qr').checked)BPK='qr';else if(BPK==='qr')BPK='name';rgBadgePreview();};
function pname(id){var p=PKS.filter(function(x){return x.id===id;})[0];return p?(p.name_en||p.name_ar):'';}
function renderRegs(){
  var list=filtered();
  var selHead=$('rg-sel-head');if(selHead){selHead.checked=false;selHead.indeterminate=false;}
  var c={confirmed:0,waitlist:0,cancelled:0,attended:0,walkin:0,paid:0,arr:0};REGS.forEach(function(x){c[x.status]++;if(x.arrived_at&&x.status==='confirmed')c.arr++;if(x.source==='walkin')c.walkin++;if(x.payment_status==='paid')c.paid++;});
  $('rg-stats').textContent='Total '+REGS.length+' · Confirmed '+c.confirmed+' · Attended '+c.attended+' · Waitlist '+c.waitlist+' · Cancelled '+c.cancelled+' · Walk-in '+c.walkin+' · Paid '+c.paid;
  newCountries();
  var tot=c.confirmed+c.attended,pc=tot?Math.round(c.attended*100/tot):0;
  $('rg-counter').innerHTML='<div style="display:flex;flex-wrap:wrap;gap:6px 18px;align-items:baseline"><b style="font-size:1.15rem">Attended '+c.attended+' of '+tot+' ('+pc+'%) - حضر '+c.attended+' من '+tot+'</b><span style="color:#B77900">Arrived, waiting tag - وصلوا ومستنيين: '+c.arr+'</span><span style="color:#C0392B">Not yet - لسه ما حضروش: '+(c.confirmed-c.arr)+'</span><span>Walk-in - تسجيل في المكان: '+c.walkin+'</span></div><div style="height:8px;background:#eee;border-radius:4px;margin-top:6px;overflow:hidden"><div style="height:100%;width:'+pc+'%;background:#22C55E;transition:width .4s"></div></div>';
  var ST=['confirmed','waitlist','cancelled','attended'],PY=['unpaid','paid','free'],PM=['','cash','card','instapay','other'],TT=titleOpts();
  function sel(arr,val,fn){return '<select onchange="'+fn+'">'+arr.map(function(s){return '<option value="'+s+'"'+(s===val?' selected':'')+'>'+(s||'—')+'</option>';}).join('')+'</select>';}
  $('rg-tbody').innerHTML=list.map(function(x){var id="'"+x.id+"'";return '<tr><td class="pm-edit"><input type="checkbox" class="rg-sel" value="'+h(x.id)+'" onchange="rgSelSync()"></td><td dir="ltr" style="font-size:.82rem;word-break:keep-all"><b>'+h(x.code)+'</b></td>'+
   '<td><div style="display:flex;gap:4px"><span style="flex:0 0 auto">'+sel(TT,x.title||'','rgSet('+id+',\'title\',this.value)')+'</span><input value="'+h(x.name)+'" dir="ltr" onchange="rgSet('+id+',\'name\',this.value)" style="padding:5px;border:1px solid var(--line);border-radius:5px;flex:1;min-width:0"></div><div style="margin-top:5px">'+catSel(x.category||'Delegate','rgSet('+id+',\'category\',this.value)')+'</div>'+(itemsOn()?'<div style="margin-top:4px">'+itemChips(x)+'</div>':'')+'</td>'+
   '<td dir="ltr" style="font-size:.8rem"><input value="'+h(x.email)+'" dir="ltr" onchange="rgSetField('+id+',\'email\',this)" style="width:100%;min-width:0;padding:4px 5px;border:1px solid var(--line);border-radius:5px;font-size:.8rem;box-sizing:border-box"><input value="'+h(x.phone)+'" dir="ltr" onchange="rgSetField('+id+',\'phone\',this)" style="margin-top:4px;width:100%;min-width:0;padding:4px 5px;border:1px solid var(--line);border-radius:5px;font-size:.8rem;box-sizing:border-box"></td>'+
   '<td style="font-size:.8rem">'+h(pname(x.package_id))+'<div style="color:var(--ink-soft);font-size:.72rem;margin-top:3px">'+(x.source==='walkin'?'walk-in':'online')+'<br>'+new Date(x.created_at).toLocaleString()+'</div></td>'+
   '<td><div style="display:flex;align-items:center;gap:6px;margin-bottom:4px;font-size:.78rem;font-weight:600;color:'+(x.status==='attended'?'#1a8f55':(x.arrived_at&&x.status==='confirmed'?'#B77900':'#C0392B'))+'"><span style="width:11px;height:11px;border-radius:50%;flex:none;background:'+(x.status==='attended'?'#22C55E;box-shadow:0 0 6px 2px rgba(34,197,94,.7)':(x.arrived_at&&x.status==='confirmed'?'#F59E0B;box-shadow:0 0 6px 2px rgba(245,158,11,.7)':'#E5382B;box-shadow:0 0 5px 1px rgba(229,56,43,.5)'))+'"></span>'+(x.status==='attended'?'Attended - حضر':(x.arrived_at&&x.status==='confirmed'?'Arrived - وصل (مستني النيم تاج)':'Not attended - لم يحضر'))+'</div>'+sel(ST,x.status,'rgSet('+id+',\'status\',this.value)')+'</td>'+
   '<td>'+sel(PY,x.payment_status,'rgSet('+id+',\'payment_status\',this.value)')+'<div style="margin-top:4px">'+sel(PM,x.payment_method||'','rgSet('+id+',\'payment_method\',this.value)')+'</div></td>'+
   '<td class="act"><button class="mini-btn" title="Copy ticket link" onclick="rgCopyLink(\''+x.code+'\')">Copy link</button>'+tagBtn(x)+''+prBtn(x,'cert')+'<button class="mini-btn" title="Send the confirmation email again" onclick="rgResendEmail(\''+x.code+'\')">Resend email</button><button class="mini-btn pm-edit" onclick="rgDelReg('+id+')">Delete</button></td></tr>';}).join('')||'<tr><td colspan="8" style="color:var(--ink-soft)">No registrations</td></tr>';
}
window.rgRender=renderRegs;
var rgSetTimers={};
window.rgSet=function(id,k,v){
  // Debounced per (row,field): a quick second change to the same cell cancels the
  // still-pending save for the first one instead of racing it on the server — two
  // overlapping saves to the same cell can otherwise commit out of order and leave
  // the earlier (unintended) value as the one that sticks.
  var key=id+'|'+k;
  if(rgSetTimers[key])clearTimeout(rgSetTimers[key]);
  rgSetTimers[key]=setTimeout(async function(){
    delete rgSetTimers[key];
    var o={};o[k]=v;if(k==='status')o.attended_at=v==='attended'?new Date().toISOString():null;
    var r=await sb.from('reg_registrations').update(o).eq('id',id);
    if(r.error)msg(regErr(r.error),true);else msg('تم الحفظ');
    loadRegs();
  },350);
};
window.rgResendEmail=async function(code){if(!confirm('Send the confirmation email for '+code+' again?'))return;var r=await sb.rpc('resend_registration_email',{p_code:code});if(r.error)return msg(r.error.message,true);if(r.data&&r.data.ok===false)return msg('Not sent: '+(r.data.error||'error')+' ('+code+')',true);msg('Email queued - '+code);};
window.rgDelReg=async function(id){if(!confirm('Delete registration?'))return;var r=await sb.from('reg_registrations').delete().eq('id',id);if(r.error)msg(regErr(r.error),true);else{msg('تم المسح');loadRegs();}};
window.rgSelAll=function(checked){var boxes=document.querySelectorAll('#rg-tbody .rg-sel');for(var i=0;i<boxes.length;i++)boxes[i].checked=checked;};
window.rgSelSync=function(){var boxes=document.querySelectorAll('#rg-tbody .rg-sel'),head=$('rg-sel-head');if(!head)return;var total=boxes.length,sel=0;for(var i=0;i<boxes.length;i++)if(boxes[i].checked)sel++;head.checked=total>0&&sel===total;head.indeterminate=sel>0&&sel<total;};
window.rgDelSelected=async function(){var boxes=document.querySelectorAll('#rg-tbody .rg-sel:checked');if(!boxes.length){alert('اختار تسجيل واحد على الأقل / Select at least one registration first');return;}
  var ids=[];for(var i=0;i<boxes.length;i++)ids.push(boxes[i].value);
  if(!confirm('Delete '+ids.length+' selected registration(s)? This cannot be undone.'))return;
  var r=await sb.from('reg_registrations').delete().in('id',ids);
  if(r.error){msg(regErr(r.error),true);return;}
  msg('تم مسح '+ids.length+' تسجيل');loadRegs();};

/* ---- export ---- */
function rows(){
  var ff=EV.form_fields||[];
  return filtered().map(function(x){var o={Code:x.code,Title:x.title||'',Name:x.name,Category:x.category||'',Email:x.email,Package:pname(x.package_id),Status:x.status,Payment:x.payment_status,Method:x.payment_method||'',Source:x.source||'online',Registered:new Date(x.created_at).toLocaleString()};
    o['Name tag printed']=x.tag_printed_at?new Date(x.tag_printed_at).toLocaleString()+(x.tag_printed_by?' - '+x.tag_printed_by:''):'';o['Certificate printed']=x.cert_printed_at?new Date(x.cert_printed_at).toLocaleString()+(x.cert_printed_by?' - '+x.cert_printed_by:''):'';ITEMS.forEach(function(it){var g=(x.items_received||{})[it.key];o['Received: '+itemName(it)]=g?new Date(g.at).toLocaleString()+(g.by?' - '+g.by:''):'';});
    ff.forEach(function(f){var v=(x.data||{})[f.key];o[f.label_en||f.label_ar||f.key]=v===true?'Yes':(v===false?'':(v==null?'':v));if(f.type==='specialty')o[(f.label_en||f.key)+' - Subspecialty']=(x.data||{})[f.key+'_sub']||'';});return o;});
}
window.rgXlsx=function(){
  var ws=XLSX.utils.json_to_sheet(rows());ws['!cols']=[{wch:10},{wch:26},{wch:28}];
  var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Registrations');
  XLSX.writeFile(wb,(EV.slug||'event')+'-registrations.xlsx');
};
function printWin(html){
  var w=window.open('','_blank');if(!w){alert('Allow pop-ups to export PDF');return;}
  w.document.write('<!doctype html><html dir="auto"><meta charset="utf-8"><title>'+h(EV.slug)+'</title><style>body{font-family:Arial,Tahoma,sans-serif;margin:24px;color:#111}table{border-collapse:collapse;width:100%;font-size:12px}th,td{border:1px solid #999;padding:5px 7px;text-align:start}th{background:#eee}.b{display:inline-block;width:46%;margin:1.5%;border:2px solid #111;border-radius:10px;padding:14px;text-align:center;page-break-inside:avoid;vertical-align:top}.b h3{margin:0 0 6px;font-size:14px}.b .n{font-size:20px;font-weight:700;margin:8px 0}.b .c{font:700 18px monospace;letter-spacing:2px}@media print{.np{display:none}}</style><body><button class="np" onclick="print()">Print / Save as PDF</button>'+html+'</body></html>');
  w.document.close();
}
window.rgPdf=function(mode){
  var list=filtered();
  var title='<h2>'+h(EV.title_en||EV.title_ar)+'</h2>';
  var listHtml=title+'<table><tr><th>#</th><th>Code</th><th>Name</th><th>Email</th><th>Phone</th><th>Package</th><th>Status</th><th>Payment</th><th>Source</th></tr>'+list.map(function(x,i){return '<tr><td>'+(i+1)+'</td><td>'+h(x.code)+'</td><td>'+h(fullName(x))+'</td><td>'+h(x.email)+'</td><td>'+h(x.phone)+'</td><td>'+h(pname(x.package_id))+'</td><td>'+h(x.status)+'</td><td>'+h(x.payment_status)+(x.payment_method?' ('+h(x.payment_method)+')':'')+'</td><td>'+h(x.source||'online')+'</td></tr>';}).join('')+'</table>';
  if(mode==='list')return printWin(listHtml);
  if(mode==='badges')return printBadges(list);
  printWin(listHtml);setTimeout(function(){printBadges(list);},400);
};
var BADGE_PRESETS={'90x120':[90,120],'90x130':[90,130],'100x140':[100,140],'a6':[105,148],'a5':[148,210],'a7':[74,105],'card':[85,55],'100x100':[100,100],'80x50':[80,50]};
window.rgBadgeSizeUI=function(){var c=$('rg-badge_size').value==='custom';$('rg-badge-custom').style.display=c?'flex':'none';var pr=BADGE_PRESETS[$('rg-badge_size').value];if(pr){$('rg-badge_w_mm').value=pr[0];$('rg-badge_h_mm').value=pr[1];}if(EV)rgBadgePreview();};
function fitMm(text,W,mm){return Math.max(3,Math.min(mm,(W*0.9)/Math.max(6,String(text).length*0.55)));}
function L2(){var g=function(k,d){var v=Number(EV[k]);return isNaN(v)||EV[k]==null?d:v;};return {nx:g('badge_name_x',50),ny:g('badge_name_y',38),nm:g('badge_name_mm',9),qx:g('badge_qr_x',50),qy:g('badge_qr_y',74),qm:g('badge_qr_mm',40)};}
function badgeBlock(x,W,H){
  var l=L2(),nm=fullName(x);
  return '<div class="bg" style="width:'+W+'mm;height:'+H+'mm">'+(EV.badge_bg_url?'<img src="'+h(EV.badge_bg_url)+'" alt="" style="position:absolute;inset:0;width:100%;height:100%">':'')+
   '<div style="position:absolute;top:3mm;left:0;right:0;font-size:'+(W*0.04)+'mm;color:#555">'+h(EV.title_en||EV.title_ar)+'</div>'+
   '<div style="position:absolute;left:'+l.nx+'%;top:'+l.ny+'%;transform:translate(-50%,-50%);width:94%;font-size:'+fitMm(nm,W,l.nm)+'mm;font-weight:700;line-height:1.15">'+h(nm)+'</div>'+
   (EV.badge_cat_print?'<div style="position:absolute;left:'+(Number(EV.badge_cat_x)||50)+'%;top:'+(Number(EV.badge_cat_y)||58)+'%;transform:translate(-50%,-50%);width:94%;font-size:'+fitMm(x.category||'Delegate',W,Number(EV.badge_cat_mm)||7)+'mm;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#000">'+h(x.category||'Delegate')+'</div>':'')+
   (EV.badge_show_qr===false?'':'<div style="position:absolute;left:'+l.qx+'%;top:'+l.qy+'%;transform:translate(-50%,-50%);text-align:center"><img style="width:'+l.qm+'mm;height:'+l.qm+'mm;display:block" alt="" src="'+qrDataUrl(x.code,300)+'"><div style="font:700 '+(W*0.035)+'mm monospace;letter-spacing:.1em">'+h(x.code)+'</div></div>')+'</div>';
}
function printBadges(list){
  var W=Number(EV.badge_w_mm)||105,H=Number(EV.badge_h_mm)||148;
  var w=window.open('','_blank');if(!w){alert('Allow pop-ups');return false;}
  w.document.write('<!doctype html><meta charset="utf-8"><title>Name tags</title><style>@page{size:'+W+'mm '+H+'mm;margin:0}body{margin:0;font-family:Arial,sans-serif;background:#ddd}.bg{background:#fff;box-sizing:border-box;text-align:center;margin:0 auto 6px;position:relative;page-break-after:always;overflow:hidden}.np{padding:10px;background:#fff}@media print{.np{display:none}body{background:#fff}.bg{margin:0}}</style><div class="np"><button onclick="print()">Print / Save as PDF ('+W+'×'+H+' mm)</button> — '+list.length+' tag(s)</div>'+list.map(function(x){return badgeBlock(x,W,H);}).join('')+'<script>window.addEventListener("load",function(){setTimeout(function(){print()},700)})<\/script>');
  w.document.close();
  return true;
}
window.rgBadgeOne=function(id){var x=REGS.filter(function(r){return r.id===id;})[0];if(x)printBadges([x]);};
function whoWhen(t,by){return new Date(t).toLocaleString()+(by?' — '+by:'');}
function prBtn(x,kind){var at=x[kind+'_printed_at'],by=x[kind+'_printed_by'],on=!!at,lab=kind==='tag'?'Tag':'Cert',fn=kind==='tag'?'rgTag':'rgCert';
  var tip=on?'طُبع '+(kind==='tag'?'النيم تاج':'الشهادة')+' / Printed: '+whoWhen(at,by)+' — اضغط للطباعة تاني':'لم تُطبع بعد / Not printed yet — click to print';
  return '<button class="mini-btn pm-print" title="'+h(tip)+'" onclick="'+fn+'(\''+x.id+'\')" style="background:'+(on?'#16A34A':'#DC2626')+';color:#fff;border-color:'+(on?'#16A34A':'#DC2626')+';font-weight:700">'+(on?'✓ ':'')+lab+'</button>';}
function tagBtn(x){return prBtn(x,'tag');}
async function markPrinted(x,toAttended){
  var now=new Date().toISOString(),p={tag_printed_at:now,tag_printed_by:window.STAFF_NAME||''};
  if(toAttended&&x.arrived_at&&x.status==='confirmed'){p.status='attended';p.attended_at=now;}
  var u=await sb.from('reg_registrations').update(p).eq('id',x.id);
  if(u.error){msg(u.error.message,true);return false;}
  Object.assign(x,p);return true;}
window.rgTag=async function(id){
  var x=REGS.filter(function(r){return r.id===id;})[0];if(!x)return;
  if(!printBadges([x]))return;await markPrinted(x,true);renderRegs();renderArrivals();};
/* drag helper: moves el inside box with the mouse/finger, writes % into inputs */
function makeDrag(el,box,xi,yi,cb){
  el.style.cursor='move';el.style.touchAction='none';el.style.userSelect='none';
  el.onpointerdown=function(e){
    if(cb)cb();e.preventDefault();el.setPointerCapture(e.pointerId);
    var move=function(ev){var r=box.getBoundingClientRect();var px=Math.max(0,Math.min(100,(ev.clientX-r.left)/r.width*100)),py=Math.max(0,Math.min(100,(ev.clientY-r.top)/r.height*100));
      el.style.left=px+'%';el.style.top=py+'%';$(xi).value=px.toFixed(1);$(yi).value=py.toFixed(1);};
    var up=function(){el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',up);$(xi).dispatchEvent(new Event('change',{bubbles:true}));if(cb)cb(true);};
    el.addEventListener('pointermove',move);el.addEventListener('pointerup',up);
  };
}
/* ---- name tag layout: click an element, then size / move it ---- */
var BPK='name';
var BPE={name:{x:'rg-badge_name_x',y:'rg-badge_name_y',m:'rg-badge_name_mm',lab:'Name — الاسم',def:9,dx:50,dy:38,st:.5,id:'bp-name',on:function(){return true;}},
 cat:{x:'rg-badge_cat_x',y:'rg-badge_cat_y',m:'rg-badge_cat_mm',lab:'Category — التصنيف',def:7,dx:50,dy:58,st:.5,id:'bp-cat',on:function(){return $('rg-badge_cat_print').checked;},hint:'فعّل الشيك بوكس جنب "التصنيف" الأول — Tick the checkbox next to Category first'},
 qr:{x:'rg-badge_qr_x',y:'rg-badge_qr_y',m:'rg-badge_qr_mm',lab:'QR',def:40,dx:50,dy:74,st:2,id:'bp-qr',on:function(){return $('rg-badge_show_qr').checked;},hint:'فعّل الشيك بوكس جنب QR الأول — Tick the checkbox next to QR first'}};
function bpNum(k,f){var e=BPE[k],v=parseFloat($(e[f]).value);return isNaN(v)?(f==='m'?e.def:f==='x'?e.dx:e.dy):v;}
window.bpSel=function(k,refreshOnly){BPK=k;bpMark();};
function bpMark(){
  Object.keys(BPE).forEach(function(k){var el=$(BPE[k].id);if(!el)return;var s=k===BPK;el.style.border=s?'2px solid #E8631E':'1px dashed #aaa';el.style.boxShadow=s?'0 0 0 3px rgba(232,99,30,.25)':'';el.style.zIndex=s?'3':'1';});
  document.querySelectorAll('#bp-els [data-k]').forEach(function(b){b.classList.toggle('on',b.getAttribute('data-k')===BPK);});
  var e=BPE[BPK],on=e.on();if(!$('bp-title'))return;
  $('bp-title').textContent=e.lab;$('bp-hint').style.display=on?'none':'block';$('bp-hint').textContent=e.hint||'';
  $('bp-ctl').style.opacity=on?'1':'.4';$('bp-ctl').style.pointerEvents=on?'auto':'none';
  [['bp-m','m'],['bp-x','x'],['bp-y','y']].forEach(function(a){if(document.activeElement!==$(a[0]))$(a[0]).value=+bpNum(BPK,a[1]).toFixed(1);});
}
function bpCommit(){var e=BPE[BPK];rgBadgePreview();$(e.m).dispatchEvent(new Event('change',{bubbles:true}));}
window.bpSize=function(d){var e=BPE[BPK];$(e.m).value=Math.max(1,+(bpNum(BPK,'m')+d*e.st).toFixed(1));bpCommit();};
window.bpMove=function(dx,dy){var e=BPE[BPK];$(e.x).value=Math.max(0,Math.min(100,+(bpNum(BPK,'x')+dx*.5).toFixed(1)));$(e.y).value=Math.max(0,Math.min(100,+(bpNum(BPK,'y')+dy*.5).toFixed(1)));bpCommit();};
window.bpType=function(){var e=BPE[BPK];$(e.m).value=$('bp-m').value;$(e.x).value=$('bp-x').value;$(e.y).value=$('bp-y').value;bpCommit();};
window.rgBadgePreview=function(){
  var W=Number($('rg-badge_w_mm').value)||105,H=Number($('rg-badge_h_mm').value)||148,pv=$('rg-badge-pv');
  var bw=Math.min(300,pv.parentNode.clientWidth||300),sc=bw/W;
  pv.style.width=bw+'px';pv.style.height=(H*sc)+'px';
  var nx=$('rg-badge_name_x').value,ny=$('rg-badge_name_y').value,nm=Number($('rg-badge_name_mm').value)||9,qx=$('rg-badge_qr_x').value,qy=$('rg-badge_qr_y').value,qm=Number($('rg-badge_qr_mm').value)||40;
  var sample='Dr. Sample Name';
  pv.innerHTML=($('rg-badge_bg_url').value?'<img src="'+h($('rg-badge_bg_url').value)+'" alt="" style="position:absolute;inset:0;width:100%;height:100%">':'')+'<div style="position:absolute;top:3px;left:0;right:0;text-align:center;font-size:'+(W*0.04*sc)+'px;color:#555">'+h(EV.title_en||'Event')+'</div>'+
   '<div id="bp-name" style="position:absolute;left:'+nx+'%;top:'+ny+'%;transform:translate(-50%,-50%);width:94%;text-align:center;font-weight:700;line-height:1.15;font-size:'+(fitMm(sample,W,nm)*sc)+'px;border:1px dashed #aaa">'+sample+'</div>'+
   ($('rg-badge_cat_print').checked?'<div id="bp-cat" style="position:absolute;left:'+($('rg-badge_cat_x').value||50)+'%;top:'+($('rg-badge_cat_y').value||58)+'%;transform:translate(-50%,-50%);width:94%;text-align:center;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:#000;font-size:'+(fitMm(catList()[0].label,W,Number($('rg-badge_cat_mm').value)||7)*sc)+'px;border:1px dashed #aaa">'+h(catList()[0].label)+'</div>':'')+
   ($('rg-badge_show_qr').checked?'<div id="bp-qr" style="position:absolute;left:'+qx+'%;top:'+qy+'%;transform:translate(-50%,-50%);text-align:center;border:1px dashed #aaa"><img alt="" style="display:block;width:'+(qm*sc)+'px;height:'+(qm*sc)+'px" src="'+qrDataUrl('SAMPLE123',200)+'"><div style="font:700 '+(W*0.035*sc)+'px monospace">SAMPLE123</div></div>':'');
  makeDrag($('bp-name'),pv,'rg-badge_name_x','rg-badge_name_y',function(f){bpSel('name',f);});if($('bp-qr'))makeDrag($('bp-qr'),pv,'rg-badge_qr_x','rg-badge_qr_y',function(f){bpSel('qr',f);});if($('bp-cat'))makeDrag($('bp-cat'),pv,'rg-badge_cat_x','rg-badge_cat_y',function(f){bpSel('cat',f);});
  bpMark();
};
/* certificates */
window.rgCertModeUI=function(fromUserClick){
  var checked=document.querySelector('input[name="rg-cert_print_mode"]:checked');
  var mode=checked?checked.value:'full';
  $('rg-cert_print_mode').value=mode;
  var tplRow=$('rg-cert-tpl-row');if(tplRow)tplRow.style.display=(mode==='name_only')?'none':'';
  rgCertPreview();
  if(fromUserClick&&EV)rgSave(true);
};
window.rgCertPreview=function(){
  var mode=$('rg-cert_print_mode').value||'full',nameOnly=mode==='name_only';
  var u=$('rg-cert_template_url').value,pv=$('rg-cert-pv'),land=$('rg-cert_orientation').value!=='portrait';
  pv.style.aspectRatio=land?'297/210':'210/297';
  pv.innerHTML=(nameOnly?(u?'<img src="'+h(u)+'" style="position:absolute;inset:0;width:100%;height:100%;opacity:.5">':'<div style="position:absolute;inset:0;background:repeating-linear-gradient(45deg,#f3f3f3,#f3f3f3 10px,#fff 10px,#fff 20px)"></div>')+'<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none"><div style="color:#DC2626;font-weight:800;font-size:1.3rem;transform:rotate(-18deg);text-align:center;text-shadow:0 1px 3px rgba(255,255,255,.9)">طباعة الاسم فقط</div></div><div style="padding:8px;font-size:.75rem;color:#888;position:relative">حط الشهادة المطبوعة مسبقاً في البرنتر</div>':(u?'<img src="'+h(u)+'" style="position:absolute;inset:0;width:100%;height:100%">':'<div style="padding:20px;color:#888">Upload a certificate template image</div>'))+
   '<div id="rg-cert-name" style="position:absolute;left:'+$('rg-cert_name_x').value+'%;top:'+$('rg-cert_name_y').value+'%;transform:translate(-50%,-50%);white-space:nowrap;font-family:'+$('rg-cert_font').value+';color:'+$('rg-cert_color').value+';font-size:'+(Number($('rg-cert_font_mm').value||12)*(pv.clientWidth||600)/(land?297:210))+'px;border:1px dashed #E8631E;padding:0 4px">Dr. Sample Name</div>';
  makeDrag($('rg-cert-name'),pv,'rg-cert_name_x','rg-cert_name_y');
};
function loadScript(src){return new Promise(function(res,rej){var e=document.createElement('script');e.src=src;e.onload=res;e.onerror=rej;document.head.appendChild(e);});}
async function pdfToPng(file){
  if(!window.pdfjsLib){await loadScript('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';}
  var pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer()}).promise;
  var pg=await pdf.getPage(1),v1=pg.getViewport({scale:1}),sc=Math.min(3,2400/Math.max(v1.width,v1.height)),vp=pg.getViewport({scale:sc});
  var c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;
  await pg.render({canvasContext:c.getContext('2d'),viewport:vp}).promise;
  var blob=await new Promise(function(r){c.toBlob(r,'image/png');});
  return {blob:blob,wmm:v1.width*25.4/72,hmm:v1.height*25.4/72};
}
async function uploadTemplate(file,prefix){
  var body=file,ext=(file.name.split('.').pop()||'png').toLowerCase().replace(/[^a-z0-9]/g,''),dims=null;
  if(file.type==='application/pdf'||ext==='pdf'){msg('Converting PDF…');var r0=await pdfToPng(file);body=r0.blob;ext='png';dims=r0;}
  var name=prefix+'-'+Date.now()+'.'+ext;
  var r=await sb.storage.from('website-media').upload(name,body,{contentType:body.type||undefined});
  if(r.error)throw r.error;
  return {url:sb.storage.from('website-media').getPublicUrl(name).data.publicUrl,dims:dims};
}
window.rgBadgeBgUpload=async function(inp){
  var file=inp.files[0];if(!file)return;
  try{var u=await uploadTemplate(file,'tag');
    $('rg-badge_bg_url').value=u.url;
    if(u.dims){$('rg-badge_size').value='custom';$('rg-badge_w_mm').value=Math.round(u.dims.wmm*10)/10;$('rg-badge_h_mm').value=Math.round(u.dims.hmm*10)/10;rgBadgeSizeUI();}
    rgBadgePreview();rgSave(true);}catch(e){msg(e.message||String(e),true);}
  inp.value='';
};
window.rgBadgeBgClear=function(){$('rg-badge_bg_url').value='';rgBadgePreview();rgSave(true);};
window.rgCertClear=function(){$('rg-cert_template_url').value='';rgCertPreview();rgSave(true);};
window.rgCertUpload=async function(inp){
  var file=inp.files[0];if(!file)return;
  try{var u=await uploadTemplate(file,'cert');
    $('rg-cert_template_url').value=u.url;
    if(u.dims)$('rg-cert_orientation').value=u.dims.wmm>=u.dims.hmm?'landscape':'portrait';
    rgCertPreview();rgSave(true);}catch(e){msg(e.message||String(e),true);}
  inp.value='';
};
function printCerts(list){
  var modeEl=$('rg-cert_print_mode'),nameOnly=(modeEl?modeEl.value:EV.cert_print_mode)==='name_only';
  if(!nameOnly&&!EV.cert_template_url){alert('Upload the certificate template first');return false;}
  if(!list.length){alert('No registrants match (certificates default to attended only)');return false;}
  var land=EV.cert_orientation!=='portrait',W=land?297:210,H=land?210:297;
  var w=window.open('','_blank');if(!w){alert('Allow pop-ups');return false;}
  w.document.write('<!doctype html><meta charset="utf-8"><title>Certificates</title><style>@page{size:A4 '+(land?'landscape':'portrait')+';margin:0}body{margin:0;background:#ddd}.c{position:relative;width:'+W+'mm;height:'+H+'mm;margin:0 auto 6px;page-break-after:always;overflow:hidden;background:#fff}.c img{position:absolute;inset:0;width:100%;height:100%}.c div{position:absolute;left:'+EV.cert_name_x+'%;top:'+EV.cert_name_y+'%;transform:translate(-50%,-50%);white-space:nowrap;font-family:'+EV.cert_font+';color:'+EV.cert_color+';font-size:'+EV.cert_font_mm+'mm}.np{padding:10px;background:#fff}@media print{.np{display:none}body{background:#fff}.c{margin:0}.ghost{display:none}}</style><div class="np"><button onclick="print()">Print / Save as PDF</button> — '+list.length+' certificate(s)'+(nameOnly?' — Name only, feed the pre-printed certificate into the printer. The faded design/red stamp below is on-screen only — it will not print.':'')+'</div>'+
   list.map(function(x){return '<div class="c">'+(nameOnly?(EV.cert_template_url?'<img class="ghost" src="'+h(EV.cert_template_url)+'" alt="" style="opacity:.5">':'')+'<div class="ghost" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;pointer-events:none"><span style="color:#DC2626;font-weight:800;font-size:28px;transform:rotate(-18deg);text-shadow:0 1px 3px rgba(255,255,255,.9)">طباعة الاسم فقط</span></div>':'<img src="'+h(EV.cert_template_url)+'" alt="">')+'<div>'+h(fullName(x))+'</div></div>';}).join('')+'<script>window.addEventListener("load",function(){setTimeout(function(){print()},900)})<\/script>');
  w.document.close();
  return true;
}
window.rgCertAll=function(){var sc=$('rg-cert_scope_all').checked?'all':'attended';printCerts(REGS.filter(function(x){return sc==='all'?(x.status==='confirmed'||x.status==='attended'):x.status==='attended';}));};
window.rgCopyLink=function(code){var u=location.origin+'/event.html?e='+EV.slug+'&ticket='+code;(navigator.clipboard?navigator.clipboard.writeText(u):Promise.reject()).then(function(){toast('Link copied');},function(){prompt('Copy the link',u);});};
window.rgCopyCertLink=function(){var el=$('rg-cert-link');el.select();document.execCommand('copy');toast('Link copied');};
window.rgCopyPrintLink=function(){var el=$('rg-print-link');el.select();document.execCommand('copy');toast('Link copied');};
function kioskUrl(k){return location.origin+'/event.html?e='+EV.slug+'&kiosk='+k;}
window.rgKiosk=async function(regen){
  if(!EV)return;var r=await sb.from('reg_event_secrets').select('kiosk_key').eq('event_id',EV.id).maybeSingle();var k=r.data&&r.data.kiosk_key;
  if(regen&&k&&!confirm('Change the key? The old kiosk link will stop working.'))return;
  if(!k||regen){k=Math.random().toString(36).slice(2,8)+Math.random().toString(36).slice(2,8);var w=await sb.from('reg_event_secrets').upsert({event_id:EV.id,kiosk_key:k});if(w.error)return msg(w.error.message,true);}
  $('rg-kiosk-link').value=kioskUrl(k);};
window.rgCopyKiosk=function(){var el=$('rg-kiosk-link');if(!el.value)return msg('Press Show link first',true);el.select();document.execCommand('copy');toast('Link copied');};
window.rgOpenKiosk=function(){var u=$('rg-kiosk-link').value;if(u)window.open(u,'_blank');else msg('Press Show link first',true);};
window.rgQuickFind=function(){
  var q=($('rg-qf').value||'').trim().toLowerCase(),d=q.replace(/\D/g,''),out=$('rg-qf-out');
  if(q.length<3){out.innerHTML='';return;}
  var m=REGS.filter(function(x){var ph=(x.phone||'').replace(/\D/g,'');return (d.length>=4&&ph&&ph.indexOf(d.slice(-10))>-1)||x.code.toLowerCase()===q||(x.name||'').toLowerCase().indexOf(q)>-1||(x.email||'').toLowerCase()===q;}).slice(0,8);
  out.innerHTML=m.map(function(x){var id="'"+x.id+"'",at=x.status==='attended';return '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;padding:8px;border:1px solid var(--line);border-radius:6px;margin-top:6px"><span style="width:10px;height:10px;border-radius:50%;background:'+(at?'#22C55E':'#E5382B')+'"></span><b>'+h(fullName(x))+'</b>'+catChip(x.category||'Delegate')+'<span dir="ltr" style="color:var(--ink-soft)">'+h(x.phone||'')+' - '+h(x.code)+'</span><span style="flex:1"></span>'+(at?'':'<button class="mini-btn pm-checkin" onclick="checkin(\''+x.code+'\');setTimeout(rgQuickFind,600)">Check-in</button>')+'<button class="mini-btn pm-print" onclick="rgBadgeOne('+id+')">Name tag</button><button class="mini-btn pm-print" onclick="rgCertOne('+id+')">Certificate</button></div>';}).join('')||'<p style="color:var(--ink-soft);font-size:.85rem">No match</p>';};
window.checkin=checkin;
window._rg={cats:function(){return catList();},ev:function(){return EV;},regs:function(){return REGS;},pks:function(){return PKS;},reload:function(){return loadRegs();},titleOpts:function(){return titleOpts();},fullName:function(x){return fullName(x);}};
var CCX=null;
async function newCountries(){
  var el=$('rg-newcc');if(!el||!EV)return;
  var keys=(EV.form_fields||[]).filter(function(f){return f.type==='country'||(f.type==='select'&&/country|nation|دولة|الدولة|بلد|البلد/i.test((f.key||'')+' '+(f.label_en||'')+' '+(f.label_ar||'')));}).map(function(f){return f.key;});if(!keys.length){el.innerHTML='';return;}
  if(!CCX){var r=await sb.from('reg_countries').select('name_en,name_ar');CCX=(r.data||[]).map(function(x){return [x.name_en,x.name_ar||''];});}
  var cnt={};REGS.forEach(function(x){keys.forEach(function(k){var v=x.data&&x.data[k];if(v&&!countryNormalize(v,CCX).known)cnt[v]=(cnt[v]||0)+1;});});
  var names=Object.keys(cnt);
  el.innerHTML=names.length?'<div style="background:#FFF4CC;border:1px solid #E6C200;border-radius:8px;padding:10px;margin:8px 0"><b>Countries typed by registrants that are not in the list - دول مكتوبة مش في القائمة</b>'+names.map(function(n){return '<div style="display:flex;gap:8px;align-items:center;margin-top:6px"><span>'+h(n)+' ('+cnt[n]+')</span><input data-cc="'+h(n)+'" placeholder="Arabic name (optional)" style="padding:4px;border:1px solid var(--line);border-radius:4px"><button class="mini-btn" onclick="rgSaveCountry(this)">Save to list?</button></div>';}).join('')+'</div>':'';
}
window.rgSaveCountry=async function(btn){
  var inp=btn.previousElementSibling,n=inp.getAttribute('data-cc');
  var r=await sb.from('reg_countries').insert({name_en:n,name_ar:inp.value.trim()});
  if(r.error)return msg(r.error.message,true);
  CCX=null;msg('Country saved to the list');newCountries();};
window.rgCertOne=function(id){var x=REGS.filter(function(r){return r.id===id;})[0];if(x)printCerts([x]);};
window.rgCert=async function(id){var x=REGS.filter(function(r){return r.id===id;})[0];if(!x)return;if(!printCerts([x]))return;
  var p={cert_printed_at:new Date().toISOString(),cert_printed_by:window.STAFF_NAME||''};var u=await sb.from('reg_registrations').update(p).eq('id',id);if(u.error)return msg(u.error.message,true);Object.assign(x,p);renderRegs();};
/* poster */
window.rgPoster=function(){
  var url=location.origin+'/event.html?e='+EV.slug;
  var w=window.open('','_blank');if(!w){alert('Allow pop-ups');return;}
  w.document.write('<!doctype html><meta charset="utf-8"><title>Poster</title><style>@page{size:A4 portrait;margin:0}body{margin:0;font-family:Arial,Tahoma,sans-serif;text-align:center;padding:30mm 15mm}h1{font-size:34pt;margin:0 0 6mm}h2{font-size:22pt;margin:6mm 0}img{width:130mm;height:130mm}p{font-size:14pt;color:#444}.np{position:fixed;top:6px;left:6px}@media print{.np{display:none}}</style><div class="np"><button onclick="print()">Print</button></div><h1>'+h(EV.title_en||'')+'</h1><h1 dir="rtl">'+h(EV.title_ar||'')+'</h1><img alt="" src="'+qrDataUrl(url,700)+'"><h2>Scan to register — امسح للتسجيل</h2><p dir="ltr">'+h(url)+'</p>');
  w.document.close();
};
/* reception (walk-in) */
function fillReception(){
  itemsUI();
  if($('rg-w-cat'))$('rg-w-cat').innerHTML=catOpts('Delegate');
  $('rg-w-pkg').innerHTML=PKS.map(function(p){return '<option value="'+p.id+'">'+h(p.name_en||p.name_ar)+(Number(p.price)>0?' — '+p.price+' '+h(p.currency||EV.currency||''):'')+'</option>';}).join('');
}
window.rgWalkin=async function(){
  var f=function(i){return $(i).value.trim();};
  var first=f('rg-w-first'),last=f('rg-w-last'),pkg=$('rg-w-pkg').value;
  if(!first||!last||!pkg)return msg('Package, first and last name are required',true);
  var p=PKS.filter(function(x){return x.id===pkg;})[0]||{price:0};
  var code=Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(4)),function(b){return ('0'+b.toString(16)).slice(-2);}).join('').toUpperCase();
  var method=$('rg-w-pay').value,paid=Number(p.price)>0;
  var o={event_id:EV.id,package_id:pkg,code:code,name:first+' '+last,category:$('rg-w-cat').value||'Delegate',title:$('rg-w-title').value,email:f('rg-w-email'),phone:f('rg-w-phone'),
    data:{first_name:first,last_name:last,title:$('rg-w-title').value,phone:f('rg-w-phone')},status:'attended',attended_at:new Date().toISOString(),source:'walkin',
    payment_status:paid?(method?'paid':'unpaid'):'free',payment_method:paid?method:''};
  var r=await sb.from('reg_registrations').insert(o).select().single();
  if(r.error)return msg(regErr(r.error),true);
  msg('تم تسجيل '+o.name+'');
  ['rg-w-first','rg-w-last','rg-w-email','rg-w-phone'].forEach(function(i){$(i).value='';});
  await loadRegs();
  if($('rg-w-print').checked){printBadges([r.data]);await sb.from('reg_registrations').update({tag_printed_at:new Date().toISOString(),tag_printed_by:window.STAFF_NAME||''}).eq('id',r.data.id);loadRegs();}
  $('rg-w-first').focus();
};
setInterval(function(){if(EV&&!document.hidden&&!(document.activeElement&&document.activeElement.closest&&document.activeElement.closest('[data-tab="setup"]')))loadRegs();},20000);

/* ---- check-in ---- */
async function checkin(code){
  code=(code||'').trim().toUpperCase();if(!code)return;
  var x=REGS.filter(function(r){return r.code===code;})[0];
  var out=$('rg-ci-out');
  if(!x){out.style.color='#B33';out.textContent='Code not found: '+code;return;}
  if(x.status==='cancelled'||x.status==='waitlist'){out.style.color='#B33';out.textContent=''+x.name+' — status: '+x.status;return;}
  if(x.status==='attended'){out.style.color='#B77900';out.innerHTML='Already checked in: '+h(x.name)+' &nbsp; '+catChip(x.category||'Delegate');return;}
  await sb.from('reg_registrations').update({status:'attended',attended_at:new Date().toISOString()}).eq('id',x.id);
  out.style.color='#1a8f55';out.innerHTML=h(x.name)+' — '+h(pname(x.package_id))+(x.payment_status==='unpaid'?' (UNPAID)':'')+' &nbsp; '+catChip(x.category||'Delegate');
  loadRegs();
}
window.rgCheckin=function(){checkin($('rg-ci-code').value);$('rg-ci-code').value='';};
window.rgScan=function(){
  if(!window.Html5Qrcode)return alert('Scanner library not loaded');
  if(scanner){scanner.stop().catch(function(){});scanner=null;$('rg-reader').style.display='none';return;}
  $('rg-reader').style.display='block';scanner=new Html5Qrcode('rg-reader');var last='',t=0;
  scanner.start({facingMode:'environment'},{fps:10,qrbox:220},function(txt){if(txt===last&&Date.now()-t<4000)return;last=txt;t=Date.now();checkin(txt);}).catch(function(e){alert(e);});
};
/* ---- payment accounts (shared across events, linked per event) ---- */
var PAYM=[];
var PTYPE={bank:['Bank account - حساب بنكي','Bank transfer','تحويل بنكي'],wallet:['E-wallet - محفظة','E-Wallet','محفظة إلكترونية'],instapay:['InstaPay - إنستا باي','InstaPay','إنستا باي'],cash:['Cash - نقداً','Cash','نقداً']};
var PFIELDS={bank:[['holder','Account holder - اسم صاحب الحساب'],['bank','Bank name - اسم البنك'],['branch','Branch - الفرع'],['currency','Currency'],['account','Account no. - رقم الحساب'],['iban','IBAN'],['swift','SWIFT']],
 wallet:[['holder','Name - الاسم'],['number','Wallet number - رقم المحفظة']],
 instapay:[['holder','Name - الاسم'],['number','InstaPay address / number - العنوان أو الرقم'],['link','Payment link (optional) - رابط الدفع']],
 cash:[['note_en','Instructions (EN)'],['note_ar','التعليمات (عربي)']]};
async function payLoad(){
  var r=await sb.from('reg_payment_accounts').select('*').order('sort_order').order('created_at');
  if(r.error){PAYM=[];var b=$('rg-paym');if(b)b.innerHTML='<div style="color:#B33">'+h(r.error.message)+'</div>';return;}
  PAYM=r.data||[];payUI();
}
function payTitle(e){return h(label(e));}
function payUI(){
  var box=$('rg-paym');if(!box)return;
  box.innerHTML=PAYM.map(function(m,i){var fl=PFIELDS[m.type]||[],d=m.data||{},ids=m.event_ids||[];
    return '<div style="border:1px solid '+(m.active?'var(--line)':'#e5c4c4')+';border-radius:8px;padding:8px;margin:6px 0;background:'+(m.active?'#fff':'#faf3f3')+'"><div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px"><label style="display:flex;gap:6px;align-items:center;flex:1;font-weight:700;cursor:pointer"><input type="checkbox" '+(m.active?'checked ':'')+'onchange="payActive('+i+',this.checked)" style="width:18px;height:18px"> '+h((PTYPE[m.type]||[m.type])[0])+(d.currency?' · '+h(d.currency):'')+(d.bank?' · '+h(d.bank):'')+(d.number?' · '+h(d.number):'')+'</label><button class="mini-btn" type="button" onclick="payMove('+i+',-1)">▲</button><button class="mini-btn" type="button" onclick="payMove('+i+',1)">▼</button><button class="mini-btn" type="button" onclick="payDel('+i+')">Remove</button></div>'+
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px">'+
      '<input value="'+h(d.title_en||'')+'" dir="ltr" placeholder="Title EN (default: '+h((PTYPE[m.type]||[])[1]||'')+')" onchange="payEdit('+i+',\'title_en\',this.value)" style="padding:6px;border:1px solid var(--line);border-radius:5px">'+
      '<input value="'+h(d.title_ar||'')+'" placeholder="العنوان بالعربي (الافتراضي: '+h((PTYPE[m.type]||[])[2]||'')+')" onchange="payEdit('+i+',\'title_ar\',this.value)" style="padding:6px;border:1px solid var(--line);border-radius:5px">'+
      fl.map(function(x){if(x[0]==='currency'){var cv=d.currency||'',co=[['EGP','جنيه مصري — EGP'],['USD','دولار أمريكي — USD'],['EUR','يورو — EUR']];if(cv&&!co.some(function(c){return c[0]===cv;}))co.push([cv,cv]);return '<select onchange="payEdit('+i+',\'currency\',this.value)" style="padding:6px;border:1px solid var(--line);border-radius:5px"><option value="">Currency - العملة</option>'+co.map(function(c){return '<option value="'+h(c[0])+'"'+(c[0]===cv?' selected':'')+'>'+h(c[1])+'</option>';}).join('')+'</select>';}return '<input value="'+h(d[x[0]]||'')+'" placeholder="'+h(x[1])+'" '+(/^(account|iban|swift|number|link|currency)$/.test(x[0])?'dir="ltr" ':'')+'onchange="payEdit('+i+',\''+x[0]+'\',this.value)" style="padding:6px;border:1px solid var(--line);border-radius:5px">';}).join('')+'</div>'+
      '<div style="margin-top:8px;font-size:.84rem"><b>مربوط بالمؤتمرات — Linked events:</b> '+(EVS.map(function(e){return '<label style="display:inline-flex;gap:5px;align-items:center;margin:2px 12px 2px 0;'+(EV&&e.id===EV.id?'font-weight:700;':'')+'"><input type="checkbox" '+(ids.indexOf(e.id)>-1?'checked ':'')+'onchange="payLink('+i+',\''+e.id+'\',this.checked)">'+payTitle(e)+'</label>';}).join('')||'—')+(ids.length?'':' <span style="color:#B33">(مش مربوط بأي مؤتمر — not shown anywhere)</span>')+'</div></div>';}).join('')||'<div style="color:var(--ink-soft);font-size:.85rem">No payment accounts yet - لسه مفيش حسابات دفع</div>';
}
async function payWrite(i,patch){var m=PAYM[i];if(!m)return;var r=await sb.from('reg_payment_accounts').update(patch).eq('id',m.id);if(r.error){msg(r.error.message,true);await payLoad();return false;}Object.assign(m,patch);msg('تم الحفظ تلقائياً');return true;}
window.payAdd=async function(t){var r=await sb.from('reg_payment_accounts').insert({type:t,data:{},active:true,event_ids:EV?[EV.id]:[],sort_order:PAYM.length}).select().single();if(r.error)return msg(r.error.message,true);PAYM.push(r.data);payUI();};
window.payEdit=async function(i,k,v){var d=Object.assign({},PAYM[i].data||{});d[k]=String(v).trim();if(await payWrite(i,{data:d}))payUI();};
window.payActive=function(i,on){payWrite(i,{active:!!on}).then(payUI);};
window.payLink=function(i,eid,on){var a=(PAYM[i].event_ids||[]).slice(),ix=a.indexOf(eid);if(on&&ix<0)a.push(eid);if(!on&&ix>-1)a.splice(ix,1);payWrite(i,{event_ids:a}).then(payUI);};
window.payDel=async function(i){if(!confirm('Remove this payment account from ALL events?'))return;var r=await sb.from('reg_payment_accounts').delete().eq('id',PAYM[i].id);if(r.error)return msg(r.error.message,true);PAYM.splice(i,1);payUI();};
window.payMove=async function(i,d){var j=i+d;if(j<0||j>=PAYM.length)return;var a=PAYM[i],b=PAYM[j];await sb.from('reg_payment_accounts').update({sort_order:j}).eq('id',a.id);await sb.from('reg_payment_accounts').update({sort_order:i}).eq('id',b.id);a.sort_order=j;b.sort_order=i;PAYM[i]=b;PAYM[j]=a;payUI();};
/* ---- giveaways & meals (items) ---- */
var ITEMS=[];
var ISUGG=[['شنطة الهدايا','Gift bag'],['كوفي بريك','Coffee break'],['كارت الفطار','Breakfast card'],['كارت الغدا','Lunch card'],['كارت العشا','Dinner card'],['شهادة ورقية','Printed certificate']];
function itemsOn(){return !!(EV&&EV.items_enabled&&ITEMS.length);}
function itemName(i){return i.ar||i.en||i.key;}
function itemIncluded(x,it){return !it.pkgs||it.pkgs.indexOf(x.package_id)>-1;}
var itTm=null;function itemSave(){clearTimeout(itTm);itTm=setTimeout(function(){rgSave(true);},500);}
function itemsUI(){
  var box=$('rg-items');if(!box)return;
  box.innerHTML=ITEMS.map(function(it,i){return '<div style="border:1px solid var(--line);border-radius:8px;padding:8px;margin:6px 0"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center"><input value="'+h(it.ar)+'" placeholder="عربي" onchange="itemEdit('+i+',\'ar\',this.value)" style="padding:6px;border:1px solid var(--line);border-radius:5px;width:190px"><input dir="ltr" value="'+h(it.en)+'" placeholder="English" onchange="itemEdit('+i+',\'en\',this.value)" style="padding:6px;border:1px solid var(--line);border-radius:5px;width:190px"><button class="mini-btn" type="button" onclick="itemDel('+i+')">Remove</button></div>'+
    '<div style="margin-top:6px;font-size:.82rem">الباقات اللي فيها البند ده — Included in: '+(PKS.length?PKS.map(function(p){return '<label style="display:inline-flex;gap:4px;align-items:center;margin:0 10px 0 0"><input type="checkbox" '+((!it.pkgs||it.pkgs.indexOf(p.id)>-1)?'checked ':'')+'onchange="itemPkg('+i+',\''+p.id+'\',this.checked)">'+h(p.name_en||p.name_ar)+'</label>';}).join(''):'<i>(no packages yet)</i>')+'</div></div>';}).join('');
  var have=ITEMS.map(function(i){return (i.en||'').toLowerCase()+'|'+(i.ar||'');});
  $('rg-item-sugg').innerHTML=ISUGG.filter(function(s){return have.indexOf(s[1].toLowerCase()+'|'+s[0])<0&&!ITEMS.some(function(i){return i.ar===s[0];});}).map(function(s){return '<button class="mini-btn" type="button" onclick="itemAdd(\''+s[0]+'\',\''+s[1]+'\')">+ '+s[0]+'</button>';}).join(' ');
}
window.itemsToggle=function(){EV.items_enabled=$('rg-items_enabled').checked;itemSave();renderRegs();renderArrivals();};
window.itemAdd=function(ar,en){ar=String(ar||'').trim();en=String(en||'').trim();if(!ar&&!en)return;ITEMS.push({key:'i'+Date.now().toString(36)+Math.floor(Math.random()*99),ar:ar,en:en,pkgs:null});itemsUI();itemSave();};
window.itemAddNew=function(){itemAdd($('rg-item-ar').value,$('rg-item-en').value);$('rg-item-ar').value='';$('rg-item-en').value='';};
window.itemEdit=function(i,k,v){ITEMS[i][k]=String(v).trim();itemsUI();itemSave();};
window.itemDel=function(i){if(!confirm('Remove "'+itemName(ITEMS[i])+'"? Already-recorded handovers stay in the data.'))return;ITEMS.splice(i,1);itemsUI();itemSave();};
window.itemPkg=function(i,pid,on){var it=ITEMS[i],all=PKS.map(function(p){return p.id;});var cur=it.pkgs?it.pkgs.slice():all.slice();var ix=cur.indexOf(pid);if(on&&ix<0)cur.push(pid);if(!on&&ix>-1)cur.splice(ix,1);it.pkgs=(cur.length===all.length)?null:cur;itemSave();};
function itemChips(x){
  if(!itemsOn())return '';
  var rec=x.items_received||{};
  return ITEMS.map(function(it){var got=rec[it.key],inc=itemIncluded(x,it);
    var tip=(got?'استلم: '+new Date(got.at).toLocaleString()+(got.by?' — '+got.by:''):'لم يستلم بعد')+(inc?'':' — ⚠ الباقة دي مفيهاش البند ده');
    return '<button type="button" class="itm'+(got?' got':'')+(inc?'':' warn')+'" title="'+h(tip)+'" '+(window.CAN_HANDOUT?'':' disabled')+' onclick="itemToggle(\''+x.id+'\',\''+it.key+'\')">'+(got?'✓ ':'✗ ')+(inc?'':'⚠ ')+'استلم '+h(itemName(it))+'</button>';}).join('');}
window.itemToggle=async function(id,key){
  if(!window.CAN_HANDOUT)return msg('مفيش عندك صلاحية تسليم الهدايا — No handout permission',true);
  var x=REGS.filter(function(r){return r.id===id;})[0],it=ITEMS.filter(function(i){return i.key===key;})[0];if(!x||!it)return;
  var got=!!(x.items_received&&x.items_received[key]);
  if(!got&&!itemIncluded(x,it)&&!confirm('⚠ تحذير!\nالباقة ('+pname(x.package_id)+') مفيهاش "'+itemName(it)+'".\nتسلّمه برضه؟\n\nThis package does not include it. Hand over anyway?'))return;
  var r=await sb.rpc('toggle_reg_item',{p_reg:id,p_key:key,p_on:!got,p_by:window.STAFF_NAME||''});
  if(r.error)return msg(r.error.message,true);
  x.items_received=r.data||{};msg((got?'اتلغى: ':'تم: ')+x.name+' — '+itemName(it));renderRegs();renderArrivals();};
/* ---- arrivals (scanned at the door) ---- */
var ARRC={},ARRT={};
function waiting(){return REGS.filter(function(x){return x.arrived_at&&x.status!=='attended'&&x.status!=='cancelled';}).sort(function(a,b){return new Date(a.arrived_at)-new Date(b.arrived_at);});}
function arrAgo(t){var m=Math.max(0,Math.round((Date.now()-new Date(t))/60000));return m<1?'الآن':m+' min';}
function renderArrivals(){
  var box=$('rg-arr-list');if(!box)return;
  var L=waiting();$('rg-arr-n').textContent=L.length||'';$('rg-arr-n').style.display=L.length?'inline-block':'none';
  if(!L.length){box.innerHTML='<div style="color:var(--ink-soft);font-size:.85rem">مفيش حد مستني — No one waiting</div>';return;}
  box.innerHTML=L.map(function(x){
    var ch=ARRC[x.id]!==undefined?ARRC[x.id]:((x.door_set||(x.category&&x.category!=='Delegate'))?x.category:'');var tt=ARRT[x.id]!==undefined?ARRT[x.id]:(x.title||'');
    var opts='<option value="">— اختر التصنيف / Choose —</option>'+catList().map(function(c){return '<option value="'+h(c.label)+'"'+(c.label===ch?' selected':'')+'>'+h(c.label)+'</option>';}).join('');
    return '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;border:1px solid var(--line);border-radius:8px;padding:8px 10px;background:#fff">'+
      '<div style="flex:1;min-width:160px"><b>'+h(fullName(x))+'</b>'+(x.payment_status==='unpaid'?' <span style="color:#C0392B;font-weight:700">UNPAID</span>':'')+'<div style="font-size:.75rem;color:var(--ink-soft)">'+h(pname(x.package_id))+' · '+arrAgo(x.arrived_at)+(x.arrived_by?' · '+h(x.arrived_by):'')+'</div>'+(x.door_set?'<div style="font-size:.78rem;color:#16803c;font-weight:700">✔ اختاره موظف الباب: '+h([x.title,x.category].filter(Boolean).join(' · '))+'</div>':'')+(itemsOn()?'<div style="margin-top:4px">'+itemChips(x)+'</div>':'')+'</div>'+
      '<select id="arr-t-'+x.id+'" onchange="ARRT[\''+x.id+'\']=this.value" style="padding:6px;border-radius:6px;border:1px solid var(--line)">'+['','Dr.','Prof.','Mr.','Ms.','Mrs.'].map(function(t){return '<option value="'+t+'"'+(t===tt?' selected':'')+'>'+(t||'— لقب —')+'</option>';}).join('')+'</select>'+
      '<select id="arr-c-'+x.id+'" onchange="arrChoose(\''+x.id+'\',this)" style="padding:6px;border-radius:6px;border:1px solid var(--line);'+(ch?'background:'+catColor(ch)+';color:#fff;font-weight:700':'')+'">'+opts+'</select>'+
      '<button class="mini-btn primary" onclick="arrPrint(\''+x.id+'\')">اطبع Print</button>'+
      '<button class="mini-btn" onclick="arrDone(\''+x.id+'\')">بدون طباعة</button></div>';}).join('');
}
window.arrChoose=function(id,el){ARRC[id]=el.value;el.style.background=el.value?catColor(el.value):'';el.style.color=el.value?'#fff':'';el.style.fontWeight=el.value?'700':'';};
async function arrFinish(id,print){
  var x=REGS.filter(function(r){return r.id===id;})[0];if(!x)return;
  var sel=($('arr-c-'+id)||{}).value||'';
  if(!sel&&print&&!confirm('⚠ لم تختر التصنيف!\nهيتطبع النيم تاج بتصنيف "Delegate".\n\nNo category chosen — the tag will print as "Delegate". Continue?'))return;
  var cat=sel||x.category||'Delegate';
  var tsel=$('arr-t-'+id),ttl=tsel?tsel.value:(x.title||'');
  var u=await sb.from('reg_registrations').update({category:cat,title:ttl,status:'attended',attended_at:new Date().toISOString()}).eq('id',id);
  if(u.error)return msg(u.error.message,true);
  x.category=cat;x.title=ttl;x.status='attended';delete ARRC[id];delete ARRT[id];
  if(print&&printBadges([x])){await sb.from('reg_registrations').update({tag_printed_at:new Date().toISOString(),tag_printed_by:window.STAFF_NAME||''}).eq('id',id);}
  msg('تم: '+x.name+' — '+cat);await loadRegs();
}
window.arrPrint=function(id){return arrFinish(id,true);};
window.arrDone=function(id){return arrFinish(id,false);};
var arrSig='';
setInterval(async function(){
  if(!EV||document.hidden||!$('rg-arr-list'))return;
  var r=await sb.from('reg_registrations').select('id').eq('event_id',EV.id).not('arrived_at','is',null).neq('status','attended').neq('status','cancelled');
  if(r.error)return;var sig=(r.data||[]).map(function(x){return x.id;}).sort().join(',');
  var cur=waiting().map(function(x){return x.id;}).sort().join(',');
  if(sig!==cur&&!(document.activeElement&&document.activeElement.id&&/^arr-[ct]-/.test(document.activeElement.id)))loadRegs();
  else renderAgoOnly();
},3000);
function renderAgoOnly(){}
var tm=null;
function autosave(e){
  var t=e.target;if(!t.closest)return;
  var pk=t.closest('.rg-pk');
  if(pk){clearTimeout(tm);tm=setTimeout(function(){rgSavePkg(pk.dataset.id,true);},400);return;}
  if(t.closest('#rg-main')&&/^rg-/.test(t.id||'')&&!/^rg-(f-|ci-|link|w-)/.test(t.id)||t.closest('.rg-ff')){clearTimeout(tm);tm=setTimeout(function(){rgSave(true);},400);}
}
$('rg-main').addEventListener('change',autosave);
$('rg-select').onchange=pick;
['rg-f-status','rg-f-pkg'].forEach(function(i){$(i).onchange=renderRegs;});$('rg-f-q').oninput=renderRegs;
// checkSession() runs before this file loads, so load now if already signed in
if(document.getElementById('dashboard').style.display!=='none')window.loadRegAdmin();
})();
