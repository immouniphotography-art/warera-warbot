# الجزء 1 من 4: أنشئ هذه الملفات بنفس المسار والمحتوى حرفياً دون أي تعديل

## FILE: index.html

`````html
<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>غرفة عمليات WARBOT</title>
<link href="https://fonts.googleapis.com/css2?family=Reem+Kufi:wght@600&family=Tajawal:wght@400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="css/app.css">
</head>
<body>
<header><h1>غرفة عمليات WARBOT</h1><p>قراءة وتحليل بيانات War Era فقط، دون تنفيذ أي فعل داخل اللعبة.</p></header>
<section id="who">
<form id="find" class="row"><input id="q" aria-label="اسم اللاعب أو رابط حسابه أو رابط إحالته" placeholder="اسم اللاعب، أو رابط حسابه، أو رابط الإحالة"><button class="go">اختيار اللاعب</button></form>
<p id="current" role="status"></p><div id="results" class="row"></div></section>
<nav id="tabs" role="tablist"></nav>
<main>
<div id="tools">
  <div class="row"><button class="go" id="load">جلب البيانات</button><a id="raw" target="_blank" rel="noopener">فتح رد اللعبة الخام</a></div>
  <p id="msg" role="status"></p>
</div>
<div id="out"></div>
<details id="manual"><summary>إدخال يدوي إذا فشل الاتصال</summary>
<p>اضغط «فتح رد اللعبة الخام»، انسخ كل النص الظاهر، ألصقه هنا ثم اعرضه.</p>
<textarea id="paste" aria-label="رد اللعبة"></textarea>
<div class="row"><button id="show">عرض النص الملصق</button></div></details>
</main>
<footer><a href="https://app.warera.io?referrerId=6a747510448e9e05de38defa" target="_blank" rel="noopener">سجّل في War Era عبر رابط إحالة ANNABA23</a></footer>
<script type="module" src="js/main.js"></script>
</body>
</html>
`````

## FILE: css/app.css

`````css
:root{--sea:#14283b;--land:#1e3a4f;--line:#3a5d73;--ink:#eef3ef;--mute:#a9bfca;--gold:#e8b94a;--up:#6fd08c;--down:#ff8a75}
*{box-sizing:border-box}
body{margin:0;background:var(--sea);color:var(--ink);font:16px/1.7 Tajawal,Tahoma,sans-serif;
background-image:linear-gradient(#ffffff08 1px,transparent 1px),linear-gradient(90deg,#ffffff08 1px,transparent 1px);background-size:48px 48px}
header,main,nav,section,footer{max-width:920px;margin:auto;padding:0 16px}
h1{font:600 2rem 'Reem Kufi',Tahoma,sans-serif;margin:24px 0 4px}
p{color:var(--mute);margin:4px 0 12px}
nav{display:flex;flex-wrap:wrap;gap:4px;border-bottom:2px solid var(--line)}
button,input,textarea{font:inherit;color:var(--ink);background:var(--land);border:1px solid var(--line);border-radius:4px;padding:6px 14px}
button{cursor:pointer}
nav button{border-radius:4px 4px 0 0;border-bottom:0}
nav button[aria-selected=true],.go{background:var(--gold);color:#14283b;font-weight:700}
:focus-visible{outline:3px solid var(--gold);outline-offset:2px}
main{padding-block:16px 48px}
input,textarea{width:100%}
#find input{flex:1;min-width:200px;width:auto}
footer{padding-block:16px 32px}
h2{font-size:1.2rem;margin:20px 0 6px}meter{width:100%;min-width:70px}#out{overflow-x:auto}
textarea{direction:ltr;min-height:90px}
.row{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}
table{width:100%;border-collapse:collapse}
td,th{text-align:start;padding:6px 8px;border-bottom:1px solid var(--line);vertical-align:top;overflow-wrap:break-word;word-break:normal}
td a{overflow-wrap:anywhere}
.up,.down{direction:ltr;unicode-bidi:isolate}
.up{color:var(--up)}.down{color:var(--down)}
#msg{color:var(--gold);white-space:pre-wrap}
a{color:var(--gold)}
details{margin-top:20px}
select{width:100%;margin-bottom:8px;font:inherit;padding:6px;background:var(--land);color:var(--ink);border:1px solid var(--line);border-radius:4px}
`````

## FILE: js/store.js

`````js
export const store={
  get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},
  set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
export const state={key:store.get('wb_key',''),player:store.get('wb_player',null)};
export function logError(where,what){const l=store.get('wb_log',[]);l.unshift([new Date().toLocaleString('ar-DZ'),where,what]);store.set('wb_log',l.slice(0,50))}
`````

## FILE: js/api.js

`````js
import {state} from './store.js';
const API='https://api2.warera.io/trpc/',LIMIT=4;
export const endpoint=(proc,input)=>API+proc+'?input='+encodeURIComponent(JSON.stringify(input));
let active=0;const waiting=[];
const slot=()=>new Promise(r=>{if(active<LIMIT){active++;r()}else waiting.push(r)});
const free=()=>{const n=waiting.shift();if(n)n();else active--};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
export function unwrap(j){if(Array.isArray(j))j=j[0];
  if(j?.error)throw Error(j.error.message||j.error.json?.message||'رد خطأ من اللعبة');
  const d=j?.result?.data;if(d===undefined)throw Error('شكل الرد غير متوقع، ربما تغير بعد تحديث اللعبة');return d}
const get=(proc,input)=>fetch(endpoint(proc,input),{headers:state.key?{'X-API-Key':state.key}:{},signal:AbortSignal.timeout(20000)});
export async function call(proc,input){await slot();
  try{let r=await get(proc,input);if(r.status===429){await sleep(2000);r=await get(proc,input)}
    const j=await r.json().catch(()=>{throw Error('رد غير مقروء (HTTP '+r.status+')')});
    if(!r.ok&&!j.error&&!j[0]?.error)throw Error('HTTP '+r.status);return unwrap(j)}
  finally{free()}}
export const explain=e=>e instanceof TypeError?'تعذر الاتصال. قد يكون المتصفح منع الطلب (CORS) أو الإنترنت مقطوع.':e.message;
`````

## FILE: js/ui.js

`````js
export const $=id=>document.getElementById(id);
export const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
export const h2=t=>el('h2',t);
export const num=(v,d=2)=>typeof v==='number'&&isFinite(v)?v.toLocaleString('en',{maximumFractionDigits:d}):'غير متوفر';
export function table(rows,head){const t=el('table');if(head){const r=t.insertRow();head.forEach(h=>r.append(el('th',h)))}
  rows.forEach(cells=>{const r=t.insertRow();cells.forEach(c=>{const d=r.insertCell();c instanceof Node?d.append(c):d.textContent=c})});return t}
export function flat(v,p='',rows=[]){if(v&&typeof v==='object'){for(const[k,x]of Object.entries(v))flat(x,p?p+' › '+k:k,rows)}else rows.push([p,String(v)]);return rows}
export function link(href,text){const a=el('a',text||href);a.href=href;a.target='_blank';a.rel='noopener';return a}
export const scalar=v=>v===null||['string','number','boolean'].includes(typeof v);
export const toList=d=>Array.isArray(d)?d:d&&typeof d==='object'?(['items','countries','events','results'].map(k=>d[k]).find(Array.isArray)||Object.values(d).filter(x=>x&&typeof x==='object')):[];
export const cap=(rows,n=400)=>rows.length>n?rows.slice(0,n):rows;
export function listTable(items,max=60){const cols=[],pri=['name','username','title','type','code'];
  items.slice(0,30).forEach(o=>Object.entries(o||{}).forEach(([k,v])=>{if(scalar(v)&&!cols.includes(k)&&cols.length<7)cols.push(k)}));
  cols.sort((a,b)=>(pri.indexOf(a)<0?9:pri.indexOf(a))-(pri.indexOf(b)<0?9:pri.indexOf(b)));
  return table(items.slice(0,max).map(o=>cols.map(k=>o?.[k]===undefined?'':String(o[k]))),cols)}
export function filterable(t){const i=el('input');i.placeholder='بحث داخل الجدول';i.setAttribute('aria-label','بحث داخل الجدول');
  i.oninput=()=>{const q=i.value.trim().toLowerCase();[...t.rows].forEach((r,n)=>{if(n)r.hidden=!!q&&!r.textContent.toLowerCase().includes(q)})};
  const w=el('div');w.append(i,t);return w}
`````

## FILE: js/main.js

`````js
import {$,el} from './ui.js';
import {call,explain,endpoint,unwrap} from './api.js';
import {store,state,logError} from './store.js';
import {rawTabs} from './tabs/raw.js';
import overview from './tabs/overview.js';
import worldmap from './tabs/map.js';
import guide from './tabs/guide.js';
import countries from './tabs/countries.js';
import events from './tabs/events.js';
import explore from './tabs/explore.js';
import advise from './tabs/advise.js';
import craft from './tabs/craft.js';
import spread from './tabs/spread.js';
import {links,log,key} from './tabs/settings.js';

const TABS=[overview,worldmap,guide,countries,events,explore,advise,craft,spread,...rawTabs,links,log,key];
let tab=overview;
const ID=/^[a-f0-9]{24}$/i;

function showCurrent(){$('current').textContent=state.player?'اللاعب المختار: '+(state.player.name||state.player.id):'اختر لاعباً لعرض حسابه ودولته ووحدته. باقي الأقسام متاحة دون اختيار.'}
const toPlayer=u=>({id:u._id||u.id,name:u.username,country:u.country,mu:u.mu});
function choose(u){state.player=toPlayer(u);store.set('wb_player',state.player);$('results').replaceChildren();showCurrent();open(advise)}
function idFrom(q){if(ID.test(q))return q;return q.match(/(?:referrerId=|\/user\/)([a-f0-9]{24})(?![a-f0-9])/i)?.[1]}
let searchNo=0;
async function find(q){const no=++searchNo,say=m=>$('current').textContent=m;$('results').replaceChildren();say('جار البحث…');
 try{const id=idFrom(q);if(id){const u=await call('user.getUserLite',{userId:id});if(no===searchNo)choose(u);return}
  if(/:\/\/|warera\.io/i.test(q))throw Error('الرابط لا يحتوي على معرف لاعب. استعمل رابط الحساب أو رابط الإحالة.');
  if(q.length<2)throw Error('اكتب حرفين على الأقل.');
  const ids=(await call('search.searchAnything',{searchText:q}))?.userIds;
  if(!Array.isArray(ids))throw Error('شكل نتيجة البحث غير متوقع. استعمل رابط الحساب أو رابط الإحالة.');
  const done=await Promise.allSettled(ids.slice(0,8).map(x=>call('user.getUserLite',{userId:x})));
  if(no!==searchNo)return;
  const users=done.filter(x=>x.status==='fulfilled').map(x=>x.value);
  if(!users.length)throw ids.length?done[0].reason:Error('لا يوجد لاعب بهذا الاسم.');
  const exact=users.find(u=>u.username?.toLowerCase()===q.toLowerCase());
  if(exact){choose(exact);return}
  say('اختر اللاعب:');users.forEach(u=>{const b=el('button',u.username||u._id);b.type='button';b.onclick=()=>choose(u);$('results').append(b)})}
 catch(e){if(no!==searchNo)return;const m=explain(e);say(m);logError('البحث عن لاعب',m+' | '+q)}}

function runButton(t,out){const b=el('button','تشغيل التحليل','go'),st=el('p'),res=el('div');st.setAttribute('role','status');
 b.onclick=async()=>{const who=state.player;b.disabled=true;st.textContent='جار التحليل…';res.replaceChildren();
  try{const r=await t.run();if(tab===t&&who===state.player){res.append(r);st.textContent='تم التحليل '+new Date().toLocaleTimeString('ar-DZ')}}
  catch(e){const m=explain(e);if(tab===t)st.textContent=m;logError(t.title,m)}finally{b.disabled=false}};
 out.append(b,st,res)}

function rawView(t,out){const inp=t.input();
 $('tools').hidden=$('manual').hidden=!inp;
 if(!inp){out.append(el('p',state.player?'لم يظهر في بيانات هذا اللاعب معرف لهذا القسم.':'اختر لاعباً أولاً من الخانة في الأعلى.'));return}
 $('raw').href=endpoint(t.proc,inp);out.append(el('p','اضغط «جلب البيانات» لعرض هذا القسم.'));
 $('load').onclick=async()=>{const who=state.player;$('msg').textContent='جار الجلب…';$('load').disabled=true;
  try{const d=await call(t.proc,t.input());if(tab===t&&who===state.player){show(t,d);$('msg').textContent='تم التحديث '+new Date().toLocaleTimeString('ar-DZ')}}
  catch(e){const m=explain(e);logError(t.title,m);if(tab===t){$('msg').textContent=m;$('manual').open=true}}
  finally{$('load').disabled=false}}}
import {table,flat} from './ui.js';
function show(t,data){const out=$('out');out.replaceChildren();if(t.render)t.render(data,out);else out.append(table(flat(data)))}

function open(t){tab=t;[...$('tabs').children].forEach(b=>b.setAttribute('aria-selected',b.dataset.t===t.id));
 const out=$('out');out.replaceChildren();$('msg').textContent='';$('paste').value='';$('tools').hidden=$('manual').hidden=true;
 if(t.view)out.append(t.view(()=>open(t)));
 else if(t.proc)rawView(t,out);
 else if(t.needsPlayer&&!state.player)out.append(el('p','اختر لاعباً أولاً من الخانة في الأعلى.'));
 else runButton(t,out)}

TABS.forEach(t=>{const b=el('button',t.title);b.dataset.t=t.id;b.setAttribute('role','tab');b.onclick=()=>open(t);$('tabs').append(b)});
$('show').onclick=()=>{try{show(tab,unwrap(JSON.parse($('paste').value)));$('msg').textContent='عُرض النص الملصق.'}
 catch(e){const m=e instanceof SyntaxError?'النص ليس JSON كاملاً. انسخ الصفحة كلها.':e.message;$('msg').textContent=m;logError(tab.title,m)}};
$('find').onsubmit=e=>{e.preventDefault();const q=$('q').value.trim();if(q)find(q)};
showCurrent();open(overview);
`````

## FILE: .github/workflows/pages.yml

`````yaml
name: اختبار ونشر

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - name: فحص صياغة JavaScript
        run: |
          for f in $(find js -name '*.js'); do node --input-type=module --check < "$f" || exit 1; done
      - run: npm install
      - run: npx playwright install --with-deps chromium
      - name: اختبار الدخان
        run: npm test

  deploy:
    needs: check
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - uses: actions/checkout@v4
      - name: تجهيز الملفات المنشورة
        run: |
          mkdir _site
          cp -r index.html css js .nojekyll _site/
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: _site
      - id: deployment
        uses: actions/deploy-pages@v4
`````

## FILE: .gitignore

`````
node_modules/
_site/
`````
