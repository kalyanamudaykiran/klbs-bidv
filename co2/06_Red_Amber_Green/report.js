/* KPI Lab report: screenshots upload and one-click PDF of Explore answers, Power BI results, reflections and screenshots. */
(function(){
'use strict';
var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
var recs={};
function rk(n){return 'kpilab.rec.l'+n}
function load(n){if(recs[n])return recs[n];var o={order:[],data:{}};try{var t=localStorage.getItem(rk(n));if(t)o=JSON.parse(t)}catch(e){}recs[n]=o;return o}
function rec(n,key,obj){var r=load(n);if(r.order.indexOf(key)<0)r.order.push(key);r.data[key]=obj;try{localStorage.setItem(rk(n),JSON.stringify(r))}catch(e){}}
/* ---------- text helpers for the PDF ---------- */
var REP=[['₹','Rs.'],['−','-'],['→','->'],['≥','>='],['≤','<='],['✓','correct'],['✗','not correct'],['≈','~'],['√','sqrt'],['≠','!='],['±','+/-'],[' ',' '],[' ',' '],[' ',' ']];
var CP={'€':0x80,'…':0x85,'‘':0x91,'’':0x92,'“':0x93,'”':0x94,'•':0x95,'–':0x96,'—':0x97};
function norm(s){s=String(s==null?'':s);REP.forEach(function(p){s=s.split(p[0]).join(p[1])});var o='';for(var i=0;i<s.length;i++){var c=s.charAt(i),k=s.charCodeAt(i);if(CP[c]){o+=String.fromCharCode(CP[c])}else if(k===10||(k>=32&&k<=255)){o+=c}else o+='?'}return o}
function pesc(s){return s.replace(/\\/g,'\\\\').replace(/\(/g,'\\(').replace(/\)/g,'\\)')}
function S(str){var b=new Uint8Array(str.length);for(var i=0;i<str.length;i++)b[i]=str.charCodeAt(i)&255;return b}
/* ---------- PDF builder ---------- */
function buildPDF(R){
  var W=595.28,H=841.89,M=42,CW=W-2*M,pages=[],P=null,y=0,imgs=[];
  var cx=document.createElement('canvas').getContext('2d');
  function meas(t,sz,b){cx.font=(b?'bold ':'')+sz+'px Helvetica, Arial, sans-serif';return cx.measureText(t).width*1.03}
  function newPage(){P={ops:[],im:[]};pages.push(P);y=M}
  function ensure(h){if(!P||y+h>H-M-14)newPage()}
  function wrap(t,sz,b,maxW){var out=[];norm(t).split('\n').forEach(function(par){var words=par.split(' '),line='';words.forEach(function(w){var tryl=line?line+' '+w:w;if(meas(tryl,sz,b)<=maxW||!line){line=tryl;while(meas(line,sz,b)>maxW&&line.length>1){var cut=line.length-1;while(cut>1&&meas(line.slice(0,cut),sz,b)>maxW)cut--;out.push(line.slice(0,cut));line=line.slice(cut)}}else{out.push(line);line=w}});out.push(line)});return out}
  function txt(t,o){o=o||{};var sz=o.size||10,b=!!o.bold,col=o.color||[0.1,0.14,0.12],x=M+(o.indent||0),lh=sz*1.38;
    wrap(t,sz,b,CW-(o.indent||0)).forEach(function(l){ensure(lh);P.ops.push('BT /F'+(b?2:1)+' '+sz+' Tf '+col.join(' ')+' rg '+x.toFixed(1)+' '+(H-y-sz).toFixed(1)+' Td ('+pesc(l)+') Tj ET');y+=lh});y+=(o.after==null?3:o.after)}
  function rect(x,yy,w,h,col){P.ops.push(col.join(' ')+' rg '+x.toFixed(1)+' '+(H-yy-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re f')}
  function rule(){ensure(8);P.ops.push('0.82 0.85 0.82 RG 0.6 w '+M+' '+(H-y-2).toFixed(1)+' m '+(W-M)+' '+(H-y-2).toFixed(1)+' l S');y+=8}
  function head(t){ensure(40);y+=8;rect(M,y,CW,20,[0.87,0.94,0.92]);P.ops.push('BT /F2 12 Tf 0.06 0.48 0.39 rg '+(M+6)+' '+(H-y-14).toFixed(1)+' Td ('+pesc(norm(t))+') Tj ET');y+=26}
  function image(im,cap){var w=CW,h=im.h*w/im.w,mh=H-2*M-60;if(h>mh){h=mh;w=im.w*h/im.h}
    wrap(cap,10,true,CW).forEach(function(l){ensure(14);P.ops.push('BT /F2 10 Tf 0.1 0.14 0.12 rg '+M+' '+(H-y-10).toFixed(1)+' Td ('+pesc(l)+') Tj ET');y+=14});
    ensure(h+10);var idx=imgs.indexOf(im);if(idx<0){imgs.push(im);idx=imgs.length-1}if(P.im.indexOf(idx)<0)P.im.push(idx);
    P.ops.push('q '+w.toFixed(1)+' 0 0 '+h.toFixed(1)+' '+M+' '+(H-y-h).toFixed(1)+' cm /Im'+idx+' Do Q');P.ops.push('0.8 0.83 0.8 RG 0.5 w '+M+' '+(H-y-h).toFixed(1)+' '+w.toFixed(1)+' '+h.toFixed(1)+' re S');y+=h+12}
  /* header */
  newPage();rect(0,0,W,76,[0.06,0.48,0.39]);
  P.ops.push('BT /F2 22 Tf 1 1 1 rg '+M+' '+(H-34)+' Td (KPI Lab) Tj ET');
  P.ops.push('BT /F1 12 Tf 1 1 1 rg '+M+' '+(H-56)+' Td ('+pesc(norm('Lesson '+R.num+': '+R.title.replace(/<[^>]*>/g,'')))+') Tj ET');y=92;
  txt('Name: '+(R.name||'(not entered)'),{size:11,bold:true,after:1});
  txt('Enrollment number: '+(R.roll||'(not entered)'),{size:11,bold:true,after:1});
  txt('Date: '+R.date,{size:10,after:1});
  txt(R.done?('Status: complete. Completion code: '+R.code):('Status: not yet complete ('+R.ok+' of '+R.n+' Power BI numbers correct)'),{size:10,bold:true,color:R.done?[0.1,0.5,0.25]:[0.75,0.2,0.2],after:6});
  /* explore */
  head('1. Explore: my answers');
  if(!R.explore.length)txt('No Explore answers were recorded yet.',{size:10});
  R.explore.forEach(function(e,i){
    txt((i+1)+'. '+e.q,{size:10,bold:true,after:1});
    if(e.a)txt('My answer: '+e.a,{size:10,indent:12,after:1});else if(!e.c)txt('My answer: (not answered)',{size:10,indent:12,after:1});
    if(e.c)txt('Result shown in the lesson: '+e.c,{size:10,indent:12,after:1});
    if(e.ok===true)txt('Result: correct',{size:10,indent:12,bold:true,color:[0.1,0.5,0.25],after:5});
    else if(e.ok===false)txt('Result: not correct',{size:10,indent:12,bold:true,color:[0.75,0.2,0.2],after:5});
    else y+=4});
  /* powerbi */
  head('2. Power BI results: score '+R.ok+' of '+R.n);
  R.items.forEach(function(it,i){txt((i+1)+'. '+it.label,{size:10,bold:true,after:1});txt('My answer: '+(it.ans===''||it.ans==null?'(blank)':it.ans)+'     '+(it.good?'Result: correct':'Result: not correct'),{size:10,indent:12,color:it.good?[0.1,0.5,0.25]:[0.75,0.2,0.2],after:5})});
  /* reflections */
  head('3. Reflections');
  R.reflect.forEach(function(r){txt(r.title,{size:10,bold:true,after:1});txt(r.text||'(blank)',{size:10,indent:12,after:6})});
  /* screenshots */
  head('4. Power BI screenshots');
  if(!R.shots.length)txt('No screenshots were attached.',{size:10});
  R.shots.forEach(function(s,i){image(s,'Screenshot '+(i+1)+'. '+s.cap)});
  /* footers */
  var total=pages.length;pages.forEach(function(pg,i){pg.ops.push('BT /F1 8 Tf 0.45 0.5 0.47 rg '+M+' 22 Td ('+pesc(norm('KPI Lab | Lesson '+R.num+' | '+(R.name||'')))+') Tj ET');pg.ops.push('BT /F1 8 Tf 0.45 0.5 0.47 rg '+(W-M-50)+' 22 Td (Page '+(i+1)+' of '+total+') Tj ET')});
  /* assemble */
  var out=[],pos=0,off=[];function put(b){if(typeof b==='string')b=S(b);out.push(b);pos+=b.length}
  var nIm=imgs.length,base=5+nIm,N=base+pages.length*2;
  put('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  function obj(id,body){off[id]=pos;put(id+' 0 obj\n');if(typeof body==='string')put(body);else body.forEach(put);put('\nendobj\n')}
  obj(1,'<< /Type /Catalog /Pages 2 0 R >>');
  obj(2,'<< /Type /Pages /Kids ['+pages.map(function(p,i){return (base+i*2+1)+' 0 R'}).join(' ')+'] /Count '+pages.length+' >>');
  obj(3,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  obj(4,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  imgs.forEach(function(im,i){obj(5+i,['<< /Type /XObject /Subtype /Image /Width '+im.w+' /Height '+im.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+im.bytes.length+' >>\nstream\n',im.bytes,'\nendstream'])});
  pages.forEach(function(pg,i){var c=S(pg.ops.join('\n'));var cid=base+i*2,pid=cid+1;
    obj(cid,['<< /Length '+c.length+' >>\nstream\n',c,'\nendstream']);
    obj(pid,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+W+' '+H+'] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << '+pg.im.map(function(k){return '/Im'+k+' '+(5+k)+' 0 R'}).join(' ')+' >> >> /Contents '+cid+' 0 R >>')});
  var xr=pos;put('xref\n0 '+N+'\n0000000000 65535 f \n');for(var i=1;i<N;i++)put(('0000000000'+off[i]).slice(-10)+' 00000 n \n');
  put('trailer\n<< /Size '+N+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF');
  return new Blob(out,{type:'application/pdf'});
}
/* ---------- screenshots ---------- */
function readImage(file){return new Promise(function(res,rej){var fr=new FileReader();fr.onerror=function(){rej(new Error('read'))};fr.onload=function(){var im=new Image();im.onerror=function(){rej(new Error('img'))};im.onload=function(){var mw=1500,s=Math.min(1,mw/im.width),w=Math.max(1,Math.round(im.width*s)),h=Math.max(1,Math.round(im.height*s)),c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,w,h);g.drawImage(im,0,0,w,h);var u=c.toDataURL('image/jpeg',0.85),b=atob(u.split(',')[1]),a=new Uint8Array(b.length);for(var i=0;i<b.length;i++)a[i]=b.charCodeAt(i);res({w:w,h:h,bytes:a,thumb:u})};im.src=fr.result};fr.readAsDataURL(file)})}
function sanitizeName(s){return (s||'student').replace(/[^A-Za-z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40)||'student'}
var dlP=null;
function getDl(){if(dlP)return dlP;try{dlP=(window.claude&&claude.use)?claude.use('downloads'):Promise.resolve(null)}catch(e){dlP=Promise.resolve(null)}return dlP}
function saveBlob(blob,fn){
  return Promise.race([getDl(),new Promise(function(r){setTimeout(function(){r('timeout')},4000)})]).then(function(dl){
    if(dl&&dl!=='timeout')return dl.save({filename:fn,data:blob}).then(function(){return 'saved'});
    if(window.claude&&dl==='timeout')throw {code:'unavailable'};
    var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=fn;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},2000);return 'saved'})}
/* ---------- explore capture ---------- */
function T(e){return e?e.textContent.replace(/\s+/g,' ').trim():''}
function lblOf(e){var l=e.closest('label');if(l){var c=l.cloneNode(true);$$('input,b,output',c).forEach(function(x){x.remove()});var t=T(c);if(t)return t}var sp=l&&l.querySelector('.row span');return sp?T(sp):''}
function collectExplore(cfg){
  var out=[],p=$('#explore');if(!p)return out;
  $$('.sec',p).forEach(function(sec){
    var h=T($('h2',sec)),k=T($('.kicker',sec)),q=(k&&/predict/i.test(k)?'Prediction. ':'')+(h||k||'Activity'),lines=[],fb=[];
    var radios={};$$('input[type=radio]',sec).forEach(function(r){if(r.checked){var g=r.name;radios[g]=1;var lg=r.closest('fieldset');var pre=lg&&$('legend',lg)?T($('legend',lg))+': ':'';lines.push(pre+T(r.closest('label')))}});
    $$('input[type=range]',sec).forEach(function(r){var lab=r.closest('label'),t=lab?T($('.row span',lab)):'';lines.push((t||'Slider')+': '+r.value)});
    $$('input[type=checkbox]',sec).forEach(function(c){if(c.checked)lines.push(T(c.closest('label'))||'Option on')});
    $$('textarea',sec).forEach(function(t){if(t.value.trim())lines.push(t.value.trim())});
    $$('#lockMsg,#sortScore,#revHead,#impactHead,#flagN',sec).forEach(function(f){if(T(f)&&!f.hidden)fb.push(T(f))});
    if(lines.length||fb.length)out.push({q:q,a:lines.join('\n'),c:fb.join(' | '),ok:null})});
  return out}
/* ---------- mount ---------- */
function mount(cfg){
  var box=document.createElement('div');box.className='sec';box.id='rptBox';
  var shots=(cfg.shots||[]).concat(['Extra screenshot (optional)','Extra screenshot (optional)']),slots=[];
  box.innerHTML='<style>.rp .shot{background:var(--card,#fff);border:1px solid var(--line,#d9ddd5);border-radius:8px;padding:10px 12px;margin:8px 0}.rp .shot p{margin:0 0 6px}.rp .shot img{max-width:220px;max-height:130px;border:1px solid var(--line,#d9ddd5);border-radius:4px;display:block;margin-top:8px}.rp .rm{margin-left:8px;border:1px solid var(--line,#d9ddd5);background:transparent;border-radius:6px;padding:2px 8px;cursor:pointer;color:inherit}.rp input[type=text]{border:1px solid var(--line,#d9ddd5);border-radius:6px;padding:8px 10px;background:var(--paper,#fff);width:100%;max-width:360px}.rp .pbtn{margin-top:12px}</style><div class="rp"><span class="kicker">Submit your work</span><h2>Save your answers as a PDF</h2><p>Enter your name and enrollment number, then add your screenshots. The PDF holds your Explore answers, your Power BI numbers, your reflections and the screenshots you add here. Send it to your faculty. Your screenshots stay on your computer and go only into the PDF.</p><div class="name" style="margin:10px 0"><label for="rpName" style="display:block;font-weight:600;margin-bottom:4px">Your full name</label><input type="text" id="rpName" autocomplete="name"></div><div class="name" style="margin:10px 0"><label for="rpRoll" style="display:block;font-weight:600;margin-bottom:4px">Enrollment number</label><input type="text" id="rpRoll" autocomplete="off"></div><h3 style="margin:16px 0 4px">Upload your Power BI screenshots</h3><p style="color:var(--mute,#5a6b64)">Press Windows + Shift + S, select your report, then save the picture. Choose the file below. JPG and PNG both work.</p><div id="rpSlots"></div><p class="pbtn"><button class="next" id="rpSave">Save my PDF</button> <span id="rpMsg" style="margin-left:10px"></span></p></div>';
  cfg.el.appendChild(box);
  var sl=$('#rpSlots',box);
  shots.forEach(function(cap,i){var d=document.createElement('div');d.className='shot';var id='rpf'+i;d.innerHTML='<p><b>Screenshot '+(i+1)+'.</b> '+cap.replace(/[<>&]/g,'')+'</p><input type="file" accept="image/*" id="'+id+'" aria-label="Screenshot '+(i+1)+'"><button class="rm" hidden>Remove</button><div class="pv"></div>';sl.appendChild(d);
    var slot={cap:cap,img:null};slots.push(slot);var inp=$('input',d),rm=$('.rm',d),pv=$('.pv',d);
    inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];if(!f)return;if(!/^image\//.test(f.type)){$('#rpMsg',box).textContent='Please choose a picture file (JPG or PNG).';inp.value='';return}
      readImage(f).then(function(im){slot.img=im;pv.innerHTML='<img alt="Preview of screenshot '+(i+1)+'" src="'+im.thumb+'">';rm.hidden=false;$('#rpMsg',box).textContent=''}).catch(function(){$('#rpMsg',box).textContent='That picture could not be read. Try another file.'})});
    rm.addEventListener('click',function(){slot.img=null;pv.innerHTML='';inp.value='';rm.hidden=true})});
  var nm=$('#rpName',box),who=$('#who');if(who){nm.value=who.value;nm.addEventListener('input',function(){who.value=nm.value;who.dispatchEvent(new Event('input',{bubbles:true}))});who.addEventListener('input',function(){if(nm.value!==who.value)nm.value=who.value});setInterval(function(){if(who.value!==nm.value&&document.activeElement!==nm)nm.value=who.value},700)}
  var roll=$('#rpRoll',box);try{var rv=localStorage.getItem('kpilab.enroll');if(rv)roll.value=rv}catch(e){}roll.addEventListener('input',function(){try{localStorage.setItem('kpilab.enroll',roll.value)}catch(e){}});
  getDl();
  $('#rpSave',box).addEventListener('click',function(){
    var msg=$('#rpMsg',box),info=cfg.getInfo();
    if(!nm.value.trim()||!roll.value.trim()){msg.textContent='Enter your full name and enrollment number first.';msg.style.color='var(--bad,#b3261e)';(nm.value.trim()?roll:nm).focus();return}
    info=cfg.getInfo();
    msg.style.color='';msg.textContent='Building your PDF…';var btn=this;btn.disabled=true;
    setTimeout(function(){try{
      var d=new Date(),ds=d.toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})+', '+d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
      var blob=buildPDF({num:cfg.num,title:cfg.title,name:info.name,roll:roll.value.trim(),date:ds,done:info.done,code:info.code,ok:info.ok,n:info.n,explore:collectExplore(cfg),items:info.items,reflect:info.reflect,shots:slots.filter(function(s){return s.img}).map(function(s){return {cap:s.cap.indexOf('Extra')===0?'':s.cap,w:s.img.w,h:s.img.h,bytes:s.img.bytes}})});
      saveBlob(blob,'KPI_Lab_Lesson'+cfg.num+'_'+sanitizeName(info.name)+'.pdf').then(function(){msg.textContent='Done. Your PDF is ready ('+Math.round(blob.size/1024)+' KB).';btn.disabled=false}).catch(function(e){btn.disabled=false;msg.textContent=(e&&e.code==='declined')?'Saving was cancelled. Press the button to try again.':'Your browser did not allow the download here. Open the lesson in a full browser tab and try again.'})
    }catch(err){btn.disabled=false;msg.textContent='Something went wrong building the PDF. Reload the page and try again.'}},30)});
}
window.KLReport={mount:mount,rec:rec,_build:buildPDF};
})();
