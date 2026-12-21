// Attribute each waiting person to a single queue or blocked link at
// the end of a tick. Follow a downstream stop only with evidence that
// it is out of space. The intervention is a separate simulation.
function queueCause(r,k,link=null,chain=[]){
 const trail=[...chain,k],s=r.places[k]
 const cause=(type,label,where=k)=>({type,label,where,trail})
 if(!link){
  const block=s.blocked
  if(block==='Incident closure'||block==='Manual hold'||block==='Phased hold'||block==='Closed by schedule')
   return cause('hold',block)
  if(block==='Waiting for parking')return cause('parking',block)
  if(block==='Waiting for a bus')return cause('bus',block)
  if(block.startsWith('Path full toward'))link=s.link.find(p=>block.endsWith(names(p.dest)))
  if(block.startsWith('Holding for ')&&loc[k][2]){
   const dest=loc[k][2]
   if(r.places[dest].here+r.places[dest].incoming>=r.cfg.places[dest].cap)return downstreamCause(r,dest,trail)
  }
  if(!link){
   if(r.currentEvents.some(e=>e.where===k&&e.type==='medical'))return cause('medical','Medical slowdown')
   if(effectiveRate(r.cfg,k)<r.cfg.places[k].limit)return cause('staff','Staffing limits release')
   return cause('gate','Gate throughput')
  }
 }
 if(link.blocked)return cause('block','Path obstruction',link.id)
 if(r.places[link.dest].here>=r.cfg.places[link.dest].cap)return downstreamCause(r,link.dest,trail)
 return cause('path',link.wet?'Wet path with stalled flow':'Walking lane congestion',link.id)
}
function downstreamCause(r,k,trail){
 const s=r.places[k]
 if(s.ready.n&&s.blocked&&!trail.includes(k))return queueCause(r,k,null,trail)
 return {type:'capacity',label:'Downstream holding area full',where:k,trail:[...trail,k]}
}
function attributeDelay(r,k,causes){
 const s=r.places[k]
 let total=0
 function add(n,c){
  if(!n)return
  total+=n
  const id=[c.type,c.where,c.label,c.service,...c.trail].join('-')
  const a=causes[id]??={...c,delay:0,minutes:0,first:r.t,peak:0}
  a.delay+=n;a.minutes++
  if(n>a.peak){a.peak=n;a.peakAt=r.t}
 }
 const local=(type,label)=>({type,label,where:k,trail:[k]})
 if(s.ready.n)add(s.ready.n,queueCause(r,k))
 if(k==='road')add(r.bookQ.n,local('quota','Virtual booking quota'))
 if(k==='nil')add(r.spotQ.n,local('spot','Spot booking'))
 for(const f of s.order)add(s.stops[f].q.n,{...local('service',facilityTitle(f)+' queue'),service:f})
 if(roadKeys.includes(k))add(s.link.reduce((n,v)=>n+(v.held?v.count:0),0),local('breakdown','Delayed vehicle'))
 else for(const path of s.link)if(path.stopped)add(path.stopped,queueCause(r,k,path))
 return total
}
function testCause(b,cause){
 const k=cause.where,c=b.cfg,d=c.places[k]
 const boost=n=>Math.max(1,Math.ceil(n*1.25))
 function omit(type){b.incidents=b.incidents.filter(e=>e.where!==k||e.type!==type)}
 switch(cause.type){
  case 'service':
   d.units[cause.service]=boost(d.units[cause.service])
   return 'The trial increased '+facilityTitle(cause.service)+' units to '+d.units[cause.service]
  case 'hold':
   if(cause.label==='Manual hold')b.places[k].holdUntil=0
   if(cause.label==='Incident closure')omit('closure')
   if(cause.label==='Phased hold')d.hold=0
   if(cause.label==='Closed by schedule')c.hours[k]='00:00-24:00'
   return 'The trial removed the selected hold'
  case 'quota':c.booking=boost(c.booking);return 'The trial increased booking quota to '+c.booking
  case 'spot':c.spotRate=boost(c.spotRate);return 'The trial increased spot service to '+c.spotRate+' / min'
  case 'bus':c.buses=boost(c.buses);c.busInterval=1;return 'The trial used '+c.buses+' buses with dispatch every minute'
  case 'parking':c.parking=boost(c.parking);return 'The trial increased parking to '+c.parking
  case 'medical':case 'breakdown':case 'block':omit(cause.type);return 'The trial omitted this disruption'
  case 'capacity':d.cap=boost(d.cap);return 'The trial raised the holding limit to '+d.cap
  case 'path':{
   const leg=b.paths[k]
   leg.lanes.push({a:[],i:0});leg.area=leg.length*leg.lanes.length*laneWidth/leg.bins.length
   return 'The trial added one walking lane'
  }
  case 'staff':d.police=k==='steps'?c.team:stationPosts[k];return 'The trial used a fully staffed gate without a reserve constraint'
  default:d.limit=boost(d.limit);return 'The trial raised the release limit to '+d.limit+' / min'
 }
}
function* diagnoseRun(r,job){
 const b=copyRun(r),causes={},left=[],right=[]
 const before=r.delayMinutes,other=b.delayMinutes
 for(let i=0;i<job.minutes&&r.step();i++){
  left.push(attributeDelay(r,job.k,causes))
  if(i%30===29)yield {stage:'Tracing queues',count:i+1,total:job.minutes}
 }
 const ranked=Object.values(causes).sort((a,b)=>b.delay-a.delay)
 const primary=ranked[0]
 const change=primary?testCause(b,primary):null
 if(change)for(let i=0;i<job.minutes&&b.step();i++){
  right.push(attributeDelay(b,job.k,{}))
  if(i%30===29)yield {stage:'Testing cause',count:i+1,total:job.minutes}
 }
 const sum=xs=>xs.reduce((a,v)=>a+v,0)
 return {ranked,left,right,change,local:sum(left),delta:change?sum(right)-sum(left):null,
  route:change?(b.delayMinutes-other)-(r.delayMinutes-before):null}
}
