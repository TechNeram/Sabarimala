// Check the UI's data boundaries without a DOM, a network connection or Web Workers.
'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const source=['model','outlook','planning','analysis-engine','analysis-forecast','analysis-worker',
 'live-data','history','analysis-ui','analysis-trials','analysis-prediction'].map(k=>fs.readFileSync('src/'+k+'.js','utf8')).join('\n')
const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor
const run=new AsyncFunction('assert','document',source+String.raw`
 const elements={}
 const $=key=>elements[key]??={reportValidity:()=>true}
 const localDistrict=false,tr=x=>x,translate=String,fmt=String
 const but=()=>'',ic=but,issue=e=>{$('problem').textContent=e}
 let sim=new Simulation(preset('quiet')),recording=[]
 startTimeline()
 sim.run(155)
 const old=clone(sim.cfg)
 sim.cfg.buses=66
 recording.push({type:'config',t:155,config:clone(sim.cfg)})
 sim.run(5)
 study={tab:'forecast',cut:150,partial:[]}
 $('labSource').value='simulation'
 $('labTarget').value='nil'
 $('labHorizon').value='15'
 const wait=async()=>{
  for(let i=0;study.abort&&i<2500;i++)await new Promise(resolve=>setTimeout(resolve,5))
  assert(!study.abort)
  assert(!$('problem').textContent,$('problem').textContent)
 }
 // Capture the value passed to the renderer after the model completes.
 forecastResults=out=>{study.result=out}
 await predictStudy()
 await wait()
 assert.deepEqual(study.job.config,old)
 assert.equal(study.result.basis,'simulation')
 assert.equal(study.result.latest[0],150)
 assert.equal(study.job.points.length,151)
 assert.equal(sim.t,160)
 assert.match(rankQueues(runTimeline.frames[0],'nil'),/lab-inspect-/)
 console.log('PASS simulation forecast uses earlier config and excludes every minute after rewind')

 const header='checkpoint,report_time_ist,wait_minutes,level,flow'
 const lines=Array.from({length:84},(_,i)=>{
  const x=istNow(Date.now()-(85-i)*5*minuteMs)
  return 'Nilakkal,'+x.date+'T'+x.clock+'+05:30,'+(i+5)+',free,moving'
 })
 const file=[header,...lines.reverse(),lines[0]].join('\r\n')
 $('labSource').value='file'
 $('labFile').files=[{size:file.length,text:async()=>file}]
 await predictStudy()
 await wait()
 assert.equal(study.job.points.length,84)
 assert.equal(study.result.basis,'observed')
 assert.equal(study.result.latest[1],88)
 assert.equal(Math.round(study.result.estimate),91)
 console.log('PASS dated wait file is sorted, deduplicated and forecast independently of simulated occupancy')

 let complete
 $('labFile').files=[{size:100,text:()=>new Promise(resolve=>{complete=resolve})}]
 const pending=predictStudy()
 analysisAction('cancel')
 $('labSource').value='simulation'
 await predictStudy()
 complete(file)
 await pending
 await wait()
 assert.equal(study.result.basis,'simulation')
 assert.equal(study.result.latest[0],150)
 console.log('PASS cancelled imports cannot replace a newer forecast')
`)
run(assert,{}).catch(err=>{console.error(err);process.exitCode=1})
