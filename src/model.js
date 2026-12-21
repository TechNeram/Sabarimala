/* The model uses one-minute steps. A person occupies exactly one place or
   link until they exit. Motor traffic reserves space. Walkers queue on finite paths. */
const locations = [
 // id, label, next, transit minutes, releases per minute, holding capacity,
 // area in m², services (simultaneous users), optional map caption.
 ['road','Laha · approach','nil',28,190,150000,85000,{water:28,wc:32}],
 ['nil','Nilakkal','check',33,165,24000,28000,{wc:1090,food:460,water:55,rest:2300,aid:16,scan:42}],
 ['check','Chalakkayam','pamba',10,185,6200,3600,{verify:36}],
 ['pamba','Pamba','ghat',12,139,16000,15200,{food:650,wc:346,rest:2700,water:65,aid:22}],
 ['ghat','Triveni · Ganapathy','neeli',12,130,8000,6500,{bath:1500,water:45}],
 ['neeli','Neelimala','appa',16,109,4100,2200,{water:39,rest:350,aid:7}],
 ['appa','Appachimedu','sabari',13,105,3500,1800,{rest:350,water:37,aid:12}],
 ['sabari','Sabaripeedam','mar',7,108,3200,1600,{water:34,wc:10}],
 ['mar','Marakkoottam','sara',17,94,4300,2150,{aid:9,water:35,rest:430}],
 ['sara','Saramkuthi','hall',14,90,7600,4100,{water:54,rest:630}],
 ['hall','Valiya Nadapanthal','steps',4,88,8000,4500,{wc:160,water:52,security:44,aid:9}],
 ['steps','18 holy steps','temple',2,70,1700,1050,{}],
 ['temple','Sannidhanam','malik',5,86,4600,4000,{darshan:320,water:40,aid:17}],
 ['malik','Malikappuram','prasad',5,105,4000,2950,{food:1000,wc:965,rest:1700,water:55}],
 ['prasad','Prasadam counters','chan',14,114,5200,3700,{prasadam:52}],
 ['chan','Chandranandan Road','swamy',13,105,3800,2450,{water:40}],
 ['swamy','Swamy Ayyappan Road','back',46,120,6200,4100,{water:40,rest:390,aid:7}],
 ['back','Pamba · return','home',43,169,13500,9300,{water:60}],
 ['home','Nilakkal · departure',null,0,195,24000,26000,{}],
 ['erum','Erumeli','perur',91,47,26000,24000,{food:340,water:38,wc:72,aid:9}],
 ['perur','Perur Thodu','koyi',37,46,9000,5400,{water:22}],
 ['koyi','Koyikkakavu','kala',50,46,6000,3400,{water:16}],
 ['kala','Kaalaketti','azh',32,39,9000,5500,{rest:240,water:22}],
 ['azh','Azhutha','inchi',75,38,12000,8800,{water:25,rest:330}],
 ['inchi','Inchipparakota','mukku',56,37,8700,6200,{rest:230,water:24}],
 ['mukku','Mukkuzhi','kari',110,37,6400,3600,{water:24,aid:5}],
 ['kari','Karimala','ghat',178,32,9900,6900,{water:25,rest:370,aid:5}],
 ['up','Swamy Road · uphill','mar',51,62,5100,3200,{water:28,rest:280}],
 ['sath','Sathram','pul',120,22,12000,8000,{rest:250,water:26,wc:31}],
 ['pul','Pulmedu','hall',146,24,7000,4100,{rest:245,water:21,aid:6}]
]
const loc=Object.fromEntries(locations.map(a=>[a[0],a]))
const ids=Object.keys(loc)
const names=k=>loc[k]?.[1]||'Exited'
// Physical dimensions are adjustable scenario inputs. Screen distances are schematic.
// Foot travel includes the approaches to each gate, including the upper court after
// the steps. The short staircase itself is a capacity-controlled service.
const pathSize={
 pamba:[640,6],ghat:[510,5],neeli:[610,5],appa:[550,5],sabari:[330,5],mar:[740,5],sara:[610,5],
 hall:[155,6],steps:[96,5],temple:[190,5],malik:[220,5],prasad:[640,5],chan:[590,5],swamy:[2300,5],
 erum:[5100,3],perur:[1950,3],koyi:[2550,3],kala:[1600,3],azh:[3300,3],inchi:[2530,3],
 mukku:[5350,3],kari:[7950,3],sath:[5550,3],pul:[6800,3],alt:[180,4],up:[2350,4]
}
const roadKeys=['road','nil','check','back']
const pitch=.75,laneWidth=.8
const pathKeys=Object.keys(pathSize)
const pathStart=k=>k==='alt'?'ghat':k
const pathEnd=k=>k==='alt'?'up':loc[k][2]
const incidentTypes={
 rain:'Heavy rain',medical:'Medical emergency',block:'Blocked path',breakdown:'Vehicle breakdown',closure:'Gate closure'
}
function makeLeg(id,d,from=pathStart(id),dest=pathEnd(id)){
 const cells=Math.max(4,Math.ceil(d.metres/30))
 return {id,from,dest,length:d.metres,lanes:Array.from({length:d.lanes},()=>({a:[],i:0})),
  bins:new Uint32Array(cells),stops:new Uint32Array(cells),area:d.metres*d.lanes*laneWidth/cells,
  count:0,stopped:0,queueM:0,streak:0,peakStopped:0,peakDensity:0,maxBin:0,peakBin:0,
  density:0,delay:0,rotation:0,blocked:false,entries:0,exits:0}
}
function addToBin(leg,pos,stopped){
 const bin=(pos*leg.bins.length/leg.length)|0
 const n=++leg.bins[bin]
 if(n>leg.bins[leg.maxBin])leg.maxBin=bin
 if(stopped){leg.stops[bin]++;leg.stopped++}
}
function updateZone(run,s){
 const d=run.cfg.places[s.id]
 const booking=s.id==='nil'?run.spotQ.n:s.id==='road'?run.bookQ.n:0
 const reserve=(s.id==='nil'||s.id==='road') ? .17 : 0
 const serviceShare=s.order.length ? .38 : 0
 const zones=s.zones
 zones[0].share=1-reserve-serviceShare;zones[0].n=s.ready.n
 zones[1].share=serviceShare;zones[1].n=s.here-s.ready.n-booking
 zones[2].share=reserve;zones[2].n=booking
 s.hot=zones[0]
 for(const z of zones){
  if(!z.share)continue
  z.area=d.area*z.share
  z.density=z.n/z.area
  z.load=z.n/(d.cap*z.share)
  if(z.density>s.hot.density)s.hot=z
 }
 s.peakZone=Math.max(s.peakZone,s.hot.density)
}
function activeIncidents(run){return run.incidents.filter(e=>e.start<=run.t&&run.t<e.end)}
function incidentAt(run,type,k){
 return run.incidents.some(e=>e.type===type&&(e.where===k||e.where==='all')&&e.start<=run.t&&run.t<e.end)
}

// The four zones use separate hourly forecast series. Rain is an explicit
// scenario input, frozen before running any comparisons or forecasts.
const rainZones={
 pamba:['pamba','ghat','neeli','appa','alt','up','swamy'],
 temple:['sabari','mar','sara','hall','steps','temple','malik','prasad','chan'],
 erum:['erum','perur','koyi','kala','azh','inchi','mukku','kari'],
 sath:['sath','pul']
}
const zoneFor=Object.fromEntries(Object.entries(rainZones).flatMap(([z,keys])=>keys.map(k=>[k,z])))
function rainRate(w,t,zone){
 if(!w||t<w.start||t>=w.start+w.duration)return 0
 if(w.type==='manual')return w.zone==='all'||w.zone===zone?w.rate:0
 return w.values[zone][Math.floor((t-w.start+w.offset)/60)]
}
// Scenario assumptions, not a measured relationship for this pilgrimage.
// 12 mm/h preserves the previous rain preset's 73% free walking pace.
function rainFactor(rate){return 1-.45*rate/(rate+8)}
function walkwayWeather(r,k){
 const rate=rainRate(r.cfg.weather,r.t,zoneFor[k])
 const incident=incidentAt(r,'rain',k)
 const factor=Math.min(rainFactor(rate),incident ? .60 : 1)
 return {rate,incident,factor,spacing:pitch*(1+.6*(1-factor))}
}
function validateRain(w){
 const int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b
 const validRate=v=>Number.isFinite(v)&&v>=0&&v<=500
 if(w&&int(w.start,0,10080)&&int(w.duration,1,10080)){
  const {type,start,duration}=w
  if(type==='manual'&&validRate(w.rate)&&(w.zone==='all'||Object.keys(rainZones).includes(w.zone)))
   return {type,start,duration,rate:w.rate,zone:w.zone}
  if(type==='forecast'&&duration===1440&&int(w.offset,0,59)&&typeof w.date==='string'&&
     /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):00$/.test(w.date)&&Number.isFinite(Date.parse(w.date+'+05:30'))){
   const values={}
   for(const zone of Object.keys(rainZones)){
    const series=w.values?.[zone]
    if(!Array.isArray(series)||series.length!==25||!series.every(validRate))throw Error('Invalid hourly rain')
    values[zone]=[...series]
   }
   return {type,start,duration,offset:w.offset,date:w.date,values}
  }
 }
 throw Error('Invalid rainfall settings')
}

const service={
 wc:['Toilets','stalls',4,22],food:['Meal hall','seats',22,25],water:['Drinking water','outlets',1,32],
 aid:['Medical care','care places',21,0.45],rest:['Rest shelters','spaces',19,15],bath:['Bathing ghats','places',16,67],
 scan:['Entry & booking','desks',1,100],verify:['Ticket check','lanes',1,100],
 security:['Security check','lanes',1,100],darshan:['Darshan','places',3,100],prasadam:['Prasadam','counters',1,42]
}
const defaults={
 road:610,nil:3600,check:180,pamba:1700,ghat:590,neeli:350,appa:260,sabari:145,mar:580,
 sara:1200,hall:1730,steps:720,temple:380,malik:510,prasad:280,chan:290,swamy:190,back:890,home:165,
 erum:260,perur:90,koyi:0,mukku:0,kala:69,inchi:92,up:0,azh:96,kari:88,sath:175,pul:74
}
const ageLabels=['Children · 0–12','Ages 13–44','Ages 45–59','Ages 60+']
const stationPosts={road:6,nil:18,check:6,pamba:20,ghat:12,neeli:4,appa:4,sabari:3,mar:10,sara:10,hall:14,steps:12,temple:15,malik:6,prasad:7,chan:4,swamy:5,back:12,home:6,erum:4,perur:1,koyi:2,mukku:2,kala:2,azh:4,inchi:1,kari:2,up:0,sath:5,pul:2}
function teamCount(c){return ids.reduce((sum,k)=>sum+c.places[k].police,0)}
function effectiveRate(c,k){
 const z=c.places[k]
 if(k==='steps'){
   const unassisted=Math.min(z.limit,c.solo)
   return Math.floor(unassisted+(z.limit-unassisted)*Math.min(1,z.police/c.team))
 }
 const proportion=Math.min(1,z.police/Math.max(1,stationPosts[k]))
 return Math.ceil(z.limit*(1-c.coordination/100*(1-proportion)))
}
function preset(mode='mandala'){
 const factor={quiet:.25,mandala:1,surge:2,rain:1,cohort:0,empty:0}[mode]??1
 const conf={mode,start:360,seed:42,demand:({quiet:36000,mandala:80000,surge:110000,rain:80000,cohort:0,empty:0})[mode]??80000,
 paths:Object.fromEntries(pathKeys.map(id=>[id,{metres:pathSize[id][0],lanes:pathSize[id][1]}])),altMinutes:4,
 profile:mode==='surge'?'rush':'waves',forest:4,sathram:2,buses:180,seats:50,layover:8,parking:12000,
 parkShare:74,carLoad:6,walking:100,stepSchedule:1,forestSchedule:1,
 hours:Object.fromEntries([...ids,'spot','darshan','meal'].map(k=>[k,''])),spotRate:30,spot:18,spotLimit:19000,booking:71000,seedPark:1,alt:0,forestClose:720,mix:[8,58,21,13],speeds:[81,100,90,69],spread:16,solo:48,team:12,pool:240,coordination:15,stairPenalty:72,places:{},services:{}}
 for(const [k,,next,minutes,limit,cap,area,services] of locations)
   conf.places[k]={release:5,hold:0,initial:mode==='cohort'&&k==='nil'?5000:Math.round(defaults[k]*factor),limit,minutes,cap,area,police:stationPosts[k],units:{...services}}
 for(let [k,[,,time,chance]] of Object.entries(service))conf.services[k]={time,chance}
 if(mode==='rain')conf.weather={type:'manual',start:0,duration:10080,rate:12,zone:'all'}
 if(mode==='blockage'){
  conf.places.mar.initial=3100;conf.places.sabari.initial=1800;conf.places.appa.initial=1800
 }
 if(mode==='midday'){
  // Illustrative queue under the normal 13:00–15:00 closure.
  conf.start=765;conf.demand=0
  for(const k of ids)conf.places[k].initial=0
  const group={pamba:3000,neeli:2200,appa:1800,mar:3200,sara:4950,hall:5350,steps:760}
  for(const [k,n] of Object.entries(group))conf.places[k].initial=n
 }
 return conf
}
const clone=a=>JSON.parse(JSON.stringify(a))
function luck(i,j){let x=(Math.imul(i+1,0x9e3779b1)+Math.imul(j,0x85ebca77))|0;x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return ((x^(x>>>16))>>>0)/4294967296}
class Queue{
 constructor(){this.a=[];this.i=0;this.out=0;this.shift=0;this.last=-1}
 get n(){return this.a.length-this.i}
 get first(){return this.a[this.i]}
 push(x){this.a.push(x)}
 pop(t){
  if(this.last!==t){this.last=t;this.shift=0}
  this.shift++;this.out++
  const p=this.a[this.i++];this.a[this.i-1]=null;if(this.i>256&&this.i*2>this.a.length){this.a=this.a.slice(this.i);this.i=0}return p}
}
// Daily IST windows are half-open. Empty input uses the seasonal scenario.
// Named service windows close only that service, never an entire station.
const seasonalHours={
 steps:'03:00-13:00, 15:00-23:00',spot:'00:00-19:00',
 meal:'06:30-11:00, 12:00-15:00, 18:30-23:00',
 koyi:'06:00-17:00',azh:'07:00-14:30',mukku:'07:00-15:00',sath:'07:00-12:00'
}
const parsedHours=new Map()
function parseHours(text){
 const value=text.trim().toLowerCase()
 if(parsedHours.has(value))return parsedHours.get(value)
 if(!value||value==='all')return [[0,1440]]
 if(value==='closed')return []
 const windows=[]
 for(const piece of value.split(',')){
  const match=piece.trim().match(/^(\d\d?):([0-5]\d)\s*[-–]\s*(\d\d?):([0-5]\d)$/)
  if(!match)return null
  const start=Number(match[1])*60+Number(match[2]),end=Number(match[3])*60+Number(match[4])
  if(start>=1440||end>1440||start===end)return null
  if(start<end)windows.push([start,end])
  else{windows.push([start,1440]);if(end)windows.push([0,end])}
 }
 parsedHours.set(value,windows)
 return windows
}
function hoursFor(k,c){
 if(c.hours[k].trim())return c.hours[k].trim().toLowerCase()
 if(k==='darshan')return hoursFor('steps',c)
 if(k==='steps'&&!c.stepSchedule)return ''
 if(['koyi','azh','mukku','sath'].includes(k)&&!c.forestSchedule)return ''
 if(k==='sath'&&c.forestClose!==720)return '07:00-'+clockFmt(c.forestClose)
 return seasonalHours[k]||''
}
function admitHours(k,h,c){
 if(!c.hours[k]&&!seasonalHours[k]&&k!=='darshan')return true
 return parseHours(hoursFor(k,c)).some(([from,to])=>h>=from&&h<to)
}
function timeStatus(k,h,c){
 const text=hoursFor(k,c)
 if(!text)return {open:true,text:'No timed limit',next:''}
 const slots=parseHours(text),open=admitHours(k,h,c)
 const edges=[...new Set(slots.flat())].map(n=>(n-h+1440)%1440).filter(n=>n>0).sort((a,b)=>a-b)
 const delta=edges.find(n=>admitHours(k,(h+n)%1440,c)!==open)
 const next=delta?(open?'Closes ':'Opens ')+clockFmt(h+delta)+(h+delta>=1440?' tomorrow':''):''
 return {open,text:text==='all'?'All day':text==='closed'?'Closed':text.replaceAll('-','–'),next,delta}
}
function queueType(k){
 const systems={
  road:'Virtual admission and parking',nil:'Spot booking, entry checks and bus boarding',
  check:'Ticket verification lanes',pamba:'Holding lanes and phased release',ghat:'Bathing and bridge approach',
  mar:'Regulated approach to the queue complex',sara:'Waiting bays and release gates',
  hall:'Barricaded lanes and security checks',steps:'Assisted climb in narrow lines',
  temple:'Darshan queue',prasad:'Prasadam counters',malik:'Meal and service queues',
  back:'Return bus boarding',home:'Departures',chan:'One-way return flyover',
  koyi:'Forest entry gate',azh:'Forest checkpoint',mukku:'Forest checkpoint',sath:'Timed trail entry'
 }
 return systems[k]||'Trail and service queues'
}
function districtMotion(run,k){
 const instruction=run.regulation?.[k]
 return instruction&&run.t<instruction.end?instruction.flow:''
}
function releaseReason(s,k){
 if(k!=='nil'&&districtMotion(s,k)==='held')return 'Reported hold'
 const st=s.places[k],d=s.cfg.places[k]
 if(incidentAt(s,'closure',k))return 'Incident closure'
 if(st.holdUntil>s.t)return 'Manual hold'
 if(!admitHours(k,s.minute,s.cfg))return 'Closed by schedule'
 if(d.hold&&s.minute%(d.release+d.hold)>=d.release)return 'Phased hold'
 if(!d.limit)return 'Release limit set to zero'
 return ''
}
const clockFmt=m=>String(Math.floor(m/60)%24).padStart(2,'0')+':'+String(Math.floor(m)%60).padStart(2,'0')
const facilityTitle=t=>service[t][0]
function waveWeights(c){
 let vector=[],sum=0
 for(let i=0;i<1440;i++){
  let hr=((i+c.start)%1440)/60
  let wave=(h,w)=>Math.exp(-((hr-h)**2)/(2*w*w))
  let a=c.profile==='flat'?1:c.profile==='rush'?.35+5*wave(8,1.35)+1.3*wave(19,2):.62+1.7*wave(5,2)+1.05*wave(17.5,2.3)+.55*wave(23,1)
  sum+=a;vector.push(sum)
 }
 return vector.map(x=>Math.round(x/sum*c.demand))
}
function newState(k,item){
 const desks={}
 for(const t in item.units)desks[t]={name:t,q:new Queue(),active:new Set(),using:0,served:0,wait:0,peak:0}
 return {id:k,holdUntil:0,stalled:0,here:0,incoming:0,onLink:0,peak:0,peakQueue:0,passed:0,wait:0,waits:0,
   zones:['Departure queue','Service areas','Booking queue'].map(title=>({title})),peakZone:0,worst:null,backlog:null,
   stops:desks,order:Object.keys(desks),ready:new Queue(),peakDensity:0,link:[],sent:0,blocked:'',last:0}
}
// Only the run on screen has a timeline. Worker trials and forecast copies
// do not retain per-minute records or copy callbacks into the worker.
const minuteObservers=new WeakMap()
class Simulation{
 constructor(config){
  this.cfg=clone(config);this.t=0;this.generated=0;this.sheltered=0;this.total=0;this.done=0;this.seen=0;this.inFlight=0
  this.sumMinutes=0;this.waitTotal=0;this.peakQ=0;this.peakPark=0;this.peakActive=0;this.parked=0;this.external=0
  this.peakPlace='';this.maxLocal=0;this.schedule=waveWeights(this.cfg);this.events=[];this.places={};this.history=[]
  this.spot=0;this.reserved=0;this.spotQ=new Queue();this.bookQ=new Queue();this.spotsWaiting=0
  this.paths={};this.pathOrder=pathKeys.slice();this.incidents=[];this.revision=0;this.currentEvents=[];this.metered=false
  this.vehicleId=0;this.vehicleWait=0;this.pathWait=0;this.fleetLoss=0
  this.peakLocalDensity=0;this.peakLocalName='';this.peakOnPath=0;this.delayMinutes=0
  this.passengerBus=[0,0];this.traces=new Map();this.freshSeed=null;this.nextPersonId=1
  this.ageStats=ageLabels.map(()=>({entered:0,done:0,total:0,wait:0,step:0}));this.starting={};this.tripTimes=[]
  for(const id of ids)this.places[id]=newState(id,this.cfg.places[id])
  for(const id of this.pathOrder){
   const link=makeLeg(id,this.cfg.paths[id])
   this.paths[id]=link
   this.places[link.from].link.push(link)
  }
  for(const id of ids)this.add(id,this.cfg.places[id].initial,true)
  if(config.mode==='blockage')this.addIncident('block','mar',35)
  this.initial=this.total;this.finishPaths();this.record()
 }
 get minute(){return (this.cfg.start+this.t)%1440}
 get day(){return Math.floor((this.cfg.start+this.t)/1440)+1}
 get active(){return this.total-this.done-this.sheltered}
 get complete(){return this.active===0&&this.generated===this.cfg.demand}
 get ended(){return this.complete||this.t>=10080}
 write(p,msg){if(p.log)p.log.push([this.t,msg])}
 makePerson(k,vehicle,initial,journey=null){
  // Reserve zero for a single guest in a private trial. The background
  // arrivals keep their original IDs, service draws and vehicle assignments.
  const id=journey?0:this.nextPersonId++
  this.total++
  let age=0,u=100*luck(id,this.cfg.seed+193)
  while(age<3 && u>=this.cfg.mix[age]){u-=this.cfg.mix[age];age++}
  if(journey)age=journey.group
  const variation=journey?journey.input.pace/100:1+this.cfg.spread/100*(luck(id,this.cfg.seed+38)*2-1)
  const pace=this.cfg.speeds[age]/100*variation
  this.ageStats[age].entered++
  let p={id,age,vehicle,start:this.t,since:this.t,part:0,at:k,walk:1/pace,walked:0,wait:0,flag:0,log:null,ride:null,path:null,lane:0,pos:0,prev:0,mpm:0,stopped:false}
  if(journey)p.journey=journey
  else if(!this.starting[k]||!initial&&!this.freshSeed){
    p.log=[];this.traces.set(id,p);if(!initial&&!this.freshSeed)this.freshSeed=id;this.starting[k]??=id
  }
  if(initial&&['malik','prasad','chan','swamy','back','home'].includes(k))p.flag=1
  return p
 }
 add(k,n,initial=false){
  const c=this.cfg
  let remain=n
  while(remain>0){
   const size=Math.min(remain,c.carLoad)
   const cars=luck(this.nextPersonId,c.seed+126)*100<c.parkShare
   let car=null
   if(k==='road'||k==='nil'&&initial&&c.seedPark&&this.parked<c.parking){
     if(cars){car={left:size,parked:k==='nil'};if(car.parked)this.parked++}
   }
   for(let j=0;j<size;j++){
    const p=this.makePerson(k,car,initial)
    if(k==='road'&&!initial){
     this.places.road.here++;this.write(p,'Laha · seeking admission')
     if(luck(p.id,c.seed+701)*100<c.spot){
      p.needsSpot=true;this.offer(p,this.places.road)
     }else this.bookQ.push(p)
    }else this.enter(p,k)
   }
   remain-=size
  }
 }
 admit(){
  if(this.t&&this.minute===0){this.spot=0;this.reserved=0}
  let arrivals=(this.schedule[this.t]??this.cfg.demand)-this.generated
  if(arrivals>0){
   let er=0,sa=0
   for(let n=this.generated;n<this.generated+arrivals;n++){
    let r=100*luck(n,this.cfg.seed+5)
    if(r<this.cfg.forest)er++
    else if(r<this.cfg.forest+this.cfg.sathram)sa++
   }
   this.generated+=arrivals
   this.add('road',arrivals-er-sa);this.add('erum',er);this.add('sath',sa)
  }
  while(this.bookQ.n&&this.reserved<this.cfg.booking){
   const p=this.bookQ.pop(this.t);this.reserved++;p.wait+=this.t-p.since
   this.write(p,'Virtual allocation');this.offer(p,this.places.road)
  }
  if(this.spotQ.n&&districtMotion(this,'nil')!=='held'&&admitHours('spot',this.minute,this.cfg)){
   let left=this.cfg.spotRate
   while(left>0&&this.spotQ.n&&this.spot<this.cfg.spotLimit){
    left--
    const p=this.spotQ.pop(this.t);this.spot++;p.wait+=this.t-p.since
    this.write(p,'Spot allocation at Nilakkal');this.offer(p,this.places.nil)
   }
  }
 }
 enter(p,k){
  p.path=null;p.stopped=false;p.at=k;p.since=this.t;p.part=0;let st=this.places[k];st.here++
  p.journey?.arrive(k,st.here)
  this.write(p,'Arrived · '+names(k))
  if(k==='nil'&&p.needsSpot){
   p.needsSpot=false;this.spotQ.push(p);this.write(p,'Joined · Nilakkal spot booking');return
  }
  if(k==='malik'&&!p.flag){this.seen++;p.flag=1}
  this.offer(p,st)
 }
 offer(p,st){
  while(p.part<st.order.length){
   const t=st.order[p.part++]
   let chance=this.cfg.services[t].chance
   if(p.journey&&t==='darshan')chance=100
   if(t==='rest'||t==='aid')chance*=Math.min(2,p.walk*(1+p.walked/900))
   if(t==='wc'&&st.id==='sabari')chance*=.11
   if(t==='wc'&&st.id==='road')chance*=.25
   if(t==='water'&&st.id==='road')chance*=.4
   if(t==='rest'&&['neeli','appa','mar','swamy'].includes(st.id))chance*=.48
   if(t==='food'&&st.id==='malik'&&!admitHours('meal',this.minute,this.cfg))continue
   if(luck(p.id,this.cfg.seed+ids.indexOf(st.id)*19+p.part)*100>=chance)continue
   p.journey?.join(t)
   p.since=this.t;st.stops[t].q.push(p);this.write(p,'Joined · '+facilityTitle(t));return
  }
  p.journey?.join('gate')
  p.since=this.t;st.ready.push(p)
 }
 later(min,e){(this.events[this.t+min]??=[]).push(e)}
 releaseEvents(){
  for(const e of this.events[this.t]||[]){
    const {p,st,desk}=e
    desk.using--;desk.active.delete(p);desk.served++
    if(desk.name==='rest')p.walked=Math.max(0,p.walked-60)
    this.offer(p,st)
  }
  this.events[this.t]=null
 }
 serve(st){
  const def=this.cfg.places[st.id]
  for(const name of st.order){
   const desk=st.stops[name],svc=this.cfg.services[name]
   const short=['scan','verify','security'].includes(name)
   const cap=def.units[name]*(short?5:1)
   if(st.id==='malik'&&name==='food'&&!admitHours('meal',this.minute,this.cfg))continue
   if(name==='darshan'&&!admitHours('darshan',this.minute,this.cfg))continue
   while(desk.q.n&&desk.using<cap){
    const p=desk.q.pop(this.t),wait=this.t-p.since
    p.journey?.finishQueue(wait,svc.time)
    desk.wait+=wait;p.wait+=wait;desk.using++;desk.active.add(p)
    this.write(p,facilityTitle(name)+' · service')
    this.later(svc.time,{p,st,desk})
   }
   desk.peak=Math.max(desk.peak,desk.q.n)
  }
 }
 addIncident(type,where,minutes,delay=0){
  const valid=type==='block'?pathKeys.includes(where):type==='breakdown'?roadKeys.includes(where):
   type==='rain'?where==='all'||pathKeys.includes(where):['medical','closure'].includes(type)&&ids.includes(where)
  if(!valid||!Number.isInteger(minutes)||minutes<1||minutes>1440||!Number.isInteger(delay)||delay<0||delay>10080)throw Error('Invalid incident')
  const start=this.t+delay
  const e={id:++this.revision,type,where,start,end:start+minutes,tripId:null}
  this.incidents.push(e)
  return e
 }
 endIncident(id){
  const e=this.incidents.find(item=>item.id===id)
  if(e&&e.end>this.t){e.end=this.t;e.cancelled=e.start>=this.t;this.revision++}
 }
 // Vehicles reserve their next bay at boarding. All riders stay together on
 // each stretch. A breakdown holds one vehicle until the incident is cleared.
 moveVehicles(){
  this.fleetLoss=0;this.vehicleWait=0
  for(const k of roadKeys){
   const st=this.places[k],dest=this.places[loc[k][2]]
   const faults=this.currentEvents.filter(e=>e.type==='breakdown'&&e.where===k)
   if(k!=='road')this.fleetLoss+=faults.length
   let n=0
   for(const v of st.link){
    v.prev=v.progress;v.held=false
    for(const e of faults){
     if(e.tripId===null)e.tripId=v.id
     if(e.tripId===v.id){v.held=true;break}
    }
    if(v.held){
     this.vehicleWait+=v.count
     for(const p of v.people)p.wait++
    }else v.progress++
    if(v.progress<v.minutes){st.link[n++]=v;continue}
    this.inFlight-=v.count;st.onLink-=v.count;dest.incoming-=v.count
    for(const p of v.people){p.ride=null;this.enter(p,dest.id)}
   }
   st.link.length=n
  }
 }
 // Lane members are stored from the front back to the entrance. The next
 // position is limited by the person ahead, a barrier, or a full destination.
 moveWalkers(){
  const legs=this.paths,order=this.pathOrder
  this.pathWait=0
  for(let index=0;index<order.length;index++){
   // Alternate priority at the two-way merges when receiving space is scarce.
   const link=legs[order[this.t%2?order.length-1-index:index]]
   link.bins.fill(0);link.stops.fill(0);link.maxBin=0;link.stopped=0;link.queueM=0
   const air=walkwayWeather(this,link.custom?link.from:link.id)
   if(link.gate)link.gate.left=link.gate.rate
   link.wet=air.factor<1;link.factor=air.factor*(districtMotion(this,link.from)==='slow'?.75:1);link.spacing=air.spacing;link.mm=air.rate
   link.blocked=incidentAt(this,'block',link.id)
   if(!link.count)continue
   const st=this.places[link.from],dest=this.places[link.dest]
   const capacity=this.cfg.places[link.dest].cap
   const end=link.length,barrier=link.blocked?end*.5:end
   const lanes=link.lanes,weather=link.factor
   for(let j=0;j<lanes.length;j++){
    const lane=lanes[(j+this.t)%lanes.length]
    let bound=end-.001,rear=end
    for(let i=lane.i;i<lane.a.length;i++){
     const p=lane.a[i],start=p.pos,speed=p.mpm*weather
     let next=start+speed
     if(start<barrier&&next>=barrier&&barrier<end)next=barrier-.001
     // A trial gate is crossed once. Space behind a preceding walker
     // takes priority, so a blocked walker never uses a permit.
     const gate=link.gate
     if(gate&&start<gate.at&&Math.min(next,bound)>=gate.at){
      if(gate.left){gate.left--;gate.passed++}
      else{next=gate.at-.001;gate.held++}
     }
     if(next>=end&&i===lane.i&&dest.here<capacity){
      lane.a[lane.i++]=null;link.count--;st.onLink--;dest.incoming--;this.inFlight--;link.exits++
      p.walked+=(end-start)/speed
      this.enter(p,link.dest)
      continue
     }
     if(next>bound)next=bound
     if(next<start)next=start
     p.prev=start;p.pos=next;bound=next-link.spacing
     const stopped=next-start<.001
     if(stopped){p.wait++;link.delay++;rear=next}
     else p.walked+=(next-start)/speed
     p.stopped=stopped
     addToBin(link,next,stopped)
    }
    if(rear<end)link.queueM=Math.min(end,Math.max(link.queueM,(rear<barrier?barrier:end)-rear+link.spacing))
    if(lane.i>256&&lane.i*2>lane.a.length){lane.a=lane.a.slice(lane.i);lane.i=0}
   }
   this.pathWait+=link.stopped
  }
 }
 // Distribute a minute of arrivals over the space reachable within this minute.
 // Prefer a lane with a similar pace. If the rear reaches the start, the gate
 // must retain the next person. Preserve queue order at the gate itself.
 joinPath(p,link){
  const minutes=link.custom?link.minutes:link.id==='alt'?this.cfg.altMinutes:this.cfg.places[link.from].minutes
  const speed=link.length/((100/this.cfg.walking)*minutes*p.walk*(1+Math.min(.22,p.walked/1600)))
  const first=Math.min(link.length*(link.blocked?.5:1)-.001,speed*link.factor*.88,(link.gate?.at??Infinity)-.001)
  const lanes=link.lanes
  let best=-1,score=-Infinity,pos=0
  for(let i=0;i<lanes.length;i++){
   const j=(i+link.rotation)%lanes.length,lane=lanes[j]
   const last=lane.a.length>lane.i?lane.a[lane.a.length-1]:null
   const slot=last?Math.min(first,last.pos-link.spacing):first
   if(slot<0)continue
   const grade=slot-(last?Math.abs(speed-last.mpm)*.28:0)
   if(grade>score){score=grade;best=j;pos=slot}
  }
  if(best<0)return false
  p.lane=best;p.path=link.id;p.prev=0;p.pos=pos;p.mpm=speed;p.stopped=false
  p.walked+=pos/(speed*link.factor)
  link.lanes[best].a.push(p);link.rotation=(best+1)%lanes.length
  link.count++;link.entries++;addToBin(link,pos,false)
  return true
 }
 finishPaths(){
  this.localPeak=0;this.localWhere='';this.localDetail=''
  for(const id of this.pathOrder){
   const l=this.paths[id]
   l.density=l.bins[l.maxBin]/l.area
   l.streak=l.stopped?l.streak+1:0
   if(l.density>l.peakDensity){l.peakDensity=l.density;l.peakBin=l.maxBin}
   l.peakStopped=Math.max(l.peakStopped,l.stopped)
   if(l.density>this.localPeak){this.localPeak=l.density;this.localWhere=l.from;this.localDetail='toward '+names(l.dest)}
   const st=this.places[l.from]
   if(!st.worst||l.density>st.worst.density)st.worst=l
   if(!st.backlog||l.stopped>st.backlog.stopped)st.backlog=l
  }
 }
 dispatch(st){
  const k=st.id,c=this.cfg,def=c.places[k],motor=roadKeys.includes(k)
  let next=loc[k][2],target=this.places[next]
  let limit=effectiveRate(c,k)
  if(this.releaseCaps?.[k]!==undefined)limit=Math.min(limit,this.releaseCaps[k])
  if(this.metered&&next){
   const busy=id=>this.places[id].here>=.85*c.places[id].cap
   const queued=st.backlog?.streak>=5
   if(busy(next)||queued||k==='ghat'&&c.alt&&busy('up'))limit=Math.ceil(limit/2)
  }
  if(incidentAt(this,'medical',k))limit=Math.floor(limit/2)
  let effort=limit+(st.credit||0)
  st.sent=0;st.blocked=releaseReason(this,k)
  if(st.blocked)limit=0
  const bus=k==='nil'||k==='back'
  if(bus){
    const direction=Number(k==='back'),rt=c.places.nil.minutes+c.places.check.minutes+c.places.back.minutes+c.layover
    this.passengerBus[direction]+=Math.max(0,c.buses-this.fleetLoss)/Math.max(1,rt)
    // With grouped dispatch, unused vehicle shares accumulate until
    // the next scheduled minute. The boarding limit still applies.
    const interval=c.busInterval||1
    const buses=this.minute%interval===0?Math.floor(this.passengerBus[direction]+1e-9):0
    this.passengerBus[direction]-=buses
    limit=Math.min(limit,c.seats*buses)
    if(!limit&&!st.blocked)st.blocked='Waiting for a bus'
  }
  if(motor){
   const room=c.places[next].cap-target.here-target.incoming
   if(!st.blocked&&room<limit){limit=Math.max(0,room);st.blocked='Holding for '+names(next)}
  }
  let trip=null
  while(limit>0&&st.ready.n){
    const p=st.ready.first
    if(this.detours?.[k]){next=loc[k][2];target=this.places[next]}
    if(k==='ghat'){
     next=luck(p.id,c.seed+302)*100<c.alt?'up':'neeli'
     target=this.places[next]
    }
    if(k==='road'&&p.vehicle&&!p.vehicle.parked){
      if(this.parked>=c.parking){st.blocked='Waiting for parking';break}
      this.parked++;p.vehicle.parked=true
    }
    if(k==='steps'){
     const cover=Math.min(1,def.police/c.team)
     const cost=1+Math.max(0,p.walk-1)*c.stairPenalty/100*(1-cover*.50)
     if(effort<cost)break
     effort-=cost
    }
    if(next&&!motor){
     const option=this.detours?.[k]
     const divert=option&&100*luck(p.id,c.seed+9102)<option.share
     if(divert){next=option.dest;target=this.places[next]}
     const leg=divert?option:this.paths[k==='ghat'&&next==='up'?'alt':k]
     if(!this.joinPath(p,leg)){st.blocked='Path full toward '+names(next);break}
    }
    if(k==='steps')this.ageStats[p.age].step++
    st.ready.pop(this.t);st.here--;st.sent++;st.passed++;limit--
    st.wait+=this.t-p.since;st.waits++;p.wait+=this.t-p.since
    p.journey?.depart(next,this.t-p.since)
    if(!next){
     if(p.vehicle&&p.vehicle.parked&&--p.vehicle.left===0)this.parked--
     const ag=this.ageStats[p.age];ag.done++;ag.total+=this.t-p.start;ag.wait+=p.wait
     this.done++;this.waitTotal+=p.wait;p.at='exit';this.write(p,'Departed from Nilakkal')
     this.sumMinutes+=this.t-p.start;this.tripTimes.push(this.t-p.start);continue
    }
    if(motor){
     const seats=k==='road'?c.carLoad:c.seats
     if(!trip||trip.count>=seats){
      trip={id:++this.vehicleId,dest:next,from:k,minutes:def.minutes,prev:0,progress:0,count:0,people:[],held:false}
      st.link.push(trip)
     }
     p.ride=trip;trip.people.push(p);trip.count++
    }
    target.incoming++;st.onLink++;this.inFlight++
    p.at=k+'>'+next;this.write(p,'Left for '+names(next))
  }
  if(k==='steps')st.credit=st.ready.n&&effort<8&&admitHours(k,this.minute,c)&&!st.blocked?effort:0
  if(!st.ready.n)st.blocked=''
  st.stalled=st.sent===0&&this.waiters(st)>0?st.stalled+1:0
 }
 step(allowEmpty=false){
  // A journey can be scheduled after the last background pilgrim exits.
  if(this.t>=10080||(!allowEmpty&&this.complete))return false
  this.currentEvents=activeIncidents(this)
  this.releaseEvents();this.moveVehicles();this.moveWalkers();this.admit()
  for(const k of ids)this.serve(this.places[k])
  for(const k of ids)this.dispatch(this.places[k])
  this.t++;this.finishPaths();this.record()
  this.delayMinutes+=this.waiting+this.pathWait+this.vehicleWait
  minuteObservers.get(this)?.(this)
  return true
 }
 run(n){for(let j=0;j<n;j++)if(!this.step())break}
 waiters(s){return s.ready.n+(s.id==='road'?this.bookQ.n:s.id==='nil'?this.spotQ.n:0)+s.order.reduce((sum,t)=>sum+s.stops[t].q.n,0)}
 record(){
  let nowQ=0,at=0,transit=0,waitingAt='road',worst=-1
  for(let k of ids){
   const s=this.places[k],q=this.waiters(s);nowQ+=q;at+=s.here;transit+=s.onLink
   updateZone(this,s)
   if(s.hot.density>this.localPeak){this.localPeak=s.hot.density;this.localWhere=k;this.localDetail=s.hot.title}
   s.peak=Math.max(s.peak,s.here);s.peakQueue=Math.max(s.peakQueue,q)
   s.peakDensity=Math.max(s.peakDensity,s.here/this.cfg.places[k].area)
   if(q>worst){worst=q;waitingAt=k}
   if(q>this.maxLocal){this.peakPlace=k;this.maxLocal=q}
  }
  if(at+transit!==this.active||transit!==this.inFlight||this.parked<0)throw Error('Unbalanced pilgrim ledger')
  this.peakOnPath=Math.max(this.peakOnPath,this.pathWait)
  if(this.localPeak>this.peakLocalDensity){
   this.peakLocalDensity=this.localPeak;this.peakLocalName=names(this.localWhere)+' · '+this.localDetail
  }
  this.waiting=nowQ;this.largest=waitingAt
  this.peakQ=Math.max(this.peakQ,nowQ)
  this.peakPark=Math.max(this.peakPark,this.parked);this.peakActive=Math.max(this.peakActive,this.active)
  if(this.t%5===0||this.ended)this.history.push(this.row())
 }
 row(){return [this.t,this.total,this.active,this.waiting,this.inFlight,this.seen,this.done,this.parked,...ids.flatMap(k=>[this.places[k].here,this.places[k].onLink,this.waiters(this.places[k])]),this.pathWait,this.vehicleWait,this.waiting+this.pathWait+this.vehicleWait,this.delayMinutes,this.localPeak]}
}
