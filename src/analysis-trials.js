function shuttleOptions(){
 return {1:'Every minute',2:'Every 2 minutes',3:'Every 3 minutes',5:'Every 5 minutes'}
}
function trialForm(tab){
 const s=study,c=labConfigAt(s.cut)
 const pool=Math.max(0,c.pool-teamCount(c))
 const k=s.focus
 const place=labPick('labTarget',tr('Gate','ഗേറ്റ്'),labPlaces(),k)
 let fields='',action='',hint=''
 if(tab==='compare'){
  const plan=s.override||baselinePlan(c,k)
  fields=labPick('labTarget',tr('Gate','ഗേറ്റ്'),labPlaces(),plan.k)+
   labNumber('labLimit',tr('Release / min','മിനിറ്റിൽ വിടുന്നത്'),s.override?plan.rate:Math.round(plan.rate*.8),0,1000)+
   labNumber('labOfficers',tr('Add officers','അധിക പോലീസ്'),plan.staff[plan.k]||0,0,pool)+
   labNumber('labBuses',tr('Buses','ബസുകൾ'),plan.buses,0,1200)+labPick('labInterval',tr('Dispatch','പുറപ്പെടൽ'),shuttleOptions(),plan.interval)+labHorizon(s.minutes)
  action=tr('Run comparison','താരതമ്യം ചെയ്യുക')
  hint=tr('B starts with a 20% lower gate limit. Adjust the values before running.','ബി യിലെ ഗേറ്റ് പരിധി 20% കുറച്ചിരിക്കുന്നു. മാറ്റങ്ങൾ വരുത്താം.')
 }else if(tab==='optimize'){
  fields=place+labPick('labGoal',tr('Objective','ലക്ഷ്യം'),{delay:'Minimize total waiting',excess:'Minimize crowding above 85%',seen:'Maximize darshan completions'},'delay')+
   labNumber('labBudget',tr('Reserve budget','അധിക പോലീസ്'),Math.min(pool,12),0,pool)+
   labNumber('labExtra',tr('Extra bus budget','അധിക ബസുകൾ'),Math.min(20,1200-c.buses),0,1200-c.buses)+labHorizon(s.minutes)
  action=tr('Find plans','പരീക്ഷിക്കുക')
  hint=fmt(pool)+tr(' officers in reserve. The model adds officers only where they can improve service.',' ഉദ്യോഗസ്ഥർ കരുതൽ സംഘത്തിലുണ്ട്. സേവനം മെച്ചപ്പെടുന്ന സ്ഥലങ്ങളിൽ മാത്രമേ അധിക വിന്യാസം പരീക്ഷിക്കൂ.')
 }else if(tab==='stress'){
  fields=labPick('labCount',tr('Trials','പരീക്ഷണങ്ങൾ'),{20:'20',100:'100',200:'200',500:'500'},100)+labHorizon(60)+
   labNumber('labVariation',tr('Arrivals ± %','വരവ് ± %'),25,0,100)+labNumber('labRain',tr('Max rain · mm/h','പരമാവധി മഴ'),24,0,150)+
   labNumber('labChance',tr('Incident chance %','തടസ്സ സാധ്യത %'),40,0,100)+labNumber('labSeed',tr('Seed','സീഡ്'),sim.cfg.seed,1,99999)
  action=tr('Run stress test','പരീക്ഷിക്കുക')
  hint=tr('The trials replace the rain profile and exclude mid-run edits. They randomize a possible path block, gate closure, medical incident or breakdown. Cancel to keep completed trials.',
   'ഓരോ പരീക്ഷണത്തിലും മഴയും തടസ്സങ്ങളും വ്യത്യസ്തമായിരിക്കും. ഇടയ്ക്ക് വരുത്തിയ മാറ്റങ്ങൾ ഉൾപ്പെടില്ല. റദ്ദാക്കിയാൽ പൂർത്തിയായ ഫലങ്ങൾ ലഭിക്കും.')
 }else{
  fields=labPick('labIncident',tr('Exercise','സാഹചര്യം'),{evacuate:'Evacuation to a refuge',medical:'Medical emergency',block:'Blocked walking path',closure:'Gate closure',breakdown:'Vehicle breakdown'},'evacuate')+
   labPick('labTarget',tr('Location','സ്ഥലം'),labPlaces(),k)+
   labNumber('labAfter',tr('Start in · min','തുടക്കം · മിനിറ്റ്'),5,0,1439)+labNumber('labDuration',tr('Active · min','ദൈർഘ്യം · മിനിറ്റ്'),30,1,1440)+
   labNumber('labRateOut',tr('To refuge / min','കേന്ദ്രത്തിലേക്ക് / മിനിറ്റ്'),40,1,1000)+
   labNumber('labRefuge',tr('Refuge spaces','കേന്ദ്രത്തിലെ പരിധി'),1000,1,100000)+labHorizon(s.minutes)
  action=tr('Run exercise','പരിശീലനം നടത്തുക')
 }
 $('labWorkspace').innerHTML='<form id="labForm"><div class="labFields">'+fields+'</div><div class="labRun"><small id="labHint">'+hint+'</small>'+
  '<button class="primary" type="submit">'+ic('play',17)+action+'</button></div></form>'
 const form=$('labForm')
 form.onsubmit=e=>{e.preventDefault();runStudyTrial()}
 form.oninput=()=>{if(study.result)clearStudyOutput()}
 if(tab==='compare'){
  $('labTarget').onchange=()=>{
   const id=$('labTarget').value
   s.override=null
   $('labLimit').value=Math.round(c.places[id].limit*.8)
   $('labOfficers').value=0
   compareHint(c,true)
  }
  compareHint(c,!s.override)
 }else if(tab==='drill'){
  $('labIncident').onchange=chooseDrill
  chooseDrill()
 }
}
function compareHint(c,initial){
 const k=$('labTarget').value,def=c.places[k]
 let text=tr('A · ','A · ')+def.limit+tr(' / min',' / മിനിറ്റ്')+' · '+def.police+tr(' assigned officers',' പോലീസ്')+' · '+c.buses+tr(' buses',' ബസുകൾ')+' · '+shuttleOptions()[c.busInterval||1]
 const staff=study.override?.staff
 const rest=staff?Object.keys(staff).filter(id=>id!==k).map(id=>names(id)+' +'+staff[id]):[]
 if(rest.length)text+=tr(' · B also adds ',' · B അധികമായി ')+rest.join(', ')
 if(initial)text+=tr(' · B defaults to 20% less at the gate.',' · B ഗേറ്റിൽ 20% കുറവ്.')
 $('labHint').textContent=text
}
function chooseDrill(){
 const type=$('labIncident').value
 const places=type==='breakdown'?labPlaces(roadKeys):type==='block'?Object.fromEntries(pathKeys.map(k=>[k,pathName(k)])):labPlaces()
 $('labTarget').innerHTML=selectHTML(places,study.focus)
 for(const key of ['labRateOut','labRefuge']){
  $(key).parentElement.hidden=type!=='evacuate'
  $(key).disabled=type!=='evacuate'
 }
 $('labHint').textContent={
  evacuate:tr('Normal exits pause. Ready pilgrims transfer to a hypothetical refuge until it fills. Arrivals and services continue. No real evacuation path is assumed.',
   'സാധാരണ പുറപ്പെടൽ നിർത്തുന്നു. തയ്യാറായവർ സാങ്കൽപ്പിക കേന്ദ്രത്തിലേക്ക് മാറും. വരവും സേവനവും തുടരും.'),
  medical:tr('Halves the gate release rate during the incident. No clinical outcomes are modelled.','ഗേറ്റിലെ നിരക്ക് പകുതിയാകും.'),
  block:tr('Walkers queue at a barrier halfway along the selected path.','പാതയുടെ മധ്യത്തിൽ തടസ്സം ഉണ്ടാകും.'),
  closure:tr('Stops departures from one gate for the selected period.','ഗേറ്റ് നിശ്ചിത സമയം അടയ്ക്കും.'),
  breakdown:tr('Holds one vehicle and its passengers on the selected road.','ഒരു വാഹനവും അതിലെ യാത്രക്കാരും നിൽക്കും.')
 }[type]
}
function clearStudyOutput(){
 cancelStudyWork()
 study.result=null;study.maps=null;study.exportRows=null;study.partial=[]
 $('labOutput').innerHTML=''
 $('problem').textContent=''
}
function labInteger(id){return Number($(id).value)}
function runStudyTrial(){
 if(study.abort||!$('labForm').reportValidity())return
 clearStudyOutput()
 const s=study,minutes=labInteger('labMinutes'),tab=s.tab
 if(tab==='stress'){
  const job={kind:'stress',config:sim.cfg,minutes,count:labInteger('labCount'),seed:labInteger('labSeed'),
   rain:labInteger('labRain'),chance:labInteger('labChance'),variation:labInteger('labVariation')}
  s.job=job
  return performStudy(job,stressResults)
 }
 const k=$('labTarget').value
 s.focus=pathStart(k);s.minutes=minutes
 if(s.cut+minutes>10080)return issue(tr('This trial would exceed the seven-day horizon.','ഏഴു ദിവസത്തെ പരിധി കവിയും.'))
 if(tab==='optimize'){
  const job=labJob(tab,{minutes,k,objective:$('labGoal').value,budget:labInteger('labBudget'),extra:labInteger('labExtra')})
  s.job=job
  return performStudy(job,optimizationResults)
 }
 const changes={minutes}
 if(tab==='drill'){
  changes.drill={type:$('labIncident').value,where:k,after:labInteger('labAfter'),duration:labInteger('labDuration'),rate:labInteger('labRateOut'),capacity:labInteger('labRefuge')}
  if(changes.drill.after>=minutes)return issue(tr('Start the incident before the trial ends.','പരീക്ഷണം തീരുന്നതിനുമുമ്പ് തുടങ്ങണം.'))
 }else{
  const staff={...s.override?.staff,[k]:labInteger('labOfficers')}
  if(!staff[k])delete staff[k]
  changes.plan={k,rate:labInteger('labLimit'),buses:labInteger('labBuses'),interval:labInteger('labInterval'),staff}
 }
 s.job=labJob(tab,changes)
 performStudy(s.job,comparisonResults)
}
function labDelta(n){return (n>0?'+':'')+fmt(n)}
function comparisonResults(result){
 const s=study
 s.result=result
 const {left,right,statsA:a,statsB:b}=result
 const metrics=[
  [tr('Wait · person-minutes','കാത്തിരിപ്പ് · വ്യക്തി മിനിറ്റ്'),'delay'],
  [tr('Peak waiting','പരമാവധി ക്യൂ'),'peakQueue'],
  [tr('Peak stopped in transit','വഴിയിൽ നിൽക്കുന്നവർ'),'blocked'],
  [tr('Above 85% · person-minutes','85% ന് മുകളിൽ'),'excess'],
  [tr('Darshan completed','ദർശനം കഴിഞ്ഞവർ'),'seen'],
  [tr('Departures','മടങ്ങിയവർ'),'done']
 ]
 if(s.job.drill?.type==='evacuate')metrics.push([tr('Transferred to refuge','കേന്ദ്രത്തിലെത്തിയവർ'),'sheltered'])
 const table=tabular([tr('Over the trial','പരീക്ഷണം'),'A','B','B − A'],metrics.map(([title,key])=>[title,fmt(a[key]),fmt(b[key]),labDelta(b[key]-a[key])]))
 const end=Math.max(left.length,right.length)-1
 let notice=tr('Change in total waiting','ആകെ കാത്തിരിപ്പിലെ മാറ്റം')+' · '+labDelta(b.delay-a.delay)+tr(' person-minutes',' വ്യക്തി മിനിറ്റ്')
 const e=s.job.drill
 if(e?.type==='evacuate'){
  const at=right[Math.min(right.length-1,e.after+e.duration)]
  notice+=' · '+fmt(b.sheltered)+' / '+fmt(e.capacity)+tr(' refuge spaces used',' ഇടങ്ങൾ ഉപയോഗിച്ചു')+' · '+
   fmt(at.values[frameIndex[e.where]])+tr(' still at the stop when the exercise ended',' പേർ സ്ഥലത്ത് ശേഷിക്കുന്നു')
 }
 if(e&&e.after+e.duration>s.job.minutes)notice+=tr(' · Exercise continues beyond the displayed window.',' · പരിശീലനം തുടരും.')
 const summary='<div class="labSummary"><h3>'+notice+'</h3>'+table+
  '<div class="labActions">'+but('lab-export',tr('Comparison CSV','താരതമ്യം CSV'),'smallbtn')+
  (e||s.tab!=='compare'?'':but('lab-branch',tr('Continue with B from ','B ഉപയോഗിച്ച് തുടരുക ')+labClock(s.cut),'primary'))+'</div></div>'
 displayMaps([left,right],end,summary)
}
function planStaff(plan){
 return Object.entries(plan.staff).map(([k,n])=>names(k)+' +'+n).join(', ')||'—'
}
function optimizationResults(results){
 const s=study
 s.result=results
 const best=results[0],base=results.find(r=>r.index===0),k=s.job.k
 const rows=results.map(({stats:v,plan:p,index},i)=>[
  index===0?tr('Unchanged','മാറ്റമില്ല'):'#'+index,fmt(p.rate),p.buses+' / '+p.interval+' min',planStaff(p),
  fmt(v.delay),fmt(v.excess),fmt(v.seen),but('lab-plan-'+i,tr('Compare','താരതമ്യം'),'smallbtn')])
 const deltas=labMetrics([
  [tr('Plans tested','പരീക്ഷിച്ചവ'),results.length,best.index?'#'+best.index:tr('Unchanged','മാറ്റമില്ല')],
  [tr('Wait change','കാത്തിരിപ്പ് മാറ്റം'),labDelta(best.stats.delay-base.stats.delay),tr('person-minutes','വ്യക്തി മിനിറ്റ്')],
  [tr('Above 85%','85% ന് മുകളിൽ'),labDelta(best.stats.excess-base.stats.excess),tr('person-minutes','വ്യക്തി മിനിറ്റ്')],
  [tr('Darshan change','ദർശന മാറ്റം'),labDelta(best.stats.seen-base.stats.seen),tr('people','ആളുകൾ')]])
 const head=[tr('Plan','പദ്ധതി'),names(k)+' / min',tr('Buses / interval','ബസുകൾ / ഇടവേള'),tr('Added officers','അധിക പോലീസ്'),tr('Wait','കാത്തിരിപ്പ്'),'>85%',tr('Darshan','ദർശനം'),'']
 const noStaff=results.every(r=>!Object.keys(r.plan.staff).length)
 $('labOutput').innerHTML='<div class="labSummary"><h3>'+tr('Best tested plan against current rules','നിലവിലെ രീതിയുമായുള്ള താരതമ്യം')+'</h3>'+deltas+
  '<p class="small">'+tr('Waiting and occupancy above 85% of each holding limit are summed in person-minutes. The first row leads on the selected objective.',
  'കാത്തിരിപ്പും പരിധിയുടെ 85 ശതമാനത്തിന് മുകളിലുള്ള തിരക്കും വ്യക്തി മിനിറ്റിലാണ്.')+(noStaff?' '+tr('No useful reserve assignments within this budget.','ഉപയോഗപ്രദമായ അധിക വിന്യാസം ലഭ്യമല്ല.'):'')+'</p>'+
  tabular(head,rows)+but('lab-export',tr('Plans CSV','പദ്ധതികൾ CSV'),'smallbtn')+'</div>'
 s.exportRows=[['plan','gate','rate','fleet','dispatch_minutes','extra_staff','wait_person_min','excess_person_min','darshan','departed','peak_queue'],
 ...results.map(({index,plan:p,stats:v})=>[index,names(k),p.rate,p.buses,p.interval,planStaff(p),v.delay,v.excess,v.seen,v.done,v.peakQueue])]
}
function stressResults(rows){
 if(!rows.length)return
 const s=study
 s.result=rows
 const waits=rows.map(x=>x.peakQueue),worst=rows.reduce((a,b)=>b.peakQueue>a.peakQueue?b:a)
 const max=Math.max(...waits),span=Math.max(1,Math.ceil((max-Math.min(...waits)+1)/10)),low=Math.min(...waits)
 const bins=Array(10).fill(0)
 for(const v of waits)bins[Math.floor((v-low)/span)]++
 const peak=Math.max(...bins)
 const columns=bins.map((n,i)=>'<div title="'+fmt(low+span*i)+'–'+fmt(low+span*(i+1)-1)+'"><b>'+n+'</b><i style="height:'+n*92/peak+'px"></i></div>').join('')
 const metrics=labMetrics([
  [tr('Trials completed','പൂർത്തിയായവ'),rows.length+' / '+s.job.count],
  [tr('Median peak queue','മധ്യസ്ഥ ക്യൂ'),fmt(quantile(waits,.5))],
  [tr('95th percentile','95 ശതമാനനില'),fmt(quantile(waits,.95))],
  [tr('Worst peak','ഏറ്റവും ഉയർന്നത്'),fmt(max),'#'+worst.trial]])
 const top=rows.slice().sort((a,b)=>b.peakQueue-a.peakQueue).slice(0,10)
 $('labOutput').innerHTML='<div class="labSummary"><h3>'+tr('Peak waiting across trials','പരീക്ഷണങ്ങളിലെ ഉയർന്ന ക്യൂ')+'</h3>'+metrics+
  '<div class="labHistogram">'+columns+'</div><div class="labChartTop"><span>'+fmt(low)+'</span>'+tr('People waiting · trial counts above bars','കാത്തിരിപ്പ് · പരീക്ഷണങ്ങൾ')+'<span>'+fmt(low+span*10-1)+'</span></div>'+
  '<h3>'+tr('Largest queues','വലിയ ക്യൂകൾ')+'</h3>'+
  tabular(['#',tr('Arrivals','വരവ്'),tr('Rain','മഴ'),tr('Disruption','തടസ്സം'),tr('Peak waiting','പരമാവധി ക്യൂ'),tr('Busiest by occupancy','ഉയർന്ന തിരക്ക്'),''],
  top.map(x=>[x.trial,fmt(x.demand),x.rain+' mm/h',x.where?incidentTypes[x.type]+' · '+names(x.where):'—',fmt(x.peakQueue),x.peakStop?names(x.peakStop)+' · '+Math.round(x.peakLoad*100)+'%':'—',but('lab-stressReplay-'+(x.trial-1),tr('Review','കാണുക'),'smallbtn')]))+
  but('lab-export',tr('All trials CSV','എല്ലാം CSV'),'smallbtn')+'<div id="labStressPreview"></div></div>'
 const keys=Object.keys(rows[0])
 s.exportRows=[keys,...rows.map(row=>keys.map(k=>row[k]))]
}
function previewStress(i){
 const x=study.result[i]
 const r=stressRun(study.job.config,x),events=[]
 const extra=x.type!=='none'?r.incidents.at(-1):null
 if(extra)events.push({type:'incident',t:0,event:extra})
 const origin=clone(r.cfg)
 performStudy({kind:'stressPreview',origin,events,cut:0,minutes:study.job.minutes},frames=>{
  const data=frames.map(row=>row.queue)
  $('labStressPreview').innerHTML='<h3>'+tr('Trial ','പരീക്ഷണം ')+x.trial+' · '+tr('Seed ','സീഡ് ')+x.seed+'</h3>'+
   studyGraph([data],'Queue over time')+'<div class="labChartTop"><span>'+labClock(0,origin.start)+'</span><strong>'+tr('Peak ','പരമാവധി ')+fmt(x.peakQueue)+' · '+labClock(x.peakT,origin.start)+'</strong><span>'+labClock(frames.at(-1).t,origin.start)+'</span></div>'
  $('labStressPreview').scrollIntoView({block:'nearest'})
 })
}
