// Validación local del contenido y de los recursos que usa la página.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');

const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const html=read('index.html');
const js=read('app.js');
const css=read('styles.css')+read('visual.css');
const data=['preguntas','iconos','temario','visual'].map(name=>read(name+'.js')).join('\n');
const {QUESTIONS,ANTIGUAS,TOPICS,ICONS,VISUAL}=vm.runInNewContext(data+'\n;({QUESTIONS,ANTIGUAS,TOPICS,ICONS,VISUAL})');
new vm.Script(js);new vm.Script(read('dibujos.js'));
// La firma enlaza al perfil del autor sin cargar recursos de terceros.
const profileLink='<a href="https://github.com/leafar005"';
assert(html.includes(profileLink),'Falta el enlace de autor');
const site=[html.replace(profileLink,'<a'),js,css,data].join('\n');
assert(!/\.pdf\b|fuentes\.js|wuolah|diapositiva|aula virtual|file:\/\/|https?:\/\/|[A-Z]:\\Users\\/i.test(site),'Dependencia externa o local en la web');
const files=[...site.matchAll(/(?:src="|href="|url\()([a-z0-9._-]+\.(?:js|css|woff2|svg))/gi)].map(m=>m[1]);
for(const filename of new Set(files)){
 const bytes=fs.readFileSync(path.join(__dirname,filename));
 assert(bytes.length>0,filename);
 if(filename.endsWith('.woff2'))assert.equal(bytes.subarray(0,4).toString(),'wOF2',filename);
}
const normal=s=>s.toLowerCase().replace(/\s+/g,' ').trim();
assert.equal(new Set(QUESTIONS.map(x=>x.id)).size,QUESTIONS.length,'ID duplicado');
assert.equal(new Set(QUESTIONS.map(x=>normal(x.q))).size,QUESTIONS.length,'Enunciado duplicado');
for(const x of QUESTIONS){
 assert.deepEqual(Object.keys(x).sort(),['a','d','e','f','id','o','q','t','unit'],x.id);
 assert(x.d.trim().length>80&&x.d!==x.e,x.id+' sin justificación ampliada');
 assert(x.f.every(([k,e,n])=>(k==='r'?['24','aud']:k==='d'?['l','s','m']:['x','c'].includes(k)?['2301','22','22d','1606','1401','0906','0106']:[]).includes(e)&&Number.isInteger(n)),x.id+' · Origen');
 assert(TOPICS.some(t=>t.id===x.t)&&/^[A-Z]\d+(N\d+)?$/.test(x.id),x.id);
 assert(x.q.trim()&&x.e.trim().length>25&&[4,5].includes(x.o.length),x.id);
 const units=TOPICS.find(t=>t.id===x.t).lines.filter(l=>l.startsWith('+'));
 assert(Number.isInteger(x.unit)&&units[x.unit-1],x.id+' sin apartado válido');
 assert(Number.isInteger(x.a)&&x.o[x.a],x.id);
 assert(x.o.every(o=>o.trim())&&new Set(x.o.map(normal)).size===x.o.length,x.id);
 assert(!/Descarga carpetas|Reservados todos|1 coin|undefined|a64b0469|[<>]/i.test(JSON.stringify(x)),x.id);
}
assert(new Set(ANTIGUAS).size===ANTIGUAS.length&&ANTIGUAS.every(id=>QUESTIONS.some(x=>x.id===id)),'Antiguas');
// La correcta no debe delatarse por ser la opción más larga.
const delata=QUESTIONS.filter(x=>x.o.every((o,i)=>i===x.a||o.length<x.o[x.a].length)).length;
assert(delata/QUESTIONS.length<.4,'La correcta es la más larga en '+delata);
for(const [i,t] of TOPICS.entries()){
 assert(t.id===i+1&&ICONS[t.icon]&&QUESTIONS.some(x=>x.t===t.id),t.name);
 assert(t.lines[0].startsWith('?')&&t.lines.at(-1).startsWith('~'),t.name);
 assert(t.goal?.trim()&&t.lines[1].length,t.name);
 const {kind,title,items,result}=t.diagram;
 assert(['log','trace','compare','meters'].includes(kind)&&title&&result,t.name);
 assert(items.length===3&&t.lines.findIndex(l=>l.startsWith('+'))>=3,t.name);
 for(const [symbol,label,note,value] of items){
  assert(label&&note&&(kind==='log'?/^\d\d:\d\d:\d\d$/.test(symbol):ICONS[symbol]),t.name+' · '+symbol);
  if(kind==='meters')assert(Number.isFinite(value)&&value>=0&&value<=100,t.name);
 }
 const units=t.lines.filter(l=>l.startsWith('+'));
 assert.equal(new Set(units).size,units.length,t.name+' tiene apartados duplicados');
 const ex=t.example;
 assert(Number.isInteger(ex.unit)&&units[ex.unit-1]&&ex.title,t.name+' · Ejemplo sin apartado');
 if(ex.choices){
  assert(ex.choices.length>=2&&ex.choices.every(c=>c.length===3&&c.every(v=>v.trim())),t.name);
 }else{
  assert(['mirror','signal','workers','priority'].includes(ex.kind)&&ex.label&&ex.description,t.name);
  assert(ex.min<ex.max&&ex.step>0&&ex.value>=ex.min&&ex.value<=ex.max,t.name);
 }
 assert(!/[<>]/.test(JSON.stringify([t.diagram,ex])),t.name);
 const sections=t.lines.join('\n').split('\n+').slice(1);
 assert(units.length>0&&sections.length===units.length,t.name);
 for(const [j,l] of units.entries()){
  assert(QUESTIONS.some(x=>x.t===t.id&&x.unit===j+1),'Falta práctica para '+l);
  assert(QUESTIONS.some(x=>x.t===t.id&&x.unit===j+1&&!ANTIGUAS.includes(x.id)),'Solo antiguas en '+l);
  assert(sections[j].includes('\n~'),'Falta caso resuelto para '+l);
 }
 let cols=0;
 for(const line of t.lines){
  assert(line.trim()&&line.split('**').length%2===1&&!/[<>]/.test(line),line);
  if(line.startsWith('~'))assert(line.split('|').length===2&&line.split('|').every(s=>s.trim().length>5),line);
  if(!line.startsWith('=')){cols=0;continue}
  const cells=line.split('|');
  cols=cols||cells.length;
  assert(cols>=2&&cells.length===cols&&cells.every(c=>c.trim()),line);
 }
}
console.log(TOPICS.length,'temas y',QUESTIONS.length,'preguntas. Legislación',QUESTIONS.filter(x=>x.t<=3).length,'· Seguridad',QUESTIONS.filter(x=>x.t>3).length);
// Cada párrafo y cada tabla de los apuntes tiene su sitio en la capa visual.
for(const t of TOPICS)t.lines.join('\n').split('\n+').slice(1).forEach((section,i)=>{
 const key=t.id+'.'+(i+1),v=VISUAL[key],body=section.split('\n').slice(1);
 assert(v?.i,key+' sin idea clave');
 assert.equal(body.filter(l=>!'=!~'.includes(l[0])).length,v.p.length,key+' · Títulos de párrafo');
 assert.equal(body.filter((l,j)=>l[0]==='='&&body[j-1]?.[0]!=='=').length,v.t.length,key+' · Tablas');
 assert(v.v.length+v.t.filter(x=>x[0]!=='tabla').length>0,key+' sin dibujo');
 assert(!/[<>]/.test(JSON.stringify(v)),key);
});
assert.equal(Object.keys(VISUAL).length,TOPICS.flatMap(t=>t.lines).filter(l=>l.startsWith('+')).length);
const lines=TOPICS.flatMap(t=>t.lines);
console.log(lines.filter(l=>l.startsWith('+')).length,'apartados con práctica y',lines.filter(l=>l.startsWith('~')).length,'casos resueltos.');
const de=k=>QUESTIONS.filter(x=>x.f.some(f=>f[0]===k)).length;
console.log('De examen',de('x'),'· Parecidas',de('c'),'· Daypo',de('d'),'· La correcta es la más larga en',delata);
console.log('Banco, tablas y recursos locales correctos.');
