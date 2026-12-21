// A small perspective renderer. Camera space is in metres. Reciprocal depth
// is linear over the projected triangle and resolves occlusion per pixel.
// Keep the static terrain, structures and their depth between animated frames.
function rgb(r,g,b){return (255<<24)|(clamp(b,0,255)<<16)|(clamp(g,0,255)<<8)|clamp(r,0,255)}
const pigmentCache=new Map()
function pigment(hex){
 if(typeof hex==='number')return hex
 if(!pigmentCache.has(hex))pigmentCache.set(hex,rgb(parseInt(hex.slice(1,3),16),parseInt(hex.slice(3,5),16),parseInt(hex.slice(5,7),16)))
 return pigmentCache.get(hex)
}
function tint(color,brightness=1,mist=0){
 const c=pigment(color),shade=brightness*(1-mist)
 return rgb((c&255)*shade+187*mist,((c>>8)&255)*shade+205*mist,((c>>16)&255)*shade+203*mist)
}
function cameraLens(m,w,h){
 const sy=sin(m.yaw),cy=cos(m.yaw),sp=sin(m.pitch),cp=cos(m.pitch)
 const focal=Math.min(h*1.17,w*1.35),mx=w*.5,my=h*.46
 const D=m.distance,near=Math.max(.65,D*.012)
 function project(p){
  const x=p[0]-m.x,y=p[1]-m.y,z=p[2]-m.z
  const across=cy*x-sy*y,along=sy*x+cy*y,d=D-cp*along-sp*z
  const k=focal/Math.max(near,d)
  return [mx+k*across,my+k*(sp*along-cp*z),d,k]
 }
 // Intersect the view ray with the horizontal plane at the focus.
 function planePoint(x,y){
  const v=(y-my)/focal,u=(x-mx)/focal
  const b=v*D/Math.max(.12,sp+v*cp),a=u*(D-cp*b)
  return [m.x+a*cy+b*sy,m.y-a*sy+b*cy]
 }
 return {project,planePoint,focal,mx,my,near,sp,cp,sy,cy}
}
class MountainFrame{
 constructor(width,height,scale){
  this.w=width;this.h=height;this.scale=scale
  this.surface=document.createElement('canvas')
  this.surface.width=width;this.surface.height=height
  this.brush=this.surface.getContext('2d')
  this.image=this.brush.createImageData(width,height)
  this.color=new Uint32Array(this.image.data.buffer)
  this.depth=new Float32Array(width*height)
  this.baseColor=new Uint32Array(width*height)
  this.baseDepth=new Float32Array(width*height)
  this.key=''
 }
 start(m){
  this.lens=cameraLens(m,this.w,this.h)
  this.project=this.lens.project
  this.haze=1/(850+m.distance*1.42)
  this.eyeDistance=m.distance
 }
 sky(){
  this.depth.fill(0)
  for(let y=0;y<this.h;y++){
   const f=Math.min(1,y/this.h*2.2)
   this.color.fill(rgb(134+85*f,186+43*f,204+21*f),y*this.w,(y+1)*this.w)
  }
 }
 store(){
  this.baseColor.set(this.color);this.baseDepth.set(this.depth)
 }
 restore(){
  this.color.set(this.baseColor);this.depth.set(this.baseDepth)
 }
 fog(d){return Math.min(.91,Math.max(0,(d-this.eyeDistance*.77)*this.haze*.71))}
 // Scan convert at pixel centres. The two halves share the longest edge.
 triangle(a,b,c,color,bias=0){
  const near=this.lens.near
  if(a[2]<near||b[2]<near||c[2]<near){
   // Clip against the eye plane. A single corner behind the camera must
   // not make the whole forecourt disappear on a close orbit.
   if(a[2]<near&&b[2]<near&&c[2]<near)return
   const points=[],{mx,my}=this.lens
   let u=c
   for(const v of [a,b,c]){
    if((u[2]<near)!==(v[2]<near)){
     const t=(near-u[2])/(v[2]-u[2])
     const l=(1-t)*Math.max(near,u[2])/near,r=t*Math.max(near,v[2])/near
     points.push([mx+(u[0]-mx)*l+(v[0]-mx)*r,my+(u[1]-my)*l+(v[1]-my)*r,near])
    }
    if(v[2]>=near)points.push(v)
    u=v
   }
   for(let i=2;i<points.length;i++)this.triangle(points[0],points[i-1],points[i],color,bias)
   return
  }
  if(a[1]>b[1]){const t=b;b=a;a=t}
  if(b[1]>c[1]){const t=b;b=c;c=t}
  if(a[1]>b[1]){const t=b;b=a;a=t}
  const w=this.w,h=this.h
  if(c[1]<0||a[1]>=h||Math.max(a[0],b[0],c[0])<0||Math.min(a[0],b[0],c[0])>=w)return
  const first=Math.max(0,Math.ceil(a[1]-.5)),last=Math.min(h,Math.ceil(c[1]-.5))
  if(first>=last)return
  const az=1/a[2],bz=1/b[2],cz=1/c[2]
  const dx=(c[0]-a[0])/(c[1]-a[1]),dz=(cz-az)/(c[1]-a[1])
  const cross=b[0]-a[0]-dx*(b[1]-a[1])
  if(Math.abs(cross)<1e-7)return
  const across=(bz-az-dz*(b[1]-a[1]))/cross
  const depth=this.depth,buffer=this.color
  for(let half=0;half<2;half++){
   const p=half?b:a,q=half?c:b
   const start=Math.max(first,Math.ceil(p[1]-.5)),end=Math.min(last,Math.ceil(q[1]-.5))
   if(start>=end)continue
   const step=(q[0]-p[0])/(q[1]-p[1])
   for(let row=start;row<end;row++){
    const dy=row+.5-a[1],u=a[0]+dx*dy,v=p[0]+step*(row+.5-p[1])
    const lo=Math.max(0,Math.ceil(Math.min(u,v)-.5)),hi=Math.min(w,Math.ceil(Math.max(u,v)-.5))
    let z=az+dy*dz+(lo+.5-u)*across
    const limit=row*w+hi
    for(let i=row*w+lo;i<limit;i++,z+=across){
     const test=z+bias*z*z
    if(depth[i]<=test){depth[i]=test;buffer[i]=color}
    }
   }
  }
 }
 face(a,b,c,color,bias=0){
  this.triangle(this.project(a),this.project(b),this.project(c),color,bias)
 }
 // Project thin rails, foliage and limbs with depth at both endpoints.
 beam(a,b,size,color,bias=0){
  if(a[2]<this.lens.near||b[2]<this.lens.near)return
  const dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy)
  if(len<.5){this.disc(a,size*.5,size*.5,color,bias);return}
  const x=-dy/len*size*.5,y=dx/len*size*.5
  const u=[a[0]-x,a[1]-y,a[2]],v=[a[0]+x,a[1]+y,a[2]]
  const p=[b[0]+x,b[1]+y,b[2]],q=[b[0]-x,b[1]-y,b[2]]
  this.triangle(u,v,p,color,bias);this.triangle(u,p,q,color,bias)
 }
 disc(a,rx,ry,color,bias=0){
  if(a[2]<this.lens.near||rx<=0||ry<=0)return
  const x=a[0],y=a[1],z=1/(a[2]-bias),w=this.w
  for(let j=Math.max(0,Math.ceil(y-ry-.5));j<Math.min(this.h,y+ry-.5);j++){
   const r=rx*Math.sqrt(Math.max(0,1-((j+.5-y)/ry)**2))
   const end=j*w+Math.min(w,Math.ceil(x+r-.5))
   for(let i=j*w+Math.max(0,Math.ceil(x-r-.5));i<end;i++){
    if(this.depth[i]<=z){this.depth[i]=z;this.color[i]=color}
   }
  }
 }
 visible(p,pad){
  return p[2]>this.lens.near&&p[0]>-pad&&p[1]>-pad&&p[0]<this.w+pad&&p[1]<this.h+pad
 }
 finish(){
  this.brush.putImageData(this.image,0,0)
  ctx.drawImage(this.surface,0,0,viewport.width,viewport.height)
 }
}

// Building plans have their own metre-scale coordinates. Capture their
// original vertices before any isometric transform. All four walls, roof
// pitches, stairs, queue rails, bridge decks and columns have true depth.
class SiteGeometry{
 constructor(origin){
  this.origin=origin;this.vertices=[];this.faces=[];this.lines=[];this.trees=[];this.layer=0
 }
 vertex(p){
  const o=this.origin
  return this.vertices.push([p[0]+o[0],p[1]+o[1],(p[2]||0)+o[2]])-1
 }
 polygon(points,color,bias=.025){
  if(!color||color.length===9&&parseInt(color.slice(7),16)<80)return
  const indices=points.map(p=>this.vertex(p))
  const c=pigment(color)
  if(points.every(p=>!p[2]))bias+=Math.min(.018,this.layer++*.000065)
  for(let i=2;i<indices.length;i++)this.faces.push([indices[0],indices[i-1],indices[i],c,bias])
 }
 box(x,y,w,d,h,c,b){
  const base=block(x,y,w,d,b),top=block(x,y,w,d,b+h)
  const colors=[.91,.68,.84,1.02]
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   this.polygon([base[i],base[j],top[j],top[i]],tint(c,colors[i]),0)
  }
  this.polygon(top,c,.01)
 }
 line(points,c,width){
  if(c.length===9&&parseInt(c.slice(7),16)<80)return
  const col=pigment(c)
  if(width<2){
   for(let i=1;i<points.length;i++)this.lines.push([this.vertex(points[i-1]),this.vertex(points[i]),width,col])
   return
  }
  // A continuous strip with a shared join at every turn. Roads and
  // riverbanks use several concentric strips in a defined paint order.
  const bias=.042+.00009*this.layer++
  let prior=null
  for(let i=0;i<points.length;i++){
   const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],p=points[i]
   const dx=b[0]-a[0],dy=b[1]-a[1],s=width*.5/(Math.hypot(dx,dy)||1)
   const pair=[-1,1].map(sign=>[p[0]-sign*dy*s,p[1]+sign*dx*s,(p[2]||0)+.06])
   if(prior)this.polygon([prior[0],prior[1],pair[1],pair[0]],col,bias)
   prior=pair
  }
 }
 tree(x,y,r){
  this.trees.push([this.vertex([x,y,0]),r,Math.floor(rnd()*11)])
 }
 draw(frame,distance){
  const p=this.vertices.map(frame.project),fog=frame.fog(distance)
  const shades=new Map()
  const shade=c=>{
   let value=shades.get(c)
   if(value===undefined){value=tint(c,1,fog);shades.set(c,value)}
   return value
  }
  for(const t of this.faces)frame.triangle(p[t[0]],p[t[1]],p[t[2]],shade(t[3]),t[4])
  for(const [i,j,width,c] of this.lines){
   const a=p[i],b=p[j],s=a[3]*width
   if(s>.4&&distance<2200)frame.beam(a,b,Math.max(.9,s),shade(c),.085)
  }
  for(const [i,r,j] of this.trees)forestCrown(frame,p[i],r,j)
 }
}
function makeSiteGeometry(k){
 const savedSeed=seed,builder=new SiteGeometry(mountain.anchors[k])
 const old=peopleOn
 try{
  meshBuilder=builder;peopleOn=false
  if(k==='temple')precinct()
  else if(sites[k])hubGround(k)
  else campGround(k)
 }finally{meshBuilder=null;peopleOn=old;seed=savedSeed}
 return builder
}
