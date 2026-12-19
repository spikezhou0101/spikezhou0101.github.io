import {ShootingStar,skyWindow} from './comets.js?v=323fd6f3589e';
import {feed,issueRoot,parseIssue,prepareIssue,unlock,visibleNotes} from './letters.js?v=1b9639a46dd2';
import {contacts} from './content.js?v=e831b9594a7a';
const dictionary={
 sealedHint:['署名和正文会在本机加密，站主用私钥阅读。GitHub 上会公开你的账号、时间和密文。','Your name and note are encrypted here for the owner. Your GitHub username, time and encrypted text will be public.','Подпись и текст шифруются на вашем устройстве для владельца. Имя на GitHub, время и шифротекст будут общедоступны.'],
 publicHint:['署名、正文、GitHub 账号和时间将在 GitHub 公开。其他访客可在星空里读到这条留言。','Your name, message, GitHub account and time will be public. Visitors can open your meteor here.','Подпись, текст, имя на GitHub и время будут видны всем. Посетители смогут открыть метеор.'],
 mailOption:['也可以直接发邮件','Or send an email','Или напишите на почту'],
 needsAccount:['使用流星需登录 GitHub 并确认提交。','Sign in to GitHub to confirm your meteor.','Для отправки войдите в GitHub и подтвердите публикацию.'],
 prepare:['准备公开留言','Prepare public message','Подготовить публикацию'],
 encrypt:['加密留言','Encrypt message','Зашифровать'],
 sealedReady:['私密留言已加密','Your message is encrypted','Сообщение зашифровано'],
 openReady:['公开留言已准备好','Your public message is ready','Открытое сообщение готово'],
 review:['还差一步。请在 GitHub 页面保留预填内容，点击「Create」完成提交，再返回这里。','One step left. Keep the prefilled text, click Create on GitHub, then return here.','Остался один шаг. На GitHub сохраните заполненный текст, нажмите Create и вернитесь сюда.'],
 sendIssue:['前往 GitHub 确认','Continue to GitHub','Перейти на GitHub'],
 check:['检查是否送达','Check delivery','Проверить отправку'],
 pending:['尚未找到这条留言。确认已在 GitHub 提交后，稍等片刻再检查。','Not visible yet. After submitting on GitHub, wait a moment and check again.','Сообщение пока не найдено. После отправки на GitHub подождите немного и проверьте снова.'],
 unlock:['解锁私密流星','Unlock private meteors','Открыть личные метеоры'],
 fileHint:['仅供站主使用。选择此网站专属的 JSON 密钥文件。文件只在本机读取，退出、刷新或闲置 20 分钟后锁定。','For the owner. Choose the JSON key for this site. It stays on your device. The inbox locks on sign out, reload or after 20 minutes of inactivity.','Для владельца. Выберите JSON-ключ этого сайта. Файл читается только на устройстве. Через 20 минут бездействия, при выходе или обновлении страницы доступ закрывается.'],
 invalidKey:['无法使用这个文件解锁本站留言。','This file could not unlock this inbox.','Файл не подходит для этого ящика.'],
 openIssue:['在 GitHub 中查看','View on GitHub','Открыть на GitHub'],
 closeHint:['在 GitHub 关闭这条 Issue 即可让它退出星空。原帖仍留在 GitHub 上。','Close this issue on GitHub to remove it from the sky. The issue remains on GitHub.','Закройте задачу на GitHub, чтобы убрать метеор с неба. Запись останется на GitHub.'],
 fetchFailed:['暂时无法读取 GitHub 留言。可稍后刷新或直接发邮件。','Could not load messages from GitHub. Try again later or send an email.','Не удалось получить сообщения из GitHub. Повторите попытку позже или напишите на почту.'],
 noEncryption:['当前浏览器无法加密留言，请换用支持加密的浏览器或发邮件。','Encryption is unavailable here. Use a compatible browser or send an email.','Шифрование недоступно. Смените браузер или напишите на почту.'],
 retryFeed:['刷新星空','Refresh sky','Обновить'],
 noGit:['不想留下公开记录？','Prefer to keep your GitHub account private?','Не хотите раскрывать имя на GitHub?'],
 locked:['收件箱已锁定','Inbox locked','Ящик закрыт']
};
export function createGuestbook({el,t,icon,openBox,dlg,modal,lang,sound}){
 const field=el('meteors'), reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const labelText=k=>dictionary[k]?.[['zh','en','ru'].indexOf(lang())]??t(k);
 const mail=()=>'<a class="byMail" href="'+contacts[lang()].items[0].url+'">'+icon('mail')+labelText('mailOption')+'</a>';
 let stars=[],pool=[],serial=0,mode='',key=null,lockTimer,offset=0,access=0;
 let incoming=null,lastFetch=0,blockedUntil=0,cache=[],notes=[],morePages=false,nextPage=1;
 let pending=null;
 function rebuild(items){
   
   if(items.length===pool.length&&pool.every((m,i)=>m.id===items[i].id&&m.name===items[i].name&&m.message===items[i].message&&m.published===items[i].published))return;

   const prior=stars;
   pool=items;stars=[];field.replaceChildren();el('unread').hidden=!items.length;
   for(let i=0;i<Math.min(4,items.length);i++){
    const btn=document.createElement('button');
    btn.className='shootingStar';btn.innerHTML='<i></i>';btn.tabIndex=0;
    const star={btn,index:i,track:prior[i]?.track??new ShootingStar(),remaining:18+Math.random()*15};
    btn.onclick=()=>{if(pool[star.index])read(pool[star.index])};
    field.append(btn);stars.push(star);label(star)
   }
 }
 function label(s){
   const item=pool[s.index];if(!item)return;
   s.btn.setAttribute('aria-label',t('read')+' · '+t(item.published?'public':'private'));
   s.btn.style.setProperty('--trail',item.published?'#81d8ff':'#ffb686');
 }
 function frame(dt,paused,pilot,moons){
   field.hidden=stars.length===0;
   if(!stars.length||paused||!pilot)return [];
   const win=skyWindow(pilot,moons);
   const trails=[];
   for(const star of stars){
    const {btn,track}=star;
    const held=btn.matches(':hover,:focus-visible,:active');
    if(!held&&!reduce.matches){
      star.remaining-=dt;
      if(star.remaining<=0&&pool.length>stars.length){
        // Rotate letters without removing the star or interrupting its trail.
        let next=(star.index+1)%pool.length;
        while(stars.some(other=>other.index===next))next=(next+1)%pool.length;
        star.index=next;star.remaining=21+Math.random()*12;label(star);
      }
    }
    const pt=track.step(win,dt,held||reduce.matches);
    btn.style.transform='translate3d('+(pt.x-21)+'px,'+(pt.y-21)+'px,0)';
    btn.style.setProperty('--direction',pt.angle+'rad');
    btn.style.setProperty('--streak',pt.length+'px');
    trails.push({track,held,tone:pool[star.index].published?0x80eaff:0xffac56});
   }
   return trails;
 }

 function lock(){
   key=null;access++;clearTimeout(lockTimer);notes=[];rebuild([]);
   if(dlg.open&&mode)dlg.close();
   refresh().catch(()=>{});
 }
 function touch(){
   if(!key)return;
   clearTimeout(lockTimer);lockTimer=setTimeout(lock,20*60*1000);
 }
 function tab(k,label){
   return '<button type="button" data-book="'+k+'" aria-pressed="'+(mode===k)+'" class="'+(mode===k?'current':'')+'">'+label+'</button>';
 }
 function show(k,body){
   mode=k;serial++;touch();
   const tabs='<div class="tabs">'+tab('write',t('write'))+tab('list',t(key?'inbox':'sky'))+tab('owner',t(key?'logout':'owner'))+'</div>';
   openBox(t('meteor'),'meteor','<div class="onlineBook">'+tabs+body+'<p role="status" class="error" id="feedback"></p></div>');
 }
 function problem(e){return e?.message==='slow'?t('slow'):labelText('fetchFailed')}
 async function readPage(page){
   if(Date.now()<blockedUntil)throw Error('slow');
   const response=await fetch(feed+'&page='+page,{credentials:'omit',referrerPolicy:'no-referrer',
     headers:{Accept:'application/vnd.github+json'},cache:'no-store',signal:AbortSignal.timeout(12000)});
   if(response.status===403||response.status===429){
     const reset=Number(response.headers.get('x-ratelimit-reset'))*1000;
     blockedUntil=Math.max(Date.now()+60000,Math.min(reset,Date.now()+3600000));
     throw Error('slow');
   }
   if(!response.ok)throw Error('offline');
   const rows=await response.json();
   if(!Array.isArray(rows))throw Error('offline');
   const batch=rows.map(parseIssue).filter(Boolean);
   if(page===1){
     cache=batch;morePages=rows.length===100;nextPage=2;lastFetch=Date.now();
   }else{
     const known=new Set(cache.map(m=>m.id));
     cache.push(...batch.filter(m=>!known.has(m.id)));
     nextPage=page+1;morePages=rows.length===100;
   }
 }
 async function refresh(force=false,older=false){
   if(incoming)await incoming;
   if(older?morePages:(!lastFetch||Date.now()-lastFetch>(force?2600:115000))){
     const task=readPage(older?nextPage:1);incoming=task;
     try{await task}finally{if(incoming===task)incoming=null}
   }
   const version=access, result=await visibleNotes(cache,key);
   if(version!==access)return;
   notes=result;rebuild(notes.slice(0,40));
 }
 const periodic=()=>{if(!document.hidden&&!dlg.open)refresh().catch(()=>{})};
 function write(){
   pending=null;
   show('write',`<form id="post">
     <label>${t('name')}<input name="name" maxlength="32" autocomplete="off"></label>
     <label>${t('message')}<textarea rows="3" name="message" placeholder="${t('placeholder')}" required maxlength="360" autocomplete="off"></textarea></label>
     <label class="check"><input name="published" type="checkbox" autocomplete="off">${t('publish')}</label>
     <p class="muted" id="privacy" aria-live="polite"></p>
     <button type="submit" class="primary"></button>
     <p class="muted mailNote">${labelText('needsAccount')} ${mail()}</p>
   </form>`);
   const f=el('post'),check=f.elements.published,button=f.querySelector('button');
   function explain(){
     el('privacy').textContent=labelText(check.checked?'publicHint':'sealedHint');
     button.innerHTML=icon(check.checked?'meteor':'lock')+labelText(check.checked?'prepare':'encrypt');
   }
   check.checked=false;check.onchange=explain;explain();
   f.onsubmit=async event=>{
     event.preventDefault();
     const form=new FormData(f),pub=check.checked,current=serial;
     if(!form.get('message')?.trim()){el('feedback').textContent=t('invalid');return}
     button.disabled=check.disabled=true;
     try{
       const draft=await prepareIssue({name:form.get('name'),message:form.get('message'),published:pub});
       if(current!==serial)return;
       f.reset();pending=draft;
       show('preview','<div class="reading"><h3>'+labelText(pub?'openReady':'sealedReady')+'</h3>'+
         '<p class="muted">'+labelText(pub?'publicHint':'sealedHint')+'</p>'+
         '<p class="muted">'+labelText('review')+'</p>'+
         '<a class="primary issueLink" id="openGit" target="_blank" rel="noopener noreferrer">'+labelText('sendIssue')+icon('open')+'</a>'+
         '<div class="line"><button class="smallBtn" data-book="check">'+labelText('check')+'</button>'+mail()+'</div></div>');
       el('openGit').href=draft.url;
     }catch(e){
       if(current!==serial)return;
       button.disabled=check.disabled=false;
       el('feedback').textContent=e.message==='invalid'?t('invalid'):labelText('noEncryption');
     }
   };
 }
 async function delivery(){
   if(mode!=='preview'||!pending||!dlg.open)return;
   const current=serial,attempt=pending;
   try{
     await refresh(true);
     if(current!==serial)return;
     if(!cache.some(m=>m.nonce===attempt.id&&m.published===attempt.published)){
       el('feedback').textContent=labelText('pending');return;
     }
     pending=null;sound('meteor');
     show('sent','<div class="reading"><div class="launch '+(attempt.published?'public':'private')+'" aria-hidden="true"><b class="shootingStar"><i></i></b></div><h3>'+t('sent')+'</h3><p class="muted">'+t(attempt.published?'sentPublic':'sentPrivate')+'</p><button class="primary" data-action="close">'+t('return')+'</button></div>');
   }catch(e){if(current===serial)el('feedback').textContent=problem(e)}
 }
 function when(date){return new Date(date).toLocaleString(lang(),{dateStyle:'medium',timeStyle:'short'})}
 function read(item){
   if(!key&&!item.published)return;
   show('read','<div class="reading"><h3 id="author"></h3><p class="muted" id="when"></p><blockquote id="messageText"></blockquote>'+
     '<div class="line"><button class="smallBtn" data-book="back">'+icon('left')+t(key?'inbox':'sky')+'</button>'+
     '<a class="byMail" target="_blank" rel="noreferrer noopener" href="'+issueRoot+'/'+item.id+'">'+labelText('openIssue')+icon('open')+'</a></div>'+
     (key?'<p class="muted">'+labelText('closeHint')+'</p>':'')+'</div>');
   el('author').textContent=item.name||t('anon');
   el('when').textContent=when(item.created)+' · '+t(item.published?'public':'private')+(item.account?' · @'+item.account:'');
   el('messageText').textContent=item.message;
 }
 async function list(start=0,force=false,older=false){
   pending=null;offset=Math.max(0,start);show('list','<div class="mailList">…</div>');
   const current=serial;
   let error;
   try{await refresh(force,older)}catch(e){error=problem(e)}
   if(current!==serial)return;
   const wrap=modal.querySelector('.mailList');
   if(offset>=notes.length)offset=Math.max(0,Math.floor((notes.length-1)/20)*20);
   wrap.textContent=notes.length||error?'':t('empty');
   for(const item of notes.slice(offset,offset+20)){
     const entry=document.createElement('button');entry.className='letter';
     entry.innerHTML=icon(item.published?'meteor':'lock')+'<span></span>'+icon('right');
     const detail=document.createElement('small'),row=entry.querySelector('span');
     detail.textContent=(item.name||t('anon'))+' · '+when(item.created)+' · '+t(item.published?'public':'private');
     row.textContent=item.message;row.append(detail);entry.onclick=()=>read(item);wrap.append(entry);
   }
   const pager=document.createElement('div');pager.className='line';
   if(offset>0)pager.innerHTML+='<button class="smallBtn" data-book="newer">'+t('previous')+'</button>';
   pager.innerHTML+='<button class="smallBtn" data-book="refresh">'+labelText('retryFeed')+'</button>';
   if(offset+20<notes.length||morePages)pager.innerHTML+='<button class="smallBtn" data-book="older">'+t('more')+'</button>';
   wrap.append(pager);if(error)el('feedback').textContent=error;
 }
 function owner(){
   pending=null;
   if(key){lock();return}
   show('owner','<div class="reading"><h3>'+labelText('unlock')+'</h3>'+
     '<p class="muted">'+labelText('fileHint')+'</p><label>'+t('key')+
     '<input type="file" accept="application/json,.json" id="mailKey"></label></div>');
   const input=el('mailKey');
   input.onchange=async()=>{
     const current=serial,file=input.files[0];
     if(!file)return;
     input.disabled=true;
     try{
       if(file.size>12000)throw Error('badKey');
       const candidate=await unlock(JSON.parse(await file.text()));
       if(current!==serial||!dlg.open)return;
       key=candidate;access++;touch();await list(0,true);
     }catch{
       if(current===serial){input.disabled=false;input.value='';el('feedback').textContent=labelText('invalidKey')}
     }
   };
 }
 modal.addEventListener('click',event=>{
   const action=event.target.closest('[data-book]')?.dataset.book;
   if(!action)return;
   ({write,owner,list:()=>list(0,true),check:delivery,refresh:()=>list(0,true),
     back:()=>list(offset),newer:()=>list(offset-20),older:()=>list(offset+20,false,offset+20>=notes.length)})[action]?.();
 });
 dlg.addEventListener('close',()=>{
   if(dlg.open)return;
   serial++;mode='';pending=null;modal.replaceChildren();periodic();
 });
 document.addEventListener('visibilitychange',()=>{
   if(!document.hidden){if(mode==='preview')delivery();else periodic()}
 });
 window.addEventListener('pagehide',()=>{if(key)lock()});
 window.addEventListener('pageshow',periodic);
 periodic();setInterval(periodic,121000);
 return {frame,open:write,inbox:()=>key?list(0,true):owner(),relabel:()=>stars.forEach(label)};
}
