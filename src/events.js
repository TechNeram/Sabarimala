function handle(a){
 if(!a)return
 if(a==='analysis')return openAnalysis()
 if(a.startsWith('lab-'))return analysisAction(a.slice(4))
 if(a==='showLive'||a==='showModel')return useDistrict(a==='showLive')
 if(a==='queueCSV')return exportReports()
 if(live.active&&a==='play')return
 if(a.startsWith('rainRate-')){$('rainInput').value=a.slice(9);return previewManualRain()}
 if(/^tripResult-[0-3]$/.test(a))return journeyResults(comparedTrips[+a.slice(-1)],true)
 if(a.startsWith('endEvent-')){sim.endIncident(+a.slice(9));recording.push({type:'end',t:sim.t,id:+a.slice(9)});refresh();return incidentPanel()}
 if(a.startsWith('walkway-'))return focusWalk(a.slice(8))
 if(a.startsWith('hold-'))return toggleHold(a.slice(5))
 if(a.startsWith('hours-')){
  edit('timing');$('content').querySelector('[data-key="hours.'+a.slice(6)+'"]')?.focus();return
 }
 if(a.startsWith('locate-')){
  closeModal();selectPlace(a.slice(7));return
 }
 if(a.startsWith('focus-'))return focusPlace(a.slice(6))
 if(a.startsWith('view-'))return selectView(a.slice(5))
 if(a.startsWith('place-'))return selectPlace(a.slice(6))
 if(a.startsWith('tab-')){if(collect())editPage(a.slice(4));return}
 if(a in fields)return edit(a)
 if(/^add[0-9]+$/.test(a))return advance(Number(a.slice(3)))
 switch(a){
  case 'planMode':return setMountain(false)
  case 'reliefMode':return setMountain(true)
  case 'orbitMode':mountain.mode='orbit';return mountainControls()
  case 'panMode':mountain.mode='pan';return mountainControls()
  case 'ascentView':return mountainAscent()
  case 'terrainInfo':return terrainInfo()
  case 'loadTerrain':closeModal();return loadRelief()
  case 'weather':return live.active?liveRainPanel():weatherPanel()
  case 'refreshRain':return fetchLiveRain(Date.now(),true)
  case 'applyWeather':return applyWeather()
  case 'testWeather':return testWeather()
  case 'loadWeather':return loadWeather()
  case 'language':return switchLanguage()
  case 'history':return historyPanel()
  case 'useDay':return useDay()
  case 'queues':return queuePanel()
  case 'pasteQueue':return pasteQueue()
  case 'refreshQueue':return refreshQueue()
  case 'staff':return staffPanel()
  case 'runStaff':return runStaff()
  case 'journey':return journeyForm()
  case 'showComparison':return arrivalResults()
  case 'shareTrip':return shareTrip()
  case 'copyTrip':return copyTrip()
  case 'backToTrip':return journeyResults(lastJourney,comparedTrips.includes(lastJourney))
  case 'reviseJourney':return journeyForm(true)
  case 'expandJourney':return toggleJourneyDetails()
  case 'incidents':return incidentPanel()
  case 'scheduleEvent':return scheduleEvent()
  case 'segments':return segmentPanel()
  case 'segmentCSV':return segmentCSV()
  case 'strategies':return strategyPanel()
  case 'runStrategies':return runStrategies()
  case 'benchmark':return benchmarkPanel()
  case 'centreTrace':return centreTracker()
  case 'alerts':return alertsPanel()
  case 'updateAlerts':return updateAlerts()
  case 'outlookCSV':return forecastCSV()
  case 'paths':routeOn=!routeOn;invalidate();break
  case 'labels':labelsOn=!labelsOn;break
  case 'people':peopleOn=!peopleOn;break
  case 'heat':heat=!heat;break
  case 'guards':guards=!guards;break
  case 'list':detail=false;sideDraw();$('side').scrollTop=0;break
  case 'play':if(sim.ended)restart(cfg);setRun(!running);break
  case 'reset':restart(cfg);break
  case 'fast':advance(1440);break
  case 'plus':return zoomBy(1.6)
  case 'minus':return zoomBy(1/1.6)
  case 'recenter':return selectView('all')
  case 'close':closeModal();break
  case 'inject':inject();break
  case 'injectNow':injectNow();break
  case 'report':resultPage();break
  case 'compare':compare();break
  case 'trial':trial();break
  case 'csv':csvFile();break
  case 'facilityCsv':csvFile(true);break
  case 'trace':trace();break
  case 'track':focusTrace=reportTrace;closeModal();refresh();centreTracker();break
  case 'retrace':trace(focusTrace);break
  case 'stopTrace':focusTrace=null;refresh();break
  case 'traceNext':advance(15);trace(reportTrace);break
  case 'sources':modal('Sources & limits',sourceNotes());break
  case 'clearSeeds':if(collect()){for(let k of ids)draft.places[k].initial=0;draft.demand=0;editPage('crowds')}break
  case 'clearOfficers':if(collect()){for(let k of ids)draft.places[k].police=0;editPage('police')}break
  case 'saveJson':if(collect()&&validate())saveFile('sabarimala-settings.json',JSON.stringify(draft,null,2),'application/json');break
  case 'loadJson':loadFile();break
  case 'live':applySettings(true);break
  case 'apply':applySettings(false);break
 }
 activeButtons();bufferDirty=true
}
function pointer(e){
 const b=canvas.getBoundingClientRect()
 return [e.clientX-b.left,e.clientY-b.top]
}
function under(x,y){
 for(const a of boxes)if(a.x<=x&&x<=a.x+a.w&&a.y<=y&&y<=a.y+a.h)return a
 let hit,nearest=Infinity
 for(const p of markers){
  const d=Math.hypot(p.x-x,p.y-y)
  if(d<nearest&&d<(sites[p.k]?25:16)){hit={k:p.k,px:p.x,py:p.y};nearest=d}
 }
 return hit||drawnPerson(x,y)
}
function zoomBy(factor,x=viewport.x,y=viewport.y){
 if(mountain.enabled)return mountainZoom(factor)
 const z=(flight?.dest.zoom||camera.zoom)*factor
 const next=anchoredView(worldPoint(x,y),x,y,z)
 flyTo(next.x,next.y,next.zoom)
}
function inspect(item){
 if(live.active)return selectPlace(item.k)
 if(item.p)return inspectPerson(item.p)
 if(item.incident)return incidentPanel()
 if(mountain.enabled)return selectPlace(item.k)
 const {k,kind}=item
 const target=sites[k]?.level||(siteFor[k]?19:26)
 selectPlace(k,!kind&&camera.zoom<target*.85)
 if(kind==='park'||kind==='bus')edit('transport')
 else if(kind==='spot')edit('timing')
 else if(kind){serviceTab=kind;edit('facilities')}
}
function hover(x,y){
 const item=under(x,y),tip=$('bubble')
 canvas.style.cursor=item?'pointer':(mountain.enabled||camera.zoom>1)?'grab':'zoom-in'
 tip.style.display=item?'block':'none'
 if(!item)return
 if(live.active)tip.innerHTML=reportHint(item.k)
 else{
 const s=sim.places[item.k],p=sim.cfg.places[item.k]
 tip.innerHTML='<b>'+names(item.k)+'</b><br>'+fmt(s.here)+' present · '+fmt(sim.waiters(s))+' waiting<br>'+fmt(s.onLink)+' travelling out · '+p.police+' officers<br>'+(item.kind?'Click to edit':camera.zoom<5?'Click to zoom in':'Click to inspect')
 if(item.p)tip.innerHTML=personInfo(item.p)+'<br>Click to follow'
 if(item.incident)tip.innerHTML=incidentTypes[item.incident.type]+' · until '+moment(item.incident.end)
 const flag=outlook.rows[item.k]
 if(flag.rank)tip.innerHTML+='<br><b>'+alertText(flag)+'</b>'
 const times=timeStatus(item.k,sim.minute,sim.cfg)
 if(times.next)tip.innerHTML+='<br>'+times.next+' IST'
 }
 tip.style.left=Math.max(0,Math.min(viewport.width-tip.offsetWidth-6,x+15))+'px'
 tip.style.top=Math.max(0,Math.min(viewport.height-tip.offsetHeight-6,y+13))+'px'
}
const touches=new Map()
let drag=null,gesture=null,lastTap=null
function pinchMeasure(){
 const [[x1,y1],[x2,y2]]=touches.values()
 return {x:(x1+x2)/2,y:(y1+y2)/2,distance:Math.max(1,Math.hypot(x2-x1,y2-y1))}
}
function startDrag(moved=false){
 if(!touches.size){drag=null;return}
 if(touches.size===1){
  const [[x,y]]=touches.values()
  drag=mountain.enabled?{...mountainStart(x,y),moved}:{x,y,anchor:worldPoint(x,y),moved}
 }else{
  const {x,y,distance}=pinchMeasure()
  drag=mountain.enabled?{...mountainStart(x,y,distance),moved:true}:{anchor:worldPoint(x,y),distance,zoom:camera.zoom,moved:true}
 }
}
canvas.onpointerdown=e=>{
 if(e.button!==0)return
 flight=null
 canvas.setPointerCapture(e.pointerId)
 touches.set(e.pointerId,pointer(e))
 startDrag(touches.size>1)
 $('bubble').style.display='none'
}
canvas.onpointermove=e=>{
 const [x,y]=pointer(e)
 if(!touches.has(e.pointerId)){
  if(!drag&&e.pointerType!=='touch')hover(x,y)
  return
 }
 touches.set(e.pointerId,[x,y])
 if(gesture)return
 if(touches.size>1){
  const m=pinchMeasure()
  if(mountain.enabled)return moveMountain(drag,m.x,m.y,m.distance/drag.distance,true)
  setCamera(anchoredView(drag.anchor,m.x,m.y,drag.zoom*m.distance/drag.distance))
 }else{
  if(Math.hypot(x-drag.x,y-drag.y)>4)drag.moved=true
  if(drag.moved){
   canvas.style.cursor='grabbing'
   if(mountain.enabled)return moveMountain(drag,x,y,1,e.shiftKey||mountain.mode==='pan')
   setCamera(anchoredView(drag.anchor,x,y,camera.zoom))
  }
 }
}
canvas.onpointerleave=()=>$('bubble').style.display='none'
function endPointer(e){
 if(touches.delete(e.pointerId))startDrag(true)
}
canvas.onpointercancel=canvas.onlostpointercapture=endPointer
canvas.onpointerup=e=>{
 if(!touches.has(e.pointerId))return
 const [x,y]=pointer(e)
 const click=drag&&!drag.moved&&!gesture&&Math.hypot(x-drag.x,y-drag.y)<6
 endPointer(e);canvas.style.cursor='grab'
 if(!click){lastTap=null;return}
 const item=under(x,y),now=performance.now()
 if(item){lastTap=null;inspect(item);return}
 if(lastTap&&now-lastTap.time<340&&Math.hypot(x-lastTap.x,y-lastTap.y)<30){
  if(mountain.enabled)mountainZoom(2,x,y);else zoomBy(2,x,y)
  lastTap=null
 }else lastTap={time:now,x,y}
}
let wheelAim=null
canvas.addEventListener('wheel',e=>{
 if(gesture||dialog.open)return
 e.preventDefault()
 const [x,y]=pointer(e)
 const unit=e.deltaMode===1?16:e.deltaMode===2?viewport.height:1
 const amount=clamp(-e.deltaY*unit*(e.ctrlKey?.009:.0025),-.6,.6)
 if(!amount)return
 if(mountain.enabled)return mountainZoom(Math.exp(amount),x,y)
 // A label is offset from its landmark. Aim the first zoom at the landmark.
 const now=performance.now()
 if(!wheelAim||now-wheelAim.time>320||Math.hypot(wheelAim.x-x,wheelAim.y-y)>6){
  const target=amount>0&&camera.zoom<3?under(x,y):null
  wheelAim={x,y,px:target?.px??x,py:target?.py??y}
 }
 wheelAim.time=now
 rescale(Math.exp(amount),wheelAim.px,wheelAim.py)
},{passive:false})
// Safari emits gesture events for a trackpad pinch. Touch pinch uses pointers.
canvas.addEventListener('gesturestart',e=>{
 e.preventDefault()
 if(touches.size>1)return
 flight=null
 const [x,y]=pointer(e)
 gesture=mountain.enabled?mountainStart(x,y):{anchor:worldPoint(x,y),zoom:camera.zoom}
},{passive:false})
canvas.addEventListener('gesturechange',e=>{
 e.preventDefault()
 if(gesture&&mountain.enabled)return moveMountain(gesture,...pointer(e),e.scale,true)
 if(gesture)setCamera(anchoredView(gesture.anchor,...pointer(e),gesture.zoom*e.scale))
},{passive:false})
canvas.addEventListener('gestureend',e=>{e.preventDefault();gesture=null;startDrag(true)},{passive:false})
const locator=$('locator')
function locate(e){
 const b=locator.getBoundingClientRect()
 const x=L+(e.clientX-b.left-locator.clientLeft)/locator.clientWidth*routeFrame.width
 const y=topH+(e.clientY-b.top-locator.clientTop)/locator.clientHeight*routeFrame.height
 flight=null;setCamera(boundedView(x,y,camera.zoom))
}
locator.onpointerdown=e=>{locator.setPointerCapture(e.pointerId);locate(e)}
locator.onpointermove=e=>{if(locator.hasPointerCapture(e.pointerId))locate(e)}
document.addEventListener('click',e=>handle(e.target.closest('[data-do]')?.dataset.do))
document.addEventListener('keydown',e=>{
 if(dialog.open||['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName)||e.altKey||e.metaKey||e.ctrlKey)return
 if(e.target===canvas&&e.key.startsWith('Arrow')){
  const [dx,dy]={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
  e.preventDefault();flight=null
  if(mountain.enabled)return moveMountain(mountainStart(viewport.x,viewport.y),viewport.x-80*dx,viewport.y-80*dy,1,true)
  const step=90/mapScale()
  setCamera(boundedView(camera.x+dx*step,camera.y+dy*step,camera.zoom))
  return
 }
 if(e.key===' '&&e.target.tagName==='BUTTON')return
 const k={' ':'play','+':'plus','=':'plus','-':'minus',0:'recenter'}[e.key]
 if(k){e.preventDefault();handle(k)}
})
dialog.addEventListener('cancel',e=>{e.preventDefault();closeModal()})
$('logo').innerHTML=ic('temple',31);$('x').innerHTML=ic('cross',22)
$('journeyOpen').innerHTML=ic('walk',21)+'Simulate my pilgrimage'+ic('arrow',18)
$('quick').innerHTML=but('ages','Age & pace','','walk')+but('police','Police','','shield')+but('facilities','Facilities','','meal')+but('transport','Transport','','bus')+but('inject','Add people','','plus')+but('trace','Follow','','route')+but('timing','Timings','','clock')+but('alerts','Forecast','','chart')+
 '<button data-do="incidents">'+ic('warning')+'<span id="incidentBadge">Incidents</span></button>'+but('segments','Path queues','','layers')
$('extras').innerHTML=but('history','History','','chart')+but('queues','Queue updates','','clock')+but('staff','Staffing','','shield')
$('reset').innerHTML=ic('refresh')
$('zoom').innerHTML=iconButton('minus','minus','Zoom out').replace('<button','<button id="zoomOut"')+
 '<span id="scaleValue" aria-label="Map zoom">1×</span>'+
 iconButton('plus','plus','Zoom in').replace('<button','<button id="zoomIn"')+iconButton('recenter','zoom','Fit full route')
$('scenario').innerHTML=selectHTML(cases,cfg.mode)
$('scenario').onchange=e=>{
 if(e.target.value==='historic'){e.target.value=cfg.mode;historyPanel();return}
 if(e.target.value==='custom'){e.target.value=cfg.mode;edit('crowds');return}
 const mode=e.target.value
 restart(preset(mode));selectView(mode==='midday'?'temple':'all')
 if(mode==='blockage'){advance(15);focusWalk('mar');showToast('Path blocked for another 20 min · select a walker or open Path queues')}
 if(mode==='midday')showToast('Temple gate closes at 13:00 IST · advance 15 min to see the hold')
}
startTimeline()
startLanguage()
mountainControls()
activeButtons();sideDraw();resize();draw()
new ResizeObserver(resize).observe($('board'))
setRun(true)
startDistrict()
requestAnimationFrame(loop)
