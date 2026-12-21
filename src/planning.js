// Every comparison uses the same paused state, random seed and demand window.
// Keep future times inside that window, shifting earlier near the end.
function arrivalChoices(live,input,gap){
 if(![30,60,120].includes(gap))throw Error('Invalid interval.')
 const chosen=journeyStart(live,input.minute),times=[]
 if(chosen>=1440)return []
 for(let t=chosen;t<1440&&times.length<4;t+=gap)times.push(t)
 for(let t=chosen-gap;t>=live.t&&times.length<4;t-=gap)times.unshift(t)
 return times.map(t=>({...input,minute:(live.cfg.start+t)%1440}))
}
const tripWait=a=>a.queues+a.delays
function shortestTrips(reports){
 const complete=reports.filter(a=>a.exit!==null&&a.start<1440)
 const best=Math.min(...complete.map(tripWait))
 return complete.filter(a=>tripWait(a)===best)
}

// A pressure score measures queued person-minutes at a stop in the unchanged
// trial. Never move assigned posts, exceed the pool or add beyond saturation.
function reservePlan(c,pressure,budget){
 const pool=Math.max(0,c.pool-teamCount(c))
 let left=Math.min(pool,Math.max(0,Math.floor(budget)))
 const additions=[]
 for(const k of ids.slice().sort((a,b)=>pressure[b]-pressure[a])){
  if(!left)break
  if(!pressure[k])continue
  const place=c.places[k],target=k==='steps'?c.team:stationPosts[k]
  const n=Math.min(left,target-place.police)
  if(n<=0)continue
  const updated={...c,places:{...c.places,[k]:{...place,police:place.police+n}}}
  if(effectiveRate(updated,k)<=effectiveRate(c,k)&&!(k==='steps'&&c.stairPenalty))continue
  additions.push({k,n,from:place.police,pressure:pressure[k]})
  left-=n
 }
 return additions
}

class StaffingTrial{
 constructor(live,minutes,additions=[],meter=false){
  this.run=copyRun(live)
  this.until=Math.min(10080,live.t+minutes)
  this.start={delay:live.delayMinutes,done:live.done,seen:live.seen}
  this.additions=additions
  this.meter=meter
  this.run.metered=live.metered||meter
  for(const {k,n} of additions)this.run.cfg.places[k].police+=n
  this.pressure=Object.fromEntries(ids.map(k=>[k,0]))
  this.excess=0
  this.peakStopped=live.pathWait
  this.density=live.localPeak
  this.at=live.localWhere
 }
 get finished(){return this.run.ended||this.run.t>=this.until}
 step(){
  const r=this.run
  if(this.finished)return
  r.step()
  this.peakStopped=Math.max(this.peakStopped,r.pathWait)
  if(r.localPeak>this.density){this.density=r.localPeak;this.at=r.localWhere}
  for(const k of ids){
   const s=r.places[k]
   this.pressure[k]+=r.waiters(s)
   // Area above 85% of the scenario limit, summed across all stops.
   this.excess+=Math.max(0,s.here-Math.floor(.85*r.cfg.places[k].cap))
  }
 }
 report(){
  const r=this.run
  return {additions:this.additions,meter:this.meter,pressure:this.pressure,
   delay:r.delayMinutes-this.start.delay,done:r.done-this.start.done,seen:r.seen-this.start.seen,
   excess:this.excess,peakStopped:this.peakStopped,density:this.density,at:this.at}
 }
}
function preferredTrial(results){
 const base=results[0]
 const eligible=results.filter(a=>a.delay<=base.delay&&a.excess<=base.excess&&
  a.peakStopped<=base.peakStopped&&a.density<=base.density&&a.done>=base.done&&a.seen>=base.seen)
 // A tie retains the unchanged plan when neither delay nor crowding improves.
 return eligible.sort((a,b)=>a.excess-b.excess||a.delay-b.delay)[0]
}
