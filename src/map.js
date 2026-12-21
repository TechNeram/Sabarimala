let viewBounds,backdrop,backdropKey='',sharpen=false,lastMove=0
const sketches=new Map()
function inFrame([left,top,right,bottom],pad=0){
 return right+pad>=viewBounds[0]&&left-pad<=viewBounds[2]&&bottom+pad>=viewBounds[1]&&top-pad<=viewBounds[3]
}
function nearFrame(x,y,r){return inFrame([x,y,x,y],r)}
function visibleSite(k){
 const {x,y}=sites[k]
 return nearFrame(x,y,130)
}
function worldTransform(){
 ctx.translate(viewport.x,viewport.y)
 ctx.scale(mapScale(),mapScale())
 ctx.translate(-camera.x,-camera.y)
}
function atSite(k,draw){
 const {x,y,level}=sites[k]
 ctx.save()
 ctx.translate(x,y);ctx.scale(1/level,1/level);ctx.translate(-cx,-cy)
 draw(k)
 ctx.restore()
}
function drawBuildings(k){
 const before=peopleOn
 peopleOn=false
 if(sites[k])plantFringe(k)
 if(k==='temple')precinct()
 else if(sites[k])hubGround(k)
 else campGround(k)
 peopleOn=before
}
function drawLocation(k,native){
 // Reuse a transparent drawing during navigation. At close range redraw the
 // visible geometry at display resolution once the camera comes to rest.
 const site=sites[k]
 if(native){
  if(site)atSite(k,drawBuildings)
  else drawBuildings(k)
  return
 }
 const {x,y,level}=site||camps[k]
 const scale=site?1:6,w=site?960:34,h=site?695:30
 const left=(site?cx:x)-w,top=(site?cy:y)-h
 if(!sketches.has(k)){
  sketches.set(k,makeSurface(w*2*scale,h*2*scale,()=>{
   ctx.scale(scale,scale);ctx.translate(-left,-top)
   drawBuildings(k)
  }))
 }
 ctx.drawImage(sketches.get(k),x-w/(level||1),y-h/(level||1),2*w/(level||1),2*h/(level||1))
}
let distantWoods
function paintBackground(){
 const s=mapScale()
 const still=!flight&&performance.now()-lastMove>110
 sharpen=s>1.6&&!still
 const native=s*viewport.dpr>5&&still
 const key=[canvas.width,canvas.height,camera.x,camera.y,camera.zoom,native,altVisible()].join(',')
 if(key===backdropKey)return
 const previous=ctx
 if(!backdrop||backdrop.width!==canvas.width||backdrop.height!==canvas.height){
  backdrop=document.createElement('canvas');backdrop.width=canvas.width;backdrop.height=canvas.height
 }
 ctx=backdrop.getContext('2d')
 ctx.save()
 ctx.scale(viewport.dpr,viewport.dpr);ctx.lineCap='round';ctx.lineJoin='round'
 worldTransform()
 if(s<=1.6||(!still&&s<5)){
  if(!distantWoods)distantWoods=makeSurface(2600,1900,()=>{
   ctx.scale(1.25,1.25);ctx.translate(80,230)
   drawLandscape([-80,-230,2000,1290])
  })
  ctx.fillStyle='#a4bd92';ctx.fillRect(...viewBounds.slice(0,2),viewport.width/s,viewport.height/s)
  ctx.drawImage(distantWoods,-80,-230,2080,1520)
 }else drawLandscape(viewBounds)
 routeGround()
 for(const k of largeNodes)if(visibleSite(k))drawLocation(k,native)
 for(const k of visibleIds())if(camps[k]&&nearFrame(...xy[k],34))drawLocation(k,native)
 if(routeOn)drawLines()
 ctx.restore()
 ctx=previous;backdropKey=key
}
function drawLines(){
 const s=mapScale(),z=camera.zoom
 for(const [k,edge] of Object.entries(edges)){
  if(!edgeVisible(k)||!inFrame(edge.bounds,5))continue
  const width=vehicleLink(k)?4.8:3.1
  const local=siteFor[k]&&siteFor[k]===siteFor[loc[k][2]]
  if(local&&(z<2.5||z>=12&&['temple','steps','malik'].includes(k)))continue
  ctx.save()
  ctx.globalAlpha=clamp(1-(z-2)/14,local?.35:.50,1)
  const w=(width+Math.min(1.8,(z-1)*.24))/s
  line(edge.p,'#1f382b6e',w+3.7/s)
  line(edge.p,'#fffdf0',w+2.5/s)
  line(edge.p,edgeColor(k),w)
  const step=Math.max(4,clamp(52*s,32,98)/s)
  for(let d=step*.5;d<edge.dist;d+=step){
   const [x,y,a]=edge.at(d/edge.dist)
   if(!nearFrame(x,y,4/s))continue
   ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(1/s,1/s)
   line([[-2,-2.6],[.6,0],[-2,2.6]],white,1.55)
   ctx.restore()
  }
  ctx.restore()
 }
}
function drawMarker(k,x,y){
 const active=k===current&&detail,large=!!sites[k]
 const amount=sim.places[k].here
 const color=heat?pressure(k):large?green:linkColor(k)
 if(heat){
  const r=16+Math.min(1,amount/sim.cfg.places[k].cap)*33
  const g=ctx.createRadialGradient(x,y,0,x,y,r)
  g.addColorStop(0,color+'ae');g.addColorStop(1,color+'00')
  dot(x,y,r,g)
 }
 const warning=outlook.rows[k]
 if(warning.rank){
  const c=warningColors[warning.rank]
  dot(x,y,14,c+'47')
  dot(x+8,y-8,9,white);dot(x+8,y-8,7,c)
  textAt('!',x+8,y-8,11,700,white,'center')
 }
 if(active)dot(x,y,11,'#ffba48a6')
 const r=camera.zoom>=5?3.4:large?5.7:4
 dot(x,y,r+2.8,'#1a3d314d');dot(x,y,r+1.75,white);dot(x,y,r,color)
 if(guards&&sim.cfg.places[k].police){
  rect(x-18,y+9,36,18,5,'#183d61');icon('shield',x-10,y+18,12,white)
  textAt(sim.cfg.places[k].police,x+7,y+18,11,600,white,'center')
 }
}
// Label placement is done in CSS pixels. The hit boxes use exactly these bounds.
let markers=[],reserved=[]
function labelSpace(x,y,w,h){
 if(x<5||y<5||x+w>viewport.width-5||y+h>viewport.height-7)return false
 const crosses=b=>x+w+4>b.x&&x<b.x+b.w+4&&y+h+3>b.y&&y<b.y+b.h+3
 return !boxes.some(crosses)&&!reserved.some(crosses)
}
function placeTag(item){
 const {k,px,py,title:caption,value,dx,dy,symbol}=item
 const title=translate(caption)
 const selected=detail&&k===current&&!symbol
 const big=!!sites[k]&&!symbol,primary=big||selected
 const compact=viewport.width<600
 const size=(big?14:12)+(compact?-1:0)
 const h=big?31:26,iconWidth=symbol?19:0
 font(size,700)
 const w=Math.ceil(ctx.measureText(title).width+(value?ctx.measureText(value).width+11:0)+20+iconWidth)
 const positions=[[dx,dy],[0,-h-8],[0,h+8],[-w/2-15,0],[w/2+15,0],[-w/2-7,-h],[w/2+7,h]]
 for(const [u,v] of positions){
  const x=clamp(px+u-w/2,6,viewport.width-w-6),y=py+v-h/2
  if(!labelSpace(x,y,w,h))continue
  if(markers.some(m=>m.x>x-8&&m.x<x+w+8&&m.y>y-8&&m.y<y+h+8))continue
  const end=[clamp(px,x+6,x+w-6),clamp(py,y+4,y+h-4)]
  line([[px,py],end],'#fffff7d4',2.6);line([[px,py],end],'#284f40b0',1.05)
  if(symbol)dot(px,py,3.5,green)
  card(x,y,w,h,7,primary?'#094d41fa':'#ffffffF7')
  if(symbol)icon(symbol,x+15,y+h/2,15,green)
  textAt(title,x+10+iconWidth,y+h/2,size,600,primary?white:ink)
  if(value)textAt(value,x+w-10,y+h/2,size,700,primary?'#ffe29b':heat?pressure(k):green,'right')
  boxes.push({x,y,w,h,k,kind:item.kind,px,py})
  return
 }
}
function drawFacilities(){
 function facility(k,p,title,symbol,kind,dx,dy){
  const [px,py]=projectScreen(...p)
  if(px<0||py<0||px>viewport.width||py>viewport.height)return
  const d=sim.places[k].stops[kind]
  const unitCount=sim.cfg.places[k].units[kind]*(['scan','security','verify'].includes(kind)?5:1)
  const value=d?fmt(d.using)+' / '+fmt(unitCount):kind==='spot'?fmt(sim.spotQ.n)+' waiting':kind==='park'?fmt(sim.parked)+' / '+fmt(sim.cfg.parking):kind==='bus'?fmt(sim.cfg.buses):''
  placeTag({k,px,py,title,value,dx,dy,symbol,kind})
 }
 for(const k of largeNodes){
  if(!visibleSite(k))continue
  for(const [title,symbol,p,id,kind,dx,dy] of siteFacilities(k)){
   facility(id,sitePoint(k,p),title,symbol,kind,dx*.77,dy*.8)
  }
 }
 if(mapScale()<8)return
 for(const k of visibleIds()){
  if(!camps[k]||!nearFrame(...xy[k],30))continue
  atCamp(k,({services})=>{
   for(const {kind,x,y,height} of services){
    facility(k,move(x,y,height+2),facilityTitle(kind),facilityIcons[kind],kind,x*3,-43)
   }
  })
 }
}
const nearbyText={
 temple:['Ayyappa Temple',-8,-76],nil:['Nilakkal',-52,-61],pamba:['Pamba',-69,-54],
 ghat:['Triveni ghats',-100,-48],home:['Departure',-48,49],back:['Return buses',58,58],
 steps:['18 holy steps',-102,-7],hall:['Nadapanthal',-92,41],prasad:['Prasadam',-74,-53],
 malik:['Malikappuram',-4,-54],chan:['Return flyover',99,6]
}
function drawNames(){
 boxes=[];markers=[];reserved=[]
 for(const id of ['zoom','layers','tracked','locator','mapTools']){
  const node=$(id)
  if(node.hidden)continue
  reserved.push({x:node.offsetLeft,y:node.offsetTop,w:node.offsetWidth,h:node.offsetHeight})
 }
 const priority=new Set([...(detail?[current]:[]),...largeNodes,...outlook.alerts.map(row=>row.k),'erum','sath','road','check','pul','mar','swamy',...ids])
 for(const k of priority){
  if(!edgeVisible(k))continue
  const [x,y]=projectScreen(...xy[k])
  if(x<0||y<0||x>viewport.width||y>viewport.height)continue
  if(siteFor[k]&&!sites[k]&&mapScale()<1.9&&!(detail&&current===k)&&!outlook.rows[k].rank)continue
  markers.push({k,x,y})
 }
 for(const {k,x,y} of markers)drawMarker(k,x,y)
 for(const {k,x,y} of markers){
  if(!labelsOn&&!(detail&&current===k))continue
  const local=mapScale()>3&&nearbyText[k]
  const [title,u,v]=local||lab[k]
  if(viewport.width<540&&camera.zoom<1.8&&!sites[k]&&!['erum','sath','mar','road'].includes(k)&&current!==k)continue
  const value=heat?percent(sim.places[k].here,sim.cfg.places[k].cap):viewport.width<600&&camera.zoom<2&&!sites[k]?'':fmt(sim.places[k].here)
  let dx=u*.78,dy=v*.77
  if(camps[k]&&mapScale()>7){dx=-63;dy=-39}
  placeTag({k,px:x,py:y,title,value,dx,dy})
 }
 if(labelsOn&&mapScale()>3.4)drawFacilities()
 if(labelsOn&&camera.zoom<2.5){
  const [x,y]=projectScreen(577,540)
  if(labelSpace(x-46,y-11,92,23)){
   ctx.save();ctx.translate(x,y);ctx.rotate(.14);textAt('Pamba River',0,0,11,600,'#154b50','center');ctx.restore()
  }
 }
}
function drawLocator(){
 const mini=$('locator')
 mini.hidden=camera.zoom<2
 if(mini.hidden)return
 const old=ctx
 ctx=mini.getContext('2d')
 ctx.save();ctx.setTransform(mini.width/routeFrame.width,0,0,mini.height/routeFrame.height,0,0)
 ctx.translate(-L,-topH)
 ctx.fillStyle='#edf3e8';ctx.fillRect(L,topH,routeFrame.width,routeFrame.height)
 line(river,'#b6dcdc',27)
 for(const [k,e] of Object.entries(edges))if(edgeVisible(k))line(e.p,edgeColor(k),15)
 for(const k of largeNodes){dot(...xy[k],31,white);dot(...xy[k],21,green)}
 const [x,y,u,v]=viewBounds
 const w=Math.max(58,u-x),h=Math.max(58,v-y)
 ctx.fillStyle='#044d372a';ctx.fillRect((x+u-w)/2,(y+v-h)/2,w,h)
 ctx.strokeStyle='#0e4b3d';ctx.lineWidth=14;ctx.strokeRect((x+u-w)/2,(y+v-h)/2,w,h)
 ctx.restore();ctx=old
}
function draw(){
 if(mountain.enabled)return drawMountain()
 viewBounds=[...worldPoint(0,0),...worldPoint(viewport.width,viewport.height)]
 ctx=canvas.getContext('2d')
 paintBackground()
 ctx.drawImage(backdrop,0,0)
 ctx.save();ctx.scale(viewport.dpr,viewport.dpr)
 ctx.lineJoin='round';ctx.lineCap='round'
 ctx.save();worldTransform()
 const phase=running||frac>0?frac:1
 if(!live.active||peopleOn)drawPopulation(phase)
 ctx.restore()
 if(live.active){paintRain(localRain());drawLocator();drawLiveLabels()}
 else{paintRain(localRain());drawLocator();drawNames();drawIncidents();showTracker(phase)}
 ctx.restore()
 const amount=(Math.round(camera.zoom*10)/10)+'×'
 if($('scaleValue').textContent!==amount)$('scaleValue').textContent=amount
 $('zoomIn').disabled=camera.zoom>=maxZoom
 $('zoomOut').disabled=camera.zoom<=1
}
