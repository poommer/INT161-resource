/** Offline Countries API evaluator. Node.js 18+; no dependencies.
 * Usage: node tests/test-runner.mjs [studentId] [port]
 * Use a disposable seeded database: tests perform real writes/deletes.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
import { randomInt, randomBytes } from 'node:crypto';
const dir = path.dirname(fileURLToPath(import.meta.url));
const C = ['1. GET List','2. GET Detail','3. POST Create','4. PUT Update','5. DELETE'];
export const categories = C;
const S = ['id','countryCode','name','continent','population'];
const M = [...S,'region','surfaceArea','headOfState'];
const D = [...M,'cities'];
const CITY = ['id','name','district','population','isCapital'];
const eq = assert.deepStrictEqual;
const ok = assert.ok;
const keys = (o,k) => { ok(o && typeof o === 'object' && !Array.isArray(o), 'Expected object'); eq(Object.keys(o).sort(), [...k].sort(), 'DTO/envelope fields mismatch'); };
const int = (x,min=0) => ok(Number.isSafeInteger(x) && x>=min, `Expected integer >= ${min}, got ${x}`);
const text = x => ok(typeof x==='string' && x.trim().length>0, 'Expected non-empty string');
const same = (a,b) => eq(a,b);
const summary = x => { keys(x,S); int(x.id,1); text(x.countryCode); text(x.name); text(x.continent); int(x.population); };
const mutation = x => { keys(x,M); summary(Object.fromEntries(S.map(k=>[k,x[k]]))); text(x.region); ok(typeof x.surfaceArea==='number' && Number.isFinite(x.surfaceArea) && x.surfaceArea>=0,'surfaceArea must be a JSON number'); if(x.headOfState!==null) text(x.headOfState); };
const city = x => { keys(x,CITY); int(x.id,1); text(x.name); ok(typeof x.district==='string','district must be string'); int(x.population); eq(typeof x.isCapital,'boolean'); };
const select = (x,fields) => Object.fromEntries(fields.map(k=>[k,x[k]]));
const bodyFrom = x => ({country_code:x.countryCode,name:x.name,continent:x.continent,region:x.region,surface_area:x.surfaceArea,population:x.population,head_of_state:x.headOfState});
const asDto = (b,id) => ({id,countryCode:b.country_code,name:b.name,continent:b.continent,region:b.region,surfaceArea:b.surface_area,population:b.population,headOfState:b.head_of_state});
const sorted = a => { for(let i=1;i<a.length;i++) ok(a[i-1].id<a[i].id,'IDs must be strictly ascending'); };
export function loadRoster() {
  const p=path.resolve(dir,'../student.csv'); if(!fs.existsSync(p)) return [];
  return fs.readFileSync(p,'utf8').replace(/^\uFEFF/,'').split(/\r?\n/).slice(1).filter(l=>l.trim()).map(l=>{
    const cols=(l.match(/(?:"(?:[^"]|"")*"|[^,]*)(?:,|$)/g)||[]).map(s=>s.replace(/,$/,'').trim().replace(/^"|"$/g,'').replace(/""/g,'"'));
    return {id:cols[0],name:cols[1]||'Unknown Student'};
  }).filter(s=>s.id);
}
export async function gradeStudent(student,{baseUrl='http://localhost:3000',verbose=true}={}) {
  const prefix=`${baseUrl.replace(/\/$/,'')}/api/${encodeURIComponent(student.id)}/countries`;
  const results=[], warnings=[]; const tag=randomBytes(5).toString('hex');
  const ownNames=new Set(); const owned=new Map(); let baseline, details, fixture, second, absent;
  const log=(...a)=>{if(verbose) console.log(...a);};
  async function req(method='GET',suffix='',body,raw=false) {
    const r=await fetch(prefix+suffix,{method,redirect:'manual',signal:AbortSignal.timeout(5000),...(body===undefined?{}:{headers:{'Content-Type':'application/json'},body:raw?body:JSON.stringify(body)})});
    const content=await r.text(); let json; try{json=JSON.parse(content);}catch{}
    return {status:r.status,json,content};
  }
  function success(r,status,list=false,strict=false) { eq(r.status,status,`Expected HTTP ${status}, got ${r.status}: ${r.content.slice(0,250)}`); const expected=list?['success','data','pagination']:['success','data']; const envelope=(!strict && r.json && Object.hasOwn(r.json,'timestamp'))?{...r.json}:r.json; if(envelope!==r.json)delete envelope.timestamp; keys(envelope,expected); eq(r.json.success,true); return r.json.data; }
  function error(r,status,code) { eq(r.status,status,`Expected HTTP ${status}, got ${r.status}: ${r.content.slice(0,250)}`); keys(r.json,['success','error']); eq(r.json.success,false); keys(r.json.error,['code','message']); eq(r.json.error.code,code); text(r.json.error.message); return r.json.error; }
  async function list(q={},strict=false) { const params=new URLSearchParams(Object.entries(q).map(([k,v])=>[k,String(v)])); const r=await req('GET',`?${params}`); const data=success(r,200,true,strict); ok(Array.isArray(data),'data must be an array'); const p=r.json.pagination; keys(p,['total','page','limit','totalPages','hasNextPage','hasPrevPage']); int(p.total); int(p.totalPages); eq(p.page,Number(q.page??1)); eq(p.limit,Number(q.limit??10)); eq(p.totalPages,Math.ceil(p.total/p.limit)); eq(p.hasNextPage,p.page<p.totalPages); eq(p.hasPrevPage,p.page>1); eq(data.length,Math.max(0,Math.min(p.limit,p.total-(p.page-1)*p.limit))); return {data,p}; }
  async function scan(q={}) { const first=await list({...q,page:1,limit:10}); ok(first.p.totalPages<=1000,'Safety limit: >10,000 records'); const all=[...first.data]; for(let page=2;page<=first.p.totalPages;page++){const r=await list({...q,page,limit:10}); eq(r.p.total,first.p.total,'total changed during scan'); all.push(...r.data);} eq(all.length,first.p.total); sorted(all); return all; }
  async function base(){if(!baseline){baseline=await scan(); ok(baseline.length>=2,'Seed database must contain at least two countries'); baseline.forEach(summary);} return baseline;}
  async function detail(id){const d=success(await req('GET',`/${id}`),200); keys(d,D); mutation(select(d,M)); ok(Array.isArray(d.cities),'cities must be an array'); d.cities.forEach(city); sorted(d.cities); eq(d.id,id); return d;}
  async function allDetails(){if(!details){details=[]; try{for(const x of await base())details.push(await detail(x.id));}catch(e){details=undefined;throw e;}} return details;}
  async function missing(){if(!absent){const ids=new Set((await base()).map(x=>x.id)); absent=999999; while(ids.has(absent))absent--;}return absent;}
  function uniqueBody(index,used=[]){const codes=new Set(used.map(x=>String(x.countryCode).toUpperCase())); let code; for(let i=0;i<20000;i++){const v=Array.from({length:3},()=>String.fromCharCode(65+randomInt(26))).join(''); if(!codes.has(v)){code=v;break;}} ok(code,'No unused country code available'); const name=`Exam-${tag}-${index}`; ownNames.add(name); return {country_code:code,name,continent:'Europe',region:'Test Region',surface_area:1234.5,population:123456,head_of_state:null}; }
  async function post(b){const r=await req('POST','',b); if(r.status===201 && Number.isSafeInteger(r.json?.data?.id) && r.json.data.id>0 && ownNames.has(r.json.data.name))owned.set(r.json.data.id,r.json.data.name); return r;}
  async function makeFixture(index){let used=[];try{used=await base();}catch{} for(const f of [fixture,second])if(f)used=[...used,{countryCode:f.body.country_code}]; const b=uniqueBody(index,used); const r=await post(b); const d=success(r,201); mutation(d); eq(d,asDto(b,d.id)); owned.set(d.id,b.name); return {id:d.id,body:b,response:r};}
  async function first(){if(!fixture)fixture=await makeFixture('A'); return fixture;}
  async function other(){await first(); if(!second)second=await makeFixture('B');return second;}
  async function run(name,cat,points,fn){const start=Date.now();try{await fn();results.push({name,category:cat,points,maxPoints:points,passed:true,duration:Date.now()-start});log(`  ✓ [${cat}] ${name} (${points}/${points})`);}catch(e){results.push({name,category:cat,points:0,maxPoints:points,passed:false,duration:Date.now()-start,error:e.message});log(`  ✗ [${cat}] ${name} (0/${points})\n    ↳ ${e.message}`);}}
  function manual(name,cat,points){results.push({name,category:cat,points:null,maxPoints:points,passed:null,status:'manual_review',duration:0});log(`  ? [${cat}] ${name} (${points} pts: manual review)`);}
  async function expectList(q,expected){const a=await scan(q); eq(a,expected,`Filter mismatch: ${JSON.stringify(q)}`);}
  async function unchanged(f){eq(select(await detail(f.id),M),asDto(f.body,f.id),'Stored country changed unexpectedly');}
  try {
    // 1. Pagination / filtering / summary DTO (20)
    await run('Default pagination',C[0],2,async()=>{const a=await base();eq((await list()).data,a.slice(0,10));});
    await run('Custom pagination and metadata',C[0],1,async()=>{const a=await base();eq((await list({page:2,limit:1})).data,a.slice(1,2));eq((await list({page:1,limit:2})).data,a.slice(0,2));});
    await run('Maximum allowed limit 100',C[0],1,async()=>{const a=await base();eq((await list({page:1,limit:100})).data,a.slice(0,100));});
    await run('Empty and out-of-range pages',C[0],2,async()=>{const a=await base();const out=await list({page:Math.ceil(a.length/2)+1,limit:2});eq(out.data,[]);eq(out.p.total,a.length);const empty=await list({search:`NoMatch-${tag}`});eq(empty.data,[]);eq(empty.p.total,0);});
    await run('Search by name and code (OR)',C[0],2,async()=>{const a=await base();const sample=a[0];for(const term of [sample.name.slice(0,Math.min(3,sample.name.length)),sample.countryCode.slice(0,2)]){const exact=a.filter(x=>x.name.includes(term)||x.countryCode.includes(term));const ci=a.filter(x=>x.name.toLowerCase().includes(term.toLowerCase())||x.countryCode.toLowerCase().includes(term.toLowerCase()));const actual=await scan({search:term});ok(JSON.stringify(actual)===JSON.stringify(exact)||JSON.stringify(actual)===JSON.stringify(ci),'Search must match name OR code (database collation)');}});
    await run('Continent and inclusive population ranges',C[0],2,async()=>{const a=await base();const x=a[0];await expectList({continent:x.continent},a.filter(y=>y.continent===x.continent));await expectList({minPopulation:x.population},a.filter(y=>y.population>=x.population));await expectList({maxPopulation:x.population},a.filter(y=>y.population<=x.population));await expectList({minPopulation:x.population,maxPopulation:x.population},a.filter(y=>y.population===x.population));});
    await run('Combined filtering + pagination',C[0],1,async()=>{const a=await base();const x=a[0];const q={continent:x.continent,minPopulation:x.population,search:x.name};const actual=await list({...q,page:1,limit:1});const expected=a.filter(y=>y.continent===x.continent&&y.population>=x.population&&(y.name.includes(x.name)||y.countryCode.includes(x.name)));const ci=a.filter(y=>y.continent===x.continent&&y.population>=x.population&&(y.name.toLowerCase().includes(x.name.toLowerCase())||y.countryCode.toLowerCase().includes(x.name.toLowerCase())));ok([expected,ci].some(e=>JSON.stringify(e.slice(0,1))===JSON.stringify(actual.data)&&e.length===actual.p.total),'Combined AND filter or filtered total incorrect');});
    await run('Relation filters hasCities=true/false',C[0],2,async()=>{const d=await allDetails();for(const v of [true,false])await expectList({hasCities:v},d.filter(x=>(x.cities.length>0)===v).map(x=>select(x,S)));});
    await run('Summary DTO exact fields and types',C[0],3,async()=>{const r=await list({limit:5},true);ok(r.data.length>0,'Seed data required');r.data.forEach(summary);});
    await run('Stable ascending order',C[0],1,async()=>{sorted(await scan());});
    await run('Invalid pagination query',C[0],1,async()=>{for(const q of ['page=0','page=abc','page=1.5','page=-1','limit=0','limit=101','limit=-5','limit=abc','limit=1.5'])error(await req('GET',`?${q}`),400,'VALIDATION_ERROR');});
    await run('Invalid filtering query',C[0],2,async()=>{for(const q of ['minPopulation=-100','maxPopulation=-1','minPopulation=1.5','maxPopulation=abc','minPopulation=100&maxPopulation=50','hasCities=yes','search='])error(await req('GET',`?${q}`),400,'VALIDATION_ERROR');});
    // 2. Detail (20)
    await run('Country detail fields and matching summary',C[1],7,async()=>{for(const x of (await base()).slice(0,3)){const d=success(await req('GET',`/${x.id}`),200,false,true); keys(d,D); mutation(select(d,M));eq(select(d,S),x);}});
    await run('Nested city DTO and relation consistency',C[1],7,async()=>{const d=await allDetails();ok(d.some(x=>x.cities.length),'Seed data must contain a country with cities');const seen=new Set();for(const x of d){for(const c of x.cities){ok(!seen.has(c.id),'City ID appears in more than one country');seen.add(c.id);}}});
    await run('Missing ID returns 404',C[1],3,async()=>{error(await req('GET',`/${await missing()}`),404,'RESOURCE_NOT_FOUND');});
    await run('Invalid ID returns 400',C[1],3,async()=>{for(const id of ['abc','0','-1','1.5','1abc'])error(await req('GET',`/${id}`),400,'VALIDATION_ERROR');});
    // 3. POST (25)
    await run('Create 201, exact mutation DTO, persisted values',C[2],7,async()=>{const f=await first();await unchanged(f);eq((await detail(f.id)).cities,[]);success(f.response,201,false,true);});
    const invalidBodies=b=>[...Object.keys(b).map(k=>{const x={...b};delete x[k];return x;}),{...b,country_code:'AB'},{...b,country_code:'abc'},{...b,country_code:'A1C'},{...b,name:' '},{...b,continent:'Atlantis'},{...b,region:''},{...b,surface_area:0},{...b,surface_area:-1},{...b,surface_area:'1'},{...b,population:-1},{...b,population:1.5},{...b,population:'100'},{...b,head_of_state:123},{...b,head_of_state:''},{...b,id:12},[],null];
    await run('Missing required fields',C[2],3,async()=>{const b=uniqueBody('missing',await base());for(const x of invalidBodies(b).slice(0,7))error(await post(x),400,'VALIDATION_ERROR');eq((await scan({search:b.name})).length,0);});
    await run('Invalid body types, values, extra fields and JSON',C[2],5,async()=>{const b=uniqueBody('invalid',await base());for(const x of invalidBodies(b).slice(7))error(await post(x),400,'VALIDATION_ERROR');error(await req('POST','','{"broken":',true),400,'VALIDATION_ERROR');eq((await scan({search:b.name})).length,0);});
    await run('Duplicate code only',C[2],3,async()=>{const f=await first();const b={...uniqueBody('dup-code',await base()),country_code:f.body.country_code};error(await post(b),409,'DUPLICATE_RESOURCE');eq((await scan({search:b.name})).length,0);await unchanged(f);});
    await run('Duplicate name only and both',C[2],4,async()=>{const f=await first();const b={...uniqueBody('dup-name',await scan()),name:f.body.name};error(await post(b),409,'DUPLICATE_RESOURCE');error(await post(f.body),409,'DUPLICATE_RESOURCE');eq((await scan({search:f.body.name})).length,1);await unchanged(f);});
    manual('Centralized Exception Handler (source inspection)',C[2],3);
    // 4. PUT (20)
    await run('Full update with unchanged code/name and persisted DTO',C[3],5,async()=>{const f=await first();const b={...f.body,population:654321,head_of_state:'Exam Head'};const r=await req('PUT',`/${f.id}`,b);const d=success(r,200);mutation(d);eq(d,asDto(b,f.id));f.body=b;await unchanged(f);success(r,200,false,true);});
    await run('PUT invalid path',C[3],2,async()=>{const f=await first();for(const id of ['abc','0','-1','1.5','1abc'])error(await req('PUT',`/${id}`,f.body),400,'VALIDATION_ERROR');});
    await run('PUT invalid body / full update required',C[3],3,async()=>{const f=await first();for(const b of invalidBodies(f.body))error(await req('PUT',`/${f.id}`,b),400,'VALIDATION_ERROR');await unchanged(f);});
    await run('PUT duplicate code (other country)',C[3],3,async()=>{const f=await first(),g=await other();error(await req('PUT',`/${f.id}`,{...f.body,country_code:g.body.country_code}),409,'DUPLICATE_RESOURCE');});
    await run('PUT duplicate name (other country)',C[3],2,async()=>{const f=await first(),g=await other();error(await req('PUT',`/${f.id}`,{...f.body,name:g.body.name}),409,'DUPLICATE_RESOURCE');});
    await run('PUT missing ID',C[3],2,async()=>{const f=await first();error(await req('PUT',`/${await missing()}`,f.body),404,'RESOURCE_NOT_FOUND');});
    await run('Failed updates preserve both records',C[3],3,async()=>{await unchanged(await first());await unchanged(await other());});
    // 5. DELETE (15)
    await run('Delete a newly created country, 204 empty and gone',C[4],5,async()=>{const f=await first();const r=await req('DELETE',`/${f.id}`);eq(r.status,204);eq(r.content,'');error(await req('GET',`/${f.id}`),404,'RESOURCE_NOT_FOUND');owned.delete(f.id);});
    await run('Reject deletion of seeded country with cities',C[4],4,async()=>{const x=(await allDetails()).find(d=>d.cities.length>0);ok(x,'Seed data must include a country with cities');error(await req('DELETE',`/${x.id}`),409,'RELATED_RESOURCE_EXISTS');eq(await detail(x.id),x,'Country or related cities changed');});
    await run('DELETE nonexistent ID',C[4],2,async()=>{error(await req('DELETE',`/${await missing()}`),404,'RESOURCE_NOT_FOUND');});
    await run('DELETE invalid ID',C[4],2,async()=>{for(const id of ['abc','0','-1','1.5','1abc'])error(await req('DELETE',`/${id}`),400,'VALIDATION_ERROR');});
    manual('Unexpected exception -> 500, safe standard error (fault injection/source inspection)',C[4],2);
  } finally {
    // Clean up only records with this run's exact unique name. Never clean seed data.
    try{for(const x of await scan({search:`Exam-${tag}-`}))if(ownNames.has(x.name))owned.set(x.id,x.name);}catch(e){warnings.push(`Cleanup discovery failed: ${e.message}`);}
    for(const [id,name] of owned){try{const r=await req('GET',`/${id}`);if(r.status===404)continue; if(r.status!==200||r.json?.data?.name!==name){warnings.push(`Cleanup skipped ID ${id}: ownership not confirmed`);continue;}const d=await req('DELETE',`/${id}`);if(d.status!==204)warnings.push(`Cleanup failed ID ${id}: HTTP ${d.status}`);}catch(e){warnings.push(`Cleanup failed ID ${id}: ${e.message}`);}}
  }
  const maxScore=results.reduce((s,r)=>s+r.maxPoints,0);eq(maxScore,100,'Rubric total must be 100');
  const manualMax=results.filter(r=>r.status==='manual_review').reduce((s,r)=>s+r.maxPoints,0);
  const totalScore=results.reduce((s,r)=>s+(r.points??0),0);
  const report={timestamp:new Date().toISOString(),student:{id:student.id,name:student.name||'Unknown Student'},testedUrl:prefix,totalScore,maxScore,autoMaxScore:maxScore-manualMax,manualMaxScore:manualMax,finalScore:null,results,warnings};
  fs.writeFileSync(path.join(dir,`test-report-${student.id}.json`),JSON.stringify(report,null,2));
  log('\n'+ '='.repeat(60));for(const c of C){const rr=results.filter(r=>r.category===c);log(`${c.padEnd(20)} ${rr.reduce((s,r)=>s+(r.points??0),0)}/${rr.reduce((s,r)=>s+r.maxPoints,0)} pts`);} log(`AUTO SCORE: ${totalScore}/${report.autoMaxScore} | MANUAL: ${manualMax} | FULL: 100`); warnings.forEach(w=>log(`WARNING: ${w}`));return report;
}
if(process.argv[1] && path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const roster=loadRoster();const id=process.argv[2]||roster[0]?.id||'68123456789';const port=process.argv[3]||'3000';
  if(!/^\d+$/.test(id)||!/^\d+$/.test(port)||Number(port)<1||Number(port)>65535){console.error('Usage: node tests/test-runner.mjs [numeric studentId] [port]');process.exit(1);}
  const baseUrl=`http://localhost:${port}`;
  console.log(`\nCOUNTRIES API OFFLINE EVALUATOR | ${id} | ${baseUrl}\nUse a disposable seeded database. Identity is not tested.\n`);
  try{await fetch(baseUrl,{signal:AbortSignal.timeout(3000)});}catch(e){console.error(`Cannot connect to ${baseUrl}: ${e.message}`);process.exit(1);}
  try{await gradeStudent(roster.find(s=>s.id===id)||{id},{baseUrl});}catch(e){console.error(e);process.exitCode=1;}
}
