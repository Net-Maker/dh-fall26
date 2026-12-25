'use strict';
let secret;
async function readAsset(name){
 const response=await fetch(name+'.bin',{cache:'no-cache'});
 if(!response.ok)throw Error('Network error');
 const body=new Uint8Array(await response.arrayBuffer());
 return crypto.subtle.decrypt({name:'AES-GCM',iv:body.subarray(0,12),additionalData:new TextEncoder().encode(name)},secret,body.subarray(12));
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
 return key==='all'||(key==='ready'?p.slides||p.video:!p.slides&&!p.video)
}
function action(p,key){
 const label=key==='video'?'Video':'Slides';
 const text=icon(key)+label;
 return p[key]?`<a class="btn ${key==='video'?'play':''}" href="?${key}=${p.id}${location.hash}" aria-label="${team(p)} · ${label}">${text}</a>`:`<button disabled title="${tr('暂未上线','Not yet online')}">${text}</button>`;
}
function rows(){
 app.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.mode===mode));
 const norm=s=>s.toLowerCase().replace(/[\s·、-]/g,'');
 const filtered=projects.filter(p=>matches(p,mode)&&norm([p.zh,p.en,p.code,...p.roman,...p.team].join(' ')).includes(norm(query)));
 app.querySelector('.list').innerHTML=filtered.map(p=>{
  const url=p.video?'?video='+p.id+location.hash:p.slides?'?slides='+p.id+location.hash:'';
  const preview=p.video?`<a class="preview" href="${url}" aria-label="${tr('播放','Play')} · ${p.en}"><img src="${p.poster}" alt=""><small>${p.duration}</small></a>`:p.slides?`<a class="preview" href="${url}"><img src="${p.poster}" alt="${p.en}"></a>`:'';
  const code=p.code==='自选'?tr('自选','Open'):p.code;
  return `<article class="row ${url?'':'wait'}">${preview}<div><h2>${url?'<a href="'+url+'">'+p.en+'</a>':p.en}</h2>
  <p class="sub"><span class="tag">${code}</span>${p.zh}</p><p class="team">${team(p)}</p></div>
  <div class="actions">${action(p,'slides')}${action(p,'video')}</div></article>`;
 }).join('')||`<p class="empty">${tr('没有找到匹配的项目','No matching projects')}</p>`;
}
async function video(p){
 document.title=p.en+' · Digital Humans';
 app.innerHTML=`<div class="viewer"><header class="watch-head"><div><div class="eyebrow">Digital Humans · ${back()}</div><h1>${p.en}</h1>
 <p class="note">${team(p)} · ${p.duration}</p></div><a class="btn" href="${p.video}" download>下载视频 · Download</a></header>
 <section class="stage"><video playsinline controls preload="metadata" aria-label="${p.en}" poster="${p.poster}"></video>
 <p class="error" hidden>${tr('视频暂时无法播放，请尝试下载或联系助教。','Video unavailable. Try downloading it or contact the TA.')}</p>
 <div class="bar"><div class="tools">${p.track?'<button class="cc" aria-pressed="true">English CC</button>':''}${p.slides?action(p,'slides'):''}</div>
 <button class="full">${icon('full')}全屏 · Fullscreen</button></div>
 ${p.track?'<p class="caption" lang="en"></p>':''}</section></div>`;
 const player=app.querySelector('video'),stage=app.querySelector('.stage'),full=app.querySelector('.full');
 player.onerror=()=>{app.querySelector('.error').hidden=false};
 if(p.track){
  const elem=document.createElement('track');elem.kind='captions';elem.srclang='en';elem.label='English';elem.src=await assetURL(p.id+'.vtt','text/vtt');player.append(elem);
  const cc=app.querySelector('.cc'),box=app.querySelector('.caption');
  elem.track.mode='hidden';
  elem.track.oncuechange=()=>{box.textContent=Array.from(elem.track.activeCues||[]).map(c=>c.text).join(' ')};
  cc.onclick=()=>{box.hidden=!box.hidden;cc.setAttribute('aria-pressed',String(!box.hidden))};
  document.onfullscreenchange=()=>{elem.track.mode=document.fullscreenElement&&!box.hidden?'showing':'hidden'};
 }
 full.onclick=async()=>{try{if(player.requestFullscreen)await player.requestFullscreen();else if(player.webkitEnterFullscreen)player.webkitEnterFullscreen();else await stage.requestFullscreen()}catch{full.hidden=true}};
 player.src=p.video;
}
async function reader(p){
 const pdf=await assetURL(p.id+'.pdf','application/pdf');
 document.title='PDF · '+p.en;
 app.innerHTML=`<div class="reader"><header class="pdf-head"><div class="name">${back()}<b>PDF</b><span title="${p.en}">${p.en}</span></div>
 <div class="actions"><span class="fine">${p.size} MB</span>${p.video?action(p,'video'):''}<button class="compat"></button>
 <a class="btn" href="${pdf}" download="${p.en}.pdf">Download PDF</a></div></header>
 <iframe title="${p.en}" hidden></iframe><div class="pages" hidden></div></div>`;
 const pages=app.querySelector('.pages'),frame=app.querySelector('iframe'),toggle=app.querySelector('.compat');
 function display(compat){
  frame.hidden=compat;pages.hidden=!compat;
  toggle.textContent=compat?tr('原版阅读','Native viewer'):tr('兼容阅读','Compatibility view');
  if(!compat&&!frame.hasAttribute('src'))frame.src=pdf+'#view=FitH';
  if(compat&&!pages.childElementCount){
   pages.innerHTML=Array.from({length:p.pages},(_,idx)=>`<figure><img data-file="${p.id}-${idx+1}.webp" loading="lazy" alt="Slide ${idx+1}"><figcaption>${idx+1} / ${p.pages}</figcaption></figure>`).join('');
   pages.querySelectorAll('img').forEach(async img=>{
    try{img.src=await assetURL(img.dataset.file,'image/webp')}catch{img.alt='加载失败 · Reload to retry'}
   });
  }
 }
 toggle.onclick=()=>display(pages.hidden);
 display(!navigator.pdfViewerEnabled||matchMedia('(max-width: 760px)').matches);
}
async function start(){
 if(!/^#[a-f0-9]{64}$/.test(location.hash)){
 app.innerHTML='<div class="wrap"><h1>Digital Humans · Final Projects</h1><br>请使用课程群内的完整链接。<br>Please open the full link shared in class.</div>';return;
 }
 secret=await crypto.subtle.importKey('raw',new Uint8Array(location.hash.slice(1).match(/../g).map(s=>parseInt(s,16))),{name:'AES-GCM'},false,['decrypt']);
 projects=JSON.parse(new TextDecoder().decode(await readAsset('projects.json')));
 await Promise.all(projects.filter(p=>p.video||p.slides).map(async p=>{
 const key=p.video?p.id+'.webp':p.id+'-1.webp';
 p.poster=await assetURL(key,'image/webp');
 }));

 for(const key of ['video','slides']){
  const p=projects.find(x=>x.id===params.get(key)&&x[key]);
  if(p){if(key==='video')await video(p);else await reader(p);return;}
 }
 home();setInterval(deadline,1000);
}
start().catch(()=>{app.innerHTML='<div class="wrap">加载失败 · Could not load projects. <a href="./">重新加载 · Retry</a></div>'});
