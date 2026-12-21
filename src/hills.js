// Terrain is sampled in progressively larger cells away from the camera
// target. The ground is graded into small level pads for the built areas.
function forestCrown(frame,p,r,index){
 const w=r*p[3]
 if(w<.72||!frame.visible(p,w*4))return
 const s=frame.lens.sp,k=frame.lens.cp
 const c=['#356643','#446e38','#587f44','#38654b','#608344','#335f3b','#477449','#568642','#6c8b45','#396242','#487550'][index%11]
 const fog=frame.fog(p[2]),height=r*1.74
 const crown=[p[0],p[1]-height*p[3]*k,p[2]-height*s]
 const d=w*(.77+.2*s)
 if(w>4){
  frame.disc([p[0]+w*.6,p[1]+w*.26*s,p[2]],w*1.11,w*.65*s,tint('#2d5035',.86,fog),.04)
  frame.beam(p,crown,w*.2,tint('#61412b',.89,fog))
 }
 frame.disc(crown,w,d,tint(c,.7,fog),r*.29)
 frame.disc([crown[0]-w*.13,crown[1]-d*.22,crown[2]],w*.88,d*.83,tint(c,1.04,fog),r*.38)
 if(w<2.4)return
 const n=w<7?4:w<18?9:17
 for(let i=0;i<n;i++){
  const a=i*2.39+index*5.37,t=Math.sqrt((i+.6)/n)
  const dx=.78*t*cos(a),dy=.8*t*sin(a)-.14
  const rad=(.45-.14*t)*(.78+.31*luck(index,i))
  frame.disc([crown[0]+dx*w,crown[1]+dy*d,crown[2]],rad*w,rad*d,tint(c,1.09-.23*dx-.25*dy+luck(i,index)*.26,fog),(.48-.09*t)*r)
 }
}
function hillside(frame){
 const m=mountain,D=m.distance
 const widthFactor=frame.w/frame.lens.focal
 const detail=terrainMoving()?.58:D>6000?1.85:1
 const density=Math.round((viewport.width<610?51:70)*detail)
 const step=D/density*.84,span=Math.ceil(density*1.26)
 const spacing=i=>step*i*(1+2.55*Math.pow(Math.abs(i)/span,5))
 const centerX=Math.round(m.x/step)*step,centerY=Math.round(m.y/step)*step
 const grid=[]
 const trees=[]
 for(let j=-span;j<=span;j++){
  const row=[],y=centerY+spacing(j)*1.12
  for(let i=-span;i<=span;i++){
   const x=centerX+spacing(i)*Math.max(1,widthFactor*.78)
   const height=terrainHeight(x,y)
   const p=frame.project([x,y,height])
   row.push({x,y,height,p})
  }
  grid.push(row)
 }
 for(let j=1;j<grid.length;j++)for(let i=1;i<grid[j].length;i++){
  const a=grid[j-1][i-1],b=grid[j-1][i],c=grid[j][i],d=grid[j][i-1]
  const px=a.p,py=c.p
  const x=a.x,y=a.y,z=a.height
  const sx=b.x-x,sy=d.y-y
  if(!frame.visible(px,(sx+sy)*px[3]*1.8)&&!frame.visible(py,(sx+sy)*py[3]*1.8))continue
  const slopeX=((b.height+d.height*-1)+(c.height-a.height))/(2*sx)
  const slopeY=(d.height+c.height-a.height-b.height)/(2*sy)
  const light=(.71+.62*slopeX+.3*slopeY)/Math.sqrt(1+slopeX*slopeX+slopeY*slopeY)
  const texture=hillNoise(x,y,421,4)*.43+hillNoise(x,y,128,321)*.29+hillNoise(x,y,38,71)*.23
  const n=luck(Math.floor(x*.49),Math.floor(y*.49))
  const grass=z>730&&hillNoise(x,y,590,35)>.47
  const base=grass?rgb(115+63*texture,143+41*texture,66+60*texture):rgb(42+66*texture,87+60*texture,63+27*texture)
  const fog=frame.fog(px[2])
  const shade=.45+.73*light+.03*n
  frame.triangle(px,b.p,py,tint(base,shade,fog))
  frame.triangle(px,py,d.p,tint(base,shade+(n-.5)*.028,fog))
  if(grass||step>145||sx<4.2||n<.21||px[3]*6<.6)continue
  const u=luck(i,j),v=luck(j,i+814)
  const tx=x+u*sx,ty=y+v*sy
  if(inClearing(tx,ty))continue
  const g=frame.project([tx,ty,z+slopeX*(tx-x)+slopeY*(ty-y)])
  if(!frame.visible(g,g[3]*18))continue
  trees.push([g,Math.min(sx*.83,13)*(n*.55+.52),Math.floor(n*378)])
 }
 for(const tree of trees)forestCrown(frame,...tree)
 // Fill very close views with stable, world-anchored groves.
 if(step<7){
  const r=Math.min(780,Math.max(120,D*1.78)),cell=9
  for(let j=Math.floor((m.y-r)/cell);j<=(m.y+r)/cell;j++)for(let i=Math.floor((m.x-r)/cell);i<=(m.x+r)/cell;i++){
   const x=(i+.96*luck(i,j))*cell,y=(j+.96*luck(j,i))*cell
   if(inClearing(x,y))continue
   const p=frame.project([x,y,terrainHeight(x,y)])
   forestCrown(frame,p,3.5+3.6*luck(i+73,j),Math.floor(luck(j,i+91)*55))
  }
 }
}
function inClearing(x,y){
 for(const k in mountain.anchors){
  const p=mountain.anchors[k],pad=platformRadius(k)
  if(Math.abs(x-p[0])<pad&&Math.abs(y-p[1])<pad)return true
 }
 const nearby=mountain.corridors.get(Math.floor(x/30)*100000+Math.floor(y/30))
 return !!nearby&&nearby.some(p=>(p[0]-x)**2+(p[1]-y)**2<155)
}
function mountainTrails(frame){
 for(const [k,trail] of Object.entries(mountain.paths)){
  if(!edgeVisible(k))continue
  const road=vehicleLink(k),points=trail.points
  let a=frame.project(points[0])
  const local=siteFor[pathStart(k)]&&siteFor[pathStart(k)]===siteFor[pathEnd(k)]
  if(k==='steps')continue
  for(let i=1;i<points.length;i++){
   const b=frame.project(points[i])
   const pad=26*Math.max(a[3],b[3])
   if(frame.visible(a,pad)||frame.visible(b,pad)){
    const width=road?10:local?3.7:5.3
    const bias=Math.min(1.6,.045+mountain.distance*.00018)
    const w=Math.max(.7,a[3]*width)
    if(!local){
     frame.beam(a,b,w*1.28,tint('#786549',1,frame.fog(a[2])),bias)
     frame.beam(a,b,w,tint(road?'#7b7e79':'#d3b68c',1,frame.fog(a[2])),bias+.035)
     if(road&&w>6&&i%2)frame.beam(a,b,w*.028,pigment('#fff7da'),bias+.05)
    }else if(k==='hall'||k==='pamba')frame.beam(a,b,w,pigment('#cfbc97'),.04)
   }
   a=b
  }
 }
}
function drawMountainStatic(frame){
 frame.sky()
 hillside(frame)
 mountainTrails(frame)
 for(const [k,p] of Object.entries(mountain.anchors)){
  if(!edgeVisible(k))continue
  const center=frame.project(p),scale=center[3]
  const size=scale*platformRadius(k)
  // A close camera can face away from the site's origin while still
  // standing inside its grounds. Keep the visible buildings in that case.
  const within=Math.hypot(mountain.x-p[0],mountain.y-p[1])<platformRadius(k)*1.55
  if(!within&&(!frame.visible(center,size*2)||size<5))continue
  if(scale<(sites[k]?.105:.29)){
   frame.disc(center,size*.63,size*.48,pigment('#b7b29a'),platformRadius(k)*.72)
   const n=sites[k]?22:4
   for(let i=0;i<n;i++){
    const x=(luck(i,492)-.5)*platformRadius(k),y=(luck(i,71)-.5)*platformRadius(k)
    const a=frame.project([p[0]+x,p[1]+y,p[2]+5])
    frame.beam(a,[a[0]+scale*15,a[1],a[2]],scale*11,pigment(roofs[i%roofs.length]),1.1)
   }
   continue
  }
  const site=mountain.meshes[k]??=makeSiteGeometry(k)
  site.draw(frame,center[2])
 }
 frame.store()
}
function traceRoutes3D(frame){
 const D=mountain.distance,r=frame.scale
 if(!routeOn&&!heat||D<185&&!heat)return
 for(const [k,trail] of Object.entries(mountain.paths)){
  if(!edgeVisible(k))continue
  const leg=sim.paths[k]
  const width=clamp(1.3+Math.log2(D/750)*.56,1.35,4.7)
  const local=siteFor[pathStart(k)]&&siteFor[pathStart(k)]===siteFor[pathEnd(k)]
  if(local&&D>2800)continue
  const alpha=clamp((D-185)/590,.18,1)
  ctx.save();ctx.globalAlpha=heat?.93:alpha
  const count=trail.points.length
  for(let pass=0;pass<2;pass++){
   const color=pass?edgeColor(k):'#f4f2de'
   ctx.strokeStyle=color;ctx.lineWidth=pass?width:width+1.95
   let previous=null
   ctx.beginPath()
   for(let i=0;i<count;i++){
    const p=frame.project(trail.points[i])
    if(!frame.visible(p,35)){previous=null;continue}
    const x=p[0]/r,y=p[1]/r
    if(previous)ctx.lineTo(x,y);else ctx.moveTo(x,y)
    previous=p
   }
   ctx.stroke()
  }
  if(heat&&leg){
   for(let j=0;j<leg.bins.length;j++){
    if(!leg.bins[j])continue
    const p=frame.project(trail.at(j/leg.bins.length)),q=frame.project(trail.at((j+1)/leg.bins.length))
    if(frame.visible(p,12)&&q[2]>frame.lens.near)line([[p[0]/r,p[1]/r],[q[0]/r,q[1]/r]],pathColour(leg,j),width+1)
   }
  }
  ctx.restore()
 }
}
