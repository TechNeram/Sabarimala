// Experiment settings, designs and summaries stay in this browser tab.
// No network request is made on entering Analysis.
const experimentTabs={causes:'Queue causes',sensors:'Sensors',control:'Regulation',editor:'Map editor',verify:'Safety checks',validation:'Validation',reports:'Reports'}
const trialSettings={sensors:{...sensorDefaults},policy:{...policyDefaults},layout:emptyLayout(),undo:[],reports:[]}
function experimentIntros(){
 return {
  causes:tr('Trace waiting back to its cause. Repeat the same run with one change to see where the delay goes.','ക്യൂവിന്റെ കാരണവും ഒരു മാറ്റത്തിന്റെ ഫലവും പരിശോധിക്കുക.'),
  sensors:tr('Compare virtual CCTV occupancy and entry counters with the simulated crowd. Introduce counting errors, delay and lost readings.','ക്യാമറയുടെയും കൗണ്ടറിന്റെയും പിശകും കാലതാമസവും മാതൃകയിൽ പരീക്ഷിക്കുക.'),
  control:tr('Compare normal releases with gates that respond to projected downstream occupancy. Only delivered sensor readings inform the controller.','സെൻസർ വിവരങ്ങൾ ഉപയോഗിച്ച് ഗേറ്റ് നിയന്ത്രണം പരീക്ഷിക്കുക.'),
  editor:tr('Draw walking paths, place gates and change holding areas. Compare the proposal with the existing route.','പുതിയ പാതകളും ഗേറ്റുകളും കാത്തിരിപ്പ് സ്ഥലങ്ങളും പരീക്ഷിക്കുക.'),
  verify:tr('Look for sustained queue or density violations in a bounded set of simulations. The limits are experimental inputs.','തിരഞ്ഞെടുത്ത സാഹചര്യങ്ങളിൽ ക്യൂവും ജനസാന്ദ്രതയും പരിധി കടക്കുന്നുണ്ടോ എന്ന് പരിശോധിക്കുക.'),
  validation:tr('Compare dated district waits with a replay from minute zero. Reports are used only for scoring.','ജില്ലാ റിപ്പോർട്ടിലെ കാത്തിരിപ്പ് സിമുലേഷനുമായി താരതമ്യം ചെയ്യുക.'),
  reports:tr('Select completed experiments for a printable report with charts, comparisons and findings.','ഗ്രാഫുകളും താരതമ്യവും ഉള്ള റിപ്പോർട്ടിന് പരീക്ഷണങ്ങൾ തിരഞ്ഞെടുക്കുക.')
 }
}
const expField=id=>$('exp'+id)
const expNumber=id=>Number(expField(id).value)
const expValue=id=>expField(id).value
const expSmall=(action,label)=>but('lab-exp-'+action,label,'smallbtn')
const expStop=(k=study.focus)=>labPick('expStop',tr('Stop','സ്ഥലം'),labPlaces(),k)
function expSensorFields(){
 const d=trialSettings.sensors
 return labNumber('expInterval',tr('Sample every · min','ഇടവേള · മിനിറ്റ്'),d.interval,1,30)+
  labNumber('expDelay',tr('Latency · min','താമസം · മിനിറ്റ്'),d.delay,0,60)+
  labNumber('expError',tr('Count error ± %','പിശക് ± %'),d.error,0,100)+
  labNumber('expLoss',tr('Packet loss %','നഷ്ടം %'),d.loss,0,100)+
  labNumber('expSeed',tr('Sensor seed','സീഡ്'),d.seed,1,99999)
}
function runButton(title,hint){
 return '<div class="labRun"><small>'+hint+'</small><button type="submit" class="primary">'+ic('play',16)+title+'</button></div>'
}
function experimentForm(tab){
 const s=study
 if(tab==='editor')return editorForm()
 if(tab==='reports')return reportForm()
 let fields='',hint='',title='',extras=''
 if(tab==='causes'){
  fields=expStop()+labHorizon(60)
  hint=tr('Includes service queues and stopped travellers leaving the selected stop.','ഇവിടെ കാത്തിരിക്കുന്നവരെയും വഴിയിൽ നിൽക്കുന്നവരെയും ഉൾപ്പെടുത്തുന്നു.')
  title=tr('Find causes','കാരണം കണ്ടെത്തുക')
 }else if(tab==='sensors'){
  fields=expStop()+labHorizon(60)+expSensorFields()
  hint=tr('A sample contains occupancy and counts since the preceding sample. Camera and counter values have independent bounded errors.','ക്യാമറയുടെയും കൗണ്ടറിന്റെയും കണക്കുകളിൽ വ്യത്യസ്ത പിശകുകൾ പരീക്ഷിക്കുന്നു.')
  title=tr('Test sensors','സെൻസർ പരീക്ഷിക്കുക')
 }else if(tab==='control'){
  const p=trialSettings.policy
  const eligible=ids.filter(k=>loc[k][2])
  const gate=eligible.includes(s.focus)?s.focus:'hall'
  fields=labPick('expScope',tr('Control','നിയന്ത്രണം'),{all:'All gates',one:'Selected gate'},p.gate==='all'?'all':'one')+
   labPick('expStop',tr('Inspect gate','ഗേറ്റ്'),labPlaces(eligible),gate)+labHorizon(60)+
   labNumber('expTarget',tr('Trigger at %','പരിധി %'),p.target,15,150)+
   labNumber('expLead',tr('Look ahead · min','മുന്നിൽ · മിനിറ്റ്'),p.lead,0,60)+
   labNumber('expCut',tr('Reduce flow %','കുറയ്ക്കുക %'),p.reduce,1,100)
  extras='<details class="expDetails"><summary>'+tr('Virtual sensor settings','സെൻസർ ക്രമീകരണം')+'</summary><div class="labFields">'+expSensorFields()+'</div></details>'
  hint=tr('Projects occupancy from the last camera count and net entry rate. Restrictions lift below the trigger minus 10 percentage points or when data expires. Existing closures remain in force.',
   'അവസാന കണക്കും വരവിലെ മാറ്റവും ഉപയോഗിക്കുന്നു. ഡാറ്റ പഴകിയാൽ ആദ്യ ക്രമീകരണം തിരിച്ചു വരും.')
  title=tr('Compare controls','താരതമ്യം ചെയ്യുക')
 }else if(tab==='verify'){
  const canEdit=hasDesign(),from=s.verifyFrom
  s.verifyFrom=null
  fields=labPick('expWhere',tr('Check','പരിശോധന'),{all:'Full route',...labPlaces()},'all')+
   labNumber('expQueue',tr('Queue · people','ക്യൂ · ആളുകൾ'),3000,0,500000)+
   '<label>'+tr('Density · people/m²','സാന്ദ്രത · ആളുകൾ/m²')+'<input id="expDensity" type="number" required min="0" max="500000" step="0.01" value="2"></label>'+
   labNumber('expDuration',tr('In a row · min','തുടർച്ച · മിനിറ്റ്'),5,1,360)+labHorizon(60)+
   labPick('expCount',tr('Runs','റണ്ണുകൾ'),{1:'1 · Base only',20:20,50:50,100:100,200:200,500:500},20)+
   labPick('expPolicy',tr('Gates','ഗേറ്റുകൾ'),{base:'Original rules',control:'Adaptive rules'},from==='control'?'control':'base')+
   labPick('expDesign',tr('Layout','ഭൂപടം'),canEdit?{base:'Original route',edited:'Edited route'}:{base:'Original route'},from==='editor'&&canEdit?'edited':'base')+
   labNumber('expVariation',tr('Arrivals ± %','വരവ് ± %'),25,0,100)+labNumber('expRain',tr('Max rain · mm/h','മഴ · mm/h'),24,0,150)+
   labNumber('expChance',tr('Incident chance %','തടസ്സ സാധ്യത %'),40,0,100)+labNumber('expSeed',tr('Trial seed','സീഡ്'),sim.cfg.seed,1,99999)
  const p=trialSettings.policy,o=trialSettings.sensors
  hint=tr('Run 1 starts from the current settings at minute zero. Further trials vary arrivals, rain, disruption and sensor noise. Adaptive settings',
   'ആദ്യ റണ്ണിൽ നിലവിലെ ക്രമീകരണം. തുടർന്ന് തിരക്കും മഴയും മാറും. ഗേറ്റ് ക്രമീകരണം')+
   ' · '+(p.gate==='all'?tr('All gates','എല്ലാ ഗേറ്റുകളും'):names(p.gate))+' · '+p.target+'% / −'+p.reduce+'% · ±'+o.error+'% · '+o.delay+' min.'
  title=tr('Check limits','പരിശോധിക്കുക')
 }else if(tab==='validation'){
  fields=labPick('expSource',tr('Readings','വിവരങ്ങൾ'),{district:'District · 24 hours',file:'Queue history CSV'},'district')+
   labPick('expWhere',tr('Checkpoint','സ്ഥലം'),{all:'All checkpoints',...liveStops},'all')+
   '<label>'+tr('Start date · IST','തീയതി · IST')+'<input id="expDate" type="date" aria-label="Start date in IST, blank for automatic selection"></label>'+
   labPick('expMaxWait',tr('Follow queue for','പരിശോധനാ സമയം'),{60:'1 hour',180:'3 hours',360:'6 hours',720:'12 hours'},180)+
   '<label id="expUpload" hidden>'+tr('History CSV','ചരിത്രം CSV')+'<input id="expFile" type="file" accept=".csv,text/csv"></label>'
  hint=tr('The 24-hour window begins at ','24 മണിക്കൂർ ആരംഭം ')+clockFmt(runTimeline.origin.start)+' IST. '+
   tr('Leave the date blank to use the window with the most reports. Files from Live → All readings stay on this device.',
    'തീയതി ഒഴിവാക്കിയാൽ ഏറ്റവും കൂടുതൽ റിപ്പോർട്ടുകളുള്ള ദിവസം തിരഞ്ഞെടുക്കും. ലൈവ് വിഭാഗത്തിലെ CSV ഉപയോഗിക്കാം.')
  title=tr('Compare waits','കാത്തിരിപ്പ് താരതമ്യം')
 }
 $('labWorkspace').innerHTML='<form id="labForm"><div class="labFields">'+fields+'</div>'+extras+runButton(title,hint)+'</form>'
 if(tab==='validation')expField('Source').onchange=()=>{
  const useFile=expValue('Source')==='file'
  expField('Upload').hidden=!useFile;expField('File').required=useFile
 }
 if(tab==='control')$('labForm').addEventListener('invalid',e=>{
  const box=e.target.closest('details')
  if(box)box.open=true
 },true)
 $('labForm').oninput=()=>{if(s.result)clearStudyOutput()}
 $('labForm').onsubmit=e=>{e.preventDefault();startExperiment()}
}
function sensorInputs(){
 return {interval:expNumber('Interval'),delay:expNumber('Delay'),error:expNumber('Error'),loss:expNumber('Loss'),seed:expNumber('Seed')}
}
function startExperiment(){
 const s=study,tab=s.tab
 if(s.abort||!$('labForm').reportValidity())return
 clearStudyOutput()
 if(tab==='validation')return startValidation()
 const minutes=labInteger('labMinutes')
 if(tab!=='verify'&&s.cut+minutes>10080)return issue('Choose an earlier replay minute for this duration.')
 if(tab==='verify'){
  if(expNumber('Duration')>minutes)return issue('The consecutive minutes cannot exceed the run length.')
  s.job={kind:'verify',config:clone(sim.cfg),minutes,seed:expNumber('Seed'),variation:expNumber('Variation'),
   count:expNumber('Count'),chance:expNumber('Chance'),rain:expNumber('Rain'),
   limits:{scope:expValue('Where'),queue:expNumber('Queue'),density:expNumber('Density'),duration:expNumber('Duration')},
   policy:expValue('Policy')==='control'?clone(trialSettings.policy):null,sensors:clone(trialSettings.sensors),
   layout:expValue('Design')==='edited'?clone(trialSettings.layout):null}
 }else{
  const k=tab==='editor'?s.focus:expValue('Stop')
  s.focus=k
  const args={k,minutes}
  if(tab==='sensors'||tab==='control')args.sensors=trialSettings.sensors=sensorInputs()
  if(tab==='control')args.policy=trialSettings.policy={gate:expValue('Scope')==='one'?k:'all',target:expNumber('Target'),lead:expNumber('Lead'),reduce:expNumber('Cut')}
  if(tab==='editor'){
   if(!hasDesign())return issue(tr('Add a path, gate or holding area first.','ആദ്യം മാറ്റങ്ങൾ ചേർക്കുക.'))
   args.layout=clone(trialSettings.layout)
  }
  s.job=labJob(tab,args)
 }
 performStudy(s.job,experimentResults)
}
function matchReports(series,scope,date,start){
 const groups=new Map()
 for(const k of routeKeys){
  if(scope!=='all'&&scope!==k)continue
  for(const [time,observed] of series[k]||[]){
   const day=Math.floor((time-start)/1440)
   const key=new Date(day*86400000).toISOString().slice(0,10)
   if(date&&key!==date)continue
   if(!groups.has(key))groups.set(key,[])
   groups.get(key).push({k,time,observed,minute:time-day*1440-start})
  }
 }
 const best=[...groups].sort((a,b)=>b[1].length-a[1].length||b[0].localeCompare(a[0]))[0]
 if(!best)throw Error('No dated waits match this selection. Try another day, all checkpoints or an exported CSV.')
 return {date:best[0],rows:best[1]}
}
async function startValidation(){
 const s=study,source=expValue('Source'),scope=expValue('Where'),date=expValue('Date')
 const req=new AbortController(),cancel=()=>req.abort()
 s.abort=cancel
 studyBusy(tr('Reading wait history…','വിവരങ്ങൾ വായിക്കുന്നു…'))
 const timeout=setTimeout(cancel,localDistrict?45000:13000)
 try{
  let series
  if(source==='file'){
   const file=expField('File').files[0]
   if(!file||file.size>3000000)throw Error('Choose a CSV from All readings up to 3 MB.')
   series=readWaitCSV(await file.text())
  }else{
   const history=readObservations(await districtJSON('history.json',req))
   series=Object.fromEntries(routeKeys.map(k=>{
    const times=new Map()
    for(const [value,time] of seriesFor(history,k))if(Date.parse(time)<=Date.now())times.set(Math.floor((Date.parse(time)+istOffset)/minuteMs),value)
    return [k,[...times]]
   }))
  }
  if(study!==s||s.abort!==cancel)return
  if(req.signal.aborted)throw Error('The request timed out.')
  const matches=matchReports(series,scope,date,runTimeline.origin.start)
  studyReady()
  s.job={kind:'validation',origin:runTimeline.origin,events:recording,source,...matches,maxWait:expNumber('MaxWait')}
  performStudy(s.job,experimentResults)
 }catch(error){
  if(study!==s||s.abort!==cancel)return
  studyReady()
  issue(source==='file'||error.message.startsWith('No dated')?error.message:'District history is unavailable. Import an exported queue history CSV.')
 }finally{clearTimeout(timeout)}
}
function experimentAction(action){
 if(action==='verify'){study.verifyFrom=study.tab;return showStudy('verify')}
 if(action==='csv')return exportExperimentRows()
 if(action.startsWith('witness-'))return reviewViolation(expNumber('Review'))
 if(action.startsWith('map-'))return editorAction(action.slice(4))
 if(action.startsWith('report-'))return reportAction(action.slice(7))
}
