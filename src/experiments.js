// Local views and experiments share the simulation state. Only scheduling or
// clearing an incident modifies the live run. Tests use isolated copies.
const pathName=id=>names(pathStart(id))+' → '+names(pathEnd(id))
const pathColour=(l,i)=>l.stops[i]?'#ad2339':l.bins[i]?l.bins[i]*pitch*laneWidth/l.area>=.85?'#da5317':l.bins[i]*pitch*laneWidth/l.area>=.70?'#e6a033':'#23947e':'#dce5df'
function barFor(l){
 let result='<div class="segmentBar" role="img" aria-label="Path from entrance to destination, '+fmt(l.stopped)+' stopped">'
 for(let i=0;i<l.bins.length;i++){
  const str=segmentRange(l,i)+' · '+l.bins[i]+' people · '+l.stops[i]+' stopped · '+num(l.bins[i]/l.area,2)+' per m²'
  result+='<i title="'+str+'" style="background:'+pathColour(l,i)+'"></i>'
 }
 return result+'</div>'
}
function segmentRange(l,i){
 const size=l.length/l.bins.length
 return fmt(i*size)+'–'+fmt((i+1)*size)+' m'
}
function localDetails(k){
 const s=sim.places[k]
 let h='<h3>Local crowding</h3>'+tabular(['Area','People','Per m²'],s.zones.filter(z=>z.share).map(z=>[z.title,fmt(z.n),num(z.density,2)]))
 for(const l of s.link){
  if(!l.lanes||!edgeVisible(l.id))continue
  h+='<div class="pathCard"><strong>To '+names(l.dest)+'</strong>'+barFor(l)+'<div class="small">'+fmt(l.count)+' walking or waiting · '+fmt(l.stopped)+' stopped'
  const weather=walkwayWeather(sim,l.id)
  if(weather.factor<1)h+='<br>'+ic('rainCloud',14)+' '+(weather.incident?tr('Rain incident','മഴ തടസ്സം'):wetLabel(weather.rate))+' · '+fmt(weather.factor*100)+'% '+tr('pace','വേഗം')+' · '+num(weather.spacing,2)+' m '+tr('spacing','അകലം')
  if(l.stopped)h+='<br>Queue reaches '+fmt(l.queueM)+' m back'
  h+='<br>'+fmt(l.length)+' m · '+l.lanes.length+' lines'
  if(l.count)h+='<br>Densest section '+segmentRange(l,l.maxBin)+'<br>'+num(l.density,2)+' people/m²'
  h+='</div>'+but('walkway-'+l.id,'View path','smallbtn','pin')+'</div>'
 }
 if(roadKeys.includes(k))h+='<p class="small">'+s.link.length+' vehicle groups travelling · '+fmt(s.link.filter(v=>v.held).reduce((n,v)=>n+v.count,0))+' delayed passengers</p>'
 return h+'<p class="small">Areas and distances are scenario assumptions.</p>'
}
function focusWalk(id){
 if(dialog.open)closeModal()
 const l=sim.paths[id]
 selectPlace(l.from,false)
 heat=true;activeButtons()
 const fraction=incidentAt(sim,'block',id)?.5:l.count?(l.maxBin+.5)/l.bins.length:.5
 if(mountain.enabled)return mountainTarget(mountain.paths[id].at(fraction),84,id)
 const [x,y]=edges[id].at(fraction)
 flyTo(x,y,Math.max(camera.zoom,18,Math.ceil(11/viewport.fit)))
 if(window.innerWidth<=920)$('board').scrollIntoView({block:'nearest'})
}
function segmentPanel(){
 const list=Object.values(sim.paths).filter(l=>edgeVisible(l.id)).sort((a,b)=>b.stopped-a.stopped||b.density-a.density)
 const rows=list.map(l=>[but('walkway-'+l.id,pathName(l.id)),barFor(l),fmt(l.count),fmt(l.stopped),l.stopped?fmt(l.queueM)+' m':'—',num(l.density,2),num(l.peakDensity,2)])
 const h=note(fmt(sim.inFlight)+' people in transit, including '+fmt(sim.pathWait)+' walkers stopped on paths and '+fmt(sim.vehicleWait)+' delayed passengers. Select a path to zoom to its busiest section.')+
 '<p class="small">Read each strip from start to finish. Grey is empty, green is moving, amber and orange mark 70% and 85% of modelled space, and red marks stopped walkers. Densities are people per m² in the busiest section. Length is the furthest queue reach from the obstacle or gate.</p>'+
 '<div class="segmentTable">'+tabular(['Walking path','Sections','Here','Stopped','Length','Now','Peak'],rows)+'</div>'+
 '<h3>Roads and shuttles</h3>'+tabular(['From','To','Groups','Riders','Delayed'],roadKeys.map(k=>{
  const s=sim.places[k]
  return [names(k),names(loc[k][2]),fmt(s.link.length),fmt(s.onLink),fmt(s.link.reduce((n,v)=>n+(v.held?v.count:0),0))]
 }))+'<p class="small">Estimated lengths and line counts are adjustable. Rain increases the target spacing. Waiting at stops appears separately in the forecast.</p>'
 modal('Path queues · '+clockFmt(sim.minute)+' IST',h,but('pathsEdit','Edit paths')+but('segmentCSV','Export sections')+but('close','Close','primary'))
}
function segmentCSV(){
 const rows=[['minute','path','from','to','start_m','end_m','area_m2','people','stopped','people_per_m2','path_peak_stopped','cumulative_stopped_person_minutes']]
 for(const l of Object.values(sim.paths)){
  const d=l.length/l.bins.length
  for(let i=0;i<l.bins.length;i++)rows.push([sim.t,l.id,names(l.from),names(l.dest),num(i*d,2),num((i+1)*d,2),num(l.area,2),l.bins[i],l.stops[i],num(l.bins[i]/l.area,3),l.peakStopped,l.delay])
 }
 saveFile('path-sections-'+sim.t+'.csv',rows.map(r=>r.join(',')).join('\r\n'),'text/csv')
}
function personInfo(p){
 const at=p.path?pathName(p.path):p.ride?names(p.ride.from)+' → '+names(p.ride.dest):names(p.at)
 let line='<b>Pilgrim #'+p.id+' · '+ageLabels[p.age]+'</b><br>'+at
 if(p.path){
  const l=sim.paths[p.path]
  line+='<br>Line '+(p.lane+1)+' · '+fmt(p.pos)+' of '+fmt(l.length)+' m'
  line+='<br>'+(p.stopped?'Waiting on path':num(p.pos-p.prev,1)+' m in the last minute')
 }else if(p.ride)line+='<br>Vehicle '+p.ride.id+' · '+(p.ride.held?'Delayed':p.ride.count+' on board')
 line+='<br>Base pace '+fmt(100/p.walk)+'% · Fatigue penalty '+num(Math.min(.22,p.walked/1600)*100,1)+'%'
 return line
}
const incidentNotes={
 rain:'Every walker on the selected stretch slows to 60% of their usual speed. Choose all walking paths for route-wide rain.',
 medical:'A response team uses half of the selected gate’s release capacity while attending to a simulated emergency.',
 block:'A barrier stops people at the midpoint. People beyond it can leave. The line grows toward the previous gate.',
 breakdown:'The first available vehicle on this stretch stops with its riders. A shuttle fault also removes one bus from dispatch capacity.',
 closure:'Stops new departures at this gate. Arrivals and ongoing services continue until the waiting area fills.'
}
function incidentPlaces(type){
 if(type==='breakdown')return Object.fromEntries(roadKeys.map(k=>[k,pathName(k)]))
 if(type==='rain'||type==='block'){
  const opts=type==='rain'?{all:'All walking paths'}:{}
  for(const k of pathKeys)if(edgeVisible(k))opts[k]=pathName(k)
  return opts
 }
 return Object.fromEntries(visibleIds().map(k=>[k,names(k)]))
}
function incidentLabel(e){
 if(e.where==='all')return 'All walking paths'
 return ['block','rain','breakdown'].includes(e.type)?pathName(e.where):names(e.where)
}
function incidentPanel(){
 const list=sim.incidents.slice().reverse()
 const active=list.filter(e=>e.end>sim.t)
 let html='<p>Test a disruption from '+clockFmt(sim.minute)+' IST. Durations use simulated minutes. Forecasts and strategy comparisons include scheduled events. Restart clears manual events.</p>'
 if(list.length){
  html+=tabular(['Event','Where','Starts','Ends','Status'],list.map(e=>[
   incidentTypes[e.type],incidentLabel(e),moment(e.start),e.cancelled?'—':moment(e.end),
   e.cancelled?'Cancelled':e.end<=sim.t?'Ended':e.start>sim.t?but('endEvent-'+e.id,'Cancel'):'<span class="eventTag">Active</span> '+but('endEvent-'+e.id,'End')
  ]))
 }
 html+='<h3>New incident</h3>'+grid('<label>Type<select id="eventType">'+selectHTML(incidentTypes,sim.paths[current]?'block':'closure')+'</select></label><label>Location<select id="eventWhere"></select></label>')+
  '<div id="eventInfo" class="inset"></div>'+grid('<label>Start in · min<input type="number" required id="eventAfter" min="0" max="1440" step="1" value="0"></label><label>Duration · min<input type="number" required id="eventLength" min="1" max="1440" step="1" value="30"></label>')
 modal('Incidents · '+active.length+' active or scheduled',html,but('close','Close')+but('scheduleEvent','Add incident','primary'))
 const picker=$('eventType')
 picker.onchange=()=>{
  const opts=incidentPlaces(picker.value)
  $('eventWhere').innerHTML=selectHTML(opts,picker.value==='rain'?'all':current in opts?current:Object.keys(opts)[0])
  $('eventInfo').textContent=incidentNotes[picker.value]
 }
 picker.onchange()
}
function scheduleEvent(){
 const duration=$('eventLength'),after=$('eventAfter')
 if(!duration.reportValidity()||!after.reportValidity())return
 if(sim.t+(+after.value)>=10080)return issue('Start the event before the seven-day horizon.')
 const e=sim.addIncident($('eventType').value,$('eventWhere').value,+duration.value,+after.value)
 recording.push({t:sim.t,type:'incident',event:clone(e)})
 refresh();closeModal()
 if(e.type==='block')focusWalk(e.where)
 else if(e.where!=='all')selectPlace(pathStart(e.where))
 showToast(incidentTypes[e.type]+' · '+moment(e.start)+' to '+moment(e.end)+' IST')
}
function pathBarrier(x,y,angle,width=mapScale()*1.54){
 const length=clamp(width,12,100)
 ctx.save();ctx.translate(x,y);ctx.rotate(angle)
 for(const y0 of [-length,length]){
  dot(0,y0,5,'#472213');dot(0,y0,3,'#ffd05a')
 }
 rect(-4,-length,8,length*2,2,'#fffbec','#813323')
 ctx.save();ctx.clip();ctx.lineCap='butt'
 for(let y0=-length;y0<length+9;y0+=14)line([[-4,y0],[4,y0-6]],'#c84321',6)
 ctx.restore();ctx.restore()
}
function drawIncidents(frame=null){
 for(const e of activeIncidents(sim)){
  if(e.where==='all')continue
  const k=pathStart(e.where)
  const routes=frame?mountain.paths:edges
  let pos=frame?mountain.stops[k]:xy[k]
  if(e.type==='block'||e.type==='rain')pos=routes[e.where].at(.5)
  if(e.type==='breakdown'){
   const v=sim.places[k].link.find(t=>t.id===e.tripId)
   pos=v?(frame?ride3D(v,1):vehiclePoint(v,1)):routes[k].at(.5)
  }
  const p=frame?frame.project(pos):null
  if(frame&&!frame.visible(p,0))continue
  const [x,y]=frame?[p[0]/frame.scale,p[1]/frame.scale]:projectScreen(...pos)
  if(x<0||y<0||x>viewport.width||y>viewport.height)continue
  if(e.type==='block'&&frame&&mountain.distance<520){
   const end=frame.project(routes[e.where].at(.5,1))
   pathBarrier(x,y,Math.atan2(end[1]-p[1],end[0]-p[0])-Math.PI/2,p[3]*3/frame.scale)
  }else if(e.type==='block'&&!frame&&mapScale()>2)pathBarrier(x,y,pos[2])
  const u=x+13,v=y-19
  dot(u,v,13,white);dot(u,v,11,e.type==='rain'?'#205b83':'#ac3314');icon('warning',u,v,15,white,2.3)
  if(labelsOn&&(frame?mountain.distance<900:camera.zoom>5)){
   const title=translate(incidentTypes[e.type]+' · '+durationText(e.end-sim.t)+' left')
   font(12,650)
   const w=ctx.measureText(title).width+18
   for(const a of [u+14,u-w-14]){
    if(!labelSpace(a,v-12,w,24))continue
    card(a,v-12,w,24,6,e.type==='rain'?'#205b83':'#942d19')
    textAt(title,a+9,v,12,650,white)
    boxes.unshift({k,x:a,y:v-12,w,h:24,px:u,py:v,incident:e})
    break
   }
  }
  boxes.unshift({k,x:u-12,y:v-12,w:24,h:24,px:u,py:v,incident:e})
 }
}

// Test the same people, incidents and future arrival stream under each policy.
// Waiting person-minutes include people still waiting at the end of the trial.
const policies={
 unchanged:'Current rules',
 meter:'Meter busy approaches',
 buses:'Add 20% more buses',
 capacity:'Add 25% more service units',
 combined:'Combine all three'
}
function policyTrial(live,policy,minutes){
 const r=copyRun(live),c=r.cfg
 if(policy==='buses'||policy==='combined')c.buses=Math.ceil(c.buses*1.2)
 if(policy==='capacity'||policy==='combined'){
  for(const k of ids){
   const u=c.places[k].units
   for(const t in u)u[t]=Math.ceil(u[t]*1.25)
  }
 }
 r.metered=policy==='meter'||policy==='combined'
 let density=r.localPeak,at=r.localWhere,peak=r.pathWait,wait=r.waiting+r.pathWait+r.vehicleWait
 for(let j=0;j<minutes&&r.step();j++){
  if(r.localPeak>density){density=r.localPeak;at=r.localWhere}
  peak=Math.max(peak,r.pathWait)
  wait=Math.max(wait,r.waiting+r.pathWait+r.vehicleWait)
 }
 return {policy,t:r.t,entered:r.total,done:r.done-live.done,seen:r.seen-live.seen,active:r.active,
  delay:r.delayMinutes-live.delayMinutes,density,at,peak,wait}
}
function strategyPanel(){
 const body=note('Each strategy starts from the current minute with identical people, routes, scheduled events and future arrivals. The live run stays unchanged.')+
 '<label>Compare over<select id="trialLength">'+selectHTML({60:'Next hour',180:'Next 3 hours',360:'Next 6 hours',1440:'Next 24 hours'},180)+'</select></label>'+
 '<p class="small">Metering halves releases toward stops at least 85% occupied or walking paths with a persistent queue. Other trials expand the bus fleet or every service with existing units. Added resources have no modelled cost.</p>'+
 '<div id="trials" aria-live="polite"></div>'
 modal('Compare strategies',body,but('compare','Custom A/B')+but('close','Close')+but('runStrategies','Run five trials','primary'))
}
let trialSession=0
function runStrategies(){
 if(sim.ended)return issue('Start a scenario with active pilgrims or future arrivals.')
 const output=$('trials'),duration=+$('trialLength').value
 const session=++trialSession,keys=Object.keys(policies),results=[]
 $('trialLength').disabled=true
 function next(){
  if(!dialog.open||session!==trialSession||$('trials')!==output)return
  if(results.length<keys.length){
   const key=keys[results.length]
   output.innerHTML=note('Trial '+(results.length+1)+' of '+keys.length+' · '+policies[key]+'…')
   setTimeout(()=>{
    if(!dialog.open||session!==trialSession||$('trials')!==output)return
    results.push(policyTrial(sim,key,duration));next()
   },40)
   return
  }
  $('trialLength').disabled=false
  const delta=n=>n>0?'+'+fmt(n):fmt(n)
  const base=results[0],lowest=Math.min(...results.map(t=>t.delay))
  const winners=results.filter(t=>t.delay===lowest)
  const lead=winners.length===results.length?'All trials recorded the same total wait.':'Lowest total wait · '+winners.map(t=>policies[t.policy]).join(', ')+'.'
  const report=results.map(t=>[policies[t.policy],fmt(t.delay),delta(t.delay-base.delay),fmt(t.done),fmt(t.seen),fmt(t.active),fmt(t.peak),num(t.density,2)+'<br><small>'+(t.at?names(t.at):'—')+'</small>'])
  output.innerHTML='<h3>'+durationText(duration)+' from '+clockFmt(sim.minute)+' IST</h3>'+note(lead)+
   tabular(['Strategy','Wait · person-min','Change','Departed','Darshans','Remaining','Peak stopped on paths','Peak /m²'],report)+
   '<p class="small">Wait sums each minute spent in a queue, stopped on a path or delayed in a vehicle during the trial. It includes unfinished trips. The last column covers station zones and path sections. Trials stop when everyone leaves or at the seven-day horizon. Resource costs and safety outcomes are outside this comparison.</p>'
  output.scrollIntoView({block:'nearest'})
 }
 next()
}
// Isolated hour of demand at the step gate. Remove supply constraints and
// downstream queues. Keep pace variation, path geometry and step effort.
function stairHour(config,assisted,limit){
 const c=clone(config)
 c.demand=0;c.start=360;c.mode='empty';c.hours.steps='all'
 for(const k of ids){c.places[k].initial=0;c.places[k].cap=200000}
 for(const f of Object.values(c.services))f.chance=0
 Object.assign(c.places.steps,{initial:12000,hold:0,police:assisted?c.team:0,limit})
 const r=new Simulation(c)
 r.run(60)
 return r.places.steps.passed
}
function historicalFit(c){
 const initial=stairHour(c,true,c.places.steps.limit)
 const unassisted=stairHour(c,false,c.places.steps.limit)
 const target=4050
 let best=null
 for(let limit=64;limit<=80;limit++){
  const count=stairHour(c,true,limit)
  if(!best||Math.abs(target-count)<Math.abs(target-best.count))best={limit,count}
 }
 return {initial,unassisted,best}
}
function benchmarkPanel(){
 modal('Calibration checks',note('Running the 60-minute stair tests…'))
 setTimeout(()=>{
  if(!dialog.open||$('dt').dataset.title!=='Calibration checks')return
  const {initial,unassisted,best}=historicalFit(sim.cfg)
  const row=(label,v,a,b,scale=1)=>{
   const value=v/scale,diff=value<a?value-a:value>b?value-b:0
   return [label,fmt(a)+'–'+fmt(b),scale===1?fmt(value):num(value,1),diff?(diff>0?'+':'')+num(diff,scale===1?0:1):'In range']
  }
  const paper='https://www.researchgate.net/publication/348525529_Crowd_Management_-An_Application_to_Sabarimala_Mass_Gathering_Pilgrimage_India'
  const bulletin='https://sabarimala.kerala.gov.in/uploads/press/pdf_6b24d162126be5.07357756.pdf#page=2'
  let html='<h3>18 holy steps · controlled throughput</h3>'+
   '<p>These tests start with 12,000 people waiting and an open gate for one hour. They retain your pace, age mix, step effort and path settings. Services are bypassed and the next area has ample room. Staffing is set to full assistance or zero.</p>'+
   tabular(['Reference','Reported','Simulated','Gap to range'],[
    row('2026 · assisted / h',initial,4000,4100),
    row('2020 · assisted / min',initial,65,75,60),
    row('2020 · unassisted / min',unassisted,45,55,60)])+
   note('Testing assisted ceilings from 64 to 80 per minute gave the closest result to 4,050 per hour at '+best.limit+' per minute ('+fmt(best.count)+' releases). Your setting of '+sim.cfg.places.steps.limit+' remains unchanged.')+
   '<p class="small">Sources include the <a href="'+bulletin+'" target="_blank" rel="noopener noreferrer">Kerala police briefing of 18 December 2026</a> and <a href="'+paper+'" target="_blank" rel="noopener noreferrer">Illiyas, Mani &amp; Babu (2020), Table 4</a>. The study reports maximum rates under different density conditions. The simulator measures mean release rates under sustained demand. The default rates already use these sources. Matching a range cannot validate the model or establish a safe flow.</p>'+
   '<h3>Check any stop against your counts</h3><p>Enter observed departures through each gate over the same interval as the current run, from '+clockFmt(sim.cfg.start)+' IST on day 1 to '+clockFmt(sim.minute)+' on day '+sim.day+'. Leave unmeasured gates blank. The error is simulated minus observed.</p>'+
   '<div id="errors" class="inset">No field counts entered.</div>'+
   tabular(['Gate','Simulated','Observed','Error'],ids.map(k=>[names(k),fmt(sim.places[k].passed),'<input type="number" min="0" max="10000000" step="1" aria-label="'+names(k)+' observed departures" data-observed="'+k+'">','<span id="gap-'+k+'">—</span>']))+
   '<p class="small">Field counts are temporary and are cleared when this panel closes.</p>'
  modal('Calibration checks',html,but('ages','Edit step rates')+but('close','Close','primary'))
  const fields=$('content').querySelectorAll('[data-observed]')
  for(const field of fields)field.oninput=()=>{
   let n=0,error=0
   for(const f of fields){
    const k=f.dataset.observed,ok=f.value!==''&&f.validity.valid,diff=sim.places[k].passed-(+f.value)
    $('gap-'+k).innerText=ok?(diff>0?'+':'')+fmt(diff):'—'
    if(ok){n++;error+=Math.abs(diff)}
   }
   $('errors').innerText=n?n+' gates · mean absolute error '+num(error/n,1)+' people':'No field counts entered.'
  }
 },35)
}
