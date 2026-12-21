const outlook=new CrowdOutlook()
const percent=(n,cap)=>Math.floor(100*n/cap)+'%'
const warningColors=['#087359','#ab6509','#bd411d','#962232']
function moment(t){
 const day=1+Math.floor((sim.cfg.start+t)/1440)
 return (day===sim.day?'':'Day '+day+' · ')+clockFmt(sim.cfg.start+t)
}
function when(t){return t===sim.t?'now':'in '+(t-sim.t)+' min'}
function alertTitle(a){
 return ['','Watch','High occupancy',a.peak.n>a.cap?'At or above limit':'At limit'][a.level]
}
function alertText(a){
 if(!a.level&&a.spill)return 'Path queue toward '+lab[pathEnd(a.spill.path)][0]+' · '+when(a.spill.t)
 if(!a.level&&!a.stall)return a.zone.zone+' above area share · '+when(a.zone.t)
 if(!a.level)return a.stall.t===sim.t?'No departures for '+a.stall.stalled+' min':'5 min without departures by '+moment(a.stall.t)
 const timing=when(a.event.t)
 return alertTitle(a)+' '+timing+' · '+percent(a.peak.n,a.cap)+' peak'
}
function refreshAlerts(){
 outlook.update(sim)
 const button=$('alerts'),list=outlook.alerts,a=list[0]
 button.dataset.rank=a?.rank||0
 $('alertCount').textContent=list.length
 $('alertLead').textContent=a?lab[a.k][0]+' · '+alertText(a):sim.ended?'Run finished':'No flags · next '+outlook.minutes+' min'
 button.title=a?names(a.k)+' · '+alertText(a):'Review the simulated crowd forecast'
 for(const k of ids){
  const el=$('n-'+k)
  if(!el)continue
  const row=outlook.rows[k]
  el.style.color=row.rank?warningColors[row.rank]:''
  el.textContent=(row.rank?'!  ':'')+fmt(sim.places[k].here)
  el.title=row.rank?alertText(row):''
 }
}
function trend(row,wide=false){
 const w=wide?154:228,h=wide?35:61
 const top=Math.max(row.cap,row.peak.n,1)*1.07
 const sx=t=>1+(t-sim.t)*(w-2)/outlook.minutes,sy=n=>h-2-n*(h-4)/top
 const data=row.series.map(p=>sx(p.t)+','+sy(p.n)).join(' ')
 const c=warningColors[row.rank]
 const y=sy(row.cap*outlook.high/100)
 return '<svg class="trend" viewBox="0 0 '+w+' '+h+'" role="img" aria-label="Peak occupancy '+percent(row.peak.n,row.cap)+' at '+moment(row.peak.t)+'"><path d="M1 '+y+'H'+w+'" stroke="#c57247" stroke-dasharray="4 3" fill="none"/>'+
 '<polygon points="1,'+h+' '+data+' '+sx(row.series.at(-1).t)+','+h+'" fill="'+c+'" opacity=".13"/>'+
 '<polyline points="'+data+'" stroke="'+c+'" stroke-width="2" stroke-linejoin="round" fill="none"/>'+
 '<circle cx="'+sx(row.peak.t)+'" cy="'+sy(row.peak.n)+'" r="2.5" fill="'+c+'"/></svg>'
}
function timingLine(k){
 const s=timeStatus(k,sim.minute,sim.cfg)
 const d=sim.cfg.places[k]
 let phase=d?.hold?' · '+d.release+' min release / '+d.hold+' min hold':''
 return '<div class="hours'+(s.open?'':' shut')+'">'+(s.open?'': 'Closed now · ')+s.text+phase+(s.next?'<br><strong>'+s.next+'</strong>':'')+'</div>'
}
function stationOutlook(k){
 const a=outlook.rows[k],s=sim.places[k]
 const status=s.holdUntil>sim.t?'Held until '+moment(s.holdUntil):a.now.reason
 let summary='<div class="outlook"><div class="row"><strong>'+percent(s.here,a.cap)+' occupied</strong><span>'+fmt(s.here)+' / '+fmt(a.cap)+'</span></div>'
 summary+=trend(a)+'<div class="row small"><span>Now</span><span>+'+outlook.minutes+' min</span></div>'
 summary+='<div>Peak '+fmt(a.peak.n)+' at '+moment(a.peak.t)+'<br>Longest queue · '+fmt(a.peakQ.q)+' at '+moment(a.peakQ.t)+'</div>'
 if(a.rank)summary+='<b style="color:'+warningColors[a.rank]+'">'+alertText(a)+'</b>'
 if(a.spill)summary+='<div class="holdNote">'+fmt(a.spill.pathQ)+' stopped toward '+names(pathEnd(a.spill.path))+' at '+moment(a.spill.t)+'</div>'
 if(status)summary+='<div class="holdNote">'+status+'</div>'
 summary+='</div><strong class="small">'+queueType(k)+'</strong><div class="small">Departures · IST</div>'+timingLine(k)
 const serviceKey={nil:'spot',temple:'darshan',malik:'meal'}[k]
 if(serviceKey)summary+='<b class="small">'+scheduleNames[serviceKey]+'</b>'+timingLine(serviceKey)
 const hold=s.holdUntil>sim.t
 return summary+'<div class="wrap">'+but('hours-'+k,'Timings','smallbtn','clock')+but('hold-'+k,hold?'End hold':'Hold 15 min','smallbtn',hold?'play':'pause')+'</div>'
}
function toggleHold(k){
 const s=sim.places[k]
 const holding=s.holdUntil>sim.t
 s.holdUntil=holding?0:sim.t+15
 recording.push({t:sim.t,type:'hold',k,until:s.holdUntil})
 outlook.invalidate();refresh()
 showToast(names(k)+(holding?' · manual hold ended':' · releases paused for 15 simulated minutes'))
}
function alertsPanel(){
 let body='<p>Simulated occupancy against each place’s holding limit. The forecast runs the current scenario forward without changing it. Dashed lines mark the high threshold.</p>'
 body+='<div class="alertOpts"><label>Look ahead<select id="horizon">'+selectHTML({15:'15 minutes',30:'30 minutes',60:'1 hour',120:'2 hours'},outlook.minutes)+'</select></label>'
 body+='<label>Watch at %<input type="number" required min="1" max="98" id="watch" value="'+outlook.watch+'"></label><label>High at %<input type="number" min="2" max="99" required id="high" value="'+outlook.high+'"></label>'+but('updateAlerts','Update','primary')+'</div>'
 body+='<p class="small">Additional flags cover five consecutive minutes with no departures, five minutes with walkers stopped on a path, or a zone reaching its assumed share of the holding limit. These experimental flags have no validated safety interpretation. Times are IST.</p>'
 const rows=visibleIds().map(k=>outlook.rows[k]).sort((a,b)=>b.rank-a.rank||(a.event?.t??Infinity)-(b.event?.t??Infinity)||b.peak.n/b.cap-a.peak.n/a.cap)
 body+='<div class="alertRows">'
 for(const a of rows){
  const k=a.k
  const reason=a.now.reason||a.stall?.reason||a.event?.reason
  body+='<button data-do="locate-'+k+'" class="alertRow" style="--tone:'+warningColors[a.rank]+'"><span><strong>'+names(k)+'</strong><small>'+(a.rank?alertText(a):'Below watch threshold')+'</small>'+(a.spill?'<small>'+fmt(a.spill.pathQ)+' stopped toward '+names(pathEnd(a.spill.path))+' at '+moment(a.spill.t)+'</small>':'')+(reason?'<small>'+reason+'</small>':'')+'</span>'+
   '<span>'+fmt(a.now.n)+' here<small>'+fmt(a.now.q)+' waiting</small></span>'+trend(a,true)+
   '<span>Peak '+percent(a.peak.n,a.cap)+'<small>'+fmt(a.peak.n)+' at '+moment(a.peak.t)+'</small></span>'+ic('next')+'</button>'
 }
 body+='</div>'
 modal('Crowd alerts · '+outlook.alerts.length+' flagged',body,but('close','Close')+but('outlookCSV','Export forecast'))
 $('horizon').onchange=()=>updateAlerts()
}
function updateAlerts(){
 const w=$('watch'),h=$('high')
 if(!w.reportValidity()||!h.reportValidity())return
 if(+w.value>=+h.value)return issue('The high threshold must exceed the watch threshold.')
 outlook.minutes=Number($('horizon').value);outlook.watch=+w.value;outlook.high=+h.value
 refresh();activeButtons();alertsPanel()
}
function forecastCSV(){
 const rows=[['simulation_minute','day','IST','stop','people','holding_limit','waiting','minutes_without_release_while_waiting','reason','busiest_zone','zone_people_per_m2','path_with_most_stopped','people_stopped','peak_outbound_people_per_m2']]
 for(const k of visibleIds()){
  const row=outlook.rows[k]
  for(const p of row.series)rows.push([p.t,1+Math.floor((sim.cfg.start+p.t)/1440),clockFmt(sim.cfg.start+p.t),names(k),p.n,row.cap,p.q,p.stalled,p.reason,p.zone,num(p.zoneDensity,3),p.path||'',p.pathQ,num(p.pathDensity,3)])
 }
 saveFile('crowd-forecast-'+sim.t+'.csv',rows.map(r=>r.join(',')).join('\r\n'),'text/csv')
}
