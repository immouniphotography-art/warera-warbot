# مشروع WARBOT كاملاً في ملف واحد
كل ملف تحت عنوان `FILE: <المسار>` ثم محتواه داخل كتلة كود. أنشئ كل ملف بنفس المسار والمحتوى بالضبط، وأنشئ ملفاً فارغاً اسمه `.nojekyll` في الجذر.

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

## FILE: ARCHITECTURE.md

`````markdown
# هندسة مشروع WARBOT (مرجع لبناء الواجهة على GitHub)

## 1. الهدف
موقع ثابت يساعد أي لاعب في War Era على فهم اللعبة وتحليل حسابه. **قراءة وتحليل فقط، ولا ينفذ أي فعل داخل اللعبة.** يعمل من متصفح اللاعب دون خادم.

## 2. القيود (لا تُخالَف)
- لا أفعال داخل اللعبة (عمل، قتال، شراء، بيع). فقط الإجراءات الموثقة، عدا `user.getUserSkills` فهو غير موثق.
- لا مفاتيح أو أسرار في المستودع. مفتاح API اختياري ويُحفظ في `localStorage` للاعب فقط، ويُرسل إلى `api2.warera.io` وحده.
- لا إطار عمل ثقيل ولا خطوة بناء. HTML وCSS وJavaScript نقي، مع وحدات ES.
- الواجهة عربية من اليمين لليسار (`dir="rtl"`)، وتعمل على الهاتف.
- كل نص يأتي من اللعبة يُعرض بـ `textContent` لا `innerHTML` (منع XSS).
- حد الطلبات: 100 في الدقيقة دون مفتاح، 500 بمفتاح. حد التوازي 4 طلبات.

## 3. بنية المستودع
```
/
├─ index.html          نقطة الدخول، تحمّل css/app.css و js/main.js
├─ .nojekyll
├─ README.md
├─ ARCHITECTURE.md
├─ css/app.css         الألوان (متغيرات :root) والجداول والتبويبات
└─ js/
   ├─ main.js          التبويبات وحالة اللاعب
   ├─ api.js           call() وunwrap() وحد المعدل
   ├─ store.js         localStorage آمن (try/catch)
   ├─ ui.js            el() وtable() وflat() وfilterable() وlistTable()
   └─ tabs/
      ├─ overview.js   ملخص اللعبة
      ├─ guide.js      دليل الموارد من gameConfig
      ├─ countries.js  الدول
      ├─ events.js     الأحداث
      ├─ map.js        الخريطة
      ├─ explore.js    مستكشف الإجراءات
      ├─ advise.js     تحليل الحساب
      ├─ craft.js      ربح الإنتاج
      ├─ spread.js     فروق السوق
      └─ settings.js   المفتاح وسجل الأخطاء
```
كل تبويب ملف يصدّر `{ id, title, needsPlayer, run() }` ويعيد عنصر DOM.

## 4. طبقة API (`api.js`)
- العنوان: `https://api2.warera.io/trpc/<الإجراء>?input=<JSON مرمَّز>`
- الرد الناجح: `result.data`. الخطأ في `error.message` أو `error.json.message`.
- الترويسة `X-API-Key` تُرسل فقط إن وُجد مفتاح.
- مهلة 20 ثانية بـ `AbortSignal.timeout`.
- طابور طلبات: 4 متوازية كحد أقصى، مع إعادة محاولة واحدة عند HTTP 429 بعد ثانيتين.
- كل فشل يُسجَّل في `wb_log` (آخر 50) ويُعرض للاعب برسالة عربية واضحة.
- `TypeError` من `fetch` يعني غالباً CORS أو انقطاع الإنترنت.

## 5. الحالة والتخزين (`store.js`)
مفاتيح `localStorage`: `wb_key` المفتاح، `wb_player` اللاعب المختار `{id,name,country,mu}`، `wb_prices` آخر أسعار، `wb_log` سجل الأخطاء. كل قراءة وكتابة داخل `try/catch`، والصفحة تعمل بدونه.

## 6. تدفق البيانات
1. اللاعب يكتب اسمه أو رابط حسابه أو رابط الإحالة. المعرّف هو 24 خانة hex.
2. بالاسم: `search.searchAnything` ثم `user.getUserLite` لكل معرّف (حتى 8).
3. يُحفظ `player` وتُفتح التبويبات التي تحتاجه.
4. التبويبات التي لا تحتاج لاعباً (السوق، الدول، الخريطة، الدليل) تعمل مباشرة.

## 7. الخريطة
- `d3@7.9.0` من cdn.jsdelivr.net، وحدود الدول من `johan/world.geo.json` (GeoJSON).
- مطابقة دول اللعبة بالاسم بعد التطبيع (حروف صغيرة، دون رموز) مع جدول مرادفات.
- تلوين حسب أي حقل رقمي في `country.getAllCountries`، وتمييز دولة اللاعب.
- `region.getRegionsObject`: ارسم نقطة لكل منطقة لها إحداثيات. إن لم توجد، اعرض أسماء الحقول للتشخيص.
- تحسين لاحق: حدود مناطق اللعبة الفعلية إن توفر مصدر موثق.

## 8. إن حجبت الواجهة طلبات github.io (CORS)
لا يُحل من الصفحة. الخيارات بالترتيب:
1. وضع «الإدخال اليدوي»: اللاعب يفتح الرد الخام، ينسخه، ويلصقه في الصفحة.
2. وسيط صغير (Cloudflare Worker) يمرّر الطلبات للقراءة فقط ويضيف ترويسة `Access-Control-Allow-Origin`. يُسمح فيه بإجراءات موثقة محددة فقط، ويُحدَّد معدل لكل IP.
3. بوت Telegram (`warbot.py`) على خادم خاص.

## 9. الجودة
- لا بيانات وهمية في الإنتاج. أي حقل غير موجود يظهر «غير متوفر».
- الوصول: `lang="ar"`، `aria-label` للحقول، `role="status"` للرسائل، تركيز مرئي، تباين كافٍ.
- اختبار: Playwright مع اعتراض `api2.warera.io` وردود وهمية لكل تبويب، والتحقق من عدم وجود `pageerror`.
- GitHub Actions: فحص صياغة JS (`node --check`) ثم نشر Pages.

## 10. معايير القبول
- يفتح الموقع على Pages دون خطأ في Console.
- اختيار لاعب بالاسم ورابط الإحالة يعملان.
- كل تبويب يعرض بيانات أو رسالة خطأ عربية مفهومة، ولا يتعطل.
- لا مفتاح ولا معرّف شخصي مكتوب في الملفات.
- مرور 4 طلبات متوازية كحد أقصى.

## 11. نص جاهز لتسلّمه لـ Copilot
> ابنِ موقعاً ثابتاً بالعربية (RTL) على GitHub Pages حسب ARCHITECTURE.md: وحدات ES بلا إطار عمل، طبقة API مع طابور وإعادة محاولة، تبويبات منفصلة، خريطة d3. قراءة فقط، ولا تضع أي مفتاح في الكود. ابدأ بـ api.js وui.js ثم تبويب overview وأضف اختباراً بـ Playwright لكل تبويب.
`````

## FILE: README.md

`````markdown
# غرفة عمليات WARBOT

لوحة قراءة وتحليل لبيانات War Era. لا تنفذ أي فعل داخل اللعبة. ملف واحد `index.html` بلا خادم ولا تثبيت.

## النشر على GitHub Pages
1. ارفع كل ملفات المشروع إلى جذر المستودع على الفرع `main`.
2. من Settings ثم Pages: اجعل Source هو **GitHub Actions**.
3. كل push إلى `main` يشغّل فحص الصياغة واختبار الدخان، ثم ينشر الموقع إن نجحا.

## الاختبار محلياً
`npm install` ثم `npx playwright install chromium` ثم `npm test`.

## تغطية الواجهة
تغطي الأقسام معظم الإجراءات الموثقة: اللاعب والدولة والوحدة والسوق والمعارك (مع البيانات الحية) والوحدات والشركات والمزادات والمقالات والحكومة والمواطنين والتجهيزات. وما لم يُخصص له قسم يفتحه «مستكشف البيانات».

## ملاحظات
- كل لاعب يتصل بواجهة War Era من متصفحه، فيبقى حد الطلبات لكل لاعب لا للموقع كله.
- مفتاح API اختياري ويُحفظ في متصفح اللاعب فقط. لا تضعه داخل الملف.
- الخريطة تحمّل d3 وحدود الدول من cdn.jsdelivr.net، فتحتاج اتصالاً بالإنترنت.
- الأقسام تستعمل الإجراءات الموثقة، عدا `user.getUserSkills` فغير موثق رسمياً.
- راجع شروط اللعبة قبل نشر الموقع علناً.
`````

## FILE: js/tabs/advise.js

`````js
import {el,h2,num,table} from '../ui.js';
import {call} from '../api.js';
import {state} from '../store.js';
const NAMES={health:'الصحة',hunger:'الجوع',energy:'الطاقة',entrepreneurship:'ريادة الأعمال',production:'الإنتاج',stamina:'التحمل',attack:'الهجوم',precision:'الدقة',criticalChance:'فرصة الضربة الحرجة',criticalDamages:'ضرر الضربة الحرجة',armor:'الدرع',dodge:'المراوغة'};
export default {id:'advise',title:'تحليل الحساب',needsPlayer:true,async run(){
 const id=state.player.id,[u,s]=await Promise.all([call('user.getUserLite',{userId:id}),call('user.getUserSkills',{userId:id})]);
 const skills=s?.skills||s,lv=s?.leveling||u?.leveling,box=el('div'),tips=[];
 if(!skills?.health)throw Error('شكل بيانات المهارات غير متوقع، ربما تغير بعد تحديث اللعبة');
 box.append(h2((u.username||'')+'، المستوى '+(lv?.level??'؟')));
 if(lv?.availableSkillPoints>0)tips.push('لديك '+lv.availableSkillPoints+' نقاط مهارة غير موزعة.');
 if(lv?.dailyXpLeft>0)tips.push('بقي لك اليوم '+num(lv.dailyXpLeft,0)+' من حد الخبرة اليومي.');
 const bars=['health','hunger','energy','entrepreneurship','production','stamina'].filter(k=>typeof skills[k]?.currentBarValue==='number').map(k=>{
  const b=skills[k],left=b.total-b.currentBarValue,hrs=b.hourlyBarRegen>0?left/b.hourlyBarRegen:null;
  if(b.total>0&&left<=0)tips.push(NAMES[k]+': الشريط ممتلئ، استعمله حتى لا يضيع التجدد.');
  else if(hrs!==null&&hrs<=2)tips.push(NAMES[k]+': يمتلئ خلال نحو '+num(hrs,1)+' ساعة.');
  const m=el('meter');m.max=b.total||1;m.value=b.currentBarValue;m.setAttribute('aria-label',NAMES[k]);
  return[NAMES[k],m,num(b.currentBarValue,1)+' من '+num(b.total,0),left<=0?'ممتلئ':hrs===null?'غير متوفر':num(hrs,1)+' ساعة']});
 if(skills.attack?.ammoPercent===0)tips.push('مكافأة الذخيرة 0%. تأكد من تجهيز الذخيرة قبل القتال.');
 box.append(h2('ماذا تفعل الآن'));
 if(tips.length){const l=el('ul');tips.forEach(x=>l.append(el('li',x)));box.append(l)}else box.append(el('p','لا تنبيهات حالياً.'));
 box.append(h2('الأشرطة'),table(bars,['','','الحالي','يمتلئ بعد']),h2('مهارات القتال'),
  table(['attack','precision','criticalChance','criticalDamages','armor','dodge'].filter(k=>skills[k]).map(k=>[NAMES[k],skills[k].level,num(skills[k].total)]),['المهارة','المستوى','القيمة']));
 return box}};
`````

## FILE: js/tabs/countries.js

`````js
import {el,toList,listTable,filterable} from '../ui.js';
import {call} from '../api.js';
export default {id:'countries',title:'الدول',async run(){
 const l=toList(await call('country.getAllCountries',{}));
 if(!l.length)throw Error('قائمة الدول فارغة أو بشكل غير متوقع');
 const box=el('div');box.append(el('p','عدد الدول: '+l.length),filterable(listTable(l,300)));return box}};
`````

## FILE: js/tabs/craft.js

`````js
import {el,num,table} from '../ui.js';
import {call} from '../api.js';
export default {id:'craft',title:'ربح الإنتاج',async run(){
 const[cfg,prices]=await Promise.all([call('gameConfig.getGameConfig',{}),call('itemTrading.getPrices',{})]);
 if(!cfg?.items)throw Error('وصفات الإنتاج غير موجودة في رد اللعبة');
 const rows=Object.entries(cfg.items).map(([code,it])=>{const pp=it.productionPoints,needs=Object.entries(it.productionNeeds||{});
  if(!(pp>0)||typeof prices[code]!=='number'||needs.some(([n])=>typeof prices[n]!=='number'))return null;
  const cost=needs.reduce((a,[n,q])=>a+prices[n]*q,0);
  return{code,price:prices[code],cost,pp,per:(prices[code]-cost)/pp,needs:needs.map(([n,q])=>q+' '+n).join('، ')||'لا شيء'}}).filter(Boolean).sort((a,b)=>b.per-a.per);
 if(!rows.length)throw Error('لم أجد مورداً له وصفة وسعر');
 const box=el('div');box.append(el('p','مرتبة حسب الربح لكل نقطة إنتاج: (سعر البيع − كلفة المواد) ÷ نقاط الإنتاج. لا تشمل الضرائب والأجور ومكافآت المنطقة.'),
  table(rows.map(r=>[r.code,num(r.per,4),num(r.price,3),num(r.cost,3),r.pp,r.needs]),['المورد','الربح لكل نقطة','السعر','كلفة المواد','النقاط','المواد']));return box}};
`````

## FILE: js/tabs/events.js

`````js
import {el,toList,listTable,filterable} from '../ui.js';
import {call} from '../api.js';
export default {id:'events',title:'الأحداث',async run(){
 const l=toList(await call('event.getEventsPaginated',{limit:30}));
 if(!l.length)throw Error('لا أحداث في الرد');
 const box=el('div');box.append(filterable(listTable(l,30)));return box}};
`````

## FILE: js/tabs/explore.js

`````js
import {el,table,flat,cap,filterable} from '../ui.js';
import {call,explain} from '../api.js';
import {logError} from '../store.js';
const SAMPLES=[['gameConfig.getDates','{}'],['gameConfig.getGameConfig','{}'],['itemTrading.getPrices','{}'],['country.getAllCountries','{}'],['country.getCountryById','{"countryId":""}'],['government.getByCountryId','{"countryId":""}'],['battle.getBattles','{"isActive":true,"limit":10}'],['battle.getById','{"battleId":""}'],['battle.getLiveBattleData','{"battleId":""}'],['round.getById','{"roundId":""}'],['round.getLastHits','{"roundId":""}'],['mu.getById','{"muId":""}'],['mu.getManyPaginated','{"limit":10}'],['user.getUserLite','{"userId":""}'],['user.getUserById','{"userId":""}'],['user.getUsersByCountry','{"countryId":"","limit":10}'],['region.getById','{"regionId":""}'],['region.getRegionsObject','{}'],['tradingOrder.getTopOrders','{"itemCode":"grain"}'],['company.getCompanies','{"limit":10}'],['company.getById','{"companyId":""}'],['article.getArticlesPaginated','{"limit":10}'],['event.getEventsPaginated','{"limit":10}'],['ranking.getRanking','{}'],['mercenaryContractAuction.getPaginatedAuctions','{"limit":10}'],['search.searchAnything','{"searchText":""}']];
export default {id:'explore',title:'مستكشف البيانات',view(){
 const box=el('div'),sel=el('select'),inp=el('textarea'),go=el('button','تشغيل','go'),st=el('p'),res=el('div');
 sel.setAttribute('aria-label','الإجراء');inp.setAttribute('aria-label','المدخلات JSON');st.setAttribute('role','status');
 SAMPLES.forEach(([n])=>sel.append(el('option',n)));
 const fill=()=>{inp.value=SAMPLES[sel.selectedIndex][1]};sel.onchange=fill;fill();
 box.append(el('p','اختر إجراءً موثقاً وعدّل مدخلاته. مفاتيح المعرفات الفارغة تحتاج تعبئتها. أسماء المدخلات قد تختلف، وأي خطأ يعرض رسالة اللعبة نفسها.'),sel,inp,el('div',undefined,'row'),go,st,res);
 go.onclick=async()=>{let input;try{input=JSON.parse(inp.value||'{}')}catch{st.textContent='المدخلات ليست JSON صحيحاً.';return}
  const name=sel.value;go.disabled=true;st.textContent='جار الجلب…';res.replaceChildren();
  try{const rows=flat(await call(name,input));res.append(filterable(table(cap(rows),['الحقل','القيمة'])));
   st.textContent='تم: '+rows.length+' سطر'+(rows.length>400?' (عُرض أول 400)':'')}
  catch(e){const m=explain(e);st.textContent=m;logError('المستكشف '+name,m)}finally{go.disabled=false}};
 return box}};
`````

## FILE: js/tabs/guide.js

`````js
import {el,h2,table,flat,cap,filterable} from '../ui.js';
import {call} from '../api.js';
export default {id:'guide',title:'دليل الموارد',async run(){
 const cfg=await call('gameConfig.getGameConfig',{}),box=el('div');
 if(!cfg||typeof cfg!=='object')throw Error('إعدادات اللعبة غير متوقعة');
 box.append(el('p','هذه إعدادات اللعبة الثابتة كما ترسلها الواجهة. الجدول الأول للموارد، وتحته كل أقسام الإعدادات الأخرى.'));
 const items=Object.entries(cfg.items||{});
 if(items.length)box.append(h2('الموارد ('+items.length+')'),filterable(table(items.map(([c,it])=>[c,it?.productionPoints??'',Object.entries(it?.productionNeeds||{}).map(([n,q])=>q+' '+n).join('، ')||'لا شيء']),['المورد','نقاط الإنتاج','المواد المطلوبة'])));
 Object.entries(cfg).filter(([k])=>k!=='items').forEach(([k,v])=>{const d=el('details');d.append(el('summary',k));
  const rows=flat(v,'',[]);d.append(filterable(table(cap(rows),['الحقل','القيمة'])));if(rows.length>400)d.append(el('p','عُرض أول 400 سطر من '+rows.length+'.'));box.append(d)});
 return box}};
`````

## FILE: js/tabs/map.js

`````js
import {el,num,toList} from '../ui.js';
import {call} from '../api.js';
import {state} from '../store.js';
const loadScript=src=>new Promise((ok,no)=>{const e=document.createElement('script');e.src=src;e.onload=ok;e.onerror=()=>no(Error('تعذر تحميل مكتبة الخريطة. تحقق من الإنترنت.'));document.head.append(e)});
const norm=x=>String(x).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9]/g,'');
const ALIAS={unitedstates:'United States of America',usa:'United States of America',czechia:'Czech Republic',northmacedonia:'Macedonia',serbia:'Republic of Serbia',tanzania:'United Republic of Tanzania',drcongo:'Democratic Republic of the Congo',congodr:'Democratic Republic of the Congo',congo:'Republic of the Congo',cotedivoire:'Ivory Coast',eswatini:'Swaziland',guineabissau:'Guinea Bissau',bahamas:'The Bahamas',timorleste:'East Timor'};
const pt=r=>{const c=[r.center,r.centroid,r.coordinates,r.position,r.location,r].find(x=>x&&typeof x==='object');if(!c)return null;
 const a=Array.isArray(c)&&c.length===2&&c.every(Number.isFinite)?c:[c.lng??c.lon??c.longitude,c.lat??c.latitude];
 return a.length===2&&a.every(Number.isFinite)&&Math.abs(a[1])<=90&&Math.abs(a[0])<=180?a:null};
export default {id:'worldmap',title:'الخريطة',async run(){
 const geoP=(async()=>{if(!window.d3)await loadScript('https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js');
  const r=await fetch('https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries.geo.json');if(!r.ok)throw Error('تعذر تحميل حدود الدول (HTTP '+r.status+')');return r.json()})();
 const [raw,geo,regRes]=await Promise.all([call('country.getAllCountries',{}),geoP,call('region.getRegionsObject',{}).catch(()=>null)]),list=toList(raw);
 if(!list.length)throw Error('قائمة الدول فارغة أو بشكل غير متوقع');
 const d3=window.d3,nameOf=c=>c.name||c.countryName||'',byGeo=new Map(),matched=new Set(),mine=state.player?.country;
 const geoNames=new Map(geo.features.map(f=>[norm(f.properties.name),f]));
 list.forEach(c=>{const n=nameOf(c);if(!n)return;const f=geoNames.get(norm(ALIAS[norm(n)]||n));if(f){byGeo.set(f,c);matched.add(c)}});
 const nums=[];list.slice(0,40).forEach(o=>Object.entries(o).forEach(([k,v])=>{if(typeof v==='number'&&isFinite(v)&&!nums.includes(k))nums.push(k)}));
 const box=el('div'),sel=el('select'),note=el('p'),W=960,H=500;
 sel.setAttribute('aria-label','لون الدول حسب');sel.append(el('option','بدون تلوين'));nums.forEach(k=>sel.append(el('option',k)));
 const svg=d3.create('svg').attr('viewBox','0 0 '+W+' '+H).attr('role','img').attr('aria-label','خريطة الدول').style('width','100%').style('height','auto').style('background','#0f2030').style('border-radius','6px');
 const g=svg.append('g'),proj=d3.geoNaturalEarth1().fitSize([W,H],geo),path=d3.geoPath(proj);
 const paths=g.selectAll('path').data(geo.features).join('path').attr('d',path).attr('stroke','#3a5d73').attr('stroke-width',.6).attr('vector-effect','non-scaling-stroke');
 paths.append('title');
 const isMine=f=>{const c=byGeo.get(f);return !!(c&&mine&&(c._id||c.id)===mine)};
 function paint(){const k=sel.value,vals=[...byGeo.values()].map(c=>c[k]).filter(v=>typeof v==='number');
  const sc=k&&vals.length?d3.scaleSequential(d3.interpolateRgb('#2a4b61','#e8b94a')).domain(d3.extent(vals)):null;
  paths.attr('fill',f=>{const c=byGeo.get(f);if(!c)return '#16293a';return sc&&typeof c[k]==='number'?sc(c[k]):'#3a5d73'})
   .attr('stroke',f=>isMine(f)?'#fff':'#3a5d73').attr('stroke-width',f=>isMine(f)?2:.6);
  paths.select('title').text(f=>{const c=byGeo.get(f);return c?nameOf(c)+(k&&c[k]!==undefined?' — '+k+': '+num(c[k],2):''):f.properties.name+' (غير مطابقة)'});
  note.textContent=sc?k+': من '+num(sc.domain()[0],2)+' (أغمق) إلى '+num(sc.domain()[1],2)+' (أصفر)':''}
 sel.onchange=paint;paint();
 const regs=toList(regRes),dots=regs.map(r=>({r,a:pt(r)})).filter(x=>x.a);
 g.append('g').selectAll('circle').data(dots).join('circle').attr('cx',d=>proj(d.a)[0]).attr('cy',d=>proj(d.a)[1]).attr('r',2.2).attr('fill','#e8b94a').attr('stroke','#14283b').attr('stroke-width',.4)
  .append('title').text(d=>d.r.name||d.r._id||'منطقة');
 svg.call(d3.zoom().scaleExtent([1,8]).on('zoom',e=>g.attr('transform',e.transform)));
 box.append(el('p','الحدود هنا حدود العالم الحقيقي مطابقة بالاسم مع دول اللعبة. الدول المقسمة أو المسماة بشكل مختلف في اللعبة قد لا تظهر. استعمل العجلة للتكبير والسحب للتحريك.'),sel,svg.node(),note);
 const regNote=!regRes?'تعذر جلب المناطق.':dots.length?'مناطق بإحداثيات مرسومة: '+dots.length+' من '+regs.length+'.':'بيانات المناطق ('+regs.length+') لا تحمل إحداثيات معروفة. الحقول: '+Object.keys(regs[0]||{}).slice(0,15).join('، ');
 const miss=list.filter(c=>!matched.has(c)).map(nameOf).filter(Boolean);
 box.append(el('p',regNote),el('p','دول اللعبة المطابقة: '+matched.size+' من '+list.length+(miss.length?'. غير مطابقة: '+miss.join('، '):'')));
 return box}};
`````

## FILE: js/tabs/overview.js

`````js
import {el,h2,num,table,flat,toList,cap} from '../ui.js';
import {call} from '../api.js';
export default {id:'overview',title:'نظرة على اللعبة',async run(){
 const jobs=[['gameConfig.getDates',{}],['country.getAllCountries',{}],['itemTrading.getPrices',{}]];
 const r=await Promise.allSettled(jobs.map(([n,i])=>call(n,i)));
 if(r.every(x=>x.status==='rejected'))throw r[0].reason;
 const ok=i=>r[i].status==='fulfilled'?r[i].value:null,box=el('div');
 const prices=Object.entries(ok(2)||{}).filter(([,v])=>typeof v==='number').sort((a,b)=>a[1]-b[1]);
 const rows=[['عدد الدول',ok(1)?toList(ok(1)).length:'غير متوفر'],['موارد لها سعر في السوق',ok(2)?prices.length:'غير متوفر']];
 if(prices.length)rows.push(['أرخص مورد',prices[0][0]+' ('+num(prices[0][1],3)+')'],['أغلى مورد',prices.at(-1)[0]+' ('+num(prices.at(-1)[1],3)+')']);
 box.append(h2('ملخص اللعبة الآن'),table(rows,['البند','القيمة']));
 if(ok(0))box.append(h2('مواعيد اللعبة'),table(cap(flat(ok(0))),['البند','القيمة']));
 if(r.some(x=>x.status==='rejected'))box.append(el('p','تعذر جلب جزء من البيانات، راجع سجل الأخطاء.'));
 box.append(h2('من أين تبدأ لتفهم اللعبة'));const l=el('ul');
 ['دليل الموارد: ماذا يُنتج وبأي مواد وكم نقطة إنتاج.','ربح الإنتاج: أي مورد يستحق الإنتاج الآن حسب أسعار السوق.','فروق السوق: أين يختلف سعر الشراء عن البيع.','الدول والأحداث: من يتحارب ومن يتغير.','الخريطة: الدول ملونة حسب أي رقم تختاره من بياناتها.','تحليل الحساب: يحتاج اختيار لاعب من الخانة في الأعلى.','مستكشف البيانات: افتح أي إجراء موثق في الواجهة وانظر بياناته الخام.'].forEach(x=>l.append(el('li',x)));
 box.append(l);return box}};
`````

## FILE: js/tabs/raw.js

`````js
import {el,table,flat,link,toList,listTable,filterable,cap} from '../ui.js';
import {call,explain} from '../api.js';
import {store,state} from '../store.js';
const G='https://app.warera.io';
const p=()=>state.player;
export const rawTabs=[
 {id:'me',title:'اللاعب',proc:'user.getUserLite',input:()=>p()&&{userId:p().id}},
 {id:'country',title:'دولته',proc:'country.getCountryById',input:()=>p()?.country&&{countryId:p().country}},
 {id:'mu',title:'وحدته',proc:'mu.getById',input:()=>p()?.mu&&{muId:p().mu}},
 {id:'market',title:'السوق',proc:'itemTrading.getPrices',input:()=>({}),render(data,out){
   const prices=Object.entries(data||{}).filter(([,v])=>typeof v==='number');
   if(!prices.length)throw Error('لا توجد أسعار رقمية في الرد');
   const old=store.get('wb_prices',{});
   const rows=prices.sort().map(([k,v])=>{const b=old[k],pc=b?(v-b)/b*100:null;
     const change=el('span',pc===null?'أول فحص':(pc>0?'+':'')+pc.toFixed(1)+'%',pc>0?'up':pc<0?'down':'');
     const tip=pc===null||Math.abs(pc)<5?'':pc>0?'ارتفع: فكر في البيع':'انخفض: فرصة شراء محتملة';return[k,v,change,tip]});
   store.set('wb_prices',Object.fromEntries(prices));
   out.append(table(rows,['المورد','السعر','التغير منذ آخر فحص','ملاحظة']),el('p','الملاحظة مبنية على فرق السعر فقط.'))}},
 {id:'battles',title:'المعارك',proc:'battle.getBattles',input:()=>({isActive:true,limit:10}),render(data,out){
   const items=Array.isArray(data)?data:data?.items;
   if(!items)throw Error('قائمة المعارك غير موجودة في الرد');
   if(!items.length){out.append(el('p','لا توجد معارك في الرد.'));return}
   items.forEach(b=>{const id=b._id||b.id,d=el('details'),live=el('div'),btn=el('button','جلب البيانات الحية للمعركة'),st=el('p');
     st.setAttribute('role','status');
     btn.onclick=async()=>{btn.disabled=true;st.textContent='جار الجلب…';live.replaceChildren();
       try{live.append(table(cap(flat(await call('battle.getLiveBattleData',{battleId:id})))));st.textContent=''}
       catch(e){st.textContent=explain(e)}finally{btn.disabled=false}};
     d.append(el('summary','معركة '+id),link(G+'/battle/'+id,'فتح في اللعبة'),table(flat(b)),btn,st,live);out.append(d)})}},
];
// أقسام قوائم عامة تغطي بقية الإجراءات الموثقة. أسماء المدخلات (limit وغيرها) مبنية على دليل الواجهة وقد تحتاج ضبطاً.
const listRender=(data,out)=>{const l=toList(data);
  if(l.length&&typeof l[0]==='object'){out.append(el('p','عدد العناصر المعروضة: '+Math.min(l.length,60)+' من '+l.length),filterable(listTable(l)))}
  else out.append(table(cap(flat(data))))};
const lists=[
 ['mus','الوحدات العسكرية','mu.getManyPaginated',()=>({limit:30})],
 ['companies','الشركات','company.getCompanies',()=>({limit:30})],
 ['auctions','مزادات المرتزقة','mercenaryContractAuction.getPaginatedAuctions',()=>({limit:30})],
 ['articles','المقالات','article.getArticlesPaginated',()=>({limit:30})],
 ['government','حكومة دولته','government.getByCountryId',()=>p()?.country&&{countryId:p().country}],
 ['citizens','مواطنو دولته','user.getUsersByCountry',()=>p()?.country&&{countryId:p().country,limit:30}],
 ['equipment','تجهيزات اللاعب','inventory.fetchCurrentEquipment',()=>p()&&{userId:p().id}],
];
lists.forEach(([id,title,proc,input])=>rawTabs.push({id,title,proc,input,render:listRender}));
`````

## FILE: js/tabs/settings.js

`````js
import {el,table,link} from '../ui.js';
import {store,state} from '../store.js';
const G='https://app.warera.io';
export const links={id:'links',title:'روابط اللعبة',view(){const pl=state.player,u=pl&&G+'/user/'+pl.id,c=pl?.country&&G+'/country/'+pl.country;
 const L=[['العالم',G+'/world'],['السوق',G+'/market'],['المتجر',G+'/shop'],['الأخبار',G+'/news'],['الترتيب',G+'/rankings'],['الأحداث',G+'/events'],['الموجز',G+'/feed'],['الإشعارات',G+'/notifications'],['القواعد',G+'/rules']];
 if(u)L.push(['حساب اللاعب',u]);if(c)L.push(['دولته',c]);if(pl?.mu)L.push(['وحدته العسكرية',G+'/mu/'+pl.mu]);
 if(u)Object.entries({inventory:'المخزون',skills:'المهارات',missions:'المهام',milestones:'الإنجازات',transactions:'معاملاتي',articles:'المقالات',referrals:'الإحالات',settings:'الإعدادات'}).forEach(([p,n])=>L.push([n,u+'/'+p]));
 if(c)Object.entries({laws:'القوانين',account:'خزينة الدولة',government:'الحكومة',wars:'الحروب',elections:'الانتخابات',regions:'المناطق',citizens:'المواطنون',contracts:'العقود'}).forEach(([p,n])=>L.push([n,c+'/'+p]));
 return table(L.map(([n,h])=>[n,link(h)]))}};
export const log={id:'log',title:'سجل الأخطاء',view(refresh){const l=store.get('wb_log',[]),box=el('div');
 if(!l.length){box.append(el('p','لا أخطاء مسجلة.'));return box}
 const area=el('textarea');area.value=l.map(x=>x.join(' | ')).join('\n');area.readOnly=true;area.setAttribute('aria-label','سجل الأخطاء');
 const clear=el('button','مسح السجل');clear.onclick=()=>{store.set('wb_log',[]);refresh()};
 box.append(el('p','انسخ النص وأرسله لتحليل الخطأ.'),area,clear);return box}};
export const key={id:'key',title:'الإعداد',view(){const box=el('div'),i=el('input'),s=el('button','حفظ المفتاح');
 i.type='password';i.value=state.key;i.setAttribute('aria-label','مفتاح API');
 s.onclick=()=>{state.key=i.value.trim();store.set('wb_key',state.key);s.textContent='حُفظ المفتاح'};
 box.append(el('p','مفتاح War Era اختياري. يُحفظ في هذا المتصفح فقط ويُرسل إلى api2.warera.io وحده. لا تضعه في الكود ولا في المستودع.'),i,el('div',undefined,'row'),s);return box}};
`````

## FILE: js/tabs/spread.js

`````js
import {el,num,table} from '../ui.js';
import {call} from '../api.js';
export default {id:'spread',title:'فروق السوق',async run(){
 const prices=await call('itemTrading.getPrices',{}),codes=Object.keys(prices),rows=[];let failed=0,last;
 await Promise.all(codes.map(async c=>{try{const o=await call('tradingOrder.getTopOrders',{itemCode:c});
  const bids=(o.buyOrders||[]).map(x=>x.price),asks=(o.sellOrders||[]).map(x=>x.price);if(!bids.length||!asks.length)return;
  const bid=Math.max(...bids),ask=Math.min(...asks);rows.push([c,bid,ask,(ask-bid)/ask*100])}catch(e){failed++;last=e}}));
 if(failed&&!rows.length)throw last;
 const box=el('div');box.append(el('p','الفرق الكبير يعني أن وضع عرض بيع أو شراء خاص بك قد يعطي سعراً أفضل من التنفيذ الفوري. احسب ضريبة السوق قبل القرار.'),
  table(rows.sort((a,b)=>b[3]-a[3]).map(r=>[r[0],num(r[1],3),num(r[2],3),num(r[3],1)+'%']),['المورد','أعلى سعر شراء','أدنى سعر بيع','الفرق']));
 if(failed)box.append(el('p','تعذر جلب '+failed+' من الموارد.'));return box}};
`````

## FILE: package.json

`````json
{
  "name": "warera-warbot",
  "private": true,
  "scripts": { "test": "node tests/smoke.cjs" },
  "devDependencies": { "d3": "7.9.0", "playwright": "^1.48.0" }
}
`````

## FILE: tests/smoke.cjs

`````js
// اختبار دخان: يشغّل الموقع محلياً، يعترض api2.warera.io بردود وهمية، ويتحقق من كل تبويب.
const http=require('http'),fs=require('fs'),path=require('path'),assert=require('assert');
const {chromium}=require('playwright');
const root=path.join(__dirname,'..');
const d3Path=(()=>{try{return require.resolve('d3/dist/d3.min.js')}catch{return '/opt/npm-tools/node_modules/d3/dist/d3.min.js'}})();
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript','.css':'text/css'};
const server=http.createServer((q,r)=>{const f=path.join(root,q.url==='/'?'index.html':decodeURIComponent(q.url.split('?')[0]));
  if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}
  r.writeHead(200,{'content-type':types[path.extname(f)]||'text/plain'});r.end(fs.readFileSync(f))});
const sq=(x,n)=>({type:'Feature',properties:{name:n},geometry:{type:'Polygon',coordinates:[[[x,0],[x+30,0],[x+30,30],[x,30],[x,0]]]}});
const DATA={getUserLite:{_id:'6a747510448e9e05de38defa',username:'TEST',country:'1'},
 getUserSkills:{skills:{health:{currentBarValue:10,total:100,hourlyBarRegen:10},attack:{level:3,total:5,ammoPercent:0}},leveling:{level:5,availableSkillPoints:2}},
 getAllCountries:[{_id:'1',name:'Algeria',population:5},{_id:'2',name:'Egypt',population:9}],
 getPrices:{grain:0.1,bread:1},getDates:{a:'2026-01-01'},
 getGameConfig:{items:{grain:{productionPoints:1},bread:{productionPoints:2,productionNeeds:{grain:3}}}},
 getTopOrders:{buyOrders:[{price:1}],sellOrders:[{price:2}]},getRegionsObject:{r:{name:'A',center:[3,36]}},
 getBattles:{items:[{_id:'b1'}]},getLiveBattleData:{type:'live'},getManyPaginated:{items:[{_id:'m',type:'war'}]},getCompanies:{items:[{_id:'c',type:'war'}]},getPaginatedAuctions:{items:[{_id:'a',type:'war'}]},getArticlesPaginated:{items:[{_id:'t',type:'war'}]},getByCountryId:{items:[{_id:'g',type:'war'}]},getUsersByCountry:{items:[{_id:'u',type:'war'}]},fetchCurrentEquipment:{items:[{_id:'q',type:'war'}]},getEventsPaginated:{items:[{_id:'e',type:'war'}]}};
(async()=>{await new Promise(r=>server.listen(0,r));const base='http://localhost:'+server.address().port+'/';
 const b=await chromium.launch(),p=await b.newPage(),errs=[];let par=0,maxPar=0;
 p.on('pageerror',e=>errs.push(e.message));
 await p.route('**/fonts.googleapis.com/**',r=>r.abort());
 await p.route('**/cdn.jsdelivr.net/npm/d3**',r=>r.fulfill({contentType:'application/javascript',body:fs.readFileSync(d3Path)}));
 await p.route('**/countries.geo.json',r=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({type:'FeatureCollection',features:[sq(0,'Algeria'),sq(40,'Egypt')]})}));
 await p.route('**/api2.warera.io/**',async r=>{par++;maxPar=Math.max(maxPar,par);await new Promise(x=>setTimeout(x,40));par--;
  const k=Object.keys(DATA).find(x=>r.request().url().includes(x));
  r.fulfill({headers:{'access-control-allow-origin':'*','content-type':'application/json'},body:JSON.stringify({result:{data:DATA[k]??{}}})})});
 await p.goto(base);
 const text=async()=>(await p.innerText('#out')).replace(/\s+/g,' ');
 const run=async(t,expect)=>{await p.click(`#tabs button[data-t=${t}]`);await p.click('#out .go');await p.waitForFunction(()=>/تم التحليل|تعذر|غير|خطأ/.test(document.querySelector('#out').innerText));
  const s=await text();assert(s.includes(expect),`${t}: لم أجد "${expect}" في: ${s.slice(0,200)}`);console.log('ok',t)};
 await run('overview','عدد الدول');await run('worldmap','المطابقة: 2'.replace('المطابقة: 2','دول اللعبة المطابقة: 2'));
 await run('guide','bread');await run('countries','Algeria');await run('events','war');await run('craft','bread');await run('spread','grain');
 await p.click('#tabs button[data-t=explore]');await p.click('#out .go');await p.waitForFunction(()=>/تم:/.test(document.querySelector('#out').innerText));console.log('ok explore');
 for(const [t,e] of [['market','bread'],['battles','b1'],['mus','war'],['companies','war'],['auctions','war'],['articles','war']]){await p.click(`#tabs button[data-t=${t}]`);await p.click('#load');await p.waitForFunction(x=>document.querySelector('#out').innerText.includes(x),e);console.log('ok',t)}
 await p.click('#tabs button[data-t=battles]');await p.click('#load');await p.waitForSelector('#out details summary');await p.click('#out summary');await p.click('#out details button');await p.waitForFunction(()=>document.querySelector('#out details').innerText.includes('type'));console.log('ok battle-live');
 await p.fill('#q','https://app.warera.io?referrerId=6a747510448e9e05de38defa');await p.press('#q','Enter');
 await p.waitForFunction(()=>document.querySelector('#current').innerText.includes('TEST'));
 await p.click('#out .go');await p.waitForFunction(()=>document.querySelector('#out').innerText.includes('المستوى 5'));console.log('ok advise');
 for(const [t,e] of [['government','war'],['citizens','war'],['equipment','war']]){await p.click(`#tabs button[data-t=${t}]`);await p.click('#load');await p.waitForFunction(x=>document.querySelector('#out').innerText.includes(x),e);console.log('ok',t)}
 assert(maxPar<=4,'تجاوز حد الطلبات المتوازية: '+maxPar);assert.deepStrictEqual(errs,[]);
 console.log('كل الاختبارات نجحت. أقصى توازي:',maxPar);await b.close();server.close()})().catch(e=>{console.error(e);process.exit(1)});
`````
