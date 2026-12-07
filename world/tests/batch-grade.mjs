/** Teacher batch evaluator: same rubric and tests as test-runner.mjs.
 * Usage: node tests/batch-grade.mjs [baseUrl]
 * Requires ../student.csv (header: id,name[,secretKey]); secret key is ignored.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {gradeStudent,loadRoster,categories} from './test-runner.mjs';
const dir=path.dirname(fileURLToPath(import.meta.url));
const baseUrl=process.argv[2]||'http://localhost:3000';
const students=loadRoster();
if(!students.length){console.error('No student records found in ../student.csv');process.exit(1);}
if(students.some(s=>!/^\d+$/.test(s.id))){console.error('student.csv contains invalid student IDs');process.exit(1);}
try{await fetch(baseUrl,{signal:AbortSignal.timeout(3000)});}catch(e){console.error(`Cannot connect to ${baseUrl}: ${e.message}`);process.exit(1);}
console.log(`COUNTRIES API BATCH GRADING | ${baseUrl} | ${students.length} students\nUse disposable seeded databases. Students are tested sequentially.`);
const reports=[];
for(const student of students){try{const r=await gradeStudent(student,{baseUrl,verbose:false});reports.push(r);console.log(`${student.id}: ${r.totalScore}/${r.autoMaxScore} auto, ${r.manualMaxScore} pending manual${r.warnings.length?' (cleanup warnings)':''}`);}catch(e){reports.push({student,error:e.message});console.error(`${student.id}: ${e.message}`);}}
const max=[20,20,25,20,15];
const quote=x=>'"'+String(x??'').replaceAll('"','""')+'"';
const csv=[['StudentID','Name',...categories.map((c,i)=>`${c} (${max[i]})`),'AutoScore(95)','ManualHandler(3)','ManualUnexpected500(2)','FinalScore(100)','Notes'].map(quote).join(',')];
let md='# Countries API — Grade Summary\n\nAutomatic scores: /95. Manual review: /5. Final scores are pending.\n\n| Student ID | Name | GET List /20 | GET Detail /20 | POST /25 | PUT /20 | DELETE /15 | Auto /95 | Manual /5 | Final /100 | Notes |\n|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---|\n';
const cell=x=>String(x??'').replaceAll('|','\\|').replace(/[\r\n]+/g,' ');
for(const r of reports){const notes=r.error||[...r.results.filter(x=>x.passed===false).map(x=>`${x.name}: ${x.error}`),...r.warnings].join('; ');const scores=r.error?Array(5).fill(''):categories.map(c=>r.results.filter(t=>t.category===c).reduce((s,t)=>s+(t.points??0),0));csv.push([r.student.id,r.student.name,...scores,r.totalScore,'','','',notes].map(quote).join(','));md+='| '+[r.student.id,r.student.name,...scores,r.totalScore??'N/A','Pending','Pending',notes].map(cell).join(' | ')+' |\n';}
fs.writeFileSync(path.join(dir,'grade-summary.csv'),'\uFEFF'+csv.join('\n')+'\n');
fs.writeFileSync(path.join(dir,'grade-summary.md'),md);
console.log('Saved tests/grade-summary.csv and tests/grade-summary.md');
