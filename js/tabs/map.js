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
