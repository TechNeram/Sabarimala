'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const engine=['model','outlook','planning','analysis-engine','experiment-layout','experiment-control',
 'experiment-checks','experiment-validation','experiment-causes'].map(k=>fs.readFileSync('src/'+k+'.js','utf8')).join('\n')
const {preset,Simulation,copyRun,applyLayout,SensorTrial,analysisJob,routeFrameAt,sensorDefaults,
 policyDefaults,checkedLayout,emptyLayout,LimitMonitor,validationQueue,attributeDelay,ids}=new Function(engine+
 '\nreturn {preset,Simulation,copyRun,applyLayout,SensorTrial,analysisJob,routeFrameAt,sensorDefaults,policyDefaults,checkedLayout,emptyLayout,LimitMonitor,validationQueue,attributeDelay,ids}')()
function run(job){
 const g=analysisJob(job)
 for(let step=g.next();;step=g.next())if(step.done)return step.value
}
function simple(k,n){
 const c=preset('empty')
 c.places[k].initial=n
 for(const service of Object.values(c.services))service.chance=0
 return c
}
function trial(kind,cfg,fields={}){
 return {kind,origin:cfg,cut:0,events:[],minutes:35,k:'mar',...fields}
}
const ideal={...sensorDefaults,interval:1,delay:0,error:0,loss:0}
const baseline=simple('mar',600)
baseline.places.mar.limit=20
const original=new Simulation(baseline)
const validation=run({kind:'validation',origin:baseline,events:[],maxWait:60,rows:[
 {k:'mar',minute:0,observed:35},{k:'mar',minute:5,observed:20},{k:'mar',minute:32,observed:0}]})
assert.deepEqual(validation.rows.map(x=>x.model),[30,25,0])
assert.equal(validation.pairs,3)
assert.equal(validation.mae,10/3)
assert.equal(validation.bias,0)
assert.equal(validationQueue(original,'nil'),original.spotQ)
assert.equal(validationQueue(original,'temple'),original.places.temple.stops.darshan.q)
const censored=run({kind:'validation',origin:baseline,events:[],maxWait:2,rows:[{k:'mar',minute:0,observed:10}]})
assert.equal(censored.pairs,0);assert.equal(censored.mae,null)
assert.equal(censored.rows[0].model,null)
const afterHold=run({kind:'validation',origin:baseline,events:[{type:'hold',t:3,k:'mar',until:10}],maxWait:50,rows:[{k:'mar',minute:0,observed:10}]})
assert.equal(afterHold.rows[0].model,37)
console.log('PASS validation tracks FIFO clearance across holds, matches special queues and excludes unresolved waits')

const jam=structuredClone(baseline)
jam.places.sara.initial=jam.places.sara.cap=70
jam.hours.sara='closed'
jam.paths.mar.metres=10
jam.places.mar.minutes=1
const cause=run(trial('causes',jam))
assert(cause.ranked.some(c=>c.trail.join('/')==='mar/sara'&&c.label==='Closed by schedule'))
assert(cause.route<0)
assert.equal(cause.local,cause.ranked.reduce((sum,x)=>sum+x.delay,0))
const probe=new Simulation(preset('blockage'))
for(let t=0;t<25;t++){
 probe.step()
 assert.equal(ids.reduce((n,k)=>n+attributeDelay(probe,k,{}),0),probe.waiting+probe.pathWait+probe.vehicleWait)
}
const incident=run(trial('causes',preset('blockage')))
assert(incident.ranked.find(c=>c.type==='block'))
console.log('PASS cause chains trace a downstream closure and every waiting person is attributed once')

const sensorJob=trial('sensors',baseline,{sensors:{...ideal,delay:3},k:'sara'})
const sensor=run(sensorJob)
assert.equal(sensor.trace[2].value,null)
assert.equal(sensor.trace[3].value,sensor.trace[0].actual)
assert.equal(sensor.cameraError,0)
assert.equal(sensor.counterError,0)
assert.equal(sensor.received,sensor.samples.length-3)
assert(sensor.samples.some(x=>x.entries>0))
const lost=run({...sensorJob,sensors:{...ideal,loss:100}})
assert.equal(lost.received,0);assert.equal(lost.cameraError,null)
const repeat=trial('sensors',baseline,{sensors:{...sensorDefaults,error:25}})
assert.deepEqual(run(repeat),run(repeat))
assert(run(repeat).cameraError>0)
console.log('PASS delayed sensor packets, exact counters, 100% dropout and deterministic count error')

const busy=structuredClone(baseline)
busy.places.sara.cap=100
busy.places.sara.initial=90
busy.places.sara.limit=1
const rule={...policyDefaults,gate:'mar',lead:0}
const paired=trial('control',busy,{policy:rule,sensors:ideal})
const controlled=run(paired)
assert.equal(controlled.trace[0].cap,10)
assert.equal(controlled.trace[0].sent,10)
assert(controlled.limited.mar>0)
const missing=run({...paired,sensors:{...ideal,loss:100}})
assert.deepEqual(missing.left,missing.right)
const testRun=new Simulation(busy),meter=new SensorTrial(testRun,ideal,rule)
for(const [n,limited] of [[90,true],[75,true],[69,false],[79,false],[80,true]]){
 testRun.places.sara.here=n
 assert.equal(meter.tick(testRun,'mar').restricted,limited)
 testRun.t++
}
const closed=structuredClone(busy);closed.hours.mar='closed'
assert(run({...paired,origin:closed}).trace.every(x=>x.sent===0))
console.log('PASS regulation observes hysteresis and closures, and reverts to original rules without readings')

const proposal=emptyLayout()
proposal.paths.mar={dest:'hall',metres:100,minutes:2,share:100,lanes:3,bends:[[998,388],[1132,309]]}
proposal.gates.new_mar={position:50,rate:4}
proposal.stops.hall={cap:950,area:400,limit:12}
const invalid=structuredClone(proposal)
invalid.paths.mar.dest='ghat'
assert.throws(()=>checkedLayout(invalid))
invalid.paths.mar.dest='malik'
assert.throws(()=>checkedLayout(invalid))
invalid.paths.mar.dest='hall'
invalid.paths.mar.bends=[['<b>',1]]
assert.throws(()=>checkedLayout(invalid))
const edited=copyRun(original)
applyLayout(edited,proposal)
const gate=edited.paths.new_mar.gate
for(let i=0;i<60;i++){
 const prev=gate.passed
 edited.step()
 assert(gate.passed-prev<=4)
 assert.equal(edited.total,edited.active+edited.done)
 const inLane=Object.values(edited.paths).reduce((n,l)=>n+l.count,0)
 assert.equal(inLane,edited.inFlight)
 assert.equal(edited.places.sara.here,0)
}
assert(gate.passed>0&&gate.held>0)
assert.equal(original.t,0);assert.equal(original.paths.new_mar,undefined)
assert.equal(edited.places.hall.zones[0].area,400*.62)
const shut=structuredClone(proposal)
shut.gates.new_mar.rate=0
const blocked=run(trial('editor',baseline,{layout:shut}))
assert.equal(blocked.counts[0].crossings,0)
assert.equal(blocked.statsB.seen,0)
assert(blocked.counts[0].stopped>0)
const partial=structuredClone(proposal)
partial.paths.mar.share=40
const split=new Simulation(baseline)
applyLayout(split,partial)
split.run(50)
assert(split.paths.mar.entries&&split.paths.new_mar.entries)
assert.equal(split.paths.mar.entries+split.paths.new_mar.entries,split.places.mar.passed)
assert.equal(split.places.hall.incoming,split.paths.new_mar.count+split.paths.sara.count+split.paths.pul.count)
console.log('PASS route editing rejects loops, enforces gates, accounts for split traffic and preserves the original')

const checker=new LimitMonitor(original,{scope:'all',queue:10,density:1,duration:3})
for(let i=1;i<=6;i++){
 checker.inspect(i,'queue','mar','Mar','mar',i%2?11:10)
 checker.inspect(i,'queue','sara','Sara','sara',i%2?9:11)
}
assert.equal(checker.first,null)
for(let i=7;i<10;i++)checker.inspect(i,'density','mar','Mar','mar',1.01)
assert.equal(checker.first.start,7)
assert.equal(checker.first.t,9)
const verification={kind:'verify',config:preset('surge'),count:Number(process.env.VERIFY_TRIALS||10),variation:25,chance:50,
 rain:20,minutes:60,seed:11,policy:policyDefaults,sensors:sensorDefaults,layout:proposal,
 limits:{scope:'all',queue:5000,density:3,duration:3}}
const checked=run(verification)
assert.equal(checked.length,verification.count)
assert.equal(checked[0].type,'base')
assert(checked.some(r=>r.first))
for(const index of [0,checked.length-1]){
 const review=run({...verification,kind:'witness',index})
 assert.deepEqual(checked[index],review.row)
 assert.equal(review.frames.length,61)
 assert(review.frames.at(-1).design[0].entered>0)
}
const quiet=run({...verification,count:1,limits:{scope:'mar',queue:500000,density:5000,duration:10}})
assert.equal(quiet[0].first,null)
console.log('PASS bounded checks across',checked.length,'trials with sensors, controller and edits, strict limits and matching violation replays')
