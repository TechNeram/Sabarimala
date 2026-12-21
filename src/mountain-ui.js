// All map controls keep a single running population and clock.
const mountainMin=12,mountainMax=56000
const terrainMoving=()=>performance.now()-lastMove<110
function terrainBadge(){
 const m=mountain,el=$('terrainBadge')
 const source={idle:tr('Profile','രേഖാചിത്രം'),loading:tr('Loading…','ലോഡ്…'),offline:tr('Offline profile','ഓഫ്‌ലൈൻ'),ready:tr('Elevation tiles','ഭൂപ്രകൃതി')}[m.status]
 const label=source+' · ~'+fmt(terrainHeight(m.x,m.y))+' m'
 const state=language+label
 if(el.dataset.state===state)return
 el.dataset.state=state;el.textContent=label
 el.title=tr('Ground elevation at the centre · terrain sources and controls','മധ്യത്തിലെ ഏകദേശ ഉയരം · വിവരങ്ങളും നിയന്ത്രണങ്ങളും')
}
// Elevation is sampled along the displayed line. Distances are the same
// configurable path lengths used to advance the walkers in the simulation.
function routeProfile(start,end){
 const samples=[],stops=[]
 let distance=0,k=start
 for(let i=0;i<ids.length;i++){
  stops.push({k,distance,z:mountain.stops[k][2]})
  if(k===end)break
  const path=sim.paths[k],line=mountain.paths[k]
  const steps=clamp(Math.ceil(path.length/36),4,150)
  for(let j=0;j<steps;j++){
   const f=j/steps
   samples.push([distance+f*path.length,line.at(f)[2]])
  }
  distance+=path.length;k=path.dest
 }
 samples.push([distance,stops.at(-1).z])
 const bottom=Math.floor(Math.min(...samples.map(p=>p[1]))/50)*50
 const top=Math.max(bottom+50,Math.ceil(Math.max(...samples.map(p=>p[1]))/50)*50)
 const x=d=>+(590*d/distance+12).toFixed(2),y=z=>+(104-95*(z-bottom)/(top-bottom)).toFixed(2)
 const points=samples.map(([d,z])=>x(d)+','+y(z)).join(' ')
 const title=translate(names(start))+' → '+translate(names(end))
 const km=num(distance/1000,1)+' km'
 const svg='<svg viewBox="0 0 614 112" role="img" aria-label="'+title+' · '+km+'">'+
  '<path d="M12 104H602M12 56H602M12 9H602" fill="none" stroke="#d6e5dd" stroke-dasharray="4 4"/>'+
  '<polygon fill="#cce7d8" points="12,104 '+points+' 602,104"/>'+
  '<polyline fill="none" points="'+points+'" stroke="#09705b" stroke-width="3" stroke-linejoin="round"/>'+
  stops.map(p=>'<circle r="4.6" fill="#fff" stroke="#075042" stroke-width="2.4" cx="'+x(p.distance)+'" cy="'+y(p.z)+'"><title>'+translate(names(p.k))+' · ~'+fmt(p.z)+' m</title></circle>').join('')+'</svg>'
 return '<div class="altitudePanel"><div class="row"><strong>'+title+'</strong><span>'+km+'</span></div>'+
  '<div class="altGraph"><div><small>'+top+' m</small><small>'+bottom+' m</small></div>'+svg+'</div>'+
  '<div class="altStops">'+stops.map(p=>'<button data-do="locate-'+p.k+'">'+translate(lab[p.k][0])+' <b>~'+fmt(p.z)+' m</b></button>').join('')+'</div></div>'
}
const profileRoutes=[['pamba','temple'],['erum','ghat'],['sath','temple'],['temple','back']]
function elevationProfiles(){
 const focus=mountain.focused
 const section=zoneFor[focus]==='erum'?1:zoneFor[focus]==='sath'?2:returns.includes(focus)||focus==='malik'?3:0
 return '<div class="altProfiles"><label>'+tr('Elevation profile · model distances','ഉയരം · മാതൃകയിലെ ദൂരങ്ങൾ')+
  '<select id="profileRoute">'+selectHTML(Object.fromEntries(profileRoutes.map(([a,b],i)=>[i,translate(names(a))+' → '+translate(names(b))])),section)+'</select></label>'+
  '<div id="altChart">'+routeProfile(...profileRoutes[section])+'</div></div>'
}
function terrainInfo(){
 const ready=mountain.status==='ready'
 const state=ready?tr('Elevation tiles loaded','ഉയരത്തിന്റെ ഡാറ്റ ലഭിച്ചു'):tr('Illustrative elevation profile','ഏകദേശ ഉയരങ്ങൾ')
 const description=tr('Drag to orbit and tilt. Choose Pan or hold Shift to move. Pinch or scroll to zoom. Pick a place or a path to go closer. Tap a pilgrim to inspect their journey.',
  'കാഴ്ച തിരിക്കാൻ വലിക്കുക. നീക്കാൻ പാൻ തിരഞ്ഞെടുക്കുക. അടുത്തുകാണാൻ രണ്ട് വിരലുകൾ അകത്തുക. യാത്ര അറിയാൻ തീർഥാടകനെ തിരഞ്ഞെടുക്കുക.')
 const limits=tr('The height is the approximate ground level at the centre. Routes, buildings, elevation between landmarks and individual positions are illustrative. The simulation uses its own path lengths and travel times. Do not use this view for navigation.',
  'കേന്ദ്രത്തിലെ ഉയരം ഏകദേശമാണ്. വഴികളും കെട്ടിടങ്ങളും ആളുകളുടെ സ്ഥാനവും ഉദാഹരണങ്ങളാണ്. വഴി കണ്ടെത്താൻ ഉപയോഗിക്കരുത്.')
 const source=officialLink('https://github.com/tilezen/joerd/blob/master/docs/attribution.md','Mapzen Terrain Tiles')+' · SRTM data courtesy of the U.S. Geological Survey · © '+officialLink('https://www.openstreetmap.org/copyright','OpenStreetMap contributors')
 const connection=tr('Loading terrain requests six public tiles for this region from AWS. The built-in profile is available offline.','ഭൂപ്രകൃതി വിവരങ്ങൾക്ക് AWS-ൽ നിന്ന് ആറ് ചിത്രങ്ങൾ ലഭ്യമാക്കും. ഓഫ്‌ലൈനിലും മാതൃക ലഭ്യമാണ്.')
 modal(tr('Terrain & controls','ഭൂപ്രകൃതിയും നിയന്ത്രണങ്ങളും'),'<h3>'+state+'</h3>'+elevationProfiles()+'<p>'+description+'</p>'+note(limits)+'<p class="small">'+connection+'</p><p class="small">'+source+'</p>',but('close','Close')+(ready||mountain.status==='loading'?'':but('loadTerrain',tr('Load terrain','ഭൂപ്രകൃതി ലഭ്യമാക്കുക'),'primary')))
 $('profileRoute').onchange=e=>$('altChart').innerHTML=routeProfile(...profileRoutes[Number(e.target.value)])
}
function mountainControls(){
 const m=mountain
 $('terrainTools').hidden=$('terrainBadge').hidden=!m.enabled
 for(const [id,enabled] of [['mapPlan',!m.enabled],['map3D',m.enabled],['orbitMode',m.mode==='orbit'],['panMode',m.mode==='pan']]){
  $(id).setAttribute?.('aria-pressed',String(enabled))
  $(id).className=enabled?'chosen':''
 }
 $('orbitMode').textContent=tr('Orbit','തിരിക്കുക')
 $('panMode').textContent=tr('Pan','നീക്കുക')
 $('trailView').textContent=tr('Ascent','കയറ്റം')
 $('scaleValue').setAttribute?.('aria-label',m.enabled?tr('3D camera distance','ക്യാമറയുടെ ദൂരം'):tr('Map zoom','ഭൂപടത്തിന്റെ വലുപ്പം'))
 const tips=m.enabled?tr('3D. Drag to orbit, Shift-drag to pan, scroll or pinch to zoom. Use arrow keys to move.','കാഴ്ച തിരിക്കാൻ വലിക്കുക. നീക്കാൻ പാൻ തിരഞ്ഞെടുക്കുക.'):'Full route. Scroll or pinch to zoom, drag to pan. Use plus, minus, arrows and 0 for the whole route.'
 canvas.setAttribute?.('aria-label',tips)
 if(m.enabled)terrainBadge()
}
function setMountain(enabled){
 const m=mountain
 if(enabled===m.enabled)return
 flight=null;drag=null;gesture=null;lastTap=null;touches.clear()
 m.enabled=enabled
 if(enabled){
  $('locator').hidden=true
  if(!m.revision)buildMountain()
  if(detail)mountainFocus(current)
  else if(!m.visited)mountainFocus('temple')
  else if(m.focused==='all')mountainFull()
  m.visited=true
  if(window.location?.origin==='https://techneram.github.io'&&m.status==='idle')loadRelief()
 }else{
  if(detail)focusPlace(current)
  else fitRoute()
  m.cache=null
 }
 mountainControls();activeButtons();invalidate()
}
function mountainTarget(point,distance,k,yaw=.31,pitch=.62){
 const m=mountain
 m.x=point[0];m.y=point[1];m.z=point[2];m.distance=distance
 m.pitch=pitch;m.yaw=yaw;m.focused=k
 lastMove=-200;bufferDirty=true
 $('bubble').style.display='none'
 activeButtons()
}
function mountainFocus(k){
 const m=mountain
 const close=m.focused===k&&m.distance<390&&m.visited
 const p=m.stops[k]
 if(k==='temple')return mountainTarget(atBase('temple',0,close?29:35,8),close?91:189,k,.34,.55)
 if(k==='pamba')return mountainTarget(atBase('pamba',-12,close?15:-18,1),close?114:355,k,-.37,.8)
 if(k==='nil')return mountainTarget(atBase('nil',0,close?38:3,2),close?132:369,k,.28,.86)
 if(k==='steps')return mountainTarget(atBase('temple',0,60,5),close?27:64,k,.18,.47)
 mountainTarget([p[0],p[1],p[2]+1],close?38:siteFor[k]?88:120,k)
}
function mountainFull(){
 const fit=Math.min(viewport.height*1.17/viewport.width,1.35)
 mountainTarget([-11900,-970,430],Math.max(24600,34200*fit),'all',0,1.17)
}
function mountainAscent(){
 const fit=Math.min(viewport.height*1.17/viewport.width,1.35)
 mountainTarget([-620,930,362],Math.max(3790,3210*fit),'ascent',.16,.9)
}
function mountainStart(x,y,distance=1){
 const {yaw,pitch}=mountain
 return {x,y,distance,yaw,pitch,range:mountain.distance,ground:terrainHeight(mountain.x,mountain.y),
  origin:[mountain.x,mountain.y,mountain.z],lens:cameraLens(mountain,viewport.width,viewport.height)}
}
function moveMountain(action,x,y,factor=1,pan=false){
 const m=mountain
 if(pan){
  const a=action.lens.planePoint(action.x,action.y)
  m.distance=clamp(action.range/factor,mountainMin,mountainMax)
  const b=cameraLens({...m,x:action.origin[0],y:action.origin[1]},viewport.width,viewport.height).planePoint(x,y)
  m.x=clamp(action.origin[0]+a[0]-b[0],-28500,5350)
  m.y=clamp(action.origin[1]+a[1]-b[1],-13500,10500)
  m.z=terrainHeight(m.x,m.y)+clamp(action.origin[2]-action.ground,0,10)
 }else{
  m.yaw=action.yaw+(x-action.x)*.007
  m.pitch=clamp(action.pitch+(y-action.y)*.006,.32,1.47)
 }
 if(m.focused==='all'||m.focused==='ascent'){m.focused=null;activeButtons()}
 lastMove=performance.now();bufferDirty=true;$('bubble').style.display='none'
}
function mountainZoom(factor,x=viewport.width*.5,y=viewport.height*.46){
 moveMountain(mountainStart(x,y),x,y,factor,true)
}
function mountainLabels(frame){
 const m=mountain
 boxes=[];markers=[];reserved=[]
 for(const id of ['zoom','layers','tracked','mapTools','terrainTools','terrainBadge']){
  const node=$(id)
  if(!node.hidden)reserved.push({x:node.offsetLeft,y:node.offsetTop,w:node.offsetWidth,h:node.offsetHeight})
 }
 if(m.distance<230&&!heat&&!guards){
  if(labelsOn){
   let k,best=Math.min(m.distance,110)
   for(const id of visibleIds()){
    const p=m.stops[id],gap=Math.hypot(p[0]-m.x,p[1]-m.y)
    if(gap<best){k=id;best=gap}
   }
   if(k){
    const title=translate(lab[k][0])+' · '+fmt(sim.places[k].here)
    font(12,650)
    const w=Math.ceil(ctx.measureText(title).width)+22
    const x=10,y=$('layers').offsetTop-37
    if(labelSpace(x,y,w,28)){
     card(x,y,w,28,7,'#0c423bea')
     textAt(title,x+11,y+14,12,650,white)
     boxes.push({x,y,k,w,h:28,px:x+w/2,py:y+14})
    }
   }
  }
  return
 }
 const priority=new Set([...(detail?[current]:[]),...largeNodes,'erum','sath','road','pul','check','mar','appa','ghat','swamy',...ids])
 for(const k of priority){
  if(!edgeVisible(k))continue
  const p=frame.project(m.stops[k])
  if(!frame.visible(p,0))continue
  const x=p[0]/frame.scale,y=p[1]/frame.scale
  if(markers.some(q=>Math.hypot(q.x-x,q.y-y)<(viewport.width<600?21:29)))continue
  markers.push({k,x,y})
 }
 for(const {k,x,y} of markers)drawMarker(k,x,y)
 for(const {k,x,y} of markers){
  if(!labelsOn)continue
  const value=heat?percent(sim.places[k].here,sim.cfg.places[k].cap):viewport.width<600&&!sites[k]?'':fmt(sim.places[k].here)
  placeTag({k,px:x,py:y,title:lab[k][0],value,dx:0,dy:-36})
 }
}
function drawMountain(){
 const m=mountain,{width,height,dpr}=viewport
 const scale=Math.min(Math.max(1.26,dpr),1.75,Math.sqrt(1550000/(width*height)))
 const w=Math.round(width*scale),h=Math.round(height*scale)
 if(!m.cache||m.cache.w!==w||m.cache.h!==h)m.cache=new MountainFrame(w,h,scale)
 const frame=m.cache
 ctx=canvas.getContext('2d')
 ctx.save();ctx.scale(dpr,dpr);ctx.lineJoin='round';ctx.lineCap='round'
 frame.start(m)
 sharpen=terrainMoving()
 const key=[m.revision,m.x,m.y,m.z,m.yaw,m.pitch,m.distance,sharpen,altVisible()].join(',')
 if(frame.key!==key){drawMountainStatic(frame);frame.key=key}
 else frame.restore()
 const phase=running||frac>0?frac:1
 if(!live.active||peopleOn)mountainPopulation(frame,phase)
 frame.finish()
 traceRoutes3D(frame)
 if(live.active){paintRain(localRain());drawLiveLabels(frame)}
 else{paintRain(localRain());mountainLabels(frame);drawIncidents(frame)}
 const person=sim.traces.get(focusTrace)
 if(person){
  const p=frame.project(personPoint3D(person,phase))
  if(frame.visible(p,12)){
   const x=p[0]/scale,y=p[1]/scale
   dot(x,y,13,'#ffad00ac');dot(x,y,9,'#94394d');icon('walk',x,y,14,white,2.4)
  }
 }
 ctx.restore()
 const amount=m.distance>=1000?num(m.distance/1000,1)+' km':fmt(m.distance)+' m'
 if($('scaleValue').textContent!==amount)$('scaleValue').textContent=amount
 $('zoomIn').disabled=m.distance<=mountainMin
 $('zoomOut').disabled=m.distance>=mountainMax
 terrainBadge()
}
