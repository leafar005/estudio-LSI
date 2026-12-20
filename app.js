'use strict';
const $=s=>document.querySelector(s), main=$('main'), modal=$('#modal');
const byId=Object.fromEntries(QUESTIONS.map(q=>[q.id,q]));
const topics=Object.fromEntries(TOPICS.map(t=>[t.id,t]));
const normal=QUESTIONS.filter(q=>!q.old);
const storageKey='lsi.study.1';
const initial=()=>({theme:'dark',marks:[],answers:{},history:[],cards:{},run:null,collapsed:false});
let db=initial(),volatile=false;
try{Object.assign(db,JSON.parse(localStorage.getItem(storageKey)||'{}'))}catch{volatile=true}
const persist=()=>{try{localStorage.setItem(storageKey,JSON.stringify(db))}catch{volatile=true}};
let noticeTimer;
function notify(msg){$('#notice').textContent=msg;$('#notice').classList.add('show');clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>$('#notice').classList.remove('show'),3100)}
const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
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
const localDocs=()=>location.protocol==='file:'&&db.localDocs===true;
function pdf(s,p=1,label=''){
 const title=label||DOCS[s].name+' · p. '+p;
 if(localDocs())return `<a class="doclink" target="_blank" rel="noopener" href="pdf/${s}.pdf#page=${p}">${icon('pdf',15)}${title}${icon('send',13)}</a>`;
 return button('citation',icon('book',15)+(label?'Ver referencia':title),'doclink',s+'-'+p);
}
const ext=(url,title)=>`<a class="doclink" target="_blank" rel="noopener noreferrer" href="${url}">${title} ${icon('send',14)}</a>`;
const qSource=q=>q.g==='daypo'?'Daypo · '+(q.s===3?'Legislación ':'Seguridad ')+q.id.slice(1):q.g==='aula'?'Caso de aula':q.g==='archivo'?'Auditoría':q.g==='2024'?'Recopilación 2024':q.g==='2016'?'Apuntes · 2016':'Examen '+q.g;
function reference(q){
 const special={L1:-1,L2:6,L25:3,E65:1,E66:6,E67:6,E69:7,E70:6,E71:7,E81:5,E82:8,F24:6,F25:6,F26:6,F27:8,H21:25,S69:-1,S119:26,H9:27,S14:14,S16:-1,S56:18,S57:18,S135:19,S140:14,S163:14,S33:28,S47:28,F1:20,F14:22,F15:21,F18:17,S157:16,S158:16,S154:16,S155:16,S133:23,S136:23,S143:25,S126:19,S127:24,S124:21};
 let n=special[q.id]??({1:0,2:2,3:4,8:15})[q.t];
 if(q.s===4&&+q.id.slice(1)>=59&&+q.id.slice(1)<=63)n=11;
 if(q.s===4&&q.id!=='S119'&&+q.id.slice(1)>=111&&+q.id.slice(1)<=123)n=13;
 if(n==null||n<0||!LINKS[n])return '';
 const [label,url]=LINKS[n];return ext(url,label);
}
const src=q=>`<div class="sources">${pdf(q.s,q.p)}${q.r?pdf(...q.r):''}${reference(q)}</div>`;
const bookmarked=id=>db.marks.includes(id);
const mark=q=>ib('mark','bookmark',bookmarked(q.id)?'Quitar de guardadas':'Guardar pregunta',q.id,bookmarked(q.id)?'marked':'');
const latest=q=>db.answers[q.id]?.last;
const failed=q=>latest(q)===false;
const tally=arr=>{const ok=arr.filter(q=>latest(q)===true).length,bad=arr.filter(failed).length;return {ok,bad,n:arr.length,seen:ok+bad}};
const group=q=>q.t<=3?'Legislación':'Seguridad';
const topicIcon=t=>`<span class="tile ${t.id>3?'green':''}">${icon(t.icon,21)}</span>`;
const bar=(n,m)=>`<div class="bar" aria-label="${n} de ${m}"><i style="width:${m?n/m*100:0}%"></i></div>`;
const header=(h,p='')=>`<div class="heading"><h1>${h}</h1>${p?'<p>'+p+'</p>':''}</div>`;
const empty=(msg,cta='')=>`<div class="empty">${icon('book',32)}<p>${msg}</p>${cta}</div>`;
const navItems=[['inicio','home','Inicio'],['practica','target','Practicar'],['simulacro','clip','Simulacro'],['tarjetas','cards','Tarjetas'],['repaso','zap','Repaso exprés'],['apuntes','book','Apuntes'],['banco','bank','Banco de preguntas'],['guardadas','bookmark','Guardadas'],['fallos','retry','Repasar fallos'],['progreso','stats','Mi progreso'],['fuentes','folder','Fuentes']];
const meta=Object.fromEntries(navItems.map(([k,i,l])=>[k,l]));
let route,homeTab=0,reviewFilter=false,deck,page=1;
function nav(){
 document.documentElement.dataset.theme=db.theme;
 document.body.classList.toggle('collapsed',db.collapsed);
 const current=route==='sesion'?db.run?.mode:route;
 $('#rail').innerHTML=`<a href="#inicio" class="brand" aria-label="LSI Estudio · Inicio"><img src="marca.svg" alt="" width="34"><b>LSI</b><span>Estudio</span></a>
 <nav>${navItems.map(([id,i,l],n)=>([0,5,9].includes(n)?`<small>${({0:'Estudio',5:'Biblioteca',9:'Seguimiento'})[n]}</small>`:'')+`<a href="#${id}" title="${l}" class="${current===id?'active':''}" ${current===id?'aria-current="page"':''}>${icon(i)}<span>${l}</span>${id==='guardadas'||id==='fallos'?'<em>'+(id==='guardadas'?db.marks.length:QUESTIONS.filter(failed).length)+'</em>':''}</a>`).join('')}</nav>
 <div class="footer">${icon('grad',23)}<div><strong>FIC · UDC</strong><small>Curso 2026 / 27</small></div></div>`;
 $('#top').innerHTML=`<div class="row">${ib('menu','panel','Mostrar u ocultar menú')}<b>${meta[current]||'Estudio'}</b></div><div class="row">${button('search',icon('search',17)+'<span>Buscar en LSI…</span><kbd>Ctrl K</kbd>','searchBtn')}${ib('theme',db.theme==='dark'?'sun':'moon','Cambiar tema')}</div>`;
}
function go(hash){if(location.hash==='#'+hash)render();else location.hash=hash}
function render(){
 modal.close();document.body.classList.remove('open');
 const [id='inicio',value='']=location.hash.slice(1).split('/');
 route=Object.hasOwn(meta,id)||id==='sesion'?id:'inicio';
 nav();main.className='';
 if(route==='inicio')home();
 if(route==='repaso')rapid();
 if(route==='practica'||route==='simulacro'||route==='tarjetas'){
  if(route==='tarjetas'&&value==='mazo'&&deck)showCard();
  else setup(value==='mazo'?'':value);
 }
 if(route==='apuntes')notes(+value||1);
 if(['banco','guardadas','fallos'].includes(route))bank(value);
 if(route==='progreso')stats();
 if(route==='fuentes')sources();
 if(route==='sesion'){reviewFilter=false;if(!db.run)return go('practica');showRun()}
 document.title=(meta[route]||'Sesión')+' · LSI';
 if(volatile)main.insertAdjacentHTML('afterbegin','<p class="tip">El navegador no permite guardar el progreso. Esta sesión solo se conserva en memoria.</p>');
 window.scrollTo(0,0);main.focus({preventScroll:true});
}
function resume(){
 const r=db.run;
 if(!r||r.done)return '';
 return `<div class="resume row">${icon('time')}<div><b>${r.title} en curso</b> · ${Object.keys(r.picks).length} de ${r.ids.length} respondidas</div><a href="#sesion">Continuar ${icon('arrow',16)}</a></div>`;
}
function home(){
 main.innerHTML=`${resume()}<section class="hero"><img class="illustration" src="portada.svg" alt="">
 <div class="heroCopy"><div class="eyebrow"><i></i>Curso 2026 / 27</div>
 <h1>Legislación y<br>Seguridad Informática</h1>
 <p>${icon('layers',17)} ${TOPICS.length} temas <span>·</span> ${icon('bank',16)} ${QUESTIONS.length} preguntas <span>·</span> ${icon('book',17)} 13 fuentes</p>
 <div class="actions">${button('quick',icon('play',17)+'Practicar ahora','btn primary','mixed')}<a class="btn" href="#simulacro">${icon('clip',17)}Simulacro</a></div></div></section>
 <div class="dash"><section><div class="sectionHead"><h2>Temario</h2><div class="tabs">${['Todo','Legislación','Seguridad'].map((l,i)=>button('tab',l,i===homeTab?'on':'',i)).join('')}</div></div>
 <div class="panel topics">${TOPICS.filter(t=>!homeTab||(t.id<=3?1:2)===homeTab).map(topicRow).join('')}</div></section>
 <div class="railRight"><section class="panel progressBox">${progress()}</section>
 <section class="panel daybox"><div class="between"><h2>Tests de Daypo</h2><span class="micro">v2025</span></div>
 ${['Legislación','Seguridad'].map((s,i)=>`<a href="#practica/${i?'ds':'dl'}"><span class="tile ${i?'green':''}">${icon(i?'shield':'scale',21)}</span><div><b>${s}</b><small>${i?165:60} preguntas</small></div>${icon('right',17)}</a>`).join('')}</section>
 <a href="#tarjetas" class="panel miniCard">${icon('cards',24)}<div><b>Repaso con tarjetas</b><small>Memoriza conceptos clave</small></div>${icon('right',17)}</a></div></div>`;
}
function topicRow(t){
 const {ok,n}=tally(normal.filter(q=>q.t===t.id));
 return button('topic',`${topicIcon(t)}<div class="topicText"><small>Tema ${('0'+t.id).slice(-2)} · ${t.id>3?'Seguridad':'Legislación'}</small><b>${t.name}</b></div><div class="topicRight"><small>${questionCount(n)}</small>${bar(ok,n)}</div>${icon('right',17)}`,'topic',t.id);
}
function progress(){
 const {ok,bad,n,seen}=tally(QUESTIONS);
 return `<div class="between"><h2>Tu progreso</h2><a href="#progreso" aria-label="Ver mi progreso">${icon('arrow',20)}</a></div><div class="chart">
 <div class="donut" style="--ok:${ok*360/n}deg;--seen:${seen*360/n}deg"><div><strong>${pct(seen,n)}%</strong><small>Visto</small></div></div>
 <div class="legend">${[['Acertadas',ok],['Falladas',bad],['Sin ver',n-seen]].map(([l,x])=>`<div><i></i>${l}<b>${x}</b></div>`).join('')}</div></div>
 <div class="between minor"><span>Preguntas respondidas</span><strong>${seen} / ${n}</strong></div>${bar(seen,n)}`;
}
function pop(title,body,wide=false){
 modal.className=wide?'wide':'';
 modal.innerHTML=`<div class="between dialogHead"><h2 id="modalTitle">${title}</h2>${ib('close','close','Cerrar')}</div>${body}`;
 modal.showModal();
}
function topicDialog(id){
 const t=topics[id],n=normal.filter(q=>q.t===+id).length;
 pop(t.name,`<p>${t.sub} · ${questionCount(n)}</p>`+[['practica','target','Practicar preguntas'],['apuntes','book','Leer apuntes'],['tarjetas','cards','Repasar con tarjetas'],['banco','bank','Ver en el banco']].map(([k,i,l])=>`<a class="line" href="#${k}/${id}">${icon(i)}${l}${icon('right',17)}</a>`).join(''))
}
const groups={mixed:'Todo el temario',law:'Legislación',security:'Seguridad',dl:'Daypo · Legislación',ds:'Daypo · Seguridad',aula:'Casos del aula virtual',exam:'Exámenes y recopilaciones',wrong:'Fallos pendientes',saved:'Guardadas',unseen:'Sin responder',weak:'Tarjetas por repasar',old:'Archivo histórico'};
const groupSelect=sel=>Object.entries(groups).map(([v,l])=>`<option value="${v}" ${sel===v?'selected':''}>${l}</option>`).join('')+'<optgroup label="Temas">'+TOPICS.map(t=>`<option value="${t.id}" ${+sel===t.id?'selected':''}>${t.id}. ${t.name}</option>`).join('')+'</optgroup>';
const examGroup=q=>!['aula','daypo','archivo'].includes(q.g);
function pool(k){
 const a=['saved','wrong','old','weak'].includes(k)?QUESTIONS:normal;
 return a.filter(q=>({mixed:true,law:q.t<4,security:q.t>3,dl:q.s===3,ds:q.s===4,exam:examGroup(q),aula:q.g==='aula',wrong:failed(q),saved:bookmarked(q.id),unseen:latest(q)===undefined,old:q.old,weak:db.cards[q.id]===false})[k]||q.t===+k);
}
function setup(value){
 const exam=route==='simulacro',cards=route==='tarjetas';
 const pick=Object.hasOwn(groups,value)||Object.hasOwn(topics,value)?value:'mixed',day=['dl','ds'].includes(pick);
 main.innerHTML=resume()+header(exam?'Simulacro de examen':cards?'Tarjetas de repaso':'Configura tu test',exam?'Una respuesta por pregunta. Puedes volver atrás y corregir al terminar.':cards?'Intenta responder antes de girar la tarjeta. Marca las que quieras repetir.':'Recibe la solución razonada al elegir una respuesta.')+
 `<div class="split"><section class="panel pad"><form id="settings">
 ${!exam?`<label>Selección<select id="pick">${groupSelect(pick)}</select></label><div class="minor" id="available"></div>`:''}
 <div class="formGrid"><label>Número de preguntas<input id="amount" type="number" min="1" value="${exam?30:day?pool(pick).length:10}" required></label>
 ${exam?`<label>De Legislación<input type="number" id="law" min="0" value="7" required></label><label>Minutos (0 sin límite)<input type="number" id="minutes" min="0" max="480" value="30" required></label>
 <label>Resta por fallo<select id="penalty"><option value="0">Sin penalización</option><option value="0.25">−¼</option><option value="0.3333333333333333" selected>−⅓</option><option value="0.5">−½</option><option value="1">−1</option></select></label>`:`<label>Orden<select id="order"><option value="rand">Aleatorio</option><option value="fixed" ${day?'selected':''}>Del banco</option></select></label>`}
 </div>
 ${exam?'<p id="allocation"></p>':`<label class="inline"><input type="checkbox" id="all" ${day?'checked':''}> Incluir todas las de la selección</label>`}
 ${!cards?'<label class="inline"><input type="checkbox" id="shuffle" checked> Mezclar las opciones de respuesta</label>':''}
 <p class="tip" id="warning" hidden></p>
 <button class="btn primary" id="launch">${icon('play',17)}${exam?'Empezar simulacro':cards?'Abrir mazo':'Empezar test'}</button>
 </form></section>
 <section class="panel pad info"><h2>${exam?'Cómo se calcula la nota':cards?'Cómo repasar':'Sesiones rápidas'}</h2>
 ${exam?`<p>Cada acierto suma un punto y cada omisión vale cero. Se resta la penalización elegida por cada fallo y se convierte a una escala de 0 a 10, con mínimo 0.</p><p>El aula especifica siete preguntas jurídicas con el mismo peso que las técnicas. El total, el tiempo y la resta son ajustes de práctica y no una convocatoria oficial.</p>${pdf(1,6)}`:cards?`<p>Usa la barra espaciadora para girar una tarjeta. Pulsa 1 para repetirla o 2 si ya la sabes.</p><p>La valoración de las tarjetas se guarda aparte. No altera la nota de tus tests.</p><a class="line" href="#tarjetas/weak">Por repasar · ${pool('weak').length}${icon('right')}</a>`:
 [['dl','scale','Daypo · Legislación'],['ds','shield','Daypo · Seguridad'],['exam','clip','Exámenes anteriores'],['aula','book','Casos del aula'],['wrong','retry','Repasar fallos']].map(([v,i,l])=>`<a href="#practica/${v}" class="line">${icon(i)}${l}<em>${pool(v).length}</em></a>`).join('')}
 </section></div>`;
 const update=()=>{
  const size=+$('#amount').value, law=+$('#law')?.value;
  let error='';
  if(exam){
   const a=pool('law').length,b=pool('security').length;
   $('#amount').max=a+b;$('#law').max=Math.min(size,a);
   $('#allocation').textContent=law+' de Legislación y '+Math.max(0,size-law)+' de Seguridad.';
   if(law>a||size-law>b||law>size)error='No hay suficientes preguntas para ese reparto. Hay '+a+' de Legislación y '+b+' de Seguridad.';
  }else{
   const total=pool($('#pick').value).length;
   $('#available').textContent=questionCount(total)+' disponibles';
   $('#amount').max=Math.max(1,total);$('#amount').disabled=$('#all').checked;
   if($('#all').checked||size>total)$('#amount').value=total;
   if(!total)error='No hay preguntas en esta selección. Elige otra para continuar.';
  }
  $('#warning').textContent=error;$('#warning').hidden=!error;$('#launch').disabled=!!error;
 };
 if(!exam)$('#pick').onchange=()=>{
  const day=['dl','ds'].includes($('#pick').value);
  $('#all').checked=day;$('#order').value=day?'fixed':'rand';$('#amount').value=10;update();
 };
 $('#settings').oninput=e=>{if(e.target.id==='all'&&!$('#all').checked)$('#amount').value=10;update()};update();
 $('#settings').onsubmit=e=>{
  e.preventDefault();update();if($('#launch').disabled)return;
  const n=+$('#amount').value;
  let arr;
  if(exam){
   const l=+$('#law').value;
   arr=shuffled([...shuffled(pool('law')).slice(0,l),...shuffled(pool('security')).slice(0,n-l)]);
  }else{
   arr=pool($('#pick').value);
   if($('#order').value==='rand')arr=shuffled(arr);
   arr=arr.slice(0,n);
  }
  if(cards)return startDeck(arr);
  start(arr,exam?'Simulacro':groups[$('#pick').value]||topics[$('#pick').value].name,exam,+$('#minutes')?.value||0,+$('#penalty')?.value||0,$('#shuffle').checked)
 };
}
let pending;
function start(arr,title,exam=false,minutes=0,penalty=0,mix=true){
 if(!arr.length)return notify('No hay preguntas para practicar.');
 const launch=()=>{
  const now=Date.now();
  db.run={mode:exam?'simulacro':'practica',title,ids:arr.map(q=>q.id),orders:arr.map(q=>mix?shuffled(q.o.map((_,i)=>i)):q.o.map((_,i)=>i)),i:0,picks:{},started:now,deadline:minutes?now+minutes*60000:0,penalty,done:false};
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
 if(r.done)return;
 if(r.deadline&&Date.now()>=r.deadline)return finish(true);
 const q=byId[r.ids[r.i]],v=r.orders[r.i][index];
 if(v===undefined)return;
 if(r.mode==='practica'){
  if(q.id in r.picks)return;
  record(q,v);
 }else if(r.picks[q.id]===v){delete r.picks[q.id];persist();showRun();return}
 r.picks[q.id]=v;persist();showRun();
 if(r.mode==='practica'){nav();$('#feedback')?.scrollIntoView({block:'nearest'})}
}
function explanation(q,choice){
 const state=choice===undefined?'Solución':choice===q.a?'Respuesta correcta':'Respuesta incorrecta';
 return `<div id="feedback" aria-live="polite" class="explain ${choice!==undefined&&choice!==q.a?'error':''}"><b>${state}</b><p>${q.e}</p><a class="notesLink" href="#apuntes/${q.t}">${icon('book',16)}${topics[q.t].name}</a>${src(q)}</div>`;
}
function showRun(){
 const r=db.run;if(!r)return;
 if(r.done)return results(r);
 const exam=r.mode==='simulacro',num=Object.keys(r.picks).length,n=r.ids.length,q=byId[r.ids[r.i]],pick=r.picks[q.id],checked=!exam&&pick!==undefined;
 main.innerHTML=`<div class="between sessionTitle"><a class="textLink" href="#inicio">${icon('left')} Guardar y salir</a><span>${r.title}</span><b class="row">${icon('time',17)}<span id="timer"></span></b></div>
 <div class="session"><section class="panel pad">
 <div class="between"><div class="actions">${badge(group(q),q.t>3?'green':'')}${badge(qSource(q))}${q.old?badge('Archivo'):''}</div>${mark(q)}</div>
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
 main.innerHTML=header(r.timeout?'Se acabó el tiempo':'Resultados',r.title+' · '+date(r.ended)+' · '+clock(Math.floor((r.ended-r.started)/1000)))+
 `<section class="panel pad result"><div class="numbers">${[[score+' / 10','Nota orientativa'],[ok,'Aciertos'],[bad,'Fallos'],[blank,'En blanco']].map(([x,l])=>`<div><b>${x}</b><small>${l}</small></div>`).join('')}</div>
 <div class="actions">${bad+blank?button('repeat','Repasar fallos y omisiones','btn primary','bad'):''}${button('repeat','Repetir en práctica','btn','all')}<a href="#inicio" class="btn">Inicio</a></div></section>
 <div class="sectionHead"><h2>Corrección</h2><label class="inline"><input type="checkbox" id="onlymiss" ${reviewFilter?'checked':''}>Solo fallos y omisiones</label></div>
 <div class="feed">${r.ids.map((id,i)=>reviewFilter&&r.picks[id]===byId[id].a?'':entry(byId[id],r.picks[id],i+1)).join('')||empty('No hay fallos ni omisiones.')}</div>`;
 $('#onlymiss').onchange=e=>{reviewFilter=e.target.checked;results(r)};
}
function entry(q,choice,n){
 const status=n?(choice===undefined?badge('En blanco'):choice===q.a?badge('Acierto','green'):badge('Fallo','red')):'';
 return `<article class="panel item"><div class="between"><div class="actions">${status}${badge(qSource(q),q.t>3?'green':'')}${q.old?badge('Archivo'):''}<small>${q.id} · ${topics[q.t].name}</small></div>${mark(q)}</div>
 <details><summary>${n?n+'. ':''}${q.q}${icon('right',17)}</summary>
 <div class="choices">${(n&&reviewed.orders?reviewed.orders[n-1]:q.o.map((_,i)=>i)).map((v,i)=>`<div class="${v===q.a?'good':v===choice?'bad':''}">${'ABCDE'[i]}. ${q.o[v]}${v===q.a?' ✓':''}${choice===v?' · Tu respuesta':''}</div>`).join('')}</div><p>${q.e}</p>
 <div class="actions"><a class="notesLink" href="#apuntes/${q.t}">${icon('book',16)} Ver apuntes</a>${button('single','Practicar pregunta','textLink',q.id)}</div>${src(q)}</details></article>`
}
function startDeck(arr){
 if(!arr.length)return;
 deck={ids:arr.map(q=>q.id),i:0,flipped:false,retry:[]};go('tarjetas/mazo');
}
function showCard(){
 const d=deck,n=d.ids.length,q=byId[d.ids[d.i]];
 if(!q){
  main.innerHTML=header('Mazo completado')+`<section class="panel pad center"><h2>Recordadas · ${n-d.retry.length} de ${n}</h2><p>${d.retry.length?'Tienes '+d.retry.length+' por repasar.':'Has recordado todo este mazo.'}</p><div class="actions">${d.retry.length?button('again','Repetir las pendientes','btn primary'):''}<a class="btn" href="#tarjetas">Otro mazo</a></div></section>`;return;
 }
 main.innerHTML=`<div class="flash"><div class="between"><a class="textLink" href="#tarjetas">${icon('left')} Mazos</a><b>Tarjeta ${d.i+1} / ${n}</b>${mark(q)}</div>${bar(d.i,n)}
 <button class="panel cardFace" data-action="flip">${badge(topics[q.t].name,q.t>3?'green':'')}<h2>${d.flipped?q.o[q.a]:q.q}</h2>
 ${d.flipped?'<p>'+q.e+'</p>':''}${!d.flipped&&/siguientes|opciones|no (?:es|se|pertenece|forma|suele)|incorrecta|falsa|cuál de est|estos casos|(?:medida|mecanismo) no|ejemplo de|cuáles de/i.test(q.q)?'<span class="hints">'+q.o.map(x=>'<span>'+x+'</span>').join('')+'</span>':''}<small>${icon('retry',16)} Pulsa para girar</small></button>
 ${d.flipped?`<div class="actions">${button('rate','1 · Repasar','btn','0')}${button('rate','2 · La sé','btn primary','1')}</div>${src(q)}`:button('flip','Mostrar respuesta','btn primary')}</div>`;
}
function rate(ok){
 const id=deck.ids[deck.i++];
 db.cards[id]=ok;if(!ok)deck.retry.push(id);
 deck.flipped=false;persist();showCard();window.scrollTo(0,0);
}
const filterOptions=(map,k)=>Object.entries(map).sort(([a],[b])=>a==='any'?-1:b==='any'?1:0).map(([v,l])=>`<option value="${v}" ${k===v?'selected':''}>${l}</option>`).join('');
const searchIndex=Object.fromEntries(QUESTIONS.map(q=>[q.id,clean([q.q,...q.o,q.id,q.e,qSource(q),topics[q.t].name].join(' '))]));
const matches=(hay,terms)=>clean(terms).trim().split(/\s+/).every(t=>hay.includes(t));
const filters={any:'Todas las fuentes',daypo:'Daypo 2025',exam:'Exámenes y recopilaciones',aula:'Casos del aula virtual',2024:'Legislación 2024',2023:'Enero 2023',2022:'Examen 2022',2016:'Referencias 2016',2014:'Enero 2013/14',2009:'Junio 2009',2001:'Junio 2001',archivo:'Auditoría'};
function bank(value){
 page=1;
 const topic=Object.hasOwn(topics,value)?value:'any',term=Object.hasOwn(byId,value)?value:'';
 main.innerHTML=header(meta[route],({banco:'Abre un enunciado para consultar opciones, solución y procedencia.',guardadas:'Preguntas que has marcado para volver a ellas.',fallos:'Un acierto al practicar quita la pregunta de esta lista.'})[route])+
 `<div class="filters"><label class="find">${icon('search',17)}<input aria-label="Buscar en el banco" id="query" placeholder="Buscar por texto o código" value="${term}"></label>
 <select aria-label="Tema" id="topicFilter">${filterOptions({any:'Todos los temas',law:'Legislación',security:'Seguridad'},topic)}${TOPICS.map(t=>`<option value="${t.id}" ${+topic===t.id?'selected':''}>${t.name}</option>`).join('')}</select>
 <select aria-label="Fuente" id="origin">${filterOptions(filters,Object.hasOwn(filters,value)?value:'any')}</select>
 <select aria-label="Estado" id="status">${filterOptions({any:'Todos los estados',unseen:'Sin responder',seen:'Respondidas',old:'Solo archivo',current:'Sin archivo'},value)}</select></div>
 <div id="matches"></div>`;
 $('.filters').oninput=()=>{page=1;filterBank()};filterBank();
}
let list=[];
function filterBank(){
 const t=$('#topicFilter').value,g=$('#origin').value,s=$('#status').value,term=$('#query').value.trim(),code=term.toUpperCase();
 list=QUESTIONS.filter(q=>(route!=='guardadas'||bookmarked(q.id))&&(route!=='fallos'||failed(q))&&
 (t==='any'||q.t===+t||(t==='law'&&q.t<=3)||(t==='security'&&q.t>3))&&(g==='any'||g===q.g||g==='exam'&&examGroup(q))&&
 (s==='any'||s==='old'&&q.old||s==='current'&&!q.old||s==='unseen'&&latest(q)===undefined||s==='seen'&&latest(q)!==undefined)&&
 (byId[code]?q.id===code:matches(searchIndex[q.id],term)));
 const total=Math.ceil(list.length/20);
 page=Math.max(1,Math.min(page,total));
 $('#matches').innerHTML=`<div class="between listHead"><b>${questionCount(list.length)}</b>${list.length?button('filtered',icon('play',15)+' Practicar selección','btn small primary'):''}</div>
 <div class="feed">${list.slice((page-1)*20,page*20).map(q=>entry(q)).join('')||empty('No hay preguntas en esta selección.','<a class="btn" href="#banco">Ver todo el banco</a>')}</div>
 ${total>1?`<div class="pager">${button('page',icon('left'),'btn',-1,page===1?'disabled':'')} ${page} / ${total} ${button('page',icon('right'),'btn',1,page===total?'disabled':'')}</div>`:''}`;
}
function search(){
 pop('Buscar en LSI',`<label class="find">${icon('search')}<input id="global" placeholder="Tema, concepto o código de pregunta…" aria-label="Buscar en LSI" autofocus></label><div id="hits"></div>`,true);
 const update=()=>{
  const text=$('#global').value.trim(),id=text.toUpperCase();
  const qs=text?QUESTIONS.filter(q=>byId[id]?id===q.id:matches(searchIndex[q.id],text)):[];
  $('#hits').innerHTML=TOPICS.filter(t=>matches(clean([t.name,t.sub,...t.lines].join(' ')),text)).slice(0,text?4:11).map(t=>`<a href="#apuntes/${t.id}" class="line">${icon(t.icon)}${t.name}<em>Apuntes</em></a>`).join('')+qs.slice(0,12).map(q=>`<a href="#banco/${q.id}" class="line">${badge(q.id)}${q.q}</a>`).join('')||empty('No hay coincidencias.');
 };
 $('#global').oninput=update;update();$('#global').focus();
}
function lesson(t){
 let html='',table=false;
 const bold=s=>s.replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
 for(const line of t.lines){
  const key=line[0],v=bold(line.slice(1));
  if(key!=='='&&table){html+='</tbody></table></div>';table=false}
  if(key==='='){
   const tag=table?'td':'th',row='<tr>'+v.split('|').map(x=>'<'+tag+'>'+x+'</'+tag+'>').join('')+'</tr>';
   html+=table?row:'<div class="tableWrap"><table><thead>'+row+'</thead><tbody>';table=true;
  }else if(key==='+')html+='<h3>'+v+'</h3>';
  else if(key==='?')html+='<h2>'+v+'</h2>';
  else if(key==='!')html+='<div class="tip">'+v+'</div>';
  else if(key==='~'){const [q,a]=v.split('|');html+='<details class="case"><summary>'+icon('zap')+q+'</summary><p>'+a+'</p></details>'}
  else html+='<p>'+bold(line)+'</p>';
 }
 return html;
}
function notes(id){
 const t=topics[id]||topics[1];
 main.innerHTML=`<div class="study"><div class="toc panel"><h2>Apuntes</h2>${TOPICS.map(x=>`<a class="${x===t?'current':''}" href="#apuntes/${x.id}"><span>${('0'+x.id).slice(-2)}</span>${x.name}</a>`).join('')}</div>
 <article class="panel reader"><select id="mobileTopic" aria-label="Cambiar tema">${TOPICS.map(x=>`<option value="${x.id}" ${x===t?'selected':''}>${x.name}</option>`).join('')}</select><div class="between">${badge('Tema '+t.id+' · '+(t.id<=3?'Legislación':'Seguridad'),t.id>3?'green':'')}${ib('print','pdf','Imprimir apuntes')}</div>
 <h1>${t.name}</h1>
 <div class="actions"><a href="#practica/${t.id}" class="btn small primary">${icon('target',16)} Practicar</a><a href="#tarjetas/${t.id}" class="btn small">${icon('cards',16)} Tarjetas</a><a href="#banco/${t.id}" class="btn small">Preguntas</a></div>
 ${lesson(t)}<h3>Para contrastar</h3><div class="sources">${t.refs.map(([i,p])=>pdf(i,p)).join('')}</div>
 <div class="sources">${LINKS.filter(([l],i)=>t.id<=3?(t.id===1?i<=1:t.id===2?[2,3].includes(i):i>=4&&i<9):({4:[9,10],5:[11,12,28],6:[18,19,21,23,24,25],7:[20],8:[15,16],9:[14,20,25],10:[15,16],11:[13,17,22,26,27]}[t.id]||[]).includes(i)).map(([l,u])=>ext(u,l)).join('')}</div>
 <div class="between controls">${t.id>1?`<a class="textLink" href="#apuntes/${t.id-1}">${icon('left')} Anterior</a>`:'<span></span>'}${t.id<11?`<a class="textLink" href="#apuntes/${t.id+1}">Tema siguiente ${icon('arrow')}</a>`:'<a href="#practica" class="btn">Practicar</a>'}</div></article></div>`;
 $('#mobileTopic').onchange=e=>go('apuntes/'+e.target.value);
}
function sources(){
 const docGroup=(a,b)=>'<div class="docGrid">'+DOCS.slice(a,b).map((d,j)=>`<section class="panel pad"><small>${d.pages} páginas</small><h3>${d.name}</h3><p>${d.desc}</p>${pdf(j+a,1,'Abrir PDF')}</section>`).join('')+'</div>';
 main.innerHTML=header('Fuentes y criterios','El banco combina materiales de clase, preguntas recopiladas y casos propios. Las soluciones son de estudio, no un baremo oficial.')+
 `<section class="panel pad criteria"><h2>Cómo se ha preparado el banco</h2>
 ${location.protocol==='file:'?'<p>Si tienes los 13 PDF numerados del 0 al 12 en la carpeta pdf junto a index.html, puedes abrirlos desde las referencias.</p><div class="actions">'+button('toggleDocs',localDocs()?'Desactivar PDF locales':'Activar mis PDF locales','btn small')+'</div>':''}
 <p>Los dos Daypo de Daniel Barbeyto Torres se corresponden con los PDF v2025. Se conserva una entrada por posición original (L1–L60 y S1–S165). Las opciones pueden variar. Los ítems ambiguos se han corregido y algunas preguntas técnicas se han adaptado a evaluación defensiva. Las soluciones se han trabajado localmente.</p>
 <div class="sources">${ext(DAYPO[0],'Daypo · Legislación')}${ext(DAYPO[1],'Daypo · Seguridad')}</div>
 <p>Las preguntas de otros años son reconstrucciones a partir de recopilaciones, con distractores completados. Las 38 de aula son ejercicios elaborados a partir de las diapositivas. Las referencias cuentan la portada como primera página. Los PDF originales son de consulta personal y se distribuyen por separado en el aula virtual o en Wuolah.</p>
 <p>La diapositiva 6 de Protección de datos indica siete preguntas de Derecho. Los apuntes de clase del 10/09 distinguen la firma jurídica, de años anteriores, de la técnica. El archivo agrupa ${pool('old').length} preguntas de alcance secundario, incluida auditoría general. Solo se usa al elegirlo o al practicar una selección que lo incluya.</p>
 <div class="actions"><a class="btn small" href="#banco/old">Abrir archivo</a><a class="btn small" href="#banco/aula">Casos del aula</a></div>
 <details class="case"><summary>Correcciones que conviene recordar</summary><p>El DSA es 2022/2065 y el DMA es 2022/1925. La alerta del art. 18 DSA se limita a delitos que amenacen la vida o seguridad de personas. La comunicación de brechas al afectado necesita alto riesgo probable, distinto del umbral de notificación a la autoridad. En el Daypo jurídico se han precisado L23, L32, L33 y L49, entre otras.</p><p>En Seguridad se evita descartar NTP como imposible de suplantar (S14). S47 sustituye una pregunta ambigua sobre Robtex. S117 y S122 conservan sus posiciones y distinguen UDP y TCP. S138 diferencia firma y cifrado. S157 y S159 reparan opciones mal separadas. S59 a S63 se refieren a OWASP 2021.</p></details>
 </section><h2 class="sectionHead">Aula virtual</h2>${docGroup(0,3)}<h2 class="sectionHead">Material de Wuolah</h2>${docGroup(3,13)}
 <section class="panel pad refPanel"><h2>Normativa y referencias técnicas</h2><p>La página funciona sin conexión una vez descargada. Estos enlaces externos requieren internet.</p><div class="sources">${LINKS.map(([l,u])=>ext(u,l)).join('')}</div></section>`;
}
function stats(){
 const a=Object.values(db.answers),ok=a.reduce((n,x)=>n+x.ok,0),bad=a.reduce((n,x)=>n+x.bad,0);
 main.innerHTML=header('Mi progreso','Se guarda en este navegador. El estado de una pregunta depende de tu última respuesta corregida.')+resume()+`
 <div class="split"><section class="panel pad progressBox">${progress()}</section><section class="panel pad"><h2>Actividad acumulada</h2><div class="numbers">
 ${[[ok+bad,'Respuestas'],[pct(ok,ok+bad)+'%','Acierto'],[Object.keys(db.cards).length,'Tarjetas vistas'],[pool('weak').length,'Por repasar']].map(([x,l])=>`<div><b>${x}</b><small>${l}</small></div>`).join('')}</div></section></div>
 <h2 class="sectionHead">Por tema</h2><section class="panel topics">${TOPICS.map(t=>{const x=tally(QUESTIONS.filter(q=>q.t===t.id));return `<a class="statRow" href="#banco/${t.id}">${topicIcon(t)}<div><b>${t.name}</b>${bar(x.ok,x.n)}</div><small>${x.ok} aciertos · ${x.bad} fallos · ${x.n-x.seen} sin ver</small></a>`}).join('')}</section>
 <h2 class="sectionHead">Últimas sesiones</h2><section class="panel pad">${db.history.length?db.history.map((h,i)=>button('history',`<div><b>${h.title}</b><small>${date(h.ended)} · ${h.ok} aciertos · ${h.bad} fallos · ${h.blank} en blanco</small></div><b>${h.score} / 10</b>${icon('right')}`,'line hist',i)).join(''):empty('Cuando completes un test, podrás revisar aquí sus resultados.')}</section>
 <div class="actions controls">${button('export','Exportar progreso')}${button('reset','Borrar progreso','btn ghost')}<input type="file" id="loadfile" accept=".json" hidden>${button('import','Importar progreso','btn ghost')}</div>`;
 $('#loadfile').onchange=async e=>{
  if(!e.target.files[0])return;
  try{
   const p=JSON.parse(await e.target.files[0].text());
   if(p.format!=='lsi-1'||!Array.isArray(p.marks)||!p.answers||!p.cards)throw Error();
   const fresh=initial();fresh.theme=db.theme;
   for(const q of QUESTIONS){
    const a=p.answers[q.id];if(a&&typeof a.last==='boolean'&&Number.isSafeInteger(a.ok)&&Number.isSafeInteger(a.bad)&&a.ok>=0&&a.bad>=0)fresh.answers[q.id]={last:a.last,ok:a.ok,bad:a.bad};
    if(p.marks.includes(q.id))fresh.marks.push(q.id);
    if(typeof p.cards[q.id]==='boolean')fresh.cards[q.id]=p.cards[q.id];
   }
   pending=()=>{db={...db,answers:fresh.answers,cards:fresh.cards,marks:fresh.marks};persist();render();notify('Progreso importado')};
   pop('Importar progreso','<p>Se sustituirán las respuestas, las guardadas y las tarjetas. El historial de sesiones se mantiene.</p>'+button('replace','Importar','btn primary'));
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
  let cols=[],rows=[];
  for(const l of t.lines){
   if(!l.startsWith('=')){cols=[];continue}
   const [label,...rest]=l.slice(1).split('|');
   if(!cols.length){cols=rest;continue}
   rows.push(`<details><summary>${label}${icon('right',16)}</summary><div>${rest.map((s,i)=>'<p><b>'+cols[i]+'</b> '+s+'</p>').join('')}</div></details>`);
  }
  return `<section class="panel pad"><div class="between">${topicIcon(t)}<h3>${t.name}</h3><a href="#apuntes/${id}" class="textLink" aria-label="Consultar ${t.name}">${icon('book')}</a></div>${rows.join('')}</section>`
 });
 const clues=[
  [['Avisos de brecha y autoridad de control','El encargado avisa al responsable sin dilación. El responsable notifica a la autoridad de ser posible en 72 h, salvo riesgo improbable.'],['Brecha con alto riesgo probable','Comunicación al afectado sin dilación indebida, salvo excepciones.'],['Ejercicio de derechos','Un mes como plazo ordinario de respuesta, con posible ampliación de otros dos.'],['IA de alto riesgo','Diez años para documentación del proveedor frente a seis meses como mínimo general para registros automáticos bajo control del operador.'],['Umbral de gran impacto GPAI','Más de 10²⁵ operaciones acumuladas en el entrenamiento según el art. 51 estudiado.'],['VLOP y VLOSE','Al menos 45 millones de destinatarios activos mensuales de media en la Unión y designación de la Comisión.'],['Auditoría frente a informe de transparencia','En servicios de muy gran tamaño, al menos anual y al menos semestral respectivamente.']],
  [['CVE, CWE y CVSS','Caso concreto, clase de debilidad y métrica de severidad.'],['CAM frente a ARP','MAC y puerto físico en el switch frente a IPv4 y MAC en el equipo.'],['DNSSEC frente a DoT','Autenticidad e integridad de los datos frente a privacidad del canal hasta el resolvedor.'],['IDS frente a IPS','El primero alerta y el segundo puede bloquear en línea.'],['Firma frente a cifrado','Firma con la privada del emisor. Para confidencialidad, cifra con la pública del destinatario en el esquema de clave pública.'],['SSH y los dos ficheros de claves','known_hosts identifica servidores desde el cliente. authorized_keys autoriza claves de usuario en el servidor.']],
  [['Severidad syslog en orden','0 Emergency, 1 Alert, 2 Critical, 3 Error, 4 Warning, 5 Notice, 6 Informational, 7 Debug.'],['NTP frente a syslog','123 UDP sincroniza relojes y 514 UDP transporta registros tradicionales.'],['IPv4 frente a IPv6','Dirección de 32 bits y registro A frente a 128 bits y AAAA. Para vecinos, ARP frente a NDP.'],['RTO frente a RPO','Tiempo objetivo para recuperar el servicio frente al punto de recuperación deseado para los datos.']]
 ][rapidTab];
 $('.rapid').innerHTML=`<section class="panel pad"><div class="between"><span class="tile">${icon('zap')}</span><h3>Claves de examen</h3></div>${clues.map(([k,v])=>'<details><summary>'+k+icon('right',16)+'</summary><div><p>'+v+'</p></div></details>').join('')}</section>`+sets.join('');
}
let rapidTab=0;
const actions={
 toggleDocs(){db.localDocs=!localDocs();persist();sources()},
 citation(v){
  const [id,p]=v.split('-').map(Number),doc=DOCS[id];
  const local=location.protocol==='file:';
  pop(doc.name,`<p>${id<3?'Aula virtual':'Wuolah'} · Página ${p} de ${doc.pages}</p>
   <p style="overflow-wrap:anywhere">${escapeHTML(doc.file)}</p>
   <p>${doc.desc}</p><p>El repositorio público incluye la referencia bibliográfica.${local?' Si ya tienes los documentos numerados en la carpeta pdf, puedes activar sus enlaces en este navegador.':''}</p>
   <div class="actions">${id===3||id===4?ext(DAYPO[id-3],'Consultar en Daypo'):''}
   ${local?'<a class="btn small" href="pdf/'+id+'.pdf#page='+p+'" data-action="enableDocs" target="_blank" rel="noopener">Activar y abrir pdf/'+id+'.pdf</a>':''}</div>`);
 },
 enableDocs(){db.localDocs=true;persist();modal.close()},
 rapidTab:v=>{rapidTab=+v;rapid()},
 reveal:(v,b)=>{const open=b.textContent==='Mostrar todo';document.querySelectorAll('.rapid details').forEach(el=>el.open=open);b.textContent=open?'Ocultar todo':'Mostrar todo'},
 menu(){if(matchMedia('(max-width: 900px)').matches)document.body.classList.toggle('open');else{db.collapsed=!db.collapsed;nav();persist()}},
 theme(){db.theme=db.theme==='dark'?'light':'dark';nav();persist()},
 search,close:()=>modal.close(),tab:v=>{homeTab=+v;home()},topic:topicDialog,
 quick:v=>start(shuffled(pool(v)).slice(0,10),'Práctica rápida'),
 single:id=>start([byId[id]],'Pregunta individual'),
 filtered:()=>start(list,'Selección del banco'),
 replace:()=>{modal.close();pending?.();pending=null},
 mark(id,el){
  if(bookmarked(id))db.marks=db.marks.filter(x=>x!==id);else db.marks.push(id);
  persist();nav();el.outerHTML=mark(byId[id]);if(route==='guardadas')filterBank();
  notify(bookmarked(id)?'Pregunta guardada':'Pregunta retirada de guardadas');
 },
 choose:v=>choose(+v),jump:v=>gotoQuestion(+v),end:endDialog,finish:()=>finish(false),
 repeat:v=>start(reviewed.ids.filter(id=>v==='all'||reviewed.picks[id]!==byId[id].a).map(id=>byId[id]),'Repaso'),
 flip:()=>{deck.flipped=!deck.flipped;showCard()},rate:v=>rate(v==='1'),again:()=>startDeck(deck.retry.map(id=>byId[id])),
 page:v=>{page+=+v;filterBank();window.scrollTo(0,0)},print:()=>window.print(),
 history:v=>{reviewFilter=false;results(db.history[+v]);window.scrollTo(0,0)},
 reset(){
  pop('¿Borrar todo tu progreso?',`<p>Se borrarán resultados, historial, sesión en curso, tarjetas y preguntas guardadas en este navegador.</p><div class="actions">${button('close','Cancelar')}${button('confirmReset','Borrar todo','btn danger')}</div>`);
 },
 confirmReset:()=>{db={...initial(),theme:db.theme};deck=null;persist();render()},
 export(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({format:'lsi-1',answers:db.answers,marks:db.marks,cards:db.cards})],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='LSI-progreso.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
  notify('Exportadas respuestas, guardadas y tarjetas. El historial queda en este navegador.');
 },
 import:()=>$('#loadfile').click()
};
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');
 if(a?.hash==='#content'){e.preventDefault();main.focus();return}
 if(a){modal.close();document.body.classList.remove('open');if(a.hash===location.hash&&a.hash!=='#content')render();return}
 const b=e.target.closest('[data-action]');if(!b)return;
 actions[b.dataset.action]?.(b.dataset.value,b);
});
modal.addEventListener('click',e=>{if(e.target===modal){const r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}});
document.addEventListener('keydown',e=>{
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();if(!modal.open)search();return}
 if(e.key==='Escape')document.body.classList.remove('open');
 if(modal.open||e.altKey||e.metaKey||e.ctrlKey||e.repeat||e.target.matches('input,select,textarea'))return;
 const r=db.run;
 if(route==='sesion'&&r&&!r.done){
  if(/^[1-5a-e]$/i.test(e.key))choose(isNaN(+e.key)?'abcde'.indexOf(e.key.toLowerCase()):+e.key-1);
  if(e.key==='ArrowRight')gotoQuestion(r.i+1);
  if(e.key==='ArrowLeft')gotoQuestion(r.i-1);
 }
 if(route==='tarjetas'&&$('.cardFace')){
  if(e.code==='Space'){e.preventDefault();actions.flip()}
  if(deck.flipped&&['1','2'].includes(e.key))rate(e.key==='2');
 }
});
window.addEventListener('hashchange',render);
window.addEventListener('focus',tick);
setInterval(tick,500);render();
