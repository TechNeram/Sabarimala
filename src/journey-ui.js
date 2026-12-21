// A personal trial borrows the simulator clock while the dialog is open.
// Persist only the last form values in this page, never the cloned crowd.
let journeyInput=null
const tripDay=(base,t)=>1+Math.floor((base+t)/1440)
const tripStamp=(base,t)=>'Day '+tripDay(base,t)+' · '+clockFmt(base+t)
let arrivalGap=60
function tripDisclaimer(){
 if(live.active)return note(tr('Modelled journey starting from the IST clock. Any recent holds or slow movement may affect the model. District waits are shown separately and cannot be added together.',
 'ഇന്ത്യൻ സമയത്തിൽ തുടങ്ങുന്ന സിമുലേഷനാണിത്. സമീപകാല തടസ്സങ്ങളും വേഗക്കുറവും മാതൃകയെ ബാധിച്ചേക്കാം. ജില്ലാ റിപ്പോർട്ടിലെ സമയങ്ങൾ കൂട്ടരുത്.'))
 return tripNotice
}
const tripNotice='<p class="tripNotice">Simulation only · No live crowd data. These estimates depend on the scenario and have not been validated for real travel.</p>'

function journeyForm(revise=false){
 const allowed=journeyOrigins.filter(k=>k!=='up'||altVisible())
 const selected=detail&&allowed.includes(current)?current:'nil'
 const input=revise&&journeyInput?journeyInput:{origin:selected,minute:sim.minute,age:35,pace:100}
 const options=keys=>selectHTML(Object.fromEntries(keys.map(k=>[k,names(k)])),input.origin)
 const entries=['nil','pamba','road','erum','sath']
 const trail=allowed.filter(k=>!entries.includes(k))
 const forest=k=>ids.indexOf(k)>ids.indexOf('temple')&&k!=='up'
 const groups=[['Common starting places',entries],['Uphill trail and temple',trail.filter(k=>!forest(k))],
  ['Forest checkpoints',trail.filter(forest)]]
 const form='<form id="tripForm" class="trip">'+
  '<div class="tripIntro"><strong>'+scenarioName(sim.cfg)+'</strong><span>Clock · '+tripStamp(sim.cfg.start,sim.t)+' IST</span></div>'+
  (weatherNote()?note(weatherNote()):'')+
  '<div class="tripCard tripLine"><span id="tripFrom"></span><i></i><span>'+ic('temple',23)+'Sannidhanam</span><i></i><span>'+ic('bus',23)+'Nilakkal return</span></div>'+
  '<div class="tripFields">'+
  '<label for="tripOrigin">Starting location<select id="tripOrigin" required>'+groups.map(([name,keys])=>'<optgroup label="'+name+'">'+options(keys)+'</optgroup>').join('')+'</select></label>'+
  '<label for="tripArrival">Arrival time (IST)<input type="time" id="tripArrival" value="'+clockFmt(input.minute)+'" required aria-describedby="tripDay"><small id="tripDay"></small></label>'+
  '<label for="tripAge">Age (years)<input type="number" inputmode="numeric" id="tripAge" min="0" max="120" value="'+input.age+'" required><small id="tripAgeGroup"></small></label>'+
  '<div><div class="tripPace"><label for="tripPace">Walking speed</label><output for="tripPace" id="tripSpeed"></output></div>'+
  '<input id="tripPace" type="range" min="50" max="150" step="5" value="'+input.pace+'" aria-describedby="tripPaceGuide">'+
  '<div class="tripPace"><small>Slower</small><small>Typical</small><small>Faster</small></div></div></div>'+
  '<p id="tripPaceGuide" class="small"></p>'+
  '<p class="small">You join as one booked pilgrim. All routes return through Pamba to Nilakkal. The main simulation stays paused. New crowds enter only during the scenario’s first 24 hours.</p>'+
  '<div class="gapPicker"><label for="tripGap">Compare up to four arrivals<select id="tripGap">'+selectHTML({30:'30 min apart',60:'1 hour apart',120:'2 hours apart'},arrivalGap)+'</select></label>'+
  '<button id="compareArrivals" type="button">'+ic('chart')+'Compare times</button></div>'+
  tripDisclaimer()+'</form>'
 modal('Simulate my pilgrimage',form,but('close','Cancel')+'<button class="primary" type="submit" form="tripForm">'+ic('play')+'Run my journey</button>')
 const read=()=>({origin:$('tripOrigin').value,minute:$('tripArrival').valueAsNumber/60000,age:$('tripAge').valueAsNumber,pace:Number($('tripPace').value)})
 function explain(){
  const {origin,minute,age,pace}=read(),group=journeyGroup(age),c=sim.cfg
  $('tripFrom').innerHTML=ic('pin',23)+names(origin)
  const start=journeyStart(sim,minute)
  $('tripDay').textContent=Number.isFinite(start)?'Day '+tripDay(c.start,start)+' · '+(start===sim.t?'Now':durationText(start-sim.t)+' from now'):'Choose the next arrival time.'
  $('tripSpeed').textContent=pace+'%'
  $('tripPace').setAttribute('aria-valuetext',pace+'% of typical speed for your age group')
  const valid=$('tripAge').validity.valid
  $('tripAgeGroup').textContent=valid?ageLabels[group]:'Enter your age in years.'
  const first=roadKeys.includes(origin)?'pamba':origin
  const leg=first==='ghat'&&c.alt===100?'alt':first
  const minutes=leg==='alt'?c.altMinutes:c.places[first].minutes
  const speed=c.paths[leg].metres*.06/minutes*(c.speeds[group]/100)*(pace/100)*(c.walking/100)
  $('tripPaceGuide').textContent='100% uses your age group’s typical pace.'+(valid?' On the '+names(first)+' to '+names(pathEnd(leg))+' path, this setting gives about '+num(speed)+' km/h before crowding, incidents or fatigue.':'')
 }
 $('compareArrivals').onclick=()=>{
  if(!$('tripForm').reportValidity())return
  arrivalGap=Number($('tripGap').value)
  compareArrivals(read(),arrivalGap)
 }
 $('tripForm').oninput=explain
 $('tripForm').onsubmit=e=>{e.preventDefault();runJourney(read())}
 explain()
}

function runJourney(input){
 journeyInput=input
 modal('Simulating your pilgrimage','<div class="tripBusy">'+ic('walk',34)+'<h3 id="tripProgress">Preparing the crowd…</h3>'+
  '<progress id="tripProgressBar" aria-label="Simulating journey"></progress><p class="small" id="tripProgressTime"></p></div>',but('reviseJourney','Cancel calculation'))
 const output=$('tripProgress')
 let trial
 // Break longer forecasts into short tasks so the dialog can be closed or
 // edited while the trial is in progress, even on the long forest routes.
 function batch(){
  if(!dialog.open||$('tripProgress')!==output)return
  try{
   trial??=new JourneyTrial(sim,input)
   const deadline=performance.now()+28
   do{trial.step()}while(!trial.finished&&performance.now()<deadline)
   if(trial.finished){journeyResults(trial.report());return}
   const r=trial.run,p=trial.person
   output.textContent=p?p.at.split('>').map(names).join(' → '):r.t<trial.start?'Advancing to your arrival…':'Waiting for space at '+names(input.origin)
   $('tripProgressTime').textContent=tripStamp(r.cfg.start,r.t)+' IST'
   setTimeout(batch,0)
  }catch(error){
   journeyForm(true);issue(error.message)
  }
 }
 setTimeout(batch,0)
}

function journeyTotals(a){
 const total=a.end-a.start
 const items=[['Moving',a.moving,'#04715d'],['Queues',a.queues,'#c17813'],['Stopped in transit',a.delays,'#a94330'],['Services & rest',a.services,'#5973ae']]
 return '<div class="tripCard"><div class="tripTotals"><strong>'+(a.exit===null?'Time simulated':'Total journey')+'</strong><b>'+durationText(total)+'</b></div>'+
  '<div class="tripBar" aria-hidden="true">'+items.filter(([,m])=>m>0).map(([,m,c])=>'<i style="flex:'+m+';--tone:'+c+'"></i>').join('')+'</div>'+
  '<div class="tripLegend">'+items.map(([label,m,c])=>'<span><i style="--tone:'+c+'"></i>'+label+' <b>'+durationText(m)+'</b></span>').join('')+'</div></div>'
}
function journeyMilestones(a){
 const reached=k=>a.visits.find(v=>v.k===k)?.at
 const back=t=>t===undefined?'':durationText(t-a.darshan.end)+' after darshan'
 const points=[
  ['Reach Sannidhanam',reached('temple'),durationText((reached('temple')??a.start)-a.start)+' from start'],
  ['Darshan starts',a.darshan?.start,a.darshan&&a.darshan.end<=a.end?'Ends '+tripStamp(a.base,a.darshan.end):'In progress'],
  ['Return to Pamba',reached('back'),back(reached('back'))],
  ['Return to Nilakkal',reached('home'),back(reached('home'))]
 ]
 return '<div class="tripMilestones">'+points.map(([title,t,caption])=>'<div>'+title+(t===undefined?'<b>—</b><small>Not reached</small>':
  '<b>'+clockFmt(a.base+t)+' <small>Day '+tripDay(a.base,t)+'</small></b><small>'+caption+'</small>')+'</div>').join('')+'</div>'
}
function journeyQueueName(k,q){
 if(q.key!=='gate')return facilityTitle(q.key)
 const gates={road:'Approach gate',nil:'Shuttle boarding',check:'Shuttle release',pamba:'Uphill release',ghat:'Bridge approach',
  sara:'Waiting bay release',hall:'Release to the steps',steps:'Assisted climb',temple:'Temple exit',back:'Return shuttle',home:'Departure gate'}
 return gates[k]||'Departure queue'
}
function journeyCrowd(load){
 const rank=outlook.level(load)
 const percentText=load>0&&load<.01?'&lt;1%':Math.floor(load*100)+'%'
 return '<span style="color:'+warningColors[rank]+'">'+['','Watch ','High ','Full '][rank]+percentText+
  '<span class="tripMeter" aria-hidden="true"><i style="width:'+Math.min(100,100*load)+'%"></i></span></span>'
}
function visitDetails(a,v,first){
 const stamp=t=>tripStamp(a.base,t)
 const rows=v.queues.map(q=>[journeyQueueName(v.k,q),stamp(q.at),durationText(q.wait),
  q.began===null?'Waiting':q.service?durationText(Math.min(q.service,a.end-q.began)):'—'])
 if(first&&a.entryWait)rows.unshift(['Space to enter',stamp(a.start),durationText(a.entryWait),'—'])
 let body=tabular(['Queue','Joined','Wait','Service'],rows)+
  '<p>Peak at '+stamp(v.peakAt)+' · '+fmt(v.peak)+' of '+fmt(v.cap)+' places occupied.</p>'
 for(const q of v.queues)if(q.closed)body+='<p class="holdNote">'+journeyQueueName(v.k,q)+' was closed by schedule for '+durationText(q.closed)+' of your wait.</p>'
 if(v.leg){
  const leg=v.leg
  const mode=leg.path?'Walk':v.k==='road'?'Ride':'Shuttle'
  body+='<p><strong>'+stamp(v.leave)+' · '+mode+' to '+names(leg.to)+'</strong></p>'+
   '<p>'+durationText((leg.end??a.end)-v.leave)+' in transit'+(leg.end===null?' so far':'')+' · '+durationText(leg.delay)+' stopped'+
   (leg.path?' · Peak path occupancy '+(leg.peak>0&&leg.peak<.01?'&lt;1':Math.floor(leg.peak*100))+'%':'')+'</p>'
 }else if(v.leave!==null)body+='<p>Departed · '+stamp(v.leave)+' IST</p>'
 return body
}
function journeyRoute(a){
 if(!a.visits.length)return ''
 const heading='<div class="tripRow tripHead"><span>Arrive</span><span>Stop</span><span>Queue wait</span><span>Peak load</span></div>'
 let body='<div class="tripRoute"><div class="row"><h3>To Sannidhanam</h3>'+but('expandJourney','Expand all','smallbtn')+'</div>'+
  '<p class="small">Select a stop for each queue and the next stretch. Peak load is the highest share of that stop’s capacity used during your visit.</p>'+heading
 for(const [i,v] of a.visits.entries()){
  if(v.k==='malik')body+='<h3>Return journey</h3>'+heading
  const wait=v.queues.reduce((sum,q)=>sum+q.wait,i===0?a.entryWait:0)
  const at=i===0?a.start:v.at
  body+='<details><summary class="tripRow"><span class="tripTime">'+clockFmt(a.base+at)+'<small>Day '+tripDay(a.base,at)+'</small></span>'+
   '<span>'+names(v.k)+'</span><span class="tripWait">'+durationText(wait)+'</span>'+journeyCrowd(v.peak/v.cap)+'</summary>'+
   '<div class="tripBreakdown">'+visitDetails(a,v,i===0)+'</div></details>'
 }
 return body+'<p class="small" style="margin-top:12px">Watch starts at '+outlook.watch+'% and high at '+outlook.high+'% of the simulated holding limit. Path load uses the section occupied by your walker. Stops in transit are counted separately from queue waits.</p></div>'
}
function toggleJourneyDetails(){
 const list=$('content').querySelectorAll('.tripRoute details')
 const button=$('content').querySelector('[data-do="expandJourney"]')
 const expand=Array.from(list).some(d=>!d.open)
 for(const el of list)el.open=expand
 button.textContent=expand?'Collapse all':'Expand all'
 button.setAttribute('aria-label',button.textContent)
}
function journeyResults(a,fromComparison=false){
 lastJourney=a
 const {origin,age,pace}=a.input
 const wait=a.queues+a.delays
 let body='<div class="trip"><div class="tripIntro"><strong>'+names(origin)+' · '+tripStamp(a.base,a.start)+' IST</strong><span>'+scenarioName(sim.cfg)+' · Age '+age+' · '+pace+'% pace</span></div>'
 if(a.reason)body+=note('<strong>Journey incomplete</strong> · '+a.reason+' Times and waits cover only the part simulated.','caution')
 body+=journeyTotals(a)+journeyMilestones(a)
 const delays=a.visits.flatMap(v=>v.queues.map(q=>({name:journeyQueueName(v.k,q)+' at '+names(v.k),wait:q.wait})))
 if(a.entryWait)delays.push({name:'Entry to '+names(origin),wait:a.entryWait})
 const longest=delays.sort((x,y)=>y.wait-x.wait)[0]
 body+='<div class="tripStatus">'+ic('clock')+'<strong>Total waiting · '+durationText(wait)+'</strong>'+(longest?.wait?'<span>Longest queue wait · '+longest.name+' ('+durationText(longest.wait)+')</span>':'')+'</div>'
 const busiest=a.visits.reduce((best,v)=>!best||v.peak/v.cap>best.peak/best.cap?v:best,null)
 if(busiest){
  const pct=busiest.peak/busiest.cap
  body+='<div class="tripStatus">'+ic('people')+'<strong>Highest stop occupancy · '+names(busiest.k)+'</strong><span>'+
   (pct<.01?'&lt;1':Math.floor(100*pct))+'% at '+tripStamp(a.base,busiest.peakAt)+' IST</span></div>'
 }
 if(a.end>1440)body+='<p class="small">This trip extends beyond the scenario’s first 24 hours. No new arrivals are generated after that point.</p>'
 body+=tripDisclaimer()+journeyRoute(a)+'</div>'
 modal('Your simulated journey',body,(fromComparison?but('showComparison','Compare times','','chart'):but('reviseJourney','Change details','','settings'))+
  but('shareTrip',tr('Share via WhatsApp','വാട്‌സ്ആപ്പിൽ പങ്കിടുക'))+but('close','Done','primary'))
 if(a.exit!==null)countCompletedJourney?.()
}
