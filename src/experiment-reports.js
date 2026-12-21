// A report contains measurements and charts, never file contents or page
// scripts. Only the most recent 20 completed experiments are retained.
function reportPlot(chart){
 if(!chart?.lines?.[0]?.length)return ''
 const palette=['#08715b','#ba5518']
 const n=Math.max(...chart.lines.map(line=>line.length))
 let high=1
 for(const series of chart.lines)for(const v of series)if(Number.isFinite(v))high=Math.max(high,v)
 const legend=chart.labels.map((name,i)=>'<span style="color:'+palette[i]+'">● '+expText(name)+'</span>').join('')
 const lines=chart.lines.map((series,i)=>{
  const chunks=[]
  let points=[]
  function flush(){
   if(points.length===1)points.push([points[0][0]+1,points[0][1]])
   if(points.length)chunks.push('<polyline points="'+points.map(p=>p.join(',')).join(' ')+'" stroke="'+palette[i]+'" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" fill="none" vector-effect="non-scaling-stroke"/>')
   points=[]
  }
  for(let j=0;j<series.length;j++){
   if(!Number.isFinite(series[j])){flush();continue}
   points.push([Math.round(800*j/Math.max(n-1,1)),Math.round(123-116*series[j]/high)])
  }
  flush()
  return chunks.join('')
 }).join('')
 return '<div class="expPlot"><div>'+legend+'</div><div class="expCurve"><span>'+fmt(high)+'</span><span>0</span>'+
  '<svg viewBox="0 0 800 130" preserveAspectRatio="none" role="img" aria-label="'+expText(chart.unit)+'"><path d="M0 7H800M0 65H800M0 123H800" stroke="#ccdbd4" stroke-dasharray="4 3"/>'+lines+'</svg></div>'+
  '<small>'+expText(chart.unit)+' · '+n+' samples</small></div>'
}
function experimentBlock(data,limit=10,hideComparison=false){
 const {title,metrics,chart,finding,note,columns=[],rows=[]}=data
 const overview=hideComparison?'':labMetrics(metrics.map(row=>row.map(expText)))
 const table=rows.length?tabular(columns.map(expText),rows.slice(0,limit).map(row=>row.map(expText))):''
 return '<section class="expBlock"><h3>'+expText(title)+'</h3>'+overview+
  '<p class="expFinding">'+expText(finding)+'</p>'+(hideComparison?'':reportPlot(chart))+
  '<p class="small">'+expText(note)+'</p>'+table+
  (rows.length>limit?'<small>Showing '+limit+' of '+fmt(rows.length)+' rows.</small>':'')+'</section>'
}
function earlierSummary(s,j,r){
 if(j.kind==='compare'||j.kind==='drill'){
  const a=r.statsA,b=r.statsB
  return {title:j.drill?'Emergency exercise · '+incidentTitle(j.drill):'Side by side · '+names(j.plan.k),metrics:expComparison(r),
   chart:waitPlot(r),finding:comparisonFinding(r),note:j.drill?.type==='evacuate'?'The simulated refuge received '+b.sheltered+' people. It is an abstract destination.':'Both runs started with the same people.',
   columns:['Scenario','Person-minutes','Peak waiting','Darshan','Departures','Above 85%'],
   rows:[a,b].map((v,i)=>[i?'B':'A',v.delay,v.peakQueue,v.seen,v.done,v.excess])}
 }
 if(j.kind==='optimize'){
  const best=r[0],base=r.find(x=>x.index===0)
  return {title:'Optimization · '+names(j.k),metrics:expComparison({statsA:base.stats,statsB:best.stats}),
   chart:{labels:['Delay by rank'],lines:[r.map(x=>x.stats.delay)],unit:'Person-minutes per plan'},
   finding:'Plan '+best.index+' ranked first among '+r.length+' tested plans. Waiting changed by '+expDiff(best.stats.delay-base.stats.delay)+' person-minutes.',
   note:'Plan 0 uses the original rules. This search covers a limited set of alternatives.',columns:s.exportRows[0],rows:s.exportRows.slice(1)}
 }
 if(j.kind==='stress'){
  const q=r.map(x=>x.peakQueue),worst=r.reduce((a,b)=>b.peakQueue>a.peakQueue?b:a)
  return {title:'Stress test',metrics:[['Trials',r.length],['Median peak',fmt(quantile(q,.5))],['95th percentile',fmt(quantile(q,.95))],['Worst peak',fmt(worst.peakQueue)]],
   chart:{labels:['Peak waiting'],lines:[q],unit:'People per trial'},finding:'Trial '+worst.trial+' produced the highest queue with seed '+worst.seed+'.',
   note:'The sampled distribution depends on the scenario assumptions.',columns:['Trial','Seed','Arrivals','Rain','Incident','Peak queue','Delay'],
   rows:r.map(x=>[x.trial,x.seed,x.demand,x.rain,x.type,x.peakQueue,x.delay])}
 }
 if(j.kind==='forecast'){
  const unit=r.basis==='observed'?'minutes of reported wait':'people'
  return {title:'Forecast · '+names(j.k),metrics:[['Estimate',fmt(r.estimate),unit],['Lead',j.horizon+' min'],['Mean error',expDecimal(r.mae)],['Unchanged error',expDecimal(r.baseline)]],
   chart:{labels:['Recent history'],lines:[r.points.map(p=>p[1])],unit:unit+' by sample'},
   finding:'Test error was '+(r.mae<r.baseline?'lower than':'at least as high as')+' the error from repeating the last reading.',
   note:'Source · '+r.basis+'. '+(r.basis==='reference'?'Reference trajectories were simulated. ':'')+'Errors are absolute. For historical experiments only.',
   columns:s.exportRows[0],rows:s.exportRows.slice(1)}
 }
}
function incidentTitle(e){return (incidentTypes[e.type]||'Evacuation')+' · '+names(e.where)}
function reportSettings(j){
 const config=j.config||j.origin
 const words=['Initial demand '+fmt(config.demand),'seed '+config.seed,'start '+clockFmt(config.start)+' IST']
 if(j.cut!==undefined)words.push('from minute '+j.cut)
 if(j.minutes)words.push(j.minutes+' min')
 if(j.policy)words.push(j.policy.gate==='all'?'all gates':names(j.policy.gate),'trigger '+j.policy.target+'%','flow reduction '+j.policy.reduce+'%','lead '+j.policy.lead+' min')
 if(j.sensors&&(j.policy||j.kind==='sensors')){
  const o=j.sensors
  words.push('sample '+o.interval+' min','latency '+o.delay+' min','error ±'+o.error+'%','loss '+o.loss+'%','sensor seed '+o.seed)
 }
 if(j.plan)words.push('B · '+j.plan.rate+'/min',j.plan.buses+' buses every '+j.plan.interval+' min','extra officers '+planStaff(j.plan))
 if(j.drill)words.push('starts after '+j.drill.after+' min','duration '+j.drill.duration+' min')
 if(j.kind==='verify'||j.kind==='stress')words.push('trials seed '+j.seed,'arrivals ±'+j.variation+'%','rain 0–'+j.rain+' mm/h','incident chance '+j.chance+'%')
 if(j.kind==='optimize')words.push('objective '+j.objective,'reserve '+j.budget,'extra buses '+j.extra)
 if(j.kind==='validation')words.push('source '+j.source,'follow-up '+j.maxWait+' min')
 if(j.layout)words.push('edited layout')
 if(j.kind==='sensors'||j.kind==='control')words.push('watch '+names(j.k))
 return words.join(' · ')
}
function collectExperiment(s,j,r){
 if(['witness','stressPreview','restore'].includes(j.kind))return
 const data=Object.hasOwn(experimentTabs,j.kind)?s.expSummary:earlierSummary(s,j,r)
 if(!data)return
 const stamp=istNow()
 const saved={...data,stamp:stamp.date+' '+stamp.clock+' IST',settings:reportSettings(j)}
 if(j.layout)saved.design=clone(j.layout)
 if(j.kind==='validation')saved.checkpoints=r.byStop.map(x=>[expLocation(x.k),x.pairs,x.missing,expDecimal(x.mae),expDecimal(x.bias)])
 trialSettings.reports.unshift(saved)
 if(trialSettings.reports.length>20)trialSettings.reports.pop()
}
function currentSnapshot(){
 const frames=runTimeline.frames,last=frames.at(-1)
 const busiest=frames.reduce((a,b)=>b.queue>a.queue?b:a)
 const time=istNow()
 return {title:'Current simulation',stamp:time.date+' '+time.clock+' IST',settings:reportSettings({config:runTimeline.origin,minutes:last.t}),
  metrics:[['Simulated minutes',last.t],['Waiting',fmt(last.queue)],['Darshan',fmt(last.seen)],['Departed',fmt(last.done)]],
  finding:'Peak waiting reached '+fmt(busiest.queue)+' at '+labClock(busiest.t)+'.',
  chart:{labels:['Waiting','In transit'],lines:[frames.map(x=>x.queue),frames.map(x=>x.transit)],unit:'People by minute'},
  note:'Recorded '+recording.length+' changes in this timeline. The stop table is ordered by the number waiting now.',
  columns:['Stop','Present','Waiting','In transit','Stopped','Holding limit'],
  rows:ids.map(k=>[names(k),...last.values.slice(frameIndex[k],frameIndex[k]+5)]).sort((a,b)=>b[2]-a[2])}
}
function reportForm(){
 const s=study
 s.entries=[currentSnapshot(),...trialSettings.reports]
 const choices=s.entries.map((x,i)=>'<label class="expChoice"><input id="expReport'+i+'" type="checkbox" checked><span><b>'+expText(x.title)+'</b><small>'+expText(x.stamp)+'</small></span></label>').join('')
 $('labWorkspace').innerHTML='<div class="expSelection">'+choices+'</div>'+
  '<div class="labRun"><small>'+tr('Includes the current snapshot and the latest 20 analyses in this tab. Open the downloaded HTML offline or print it to PDF. Reloading clears this history.','നിലവിലെ റണ്ണും അവസാനത്തെ 20 ഫലങ്ങളും ലഭ്യമാണ്. HTML തുറന്ന് PDF ആയി പ്രിന്റ് ചെയ്യാം.')+'</small>'+
  '<div class="labActions">'+expSmall('report-all','All')+expSmall('report-none','None')+but('lab-exp-report-save',tr('Download report','റിപ്പോർട്ട് എടുക്കുക'),'primary')+'</div></div>'
 $('labWorkspace').onchange=()=>{if(study===s&&s.tab==='reports')renderSelection()}
 renderSelection()
}
function chosenReports(){return study.entries.filter((x,i)=>expField('Report'+i).checked)}
function renderSelection(){
 const entries=chosenReports()
 $('labOutput').innerHTML='<div class="labSummary"><h3>'+tr('Preview','പ്രിവ്യൂ')+' · '+entries.length+'</h3>'+
  (entries.length?experimentBlock(entries[0],4):'<p>Select at least one result.</p>')+
  (entries.length>1?'<p class="small">The preview shows the first selection. The download includes every selected result.</p>':'')+'</div>'
}
function reportDocument(entries){
 const time=istNow()
 const parts=entries.map(entry=>'<article><div class="stamp">'+expText(entry.stamp)+'</div>'+
  '<p class="small">'+expText(entry.settings)+'</p>'+experimentBlock(entry,30)+
  (entry.checkpoints?tabular(['Checkpoint','Matched','Missing','MAE · min','Bias · min'],entry.checkpoints.map(row=>row.map(expText))):'')+
  (entry.design?'<details><summary>Route design inputs</summary><pre>'+expText(JSON.stringify(entry.design,null,2))+'</pre></details>':'')+'</article>')
 return '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
  '<title>Sabarimala · Experiment report</title><style>'+
  'body{font:15px/1.55 system-ui,sans-serif;color:#183d35;background:#edf4f0;margin:auto;max-width:1080px;padding:4vw}header,article{background:white;border:1px solid #ceded6;border-radius:14px;padding:24px;margin:0 0 18px}header{border-top:6px solid #12614e}h1,h3{letter-spacing:-.03em;margin:0}h3{font-size:24px}small,.small,.stamp{font-size:13px;color:#506860}b,small{display:block}.stamp{font-weight:650}pre{white-space:pre-wrap}'+
  '.labMetrics{display:grid;grid-template-columns:repeat(auto-fit,minmax(145px,1fr));border:1px solid #d8e5dd;border-radius:8px;margin:14px 0}.labMetrics>div{padding:12px}.labMetrics b{font-size:19px}.expFinding{background:#eaf5ef;padding:12px}.expPlot span{font-weight:600;margin-right:14px}.expCurve{position:relative;padding-left:55px}.expCurve span{position:absolute;left:0;top:0;font-size:11px}.expCurve span+span{top:auto;bottom:0}svg{height:155px;width:100%;display:block}table{border-collapse:collapse;width:100%;font-size:13px}td,th{border-bottom:1px solid #dce7e1;text-align:left;padding:7px}th{background:#eff6f2}tr,svg,.labMetrics,.expPlot{break-inside:avoid}'+
  '@media print{body{background:white;padding:0}article{break-before:page;padding:0;border:none}header+article{break-before:auto}header{border:none;padding:0}td,th{font-size:8pt;padding:3px;overflow-wrap:anywhere}table{table-layout:fixed}article div{overflow:visible!important}}'+
  '</style><header><small>SABARIMALA &nbsp; / &nbsp; SIMULATION</small><h1>Experiment report</h1><p>'+time.date+' · '+time.clock+' IST · '+entries.length+' selections</p>'+
  '<small>Illustrative model. These results cannot establish safe capacity, predict individual journeys or direct real crowds. Tables show up to 30 rows per experiment.</small></header>'+parts.join('')+'</html>'
}
function reportAction(action){
 if(action==='save'){
  const selected=chosenReports()
  if(!selected.length)return issue('Select at least one experiment.')
  return saveFile('sabarimala-experiments-'+istNow().date+'.html',reportDocument(selected),'text/html;charset=utf-8')
 }
 study.entries.forEach((x,i)=>{expField('Report'+i).checked=action==='all'})
 renderSelection()
}
