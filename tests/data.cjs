// Checks the country and state data for gaps and contradictions.
const fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.resolve(__dirname,'..','index.html'),'utf8');
const grab=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);return src.slice(i,j)};
const C=eval(grab('const C=[','];\nconst CONT').replace('const C=','')+']');
const ST=eval(grab('const ST=[','];\nconst GM').replace('const ST=','')+']');
const p=[];const names=new Set(C.map(c=>c[0]));
if(names.size!==C.length)p.push('duplicate country');
C.forEach(c=>{if(c.length!==10)p.push(c[0]+' has wrong field count');if(!(c[4]>0))p.push(c[0]+' bad area');
 c[7].forEach(n=>{const o=C.find(x=>x[0]===n);if(o&&!o[7].includes(c[0]))p.push(`${c[0]} lists ${n} as neighbour but not the other way`)});
 if(!['Asia','Africa','Europe','North America','South America','Oceania','Europe & Asia'].includes(c[3]))p.push(c[0]+' bad continent')});
if(new Set(ST.map(s=>s[0])).size!==ST.length)p.push('duplicate state');
if(new Set(ST.map(s=>s[4])).size!==ST.length)p.push('two states share a "famous for" answer');
ST.forEach(s=>{if(s.length!==5)p.push(s[0]+' wrong field count')});
if(p.length){console.error('DATA FAILED:\n'+p.join('\n'));process.exit(1)}
console.log(`DATA PASSED: ${C.length} countries, ${ST.length} states`);
