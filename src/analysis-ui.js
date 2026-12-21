// The original scenario stays paused while an analysis dialog is open.
// Timeline snapshots contain counts, never the full pilgrim population.
let study=null,runTimeline=null,previousTimeline=null
function captureMinute(r){
 runTimeline.frames[r.t]=routeFrameAt(r)
}
function startTimeline(){
 previousTimeline=null
 runTimeline={origin:clone(sim.cfg),frames:[],events:recording}
 minuteObservers.set(sim,captureMinute)
 captureMinute(sim)
}
function labConfigAt(t){
 for(let i=recording.length-1;i>=0;i--){
  if(recording[i].t<=t&&recording[i].config)return recording[i].config
 }
 return runTimeline.origin
}
function labClock(t,start=sim.cfg.start){
 return tr('Day ','ദിവസം ')+(1+Math.floor((start+t)/1440))+' · '+clockFmt(start+t)+' IST'
}
function labPick(id,label,options,selected){
 return '<label>'+label+'<select id="'+id+'">'+selectHTML(options,selected)+'</select></label>'
}
function labNumber(id,label,value,min,max){
 return '<label>'+label+'<input id="'+id+'" type="number" value="'+value+'" min="'+min+'" max="'+max+'" step="1" required></label>'
}
function labMetrics(rows){
 return '<div class="labMetrics">'+rows.map(([name,value,help])=>'<div><small>'+name+'</small><b>'+value+'</b>'+(help?'<small>'+help+'</small>':'')+'</div>').join('')+'</div>'
}
const labPlaces=(keys=ids)=>Object.fromEntries(keys.map(k=>[k,names(k)]))
const labTabs={replay:'Replay',compare:'Side by side',optimize:'Optimize',stress:'Stress test',drill:'Emergencies',forecast:'AI forecast'}
const labHorizon=(n=60)=>labPick('labMinutes',tr('Duration','ദൈർഘ്യം'),{30:'30 min',60:'1 hour',120:'2 hours',180:'3 hours',360:'6 hours'},n)
function pauseStudy(){
 if(!study)return
 clearInterval(study.play)
 study.play=null
 const btn=$('labPlay')
 if(btn)btn.innerHTML=ic('play',16)+tr('Play','തുടങ്ങുക')
}
function cancelStudyWork(){
 if(!study)return
 pauseStudy()
 study.abort?.();study.abort=null
 study.resize?.disconnect();study.resize=null
}
function stopAnalysis(){
 if(!study)return
 study.editorResize?.disconnect()
 cancelStudyWork()
 study=null
 dialog.classList.remove('labOpen')
}
function openAnalysis(){
 if(live.active)return
 const cut=sim.ended?Math.max(0,sim.t-60):sim.t
 study={cut,focus:detail?current:'mar',zoom:'all',tab:'replay',position:cut,imported:null}
 dialog.classList.add('labOpen')
 showStudy('replay')
}
function showStudy(tab){
 study.editorResize?.disconnect()
 cancelStudyWork()
 const s=study
 s.tab=tab;s.result=null;s.exportRows=null;s.maps=null;s.override=null;s.partial=[]
 const advanced=Object.hasOwn(experimentTabs,tab)
 const tools=advanced?experimentTabs:labTabs
 const bar=Object.entries(tools).filter(([k])=>k!=='reports').map(([k,t])=>'<button class="'+(k===tab?'chosen':'')+'" data-do="lab-tab-'+k+'" aria-pressed="'+(tab===k)+'">'+t+'</button>').join('')
 const header='<div class="labGroups">'+
  but('lab-tab-replay',tr('Simulation','സിമുലേഷൻ'),advanced?'':'chosen')+
  but('lab-tab-causes',tr('Experiments','പരീക്ഷണങ്ങൾ'),advanced&&tab!=='reports'?'chosen':'')+
  but('lab-tab-reports',tr('Reports','റിപ്പോർട്ടുകൾ'),tab==='reports'?'chosen labReports':'labReports','chart')+'</div>'+
  '<div class="labTabs" role="group" aria-label="Analysis tools">'+bar+'</div>'
 const footer=but('lab-classic',tr('Custom A/B','മറ്റൊരു താരതമ്യം'),'smallbtn')+but('lab-strategies',tr('Five strategies','അഞ്ച് തന്ത്രങ്ങൾ'),'smallbtn')+but('close','Close')
 const intro={...experimentIntros(),
  replay:tr('Review any recorded minute. Choose where to start a comparison or continue the simulation.','രേഖപ്പെടുത്തിയ ഏത് മിനിറ്റും പരിശോധിക്കാം. അവിടെ നിന്ന് താരതമ്യമോ സിമുലേഷനോ തുടങ്ങാം.'),
  compare:tr('A keeps the starting rules. B changes the selected gate and shuttle service. Both start with the same people.','ഒരേ ജനക്കൂട്ടത്തിൽ രണ്ട് ക്രമീകരണങ്ങൾ താരതമ്യം ചെയ്യുന്നു.'),
  optimize:tr('Search a limited set of gate, shuttle and reserve staffing plans. Existing posts stay assigned.','ഗേറ്റ്, ബസ്, അധിക പോലീസ് വിന്യാസങ്ങൾ പരിശോധിക്കുന്നു. നിലവിലെ ജീവനക്കാരെ മാറ്റില്ല.'),
  stress:tr('Run independent trials from minute zero with the current settings. Vary arrivals, rain and incidents across seeds.','തുടക്കം മുതൽ വരവ്, മഴ, തടസ്സങ്ങൾ എന്നിവ മാറ്റി പല പരീക്ഷണങ്ങൾ നടത്തുക.'),
  drill:tr('Compare a simulated disruption with an unchanged route. This exercise cannot establish safe routes or capacities.','ഒരു തടസ്സത്തിന്റെ ഫലം മാതൃകയിൽ മാത്രം പരിശോധിക്കുക. ഇത് സുരക്ഷാ നിർദ്ദേശമല്ല.'),
  forecast:tr('Predict a stop’s occupancy or a reported queue wait. Check model error against keeping the latest value unchanged.','തിരക്കോ കാത്തിരിപ്പോ പ്രവചിച്ച് നിലവിലെ മൂല്യവുമായി പിശക് താരതമ്യം ചെയ്യുക.')
 }
 const pivot=['compare','optimize','drill','causes','sensors','control','editor'].includes(tab)?but('lab-tab-replay',labClock(s.cut)+' · '+tr('Change','മാറ്റുക'),'smallbtn','clock'):''
 modal(tr('Analysis','വിശകലനം'),header+'<div class="labIntro"><p>'+intro[tab]+'</p>'+pivot+'</div>'+
  '<section class="lab" id="labWorkspace"></section><div id="labStatus" role="status"></div><section class="lab" id="labOutput"></section>',footer)
 if(advanced)experimentForm(tab)
 else if(tab==='replay')replayView()
 else if(tab==='forecast')forecastForm()
 else trialForm(tab)
}
function labJob(kind,params={}){
 const cut=study.cut
 return {kind,origin:runTimeline.origin,events:recording.filter(e=>e.t<=cut),cut,expected:runTimeline.frames[cut],...params}
}
function studyBusy(text){
 $('labStatus').innerHTML='<div class="labProgress"><div><strong id="labProgressText">'+text+'</strong><progress id="labProgress"></progress></div>'+but('lab-cancel',tr('Cancel','റദ്ദാക്കുക'),'smallbtn')+'</div>'
 $('labWorkspace').inert=true
 $('labOutput').inert=true
}
function studyReady(){
 $('labStatus').innerHTML=''
 $('labWorkspace').inert=false
 $('labOutput').inert=false
 study.abort=null
}
function performStudy(job,done){
 const s=study
 if(s.abort)return
 pauseStudy()
 $('problem').textContent=''
 studyBusy(tr('Preparing simulation…','ഒരുക്കുന്നു…'))
 s.abort=launchAnalysis(job,p=>{
  if(study!==s)return
  if(p.row)s.partial.push(p.row)
  const bar=$('labProgress')
  bar.max=p.total;bar.value=p.count
  $('labProgressText').textContent=translate(p.stage)+' · '+p.count+' / '+p.total
 },result=>{
  if(study!==s)return
  studyReady()
  try{
   done(result)
   if(study===s&&typeof collectExperiment==='function')collectExperiment(s,job,result)
  }catch(error){
   console.error(error)
   if(study===s)issue(tr('Could not display these results. Try a shorter trial or reopen Analysis.','ഫലങ്ങൾ ലഭ്യമല്ല. വീണ്ടും പരീക്ഷിക്കുക.'))
   else throw error
  }
 },msg=>{if(study===s){studyReady();issue(msg)}})
}
function continueStudy(plan,undo=false){
 const s=study
 const source=undo?previousTimeline:runTimeline
 const cut=undo?source.frames.length-1:s.cut
 const events=source.events.filter(e=>e.t<=cut)
 performStudy({kind:'restore',origin:source.origin,events,cut,expected:source.frames[cut],plan},run=>{
  if(plan)events.push({t:cut,type:'config',config:clone(run.cfg)})
  previousTimeline=runTimeline
  minuteObservers.delete(sim)
  sim=restoreRun(run);cfg=clone(sim.cfg);recording=events
  runTimeline={origin:source.origin,events,frames:source.frames.slice(0,cut+1)}
  minuteObservers.set(sim,captureMinute)
  captureMinute(sim)
  focusTrace=null;frac=0;detail=false;flight=null;current=s.focus
  wasRunning=false;closeModal();outlook.invalidate();invalidate();sideDraw();activeButtons()
  setRun(!sim.ended)
  showToast(tr('Restored ','പുനഃസ്ഥാപിച്ചു ')+labClock(cut))
 })
}
function changeCaption(e){
 if(e.type==='add')return '+'+fmt(e.n)+' · '+names(e.k)
 if(e.type==='hold')return names(e.k)+' · '+(e.until?'Hold':'Release')
 if(e.type==='incident')return incidentTypes[e.event.type]+' · '+incidentLabel(e.event)
 return {end:'Incident ended',config:'Settings changed',weather:'Rain updated'}[e.type]
}
function replayView(){
 const changes=recording.map(e=>but('lab-jump-'+e.t,labClock(e.t)+' · '+changeCaption(e),'smallbtn')).join('')
 $('labWorkspace').innerHTML='<div class="labActions">'+
  but('lab-tab-compare',tr('Compare from here','ഇവിടെ നിന്ന് താരതമ്യം'),'primary','chart')+
  but('lab-continue',tr('Continue from here','ഇവിടെ നിന്ന് തുടരുക'),'','play')+
  (previousTimeline?but('lab-undo',tr('Restore previous run','മുമ്പത്തെ റൺ തിരിച്ചെടുക്കുക')):'')+
  but('lab-saveReplay',tr('Timeline CSV','സമയക്രമം CSV'),'smallbtn')+'</div>'
 displayMaps([runTimeline.frames],study.cut)
 if(!study.max)$('labWorkspace').insertAdjacentHTML('beforeend','<p class="small">'+tr('Advance the simulation to record more minutes for playback.','കൂടുതൽ സമയങ്ങൾ രേഖപ്പെടുത്താൻ സിമുലേഷൻ മുന്നോട്ട് കൊണ്ടുപോകുക.')+'</p>')
 if(changes)$('labOutput').insertAdjacentHTML('beforeend','<details class="labChanges"><summary>'+tr('Recorded changes','രേഖപ്പെടുത്തിയ മാറ്റങ്ങൾ')+' ('+recording.length+')</summary><div class="labActions">'+changes+'</div></details>')
}
function labMapMarkup(i,name){
 return '<article class="labMap"><div class="labMapHead"><b>'+name+'</b><span id="labTime'+i+'"></span></div>'+
  '<canvas id="labCanvas'+i+'" aria-label="'+name+' · '+tr('Simulated queues','സിമുലേഷൻ ക്യൂ')+'"></canvas>'+
  '<div id="labStats'+i+'"></div></article>'
}
function rankQueues(row,selected){
 const places=ids.map(k=>{
  const i=frameIndex[k]
  return {k,waiting:row.values[i+1],stopped:row.values[i+3]}
 }).filter(x=>x.waiting+x.stopped>0)
 places.sort((a,b)=>b.waiting+b.stopped-a.waiting-a.stopped)
 const top=places.slice(0,5),high=top[0]
 if(!high)return '<p>'+tr('Nobody is waiting at this minute.','ഈ മിനിറ്റിൽ ആരും കാത്തിരിക്കുന്നില്ല.')+'</p>'
 return top.map(({k,waiting,stopped})=>{
  const percent=100*(waiting+stopped)/(high.waiting+high.stopped)
  return '<button class="labRank" data-do="lab-inspect-'+k+'" aria-pressed="'+(selected===k)+'">'+
   '<span>'+translate(names(k))+'</span><b>'+fmt(waiting+stopped)+'</b>'+
   '<i style="width:'+percent+'%"></i></button>'
 }).join('')
}
function displayMaps(maps,position,summary=''){
 const s=study,dual=maps.length===2
 s.maps=maps;s.max=Math.max(...maps.map(a=>a.length))-1
 s.position=Math.min(s.max,position)
 const rows=maps.map(a=>a.map(x=>x.queue))
 const names=dual?['A · '+tr('Unchanged','മാറ്റമില്ല'),s.tab==='drill'?'B · '+tr('Exercise','പരിശീലനം'):'B · '+tr('Modified','മാറ്റിയത്')]:[tr('Recorded route','രേഖപ്പെടുത്തിയ വഴി')]
 const currentFrame=maps[0][0]
 const timeInput=dual?'':'<input id="labTimeInput" type="time" step="60" aria-label="Go to time in current simulated day">'
 const days=1+Math.floor((sim.cfg.start+s.max)/1440)
 const dayInput=!dual&&days>1?labPick('labDay','',Object.fromEntries(Array.from({length:days},(_,i)=>[i,'Day '+(i+1)])),0):''
 const toolbar='<div class="labToolbar"><div class="labActions">'+
  labPick('labFocus',tr('Inspect','പരിശോധിക്കുക'),labPlaces(),s.focus)+labPick('labZoom',tr('View','കാഴ്ച'),{all:'Full route',climb:'Ascent',place:tr('At stop','സ്ഥലത്ത്')},s.zoom)+'</div>'+studyLegend()+'</div>'
 const controller='<div class="labController"><div class="labActions">'+
  '<button id="labPlay" data-do="lab-play">'+ic('play',16)+tr('Play','തുടങ്ങുക')+'</button>'+
  but('lab-prev','−1 min','smallbtn')+but('lab-next','+1 min','smallbtn')+
  labPick('labRate','',{1:'1 min/s',5:'5 min/s',15:'15 min/s',30:'30 min/s'},5)+dayInput+timeInput+
  (dual?'<span id="labDifference"></span>':'')+'<strong id="labTimeRead"></strong></div>'+
  '<div class="labChartTop"><span>'+tr('Waiting across the route','ആകെ കാത്തിരിപ്പ്')+' · '+(dual?'<em>A</em> / <em>B</em> · ':'')+
  tr('Peak ','പരമാവധി ')+fmt(Math.max(...rows.map(a=>Math.max(...a))))+'</span><span>'+labClock(currentFrame.t)+' — '+labClock(currentFrame.t+s.max)+'</span></div>'+
  studyGraph(rows,'Waiting across the route',s.position)+
  '<input id="labRange" type="range" aria-label="Playback minute" min="0" max="'+s.max+'" step="1" value="'+s.position+'"></div>'
 const ranks=dual?'':'<div class="labRanks"><h3>'+tr('Longest queues','വലിയ ക്യൂകൾ')+'</h3><small>'+
  tr('Waiting here and stopped on the way out.','ഇവിടെ കാത്തിരിക്കുന്നവരും യാത്രയിൽ തടഞ്ഞുനിർത്തിയവരും.')+'</small><div id="labRanks"></div></div>'
 $('labOutput').innerHTML=toolbar+'<div class="'+(dual?'labPair':'labReplayGrid')+'"><div class="labMaps '+(dual?'labDual':'')+'">'+names.map((name,i)=>labMapMarkup(i,name)).join('')+'</div>'+ranks+
  '<div class="labCaption">'+tr('Labels show people waiting. Select a map marker or use Inspect. Colours show occupancy against simulated holding limits.','ലേബലുകളിൽ കാത്തിരിക്കുന്നവരുടെ എണ്ണം. നിറം മാതൃകയിലെ സ്ഥലപരിധിയുമായി താരതമ്യം കാണിക്കുന്നു.')+'</div>'+
  controller+'</div>'+summary
 $('labRate').setAttribute('aria-label','Replay speed')
 $('labRange').oninput=e=>seekStudy(+e.target.value)
 $('labFocus').onchange=e=>{s.focus=e.target.value;paintStudyFrame()}
 $('labZoom').onchange=e=>{s.zoom=e.target.value;paintStudyFrame()}
 $('labRate').onchange=()=>{if(s.play){pauseStudy();playStudy()}}
 if(!dual){
  const jump=()=>{
   const minutes=$('labTimeInput').valueAsNumber/60000
   if(Number.isFinite(minutes))seekStudy(clamp(Math.round(minutes)+Number($('labDay')?.value||0)*1440-sim.cfg.start,0,s.max))
  }
  $('labTimeInput').onchange=jump
  if(days>1){$('labDay').onchange=jump;$('labDay').setAttribute('aria-label','Simulation day')}
 }
 s.resize=new ResizeObserver(()=>{if(study===s&&s.maps)paintStudyFrame()})
 s.resize.observe($('labCanvas0'))
 paintStudyFrame()
}
function seekStudy(position){
 pauseStudy()
 study.position=clamp(position,0,study.max)
 paintStudyFrame()
}
function playStudy(){
 const s=study
 if(s.play)return pauseStudy()
 if(!s.max)return
 if(s.position===s.max)s.position=0
 $('labPlay').innerHTML=ic('pause',16)+tr('Pause','പോസ്')
 paintStudyFrame()
 s.play=setInterval(()=>{
  s.position++
  paintStudyFrame()
  if(s.position>=s.max)pauseStudy()
 },1000/Number($('labRate').value))
}
function paintStudyFrame(){
 const s=study
 if(!s?.maps)return
 const index=s.position,dual=s.maps.length>1
 if(!dual){
  s.cut=index
  $('labTimeInput').value=clockFmt(sim.cfg.start+index)
  if($('labDay'))$('labDay').value=String(Math.floor((sim.cfg.start+index)/1440))
  $('labWorkspace').querySelector('[data-do="lab-continue"]').disabled=index===sim.t
  $('labRanks').innerHTML=rankQueues(s.maps[0][index],s.focus)
 }else{
  const [a,b]=s.maps.map(frames=>frames[Math.min(index,frames.length-1)].queue)
  $('labDifference').textContent=tr('Waiting · B − A ','കാത്തിരിപ്പ് · B − A ')+labDelta(b-a)
 }
 $('labRange').value=index
 $('labPlay').disabled=!s.max
 $('labTimeRead').textContent=dual?'+'+index+' min':labClock(index)
 $('labCursor').setAttribute('transform','translate('+800*index/Math.max(1,s.max)+' 0)')
 for(const [i,frames] of s.maps.entries()){
  const row=frames[Math.min(index,frames.length-1)]
  const base=frameIndex[s.focus],here=row.values[base],waiting=row.values[base+1],cap=row.values[base+4]
  $('labTime'+i).textContent=labClock(row.t)+(index>=frames.length?' · '+tr('Ended','അവസാനിച്ചു'):'')
  studyRoute($('labCanvas'+i),row,s.focus,s.zoom,i&&s.tab==='editor'?s.job.layout:null)
  $('labStats'+i).innerHTML=labMetrics([
   [tr('Waiting','കാത്തിരിപ്പ്'),fmt(row.queue),tr('Whole route','എല്ലായിടത്തും')],
   [names(s.focus),fmt(waiting),tr('Waiting here','ഇവിടെ കാത്തിരിപ്പ്')],
   [tr('Occupancy','തിരക്ക്'),Math.round(100*here/cap)+'%',fmt(here)+' / '+fmt(cap)],
   [row.sheltered?tr('In refuge','കേന്ദ്രത്തിൽ'):tr('Darshan done','ദർശനം പൂർത്തിയായി'),fmt(row.sheltered||row.seen),
    tr('Departed ','മടങ്ങിയത് ')+fmt(row.done)]])
 }
}
function exportStudy(replay=false){
 const s=study
 const cell=x=>'"'+String(x).replaceAll('"','""')+'"'
 const lines=[]
 const emit=row=>lines.push(row.map(cell).join(','))
 if(replay||s.maps){
  emit(['scenario','minute','clock_ist','waiting','in_transit','darshan_total','departed_total','sheltered','delay_since_start','stop','present','queue','in_transit_from_stop','stopped_from_stop','limit'])
  const maps=replay?[runTimeline.frames]:s.maps
  for(const [i,frames] of maps.entries()){
   for(const f of frames){
    for(const k of ids){
     const start=frameIndex[k]
     emit([replay?'Replay':i?'B':'A',f.t,labClock(f.t),f.queue,f.transit,f.seen,f.done,f.sheltered,
      f.delay-frames[0].delay,names(k),...f.values.subarray(start,start+5)])
    }
   }
  }
 }else if(s.exportRows)s.exportRows.forEach(emit)
 if(lines.length)saveFile('sabarimala-'+s.tab+'.csv',lines.join('\r\n')+'\r\n','text/csv')
}
function analysisAction(action){
 if(!study)return
 const s=study
 if(action.startsWith('exp-'))return experimentAction(action.slice(4))
 if(action.startsWith('tab-')&&(Object.hasOwn(labTabs,action.slice(4))||Object.hasOwn(experimentTabs,action.slice(4))))return showStudy(action.slice(4))
 if(action.startsWith('jump-'))return seekStudy(+action.slice(5))
 if(action.startsWith('inspect-')&&ids.includes(action.slice(8))){
  pauseStudy()
  s.focus=action.slice(8)
  $('labFocus').value=s.focus
  if(s.zoom==='climb')$('labZoom').value=s.zoom='place'
  return paintStudyFrame()
 }
 if(action.startsWith('plan-')){
  const plan=s.result[+action.slice(5)].plan
  showStudy('compare')
  s.override=plan
  trialForm('compare');runStudyTrial()
  return
 }
 if(action.startsWith('stressReplay-'))return previewStress(+action.slice(13))
 switch(action){
  case 'continue':return continueStudy(null)
  case 'branch':return continueStudy(s.job.plan)
  case 'undo':return continueStudy(null,true)
  case 'prev':return seekStudy(s.position-1)
  case 'next':return seekStudy(s.position+1)
  case 'play':return playStudy()
  case 'saveReplay':return exportStudy(true)
  case 'export':return exportStudy()
  case 'strategies':stopAnalysis();return strategyPanel()
  case 'classic':stopAnalysis();return compare()
  case 'cancel':
   s.abort?.();studyReady()
   if(s.tab==='verify'&&s.partial.length&&!s.result){
    experimentResults(s.partial)
    collectExperiment(s,s.job,s.partial)
   }else if(s.tab==='stress'&&s.partial.length&&!s.result)stressResults(s.partial)
   else issue(tr('Cancelled. The simulation is unchanged.','റദ്ദാക്കി. സിമുലേഷൻ മാറ്റിയിട്ടില്ല.'))
 }
}
