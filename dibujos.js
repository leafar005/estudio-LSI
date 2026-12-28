// Convierte los datos de visual.js y las tablas de temario.js en dibujos HTML y SVG.
const fuerte=s=>String(s).replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>');
const tono=c=>c?' t-'+(c==='R'?'rr':c):'';
const lineas=(s,max)=>{const out=[''];for(const w of s.split(' ')){if((out.at(-1)+' '+w).trim().length>max&&out.at(-1))out.push(w);else out[out.length-1]=(out.at(-1)+' '+w).trim()}return out};
function flecha(x1,y1,x2,y2,cls,recorte=0,doble=false,raya=false,id=''){
 const d=Math.hypot(x2-x1,y2-y1),ux=(x2-x1)/d,uy=(y2-y1)/d;
 const a=[x1+ux*recorte,y1+uy*recorte],b=[x2-ux*recorte,y2-uy*recorte];
 const punta=(p,s)=>`<path class="punta" d="M${p[0]} ${p[1]}L${p[0]-s*ux*9-uy*4.5} ${p[1]-s*uy*9+ux*4.5}L${p[0]-s*ux*9+uy*4.5} ${p[1]-s*uy*9-ux*4.5}Z"/>`;
 return `<g class="hilo${cls}" ${id?`data-hilo="${id}"`:''}><path d="M${a[0]} ${a[1]}L${b[0]} ${b[1]}" ${raya?'stroke-dasharray="5 5"':''}/>${doble?'':punta(b,1)}</g>`;
}
const nodoSVG=(x,y,ic,texto,cls,arriba)=>`<g class="nodo${cls}"><circle cx="${x}" cy="${y}" r="23"/><path transform="translate(${x-12} ${y-12})" d="${ICONS[ic]}"/><text x="${x}" y="${arriba?y-31:y+40}">${texto}</text></g>`;
const svg=(w,h,body,alt)=>`<div class="lienzo"><svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeHTML(alt)}">${body}</svg></div>`;
const DIBUJOS={
 flujo:(n,edges=[])=>`<ol class="flujo">${n.map(([ic,t,s],i)=>`<li>${i?`<span class="paso">${icon('arrow',18)}${edges[i-1]?`<em>${edges[i-1]}</em>`:''}</span>`:''}<div><span class="bola">${icon(ic,24)}</span><b>${t}</b>${s?`<span>${s}</span>`:''}</div></li>`).join('')}</ol>`,
 contra:n=>`<div class="contra n${n.length}">${n.map(([ic,t,s,c])=>`<div class="lado${tono(c||'a')}">${icon(ic,24)}<b>${t}</b><p>${fuerte(s)}</p></div>`).join('')}</div>`,
 iconos:n=>`<ul class="iconos">${n.map(([ic,t])=>`<li>${icon(ic,24)}<span>${t}</span></li>`).join('')}</ul>`,
 escala:n=>`<ol class="escala${n.length>6?' larga':''}">${n.map(([t,s,c])=>`<li class="${tono(c).trim()}"><b>${t}</b><span>${s}</span></li>`).join('')}</ol>`,
 decide:(n,fin)=>`<ol class="decide">${n.map(([q,r,c])=>`<li><span>${q}</span><span class="si">Sí ${icon('arrow',16)}</span><b class="${tono(c).trim()}">${r}</b></li>`).join('')}</ol>${fin?`<p class="pie">${fin}</p>`:''}`,
 ecua:n=>`<div class="ecua${n.includes('≠')?' falso':''}">${n.map(x=>Array.isArray(x)?`<div><b>${x[0]}</b><span>${x[1]}</span></div>`:`<i>${x}</i>`).join('')}</div>`,
 tiempo:n=>`<ol class="tiempo">${n.map(([t,s,c])=>`<li class="${tono(c).trim()}"><b>${t}</b><span>${s}</span></li>`).join('')}</ol>`,
 barras:n=>`<div class="barras">${n.map(([l,v,m,t,c])=>`<div class="${tono(c||'a').trim()}"><span>${l}</span><b>${t}</b><div class="riel"><i style="width:${v/m*100}%"></i></div></div>`).join('')}</div>`,
 nido:n=>n.reduceRight((dentro,[t,s],i)=>`<div class="nido k${i}${i===n.length-1?' centro':''}"><b>${t}</b><span>${s}</span>${dentro}</div>`,''),
 ramas:([ic,t],n)=>`<div class="ramas"><div class="raiz"><span class="bola">${icon(ic,24)}</span><b>${t}</b></div><ul>${n.map(([i,a,b])=>`<li>${icon(i,22)}<div><b>${a}</b><span>${b}</span></div></li>`).join('')}</ul></div>`,
 partes:(n,fin)=>`<div class="partes">${n.map(([f,t,s,c])=>`<div class="${tono(c).trim()}" style="flex:${f}"><b>${t}</b><span>${s||'&nbsp;'}</span></div>`).join('')}</div>${fin?`<p class="pie">${fin}</p>`:''}`,
 traduce:(a,b,f)=>`<div class="traduce"><b>${a}</b><i></i><b>${b}</b>${f.map(([x,y])=>`<code>${x}</code>${icon('arrow',18)}<code>${y}</code>`).join('')}</div>`,
 escalera:n=>`<ol class="escalera">${n.map(([t,s],i)=>`<li style="--n:${i}"><b>${t}</b><span>${s}</span></li>`).join('')}</ol>`,
 secu([a,b],m){
  const h=66+m.length*46;let s='';
  for(const [x,t] of [[70,a],[390,b]])s+=`<path class="vida" d="M${x} 38V${h-6}"/><rect class="extremo" x="${x-68}" y="4" width="136" height="32" rx="6"/><text class="tit" x="${x}" y="25">${t}</text>`;
  m.forEach(([de,,txt,c],i)=>{const y=80+i*46,[x1,x2]=de?[390,70]:[70,390];s+=flecha(x1,y,x2,y,tono(c||'a'),3)+`<text x="230" y="${y-9}">${txt}</text>`});
  return svg(460,h,s,m.map(x=>x[2]).join('. '));
 },
 mapa({h,n,l},pie,rutas){
  let s='';
  for(const [a,b,t,c,raya,doble] of l){const [x1,y1]=n[a],[x2,y2]=n[b];s+=flecha(x1,y1,x2,y2,tono(c||'n'),29,doble,raya,a+'-'+b);if(t){const lado=y1===y2?0:x2<x1?-28:28;s+=`<text class="rotulo" x="${(x1+x2)/2+lado}" y="${(y1+y2)/2+(lado?0:-9)}">${t}</text>`}}
  for(const [x,y,ic,t,c] of Object.values(n))s+=nodoSVG(x,y,ic,t,tono(c||'a'),y<h/2);
  return (rutas?`<span hidden data-rutas="${rutas.join('|')}"></span>`:'')+svg(460,h,s,Object.values(n).map(x=>x[3]).join(', '))+(pie?`<p class="pie">${pie}</p>`:'');
 },
 ataques(){
  const caso=(t,s,body)=>`<div><svg viewBox="0 0 200 104" aria-hidden="true">${body}<circle class="ex" cx="28" cy="34" r="15"/><circle class="ex" cx="172" cy="34" r="15"/><text x="28" y="39">A</text><text x="172" y="39">B</text></svg><b>${t}</b><span>${s}</span></div>`;
  const malo='<circle class="malo" cx="100" cy="84" r="15"/><text class="tm" x="100" y="89">X</text>';
  return `<div class="ataques">${caso('Interrupción','No llega',flecha(43,34,92,34,' t-n')+'<path class="corte" d="M98 24v20"/>')}${caso('Interceptación','Llega, y alguien lo copia',flecha(43,34,157,34,' t-g')+flecha(100,34,100,69,' t-r')+malo)}${caso('Modificación','Llega cambiado',flecha(38,46,87,78,' t-n')+flecha(113,78,162,46,' t-r')+malo)}${caso('Fabricación','A no ha enviado nada',flecha(113,78,162,46,' t-r')+malo)}</div>`;
 },
 discos:n=>`<div class="contra n2">${n.map(([t,d,s,c])=>`<div class="lado${tono(c)}"><b>${t}</b><div class="discos">${d.map(x=>`<div>${x.map(b=>`<i>${b}</i>`).join('')}</div>`).join('')}</div><p>${s}</p></div>`).join('')}</div>`,
 cruce(a,b,m){
  const y=i=>24+i*30;let s='<text class="anio" x="0" y="8">2021</text><text class="anio" x="272" y="8">2025</text>';
  m.forEach((k,i)=>{const c=k-1===i?'n':k-1<i?'r':'g';s+=`<path class="union t-${c}" d="M178 ${y(i)}C222 ${y(i)} 226 ${y(k-1)} 268 ${y(k-1)}"/>`});
  a.forEach((t,i)=>s+=`<text class="iz" x="0" y="${y(i)+5}"><tspan>A${String(i+1).padStart(2,'0')}</tspan> ${t}</text>`);
  b.forEach((t,i)=>s+=`<text class="iz" x="272" y="${y(i)+5}"><tspan>A${String(i+1).padStart(2,'0')}</tspan> ${t}</text>`);
  return svg(460,312,s,'Correspondencia entre las categorías de 2021 y 2025')+'<p class="pie">En rojo, lo que sube en la lista. En verde, lo que baja.</p>';
 },
 canales(){
  const x=c=>76+(c-1)*34;let s='<path class="vida" d="M4 112H556"/>';
  for(let c=1;c<=13;c++)s+=`<path class="arco${[1,6,11].includes(c)?' si':''}" d="M${x(c)-68} 112Q${x(c)-60} ${[1,6,11].includes(c)?26:60} ${x(c)} ${[1,6,11].includes(c)?26:60}T${x(c)+68} 112"/><text class="${[1,6,11].includes(c)?'fuerte':''}" x="${x(c)}" y="132">${c}</text>`;
  return svg(560,140,s,'Los canales 1, 6 y 11 apenas se solapan entre sí')+'<p class="pie">Por eso se suelen usar el 1, el 6 y el 11.</p>';
 },
 copias(){
  const dias=['Dom','Lun','Mar','Mié'];
  const fila=(t,altos,usa,s)=>`<div><b>${t}</b><div class="dias">${dias.map((d,i)=>`<span class="${usa.includes(i)?'usa':''}"><i style="height:${altos[i]}px"></i>${d}</span>`).join('')}</div><p>${s}</p></div>`;
  return `<div class="copias">${fila('Incremental',[72,16,16,16],[0,1,2,3],'Copias pequeñas. Para restaurar hacen falta todas, en orden.')}${fila('Diferencial',[72,16,32,48],[0,3],'Cada día crece. Para restaurar bastan la completa y la última.')}</div><p class="pie">En color, las copias que necesitas.</p>`;
 }
};
function dibujo([tipo,titulo,...datos]){
 return `<figure class="dib d-${tipo}"><figcaption>${titulo}</figcaption>${DIBUJOS[tipo](...datos)}</figure>`;
}
// Cada celda que se puede tapar para repasar lleva la clase «dato».
const dato=(s,cab)=>`<div class="dato">${cab?`<small>${cab}</small>`:''}<span>${s}</span></div>`;
function tablaVisual([tipo,titulo,extra,tonos='',fin=''],filas){
 const [cab,...f]=filas,varias=cab.length>2;
 const resto=r=>r.slice(1).map((s,i)=>dato(s,varias?cab[i+1]:'')).join('');
 const ic=Array.isArray(extra)&&tipo!=='matriz'?extra:[];
 const caja=(r,i)=>`<li class="${tono(tonos[i]).trim()}" style="--n:${i}">${ic[i]?`<span class="bola">${icon(ic[i],21)}</span>`:''}<div><b>${r[0]}</b>${resto(r)}</div></li>`;
 let cuerpo;
 if(tipo==='tabla')cuerpo=`<div class="tableWrap"><table><thead><tr>${cab.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${f.map(r=>`<tr>${r.map((c,i)=>`<td data-label="${i&&varias?escapeHTML(cab[i])+' · ':''}"${i?' class="dato"':''}><span>${c}</span></td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
 else if(tipo==='matriz')cuerpo=`<div class="matriz"><i></i>${extra.map(x=>`<b class="eje">${x}</b>`).join('')}${f.map((r,i)=>`${i%2?'':`<b class="eje">${tonos[i/2]}</b>`}<div class="${i===0||i===3?'t-g':'t-r'}"><b>${r[0]}</b>${resto(r)}</div>`).join('')}</div>`;
 else if(tipo==='puertos')cuerpo=`<ul class="puertos">${f.map(r=>`<li><b>${r[0]}</b>${dato(r[1])}<span class="nota">${r[2]}</span></li>`).join('')}</ul>`;
 else cuerpo=`<ol class="tv ${tipo} n${f.length}">${f.map(caja).join('')}</ol>${fin?`<p class="fin">${fin}</p>`:''}`;
 return `<section class="cuadro"><div class="cuadroCab"><div><h2>${titulo}</h2>${tipo==='tabla'?'':`<small>${cab.join(' · ')}</small>`}</div><button class="pill" data-action="tapar" aria-pressed="false">${icon('eye',16)}<span>Tapar y repasar</span></button></div>${cuerpo}</section>`;
}
