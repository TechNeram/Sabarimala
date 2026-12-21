// One booked pilgrim on a private copy. All times are minutes on the
// original scenario clock, including time spent approaching the first stop.
const journeyOrigins=ids.filter(k=>!['malik','prasad','chan','swamy','back','home'].includes(k))
function journeyGroup(age){return age<=12?0:age<45?1:age<60?2:3}
function journeyStart(live,minute){return live.t+(minute-live.minute+1440)%1440}

class JourneyTrial{
 constructor(live,input){
  const {origin,minute,age,pace}=input
  if(!journeyOrigins.includes(origin))throw Error('Choose a starting place on the way to Sannidhanam.')
  if(!Number.isInteger(minute)||minute<0||minute>=1440)throw Error('Enter a valid arrival time.')
  if(!Number.isInteger(age)||age<0||age>120)throw Error('Enter an age from 0 to 120.')
  if(!Number.isInteger(pace)||pace<50||pace>150)throw Error('Choose a walking speed between 50% and 150%.')
  this.start=journeyStart(live,minute)
  if(this.start>=10080)throw Error('Arrival is beyond day seven of this run. Restart the scenario or choose an earlier time.')
  this.input={...input}
  this.group=journeyGroup(age)
  this.run=copyRun(live)
  this.visits=[]
  this.person=null
  this.pending=null
  this.darshan=null
  this.exit=null
  this.reason=''
 }
 // These four callbacks receive actual service and dispatch events. They
 // also catch stops entered and left within a single simulation tick.
 arrive(k,count){
  const {t,cfg}=this.run
  if(this.visit){
   const leg=this.visit.leg
   leg.end=t
   leg.delay=this.person.wait-leg.waitAtStart
  }
  this.visit={k,at:t,cap:cfg.places[k].cap,peak:count,peakAt:t,queues:[],leave:null,leg:null}
  this.visits.push(this.visit)
 }
 join(key){
  this.pending={key,at:this.run.t,wait:0,closed:0,began:null,service:0}
  this.visit.queues.push(this.pending)
 }
 finishQueue(wait,minutes){
  const q=this.pending
  q.wait=wait
  q.began=this.run.t
  q.service=minutes
  if(q.key==='darshan')this.darshan={start:q.began,end:q.began+minutes}
  this.pending=null
 }
 depart(next,wait){
  this.finishQueue(wait,0)
  this.visit.leave=this.run.t
  if(!next){this.exit=this.run.t;return}
  this.visit.leg={to:next,path:this.person.path,end:null,delay:0,waitAtStart:this.person.wait,peak:0}
 }
 observe(){
  const p=this.person,r=this.run,v=this.visit
  if(v.leg){
   const leg=v.leg
   leg.delay=p.wait-leg.waitAtStart
   if(p.path){
    // Observe the section occupied by this person, not a distant bottleneck.
    const l=r.paths[p.path],bin=Math.floor(p.pos*l.bins.length/l.length)
    leg.peak=Math.max(leg.peak,l.bins[bin]*pitch*laneWidth/l.area)
   }
   return
  }
  if(r.places[v.k].here>v.peak){
   v.peak=r.places[v.k].here
   v.peakAt=r.t-1
  }
  if(!this.pending)return
  const q=this.pending,c=r.cfg,k=v.k
  q.wait=r.t-q.at
  const windowKey=q.key==='gate'?k:q.key==='darshan'?'darshan':k==='malik'&&q.key==='food'?'meal':null
  if(windowKey&&!admitHours(windowKey,(r.minute+1439)%1440,c))q.closed++
  // End only on permanent constraints. Timed closures, bus intervals,
  // incidents and holds are allowed to play out normally.
  if(q.key==='gate'){
   if(!effectiveRate(c,k))this.reason='Departures are disabled at '+names(k)+'.'
   else if(hoursFor(k,c)==='closed')this.reason=names(k)+' is closed in this scenario.'
   else if((k==='nil'||k==='back')&&!c.buses)this.reason='No shuttle buses are operating at '+names(k)+'.'
  }else if(!c.places[k].units[q.key])this.reason=facilityTitle(q.key)+' is unavailable at '+names(k)+'.'
  else if(q.key==='darshan'&&hoursFor('darshan',c)==='closed')this.reason='Darshan is closed in this scenario.'
 }
 get finished(){return this.exit!==null||!!this.reason}
 step(){
  const r=this.run,k=this.input.origin
  if(this.finished)return
  if(!this.person&&r.t>=this.start){
   const station=r.places[k]
   // Motor passengers have reserved space in their destination.
   const reserved=['nil','check','pamba'].includes(k)?station.incoming:0
   if(station.here+reserved<r.cfg.places[k].cap){
    this.person=r.makePerson(k,null,true,this)
    r.external++
    r.enter(this.person,k)
   }else if(!effectiveRate(r.cfg,k)||hoursFor(k,r.cfg)==='closed'){
    this.reason=names(k)+' is full and has no departures in this scenario.'
    return
   }
  }
  r.step(true)
  if(this.person&&this.exit===null)this.observe()
  if(!this.finished&&r.t>=10080)this.reason='The seven-day simulation ended before the journey finished.'
 }
 report(){
  const end=this.exit??this.run.t
  const entryWait=(this.visits[0]?.at??end)-this.start
  let queues=entryWait,delays=0,services=0
  for(const v of this.visits){
   for(const q of v.queues){
    queues+=q.wait
    if(q.began!==null)services+=Math.min(q.service,end-q.began)
   }
   if(v.leg)delays+=v.leg.delay
  }
  return {input:this.input,group:this.group,start:this.start,base:this.run.cfg.start,end,exit:this.exit,
   visits:this.visits,darshan:this.darshan,reason:this.reason,entryWait,queues,delays,services,
   moving:end-this.start-queues-delays-services}
 }
}
