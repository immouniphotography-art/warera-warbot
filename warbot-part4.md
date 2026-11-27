# الجزء 4 من 4: أنشئ هذه الملفات بنفس المسار والمحتوى حرفياً دون أي تعديل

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
