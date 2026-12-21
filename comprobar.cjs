// Validación local del contenido y de los recursos que usa la página.
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');

const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8');
const html=read('index.html');
const js=read('app.js');
const css=read('styles.css');
const data=['preguntas','iconos','temario'].map(name=>read(name+'.js')).join('\n');
const {QUESTIONS,TOPICS,ICONS}=vm.runInNewContext(data+'\n;({QUESTIONS,TOPICS,ICONS})');
new vm.Script(js);
const site=[html,js,css,data].join('\n');
assert(!/\.pdf\b|fuentes\.js|daypo|wuolah|diapositiva|aula virtual|file:\/\/|https?:\/\/|[A-Z]:\\Users\\/i.test(site),'Dependencia externa o local en la web');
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
 assert.deepEqual(Object.keys(x).sort(),['a','e','id','o','q','t'],x.id);
 assert(TOPICS.some(t=>t.id===x.t)&&/^[A-Z]\d+(N\d+)?$/.test(x.id),x.id);
 assert(x.q.trim()&&x.e.trim().length>25&&[4,5].includes(x.o.length),x.id);
 assert(Number.isInteger(x.a)&&x.o[x.a],x.id);
 assert(x.o.every(o=>o.trim())&&new Set(x.o.map(normal)).size===x.o.length,x.id);
 assert(!/Descarga carpetas|Reservados todos|1 coin|undefined|a64b0469|[<>]/i.test(JSON.stringify(x)),x.id);
}
for(const [i,t] of TOPICS.entries()){
 assert(t.id===i+1&&ICONS[t.icon]&&QUESTIONS.some(x=>x.t===t.id),t.name);
 assert(t.lines[0].startsWith('?')&&t.lines.at(-1).startsWith('~'),t.name);
 let cols=0;
 for(const line of t.lines){
  assert(line.trim()&&line.split('**').length%2===1&&!/[<>]/.test(line),line);
  if(line.startsWith('~'))assert.equal(line.split('|').length,2,line);
  if(!line.startsWith('=')){cols=0;continue}
  const cells=line.split('|');
  cols=cols||cells.length;
  assert(cols>=2&&cells.length===cols&&cells.every(c=>c.trim()),line);
 }
}
console.log(TOPICS.length,'temas y',QUESTIONS.length,'preguntas. Legislación',QUESTIONS.filter(x=>x.t<=3).length,'· Seguridad',QUESTIONS.filter(x=>x.t>3).length);
console.log('Banco, tablas y recursos locales correctos.');
