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
const W=eval(grab('const W=[','];\nconst WPD').replace('const W=','')+']');
if(new Set(W.map(w=>w[0])).size!==W.length)p.push('duplicate word');if(W.length<90)p.push('fewer than 90 words');
W.forEach(w=>{if(w.length!==8)p.push(w[0]+' wrong field count');if(!['adjective','noun','verb'].includes(w[1]))p.push(w[0]+' bad part of speech');
 if(!new RegExp('\\b'+w[0]+'\\b','i').test(w[3]))p.push(`example for "${w[0]}" does not contain the word`);if(!w[2]||!w[3].endsWith('.'))p.push(w[0]+' missing meaning or example full stop')});
['adjective','noun','verb'].forEach(pos=>{if(W.filter(w=>w[1]===pos).length<4)p.push('not enough '+pos+'s for fill-the-gap options')});
if(p.length){console.error('DATA FAILED:\n'+p.join('\n'));process.exit(1)}
console.log(`DATA PASSED: ${C.length} countries, ${ST.length} states, ${W.length} words`);
