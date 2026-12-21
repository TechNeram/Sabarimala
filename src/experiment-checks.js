// Bounded simulation monitor. A streak belongs to a single queue, zone or
// walking link. Streaks at different locations cannot be combined.
class LimitMonitor{
 constructor(r,rule){
  this.rule=rule;this.streak={};this.first=null;this.peakQueue=0;this.peakDensity=0
  this.stops=rule.scope==='all'?ids:[rule.scope]
  this.links=Object.values(r.paths).filter(p=>rule.scope==='all'||p.from===rule.scope)
 }
 inspect(t,type,id,label,k,value){
  const limit=this.rule[type],key=type+'-'+id
  if(type==='queue')this.peakQueue=Math.max(this.peakQueue,value)
  else this.peakDensity=Math.max(this.peakDensity,value)
  if(value<=limit){this.streak[key]=0;return}
  const n=this.streak[key]=(this.streak[key]||0)+1
  if(n>=this.rule.duration&&!this.first){
   this.first={type,label,k,value,limit,start:t-n+1,t}
  }
 }
 sample(r){
  for(const k of this.stops){
   const s=r.places[k],name=names(k)
   this.inspect(r.t,'queue',k,name,k,r.waiters(s))
   for(const zone of s.zones){
    if(zone.share)this.inspect(r.t,'density',k+zone.title,name+' · '+zone.title,k,zone.density)
   }
   if(roadKeys.includes(k)){
    const held=s.link.reduce((n,v)=>n+(v.held?v.count:0),0)
    this.inspect(r.t,'queue',k+'-road',name+' · vehicles',k,held)
   }
  }
  for(const l of this.links){
   const label=names(l.from)+' → '+names(l.dest)+(l.custom?' · proposed':'')
   this.inspect(r.t,'queue',l.id+'-path',label,l.from,l.stopped)
   this.inspect(r.t,'density',l.id+'-path',label,l.from,l.density)
  }
 }
}
function verificationInput(job,index){
 if(!index)return {trial:1,seed:job.config.seed,demand:job.config.demand,rain:null,type:'base',where:'',after:0,duration:0}
 const inputs=stressInputs(job.config,job,index-1)
 return {...inputs,trial:index+1}
}
function* verifyOne(job,index,review=false){
 const x=verificationInput(job,index)
 const run=index?stressRun(job.config,x):new Simulation(job.config)
 if(job.layout)applyLayout(run,job.layout)
 const sensorSeed=job.policy?job.sensors.seed+index:null
 const meter=job.policy?new SensorTrial(run,{...job.sensors,seed:sensorSeed},job.policy):null
 const checker=new LimitMonitor(run,job.limits)
 const frames=review?[]:null
 while(true){
  checker.sample(run)
  if(review)frames.push(routeFrameAt(run))
  if(run.t>=job.minutes||run.ended)break
  meter?.tick(run)
  run.step()
  if(run.t%60===0)yield {stage:'Checking limits',count:index+1,total:job.count}
 }
 const row={...x,sensorSeed,minutes:run.t,peakQueue:checker.peakQueue,peakDensity:checker.peakDensity,
  first:checker.first,delay:run.delayMinutes,switches:meter?.switches||0}
 return review?{row,frames}:row
}
function* verifyLimits(job){
 const results=[]
 for(let i=0;i<job.count;i++){
  const row=yield* verifyOne(job,i)
  results.push(row)
  yield {stage:'Checking limits',count:i+1,total:job.count,row}
 }
 return results
}
