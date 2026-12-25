'use strict';
const sealed=true;
let secret;
async function decryptAsset(name,body){
 return crypto.subtle.decrypt({name:'AES-GCM',iv:body.subarray(0,12),additionalData:new TextEncoder().encode(name)},secret,body.subarray(12));
}
async function readAsset(name){
 const catalog=name==='projects.json';
 const version=catalog?'?t='+Math.floor(Date.now()/60000):'?v='+document.documentElement.dataset.version;
 for(let attempt=0;attempt<2;attempt++){
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),name.endsWith('.pdf')?45000:attempt?15000:5000);
  try{
   const response=await fetch(name+'.bin'+version,{signal:ctrl.signal,cache:attempt?'reload':'default'});
   if(!response.ok)throw Error('Network error');
   return await decryptAsset(name,new Uint8Array(await response.arrayBuffer()));
  }catch(err){if(attempt)throw err}
  finally{clearTimeout(timer)}
 }
}
async function assetURL(name,type){
 return URL.createObjectURL(new Blob([await readAsset(name)],{type}));
}
const app=document.getElementById('app');
const params=new URLSearchParams(location.search);
let en=localStorage.getItem('dh-language')==='en';
let mode='all', query='', projects=[];
const tr=(zh,eng)=>en?eng:zh;
const icon=(key)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+({
  chatlog:'<path d="M20 15a3 3 0 0 1-3 3H9l-5 4v-4a2 2 0 0 1-2-2V6a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3zM6 8h10M6 13h6"/>',
  slides:'<path d="M5 2h9l5 5v15H5zM14 2v6h5M8 13h8M8 17h6"/>',
  video:'<circle cx="12" cy="12" r="9.5"/><path fill="currentColor" stroke="none" d="M10 7.7v8.6l6.5-4.3z"/>',
  search:'<circle cx="10.5" cy="10.5" r="7"/><path d="m16 16 5 5"/>',
  time:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  full:'<path d="M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6"/>'
})[key]+'</svg>';
const team=p=>(en?p.roman:p.team).join(en?' · ':'、');
const back=()=>'<a href="./'+location.hash+'" class="back">'+tr('全部项目','All projects')+'</a>';
function deadline(){
 const sec=Math.max(0,Math.ceil((Date.parse('2026-12-25T23:59:00+08:00')-Date.now())/1000));
 const clock=document.querySelector('.clock strong');
 if(!clock)return;
 const unit=n=>String(n).padStart(2,'0');
 clock.textContent=sec?[Math.floor(sec/3600),Math.floor(sec/60)%60,sec%60].map(unit).join(':'):tr('已截止','Closed');
 document.getElementById('deadline-label').textContent=sec?tr('距提交截止','Time remaining'):tr('提交截止时间','Submission deadline');
}
function home(){
 document.documentElement.lang=en?'en':'zh-CN';
 app.innerHTML=`<div class="wrap"><header class="top"><a href="https://xiuyuliang.cn/teaching/digital-humans.html" rel="noreferrer">Digital Humans · Fall 2026</a><button class="lang">${tr('English','中文')}</button></header>
 <section class="intro"><div><h1>Final Projects${en?'':'<span>期末项目</span>'}</h1>
 <p>${tr('请各组于 12 月 25 日 23:59 前提交 <b>Slides</b> 和 <b>5 分钟汇报视频</b>。','Submit your <b>slides</b> and <b>5-minute presentation video</b> by Dec 25 at 23:59.')}<br>
 ${tr('提交邮箱','Email')} · <a href="mailto:wangjiaxin@westlake.edu.cn">wangjiaxin@westlake.edu.cn</a></p></div>
 <aside class="clock"><span id="deadline-label"></span><strong role="timer" aria-live="off"></strong><time datetime="2026-12-25T23:59:00+08:00">${tr('12 月 25 日 23:59 · 北京时间','Dec 25, 23:59 · UTC+8')}</time></aside></section>
 <div class="filters"><div class="tabs" role="group" aria-label="${tr('筛选项目','Filter projects')}"></div><label class="search">${icon('search')}<input type="search" aria-label="${tr('姓名或项目','Student or project')}" placeholder="${tr('搜索姓名或项目','Search name or project')}"></label></div>
 <div class="list"></div><footer><span>${tr('灰色表示材料暂未上线，提交记录以邮件为准。','Gray indicates materials not yet online. Email records confirm submission.')}</span><span>Digital Humans · 2026</span></footer></div>`;
 deadline();
 const input=app.querySelector('input');
 input.value=query;
 input.oninput=()=>{query=input.value;rows()};
 app.querySelector('.lang').onclick=()=>{en=!en;localStorage.setItem('dh-language',en?'en':'zh');home()};
 const tabs=app.querySelector('.tabs');
 for(const [key,title] of [['all',tr('全部','All')],['ready',tr('已上线','Available')],['wait',tr('待上线','Pending')]]){
  const button=document.createElement('button');button.dataset.mode=key;
  button.innerHTML=title+' <span class="count">'+projects.filter(p=>matches(p,key)).length+'</span>';
  button.onclick=()=>{mode=key;rows()};tabs.append(button);
 }
 if(sessionStorage.getItem('dh-restore')&&performance.getEntriesByType('navigation')[0]?.type!=='reload'){
  const state=JSON.parse(sessionStorage.getItem('dh-restore'));sessionStorage.removeItem('dh-restore');
  query=state.query;input.value=query;mode=state.mode;rows();scrollTo(0,state.y);
 }else rows();
 app.querySelector('.list').onclick=e=>{if(e.target.closest('a'))sessionStorage.setItem('dh-restore',JSON.stringify({query,mode,y:scrollY}))};
}
function matches(p,key){
 return key==='all'||(key==='ready'?p.slides||p.video||p.chatlog:!p.slides&&!p.video&&!p.chatlog)
}
function action(p,key){
 const label={slides:'Slides',video:'Video',chatlog:'Chatlog'}[key];
 const text=icon(key)+label;
 return p[key]?`<a class="btn ${key==='video'?'play':''}" href="?${key}=${p.id}${location.hash}" aria-label="${team(p)} · ${label}">${text}</a>`:`<button disabled title="${tr('暂未上线','Not yet online')}">${text}</button>`;
}
function rows(){
 app.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 const norm=s=>s.toLowerCase().replace(/[\s·、-]/g,'');
 const filtered=projects.filter(p=>matches(p,mode)&&norm([p.zh,p.en,p.code,...p.roman,...p.team].join(' ')).includes(norm(query)));
 app.querySelector('.list').innerHTML=filtered.map(p=>{
  const url=p.video?'?video='+p.id+location.hash:p.slides?'?slides='+p.id+location.hash:p.chatlog?'?chatlog='+p.id+location.hash:'';
  const preview=p.video?`<a class="preview" href="${url}" aria-label="${tr('播放','Play')} · ${p.en}"><img data-file="${p.id}.webp" alt=""><small>${p.duration}</small></a>`:p.slides?`<a class="preview" href="${url}"><img data-file="${p.id}-1.webp" alt="${p.en}"></a>`:'';
  const code=p.code==='自选'?tr('自选','Open'):p.code;
  return `<article class="row ${preview?'':'no-preview'} ${url?'':'wait'}">${preview}<div><h2>${url?'<a href="'+url+'">'+p.en+'</a>':p.en}</h2>
  <p class="sub"><span class="tag">${code}</span>${p.zh}</p><p class="team">${team(p)}</p></div>
  <div class="actions">${action(p,'slides')}${action(p,'video')}${action(p,'chatlog')}</div></article>`;
 }).join('')||`<p class="empty">${tr('没有找到匹配的项目','No matching projects')}</p>`;
 for(const img of app.querySelectorAll('.preview img')){
  const file=img.dataset.file;
  if(!previews.has(file))previews.set(file,assetURL(file,'image/webp'));
  previews.get(file).then(src=>img.src=src).catch(()=>{previews.delete(file);img.hidden=true});
 }
}
const previews=new Map();
async function video(p,showDemo=!!p.demoVideo&&params.get('demo')==='1'){
 const current=showDemo?p.demoVideo:{url:p.video,duration:p.duration};
 const switcher=p.demoVideo?`<div class="tabs" role="group" aria-label="${tr('视频选择','Video selection')}" style="margin-bottom:12px">
 <button data-demo="0" aria-pressed="${!showDemo}">${tr('汇报录像','Presentation')} · ${p.duration}</button>
 <button data-demo="1" aria-pressed="${showDemo}">${tr('操作演示','Demo')} · ${p.demoVideo.duration}</button></div>`:'';

 document.title=p.en+' · Digital Humans';
 app.innerHTML=`<div class="viewer"><header class="watch-head"><div><div class="eyebrow">Digital Humans · ${back()}</div><h1>${p.en}</h1>
 <p class="note">${team(p)} · ${current.duration}${p.silent?' · '+tr('无声演示','Silent demo'):''}</p></div><a class="btn" href="${current.url}" download>下载视频 · Download</a></header>
 ${switcher}<section class="stage"><video playsinline controls preload="metadata" aria-label="${p.en}"></video>
 <p class="error" hidden>${tr('视频暂时无法播放，请尝试下载或联系助教。','Video unavailable. Try downloading it or contact the TA.')}</p>
 <div class="bar"><div class="tools">${p.method?`<a class="btn" href="${p.method}" download>${tr('方法补充 · PDF','Method notes · PDF')}</a>`:' ' }${p.track?'<button class="cc" aria-pressed="true">English CC</button>':''}${p.slides?action(p,'slides'):''}${p.chatlog?action(p,'chatlog'):''}</div>
 <button class="full">${icon('full')}全屏 · Fullscreen</button></div>
 ${p.track?'<p class="caption" lang="en"></p>':''}</section></div>`;
 const player=app.querySelector('video'),stage=app.querySelector('.stage'),full=app.querySelector('.full');
 player.onerror=()=>{app.querySelector('.error').hidden=false};
 app.querySelectorAll('[data-demo]').forEach(button=>button.onclick=()=>{
  const selectDemo=button.dataset.demo==='1';
  if(selectDemo===showDemo)return;
  player.pause();
  const url=new URL(location.href);
  if(selectDemo)url.searchParams.set('demo','1');else url.searchParams.delete('demo');
  history.replaceState(null,'',url);
  video(p,selectDemo);
 });
 player.src=current.url;
 if(!showDemo)assetURL(p.id+'.webp','image/webp').then(src=>{if(player.paused&&!player.currentTime)player.poster=src}).catch(()=>{});
 if(p.track)try{
  const elem=document.createElement('track');elem.kind='captions';elem.srclang='en';elem.label='English';elem.src=await assetURL(p.id+'.vtt','text/vtt');player.append(elem);
  const cc=app.querySelector('.cc'),box=app.querySelector('.caption');
  elem.track.mode='hidden';
  elem.track.oncuechange=()=>{box.textContent=Array.from(elem.track.activeCues||[]).map(c=>c.text).join(' ')};
  cc.onclick=()=>{box.hidden=!box.hidden;cc.setAttribute('aria-pressed',String(!box.hidden))};
  document.onfullscreenchange=()=>{elem.track.mode=document.fullscreenElement&&!box.hidden?'showing':'hidden'};
 }catch{app.querySelector(".cc").hidden=true}
 full.onclick=async()=>{try{if(player.requestFullscreen)await player.requestFullscreen();else if(player.webkitEnterFullscreen)player.webkitEnterFullscreen();else await stage.requestFullscreen()}catch{full.hidden=true}};
}
function slideDemos(p,pages){
 if(!p.demos?.length)return;
 const visible=new IntersectionObserver(entries=>{
  for(const e of entries)if(!e.isIntersecting)e.target.querySelectorAll('video').forEach(v=>v.pause());
 },{root:pages});
 for(const page of new Set(p.demos.map(d=>d.page))){
  const figure=pages.children[page-1],img=figure.querySelector('img');
  const stage=document.createElement('div');
  stage.className='slide-stage';
  img.before(stage);stage.append(img);
  const demos=p.demos.filter(d=>d.page===page).map(d=>{
   const video=document.createElement('video');
   const [x,y,w,h]=d.box;
   Object.assign(video.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});
   video.playsInline=true;video.muted=true;video.loop=true;video.preload='none';
   video.hidden=true;video.src=d.url;
   video.onplaying=()=>{video.hidden=false};
   video.onerror=()=>{video.hidden=true};
   stage.append(video);return video;
  });
  const btn=document.createElement('button');
  btn.className='demo-play';
  const label=()=>{btn.textContent=demos.some(v=>!v.paused)?tr('暂停演示','Pause demo'):tr('▶ 播放演示','▶ Play demo')};
  demos.forEach(v=>{v.onpause=label;v.onplay=label});
  btn.onclick=async()=>{
   if(demos.some(v=>!v.paused)){demos.forEach(v=>v.pause());return}
   try{
    await Promise.all(demos.map(v=>{if(v.error)v.load();return v.play()}));
   }catch{
    demos.forEach(v=>v.pause());btn.textContent=tr('重新播放','Retry demo');
   }
  };
  label();figure.querySelector('figcaption').append(btn);visible.observe(figure);
 }
}
async function reader(p){
 document.title='PDF · '+p.en;
 app.innerHTML=`<div class="reader"><header class="pdf-head"><div class="name">${back()}<b>PDF</b><span title="${p.en}">${p.en}</span></div>
 <div class="actions"><span class="fine">${p.size} MB</span>${p.video?action(p,'video'):''}${p.chatlog?action(p,'chatlog'):''}<button class="compat"></button>
 <a class="btn" href="${p.slides}" download="${p.en}.pdf">Download PDF</a></div></header>
 <iframe title="${p.en}" hidden></iframe><div class="pages"></div></div>`;
 const pages=app.querySelector('.pages'),frame=app.querySelector('iframe'),toggle=app.querySelector('.compat');
 const original=tr('原版阅读','Native viewer');
 toggle.textContent=original;
 toggle.hidden=navigator.pdfViewerEnabled===false;
 toggle.onclick=async()=>{
  if(!frame.hidden){
   frame.hidden=true;pages.hidden=false;toggle.textContent=original;return;
  }
  toggle.disabled=true;toggle.textContent=tr('正在加载 PDF…','Loading PDF…');
  try{
   if(!frame.hasAttribute('src'))frame.src=(await assetURL(p.id+'.pdf','application/pdf'))+'#view=FitH';
   frame.hidden=false;pages.hidden=true;toggle.textContent=tr('兼容阅读','Compatibility view');
  }catch{toggle.textContent=tr('重试原版阅读','Retry native viewer')}
  finally{toggle.disabled=false}
 };
 async function loadSlide(img){
  try{img.src=await assetURL(img.dataset.file,'image/webp');await img.decode()}
  catch{
   const retry=document.createElement('button');
   retry.textContent=tr('重新加载第 '+img.dataset.page+' 页','Retry slide '+img.dataset.page);
   retry.onclick=()=>{retry.remove();loadSlide(img)};
   img.before(retry);
  }
 }
 pages.innerHTML=Array.from({length:p.pages},(_,i)=>`<figure><img data-file="${p.id}-${i+1}.webp" data-page="${i+1}" alt="Slide ${i+1}" style="aspect-ratio:${p.ratios?.[i]||16/9}"><figcaption>${i+1} / ${p.pages}</figcaption></figure>`).join('');
 slideDemos(p,pages);
 const observer=new IntersectionObserver(entries=>{
  for(const {target,isIntersecting} of entries)if(isIntersecting){
   observer.unobserve(target);loadSlide(target);
  }
 },{root:pages,rootMargin:'250px'});
 pages.querySelectorAll('img').forEach((img,i)=>i?observer.observe(img):loadSlide(img));
}
async function chatlog(p){
 const sections=JSON.parse(new TextDecoder().decode(await readAsset(p.id+'.chat.json')));
 document.title='Chatlog · '+p.en;
 app.innerHTML=`<div class="viewer log"><header class="watch-head"><div><div class="eyebrow">Digital Humans · ${back()}</div>
 <h1>${p.en}</h1><p class="note">${team(p)} · ${tr('项目 AI 对话记录','Project AI chatlog')}</p></div>
 <div class="actions">${p.slides?action(p,'slides'):''}${p.video?action(p,'video'):''}<a class="btn download" download="${p.id}-Chatlog.txt">${tr('下载记录','Download')}</a></div></header>
 <div class="log-grid"><aside><label class="search">${icon('search')}<input type="search" aria-label="Search chatlog" placeholder="${tr('搜索对话','Search chatlog')}"></label>
 <nav aria-label="Sections"></nav></aside><div class="transcript"></div></div></div>`;
 const field=app.querySelector('input'),nav=app.querySelector('nav'),body=app.querySelector('.transcript');
 const raw=sections.map(s=>s.title+'\n\n'+s.body).join('\n\n');
 app.querySelector('.download').href=URL.createObjectURL(new Blob([raw],{type:'text/plain;charset=utf-8'}));
 function render(){
  body.replaceChildren();nav.replaceChildren();
  const q=field.value.trim().toLowerCase();
  for(const section of sections){
   const block=document.createElement('section'),title=document.createElement('h2');
   title.textContent=section.title;block.append(title);
   const all=!q||section.title.toLowerCase().includes(q);
   const parts=section.body.split(/\n(?=### |## )/);
   for(const part of parts){
    if(!all&&!part.toLowerCase().includes(q))continue;
    const [heading,...lines]=part.split('\n');
    const head=heading.match(/^(##|###)\s+(.+)/);
    if(head){
     const h=document.createElement(head[1]==='##'?'h3':'h4');
     h.textContent=head[2];block.append(h);
    }
    const content=(head?lines.join('\n'):part).trim();
    if(!content)continue;
    const para=document.createElement('p');
    const inline=/\*\*([^*\n]+)\*\*|\x60([^\x60\n]+)\x60/g;
    let last=0;
    for(const token of content.matchAll(inline)){
     para.append(content.slice(last,token.index));
     const node=document.createElement(token[1]?'strong':'code');
     node.textContent=token[1]||token[2];para.append(node);last=token.index+token[0].length;
    }
    para.append(content.slice(last));block.append(para);
   }
   if(block.childElementCount<2&&!all)continue;
   const navItem=document.createElement('button');navItem.textContent=section.title;
   navItem.onclick=()=>block.scrollIntoView({block:'start'});
   nav.append(navItem);body.append(block);
  }
  if(!body.children.length)body.textContent=tr('没有匹配的对话','No matching messages');
  nav.hidden=nav.childElementCount<=1;
 }
 field.oninput=render;render();
}
async function start(){
 if(sealed){
  if(!/^#[a-f0-9]{64}$/.test(location.hash)){
   app.innerHTML='<div class="wrap"><h1>Digital Humans · Final Projects</h1><br>请使用课程群内的完整链接。<br>Please open the full link shared in class.</div>';return;
  }
  secret=await crypto.subtle.importKey('raw',new Uint8Array(location.hash.slice(1).match(/../g).map(s=>parseInt(s,16))),{name:'AES-GCM'},false,['decrypt']);
 }
 const packed=document.getElementById('catalog');
 const decode=data=>JSON.parse(new TextDecoder().decode(data));
 const refresh=async()=>decode(await readAsset('projects.json'));
 projects=packed?decode(await decryptAsset('projects.json',Uint8Array.from(atob(packed.textContent),c=>c.charCodeAt(0)))):await refresh();
 const requested=['video','slides','chatlog'].find(k=>params.has(k));
 if(requested&&!projects.some(p=>p.id===params.get(requested)&&p[requested]))projects=await refresh();
 for(const key of ['video','slides','chatlog']){
  const p=projects.find(x=>x.id===params.get(key)&&x[key]);
  if(!p)continue;
  if(key==='video')await video(p)
  else if(key==='slides')await reader(p);
  else await chatlog(p);
  return;
 }
 home();setInterval(deadline,1000);
 if(packed){
  const update=async()=>{
   if(document.hidden)return;
   const latest=await refresh().catch(()=>null);
   if(!latest||JSON.stringify(latest)===JSON.stringify(projects))return;
   const y=scrollY,focused=document.activeElement===app.querySelector('input');
   projects=latest;home();scrollTo(0,y);
   if(focused)app.querySelector('input').focus({preventScroll:true});
  };
  if(Date.now()-Number(packed.dataset.built)>60000)update();
  setInterval(update,60000);
 }
}
start().catch(()=>{app.innerHTML='<div class="wrap">加载失败 · Could not load projects. <button>重新加载 · Retry</button></div>';app.querySelector('button').onclick=()=>location.reload()});
