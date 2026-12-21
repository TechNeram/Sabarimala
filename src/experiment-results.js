// The same measurements drive the on-screen summary and the saved report.
function expText(value){
 return String(value??'—').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
}
const expDecimal=(n,d=1)=>Number.isFinite(n)?n.toFixed(d):'—'
const expDate=t=>new Date(t*minuteMs).toISOString().slice(0,16).replace('T',' ')
const expLocation=k=>k==='nil'?'Nilakkal · spot booking':k==='temple'?'Sannidhanam · darshan':names(k)
const expDiff=n=>n>0?'+'+fmt(n):fmt(n)
function expComparison(r){
 const a=r.statsA,b=r.statsB
 return [['Delay change',expDiff(b.delay-a.delay),'person-minutes'],['Peak waiting',fmt(a.peakQueue)+' → '+fmt(b.peakQueue),'people'],
  ['Darshan change',expDiff(b.seen-a.seen),'people'],['Departures',fmt(a.done)+' → '+fmt(b.done),'people']]
}
function waitPlot(r){
 return {labels:['A · Original','B · Trial'],lines:[r.left,r.right].map(a=>a.map(f=>f.queue)),unit:'People waiting by minute'}
}
function changePhrase(n,unit){
 return n?(n>0?'rose':'fell')+' by '+fmt(Math.abs(n))+' '+unit:'stayed unchanged'
}
function comparisonFinding(r){
 const d=r.statsB.delay-r.statsA.delay,peak=r.statsB.peakQueue-r.statsA.peakQueue
 return 'In B, total delay '+changePhrase(d,'person-minutes')+' and peak waiting '+changePhrase(peak,'people')+'.'
}
function experimentSummary(type,j,r){
 if(type==='causes'){
  const first=r.ranked[0]
  const dominant=first?first.label+' at '+first.trail.map(names).join(' → '):''
  return {title:'Queue causes · '+names(j.k),
   finding:first?dominant+' accounted for '+Math.round(100*first.delay/r.local)+'% of the local delay. '+r.change+'. Local delay '+changePhrase(r.delta,'person-minutes')+' and route delay '+changePhrase(r.route,'person-minutes')+'.':
    'No waiting was recorded at this stop or along its outgoing connections in the sampled period.',
   metrics:[['Local delay',fmt(r.local),'person-minutes'],['Causes recorded',r.ranked.length],['Local change',first?expDiff(r.delta):'—','person-minutes'],['Route change',first?expDiff(r.route):'—','person-minutes']],
   chart:{labels:first?['Original','Trial']:['Original'],lines:first?[r.left,r.right]:[r.left],unit:'Local waiting by minute'},
   note:'The trace assigns each waiting person to one observed constraint per minute. A single simulated intervention tests the leading explanation. Other constraints may remain.',
   columns:['Constraint','Observed chain','First minute','Minutes present','Peak people','Person-minutes'],
   rows:r.ranked.map(x=>[x.label,x.trail.map(names).join(' → '),x.first,x.minutes,x.peak,x.delay])}
 }
 if(type==='sensors'){
  const pending=r.samples.length-r.received-r.lost
  return {title:'Virtual sensors · '+names(j.k),
   finding:r.received?'Camera readings differed from occupancy at capture by '+expDecimal(r.cameraError)+' people on average. Using the latest available reading gave a mean error of '+expDecimal(r.currentError)+' people at decision time.':
   'No packets reached the monitor during this run. Missing readings are left blank.',
   metrics:[['Delivered',r.received+' / '+r.samples.length],['Lost',r.lost,pending+' in transit'],['Camera error',expDecimal(r.cameraError),'people at capture'],['Entry error',expDecimal(r.counterError),'people per interval']],
   chart:{labels:['True occupancy','Last available camera'],lines:[r.trace.map(x=>x.actual),r.trace.map(x=>x.value)],unit:'People by minute'},
   note:'Counts refer to entries since the preceding sample. The first sample establishes the baseline. Missing or expired packets leave gaps in the chart.',
   columns:['Minute','True','Camera','Entries','Counted in','Exits','Counted out','Delivery'],
   rows:r.samples.map(x=>[x.minute,x.actual,x.camera,x.entries,x.inCount,x.exits,x.outCount,x.lost?'Lost':x.due>r.trace.at(-1).minute?'Pending':x.due])}
 }
 if(type==='control'){
  const limited=Object.entries(r.limited).sort((a,b)=>b[1]-a[1])
  return {title:'Adaptive regulation · '+(j.policy.gate==='all'?'All gates':names(j.k)),metrics:expComparison(r),chart:waitPlot(r),
   finding:comparisonFinding(r)+(limited.length?' The most frequently restricted gate was '+names(limited[0][0])+' for '+limited[0][1]+' minutes.':' No gate was restricted by the controller.'),
   note:'The controller switched state '+r.switches+' times. The table follows '+names(j.k)+' and its receiving stop. A blank sensor value indicates no current packet. Releases remain subject to normal constraints.',
   columns:['Minute','Destination','True','Camera','Age · min','Projected','Restricted','Limit','Released','Gates limited'],
   rows:r.trace.map(x=>[x.minute,names(x.dest),x.actual,x.received,x.age,x.estimate===null?null:expDecimal(x.estimate),x.restricted?'Yes':'No',x.cap,x.sent,x.restrictedCount])}
 }
 if(type==='editor'){
  const d=j.layout
  const describe=(items,name)=>Object.keys(items).length+' '+name+(Object.keys(items).length===1?'':'s')
  return {title:'Route design',metrics:expComparison(r),chart:waitPlot(r),
   finding:comparisonFinding(r)+' The design contains '+describe(d.paths,'new path')+', '+describe(d.gates,'gate')+' and '+describe(d.stops,'edited stop')+'.',
   note:'Crossings count people passing an added gate. Denied attempts count blocked attempts each minute. Purple paths show the proposed design. Dimensions are user inputs.',
   columns:['Location','Edit','Entered','Crossings','Denied attempts','On path','Stopped'],
   rows:[...r.counts.map(x=>[names(x.from)+' → '+names(x.dest),x.id.startsWith('new_')?'New path':'Gate',x.entered,x.crossings,x.held,x.walking,x.stopped]),
    ...Object.entries(d.stops).map(([k,x])=>[names(k),'Limit '+x.cap+' · '+x.area+' m² · '+x.limit+'/min',null,null,null,null,null])]}
 }
 if(type==='validation'){
  const valid=r.rows.filter(x=>x.model!==null)
  return {title:'Historical validation · '+j.date+' IST',
   finding:r.pairs?'The simulated line cleared '+(r.bias===0?'at the reported wait on average':Math.abs(r.bias).toFixed(1)+' minutes '+(r.bias>0?'later':'earlier')+' on average')+'. '+r.missing+' readings could not be paired.':
    'None of these queues cleared within the available simulation and follow-up time. No score is available.',
   metrics:[['Matched reports',r.pairs+' / '+r.rows.length],['Mean absolute error',expDecimal(r.mae),'minutes'],['Root mean square error',expDecimal(r.rmse),'minutes'],['Signed bias',expDecimal(r.bias),'model − reported · min']],
   chart:valid.length?{labels:['Reported','Simulated'],lines:[valid.map(x=>x.observed),valid.map(x=>x.model)],unit:'Minutes by matched report, in time order'}:null,
   note:'The proxy measures minutes until the current queue clears, with zero for an empty line. It uses spot booking at Nilakkal, darshan at Sannidhanam and departure gates elsewhere. Real checkpoint definitions may differ. Unpaired reports are excluded from all scores.',
   columns:['Checkpoint','Time · IST','Reported · min','Simulated · min','Error · min'],
   rows:r.rows.map(x=>[expLocation(x.k),expDate(x.time),x.observed,x.model,x.model===null?null:x.model-x.observed])}
 }
 if(type==='verify'){
  const hits=r.filter(x=>x.first),first=hits[0]?.first,q=j.limits
  return {title:'Bounded safety checks · '+(q.scope==='all'?'Full route':names(q.scope)),
   finding:(first?'In the first matching run, trial '+hits[0].trial+' crossed the '+first.type+' limit at '+first.label+' from minute '+first.start+' through minute '+first.t+'.':'No sustained violation was found in the tested runs.')+
    ' This is a finite search. It cannot certify safety.'+(r.length<j.count?' Only completed runs are included.':''),
   metrics:[['Checked',r.length+' / '+j.count],['Runs with violation',hits.length],['Highest queue',fmt(Math.max(...r.map(x=>x.peakQueue))),'people'],['Peak density',expDecimal(Math.max(...r.map(x=>x.peakDensity)),2),'people/m²']],
   chart:{labels:['Peak queue','Queue limit'],lines:[r.map(x=>x.peakQueue),r.map(()=>q.queue)],unit:'People by trial'},
   note:'Tests for more than '+q.queue+' waiting or stopped people, or density above '+q.density+' people/m², for '+q.duration+' consecutive minute samples at the same stop, zone or path. Path density uses the busiest segment each minute. Limits are illustrative.',
   columns:['Run','Seed','Arrivals','Rain','Incident','At','Starts','Duration','Peak queue','Peak /m²','First violation','From','Through','Value','Location','Sensor seed'],
   rows:r.map(x=>[x.trial,x.seed,x.demand,x.rain??'Base',x.type,x.where?names(x.where):'',x.after,x.duration,x.peakQueue,expDecimal(x.peakDensity,3),
    x.first?.type||'None',x.first?.start,x.first?.t,x.first?expDecimal(x.first.value,3):null,x.first?.label,x.sensorSeed])}
 }
}
function experimentResults(r){
 const s=study,tab=s.tab,j=s.job
 s.result=r
 const result=experimentSummary(tab,j,r)
 s.expSummary=result
 s.exportRows=[result.columns,...result.rows]
 const maps=tab==='editor'||tab==='control'
 if(maps)comparisonResults(r)
 let html=''
 if(tab==='validation')html+=tabular(['Checkpoint','Matched','Unpaired','Mean absolute error · min','Bias · min'],
  r.byStop.map(x=>[expLocation(x.k),x.pairs,x.missing,expDecimal(x.mae),expDecimal(x.bias)]))
 if(tab==='verify'){
  const choices=r.filter(x=>x.first)
  const review=choices.concat(r.filter(x=>!x.first))
  html+='<div class="expReview">'+labPick('expReview',tr('Replay run','വീണ്ടും കാണുക'),
   Object.fromEntries(review.map(x=>[x.trial-1,'#'+x.trial+' · '+(x.first?x.first.label+' · '+x.first.type+' · '+x.first.t+' min':'No violation')])),review[0].trial-1)+
   expSmall('witness-selected',tr('Replay','വീണ്ടും'))+'</div><div id="expWitness"></div>'
 }
 if(tab==='sensors')html+=but('lab-tab-control',tr('Try these sensors in Regulation','ഗേറ്റ് നിയന്ത്രണം പരീക്ഷിക്കുക'),'smallbtn')
 if(maps)html+=but('lab-exp-verify',tr('Test these settings in Safety checks','സുരക്ഷാ പരിശോധന'),'smallbtn')
 const content='<div class="labSummary">'+(tab==='verify'?html:'')+experimentBlock(result,12,maps)+(tab==='verify'?'':html)+'<div class="labActions">'+
  expSmall('csv',tr('All rows CSV','എല്ലാ വരികളും CSV'))+but('lab-tab-reports',tr('Create report','റിപ്പോർട്ട് തയ്യാറാക്കുക'),'smallbtn')+'</div></div>'
 if(maps)$('labOutput').insertAdjacentHTML('beforeend',content)
 else $('labOutput').innerHTML=content
}
function exportExperimentRows(){
 const rows=study.exportRows
 if(!rows)return
 const csv=rows.map(row=>row.map(v=>'"'+String(v??'').replaceAll('"','""')+'"').join(',')).join('\r\n')
 saveFile('sabarimala-'+study.tab+'-data.csv',csv+'\r\n','text/csv')
}
function reviewViolation(index){
 const s=study,row=s.result[index]
 if(!row||s.abort)return
 performStudy({...s.job,kind:'witness',index},out=>{
  if(JSON.stringify(out.row)!==JSON.stringify(row))return issue('The replay did not match the selected trial.')
  const f=row.first,focus=f?.k||s.focus,frames=out.frames
  expField('Witness').innerHTML='<div class="labMap"><div class="labMapHead"><b>'+tr('Run ','റൺ ')+row.trial+
   ' · '+(f?f.label:names(focus))+'</b><span id="expStamp"></span></div><canvas id="expReplay" aria-label="Trial map"></canvas></div>'+
   '<div class="expScrub"><button id="expPlay">'+tr('Play','തുടങ്ങുക')+'</button><input aria-label="Minute" id="expMinute" type="range" min="0" max="'+row.minutes+'" value="'+(f?.t??0)+'">'+
   '<span id="expValue"></span></div><p class="small" id="expFinding"></p>'
  const slider=expField('Minute')
  const paint=()=>{
   const frame=frames[+slider.value]
   studyRoute(expField('Replay'),frame,focus,'all',s.job.layout)
   expField('Stamp').textContent=labClock(frame.t,s.job.config.start)
   expField('Value').textContent=tr('Minute ','മിനിറ്റ് ')+frame.t+' · '+fmt(frame.queue)+tr(' waiting',' കാത്തിരിപ്പ്')
   expField('Finding').textContent=f?'First sustained '+f.type+' violation · '+f.label+' · minutes '+f.start+'–'+f.t+' · '+expDecimal(f.value,2)+' > '+f.limit+(f.type==='density'?' people/m²':' people')+' at confirmation.':'No sustained violation was found in this run.'
  }
  const stop=()=>{pauseStudy();expField('Play').textContent=tr('Play','തുടങ്ങുക')}
  slider.oninput=()=>{stop();paint()}
  expField('Play').onclick=()=>{
   if(s.play)return stop()
   if(+slider.value>=row.minutes)slider.value='0'
   expField('Play').textContent=tr('Pause','നിർത്തുക')
   s.play=setInterval(()=>{
    slider.value=Math.min(row.minutes,+slider.value+1)
    paint()
    if(+slider.value>=row.minutes)stop()
   },150)
  }
  s.resize?.disconnect()
  s.resize=new ResizeObserver(()=>{if(study===s&&s.tab==='verify'&&s.result?.[index]===row&&expField('Minute')===slider)paint()})
  s.resize.observe(expField('Replay'));paint()
  expField('Witness').scrollIntoView({block:'nearest'})
 })
}
