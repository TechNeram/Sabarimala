// Resolve a figure from its actual simulation state. Share the queue layout
// with the plan view. Route distance is the fraction of the model path.
function walk3D(p,f){
 const l=sim.paths[p.path]
 const progress=(p.prev+(p.pos-p.prev)*f)/l.length
 const lateral=(p.lane-(l.lanes.length-1)/2)*Math.min(.85,4.8/l.lanes.length)
 return mountain.paths[p.path].at(progress,lateral)
}
function ride3D(v,f){
 return mountain.paths[v.from].at((v.prev+(v.progress-v.prev)*f)/v.minutes,1.8)
}
function queue3D(k,kind,i,n,q,f){
 const p=atBase(siteFor[k]||k,...localQueuePoint(k,kind,i,n,q.out,queueShift(q,f)))
 p[2]+=.13
 return p
}
function personPoint3D(p,f){
 if(p.path)return walk3D(p,f)
 if(p.ride)return ride3D(p.ride,f)
 if(p.at==='exit')return mountain.stops.home
 let point
 stationGroups(p.at,(kind,q,active)=>{
  if(point)return
  const size=active?.size||0
  const i=q.a.indexOf(p,q.i)
  const rank=i>=0?i-q.i+size:active?.has(p)?[...active].indexOf(p):-1
  if(rank>=0)point=queue3D(p.at,kind,rank,q.n+size,q,f)
 })
 return point||mountain.stops[p.at]
}
function pilgrim3D(frame,p,pos,base,f,officer=false){
 const [x,y,z,angle=-Math.PI/2]=pos
 const scale=p.age===0?.76:p.age===3?.93:1
 const unit=base[3]*scale
 const body=officer?'#af8854':clothes[p.id%clothes.length]
 const shadow=pigment('#705f46'),garment=pigment(body),hair=pigment('#242227')
 const skin=pigment(['#8b462d','#bd7652','#995333','#87432c'][p.id%4])
 const torso=frame.project([x,y,z+1.12*scale])
 if(unit<3.4){
  frame.disc(torso,Math.max(1,unit*.35),Math.max(1.3,unit*.65),garment,.11)
  return
 }
 const depth=frame.baseDepth[Math.floor(torso[1])*frame.w+Math.floor(torso[0])]
 if(depth&&depth>1/(torso[2]-.32))return
 frame.disc(base,unit*.35,unit*.18,shadow,.09)
 const forward=cos(angle)*scale,side=sin(angle)*scale
 const joint=(a,b,h)=>frame.project([x+a*forward-b*side,y+a*side+b*forward,z+h*scale])
 const stride=p.path&&!p.stopped?sin((sim.t-1+f)*8.87+p.id*3.3):0
 const head=joint(.055,0,1.58+.035*Math.abs(stride))
 if(unit>7.5){
  for(const sign of [-1,1]){
   const step=stride*sign
   const foot=joint(.32*step,.11*sign,.06+Math.max(0,-step)*.14)
   const knee=joint(.16*step+.085,.11*sign,.47)
   frame.beam(foot,knee,.118*unit,skin)
   frame.beam(knee,joint(0,.105*sign,.85),.205*unit,garment)
   frame.beam(joint(.075,.2*sign,1.36),joint(.05-.22*step,.25*sign,.83),.112*unit,skin)
  }
 }else frame.beam(base,torso,unit*.25,skin)
 frame.beam(joint(0,0,.55),joint(0,0,.96),unit*.435,garment)
 frame.beam(joint(0,0,.89),joint(.055,0,1.4),unit*.415,officer?garment:p.id%3?garment:skin)
 frame.disc(joint(.04,0,1.37),.235*unit,.122*unit,tint(body,1.36),.09)
 if(unit>8&&!officer){
  frame.beam(joint(.135,.16,1.4),joint(.17,-.15,.93),unit*.078,pigment(p.id%4?'#c77625':'#f2dcc0'),.1)
 }
 frame.disc(head,.135*unit,.16*unit,skin,.1)
 frame.disc(joint(.025,0,1.68),unit*.14,unit*.11,officer?pigment('#715431'):hair,.13)
 if(!officer&&p.id%3===1&&p.at!=='home'){
  frame.disc(joint(.02,0,1.85),unit*.21,unit*.135,pigment(p.id%2?'#d58233':'#2a3948'),.14)
 }
 if(!officer&&unit/frame.scale>=3)personHits.push({p,k:p.path?pathStart(p.path):p.at,px:torso[0]/frame.scale,py:torso[1]/frame.scale,r:clamp(.38*unit/frame.scale,4,14)})
}
function shuttle3D(frame,point,k){
 const [x,y,z,yaw]=point
 const size=frame.project(point)[3]
 const a=cos(yaw),b=sin(yaw)
 const vertex=(u,v,h)=>frame.project([x+a*u-b*v,y+b*u+a*v,z+h])
 const panel=(p,q,r,s,col)=>{
  frame.triangle(p,q,r,pigment(col))
  frame.triangle(r,s,p,pigment(col))
 }
 const L=k==='road'?2.4:5,W=L>3?1.24:1,H=L>3?3.1:1.8
 for(const side of [-1,1]){
  const face=(u,v,h)=>vertex(u*side,v*side,h)
  const strip=(h,t,col)=>{
   panel(face(-L,W,h),face(L,W,h),face(L,W,t),face(-L,W,t),col)
   panel(face(L,W,h),face(L,-W,h),face(L,-W,t),face(L,W,t),col)
  }
  strip(.24,H*.48,L>3?'#a9412a':'#455e76')
  strip(H*.48,H*.59,'#eee6c1')
  strip(H*.59,H*.93,'#23424d')
  strip(H*.93,H,'#bcbeb4')
  if(size>2.6)for(let i=-L;i<=L;i+=1.32)frame.beam(face(i,W,.59*H),face(i,W,H),.13*size,pigment('#c9c0a8'),.02)
 }
 panel(vertex(-L,-W,H),vertex(-L,W,H),vertex(L,W,H),vertex(L,-W,H),'#faf4e7')
}
function parkedVehicles3D(frame){
 for(const k of ['nil','pamba']){
  const pos=mountain.anchors[k],a=frame.project(pos)
  if(!frame.visible(a,160*a[3])&&Math.hypot(pos[0]-mountain.x,pos[1]-mountain.y)>220||a[3]<.29)continue
  const key=k+'Parking',stamp=sim.parked+','+sim.cfg.parking+','+sim.cfg.buses
  let mesh=mountain.meshes[key]
  if(!mesh||mesh.stamp!==stamp){
   mesh=new SiteGeometry(pos)
   try{meshBuilder=mesh;localVehicles(k)}finally{meshBuilder=null}
   mesh.stamp=stamp
   mountain.meshes[key]=mesh
  }
  mesh.draw(frame,a[2])
 }
}
function mountainPopulation(frame,f){
 parkedVehicles3D(frame)
 personHits.length=0
 const occupied=new Set()
 function drawOne(p,pos,officer=false){
  const a=frame.project(pos)
  if(!frame.visible(a,a[3]*2))return
  const gap=Math.max(2.5,a[3]*.36)
  const cell=Math.floor(a[0]/gap)*100000+Math.floor(a[1]/gap)
  if(!officer&&occupied.has(cell))return
  occupied.add(cell)
  pilgrim3D(frame,p,pos,a,f,officer)
 }
 for(const k of visibleIds()){
  const site=siteFor[k]||k,pos=mountain.stops[k],center=frame.project(pos)
  const radius=platformRadius(site)*1.25
  if(!frame.visible(center,center[3]*radius)&&Math.hypot(pos[0]-mountain.x,pos[1]-mountain.y)>radius)continue
  if(guards)for(let i=0;i<Math.min(24,sim.cfg.places[k].police);i++){
   drawOne({id:i,age:1},[pos[0]-8+i%12*1.3,pos[1]+5+Math.floor(i/12)*1.3,pos[2]+.12],true)
  }
  if(!peopleOn||!sim.places[k].here||center[3]<.22)continue
  stationGroups(k,(kind,q,active)=>{
   const size=active?.size||0,n=q.n+size
   if(!n)return
   const stride=Math.max(1,Math.ceil(n/clamp(130*center[3],30,1900)))
   if(active){
    let i=0
    for(const p of active){if(i%stride===0)drawOne(p,queue3D(k,kind,i,n,q,f));i++}
   }
   for(let i=0;i<q.n;i+=stride)drawOne(q.a[q.i+i],queue3D(k,kind,i+size,n,q,f))
  })
 }
 if(!peopleOn)return
 for(const l of Object.values(sim.paths)){
  if(!l.count||!edgeVisible(l.id))continue
  const trail=mountain.paths[l.id]
  const gap=2.4*mountain.distance/frame.lens.focal*l.length/trail.length
  for(const lane of l.lanes){
   let prev=Infinity
   for(let i=lane.i;i<lane.a.length;i++){
    const p=lane.a[i]
    if(prev-p.pos<gap)continue
    prev=p.pos
    drawOne(p,walk3D(p,f))
   }
  }
 }
 for(const k of roadKeys){
  let last=Infinity
  for(const v of sim.places[k].link){
   const pos=ride3D(v,f),p=frame.project(pos)
   if(!frame.visible(p,p[3]*7)||Math.abs(last-v.progress)*mountain.paths[k].length/v.minutes<Math.max(11,5/p[3]))continue
   last=v.progress
   if(p[3]<.44)frame.disc(p,2.2,1.6,pigment('#e4ba68'),.6)
   else shuttle3D(frame,pos,k)
  }
 }
}
