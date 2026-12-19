import {photos,photoPath} from './photos.js?v=aa9e6750a7e3';
import {content,contacts} from './content.js?v=e831b9594a7a';
import {icon,words} from './text.js?v=bed37525e940';
import {colors} from './render.js?v=ecdd00c689e7';
import {createFlight} from './flight.js?v=b4f07f11717e';
import {createGuestbook} from './messages.js?v=8fe19bab54fb';
const el=id=>document.getElementById(id), dlg=el('dialog'), modal=el('modal');
const languages=['zh','en','ru'];
const saved=(key,def)=>{try{return localStorage.getItem(key)||def}catch{return def}};
const save=(key,val)=>{try{localStorage.setItem(key,val)}catch{}};
let lang=saved('siteLanguage','zh');
if(!languages.includes(lang))lang='zh';
const t=key=>words[key]?.[languages.indexOf(lang)]??key;
const data=()=>content[lang];
// Slot 5 formerly held contact details. Only the first five old destinations carry over.
const historyKey='galaxy.explored.v2';
const previous=saved(historyKey,null)??saved('galaxy.explored.v1','').replaceAll('5','');
const visited=new Set([...previous].filter(d=>/^\d$/.test(d)&&+d<data().length).map(Number));
let planet=-1,moon=0,flight,book,noticeTimer;
let audio,volume,drone,on=false;
function sound(type) {
 if(!on||!audio)return;
 const now=audio.currentTime;
 const notes={hit:[176,348],fly:[260,415],land:[330,494,659],moon:[523],back:[392,262],meteor:[494,659,988]};
 (notes[type]||[442]).forEach((hz,i)=>{
   const g=audio.createGain(),o=audio.createOscillator(),at=now+i*.09;
   o.frequency.value=hz;o.type='sine';o.connect(g).connect(volume);
   g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.105,at+.018);g.gain.exponentialRampToValueAtTime(.0001,at+.65);
   o.start(at);o.stop(at+.7)
 });
}
function toggleSound(){
 if(!audio){
   audio=new AudioContext();volume=audio.createGain();volume.connect(audio.destination);volume.gain.value=0;
   drone=audio.createGain();drone.gain.value=.02;drone.connect(volume);
   for(const f of [55,82.41,110,110.19,164.81]){
     const osc=audio.createOscillator();osc.frequency.value=f;osc.connect(drone);osc.start();
   }
 }
 audio.resume();on=!on;volume.gain.setTargetAtTime(on?.55:0,audio.currentTime,.075);
 if(on)sound('land');
 el('audio').innerHTML=icon(on?'volume':'mute');el('audio').dataset.hint=on?'soundOff':'soundOn';hints()
}
document.addEventListener('visibilitychange',()=>{if(audio)volume.gain.setTargetAtTime(on&&!document.hidden?.55:0,audio.currentTime,.08)});
function notify(msg){
 clearTimeout(noticeTimer);el('notice').hidden=false;el('notice').textContent=msg;
 noticeTimer=setTimeout(()=>el('notice').hidden=true,2100)
}
function hints(){
 document.querySelectorAll('[data-hint]').forEach(x=>{x.title=t(x.dataset.hint);x.setAttribute('aria-label',x.title)})
}
function translate(next){
 lang=next;save('siteLanguage',lang);
 document.documentElement.lang=lang==='zh'?'zh-CN':lang;
 document.title=t('title');el('roman').hidden=lang!=='zh';
 document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
 document.querySelectorAll('[data-t]').forEach(x=>x.textContent=t(x.dataset.t));
 el('person').textContent=t('person');
 hints();flight?.refresh();if(planet>=0)read(moon,false);
 book?.relabel();
}
function progress(){
 el('count').textContent=visited.size;
 el('total').textContent='/ '+data().length;
 el('segments').innerHTML=data().map((_,i)=>'<i class="'+(visited.has(i)?'on':'')+'"></i>').join('')
}
function autopilot(id){
 const badge=el('inflight');badge.hidden=id<0;
 if(id>=0)badge.textContent=t('to')+' · '+data()[id].title;
}
function land(i,j=0){
 const complete=visited.size===data().length-1&&!visited.has(i);
 planet=i;visited.add(i);save(historyKey,[...visited].join(''));progress();
 el('hud').hidden=true;el('visit').hidden=false;read(j,false);
 if(complete){sound('meteor');notify('✦  '+visited.size+' / '+data().length+'    ·    NO RISK, FULL PUSH')}
}
// Keep each description in the active language and use the same source across translations.
const escapeAttr=value=>String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const outside=(url,label)=>'<a href="'+escapeAttr(url)+'" target="_blank" rel="noreferrer noopener">'+escapeAttr(label)+icon('open')+'</a>';
function photoType(id){
 if(id==='portrait'||photos[id].brand||['msu','muctr','njust'].includes(id))return '';
 return t(id==='nanotubes'||id==='steel'?'micrograph':'reference');
}
function illustration(item) {
 const {id,alt}=item.image,{w,h}=photos[id],label=photoType(id);
 return '<button type="button" class="preview" data-action="enlarge" data-photo="'+id+'" aria-label="'+
   escapeAttr(t('enlarge')+' · '+(label?label+' · ':'')+alt)+'">'+
   '<img width="'+w+'" height="'+h+'" src="'+photoPath(id,true)+'" alt="'+escapeAttr(alt)+'">'+
   (label?'<span>'+label+'</span>':'')+'<i>'+icon('expand')+'</i></button>';
}
function attribution(id){
 const {source,author,editor,license,licenseUrl}=photos[id];
 if(id==='portrait')return outside(source,t('original'));
 if(photos[id].brand)return outside('https://spikezhou01.github.io/#services',t('original'))+' <b>·</b> '+outside(source,t('source'));
 const by=escapeAttr(author)+(editor?' · '+t('editedBy')+' '+escapeAttr(editor):'');
 const rights=licenseUrl?outside(licenseUrl,license):t('publicDomain');
 return by+' <b>·</b> '+rights+' <b>·</b> '+outside(source,t('source'));
}
function enlarge(move=0) {
 if(planet<0)return;
 const entries=data()[planet].moons;
 const j=(moon+entries.length+move)%entries.length;
 const item=entries[j],{id,alt}=item.image,{w,h}=photos[id],label=photoType(id);
 if(j!==moon)read(j);
 openBox(escapeAttr(item.name),'photo','<div class="gallery"><figure><div class="fullArt" data-photo="'+id+'">'+
   '<img src="'+photoPath(id)+'" alt="'+escapeAttr(alt)+'" width="'+w+'" height="'+h+'"></div>'+
   '<figcaption>'+(label?'<span>'+label+'</span>':'')+escapeAttr(alt)+'</figcaption></figure>'+
   '<div class="galleryFoot"><div class="credit">'+attribution(id)+'</div><div class="pictureNav">'+
   '<button class="round" data-action="prevImage" aria-label="'+t('earlierImage')+'">'+icon('left')+
   '</button><span>0'+(j+1)+' / 0'+entries.length+'</span><button class="round" data-action="nextImage" aria-label="'+t('laterImage')+'">'+icon('right')+
   '</button></div></div></div>');
 if(move)modal.querySelector('[data-action="'+(move>0?'nextImage':'prevImage')+'"]').focus({preventScroll:true});
}
document.addEventListener('keydown',event=>{
 if(!dlg.open||!modal.querySelector('.gallery'))return;
 if(event.key==='ArrowLeft'||event.key==='ArrowRight'){
   event.preventDefault();enlarge(event.key==='ArrowLeft'?-1:1);
 }
});
function updateScrollCue(){
 const card=el('chapter'),article=card.querySelector('article');
 if(!article)return;
 const more=article.scrollHeight-article.scrollTop-article.clientHeight>8;
 card.querySelector('.readMore').hidden=!more;
 article.classList.toggle('continued',more);
}
const articleObserver=new ResizeObserver(updateScrollCue);
function readMore(){
 const article=el('chapter').querySelector('article');
 article?.scrollBy({top:article.clientHeight*.78,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});
}
function read(j,chime=true){
 moon=j;
 const p=data()[planet],item=p.moons[j],a=item.link,chap=el('chapter');
 if(chime)sound('moon');
 const shouldFocus=chap.contains(document.activeElement);
 articleObserver.disconnect();
 chap.style.setProperty('--accent',colors[planet]);
 chap.dataset.photo=item.image.id;
 chap.innerHTML=`
 <div class="chapterHead">
  <div><div class="eyebrow">PLANET &nbsp;0${planet+1} &nbsp;/&nbsp; 0${data().length}</div><h1>${p.title}</h1></div>
  <button class="round" data-action="back" aria-label="${t('return')}">${icon('x')}</button>
 </div>
 <div class="tabs">${p.moons.map((m,i)=>'<button class="'+(j===i?'current':'')+'" aria-pressed="'+(i===j)+'" data-moon="'+i+'">'+m.name+'</button>').join('')}</div>
 <article class="article" tabindex="0">
  ${illustration(item)}
  ${item.date?'<div class="eyebrow">'+item.date+'</div>':''}
  <h2>${item.title}</h2>
  ${item.sub?'<div class="sub">'+item.sub+'</div>':''}
  ${item.body.map(v=>'<p>'+v+'</p>').join('')}
  ${item.tags?'<div class="tags">'+item.tags.map(v=>'<span>'+v+'</span>').join('')+'</div>':''}
  ${a?'<div class="articleLink">'+outside(a.url,a.label)+'</div>':''}
 </article>
 <div class="chapterFoot">
  <button data-action="back" class="chapterBack">${icon('left')}${t('return')}</button>
  <span class="ordinal"><span>0${j+1} / 0${p.moons.length}</span><button hidden class="readMore" data-action="readMore" title="${t('moreText')}" aria-label="${t('moreText')}">${icon('right')}</button></span>
  <button data-action="next" class="arrow">${t('next')}${icon('right')}</button>
 </div>`;
 const article=chap.querySelector('article');
 articleObserver.observe(article);
 article.addEventListener('scroll',updateScrollCue,{passive:true});
 updateScrollCue();
 if(shouldFocus)chap.querySelector('.current').focus({preventScroll:true});
}
function mapMode(){
 el('hud').hidden=false;el('visit').hidden=true;planet=-1;moon=0;progress()
}
function openBox(title,symbol,body,shortcut=""){
 flight.release();
 modal.innerHTML='<div class="dialogHead"><h2 id="modalTitle">'+icon(symbol)+title+'</h2>'+shortcut+'<button class="round" data-action="close" aria-label="'+t('close')+'">'+icon('x')+'</button></div>'+body;
 if(!dlg.open)dlg.showModal();
 dlg.scrollTop=0;
}
function switchView(action,glyph,label){
 return '<button class="smallBtn switchView" data-action="'+action+'">'+icon(glyph)+t(label)+'</button>';
}
function catalog(){
 const rows=data().map(({title,moons},i)=>{
   const tiles=moons.map(({name,image},j)=>
     '<button data-go="'+i+'" data-satellite="'+j+'" data-photo="'+image.id+'" title="'+escapeAttr(image.alt)+'">'+
     '<img src="'+photoPath(image.id,true)+'" alt="" loading="lazy">'+
     '<span>'+escapeAttr(name)+'</span></button>').join('');
   return '<section style="--tone:'+colors[i]+'"><h3><small>0'+(i+1)+'</small>'+escapeAttr(title)+'</h3>'+
     '<div class="shotRow" style="--count:'+moons.length+'">'+tiles+'</div></section>';
 }).join('');
 openBox(t('catalog'),'photo','<p class="catalogHelp">'+t('flyPhoto')+'</p><div class="catalog">'+rows+'</div>',switchView('map','grid','map'));
}
function map(){
 openBox(t('map'),'grid',(visited.size===data().length?'<div class="eyebrow">✦  NO RISK, FULL PUSH</div>':'')+data().map((p,i)=>`<button class="mapRow" style="--tone:${colors[i]}" data-go="${i}"><i></i><span>${p.title}<small>${p.moons.map(m=>m.name).join(' · ')}</small></span>${icon(visited.has(i)?'check':'right')}</button>`).join('')+
 '<div class="line"><button class="outline" data-action="help">'+icon('help')+t('help')+'</button><button class="outline" data-action="messages">'+icon('meteor')+t('meteor')+'</button></div>',switchView('catalog','photo','catalog'));
}
function help(){
 openBox(t('help'),'help',['helpFly','helpAim','helpView','helpLand','helpKeys'].map(k=>'<p class="muted">'+t(k)+'</p>').join('')+'<button class="primary" data-action="close">'+t('journey')+icon('right')+'</button>')
}
function go(i,j=0){
 if(dlg.open)dlg.close();flight.go(i,j)
}
function contact(){
 const info=contacts[lang];
 const rows=info.items.map(({title,url,label},i)=>
   '<div class="contactRow"><a href="'+url+'">'+icon(i?'phone':'mail')+
   '<span><small>'+title+'</small>'+label+'</span></a><button class="smallBtn" data-copy="'+i+
   '" aria-label="'+t('copy')+' · '+title+'">'+icon('copy')+'<span>'+t('copy')+'</span></button></div>').join('');
 openBox(info.title,'mail','<p class="muted contactNote">'+info.body+'</p>'+rows+
   '<div class="copyStatus" role="status"></div>');
}
async function copy(btn){
 const row=btn.closest('.contactRow'), label=contacts[lang].items[+btn.dataset.copy].label;
 const status=modal.querySelector('.copyStatus');
 try{
   await navigator.clipboard.writeText(label);
   status.textContent=t('copied')+' · '+label;
   btn.innerHTML=icon('check')+'<span>'+t('copied')+'</span>';
   setTimeout(()=>{if(btn.isConnected)btn.innerHTML=icon('copy')+'<span>'+t('copy')+'</span>'},1500)
 }catch{
   const r=document.createRange();r.selectNodeContents(row.querySelector('a span').lastChild);
   const s=window.getSelection();s.removeAllRanges();s.addRange(r);
   status.textContent=t('selected')
 }
}
document.addEventListener('click',event=>{
 const b=event.target.closest('button');if(!b)return;
 if(b.dataset.copy!==undefined)return copy(b);
 if(b.dataset.lang)return translate(b.dataset.lang);
 if(b.dataset.go!==undefined)return go(+b.dataset.go,Number(b.dataset.satellite||0));
 if(b.dataset.moon!==undefined)return read(+b.dataset.moon);
 const actions={close:()=>dlg.close(),map,catalog,readMore,help,sound:toggleSound,back:()=>flight.back(),next:()=>go((planet+1)%data().length),
   messages:()=>book.open(),home:()=>flight.reset(),contact,enlarge:()=>enlarge(),prevImage:()=>enlarge(-1),nextImage:()=>enlarge(1)};
 actions[b.dataset.action]?.();
});
dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
dlg.addEventListener('close',()=>{
 if(planet>=0&&modal.querySelector('.gallery'))el('chapter').querySelector('.preview')?.focus({preventScroll:true});
});
document.querySelectorAll('[data-icon]').forEach(i=>i.innerHTML=icon(i.dataset.icon));
translate(lang);progress();
flight=createFlight({icon,data,visited:i=>visited.has(i),current:()=>moon,paused:()=>dlg.open,mapMode,read,land,autopilot,menu:map,sound,
 update(dt,thrust,pilot,moons){
   if(audio&&on)drone.gain.setTargetAtTime(.023+.045*thrust,audio.currentTime,.09);
   return book?.frame(dt,dlg.open,pilot,moons)??[]
 }
});
book=createGuestbook({el,t,icon,openBox,dlg,modal,lang:()=>lang,sound});
const deepLinks=['about','focus','experience','projects','services','hobbies'];
function fromHash(){
 const [part,photo]=location.hash.slice(1).split('/');
 const i=part==='interests'?5:part==='companies'?4:deepLinks.indexOf(part);
 if(part==='contact')contact();
 else if(part==='messages')book.open();
 else if(part==='inbox')book.inbox();
 else if(part==='photos')catalog();
 else if(i>=0)go(i,Math.max(0,data()[i].moons.findIndex(m=>m.image.id===photo)));
 else if(part==='top'||!part&&dlg.open){
   if(dlg.open)dlg.close();
   flight.reset();
 }
}
window.addEventListener('hashchange',fromHash);fromHash();
