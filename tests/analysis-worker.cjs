'use strict'
// Exercise the shipped worker, including its boundary with the DOM code.
const {Worker}=require('node:worker_threads')
const fs=require('node:fs')
const assert=require('node:assert/strict')
const html=fs.readFileSync('dist/index.html','utf8')
const source=html.split('<script>')[1].split('\n// END OF ANALYSIS ENGINE')[0]
assert(source.includes('function analysisWorkerMain()'))
const count=Number(process.env.ANALYSIS_TRIALS||20)
const worker=new Worker('const {parentPort}=require("node:worker_threads");const self={postMessage:x=>parentPort.postMessage(x)};\n'+
 source+'\nanalysisWorkerMain();parentPort.on("message",data=>self.onmessage({data}));parentPort.postMessage({ready:preset("surge")})',{eval:true})
const rows=[]
let config
worker.on('message',msg=>{
 if(msg.failure)throw Error(msg.failure)
 if(msg.ready){
  config=msg.ready
  assert.equal(config.demand,110000)
  worker.postMessage({kind:'stress',count,config,seed:42,rain:24,variation:25,chance:40,minutes:60})
 }else if(msg.progress){
  if(msg.progress.row){
   rows.push(msg.progress.row)
   assert.equal(msg.progress.count,rows.length)
  }
 }else if(Array.isArray(msg.result)){
  assert.deepEqual(msg.result,rows)
  assert.equal(rows.length,count)
  assert.equal(new Set(rows.map(x=>x.seed)).size,count)
  assert(rows.every(x=>x.minutes===60&&Number.isFinite(x.delay)&&x.peakQueue>=0&&x.peakLoad>=0))
  console.log('PASS bundled worker completed',count,'peak-rush trials. Peak queues ranged from',Math.min(...rows.map(x=>x.peakQueue)),'to',Math.max(...rows.map(x=>x.peakQueue)))
  worker.postMessage({kind:'restore',origin:config,events:[],cut:12})
 }else{
  assert.equal(msg.result.t,12)
  assert(msg.result.places.steps.ready.a instanceof Array)
  console.log('PASS restored the full crowd ledger through a structured clone')
  worker.terminate()
 }
})
