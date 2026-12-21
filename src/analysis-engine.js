// A compact frame captures every stop at the end of one model minute.
// The complete person ledger is rebuilt only to branch from that minute.
const frameStride=7
const frameIndex=Object.fromEntries(ids.map((k,i)=>[k,i*frameStride]))
function routeFrameAt(r){
 const values=new Uint32Array(ids.length*frameStride)
 for(const k of ids){
  const s=r.places[k],i=frameIndex[k]
  values[i]=s.here
  values[i+1]=r.waiters(s)
  values[i+2]=s.onLink
  values[i+3]=roadKeys.includes(k)?s.link.reduce((n,v)=>n+(v.held?v.count:0),0):s.link.reduce((n,p)=>n+p.stopped,0)
  values[i+4]=r.cfg.places[k].cap
  values[i+5]=s.incoming
  values[i+6]=s.sent
 }
 return {t:r.t,queue:r.waiting+r.pathWait+r.vehicleWait,delay:r.delayMinutes,seen:r.seen,
  done:r.done,active:r.active,transit:r.inFlight,sheltered:r.sheltered,values,
  ...(r.detours?{design:layoutCounts(r)}:{})}
}
function sameFrame(a,b){
 return ['t','queue','delay','seen','done','active','transit','sheltered'].every(k=>a[k]===b[k])&&
  a.values.length===b.values.length&&a.values.every((x,i)=>x===b.values[i])
}
function replayChange(r,entry){
 if(entry.type==='add'){
  delete r.starting[entry.k]
  r.add(entry.k,entry.n,true);r.external+=entry.n
  if(r.history.at(-1)?.[0]===r.t)r.history.pop()
  r.record()
 }else if(entry.type==='config'||entry.type==='weather'){
  r.cfg=clone(entry.config)
  if(entry.type==='weather')r.revision++
 }else if(entry.type==='hold'){
  r.places[entry.k].holdUntil=entry.until
 }else if(entry.type==='incident'){
  const e=entry.event
  const added=r.addIncident(e.type,e.where,e.end-e.start,e.start-r.t)
  if(added.id!==e.id)throw Error('Incident order changed during replay.')
 }else if(entry.type==='end')r.endIncident(entry.id)
 else throw Error('Unknown change in replay.')
}
function* rebuildRun(job){
 const r=new Simulation(job.origin)
 let index=0
 while(true){
  while(job.events[index]?.t===r.t)replayChange(r,job.events[index++])
  if(r.t===job.cut)break
  if(r.t>job.cut||!r.step())throw Error('The selected minute is outside the recorded run.')
  if(r.t%20===0)yield {stage:'Replaying',count:r.t,total:job.cut}
 }
 if(job.expected&&!sameFrame(routeFrameAt(r),job.expected))throw Error('Replay mismatch. The original run is unchanged.')
 return r
}
function planConfig(c,plan){
 const result=clone(c)
 if(!plan)return result
 const {k,rate,buses,interval,staff}=plan
 const valid=(v,max)=>Number.isInteger(v)&&v>=0&&v<=max
 if(!ids.includes(k)||!valid(rate,1000)||!valid(buses,1200)||![1,2,3,5].includes(interval))throw Error('Check the trial settings.')
 result.places[k].limit=rate
 result.buses=buses;result.busInterval=interval
 let added=0
 for(const [id,n] of Object.entries(staff)){
  if(!ids.includes(id)||!valid(n,2000-result.places[id].police))throw Error('Invalid reserve assignment.')
  added+=n
  result.places[id].police+=n
 }
 if(added>Math.max(0,c.pool-teamCount(c)))throw Error('This trial needs more reserve officers than are available.')
 result.mode='custom'
 return result
}
function baselinePlan(c,k){
 return {k,rate:c.places[k].limit,buses:c.buses,interval:c.busInterval||1,staff:{}}
}
// The evacuation exercise has a separate, abstract refuge. Only people
// ready to leave the affected stop can enter it. Nobody is counted twice.
class EvacuationRun extends Simulation{
 dispatch(s){
  const e=this.drill
  if(e.where!==s.id||this.t<e.start||this.t>=e.end)return super.dispatch(s)
  s.sent=0;s.blocked='Evacuation drill'
  let space=Math.min(e.rate,e.capacity-this.sheltered)
  while(space-->0&&s.ready.n){
   const p=s.ready.pop(this.t)
   p.wait+=this.t-p.since
   p.at='refuge';s.here--;this.sheltered++
  }
  s.stalled=s.ready.n?s.stalled+1:0
 }
}
function setDrill(r,e){
 if(e.type==='evacuate'){
  if(!ids.includes(e.where)||![e.rate,e.capacity,e.duration,e.after].every(Number.isInteger)||
     e.rate<1||e.capacity<1||e.duration<1||e.after<0)throw Error('Check the refuge inputs.')
  Object.setPrototypeOf(r,EvacuationRun.prototype)
  r.drill={...e,start:r.t+e.after,end:r.t+e.after+e.duration}
 }else r.addIncident(e.type,e.where,e.duration,e.after)
}
function newTrialStats(r){
 return {delay:0,excess:0,seen:0,done:0,peakQueue:0,peakStop:'',peakAt:0,peakHere:0,
  peakLoad:0,blocked:0,peakT:0,sheltered:0,minutes:0}
}
function sampleTrial(stats,r){
 const q=r.waiting+r.pathWait+r.vehicleWait
 if(q>stats.peakQueue){stats.peakQueue=q;stats.peakT=r.t}
 stats.blocked=Math.max(stats.blocked,r.pathWait+r.vehicleWait)
 for(const k of ids){
  const here=r.places[k].here,limit=r.cfg.places[k].cap
  const ratio=here/limit
  if(ratio>stats.peakLoad){
   stats.peakLoad=ratio;stats.peakStop=k;stats.peakAt=r.t;stats.peakHere=here
  }
  stats.excess+=Math.max(0,here-Math.floor(.85*limit))
 }
}
function* measureTrial(r,minutes,frames,stage){
 const start=r.t,delay=r.delayMinutes,seen=r.seen,done=r.done
 const stats=newTrialStats(r)
 if(frames)frames.push(routeFrameAt(r))
 for(let i=1;i<=minutes;i++){
  if(!r.step())break
  sampleTrial(stats,r)
  if(frames)frames.push(routeFrameAt(r))
  if(stage&&i%15===0)yield {stage,count:i,total:minutes}
 }
 stats.delay=r.delayMinutes-delay;stats.seen=r.seen-seen;stats.done=r.done-done
 stats.minutes=r.t-start;stats.sheltered=r.sheltered
 return stats
}
function* compareBranches(a,job){
 const b=copyRun(a)
 if(job.drill)setDrill(b,job.drill)
 else b.cfg=planConfig(a.cfg,job.plan)
 const left=[],right=[]
 const statsA=yield* measureTrial(a,job.minutes,left,'Scenario A')
 const statsB=yield* measureTrial(b,job.minutes,right,'Scenario B')
 return {left,right,statsA,statsB}
}
function buildCandidates(c,settings,pressure){
 const {k,budget,extra}=settings
 const base=baselinePlan(c,k)
 const pool=Math.min(budget,Math.max(0,c.pool-teamCount(c)))
 const byQueue=Object.fromEntries(reservePlan(c,pressure,pool).map(x=>[x.k,x.n]))
 const priority={...pressure,[k]:Math.max(1,...Object.values(pressure))+1}
 const byTarget=Object.fromEntries(reservePlan(c,priority,pool).map(x=>[x.k,x.n]))
 // Include a plan for upstream/downstream queues even if the selected
 // gate could absorb the entire reserve on its own.
 const elsewhere=Object.fromEntries(reservePlan(c,{...pressure,[k]:0},pool).map(x=>[x.k,x.n]))
 const plans=new Map()
 function add(p){
  const plan={...base,...p}
  plans.set(JSON.stringify(plan),plan)
 }
 const buses=Math.min(1200,c.buses+extra)
 const low=Math.round(base.rate*.8),high=Math.min(k==='steps'?180:1000,Math.round(base.rate*1.15))
 add({});add({staff:byTarget});add({staff:byQueue});add({staff:elsewhere})
 add({buses});add({interval:1});add({interval:2});add({interval:3})
 for(const rate of [low,base.rate,high]){
  add({rate})
  add({rate,staff:byTarget,buses,interval:1})
  add({rate,staff:byQueue,buses,interval:2})
  add({rate,staff:byQueue,buses:Math.round((c.buses+buses)/2),interval:1})
 }
 return [...plans.values()]
}
function* optimizeTrial(r,job){
 const probe=copyRun(r),pressure=Object.fromEntries(ids.map(k=>[k,0]))
 for(let t=0;t<job.minutes&&probe.step();t++){
  for(const k of ids)pressure[k]+=probe.waiters(probe.places[k])
  if(t%30===0)yield {stage:'Checking queues',count:t+1,total:job.minutes}
 }
 const plans=buildCandidates(r.cfg,job,pressure),results=[]
 for(const [index,plan] of plans.entries()){
  const trial=copyRun(r)
  trial.cfg=planConfig(r.cfg,plan)
  const stats=yield* measureTrial(trial,job.minutes,null)
  results.push({plan,stats,index})
  yield {stage:'Testing plans',count:index+1,total:plans.length}
 }
 const score=s=>job.objective==='seen'?-s.seen:job.objective==='excess'?s.excess:s.delay
 results.sort((a,b)=>score(a.stats)-score(b.stats)||a.stats.excess-b.stats.excess||
  a.stats.delay-b.stats.delay||b.stats.seen-a.stats.seen||a.index-b.index)
 return results
}
function quantile(values,p){
 if(!values.length)return null
 const sorted=values.slice().sort((a,b)=>a-b)
 return sorted[Math.max(0,Math.ceil(p*sorted.length)-1)]
}
function stressInputs(c,j,i){
 const draw=n=>luck(i+1,j.seed+n)
 const seed=1+((j.seed-1+7919*i)%99999)
 const initial=ids.reduce((a,k)=>a+c.places[k].initial,0)
 const demand=Math.min(500000-initial,Math.round(c.demand*(1+(2*draw(1)-1)*j.variation/100)))
 const rain=Math.round(draw(2)*j.rain*10)/10
 const type=draw(3)*100<j.chance?['block','medical','breakdown','closure'][Math.floor(draw(4)*4)]:'none'
 const options=type==='breakdown'?['nil','check','back']:['pamba','neeli','appa','mar','sara','hall','steps']
 const where=type==='none'?'':options[Math.floor(draw(5)*options.length)]
 const after=type==='none'?0:Math.floor(draw(6)*j.minutes*.6)
 const duration=type==='none'?0:Math.min(j.minutes-after,10+Math.floor(draw(7)*51))
 return {trial:i+1,seed,demand,rain,type,where,after,duration}
}
function stressRun(c,x){
 const settings=clone(c)
 settings.seed=x.seed;settings.demand=x.demand
 settings.weather={type:'manual',zone:'all',rate:x.rain,start:0,duration:10080}
 const r=new Simulation(settings)
 if(x.type!=='none')r.addIncident(x.type,x.where,x.duration,x.after)
 return r
}
function* stressTest(job){
 const results=[]
 for(let i=0;i<job.count;i++){
  const x=stressInputs(job.config,job,i)
  const r=stressRun(job.config,x)
  const stats=yield* measureTrial(r,job.minutes,null)
  const row={...x,...stats}
  results.push(row)
  yield {stage:'Stress testing',count:i+1,total:job.count,row}
 }
 return results
}
function* analysisJob(job){
 if(job.kind==='validation')return yield* validateHistory(job)
 if(job.kind==='verify')return yield* verifyLimits(job)
 if(job.kind==='witness')return yield* verifyOne(job,job.index,true)
 if(job.kind==='stress')return yield* stressTest(job)
 if(job.kind==='forecast')return yield* trainForecast(job)
 const run=yield* rebuildRun(job)
 if(job.kind==='restore'){
  if(job.plan)run.cfg=planConfig(run.cfg,job.plan)
  return run
 }
 if(job.kind==='stressPreview'){
  const frames=[]
  yield* measureTrial(run,job.minutes,frames,'Reviewing trial')
  return frames
 }
 if(run.ended)throw Error('Move the starting minute back to an active part of the run.')
 if(job.kind==='causes')return yield* diagnoseRun(run,job)
 if(job.kind==='sensors')return yield* inspectSensors(run,job)
 if(job.kind==='control')return yield* compareControl(run,job)
 if(job.kind==='editor')return yield* compareLayout(run,job)
 if(job.kind==='optimize')return yield* optimizeTrial(run,job)
 if(job.kind==='compare'||job.kind==='drill')return yield* compareBranches(run,job)
 throw Error('Unknown analysis.')
}
