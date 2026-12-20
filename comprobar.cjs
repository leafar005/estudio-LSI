// Comprobación local opcional. No requiere paquetes.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const assert=require('node:assert/strict');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const code=['preguntas','iconos','temario','fuentes'].map(s=>read(s+'.js')).join('\n');
const {QUESTIONS:q,TOPICS:t,DOCS:d,ICONS:i}=vm.runInNewContext(code+'\n;({QUESTIONS,TOPICS,DOCS,ICONS})');
new vm.Script(read('app.js'));
const ref=([s,p])=>assert(d[s]&&p>0&&p<=d[s].pages,'Referencia fuera de rango '+s+' / '+p);
if(fs.existsSync(path.join(__dirname,'pdf')))for(const [id,doc] of d.entries()){
 assert(read('pdf/'+id+'.pdf').startsWith('%PDF'),doc.name);
}
assert.equal(new Set(q.map(x=>x.id)).size,q.length);
for(const x of q){
 assert(t.some(y=>y.id===x.t),x.id);
 assert(x.q&&x.o.length>=4&&x.o.length<=5&&x.e.length>25&&Number.isInteger(x.a)&&x.o[x.a],x.id);
 assert.equal(new Set(x.o.map(y=>y.trim().toLowerCase())).size,x.o.length,x.id);
 assert(!/Descarga carpetas|Reservados todos|1 coin|undefined|a64b0469/i.test(JSON.stringify(x)),x.id);
 ref([x.s,x.p]);if(x.r)ref(x.r);
}
for(const x of t){
 assert(i[x.icon]&&q.some(y=>y.t===x.id&&!y.old),x.name);
 x.refs.forEach(ref);
 assert(x.lines.some(l=>l.startsWith('~')),x.name);
}
for(const [letter,count] of [['L',60],['S',165]]){
 const z=q.filter(x=>x.g==='daypo'&&x.id[0]===letter);
 assert.equal(z.length,count);z.forEach((v,k)=>assert.equal(v.id,letter+(k+1)));
}
console.log(q.length,'preguntas,',q.filter(x=>x.old).length,'de archivo,',t.length,'temas,',d.length,'referencias a documentos y',d.reduce((n,x)=>n+x.pages,0),'páginas. Estructura válida.');
