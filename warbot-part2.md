# الجزء 2 من 4: أنشئ هذه الملفات بنفس المسار والمحتوى حرفياً دون أي تعديل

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
