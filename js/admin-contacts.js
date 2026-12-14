/* Contacts (doctors database), import with column mapping, invitations */
(function(){
var sb=window.getSupabaseClient();
function $(i){return document.getElementById(i);}
function h(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function say(t,bad,persist){var e=$('ct-msg');if(!e)return;e.style.color=bad?'#C0392B':(persist?'#B77900':'#1a8f55');e.textContent=t;if(!bad&&!persist)setTimeout(function(){e.textContent='';},4000);}
var FIELDS=[['name','Name - الاسم'],['first','First name'],['last','Last name'],['title','Title - اللقب'],['email','Email - الإيميل'],['phone','Phone - التليفون'],['country','Country - الدولة'],['organization','Organization - الجهة'],['notes','Notes - ملاحظات'],['category','Category - التصنيف'],['extra','Keep as extra data'],['skip','Ignore this column']];
var SYN={name:['name','full name','fullname','doctor','doctor name','dr name','الاسم','اسم','الاسم بالكامل','الاسم الكامل','اسم الدكتور'],first:['first name','firstname','first','given name','الاسم الاول','الاسم الأول'],last:['last name','lastname','last','surname','family name','العائلة','اسم العائلة','الاسم الاخير','اللقب العائلي'],title:['title','prefix','degree','لقب','اللقب','الدرجة'],email:['email','e-mail','e mail','mail','email address','الايميل','الإيميل','البريد','البريد الالكتروني','البريد الإلكتروني','ايميل','إيميل'],phone:['phone','mobile','tel','telephone','whatsapp','phone number','mobile number','cell','موبايل','الموبايل','تليفون','التليفون','رقم','هاتف','الهاتف','جوال','رقم الموبايل','رقم الهاتف','رقم التليفون','واتساب'],country:['country','nation','nationality','الدولة','البلد','دولة','بلد'],organization:['organization','organisation','hospital','company','institution','affiliation','workplace','university','الجهة','المستشفى','جهة العمل','الشركة','الجامعة','مكان العمل'],category:['category','attendee category','type','attendee type','registration type','role','التصنيف','الصفة','النوع','الفئة'],notes:['notes','note','comments','comment','remarks','ملاحظات','ملاحظة']};
function norm(s){return String(s||'').toLowerCase().replace(/[ً-ٟ_\-\.:]/g,' ').replace(/\s+/g,' ').trim();}
var ROWS=[],HEAD=[],CT=[],EDITING=null,SEL={};
function detect(head,rows){
  var used={},map=[];
  head.forEach(function(hd,i){var n=norm(hd),f=null;Object.keys(SYN).forEach(function(k){if(!f&&SYN[k].some(function(s){return norm(s)===n;}))f=k;});
    if(!f){Object.keys(SYN).forEach(function(k){if(!f&&SYN[k].some(function(s){s=norm(s);return s.length>3&&n.indexOf(s)>-1;}))f=k;});}
    map[i]=f&&!(used[f]&&f!=='extra')?f:null;if(map[i])used[map[i]]=1;});
  head.forEach(function(hd,i){if(map[i])return;
    var vals=rows.slice(0,30).map(function(r){return String(r[i]==null?'':r[i]).trim();}).filter(Boolean);if(!vals.length){map[i]='skip';return;}
    var em=vals.filter(function(v){return /^\S+@\S+\.\S+$/.test(v);}).length/vals.length,ph=vals.filter(function(v){return /^[+\d][\d\s()\-]{6,}$/.test(v);}).length/vals.length;
    if(em>.6&&!used.email){map[i]='email';used.email=1;}else if(ph>.6&&!used.phone){map[i]='phone';used.phone=1;}else map[i]='extra';});
  return map;
}
function arrayBufferToBase64(buf){
  var bytes=new Uint8Array(buf),chunk=0x8000,parts=[];
  for(var i=0;i<bytes.length;i+=chunk)parts.push(String.fromCharCode.apply(null,bytes.subarray(i,i+chunk)));
  return btoa(parts.join(''));
}
function finishMap(){
  var map=detect(HEAD,ROWS);
  $('ct-map').innerHTML='<div style="margin:8px 0"><b>'+ROWS.length+' rows found.</b> الخانات اتعرفت تلقائي. راجع الربط وغيّره من القائمة لو في غلط، وبعدين اضغط Import.</div><div style="overflow-x:auto"><table class="admin-table"><thead><tr><th>Column in your file</th><th>Example</th><th>Goes to (our field)</th></tr></thead><tbody>'+
    HEAD.map(function(hd,i){var ex=ROWS.slice(0,3).map(function(r){return String(r[i]==null?'':r[i]);}).filter(Boolean).join(' | ');return '<tr><td><b>'+h(hd)+'</b></td><td style="font-size:.8rem;color:var(--ink-soft);max-width:280px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">'+h(ex)+'</td><td><select data-col="'+i+'" style="padding:5px;border:1px solid var(--line);border-radius:5px">'+FIELDS.map(function(o){return '<option value="'+o[0]+'"'+(map[i]===o[0]?' selected':'')+'>'+o[1]+'</option>';}).join('')+'</select></td></tr>';}).join('')+
    '</tbody></table></div><div style="margin-top:8px"><button class="mini-btn primary" onclick="ctImport()">Import '+ROWS.length+' rows</button> <button class="mini-btn" onclick="ctCancelImport()">Cancel</button></div>';
}
window.ctFile=async function(inp){
  var f=inp.files[0];if(!f)return;
  var isImg=/^image\//.test(f.type)||/\.(jpe?g|jpg|png|webp|heic|heif)$/i.test(f.name);
  var isPdf=f.type==='application/pdf'||/\.pdf$/i.test(f.name);
  if(isImg||isPdf){
    if(f.size>15*1024*1024)return say('الملف كبير جدًا (الحد الأقصى 15 ميجا) - File too large (max 15MB)',true);
    $('ct-map').innerHTML='';
    inp.disabled=true;
    say('🔄 بيستخرج البيانات بالذكاء الاصطناعي... قد ياخد شوية وقت - Extracting data with AI, this can take a moment...',false,true);
    try{
      var buf=await f.arrayBuffer();
      var b64=arrayBufferToBase64(buf);
      var mime=isPdf?'application/pdf':(/^image\//.test(f.type)?f.type:'image/jpeg');
      var r=await sb.functions.invoke('import-ocr',{body:{mime:mime,data:b64}});
      if(r.error){say('❌ فشل الاستخراج - Extraction failed: '+(r.error.message||String(r.error)),true);return;}
      var out=r.data||{};
      if(out.error){say('❌ فشل الاستخراج - Extraction failed: '+out.error+(out.detail?(' - '+out.detail):''),true);return;}
      if(!out.headers||!out.headers.length){say('❌ فشل الاستخراج - مقدرش يقرا بيانات من الملف ده - Extraction failed: could not read any data from this file',true);return;}
      HEAD=out.headers.map(function(x,i){return String(x||'').trim()||('Column '+(i+1));});
      ROWS=(out.rows||[]).map(function(row){while(row.length<HEAD.length)row.push('');return row;});
      if(!ROWS.length)return say('❌ فشل الاستخراج - الملف مكنش فيه صفوف بيانات - Extraction failed: the file had no data rows',true);
      say('✅ تم الاستخراج - '+ROWS.length+' rows read by AI, review them below - Extraction done',false,true);
      finishMap();
    }catch(e){say('❌ فشل الاستخراج - Extraction failed: '+(e.message||String(e)),true);}
    finally{inp.disabled=false;}
    return;
  }
  try{var wb;if(/\.csv$/i.test(f.name))wb=XLSX.read(await f.text(),{type:'string'});else wb=XLSX.read(await f.arrayBuffer(),{type:'array'});
    var data=XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]],{header:1,defval:'',raw:false});
    data=data.filter(function(r){return r.some(function(c){return String(c).trim()!=='';});});
    if(data.length<2)return say('The file has no data rows',true);
    HEAD=data[0].map(function(x,i){return String(x||'').trim()||('Column '+(i+1));});ROWS=data.slice(1);
    finishMap();
  }catch(e){say(e.message||String(e),true);}
};
window.ctCancelImport=function(){$('ct-map').innerHTML='';$('ct-file').value='';ROWS=[];};
function cleanPhone(v){v=String(v||'').trim();if(!v)return '';var d=v.replace(/\D/g,'');if(/^1\d{9}$/.test(d)&&v.replace(/[\s\-]/g,'')===d)return '0'+d;return v.replace(/\s+/g,' ');}
window.ctImport=async function(){
  var map={};document.querySelectorAll('#ct-map select[data-col]').forEach(function(s){map[s.getAttribute('data-col')]=s.value;});
  var existingEmails={},existingPhones={};CT.forEach(function(c){if(c.email)existingEmails[c.email.toLowerCase()]=c.id;var p=c.phone?c.phone.replace(/\D/g,'').slice(-10):'';if(p)existingPhones[p]=c.id;});
  var seenEmails={},seenPhones={},touched={},out=[],dup=0,bad=0;
  ROWS.forEach(function(r){
    var o={name:'',title:'',email:'',phone:'',country:'',organization:'',notes:'',data:{},source:'import'},first='',last='';
    HEAD.forEach(function(hd,i){var v=String(r[i]==null?'':r[i]).trim();if(!v)return;var f=map[i];
      if(f==='first')first=v;else if(f==='last')last=v;else if(f==='extra')o.data[hd]=v;else if(f==='category')o.data.category=v;else if(f&&f!=='skip')o[f]=o[f]?o[f]+' '+v:v;});
    if(!o.name)o.name=(first+' '+last).trim();
    o.phone=cleanPhone(o.phone);o.email=o.email.toLowerCase().replace(/\s/g,'');
    if(o.country){var nz=window.countryNormalize(o.country);o.country=nz.value;}
    if(!o.name&&!o.email&&!o.phone){bad++;return;}
    var pk=o.phone?o.phone.replace(/\D/g,'').slice(-10):'';
    var exId=(o.email&&existingEmails[o.email])||(!o.email&&pk&&existingPhones[pk]);
    if(exId){dup++;touched[exId]=1;return;}
    var seenBefore=(o.email&&seenEmails[o.email])||(!o.email&&pk&&seenPhones[pk]);
    if(seenBefore){dup++;return;}
    if(o.email)seenEmails[o.email]=1;if(pk)seenPhones[pk]=1;out.push(o);});
  var touchedIds=Object.keys(touched);
  if(!out.length&&!touchedIds.length)return say('Nothing new to import ('+dup+' duplicates, '+bad+' empty rows)',true);
  for(var i=0;i<out.length;i+=200){var r=await sb.from('reg_contacts').insert(out.slice(i,i+200));if(r.error)return say(r.error.message,true);}
  if(touchedIds.length){var now=new Date().toISOString();for(var j=0;j<touchedIds.length;j+=200){var r2=await sb.from('reg_contacts').update({last_seen_at:now}).in('id',touchedIds.slice(j,j+200));if(r2.error)return say(r2.error.message,true);}}
  say('Imported '+out.length+' new, touched '+touchedIds.length+' existing - استورد '+out.length+' جديد ولمس '+touchedIds.length+' موجود'+(bad?' ('+bad+' empty skipped)':''));ctCancelImport();ctLoad();
};
window.ctAdd=async function(){
  var o={};['name','title','email','phone','country','organization','notes'].forEach(function(k){o[k]=$('ct-n-'+k).value.trim();});
  if(!o.name&&!o.email&&!o.phone)return say('Enter at least a name, email or phone',true);
  if(o.country)o.country=window.countryNormalize(o.country).value;o.email=o.email.toLowerCase();o.phone=cleanPhone(o.phone);o.source='manual';
  var r=await sb.from('reg_contacts').insert(o);if(r.error)return say(r.error.message,true);
  ['name','title','email','phone','country','organization','notes'].forEach(function(k){$('ct-n-'+k).value='';});say('Added - تمت الإضافة');ctLoad();
};
window.ctLoad=async function(){
  var all=[],from=0;
  while(true){var r=await sb.from('reg_contacts').select('*').order('last_seen_at',{ascending:false}).range(from,from+999);if(r.error){say(r.error.message,true);break;}all=all.concat(r.data||[]);if(!r.data||r.data.length<1000)break;from+=1000;}
  CT=all;var cs={};CT.forEach(function(c){if(c.country)cs[c.country]=1;});
  var cur=$('ct-f-country').value;$('ct-f-country').innerHTML='<option value="">All countries</option>'+Object.keys(cs).sort().map(function(c){return '<option>'+h(c)+'</option>';}).join('');$('ct-f-country').value=cur;
  ctRender();
};
function link(){return $('ct-link').value.trim();}
function regEmails(){var R=window._rg?window._rg.regs():[],m={},p={};R.forEach(function(x){if(x.status==='cancelled')return;if(x.email)m[x.email.toLowerCase()]=1;if(x.phone)p[x.phone.replace(/\D/g,'').slice(-10)]=1;});return {m:m,p:p};}
function localDateStr(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');}
function filt(){
  var q=($('ct-f-q').value||'').toLowerCase(),c=$('ct-f-country').value,mode=$('ct-f-mode').value,re=regEmails();
  var dateV=$('ct-f-date')?$('ct-f-date').value:'';
  return CT.filter(function(x){
    if(c&&x.country!==c)return false;
    if(q&&(x.name+' '+x.email+' '+x.phone+' '+x.organization+' '+x.country).toLowerCase().indexOf(q)<0)return false;
    var reg=(x.email&&re.m[x.email.toLowerCase()])||(x.phone&&re.p[x.phone.replace(/\D/g,'').slice(-10)]);
    if(mode==='notreg'&&reg)return false;if(mode==='reg'&&!reg)return false;
    if(dateV){var d=x.last_seen_at?localDateStr(new Date(x.last_seen_at)):'';if(d!==dateV)return false;}
    return true;});
}
window.ctFilterToday=function(){$('ct-f-date').value=localDateStr(new Date());ctRender();};
window.ctClearDates=function(){$('ct-f-date').value='';ctRender();};
function fullName(x){return window._rg&&window._rg.fullName?window._rg.fullName(x):(x.title?x.title+' '+x.name:x.name);}
function msgFor(x){var nm=fullName(x).trim();return $('ct-body').value.split('{name}').join(nm).split('{link}').join(link());}
function waNum(p){var d=String(p||'').replace(/\D/g,'');if(!d)return '';if(d.indexOf('00')===0)d=d.slice(2);else if(/^01\d{9}$/.test(d))d='2'+d;return d;}
window.ctRender=function(){
  var pk=(window._rg&&window._rg.pks())||[],ps=$('ct-pkg');if(ps&&ps.options.length!==Math.max(1,pk.length)){var cv=ps.value;ps.innerHTML=pk.map(function(p){return '<option value="'+p.id+'">'+h(p.name_en||p.name_ar)+'</option>';}).join('')||'<option value="">No packages</option>';if(cv)ps.value=cv;}
  var L=filt();$('ct-count').textContent=L.length+' of '+CT.length+' contacts';
  $('ct-tbody').innerHTML=L.slice(0,200).map(function(x){var id="'"+x.id+"'";
    function inp(k,w){return '<input type="text" value="'+h(x[k])+'" onchange="ctSet('+id+',\''+k+'\',this.value)" style="width:'+w+';padding:4px;border:1px solid var(--line);border-radius:4px;font-size:.8rem">';}
    var wa=waNum(x.phone);
    return '<tr><td><input type="checkbox" '+(SEL[x.id]?'checked ':'')+'onchange="ctSel(\''+x.id+'\',this.checked)"></td><td><div style="display:flex;gap:4px"><span style="flex:0 0 34%">'+inp('title','100%')+'</span><span style="flex:1;min-width:0">'+inp('name','100%')+'</span></div></td><td dir="ltr">'+inp('email','100%')+'</td><td dir="ltr">'+inp('phone','100%')+'</td><td>'+inp('country','100%')+'</td><td>'+inp('organization','100%')+'</td><td style="font-size:.78rem;color:var(--ink-soft);white-space:nowrap">'+h(x.last_seen_at?localDateStr(new Date(x.last_seen_at)):'')+'</td><td class="act">'+(wa?'<a class="mini-btn" target="_blank" rel="noopener" href="https://wa.me/'+wa+'?text='+encodeURIComponent(msgFor(x))+'">WhatsApp</a> ':'')+(x.email?'<a class="mini-btn" href="mailto:'+encodeURIComponent(x.email).replace('%40','@')+'?subject='+encodeURIComponent($('ct-subject').value)+'&body='+encodeURIComponent(msgFor(x))+'">Email</a> ':'')+'<button class="mini-btn" onclick="ctDel('+id+')">Delete</button></td></tr>';}).join('')||'<tr><td colspan="8" style="color:var(--ink-soft)">No contacts</td></tr>';
  if(L.length>200)$('ct-count').textContent+=' (showing the first 200, use search or filters; Copy/Export use all '+L.length+')';
};
function selN(){var n=Object.keys(SEL).filter(function(k){return SEL[k];}).length;var e=$('ct-sel-n');if(e)e.textContent=n;}
window.ctSel=function(id,on){SEL[id]=on;selN();};
window.ctSelAll=function(on){filt().forEach(function(x){SEL[x.id]=on;});if($('ct-sel-head'))$('ct-sel-head').checked=on;selN();ctRender();};
function nk(n){return String(n||'').toLowerCase().replace(/\b(dr|prof|professor|eng|mr|mrs|ms)\b\.?/g,'').replace(/[^a-z\u0600-\u06ff ]/g,'').replace(/\s+/g,' ').trim();}
function keysOf(x){var k=[];if(x.email)k.push('e:'+x.email.toLowerCase().trim());var p=String(x.phone||'').replace(/\D/g,'');if(p.length>=8)k.push('p:'+p.slice(-10));var n=nk(x.name);if(n.split(' ').length>=2)k.push('n:'+n);return k;}
function regRow(c,pkg,status){
  var parts=String(c.name||'').trim().split(/\s+/),first=parts.shift()||'',last=parts.join(' ');
  var code=Array.prototype.map.call(crypto.getRandomValues(new Uint8Array(4)),function(b){return ('0'+b.toString(16)).slice(-2);}).join('').toUpperCase();
  var price=Number((window._rg.pks().filter(function(p){return p.id===pkg;})[0]||{}).price||0);
  var cl=(window._rg.cats?window._rg.cats():[]).map(function(x){return x.label;}),cw=String((c.data&&c.data.category)||'').trim().toLowerCase(),cat=cl.filter(function(l){return l.toLowerCase()===cw;})[0]||'Delegate';
  var o={event_id:window._rg.ev().id,package_id:pkg,category:cat,code:code,name:c.name||c.email||c.phone,title:c.title||'',email:c.email||'',phone:c.phone||'',
    data:{first_name:first,last_name:last,title:c.title||'',phone:c.phone||'',country:c.country||'',organization:c.organization||''},status:status,source:'invited',payment_status:price>0?'unpaid':'free'};
  if(status==='attended')o.attended_at=new Date().toISOString();return o;}
async function insertContacts(list,pkg,status){
  var rows=list.map(function(c){return regRow(c,pkg,status);});
  for(var i=0;i<rows.length;i+=100){var r=await sb.from('reg_registrations').insert(rows.slice(i,i+100));if(r.error){say(r.error.message,true);return false;}}
  return true;}
window.ctAddToReg=async function(){
  var EV=window._rg&&window._rg.ev();if(!EV)return say('Select an event first',true);
  var pkg=$('ct-pkg').value,st=$('ct-st').value;if(!pkg)return say('Choose a package first',true);
  var chosen=CT.filter(function(c){return SEL[c.id];});if(!chosen.length)return say('Select contacts first',true);
  var regs=window._rg.regs().filter(function(x){return x.status!=='cancelled';});
  var nodes=chosen.map(function(c){return {t:'c',c:c};}).concat(regs.map(function(r){return {t:'r',c:r};}));
  var par=nodes.map(function(_,i){return i;});function fd(i){while(par[i]!==i){par[i]=par[par[i]];i=par[i];}return i;}
  var idx={};nodes.forEach(function(n,i){keysOf(n.c).forEach(function(k){if(idx[k]!==undefined)par[fd(i)]=fd(idx[k]);else idx[k]=i;});});
  var groups={};nodes.forEach(function(n,i){var g=fd(i);(groups[g]=groups[g]||[]).push(n);});
  var clean=[],dups=[];Object.keys(groups).forEach(function(g){var m=groups[g],cs=m.filter(function(x){return x.t==='c';});if(!cs.length)return;if(m.length===1)clean.push(cs[0].c);else dups.push(m);});
  if(clean.length){if(!await insertContacts(clean,pkg,st))return;clean.forEach(function(c){delete SEL[c.id];});}
  dups.forEach(function(m){m.forEach(function(n){if(n.t==='c')delete SEL[n.c.id];});});
  window._rg.reload();selN();ctRender();
  say('Added '+clean.length+' - تمت إضافة '+clean.length+(dups.length?'. '+dups.length+' duplicate group(s) need your decision below':''));
  DUPS=dups;DUPCFG={pkg:pkg,st:st};renderDups();
};
var DUPS=[],DUPCFG={};
var DUP_FIELDS=['title','name','email','phone','country','organization'];
var DUP_FIELD_LABEL={title:'اللقب',name:'الاسم',email:'الإيميل',phone:'التليفون',country:'الدولة',organization:'الجهة'};
// per group: every entry (candidate or already-registered) gets its own radio so the
// admin picks which one survives as the single record; any field that actually
// differs between them gets its own mini merge-key, defaulting to the kept entry's
// value but independently choosable (e.g. keep the new phone with the old name).
function renderDups(){
  var el=$('ct-dups');if(!DUPS.length){el.innerHTML='';return;}
  el.innerHTML='<div style="background:#FFF4CC;border:1px solid #E6C200;border-radius:8px;padding:10px;margin-bottom:10px"><b>Duplicates - متكرر ('+DUPS.length+' groups)</b><div style="font-size:.82rem;margin:4px 0">نفس الاسم أو الرقم أو الإيميل. اختار جمب كل واحد مين السجل اللي هيفضل، وأي حقل مختلف بينهم (زي رقم التليفون أو الاسم) هتلاقي تحته اختيار منفصل تحدد فيه القيمة الصح. بعدين دوس دمج - الباقي يتمسح لوحده من قاعدة الدكاتره.</div>'+
   DUPS.map(function(m,gi){
     var rIdx=-1;m.forEach(function(n,i){if(n.t==='r')rIdx=i;});
     var keepDefault=rIdx>=0?rIdx:0;
     var rows=m.map(function(n,mi){var c=n.c;
       return '<label style="display:flex;gap:8px;align-items:center;padding:5px;border-radius:4px;'+(n.t==='r'?'background:#F0F6FF':'')+'">'+
         '<input type="radio" name="keep-'+gi+'" value="'+mi+'" '+(mi===keepDefault?'checked':'')+'>'+
         (n.t==='r'?'<b>Registered</b>':'<b>جديد - New</b>')+' — '+h(fullName(c))+' | '+h(c.email)+' | '+h(c.phone)+(c.country?' | '+h(c.country):'')+
         (n.t==='r'?' <span style="color:var(--ink-soft)">['+h(c.code)+']</span>':'')+
       '</label>';
     }).join('');
     var diffFields=DUP_FIELDS.filter(function(f){
       var vals=[];m.forEach(function(n){var v=(n.c[f]||'').toString().trim();if(v&&vals.indexOf(v)<0)vals.push(v);});
       return vals.length>1;
     });
     var fieldPickers=diffFields.length?('<div style="margin-top:6px;padding:8px;background:#fff;border:1px dashed #E6C200;border-radius:6px">'+
       '<b style="font-size:.8rem">الحقول المختلفة - اختار القيمة الصح:</b>'+
       diffFields.map(function(f){
         var opts=[];m.forEach(function(n){var v=(n.c[f]||'').toString().trim();if(v&&opts.indexOf(v)<0)opts.push(v);});
         var defV=(m[keepDefault].c[f]||'').toString().trim();if(opts.indexOf(defV)<0)defV=opts[0];
         return '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-top:4px;font-size:.84rem"><span style="min-width:62px">'+DUP_FIELD_LABEL[f]+':</span>'+
           opts.map(function(v){return '<label style="display:flex;gap:4px;align-items:center"><input type="radio" name="fld-'+gi+'-'+f+'" value="'+h(v)+'" '+(v===defV?'checked':'')+'> '+h(v)+'</label>';}).join('')+
         '</div>';
       }).join('')+'</div>'):'';
     return '<div data-grp="'+gi+'" style="border:1px solid #E6C200;border-radius:6px;background:#fff;padding:8px;margin-top:8px">'+rows+fieldPickers+
       '<div style="margin-top:8px"><button class="mini-btn primary" type="button" onclick="ctDupMerge('+gi+')">دمج - Merge</button> <button class="mini-btn" type="button" onclick="ctDupDismiss('+gi+')">تجاهل - Dismiss</button></div></div>';
   }).join('')+
   '<div style="margin-top:8px"><button class="mini-btn" type="button" onclick="DUPS=[];renderDups()">Dismiss all - تجاهل الكل</button></div></div>';
}
window.renderDups=renderDups;
window.ctDupDismiss=function(gi){DUPS.splice(gi,1);renderDups();};
window.ctDupMerge=async function(gi){
  var m=DUPS[gi];if(!m)return;
  var root=document.querySelector('#ct-dups [data-grp="'+gi+'"]');if(!root)return;
  var keepSel=root.querySelector('input[name="keep-'+gi+'"]:checked');
  var keepMi=keepSel?+keepSel.value:0,keepNode=m[keepMi];
  var merged={};DUP_FIELDS.forEach(function(f){var sel=root.querySelector('input[name="fld-'+gi+'-'+f+'"]:checked');merged[f]=sel?sel.value:(keepNode.c[f]||'');});
  var rNode=m.filter(function(n){return n.t==='r';})[0];
  var cNodes=m.filter(function(n){return n.t==='c';});
  if(!cNodes.length)return say('لا يوجد سجل جديد في المجموعة دي',true);
  if(!confirm((rNode?'دمج البيانات في التسجيل الموجود':'إضافة سجل واحد مدموج')+'، وحذف '+cNodes.length+' من قاعدة الدكاتره. متأكد؟'))return;
  if(rNode){
    var parts=String(merged.name||'').trim().split(/\s+/),first=parts.shift()||'',last=parts.join(' ');
    var upd={name:merged.name||rNode.c.name,title:merged.title||'',email:merged.email?merged.email.toLowerCase():'',phone:merged.phone||'',
      data:Object.assign({},rNode.c.data||{},{first_name:first,last_name:last,title:merged.title||'',phone:merged.phone||'',country:merged.country||'',organization:merged.organization||''})};
    var r=await sb.from('reg_registrations').update(upd).eq('id',rNode.c.id);
    if(r.error)return say(r.error.message,true);
  }else{
    var baseC=Object.assign({},keepNode.c,merged);
    if(!await insertContacts([baseC],DUPCFG.pkg,DUPCFG.st))return;
  }
  var del=await sb.from('reg_contacts').delete().in('id',cNodes.map(function(n){return n.c.id;}));
  if(del.error)return say(del.error.message,true);
  say('تم الدمج - Merged');DUPS.splice(gi,1);renderDups();window._rg.reload();ctLoad();
};
window.ctSet=async function(id,k,v){var o={};o[k]=k==='email'?v.trim().toLowerCase():k==='country'?(v?window.countryNormalize(v).value:''):v.trim();var r=await sb.from('reg_contacts').update(o).eq('id',id);if(r.error)say(r.error.message,true);else{var c=CT.filter(function(x){return x.id===id;})[0];if(c)c[k]=o[k];say('Saved');}};
window.ctDel=async function(id){if(!confirm('Delete this contact?'))return;var r=await sb.from('reg_contacts').delete().eq('id',id);if(r.error)return say(r.error.message,true);ctLoad();};
window.ctDelSelected=async function(){var ids=Object.keys(SEL).filter(function(k){return SEL[k];});if(!ids.length)return say('اختار جهة اتصال واحدة على الأقل - Select at least one contact first',true);
  if(!confirm('Delete '+ids.length+' selected contact(s) from the doctors database? This cannot be undone.'))return;
  var r=await sb.from('reg_contacts').delete().in('id',ids);if(r.error)return say(r.error.message,true);
  ids.forEach(function(id){delete SEL[id];});say('تم مسح '+ids.length+' - Deleted '+ids.length);selN();ctLoad();};
window.ctSetTitleSelected=async function(){var ids=Object.keys(SEL).filter(function(k){return SEL[k];});if(!ids.length)return say('اختار جهة اتصال واحدة على الأقل - Select at least one contact first',true);
  var v=$('ct-bulk-title').value;
  var r=await sb.from('reg_contacts').update({title:v}).in('id',ids);if(r.error)return say(r.error.message,true);
  say('تم تحديث التيتل لـ '+ids.length+' - Title set for '+ids.length);ctLoad();};
window.ctCopyEmails=function(){var e=filt().map(function(x){return x.email;}).filter(Boolean);if(!e.length)return say('No emails in this list',true);var t=e.join(', ');var ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();say('Copied '+e.length+' emails - paste them in BCC');};
window.ctExport=function(){var L=filt();var rows=L.map(function(x){return {Title:x.title,Name:x.name,Email:x.email,Phone:x.phone,Country:x.country,Organization:x.organization,Notes:x.notes,Message:msgFor(x)};});if(!rows.length)return say('Nothing to export',true);var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.json_to_sheet(rows),'Contacts');XLSX.writeFile(wb,'contacts-invitations.xlsx');};
window.ctTemplate=function(){var f=document.createElement('a');var wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet([['Title','Name','Email','Phone','Country','Organization','Category','Notes'],['Dr.','Ahmed Ali','ahmed@example.com','01012345678','Egypt','Cairo University','Faculty','']]),'Contacts');XLSX.writeFile(wb,'contacts-template.xlsx');};
window.ctSaveInvite=async function(){var EV=window._rg&&window._rg.ev();if(!EV)return say('Select an event first',true);var r=await sb.from('reg_events').update({invite_subject:$('ct-subject').value,invite_body:$('ct-body').value}).eq('id',EV.id);if(r.error)return say(r.error.message,true);EV.invite_subject=$('ct-subject').value;EV.invite_body=$('ct-body').value;say('Invitation saved for this event - تم حفظ الدعوة');};
window.ctPreview=function(){var x=filt()[0]||{name:'Ahmed Ali',title:'Dr.'};$('ct-preview').textContent=msgFor(x);};
function titleSuggestions(EV){
  return (window._rg&&window._rg.titleOpts?window._rg.titleOpts():[]).filter(Boolean);
}
window.ctInit=function(){
  var EV=window._rg&&window._rg.ev();if(!EV)return;
  $('ct-link').value=location.origin+'/event.html?e='+EV.slug;
  $('ct-subject').value=EV.invite_subject||('Invitation: '+(EV.title_en||EV.title_ar||''));
  $('ct-body').value=EV.invite_body||('Dear {name},\n\nWe would be delighted to invite you to '+(EV.title_en||EV.title_ar||'our conference')+'.\nPlease register using this link:\n{link}\n\nBest regards,\nIDEA-EG');
  var pk=window._rg.pks();$('ct-pkg').innerHTML=pk.map(function(p){return '<option value="'+p.id+'">'+h(p.name_en||p.name_ar)+'</option>';}).join('')||'<option value="">No packages</option>';
  var sugg=$('ct-bulk-title-sugg');if(sugg)sugg.innerHTML=titleSuggestions(EV).map(function(v){return '<option value="'+h(v)+'">';}).join('');
  ctRender();
};
var t=setInterval(function(){if($('ct-tbody')&&$('dashboard')&&$('dashboard').style.display!=='none'||($('ct-tbody')&&document.querySelector('#rg-main')&&document.querySelector('#rg-main').style.display!=='none')){clearInterval(t);ctLoad();ctInit();}},700);
var last=null;setInterval(function(){var EV=window._rg&&window._rg.ev();if(EV&&EV.id!==last){last=EV.id;ctInit();}},1000);
})();
