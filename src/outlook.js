// Advance a separate simulation. structuredClone preserves the shared people,
// vehicles, event destinations and trip references. Restore class methods only.
function copyRun(live){
 return restoreRun(structuredClone(live))
}
function restoreRun(copy){
 Object.setPrototypeOf(copy,Simulation.prototype)
 function restore(q){Object.setPrototypeOf(q,Queue.prototype)}
 restore(copy.spotQ);restore(copy.bookQ)
 for(const station of Object.values(copy.places)){
  restore(station.ready)
  for(const desk of Object.values(station.stops))restore(desk.q)
 }
 return copy
}
function holdReason(run,k){
 const s=run.places[k]
 if(!run.waiters(s))return ''
 if(k==='nil'&&run.spotQ.n){
  if(!admitHours('spot',run.minute,run.cfg))return 'Spot booking closed'
  if(run.spot>=run.cfg.spotLimit)return 'Spot quota used'
  if(!run.cfg.spotRate)return 'Spot counter paused'
 }
 if(k==='road'&&run.bookQ.n&&run.reserved>=run.cfg.booking)return 'Virtual quota used'
 if(s.ready.n){
  const reason=releaseReason(run,k)
  if(reason)return reason
  if(s.blocked&&!['Incident closure','Closed by schedule','Phased hold','Manual hold','Release limit set to zero'].includes(s.blocked))return s.blocked
 }
 for(const f of s.order){
  const desk=s.stops[f]
  if(!desk.q.n)continue
  if(!run.cfg.places[k].units[f])return facilityTitle(f)+' unavailable'
  if(f==='darshan'&&!admitHours('darshan',run.minute,run.cfg))return 'Darshan closed'
  if(k==='malik'&&f==='food'&&!admitHours('meal',run.minute,run.cfg))return 'Meal break'
 }
 return ''
}
function sampleLoad(run,k){
 const s=run.places[k]
 const back=s.backlog
 return {t:run.t,n:s.here,q:run.waiters(s),stalled:s.stalled,reason:holdReason(run,k),
  pathQ:back?.stopped||0,path:back?.id,streak:back?.streak||0,pathDensity:s.worst?.density||0,
  zone:s.hot.title,zoneLoad:s.hot.load,zoneDensity:s.hot.density}
}
class CrowdOutlook{
 constructor(){
  this.minutes=30;this.watch=70;this.high=85
  this.invalidate()
 }
 invalidate(){this.source=null;this.future=null;this.frames=[];this.rows={};this.alerts=[]}
 level(ratio){return ratio>=1?3:ratio>=this.high/100?2:ratio>=this.watch/100?1:0}
 update(live){
  // A rolling window normally costs just one extra step per simulated minute.
  if(this.source!==live||this.settings!==live.cfg||this.external!==live.external||this.revision!==live.revision||live.t<this.time){
   this.invalidate()
   this.source=live;this.settings=live.cfg;this.external=live.external;this.revision=live.revision
  }
  const end=Math.min(10080,live.t+this.minutes)
  const key=[live.t,this.minutes,this.watch,this.high].join('-')
  if(this.key===key&&this.rows.road)return
  this.key=key;this.time=live.t
  if(!live.ended&&!this.future)this.future=copyRun(live)
  while(this.frames.length&&this.frames[0].t<=live.t)this.frames.shift()
  const f=this.future
  if(!live.ended){
   while(f.t<end&&f.step()){
    if(f.t<=live.t)continue
    const counts={}
    for(const k of ids)counts[k]=sampleLoad(f,k)
    this.frames.push({t:f.t,counts})
   }
  }
  this.alerts=[]
  for(const k of ids){
   const cap=live.cfg.places[k].cap,now=sampleLoad(live,k)
   const series=[now]
   for(const frame of this.frames)if(frame.t<=end)series.push(frame.counts[k])
   let peak=now,peakQ=now,first=null,stall=null,spill=null,zone=null
   for(const point of series){
    if(point.n>peak.n)peak=point
    if(point.q>peakQ.q)peakQ=point
    if(!first&&this.level(point.n/cap))first=point
    if(!spill&&point.streak>=5&&point.pathQ>0)spill=point
    if(!zone&&point.zoneLoad>=1&&point.n<cap)zone=point
    if(!stall&&point.stalled>=5&&point.q>0)stall=point
   }
   const level=this.level(peak.n/cap),present=this.level(now.n/cap)
   const threshold=level===3?1:level===2?this.high/100:this.watch/100
   const crossing=level?series.find(p=>p.n/cap>=threshold):null
   const event=crossing||spill||stall||zone
   const row={k,cap,now,peak,peakQ,series,first,level,present,stall,spill,zone,event,rank:level||Number(!!event)}
   this.rows[k]=row
   if(event)this.alerts.push(row)
  }
  this.alerts.sort((a,b)=>b.rank-a.rank||a.event.t-b.event.t||b.peak.n/b.cap-a.peak.n/a.cap)
 }
}
