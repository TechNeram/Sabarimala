// Each displayed figure resolves to a member of a queue, a service, or a path.
// Dimensions below belong to the drawing. The simulation never reads screen units.
const queuePlans={
 nil:{gate:[32,12,35,11],booking:[-125,61,26,29],scan:[-24,45,54,42],food:[-93,86,45,8],rest:[-63,95,50,8],wc:[5,92,36,9],aid:[93,82,31,8],water:[93,112,33,8]},
 home:{gate:[-121,41,62,11]},
 pamba:{gate:[-59,19,72,31],food:[-116,56,32,9],rest:[-56,82,54,10],water:[53,-123,29,12],wc:[105,4,19,15],aid:[76,26,25,10]},
 ghat:{gate:[-79,-6,67,9],bath:[-65,-24,76,15,2.5],water:[17,-6,14,8]},
 back:{gate:[23,65,17,49],water:[1,53,19,7]},
 hall:{gate:[-15,84,30,51],security:[-42,80,10,49],water:[-63,118,16,6],wc:[71,156,34,15],aid:[72,97,30,10]},
 steps:{gate:[-7,70,14,13]},
 temple:{gate:[33,-30,8,74,8.6],darshan:[-33,34,64,15,8.6],water:[-43,-24,8,39,8.6],aid:[-43,15,8,29,8.6]},
 malik:{gate:[34,-115,28,10,2.4],food:[11,-171,55,11],water:[35,-138,6,19,2.4],wc:[78,-149,17,15],rest:[35,-102,32,27]},
 prasad:{gate:[-56,86,31,8],prasadam:[-54,67,21,18]},
 chan:{gate:[51,54,4,51,7.1],water:[46,106,6,8,7]}
}
for(const [k,c] of Object.entries(camps)){
 let gate=[-14,6,28,11]
 if(k==='mar'||k==='sara')gate=[-21,8,42,13]
 if(k==='check')gate=[-23,9,46,11]
 if(['sath','mukku','azh','koyi'].includes(k))gate=[-12,10,23,9]
 const plan={gate,booking:[-38,7,20,12]}
 for(const {kind,x,y} of c.services)plan[kind]=[x-6.5,y+6,13,8]
 queuePlans[k]=plan
}
function stationGroups(k,visit){
 const s=sim.places[k]
 visit('gate',s.ready)
 if(k==='nil')visit('booking',sim.spotQ)
 if(k==='road')visit('booking',sim.bookQ)
 for(const kind of s.order){
  const d=s.stops[kind]
  visit(kind,d.q,d.active)
 }
}
function localQueuePoint(k,kind,rank,count,out=0,shift=0){
 const [x,y,w,d,z=0]=queuePlans[k][kind]
 const bays=(k==='mar'||k==='sara')&&kind==='gate'
 const cols=Math.max(1,Math.floor((bays?11:w)/1.1))
 const perBay=bays?Math.ceil(Math.max(count,sim.cfg.places[k].cap)/3):Math.max(1,count)
 const bay=Math.floor(rank/perBay),local=rank%perBay
 const rows=Math.max(1,Math.ceil(perBay/cols))
 const depth=Math.min(1.12,d/rows)
 const u=x+(bays?1+bay*14:0)+((local+out)%cols+.5)*(bays?11:w)/cols
 const v=y+Math.min(d-.15,(Math.floor(local/cols)+.5+shift/cols)*depth)
 return [u,v,z]
}
function positionInQueue(k,...args){
 const [u,v,z]=localQueuePoint(k,...args)
 const site=siteFor[k],s=site?sc/sites[site].level:camps[k].scale
 const [a,b]=site?[sites[site].x,sites[site].y]:xy[k]
 return [a+s*(cos(rotation)*u-sin(rotation)*v),b+s*(tilt*(sin(rotation)*u+cos(rotation)*v)-sqrt(1-tilt*tilt)*z),s]
}
function walkerPoint(p,f){
 const leg=sim.paths[p.path]
 const progress=(p.prev+(p.pos-p.prev)*f)/leg.length
 const [x,y,a]=edges[p.path].at(progress)
 const scale=Math.min(.56,2.9/leg.lanes.length)
 const offset=(p.lane-(leg.lanes.length-1)/2)*scale
 return [x-sin(a)*offset,y+cos(a)*offset]
}
function vehiclePoint(v,f){
 return edges[v.from].at((v.prev+(v.progress-v.prev)*f)/v.minutes)
}
function personPoint(p,f){
 if(p.path)return walkerPoint(p,f)
 if(p.ride)return vehiclePoint(p.ride,f)
 if(p.at==='exit')return xy.home
 const k=p.at
 let point
 stationGroups(k,(kind,q,active)=>{
  if(point)return
  const size=active?.size||0
  let rank=q.a.indexOf(p,q.i)-q.i
  if(rank>=0)rank+=size
  else if(active?.has(p))rank=[...active].indexOf(p)
  if(rank>=0)point=positionInQueue(k,kind,rank,q.n+size,q.out,queueShift(q,f))
 })
 return point||xy[k]
}
function queueShift(q,f){return q.last===sim.t-1?q.shift*(1-f):0}
const personHits=[]
function drawPerson(p,x,y,size,phase){
 if(!nearFrame(x,y,size*2.3))return
 const s=mapScale(),scale=size*(p.age===0?.77:p.age===3?.93:1)
 if(s*scale<1.38){
  dot(x,y,Math.max(.86/s,scale*.56),p.id%7?'#1e3241':'#bd551e')
  return
 }
 pilgrim(x,y,scale,p.id,phase)
 if(s*scale>=3.2){
  const [u,v]=projectScreen(x,y-scale)
  personHits.push({p,k:p.path?pathStart(p.path):p.at,px:u,py:v,r:clamp(s*scale*.57,4,18)})
 }
}
function drawQueues(k,f){
 const s=mapScale(),group=sim.places[k],figures=[]
 if(!group.here||s<1.6)return
 stationGroups(k,(kind,q,active)=>{
  const size=active?.size||0,n=q.n+size
  if(!n)return
  const cap=Math.min(2200,Math.ceil(8*s*s))
  const stride=Math.max(1,Math.ceil(n/cap))
  const shift=queueShift(q,f)
  const [,,width,depth]=queuePlans[k][kind]
  // Suppress overlapping silhouettes in compressed bays, keeping the front
  // and real queue ranks visible. Exact counts are always available.
  const occupied=new Set()
  function figure(p,i){
   const [x,y,unit]=positionInQueue(k,kind,i,n,q.out,shift)
   if(!nearFrame(x,y,2))return
   const spacing=Math.max(1.7/s,unit*.64)
   const cell=Math.round(x/spacing)*100000+Math.round(y/spacing)
   if(occupied.has(cell))return
   occupied.add(cell)
   const scale=unit*clamp(Math.sqrt(width*depth/n)*1.2,.74,1.02)
   figures.push({p,x,y,scale})
  }
  if(active){
   let i=0
   for(const p of active){if(!(i%stride))figure(p,i);i++}
  }
  for(let i=0;i<q.n;i+=stride)figure(q.a[q.i+i],i+size)
 })
 figures.sort((a,b)=>a.y-b.y)
 for(const item of figures)drawPerson(item.p,item.x,item.y,item.scale,0)
}
function paintPathLoad(l){
 const edge=edges[l.id],n=l.bins.length,s=mapScale()
 const w=clamp(8/s,1.25,12)
 ctx.save();ctx.globalAlpha=s>6?.48:.78;ctx.lineCap='butt'
 for(let i=0;i<n;i++){
  if(!l.bins[i])continue
  const color=pathColour(l,i)
  const pts=[]
  for(let j=0;j<=4;j++){const [x,y]=edge.at((i+j/4)/n);pts.push([x,y])}
  line(pts,color,w)
 }
 ctx.restore()
}
function drawFlows(f){
 const s=mapScale()
 for(const l of Object.values(sim.paths)){
  const edge=edges[l.id]
  if(!l.count||!inFrame(edge.bounds,4))continue
  if(heat)paintPathLoad(l)
  if(!peopleOn)continue
  const size=clamp(2/s,.34,2.4),gap=Math.max(1.8/s,.23)*l.length/edge.dist
  for(let j=0;j<l.lanes.length;j++){
   const lane=l.lanes[j]
   let prev=Infinity
   for(let i=lane.i;i<lane.a.length;i++){
    const p=lane.a[i]
    if(prev-p.pos<gap)continue
    prev=p.pos
    const [x,y]=walkerPoint(p,f)
    drawPerson(p,x,y,size,p.stopped?0:sim.t-1+f)
   }
  }
 }
 if(!peopleOn)return
 for(const k of roadKeys){
  if(!inFrame(edges[k].bounds,9))continue
  let last=-Infinity
  for(const v of sim.places[k].link){
   const [x,y,a]=vehiclePoint(v,f)
   if(Math.abs(last-v.progress)*edges[k].dist/v.minutes<Math.max(4,19/s)&&!v.held)continue
   last=v.progress
   busAt(x,y,a,clamp(.9/s,.21,1))
  }
 }
}
function drawPopulation(f){
 personHits.length=0
 if(camera.zoom>1.5){
  for(const k of largeNodes)if(visibleSite(k))atSite(k,()=>{
   localVehicles(k)
   if(guards)localGuards(k)
  })
  for(const k of visibleIds()){
   if(siteFor[k]?!visibleSite(siteFor[k]):!nearFrame(...xy[k],28))continue
   if(peopleOn)drawQueues(k,f)
   if(guards&&camps[k])campGuards(k)
  }
 }
 drawFlows(f)
}
function drawnPerson(x,y){
 let near,best=Infinity
 for(const hit of personHits){
  const dx=x-hit.px,dy=y-hit.py,d=dx*dx+dy*dy
  if(d<hit.r*hit.r&&d<best){best=d;near=hit}
 }
 return near
}
function showTracker(phase){
 const p=sim.traces.get(focusTrace)
 if(!p)return
 const [x,y]=projectScreen(...personPoint(p,phase))
 dot(x,y,16,'#ffad00a1');dot(x,y,11,white);dot(x,y,9,'#94394d');icon('walk',x,y,14,white,2.4)
}
function centreTracker(){
 const p=sim.traces.get(focusTrace)
 if(!p)return
 if(mountain.enabled)return mountainTarget(personPoint3D(p,1),36,p.path?pathStart(p.path):p.ride?.from||p.at)
 const [x,y]=personPoint(p,1)
 flyTo(x,y,Math.max(camera.zoom,24))
}
function inspectPerson(p){
 if(!p.log){
  p.log=[];p.selectedAt=sim.t;sim.traces.set(p.id,p)
  sim.write(p,'Selected on map · '+p.at.split('>').map(names).join(' to '))
 }
 trace(p.id)
}
