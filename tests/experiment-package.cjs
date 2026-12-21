'use strict'
// Exercise the exact worker source embedded in the executable page.
const fs=require('node:fs')
const assert=require('node:assert/strict')
const {Worker}=require('node:worker_threads')
const html=fs.readFileSync('dist/index.html','utf8')
const engine=html.split('<script>')[1].split('\n// END OF ANALYSIS ENGINE')[0]
const support=['live-data','analysis-ui','experiment-ui','experiment-results','experiment-reports'].map(n=>fs.readFileSync('src/'+n+'.js','utf8')).join('\n')
const {preset,emptyLayout,policyDefaults,sensorDefaults,matchReports,experimentSummary,reportDocument}=
 new Function(engine+'\n'+support+String.raw`
 const fmt=x=>Math.round(x).toLocaleString("en-US")
 const tabular=(head,rows)=>"<table>"+[head,...rows].map(row=>"<tr>"+row.map(v=>"<td>"+v+"</td>").join("")+"</tr>").join("")+"</table>"
 return {preset,emptyLayout,policyDefaults,sensorDefaults,matchReports,experimentSummary,reportDocument}
 `)()
const start=Date.UTC(2026,11,21,6)/60000
const windows=matchReports({pamba:[[start-1,1],[start,10],[start+1440,7]],temple:[[start+1439,2]]},'all','',360)
assert.equal(windows.date,'2026-12-21')
assert.deepEqual(windows.rows.map(row=>row.minute),[0,1439])
assert.equal(matchReports({pamba:[[start-1,1]]},'pamba','2026-12-20',360).rows[0].minute,1439)
assert.throws(()=>matchReports({},'nil','',360),/No dated/)
console.log('PASS IST start cutoffs, missing reports and automatic selection of the best covered 24-hour window')
const worker=new Worker('const {parentPort}=require("node:worker_threads");const self={postMessage:m=>parentPort.postMessage(m)};\n'+
 engine+'\nanalysisWorkerMain();parentPort.on("message",data=>self.onmessage({data}));',{eval:true})
function request(job){
 return new Promise((resolve,reject)=>{
  function receive(msg){
   if(msg.progress)return
   worker.off('message',receive)
   if(msg.failure)reject(Error(msg.failure))
   else resolve(msg.result)
  }
  worker.on('message',receive)
  worker.postMessage(job)
 })
}
async function test(){
 const base=preset('surge')
 const layout=emptyLayout()
 layout.gates.mar={position:20,rate:7}
 const common={origin:base,config:base,k:'mar',events:[],cut:1,minutes:20,sensors:sensorDefaults}
 const cases=[{kind:'causes'},{kind:'sensors'},{kind:'control',policy:policyDefaults},{kind:'editor',layout},
  {kind:'verify',layout,policy:policyDefaults,count:3,variation:30,chance:50,rain:12,seed:77,limits:{scope:'all',density:2,queue:500,duration:2}},
  {kind:'validation',date:windows.date,maxWait:20,rows:[windows.rows[0]]}]
 const sections=[]
 for(const extra of cases){
  const job={...common,...extra}
  const results=await request(job)
  if(job.kind==='verify'){
   const witness=await request({...job,kind:'witness',index:2})
   assert.deepEqual(witness.row,results[2])
   assert.equal(witness.frames.length,21)
  }
  const summary=experimentSummary(job.kind,job,results)
  assert(summary.finding&&summary.metrics.length===4)
  sections.push({...summary,settings:'<img src="untrusted">',stamp:'2026-12-21'})
 }
 const report=reportDocument(sections)
 assert.equal(report.match(/<article>/g).length,cases.length)
 assert(report.includes('&lt;img')&&report.includes('<svg')&&report.includes('<table>'))
 assert(!/<script|<iframe|<img|NaN|undefined|Infinity|https?:\/\//.test(report))
 console.log('PASS serialized trial jobs, deterministic witness replay and escaped offline report with tables and plots')
}
test().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>worker.terminate())
