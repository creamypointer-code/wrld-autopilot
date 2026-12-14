// ==UserScript==
// @name         WRLD Listening Autopilot
// @namespace    local.wrld.autopilot
// @version      8.0.11
// @description  V8 Adaptive Intelligence: local outcome learning, listening assistance, reviewed archive research and optional desktop.
// @match        https://juicewrld.io/*
// @grant        GM_xmlhttpRequest
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_deleteValue
// @grant        GM_notification
// @connect      127.0.0.1
// @noframes
// @run-at       document-idle
// @updateURL    https://raw.githubusercontent.com/creamypointer-code/wrld-autopilot/main/wrld-autopilot.user.js
// @downloadURL  https://raw.githubusercontent.com/creamypointer-code/wrld-autopilot/main/wrld-autopilot.user.js
// ==/UserScript==
(async () => {
'use strict';
if(location.hostname!=='juicewrld.io') return;
window.wrldAchievementCompanion?.stop?.();
window.wrldAutopilot?.stop?.();
const legacyKeys=Object.keys(localStorage).filter(k=>k.startsWith('wrld-autopilot-v3:')); const KEY=legacyKeys.length===1?legacyKeys[0]:'wrld-autopilot-v3:local', norm=s=>String(s??'').normalize('NFKC').replace(/\s+/g,' ').trim().toLowerCase();
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
let saved={};try{saved=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch{}
const state={badges:saved.badges||{}, queued:saved.queued||{}, heard:saved.heard||{}, profile:saved.profile||'https://juicewrld.io/@profile', enabled:false, starting:false, scan:false, busy:false, dead:false, tab:'Listen', message:'Starting automatically; normal playback only.', count:0, queueCount:null, queueSource:null, queueTarget:Math.max(1,Math.min(50,Number(saved.queueTarget)||15)), current:null, filterVerified:false};
const prefs={mode:'achievement',versions:false,autoReturn:true,autoResume:true,autoScan:false,research70:true,gameAssist70:true,cardSync70:true,update70:true,notify70:false,presenceNotify811:true,performance70:false,autoLearn800:true,focus800:'smart',desktopResearch70:false,desktopShare70:false,eraFocus70:'auto',levelGoal70:400,theme70:'midnight',...saved.v5Prefs};let storageError70=''; const progress={unheard:{},...saved.v5Progress}; const events=[]; let retryAt=0,failures=0,fullCatalog=[], lastBadgeSync=0, badgeSyncStatus='Not checked', lastUI=0, dirty=true, owner=false, releaseLock=null, observer=null,lastScanAttempt=0;
let catalog=[], byId=new Map(), groups=new Map(), timer, lastQueue=0, lastProfile=0, observation=null, lastPath=location.pathname, lastTitle='', lastCatalogRefresh=Date.now(), summary={};
const eraNames={JUTE:'JUICED UP THE EP',AFF:'affliction',HIH:'Heartbroken In Hollywood',JW999:'JuiceWRLD 999',BDM:'BINGEDRINKINGMUSIC',ND:"NOTHING'S DIFFERENT",GBGR:'Goodbye & Good Riddance',WOD:'WRLD ON DRUGS',DRFL:'Death Race For Love',OUT:'Outsiders',POST:'Posthumous'};






function save(){try{localStorage.setItem(KEY,JSON.stringify({badges:state.badges,queued:state.queued,heard:state.heard,profile:state.profile,queueTarget:state.queueTarget,v5Prefs:prefs,v5Progress:progress}));storageError70='';}catch(e){storageError70=String(e.message||e).slice(0,160);}}
function idFrom(a){try{const u=new URL(typeof a==='string'?a:a.href,location.origin);if(u.origin===location.origin&&/^\/song\/[^/]+\/?$/.test(u.pathname))return decodeURIComponent(u.pathname.split('/')[2]);}catch{}return null;}
function node(t,txt){const x=document.createElement(t);if(txt!=null)x.textContent=txt;return x;}
function button(t,fn){const x=node('button',t);x.type='button';x.onclick=fn;return x;}
function link(t,href){const a=node('a',t);a.href=href;a.target='_blank';a.rel='noopener';return a;}
const host=node('div');host.id='wrld-autopilot-v3';host.style.cssText='position:fixed;right:16px;top:72px;width:350px;max-width:calc(100vw - 30px);z-index:2147483646';document.body.append(host);
const sh=host.attachShadow({mode:'open'}), style=node('style',`*{box-sizing:border-box}:host{font:13px system-ui;color:#eae8ef;color-scheme:dark}.panel{background:#131318;border:1px solid #413c4d;border-radius:13px;overflow:hidden;box-shadow:0 8px 30px #0009}.head,.nav,.row{display:flex;gap:7px;align-items:center;flex-wrap:wrap}.head{padding:12px;cursor:move;background:#211d2b}.head b,.grow{flex:1}.nav{padding:8px;border-bottom:1px solid #35313e}.body{padding:12px;max-height:60vh;overflow:auto}button{font:inherit;color:inherit;background:#272431;border:1px solid #4d465a;border-radius:7px;padding:6px 9px;cursor:pointer}button:hover,.on{background:#51416c}a{color:#c8b5ff}p{margin:5px 0 10px;line-height:1.5}small,.muted{color:#aaa}h3{margin:6px 0}.item{border-bottom:1px solid #333;padding:8px 0}.bar{height:5px;background:#35323e;border-radius:9px;margin:5px 0}.bar i{display:block;height:100%;background:#ae90ff;border-radius:9px}.status{border-top:1px solid #36333d;padding:9px 12px;color:#d0baff;overflow-wrap:anywhere}[hidden]{display:none!important}`);sh.append(style);
const panel=node('div'),head=node('div'),nav=node('div'),body=node('div'),status=node('div');panel.className='panel';head.className='head';nav.className='nav';body.className='body';status.className='status';let mini=false;const queueBadge=node('small','Queue: —');head.append(node('b','WRLD / V8.0.11'),queueBadge,button('Export all',exportV5),button('−',()=>{mini=!mini;nav.hidden=true;body.hidden=status.hidden=mini;}),button('×',()=>api.stop()));panel.append(head,nav,body,status);sh.append(panel);
head.onpointerdown=e=>{if(e.target.closest('button'))return;const r=host.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;head.setPointerCapture(e.pointerId);head.onpointermove=v=>{host.style.right='auto';host.style.left=Math.max(0,Math.min(innerWidth-host.offsetWidth,v.clientX-x))+'px';host.style.top=Math.max(0,Math.min(innerHeight-40,v.clientY-y))+'px';};head.onpointerup=head.onpointercancel=()=>head.onpointermove=null;};
function msg(t){if(state.message!==t){events.unshift({at:new Date().toISOString(),message:String(t).slice(0,300)});if(events.length>100)events.pop();}state.message=t;status.textContent=t;}
function visible(e){if(!e||host.contains(e)||!e.getClientRects().length||e.disabled||e.getAttribute('aria-disabled')==='true')return false;const s=getComputedStyle(e);return s.visibility!=='hidden'&&s.display!=='none';}
function labels(e){return [e.getAttribute('aria-label'),e.getAttribute('title'),e.innerText,e.textContent].map(norm).filter(Boolean);}
const controls='button,[role="button"],[role="menuitem"],[role="checkbox"],label,input[type="checkbox"]';
function findControl(names,root=document){return [...root.querySelectorAll(controls)].find(e=>visible(e)&&labels(e).some(t=>names.some(n=>typeof n==='string'?t===norm(n):n.test(t))));}
// Read only the native player queue indicator, not cumulative add actions.
function queueNumber(value){
 const t=String(value??'').trim().replace(/\s*\(Q\)\s*$/i,'').replace(/,/g,' ').replace(/(\d)\s+(?=\d{3}\b)/g,'$1').trim();
 const patterns=[/^(?:open |show |toggle |view |hide )?(?:playback |music |song )?queue\s*[:(·–-]?\s*(\d+)\s*(?:songs?|tracks?|items?|queued)?\s*\)?$/i,/^(\d+)\s*(?:songs?|tracks?|items?)?\s*(?:in (?:the )?queue|queued|up next)$/i,/^up next\s*[:(]?\s*(\d+)\s*(?:songs?|tracks?|items?)?\s*\)?$/i];
 for(const p of patterns){const m=t.match(p);if(m&&Number.isSafeInteger(+m[1]))return +m[1];}return null;
}
function readQueue(){
 const matches=[];
 for(const e of document.querySelectorAll('button,[role="button"]')){
  if(!e.getClientRects().length||host.contains(e))continue;
  const attrs=[e.getAttribute('aria-label'),e.getAttribute('title'),e.getAttribute('data-tooltip'),e.getAttribute('data-tooltip-content')].filter(Boolean);
  const name=attrs.join(' '), text=(e.innerText||'').trim(), icon=e.querySelector('svg')?.getAttribute('class')||'';
  // Queue action menus are NOT the player queue indicator.
  if(/add to|clear|remove|shuffle|search|play next|end of|from queue/i.test(name+' '+text))continue;
  const rect=e.getBoundingClientRect();const nearPlayer=rect.bottom>innerHeight-220;
  const isQueue=attrs.some(x=>/^(?:open |show |toggle |view |hide )?(?:playback |music |song )?queue(?:\b|$)/i.test(x))||(/^queue$/i.test(text))||(nearPlayer&&/list-music|list-end|list-ordered|list-plus|list-video|queue/i.test(icon));
  if(!isQueue)continue;
  const values=[...attrs,text];let count=values.map(queueNumber).find(x=>x!==null);
  if(count==null&&nearPlayer&&/^\d[\d,]*$/.test(text))count=Number(text.replace(/,/g,''));
  if(count==null&&nearPlayer){const numbers=[...e.querySelectorAll('span')].map(x=>x.textContent.trim()).filter(x=>/^\d[\d,]*$/.test(x));const unique=[...new Set(numbers)];if(unique.length===1)count=Number(unique[0].replace(/,/g,''));}
  if(Number.isSafeInteger(count)&&count>=0)matches.push({count,source:'Native player indicator',element:e,nearPlayer});
 }
 const preferred=matches.some(x=>x.nearPlayer)?matches.filter(x=>x.nearPlayer):matches;
 if(preferred.length&&new Set(preferred.map(x=>x.count)).size===1)return preferred[0];
 // A labelled count in an open Up next panel is another explicit source.
 for(const e of document.querySelectorAll('h1,h2,h3,h4,[role="heading"]')){if(!e.getClientRects().length)continue;const t=e.innerText||'';if(!/^up next\b/i.test(t.trim()))continue;const n=queueNumber(t);if(n!==null)return {count:n,source:'Native Up next heading',element:e};}
 return null;
}
function syncQueue(){const q=readQueue();const next=q?.count??null,changed=next!==state.queueCount;state.queueCount=next;state.queueSource=q?.source??null;queueBadge.textContent='Queue: '+(next===null?'—':next);const el=sh.getElementById('wrld-live-queue');if(el)el.textContent=next===null?'Active queue: unavailable (native count not exposed)':'Active queue: '+next+' / '+state.queueTarget+' target';return changed;}
function exactText(text,root=document){return [...root.querySelectorAll('span,div,label,p,h1,h2,h3,h4,button')].filter(e=>visible(e)&&norm(e.innerText)===norm(text)).sort((a,b)=>a.children.length-b.children.length)[0];}
async function waitFor(fn,ms=3500){const end=Date.now()+ms;while(!state.dead&&Date.now()<end){const v=fn();if(v)return v;await sleep(150);}return null;}
function textOf(e){return e?.innerText||'';}
function route(path){if(location.pathname===path)return true;const a=[...document.querySelectorAll('a[href]')].find(a=>{try{return new URL(a.href).pathname===path&&visible(a);}catch{return false;}});if(!a)return false;a.click();return true;}
function diagnostic(){const out={path:location.pathname,queueCount:state.queueCount,queueSource:state.queueSource,filterVerified:state.filterVerified,controls:[...document.querySelectorAll(controls)].filter(visible).map(e=>({text:(e.innerText||'').slice(0,70),aria:e.getAttribute('aria-label'),title:e.getAttribute('title'),role:e.getAttribute('role')})).filter(x=>x.text||x.aria||x.title).slice(0,180),sampleRows:[...document.querySelectorAll('a[href^="/song/"]')].filter(visible).slice(0,4).map(a=>({id:idFrom(a),parents:[a.parentElement,a.parentElement?.parentElement,a.parentElement?.parentElement?.parentElement].map(e=>({tag:e?.tagName,role:e?.getAttribute('role'),buttons:[...(e?.querySelectorAll(controls)||[])].map(b=>labels(b).slice(0,2)).slice(0,8)}))}))};console.log('WRLD_AUTOPILOT_DIAGNOSTIC',JSON.stringify(out,null,2));return out;}
const api=window.wrldAutopilot={stop(){state.dead=true;state.enabled=false;state.scan=false;prefs.autoResume=false;save();clearInterval(timer);observer?.disconnect();releaseLock?.();host.remove();if(window.wrldAutopilot===api)delete window.wrldAutopilot;},diagnostic,start:()=>start(),pause:()=>{state.enabled=false;state.scan=false;prefs.autoResume=false;save();releaseLock?.();msg("Paused; the site's existing music queue keeps playing.");render();},scanBadges:()=>scanBadges(),state};
function family(s){return s?.family||s?.id||'';}
function duration(s){return s?.duration||200;}
let titleIndex=new Map();
let loadingCatalog=null;
function loadCatalog(){if(loadingCatalog)return loadingCatalog;loadingCatalog=loadCatalogInner().finally(()=>{loadingCatalog=null;});return loadingCatalog;}
let indexData=null,indexAt=0,indexLoading=null,indexProjects718=new Map();
function loadIndex(){
 if(indexData&&Date.now()-indexAt<15*60000)return Promise.resolve(indexData);
 if(indexLoading)return indexLoading;
 indexLoading=(async()=>{
  const entry=performance.getEntriesByType('resource').map(r=>r.name).reverse().find(s=>{try{const u=new URL(s);return u.origin===location.origin&&u.pathname==='/api/index';}catch{return false;}});
  const urls=[...new Set([entry||'/api/index','/api/index'])];let last='Unavailable';
  for(const url of urls){try{const r=await fetch(url,{credentials:'omit',signal:AbortSignal.timeout(15000)});if(!r.ok)throw Error('HTTP '+r.status);const j=await r.json();if(!Array.isArray(j.songs)||!j.songs.length||!j.songs.some(s=>s.id&&s.t&&s.e))throw Error('Unexpected index format');indexData=j.songs;indexProjects718=new Map((Array.isArray(j.projects)?j.projects:[]).filter(p=>p?.slug&&p?.name).map(p=>[p.slug,p.name]));indexAt=Date.now();return indexData;}catch(e){last=e.message;}}
  throw Error('Public index: '+last);
 })().finally(()=>{indexLoading=null;});return indexLoading;
}
function fromIndex(s){
 const parts=String(s.d||'').split(':').map(Number);const duration=parts.length===2&&parts.every(Number.isFinite)?parts[0]*60+parts[1]:0;
 return {id:s.id,title:s.t,era:s.e,quality:s.q||'',rank:Number.isFinite(s.rank)?s.rank:null, family:s.vk?(s.e+'|'+s.vk):s.id,status:s.s==='unreleased'?'leaked':s.s,date:s.out||'',duration,version:[s.ty,s.vl].filter(Boolean).join(' · '),full:!!s.full};
}
async function loadCatalogInner(){
 const key='wrld-autopilot-catalog-v4';let cached;try{cached=JSON.parse(localStorage.getItem(key)||'null');}catch{}
 try{const raw=await loadIndex();fullCatalog=raw.map(x=>({id:x.id,title:x.t,era:x.e,status:x.s,full:x.full===1,version:x.ty||''}));catalog=raw.filter(s=>s.id&&s.t&&s.full===1&&['released','unreleased'].includes(s.s)&&!/stem edit|session edit/i.test(s.ty||'')).map(fromIndex);if(!catalog.length)throw Error('No full tracks found');try{localStorage.setItem(key,JSON.stringify({at:Date.now(),rows:catalog}));}catch{}}
 catch(e){if(!cached?.rows?.length){const rows=await restoreCatalog().catch(()=>[]);if(!rows.length)throw e;cached={rows};}catalog=cached.rows;msg('Using saved public catalog — live index unavailable.');}
 byId=new Map(catalog.map(s=>[s.id,s])); titleIndex=new Map();for(const s of catalog){const k=norm(s.title);if(!titleIndex.has(k))titleIndex.set(k,[]);titleIndex.get(k).push(s);} persistCatalog(catalog).catch(()=>{});groups=new Map();for(const s of catalog){if(!groups.has(s.era))groups.set(s.era,new Set());groups.get(s.era).add(family(s));}
 render();
}
// The native tracker filter is the authority: never infer that an unobserved song is unplayed.
function filterButton(){return findControl(['Filters',/^filters(?:\s*,?\s*\d+\s*(?:on|active|applied)?)$/i]);}
function trackerReady(){return location.pathname.startsWith('/tracker')&&!!filterButton();}
function filterChip(){return [...document.querySelectorAll('button,[role="button"],a')].find(e=>visible(e)&&!e.closest('[role="dialog"],[role="menu"],[role="checkbox"]')&&labels(e).some(t=>/^remove filter:\s*not played yet$/i.test(t)||(!e.hasAttribute('aria-checked')&&!e.querySelector('input[type=checkbox]')&&/^not played yet\s*[×✕x]$/i.test(t))));}
function syncFilter(){state.filterVerified=!!(trackerReady()&&filterChip());return state.filterVerified;}
function activeToggle(e){const c=e?.matches('input')?e:e?.querySelector('input[type="checkbox"]');return !!(c?.checked||e?.getAttribute('aria-checked')==='true'||e?.getAttribute('aria-pressed')==='true'||e?.getAttribute('data-state')==='checked');}

const filter809={failures:0,retryAt:0,options:[],status:'Waiting for native filter'};
function filterLabel809(value){
 return /^(?:not played yet|unplayed|never played)(?:\s*(?:\([\d,]+\)|[\d,]+(?:\s+(?:songs|tracks|results))?))?$/.test(norm(value));
}
function filterControlNames809(e){
 const refs=String(e.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>document.getElementById(id)?.textContent||'');
 const associated=e.labels?[...e.labels].map(l=>l.textContent):[];
 return [...labels(e),...refs,...associated].map(norm).filter(Boolean);
}
function filterOption809(){
 const candidates=[...document.querySelectorAll('input[type="checkbox"],label,button,[role="button"],[role="checkbox"],[role="menuitemcheckbox"],[role="radio"],[role="menuitemradio"],[role="switch"],[role="option"]')].filter(visible).filter(e=>!e.closest('[hidden],[aria-hidden="true"],[inert]')&&filterControlNames809(e).some(filterLabel809));
 const targets=[...new Set(candidates.map(e=>{
  if(e.matches('label')&&e.control&&!e.control.disabled)return e.control;
  const child=[...e.querySelectorAll('input[type="checkbox"],[role="checkbox"],[role="menuitemcheckbox"],[role="radio"],[role="switch"]')].filter(x=>!x.disabled);
  return child.length===1?child[0]:e;
 }))].filter(e=>!e.disabled&&e.getAttribute('aria-disabled')!=='true');
 const unique=targets.filter(e=>!targets.some(x=>x!==e&&e.contains(x)));
 filter809.options=candidates.slice(0,15).map(e=>({tag:e.tagName,role:e.getAttribute('role'),labels:filterControlNames809(e).slice(0,4),checked:activeToggle(e)}));
 return unique.length===1?unique[0]:null;
}
function filterDelay809(n){return Math.min(15*60000,30000*2**Math.min(Math.max(0,n-1),5));}
function filterReset809(){filter809.failures=0;filter809.retryAt=0;filter809.status='Native filter confirmed';}
function filterFail809(message){
 filter809.failures++;filter809.retryAt=Date.now()+filterDelay809(filter809.failures);
 filter809.status=message;recordLearn800('filter','not played yet',false,message);
 throw Error(message);
}
async function ensureUnplayed(){
 if(!trackerReady())throw Error('Open Tracker in this tab to enable queueing.');
 if(filterChip()){state.filterVerified=true;filterReset809();return;}
 if(Date.now()<filter809.retryAt)return;
 const f=filterButton();if(!f)return filterFail809('Tracker filter button unavailable');
 const safe=()=>!checkPresence601()&&!state.dead&&state.enabled&&owner;
 if(!safe())return;
 let item=filterOption809();
 if(!item&&f.getAttribute('aria-expanded')!=='true'){f.click();item=await waitFor(filterOption809,6000);}
 else if(!item)item=await waitFor(filterOption809,6000);
 if(!safe())return;
 if(!item)return filterFail809('Not played yet control not uniquely recognized. Open Filters and select it manually.');
 if(!activeToggle(item))item.click();
 let chip=await waitFor(filterChip,2200);
 if(!chip&&safe()){
  const scope=item.closest('[role="dialog"],[role="menu"],[role="popover"],[data-state="open"]');
  const apply=scope&&findControl(['Apply filters','Apply','Show results',/^show \d+ (songs|results)$/],scope);
  if(apply)apply.click();
  chip=await waitFor(filterChip,5000);
 }
 if(!chip)return filterFail809('Cannot confirm native unheard filter; no tracks queued.');
 state.filterVerified=true;
 if(f.getAttribute('aria-expanded')==='true'&&visible(f)&&safe()){f.click();await sleep(200);}
 if(!filterChip())return filterFail809('Unheard filter no longer verified; no tracks queued.');
 filterReset809();recordLearn800('filter','not played yet',true,'Native filter chip confirmed');
}
function profileGoal809(b,stats,evidence,profileAt){
 if(!b)return null;
 let value=null;
 if(/^(?:reach [\d,]+ plays\.)$/i.test(b.description||''))value=stats?.plays;
 else if(/^play [\d,]+ different songs\.$/i.test(b.description||''))value=evidence?.unique;
 else if(/^listen for [\d,]+ hours? in all\.$/i.test(b.description||'')&&Number.isFinite(stats?.minutes))value=Math.floor(stats.minutes/60);
 const at=/different songs/i.test(b.description||'')?evidence?.at:profileAt;
 if(!Number.isFinite(value)||!Number.isFinite(at)||at<=Number(b.at||0)||!Number.isFinite(b.target)||b.done)return {current:b.current,source:'Achievement detail · last observed'};
 return {current:Math.min(b.target,Math.max(0,value)),source:'Latest profile total · badge unlock not verified'};
}
function rows(){const out=[];for(const a of document.querySelectorAll('a[href*="/song/"]')){if(!visible(a))continue;const id=idFrom(a),song=byId.get(id);if(!id||!song||song.status==='session'||/stem edit|session edit/i.test(song.version))continue;let r=a.closest('tr,[role="row"]');if(!r){let p=a.parentElement;for(let i=0;p&&i<7;i++,p=p.parentElement){const ids=new Set([...p.querySelectorAll('a[href*="/song/"]')].map(idFrom).filter(Boolean));if(ids.size>1)break;if([...p.querySelectorAll('button,[role="button"]')].some(b=>visible(b)&&(labels(b).some(t=>/more|actions|options|menu|queue|\.\.\.|…/.test(t))||/ellipsis|more-horizontal|more-vertical|list-plus/i.test(b.querySelector('svg')?.getAttribute('class')||'')))){r=p;break;}}}if(r)out.push({song,row:r});}return [...new Map(out.map(x=>[x.song.id,x])).values()];}
function recent(s){const now=new Date();return s.status==='leaked'&&[now.toISOString().slice(0,10),new Date(+now-86400000).toISOString().slice(0,10)].includes(s.date);}
function chooseEra56(eras, sizes, recentEmpty, now, preferred, current){
 const available=eras.filter(e=>!(recentEmpty[e]>now));
 if(available.includes(current))return current;
 if(available.includes(preferred))return preferred;
 return available.sort((a,b)=>(sizes[a]??9999)-(sizes[b]??9999)||a.localeCompare(b))[0]||null;
}

const era56=progress.era56 ||= {target:null,emptyUntil:{},notes:{},lastSwitch:0};
era56.emptyUntil ||= {};era56.notes ||= {};
if(!era56.migrated707){era56.emptyUntil={};era56.target=null;era56.migrated707=true;}
if(!era56.migrated704){era56.emptyUntil={};era56.target=null;era56.migrated704=true;}
if(!era56.migrated703){era56.emptyUntil={};era56.target=null;era56.migrated703=true;}
if(!era56.migrated605){era56.emptyUntil={};era56.target=null;era56.migrated605=true;}
if(!era56.migrated603){for(const e of Object.keys(era56.notes)){if(/selector not verified|option not recognized|picker not recognized|selection not verified/i.test(era56.notes[e])){delete era56.emptyUntil[e];delete era56.notes[e];}}era56.migrated603=true;}
if(!era56.migrated720){era56.target=null;era56.emptyUntil={};era56.migrated720=true;}
if(!era56.migrated728){era56.emptyUntil={};era56.target=null;era56.migrated728=true;}
let search56={key:'',tries:0,signature:'',stable:0};
function eraAliases56(e){const aliases={GBGR:['GB&GR','GB & GR'],HIH:['HIH 999','HIH 9 9 9','Heartbroken In Hollywood 9 9 9','Heartbroken In Hollywood'],JW999:['JW 999','JW 9 9 9','JuiceWRLD 9 9 9','JuiceWRLD 999'],ND:["ND </3","NOTHING'S DIFFERENT </3","NOTHING'S DIFFERENT"]};return [e,eraNames[e],...(aliases[e]||[])].filter(Boolean).map(norm);}
function eraLabel603(label,aliases){const n=String(label??"").normalize("NFKC").replace(/\s+/g," ").trim().toLowerCase();return aliases.some(a=>{if(n===a||n===a+" era"||n==="era: "+a)return true;if(!n.startsWith(a))return false;return /^\s*[\d,]+(?:\s+(?:songs?|tracks?))?$/.test(n.slice(a.length));});}
function eraText56(e,t){return eraLabel603(t,eraAliases56(e));}
function captureEra602(e,p){const options=[...document.querySelectorAll('[role="option"],[role="menuitem"],[role="menuitemradio"],[role="listbox"] button,[role="menu"] button')].filter(visible).slice(0,40).map(x=>({role:x.getAttribute('role'),labels:labels(x).map(clean54),selected:x.getAttribute('aria-selected')}));health60.eraSelector={at:Date.now(),target:e,picker:labels(p).map(clean54),options};noteIncident60('era-selector','Could not verify era selector for '+e);}
function multiEra73(label){return /^\d+\s+eras?$/.test(String(label??"").trim().toLowerCase());}
function selectedOption73(v){return v==="true";}
function eraPicker56(){
 const root=document.querySelector('main')||document.body;
 const controls=[...root.querySelectorAll('button,[role="combobox"],select,[role="button"]')].filter(visible);
 const native=controls.filter(el=>el.matches('select')&&[...el.options].some(o=>norm(o.textContent)==='every era'));if(native.length)return native.length===1?native[0]:null;
 const explicit=controls.filter(el=>labels(el).some(t=>t==='every era'||t==='all eras'||/^select (an )?era$|^filter by era$/.test(t)||Object.keys(eraNames).some(e=>t.startsWith('era:')&&eraText56(e,t))));
 if(explicit.length)return explicit.length===1?explicit[0]:null;
 const fallback=controls.filter(el=>(el.getAttribute('aria-haspopup')||el.hasAttribute('aria-expanded')||el.getAttribute('role')==='combobox')&&labels(el).some(t=>multiEra73(t)||Object.keys(eraNames).some(e=>eraText56(e,t))));return fallback.length===1?fallback[0]:null;
}
function selectedEra56(p){if(!p)return null;const texts=p.matches('select')?[p.selectedOptions[0]?.textContent]:labels(p);return Object.keys(eraNames).find(e=>texts.some(t=>eraText56(e,t)))||null;}
function target56(){
 const sizes=Object.fromEntries([...groups].map(([e,g])=>[e,g.size]));
 const excluded=exclusion726();const eligible=new Set(catalog.filter(s=>unheard726(s,excluded)&&goalMatch726(s)).map(s=>s.era));const eras=Object.keys(eraNames).filter(e=>sizes[e]>0&&eligible.has(e));
 const closest=state.badges['Era complete']?.done?null:Object.keys(eraNames).find(e=>eraText56(e,state.badges['Era complete']?.closest));
 if(prefs.eraFocus70!=='auto'&&eras.includes(prefs.eraFocus70)){era56.target=era56.emptyUntil[prefs.eraFocus70]>Date.now()?null:prefs.eraFocus70;return era56.target;}
 const ranked=rankMissionEras728(catalog.filter(s=>unheard726(s,excluded)&&goalMatch726(s)),eras,era56.emptyUntil,Date.now(),era56.target);const preferred=mission726.goal?.kind==='card'?ranked[0]:closest||ranked[0];era56.target=chooseEra56(eras,sizes,era56.emptyUntil,Date.now(),preferred,era56.target);
 return era56.target;
}
function rankMissionEras728(songs,eras,cooldowns,now,previous){
 const counts=new Map();for(const t of songs){if(!counts.has(t.era))counts.set(t.era,new Set());counts.get(t.era).add(family(t));}
 return eras.filter(e=>!(cooldowns[e]>now)&&counts.get(e)?.size).sort((a,b)=>(counts.get(b).size-counts.get(a).size)+2*(learningScore800('era',b)-learningScore800('era',a))||Number(b===previous)-Number(a===previous)||a.localeCompare(b));
}
function availableEraOptions707(entries,target){
 return Array.isArray(entries)&&entries.length>0&&entries.every(x=>x&&typeof x.era==='string'&&typeof x.selected==='boolean')&&new Set(entries.map(x=>x.era)).size===entries.length&&entries.some(x=>x.era===target);
}
function planEraToggle704(target,entries){
 if(!availableEraOptions707(entries,target))return null;
 const t=entries.find(x=>x.era===target);if(!t)return null;
 if(!t.selected)return {era:target,selected:true};
 const other=entries.find(x=>x.era!==target&&x.selected);
 return other?{era:other.era,selected:false}:{done:true};
}
async function selectEra56(e){
 const p=eraPicker56();if(!p){era56.notes[e]='Era picker not recognized';noteIncident60('era-picker','Era filter control not recognized');return false;}
 if(selectedEra56(p)===e)return true;
 const canAct=()=>state.enabled&&!state.dead&&owner&&!checkPresence601()&&trackerReady()&&!!filterChip();
 if(!canAct())return false;
 if(p.matches('select')){
  const options=[...p.options].filter(o=>eraText56(e,o.textContent));if(options.length!==1)return false;p.value=options[0].value;p.dispatchEvent(new Event('change',{bubbles:true}));
  if(!await waitFor(()=>selectedEra56(eraPicker56())===e,3000)){captureEra602(e,p);return false;}
 }else{
  const readOptions=()=>{const out=[];for(const el of document.querySelectorAll('[role="option"]')){
   if(!visible(el))continue;const eras=Object.keys(eraNames).filter(k=>labels(el).some(t=>eraText56(k,t)));if(eras.length!==1)continue;
   const v=el.getAttribute('aria-selected');if(v!=='true'&&v!=='false')return null;out.push({era:eras[0],selected:v==='true',el});
  }return availableEraOptions707(out,e)?out:null;};
  const open=async()=>{const el=eraPicker56();if(!el||!canAct())return null;if(el.getAttribute('aria-expanded')!=='true')el.click();return await waitFor(readOptions,2200);};
  const close=()=>{const el=eraPicker56();if(canAct()&&el?.getAttribute('aria-expanded')==='true')el.click();};
  let entries=await open();if(!entries){captureEra602(e,eraPicker56()||p);close();return false;}
  let verified=false;
  for(let i=0;i<=Object.keys(eraNames).length;i++){
   if(!canAct())return false;
   if(selectedEra56(eraPicker56())===e){verified=true;break;}
   const plan=planEraToggle704(e,entries);if(!plan)break;if(plan.done){const picker=eraPicker56();verified=selectedEra56(picker)===e||!!picker&&labels(picker).some(t=>/^1 era$/.test(t));break;}
   const entry=entries.find(x=>x.era===plan.era);if(!entry?.el.isConnected||!visible(entry.el))break;
   entry.el.click();
   if(await waitFor(()=>selectedEra56(eraPicker56())===e,350)){verified=true;break;}
   entries=readOptions();if(!entries)entries=await open();if(!entries)break;
   const actual=entries.find(x=>x.era===plan.era);if(actual?.selected!==plan.selected)break;
  }
  if(!verified){captureEra602(e,eraPicker56()||p);close();return false;}
  close();
 }
 era56.lastSwitch=Date.now();search56={key:e,tries:0,signature:'',stable:0};await sleep(550);return true;
}
function listSignature56(e){return rows().filter(x=>x.song.era===e).map(x=>x.song.id).sort().join('|');}
async function seekMore56(e){
 if(search56.key!==e)search56={key:e,tries:0,signature:'',stable:0};
 const sig=listSignature56(e);if(sig===search56.signature)search56.stable++;else{search56.signature=sig;search56.stable=0;}
 if(search56.tries>=24||search56.stable>=4||!state.enabled||!owner||!activeQueue726()||checkPresence601())return false;
 const root=document.querySelector('main')||document.body;
 const more=findControl(['Load more','Show more songs','Load more songs','Show next page','Next page'],root);
 if(more){search56.tries++;more.click();await sleep(800);return true;}
 const sample=rows().find(x=>x.song.era===e)?.row;
 let scroll=sample?.parentElement||root;
 while(scroll&&scroll!==document.body&&scroll!==document.documentElement){const style=getComputedStyle(scroll);if(/auto|scroll/.test(style.overflowY)&&scroll.scrollHeight>scroll.clientHeight+10)break;scroll=scroll.parentElement;}
 if(!scroll||scroll===document.body||scroll===document.documentElement)scroll=document.scrollingElement;
 if(scroll&&scroll.scrollTop+scroll.clientHeight<scroll.scrollHeight-5){search56.tries++;const old=scroll.scrollTop;scroll.scrollBy({top:Math.max(300,scroll.clientHeight*.8),behavior:'instant'});await sleep(650);if(Math.abs(scroll.scrollTop-old)>2){search56.stable=0;return true;}}
 return false;
}
function deferEra56(e,reason,delay=15*60000){recordLearn800('era',e,false,reason);era56.notes[e]=reason;era56.emptyUntil[e]=Date.now()+delay;era56.target=null;search56={key:'',tries:0,signature:'',stable:0};save();}


const goals711=progress.goals711 ||= {handle:'',cards:[],at:0,liked:{}};
goals711.liked ||= {};
let metaSource711=null,metaMap711=new Map();
function metadata711(id){if(metaSource711!==indexData){metaSource711=indexData;metaMap711=new Map((indexData||[]).map(x=>[x.id,x]));}return metaMap711.get(id)||{};}
function parseCardGoal711(label){
 const m=String(label||'').replace(/\s+/g,' ').trim().match(/^(.+?):\s*(.+?),\s*\+([\d,]+)\s*XP$/i);
 if(!m)return null;const desc=m[2],p=desc.match(/,\s*([\d,]+) of ([\d,]+) songs$/i);
 const type=/one more song from this era/i.test(desc)?'era':/one more song they produced/i.test(desc)?'producer':/release day/i.test(desc)?'release':'other';
 return {name:m[1],description:desc,type,xp:Number(m[3].replace(/,/g,'')),current:p?Number(p[1].replace(/,/g,'')):null,target:p?Number(p[2].replace(/,/g,'')):null};
}
function collectionCount724(text){const m=String(text||'').match(/\bYour collection\s+([\d,]+)\s+of\s+([\d,]+)\s+cards collected\b/i);if(!m)return null;const count=Number(m[1].replace(/,/g,'')),total=Number(m[2].replace(/,/g,''));return Number.isSafeInteger(count)&&Number.isSafeInteger(total)&&count>=0&&total>0&&count<=total?{count,total}:null;}
function captureGoals711(){
 const handle=new URL(state.profile).pathname;
 if(goals711.handle!==handle){goals711.handle=handle;goals711.cards=[];goals711.liked={};goals711.at=0;}
 const path=location.pathname.replace(/\/$/,''),count=collectionCount724((document.querySelector('main')||document.body).innerText),collection=handle!=='/@profile'&&(path==='/collection/'+handle.slice(1)||path==='/collection'&&!!count),own=(path===handle&&ownProfile55())||collection;
 if(!own)return;
 if(collection&&count){progress.collection724={...count,handle,at:Date.now()};save();}
 const lists=[...document.querySelectorAll('ul[aria-label="Almost earned"]')].filter(visible);
 if(!lists.length)return;
 const cards=[...new Map(lists.flatMap(x=>[...x.querySelectorAll('a[aria-label]')].filter(visible).map(e=>parseCardGoal711(e.getAttribute('aria-label'))).filter(Boolean)).map(g=>[g.name+'|'+g.type,g])).values()];
 goals711.cards=cards;goals711.at=Date.now();save();if(cards.length&&!indexData&&!indexLoading)loadIndex().catch(()=>{});
}
function goalMatch711(g,s,raw){
 if(g.type==='era')return eraText56(s.era,g.name);
 if(g.type==='producer')return String(raw?.pr||'').split(/[,;]/).some(p=>norm(p)===norm(g.name));
 if(g.type==='release')return s.status==='released'&&!!raw?.pj&&!!indexProjects718.get(raw.pj)&&norm(indexProjects718.get(raw.pj))===norm(g.name);
 return false;
}
function sameGoalDay718(a,b){return new Date(a).toDateString()===new Date(b).toDateString();}
function activeCardGoals711(){const now=Date.now();return goals711.handle===new URL(state.profile).pathname&&now-goals711.at<3600000?goals711.cards.filter(g=>g.type!=='release'||sameGoalDay718(goals711.at,now)):[];}
function cardMode718(){return ['achievement','cards'].includes(prefs.mode);}
function goalScore718(goals){return goals.reduce((n,g)=>n+(g.type==='release'?100000:8000)+Math.max(0,Math.min(1000,Number(g.xp)||0))*100,0)+Math.max(0,goals.length-1)*4000;}
function plannedGoals718(native){
 const ids=new Set(native?.ids||[]), now=Date.now();
 for(const title of native?.titles||[]){const hits=titleIndex.get(title)||[];if(hits.length===1)ids.add(hits[0].id);}
 for(const [id,v] of Object.entries(state.queued)){if(v?.confirmed&&now-v.at<24*3600000&&!state.heard[id]&&!listening708.native[id]&&(!native?.complete||native.ids.has(id)||native.titles.has(norm(v.title))||norm(state.current)===norm(v.title)))ids.add(id);}
 const playing=titleIndex.get(norm(playerTitle602()))||[];if(playing.length===1)ids.add(playing[0].id);
 for(const [id,at] of Object.entries(listening708.native))if(Number(at)>=goals711.at)ids.add(id);
 const tracks=[...ids].map(id=>byId.get(id)).filter(Boolean);
 return activeCardGoals711().filter(g=>!tracks.some(t=>goalMatch711(g,t,metadata711(t.id))));
}
function matchingGoals718(s,goals){const raw=metadata711(s.id);return goals.filter(g=>goalMatch711(g,s,raw));}
function goalBonus711(s,open){
 if(!cardMode718())return {score:0,reasons:[]};
 const unplanned=matchingGoals718(s,open||plannedGoals718());
 let score=goalScore718(unplanned),reasons=unplanned.map(g=>(g.type==='release'?'Release day: ':'Near card: ')+g.name+' (+'+g.xp+' potential XP)');
 if(unplanned.length>1)reasons.push('Multi-card overlap: '+unplanned.length+' goals');
 for(const [name,eligible] of [['Encyclopedia',true],['Every corner',true],['Vault diver',s.status==='leaked'],['Vault emptied',s.status==='leaked'],['Leak hunter',s.status==='leaked']]){
  const b=state.badges[name];if(eligible&&b&&!b.done&&Number.isFinite(b.current)&&Number.isFinite(b.target)&&b.current<b.target){score+=Math.max(50,1200/(b.target-b.current));reasons.push(name+' possible progress');}
 }
 return {score,reasons};
}
function preferredGoalEra711(eras){
 if(!cardMode718()||!activeCardGoals711().length)return null;
 const open=plannedGoals718(nativeQueueIdentities());if(!open.length)return null;
 const evidence=combinedEvidence710(),available=new Set(eras.filter(e=>!(era56.emptyUntil[e]>Date.now())));
 let best=null,high=0;for(const t of catalog){if(!available.has(t.era)||state.heard[t.id]||listening708.native[t.id]||evidence[t.id]?.count>0)continue;
 const score=goalScore718(matchingGoals718(t,open));if(score>high){high=score;best=t.era;}}
 return best;
}
function renderGoalHub711(root){
 const fresh=activeCardGoals711(),age=goals711.at?Math.round((Date.now()-goals711.at)/60000):null;
 root.append(node('p','Listening priorities combine unfinished achievements and recently observed near-card goals.'),link('Refresh card goals','/collection/'+new URL(state.profile).pathname.slice(1)),node('small',age===null?'No card goals observed yet.':'Last observed '+age+' minutes ago'+(fresh.length?'':' · refresh before prioritizing.')));
 const open=plannedGoals718(nativeQueueIdentities());
 for(const g of [...fresh].sort((a,b)=>Number(b.type==='release')-Number(a.type==='release')||b.xp-a.xp)){root.append(node('b',g.name+' · +'+g.xp+' XP'),node('p',g.description));if(!open.some(x=>x.name===g.name&&x.type===g.type))root.append(node('small','Already planned or locally heard since capture · refresh collection to confirm.'));if(g.type==='release')root.append(node('small','Time-limited: exact catalog edition only. If already played, open the track and listen manually.'));}
 if(fresh.length){root.append(node('h3','Best card listening candidates'),node('small','Release-day first, then combined card XP and overlapping goals. Native unplayed filter remains required for automatic queue additions. Existing queue is never reordered.'));
 const evidence=combinedEvidence710();const picks=catalog.map(t=>({t,goals:matchingGoals718(t,open)})).filter(x=>x.goals.length&&(x.goals.some(g=>g.type==='release')||(!state.heard[x.t.id]&&!listening708.native[x.t.id]&&!(evidence[x.t.id]?.count>0)))).sort((a,b)=>goalScore718(b.goals)-goalScore718(a.goals)||duration(a.t)-duration(b.t)||a.t.title.localeCompare(b.t.title));
 for(const x of picks.slice(0,12))root.append(link(x.t.title,'/song/'+encodeURIComponent(x.t.id)),node('small',x.goals.map(g=>g.name).join(' + ')+' · +'+x.goals.reduce((n,g)=>n+g.xp,0)+' potential XP'+(x.goals.length>1?' · '+x.goals.length+' goals':'')+' · verify listening credit'),node('p'));
 if(!picks.length)root.append(node('small','No unmatched eligible catalog candidates identified. Refresh collection or inspect the native card links.'));}
 root.append(node('h3','Song likes'),node('small','Choose songs you actually enjoy. Likes are never submitted automatically; use the native heart after reviewing.'));
 const picks=trackerReady()&&filterChip()?candidates().slice(0,8):[];
 for(const x of picks){const likes=[...x.row.querySelectorAll('button[aria-label][title="Add to liked songs"]')].filter(visible).filter(b=>norm(b.getAttribute('aria-label'))===norm('Like '+x.song.title));if(likes.length!==1)continue;root.append(link(x.song.title,'/song/'+encodeURIComponent(x.song.id)),button('Like this song',()=>{if(!likes[0].isConnected||!visible(likes[0])||likes[0].getAttribute('title')!=='Add to liked songs'||norm(likes[0].getAttribute('aria-label'))!==norm('Like '+x.song.title))return msg('Like state changed; refresh and review.');likes[0].click();msg('Like requested for '+x.song.title+'; check native heart.');}));}
 root.append(node('h3','Other goals'),node('p','Use Playlist studio for full-library drafts, Game intelligence for practice, and Song facts for evidence-based archive suggestions.'));
}

function priority(s,counts,openGoals){
 const era=state.badges['Era complete'],closest=norm(era?.closest||''), target=norm(eraNames[s.era]);const eligible=(groups.get(s.era)?.size||0)>=10;
 const total=groups.get(s.era)?.size||999;const why=['Native unheard filter · discography completion'];let score=0;
 if(eligible&&(!era?.done||!state.badges.Perfectionist?.done)){score+=1000-Math.min(900,total*3);why.push('Possible Perfectionist progress: '+(eraNames[s.era]||s.era)+' (official remaining count unknown)');}
 if(closest&&target===closest&&!era?.done){score+=5000;why.push('Closest era: '+era.closest);}
 if(recent(s)&&!state.badges['Leak day']?.done){score+=12000;why.push('Possible Leak day: surfaced-date match');}
 if(prefs.mode==='completion')score=(s.status==='released'?1:0)+(recent(s)?10:0);
 if(prefs.mode==='rare'){score+=(s.status==='leaked'?1500:0);why.push('Unreleased discovery (not verified deep-cut rank)');}
 if(prefs.mode==='balanced')score=score*.5+(s.status==='released'?200:0);
 if(!unheard726(s))return {score:-Infinity,why:'Known listening history'};
 const extra=goalBonus711(s,openGoals);score+=extra.score;why.push(...extra.reasons);score-=duration(s)/10000;return {score,why:why.join(' · ')};
}
function queueLabel54(label){const m=String(label||'').trim().match(/^Remove (.+) from queue$/i);return m?norm(m[1]):null;}
function nativeQueueIdentities(){
 const tab=[...document.querySelectorAll('[role="tab"]')].find(e=>visible(e)&&labels(e).includes('queue')&&e.getAttribute('aria-selected')==='true');
 const region=tab&&(document.getElementById(tab.getAttribute('aria-controls')||'')||[...document.querySelectorAll('[role="tabpanel"]')].find(e=>visible(e)&&e.getAttribute('aria-labelledby')===tab.id));
 const scope=region&&visible(region)?region:document;
 const removes=[...scope.querySelectorAll('button[aria-label],[role="button"][aria-label]')].filter(visible).map(e=>({e,title:queueLabel54(e.getAttribute('aria-label'))})).filter(x=>x.title);
 const count=readQueue()?.count;
 const ids=new Set(),titles=new Set();
 for(const {e,title} of removes){titles.add(title);const row=e.closest('[role="row"],li')||e.parentElement?.parentElement;const links=[...new Set([...(row?.querySelectorAll('a[href*="/song/"]')||[])].map(idFrom).filter(Boolean))];if(links.length===1)ids.add(links[0]);const matches=titleIndex.get(title)||[];if(matches.length===1)ids.add(matches[0].id);}
 if(region){for(const a of region.querySelectorAll('a[href*="/song/"]')){const id=idFrom(a);if(id)ids.add(id);}for(const t of (region.innerText||'').split('\n').map(norm).filter(Boolean))titles.add(t);}
 const known=!!region||removes.length>0||count===0;
 return {ids,titles,known,complete:count===0||(Number.isInteger(count)&&(removes.length===count||(!!region&&ids.size===count))),removeCount:removes.length,source:removes.length?'Native remove controls':'Native queue panel'};
}
async function ensureQueueView(){
 let q=nativeQueueIdentities();if(q.complete)return q;
 const b=readQueue()?.element;if(!b||!visible(b)||!b.matches('button,[role="button"]'))return q;
 const already=[...document.querySelectorAll('[role="tab"]')].some(e=>visible(e)&&labels(e).includes('queue')&&e.getAttribute('aria-selected')==='true');if(!already)b.click();const tab=await waitFor(()=>[...document.querySelectorAll('[role="tab"]')].find(e=>visible(e)&&labels(e).includes('queue')),1600);if(tab&&tab.getAttribute('aria-selected')!=='true')tab.click();await waitFor(()=>nativeQueueIdentities().complete,3000);
 return nativeQueueIdentities();
}
function candidates(){
 const excluded726=exclusion726();
 const native=nativeQueueIdentities(), list=rows().filter(x=>!x.row.closest('footer,[role="tabpanel"]')&&!x.row.querySelector('[aria-label^="Now Playing:"]')),counts=new Map();
 for(const x of list){progress.unheard[x.song.id]=Date.now();if(!counts.has(x.song.era))counts.set(x.song.era,new Set());counts.get(x.song.era).add(family(x.song));}
 const c=new Map([...counts].map(([k,v])=>[k,v.size]));const ident=s=>prefs.versions?s?.id:family(s);
 const used=new Set(Object.entries(state.queued).filter(([id,v])=>{if(native.complete&&v.confirmed&&Date.now()-v.at>15000&&!native.ids.has(id)&&!native.titles.has(norm(v.title))&&!state.heard[id]&&norm(state.current)!==norm(v.title)){delete state.queued[id];return false;}return Date.now()-v.at<24*3600000;}).map(([id])=>ident(byId.get(id))||id));
 const nativeFamilies=new Set([...native.ids].map(id=>ident(byId.get(id))||id));const openGoals=cardMode718()?plannedGoals718(native):[];
 return list.filter(x=>unheard726(x.song,excluded726)&&!lostCard800(x.song.id)&&goalMatch726(x.song)&&!native.ids.has(x.song.id)&&!native.titles.has(norm(x.song.title))&&!nativeFamilies.has(ident(x.song))&&!used.has(ident(x.song))&&norm(playerTitle602())!==norm(x.song.title)).map(x=>({...x,...priority(x.song,c,openGoals)})).sort((a,b)=>b.score-a.score||a.song.title.localeCompare(b.song.title));
}
function menus(){return [...document.querySelectorAll('[role="menuitem"],button,[role="button"],[role="menu"] > div')].filter(e=>visible(e)&&labels(e).some(t=>t==='add to queue'));}
async function queueOne(x){
 if(!activeQueue726()||!unheard726(x.song)||!goalMatch726(x.song))return false;
 const before=new Set(menus());let action=findControl(['Add to queue'],x.row),opened=false;
 if(!action){const more=findControl(['More','More options','More actions','Song actions','Options','Actions','…','...',/^more (options|actions) for /],x.row)||[...x.row.querySelectorAll('button,[role="button"]')].find(b=>visible(b)&&(labels(b).some(t=>/^(more|options|actions|menu)(\s|$)/.test(t))||/ellipsis|more-horizontal|more-vertical/i.test(b.querySelector('svg')?.getAttribute('class')||'')));if(!more)throw Error('No labelled song menu found for '+x.song.title);more.click();opened=true;action=await waitFor(()=>menus().find(e=>!before.has(e)),2500);}
 if(!action||!visible(action))throw Error('Native Add to queue control not found.');if(!state.enabled||state.dead||!owner||!filterChip()||checkPresence601())return false;const latestCount=readQueue()?.count;if(latestCount==null||latestCount>=state.queueTarget||!activeQueue726()||!unheard726(x.song)||!goalMatch726(x.song))return false;
 // One real native queue command. No play, skip, seek, telemetry, or private write API.
 const notices=()=>[...document.querySelectorAll('[role="status"],[role="alert"],[data-sonner-toast],[data-toast],[class*="toast"]')].filter(visible).map(e=>textOf(e)).filter(t=>t.length<300);const old=notices();const beforeCount=readQueue()?.count??null;action.click();state.queued[x.song.id]={at:Date.now(),title:x.song.title,why:x.why,confirmed:false};save();
 let confirmation=await waitFor(()=>{const q=nativeQueueIdentities();return q.ids.has(x.song.id)||((readQueue()?.count===beforeCount+1)&&q.complete&&q.titles.has(norm(x.song.title)))||notices().find(t=>!old.includes(t)&&/added to (the )?queue|queued|added to up next/i.test(t)&&norm(t).includes(norm(x.song.title)));},3000);
 if(!confirmation&&state.enabled&&owner&&!state.dead){const refreshed=await ensureQueueView();confirmation=refreshed.ids.has(x.song.id)||(refreshed.complete&&refreshed.titles.has(norm(x.song.title)));}if(confirmation){recordLearn800('queue',x.song.era,true,'Native queue addition confirmed');state.queued[x.song.id].confirmed=true;listening708.queued[x.song.id]=Date.now();save();}else{recordLearn800('queue',x.song.era,false,'Queue addition unconfirmed; paused');state.enabled=false;prefs.autoResume=false;save();releaseLock?.();noteIncident60('queue-unconfirmed','Queue addition could not be verified: '+x.song.title);msg('Queue command sent for '+x.song.title+' but not confirmed. Check native queue; paused to avoid duplicates.');render();return false;}
 state.count++;failures=0;syncQueue();lastQueue=Date.now();msg('Queued: '+x.song.title+' — '+x.why);render();return true;
}
async function start(){if(state.busy||state.scan||state.starting)return;state.starting=true;state.enabled=true;state.filterVerified=false;render();try{if(!await acquireLock())throw Error('Another tab owns Autopilot or browser lock unavailable.');if(state.dead||!state.enabled){releaseLock?.();return;}failures=0;retryAt=0;if(!catalog.length)await loadCatalog();if(!state.enabled||state.dead)return;prefs.autoResume=true;save();msg('Autopilot active; queue management uses verified native controls.');state.starting=false;reset726();await missionRun726();}catch(e){state.enabled=false;releaseLock?.();noteIncident60('startup',e.message);msg(e.message);render();}finally{state.starting=false;}}
async function replenish(initial=false){
 if(!activeQueue726()||checkPresence601())return;
 if(!owner||!state.enabled||state.busy||state.dead||state.scan||state.starting||Date.now()<retryAt)return;
 syncQueue();if(state.queueCount===null){backoff(Error('Native queue count unavailable'));return;}
 if(state.queueCount>=state.queueTarget){msg('Queue stocked: '+state.queueCount+' tracks · listening normally.');return;}
 if(!trackerReady()){msg('Queue below target · waiting for native Tracker.');return;}
 if(Date.now()-lastQueue<1200)return;state.busy=true;
 try{
  if(!filterChip()){msg('Enabling native Not played yet filter');await ensureUnplayed();}
  if(!state.enabled||state.dead||!owner||!filterChip()||checkPresence601())return;
  const q=await ensureQueueView();syncQueue();if(state.queueCount===null||state.queueCount>=state.queueTarget)return;
  if(state.queueCount>0&&!q.complete)throw Error('Native queue identities incomplete; waiting for queue panel');
  const visibleCandidates=candidates();
  const target=visibleCandidates.find(x=>prefs.eraFocus70==='auto'||x.song.era===prefs.eraFocus70)?.song.era||target56();
  if(!target){if(prefs.eraFocus70==='auto'&&mission726.goal?.kind==='card'&&mission726.phase==='listen'){const g=mission726.goal;mission726.deferred.push(g.name);mission726.goal=null;era56.target=null;era56.emptyUntil={};phase726('choose','Card search temporarily exhausted: '+g.name,'Select another supported mission; card not marked complete');return;}msg(prefs.eraFocus70!=='auto'?'Selected era '+(eraNames[prefs.eraFocus70]||prefs.eraFocus70)+' cooling down · choose Automatic era rotation to explore other eras.':'Era searches cooling down · no official completion assumed.');action726('No eligible native rows found','Retry era search after cooldown','No verified matching rows; no repeats queued');retryAt=Date.now()+30000;return;}
  let list=visibleCandidates.filter(x=>x.song.era===target);
  const picker=eraPicker56(),selected=selectedEra56(picker);
  if(!list.length&&selected!==target&&picker){
   msg('Working on '+eraNames[target]+' · selecting era');
   if(await selectEra56(target)){if(!filterChip())await ensureUnplayed();if(!state.enabled||state.dead||!owner)return;list=candidates().filter(x=>x.song.era===target);}
   else if(!list.length){deferEra56(target,'Era selector not verified',60000);msg('Could not verify '+eraNames[target]+' selector · '+(prefs.eraFocus70==='auto'?'trying next era':'retrying selected era later'));return;}
  }else if(!picker&&!list.length){noteIncident60('era-picker','Era filter control not recognized; no era search completed');msg('Era filter unavailable · choose Every era manually to continue.');retryAt=Date.now()+30000;return;}
  if(!list.length){
   if(checkPresence601()||blockingDialogs729().length)return;
   if(expandEra729(target)){msg('Expanding '+eraNames[target]+' to locate eligible songs');await sleep(500);lastQueue=Date.now();return;}
   if(await seekMore56(target)){msg('Searching more '+eraNames[target]+' tracks');lastQueue=Date.now();return;}
   deferEra56(target,'No additional eligible visible tracks; official completion not verified',15*60000);msg('No more verified candidates for '+eraNames[target]+' · moving to next era');lastQueue=Date.now();return;
  }
  if(!state.enabled||state.dead||!owner||!filterChip())return;
  const next=list[0];era56.target=next.song.era;next.why=(mission726.goal?.name||'Listening')+' · '+eraNames[next.song.era]+' · '+next.why;
  if(await queueOne(next)){recordLearn800('era',next.song.era,true,'Eligible native track queued');era56.notes[next.song.era]='Queued '+next.song.title;if(mission726.goal?.kind==='card'){mission726.goal.pendingId=next.song.id;mission726.goal.pendingAt=Date.now();}save();}
 }catch(e){backoff(e);}finally{state.busy=false;render();}
}
function backoff(e){noteIncident60('queue-retry',e.message);failures++;retryAt=Date.now()+Math.min(120000,4000*2**Math.min(failures,5));msg(e.message+' · retry in '+Math.ceil((retryAt-Date.now())/1000)+'s');if(failures>=4){retryAt=Date.now()+120000;msg(e.message+' · waiting 120s; diagnostics saved automatically.');}}
// Observe actual media progression, never make a play count request or reset inactivity.
function playerTitle602(){const controls=[...document.querySelectorAll('button[aria-label^="Now Playing:"]')].filter(visible);const titles=[...new Set(controls.map(b=>(b.getAttribute('aria-label')||'').replace(/^Now Playing:\s*/,'').trim()).filter(Boolean))];return titles.length===1?titles[0]:navigator.mediaSession?.metadata?.title||'';}

const listening708=progress.listening708 ||= {queued:{},native:{},diagnostic:{}};
listening708.queued ||= {};listening708.native ||= {};
for(const [id,v] of Object.entries(state.queued))if(v?.confirmed&&Number.isFinite(v.at))listening708.queued[id]=Math.max(listening708.queued[id]||0,v.at);
let nativeObservation708=null,lastEvidence708=0;
function elapsed708(v){const m=String(v??'').trim().match(/^(\d{1,3}):([0-5]\d)$/);return m?+m[1]*60+ +m[2]:null;}
function advance708(prev,reading){
 if(!reading||!reading.id||!Number.isFinite(reading.t)||!Number.isFinite(reading.now)||!Number.isFinite(reading.duration)||reading.duration<=0||reading.t<0||reading.t>reading.duration+2)return null;
 if(!prev||prev.id!==reading.id||reading.t<prev.t-1)return {...reading,heard:0,done:false};
 const delta=reading.t-prev.t,wall=(reading.now-prev.now)/1000;
 const heard=prev.heard+(delta>0&&wall>0&&wall<=12&&delta<=wall*1.15+1?Math.min(delta,wall):0);
 return {...reading,heard,done:prev.done||heard>=Math.min(reading.duration*.8,120)};
}
function playerClock709(nowText,endText,endLabel,catalogDuration){
 const t=elapsed708(nowText),end=elapsed708(endText);
 const duration=endLabel==='Show the time left'&&end!=null&&end>0?end:catalogDuration;
 return t!=null&&Number.isFinite(duration)&&duration>0&&t<=duration+2?{t,duration}:null;
}
function observeNative708(){
 if(Date.now()-lastEvidence708<1300)return;lastEvidence708=Date.now();
 const roots=[...document.querySelectorAll('.pl-bar[role="region"][aria-label="Player"]')].filter(visible);
 const media=[...document.querySelectorAll('audio,video')].filter(x=>!x.paused&&!x.ended&&!x.seeking&&x.readyState>=2);
 const root=roots.length===1?roots[0]:null;
 const clocks=root?[...root.querySelectorAll('.pl-scrub--bar .pl-scrub__time--now')].filter(visible):[];
 const nowButtons=root?[...root.querySelectorAll('.pl-bar__now button[aria-label^="Now Playing:"]')].filter(visible):[];
 const ends=root?[...root.querySelectorAll('.pl-scrub--bar button.pl-scrub__end')].filter(visible):[];
 const pauses=root?[...root.querySelectorAll('button.pl-play[aria-label="Pause"]')].filter(visible):[];
 const diag=listening708.diagnostic={at:Date.now(),media:media.length,clock:clocks.length,player:nowButtons.length,roots:roots.length,source:media.length===1?'media element':'native elapsed clock',state:'waiting'};
 if(media.length===1){nativeObservation708=null;diag.state='media observer active';return;}
 if(!root||nowButtons.length!==1||clocks.length!==1||pauses.length!==1){nativeObservation708=null;diag.state='player paused or controls ambiguous';return;}
 const title=(nowButtons[0].getAttribute('aria-label')||'').replace(/^Now Playing:\s*/,'').trim(),matches=titleIndex.get(norm(title))||[];
 const ids=new Set([...root.querySelectorAll('.pl-bar__now a[href*="/song/"]')].map(idFrom).filter(Boolean)),exact=matches.filter(x=>ids.has(x.id));
 const song=exact.length===1?exact[0]:matches.length===1?matches[0]:null;
 if(!song){nativeObservation708=null;diag.state='song identity ambiguous';return;}
 const clock=playerClock709(clocks[0].innerText||clocks[0].textContent,ends.length===1?(ends[0].innerText||ends[0].textContent):null,ends.length===1?ends[0].getAttribute('title'):null,song.duration);
 if(!clock){nativeObservation708=null;diag.state='elapsed time unavailable';return;}
 nativeObservation708=advance708(nativeObservation708,{id:song.id,t:clock.t,now:performance.now(),duration:clock.duration});
 diag.state='observing';diag.elapsed=clock.t;diag.duration=clock.duration;diag.observedSeconds=Math.round(nativeObservation708?.heard||0);
 if(nativeObservation708?.done&&!listening708.native[song.id]){listening708.native[song.id]=Date.now();save();render();}
}
function eraEvidence708(songs,heard,native,official,queued,unheard){
 const sets={verified:new Set(),local:new Set(),queued:new Set(),unheard:new Set()};
 for(const s of songs){const k=s.family||s.id;
 if(Number(official[s.id]?.count)>0)sets.verified.add(k);
 if(heard[s.id]||native[s.id])sets.local.add(k);
 if(queued[s.id])sets.queued.add(k);
 if(unheard[s.id]&&!heard[s.id]&&!native[s.id]&&!(Number(official[s.id]?.count)>0))sets.unheard.add(k);
 }
 const observed=new Set([...sets.verified,...sets.local]);
 return {verified:sets.verified.size,local:sets.local.size,observed:observed.size,queued:sets.queued.size,unheard:sets.unheard.size};
}

function observe(){const metaTitle=playerTitle602();const playing=navigator.mediaSession?.playbackState==='playing'||[...document.querySelectorAll('audio,video')].some(x=>!x.paused&&!x.ended&&!x.seeking&&x.readyState>=2);if(playing&&metaTitle&&metaTitle!==lastTitle){const previous=lastTitle;lastTitle=metaTitle;state.current=metaTitle;/* Mission controller owns queueing. */if(state.tab==='Listen')render();}const media=[...document.querySelectorAll('audio,video')].filter(x=>!x.paused&&!x.ended&&!x.seeking&&x.readyState>=2);const a=media.length===1?media[0]:null;const title=playerTitle602();if(title)state.current=title;if(!a||!title){observation=null;return;}const matches=titleIndex.get(norm(title))||[];const queued=matches.filter(x=>state.queued[x.id]);const s=matches.length===1?matches[0]:queued.length===1?queued[0]:null;const identity=s?.id||norm(title),now=performance.now(),t=a.currentTime;if(!observation||observation.id!==identity||observation.media!==a||t<observation.t-2){const prev=observation;observation={id:identity,media:a,t,now,heard:0,finished:false};state.current=title;/* Mission controller owns queueing. */if(state.tab==='Listen')render();return;}const delta=t-observation.t,wall=(now-observation.now)/1000;observation.t=t;observation.now=now;if(delta>0&&delta<=wall*1.3+1&&a.playbackRate<=1.1)observation.heard+=delta;const threshold=Number.isFinite(a.duration)&&a.duration>0?Math.min(a.duration*.8,120):120;if(!observation.finished&&observation.heard>=threshold){observation.finished=true;if(s){state.heard[s.id]=Date.now();save();}msg('Listened: '+title+' · local observation; site controls official credit.');render();}}
// Read visible badge details through the normal profile UI, including newly added achievements.
function detail(){const all=exactText('All achievements');if(!all)return null;let root=all;for(let i=0;root&&i<10;i++,root=root.parentElement){const text=textOf(root);const pos=text.match(/\b(\d+)\s+of\s+(\d+)\b/);if(!pos)continue;const lines=text.split('\n').map(x=>x.trim()).filter(Boolean);const index=lines.findIndex(x=>/^\d+\s+of\s+\d+$/.test(x));if(index<0)continue;const badgePos=lines[index].match(/^(\d+)\s+of\s+(\d+)$/);if(Number(badgePos[1])<1||Number(badgePos[1])>Number(badgePos[2])||Number(badgePos[2])<1)continue;const name=lines[index+1];if(!name||/^Worth\s+[\d,]+\s*XP\b/i.test(name)||/^\d+\s+of\s+\d+(?:\s|$)/i.test(name)||!lines[index+2]||lines.length>90)continue;const xp=Number((text.match(/Worth\s+([\d,]+)\s*XP/i)||[])[1]?.replace(/,/g,''))||null;const progress=lines.slice(index+2).map(t=>t.match(/^([\d,]+)\s+of\s+([\d,]+)(?:\s+(.+))?$/i)).find(Boolean);const current=progress?Number(progress[1].replace(/,/g,'')):null,target=progress?Number(progress[2].replace(/,/g,'')):null;const unlocked=lines.some(t=>/^Unlocked\b|^(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{1,2},\s+20\d{2}$/i.test(t))||(current!==null&&current>=target);return {root,index:Number(badgePos[1]),total:Number(badgePos[2]),name,xp,current,target,description:lines[index+2]||'',closest:(text.match(/Closest:\s*([^\n]+)/i)||[])[1]||'',done:unlocked,source:'visible badge detail',at:Date.now()};}return null;}
function recordDetail(){const d=detail();if(!d)return null;const {root,...b}=d;const prev=state.badges[b.name]||{};state.badges[b.name]={...prev,...b,xp:b.xp??prev.xp??null};save();return d;}
function badgeNav(root,direction){
 const names=direction==='next'?['Next','Next achievement','Next badge','Next achievement →','›','→']:['Previous','Previous achievement','Previous badge','‹','←'];
 const icon=direction==='next'?/chevron-right|arrow-right/i:/chevron-left|arrow-left/i;
 let scope=root;
 for(let i=0;scope&&scope!==document.body&&i<5;i++,scope=scope.parentElement){
  const text=textOf(scope);if(text.length>6000)break;
  const buttons=[...scope.querySelectorAll('button,[role="button"]')].filter(visible);
  const explicit=buttons.filter(b=>labels(b).some(t=>names.some(n=>t===norm(n))));
  if(explicit.length===1)return explicit[0];if(explicit.length>1)return null;
  const icons=buttons.filter(b=>icon.test(b.querySelector('svg')?.getAttribute('class')||''));
  if(icons.length===1)return icons[0];if(icons.length>1)return null;
  if(scope.matches('[role="dialog"],dialog'))break;
 }return null;
}
function capturedIndices(){return new Set(Object.values(state.badges).filter(b=>b.source==='visible badge detail'&&Number.isInteger(b.index)).map(b=>b.index));}
async function scanBadges(fullRefresh=false){
 if(state.scan||state.busy||state.dead||checkPresence601()||!ownProfile55())return;
 const wasEnabled=state.enabled;state.enabled=false;state.scan=true;lastScanAttempt=Date.now();render();
 let scanned=0;
 try{
  if(!location.pathname.startsWith('/@')){const own=new URL(state.profile).pathname;if(!route(own))throw Error('Open your profile in this tab, then Scan all badges.');if(!await waitFor(()=>findControl(['View all']),6000))throw Error('Profile did not load.');}
  if(!detail()){const view=findControl(['View all']);if(!view)throw Error('Open the Achievements window on your profile.');view.click();await sleep(350);const first=exactText('First play')||exactText('Era complete');if(!first)throw Error('Badge grid not found; open any badge detail.');(first.closest('button,[role="button"],a')||first).click();}
  let d=await waitFor(detail,4000);if(!d)throw Error('Could not read badge detail layout. Open one badge, then retry.');
  if(fullRefresh){for(let n=0;d.index>1&&n<d.total&&state.scan&&!state.dead&&!checkPresence601()&&ownProfile55();n++){const prev=badgeNav(d.root,'previous'),old=d.index;if(!prev)throw Error('Cannot locate first badge');prev.click();d=await waitFor(()=>{const q=detail();return q&&q.index===old-1?q:null;},4500);if(!d)throw Error('Previous badge not verified');}}
  const seen=new Set();const known=capturedIndices();
  // Resume from the currently displayed badge, not badge 1 every time.
  for(let n=0;n<d.total&&state.scan&&!state.dead&&!checkPresence601()&&ownProfile55();n++){
   d=recordDetail();if(!d)throw Error('Badge detail layout changed during scan');if(seen.has(d.index))throw Error('Badge navigation repeated index '+d.index);seen.add(d.index);known.add(d.index);scanned++;
   msg('Reading badge '+d.index+' / '+d.total+' · '+d.name);
   if(d.index>=d.total)break;
   const next=badgeNav(d.root,'next');if(!next)throw Error('Next badge control not found at '+d.index+' / '+d.total+'. Open badge '+(d.index+1)+' manually, then resume scan.');
   const old=d.index;next.click();
   const result=await waitFor(()=>{const q=detail();return q&&q.index!==old?q:null;},4500);
   if(!result)throw Error('Could not verify badge after '+old+'. The page may have advanced but its detail could not be parsed. Open the next badge and resume scan.');
   d=result;recordDetail();await sleep(180);
  }
  if(d&&seen.size===d.total){badgeRefresh724.lastFull=Date.now();badgeRefresh724.count=seen.size;badgeRefresh724.handle=new URL(state.profile).pathname;badgeSyncStatus='Full refresh · '+seen.size+' badges';}else badgeSyncStatus='Partial refresh · '+scanned+' badges';
  msg('Scanned '+scanned+' this pass; '+capturedIndices().size+' / '+d.total+' distinct badge details captured.');
 }catch(e){noteIncident60('badge-scan',e.message);msg('Badge scan: '+e.message+' · '+capturedIndices().size+' saved.');}
 finally{state.scan=false;state.enabled=wasEnabled&&owner&&!state.dead;save();render();}
}
function classify(b){if(['Program director','Radio host','Long player','Mixtape maker','Curator'].includes(b.name))return 'Library';if(b.name==='Endless')return 'Games';if(b.name==='Panel')return 'Community';const t=norm(b.name+' '+b.description);if(/grail|wishlist|wish list/.test(t))return 'Grails';if(/playlist/.test(t))return 'Library';if(/suggestion|vote|comment|reply|edit|archive|poll/.test(t))return 'Community';if(/wrldle|guess|hilo|hi lo|1v1|daily solve|unlimited/.test(t))return 'Games';if(/play|listen|era|song|leak|hour|minute|day streak/.test(t))return 'Listening';return 'Other';}
// Other-goal planner: no invented progress and no blind community submissions.
const other={plans:[], leads:[], grails:[], updated:0, busy:false,error:'', next:0, native:false, acting:false, note:'', staged:new WeakSet()};
other.native=true;
function hashText(s){let h=2166136261;for(const c of s)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;}
function distinctTracks(list){const f=new Set(),t=new Set();return list.filter(s=>{const a=family(s),b=norm(s.title);if(!a||!b||f.has(a)||t.has(b)||/^untitled\b/i.test(s.title)||/stem edit|session edit/i.test(s.version||''))return false;f.add(a);t.add(b);return true;});}
function preparePlaylists(){
 const pool=distinctTracks(catalog.filter(s=>['released','leaked'].includes(s.status)));
 if(!pool.length)return;
 const sorted=(p,n)=>[...p].sort((a,b)=>hashText(n+'|'+a.id)-hashText(n+'|'+b.id));
 const plans=[];function put(name,items,size){const songs=distinctTracks(items).slice(0,size);if(songs.length>=5)plans.push({name,songs});}
 put('WRLD — 100 track discovery',sorted(pool,'discovery'),100);
 for(const [e,n] of Object.entries(eraNames))put(n+' — essentials',sorted(pool.filter(s=>s.era===e),e),15);
 const leaks=pool.filter(s=>s.status==='leaked'), released=pool.filter(s=>s.status==='released');
 put('Unreleased discoveries',sorted(leaks,'unreleased'),25);put('Released favorites to explore',sorted(released,'released'),25);
 put('Short tracks',pool.filter(s=>s.duration>0&&s.duration<=150).sort((a,b)=>a.duration-b.duration),20);
 put('Long sessions of listening',pool.filter(s=>s.duration>=240).sort((a,b)=>b.duration-a.duration),20);
 for(const [e,n] of Object.entries(eraNames))put(n+' — alternate discovery',sorted(pool.filter(s=>s.era===e),'second-'+e),12);
 for(let i=0;plans.length<25&&i<30;i++)put('WRLD discovery mix '+(i+1),sorted(pool,'mix-'+i),20);
 other.plans=plans.slice(0,25);
}
function downloadPlan(p){const u=URL.createObjectURL(new Blob([p.songs.map(s=>s.title).join('\n')+'\n'],{type:'text/plain'}));const a=node('a');a.href=u;a.download=p.name.replace(/[^a-z0-9 -]/gi,'_')+'.txt';a.click();const downloads=progress.playlistDownloads602 ||= {};downloads[p.name]={at:Date.now(),signature:JSON.stringify(p.songs.map(s=>s.id))};save();render();setTimeout(()=>URL.revokeObjectURL(u),1000);}
async function refreshOther(){if(other.busy||state.dead||Date.now()-other.updated<15*60000)return;other.busy=true;try{
 preparePlaylists();
 const j={songs:await loadIndex()};
 const clean=j.songs.filter(s=>s.id&&s.t&&!/^untitled\b/i.test(s.t)&&!(/stem edit|session edit/i.test(s.ty||'')));
 other.grails=clean.filter(s=>s.s==='unsurfaced').sort((a,b)=>Number(!!b.full)-Number(!!a.full)).slice(0,20);
 other.leads=clean.filter(s=>s.s==='released').map(s=>({id:s.id,title:s.t,missing:[!s.pr?'producer':'',!s.bpm?'BPM':'',!s.key?'key':'',!s.d?'duration':'',!s.rec?'recording date':''].filter(Boolean)})).filter(s=>s.missing.length).slice(0,40);
 other.updated=Date.now();other.error='';
 }catch(e){other.error=e.message;other.updated=Date.now();}finally{other.busy=false;if(state.tab==='Other goals')render();}}
// Personal-library actions use the native UI and never claim official badge progress.
async function nativeOtherTick(){
 if(!state.enabled||!owner||!other.native||other.acting||state.dead||state.busy||state.scan||state.starting)return;
 // Stage a selected draft only inside a visible native playlist import dialog.
 if(!location.pathname.startsWith('/library'))return;
 const dialogs=[...document.querySelectorAll('[role="dialog"],dialog[open]')].filter(visible);
 const dialog=dialogs.find(d=>/import (?:a )?playlist/i.test(d.innerText||''));if(!dialog)return;
 const file=dialog.querySelector('input[type="file"]');if(!file||other.staged.has(file)||file.files?.length)return;
 const plan=other.plans[other.next];if(!plan)return;
 other.acting=true;try{const transfer=new DataTransfer();transfer.items.add(new File([plan.songs.map(x=>x.title).join('\n')+'\n'],plan.name+'.txt',{type:'text/plain'}));file.files=transfer.files;other.staged.add(file);file.dispatchEvent(new Event('change',{bubbles:true}));other.note='Staged '+plan.name+'; native match review required. No playlist creation claimed.';}catch(e){other.note='Could not stage native import: '+e.message;}finally{other.acting=false;if(state.tab==='Other goals')render();}
}
function renderOther(){
 preparePlaylists();
 const pending=Object.values(state.badges).filter(b=>!b.done&&b.name!=='OG');const total=pending.reduce((a,b)=>a+(b.xp||0),0);
 body.append(node('b','Automatic preparation active'),node('small','Stages a draft when the native Library import dialog is open. Review matches and select grails you genuinely want to follow.'),node('p',other.note||'No native other-goal action confirmed.'),node('h3','Automatic goal preparation'),node('p',pending.length+' known pending badges · '+total.toLocaleString()+' XP (not live until scanned).'),node('small','Drafts and research refresh automatically. Official badge counters decide completion.'));
 if(other.error)body.append(node('p','Research refresh: '+other.error));
 const library=pending.filter(b=>classify(b)==='Library');if(library.length){body.append(node('h3','Library · '+other.plans.length+' prepared playlists'),link('Open native Library importer','/library'));for(const p of other.plans){const r=node('div');r.className='row item';r.append(node('span',p.name+' · '+p.songs.length+' songs'),button('Import file',()=>downloadPlan(p)),button('Stage next',()=>{other.next=other.plans.indexOf(p);other.note='Selected '+p.name;render();nativeOtherTick();}));body.append(r);}body.append(node('small','Import files are ready automatically. Review native matches before creating.'));}
 if(pending.some(b=>classify(b)==='Grails')){body.append(node('h3','Grail opportunities'),link('Open grails','/grails'));for(const s of other.grails.slice(0,8))body.append(node('p',''),link(s.t,'/song/'+encodeURIComponent(s.id)));}
 if(pending.some(b=>classify(b)==='Community')){body.append(node('h3','Archive research & review'),link('Open community','/community'));for(const s of other.leads.slice(0,12)){const r=node('div');r.className='item';r.append(link(s.title,'/song/'+encodeURIComponent(s.id)),node('p','Check missing: '+s.missing.join(', ')),link('Find evidence','https://www.google.com/search?q='+encodeURIComponent('Juice WRLD '+s.title+' '+s.missing.join(' ')+' credits')));body.append(r);}body.append(node('small','Missing fields may be inherited from other versions. No unverified edits or votes submitted.'));}
 const games=pending.filter(b=>classify(b)==='Games');if(games.length){body.append(node('h3','Games'),link('Open WRLDle','/games/wrldle'));for(const b of games)body.append(node('p',b.name+' · '+(b.current??'?')+'/'+(b.target??'?')+' · '+(b.description||'Read official requirement')));body.append(node('small','Unattended game submissions not enabled.'));}
 for(const [label,path] of [['Listening','/tracker'],['Other',new URL(state.profile).pathname]]){const arr=pending.filter(b=>classify(b)===label);if(arr.length){body.append(node('h3',label),link('Open '+label,path));for(const b of arr)body.append(node('p',b.name+' — '+(b.description||'Read official badge requirement')));}}
}
// V5 persistence, bounded automation, and account-visible synchronization.
function acquireLock(){if(owner)return Promise.resolve(true);if(!navigator.locks?.request)return Promise.resolve(false);return new Promise(resolve=>{navigator.locks.request('wrld-v5-queue',{ifAvailable:true},lock=>{if(!lock){resolve(false);return;}owner=true;resolve(true);return new Promise(done=>{releaseLock=()=>{owner=false;releaseLock=null;done();};});}).catch(()=>resolve(false));});}
function persistCatalog(rows){return new Promise((resolve,reject)=>{if(!window.indexedDB)return resolve();const r=indexedDB.open('wrld-autopilot-v5',1);r.onupgradeneeded=()=>r.result.createObjectStore('catalog',{keyPath:'id'});r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,tx=db.transaction('catalog','readwrite'),store=tx.objectStore('catalog');store.clear();for(const row of rows)store.put(row);tx.oncomplete=()=>{db.close();resolve();};tx.onerror=()=>{db.close();reject(tx.error);};};});}
function restoreCatalog(){return new Promise((resolve,reject)=>{if(!window.indexedDB)return resolve([]);const r=indexedDB.open('wrld-autopilot-v5',1);r.onupgradeneeded=()=>r.result.createObjectStore('catalog',{keyPath:'id'});r.onerror=()=>reject(r.error);r.onsuccess=()=>{const db=r.result,q=db.transaction('catalog','readonly').objectStore('catalog').getAll();q.onsuccess=()=>{db.close();resolve(q.result||[]);};q.onerror=()=>{db.close();reject(q.error);};};});}
function downloadJSON(name,data){const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'})),a=node('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);}
const collector54=progress.collector54 ||= {snapshots:{}, retrieval:{}, lastExport:null};
function clean54(t){return String(t||'').replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[a-z]+/gi,'[omitted]').slice(0,140);}
function collect54(){
 const q=readQueue(),qi=nativeQueueIdentities(),b=detail();const path=/^\/@/.test(location.pathname)?'/@profile':location.pathname;
 const controls54=[...document.querySelectorAll('button,[role="button"],[role="tab"],[role="menuitem"],[role="option"],[role="combobox"],select')].filter(visible).map(e=>({aria:clean54(e.getAttribute('aria-label')),title:clean54(e.getAttribute('title')),text:/^\/tracker|^\/library|^\/games\/wrldle/.test(location.pathname)?clean54((e.innerText||'').slice(0,140)):'',role:e.getAttribute('role'),icon:clean54(e.querySelector('svg')?.getAttribute('class')),selected:e.getAttribute('aria-selected'),expanded:e.getAttribute('aria-expanded')})).filter(x=>/queue|filter|not played|playlist|achievement|badge|grail|more|next|previous|chevron|ellipsis|card|era|combobox|option|unlimited|guess/i.test([x.aria,x.title,x.icon,x.text,x.role].join(' '))).slice(0,240);
 const sampleRows=rows().slice(0,8).map(x=>({id:x.song.id,buttons:[...x.row.querySelectorAll('button,[role="button"]')].slice(0,12).map(e=>({aria:clean54(e.getAttribute('aria-label')),title:clean54(e.getAttribute('title'))}))}));
 const snapshot={at:new Date().toISOString(),path,queueCount:q?.count??null,queueIdentity:{known:qi.known,complete:!!qi.complete,ids:[...qi.ids],titles:[...qi.titles].filter(x=>x.length<120).slice(0,80),removeCount:qi.removeCount,source:qi.source},filterVerified:syncFilter(),trackerReady:trackerReady(),badgePosition:b?{index:b.index,total:b.total}:null,visibleRows:rows().length,controls:controls54,sampleRows};
 collector54.snapshots[path]=snapshot;const keys=Object.keys(collector54.snapshots);if(keys.length>30)delete collector54.snapshots[keys[0]];return snapshot;
}
function exportSequence719(value,session){const safe=x=>Number.isSafeInteger(Number(x))&&Number(x)>=0?Number(x):0;return Math.max(safe(value),safe(session))+1;}
let exportSession719=0;
function numberedExport719(kind,data){
 const key='wrld-autopilot-export-sequence';let stored=0;
 try{stored=localStorage.getItem(key);}catch{}
 const number=exportSequence719(stored,exportSession719);
 try{localStorage.setItem(key,String(number));}catch{msg('Export counter could not be saved; numbering may reset after reload.');}
 exportSession719=number;
 downloadJSON('export-'+number+'.json',{...data,exportNumber:number,exportType:kind});
}
function exportV5(){
 const snapshot=collect54();collector54.lastExport=new Date().toISOString();health60.lastExport=Date.now();save();
 const catalogExport=(indexData?.length?indexData.map(s=>({id:s.id,title:s.t,era:s.e,status:s.s,full:s.full===1,version:s.ty,versionGroup:s.vk,recorded:s.rec,released:s.out,duration:s.d,producer:s.pr,bpm:s.bpm,key:s.key})):catalog);
 numberedExport719('full',{version:'8.0.11',exported:collector54.lastExport,live:snapshot,queueTarget:state.queueTarget,enabled:state.enabled,owner,message:clean54(state.message),badges:state.badges,benchmark:bench,catalog:catalogExport,listening:{heard:state.heard,queued:state.queued,unheard:progress.unheard,xp:progress.xp,evidence: listening708},otherGoals:{playlists:other.plans.map(p=>({name:p.name,songs:p.songs.map(s=>({id:s.id,title:s.title}))})),research:other.leads,grails:other.grails.map(s=>({id:s.id,title:s.t,era:s.e,status:s.s})),note:other.note,error:other.error},retrieval:collector54.retrieval,snapshots:collector54.snapshots,eraMission:era56,mission:mission726,queueSearch:search56,filterRecovery:{...filter809},hiloPractice:{...hilo810},blockingDialogs:blockingDialogs729(),achievementRefresh:{...badgeRefresh724,status:badgeSyncStatus},collectionRefresh:progress.collection724||null,cardGoals:goals711,archiveResearch:research57,archiveScanner:{...scrape733},sessionAudit:{pages:audit802.pages,approvalActivity:approvalAccount802()||{}},autoLearn:{records:learn800.records,samples:learn800.samples,status:learn800.status,focus:prefs.focus800},editRegistry:editLog712,autoSuggestions:suggestions713(),factReview:facts64,health:health60,desktop:{connected:desktop70.connected,paired:!!desktopToken70,checked:desktop70.checked||null,requestAvailable:typeof GM_xmlhttpRequest==='function',error:desktop70.error,version:desktop70.status?.version||null,research:desktop70.results},settings:{mode:prefs.mode,eraFocus:prefs.eraFocus70,desktopShare:prefs.desktopShare70,desktopResearch:prefs.desktopResearch70},playlistDownloads:progress.playlistDownloads602||{},game:{active:game55.active,mode:game55.mode,autoplay:{on:autoWrld725.on,rounds:autoWrld725.rounds,guesses:autoWrld725.guesses,note:autoWrld725.note,stage:wrldStatus803,history:wrldHistory803,roundLimit:wrldLimit803},relaxed:game55.relaxed,diagnostics:game55.diag,clues:game55.clues,note:game55.note,candidates:game55.hits.slice(0,50).map(x=>({id:x.id,title:x.t}))},events:events.map(x=>({...x,message:clean54(x.message)})),limitations:'Observed data is not necessarily complete or official. No cookies, tokens, private messages, media, raw HTML or request headers.'});
}
function renderGames(){body.append(node('h3','WRLDle practice'),node('small','Manual clue entry only; this does not access a hidden answer or submit guesses.'),link('Open Unlimited WRLDle','/games/wrldle'));const fields={};for(const [key,label,ph] of [['era','Era','DRFL'],['year','Recording year','2018'],['max','Maximum seconds','240'],['min','Minimum seconds','0'],['status','Status','released'],['key','Musical key','D minor'],['exclude','Exclude song titles','Robbery, Fast']]){const el=node('input');el.placeholder=ph;el.style.cssText='width:100%;padding:6px;color:inherit;background:#222;border:1px solid #555';fields[key]=el;body.append(node('p',label),el);}const results=node('div');body.append(button('Filter catalog',async()=>{try{const raw=await loadIndex(),v=k=>norm(fields[k].value),valid=x=>{const y=String(x.rec||'').slice(0,4),d=String(x.d||'').split(':').map(Number),sec=d.length===2?d[0]*60+d[1]:null;return (!v('era')||norm(x.e)===v('era'))&&(!v('year')||!y||y===v('year'))&&(!v('min')||sec===null||sec>=+v('min'))&&(!v('max')||sec===null||sec<=+v('max'))&&(!v('status')||norm(x.s=== 'unreleased'?'leaked':x.s)===v('status'))&&(!v('key')||!x.key||norm(x.key)===v('key'))&&!v('exclude').split(',').map(norm).includes(norm(x.t));};const hits=raw.filter(x=>x.full===1&&['released','unreleased'].includes(x.s)&&!/^untitled/i.test(x.t)&&valid(x));results.replaceChildren(node('p',hits.length+' catalog candidates; game eligibility not verified.'));for(const x of hits.slice(0,30))results.append(link(x.t,'/song/'+encodeURIComponent(x.id)),node('p',[x.e,x.rec,x.pr,x.d,x.key].filter(Boolean).join(' · ')));}catch(e){results.textContent=e.message;}}),results);}
function renderSettings(){body.append(node('h3','Queue preferences'));const sel=node('select');for(const [k,v] of [['achievement','Achievement priority'],['completion','Discography completion'],['rare','Unreleased discovery'],['balanced','Balanced discovery']]){const o=node('option',v);o.value=k;sel.append(o);}sel.value=prefs.mode;sel.onchange=()=>{prefs.mode=sel.value;save();render();};body.append(sel);for(const [k,t] of [['versions','Allow alternate versions in queue'],['autoReturn','Return to Tracker when queue runs low (may navigate away)'],['autoResume','Resume queue management on reload'],['autoScan','Scan badges automatically when your profile is open']]){const l=node('label'),c=node('input');c.type='checkbox';c.checked=!!prefs[k];c.onchange=()=>{prefs[k]=c.checked;save();};l.append(c,document.createTextNode(t));body.append(node('p'),l);}body.append(node('p','Native filter and verified queue controls are mandatory. No simulated plays or inactivity bypass.'),button('Export all data',exportV5));}
function renderDiscography(){const seen=Object.keys(state.heard).length;body.append(node('h3','Catalog coverage'),node('p',catalog.length+' playable catalog candidates · '+seen+' locally observed listening sessions (unique track IDs).'),node('small','Unheard evidence comes from visible native filtered rows. Absence from those rows does not prove a track has been heard.'));const native=nativeQueueIdentities();for(const [e,n] of Object.entries(eraNames)){const all=catalog.filter(s=>s.era===e),known=all.filter(s=>progress.unheard[s.id]&& !state.heard[s.id]).length,heard=all.filter(s=>state.heard[s.id]).length;body.append(node('h3',n),node('p',all.length+' catalog tracks · '+known+' previously observed as unheard · '+heard+' locally heard'));}body.append(node('p','Unavailable or partial recordings are not automatically queued. Full official history remains unverified.'));}
function readXp(){if(!ownProfile55())return null;const text=document.body.innerText||'';const all=text.match(/([\d,]+)\s+XP in all/i),today=text.match(/Today:\s*([\d,]+)\s+of\s+([\d,]+)\s+XP from listening/i),next=text.match(/Next rank:\s*(.{1,60}?)\s*at Level\s*(\d+)\s*,\s*([\d,]+)\s*XP away/i);const n=x=>Number(x.replace(/,/g,''));if(!all&&!today&&!next)return null;return {at:Date.now(),total:all?n(all[1]):null,today:today?n(today[1]):null,cap:today?n(today[2]):null,rank:next?next[1]:null,level:next?+next[2]:null,remaining:next?n(next[3]):null};}
function renderAnalytics(){const xp=readXp()||progress.xp;if(xp)body.append(node('h3','Last observed XP'),node('p','Total: '+(xp.total??'unknown')+' · Listening today: '+(xp.today??'?')+'/'+(xp.cap??'?')),node('p',xp.rank?'Next rank: '+xp.rank+' · '+xp.remaining+' XP away':'Rank target not visible'),node('small','Observed '+new Date(xp.at).toLocaleString()));body.append(node('h3','Session activity'),node('p','Confirmed queue additions: '+state.count),node('p','Queue count: '+(state.queueCount??'unknown')),node('p','Badge details captured: '+Object.values(state.badges).filter(b=>b.source==='visible badge detail').length),node('p','Achievement API: '+badgeSyncStatus),node('p','Lock: '+(owner?'this tab':'not held')),button('Export diagnostics',exportV5));for(const e of events.slice(0,25))body.append(node('p',e.at.slice(11,19)+' · '+e.message));}
// Only accept explicitly named public-facing badge records; do not infer arbitrary response fields.
function parseBadgePayload(data){const arr=Array.isArray(data)?data:Array.isArray(data?.achievements)?data.achievements:Array.isArray(data?.badges)?data.badges:null;if(!arr)return [];return arr.flatMap(b=>{if(!b||typeof b.name!=='string'||typeof b.description!=='string'||typeof b.unlocked!=='boolean')return [];const current=b.current??b.progress?.current,target=b.target??b.progress?.target;if(!b.unlocked&&(!Number.isFinite(current)||!Number.isFinite(target)||target<=0||current<0||current>target))return [];return [{name:b.name.slice(0,100),description:b.description.slice(0,500),current:Number.isFinite(current)?current:null,target:Number.isFinite(target)?target:null,xp:Number.isFinite(b.xp)?b.xp:null,done:b.unlocked,source:'native achievement API',at:Date.now()}];});}
const badgeRefresh724=progress.badgeRefresh724 ||= {handle:'',lastFull:0,count:0,observedHandle:''};
let badgeBusy724=false,profileAttempt724=false,profileVisit724='',badgeBoot724=Date.now();
function fullBadgeCount724(items,expected){return items.length>=expected&&new Set(items.map(b=>b.name)).size===items.length;}
async function syncBadges(){
 if(!prefs.autoScan||presence601||state.dead||state.scan||badgeBusy724||Date.now()-lastBadgeSync<5*60000)return;
 const handle=new URL(state.profile).pathname;if(handle==='/@profile')return;
 const found=performance.getEntriesByType('resource').some(x=>{try{const u=new URL(x.name);return u.origin===location.origin&&u.pathname==='/api/achievements'&&!u.search;}catch{return false;}});
 if(found&&ownProfile55()){badgeRefresh724.observedHandle=handle;save();}
 if(!found&&badgeRefresh724.observedHandle!==handle){badgeSyncStatus='Live source not observed · open profile';return;}
 lastBadgeSync=Date.now();badgeBusy724=true;
 try{const r=await fetch('/api/achievements',{credentials:'same-origin',cache:'no-store',signal:AbortSignal.timeout(8000)});if(!r.ok)throw Error('HTTP '+r.status);
 const badges=parseBadgePayload(await r.json());if(!badges.length){badgeSyncStatus='Unknown schema · use visible badge scan';return;}if(new URL(state.profile).pathname!==handle)return;
 for(const x of badges){const old=state.badges[x.name]||{};state.badges[x.name]={...old,...x,xp:x.xp??old.xp??null};}
 const full=fullBadgeCount724(badges,Math.max(140,...Object.values(state.badges).map(x=>Number(x.total)||0)));
 if(full){badgeRefresh724.handle=handle;badgeRefresh724.lastFull=Date.now();badgeRefresh724.count=badges.length;}
 badgeSyncStatus=(full?'Full':'Partial')+' live refresh · '+badges.length+' records';save();render();
 }catch(e){badgeSyncStatus='Unavailable: '+e.message;}finally{badgeBusy724=false;}
}
function refreshVisibleBadges724(presence){
 const own=ownProfile55()&&location.pathname.replace(/\/$/,'')===new URL(state.profile).pathname;
 const visit=own?location.pathname:'';if(visit!==profileVisit724){profileVisit724=visit;profileAttempt724=false;}
 if(!prefs.autoScan||manualBusy800||['archive','manual'].includes(prefs.focus800)||!own||profileAttempt724||badgeRefresh724.lastFull>=badgeBoot724||badgeBusy724||state.scan||state.busy||state.starting||presence||Date.now()-badgeBoot724<3500||Date.now()-interaction55<2000||!(detail()||findControl(['View all'])))return;
 profileAttempt724=true;scanBadges(true);
}

// V5.4: public benchmarks and evidence-based collection planning.

const bench=progress.benchmark53 ||= {eraHistory:[],profiles:{},ownCards:{},ownPlays:{},grails:{}};
bench.eraHistory ||= [];bench.profiles ||= {};bench.ownCards ||= {};bench.ownPlays ||= {};bench.grails ||= {};



let benchRefreshAt=0,benchBusy=false,benchStatus='Waiting for first refresh',lastBenchCapture=0;
const int53=s=>{const t=String(s??'').replace(/,/g,'');return /^\d+$/.test(t)?Number(t):null;};
function parseEra53(text){const t=String(text).normalize('NFKC').replace(/\s+/g,' ');const names={...eraNames,HIH:'Heartbroken In Hollywood 9 9 9',JW999:'JuiceWRLD 9 9 9',ND:"NOTHING'S DIFFERENT </3"};const out=[];for(const [era,name] of Object.entries(names)){const escaped=name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');const m=t.match(new RegExp(escaped+'\\s+(.{1,120}?)\\s+([\\d,]+)\\s+plays\\s+([\\d,]+)\\s+members ranked','i'));if(m)out.push({era,leader:m[1].trim(),plays:int53(m[2]),members:int53(m[3])});}return out.filter(x=>x.plays!==null);}
async function refreshBench53(){if(benchBusy||state.dead)return;benchBusy=true;benchRefreshAt=Date.now();try{const r=await fetch('/leaderboard/eras',{credentials:'omit',signal:AbortSignal.timeout(10000)});if(!r.ok)throw Error('HTTP '+r.status);const d=new DOMParser().parseFromString(await r.text(),'text/html');const main=d.querySelector('main')||d.body;const rows=parseEra53(main.textContent.replace(/\s+/g,' ')); // fallback for adjacent block elements
if(rows.length!==11){const clone=main.cloneNode(true);clone.querySelectorAll('div,li,p,span,a,h1,h2,h3').forEach(e=>{e.append(' ');});const next=parseEra53(clone.textContent);if(next.length===11)rows.splice(0,rows.length,...next);}
if(rows.length!==11)throw Error('Public page layout not recognized ('+rows.length+'/11 eras). Open era leaderboard to capture visible data.');storeEra53(rows,'public leaderboard');benchStatus='Updated '+new Date().toLocaleTimeString();}catch(e){benchStatus=e.message;}finally{benchBusy=false;if(state.tab==='Benchmarks')render();}}
function storeEra53(rows,source){if(rows.length!==11)return;const prev=bench.eraHistory.at(-1);if(JSON.stringify(prev?.rows)!==JSON.stringify(rows)||Date.now()-Date.parse(prev?.at||0)>86400000){bench.eraHistory.push({at:new Date().toISOString(),source,rows});bench.eraHistory=bench.eraHistory.slice(-120);save();}}
function profile53(text){const t=String(text).replace(/\s+/g," ");const read=r=>int53(t.match(r)?.[1]);return {level:read(/\bLevel\s+([\d,]+)/i),rank:read(/#([\d,]+)\s+on the leaderboard/i),plays:read(/([\d,]+)\s+plays\s+[\d,]+\s+minutes listened/i),minutes:read(/([\d,]+)\s+minutes listened/i),days:read(/([\d,]+)\s+days listened/i),streak:read(/([\d,]+)\s+day streak/i),badges:read(/([\d,]+)\s+of\s+140\s+unlocked/i),cards:read(/([\d,]+)\s+of\s+[\d,]+\s+collected/i),grails:read(/([\d,]+)\s+unsurfaced songs/i)};}
function uniqueSong53(title,era){const matches=catalog.filter(s=>norm(s.title)===norm(title)&&(!era||s.era===era));const f=new Set(matches.map(family));return f.size===1?matches[0]:null;}
function cardEvidence53(text){const lines=String(text).split('\n').map(x=>x.trim()).filter(Boolean);const out=[];for(let i=0;i<lines.length;i++){let m=lines[i].match(/^Song\s+([\d,]+)(?:\s*\/\s*([\d,]+))?$/i),offset=1;if(!m&&/^Song$/i.test(lines[i])){m=lines[i+1]?.match(/^([\d,]+)\s*\/\s*([\d,]+)$/);offset=2;}if(!m)continue;const title=lines[i+offset],era=lines[i+offset+1];if(!title||!Object.hasOwn(eraNames,era))continue;const rarity=lines.slice(i+offset+2,i+offset+5).find(x=>/^(common|rare|epic|legendary)$/i.test(x));if(!rarity)continue;out.push({number:int53(m[1]),title,era,rarity});}return [...new Map(out.map(c=>[c.number,c])).values()];}

function parsePlayCount710(text){
 const m=String(text??'').trim().match(/^([\d,]+)\s+plays?$/i);return m?int53(m[1]):null;
}
function profileSongEvidence710(root){
 const out={songs:{},eras:{},unique:null};
 const top=root.querySelector('section#top-songs'),recent=root.querySelector('section#recent'),eras=root.querySelector('section#top-eras');
 const unique=top?.querySelector('.pf-sec__head')?.innerText?.match(/([\d,]+)\s+songs played\b/i);
 if(unique)out.unique=int53(unique[1]);
 for(const [section,source] of [[top,'profile top songs'],[recent,'profile recently played']]){
  if(!section||!visible(section))continue;
  for(const row of section.querySelectorAll('ol > li.song-row')){
   if(!visible(row))continue;const a=row.querySelector('a.song-row-title[href*="/song/"]'),id=a&&idFrom(a);
   if(!id)continue;
   const count=source==='profile top songs'?parsePlayCount710(row.querySelector('.data .tabular-nums')?.innerText):1;
   if(count!=null&&count>0)out.songs[id]={count,source,at:Date.now()};
  }
 }
 if(eras&&visible(eras))for(const row of eras.querySelectorAll('ol[aria-label="Top eras"] > li')){
  if(!visible(row))continue;const a=row.querySelector('a[title]'),name=a?.getAttribute('title'),matches=Object.keys(eraNames).filter(e=>eraText56(e,name));
  const count=int53(row.querySelector('.tabular-nums')?.innerText);if(matches.length===1&&count!=null)out.eras[matches[0]]={count,at:Date.now()};
 }
 return out;
}
function mergeSongEvidence710(previous,incoming){
 const out={...previous};for(const [id,v] of Object.entries(incoming||{}))if(v&&Number.isFinite(v.count)&&v.count>0&&(!out[id]||v.count>out[id].count||v.count===out[id].count&&v.at>=out[id].at))out[id]=v;return out;
}
function ownEvidence710(){
 const handle=new URL(state.profile).pathname;const data=bench.ownEvidence710||{};
 return data.handle===handle?data:{songs:{},eras:{},unique:null};
}
function captureOwnEvidence710(){
 const handle=new URL(state.profile).pathname;
 if(!bench.ownEvidence710||bench.ownEvidence710.handle!==handle)bench.ownEvidence710={handle,songs:{},eras:{},unique:null};
 const data=bench.ownEvidence710;
 if(ownProfile55()&&location.pathname.replace(/\/$/,'')===handle){
  const roots=[...document.querySelectorAll('.pf-page')].filter(visible);if(roots.length!==1)return;
  const got=profileSongEvidence710(roots[0]);data.songs=mergeSongEvidence710(data.songs,got.songs);
  for(const [e,v] of Object.entries(got.eras))data.eras[e]=v;
  if(got.unique!=null){data.unique=got.unique;data.at=Date.now();}
  save();
 }else if(!state.enabled&&trackerReady()&&!filterChip()){
  const main=document.querySelector('main')||document.body;
  const chips=[...main.querySelectorAll('button[aria-label]')].filter(visible).filter(x=>/^Remove filter:\s*Played by you$/i.test(x.getAttribute('aria-label')||''));
  if(chips.length!==1)return;
  const got={};for(const x of rows())if(main.contains(x.row)&&!x.row.closest('footer,[role="tabpanel"]')&&x.row.matches('[role="row"],tr'))got[x.song.id]={count:1,at:Date.now(),source:'native Played by you filter'};
  if(Object.keys(got).length){data.songs=mergeSongEvidence710(data.songs,got);save();}
 }
}
function combinedEvidence710(){
 return mergeSongEvidence710(ownEvidence710().songs||{},bench.ownPlays||{});
}

function captureBench53(force=false){if(state.dead||(!force&&Date.now()-lastBenchCapture<5000))return;lastBenchCapture=Date.now();const path=location.pathname;const main=document.querySelector('main')||document.body;const ownRoot=ownProfile55()?main.querySelector('.pf-page'):null;const txt=(ownRoot&&visible(ownRoot)?ownRoot:main).innerText||'';captureOwnEvidence710();captureGoals711();if(path==='/leaderboard/eras'){const rows=parseEra53(txt);if(rows.length===11)storeEra53(rows,'visible leaderboard');return;}
if(/^\/@[^/]+\/?$/.test(path)){const handle=path.replace(/\/$/,'');const stats=profile53(txt);const old=bench.profiles[handle]||{cards:{},history:[]};const cards=cardEvidence53(txt);const hasProfile=stats.level!==null&&(stats.minutes!==null||stats.badges!==null||stats.cards!==null);if(!hasProfile&&!cards.length)return;const merged={...old.stats};for(const [k,v] of Object.entries(stats))if(v!==null&&hasProfile)merged[k]=v;const changed=JSON.stringify(merged)!==JSON.stringify(old.stats);const history=old.history||[];if(changed){history.push({at:Date.now(),stats:merged});if(history.length>60)history.shift();}for(const c of cards){old.cards[c.number]={...c,at:Date.now()};if(handle===new URL(state.profile).pathname)bench.ownCards[c.number]={...c,at:Date.now()};}bench.profiles[handle]={stats:merged,cards:old.cards,history,at:Date.now()};save();}
if(/^\/song\//.test(path)){const id=idFrom(location.href),m=txt.match(/\bYou:\s*([\d,]+)\s+of\s+[\d,]+\s+plays\b/i);if(id&&m){bench.ownPlays[id]={count:int53(m[1]),at:Date.now()};save();}}
if(path==='/grails'){for(const el of document.querySelectorAll('button[aria-label],button[title]')){if(!visible(el))continue;const label=el.getAttribute('aria-label')||el.innerText||'';const m=label.match(/(?:Add to your grails|Remove from your grails):\s*(.+?)(?:,\s*([\d,]+)\s+grailing)?$/i);if(!m)continue;bench.grails[m[1]]={count:int53(m[2]),selected:el.getAttribute('aria-pressed')==='true'||/^Remove/i.test(label),at:Date.now()};}save();}}
let retrievalBusy54=false,lastRetrieval54=0,lastCapture54=0;
function pageText54(doc){const main=(doc.querySelector('main')||doc.body).cloneNode(true);main.querySelectorAll('script,style,nav,header,footer,textarea,input').forEach(e=>e.remove());main.querySelectorAll('div,p,li,h1,h2,h3,span,a').forEach(e=>e.append('\n'));return main.textContent;}
function cardDetail54(text){const t=String(text);const m=t.match(/Song\s*·\s*No\.\s*([\d,]+)\s*of\s*[\d,]+\s*\n+([^\n]+)\n+\s*([A-Z0-9&]+)\b/i);if(!m)return null;const earned=t.match(/How (?:.+?) got it\s*\n+([^\n]+)/i)?.[1]||'';const rule=t.match(/How it.s earned\s*\n+([^\n]+)/i)?.[1]||'';return {number:int53(m[1]),title:m[2].trim(),era:m[3],earned:earned.slice(0,120),rule:rule.slice(0,120),listeningVerified:/played it 3 times/i.test(earned)&&/play it 3 times/i.test(rule)};}
async function retrieve54(){
 if(state.dead||!owner||retrievalBusy54||Date.now()-lastRetrieval54<60000)return;lastRetrieval54=Date.now();retrievalBusy54=true;
 try{const targets=[...new Set([new URL(state.profile).pathname,...(bench.eraHistory.at(-1)?.rows||[]).map(r=>'/@'+encodeURIComponent(r.leader))])].filter(p=>p!=='/@profile');
 const path=targets.find(p=>Date.now()-Number(collector54.retrieval[p]?.at||0)>30*60000);if(!path)return;
 const own=path===new URL(state.profile).pathname;const r=await fetch(path,{credentials:own?'same-origin':'omit',signal:AbortSignal.timeout(10000)});if(!r.ok){collector54.retrieval[path]={at:Date.now(),status:'HTTP '+r.status};return;}const doc=new DOMParser().parseFromString(await r.text(),'text/html');const t=pageText54(doc),stats=profile53(t),cards=cardEvidence53(t);if(stats.level===null||stats.minutes===null){collector54.retrieval[path]={at:Date.now(),status:'Profile data not in initial HTML; visible UI needed'};return;}
 const old=bench.profiles[path]||{cards:{},history:[]};const merged={...old.stats,...Object.fromEntries(Object.entries(stats).filter(([,v])=>v!=null))};if(JSON.stringify(merged)!==JSON.stringify(old.stats))old.history=[...(old.history||[]),{at:Date.now(),stats:merged}].slice(-60);for(const c of cards){old.cards[c.number]={...c,at:Date.now()};if(own)bench.ownCards[c.number]={...c,at:Date.now()};}bench.profiles[path]={...old,stats:merged,at:Date.now()};collector54.retrieval[path]={at:Date.now(),status:'Public profile parsed',visibleCards:cards.length};
 }catch(e){collector54.retrieval.lastError={at:Date.now(),status:clean54(e.message)};}finally{retrievalBusy54=false;save();}
}
function collectCardDetail54(){if(!/^\/@[^/]+\/?$/.test(location.pathname))return;const root=[...document.querySelectorAll('[role="dialog"],dialog[open]')].find(e=>visible(e)&&/How it.s earned/i.test(e.innerText));if(!root)return;const c=cardDetail54(root.innerText);if(!c)return;const p=location.pathname.replace(/\/$/,'');const old=bench.profiles[p]||{stats:{},cards:{},history:[]};old.cards[c.number]={...old.cards[c.number],...c,at:Date.now()};bench.profiles[p]=old;if(p===new URL(state.profile).pathname)bench.ownCards[c.number]={...c,at:Date.now()};save();}
function cardPlans53(){const cards=new Map();const own=new Set(Object.keys(bench.ownCards));for(const [p,info] of Object.entries(bench.profiles)){if(p===new URL(state.profile).pathname)continue;for(const c of Object.values(info.cards||{})){if(own.has(String(c.number)))continue;const item=cards.get(c.number)||{...c,sources:[]};if(!item.sources.includes(p))item.sources.push(p);cards.set(c.number,item);}}return [...cards.values()].map(c=>{const s=uniqueSong53(c.title,c.era);const plays=s?bench.ownPlays[s.id]?.count:null;return {...c,s,plays,remaining:plays!=null?Math.max(0,3-plays):null};}).sort((a,b)=>Number(!!b.s)-Number(!!a.s)||(a.remaining??4)-(b.remaining??4)||b.sources.length-a.sources.length);}
function renderBench53(){body.append(node('h3','Era leaderboard snapshots'),node('small','Public records only. Refreshes at most every 15 minutes while enabled; no leaderboard or account writes.'),link('Open era leaderboard','/leaderboard/eras'),button(benchBusy?'Refreshing…':'Refresh public era records',refreshBench53),node('p',benchStatus));const last=bench.eraHistory.at(-1);if(last){body.append(node('small',last.source+' · '+new Date(last.at).toLocaleString()));for(const r of [...last.rows].sort((a,b)=>a.plays-b.plays)){const base=benchmarkSeed.find(x=>x[0]===r.era)?.[2];body.append(node('p',(eraNames[r.era]||r.era)+' · '+r.leader+' · '+r.plays.toLocaleString()+' plays'),node('small','Target '+(r.plays+1).toLocaleString()+' · change since baseline '+(r.plays-base)+' · your era count not verified'));}}
body.append(node('h3','Profile comparisons'),node('small','Automatically captures public profile summaries and visible card examples when you visit them. Partial profiles are not full inventories.'),button('Capture current page',()=>{captureBench53(true);render();}));const me=bench.profiles[new URL(state.profile).pathname]?.stats||{};for(const [p,v] of Object.entries(bench.profiles)){body.append(link(p,p));for(const k of ['level','plays','minutes','badges','cards','grails','streak']){const n=v.stats?.[k];if(n!=null)body.append(node('p',k+': '+n.toLocaleString()+(p!==new URL(state.profile).pathname&&me[k]!=null?' · gap '+(n-me[k]).toLocaleString():'')));}body.append(node('small',Object.keys(v.cards||{}).length+' visible song card examples saved'));}body.append(button('Export all data',exportV5));}
function renderCards53(){body.append(node('h3','Card collection intelligence'),link('Open native collection','/collection'),link('Browse grails','/grails'),node('p','Song cards: normally 3 counted plays. Albums: 75% of tracks. Eras: 15 tracks. Producers: 5 tracks. Chests and trades can also award cards.'),node('small','Card ownership on another profile is not evidence of a listening unlock. A card absent from your captured profile may already be owned.'),node('p',Object.keys(bench.ownCards).length+' own visible cards recorded · '+Object.keys(bench.ownPlays).length+' official per-song play counts captured'),button('Capture current page',()=>{captureBench53(true);render();}));const plans=cardPlans53();body.append(node('h3','Research / listening candidates ('+plans.length+')'));for(const x of plans.slice(0,60)){const item=node('div');item.className='item';item.append(x.s?link(x.title,'/song/'+encodeURIComponent(x.s.id)):node('b',x.title),node('p',x.era+' · '+x.rarity+' · seen on '+x.sources.length+' profile(s)'),node('small',!x.s?'No unique playable catalog match — chest/trade candidate or unavailable':x.plays==null?'Open song to capture official play count; check ownership in collection':x.remaining===0?'3+ plays already; check card eligibility/ownership before replaying':x.remaining+' more counted plays if eligible and unowned'));body.append(item);}if(!plans.length)body.append(node('p','Visit a public profile and open its Cards section to discover examples. No card inventory has been assumed.'));body.append(node('h3','Grails'),node('p','Grails are saved unsurfaced songs, not listening unlocks. Obtained means a recording is reported held; it does not mean you own the original.'),node('p',Object.values(bench.grails).filter(x=>x.selected).length+' visibly selected grails (partial observation)'),button('Export all data',exportV5));}

function legacyRender55(){if(state.dead)return;nav.replaceChildren();for(const t of ['Listen','Achievements','Discography','Other goals','Games','Analytics','Benchmarks','Cards','Settings']){const b=button(t,()=>{state.tab=t;render();});if(t===state.tab)b.className='on';nav.append(b);}body.replaceChildren();status.textContent=state.message;const row=node('div');row.className='row';if(state.tab==='Listen'){row.append(node('b',state.enabled?'Automatically active':'Stopped / waiting'),button('Emergency pause',()=>api.pause()),button('Resume',()=>start()),button('Export all',exportV5));body.append(row,node('p','Uses the native Tracker filter and queue. Normal playback continues; the tool never skips or claims listening XP.'));body.append(node('h3','Now playing'),node('p',state.current||'Waiting for player metadata'));const list=trackerReady()&&state.filterVerified&&filterChip()?candidates().slice(0,5):[];body.append(node('h3','Next recommended tracks'));for(const x of list){const item=node('div');item.className='item';item.append(link(x.song.title,'/song/'+encodeURIComponent(x.song.id)),node('p',x.why));body.append(item);}if(!list.length)body.append(node('p','Start from Tracker to identify unplayed songs.'));const qc=node('h3');qc.id='wrld-live-queue';qc.textContent=state.queueCount===null?'Active queue: unavailable':'Active queue: '+state.queueCount+' / '+state.queueTarget+' target';const targetRow=node('div');targetRow.className='row';targetRow.append(node('small','Queue target: '+state.queueTarget),button('−',()=>{state.queueTarget=Math.max(1,state.queueTarget-1);save();render();}),button('+',()=>{state.queueTarget=Math.min(50,state.queueTarget+1);save();render();}));body.append(qc,targetRow,node('p','Refills automatically below the target. Native count is separate from lifetime additions.'),node('h3','Confirmed queue additions this session: '+state.count),node('small','Catalog: '+catalog.length+' full released/leaked entries (versions included) · observed listening: '+Object.keys(state.heard).length+' tracks'));const recentRows=Object.values(state.queued).sort((a,b)=>b.at-a.at).slice(0,5);for(const q of recentRows)body.append(node('p',(q.confirmed?'Queued: ':'Unverified: ')+q.title));}
 else if(state.tab==='Achievements'){body.append(button(state.scan?'Stop scan':'Scan all badges',()=>{if(state.scan)state.scan=false;else scanBadges();}),node('p',"Reads the site's actual badge details. Unseen badges and old screenshot counts are not live progress."));const bs=Object.values(state.badges).sort((a,b)=>Number(a.done)-Number(b.done)||(b.current/(b.target||1)||0)-(a.current/(a.target||1)||0));body.append(node('h3',bs.filter(b=>['visible badge detail','native achievement API'].includes(b.source)).length+' / 140 badge details captured'));for(const b of bs){const item=node('div');item.className='item';item.append(node('b',b.name+' · '+(b.xp??'?')+' XP'),node('p',b.done?'Unlocked':b.name==='OG'?'Closed — no action':b.current==null?'Progress unavailable':`${b.current}/${b.target} · ${b.source}`));if(b.target){const bar=node('div'),i=node('i');bar.className='bar';i.style.width=Math.min(100,100*(b.current||0)/b.target)+'%';bar.append(i);item.append(bar);}if(b.description)item.append(node('small',b.description));body.append(item);}}
 else if(state.tab==='Discography')renderDiscography();else if(state.tab==='Games')renderGames();else if(state.tab==='Analytics')renderAnalytics();else if(state.tab==='Benchmarks')renderBench53();else if(state.tab==='Cards')renderCards53();else if(state.tab==='Settings')renderSettings();else{renderOther();}
 body.append(node('small','Data: '),link('juicewrld.io','https://juicewrld.io/'));}

function wrldKey730(value){
 const raw=String(value??'').normalize('NFKC').trim().replace(/♭/g,'b').replace(/♯/g,'#');
 const m=raw.match(/^\s*([A-G])\s*([#b]?)\s*(minor|major|min|maj|m)?\s*$/i);
 if(!m)return '';
 const notes={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
 const pitch=(notes[m[1].toUpperCase()]+(m[2]==='#'?1:m[2].toLowerCase()==='b'?-1:0)+12)%12;
 const quality=m[3]==='M'?'major':(['minor','min','m'].includes(String(m[3]||'').toLowerCase())?'minor':'major');
 return pitch+':'+quality;
}
function wrldTitle730(value){
 return canonicalTitle804(value).replace(/[^a-z0-9]+/g,' ').trim();
}
function wrldNames730(value){
 const text=Array.isArray(value)?value.join(', '):String(value??'');
 const partial=/\+\s*\d+|…|\.{2,}/.test(text);
 const names=[...new Set(text.replace(/\s*\+\s*\d+/g,'').split(/[,;]|\s+&\s+/).map(x=>x.normalize('NFKC').toLowerCase().trim()).filter(x=>x&&!/^(unknown|none|n\/a|\?|—|-)$/.test(x)&&!(/…|\.{2,}/.test(x))))].sort();
 return {names,partial};
}
function wrldProducer730(actual,clue,relaxed=false){
 if(!clue)return true;
 const a=wrldNames730(actual),g=wrldNames730(clue.value);
 if(!a.names.length||!g.names.length)return true;
 const overlaps=g.names.some(n=>a.names.includes(n));
 if(clue.kind==='miss')return !overlaps||relaxed;
 if(clue.kind==='exact')return (g.partial||a.partial)?true:(g.names.length===a.names.length&&g.names.every(n=>a.names.includes(n)))||relaxed;
 if(clue.kind==='close')return g.partial||a.partial||overlaps||relaxed;
 return true;
}
function wrldNumber730(value,guess,dir,kind,relaxed=false){
 if(!Number.isFinite(value)||!Number.isFinite(guess))return true;
 if(kind==='exact'||!dir)return Math.abs(value-guess)<=(relaxed?1:0);
 return dir==='up'?value>guess:dir==='down'?value<guess:true;
}
function filterClues55(pool,clues,relaxed=false){
 if(!Array.isArray(pool))return [];clues=Array.isArray(clues)?clues:[];
 const n=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
 return pool.filter(x=>{
  if(!x.id||!x.t||!x.full||!['released','unreleased','leaked'].includes(x.s)||/stem edit|session edit/i.test(x.ty||'')||/^untitled\b/i.test(x.t))return false;
  const m=wrldMeta75(x),title=wrldTitle730(x.t),k=wrldKey730(x.key);
  return clues.every(c=>{
   const guessed=wrldTitle730(c.title);
   if(c.title&&(n(x.t)===n(c.title)||(guessed&&title===guessed)))return false;
   if(c.era&&m.era&&m.era!==n(c.era)||c.notEra&&m.era===n(c.notEra))return false;
   if(c.status&&m.status!==n(c.status)||c.notStatus&&m.status===n(c.notStatus))return false;
   const exact=wrldKey730(c.key),miss=wrldKey730(c.notKey);
   if(exact&&k&&exact!==k||miss&&k&&miss===k)return false;
   if(!wrldNumber730(m.year,c.year,c.yearDir,c.yearKind,false)||!wrldNumber730(m.length,c.length,c.lengthDir,c.lengthKind,relaxed))return false;
   const producer=c.producerFeedback||(c.producer?{kind:'exact',value:c.producer}:c.notProducer?{kind:'miss',value:c.notProducer}:null);
   return wrldProducer730(x.pr,producer,relaxed);
  });
 });
}


let interaction55=0,lastRender55=0,lastGame55=0,game55={active:false,clues:[],hits:[],note:'Open Daily or Unlimited WRLDle for local clue assistance.'};
for(const kind of ['pointerdown','keydown'])document.addEventListener(kind,e=>{if(e.isTrusted)interaction55=Date.now();},{capture:true,passive:true});
function ownProfile55(){return /^\/@[^/]+\/?$/.test(location.pathname)&&!!findControl(['Edit profile']);}
function discoverOwn55(){if(!ownProfile55()||location.pathname==='/@profile')return;const url=new URL(location.pathname,location.origin).href;if(state.profile!==url){state.profile=url;save();}}
function colorClue715(bg,border){
 const read=v=>String(v||'').match(/[\d.]+/g)?.map(Number);
 for(const v of [border,bg]){const c=read(v);if(!c||c.length<3||c.length>3&&c[3]<.15)continue;const [r,g,b]=c;
  if(g>r*1.25&&g>b*1.08&&g>24)return 'exact';
  if(r>45&&g>35&&r>b*1.35&&g>b*1.2&&r>=g*.9&&r<=g*1.8)return 'close';
  if(r>60&&r>g*1.6&&r>b*1.35)return 'miss';
 }
 const c=read(bg);return c&&c.length>=3&&(c.length===3||c[3]>.8)&&Math.max(...c.slice(0,3))-Math.min(...c.slice(0,3))<16&&Math.max(...c.slice(0,3))>=12?'neutral':'unknown';
}
function cell55(e){
 const t=(e?.innerText||e?.textContent||'').trim(),hint=[e?.getAttribute('aria-label'),e?.getAttribute('title'),e?.getAttribute('data-state'),e?.getAttribute('data-result')].filter(Boolean).join(' ');
 let kind=/\b(not correct|incorrect|no match|wrong|miss)\b/i.test(hint)?'miss':/\b(partial|close|near|related)\b/i.test(hint)?'close':/\b(correct|exact match|matched)\b/i.test(hint)?'exact':'unknown';
 if(kind==='unknown'&&e){const st=getComputedStyle(e);kind=colorClue715(st.backgroundColor,st.borderTopColor);if(kind==='unknown'||kind==='neutral'){for(const child of [...e.children].slice(0,5)){const cs=getComputedStyle(child),k=colorClue715(cs.backgroundColor,cs.borderTopColor);if(['exact','close','miss'].includes(k)){kind=k;break;}}}}
 const arrows=[...e.querySelectorAll('svg,[aria-label],[title]')].slice(0,15).map(x=>[x.getAttribute('class'),x.getAttribute('aria-label'),x.getAttribute('title')].join(' ')).join(' ');
 const signal=t+' '+hint+' '+arrows;
 const up=/↑|\b(higher|later|longer|arrow-up|chevron-up)\b/i.test(signal),down=/↓|\b(lower|earlier|shorter|arrow-down|chevron-down)\b/i.test(signal);
 return {t,kind,match:kind==='exact',dir:up&&!down?'up':down&&!up?'down':null};
}
function rowShape715(parts){
 if(parts.length!==8&&parts.length!==9)return false;
 const x=parts.slice(-8);
 return !!x[0]&&/\b20\d{2}\b/.test(x[2])&&/\b\d{1,3}:[0-5]\d\b/.test(x[4])&&/\b(?:released|leaked|unreleased|unsurfaced)\b/i.test(x[6]);
}
function clueRows715(main){
 const rows=[],seen=new Set();
 const add=parts=>{if(!rowShape715(parts.map(e=>(e.innerText||e.textContent||'').trim())))return;const k=parts.slice(-8).map(e=>(e.innerText||e.textContent||'').trim()).join('|');if(!seen.has(k)){seen.add(k);rows.push(parts.slice(-8));}};
 for(const row of main.querySelectorAll('tr,[role="row"]'))if(visible(row)){const cells=[...row.querySelectorAll('td,[role="cell"],[role="gridcell"]')];if(cells.length)add(cells);}
 if(rows.length)return rows;
 for(const row of main.querySelectorAll('div,li')){if(row.children.length<8||row.children.length>9||!visible(row))continue;add([...row.children]);}
 return rows.slice(0,8);
}
function decodeRow715(cells){
 const [song,era,year,producer,len,mkey,status,feature]=cells;
 const c={title:song.t.split('\n').at(-1).trim().replace(/^\d+\s+/,'')};
 const yr=year.t.match(/\b20\d{2}\b/),time=len.t.match(/\b(\d+):([0-5]\d)\b/);
 const e=Object.keys(eraNames).find(k=>eraText56(k,era.t)),v=status.t.match(/\b(released|leaked|unreleased)\b/i)?.[0].toLowerCase(),st=v==='unreleased'?'leaked':v;
 const miss=x=>x.kind==='miss';
 if(e){if(era.match)c.era=e;else if(miss(era))c.notEra=e;}
 if(yr&&(year.match||year.dir)){c.year=+yr[0];c.yearDir=year.match?null:year.dir;}
 if(time&&(len.match||len.dir)){c.length=+time[1]*60+ +time[2];c.lengthDir=len.match?null:len.dir;}
 if(mkey.match)c.key=mkey.t;else if(miss(mkey))c.notKey=mkey.t;
 if(producer.t&&!/unknown|\?|none|n\/a/i.test(producer.t)){if(producer.match&&!producer.t.includes(','))c.producer=producer.t;else if(miss(producer)&&!producer.t.includes(','))c.notProducer=producer.t;}
 if(st){if(status.match)c.status=st;else if(miss(status))c.notStatus=st;}
 if(feature?.match&&/^solo$/i.test(feature.t))c.solo=true;
 return c;
}
function negativeClues715(x,c){
 const m=wrldMeta75(x),n=v=>String(v??'').normalize('NFKC').toLowerCase().trim(),key=v=>n(v).replace(/♭/g,'b').replace(/♯/g,'#').replace(/\s+minor\b/g,'m').replace(/\s+major\b/g,'');
 if(c.notEra&&m.era===n(c.notEra))return false;
 if(c.notStatus&&m.status===n(c.notStatus))return false;
 if(c.notKey&&m.key&&m.key===key(c.notKey))return false;
 if(c.notProducer&&m.producer.length===1&&m.producer[0]===n(c.notProducer))return false;
 return true;
}

function draftResearch57(pool){
 const norm=v=>String(v??"").normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ");
 const valid=v=>v!=null&&String(v).trim()&&!/^(unknown|n\/a|none|untitled|-|—|\?)$/i.test(String(v).trim());
 const fields=[["pr","Producer"],["bpm","BPM"],["key","Musical key"],["d","Duration"],["rec","Recording date"]];
 const groups=new Map(),out=[];
 for(const x of pool){if(!x.id||!x.t||!x.e||!x.full||!["released","unreleased","leaked"].includes(x.s)||/stem edit|session edit/i.test(x.ty||"")||/^untitled\b/i.test(x.t))continue;
  const k=[norm(x.t),x.e,norm(x.ty)].join("|");if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);
 }
 for(const g of groups.values())for(const x of g){const missing=fields.filter(([k])=>!valid(x[k]));if(!missing.length)continue;const evidence=[];
  for(const [k,label] of missing){
   const matches=g.filter(y=>y.id!==x.id&&x.vk&&y.vk===x.vk&&((valid(x.rec)&&x.rec===y.rec&&k!=="rec")||(valid(x.d)&&x.d===y.d&&k!=="d"))&&valid(y[k]));
   const values=[...new Set(matches.map(y=>norm(y[k])))];if(values.length!==1)continue;
   evidence.push({field:label,value:String(matches[0][k]),sourceIds:matches.map(y=>y.id).slice(0,5),basis:"Matching title, era, type and group, plus another recording field. Review exact version before submitting."});
  }
  out.push({id:x.id,title:x.t,era:x.e,status:x.s,missing:missing.map(([,label])=>label),evidence,version:x.ty||"",duration:x.d||"",date:x.rec||""});
 }
 return out.sort((a,b)=>b.evidence.length-a.evidence.length||Number(b.status==="released")-Number(a.status==="released")||a.missing.length-b.missing.length||a.title.localeCompare(b.title));
}
function matchMB57(lead,records){
 const norm=v=>String(v??"").normalize("NFKC").toLowerCase().trim().replace(/\s+/g," ");
 const matches=records.filter(x=>/^[0-9a-f-]{36}$/i.test(x.id||"")&&norm(x.title)===norm(lead.title)&&x["artist-credit"]?.some(a=>["juice wrld","juicethekidd"].includes(norm(a.artist?.name||a.name)))&&x.releases?.some(a=>a.status==="Official")&&Number(x.score)>=90);
 return matches.slice(0,5).map(x=>({url:"https://musicbrainz.org/recording/"+x.id,title:x.title,lengthMs:Number.isFinite(x.length)?x.length:null,firstRelease:x["first-release-date"]||null,note:"Candidate released recording; release date is not recording date. Verify version before using."}));
}

const research57=progress.research57 ||= {checked:{},drafts:[],at:0,lastLookup:0,error:'',status:'Waiting for catalog'};
research57.checked ||= {};research57.drafts ||= [];
let researchBusy57=false,researchCatalog57=null;

const editLog712=progress.editLog712 ||= {entries:{},scanned:0,at:0};
editLog712.entries ||= {};
const editFields712=[['pr','Producer'],['bpm','BPM'],['key','Musical key'],['d','Duration'],['rec','Recording date']];
function missingFields712(x){
 return editFields712.filter(([k])=>x[k]==null||!String(x[k]).trim()||/^(unknown|n\/a|none|untitled|-|—|\?)$/i.test(String(x[k]).trim())).map(([,name])=>name);
}
function reconcileEdits712(previous,pool,now){
 const next={...previous},seen=new Set();
 for(const x of pool){if(!x||typeof x.id!=='string'||!x.id||!x.t)continue;seen.add(x.id);
  const fields=missingFields712(x),old=next[x.id];
  if(!fields.length&&!old)continue;
  const eligible=!!x.full&&['released','unreleased','leaked'].includes(x.s)&&!/\bstem edit|session edit/i.test(x.ty||'')&&!/^untitled\b/i.test(x.t);
  next[x.id]={t:String(x.t),e:String(x.e||''),v:String(x.ty||''),s:String(x.s||''),f:fields,eligible,first:old?.first||now,last:now,present:true};
 }
 for(const [id,v] of Object.entries(next))if(!seen.has(id)&&v.present!==false)next[id]={...v,present:false};
 return next;
}
function editState712(id,entry){
 if(!entry.present)return 'Not in current catalog';
 if(!entry.f.length)return 'Fields now populated';
 if(!entry.eligible)return 'Manual inspection only';
 const remaining=entry.f.filter(f=>!facts64.reviewed[factKey64(id,f)]&&!facts64.skipped[factKey64(id,f)]);
 if(!remaining.length)return entry.f.some(f=>facts64.reviewed[factKey64(id,f)])?'Reviewed / deferred':'Deferred';
 if((desktop70.results[id]?.matches||[]).length||(research57.checked[id]?.matches||[]).length||research57.drafts.find(d=>d.id===id)?.evidence?.length)return 'Source leads found';
 return 'Needs research';
}
let editSearch712='',editPage712=0,editFilter712='all';
function renderEditLog712(root){
 const all=Object.entries(editLog712.entries),active=all.filter(([,x])=>x.present&&x.f.length),fields=active.reduce((n,[,x])=>n+x.f.length,0);
 root.append(node('p',editLog712.scanned+' catalog entries scanned · '+active.length+' entries with missing fields · '+fields+' field opportunities'),node('small','Last scan: '+(editLog712.at?new Date(editLog712.at).toLocaleString():'not yet scanned')+' · missing fields are not verified corrections.'));
 const q=node('input');q.placeholder='Search title, era, field or version';q.value=editSearch712;q.oninput=()=>{editSearch712=q.value;editPage712=0;draw();};root.append(q);
 const filter=node('select');for(const [v,n] of [['all','All opportunities'],['open','Needs research / source leads'],['manual','Manual inspection only'],['history','Reviewed, deferred or no longer missing']]){const o=node('option',n);o.value=v;filter.append(o);}filter.value=editFilter712;filter.onchange=()=>{editFilter712=filter.value;editPage712=0;draw();};root.append(filter);
 root.append(button('Export complete edit registry',()=>downloadJSON('wrld-edit-opportunities.json',{scanned:editLog712.scanned,at:editLog712.at,entries:all.map(([id,x])=>({id,title:x.t,era:x.e,version:x.v,status:x.s,missing:x.f,firstSeen:x.first,lastSeen:x.last,workflow:editState712(id,x),url:location.origin+'/song/'+encodeURIComponent(id),reviewed:x.f.filter(f=>!!facts64.reviewed[factKey64(id,f)]),deferred:x.f.filter(f=>!!facts64.skipped[factKey64(id,f)])}))})));
 const results=node('div');root.append(results);
 function draw(){
  results.replaceChildren();const needle=norm(editSearch712);
  const items=all.map(([id,x])=>({id,x,state:editState712(id,x)})).filter(({x,state})=>(!needle||norm([x.t,x.e,x.v,...x.f].join(' ')).includes(needle))&&(editFilter712==='all'||editFilter712==='open'&&['Needs research','Source leads found'].includes(state)||editFilter712==='manual'&&state==='Manual inspection only'||editFilter712==='history'&&!['Needs research','Source leads found','Manual inspection only'].includes(state))).sort((a,b)=>a.x.t.localeCompare(b.x.t));
  const pages=Math.max(1,Math.ceil(items.length/20));editPage712=Math.min(editPage712,pages-1);
  results.append(node('p',items.length+' matching entries · page '+(editPage712+1)+' / '+pages));
  for(const {id,x,state:status} of items.slice(editPage712*20,editPage712*20+20)){
   const row=node('div');row.className='item';row.append(link(x.t,'/song/'+encodeURIComponent(id)),node('small',[x.e,x.v,status].filter(Boolean).join(' · ')),node('p',x.f.join(', ')||'No longer missing tracked fields'));
   if(x.eligible&&x.present&&research57.drafts.some(d=>d.id===id&&factRemaining64(d).length))row.append(button('Review fields',()=>{facts64.selected=id;sections60.set('Song facts & archive',true);const detail=[...body.querySelectorAll('details.v6section')].find(e=>e.querySelector('summary span')?.textContent==='Song facts & archive');if(detail)detail.open=true;save();render();}));
   results.append(row);
  }
  results.append(button('Previous',()=>{if(editPage712>0){editPage712--;draw();}}),button('Next',()=>{if(editPage712+1<pages){editPage712++;draw();}}));
 }
 draw();
}


let suggestSearch713='',suggestPage713=0,suggestFilter713='Ready with value',suggestRefresh713=false;
function durationCandidate713(ms){
 if(!Number.isFinite(ms)||ms<1000||ms>=6000000)return null;
 const sec=Math.round(ms/1000);return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
}
function buildSuggestions713(entries,drafts,checked,desktop,reviewed,skipped,origin){
 const by=new Map(drafts.map(d=>[d.id,d])),out=[];
 const safe=u=>typeof u==='string'&&/^https:\/\/(?:musicbrainz\.org|music\.apple\.com|itunes\.apple\.com)\/[^\s\\]*$/i.test(u)?u:null;
 for(const [id,e] of Object.entries(entries)){
  if(!e.present||!e.f.length)continue;const d=by.get(id);
  for(const field of e.f){
   const key=id+'|'+field,review=reviewed[key],leads=[];
   for(const x of (d?.evidence||[]).filter(x=>x.field===field))if(x.value)for(const source of x.sourceIds||[])leads.push({value:String(x.value),url:origin+'/song/'+encodeURIComponent(source),external:false,basis:'Related archive recording; not independent evidence'});
   if(field==='Duration')for(const m of [...(checked[id]?.matches||[]),...(desktop[id]?.matches||[])]){
    const url=safe(m.url),value=durationCandidate713(m.lengthMs);if(url&&value)leads.push({value,url,external:true,basis:'External recording candidate; version not verified'});
   }
   if(field==='Producer')for(const m of desktop[id]?.matches||[]){const url=safe(m.url);if(url)for(const c of m.credits||[])if(typeof c==='string'&&/\bproducer\b/i.test(c))leads.push({value:null,url,external:true,basis:'Credit to inspect: '+c.slice(0,220)});}
   const unique=[...new Map(leads.map(x=>[x.url+'|'+x.value+'|'+x.basis,x])).values()],values=[...new Set(unique.map(x=>x.value).filter(Boolean))];
   const status=!e.eligible?'Manual inspection':review?'User-reviewed draft':skipped[key]?'Deferred':values.length>1?'Conflicting candidates':unique.length?'Evidence to review':'Needs sources';
   out.push({id,key,title:e.t,era:e.e,version:e.v,field,status,proposed:values.length===1?values[0]:null,leads:unique,url:origin+'/song/'+encodeURIComponent(id),review:review||null});
  }
 }
 const rank={'User-reviewed draft':0,'Evidence to review':1,'Conflicting candidates':2,'Needs sources':3,'Manual inspection':4,'Deferred':5};
 return out.sort((a,b)=>rank[a.status]-rank[b.status]||a.title.localeCompare(b.title)||a.field.localeCompare(b.field));
}
function submittedEdits722(){try{const x=JSON.parse(localStorage.getItem('wrld-native-edits-722')||'{}');return x&&typeof x==='object'&&!Array.isArray(x)?x:{};}catch{return {};}}
function researchPriority724(x){return (canFill723(x)?1000:0)+(x.review?.value?500:0)+(x.evidenceScore||0)+(x.field==='BPM'?5:0);}

const scrape733=progress.scrape733 ||= {enabled:false,checked:{},last:0,until:0,status:'Not started'};
scrape733.checked ||= {};
let scrapeBusy733=false,archiveLinks733=null,archiveIndex733=null;
function value733(field,value){
 let t=String(value??'').trim();
 if(field==='BPM')t=t.replace(/\s*bpm$/i,'').trim();
 if(field==='Musical key'){const m=t.match(/^([A-G](?:[#b♯♭])?)\s*(major|minor|m)$/i);if(m)t=m[1]+' '+(m[2].toLowerCase()==='major'?'Major':'Minor');}
 return factValue64(field,t)?t:null;
}
function normFact733(field,v){
 if(field==='BPM')return String(Number(v));
 if(field==='Musical key')return wrldKey730(v)||norm(v);
 if(field==='Producer')return String(v).split(/[,;]/).map(norm).sort().join('|');
 return norm(v);
}
function eligible733(x){return !!x?.id&&!!x.full&&['released','unreleased','leaked'].includes(x.s)&&!/stem edit|session edit|live|remix|mashup|sped up|slowed/i.test(x.ty||'');}
function completeDate733(x){return /^\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])$/.test(String(x||''));}
function groupLeads733(pool){
 const groups=new Map(),out=new Map();
 for(const x of pool){if(!eligible733(x)||!x.vk||!x.e)continue;const k=x.e+'|'+x.vk;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(x);}
 for(const group of groups.values())for(const x of group)for(const [field,key] of [['BPM','bpm'],['Musical key','key'],['Producer','pr']]){
  if(value733(field,x[key])||String(x[key]??'').trim()&&!/^(unknown|n\/a|none|-|—|\?)$/i.test(String(x[key]).trim()))continue;
  const matches=group.filter(y=>y.id!==x.id&&completeDate733(x.rec)&&x.rec===y.rec&&!!x.d&&x.d===y.d&&(field==='Producer'?!!x.bpm&&Number(x.bpm)===Number(y.bpm)&&!!x.key&&wrldKey730(x.key)===wrldKey730(y.key):!!x.pr&&normFact733('Producer',x.pr)===normFact733('Producer',y.pr))&&value733(field,y[key]));
  if(!matches.length)continue;
  const leads=matches.slice(0,8).map(y=>({value:value733(field,y[key]),url:location.origin+'/song/'+encodeURIComponent(y.id),external:false,basis:'Related version: same catalog group, exact recording date, duration and '+(field==='Producer'?'tempo/key':'producer')+'. Version transfer still requires review.',grade:'cross-reference'}));
  // Keep conflicting values instead of silently picking a majority.
  const values=new Set(matches.map(y=>normFact733(field,value733(field,y[key]))));
  if(values.size>1){for(const y of matches){const v=value733(field,y[key]);if(!leads.some(l=>normFact733(field,l.value)===normFact733(field,v)))leads.push({value:v,url:location.origin+'/song/'+encodeURIComponent(y.id),external:false,basis:'Conflicting related-version value',grade:'cross-reference'});}}
  out.set(x.id+'|'+field,leads);
 }
 return out;
}
function archiveGroup733(){if(archiveIndex733!==indexData||!archiveLinks733){archiveIndex733=indexData;archiveLinks733=groupLeads733(indexData||[]);}return archiveLinks733;}
function archiveText800(el){
 const links=[...el.querySelectorAll('a')].map(a=>a.textContent.trim()).filter(Boolean);
 return links.length>1&&links.join('').replace(/\s+/g,'')===String(el.textContent||'').replace(/\s+/g,'')?[...new Set(links)].join(', '):String(el.textContent||'').trim();
}
function publicFields733(doc,id){
 const main=doc.querySelector('main');if(!main)return {};
 const canonical=doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
 if(canonical&&idFrom(canonical)!==id)return {};
 const found={};
 const capture=(label,value)=>{
  const field=editFields712.map(x=>x[1]).find(f=>fieldLabel723(f,label));
  if(!field)return;const v=value733(field,value);if(!v)return;
  (found[field] ||= []).push(v);
 };
 for(const dt of main.querySelectorAll('dt'))if(dt.nextElementSibling?.tagName==='DD')capture(dt.textContent,archiveText800(dt.nextElementSibling));
 for(const row of main.querySelectorAll('tr,[role="row"]')){const cells=[...row.querySelectorAll(':scope > th,:scope > td,:scope > [role="cell"],:scope > [role="rowheader"]')];if(cells.length===2)capture(cells[0].textContent,archiveText800(cells[1]));}
 return Object.fromEntries(Object.entries(found).map(([f,vs])=>[f,[...new Map(vs.map(v=>[normFact733(f,v),v])).values()]]));
}
function archiveSuggestions733(items){
 const groups=archiveGroup733();
 return items.map(x=>{
  if(x.status==='Submitted by you'||x.status==='Deferred'||x.status==='Manual inspection'||x.review)return x;
  const page=scrape733.checked[x.id]?.fields?.[x.field]||[];
  const pageLeads=page.map(value=>({value,url:x.url,external:false,basis:'Explicit labelled field on the exact public song page; check whether already populated.',grade:'exact-page'}));
  const leads=[...new Map([...pageLeads,...(groups.get(x.key)||[]),...x.leads].map(l=>[l.url+'|'+l.value,l])).values()];
  const values=[...new Map(leads.filter(l=>value733(x.field,l.value)).map(l=>[normFact733(x.field,l.value),value733(x.field,l.value)])).values()];
  const status=values.length>1?'Conflicting candidates':leads.length?'Evidence to review':'Needs sources';
  const score=values.length!==1?0:pageLeads.length?80:leads.some(l=>l.grade==='cross-reference')?60:20;
  return {...x,leads,status,proposed:values.length===1?values[0]:null,evidenceScore:score,exactPage:page.length>0};
 });
}
async function archiveScan733(){
 if(!scrape733.enabled||scrapeBusy733||state.dead||!owner||!indexData?.length||Date.now()<scrape733.until||Date.now()-scrape733.last<30000)return;
 const now=Date.now();
 const list=suggestions713().filter(x=>!x.review&&['Needs sources','Evidence to review','Conflicting candidates'].includes(x.status)&&now-Number(scrape733.checked[x.id]?.at||0)>7*86400000);
 const next=auditSourceJob802(now)||list[0];if(!next){scrape733.enabled=false;scrape733.status='Finished eligible page checks; recheck in seven days or refresh catalog';save();render();return;}
 scrapeBusy733=true;scrape733.last=now;scrape733.status='Reading public page: '+next.title;save();
 try{
  const url=new URL(next.url,location.origin);if(url.origin!==location.origin||idFrom(url.href)!==next.id)throw Error('Unexpected source URL');
  const response=await fetch(url.href,{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!response.ok){if(response.status===429||response.status===403){scrape733.enabled=false;scrape733.status='Stopped: site returned '+response.status+'; do not bypass access restrictions';save();return;}throw Error('HTTP '+response.status);}
  const doc=new DOMParser().parseFromString(await response.text(),'text/html');
  const fields={...publicFields733(doc,next.id),...auditPublic802(doc,next.id)};scrape733.checked[next.id]={at:now,fields};recordLearn800('page',next.era||'unknown',Object.keys(fields).length>0,'Labelled public fields observed; not independent verification');
  scrape733.status=Object.keys(fields).length?'Labelled public fields found: '+next.title:'No labelled fields in initial HTML: '+next.title+' (may require visible page)';
 }catch(e){scrape733.status='Page scan paused: '+String(e.message||e).slice(0,100);scrape733.until=now+15*60000;}
 finally{scrapeBusy733=false;save();render();}
}
function renderArchive733(root){
 const a=suggestions713(),ready=a.filter(x=>!x.exactPage&&canFill723(x)),conflicts=a.filter(x=>x.status==='Conflicting candidates'),onPage=a.filter(x=>x.exactPage);
 const panel=node('div');panel.className='v6mission';
 panel.append(node('h3','Archive scanner'),node('p',editLog712.scanned+' catalog entries · '+a.length+' missing-field opportunities'),node('small',ready.length+' candidate values · '+conflicts.length+' conflicts · '+onPage.length+' already visible on source pages'),node('small',Object.keys(scrape733.checked).length+' public pages checked · '+scrape733.status));
 panel.append(button('Scan / refresh catalog',refreshSuggestions713),button(scrape733.enabled?'Pause page scanner':'Start page scanner',()=>{scrape733.enabled=!scrape733.enabled;scrape733.status=scrape733.enabled?'Waiting for next eligible page':'Paused';save();render();}));
 const first=ready[0];if(first){panel.append(node('p','Next evidence candidate: '+first.title+' · '+first.field+' = '+(first.review?.value||first.proposed)));for(const l of first.leads.slice(0,3))panel.append(node('small',l.basis),link('Inspect source',l.url));panel.append(button('Approve & Fill next',()=>approveNavigate725(first)));}
 panel.append(node('small','Public pages only; one request per 30 seconds. Related recordings are leads, not verified facts. Conflicts and values already visible on the target page are excluded from filling. Native Save / Done remains manual.'));
 root.append(panel);
}

function suggestions713(){const submitted=submittedEdits722();return archiveSuggestions733(buildSuggestions713(editLog712.entries,research57.drafts,research57.checked,desktop70.results,facts64.reviewed,facts64.skipped,location.origin).map(x=>submitted[x.key]?{...x,status:'Submitted by you',submittedAt:submitted[x.key]}:x)).sort((a,b)=>researchPriority724(b)-researchPriority724(a));}
function markSubmitted722(x){if(idFrom(location.href)!==x.id)return;const log=submittedEdits722();log[x.key]=Date.now();try{localStorage.setItem('wrld-native-edits-722',JSON.stringify(log));}catch{msg('Could not save local submission marker');return;}msg('Marked '+x.field+' as submitted by you; editor approval not verified.');render();}
function nextNativeCandidate722(id){return suggestions713().find(x=>x.id!==id&&x.status!=='Submitted by you'&&x.status!=='Deferred'&&x.status!=='Manual inspection'&&!!(x.review?.value||x.proposed));}

function refreshSuggestions713(){
 if(suggestRefresh713)return;suggestRefresh713=true;indexAt=0;
 loadIndex().then(()=>{refreshResearch57();msg('Edit suggestions refreshed from public catalog.');}).catch(e=>msg('Edit refresh failed: '+e.message)).finally(()=>{suggestRefresh713=false;render();});
}
function nativeEditLabel721(label){return /^(?:suggest an edit|suggest edits?|suggest a correction)$/.test(norm(label));}
function nativeEditorActive722(){if(!idFrom(location.href))return false;const root=document.querySelector('main')||document.body;const text=String(root.innerText||'');return /editor checks your edits before they show/i.test(document.body.innerText||text)&&(/checked first/i.test(document.body.innerText||text)||/(?:^|\n)\s*Editing\s+[^\n]+/i.test(text));}
function nativeUnique722(predicate){if(!idFrom(location.href))return null;const root=document.querySelector('main')||document.body;const hits=[...root.querySelectorAll('button,a,[role="button"],[role="menuitem"],[role="option"]')].filter(visible).filter(e=>labels(e).some(predicate));return hits.length===1?hits[0]:null;}
function nativeAdd722(){return nativeEditorActive722()?nativeUnique722(t=>/^(?:\+\s*)?add$/.test(norm(t))):null;}
function nativeMenuName722(t){return ['Alternate titles','Released or surfaced','File names','Session titles','Instrumental','Available files','Session tracking','Compatible keys','Length','Stems','Key and BPM notes','Add the lyrics','Leaked by','First previewed','Notes','How it leaked'].find(n=>norm(n)===norm(t))||null;}
function nativeMenuChoices722(){if(!nativeEditorActive722())return [];return [...new Set([...document.querySelectorAll('button,[role="button"],[role="menuitem"],[role="option"]')].filter(visible).flatMap(e=>labels(e).map(nativeMenuName722).filter(Boolean)))];}
function openNativeAdd722(){const c=nativeAdd722();if(!c){msg('Open the native editor first. Add control not uniquely recognized.');return;}c.click();msg('Opened native Add menu. Select the relevant available field.');render();}

function nativeEditControl721(){
 return nativeUnique722(nativeEditLabel721);
}
function openNativeEdit721(){
 if(nativeEditorActive722()){msg('Native song editor is already open.');return;}
 const control=nativeEditControl721();
 if(!control){msg('Native Suggest edits control not visible or ambiguous. Open it from the song page or song actions menu.');return;}
 control.click();msg('Opened native Suggest edits control; verify and submit on the website.');
}
function copyCandidate721(value){navigator.clipboard.writeText(String(value)).then(()=>msg('Candidate value copied; verify exact recording before submitting.')).catch(()=>msg('Clipboard unavailable; copy the displayed candidate manually.'));}
function renderSuggestions713(root){
 const all=suggestions713(),reviewed=all.filter(x=>x.status==='User-reviewed draft'),leads=all.filter(x=>x.status==='Evidence to review');
 root.append(node('p',all.length+' field opportunities · '+new Set(all.map(x=>x.id)).size+' recordings'),node('p',reviewed.length+' reviewed drafts · '+leads.length+' evidence leads'),node('small','Regenerated on catalog and research updates. Candidate values are not verified facts.'),node('small',desktop70.connected?'Desktop connected · public source research available':desktopToken70?'Desktop paired but offline · browser lookup fallback (may be blocked by browser policy)':'Desktop not paired · browser lookup only'));
 root.append(button('Refresh suggestions now',refreshSuggestions713),button('Export every suggestion',()=>downloadJSON('wrld-auto-suggestions.json',{version:VERSION60,at:new Date().toISOString(),catalogScan:editLog712.at,suggestions:suggestions713()})),button('Export approved drafts',()=>downloadJSON('wrld-reviewed-suggestions.json',{at:new Date().toISOString(),drafts:suggestions713().filter(x=>x.status==='User-reviewed draft').map(x=>x.review)})));
 root.append(node('small','Use native Suggest edits → Add where appropriate. Existing fields may be edited in place. Candidates are not verified facts.'));const next=nextNativeCandidate722(null);if(next)root.append(link('Next candidate: '+next.title+' · '+next.field,next.url));
 const q=node('input');q.placeholder='Search songs or fields';q.value=suggestSearch713;root.append(q);
 const sel=node('select');for(const n of ['Ready with value','BPM ready','all','Evidence to review','Conflicting candidates','Needs sources','User-reviewed draft','Submitted by you','Manual inspection','Deferred']){const o=node('option',n==='all'?'All suggestions':n);o.value=n;sel.append(o);}sel.value=suggestFilter713;root.append(sel);
 const list=node('div');root.append(list);
 const draw=()=>{list.replaceChildren();const needle=norm(suggestSearch713),hits=all.filter(x=>(suggestFilter713==='Ready with value'?canFill723(x):suggestFilter713==='BPM ready'?canFill723(x)&&x.field==='BPM':suggestFilter713==='all'?x.status!=='Submitted by you':x.status===suggestFilter713)&&(!needle||norm([x.title,x.field,x.era,x.version].join(' ')).includes(needle)));const pages=Math.max(1,Math.ceil(hits.length/15));suggestPage713=Math.min(suggestPage713,pages-1);list.append(node('p',hits.length+' results · page '+(suggestPage713+1)+'/'+pages));
 for(const x of hits.slice(suggestPage713*15,suggestPage713*15+15)){
  const row=node('div');row.className='item';row.append(link(x.title,x.url),node('p',x.field+' · '+x.status),node('small',x.proposed?'Candidate: '+x.proposed:'No single documented candidate'));
  for(const l of x.leads.slice(0,3))row.append(node('p',l.basis+(l.value?' · '+l.value:'')),link('Inspect source',l.url));
  if(x.review?.value||x.proposed)row.append(answerInput724(x));
  row.append(link('Suggest an edit → open song',x.url));
  if(canFill723(x))row.append(button('Approve & Fill',()=>approveNavigate725(x)),button('Copy value',()=>copyCandidate721(x.review?.value||x.proposed)));else if(x.status==='Needs sources'||x.status==='Evidence to review')row.append(button('Add verified value',()=>reviewValue725(row,x)));
  if(x.status!=='Manual inspection'&&x.status!=='Deferred'&&x.status!=='Submitted by you')row.append(link('Research field','https://www.google.com/search?q='+encodeURIComponent('Juice WRLD '+x.title+' '+x.version+' '+x.field+(x.field==='BPM'?' tempo song BPM exact recording':' official credits'))),button('Defer',()=>{facts64.skipped[x.key]=Date.now();save();render();}));
  else if(x.status==='Deferred')row.append(button('Reopen',()=>{delete facts64.skipped[x.key];save();render();}));
  list.append(row);
 }
 list.append(button('Previous',()=>{if(suggestPage713>0){suggestPage713--;draw();}}),button('Next',()=>{if(suggestPage713+1<pages){suggestPage713++;draw();}}));};
 q.oninput=()=>{suggestSearch713=q.value;suggestPage713=0;draw();};sel.onchange=()=>{suggestFilter713=sel.value;suggestPage713=0;draw();};draw();
}

function refreshResearch57(){
 if(!indexData?.length||researchCatalog57===indexData)return;
 const now=Date.now();editLog712.entries=reconcileEdits712(editLog712.entries,indexData,now);editLog712.scanned=indexData.length;editLog712.at=now;
 researchCatalog57=indexData;research57.drafts=draftResearch57(indexData);research57.at=now;
 research57.status=research57.drafts.length+' missing-field research leads · '+research57.drafts.filter(x=>x.evidence.length).length+' with catalog cross-references';save();
}
function useDesktop714(token,enabled,connected){return !!(token&&enabled&&connected);}
async function researchTick57(){
 if(state.dead)return;
 refreshResearch57();
 if(!owner||!state.enabled||researchBusy57||!prefs.research70)return;
 if(useDesktop714(desktopToken70,prefs.desktopResearch70,desktop70.connected)){await desktopResearchTick70();return;}
 if(Date.now()-research57.lastLookup<120000)return;
 const lead=research57.drafts.find(x=>factRemaining64(x).length&&x.status==='released'&&!/demo|remix|live|edit|session/i.test(x.version)&&Date.now()-Number(research57.checked[x.id]?.at||0)>7*86400000);
 if(!lead)return;
 researchBusy57=true;research57.lastLookup=Date.now();
 try{
  const q='recording:"'+lead.title.replace(/["\\]/g,' ')+'" AND artist:"Juice WRLD"';
  const url='https://musicbrainz.org/ws/2/recording/?fmt=json&limit=10&query='+encodeURIComponent(q);
  const r=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('HTTP '+r.status);
  const j=await r.json();const matches=matchMB57(lead,Array.isArray(j.recordings)?j.recordings:[]);
  research57.checked[lead.id]={at:Date.now(),matches,status:matches.length?'Candidate sources found':'No exact official recording match'};
  research57.error='';
 }catch(e){research57.checked[lead.id]={at:Date.now(),matches:[],status:'Lookup unavailable'};research57.error='External lookup unavailable: '+String(e.message).slice(0,120);research57.lastLookup=Date.now()+15*60000;noteIncident60('archive-research','External recording lookup failed: '+e.message);}
 finally{researchBusy57=false;save();}
}
function renderResearch57(){
 const a=state.badges.Archivist;body.append(node('h3','Archive research'));
 if(a)body.append(bar55('Archivist',a.current,a.target,'Official approved suggestions · last observed'));
 const ready=research57.drafts.filter(x=>x.evidence.length||research57.checked[x.id]?.matches?.length);
 body.append(node('p',research57.status),node('small',ready.length+' evidence leads ready for review · '+Object.keys(research57.checked).length+' external checks'));
 if(research57.error)body.append(node('small',research57.error));
 for(const d of ready.slice(0,2)){
  const item=node('div');item.className='item';item.append(link(d.title,'/song/'+encodeURIComponent(d.id)));
  for(const e of d.evidence.slice(0,3)){item.append(node('p',e.field+': '+e.value+' (candidate)'),node('small',e.basis));for(const id of e.sourceIds.slice(0,2))item.append(link('Catalog evidence','/song/'+encodeURIComponent(id)));}
  for(const m of (research57.checked[d.id]?.matches||[]).slice(0,2))item.append(node('p','MusicBrainz candidate'+(m.lengthMs?' · '+Math.round(m.lengthMs/1000)+' seconds':'')),link('Verify source',m.url));
  body.append(item);
 }
 body.append(node('small','Drafts are collected automatically; verify exact recording and submit genuine corrections yourself.'));
}
function factValue64(field,v){
 const x=String(v??"").trim();if(!x||x.length>240||/^(unknown|n\/a|none|maybe|probably|tbd|[-—?]+)$/i.test(x))return false;
 if(field==="BPM")return /^\d{2,3}(?:\.\d{1,2})?$/.test(x)&&+x>=20&&+x<=350;
 if(field==="Duration")return /^\d{1,2}:[0-5]\d$/.test(x);
 if(field==="Musical key")return /^[A-G](?:[#b♯♭])?\s+(?:major|minor)$/i.test(x);
 if(field==="Recording date"){if(!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;const n=new Date(x+"T00:00:00Z");return Number.isFinite(+n)&&n.toISOString().slice(0,10)===x&&+n<=Date.now();}
 return field==="Producer";
}
function factDomain64(h){h=String(h).toLowerCase().replace(/^www\./,"");if(!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h)||h==="juicewrld.io"||h.endsWith(".juicewrld.io"))return null;return h.split(".").slice(-2).join(".");}

const facts64=progress.facts64 ||= {reviewed:{},skipped:{},selected:null};
facts64.reviewed ||= {};facts64.skipped ||= {};

function factKey64(id,field){return id+'|'+field;}
function factRemaining64(d){return d.missing.filter(f=>!facts64.reviewed[factKey64(d.id,f)]&&!facts64.skipped[factKey64(d.id,f)]);}
function factSource64(url,excerpt){try{const u=new URL(url);const domain=factDomain64(u.hostname);if(u.protocol!=='https:'||u.username||u.password||!domain||excerpt.trim().length<8||excerpt.length>500)return null;return {url:u.href,excerpt:excerpt.trim(),domain};}catch{return null;}}
function factText64(r){return 'Song: '+r.title+'\nRecording: '+r.songUrl+'\nVersion: '+(r.version||'Check exact version')+'\nField: '+r.field+'\nSuggested value: '+r.value+'\n\nEvidence supplied by reviewer:\n'+r.sources.map((x,i)=>(i+1)+'. '+x.url+'\n'+x.excerpt).join('\n\n')+'\n\nReviewed by user for this recording; please verify against archive standards.';}
function factReview64(inner){
 const badge=state.badges.Archivist;if(badge)inner.append(bar55('Archivist',badge.current,badge.target,'Approved suggestions · last observed'));
 const all=research57.drafts.filter(d=>factRemaining64(d).length),local=Object.values(facts64.reviewed);
 inner.append(node('p',all.length+' songs with missing fields · '+local.length+' user-reviewed drafts'),node('small','No guessed facts. Verify the exact recording and independent sources; a matching title or catalog entry alone is not proof.'));
 if(research57.error)inner.append(node('small',research57.error+' · use direct source searches below.'));
 let d=all.find(x=>x.id===facts64.selected)||all[0];if(d){facts64.selected=d.id;
  const field=factRemaining64(d)[0],key=factKey64(d.id,field),terms='Juice WRLD '+d.title+' '+(d.version||'')+' '+field;
  inner.append(node('h3',d.title),node('small',[d.era,d.version,d.duration,d.date].filter(Boolean).join(' · ')),node('p','Missing: '+field),link('Open exact song','/song/'+encodeURIComponent(d.id)),node('p'),link('Find official credits / session documentation','https://www.google.com/search?q='+encodeURIComponent(terms+' official credits liner notes')),node('p'),link('Find recording on MusicBrainz','https://musicbrainz.org/search?type=recording&query='+encodeURIComponent(d.title+' Juice WRLD')));
  for(const e of d.evidence.filter(e=>e.field===field)){inner.append(node('p','Unverified related-recording lead: '+e.value));for(const id of e.sourceIds.slice(0,3))inner.append(link('Related recording, not independent proof','/song/'+encodeURIComponent(id)),node('p'));}
  for(const m of (research57.checked[d.id]?.matches||[]).slice(0,3))inner.append(link('MusicBrainz candidate',m.url),node('p'));
 const localResearch=desktop70.results[d.id];if(localResearch){inner.append(node('small','Desktop research: '+localResearch.state));for(const m of localResearch.matches||[]){if(!/^https:\/\/(?:musicbrainz\.org|music\.apple\.com|itunes\.apple\.com)\//i.test(m.url))continue;inner.append(node('p',m.source+' candidate · '+(m.lengthMs?Math.round(m.lengthMs/1000)+' sec · ':'')+(m.album||'')),link('Inspect source',m.url),node('small',m.note),node('p'));for(const c of (m.credits||[]).slice(0,10))inner.append(node('small','Credit lead: '+c),node('p'));if(m.isrcs?.length)inner.append(node('small','ISRC candidates: '+m.isrcs.join(', ')));}for(const e of localResearch.errors||[])inner.append(node('small',e));}
  const tools=node('div');tools.className='v6tools';
  tools.append(link('Suggest an edit → open song','/song/'+encodeURIComponent(d.id)),button('Skip field',()=>{facts64.skipped[key]=Date.now();save();render();}),button('Next song',()=>{facts64.selected=all[(all.indexOf(d)+1)%all.length]?.id||null;save();render();}));inner.append(tools);
  const candidate=suggestions713().find(x=>x.key===key);
  if(candidate?.proposed)inner.append(node('p','Candidate: '+candidate.proposed),button('Copy candidate value',()=>copyCandidate721(candidate.proposed)));

 }
 for(const r of local.sort((a,b)=>b.at-a.at).slice(0,8)){const row=node('div');row.className='item';row.append(node('b',r.title+' · '+r.field),node('p',r.value),node('small','User-reviewed draft · not submitted'),button('Copy suggestion',async()=>{try{await navigator.clipboard.writeText(factText64(r));msg('Copied reviewed draft for '+r.title);}catch{downloadJSON('wrld-reviewed-fact.json',r);}}),link('Open song to submit',r.songUrl));inner.append(row);}
 if(Object.keys(facts64.skipped).length)inner.append(button('Revisit skipped fields',()=>{facts64.skipped={};save();render();}));
}

function endlessDone57(){const b=state.badges.Endless;return !!(b&&(b.done||(Number.isFinite(b.current)&&b.current>=100)));}


function wrldMeta75(x){
 const n=v=>String(v??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
 const good=v=>v&&!/^(?:unknown|n\/a|none|\?|—|-)$/i.test(v);
 const list=v=>[...new Set((Array.isArray(v)?v:String(v??'').split(/[,;]|\s+&\s+/)).map(n).filter(good))].sort();
 const m=String(x.d||'').match(/^(\d+):([0-5]\d)$/),y=Number(String(x.rec||'').slice(0,4));
 return {id:x.id,title:x.t,era:n(x.e),year:y>=2010&&y<=2020?y:null,length:m?+m[1]*60+ +m[2]:null,producer:list(x.pr),key:n(x.key).replace(/♭/g,'b').replace(/♯/g,'#').replace(/\s+minor\b/g,'m').replace(/\s+major\b/g,''),status:n(x.s==='unreleased'?'leaked':x.s)};
}
function wrldFeedback75(g,a){
 if(g.id===a.id)return 'WIN';
 const eq=(x,y)=>x&&y?x===y?'=':'!':'?';
 const num=(x,y,near)=>x==null||y==null?'?':x===y?'=':(Math.abs(x-y)<=near?'~':'!')+(y>x?'+':'-');
 const prod=!g.producer.length||!a.producer.length?'?':g.producer.join('|')===a.producer.join('|')?'=':g.producer.some(p=>a.producer.includes(p))?'~':'!';
 return [eq(g.era,a.era),num(g.year,a.year,1),prod,num(g.length,a.length,15),eq(g.key,a.key),eq(g.status,a.status)].join('/');
}
function wrldRank75(pool,remaining,attempt=0){
 if(!Array.isArray(pool)||!Array.isArray(remaining)||!remaining.length)return [];
 const answers=remaining.map(wrldMeta75),ids=new Set(answers.map(a=>a.id));
 const names=new Set(),unique=pool.filter(x=>{const k=String(x.t).toLowerCase().trim();if(names.has(k))return false;names.add(k);return true;});
 const sample=unique.length<=260?unique:unique.filter((_,i)=>Math.floor(i*260/unique.length)!==Math.floor((i-1)*260/unique.length));
 const choices=remaining.length<=12||attempt>=5?remaining:[...new Map([...remaining.slice(0,100),...sample].map(x=>[x.id,x])).values()];
 return choices.map(x=>{
  const g=wrldMeta75(x),buckets=new Map();for(const a of answers){const key=wrldFeedback75(g,a);buckets.set(key,(buckets.get(key)||0)+1);}
  let entropy=0,sum=0,worst=0;for(const count of buckets.values()){const p=count/answers.length;entropy-=p*Math.log2(p);sum+=count*count;worst=Math.max(worst,count);}
  const unknown=answers.filter(a=>!a.era||a.year==null||a.length==null||!a.producer.length||!a.key).length/answers.length;
  const candidate=ids.has(x.id),score=entropy+(candidate?(remaining.length<=8?1:.12):0)-unknown*.05;
  return {song:x,score,entropy,expected:sum/answers.length,worst,candidate};
 }).sort((a,b)=>b.score-a.score||a.expected-b.expected||Number(b.candidate)-Number(a.candidate)||String(a.song.t).localeCompare(String(b.song.t))).slice(0,8);
}
let wrldCache75={pool:null,key:'',rank:[]};
function wrldRankCached75(pool,hits,clues){
 const key=JSON.stringify([hits.map(x=>x.id),clues]);
 if(wrldCache75.pool!==pool||wrldCache75.key!==key){wrldCache75={pool,key,rank:wrldRank75(filterClues55(pool,[]).filter(x=>!clues.some(c=>c.title&&wrldTitle730(c.title)===wrldTitle730(x.t))),hits,clues.length)};}
 return wrldCache75.rank;
}
function fillWrld75(title){
 if(!location.pathname.startsWith('/games/wrldle')||!game55.active||!prefs.gameAssist70)return msg('Open an active WRLDle round.');
 const selected=wrldBoard717(document.querySelector('main')||document.body);if(!selected||selected.mode!==game55.mode)return msg('Mode changed; wait for updated recommendations.');
 const latest=readGame55();if(!latest.active||!latest.ranked?.some(x=>x.song.t===title))return msg('Clues changed; use the updated recommendation.');
 const inputs=[...selected.board.querySelectorAll('form.gm-guess input')].filter(e=>visible(e)&&!e.readOnly&&[e.placeholder,e.getAttribute('aria-label')].some(t=>['name a song','your guess'].includes(norm(t))));
 if(inputs.length!==1)return msg('Guess field not uniquely recognized; copy the recommendation instead.');
 const el=inputs[0],setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value')?.set;
 if(!setter)return msg('Cannot fill the guess field; enter the song manually.');
 el.focus();setter.call(el,title);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));
 msg('Filled guess: '+title+' · select matching song if needed, then submit yourself.');
}
function renderWrld75(root){
 const ranked=game55.ranked||[],best=ranked[0];root.append(node('h3','Smart Guesser'),node('small',game55.note));
 if(!best){root.append(node('p',game55.active?'No reliable recommendation yet. Check the clue-reader status above.':'Open Daily or Unlimited WRLDle and load the public catalog.'));return;}
 root.append(node('p',game55.hits.length+' possible catalog titles · '+game55.clues.length+' clue rows'));
 const card=node('div');card.className='v6mission';card.append(node('small','RECOMMENDED GUESS'),node('h2',best.song.t),node('p',(best.candidate?'Possible answer':'Information-gain probe')+' · '+best.entropy.toFixed(2)+' estimated bits'),node('small','Estimated remaining titles after guess: '+best.expected.toFixed(1)+' · largest modeled group: '+best.worst),button('Fill guess',()=>fillWrld75(best.song.t)),button('Copy title',()=>navigator.clipboard.writeText(best.song.t).catch(()=>msg('Copy unavailable; enter the title manually.'))));root.append(card);
 for(const item of ranked.slice(1,5)){root.append(node('p',item.song.t+' · '+(item.candidate?'candidate':'probe')+' · '+item.entropy.toFixed(2)+' bits'),button('Fill '+item.song.t,()=>fillWrld75(item.song.t)));}
 root.append(node('small','Estimated clue partitions use known catalog fields. Native hit/near/miss feedback is read directly. Feature metadata is not reliably mapped; unknown fields remain possible. No hidden answers; Unlimited autoplay uses native controls when enabled.'));
}


function selectedWrldMode717(options){
 const active=options.filter(o=>o.visible&&o.checked&&['daily','unlimited'].includes(o.value));
 return active.length===1?active[0].value:null;
}
function wrldBoard717(main){
 const boards=[...main.querySelectorAll('section.gm-game')].filter(visible);
 if(boards.length!==1)return null;
 const board=boards[0],options=[...board.querySelectorAll('[role="radiogroup"] [role="radio"][data-value]')].map(e=>({visible:visible(e),checked:e.getAttribute('aria-checked')==='true',value:e.getAttribute('data-value')}));
 const mode=selectedWrldMode717(options);
 return mode?{board,mode}:null;
}

function wrldColumn731(value){
 const col=String(value||'').toLowerCase().trim();
 return ({producer:'producers',feature:'features',duration:'length',time:'length',recorded:'year',recordingyear:'year'})[col]||col;
}
function wrldRows731(board){return [...board.querySelectorAll('ol.gm-rows li.gm-row, .gm-rows .gm-row')].filter(visible).slice(0,8);}
function wrldCell731(cell,col){
 const shown=(cell.querySelector('.gm-cell-value')?.textContent||'').trim(),tooltip=(cell.getAttribute('title')||'').trim();
 const hint=[cell.querySelector('.sr-only')?.textContent,cell.getAttribute('aria-label'),cell.getAttribute('data-result'),cell.getAttribute('data-state')].filter(Boolean).join(' ');
 let kind=cell.classList.contains('gm-cell--hit')?'exact':cell.classList.contains('gm-cell--near')?'close':cell.classList.contains('gm-cell--miss')?'miss':'unknown';
 if(kind==='unknown'){
  if(/\b(?:incorrect|not correct|no match|wrong|miss)\b/i.test(hint))kind='miss';
  else if(/\b(?:partial|close|near|related)\b/i.test(hint))kind='close';
  else if(/\b(?:correct|exact match|matched|hit)\b/i.test(hint))kind='exact';
 }
 const fallback=cell55(cell);
 if(kind==='unknown'&&['exact','close','miss'].includes(fallback.kind))kind=fallback.kind;
 const value=col==='producers'||col==='features'?(tooltip&&!/\b(?:hidden song|correct|incorrect|no match|matches)\b/i.test(tooltip)?tooltip:shown):(shown||tooltip);
 const up=!!cell.querySelector('svg.lucide-arrow-up')||/\bhidden song is (?:later|longer)\b/i.test(hint)||fallback.dir==='up';
 const down=!!cell.querySelector('svg.lucide-arrow-down')||/\bhidden song is (?:earlier|shorter)\b/i.test(hint)||fallback.dir==='down';
 return {t:value||'',kind,match:kind==='exact',dir:up&&!down?'up':down&&!up?'down':null};
}
function wrldRowClue731(title,values){
 const keys=['era','year','producers','length','key','status','features'];
 if(!title||!values.era||!values.year||!values.length||!values.key||!values.status)return null;
 const unknown={t:'',kind:'unknown',match:false,dir:null};
 const c=decodeRow715([{t:title},...keys.map(k=>values[k]||unknown)]);c.title=title;
 c.yearKind=values.year.kind;c.lengthKind=values.length.kind;
 c.producerFeedback={kind:values.producers?.kind||'unknown',value:values.producers?.t||''};
 c.featureFeedback={kind:values.features?.kind||'unknown',value:values.features?.t||''};
 return c;
}
function nativeClues716(main){
 const selected=wrldBoard717(main);if(!selected)return null;
 const board=selected.board,rows=wrldRows731(board),clues=[],diagnostics=[];
 for(const row of rows){
  const song=row.querySelector('.gm-song-title'),title=(song?.getAttribute('title')||song?.textContent||'').trim();
  const cells=[...row.querySelectorAll('.gm-cell[data-col], [data-col].gm-cell')],values={},duplicates=[];
  for(const cell of cells){const col=wrldColumn731(cell.getAttribute('data-col'));if(values[col]){duplicates.push(col);continue;}values[col]=wrldCell731(cell,col);}
  const c=duplicates.length?null:wrldRowClue731(title,values);
  diagnostics.push({title,columns:Object.entries(values).map(([col,v])=>({col,value:v.t,kind:v.kind,dir:v.dir})),duplicates,parsed:!!c});
  if(c)clues.push(c);
 }
 const m=(board.querySelector('.gm-progress-count')?.textContent||board.innerText||'').match(/\bGuess\s+([1-8])\s+of\s+8\b/i);
 return {clues,expected:m?+m[1]-1:null,diagnostics,rowCount:rows.length};
}

function numericFeedback716(actual,guess,kind,near){
 if(actual==null||guess==null||!Number.isFinite(actual)||!Number.isFinite(guess))return true;
 const distance=Math.abs(actual-guess);
 return kind==='exact'?distance===0:kind==='close'?distance>0&&distance<=near:kind==='miss'?distance>near:true;
}
function namesFeedback716(actual,clue){
 if(!clue||!actual.length||!clue.value||/^(unknown|none|n\/a|\?|—|-)$/i.test(clue.value.trim()))return true;
 const names=[...new Set(clue.value.split(/[,;]/).map(x=>x.trim().toLowerCase()).filter(Boolean))].sort();
 if(!names.length)return true;
 const match=actual.some(n=>names.includes(n)),exact=actual.length===names.length&&actual.every(n=>names.includes(n));
 return clue.kind==='exact'?exact:clue.kind==='close'?match&&!exact:clue.kind==='miss'?!match:true;
}
function feedback716(x,c){
 const m=wrldMeta75(x);
 return numericFeedback716(m.year,c.year,c.yearKind,1)&&numericFeedback716(m.length,c.length,c.lengthKind,15)&&namesFeedback716(m.producer,c.producerFeedback);
}

function readGame55(){
 const inactive=note=>({active:false,clues:[],hits:[],note});
 if(!prefs.gameAssist70)return inactive('Game assistance disabled in Settings.');
 if(!location.pathname.startsWith('/games/wrldle'))return inactive('Open Daily or Unlimited WRLDle for local clue assistance.');
 const main=document.querySelector('main')||document.body;
 const selected=wrldBoard717(main);
 if(!selected)return inactive('Select Daily or Unlimited WRLDle.');
 const mode=selected.mode;
 if(/\bGot it in \d+\b/i.test(selected.board.innerText||'')||!selected.board.querySelector('form.gm-guess'))return inactive('Round complete or not active.');
 const native716=nativeClues716(main),rows715=native716?[]:clueRows715(selected.board),clues=native716?native716.clues:rows715.map(row=>decodeRow715(row.map(cell55)));
 const guessMatch=(main.innerText||'').match(/\bGuess\s+([1-8])\s+of\s+8\b/i),expected=native716?.expected??(guessMatch?+guessMatch[1]-1:null);
 if(expected!==null&&expected!==clues.length)return {active:true,mode,clues,hits:[],ranked:[],diag:{expected,rowCount:native716?.rowCount??rows715.length,rows:native716?.diagnostics||[]},note:'Detected '+clues.length+' of '+expected+' completed guesses. No recommendation until all visible rows are recognized. Export the WRLDle interface for selector debugging.'};
 const strict=filterClues55(indexData||[],clues),relaxed=!strict.length&&clues.length>0;
 const seen=new Set(),hits=(relaxed?filterClues55(indexData||[],clues,true):strict).filter(x=>{const k=norm(x.t);if(seen.has(k))return false;seen.add(k);return true;});
 const ranked=wrldRankCached75(indexData||[],hits,clues);
 const diag={strict:strict.length,relaxed:relaxed?hits.length:null,expected,rowCount:native716?.rowCount??rows715.length,rows:native716?.diagnostics||[],afterEach:clues.map((_,i)=>filterClues55(indexData||[],clues.slice(0,i+1)).length)};
 return {active:true,mode,clues,hits,ranked,relaxed,diag,note:!indexData?'Waiting for catalog.':!hits.length?'No matches even with ambiguous producer and duration tolerance; export clue diagnostics.':clues.length+' guess rows · '+hits.length+' possible catalog titles'+(relaxed?' · metadata fallback (review uncertain matches)':'')+'.'};
}
function import55(){const f=node('input');f.type='file';f.accept='.json,application/json';f.onchange=async()=>{try{
 if(!f.files?.[0]||f.files[0].size>25000000)throw Error('Choose a diagnostic JSON under 25 MB.');
 const d=JSON.parse(await f.files[0].text());if(!d.badges||typeof d.badges!=='object'||!/^[5678]\./.test(String(d.version)))throw Error('Not an Autopilot report.');
 for(const [name,b] of Object.entries(d.badges)){if(!b||b.name!==name||typeof b.description!=='string'||typeof b.done!=='boolean')continue;const old=state.badges[name];if(!old||Number(b.at||0)>Number(old.at||0))state.badges[name]={name,description:b.description.slice(0,500),done:b.done,current:Number.isFinite(b.current)?b.current:null,target:Number.isFinite(b.target)?b.target:null,xp:Number.isFinite(b.xp)?b.xp:null,index:Number.isInteger(b.index)?b.index:null,total:140,closest:String(b.closest||'').slice(0,100),source:'imported snapshot',at:Number(b.at)||Date.now()};}
 for(const [id,at] of Object.entries(d.listening?.heard||{}))if(/^[a-z0-9_-]+$/i.test(id)&&Number.isFinite(at))state.heard[id]=Math.max(state.heard[id]||0,at);
 save();msg('Local report restored · '+Object.keys(state.badges).length+' badge records; snapshot, not live credit.');render();
 }catch(e){msg('Import: '+e.message);}};f.click();}
function bar55(label,c,t,note){const item=node('div');item.className='item';const row=node('div');row.className='row';const b=node('b',label);b.className='grow';row.append(b,node('small',c==null?'Unknown':c.toLocaleString()+(t?'/'+t.toLocaleString():'')));item.append(row);if(t&&c!=null){const bar=node('div'),fill=node('i');bar.className='bar';fill.style.width=Math.max(0,Math.min(100,c/t*100))+'%';bar.append(fill);item.append(bar);}if(note)item.append(node('small',note));return item;}
function compareVersion60(a,b){const parse=v=>/^\d+\.\d+\.\d+$/.test(v)?v.split(".").map(Number):null;const x=parse(a),y=parse(b);if(!x||!y)return null;for(let i=0;i<3;i++)if(x[i]!==y[i])return Math.sign(x[i]-y[i]);return 0;}
function incident60(list,code,message,at){const previous=list.find(x=>x.code===code&&x.message===message);if(previous){previous.count++;previous.last=at;return previous;}const item={code,message,first:at,last:at,count:1};list.unshift(item);list.splice(40);return item;}

const VERSION60='8.0.11', UPDATE60='https://raw.githubusercontent.com/creamypointer-code/wrld-autopilot/main/wrld-autopilot.user.js';
const health60=progress.health60 ||= {incidents:[],lastExport:0,update:{},version:VERSION60};
health60.incidents ||= [];health60.update ||= {};health60.version=VERSION60;
let updateBusy60=false,updateAttempt60=0,lowSince60=0,stall60=false,lastHealth60=0;
const sections60=new Map();
const css60=node('style',"\n:host{font:13px/1.5 system-ui,-apple-system,BlinkMacSystemFont,\"Segoe UI\",sans-serif;color:#e9e9ef;--muted:#92929e;--accent:#b4a0ff;--edge:#ffffff12}\n.panel{background:#111116;border:1px solid #ffffff20;border-radius:16px;box-shadow:0 18px 55px #0009}\n.head{padding:12px 14px;background:#17171e;gap:6px;border-bottom:1px solid var(--edge);flex-wrap:nowrap}\n.head b{font-size:12px;letter-spacing:.07em;white-space:nowrap}.head small{font-variant-numeric:tabular-nums;white-space:nowrap}\n.head button{padding:5px 8px;font-size:11px}\n.body{padding:14px;max-height:min(72vh,720px);scrollbar-width:thin;scrollbar-color:#393843 transparent;overflow:auto}\n.nav,.nav[hidden]{display:none!important}.status{padding:10px 14px;color:#aaa6b7;font-size:11px;background:#15151a}\nbutton{background:#22222b;color:#e9e9ef;border:1px solid #ffffff18;border-radius:8px;padding:7px 10px;font-weight:600;font-size:12px}\nbutton:hover{background:#343040}button:focus-visible,a:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}\na{color:var(--accent);text-decoration:none}a:hover{text-decoration:underline}p{margin:5px 0;overflow-wrap:anywhere}\nsmall,.muted{color:var(--muted);font-size:11px}h3{font-size:12px;margin:12px 0 6px}\n.v6top{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 0 12px}\n.v6eyebrow{color:var(--muted);font-size:10px;letter-spacing:.12em;font-weight:650;text-transform:uppercase}\n.v6dot{width:7px;height:7px;border-radius:50%;background:#8b8b96;display:inline-block;margin-right:7px}.v6dot.ok{background:#59cda2;box-shadow:0 0 9px #59cda244}.v6dot.warn{background:#e7b66c}\n.v6mission{border:1px solid #ad93ff30;background:linear-gradient(120deg,#211d31,#17171e);border-radius:12px;padding:12px;margin-bottom:10px}\n.v6mission h2{font-size:19px;line-height:1.25;margin:5px 0;letter-spacing:-.04em}\n.v6grid{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:9px 0}\n.v6metric{background:#19191f;border:1px solid var(--edge);border-radius:10px;padding:10px;min-width:0}\n.v6metric strong{display:block;font-size:21px;line-height:1.25;font-variant-numeric:tabular-nums;letter-spacing:-.05em;overflow-wrap:anywhere}\n.v6metric small{display:block;line-height:1.35;margin-top:3px}\n.v6metric .bar{margin:8px 0 2px}.bar{height:4px;background:#ffffff13;border-radius:20px;overflow:hidden}.bar i{background:#b4a0ff}\n.v6alert{border:1px solid #e7b66c45;border-radius:10px;padding:10px;margin:8px 0;background:#211e19}\n.v6alert.update{border-color:#ad93ff50;background:#201c2c}.v6alert b{font-size:12px}.v6alert p{color:#c8c0b3;font-size:11px}\n.v6section{margin:12px 0 4px;border-top:1px solid var(--edge);padding-top:10px}\n.v6section summary{cursor:pointer;font-weight:650;font-size:12px;list-style:none;display:flex;justify-content:space-between;align-items:center;gap:6px}\n.v6section summary::-webkit-details-marker{display:none}.v6section summary:after{content:\"+\";color:var(--muted)}.v6section[open] summary:after{content:\"−\"}\n.v6section .inner{padding-top:8px}.item{border-bottom:1px solid var(--edge);padding:7px 0}.item:last-child{border-bottom:none}\n.v6activity{display:grid;grid-template-columns:56px 1fr;gap:8px;margin-top:7px;font-size:11px;overflow-wrap:anywhere}\n.v6activity time{color:var(--muted);font-variant-numeric:tabular-nums}\n.v6tools{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}\n.v6queue{display:flex;align-items:center;gap:5px}.v6queue button{padding:4px 8px}\n");
sh.append(css60);
function presenceLabel601(t){const n=String(t||"").normalize("NFKC").toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g," ").trim().replace(/[.!?]+$/,"");return /^(?:are you still (?:here|there|listening)|still (?:here|there|listening)|i(?:'m| am) still (?:here|there|listening)|yes,? i(?:'m| am) still (?:here|there|listening)|confirm (?:you are|you're) still (?:here|there|listening))$/.test(n);}


function presenceText811(t){
 return String(t||'').normalize('NFKC').toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ').trim();
}
function presenceBanner811(t){
 return /^still listening\?\s*tap to keep earning xp[.!]?(?:\s+i(?:'m| am) here[.!]?)?$/.test(presenceText811(t));
}
function presenceHere811(t){return /^i(?:'m| am) here[.!]?$/.test(presenceText811(t));}
function findPresence811(){
 const selector='button,[role="button"],[role="alert"],[role="alertdialog"],[role="dialog"],[role="status"]';
 const candidates=[...document.querySelectorAll(selector)].filter(e=>visible(e)&&!e.closest('[hidden],[inert],[aria-hidden="true"]'));
 for(const e of candidates){
  if(labels(e).some(presenceLabel601)||presenceBanner811(e.innerText))return true;
  if(e.matches('button,[role="button"]')&&labels(e).some(presenceHere811)){
   for(let p=e.parentElement,depth=0;p&&p!==document.body&&depth<5;p=p.parentElement,depth++){
    const t=String(p.innerText||'').trim();if(t.length>200)break;
    if(visible(p)&&presenceBanner811(t))return true;
   }
  }
  if(e.matches('[role="alert"],[role="alertdialog"]')&&/are you still (?:here|there|listening)/i.test(e.innerText||''))return true;
 }
 return false;
}
function notifyPresence811(){
 if(!prefs.presenceNotify811||typeof GM_notification!=='function'||document.visibilityState==='visible'&&document.hasFocus())return;
 try{GM_notification({title:'WRLD · Listening check',text:"Return to juicewrld.io and use the native I'm here button yourself.",timeout:12000,silent:false});}catch{}
}

let presence601=false;
const presenceNotice601=node('div');presenceNotice601.setAttribute('role','alert');presenceNotice601.hidden=true;presenceNotice601.style.cssText='position:fixed;bottom:110px;left:50%;transform:translateX(-50%);width:min(420px,90vw);background:#211e19;border:1px solid #e7b66c;border-radius:12px;padding:12px 16px;box-shadow:0 6px 30px #0008;color:#fff;font:600 13px/1.5 system-ui;pointer-events:none;z-index:2147483647';presenceNotice601.textContent='Listening check: please confirm you are still here using the site’s own button.';sh.append(presenceNotice601);
function checkPresence601(){
 const active=findPresence811();
 if(active&&!presence601)notifyPresence811();
 if(active!==presence601){presence601=active;presenceNotice601.hidden=!active;
  const stats=health60.presence ||= {seen:0,cleared:0};stats.active=active;stats.lastChange=Date.now();if(active)stats.seen++;else stats.cleared++;
  msg(active?'Listening confirmation detected · please respond to the native prompt.':'Listening confirmation no longer visible · queue scheduler can resume.');save();render();
 }
 return active;
}

function noteIncident60(code,message){recordLearn800('error',String(code).slice(0,80),false,message);
 const item=incident60(health60.incidents,code,clean54(message),Date.now());
 health60.lastIssue=item.last;
 if(item.count===1||item.count===3){try{health60.latestSnapshot=collect54();}catch{}}
 save();
}
async function checkUpdate60(force=false){
 if(state.dead||updateBusy60||(!force&&(!prefs.update70||Date.now()-updateAttempt60<15*60000)))return;
 if(desktopToken70&&desktop70.connected){updateAttempt60=Date.now();if(force)await desktopRequest70('update','POST').catch(()=>{});await desktopTick70(true);return;}
 updateBusy60=true;updateAttempt60=Date.now();
 try{
  const r=await fetch(UPDATE60,{credentials:'omit',cache:'no-store',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(10000)});
  if(!r.ok)throw Error('HTTP '+r.status);
  const header=(await r.text()).split('\n').slice(0,20).join('\n');
  const version=header.match(/^\/\/\s*@version\s+(\d+\.\d+\.\d+)\s*$/m)?.[1];
  const name=header.match(/^\/\/\s*@name\s+(.+)$/m)?.[1]?.trim();
  if(name!=='WRLD Listening Autopilot'||compareVersion60(version||'',VERSION60)==null)throw Error('Release metadata not recognized');
  health60.update={checked:Date.now(),latest:version,status:compareVersion60(version,VERSION60)>0?'available':'current'};
 }catch(e){health60.update={...health60.update,checked:Date.now(),status:'unavailable',error:clean54(e.message)};noteIncident60('update-check','Browser could not retrieve GitHub release metadata: '+e.message);}
 finally{updateBusy60=false;save();render();}
}
function healthTick60(){
 if(state.dead)return;
 if(owner||!updateAttempt60)checkUpdate60().catch(()=>{});
 if(Date.now()-lastHealth60<5000)return;lastHealth60=Date.now();
 const low=!presence601&&state.enabled&&owner&&!state.scan&&!state.starting&&trackerReady()&&state.queueCount!==null&&state.queueCount<state.queueTarget;
 if(!low){lowSince60=0;stall60=false;return;}
 if(!lowSince60)lowSince60=Date.now();
 if(lastQueue>=lowSince60&&lastQueue<=Date.now()&&state.count>0&&Date.now()-lastQueue<10000){lowSince60=Date.now();stall60=false;}
 if(Date.now()-lowSince60>90000&&!stall60){stall60=true;noteIncident60('queue-stalled','Queue below target on Tracker for 90 seconds: '+state.message);}
}
function percent60(c,t){return Number.isFinite(c)&&Number.isFinite(t)&&t>0?Math.max(0,Math.min(100,c/t*100)):null;}
function fmt60(v){return Number.isFinite(v)?v.toLocaleString():'—';}
function metric60(label,c,t,note){
 const tile=node('div');tile.className='v6metric';tile.append(node('div',label),node('strong',fmt60(c)+(t!=null?' / '+fmt60(t):'')));
 const percent=percent60(c,t);if(percent!=null){const track=node('div'),fill=node('i');track.className='bar';fill.style.width=percent+'%';track.append(fill);tile.append(track);}
 if(note)tile.append(node('small',note));return tile;
}
function section60(title,summary,content,initial=false){
 const d=node('details');d.className='v6section';d.open=sections60.has(title)?sections60.get(title):initial;
 d.ontoggle=()=>sections60.set(title,d.open);
 const h=node('summary');h.append(node('span',title),node('small',summary||''));d.append(h);
 const inner=node('div');inner.className='inner';d.append(inner);let built=false;
 const build=()=>{if(d.open&&!built){built=true;content(inner);}};d.addEventListener('toggle',build);build();return d;
}
function alert60(title,note,action,update=false){
 const box=node('div');box.className='v6alert'+(update?' update':'');box.append(node('b',title),node('p',note));if(action)box.append(action);return box;
}
function scoreGoal70(b,mode,now){
 if(!b||b.done)return -1;
 const c=Number.isFinite(b.current)?b.current:null,t=Number.isFinite(b.target)&&b.target>0?b.target:null;
 const fraction=c!==null&&t!==null?Math.max(0,Math.min(1,c/t)):0;
 const desc=String(b.description||"").toLowerCase(),category=/suggestion|edit|archive|vote|comment/.test(desc)?"archive":/wrldle|guess|hilo|1v1|unlimited/.test(desc)?"games":/card|collection/.test(desc)?"cards":/playlist|grail|like/.test(desc)?"library":/play|listen|era|song|hour|streak/.test(desc)?"listening":"other";
 const fresh=Number.isFinite(b.at)&&now-b.at<86400000?0.1:0;
 const relevant=mode==="completion"?category==="listening":mode==="cards"?category==="cards":mode==="research"?category==="archive":mode==="rare"?category==="listening":false;
 return fraction*100+fresh*100+(relevant?25:0)+(c!==null&&t!==null&&t-c===1?20:0);
}

const DESKTOP70='http://127.0.0.1:18779';
let desktopToken70='';try{if(typeof GM_getValue==='function')desktopToken70=String(GM_getValue('wrld-desktop-key',''));}catch{}
if(!/^[a-f0-9]{64}$/i.test(desktopToken70))desktopToken70='';
const desktop70={connected:false,busy:false,checked:0,error:'',status:null,results:{},researchAt:0};
let lastNotify70={},practice70=null,practiceResult70='',lastDesktopSnapshot70=0,desktopResearchAt70=0;
function notify70(title,text){if(!prefs.notify70||typeof GM_notification!=='function')return;if(Date.now()-(lastNotify70[title]||0)<120000)return;lastNotify70[title]=Date.now();try{GM_notification({title,text,timeout:7000,silent:false});}catch{}}
function desktopRequest70(endpoint,method='GET',body){
 if(!desktopToken70||typeof GM_xmlhttpRequest!=='function')return Promise.reject(Error('Pairing required'));
 if(!['status','snapshot','research','update'].includes(endpoint))return Promise.reject(Error('Unsupported local endpoint'));
 const headers={Authorization:'Bearer '+desktopToken70};if(body!==undefined)headers['Content-Type']='application/json';
 return new Promise((resolve,reject)=>{GM_xmlhttpRequest({method,url:DESKTOP70+'/api/'+endpoint,headers,data:body===undefined?undefined:JSON.stringify(body),anonymous:true,timeout:8000,redirect:'error',onload:r=>{if(r.status<200||r.status>=300){reject(Error('Desktop HTTP '+r.status));return;}try{resolve(JSON.parse(r.responseText));}catch{reject(Error('Invalid desktop response'));}},onerror:()=>reject(Error('Desktop service unreachable')),ontimeout:()=>reject(Error('Desktop request timed out')),onabort:()=>reject(Error('Desktop request aborted'))});});
}
function int70(v){return Number.isSafeInteger(v)&&v>=0?v:null;}
function snapshot70(){const record=bench.profiles[new URL(state.profile).pathname],me=record?.stats||{};const sample=/^8\./.test(desktop70.status?.version||'')&&loadLearn800()?learn800.samples.at(-1):null;return {...(sample?{statsSample:sample}:{}),browser:VERSION60,level:int70(me.level??state.badges['999']?.current),rank:int70(me.rank),plays:int70(me.plays),minutes:int70(me.minutes),badges:int70(me.badges),cards:int70(me.cards),queue:int70(state.queueCount),target:state.queueTarget,era:String(era56.target||'').slice(0,30),mode:String(prefs.mode).slice(0,40),active:state.enabled&&owner,presence:presence601,profileObserved:int70(record?.at)||0};}
async function desktopTick70(force=false){
 if(!desktopToken70||desktop70.busy||state.dead||(!force&&Date.now()-desktop70.checked<30000))return;
 desktop70.busy=true;desktop70.checked=Date.now();
 try{
  const d=await desktopRequest70('status');if(!d||!/^[78]\.\d+\.\d+$/.test(d.version||''))throw Error('Incompatible desktop service');
  desktop70.connected=true;desktop70.error='';desktop70.status=d;
  const u=d.update;if(u?.checked&&!u.error&&compareVersion60(u.latest||'',VERSION60)!=null){health60.update={checked:u.checked,latest:u.latest,status:compareVersion60(u.latest,VERSION60)>0?'available':'current'};if(health60.update.status==='available')notify70('WRLD update available','Version '+u.latest+' is ready in Tampermonkey.');}
  if(prefs.desktopShare70&&owner&&Date.now()-lastDesktopSnapshot70>60000){await desktopRequest70('snapshot','POST',snapshot70());lastDesktopSnapshot70=Date.now();}
  if(prefs.desktopResearch70&&Date.now()-desktop70.researchAt>=60000){const result=await desktopRequest70('research');if(result&&typeof result==='object'&&!Array.isArray(result))desktop70.results=result;desktop70.researchAt=Date.now();}
 }catch(e){desktop70.connected=false;desktop70.error=String(e.message).slice(0,120);}
 finally{desktop70.busy=false;}
}
async function desktopResearchTick70(){
 if(!desktop70.connected||Date.now()-desktopResearchAt70<120000)return;
 const lead=research57.drafts.find(x=>factRemaining64(x).length&&x.status==='released'&&!/\b(demo|remix|live|edit|session|instrumental|stem|alternate|remaster|acoustic)\b/i.test(x.version||'')&&(()=>{const d=desktop70.results[x.id];return !d||(!['queued','running'].includes(d.state)&&Date.now()-d.at>(d.state==='failed'?15*60000:7*86400000));})());
 if(!lead)return;desktopResearchAt70=Date.now();try{const result=await desktopRequest70('research','POST',{id:lead.id,title:lead.title,version:lead.version||'',status:'released'});desktop70.results[lead.id]=result;}catch(e){research57.error='Desktop lookup: '+String(e.message).slice(0,120);noteIncident60('desktop-research',research57.error);}
}
function exportTarget70(){const snap=collect54();numberedExport719('targeted',{version:VERSION60,at:new Date().toISOString(),live:snap,message:clean54(state.message),incidents:health60.incidents,eraSelector:health60.eraSelector||null,desktop:{connected:desktop70.connected,error:desktop70.error,version:desktop70.status?.version||null},storageError:storageError70,events:events.slice(0,30).map(x=>({...x,message:clean54(x.message)}))});}
function setting70(root,label,key){const l=node('label');l.style.cssText='display:flex;gap:8px;align-items:center;margin:8px 0';const c=node('input');c.type='checkbox';c.checked=!!prefs[key];c.onchange=()=>{prefs[key]=c.checked;save();render();};l.append(c,document.createTextNode(label));root.append(l);}
function select70(root,label,items,current,change){const l=node('label',label),el=node('select');el.style.cssText='display:block;width:100%;padding:7px;background:#19191f;color:inherit;border:1px solid #ffffff25;border-radius:8px;margin:6px 0 10px';for(const [value,text] of items){const o=node('option',text);o.value=value;el.append(o);}el.value=current;el.onchange=()=>change(el.value);l.append(el);root.append(l);return el;}
function renderSettings70(root){
 select70(root,'Listening priority',[['achievement','Smart priority'],['completion','Discography completion'],['rare','Unreleased discovery'],['balanced','Balanced discovery'],['cards','Card goal planning'],['research','Archive goal planning']],prefs.mode,v=>{prefs.mode=v;save();render();});
 select70(root,'Era selection',[['auto','Automatic era rotation'],...Object.entries(eraNames)],prefs.eraFocus70,v=>{prefs.eraFocus70=v;era56.target=null;era56.emptyUntil={};save();render();});
 select70(root,'Level milestone',[['400','Official 999 rank (level 400)'],['999','Personal level 999 goal']],String(prefs.levelGoal70),v=>{prefs.levelGoal70=Number(v);save();render();});
 select70(root,'Theme',[['midnight','Midnight purple'],['oled','OLED black'],['gold','999 gold'],['crimson','Crimson']],prefs.theme70,v=>{prefs.theme70=v;save();render();});
 for(const [k,label] of [['versions','Allow alternate recordings'],['autoReturn','Return to Tracker when safe'],['autoResume','Resume on page reload'],['autoScan','Opt in to automatic achievement scans'],['research70','Prepare archive research leads'],['gameAssist70','Visible-clue game assistance'],['cardSync70','Public card detail retrieval'],['update70','Browser update checks'],['notify70','Desktop attention notifications'],['presenceNotify811','Notify me of listening checks'],['performance70','Lower-frequency dashboard rendering']])setting70(root,label,k);
 const q=node('div');q.className='v6queue';q.append(node('span','Queue target '+state.queueTarget),button('−',()=>{state.queueTarget=Math.max(1,state.queueTarget-1);save();render();}),button('+',()=>{state.queueTarget=Math.min(50,state.queueTarget+1);save();render();}));root.append(q);
}
function renderDesktop70(root){
 root.append(node('p',desktop70.connected?'Connected to desktop V'+desktop70.status.version:desktopToken70?'Not connected: '+(desktop70.error||'checking'):'Not paired in Tampermonkey'),link('Open local Desktop dashboard',DESKTOP70+'/'),node('p','Pairing the local dashboard alone does not pair this website. Copy the key there, then use Pair desktop here. The key is never included in diagnostic exports.'));
 if(!desktopToken70){const feedback=node('small');root.append(button('Pair desktop',()=>{const key=String(window.prompt('Paste the 64-character pairing key from WRLD Desktop. Never share it in chat.','')||'').trim();if(!/^[a-f0-9]{64}$/i.test(key)||typeof GM_setValue!=='function'){feedback.textContent='A valid pairing key and Tampermonkey are required.';return;}try{GM_setValue('wrld-desktop-key',key);desktopToken70=key;desktopTick70(true).finally(render);}catch(e){feedback.textContent='Could not store pairing key.';}}),feedback);}
 else{root.append(button('Reconnect',()=>desktopTick70(true).finally(render)),button('Unpair',()=>{try{GM_deleteValue('wrld-desktop-key');}catch{}desktopToken70='';desktop70.connected=false;desktop70.status=null;desktop70.results={};prefs.desktopResearch70=false;prefs.desktopShare70=false;save();render();}));}
 setting70(root,'Share only aggregate profile and queue statistics with desktop','desktopShare70');setting70(root,'Use desktop public metadata research (released songs)','desktopResearch70');
 if(desktop70.status)root.append(node('small',desktop70.status.historyCount+' local snapshots · '+desktop70.status.researchCount+' research records'));
}

function cardMenu71(root){
 const owned=Object.values(bench.ownCards||{}),plans=cardPlans53();
 root.append(node('p',owned.length+' individually observed own cards · '+plans.length+' discovery candidates'),link('Open native collection','/collection'),node('small','A card missing from this partial snapshot may already be owned. No official missing-card inventory is assumed.'));
 const counts={};for(const c of owned){const k=c.rarity||'unknown';counts[k]=(counts[k]||0)+1;}for(const [k,n] of Object.entries(counts))root.append(node('p',k+' · '+n));
 root.append(button('Capture visible profile/cards',()=>{captureBench53(true);collectCardDetail54();render();}),node('h3','Potential collection discoveries'));
 for(const x of plans.slice(0,12)){root.append(x.s?link(x.title,'/song/'+encodeURIComponent(x.s.id)):node('b',x.title),node('small',[x.era,x.rarity,x.plays==null?'Official play count not observed':x.plays+' official plays observed'].filter(Boolean).join(' · ')),node('p'));}
 if(!plans.length)root.append(node('small','Open your collection or a public profile’s card details to collect evidence.'));
}
let manualClues71={era:'',year:'',length:'',key:'',producer:'',exclude:''},manualHits71=null;
function manualPractice71(root){
 const d=node('details');d.append(node('summary','Manual WRLDle practice filters'));const inner=node('div');inner.append(node('small','Use catalog facts and clues you already know. Unknown fields remain possible; no game submission.'));
 const era=select70(inner,'Known era',[['','Unknown'],...Object.entries(eraNames)],manualClues71.era,v=>manualClues71.era=v);
 const field=(k,label,placeholder)=>{const l=node('label',label),i=node('input');i.placeholder=placeholder;i.value=manualClues71[k];i.style.cssText='width:100%;display:block;padding:6px;background:#19191f;color:inherit;border:1px solid #ffffff25;border-radius:7px;margin:4px 0 8px';i.oninput=()=>manualClues71[k]=i.value;l.append(i);inner.append(l);};
 for(const [k,n,p] of [['year','Recording year','2018'],['length','Exact duration','3:12'],['key','Musical key','F# minor'],['producer','Known producer','Producer name'],['exclude','Excluded titles (comma separated)','Robbery, Fast']])field(k,n,p);
 inner.append(button('Filter public catalog',async()=>{try{const pool=await loadIndex(),f=manualClues71,year=/^20\d{2}$/.test(f.year)?+f.year:null,m=f.length.match(/^(\d+):([0-5]\d)$/),length=m?+m[1]*60+ +m[2]:null,c={era:f.era,year,length,key:f.key.trim(),producer:f.producer.trim()};const exclude=f.exclude.split(',').map(norm).filter(Boolean);manualHits71=filterClues55(pool,[c]).filter(x=>!exclude.includes(norm(x.t))).slice(0,40);const list=inner.querySelector('.wrld-practice-results');if(list){list.replaceChildren(node('p',manualHits71.length+' displayed candidates (maximum 40)'));for(const x of manualHits71)list.append(node('p',x.t+' · '+x.e+' · '+(x.d||'?')));}}catch(e){const list=inner.querySelector('.wrld-practice-results');if(list)list.textContent=String(e.message);}}));
 const list=node('div');list.className='wrld-practice-results';if(manualHits71){list.append(node('small',manualHits71.length+' displayed candidates'));for(const x of manualHits71)list.append(node('p',x.t+' · '+x.e+' · '+(x.d||'?')));}inner.append(list);d.append(inner);root.append(d);
}

function practiceNew70(){const songs=catalog.filter(x=>x.duration>0&&!/session|stem/i.test(x.version||''));if(songs.length<2)return null;const a=songs[Math.floor(Math.random()*songs.length)];const b=songs.find(x=>x.id!==a.id&&Math.abs(x.duration-a.duration)>10);return b?{a,b}:null;}
let autoWrld725={on:false,busy:false,last:0,rounds:0,guesses:0,note:'Stopped'};
function stopWrld725(note){autoWrld725.on=false;autoWrld725.note=note;render();}
function wrldAutoBoard725(){if(state.dead||presence601||!autoWrld725.on||location.pathname.replace(/\/$/,'')!=='/games/wrldle')return null;const selected=wrldBoard717(document.querySelector('main')||document.body);return selected?.mode==='unlimited'?selected.board:null;}
function wrldAutoText725(board){return String(board?.innerText||'');}
function wrldAutoRoundOver725(board){
 if(/\b(?:got it in \d+|out of guesses|the hidden song was|you ran out of guesses|you lost)\b/i.test(wrldAutoText725(board)))return true;
 if(!board)return false;
 const next=wrldAutoUnique725(board.querySelectorAll('button,[role="button"]'),e=>labels(e).some(t=>t==='next song'));
 if(!next)return false;
 const form=board.querySelector('form.gm-guess');
 const active=form&&[...form.querySelectorAll('input')].some(e=>visible(e)&&!e.readOnly&&!e.disabled);
 return !active||wrldRows731(board).length>=8;
}
function wrldAutoSignature725(board){return wrldRows731(board).map(e=>e.innerText).join('\n');}
function wrldAutoUnique725(list,match){const a=[...new Set(list)].filter(e=>visible(e)&&match(e));return a.length===1?a[0]:null;}

const wrldHistory803=progress.wrldHistory803 ||= [];
let wrldLimit803=3,wrldCompleted803=0,wrldUncertain803=null,wrldStatus803={stage:'Idle'};
function guessExact803(a,b){return norm(a)===norm(b);}
function gameTitleForms807(value){
 // Game picker uses song families, not necessarily the archive's recording title.
 // Strip only recognized trailing annotations, with balanced bracket pairs.
 const forms=[];let t=norm(value).replace(/[’‘]/g,"'");
 while(t){
  forms.push(t);
  const suffix=t.match(/\s*(?:\(([^()]*)\)|\[([^\[\]]*)\]|\{([^{}]*)\})\s*$/);
  if(!suffix)break;
  const tag=String(suffix[1]??suffix[2]??suffix[3]??'').trim();
  if(!/^(?:(?:feat\.?|ft\.?|featuring|with)\s+\S.*|v(?:ersion\s*)?\d+(?:\.\d+)*|(?:original |alternate |early |final |studio )?demo|(?:official |original |alternate )?remix|(?:original |alternate |rough |final |radio )?mix|radio edit|clean version|explicit version)$/i.test(tag))break;
  const next=t.slice(0,suffix.index).trim();if(!next||next===t)break;t=next;
 }
 return forms;
}
function canonicalTitle804(value){return gameTitleForms807(value).at(-1)||'';}
// A bare trailing 999 may be part of an original archive filename.
// Treat it only as a possible picker alias, never remove arbitrary numbers.
function pickerTitleForms808(value){
 const forms=gameTitleForms807(value),last=forms.at(-1)||'';
 const bare=last.match(/^(.+\S|\S)\s+999$/);
 if(bare&&bare[1].trim())forms.push(bare[1].trim());
 return [...new Set(forms)];
}
function canonicalEqual805(a,b){return norm(a).replace(/[’‘]/g,"'")===norm(b).replace(/[’‘]/g,"'");}
function chooseOption803(options,title,pool){
 const targets=pool.filter(x=>canonicalEqual805(x.t,title));
 if(!targets.length)return null;
 const eraOK=o=>!o.eras?.length||!targets.some(x=>x.e)||targets.some(x=>o.eras.includes(norm(x.e)));
 const forms=pickerTitleForms808(title),base=forms.at(-1);
 if(!base)return null;
 const exact=options.filter(o=>o.names.some(n=>canonicalEqual805(n,title)));
 const canonical=options.filter(o=>o.names.some(n=>forms.some(f=>canonicalEqual805(n,f)))&&!o.names.some(n=>pickerTitleForms808(n).at(-1)===base&&!forms.some(f=>canonicalEqual805(n,f))));
 if(options.length===1)return exact.includes(options[0])||canonical.includes(options[0])?options[0]:null;
 const exactEra=exact.filter(eraOK);
 return exactEra.length===1?exactEra[0]:null;
}
function pickerEraMismatch806(choice,title,pool){
 if(!choice?.eras?.length)return false;
 const eras=pool.filter(x=>canonicalEqual805(x.t,title)&&x.e).map(x=>norm(x.e));
 return eras.length>0&&!choice.eras.some(e=>eras.includes(e));
}
function chosenInput805(value,title,picked){
 return !!String(value||'').trim()&&(canonicalEqual805(value,title)||!!picked&&pickerTitleForms808(title).some(f=>canonicalEqual805(value,f)));
}
function wrldInput803(board){
 return wrldAutoUnique725(board?.querySelectorAll('form.gm-guess input')||[],e=>!e.readOnly&&[e.placeholder,e.getAttribute('aria-label')].some(t=>['name a song','your guess'].includes(norm(t))));
}
function wrldOptions803(board,input,title){
 if(!board||!input)return {option:null,count:0};
 const form=input.closest('form.gm-guess');if(!form)return {option:null,count:0};
 const linked=[input,form,input.closest('[role="combobox"]')].filter(Boolean).flatMap(e=>['aria-controls','aria-owns'].flatMap(a=>String(e.getAttribute(a)||'').split(/\s+/).filter(Boolean))).map(id=>document.getElementById(id)).filter(e=>e&&visible(e));
 const scopes=[board,...linked],elements=new Set();
 for(const root of scopes)for(const e of root.querySelectorAll('[role="option"],[role="listbox"] button,form.gm-guess button,form.gm-guess [role="button"]')){
  if(!visible(e)||e.type==='submit'||labels(e).some(t=>/^(guess|submit guess|submit)$/.test(t)))continue;
  if(!e.closest('[role="listbox"]')&&!e.matches('[role="option"]')&&!form.contains(e)&&!linked.some(x=>x.contains(e)))continue;
  elements.add(e);
 }
 const options=[...elements].filter(e=>![...elements].some(p=>p!==e&&p.contains(e))).map(e=>{
  const leaves=[...e.querySelectorAll('span,strong,b')].filter(n=>!n.children.length&&visible(n)).map(n=>String(n.textContent||'').trim());
  const lines=String(e.innerText||'').split('\n').map(n=>n.trim()).filter(Boolean);
  const names=[e.getAttribute('aria-label'),e.getAttribute('title'),e.querySelector('.gm-song-title')?.textContent,e.innerText,...lines,...leaves].map(t=>String(t||'').trim()).filter(t=>t&&t.length<=200);
  const eras=[...new Set([...lines,...leaves].map(norm).filter(n=>Object.keys(eraNames).some(k=>norm(k)===n)))];
  return {el:e,names:[...new Set(names)],eras};
 });
 const chosen=chooseOption803(options,title,indexData||[]);
 return {option:chosen?.el||null,count:options.length,eraMismatch:pickerEraMismatch806(chosen,title,indexData||[]),choices:options.slice(0,8).map(o=>({names:o.names.slice(0,8),eras:o.eras}))};
}
function wrldSnapshot803(board){
 const rows=wrldRows731(board);
 return {count:rows.length,signature:wrldAutoSignature725(board),over:wrldAutoRoundOver725(board)};
}
function wrldAdvanced803(before,after){
 return !!after&&(after.count>before.count||(!before.over&&after.over));
}
function wrldLog803(title,outcome,extra={}){
 const row={at:Date.now(),title:String(title||'').slice(0,160),outcome,stage:wrldStatus803.stage,...extra};
 wrldHistory803.unshift(row);wrldHistory803.splice(0,120);save();
}
function wrldSet803(stage,note,extra={}){
 wrldStatus803={stage,at:Date.now(),...extra};autoWrld725.note=note;
}
function wrldStop803(title,note,before){
 if(before)wrldUncertain803={signature:before.signature,count:before.count,title};
 wrldLog803(title,'unconfirmed',{reason:note,choices:wrldStatus803.choices||[]});recordLearn800('game','submission',false,note);stopWrld725(note);
}
async function autoWrldTick725(){
 if(!autoWrld725.on||autoWrld725.busy||Date.now()-autoWrld725.last<1800)return;
 const board=wrldAutoBoard725();if(!board){stopWrld725('Paused: Unlimited board not available.');return;}
 if(state.scan||manualBusy800||missionBusy726||fillBusy723||pendingFillBusy725)return;
 autoWrld725.busy=true;autoWrld725.last=Date.now();
 const priorInteraction=interaction55;
 const current=()=>wrldAutoBoard725();
 const safe=()=>!!current()&&!checkPresence601()&&interaction55===priorInteraction&&!state.scan&&!manualBusy800&&!missionBusy726&&!fillBusy723;
 try{
  if(wrldAutoRoundOver725(board)){
   wrldCompleted803++;
   wrldLog803('','round ended',{rows:wrldRows731(board).length});
   if(wrldLimit803&&wrldCompleted803>=wrldLimit803){stopWrld725('Round limit reached · '+wrldCompleted803+' completed this run.');return;}
   const next=wrldAutoUnique725(board.querySelectorAll('button,[role="button"]'),e=>labels(e).some(t=>/^(play again|new game|next round|next song|new song|try again|play another|another song)$/.test(t)));
   if(!next||!safe()){stopWrld725('Round ended; next-round control not verified.');return;}
   wrldSet803('Next round','Waiting for a fresh board');next.click();
   const fresh=await waitFor(()=>{const b=current();return b&&!wrldAutoRoundOver725(b)&&!!wrldInput803(b)&&wrldRows731(b).length===0;},10000);
   if(!fresh){stopWrld725('Next round did not confirm.');return;}
   autoWrld725.rounds++;wrldUncertain803=null;wrldSet803('Ready','Started next round');return;
  }
  if(!indexData?.length){wrldSet803('Catalog','Loading catalog');return;}
  const parsed=nativeClues716(document.querySelector('main')||document.body),g=readGame55();
  if(!g.active||!parsed||parsed.expected===null||parsed.expected!==parsed.clues.length||!g.ranked?.length){stopWrld725('No reliable guess or incomplete clues: '+g.note);return;}
  if(g.relaxed&&g.hits.length>5){stopWrld725('Ambiguous metadata: '+g.hits.length+' candidates; review the suggested guesses.');return;}
  const title=g.ranked[0].song.t,before=wrldSnapshot803(board),input=wrldInput803(board);
  if(wrldUncertain803&&wrldUncertain803.signature===before.signature&&wrldUncertain803.count===before.count){stopWrld725('Previous submission unconfirmed. Verify the native board or use Recheck & resume.');return;}
  if(!input||!safe()){stopWrld725('Guess field or current interaction not verified.');return;}
  const advanced=()=>{const b=current();return !!b&&wrldAdvanced803(before,wrldSnapshot803(b));};
  game55=g;wrldSet803('Typing','Preparing '+title,{title,before:before.count});fillWrld75(title);
  const typed=await waitFor(()=>{const b=current(),el=wrldInput803(b);return el&&guessExact803(el.value,title)?el:null;},1500);
  if(!typed||!safe()){wrldStop803(title,'Guess input did not confirm. Select the native song manually.',null);return;}
  wrldSet803('Selecting','Finding exact song choice',{title,before:before.count});
  const picked=await waitFor(()=>{const b=current(),el=wrldInput803(b);return b&&el?wrldOptions803(b,el,title).option:null;},5000);
  if(!safe()){stopWrld725('Paused: user interaction or board changed.');return;}
  const b=current(),el=wrldInput803(b),options=wrldOptions803(b,el,title);
  if(!advanced()){
   if(picked&&options.option===picked){
    wrldSet803('Selected',options.eraMismatch?'Unique native title selected · game era differs from archive':'Native song choice selected',{title,options:options.count,choices:options.choices,eraMismatch:options.eraMismatch});picked.click();
    // Selection itself may submit. Give the native UI time to settle.
    await waitFor(advanced,1800);
   }else if(options.count){
    wrldSet803('Selection blocked','Inspect native choices',{title,choices:options.choices});wrldStop803(title,'Song choices are ambiguous or unavailable for '+title+'. Choose the native song manually.',null);return;
   }
  }
  if(!advanced()){
   if(!safe()){stopWrld725('Paused: user interaction or board changed.');return;}
   const live=current(),field=wrldInput803(live),form=field?.closest('form.gm-guess');
   // Never submit again if the picker cleared the field or changed its title.
   const matches=field&&guessExact803(field.value,title);
   const alias=field&&chosenInput805(field.value,title,picked);
   if(!matches&&!alias){
    wrldSet803('Confirming','Waiting for native song selection',{title});
    if(!await waitFor(advanced,10000)){wrldStop803(title,'Selection not confirmed. Check the native field before resuming.',before);return;}
   }else{
    const submit=await waitFor(()=>{const live=current(),field=wrldInput803(live),form=field?.closest('form.gm-guess');if(!form||!field.value.trim()||!chosenInput805(field.value,title,picked))return null;return wrldAutoUnique725(form.querySelectorAll('button,[role="button"]'),e=>(e.type==='submit'||labels(e).some(t=>/^(guess|submit guess|submit)$/.test(t)))&&e.getAttribute('aria-disabled')!=='true');},3000);
    if(!advanced()){
     if(!submit||!safe()){wrldStop803(title,'Native Guess button not verified; review the selection.',null);return;}
     wrldSet803('Submitting','Waiting for native guess confirmation',{title,before:before.count});submit.click();
    }
   }
  }
  if(!await waitFor(advanced,12000)){wrldStop803(title,'Guess not confirmed · no automatic retry. Check the board, then Recheck & resume.',before);return;}
  autoWrld725.guesses++;wrldUncertain803=null;wrldSet803('Confirmed','Confirmed guess: '+title,{title});wrldLog803(title,'confirmed',{before:before.count,choices:options.choices,eraMismatch:options.eraMismatch});recordLearn800('game','submission',true,'Native guess row or round completion observed');if(options.eraMismatch)recordLearn800('game','canonical-era-difference',true,'Unique native title confirmed; game era differs from archive');
 }catch(e){stopWrld725('Stopped: '+String(e.message||e).slice(0,140));}
 finally{autoWrld725.busy=false;autoWrld725.last=Date.now();render();}
}
function startWrld803(recheck=false){
 if(autoWrld725.busy)return;
 const b=wrldBoard717(document.querySelector('main')||document.body);
 if(location.pathname.replace(/\/$/,'')!=='/games/wrldle'||b?.mode!=='unlimited'||checkPresence601()||!prefs.gameAssist70)return msg('Open Unlimited WRLDle first; confirm any native prompts yourself.');
 if(recheck){
  const now=wrldSnapshot803(b.board);
  if(wrldUncertain803&&now.signature===wrldUncertain803.signature&&now.count===wrldUncertain803.count){msg('Previous guess still unconfirmed. Submit a native guess yourself or start a fresh round first.');return;}
  wrldUncertain803=null;
 }
 if(wrldUncertain803&&wrldSnapshot803(b.board).signature===wrldUncertain803.signature){msg('Use Recheck & resume after verifying the native board.');return;}
 wrldCompleted803=0;autoWrld725.on=true;autoWrld725.last=0;wrldSet803('Ready','Running');render();
}
function renderAutoWrld725(root){
 const box=node('div');box.className='v6mission';box.append(node('b','Unlimited WRLDle'),node('p',autoWrld725.note),node('small',wrldStatus803.stage+' · '+autoWrld725.guesses+' confirmed guesses · '+wrldCompleted803+' rounds this run'));
 const controls=node('div');controls.className='v6tools';
 controls.append(button(autoWrld725.on?'Stop autoplay':'Start autoplay',()=>autoWrld725.on?stopWrld725('Stopped by you'):startWrld803()),button('Recheck & resume',()=>{if(autoWrld725.on||autoWrld725.busy)return;startWrld803(true);}));
 box.append(controls);
 select70(box,'Round limit',[['1','1 round'],['3','3 rounds'],['5','5 rounds'],['0','Until stopped']],String(wrldLimit803),v=>{wrldLimit803=Number(v);});
 box.append(node('small','Unlimited only, where automation is permitted. No duplicate retry after uncertain submission. Daily and competitive games remain manual.'));
 root.append(box);
 const history=section60('Recent game activity',wrldHistory803.length+' records',inner=>{
  for(const x of wrldHistory803.slice(0,10))inner.append(node('p',(x.title||'Round')+' · '+x.outcome),node('small',new Date(x.at).toLocaleTimeString()+(x.reason?' · '+x.reason:'')));
  inner.append(button('Export game diagnostics',()=>downloadJSON('wrld-game-diagnostics.json',{version:VERSION60,stage:wrldStatus803,history:wrldHistory803,clues:game55.clues,diagnostics:game55.diag})));
 });
 root.append(history);
}

const hilo810=progress.hilo810 ||= {songs:[],learned:{},at:0,best:0,right:0,attempts:0};
hilo810.songs=Array.isArray(hilo810.songs)?hilo810.songs.filter(x=>x&&typeof x.id==='string'&&typeof x.title==='string'&&Number.isSafeInteger(x.plays)&&x.plays>0).slice(0,150):[];
hilo810.learned=hilo810.learned&&typeof hilo810.learned==='object'&&!Array.isArray(hilo810.learned)?hilo810.learned:{};
const hiLocal810={pair:null,streak:0,auto:false,busy:false,status:'Load public play-count chart',last:0,remaining:0,reveal:''};
function exactPlays810(value){
 const m=String(value??'').trim().match(/^([0-9]{1,3}(?:,[0-9]{3})+|[0-9]+)\s+plays(?:\s+everywhere)?(?:\s*:.*)?$/i);
 if(!m)return null;const n=Number(m[1].replace(/,/g,''));return Number.isSafeInteger(n)&&n>0?n:null;
}
function parseChart810(doc){
 const main=doc.querySelector('main')||doc.body;
 const records=new Map(),conflicts=new Set();
 for(const a of main.querySelectorAll('a[href*="/song/"]')){
  const id=idFrom(a.getAttribute('href'));const title=String(a.textContent||'').trim();
  if(!id||!title||title.length>200)continue;
  for(let p=a.parentElement,depth=0;p&&p!==main&&depth<7;p=p.parentElement,depth++){
   const ids=new Set([...p.querySelectorAll('a[href*="/song/"]')].map(el=>idFrom(el.getAttribute('href'))).filter(Boolean));
   if(ids.size!==1||!ids.has(id))break;
   const values=new Set();
   for(const e of [p,...p.querySelectorAll('[title],[aria-label]')]){
    for(const attr of ['title','aria-label']){const n=exactPlays810(e.getAttribute(attr));if(n)values.add(n);}
   }
   for(const line of String(p.textContent||'').split('\n')){const n=exactPlays810(line);if(n)values.add(n);}
   if(values.size!==1){if(values.size>1)break;continue;}
   const plays=[...values][0],old=records.get(id);if(old&&old.plays!==plays)conflicts.add(id);else if(!old)records.set(id,{id,title,plays});break;
  }
 }
 return [...records.values()].filter(x=>!conflicts.has(x.id)).slice(0,150);
}
async function refreshHi810(){
 if(hiLocal810.busy)return;
 if(Date.now()-Number(hilo810.lastAttempt||0)<15*60000){hiLocal810.status='Chart refresh cooldown: 15 minutes between requests';render();return;}
 hiLocal810.auto=false;hiLocal810.busy=true;hilo810.lastAttempt=Date.now();save();hiLocal810.status='Reading public Everywhere chart…';render();
 try{
  const res=await fetch(location.origin+'/charts/everywhere',{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(12000)});
  if(!res.ok)throw Error('HTTP '+res.status);
  const doc=new DOMParser().parseFromString(await res.text(),'text/html'),songs=parseChart810(doc);
  if(songs.length<2)throw Error('Could not verify exact totals in chart HTML');
  hilo810.songs=songs;hilo810.at=Date.now();hiLocal810.pair=null;hiLocal810.streak=0;hiLocal810.reveal='';
  hiLocal810.status=songs.length+' exact public totals loaded';save();
 }catch(e){hiLocal810.status='Chart unavailable: '+String(e.message||e).slice(0,100)+' · open Everywhere chart and capture visible rows.';}
 finally{hiLocal810.busy=false;render();}
}
function captureHi810(){
 if(location.pathname.replace(/\/$/,'')!=='/charts/everywhere'){hiLocal810.status='Open the Everywhere chart first';render();return;}
 const songs=parseChart810(document);
 if(songs.length<2){hiLocal810.status='No verifiable chart totals found';render();return;}
 hiLocal810.auto=false;hilo810.songs=songs;hilo810.at=Date.now();hiLocal810.pair=null;hiLocal810.streak=0;hiLocal810.reveal='';hiLocal810.status=songs.length+' visible chart entries captured';save();render();
}
function hiPair810(songs,previous=null,random=Math.random){
 const usable=songs.filter(x=>x&&Number.isSafeInteger(x.plays)&&x.plays>0);
 if(usable.length<2)return null;
 const a=previous&&usable.find(x=>x.id===previous.id)||usable[Math.floor(random()*usable.length)];
 const choices=usable.filter(x=>x.id!==a.id&&x.plays!==a.plays);
 if(!choices.length)return null;
 return {a,b:choices[Math.floor(random()*choices.length)]};
}
function hiGuess810(pair,learned){
 if(!pair)return null;
 const known=Object.prototype.hasOwnProperty.call(learned,pair.b.id)?learned[pair.b.id]:null;
 if(Number.isSafeInteger(known)&&known>0)return {choice:known>pair.a.plays?'higher':'lower',basis:'Learned prior revealed total'};
 const values=Object.values(learned).filter(x=>Number.isSafeInteger(x)&&x>0).sort((a,b)=>a-b);
 if(!values.length)return {choice:'lower',basis:'No learned comparison yet'};
 const median=values[Math.floor(values.length/2)];
 return {choice:median>pair.a.plays?'higher':'lower',basis:'Estimated from observed median'};
}
function hiLearn810(learned,pair){
 return Object.fromEntries(Object.entries({...learned,[pair.a.id]:pair.a.plays,[pair.b.id]:pair.b.plays}).slice(-200));
}
function answerHi810(choice,basis='Manual practice'){
 const pair=hiLocal810.pair;if(!pair||!['higher','lower'].includes(choice))return;
 const right=(pair.b.plays>pair.a.plays?'higher':'lower')===choice;
 hilo810.attempts=(Number(hilo810.attempts)||0)+1;
 if(right){hilo810.right=(Number(hilo810.right)||0)+1;hiLocal810.streak++;hilo810.best=Math.max(Number(hilo810.best)||0,hiLocal810.streak);}else hiLocal810.streak=0;
 hilo810.learned=hiLearn810(hilo810.learned,pair);
 hiLocal810.reveal=(right?'Correct':'Miss')+' · '+pair.b.title+' had '+pair.b.plays.toLocaleString()+' plays · '+basis;
 hiLocal810.pair=hiPair810(hilo810.songs,right?pair.b:null);
 if(hiLocal810.auto&&--hiLocal810.remaining<=0){hiLocal810.auto=false;hiLocal810.status='Local auto practice complete';}
 save();render();
}
function hiTick810(){
 if(!hiLocal810.auto)return;
 if(state.dead||cleanTab723!=='games'||location.pathname.replace(/\/$/,'')!=='/games/hilo'||checkPresence601()){hiLocal810.auto=false;return;}
 if(Date.now()-hiLocal810.last<2000)return;hiLocal810.last=Date.now();
 if(!hiLocal810.pair)hiLocal810.pair=hiPair810(hilo810.songs);
 const guess=hiGuess810(hiLocal810.pair,hilo810.learned);if(!guess){hiLocal810.auto=false;return;}
 answerHi810(guess.choice,guess.basis);
}
function renderHi810(root){
 const p=node('div');p.className='v6mission';
 p.append(node('h3','Auto HiLo · local practice'),node('small','Real cross-platform public play counts. Local practice only; no native game submissions, XP or leaderboard changes.'),node('p',hiLocal810.status),node('small',hilo810.songs.length+' songs · '+Object.keys(hilo810.learned).length+' learned totals'+(hilo810.at?' · chart '+new Date(hilo810.at).toLocaleDateString():'')));
 p.append(button(hiLocal810.busy?'Loading…':'Load public play counts',refreshHi810),link('Open Everywhere chart','/charts/everywhere'));
 if(location.pathname.replace(/\/$/,'')==='/charts/everywhere')p.append(button('Capture visible chart',captureHi810));
 if(!hiLocal810.pair)hiLocal810.pair=hiPair810(hilo810.songs);
 if(hiLocal810.pair){const {a,b}=hiLocal810.pair;const g=node('div');g.className='v6grid';
  for(const [song,n] of [[a,a.plays.toLocaleString()],[b,'?']]){const c=node('div');c.className='v6metric';c.append(node('small',song.title),node('strong',n),node('small','Plays everywhere'));g.append(c);}
  p.append(g,node('p','Is '+b.title+' higher or lower?'));
  const controls=node('div');controls.className='v6tools';for(const c of ['higher','lower']){const x=button(c==='higher'?'↑ Higher':'↓ Lower',()=>answerHi810(c));x.disabled=hiLocal810.auto;controls.append(x);}p.append(controls);
  p.append(button(hiLocal810.auto?'Stop local autoplay':'Start local autoplay (50 guesses)',()=>{if(hiLocal810.auto){hiLocal810.auto=false;hiLocal810.status='Local autoplay stopped';}else{if(location.pathname.replace(/\/$/,'')!=='/games/hilo'){hiLocal810.status='Open HiLo to run local practice';render();return;}hiLocal810.auto=true;hiLocal810.remaining=50;hiLocal810.last=0;hiLocal810.status='Local auto practice running';}render();}),node('small',hiLocal810.reveal));
 }
 p.append(node('p','Local streak: '+hiLocal810.streak+' · Best: '+(hilo810.best||0)+' · Accuracy: '+(hilo810.attempts?Math.round(100*hilo810.right/hilo810.attempts)+'%':'—')),node('small',hiLocal810.auto?hiLocal810.remaining+' local guesses left':'Learns from revealed local answers, not hidden game state.'),button('Export HiLo memory',()=>downloadJSON('wrld-hilo-practice.json',{version:VERSION60,...hilo810})));
 root.append(p);
}

function renderGameMenu70(root){const isHi=location.pathname.replace(/\/$/,'')==='/games/hilo';if(isHi||location.pathname==='/charts/everywhere'){renderHi810(root);return;}renderAutoWrld725(root);root.append(node('p','WRLDle '+(game55.mode==='daily'?'Daily':game55.mode==='unlimited'?'Unlimited':'Daily / Unlimited')+' · visible public clues only'),node('small',game55.note),link('Open WRLDle','/games/wrldle'));renderWrld75(root);root.append(node('small','Candidates are not guaranteed answers. Daily and competitive guesses remain manual.'),node('h3','HiLo'),link('Open Auto HiLo local practice','/games/hilo'),node('small','Uses public play-count charts; practice streaks remain local.'),node('h3','Duration practice'));
 if(!practice70)practice70=practiceNew70();if(practice70){const {a,b}=practice70;const answer=x=>{if(practiceResult70)return;const right=a.duration>b.duration?a:b;practiceResult70=(x.id===right.id?'Correct. ':'Not quite. ')+a.title+' '+a.duration+'s · '+b.title+' '+b.duration+'s';render();};root.append(node('p','Which recording is longer?'),button(a.title,()=>answer(a)),button(b.title,()=>answer(b)),node('p',practiceResult70),button('Next practice round',()=>{practice70=practiceNew70();practiceResult70='';render();}));}
 manualPractice71(root);root.append(node('h3','Competitive games'),node('p','Other competitive games: practice and post-match review only. Unlimited autoplay is opt-in; Daily and competitive guesses remain manual. Follow site rules.'));
}
function playlistStudio70(root){
 const draft=progress.playlistStudio70 ||= {era:'all',status:'all',length:'all',count:'25'};const set=(k,v)=>{draft[k]=v;save();};const era=select70(root,'Era',[['all','All eras'],...Object.entries(eraNames)],draft.era,v=>set('era',v)),status=select70(root,'Recording type',[['all','Released and unreleased'],['released','Released'],['leaked','Unreleased']],draft.status,v=>set('status',v)),length=select70(root,'Duration',[['all','Any length'],['short','Under 3 minutes'],['long','4 minutes or longer']],draft.length,v=>set('length',v)),count=select70(root,'Size',[['15','15 tracks'],['25','25 tracks'],['50','50 tracks'],['100','100 tracks'],['250','250 tracks'],['500','500 tracks'],['1000','1,000 tracks'],['10000','Every eligible track']],draft.count,v=>set('count',v));
 root.append(button('Create playlist draft',()=>{const songs=distinctTracks(catalog.filter(x=>(era.value==='all'||x.era===era.value)&&(status.value==='all'||x.status===status.value)&&(length.value==='all'||length.value==='short'&&x.duration>0&&x.duration<180||length.value==='long'&&x.duration>=240))).sort((a,b)=>hashText(a.id+'|studio')-hashText(b.id+'|studio')).slice(0,+count.value);if(!songs.length){msg('No tracks match those playlist filters.');return;}downloadPlan({name:'WRLD Studio '+era.value+' '+status.value+' '+length.value,songs});}),button('Build massive all-era playlist',()=>{const songs=distinctTracks([...catalog].sort((a,b)=>hashText(a.id+'|mega')-hashText(b.id+'|mega')));if(!songs.length)return msg('Catalog not loaded.');downloadPlan({name:'WRLD Mega Playlist '+songs.length+' tracks',songs});}),node('small','Draft file only. Review native playlist import matches before creating; site limits and version matching may require smaller batches.'));
}
function applyTheme70(){const palette={midnight:['#111116','#b4a0ff'],oled:['#050506','#d2c7ff'],gold:['#14120f','#e9c46a'],crimson:['#160f15','#ff91ac']};const [bg,accent]=palette[prefs.theme70]||palette.midnight;panel.style.background=bg;host.style.setProperty('--accent',accent);panel.style.setProperty('--accent',accent);}
const themeStyle71=node('style','.bar i{background:var(--accent)!important}.v6mission{border-color:var(--accent)}.v6dot.ok{box-shadow:0 0 8px var(--accent)}');sh.append(themeStyle71);
function renderHistory70(root,record){const h=record?.history||[],first=h[0]?.stats,last=h.at(-1)?.stats;root.append(node('p',h.length+' observed profile snapshots'));for(const [k,n] of [['level','Level'],['plays','Plays'],['minutes','Minutes'],['cards','Cards']])if(Number.isFinite(first?.[k])&&Number.isFinite(last?.[k]))root.append(node('p',n+': '+fmt60(first[k])+' → '+fmt60(last[k])+' ('+(last[k]-first[k]>=0?'+':'')+(last[k]-first[k])+')'));for(const x of h.slice(-5).reverse())root.append(node('small',new Date(x.at).toLocaleString()+' · level '+fmt60(x.stats?.level)+' · rank '+fmt60(x.stats?.rank)));root.append(node('p','Changes are observed snapshots, not estimates or guaranteed XP.'));
}


let fillBusy723=false, cleanTab723=null, cleanPath723='';
function fieldLabel723(field,label){
 const names={'BPM':['bpm','tempo'],'Musical key':['key','musical key'],'Duration':['length','duration'],'Recording date':['recording date','recorded on','recorded'],'Producer':['producer','producers']};
 return (names[field]||[]).includes(norm(label));
}
function fieldAction723(field,label){const t=norm(label);return /^(edit|add|change|set)\s+/.test(t)&&fieldLabel723(field,t.replace(/^(edit|add|change|set)\s+/,''));}
function canFill723(x){return !!x&&!x.exactPage&&!['Submitted by you','Deferred','Manual inspection','Conflicting candidates'].includes(x.status)&&factValue64(x.field,x.review?.value||x.proposed);}
function nativeEditable723(e){return visible(e)&&!e.readOnly&&!e.disabled&&(e.tagName==='TEXTAREA'||e.tagName==='INPUT'&&['text','number','date','search',''].includes(e.type));}
function popupInputs723(){
 const out=[];
 for(const e of [...document.querySelectorAll('input,textarea')].filter(nativeEditable723)){
  for(let p=e.parentElement,depth=0;p&&p!==document.body&&depth<7;p=p.parentElement,depth++){
   const entries=[...p.querySelectorAll('input,textarea')].filter(nativeEditable723);
   if(entries.length!==1||entries[0]!==e)break;
   const actions=[...p.querySelectorAll('button,[role="button"]')].filter(visible);
   if(!actions.some(b=>labels(b).includes('save'))||!actions.some(b=>labels(b).includes('cancel')))continue;
   const headings=[...p.querySelectorAll('h1,h2,h3,h4,h5,h6,[role="heading"],label,legend,[data-slot="dialog-title"]')].filter(visible).map(e=>e.innerText||e.textContent);
   const lines=String(p.innerText||'').split(/\n/).map(t=>t.trim()).filter(Boolean);
   const refs=(e.getAttribute('aria-labelledby')||'').split(/\s+/).filter(Boolean).map(id=>document.getElementById(id)?.textContent);
   const names=[...headings,...lines.slice(0,2),e.getAttribute('aria-label'),e.getAttribute('placeholder'),...refs,...[...(e.labels||[])].map(l=>l.textContent)].filter(Boolean);
   out.push({e,names});break;
  }
 }
 return out;
}
function matchesPopup723(field,names){return !names.some(t=>/^(key and bpm notes|compatible keys|released or surfaced|notes)$/i.test(norm(t)))&&names.some(t=>fieldLabel723(field,t));}
function exactFieldAction723(field,menu=false){
 const hits=[...document.querySelectorAll('button,[role="button"],[role="menuitem"],[role="option"]')].filter(visible).filter(e=>labels(e).some(t=>menu?fieldLabel723(field,t):fieldAction723(field,t)));
 return hits.length===1?hits[0]:null;
}
function writeNative723(input,value){
 if(input.value&&norm(input.value)!==norm(value))return false;
 if(input.type==='number'&&!/^\d+(?:\.\d+)?$/.test(value))return false;
 const proto=input.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype;
 const setter=Object.getOwnPropertyDescriptor(proto,'value')?.set;if(!setter)return false;
 input.focus();setter.call(input,value);input.dispatchEvent(new Event('input',{bubbles:true}));input.dispatchEvent(new Event('change',{bubbles:true}));return input.value===value;
}
async function approveFill723(x){
 if(fillBusy723)return;
 if(!canFill723(x)||idFrom(location.href)!==x.id){msg('Open the exact candidate song first; no value entered.');return;}
 const fresh=suggestions713().find(y=>y.key===x.key);
 const value=String(x.review?.value||x.proposed).trim();
 if(!canFill723(fresh)||String(fresh.review?.value||fresh.proposed).trim()!==value){msg('Candidate changed; refresh and review.');return;}
 fillBusy723=true;
 const same=()=>!state.dead&&idFrom(location.href)===x.id;
 try{
  if(!popupInputs723().length&&!nativeEditorActive722()){
   const edit=nativeEditControl721();if(!edit){msg('Open native Suggest edits, then click Approve & Fill again.');return;}
   edit.click();await waitFor(()=>same()&&nativeEditorActive722(),1800);
  }
  if(!same())return;
  if(!popupInputs723().length&&nativeEditorActive722()){
   const direct=exactFieldAction723(x.field);
   if(direct){direct.click();await waitFor(()=>same()&&popupInputs723().length,1500);}
   else{
    let choice=exactFieldAction723(x.field,true);
    if(!choice){const add=nativeAdd722();if(add&&add.getAttribute('aria-expanded')!=='true'){add.click();choice=await waitFor(()=>same()&&exactFieldAction723(x.field,true),1000);}}
    if(choice&&same()){choice.click();await waitFor(()=>same()&&popupInputs723().length,1500);}
   }
  }
  if(!same())return;
  const popups=popupInputs723(),matches=popups.filter(p=>matchesPopup723(x.field,p.names));
  if(popups.length!==1||matches.length!==1){msg('Open the actual '+x.field+' editor and retry. Notes, dates and other fields are not interchangeable.');return;}
  if(!writeNative723(matches[0].e,value)){msg('Input already has a different value or uses an unsupported format; nothing overwritten.');return;}
  msg('Filled '+x.field+' = '+value+' · check the native input, then Save / Done yourself.');
 }finally{fillBusy723=false;}
}
function answerInput724(x){const input=node('input');input.type='text';input.value=String(x.review?.value||x.proposed||'');input.readOnly=true;input.setAttribute('aria-label','Proposed '+x.field+' value');input.style.cssText='display:block;width:100%;margin:5px 0;padding:7px;color:inherit;background:#19191f;border:1px solid #ffffff25;border-radius:7px';input.onclick=()=>input.select();return input;}
function renderCompactEdits723(root){
 renderAudit802(root);renderArchive733(root);
 const id=idFrom(location.href),all=suggestions713(),ready=all.filter(canFill723),here=ready.filter(x=>x.id===id);
 const panel723=node('div');panel723.className='v6mission';
 panel723.append(node('b','Quick edits · strongest evidence first'),node('p',ready.length+' ready · '+ready.filter(x=>x.field==='BPM').length+' BPM candidates'));
 if(here.length){
  for(const x of here){const row=node('div');row.className='item';row.append(node('b',x.field+' · '+(x.review?.value||x.proposed)),node('small',x.review?'Previously reviewed value':'Candidate — check exact version'));row.append(answerInput724(x));for(const lead of x.leads.slice(0,2))row.append(link('Evidence',lead.url));const actions=node('div');actions.className='v6tools';actions.append(button('Approve & Fill',()=>approveFill723(x)),button('Copy',()=>copyCandidate721(x.review?.value||x.proposed)),button('Mark sent',()=>markSubmitted722(x)));row.append(actions);panel723.append(row);}
 }else if(id){panel723.append(node('small','No ready candidate for this exact version.'));}
 const next=ready.find(x=>x.id!==id);
 const official=state.badges.Archivist?.current, reviewed=Object.keys(facts64.reviewed).length, sent=Object.keys(submittedEdits722()).length;
 panel723.append(node('p','Official approvals: '+(official??'not synced')+' · local reviewed: '+reviewed+' · marked sent: '+sent));
 if(next)panel723.append(node('p',next.title+' · '+next.field+' = '+(next.review?.value||next.proposed)),button('Approve & Fill next',()=>approveNavigate725(next)));
 else if(!ready.length)panel723.append(node('small','No documented value yet. Open a research result and enter a sourced value; missing fields alone cannot be approved. MusicBrainz generally does not supply BPM.'));
 const unresolved=all.filter(x=>x.status==='Needs sources'&&x.field==='BPM');const target=unresolved.find(x=>x.id===id)||unresolved[0];if(target){const row=node('div');row.className='item';row.append(node('b','Research BPM · '+target.title),link('Find exact recording BPM',researchUrl725(target)),button('Add verified BPM',()=>reviewValue725(row,target)));panel723.append(row);}
 if(id)panel723.append(button(nativeEditorActive722()?'Open Add menu':'Suggest edits',nativeEditorActive722()?openNativeAdd722:openNativeEdit721));
 root.append(panel723);
}
function researchUrl725(x){return 'https://www.google.com/search?q='+encodeURIComponent('Juice WRLD '+x.title+' '+x.version+' '+(x.field==='BPM'?'BPM tempo exact recording':x.field+' official credits'));}
function reviewValue725(row,x){
 if(row.querySelector('.review725'))return;
 const form=node('div');form.className='review725';form.style.cssText='display:grid;gap:6px;margin:8px 0';
 const value=node('input'),url=node('input'),excerpt=node('textarea');
 for(const e of [value,url,excerpt])e.style.cssText='width:100%;padding:6px;background:#19191f;color:inherit;border:1px solid #ffffff25;border-radius:6px';
 value.placeholder=x.field==='BPM'?'Verified BPM (number)':'Verified '+x.field;url.placeholder='Independent source HTTPS URL';excerpt.placeholder='Evidence and exact recording/version match';
 const err=node('small');form.append(node('small','Enter only a value supported by the exact recording. Do not copy tempo from a different version.'),value,url,excerpt,err,button('Approve & Fill',()=>{
  const v=value.value.trim(),source=factSource64(url.value.trim(),excerpt.value);
  if(!factValue64(x.field,v)||!source){err.textContent='Enter a valid value, source URL and evidence (8+ characters).';return;}
  const current=suggestions713().find(y=>y.key===x.key);if(!current||!['Needs sources','Evidence to review'].includes(current.status)){err.textContent='This field changed; refresh first.';return;}
  facts64.reviewed[x.key]={id:x.id,title:x.title,field:x.field,version:x.version,value:v,songUrl:x.url,sources:[source],at:Date.now()};
  save();approveNavigate725({...current,review:facts64.reviewed[x.key],status:'User-reviewed draft'});
 }),button('Cancel',()=>form.remove()));row.append(form);value.focus();
}
const APPROVE725='wrld-pending-fill-725';
function approveNavigate725(x){
 if(!canFill723(x))return msg('No verified value to fill.');
 if(idFrom(location.href)===x.id)return approveFill723(x);
 try{const u=new URL(x.url,location.origin);if(u.origin!==location.origin||idFrom(u.href)!==x.id)throw Error('Wrong song');sessionStorage.setItem(APPROVE725,JSON.stringify({id:x.id,key:x.key,value:String(x.review?.value||x.proposed).trim(),at:Date.now()}));location.assign(u.href);}catch(e){msg('Could not open exact song: '+e.message);}
}
let pendingFillBusy725=false;
async function pendingFill725(){
 if(pendingFillBusy725||state.dead||presence601)return;
 let p;try{p=JSON.parse(sessionStorage.getItem(APPROVE725)||'null');}catch{return;}
 if(!p)return;
 if(Date.now()-p.at>120000||idFrom(location.href)!==p.id){sessionStorage.removeItem(APPROVE725);return;}
 if(!indexData?.length||!nativeEditorActive722()&&!nativeEditControl721())return;
 const x=suggestions713().find(y=>y.key===p.key);
 if(!canFill723(x)||String(x.review?.value||x.proposed).trim()!==p.value){sessionStorage.removeItem(APPROVE725);return msg('Candidate changed after navigation; review again.');}
 pendingFillBusy725=true;sessionStorage.removeItem(APPROVE725);
 try{await approveFill723(x);}finally{pendingFillBusy725=false;}
}
function cleanTabs723(root){
 const path=location.pathname;if(path!==cleanPath723){cleanPath723=path;if(!['stats','settings','listen','edits'].includes(cleanTab723)){cleanTab723=idFrom(location.href)?'edits':path.startsWith('/games/')?'games':'home';}}
 const tabs=node('div');tabs.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:0 0 12px;';
 for(const [key,label] of [['home','Home'],['stats','Stats'],['listen','Collection'],['edits','Archive'],['games','Games'],['settings','Setup']]){
  const b=button(label,()=>{cleanTab723=key;body.scrollTop=0;render();});b.style.cssText='padding:9px 3px;font-size:12px;min-width:0;';if(key===cleanTab723){b.classList.add('on');b.setAttribute('aria-current','page');}tabs.append(b);
 }
 root.append(tabs);
}

function render(){
 if(state.dead)return;applyTheme70();nav.hidden=true;nav.replaceChildren();if(sh.activeElement?.matches('input,textarea,select')||body.querySelector('input:focus,textarea:focus,select:focus'))return;
 const scroll=body.scrollTop;for(const d of body.querySelectorAll('details.v6section'))sections60.set(d.querySelector('summary span')?.textContent,d.open);
 body.replaceChildren();status.textContent=state.message;
 const own=new URL(state.profile).pathname,record=bench.profiles[own],me=record?.stats||{},all=Object.values(state.badges),known=all.length;
 const level=me.level??state.badges['999']?.current??null,unlocked=me.badges??(known===140?all.filter(b=>b.done).length:null),xp=progress.xp;
 const top=node('div');top.className='v6top';const flag=node('div'),dot=node('span');dot.className='v6dot '+(presence601?'warn':state.enabled&&owner?'ok':state.starting?'warn':'');flag.append(dot,node('b',presence601?'Waiting for you':state.scan?'Scanning badges':state.starting?'Starting':state.enabled&&owner?'Autopilot active':state.enabled?'Waiting for lock':'Paused'));top.append(flag,button(state.enabled?'Pause':'Resume',()=>state.enabled?api.pause():start()));body.append(top);
 if(presence601)body.append(alert60('Listening confirmation required','Use the website’s own confirmation button. Queue navigation is suspended while the prompt is visible.',null));
 if(storageError70)body.append(alert60('Local storage issue',storageError70,button('Export backup',exportV5)));const update=health60.update;if(update.status==='unavailable'&&cleanTab723==='settings')body.append(alert60('Update check unavailable','Tampermonkey can still check its own update source. Use this link to install the latest release manually.',link('Check latest release',UPDATE60),true));if(update.status==='available'&&cleanTab723==='settings')body.append(alert60('Update available · V'+update.latest,'Install the reviewed release through Tampermonkey, then refresh the site.',link('Install update',UPDATE60),true));
 const unexported=health60.incidents.filter(i=>i.last>health60.lastExport);
 if(unexported.length&&cleanTab723==='settings'){const latest=[...unexported].sort((a,b)=>b.last-a.last)[0];body.append(alert60('Diagnostic export ready · '+unexported.length+' issue'+(unexported.length===1?'':'s'),latest.message+' · Send the unified report for troubleshooting.',button('Export report',exportV5)));}
 cleanTabs723(body);
 host.style.width=cleanTab723==='stats'?'490px':'365px';
 if(cleanTab723==='stats')renderStats800(body);
 if(cleanTab723==='edits')renderCompactEdits723(body);
 if(cleanTab723==='home'){
 renderFocus800(body);body.append(button(state.scan?'Stop scan':'Scan achievements',()=>requestManual800('scan')),button('Refresh stats',()=>requestManual800('stats')));
 renderMission726(body);
 const grid=node('div');grid.className='v6grid';grid.append(metric60('Active queue',state.queueCount,state.queueTarget,state.count+' additions this session'),metric60('Profile level',level,prefs.levelGoal70===999?999:400,(prefs.levelGoal70===999?'Personal goal · ':'Official 999 rank · ')+(me.rank!=null?'Rank #'+fmt60(me.rank):'Rank not synchronized')),metric60('Achievements',unlocked,140,known+' definitions saved'),metric60('Cards',progress.collection724?.handle===own&&progress.collection724.at>(record?.at||0)?progress.collection724.count:me.cards??null,progress.collection724?.handle===own?progress.collection724.total:null,'Last observed collection/profile'));body.append(grid);
 if(xp?.remaining!=null)body.append(node('small',fmt60(xp.remaining)+' XP to '+xp.rank+' · last observed'));
 if(record?.at){const stamp=node('p','Profile observed '+new Date(record.at).toLocaleString());stamp.className='muted';body.append(stamp);}
 const goals=all.filter(b=>!b.done).sort((a,b)=>scoreGoal70(b,prefs.mode,Date.now())-scoreGoal70(a,prefs.mode,Date.now()));
 body.append(node('h3','Account sync'));body.append(node('small',badgeRefresh724.handle===own&&badgeRefresh724.lastFull?'Achievements refreshed '+new Date(badgeRefresh724.lastFull).toLocaleString():'Full achievement refresh pending'),node('p',badgeSyncStatus));if(!ownProfile55())body.append(link('Open profile to refresh',own));else body.append(button('Refresh achievements',()=>requestManual800('scan')));
 const incomplete=goals.filter(b=>!b.done);
 // One active goal appears in the mission dashboard.
 if(!incomplete.length)body.append(node('small',known?'No unfinished priority badges in saved data.':'Waiting for achievement synchronization.'));
 }
 if(cleanTab723==='listen'){
 body.append(section60('Goal command center',activeCardGoals711().length+' near cards',renderGoalHub711));
 body.append(section60('All tracked goals',known+'/140',inner=>{
  for(const b of all.sort((a,b)=>Number(a.done)-Number(b.done)||(percent60(b.current,b.target)||0)-(percent60(a.current,a.target)||0)))inner.append(bar55(b.name,b.current,b.target,b.done?'Unlocked':(b.xp?fmt60(b.xp)+' XP · ':'')+(b.source||'Saved')));
  if(!all.length)inner.append(node('small','Visit your own profile or restore a previous report.'));
 }));
 const newest=Object.values(state.queued).filter(q=>q.confirmed).sort((a,b)=>b.at-a.at)[0];
 if(newest)body.append(node('h3','Last queued'),node('p',newest.title),node('small',newest.why));
 body.append(section60('Activity',mission726.phase,renderMission726,true));
 body.append(section60('Diagnostic log',events.length+' events',inner=>{
  for(const e of events.slice(0,20)){const row=node('div');row.className='v6activity';row.append(node('time',e.at.slice(11,19)),node('span',e.message));inner.append(row);}
 }));
 body.append(section60('Era coverage',Object.keys(eraNames).length+' eras',inner=>{
  inner.append(node('small','Coverage combines visible account song history and local listening observations. Total era plays include repeats and are shown separately from unique catalog families.'));const evidence=ownEvidence710(),official=combinedEvidence710();if(evidence.unique!=null)inner.append(node('p',fmt60(evidence.unique)+' songs played on profile · observed '+new Date(evidence.at).toLocaleString()));inner.append(link('Open your profile to refresh history',new URL(state.profile).pathname));
  for(const [e,n] of Object.entries(eraNames)){const songs=catalog.filter(x=>x.era===e),v=eraEvidence708(songs,state.heard,listening708.native,official,listening708.queued,progress.unheard),total=groups.get(e)?.size||null,plays=evidence.eras?.[e];inner.append(bar55(n,v.observed||null,total,(plays?fmt60(plays.count)+' profile era plays · ':'Era play total not captured · ')+v.verified+' account-evidenced families · '+v.local+' local observed · '+v.queued+' queued historically · '+v.unheard+' previously seen unheard'));inner.append(node('small',era56.notes[e]||'Not searched yet'));}
  inner.append(node('small','For more history: pause Autopilot, open Tracker Filters, select Played by you (not Not played yet), and browse the list. Only visible identified rows are saved. Profile recent songs indicate at least one play; top era totals do not imply unique songs.'));
 }));
 body.append(section60('Card collection',Object.keys(bench.ownCards).length+' observed',cardMenu71));
 body.append(section60('Playlist studio','Custom drafts',playlistStudio70));
 }
 if(cleanTab723==='edits'){
 const ready=research57.drafts.filter(d=>factRemaining64(d).length);
 body.append(section60('Song facts & archive',ready.length+' research leads',inner=>factReview64(inner),false));
 body.append(section60('Edit opportunity registry',Object.values(editLog712.entries).filter(x=>x.present&&x.f.length).length+' entries',renderEditLog712));
 body.append(section60('Auto suggestions & native edits',Object.values(editLog712.entries).filter(x=>x.present).reduce((n,x)=>n+x.f.length,0)+' fields',renderSuggestions713));
 }
 if(cleanTab723==='games'){
 const endless=state.badges.Endless;
 body.append(section60('Game intelligence',endlessDone57()?'Endless complete':fmt60(endless?.current)+'/100',renderGameMenu70,location.pathname.startsWith('/games/')));
 }
 if(cleanTab723==='listen'){
 body.append(section60('Profile history',(record?.history?.length||0)+' snapshots',inner=>renderHistory70(inner,record)));
 body.append(section60('Library & collection',other.plans.length+' drafts',inner=>{
  inner.append(node('p',Object.keys(bench.ownCards).length+' individually observed owned cards · '+Object.keys(bench.grails).length+' observed grail records'),node('p',other.plans.length+' prepared playlist drafts'),node('small','Partial observations; no automatic account changes claimed.'));
  for(const p of other.plans.slice(0,3)){const downloaded=progress.playlistDownloads602?.[p.name]?.signature===JSON.stringify(p.songs.map(s=>s.id));inner.append(button((downloaded?'Redownload ':'Download ')+p.name,()=>downloadPlan(p)),node('p'));if(downloaded)inner.append(node('small','Draft previously downloaded; site playlist creation not verified.'));}
  const latest=bench.eraHistory.at(-1);if(latest)inner.append(node('p','Leaderboard snapshot · '+new Date(latest.at).toLocaleString()));
 }));
 }
 if(cleanTab723==='settings'){
 body.append(section60('Desktop companion',desktop70.connected?'Connected':desktopToken70?'Offline':'Optional',renderDesktop70));
 body.append(section60('Settings','V7 modules',renderSettings70));
 body.append(section60('System & diagnostics',updateBusy60?'Checking update':update.status==='available'?'Update ready':update.status==='current'?'Up to date':'Local V'+VERSION60,inner=>{
  const qrow=node('div');qrow.className='v6queue';qrow.append(node('span','Queue target '+state.queueTarget),button('−',()=>{state.queueTarget=Math.max(1,state.queueTarget-1);save();render();}),button('+',()=>{state.queueTarget=Math.min(50,state.queueTarget+1);save();render();}));inner.append(qrow,node('p','Catalog '+catalog.length+' eligible entries · '+known+' badge definitions'),node('p','Queue source: '+(state.queueSource||'unavailable')),node('p','Achievement sync: '+badgeSyncStatus));
  inner.append(node('small',update.checked?'Update checked '+new Date(update.checked).toLocaleString()+(update.error?' · '+update.error:''):'Update check pending'));
  if(health60.lastExport)inner.append(node('p','Last export '+new Date(health60.lastExport).toLocaleString()));
  const actions=node('div');actions.className='v6tools';actions.append(button('Check update',()=>checkUpdate60(true)),link('Install latest',UPDATE60),button('Export all',exportV5),button('Targeted report',exportTarget70),button('Restore report',import55),button('Scan badges',()=>requestManual800('scan')));inner.append(actions);
  for(const i of [...health60.incidents].sort((a,b)=>b.last-a.last).slice(0,5))inner.append(node('p',new Date(i.last).toLocaleTimeString()+' · '+i.code+' ×'+i.count+' · '+i.message));inner.append(node('small','Incident history is cumulative; recovered failures remain in diagnostic exports. Listening source: '+(listening708.diagnostic?.source||'waiting')+' · visible clocks '+(listening708.diagnostic?.clock??'unknown')));
  inner.append(node('small','Normal listening only. No simulated plays, hidden answers, or automatic community submissions.'));
 }));
 }
 body.scrollTop=scroll;
}


// Single mission coordinator; native controls and observed account evidence only.
const mission726=progress.mission726 ||= {day:'',phase:'cards',goal:null,card:'Pending',stats:'Pending',history:'Pending',action:'Starting',next:'Daily collection',blocked:'',stageAt:0,verifyAt:0,done:[],claimAttempts:[],deferred:[]};
mission726.deferred ||= [];mission726.done ||= [];mission726.claimAttempts ||= [];
if(!mission726.migrated731){mission726.migrated731=true;if(mission726.goal&&/^(Day and night|Half the clock)$/.test(mission726.goal.name)){mission726.goal=null;mission726.phase='choose';mission726.action='Re-evaluating estimated goal duration';}}
let missionBusy726=false,missionTickAt726=0,navAt726=0,playAt726=0;
function day726(){return new Date().toLocaleDateString('en-CA');}
function missionEraKey732(day,goal){return JSON.stringify([day,goal?.kind||'',goal?.name||'']);}
function phase726(phase,action,next){if(phase==='profile'||phase==='verify')lastBadgeSync=0;if(phase==='listen'){const key=missionEraKey732(mission726.day,mission726.goal);if(era56.missionKey732!==key){era56.emptyUntil={};era56.target=null;retryAt=0;era56.missionKey732=key;}}Object.assign(mission726,{phase,stageAt:Date.now(),action,next,blocked:''});save();render();}
function action726(action,next,blocked=''){if(mission726.action!==action||mission726.next!==next||mission726.blocked!==blocked){Object.assign(mission726,{action,next,blocked});save();render();}}
function reset726(){const d=day726();if(mission726.day!==d){Object.assign(mission726,{day:d,phase:'cards',goal:null,card:'Pending',stats:'Pending',history:'Pending',action:'Starting daily collection',next:'Refresh profile',blocked:'',stageAt:Date.now(),verifyAt:0,done:[],claimAttempts:[],deferred:[]});save();}if(!mission726.stageAt)mission726.stageAt=Date.now();}
function exclusion726(){const evidence=combinedEvidence710(),ids=new Set([...Object.keys(state.heard).filter(k=>state.heard[k]),...Object.keys(listening708.native).filter(k=>listening708.native[k]),...Object.keys(evidence).filter(k=>Number(evidence[k]?.count)>0)]);const families=new Set();for(const id of ids){const t=byId.get(id);if(t)families.add(family(t));}return {ids,families};}
function unheard726(s,exclude=exclusion726()){return !!s&&!exclude.ids.has(s.id)&&(prefs.versions||!exclude.families.has(family(s)));}
function goalMatch726(s){const g=mission726.goal;if(!g||g.kind==='all')return true;if(g.kind==='leaked')return ['leaked','unreleased'].includes(s.status);if(g.kind==='card')return goalMatch711(g.card,s,metadata711(s.id));return true;}
function missionCost731(b,averageMinutes=3){
 const remaining=Math.max(0,b.target-b.current);
 return /listen for\s+[\d,]+\s+hours?/i.test(b.description||'')||/hours/i.test(b.name)?remaining*60/averageMinutes:remaining;
}
function chooseGoal726(){const exclude=exclusion726(),available=catalog.filter(s=>unheard726(s,exclude));if(prefs.focus800==='songs')return {kind:'all',name:'Discover unheard recordings',reason:'New songs focus selected',at:Date.now()};const supported={'Encyclopedia':'all','Every corner':'all','Vault diver':'leaked','Floodgates':'leaked','Vault emptied':'leaked','Triple nine':'all','Lifer':'all','Obsessed':'all','Four nines':'all','Immortal':'all','Fifty hours':'all','Hundred hours':'all','Day and night':'all','Half the clock':'all','999 hours':'all'};const near=(['songs','achievements'].includes(prefs.focus800)?[]:activeCardGoals711()).filter(g=>['era','producer','release'].includes(g.type)&&available.some(s=>goalMatch711(g,s,metadata711(s.id)))&&!mission726.done.includes('Card: '+g.name)&&!mission726.deferred.includes('Card: '+g.name));if(near.length){const g=near.sort((a,b)=>Number(b.type==='release')-Number(a.type==='release')||b.xp-a.xp)[0];return {kind:'card',name:'Card: '+g.name,card:g,reason:'Observed near-card goal; eligible unheard recordings available',at:Date.now()};}const candidates=Object.values(state.badges).filter(b=>supported[b.name]&&!b.done&&Number.isFinite(b.current)&&Number.isFinite(b.target)&&b.target>b.current&&!mission726.done.includes(b.name)&&!mission726.deferred.includes(b.name)).filter(b=>available.some(s=>supported[b.name]!=='leaked'||['leaked','unreleased'].includes(s.status))).map(b=>({b,cost:missionCost731(b),kind:supported[b.name]})).sort((a,b)=>a.cost-b.cost||(b.b.xp||0)-(a.b.xp||0));const c=candidates[0];return c?{kind:c.kind,name:c.b.name,reason:'Shortest estimated supported listening goal · '+(c.b.target-c.b.current)+(/hours?/i.test(c.b.description||'')?' hours':' plays or songs')+' remaining',at:Date.now()}:{kind:'all',name:'Discover unheard recordings',reason:'No supported unfinished listening badge with known progress',at:Date.now()};}
function activeQueue726(){return !['archive','manual'].includes(prefs.focus800)&&!manualBusy800&&!scanRequest800(SCAN800)&&!scanRequest800(STATS800)&&mission726.phase==='listen'&&!autoWrld725.on&&!pendingEditActive726();}
function pendingEditActive726(){return fillBusy723||nativeEditorActive722()||/^\/(edit|editor|suggest)(\/|$)/.test(location.pathname);}
function go726(path){if(location.pathname.replace(/\/$/,'')===path.replace(/\/$/,''))return true;if(Date.now()-navAt726<5000)return false;navAt726=Date.now();if(route(path))return false;location.assign(new URL(path,location.origin).href);return false;}
function dailyControls726(){const root=document.querySelector('main')||document.body;return [...root.querySelectorAll('button,[role="button"]')].filter(visible).filter(e=>labels(e).some(t=>/^(?:claim (?:your )?(?:free )?daily (?:card|chest|pack|reward)|collect (?:your )?(?:free )?daily (?:card|chest|pack|reward)|open (?:your )?free daily (?:chest|pack))$/.test(norm(t)))&&!labels(e).some(t=>/purchase|buy|\$|coins|premium/i.test(t)));}
function dailyDone726(){const root=document.querySelector('main')||document.body;return /(?:daily (?:card|chest|pack|reward) (?:already )?(?:claimed|collected)|(?:already )?(?:claimed|collected) (?:your )?daily (?:card|chest|pack|reward)|(?:daily (?:card|chest|pack|reward)).{0,30}(?:come back tomorrow|available tomorrow))/i.test(root.innerText||'');}

// A persistent queue drawer is not a blocking confirmation dialog.
function dialogBlocks729(info){
 if(info.hidden)return false;
 if(info.alert||info.nativeModal||info.modal||info.confirmation)return true;
 if(info.queuePanel||info.trackerFilters)return false;
 return info.editable||info.nativeOpen;
}
function blockingDialogs729(){
 const result=[];
 for(const e of document.querySelectorAll('[role="dialog"],[role="alertdialog"],dialog[open]')){
  if(!visible(e)||e.closest('[hidden],[aria-hidden="true"],[inert]'))continue;
  const style=getComputedStyle(e);if(style.opacity==='0'||style.pointerEvents==='none')continue;
  const title=e.getAttribute('aria-label')||e.getAttribute('title')||e.querySelector('h1,h2,h3,[role="heading"]')?.textContent||'';
  const text=String(e.innerText||'');
  const buttons=[...e.querySelectorAll('button,[role="button"]')].filter(visible);
  const tabs=[...e.querySelectorAll('[role="tab"]')].filter(visible);
  const queuePanel=tabs.some(t=>labels(t).includes('queue'))||buttons.some(b=>labels(b).some(t=>/^remove .+ from queue$/.test(t)));
  const trackerFilters=trackerReady()&&[...e.querySelectorAll('button,label,[role="checkbox"],[role="menuitemcheckbox"],[role="option"]')].some(b=>visible(b)&&filterControlNames809(b).some(filterLabel809))&&/filters|not played yet|unplayed|never played/i.test(text);
  const info={hidden:false,alert:e.getAttribute('role')==='alertdialog',nativeModal:e.matches('dialog:modal'),modal:e.getAttribute('aria-modal')==='true',nativeOpen:e.matches('dialog[open]'),confirmation:/are you still (?:here|there|listening)|are you sure|confirm (?:deletion|purchase|payment)|(?:delete|remove) (?:this|your) account/i.test(text),queuePanel,trackerFilters,editable:[...e.querySelectorAll('textarea,input:not([type="hidden"]):not([type="checkbox"]):not([type="radio"]),[contenteditable="true"]')].some(visible)};
  if(dialogBlocks729(info))result.push({role:e.getAttribute('role')||'dialog',title:clean54(title)||'Unnamed dialog',modal:info.modal||info.nativeModal,alert:info.alert});
 }
 return result;
}
function expandEra729(era){
 if(!trackerReady()||!filterChip()||!state.enabled||!owner||checkPresence601()||blockingDialogs729().length)return false;
 const root=document.querySelector('main')||document.body;
 const matches=[...root.querySelectorAll('button,[role="button"]')].filter(visible).filter(e=>{
  const label=norm(e.getAttribute('aria-label')).replace(/\s+songs$/,'');
  return eraText56(era,label)&&(norm(e.getAttribute('title'))==='expand era'||e.getAttribute('aria-expanded')==='false');
 });
 if(matches.length!==1)return false;
 matches[0].click();return true;
}

async function missionRun726(){
 if(!state.enabled||!owner||state.dead||state.starting||state.scan||state.busy||missionBusy726||manualBusy800||scanRequest800(SCAN800)||scanRequest800(STATS800)||Date.now()-missionTickAt726<1500)return;
 missionTickAt726=Date.now();reset726();if(['archive','manual'].includes(prefs.focus800)){action726(prefs.focus800==='archive'?'Archive research focus':'Manual focus','Native listening continues; no automatic page navigation');return;}
 if(checkPresence601()){action726('Waiting for native listening confirmation','Resume current mission','Confirmation requires you');return;}
 if(autoWrld725.on){action726('Running Unlimited WRLDle','Resume '+(mission726.goal?.name||'daily workflow')+' when stopped',autoWrld725.note);return;}
 if(/^\/games\//.test(location.pathname)){action726('Game controls open','Start Unlimited autoplay or return to Tracker');return;}
 if(pendingEditActive726()){action726('Waiting for your archive edit','Return to mission after leaving editor');return;}
 const dialogs=blockingDialogs729();if(dialogs.length&&!detail()){action726('Waiting for native dialog','Continue after dialog closes',dialogs.map(d=>d.title+' ('+d.role+')').join('; '));return;}
 missionBusy726=true;
 try{
 const own=new URL(state.profile).pathname;
 if(mission726.phase==='cards'){
  const path=own==='/@profile'?'/collection':'/collection/'+own.slice(1);
  action726('Opening daily card collection','Check eligible daily claim');if(!go726(path))return;
  const count=collectionCount724((document.querySelector('main')||document.body).innerText||'');
  if(!count&&Date.now()-mission726.stageAt<20000){action726('Waiting for collection to load','Read card totals');return;}
  captureGoals711();collectCardDetail54();
  if(dailyDone726()){mission726.card='Daily claim confirmed';phase726('profile','Refresh account statistics','Read achievements and listening history');return;}
  const claims=dailyControls726();
  if(claims.length===1&&!mission726.claimAttempts.length){mission726.claimAttempts.push({at:Date.now(),label:labels(claims[0]).join(' ')});save();claims[0].click();action726('Daily claim requested','Verify website confirmation');return;}
  if(mission726.claimAttempts.length&&Date.now()-mission726.claimAttempts[0].at<12000){action726('Waiting for daily claim confirmation','Refresh profile');return;}
  mission726.card=count?'Collection synced; daily claim not confirmed':'Collection layout unrecognized; daily claim not verified';phase726('profile','Refresh account statistics','Read achievements and listening history');return;
 }
 if(mission726.phase==='cardverify'){
  const path=own==='/@profile'?'/collection':'/collection/'+own.slice(1);action726('Verifying targeted card','Refresh account statistics');if(!go726(path))return;
  const count=collectionCount724((document.querySelector('main')||document.body).innerText||'');if(!count&&Date.now()-mission726.stageAt<20000)return;
  const g=mission726.goal;captureGoals711();collectCardDetail54();const confirmed=g&&Object.values(bench.ownCards||{}).some(c=>Number(c.at)>=g.at&&(norm(c.title)===norm(g.card.name)||norm(c.name)===norm(g.card.name)));
  if(confirmed){mission726.done.push(g.name);mission726.goal=null;mission726.card='Target card observed in collection';}
  else if(g&&goals711.at>=mission726.stageAt&&!activeCardGoals711().some(x=>x.name===g.card.name)){mission726.deferred.push(g.name);mission726.goal=null;mission726.card='Near-card lead changed; completion unverified';}
  phase726('verify','Refresh official progress','Resume mission');return;
 }
 if(mission726.phase==='profile'||mission726.phase==='verify'){
  const verifying=mission726.phase==='verify';action726(verifying?'Checking official goal progress':'Opening profile and syncing account','Return to Tracker after refresh');if(!go726(own))return;
  if(!ownProfile55()){if(Date.now()-mission726.stageAt<20000)return;mission726.stats='Profile not recognized';mission726.history='Native history unavailable';phase726('choose','Select supported goal','Queue only native unheard tracks');return;}
  discoverOwn55();captureBench53(true);captureOwnEvidence710();const xp=readXp();if(xp){progress.xp=xp;save();}
  const fresh=badgeRefresh724.lastFull>=mission726.stageAt;
  if(prefs.autoScan&&!fresh&&Date.now()-mission726.stageAt<18000){await syncBadges();return;}
  if(prefs.autoScan&&!fresh&&Date.now()-mission726.stageAt<120000&&lastScanAttempt<mission726.stageAt&&findControl(['View all'])&&!state.scan){await scanBadges(true);return;}
  mission726.stats=badgeRefresh724.lastFull>=mission726.stageAt?'Profile and achievements refreshed':'Profile read; achievement refresh incomplete';mission726.history='Visible profile history merged; not a full historical inventory';
  if(detail()){const root=detail().root;const close=findControl(['Close','Close dialog'],root)||findControl(['Close','Close dialog']);if(close&&visible(close)){close.click();await sleep(300);}}
  if(verifying&&mission726.goal){const g=mission726.goal,b=state.badges[g.name];if(b?.done&&b.at>=mission726.stageAt){mission726.done.push(g.name);mission726.goal=null;}}
  mission726.verifyAt=Date.now();phase726('choose','Select or resume one goal','Queue unheard tracks');return;
 }
 if(mission726.phase==='choose'){if(!catalog.length){action726('Loading public catalog','Select mission');return;}if(!mission726.goal||state.badges[mission726.goal.name]?.done)mission726.goal=chooseGoal726();phase726('listen','Opening Tracker','Queue unheard recordings for '+mission726.goal.name);return;}
 if(mission726.phase==='listen'){
  if(!mission726.goal){phase726('choose','Select one goal','Open Tracker');return;}
  const g=mission726.goal,b=state.badges[g.name];if(b?.done&&b.at>=g.at){mission726.done.push(g.name);mission726.goal=null;phase726('choose','Goal verified complete','Select next goal');return;}
  if(g.kind==='card'&&g.pendingId){const id=g.pendingId,t=byId.get(id),age=Date.now()-g.pendingAt,q=nativeQueueIdentities();if(t&&!unheard726(t)){recordLearn800('card',id,true,'Listening observed; official card progress not inferred');delete g.pendingId;phase726('cardverify','Verify card after observed listening','Refresh official card progress');return;}const present=q.ids.has(id)||!!t&&norm(playerTitle602())===norm(t.title);if(age>45000&&q.complete&&!present&&t&&!q.titles.has(norm(t.title))){recordLearn800('card',id,false,'Queue item missing; credit unconfirmed');delete g.pendingId;phase726('cardverify','Pending song left queue; credit unconfirmed','Reconcile collection before choosing another');return;}if(age<15*60000||present){action726(present?'Target card song queued or playing':'Checking pending card song','Verify '+g.name+' after actual listening');return;}delete g.pendingId;phase726('cardverify','Check pending card recording','Refresh official card progress');return;}
  if(Date.now()-mission726.verifyAt>(g.kind==='card'?5:15)*60000){phase726(g.kind==='card'?'cardverify':'verify','Refresh official progress','Resume '+g.name);return;}
  const excluded=exclusion726();if(catalog.length&&!catalog.some(s=>unheard726(s,excluded)&&goalMatch726(s))){if(g.name==='Discover unheard recordings'){action726('No known eligible unheard recordings remain','Wait for catalog updates','No eligible catalog recording; no repeats added');return;}mission726.deferred.push(g.name);mission726.goal=null;phase726('choose','Goal blocked: no eligible unheard recordings','Select another supported goal');return;}
  if(!go726('/tracker'))return;
  if(!trackerReady()){action726('Waiting for native Tracker','Enable Not played yet');return;}
  if(!filterChip()){if(Date.now()<filter809.retryAt){action726('Waiting for native unheard filter','Select Not played yet in Filters or retry after cooldown',filter809.status+' · retry in '+Math.ceil((filter809.retryAt-Date.now())/1000)+'s');return;}action726('Enabling native Not played yet','Check all listening evidence');await ensureUnplayed();return;}if(filter809.failures)filterReset809();
  if(state.queueCount==null){action726('Waiting for queue count','Read native queue','Native queue count unavailable');return;}
  if(state.queueCount<state.queueTarget){action726('Finding unheard tracks for '+g.name,'Queue next eligible track');await replenish();}
  else action726('Queue stocked · listening normally','Verify official progress');
  const root=document.querySelector('.pl-bar[role="region"][aria-label="Player"]');const p=root&&[...root.querySelectorAll('button.pl-play[aria-label="Play"]')].filter(visible);if(state.enabled&&owner&&!state.dead&&activeQueue726()&&!checkPresence601()&&p?.length===1&&playerTitle602()&&Date.now()-playAt726>30000){playAt726=Date.now();p[0].click();action726('Native playback requested','Observe listening progress');}
 }
 }catch(e){action726('Recovering current mission','Retry native operation',String(e.message||e));noteIncident60('mission-726',String(e.message||e));missionTickAt726=Date.now()+10000;}
 finally{missionBusy726=false;}
}
function renderMission726(root){const m=mission726,g=m.goal,b=g&&state.badges[g.name];const names={cards:'Daily card collection',profile:'Account synchronization',verify:'Verify '+(g?.name||'goal'),cardverify:'Verify targeted card',choose:'Select next goal',listen:g?.name||'Listening mission'};const panel=node('div');panel.className='v6mission';panel.style.display='flex';panel.style.flexDirection='column';panel.style.gap='6px';panel.append(node('div','ACTIVE MISSION'),node('h2',names[m.phase]||'Starting'),node('p',state.enabled?m.action:'Paused'),node('small','Next: '+m.next));if(g?.reason)panel.append(node('small',g.reason));if(b){const own=bench.profiles[scope800()],estimate=profileGoal809(b,own?.stats,ownEvidence710(),own?.at);panel.append(bar55(b.name,estimate?.current,b.target,estimate?.source||'Last observed'));}if(g?.kind==='card')panel.append(bar55(g.card.name,g.card.current,g.card.target,'Near-card progress · last observed'));if(m.blocked)panel.append(node('p','Blocker: '+m.blocked));if(trackerReady()&&!filterChip()&&filter809.failures)panel.append(button('Retry unheard filter',()=>{filter809.retryAt=0;missionTickAt726=0;render();}));if(state.message)panel.append(node('small','Latest action: '+state.message));if(state.current)panel.append(node('p','Now playing: '+state.current));panel.append(node('small','Daily cards: '+m.card),node('small','Stats: '+m.stats),node('small','History: '+m.history),node('small','No-repeat guard: active · '+exclusion726().ids.size+' known heard recordings'));panel.append(button('Restart daily workflow',()=>{const attempts=mission726.claimAttempts.slice();mission726.day='';reset726();mission726.claimAttempts=attempts;save();render();}));root.append(panel);}


// V8: local, bounded outcome learning. No generated code, fabricated credit,
// hidden endpoint discovery, or automated public submissions.
const learnKinds800=new Set(['queue','filter','era','card','control','review','error','page','game']);
const focusNames800={smart:'Smart',songs:'New songs',cards:'Cards',achievements:'Achievements',archive:'Archive',manual:'Manual'};
const learn800={scope:'',records:{},samples:[],dirty:false,lastWrite:0,loaded:false,status:'Waiting for own profile'};
let lastSample800=0,manualBusy800=false;
const SCAN800='wrld-manual-scan-v8',STATS800='wrld-manual-stats-v8';
if(!progress.migrated800){prefs.autoScan=false;prefs.focus800='smart';progress.migrated800=true;}
if(!Object.prototype.hasOwnProperty.call(focusNames800,prefs.focus800))prefs.focus800='smart';
function cleanLearn800(raw,now=Date.now()){
 const out={};if(!raw||typeof raw!=='object'||Array.isArray(raw))return out;
 for(const [k,v] of Object.entries(raw).slice(0,600)){
  if(k.length>180||!learnKinds800.has(k.split('|')[0])||!v||!Number.isSafeInteger(v.ok)||!Number.isSafeInteger(v.fail)||v.ok<0||v.fail<0||v.ok>100000||v.fail>100000||!Number.isFinite(v.at)||v.at<0||v.at>now+60000)continue;
  out[k]={ok:v.ok,fail:v.fail,at:v.at,note:String(v.note||'').slice(0,120)};
 }return out;
}
function learnNext800(records,type,key,success,note,now){
 if(!learnKinds800.has(type)||typeof key!=='string'||!key||key.length>150||typeof success!=='boolean')return records;
 const id=type+'|'+key,old=Object.prototype.hasOwnProperty.call(records,id)?records[id]:{ok:0,fail:0};
 const next={...records,[id]:{ok:Math.min(100000,old.ok+Number(success)),fail:Math.min(100000,old.fail+Number(!success)),at:now,note:String(note||'').slice(0,120)}};
 return Object.fromEntries(Object.entries(next).sort((a,b)=>b[1].at-a[1].at).slice(0,500));
}
function sampleClean800(raw,now=Date.now()){
 if(!Array.isArray(raw))return [];
 return raw.filter(x=>x&&Number.isFinite(x.at)&&x.at>=now-7*86400000&&x.at<=now+60000&&['plays','xp','minutes','unique'].every(k=>x[k]===null||Number.isSafeInteger(x[k])&&x[k]>=0)).sort((a,b)=>a.at-b.at).slice(-1000);
}
function scope800(){try{const p=new URL(state.profile).pathname.replace(/\/$/,'');return /^\/@[^/]+$/.test(p)&&p!=='/@profile'?p:'';}catch{return '';}}
function loadLearn800(){
 const scope=scope800();if(!scope)return false;if(learn800.loaded&&scope===learn800.scope)return true;
 if(learn800.dirty)flushLearn800(true);
 Object.assign(learn800,{scope,records:{},samples:[],dirty:false,loaded:true,status:'Local memory ready'});
 try{const raw=typeof GM_getValue==='function'?GM_getValue('wrld-v8-learn:'+scope,null):null;if(raw){learn800.records=cleanLearn800(raw.records);learn800.samples=sampleClean800(raw.samples);}}
 catch(e){learn800.status='Memory unavailable: '+String(e.message||e).slice(0,80);}
 return true;
}
function flushLearn800(force=false){
 if(!learn800.loaded||!learn800.dirty||!force&&Date.now()-learn800.lastWrite<5000)return;
 try{if(typeof GM_setValue!=='function')throw Error('Tampermonkey storage unavailable');GM_setValue('wrld-v8-learn:'+learn800.scope,{records:learn800.records,samples:learn800.samples});learn800.lastWrite=Date.now();learn800.dirty=false;learn800.status='Local memory saved';}
 catch(e){learn800.status='Save failed: '+String(e.message||e).slice(0,80);}
}
function recordLearn800(type,key,success,note=''){
 if(!prefs.autoLearn800||!owner||!loadLearn800())return;
 learn800.records=learnNext800(learn800.records,type,key,success,clean54(note),Date.now());learn800.dirty=true;flushLearn800();
}
function learningScore800(type,key){
 if(!prefs.autoLearn800||!loadLearn800())return 0;
 const v=learn800.records[type+'|'+key];if(!v)return 0;
 const age=Math.max(0,Date.now()-v.at)/86400000;
 return ((v.ok+1)/(v.ok+v.fail+2)-.5)*2*Math.exp(-age/14);
}
function lostCard800(id){if(!prefs.autoLearn800||!loadLearn800())return false;const v=learn800.records['card|'+id];return !!v&&v.note==='Queue item missing; credit unconfirmed'&&Date.now()-v.at<15*60000;}
function observeStats800(){
 if(state.dead||!owner||!ownProfile55()||!loadLearn800()||location.pathname.replace(/\/$/,'')!==learn800.scope||Date.now()-lastSample800<60000)return;
 const roots=[...document.querySelectorAll('.pf-page')].filter(visible);if(roots.length!==1)return;const stats=profile53(roots[0].innerText||''),xp=readXp();const e=profileSongEvidence710(roots[0]);lastSample800=Date.now();captureBench53(true);
 const n=v=>Number.isSafeInteger(v)&&v>=0?v:null;
 const sample={at:Date.now(),plays:n(stats.plays),minutes:n(stats.minutes),unique:n(e?.unique),xp:n(xp?.total)};
 if(sample.plays===null&&sample.xp===null)return;
 learn800.samples=sampleClean800([...learn800.samples,sample]);learn800.dirty=true;flushLearn800(true);
}
function rate800(samples,field,now=Date.now(),window=3600000){
 const list=samples.filter(x=>Number.isFinite(x[field])&&x.at>=now-window&&x.at<=now).sort((a,b)=>a.at-b.at);
 if(list.length<2)return null;const first=list[0],last=list.at(-1),elapsed=last.at-first.at;
 if(elapsed<5*60000||last[field]<first[field])return null;
 return {rate:(last[field]-first[field])*3600000/elapsed,delta:last[field]-first[field],minutes:elapsed/60000,at:last.at};
}
function scanRequest800(key){try{const t=Number(sessionStorage.getItem(key));if(t>0&&Date.now()-t<120000)return true;sessionStorage.removeItem(key);}catch{}return false;}
function busyFocus800(){return state.scan||state.busy||state.starting||missionBusy726||fillBusy723||pendingFillBusy725||manualBusy800||autoWrld725.busy;}
function requestManual800(kind){
 const key=kind==='stats'?STATS800:SCAN800;
 if(state.scan&&kind==='scan'){state.scan=false;msg('Stopping manual achievement scan');return;}
 if(busyFocus800()||checkPresence601()||pendingEditActive726()||blockingDialogs729().length&&!detail()){msg('Finish the current action or close the native dialog first.');return;}
 try{sessionStorage.setItem(key,String(Date.now()));}catch{msg('Manual request storage unavailable');return;}
 manualTick800().catch(e=>msg(String(e.message||e)));
}
async function manualTick800(){
 const scan=scanRequest800(SCAN800),stats=scanRequest800(STATS800);
 if(!scan&&!stats||busyFocus800()||state.dead||checkPresence601()||pendingEditActive726())return;
 if(blockingDialogs729().length&&!detail())return;
 manualBusy800=true;let acquired=false;
 try{
  if(!owner){if(!await acquireLock()){msg('Another tab owns Autopilot; manual request waiting');return;}acquired=true;}
  if(!ownProfile55()){const own=new URL(state.profile).pathname;if(/^\/@[^/]+$/.test(own)){if(!route(own))location.assign(new URL(own,location.origin).href);return;}throw Error('Open your own profile once to identify your account');}
  discoverOwn55();captureBench53(true);captureOwnEvidence710();lastSample800=0;observeStats800();
  sessionStorage.removeItem(STATS800);
  if(scan){sessionStorage.removeItem(SCAN800);await scanBadges(true);if(!checkPresence601()&&detail()){const close=findControl(['Close','Close dialog'],detail().root)||findControl(['Close','Close dialog']);if(close&&visible(close))close.click();}}
  else msg('Profile statistics refreshed');
 }catch(e){sessionStorage.removeItem(SCAN800);sessionStorage.removeItem(STATS800);msg('Manual refresh: '+String(e.message||e));}
 finally{manualBusy800=false;if(acquired&&!state.enabled)releaseLock?.();render();}
}
function setFocus800(v){
 if(!Object.prototype.hasOwnProperty.call(focusNames800,v))return;
 if(busyFocus800()){msg('Wait for the current verified action to finish before changing focus.');return;}
 if(checkPresence601()||pendingEditActive726()){msg('Finish the native confirmation or edit first.');return;}
 if(autoWrld725.on)stopWrld725('Focus changed');prefs.focus800=v;prefs.mode=v==='cards'?'cards':v==='songs'?'completion':v==='archive'?'research':'achievement';
 if(v==='archive'){cleanTab723='edits';scrape733.enabled=true;scrape733.status='Archive focus selected';}
 else{scrape733.enabled=false;if(v!=='manual'&&v!== 'archive'){mission726.goal=null;era56.target=null;era56.emptyUntil={};retryAt=0;if(v==='cards'){phase726('cards','Refresh collection','Choose a supported card');}else if(mission726.phase==='listen'||mission726.phase==='choose'){phase726('choose','Focus changed','Select a new goal');}}}
 save();render();
}
function renderFocus800(root){
 const grid=node('div');grid.style.cssText='display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:6px 0 10px';
 for(const [key,label] of Object.entries(focusNames800)){const b=button(label,()=>setFocus800(key));if(prefs.focus800===key){b.classList.add('on');b.setAttribute('aria-pressed','true');}else b.setAttribute('aria-pressed','false');grid.append(b);}
 root.append(node('small','FOCUS'),grid);
}
function renderLearn800(root){
 loadLearn800();const rs=Object.entries(learn800.records),n=rs.reduce((a,[,v])=>a+v.ok+v.fail,0);
 root.append(node('p',n+' observed outcomes · '+rs.length+' learned patterns'),node('small',learn800.status+' · local to this profile. Learning never replaces required native confirmations.'));
 setting70(root,'Enable outcome learning','autoLearn800');
 for(const [key,v] of rs.slice(0,6))root.append(node('p',key.replace('|',' · ')+' — '+v.ok+' successful / '+v.fail+' unsuccessful'),node('small',v.note));
 root.append(button('Export learning memory',()=>downloadJSON('wrld-learning-v8.json',{version:8,records:learn800.records,samples:learn800.samples})));
}
function recentTracks801(heard,native,now=Date.now()){
 const ids=new Set();for(const records of [heard,native])for(const [id,at] of Object.entries(records||{}))if(Number.isFinite(at)&&at>=now-3600000&&at<=now)ids.add(id);
 return ids.size;
}
function renderStats800(root){
 loadLearn800();const record=bench.profiles[scope800()],me=record?.stats||{},xp=progress.xp,latest=learn800.samples.at(-1);
 const big=node('div');big.className='v6grid';
 const metric=(name,value,sub)=>{const box=node('div');box.className='v6metric';box.append(node('small',name),node('strong',value==null?'—':String(value)),node('small',sub));big.append(box);};
 const rate=(name,k)=>{const v=rate800(learn800.samples,k);metric(name,v?Math.round(v.rate).toLocaleString():null,v?v.delta.toLocaleString()+' gained over '+Math.round(v.minutes)+' min':'Need two fresh profile samples ≥5 min apart');};
 rate('Plays / hour','plays');rate('XP / hour','xp');rate('Unique songs / hour','unique');metric('Locally observed tracks',recentTracks801(state.heard,listening708.native),'Distinct IDs observed in past hour; not official credit');
 metric('Profile level',me.level??null,'Last observed');metric('Total plays',me.plays??null,'Official profile');metric('Unique songs',ownEvidence710()?.unique??null,'Observed profile');metric('Total XP',latest?.xp??null,'Last owned-profile sample');metric('Listening time',me.minutes==null?null:(me.minutes/60).toFixed(1)+' h','Official profile');metric('Cards',me.cards??null,'Last observed');metric('Achievements',me.badges??null,'Last observed');
 root.append(node('h2','Statistics'),big,node('small','Rates use the last hour of observed totals, not queue additions. XP includes all credited activities. '+(latest?'Latest sample '+new Date(latest.at).toLocaleTimeString():'No V8 profile samples yet.')));
 root.append(button('Refresh statistics',()=>requestManual800('stats')),button(state.scan?'Stop scan':'Scan achievements',()=>requestManual800('scan')));
 root.append(section60('AutoLearn',Object.keys(learn800.records).length+' patterns',renderLearn800,true));
}
window.addEventListener('pagehide',()=>flushLearn800(true));


const auditNames802={
 'Engineers':['engineer','engineers','recording engineer','recording engineers'],
 'Recording location':['location','recording location','recorded at','studio'],
 'Recording date':['recorded','recorded on','recording date'],
 'Producer':['producer','producers'],
 'BPM':['bpm','tempo'],
 'Musical key':['key','musical key'],
 'How it leaked':['how it leaked'],
 'Leaked by':['leaked by'],
 'File names':['file names','filenames','file name'],
 'Session titles':['session titles','session title'],
 'Instrumental':['instrumental'],
 'Available files':['available files'],
 'Alternate titles':['alternate titles']
};
const audit802=progress.audit802 ||= {pages:{},accounts:{}};
audit802.pages ||= {};audit802.accounts ||= {};
let auditLast802=0;
function auditField802(label){const t=norm(label).replace(/:$/,'');return Object.keys(auditNames802).find(f=>auditNames802[f].includes(t))||null;}
function auditValue802(field,value){
 const v=String(value??'').trim();
 if(['Producer','BPM','Musical key','Recording date','Duration'].includes(field)){
  if(field==='Recording date'&&!completeDate733(v)){
   const m=v.match(/^([A-Za-z]{3,9})\s+(\d{1,2}),\s+(20\d{2})$/);
   const months=['jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
   if(m){const i=months.indexOf(m[1].slice(0,3).toLowerCase());if(i>=0)return value733(field,m[3]+'-'+String(i+1).padStart(2,'0')+'-'+m[2].padStart(2,'0'));}
  }
  return value733(field,v);
 }
 if(!auditNames802[field]||v.length<2||v.length>400||/^(unknown|none|n\/a|not listed|fill it in|[-—?]+)$/i.test(v)||/fill it in|suggest an edit|\b\d{2,}(?:,\d{3})?\s*XP\b/i.test(v))return null;
 return v;
}
function auditPublic802(doc,id){
 const main=doc.querySelector('main');if(!main)return {};
 const canonical=doc.querySelector('link[rel="canonical"]')?.getAttribute('href');
 if(canonical&&idFrom(canonical)!==id)return {};
 const found={};
 function capture(label,el){const f=auditField802(label);if(!f||!el)return;const v=auditValue802(f,archiveText800(el));if(v)(found[f] ||= []).push(v);}
 for(const dt of main.querySelectorAll('dt'))if(dt.nextElementSibling?.tagName==='DD')capture(dt.textContent,dt.nextElementSibling);
 for(const row of main.querySelectorAll('tr,[role="row"]')){
  const c=[...row.querySelectorAll(':scope > th,:scope > td,:scope > [role="cell"],:scope > [role="rowheader"]')];if(c.length===2)capture(c[0].textContent,c[1]);
 }
 // Only adjacent label/value pairs, never entire credits panels.
 for(const el of main.querySelectorAll('div,span,label,p')){
  if(el.children.length||!auditField802(el.textContent))continue;
  const p=el.parentElement, sib=el.nextElementSibling;
  if(sib&&p.children.length===2&&!sib.querySelector('button,input,textarea,select')&&!sib.matches('button,input,textarea,select')&&String(sib.textContent).length<=400)capture(el.textContent,sib);
 }
 return Object.fromEntries(Object.entries(found).map(([f,v])=>[f,[...new Map(v.map(x=>[normFact733(f,x),x])).values()]]));
}
function missingNative802(root){
 const fields=new Set();
 for(const b of root.querySelectorAll('button,[role="button"]')){
  if(!visible(b)||!labels(b).some(t=>/^(?:\+\s*)?fill it in(?:\s+\d[\d,]*[–-]\d[\d,]*\s*xp)?$/.test(t)))continue;
  for(let p=b.parentElement,i=0;p&&p!==root&&i<5;p=p.parentElement,i++){
   const fill=[...p.querySelectorAll('button,[role="button"]')].filter(e=>visible(e)&&labels(e).some(t=>/fill it in/.test(t)));if(fill.length!==1)break;
   const hits=new Set([...p.querySelectorAll('div,span,label,p,dt,th')].filter(el=>!el.contains(b)&&el.children.length===0&&visible(el)).map(el=>auditField802(el.textContent)).filter(Boolean));
   if(hits.size===1){fields.add([...hits][0]);break;}
   if(hits.size>1)break;
  }
 }
 return [...fields];
}
function relatedAudit802(target,pool){
 if(!target?.vk||!target.e)return [];
 return pool.filter(x=>x.id!==target.id&&x.vk===target.vk&&x.e===target.e&&x.id&&x.t&&!/stem edit|mashup|sped up|slowed/i.test(x.ty||'')).map(x=>{
  const sameDate=completeDate733(target.rec)&&x.rec===target.rec;
  const sameProducer=!!target.pr&&!!x.pr&&normFact733('Producer',target.pr)===normFact733('Producer',x.pr);
  const sameDuration=!!target.d&&x.d===target.d;
  return {id:x.id,title:x.t,version:x.ty||'',score:Number(sameDate)*4+Number(sameProducer)*2+Number(sameDuration),sameDate,sameProducer};
 }).sort((a,b)=>b.score-a.score||a.title.localeCompare(b.title)).slice(0,3);
}
function captureAudit802(force=false){
 const id=idFrom(location.href);if(!id||!indexData?.length||(!force&&Date.now()-auditLast802<15000))return;
 auditLast802=Date.now();const root=document.querySelector('main');if(!root)return;
 const raw=metadata711(id);if(!raw.id)return;
 const old=audit802.pages[id]||{},editor=nativeEditorActive722();
 const missing=editor?missingNative802(root):old.missing||[];
 const fields=editor?old.fields||{}:auditPublic802(document,id);
 if(!editor&&!Object.keys(fields).length)return;
 if(editor&&!missing.length&&!force)return;
 audit802.pages[id]={id,title:raw.t||old.title||id,era:raw.e,missing,fields,at:Date.now(),related:relatedAudit802(raw,indexData)};
 if(Object.keys(audit802.pages).length>180){const ids=Object.keys(audit802.pages).sort((a,b)=>audit802.pages[a].at-audit802.pages[b].at);for(const k of ids.slice(0,ids.length-180))delete audit802.pages[k];}
 save();
 if(force){msg(editor?'Session audit: '+missing.length+' explicitly missing fields':'Session audit: '+Object.keys(fields).length+' labelled fields captured');render();}
}
function auditSourceJob802(now){
 for(const p of Object.values(audit802.pages).sort((a,b)=>b.at-a.at)){
  if(!p.missing?.length||now-p.at>7*86400000)continue;
  for(const r of p.related||[]){
   if(now-Number(scrape733.checked[r.id]?.at||0)<7*86400000)continue;
   return {id:r.id,title:r.title,era:p.era,url:location.origin+'/song/'+encodeURIComponent(r.id)};
  }
 }
 return null;
}
function auditLeads802(p,field){
 if(!p||['How it leaked','Leaked by','File names','Session titles','Available files','Alternate titles'].includes(field))return [];
 const leads=[];
 for(const r of p.related||[]){
  const fields=audit802.pages[r.id]?.fields||scrape733.checked[r.id]?.fields||{};
  for(const v of fields[field]||[]){const value=auditValue802(field,v);if(value)leads.push({value,id:r.id,title:r.title,score:r.score,basis:r.sameDate?'Related recording with matching recording date; confirm same session':'Related recording; session identity not confirmed'});}
  const raw=metadata711(r.id),k={'Producer':'pr','BPM':'bpm','Musical key':'key','Recording date':'rec'}[field];
  if(k){const value=auditValue802(field,raw[k]);if(value)leads.push({value,id:r.id,title:r.title,score:r.score,basis:'Catalog version cross-reference; confirm same recording/session'});}
 }
 return [...new Map(leads.map(l=>[l.id+'|'+normFact733(field,l.value),l])).values()].sort((a,b)=>b.score-a.score);
}
function approvals802(text){
 const lines=String(text||'').split(/\n/).map(t=>t.trim()).filter(Boolean),out=[];
 for(let i=0;i<lines.length;i++){
  const m=lines[i].match(/^Suggestion\s+#(\d{1,12})\s+(approved|rejected)$/i);if(!m)continue;
  const d=lines[i+1]?.match(/^(.{1,180}):\s+Update\s+(.{1,80})$/i);if(!d)continue;
  const field=norm(d[2]);if(!Object.values(auditNames802).flat().includes(field)&&!['key & bpm','recording location','recorded','how it leaked','length','duration'].includes(field))continue;
  const next=lines.slice(i+2,i+4).filter(t=>!/^Suggestion #/i.test(t)).join(' ');
  const xp=next.match(/\+([\d,]+)\s*XP\b/i);
  out.push({id:m[1],approved:m[2].toLowerCase()==='approved',title:d[1],field,xp:xp?Number(xp[1].replace(/,/g,'')):null});
 }
 return [...new Map(out.map(x=>[x.id,x])).values()];
}
function approvalAccount802(){const p=scope800();if(!p)return null;return audit802.accounts[p] ||= {};}
function captureApprovals802(){
 const log=approvalAccount802();if(!log){msg('Open your own profile once before recording approval activity');return;}
 const rows=approvals802(document.body.innerText);let added=0;
 for(const row of rows){if(Object.prototype.hasOwnProperty.call(log,row.id))continue;log[row.id]={...row,observedAt:Date.now()};added++;recordLearn800('review',row.field,row.approved,'Observed native suggestion '+(row.approved?'approval':'rejection'));}
 save();msg(added?added+' new suggestion outcomes captured':'No new matching notifications. Open your own Activity panel first.');render();
}
function renderAudit802(root){
 const panel=node('div');panel.className='v6mission';const log=approvalAccount802()||{},approved=Object.values(log).filter(x=>x.approved),xp=approved.reduce((n,x)=>n+(Number.isFinite(x.xp)?x.xp:0),0);
 panel.append(node('h3','Session research & approval memory'),node('p',approved.length+' observed approvals · '+xp.toLocaleString()+' XP in captured notices'),node('small','Open your own Activity panel, then capture. Notification IDs are deduplicated; this is not a complete account history.'),button('Capture my approval activity',captureApprovals802));
 const id=idFrom(location.href),p=id&&audit802.pages[id];
 if(id){
  panel.append(button('Audit current song',()=>captureAudit802(true)),node('small','Open native Suggest edits to detect explicitly missing fields. Public version links are evidence leads, not automatic corrections.'));
  if(p){
   panel.append(node('p',p.missing.length+' explicitly missing fields · '+p.related.length+' related versions'));
   const list=p.missing.map(field=>({field,leads:auditLeads802(p,field)})).sort((a,b)=>Number(!!b.leads.length)-Number(!!a.leads.length)||a.field.localeCompare(b.field));
   for(const {field,leads} of list){
    const row=node('div');row.className='item';row.append(node('b',field));
    const values=new Set(leads.map(l=>normFact733(field,l.value)));
    if(values.size>1)row.append(node('small','Conflicting values — inspect sources before editing.'));
    for(const l of leads.slice(0,3)){row.append(node('p',l.value),link('Source: '+l.title,'/song/'+encodeURIComponent(l.id)),node('small',l.basis));if(values.size===1)row.append(button('Copy candidate',()=>copyCandidate721(l.value)));}
    if(!leads.length)row.append(node('small',field==='How it leaked'?'Inspect the exact version’s group-buy history and notes. Do not copy another version’s leak history.':'No supported value yet.'));
    panel.append(row);
   }
   for(const r of p.related)panel.append(link('Inspect '+r.title+' · '+(r.version||'version'),'/song/'+encodeURIComponent(r.id)));
  }
 }else panel.append(node('small','Open a song and its Suggest edits editor to discover session-specific opportunities.'));
 root.append(panel);
}

function tick55(){hiTick810();captureAudit802();loadLearn800();observeStats800();flushLearn800();manualTick800().catch(e=>msg(String(e.message||e)));pendingFill725().catch(e=>msg('Pending fill: '+e.message));autoWrldTick725().catch(e=>stopWrld725(String(e.message||e)));discoverOwn55();desktopTick70().catch(()=>{});healthTick60();archiveScan733().catch(e=>{scrape733.status=String(e.message||e).slice(0,120);});researchTick57().catch(e=>{research57.error=String(e.message).slice(0,120);});if(Date.now()-lastGame55>=3000){lastGame55=Date.now();try{game55=readGame55();if(location.pathname.startsWith('/games/wrldle')&&!indexData&&!indexLoading)loadIndex().catch(()=>{});}catch(e){game55={active:false,clues:[],hits:[],note:'Game layout not recognized: '+e.message};}}if(Date.now()-lastRender55>=(prefs.performance70?12000:4000)){lastRender55=Date.now();render();}}

save();syncQueue();syncFilter();render();loadCatalog().then(()=>{preparePlaylists();return refreshOther();}).catch(e=>msg('Catalog: '+e.message+' · retry Start.'));
observer=new MutationObserver(records=>{if(records.some(r=>!host.contains(r.target)))dirty=true;});observer.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['aria-label','aria-selected','aria-checked','aria-pressed']});
setTimeout(()=>{if(!state.dead&&prefs.autoResume)start();else if(!state.dead)msg('Paused by preference · click Resume to manage the queue.');},700);
timer=setInterval(()=>{if(!host.isConnected){api.stop();return;}const presenceBlocked=checkPresence601();if(location.pathname!==lastPath){lastPath=location.pathname;state.filterVerified=false;dirty=true;}if(dirty||Date.now()-lastUI>10000){dirty=false;lastUI=Date.now();syncQueue();syncFilter();if(!state.scan&&ownProfile55())recordDetail();const xp=readXp();if(xp){progress.xp=xp;save();}}syncBadges();if(mission726.phase!=='profile'&&mission726.phase!=='verify')refreshVisibleBadges724(presenceBlocked);observe();observeNative708();captureBench53();if(prefs.cardSync70){collectCardDetail54();retrieve54();}if(owner&&Date.now()-lastCapture54>(prefs.performance70?60000:15000)){lastCapture54=Date.now();collect54();save();}if(state.enabled&&Date.now()-benchRefreshAt>15*60000)refreshBench53();/* Playlist staging stays explicit. */if(catalog.length&&!other.busy&&Date.now()-other.updated>=15*60000)refreshOther();if(!presenceBlocked)missionRun726().catch(e=>msg(String(e.message||e)));tick55();if(state.enabled&&Date.now()-lastCatalogRefresh>30*60000){lastCatalogRefresh=Date.now();loadCatalog().catch(e=>msg('Catalog refresh: '+e.message));}},1500);
})();
