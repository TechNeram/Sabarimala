const $=id=>document.getElementById(id),fmt=n=>Math.round(n).toLocaleString('en-US'),pd=n=>String(n).padStart(2,'0')
const durationText=m=>m>=60?Math.floor(m/60)+' h '+Math.floor(m%60)+' min':Math.round(m)+' min'
const num=(v,d=1)=>v.toFixed(d),ratioNum=(a,b)=>b?Math.round(a/b):0
const ic=(k,s=18)=>'<svg width="'+s+'" height="'+s+'" viewBox="0 0 24 24" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" fill="none" aria-hidden="true"><path d="'+icons[k]+'"/></svg>'
const but=(cmd,title,cls='',symbol='')=>'<button data-do="'+cmd+'" class="'+cls+'" aria-label="'+title+'">'+(symbol?ic(symbol):'')+title+'</button>'
const iconButton=(a,n,t)=>'<button data-do="'+a+'" title="'+t+'" aria-label="'+t+'">'+ic(n)+'</button>'
const cases={mandala:'Mandala · 80,000 arrivals',blockage:'Blocked trail · Marakkoottam',midday:'Midday closure · 12:45',cohort:'Only 5,000 at Nilakkal',quiet:'Quiet day · 36,000',surge:'Peak rush · 110,000',rain:'Rain · slower ascent',empty:'Empty network',historic:'Historical day…',custom:'Custom scenario'}
const views={all:'Full route',nil:'Nilakkal',pamba:'Pamba',temple:'Sannidhanam'}
const selectHTML=(opts,v)=>Object.entries(opts).map(([k,t])=>'<option value="'+k+'" '+(String(v)===k?'selected':'')+'>'+t+'</option>').join('')
const grid=body=>'<div class="grid">'+body+'</div>'
const note=(msg,extra='')=>'<div class="inset '+extra+'">'+msg+'</div>'
const tabular=(head,rows)=>'<div style="overflow:auto"><table><thead><tr>'+head.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
let cfg=preset('surge'),sim=new Simulation(cfg),current='nil',running=false,frac=0,baseTime=0
let detail=false,heat=false,guards=false,boxes=[],tipTimer,bufferDirty=true
let canvas=$('scene'),dialog=$('dialog'),focusTrace=null,draft={},lastReport=0,recording=[]
const grouped={road:'Road & shuttle',ghat:'Uphill trail',hall:'Temple precinct',chan:'Return route',erum:'Erumeli forest trail',sath:'Sathram forest trail'}
const visibleIds=()=>ids.filter(k=>k!=='up'||altVisible())
const keyList=()=>{let a=visibleIds().filter(x=>x!=='up');if(altVisible())a.splice(5,0,'up');return a}
function showToast(t){$('msg').innerText=t;$('msg').style.display='block';clearTimeout(tipTimer);tipTimer=setTimeout(()=>$('msg').style.display='none',4300)}
function activeButtons(){
 const page=mountain.enabled?mountain.focused||'':camera.zoom<=1.01&&!detail?'all':detail?current:'all'
 $('pages').innerHTML=Object.entries(views).map(([k,t])=>but('view-'+k,t,k===page?'sel':'',k==='all'?'route':k==='temple'?'temple':'')).join('')
 if(live.active)return liveButtons()
 $('layers').innerHTML=but('labels','Labels',labelsOn?'sel':'')+but('people','Pilgrims',peopleOn?'sel':'')+but('paths','Routes',routeOn?'sel':'')+but('heat','Crowding',heat?'sel':'')+but('guards','Police',guards?'sel':'')
 $('legend').innerHTML=routeOn?[[blue,'Shuttle & road'],[amber,'Ascent'],[pine,'Return'],[violet,'Forest trails']].map(([c,t])=>'<span><i style="background:'+c+'"></i>'+t+'</span>').join(''):'<span>Route overlay hidden</span>'
 $('legend').innerHTML+='<span class="note">'+(guards?'Shield = officers assigned':heat?'Stops show occupancy · red paths have stopped walkers':mountain.enabled?tr('Drag to orbit or pan · Pinch to zoom · Height is approximate','കാഴ്ച തിരിക്കാനോ നീക്കാനോ വലിക്കുക · ഉയരം ഏകദേശമാണ്'):'Scroll or pinch to zoom · Drag to pan')+'</span>'
}
function sideList(){
 let code='<div class="mapSearch"><input type="search" aria-label="Find a place" id="findPlace" placeholder="Find a place…"></div><div class="sidehead"><span>Place</span><span>People now</span></div>'
 for(const k of keyList()){
  if(grouped[k])code+='<div class="section">'+grouped[k]+'</div>'
  code+='<button class="place '+(k===current?'sel':'')+'" data-do="place-'+k+'"><i style="background:'+linkColor(k)+'"></i>'+names(k)+'<strong id="n-'+k+'"></strong></button>'
 }
 $('side').innerHTML=code
 const search=$('findPlace')
 search.oninput=()=>{
  const needle=search.value.trim().toLowerCase()
  for(const node of $('side').querySelectorAll('.section'))node.hidden=!!needle
  for(const node of $('side').querySelectorAll('.place')){
   const id=node.dataset.do.slice(6)
   node.hidden=!(names(id)+' '+lab[id][0]+' '+malayalam[names(id)]+' '+(malayalam[lab[id][0]]||'')).toLowerCase().includes(needle)
  }
 }
 search.onkeydown=e=>{
  if(e.key==='Enter')$('side').querySelector('.place:not([hidden])')?.click()
 }
}
function selectPlace(k,focus=true){
 current=k;detail=true;sideDraw();$('side').scrollTop=0;bufferDirty=true
 if(focus)focusPlace(k)
 if(window.innerWidth<=920&&focus)$('board').scrollIntoView({block:'nearest'})
}
function statsTable(k){
 const s=sim.places[k],cfg1=sim.cfg.places[k],sv=s.stops
 let list=[['Currently here',fmt(s.here)],['Waiting',fmt(sim.waiters(s))],['In service',fmt(s.here-sim.waiters(s))],['Travelling here',fmt(s.incoming)],['Left in last minute',fmt(s.sent)],['Total passed',fmt(s.passed)],['Waiting area',fmt(cfg1.area)+' m²'],['Average density',num(s.here/cfg1.area,2)+' /m²'],['Simulated officers',fmt(cfg1.police)]]
 if(k==='nil'||k==='home')list.push(['Parking used',fmt(sim.parked)+' / '+fmt(sim.cfg.parking)])
 if(k==='nil')list.push(['Spot booking queue',fmt(sim.spotQ.n)],['Spot bookings today',fmt(sim.spot)+' / '+fmt(sim.cfg.spotLimit)])
 if(k==='road')list.push(['Awaiting virtual slot',fmt(sim.bookQ.n)])
 if(k==='steps')list.push(['Assisted maximum',cfg1.limit+' /min'],['Staffed ceiling',effectiveRate(sim.cfg,k)+' /min'])
 return stationOutlook(k)+localDetails(k)+tabular(['Current state','Count'],list)+(s.order.length?'<h3>Facilities</h3>'+tabular(['Service','Busy','Queue'],s.order.map(t=>[facilityTitle(t),fmt(sv[t].using),fmt(sv[t].q.n)])):'')+(loc[k][2]?'<p class="small">Next stop · '+names(loc[k][2])+(k==='ghat'&&sim.cfg.alt?' or Swamy Road':'')+'<br>'+fmt(s.onLink)+' travelling · '+fmt(cfg1.minutes)+' min base time</p>':'<p>End of the return journey.</p>')
}
function sideDraw(){
 if(live.active)return updateLiveUI()
 if(detail){
  const k=current
  $('side').innerHTML='<div id="placeFocus"><div class="row">'+but('list','All places','smallbtn')+but('focus-'+k,'Zoom here','smallbtn','pin')+'</div><h2 style="margin:15px 0 9px">'+names(k)+'</h2><div class="wrap">'+but('zone','Edit place','smallbtn','settings')+but('inject','Add people','smallbtn','plus')+'</div><div id="status"></div>'+but('trace','Follow a pilgrim','block','walk')+(geo[k]?'<p style="margin-top:15px" class="small">Approximate landmark<br><a rel="noopener noreferrer" target="_blank" href="https://www.openstreetmap.org/?mlat='+geo[k][0]+'&amp;mlon='+geo[k][1]+'#map=17/'+geo[k][0]+'/'+geo[k][1]+'">'+geo[k][0]+'° N, '+geo[k][1]+'° E</a></p>':'')+'</div>'
 }else sideList()
 refresh()
}
// Playback speeds are simulated seconds per real second. The model ticks in minutes.
function playbackClock(){
 const seconds=Math.floor((frac+1e-9)*60)
 const time=clockFmt(sim.minute)+(Number($('speed').value)<60?':'+pd(seconds):'')
 if($('clock').textContent!==time)$('clock').textContent=time
}
$('speed').onchange=playbackClock
function refresh(){
 if(live.active)return updateLiveUI()
 weatherIndicator()
 const M=sim
 const followed=sim.traces.get(focusTrace)
 $('tracked').hidden=!followed
 if(followed)$('trackingName').textContent='#'+followed.id+' · '+followed.at.split('>').map(names).join(' to ')
 const values=[['In system',M.active],['In transit',M.inFlight],['Waiting',M.waiting+M.pathWait+M.vehicleWait],['Darshan done',M.seen],['Departed',M.done],['Steps / min',M.places.steps.sent]]
 $('meters').innerHTML=values.map(([t,v])=>'<div class="stat"><span>'+t+'</span><b>'+fmt(v)+'</b></div>').join('')
 const incidents=activeIncidents(sim)
 const control=$('incidentBadge')
 control.textContent=incidents.length?incidents.length+' active':'Incidents'
 control.className=incidents.length?'liveIncident':''
 $('meters').title='Waiting includes '+fmt(M.waiting)+' at stops, '+fmt(M.pathWait)+' stopped on paths and '+fmt(M.vehicleWait)+' delayed in vehicles. In transit includes those path and vehicle delays.'
 refreshAlerts()
 if(detail)$('status').innerHTML=statsTable(current)
 playbackClock();$('day').innerText='Day '+M.day+' · IST'
 $('progress').firstElementChild.style.width=Math.min(100,M.t/14.4)+'%'
 $('progress').title='Arrival window · '+Math.min(1440,M.t)+' of 1440 minutes'
 $('go').innerHTML=ic(running?'pause':sim.ended?'refresh':'play')+(running?'Pause':M.ended?'Replay':'Start')
 $('scenario').value=cfg.mode
 const option=$('scenario').querySelector('option[value="historic"]')
 if(option)option.textContent=cfg.mode==='historic'?scenarioName(cfg):cases.historic
 bufferDirty=true
}
function setRun(v){
 running=v&&!sim.ended;baseTime=performance.now()
 if(sim.ended)frac=0
 if(v&&sim.ended)showToast(sim.complete?'All entered pilgrims have departed.':'Seven-day horizon reached. Check the remaining queues.')
 refresh()
}
function restart(c){
 cfg=clone(c);sim=new Simulation(cfg);frac=0;detail=false;recording=[];startTimeline();focusTrace=null;current='nil'
 invalidate();sideDraw();$('side').scrollTop=0;setRun(false)
}
function advance(n){
 running=false;frac=0;sim.run(n);refresh()
 if(sim.ended)showToast(sim.complete?'Finished · '+fmt(sim.done)+' people departed.':'Horizon reached. Open Results to see outstanding queues.')
}
function focusPlace(k){
 if(mountain.enabled)return mountainFocus(k)
 if(sites[k]){
  const {x,y,level}=sites[k]
  flyTo(x,y+48/level,level)
 }else{
  const target=siteFor[k]?19:26
  flyTo(...xy[k],target)
 }
}
function selectView(k){
 if(k==='all'){
  detail=false;sideDraw();$('side').scrollTop=0
  if(mountain.enabled)mountainFull();else fitRoute()
 }else selectPlace(k)
 activeButtons()
 bufferDirty=true
}
function invalidate(){backdropKey='';bufferDirty=true}
function loop(t){
 animateCamera(t)
 tickDistrict(Date.now())
 if(running&&!live.active){
  const elapsed=clamp(t-baseTime,0,250);baseTime=t
  frac+=elapsed*Number($('speed').value)/60000
  const minutes=Math.floor(frac+1e-9)
  if(minutes){
   frac=Math.max(0,frac-minutes)
   sim.run(minutes)
   if(sim.ended)setRun(true)
   else refresh()
  }else playbackClock()
 }
 if(bufferDirty||(sharpen&&t-lastMove>110)||(running&&t-lastReport>43)){draw();bufferDirty=false;lastReport=t}
 requestAnimationFrame(loop)
}
