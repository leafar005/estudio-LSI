'use strict';
const $=s=>document.querySelector(s), main=$('main'), modal=$('#modal');
const byId=Object.fromEntries(QUESTIONS.map(q=>[q.id,q]));
const topics=Object.fromEntries(TOPICS.map(t=>[t.id,t]));
// El número de apartado coincide con el orden del índice dentro del tema.
const units=TOPICS.flatMap(t=>{
 const list=[];
 for(const line of t.lines){
  if(line.startsWith('+')){
   const n=list.length+1;
   list.push({topic:t.id,n,key:t.id+'.'+n,title:line.slice(1),path:'#apuntes/'+t.id+'/'+n,body:''});
  }
  if(list.length)list.at(-1).body+=' '+cleanText(line.replaceAll('**',''));
 }
 const ex=t.example;
 list[ex.unit-1].body+=' '+cleanText([ex.title,ex.description,...(ex.choices||[]).flat()].join(' '));
 return list;
});
function cleanText(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')}
const unitIndex=Object.fromEntries(units.map(u=>[u.key,u]));
const chapterUnits=id=>units.filter(u=>u.topic===id);
const unitLink=q=>{
 const u=unitIndex[q.t+'.'+q.unit];
 return `<a class="notesLink" data-q="${q.id}" href="${u.path}">${icon('book',16)}${u.key} · ${u.title}</a>`;
};
const storageKey='lsi.study.1';
const initial=()=>({version:4,theme:'dark',toc:true,full:false,old:false,read:[],marks:[],answers:{},history:[],cards:{},run:null,lastTopic:1});
let db=initial(),volatile=false;
const validId=id=>Object.hasOwn(byId,id);

// El banco cambia entre cursos. Nunca se reinterpreta una respuesta retirada.
function restore(raw){
 const saved=initial();
 if(!raw||typeof raw!=='object')return saved;
 // La versión 2 guardaba el modo claro incluso sin haber usado el selector.
 if(raw.version>=3&&raw.theme==='light')saved.theme='light';
 if(typeof raw.toc==='boolean')saved.toc=raw.toc;
 if(typeof raw.full==='boolean')saved.full=raw.full;
 if(typeof raw.old==='boolean')saved.old=raw.old;
 if(unitIndex[raw.lastUnit])saved.lastUnit=raw.lastUnit;
 // Conserva en local las marcas de lectura de versiones anteriores.
 if(Array.isArray(raw.read))saved.read=units.filter(u=>raw.read.includes(u.key)).map(u=>u.key);
 if(Object.hasOwn(topics,raw.lastTopic))saved.lastTopic=+raw.lastTopic;
 for(const {id} of QUESTIONS){
  const ans=raw.answers?.[id];
  if(typeof ans?.last==='boolean'&&Number.isSafeInteger(ans.ok)&&Number.isSafeInteger(ans.bad)&&ans.ok>=0&&ans.bad>=0)
   saved.answers[id]={ok:ans.ok,bad:ans.bad,last:ans.last};
  if(Array.isArray(raw.marks)&&raw.marks.includes(id))saved.marks.push(id);
  if(typeof raw.cards?.[id]==='boolean')saved.cards[id]=raw.cards[id];
 }
 function compatible(r){
  return r?.ids?.length&&Array.isArray(r.ids)&&r.ids.every(validId)&&r.picks&&Number.isFinite(r.penalty)&&
   Object.entries(r.picks).every(([id,i])=>r.ids.includes(id)&&Number.isInteger(i)&&i>=0&&i<byId[id].o.length);
 }
 function validReturn(ret){
  if(!ret||typeof ret!=='object'||typeof ret.url!=='string')return undefined;
  const m=/^#apuntes\/(\d+)(?:\/(\d+))?$/.exec(ret.url);
  if(!m||!topics[+m[1]]||(m[2]&&!unitIndex[m[1]+'.'+m[2]]))return undefined;
  return {url:ret.url,...(Number.isFinite(ret.dy)&&Number.isFinite(ret.rw)?{dy:ret.dy,rw:ret.rw}:{})};
 }
 const title=r=>raw.version>=2&&typeof r.title==='string'&&!/[<>&]/.test(r.title)?r.title:r.mode==='simulacro'?'Simulacro':'Test';
 if(Array.isArray(raw.history))saved.history=raw.history.slice(0,60).flatMap(r=>{
  if(compatible(r))return [{...r,title:title(r),...(validReturn(r.returnTo)?{returnTo:validReturn(r.returnTo)}:{}),...breakdown(r)}];
  // Si faltan enunciados, se conserva la nota original sin ofrecer una corrección incompleta.
  if(r&&[r.ok,r.bad,r.blank,r.ended].every(Number.isFinite)&&/^\d{1,2},\d{2}$/.test(r.score))
   return [{title:'Sesión anterior',ok:r.ok,bad:r.bad,blank:r.blank,ended:r.ended,score:r.score}];
  return [];
 });
 const r=raw.run;
 if(compatible(r)&&Number.isInteger(r.i)&&r.ids[r.i]&&r.ids.every((id,i)=>{
  const o=r.orders?.[i];return Array.isArray(o)&&o.length===byId[id].o.length&&o.every(n=>Number.isInteger(n)&&n>=0&&n<o.length);
 }))saved.run={...r,title:title(r),...(validReturn(r.returnTo)?{returnTo:validReturn(r.returnTo)}:{})};
 return saved;
}
const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(db))}catch{volatile=true}};
let noticeTimer;
function notify(msg){$('#notice').textContent=msg;$('#notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').classList.remove('show'),3100)}
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
try{db=restore(JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{volatile=true}
const clean=cleanText;
const pct=(a,b)=>b?Math.round(a*100/b):0;
const date=d=>new Date(d).toLocaleDateString('es-ES',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const questionCount=n=>n+' pregunta'+(n===1?'':'s');
const clock=s=>[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,'0')).join(':');
function shuffled(items){
 const a=[...items];
 for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}
 return a;
}
const button=(action,text,cls='btn',value='',extra='')=>`<button class="${cls}" data-action="${action}" data-value="${value}" ${extra}>${text}</button>`;
const ib=(a,i,title,v='',cls='')=>button(a,icon(i),'ib '+cls,v,`aria-label="${title}" title="${title}"`);
const badge=(s,c='')=>`<span class="badge ${c}">${s}</span>`;
const bookmarked=id=>db.marks.includes(id);
const mark=q=>ib('mark','bookmark',bookmarked(q.id)?'Quitar de guardadas':'Guardar pregunta',q.id,bookmarked(q.id)?'marked':'');
const latest=q=>db.answers[q.id]?.last;
const failed=q=>latest(q)===false;
const tally=arr=>{const ok=arr.filter(q=>latest(q)===true).length,bad=arr.filter(failed).length;return {ok,bad,n:arr.length,seen:ok+bad}};
const group=q=>q.t<=3?'Legislación':'Seguridad';
// Origen de cada pregunta. q.f guarda [tipo, fuente, número]: x salió en ese examen,
// c es el mismo punto con otro enunciado, d está en un Daypo y r viene de una recopilación.
const EXAMS={'2301':['Enero 2023','de enero de 2023'],'22':['2022','de 2022'],'22d':['2022','de 2022, parte de Derecho'],'1606':['Junio 2016','de junio de 2016'],'1401':['Enero 2013/14','de enero de 2013/14'],'0906':['Junio 2009','de junio de 2009'],'0106':['Junio 2001','de junio de 2001']};
const DAYPOS={l:['Daypo Legislación 2025','de Legislación (v2025)'],s:['Daypo Seguridad 2025','de Seguridad (v2025)'],m:['Daypo Seguridad + Legislación','de Seguridad + Legislación']};
const RECOPS={'24':'una recopilación de 2024',aud:'una recopilación de Auditoría sin fecha'};
// Preguntas de exámenes antiguos sobre materia que ya no se da. Solo salen si se marca la casilla.
const isOld=q=>ANTIGUAS.includes(q.id),current=q=>db.old||!isOld(q);
const from=(q,t)=>q.f.filter(f=>f[0]===t);
const kind=q=>['x','c','d'].find(t=>from(q,t).length)||'n';
const years=(q,t)=>[...new Set(from(q,t).map(f=>EXAMS[f[1]][0]))].map((s,i)=>i?s.toLowerCase():s).join(' y ');
const tags=q=>[from(q,'x').length&&['x','Examen · '+years(q,'x'),'clip'],from(q,'d').length&&['d','Daypo'],!from(q,'x').length&&from(q,'c').length&&['c','Parecida a examen · '+years(q,'c')]].filter(Boolean);
const originText=q=>tags(q).map(t=>t[1]).join(' ')||'No consta en examen';
const originBadge=q=>(tags(q).length?tags(q):[['n','No consta en examen']]).map(([k,text,i])=>`<span class="badge origen ${k}">${i?icon(i,13):''}${text}</span>`).join('')+(isOld(q)?'<span class="badge origen n">Fuera del temario actual</span>':'');
const listed=a=>a.length<2?a.join(''):a.slice(0,-1).join(', ')+' y '+a.at(-1);
const cites=(q,t,map,first,rest)=>listed([...new Set(from(q,t).map(f=>f[1]))].map((e,i)=>{
 const nums=from(q,t).filter(f=>f[1]===e).map(f=>f[2]);
 return (i?rest:first)+map[e][1]+' ('+(nums.length>1?'preguntas ':'pregunta ')+listed(nums)+')';
}));
function originNote(q){
 const has=t=>from(q,t).length,out=[],r=from(q,'r')[0],bad=from(q,'d').filter(f=>f[3]);
 if(has('x'))out.push('Salió '+cites(q,'x',EXAMS,'en el examen ','en el ')+'. El enunciado puede estar adaptado.');
 if(has('c'))out.push('Este mismo punto cayó '+cites(q,'c',EXAMS,'en el examen ','en el ')+', con otro enunciado.');
 if(has('d'))out.push('Está '+cites(q,'d',DAYPOS,'en el Daypo ','en el ')+'.'+(bad.length?' <b>Ojo:</b> el '+listed(bad.map(f=>DAYPOS[f[1]][1]))+' tiene ahí una respuesta errónea o confusa. La buena es la de aquí.':''));
 if(r)out.push('Viene de '+RECOPS[r[1]]+' (pregunta '+r[2]+')'+(r[1]==='aud'?', que mezcla preguntas de examen y de práctica.':', que no indica que sea de examen.'));
 if(isOld(q))out.push('Trata materia que no está en los apuntes actuales.');
 return out.join(' ')||'Escrita para practicar. No aparece en los exámenes ni en los Daypo.';
}
const why=q=>`<p>${q.e}</p><p>${q.d}</p><p class="deDonde">${originNote(q)}</p>`;
const topicIcon=t=>`<span class="tile ${t.id>3?'green':''}">${icon(t.icon,21)}</span>`;
const bar=(n,m)=>`<div class="bar" aria-label="${n} de ${m}"><i style="width:${m?n/m*100:0}%"></i></div>`;
const header=(h,p='')=>`<div class="heading"><h1>${h}</h1>${p?'<p>'+p+'</p>':''}</div>`;
const empty=(msg,cta='')=>`<div class="empty">${icon('book',32)}<p>${msg}</p>${cta}</div>`;

const meta={inicio:'Inicio',apuntes:'Apuntes',practica:'Test',simulacro:'Simulacro',progreso:'Mi progreso',fallos:'Repasar fallos',guardadas:'Guardadas',banco:'Banco de preguntas',tarjetas:'Tarjetas',repaso:'Repaso exprés'};
const extras=[['progreso','stats'],['fallos','retry'],['guardadas','bookmark'],['banco','bank'],['tarjetas','cards'],['repaso','zap']];
let route,reviewFilter=false,deck,page=1,mobileToc=false,notesOrigin=null,pendingScroll=null;
const isMobileToc=()=>matchMedia('(max-width: 900px)').matches;
const tocOpen=()=>isMobileToc()?mobileToc:db.toc;
function nav(){
 document.documentElement.dataset.theme=db.theme;
 const current=['sesion','simulacro'].includes(route)?'practica':route;
 $('#top').innerHTML=`<div class="masthead">
 <a href="#inicio" class="brand" aria-label="LSI · Inicio"><img src="marca.svg?v=2627" alt="" width="34" height="36">LSI</a>
 <nav aria-label="Principal">${['inicio','apuntes','practica'].map(id=>`<a href="#${id}" ${current===id?'aria-current="page"':''}>${meta[id]}</a>`).join('')}
 <button data-action="more" class="more ${extras.some(([k])=>k===current)?'active':''}" aria-label="Más opciones" aria-haspopup="dialog"><span>Más</span>${icon('down',15)}${icon('menu',21)}</button></nav>
 <div class="row">${button('search',icon('search',18)+'<span>Buscar</span><kbd>Ctrl K</kbd>','searchBtn','','aria-label="Buscar en LSI"')}${ib('theme',db.theme==='dark'?'sun':'moon','Cambiar a modo '+(db.theme==='dark'?'claro':'oscuro'))}</div></div>`;
}
function more(){
 pop('Más opciones',extras.map(([id,i])=>`<a href="#${id}" class="line">${icon(i)}${meta[id]}${id==='guardadas'||id==='fallos'?'<em>'+(id==='guardadas'?db.marks.length:QUESTIONS.filter(failed).length)+'</em>':icon('right',16)}</a>`).join(''));
}
function go(hash){if(location.hash==='#'+hash)render();else location.hash=hash}
function render(){
 modal.close();
 const [id='inicio',value='',unit='']=location.hash.slice(1).split('/');
 route=Object.hasOwn(meta,id)||id==='sesion'?id:'inicio';
 nav();main.className=route;
 if(route!=='apuntes'){backTo=null;mobileToc=false}
 if(!['apuntes','practica','tarjetas'].includes(route)||(route==='tarjetas'&&value==='mazo'))notesOrigin=null;
 if(route==='inicio')home();
 if(route==='repaso')rapid();
 if(route==='practica'||route==='simulacro'||route==='tarjetas'){
  if(route==='tarjetas'&&value==='mazo'&&deck)showCard();
  else setup(value==='mazo'?'':value);
 }
 if(route==='apuntes'){
  if(topics[+value])db.lastTopic=+value;
  const u=unitIndex[db.lastTopic+'.'+unit];if(u)db.lastUnit=u.key;persist();u?unitView(u):notes(db.lastTopic);
  if(value==='todo')mountAllNotes();
 }
 if(['banco','guardadas','fallos'].includes(route))bank(value);
 if(route==='progreso'){
  const history=/^\d+$/.test(value)&&db.history[Number(value)];
  if(history?.ids){reviewFilter=false;results(history)}
  else stats();
 }

 if(route==='sesion'){reviewFilter=false;if(!db.run)return go('practica');showRun()}
 document.title=(route==='apuntes'?(value==='todo'?'Apuntes completos':unit&&unitIndex[db.lastTopic+'.'+unit]?unitIndex[db.lastTopic+'.'+unit].title:topics[db.lastTopic].name):route==='inicio'?'Legislación y Seguridad Informática':meta[route]||'Sesión')+' · LSI';
 const toc=$('.toc'),at=toc?.querySelector('[aria-current]');
 if(at&&at.offsetTop>toc.clientHeight-80)toc.scrollTop=at.offsetTop-toc.clientHeight/2;
 if(volatile)main.insertAdjacentHTML('afterbegin','<p class="tip">El navegador no permite guardar el progreso. Esta sesión solo se conserva en memoria.</p>');
 const ret=route==='apuntes'?pendingScroll:null;
 pendingScroll=null;
 const target=route==='progreso'&&validId(unit)?$('#item-'+unit):null;
 const reader=ret&&Number.isFinite(ret.dy)&&Number.isFinite(ret.rw)&&$('.reader');
 if(reader&&Math.abs(reader.clientWidth-ret.rw)<40){
  const restoreScroll=()=>{if(reader.isConnected)window.scrollTo(0,Math.max(0,Math.round(reader.getBoundingClientRect().top+window.scrollY+ret.dy)))};
  (target||main).focus({preventScroll:true});restoreScroll();
  document.fonts.ready.then(restoreScroll);
 }else if(target){
  if(target.matches('article'))target.querySelector('details').open=true;
  target.focus({preventScroll:true});target.scrollIntoView({block:'start'});
  document.fonts.ready.then(()=>{if(target.isConnected)target.scrollIntoView({block:'start'})});
 }else{window.scrollTo(0,0);main.focus({preventScroll:true})}
}
function resume(){
 const r=db.run;
 if(!r||r.done)return '';
 return `<div class="resume row">${icon('time')}<div><b>${r.title} en curso</b> · ${Object.keys(r.picks).length} de ${r.ids.length} respondidas</div><a href="#sesion">Continuar ${icon('arrow',16)}</a></div>`;
}

const isRead=key=>db.read.includes(key);
const readCount=id=>chapterUnits(id).filter(u=>isRead(u.key)).length;
const pieces=id=>`<div class="tramos" aria-hidden="true">${chapterUnits(id).map(u=>`<i class="${isRead(u.key)?'on':''}"></i>`).join('')}</div>`;
function home(){
 const last=unitIndex[db.lastUnit];
 main.innerHTML=resume()+`
 <section class="cover">
 <div class="intro">
  <h1>Legislación y<br>Seguridad Informática</h1>
  <p class="sub">Un concepto por pantalla, con su dibujo. El texto completo está debajo, para cuando lo necesites.</p>
  <div class="actions">
   ${last?`<a class="btn primary" href="${last.path}">${icon('book',19)}Seguir por ${last.key}</a>`:`<a class="btn primary" href="#apuntes/1/1">${icon('book',19)}Empezar</a>`}
   <a class="btn" href="#practica">${icon('clip',19)}Hacer un test</a>
  </div>
  <details class="guide"><summary>${icon('down',15)}Cómo preparar el examen</summary>
  <ol><li>Empieza por Legislación y sigue con Seguridad. Intenta resolver cada caso antes de abrir la solución.</li>
  <li>Practica por apartados y haz el test de cada tema. Si fallas, pulsa el título de la explicación para volver a la teoría.</li>
  <li>Repasa <a href="#fallos">tus fallos</a> y termina con un <a href="#simulacro">simulacro</a>. Ajusta las condiciones a las del examen.</li></ol></details>
 </div>
 <img src="portada.svg?v=2627" class="engraving" alt="" width="480" height="300">
 </section>
 ${['Legislación','Seguridad'].map((name,i)=>{
  const list=TOPICS.filter(t=>(t.id>3)===!!i),all=list.reduce((n,t)=>n+chapterUnits(t.id).length,0),done=list.reduce((n,t)=>n+readCount(t.id),0);
  return `<section class="bloque b${i}"><div class="bloqueCab"><h2>${name}</h2><span>${done} de ${all} apartados estudiados</span></div>
  <div class="tarjetas">${list.map(topicCard).join('')}</div></section>`;
 }).join('')}`;
}
function topicCard(t){
 const n=chapterUnits(t.id).length,{ok,seen}=tally(pool(t.id));
 return `<article class="tema"><a href="#apuntes/${t.id}" class="temaVer"><span class="temaIcono">${icon(t.icon,30)}</span><h3><span>${t.id}</span> ${t.name}</h3><p>${t.goal}</p></a>
 ${pieces(t.id)}<div class="temaPie"><small>${readCount(t.id)} de ${n}${seen?' · '+pct(ok,seen)+' % de aciertos':''}</small><a href="#practica/${t.id}" aria-label="Test de ${t.name}">Test ${icon('right',14)}</a></div></article>`;
}
function progress(){
 const {ok,bad,n,seen}=tally(QUESTIONS);
 return `<div class="between"><h2>Tu progreso</h2></div><div class="chart">
 <div class="donut" style="--ok:${ok*360/n}deg;--seen:${seen*360/n}deg"><div><strong>${pct(seen,n)}%</strong><small>Visto</small></div></div>
 <div class="legend">${[['Acertadas',ok],['Falladas',bad],['Sin ver',n-seen]].map(([l,x])=>`<div><i></i>${l}<b>${x}</b></div>`).join('')}</div></div>
 <div class="between minor"><span>Preguntas respondidas</span><strong>${seen} / ${n}</strong></div>${bar(seen,n)}`;
}
function pop(title,body,wide=false){
 modal.className=wide?'wide':'';
 modal.innerHTML=`<div class="between dialogHead"><h2 id="modalTitle">${title}</h2>${ib('close','close','Cerrar')}</div>${body}`;
 modal.showModal();
}
const states={any:'Todas',studied:'De lo que he estudiado',unseen:'Sin responder',wrong:'Fallos pendientes',saved:'Guardadas'};
// Grupos de origen. Se pueden marcar varios y se suman; sin ninguno marcado entran todos.
const origins={x:'De examen',c:'Parecidas a examen',d:'De Daypo',n:'Solo de práctica'};
const inOrigin=(q,k)=>k==='x'||k==='d'?from(q,k).length>0:k==='c'?kind(q)==='c':kind(q)==='n';
const originLinks={exam:['x'],near:['x','c'],daypo:['d'],todo:['x','d']};
const lawIds=[1,2,3],secIds=TOPICS.filter(t=>t.id>3).map(t=>t.id);
const sameSet=(s,arr)=>s.size===arr.length&&arr.every(x=>s.has(x));
function pool(k,state='any',marked=new Set()){
 const inState=q=>state==='any'||(state==='studied'&&isRead(q.t+'.'+q.unit))||(state==='wrong'&&failed(q))||(state==='saved'&&bookmarked(q.id))||(state==='unseen'&&latest(q)===undefined);
 const inMarked=q=>!marked.size||[...marked].some(m=>inOrigin(q,m));
 if(k instanceof Set)return QUESTIONS.filter(q=>(!k.size||k.has(q.t))&&inState(q)&&inMarked(q)&&(state==='wrong'||state==='saved'||current(q)));
 return QUESTIONS.filter(q=>({mixed:true,law:q.t<4,security:q.t>3,wrong:failed(q),saved:bookmarked(q.id),unseen:latest(q)===undefined})[k]||q.t===+k);
}
const unitPool=u=>pool(u.topic).filter(q=>q.unit===u.n&&current(q));
function selectionTitle(picked,state,marked){
 const ids=[...picked].sort((a,b)=>a-b);
 let base='Todo el temario';
 if(sameSet(picked,lawIds))base='Legislación';
 else if(sameSet(picked,secIds))base='Seguridad';
 else if(ids.length===1)base=topics[ids[0]].name;
 else if(ids.length>1)base='Temas '+ids.slice(0,-1).join(', ')+' y '+ids.at(-1);
 const extra=[state!=='any'&&states[state],marked.size&&listed(Object.keys(origins).filter(k=>marked.has(k)).map((k,i)=>i?origins[k][0].toLowerCase()+origins[k].slice(1):origins[k]))].filter(Boolean);
 return [...(ids.length||!extra.length?[base]:[]),...extra].join(' · ');
}
// Cada ronda toma una pregunta por grupo hasta agotar la selección.
function balanced(arr,n,key){
 const buckets=new Map();
 for(const q of shuffled(arr)){
  const id=q[key];
  if(!buckets.has(id))buckets.set(id,[]);
  buckets.get(id).push(q);
 }
 const result=[];
 while(result.length<n&&buckets.size){
  for(const [id,pile] of shuffled([...buckets])){
   result.push(pile.pop());
   if(!pile.length)buckets.delete(id);
   if(result.length===n)break;
  }
 }
 return shuffled(result);
}
function setup(value){
 const exam=route==='simulacro',cards=route==='tarjetas';
 const initState=Object.hasOwn(states,value)&&value!=='any'?value:'any';
 const picked=new Set(),marked=new Set(Object.hasOwn(originLinks,value)?originLinks[value]:[]);
 if(value==='law')lawIds.forEach(id=>picked.add(id));
 else if(value==='security')secIds.forEach(id=>picked.add(id));
 else if(/^\d+(?:,\d+)*$/.test(value)){
  value.split(',').map(Number).filter(id=>topics[id]).forEach(id=>picked.add(id));
  if(picked.size===TOPICS.length)picked.clear();
 }
 let customAmount=10;
 main.innerHTML=resume()+`<div class="config">
 ${cards?header('Tarjetas de repaso','Intenta responder antes de girar cada tarjeta. Usa las flechas para avanzar o retroceder.'):
 '<div class="modes"><a href="#practica" '+(!exam?'aria-current="page"':'')+'>Práctica</a><a href="#simulacro" '+(exam?'aria-current="page"':'')+'>Simulacro</a></div>'}
 <section class="panel pad">
 ${cards?'':`<h1>${exam?'Simulacro de examen':'Test de práctica'}</h1><p>${exam?'Responde a tu ritmo y revisa la corrección al terminar.':'Elige uno o varios temas. Después de cada respuesta verás la solución explicada.'}</p>`}
 <form id="settings">
 ${!exam?`<div class="between fieldHead"><span class="fieldTitle">Contenido</span><span class="minor" id="available"></span></div>
 <div class="scopeRow" role="group" aria-label="Bloque rápido">
  <button type="button" class="scopeBtn" data-scope="mixed" aria-pressed="false">Todo el temario</button>
  <button type="button" class="scopeBtn" data-scope="law" aria-pressed="false">${icon('scale',15)}Legislación</button>
  <button type="button" class="scopeBtn" data-scope="security" aria-pressed="false">${icon('shield',15)}Seguridad</button>
 </div>
 <div class="topicGrid" role="group" aria-label="Temas">${TOPICS.map(t=>`<button type="button" class="topicChip" data-topic="${t.id}" aria-pressed="${picked.has(t.id)}"><span class="chipNum">${String(t.id).padStart(2,'0')}</span><span>${t.name}</span>${icon('check',15)}</button>`).join('')}</div>`:''}
 <div class="between fieldHead originHead"><span class="fieldTitle">Origen</span><span class="minor">Puedes marcar varios. Sin marcar, entran todos.</span></div>
 <div class="scopeRow" role="group" aria-label="Origen de las preguntas">${Object.entries(origins).map(([k,l])=>`<button type="button" class="scopeBtn" data-origin="${k}" aria-pressed="${marked.has(k)}">${icon('check',14)}${l}<span class="cuenta"></span></button>`).join('')}</div>
 <label class="inline"><input type="checkbox" id="old" ${db.old?'checked':''}> Incluir preguntas antiguas fuera del temario actual (${ANTIGUAS.length})</label>
 <div class="formGrid ${!exam?'three':''}"><label>${cards?'Número de tarjetas':'Número de preguntas'}<input id="amount" type="number" min="1" value="${exam?30:10}" required></label>
 ${exam?`<label>De Legislación<input type="number" id="law" min="0" value="7" required></label>
 <label>Minutos (0 sin límite)<input type="number" id="minutes" min="0" max="480" value="30" required></label>
 <label>Resta por fallo<select id="penalty"><option value="0">Sin penalización</option><option value="0.25">−¼</option><option value="0.3333333333333333" selected>−⅓</option><option value="0.5">−½</option><option value="1">−1</option></select></label>`:`<label>Estado<select id="stateFilter">${Object.entries(states).map(([v,l])=>`<option value="${v}" ${initState===v?'selected':''}>${l}</option>`).join('')}</select></label>
 <label>Orden<select id="order"><option value="rand">Aleatorio</option><option value="fixed">Del banco</option></select></label>`}
 </div>
 ${exam?'<p id="allocation"></p><p class="minor">Ajustes orientativos. Se reparten las preguntas entre los temas de cada bloque. Cada acierto suma un punto y las omisiones valen cero. El resultado se convierte a una nota de 0 a 10.</p>':'<label class="inline"><input type="checkbox" id="all"> Incluir todas las de la selección</label>'}
 ${!cards?'<label class="inline"><input type="checkbox" id="shuffle" checked> Mezclar las opciones de respuesta</label>':''}
 <p class="tip" id="warning" role="status" hidden></p>
 <button class="btn primary full" id="launch">${icon('play',17)}${exam?'Empezar simulacro':cards?'Abrir mazo':'Empezar test'}</button>
 </form></section>
 <div class="actions shortcuts">${cards?`<a href="#tarjetas/wrong">${icon('retry',16)}Mis fallos (${pool('wrong').length})</a><a href="#tarjetas/saved">${icon('bookmark',16)}Guardadas (${db.marks.length})</a>`:`<a href="#fallos">${icon('retry',16)}Mis fallos (${pool('wrong').length})</a><a href="#guardadas">${icon('bookmark',16)}Guardadas (${db.marks.length})</a><a href="#banco">Banco de preguntas ${icon('right',14)}</a>${button('tags',icon('info',15)+'Etiquetas','textLink')}`}</div>
 </div>`;
 const everything=new Set(),state=()=>$('#stateFilter')?.value||'any';
 const lawPool=()=>pool(new Set(lawIds),'any',marked),secPool=()=>pool(new Set(secIds),'any',marked);
 const syncTopics=()=>{
  for(const btn of $('#settings').querySelectorAll('[data-origin]')){
   btn.setAttribute('aria-pressed',String(marked.has(btn.dataset.origin)));
   btn.querySelector('.cuenta').textContent=pool(exam?everything:picked,state(),new Set([btn.dataset.origin])).length;
  }
  if(exam)return;
  const active=k=>k==='mixed'?!picked.size:k==='law'?sameSet(picked,lawIds):sameSet(picked,secIds);
  for(const btn of $('#settings').querySelectorAll('[data-scope]'))btn.setAttribute('aria-pressed',String(active(btn.dataset.scope)));
  for(const btn of $('#settings').querySelectorAll('[data-topic]'))btn.setAttribute('aria-pressed',String(picked.has(+btn.dataset.topic)));
 };
 const update=()=>{
  const size=+$('#amount').value, law=+$('#law')?.value;
  let error='';
  if(exam){
   const a=lawPool().length,b=secPool().length;
   $('#amount').max=a+b;$('#law').max=Math.min(size,a);
   $('#allocation').textContent=law+' de Legislación y '+Math.max(0,size-law)+' de Seguridad.';
   if(law>a||size-law>b||law>size)error='No hay suficientes preguntas para ese reparto. Hay '+a+' de Legislación y '+b+' de Seguridad.';
  }else{
   const state=$('#stateFilter').value;
   const total=pool(picked,state,marked).length;
   const scopeLabel=!picked.size?'Todo el temario':sameSet(picked,lawIds)?'Legislación':sameSet(picked,secIds)?'Seguridad':picked.size===1?'1 tema':picked.size+' temas';
   $('#available').textContent=scopeLabel+' · '+(total===1?'1 pregunta disponible':questionCount(total)+' disponibles');
   $('#amount').max=Math.max(1,total);$('#amount').disabled=$('#all').checked;
   if($('#all').checked)$('#amount').value=total;
   else if(size>total)$('#amount').value=Math.max(1,total);
   if(!total)error=state==='studied'?'Aún no has marcado apartados como estudiados en esta selección. Hazlo al final de cada apartado.':'No hay preguntas en esta selección. Elige otra para continuar.';
  }
  $('#warning').textContent=error;$('#warning').hidden=!error;$('#launch').disabled=!!error;
 };
 // Ajusta los números a la nueva selección. En el simulacro cabe lo que haya en cada bloque.
 function refit(){
  if(exam){
   const size=Math.min(30,lawPool().length+secPool().length),l=Math.min(lawPool().length,Math.max(size-secPool().length,Math.round(size*7/30)));
   $('#amount').value=Math.max(1,size);$('#law').value=l;
  }else if(!$('#all').checked)$('#amount').value=Math.min(customAmount,Math.max(1,pool(picked,state(),marked).length));
  syncTopics();update();
 }
 $('#settings').onclick=e=>{
  const origin=e.target.closest('[data-origin]')?.dataset.origin;
  if(origin){marked.has(origin)?marked.delete(origin):marked.add(origin);return refit()}
  if(exam)return;
  const scope=e.target.closest('[data-scope]'),topic=e.target.closest('[data-topic]');
  if(!scope&&!topic)return;
  if(scope){
   const k=scope.dataset.scope;
   if(k==='mixed')picked.clear();
   else if(k==='law'){if(sameSet(picked,lawIds))picked.clear();else{picked.clear();lawIds.forEach(id=>picked.add(id))}}
   else if(k==='security'){if(sameSet(picked,secIds))picked.clear();else{picked.clear();secIds.forEach(id=>picked.add(id))}}
  }else{
   const id=+topic.dataset.topic;
   if(picked.has(id))picked.delete(id);else picked.add(id);
   if(picked.size===TOPICS.length)picked.clear();
  }
  refit();
 };
 $('#settings').oninput=e=>{
  if(e.target.id==='old'){db.old=e.target.checked;persist();return refit()}
  if(e.target.id==='stateFilter')return refit();
  if(e.target.id==='amount'&&+$('#amount').value>0)customAmount=+$('#amount').value;
  if(e.target.id==='all'&&!$('#all').checked)$('#amount').value=customAmount;
  update();
 };
 syncTopics();update();
 $('#settings').onsubmit=e=>{
  e.preventDefault();update();if($('#launch').disabled)return;
  const n=+$('#amount').value;
  let arr,sessionTitle='Simulacro',origin;
  if(exam){
   const l=+$('#law').value;
   arr=shuffled([...balanced(lawPool(),l,'t'),...balanced(secPool(),n-l,'t')]);
  }else{
   const state=$('#stateFilter').value;
   arr=pool(picked,state,marked);
   if($('#order').value==='rand')arr=balanced(arr,n,picked.size===1?'unit':'t');
   else arr=arr.slice(0,n);
   sessionTitle=selectionTitle(picked,state,marked);
   origin=notesOrigin&&picked.size>0&&picked.has(notesOrigin.topic)?{url:notesOrigin.url,dy:notesOrigin.dy,rw:notesOrigin.rw}:undefined;
  }
  notesOrigin=null;
  if(cards)return startDeck(arr,origin);
  start(arr,sessionTitle,exam,+$('#minutes')?.value||0,+$('#penalty')?.value||0,$('#shuffle').checked,origin)
 };
}
let pending;
function start(arr,title,exam=false,minutes=0,penalty=0,mix=true,returnTo=undefined){
 if(!arr.length)return notify('No hay preguntas para practicar.');
 const launch=()=>{
  notesOrigin=null;
  const now=Date.now();
  db.run={mode:exam?'simulacro':'practica',title,ids:arr.map(q=>q.id),orders:arr.map(q=>mix?shuffled(q.o.map((_,i)=>i)):q.o.map((_,i)=>i)),i:0,picks:{},started:now,deadline:minutes?now+minutes*60000:0,penalty,done:false,...(returnTo?{returnTo}:{})};
  persist();go('sesion');
 };
 if(db.run&&!db.run.done){
  pending=launch;
  pop('Hay una sesión en curso',`<p>Al empezar otra sesión se sustituirá la anterior. Las respuestas ya corregidas en práctica se conservan.</p><div class="actions"><a href="#sesion" class="btn">Volver a la sesión</a>${button('replace','Empezar otra','btn primary')}</div>`);return;
 }
 launch();
}
function record(q,pick){
 const a=db.answers[q.id]??={ok:0,bad:0};
 a.last=pick===q.a;a[a.last?'ok':'bad']++;a.when=Date.now();
}
function gotoQuestion(i){
 const r=db.run;
 if(!r||r.done||i<0||i>=r.ids.length)return;
 r.i=i;persist();showRun();window.scrollTo(0,0);
}
function choose(index){
 const r=db.run;
 if(!r||r.done)return;
 if(r.deadline&&Date.now()>=r.deadline)return finish(true);
 const q=byId[r.ids[r.i]],v=r.orders[r.i][index];
 if(v===undefined)return;
 if(r.mode==='practica'){
  if(q.id in r.picks)return;
  record(q,v);
 }else if(r.picks[q.id]===v){delete r.picks[q.id];persist();showRun();return}
 r.picks[q.id]=v;persist();showRun();
 if(r.mode==='practica'){$('#feedback')?.scrollIntoView({block:'nearest'})}
}
function explanation(q,choice){
 const state=choice===undefined?'Solución':choice===q.a?'Respuesta correcta':'Respuesta incorrecta';
 return `<div id="feedback" aria-live="polite" class="explain ${choice!==undefined&&choice!==q.a?'error':''}"><b>${state}</b>${why(q)}${unitLink(q)}</div>`;
}
function showRun(){
 const r=db.run;if(!r)return;
 if(r.done)return results(r);
 const exam=r.mode==='simulacro',num=Object.keys(r.picks).length,n=r.ids.length,q=byId[r.ids[r.i]],pick=r.picks[q.id],checked=!exam&&pick!==undefined;
 main.innerHTML=`<div class="between sessionTitle"><a class="textLink" href="${r.returnTo?.url||'#inicio'}" ${r.returnTo?'data-return="1"':''}>${icon('left')} Guardar y salir</a><span>${r.title}</span><b class="row">${icon('time',17)}<span id="timer"></span></b></div>
 <div class="session"><section class="panel pad">
 <div class="between"><div class="actions">${badge(group(q),q.t>3?'green':'')}${badge(topics[q.t].name)}${originBadge(q)}</div>${mark(q)}</div>
 <h2 class="question"><span>${r.i+1}.</span> ${q.q}</h2>
 <div class="options">${r.orders[r.i].map((v,i)=>{
 const state=checked?(v===q.a?'correct':v===pick?'incorrect':''):v===pick?'selected':'';
 return button('choose',`<kbd>${'ABCDE'[i]}</kbd><span>${q.o[v]}</span>${state?icon(state==='incorrect'?'close':'check'):''}`,'option '+state,i,`aria-pressed="${v===pick}" ${checked?'disabled':''}`)
 }).join('')}</div>
 ${checked?explanation(q,pick):''}
 <div class="between controls">${button('jump',icon('left')+'Anterior','btn ghost',r.i-1,r.i===0?'disabled':'')}
 ${r.i===n-1?button('end','Terminar '+(exam?'simulacro':'test')+icon('check'),'btn primary'):button('jump',(checked||exam?'Siguiente':'Saltar')+icon('arrow'),'btn primary',r.i+1)}</div></section>
 <aside class="panel pad map"><div class="between"><strong>Preguntas</strong><span>${num} / ${n}</span></div>${bar(num,n)}
 <div class="numberGrid">${r.ids.map((id,i)=>button('jump',i+1,(''+(id in r.picks?(exam?'answered':r.picks[id]===byId[id].a?'correct':'incorrect'):'')+(i===r.i?' here':'')),i)).join('')}</div>
 <p class="minor">${exam?'Pulsa de nuevo una opción para dejarla en blanco. El reloj sigue en marcha al salir.':'Usa 1–5 para responder y las flechas para navegar.'}</p>
 ${button('end','Finalizar y corregir','btn full')}</aside></div>`;
 const grid=$('.numberGrid'),here=$('.here');
 if(grid&&here)grid.scrollTop=here.offsetTop-grid.offsetTop-grid.clientHeight/2+18;
 tick();
}
function tick(){
 const r=db.run;
 if(!r||r.done)return;
 if(r.deadline&&Date.now()>=r.deadline){finish(true);return}
 const el=$('#timer');if(el)el.textContent=clock(r.deadline?Math.ceil((r.deadline-Date.now())/1000):Math.floor((Date.now()-r.started)/1000));
}
function endDialog(){
 const r=db.run,n=r.ids.length-Object.keys(r.picks).length;
 pop('¿Terminar la sesión?',`<p>${n?'Quedan '+questionCount(n)+' sin responder. Las omisiones no restan.':'Has contestado todas las preguntas.'}</p><div class="actions">${button('close','Seguir revisando')}${button('finish','Ver resultados','btn primary')}</div>`);
}
function breakdown(r){
 const n=r.ids.length,seen=Object.keys(r.picks).length,ok=r.ids.filter(id=>byId[id].a===r.picks[id]).length,bad=seen-ok,blank=n-seen;
 return {n,ok,bad,blank,score:Math.max(0,10*(ok-bad*r.penalty)/n).toFixed(2).replace('.',',')};
}
function finish(timeout=false){
 const r=db.run;
 if(!r||r.done)return;
 if(r.mode==='simulacro')Object.entries(r.picks).forEach(([id,v])=>record(byId[id],v));
 r.done=true;r.timeout=timeout;r.ended=timeout?r.deadline:Date.now();
 db.history.unshift({...r,...breakdown(r),orders:undefined});
 db.history=db.history.slice(0,60);persist();modal.close();
 if(route==='sesion')render();else{render();notify('Tiempo agotado. El simulacro ya está corregido en Mi progreso.')}
}
let reviewed;
function results(r){
 reviewed=r;
 const {n,ok,bad,blank,score}=breakdown(r);
 const backNotes=r.returnTo?`<a href="${r.returnTo.url}" class="btn ${bad+blank?'':'primary'}" data-return="1">${icon('book',16)}Volver a los apuntes</a>`:'';
 main.innerHTML=header(r.timeout?'Se acabó el tiempo':'Resultados',r.title+' · '+date(r.ended)+' · '+clock(Math.floor((r.ended-r.started)/1000)))+
 `<section class="panel pad result"><div class="numbers">${[[score+' / 10','Nota orientativa'],[ok,'Aciertos'],[bad,'Fallos'],[blank,'En blanco']].map(([x,l])=>`<div><b>${x}</b><small>${l}</small></div>`).join('')}</div>
 <div class="actions">${bad+blank?button('repeat','Repasar fallos y omisiones','btn primary','bad'):''}${backNotes}${button('repeat','Repetir en práctica','btn','all')}<a href="#inicio" class="btn">Inicio</a></div></section>
 <div class="sectionHead"><h2>Corrección</h2><label class="inline"><input type="checkbox" id="onlymiss" ${reviewFilter?'checked':''}>Solo fallos y omisiones</label></div>
 <div class="feed">${r.ids.map((id,i)=>reviewFilter&&r.picks[id]===byId[id].a?'':entry(byId[id],r.picks[id],i+1)).join('')||empty('No hay fallos ni omisiones.')}</div>`;
 $('#onlymiss').onchange=e=>{reviewFilter=e.target.checked;results(r)};
}
function entry(q,choice,n){
 const status=n?(choice===undefined?badge('En blanco'):choice===q.a?badge('Acierto','green'):badge('Fallo','red')):'';
 return `<article class="panel item" id="item-${q.id}" tabindex="-1"><div class="between"><div class="actions">${status}<small>${topics[q.t].name}</small>${originBadge(q)}</div>${mark(q)}</div>
 <details><summary>${n?n+'. ':''}${q.q}${icon('right',17)}</summary>
 <div class="choices">${(n&&reviewed.orders?reviewed.orders[n-1]:q.o.map((_,i)=>i)).map((v,i)=>`<div class="${v===q.a?'good':v===choice?'bad':''}">${'ABCDE'[i]}. ${q.o[v]}${v===q.a?' ✓':''}${choice===v?' · Tu respuesta':''}</div>`).join('')}</div>${why(q)}
 <div class="actions">${unitLink(q)}${button('single','Practicar pregunta','textLink',q.id)}</div></details></article>`
}
function startDeck(arr,returnTo=undefined){
 if(!arr.length)return;
 deck={ids:arr.map(q=>q.id),i:0,flipped:false,...(returnTo?{returnTo}:{})};go('tarjetas/mazo');
}
function moveCard(step){
 if(!deck)return;
 const next=deck.i+step;
 if(next<0||next>=deck.ids.length)return;
 deck.i=next;deck.flipped=false;showCard();
 if($('.flash')?.getBoundingClientRect().top<0)window.scrollTo(0,0);
}
function showCard(){
 const d=deck,n=d.ids.length,q=byId[d.ids[d.i]];
 main.innerHTML=`<div class="flash"><div class="between"><div class="row"><a class="textLink" href="#tarjetas">${icon('left')} Mazos</a>${d.returnTo?`<a class="textLink" href="${d.returnTo.url}" data-return="1">${icon('book',15)}Volver a los apuntes</a>`:''}</div><b>Tarjeta ${d.i+1} / ${n}</b>${mark(q)}</div>${bar(d.i+1,n)}
 <button class="panel cardFace" data-action="flip"><span class="actions">${badge(topics[q.t].name,q.t>3?'green':'')}${originBadge(q)}</span><h2>${d.flipped?q.o[q.a]:q.q}</h2>
 ${d.flipped?why(q).replaceAll('<p','<span').replaceAll('</p>','</span>'):''}${!d.flipped&&/siguientes|opciones|no (?:es|se|pertenece|forma|suele)|incorrecta|falsa|cuál de est|estos casos|(?:medida|mecanismo) no|ejemplo de|cuáles de/i.test(q.q)?'<span class="hints">'+q.o.map(x=>'<span>'+x+'</span>').join('')+'</span>':''}<small>${icon('retry',16)} Pulsa para girar</small></button>
 ${d.flipped?`<div class="cardNotes">${unitLink(q)}</div>`:''}
 <div class="between controls cardNav">${button('cardMove',icon('left')+'<span>Anterior</span>','btn',-1,`aria-label="Tarjeta anterior" ${d.i===0?'disabled':''}`)}
 ${button('flip',icon('retry',16)+(d.flipped?'Ver pregunta':'Mostrar respuesta'),'btn ghost')}
 ${button('cardMove','<span>Siguiente</span>'+icon('right'),'btn primary',1,`aria-label="Tarjeta siguiente" ${d.i===n-1?'disabled':''}`)}</div>
 <p class="minor">Usa Espacio para girar la tarjeta y las flechas para desplazarte.</p></div>`;
}
const filterOptions=(map,k)=>Object.entries(map).sort(([a],[b])=>a==='any'?-1:b==='any'?1:0).map(([v,l])=>`<option value="${v}" ${k===v?'selected':''}>${l}</option>`).join('');
const searchIndex=Object.fromEntries(QUESTIONS.map(q=>[q.id,clean([q.q,...q.o,q.id,q.e,q.d,topics[q.t].name,originText(q)].join(' '))]));
const matches=(hay,terms)=>clean(terms).trim().split(/\s+/).every(t=>hay.includes(t));
function bank(value){
 page=1;
 const topic=Object.hasOwn(topics,value)?value:'any',term=Object.hasOwn(byId,value)?value:'';
 main.innerHTML=header(meta[route],({banco:'Abre un enunciado para consultar las opciones y la explicación.',guardadas:'Preguntas que has marcado para volver a ellas.',fallos:'Un acierto al practicar quita la pregunta de esta lista.'})[route])+
 `<div class="filters"><label class="find">${icon('search',17)}<input aria-label="Buscar en el banco" id="query" placeholder="Buscar preguntas" value="${term}"></label>
 <select aria-label="Tema" id="topicFilter">${filterOptions({any:'Todos los temas',law:'Legislación',security:'Seguridad'},topic)}${TOPICS.map(t=>`<option value="${t.id}" ${+topic===t.id?'selected':''}>${t.name}</option>`).join('')}</select>
 <select aria-label="Estado" id="status">${filterOptions({any:'Todos los estados',unseen:'Sin responder',seen:'Respondidas',saved:'Guardadas',wrong:'Falladas'},value)}</select>
 <select aria-label="Origen" id="originFilter">${filterOptions({any:'Todos los orígenes',exam:'De examen',near:'Parecidas a examen',daypo:'De Daypo',todo:'De examen y de Daypo',none:'Solo de práctica'},value)}${Object.entries(DAYPOS).map(([id,[name]])=>`<option value="${id}">${name}</option>`).join('')}${Object.entries(EXAMS).filter(([id])=>id!=='22d').map(([id,[name]])=>`<option value="${id}">Cayó en ${name.toLowerCase()}</option>`).join('')}</select></div>
 <p class="minor leyenda">${button('tags',icon('info',15)+'Qué significa cada etiqueta','textLink')}${route==='banco'?`<label class="inline"><input type="checkbox" id="old" ${db.old?'checked':''}> Incluir antiguas fuera del temario actual (${ANTIGUAS.length})</label>`:''}</p>
 <div id="matches"></div>`;
 if($('#old'))$('#old').onchange=e=>{db.old=e.target.checked;persist();page=1;filterBank()};
 $('.filters').oninput=()=>{page=1;filterBank()};filterBank();
}
let list=[];
function filterBank(){
 const t=$('#topicFilter').value,s=$('#status').value,o=$('#originFilter').value,term=$('#query').value.trim(),code=term.toUpperCase();
 list=QUESTIONS.filter(q=>(route!=='guardadas'||bookmarked(q.id))&&(route!=='fallos'||failed(q))&&
 (t==='any'||q.t===+t||(t==='law'&&q.t<=3)||(t==='security'&&q.t>3))&&
 (s==='any'||s==='saved'&&bookmarked(q.id)||s==='wrong'&&failed(q)||s==='unseen'&&latest(q)===undefined||s==='seen'&&latest(q)!==undefined)&&
 (o==='any'||o==='exam'&&kind(q)==='x'||o==='near'&&kind(q)==='c'||o==='daypo'&&from(q,'d').length||o==='todo'&&(inOrigin(q,'x')||inOrigin(q,'d'))||o==='none'&&kind(q)==='n'||q.f.some(f=>f[0]!=='r'&&(f[0]==='d'?f[1]:f[1].replace('d',''))===o))&&
 (byId[code]?q.id===code:(route!=='banco'||current(q))&&matches(searchIndex[q.id],term)));
 const total=Math.ceil(list.length/20);
 page=Math.max(1,Math.min(page,total));
 $('#matches').innerHTML=`<div class="between listHead"><b>${questionCount(list.length)}</b>${list.length?button('filtered',icon('play',15)+' Practicar selección','btn small primary'):''}</div>
 <div class="feed">${list.slice((page-1)*20,page*20).map(q=>entry(q)).join('')||empty('No hay preguntas en esta selección.','<a class="btn" href="#banco">Ver todo el banco</a>')}</div>
 ${total>1?`<div class="pager">${button('page',icon('left'),'btn',-1,page===1?'disabled':'')} ${page} / ${total} ${button('page',icon('right'),'btn',1,page===total?'disabled':'')}</div>`:''}`;
}
function search(){
 pop('Buscar en LSI',`<label class="find">${icon('search')}<input id="global" placeholder="Buscar temas, apartados o preguntas…" aria-label="Buscar en LSI" autofocus></label><div id="hits"></div>`,true);
 const update=()=>{
  const text=$('#global').value.trim(),id=text.toUpperCase();
  const qs=text?QUESTIONS.filter(q=>byId[id]?id===q.id:matches(searchIndex[q.id],text)):[];
  const chapters=TOPICS.filter(t=>matches(clean([t.name,t.sub,t.goal,t.diagram.title,t.diagram.result,...t.diagram.items.flatMap(row=>row.slice(1)),...t.lines.slice(0,t.lines.findIndex(l=>l.startsWith('+')))].join(' ').replaceAll('**','')),text));
  const parts=text?units.filter(u=>u.key===text||matches(u.body,text)).sort((a,b)=>Number(matches(clean(b.title),text))-Number(matches(clean(a.title),text))):[];
  $('#hits').innerHTML=chapters.map(t=>`<a href="#apuntes/${t.id}" class="line">${icon(t.icon)}${t.name}<em>Apuntes</em></a>`).join('')+
   parts.slice(0,12).map(u=>`<a href="${u.path}" class="line">${icon('book',17)}${u.key} · ${u.title}<em>${topics[u.topic].name}</em></a>`).join('')+qs.slice(0,12).map(q=>`<a href="#banco/${q.id}" class="line">${icon('clip',17)}${q.q}</a>`).join('')||empty('No hay coincidencias.');
 };
 $('#global').oninput=update;update();$('#global').focus();
}
let backTo=null;
function captureNotesPoint(url){
 const reader=$('.reader');
 return reader?{url,dy:-Math.round(reader.getBoundingClientRect().top),rw:Math.round(reader.clientWidth)}:{url};
}
function currentNotesUrl(id){return /^#apuntes\/\d+(\/\d+)?$/.test(location.hash)?location.hash:'#apuntes/'+id}
function rememberOrigin(link){
 if(link.dataset.return){
  pendingScroll=route==='tarjetas'?deck?.returnTo:route==='sesion'&&!db.run?.done?db.run?.returnTo:reviewed?.returnTo;
  return;
 }
 if(link.closest('#top'))notesOrigin=null;
 if(route==='apuntes'&&link.closest('.reader')&&/^#(practica|tarjetas)\/\d+$/.test(link.hash)){
  notesOrigin={topic:+link.hash.split('/')[1],...captureNotesPoint(currentNotesUrl(db.lastTopic))};
  return;
 }
 const q=link.dataset.q;
 if(!q)return;
 if(route==='tarjetas')backTo={url:'#tarjetas/mazo',label:'Volver a la tarjeta'};
 else if($('.result')){
  const index=db.history.findIndex(h=>h.ended===reviewed.ended&&h.started===reviewed.started);
  if(index>=0)backTo={url:'#progreso/'+index+'/'+q,label:'Ver corrección'};
 }
}
// Los ejemplos cambian solo la explicación visible. No afectan al historial de test.
const emphasis=s=>s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
function introduction(t){
 const {kind,title,items,result}=t.diagram;
 const [heading,...paragraphs]=t.lines.slice(0,t.lines.findIndex(l=>l.startsWith('+')));
 const rows=items.map(([symbol,name,detail,value])=>`<li>
  <span class="sketchSymbol">${kind==='log'?symbol:icon(symbol,20)}</span>
  <div><b>${name}${value==null?'':' · '+value+' %'}</b>
   ${value==null?'':`<div class="loadMeter" aria-hidden="true"><i style="width:${value}%"></i></div>`}
   <span>${detail}</span></div></li>`).join('');
 return `<section class="lead">
  <div><h2>${heading.slice(1)}</h2>${paragraphs.map(paragraph).join('')}</div>
  <figure class="sketch ${kind}"><figcaption>${title}</figcaption>
   <ol>${rows}</ol><div class="finding">${icon('bulb',18)}<span>${result}</span></div>
  </figure>
 </section>`;
}
function paragraph(line){
 if(line[0]==='!')return `<aside class="tip">${icon('info',19)}<div>${emphasis(line.slice(1))}</div></aside>`;
 return '<p>'+emphasis(line)+'</p>';
}
const exampleMath={
 mirror:n=>{
  const sum=700+n;
  const note=sum>1000?'Faltan '+(sum-1000)+' Mbit/s de capacidad. Podrían perderse tramas en la copia.':
   sum===1000?'Justo al límite. Cualquier sobrecarga adicional podría causar pérdidas.':'Quedan '+(1000-sum)+' Mbit/s de margen en la salida del sensor.';
  return ['700 + '+n+' = '+sum+' Mbit/s',note];
 },
 signal:n=>['−55 − ('+n+') = '+(-55-n)+' dB','Cuanto más se acerca el ruido a la potencia de la señal, menor es la diferencia. La intensidad de la señal por sí sola no indica la calidad.'],
 workers:n=>{
  const needed=n*20;
  const note=needed>150?'La demanda supera la capacidad en '+(needed-150)+'. Sin recursos adicionales podrían formarse colas o rechazarse solicitudes.':
   'La demanda media cabe en los 150 trabajadores, con un margen de '+(150-needed)+' para absorber variaciones.';
  return ['20 × '+n+' = '+needed+' peticiones simultáneas estimadas',note];
 },
 priority:n=>{
  const level=n%8,group=Math.floor(n/8);
  const names=['Emergency','Alert','Critical','Error','Warning','Notice','Informational','Debug'];
  return [n+' = 8 × '+group+' + '+level,'Categoría '+group+' y gravedad '+level+' ('+names[level]+'). Un filtro de Warning y más graves '+(level<=4?'lo conserva.':'lo descarta.')];
 }
};
const resultText=(label,explanation)=>`<b>${label}</b><span>${explanation}</span>`;
function demonstration(ex,forPrint=false){
 const titleId=forPrint?'':' id="exampleTitle"';
 const header=`<h4${titleId}>${icon('sliders',18)}${ex.title}</h4>`;
 if(ex.choices){
  const options=forPrint?'':ex.choices.map(([label],i)=>button('scenario',label,'scenario',i,'aria-pressed="'+(i===0)+'" aria-controls="scenario-'+i+'"')).join('');
  const answers=ex.choices.map(([label,value,note],i)=>`<div${forPrint?'':' id="scenario-'+i+'"'} class="outcome" ${!forPrint&&i?'hidden':''}><small>${label}</small>${resultText(value,note)}</div>`).join('');
  return `<section class="example">${header}${forPrint?'':`<div role="group" aria-labelledby="exampleTitle" class="scenarios">${options}</div>`}<div aria-live="polite">${answers}</div></section>`;
 }
 const {min,max,step,value,kind,suffix,label,description}=ex;
 return `<section class="example">${header}
  <div class="experiment"><div><p>${description}</p>
   <label${forPrint?'':' for="variable"'}>${label} <b${forPrint?'':' id="magnitude"'}>${value} ${suffix}</b></label>
   ${forPrint?'':`<input type="range" id="variable" min="${min}" max="${max}" step="${step}" value="${value}" aria-valuetext="${value} ${suffix}">`}</div>
  <output${forPrint?'':' for="variable"'} class="outcome">${resultText(...exampleMath[kind](value))}</output></div>
 </section>`;
}
function lesson(t){
 let html=introduction(t),table=false,unit=0,inserted=false;
 const sections=chapterUnits(t.id);
 for(const line of t.lines){
  const key=line[0],v=line.slice(1);
  if(!unit&&key!=='+')continue;
  if(key!=='='&&table){html+='</tbody></table></div>';table=false}
  if(key==='='){
   const row='<tr>'+v.split('|').map(x=>table?'<td>'+x+'</td>':'<th scope="col">'+x+'</th>').join('')+'</tr>';
   html+=table?row:'<div class="tableWrap"><table><thead>'+row+'</thead><tbody>';table=true;
  }else if(key==='+'){
   const u=sections[unit++];
   html+=`<h3><span>${u.key}</span>${v}</h3><p class="ideaP">${emphasis(VISUAL[u.key].i)}</p>`;
  }else if(key==='~'){
   if(!inserted&&unit===t.example.unit){html+=demonstration(t.example,true);inserted=true}
   const [q,a]=v.split('|');
   html+=`<details class="case" open><summary>${icon('zap',18)}<span><small>Caso práctico</small>${emphasis(q)}</span></summary><p><b>Solución</b> ${emphasis(a)}</p></details>`;
  }else html+=paragraph(line);
 }
 return html;
}
function allNotesHTML(only){
 const cover=only?'':`<section class="printCover">
  <h1>Legislación y Seguridad Informática</h1>
  <p class="objective">Temario completo de estudio · 11 temas</p>
  <div class="printToc">${['Legislación','Seguridad'].map((block,i)=>`<div><h2>${block}</h2><ol>${TOPICS.filter(t=>(t.id>3)===!!i).map(t=>`<li><span>${t.id}</span><div><b>${t.name}</b><small>${t.sub}</small></div></li>`).join('')}</ol></div>`).join('')}</div></section>`;
 const chapters=TOPICS.filter(t=>!only||t.id===only).map(t=>`<article class="panel reader ${only?'':'printChapter'}">
  <div class="kicker">${icon(t.icon,19)} ${group({t:t.id})} · Tema ${t.id}</div>
  <h1>${t.name}</h1><p class="objective">${t.goal}</p>${lesson(t)}</article>`).join('');
 return `<div id="allNotes" class="printBook">${cover}${chapters}</div>`;
}
let prevPrintTitle='';
function mountAllNotes(only){
 $('#allNotes')?.remove();
 main.insertAdjacentHTML('beforeend',allNotesHTML(only));
 main.classList.add('printingAll');
}
function sidebar(id,n=0){
 return `<div class="tocVeil" data-action="toc"></div>
 <aside class="panel toc" id="topicNav" aria-label="Temas"><div class="between tocHead"><h2>Temas</h2>${ib('toc','left','Ocultar temas','','aria-controls="topicNav"')}</div>
 ${TOPICS.map(x=>`${x.id===1||x.id===4?'<small>'+group({t:x.id})+'</small>':''}<a ${x.id===id?'class="current"':''} ${x.id===id&&!n?'aria-current="page"':''} href="#apuntes/${x.id}"><span>${x.id}</span>${x.name}</a>
 ${x.id===id?`<div class="sub">${chapterUnits(id).map(u=>`<a href="${u.path}" ${u.n===n?'aria-current="page"':''}>${u.title}${isRead(u.key)?icon('check',14):''}</a>`).join('')}</div>`:''}`).join('')}
 ${button('printAll',icon('print',15)+'Imprimir los 11 temas','tocPrint')}</aside>`;
}
function topBar(id,n=0){
 const back=backTo||(db.run&&!db.run.done?{url:'#sesion',label:'Volver al test'}:null);
 return `<div class="lectura">${button('toc',icon('panel',18)+'<span>Temas</span>','tocToggle','',`aria-expanded="${tocOpen()}" aria-controls="topicNav"`)}
 <nav class="puntos" aria-label="Apartados del tema">${chapterUnits(id).map(u=>`<a href="${u.path}" title="${u.key} · ${u.title}" aria-label="${u.key}, ${u.title}${isRead(u.key)?', estudiado':''}" class="${isRead(u.key)?'on':''}" ${u.n===n?'aria-current="page"':''}></a>`).join('')}</nav>
 ${back?`<a class="textLink" href="${back.url}">${icon('left',15)}${back.label}</a>`:n?button('full',icon('book',16)+`<span>${db.full?'Ver resumido':'Ver todo el texto'}</span>`,'textLink','',`aria-pressed="${db.full}"`):ib('print','print','Imprimir apuntes')}</div>`;
}
const shell=(id,n,body)=>resume()+`<div class="study ${db.toc?'':'collapsed'} ${mobileToc?'mobileOpen':''}">${sidebar(id,n)}<article class="reader ${id>3?'seg':'leg'}">${topBar(id,n)}${body}</article></div>`;
function notes(id){
 const t=topics[id],list=chapterUnits(id),next=list.find(u=>!isRead(u.key))||list[0];
 main.innerHTML=shell(id,0,`
 <header class="temaCab"><span class="temaIcono">${icon(t.icon,44)}</span><div><h1>${t.name}</h1><p class="objective">${t.goal}</p></div></header>
 <div class="actions temaBtns"><a class="btn primary" href="${next.path}">${icon('book',17)}${readCount(id)?'Seguir por '+next.key:'Empezar'}</a><a class="btn" href="#practica/${id}">${icon('clip',17)}Test del tema</a><a href="#tarjetas/${id}" class="btn">${icon('cards',17)}Tarjetas</a></div>
 ${introduction(t)}
 <h2 class="ideasTit">El tema en ${list.length} ideas</h2>
 <ol class="ideas">${list.map(u=>`<li><a href="${u.path}"><span class="punto ${isRead(u.key)?'on':''}">${isRead(u.key)?icon('check',16):u.n}</span><div><b>${u.title}</b><p>${emphasis(VISUAL[u.key].i)}</p></div>${icon('right',18)}</a></li>`).join('')}</ol>
 <div class="pasoPie">${topics[id-1]?`<a class="textLink" href="#apuntes/${id-1}">${icon('back')}${topics[id-1].name}</a>`:'<span></span>'}${topics[id+1]?`<a class="textLink" href="#apuntes/${id+1}">${topics[id+1].name} ${icon('arrow')}</a>`:'<a href="#simulacro" class="textLink">Hacer simulacro '+icon('arrow')+'</a>'}</div>`);
}
// Separa un párrafo largo en frases sin tocar el texto.
function sentences(line){
 const parts=line.split(/(?<=\.)\s+(?=(?:\*\*)?[A-ZÁÉÍÓÚÑ¿«])/);
 if(parts.length<3||parts.some(x=>x.split('**').length%2===0))return `<p>${emphasis(line)}</p>`;
 return `<ul class="frases">${parts.map(x=>`<li>${emphasis(x)}</li>`).join('')}</ul>`;
}
function unitLines(u){return topics[u.topic].lines.join('\n').split('\n+')[u.n].split('\n').slice(1)}
let foundTerm='';
function unitBody(u){
 const V=VISUAL[u.key],t=topics[u.topic],out=[],cases=[];
 let p=0,k=0,rows=[],group=[];
 const flushRows=()=>{if(rows.length){out.push(tablaVisual(V.t[k++],rows));rows=[]}};
 const flushGroup=()=>{if(group.length){out.push(`<div class="detalles">${group.join('')}</div>`);group=[]}};
 for(const line of unitLines(u)){
  const v=line.slice(1);
  if(line[0]==='='){flushGroup();rows.push(v.split('|'));continue}
  flushRows();
  if(line[0]==='~'){const [q,a]=v.split('|');cases.push(`<details class="case"><summary>${icon('zap',20)}<span><small>Piénsalo antes de abrir</small>${emphasis(q)}</span></summary><p>${emphasis(a)}</p></details>`);continue}
  if(line[0]==='!'){flushGroup();out.push(paragraph(line));continue}
  const open=db.full||(foundTerm&&matches(clean(line.replaceAll('**','')),foundTerm));
  group.push(`<details class="det" ${open?'open':''}><summary>${V.p[p++]}</summary><div>${sentences(line)}</div></details>`);
 }
 flushRows();flushGroup();foundTerm='';
 const demo=t.example.unit===u.n?demonstration(t.example):'';
 return `<div class="dibs">${V.v.map(dibujo).join('')}</div>${demo}${out.join('')}${cases.join('')}`;
}
function unitView(u){
 const list=chapterUnits(u.topic),prev=list[u.n-2],next=list[u.n],size=unitPool(u).length;
 main.innerHTML=shell(u.topic,u.n,`
 <header class="apCab"><a href="#apuntes/${u.topic}">${topics[u.topic].name}</a><h1><span>${u.key}</span>${u.title}</h1><p class="idea">${emphasis(VISUAL[u.key].i)}</p></header>
 ${unitBody(u)}
 <section class="prueba" id="prueba"></section>
 <div class="pasoPie">${prev?`<a class="btn ghost" href="${prev.path}">${icon('back',17)}Anterior</a>`:`<a class="btn ghost" href="#apuntes/${u.topic}">${icon('back',17)}Al tema</a>`}
 ${button('unitTest',icon('clip',17)+'Test · '+size,'btn',u.key,`aria-label="Test del apartado, ${questionCount(size)}"`)}
 ${button('done',icon('check',17)+(next?'Estudiado, siguiente':'Estudiado, volver al tema'),'btn primary',u.key)}
 ${isRead(u.key)?button('undone','Quitar de estudiados','textLink quitar',u.key):''}</div>`);
 quickCheck(u);lightRoute(0);
 const ex=topics[u.topic].example;
 if(ex.kind&&$('#variable'))$('#variable').oninput=e=>{
  const v=e.target.valueAsNumber,label=v+' '+ex.suffix;
  $('#magnitude').textContent=label;
  e.target.setAttribute('aria-valuetext',label);
  $('.example output').innerHTML=resultText(...exampleMath[ex.kind](v));
 };
}
// Resalta en el mapa el recorrido del caso elegido.
function lightRoute(i){
 const box=$('[data-rutas]');if(!box)return;
 const on=box.dataset.rutas.split('|')[i].split(' '),fig=box.closest('.dib');
 fig.classList.add('conRuta');
 for(const h of fig.querySelectorAll('[data-hilo]'))h.classList.toggle('activo',on.includes(h.dataset.hilo));
}
// Una pregunta suelta del apartado. Prioriza las falladas y las que no has visto.
let check;
function quickCheck(u,skip){
 const all=unitPool(u),rest=all.filter(q=>q.id!==skip);
 const from=rest.length?rest:all,first=from.filter(q=>latest(q)!==true);
 const q=shuffled(first.length?first:from)[0];
 check={u,q,order:shuffled(q.o.map((_,i)=>i)),pick:null,more:all.length>1};drawCheck();
}
function drawCheck(){
 const {q,order,pick,more}=check,done=pick!==null;
 $('#prueba').innerHTML=`<div class="between"><h2>¿Lo has pillado?</h2>${originBadge(q)}</div><p class="q">${q.q}</p><div class="options">${order.map((v,i)=>{
  const state=!done?'':v===q.a?'correct':v===pick?'incorrect':'';
  return button('check',`<kbd>${'ABCDE'[i]}</kbd><span>${q.o[v]}</span>${state?icon(state==='correct'?'check':'close'):''}`,'option '+state,v,done?'disabled':'');
 }).join('')}</div>${done?`<div class="explain ${pick===q.a?'':'error'}" role="status"><b>${pick===q.a?'Correcta':'No es esa'}</b>${why(q)}</div>${more?button('another','Otra pregunta','btn'):''}`:''}`;
}
function stats(){
 const a=Object.values(db.answers),ok=a.reduce((n,x)=>n+x.ok,0),bad=a.reduce((n,x)=>n+x.bad,0);
 main.innerHTML=header('Mi progreso','Se guarda en este navegador. El estado de una pregunta depende de tu última respuesta corregida.')+resume()+`
 <div class="split"><section class="panel pad progressBox">${progress()}</section><section class="panel pad"><h2>Actividad acumulada</h2><div class="numbers">
 ${[[ok+bad,'Respuestas'],[pct(ok,ok+bad)+'%','Acierto'],[db.history.length,'Sesiones'],[db.marks.length,'Guardadas']].map(([x,l])=>`<div><b>${x}</b><small>${l}</small></div>`).join('')}</div></section></div>
 <h2 class="sectionHead">Por tema</h2><section class="panel topics">${TOPICS.map(t=>{const x=tally(QUESTIONS.filter(q=>q.t===t.id));return `<a class="statRow" href="#banco/${t.id}">${topicIcon(t)}<div><b>${t.name}</b>${bar(x.ok,x.n)}</div><small>${x.ok} aciertos · ${x.bad} fallos · ${x.n-x.seen} sin ver</small></a>`}).join('')}</section>
 <h2 class="sectionHead">Últimas sesiones</h2><section class="panel pad">${db.history.length?db.history.map((h,i)=>button('history',`<div><b>${h.title}</b><small>${date(h.ended)} · ${h.ok} aciertos · ${h.bad} fallos · ${h.blank} en blanco</small></div><b>${h.score} / 10</b>${icon('right')}`,'line hist',i,h.ids?'':'disabled')).join(''):empty('Cuando completes un test, podrás revisar aquí sus resultados.')}</section>
 <div class="actions controls">${button('export','Exportar progreso')}${button('reset','Borrar progreso','btn ghost')}<input type="file" id="loadfile" accept=".json" hidden>${button('import','Importar progreso','btn ghost')}</div>`;
 $('#loadfile').onchange=async e=>{
  if(!e.target.files[0])return;
  try{
   const p=JSON.parse(await e.target.files[0].text());
   if(p.format!=='lsi-1'||!Array.isArray(p.marks)||!p.answers)throw Error();
   const fresh=initial();fresh.theme=db.theme;fresh.toc=db.toc;fresh.old=db.old;
   for(const q of QUESTIONS){
    const a=p.answers[q.id];if(a&&typeof a.last==='boolean'&&Number.isSafeInteger(a.ok)&&Number.isSafeInteger(a.bad)&&a.ok>=0&&a.bad>=0)fresh.answers[q.id]={last:a.last,ok:a.ok,bad:a.bad};
    if(p.marks.includes(q.id))fresh.marks.push(q.id);
    if(typeof p.cards?.[q.id]==='boolean')fresh.cards[q.id]=p.cards[q.id];
   }
   if(Array.isArray(p.read))fresh.read=units.filter(u=>p.read.includes(u.key)).map(u=>u.key);
   pending=()=>{db={...db,answers:fresh.answers,cards:fresh.cards,marks:fresh.marks,...(Array.isArray(p.read)?{read:fresh.read}:{})};persist();render();notify('Progreso importado')};
   pop('Importar progreso','<p>Se sustituirán las respuestas y las preguntas guardadas. El historial de sesiones se mantiene.</p>'+button('replace','Importar','btn primary'));
  }catch{notify('El archivo de progreso no es válido.')}
 };
}
function rapid(){
 main.innerHTML=header('Repaso exprés','Intenta recordar la respuesta antes de desplegar cada fila. Estos ejercicios no alteran las estadísticas.')+
 `<div class="between rapidTop"><div class="tabs">${['Legislación','Seguridad','Puertos'].map((l,i)=>button('rapidTab',l,rapidTab===i?'on':'',i)).join('')}</div>
 ${button('reveal','Mostrar todo','btn small')}</div><div class="rapid"></div>`;
 const ids=[[1,2,3],[4,5,6,7,8,9,10],[11]][rapidTab];
 const sets=ids.map(id=>{
  const t=topics[id];
  let cols=[],rows=[],unit=0;
  for(const l of t.lines){
   if(l.startsWith('+'))unit++;
   if(!l.startsWith('=')){cols=[];continue}
   const [label,...rest]=l.slice(1).replaceAll('**','').split('|');
   if(!cols.length){
    const u=unitIndex[id+'.'+unit];
    rows.push(`<a href="${u.path}" class="rapidLabel">${u.key} · ${label}</a>`);
    cols=rest;continue;
   }
   rows.push(`<details><summary>${label}${icon('right',16)}</summary><div>${rest.map((s,i)=>'<p><b>'+cols[i]+'</b> '+s+'</p>').join('')}</div></details>`);
  }
  return `<section class="panel pad"><div class="between">${topicIcon(t)}<h3>${t.name}</h3><a href="#apuntes/${id}" class="textLink" aria-label="Consultar ${t.name}">${icon('book')}</a></div>${rows.join('')}</section>`
 });
 const clues=[
  [['Avisos de brecha y autoridad de control','El encargado avisa al responsable sin dilación. El responsable notifica a la autoridad de ser posible en 72 h, salvo riesgo improbable.'],['Brecha con alto riesgo probable','Comunicación al afectado sin dilación indebida, salvo excepciones.'],['Ejercicio de derechos','Un mes como plazo ordinario de respuesta, con posible ampliación de otros dos.'],['IA de alto riesgo','Diez años para documentación del proveedor frente a seis meses como mínimo general para registros automáticos bajo control del operador.'],['Umbral de gran impacto GPAI','Más de 10²⁵ operaciones acumuladas en el entrenamiento según el art. 51.'],['VLOP y VLOSE','Al menos 45 millones de destinatarios activos mensuales de media en la Unión y designación de la Comisión.'],['Auditoría frente a informe de transparencia','En servicios de muy gran tamaño, al menos anual y al menos semestral respectivamente.']],
  [['CVE, CWE y CVSS','Caso concreto, clase de debilidad y métrica de severidad.'],['CAM frente a ARP','MAC y puerto físico en el switch frente a IPv4 y MAC en el equipo.'],['DNSSEC frente a DoT','Autenticidad e integridad de los datos frente a privacidad del canal hasta el resolvedor.'],['IDS frente a IPS','El primero alerta y el segundo puede bloquear en línea.'],['Firma frente a cifrado','Firma con la privada del emisor. Para confidencialidad, cifra con la pública del destinatario en el esquema de clave pública.'],['SSH y los dos ficheros de claves','known_hosts identifica servidores desde el cliente. authorized_keys autoriza claves de usuario en el servidor.']],
  [['Severidad syslog en orden','0 Emergency, 1 Alert, 2 Critical, 3 Error, 4 Warning, 5 Notice, 6 Informational, 7 Debug.'],['NTP frente a syslog','123 UDP sincroniza relojes y 514 UDP transporta registros tradicionales.'],['IPv4 frente a IPv6','Dirección de 32 bits y registro A frente a 128 bits y AAAA. Para vecinos, ARP frente a NDP.'],['Puertos dinámicos','IANA reserva 49152 a 65535 para uso dinámico o privado.']]
 ][rapidTab];
 $('.rapid').innerHTML=`<section class="panel pad"><div class="between"><span class="tile">${icon('zap')}</span><h3>Conceptos clave</h3></div>${clues.map(([k,v])=>'<details><summary>'+k+icon('right',16)+'</summary><div><p>'+v+'</p></div></details>').join('')}</section>`+sets.join('');
}
let rapidTab=0;
const actions={
 more,
 toc(){
  const box=$('.study');if(!box)return;
  if(isMobileToc()){mobileToc=!mobileToc;box.classList.toggle('mobileOpen',mobileToc)}
  else{db.toc=!db.toc;persist();box.classList.toggle('collapsed',!db.toc)}
  const open=tocOpen(),btn=$('.tocToggle');
  if(btn)btn.setAttribute('aria-expanded',String(open))
 },
 rapidTab:v=>{rapidTab=+v;rapid()},
 reveal:(v,b)=>{const open=b.textContent==='Mostrar todo';document.querySelectorAll('.rapid details').forEach(el=>el.open=open);b.textContent=open?'Ocultar todo':'Mostrar todo'},
 theme(){db.theme=db.theme==='dark'?'light':'dark';nav();persist()},
 search,close:()=>modal.close(),
 scenario:(v,el)=>{
  const box=el.closest('.example');
  for(const btn of box.querySelectorAll('.scenario'))btn.setAttribute('aria-pressed',String(btn===el));
  for(const panel of box.querySelectorAll('.outcome'))panel.hidden=panel.id!=='scenario-'+v;
  lightRoute(+v);
 },
 full(){
  db.full=!db.full;persist();
  document.querySelectorAll('.det').forEach(d=>d.open=db.full);
  const b=$('.lectura [data-action=full]');b.setAttribute('aria-pressed',String(db.full));b.querySelector('span').textContent=db.full?'Ver resumido':'Ver todo el texto';
 },
 done(key){
  if(!isRead(key))db.read.push(key);persist();
  const u=unitIndex[key],next=unitIndex[u.topic+'.'+(u.n+1)];
  go((next?next.path:'#apuntes/'+u.topic).slice(1));
 },
 undone(key){const y=window.scrollY;db.read=db.read.filter(k=>k!==key);persist();render();window.scrollTo(0,y);notify('Apartado pendiente otra vez')},
 check(v){check.pick=+v;record(check.q,+v);persist();drawCheck();const n=$('#prueba [data-action=another]');n?.focus({preventScroll:true})},
 another(){quickCheck(check.u,check.q.id);$('#prueba .option').focus({preventScroll:true})},
 tapar(v,el){
  const box=el.closest('.cuadro'),on=box.classList.toggle('tapado');
  el.setAttribute('aria-pressed',String(on));el.querySelector('span').textContent=on?'Destapar todo':'Tapar y repasar';
  for(const d of box.querySelectorAll('.dato')){d.classList.remove('visto');if(on){d.tabIndex=0;d.setAttribute('role','button');d.setAttribute('aria-label','Tapado. Pulsa para verlo.')}else{d.removeAttribute('tabindex');d.removeAttribute('role');d.removeAttribute('aria-label')}}
 },
 unitTest:key=>{
  const u=unitIndex[key];
  const origin=route==='apuntes'?captureNotesPoint(u.path):undefined;
  start(shuffled(unitPool(u)),u.key+' · '+u.title,false,0,0,true,origin);
 },
 tags(){
  const n=t=>QUESTIONS.filter(q=>t==='n'?kind(q)==='n':t==='c'?kind(q)==='c':from(q,t).length).length;
  pop('De dónde sale cada pregunta',`<dl class="etiquetas">
  <dt><span class="badge origen x">${icon('clip',13)}Examen · año</span><b>${n('x')}</b></dt><dd>La pregunta salió en ese examen. El enunciado o las opciones pueden estar adaptados, porque de algunos exámenes solo queda un resumen.</dd>
  <dt><span class="badge origen d">Daypo</span><b>${n('d')}</b></dt><dd>Está en uno de los tres Daypo de la asignatura. Sus autores dicen que recogen, en todo o en parte, preguntas de otros años, pero no indican de qué año. Si también consta en un examen, lleva las dos etiquetas.</dd>
  <dt><span class="badge origen c">Parecida a examen · año</span><b>${n('c')}</b></dt><dd>Ese mismo punto cayó en el examen indicado, pero la pregunta está escrita de otra forma.</dd>
  <dt><span class="badge origen n">No consta en examen</span><b>${n('n')}</b></dt><dd>Se escribió para repasar un apartado o viene de una recopilación sin fecha de examen. No aparece en los exámenes ni en los Daypo.</dd>
  <dt><span class="badge origen n">Fuera del temario actual</span><b>${ANTIGUAS.length}</b></dt><dd>Cayó hace años, sobre todo en 2009 y 2013/14, y trata materia que no está en los apuntes actuales. Solo sale si marcas la casilla de preguntas antiguas.</dd></dl>
  <p class="minor">El examen de 2022 lo reconstruyeron alumnos de memoria. Del de junio de 2016 no hay copia: se conoce por apuntes que citan el número de cada pregunta. Los de 2001 y 2009 son de años en que la asignatura tenía otro programa.</p>`);
 },
 single:id=>start([byId[id]],'Pregunta individual'),
 filtered:()=>start(list,'Selección del banco'),
 replace:()=>{modal.close();pending?.();pending=null},
 mark(id,el){
  if(bookmarked(id))db.marks=db.marks.filter(x=>x!==id);else db.marks.push(id);
  persist();nav();el.outerHTML=mark(byId[id]);if(route==='guardadas'||$('#status')?.value==='saved')filterBank();
  notify(bookmarked(id)?'Pregunta guardada':'Pregunta retirada de guardadas');
 },
 choose:v=>choose(+v),jump:v=>gotoQuestion(+v),end:endDialog,finish:()=>finish(false),
 repeat:v=>start(reviewed.ids.filter(id=>v==='all'||reviewed.picks[id]!==byId[id].a).map(id=>byId[id]),'Repaso',false,0,0,true,reviewed.returnTo),
 flip:()=>{deck.flipped=!deck.flipped;showCard()},cardMove:v=>moveCard(+v),
 page:v=>{page+=+v;filterBank();window.scrollTo(0,0)},
 print(){
  const t=topics[db.lastTopic];
  pop('Imprimir apuntes',`<p>Elige si quieres imprimir solo el tema actual o reunir todo el temario en un único documento.</p><div class="actions">${button('printTopic',icon('print',16)+'Tema '+t.id,'btn')}${button('printAll',icon('book',16)+'Los 11 temas','btn primary')}</div>`);
 },
 printTopic:()=>{modal.close();mountAllNotes(db.lastTopic);window.print()},
 printAll:()=>{
  modal.close();
  prevPrintTitle=document.title;document.title='Apuntes completos · LSI';
  mountAllNotes();window.print();
 },
 history:v=>go('progreso/'+v),
 reset(){
  pop('¿Borrar todo tu progreso?',`<p>Se borrarán resultados, historial, sesión en curso y preguntas guardadas en este navegador.</p><div class="actions">${button('close','Cancelar')}${button('confirmReset','Borrar todo','btn danger')}</div>`);
 },
 confirmReset:()=>{db={...initial(),theme:db.theme,toc:db.toc,full:db.full,old:db.old};deck=null;persist();render()},
 export(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({format:'lsi-1',answers:db.answers,marks:db.marks,read:db.read})],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='LSI-progreso.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  notify('Exportados respuestas, guardadas y apartados estudiados. El historial queda en este navegador.');
 },
 import:()=>$('#loadfile').click()
};
function uncover(el){el.classList.add('visto');el.removeAttribute('aria-label')}
document.addEventListener('click',e=>{
 const cover=e.target.closest('.tapado .dato');if(cover)return uncover(cover);
 const a=e.target.closest('a[href^="#"]');
 if(a?.hash==='#content'){e.preventDefault();main.focus();return}
 if(a){if(a.closest('#hits'))foundTerm=$('#global').value.trim();if(mobileToc){mobileToc=false;$('.study')?.classList.remove('mobileOpen')}rememberOrigin(a);modal.close();if(a.hash===location.hash&&a.hash!=='#content')render();return}
 const b=e.target.closest('[data-action]');if(!b)return;
 actions[b.dataset.action]?.(b.dataset.value,b);
});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&mobileToc&&!modal.open){
  mobileToc=false;$('.study')?.classList.remove('mobileOpen');
  const btn=$('.tocToggle');if(btn){btn.setAttribute('aria-expanded','false');btn.focus()}
  return;
 }
 if((e.key==='Enter'||e.key===' ')&&e.target.matches?.('.tapado .dato')){e.preventDefault();uncover(e.target);return}
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!modal.open)search();return}
 if(modal.open||e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.target.matches('input,select,textarea'))return;
 const r=db.run;
 if(route==='sesion'&&r&&!r.done){
  if(/^[1-5a-e]$/i.test(e.key))choose(isNaN(+e.key)?'abcde'.indexOf(e.key.toLowerCase()):+e.key-1);
  if(e.key==='ArrowRight')gotoQuestion(r.i+1);
  if(e.key==='ArrowLeft')gotoQuestion(r.i-1);
 }
 if(route==='apuntes'&&/^Arrow(Left|Right)$/.test(e.key)&&!e.target.closest?.('.dato')){
  const now=/^#apuntes\/(\d+)(?:\/(\d+))?$/.exec(location.hash);
  const to=now&&unitIndex[now[1]+'.'+(+(now[2]||0)+(e.key==='ArrowRight'?1:-1))];if(to)go(to.path.slice(1));
 }
 if(route==='tarjetas'&&$('.cardFace')){
  if(e.code==='Space'){e.preventDefault();actions.flip()}
  if(e.key==='ArrowRight'){e.preventDefault();moveCard(1)}
  if(e.key==='ArrowLeft'){e.preventDefault();moveCard(-1)}
 }
});
let foldedCases=[];
function unfoldCases(){
 if(!foldedCases.length){
  foldedCases=[...document.querySelectorAll('.case:not([open])')];
  foldedCases.forEach(el=>el.open=true);
 }
}
window.addEventListener('beforeprint',()=>{if(route==='apuntes'&&!$('#allNotes'))mountAllNotes(db.lastTopic);unfoldCases()});
window.addEventListener('afterprint',()=>{
 foldedCases.forEach(el=>el.open=false);foldedCases=[];
 if(location.hash!=='#apuntes/todo'){$('#allNotes')?.remove();main.classList.remove('printingAll')}
 if(prevPrintTitle){document.title=prevPrintTitle;prevPrintTitle=''}
});
window.addEventListener('hashchange',render);
window.addEventListener('focus',tick);
setInterval(tick,500);render();
