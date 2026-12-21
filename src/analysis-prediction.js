// Read the dashboard's own five-column CSV. Do not render file contents.
// Future stamps, duplicate minutes and unrecognised stops are never training rows.
function readWaitCSV(text,now=Date.now()){
 const lines=text.replace(/^\ufeff/,'').trim().split(/\r?\n/)
 if(lines.shift()!=='checkpoint,report_time_ist,wait_minutes,level,flow')throw Error('Use a queue history CSV from All readings.')
 const records=Object.fromEntries(routeKeys.map(k=>[k,new Map()]))
 for(const line of lines){
  if(!line.trim())continue
  const [name,stamp,minutes,level,flow,...extra]=line.split(',')
  const k=routeKeys.find(id=>liveStops[id]===name),date=Date.parse(stamp)
  if(!k||extra.length||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+05:30$/.test(stamp)||
     !Number.isFinite(date)||date>now||new Date(date+istOffset).toISOString().slice(0,19)!==stamp.slice(0,19)||
     !/^\d{1,4}$/.test(minutes)||+minutes>1440||!liveLevels.includes(level)||!liveFlows.includes(flow))
   throw Error('Invalid queue history row. Check the date, time and wait.')
  records[k].set(Math.floor((date+istOffset)/minuteMs),Number(minutes))
 }
 return Object.fromEntries(routeKeys.map(k=>[k,[...records[k]].sort((a,b)=>a[0]-b[0])]))
}
function forecastForm(){
 const s=study
 $('labWorkspace').innerHTML='<form id="labForm"><div class="labFields">'+
  labPick('labSource',tr('Learn from','ഉറവിടം'),{simulation:tr('Simulation history','സിമുലേഷൻ ചരിത്രം'),observed:tr('District queue reports','ജില്ലാ ക്യൂ റിപ്പോർട്ടുകൾ'),file:tr('Queue history CSV','ക്യൂ ചരിത്രം CSV')},'simulation')+
  labPick('labTarget',tr('Stop','സ്ഥലം'),labPlaces(),s.focus)+
  labPick('labHorizon',tr('Predict ahead','പ്രവചനം'),{15:'15 min',30:'30 min',60:'60 min'},15)+
  '<label id="labUpload" hidden>'+tr('Queue history file','ക്യൂ ചരിത്ര ഫയൽ')+'<input type="file" id="labFile" accept=".csv,text/csv"></label></div>'+
  '<div class="labRun"><small id="labHint"></small><button class="primary" type="submit">'+ic('chart')+tr('Train & predict','പരിശീലിച്ച് പ്രവചിക്കുക')+'</button></div></form>'
 function change(){
  const source=$('labSource').value
  const model=source==='simulation'
  $('labUpload').hidden=source!=='file'
  $('labFile').required=source==='file'
  $('labTarget').innerHTML=selectHTML(model?labPlaces():liveStops,model?s.focus:liveStops[s.focus]?s.focus:'temple')
  $('labHint').textContent=model?labClock(s.cut)+' · '+tr('Predict occupancy from the selected replay minute. Short runs use four simulated reference days with published demand totals.','തിരഞ്ഞെടുത്ത സമയം മുതൽ തിരക്ക് പ്രവചിക്കുന്നു. ചരിത്രം കുറവാണെങ്കിൽ നാല് ദിവസത്തെ ആകെ കണക്കുകളോടെ മാതൃകകൾ ഉപയോഗിക്കും.'):
   source==='file'?tr('Use the CSV downloaded from Live → All readings. The file stays in your browser.','ലൈവ് → വിവരങ്ങൾ എന്നതിൽ നിന്നുള്ള CSV ഉപയോഗിക്കുക.'):
   tr('Request the last 24 hours of dated waits. Excludes estimates, missing reports and undated summaries.','അവസാന 24 മണിക്കൂറിലെ സമയമുള്ള റിപ്പോർട്ടുകൾ മാത്രം ഉപയോഗിക്കും.')
 }
 change()
 $('labSource').onchange=change
 $('labForm').oninput=()=>{if(s.result)clearStudyOutput()}
 $('labForm').onsubmit=e=>{e.preventDefault();predictStudy()}
}
async function predictStudy(){
 const s=study
 if(s.abort||!$('labForm').reportValidity())return
 clearStudyOutput()
 const source=$('labSource').value,k=$('labTarget').value,horizon=labInteger('labHorizon')
 let points
 if(source==='simulation'){
  points=runTimeline.frames.slice(0,s.cut+1).map(row=>[row.t,row.values[frameIndex[k]]])
 }else{
  const req=new AbortController()
  const cancel=()=>req.abort()
  s.abort=cancel
  studyBusy(tr('Reading wait history…','ക്യൂ ചരിത്രം പരിശോധിക്കുന്നു…'))
  const timeout=setTimeout(()=>req.abort(),localDistrict?45000:12000)
  try{
   if(source==='file'){
    const file=$('labFile').files[0]
    if(!file||file.size>3000000)throw Error('Choose a queue history file under 3 MB.')
    points=readWaitCSV(await file.text())[k]
   }else{
    const history=readObservations(await districtJSON('history.json',req))
    const byTime=new Map()
    for(const [wait,time] of seriesFor(history,k)){
     if(Date.parse(time)<=Date.now())byTime.set(Math.floor((Date.parse(time)+istOffset)/minuteMs),wait)
    }
    points=[...byTime].sort((a,b)=>a[0]-b[0])
   }
   if(study!==s||s.abort!==cancel)return
   if(req.signal.aborted)throw Error('Timed out reading history.')
   studyReady()
  }catch(e){
   if(study===s&&s.abort===cancel){
    studyReady()
    issue(source==='file'?e.message:tr('District history is unavailable. Try an exported CSV or Simulation history.','ജില്ലാ ചരിത്രം ലഭ്യമല്ല. CSV അല്ലെങ്കിൽ സിമുലേഷൻ ചരിത്രം ഉപയോഗിക്കുക.'))
   }
   return
  }finally{clearTimeout(timeout)}
 }
 s.job={kind:'forecast',source:source==='simulation'?'simulation':'observed',k,points,horizon,
  offset:source==='simulation'?sim.cfg.start:0,config:labConfigAt(s.cut),counts:dailyCounts.map(d=>d.count)}
 performStudy(s.job,forecastResults)
}
function forecastResults(model){
 const s=study,observed=model.basis==='observed',generated=model.basis==='reference'
 s.result=model
 const k=s.job.k
 const date=t=>observed?new Date(t*minuteMs).toISOString().slice(0,16).replace('T',' ')+' IST':labClock(t)
 const [time,value]=model.latest,end=time+model.horizon
 const past=observed&&time*minuteMs-istOffset+reportExpiry*minuteMs<=Date.now()
 const historic=past||observed&&end*minuteMs-istOffset<=Date.now()
 const unit=observed?tr('min','മി.'):tr('people','ആളുകൾ')
 const title=observed?reportName(k)+(k==='nil'?tr(' · spot booking',' · സ്പോട്ട് ബുക്കിങ്'):''):names(k)
 const rows=labMetrics([
  [tr('Last value','അവസാന മൂല്യം'),fmt(value)+' '+unit,date(time)],
  [tr('Model estimate','മാതൃകയുടെ പ്രവചനം'),fmt(model.estimate)+' '+unit,date(end)],
  [tr('Model error','മാതൃകാ പിശക്'),num(model.mae)+' '+unit, tr('Mean absolute error','ശരാശരി പിശക്')],
  [tr('Unchanged forecast error','മാറ്റമില്ലാത്ത പ്രവചന പിശക്'),num(model.baseline)+' '+unit,tr('Mean absolute error','ശരാശരി പിശക്')]])
 const valid=model.mae<model.baseline
 let why=valid?tr('The model had lower error than repeating the last value.','മാതൃകയുടെ പിശക് കുറവായിരുന്നു.'):
  tr('The model did not beat the unchanged forecast. Treat its estimate with caution.','നിലവിലെ മൂല്യം തുടരുന്നതിനെക്കാൾ മെച്ചമില്ല.')
 if(historic)why=tr('Historical estimate only. The last observation or prediction window has expired.','ചരിത്ര കണക്ക് മാത്രം. പുതിയ വിവരമല്ല.')+' '+why
 const explain=generated?tr('Short run. Training used three simulated demand days and testing used a separate fourth day. Only the daily totals came from government bulletins.','ചെറിയ റൺ. മൂന്ന് മാതൃകാ ദിവസങ്ങളിൽ പരിശീലിപ്പിച്ച് നാലാമത്തെ ദിവസം പരിശോധിച്ചു. ആകെ വരവ് മാത്രം സർക്കാർ കണക്കാണ്.'):
  observed?tr('Only timestamped district reports were used. Each target uses the closest reading within five minutes of the requested lead.','സമയമുള്ള ജില്ലാ റിപ്പോർട്ടുകൾ മാത്രം ഉപയോഗിച്ചു.'):
  tr('Uses this run’s simulated stop occupancy. No measured crowd counts are included.','ഈ സിമുലേഷനിലെ ആളുകളുടെ എണ്ണം മാത്രം ഉപയോഗിച്ചു.')
 const series=model.points.map(p=>p[1])
 $('labOutput').innerHTML='<div class="labSummary"><h3>'+title+' · '+(observed?tr('Reported wait','കാത്തിരിപ്പ്'):tr('Simulated occupancy','സിമുലേഷനിലെ തിരക്ക്'))+'</h3>'+rows+
  note(why,valid&&!historic?'':'caution')+
  (series.length>1?'<div class="labChartTop"><span>'+date(model.points[0][0])+'</span><span>'+tr('Recent samples','സമീപകാല കണക്കുകൾ')+' · '+series.length+'</span><span>'+date(time)+'</span></div>'+studyGraph([series],'Recent samples in observation order'):'')+
  '<p>'+explain+'</p><p class="small">'+tr('Nearest-neighbour regression uses the current value, recent changes and time of day. Training pairs','സമീപ മൂല്യങ്ങൾ, മാറ്റം, സമയം ഉപയോഗിച്ച് പരിശീലിപ്പിക്കുന്നു. പരിശീലന ജോഡികൾ')+' · '+fmt(model.training)+
  ' · '+tr('Test pairs','പരിശോധന ജോഡികൾ')+' · '+fmt(model.validation)+' · '+tr('90th percentile absolute error','90 ശതമാനനിലയിലെ പിശക്')+' · '+num(model.error)+' '+unit+'. '+
  tr('The final estimate refits on all available pairs. For simulation experiments only.','ലഭ്യമായ എല്ലാ ജോഡികളും ഉപയോഗിച്ചാണ് അവസാനം പരിശീലിപ്പിച്ചത്. പരീക്ഷണത്തിന് മാത്രം.')+'</p>'+
  but('lab-export',tr('Forecast CSV','പ്രവചനം CSV'),'smallbtn')+'</div>'
 s.exportRows=[['stop','source','last_time','last_value','forecast_time','estimate','unit','mean_absolute_error','unchanged_error','p90_error','training_pairs','test_pairs'],
  [title,model.basis,date(time),value,date(end),num(model.estimate),unit,num(model.mae),num(model.baseline),num(model.error),model.training,model.validation]]
}
