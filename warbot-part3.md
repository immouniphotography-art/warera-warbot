# الجزء 3 من 4: أنشئ هذه الملفات بنفس المسار والمحتوى حرفياً دون أي تعديل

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
