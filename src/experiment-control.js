// Virtual cameras and entry/exit counters sample independently of playback.
// The controller only sees delivered packets. Ground truth is used for scoring.
const sensorDefaults={interval:2,delay:2,error:8,loss:5,seed:42}
const policyDefaults={target:80,lead:10,reduce:50,gate:'all'}
function physicalTargets(r,k){
 const list=[]
 if(k==='ghat'&&r.cfg.alt)list.push('up')
 if(r.detours?.[k])list.push(r.detours[k].dest)
 if((!r.detours?.[k]||r.detours[k].share<100)&&loc[k][2]&&(k!=='ghat'||r.cfg.alt<100))list.push(loc[k][2])
 return [...new Set(list)]
}
class SensorTrial{
 constructor(run,options,policy=null){
  this.opts=options;this.policy=policy;this.start=run.t
  this.due=[];this.last={};this.limited=new Set()
  this.time={};this.switches=0
  this.keys=ids.map((k,i)=>({k,id:i,n:run.places[k].here,out:run.places[k].passed}))
  this.targets=Object.fromEntries(ids.map(k=>[k,physicalTargets(run,k)]))
  this.stale=Math.max(2,options.interval*2)+options.delay
 }
 read(r,k){
  const p=this.last[k]
  return p&&r.t-p.minute<=this.stale?p:null
 }
 tick(r,watch=null){
  const t=r.t-this.start,opt=this.opts
  let capture=null,delivered=null
  if(t%opt.interval===0){
   for(const ref of this.keys){
    const k=ref.k,s=r.places[k]
    const exits=s.passed-ref.out,entries=s.here+exits-ref.n
    ref.n=s.here;ref.out=s.passed
    const random=n=>luck(t+1,opt.seed+ref.id*109+n)
    const noisy=(v,i)=>Math.max(0,Math.round(v*(1+(random(i)*2-1)*opt.error/100)))
    const lost=random(3)*100<opt.loss
    const packet={k,minute:r.t,due:r.t+opt.delay,actual:s.here,entries,exits,lost,
     camera:lost?null:noisy(s.here,0),inCount:lost?null:noisy(entries,1),outCount:lost?null:noisy(exits,2)}
    if(!lost)this.due.push(packet)
    if(k===watch)capture=packet
   }
  }
  while(this.due.length&&this.due[0].due<=r.t){
   const packet=this.due.shift()
   this.last[packet.k]=packet
   if(packet.k===watch)delivered=packet
  }
  const rule=this.policy
  if(!rule)return {capture,delivered}
  const caps={},predicted={}
  for(const k of ids){
   const p=this.read(r,k)
   if(!p)continue
   const growth=(p.inCount-p.outCount)/opt.interval
   predicted[k]=Math.max(0,p.camera+growth*(rule.lead+r.t-p.minute))
  }
  let selected
  for(const k of ids){
   const dests=this.targets[k]
   if(!dests.length||rule.gate!=='all'&&rule.gate!==k)continue
   const before=this.limited.has(k)
   let worst=null,ratio=-1
   for(const dest of dests){
    if(predicted[dest]===undefined)continue
    const load=100*predicted[dest]/r.cfg.places[dest].cap
    if(load>ratio){ratio=load;worst=dest}
   }
   // A ten percentage point gap prevents rapid toggling. During outages
   // the trial reverts to the configured limits, including any closures.
   const limit=worst!==null&&ratio>=(before?rule.target-10:rule.target)
   if(limit){
    caps[k]=Math.floor(effectiveRate(r.cfg,k)*(100-rule.reduce)/100)
    this.limited.add(k)
    this.time[k]=(this.time[k]||0)+1
   }else this.limited.delete(k)
   if(limit!==before)this.switches++
   if(k===watch){
    const dest=worst||dests[0],p=this.read(r,dest)
    selected={gate:k,dest,actual:r.places[dest].here,received:p?.camera??null,
     age:p?r.t-p.minute:null,estimate:predicted[dest]??null,ratio:worst===null?null:ratio,
     restricted:limit,cap:limit?caps[k]:effectiveRate(r.cfg,k)}
   }
  }
  r.releaseCaps=caps
  return selected
 }
}
function average(list){return list.length?list.reduce((a,b)=>a+b,0)/list.length:null}
function* inspectSensors(r,job){
 const monitor=new SensorTrial(r,job.sensors)
 const samples=[],trace=[],k=job.k
 for(let m=0;m<=job.minutes;m++){
  const {capture,delivered}=monitor.tick(r,k)
  if(capture)samples.push(capture)
  const reading=monitor.read(r,k)
  trace.push({minute:r.t,actual:r.places[k].here,value:reading?.camera??null,age:reading?r.t-reading.minute:null,delivered:!!delivered})
  if(m===job.minutes||!r.step())break
  if(m%30===29)yield {stage:'Sampling',count:m+1,total:job.minutes}
 }
 const valid=samples.filter(p=>!p.lost&&p.due<=r.t)
 return {samples,trace,lost:samples.filter(p=>p.lost).length,received:valid.length,
  cameraError:average(valid.map(p=>Math.abs(p.actual-p.camera))),
  counterError:average(valid.filter(p=>p.minute>monitor.start).map(p=>Math.abs(p.entries-p.inCount))),
  currentError:average(trace.filter(p=>p.value!==null).map(p=>Math.abs(p.actual-p.value)))}
}
function* compareControl(original,job){
 const b=copyRun(original),monitor=new SensorTrial(b,job.sensors,job.policy)
 const left=[],right=[routeFrameAt(b)],trace=[]
 const statsA=yield* measureTrial(original,job.minutes,left,'Original limits')
 const statsB=newTrialStats(b),delay=b.delayMinutes,done=b.done,seen=b.seen
 for(let i=0;i<job.minutes&&!b.ended;i++){
  const action=monitor.tick(b,job.k)
  const minute=b.t
  b.step()
  trace.push({minute,...action,sent:b.places[job.k].sent,restrictedCount:monitor.limited.size})
  sampleTrial(statsB,b);right.push(routeFrameAt(b))
  if(i%15===14)yield {stage:'Regulating',count:i+1,total:job.minutes}
 }
 Object.assign(statsB,{delay:b.delayMinutes-delay,done:b.done-done,seen:b.seen-seen,minutes:trace.length})
 return {left,right,statsA,statsB,trace,switches:monitor.switches,limited:monitor.time}
}
