'use strict'
const fs=require('node:fs')
const assert=require('node:assert/strict')
const code=['model','outlook','planning','analysis-engine','analysis-forecast','queue-data','live-data','analysis-prediction']
 .map(name=>fs.readFileSync('src/'+name+'.js','utf8')).join('\n')
const api=new Function(code+`
 return {Simulation,preset,clone,copyRun,ids,teamCount,minuteObservers,routeFrameAt,replayChange,
  analysisJob,baselinePlan,frameIndex,planConfig,stressInputs,stressRun,learnSeries,readWaitCSV,
  forecastFeatures,forecastSamples,fitNeighbours,quantile,makeClock:clockFmt}
`)()
const {Simulation,preset,clone,copyRun,ids,teamCount,minuteObservers,routeFrameAt,replayChange,analysisJob,
 baselinePlan,frameIndex,planConfig,stressInputs,stressRun,learnSeries,readWaitCSV,forecastFeatures,forecastSamples,
 fitNeighbours,quantile}=api
function run(job,tick=()=>{}){
 const generator=analysisJob(job)
 for(let item=generator.next();;item=generator.next()){
  if(item.done)return item.value
  tick(item.value)
 }
}
const origin=preset('blockage')
origin.start=1435
const live=new Simulation(origin),frames=[routeFrameAt(live)],events=[]
minuteObservers.set(live,r=>{frames[r.t]=routeFrameAt(r)})
live.run(6)
const incident=live.addIncident('medical','mar',35,2)
events.push({type:'incident',t:6,event:clone(incident)})
live.places.neeli.holdUntil=21
events.push({type:'hold',t:6,k:'neeli',until:21})
live.run(4)
live.cfg.weather={type:'manual',start:10,zone:'all',rate:8,duration:15}
live.revision++
events.push({type:'weather',t:10,config:clone(live.cfg)})
live.run(2)
live.endIncident(incident.id)
events.push({type:'end',t:12,id:incident.id})
live.cfg.places.pamba.limit=31
events.push({type:'config',t:12,config:clone(live.cfg)})
const group={type:'add',t:12,k:'nil',n:32}
replayChange(live,group)
events.push(group)
frames[12]=routeFrameAt(live)
live.run(10)
assert.equal(frames.length,23)
assert.equal(live.minute,17)
for(let cut=0;cut<=22;cut++){
 const r=run({kind:'restore',origin,events,cut,expected:frames[cut]})
 assert.deepEqual(routeFrameAt(r),frames[cut])
}
const job={kind:'restore',origin,events,cut:22,expected:frames[22]}
const clone22=run(job)
assert.deepEqual(clone22.incidents,live.incidents)
assert.deepEqual(clone22.cfg,live.cfg)
assert.deepEqual(clone22.history,live.history)
assert.throws(()=>run({...job,expected:frames[21]}),/mismatch/)
const changed=run({...job,cut:5,expected:frames[5],plan:{...baselinePlan(origin,'mar'),rate:15}})
assert.equal(changed.cfg.places.mar.limit,15)
assert.equal(changed.incidents.length,1)
assert.equal(changed.external,0)
assert(!changed.cfg.weather)
console.log('PASS every minute replays across midnight with same-minute changes, holds, weather, incidents, cancellation and extra groups')

const before=structuredClone(live)
const pairJob={...job,kind:'compare',minutes:60,plan:baselinePlan(live.cfg,'mar')}
const equal=run(pairJob)
assert.deepEqual(equal.left,equal.right)
assert.deepEqual(equal.statsA,equal.statsB)
const independent=copyRun(live)
independent.run(60)
assert.deepEqual(equal.left.at(-1),routeFrameAt(independent))
const pair=run({...pairJob,plan:{k:'mar',rate:0,buses:10,staff:{},interval:3}})
assert.deepEqual(pair.left[0],pair.right[0])
assert.notDeepEqual(pair.left.at(-1),pair.right.at(-1))
assert.deepEqual(structuredClone(live),before)
assert.throws(()=>planConfig(origin,{...pairJob.plan,staff:{nil:200}}),/reserve/)
assert.throws(()=>planConfig(origin,{...pairJob.plan,interval:0}))
console.log('PASS paired timelines agree with independent simulation, preserve the source and distinguish interventions')

const examples=preset('surge')
examples.places.steps.police=0
examples.places.pamba.police=0
const opt=run({kind:'optimize',origin:examples,cut:3,events:[],minutes:30,k:'steps',budget:7,extra:12,objective:'delay'})
assert(opt.length>=8&&opt.some(a=>a.index===0))
assert(opt.some(a=>a.plan.staff.steps)&&opt.some(a=>a.plan.staff.pamba))
assert(opt.some(a=>a.plan.interval>1)&&opt.some(a=>a.plan.buses>examples.buses))
for(const [i,item] of opt.entries()){
 if(i)assert(item.stats.delay>=opt[i-1].stats.delay)
 const c=planConfig(examples,item.plan)
 assert(c.buses<=examples.buses+12&&teamCount(c)-teamCount(examples)<=7)
 assert(ids.every(k=>c.places[k].police>=examples.places[k].police))
}
const repeat=run({kind:'compare',origin:examples,cut:3,events:[],minutes:30,plan:opt[0].plan})
assert.deepEqual(repeat.statsB,opt[0].stats)
console.log('PASS optimizer respects officer and bus budgets and can replay the best tested plan')

const empty=preset('empty')
empty.places.mar.initial=200
for(const svc of Object.values(empty.services))svc.chance=0
const exercise={kind:'drill',origin:empty,events:[],cut:0,minutes:22,
 drill:{type:'evacuate',where:'mar',rate:20,capacity:47,duration:10,after:0}}
const result=run(exercise)
assert.equal(result.statsB.sheltered,47)
assert.equal(result.right[1].sheltered,20)
assert.equal(result.right[3].values[frameIndex.mar],153)
assert.equal(result.right[10].values[frameIndex.mar],153)
assert(result.right[11].values[frameIndex.mar]<153)
for(const r of result.right){
 assert.equal(r.active+r.done+r.sheltered,200)
 assert.equal(r.active,r.transit+ids.reduce((n,k)=>n+r.values[frameIndex[k]],0))
}
for(const type of ['medical','block','closure','breakdown']){
 const where=type==='breakdown'?'nil':'mar'
 const d=run({...exercise,origin:preset('surge'),drill:{type,where,after:1,duration:18}})
 assert.deepEqual(d.left[1],d.right[1])
 assert(d.left.some((frame,i)=>frame.queue!==d.right[i].queue),type)
}
console.log('PASS evacuation conserves every person and enforces refuge capacity. All four disturbance types change flow.')

const stress={kind:'stress',count:10,config:preset('quiet'),seed:4,minutes:30,variation:25,chance:65,rain:20}
const a=run(stress)
assert.deepEqual(a,run(stress))
assert.equal(new Set(a.map(x=>x.seed)).size,a.length)
assert(a.every(x=>x.demand>=27000&&x.demand<=45000&&x.rain>=0&&x.rain<=20))
assert(a.some(x=>x.type!=='none'))
const r=stressRun(stress.config,stressInputs(stress.config,stress,2))
r.run(30)
assert.equal(r.delayMinutes,a[2].delay)
assert.equal(quantile([5,4,3,2,1],.95),5)
console.log('PASS seeded stress scenarios and quantiles are reproducible')

const points=Array.from({length:180},(_,i)=>[i*5,10+i*2])
const trained=learnSeries([],points,15)
assert.equal(trained.estimate,374)
assert(trained.mae<1e-8&&trained.baseline===6)
assert(trained.trainEnd<trained.cut)
assert.deepEqual(forecastFeatures(points,5,0),forecastFeatures(points.slice(0,6),5,0))
assert.throws(()=>learnSeries([],points.slice(0,7),30))
assert.equal(forecastSamples([[0,1],[60,2]],15,0).length,0)
const csv='checkpoint,report_time_ist,wait_minutes,level,flow\nPamba,2026-12-20T16:11:00+05:30,45,busy,slow'
const d=Date.parse('2026-12-21T00:00:00Z')
assert.equal(readWaitCSV(csv,d).pamba[0][1],45)
assert.throws(()=>readWaitCSV(csv.replace('45','<img>'),d))
assert.throws(()=>readWaitCSV(csv,d-86400000))
assert.throws(()=>readWaitCSV('bad'))
const fit=run({kind:'forecast',source:'simulation',points:[[0,10]],horizon:30,offset:360,k:'mar',config:preset('quiet'),counts:[100,200,300,400]})
assert(fit.validation>100&&fit.training>400&&Number.isFinite(fit.estimate)&&fit.basis==='reference')
console.log('PASS AI forecast holdout, trend learning, no future features, sparse history, reference days and CSV validation')
