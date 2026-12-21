let compared=null,reportTrace=0
function chart(s){
 let rows=[...s.history];if(rows.at(-1)[0]!==s.t)rows.push(s.row())
 const yMax=Math.max(...rows.map(q=>q[1]),1)
 const sx=a=>66+657*a/Math.max(1,s.t),sy=a=>190-165*a/yMax
 const series=[[2,green,'In system'],[3,'#bd5c08','At-stop queues'],[4,blue,'In transit'],[6,'#7a55ae','Departed']]
 let chart='<svg id="chart" viewBox="0 0 760 248" role="img" aria-label="Pilgrim counts over simulated hours">'
 for(let i=0;i<=4;i++){
  let y=sy(i*yMax/4);chart+='<path stroke="#d7e1dd" d="M65 '+y+'H725"/><text x="59" y="'+(y+4)+'" text-anchor="end" fill="#52695e" font-size="12">'+fmt(i*yMax/4)+'</text>'
  chart+='<text x="'+sx(s.t*i/4)+'" y="211" text-anchor="middle" fill="#52695e" font-size="13">'+num(s.t*i/240)+' h</text>'
 }
 series.forEach(([j,color,name],i)=>{
  chart+='<polyline points="'+rows.map(row=>sx(row[0])+','+sy(row[j])).join(' ')+'" stroke="'+color+'" stroke-width="2.5" fill="none"/>'
  chart+='<text x="'+(77+i*170)+'" y="240" font-size="15" fill="'+color+'">● '+name+'</text>'
 })
 return chart+'</svg>'
}
function resultPage(){
 let q=sim
 let body=note(fmt(q.total)+' entered = '+fmt(q.active-q.inFlight)+' at places + '+fmt(q.inFlight)+' in transit + '+fmt(q.done)+' departed. '+fmt(q.initial)+' were present initially. '+fmt(q.generated)+' scheduled arrivals and '+fmt(q.external)+' added manually.')
 body+='<div class="wrap">'+but('segments','Path queues','','layers')+but('strategies','Compare strategies','','chart')+but('benchmark','Calibration checks','','settings')+'</div>'
 body+='<div class="row"><h2>Journey over time</h2><span class="tag">'+durationText(q.t)+' elapsed</span></div>'+chart(q)
 body+=tabular(['Measure','Result'],[
 ['Peak waiting · all stops',fmt(q.peakQ)],['Largest single queue',(q.peakPlace?names(q.peakPlace):'None')+' · '+fmt(q.maxLocal)],
 ['Peak stopped on paths',fmt(q.peakOnPath)],['Waiting · all people',fmt(q.delayMinutes)+' person-min'],
 ['Highest local density',num(q.peakLocalDensity,2)+' /m² · '+(q.peakLocalName||'—')],
 ['New darshans',fmt(q.seen)],['Peak vehicles parked',fmt(q.peakPark)],['Mean journey · departed',q.done?durationText(q.sumMinutes/q.done):'—'],
 ['Mean wait · departed',q.done?durationText(q.waitTotal/q.done):'—'],['Unused arrival demand',fmt(q.cfg.demand-q.generated)]])
 body+='<h3>Journey by age</h3>'+tabular(['Group','Entered','Climbed','Departed','Mean time','Mean wait'],q.ageStats.map((a,i)=>[ageLabels[i],fmt(a.entered),fmt(a.step),fmt(a.done),a.done?durationText(a.total/a.done):'—',a.done?durationText(a.wait/a.done):'—']))
 body+='<p class="small">Times start when a person enters the model. Starting at a later stop shortens the measured journey. Waiting includes gates, booking, facility queues and stationary delays during travel. Service time is separate.</p>'
 body+='<h3>All places</h3>'+tabular(['Stop','Here','Travelling out','Waiting','Peak here','Peak queue','Passed'],ids.map(k=>{const p=q.places[k];return [names(k),p.here,p.onLink,q.waiters(p),p.peak,p.peakQueue,p.passed].map(v=>typeof v==='number'?fmt(v):v)}))
 let services=[]
 for(const k of ids)for(const f of Object.values(q.places[k].stops))services.push([names(k),facilityTitle(f.name),f.using,f.q.n,f.peak,f.served,num(f.wait/Math.max(1,f.using+f.served))])
 body+='<details><summary>Facility queues and usage</summary>'+tabular(['Stop','Facility','Busy','Queue','Peak Q','Served','Mean Q min'],services)+'</details>'
 body+='<p class="small">Simulated outputs only. Queue space, staffing and service assumptions require local calibration.</p>'
 modal('Results',body,but('csv','Export counts')+but('facilityCsv','Facility CSV')+but('trace','Follow pilgrim')+but('close','Close','primary'))
}
function csvFile(facility=false){
 let rows=[...sim.history];if(rows.at(-1)[0]!==sim.t)rows.push(sim.row())
 rows.unshift(['minute','entered','active','waiting_at_stops','in_transit','new_darshans','exited','parked',...ids.flatMap(k=>[k+'_here',k+'_outbound',k+'_waiting']),'stopped_walkers','delayed_riders','waiting_all','cumulative_wait_person_minutes','highest_local_people_per_m2'])
 if(facility){
  rows=[['minute','place','facility','units','busy','waiting','peak_waiting','completed','cumulative_wait_min_started']]
  for(const k of ids)for(const f of Object.values(sim.places[k].stops))rows.push([sim.t,names(k),facilityTitle(f.name),sim.cfg.places[k].units[f.name],f.using,f.q.n,f.peak,f.served,f.wait])
 }
 saveFile('sabarimala-'+(facility?'services':'places')+'-'+sim.t+'.csv',rows.map(r=>r.join(',')).join('\r\n'),'text/csv')
}
function summary(q){
 return [fmt(q.total),fmt(q.seen),fmt(q.done),fmt(q.active),fmt(q.waiting),fmt(q.peakQ),fmt(q.peakPark),q.done?durationText(q.sumMinutes/q.done):'—',q.done?durationText(q.waitTotal/q.done):'—',q.peakPlace?names(q.peakPlace)+' · '+fmt(q.maxLocal):'—']
}
function compare(){
 let c=clone(sim.cfg);draft=clone(c)
 let body='<div class="wrap">'+but('strategies','Compare five strategies','primary','chart')+but('benchmark','Calibration checks','','settings')+'</div><p class="small">Start the strategy trials from the current minute, including active incidents.</p><h3>Custom A/B test</h3>'+note('Run two fresh 24-hour trials from the same initial counts and random seed. The current run stays paused and unchanged. Changes during the current run are treated as starting values. Manual incidents, holds and added groups are excluded.')
 body+='<h3>Test settings for trial B</h3>'+grid(inp('places.steps.police','Officers at steps',0,500)+inp('places.steps.limit','Assisted steps / min',1,180)+inp('buses','Shuttle buses',0,1200)+inp('parking','Parking spaces',0,50000)+inp('walking','Walking speed %',35,150)+inp('places.mar.limit','Marakkoottam / min',0,1000)+inp('places.malik.units.food','Meal hall seats',0,20000)+inp('places.pamba.units.wc','Toilets at Pamba',0,20000))
 body+='<div id="delta"></div>'
 modal('Compare scenarios',body,but('close','Close')+but('trial','Run comparison','primary'))
 draft.places.steps.police=0;$('content').querySelector('input').value=0
}
function trial(){
 if(!collect()||!validate())return
 $('problem').innerText='';$('delta').innerHTML='<p>Calculating both trials…</p>'
 setTimeout(()=>{
 const a=new Simulation(sim.cfg),b=new Simulation(draft)
 a.run(1440);b.run(1440)
 const A=summary(a),B=summary(b)
 const labels=['Entered','Completed darshan','Departed','Still in system','Waiting at stops','Peak at-stop waiting','Peak parking','Mean time · departed','Mean wait · departed','Largest local queue']
 $('delta').innerHTML='<h3>After 24 hours</h3>'+tabular(['Measure','A · current settings','B · test'],labels.map((t,i)=>[t,A[i],B[i]]))+note('Mean times only include people who departed. Compare the number still waiting before interpreting the means.')
 $('delta').scrollIntoView({block:'nearest'})
 },35)
}
function trace(id){
 let traceList=[...sim.traces]
 if(!traceList.length)return modal('Follow a pilgrim',note('No pilgrims have entered yet. Add people to a stop or advance the simulation.'))
 let p=sim.traces.get(Number(id))||sim.traces.get(sim.starting[current])||sim.traces.get(sim.freshSeed)||traceList[0][1]
 reportTrace=p.id
 let opts=Object.fromEntries(traceList.map(([a,x])=>[a,'#'+a+' · '+x.log[0][1].replace('Arrived · ','')+' · '+ageLabels[x.age]]))
 const livePos=p.at.includes('>')?p.at.split('>').map(names).join(' to '):names(p.at)
 let txt='<label>Tracked pilgrim<select id="who">'+selectHTML(opts,p.id)+'</select></label><h3>'+livePos+'</h3>'
 txt+=note(personInfo(p)+'<br>'+fmt(p.wait)+' min of completed queue waits and stationary travel delays.'+(p.selectedAt!==undefined?' Logging began when you selected this pilgrim.':' First person from this starting group.'))
 txt+=tabular(['Day','IST','Event'],p.log.slice().reverse().map(([m,t])=>[1+Math.floor((sim.cfg.start+m)/1440),clockFmt(sim.cfg.start+m),t]))
 modal('Follow a pilgrim',txt,but('traceNext','Advance 15 min')+but('track','Show on map','primary'))
 $('who').onchange=e=>trace(e.target.value)
}
function inject(){
 modal('Add people now',note('Place an additional group at a stop in the current run. They enter its facility queues immediately. This is separate from future arrivals.')+'<label>Place<select id="addWhere">'+selectHTML(Object.fromEntries(ids.map(k=>[k,names(k)])),current)+'</select></label><label style="margin-top:14px">Additional people<input id="howMany" type="number" value="500" min="1" max="50000" step="1" required></label>',but('close','Cancel')+but('injectNow','Add people','primary'))
}
function injectNow(){
 if(!$('howMany').reportValidity())return
 const k=$('addWhere').value,n=Number($('howMany').value)
 if(sim.total+n>500000)return issue('Limit the run to 500,000 people.')
 if(sim.t>=10080)return issue('The seven-day horizon has been reached.')
 const old=sim.total
 delete sim.starting[k]
 sim.add(k,n,true);recording.push({t:sim.t,type:'add',k,n});sim.external+=n
 if(sim.history.at(-1)[0]===sim.t)sim.history.pop()
 sim.record();captureMinute(sim);wasRunning=false;closeModal();selectPlace(k);refresh();invalidate()
 showToast(fmt(sim.total-old)+' added at '+names(k))
}
